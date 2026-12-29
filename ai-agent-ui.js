/* ==========================================================================
   Hub Laconio — Antigravity AI Studio UI (v0.43.0)
   Exposes global API: window.LaconioAIUI
   Dispatches CustomEvent: 'laconio:ai-status-change' on window
   Reparenting-safe: all DOM lookups scoped to #right-tab-agent / dedicated overlays
   ========================================================================== */

(function () {
  'use strict';

  const MAX_ATTACHMENTS = 6;
  const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

  const SLASH_COMMANDS = [
    { cmd: '/image', desc: 'Сгенерировать изображение по описанию', insert: '/image ' },
    { cmd: '/task', desc: 'Создать задачу в текущей CRM-доске', insert: '/task ' },
    { cmd: '/kb', desc: 'Найти или создать статью в Базе знаний', insert: '/kb ' },
    { cmd: '/ticket', desc: 'Создать или проверить тикет поддержки', insert: '/ticket ' },
    { cmd: '/summary', desc: 'Сводка по текущему серверу, задачам и БЗ', insert: '/summary' },
    { cmd: '/clear', desc: 'Очистить чат и начать новую сессию', insert: '/clear' },
    { cmd: '/settings', desc: 'Открыть настройки Gemini API и SDK', insert: '/settings' },
  ];

  const TOOL_LABELS_RU = {
    get_crm_overview: 'Сводка CRM-сервера',
    list_tasks: 'Список задач',
    create_task: 'Создание задачи',
    update_task: 'Обновление задачи',
    list_kb_articles: 'Поиск в Базе знаний',
    create_kb_article: 'Создание статьи БЗ',
    list_tickets: 'Список тикетов',
    create_ticket: 'Создание тикета',
    post_channel_message: 'Сообщение в канал',
    navigate_crm: 'Навигация в CRM',
    generate_image: 'Генерация изображения',
  };

  const DEFAULT_SYSTEM_PROMPT =
    'Ты — встроенный ИИ-ассистент Hub Laconio (Antigravity AI Studio). Помогай команде управлять серверами, задачами, Базой знаний, тикетами и GitHub. Отвечай чётко, структурно и по делу на русском языке.';

  const ICONS = {
    plus: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>',
    chevronDown: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>',
    edit: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>',
    trash: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>',
    download: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>',
    settings: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>',
    paperclip: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path></svg>',
    mic: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>',
    record: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"></circle><circle cx="12" cy="12" r="4" fill="currentColor"></circle></svg>',
    expand: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>',
    copy: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>',
    volume: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>',
    refresh: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>',
    check: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>',
    close: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>',
    file: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>',
    audio: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>',
    eye: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>',
    stop: '<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="16" height="16" rx="2"></rect></svg>',
    send: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>',
    spark: '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6L12 2z"></path></svg>',
    code: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>',
    alert: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>',
  };

  // --------------------------------------------------------------------------
  // Internal State
  // --------------------------------------------------------------------------

  const uiState = {
    mounted: false,
    ctx: {
      server: null,
      activeModel: { id: 'gemini-4-neon', name: 'Gemini 4 Neon' },
      activeEffort: 'Medium',
      aiLocked: false,
      lockedRoleName: '',
      githubChipsHtml: '',
      demoScenarios: [],
      agentBusy: false,
      features: {},
      onFallbackPrompt: null,
    },
    pendingAttachments: [],
    sessionPopoverOpen: false,
    renamingSession: false,
    bannerDismissed: false,
    slashOpen: false,
    slashMatches: [],
    slashSelectedIdx: 0,
    dragCounter: 0,
    dictating: false,
    dictationInterim: '',
    recording: false,
    recordStartMs: 0,
    recordTimerId: null,
    speakingMsgId: null,
    streaming: false,
    liveMsg: null, // In-flight assistant message overlay when streaming
    liveServerId: null,
    liveSessionId: null,
    localFallbackSessions: {}, // Used only if LaconioAIEngine is missing
    preferEmptySession: {}, // Map of sessionId -> true when user clicked + Новый чат
    lastDemoCountByServer: {},
    settingsOpen: false,
    settingsDraft: null,
    settingsShowKey: false,
    settingsTesting: false,
    settingsTestResult: null,
    lightbox: null, // { url, alt, filename }
    rafFeedScheduled: false,
    lastStatusJson: '',
  };

  // --------------------------------------------------------------------------
  // Defensive Engine & Helper Accessors
  // --------------------------------------------------------------------------

  function getEngine() {
    return window.LaconioAIEngine || null;
  }

  function getTools() {
    return window.LaconioAICrmTools || null;
  }

  function getPane() {
    return document.getElementById('right-tab-agent');
  }

  function getActiveServerId() {
    const srv = uiState.ctx.server;
    return (srv && srv.id) || 'default';
  }

  function notifyToast(msg, type) {
    if (typeof window.showToast === 'function') {
      window.showToast(msg, type || 'info');
      return;
    }
    const tools = getTools();
    if (tools && typeof tools.showToast === 'function') {
      tools.showToast(msg, type || 'info');
    }
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(raw, allowDataImage) {
    const str = String(raw || '').trim();
    if (!str) return '';
    if (allowDataImage && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(str)) {
      return str;
    }
    if (allowDataImage && /^blob:/i.test(str)) {
      return str;
    }
    try {
      const u = new URL(str, window.location.origin);
      if (u.protocol === 'http:' || u.protocol === 'https:') return u.href;
    } catch (_) {
      return '';
    }
    return '';
  }

  function formatTime(val) {
    if (!val) return '';
    if (typeof val === 'string' && /^\d{1,2}:\d{2}/.test(val)) return val;
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val);
    return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  }

  function formatSessionDate(val) {
    if (!val) return '';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return '';
    const now = new Date();
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    const hm = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    if (sameDay) return `Сегодня, ${hm}`;
    return `${d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })} ${hm}`;
  }

  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return `${n} Б`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} КБ`;
    return `${(n / (1024 * 1024)).toFixed(1)} МБ`;
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function copyToClipboard(text, btnEl) {
    const str = String(text == null ? '' : text);
    const done = () => {
      if (btnEl) {
        const prev = btnEl.dataset.prevLabel || btnEl.textContent;
        btnEl.dataset.prevLabel = prev;
        btnEl.textContent = 'Скопировано ✓';
        clearTimeout(btnEl._copyTimer);
        btnEl._copyTimer = setTimeout(() => {
          btnEl.textContent = prev;
        }, 1500);
      } else {
        notifyToast('Скопировано в буфер обмена', 'success');
      }
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(str).then(done).catch(() => fallbackCopy(str, done));
    } else {
      fallbackCopy(str, done);
    }
  }

  function fallbackCopy(str, cb) {
    try {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      if (cb) cb();
    } catch (_) {
      notifyToast('Не удалось скопировать', 'warning');
    }
  }

  function downloadFile(content, filename, mimeType) {
    try {
      const isDataUrl = typeof content === 'string' && content.startsWith('data:');
      const a = document.createElement('a');
      let revokeUrl = null;
      if (isDataUrl) {
        a.href = content;
      } else {
        const blob = new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
        revokeUrl = URL.createObjectURL(blob);
        a.href = revokeUrl;
      }
      a.download = filename || 'export.txt';
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (revokeUrl) setTimeout(() => URL.revokeObjectURL(revokeUrl), 2500);
    } catch (_) {
      notifyToast('Ошибка при скачивании файла', 'error');
    }
  }

  // --------------------------------------------------------------------------
  // Engine Settings & Session Wrappers (Defensive)
  // --------------------------------------------------------------------------

  function getEngineSettings() {
    const eng = getEngine();
    const defaults = {
      mode: 'gemini-direct',
      apiKey: '',
      localBackendUrl: 'http://127.0.0.1:8787',
      serverBackendUrl: '/api/ai',
      modelOverride: '',
      imageModel: 'gemini-2.5-flash-image',
      systemPrompt: DEFAULT_SYSTEM_PROMPT,
      enableCrmTools: true,
      enableThinking: true,
      enableWebSearch: false,
      autoTts: false,
      voiceLang: 'ru-RU',
    };
    if (eng && typeof eng.getSettings === 'function') {
      try {
        return Object.assign({}, defaults, eng.getSettings() || {});
      } catch (_) {
        return defaults;
      }
    }
    return defaults;
  }

  function isEngineConfigured() {
    const eng = getEngine();
    if (eng && typeof eng.isConfigured === 'function') {
      try {
        return Boolean(eng.isConfigured());
      } catch (_) {
        return false;
      }
    }
    const s = getEngineSettings();
    if (s.mode === 'gemini-direct') return Boolean(s.apiKey && s.apiKey.trim());
    return s.mode === 'sdk-local' || s.mode === 'sdk-server';
  }

  function getFallbackServerSessions(serverId) {
    if (!uiState.localFallbackSessions[serverId]) {
      uiState.localFallbackSessions[serverId] = {
        activeId: 'local-1',
        list: [
          {
            id: 'local-1',
            serverId,
            title: 'Основной чат',
            createdAt: Date.now(),
            updatedAt: Date.now(),
            messages: [],
          },
        ],
      };
    }
    return uiState.localFallbackSessions[serverId];
  }

  function listSessionsSafe(serverId) {
    const eng = getEngine();
    if (eng && typeof eng.listSessions === 'function') {
      try {
        const list = eng.listSessions(serverId);
        if (Array.isArray(list)) return list;
      } catch (_) {}
    }
    return getFallbackServerSessions(serverId).list;
  }

  function getActiveSessionSafe(serverId) {
    const eng = getEngine();
    if (eng && typeof eng.getActiveSession === 'function') {
      try {
        const s = eng.getActiveSession(serverId);
        if (s) return s;
      } catch (_) {}
    }
    const store = getFallbackServerSessions(serverId);
    return store.list.find((x) => x.id === store.activeId) || store.list[0];
  }

  function createSessionSafe(serverId, title) {
    const eng = getEngine();
    let created = null;
    if (eng && typeof eng.createSession === 'function') {
      try {
        created = eng.createSession(serverId, title || 'Новый чат');
      } catch (_) {}
    }
    if (!created) {
      const store = getFallbackServerSessions(serverId);
      created = {
        id: 'local-' + Date.now(),
        serverId,
        title: title || 'Новый чат',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: [],
      };
      store.list.unshift(created);
      store.activeId = created.id;
    }
    if (created && created.id) {
      uiState.preferEmptySession[created.id] = true;
    }
    return created;
  }

  function switchSessionSafe(serverId, sessionId) {
    const eng = getEngine();
    if (eng && typeof eng.switchSession === 'function') {
      try {
        eng.switchSession(serverId, sessionId);
        return;
      } catch (_) {}
    }
    const store = getFallbackServerSessions(serverId);
    store.activeId = sessionId;
  }

  function renameSessionSafe(serverId, sessionId, title) {
    const eng = getEngine();
    if (eng && typeof eng.renameSession === 'function') {
      try {
        eng.renameSession(serverId, sessionId, title);
        return;
      } catch (_) {}
    }
    const store = getFallbackServerSessions(serverId);
    const s = store.list.find((x) => x.id === sessionId);
    if (s) {
      s.title = title;
      s.updatedAt = Date.now();
    }
  }

  function deleteSessionSafe(serverId, sessionId) {
    const eng = getEngine();
    if (eng && typeof eng.deleteSession === 'function') {
      try {
        eng.deleteSession(serverId, sessionId);
        return;
      } catch (_) {}
    }
    const store = getFallbackServerSessions(serverId);
    store.list = store.list.filter((x) => x.id !== sessionId);
    if (!store.list.length) {
      store.list.push({
        id: 'local-' + Date.now(),
        serverId,
        title: 'Основной чат',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: [],
      });
    }
    store.activeId = store.list[0].id;
  }

  function exportSessionMarkdownSafe(serverId, sessionId) {
    const eng = getEngine();
    if (eng && typeof eng.exportSessionMarkdown === 'function') {
      try {
        const md = eng.exportSessionMarkdown(serverId, sessionId);
        if (typeof md === 'string' && md.trim()) return md;
      } catch (_) {}
    }
    const sess = getActiveSessionSafe(serverId);
    const srv = uiState.ctx.server;
    const msgs = getDisplayMessages();
    const lines = [
      `# ${(sess && sess.title) || 'Чат Antigravity AI'}`,
      `Сервер: ${(srv && (srv.name || srv.shortName)) || serverId}`,
      `Экспортировано: ${new Date().toLocaleString('ru-RU')}`,
      '',
    ];
    msgs.forEach((m) => {
      const who = m.role === 'user' ? 'Пользователь' : m.modelName || 'Antigravity AI';
      lines.push(`## ${who} (${formatTime(m.time || m.createdAt)})`);
      if (m.thoughts || m.thought) {
        lines.push('<details><summary>Размышления</summary>\n');
        lines.push(String(m.thoughts || m.thought));
        lines.push('\n</details>\n');
      }
      lines.push(String(m.text || m.content || ''));
      lines.push('');
    });
    return lines.join('\n');
  }

  // --------------------------------------------------------------------------
  // Status Summary & Event Emission
  // --------------------------------------------------------------------------

  function getStatusSummary() {
    const eng = getEngine();
    const settings = getEngineSettings();
    const busy = uiState.streaming || Boolean(uiState.ctx.agentBusy) || Boolean(eng && typeof eng.isStreaming === 'function' && eng.isStreaming());

    let mode = settings.mode || 'gemini-direct';
    let label = 'Демо';
    let tone = 'offline';
    let detail = 'Подключите Gemini API или Antigravity SDK';

    if (eng && typeof eng.getConnectionStatus === 'function') {
      try {
        const cs = eng.getConnectionStatus();
        if (cs && cs.mode) mode = cs.mode;
      } catch (_) {}
    }

    const configured = isEngineConfigured();

    if (mode === 'sdk-local') {
      label = 'SDK Local';
      tone = configured ? 'ok' : 'warn';
      detail = `Локальный SDK: ${settings.localBackendUrl || 'http://127.0.0.1:8787'}`;
    } else if (mode === 'sdk-server') {
      label = 'SDK Server';
      tone = configured ? 'ok' : 'warn';
      detail = `Серверный SDK: ${settings.serverBackendUrl || '/api/ai'}`;
    } else if (configured) {
      label = 'Gemini Direct';
      tone = 'ok';
      detail = settings.modelOverride
        ? `Прямой Gemini API (${settings.modelOverride})`
        : 'Прямой Gemini API (ключ подключён)';
    } else {
      label = 'Демо';
      tone = 'warn';
      detail = 'Демо-режим CRM — нажмите для настройки Gemini / SDK';
    }

    if (busy) {
      tone = 'busy';
      detail = `${label} · ИИ обрабатывает запрос...`;
    }

    return { label, tone, mode, detail };
  }

  function emitStatusChange(force) {
    const summary = getStatusSummary();
    const serialized = JSON.stringify(summary);
    if (!force && serialized === uiState.lastStatusJson) return;
    uiState.lastStatusJson = serialized;
    try {
      window.dispatchEvent(
        new CustomEvent('laconio:ai-status-change', {
          detail: Object.assign({ _fromUI: true }, summary),
        })
      );
    } catch (_) {}
  }

  // --------------------------------------------------------------------------
  // Safe Markdown Renderer (Escapes HTML FIRST!)
  // --------------------------------------------------------------------------

  function formatInlineMarkdown(escapedLine) {
    const codeTokens = [];
    let s = escapedLine.replace(/`([^`\n]+)`/g, (_, code) => {
      const idx = codeTokens.length;
      codeTokens.push(`<code class="lai-inline-code">${code}</code>`);
      return `\u0000CODE${idx}\u0000`;
    });

    // Safe links [label](url)
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, rawUrl) => {
      const unescapedUrl = rawUrl.replace(/&amp;/g, '&');
      const clean = safeUrl(unescapedUrl, false);
      if (!clean) return label;
      return `<a href="${esc(clean)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    });

    // Bold, italic, strikethrough
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__([^_\n]+)__/g, '<strong>$1</strong>');
    s = s.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
    s = s.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');

    // Restore inline code
    s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeTokens[Number(idx)] || '');
    return s;
  }

  function renderMarkdownSafe(rawText) {
    const src = String(rawText == null ? '' : rawText).replace(/\r\n?/g, '\n');
    if (!src.trim()) return '';

    // 1. Extract fenced code blocks before inline processing (storing raw code safely)
    const fences = [];
    const withPlaceholders = src.replace(/```([a-zA-Z0-9_+-]*)\n?([\s\S]*?)```/g, (_, lang, body) => {
      const idx = fences.length;
      fences.push({ lang: (lang || 'text').trim(), body: body.replace(/\n$/, '') });
      return `\n\u0000FENCE${idx}\u0000\n`;
    });

    const lines = withPlaceholders.split('\n');
    const out = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i += 1;
        continue;
      }

      // Code fence placeholder
      const fenceMatch = trimmed.match(/^\u0000FENCE(\d+)\u0000$/);
      if (fenceMatch) {
        const f = fences[Number(fenceMatch[1])];
        if (f) {
          const encodedRaw = encodeURIComponent(f.body);
          out.push(
            `<div class="lai-code-block"><div class="lai-code-head"><span class="lai-code-lang">${esc(f.lang || 'code')}</span><button type="button" class="lai-code-copy" data-lai-copy-code="${encodedRaw}">Копировать</button></div><pre><code>${esc(f.body)}</code></pre></div>`
          );
        }
        i += 1;
        continue;
      }

      // Headings
      const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (hMatch) {
        const level = hMatch[1].length;
        out.push(`<h${level}>${formatInlineMarkdown(esc(hMatch[2]))}</h${level}>`);
        i += 1;
        continue;
      }

      // Horizontal rule
      if (/^([-*_]){3,}$/.test(trimmed)) {
        out.push('<hr />');
        i += 1;
        continue;
      }

      // Blockquote
      if (trimmed.startsWith('>')) {
        const qLines = [];
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          qLines.push(lines[i].trim().replace(/^>\s?/, ''));
          i += 1;
        }
        out.push(`<blockquote>${formatInlineMarkdown(esc(qLines.join('\n'))).replace(/\n/g, '<br />')}</blockquote>`);
        continue;
      }

      // Table (header | separator | rows)
      if (
        trimmed.includes('|') &&
        i + 1 < lines.length &&
        /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1].trim())
      ) {
        const parseRow = (r) =>
          r
            .trim()
            .replace(/^\|/, '')
            .replace(/\|$/, '')
            .split('|')
            .map((c) => formatInlineMarkdown(esc(c.trim())));
        const headers = parseRow(lines[i]);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
          rows.push(parseRow(lines[i]));
          i += 1;
        }
        const thead = `<thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>`;
        const tbody = `<tbody>${rows
          .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
          .join('')}</tbody>`;
        out.push(`<div class="lai-table-wrap"><table>${thead}${tbody}</table></div>`);
        continue;
      }

      // Unordered list
      if (/^[-*+]\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*[-*+]\s+/, ''));
          i += 1;
        }
        out.push(`<ul>${items.map((it) => `<li>${formatInlineMarkdown(esc(it))}</li>`).join('')}</ul>`);
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
          i += 1;
        }
        out.push(`<ol>${items.map((it) => `<li>${formatInlineMarkdown(esc(it))}</li>`).join('')}</ol>`);
        continue;
      }

      // Paragraph (accumulate consecutive plain lines)
      const pLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^\u0000FENCE\d+\u0000$/.test(lines[i].trim()) &&
        !/^#{1,4}\s+/.test(lines[i].trim()) &&
        !/^([-*_]){3,}$/.test(lines[i].trim()) &&
        !lines[i].trim().startsWith('>') &&
        !/^\s*[-*+]\s+/.test(lines[i]) &&
        !/^\s*\d+\.\s+/.test(lines[i])
      ) {
        pLines.push(lines[i]);
        i += 1;
      }
      out.push(`<p>${formatInlineMarkdown(esc(pLines.join('\n'))).replace(/\n/g, '<br />')}</p>`);
    }

    return out.join('');
  }

  // --------------------------------------------------------------------------
  // DOM Mounting (Idempotent & Reparenting-Safe)
  // --------------------------------------------------------------------------

  function mount() {
    if (uiState.mounted) return true;
    const pane = getPane();
    if (!pane) return false;

    // 1. Inject Session & Connection Bar at top of #right-tab-agent
    if (!pane.querySelector('#laconio-ai-session-bar')) {
      const bar = document.createElement('div');
      bar.id = 'laconio-ai-session-bar';
      bar.className = 'lai-session-bar';
      pane.insertBefore(bar, pane.firstChild);
    }

    // 2. Inject Drag & Drop Overlay inside #right-tab-agent
    if (!pane.querySelector('#lai-drop-overlay')) {
      const dropOverlay = document.createElement('div');
      dropOverlay.id = 'lai-drop-overlay';
      dropOverlay.className = 'lai-drop-overlay hidden';
      dropOverlay.innerHTML = `
        <div style="font-size:24px">📎</div>
        <div class="lai-drop-title">Отпустите файлы, чтобы прикрепить</div>
        <div class="lai-drop-sub">Изображения, PDF, аудио, логи и код (до 15 МБ)</div>
      `;
      pane.appendChild(dropOverlay);
    }

    // 3. Upgrade #agent-bottom-dock cleanly while preserving all required IDs
    upgradeComposerDock(pane);

    // 4. Create dedicated AI Settings Modal & Image Lightbox overlays on document.body
    ensureGlobalOverlays();

    // 5. Bind scoped listeners
    bindPaneListeners(pane);
    bindGlobalListeners();

    uiState.mounted = true;
    renderSessionBar();
    renderAttachmentsStrip();
    renderVoiceBar();
    emitStatusChange(true);
    return true;
  }

  function upgradeComposerDock(pane) {
    const dock = pane.querySelector('#agent-bottom-dock');
    const form = pane.querySelector('#agent-form');
    const input = pane.querySelector('#agent-input');
    const sendBtn = pane.querySelector('#agent-send-btn');
    if (!dock || !form || !input || !sendBtn) return;

    dock.classList.add('lai-dock-upgraded');

    if (!dock.querySelector('#lai-slash-popover')) {
      const slashPop = document.createElement('div');
      slashPop.id = 'lai-slash-popover';
      slashPop.className = 'lai-slash-popover hidden';
      slashPop.setAttribute('role', 'listbox');
      slashPop.setAttribute('aria-label', 'Быстрые слэш-команды');
      dock.insertBefore(slashPop, form);
    }

    if (!dock.querySelector('#lai-attachments-strip')) {
      const attStrip = document.createElement('div');
      attStrip.id = 'lai-attachments-strip';
      attStrip.className = 'lai-attachments-strip hidden';
      dock.insertBefore(attStrip, form);
    }

    if (!dock.querySelector('#lai-voice-bar')) {
      const vBar = document.createElement('div');
      vBar.id = 'lai-voice-bar';
      vBar.className = 'lai-voice-bar hidden';
      dock.insertBefore(vBar, form);
    }

    if (!form.querySelector('.lai-composer-box')) {
      const box = document.createElement('div');
      box.className = 'lai-composer-box';

      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.id = 'lai-file-input';
      fileInput.multiple = true;
      fileInput.className = 'hidden';
      fileInput.accept =
        'image/*,application/pdf,audio/*,.txt,.md,.json,.js,.ts,.py,.java,.yml,.yaml,.log,.csv,.xml,.html,.css';

      const toolbar = document.createElement('div');
      toolbar.className = 'lai-composer-toolbar';

      const leftGroup = document.createElement('div');
      leftGroup.className = 'lai-toolbar-left';
      leftGroup.innerHTML = `
        <button type="button" id="lai-attach-btn" class="lai-tool-btn" title="Прикрепить файл (изображение, PDF, аудио, код)" aria-label="Прикрепить файл">
          ${ICONS.paperclip}
        </button>
        <button type="button" id="lai-dictate-btn" class="lai-tool-btn" title="Голосовой ввод (диктовка)" aria-label="Голосовой ввод">
          ${ICONS.mic}
        </button>
        <button type="button" id="lai-record-btn" class="lai-tool-btn" title="Записать голосовое сообщение" aria-label="Записать голосовое сообщение">
          <span class="lai-rec-indicator">${ICONS.record}</span>
          <span id="lai-record-timer" class="hidden" style="font-variant-numeric:tabular-nums">00:00</span>
        </button>
        <button type="button" id="lai-image-chip" class="lai-tool-btn lai-tool-btn-chip" title="Сгенерировать изображение (/image)">
          /image
        </button>
        <button type="button" id="lai-expand-btn" class="lai-tool-btn" title="Split / Полный экран" aria-label="Развернуть рабочее пространство">
          ${ICONS.expand}
        </button>
      `;

      const rightGroup = document.createElement('div');
      rightGroup.className = 'lai-toolbar-right';

      // Move existing #agent-input and #agent-send-btn cleanly into the upgraded box
      input.setAttribute('rows', '1');
      box.appendChild(input);
      rightGroup.appendChild(sendBtn);
      toolbar.appendChild(leftGroup);
      toolbar.appendChild(rightGroup);
      box.appendChild(toolbar);

      // Clear old wrapper (e.g. .cu-composer-wrap) and mount upgraded structure
      form.innerHTML = '';
      form.appendChild(fileInput);
      form.appendChild(box);
    }

    syncSendButton();
  }

  function ensureGlobalOverlays() {
    if (!document.getElementById('laconio-ai-settings-root')) {
      const root = document.createElement('div');
      root.id = 'laconio-ai-settings-root';
      root.className = 'lai-modal-overlay hidden';
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'true');
      root.setAttribute('aria-label', 'Настройки Antigravity AI Studio');
      document.body.appendChild(root);
    }

    if (!document.getElementById('laconio-ai-lightbox-root')) {
      const lb = document.createElement('div');
      lb.id = 'laconio-ai-lightbox-root';
      lb.className = 'lai-lightbox-overlay hidden';
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.setAttribute('aria-label', 'Просмотр изображения');
      document.body.appendChild(lb);
    }
  }

  // --------------------------------------------------------------------------
  // Rendering: Session Bar, Scenarios, Feed, Attachments, Voice
  // --------------------------------------------------------------------------

  function render(opts) {
    if (!uiState.mounted) mount();
    const o = opts || {};

    if (o.server !== undefined) uiState.ctx.server = o.server;
    if (o.activeModel !== undefined) uiState.ctx.activeModel = o.activeModel;
    if (o.activeEffort !== undefined) uiState.ctx.activeEffort = o.activeEffort;
    if (o.aiLocked !== undefined) uiState.ctx.aiLocked = Boolean(o.aiLocked);
    if (o.lockedRoleName !== undefined) uiState.ctx.lockedRoleName = o.lockedRoleName || '';
    if (o.githubChipsHtml !== undefined) uiState.ctx.githubChipsHtml = o.githubChipsHtml || '';
    if (o.demoScenarios !== undefined) uiState.ctx.demoScenarios = Array.isArray(o.demoScenarios) ? o.demoScenarios : [];
    if (o.agentBusy !== undefined) uiState.ctx.agentBusy = Boolean(o.agentBusy);
    if (o.features !== undefined) uiState.ctx.features = o.features || {};
    if (typeof o.onFallbackPrompt === 'function') uiState.ctx.onFallbackPrompt = o.onFallbackPrompt;

    // Detect if a new demo message was pushed into server._agentMessages so it shows immediately
    const srv = uiState.ctx.server;
    if (srv && srv.id) {
      const demoCount = Array.isArray(srv._agentMessages) ? srv._agentMessages.length : 0;
      const prevDemoCount = uiState.lastDemoCountByServer[srv.id] || 0;
      if (demoCount > prevDemoCount) {
        const activeSess = getActiveSessionSafe(srv.id);
        if (activeSess && activeSess.id) {
          delete uiState.preferEmptySession[activeSess.id];
        }
      }
      uiState.lastDemoCountByServer[srv.id] = demoCount;
    }

    renderSessionBar();
    renderScenariosBar();
    renderFeed({ forceScroll: false });
    syncComposerState();
    emitStatusChange(false);
  }

  function renderSessionBar() {
    const pane = getPane();
    if (!pane) return;
    const bar = pane.querySelector('#laconio-ai-session-bar');
    if (!bar) return;

    const serverId = getActiveServerId();
    const sessions = listSessionsSafe(serverId);
    const active = getActiveSessionSafe(serverId);
    const activeId = active ? active.id : '';
    const activeTitle = (active && active.title) || 'Новый чат';
    const activeCount = active && Array.isArray(active.messages) ? active.messages.length : 0;
    const status = getStatusSummary();

    const listHtml = sessions
      .map((s) => {
        const isAct = s.id === activeId;
        const count = Array.isArray(s.messages) ? s.messages.length : Number(s.messageCount || 0);
        const dt = formatSessionDate(s.updatedAt || s.createdAt);
        return `
          <div class="lai-session-item ${isAct ? 'is-active' : ''}">
            <button type="button" class="lai-session-item-btn" data-lai-switch-session="${esc(s.id)}">
              <span class="lai-session-item-title">${esc(s.title || 'Без названия')}</span>
              <span class="lai-session-item-meta">${esc(dt ? `${dt} · ` : '')}${count} сообщ.</span>
            </button>
            <div class="lai-session-item-ops">
              <button type="button" class="lai-icon-btn" data-lai-rename-id="${esc(s.id)}" title="Переименовать">${ICONS.edit}</button>
              <button type="button" class="lai-icon-btn is-danger" data-lai-delete-id="${esc(s.id)}" title="Удалить">${ICONS.trash}</button>
            </div>
          </div>
        `;
      })
      .join('');

    bar.innerHTML = `
      <div class="lai-session-bar-row">
        <button type="button" id="lai-conn-pill" class="lai-conn-pill" data-lai-action="open-settings" title="${esc(status.detail)}">
          <span class="lai-conn-dot is-${esc(status.tone)}"></span>
          <span>${esc(status.label)}</span>
        </button>

        <div class="lai-session-anchor">
          <button type="button" id="lai-session-trigger" class="lai-session-trigger" data-lai-action="toggle-sessions" aria-expanded="${uiState.sessionPopoverOpen ? 'true' : 'false'}" title="Переключить сессию чата">
            <span class="lai-session-trigger-title">${esc(activeTitle)}</span>
            <span class="lai-session-count">${activeCount}</span>
            ${ICONS.chevronDown}
          </button>

          <div id="lai-session-popover" class="lai-session-popover ${uiState.sessionPopoverOpen ? '' : 'hidden'}">
            <div class="lai-session-popover-head">
              <span>Сессии чата (${sessions.length})</span>
              <button type="button" class="lai-btn lai-btn-xs" data-lai-action="new-session">${ICONS.plus} Новый чат</button>
            </div>
            <div class="lai-session-list">
              ${listHtml || '<div style="padding:12px;text-align:center;font-size:12px;color:var(--text-muted)">Нет сессий</div>'}
            </div>
            <div class="lai-session-popover-foot">
              <button type="button" class="lai-btn lai-btn-xs" data-lai-action="export-md">${ICONS.download} Экспорт .md</button>
              <button type="button" class="lai-btn lai-btn-xs" data-lai-action="open-settings">${ICONS.settings} Настройки</button>
            </div>
          </div>
        </div>

        <div class="lai-session-actions">
          <button type="button" class="lai-new-chat-btn" data-lai-action="new-session" title="Новый чат">
            ${ICONS.plus}<span class="lai-new-chat-label">Новый чат</span>
          </button>
          <button type="button" class="lai-icon-btn" data-lai-action="rename-session" title="Переименовать чат" aria-label="Переименовать чат">
            ${ICONS.edit}
          </button>
          <button type="button" class="lai-icon-btn is-danger" data-lai-action="delete-session" title="Удалить чат" aria-label="Удалить чат">
            ${ICONS.trash}
          </button>
          <button type="button" class="lai-icon-btn" data-lai-action="export-md" title="Экспорт в Markdown (.md)" aria-label="Экспорт в Markdown">
            ${ICONS.download}
          </button>
          <button type="button" class="lai-icon-btn" data-lai-action="open-settings" title="Настройки ИИ и подключений" aria-label="Настройки ИИ">
            ${ICONS.settings}
          </button>
        </div>
      </div>

      <form id="lai-rename-form" class="lai-rename-row ${uiState.renamingSession ? '' : 'hidden'}">
        <input type="text" id="lai-rename-input" class="lai-rename-input" value="${esc(activeTitle)}" placeholder="Название чата..." maxlength="80" />
        <button type="submit" class="lai-btn lai-btn-xs lai-btn-primary">Ок</button>
        <button type="button" class="lai-btn lai-btn-xs" data-lai-action="cancel-rename">Отмена</button>
      </form>
    `;

    if (uiState.renamingSession) {
      const inp = bar.querySelector('#lai-rename-input');
      if (inp) {
        setTimeout(() => {
          inp.focus();
          inp.select();
        }, 0);
      }
    }
  }

  function renderScenariosBar() {
    const pane = getPane();
    if (!pane) return;
    const el = pane.querySelector('#agent-scenarios-list');
    if (!el) return;

    const { demoScenarios, githubChipsHtml, aiLocked, agentBusy } = uiState.ctx;
    const disabled = aiLocked || agentBusy || uiState.streaming;

    const baseChips = (demoScenarios || [])
      .map(
        (sc) =>
          `<button type="button" class="cu-sparkle-chip" data-run-scenario="${esc(sc.id)}" title="${esc(sc.title || '')}" ${disabled ? 'disabled' : ''}>✦ ${esc(sc.shortLabel || sc.title || '')}</button>`
      )
      .join('');

    el.innerHTML = baseChips + (githubChipsHtml || '');
  }

  function getDisplayMessages() {
    const serverId = getActiveServerId();
    const session = getActiveSessionSafe(serverId);
    const sessionMsgs = session && Array.isArray(session.messages) ? session.messages : [];
    const srv = uiState.ctx.server;
    const demoMsgs = srv && Array.isArray(srv._agentMessages) ? srv._agentMessages : [];

    let list = [];
    if (sessionMsgs.length > 0) {
      list = sessionMsgs.slice();
    } else if (demoMsgs.length > 0 && !(session && uiState.preferEmptySession[session.id])) {
      list = demoMsgs.slice();
    }

    // Append in-flight streaming message if it belongs to current session and isn't already persisted in list
    if (
      uiState.liveMsg &&
      uiState.liveServerId === serverId &&
      (!session || !uiState.liveSessionId || session.id === uiState.liveSessionId)
    ) {
      const alreadyPresent = uiState.liveMsg.id && list.some((m) => m.id === uiState.liveMsg.id);
      if (!alreadyPresent) {
        list.push(uiState.liveMsg);
      }
    }

    return list;
  }

  function renderFeed(options) {
    const pane = getPane();
    if (!pane) return;
    const feed = pane.querySelector('#agent-feed');
    if (!feed) return;

    const wasNearBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 120;
    const configured = isEngineConfigured();
    const msgs = getDisplayMessages();
    const srv = uiState.ctx.server;
    const serverName = (srv && (srv.shortName || srv.name)) || 'Hub Laconio';

    const parts = [];

    // Compact setup banner when not configured
    if (!configured && !uiState.bannerDismissed) {
      parts.push(`
        <div class="lai-setup-banner" id="lai-setup-banner">
          <div class="lai-setup-banner-text">
            <span class="lai-setup-banner-dot" aria-hidden="true"></span>
            <span>Подключите <strong>Gemini API</strong> или <strong>Antigravity SDK</strong> для живых ответов, генерации картинок и работы с CRM. Демо-сценарии продолжают работать.</span>
          </div>
          <div class="lai-setup-banner-actions">
            <button type="button" class="lai-btn lai-btn-xs lai-btn-primary" data-lai-action="open-settings">Подключить Gemini / SDK</button>
            <button type="button" class="lai-icon-btn" data-lai-action="dismiss-banner" title="Скрыть">${ICONS.close}</button>
          </div>
        </div>
      `);
    }

    if (!msgs.length) {
      parts.push(`
        <div class="lai-welcome-card">
          <div class="lai-welcome-emblem">✦</div>
          <div class="lai-welcome-title">Antigravity AI Studio</div>
          <div class="lai-welcome-desc">
            Мультимодальный ИИ-ассистент для сервера <strong>${esc(serverName)}</strong>. Работает с задачами, Базой знаний, тикетами, скриншотами, голосом и генерацией изображений.
          </div>
          <div class="lai-starter-grid">
            <button type="button" class="lai-starter-chip" data-lai-starter="/image Неоновый баннер для ивента сервера ${esc(serverName)} в стиле киберпанк">
              <span class="lai-starter-chip-title">🎨 /image Баннер</span>
              <span class="lai-starter-chip-sub">Создать арт или превью ивента</span>
            </button>
            <button type="button" class="lai-starter-chip" data-lai-starter="/task Создать задачу: провести аудит производительности плагинов на ${esc(serverName)}">
              <span class="lai-starter-chip-title">📋 /task Новая задача</span>
              <span class="lai-starter-chip-sub">Добавить карточку в CRM-доску</span>
            </button>
            <button type="button" class="lai-starter-chip" data-lai-starter="/summary Сделай краткую сводку по задачам, тикетам и Базе знаний ${esc(serverName)}">
              <span class="lai-starter-chip-title">📚 Сводка БЗ и CRM</span>
              <span class="lai-starter-chip-sub">Статус сервера и приоритеты</span>
            </button>
            <button type="button" class="lai-starter-chip" data-lai-starter-scenario="gh-monitor-ci">
              <span class="lai-starter-chip-title">🐙 Проверка GitHub CI</span>
              <span class="lai-starter-chip-sub">Коммиты, Actions и статус PR</span>
            </button>
          </div>
        </div>
      `);
    } else {
      msgs.forEach((m, idx) => {
        parts.push(renderMessageHtml(m, idx));
      });
    }

    feed.innerHTML = parts.join('');

    if ((options && options.forceScroll) || wasNearBottom) {
      feed.scrollTop = feed.scrollHeight;
    }
  }

  function scheduleFeedRender(forceScroll) {
    if (uiState.rafFeedScheduled) return;
    uiState.rafFeedScheduled = true;
    window.requestAnimationFrame(() => {
      uiState.rafFeedScheduled = false;
      renderFeed({ forceScroll: Boolean(forceScroll) });
    });
  }

  function renderMessageHtml(m, idx) {
    const msgId = m.id || `msg-${idx}`;
    const timeStr = formatTime(m.time || m.createdAt || m.timestamp);

    if (m.role === 'user') {
      const rawText = String(m.text || m.content || '');
      const slashMatch = rawText.match(/^(\/[a-zA-Z0-9_-]+)(\s+[\s\S]*)?$/);
      const formattedUserText = slashMatch
        ? `<span class="lai-slash-inline">${esc(slashMatch[1])}</span>${esc((slashMatch[2] || '').trimStart())}`
        : esc(rawText);

      const attHtml = renderUserAttachmentsHtml(m.attachments);

      return `
        <article class="lai-msg is-user" data-lai-msg-id="${esc(msgId)}">
          ${attHtml}
          ${rawText ? `<div class="lai-user-text">${formattedUserText}</div>` : ''}
          ${timeStr ? `<div class="lai-msg-time" style="align-self:flex-end">${esc(timeStr)}</div>` : ''}
        </article>
      `;
    }

    // Assistant message
    const modelName = m.modelName || m.model || (uiState.ctx.activeModel && uiState.ctx.activeModel.name) || 'Antigravity AI';
    const isStreamingMsg = Boolean(m.streaming || m._streaming);
    const thoughts = String(m.thoughts || m.thought || m.thinking || '');
    const text = String(m.text || m.content || '');
    const toolCalls = Array.isArray(m.toolCalls) ? m.toolCalls : Array.isArray(m.tools) ? m.tools : [];
    const legacySteps = Array.isArray(m.steps) ? m.steps : [];
    const images = Array.isArray(m.images) ? m.images : [];
    const artifacts = Array.isArray(m.artifacts) ? m.artifacts : [];
    const actions = Array.isArray(m.actions) ? m.actions : Array.isArray(m.crmActions) ? m.crmActions : [];
    const errorMsg = m.error ? String(m.error) : '';

    // 1. Thinking accordion
    let thinkingHtml = '';
    if (thoughts.trim()) {
      const approxTokens = Math.max(1, Math.round(thoughts.length / 4));
      const durText = m._thinkingMs ? `${(m._thinkingMs / 1000).toFixed(1)}с · ` : '';
      const isThinkingOpen = isStreamingMsg && !text.trim();
      thinkingHtml = `
        <details class="lai-thinking" ${isThinkingOpen ? 'open' : ''}>
          <summary>
            <span class="lai-thinking-title">
              ${isThinkingOpen ? '<span class="spinner-mini"></span>' : ICONS.spark}
              <span>${isThinkingOpen ? 'Размышляет...' : 'Размышления'}</span>
            </span>
            <span class="lai-thinking-meta">${esc(durText)}~${approxTokens} ток.</span>
          </summary>
          <div class="lai-thinking-body">${esc(thoughts)}</div>
        </details>
      `;
    }

    // 2. Tool Call cards (engine) & legacy trace steps (demo)
    let toolsHtml = '';
    if (toolCalls.length) {
      toolsHtml = `<div class="lai-tools-list">${toolCalls.map((tc) => renderToolCallHtml(tc)).join('')}</div>`;
    } else if (legacySteps.length) {
      toolsHtml = `<div class="trace-steps">${legacySteps
        .map(
          (st) =>
            `<div class="trace-step ${st.state === 'done' ? 'done' : st.state === 'active' ? 'active' : ''}"><span class="trace-icon">${
              st.state === 'done'
                ? `<span style="color:var(--cu-green)">${ICONS.check}</span>`
                : st.state === 'active'
                ? '<span class="spinner-mini"></span>'
                : '<span style="width:5px;height:5px;border-radius:50%;background:var(--text-muted)"></span>'
            }</span><span>${esc(st.title || '')}</span></div>`
        )
        .join('')}</div>`;
    }

    // 3. Markdown body or streaming indicator
    let bodyHtml = '';
    if (text.trim()) {
      bodyHtml = `<div class="lai-md">${renderMarkdownSafe(text)}</div>`;
    } else if (isStreamingMsg && !thoughts.trim() && !toolCalls.length && !images.length) {
      bodyHtml = '<div class="lai-typing-dots" aria-label="Генерация ответа"><span></span><span></span><span></span></div>';
    }

    // 4. Generated Images
    let imagesHtml = '';
    if (images.length) {
      imagesHtml = `<div class="lai-images-grid">${images
        .map((img, iIdx) => {
          const url = safeUrl(img.data_url || img.dataUrl || img.url, true);
          const alt = img.alt || 'Сгенерированное изображение';
          const fname = img.filename || `laconio-ai-image-${iIdx + 1}.png`;
          if (!url) {
            if (img.stripped) {
              return `<div class="lai-msg-att-file" title="${esc(alt)}">${ICONS.file}<span class="lai-msg-att-file-name">Изображение очищено из кэша: ${esc(alt)}</span></div>`;
            }
            return '';
          }
          return `
            <div class="lai-gen-image-card">
              <img src="${esc(url)}" alt="${esc(alt)}" data-lai-zoom-img="${esc(url)}" data-lai-zoom-alt="${esc(alt)}" data-lai-zoom-file="${esc(fname)}" loading="lazy" />
              <div class="lai-gen-image-bar">
                <span class="lai-gen-image-alt" title="${esc(alt)}">${esc(alt)}</span>
                <button type="button" class="lai-btn lai-btn-xs" data-lai-dl-img="${esc(url)}" data-lai-dl-name="${esc(fname)}">${ICONS.download} PNG</button>
              </div>
            </div>
          `;
        })
        .join('')}</div>`;
    }

    // 5. Artifacts
    let artifactsHtml = '';
    if (artifacts.length) {
      artifactsHtml = `<div class="lai-artifacts-list">${artifacts
        .map((art, aIdx) => renderArtifactHtml(art, `${msgId}-art-${aIdx}`))
        .join('')}</div>`;
    }

    // 6. CRM Action Chips (100% compatible with app.js click delegation!)
    let actionsHtml = '';
    if (actions.length) {
      actionsHtml = `<div class="agent-result-actions">${actions.map((a) => renderCrmActionChip(a)).join('')}</div>`;
    }

    // 7. Error Callout
    let errHtml = '';
    if (errorMsg) {
      errHtml = `
        <div class="lai-msg-error">
          <span style="display:inline-flex;align-items:center;gap:6px">${ICONS.alert}<span>${esc(errorMsg)}</span></span>
          <button type="button" class="lai-btn lai-btn-xs" data-lai-action="open-settings">Настройки ИИ</button>
        </div>
      `;
    }

    // 8. Usage & Footer Actions
    const usage = m.usage;
    const usageText =
      usage && (usage.input_tokens || usage.output_tokens)
        ? `${usage.input_tokens || 0}→${usage.output_tokens || 0} ток.`
        : '';
    const isSpeaking = uiState.speakingMsgId === msgId;
    const footerHtml = !isStreamingMsg
      ? `
        <div class="lai-msg-footer">
          <div class="lai-msg-actions">
            <button type="button" class="lai-msg-act-btn" data-lai-copy-msg="${esc(msgId)}" title="Копировать ответ">
              ${ICONS.copy}<span>Копировать</span>
            </button>
            <button type="button" class="lai-msg-act-btn ${isSpeaking ? 'is-speaking' : ''}" data-lai-tts-msg="${esc(msgId)}" title="${isSpeaking ? 'Остановить озвучку' : 'Озвучить ответ'}">
              ${ICONS.volume}<span>${isSpeaking ? 'Стоп' : 'Озвучить'}</span>
            </button>
            <button type="button" class="lai-msg-act-btn" data-lai-regen-idx="${idx}" title="Повторить генерацию">
              ${ICONS.refresh}<span>Повторить</span>
            </button>
          </div>
          ${usageText ? `<span class="lai-usage-badge">${esc(usageText)}</span>` : ''}
        </div>
      `
      : '';

    return `
      <article class="lai-msg is-assistant" data-lai-msg-id="${esc(msgId)}">
        <div class="lai-msg-header">
          <div class="lai-msg-header-left">
            <span class="model-badge">${esc(modelName)}</span>
            ${m.modeLabel ? `<span class="lai-msg-mode-tag">${esc(m.modeLabel)}</span>` : ''}
            ${isStreamingMsg ? '<span class="lai-conn-dot is-busy" title="Генерация..."></span>' : ''}
          </div>
          <span class="lai-msg-time">${esc(timeStr)}</span>
        </div>
        ${thinkingHtml}
        ${toolsHtml}
        ${bodyHtml}
        ${imagesHtml}
        ${artifactsHtml}
        ${actionsHtml}
        ${errHtml}
        ${footerHtml}
      </article>
    `;
  }

  function renderUserAttachmentsHtml(attachments) {
    if (!Array.isArray(attachments) || !attachments.length) return '';
    const items = attachments
      .map((att) => {
        const kind = att.kind || (att.mime_type && att.mime_type.startsWith('image/') ? 'image' : att.mime_type && att.mime_type.startsWith('audio/') ? 'audio' : 'document');
        const url = safeUrl(
          att.previewUrl ||
            (att.data_base64 && att.mime_type ? `data:${att.mime_type};base64,${att.data_base64}` : ''),
          true
        );
        if (kind === 'image' && url) {
          return `<img class="lai-msg-att-img" src="${esc(url)}" alt="${esc(att.name || 'Изображение')}" data-lai-zoom-img="${esc(url)}" data-lai-zoom-alt="${esc(att.name || 'Изображение')}" data-lai-zoom-file="${esc(att.name || 'image.png')}" />`;
        }
        if (kind === 'audio') {
          const audioSrc =
            att.previewUrl ||
            (att.data_base64 && att.mime_type ? `data:${att.mime_type};base64,${att.data_base64}` : '');
          return `
            <div class="lai-msg-att-audio">
              ${ICONS.audio}
              ${audioSrc ? `<audio controls preload="metadata" src="${esc(audioSrc)}"></audio>` : `<span>${esc(att.name || 'Аудио')}</span>`}
              ${att.durationSec ? `<span class="lai-att-sub">${formatDuration(att.durationSec)}</span>` : ''}
            </div>
          `;
        }
        return `
          <div class="lai-msg-att-file" title="${esc(att.name || 'Файл')}">
            ${ICONS.file}
            <span class="lai-msg-att-file-name">${esc(att.name || 'Файл')}</span>
          </div>
        `;
      })
      .join('');
    return `<div class="lai-msg-attachments">${items}</div>`;
  }

  function renderToolCallHtml(tc) {
    const name = tc.name || tc.tool || 'tool';
    const label = TOOL_LABELS_RU[name] || name;
    const status = tc.status || (tc.ok === false ? 'error' : tc.result !== undefined ? 'done' : 'running');
    const statusIcon =
      status === 'running'
        ? '<span class="spinner-mini"></span>'
        : status === 'error'
        ? ICONS.alert
        : ICONS.check;

    let argsJson = '';
    if (tc.args !== undefined) {
      try {
        argsJson = typeof tc.args === 'string' ? tc.args : JSON.stringify(tc.args, null, 2);
      } catch (_) {
        argsJson = String(tc.args);
      }
    }

    let resultJson = '';
    if (tc.result !== undefined) {
      try {
        resultJson = typeof tc.result === 'string' ? tc.result : JSON.stringify(tc.result, null, 2);
      } catch (_) {
        resultJson = String(tc.result);
      }
    }

    return `
      <details class="lai-tool-card ${status === 'error' ? 'is-error' : ''}">
        <summary>
          <span class="lai-tool-status is-${esc(status)}">${statusIcon}</span>
          <span class="lai-tool-label">${esc(label)}</span>
          <span class="lai-tool-name">${esc(name)}</span>
        </summary>
        ${tc.summary ? `<div class="lai-tool-summary">${esc(tc.summary)}</div>` : ''}
        <div class="lai-tool-details">
          ${argsJson ? `<div class="lai-tool-json-label">Аргументы</div><pre class="lai-tool-json">${esc(argsJson)}</pre>` : ''}
          ${resultJson ? `<div class="lai-tool-json-label">Результат</div><pre class="lai-tool-json">${esc(resultJson)}</pre>` : ''}
        </div>
      </details>
    `;
  }

  function renderArtifactHtml(art, domId) {
    const title = art.title || 'Артефакт';
    const kind = (art.kind || 'code').toLowerCase();
    const content = String(art.content || '');
    const encoded = encodeURIComponent(content);
    const ext = kind === 'html' ? 'html' : kind === 'markdown' ? 'md' : art.language || 'txt';
    const filename = `${title.replace(/[^a-zA-Z0-9а-яА-Я_-]+/g, '_').slice(0, 40) || 'artifact'}.${ext}`;

    let bodyInner = '';
    if (kind === 'markdown') {
      bodyInner = `<div class="lai-md">${renderMarkdownSafe(content)}</div>`;
    } else if (kind === 'html') {
      bodyInner = `<iframe class="lai-artifact-iframe" sandbox="" srcdoc="${esc(content)}" title="${esc(title)}"></iframe>`;
    } else {
      bodyInner = `<pre><code>${esc(content)}</code></pre>`;
    }

    return `
      <div class="lai-artifact-card" data-lai-artifact="${esc(domId)}">
        <div class="lai-artifact-head">
          <div class="lai-artifact-meta">
            ${ICONS.code}
            <span class="lai-artifact-title" title="${esc(title)}">${esc(title)}</span>
            <span class="lai-artifact-kind">${esc(kind)}</span>
          </div>
          <div class="lai-artifact-ops">
            <button type="button" class="lai-btn lai-btn-xs" data-lai-copy-code="${encoded}">Копировать</button>
            <button type="button" class="lai-btn lai-btn-xs" data-lai-dl-artifact="${encoded}" data-lai-dl-name="${esc(filename)}">${ICONS.download}</button>
            <button type="button" class="lai-btn lai-btn-xs" data-lai-toggle-artifact="${esc(domId)}">Свернуть</button>
          </div>
        </div>
        <div class="lai-artifact-body" id="${esc(domId)}">${bodyInner}</div>
      </div>
    `;
  }

  function renderCrmActionChip(a) {
    if (!a) return '';
    if (a.action === 'gh-ai-action' || a.ghActionId) {
      const cls = a.kind === 'primary' ? 'btn-primary' : a.kind === 'danger' ? 'btn-danger-soft' : '';
      return `<button type="button" class="btn btn-xs ${cls}" data-gh-ai-action="${esc(a.ghActionId || a.id || '')}" data-gh-ai-payload="${esc(JSON.stringify(a.payload || {}))}" data-gh-ai-requires-approval="${a.requiresApproval ? '1' : '0'}">${esc(a.label || 'GitHub')}</button>`;
    }
    if (a.action === 'open-kb') {
      return `<button type="button" class="btn btn-xs btn-primary" data-open-kb="${esc(a.value || '')}">${esc(a.label || 'Открыть БЗ')}</button>`;
    }
    if (a.action === 'open-task') {
      return `<button type="button" class="btn btn-xs btn-success-soft" data-open-task="${esc(a.value || '')}">${esc(a.label || 'Открыть задачу')}</button>`;
    }
    if (a.action === 'open-ssot') {
      return `<button type="button" class="btn btn-xs btn-primary" data-open-ssot="${esc(a.value || '')}">${esc(a.label || 'Открыть объект SSOT')}</button>`;
    }
    if (a.action === 'open-special') {
      return `<button type="button" class="btn btn-xs" data-open-special="${esc(a.value || '')}">${esc(a.label || 'Открыть раздел')}</button>`;
    }
    if (a.action === 'open-settings') {
      return `<button type="button" class="btn btn-xs btn-primary" data-lai-action="open-settings">${esc(a.label || 'Настройки ИИ')}</button>`;
    }
    return `<button type="button" class="btn btn-xs" data-branch-id="${esc(a.value || '')}">${esc(a.label || 'Перейти')}</button>`;
  }

  // --------------------------------------------------------------------------
  // Composer, Attachments, Slash Commands & Voice UI
  // --------------------------------------------------------------------------

  function syncComposerState() {
    const pane = getPane();
    if (!pane) return;
    const input = pane.querySelector('#agent-input');
    const { aiLocked, lockedRoleName, server, activeModel } = uiState.ctx;
    const busy = uiState.streaming || uiState.ctx.agentBusy;

    if (input) {
      input.disabled = aiLocked;
      const srvLabel = (server && (server.shortName || server.name)) || 'Hub Laconio';
      const modLabel = (activeModel && activeModel.name) || 'Gemini';
      input.placeholder = aiLocked
        ? `Недоступно для роли «${lockedRoleName || 'текущей'}»`
        : `Спросите ${modLabel} о ${srvLabel}, введите / для команд или Ctrl+V для скриншота...`;
    }

    const toolbarBtns = pane.querySelectorAll('#lai-attach-btn, #lai-dictate-btn, #lai-record-btn, #lai-image-chip');
    toolbarBtns.forEach((b) => {
      b.disabled = aiLocked || (busy && b.id !== 'lai-expand-btn');
    });

    syncSendButton();
  }

  function syncSendButton() {
    const pane = getPane();
    if (!pane) return;
    const btn = pane.querySelector('#agent-send-btn');
    if (!btn) return;
    const { aiLocked, agentBusy } = uiState.ctx;

    if (uiState.streaming) {
      btn.type = 'button';
      btn.disabled = false;
      btn.classList.add('lai-send-btn-stop');
      btn.innerHTML = `${ICONS.stop} <span>Стоп</span>`;
      btn.title = 'Остановить генерацию';
    } else {
      btn.type = 'submit';
      btn.disabled = aiLocked || Boolean(agentBusy);
      btn.classList.remove('lai-send-btn-stop');
      btn.innerHTML = `${ICONS.send} <span>Отправить</span>`;
      btn.title = 'Отправить (Enter)';
    }
  }

  function autoGrowTextarea(ta) {
    if (!ta) return;
    ta.style.height = 'auto';
    const next = Math.min(160, Math.max(40, ta.scrollHeight));
    ta.style.height = `${next}px`;
  }

  function renderAttachmentsStrip() {
    const pane = getPane();
    if (!pane) return;
    const strip = pane.querySelector('#lai-attachments-strip');
    if (!strip) return;

    if (!uiState.pendingAttachments.length) {
      strip.classList.add('hidden');
      strip.innerHTML = '';
      return;
    }

    strip.classList.remove('hidden');
    strip.innerHTML = uiState.pendingAttachments
      .map((att, idx) => {
        const preview =
          att.kind === 'image' && att.previewUrl
            ? `<img class="lai-att-thumb" src="${esc(att.previewUrl)}" alt="${esc(att.name)}" />`
            : `<span class="lai-att-icon">${att.kind === 'audio' ? ICONS.audio : ICONS.file}</span>`;
        const sub =
          att.kind === 'audio' && att.durationSec
            ? formatDuration(att.durationSec)
            : att.size
            ? formatBytes(att.size)
            : att.kind || 'файл';
        return `
          <div class="lai-att-chip">
            ${preview}
            <div class="lai-att-meta">
              <span class="lai-att-name" title="${esc(att.name)}">${esc(att.name)}</span>
              <span class="lai-att-sub">${esc(sub)}</span>
            </div>
            <button type="button" class="lai-att-remove" data-lai-remove-att="${idx}" title="Удалить вложение" aria-label="Удалить вложение">×</button>
          </div>
        `;
      })
      .join('');
  }

  function renderVoiceBar() {
    const pane = getPane();
    if (!pane) return;
    const bar = pane.querySelector('#lai-voice-bar');
    const dictBtn = pane.querySelector('#lai-dictate-btn');
    const recBtn = pane.querySelector('#lai-record-btn');
    const recTimer = pane.querySelector('#lai-record-timer');

    if (dictBtn) dictBtn.classList.toggle('is-recording', uiState.dictating);
    if (recBtn) recBtn.classList.toggle('is-recording', uiState.recording);
    if (recTimer) {
      recTimer.classList.toggle('hidden', !uiState.recording);
      if (uiState.recording) {
        recTimer.textContent = formatDuration((Date.now() - uiState.recordStartMs) / 1000);
      }
    }

    if (!bar) return;
    if (uiState.dictating) {
      bar.classList.remove('hidden');
      bar.innerHTML = `
        <div class="lai-voice-bar-left">
          <span class="lai-rec-dot"></span>
          <span class="lai-voice-text">${esc(uiState.dictationInterim || 'Слушаю диктовку... говорите')}</span>
        </div>
        <button type="button" class="lai-btn lai-btn-xs" data-lai-action="stop-dictation">Стоп</button>
      `;
    } else if (uiState.recording) {
      const elapsed = formatDuration((Date.now() - uiState.recordStartMs) / 1000);
      bar.classList.remove('hidden');
      bar.innerHTML = `
        <div class="lai-voice-bar-left">
          <span class="lai-rec-dot"></span>
          <span class="lai-voice-text">Запись голосового сообщения · <strong>${elapsed}</strong></span>
        </div>
        <button type="button" class="lai-btn lai-btn-xs lai-btn-primary" data-lai-action="stop-recording">Прикрепить</button>
      `;
    } else {
      bar.classList.add('hidden');
      bar.innerHTML = '';
    }
  }

  function updateSlashPopover() {
    const pane = getPane();
    if (!pane) return;
    const input = pane.querySelector('#agent-input');
    const pop = pane.querySelector('#lai-slash-popover');
    if (!input || !pop) return;

    const val = input.value || '';
    if (!val.startsWith('/') || val.includes('\n') || /\s/.test(val)) {
      closeSlashPopover();
      return;
    }

    const q = val.toLowerCase();
    const matches = SLASH_COMMANDS.filter((c) => c.cmd.startsWith(q));
    if (!matches.length) {
      closeSlashPopover();
      return;
    }

    uiState.slashOpen = true;
    uiState.slashMatches = matches;
    if (uiState.slashSelectedIdx >= matches.length) uiState.slashSelectedIdx = 0;

    pop.classList.remove('hidden');
    pop.innerHTML = matches
      .map(
        (c, idx) => `
          <button type="button" class="lai-slash-item ${idx === uiState.slashSelectedIdx ? 'is-selected' : ''}" data-lai-slash-idx="${idx}" role="option" aria-selected="${idx === uiState.slashSelectedIdx ? 'true' : 'false'}">
            <span class="lai-slash-cmd">${esc(c.cmd)}</span>
            <span class="lai-slash-desc">${esc(c.desc)}</span>
          </button>
        `
      )
      .join('');
  }

  function closeSlashPopover() {
    uiState.slashOpen = false;
    uiState.slashMatches = [];
    uiState.slashSelectedIdx = 0;
    const pane = getPane();
    const pop = pane && pane.querySelector('#lai-slash-popover');
    if (pop) pop.classList.add('hidden');
  }

  function applySlashCommand(item) {
    const pane = getPane();
    const input = pane && pane.querySelector('#agent-input');
    if (!item || !input) return;

    closeSlashPopover();

    if (item.cmd === '/settings') {
      input.value = '';
      autoGrowTextarea(input);
      openSettingsModal();
      return;
    }

    if (item.cmd === '/clear') {
      input.value = '';
      autoGrowTextarea(input);
      createSessionSafe(getActiveServerId(), 'Новый чат');
      renderSessionBar();
      renderFeed({ forceScroll: true });
      notifyToast('Начат новый чат', 'info');
      return;
    }

    input.value = item.insert;
    autoGrowTextarea(input);
    input.focus();
  }

  // --------------------------------------------------------------------------
  // File Reading (Drag & Drop, Clipboard Paste, File Picker)
  // --------------------------------------------------------------------------

  function addFilesToPending(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const remaining = MAX_ATTACHMENTS - uiState.pendingAttachments.length;
    if (remaining <= 0) {
      notifyToast(`Можно прикрепить не более ${MAX_ATTACHMENTS} файлов к одному сообщению`, 'warning');
      return;
    }

    files.slice(0, remaining).forEach((file) => {
      if (file.size > MAX_FILE_BYTES) {
        notifyToast(`Файл «${file.name}» превышает лимит 15 МБ`, 'warning');
        return;
      }

      const mime = file.type || inferMimeFromName(file.name);
      const kind = mime.startsWith('image/')
        ? 'image'
        : mime.startsWith('audio/')
        ? 'audio'
        : mime === 'application/pdf'
        ? 'document'
        : 'text';

      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        const commaIdx = dataUrl.indexOf(',');
        const dataBase64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
        uiState.pendingAttachments.push({
          name: file.name || `clip-${Date.now()}.png`,
          mime_type: mime,
          data_base64: dataBase64,
          kind,
          size: file.size,
          previewUrl: kind === 'image' || kind === 'audio' ? dataUrl : '',
        });
        renderAttachmentsStrip();
      };
      reader.readAsDataURL(file);
    });
  }

  function inferMimeFromName(name) {
    const ext = String(name || '')
      .split('.')
      .pop()
      .toLowerCase();
    const map = {
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      webp: 'image/webp',
      gif: 'image/gif',
      pdf: 'application/pdf',
      mp3: 'audio/mpeg',
      wav: 'audio/wav',
      ogg: 'audio/ogg',
      webm: 'audio/webm',
      json: 'application/json',
      md: 'text/markdown',
      txt: 'text/plain',
      log: 'text/plain',
      js: 'text/javascript',
      ts: 'text/plain',
      py: 'text/x-python',
      java: 'text/x-java-source',
      yml: 'text/yaml',
      yaml: 'text/yaml',
      csv: 'text/csv',
      html: 'text/html',
      css: 'text/css',
    };
    return map[ext] || 'text/plain';
  }

  // --------------------------------------------------------------------------
  // Voice Dictation, Recording & TTS
  // --------------------------------------------------------------------------

  function toggleDictation() {
    const eng = getEngine();
    if (uiState.dictating) {
      if (eng && typeof eng.stopDictation === 'function') eng.stopDictation();
      uiState.dictating = false;
      uiState.dictationInterim = '';
      renderVoiceBar();
      return;
    }

    if (!eng || typeof eng.startDictation !== 'function') {
      notifyToast('Голосовой ввод недоступен в этом браузере', 'warning');
      return;
    }

    const settings = getEngineSettings();
    uiState.dictating = true;
    uiState.dictationInterim = '';
    renderVoiceBar();

    try {
      eng.startDictation({
        lang: settings.voiceLang || 'ru-RU',
        onInterim: (interim) => {
          uiState.dictationInterim = String(interim || '');
          renderVoiceBar();
        },
        onFinal: (finalText) => {
          const pane = getPane();
          const input = pane && pane.querySelector('#agent-input');
          if (input && finalText) {
            const sep = input.value && !/\s$/.test(input.value) ? ' ' : '';
            input.value = `${input.value}${sep}${String(finalText).trim()}`;
            autoGrowTextarea(input);
            input.focus();
          }
          uiState.dictationInterim = '';
          renderVoiceBar();
        },
        onError: (err) => {
          uiState.dictating = false;
          uiState.dictationInterim = '';
          renderVoiceBar();
          notifyToast(`Ошибка диктовки: ${err && err.message ? err.message : String(err || 'нет доступа к микрофону')}`, 'warning');
        },
        onEnd: () => {
          uiState.dictating = false;
          uiState.dictationInterim = '';
          renderVoiceBar();
        },
      });
    } catch (err) {
      uiState.dictating = false;
      renderVoiceBar();
      notifyToast(err.message || 'Не удалось запустить голосовой ввод', 'warning');
    }
  }

  async function toggleAudioRecording() {
    const eng = getEngine();
    if (!eng || typeof eng.startAudioRecording !== 'function' || typeof eng.stopAudioRecording !== 'function') {
      notifyToast('Запись голосовых сообщений недоступна', 'warning');
      return;
    }

    if (uiState.recording) {
      clearInterval(uiState.recordTimerId);
      uiState.recordTimerId = null;
      uiState.recording = false;
      renderVoiceBar();
      try {
        const att = await eng.stopAudioRecording();
        if (att) {
          uiState.pendingAttachments.push(att);
          renderAttachmentsStrip();
        }
      } catch (err) {
        notifyToast(err.message || 'Не удалось сохранить аудиозапись', 'warning');
      }
      return;
    }

    try {
      await eng.startAudioRecording({
        onState: () => {},
      });
      uiState.recording = true;
      uiState.recordStartMs = Date.now();
      renderVoiceBar();
      uiState.recordTimerId = setInterval(() => {
        if (!uiState.recording) {
          clearInterval(uiState.recordTimerId);
          return;
        }
        renderVoiceBar();
      }, 500);
    } catch (err) {
      uiState.recording = false;
      renderVoiceBar();
      notifyToast(err.message || 'Нет доступа к микрофону', 'warning');
    }
  }

  function toggleSpeakMessage(msgId) {
    const eng = getEngine();
    if (uiState.speakingMsgId === msgId) {
      if (eng && typeof eng.stopSpeaking === 'function') eng.stopSpeaking();
      else if (window.speechSynthesis) window.speechSynthesis.cancel();
      uiState.speakingMsgId = null;
      renderFeed({ forceScroll: false });
      return;
    }

    const msg = findMessageById(msgId);
    const text = msg ? String(msg.text || msg.content || '').trim() : '';
    if (!text) return;

    const settings = getEngineSettings();
    uiState.speakingMsgId = msgId;
    renderFeed({ forceScroll: false });

    const onEnd = () => {
      if (uiState.speakingMsgId === msgId) {
        uiState.speakingMsgId = null;
        renderFeed({ forceScroll: false });
      }
    };

    if (eng && typeof eng.speakText === 'function') {
      eng.speakText(text, { lang: settings.voiceLang || 'ru-RU', onEnd });
    } else if (window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text.replace(/[#*`>_]/g, ' '));
        u.lang = settings.voiceLang || 'ru-RU';
        u.onend = onEnd;
        u.onerror = onEnd;
        window.speechSynthesis.speak(u);
      } catch (_) {
        onEnd();
      }
    } else {
      notifyToast('Озвучка (TTS) не поддерживается браузером', 'warning');
      onEnd();
    }
  }

  function findMessageById(msgId) {
    const msgs = getDisplayMessages();
    return msgs.find((m, idx) => (m.id || `msg-${idx}`) === msgId) || null;
  }

  // --------------------------------------------------------------------------
  // Prompt Submission & Streaming Lifecycle
  // --------------------------------------------------------------------------

  async function submitPrompt(rawText, opts) {
    if (!uiState.mounted) mount();
    const o = opts || {};
    if (uiState.ctx.aiLocked) {
      notifyToast(`ИИ-Агент недоступен для роли «${uiState.ctx.lockedRoleName || 'текущей'}»`, 'warning');
      return;
    }

    const text = String(rawText == null ? '' : rawText).trim();
    const attachments = Array.isArray(o.attachments)
      ? o.attachments
      : uiState.pendingAttachments.slice();

    if (!text && !attachments.length) return;

    const serverId = getActiveServerId();

    // Instant client-only slash commands
    if (text === '/settings') {
      openSettingsModal();
      return;
    }
    if (text === '/clear') {
      createSessionSafe(serverId, 'Новый чат');
      renderSessionBar();
      renderFeed({ forceScroll: true });
      notifyToast('Чат очищен — создана новая сессия', 'info');
      return;
    }

    // Clear composer attachments once captured
    if (!o.attachments) {
      uiState.pendingAttachments = [];
      renderAttachmentsStrip();
    }

    // Expand convenience slash prefixes
    let effectivePrompt = text;
    const isImageCmd = /^\/image(\s|$)/i.test(text);
    const imagePrompt = isImageCmd ? text.replace(/^\/image\s*/i, '').trim() : '';

    if (!isImageCmd) {
      if (/^\/task\s+/i.test(text)) {
        effectivePrompt = `Создай задачу в CRM на основе запроса: ${text.replace(/^\/task\s+/i, '').trim()}`;
      } else if (/^\/kb\s+/i.test(text)) {
        effectivePrompt = `Найди в Базе знаний или подготовь статью БЗ по теме: ${text.replace(/^\/kb\s+/i, '').trim()}`;
      } else if (/^\/ticket\s+/i.test(text)) {
        effectivePrompt = `Проверь тикеты или создай новый тикет по запросу: ${text.replace(/^\/ticket\s+/i, '').trim()}`;
      } else if (/^\/summary(\s|$)/i.test(text)) {
        const extra = text.replace(/^\/summary\s*/i, '').trim();
        effectivePrompt = extra
          ? `Сделай сводку по текущему серверу CRM: ${extra}`
          : 'Сделай краткую структурированную сводку по текущему серверу: статус, открытые задачи, тикеты и статьи Базы знаний.';
      }
    }

    const eng = getEngine();
    const configured = isEngineConfigured();

    // If not configured and no attachments and not /image -> delegate to CRM demo fallback if provided
    if (!configured && !attachments.length && !isImageCmd && typeof uiState.ctx.onFallbackPrompt === 'function' && !o.forceEngine) {
      uiState.ctx.onFallbackPrompt(text);
      return;
    }

    // Handle /image command: if configured & engine supports sendMessage, let engine handle & persist it directly;
    // otherwise show a helpful settings card (or fallback to generateImage if sendMessage unavailable).
    if (isImageCmd && (!configured || !eng || typeof eng.sendMessage !== 'function')) {
      await handleImageGeneration(serverId, imagePrompt || 'Футуристичный игровой баннер Hub Laconio');
      return;
    }

    // If engine missing or unconfigured (e.g. attachments sent without key), give helpful guidance
    if (!eng || typeof eng.sendMessage !== 'function' || !configured) {
      const sess = getActiveSessionSafe(serverId);
      if (sess) {
        delete uiState.preferEmptySession[sess.id];
        sess.messages = sess.messages || [];
        sess.messages.push({
          id: 'u-' + Date.now(),
          role: 'user',
          text,
          attachments,
          time: formatTime(Date.now()),
        });
        sess.messages.push({
          id: 'a-' + (Date.now() + 1),
          role: 'assistant',
          modelName: 'Antigravity AI',
          text: 'Для обработки реальных запросов, файлов и генерации изображений подключите **Gemini API-ключ** или **Antigravity SDK** в настройках ИИ.',
          actions: [{ label: 'Подключить Gemini / SDK', action: 'open-settings' }],
          time: formatTime(Date.now()),
        });
        sess.updatedAt = Date.now();
      }
      renderSessionBar();
      renderFeed({ forceScroll: true });
      return;
    }

    // Run live streaming turn through LaconioAIEngine (engine pushes & mutates user + assistant messages in session.messages)
    const session = getActiveSessionSafe(serverId);
    if (session && session.id) {
      delete uiState.preferEmptySession[session.id];
    }

    const activeModel = uiState.ctx.activeModel || { id: 'gemini-4-neon', name: 'Gemini 4 Neon' };
    let thinkingStartMs = 0;

    uiState.streaming = true;
    uiState.liveMsg = null;
    uiState.liveServerId = serverId;
    uiState.liveSessionId = session ? session.id : null;

    syncComposerState();
    emitStatusChange(false);

    try {
      const sendPromise = eng.sendMessage({
        serverId,
        text: isImageCmd ? text : effectivePrompt,
        attachments,
        modelId: activeModel.id,
        modelName: activeModel.name,
        effort: uiState.ctx.activeEffort || 'Medium',
        features: Object.assign({}, uiState.ctx.features || {}),
        onEvent: (ev) => {
          if (!ev) return;
          const type = ev.type || ev.event;
          if (type === 'thought') {
            if (!thinkingStartMs) thinkingStartMs = Date.now();
            const curSess = getActiveSessionSafe(serverId);
            const last = curSess && curSess.messages && curSess.messages[curSess.messages.length - 1];
            if (last && last.role === 'assistant') {
              last._thinkingMs = Date.now() - thinkingStartMs;
            }
          }
          scheduleFeedRender(true);
        },
      });

      // Render immediately so newly pushed user + streaming assistant bubble appear without delay
      renderSessionBar();
      renderFeed({ forceScroll: true });

      await sendPromise;

      uiState.streaming = false;
      uiState.liveMsg = null;
      syncComposerState();
      renderSessionBar();
      renderFeed({ forceScroll: true });
      emitStatusChange(false);
    } catch (err) {
      uiState.streaming = false;
      uiState.liveMsg = null;
      const sessNow = getActiveSessionSafe(serverId);
      const msgsNow = sessNow && Array.isArray(sessNow.messages) ? sessNow.messages : [];
      const lastMsg = msgsNow[msgsNow.length - 1];
      if (lastMsg && lastMsg.role === 'assistant') {
        lastMsg.streaming = false;
        if (!lastMsg.error) {
          lastMsg.error = err && err.message ? err.message : 'Запрос прерван или завершился ошибкой';
        }
      }
      syncComposerState();
      renderSessionBar();
      renderFeed({ forceScroll: true });
      emitStatusChange(false);
    }
  }

  async function handleImageGeneration(serverId, prompt) {
    const eng = getEngine();
    const configured = isEngineConfigured();
    const sess = getActiveSessionSafe(serverId);
    if (sess && sess.id) delete uiState.preferEmptySession[sess.id];

    if (!eng || typeof eng.generateImage !== 'function' || !configured) {
      if (sess) {
        sess.messages = sess.messages || [];
        sess.messages.push({
          id: 'u-' + Date.now(),
          role: 'user',
          text: `/image ${prompt}`,
          time: formatTime(Date.now()),
        });
        sess.messages.push({
          id: 'a-' + (Date.now() + 1),
          role: 'assistant',
          modelName: getEngineSettings().imageModel || 'gemini-2.5-flash-image',
          text: 'Для генерации изображений через `/image` подключите **Gemini API-ключ** или **Antigravity SDK** в настройках ИИ.',
          actions: [{ label: 'Открыть настройки ИИ', action: 'open-settings' }],
          time: formatTime(Date.now()),
        });
      }
      renderSessionBar();
      renderFeed({ forceScroll: true });
      return;
    }

    uiState.streaming = true;
    uiState.liveServerId = serverId;
    uiState.liveSessionId = sess ? sess.id : null;
    uiState.liveMsg = {
      id: 'img-' + Date.now(),
      role: 'assistant',
      modelName: getEngineSettings().imageModel || 'gemini-2.5-flash-image',
      modeLabel: 'Image Gen',
      toolCalls: [{ id: 'tc-img', name: 'generate_image', args: { prompt }, status: 'running' }],
      text: '',
      images: [],
      time: formatTime(Date.now()),
      _streaming: true,
    };

    if (sess) {
      sess.messages = sess.messages || [];
      sess.messages.push({
        id: 'u-' + Date.now(),
        role: 'user',
        text: `/image ${prompt}`,
        time: formatTime(Date.now()),
      });
    }

    syncComposerState();
    emitStatusChange(false);
    renderFeed({ forceScroll: true });

    try {
      const res = await eng.generateImage(prompt);
      const imgObj = {
        data_url: res && (res.data_url || res.dataUrl || res.url),
        alt: (res && res.alt) || prompt,
        filename: `laconio-image-${Date.now()}.png`,
      };
      const doneMsg = {
        id: 'a-' + Date.now(),
        role: 'assistant',
        modelName: getEngineSettings().imageModel || 'gemini-2.5-flash-image',
        modeLabel: 'Image Gen',
        toolCalls: [{ id: 'tc-img', name: 'generate_image', args: { prompt }, status: 'done', summary: 'Изображение готово' }],
        text: `Готово! Изображение по запросу: *${prompt}*`,
        images: imgObj.data_url ? [imgObj] : [],
        time: formatTime(Date.now()),
      };
      if (sess) {
        sess.messages.push(doneMsg);
        sess.updatedAt = Date.now();
      }
      uiState.liveMsg = null;
    } catch (err) {
      const errMsg = {
        id: 'a-' + Date.now(),
        role: 'assistant',
        modelName: getEngineSettings().imageModel || 'gemini-2.5-flash-image',
        toolCalls: [{ id: 'tc-img', name: 'generate_image', args: { prompt }, status: 'error', result: err.message }],
        error: err && err.message ? err.message : 'Не удалось сгенерировать изображение',
        time: formatTime(Date.now()),
      };
      if (sess) sess.messages.push(errMsg);
      uiState.liveMsg = null;
    } finally {
      uiState.streaming = false;
      syncComposerState();
      renderSessionBar();
      renderFeed({ forceScroll: true });
      emitStatusChange(false);
    }
  }

  function handleFormSubmit(e) {
    if (e) {
      if (e._laconioHandled) return true;
      e._laconioHandled = true;
      e.preventDefault();
      e.stopPropagation();
    }

    if (uiState.streaming) {
      cancelStreaming();
      return true;
    }

    const pane = getPane();
    const input = pane && pane.querySelector('#agent-input');
    const text = input ? input.value.trim() : '';
    if (!text && !uiState.pendingAttachments.length) return true;

    closeSlashPopover();
    if (input) {
      input.value = '';
      autoGrowTextarea(input);
    }

    submitPrompt(text);
    return true;
  }

  function cancelStreaming() {
    const eng = getEngine();
    if (eng && typeof eng.cancelActiveTurn === 'function') {
      try {
        eng.cancelActiveTurn();
      } catch (_) {}
    }
    uiState.streaming = false;
    if (uiState.liveMsg) uiState.liveMsg._streaming = false;
    syncComposerState();
    emitStatusChange(false);
    renderFeed({ forceScroll: false });
  }

  function regenerateAt(msgIdx) {
    const msgs = getDisplayMessages();
    let userPrompt = '';
    let userAtts = [];
    for (let i = msgIdx - 1; i >= 0; i -= 1) {
      if (msgs[i] && msgs[i].role === 'user') {
        userPrompt = String(msgs[i].text || msgs[i].content || '');
        userAtts = Array.isArray(msgs[i].attachments) ? msgs[i].attachments : [];
        break;
      }
    }
    if (!userPrompt && !userAtts.length) {
      notifyToast('Не найден исходный запрос для повтора', 'warning');
      return;
    }
    submitPrompt(userPrompt, { attachments: userAtts });
  }

  // --------------------------------------------------------------------------
  // Dedicated AI Settings Modal (#laconio-ai-settings-root)
  // --------------------------------------------------------------------------

  function openSettingsModal() {
    ensureGlobalOverlays();
    uiState.settingsDraft = Object.assign({}, getEngineSettings());
    uiState.settingsShowKey = false;
    uiState.settingsTesting = false;
    uiState.settingsTestResult = null;
    uiState.settingsOpen = true;
    uiState.sessionPopoverOpen = false;
    renderSessionBar();
    renderSettingsModal();
  }

  function closeSettingsModal() {
    uiState.settingsOpen = false;
    const root = document.getElementById('laconio-ai-settings-root');
    if (root) {
      root.classList.add('hidden');
      root.innerHTML = '';
    }
  }

  function syncDraftFromModalDom() {
    const root = document.getElementById('laconio-ai-settings-root');
    if (!root || !uiState.settingsDraft) return uiState.settingsDraft;
    const d = uiState.settingsDraft;
    const val = (sel) => {
      const el = root.querySelector(sel);
      return el ? el.value : undefined;
    };
    const chk = (sel) => {
      const el = root.querySelector(sel);
      return el ? Boolean(el.checked) : undefined;
    };

    const apiKey = val('#lai-set-apikey');
    if (apiKey !== undefined) d.apiKey = apiKey.trim();
    const localUrl = val('#lai-set-local-url');
    if (localUrl !== undefined) d.localBackendUrl = localUrl.trim() || 'http://127.0.0.1:8787';
    const serverUrl = val('#lai-set-server-url');
    if (serverUrl !== undefined) d.serverBackendUrl = serverUrl.trim() || '/api/ai';
    const modelOv = val('#lai-set-model-override');
    if (modelOv !== undefined) d.modelOverride = modelOv.trim();
    const imgMod = val('#lai-set-image-model');
    if (imgMod !== undefined) d.imageModel = imgMod.trim() || 'gemini-2.5-flash-image';
    const sysP = val('#lai-set-system-prompt');
    if (sysP !== undefined) d.systemPrompt = sysP;
    const vLang = val('#lai-set-voice-lang');
    if (vLang !== undefined) d.voiceLang = vLang;

    const crmTools = chk('#lai-set-crm-tools');
    if (crmTools !== undefined) d.enableCrmTools = crmTools;
    const thinking = chk('#lai-set-thinking');
    if (thinking !== undefined) d.enableThinking = thinking;
    const webSearch = chk('#lai-set-web-search');
    if (webSearch !== undefined) d.enableWebSearch = webSearch;
    const autoTts = chk('#lai-set-auto-tts');
    if (autoTts !== undefined) d.autoTts = autoTts;

    return d;
  }

  function renderSettingsModal() {
    const root = document.getElementById('laconio-ai-settings-root');
    if (!root) return;
    if (!uiState.settingsOpen) {
      root.classList.add('hidden');
      return;
    }

    const d = uiState.settingsDraft || getEngineSettings();
    const mode = d.mode || 'gemini-direct';
    const testRes = uiState.settingsTestResult;

    root.classList.remove('hidden');
    root.innerHTML = `
      <div class="lai-modal-card" role="document">
        <div class="lai-modal-head">
          <div>
            <h2 class="lai-modal-title"><span>✦</span><span>Настройки Antigravity AI Studio</span></h2>
            <p class="lai-modal-sub">Режим подключения, API-ключ Gemini, локальный/серверный SDK, инструменты CRM и голос</p>
          </div>
          <button type="button" class="lai-icon-btn" data-lai-modal="close" aria-label="Закрыть">${ICONS.close}</button>
        </div>

        <form id="lai-settings-form" style="display:flex;flex-direction:column;flex:1;min-height:0;overflow:hidden">
          <div class="lai-modal-body">
            <!-- Mode Selector Cards -->
            <div class="lai-field-group">
              <div class="lai-field-label">Режим работы ИИ</div>
              <div class="lai-mode-grid">
                <button type="button" class="lai-mode-card ${mode === 'gemini-direct' ? 'is-selected' : ''}" data-lai-mode-pick="gemini-direct">
                  <div class="lai-mode-card-top">
                    <span class="lai-mode-card-title">Gemini Direct</span>
                    <span class="lai-mode-card-badge">В браузере</span>
                  </div>
                  <span class="lai-mode-card-desc">Прямое подключение к Gemini API без бэкенда — нужен только API-ключ.</span>
                </button>

                <button type="button" class="lai-mode-card ${mode === 'sdk-local' ? 'is-selected' : ''}" data-lai-mode-pick="sdk-local">
                  <div class="lai-mode-card-top">
                    <span class="lai-mode-card-title">Antigravity SDK</span>
                    <span class="lai-mode-card-badge">Локальный ПК</span>
                  </div>
                  <span class="lai-mode-card-desc">Python-сервер на вашем ПК: инструменты SDK, файлы и генерация.</span>
                </button>

                <button type="button" class="lai-mode-card ${mode === 'sdk-server' ? 'is-selected' : ''}" data-lai-mode-pick="sdk-server">
                  <div class="lai-mode-card-top">
                    <span class="lai-mode-card-title">Antigravity SDK</span>
                    <span class="lai-mode-card-badge">Сервер (Docker)</span>
                  </div>
                  <span class="lai-mode-card-desc">Общий серверный прокси /api/ai в Docker для всей команды.</span>
                </button>
              </div>
            </div>

            <!-- API Key -->
            <div class="lai-field-group">
              <div class="lai-field-label-row">
                <label class="lai-field-label" for="lai-set-apikey">
                  Gemini API Key ${mode === 'gemini-direct' ? '(обязателен для Direct)' : '(опционально — если не задан на сервере)'}
                </label>
                <a class="lai-field-link" href="https://aistudio.google.com/app/api-keys" target="_blank" rel="noopener noreferrer">
                  Получить ключ в Google AI Studio ↗
                </a>
              </div>
              <div class="lai-input-row">
                <input
                  id="lai-set-apikey"
                  class="lai-input is-mono"
                  type="${uiState.settingsShowKey ? 'text' : 'password'}"
                  value="${esc(d.apiKey || '')}"
                  placeholder="AIzaSy..."
                  autocomplete="off"
                />
                <button type="button" class="lai-btn" data-lai-modal="toggle-key" title="${uiState.settingsShowKey ? 'Скрыть ключ' : 'Показать ключ'}">
                  ${ICONS.eye}<span>${uiState.settingsShowKey ? 'Скрыть' : 'Показать'}</span>
                </button>
              </div>
              <div class="lai-field-hint">Ключ хранится локально в браузере (localStorage) и передаётся только в выбранный API.</div>
            </div>

            <!-- Backend URLs -->
            <div class="lai-field-grid-2">
              <div class="lai-field-group">
                <label class="lai-field-label" for="lai-set-local-url">
                  URL локального SDK ${mode === 'sdk-local' ? '• активен' : ''}
                </label>
                <input id="lai-set-local-url" class="lai-input is-mono" type="text" value="${esc(d.localBackendUrl || 'http://127.0.0.1:8787')}" placeholder="http://127.0.0.1:8787" />
              </div>
              <div class="lai-field-group">
                <label class="lai-field-label" for="lai-set-server-url">
                  URL серверного SDK (Docker) ${mode === 'sdk-server' ? '• активен' : ''}
                </label>
                <input id="lai-set-server-url" class="lai-input is-mono" type="text" value="${esc(d.serverBackendUrl || '/api/ai')}" placeholder="/api/ai" />
              </div>
            </div>

            <!-- Models -->
            <div class="lai-field-grid-2">
              <div class="lai-field-group">
                <label class="lai-field-label" for="lai-set-model-override">Переопределение модели (опц.)</label>
                <input id="lai-set-model-override" class="lai-input is-mono" type="text" value="${esc(d.modelOverride || '')}" placeholder="Авто (напр. gemini-2.5-pro)" />
              </div>
              <div class="lai-field-group">
                <label class="lai-field-label" for="lai-set-image-model">Модель изображений</label>
                <input id="lai-set-image-model" class="lai-input is-mono" type="text" value="${esc(d.imageModel || 'gemini-2.5-flash-image')}" placeholder="gemini-2.5-flash-image" />
              </div>
            </div>

            <!-- System Prompt -->
            <div class="lai-field-group">
              <div class="lai-field-label-row">
                <label class="lai-field-label" for="lai-set-system-prompt">Системный промпт</label>
                <button type="button" class="lai-btn lai-btn-xs" data-lai-modal="reset-prompt">Сбросить по умолчанию</button>
              </div>
              <textarea id="lai-set-system-prompt" class="lai-textarea" rows="3">${esc(d.systemPrompt || DEFAULT_SYSTEM_PROMPT)}</textarea>
            </div>

            <!-- Feature Toggles & Voice -->
            <div class="lai-toggles-box">
              <label class="lai-toggle-row">
                <div class="lai-toggle-info">
                  <span class="lai-toggle-title">Включить инструменты CRM</span>
                  <span class="lai-toggle-desc">Создание/обновление задач, статей БЗ, тикетов, сообщений в каналы и навигация</span>
                </div>
                <span class="lai-switch">
                  <input type="checkbox" id="lai-set-crm-tools" ${d.enableCrmTools !== false ? 'checked' : ''} />
                  <span class="lai-switch-track"></span>
                </span>
              </label>

              <label class="lai-toggle-row">
                <div class="lai-toggle-info">
                  <span class="lai-toggle-title">Показывать размышления (Thinking)</span>
                  <span class="lai-toggle-desc">Раскрываемый блок хода мыслей модели во время генерации</span>
                </div>
                <span class="lai-switch">
                  <input type="checkbox" id="lai-set-thinking" ${d.enableThinking !== false ? 'checked' : ''} />
                  <span class="lai-switch-track"></span>
                </span>
              </label>

              <label class="lai-toggle-row">
                <div class="lai-toggle-info">
                  <span class="lai-toggle-title">Web Search (Grounding)</span>
                  <span class="lai-toggle-desc">Поиск актуальной информации в Google при ответе</span>
                </div>
                <span class="lai-switch">
                  <input type="checkbox" id="lai-set-web-search" ${d.enableWebSearch ? 'checked' : ''} />
                  <span class="lai-switch-track"></span>
                </span>
              </label>

              <label class="lai-toggle-row">
                <div class="lai-toggle-info">
                  <span class="lai-toggle-title">Авто-озвучка ответов (TTS)</span>
                  <span class="lai-toggle-desc">Автоматически зачитывать новые ответы ИИ голосом</span>
                </div>
                <span class="lai-switch">
                  <input type="checkbox" id="lai-set-auto-tts" ${d.autoTts ? 'checked' : ''} />
                  <span class="lai-switch-track"></span>
                </span>
              </label>

              <div class="lai-toggle-row" style="cursor:default;padding-top:2px">
                <div class="lai-toggle-info">
                  <span class="lai-toggle-title">Язык голоса (диктовка и озвучка)</span>
                </div>
                <select id="lai-set-voice-lang" class="lai-select" style="width:auto;min-width:155px">
                  <option value="ru-RU" ${d.voiceLang === 'ru-RU' ? 'selected' : ''}>Русский (ru-RU)</option>
                  <option value="en-US" ${d.voiceLang === 'en-US' ? 'selected' : ''}>English (en-US)</option>
                  <option value="uk-UA" ${d.voiceLang === 'uk-UA' ? 'selected' : ''}>Українська (uk-UA)</option>
                </select>
              </div>
            </div>

            <!-- Connection Test -->
            <div class="lai-test-row">
              <button type="button" id="lai-test-conn-btn" class="lai-btn" data-lai-modal="test-conn" ${uiState.settingsTesting ? 'disabled' : ''}>
                ${uiState.settingsTesting ? '<span class="spinner-mini"></span><span>Проверка...</span>' : 'Проверить подключение'}
              </button>
              <div class="lai-test-result ${testRes ? (testRes.ok ? 'is-ok' : 'is-err') : 'hidden'}">
                ${testRes ? `<strong>${esc(testRes.ok ? 'Подключено:' : 'Ошибка:')}</strong> ${esc(testRes.message || '')}${testRes.detail ? ` — ${esc(testRes.detail)}` : ''}` : ''}
              </div>
            </div>

            <!-- Collapsible Local SDK Helper -->
            <details class="lai-sdk-helper">
              <summary>
                <span>Как запустить локальный бэкенд Antigravity SDK (Windows / Docker)</span>
                ${ICONS.chevronDown}
              </summary>
              <div class="lai-sdk-helper-body">
                <div><strong>1. Локально на Windows (PowerShell):</strong> откройте папку проекта и запустите скрипт — он создаст окружение, установит зависимости и поднимет сервер на <code>http://127.0.0.1:8787</code>.</div>
                <div class="lai-cmd-row">
                  <code>.\\start-agent-backend.ps1</code>
                  <button type="button" class="lai-btn lai-btn-xs" data-lai-copy-code="${encodeURIComponent('.\\start-agent-backend.ps1')}">Копировать</button>
                </div>
                <div><strong>2. Сервер (Docker Compose):</strong> поднимите CRM + SDK-бэкенд единым стеком с прокси <code>/api/ai</code>.</div>
                <div class="lai-cmd-row">
                  <code>docker compose up -d --build</code>
                  <button type="button" class="lai-btn lai-btn-xs" data-lai-copy-code="${encodeURIComponent('docker compose up -d --build')}">Копировать</button>
                </div>
              </div>
            </details>
          </div>

          <div class="lai-modal-foot">
            <span class="lai-field-hint">Изменения применяются мгновенно ко всем вкладкам и Split-Screen</span>
            <div class="lai-modal-foot-right">
              <button type="button" class="lai-btn" data-lai-modal="close">Отмена</button>
              <button type="submit" class="lai-btn lai-btn-primary">Сохранить настройки</button>
            </div>
          </div>
        </form>
      </div>
    `;
  }

  async function runSettingsConnectionTest() {
    const draft = syncDraftFromModalDom();
    uiState.settingsTesting = true;
    uiState.settingsTestResult = null;
    renderSettingsModal();

    const eng = getEngine();
    try {
      let res;
      if (eng && typeof eng.testConnection === 'function') {
        res = await eng.testConnection(draft);
      } else {
        res = { ok: false, message: 'Движок LaconioAIEngine не загружен' };
      }
      uiState.settingsTestResult = res || { ok: false, message: 'Пустой ответ проверки' };
    } catch (err) {
      uiState.settingsTestResult = {
        ok: false,
        message: (err && err.message) || 'Не удалось выполнить проверку подключения',
      };
    } finally {
      uiState.settingsTesting = false;
      renderSettingsModal();
    }
  }

  function saveSettingsFromModal() {
    const draft = syncDraftFromModalDom();
    const eng = getEngine();
    if (eng && typeof eng.saveSettings === 'function') {
      try {
        eng.saveSettings(draft);
      } catch (err) {
        notifyToast(err.message || 'Не удалось сохранить настройки', 'error');
        return;
      }
    }
    closeSettingsModal();
    renderSessionBar();
    renderFeed({ forceScroll: false });
    emitStatusChange(true);
    notifyToast('Настройки Antigravity AI сохранены', 'success');
  }

  // --------------------------------------------------------------------------
  // Image Lightbox (#laconio-ai-lightbox-root)
  // --------------------------------------------------------------------------

  function openLightbox(url, alt, filename) {
    ensureGlobalOverlays();
    const clean = safeUrl(url, true);
    if (!clean) return;
    uiState.lightbox = {
      url: clean,
      alt: alt || 'Изображение',
      filename: filename || 'laconio-image.png',
    };
    renderLightbox();
  }

  function closeLightbox() {
    uiState.lightbox = null;
    const lb = document.getElementById('laconio-ai-lightbox-root');
    if (lb) {
      lb.classList.add('hidden');
      lb.innerHTML = '';
    }
  }

  function renderLightbox() {
    const lb = document.getElementById('laconio-ai-lightbox-root');
    if (!lb) return;
    if (!uiState.lightbox) {
      lb.classList.add('hidden');
      return;
    }
    const { url, alt, filename } = uiState.lightbox;
    lb.classList.remove('hidden');
    lb.innerHTML = `
      <div class="lai-lightbox-box">
        <img src="${esc(url)}" alt="${esc(alt)}" />
        <div class="lai-lightbox-bar">
          <span class="lai-lightbox-caption" title="${esc(alt)}">${esc(alt)}</span>
          <div class="lai-lightbox-ops">
            <button type="button" class="lai-btn lai-btn-primary" data-lai-dl-img="${esc(url)}" data-lai-dl-name="${esc(filename)}">${ICONS.download} Скачать PNG</button>
            <button type="button" class="lai-btn" data-lai-lightbox="close">Закрыть</button>
          </div>
        </div>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // Event Binding (Scoped to #right-tab-agent + Dedicated Overlays)
  // --------------------------------------------------------------------------

  function bindPaneListeners(pane) {
    // Delegated clicks inside #right-tab-agent (survives reparenting!)
    pane.addEventListener('click', (e) => {
      const target = e.target;

      // Session / topbar actions
      const actEl = target.closest('[data-lai-action]');
      if (actEl) {
        const action = actEl.dataset.laiAction;
        if (action === 'open-settings') {
          e.preventDefault();
          openSettingsModal();
          return;
        }
        if (action === 'toggle-sessions') {
          e.preventDefault();
          uiState.sessionPopoverOpen = !uiState.sessionPopoverOpen;
          renderSessionBar();
          return;
        }
        if (action === 'new-session') {
          e.preventDefault();
          uiState.sessionPopoverOpen = false;
          uiState.renamingSession = false;
          createSessionSafe(getActiveServerId(), 'Новый чат');
          renderSessionBar();
          renderFeed({ forceScroll: true });
          notifyToast('Создан новый чат', 'info');
          return;
        }
        if (action === 'rename-session') {
          e.preventDefault();
          uiState.sessionPopoverOpen = false;
          uiState.renamingSession = !uiState.renamingSession;
          renderSessionBar();
          return;
        }
        if (action === 'cancel-rename') {
          e.preventDefault();
          uiState.renamingSession = false;
          renderSessionBar();
          return;
        }
        if (action === 'delete-session') {
          e.preventDefault();
          const sid = getActiveServerId();
          const active = getActiveSessionSafe(sid);
          if (active) deleteSessionSafe(sid, active.id);
          uiState.sessionPopoverOpen = false;
          uiState.renamingSession = false;
          renderSessionBar();
          renderFeed({ forceScroll: true });
          notifyToast('Чат удалён', 'info');
          return;
        }
        if (action === 'export-md') {
          e.preventDefault();
          const sid = getActiveServerId();
          const active = getActiveSessionSafe(sid);
          const md = exportSessionMarkdownSafe(sid, active && active.id);
          const safeTitle = ((active && active.title) || 'laconio-ai-chat')
            .replace(/[^a-zA-Z0-9а-яА-Я_-]+/g, '_')
            .slice(0, 48);
          downloadFile(md, `${safeTitle || 'chat'}.md`, 'text/markdown;charset=utf-8');
          uiState.sessionPopoverOpen = false;
          renderSessionBar();
          notifyToast('Чат экспортирован в .md', 'success');
          return;
        }
        if (action === 'dismiss-banner') {
          e.preventDefault();
          uiState.bannerDismissed = true;
          renderFeed({ forceScroll: false });
          return;
        }
        if (action === 'stop-dictation') {
          e.preventDefault();
          toggleDictation();
          return;
        }
        if (action === 'stop-recording') {
          e.preventDefault();
          toggleAudioRecording();
          return;
        }
      }

      // Switch session from popover
      const switchBtn = target.closest('[data-lai-switch-session]');
      if (switchBtn) {
        e.preventDefault();
        switchSessionSafe(getActiveServerId(), switchBtn.dataset.laiSwitchSession);
        uiState.sessionPopoverOpen = false;
        uiState.renamingSession = false;
        renderSessionBar();
        renderFeed({ forceScroll: true });
        return;
      }

      // Rename specific session from popover
      const renBtn = target.closest('[data-lai-rename-id]');
      if (renBtn) {
        e.preventDefault();
        switchSessionSafe(getActiveServerId(), renBtn.dataset.laiRenameId);
        uiState.sessionPopoverOpen = false;
        uiState.renamingSession = true;
        renderSessionBar();
        return;
      }

      // Delete specific session from popover
      const delBtn = target.closest('[data-lai-delete-id]');
      if (delBtn) {
        e.preventDefault();
        deleteSessionSafe(getActiveServerId(), delBtn.dataset.laiDeleteId);
        renderSessionBar();
        renderFeed({ forceScroll: true });
        return;
      }

      // Starter chips
      const starterBtn = target.closest('[data-lai-starter]');
      if (starterBtn) {
        e.preventDefault();
        const prompt = starterBtn.dataset.laiStarter || '';
        const input = pane.querySelector('#agent-input');
        if (input) {
          input.value = prompt;
          autoGrowTextarea(input);
          input.focus();
        }
        return;
      }

      const starterScenBtn = target.closest('[data-lai-starter-scenario]');
      if (starterScenBtn) {
        e.preventDefault();
        const scId = starterScenBtn.dataset.laiStarterScenario;
        const hiddenScen = pane.querySelector(`[data-run-scenario="${scId}"]`);
        if (hiddenScen) {
          hiddenScen.click();
        } else {
          submitPrompt('Проверь статус GitHub CI, последние коммиты и открытые Pull Requests');
        }
        return;
      }

      // Code copy buttons
      const copyCodeBtn = target.closest('[data-lai-copy-code]');
      if (copyCodeBtn) {
        e.preventDefault();
        try {
          copyToClipboard(decodeURIComponent(copyCodeBtn.dataset.laiCopyCode || ''), copyCodeBtn);
        } catch (_) {}
        return;
      }

      // Artifact download & collapse
      const dlArtBtn = target.closest('[data-lai-dl-artifact]');
      if (dlArtBtn) {
        e.preventDefault();
        try {
          const text = decodeURIComponent(dlArtBtn.dataset.laiDlArtifact || '');
          downloadFile(text, dlArtBtn.dataset.laiDlName || 'artifact.txt', 'text/plain;charset=utf-8');
        } catch (_) {}
        return;
      }

      const togArtBtn = target.closest('[data-lai-toggle-artifact]');
      if (togArtBtn) {
        e.preventDefault();
        const body = pane.querySelector(`#${CSS.escape(togArtBtn.dataset.laiToggleArtifact)}`);
        if (body) {
          const collapsed = body.classList.toggle('hidden');
          togArtBtn.textContent = collapsed ? 'Развернуть' : 'Свернуть';
        }
        return;
      }

      // Image zoom & download
      const zoomEl = target.closest('[data-lai-zoom-img]');
      if (zoomEl) {
        e.preventDefault();
        openLightbox(zoomEl.dataset.laiZoomImg, zoomEl.dataset.laiZoomAlt, zoomEl.dataset.laiZoomFile);
        return;
      }

      const dlImgBtn = target.closest('[data-lai-dl-img]');
      if (dlImgBtn) {
        e.preventDefault();
        downloadFile(dlImgBtn.dataset.laiDlImg, dlImgBtn.dataset.laiDlName || 'image.png', 'image/png');
        return;
      }

      // Assistant footer actions: Copy, TTS, Regenerate
      const copyMsgBtn = target.closest('[data-lai-copy-msg]');
      if (copyMsgBtn) {
        e.preventDefault();
        const m = findMessageById(copyMsgBtn.dataset.laiCopyMsg);
        if (m) copyToClipboard(m.text || m.content || '', copyMsgBtn.querySelector('span') || copyMsgBtn);
        return;
      }

      const ttsBtn = target.closest('[data-lai-tts-msg]');
      if (ttsBtn) {
        e.preventDefault();
        toggleSpeakMessage(ttsBtn.dataset.laiTtsMsg);
        return;
      }

      const regenBtn = target.closest('[data-lai-regen-idx]');
      if (regenBtn) {
        e.preventDefault();
        regenerateAt(Number(regenBtn.dataset.laiRegenIdx));
        return;
      }

      // Remove pending attachment
      const remAttBtn = target.closest('[data-lai-remove-att]');
      if (remAttBtn) {
        e.preventDefault();
        const idx = Number(remAttBtn.dataset.laiRemoveAtt);
        if (Number.isInteger(idx) && idx >= 0) {
          uiState.pendingAttachments.splice(idx, 1);
          renderAttachmentsStrip();
        }
        return;
      }

      // Slash command click
      const slashItem = target.closest('[data-lai-slash-idx]');
      if (slashItem) {
        e.preventDefault();
        const item = uiState.slashMatches[Number(slashItem.dataset.laiSlashIdx)];
        applySlashCommand(item);
        return;
      }

      // Composer toolbar buttons
      if (target.closest('#lai-attach-btn')) {
        e.preventDefault();
        const fi = pane.querySelector('#lai-file-input');
        if (fi) fi.click();
        return;
      }
      if (target.closest('#lai-dictate-btn')) {
        e.preventDefault();
        toggleDictation();
        return;
      }
      if (target.closest('#lai-record-btn')) {
        e.preventDefault();
        toggleAudioRecording();
        return;
      }
      if (target.closest('#lai-image-chip')) {
        e.preventDefault();
        const inp = pane.querySelector('#agent-input');
        if (inp) {
          if (!inp.value.startsWith('/image')) {
            inp.value = `/image ${inp.value}`.trimStart();
          }
          autoGrowTextarea(inp);
          inp.focus();
        }
        return;
      }
      if (target.closest('#lai-expand-btn')) {
        e.preventDefault();
        if (window.LaconioAISplit && typeof window.LaconioAISplit.toggle === 'function') {
          window.LaconioAISplit.toggle();
        }
        return;
      }
      if (target.closest('#agent-send-btn') && uiState.streaming) {
        e.preventDefault();
        cancelStreaming();
      }
    });

    // Forms inside #right-tab-agent (rename & main composer)
    pane.addEventListener('submit', (e) => {
      if (e.target && e.target.id === 'lai-rename-form') {
        e.preventDefault();
        e.stopPropagation();
        const inp = pane.querySelector('#lai-rename-input');
        const nextTitle = inp ? inp.value.trim() : '';
        if (nextTitle) {
          const sid = getActiveServerId();
          const active = getActiveSessionSafe(sid);
          if (active) renameSessionSafe(sid, active.id, nextTitle);
        }
        uiState.renamingSession = false;
        renderSessionBar();
        return;
      }

      if (e.target && e.target.id === 'agent-form') {
        handleFormSubmit(e);
      }
    });

    // File picker change
    pane.addEventListener('change', (e) => {
      if (e.target && e.target.id === 'lai-file-input') {
        addFilesToPending(e.target.files);
        e.target.value = '';
      }
    });

    // Textarea auto-grow & slash autocomplete
    pane.addEventListener('input', (e) => {
      if (e.target && e.target.id === 'agent-input') {
        autoGrowTextarea(e.target);
        updateSlashPopover();
      }
    });

    // Textarea keyboard: Enter sends, Shift+Enter newline, arrows navigate slash menu
    pane.addEventListener('keydown', (e) => {
      if (!e.target || e.target.id !== 'agent-input') return;

      if (uiState.slashOpen && uiState.slashMatches.length) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          uiState.slashSelectedIdx = (uiState.slashSelectedIdx + 1) % uiState.slashMatches.length;
          updateSlashPopover();
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          uiState.slashSelectedIdx =
            (uiState.slashSelectedIdx - 1 + uiState.slashMatches.length) % uiState.slashMatches.length;
          updateSlashPopover();
          return;
        }
        if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey)) {
          e.preventDefault();
          applySlashCommand(uiState.slashMatches[uiState.slashSelectedIdx]);
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          closeSlashPopover();
          return;
        }
      }

      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        handleFormSubmit(e);
      }
    });

    // Ctrl+V clipboard screenshot/file paste
    pane.addEventListener('paste', (e) => {
      if (!e.target || e.target.id !== 'agent-input') return;
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      const pastedFiles = [];
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (it.kind === 'file') {
          const f = it.getAsFile();
          if (f) pastedFiles.push(f);
        }
      }
      if (pastedFiles.length) {
        e.preventDefault();
        addFilesToPending(pastedFiles);
      }
    });

    // Drag & Drop files onto #right-tab-agent
    pane.addEventListener('dragenter', (e) => {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
      e.preventDefault();
      uiState.dragCounter += 1;
      const ov = pane.querySelector('#lai-drop-overlay');
      if (ov) ov.classList.remove('hidden');
    });

    pane.addEventListener('dragover', (e) => {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    });

    pane.addEventListener('dragleave', () => {
      uiState.dragCounter = Math.max(0, uiState.dragCounter - 1);
      if (uiState.dragCounter === 0) {
        const ov = pane.querySelector('#lai-drop-overlay');
        if (ov) ov.classList.add('hidden');
      }
    });

    pane.addEventListener('drop', (e) => {
      uiState.dragCounter = 0;
      const ov = pane.querySelector('#lai-drop-overlay');
      if (ov) ov.classList.add('hidden');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        e.preventDefault();
        addFilesToPending(e.dataTransfer.files);
      }
    });
  }

  let globalBound = false;
  function bindGlobalListeners() {
    if (globalBound) return;
    globalBound = true;

    // Dedicated AI Settings modal interactions
    document.addEventListener('click', (e) => {
      const settingsRoot = document.getElementById('laconio-ai-settings-root');
      if (settingsRoot && !settingsRoot.classList.contains('hidden')) {
        if (e.target === settingsRoot) {
          closeSettingsModal();
          return;
        }
        if (settingsRoot.contains(e.target)) {
          const modeBtn = e.target.closest('[data-lai-mode-pick]');
          if (modeBtn) {
            e.preventDefault();
            syncDraftFromModalDom();
            uiState.settingsDraft.mode = modeBtn.dataset.laiModePick;
            uiState.settingsTestResult = null;
            renderSettingsModal();
            return;
          }
          const modalAct = e.target.closest('[data-lai-modal]');
          if (modalAct) {
            e.preventDefault();
            const act = modalAct.dataset.laiModal;
            if (act === 'close') closeSettingsModal();
            else if (act === 'toggle-key') {
              syncDraftFromModalDom();
              uiState.settingsShowKey = !uiState.settingsShowKey;
              renderSettingsModal();
            } else if (act === 'reset-prompt') {
              syncDraftFromModalDom();
              uiState.settingsDraft.systemPrompt = DEFAULT_SYSTEM_PROMPT;
              renderSettingsModal();
            } else if (act === 'test-conn') {
              runSettingsConnectionTest();
            }
            return;
          }
          const copyBtn = e.target.closest('[data-lai-copy-code]');
          if (copyBtn) {
            e.preventDefault();
            try {
              copyToClipboard(decodeURIComponent(copyBtn.dataset.laiCopyCode || ''), copyBtn);
            } catch (_) {}
            return;
          }
        }
      }

      // Image Lightbox interactions
      const lbRoot = document.getElementById('laconio-ai-lightbox-root');
      if (lbRoot && !lbRoot.classList.contains('hidden')) {
        if (e.target === lbRoot || e.target.closest('[data-lai-lightbox="close"]')) {
          closeLightbox();
          return;
        }
        const dlBtn = e.target.closest('[data-lai-dl-img]');
        if (dlBtn && lbRoot.contains(dlBtn)) {
          e.preventDefault();
          downloadFile(dlBtn.dataset.laiDlImg, dlBtn.dataset.laiDlName || 'image.png', 'image/png');
          return;
        }
      }

      // Close session switcher popover on outside click
      if (uiState.sessionPopoverOpen) {
        if (!e.target.closest('.lai-session-anchor')) {
          uiState.sessionPopoverOpen = false;
          renderSessionBar();
        }
      }

      // Close slash popover on outside click
      if (uiState.slashOpen) {
        if (!e.target.closest('#lai-slash-popover') && !e.target.closest('#agent-input')) {
          closeSlashPopover();
        }
      }
    });

    // Settings form submit
    document.addEventListener('submit', (e) => {
      if (e.target && e.target.id === 'lai-settings-form') {
        e.preventDefault();
        e.stopPropagation();
        saveSettingsFromModal();
      }
    });

    // Escape closes Lightbox or Settings Modal cleanly
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (uiState.lightbox) {
        e.stopPropagation();
        closeLightbox();
        return;
      }
      if (uiState.settingsOpen) {
        e.stopPropagation();
        closeSettingsModal();
        return;
      }
      if (uiState.sessionPopoverOpen) {
        uiState.sessionPopoverOpen = false;
        renderSessionBar();
      }
    });

    // React to Split/Full-Screen layout changes so session bar stays responsive
    window.addEventListener('laconio:ai-split-change', () => {
      emitStatusChange(true);
    });

    // Keep top status pill synced when engine updates connection status externally
    window.addEventListener('laconio:ai-status-change', (ev) => {
      if (ev && ev.detail && ev.detail._fromUI) return;
      if (uiState.mounted && !uiState.renamingSession) {
        renderSessionBar();
      }
    });
  }

  // --------------------------------------------------------------------------
  // Expose Public API
  // --------------------------------------------------------------------------

  window.LaconioAIUI = {
    mount,
    render,
    submitPrompt,
    handleFormSubmit,
    openSettingsModal,
    closeSettingsModal,
    getStatusSummary,
    isMounted: () => uiState.mounted,
    hasPendingAttachments: () => uiState.pendingAttachments.length > 0,
  };
})();
