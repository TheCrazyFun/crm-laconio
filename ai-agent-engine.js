/* ==========================================================================
   Hub Laconio — Antigravity AI Agent Core Engine
   Exposes global API: window.LaconioAIEngine
   Supports:
     - Gemini Direct REST API (SSE streaming, Thinking, Multimodal, Function Calling, Image Gen)
     - Antigravity SDK Local & Server FastAPI SSE Backend
     - Persistent multi-session chat history with quota-safe blob stripping
     - Web Speech API dictation, MediaRecorder audio capture, TTS & transcription
   ========================================================================== */

(function () {
  'use strict';

  var SETTINGS_STORAGE_KEY = 'laconio_ai_settings_v1';
  var SESSIONS_STORAGE_KEY = 'laconio_ai_sessions_v1';

  var GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
  var VALID_MODES = ['gemini-direct', 'sdk-local', 'sdk-server'];
  var MAX_TOOL_ROUNDS = 6;
  var MAX_HISTORY_TURNS = 24;

  var DEFAULT_SYSTEM_PROMPT =
    'Ты — встроенный ИИ-ассистент Antigravity внутри CRM «Hub Laconio» (управление игровыми серверами Minecraft, разработкой плагинов, Базой знаний, тикетами игроков, командными каналами и реестром объектов SSOT). ' +
    'Отвечай чётко, структурированно и на русском языке (если пользователь не просит другой язык). ' +
    'Когда пользователь просит посмотреть, создать или обновить задачи, Базу знаний, тикеты, написать в канал, открыть раздел CRM или сгенерировать изображение — используй доступные инструменты. ' +
    'SSOT-протокол: перед ответами о характеристиках предметов, оружия, крафтов, механик или баланса вызывай `get_ssot_smart_context` (BFS 1–2 шага), чтобы экономить токены и получать актуальные данные. ' +
    'При изменении параметров (например, урона оружия) используй `preview_ssot_impact` и `update_ssot_object`, чтобы прямые ссылки `{{obj.field}}` и формулы обновились автоматически, а смысловые статьи БЗ попали в очередь ревью; затем обязательно укажи `changeSetId` (для отката в 1 клик) и сводку затронутых зависимостей. ' +
    'Опирайся на актуальный контекст сервера и не выдумывай несуществующие ID задач, объектов или статей.';

  var DEFAULT_SETTINGS = {
    mode: 'gemini-direct',
    apiKey: '',
    localBackendUrl: 'http://127.0.0.1:8787',
    serverBackendUrl: '/api/ai',
    modelOverride: '',
    systemPrompt: DEFAULT_SYSTEM_PROMPT,
    voiceLang: 'ru-RU',
    autoTts: false,
    imageModel: 'gemini-3.1-flash-lite-image',
    enableCrmTools: true,
    enableThinking: true,
    enableWebSearch: false
  };

  // CRM display model IDs -> REAL Google Gemini API identifiers
  var DEPRECATED_MODEL_UPGRADES = {
    'gemini-2.5-pro': 'gemini-3.5-flash-lite',
    'gemini-2.5-flash': 'gemini-3.5-flash-lite',
    'gemini-2.5-flash-lite': 'gemini-3.5-flash-lite',
    'gemini-2.5-flash-image': 'gemini-3.1-flash-lite-image'
  };

  var MODEL_ID_MAP = {
    'gemini-4-neon': 'gemini-4-neon',
    'gemini-4-carbon': 'gemini-4-carbon',
    'gemini-4-hydrogen': 'gemini-4-hydrogen',
    'gemini-orchestrator': 'gemini-3.5-flash-lite',
    'antigravity-full': 'gemini-3.5-flash-lite',
    'claude-opus-5-5': 'gemini-3.5-flash-lite',
    'claude-sonnet-5-5': 'gemini-3.5-flash-lite',
    'gpt-5-3': 'gemini-3.5-flash-lite',
    'gpt-5-mini': 'gemini-3.5-flash-lite'
  };

  // Internal runtime state
  var settingsCache = null;
  var sessionsStoreCache = null;

  var activeTurn = null; // { controller, mode, sessionId, backendBaseUrl, cancelled }
  var connectionMeta = {
    lastOk: null,
    lastMode: null,
    lastCheckedAt: 0,
    lastDetail: '',
    sdkInfo: null
  };

  // Voice runtime state
  var activeRecognition = null;
  var activeRecorder = null; // { recorder, stream, chunks, startedAt, timerId, onState, resolveStop, rejectStop }

  // --------------------------------------------------------------------------
  // Storage & Utility Helpers
  // --------------------------------------------------------------------------

  function lsGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function lsSet(key, value) {
    window.localStorage.setItem(key, value);
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function formatTimeShort(dateObj) {
    try {
      return (dateObj || new Date()).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    } catch (_) {
      return 'Сейчас';
    }
  }

  function emitStatusChange() {
    try {
      window.dispatchEvent(new CustomEvent('laconio:ai-status-change', {
        detail: getConnectionStatus()
      }));
    } catch (_) {}
  }

  function dispatchEventCallback(onEvent, eventType, payload) {
    if (typeof onEvent !== 'function') return;
    var data = payload && typeof payload === 'object' ? payload : {};
    var envelope = Object.assign({ type: eventType, data: data }, data);
    try {
      if (onEvent.length >= 2) {
        onEvent(eventType, envelope);
      } else {
        onEvent(envelope);
      }
    } catch (_) {
      // Never break streaming if UI callback throws
    }
  }

  function normalizeSettings(raw) {
    var src = raw && typeof raw === 'object' ? raw : {};
    var mode = VALID_MODES.indexOf(src.mode) !== -1 ? src.mode : DEFAULT_SETTINGS.mode;
    return {
      mode: mode,
      apiKey: typeof src.apiKey === 'string' ? src.apiKey.trim() : DEFAULT_SETTINGS.apiKey,
      localBackendUrl: typeof src.localBackendUrl === 'string' && src.localBackendUrl.trim()
        ? src.localBackendUrl.trim()
        : DEFAULT_SETTINGS.localBackendUrl,
      serverBackendUrl: typeof src.serverBackendUrl === 'string' && src.serverBackendUrl.trim()
        ? src.serverBackendUrl.trim()
        : DEFAULT_SETTINGS.serverBackendUrl,
      modelOverride: typeof src.modelOverride === 'string' ? src.modelOverride.trim() : '',
      systemPrompt: typeof src.systemPrompt === 'string' && src.systemPrompt.trim()
        ? src.systemPrompt
        : DEFAULT_SYSTEM_PROMPT,
      voiceLang: typeof src.voiceLang === 'string' && src.voiceLang.trim()
        ? src.voiceLang.trim()
        : DEFAULT_SETTINGS.voiceLang,
      autoTts: Boolean(src.autoTts),
      imageModel: (function () {
        var im = typeof src.imageModel === 'string' && src.imageModel.trim()
          ? src.imageModel.trim()
          : DEFAULT_SETTINGS.imageModel;
        return DEPRECATED_MODEL_UPGRADES[im.toLowerCase()] || im;
      })(),
      enableCrmTools: src.enableCrmTools !== undefined ? Boolean(src.enableCrmTools) : true,
      enableThinking: src.enableThinking !== undefined ? Boolean(src.enableThinking) : true,
      enableWebSearch: src.enableWebSearch !== undefined ? Boolean(src.enableWebSearch) : false
    };
  }

  function getSettings() {
    if (!settingsCache) {
      var parsed = null;
      try {
        var raw = lsGet(SETTINGS_STORAGE_KEY);
        if (raw) parsed = JSON.parse(raw);
      } catch (_) {}
      settingsCache = normalizeSettings(parsed);
    }
    return Object.assign({}, settingsCache);
  }

  function saveSettings(partial) {
    var current = getSettings();
    var merged = normalizeSettings(Object.assign({}, current, partial || {}));
    var modeOrKeyChanged =
      merged.mode !== current.mode ||
      merged.apiKey !== current.apiKey ||
      merged.localBackendUrl !== current.localBackendUrl ||
      merged.serverBackendUrl !== current.serverBackendUrl;

    settingsCache = merged;
    try {
      lsSet(SETTINGS_STORAGE_KEY, JSON.stringify(merged));
    } catch (_) {}

    if (modeOrKeyChanged) {
      connectionMeta.lastOk = null;
      connectionMeta.lastMode = merged.mode;
      connectionMeta.lastDetail = '';
    }
    emitStatusChange();
    return Object.assign({}, merged);
  }

  function getActiveBackendBaseUrl(cfg) {
    var s = cfg || getSettings();
    return s.mode === 'sdk-server' ? s.serverBackendUrl : s.localBackendUrl;
  }

  // Safely builds backend endpoint URL without ever double-prefixing /api/ai/api/ai/...
  function buildBackendEndpoint(rawBase, subPath) {
    var cleanSub = String(subPath || '').replace(/^\/+/, '');
    cleanSub = cleanSub.replace(/^api\/ai\/?/i, '');
    var base = String(rawBase || '').trim().replace(/\/+$/, '');
    if (!base) return '/api/ai/' + cleanSub;
    if (/\/api\/ai$/i.test(base)) {
      return base + '/' + cleanSub;
    }
    return base + '/api/ai/' + cleanSub;
  }

  // Maps CRM UI model IDs to real Gemini API model IDs (never sends fake IDs!)
  function resolveGeminiModel(modelId, cfg) {
    var s = cfg || getSettings();
    if (s.modelOverride && s.modelOverride.trim()) {
      var ov = s.modelOverride.trim().replace(/^models\//i, '');
      return DEPRECATED_MODEL_UPGRADES[ov.toLowerCase()] || ov;
    }
    var raw = String(modelId || '').trim().replace(/^models\//i, '');
    if (!raw) return 'gemini-3.5-flash-lite';

    var low = raw.toLowerCase();
    if (DEPRECATED_MODEL_UPGRADES[low]) {
      return DEPRECATED_MODEL_UPGRADES[low];
    }
    if (MODEL_ID_MAP[low]) {
      return MODEL_ID_MAP[low];
    }
    // Pass through genuine Google Gemini / Gemma / Imagen API model identifiers
    if (/^(gemini-(3(\.\d+)?|4|helium|nano-banana|omni|flash|pro|exp)|gemma-|imagen-)/i.test(raw)) {
      return raw;
    }
    return 'gemini-3.5-flash-lite';
  }

  function resolveImageModel(cfg) {
    var s = cfg || getSettings();
    var m = String(s.imageModel || DEFAULT_SETTINGS.imageModel).trim().replace(/^models\//i, '');
    return DEPRECATED_MODEL_UPGRADES[m.toLowerCase()] || m || 'gemini-3.1-flash-lite-image';
  }

  function mapEffortToThinkingConfig(effort, enableThinking) {
    if (!enableThinking) return null;
    var e = String(effort || 'Medium').trim().toLowerCase();
    if (e === 'low') return { includeThoughts: true, thinkingBudget: 1024 };
    if (e === 'high') return { includeThoughts: true, thinkingBudget: 10240 };
    if (e === 'xhigh') return { includeThoughts: true, thinkingBudget: 20480 };
    return { includeThoughts: true, thinkingBudget: 4096 };
  }

  function decodeBase64Utf8(b64) {
    try {
      var clean = String(b64 || '').replace(/^data:[^;]+;base64,/, '');
      var binary = atob(clean);
      var bytes = new Uint8Array(binary.length);
      for (var i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      if (typeof TextDecoder !== 'undefined') {
        return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
      }
      return decodeURIComponent(escape(binary));
    } catch (_) {
      return '';
    }
  }

  function stripDataUrlPrefix(b64) {
    return String(b64 || '').replace(/^data:[^;]+;base64,/, '');
  }

  function isTextLikeAttachment(att) {
    if (!att) return false;
    if (att.kind === 'text') return true;
    var mime = String(att.mime_type || '').toLowerCase();
    if (mime.indexOf('text/') === 0) return true;
    if (
      mime === 'application/json' ||
      mime === 'application/xml' ||
      mime === 'application/javascript' ||
      mime === 'application/x-yaml' ||
      mime === 'application/yaml'
    ) {
      return true;
    }
    var name = String(att.name || '').toLowerCase();
    return /\.(txt|md|json|js|ts|jsx|tsx|py|java|kt|yml|yaml|xml|html|css|sql|log|cfg|ini|properties|sh|ps1)$/i.test(name);
  }

  // --------------------------------------------------------------------------
  // Connection Status & Diagnostics
  // --------------------------------------------------------------------------

  function isConfigured() {
    var s = getSettings();
    if (s.mode === 'gemini-direct') {
      return Boolean(s.apiKey && s.apiKey.trim().length > 0);
    }
    var base = getActiveBackendBaseUrl(s);
    return Boolean(base && base.trim().length > 0);
  }

  function isStreaming() {
    return Boolean(activeTurn);
  }

  function createAbortError() {
    var err = new Error('Запрос отменён');
    err.name = 'AbortError';
    return err;
  }

  function isDictating() {
    return Boolean(activeRecognition);
  }

  function isRecording() {
    return Boolean(activeRecorder);
  }

  function getConnectionStatus() {
    var s = getSettings();
    var streaming = isStreaming();
    var configured = isConfigured();

    if (streaming) {
      return {
        configured: configured,
        mode: s.mode,
        streaming: true,
        tone: 'busy',
        label: s.mode === 'gemini-direct'
          ? 'Gemini Direct • Генерация...'
          : (s.mode === 'sdk-local' ? 'SDK Local • Генерация...' : 'SDK Server • Генерация...'),
        detail: 'Выполняется запрос к модели',
        sdkInfo: connectionMeta.sdkInfo
      };
    }

    if (s.mode === 'gemini-direct') {
      if (!configured) {
        return {
          configured: false,
          mode: 'gemini-direct',
          streaming: false,
          tone: 'offline',
          label: 'Демо (нет API ключа)',
          detail: 'Укажите Gemini API ключ или выберите Antigravity SDK',
          sdkInfo: null
        };
      }
      return {
        configured: true,
        mode: 'gemini-direct',
        streaming: false,
        tone: connectionMeta.lastMode === 'gemini-direct' && connectionMeta.lastOk === false ? 'warn' : 'ok',
        label: 'Gemini Direct',
        detail: connectionMeta.lastDetail || 'Прямое подключение из браузера (v1beta)',
        sdkInfo: null
      };
    }

    var modeLabel = s.mode === 'sdk-local' ? 'SDK Local' : 'SDK Server';
    var tone = 'ok';
    if (connectionMeta.lastMode === s.mode && connectionMeta.lastOk === false) {
      tone = 'warn';
    } else if (connectionMeta.lastMode !== s.mode || connectionMeta.lastOk === null) {
      tone = 'warn';
    }

    return {
      configured: configured,
      mode: s.mode,
      streaming: false,
      tone: tone,
      label: modeLabel,
      detail: connectionMeta.lastDetail || getActiveBackendBaseUrl(s),
      sdkInfo: connectionMeta.sdkInfo
    };
  }

  async function testConnection(overrideSettings) {
    var cfg = normalizeSettings(Object.assign({}, getSettings(), overrideSettings || {}));
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timeoutId = setTimeout(function () {
      if (controller) controller.abort();
    }, cfg.mode === 'gemini-direct' ? 10000 : 6000);

    try {
      if (cfg.mode === 'gemini-direct') {
        if (!cfg.apiKey) {
          return {
            ok: false,
            mode: 'gemini-direct',
            message: 'Не указан Gemini API ключ',
            detail: 'Получите бесплатный ключ в Google AI Studio и вставьте его в поле выше.'
          };
        }
        var url = GEMINI_API_BASE + '/models?pageSize=5';
        var res = await fetch(url, {
          method: 'GET',
          headers: { 'x-goog-api-key': cfg.apiKey },
          signal: controller ? controller.signal : undefined
        });
        var body = await res.json().catch(function () { return {}; });
        if (!res.ok) {
          var errMsg = (body && body.error && body.error.message) || ('HTTP ' + res.status);
          connectionMeta.lastOk = false;
          connectionMeta.lastMode = 'gemini-direct';
          connectionMeta.lastDetail = errMsg;
          emitStatusChange();
          return {
            ok: false,
            mode: 'gemini-direct',
            message: 'Ошибка Gemini API (' + res.status + ')',
            detail: errMsg
          };
        }
        var modelsCount = Array.isArray(body.models) ? body.models.length : 0;
        connectionMeta.lastOk = true;
        connectionMeta.lastMode = 'gemini-direct';
        connectionMeta.lastCheckedAt = Date.now();
        connectionMeta.lastDetail = 'Ключ подтверждён • Gemini v1beta';
        emitStatusChange();
        return {
          ok: true,
          mode: 'gemini-direct',
          message: 'Подключено к Gemini Direct API',
          detail: 'Ключ действителен (получено моделей: ' + modelsCount + '+, активная модель: ' + resolveGeminiModel('gemini-4-neon', cfg) + ').'
        };
      }

      // sdk-local or sdk-server
      var baseUrl = getActiveBackendBaseUrl(cfg);
      var healthUrl = buildBackendEndpoint(baseUrl, '/health');
      var headers = { 'Accept': 'application/json' };
      if (cfg.apiKey) headers['X-Gemini-Api-Key'] = cfg.apiKey;

      var hRes = await fetch(healthUrl, {
        method: 'GET',
        headers: headers,
        signal: controller ? controller.signal : undefined
      });
      var hData = await hRes.json().catch(function () { return null; });
      if (!hRes.ok || !hData) {
        var failDetail = 'HTTP ' + hRes.status + ' (' + healthUrl + ')';
        connectionMeta.lastOk = false;
        connectionMeta.lastMode = cfg.mode;
        connectionMeta.lastDetail = failDetail;
        emitStatusChange();
        return {
          ok: false,
          mode: cfg.mode,
          message: 'Бэкенд не отвечает',
          detail: failDetail
        };
      }

      connectionMeta.lastOk = Boolean(hData.ok !== false);
      connectionMeta.lastMode = cfg.mode;
      connectionMeta.lastCheckedAt = Date.now();
      connectionMeta.sdkInfo = hData;
      connectionMeta.lastDetail = (hData.sdk || 'SDK') + ' • ' + (hData.mode || cfg.mode) +
        (hData.has_server_key ? ' • серверный ключ' : (cfg.apiKey ? ' • ключ из браузера' : ' • без ключа'));
      emitStatusChange();

      return {
        ok: true,
        mode: cfg.mode,
        message: 'Подключено к Antigravity Backend (' + (hData.sdk || 'SDK') + ')',
        detail: 'Версия: ' + (hData.version || '0.43.0') +
          ' · Режим: ' + (hData.mode || 'local') +
          (hData.has_server_key ? ' · Серверный GEMINI_API_KEY активен' : (cfg.apiKey ? ' · Используется ключ клиента' : ' · Внимание: не задан GEMINI_API_KEY'))
      };
    } catch (err) {
      var msg = err && err.name === 'AbortError'
        ? 'Превышено время ожидания ответа'
        : (err && err.message ? err.message : String(err));
      connectionMeta.lastOk = false;
      connectionMeta.lastMode = cfg.mode;
      connectionMeta.lastDetail = msg;
      emitStatusChange();
      return {
        ok: false,
        mode: cfg.mode,
        message: cfg.mode === 'gemini-direct' ? 'Не удалось подключиться к Gemini API' : 'Локальный/серверный бэкенд недоступен',
        detail: msg
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // --------------------------------------------------------------------------
  // Multi-Session History Persistence (Quota-Safe)
  // --------------------------------------------------------------------------

  function getDefaultServerId() {
    try {
      if (window.LaconioAICrmTools && typeof window.LaconioAICrmTools.buildCrmContextSnapshot === 'function') {
        var snap = window.LaconioAICrmTools.buildCrmContextSnapshot();
        if (snap && snap.server && snap.server.id) return snap.server.id;
      }
    } catch (_) {}
    return 'srv-laconio-rpg';
  }

  function loadSessionsStore() {
    if (sessionsStoreCache) return sessionsStoreCache;
    try {
      var raw = lsGet(SESSIONS_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.sessionsByServer) {
          sessionsStoreCache = {
            version: 1,
            activeByServer: parsed.activeByServer || {},
            sessionsByServer: parsed.sessionsByServer || {}
          };
          return sessionsStoreCache;
        }
      }
    } catch (_) {}

    sessionsStoreCache = {
      version: 1,
      activeByServer: {},
      sessionsByServer: {}
    };
    return sessionsStoreCache;
  }

  function sanitizeStoreForPersistence(storeObj, stripBlobs, maxSessionsPerServer, maxMessagesPerSession) {
    var out = {
      version: 1,
      activeByServer: Object.assign({}, storeObj.activeByServer || {}),
      sessionsByServer: {}
    };
    var srvIds = Object.keys(storeObj.sessionsByServer || {});
    for (var i = 0; i < srvIds.length; i++) {
      var sid = srvIds[i];
      var list = Array.isArray(storeObj.sessionsByServer[sid]) ? storeObj.sessionsByServer[sid] : [];
      var slicedSessions = maxSessionsPerServer ? list.slice(0, maxSessionsPerServer) : list;
      out.sessionsByServer[sid] = slicedSessions.map(function (sess) {
        var msgs = Array.isArray(sess.messages) ? sess.messages : [];
        if (maxMessagesPerSession && msgs.length > maxMessagesPerSession) {
          msgs = msgs.slice(-maxMessagesPerSession);
        }
        return {
          id: sess.id,
          serverId: sess.serverId,
          title: sess.title,
          createdAt: sess.createdAt,
          updatedAt: sess.updatedAt,
          messages: msgs.map(function (m) {
            var copy = Object.assign({}, m);
            // Strip volatile blob: preview URLs that won't survive reload
            if (Array.isArray(copy.attachments)) {
              copy.attachments = copy.attachments.map(function (att) {
                var a = Object.assign({}, att);
                if (a.previewUrl && String(a.previewUrl).indexOf('blob:') === 0) {
                  delete a.previewUrl;
                }
                if (stripBlobs && a.data_base64 && a.data_base64.length > 4096) {
                  a.data_base64 = '';
                  a.stripped = true;
                } else if (!stripBlobs && a.data_base64 && a.data_base64.length > 180000) {
                  a.data_base64 = '';
                  a.stripped = true;
                }
                return a;
              });
            }
            if (Array.isArray(copy.images)) {
              copy.images = copy.images.map(function (img) {
                var im = Object.assign({}, img);
                if (stripBlobs && im.data_url && im.data_url.length > 4096) {
                  im.data_url = '';
                  im.stripped = true;
                }
                return im;
              });
            }
            return copy;
          })
        };
      });
    }
    return out;
  }

  function persistSessionsStore() {
    var store = loadSessionsStore();
    // Pass 1: standard save (strips only ephemeral blob: URLs & >180KB attachment blobs)
    try {
      var clean1 = sanitizeStoreForPersistence(store, false, 30, 80);
      lsSet(SESSIONS_STORAGE_KEY, JSON.stringify(clean1));
      return true;
    } catch (_) {}

    // Pass 2: Quota fallback — strip all large base64 blobs & generated image data URLs while keeping text/metadata
    try {
      var clean2 = sanitizeStoreForPersistence(store, true, 25, 60);
      lsSet(SESSIONS_STORAGE_KEY, JSON.stringify(clean2));
      return true;
    } catch (_) {}

    // Pass 3: Aggressive trim if localStorage is nearly full
    try {
      var clean3 = sanitizeStoreForPersistence(store, true, 10, 30);
      lsSet(SESSIONS_STORAGE_KEY, JSON.stringify(clean3));
      return true;
    } catch (_) {
      return false;
    }
  }

  function ensureServerSessions(serverId) {
    var sid = String(serverId || getDefaultServerId());
    var store = loadSessionsStore();
    if (!Array.isArray(store.sessionsByServer[sid]) || store.sessionsByServer[sid].length === 0) {
      var now = new Date().toISOString();
      var initial = {
        id: uid('aisess'),
        serverId: sid,
        title: 'Новый чат',
        createdAt: now,
        updatedAt: now,
        messages: []
      };
      store.sessionsByServer[sid] = [initial];
      store.activeByServer[sid] = initial.id;
      persistSessionsStore();
    }
    var list = store.sessionsByServer[sid];
    var activeId = store.activeByServer[sid];
    if (!activeId || !list.some(function (s) { return s.id === activeId; })) {
      store.activeByServer[sid] = list[0].id;
    }
    return { store: store, sid: sid, list: list };
  }

  function listSessions(serverId) {
    var ctx = ensureServerSessions(serverId);
    return ctx.list.slice().sort(function (a, b) {
      return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
    });
  }

  function getActiveSession(serverId) {
    var ctx = ensureServerSessions(serverId);
    var activeId = ctx.store.activeByServer[ctx.sid];
    var found = ctx.list.find(function (s) { return s.id === activeId; });
    return found || ctx.list[0];
  }

  function createSession(serverId, title) {
    var ctx = ensureServerSessions(serverId);
    var now = new Date().toISOString();
    var sess = {
      id: uid('aisess'),
      serverId: ctx.sid,
      title: String(title || '').trim() || 'Новый чат',
      createdAt: now,
      updatedAt: now,
      messages: []
    };
    ctx.list.unshift(sess);
    ctx.store.activeByServer[ctx.sid] = sess.id;
    persistSessionsStore();
    return sess;
  }

  function switchSession(serverId, sessionId) {
    var ctx = ensureServerSessions(serverId);
    var found = ctx.list.find(function (s) { return s.id === sessionId; });
    if (!found) return getActiveSession(ctx.sid);
    ctx.store.activeByServer[ctx.sid] = found.id;
    persistSessionsStore();
    return found;
  }

  function deleteSession(serverId, sessionId) {
    var ctx = ensureServerSessions(serverId);
    var idx = ctx.list.findIndex(function (s) { return s.id === sessionId; });
    if (idx !== -1) {
      ctx.list.splice(idx, 1);
    }
    if (ctx.list.length === 0) {
      var now = new Date().toISOString();
      var fresh = {
        id: uid('aisess'),
        serverId: ctx.sid,
        title: 'Новый чат',
        createdAt: now,
        updatedAt: now,
        messages: []
      };
      ctx.list.push(fresh);
      ctx.store.activeByServer[ctx.sid] = fresh.id;
    } else if (ctx.store.activeByServer[ctx.sid] === sessionId) {
      ctx.store.activeByServer[ctx.sid] = ctx.list[0].id;
    }
    persistSessionsStore();
    return getActiveSession(ctx.sid);
  }

  function renameSession(serverId, sessionId, title) {
    var ctx = ensureServerSessions(serverId);
    var found = ctx.list.find(function (s) { return s.id === sessionId; });
    if (!found) return null;
    var clean = String(title || '').trim();
    if (clean) {
      found.title = clean.slice(0, 80);
      found.updatedAt = new Date().toISOString();
      persistSessionsStore();
    }
    return found;
  }

  function exportSessionMarkdown(serverId, sessionId) {
    var ctx = ensureServerSessions(serverId);
    var sess = sessionId
      ? ctx.list.find(function (s) { return s.id === sessionId; })
      : getActiveSession(ctx.sid);
    if (!sess) return '';

    var lines = [];
    lines.push('# ' + (sess.title || 'Чат Antigravity AI'));
    lines.push('');
    lines.push('- **Сервер:** `' + sess.serverId + '`');
    lines.push('- **Создан:** ' + (sess.createdAt || ''));
    lines.push('- **Сообщений:** ' + (sess.messages ? sess.messages.length : 0));
    lines.push('');
    lines.push('---');
    lines.push('');

    var msgs = Array.isArray(sess.messages) ? sess.messages : [];
    for (var i = 0; i < msgs.length; i++) {
      var m = msgs[i];
      if (!m) continue;
      if (m.role === 'user') {
        lines.push('### Пользователь (' + (m.time || '') + ')');
        lines.push('');
        if (m.text) lines.push(m.text);
        if (Array.isArray(m.attachments) && m.attachments.length) {
          lines.push('');
          lines.push('**Вложения:** ' + m.attachments.map(function (a) { return '`' + (a.name || a.kind) + '`'; }).join(', '));
        }
        lines.push('');
      } else {
        lines.push('### ' + (m.modelName || 'Antigravity AI') + ' (' + (m.time || '') + ')');
        lines.push('');
        if (m.thoughts) {
          lines.push('<details><summary>Размышления (Thinking)</summary>');
          lines.push('');
          lines.push(m.thoughts);
          lines.push('');
          lines.push('</details>');
          lines.push('');
        }
        if (Array.isArray(m.toolCalls) && m.toolCalls.length) {
          lines.push('**Вызовы инструментов:**');
          for (var t = 0; t < m.toolCalls.length; t++) {
            var tc = m.toolCalls[t];
            lines.push('- `' + tc.name + '` — ' + (tc.result || (tc.ok === false ? 'ошибка' : 'выполнено')));
          }
          lines.push('');
        }
        if (m.text) {
          lines.push(m.text);
          lines.push('');
        }
        if (Array.isArray(m.images) && m.images.length) {
          for (var im = 0; im < m.images.length; im++) {
            lines.push('_Изображение:_ ' + (m.images[im].alt || m.images[im].filename || 'generated.png'));
          }
          lines.push('');
        }
        if (Array.isArray(m.artifacts) && m.artifacts.length) {
          for (var ar = 0; ar < m.artifacts.length; ar++) {
            var art = m.artifacts[ar];
            lines.push('#### Артефакт: ' + (art.title || 'Документ'));
            lines.push('```' + (art.kind === 'code' ? '' : (art.kind || '')));
            lines.push(art.content || '');
            lines.push('```');
            lines.push('');
          }
        }
        if (m.error) {
          lines.push('> Ошибка: ' + m.error);
          lines.push('');
        }
      }
    }

    return lines.join('\n');
  }

  // --------------------------------------------------------------------------
  // SSE Stream Reader (Shared by Gemini Direct & SDK Backend)
  // --------------------------------------------------------------------------

  async function readSseStream(response, onSseEvent) {
    if (!response || !response.body || typeof response.body.getReader !== 'function') {
      throw new Error('Браузер не поддерживает чтение потока (ReadableStream).');
    }
    var reader = response.body.getReader();
    var decoder = new TextDecoder('utf-8');
    var buffer = '';

    function flushBlock(block) {
      if (!block) return;
      var lines = block.split(/\r?\n/);
      var eventName = 'message';
      var dataLines = [];
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i];
        if (!line || line.charAt(0) === ':') continue;
        if (line.indexOf('event:') === 0) {
          eventName = line.slice(6).trim();
        } else if (line.indexOf('data:') === 0) {
          var val = line.slice(5);
          if (val.charAt(0) === ' ') val = val.slice(1);
          dataLines.push(val);
        }
      }
      if (dataLines.length > 0) {
        var rawData = dataLines.join('\n');
        if (rawData === '[DONE]') return;
        onSseEvent(eventName, rawData);
      }
    }

    try {
      while (true) {
        var chunk = await reader.read();
        if (chunk.done) break;
        buffer += decoder.decode(chunk.value, { stream: true });
        var sepMatch;
        while ((sepMatch = buffer.match(/\r?\n\r?\n/)) !== null) {
          var block = buffer.slice(0, sepMatch.index);
          buffer = buffer.slice(sepMatch.index + sepMatch[0].length);
          flushBlock(block);
        }
      }
      buffer += decoder.decode();
      if (buffer.trim()) {
        flushBlock(buffer);
      }
    } finally {
      try { reader.releaseLock(); } catch (_) {}
    }
  }

  // --------------------------------------------------------------------------
  // Image Generation
  // --------------------------------------------------------------------------

  async function generateImage(prompt, opts) {
    var cleanPrompt = String(prompt || '').trim();
    if (!cleanPrompt) {
      throw new Error('Укажите описание изображения (prompt).');
    }
    var cfg = getSettings();
    var aspectRatio = (opts && opts.aspect_ratio) || '1:1';

    if (cfg.mode === 'sdk-local' || cfg.mode === 'sdk-server') {
      var endpoint = buildBackendEndpoint(getActiveBackendBaseUrl(cfg), '/image/generate');
      var headers = { 'Content-Type': 'application/json' };
      if (cfg.apiKey) headers['X-Gemini-Api-Key'] = cfg.apiKey;

      var res = await fetch(endpoint, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({ prompt: cleanPrompt, aspect_ratio: aspectRatio })
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok) {
        throw new Error((data && (data.detail || data.message || data.error)) || ('Ошибка генерации изображения (HTTP ' + res.status + ')'));
      }
      if (!data || !data.data_url) {
        throw new Error('Сервер не вернул изображение.');
      }
      var mime = data.mime_type || 'image/png';
      var ext = mime.indexOf('jpeg') !== -1 || mime.indexOf('jpg') !== -1 ? 'jpg' : mime.indexOf('webp') !== -1 ? 'webp' : 'png';
      return {
        data_url: data.data_url,
        alt: cleanPrompt,
        mime_type: mime,
        filename: data.filename || ('laconio-ai-' + Date.now() + '.' + ext)
      };
    }

    // Gemini Direct REST API image generation
    if (!cfg.apiKey) {
      throw new Error('Для генерации изображений в режиме Gemini Direct укажите Gemini API ключ в настройках AI.');
    }

    var imgModel = resolveImageModel(cfg);
    var url = GEMINI_API_BASE + '/models/' + encodeURIComponent(imgModel) + ':generateContent';

    var payload = {
      contents: [
        {
          role: 'user',
          parts: [{ text: cleanPrompt }]
        }
      ],
      generationConfig: {
        responseModalities: ['IMAGE', 'TEXT']
      }
    };

    var gRes = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': cfg.apiKey
      },
      body: JSON.stringify(payload)
    });

    var gData = await gRes.json().catch(function () { return {}; });
    if (!gRes.ok) {
      var gErr = (gData && gData.error && gData.error.message) || ('HTTP ' + gRes.status);
      throw new Error('Gemini Image API: ' + gErr);
    }

    var candidates = Array.isArray(gData.candidates) ? gData.candidates : [];
    for (var c = 0; c < candidates.length; c++) {
      var parts = (candidates[c] && candidates[c].content && candidates[c].content.parts) || [];
      for (var p = 0; p < parts.length; p++) {
        var inline = parts[p] && (parts[p].inlineData || parts[p].inline_data);
        if (inline && inline.data) {
          var mType = inline.mimeType || inline.mime_type || 'image/png';
          var extension = mType.indexOf('jpeg') !== -1 ? 'jpg' : mType.indexOf('webp') !== -1 ? 'webp' : 'png';
          return {
            data_url: 'data:' + mType + ';base64,' + inline.data,
            alt: cleanPrompt,
            mime_type: mType,
            filename: 'laconio-ai-' + Date.now() + '.' + extension
          };
        }
      }
    }

    throw new Error('Модель ' + imgModel + ' не вернула изображение. Попробуйте уточнить описание или проверьте модель в настройках.');
  }

  // --------------------------------------------------------------------------
  // Gemini Direct Streaming + Function Calling Loop
  // --------------------------------------------------------------------------

  function buildGeminiUserParts(text, attachments) {
    var parts = [];
    var atts = Array.isArray(attachments) ? attachments : [];

    for (var i = 0; i < atts.length; i++) {
      var att = atts[i];
      if (!att) continue;
      if (isTextLikeAttachment(att)) {
        var content = att.textContent || (att.data_base64 ? decodeBase64Utf8(att.data_base64) : '');
        if (content) {
          parts.push({
            text: '--- Прикреплённый файл: ' + (att.name || 'file.txt') + ' ---\n' + content.slice(0, 40000) + '\n--- Конец файла ---'
          });
        }
      } else if (att.data_base64) {
        parts.push({
          inlineData: {
            mimeType: att.mime_type || 'application/octet-stream',
            data: stripDataUrlPrefix(att.data_base64)
          }
        });
      }
    }

    if (text && String(text).trim()) {
      parts.push({ text: String(text) });
    } else if (parts.length > 0) {
      parts.push({ text: 'Проанализируй прикреплённые материалы и помоги по контексту Hub Laconio.' });
    }

    return parts;
  }

  function buildGeminiContentsFromSession(session, currentText, currentAttachments) {
    var contents = [];
    var msgs = Array.isArray(session.messages) ? session.messages : [];
    // Exclude the last 2 messages if they are the freshly appended user+assistant pair
    var hist = msgs.slice(0, Math.max(0, msgs.length - 2)).slice(-MAX_HISTORY_TURNS);

    for (var i = 0; i < hist.length; i++) {
      var m = hist[i];
      if (!m) continue;
      if (m.role === 'user') {
        var uText = String(m.text || '').trim();
        if (uText) {
          contents.push({ role: 'user', parts: [{ text: uText }] });
        }
      } else if (m.role === 'assistant') {
        var aText = String(m.text || '').trim();
        if (aText) {
          contents.push({ role: 'model', parts: [{ text: aText }] });
        }
      }
    }

    contents.push({
      role: 'user',
      parts: buildGeminiUserParts(currentText, currentAttachments)
    });

    return contents;
  }

  function buildSystemInstructionText(cfg, crmContext) {
    var basePrompt = cfg.systemPrompt || DEFAULT_SYSTEM_PROMPT;
    if (!crmContext) return basePrompt;
    var snapStr = '';
    try {
      snapStr = JSON.stringify(crmContext);
    } catch (_) {}
    if (!snapStr) return basePrompt;
    return basePrompt + '\n\n[Текущий снимок CRM Hub Laconio (JSON)]:\n' + snapStr;
  }

  async function runGeminiDirectTurn(opts) {
    var cfg = opts.cfg;
    var session = opts.session;
    var assistantMsg = opts.assistantMsg;
    var onEvent = opts.onEvent;
    var controller = opts.controller;
    var crmContext = opts.crmContext;
    var features = opts.features || {};

    if (!cfg.apiKey) {
      throw new Error('Не указан Gemini API ключ. Откройте настройки AI и вставьте ключ из Google AI Studio.');
    }

    var resolvedModel = resolveGeminiModel(opts.modelId, cfg);
    var endpoint = GEMINI_API_BASE + '/models/' + encodeURIComponent(resolvedModel) + ':streamGenerateContent?alt=sse';

    var useCrmTools = Boolean(
      cfg.enableCrmTools &&
      features.mcp !== false &&
      window.LaconioAICrmTools &&
      typeof window.LaconioAICrmTools.getGeminiToolDeclarations === 'function'
    );
    var useWebSearch = Boolean(cfg.enableWebSearch || features.web === true);

    var contents = buildGeminiContentsFromSession(session, opts.text, opts.attachments);
    var systemText = buildSystemInstructionText(cfg, crmContext);
    var thinkingCfg = mapEffortToThinkingConfig(opts.effort, cfg.enableThinking);

    var totalUsage = { input_tokens: 0, output_tokens: 0 };
    var allowCombinedSearchWithTools = useWebSearch && useCrmTools;

    function buildToolsArray(includeSearchWithTools) {
      var tools = [];
      if (useCrmTools) {
        var decls = window.LaconioAICrmTools.getGeminiToolDeclarations();
        if (Array.isArray(decls) && decls.length) {
          tools.push({ functionDeclarations: decls });
        }
      }
      if (useWebSearch && (!useCrmTools || includeSearchWithTools)) {
        tools.push({ google_search: {} });
      }
      return tools;
    }

    for (var round = 0; round < MAX_TOOL_ROUNDS; round++) {
      if (controller.signal.aborted) {
        throw createAbortError();
      }

      var toolsPayload = buildToolsArray(allowCombinedSearchWithTools);
      var reqBody = {
        systemInstruction: { parts: [{ text: systemText }] },
        contents: contents
      };
      if (toolsPayload.length > 0) {
        reqBody.tools = toolsPayload;
      }
      if (thinkingCfg) {
        reqBody.generationConfig = { thinkingConfig: thinkingCfg };
      }

      var res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': cfg.apiKey
        },
        body: JSON.stringify(reqBody),
        signal: controller.signal
      });

      // Fallback cleanly if Gemini v1beta rejects mixing google_search + functionDeclarations
      if (!res.ok && res.status === 400 && allowCombinedSearchWithTools) {
        var errTextPreview = await res.text().catch(function () { return ''; });
        if (/tool|search|function|unsupported|multi/i.test(errTextPreview)) {
          allowCombinedSearchWithTools = false;
          reqBody.tools = buildToolsArray(false);
          res = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': cfg.apiKey
            },
            body: JSON.stringify(reqBody),
            signal: controller.signal
          });
        } else {
          var parsedErr = null;
          try { parsedErr = JSON.parse(errTextPreview); } catch (_) {}
          throw new Error((parsedErr && parsedErr.error && parsedErr.error.message) || errTextPreview || 'Gemini API HTTP 400');
        }
      }

      // Fallback cleanly if thinkingConfig is unsupported by a custom modelOverride
      if (!res.ok && res.status === 400 && reqBody.generationConfig && reqBody.generationConfig.thinkingConfig) {
        var errThinkText = await res.text().catch(function () { return ''; });
        if (/thinking/i.test(errThinkText)) {
          delete reqBody.generationConfig.thinkingConfig;
          if (Object.keys(reqBody.generationConfig).length === 0) delete reqBody.generationConfig;
          thinkingCfg = null;
          res = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': cfg.apiKey
            },
            body: JSON.stringify(reqBody),
            signal: controller.signal
          });
        } else {
          var parsedThinkErr = null;
          try { parsedThinkErr = JSON.parse(errThinkText); } catch (_) {}
          throw new Error((parsedThinkErr && parsedThinkErr.error && parsedThinkErr.error.message) || errThinkText || 'Gemini API HTTP 400');
        }
      }

      if (!res.ok) {
        var errJson = await res.json().catch(function () { return {}; });
        var errMessage = (errJson && errJson.error && errJson.error.message) || ('Gemini API ошибка (HTTP ' + res.status + ')');
        throw new Error(errMessage);
      }

      var roundModelParts = [];
      var pendingFunctionCalls = [];

      await readSseStream(res, function (_evName, rawData) {
        var payload = null;
        try {
          payload = JSON.parse(rawData);
        } catch (_) {
          return;
        }
        if (payload.usageMetadata) {
          totalUsage.input_tokens = Math.max(totalUsage.input_tokens, Number(payload.usageMetadata.promptTokenCount || 0));
          totalUsage.output_tokens = Math.max(totalUsage.output_tokens, Number(payload.usageMetadata.candidatesTokenCount || 0));
        }

        var cand = Array.isArray(payload.candidates) ? payload.candidates[0] : null;
        var parts = (cand && cand.content && Array.isArray(cand.content.parts)) ? cand.content.parts : [];

        for (var p = 0; p < parts.length; p++) {
          var part = parts[p];
          if (!part) continue;

          if (part.thought === true && typeof part.text === 'string' && part.text.length > 0) {
            assistantMsg.thoughts += part.text;
            dispatchEventCallback(onEvent, 'thought', { delta: part.text });
          } else if (typeof part.text === 'string' && part.text.length > 0) {
            assistantMsg.text += part.text;
            roundModelParts.push({ text: part.text });
            dispatchEventCallback(onEvent, 'text', { delta: part.text });
          }

          if (part.functionCall && part.functionCall.name) {
            var fcPart = { functionCall: part.functionCall };
            if (part.thoughtSignature) fcPart.thoughtSignature = part.thoughtSignature;
            roundModelParts.push(fcPart);
            pendingFunctionCalls.push(part.functionCall);
          }

          var inline = part.inlineData || part.inline_data;
          if (inline && inline.data) {
            var mType = inline.mimeType || inline.mime_type || 'image/png';
            if (mType.indexOf('image/') === 0) {
              var imgObj = {
                data_url: 'data:' + mType + ';base64,' + inline.data,
                alt: 'Изображение от Gemini',
                mime_type: mType,
                filename: 'laconio-ai-' + Date.now() + '.png'
              };
              assistantMsg.images.push(imgObj);
              dispatchEventCallback(onEvent, 'image', imgObj);
            }
          }
        }
      });

      // If no tool calls were requested, we're finished!
      if (pendingFunctionCalls.length === 0) {
        break;
      }

      // Append model turn containing functionCall parts
      contents.push({ role: 'model', parts: roundModelParts });

      // Execute each functionCall and build functionResponse parts
      var responseParts = [];
      for (var fcIdx = 0; fcIdx < pendingFunctionCalls.length; fcIdx++) {
        var fc = pendingFunctionCalls[fcIdx];
        var callId = uid('tc');
        var callName = fc.name;
        var callArgs = fc.args && typeof fc.args === 'object' ? fc.args : {};

        var toolRecord = {
          id: callId,
          name: callName,
          args: callArgs,
          status: 'running',
          ok: null,
          result: '',
          actions: []
        };
        assistantMsg.toolCalls.push(toolRecord);
        dispatchEventCallback(onEvent, 'tool_call', { id: callId, name: callName, args: callArgs });

        var execResult;
        if (callName === 'generate_image') {
          try {
            var genImg = await generateImage(callArgs.prompt || opts.text, { aspect_ratio: callArgs.aspect_ratio });
            assistantMsg.images.push(genImg);
            dispatchEventCallback(onEvent, 'image', genImg);
            execResult = {
              ok: true,
              summary: 'Изображение успешно сгенерировано (' + genImg.filename + ').',
              data: { filename: genImg.filename, mime_type: genImg.mime_type, prompt: callArgs.prompt },
              actions: []
            };
          } catch (imgErr) {
            execResult = {
              ok: false,
              summary: 'Не удалось сгенерировать изображение: ' + (imgErr && imgErr.message ? imgErr.message : String(imgErr)),
              data: null,
              actions: []
            };
          }
        } else if (window.LaconioAICrmTools && typeof window.LaconioAICrmTools.executeTool === 'function') {
          execResult = window.LaconioAICrmTools.executeTool(callName, callArgs);
          dispatchEventCallback(onEvent, 'crm_action', {
            id: callId,
            tool: callName,
            args: callArgs,
            result: execResult
          });
        } else {
          execResult = { ok: false, summary: 'Модуль CRM-инструментов не загружен.', data: null, actions: [] };
        }

        toolRecord.status = execResult.ok ? 'done' : 'error';
        toolRecord.ok = Boolean(execResult.ok);
        toolRecord.result = execResult.summary || '';
        toolRecord.actions = Array.isArray(execResult.actions) ? execResult.actions : [];

        if (Array.isArray(execResult.actions) && execResult.actions.length) {
          for (var aIdx = 0; aIdx < execResult.actions.length; aIdx++) {
            var act = execResult.actions[aIdx];
            if (!assistantMsg.actions.some(function (x) { return x.action === act.action && x.value === act.value; })) {
              assistantMsg.actions.push(act);
            }
          }
        }

        dispatchEventCallback(onEvent, 'tool_result', {
          id: callId,
          name: callName,
          ok: Boolean(execResult.ok),
          result: execResult.summary || '',
          data: execResult.data || null,
          actions: toolRecord.actions
        });

        responseParts.push({
          functionResponse: {
            name: callName,
            response: {
              ok: Boolean(execResult.ok),
              summary: execResult.summary || '',
              data: execResult.data != null ? execResult.data : {}
            }
          }
        });
      }

      contents.push({ role: 'user', parts: responseParts });
    }

    connectionMeta.lastOk = true;
    connectionMeta.lastMode = 'gemini-direct';
    connectionMeta.lastCheckedAt = Date.now();

    return { usage: totalUsage, model: resolvedModel };
  }

  // --------------------------------------------------------------------------
  // SDK Backend Streaming (sdk-local / sdk-server)
  // --------------------------------------------------------------------------

  async function runSdkBackendTurn(opts) {
    var cfg = opts.cfg;
    var session = opts.session;
    var assistantMsg = opts.assistantMsg;
    var onEvent = opts.onEvent;
    var controller = opts.controller;
    var crmContext = opts.crmContext;
    var features = opts.features || {};

    var baseUrl = getActiveBackendBaseUrl(cfg);
    var endpoint = buildBackendEndpoint(baseUrl, '/chat/stream');
    var resolvedModel = resolveGeminiModel(opts.modelId, cfg);

    var serializedAttachments = (Array.isArray(opts.attachments) ? opts.attachments : []).map(function (a) {
      return {
        name: a.name || 'file',
        mime_type: a.mime_type || 'application/octet-stream',
        data_base64: stripDataUrlPrefix(a.data_base64 || ''),
        kind: a.kind || 'document'
      };
    });

    var reqPayload = {
      session_id: session.id,
      message: String(opts.text || ''),
      attachments: serializedAttachments,
      model: cfg.modelOverride ? cfg.modelOverride : resolvedModel,
      effort: opts.effort || 'Medium',
      features: {
        kb: features.kb !== undefined ? Boolean(features.kb) : true,
        mcp: features.mcp !== undefined ? Boolean(features.mcp) : Boolean(cfg.enableCrmTools),
        web: features.web !== undefined ? Boolean(features.web) : Boolean(cfg.enableWebSearch),
        swarm: Boolean(features.swarm),
        image_gen: features.image_gen !== undefined ? Boolean(features.image_gen) : true,
        local_tools: features.local_tools !== undefined ? Boolean(features.local_tools) : Boolean(cfg.enableCrmTools)
      },
      crm_context: (function () {
        var ctxOut = Object.assign({}, crmContext || {});
        if (window.LaconioAICrmTools && typeof window.LaconioAICrmTools.buildBackendSsotPayload === 'function') {
          var ssotData = window.LaconioAICrmTools.buildBackendSsotPayload();
          if (ssotData) ctxOut.ssot_data = ssotData;
        }
        return ctxOut;
      })(),
      system_prompt: cfg.systemPrompt || DEFAULT_SYSTEM_PROMPT
    };

    var headers = {
      'Content-Type': 'application/json',
      'Accept': 'text/event-stream'
    };
    if (cfg.apiKey) {
      headers['X-Gemini-Api-Key'] = cfg.apiKey;
    }

    var res = await fetch(endpoint, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(reqPayload),
      signal: controller.signal
    });

    if (!res.ok) {
      var errText = await res.text().catch(function () { return ''; });
      var parsedErr = null;
      try { parsedErr = JSON.parse(errText); } catch (_) {}
      var errMsg = (parsedErr && (parsedErr.detail || parsedErr.message || parsedErr.error)) ||
        errText || ('Backend HTTP ' + res.status);
      throw new Error(errMsg);
    }

    var donePayload = { usage: { input_tokens: 0, output_tokens: 0 }, model: resolvedModel };
    var streamError = null;

    await readSseStream(res, function (evName, rawData) {
      var data = null;
      try {
        data = JSON.parse(rawData);
      } catch (_) {
        data = { delta: rawData };
      }

      var type = (evName && evName !== 'message') ? evName : (data && data.type ? data.type : 'text');

      if (type === 'thought') {
        var tDelta = data.delta || data.text || '';
        if (tDelta) {
          assistantMsg.thoughts += tDelta;
          dispatchEventCallback(onEvent, 'thought', { delta: tDelta });
        }
      } else if (type === 'text') {
        var delta = data.delta || data.text || '';
        if (delta) {
          assistantMsg.text += delta;
          dispatchEventCallback(onEvent, 'text', { delta: delta });
        }
      } else if (type === 'tool_call') {
        var tcId = data.id || uid('tc');
        var rec = {
          id: tcId,
          name: data.name || 'tool',
          args: data.args || {},
          status: 'running',
          ok: null,
          result: '',
          actions: []
        };
        assistantMsg.toolCalls.push(rec);
        dispatchEventCallback(onEvent, 'tool_call', { id: tcId, name: rec.name, args: rec.args });
      } else if (type === 'tool_result') {
        var existing = assistantMsg.toolCalls.find(function (t) { return t.id === data.id; }) ||
          assistantMsg.toolCalls[assistantMsg.toolCalls.length - 1];
        if (existing) {
          existing.status = data.ok === false ? 'error' : 'done';
          existing.ok = data.ok !== false;
          existing.result = typeof data.result === 'string' ? data.result : JSON.stringify(data.result || '');
        }
        dispatchEventCallback(onEvent, 'tool_result', data);
      } else if (type === 'crm_action') {
        var toolName = data.tool || data.name || '';
        var toolArgs = data.args || {};
        var execRes = (window.LaconioAICrmTools && typeof window.LaconioAICrmTools.executeTool === 'function')
          ? window.LaconioAICrmTools.executeTool(toolName, toolArgs)
          : { ok: false, summary: 'CRM Tools не подключены', data: null, actions: [] };

        var matchedTc = data.id ? assistantMsg.toolCalls.find(function (t) { return t.id === data.id; }) : null;
        if (!matchedTc) {
          matchedTc = {
            id: data.id || uid('crm'),
            name: toolName,
            args: toolArgs,
            status: execRes.ok ? 'done' : 'error',
            ok: Boolean(execRes.ok),
            result: execRes.summary || '',
            actions: execRes.actions || []
          };
          assistantMsg.toolCalls.push(matchedTc);
        } else {
          matchedTc.status = execRes.ok ? 'done' : 'error';
          matchedTc.ok = Boolean(execRes.ok);
          matchedTc.result = execRes.summary || '';
          matchedTc.actions = execRes.actions || [];
        }

        if (Array.isArray(execRes.actions)) {
          for (var i = 0; i < execRes.actions.length; i++) {
            var act = execRes.actions[i];
            if (!assistantMsg.actions.some(function (x) { return x.action === act.action && x.value === act.value; })) {
              assistantMsg.actions.push(act);
            }
          }
        }
        dispatchEventCallback(onEvent, 'crm_action', Object.assign({}, data, { result: execRes }));
      } else if (type === 'image') {
        var img = {
          data_url: data.data_url || '',
          alt: data.alt || 'Сгенерированное изображение',
          mime_type: data.mime_type || 'image/png',
          filename: data.filename || ('laconio-ai-' + Date.now() + '.png')
        };
        if (img.data_url) {
          assistantMsg.images.push(img);
          dispatchEventCallback(onEvent, 'image', img);
        }
      } else if (type === 'artifact') {
        var art = {
          title: data.title || 'Артефакт',
          kind: data.kind || 'markdown',
          content: data.content || ''
        };
        assistantMsg.artifacts.push(art);
        dispatchEventCallback(onEvent, 'artifact', art);
      } else if (type === 'done') {
        donePayload = {
          usage: data.usage || donePayload.usage,
          model: data.model || resolvedModel
        };
      } else if (type === 'error') {
        streamError = data.message || 'Ошибка потоковой генерации';
      }
    });

    if (streamError) {
      throw new Error(streamError);
    }

    connectionMeta.lastOk = true;
    connectionMeta.lastMode = cfg.mode;
    connectionMeta.lastCheckedAt = Date.now();

    return donePayload;
  }

  // --------------------------------------------------------------------------
  // Primary sendMessage Entrypoint + Cancellation
  // --------------------------------------------------------------------------

  async function sendMessage(params) {
    var p = params && typeof params === 'object' ? params : {};
    var text = String(p.text || '').trim();
    var attachments = Array.isArray(p.attachments) ? p.attachments : [];
    var onEvent = p.onEvent;

    if (!text && attachments.length === 0) {
      return { ok: false, error: 'Пустое сообщение.' };
    }

    if (activeTurn) {
      return { ok: false, error: 'Дождитесь завершения текущего ответа или нажмите «Стоп».' };
    }

    var cfg = getSettings();
    var serverId = p.serverId || getDefaultServerId();
    var session = getActiveSession(serverId);
    var nowIso = new Date().toISOString();
    var nowTime = formatTimeShort();

    // Auto-title fresh session from first user prompt
    if ((session.messages || []).length === 0 && (!session.title || session.title === 'Новый чат') && text) {
      var autoTitle = text.replace(/\s+/g, ' ').trim();
      session.title = autoTitle.length > 42 ? autoTitle.slice(0, 41) + '…' : autoTitle;
    }

    var userMsg = {
      id: uid('msg-u'),
      role: 'user',
      text: text,
      attachments: attachments.map(function (a) {
        return {
          name: a.name || 'file',
          mime_type: a.mime_type || 'application/octet-stream',
          kind: a.kind || 'document',
          size: a.size || 0,
          durationSec: a.durationSec || 0,
          data_base64: a.data_base64 || '',
          previewUrl: a.previewUrl || ''
        };
      }),
      time: nowTime,
      createdAt: nowIso
    };

    var rawModelId = (p.modelId && typeof p.modelId === 'object') ? p.modelId.id : p.modelId;
    var rawModelName = p.modelName || ((p.modelId && typeof p.modelId === 'object') ? p.modelId.name : '');
    var resolvedModel = resolveGeminiModel(rawModelId, cfg);
    var assistantMsg = {
      id: uid('msg-a'),
      role: 'assistant',
      text: '',
      thoughts: '',
      toolCalls: [],
      actions: [],
      images: [],
      artifacts: [],
      modelId: rawModelId || resolvedModel,
      modelName: rawModelName || resolvedModel,
      effort: p.effort || 'Medium',
      usage: null,
      error: null,
      streaming: true,
      time: nowTime,
      createdAt: nowIso
    };

    session.messages.push(userMsg);
    session.messages.push(assistantMsg);
    session.updatedAt = nowIso;
    persistSessionsStore();

    var controller = typeof AbortController !== 'undefined' ? new AbortController() : { signal: { aborted: false }, abort: function () { this.signal.aborted = true; } };
    activeTurn = {
      controller: controller,
      mode: cfg.mode,
      sessionId: session.id,
      backendBaseUrl: getActiveBackendBaseUrl(cfg),
      cancelled: false
    };
    emitStatusChange();

    try {
      // Direct /image slash command shortcut
      var imgMatch = text.match(/^\/image(?:\s+([\s\S]+))?$/i);
      if (imgMatch) {
        var imgPrompt = String(imgMatch[1] || '').trim();
        if (!imgPrompt) {
          throw new Error('Укажите описание после команды `/image`, например: `/image Средневековый завод стимпанк для баннера сервера`');
        }
        var tcId = uid('tc-img');
        assistantMsg.toolCalls.push({
          id: tcId,
          name: 'generate_image',
          args: { prompt: imgPrompt },
          status: 'running',
          ok: null,
          result: '',
          actions: []
        });
        dispatchEventCallback(onEvent, 'tool_call', { id: tcId, name: 'generate_image', args: { prompt: imgPrompt } });

        var generated = await generateImage(imgPrompt);
        assistantMsg.images.push(generated);
        assistantMsg.toolCalls[0].status = 'done';
        assistantMsg.toolCalls[0].ok = true;
        assistantMsg.toolCalls[0].result = 'Изображение сгенерировано (' + generated.filename + ')';
        dispatchEventCallback(onEvent, 'tool_result', {
          id: tcId,
          name: 'generate_image',
          ok: true,
          result: assistantMsg.toolCalls[0].result
        });
        dispatchEventCallback(onEvent, 'image', generated);

        var caption = 'Готово! Изображение сгенерировано по запросу: **' + imgPrompt + '**';
        assistantMsg.text = caption;
        dispatchEventCallback(onEvent, 'text', { delta: caption });

        assistantMsg.streaming = false;
        assistantMsg.modelName = resolveImageModel(cfg);
        session.updatedAt = new Date().toISOString();
        persistSessionsStore();

        var doneImgPayload = { usage: { input_tokens: 0, output_tokens: 0 }, model: resolveImageModel(cfg) };
        dispatchEventCallback(onEvent, 'done', doneImgPayload);
        return { ok: true, session: session, message: assistantMsg };
      }

      var crmContext = (window.LaconioAICrmTools && typeof window.LaconioAICrmTools.buildCrmContextSnapshot === 'function')
        ? window.LaconioAICrmTools.buildCrmContextSnapshot()
        : {};

      var doneInfo;
      if (cfg.mode === 'gemini-direct') {
        doneInfo = await runGeminiDirectTurn({
          cfg: cfg,
          session: session,
          assistantMsg: assistantMsg,
          text: text,
          attachments: attachments,
          modelId: rawModelId,
          effort: p.effort,
          features: p.features,
          crmContext: crmContext,
          onEvent: onEvent,
          controller: controller
        });
      } else {
        doneInfo = await runSdkBackendTurn({
          cfg: cfg,
          session: session,
          assistantMsg: assistantMsg,
          text: text,
          attachments: attachments,
          modelId: rawModelId,
          effort: p.effort,
          features: p.features,
          crmContext: crmContext,
          onEvent: onEvent,
          controller: controller
        });
      }

      assistantMsg.streaming = false;
      assistantMsg.usage = doneInfo && doneInfo.usage ? doneInfo.usage : null;
      if (doneInfo && doneInfo.model) {
        assistantMsg.resolvedModel = doneInfo.model;
      }
      session.updatedAt = new Date().toISOString();
      persistSessionsStore();

      dispatchEventCallback(onEvent, 'done', doneInfo || { usage: { input_tokens: 0, output_tokens: 0 }, model: resolvedModel });

      if (cfg.autoTts && assistantMsg.text) {
        speakText(assistantMsg.text, { lang: cfg.voiceLang });
      }

      return { ok: true, session: session, message: assistantMsg };
    } catch (err) {
      var isAbort = (err && err.name === 'AbortError') || (activeTurn && activeTurn.cancelled);
      assistantMsg.streaming = false;
      if (isAbort) {
        if (!assistantMsg.text) {
          assistantMsg.text = '_Генерация остановлена пользователем._';
        }
        session.updatedAt = new Date().toISOString();
        persistSessionsStore();
        dispatchEventCallback(onEvent, 'done', { cancelled: true, usage: { input_tokens: 0, output_tokens: 0 }, model: resolvedModel });
        return { ok: false, cancelled: true, session: session, message: assistantMsg };
      }

      var errMessage = err && err.message ? err.message : String(err);
      assistantMsg.error = errMessage;
      session.updatedAt = new Date().toISOString();
      persistSessionsStore();
      dispatchEventCallback(onEvent, 'error', { message: errMessage });
      return { ok: false, error: errMessage, session: session, message: assistantMsg };
    } finally {
      activeTurn = null;
      emitStatusChange();
    }
  }

  function cancelActiveTurn() {
    if (!activeTurn) return false;
    var turn = activeTurn;
    turn.cancelled = true;
    try {
      turn.controller.abort();
    } catch (_) {}

    if (turn.mode === 'sdk-local' || turn.mode === 'sdk-server') {
      try {
        var cancelUrl = buildBackendEndpoint(turn.backendBaseUrl, '/chat/cancel');
        var cfg = getSettings();
        var headers = { 'Content-Type': 'application/json' };
        if (cfg.apiKey) headers['X-Gemini-Api-Key'] = cfg.apiKey;
        fetch(cancelUrl, {
          method: 'POST',
          headers: headers,
          body: JSON.stringify({ session_id: turn.sessionId }),
          keepalive: true
        }).catch(function () {});
      } catch (_) {}
    }

    return true;
  }

  // --------------------------------------------------------------------------
  // Voice Helpers: Dictation, Audio Recording, TTS, Transcription
  // --------------------------------------------------------------------------

  function startDictation(opts) {
    var o = opts && typeof opts === 'object' ? opts : {};
    stopDictation();

    var SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      if (typeof o.onError === 'function') {
        o.onError('Голосовая диктовка не поддерживается в этом браузере. Используйте запись голосового сообщения.');
      }
      return false;
    }

    try {
      var cfg = getSettings();
      var rec = new SpeechRecognitionCtor();
      rec.lang = o.lang || cfg.voiceLang || 'ru-RU';
      rec.interimResults = true;
      rec.continuous = true;
      rec.maxAlternatives = 1;

      rec.onresult = function (event) {
        var interim = '';
        var finalChunk = '';
        for (var i = event.resultIndex; i < event.results.length; i++) {
          var res = event.results[i];
          var transcript = res[0] ? res[0].transcript : '';
          if (res.isFinal) {
            finalChunk += transcript;
          } else {
            interim += transcript;
          }
        }
        if (interim && typeof o.onInterim === 'function') {
          o.onInterim(interim);
        }
        if (finalChunk && typeof o.onFinal === 'function') {
          o.onFinal(finalChunk.trim());
        }
      };

      rec.onerror = function (event) {
        var code = event && event.error ? event.error : 'unknown';
        var msg = code === 'not-allowed'
          ? 'Нет доступа к микрофону. Разрешите доступ в настройках браузера.'
          : code === 'no-speech'
            ? 'Речь не распознана.'
            : 'Ошибка диктовки: ' + code;
        if (typeof o.onError === 'function') o.onError(msg);
      };

      rec.onend = function () {
        if (activeRecognition === rec) activeRecognition = null;
        if (typeof o.onEnd === 'function') o.onEnd();
      };

      activeRecognition = rec;
      rec.start();
      return true;
    } catch (err) {
      activeRecognition = null;
      if (typeof o.onError === 'function') {
        o.onError('Не удалось запустить диктовку: ' + (err && err.message ? err.message : String(err)));
      }
      return false;
    }
  }

  function stopDictation() {
    if (!activeRecognition) return false;
    var rec = activeRecognition;
    activeRecognition = null;
    try {
      rec.stop();
    } catch (_) {}
    return true;
  }

  function pickSupportedAudioMimeType() {
    if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
      return 'audio/webm';
    }
    var candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus',
      'audio/mp4'
    ];
    for (var i = 0; i < candidates.length; i++) {
      if (MediaRecorder.isTypeSupported(candidates[i])) return candidates[i];
    }
    return '';
  }

  async function startAudioRecording(opts) {
    var o = opts && typeof opts === 'object' ? opts : {};
    if (activeRecorder) {
      await stopAudioRecording().catch(function () {});
    }

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function' || typeof MediaRecorder === 'undefined') {
      throw new Error('Запись аудио не поддерживается в этом браузере или контексте (требуется HTTPS или localhost).');
    }

    var stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    var mimeType = pickSupportedAudioMimeType();
    var recorder = mimeType ? new MediaRecorder(stream, { mimeType: mimeType }) : new MediaRecorder(stream);
    var chunks = [];
    var startedAt = Date.now();

    recorder.ondataavailable = function (ev) {
      if (ev && ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    var timerId = setInterval(function () {
      if (typeof o.onState === 'function') {
        var sec = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
        o.onState({ recording: true, durationSec: sec });
      }
    }, 500);

    activeRecorder = {
      recorder: recorder,
      stream: stream,
      chunks: chunks,
      mimeType: mimeType || recorder.mimeType || 'audio/webm',
      startedAt: startedAt,
      timerId: timerId,
      onState: o.onState
    };

    recorder.start(250);
    if (typeof o.onState === 'function') {
      o.onState({ recording: true, durationSec: 0 });
    }
    return true;
  }

  function stopAudioRecording() {
    if (!activeRecorder) {
      return Promise.reject(new Error('Запись аудио не активна.'));
    }

    var recState = activeRecorder;
    activeRecorder = null;
    clearInterval(recState.timerId);

    return new Promise(function (resolve, reject) {
      var recorder = recState.recorder;
      var durationSec = Math.max(1, Math.round((Date.now() - recState.startedAt) / 1000));

      function cleanupStream() {
        try {
          recState.stream.getTracks().forEach(function (t) { t.stop(); });
        } catch (_) {}
        if (typeof recState.onState === 'function') {
          recState.onState({ recording: false, durationSec: durationSec });
        }
      }

      recorder.onerror = function (ev) {
        cleanupStream();
        reject(new Error((ev && ev.error && ev.error.message) || 'Ошибка записи аудио'));
      };

      recorder.onstop = function () {
        cleanupStream();
        var rawMime = recState.mimeType || 'audio/webm';
        var cleanMime = rawMime.split(';')[0] || 'audio/webm';
        var ext = cleanMime.indexOf('ogg') !== -1 ? 'ogg' : cleanMime.indexOf('mp4') !== -1 ? 'm4a' : 'webm';
        var blob = new Blob(recState.chunks, { type: cleanMime });
        var previewUrl = URL.createObjectURL(blob);

        var reader = new FileReader();
        reader.onloadend = function () {
          var dataUrl = String(reader.result || '');
          var base64 = stripDataUrlPrefix(dataUrl);
          resolve({
            name: 'voice-' + new Date().toISOString().replace(/[:.]/g, '-').slice(11, 19) + '.' + ext,
            mime_type: cleanMime,
            data_base64: base64,
            kind: 'audio',
            durationSec: durationSec,
            previewUrl: previewUrl,
            size: blob.size
          });
        };
        reader.onerror = function () {
          reject(new Error('Не удалось прочитать записанный аудиофайл.'));
        };
        reader.readAsDataURL(blob);
      };

      try {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        } else {
          recorder.onstop();
        }
      } catch (err) {
        cleanupStream();
        reject(err);
      }
    });
  }

  function stripMarkdownForSpeech(text) {
    return String(text || '')
      .replace(/```[\s\S]*?```/g, ' (блок кода) ')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[#>*_~]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function speakText(text, opts) {
    var o = opts && typeof opts === 'object' ? opts : {};
    if (typeof window.speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') {
      if (typeof o.onEnd === 'function') o.onEnd();
      return false;
    }

    stopSpeaking();
    var clean = stripMarkdownForSpeech(text);
    if (!clean) {
      if (typeof o.onEnd === 'function') o.onEnd();
      return false;
    }

    try {
      var cfg = getSettings();
      var lang = o.lang || cfg.voiceLang || 'ru-RU';
      var utter = new SpeechSynthesisUtterance(clean.slice(0, 4000));
      utter.lang = lang;
      utter.rate = 1.03;

      var voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      var langPrefix = lang.split('-')[0].toLowerCase();
      var matchedVoice = voices.find(function (v) {
        return v && v.lang && v.lang.toLowerCase().indexOf(langPrefix) === 0;
      });
      if (matchedVoice) utter.voice = matchedVoice;

      utter.onend = function () {
        if (typeof o.onEnd === 'function') o.onEnd();
      };
      utter.onerror = function () {
        if (typeof o.onEnd === 'function') o.onEnd();
      };

      window.speechSynthesis.speak(utter);
      return true;
    } catch (_) {
      if (typeof o.onEnd === 'function') o.onEnd();
      return false;
    }
  }

  function stopSpeaking() {
    try {
      if (typeof window.speechSynthesis !== 'undefined' && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        return true;
      }
    } catch (_) {}
    return false;
  }

  async function transcribeAudio(attachment) {
    if (!attachment || !attachment.data_base64) {
      throw new Error('Аудиофайл для расшифровки не передан.');
    }
    var cfg = getSettings();
    var langShort = String(cfg.voiceLang || 'ru-RU').split('-')[0];
    var cleanB64 = stripDataUrlPrefix(attachment.data_base64);
    var mimeType = attachment.mime_type || 'audio/webm';

    if (cfg.mode === 'sdk-local' || cfg.mode === 'sdk-server') {
      var endpoint = buildBackendEndpoint(getActiveBackendBaseUrl(cfg), '/transcribe');
      var headers = { 'Content-Type': 'application/json' };
      if (cfg.apiKey) headers['X-Gemini-Api-Key'] = cfg.apiKey;

      var res = await fetch(endpoint, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          audio_base64: cleanB64,
          mime_type: mimeType,
          language: langShort
        })
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok) {
        throw new Error((data && (data.detail || data.message)) || ('Ошибка расшифровки (HTTP ' + res.status + ')'));
      }
      return { ok: true, text: String(data.text || '').trim() };
    }

    if (!cfg.apiKey) {
      throw new Error('Для расшифровки аудио в режиме Gemini Direct укажите Gemini API ключ.');
    }

    var model = 'gemini-2.5-flash';
    var url = GEMINI_API_BASE + '/models/' + encodeURIComponent(model) + ':generateContent';
    var gRes = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': cfg.apiKey
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { inlineData: { mimeType: mimeType, data: cleanB64 } },
              { text: 'Расшифруй эту голосовую запись дословно на языке оригинала (приоритетно ' + langShort + ') без вводных слов и комментариев.' }
            ]
          }
        ]
      })
    });

    var gData = await gRes.json().catch(function () { return {}; });
    if (!gRes.ok) {
      var errMsg = (gData && gData.error && gData.error.message) || ('HTTP ' + gRes.status);
      throw new Error('Gemini Transcribe: ' + errMsg);
    }

    var parts = (gData.candidates && gData.candidates[0] && gData.candidates[0].content && gData.candidates[0].content.parts) || [];
    var transcript = parts.map(function (p) { return (p && p.text) || ''; }).join('').trim();
    return { ok: true, text: transcript };
  }

  // --------------------------------------------------------------------------
  // Public Global Export
  // --------------------------------------------------------------------------

  window.LaconioAIEngine = {
    getSettings: getSettings,
    saveSettings: saveSettings,
    testConnection: testConnection,

    listSessions: listSessions,
    getActiveSession: getActiveSession,
    createSession: createSession,
    switchSession: switchSession,
    deleteSession: deleteSession,
    renameSession: renameSession,
    exportSessionMarkdown: exportSessionMarkdown,

    sendMessage: sendMessage,
    generateImage: generateImage,
    cancelActiveTurn: cancelActiveTurn,
    isStreaming: isStreaming,
    getConnectionStatus: getConnectionStatus,
    isConfigured: isConfigured,

    startDictation: startDictation,
    stopDictation: stopDictation,
    startAudioRecording: startAudioRecording,
    stopAudioRecording: stopAudioRecording,
    speakText: speakText,
    stopSpeaking: stopSpeaking,
    transcribeAudio: transcribeAudio,

    // Utility exports for UI/diagnostics
    isDictating: isDictating,
    isRecording: isRecording,
    resolveGeminiModel: resolveGeminiModel,
    buildBackendEndpoint: buildBackendEndpoint
  };
})();
