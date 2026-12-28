/* ==========================================================================
   Hub Laconio — Server Operations Report, Control Console & Email Alerts
   Module: server-ops.js (v0.42.0)
   Exposes window.LaconioServerOps:
     { render, destroy, getServerState, recordSystemEvent,
       notifyBackupEvent, ingestConsoleLog, openNotifyModal }
   ========================================================================== */
(function (globalScope) {
  'use strict';

  const STORAGE_PREFIX = 'crm_laconio_server_ops_v1:';
  const MAX_EVENTS_PER_SERVER = 180;
  const MAX_CMD_HISTORY = 40;
  const MAX_EMAIL_OUTBOX = 60;
  const MODAL_ID = 'sops-notify-modal-backdrop';

  // Data-driven event categories (add future categories here as 1 item)
  const EVENT_CATEGORIES = [
    {
      id: 'power_lifecycle',
      label: 'Питание и рестарты',
      desc: 'Включение, остановка, перезапуск, техработы и выход в онлайн',
      defaultOn: true
    },
    {
      id: 'crash_freeze',
      label: 'Зависания и сбои (Watchdog)',
      desc: 'Зависания главного потока, падения и авто-восстановление («ожил»)',
      defaultOn: true
    },
    {
      id: 'performance_warn',
      label: 'Просадки TPS / MSPT / RAM',
      desc: 'Предупреждения о падении тикрейта, памяти и перегрузке чанков',
      defaultOn: true
    },
    {
      id: 'backups',
      label: 'Авто и ручные бэкапы',
      desc: 'Завершение автоматических, ручных и аварийных снимков сервера',
      defaultOn: true
    },
    {
      id: 'backlog_queue',
      label: 'Бэклоги и очереди',
      desc: 'Накопление задач сохранения, очередей I/O и таймауты плагинов',
      defaultOn: true
    },
    {
      id: 'console_commands',
      label: 'Команды консоли',
      desc: 'Аудит команд, введённых администраторами и разработчиками',
      defaultOn: false
    },
    {
      id: 'mcp_git_sync',
      label: 'MCP, Git и плагины',
      desc: 'Алерты Antigravity MCP, синхронизация репозитория и hot-reload',
      defaultOn: false
    }
  ];

  const CATEGORY_MAP = Object.fromEntries(EVENT_CATEGORIES.map((c) => [c.id, c]));

  const STATUS_META = {
    online: { label: 'Работает', shortLabel: 'Online', tone: 'ok', dotColor: '#22c55e' },
    starting: { label: 'Запускается…', shortLabel: 'Starting', tone: 'info', dotColor: '#3b82f6' },
    restarting: { label: 'Перезапуск…', shortLabel: 'Restarting', tone: 'warn', dotColor: '#f59e0b' },
    stopping: { label: 'Остановка…', shortLabel: 'Stopping', tone: 'warn', dotColor: '#f59e0b' },
    offline: { label: 'Отключён', shortLabel: 'Offline', tone: 'err', dotColor: '#ef4444' },
    frozen: { label: 'Завис · Watchdog', shortLabel: 'Frozen', tone: 'err', dotColor: '#ef4444' },
    degraded: { label: 'Просадка TPS', shortLabel: 'Degraded', tone: 'warn', dotColor: '#f59e0b' },
    maintenance: { label: 'Техработы', shortLabel: 'Maintenance', tone: 'muted', dotColor: '#f59e0b' }
  };

  const SEVERITY_RANK = { info: 0, warn: 1, critical: 2 };

  const FILTER_TABS = [
    { id: 'all', label: 'Все' },
    { id: 'status', label: 'Статус и сбои' },
    { id: 'power', label: 'Управление' },
    { id: 'backups', label: 'Бэкапы' },
    { id: 'backlog', label: 'Бэклоги' },
    { id: 'cmd', label: 'Команды' },
    { id: 'warn', label: 'WARN/ERR' },
    { id: 'mcp_git', label: 'MCP/GIT' }
  ];

  const QUICK_COMMANDS = [
    '/tps',
    '/list',
    '/save-all',
    '/backup',
    '/plugins',
    '/gc',
    '/reload',
    '/help'
  ];

  const LEVEL_LABELS = {
    INFO: 'Инфо',
    WARN: 'Внимание',
    ERR: 'Ошибка',
    CRITICAL: 'Критично',
    WATCHDOG: 'Watchdog',
    POWER: 'Питание',
    STATUS: 'Статус',
    BACKUP: 'Бэкап',
    BACKLOG: 'Бэклог',
    CMD: 'Команда',
    MCP: 'MCP',
    GIT: 'Git'
  };

  // Runtime UI state
  const ui = {
    container: null,
    ctx: null,
    accountId: 'default',
    store: null,
    filter: 'all',
    search: '',
    simMenuOpen: false,
    confirmStop: false,
    cmdDraft: '',
    cmdHistoryIdx: -1,
    modalOpen: false,
    modalTab: 'config', // 'config' | 'outbox'
    expandedEmailId: null,
    draftSub: null,
    activeTimers: new Map(), // serverId -> timeout[]
    lastVaultBackupIds: new Set(),
    boundDocClick: null,
    boundEscKey: null,
    boundResize: null,
    draggingScrollbar: false,
    pendingRenderAfterDrag: false
  };

  // =========================================================================
  // Icons & Formatting Utilities
  // =========================================================================
  const SVG_PATHS = {
    power: '<path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path><line x1="12" y1="2" x2="12" y2="12"></line>',
    restart: '<polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>',
    stop: '<rect x="5" y="5" width="14" height="14" rx="2"></rect>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"></rect><polyline points="22,6 12,13 2,6"></polyline>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line>',
    trash: '<polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>',
    close: '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>',
    check: '<polyline points="20 6 9 17 4 12"></polyline>',
    terminal: '<polyline points="4 17 10 11 4 5"></polyline><line x1="12" y1="19" x2="20" y2="19"></line>',
    flask: '<path d="M9 3h6"></path><path d="M10 3v6l-5 9a2 2 0 0 0 1.74 3h10.52A2 2 0 0 0 19 18l-5-9V3"></path>',
    chevronDown: '<polyline points="6 9 12 15 18 9"></polyline>',
    arrowUp: '<line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline>',
    arrowDown: '<line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline>',
    search: '<circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>',
    send: '<line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>'
  };

  function icon(name, size) {
    const s = size || 13;
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SVG_PATHS[name] || SVG_PATHS.terminal}</svg>`;
  }

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatClock(ts) {
    const d = new Date(ts || Date.now());
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  }

  function formatDateTime(ts) {
    const d = new Date(ts || Date.now());
    return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)} ${formatClock(ts)}`;
  }

  function formatRelativeShort(ts) {
    if (!ts) return '—';
    const diff = Math.max(0, Date.now() - Number(ts));
    if (diff < 60 * 1000) return 'только что';
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins} мин назад`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} ч назад`;
    const days = Math.floor(hours / 24);
    return `${days} д назад`;
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  // =========================================================================
  // Storage & Default Seeding
  // =========================================================================
  function getStorageKey(accountId) {
    return `${STORAGE_PREFIX}${accountId || ui.accountId || 'default'}`;
  }

  function loadStore(accountId) {
    const acc = accountId || ui.accountId || 'default';
    if (ui.store && ui.accountId === acc) return ui.store;
    ui.accountId = acc;
    let parsed = null;
    try {
      const raw = globalScope.localStorage.getItem(getStorageKey(acc));
      if (raw) parsed = JSON.parse(raw);
    } catch (_) {
      parsed = null;
    }
    ui.store = {
      servers: parsed && parsed.servers && typeof parsed.servers === 'object' ? parsed.servers : {},
      subscriptions: parsed && parsed.subscriptions && typeof parsed.subscriptions === 'object' ? parsed.subscriptions : {},
      emailOutbox: parsed && Array.isArray(parsed.emailOutbox) ? parsed.emailOutbox.slice(0, MAX_EMAIL_OUTBOX) : []
    };
    return ui.store;
  }

  function saveStore() {
    if (!ui.store) return;
    try {
      globalScope.localStorage.setItem(getStorageKey(ui.accountId), JSON.stringify(ui.store));
    } catch (_) {}
  }

  function findServerById(serverId) {
    if (ui.ctx && ui.ctx.server && ui.ctx.server.id === serverId) return ui.ctx.server;
    const list = (ui.ctx && Array.isArray(ui.ctx.servers) && ui.ctx.servers) ||
      (globalScope.LaconioApp && typeof globalScope.LaconioApp.getContext === 'function'
        ? (globalScope.LaconioApp.getContext() || {}).servers || []
        : []);
    return list.find((s) => s.id === serverId) || null;
  }

  function getActorInfo(custom) {
    if (custom && custom.name) return custom;
    const u = (ui.ctx && ui.ctx.user) || null;
    const r = (ui.ctx && ui.ctx.role) || null;
    if (u) {
      return {
        id: u.id || 'user',
        name: u.name || u.username || 'Пользователь',
        badge: (r && (r.badge || r.name)) || '',
        isSystem: false
      };
    }
    return { id: 'system', name: 'Система', badge: 'SYS', isSystem: true };
  }

  function hasPerm(permId) {
    if (ui.ctx && typeof ui.ctx.hasRolePerm === 'function') {
      return Boolean(ui.ctx.hasRolePerm(permId));
    }
    return true;
  }

  function inferCategoryFromLegacyLog(lg) {
    const lvl = String((lg && lg.level) || '').toUpperCase();
    const msg = String((lg && lg.message) || '').toLowerCase();
    if (lvl === 'MCP' || lvl === 'GIT') return 'mcp_git_sync';
    if (msg.includes('бэкап') || msg.includes('backup') || msg.includes('снимок')) return 'backups';
    if (msg.includes('бэклог') || msg.includes('очеред') || msg.includes('backlog')) return 'backlog_queue';
    if (lvl === 'WARN' || lvl === 'ERR') return 'performance_warn';
    return 'mcp_git_sync';
  }

  function buildSeedEventsForServer(srv) {
    const now = Date.now();
    const sName = (srv && (srv.shortName || srv.name)) || 'Сервер';
    const seed = [
      {
        id: uid('ev'),
        ts: now - 4 * 60 * 1000,
        time: formatClock(now - 4 * 60 * 1000),
        level: 'BACKUP',
        category: 'backups',
        severity: 'info',
        source: 'AutoBackup',
        actor: { name: 'Авто-планировщик', badge: 'SYS', isSystem: true },
        title: 'Автоматический бэкап завершён',
        message: `Автоматический бэкап «${sName}» успешно сохранён (142.8 MB · 3.4 сек · 0 ошибок).`,
        detail: 'Расписание: каждые 30 мин · Следующий запуск через 26 мин · Хранилище: IndexedDB / локальный том.',
        emailed: false
      },
      {
        id: uid('ev'),
        ts: now - 22 * 60 * 1000,
        time: formatClock(now - 22 * 60 * 1000),
        level: 'BACKLOG',
        category: 'backlog_queue',
        severity: 'warn',
        source: 'ChunkIO',
        actor: { name: 'Система', badge: 'SYS', isSystem: true },
        title: 'Рост бэклога очереди сохранения',
        message: 'Бэклог записи чанков временно вырос до 68 операций — очередь разобрана за 1.9 сек.',
        detail: 'Текущая глубина очереди: 3 операции (норма < 25).',
        emailed: false
      },
      {
        id: uid('ev'),
        ts: now - 58 * 60 * 1000,
        time: formatClock(now - 58 * 60 * 1000),
        level: 'STATUS',
        category: 'crash_freeze',
        severity: 'info',
        source: 'Watchdog',
        actor: { name: 'Watchdog', badge: 'SYS', isSystem: true },
        title: 'Сервер ожил и стабилен',
        message: 'Короткий фриз тика (2.1 сек) снят автоматически — сервер снова отвечает, TPS 19.86.',
        detail: 'Причина: пик выгрузки инвентарей в активном чанке · Падений не зафиксировано.',
        emailed: false
      },
      {
        id: uid('ev'),
        ts: now - 95 * 60 * 1000,
        time: formatClock(now - 95 * 60 * 1000),
        level: 'POWER',
        category: 'power_lifecycle',
        severity: 'info',
        source: 'Control',
        actor: { name: 'Алексей Волков', badge: 'OWNER', isSystem: false },
        title: 'Плановый перезапуск сервера',
        message: 'Инициирован и успешно завершён плановый перезапуск сервера после обновления конфигов.',
        detail: 'Простой: 14 сек · Все миры и профили игроков сохранены перед остановкой.',
        emailed: false
      }
    ];

    const legacy = (srv && srv.serverAnalytics && Array.isArray(srv.serverAnalytics.consoleLogs))
      ? srv.serverAnalytics.consoleLogs
      : [];
    const mappedLegacy = legacy.map((lg, idx) => ({
      id: uid(`leg${idx}`),
      ts: now - (120 + idx * 14) * 60 * 1000,
      time: lg.time || formatClock(now - (120 + idx * 14) * 60 * 1000),
      level: String(lg.level || 'INFO').toUpperCase(),
      category: inferCategoryFromLegacyLog(lg),
      severity: lg.level === 'ERR' ? 'critical' : lg.level === 'WARN' ? 'warn' : 'info',
      source: lg.source || 'Paper',
      actor: { name: lg.level === 'GIT' || lg.level === 'MCP' ? 'Интеграция' : 'Система', badge: 'SYS', isSystem: true },
      title: `[${lg.source || 'Paper'}] ${String(lg.message || '').slice(0, 56)}`,
      message: lg.message || '',
      detail: '',
      emailed: false
    }));

    return [...seed, ...mappedLegacy].slice(0, MAX_EVENTS_PER_SERVER);
  }

  function ensureServerRuntime(serverId) {
    const store = loadStore();
    if (!store.servers[serverId]) {
      const srv = findServerById(serverId);
      store.servers[serverId] = {
        status: 'online',
        lastTransitionAt: Date.now() - 95 * 60 * 1000,
        lastIncident: null,
        lastBackupAt: Date.now() - 4 * 60 * 1000,
        lastBackupLabel: 'Авто-бэкап · 142.8 MB',
        backlogDepth: 3,
        maintenanceReason: '',
        tpsOverride: null,
        msptOverride: null,
        playersOverride: null,
        events: buildSeedEventsForServer(srv),
        cmdHistory: []
      };
      saveStore();
    }
    const rt = store.servers[serverId];
    if (!Array.isArray(rt.events)) rt.events = [];
    if (!Array.isArray(rt.cmdHistory)) rt.cmdHistory = [];
    if (!STATUS_META[rt.status]) rt.status = 'online';
    return rt;
  }

  function buildDefaultCategories() {
    const obj = {};
    for (const c of EVENT_CATEGORIES) obj[c.id] = Boolean(c.defaultOn);
    return obj;
  }

  function getSubscription(serverId) {
    const store = loadStore();
    const globalSub = store.subscriptions['*'];
    const srvSub = store.subscriptions[serverId];
    const baseEmail = (ui.ctx && ui.ctx.userEmail) || '';
    if (srvSub && srvSub.enabled !== undefined) return normalizeSub(srvSub, baseEmail, 'server');
    if (globalSub && globalSub.enabled) return normalizeSub(globalSub, baseEmail, 'all');
    return normalizeSub(srvSub || globalSub || null, baseEmail, 'server');
  }

  function normalizeSub(raw, fallbackEmail, defaultScope) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const cats = Object.assign(buildDefaultCategories(), r.categories && typeof r.categories === 'object' ? r.categories : {});
    return {
      enabled: Boolean(r.enabled),
      scope: r.scope === 'all' ? 'all' : defaultScope || 'server',
      email: typeof r.email === 'string' && r.email.trim() ? r.email.trim() : (fallbackEmail || 'admin@laconio.me'),
      deliveryMode: ['instant', 'critical_instant', 'digest_hourly', 'digest_daily'].includes(r.deliveryMode)
        ? r.deliveryMode
        : 'instant',
      minSeverity: ['info', 'warn', 'critical'].includes(r.minSeverity) ? r.minSeverity : 'warn',
      duplicateToInbox: r.duplicateToInbox !== false,
      categories: cats,
      keywords: typeof r.keywords === 'string' ? r.keywords : ''
    };
  }

  function countEnabledCategories(sub) {
    if (!sub || !sub.categories) return 0;
    return EVENT_CATEGORIES.filter((c) => sub.categories[c.id]).length;
  }

  function getMatchingSubscriptionForEvent(serverId) {
    const store = loadStore();
    const srvSub = store.subscriptions[serverId];
    const globSub = store.subscriptions['*'];
    if (srvSub && srvSub.enabled) return srvSub;
    if (globSub && globSub.enabled) return globSub;
    return null;
  }

  // =========================================================================
  // Email Notification Dispatch & Inbox Bridge
  // =========================================================================
  function evaluateAndDispatchNotifications(serverId, evt) {
    const sub = getMatchingSubscriptionForEvent(serverId);
    if (!sub || !sub.enabled) return false;
    if (!sub.email || !sub.email.trim()) return false;

    const catOn = Boolean(sub.categories && sub.categories[evt.category]);
    if (!catOn) return false;

    const evRank = SEVERITY_RANK[evt.severity] ?? 0;
    const minRank = SEVERITY_RANK[sub.minSeverity] ?? 0;
    if (evRank < minRank) return false;

    const kwRaw = String(sub.keywords || '').trim();
    if (kwRaw) {
      const kws = kwRaw.split(',').map((k) => k.trim().toLowerCase()).filter(Boolean);
      if (kws.length) {
        const hay = `${evt.title || ''} ${evt.message || ''} ${evt.detail || ''} ${evt.source || ''}`.toLowerCase();
        if (!kws.some((k) => hay.includes(k))) return false;
      }
    }

    const srv = findServerById(serverId);
    const srvName = (srv && (srv.shortName || srv.name)) || serverId;
    const catMeta = CATEGORY_MAP[evt.category] || { label: evt.category || 'Система' };
    const isImmediate =
      sub.deliveryMode === 'instant' ||
      (sub.deliveryMode === 'critical_instant' && evt.severity === 'critical');

    const deliveryStatus = isImmediate ? 'Отправлено · SMTP-симуляция' : 'Поставлено в дайджест';
    const subjectPrefix = evt.severity === 'critical' ? '[CRITICAL]' : evt.severity === 'warn' ? '[WARN]' : '[INFO]';
    const subject = `${subjectPrefix} ${srvName}: ${evt.title || evt.message.slice(0, 64)}`;
    const rt = ensureServerRuntime(serverId);
    const stMeta = STATUS_META[rt.status] || STATUS_META.online;
    const actorText = evt.actor ? `${evt.actor.name}${evt.actor.badge ? ` (${evt.actor.badge})` : ''}` : 'Система';

    const bodyText = [
      `Сервер: ${srvName} (${(srv && srv.serverStatus && srv.serverStatus.host) || serverId})`,
      `Текущий статус: ${stMeta.label}`,
      `Категория: ${catMeta.label}`,
      `Уровень: ${String(evt.level || evt.severity || 'INFO').toUpperCase()}`,
      `Источник: ${evt.source || 'ServerOps'}`,
      `Инициатор: ${actorText}`,
      `Время: ${formatDateTime(evt.ts)}`,
      '',
      `Сообщение:`,
      evt.message || '',
      evt.detail ? `\nДетали:\n${evt.detail}` : '',
      '',
      `—`,
      `Hub Laconio Server Monitor (локальная SMTP-симуляция, без реальной отправки)`
    ].filter((l) => l !== null).join('\n');

    const emailRec = {
      id: uid('mail'),
      ts: Date.now(),
      to: sub.email.trim(),
      from: 'Hub Laconio Monitor <noreply@laconio.me>',
      subject,
      serverId,
      serverName: srvName,
      category: evt.category,
      categoryLabel: catMeta.label,
      severity: evt.severity || 'info',
      deliveryStatus,
      isImmediate,
      bodyText
    };

    const store = loadStore();
    store.emailOutbox.unshift(emailRec);
    if (store.emailOutbox.length > MAX_EMAIL_OUTBOX) {
      store.emailOutbox = store.emailOutbox.slice(0, MAX_EMAIL_OUTBOX);
    }
    evt.emailed = true;
    saveStore();

    // Optional Inbox bridge
    if (sub.duplicateToInbox !== false && globalScope.LaconioInbox && typeof globalScope.LaconioInbox.recordEvent === 'function') {
      try {
        globalScope.LaconioInbox.recordEvent({
          kind: 'server_ops',
          source: 'server_ops',
          type: 'server_ops',
          serverId,
          title: `${srvName}: ${evt.title || catMeta.label}`,
          text: `${evt.message}${evt.actor && !evt.actor.isSystem ? ` · Инициатор: ${evt.actor.name}` : ''}`,
          severity: evt.severity === 'critical' ? 'error' : evt.severity === 'warn' ? 'warn' : 'info',
          actorName: (evt.actor && evt.actor.name) || 'Система',
          category: evt.category,
          silent: true
        });
      } catch (_) {}
    }

    // Show toast with quick jump to email preview
    if (ui.ctx && typeof ui.ctx.showToast === 'function' && isImmediate) {
      ui.ctx.showToast(
        `Уведомление отправлено на ${emailRec.to}: ${(evt.title || evt.message).slice(0, 56)}`,
        evt.severity === 'critical' ? 'warning' : 'info',
        'Письмо →',
        () => openNotifyModal('outbox', emailRec.id)
      );
    }

    return true;
  }

  // =========================================================================
  // Core Public Event & State API
  // =========================================================================
  function getServerState(serverId) {
    const rt = ensureServerRuntime(serverId);
    const meta = STATUS_META[rt.status] || STATUS_META.online;
    const unreadAlertsCount = rt.events.filter((e) => e.severity === 'critical' || e.severity === 'warn').slice(0, 10).length;
    return {
      status: rt.status,
      statusLabel: meta.label,
      statusShortLabel: meta.shortLabel,
      statusTone: meta.tone,
      dotColor: meta.dotColor,
      lastIncident: rt.lastIncident,
      lastBackupAt: rt.lastBackupAt,
      lastBackupLabel: rt.lastBackupLabel,
      backlogDepth: rt.backlogDepth,
      maintenanceReason: rt.maintenanceReason,
      tpsOverride: rt.tpsOverride,
      msptOverride: rt.msptOverride,
      playersOverride: rt.playersOverride,
      unreadAlertsCount
    };
  }

  function clearServerTimers(serverId) {
    const list = ui.activeTimers.get(serverId);
    if (list && list.length) {
      for (const id of list) clearTimeout(id);
    }
    ui.activeTimers.set(serverId, []);
  }

  function scheduleServerTimer(serverId, fn, ms) {
    const list = ui.activeTimers.get(serverId) || [];
    const tid = setTimeout(() => {
      const cur = ui.activeTimers.get(serverId) || [];
      ui.activeTimers.set(serverId, cur.filter((x) => x !== tid));
      fn();
    }, ms);
    list.push(tid);
    ui.activeTimers.set(serverId, list);
  }

  function notifyHostStatusChange(serverId) {
    if (ui.ctx && typeof ui.ctx.onStatusChange === 'function') {
      try { ui.ctx.onStatusChange(serverId, getServerState(serverId)); } catch (_) {}
    }
  }

  function recordSystemEvent(serverId, eventObj) {
    if (!serverId || !eventObj) return null;
    const rt = ensureServerRuntime(serverId);
    const ts = eventObj.ts || Date.now();
    const level = String(eventObj.level || 'INFO').toUpperCase();
    const severity = eventObj.severity ||
      (level === 'ERR' || level === 'CRITICAL' || level === 'WATCHDOG' ? 'critical'
        : level === 'WARN' || level === 'BACKLOG' ? 'warn'
          : 'info');

    const evt = {
      id: eventObj.id || uid('ev'),
      ts,
      time: eventObj.time || formatClock(ts),
      level,
      category: CATEGORY_MAP[eventObj.category] ? eventObj.category : 'mcp_git_sync',
      severity,
      source: String(eventObj.source || 'ServerOps'),
      actor: getActorInfo(eventObj.actor),
      title: String(eventObj.title || ''),
      message: String(eventObj.message || ''),
      detail: String(eventObj.detail || ''),
      emailed: false
    };

    rt.events.unshift(evt);
    if (rt.events.length > MAX_EVENTS_PER_SERVER) {
      rt.events = rt.events.slice(0, MAX_EVENTS_PER_SERVER);
    }

    if (severity === 'critical' || severity === 'warn') {
      rt.lastIncident = { title: evt.title || evt.message.slice(0, 60), ts, severity };
    }
    if (eventObj.category === 'backups' && eventObj.backupLabel) {
      rt.lastBackupAt = ts;
      rt.lastBackupLabel = eventObj.backupLabel;
    }

    saveStore();
    if (!eventObj.skipNotify) {
      evaluateAndDispatchNotifications(serverId, evt);
    }

    if (ui.container && ui.ctx && ui.ctx.server && ui.ctx.server.id === serverId) {
      renderPanel();
    }
    if (ui.modalOpen && ui.modalTab === 'outbox') {
      renderNotifyModal();
    }
    return evt;
  }

  function notifyBackupEvent(record) {
    if (!record || !record.serverId) return null;
    if (record.id && ui.lastVaultBackupIds.has(record.id)) return null;
    if (record.id) ui.lastVaultBackupIds.add(record.id);

    const kindLabels = {
      auto: 'Автоматический бэкап',
      manual: 'Ручной бэкап',
      'pre-delete': 'Аварийный бэкап перед удалением',
      'pre-rollback': 'Бэкап перед откатом',
      template: 'Снимок шаблона'
    };
    const modeLabel = kindLabels[record.kind] || 'Системный бэкап';
    const isAuto = record.kind === 'auto';
    const st = record.stats || {};
    const statParts = [];
    if (st.tasks != null) statParts.push(`${st.tasks} задач`);
    if (st.articles != null) statParts.push(`${st.articles} статей БЗ`);
    if (st.channels != null) statParts.push(`${st.channels} каналов`);

    return recordSystemEvent(record.serverId, {
      level: 'BACKUP',
      category: 'backups',
      severity: 'info',
      source: isAuto ? 'AutoBackup' : 'ServerVault',
      actor: isAuto
        ? { name: 'Авто-планировщик', badge: 'SYS', isSystem: true }
        : getActorInfo(),
      title: `${modeLabel} завершён`,
      message: `${modeLabel} «${record.label || record.id}» успешно сохранён в хранилище.`,
      detail: `ID: ${record.id}${statParts.length ? ` · Состав: ${statParts.join(', ')}` : ''}`,
      backupLabel: `${isAuto ? 'Авто' : 'Ручной'} · ${record.exactTimeLabel || formatClock(record.createdAt)}`
    });
  }

  function ingestConsoleLog(serverId, entry) {
    if (!serverId || !entry) return null;
    const lvl = String(entry.level || 'INFO').toUpperCase();
    return recordSystemEvent(serverId, {
      level: lvl,
      category: lvl === 'WARN' || lvl === 'ERR' ? 'performance_warn' : 'mcp_git_sync',
      severity: lvl === 'ERR' ? 'critical' : lvl === 'WARN' ? 'warn' : 'info',
      source: entry.source || 'GitHub',
      actor: { name: 'Интеграция', badge: 'SYS', isSystem: true },
      title: `[${entry.source || 'GitHub'}] ${String(entry.message || '').slice(0, 56)}`,
      message: String(entry.message || ''),
      skipNotify: true
    });
  }

  // =========================================================================
  // Server Power Actions & Staged Transitions
  // =========================================================================
  function requirePowerPerm() {
    if (!hasPerm('serverPowerControl')) {
      if (ui.ctx && ui.ctx.showToast) {
        ui.ctx.showToast('Недостаточно прав: требуется разрешение «Управление питанием сервера».', 'warning');
      }
      return false;
    }
    return true;
  }

  function requireConsolePerm() {
    if (!hasPerm('serverConsoleCmd')) {
      if (ui.ctx && ui.ctx.showToast) {
        ui.ctx.showToast('Недостаточно прав: требуется разрешение «Ввод команд в консоли».', 'warning');
      }
      return false;
    }
    return true;
  }

  function requireBackupPerm() {
    if (!hasPerm('serverBackupManage')) {
      if (ui.ctx && ui.ctx.showToast) {
        ui.ctx.showToast('Недостаточно прав: требуется разрешение «Запуск системных бэкапов».', 'warning');
      }
      return false;
    }
    return true;
  }

  function startServer(serverId, customActor) {
    if (!customActor && !requirePowerPerm()) return;
    const rt = ensureServerRuntime(serverId);
    const actor = getActorInfo(customActor);
    clearServerTimers(serverId);
    ui.confirmStop = false;

    rt.status = 'starting';
    rt.lastTransitionAt = Date.now();
    rt.tpsOverride = null;
    rt.msptOverride = null;
    rt.playersOverride = 0;
    saveStore();
    notifyHostStatusChange(serverId);

    recordSystemEvent(serverId, {
      level: 'POWER',
      category: 'power_lifecycle',
      severity: 'info',
      source: 'Control',
      actor,
      title: 'Запуск сервера инициирован',
      message: `${actor.name} запустил сервер. Инициализация ядра Paper, миров и плагинов…`,
      detail: 'Этап 1/2: загрузка JVM и проверка целостности чанков.'
    });

    scheduleServerTimer(serverId, () => {
      rt.status = 'online';
      rt.lastTransitionAt = Date.now();
      rt.tpsOverride = 20.0;
      rt.msptOverride = 11.4;
      rt.playersOverride = null;
      rt.backlogDepth = 2;
      saveStore();
      notifyHostStatusChange(serverId);

      recordSystemEvent(serverId, {
        level: 'STATUS',
        category: 'power_lifecycle',
        severity: 'info',
        source: 'Paper',
        actor: { name: 'Система', badge: 'SYS', isSystem: true },
        title: 'Сервер включён и ожил',
        message: 'Сервер успешно запущен и принимает подключения (TPS 20.0 · MSPT 11.4 ms).',
        detail: `Инициатор запуска: ${actor.name} · Все плагины и MCP-мост активны.`
      });
    }, 1600);
  }

  function restartServer(serverId, reason, customActor) {
    if (!customActor && !requirePowerPerm()) return;
    const rt = ensureServerRuntime(serverId);
    const actor = getActorInfo(customActor);
    const why = reason ? ` (${reason})` : '';
    clearServerTimers(serverId);
    ui.confirmStop = false;

    rt.status = 'restarting';
    rt.lastTransitionAt = Date.now();
    rt.tpsOverride = null;
    rt.playersOverride = 0;
    saveStore();
    notifyHostStatusChange(serverId);

    recordSystemEvent(serverId, {
      level: 'POWER',
      category: 'power_lifecycle',
      severity: 'warn',
      source: 'Control',
      actor,
      title: 'Перезапуск сервера запущен',
      message: `${actor.name} инициировал перезапуск сервера${why}. Сохранение миров и выгрузка плагинов…`,
      detail: 'Этап 1/3: принудительный save-all и отключение игроков.'
    });

    scheduleServerTimer(serverId, () => {
      recordSystemEvent(serverId, {
        level: 'BACKUP',
        category: 'backups',
        severity: 'info',
        source: 'AutoBackup',
        actor: { name: 'Авто-планировщик', badge: 'SYS', isSystem: true },
        title: 'Снимок перед перезапуском сохранён',
        message: 'Миры и данные игроков успешно сброшены на диск перед рестартом.',
        detail: 'Этап 2/3: перезапуск JVM и повторная инициализация модулей.',
        backupLabel: `Перед рестартом · ${formatClock(Date.now())}`,
        skipNotify: true
      });
    }, 950);

    scheduleServerTimer(serverId, () => {
      rt.status = 'online';
      rt.lastTransitionAt = Date.now();
      rt.tpsOverride = 20.0;
      rt.msptOverride = 12.1;
      rt.playersOverride = null;
      rt.backlogDepth = 1;
      rt.maintenanceReason = '';
      saveStore();
      notifyHostStatusChange(serverId);

      recordSystemEvent(serverId, {
        level: 'STATUS',
        category: 'crash_freeze',
        severity: 'info',
        source: 'Paper',
        actor: { name: 'Система', badge: 'SYS', isSystem: true },
        title: 'Сервер ожил после перезапуска',
        message: 'Перезапуск завершён успешно. Сервер в сети, TPS 20.0, очереди очищены.',
        detail: `Инициатор: ${actor.name}${why}`
      });
    }, 2900);
  }

  function stopServer(serverId, customActor) {
    if (!customActor && !requirePowerPerm()) return;
    const rt = ensureServerRuntime(serverId);
    const actor = getActorInfo(customActor);
    clearServerTimers(serverId);
    ui.confirmStop = false;

    rt.status = 'stopping';
    rt.lastTransitionAt = Date.now();
    saveStore();
    notifyHostStatusChange(serverId);

    recordSystemEvent(serverId, {
      level: 'POWER',
      category: 'power_lifecycle',
      severity: 'warn',
      source: 'Control',
      actor,
      title: 'Остановка сервера',
      message: `${actor.name} отправил команду остановки. Сохранение чанков и кик игроков…`,
      detail: 'Сервер переходит в состояние Offline.'
    });

    scheduleServerTimer(serverId, () => {
      rt.status = 'offline';
      rt.lastTransitionAt = Date.now();
      rt.tpsOverride = 0.0;
      rt.msptOverride = 0.0;
      rt.playersOverride = 0;
      saveStore();
      notifyHostStatusChange(serverId);

      recordSystemEvent(serverId, {
        level: 'ERR',
        category: 'power_lifecycle',
        severity: 'critical',
        source: 'Paper',
        actor,
        title: 'Сервер отключён',
        message: `Сервер остановлен пользователем ${actor.name}. Подключения недоступны.`,
        detail: 'Для повторного включения нажмите «Включить» или выполните команду /start.'
      });
    }, 1250);
  }

  function toggleMaintenance(serverId, forceOn, customActor) {
    if (!customActor && !requirePowerPerm()) return;
    const rt = ensureServerRuntime(serverId);
    const actor = getActorInfo(customActor);
    const enable = typeof forceOn === 'boolean' ? forceOn : rt.status !== 'maintenance';

    rt.status = enable ? 'maintenance' : 'online';
    rt.maintenanceReason = enable ? 'Плановые технические работы' : '';
    rt.lastTransitionAt = Date.now();
    rt.tpsOverride = enable ? 20.0 : null;
    rt.playersOverride = enable ? 2 : null;
    saveStore();
    notifyHostStatusChange(serverId);

    recordSystemEvent(serverId, {
      level: 'POWER',
      category: 'power_lifecycle',
      severity: enable ? 'warn' : 'info',
      source: 'Whitelist',
      actor,
      title: enable ? 'Включён режим техработ' : 'Режим техработ завершён',
      message: enable
        ? `${actor.name} перевёл сервер в режим техработ (вход только для стаффа).`
        : `${actor.name} открыл сервер для всех игроков после техработ.`,
      detail: enable ? 'Обычные игроки видят сообщение о техническом обслуживании.' : 'Статус: Online.'
    });
  }

  async function triggerManualBackup(serverId) {
    if (!requireBackupPerm()) return;
    const srv = findServerById(serverId);
    const actor = getActorInfo();
    const vault = globalScope.LaconioServerVault;

    if (vault && typeof vault.createBackup === 'function') {
      try {
        const rec = await vault.createBackup(serverId, {
          kind: 'manual',
          label: `Консоль: ${(srv && (srv.shortName || srv.name)) || serverId} (${formatClock(Date.now())})`
        });
        // server-vault.js notifies notifyBackupEvent(rec) automatically; fallback only if missed
        if (rec && rec.id && !ui.lastVaultBackupIds.has(rec.id)) {
          notifyBackupEvent(rec);
        }
        if (ui.ctx && ui.ctx.showToast) {
          ui.ctx.showToast(`Бэкап создан (${rec.id})`, 'success');
        }
        return;
      } catch (err) {
        recordSystemEvent(serverId, {
          level: 'ERR',
          category: 'backups',
          severity: 'critical',
          source: 'ServerVault',
          actor,
          title: 'Ошибка создания бэкапа',
          message: `Не удалось сохранить бэкап: ${(err && err.message) || 'неизвестная ошибка'}`
        });
        return;
      }
    }

    const snapId = `bkp-${Date.now().toString(36)}`;
    recordSystemEvent(serverId, {
      level: 'BACKUP',
      category: 'backups',
      severity: 'info',
      source: 'BackupEngine',
      actor,
      title: 'Ручной бэкап завершён',
      message: `${actor.name} выполнил ручной бэкап сервера (146.4 MB · 2.8 сек).`,
      detail: `ID снимка: ${snapId} · Целостность проверена.`,
      backupLabel: `Ручной · ${formatClock(Date.now())}`
    });
  }

  // =========================================================================
  // Event Simulations (for testing alerts, statuses & email subscriptions)
  // =========================================================================
  function runSimulation(serverId, simId) {
    ui.simMenuOpen = false;
    const rt = ensureServerRuntime(serverId);
    const sys = { name: 'Watchdog', badge: 'СИМУЛЯЦИЯ', isSystem: true };

    if (simId === 'freeze') {
      clearServerTimers(serverId);
      rt.status = 'frozen';
      rt.tpsOverride = 0.0;
      rt.msptOverride = 12400;
      rt.lastTransitionAt = Date.now();
      saveStore();
      notifyHostStatusChange(serverId);
      recordSystemEvent(serverId, {
        level: 'WATCHDOG',
        category: 'crash_freeze',
        severity: 'critical',
        source: 'Watchdog',
        actor: sys,
        title: 'Сервер завис — главный поток не отвечает',
        message: 'Сервер не отвечает 12.4 сек (Main Thread Freeze). Возможна блокировка в плагине Factories.',
        detail: 'Рекомендуется нажать «Снять зависание» для принудительного перезапуска. [Тестовая симуляция]'
      });
    } else if (simId === 'crash-recover') {
      clearServerTimers(serverId);
      rt.status = 'offline';
      rt.tpsOverride = 0.0;
      rt.playersOverride = 0;
      rt.lastTransitionAt = Date.now();
      saveStore();
      notifyHostStatusChange(serverId);
      recordSystemEvent(serverId, {
        level: 'CRITICAL',
        category: 'crash_freeze',
        severity: 'critical',
        source: 'CrashGuard',
        actor: sys,
        title: 'Аварийное отключение сервера',
        message: 'Процесс Paper завершился с кодом 137 (OOM / Crash). Запущен авто-подъём через 3 сек…',
        detail: 'Отчёт сохранён в crash-reports/ [Тестовая симуляция]'
      });

      scheduleServerTimer(serverId, () => {
        rt.status = 'starting';
        saveStore();
        notifyHostStatusChange(serverId);
        recordSystemEvent(serverId, {
          level: 'POWER',
          category: 'power_lifecycle',
          severity: 'info',
          source: 'AutoRestart',
          actor: { name: 'CrashGuard', badge: 'SYS', isSystem: true },
          title: 'Автоматический запуск после сбоя',
          message: 'Супервизор перезапустил контейнер сервера, идёт проверка миров…',
          skipNotify: true
        });
      }, 2400);

      scheduleServerTimer(serverId, () => {
        rt.status = 'online';
        rt.tpsOverride = 20.0;
        rt.msptOverride = 13.8;
        rt.playersOverride = null;
        rt.lastTransitionAt = Date.now();
        saveStore();
        notifyHostStatusChange(serverId);
        recordSystemEvent(serverId, {
          level: 'STATUS',
          category: 'crash_freeze',
          severity: 'info',
          source: 'Watchdog',
          actor: { name: 'CrashGuard', badge: 'SYS', isSystem: true },
          title: 'Сервер ожил после падения',
          message: 'Авто-восстановление завершено успешно! Сервер снова онлайн (TPS 20.0).',
          detail: 'Время недоступности: 4.5 сек (симуляция).'
        });
      }, 4500);
    } else if (simId === 'auto-backup') {
      const size = (135 + Math.random() * 28).toFixed(1);
      const dur = (2.1 + Math.random() * 2.4).toFixed(1);
      recordSystemEvent(serverId, {
        level: 'BACKUP',
        category: 'backups',
        severity: 'info',
        source: 'AutoBackup',
        actor: { name: 'Авто-планировщик', badge: 'SYS', isSystem: true },
        title: 'Автоматический бэкап завершён',
        message: `Системный авто-бэкап выполнен успешно (${size} MB за ${dur} сек · 0 ошибок).`,
        detail: `Архив: auto-${formatClock(Date.now()).replace(/:/g, '')}.tar.zst [Тестовая симуляция]`,
        backupLabel: `Авто · ${size} MB (${formatClock(Date.now())})`
      });
    } else if (simId === 'backlog') {
      const depth = 128 + Math.floor(Math.random() * 64);
      rt.backlogDepth = depth;
      saveStore();
      recordSystemEvent(serverId, {
        level: 'BACKLOG',
        category: 'backlog_queue',
        severity: 'warn',
        source: 'ChunkIO',
        actor: { name: 'Система', badge: 'SYS', isSystem: true },
        title: 'Переполнение бэклога задач',
        message: `Бэклог сохранения чанков: ${depth} операций в очереди (порог 50), задержка записи 4.2 сек.`,
        detail: 'Рекомендуется проверить нагрузку I/O или выполнить /save-all. [Тестовая симуляция]'
      });
    } else if (simId === 'tps-drop') {
      rt.status = 'degraded';
      rt.tpsOverride = 16.4;
      rt.msptOverride = 58.2;
      rt.lastTransitionAt = Date.now();
      saveStore();
      notifyHostStatusChange(serverId);
      recordSystemEvent(serverId, {
        level: 'WARN',
        category: 'performance_warn',
        severity: 'warn',
        source: 'Profiler',
        actor: { name: 'Profiler', badge: 'SYS', isSystem: true },
        title: 'Просадка TPS ниже нормы',
        message: 'TPS упал до 16.4 (MSPT 58.2 ms, порог 50 ms). Игроки могут ощущать задержки.',
        detail: 'Топ источник: Factories (Конвейеры и Прессы) — 46% тика. [Тестовая симуляция]'
      });
    }

    renderPanel();
  }

  // =========================================================================
  // Interactive Console Commands
  // =========================================================================
  function executeConsoleCommand(serverId, rawInput) {
    if (!requireConsolePerm()) return;
    const cmdLine = String(rawInput || '').trim();
    if (!cmdLine) return;

    const rt = ensureServerRuntime(serverId);
    const srv = findServerById(serverId);
    const actor = getActorInfo();
    const clean = cmdLine.startsWith('/') ? cmdLine.slice(1).trim() : cmdLine;
    const parts = clean.split(/\s+/);
    const cmd = (parts[0] || '').toLowerCase();
    const args = parts.slice(1);

    rt.cmdHistory.unshift(cmdLine.startsWith('/') ? cmdLine : `/${cmdLine}`);
    if (rt.cmdHistory.length > MAX_CMD_HISTORY) rt.cmdHistory = rt.cmdHistory.slice(0, MAX_CMD_HISTORY);
    ui.cmdDraft = '';
    ui.cmdHistoryIdx = -1;
    saveStore();

    recordSystemEvent(serverId, {
      level: 'CMD',
      category: 'console_commands',
      severity: 'info',
      source: 'Console',
      actor,
      title: `Команда: /${clean}`,
      message: `> /${clean}`
    });

    const stMeta = STATUS_META[rt.status] || STATUS_META.online;
    const analytics = (srv && srv.serverAnalytics) || {};
    const curTps = rt.tpsOverride != null ? rt.tpsOverride : (analytics.tpsCurrent ?? 20.0);
    const curMspt = rt.msptOverride != null ? rt.msptOverride : (analytics.msptCurrent ?? 14.0);
    const curOnline = rt.playersOverride != null ? rt.playersOverride : (analytics.playersOnline ?? 0);
    const maxOnline = analytics.playersMax ?? 150;

    if (cmd === 'help') {
      recordSystemEvent(serverId, {
        level: 'INFO',
        category: 'console_commands',
        severity: 'info',
        source: 'Console',
        actor: { name: 'Система', badge: 'SYS', isSystem: true },
        title: 'Справка команд',
        message: 'Доступно: /status, /tps, /list, /save-all, /backup, /plugins, /gc, /reload, /say <текст>, /maintenance on|off, /start, /restart, /stop',
        skipNotify: true
      });
    } else if (cmd === 'status') {
      recordSystemEvent(serverId, {
        level: 'STATUS',
        category: 'console_commands',
        severity: 'info',
        source: 'Paper',
        actor: { name: 'Система', badge: 'SYS', isSystem: true },
        title: `Статус: ${stMeta.label}`,
        message: `Статус: ${stMeta.label} | TPS: ${Number(curTps).toFixed(2)} | MSPT: ${Number(curMspt).toFixed(1)} ms | Онлайн: ${curOnline}/${maxOnline} | Бэклог I/O: ${rt.backlogDepth}`,
        skipNotify: true
      });
    } else if (cmd === 'tps') {
      recordSystemEvent(serverId, {
        level: curTps < 18.5 ? 'WARN' : 'INFO',
        category: curTps < 18.5 ? 'performance_warn' : 'console_commands',
        severity: curTps < 18.5 ? 'warn' : 'info',
        source: 'Paper',
        actor: { name: 'Система', badge: 'SYS', isSystem: true },
        title: `TPS: ${Number(curTps).toFixed(2)}`,
        message: `TPS (1m/5m/15m): ${Number(curTps).toFixed(2)}, ${Math.min(20, Number(curTps) + 0.08).toFixed(2)}, 19.94 | MSPT: ${Number(curMspt).toFixed(1)} ms`,
        skipNotify: curTps >= 18.5
      });
    } else if (cmd === 'list') {
      recordSystemEvent(serverId, {
        level: 'INFO',
        category: 'console_commands',
        severity: 'info',
        source: 'Paper',
        actor: { name: 'Система', badge: 'SYS', isSystem: true },
        title: `Онлайн: ${curOnline}/${maxOnline}`,
        message: curOnline > 0
          ? `Игроки онлайн (${curOnline}/${maxOnline}): AlexVolkov, IvanDev, MaksimMod, AlinkaBuild и ещё ${Math.max(0, curOnline - 4)}…`
          : `На сервере нет игроков (0/${maxOnline}).`,
        skipNotify: true
      });
    } else if (cmd === 'save-all') {
      rt.backlogDepth = 0;
      saveStore();
      recordSystemEvent(serverId, {
        level: 'BACKUP',
        category: 'backups',
        severity: 'info',
        source: 'ChunkIO',
        actor,
        title: 'Миры сохранены (/save-all)',
        message: 'Все активные чанки и инвентари сброшены на диск. Бэклог очереди очищен (0).',
        skipNotify: true
      });
    } else if (cmd === 'backup') {
      triggerManualBackup(serverId);
    } else if (cmd === 'plugins' || cmd === 'pl') {
      const plugins = (analytics.plugins || []).map((p) => `${p.name} v${p.version}`).join(', ') || 'Factories, CulinaryCore, LaconioClans, AntigravityMCP';
      recordSystemEvent(serverId, {
        level: 'INFO',
        category: 'console_commands',
        severity: 'info',
        source: 'Paper',
        actor: { name: 'Система', badge: 'SYS', isSystem: true },
        title: 'Активные плагины',
        message: `Загружено плагинов: ${plugins}`,
        skipNotify: true
      });
    } else if (cmd === 'gc') {
      recordSystemEvent(serverId, {
        level: 'INFO',
        category: 'performance_warn',
        severity: 'info',
        source: 'JVM',
        actor,
        title: 'Сборка мусора выполнена',
        message: 'Освобождено 412 MB кучи JVM. Пауза G1GC: 18 ms.',
        skipNotify: true
      });
    } else if (cmd === 'reload') {
      recordSystemEvent(serverId, {
        level: 'WARN',
        category: 'mcp_git_sync',
        severity: 'warn',
        source: 'PluginManager',
        actor,
        title: 'Перезагрузка конфигураций',
        message: 'Hot-reload YAML-конфигов завершён без ошибок (4 плагина обновлено).',
        skipNotify: true
      });
    } else if (cmd === 'say') {
      const text = args.join(' ') || '(пустое сообщение)';
      recordSystemEvent(serverId, {
        level: 'INFO',
        category: 'console_commands',
        severity: 'info',
        source: 'Broadcast',
        actor,
        title: 'Объявление игрокам',
        message: `[Server] ${text}`,
        skipNotify: true
      });
    } else if (cmd === 'maintenance' || cmd === 'whitelist') {
      const flag = (args[0] || '').toLowerCase();
      if (flag === 'on' || flag === 'off') {
        toggleMaintenance(serverId, flag === 'on', actor);
      } else {
        recordSystemEvent(serverId, {
          level: 'INFO',
          category: 'console_commands',
          severity: 'info',
          source: 'Whitelist',
          actor: { name: 'Система', badge: 'SYS', isSystem: true },
          title: 'Использование команды',
          message: `Укажите параметр: /${cmd} on или /${cmd} off`,
          skipNotify: true
        });
      }
    } else if (cmd === 'restart') {
      if (requirePowerPerm()) restartServer(serverId, 'команда /restart', actor);
    } else if (cmd === 'stop') {
      if (requirePowerPerm()) stopServer(serverId, actor);
    } else if (cmd === 'start') {
      if (requirePowerPerm()) startServer(serverId, actor);
    } else {
      recordSystemEvent(serverId, {
        level: 'INFO',
        category: 'console_commands',
        severity: 'info',
        source: 'RCON',
        actor: { name: 'Система', badge: 'SYS', isSystem: true },
        title: 'Команда передана',
        message: `Команда «/${clean}» отправлена в мост RCON/Paper (прототип).`,
        skipNotify: true
      });
    }
    const feed = document.getElementById('sops-feed-scroll');
    if (feed) {
      feed.scrollTo({ top: 0, behavior: 'smooth' });
      syncScrollButtons(feed);
    }
  }

  // =========================================================================
  // Export & Clear Helpers
  // =========================================================================
  function exportReport(serverId) {
    const rt = ensureServerRuntime(serverId);
    const srv = findServerById(serverId);
    const name = (srv && (srv.shortName || srv.name)) || serverId;
    const meta = STATUS_META[rt.status] || STATUS_META.online;
    const lines = [
      `Hub Laconio — Системный отчёт сервера`,
      `Сервер: ${name} (${(srv && srv.serverStatus && srv.serverStatus.host) || serverId})`,
      `Статус: ${meta.label}`,
      `Последний бэкап: ${rt.lastBackupLabel || '—'}`,
      `Сформирован: ${formatDateTime(Date.now())}`,
      `------------------------------------------------------------`,
      ...rt.events.map((e) => `[${e.time}] [${e.level}] [${e.source}] (${(e.actor && e.actor.name) || 'Система'}) ${e.message}${e.detail ? ` | ${e.detail}` : ''}`)
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `server-report-${serverId}-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (ui.ctx && ui.ctx.showToast) {
      ui.ctx.showToast('Системный отчёт выгружен (.txt)', 'success');
    }
  }

  function clearEvents(serverId) {
    if (!hasPerm('serverPowerControl') && !hasPerm('viewAuditLog')) {
      if (ui.ctx && ui.ctx.showToast) ui.ctx.showToast('Недостаточно прав для очистки отчёта.', 'warning');
      return;
    }
    const rt = ensureServerRuntime(serverId);
    const actor = getActorInfo();
    rt.events = [];
    saveStore();
    recordSystemEvent(serverId, {
      level: 'STATUS',
      category: 'power_lifecycle',
      severity: 'info',
      source: 'Audit',
      actor,
      title: 'Лента отчёта очищена',
      message: `${actor.name} очистил историю системных сообщений.`,
      skipNotify: true
    });
  }

  // =========================================================================
  // Email Subscription Modal
  // =========================================================================
  function openNotifyModal(tab, expandEmailId) {
    if (!hasPerm('serverNotifySubscribe')) {
      if (ui.ctx && ui.ctx.showToast) {
        ui.ctx.showToast('Недостаточно прав: требуется разрешение «Подписка на email-уведомления».', 'warning');
      }
      return;
    }
    const srvId = ui.ctx && ui.ctx.server ? ui.ctx.server.id : null;
    if (!srvId) return;
    ui.modalOpen = true;
    ui.modalTab = tab === 'outbox' ? 'outbox' : 'config';
    ui.expandedEmailId = expandEmailId || null;
    ui.draftSub = Object.assign({}, getSubscription(srvId), {
      categories: Object.assign({}, getSubscription(srvId).categories)
    });
    renderNotifyModal();
  }

  function closeNotifyModal() {
    ui.modalOpen = false;
    ui.expandedEmailId = null;
    const existing = document.getElementById(MODAL_ID);
    if (existing) existing.remove();
  }

  function saveDraftSubscription() {
    const srvId = ui.ctx && ui.ctx.server ? ui.ctx.server.id : null;
    if (!srvId || !ui.draftSub) return;
    const email = String(ui.draftSub.email || '').trim();
    if (ui.draftSub.enabled && (!email || !email.includes('@'))) {
      if (ui.ctx && ui.ctx.showToast) ui.ctx.showToast('Укажите корректный email для уведомлений.', 'warning');
      return;
    }
    const store = loadStore();
    const targetKey = ui.draftSub.scope === 'all' ? '*' : srvId;
    const clean = {
      enabled: Boolean(ui.draftSub.enabled),
      scope: ui.draftSub.scope === 'all' ? 'all' : 'server',
      email: email || 'admin@laconio.me',
      deliveryMode: ui.draftSub.deliveryMode || 'instant',
      minSeverity: ui.draftSub.minSeverity || 'warn',
      duplicateToInbox: Boolean(ui.draftSub.duplicateToInbox),
      categories: Object.assign(buildDefaultCategories(), ui.draftSub.categories || {}),
      keywords: String(ui.draftSub.keywords || '').trim()
    };
    store.subscriptions[targetKey] = clean;
    if (clean.scope === 'server' && store.subscriptions['*']) {
      // keep explicit per-server override cleanly
    }
    saveStore();
    closeNotifyModal();
    renderPanel();
    if (ui.ctx && ui.ctx.showToast) {
      ui.ctx.showToast(
        clean.enabled
          ? `Подписка сохранена: ${clean.email} (${countEnabledCategories(clean)} категорий)`
          : 'Email-уведомления для этого сервера отключены',
        clean.enabled ? 'success' : 'info'
      );
    }
  }

  function sendTestEmail() {
    const srvId = ui.ctx && ui.ctx.server ? ui.ctx.server.id : null;
    if (!srvId || !ui.draftSub) return;
    const email = String(ui.draftSub.email || '').trim();
    if (!email || !email.includes('@')) {
      if (ui.ctx && ui.ctx.showToast) ui.ctx.showToast('Укажите корректный email перед отправкой теста.', 'warning');
      return;
    }
    const srv = findServerById(srvId);
    const srvName = (srv && (srv.shortName || srv.name)) || srvId;
    const rt = ensureServerRuntime(srvId);
    const meta = STATUS_META[rt.status] || STATUS_META.online;
    const enabledCats = EVENT_CATEGORIES.filter((c) => ui.draftSub.categories[c.id]).map((c) => c.label);

    const mail = {
      id: uid('mail'),
      ts: Date.now(),
      to: email,
      from: 'Hub Laconio Monitor <noreply@laconio.me>',
      subject: `[TEST] Подписка на отчёты сервера ${srvName} активна`,
      serverId: srvId,
      serverName: srvName,
      category: 'power_lifecycle',
      categoryLabel: 'Тестовое письмо',
      severity: 'info',
      deliveryStatus: 'Отправлено · SMTP-симуляция',
      isImmediate: true,
      bodyText: [
        `Это тестовый отчёт подписки Hub Laconio.`,
        ``,
        `Сервер: ${srvName}`,
        `Статус сейчас: ${meta.label}`,
        `Получатель: ${email}`,
        `Охват: ${ui.draftSub.scope === 'all' ? 'Все серверы Hub Laconio' : 'Только этот сервер'}`,
        `Активные фильтры (${enabledCats.length}): ${enabledCats.join(', ') || 'не выбраны'}`,
        `Порог важности: ${ui.draftSub.minSeverity.toUpperCase()}+`,
        ui.draftSub.keywords ? `Ключевые слова: ${ui.draftSub.keywords}` : null,
        ``,
        `— Локальная симуляция SMTP (при подключении бэкенда письма пойдут на реальный ящик).`
      ].filter((x) => x !== null).join('\n')
    };

    const store = loadStore();
    store.emailOutbox.unshift(mail);
    if (store.emailOutbox.length > MAX_EMAIL_OUTBOX) {
      store.emailOutbox = store.emailOutbox.slice(0, MAX_EMAIL_OUTBOX);
    }
    saveStore();
    ui.modalTab = 'outbox';
    ui.expandedEmailId = mail.id;
    renderNotifyModal();
    if (ui.ctx && ui.ctx.showToast) {
      ui.ctx.showToast(`Тестовое письмо сформировано для ${email}`, 'success');
    }
  }

  function renderNotifyModal() {
    let backdrop = document.getElementById(MODAL_ID);
    if (!ui.modalOpen) {
      if (backdrop) backdrop.remove();
      return;
    }
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = MODAL_ID;
      backdrop.className = 'sops-modal-backdrop';
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeNotifyModal();
        handleModalClick(e);
      });
      backdrop.addEventListener('change', handleModalChange);
      backdrop.addEventListener('input', handleModalInput);
      document.body.appendChild(backdrop);
    }

    const store = loadStore();
    const srv = ui.ctx && ui.ctx.server;
    const srvName = (srv && (srv.shortName || srv.name)) || 'Сервер';
    const d = ui.draftSub || getSubscription(srv ? srv.id : '');
    const emails = store.emailOutbox || [];

    const configHtml = `
      <label class="sops-switch-row">
        <div>
          <strong>Получать системные отчёты на почту</strong>
          <small>События сервера будут фильтроваться по выбранным ниже правилам</small>
        </div>
        <input type="checkbox" data-sops-sub-field="enabled" ${d.enabled ? 'checked' : ''} style="width:17px;height:17px;accent-color:var(--cu-blue)" />
      </label>

      <div class="sops-form-grid">
        <div class="sops-field">
          <label for="sops-sub-email">Email получателя</label>
          <input id="sops-sub-email" class="sops-input" type="email" value="${esc(d.email)}" placeholder="name@laconio.me" data-sops-sub-field="email" />
        </div>
        <div class="sops-field">
          <label for="sops-sub-scope">Охват серверов</label>
          <select id="sops-sub-scope" class="sops-select" data-sops-sub-field="scope">
            <option value="server" ${d.scope === 'server' ? 'selected' : ''}>Только «${esc(srvName)}»</option>
            <option value="all" ${d.scope === 'all' ? 'selected' : ''}>Все серверы Hub Laconio</option>
          </select>
        </div>
      </div>

      <div class="sops-form-grid">
        <div class="sops-field">
          <label for="sops-sub-mode">Режим доставки писем</label>
          <select id="sops-sub-mode" class="sops-select" data-sops-sub-field="deliveryMode">
            <option value="instant" ${d.deliveryMode === 'instant' ? 'selected' : ''}>Мгновенно при событии</option>
            <option value="critical_instant" ${d.deliveryMode === 'critical_instant' ? 'selected' : ''}>Критичные мгновенно + остальное в дайджест</option>
            <option value="digest_hourly" ${d.deliveryMode === 'digest_hourly' ? 'selected' : ''}>Сводка раз в час</option>
            <option value="digest_daily" ${d.deliveryMode === 'digest_daily' ? 'selected' : ''}>Ежедневный отчёт</option>
          </select>
        </div>
        <div class="sops-field">
          <label>Минимальный уровень важности</label>
          <div class="sops-sev-pills">
            ${[
              { id: 'info', label: 'INFO+' },
              { id: 'warn', label: 'WARN+' },
              { id: 'critical', label: 'ERR / Сбои' }
            ].map((s) => `<button type="button" class="sops-sev-pill ${d.minSeverity === s.id ? 'active' : ''}" data-sops-sub-sev="${s.id}">${s.label}</button>`).join('')}
          </div>
        </div>
      </div>

      <div class="sops-field">
        <label>Типы системных событий (${countEnabledCategories(d)} из ${EVENT_CATEGORIES.length})</label>
        <div class="sops-cat-list">
          ${EVENT_CATEGORIES.map((c) => {
            const checked = Boolean(d.categories && d.categories[c.id]);
            return `
              <label class="sops-cat-item ${checked ? 'is-checked' : ''}">
                <input type="checkbox" data-sops-sub-cat="${esc(c.id)}" ${checked ? 'checked' : ''} />
                <span>
                  <span class="sops-cat-title">${esc(c.label)}</span>
                  <span class="sops-cat-desc">${esc(c.desc)}</span>
                </span>
              </label>
            `;
          }).join('')}
        </div>
      </div>

      <div class="sops-field">
        <label for="sops-sub-kw">Ключевые слова / плагины (опционально, через запятую)</label>
        <input id="sops-sub-kw" class="sops-input" type="text" value="${esc(d.keywords)}" placeholder="Например: Factories, watchdog, бэкап, OOM (пусто — все события)" data-sops-sub-field="keywords" />
      </div>

      <label class="sops-switch-row" style="padding:8px 12px">
        <div>
          <strong style="font-size:12.5px">Дублировать алерты в Почтовый ящик (Inbox)</strong>
          <small>Отображать те же уведомления в колокольчике Hub Laconio с переходом к серверу</small>
        </div>
        <input type="checkbox" data-sops-sub-field="duplicateToInbox" ${d.duplicateToInbox ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--cu-blue)" />
      </label>

      <div class="sops-proto-note">
        <strong>SMTP-прототип:</strong> сейчас все письма сохраняются локально во вкладке «Журнал писем» с полным предпросмотром. Позже сюда можно подключить реальный почтовый сервис / Webhook без изменения фильтров.
      </div>
    `;

    const outboxHtml = emails.length
      ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <span style="font-size:12px;color:var(--text-muted)">Показано писем: ${emails.length} (последние ${MAX_EMAIL_OUTBOX})</span>
          <button type="button" class="sops-action-btn is-sm" data-sops-modal-act="clear-outbox">${icon('trash', 12)} Очистить журнал</button>
        </div>
        <div class="sops-email-list">
          ${emails.map((m) => {
            const expanded = ui.expandedEmailId === m.id;
            const sevCls = m.severity === 'critical' ? 'is-err' : m.severity === 'warn' ? 'is-warn' : 'is-ok';
            return `
              <div class="sops-email-card">
                <button type="button" class="sops-email-head" data-sops-expand-mail="${esc(m.id)}">
                  <div style="min-width:0;flex:1">
                    <div class="sops-email-subj">${esc(m.subject)}</div>
                    <div class="sops-email-meta">
                      <span>→ ${esc(m.to)}</span>
                      <span>·</span>
                      <span>${esc(formatDateTime(m.ts))}</span>
                      <span class="sops-pill-mini ${sevCls}">${esc(m.categoryLabel || 'Отчёт')}</span>
                      <span class="sops-pill-mini">${esc(m.deliveryStatus)}</span>
                    </div>
                  </div>
                  <span style="color:var(--text-muted);font-size:12px">${expanded ? '▲' : '▼'}</span>
                </button>
                ${expanded ? `
                  <div class="sops-email-preview">
                    <div><strong>От:</strong> ${esc(m.from)}</div>
                    <div><strong>Кому:</strong> ${esc(m.to)}</div>
                    <div><strong>Тема:</strong> ${esc(m.subject)}</div>
                    <pre class="sops-email-pre">${esc(m.bodyText)}</pre>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      `
      : `
        <div class="sops-locked-box" style="padding:28px 18px">
          ${icon('mail', 22)}
          <strong>Журнал писем пока пуст</strong>
          <span style="font-size:12.5px;color:var(--text-muted)">Включите подписку на вкладке «Фильтры и подписка» и нажмите «Отправить тестовое письмо» или запустите симуляцию сбоя.</span>
        </div>
      `;

    backdrop.innerHTML = `
      <div class="sops-modal" role="dialog" aria-modal="true" aria-label="Подписка на email-уведомления сервера">
        <div class="sops-modal-head">
          <div>
            <h3 class="sops-modal-title">${icon('mail', 16)} Email-уведомления и отчёты сервера</h3>
            <div class="sops-modal-sub">${esc(srvName)} · фильтры событий, бэкапов, зависаний и бэклогов</div>
          </div>
          <button type="button" class="sops-action-btn is-sm" data-sops-modal-act="close" title="Закрыть">${icon('close', 13)}</button>
        </div>

        <div class="sops-modal-tabs">
          <button type="button" class="sops-modal-tab ${ui.modalTab === 'config' ? 'active' : ''}" data-sops-modal-tab="config">
            ${icon('bell', 13)} Фильтры и подписка
          </button>
          <button type="button" class="sops-modal-tab ${ui.modalTab === 'outbox' ? 'active' : ''}" data-sops-modal-tab="outbox">
            ${icon('mail', 13)} Журнал писем <span class="sops-pill-mini">${emails.length}</span>
          </button>
        </div>

        <div class="sops-modal-body">
          ${ui.modalTab === 'config' ? configHtml : outboxHtml}
        </div>

        <div class="sops-modal-foot">
          ${ui.modalTab === 'config'
            ? `
              <button type="button" class="sops-action-btn" data-sops-modal-act="send-test">${icon('send', 12)} Тестовое письмо</button>
              <div style="display:flex;gap:8px">
                <button type="button" class="sops-action-btn" data-sops-modal-act="close">Отмена</button>
                <button type="button" class="sops-action-btn is-primary" data-sops-modal-act="save">${icon('check', 12)} Сохранить подписку</button>
              </div>
            `
            : `
              <span style="font-size:12px;color:var(--text-muted)">Нажмите на письмо, чтобы посмотреть полный текст отчёта.</span>
              <button type="button" class="sops-action-btn is-primary" data-sops-modal-act="close">Готово</button>
            `}
        </div>
      </div>
    `;
  }

  function handleModalClick(e) {
    const t = e.target;
    const actBtn = t.closest('[data-sops-modal-act]');
    if (actBtn) {
      const act = actBtn.dataset.sopsModalAct;
      if (act === 'close') closeNotifyModal();
      else if (act === 'save') saveDraftSubscription();
      else if (act === 'send-test') sendTestEmail();
      else if (act === 'clear-outbox') {
        const store = loadStore();
        store.emailOutbox = [];
        saveStore();
        renderNotifyModal();
        renderPanel();
      }
      return;
    }

    const tabBtn = t.closest('[data-sops-modal-tab]');
    if (tabBtn) {
      ui.modalTab = tabBtn.dataset.sopsModalTab;
      renderNotifyModal();
      return;
    }

    const sevBtn = t.closest('[data-sops-sub-sev]');
    if (sevBtn && ui.draftSub) {
      ui.draftSub.minSeverity = sevBtn.dataset.sopsSubSev;
      renderNotifyModal();
      return;
    }

    const expBtn = t.closest('[data-sops-expand-mail]');
    if (expBtn) {
      const id = expBtn.dataset.sopsExpandMail;
      ui.expandedEmailId = ui.expandedEmailId === id ? null : id;
      renderNotifyModal();
    }
  }

  function handleModalChange(e) {
    if (!ui.draftSub) return;
    const t = e.target;
    if (t.matches('[data-sops-sub-cat]')) {
      ui.draftSub.categories = ui.draftSub.categories || {};
      ui.draftSub.categories[t.dataset.sopsSubCat] = Boolean(t.checked);
      const wrap = t.closest('.sops-cat-item');
      if (wrap) wrap.classList.toggle('is-checked', Boolean(t.checked));
      return;
    }
    if (t.matches('[data-sops-sub-field]')) {
      const key = t.dataset.sopsSubField;
      if (t.type === 'checkbox') ui.draftSub[key] = Boolean(t.checked);
      else ui.draftSub[key] = t.value;
    }
  }

  function handleModalInput(e) {
    if (!ui.draftSub) return;
    const t = e.target;
    if (t.matches('[data-sops-sub-field]') && t.type !== 'checkbox') {
      ui.draftSub[t.dataset.sopsSubField] = t.value;
    }
  }

  // =========================================================================
  // Main Panel Rendering & Filtering
  // =========================================================================
  function matchesFilter(evt) {
    const f = ui.filter;
    if (f === 'status') {
      if (!(evt.category === 'crash_freeze' || evt.level === 'STATUS' || evt.level === 'WATCHDOG' || evt.level === 'CRITICAL')) return false;
    } else if (f === 'power') {
      if (evt.category !== 'power_lifecycle' && evt.level !== 'POWER') return false;
    } else if (f === 'backups') {
      if (evt.category !== 'backups' && evt.level !== 'BACKUP') return false;
    } else if (f === 'backlog') {
      if (evt.category !== 'backlog_queue' && evt.level !== 'BACKLOG') return false;
    } else if (f === 'cmd') {
      if (evt.category !== 'console_commands' && evt.level !== 'CMD') return false;
    } else if (f === 'warn') {
      if (evt.severity !== 'warn' && evt.severity !== 'critical' && evt.level !== 'WARN' && evt.level !== 'ERR' && evt.level !== 'WATCHDOG' && evt.level !== 'CRITICAL') return false;
    } else if (f === 'mcp_git') {
      if (evt.category !== 'mcp_git_sync' && evt.level !== 'MCP' && evt.level !== 'GIT') return false;
    }

    const q = String(ui.search || '').trim().toLowerCase();
    if (q) {
      const hay = `${evt.title || ''} ${evt.message || ''} ${evt.detail || ''} ${evt.source || ''} ${(evt.actor && evt.actor.name) || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function buildIncidentBannerHtml(srvId, rt, canPower) {
    const st = rt.status;
    if (st === 'online') return '';

    const lockAttr = canPower ? '' : 'disabled title="Нет права serverPowerControl"';
    if (st === 'frozen') {
      return `
        <div class="sops-incident-banner tone-err">
          <div class="sops-incident-main">
            ${icon('alert', 16)}
            <div><span class="sops-incident-title">Сервер завис (Watchdog):</span><span class="sops-incident-desc">главный поток не отвечает на тики. Рекомендуется снять зависание.</span></div>
          </div>
          <button type="button" class="sops-action-btn is-danger is-sm" data-sops-act="unfreeze" ${lockAttr}>${icon('zap', 12)} Снять зависание</button>
        </div>
      `;
    }
    if (st === 'offline') {
      return `
        <div class="sops-incident-banner tone-err">
          <div class="sops-incident-main">
            ${icon('power', 16)}
            <div><span class="sops-incident-title">Сервер отключён:</span><span class="sops-incident-desc">игровые подключения недоступны. Все действия фиксируются в отчёте.</span></div>
          </div>
          <button type="button" class="sops-action-btn is-success is-sm" data-sops-act="start" ${lockAttr}>${icon('power', 12)} Включить сервер</button>
        </div>
      `;
    }
    if (st === 'degraded') {
      return `
        <div class="sops-incident-banner tone-warn">
          <div class="sops-incident-main">
            ${icon('alert', 16)}
            <div><span class="sops-incident-title">Просадка производительности:</span><span class="sops-incident-desc">TPS ${rt.tpsOverride ?? 16.4} · MSPT ${rt.msptOverride ?? 58.2} ms. Выполните перезапуск или проверьте профайлер ниже.</span></div>
          </div>
          <button type="button" class="sops-action-btn is-warn is-sm" data-sops-act="restart" ${lockAttr}>${icon('restart', 12)} Перезапустить</button>
        </div>
      `;
    }
    if (st === 'restarting' || st === 'starting' || st === 'stopping') {
      const label = st === 'restarting' ? 'Идёт перезапуск сервера…' : st === 'starting' ? 'Идёт запуск сервера…' : 'Идёт безопасная остановка…';
      return `
        <div class="sops-incident-banner tone-info">
          <div class="sops-incident-main">
            ${icon('restart', 16)}
            <div><span class="sops-incident-title">${label}</span><span class="sops-incident-desc">Отслеживайте этапы в ленте отчётов ниже.</span></div>
          </div>
        </div>
      `;
    }
    if (st === 'maintenance') {
      return `
        <div class="sops-incident-banner tone-muted">
          <div class="sops-incident-main">
            ${icon('wrench', 15)}
            <div><span class="sops-incident-title">Режим техработ активен:</span><span class="sops-incident-desc">${esc(rt.maintenanceReason || 'Вход доступен только для стаффа.')}</span></div>
          </div>
          <button type="button" class="sops-action-btn is-sm" data-sops-act="maintenance" ${lockAttr}>Завершить техработы</button>
        </div>
      `;
    }
    return '';
  }

  function syncCustomScrollbar(feedEl) {
    const feed = feedEl || document.getElementById('sops-feed-scroll');
    const track = document.getElementById('sops-vscroll-track');
    const thumb = document.getElementById('sops-vscroll-thumb');
    if (!feed || !track || !thumb) return;
    const maxScroll = Math.max(0, feed.scrollHeight - feed.clientHeight);
    if (maxScroll <= 2) {
      track.classList.add('is-hidden');
      return;
    }
    track.classList.remove('is-hidden');
    const trackH = track.clientHeight || feed.clientHeight;
    const pad = 4;
    const usableH = Math.max(40, trackH - pad * 2);
    const rawThumbH = Math.round((feed.clientHeight / Math.max(1, feed.scrollHeight)) * usableH);
    const minThumbH = Math.min(76, Math.max(40, Math.round(usableH * 0.55)));
    const thumbH = Math.max(minThumbH, Math.min(usableH, rawThumbH));
    const maxThumbTop = Math.max(1, usableH - thumbH);
    const ratio = Math.max(0, Math.min(1, feed.scrollTop / maxScroll));
    const thumbTop = pad + Math.round(ratio * maxThumbTop);
    thumb.style.height = `${thumbH}px`;
    thumb.style.transform = `translateY(${thumbTop}px)`;
  }

  function bindCustomScrollbar(feed, track, thumb) {
    if (!feed || !track || !thumb) return;
    let startY = 0;
    let startScrollTop = 0;
    let maxThumbTop = 1;
    let maxScroll = 1;
    let activePointerId = null;

    const finishDrag = (pointerId) => {
      if (!ui.draggingScrollbar) return;
      ui.draggingScrollbar = false;
      activePointerId = null;
      track.classList.remove('is-dragging');
      document.body.style.userSelect = '';
      if (pointerId != null && typeof track.releasePointerCapture === 'function') {
        try { track.releasePointerCapture(pointerId); } catch (_) {}
      }
      if (ui.pendingRenderAfterDrag) {
        ui.pendingRenderAfterDrag = false;
        renderPanel();
      }
    };

    track.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      e.stopPropagation();
      maxScroll = Math.max(0, feed.scrollHeight - feed.clientHeight);
      if (maxScroll <= 2) return;

      const pad = 4;
      const trackRect = track.getBoundingClientRect();
      const usableH = Math.max(40, trackRect.height - pad * 2);
      const thumbH = thumb.offsetHeight || Math.min(76, usableH);
      maxThumbTop = Math.max(1, usableH - thumbH);

      if (e.target !== thumb && !thumb.contains(e.target)) {
        const relY = e.clientY - trackRect.top - pad - thumbH / 2;
        const ratio = Math.max(0, Math.min(1, relY / maxThumbTop));
        feed.scrollTop = ratio * maxScroll;
        syncScrollButtons(feed);
      }

      startY = e.clientY;
      startScrollTop = feed.scrollTop;
      activePointerId = e.pointerId;
      ui.draggingScrollbar = true;
      track.classList.add('is-dragging');
      document.body.style.userSelect = 'none';
      if (typeof track.setPointerCapture === 'function') {
        try { track.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });

    track.addEventListener('pointermove', (e) => {
      if (!ui.draggingScrollbar) return;
      if (activePointerId != null && e.pointerId !== activePointerId) return;
      const dy = e.clientY - startY;
      feed.scrollTop = Math.max(0, Math.min(maxScroll, startScrollTop + (dy / maxThumbTop) * maxScroll));
      syncScrollButtons(feed);
    });

    track.addEventListener('pointerup', (e) => finishDrag(e.pointerId));
    track.addEventListener('pointercancel', (e) => finishDrag(e.pointerId));

    track.addEventListener('wheel', (e) => {
      e.preventDefault();
      feed.scrollTop += e.deltaY;
      syncScrollButtons(feed);
    }, { passive: false });
  }

  function syncScrollButtons(feedEl) {
    const feed = feedEl || document.getElementById('sops-feed-scroll');
    const topBtn = document.getElementById('sops-scroll-top-btn');
    const bottomBtn = document.getElementById('sops-scroll-bottom-btn');
    if (feed) syncCustomScrollbar(feed);
    if (!feed || !topBtn || !bottomBtn) return;
    const maxScroll = Math.max(0, feed.scrollHeight - feed.clientHeight);
    const canScroll = maxScroll > 36;
    const showTop = canScroll && feed.scrollTop > 28;
    const showBottom = canScroll && feed.scrollTop < maxScroll - 28;
    topBtn.classList.toggle('is-visible', showTop);
    bottomBtn.classList.toggle('is-visible', showBottom);
  }

  function renderPanel(opts) {
    if (!ui.container || !ui.ctx || !ui.ctx.server) return;
    if (ui.draggingScrollbar) {
      ui.pendingRenderAfterDrag = true;
      return;
    }
    const resetScroll = Boolean(opts && opts.resetScroll);
    const prevFeed = document.getElementById('sops-feed-scroll');
    const hasPrevFeed = Boolean(!resetScroll && prevFeed && ui.container.contains(prevFeed));
    const prevScrollTop = hasPrevFeed ? prevFeed.scrollTop : 0;
    const prevScrollHeight = hasPrevFeed ? prevFeed.scrollHeight : 0;
    const prevFilterBar = ui.container.querySelector('.sops-filter-pills');
    const prevFilterScrollLeft = prevFilterBar ? prevFilterBar.scrollLeft : 0;
    const srv = ui.ctx.server;
    const srvId = srv.id;
    const rt = ensureServerRuntime(srvId);
    const meta = STATUS_META[rt.status] || STATUS_META.online;
    const store = loadStore();

    const canView = hasPerm('serverReportView');
    const canPower = hasPerm('serverPowerControl');
    const canConsole = hasPerm('serverConsoleCmd');
    const canBackup = hasPerm('serverBackupManage');
    const canNotify = hasPerm('serverNotifySubscribe');
    const canManageRoles = hasPerm('manageRoles');
    const canClear = canPower || hasPerm('viewAuditLog');

    const sub = getSubscription(srvId);
    const subActiveCats = countEnabledCategories(sub);
    const isSubOn = Boolean(sub.enabled && canNotify);
    const outboxCount = (store.emailOutbox || []).length;
    const busy = rt.status === 'starting' || rt.status === 'restarting' || rt.status === 'stopping';

    const roleName = (ui.ctx.role && ui.ctx.role.name) || 'Роль';
    const permSummary = [
      canPower ? 'питание' : null,
      canConsole ? 'консоль' : null,
      canBackup ? 'бэкапы' : null,
      canNotify ? 'почта' : null
    ].filter(Boolean);

    // Save focus / selection if typing in console or search
    const activeEl = document.activeElement;
    const restoreId = activeEl && ui.container.contains(activeEl) && activeEl.id ? activeEl.id : null;
    const restorePos = restoreId && typeof activeEl.selectionStart === 'number' ? activeEl.selectionStart : null;

    if (!canView) {
      ui.container.innerHTML = `
        <section class="sops-card">
          <div class="sops-head">
            <div class="sops-head-left">
              <div class="sops-title-row">
                <h3 class="sops-title">Системный отчёт и консоль управления</h3>
                <span class="sops-status-pill tone-${meta.tone}">
                  <span class="sops-status-dot"></span>
                  <span>${esc(meta.label)}</span>
                </span>
              </div>
              <div class="sops-subtitle">Текущая роль: ${esc(roleName)}</div>
            </div>
            ${canNotify ? `
              <button type="button" class="sops-action-btn ${isSubOn ? 'is-notify-on' : ''}" data-sops-act="open-notify">
                ${icon('mail', 13)} ${isSubOn ? `Почта: вкл (${subActiveCats})` : 'Уведомления (Почта)'}
              </button>
            ` : ''}
          </div>
          <div class="sops-locked-box">
            ${icon('lock', 20)}
            <strong>Доступ к отчёту и консоли ограничен RBAC</strong>
            <span style="font-size:12.5px;color:var(--text-secondary);max-width:460px">
              Для роли «${esc(roleName)}» не выдано разрешение «Просмотр системного отчёта и статуса сервера».
            </span>
            ${canManageRoles ? `<button type="button" class="sops-action-btn is-sm" data-sops-act="open-roles">Настроить права ролей</button>` : ''}
          </div>
        </section>
      `;
      return;
    }

    const filteredEvents = rt.events.filter(matchesFilter);
    const backlogClass = rt.backlogDepth >= 50 ? 'is-err' : rt.backlogDepth >= 25 ? 'is-warn' : '';
    const lockPowerAttr = (canPower && !busy) ? '' : `disabled title="${busy ? 'Выполняется переход состояния' : 'Нет разрешения: Управление питанием сервера'}"`;
    const lockBackupAttr = canBackup ? '' : 'disabled title="Нет разрешения: Запуск системных бэкапов"';
    const lockCmdAttr = canConsole ? '' : 'disabled title="Нет разрешения: Ввод команд в консоли"';
    const lockNotifyAttr = canNotify ? '' : 'disabled title="Нет разрешения: Подписка на email-уведомления"';

    ui.container.innerHTML = `
      <section class="sops-card" aria-label="Системный отчёт и консоль управления сервером">
        <div class="sops-head">
          <div class="sops-head-left">
            <div class="sops-title-row">
              <h3 class="sops-title">Системный отчёт и консоль управления</h3>
              <span class="sops-status-pill tone-${meta.tone}">
                <span class="sops-status-dot"></span>
                <span>${esc(meta.label)}</span>
              </span>
            </div>
            <div class="sops-meta-strip">
              <span class="sops-meta-chip">Событий: <strong>${rt.events.length}</strong></span>
              <span class="sops-meta-chip is-ok">Бэкап: <strong>${esc(formatRelativeShort(rt.lastBackupAt))}</strong></span>
              <span class="sops-meta-chip ${backlogClass}">Бэклог I/O: <strong>${rt.backlogDepth}</strong></span>
              ${rt.lastIncident ? `<span class="sops-meta-chip ${rt.lastIncident.severity === 'critical' ? 'is-err' : 'is-warn'}">Инцидент: <strong>${esc(formatRelativeShort(rt.lastIncident.ts))}</strong></span>` : ''}
            </div>
          </div>

          <div class="sops-head-actions">
            <div class="sops-sim-anchor">
              <button type="button" class="sops-action-btn is-sm" data-sops-act="toggle-sim" title="Симулировать системное событие для проверки отчётов и писем">
                ${icon('flask', 13)} Тест событий ${icon('chevronDown', 12)}
              </button>
              ${ui.simMenuOpen ? `
                <div class="sops-sim-menu" role="menu">
                  <div class="sops-sim-menu-head">Симуляция системных событий</div>
                  <button type="button" class="sops-sim-item" data-sops-sim="freeze">
                    ${icon('alert', 14)}
                    <span>Зависание (Watchdog)<span class="sops-sim-item-sub">Статус Frozen + критический алерт</span></span>
                  </button>
                  <button type="button" class="sops-sim-item" data-sops-sim="crash-recover">
                    ${icon('power', 14)}
                    <span>Падение и авто-подъём<span class="sops-sim-item-sub">Offline → через 4.5 сек «ожил»</span></span>
                  </button>
                  <button type="button" class="sops-sim-item" data-sops-sim="auto-backup">
                    ${icon('database', 14)}
                    <span>Автоматический бэкап<span class="sops-sim-item-sub">Системное сообщение о снимке</span></span>
                  </button>
                  <button type="button" class="sops-sim-item" data-sops-sim="backlog">
                    ${icon('terminal', 14)}
                    <span>Переполнение бэклога<span class="sops-sim-item-sub">Предупреждение очереди сохранения</span></span>
                  </button>
                  <button type="button" class="sops-sim-item" data-sops-sim="tps-drop">
                    ${icon('zap', 14)}
                    <span>Просадка TPS<span class="sops-sim-item-sub">TPS 16.4 · статус Degraded</span></span>
                  </button>
                </div>
              ` : ''}
            </div>

            <button type="button" class="sops-action-btn ${isSubOn ? 'is-notify-on' : ''} ${canNotify ? '' : 'is-locked'}" data-sops-act="open-notify" ${lockNotifyAttr}>
              ${canNotify ? icon('mail', 13) : icon('lock', 12)}
              <span>${isSubOn ? `Почта: вкл (${subActiveCats})` : 'Уведомления (Почта)'}</span>
              ${outboxCount > 0 && canNotify ? `<span class="sops-badge-count" title="Писем в журнале">${outboxCount}</span>` : ''}
            </button>
          </div>
        </div>

        ${buildIncidentBannerHtml(srvId, rt, canPower && !busy)}

        <!-- Power & Backup Action Bar (RBAC-gated) -->
        <div class="sops-controls-bar">
          <div class="sops-power-group">
            ${rt.status === 'offline' ? `
              <button type="button" class="sops-action-btn is-success ${canPower ? '' : 'is-locked'}" data-sops-act="start" ${lockPowerAttr}>
                ${canPower ? icon('power', 13) : icon('lock', 12)} Включить
              </button>
            ` : `
              <button type="button" class="sops-action-btn is-warn ${canPower ? '' : 'is-locked'}" data-sops-act="restart" ${lockPowerAttr}>
                ${canPower ? icon('restart', 13) : icon('lock', 12)} Перезапустить
              </button>
              <button type="button" class="sops-action-btn is-danger ${canPower ? '' : 'is-locked'}" data-sops-act="ask-stop" ${lockPowerAttr}>
                ${canPower ? icon('stop', 12) : icon('lock', 12)} Остановить
              </button>
            `}
            ${rt.status === 'frozen' ? `
              <button type="button" class="sops-action-btn is-danger ${canPower ? '' : 'is-locked'}" data-sops-act="unfreeze" ${lockPowerAttr}>
                ${icon('zap', 13)} Снять зависание
              </button>
            ` : ''}
            <button type="button" class="sops-action-btn ${rt.status === 'maintenance' ? 'is-active' : ''} ${canPower ? '' : 'is-locked'}" data-sops-act="maintenance" ${lockPowerAttr}>
              ${canPower ? icon('wrench', 12) : icon('lock', 12)} ${rt.status === 'maintenance' ? 'Техработы: вкл' : 'Техработы'}
            </button>
            <button type="button" class="sops-action-btn ${canBackup ? '' : 'is-locked'}" data-sops-act="backup" ${lockBackupAttr}>
              ${canBackup ? icon('database', 12) : icon('lock', 12)} Создать бэкап
            </button>
          </div>

          <div class="sops-rbac-indicator">
            ${icon('shield', 12)}
            <span><strong>${esc(roleName)}:</strong> ${permSummary.length ? esc(permSummary.join(', ')) : 'только просмотр'}</span>
            ${canManageRoles ? `<button type="button" class="sops-rbac-link" data-sops-act="open-roles">Права</button>` : ''}
          </div>
        </div>

        ${ui.confirmStop ? `
          <div class="sops-confirm-strip">
            <span><strong>Подтвердить остановку сервера?</strong> Все игроки будут отключены, статус перейдёт в Offline и запишется в отчёт.</span>
            <div style="display:flex;gap:6px">
              <button type="button" class="sops-action-btn is-sm" data-sops-act="cancel-stop">Отмена</button>
              <button type="button" class="sops-action-btn is-danger is-sm" data-sops-act="confirm-stop">Да, остановить</button>
            </div>
          </div>
        ` : ''}

        <!-- Filter & Search Row -->
        <div class="sops-toolbar">
          <div class="sops-filter-pills" role="tablist" aria-label="Фильтр системного отчёта">
            ${FILTER_TABS.map((t) => `
              <button type="button" class="sops-filter-pill ${ui.filter === t.id ? 'active' : ''}" data-sops-filter="${t.id}">${esc(t.label)}</button>
            `).join('')}
          </div>
          <div class="sops-toolbar-right">
            <div class="sops-search-wrap">
              <span class="sops-search-ico" aria-hidden="true">${icon('search', 13)}</span>
              <input id="sops-search-input" class="sops-search-input" type="search" value="${esc(ui.search)}" placeholder="Поиск по событиям, авторам…" autocomplete="off" />
            </div>
            <button type="button" class="sops-action-btn is-sm" data-sops-act="export" title="Скачать системный отчёт (.txt)">${icon('download', 12)} Отчёт</button>
            ${canClear ? `<button type="button" class="sops-action-btn is-sm" data-sops-act="clear" title="Очистить историю отчёта">${icon('trash', 12)}</button>` : ''}
          </div>
        </div>

        <!-- Unified Report & Live Console Feed -->
        <div class="sops-console-shell">
          <div class="sops-feed-wrap">
            <div class="sops-feed" id="sops-feed-scroll">
              ${filteredEvents.length
                ? filteredEvents.map((ev) => `
                  <article class="sops-row lvl-${esc(ev.level)}">
                    <div class="sops-row-top">
                      <span class="sops-lvl sops-lvl-${esc(ev.level)}">${esc(LEVEL_LABELS[ev.level] || ev.level)}</span>
                      <span class="sops-src">${esc(ev.source)}</span>
                      <span class="sops-actor ${ev.actor && ev.actor.isSystem ? 'is-system' : ''}">${esc((ev.actor && ev.actor.name) || 'Система')}${ev.actor && ev.actor.badge && !ev.actor.isSystem ? ` · ${esc(ev.actor.badge)}` : ''}</span>
                      ${ev.emailed ? `<span class="sops-email-mark" title="Уведомление отправлено по подписке">${icon('mail', 10)} почта</span>` : ''}
                      <span class="sops-time">${esc(ev.time)}</span>
                    </div>
                    <div class="sops-msg">${esc(ev.message)}</div>
                    ${ev.detail ? `<div class="sops-detail">${esc(ev.detail)}</div>` : ''}
                  </article>
                `).join('')
                : `<div class="sops-feed-empty">По текущему фильтру событий нет. Попробуйте переключить вкладку на «Все» или сбросить поиск.</div>`
              }
            </div>
            <div class="sops-vscroll-track" id="sops-vscroll-track" aria-hidden="true">
              <div class="sops-vscroll-thumb" id="sops-vscroll-thumb">
                <span class="sops-vscroll-grip"></span>
              </div>
            </div>
            <div class="sops-scroll-nav" aria-label="Быстрая прокрутка ленты">
              <button type="button" class="sops-scroll-btn" id="sops-scroll-top-btn" data-sops-scroll="top" title="В самый верх" aria-label="Прокрутить в самый верх">
                ${icon('arrowUp', 14)}
              </button>
              <button type="button" class="sops-scroll-btn" id="sops-scroll-bottom-btn" data-sops-scroll="bottom" title="В самый низ" aria-label="Прокрутить в самый низ">
                ${icon('arrowDown', 14)}
              </button>
            </div>
          </div>

          <!-- Command Input Bar -->
          <div class="sops-cmd-area">
            <div class="sops-quick-chips">
              <span class="sops-quick-label">Команды:</span>
              ${QUICK_COMMANDS.map((c) => `<button type="button" class="sops-chip-btn" data-sops-qcmd="${esc(c)}" ${lockCmdAttr}>${esc(c)}</button>`).join('')}
            </div>
            <form class="sops-cmd-form ${canConsole ? '' : 'is-locked'}" id="sops-cmd-form">
              <span class="sops-prompt-char" aria-hidden="true">${icon('terminal', 13)}</span>
              <input id="sops-cmd-input" class="sops-cmd-input" type="text" value="${esc(ui.cmdDraft)}" placeholder="${canConsole ? 'Введите команду, например /tps или /save-all…' : 'Ввод команд ограничен правами роли'}" autocomplete="off" ${lockCmdAttr} />
              <button type="submit" class="sops-cmd-submit" ${lockCmdAttr}>${canConsole ? 'Выполнить' : 'Нет доступа'}</button>
            </form>
          </div>
        </div>
      </section>
    `;

    const nextFilterBar = ui.container.querySelector('.sops-filter-pills');
    if (nextFilterBar && prevFilterScrollLeft > 0) {
      nextFilterBar.scrollLeft = prevFilterScrollLeft;
    }

    const nextFeed = document.getElementById('sops-feed-scroll');
    const nextTrack = document.getElementById('sops-vscroll-track');
    const nextThumb = document.getElementById('sops-vscroll-thumb');
    if (nextFeed) {
      if (!resetScroll && prevScrollTop > 0) {
        const heightDelta = prevScrollHeight > 0 ? Math.max(0, nextFeed.scrollHeight - prevScrollHeight) : 0;
        const targetTop = prevScrollTop > 28 ? prevScrollTop + heightDelta : prevScrollTop;
        nextFeed.scrollTop = Math.min(targetTop, Math.max(0, nextFeed.scrollHeight - nextFeed.clientHeight));
      }
      nextFeed.addEventListener('scroll', () => syncScrollButtons(nextFeed), { passive: true });
      bindCustomScrollbar(nextFeed, nextTrack, nextThumb);
      requestAnimationFrame(() => syncScrollButtons(nextFeed));
    }

    if (restoreId) {
      const next = document.getElementById(restoreId);
      if (next && typeof next.focus === 'function') {
        next.focus();
        if (restorePos !== null && typeof next.setSelectionRange === 'function') {
          try { next.setSelectionRange(restorePos, restorePos); } catch (_) {}
        }
      }
    }
  }

  // =========================================================================
  // Event Delegation
  // =========================================================================
  function bindContainerEvents(container) {
    if (!container || container.dataset.sopsBound === '1') return;
    container.dataset.sopsBound = '1';

    container.addEventListener('click', (e) => {
      const t = e.target;
      const srvId = ui.ctx && ui.ctx.server ? ui.ctx.server.id : null;
      if (!srvId) return;

      const scrollBtn = t.closest('[data-sops-scroll]');
      if (scrollBtn) {
        const feed = document.getElementById('sops-feed-scroll');
        if (feed) {
          const dir = scrollBtn.dataset.sopsScroll;
          feed.scrollTo({
            top: dir === 'top' ? 0 : feed.scrollHeight,
            behavior: 'smooth'
          });
        }
        return;
      }

      const filterBtn = t.closest('[data-sops-filter]');
      if (filterBtn) {
        ui.filter = filterBtn.dataset.sopsFilter;
        renderPanel({ resetScroll: true });
        return;
      }

      const simBtn = t.closest('[data-sops-sim]');
      if (simBtn) {
        runSimulation(srvId, simBtn.dataset.sopsSim);
        return;
      }

      const qcmdBtn = t.closest('[data-sops-qcmd]');
      if (qcmdBtn && !qcmdBtn.disabled) {
        executeConsoleCommand(srvId, qcmdBtn.dataset.sopsQcmd);
        return;
      }

      const actBtn = t.closest('[data-sops-act]');
      if (!actBtn || actBtn.disabled) return;
      const act = actBtn.dataset.sopsAct;

      if (act === 'toggle-sim') {
        e.stopPropagation();
        ui.simMenuOpen = !ui.simMenuOpen;
        renderPanel();
      } else if (act === 'open-notify') {
        openNotifyModal('config');
      } else if (act === 'open-roles') {
        if (ui.ctx && typeof ui.ctx.openRolesSettings === 'function') ui.ctx.openRolesSettings();
      } else if (act === 'start') {
        startServer(srvId);
      } else if (act === 'restart') {
        restartServer(srvId);
      } else if (act === 'unfreeze') {
        restartServer(srvId, 'снятие зависания Watchdog');
      } else if (act === 'ask-stop') {
        ui.confirmStop = true;
        renderPanel();
      } else if (act === 'cancel-stop') {
        ui.confirmStop = false;
        renderPanel();
      } else if (act === 'confirm-stop') {
        stopServer(srvId);
      } else if (act === 'maintenance') {
        toggleMaintenance(srvId);
      } else if (act === 'backup') {
        triggerManualBackup(srvId);
      } else if (act === 'export') {
        exportReport(srvId);
      } else if (act === 'clear') {
        clearEvents(srvId);
      }
    });

    container.addEventListener('submit', (e) => {
      if (e.target && e.target.id === 'sops-cmd-form') {
        e.preventDefault();
        const srvId = ui.ctx && ui.ctx.server ? ui.ctx.server.id : null;
        const inp = document.getElementById('sops-cmd-input');
        if (srvId && inp) executeConsoleCommand(srvId, inp.value);
      }
    });

    container.addEventListener('input', (e) => {
      if (e.target && e.target.id === 'sops-search-input') {
        ui.search = e.target.value;
        renderPanel({ resetScroll: true });
      } else if (e.target && e.target.id === 'sops-cmd-input') {
        ui.cmdDraft = e.target.value;
      }
    });

    container.addEventListener('keydown', (e) => {
      if (!e.target || e.target.id !== 'sops-cmd-input') return;
      const srvId = ui.ctx && ui.ctx.server ? ui.ctx.server.id : null;
      if (!srvId) return;
      const rt = ensureServerRuntime(srvId);
      if (!rt.cmdHistory.length) return;
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        ui.cmdHistoryIdx = Math.min(rt.cmdHistory.length - 1, ui.cmdHistoryIdx + 1);
        ui.cmdDraft = rt.cmdHistory[ui.cmdHistoryIdx];
        e.target.value = ui.cmdDraft;
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        ui.cmdHistoryIdx = Math.max(-1, ui.cmdHistoryIdx - 1);
        ui.cmdDraft = ui.cmdHistoryIdx >= 0 ? rt.cmdHistory[ui.cmdHistoryIdx] : '';
        e.target.value = ui.cmdDraft;
      }
    });
  }

  function ensureGlobalListeners() {
    if (!ui.boundDocClick) {
      ui.boundDocClick = (e) => {
        if (ui.simMenuOpen && !e.target.closest('.sops-sim-anchor')) {
          ui.simMenuOpen = false;
          renderPanel();
        }
      };
      document.addEventListener('click', ui.boundDocClick);
    }
    if (!ui.boundEscKey) {
      ui.boundEscKey = (e) => {
        if (e.key !== 'Escape') return;
        if (ui.modalOpen) closeNotifyModal();
        else if (ui.simMenuOpen) {
          ui.simMenuOpen = false;
          renderPanel();
        }
      };
      document.addEventListener('keydown', ui.boundEscKey);
    }
    if (!ui.boundResize) {
      ui.boundResize = () => syncScrollButtons();
      window.addEventListener('resize', ui.boundResize, { passive: true });
    }
  }

  // =========================================================================
  // Mount / Unmount
  // =========================================================================
  function render(container, ctx) {
    if (!container) return;
    ui.container = container;
    ui.ctx = ctx || {};
    loadStore(ui.ctx.accountId || 'default');
    ensureGlobalListeners();
    bindContainerEvents(container);
    renderPanel();
  }

  function destroy() {
    ui.container = null;
    ui.simMenuOpen = false;
    ui.confirmStop = false;
    closeNotifyModal();
  }

  globalScope.LaconioServerOps = {
    render,
    destroy,
    getServerState,
    recordSystemEvent,
    notifyBackupEvent,
    ingestConsoleLog,
    openNotifyModal,
    EVENT_CATEGORIES
  };
})(typeof window !== 'undefined' ? window : globalThis);
