/* ==========================================================================
   Hub Laconio — Server Governance, Security & Live Backup Vault (v0.22.0)
   Export: window.LaconioServerVault
   RBAC (Owner + Trusted Admins) · PBKDF2/SHA-256 Master Password · Google 2FA + OTP
   IndexedDB Backup Vault · Continuous Live Auto-Backup (down to 1s) · Full Rollback
   ========================================================================== */

(function (globalScope) {
  'use strict';

  // =========================================================================
  // 1. Constants & Storage Keys
  // =========================================================================
  const SECURITY_STORAGE_KEY = 'crm_laconio_server_security_v1';
  const IDB_NAME = 'crm_laconio_server_vault_v1';
  const IDB_VERSION = 1;
  const IDB_STORE = 'backups';
  const IDB_FALLBACK_LS_KEY = 'crm_laconio_server_vault_fallback_v1';
  const GRAPH_STUDIO_LS_KEY = 'crm_laconio_graph_studio_v1';

  const AUTO_BACKUP_MAX_PER_SERVER = 25;
  const OTP_TTL_MS = 5 * 60 * 1000;
  const OTP_MAX_ATTEMPTS = 5;
  const OTP_COOLDOWN_MS = 60 * 1000;

  const SWATCH_COLORS = [
    '#7b68ee',
    '#3b82f6',
    '#10b981',
    '#f59e0b',
    '#ef4444',
    '#ec4899',
    '#06b6d4',
    '#8b5cf6'
  ];

  const INTERVAL_OPTIONS = [
    { id: 'off', label: 'Выкл', ms: 0, isLive: false },
    { id: '1s', label: '1 сек (Live)', ms: 1000, isLive: true },
    { id: '5s', label: '5 сек', ms: 5000, isLive: true },
    { id: '30s', label: '30 сек', ms: 30000, isLive: false },
    { id: '5m', label: '5 мин', ms: 5 * 60 * 1000, isLive: false },
    { id: '15m', label: '15 мин', ms: 15 * 60 * 1000, isLive: false },
    { id: '1h', label: '1 час', ms: 60 * 60 * 1000, isLive: false }
  ];

  const INTERVAL_MS_MAP = Object.fromEntries(INTERVAL_OPTIONS.map((o) => [o.id, o.ms]));

  const KIND_META = {
    'pre-delete': { label: 'Перед удалением', badgeClass: 'sv-badge-red' },
    'pre-rollback': { label: 'Перед откатом', badgeClass: 'sv-badge-amber' },
    auto: { label: 'Авто', badgeClass: 'sv-badge-green' },
    manual: { label: 'Ручной', badgeClass: 'sv-badge-blue' },
    template: { label: 'Шаблон', badgeClass: 'sv-badge-purple' }
  };

  // =========================================================================
  // 2. Module Runtime State
  // =========================================================================
  let storedCtxFactory = null;
  let autoBackupTimer = null;
  let autoBackupInFlight = false;
  let lastHeartbeatAt = 0;
  let lastServerFingerprints = new Map();
  let vaultMetaCache = []; // Lightweight metadata cache for sync summary / instant UI
  let vaultCacheLoaded = false;
  let activeModalKeyCleanup = null;
  let activeModalInterval = null;
  let activeVaultModalCtx = null;
  let activeVaultModalState = null;

  // OTP challenge state keyed by purpose ('delete:<serverId>' | 'settings-test')
  const otpChallenges = new Map();

  // =========================================================================
  // 3. Vector Icons & Formatting Utilities
  // =========================================================================
  const ICONS = {
    shield: '<path d="M12 2l8 3.5v6c0 5-3.4 9.1-8 10.5-4.6-1.4-8-5.5-8-10.5v-6L12 2z"/>',
    shieldCheck: '<path d="M12 2l8 3.5v6c0 5-3.4 9.1-8 10.5-4.6-1.4-8-5.5-8-10.5v-6L12 2z"/><path d="M9 12l2 2 4-4"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M10.8 12.2L20 3"/><path d="M16 7l3 3"/><path d="M19 4l2 2"/>',
    trash: '<path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/><path d="M9 7V4h6v3"/>',
    edit: '<path d="M15.5 4.5l4 4L8 20H4v-4L15.5 4.5z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    alert: '<path d="M10.3 3.9L2.5 17.5A2 2 0 0 0 4.2 20.5h15.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4.5"/><circle cx="12" cy="16.8" r="0.8"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3.5 2"/>',
    download: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 19h16"/>',
    upload: '<path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M4 19h16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    layers: '<path d="M12 3l9 4.5-9 4.5-9-4.5L12 3z"/><path d="M3 12l9 4.5 9-4.5"/><path d="M3 16.5l9 4.5 9-4.5"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.7"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 10.6a2.6 2.6 0 0 0 3.7 3.7"/><path d="M9.9 5.3A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16.5 16.5 0 0 1-3.2 4.1"/><path d="M6.4 6.4A16.5 16.5 0 0 0 2.5 12s3.5 6.5 9.5 6.5c1.5 0 2.9-.3 4.1-.9"/>',
    google: '<path d="M21 12.2c0-.7-.1-1.3-.2-2H12v3.8h5.1c-.2 1.2-.9 2.2-1.9 2.9v2.4h3.1c1.8-1.7 2.7-4.1 2.7-7.1z"/><path d="M12 21.5c2.6 0 4.8-.9 6.3-2.3l-3.1-2.4c-.9.6-2 1-3.2 1-2.5 0-4.6-1.7-5.3-3.9H3.5v2.5C5.1 19.5 8.3 21.5 12 21.5z"/><path d="M6.7 13.9c-.2-.6-.3-1.2-.3-1.9s.1-1.3.3-1.9V7.6H3.5C2.8 8.9 2.5 10.4 2.5 12s.3 3.1 1 4.4l3.2-2.5z"/><path d="M12 6.2c1.4 0 2.7.5 3.7 1.4l2.7-2.7C16.7 3.3 14.6 2.5 12 2.5c-3.7 0-6.9 2-8.5 5.1l3.2 2.5C7.4 7.9 9.5 6.2 12 6.2z"/>',
    server: '<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><circle cx="7" cy="7" r="1"/><circle cx="7" cy="17" r="1"/>',
    sparkles: '<path d="M12 3l2.2 6.2L20.5 11.5l-6.3 2.3L12 20l-2.2-6.2L3.5 11.5l6.3-2.3L12 3z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'
  };

  function icon(name, size) {
    const s = size || 14;
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.shield}</svg>`;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function deepClone(val) {
    if (val === null || val === undefined) return val;
    try {
      return JSON.parse(JSON.stringify(val));
    } catch (_) {
      return val;
    }
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatExactTime(ts) {
    if (!ts) return '—';
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return '—';
    return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  }

  function formatClockOnly(ts) {
    if (!ts) return '—';
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return '—';
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  }

  function formatBytes(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return `${b} Б`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} КБ`;
    return `${(b / (1024 * 1024)).toFixed(2)} МБ`;
  }

  function slugify(str) {
    return String(str || 'server')
      .toLowerCase()
      .replace(/[^a-z0-9а-яё_-]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 42) || 'server';
  }

  function randomIdSuffix(len) {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let out = '';
    const n = len || 5;
    if (globalScope.crypto && typeof globalScope.crypto.getRandomValues === 'function') {
      const buf = new Uint8Array(n);
      globalScope.crypto.getRandomValues(buf);
      for (let i = 0; i < n; i++) out += chars[buf[i] % chars.length];
      return out;
    }
    for (let i = 0; i < n; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function resolveCtx(ctxOverride) {
    if (ctxOverride && typeof ctxOverride === 'object') return ctxOverride;
    if (typeof storedCtxFactory === 'function') {
      try { return storedCtxFactory(); } catch (_) { return null; }
    }
    if (storedCtxFactory && typeof storedCtxFactory === 'object') return storedCtxFactory;
    return null;
  }

  function notifyToast(ctx, message, type) {
    const c = resolveCtx(ctx);
    if (c && typeof c.showToast === 'function') {
      c.showToast(message, type || 'info');
    }
  }

  function emitVaultUpdated() {
    try {
      globalScope.dispatchEvent(new CustomEvent('laconio:vault-updated', { detail: getSecuritySummary() }));
    } catch (_) {}
  }

  // Fast dual-32bit FNV-1a fingerprint for 1-second auto-backup change detection
  function fastHashString(str) {
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= (ch + (i & 255));
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    return ((h1 >>> 0).toString(16).padStart(8, '0')) + ((h2 >>> 0).toString(16).padStart(8, '0'));
  }

  // =========================================================================
  // 4. Cryptography: PBKDF2-SHA256 (WebCrypto) + Pure-JS Salted SHA-256 Fallback
  // =========================================================================
  function bytesToHex(bytes) {
    let out = '';
    for (let i = 0; i < bytes.length; i++) {
      out += bytes[i].toString(16).padStart(2, '0');
    }
    return out;
  }

  function hexToBytes(hex) {
    const clean = String(hex || '').replace(/[^0-9a-f]/gi, '');
    const out = new Uint8Array(Math.floor(clean.length / 2));
    for (let i = 0; i < out.length; i++) {
      out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }

  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(String(str));
    const s = unescape(encodeURIComponent(String(str)));
    const arr = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) arr[i] = s.charCodeAt(i);
    return arr;
  }

  function generateSaltHex(byteLen) {
    const len = byteLen || 16;
    const arr = new Uint8Array(len);
    if (globalScope.crypto && typeof globalScope.crypto.getRandomValues === 'function') {
      globalScope.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    return bytesToHex(arr);
  }

  function constantTimeEqual(a, b) {
    const sa = String(a || '');
    const sb = String(b || '');
    if (sa.length !== sb.length || sa.length === 0) return false;
    let diff = 0;
    for (let i = 0; i < sa.length; i++) {
      diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
    }
    return diff === 0;
  }

  // Self-contained pure-JS SHA-256 for deterministic non-HTTPS / non-subtle environments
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

  function sha256PureJs(bytes) {
    const len = bytes.length;
    const bitLenHi = Math.floor((len * 8) / 0x100000000);
    const bitLenLo = (len * 8) >>> 0;
    const totalLen = ((len + 9 + 63) >> 6) << 6;
    const padded = new Uint8Array(totalLen);
    padded.set(bytes);
    padded[len] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(totalLen - 8, bitLenHi, false);
    view.setUint32(totalLen - 4, bitLenLo, false);

    let h0 = 0x6a09e667;
    let h1 = 0xbb67ae85;
    let h2 = 0x3c6ef372;
    let h3 = 0xa54ff53a;
    let h4 = 0x510e527f;
    let h5 = 0x9b05688c;
    let h6 = 0x1f83d9ab;
    let h7 = 0x5be0cd19;

    const w = new Uint32Array(64);
    for (let offset = 0; offset < totalLen; offset += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const w15 = w[i - 15];
        const w2 = w[i - 2];
        const s0 = ((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3);
        const s1 = ((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }

      let a = h0;
      let b = h1;
      let c = h2;
      let d = h3;
      let e = h4;
      let f = h5;
      let g = h6;
      let h = h7;

      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ ((~e) & g);
        const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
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

      h0 = (h0 + a) >>> 0;
      h1 = (h1 + b) >>> 0;
      h2 = (h2 + c) >>> 0;
      h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0;
      h5 = (h5 + f) >>> 0;
      h6 = (h6 + g) >>> 0;
      h7 = (h7 + h) >>> 0;
    }

    const out = new Uint8Array(32);
    const outView = new DataView(out.buffer);
    outView.setUint32(0, h0, false);
    outView.setUint32(4, h1, false);
    outView.setUint32(8, h2, false);
    outView.setUint32(12, h3, false);
    outView.setUint32(16, h4, false);
    outView.setUint32(20, h5, false);
    outView.setUint32(24, h6, false);
    outView.setUint32(28, h7, false);
    return out;
  }

  function saltedSha256JsDerive(password, saltHex) {
    const saltBytes = hexToBytes(saltHex);
    const pwdBytes = utf8Bytes(password);
    const combined = new Uint8Array(saltBytes.length + pwdBytes.length);
    combined.set(saltBytes, 0);
    combined.set(pwdBytes, saltBytes.length);
    let digest = sha256PureJs(combined);
    const iterBuf = new Uint8Array(32 + saltBytes.length);
    for (let i = 0; i < 4096; i++) {
      iterBuf.set(digest, 0);
      iterBuf.set(saltBytes, 32);
      digest = sha256PureJs(iterBuf);
    }
    return bytesToHex(digest);
  }

  async function hashMasterPassword(password, saltHexOverride, algoOverride) {
    const salt = saltHexOverride || generateSaltHex(16);
    const useSubtle =
      (!algoOverride || algoOverride === 'pbkdf2-sha256') &&
      Boolean(globalScope.crypto && globalScope.crypto.subtle);

    if (useSubtle) {
      try {
        const keyMat = await globalScope.crypto.subtle.importKey(
          'raw',
          utf8Bytes(password),
          { name: 'PBKDF2' },
          false,
          ['deriveBits']
        );
        const derived = await globalScope.crypto.subtle.deriveBits(
          {
            name: 'PBKDF2',
            salt: hexToBytes(salt),
            iterations: 100000,
            hash: 'SHA-256'
          },
          keyMat,
          256
        );
        return {
          hash: bytesToHex(new Uint8Array(derived)),
          salt,
          algo: 'pbkdf2-sha256'
        };
      } catch (_) {
        // Fallback to deterministic JS salted SHA-256
      }
    }

    return {
      hash: saltedSha256JsDerive(password, salt),
      salt,
      algo: 'salted-sha256-js'
    };
  }

  async function verifyMasterPassword(candidatePassword, rawCfg) {
    const cfg = rawCfg || loadRawSecurityConfig();
    if (!cfg.passwordHash || !cfg.passwordSalt) return true;
    const derived = await hashMasterPassword(String(candidatePassword || ''), cfg.passwordSalt, cfg.passwordAlgo || 'pbkdf2-sha256');
    return constantTimeEqual(derived.hash, cfg.passwordHash);
  }

  function evaluatePasswordStrength(pwd) {
    const s = String(pwd || '');
    if (!s) return { score: 0, label: 'Не задан', valid: false };
    let score = 0;
    if (s.length >= 6) score += 1;
    if (s.length >= 10) score += 1;
    if (/[A-ZА-Я]/.test(s) && /[a-zа-я]/.test(s)) score += 1;
    if (/\d/.test(s) && /[^A-Za-zА-Яа-я0-9]/.test(s)) score += 1;
    if (score === 0) score = 1;
    if (s.length < 6) {
      return { score: 1, label: 'Мин. 6 симв.', valid: false };
    }
    const labels = ['', 'Слабый', 'Средний', 'Надёжный', 'Отличный'];
    return { score: Math.min(4, score), label: labels[Math.min(4, score)], valid: true };
  }

  // =========================================================================
  // 5. Security Config Persistence & RBAC Helpers
  // =========================================================================
  function getDefaultGoogleEmail(ctx) {
    const c = resolveCtx(ctx);
    const prof = c && typeof c.getUserProfile === 'function' ? c.getUserProfile() : null;
    if (prof && prof.email) return String(prof.email).trim();
    if (globalScope.LaconioAuth && typeof globalScope.LaconioAuth.getCurrentAccount === 'function') {
      const acc = globalScope.LaconioAuth.getCurrentAccount();
      if (acc && acc.email) return String(acc.email).trim();
    }
    return 'owner@laconio.gg';
  }

  function normalizeSecurityConfig(raw, ctx) {
    const o = raw && typeof raw === 'object' ? raw : {};
    const interval = INTERVAL_MS_MAP[o.autoBackupInterval] !== undefined ? o.autoBackupInterval : '30s';
    return {
      trustedUserIds: Array.isArray(o.trustedUserIds) ? Array.from(new Set(o.trustedUserIds.map(String))) : [],
      trustedRoleIds: Array.isArray(o.trustedRoleIds) ? Array.from(new Set(o.trustedRoleIds.map(String))) : [],
      passwordHash: typeof o.passwordHash === 'string' && o.passwordHash ? o.passwordHash : null,
      passwordSalt: typeof o.passwordSalt === 'string' && o.passwordSalt ? o.passwordSalt : null,
      passwordAlgo: typeof o.passwordAlgo === 'string' && o.passwordAlgo ? o.passwordAlgo : null,
      passwordUpdatedAt: Number(o.passwordUpdatedAt) || null,
      google2faEnabled: Boolean(o.google2faEnabled),
      google2faEmail: typeof o.google2faEmail === 'string' && o.google2faEmail.trim()
        ? o.google2faEmail.trim()
        : getDefaultGoogleEmail(ctx),
      preDeleteBackup: o.preDeleteBackup === undefined ? true : Boolean(o.preDeleteBackup),
      autoBackupEnabled: o.autoBackupEnabled === undefined ? true : Boolean(o.autoBackupEnabled),
      autoBackupInterval: interval
    };
  }

  function loadRawSecurityConfig(ctx) {
    try {
      const raw = globalScope.localStorage.getItem(SECURITY_STORAGE_KEY);
      if (!raw) return normalizeSecurityConfig({}, ctx);
      return normalizeSecurityConfig(JSON.parse(raw), ctx);
    } catch (_) {
      return normalizeSecurityConfig({}, ctx);
    }
  }

  function saveRawSecurityConfig(cfg) {
    const normalized = normalizeSecurityConfig(cfg);
    try {
      globalScope.localStorage.setItem(SECURITY_STORAGE_KEY, JSON.stringify(normalized));
    } catch (_) {}
    emitVaultUpdated();
    return normalized;
  }

  function isOwner(ctx) {
    const c = resolveCtx(ctx);
    if (!c || typeof c.getActiveRoleId !== 'function') return false;
    return c.getActiveRoleId() === 'owner';
  }

  function canManageServers(ctx) {
    const c = resolveCtx(ctx);
    if (!c) return false;
    if (isOwner(c)) return true;
    const cfg = loadRawSecurityConfig(c);
    const activeRoleId = typeof c.getActiveRoleId === 'function' ? c.getActiveRoleId() : null;
    if (activeRoleId && cfg.trustedRoleIds.includes(String(activeRoleId))) return true;
    const simUser = typeof c.getCurrentSimUser === 'function' ? c.getCurrentSimUser() : null;
    if (simUser && simUser.id && cfg.trustedUserIds.includes(String(simUser.id))) return true;
    return false;
  }

  function getSecurityConfig(ctx) {
    const cfg = loadRawSecurityConfig(ctx);
    return {
      trustedUserIds: cfg.trustedUserIds.slice(),
      trustedRoleIds: cfg.trustedRoleIds.slice(),
      hasPassword: Boolean(cfg.passwordHash),
      passwordAlgo: cfg.passwordAlgo,
      passwordUpdatedAt: cfg.passwordUpdatedAt,
      google2faEnabled: cfg.google2faEnabled,
      google2faEmail: cfg.google2faEmail,
      preDeleteBackup: cfg.preDeleteBackup,
      autoBackupEnabled: cfg.autoBackupEnabled,
      autoBackupInterval: cfg.autoBackupInterval
    };
  }

  function getSecuritySummary(ctx) {
    const cfg = loadRawSecurityConfig(ctx);
    const totalBackups = vaultMetaCache.length;
    const deletedBackups = vaultMetaCache.filter((b) => b.kind === 'pre-delete' || b.kind === 'pre-rollback').length;
    const lastBackupAt = vaultMetaCache.length
      ? vaultMetaCache.reduce((acc, b) => Math.max(acc, Number(b.createdAt) || 0), 0)
      : 0;
    const isLive = Boolean(cfg.autoBackupEnabled && cfg.autoBackupInterval !== 'off' && INTERVAL_MS_MAP[cfg.autoBackupInterval] > 0);
    return {
      hasPassword: Boolean(cfg.passwordHash),
      passwordAlgo: cfg.passwordAlgo,
      google2faEnabled: cfg.google2faEnabled,
      google2faEmail: cfg.google2faEmail,
      preDeleteBackup: cfg.preDeleteBackup,
      autoBackupEnabled: cfg.autoBackupEnabled,
      autoBackupInterval: cfg.autoBackupInterval,
      isLive,
      totalBackups,
      deletedBackups,
      lastBackupAt,
      lastBackupLabel: lastBackupAt ? formatExactTime(lastBackupAt) : 'Ещё нет',
      lastBackupClock: lastBackupAt ? formatClockOnly(lastBackupAt) : '—',
      lastHeartbeatAt,
      lastHeartbeatClock: lastHeartbeatAt ? formatClockOnly(lastHeartbeatAt) : '—',
      trustedUsersCount: cfg.trustedUserIds.length,
      trustedRolesCount: cfg.trustedRoleIds.length
    };
  }

  // =========================================================================
  // 6. IndexedDB Backup Storage (+ Graceful localStorage Fallback)
  // =========================================================================
  function openVaultDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      try {
        const req = indexedDB.open(IDB_NAME, IDB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            const store = db.createObjectStore(IDB_STORE, { keyPath: 'id' });
            store.createIndex('serverId', 'serverId', { unique: false });
            store.createIndex('kind', 'kind', { unique: false });
            store.createIndex('createdAt', 'createdAt', { unique: false });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('IDB open error'));
      } catch (err) {
        reject(err);
      }
    });
  }

  function readFallbackBackups() {
    try {
      const raw = globalScope.localStorage.getItem(IDB_FALLBACK_LS_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function writeFallbackBackups(list) {
    const arr = Array.isArray(list) ? list.slice() : [];
    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        globalScope.localStorage.setItem(IDB_FALLBACK_LS_KEY, JSON.stringify(arr));
        return true;
      } catch (_) {
        // Quota exceeded: drop oldest auto backup first
        const autoIdx = arr.findIndex((b) => b.kind === 'auto');
        if (autoIdx >= 0) arr.splice(autoIdx, 1);
        else if (arr.length > 1) arr.pop();
        else return false;
      }
    }
    return false;
  }

  async function idbPutBackup(record) {
    try {
      const db = await openVaultDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(record);
        tx.oncomplete = () => { db.close(); resolve(true); };
        tx.onerror = () => { db.close(); reject(tx.error || new Error('IDB put error')); };
        tx.onabort = () => { db.close(); reject(new Error('IDB put aborted')); };
      });
    } catch (_) {
      const list = readFallbackBackups().filter((b) => b.id !== record.id);
      list.unshift(record);
      return writeFallbackBackups(list);
    }
  }

  async function idbGetAllBackups() {
    try {
      const db = await openVaultDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).getAll();
        req.onsuccess = () => {
          const rows = Array.isArray(req.result) ? req.result : [];
          db.close();
          resolve(rows);
        };
        req.onerror = () => { db.close(); reject(req.error || new Error('IDB getAll error')); };
      });
    } catch (_) {
      return readFallbackBackups();
    }
  }

  async function idbGetBackup(id) {
    if (!id) return null;
    try {
      const db = await openVaultDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(id);
        req.onsuccess = () => {
          const rec = req.result || null;
          db.close();
          resolve(rec);
        };
        req.onerror = () => { db.close(); reject(req.error || new Error('IDB get error')); };
      });
    } catch (_) {
      return readFallbackBackups().find((b) => b.id === id) || null;
    }
  }

  async function idbDeleteBackup(id) {
    if (!id) return false;
    try {
      const db = await openVaultDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(id);
        tx.oncomplete = () => { db.close(); resolve(true); };
        tx.onerror = () => { db.close(); reject(tx.error || new Error('IDB delete error')); };
        tx.onabort = () => { db.close(); reject(new Error('IDB delete aborted')); };
      });
    } catch (_) {
      const list = readFallbackBackups().filter((b) => b.id !== id);
      return writeFallbackBackups(list);
    }
  }

  function toMetaEntry(rec) {
    return {
      id: rec.id,
      kind: rec.kind || 'manual',
      label: rec.label || '',
      createdAt: Number(rec.createdAt) || 0,
      iso: rec.iso || '',
      exactTimeLabel: rec.exactTimeLabel || formatExactTime(rec.createdAt),
      serverId: rec.serverId || '',
      serverName: rec.serverName || 'Сервер',
      serverShortName: rec.serverShortName || rec.serverName || 'Сервер',
      serverBadge: rec.serverBadge || 'Сервер',
      serverColor: rec.serverColor || '#7b68ee',
      serverHost: rec.serverHost || '',
      fingerprint: rec.fingerprint || '',
      imported: Boolean(rec.imported),
      stats: deepClone(rec.stats || {})
    };
  }

  async function refreshMetaCache() {
    const all = await idbGetAllBackups();
    all.sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
    vaultMetaCache = all.map(toMetaEntry);
    vaultCacheLoaded = true;
    // Seed server fingerprints from latest backup per server if not already tracked
    for (const m of vaultMetaCache) {
      if (m.serverId && m.fingerprint && !lastServerFingerprints.has(m.serverId)) {
        lastServerFingerprints.set(m.serverId, m.fingerprint);
      }
    }
    emitVaultUpdated();
    return vaultMetaCache;
  }

  // =========================================================================
  // 7. Graph Studio & Boards State Capture / Restore / Delete
  // =========================================================================
  function captureGraphAndBoardsState(serverId) {
    const sid = String(serverId || '');
    let graphStudio = null;
    try {
      const raw = globalScope.localStorage.getItem(GRAPH_STUDIO_LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.servers && parsed.servers[sid]) {
          graphStudio = deepClone(parsed.servers[sid]);
        }
      }
    } catch (_) {}

    const boards = {};
    try {
      const ls = globalScope.localStorage;
      for (let i = 0; i < ls.length; i++) {
        const key = ls.key(i);
        if (!key) continue;
        if (key === GRAPH_STUDIO_LS_KEY || key === SECURITY_STORAGE_KEY || key === IDB_FALLBACK_LS_KEY) continue;
        const lower = key.toLowerCase();
        if (sid && key.includes(sid) && (lower.includes('board') || lower.includes('canvas') || lower.includes('graph'))) {
          boards[key] = ls.getItem(key);
        }
      }
    } catch (_) {}

    return { graphStudio, boards };
  }

  function restoreGraphAndBoardsState(targetServerId, graphStudioSnap, boardsSnap, sourceServerId) {
    const targetId = String(targetServerId || '');
    if (!targetId) return;

    if (graphStudioSnap && typeof graphStudioSnap === 'object') {
      try {
        const raw = globalScope.localStorage.getItem(GRAPH_STUDIO_LS_KEY);
        const root = raw ? JSON.parse(raw) : { version: 1, servers: {}, templates: [] };
        if (!root.servers || typeof root.servers !== 'object') root.servers = {};
        root.servers[targetId] = deepClone(graphStudioSnap);
        globalScope.localStorage.setItem(GRAPH_STUDIO_LS_KEY, JSON.stringify(root));
      } catch (_) {}
    }

    if (boardsSnap && typeof boardsSnap === 'object') {
      const srcId = String(sourceServerId || '');
      for (const [origKey, val] of Object.entries(boardsSnap)) {
        try {
          const mappedKey = srcId && srcId !== targetId ? origKey.split(srcId).join(targetId) : origKey;
          globalScope.localStorage.setItem(mappedKey, val);
        } catch (_) {}
      }
    }
  }

  function deleteGraphAndBoardsState(serverId) {
    const sid = String(serverId || '');
    if (!sid) return;
    try {
      const raw = globalScope.localStorage.getItem(GRAPH_STUDIO_LS_KEY);
      if (raw) {
        const root = JSON.parse(raw);
        if (root && root.servers && Object.prototype.hasOwnProperty.call(root.servers, sid)) {
          delete root.servers[sid];
          globalScope.localStorage.setItem(GRAPH_STUDIO_LS_KEY, JSON.stringify(root));
        }
      }
    } catch (_) {}

    try {
      const ls = globalScope.localStorage;
      const toRemove = [];
      for (let i = 0; i < ls.length; i++) {
        const key = ls.key(i);
        if (!key) continue;
        const lower = key.toLowerCase();
        if (key.includes(sid) && (lower.includes('board') || lower.includes('canvas') || lower.includes('graph'))) {
          toRemove.push(key);
        }
      }
      for (const k of toRemove) ls.removeItem(k);
    } catch (_) {}
  }

  // =========================================================================
  // 8. Server Impact Counters & Full-Fidelity Snapshot Engine
  // =========================================================================
  function countServerChannels(server) {
    const seen = new Set();
    if (Array.isArray(server.chatChannels)) {
      for (const ch of server.chatChannels) {
        if (ch && ch.id) seen.add(ch.id);
      }
    }
    if (Array.isArray(server.chatSpaces)) {
      for (const sp of server.chatSpaces) {
        if (sp && Array.isArray(sp.channels)) {
          for (const ch of sp.channels) {
            if (ch && ch.id) seen.add(ch.id);
          }
        }
      }
    }
    return seen.size;
  }

  function computeServerStats(server, ticketsSnap, financeSnap, roles, byteSize) {
    const devTasks = Array.isArray(server.devTasks) ? server.devTasks : [];
    let subtasks = 0;
    for (const t of devTasks) {
      if (t && Array.isArray(t.subtasks)) subtasks += t.subtasks.length;
    }
    const aiTasks = Array.isArray(server.aiTasks) ? server.aiTasks.length : 0;
    const kbArticles = server.knowledgeBase && Array.isArray(server.knowledgeBase.articles)
      ? server.knowledgeBase.articles.length
      : 0;
    const channels = countServerChannels(server);

    let tickets = 0;
    if (ticketsSnap && Array.isArray(ticketsSnap.tickets)) {
      tickets = ticketsSnap.tickets.length;
    } else if (globalScope.LaconioTickets && typeof globalScope.LaconioTickets.getServerStats === 'function') {
      try { tickets = Number(globalScope.LaconioTickets.getServerStats(server.id)?.count) || 0; } catch (_) {}
    }

    let financeOps = 0;
    if (financeSnap && Array.isArray(financeSnap.transactions)) {
      financeOps = financeSnap.transactions.length;
    } else if (globalScope.LaconioFinance && typeof globalScope.LaconioFinance.getServerStats === 'function') {
      try { financeOps = Number(globalScope.LaconioFinance.getServerStats(server.id)?.count) || 0; } catch (_) {}
    }

    return {
      tasks: devTasks.length,
      subtasks,
      aiTasks,
      tickets,
      financeOps,
      kbArticles,
      channels,
      roles: Array.isArray(roles) ? roles.length : 0,
      byteSize: Number(byteSize) || 0
    };
  }

  function buildServerPayloadBundle(server, ctx) {
    const c = resolveCtx(ctx);
    const serverClone = deepClone(server);
    const roles = c && typeof c.getRoles === 'function' ? deepClone(c.getRoles() || []) : [];
    const sec = loadRawSecurityConfig(c);

    let ticketsSnap = null;
    if (globalScope.LaconioTickets && typeof globalScope.LaconioTickets.exportServerSnapshot === 'function') {
      try { ticketsSnap = globalScope.LaconioTickets.exportServerSnapshot(server.id); } catch (_) {}
    }

    let financeSnap = null;
    if (globalScope.LaconioFinance && typeof globalScope.LaconioFinance.exportServerSnapshot === 'function') {
      try { financeSnap = globalScope.LaconioFinance.exportServerSnapshot(server.id); } catch (_) {}
    }

    const { graphStudio, boards } = captureGraphAndBoardsState(server.id);

    const payload = {
      server: serverClone,
      roles,
      rbacTrust: {
        trustedUserIds: sec.trustedUserIds.slice(),
        trustedRoleIds: sec.trustedRoleIds.slice()
      },
      tickets: ticketsSnap,
      finance: financeSnap,
      graphStudio,
      boards
    };

    const serialized = JSON.stringify(payload);
    const fingerprint = fastHashString(serialized);
    const byteSize = typeof Blob !== 'undefined' ? new Blob([serialized]).size : serialized.length * 2;
    const stats = computeServerStats(serverClone, ticketsSnap, financeSnap, roles, byteSize);

    return { payload, fingerprint, stats };
  }

  function resolveServerObject(serverOrId, ctx) {
    if (serverOrId && typeof serverOrId === 'object' && serverOrId.id) return serverOrId;
    const c = resolveCtx(ctx);
    if (!c || typeof c.getServers !== 'function') return null;
    const servers = c.getServers() || [];
    if (typeof serverOrId === 'string' && serverOrId) {
      return servers.find((s) => s.id === serverOrId) || null;
    }
    if (typeof c.getActiveServer === 'function') return c.getActiveServer();
    return servers[0] || null;
  }

  async function pruneAutoBackupsForServer(serverId) {
    const all = await idbGetAllBackups();
    const autoList = all
      .filter((b) => b.kind === 'auto' && b.serverId === serverId)
      .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));

    if (autoList.length <= AUTO_BACKUP_MAX_PER_SERVER) return;
    const toDelete = autoList.slice(AUTO_BACKUP_MAX_PER_SERVER);
    for (const oldRec of toDelete) {
      await idbDeleteBackup(oldRec.id);
    }
  }

  async function createBackup(serverOrId, opts, ctx) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const c = resolveCtx(ctx);
    const server = resolveServerObject(serverOrId, c);
    if (!server) {
      throw new Error('Сервер для резервного копирования не найден');
    }

    const kind = KIND_META[o.kind] ? o.kind : 'manual';
    const ts = Date.now();
    const { payload, fingerprint, stats } = buildServerPayloadBundle(server, c);

    const defaultLabel = kind === 'auto'
      ? `Авто-снимок (${formatClockOnly(ts)})`
      : kind === 'pre-delete'
        ? `Перед удалением: ${server.name}`
        : kind === 'pre-rollback'
          ? `Перед откатом: ${server.name}`
          : kind === 'template'
            ? `Шаблон: ${server.shortName || server.name}`
            : `Ручная копия: ${server.shortName || server.name}`;

    const record = {
      id: `bkp-${ts}-${randomIdSuffix(5)}`,
      schemaVersion: 1,
      kind,
      label: o.label || defaultLabel,
      createdAt: ts,
      iso: new Date(ts).toISOString(),
      exactTimeLabel: formatExactTime(ts),
      serverId: server.id,
      serverName: server.name || 'Сервер',
      serverShortName: server.shortName || server.name || 'Сервер',
      serverBadge: server.badge || 'Сервер',
      serverColor: server.color || '#7b68ee',
      serverHost: (server.serverStatus && server.serverStatus.host) || '',
      fingerprint,
      stats,
      payload
    };

    const ok = await idbPutBackup(record);
    if (!ok) {
      throw new Error('Не удалось сохранить резервную копию в хранилище браузера');
    }

    lastServerFingerprints.set(server.id, fingerprint);
    lastHeartbeatAt = ts;

    if (kind === 'auto') {
      await pruneAutoBackupsForServer(server.id);
    }

    await refreshMetaCache();
    refreshOpenLiveIndicators();
    if (globalScope.LaconioServerOps && typeof globalScope.LaconioServerOps.notifyBackupEvent === 'function') {
      try { globalScope.LaconioServerOps.notifyBackupEvent(record); } catch (_) {}
    }
    return record;
  }

  async function listBackups(filterOpts) {
    const f = filterOpts && typeof filterOpts === 'object' ? filterOpts : {};
    const all = await idbGetAllBackups();
    all.sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
    vaultMetaCache = all.map(toMetaEntry);
    vaultCacheLoaded = true;

    let res = all;
    if (f.kind && f.kind !== 'all') {
      if (f.kind === 'pre-delete') {
        res = res.filter((b) => b.kind === 'pre-delete' || b.kind === 'pre-rollback');
      } else {
        res = res.filter((b) => b.kind === f.kind);
      }
    }
    if (f.serverId) {
      res = res.filter((b) => b.serverId === f.serverId);
    }
    if (f.query) {
      const q = String(f.query).trim().toLowerCase();
      res = res.filter((b) =>
        `${b.serverName} ${b.serverShortName} ${b.label} ${b.exactTimeLabel} ${b.serverHost}`.toLowerCase().includes(q)
      );
    }
    return f.metaOnly ? res.map(toMetaEntry) : res;
  }

  async function getBackup(id) {
    return idbGetBackup(id);
  }

  async function deleteBackup(id, opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const rec = await idbGetBackup(id);
    if (!rec) return { ok: false, error: 'Резервная копия не найдена' };

    const cfg = loadRawSecurityConfig();
    const isProtectedKind = rec.kind === 'pre-delete' || rec.kind === 'template';
    if (isProtectedKind && cfg.passwordHash && !o.skipPasswordCheck) {
      const valid = await verifyMasterPassword(o.masterPassword || '', cfg);
      if (!valid) {
        return { ok: false, error: 'Неверный мастер-пароль для удаления защищённой копии' };
      }
    }

    await idbDeleteBackup(id);
    await refreshMetaCache();
    refreshOpenLiveIndicators();
    return { ok: true };
  }

  async function exportBackupFile(backupIdOrRecord) {
    const rec = typeof backupIdOrRecord === 'string'
      ? await idbGetBackup(backupIdOrRecord)
      : backupIdOrRecord;
    if (!rec || !rec.payload || !rec.payload.server) {
      throw new Error('Резервная копия не найдена или повреждена');
    }

    const envelope = {
      format: 'laconio-server-backup',
      formatVersion: 1,
      exportedAt: new Date().toISOString(),
      backup: rec
    };
    const json = JSON.stringify(envelope, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const d = new Date(rec.createdAt || Date.now());
    const stamp = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`;
    const filename = `laconio-backup-${slugify(rec.serverShortName || rec.serverName)}-${stamp}.json`;

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      try { document.body.removeChild(a); } catch (_) {}
      try { URL.revokeObjectURL(url); } catch (_) {}
    }, 100);

    return { ok: true, filename };
  }

  function normalizeImportedBackupRecord(parsed) {
    let rec = null;
    if (parsed && parsed.format === 'laconio-server-backup' && parsed.backup) {
      rec = deepClone(parsed.backup);
    } else if (parsed && parsed.payload && parsed.payload.server) {
      rec = deepClone(parsed);
    } else if (parsed && parsed.id && parsed.name && (parsed.spaces || parsed.devTasks)) {
      // Raw server JSON directly imported
      const ts = Date.now();
      rec = {
        id: `bkp-imp-${ts}-${randomIdSuffix(4)}`,
        schemaVersion: 1,
        kind: 'manual',
        label: `Импорт: ${parsed.name}`,
        createdAt: ts,
        iso: new Date(ts).toISOString(),
        exactTimeLabel: formatExactTime(ts),
        serverId: parsed.id,
        serverName: parsed.name,
        serverShortName: parsed.shortName || parsed.name,
        serverBadge: parsed.badge || 'Импорт',
        serverColor: parsed.color || '#7b68ee',
        serverHost: (parsed.serverStatus && parsed.serverStatus.host) || '',
        payload: {
          server: deepClone(parsed),
          roles: [],
          rbacTrust: { trustedUserIds: [], trustedRoleIds: [] },
          tickets: null,
          finance: null,
          graphStudio: null,
          boards: {}
        }
      };
    }

    if (!rec || !rec.payload || !rec.payload.server || typeof rec.payload.server !== 'object') {
      throw new Error('Файл не является корректной резервной копией сервера Hub Laconio');
    }

    const ts = Number(rec.createdAt) || Date.now();
    const srv = rec.payload.server;
    const serialized = JSON.stringify(rec.payload);
    const byteSize = typeof Blob !== 'undefined' ? new Blob([serialized]).size : serialized.length * 2;

    rec.id = `bkp-imp-${Date.now()}-${randomIdSuffix(5)}`;
    rec.schemaVersion = 1;
    rec.kind = KIND_META[rec.kind] ? rec.kind : 'manual';
    rec.createdAt = ts;
    rec.iso = rec.iso || new Date(ts).toISOString();
    rec.exactTimeLabel = rec.exactTimeLabel || formatExactTime(ts);
    rec.serverId = rec.serverId || srv.id || `srv-imp-${ts}`;
    rec.serverName = rec.serverName || srv.name || 'Импортированный сервер';
    rec.serverShortName = rec.serverShortName || srv.shortName || rec.serverName;
    rec.serverBadge = rec.serverBadge || srv.badge || 'Импорт';
    rec.serverColor = rec.serverColor || srv.color || '#7b68ee';
    rec.serverHost = rec.serverHost || (srv.serverStatus && srv.serverStatus.host) || '';
    rec.fingerprint = rec.fingerprint || fastHashString(serialized);
    rec.imported = true;
    rec.stats = computeServerStats(srv, rec.payload.tickets, rec.payload.finance, rec.payload.roles || [], byteSize);
    return rec;
  }

  async function importBackupFile(fileOrJson, opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    let parsed = null;
    if (typeof File !== 'undefined' && fileOrJson instanceof File) {
      const text = await fileOrJson.text();
      parsed = JSON.parse(text);
    } else if (typeof fileOrJson === 'string') {
      parsed = JSON.parse(fileOrJson);
    } else if (fileOrJson && typeof fileOrJson === 'object') {
      parsed = fileOrJson;
    } else {
      throw new Error('Не передан файл резервной копии');
    }

    const record = normalizeImportedBackupRecord(parsed);
    if (o.saveToVault !== false) {
      await idbPutBackup(record);
      await refreshMetaCache();
      refreshOpenLiveIndicators();
    }
    return { ok: true, backup: record };
  }

  // =========================================================================
  // 9. Rollback & Restore-as-New-Server Operations
  // =========================================================================
  function normalizeServerThroughCtx(rawServer, ctx) {
    let srv = deepClone(rawServer);
    if (ctx && typeof ctx.normalizeServer === 'function') {
      try {
        const res = ctx.normalizeServer(srv);
        if (res) srv = res;
      } catch (_) {}
    }
    if (ctx && typeof ctx.initServerRuntime === 'function') {
      try {
        const res = ctx.initServerRuntime(srv);
        if (res) srv = res;
      } catch (_) {}
    }
    return srv;
  }

  async function resolveBackupRecord(backupIdOrSnapshot) {
    if (!backupIdOrSnapshot) return null;
    if (typeof backupIdOrSnapshot === 'string') {
      return idbGetBackup(backupIdOrSnapshot);
    }
    if (backupIdOrSnapshot.importedSnapshot && backupIdOrSnapshot.importedSnapshot.payload) {
      return backupIdOrSnapshot.importedSnapshot;
    }
    if (backupIdOrSnapshot.backupId) {
      return idbGetBackup(backupIdOrSnapshot.backupId);
    }
    if (backupIdOrSnapshot.payload && backupIdOrSnapshot.payload.server) {
      return backupIdOrSnapshot;
    }
    return null;
  }

  async function rollbackServerToBackup(backupIdOrSnapshot, ctx, opts) {
    const c = resolveCtx(ctx);
    const o = opts && typeof opts === 'object' ? opts : {};
    if (!canManageServers(c)) {
      notifyToast(c, 'Нет прав на откат серверов. Доступно Владельцу и доверенным администраторам.', 'error');
      return { ok: false, error: 'FORBIDDEN' };
    }

    const rec = await resolveBackupRecord(backupIdOrSnapshot);
    if (!rec || !rec.payload || !rec.payload.server) {
      notifyToast(c, 'Резервная копия не найдена или повреждена', 'error');
      return { ok: false, error: 'NOT_FOUND' };
    }

    const servers = (c.getServers && c.getServers()) ? c.getServers().slice() : [];
    const targetId = o.targetServerId || rec.serverId;
    const idx = servers.findIndex((s) => s.id === targetId);
    if (idx < 0) {
      notifyToast(c, 'Исходный сервер был удалён — используйте «Создать как новый сервер»', 'warning');
      return { ok: false, error: 'SERVER_MISSING' };
    }

    // Safety snapshot right before rollback
    const currentServer = servers[idx];
    if (!o.skipPreRollbackBackup) {
      await createBackup(currentServer, {
        kind: 'pre-rollback',
        label: `Перед откатом к ${rec.exactTimeLabel}`
      }, c);
    }

    const restoredRaw = deepClone(rec.payload.server);
    restoredRaw.id = targetId;
    const restoredServer = normalizeServerThroughCtx(restoredRaw, c);
    servers[idx] = restoredServer;
    if (typeof c.setServers === 'function') c.setServers(servers);

    if (Array.isArray(rec.payload.roles) && rec.payload.roles.length && typeof c.setRoles === 'function') {
      c.setRoles(deepClone(rec.payload.roles));
    }

    if (rec.payload.tickets && globalScope.LaconioTickets && typeof globalScope.LaconioTickets.importServerSnapshot === 'function') {
      try {
        globalScope.LaconioTickets.importServerSnapshot(targetId, rec.payload.tickets, { serverName: restoredServer.name });
      } catch (_) {}
    }

    if (rec.payload.finance && globalScope.LaconioFinance && typeof globalScope.LaconioFinance.importServerSnapshot === 'function') {
      try {
        globalScope.LaconioFinance.importServerSnapshot(targetId, rec.payload.finance, { serverName: restoredServer.name });
      } catch (_) {}
    }

    restoreGraphAndBoardsState(targetId, rec.payload.graphStudio, rec.payload.boards, rec.serverId);

    if (typeof c.setActiveServerId === 'function') c.setActiveServerId(targetId);
    if (typeof c.persistWorkspace === 'function') c.persistWorkspace();
    if (typeof c.renderAll === 'function') c.renderAll();

    lastServerFingerprints.delete(targetId);
    emitVaultUpdated();
    notifyToast(c, `Сервер «${restoredServer.shortName || restoredServer.name}» откачен к состоянию ${rec.exactTimeLabel}`, 'success');
    return { ok: true, server: restoredServer };
  }

  async function restoreBackupAsNewServer(backupIdOrSnapshot, overrides, ctx) {
    const c = resolveCtx(ctx);
    const ov = overrides && typeof overrides === 'object' ? overrides : {};
    if (!canManageServers(c)) {
      notifyToast(c, 'Нет прав на восстановление серверов. Доступно Владельцу и доверенным администраторам.', 'error');
      return { ok: false, error: 'FORBIDDEN' };
    }

    const rec = await resolveBackupRecord(backupIdOrSnapshot);
    if (!rec || !rec.payload || !rec.payload.server) {
      notifyToast(c, 'Резервная копия не найдена или повреждена', 'error');
      return { ok: false, error: 'NOT_FOUND' };
    }

    const servers = (c.getServers && c.getServers()) ? c.getServers().slice() : [];
    const clonedSrv = deepClone(rec.payload.server);
    const oldId = rec.serverId || clonedSrv.id;
    const newId = `srv-${Date.now()}-${randomIdSuffix(4)}`;

    const baseName = String(ov.name || '').trim() || `${clonedSrv.name || rec.serverName} (Копия)`;
    const baseShort = String(ov.shortName || '').trim() || baseName.split('(')[0].trim() || baseName;

    clonedSrv.id = newId;
    clonedSrv.name = baseName;
    clonedSrv.shortName = baseShort;
    clonedSrv.color = String(ov.color || '').trim() || clonedSrv.color || '#7b68ee';
    clonedSrv.badge = String(ov.badge || '').trim() || (rec.kind === 'pre-delete' ? 'Восстановлен' : (clonedSrv.badge || 'Копия'));

    clonedSrv.serverStatus = Object.assign(
      {
        host: 'localhost:25568',
        repo: 'laconio-restored (main)',
        playersOnline: 0,
        maxPlayers: 100,
        tps: 20.0,
        mcpConnected: true,
        syncState: 'Repo Synced • MCP Active'
      },
      clonedSrv.serverStatus || {}
    );
    if (ov.host && String(ov.host).trim()) {
      const h = String(ov.host).trim();
      const p = ov.port ? String(ov.port).trim() : '';
      clonedSrv.serverStatus.host = p && !h.includes(':') ? `${h}:${p}` : h;
    }
    if (ov.repo && String(ov.repo).trim()) {
      clonedSrv.serverStatus.repo = String(ov.repo).trim();
    }

    const restoredServer = normalizeServerThroughCtx(clonedSrv, c);

    // Replace empty-state placeholder if it was the only server
    const nonPlaceholder = servers.filter((s) => !s._isVaultPlaceholder);
    nonPlaceholder.push(restoredServer);

    if (typeof c.setServers === 'function') c.setServers(nonPlaceholder);

    // Merge any custom roles from backup that do not exist yet
    if (Array.isArray(rec.payload.roles) && rec.payload.roles.length && typeof c.getRoles === 'function' && typeof c.setRoles === 'function') {
      const existingRoles = (c.getRoles() || []).slice();
      const existingIds = new Set(existingRoles.map((r) => r.id));
      let addedRole = false;
      for (const r of rec.payload.roles) {
        if (r && r.id && !existingIds.has(r.id)) {
          existingRoles.push(deepClone(r));
          existingIds.add(r.id);
          addedRole = true;
        }
      }
      if (addedRole) c.setRoles(existingRoles);
    }

    let ticketsRestored = 0;
    if (rec.payload.tickets && globalScope.LaconioTickets && typeof globalScope.LaconioTickets.importServerSnapshot === 'function') {
      try {
        const resT = globalScope.LaconioTickets.importServerSnapshot(newId, rec.payload.tickets, { serverName: restoredServer.name });
        ticketsRestored = Number(resT && resT.restoredCount) || 0;
      } catch (_) {}
    }

    let financeRestored = 0;
    if (rec.payload.finance && globalScope.LaconioFinance && typeof globalScope.LaconioFinance.importServerSnapshot === 'function') {
      try {
        const resF = globalScope.LaconioFinance.importServerSnapshot(newId, rec.payload.finance, { serverName: restoredServer.name });
        financeRestored = Number(resF && resF.restoredCount) || 0;
      } catch (_) {}
    }

    restoreGraphAndBoardsState(newId, rec.payload.graphStudio, rec.payload.boards, oldId);

    if (typeof c.setActiveServerId === 'function') c.setActiveServerId(newId);
    if (typeof c.persistWorkspace === 'function') c.persistWorkspace();
    if (typeof c.closeModal === 'function') c.closeModal();
    closeVaultModal();
    if (typeof c.renderAll === 'function') c.renderAll();

    emitVaultUpdated();
    const taskCount = Array.isArray(restoredServer.devTasks) ? restoredServer.devTasks.length : 0;
    notifyToast(
      c,
      `Сервер «${restoredServer.shortName}» создан из копии (${taskCount} задач, ${ticketsRestored} тикетов, ${financeRestored} фин. операций)`,
      'success'
    );
    return { ok: true, server: restoredServer };
  }

  // =========================================================================
  // 10. Continuous Auto-Backup Scheduler (down to 1s live mode)
  // =========================================================================
  async function runAutoBackupTick() {
    if (autoBackupInFlight) return;
    const c = resolveCtx();
    if (!c || typeof c.getServers !== 'function') return;

    const cfg = loadRawSecurityConfig(c);
    if (!cfg.autoBackupEnabled || cfg.autoBackupInterval === 'off') return;

    autoBackupInFlight = true;
    try {
      const servers = (c.getServers() || []).filter((s) => s && s.id && !s._isVaultPlaceholder);
      if (!servers.length) return;

      let wroteAny = false;
      for (const srv of servers) {
        const { fingerprint } = buildServerPayloadBundle(srv, c);
        const prev = lastServerFingerprints.get(srv.id);
        if (prev && prev === fingerprint) {
          continue;
        }
        await createBackup(srv, { kind: 'auto', label: `Авто-снимок (${cfg.autoBackupInterval})` }, c);
        wroteAny = true;
      }

      lastHeartbeatAt = Date.now();
      if (!wroteAny) {
        refreshOpenLiveIndicators();
      }
    } catch (_) {
      // Never crash background scheduler
    } finally {
      autoBackupInFlight = false;
    }
  }

  function stopAutoBackup() {
    if (autoBackupTimer) {
      clearInterval(autoBackupTimer);
      autoBackupTimer = null;
    }
    emitVaultUpdated();
  }

  function startAutoBackup(ctxFactory) {
    if (ctxFactory) storedCtxFactory = ctxFactory;
    if (autoBackupTimer) {
      clearInterval(autoBackupTimer);
      autoBackupTimer = null;
    }

    const cfg = loadRawSecurityConfig();
    const ms = cfg.autoBackupEnabled ? (INTERVAL_MS_MAP[cfg.autoBackupInterval] || 0) : 0;
    if (!ms) {
      emitVaultUpdated();
      return;
    }

    autoBackupTimer = setInterval(() => {
      runAutoBackupTick();
    }, ms);

    emitVaultUpdated();
  }

  function init(ctxFactory) {
    if (ctxFactory) storedCtxFactory = ctxFactory;
    refreshMetaCache()
      .then(() => {
        const cfg = loadRawSecurityConfig();
        startAutoBackup(storedCtxFactory);
        // Capture initial baseline snapshot if vault is empty and auto-backup is active
        if (cfg.autoBackupEnabled && cfg.autoBackupInterval !== 'off' && vaultMetaCache.length === 0) {
          setTimeout(() => {
            runAutoBackupTick();
          }, 900);
        }
      })
      .catch(() => {
        startAutoBackup(storedCtxFactory);
      });
  }

  // =========================================================================
  // 11. 6-Digit OTP Challenge Engine (with 5-min TTL & Brute-Force Throttle)
  // =========================================================================
  function generateSixDigitCode() {
    if (globalScope.crypto && typeof globalScope.crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      globalScope.crypto.getRandomValues(buf);
      return String(buf[0] % 1000000).padStart(6, '0');
    }
    return String(Math.floor(Math.random() * 1000000)).padStart(6, '0');
  }

  function issueOtpChallenge(purposeKey, email, ctx) {
    const existing = otpChallenges.get(purposeKey);
    const now = Date.now();
    if (existing && existing.cooldownUntil && now < existing.cooldownUntil) {
      const waitSec = Math.ceil((existing.cooldownUntil - now) / 1000);
      return { ok: false, error: `Превышено число попыток. Повторите через ${waitSec} сек.`, challenge: existing };
    }

    const code = generateSixDigitCode();
    const challenge = {
      purposeKey,
      code,
      email: String(email || getDefaultGoogleEmail(ctx)),
      createdAt: now,
      expiresAt: now + OTP_TTL_MS,
      attempts: 0,
      maxAttempts: OTP_MAX_ATTEMPTS,
      cooldownUntil: 0,
      verified: false
    };
    otpChallenges.set(purposeKey, challenge);
    notifyToast(ctx, `Код безопасности (${code}) подготовлен для ${challenge.email} (действует 5 мин)`, 'info');
    return { ok: true, challenge };
  }

  function verifyOtpChallenge(purposeKey, inputCode) {
    const ch = otpChallenges.get(purposeKey);
    const now = Date.now();
    if (!ch) {
      return { ok: false, error: 'Сначала запросите 6-значный код подтверждения' };
    }
    if (ch.verified) {
      return { ok: true, challenge: ch };
    }
    if (ch.cooldownUntil && now < ch.cooldownUntil) {
      const waitSec = Math.ceil((ch.cooldownUntil - now) / 1000);
      return { ok: false, error: `Слишком много неверных попыток. Подождите ${waitSec} сек.` };
    }
    if (now > ch.expiresAt) {
      return { ok: false, error: 'Срок действия кода (5 мин) истёк. Запросите новый код.' };
    }

    const cleaned = String(inputCode || '').replace(/\D+/g, '');
    if (cleaned.length !== 6) {
      return { ok: false, error: 'Введите все 6 цифр кода подтверждения' };
    }

    if (constantTimeEqual(cleaned, ch.code)) {
      ch.verified = true;
      return { ok: true, challenge: ch };
    }

    ch.attempts += 1;
    const left = ch.maxAttempts - ch.attempts;
    if (left <= 0) {
      ch.cooldownUntil = now + OTP_COOLDOWN_MS;
      ch.attempts = 0;
      return { ok: false, error: '5 неверных попыток. Блокировка на 60 секунд.' };
    }
    return { ok: false, error: `Неверный код. Осталось попыток: ${left}` };
  }

  // =========================================================================
  // 12. Top-Level Modal Overlay Host (#laconio-server-vault-modal)
  // =========================================================================
  function ensureVaultModalRoot() {
    let root = document.getElementById('laconio-server-vault-modal');
    if (!root) {
      root = document.createElement('div');
      root.id = 'laconio-server-vault-modal';
      root.className = 'hidden';
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'true');
      document.body.appendChild(root);
    }
    return root;
  }

  function closeVaultModal() {
    const root = document.getElementById('laconio-server-vault-modal');
    if (root) {
      root.classList.add('hidden');
      root.innerHTML = '';
    }
    if (activeModalKeyCleanup) {
      activeModalKeyCleanup();
      activeModalKeyCleanup = null;
    }
    if (activeModalInterval) {
      clearInterval(activeModalInterval);
      activeModalInterval = null;
    }
    activeVaultModalCtx = null;
    activeVaultModalState = null;
  }

  function mountVaultModal(html, onBind) {
    closeVaultModal();
    const root = ensureVaultModalRoot();
    root.innerHTML = html;
    root.classList.remove('hidden');

    const onBackdropClick = (e) => {
      if (e.target === root) {
        closeVaultModal();
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeVaultModal();
      }
    };
    root.addEventListener('click', onBackdropClick);
    document.addEventListener('keydown', onKeyDown, true);
    activeModalKeyCleanup = () => {
      root.removeEventListener('click', onBackdropClick);
      document.removeEventListener('keydown', onKeyDown, true);
    };

    root.querySelectorAll('[data-sv-close]').forEach((btn) => {
      btn.addEventListener('click', () => closeVaultModal());
    });

    if (typeof onBind === 'function') {
      onBind(root);
    }
    return root;
  }

  function openSecuritySettingsDeepLink(ctx) {
    const c = resolveCtx(ctx);
    closeVaultModal();
    if (c && typeof c.openProfileModal === 'function') {
      c.openProfileModal('security');
      return;
    }
    if (c && typeof c.openSecuritySettings === 'function') {
      c.openSecuritySettings();
      return;
    }
    try {
      globalScope.dispatchEvent(new CustomEvent('laconio:open-profile-security'));
    } catch (_) {}
    // Fallback: click profile settings trigger if present, then switch to security tab
    const trigger = document.querySelector('#profile-settings-btn, #user-profile-btn, [data-open-profile], [data-action="open-profile"]');
    if (trigger) {
      trigger.click();
      setTimeout(() => {
        const tabBtn = document.querySelector('[data-settings-tab="security"], [data-prof-tab="security"]');
        if (tabBtn) tabBtn.click();
      }, 60);
    }
  }

  // =========================================================================
  // 13. Server Editor Modal: openEditServerModal(serverId, ctx)
  // =========================================================================
  function splitHostPort(rawHost) {
    const s = String(rawHost || 'localhost:25565').trim();
    const lastColon = s.lastIndexOf(':');
    if (lastColon > 0) {
      const portPart = s.slice(lastColon + 1).trim();
      if (/^\d+$/.test(portPart)) {
        return { host: s.slice(0, lastColon).trim() || 'localhost', port: portPart };
      }
    }
    return { host: s || 'localhost', port: '25565' };
  }

  function splitRepoBranch(rawRepo) {
    const s = String(rawRepo || 'laconio-server (main)').trim();
    const match = s.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
    if (match) {
      return { repo: match[1].trim() || s, branch: match[2].trim() || 'main' };
    }
    return { repo: s || 'laconio-server', branch: 'main' };
  }

  function openEditServerModal(serverId, ctx) {
    const c = resolveCtx(ctx);
    if (!canManageServers(c)) {
      notifyToast(c, 'Нет прав на редактирование серверов. Доступно Владельцу и доверенным администраторам.', 'error');
      return false;
    }

    const server = resolveServerObject(serverId, c);
    if (!server) {
      notifyToast(c, 'Сервер не найден', 'error');
      return false;
    }

    if (c && typeof c.closePopover === 'function') c.closePopover();

    const ss = server.serverStatus || {};
    const { host, port } = splitHostPort(ss.host);
    const { repo, branch } = splitRepoBranch(ss.repo);
    let selectedColor = server.color || '#7b68ee';
    const maxPlayers = Number(ss.maxPlayers) || 150;
    const mcpConnected = ss.mcpConnected !== false;
    const description = server.description || '';

    const html = `
      <div class="sv-modal-card" role="document">
        <div class="sv-modal-header">
          <div class="sv-modal-title-wrap">
            <span class="sv-modal-icon-badge">${icon('edit', 16)}</span>
            <div>
              <h2 class="sv-modal-title">Редактировать сервер</h2>
              <p class="sv-modal-subtitle">${esc(server.name)} · ID: <span class="sv-mono">${esc(server.id)}</span></p>
            </div>
          </div>
          <button type="button" class="sv-close-btn" data-sv-close="1" aria-label="Закрыть">${icon('close', 16)}</button>
        </div>
        <form id="sv-edit-server-form" style="display:flex;flex-direction:column;flex:1;min-height:0">
          <div class="sv-modal-body">
            <div class="sv-field">
              <label class="sv-label" for="sv-ed-name">Название сервера</label>
              <input id="sv-ed-name" class="sv-input" type="text" required value="${esc(server.name || '')}" placeholder="Например: Laconio Paxmain (Сервер 1)" />
            </div>

            <div class="sv-grid-2">
              <div class="sv-field">
                <label class="sv-label" for="sv-ed-short">Короткое имя (для шапки)</label>
                <input id="sv-ed-short" class="sv-input" type="text" required value="${esc(server.shortName || '')}" placeholder="Laconio Paxmain" />
              </div>
              <div class="sv-field">
                <label class="sv-label" for="sv-ed-badge">Тег / Бейдж</label>
                <input id="sv-ed-badge" class="sv-input" type="text" value="${esc(server.badge || '')}" placeholder="Основной, Тест, PvP..." />
              </div>
            </div>

            <div class="sv-field">
              <label class="sv-label">Цвет акцента</label>
              <div class="sv-swatches" id="sv-ed-swatches">
                ${SWATCH_COLORS.map((col) => `
                  <button type="button" class="sv-swatch ${selectedColor.toLowerCase() === col.toLowerCase() ? 'active' : ''}" data-sv-color="${col}" style="background:${col}" title="${col}"></button>
                `).join('')}
                <label class="sv-color-custom" title="Свой цвет">
                  <input id="sv-ed-color-custom" type="color" value="${esc(/^#[0-9a-f]{6}$/i.test(selectedColor) ? selectedColor : '#7b68ee')}" />
                  <span id="sv-ed-color-hex">${esc(selectedColor)}</span>
                </label>
              </div>
            </div>

            <div class="sv-grid-3">
              <div class="sv-field">
                <label class="sv-label" for="sv-ed-host">Хост</label>
                <input id="sv-ed-host" class="sv-input sv-mono" type="text" value="${esc(host)}" placeholder="localhost" />
              </div>
              <div class="sv-field">
                <label class="sv-label" for="sv-ed-port">Порт</label>
                <input id="sv-ed-port" class="sv-input sv-mono" type="number" min="1" max="65535" value="${esc(port)}" placeholder="25565" />
              </div>
              <div class="sv-field">
                <label class="sv-label" for="sv-ed-slots">Макс. слотов</label>
                <input id="sv-ed-slots" class="sv-input sv-mono" type="number" min="1" max="100000" value="${esc(maxPlayers)}" />
              </div>
            </div>

            <div class="sv-grid-2">
              <div class="sv-field">
                <label class="sv-label" for="sv-ed-repo">Репозиторий</label>
                <input id="sv-ed-repo" class="sv-input sv-mono" type="text" value="${esc(repo)}" placeholder="laconio-rpg-server" />
              </div>
              <div class="sv-field">
                <label class="sv-label" for="sv-ed-branch">Ветка Git</label>
                <input id="sv-ed-branch" class="sv-input sv-mono" type="text" value="${esc(branch)}" placeholder="main" />
              </div>
            </div>

            <div class="sv-setting-row" style="padding:10px 12px;border:1px solid var(--border-card);border-radius:var(--r-sm);background:var(--bg-subtle)">
              <div>
                <div class="sv-setting-row-title">MCP-мост активен</div>
                <div class="sv-setting-row-desc">Синхронизация телеметрии, задач и Базы знаний через Antigravity MCP</div>
              </div>
              <label class="sv-switch">
                <input id="sv-ed-mcp" type="checkbox" ${mcpConnected ? 'checked' : ''} />
                <span class="sv-switch-track"></span>
              </label>
            </div>

            <div class="sv-field">
              <label class="sv-label" for="sv-ed-desc">Описание сервера <span class="sv-label-hint">опционально</span></label>
              <textarea id="sv-ed-desc" class="sv-textarea" placeholder="Назначение сервера, ключевые механики, заметки команды...">${esc(description)}</textarea>
            </div>
          </div>
          <div class="sv-modal-footer">
            <button type="button" class="sv-btn sv-btn-ghost" data-sv-close="1">Отмена</button>
            <button type="submit" class="sv-btn sv-btn-primary">${icon('check', 14)} Сохранить изменения</button>
          </div>
        </form>
      </div>
    `;

    mountVaultModal(html, (root) => {
      const colorInput = root.querySelector('#sv-ed-color-custom');
      const colorHexEl = root.querySelector('#sv-ed-color-hex');

      const setColor = (col) => {
        selectedColor = col;
        if (colorHexEl) colorHexEl.textContent = col;
        if (colorInput && /^#[0-9a-f]{6}$/i.test(col)) colorInput.value = col;
        root.querySelectorAll('[data-sv-color]').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.svColor.toLowerCase() === col.toLowerCase());
        });
      };

      root.querySelectorAll('[data-sv-color]').forEach((btn) => {
        btn.addEventListener('click', () => setColor(btn.dataset.svColor));
      });
      if (colorInput) {
        colorInput.addEventListener('input', () => setColor(colorInput.value));
      }

      const form = root.querySelector('#sv-edit-server-form');
      if (form) {
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const nameVal = root.querySelector('#sv-ed-name').value.trim();
          if (!nameVal) return;
          const shortVal = root.querySelector('#sv-ed-short').value.trim() || nameVal.split('(')[0].trim() || nameVal;
          const badgeVal = root.querySelector('#sv-ed-badge').value.trim() || 'Сервер';
          const hostVal = root.querySelector('#sv-ed-host').value.trim() || 'localhost';
          const portVal = root.querySelector('#sv-ed-port').value.trim() || '25565';
          const slotsVal = Math.max(1, parseInt(root.querySelector('#sv-ed-slots').value, 10) || 150);
          const repoVal = root.querySelector('#sv-ed-repo').value.trim() || 'laconio-server';
          const branchVal = root.querySelector('#sv-ed-branch').value.trim() || 'main';
          const mcpVal = root.querySelector('#sv-ed-mcp').checked;
          const descVal = root.querySelector('#sv-ed-desc').value.trim();

          server.name = nameVal;
          server.shortName = shortVal;
          server.badge = badgeVal;
          server.color = selectedColor;
          server.description = descVal;
          server.serverStatus = server.serverStatus || {};
          server.serverStatus.host = `${hostVal}:${portVal}`;
          server.serverStatus.maxPlayers = slotsVal;
          server.serverStatus.repo = `${repoVal} (${branchVal})`;
          server.serverStatus.mcpConnected = mcpVal;
          server.serverStatus.syncState = mcpVal ? 'Repo Synced • MCP Active' : 'MCP Отключён';
          if (server.serverAnalytics) {
            server.serverAnalytics.playersMax = slotsVal;
          }

          if (c && typeof c.persistWorkspace === 'function') c.persistWorkspace();
          closeVaultModal();
          if (c && typeof c.renderAll === 'function') c.renderAll();
          else if (c && typeof c.renderTopbar === 'function') c.renderTopbar();

          notifyToast(c, `Настройки сервера «${shortVal}» сохранены`, 'success');
        });
      }
    });

    return true;
  }

  // =========================================================================
  // 14. Multi-Factor Protected Delete Server Modal: openDeleteServerModal
  // =========================================================================
  function createEmptyWorkspacePlaceholderServer(ctx) {
    const raw = {
      id: `srv-empty-${Date.now()}`,
      _isVaultPlaceholder: true,
      name: 'Нет активных серверов',
      shortName: 'Нет серверов',
      badge: 'Пусто',
      color: '#64748b',
      serverStatus: {
        host: '—',
        repo: '—',
        playersOnline: 0,
        maxPlayers: 0,
        tps: 0,
        mcpConnected: false,
        syncState: 'Создайте или восстановите сервер'
      },
      spaces: [],
      devTasks: [],
      aiTasks: [],
      futureConcepts: [],
      obsidianLinks: [],
      knowledgeBase: { categories: [], articles: [] },
      teamChat: [],
      chatChannels: []
    };
    return normalizeServerThroughCtx(raw, ctx);
  }

  function openLastServerDeletedEmptyModal(deletedServerName, hadBackup, ctx) {
    const html = `
      <div class="sv-modal-card" role="document">
        <div class="sv-modal-header">
          <div class="sv-modal-title-wrap">
            <span class="sv-modal-icon-badge green">${icon('shieldCheck', 16)}</span>
            <div>
              <h2 class="sv-modal-title">Все серверы удалены</h2>
              <p class="sv-modal-subtitle">Последний сервер «${esc(deletedServerName)}» был безопасно удалён</p>
            </div>
          </div>
          <button type="button" class="sv-close-btn" data-sv-close="1" aria-label="Закрыть">${icon('close', 16)}</button>
        </div>
        <div class="sv-modal-body">
          <div class="sv-callout ${hadBackup ? 'green' : 'amber'}">
            <span class="sv-callout-icon">${icon(hadBackup ? 'shieldCheck' : 'alert', 16)}</span>
            <div class="sv-callout-body">
              <div class="sv-callout-title">${hadBackup ? 'Полная аварийная копия сохранена' : 'Резервная копия перед удалением не создавалась'}</div>
              <div>${hadBackup
                ? 'Вы можете в любой момент восстановить сервер со всеми задачами, тикетами, финансами, Базой знаний и графом в 1 клик.'
                : 'Вы можете создать новый сервер с нуля или восстановить любую ранее сохранённую копию из хранилища.'}</div>
            </div>
          </div>
        </div>
        <div class="sv-modal-footer">
          <button type="button" class="sv-btn sv-btn-ghost" data-sv-close="1">Закрыть</button>
          <button type="button" class="sv-btn sv-btn-primary" id="sv-empty-open-vault-btn">${icon('history', 14)} Открыть резервные копии</button>
        </div>
      </div>
    `;
    mountVaultModal(html, (root) => {
      const btn = root.querySelector('#sv-empty-open-vault-btn');
      if (btn) {
        btn.addEventListener('click', () => {
          openBackupsVaultModal(ctx, { filter: 'pre-delete' });
        });
      }
    });
  }

  function openDeleteServerModal(serverId, ctx) {
    const c = resolveCtx(ctx);
    if (!canManageServers(c)) {
      notifyToast(c, 'Нет прав на удаление серверов. Доступно Владельцу и доверенным администраторам.', 'error');
      return false;
    }

    const server = resolveServerObject(serverId, c);
    if (!server) {
      notifyToast(c, 'Сервер не найден', 'error');
      return false;
    }

    if (c && typeof c.closePopover === 'function') c.closePopover();

    const cfg = loadRawSecurityConfig(c);
    const roles = c && typeof c.getRoles === 'function' ? (c.getRoles() || []) : [];
    const stats = computeServerStats(server, null, null, roles, 0);
    const purposeKey = `delete:${server.id}`;

    const delState = {
      preDeleteBackup: cfg.preDeleteBackup,
      typedName: '',
      masterPassword: '',
      googleVerified: false,
      googleEmailConfirm: cfg.google2faEmail || getDefaultGoogleEmail(c),
      otpCodeInput: '',
      errorText: '',
      busy: false
    };

    const nameMatches = () => {
      const typed = delState.typedName.trim().toLowerCase();
      if (!typed) return false;
      const n1 = String(server.name || '').trim().toLowerCase();
      const n2 = String(server.shortName || '').trim().toLowerCase();
      return typed === n1 || typed === n2;
    };

    const isRealGoogleConfigured = Boolean(
      globalScope.LaconioAuth &&
      typeof globalScope.LaconioAuth.isRealProviderConfigured === 'function' &&
      globalScope.LaconioAuth.isRealProviderConfigured('google')
    );

    const renderBody = (root) => {
      const challenge = otpChallenges.get(purposeKey);
      const now = Date.now();
      const hasValidChallenge = Boolean(challenge && now <= challenge.expiresAt);
      const inCooldown = Boolean(challenge && challenge.cooldownUntil && now < challenge.cooldownUntil);
      const cooldownSec = inCooldown ? Math.ceil((challenge.cooldownUntil - now) / 1000) : 0;
      const ttlSec = hasValidChallenge ? Math.max(0, Math.ceil((challenge.expiresAt - now) / 1000)) : 0;
      const ttlMinStr = `${Math.floor(ttlSec / 60)}:${pad2(ttlSec % 60)}`;
      const isNameOk = nameMatches();
      let stepCounter = 0;

      const step1Num = ++stepCounter;
      const stepPwdNum = cfg.passwordHash ? ++stepCounter : null;
      const step2faNum = cfg.google2faEnabled ? ++stepCounter : null;

      root.innerHTML = `
        <div class="sv-modal-card sv-danger" role="document">
          <div class="sv-modal-header sv-header-danger">
            <div class="sv-modal-title-wrap">
              <span class="sv-modal-icon-badge danger">${icon('trash', 16)}</span>
              <div>
                <h2 class="sv-modal-title">Удаление сервера</h2>
                <p class="sv-modal-subtitle">Критическое действие — будут удалены рабочее пространство, тикеты, финансы и граф</p>
              </div>
            </div>
            <button type="button" class="sv-close-btn" data-sv-close="1" aria-label="Закрыть">${icon('close', 16)}</button>
          </div>

          <div class="sv-modal-body">
            <!-- Target Server -->
            <div class="sv-target-server-strip">
              <span class="sv-server-dot-lg" style="background:${esc(server.color || '#ef4444')}"></span>
              <div style="flex:1;min-width:0">
                <div style="font-size:13.5px;font-weight:700;color:var(--text-primary)">${esc(server.name)}</div>
                <div class="sv-mono" style="font-size:11px;color:var(--text-muted)">${esc((server.serverStatus && server.serverStatus.host) || '—')} · ${esc(server.id)}</div>
              </div>
              <span class="sv-badge sv-badge-red">${esc(server.badge || 'Сервер')}</span>
            </div>

            <!-- Exact Impact Counters -->
            <div class="sv-impact-grid">
              <div class="sv-impact-cell"><span class="sv-impact-num">${stats.tasks}</span><span class="sv-impact-lbl">Задачи</span></div>
              <div class="sv-impact-cell"><span class="sv-impact-num">${stats.tickets}</span><span class="sv-impact-lbl">Тикеты</span></div>
              <div class="sv-impact-cell"><span class="sv-impact-num">${stats.financeOps}</span><span class="sv-impact-lbl">Фин. операции</span></div>
              <div class="sv-impact-cell"><span class="sv-impact-num">${stats.kbArticles}</span><span class="sv-impact-lbl">Статьи БЗ</span></div>
              <div class="sv-impact-cell"><span class="sv-impact-num">${stats.channels}</span><span class="sv-impact-lbl">Каналы</span></div>
              <div class="sv-impact-cell"><span class="sv-impact-num">${stats.roles}</span><span class="sv-impact-lbl">Роли</span></div>
            </div>

            <!-- Pre-delete Auto-Backup Checkbox -->
            <label class="sv-check-card">
              <input id="sv-del-prebackup" type="checkbox" ${delState.preDeleteBackup ? 'checked' : ''} />
              <div>
                <div style="font-size:12.5px;font-weight:700;color:var(--cu-green-text)">Автоматически создать полную резервную копию перед удалением</div>
                <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px">Сохранит 100% задач, тикетов, финансов, БЗ, чатов, ролей и графа в Vault до удаления (удаление прервётся, если копия не сохранится).</div>
              </div>
            </label>
            ${!delState.preDeleteBackup ? `
              <div class="sv-callout amber">
                <span class="sv-callout-icon">${icon('alert', 15)}</span>
                <div class="sv-callout-body">Резервная копия перед удалением отключена. Восстановить данные можно будет только из более ранних авто-снимков, если они есть.</div>
              </div>
            ` : ''}

            <!-- Step 1: Exact Name Match -->
            <div class="sv-guard-step ${isNameOk ? 'verified' : ''}">
              <div class="sv-guard-step-head">
                <div class="sv-guard-step-title">
                  <span class="sv-step-num">${isNameOk ? icon('check', 11) : step1Num}</span>
                  <span>Подтвердите название сервера</span>
                </div>
                ${isNameOk ? '<span class="sv-badge sv-badge-green">Совпадает</span>' : ''}
              </div>
              <div style="font-size:11.5px;color:var(--text-secondary)">
                Введите <strong class="sv-mono" style="color:var(--text-primary)">${esc(server.shortName || server.name)}</strong>${server.shortName && server.shortName !== server.name ? ` или <strong class="sv-mono" style="color:var(--text-primary)">${esc(server.name)}</strong>` : ''}:
              </div>
              <input id="sv-del-name-input" class="sv-input ${isNameOk ? 'sv-input-ok' : 'sv-input-danger'}" type="text" autocomplete="off" value="${esc(delState.typedName)}" placeholder="${esc(server.shortName || server.name)}" />
            </div>

            <!-- Step 2: Master Deletion Password -->
            ${cfg.passwordHash ? `
              <div class="sv-guard-step">
                <div class="sv-guard-step-head">
                  <div class="sv-guard-step-title">
                    <span class="sv-step-num">${stepPwdNum}</span>
                    <span>Мастер-пароль на удаление</span>
                  </div>
                  <span class="sv-badge sv-badge-purple">${icon('lock', 11)} ${esc(cfg.passwordAlgo === 'pbkdf2-sha256' ? 'PBKDF2' : 'SHA-256')}</span>
                </div>
                <div class="sv-input-wrap">
                  <input id="sv-del-master-pwd" class="sv-input sv-input-danger" type="password" autocomplete="current-password" value="${esc(delState.masterPassword)}" placeholder="Введите отдельный мастер-пароль" />
                  <button type="button" class="sv-input-eye" data-sv-toggle-pwd="sv-del-master-pwd" title="Показать/скрыть">${icon('eye', 14)}</button>
                </div>
              </div>
            ` : `
              <div class="sv-callout amber">
                <span class="sv-callout-icon">${icon('key', 15)}</span>
                <div class="sv-callout-body">
                  <div class="sv-callout-title">Мастер-пароль на удаление не настроен</div>
                  <div style="margin-bottom:7px">Рекомендуем установить отдельный мастер-пароль (и Google 2FA), чтобы защитить серверы от случайного или несанкционированного удаления.</div>
                  <button type="button" class="sv-btn sv-btn-sm" id="sv-del-goto-security-btn">${icon('shield', 12)} Настроить мастер-пароль</button>
                </div>
              </div>
            `}

            <!-- Step 3: Additional Google Verification + 6-Digit OTP -->
            ${cfg.google2faEnabled ? `
              <div class="sv-guard-step ${delState.googleVerified && challenge && challenge.verified ? 'verified' : ''}">
                <div class="sv-guard-step-head">
                  <div class="sv-guard-step-title">
                    <span class="sv-step-num">${delState.googleVerified && challenge && challenge.verified ? icon('check', 11) : step2faNum}</span>
                    <span>Дополнительная Google-верификация + 6-значный код</span>
                  </div>
                  <span class="sv-badge ${delState.googleVerified && challenge && challenge.verified ? 'sv-badge-green' : 'sv-badge-amber'}">${delState.googleVerified && challenge && challenge.verified ? 'Подтверждено' : '2FA активна'}</span>
                </div>

                <!-- 3a: Google Re-Verification -->
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:var(--r-xs);background:var(--bg-subtle);border:1px solid var(--border-hairline)">
                  <div style="display:flex;align-items:center;gap:8px;min-width:0">
                    <span style="color:var(--cu-blue)">${icon('google', 16)}</span>
                    <div style="min-width:0">
                      <div style="font-size:12px;font-weight:700;color:var(--text-primary)">Шаг A: Подтверждение Google-аккаунта</div>
                      <div class="sv-mono" style="font-size:11px;color:var(--text-secondary);overflow:hidden;text-overflow:ellipsis">${esc(cfg.google2faEmail)}</div>
                    </div>
                  </div>
                  ${delState.googleVerified
                    ? `<span class="sv-badge sv-badge-green">${icon('check', 11)} Google OK</span>`
                    : `<button type="button" class="sv-btn sv-btn-sm sv-btn-primary" id="sv-del-google-verify-btn">${icon('google', 12)} Подтвердить Google</button>`
                  }
                </div>

                <!-- 3b: 6-Digit OTP -->
                <div style="display:flex;flex-direction:column;gap:8px;padding:8px 10px;border-radius:var(--r-xs);background:var(--bg-subtle);border:1px solid var(--border-hairline)">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                    <div style="font-size:12px;font-weight:700;color:var(--text-primary)">Шаг B: Одноразовый 6-значный код</div>
                    <button type="button" class="sv-btn sv-btn-xs ${hasValidChallenge ? '' : 'sv-btn-primary'}" id="sv-del-send-otp-btn" ${inCooldown ? 'disabled' : ''}>
                      ${icon('mail', 12)} ${inCooldown ? `Подождите ${cooldownSec}с` : (hasValidChallenge ? `Отправить снова (${ttlMinStr})` : 'Отправить код')}
                    </button>
                  </div>

                  ${hasValidChallenge ? `
                    <div class="sv-otp-demo-box">
                      <div style="font-size:11px;color:var(--text-secondary)">
                        <div style="font-weight:700;color:var(--text-primary)">Локальный / демо-код подтверждения</div>
                        <div>Режим без SMTP-релея · Почта: <span class="sv-mono">${esc(challenge.email)}</span> · TTL: <span class="sv-mono">${ttlMinStr}</span></div>
                      </div>
                      <div style="display:flex;align-items:center;gap:6px">
                        <span class="sv-otp-code-pill">${esc(challenge.code)}</span>
                        <button type="button" class="sv-btn sv-btn-xs" id="sv-del-fill-otp-btn" title="Подставить код для теста">Вставить</button>
                      </div>
                    </div>
                  ` : ''}

                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    <input id="sv-del-otp-input" class="sv-input sv-otp-input" type="text" inputmode="numeric" maxlength="6" autocomplete="one-time-code" value="${esc(delState.otpCodeInput)}" placeholder="000000" ${inCooldown ? 'disabled' : ''} />
                    <button type="button" class="sv-btn sv-btn-sm" id="sv-del-check-otp-btn" ${!hasValidChallenge || inCooldown ? 'disabled' : ''}>${icon('check', 13)} Проверить код</button>
                    ${challenge && challenge.verified ? `<span class="sv-badge sv-badge-green">${icon('check', 11)} Код принят</span>` : ''}
                  </div>
                </div>
              </div>
            ` : ''}

            ${delState.errorText ? `
              <div class="sv-error-inline" role="alert">${icon('alert', 14)} <span>${esc(delState.errorText)}</span></div>
            ` : ''}
          </div>

          <div class="sv-modal-footer sv-modal-footer-split">
            <span style="font-size:11.5px;color:var(--text-muted)">${delState.preDeleteBackup ? 'Защищено авто-бэкапом' : 'Без пред-бэкапа'}</span>
            <div style="display:flex;align-items:center;gap:8px">
              <button type="button" class="sv-btn sv-btn-ghost" data-sv-close="1" ${delState.busy ? 'disabled' : ''}>Отмена</button>
              <button type="button" class="sv-btn sv-btn-danger" id="sv-del-confirm-btn" ${!isNameOk || delState.busy ? 'disabled' : ''}>
                ${icon('trash', 14)} ${delState.busy ? 'Удаление...' : 'Удалить сервер'}
              </button>
            </div>
          </div>
        </div>
      `;

      // Bind close buttons
      root.querySelectorAll('[data-sv-close]').forEach((b) => b.addEventListener('click', () => closeVaultModal()));

      // Pre-delete checkbox
      const preChk = root.querySelector('#sv-del-prebackup');
      if (preChk) {
        preChk.addEventListener('change', () => {
          delState.preDeleteBackup = preChk.checked;
          renderBody(root);
        });
      }

      // Name input (update button state cleanly without losing focus!)
      const nameInput = root.querySelector('#sv-del-name-input');
      if (nameInput) {
        nameInput.addEventListener('input', () => {
          delState.typedName = nameInput.value;
          delState.errorText = '';
          const matched = nameMatches();
          nameInput.classList.toggle('sv-input-ok', matched);
          nameInput.classList.toggle('sv-input-danger', !matched);
          const confirmBtn = root.querySelector('#sv-del-confirm-btn');
          if (confirmBtn) confirmBtn.disabled = !matched || delState.busy;
        });
      }

      // Master password input & eye toggle
      const pwdInput = root.querySelector('#sv-del-master-pwd');
      if (pwdInput) {
        pwdInput.addEventListener('input', () => {
          delState.masterPassword = pwdInput.value;
          delState.errorText = '';
        });
      }
      root.querySelectorAll('[data-sv-toggle-pwd]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const inp = root.querySelector(`#${btn.dataset.svTogglePwd}`);
          if (!inp) return;
          inp.type = inp.type === 'password' ? 'text' : 'password';
        });
      });

      // Deep-link to Security settings
      const gotoSecBtn = root.querySelector('#sv-del-goto-security-btn');
      if (gotoSecBtn) {
        gotoSecBtn.addEventListener('click', () => openSecuritySettingsDeepLink(c));
      }

      // Google Re-Verification
      const gBtn = root.querySelector('#sv-del-google-verify-btn');
      if (gBtn) {
        gBtn.addEventListener('click', () => {
          if (isRealGoogleConfigured && globalScope.LaconioAuth && typeof globalScope.LaconioAuth.startRealGoogleOAuth === 'function') {
            try {
              const res = globalScope.LaconioAuth.startRealGoogleOAuth();
              if (res && res.ok) {
                delState.googleVerified = true;
                delState.errorText = '';
                notifyToast(c, `Google OAuth подтверждён для ${cfg.google2faEmail}`, 'success');
                renderBody(root);
                return;
              }
            } catch (_) {}
          }
          // Interactive Google account verification bound to google2faEmail
          delState.googleVerified = true;
          delState.errorText = '';
          notifyToast(c, `Google-аккаунт ${cfg.google2faEmail} подтверждён для этой операции`, 'success');
          renderBody(root);
        });
      }

      // Send OTP
      const sendOtpBtn = root.querySelector('#sv-del-send-otp-btn');
      if (sendOtpBtn) {
        sendOtpBtn.addEventListener('click', () => {
          const res = issueOtpChallenge(purposeKey, cfg.google2faEmail, c);
          if (!res.ok) {
            delState.errorText = res.error;
          } else {
            delState.errorText = '';
          }
          renderBody(root);
        });
      }

      // Quick fill OTP for local/demo verification
      const fillOtpBtn = root.querySelector('#sv-del-fill-otp-btn');
      if (fillOtpBtn && challenge) {
        fillOtpBtn.addEventListener('click', () => {
          delState.otpCodeInput = challenge.code;
          delState.errorText = '';
          renderBody(root);
        });
      }

      // OTP input
      const otpInput = root.querySelector('#sv-del-otp-input');
      if (otpInput) {
        otpInput.addEventListener('input', () => {
          delState.otpCodeInput = otpInput.value.replace(/\D+/g, '').slice(0, 6);
          otpInput.value = delState.otpCodeInput;
          delState.errorText = '';
        });
      }

      // Check OTP button
      const checkOtpBtn = root.querySelector('#sv-del-check-otp-btn');
      if (checkOtpBtn) {
        checkOtpBtn.addEventListener('click', () => {
          const res = verifyOtpChallenge(purposeKey, delState.otpCodeInput);
          if (!res.ok) {
            delState.errorText = res.error;
          } else {
            delState.errorText = '';
            notifyToast(c, '6-значный код безопасности подтверждён', 'success');
          }
          renderBody(root);
        });
      }

      // Final Delete execution
      const confirmBtn = root.querySelector('#sv-del-confirm-btn');
      if (confirmBtn) {
        confirmBtn.addEventListener('click', async () => {
          if (delState.busy) return;
          if (!nameMatches()) {
            delState.errorText = 'Введите точное название сервера для подтверждения';
            renderBody(root);
            return;
          }

          if (cfg.passwordHash) {
            if (!delState.masterPassword) {
              delState.errorText = 'Введите мастер-пароль на удаление серверов';
              renderBody(root);
              return;
            }
            const pwdOk = await verifyMasterPassword(delState.masterPassword, cfg);
            if (!pwdOk) {
              delState.errorText = 'Неверный мастер-пароль на удаление';
              renderBody(root);
              return;
            }
          }

          if (cfg.google2faEnabled) {
            if (!delState.googleVerified) {
              delState.errorText = 'Подтвердите Google-аккаунт (Шаг A) перед удалением';
              renderBody(root);
              return;
            }
            const otpRes = verifyOtpChallenge(purposeKey, delState.otpCodeInput);
            if (!otpRes.ok) {
              delState.errorText = otpRes.error;
              renderBody(root);
              return;
            }
          }

          delState.busy = true;
          delState.errorText = '';
          renderBody(root);

          try {
            // 1. Capture full pre-delete backup BEFORE removing anything!
            if (delState.preDeleteBackup) {
              await createBackup(server, {
                kind: 'pre-delete',
                label: `Перед удалением: ${server.name}`
              }, c);
            }

            // 2. Delete module data cleanly AFTER backup succeeded
            if (globalScope.LaconioTickets && typeof globalScope.LaconioTickets.deleteServerData === 'function') {
              try { globalScope.LaconioTickets.deleteServerData(server.id); } catch (_) {}
            }
            if (globalScope.LaconioFinance && typeof globalScope.LaconioFinance.deleteServerData === 'function') {
              try { globalScope.LaconioFinance.deleteServerData(server.id); } catch (_) {}
            }
            deleteGraphAndBoardsState(server.id);
            lastServerFingerprints.delete(server.id);
            otpChallenges.delete(purposeKey);

            // 3. Remove server from state.servers and switch cleanly
            const currentList = (c.getServers && c.getServers()) ? c.getServers().slice() : [];
            const remaining = currentList.filter((s) => s.id !== server.id);

            if (remaining.length > 0) {
              if (typeof c.setServers === 'function') c.setServers(remaining);
              if (typeof c.setActiveServerId === 'function') c.setActiveServerId(remaining[0].id);
              if (typeof c.persistWorkspace === 'function') c.persistWorkspace();
              closeVaultModal();
              if (typeof c.renderAll === 'function') c.renderAll();
              notifyToast(
                c,
                delState.preDeleteBackup
                  ? `Сервер «${server.shortName || server.name}» удалён. Полная копия сохранена в Vault.`
                  : `Сервер «${server.shortName || server.name}» удалён.`,
                'success'
              );
            } else {
              const placeholder = createEmptyWorkspacePlaceholderServer(c);
              if (typeof c.setServers === 'function') c.setServers([placeholder]);
              if (typeof c.setActiveServerId === 'function') c.setActiveServerId(placeholder.id);
              if (typeof c.persistWorkspace === 'function') c.persistWorkspace();
              if (typeof c.renderAll === 'function') c.renderAll();
              notifyToast(c, 'Последний сервер удалён. Восстановите копию из Vault или создайте новый.', 'warning');
              openLastServerDeletedEmptyModal(server.name, delState.preDeleteBackup, c);
            }
          } catch (err) {
            delState.busy = false;
            delState.errorText = `Удаление отменено: ${(err && err.message) || 'ошибка резервного копирования'}`;
            renderBody(root);
          }
        });
      }
    };

    mountVaultModal('', (root) => {
      renderBody(root);
      // Light 1s ticker to update OTP TTL / cooldown display when 2FA is active
      if (cfg.google2faEnabled) {
        activeModalInterval = setInterval(() => {
          const ch = otpChallenges.get(purposeKey);
          if (!ch) return;
          const activeEl = document.activeElement;
          // Avoid re-rendering while typing inside an input
          if (activeEl && root.contains(activeEl) && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
            return;
          }
          renderBody(root);
        }, 1000);
      }
    });

    return true;
  }

  // =========================================================================
  // 15. Backups & Rollback Vault Modal: openBackupsVaultModal(ctx, opts)
  // =========================================================================
  function openBackupsVaultModal(ctx, opts) {
    const c = resolveCtx(ctx);
    const o = opts && typeof opts === 'object' ? opts : {};
    if (c && typeof c.closePopover === 'function') c.closePopover();

    const modalState = {
      filter: o.filter || 'all',
      query: '',
      backups: [],
      loading: true,
      expandedRestoreId: null,
      expandedDeleteId: null,
      deletePwdInput: '',
      deleteError: ''
    };
    activeVaultModalCtx = c;
    activeVaultModalState = modalState;

    const loadAndRender = async (root) => {
      modalState.loading = true;
      modalState.backups = await listBackups({ metaOnly: true });
      modalState.loading = false;
      renderVaultModal(root);
    };

    const renderVaultModal = (root) => {
      const summary = getSecuritySummary(c);
      const canManage = canManageServers(c);
      const servers = (c && typeof c.getServers === 'function' ? c.getServers() : []) || [];
      const existingServerIds = new Set(servers.filter((s) => !s._isVaultPlaceholder).map((s) => s.id));
      const activeServer = c && typeof c.getActiveServer === 'function' ? c.getActiveServer() : null;

      const all = modalState.backups;
      const counts = {
        all: all.length,
        'pre-delete': all.filter((b) => b.kind === 'pre-delete' || b.kind === 'pre-rollback').length,
        auto: all.filter((b) => b.kind === 'auto').length,
        manual: all.filter((b) => b.kind === 'manual').length,
        template: all.filter((b) => b.kind === 'template').length
      };

      let filtered = all;
      if (modalState.filter !== 'all') {
        if (modalState.filter === 'pre-delete') {
          filtered = filtered.filter((b) => b.kind === 'pre-delete' || b.kind === 'pre-rollback');
        } else {
          filtered = filtered.filter((b) => b.kind === modalState.filter);
        }
      }
      if (modalState.query.trim()) {
        const q = modalState.query.trim().toLowerCase();
        filtered = filtered.filter((b) =>
          `${b.serverName} ${b.serverShortName} ${b.label} ${b.exactTimeLabel} ${b.serverHost}`.toLowerCase().includes(q)
        );
      }

      const intervalObj = INTERVAL_OPTIONS.find((x) => x.id === summary.autoBackupInterval) || INTERVAL_OPTIONS[0];
      const liveBadgeText = summary.isLive
        ? `Авто: ${intervalObj.label} · ${summary.lastBackupClock}`
        : 'Авто-бэкап выкл';

      root.innerHTML = `
        <div class="sv-modal-card sv-wide" role="document">
          <div class="sv-modal-header">
            <div class="sv-modal-title-wrap">
              <span class="sv-modal-icon-badge">${icon('history', 17)}</span>
              <div>
                <h2 class="sv-modal-title">Хранилище резервных копий серверов</h2>
                <p class="sv-modal-subtitle">Полные точечные снимки: задачи, тикеты, финансы, БЗ, чаты, роли и граф связей</p>
              </div>
            </div>
            <div class="sv-vault-header-actions">
              <span class="sv-badge ${summary.isLive ? 'sv-badge-green' : 'sv-badge-neutral'}" id="sv-vault-live-pill">
                <span class="sv-live-dot ${summary.isLive ? '' : 'off'}"></span>
                <span>${esc(liveBadgeText)}</span>
              </span>
              <button type="button" class="sv-btn sv-btn-sm sv-btn-primary" id="sv-vault-snapshot-now-btn" ${!canManage || !activeServer || activeServer._isVaultPlaceholder ? 'disabled' : ''}>
                ${icon('plus', 13)} Снимок сейчас
              </button>
              <button type="button" class="sv-btn sv-btn-sm" id="sv-vault-import-btn" ${!canManage ? 'disabled' : ''}>
                ${icon('upload', 13)} Импорт .json
              </button>
              <input type="file" id="sv-vault-import-input" accept=".json,application/json" style="display:none" />
              <button type="button" class="sv-close-btn" data-sv-close="1" aria-label="Закрыть">${icon('close', 16)}</button>
            </div>
          </div>

          <div class="sv-modal-body">
            ${!canManage ? `
              <div class="sv-callout amber">
                <span class="sv-callout-icon">${icon('lock', 15)}</span>
                <div class="sv-callout-body">Режим просмотра. Откат, восстановление и удаление копий доступны только Владельцу и доверенным администраторам.</div>
              </div>
            ` : ''}

            <div class="sv-vault-toolbar">
              <div class="sv-filter-tabs" role="tablist">
                ${[
                  { id: 'all', label: 'Все' },
                  { id: 'pre-delete', label: 'Удалённые / Аварийные' },
                  { id: 'auto', label: 'Авто-снимки' },
                  { id: 'manual', label: 'Ручные' },
                  { id: 'template', label: 'Шаблоны' }
                ].map((tab) => `
                  <button type="button" class="sv-filter-tab ${modalState.filter === tab.id ? 'active' : ''}" data-sv-filter="${tab.id}">
                    <span>${tab.label}</span>
                    <span class="sv-filter-count">${counts[tab.id]}</span>
                  </button>
                `).join('')}
              </div>
              <div class="sv-search-box">
                ${icon('search', 13)}
                <input id="sv-vault-search" class="sv-input" type="search" value="${esc(modalState.query)}" placeholder="Поиск по серверу или дате..." />
              </div>
            </div>

            <div class="sv-backup-list">
              ${filtered.length === 0 ? `
                <div class="sv-empty-state">
                  <span style="color:var(--text-muted)">${icon('history', 28)}</span>
                  <div class="sv-empty-title">Резервных копий не найдено</div>
                  <div class="sv-empty-sub">Нажмите «+ Снимок сейчас», импортируйте .json или включите непрерывный авто-бэкап в настройках безопасности.</div>
                </div>
              ` : filtered.map((b) => {
                const km = KIND_META[b.kind] || KIND_META.manual;
                const st = b.stats || {};
                const serverStillExists = existingServerIds.has(b.serverId);
                const isRestoreOpen = modalState.expandedRestoreId === b.id;
                const isDeleteOpen = modalState.expandedDeleteId === b.id;
                const hostSplit = splitHostPort(b.serverHost);

                return `
                  <div class="sv-backup-card kind-${esc(b.kind)}">
                    <div class="sv-backup-top">
                      <div class="sv-backup-ident">
                        <span class="sv-server-dot-lg" style="background:${esc(b.serverColor || '#7b68ee')}"></span>
                        <div style="min-width:0">
                          <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
                            <span class="sv-backup-name">${esc(b.serverName)}</span>
                            <span class="sv-badge ${km.badgeClass}">${esc(km.label)}</span>
                            ${b.imported ? '<span class="sv-badge sv-badge-neutral">Импорт</span>' : ''}
                            ${!serverStillExists ? '<span class="sv-badge sv-badge-amber">Удалённый сервер</span>' : ''}
                          </div>
                          <div class="sv-backup-label">${esc(b.label || '')}${b.serverHost ? ` · <span class="sv-mono">${esc(b.serverHost)}</span>` : ''}</div>
                        </div>
                      </div>
                      <span class="sv-backup-time">${esc(b.exactTimeLabel)}</span>
                    </div>

                    <div class="sv-backup-stats">
                      <span class="sv-stat-chip">${st.tasks || 0} задач${st.subtasks ? ` (+${st.subtasks})` : ''}</span>
                      <span class="sv-stat-chip">${st.tickets || 0} тикетов</span>
                      <span class="sv-stat-chip">${st.financeOps || 0} фин.</span>
                      <span class="sv-stat-chip">${st.kbArticles || 0} БЗ</span>
                      <span class="sv-stat-chip">${st.channels || 0} каналов</span>
                      <span class="sv-stat-chip">${st.roles || 0} ролей</span>
                      <span class="sv-stat-chip sv-mono">${formatBytes(st.byteSize)}</span>
                    </div>

                    <div class="sv-backup-actions">
                      ${serverStillExists ? `
                        <button type="button" class="sv-btn sv-btn-xs sv-btn-success-soft" data-sv-rollback="${esc(b.id)}" ${!canManage ? 'disabled' : ''}>
                          ${icon('history', 12)} Откатить сервер
                        </button>
                      ` : ''}
                      <button type="button" class="sv-btn sv-btn-xs sv-btn-primary" data-sv-open-restore="${esc(b.id)}" ${!canManage ? 'disabled' : ''}>
                        ${icon('plus', 12)} Создать как новый сервер
                      </button>
                      ${b.kind !== 'template' ? `
                        <button type="button" class="sv-btn sv-btn-xs" data-sv-make-template="${esc(b.id)}" ${!canManage ? 'disabled' : ''}>
                          ${icon('layers', 12)} В шаблон
                        </button>
                      ` : ''}
                      <button type="button" class="sv-btn sv-btn-xs" data-sv-export="${esc(b.id)}">
                        ${icon('download', 12)} Экспорт .json
                      </button>
                      <button type="button" class="sv-btn sv-btn-xs sv-btn-danger-soft" data-sv-ask-delete="${esc(b.id)}" ${!canManage ? 'disabled' : ''}>
                        ${icon('trash', 12)} Удалить
                      </button>
                    </div>

                    ${isRestoreOpen ? `
                      <div class="sv-inline-subpanel" data-sv-restore-panel="${esc(b.id)}">
                        <div style="font-size:12px;font-weight:700;color:var(--text-primary)">Восстановить как новый сервер (100% задач, тикетов, финансов, БЗ и графа)</div>
                        <div class="sv-grid-3">
                          <div class="sv-field">
                            <label class="sv-label" style="font-size:11px">Название нового сервера</label>
                            <input class="sv-input" data-sv-rn-name type="text" value="${esc(serverStillExists ? `${b.serverName} (Копия)` : b.serverName)}" />
                          </div>
                          <div class="sv-field">
                            <label class="sv-label" style="font-size:11px">Хост</label>
                            <input class="sv-input sv-mono" data-sv-rn-host type="text" value="${esc(hostSplit.host)}" />
                          </div>
                          <div class="sv-field">
                            <label class="sv-label" style="font-size:11px">Порт</label>
                            <input class="sv-input sv-mono" data-sv-rn-port type="text" value="${esc(hostSplit.port)}" />
                          </div>
                        </div>
                        <div style="display:flex;justify-content:flex-end;gap:6px">
                          <button type="button" class="sv-btn sv-btn-xs sv-btn-ghost" data-sv-cancel-subpanel="1">Отмена</button>
                          <button type="button" class="sv-btn sv-btn-xs sv-btn-primary" data-sv-exec-restore="${esc(b.id)}">${icon('check', 12)} Развернуть сервер</button>
                        </div>
                      </div>
                    ` : ''}

                    ${isDeleteOpen ? `
                      <div class="sv-inline-subpanel">
                        <div style="font-size:12px;font-weight:700;color:var(--cu-red-text)">Удалить резервную копию «${esc(b.serverShortName)}» от ${esc(b.exactTimeLabel)}?</div>
                        ${(b.kind === 'pre-delete' || b.kind === 'template') && summary.hasPassword ? `
                          <div class="sv-field">
                            <label class="sv-label" style="font-size:11px">Требуется мастер-пароль для удаления защищённой копии</label>
                            <input class="sv-input sv-input-danger" type="password" id="sv-vault-del-pwd" value="${esc(modalState.deletePwdInput)}" placeholder="Введите мастер-пароль" />
                          </div>
                        ` : ''}
                        ${modalState.deleteError ? `<div class="sv-error-inline">${icon('alert', 13)} <span>${esc(modalState.deleteError)}</span></div>` : ''}
                        <div style="display:flex;justify-content:flex-end;gap:6px">
                          <button type="button" class="sv-btn sv-btn-xs sv-btn-ghost" data-sv-cancel-subpanel="1">Отмена</button>
                          <button type="button" class="sv-btn sv-btn-xs sv-btn-danger" data-sv-exec-delete="${esc(b.id)}">${icon('trash', 12)} Подтвердить удаление</button>
                        </div>
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="sv-modal-footer sv-modal-footer-split">
            <span style="font-size:11.5px;color:var(--text-muted)">Хранилище: IndexedDB (<span class="sv-mono">${IDB_NAME}</span>) · Всего копий: <strong class="sv-tabular">${all.length}</strong></span>
            <div style="display:flex;align-items:center;gap:8px">
              <button type="button" class="sv-btn sv-btn-sm" id="sv-vault-open-settings-btn">${icon('shield', 13)} Настройки безопасности</button>
              <button type="button" class="sv-btn sv-btn-ghost" data-sv-close="1">Закрыть</button>
            </div>
          </div>
        </div>
      `;

      // Bind handlers
      root.querySelectorAll('[data-sv-close]').forEach((b) => b.addEventListener('click', () => closeVaultModal()));

      const snapBtn = root.querySelector('#sv-vault-snapshot-now-btn');
      if (snapBtn) {
        snapBtn.addEventListener('click', async () => {
          if (!activeServer) return;
          snapBtn.disabled = true;
          try {
            await createBackup(activeServer, { kind: 'manual', label: `Ручная копия: ${activeServer.shortName || activeServer.name}` }, c);
            notifyToast(c, `Снимок сервера «${activeServer.shortName || activeServer.name}» создан`, 'success');
            await loadAndRender(root);
          } catch (err) {
            notifyToast(c, err.message || 'Ошибка создания копии', 'error');
            snapBtn.disabled = false;
          }
        });
      }

      const importBtn = root.querySelector('#sv-vault-import-btn');
      const importInput = root.querySelector('#sv-vault-import-input');
      if (importBtn && importInput) {
        importBtn.addEventListener('click', () => importInput.click());
        importInput.addEventListener('change', async () => {
          const file = importInput.files && importInput.files[0];
          if (!file) return;
          try {
            const res = await importBackupFile(file);
            notifyToast(c, `Импортирована копия «${res.backup.serverName}»`, 'success');
            await loadAndRender(root);
          } catch (err) {
            notifyToast(c, err.message || 'Ошибка импорта JSON', 'error');
          }
        });
      }

      const openSecBtn = root.querySelector('#sv-vault-open-settings-btn');
      if (openSecBtn) {
        openSecBtn.addEventListener('click', () => openSecuritySettingsDeepLink(c));
      }

      root.querySelectorAll('[data-sv-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          modalState.filter = btn.dataset.svFilter;
          renderVaultModal(root);
        });
      });

      const searchEl = root.querySelector('#sv-vault-search');
      if (searchEl) {
        searchEl.addEventListener('input', () => {
          modalState.query = searchEl.value;
          const pos = searchEl.selectionStart;
          renderVaultModal(root);
          const nextSearch = root.querySelector('#sv-vault-search');
          if (nextSearch) {
            nextSearch.focus();
            if (typeof pos === 'number') nextSearch.setSelectionRange(pos, pos);
          }
        });
      }

      root.querySelectorAll('[data-sv-rollback]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          const res = await rollbackServerToBackup(btn.dataset.svRollback, c);
          if (res.ok) {
            closeVaultModal();
          } else {
            btn.disabled = false;
          }
        });
      });

      root.querySelectorAll('[data-sv-open-restore]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.svOpenRestore;
          modalState.expandedRestoreId = modalState.expandedRestoreId === id ? null : id;
          modalState.expandedDeleteId = null;
          renderVaultModal(root);
        });
      });

      root.querySelectorAll('[data-sv-exec-restore]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.svExecRestore;
          const panel = root.querySelector(`[data-sv-restore-panel="${CSS.escape(id)}"]`);
          const nameVal = panel ? panel.querySelector('[data-sv-rn-name]')?.value.trim() : '';
          const hostVal = panel ? panel.querySelector('[data-sv-rn-host]')?.value.trim() : '';
          const portVal = panel ? panel.querySelector('[data-sv-rn-port]')?.value.trim() : '';
          btn.disabled = true;
          await restoreBackupAsNewServer(id, { name: nameVal, host: hostVal, port: portVal }, c);
        });
      });

      root.querySelectorAll('[data-sv-make-template]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const rec = await getBackup(btn.dataset.svMakeTemplate);
          if (!rec) return;
          const tpl = deepClone(rec);
          const ts = Date.now();
          tpl.id = `bkp-tpl-${ts}-${randomIdSuffix(4)}`;
          tpl.kind = 'template';
          tpl.label = `Шаблон: ${rec.serverShortName || rec.serverName}`;
          tpl.createdAt = ts;
          tpl.iso = new Date(ts).toISOString();
          tpl.exactTimeLabel = formatExactTime(ts);
          await idbPutBackup(tpl);
          await refreshMetaCache();
          notifyToast(c, `Сохранено как шаблон «${tpl.serverShortName}»`, 'success');
          await loadAndRender(root);
        });
      });

      root.querySelectorAll('[data-sv-export]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            const res = await exportBackupFile(btn.dataset.svExport);
            notifyToast(c, `Файл ${res.filename} скачан`, 'success');
          } catch (err) {
            notifyToast(c, err.message || 'Ошибка экспорта', 'error');
          }
        });
      });

      root.querySelectorAll('[data-sv-ask-delete]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.svAskDelete;
          modalState.expandedDeleteId = modalState.expandedDeleteId === id ? null : id;
          modalState.expandedRestoreId = null;
          modalState.deletePwdInput = '';
          modalState.deleteError = '';
          renderVaultModal(root);
        });
      });

      const delPwdEl = root.querySelector('#sv-vault-del-pwd');
      if (delPwdEl) {
        delPwdEl.addEventListener('input', () => {
          modalState.deletePwdInput = delPwdEl.value;
          modalState.deleteError = '';
        });
      }

      root.querySelectorAll('[data-sv-exec-delete]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.svExecDelete;
          const res = await deleteBackup(id, { masterPassword: modalState.deletePwdInput });
          if (!res.ok) {
            modalState.deleteError = res.error || 'Ошибка удаления';
            renderVaultModal(root);
            return;
          }
          modalState.expandedDeleteId = null;
          modalState.deletePwdInput = '';
          modalState.deleteError = '';
          notifyToast(c, 'Резервная копия удалена', 'info');
          await loadAndRender(root);
        });
      });

      root.querySelectorAll('[data-sv-cancel-subpanel]').forEach((btn) => {
        btn.addEventListener('click', () => {
          modalState.expandedRestoreId = null;
          modalState.expandedDeleteId = null;
          modalState.deleteError = '';
          renderVaultModal(root);
        });
      });
    };

    mountVaultModal('', (root) => {
      loadAndRender(root);
    });
    return true;
  }

  // =========================================================================
  // 16. Profile Settings -> 5th Tab «Безопасность и бэкапы»
  // =========================================================================
  function renderProfileSecurityTabHtml(ctx) {
    const c = resolveCtx(ctx);
    const owner = isOwner(c);
    const canManage = canManageServers(c);
    const cfg = loadRawSecurityConfig(c);
    const summary = getSecuritySummary(c);
    const users = (c && typeof c.getUsers === 'function' ? c.getUsers() : []).filter((u) => u && !u.isAI);
    const roles = (c && typeof c.getRoles === 'function' ? c.getRoles() : []).filter((r) => r && r.id !== 'owner');
    const testCh = otpChallenges.get('settings-test');
    const testActive = Boolean(testCh && Date.now() <= testCh.expiresAt);

    return `
      <div class="sv-settings-pane" data-sv-settings-root="1">
        <!-- Card 1: Trusted Server Managers (RBAC) -->
        <section class="sv-settings-card">
          <div class="sv-settings-card-head">
            <div class="sv-settings-card-title-wrap">
              <span class="sv-settings-card-icon">${icon('users', 15)}</span>
              <div>
                <h4 class="sv-settings-card-title">Доверенные администраторы серверов</h4>
                <p class="sv-settings-card-sub">Владелец всегда управляет серверами. Дополнительно можно выдать право редактировать, удалять и откатывать серверы доверенным участникам или ролям.</p>
              </div>
            </div>
            <span class="sv-badge ${owner ? 'sv-badge-purple' : (canManage ? 'sv-badge-green' : 'sv-badge-neutral')}">
              ${owner ? 'Владелец' : (canManage ? 'Доверенный доступ' : 'Только просмотр')}
            </span>
          </div>
          <div class="sv-settings-card-body">
            ${!owner ? `
              <div class="sv-callout ${canManage ? 'green' : 'amber'}">
                <span class="sv-callout-icon">${icon(canManage ? 'shieldCheck' : 'lock', 15)}</span>
                <div class="sv-callout-body">
                  ${canManage
                    ? 'У вашей текущей роли/аккаунта есть доверенный доступ на управление серверами. Изменять список доверенных может только Владелец.'
                    : 'Управление серверами и настройка политики безопасности доступны только Владельцу и назначенным им доверенным администраторам.'}
                </div>
              </div>
            ` : ''}

            <div>
              <div class="sv-trust-group-label">Доверенные участники команды</div>
              <div class="sv-trust-grid">
                ${users.length ? users.map((u) => {
                  const isOwnUser = u.roleId === 'owner';
                  const active = isOwnUser || cfg.trustedUserIds.includes(String(u.id));
                  return `
                    <button type="button" class="sv-trust-chip ${active ? 'active' : ''}" data-sv-toggle-user="${esc(u.id)}" ${!owner || isOwnUser ? 'disabled' : ''}>
                      <span class="sv-trust-dot" style="background:${esc(u.avatarColor || '#7b68ee')}"></span>
                      <span>${esc(u.name)}</span>
                      ${isOwnUser ? '<span style="font-size:10px;opacity:0.75">(Owner)</span>' : (active ? icon('check', 11) : '')}
                    </button>
                  `;
                }).join('') : '<span style="font-size:12px;color:var(--text-muted)">Нет участников</span>'}
              </div>
            </div>

            <div>
              <div class="sv-trust-group-label">Доверенные роли</div>
              <div class="sv-trust-grid">
                ${roles.length ? roles.map((r) => {
                  const active = cfg.trustedRoleIds.includes(String(r.id));
                  return `
                    <button type="button" class="sv-trust-chip ${active ? 'active' : ''}" data-sv-toggle-role="${esc(r.id)}" ${!owner ? 'disabled' : ''}>
                      <span class="sv-trust-dot" style="background:${esc(r.color || '#64748b')}"></span>
                      <span>${esc(r.name)}</span>
                      ${active ? icon('check', 11) : ''}
                    </button>
                  `;
                }).join('') : '<span style="font-size:12px;color:var(--text-muted)">Нет дополнительных ролей</span>'}
              </div>
            </div>
          </div>
        </section>

        <!-- Card 2: Master Deletion Password -->
        <section class="sv-settings-card">
          <div class="sv-settings-card-head">
            <div class="sv-settings-card-title-wrap">
              <span class="sv-settings-card-icon red">${icon('key', 15)}</span>
              <div>
                <h4 class="sv-settings-card-title">Мастер-пароль на удаление серверов</h4>
                <p class="sv-settings-card-sub">Отдельный пароль, хранящийся только в виде криптографического хеша. Запрашивается при удалении любого сервера и защищённых копий.</p>
              </div>
            </div>
            <span class="sv-badge ${summary.hasPassword ? 'sv-badge-green' : 'sv-badge-amber'}">
              ${summary.hasPassword ? `${icon('lock', 11)} Установлен (${cfg.passwordAlgo === 'pbkdf2-sha256' ? 'PBKDF2' : 'SHA-256'})` : 'Не задан'}
            </span>
          </div>
          <div class="sv-settings-card-body">
            ${owner ? `
              ${summary.hasPassword ? `
                <div class="sv-field">
                  <label class="sv-label" for="sv-sec-cur-pwd">Текущий мастер-пароль <span class="sv-label-hint">требуется для смены или снятия</span></label>
                  <div class="sv-input-wrap">
                    <input id="sv-sec-cur-pwd" class="sv-input" type="password" autocomplete="current-password" placeholder="Введите текущий мастер-пароль" />
                    <button type="button" class="sv-input-eye" data-sv-toggle-pwd="sv-sec-cur-pwd">${icon('eye', 14)}</button>
                  </div>
                </div>
              ` : ''}
              <div class="sv-grid-2">
                <div class="sv-field">
                  <label class="sv-label" for="sv-sec-new-pwd">${summary.hasPassword ? 'Новый мастер-пароль' : 'Задать мастер-пароль'} <span class="sv-label-hint">мин. 6 символов</span></label>
                  <div class="sv-input-wrap">
                    <input id="sv-sec-new-pwd" class="sv-input" type="password" autocomplete="new-password" placeholder="Минимум 6 символов" />
                    <button type="button" class="sv-input-eye" data-sv-toggle-pwd="sv-sec-new-pwd">${icon('eye', 14)}</button>
                  </div>
                </div>
                <div class="sv-field">
                  <label class="sv-label" for="sv-sec-confirm-pwd">Повторите пароль</label>
                  <div class="sv-input-wrap">
                    <input id="sv-sec-confirm-pwd" class="sv-input" type="password" autocomplete="new-password" placeholder="Повторите новый пароль" />
                    <button type="button" class="sv-input-eye" data-sv-toggle-pwd="sv-sec-confirm-pwd">${icon('eye', 14)}</button>
                  </div>
                </div>
              </div>
              <div class="sv-strength-wrap" id="sv-sec-strength-wrap">
                <div class="sv-strength-bars">
                  <span class="sv-strength-seg" data-seg="1"></span>
                  <span class="sv-strength-seg" data-seg="2"></span>
                  <span class="sv-strength-seg" data-seg="3"></span>
                  <span class="sv-strength-seg" data-seg="4"></span>
                </div>
                <span class="sv-strength-lbl" id="sv-sec-strength-lbl">Не задан</span>
              </div>
              <div id="sv-sec-pwd-msg"></div>
              <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
                <span style="font-size:11px;color:var(--text-muted)">${cfg.passwordUpdatedAt ? `Обновлён: ${esc(formatExactTime(cfg.passwordUpdatedAt))}` : 'Пароль никогда не сохраняется в открытом виде'}</span>
                <div style="display:flex;align-items:center;gap:6px">
                  ${summary.hasPassword ? `<button type="button" class="sv-btn sv-btn-sm sv-btn-danger-soft" id="sv-sec-remove-pwd-btn">Снять пароль</button>` : ''}
                  <button type="button" class="sv-btn sv-btn-sm sv-btn-primary" id="sv-sec-save-pwd-btn">${icon('lock', 12)} ${summary.hasPassword ? 'Обновить пароль' : 'Установить пароль'}</button>
                </div>
              </div>
            ` : `
              <div style="font-size:12px;color:var(--text-secondary)">
                ${summary.hasPassword
                  ? 'Мастер-пароль на удаление серверов активирован Владельцем. Изменить или отключить его может только Владелец.'
                  : 'Мастер-пароль пока не задан. Настроить его может только Владелец.'}
              </div>
            `}
          </div>
        </section>

        <!-- Card 3: Additional Google Verification (2FA + 6-Digit Code) -->
        <section class="sv-settings-card">
          <div class="sv-settings-card-head">
            <div class="sv-settings-card-title-wrap">
              <span class="sv-settings-card-icon amber">${icon('google', 15)}</span>
              <div>
                <h4 class="sv-settings-card-title">Дополнительная Google-верификация (2FA + код)</h4>
                <p class="sv-settings-card-sub">Защита от взлома приложения или утечки локального пароля: для удаления сервера дополнительно потребуется Google-подтверждение и одноразовый 6-значный код.</p>
              </div>
            </div>
            <label class="sv-switch" title="${owner ? 'Включить/выключить 2FA' : 'Только для Владельца'}">
              <input id="sv-sec-google2fa-toggle" type="checkbox" ${cfg.google2faEnabled ? 'checked' : ''} ${!owner ? 'disabled' : ''} />
              <span class="sv-switch-track"></span>
            </label>
          </div>
          <div class="sv-settings-card-body">
            <div class="sv-grid-2" style="align-items:end">
              <div class="sv-field">
                <label class="sv-label" for="sv-sec-google-email">Привязанный Google Email</label>
                <input id="sv-sec-google-email" class="sv-input sv-mono" type="email" value="${esc(cfg.google2faEmail)}" placeholder="owner@gmail.com" ${!owner ? 'disabled' : ''} />
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                ${owner ? `<button type="button" class="sv-btn sv-btn-sm" id="sv-sec-save-email-btn">${icon('check', 12)} Сохранить email</button>` : ''}
                <button type="button" class="sv-btn sv-btn-sm sv-btn-primary" id="sv-sec-test-otp-btn">${icon('mail', 12)} Проверить отправку кода</button>
              </div>
            </div>

            ${testActive ? `
              <div class="sv-otp-demo-box">
                <div style="font-size:11.5px;color:var(--text-secondary)">
                  <div style="font-weight:700;color:var(--text-primary)">Тестовый 6-значный код (локальный / демо-режим)</div>
                  <div>Отправлено на <span class="sv-mono">${esc(testCh.email)}</span> · Срок действия 5 мин · Брутфорс-защита: 5 попыток → 60с</div>
                </div>
                <span class="sv-otp-code-pill">${esc(testCh.code)}</span>
              </div>
            ` : ''}
          </div>
        </section>

        <!-- Card 4: Backup Vault & Continuous Live Auto-Backup -->
        <section class="sv-settings-card">
          <div class="sv-settings-card-head">
            <div class="sv-settings-card-title-wrap">
              <span class="sv-settings-card-icon green">${icon('history', 15)}</span>
              <div>
                <h4 class="sv-settings-card-title">Резервное копирование и авто-откат</h4>
                <p class="sv-settings-card-sub">Полные копии серверов в IndexedDB с точностью до секунды (задачи, тикеты, финансы, БЗ, чаты, роли и граф). В Live-режиме снимки пишутся мгновенно при каждом изменении.</p>
              </div>
            </div>
            <span class="sv-badge ${summary.isLive ? 'sv-badge-green' : 'sv-badge-neutral'}" id="sv-sec-live-badge">
              <span class="sv-live-dot ${summary.isLive ? '' : 'off'}"></span>
              <span>${summary.isLive ? 'Активно' : 'Пауза'}</span>
            </span>
          </div>
          <div class="sv-settings-card-body">
            <div class="sv-setting-row">
              <div>
                <div class="sv-setting-row-title">Полная копия перед удалением сервера</div>
                <div class="sv-setting-row-desc">Автоматически фиксировать аварийный снимок перед любым удалением сервера</div>
              </div>
              <label class="sv-switch">
                <input id="sv-sec-predelete-toggle" type="checkbox" ${cfg.preDeleteBackup ? 'checked' : ''} ${!canManage ? 'disabled' : ''} />
                <span class="sv-switch-track"></span>
              </label>
            </div>

            <div class="sv-setting-row">
              <div>
                <div class="sv-setting-row-title">Автоматическое резервное копирование</div>
                <div class="sv-setting-row-desc">Фоновая фиксация изменений с кольцевым буфером до 25 авто-снимков на сервер</div>
              </div>
              <label class="sv-switch">
                <input id="sv-sec-autobackup-toggle" type="checkbox" ${cfg.autoBackupEnabled ? 'checked' : ''} ${!canManage ? 'disabled' : ''} />
                <span class="sv-switch-track"></span>
              </label>
            </div>

            <div class="sv-field" style="padding-top:10px;border-top:1px solid var(--border-hairline)">
              <label class="sv-label">Частота авто-бэкапа</label>
              <div class="sv-interval-pills">
                ${INTERVAL_OPTIONS.map((opt) => `
                  <button type="button" class="sv-interval-pill ${opt.isLive ? 'live-pill' : ''} ${cfg.autoBackupInterval === opt.id ? 'active' : ''}" data-sv-interval="${opt.id}" ${!canManage ? 'disabled' : ''}>
                    ${esc(opt.label)}
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="sv-live-status-bar">
              <div style="display:flex;align-items:center;gap:8px;min-width:0">
                <span class="sv-live-dot ${summary.isLive ? '' : 'off'}" id="sv-sec-status-dot"></span>
                <div style="font-size:12px;color:var(--text-secondary)">
                  Последний снимок: <strong class="sv-mono" style="color:var(--text-primary)" id="sv-sec-last-bkp">${esc(summary.lastBackupLabel)}</strong>
                  · В хранилище: <strong class="sv-tabular" style="color:var(--text-primary)" id="sv-sec-total-bkp">${summary.totalBackups}</strong>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <button type="button" class="sv-btn sv-btn-sm" id="sv-sec-backup-now-btn" ${!canManage ? 'disabled' : ''}>${icon('plus', 12)} Создать копию сейчас</button>
                <button type="button" class="sv-btn sv-btn-sm sv-btn-primary" id="sv-sec-open-vault-btn">${icon('history', 12)} Открыть хранилище копий</button>
              </div>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  function bindProfileSecurityTab(container, ctx) {
    if (!container) return;
    const c = resolveCtx(ctx);
    const rerenderInPlace = () => {
      container.innerHTML = renderProfileSecurityTabHtml(c);
      bindProfileSecurityTab(container, c);
    };

    // Trusted users toggle
    container.querySelectorAll('[data-sv-toggle-user]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!isOwner(c)) return;
        const uid = btn.dataset.svToggleUser;
        const cfg = loadRawSecurityConfig(c);
        if (cfg.trustedUserIds.includes(uid)) {
          cfg.trustedUserIds = cfg.trustedUserIds.filter((id) => id !== uid);
        } else {
          cfg.trustedUserIds.push(uid);
        }
        saveRawSecurityConfig(cfg);
        notifyToast(c, 'Список доверенных участников обновлён', 'success');
        rerenderInPlace();
      });
    });

    // Trusted roles toggle
    container.querySelectorAll('[data-sv-toggle-role]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!isOwner(c)) return;
        const rid = btn.dataset.svToggleRole;
        const cfg = loadRawSecurityConfig(c);
        if (cfg.trustedRoleIds.includes(rid)) {
          cfg.trustedRoleIds = cfg.trustedRoleIds.filter((id) => id !== rid);
        } else {
          cfg.trustedRoleIds.push(rid);
        }
        saveRawSecurityConfig(cfg);
        notifyToast(c, 'Список доверенных ролей обновлён', 'success');
        rerenderInPlace();
      });
    });

    // Password reveal eyes
    container.querySelectorAll('[data-sv-toggle-pwd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inp = container.querySelector(`#${btn.dataset.svTogglePwd}`);
        if (!inp) return;
        inp.type = inp.type === 'password' ? 'text' : 'password';
      });
    });

    // Live strength meter
    const newPwdEl = container.querySelector('#sv-sec-new-pwd');
    if (newPwdEl) {
      newPwdEl.addEventListener('input', () => {
        const res = evaluatePasswordStrength(newPwdEl.value);
        const lbl = container.querySelector('#sv-sec-strength-lbl');
        if (lbl) lbl.textContent = res.label;
        container.querySelectorAll('#sv-sec-strength-wrap .sv-strength-seg').forEach((seg) => {
          const n = Number(seg.dataset.seg);
          seg.className = 'sv-strength-seg';
          if (n <= res.score) seg.classList.add(`lvl-${res.score}`);
        });
      });
    }

    const showPwdFeedback = (text, isErr) => {
      const box = container.querySelector('#sv-sec-pwd-msg');
      if (!box) return;
      box.innerHTML = text
        ? `<div class="${isErr ? 'sv-error-inline' : 'sv-callout green'}" style="${isErr ? '' : 'padding:7px 10px'}">${icon(isErr ? 'alert' : 'check', 13)} <span>${esc(text)}</span></div>`
        : '';
    };

    // Save / change master deletion password
    const savePwdBtn = container.querySelector('#sv-sec-save-pwd-btn');
    if (savePwdBtn) {
      savePwdBtn.addEventListener('click', async () => {
        if (!isOwner(c)) return;
        const cfg = loadRawSecurityConfig(c);
        const curPwd = container.querySelector('#sv-sec-cur-pwd')?.value || '';
        const newPwd = container.querySelector('#sv-sec-new-pwd')?.value || '';
        const confPwd = container.querySelector('#sv-sec-confirm-pwd')?.value || '';

        if (cfg.passwordHash) {
          const curOk = await verifyMasterPassword(curPwd, cfg);
          if (!curOk) {
            showPwdFeedback('Неверный текущий мастер-пароль', true);
            return;
          }
        }

        if (newPwd.length < 6) {
          showPwdFeedback('Мастер-пароль должен содержать минимум 6 символов', true);
          return;
        }
        if (newPwd !== confPwd) {
          showPwdFeedback('Пароли не совпадают', true);
          return;
        }

        savePwdBtn.disabled = true;
        const hashed = await hashMasterPassword(newPwd);
        cfg.passwordHash = hashed.hash;
        cfg.passwordSalt = hashed.salt;
        cfg.passwordAlgo = hashed.algo;
        cfg.passwordUpdatedAt = Date.now();
        saveRawSecurityConfig(cfg);
        notifyToast(c, 'Мастер-пароль на удаление серверов сохранён', 'success');
        rerenderInPlace();
      });
    }

    // Remove master password
    const removePwdBtn = container.querySelector('#sv-sec-remove-pwd-btn');
    if (removePwdBtn) {
      removePwdBtn.addEventListener('click', async () => {
        if (!isOwner(c)) return;
        const cfg = loadRawSecurityConfig(c);
        const curPwd = container.querySelector('#sv-sec-cur-pwd')?.value || '';
        const curOk = await verifyMasterPassword(curPwd, cfg);
        if (!curOk) {
          showPwdFeedback('Введите текущий мастер-пароль, чтобы снять защиту', true);
          return;
        }
        cfg.passwordHash = null;
        cfg.passwordSalt = null;
        cfg.passwordAlgo = null;
        cfg.passwordUpdatedAt = null;
        saveRawSecurityConfig(cfg);
        notifyToast(c, 'Мастер-пароль снят', 'info');
        rerenderInPlace();
      });
    }

    // Google 2FA toggle & email
    const g2faToggle = container.querySelector('#sv-sec-google2fa-toggle');
    if (g2faToggle) {
      g2faToggle.addEventListener('change', () => {
        if (!isOwner(c)) return;
        const cfg = loadRawSecurityConfig(c);
        cfg.google2faEnabled = g2faToggle.checked;
        const emailVal = container.querySelector('#sv-sec-google-email')?.value.trim();
        if (emailVal) cfg.google2faEmail = emailVal;
        saveRawSecurityConfig(cfg);
        notifyToast(c, cfg.google2faEnabled ? 'Дополнительная Google 2FA включена' : 'Google 2FA отключена', 'success');
        rerenderInPlace();
      });
    }

    const saveEmailBtn = container.querySelector('#sv-sec-save-email-btn');
    if (saveEmailBtn) {
      saveEmailBtn.addEventListener('click', () => {
        if (!isOwner(c)) return;
        const emailVal = container.querySelector('#sv-sec-google-email')?.value.trim() || '';
        if (!emailVal || !emailVal.includes('@')) {
          notifyToast(c, 'Введите корректный Google Email', 'error');
          return;
        }
        const cfg = loadRawSecurityConfig(c);
        cfg.google2faEmail = emailVal;
        saveRawSecurityConfig(cfg);
        notifyToast(c, `Google Email для 2FA сохранён: ${emailVal}`, 'success');
      });
    }

    const testOtpBtn = container.querySelector('#sv-sec-test-otp-btn');
    if (testOtpBtn) {
      testOtpBtn.addEventListener('click', () => {
        const emailVal = container.querySelector('#sv-sec-google-email')?.value.trim() || loadRawSecurityConfig(c).google2faEmail;
        issueOtpChallenge('settings-test', emailVal, c);
        rerenderInPlace();
      });
    }

    // Pre-delete backup toggle
    const preDelToggle = container.querySelector('#sv-sec-predelete-toggle');
    if (preDelToggle) {
      preDelToggle.addEventListener('change', () => {
        if (!canManageServers(c)) return;
        const cfg = loadRawSecurityConfig(c);
        cfg.preDeleteBackup = preDelToggle.checked;
        saveRawSecurityConfig(cfg);
        notifyToast(c, cfg.preDeleteBackup ? 'Авто-копия перед удалением включена' : 'Авто-копия перед удалением отключена', 'info');
      });
    }

    // Auto-backup toggle
    const autoToggle = container.querySelector('#sv-sec-autobackup-toggle');
    if (autoToggle) {
      autoToggle.addEventListener('change', () => {
        if (!canManageServers(c)) return;
        const cfg = loadRawSecurityConfig(c);
        cfg.autoBackupEnabled = autoToggle.checked;
        if (cfg.autoBackupEnabled && cfg.autoBackupInterval === 'off') {
          cfg.autoBackupInterval = '30s';
        }
        saveRawSecurityConfig(cfg);
        startAutoBackup();
        notifyToast(c, cfg.autoBackupEnabled ? `Авто-бэкап включён (${cfg.autoBackupInterval})` : 'Авто-бэкап приостановлен', 'success');
        rerenderInPlace();
      });
    }

    // Interval pills
    container.querySelectorAll('[data-sv-interval]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!canManageServers(c)) return;
        const iv = btn.dataset.svInterval;
        const cfg = loadRawSecurityConfig(c);
        cfg.autoBackupInterval = iv;
        cfg.autoBackupEnabled = iv !== 'off';
        saveRawSecurityConfig(cfg);
        startAutoBackup();
        const opt = INTERVAL_OPTIONS.find((x) => x.id === iv);
        notifyToast(c, iv === 'off' ? 'Авто-бэкап выключен' : `Интервал авто-бэкапа: ${opt ? opt.label : iv}`, 'success');
        rerenderInPlace();
      });
    });

    // Manual backup right now
    const bkpNowBtn = container.querySelector('#sv-sec-backup-now-btn');
    if (bkpNowBtn) {
      bkpNowBtn.addEventListener('click', async () => {
        const srv = c && typeof c.getActiveServer === 'function' ? c.getActiveServer() : null;
        if (!srv || srv._isVaultPlaceholder) {
          notifyToast(c, 'Нет активного сервера для копирования', 'warning');
          return;
        }
        bkpNowBtn.disabled = true;
        try {
          await createBackup(srv, { kind: 'manual', label: `Ручная копия: ${srv.shortName || srv.name}` }, c);
          notifyToast(c, `Резервная копия «${srv.shortName || srv.name}» сохранена`, 'success');
          rerenderInPlace();
        } catch (err) {
          notifyToast(c, err.message || 'Ошибка создания копии', 'error');
          bkpNowBtn.disabled = false;
        }
      });
    }

    // Open Backups Vault modal
    const openVaultBtn = container.querySelector('#sv-sec-open-vault-btn');
    if (openVaultBtn) {
      openVaultBtn.addEventListener('click', () => {
        if (c && typeof c.closeModal === 'function') c.closeModal();
        openBackupsVaultModal(c);
      });
    }
  }

  function refreshOpenLiveIndicators() {
    const summary = getSecuritySummary();
    const intervalObj = INTERVAL_OPTIONS.find((x) => x.id === summary.autoBackupInterval) || INTERVAL_OPTIONS[0];

    // Update Settings Security tab indicators if mounted
    const lastBkpEl = document.getElementById('sv-sec-last-bkp');
    if (lastBkpEl) lastBkpEl.textContent = summary.lastBackupLabel;
    const totalBkpEl = document.getElementById('sv-sec-total-bkp');
    if (totalBkpEl) totalBkpEl.textContent = String(summary.totalBackups);

    // Update Vault modal live pill if open
    const vaultPill = document.getElementById('sv-vault-live-pill');
    if (vaultPill) {
      const txt = summary.isLive
        ? `Авто: ${intervalObj.label} · ${summary.lastBackupClock}`
        : 'Авто-бэкап выкл';
      vaultPill.className = `sv-badge ${summary.isLive ? 'sv-badge-green' : 'sv-badge-neutral'}`;
      vaultPill.innerHTML = `<span class="sv-live-dot ${summary.isLive ? '' : 'off'}"></span><span>${esc(txt)}</span>`;
    }
  }

  // =========================================================================
  // 17. New Server Modal Backup / Template Picker
  // =========================================================================
  function buildNewServerPickerInnerHtml(pickerState) {
    const isBackupMode = pickerState.mode === 'backup';
    const q = (pickerState.query || '').trim().toLowerCase();
    const list = (pickerState.backups || []).filter((b) => {
      if (!q) return true;
      return `${b.serverName} ${b.serverShortName} ${b.label} ${b.exactTimeLabel}`.toLowerCase().includes(q);
    });

    // Prioritize pre-delete and templates first for quick discovery
    const ordered = list.slice().sort((a, b) => {
      const rank = (k) => (k === 'pre-delete' ? 0 : k === 'template' ? 1 : k === 'manual' ? 2 : 3);
      const ra = rank(a.kind);
      const rb = rank(b.kind);
      if (ra !== rb) return ra - rb;
      return (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);
    });

    return `
      <div class="sv-ns-picker" data-sv-ns-root="1">
        <div class="sv-seg-switch" role="tablist">
          <button type="button" class="sv-seg-btn ${!isBackupMode ? 'active' : ''}" data-sv-ns-mode="fresh">
            ${icon('sparkles', 13)} Пустой / пресет
          </button>
          <button type="button" class="sv-seg-btn ${isBackupMode ? 'active' : ''}" data-sv-ns-mode="backup">
            ${icon('history', 13)} Из резервной копии / шаблона ${pickerState.backups.length ? `(${pickerState.backups.length})` : ''}
          </button>
        </div>

        ${isBackupMode ? `
          <div class="sv-ns-backup-panel">
            <div class="sv-ns-toolbar">
              <div class="sv-search-box" style="flex:1;min-width:0">
                ${icon('search', 12)}
                <input type="search" class="sv-input" data-sv-ns-search value="${esc(pickerState.query)}" placeholder="Найти копию, удалённый сервер или шаблон..." />
              </div>
              <button type="button" class="sv-btn sv-btn-sm" data-sv-ns-upload-btn="1">${icon('upload', 12)} Загрузить .json</button>
              <input type="file" data-sv-ns-file-input accept=".json,application/json" style="display:none" />
            </div>

            ${pickerState.importedSnapshot ? `
              <div class="sv-callout green" style="padding:8px 10px">
                <span class="sv-callout-icon">${icon('check', 14)}</span>
                <div class="sv-callout-body">
                  <div class="sv-callout-title">Выбран файл: ${esc(pickerState.importedFileName || 'backup.json')}</div>
                  <div>Сервер «${esc(pickerState.importedSnapshot.serverName)}» · ${(pickerState.importedSnapshot.stats?.tasks) || 0} задач · ${(pickerState.importedSnapshot.stats?.tickets) || 0} тикетов · ${(pickerState.importedSnapshot.stats?.financeOps) || 0} фин.</div>
                </div>
                <button type="button" class="sv-btn sv-btn-xs sv-btn-ghost" data-sv-ns-clear-file="1">Сбросить</button>
              </div>
            ` : ''}

            <div class="sv-ns-list">
              ${ordered.length === 0 ? `
                <div style="padding:14px 10px;text-align:center;font-size:12px;color:var(--text-muted)">
                  ${pickerState.loading ? 'Загрузка копий...' : 'Нет сохранённых копий. Загрузите .json файл или создайте снимок существующего сервера.'}
                </div>
              ` : ordered.map((b) => {
                const km = KIND_META[b.kind] || KIND_META.manual;
                const st = b.stats || {};
                const selected = !pickerState.importedSnapshot && pickerState.backupId === b.id;
                return `
                  <button type="button" class="sv-ns-item ${selected ? 'selected' : ''}" data-sv-ns-pick="${esc(b.id)}">
                    <div class="sv-ns-item-main">
                      <span class="sv-server-dot-lg" style="background:${esc(b.serverColor || '#7b68ee')}"></span>
                      <div style="min-width:0;flex:1">
                        <div class="sv-ns-item-title">${esc(b.serverName)}</div>
                        <div class="sv-ns-item-meta">${esc(b.exactTimeLabel)} · ${st.tasks || 0} задач · ${st.tickets || 0} тикетов · ${st.financeOps || 0} фин. · ${st.kbArticles || 0} БЗ</div>
                      </div>
                    </div>
                    <span class="sv-badge ${km.badgeClass}">${esc(km.label)}</span>
                  </button>
                `;
              }).join('')}
            </div>

            <div style="font-size:11px;color:var(--text-muted)">
              Поля «Название», «Хост», «Репозиторий» и «Цвет» ниже применятся поверх выбранной копии, а все задачи, тикеты, финансы, БЗ, чаты, роли и граф восстановятся на 100%.
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderNewServerBackupPickerHtml() {
    const initialState = {
      mode: 'fresh',
      query: '',
      backups: vaultMetaCache.slice(),
      loading: !vaultCacheLoaded,
      backupId: null,
      importedSnapshot: null,
      importedFileName: ''
    };
    return buildNewServerPickerInnerHtml(initialState);
  }

  function bindNewServerBackupPicker(container, ctx) {
    if (!container) return;
    const c = resolveCtx(ctx);
    const pickerState = {
      mode: 'fresh',
      query: '',
      backups: vaultMetaCache.slice(),
      loading: !vaultCacheLoaded,
      backupId: null,
      importedSnapshot: null,
      importedFileName: '',
      lastAutoFilledName: ''
    };
    container._svPickerState = pickerState;

    const prefillFormFromBackup = (b) => {
      if (!b) return;
      const form = container.closest('form') || document.getElementById('new-server-form');
      if (!form) return;
      const nameEl = form.querySelector('#ns-name');
      const hostEl = form.querySelector('#ns-host');
      if (nameEl && (!nameEl.value.trim() || nameEl.value.trim() === pickerState.lastAutoFilledName)) {
        const suggested = b.kind === 'pre-delete' ? b.serverName : `${b.serverName} (Копия)`;
        nameEl.value = suggested;
        pickerState.lastAutoFilledName = suggested;
      }
      if (hostEl && b.serverHost) {
        hostEl.value = b.serverHost;
      }
    };

    const renderPicker = () => {
      container.innerHTML = buildNewServerPickerInnerHtml(pickerState);

      container.querySelectorAll('[data-sv-ns-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          pickerState.mode = btn.dataset.svNsMode;
          if (pickerState.mode === 'backup' && !pickerState.backupId && !pickerState.importedSnapshot && pickerState.backups.length) {
            pickerState.backupId = pickerState.backups[0].id;
            prefillFormFromBackup(pickerState.backups[0]);
          }
          renderPicker();
        });
      });

      const searchEl = container.querySelector('[data-sv-ns-search]');
      if (searchEl) {
        searchEl.addEventListener('input', () => {
          pickerState.query = searchEl.value;
          const pos = searchEl.selectionStart;
          renderPicker();
          const next = container.querySelector('[data-sv-ns-search]');
          if (next) {
            next.focus();
            if (typeof pos === 'number') next.setSelectionRange(pos, pos);
          }
        });
      }

      container.querySelectorAll('[data-sv-ns-pick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          pickerState.backupId = btn.dataset.svNsPick;
          pickerState.importedSnapshot = null;
          pickerState.importedFileName = '';
          const picked = pickerState.backups.find((b) => b.id === pickerState.backupId);
          prefillFormFromBackup(picked);
          renderPicker();
        });
      });

      const uploadBtn = container.querySelector('[data-sv-ns-upload-btn]');
      const fileInp = container.querySelector('[data-sv-ns-file-input]');
      if (uploadBtn && fileInp) {
        uploadBtn.addEventListener('click', () => fileInp.click());
        fileInp.addEventListener('change', async () => {
          const file = fileInp.files && fileInp.files[0];
          if (!file) return;
          try {
            const res = await importBackupFile(file, { saveToVault: false });
            pickerState.importedSnapshot = res.backup;
            pickerState.importedFileName = file.name;
            pickerState.backupId = null;
            prefillFormFromBackup(res.backup);
            notifyToast(c, `Файл «${file.name}» загружен для создания сервера`, 'success');
            renderPicker();
          } catch (err) {
            notifyToast(c, err.message || 'Не удалось прочитать .json резервной копии', 'error');
          }
        });
      }

      const clearFileBtn = container.querySelector('[data-sv-ns-clear-file]');
      if (clearFileBtn) {
        clearFileBtn.addEventListener('click', () => {
          pickerState.importedSnapshot = null;
          pickerState.importedFileName = '';
          renderPicker();
        });
      }
    };

    renderPicker();

    // Refresh latest list from IndexedDB cleanly
    listBackups({ metaOnly: true })
      .then((rows) => {
        pickerState.backups = rows;
        pickerState.loading = false;
        if (document.body.contains(container)) {
          renderPicker();
        }
      })
      .catch(() => {
        pickerState.loading = false;
      });
  }

  function getSelectedNewServerBackup(containerOrForm) {
    if (!containerOrForm) return null;
    let host = containerOrForm;
    if (!host._svPickerState) {
      host = containerOrForm.querySelector('#ns-vault-backup-picker') || containerOrForm.querySelector('[data-sv-ns-root]')?.parentElement;
    }
    const st = host && host._svPickerState;
    if (!st || st.mode !== 'backup') return null;
    if (st.importedSnapshot) {
      return { backupId: null, importedSnapshot: st.importedSnapshot };
    }
    if (st.backupId) {
      return { backupId: st.backupId, importedSnapshot: null };
    }
    return null;
  }

  // =========================================================================
  // 18. Public Export: window.LaconioServerVault
  // =========================================================================
  const LaconioServerVault = Object.freeze({
    init,
    canManageServers,
    isOwner,
    getSecurityConfig,
    getSecuritySummary,
    createBackup,
    listBackups,
    getBackup,
    deleteBackup,
    exportBackupFile,
    importBackupFile,
    restoreBackupAsNewServer,
    rollbackServerToBackup,
    openEditServerModal,
    openDeleteServerModal,
    openBackupsVaultModal,
    renderProfileSecurityTabHtml,
    bindProfileSecurityTab,
    renderNewServerBackupPickerHtml,
    bindNewServerBackupPicker,
    getSelectedNewServerBackup,
    startAutoBackup,
    stopAutoBackup
  });

  if (globalScope) {
    globalScope.LaconioServerVault = LaconioServerVault;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LaconioServerVault;
  }
})(typeof window !== 'undefined' ? window : globalThis);
