(function (globalScope) {
  'use strict';

  // =========================================================================
  // Storage Keys & Constants
  // =========================================================================
  const STORAGE_KEYS = Object.freeze({
    ACCOUNTS: 'crm_laconio_auth_accounts_v1',
    SESSION_PERSISTENT: 'crm_laconio_auth_session_v1',
    SESSION_TAB: 'crm_laconio_auth_session_tab_v1',
    POLICY: 'crm_laconio_auth_policy_v1',
    VAULT: 'crm_laconio_auth_vault_v1',
    DEVICE_KEY: 'crm_laconio_auth_device_v1',
    OAUTH_CONFIG: 'crm_laconio_oauth_config_v1',
    OAUTH_STATE: 'crm_laconio_oauth_state_v1',
    TG_NONCE: 'crm_laconio_tg_nonce_v1',
    EXPLICIT_LOGOUT: 'crm_laconio_auth_explicit_logout',
    MIGRATED: 'crm_laconio_auth_migrated_v1',
    LEGACY_PROFILE_STATE: 'crm_laconio_profile_state_v1',
    LEGACY_CUSTOM_LOGO: 'crm_laconio_custom_logo_v1',
    LEGACY_USER_AVATAR: 'crm_laconio_user_avatar_v1'
  });

  const IDB_NAME = 'crm_laconio_assets';
  const IDB_VERSION = 1;
  const IDB_STORE = 'kv';

  const ALGO_WEBCRYPTO_PBKDF2 = 'pbkdf2-webcrypto-sha256-v1';
  const ALGO_JS_PBKDF2 = 'pbkdf2-js-sha256-v1';
  const PBKDF2_WEBCRYPTO_ITERS = 120000;
  const PBKDF2_JS_ITERS = 20000;
  const PBKDF2_KEY_LEN = 32;
  const SALT_LEN = 16;

  const VAULT_ALG_AES_GCM = 'aes-gcm-v1';
  const VAULT_ALG_HMAC_STREAM = 'hmac-stream-v1';

  const DEFAULT_POLICY = Object.freeze({
    autoLogin: true,
    persistenceMode: 'persistent',
    inactivityTimeoutMin: 0
  });

  // Production OAuth / Telegram Bot defaults (merged under localStorage config).
  // Populate these constants directly when deploying with real OAuth credentials or a Telegram bot.
  const DEFAULT_OAUTH_CONFIG = Object.freeze({
    googleClientId: '',
    appleClientId: '',
    appleRedirectUri: '',
    telegramBotUsername: ''
  });

  const AVATAR_PALETTE = [
    '#ff9900',
    '#7b68ee',
    '#10b981',
    '#3b82f6',
    '#ec4899',
    '#8b5cf6',
    '#06b6d4',
    '#f59e0b',
    '#ef4444'
  ];

  const VALID_PROVIDERS = new Set(['password', 'google', 'apple', 'telegram']);
  const VALID_OAUTH_PROVIDERS = new Set(['google', 'apple', 'telegram']);
  const VALID_STATUSES = new Set(['online', 'dev', 'dnd', 'offline']);
  const VALID_AVATAR_TYPES = new Set(['initials', 'emoji', 'image']);

  const ACTIVITY_THROTTLE_MS = 15000;
  const INACTIVITY_CHECK_INTERVAL_MS = 30000;

  // =========================================================================
  // Safe Storage Helpers (with in-memory fallback)
  // =========================================================================
  const memoryLocal = new Map();
  const memorySession = new Map();

  function getNativeStorage(kind) {
    try {
      const store = kind === 'session' ? globalScope.sessionStorage : globalScope.localStorage;
      if (!store) return null;
      const probe = '__laconio_auth_probe__';
      store.setItem(probe, '1');
      store.removeItem(probe);
      return store;
    } catch (_) {
      return null;
    }
  }

  function storageGet(kind, key) {
    const store = getNativeStorage(kind);
    if (store) {
      try {
        return store.getItem(key);
      } catch (_) {}
    }
    const mem = kind === 'session' ? memorySession : memoryLocal;
    return mem.has(key) ? mem.get(key) : null;
  }

  function storageSet(kind, key, value) {
    const strVal = String(value);
    const store = getNativeStorage(kind);
    if (store) {
      try {
        store.setItem(key, strVal);
        return true;
      } catch (_) {}
    }
    const mem = kind === 'session' ? memorySession : memoryLocal;
    mem.set(key, strVal);
    return true;
  }

  function storageRemove(kind, key) {
    const store = getNativeStorage(kind);
    if (store) {
      try {
        store.removeItem(key);
      } catch (_) {}
    }
    const mem = kind === 'session' ? memorySession : memoryLocal;
    mem.delete(key);
  }

  function storageListKeys(kind) {
    const store = getNativeStorage(kind);
    if (store) {
      const out = [];
      try {
        for (let i = 0; i < store.length; i++) {
          const k = store.key(i);
          if (k !== null) out.push(k);
        }
        return out;
      } catch (_) {}
    }
    const mem = kind === 'session' ? memorySession : memoryLocal;
    return Array.from(mem.keys());
  }

  function readJson(kind, key, fallback) {
    const raw = storageGet(kind, key);
    if (!raw) return fallback;
    try {
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(kind, key, value) {
    try {
      return storageSet(kind, key, JSON.stringify(value));
    } catch (_) {
      return false;
    }
  }

  // =========================================================================
  // Encoding, Randomness & Constant-Time Comparison
  // =========================================================================
  const B64URL_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const B64URL_LOOKUP = new Int16Array(128).fill(-1);
  for (let i = 0; i < B64URL_CHARS.length; i++) {
    B64URL_LOOKUP[B64URL_CHARS.charCodeAt(i)] = i;
  }
  // Accept standard base64 + / as well during decode
  B64URL_LOOKUP[43] = 62; // '+'
  B64URL_LOOKUP[47] = 63; // '/'

  function bytesToBase64Url(bytes) {
    const len = bytes.length;
    let out = '';
    for (let i = 0; i < len; i += 3) {
      const b0 = bytes[i];
      const has1 = i + 1 < len;
      const has2 = i + 2 < len;
      const b1 = has1 ? bytes[i + 1] : 0;
      const b2 = has2 ? bytes[i + 2] : 0;
      const triplet = (b0 << 16) | (b1 << 8) | b2;
      out += B64URL_CHARS[(triplet >>> 18) & 63];
      out += B64URL_CHARS[(triplet >>> 12) & 63];
      if (has1) out += B64URL_CHARS[(triplet >>> 6) & 63];
      if (has2) out += B64URL_CHARS[triplet & 63];
    }
    return out;
  }

  function base64UrlToBytes(str) {
    if (typeof str !== 'string') return new Uint8Array(0);
    const cleaned = str.replace(/=+$/g, '').replace(/\s+/g, '');
    const len = cleaned.length;
    if (len === 0) return new Uint8Array(0);
    const outLen = Math.floor((len * 3) / 4);
    const out = new Uint8Array(outLen);
    let outIdx = 0;
    let acc = 0;
    let bits = 0;
    for (let i = 0; i < len; i++) {
      const code = cleaned.charCodeAt(i);
      const val = code < 128 ? B64URL_LOOKUP[code] : -1;
      if (val < 0) continue;
      acc = (acc << 6) | val;
      bits += 6;
      if (bits >= 8) {
        bits -= 8;
        out[outIdx++] = (acc >>> bits) & 0xff;
      }
    }
    return outIdx === outLen ? out : out.slice(0, outIdx);
  }

  function utf8ToBytes(str) {
    const s = String(str);
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(s);
    }
    const out = [];
    for (let i = 0; i < s.length; i++) {
      let c = s.charCodeAt(i);
      if (c < 0x80) {
        out.push(c);
      } else if (c < 0x800) {
        out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else if ((c & 0xfc00) === 0xd800 && i + 1 < s.length && (s.charCodeAt(i + 1) & 0xfc00) === 0xdc00) {
        c = 0x10000 + ((c & 0x3ff) << 10) + (s.charCodeAt(++i) & 0x3ff);
        out.push(
          0xf0 | (c >> 18),
          0x80 | ((c >> 12) & 0x3f),
          0x80 | ((c >> 6) & 0x3f),
          0x80 | (c & 0x3f)
        );
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return new Uint8Array(out);
  }

  function bytesToUtf8(bytes) {
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder().decode(bytes);
    }
    let out = '';
    let i = 0;
    while (i < bytes.length) {
      const b0 = bytes[i++];
      if (b0 < 0x80) {
        out += String.fromCharCode(b0);
      } else if (b0 < 0xe0) {
        const b1 = bytes[i++];
        out += String.fromCharCode(((b0 & 0x1f) << 6) | (b1 & 0x3f));
      } else if (b0 < 0xf0) {
        const b1 = bytes[i++];
        const b2 = bytes[i++];
        out += String.fromCharCode(((b0 & 0x0f) << 12) | ((b1 & 0x3f) << 6) | (b2 & 0x3f));
      } else {
        const b1 = bytes[i++];
        const b2 = bytes[i++];
        const b3 = bytes[i++];
        let cp = ((b0 & 0x07) << 18) | ((b1 & 0x3f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f);
        cp -= 0x10000;
        out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
      }
    }
    return out;
  }

  function concatBytes(a, b) {
    const out = new Uint8Array(a.length + b.length);
    out.set(a, 0);
    out.set(b, a.length);
    return out;
  }

  function constantTimeEqualBytes(a, b) {
    if (!(a instanceof Uint8Array) || !(b instanceof Uint8Array)) return false;
    const len = Math.max(a.length, b.length);
    let diff = a.length ^ b.length;
    for (let i = 0; i < len; i++) {
      const av = i < a.length ? a[i] : 0;
      const bv = i < b.length ? b[i] : 0;
      diff |= av ^ bv;
    }
    return diff === 0;
  }

  function constantTimeEqualStrings(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string') return false;
    const len = Math.max(a.length, b.length);
    let diff = a.length ^ b.length;
    for (let i = 0; i < len; i++) {
      const av = i < a.length ? a.charCodeAt(i) : 0;
      const bv = i < b.length ? b.charCodeAt(i) : 0;
      diff |= av ^ bv;
    }
    return diff === 0;
  }

  function getCryptoObj() {
    if (typeof crypto !== 'undefined' && crypto) return crypto;
    if (globalScope && globalScope.crypto) return globalScope.crypto;
    return null;
  }

  function hasWebCryptoSubtle() {
    const c = getCryptoObj();
    return Boolean(
      c &&
      c.subtle &&
      typeof c.subtle.importKey === 'function' &&
      typeof c.subtle.deriveBits === 'function'
    );
  }

  function randomBytes(length) {
    const out = new Uint8Array(length);
    const c = getCryptoObj();
    if (c && typeof c.getRandomValues === 'function') {
      c.getRandomValues(out);
      return out;
    }
    // Non-WebCrypto fallback: mix Math.random + high-res timestamp via SHA-256
    let offset = 0;
    let counter = 0;
    while (offset < length) {
      const seed = utf8ToBytes(
        `${Date.now()}:${counter++}:${Math.random()}:${Math.random()}:${Math.random()}`
      );
      const digest = sha256(seed);
      const take = Math.min(digest.length, length - offset);
      out.set(digest.subarray(0, take), offset);
      offset += take;
    }
    return out;
  }

  function randomId(prefix, byteLen) {
    const bytes = randomBytes(byteLen || 9);
    let hex = '';
    for (let i = 0; i < bytes.length; i++) {
      hex += bytes[i].toString(16).padStart(2, '0');
    }
    return `${prefix}_${hex}`;
  }

  // =========================================================================
  // Pure-JS SHA-256, HMAC-SHA256 & PBKDF2-HMAC-SHA256 (FIPS 180-4 / RFC 2898)
  // =========================================================================
  const SHA256_K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  const SHA256_IV = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ]);

  const _shaW = new Uint32Array(64);

  function sha256Compress(state, block, offset) {
    const W = _shaW;
    for (let i = 0; i < 16; i++) {
      const j = offset + (i << 2);
      W[i] = ((block[j] << 24) | (block[j + 1] << 16) | (block[j + 2] << 8) | block[j + 3]) >>> 0;
    }
    for (let i = 16; i < 64; i++) {
      const w15 = W[i - 15];
      const s0 = ((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3);
      const w2 = W[i - 2];
      const s1 = ((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }

    let a = state[0];
    let b = state[1];
    let c = state[2];
    let d = state[3];
    let e = state[4];
    let f = state[5];
    let g = state[6];
    let h = state[7];

    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + W[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    state[0] = (state[0] + a) >>> 0;
    state[1] = (state[1] + b) >>> 0;
    state[2] = (state[2] + c) >>> 0;
    state[3] = (state[3] + d) >>> 0;
    state[4] = (state[4] + e) >>> 0;
    state[5] = (state[5] + f) >>> 0;
    state[6] = (state[6] + g) >>> 0;
    state[7] = (state[7] + h) >>> 0;
  }

  function sha256Finish(state, tail, tailLen, totalBytes, out) {
    const padBlock = new Uint8Array(tailLen < 56 ? 64 : 128);
    if (tailLen > 0) padBlock.set(tail.subarray(0, tailLen), 0);
    padBlock[tailLen] = 0x80;
    const bitLenHi = Math.floor(totalBytes / 0x20000000); // totalBytes * 8 / 2^32
    const bitLenLo = (totalBytes << 3) >>> 0;
    const lenPos = padBlock.length - 8;
    padBlock[lenPos] = (bitLenHi >>> 24) & 0xff;
    padBlock[lenPos + 1] = (bitLenHi >>> 16) & 0xff;
    padBlock[lenPos + 2] = (bitLenHi >>> 8) & 0xff;
    padBlock[lenPos + 3] = bitLenHi & 0xff;
    padBlock[lenPos + 4] = (bitLenLo >>> 24) & 0xff;
    padBlock[lenPos + 5] = (bitLenLo >>> 16) & 0xff;
    padBlock[lenPos + 6] = (bitLenLo >>> 8) & 0xff;
    padBlock[lenPos + 7] = bitLenLo & 0xff;

    for (let off = 0; off < padBlock.length; off += 64) {
      sha256Compress(state, padBlock, off);
    }

    const digest = out || new Uint8Array(32);
    for (let i = 0; i < 8; i++) {
      const v = state[i];
      const j = i << 2;
      digest[j] = (v >>> 24) & 0xff;
      digest[j + 1] = (v >>> 16) & 0xff;
      digest[j + 2] = (v >>> 8) & 0xff;
      digest[j + 3] = v & 0xff;
    }
    return digest;
  }

  function sha256(bytes) {
    const state = new Uint32Array(SHA256_IV);
    const len = bytes.length;
    let off = 0;
    while (off + 64 <= len) {
      sha256Compress(state, bytes, off);
      off += 64;
    }
    return sha256Finish(state, bytes.subarray(off), len - off, len, null);
  }

  function createHmacSha256Context(keyBytes) {
    let k = keyBytes;
    if (k.length > 64) k = sha256(k);
    const ipad = new Uint8Array(64);
    const opad = new Uint8Array(64);
    for (let i = 0; i < 64; i++) {
      const kb = i < k.length ? k[i] : 0;
      ipad[i] = kb ^ 0x36;
      opad[i] = kb ^ 0x5c;
    }
    const innerBase = new Uint32Array(SHA256_IV);
    sha256Compress(innerBase, ipad, 0);
    const outerBase = new Uint32Array(SHA256_IV);
    sha256Compress(outerBase, opad, 0);
    return { innerBase, outerBase };
  }

  function hmacSha256WithContext(ctx, msgBytes, outDigest) {
    const innerState = new Uint32Array(ctx.innerBase);
    const len = msgBytes.length;
    let off = 0;
    while (off + 64 <= len) {
      sha256Compress(innerState, msgBytes, off);
      off += 64;
    }
    const innerDigest = sha256Finish(innerState, msgBytes.subarray(off), len - off, 64 + len, null);

    const outerState = new Uint32Array(ctx.outerBase);
    return sha256Finish(outerState, innerDigest, 32, 96, outDigest);
  }

  function hmacSha256(keyBytes, msgBytes) {
    const ctx = createHmacSha256Context(keyBytes);
    return hmacSha256WithContext(ctx, msgBytes, null);
  }

  function pbkdf2Sha256Js(passwordBytes, saltBytes, iterations, dkLen) {
    const ctx = createHmacSha256Context(passwordBytes);
    const hLen = 32;
    const blocks = Math.ceil(dkLen / hLen);
    const dk = new Uint8Array(blocks * hLen);
    const saltAndIdx = new Uint8Array(saltBytes.length + 4);
    saltAndIdx.set(saltBytes, 0);

    // Pre-allocate reusable buffers for the hot inner loop (32-byte messages -> 1 padded block!)
    const innerState = new Uint32Array(8);
    const outerState = new Uint32Array(8);
    const blockBuf = new Uint8Array(64);
    blockBuf[32] = 0x80;
    // Total length for 64 (pad) + 32 (digest) = 96 bytes = 768 bits = 0x300
    blockBuf[62] = 0x03;
    blockBuf[63] = 0x00;

    const u = new Uint8Array(32);
    const t = new Uint8Array(32);

    for (let blockIdx = 1; blockIdx <= blocks; blockIdx++) {
      saltAndIdx[saltBytes.length] = (blockIdx >>> 24) & 0xff;
      saltAndIdx[saltBytes.length + 1] = (blockIdx >>> 16) & 0xff;
      saltAndIdx[saltBytes.length + 2] = (blockIdx >>> 8) & 0xff;
      saltAndIdx[saltBytes.length + 3] = blockIdx & 0xff;

      hmacSha256WithContext(ctx, saltAndIdx, u);
      t.set(u);

      for (let iter = 1; iter < iterations; iter++) {
        // Fast path: HMAC(key, u) where u is always 32 bytes
        innerState.set(ctx.innerBase);
        blockBuf.set(u, 0);
        sha256Compress(innerState, blockBuf, 0);

        for (let i = 0; i < 8; i++) {
          const v = innerState[i];
          const j = i << 2;
          blockBuf[j] = (v >>> 24) & 0xff;
          blockBuf[j + 1] = (v >>> 16) & 0xff;
          blockBuf[j + 2] = (v >>> 8) & 0xff;
          blockBuf[j + 3] = v & 0xff;
        }

        outerState.set(ctx.outerBase);
        sha256Compress(outerState, blockBuf, 0);

        for (let i = 0; i < 8; i++) {
          const v = outerState[i];
          const j = i << 2;
          const b0 = (v >>> 24) & 0xff;
          const b1 = (v >>> 16) & 0xff;
          const b2 = (v >>> 8) & 0xff;
          const b3 = v & 0xff;
          u[j] = b0;
          u[j + 1] = b1;
          u[j + 2] = b2;
          u[j + 3] = b3;
          t[j] ^= b0;
          t[j + 1] ^= b1;
          t[j + 2] ^= b2;
          t[j + 3] ^= b3;
        }
      }

      dk.set(t, (blockIdx - 1) * hLen);
    }
    return dk.length === dkLen ? dk : dk.slice(0, dkLen);
  }

  async function pbkdf2WebCrypto(passwordBytes, saltBytes, iterations, dkLen) {
    const subtle = getCryptoObj().subtle;
    const baseKey = await subtle.importKey(
      'raw',
      passwordBytes,
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const derived = await subtle.deriveBits(
      {
        name: 'PBKDF2',
        hash: 'SHA-256',
        salt: saltBytes,
        iterations: iterations
      },
      baseKey,
      dkLen * 8
    );
    return new Uint8Array(derived);
  }

  async function hashPassword(plainPassword) {
    const pwBytes = utf8ToBytes(plainPassword);
    const saltBytes = randomBytes(SALT_LEN);
    if (hasWebCryptoSubtle()) {
      try {
        const derived = await pbkdf2WebCrypto(pwBytes, saltBytes, PBKDF2_WEBCRYPTO_ITERS, PBKDF2_KEY_LEN);
        return {
          passwordHash: bytesToBase64Url(derived),
          passwordSalt: bytesToBase64Url(saltBytes),
          passwordAlgo: ALGO_WEBCRYPTO_PBKDF2
        };
      } catch (_) {
        // Fall through to pure-JS PBKDF2
      }
    }
    const derivedJs = pbkdf2Sha256Js(pwBytes, saltBytes, PBKDF2_JS_ITERS, PBKDF2_KEY_LEN);
    return {
      passwordHash: bytesToBase64Url(derivedJs),
      passwordSalt: bytesToBase64Url(saltBytes),
      passwordAlgo: ALGO_JS_PBKDF2
    };
  }

  async function verifyPassword(plainPassword, account) {
    if (!account || !account.passwordHash || !account.passwordSalt) return false;
    const pwBytes = utf8ToBytes(plainPassword);
    const saltBytes = base64UrlToBytes(account.passwordSalt);
    const expectedBytes = base64UrlToBytes(account.passwordHash);
    if (saltBytes.length === 0 || expectedBytes.length === 0) return false;

    const iterations =
      account.passwordAlgo === ALGO_WEBCRYPTO_PBKDF2
        ? PBKDF2_WEBCRYPTO_ITERS
        : PBKDF2_JS_ITERS;

    let derived = null;
    if (hasWebCryptoSubtle()) {
      try {
        derived = await pbkdf2WebCrypto(pwBytes, saltBytes, iterations, expectedBytes.length);
      } catch (_) {
        derived = null;
      }
    }
    if (!derived) {
      derived = pbkdf2Sha256Js(pwBytes, saltBytes, iterations, expectedBytes.length);
    }
    return constantTimeEqualBytes(derived, expectedBytes);
  }

  // =========================================================================
  // Device Key & Vault Encryption (AES-GCM + Keyed HMAC-SHA256 Stream Cipher)
  // =========================================================================
  function getOrCreateDeviceKeyBytes() {
    const stored = readJson('local', STORAGE_KEYS.DEVICE_KEY, null);
    if (stored && typeof stored.key === 'string') {
      const bytes = base64UrlToBytes(stored.key);
      if (bytes.length === 32) return bytes;
    }
    const keyBytes = randomBytes(32);
    writeJson('local', STORAGE_KEYS.DEVICE_KEY, {
      v: 1,
      key: bytesToBase64Url(keyBytes),
      createdAt: Date.now()
    });
    return keyBytes;
  }

  function hmacStreamXor(encKey, iv, inputBytes) {
    const out = new Uint8Array(inputBytes.length);
    const counterInput = new Uint8Array(iv.length + 4);
    counterInput.set(iv, 0);
    const ctx = createHmacSha256Context(encKey);
    const keystream = new Uint8Array(32);
    let offset = 0;
    let blockIdx = 0;
    while (offset < inputBytes.length) {
      counterInput[iv.length] = (blockIdx >>> 24) & 0xff;
      counterInput[iv.length + 1] = (blockIdx >>> 16) & 0xff;
      counterInput[iv.length + 2] = (blockIdx >>> 8) & 0xff;
      counterInput[iv.length + 3] = blockIdx & 0xff;
      hmacSha256WithContext(ctx, counterInput, keystream);
      const take = Math.min(32, inputBytes.length - offset);
      for (let i = 0; i < take; i++) {
        out[offset + i] = inputBytes[offset + i] ^ keystream[i];
      }
      offset += take;
      blockIdx++;
    }
    return out;
  }

  async function encryptVaultSecret(plaintext) {
    const keyBytes = getOrCreateDeviceKeyBytes();
    const plainBytes = utf8ToBytes(plaintext);

    if (hasWebCryptoSubtle()) {
      try {
        const subtle = getCryptoObj().subtle;
        const aesKey = await subtle.importKey('raw', keyBytes, { name: 'AES-GCM' }, false, ['encrypt']);
        const iv = randomBytes(12);
        const cipherBuf = await subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, plainBytes);
        return {
          alg: VAULT_ALG_AES_GCM,
          iv: bytesToBase64Url(iv),
          ct: bytesToBase64Url(new Uint8Array(cipherBuf))
        };
      } catch (_) {
        // Fallback to HMAC-SHA256 stream cipher
      }
    }

    const encKey = hmacSha256(keyBytes, utf8ToBytes('laconio-vault-enc-v1'));
    const macKey = hmacSha256(keyBytes, utf8ToBytes('laconio-vault-mac-v1'));
    const iv = randomBytes(16);
    const ct = hmacStreamXor(encKey, iv, plainBytes);
    const tag = hmacSha256(macKey, concatBytes(iv, ct));
    return {
      alg: VAULT_ALG_HMAC_STREAM,
      iv: bytesToBase64Url(iv),
      ct: bytesToBase64Url(ct),
      tag: bytesToBase64Url(tag)
    };
  }

  async function decryptVaultSecret(blob) {
    if (!blob || typeof blob !== 'object' || typeof blob.ct !== 'string' || typeof blob.iv !== 'string') {
      return null;
    }
    const keyBytes = getOrCreateDeviceKeyBytes();

    if (blob.alg === VAULT_ALG_AES_GCM) {
      if (!hasWebCryptoSubtle()) return null;
      try {
        const subtle = getCryptoObj().subtle;
        const aesKey = await subtle.importKey('raw', keyBytes, { name: 'AES-GCM' }, false, ['decrypt']);
        const iv = base64UrlToBytes(blob.iv);
        const ct = base64UrlToBytes(blob.ct);
        const plainBuf = await subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, ct);
        return bytesToUtf8(new Uint8Array(plainBuf));
      } catch (_) {
        return null;
      }
    }

    if (blob.alg === VAULT_ALG_HMAC_STREAM) {
      try {
        if (typeof blob.tag !== 'string') return null;
        const encKey = hmacSha256(keyBytes, utf8ToBytes('laconio-vault-enc-v1'));
        const macKey = hmacSha256(keyBytes, utf8ToBytes('laconio-vault-mac-v1'));
        const iv = base64UrlToBytes(blob.iv);
        const ct = base64UrlToBytes(blob.ct);
        const expectedTag = base64UrlToBytes(blob.tag);
        const computedTag = hmacSha256(macKey, concatBytes(iv, ct));
        if (!constantTimeEqualBytes(expectedTag, computedTag)) return null;
        const plainBytes = hmacStreamXor(encKey, iv, ct);
        return bytesToUtf8(plainBytes);
      } catch (_) {
        return null;
      }
    }

    return null;
  }

  // =========================================================================
  // IndexedDB Helpers (for account deletion & legacy v0.14.3 migration)
  // =========================================================================
  function openAssetDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGet(key) {
    try {
      const db = await openAssetDb();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => {
          const val = req.result;
          db.close();
          resolve(val !== undefined ? val : null);
        };
        req.onerror = () => {
          db.close();
          resolve(null);
        };
      });
    } catch (_) {
      return null;
    }
  }

  async function idbPut(key, value) {
    try {
      const db = await openAssetDb();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(value, key);
        tx.oncomplete = () => {
          db.close();
          resolve(true);
        };
        tx.onerror = () => {
          db.close();
          resolve(false);
        };
        tx.onabort = () => {
          db.close();
          resolve(false);
        };
      });
    } catch (_) {
      return false;
    }
  }

  async function idbDeleteKeys(exactKeys, prefix) {
    try {
      const db = await openAssetDb();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const store = tx.objectStore(IDB_STORE);
        for (const k of exactKeys) {
          store.delete(k);
        }
        if (prefix && typeof store.getAllKeys === 'function') {
          const req = store.getAllKeys();
          req.onsuccess = () => {
            const allKeys = Array.isArray(req.result) ? req.result : [];
            for (const k of allKeys) {
              if (typeof k === 'string' && k.startsWith(prefix)) {
                store.delete(k);
              }
            }
          };
        }
        tx.oncomplete = () => {
          db.close();
          resolve(true);
        };
        tx.onerror = () => {
          db.close();
          resolve(false);
        };
        tx.onabort = () => {
          db.close();
          resolve(false);
        };
      });
    } catch (_) {
      return false;
    }
  }

  // =========================================================================
  // Text, Identity & Validation Helpers
  // =========================================================================
  const CYRILLIC_MAP = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e', 'ж': 'zh',
    'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o',
    'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'ts',
    'ч': 'ch', 'ш': 'sh', 'щ': 'sch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu',
    'я': 'ya', 'і': 'i', 'ї': 'yi', 'є': 'ye', 'ґ': 'g'
  };

  function transliterate(str) {
    let out = '';
    const lower = String(str || '').toLowerCase();
    for (let i = 0; i < lower.length; i++) {
      const ch = lower[i];
      out += Object.prototype.hasOwnProperty.call(CYRILLIC_MAP, ch) ? CYRILLIC_MAP[ch] : ch;
    }
    return out;
  }

  function computeInitials(name) {
    const parts = String(name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return 'LC';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function pickAvatarColor(seed) {
    const str = String(seed || 'laconio');
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
    }
    const idx = Math.abs(hash) % AVATAR_PALETTE.length;
    return AVATAR_PALETTE[idx];
  }

  function normalizeEmail(email) {
    return typeof email === 'string' ? email.trim().toLowerCase() : '';
  }

  function isValidEmailFormat(email) {
    const e = normalizeEmail(email);
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
  }

  function deriveDisplayNameFromEmail(email, provider) {
    const norm = normalizeEmail(email);
    const local = norm && norm.includes('@') ? norm.split('@')[0] : '';
    const cleaned = local
      .replace(/[._-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned) {
      const titled = cleaned
        .split(' ')
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ')
        .slice(0, 40);
      if (titled.length >= 2) return titled;
    }
    return `${providerDisplayName(provider)} User`;
  }

  function providerDisplayName(provider) {
    if (provider === 'google') return 'Google';
    if (provider === 'apple') return 'Apple ID';
    if (provider === 'telegram') return 'Telegram';
    return 'Пароль';
  }

  function evaluatePasswordStrength(password) {
    const pw = typeof password === 'string' ? password : '';
    const checks = {
      minLength: pw.length >= 8,
      hasLower: /[a-z\u0430-\u044f\u0451\u0454\u0456\u0457\u0491]/.test(pw),
      hasUpper: /[A-Z\u0410-\u042f\u0401\u0404\u0406\u0407\u0490]/.test(pw),
      hasDigit: /\d/.test(pw),
      hasSymbol: /[^A-Za-z0-9\u0400-\u04FF\s]/.test(pw)
    };

    if (!pw.length) {
      return { score: 0, level: 'weak', checks };
    }

    const variety =
      (checks.hasLower ? 1 : 0) +
      (checks.hasUpper ? 1 : 0) +
      (checks.hasDigit ? 1 : 0) +
      (checks.hasSymbol ? 1 : 0);

    let score = 0;
    if (!checks.minLength) {
      score = pw.length >= 6 && variety >= 2 ? 1 : 0;
    } else {
      score = 1;
      if (variety >= 2) score++;
      if (variety >= 3) score++;
      if (variety >= 4 || (pw.length >= 12 && variety >= 3)) score++;
    }

    if (score > 4) score = 4;
    const level = score <= 1 ? 'weak' : score === 2 ? 'fair' : score === 3 ? 'good' : 'strong';
    return { score, level, checks };
  }

  // =========================================================================
  // Internal State & Event Bus
  // =========================================================================
  const listeners = new Map();
  let activeSession = null;
  let runtimeOAuth2ProxyDetected = false;
  let lifecycleWired = false;
  let inactivityTimerId = null;
  let lastActivityTouchAt = 0;
  const loadedScriptPromises = new Map();

  function on(event, handler) {
    if (typeof event !== 'string' || typeof handler !== 'function') return;
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(handler);
  }

  function off(event, handler) {
    if (!listeners.has(event)) return;
    listeners.get(event).delete(handler);
  }

  function emit(event, payload) {
    const set = listeners.get(event);
    if (!set || set.size === 0) return;
    for (const fn of Array.from(set)) {
      try {
        fn(payload);
      } catch (err) {
        if (typeof console !== 'undefined' && console.error) {
          console.error('[LaconioAuth] Event handler error for', event, err);
        }
      }
    }
  }

  // =========================================================================
  // Accounts & Policy Persistence
  // =========================================================================
  function normalizeAccountRecord(raw) {
    if (!raw || typeof raw !== 'object' || !raw.id) return null;
    const provider = VALID_PROVIDERS.has(raw.provider) ? raw.provider : 'password';
    const linked = Array.isArray(raw.linkedProviders)
      ? Array.from(new Set(raw.linkedProviders.filter((p) => VALID_PROVIDERS.has(p))))
      : [provider];
    if (!linked.includes(provider)) linked.unshift(provider);

    const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Пользователь';
    const status = VALID_STATUSES.has(raw.status) ? raw.status : 'online';
    const avatarType = VALID_AVATAR_TYPES.has(raw.avatarType) ? raw.avatarType : 'initials';

    const rec = {
      id: String(raw.id),
      provider,
      providerUid: raw.providerUid != null ? String(raw.providerUid) : null,
      linkedProviders: linked,
      email: normalizeEmail(raw.email),
      username: typeof raw.username === 'string' ? raw.username.trim().replace(/^@+/, '') : 'user',
      name,
      initials: typeof raw.initials === 'string' && raw.initials.trim() ? raw.initials.trim() : computeInitials(name),
      title: typeof raw.title === 'string' ? raw.title : '',
      status,
      avatarType,
      avatarColor: typeof raw.avatarColor === 'string' && raw.avatarColor ? raw.avatarColor : pickAvatarColor(raw.id),
      avatarEmojiChar: typeof raw.avatarEmojiChar === 'string' ? raw.avatarEmojiChar : '',
      avatarEmojiImage: typeof raw.avatarEmojiImage === 'string' ? raw.avatarEmojiImage : '',
      avatarImageUrl: typeof raw.avatarImageUrl === 'string' ? raw.avatarImageUrl : '',
      googleVerified: Boolean(raw.googleVerified),
      passwordHash: typeof raw.passwordHash === 'string' ? raw.passwordHash : null,
      passwordSalt: typeof raw.passwordSalt === 'string' ? raw.passwordSalt : null,
      passwordAlgo:
        raw.passwordAlgo === ALGO_WEBCRYPTO_PBKDF2 || raw.passwordAlgo === ALGO_JS_PBKDF2
          ? raw.passwordAlgo
          : null,
      createdAt: Number(raw.createdAt) || Date.now(),
      lastLoginAt: Number(raw.lastLoginAt) || Date.now(),
      signedInOnDevice: Boolean(raw.signedInOnDevice)
    };
    if (raw._providerUids && typeof raw._providerUids === 'object') {
      rec._providerUids = Object.assign({}, raw._providerUids);
    }
    return rec;
  }

  function cloneAccount(acc) {
    if (!acc) return null;
    return {
      id: acc.id,
      provider: acc.provider,
      providerUid: acc.providerUid,
      linkedProviders: Array.isArray(acc.linkedProviders) ? acc.linkedProviders.slice() : [acc.provider],
      email: acc.email,
      username: acc.username,
      name: acc.name,
      initials: acc.initials,
      title: acc.title,
      status: acc.status,
      avatarType: acc.avatarType,
      avatarColor: acc.avatarColor,
      avatarEmojiChar: acc.avatarEmojiChar,
      avatarEmojiImage: acc.avatarEmojiImage,
      avatarImageUrl: acc.avatarImageUrl,
      googleVerified: acc.googleVerified,
      passwordHash: acc.passwordHash,
      passwordSalt: acc.passwordSalt,
      passwordAlgo: acc.passwordAlgo,
      createdAt: acc.createdAt,
      lastLoginAt: acc.lastLoginAt,
      signedInOnDevice: acc.signedInOnDevice
    };
  }

  function loadRawAccounts() {
    const arr = readJson('local', STORAGE_KEYS.ACCOUNTS, []);
    if (!Array.isArray(arr)) return [];
    const out = [];
    for (const item of arr) {
      const norm = normalizeAccountRecord(item);
      if (norm) out.push(norm);
    }
    return out;
  }

  function saveRawAccounts(accounts) {
    writeJson('local', STORAGE_KEYS.ACCOUNTS, accounts);
  }

  function getSessionPolicy() {
    const stored = readJson('local', STORAGE_KEYS.POLICY, null);
    if (!stored || typeof stored !== 'object') {
      return {
        autoLogin: DEFAULT_POLICY.autoLogin,
        persistenceMode: DEFAULT_POLICY.persistenceMode,
        inactivityTimeoutMin: DEFAULT_POLICY.inactivityTimeoutMin
      };
    }
    const autoLogin = typeof stored.autoLogin === 'boolean' ? stored.autoLogin : DEFAULT_POLICY.autoLogin;
    const persistenceMode =
      stored.persistenceMode === 'session' || stored.persistenceMode === 'persistent'
        ? stored.persistenceMode
        : DEFAULT_POLICY.persistenceMode;
    const rawTimeout = Number(stored.inactivityTimeoutMin);
    const inactivityTimeoutMin = Number.isFinite(rawTimeout) && rawTimeout >= 0 ? Math.floor(rawTimeout) : 0;
    return { autoLogin, persistenceMode, inactivityTimeoutMin };
  }

  function shouldPersistSessionToLocal(policy) {
    const p = policy || getSessionPolicy();
    return Boolean(p.autoLogin && p.persistenceMode === 'persistent');
  }

  function writeSessionToStores(session, policy) {
    const p = policy || getSessionPolicy();
    if (!session) {
      storageRemove('session', STORAGE_KEYS.SESSION_TAB);
      storageRemove('local', STORAGE_KEYS.SESSION_PERSISTENT);
      return;
    }
    writeJson('session', STORAGE_KEYS.SESSION_TAB, session);
    if (shouldPersistSessionToLocal(p)) {
      writeJson('local', STORAGE_KEYS.SESSION_PERSISTENT, session);
    } else {
      storageRemove('local', STORAGE_KEYS.SESSION_PERSISTENT);
    }
  }

  function clearSessionStores() {
    activeSession = null;
    storageRemove('session', STORAGE_KEYS.SESSION_TAB);
    storageRemove('local', STORAGE_KEYS.SESSION_PERSISTENT);
  }

  function isSessionExpired(session, policy) {
    if (!session || typeof session !== 'object' || !session.accountId) return true;
    const p = policy || getSessionPolicy();
    const timeoutMin = Number(p.inactivityTimeoutMin) || 0;
    if (timeoutMin <= 0) return false;
    const lastTs = Number(session.lastActiveAt) || Number(session.createdAt) || 0;
    if (!lastTs) return false;
    return Date.now() - lastTs >= timeoutMin * 60 * 1000;
  }

  function createAndPersistSession(account) {
    const now = Date.now();
    const sess = {
      sessionId: randomId('sess', 12),
      accountId: account.id,
      createdAt: now,
      lastActiveAt: now,
      provider: account.provider
    };
    activeSession = sess;
    lastActivityTouchAt = now;
    writeSessionToStores(sess, getSessionPolicy());
    return sess;
  }

  function setSessionPolicy(patch) {
    const current = getSessionPolicy();
    const next = Object.assign({}, current);
    if (patch && typeof patch === 'object') {
      if (typeof patch.autoLogin === 'boolean') {
        next.autoLogin = patch.autoLogin;
      }
      if (patch.persistenceMode === 'persistent' || patch.persistenceMode === 'session') {
        next.persistenceMode = patch.persistenceMode;
      }
      if (patch.inactivityTimeoutMin !== undefined && patch.inactivityTimeoutMin !== null) {
        const val = Number(patch.inactivityTimeoutMin);
        if (Number.isFinite(val) && val >= 0) {
          next.inactivityTimeoutMin = Math.floor(val);
        }
      }
    }
    writeJson('local', STORAGE_KEYS.POLICY, next);
    if (activeSession) {
      writeSessionToStores(activeSession, next);
    } else if (!shouldPersistSessionToLocal(next)) {
      storageRemove('local', STORAGE_KEYS.SESSION_PERSISTENT);
    }
    ensureInactivityTimer();
    emit('policy-changed', { policy: Object.assign({}, next) });
    return { ok: true, policy: Object.assign({}, next) };
  }

  function applyAuthFormAutoLoginOption(autoLoginOpt) {
    if (typeof autoLoginOpt !== 'boolean') return;
    if (autoLoginOpt) {
      setSessionPolicy({ autoLogin: true, persistenceMode: 'persistent' });
    } else {
      setSessionPolicy({ autoLogin: false });
    }
  }

  // =========================================================================
  // Nickname, Email & Username Validation & Suggestion
  // =========================================================================
  function validateNickname(name) {
    const normalized = typeof name === 'string' ? name.trim() : '';
    if (!normalized) {
      return {
        ok: false,
        normalized: '',
        error: 'Введите никнейм (минимум 2 символа).',
        errorCode: 'NICKNAME_REQUIRED'
      };
    }
    if (normalized.length < 2) {
      return {
        ok: false,
        normalized,
        error: 'Никнейм должен содержать минимум 2 символа.',
        errorCode: 'NICKNAME_TOO_SHORT'
      };
    }
    if (normalized.length > 40) {
      return {
        ok: false,
        normalized,
        error: 'Никнейм не должен превышать 40 символов.',
        errorCode: 'NICKNAME_TOO_LONG'
      };
    }
    return { ok: true, normalized };
  }

  function validateEmail(email, opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const normalized = normalizeEmail(email);
    if (!normalized) {
      return {
        ok: false,
        normalized: '',
        error: 'Введите адрес электронной почты.',
        errorCode: 'EMAIL_REQUIRED'
      };
    }
    if (!isValidEmailFormat(normalized)) {
      return {
        ok: false,
        normalized,
        error: 'Введите корректный адрес электронной почты.',
        errorCode: 'INVALID_EMAIL'
      };
    }
    if (o.checkUnique) {
      const excludeId = o.excludeAccountId;
      const accounts = loadRawAccounts();
      const conflict = accounts.find(
        (acc) =>
          acc.id !== excludeId &&
          typeof acc.email === 'string' &&
          acc.email.toLowerCase() === normalized
      );
      if (conflict) {
        return {
          ok: false,
          normalized,
          error: 'Эта электронная почта уже зарегистрирована',
          errorCode: 'EMAIL_TAKEN'
        };
      }
    }
    return { ok: true, normalized };
  }

  function validateUsername(username, excludeAccountId) {
    const raw = typeof username === 'string' ? username.trim().replace(/^@+/, '') : '';
    const normalized = raw.toLowerCase();
    if (!normalized) {
      return {
        ok: false,
        normalized: '',
        error: 'Укажите @username (от 2 до 24 символов).',
        errorCode: 'USERNAME_REQUIRED'
      };
    }
    if (normalized.length < 2 || normalized.length > 24) {
      return {
        ok: false,
        normalized,
        error: '@username должен содержать от 2 до 24 символов.',
        errorCode: 'USERNAME_LENGTH'
      };
    }
    if (!/^[a-zA-Z0-9._-]{2,24}$/.test(normalized)) {
      return {
        ok: false,
        normalized,
        error: '@username может содержать только латинские буквы, цифры, точку, дефис и подчёркивание.',
        errorCode: 'USERNAME_FORMAT'
      };
    }
    const accounts = loadRawAccounts();
    const conflict = accounts.find(
      (acc) =>
        acc.id !== excludeAccountId &&
        typeof acc.username === 'string' &&
        acc.username.toLowerCase() === normalized
    );
    if (conflict) {
      return {
        ok: false,
        normalized,
        error: 'Этот @username уже занят другим аккаунтом.',
        errorCode: 'USERNAME_TAKEN'
      };
    }
    return { ok: true, normalized };
  }

  function suggestUsername(seed) {
    let base = String(seed || '').trim();
    if (base.includes('@')) {
      base = base.split('@')[0];
    }
    base = transliterate(base)
      .replace(/^@+/, '')
      .replace(/[\s]+/g, '_')
      .replace(/[^a-z0-9._-]/g, '')
      .replace(/[._-]{2,}/g, '_')
      .replace(/^[._-]+|[._-]+$/g, '');

    if (base.length < 2) base = 'user';
    if (base.length > 20) base = base.slice(0, 20);

    if (validateUsername(base).ok) return base;
    for (let i = 1; i <= 999; i++) {
      const candidate = `${base.slice(0, Math.max(2, 24 - String(i).length))}${i}`;
      if (validateUsername(candidate).ok) return candidate;
    }
    return `user_${Math.floor(1000 + Math.random() * 9000)}`;
  }

  // =========================================================================
  // State Getters
  // =========================================================================
  function getCurrentAccountId() {
    if (!activeSession || !activeSession.accountId) return null;
    return activeSession.accountId;
  }

  function getAccountById(id) {
    if (!id) return null;
    const acc = loadRawAccounts().find((a) => a.id === id);
    return acc ? cloneAccount(acc) : null;
  }

  function getCurrentAccount() {
    const id = getCurrentAccountId();
    if (!id) return null;
    return getAccountById(id);
  }

  function isAuthenticated() {
    return Boolean(getCurrentAccount());
  }

  function getAccounts() {
    const activeId = getCurrentAccountId();
    const accounts = loadRawAccounts();
    accounts.sort((a, b) => {
      const aActive = a.id === activeId ? 1 : 0;
      const bActive = b.id === activeId ? 1 : 0;
      if (aActive !== bActive) return bActive - aActive;
      const aSigned = a.signedInOnDevice ? 1 : 0;
      const bSigned = b.signedInOnDevice ? 1 : 0;
      if (aSigned !== bSigned) return bSigned - aSigned;
      return (b.lastLoginAt || 0) - (a.lastLoginAt || 0);
    });
    return accounts.map(cloneAccount);
  }

  function getAccountStorageKeys(accountId) {
    const safeId = String(accountId || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
    return {
      profileLocalKey: `crm_laconio_acc_${safeId}_profile_v1`,
      logoLocalKey: `crm_laconio_acc_${safeId}_logo_v1`,
      prefsLocalKey: `crm_laconio_user_prefs_${safeId}_v1`,
      idbProfileKey: `acc:${safeId}:profileStateV1`,
      idbAvatarKey: `acc:${safeId}:userProfileAvatar`,
      idbLogoKey: `acc:${safeId}:customLogoV2`,
      idbWorkspaceKey: `acc:${safeId}:workspaceServersV1`
    };
  }

  function hasLegacyV14Profile() {
    if (storageGet('local', STORAGE_KEYS.MIGRATED) === '1') return false;
    return Boolean(storageGet('local', STORAGE_KEYS.LEGACY_PROFILE_STATE));
  }

  function markLegacyMigrated() {
    storageSet('local', STORAGE_KEYS.MIGRATED, '1');
  }

  // =========================================================================
  // Activity Tracking, Timeout Enforcement & Cross-Tab Sync
  // =========================================================================
  function touchActivity(force) {
    if (!activeSession) return;
    const now = Date.now();
    if (!force && now - lastActivityTouchAt < ACTIVITY_THROTTLE_MS) return;
    lastActivityTouchAt = now;
    activeSession.lastActiveAt = now;
    writeSessionToStores(activeSession, getSessionPolicy());
  }

  function checkInactivityNow() {
    if (!activeSession) return false;
    const policy = getSessionPolicy();
    if (isSessionExpired(activeSession, policy)) {
      const previousAccountId = activeSession.accountId;
      clearSessionStores();
      emit('session-expired', { previousAccountId });
      return true;
    }
    return false;
  }

  function ensureInactivityTimer() {
    if (inactivityTimerId !== null) {
      clearInterval(inactivityTimerId);
      inactivityTimerId = null;
    }
    if (typeof setInterval !== 'function') return;
    const policy = getSessionPolicy();
    if (policy.inactivityTimeoutMin > 0) {
      inactivityTimerId = setInterval(() => {
        checkInactivityNow();
      }, INACTIVITY_CHECK_INTERVAL_MS);
      if (inactivityTimerId && typeof inactivityTimerId.unref === 'function') {
        inactivityTimerId.unref();
      }
    }
  }

  function handleWindowStorageEvent(ev) {
    if (!ev || !ev.key) return;
    const key = ev.key;

    if (key === STORAGE_KEYS.EXPLICIT_LOGOUT) {
      if (ev.newValue === '1' && activeSession) {
        const previousAccountId = activeSession.accountId;
        clearSessionStores();
        emit('logout', { previousAccountId, reason: 'other-tab-logout' });
      }
      return;
    }

    if (key === STORAGE_KEYS.POLICY) {
      const policy = getSessionPolicy();
      if (activeSession) {
        writeSessionToStores(activeSession, policy);
      }
      ensureInactivityTimer();
      emit('policy-changed', { policy });
      return;
    }

    if (key === STORAGE_KEYS.SESSION_PERSISTENT) {
      const policy = getSessionPolicy();
      if (ev.newValue) {
        try {
          const parsed = JSON.parse(ev.newValue);
          if (parsed && parsed.accountId) {
            const target = getAccountById(parsed.accountId);
            if (target) {
              const prevId = getCurrentAccountId();
              activeSession = parsed;
              writeJson('session', STORAGE_KEYS.SESSION_TAB, parsed);
              if (!prevId) {
                emit('login', { account: target, isNew: false });
              } else if (prevId !== parsed.accountId) {
                emit('switch', { fromAccountId: prevId, toAccount: target });
              }
            }
          }
        } catch (_) {}
      } else if (activeSession && shouldPersistSessionToLocal(policy)) {
        const previousAccountId = activeSession.accountId;
        clearSessionStores();
        emit('logout', { previousAccountId, reason: 'other-tab-logout' });
      }
      return;
    }

    if (key === STORAGE_KEYS.ACCOUNTS) {
      const currId = getCurrentAccountId();
      if (currId) {
        const current = getAccountById(currId);
        if (!current) {
          clearSessionStores();
          emit('accounts-changed', { accounts: getAccounts() });
          emit('logout', { previousAccountId: currId, reason: 'account-removed' });
          return;
        }
        emit('account-updated', { account: current });
      }
      emit('accounts-changed', { accounts: getAccounts() });
      return;
    }

    if (key === STORAGE_KEYS.VAULT) {
      emit('vault-changed', {});
    }
  }

  function wireLifecycleListeners() {
    if (lifecycleWired) return;
    lifecycleWired = true;
    ensureInactivityTimer();

    if (typeof globalScope.addEventListener !== 'function') return;

    const onActivity = () => {
      if (!activeSession) return;
      if (checkInactivityNow()) return;
      touchActivity(false);
    };

    const passiveEvents = ['pointerdown', 'keydown', 'mousemove', 'touchstart', 'scroll'];
    for (const evName of passiveEvents) {
      try {
        globalScope.addEventListener(evName, onActivity, { passive: true, capture: true });
      } catch (_) {}
    }

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          if (!checkInactivityNow()) {
            touchActivity(false);
          }
        }
      });
    }

    try {
      globalScope.addEventListener('storage', handleWindowStorageEvent);
    } catch (_) {}
  }

  // =========================================================================
  // Saved Credentials Vault ("Сохранить пароль на будущее")
  // =========================================================================
  function loadRawVault() {
    const arr = readJson('local', STORAGE_KEYS.VAULT, []);
    return Array.isArray(arr) ? arr.filter((e) => e && typeof e === 'object' && e.accountId) : [];
  }

  function saveRawVault(entries) {
    writeJson('local', STORAGE_KEYS.VAULT, entries);
  }

  async function saveCredentialsToVault(accountOrId, plainPassword) {
    if (typeof plainPassword !== 'string' || !plainPassword.length) return false;
    const acc =
      typeof accountOrId === 'string'
        ? getAccountById(accountOrId)
        : accountOrId && accountOrId.id
          ? accountOrId
          : null;
    if (!acc || !acc.id) return false;

    const secret = await encryptVaultSecret(plainPassword);
    const entries = loadRawVault();
    const entry = {
      accountId: acc.id,
      identifier: acc.email || acc.username || acc.id,
      email: acc.email || '',
      username: acc.username || '',
      name: acc.name || '',
      provider: acc.provider || 'password',
      avatarColor: acc.avatarColor || pickAvatarColor(acc.id),
      avatarType: acc.avatarType || 'initials',
      avatarImageUrl: acc.avatarImageUrl || '',
      savedAt: Date.now(),
      secret
    };

    const idx = entries.findIndex((e) => e.accountId === acc.id);
    if (idx >= 0) entries[idx] = entry;
    else entries.unshift(entry);
    saveRawVault(entries);

    // Best-effort Credential Management API integration
    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.credentials &&
        typeof navigator.credentials.store === 'function' &&
        typeof globalScope.PasswordCredential === 'function'
      ) {
        const cred = new globalScope.PasswordCredential({
          id: acc.email || acc.username,
          password: plainPassword,
          name: acc.name || acc.username || ''
        });
        await navigator.credentials.store(cred);
      }
    } catch (_) {
      // Ignored on unsupported browsers or non-secure origins
    }

    emit('vault-changed', {});
    return true;
  }

  async function getSavedVaultEntries() {
    const entries = loadRawVault();
    const accountsMap = new Map(loadRawAccounts().map((a) => [a.id, a]));
    const mapped = entries.map((e) => {
      const live = accountsMap.get(e.accountId);
      return {
        accountId: e.accountId,
        identifier: (live && (live.email || live.username)) || e.identifier || '',
        email: (live && live.email) || e.email || '',
        username: (live && live.username) || e.username || '',
        name: (live && live.name) || e.name || '',
        provider: (live && live.provider) || e.provider || 'password',
        avatarColor: (live && live.avatarColor) || e.avatarColor || '#ff9900',
        avatarType: (live && live.avatarType) || e.avatarType || 'initials',
        avatarImageUrl: (live && live.avatarImageUrl) || e.avatarImageUrl || '',
        savedAt: Number(e.savedAt) || 0
      };
    });
    mapped.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    return mapped;
  }

  async function getDecryptedPassword(accountId) {
    if (!accountId) return null;
    const entries = loadRawVault();
    const entry = entries.find((e) => e.accountId === accountId);
    if (!entry || !entry.secret) return null;
    return await decryptVaultSecret(entry.secret);
  }

  async function removeSavedCredential(accountId) {
    if (!accountId) return;
    const entries = loadRawVault();
    const next = entries.filter((e) => e.accountId !== accountId);
    if (next.length !== entries.length) {
      saveRawVault(next);
      emit('vault-changed', {});
    }
  }

  async function clearCredentialsVault() {
    saveRawVault([]);
    emit('vault-changed', {});
  }

  async function tryBrowserAutoFill() {
    try {
      if (
        typeof navigator === 'undefined' ||
        !navigator.credentials ||
        typeof navigator.credentials.get !== 'function'
      ) {
        return null;
      }
      const cred = await navigator.credentials.get({
        password: true,
        mediation: 'optional'
      });
      if (cred && cred.type === 'password' && cred.id && cred.password) {
        return {
          identifier: String(cred.id),
          password: String(cred.password)
        };
      }
    } catch (_) {}
    return null;
  }

  // =========================================================================
  // Password Registration & Login
  // =========================================================================
  async function registerWithPassword(params) {
    const p = params && typeof params === 'object' ? params : {};
    const name = typeof p.name === 'string' ? p.name.trim() : '';
    const email = normalizeEmail(p.email);
    const password = typeof p.password === 'string' ? p.password : '';

    if (!name) {
      return { ok: false, error: 'Укажите никнейм.', errorCode: 'NAME_REQUIRED' };
    }
    const nickCheck = validateNickname(name);
    if (!nickCheck.ok) {
      return { ok: false, error: nickCheck.error, errorCode: nickCheck.errorCode };
    }
    const emailCheck = validateEmail(email, { checkUnique: true });
    if (!emailCheck.ok) {
      return { ok: false, error: emailCheck.error, errorCode: emailCheck.errorCode };
    }
    if (password.length < 6) {
      return { ok: false, error: 'Пароль должен содержать минимум 6 символов.', errorCode: 'PASSWORD_TOO_SHORT' };
    }

    const accounts = loadRawAccounts();

    let username = '';
    if (typeof p.username === 'string' && p.username.trim()) {
      const check = validateUsername(p.username);
      if (!check.ok) {
        return { ok: false, error: check.error, errorCode: check.errorCode };
      }
      username = check.normalized;
    } else {
      username = suggestUsername(name || email);
    }

    const hashInfo = await hashPassword(password);
    const now = Date.now();
    const accId = randomId('acc', 8);
    const newAccount = normalizeAccountRecord({
      id: accId,
      provider: 'password',
      providerUid: email,
      linkedProviders: ['password'],
      email,
      username,
      name,
      initials: computeInitials(name),
      title: '',
      status: 'online',
      avatarType: 'initials',
      avatarColor: pickAvatarColor(email || username || accId),
      avatarEmojiChar: '',
      avatarEmojiImage: '',
      avatarImageUrl: '',
      googleVerified: false,
      passwordHash: hashInfo.passwordHash,
      passwordSalt: hashInfo.passwordSalt,
      passwordAlgo: hashInfo.passwordAlgo,
      createdAt: now,
      lastLoginAt: now,
      signedInOnDevice: true
    });

    accounts.push(newAccount);
    saveRawAccounts(accounts);

    if (p.savePassword) {
      await saveCredentialsToVault(newAccount, password);
    }
    if (typeof p.autoLogin === 'boolean') {
      applyAuthFormAutoLoginOption(p.autoLogin);
    }

    storageRemove('local', STORAGE_KEYS.EXPLICIT_LOGOUT);
    const prevId = getCurrentAccountId();
    createAndPersistSession(newAccount);

    const publicAcc = cloneAccount(newAccount);
    emit('accounts-changed', { accounts: getAccounts() });
    if (prevId && prevId !== newAccount.id) {
      emit('switch', { fromAccountId: prevId, toAccount: publicAcc, isNew: true });
    } else {
      emit('login', { account: publicAcc, isNew: true });
    }

    return { ok: true, account: publicAcc };
  }

  async function loginWithPassword(params) {
    const p = params && typeof params === 'object' ? params : {};
    const rawIdentifier = typeof p.identifier === 'string' ? p.identifier.trim() : '';
    const password = typeof p.password === 'string' ? p.password : '';

    if (!rawIdentifier) {
      return { ok: false, error: 'Введите email или @username.', errorCode: 'EMPTY_IDENTIFIER' };
    }
    if (!password) {
      return { ok: false, error: 'Введите пароль.', errorCode: 'EMPTY_PASSWORD' };
    }

    const idLower = rawIdentifier.toLowerCase();
    const handleLower = idLower.replace(/^@+/, '');

    const accounts = loadRawAccounts();
    const idx = accounts.findIndex((a) => {
      if (a.email && a.email.toLowerCase() === idLower) return true;
      if (a.username && handleLower && a.username.toLowerCase() === handleLower) return true;
      return false;
    });

    if (idx < 0) {
      return {
        ok: false,
        error: 'Аккаунт не найден. Проверьте email или @username.',
        errorCode: 'ACCOUNT_NOT_FOUND'
      };
    }

    const acc = accounts[idx];
    if (!acc.passwordHash || !acc.passwordSalt) {
      return {
        ok: false,
        error: `Этот аккаунт использует вход через ${providerDisplayName(acc.provider)}.`,
        errorCode: 'OAUTH_ONLY_ACCOUNT'
      };
    }

    const valid = await verifyPassword(password, acc);
    if (!valid) {
      return { ok: false, error: 'Неверный пароль.', errorCode: 'WRONG_PASSWORD' };
    }

    acc.lastLoginAt = Date.now();
    acc.signedInOnDevice = true;
    accounts[idx] = acc;
    saveRawAccounts(accounts);

    if (p.savePassword) {
      await saveCredentialsToVault(acc, password);
    }
    if (typeof p.autoLogin === 'boolean') {
      applyAuthFormAutoLoginOption(p.autoLogin);
    }

    storageRemove('local', STORAGE_KEYS.EXPLICIT_LOGOUT);
    const prevId = getCurrentAccountId();
    createAndPersistSession(acc);

    const publicAcc = cloneAccount(acc);
    emit('accounts-changed', { accounts: getAccounts() });
    if (prevId && prevId !== acc.id) {
      emit('switch', { fromAccountId: prevId, toAccount: publicAcc });
    } else {
      emit('login', { account: publicAcc, isNew: false });
    }

    return { ok: true, account: publicAcc };
  }

  async function loginWithSavedAccount(accountId, opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const accounts = loadRawAccounts();
    const idx = accounts.findIndex((a) => a.id === accountId);
    if (idx < 0) {
      return { ok: false, error: 'Аккаунт не найден.', errorCode: 'ACCOUNT_NOT_FOUND' };
    }
    const acc = accounts[idx];

    const savedPw = await getDecryptedPassword(acc.id);
    let canAuthorize = false;

    if (savedPw && acc.passwordHash && acc.passwordSalt) {
      canAuthorize = await verifyPassword(savedPw, acc);
      if (!canAuthorize) {
        return {
          ok: false,
          requiresPassword: true,
          error: 'Сохранённый пароль устарел. Введите актуальный пароль.',
          errorCode: 'VAULT_PASSWORD_MISMATCH'
        };
      }
    } else if (acc.signedInOnDevice) {
      canAuthorize = true;
    }

    if (!canAuthorize) {
      return {
        ok: false,
        requiresPassword: true,
        error: 'Для входа в этот аккаунт требуется пароль.',
        errorCode: 'PASSWORD_REQUIRED'
      };
    }

    acc.lastLoginAt = Date.now();
    acc.signedInOnDevice = true;
    accounts[idx] = acc;
    saveRawAccounts(accounts);

    if (typeof o.autoLogin === 'boolean') {
      applyAuthFormAutoLoginOption(o.autoLogin);
    }

    storageRemove('local', STORAGE_KEYS.EXPLICIT_LOGOUT);
    const prevId = getCurrentAccountId();
    createAndPersistSession(acc);

    const publicAcc = cloneAccount(acc);
    emit('accounts-changed', { accounts: getAccounts() });
    if (prevId && prevId !== acc.id) {
      emit('switch', { fromAccountId: prevId, toAccount: publicAcc });
    } else {
      emit('login', { account: publicAcc, isNew: false });
    }

    return { ok: true, account: publicAcc };
  }

  // =========================================================================
  // OAuth Providers (Google, Apple, Telegram + oauth2-proxy)
  // =========================================================================
  function isHttpsOrigin() {
    try {
      return Boolean(
        globalScope &&
        globalScope.location &&
        globalScope.location.protocol === 'https:'
      );
    } catch (_) {
      return false;
    }
  }

  function isFileProtocol() {
    try {
      return Boolean(
        globalScope &&
        globalScope.location &&
        globalScope.location.protocol === 'file:'
      );
    } catch (_) {
      return false;
    }
  }

  function getCurrentRedirectUri() {
    try {
      const loc = globalScope && globalScope.location;
      if (loc) {
        if (
          (loc.protocol === 'http:' || loc.protocol === 'https:') &&
          typeof loc.origin === 'string' &&
          loc.origin &&
          loc.origin !== 'null'
        ) {
          return `${loc.origin}${loc.pathname || '/'}`;
        }
        if (typeof loc.href === 'string' && loc.href) {
          return loc.href.split('#')[0].split('?')[0];
        }
      }
    } catch (_) {}
    return 'https://laconio.local/';
  }

  function cleanTelegramBotUsername(raw) {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^@+/, '').replace(/[^a-zA-Z0-9_]/g, '');
  }

  function saveOAuthState(provider, state) {
    if (!provider || !state) return;
    const map = readJson('session', STORAGE_KEYS.OAUTH_STATE, {});
    const next = map && typeof map === 'object' ? Object.assign({}, map) : {};
    next[provider] = { state: String(state), createdAt: Date.now() };
    writeJson('session', STORAGE_KEYS.OAUTH_STATE, next);
  }

  function readOAuthState(provider) {
    const map = readJson('session', STORAGE_KEYS.OAUTH_STATE, null);
    if (!map || typeof map !== 'object') return null;
    const entry = map[provider];
    return entry && typeof entry.state === 'string' ? entry.state : null;
  }

  function clearOAuthState(provider) {
    const map = readJson('session', STORAGE_KEYS.OAUTH_STATE, null);
    if (!map || typeof map !== 'object') return;
    const next = Object.assign({}, map);
    delete next[provider];
    if (Object.keys(next).length === 0) {
      storageRemove('session', STORAGE_KEYS.OAUTH_STATE);
    } else {
      writeJson('session', STORAGE_KEYS.OAUTH_STATE, next);
    }
  }

  function getProviderConfig() {
    const stored = readJson('local', STORAGE_KEYS.OAUTH_CONFIG, null);
    const cfg = stored && typeof stored === 'object' ? stored : {};
    const googleClientId =
      (typeof cfg.googleClientId === 'string' && cfg.googleClientId.trim()) ||
      String(DEFAULT_OAUTH_CONFIG.googleClientId || '').trim();
    const appleClientId =
      (typeof cfg.appleClientId === 'string' && cfg.appleClientId.trim()) ||
      String(DEFAULT_OAUTH_CONFIG.appleClientId || '').trim();
    const appleRedirectUri =
      (typeof cfg.appleRedirectUri === 'string' && cfg.appleRedirectUri.trim()) ||
      String(DEFAULT_OAUTH_CONFIG.appleRedirectUri || '').trim();
    const telegramBotUsername = cleanTelegramBotUsername(
      (typeof cfg.telegramBotUsername === 'string' && cfg.telegramBotUsername.trim()) ||
      String(DEFAULT_OAUTH_CONFIG.telegramBotUsername || '')
    );
    return {
      googleClientId,
      appleClientId,
      appleRedirectUri,
      telegramBotUsername,
      oauth2ProxyDetected: Boolean(runtimeOAuth2ProxyDetected)
    };
  }

  function saveProviderConfig(partialConfig) {
    const current = getProviderConfig();
    const patch = partialConfig && typeof partialConfig === 'object' ? partialConfig : {};
    const next = {
      googleClientId:
        typeof patch.googleClientId === 'string' ? patch.googleClientId.trim() : current.googleClientId,
      appleClientId:
        typeof patch.appleClientId === 'string' ? patch.appleClientId.trim() : current.appleClientId,
      appleRedirectUri:
        typeof patch.appleRedirectUri === 'string' ? patch.appleRedirectUri.trim() : current.appleRedirectUri,
      telegramBotUsername:
        typeof patch.telegramBotUsername === 'string'
          ? cleanTelegramBotUsername(patch.telegramBotUsername)
          : current.telegramBotUsername
    };
    writeJson('local', STORAGE_KEYS.OAUTH_CONFIG, next);
    return { ok: true, config: getProviderConfig() };
  }

  function isRealProviderConfigured(provider) {
    const cfg = getProviderConfig();
    if (provider === 'google') {
      return Boolean(cfg.googleClientId || cfg.oauth2ProxyDetected);
    }
    if (provider === 'apple') {
      return Boolean(cfg.appleClientId);
    }
    if (provider === 'telegram') {
      return Boolean(cfg.telegramBotUsername);
    }
    return false;
  }

  function getGoogleOAuthRedirectUrl(stateNonce) {
    const cfg = getProviderConfig();
    const state =
      typeof stateNonce === 'string' && stateNonce.trim()
        ? stateNonce.trim()
        : randomId('gstate', 12);
    saveOAuthState('google', state);
    const params = new URLSearchParams({
      client_id: cfg.googleClientId || '',
      redirect_uri: getCurrentRedirectUri(),
      response_type: 'token',
      scope: 'openid email profile',
      prompt: 'select_account',
      state
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  function getAppleOAuthRedirectUrl(stateNonce) {
    const cfg = getProviderConfig();
    const state =
      typeof stateNonce === 'string' && stateNonce.trim()
        ? stateNonce.trim()
        : randomId('astate', 12);
    saveOAuthState('apple', state);
    const redirectUri = cfg.appleRedirectUri || getCurrentRedirectUri();
    const params = new URLSearchParams({
      client_id: cfg.appleClientId || '',
      redirect_uri: redirectUri,
      response_type: 'code id_token',
      response_mode: 'fragment',
      scope: 'name email',
      state
    });
    return `https://appleid.apple.com/auth/authorize?${params.toString()}`;
  }

  function getTelegramBotAuthUrl(botUsernameOverride) {
    const cfg = getProviderConfig();
    const cleanBot =
      typeof botUsernameOverride === 'string' && botUsernameOverride.trim()
        ? cleanTelegramBotUsername(botUsernameOverride)
        : cleanTelegramBotUsername(cfg.telegramBotUsername);
    const nonceBytes = randomBytes(8);
    let nonce = '';
    for (let i = 0; i < nonceBytes.length; i++) {
      nonce += nonceBytes[i].toString(16).padStart(2, '0');
    }
    storageSet('session', STORAGE_KEYS.TG_NONCE, nonce);
    const configured = Boolean(cleanBot);
    const url = configured ? `https://t.me/${cleanBot}?start=laconio_auth_${nonce}` : 'https://t.me/';
    const callbackUrl = `${getCurrentRedirectUri()}?tg_auth=1&id=<tg_id>&username=<user>&first_name=<name>`;
    return {
      configured,
      botUsername: cleanBot,
      url,
      callbackUrl,
      nonce
    };
  }

  function loadExternalScript(src, timeoutMs) {
    if (loadedScriptPromises.has(src)) return loadedScriptPromises.get(src);
    const promise = new Promise((resolve, reject) => {
      if (typeof document === 'undefined' || !document.head) {
        reject(new Error('DOM unavailable'));
        return;
      }
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing && existing.dataset.laconioLoaded === '1') {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.defer = true;
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          loadedScriptPromises.delete(src);
          reject(new Error(`Timeout loading ${src}`));
        }
      }, timeoutMs || 10000);

      script.onload = () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          script.dataset.laconioLoaded = '1';
          resolve();
        }
      };
      script.onerror = () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          loadedScriptPromises.delete(src);
          reject(new Error(`Failed to load ${src}`));
        }
      };
      document.head.appendChild(script);
    });
    loadedScriptPromises.set(src, promise);
    return promise;
  }

  function decodeJwtPayload(token) {
    if (typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length < 2) return null;
    try {
      const jsonStr = bytesToUtf8(base64UrlToBytes(parts[1]));
      const parsed = JSON.parse(jsonStr);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  async function probeOAuth2ProxyUserinfo() {
    if (typeof fetch !== 'function' || isFileProtocol()) return null;
    try {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 2500) : null;
      const resp = await fetch('/oauth2/userinfo', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
        signal: controller ? controller.signal : undefined
      });
      if (timer) clearTimeout(timer);
      if (!resp || !resp.ok) return null;
      const ct = (resp.headers && resp.headers.get('content-type')) || '';
      if (!ct.toLowerCase().includes('json')) return null;
      const info = await resp.json();
      if (!info || typeof info !== 'object') return null;

      const email = normalizeEmail(info.email);
      const prefUser = typeof info.preferredUsername === 'string' ? info.preferredUsername.trim() : '';
      const rawUser = typeof info.user === 'string' ? info.user.trim() : '';
      const rawName = typeof info.name === 'string' ? info.name.trim() : '';
      if (!email && !prefUser && !rawName && !rawUser) return null;

      runtimeOAuth2ProxyDetected = true;
      const emailLocal = email ? email.split('@')[0] : '';
      return {
        providerUid: String(info.sub || info.user || email || prefUser),
        email,
        name: rawName || prefUser || emailLocal || rawUser || 'Google User',
        username: prefUser || emailLocal || rawUser || '',
        avatarImageUrl: typeof info.picture === 'string' ? info.picture.trim() : '',
        rawClaims: info
      };
    } catch (_) {
      return null;
    }
  }

  function navigateToOAuthUrl(url) {
    try {
      if (globalScope && globalScope.location) {
        if (typeof globalScope.location.assign === 'function') {
          globalScope.location.assign(url);
        } else {
          globalScope.location.href = url;
        }
        return true;
      }
    } catch (_) {}
    return false;
  }

  async function startRealGoogleOAuth(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const preferRedirect = Boolean(o.preferRedirect);
    const cfg = getProviderConfig();

    // 1) oauth2-proxy reverse-proxy integration
    if (cfg.oauth2ProxyDetected) {
      const proxyProfile = await probeOAuth2ProxyUserinfo();
      if (proxyProfile) {
        return { ok: true, profile: proxyProfile };
      }
      if (!isFileProtocol() && globalScope && globalScope.location) {
        const rd = `${globalScope.location.pathname || '/'}${globalScope.location.search || ''}`;
        const proxyStartUrl = `/oauth2/start?rd=${encodeURIComponent(rd)}`;
        navigateToOAuthUrl(proxyStartUrl);
        return { ok: true, redirecting: true, provider: 'google', url: proxyStartUrl };
      }
    }

    // 2) Direct Google OAuth2 (GIS popup or standard OAuth2 redirect)
    if (cfg.googleClientId) {
      if (preferRedirect || typeof document === 'undefined') {
        const redirectUrl = getGoogleOAuthRedirectUrl();
        navigateToOAuthUrl(redirectUrl);
        return { ok: true, redirecting: true, provider: 'google', url: redirectUrl };
      }

      try {
        await loadExternalScript('https://accounts.google.com/gsi/client', 10000);
        if (!globalScope.google || !globalScope.google.accounts || !globalScope.google.accounts.oauth2) {
          const redirectUrl = getGoogleOAuthRedirectUrl();
          navigateToOAuthUrl(redirectUrl);
          return { ok: true, redirecting: true, provider: 'google', url: redirectUrl };
        }
        const tokenResp = await new Promise((resolve) => {
          let finished = false;
          const finish = (val) => {
            if (!finished) {
              finished = true;
              resolve(val);
            }
          };
          const client = globalScope.google.accounts.oauth2.initTokenClient({
            client_id: cfg.googleClientId,
            scope: 'openid email profile',
            callback: (resp) => {
              if (resp && resp.access_token) {
                finish({ ok: true, accessToken: resp.access_token });
              } else {
                finish({
                  ok: false,
                  cancelled: true,
                  error: (resp && resp.error_description) || 'Вход через Google отменён.'
                });
              }
            },
            error_callback: (err) => {
              const isBlocked = err && err.type === 'popup_failed_to_open';
              finish({
                ok: false,
                popupBlocked: Boolean(isBlocked),
                cancelled: err && err.type === 'popup_closed',
                error: 'Окно авторизации Google было закрыто или заблокировано.'
              });
            }
          });
          client.requestAccessToken({ prompt: 'select_account' });
        });

        if (!tokenResp.ok) {
          if (tokenResp.popupBlocked) {
            const redirectUrl = getGoogleOAuthRedirectUrl();
            navigateToOAuthUrl(redirectUrl);
            return { ok: true, redirecting: true, provider: 'google', url: redirectUrl };
          }
          return tokenResp;
        }

        const userResp = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenResp.accessToken}` }
        });
        if (!userResp.ok) {
          return { ok: false, error: 'Не удалось получить профиль Google.', errorCode: 'GOOGLE_USERINFO_FAILED' };
        }
        const info = await userResp.json();
        const email = normalizeEmail(info.email);
        return {
          ok: true,
          profile: {
            providerUid: String(info.sub || email),
            email,
            name: (typeof info.name === 'string' && info.name.trim()) || (email ? email.split('@')[0] : 'Google User'),
            username: email ? email.split('@')[0] : '',
            avatarImageUrl: typeof info.picture === 'string' ? info.picture : '',
            rawClaims: info
          }
        };
      } catch (_) {
        const redirectUrl = getGoogleOAuthRedirectUrl();
        navigateToOAuthUrl(redirectUrl);
        return { ok: true, redirecting: true, provider: 'google', url: redirectUrl };
      }
    }

    // 3) Neither oauth2-proxy nor googleClientId configured
    return { ok: false, fallbackRequired: true };
  }

  async function startRealAppleOAuth(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const preferRedirect = Boolean(o.preferRedirect);
    const cfg = getProviderConfig();

    if (!cfg.appleClientId) {
      return { ok: false, fallbackRequired: true };
    }

    if (preferRedirect || !isHttpsOrigin() || typeof document === 'undefined') {
      const redirectUrl = getAppleOAuthRedirectUrl();
      navigateToOAuthUrl(redirectUrl);
      return { ok: true, redirecting: true, provider: 'apple', url: redirectUrl };
    }

    try {
      await loadExternalScript(
        'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js',
        10000
      );
      if (!globalScope.AppleID || !globalScope.AppleID.auth) {
        const redirectUrl = getAppleOAuthRedirectUrl();
        navigateToOAuthUrl(redirectUrl);
        return { ok: true, redirecting: true, provider: 'apple', url: redirectUrl };
      }

      const redirectURI = cfg.appleRedirectUri || getCurrentRedirectUri();

      globalScope.AppleID.auth.init({
        clientId: cfg.appleClientId,
        scope: 'name email',
        redirectURI,
        usePopup: true
      });

      const resp = await globalScope.AppleID.auth.signIn();
      const idToken = resp && resp.authorization && resp.authorization.id_token;
      const claims = decodeJwtPayload(idToken) || {};
      const email = normalizeEmail(
        (resp && resp.user && resp.user.email) || claims.email || ''
      );
      const firstName = (resp && resp.user && resp.user.name && resp.user.name.firstName) || '';
      const lastName = (resp && resp.user && resp.user.name && resp.user.name.lastName) || '';
      const fullName = `${firstName} ${lastName}`.trim() || (email ? deriveDisplayNameFromEmail(email, 'apple') : 'Apple User');
      const isPrivateRelay =
        Boolean(claims.is_private_email === true || claims.is_private_email === 'true') ||
        email.endsWith('@privaterelay.appleid.com');

      return {
        ok: true,
        profile: {
          providerUid: String(claims.sub || email || randomId('apple', 6)),
          email,
          name: fullName,
          username: email ? email.split('@')[0] : fullName,
          avatarImageUrl: '',
          privateRelay: isPrivateRelay,
          rawClaims: claims
        }
      };
    } catch (err) {
      const errCode = err && err.error ? String(err.error) : '';
      if (errCode === 'popup_closed_by_user' || errCode === 'user_cancelled_authorize') {
        return { ok: false, cancelled: true, error: 'Вход через Apple ID отменён.' };
      }
      const redirectUrl = getAppleOAuthRedirectUrl();
      navigateToOAuthUrl(redirectUrl);
      return { ok: true, redirecting: true, provider: 'apple', url: redirectUrl };
    }
  }

  function registerTelegramGlobalCallback() {
    if (!globalScope) return;
    globalScope.__laconioTelegramCallback = function (user) {
      if (!user || typeof user !== 'object') return Promise.resolve({ ok: false, error: 'Нет данных Telegram.' });
      const first = typeof user.first_name === 'string' ? user.first_name.trim() : '';
      const last = typeof user.last_name === 'string' ? user.last_name.trim() : '';
      const fullName = `${first} ${last}`.trim() || user.username || 'Telegram User';
      return completeProviderAuth('telegram', {
        providerUid: String(user.id || user.username || randomId('tg', 6)),
        email: '',
        name: fullName,
        username: typeof user.username === 'string' ? user.username : fullName,
        avatarImageUrl: typeof user.photo_url === 'string' ? user.photo_url : '',
        rawClaims: user
      });
    };
  }

  function getTelegramWidgetConfig() {
    registerTelegramGlobalCallback();
    const cfg = getProviderConfig();
    return {
      configured: Boolean(cfg.telegramBotUsername && isHttpsOrigin()),
      botUsername: cfg.telegramBotUsername || ''
    };
  }

  async function completeProviderAuth(provider, profilePayload, opts) {
    if (!VALID_OAUTH_PROVIDERS.has(provider)) {
      return { ok: false, error: 'Неподдерживаемый провайдер авторизации.', errorCode: 'INVALID_PROVIDER' };
    }
    const payload = profilePayload && typeof profilePayload === 'object' ? profilePayload : {};
    const o = opts && typeof opts === 'object' ? opts : {};

    const email = normalizeEmail(payload.email);
    const rawName = typeof payload.name === 'string' ? payload.name.trim() : '';
    const rawUsername = typeof payload.username === 'string' ? payload.username.trim().replace(/^@+/, '') : '';
    const providerUid =
      payload.providerUid != null && String(payload.providerUid).trim()
        ? String(payload.providerUid).trim()
        : email || rawUsername || randomId(provider, 6);
    const avatarImageUrl = typeof payload.avatarImageUrl === 'string' ? payload.avatarImageUrl.trim() : '';

    const displayName =
      rawName ||
      rawUsername ||
      (email ? email.split('@')[0] : '') ||
      `${providerDisplayName(provider)} User`;

    const accounts = loadRawAccounts();
    const now = Date.now();

    // Upsert lookup: match by (provider, providerUid) OR by non-empty email
    let idx = accounts.findIndex((a) => {
      if (a.provider === provider && a.providerUid && a.providerUid === providerUid) return true;
      if (a._providerUids && a._providerUids[provider] && a._providerUids[provider] === providerUid) return true;
      return false;
    });
    if (idx < 0 && email) {
      idx = accounts.findIndex((a) => a.email && a.email.toLowerCase() === email);
    }

    let isNew = false;
    let account = null;

    if (idx >= 0) {
      account = accounts[idx];
      if (!account.linkedProviders.includes(provider)) {
        account.linkedProviders.push(provider);
      }
      if (!account._providerUids || typeof account._providerUids !== 'object') {
        account._providerUids = {};
      }
      account._providerUids[provider] = providerUid;
      if (account.provider === provider && !account.providerUid) {
        account.providerUid = providerUid;
      }
      if (provider === 'google') {
        account.googleVerified = true;
      }
      if (!account.email && email) {
        account.email = email;
      }
      if (avatarImageUrl && (!account.avatarImageUrl || account.avatarType === 'initials')) {
        account.avatarImageUrl = avatarImageUrl;
        account.avatarType = 'image';
      }
      account.signedInOnDevice = true;
      account.lastLoginAt = now;
      accounts[idx] = account;
    } else {
      isNew = true;
      let chosenUsername = '';
      if (rawUsername) {
        const check = validateUsername(rawUsername);
        chosenUsername = check.ok ? check.normalized : suggestUsername(rawUsername);
      } else {
        chosenUsername = suggestUsername(email || displayName);
      }

      const accId = randomId('acc', 8);
      account = normalizeAccountRecord({
        id: accId,
        provider,
        providerUid,
        linkedProviders: [provider],
        email,
        username: chosenUsername,
        name: displayName,
        initials: computeInitials(displayName),
        title: '',
        status: 'online',
        avatarType: avatarImageUrl ? 'image' : 'initials',
        avatarColor:
          typeof payload.avatarColor === 'string' && payload.avatarColor
            ? payload.avatarColor
            : pickAvatarColor(providerUid || email || accId),
        avatarEmojiChar: '',
        avatarEmojiImage: '',
        avatarImageUrl,
        googleVerified: provider === 'google',
        passwordHash: null,
        passwordSalt: null,
        passwordAlgo: null,
        createdAt: now,
        lastLoginAt: now,
        signedInOnDevice: true,
        _providerUids: { [provider]: providerUid }
      });
      accounts.push(account);
    }

    saveRawAccounts(accounts);

    if (typeof o.autoLogin === 'boolean') {
      applyAuthFormAutoLoginOption(o.autoLogin);
    }

    storageRemove('local', STORAGE_KEYS.EXPLICIT_LOGOUT);
    const prevId = getCurrentAccountId();
    createAndPersistSession(account);

    const publicAcc = cloneAccount(account);
    if (o.emitEvent !== false) {
      emit('accounts-changed', { accounts: getAccounts() });
      if (prevId && prevId !== account.id) {
        emit('switch', { fromAccountId: prevId, toAccount: publicAcc, isNew });
      } else {
        emit('login', { account: publicAcc, isNew });
      }
    }

    return { ok: true, account: publicAcc, isNew };
  }

  async function authProviderWithEmailPassword(provider, params) {
    if (provider !== 'google' && provider !== 'apple') {
      return { ok: false, error: 'Неподдерживаемый провайдер авторизации.', errorCode: 'INVALID_PROVIDER' };
    }
    const p = params && typeof params === 'object' ? params : {};
    const emailCheck = validateEmail(p.email, { checkUnique: false });
    if (!emailCheck.ok) {
      return { ok: false, error: emailCheck.error, errorCode: emailCheck.errorCode };
    }
    const email = emailCheck.normalized;
    const password = typeof p.password === 'string' ? p.password : '';
    if (!password) {
      return { ok: false, error: 'Введите пароль.', errorCode: 'EMPTY_PASSWORD' };
    }
    if (password.length < 6) {
      return { ok: false, error: 'Пароль должен содержать минимум 6 символов.', errorCode: 'PASSWORD_TOO_SHORT' };
    }

    const accounts = loadRawAccounts();
    const now = Date.now();
    const idx = accounts.findIndex((a) => a.email && a.email.toLowerCase() === email);
    let isNew = false;
    let account = null;

    if (idx >= 0) {
      account = accounts[idx];
      if (account.passwordHash && account.passwordSalt) {
        const valid = await verifyPassword(password, account);
        if (!valid) {
          return { ok: false, error: 'Неверный пароль.', errorCode: 'WRONG_PASSWORD' };
        }
      } else {
        const hashInfo = await hashPassword(password);
        account.passwordHash = hashInfo.passwordHash;
        account.passwordSalt = hashInfo.passwordSalt;
        account.passwordAlgo = hashInfo.passwordAlgo;
      }

      if (!account.linkedProviders.includes(provider)) {
        account.linkedProviders.push(provider);
      }
      if (!account._providerUids || typeof account._providerUids !== 'object') {
        account._providerUids = {};
      }
      if (!account._providerUids[provider]) {
        account._providerUids[provider] = email;
      }
      if (provider === 'google') {
        account.googleVerified = true;
      }
      account.lastLoginAt = now;
      account.signedInOnDevice = true;
      accounts[idx] = account;
    } else {
      isNew = true;
      const hashInfo = await hashPassword(password);
      const displayName = deriveDisplayNameFromEmail(email, provider);
      const chosenUsername = suggestUsername(email);
      const accId = randomId('acc', 8);
      account = normalizeAccountRecord({
        id: accId,
        provider,
        providerUid: email,
        linkedProviders: [provider, 'password'],
        email,
        username: chosenUsername,
        name: displayName,
        initials: computeInitials(displayName),
        title: '',
        status: 'online',
        avatarType: 'initials',
        avatarColor: pickAvatarColor(email || accId),
        avatarEmojiChar: '',
        avatarEmojiImage: '',
        avatarImageUrl: '',
        googleVerified: provider === 'google',
        passwordHash: hashInfo.passwordHash,
        passwordSalt: hashInfo.passwordSalt,
        passwordAlgo: hashInfo.passwordAlgo,
        createdAt: now,
        lastLoginAt: now,
        signedInOnDevice: true,
        _providerUids: { [provider]: email }
      });
      if (provider === 'apple' && p.privateRelay) {
        account.privateRelay = true;
      }
      accounts.push(account);
    }

    saveRawAccounts(accounts);

    if (p.savePassword) {
      await saveCredentialsToVault(account, password);
    }
    if (typeof p.autoLogin === 'boolean') {
      applyAuthFormAutoLoginOption(p.autoLogin);
    }

    storageRemove('local', STORAGE_KEYS.EXPLICIT_LOGOUT);
    const prevId = getCurrentAccountId();
    createAndPersistSession(account);

    const publicAcc = cloneAccount(account);
    emit('accounts-changed', { accounts: getAccounts() });
    if (prevId && prevId !== account.id) {
      emit('switch', { fromAccountId: prevId, toAccount: publicAcc, isNew });
    } else {
      emit('login', { account: publicAcc, isNew });
    }

    return { ok: true, account: publicAcc, isNew };
  }

  function cleanOAuthCallbackUrl(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    try {
      if (
        !globalScope ||
        !globalScope.location ||
        !globalScope.history ||
        typeof globalScope.history.replaceState !== 'function'
      ) {
        return;
      }
      const loc = globalScope.location;
      const pathname = loc.pathname || '/';
      let searchStr = loc.search || '';
      let hashStr = loc.hash || '';

      if (o.clearHash) {
        hashStr = '';
      }
      if (o.clearTelegramQuery && searchStr) {
        const sp = new URLSearchParams(searchStr.startsWith('?') ? searchStr.slice(1) : searchStr);
        const tgKeys = ['tg_auth', 'id', 'username', 'first_name', 'last_name', 'photo_url', 'auth_date', 'hash', 'nonce', 'state'];
        for (const k of tgKeys) sp.delete(k);
        const rebuilt = sp.toString();
        searchStr = rebuilt ? `?${rebuilt}` : '';
      }
      globalScope.history.replaceState(null, '', `${pathname}${searchStr}${hashStr}`);
    } catch (_) {}
  }

  function parseTelegramCallbackPayload(paramsObj) {
    if (!paramsObj) return null;
    const rawFlag = paramsObj.get('tg_auth');
    if (!rawFlag) return null;

    let data = null;
    if (rawFlag !== '1' && rawFlag !== 'true') {
      try {
        const decoded = bytesToUtf8(base64UrlToBytes(rawFlag));
        const parsed = JSON.parse(decoded);
        if (parsed && typeof parsed === 'object') data = parsed;
      } catch (_) {
        data = null;
      }
    }

    if (!data) {
      data = {
        id: paramsObj.get('id') || '',
        username: paramsObj.get('username') || '',
        first_name: paramsObj.get('first_name') || '',
        last_name: paramsObj.get('last_name') || '',
        photo_url: paramsObj.get('photo_url') || '',
        nonce: paramsObj.get('nonce') || ''
      };
    }

    const id = data.id != null ? String(data.id).trim() : '';
    const username = typeof data.username === 'string' ? data.username.trim().replace(/^@+/, '') : '';
    const first = typeof data.first_name === 'string' ? data.first_name.trim() : '';
    const last = typeof data.last_name === 'string' ? data.last_name.trim() : '';
    const fallbackName = typeof data.name === 'string' ? data.name.trim() : '';
    const photoUrl = typeof data.photo_url === 'string' ? data.photo_url.trim() : '';
    const nonce = typeof data.nonce === 'string' ? data.nonce.trim() : '';

    if (!id && !username && !first && !fallbackName) return null;

    const storedNonce = storageGet('session', STORAGE_KEYS.TG_NONCE);
    if (nonce && storedNonce && !constantTimeEqualStrings(nonce, storedNonce)) {
      return null;
    }

    const fullName = `${first} ${last}`.trim() || fallbackName || username || 'Telegram User';
    return {
      providerUid: id || username || randomId('tg', 6),
      email: '',
      name: fullName,
      username: username || fullName,
      avatarImageUrl: photoUrl,
      rawClaims: data
    };
  }

  async function processPendingOAuthCallback() {
    if (!globalScope || !globalScope.location) return null;
    const rawHash = typeof globalScope.location.hash === 'string' ? globalScope.location.hash : '';
    const rawSearch = typeof globalScope.location.search === 'string' ? globalScope.location.search : '';
    if (!rawHash && !rawSearch) return null;

    const hashStr = rawHash.startsWith('#') ? rawHash.slice(1) : rawHash;
    const searchStr = rawSearch.startsWith('?') ? rawSearch.slice(1) : rawSearch;
    const hashParams = new URLSearchParams(hashStr);
    const searchParams = new URLSearchParams(searchStr);

    // 1) Google OAuth2 implicit callback (#access_token=...&state=...)
    const googleAccessToken = hashParams.get('access_token');
    if (googleAccessToken) {
      const returnedState = hashParams.get('state') || '';
      const expectedState = readOAuthState('google');
      const stateValid = Boolean(expectedState && returnedState && constantTimeEqualStrings(expectedState, returnedState));
      clearOAuthState('google');
      cleanOAuthCallbackUrl({ clearHash: true });

      if (stateValid && typeof fetch === 'function') {
        try {
          const userResp = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${googleAccessToken}` }
          });
          if (userResp && userResp.ok) {
            const info = await userResp.json();
            const email = normalizeEmail(info && info.email);
            const profile = {
              providerUid: String((info && info.sub) || email || randomId('google', 6)),
              email,
              name:
                (info && typeof info.name === 'string' && info.name.trim()) ||
                (email ? deriveDisplayNameFromEmail(email, 'google') : 'Google User'),
              username: email ? email.split('@')[0] : '',
              avatarImageUrl: info && typeof info.picture === 'string' ? info.picture : '',
              rawClaims: info || {}
            };
            const res = await completeProviderAuth('google', profile, { emitEvent: false });
            if (res && res.ok && res.account) {
              return {
                authenticated: true,
                account: res.account,
                isNew: Boolean(res.isNew),
                reason: 'oauth-callback',
                hasLegacyProfile: hasLegacyV14Profile()
              };
            }
          }
        } catch (_) {}
      }
      return null;
    }

    // 2) Apple Sign-In fragment callback (#id_token=...)
    const appleIdToken = hashParams.get('id_token') || searchParams.get('id_token');
    if (appleIdToken) {
      const returnedState = hashParams.get('state') || searchParams.get('state') || '';
      const expectedState = readOAuthState('apple');
      const stateValid = !expectedState || (returnedState && constantTimeEqualStrings(expectedState, returnedState));
      clearOAuthState('apple');
      cleanOAuthCallbackUrl({ clearHash: true });

      if (stateValid) {
        const claims = decodeJwtPayload(appleIdToken);
        if (claims && (claims.sub || claims.email)) {
          const email = normalizeEmail(claims.email);
          const isPrivateRelay =
            Boolean(claims.is_private_email === true || claims.is_private_email === 'true') ||
            email.endsWith('@privaterelay.appleid.com');
          const profile = {
            providerUid: String(claims.sub || email || randomId('apple', 6)),
            email,
            name: email ? deriveDisplayNameFromEmail(email, 'apple') : 'Apple User',
            username: email ? email.split('@')[0] : '',
            avatarImageUrl: '',
            privateRelay: isPrivateRelay,
            rawClaims: claims
          };
          const res = await completeProviderAuth('apple', profile, { emitEvent: false });
          if (res && res.ok && res.account) {
            return {
              authenticated: true,
              account: res.account,
              isNew: Boolean(res.isNew),
              reason: 'oauth-callback',
              hasLegacyProfile: hasLegacyV14Profile()
            };
          }
        }
      }
      return null;
    }

    // 3) Telegram Bot / Widget callback (?tg_auth=1&id=... or #tg_auth=...)
    const hasSearchTg = searchParams.has('tg_auth');
    const hasHashTg = hashParams.has('tg_auth');
    if (hasSearchTg || hasHashTg) {
      const tgProfile = hasSearchTg
        ? parseTelegramCallbackPayload(searchParams)
        : parseTelegramCallbackPayload(hashParams);
      storageRemove('session', STORAGE_KEYS.TG_NONCE);
      cleanOAuthCallbackUrl({ clearHash: hasHashTg, clearTelegramQuery: hasSearchTg });

      if (tgProfile) {
        const res = await completeProviderAuth('telegram', tgProfile, { emitEvent: false });
        if (res && res.ok && res.account) {
          return {
            authenticated: true,
            account: res.account,
            isNew: Boolean(res.isNew),
            reason: 'oauth-callback',
            hasLegacyProfile: hasLegacyV14Profile()
          };
        }
      }
      return null;
    }

    return null;
  }

  // =========================================================================
  // Multi-Account Switching, Sign Out, Removal & Profile Sync
  // =========================================================================
  async function switchAccount(accountId) {
    if (!accountId) {
      return { ok: false, error: 'Не указан аккаунт для переключения.', errorCode: 'ACCOUNT_REQUIRED' };
    }
    const accounts = loadRawAccounts();
    const idx = accounts.findIndex((a) => a.id === accountId);
    if (idx < 0) {
      return { ok: false, error: 'Аккаунт не найден.', errorCode: 'ACCOUNT_NOT_FOUND' };
    }

    const target = accounts[idx];
    const fromAccountId = getCurrentAccountId();
    if (fromAccountId === target.id) {
      return { ok: true, account: cloneAccount(target) };
    }

    let allowed = Boolean(target.signedInOnDevice);
    if (!allowed) {
      const savedPw = await getDecryptedPassword(target.id);
      if (savedPw && target.passwordHash && target.passwordSalt) {
        allowed = await verifyPassword(savedPw, target);
      }
    }

    if (!allowed) {
      return {
        ok: false,
        requiresPassword: true,
        error: 'Требуется повторный вход для переключения на этот аккаунт.',
        errorCode: 'PASSWORD_REQUIRED'
      };
    }

    target.lastLoginAt = Date.now();
    target.signedInOnDevice = true;
    accounts[idx] = target;
    saveRawAccounts(accounts);

    storageRemove('local', STORAGE_KEYS.EXPLICIT_LOGOUT);
    createAndPersistSession(target);

    const publicTarget = cloneAccount(target);
    emit('accounts-changed', { accounts: getAccounts() });
    if (fromAccountId) {
      emit('switch', { fromAccountId, toAccount: publicTarget });
    } else {
      emit('login', { account: publicTarget, isNew: false });
    }

    return { ok: true, account: publicTarget };
  }

  async function signOut(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const previousAccountId = getCurrentAccountId();
    const accounts = loadRawAccounts();

    if (o.allAccounts) {
      for (const acc of accounts) {
        acc.signedInOnDevice = false;
      }
      saveRawAccounts(accounts);
    } else if (o.accountId && o.accountId !== previousAccountId) {
      const target = accounts.find((a) => a.id === o.accountId);
      if (target) {
        target.signedInOnDevice = false;
        saveRawAccounts(accounts);
        emit('accounts-changed', { accounts: getAccounts() });
      }
      return { ok: true };
    }

    clearSessionStores();
    storageSet('local', STORAGE_KEYS.EXPLICIT_LOGOUT, '1');

    emit('accounts-changed', { accounts: getAccounts() });
    emit('logout', {
      previousAccountId,
      reason: o.reason || 'user'
    });

    return { ok: true };
  }

  async function removeAccount(accountId, opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const deleteData = Boolean(o.deleteData);
    const accounts = loadRawAccounts();
    const idx = accounts.findIndex((a) => a.id === accountId);
    if (idx < 0) {
      return { ok: false, error: 'Аккаунт не найден.', errorCode: 'ACCOUNT_NOT_FOUND' };
    }

    const wasActive = getCurrentAccountId() === accountId;
    accounts.splice(idx, 1);
    saveRawAccounts(accounts);
    await removeSavedCredential(accountId);

    if (deleteData) {
      const keys = getAccountStorageKeys(accountId);
      const safePrefix = `crm_laconio_acc_${String(accountId).replace(/[^a-zA-Z0-9_-]/g, '_')}_`;
      storageRemove('local', keys.profileLocalKey);
      storageRemove('local', keys.logoLocalKey);
      storageRemove('local', keys.prefsLocalKey);
      for (const k of storageListKeys('local')) {
        if (k.startsWith(safePrefix)) {
          storageRemove('local', k);
        }
      }
      const idbPrefix = `acc:${String(accountId).replace(/[^a-zA-Z0-9_-]/g, '_')}:`;
      await idbDeleteKeys(
        [keys.idbProfileKey, keys.idbAvatarKey, keys.idbLogoKey, keys.idbWorkspaceKey],
        idbPrefix
      );
    }

    if (wasActive) {
      const nextCandidates = accounts
        .filter((a) => a.signedInOnDevice)
        .sort((a, b) => (b.lastLoginAt || 0) - (a.lastLoginAt || 0));

      if (nextCandidates.length > 0) {
        const nextAcc = nextCandidates[0];
        nextAcc.lastLoginAt = Date.now();
        saveRawAccounts(accounts);
        createAndPersistSession(nextAcc);
        const publicNext = cloneAccount(nextAcc);
        emit('accounts-changed', { accounts: getAccounts() });
        emit('switch', { fromAccountId: accountId, toAccount: publicNext });
        return { ok: true, switchedToAccount: publicNext, signedOut: false };
      }

      clearSessionStores();
      storageSet('local', STORAGE_KEYS.EXPLICIT_LOGOUT, '1');
      emit('accounts-changed', { accounts: getAccounts() });
      emit('logout', { previousAccountId: accountId, reason: 'account-removed' });
      return { ok: true, switchedToAccount: null, signedOut: true };
    }

    emit('accounts-changed', { accounts: getAccounts() });
    return { ok: true, switchedToAccount: null, signedOut: false };
  }

  function updateActiveAccountProfile(patch) {
    const activeId = getCurrentAccountId();
    if (!activeId || !patch || typeof patch !== 'object') return null;

    const accounts = loadRawAccounts();
    const idx = accounts.findIndex((a) => a.id === activeId);
    if (idx < 0) return null;

    const acc = accounts[idx];

    if (typeof patch.name === 'string' && patch.name.trim()) {
      acc.name = patch.name.trim();
      if (typeof patch.initials !== 'string' || !patch.initials.trim()) {
        acc.initials = computeInitials(acc.name);
      }
    }
    if (typeof patch.initials === 'string' && patch.initials.trim()) {
      acc.initials = patch.initials.trim().slice(0, 4).toUpperCase();
    }
    if (typeof patch.username === 'string' && patch.username.trim()) {
      const check = validateUsername(patch.username, acc.id);
      if (check.ok) {
        acc.username = check.normalized;
      }
    }
    if (typeof patch.email === 'string') {
      const normEmail = normalizeEmail(patch.email);
      if (!normEmail) {
        // Keep existing email if password account requires one
        if (acc.provider !== 'password') acc.email = '';
      } else if (isValidEmailFormat(normEmail)) {
        const emailConflict = accounts.some(
          (other) => other.id !== acc.id && other.email && other.email.toLowerCase() === normEmail
        );
        if (!emailConflict) {
          acc.email = normEmail;
        }
      }
    }
    if (typeof patch.title === 'string') {
      acc.title = patch.title.trim();
    }
    if (typeof patch.status === 'string' && VALID_STATUSES.has(patch.status)) {
      acc.status = patch.status;
    }
    if (typeof patch.avatarType === 'string' && VALID_AVATAR_TYPES.has(patch.avatarType)) {
      acc.avatarType = patch.avatarType;
    }
    if (typeof patch.avatarColor === 'string' && patch.avatarColor.trim()) {
      acc.avatarColor = patch.avatarColor.trim();
    }
    if (typeof patch.avatarEmojiChar === 'string') {
      acc.avatarEmojiChar = patch.avatarEmojiChar;
    }
    if (typeof patch.avatarEmojiImage === 'string') {
      acc.avatarEmojiImage = patch.avatarEmojiImage;
    }
    if (typeof patch.avatarImageUrl === 'string') {
      acc.avatarImageUrl = patch.avatarImageUrl;
    }
    if (typeof patch.googleVerified === 'boolean') {
      acc.googleVerified = patch.googleVerified;
    }

    accounts[idx] = acc;
    saveRawAccounts(accounts);

    // Keep vault entry metadata synced if present
    const vault = loadRawVault();
    const vIdx = vault.findIndex((e) => e.accountId === acc.id);
    if (vIdx >= 0) {
      vault[vIdx].name = acc.name;
      vault[vIdx].username = acc.username;
      vault[vIdx].email = acc.email;
      vault[vIdx].identifier = acc.email || acc.username;
      vault[vIdx].avatarColor = acc.avatarColor;
      vault[vIdx].avatarType = acc.avatarType;
      vault[vIdx].avatarImageUrl = acc.avatarImageUrl;
      saveRawVault(vault);
    }

    const publicAcc = cloneAccount(acc);
    emit('account-updated', { account: publicAcc });
    emit('accounts-changed', { accounts: getAccounts() });
    return publicAcc;
  }

  // =========================================================================
  // Legacy v0.14.3 Profile Import
  // =========================================================================
  async function importLegacyProfileAccount() {
    const rawProfile = storageGet('local', STORAGE_KEYS.LEGACY_PROFILE_STATE);
    if (!rawProfile) {
      return { ok: false, error: 'Локальный профиль v0.14.3 не найден.', errorCode: 'LEGACY_NOT_FOUND' };
    }
    let parsed = null;
    try {
      parsed = JSON.parse(rawProfile);
    } catch (_) {
      return { ok: false, error: 'Не удалось прочитать данные старого профиля.', errorCode: 'LEGACY_CORRUPT' };
    }

    const up = (parsed && parsed.userProfile && typeof parsed.userProfile === 'object')
      ? parsed.userProfile
      : {};
    const legacyAvatar = storageGet('local', STORAGE_KEYS.LEGACY_USER_AVATAR) || '';
    const email = normalizeEmail(up.email);
    const name = (typeof up.name === 'string' && up.name.trim()) || 'Алексей Волков';
    const rawUsername = typeof up.username === 'string' ? up.username.trim().replace(/^@+/, '') : '';
    const usernameCheck = rawUsername ? validateUsername(rawUsername) : { ok: false };
    const username = usernameCheck.ok ? usernameCheck.normalized : suggestUsername(rawUsername || email || name);

    const accounts = loadRawAccounts();
    let acc = email ? accounts.find((a) => a.email && a.email.toLowerCase() === email) : null;
    const now = Date.now();

    if (!acc) {
      const accId = randomId('acc', 8);
      const isGoogle = Boolean(up.googleVerified);
      const avatarImg =
        (typeof up.avatarImageUrl === 'string' && up.avatarImageUrl) || legacyAvatar || '';
      acc = normalizeAccountRecord({
        id: accId,
        provider: isGoogle ? 'google' : 'password',
        providerUid: email || username,
        linkedProviders: [isGoogle ? 'google' : 'password'],
        email,
        username,
        name,
        initials: (typeof up.initials === 'string' && up.initials.trim()) || computeInitials(name),
        title: typeof up.title === 'string' ? up.title : '',
        status: VALID_STATUSES.has(up.status) ? up.status : 'online',
        avatarType: VALID_AVATAR_TYPES.has(up.avatarType)
          ? up.avatarType
          : avatarImg
            ? 'image'
            : 'initials',
        avatarColor: typeof up.avatarColor === 'string' && up.avatarColor ? up.avatarColor : pickAvatarColor(accId),
        avatarEmojiChar: typeof up.avatarEmojiChar === 'string' ? up.avatarEmojiChar : '',
        avatarEmojiImage: typeof up.avatarEmojiImage === 'string' ? up.avatarEmojiImage : '',
        avatarImageUrl: avatarImg,
        googleVerified: isGoogle,
        passwordHash: null,
        passwordSalt: null,
        passwordAlgo: null,
        createdAt: now,
        lastLoginAt: now,
        signedInOnDevice: true
      });
      accounts.push(acc);
    } else {
      acc.signedInOnDevice = true;
      acc.lastLoginAt = now;
    }

    saveRawAccounts(accounts);

    // Copy legacy data into account-isolated storage keys
    const keys = getAccountStorageKeys(acc.id);
    if (!storageGet('local', keys.profileLocalKey)) {
      storageSet('local', keys.profileLocalKey, rawProfile);
    }
    const rawLogo = storageGet('local', STORAGE_KEYS.LEGACY_CUSTOM_LOGO);
    if (rawLogo && !storageGet('local', keys.logoLocalKey)) {
      storageSet('local', keys.logoLocalKey, rawLogo);
    }
    try {
      const idbProfile = await idbGet('profileStateV1');
      if (idbProfile !== null) await idbPut(keys.idbProfileKey, idbProfile);
      const idbAvatar = await idbGet('userProfileAvatar');
      if (idbAvatar !== null) await idbPut(keys.idbAvatarKey, idbAvatar);
      const idbLogo = await idbGet('customLogoV2');
      if (idbLogo !== null) await idbPut(keys.idbLogoKey, idbLogo);
    } catch (_) {}

    markLegacyMigrated();
    storageRemove('local', STORAGE_KEYS.EXPLICIT_LOGOUT);
    const prevId = getCurrentAccountId();
    createAndPersistSession(acc);

    const publicAcc = cloneAccount(acc);
    emit('accounts-changed', { accounts: getAccounts() });
    if (prevId && prevId !== acc.id) {
      emit('switch', { fromAccountId: prevId, toAccount: publicAcc, isNew: false });
    } else {
      emit('login', { account: publicAcc, isNew: false });
    }

    return { ok: true, account: publicAcc };
  }

  // =========================================================================
  // Bootstrap & Lifecycle Init
  // =========================================================================
  async function bootstrap() {
    wireLifecycleListeners();
    registerTelegramGlobalCallback();

    const oauthCallbackResult = await processPendingOAuthCallback();
    if (oauthCallbackResult && oauthCallbackResult.authenticated) {
      return oauthCallbackResult;
    }

    const policy = getSessionPolicy();
    const tabSession = readJson('session', STORAGE_KEYS.SESSION_TAB, null);
    const persistentSession = readJson('local', STORAGE_KEYS.SESSION_PERSISTENT, null);

    let candidateSession = null;
    if (shouldPersistSessionToLocal(policy)) {
      candidateSession =
        (tabSession && tabSession.accountId && getAccountById(tabSession.accountId) ? tabSession : null) ||
        (persistentSession && persistentSession.accountId ? persistentSession : null);
    } else {
      // Session-only or auto-login disabled: clear any stale persistent session
      storageRemove('local', STORAGE_KEYS.SESSION_PERSISTENT);
      candidateSession = tabSession && tabSession.accountId ? tabSession : null;
    }

    if (candidateSession && candidateSession.accountId) {
      const account = getAccountById(candidateSession.accountId);
      if (!account) {
        clearSessionStores();
      } else if (isSessionExpired(candidateSession, policy)) {
        clearSessionStores();
        return {
          authenticated: false,
          account: null,
          reason: 'expired',
          hasLegacyProfile: hasLegacyV14Profile()
        };
      } else {
        candidateSession.lastActiveAt = Date.now();
        activeSession = candidateSession;
        lastActivityTouchAt = candidateSession.lastActiveAt;
        writeSessionToStores(candidateSession, policy);
        return {
          authenticated: true,
          account,
          reason: 'restored',
          hasLegacyProfile: hasLegacyV14Profile()
        };
      }
    }

    if (storageGet('local', STORAGE_KEYS.EXPLICIT_LOGOUT) === '1') {
      return {
        authenticated: false,
        account: null,
        reason: 'signed-out',
        hasLegacyProfile: hasLegacyV14Profile()
      };
    }

    const proxyProfile = await probeOAuth2ProxyUserinfo();
    if (proxyProfile) {
      const res = await completeProviderAuth('google', proxyProfile, { emitEvent: false });
      if (res && res.ok && res.account) {
        return {
          authenticated: true,
          account: res.account,
          reason: 'oauth2-proxy',
          hasLegacyProfile: hasLegacyV14Profile()
        };
      }
    }

    return {
      authenticated: false,
      account: null,
      reason: 'none',
      hasLegacyProfile: hasLegacyV14Profile()
    };
  }

  function init() {
    return bootstrap();
  }

  // Register global Telegram callback immediately on script load
  registerTelegramGlobalCallback();

  // =========================================================================
  // Public API: window.LaconioAuth
  // =========================================================================
  const LaconioAuth = Object.freeze({
    // Lifecycle & Events
    init,
    bootstrap,
    on,
    off,

    // State Getters
    isAuthenticated,
    getCurrentAccount,
    getCurrentAccountId,
    getAccounts,
    getAccountById,
    getAccountStorageKeys,
    hasLegacyV14Profile,
    markLegacyMigrated,

    // Password & Crypto
    evaluatePasswordStrength,
    validateNickname,
    validateEmail,
    validateUsername,
    suggestUsername,
    registerWithPassword,
    loginWithPassword,

    // Saved Credentials Vault
    saveCredentialsToVault,
    getSavedVaultEntries,
    getDecryptedPassword,
    removeSavedCredential,
    clearCredentialsVault,
    tryBrowserAutoFill,
    loginWithSavedAccount,

    // OAuth / Social Providers
    DEFAULT_OAUTH_CONFIG,
    getProviderConfig,
    saveProviderConfig,
    isRealProviderConfigured,
    getGoogleOAuthRedirectUrl,
    getAppleOAuthRedirectUrl,
    getTelegramBotAuthUrl,
    authProviderWithEmailPassword,
    completeProviderAuth,
    startRealGoogleOAuth,
    startRealAppleOAuth,
    getTelegramWidgetConfig,

    // Multi-Account & Session Policy
    switchAccount,
    signOut,
    removeAccount,
    updateActiveAccountProfile,
    getSessionPolicy,
    setSessionPolicy,
    touchActivity,
    importLegacyProfileAccount,

    // Exposed storage key constants & crypto primitives for verification/diagnostics
    STORAGE_KEYS,
    _crypto: Object.freeze({
      sha256,
      hmacSha256,
      pbkdf2Sha256Js,
      constantTimeEqualBytes,
      constantTimeEqualStrings
    })
  });

  if (globalScope) {
    globalScope.LaconioAuth = LaconioAuth;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LaconioAuth;
  }
})(typeof window !== 'undefined' ? window : globalThis);
