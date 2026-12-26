/* ==========================================================================
   Hub Laconio — Minimalist Modern Inbox (ClickUp 4.0 + Discord / Linear)
   Exposes window.LaconioInbox:
     { init, togglePopover, closePopover, isPopoverOpen, openTab, openSettings,
       renderFullView, destroyFullView, recordEvent, getUnreadCount, refresh }
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_PREFIX = 'crm_laconio_inbox_v1:';
  const POPOVER_ID = 'laconio-inbox-popover';
  const TRIGGER_ID = 'topbar-inbox-btn';
  const BADGE_ID = 'topbar-inbox-badge';

  const DEFAULT_SETTINGS = {
    dnd: false,
    defaultLevel: 'mentions_and_tasks', // 'all' | 'mentions_and_tasks' | 'direct_only' | 'none'
    directMentions: true,
    suppressEveryone: false,
    suppressRoles: false,
    notifyAssigned: true,
    notifyStatusChange: true,
    notifyComments: true,
    notifyAiReview: true,
    notifyChatMentions: true,
    showToasts: true,
    playSound: false,
    autoMarkReadOnOpen: true,
    showBadgeCount: true,
    perServer: {}
  };

  const DEFAULT_STATUS_OPTIONS = [
    { id: 'backlog', title: 'Бэклог', color: '#87909e', category: 'open' },
    { id: 'in_progress', title: 'В работе', color: '#5f55ee', category: 'active' },
    { id: 'ai_review', title: 'На проверке (ИИ)', color: '#f59e0b', category: 'active' },
    { id: 'done', title: 'Готово', color: '#16a34a', category: 'closed' }
  ];

  const PRIORITY_META = {
    critical: { label: 'Критично', color: '#ef4444', rank: 0 },
    high: { label: 'Высокий', color: '#f59e0b', rank: 1 },
    medium: { label: 'Средний', color: '#3b82f6', rank: 2 },
    low: { label: 'Низкий', color: '#64748b', rank: 3 }
  };

  const ROLE_ALIASES = {
    owner: ['owner', 'владелец', 'овнер', 'админ', 'админы', 'admin', 'admins', 'руководство'],
    partner: ['partner', 'партнер', 'партнёр', 'сооснователь', 'админ', 'админы'],
    coder: ['coder', 'кодер', 'кодеры', 'разраб', 'разрабы', 'разработчик', 'разработчики', 'dev', 'devs'],
    designer: ['designer', 'дизайнер', 'дизайнеры', 'ивенты', 'арт'],
    moderator: ['moderator', 'модер', 'модеры', 'модератор', 'модераторы', 'mod', 'mods', 'staff', 'стафф']
  };

  const ui = {
    initialized: false,
    popoverOpen: false,
    fullContainer: null,
    activeTab: 'tasks', // 'tasks' | 'unread' | 'mentions' | 'notes'
    settingsOpen: false,
    serverFilter: 'all',
    sortBy: 'newest', // 'newest' | 'unread' | 'priority' | 'server' | 'status'
    searchQuery: '',
    searchOpen: false,
    sortOpen: false,
    hideDone: false,
    mentionFilter: 'all', // 'all' | 'direct' | 'role' | 'everyone'
    openReplyKey: null,
    selectedFullKey: null,
    noteComposerOpen: false,
    noteDraftTitle: '',
    noteDraftBody: '',
    noteDraftServerId: '',
    noteDraftTaskKey: '',
    currentUserId: null,
    store: null,
    audioCtx: null,
    pulseTimer: null,
    listenersBound: false
  };

  // =========================================================================
  // Safe App Context & Formatting Helpers
  // =========================================================================

  function getApp() {
    return typeof window !== 'undefined' && window.LaconioApp ? window.LaconioApp : null;
  }

  function getCtx() {
    const app = getApp();
    if (!app || typeof app.getContext !== 'function') return null;
    try {
      return app.getContext() || null;
    } catch (_) {
      return null;
    }
  }

  function getServers() {
    const ctx = getCtx();
    return ctx && Array.isArray(ctx.servers) ? ctx.servers : [];
  }

  function getUsers() {
    const ctx = getCtx();
    return ctx && Array.isArray(ctx.users) ? ctx.users : [];
  }

  function getRoles() {
    const ctx = getCtx();
    return ctx && Array.isArray(ctx.roles) ? ctx.roles : [];
  }

  function getMe() {
    const ctx = getCtx();
    if (ctx && ctx.currentUser && ctx.currentUser.id) return ctx.currentUser;
    const users = getUsers();
    return users[0] || { id: 'u-alexey', name: 'Алексей Волков', username: 'username1', roleId: 'owner' };
  }

  function getActiveRoleId() {
    const ctx = getCtx();
    if (ctx && ctx.activeRoleId) return ctx.activeRoleId;
    return getMe().roleId || 'owner';
  }

  function findServer(serverId) {
    return getServers().find((s) => s.id === serverId) || null;
  }

  function findTask(serverId, taskId) {
    const srv = findServer(serverId);
    if (!srv || !Array.isArray(srv.devTasks)) return null;
    const task = srv.devTasks.find((t) => t.id === taskId);
    return task ? { server: srv, task } : null;
  }

  function findUser(userId) {
    return getUsers().find((u) => u.id === userId) || { id: userId || 'sys', name: 'Команда', username: 'team', avatarColor: '#64748b' };
  }

  function getInitials(name) {
    const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function renderAvatarHtml(user, sizePx) {
    const size = sizePx || 32;
    const u = user || { name: 'Команда', avatarColor: '#64748b' };
    const app = getApp();
    if (app && typeof app.renderAvatarCircleHtml === 'function' && u.id) {
      try {
        return app.renderAvatarCircleHtml(u, { sizePx: size, fontSizePx: Math.max(9, Math.round(size * 0.34)) });
      } catch (_) {}
    }
    const bg = u.avatarColor || '#64748b';
    return `<span class="lci-avatar-fallback" style="width:${size}px;height:${size}px;font-size:${Math.max(9, Math.round(size * 0.34))}px;background:${esc(bg)}">${esc(u.initials || getInitials(u.name))}</span>`;
  }

  function getStatusOptions(srv) {
    const cfgStatuses =
      srv &&
      srv.clickupConfig &&
      srv.clickupConfig.statusesByScope &&
      Array.isArray(srv.clickupConfig.statusesByScope.default) &&
      srv.clickupConfig.statusesByScope.default.length
        ? srv.clickupConfig.statusesByScope.default
        : null;
    if (cfgStatuses) return cfgStatuses;
    const ctx = getCtx();
    if (ctx && Array.isArray(ctx.statusColumns) && ctx.statusColumns.length) {
      return ctx.statusColumns.map((c) => ({
        id: c.id,
        title: c.title || c.label || c.id,
        color: c.color || '#87909e',
        category: c.id === 'done' ? 'closed' : c.id === 'backlog' ? 'open' : 'active'
      }));
    }
    return DEFAULT_STATUS_OPTIONS;
  }

  function getStatusMeta(srv, statusId) {
    const list = getStatusOptions(srv);
    return (
      list.find((s) => s.id === statusId) ||
      DEFAULT_STATUS_OPTIONS.find((s) => s.id === statusId) ||
      { id: statusId || 'backlog', title: statusId || 'Бэклог', color: '#87909e', category: 'open' }
    );
  }

  function isClosedStatus(srv, statusId) {
    const meta = getStatusMeta(srv, statusId);
    return meta.category === 'closed' || statusId === 'done';
  }

  function getPriorityMeta(prio) {
    return PRIORITY_META[prio] || PRIORITY_META.medium;
  }

  function hexToRgba(hex, alpha) {
    const h = String(hex || '').replace('#', '');
    if (h.length !== 6) return `rgba(95, 85, 238, ${alpha})`;
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return `rgba(95, 85, 238, ${alpha})`;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeRegex(str) {
    return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function formatShortTime(ts) {
    const num = Number(ts) || 0;
    if (!num) return '—';
    const diff = Math.max(0, Date.now() - num);
    const sec = Math.floor(diff / 1000);
    if (sec < 50) return 'сейчас';
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}м`;
    const hrs = Math.floor(min / 60);
    if (hrs < 24) return `${hrs}ч`;
    const days = Math.floor(hrs / 24);
    if (days === 1) return 'вчера';
    if (days < 7) return `${days}д`;
    try {
      return new Date(num).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
    } catch (_) {
      return `${days}д`;
    }
  }

  function getDateGroupLabel(ts) {
    const num = Number(ts) || 0;
    if (!num) return 'Ранее';
    const now = new Date();
    const d = new Date(num);
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startYesterday = startToday - 86400 * 1000;
    if (d.getTime() >= startToday) return 'Сегодня';
    if (d.getTime() >= startYesterday) return 'Вчера';
    return 'Ранее';
  }

  function taskKey(serverId, taskId) {
    return `${serverId}::${taskId}`;
  }

  function shortServerLabel(srv) {
    if (!srv) return 'Сервер';
    const raw = String(srv.shortName || srv.name || 'Сервер').trim();
    return raw.replace(/^Laconio\s+/i, '').trim() || raw;
  }

  function svg(name, size) {
    const s = size || 14;
    const p = {
      inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"></polyline><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path>',
      check: '<polyline points="20 6 9 17 4 12"></polyline>',
      'check-all': '<path d="M18 6L7 17l-5-5"></path><path d="M22 10l-7.5 7.5L13 16"></path>',
      settings: '<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>',
      expand: '<polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line>',
      bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path>',
      'bell-off': '<path d="M13.73 21a2 2 0 0 1-3.46 0"></path><path d="M18.63 13A17.89 17.89 0 0 1 18 8"></path><path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14"></path><path d="M18 8a6 6 0 0 0-9.33-5"></path><line x1="1" y1="1" x2="23" y2="23"></line>',
      moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>',
      search: '<circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>',
      sliders: '<line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line><line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line><line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line><line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line><line x1="17" y1="16" x2="23" y2="16"></line>',
      message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>',
      'arrow-right': '<line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline>',
      'arrow-left': '<line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline>',
      'arrow-up-right': '<line x1="7" y1="17" x2="17" y2="7"></line><polyline points="7 7 17 7 17 17"></polyline>',
      'chevron-down': '<polyline points="6 9 12 15 18 9"></polyline>',
      bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>',
      'bookmark-fill': '<path fill="currentColor" d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>',
      plus: '<line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line>',
      trash: '<polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>',
      close: '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>',
      send: '<line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>',
      at: '<circle cx="12" cy="12" r="4"></circle><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94"></path>',
      zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>',
      user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle>',
      sparkles: '<path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z"></path>',
      github: '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"></path><path d="M9 18c-4.51 2-5-2-7-2"></path>',
      server: '<rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect><rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect><line x1="6" y1="6" x2="6.01" y2="6"></line><line x1="6" y1="18" x2="6.01" y2="18"></line>'
    };
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p[name] || p.inbox}</svg>`;
  }

  function showToast(msg, type, actionLabel, actionCb) {
    const app = getApp();
    if (app && typeof app.showToast === 'function') {
      app.showToast(msg, type || 'info', actionLabel, actionCb);
    }
  }

  function playChime() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ui.audioCtx) ui.audioCtx = new AC();
      const ctx = ui.audioCtx;
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.06, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    } catch (_) {}
  }

  // =========================================================================
  // Per-User Persistent Store
  // =========================================================================

  function makeEmptyStore() {
    return {
      settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
      events: [],
      readIds: [],
      bookmarks: [],
      notes: [],
      mutedTasks: [],
      watchedTasks: [],
      seeded: false
    };
  }

  function storageKey(userId) {
    return STORAGE_PREFIX + (userId || 'u-alexey');
  }

  function ensureStoreLoaded() {
    const me = getMe();
    const uid = me.id || 'u-alexey';
    if (ui.store && ui.currentUserId === uid) return ui.store;

    ui.currentUserId = uid;
    let parsed = null;
    try {
      const raw = window.localStorage.getItem(storageKey(uid));
      if (raw) parsed = JSON.parse(raw);
    } catch (_) {
      parsed = null;
    }

    const base = makeEmptyStore();
    if (parsed && typeof parsed === 'object') {
      base.settings = Object.assign({}, DEFAULT_SETTINGS, parsed.settings || {});
      base.settings.perServer =
        parsed.settings && parsed.settings.perServer && typeof parsed.settings.perServer === 'object'
          ? Object.assign({}, parsed.settings.perServer)
          : {};
      base.events = Array.isArray(parsed.events) ? parsed.events : [];
      base.readIds = Array.isArray(parsed.readIds) ? parsed.readIds : [];
      base.bookmarks = Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [];
      base.notes = Array.isArray(parsed.notes) ? parsed.notes : [];
      base.mutedTasks = Array.isArray(parsed.mutedTasks) ? parsed.mutedTasks : [];
      base.watchedTasks = Array.isArray(parsed.watchedTasks) ? parsed.watchedTasks : [];
      base.seeded = Boolean(parsed.seeded);
    }

    ui.store = base;
    if (!ui.store.seeded && getServers().length > 0) {
      ensureSeededData();
    }
    return ui.store;
  }

  function saveStore() {
    if (!ui.store || !ui.currentUserId) return;
    try {
      if (ui.store.events.length > 180) ui.store.events = ui.store.events.slice(0, 180);
      if (ui.store.readIds.length > 400) ui.store.readIds = ui.store.readIds.slice(-400);
      window.localStorage.setItem(storageKey(ui.currentUserId), JSON.stringify(ui.store));
    } catch (_) {}
  }

  function findFirstTextChannel(srv) {
    if (!srv) return null;
    const spaces = Array.isArray(srv.chatSpaces) ? srv.chatSpaces : [];
    for (const cs of spaces) {
      const ch = (cs.channels || []).find((c) => c.kind === 'text');
      if (ch) return { chatSpace: cs, channel: ch };
    }
    if (Array.isArray(srv.channels)) {
      const ch = srv.channels.find((c) => c.kind === 'text');
      if (ch) return { chatSpace: null, channel: ch };
    }
    return null;
  }

  function ensureSeededData() {
    const store = ui.store;
    if (!store || store.seeded) return;
    const servers = getServers();
    if (!servers.length) return;

    const me = getMe();
    const myTag = `@${me.username || 'username1'}`;
    const roleId = getActiveRoleId();
    const roleObj = getRoles().find((r) => r.id === roleId);
    const roleTag = roleObj && roleObj.name ? `@${roleObj.name}` : '@Кодеры';
    const now = Date.now();
    const min = 60 * 1000;

    const srv1 = servers.find((s) => s.id === 'srv-laconio-rpg') || servers[0];
    const srv2 = servers.find((s) => s.id === 'srv-laconio-anarchy') || servers[1] || srv1;
    const srv3 = servers.find((s) => s.id === 'srv-laconio-creative') || servers[2] || srv1;

    const pickTask = (srv, preferredIds, fallbackIdx) => {
      const list = (srv && srv.devTasks) || [];
      for (const pid of preferredIds) {
        const hit = list.find((t) => t.id === pid);
        if (hit) return hit;
      }
      return list[fallbackIdx || 0] || null;
    };

    const seededEvents = [];

    const t1 = pickTask(srv1, ['dev-101'], 0);
    if (t1) {
      seededEvents.push({
        id: 'seed-evt-1',
        type: 'task_comment',
        serverId: srv1.id,
        taskId: t1.id,
        actorId: 'u-ivan',
        targetUserId: me.id,
        mentionKind: 'direct',
        text: `${myTag} посмотри, пожалуйста, новые цифры по титану для стального каркаса — можно ли уже закрывать?`,
        timestamp: now - 14 * min
      });
    }

    const t2 = pickTask(srv1, ['dev-110', 'dev-104'], 1);
    if (t2) {
      seededEvents.push({
        id: 'seed-evt-2',
        type: 'status_change',
        serverId: srv1.id,
        taskId: t2.id,
        actorId: 'u-sergey',
        targetUserId: me.id,
        nextStatus: t2.status || 'in_progress',
        text: `Обновлён статус ${t2.code}: «${getStatusMeta(srv1, t2.status).title}». Сборка готова к смоук-тесту.`,
        timestamp: now - 42 * min
      });
    }

    const t3 = pickTask(srv2, ['pvp-202', 'pvp-201'], 0);
    if (t3) {
      seededEvents.push({
        id: 'seed-evt-3',
        type: t3.status === 'ai_review' ? 'ai_review' : 'task_comment',
        serverId: srv2.id,
        taskId: t3.id,
        actorId: 'claude-agent',
        targetUserId: me.id,
        mentionKind: 'direct',
        text: `${myTag} патч для ${t3.code} прошёл проверку на тестовом узле — требуется ваше подтверждение.`,
        timestamp: now - 95 * min
      });
    }

    const t4 = pickTask(srv3, ['mg-302', 'mg-301'], 0);
    if (t4) {
      seededEvents.push({
        id: 'seed-evt-4',
        type: 'task_comment',
        serverId: srv3.id,
        taskId: t4.id,
        actorId: 'u-alina',
        targetUserId: '',
        mentionKind: 'role',
        mentionLabel: roleTag,
        text: `${roleTag} нужна быстрая сверка баланса перед запуском сезона по задаче ${t4.code}.`,
        timestamp: now - 190 * min
      });
    }

    const chRef = findFirstTextChannel(srv1);
    if (chRef && chRef.channel) {
      seededEvents.push({
        id: 'seed-evt-5',
        type: 'chat_message',
        serverId: srv1.id,
        chatSpaceId: chRef.chatSpace ? chRef.chatSpace.id : null,
        channelId: chRef.channel.id,
        channelName: chRef.channel.name || 'general',
        actorId: 'u-maksim',
        targetUserId: '',
        mentionKind: 'everyone',
        text: `@everyone сегодня в 20:00 короткий синк по релизу патча и разбору тикетов игроков.`,
        timestamp: now - 260 * min
      });
    }

    store.events = seededEvents;

    if (t2) {
      store.bookmarks.push({
        id: 'seed-bm-1',
        kind: 'task',
        serverId: srv1.id,
        taskId: t2.id,
        title: t2.title,
        code: t2.code,
        createdAt: now - 50 * min
      });
    }

    store.notes.push({
      id: 'seed-note-1',
      title: 'Проверить перед релизом v2.4.2',
      body: 'Сверить расход титана с Иваном и подтвердить аппрув фикса кланового щита на Anarchy.',
      serverId: srv1.id,
      taskKey: t1 ? taskKey(srv1.id, t1.id) : '',
      done: false,
      createdAt: now - 120 * min
    });

    store.seeded = true;
    saveStore();
  }

  // =========================================================================
  // Mention Parsing & Smart Notification Filtering
  // =========================================================================

  function detectMentions(text, user, roles) {
    const raw = String(text || '');
    const result = { direct: false, role: false, roleLabel: '', everyone: false, tags: [] };
    if (!raw || raw.indexOf('@') === -1) return result;

    const lower = raw.toLowerCase();
    const u = user || getMe();

    if (/(?:^|\s)@(everyone|here|все|all)\b/i.test(raw)) {
      result.everyone = true;
      const m = raw.match(/(?:^|\s)(@(?:everyone|here|все|all))\b/i);
      result.tags.push(m ? m[1] : '@everyone');
    }

    const directCandidates = [];
    if (u.username) directCandidates.push(String(u.username).trim());
    if (u.name) {
      const first = String(u.name).trim().split(/\s+/)[0];
      if (first && first.length >= 3) directCandidates.push(first);
    }
    for (const cand of directCandidates) {
      const re = new RegExp(`(?:^|[^\\p{L}\\p{N}_])@${escapeRegex(cand)}(?=$|[^\\p{L}\\p{N}_])`, 'iu');
      if (re.test(raw)) {
        result.direct = true;
        result.tags.push(`@${cand}`);
        break;
      }
    }

    const myRoleIds = new Set([getActiveRoleId(), u.roleId].filter(Boolean));
    const roleList = Array.isArray(roles) ? roles : getRoles();
    for (const rId of myRoleIds) {
      const roleObj = roleList.find((r) => r.id === rId);
      const aliases = new Set(ROLE_ALIASES[rId] || []);
      aliases.add(String(rId).toLowerCase());
      if (roleObj && roleObj.name) aliases.add(String(roleObj.name).toLowerCase());
      for (const alias of aliases) {
        if (!alias || alias.length < 3) continue;
        const re = new RegExp(`(?:^|[^\\p{L}\\p{N}_])@${escapeRegex(alias)}(?=$|[^\\p{L}\\p{N}_])`, 'iu');
        if (re.test(lower)) {
          result.role = true;
          result.roleLabel = roleObj && roleObj.name ? `@${roleObj.name}` : `@${alias}`;
          result.tags.push(result.roleLabel);
          break;
        }
      }
      if (result.role) break;
    }

    return result;
  }

  function highlightMentionsHtml(text) {
    const safe = esc(text || '');
    return safe.replace(/(^|[\s(])(@[\p{L}\p{N}_-]+)/gu, (match, pre, token) => {
      const low = token.toLowerCase();
      if (low === '@everyone' || low === '@here' || low === '@все' || low === '@all') {
        return `${pre}<span class="lci-mention-hl lci-mention-everyone">${token}</span>`;
      }
      const me = getMe();
      const myU = String(me.username || '').toLowerCase();
      const myFirst = String(me.name || '').trim().split(/\s+/)[0].toLowerCase();
      const tokBare = low.slice(1);
      if ((myU && tokBare === myU) || (myFirst && tokBare === myFirst)) {
        return `${pre}<span class="lci-mention-hl">${token}</span>`;
      }
      return `${pre}<span class="lci-mention-hl lci-mention-role">${token}</span>`;
    });
  }

  function getServerRule(serverId) {
    const store = ensureStoreLoaded();
    const raw = (store.settings.perServer && store.settings.perServer[serverId]) || null;
    return {
      level: raw && raw.level ? raw.level : 'inherit',
      suppressEveryone: Boolean(raw && raw.suppressEveryone),
      suppressRoles: Boolean(raw && raw.suppressRoles)
    };
  }

  function getEffectiveServerLevel(serverId) {
    const store = ensureStoreLoaded();
    const rule = getServerRule(serverId);
    if (rule.level === 'mute') return 'none';
    if (rule.level && rule.level !== 'inherit') return rule.level;
    return store.settings.defaultLevel || 'mentions_and_tasks';
  }

  function isTaskMuted(serverId, taskId) {
    if (!taskId) return false;
    return ensureStoreLoaded().mutedTasks.includes(taskKey(serverId, taskId));
  }

  function isBookmarked(serverId, taskId) {
    return ensureStoreLoaded().bookmarks.some((b) => b.kind === 'task' && b.serverId === serverId && b.taskId === taskId);
  }

  function isEventRead(eventId) {
    return ensureStoreLoaded().readIds.includes(eventId);
  }

  function classifyEventMention(evt) {
    if (evt.mentionKind) return evt.mentionKind;
    const parsed = detectMentions(evt.text || '', getMe(), getRoles());
    if (parsed.direct) return 'direct';
    if (parsed.role) return 'role';
    if (parsed.everyone) return 'everyone';
    return null;
  }

  function isGitHubEvent(evt) {
    return Boolean(evt && (evt.kind === 'github' || evt.source === 'github' || evt.type === 'github'));
  }

  function isServerOpsEvent(evt) {
    return Boolean(evt && (evt.kind === 'server_ops' || evt.source === 'server_ops' || evt.type === 'server_ops'));
  }

  function isEventAllowedBySettings(evt) {
    const store = ensureStoreLoaded();
    const s = store.settings;
    if (!evt) return false;

    if (evt.taskId && isTaskMuted(evt.serverId, evt.taskId)) return false;

    const srvRule = getServerRule(evt.serverId);
    if (srvRule.level === 'mute') return false;

    const effLevel = getEffectiveServerLevel(evt.serverId);
    if (effLevel === 'none') return false;

    if (isGitHubEvent(evt)) {
      if (effLevel === 'direct_only') {
        const mKindGh = classifyEventMention(evt);
        const me = getMe();
        return Boolean(mKindGh === 'direct' || evt.targetUserId === me.id || evt.severity === 'error' || evt.severity === 'critical');
      }
      return true;
    }

    if (isServerOpsEvent(evt)) {
      if (effLevel === 'direct_only') {
        return Boolean(evt.severity === 'error' || evt.severity === 'critical');
      }
      return true;
    }

    const mKind = classifyEventMention(evt);
    if (mKind === 'everyone' && (s.suppressEveryone || srvRule.suppressEveryone)) return false;
    if (mKind === 'role' && (s.suppressRoles || srvRule.suppressRoles)) return false;
    if (mKind === 'direct' && !s.directMentions) return false;

    if (evt.type === 'task_assigned' && !s.notifyAssigned) return false;
    if (evt.type === 'status_change' && !s.notifyStatusChange) return false;
    if (evt.type === 'task_comment' && !mKind && !s.notifyComments) return false;
    if (evt.type === 'ai_review' && !s.notifyAiReview) return false;
    if (evt.type === 'chat_message' && !s.notifyChatMentions) return false;

    if (effLevel === 'direct_only') {
      const me = getMe();
      const isDirect = mKind === 'direct' || evt.targetUserId === me.id || evt.type === 'task_assigned';
      if (!isDirect) return false;
    } else if (effLevel === 'mentions_and_tasks') {
      if (evt.type === 'chat_message' && !mKind) return false;
    }

    return true;
  }

  // =========================================================================
  // Cross-Server Aggregation Engine
  // =========================================================================

  function collectAllEvents() {
    const store = ensureStoreLoaded();
    const me = getMe();
    const roles = getRoles();
    const byId = new Map();

    for (const evt of store.events) {
      if (!evt || !evt.id) continue;
      const isGh = isGitHubEvent(evt);
      const isSrvOps = isServerOpsEvent(evt);
      if (!isGh && !isSrvOps && !findServer(evt.serverId)) continue;
      const fallbackSrv = getServers()[0];
      const resolvedServerId = findServer(evt.serverId) ? evt.serverId : (fallbackSrv ? fallbackSrv.id : evt.serverId);
      byId.set(evt.id, Object.assign({}, evt, { serverId: resolvedServerId, mentionKind: classifyEventMention(evt) }));
    }

    for (const srv of getServers()) {
      for (const cs of srv.chatSpaces || []) {
        for (const ch of cs.channels || []) {
          if (ch.kind !== 'text' || !Array.isArray(ch.messages)) continue;
          for (const msg of ch.messages) {
            if (!msg || !msg.text || msg.authorId === me.id) continue;
            const m = detectMentions(msg.text, me, roles);
            if (!m.direct && !m.role && !m.everyone) continue;
            const id = `chm::${srv.id}::${ch.id}::${msg.id || msg.isoTimestamp || msg.text.slice(0, 16)}`;
            if (byId.has(id)) continue;
            const mKind = m.direct ? 'direct' : m.role ? 'role' : 'everyone';
            const ts = msg.isoTimestamp ? Date.parse(msg.isoTimestamp) : Date.now() - 3 * 3600 * 1000;
            byId.set(id, {
              id,
              type: 'chat_message',
              serverId: srv.id,
              chatSpaceId: cs.id,
              channelId: ch.id,
              channelName: ch.name,
              actorId: msg.authorId,
              mentionKind: mKind,
              mentionLabel: m.roleLabel || '',
              text: msg.text,
              timestamp: isNaN(ts) ? Date.now() - 3600 * 1000 : ts,
              dynamic: true
            });
          }
        }
      }
    }

    return Array.from(byId.values()).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }

  function getUnreadEvents() {
    return collectAllEvents().filter((evt) => !isEventRead(evt.id) && isEventAllowedBySettings(evt));
  }

  function getMentionEvents() {
    return collectAllEvents().filter((evt) => {
      if (!evt.mentionKind) return false;
      if (getServerRule(evt.serverId).level === 'mute') return false;
      if (ui.mentionFilter !== 'all' && evt.mentionKind !== ui.mentionFilter) return false;
      return true;
    });
  }

  function collectTouchedTasks() {
    const store = ensureStoreLoaded();
    const me = getMe();
    const roleId = getActiveRoleId();
    const roles = getRoles();
    const allEvents = collectAllEvents();

    const eventsByTask = new Map();
    for (const evt of allEvents) {
      if (!evt.taskId) continue;
      const k = taskKey(evt.serverId, evt.taskId);
      if (!eventsByTask.has(k)) eventsByTask.set(k, []);
      eventsByTask.get(k).push(evt);
    }

    const items = [];
    for (const srv of getServers()) {
      for (const task of srv.devTasks || []) {
        const k = taskKey(srv.id, task.id);
        const reasons = [];
        let latestMentionKind = null;
        let snippet = '';
        let snippetAuthorId = null;

        if (task.assigneeId === me.id) reasons.push({ kind: 'assigned', label: 'Вам' });
        if ((task.subtasks || []).some((st) => st.assigneeId === me.id)) {
          reasons.push({ kind: 'assigned', label: 'Подзадача' });
        }
        if ((task.comments || []).some((c) => c.authorId === me.id)) {
          reasons.push({ kind: 'commented', label: 'Вы в теме' });
        }

        const metaMention = detectMentions([task.title || '', task.description || ''].join(' '), me, roles);
        if (metaMention.direct) {
          reasons.push({ kind: 'direct', label: '@я' });
          latestMentionKind = 'direct';
        } else if (metaMention.role) {
          reasons.push({ kind: 'role', label: metaMention.roleLabel || '@роль' });
          latestMentionKind = latestMentionKind || 'role';
        } else if (metaMention.everyone) {
          reasons.push({ kind: 'everyone', label: '@everyone' });
          latestMentionKind = latestMentionKind || 'everyone';
        }

        for (const c of task.comments || []) {
          const cm = detectMentions(c.text || '', me, roles);
          if (cm.direct && !reasons.some((r) => r.kind === 'direct')) {
            reasons.push({ kind: 'direct', label: '@я' });
            latestMentionKind = 'direct';
          } else if (cm.role && !reasons.some((r) => r.kind === 'role')) {
            reasons.push({ kind: 'role', label: cm.roleLabel || '@роль' });
            latestMentionKind = latestMentionKind || 'role';
          } else if (cm.everyone && !reasons.some((r) => r.kind === 'everyone')) {
            reasons.push({ kind: 'everyone', label: '@everyone' });
            latestMentionKind = latestMentionKind || 'everyone';
          }
        }

        if (task.status === 'ai_review' && (roleId === 'owner' || roleId === 'coder')) {
          reasons.push({ kind: 'ai', label: 'ИИ-ревью' });
        }

        if (store.watchedTasks.includes(k)) {
          reasons.push({ kind: 'status', label: 'В фокусе' });
        }

        const tEvents = eventsByTask.get(k) || [];
        const allowedUnreadEvents = tEvents.filter((e) => !isEventRead(e.id) && isEventAllowedBySettings(e));
        if (tEvents.length && !reasons.length) {
          reasons.push({ kind: 'comment', label: 'Событие' });
        }

        if (!reasons.length) continue;

        if (tEvents[0]) {
          snippet = tEvents[0].text || '';
          snippetAuthorId = tEvents[0].actorId || null;
          if (tEvents[0].mentionKind === 'direct') latestMentionKind = 'direct';
        } else if ((task.comments || []).length) {
          const lastC = task.comments[task.comments.length - 1];
          snippet = lastC.text || '';
          snippetAuthorId = lastC.authorId || null;
        } else {
          snippet = task.description || '';
          snippetAuthorId = task.assigneeId || null;
        }

        const lastTs = tEvents[0]
          ? tEvents[0].timestamp
          : task._updatedAt || (task._fresh ? Date.now() : Date.now() - (items.length + 1) * 45 * 60 * 1000);

        items.push({
          key: k,
          kind: 'task',
          server: srv,
          serverId: srv.id,
          task,
          taskId: task.id,
          reasons,
          mentionKind: latestMentionKind,
          unreadCount: allowedUnreadEvents.length,
          unreadEventIds: allowedUnreadEvents.map((e) => e.id),
          allEventIds: tEvents.map((e) => e.id),
          snippet,
          snippetAuthorId,
          timestamp: lastTs,
          muted: isTaskMuted(srv.id, task.id),
          bookmarked: isBookmarked(srv.id, task.id),
          isDone: isClosedStatus(srv, task.status)
        });
      }
    }

    return items;
  }

  function applyFilterAndSort(items) {
    const q = ui.searchQuery.trim().toLowerCase();
    let out = items.slice();

    if (ui.serverFilter && ui.serverFilter !== 'all') {
      out = out.filter((it) => it.serverId === ui.serverFilter);
    }

    if (ui.activeTab === 'tasks' && ui.hideDone) {
      out = out.filter((it) => !it.isDone);
    }

    if (q) {
      out = out.filter((it) => {
        const parts = [
          it.server ? it.server.name : '',
          it.server ? it.server.shortName : '',
          it.task ? it.task.code : '',
          it.task ? it.task.title : '',
          it.channelName || '',
          it.title || '',
          it.repoFullName || '',
          isGitHubEvent(it) ? 'github git' : '',
          isServerOpsEvent(it) ? 'server сервер статус бэкап консоль отчёт alert' : '',
          it.snippet || '',
          it.text || ''
        ];
        return parts.join(' ').toLowerCase().includes(q);
      });
    }

    out.sort((a, b) => {
      if (ui.sortBy === 'server') {
        const cmp = ((a.server && a.server.shortName) || '').localeCompare((b.server && b.server.shortName) || '', 'ru');
        if (cmp !== 0) return cmp;
      } else if (ui.sortBy === 'priority') {
        const pA = a.task ? getPriorityMeta(a.task.priority).rank : 9;
        const pB = b.task ? getPriorityMeta(b.task.priority).rank : 9;
        if (pA !== pB) return pA - pB;
      } else if (ui.sortBy === 'status') {
        const sA = a.task ? getStatusMeta(a.server, a.task.status).title : 'ЯЯЯ';
        const sB = b.task ? getStatusMeta(b.server, b.task.status).title : 'ЯЯЯ';
        const cmp = sA.localeCompare(sB, 'ru');
        if (cmp !== 0) return cmp;
      } else if (ui.sortBy === 'unread') {
        const uA = a.unreadCount > 0 || a.isUnread ? 1 : 0;
        const uB = b.unreadCount > 0 || b.isUnread ? 1 : 0;
        if (uA !== uB) return uB - uA;
      }
      return (b.timestamp || 0) - (a.timestamp || 0);
    });

    return out;
  }

  function getUnreadCount() {
    ensureStoreLoaded();
    return getUnreadEvents().length;
  }

  // =========================================================================
  // Live Event Recording
  // =========================================================================

  function recordEvent(rawEvt) {
    if (!rawEvt) return null;
    const isGh = isGitHubEvent(rawEvt);
    const isSrvOps = isServerOpsEvent(rawEvt);
    const ctx = getCtx();
    const fallbackSrv = (ctx && ctx.currentServer) || getServers()[0] || null;
    const resolvedServerId =
      rawEvt.serverId && rawEvt.serverId !== '*' && findServer(rawEvt.serverId)
        ? rawEvt.serverId
        : fallbackSrv
          ? fallbackSrv.id
          : rawEvt.serverId || '';
    if (!resolvedServerId) return null;

    const store = ensureStoreLoaded();
    const me = getMe();
    const roles = getRoles();
    const text = String(rawEvt.text || rawEvt.message || rawEvt.body || rawEvt.title || '').trim();
    const mention = detectMentions(text, me, roles);
    const mentionKind = rawEvt.mentionKind || (mention.direct ? 'direct' : mention.role ? 'role' : mention.everyone ? 'everyone' : null);

    const isSelf = rawEvt.actorId && rawEvt.actorId === me.id;
    const isTest = Boolean(rawEvt.isTest);
    if (!isGh && !isSrvOps && isSelf && !isTest && !mentionKind && rawEvt.type !== 'task_assigned' && rawEvt.type !== 'status_change') {
      return null;
    }

    const evt = {
      id: rawEvt.id || `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: rawEvt.type || (isGh ? 'github' : 'task_comment'),
      kind: rawEvt.kind || (isGh ? 'github' : null),
      source: rawEvt.source || (isGh ? 'github' : null),
      title: rawEvt.title || '',
      repoFullName: rawEvt.repoFullName || rawEvt.repo || '',
      repoId: rawEvt.repoId || '',
      tabId: rawEvt.tabId || 'monitor',
      severity: rawEvt.severity || '',
      actorName: rawEvt.actorName || '',
      serverId: resolvedServerId,
      taskId: rawEvt.taskId || null,
      chatSpaceId: rawEvt.chatSpaceId || null,
      channelId: rawEvt.channelId || null,
      channelName: rawEvt.channelName || null,
      actorId: rawEvt.actorId || (isGh ? 'github' : 'u-ivan'),
      targetUserId: rawEvt.targetUserId || '',
      nextStatus: rawEvt.nextStatus || null,
      mentionKind,
      mentionLabel: rawEvt.mentionLabel || mention.roleLabel || '',
      text,
      timestamp: rawEvt.timestamp || Date.now()
    };

    let relevant = isGh || isSrvOps || isTest || Boolean(mentionKind) || evt.targetUserId === me.id;
    if (!relevant && evt.taskId) {
      const hit = findTask(evt.serverId, evt.taskId);
      if (hit) {
        const t = hit.task;
        if (
          t.assigneeId === me.id ||
          (t.subtasks || []).some((st) => st.assigneeId === me.id) ||
          (t.comments || []).some((c) => c.authorId === me.id) ||
          store.watchedTasks.includes(taskKey(evt.serverId, evt.taskId)) ||
          (evt.type === 'ai_review' && (getActiveRoleId() === 'owner' || getActiveRoleId() === 'coder'))
        ) {
          relevant = true;
        }
      }
    }
    if (!relevant) return null;

    store.events.unshift(evt);
    saveStore();

    if (isEventAllowedBySettings(evt) && !store.settings.dnd) {
      triggerBadgePulse();
      if (store.settings.playSound) playChime();
      if (store.settings.showToasts && rawEvt.silent !== true) {
        const srv = findServer(evt.serverId);
        const actor = isGh
          ? { name: evt.actorName || 'GitHub' }
          : findUser(evt.actorId);
        const label = isGh
          ? (evt.repoFullName || 'GitHub Hub')
          : evt.taskId
            ? ((findTask(evt.serverId, evt.taskId) || {}).task || {}).code || 'Задача'
            : `#${evt.channelName || 'чат'}`;
        showToast(
          isGh
            ? `GitHub · ${label} — ${(evt.title || text).slice(0, 76)}`
            : `${srv ? srv.shortName : 'Hub'} · ${label} — ${actor.name}: ${text.slice(0, 72)}`,
          evt.severity === 'error' ? 'warning' : evt.mentionKind === 'direct' ? 'info' : 'success',
          isGh ? 'GitHub →' : 'Открыть →',
          () => jumpToEventTarget(evt)
        );
      }
    }

    refresh();
    return evt;
  }

  function triggerBadgePulse() {
    const badge = document.getElementById(BADGE_ID);
    if (!badge) return;
    badge.classList.remove('is-pulse');
    void badge.offsetWidth;
    badge.classList.add('is-pulse');
    clearTimeout(ui.pulseTimer);
    ui.pulseTimer = setTimeout(() => badge.classList.remove('is-pulse'), 460);
  }

  // =========================================================================
  // Actions
  // =========================================================================

  function markEventsRead(ids) {
    const store = ensureStoreLoaded();
    let changed = false;
    for (const id of ids) {
      if (id && !store.readIds.includes(id)) {
        store.readIds.push(id);
        changed = true;
      }
    }
    if (changed) {
      saveStore();
      refresh();
    }
  }

  function markEventUnread(id) {
    const store = ensureStoreLoaded();
    const idx = store.readIds.indexOf(id);
    if (idx !== -1) {
      store.readIds.splice(idx, 1);
      saveStore();
      refresh();
    }
  }

  function markAllRead() {
    const unread = getUnreadEvents();
    if (!unread.length) return;
    markEventsRead(unread.map((e) => e.id));
    showToast('Всё отмечено прочитанным', 'success');
  }

  function toggleBookmark(serverId, taskId) {
    const store = ensureStoreLoaded();
    const idx = store.bookmarks.findIndex((b) => b.kind === 'task' && b.serverId === serverId && b.taskId === taskId);
    if (idx !== -1) {
      store.bookmarks.splice(idx, 1);
      showToast('Убрано из закладок', 'info');
    } else {
      const hit = findTask(serverId, taskId);
      if (!hit) return;
      store.bookmarks.unshift({
        id: `bm-${Date.now()}`,
        kind: 'task',
        serverId,
        taskId,
        title: hit.task.title,
        code: hit.task.code,
        createdAt: Date.now()
      });
      if (!store.watchedTasks.includes(taskKey(serverId, taskId))) {
        store.watchedTasks.push(taskKey(serverId, taskId));
      }
      showToast(`${hit.task.code} в закладках`, 'success');
    }
    saveStore();
    refresh();
  }

  function toggleMuteTask(serverId, taskId) {
    const store = ensureStoreLoaded();
    const k = taskKey(serverId, taskId);
    const idx = store.mutedTasks.indexOf(k);
    if (idx !== -1) {
      store.mutedTasks.splice(idx, 1);
      showToast('Уведомления по задаче включены', 'success');
    } else {
      store.mutedTasks.push(k);
      showToast('Задача заглушена', 'warning');
    }
    saveStore();
    refresh();
  }

  function changeTaskStatus(serverId, taskId, nextStatus) {
    const hit = findTask(serverId, taskId);
    if (!hit) return;
    const { server, task } = hit;
    if (task.status === nextStatus) return;

    const prevMeta = getStatusMeta(server, task.status);
    const nextMeta = getStatusMeta(server, nextStatus);
    task.status = nextStatus;
    task._updatedAt = Date.now();
    task._fresh = true;
    if (nextMeta.category === 'closed' && task.aiProposal) {
      task.aiProposal.awaitingHumanApproval = false;
    }

    const me = getMe();
    task.comments = Array.isArray(task.comments) ? task.comments : [];
    task.comments.push({
      authorId: me.id,
      time: 'Только что',
      text: `Статус изменён: «${prevMeta.title}» → «${nextMeta.title}».`
    });

    const app = getApp();
    if (app && typeof app.saveWorkspaceSnapshot === 'function') {
      try { app.saveWorkspaceSnapshot(); } catch (_) {}
    }
    if (app && typeof app.renderAll === 'function') {
      try { app.renderAll(); } catch (_) {}
    }

    showToast(`${task.code}: «${nextMeta.title}»`, 'success');
    refresh();
  }

  function toggleSubtaskDone(serverId, taskId, subtaskId, done) {
    const hit = findTask(serverId, taskId);
    if (!hit) return;
    const sub = (hit.task.subtasks || []).find((s) => s.id === subtaskId);
    if (!sub) return;
    sub.done = Boolean(done);
    hit.task._updatedAt = Date.now();
    const app = getApp();
    if (app && typeof app.saveWorkspaceSnapshot === 'function') {
      try { app.saveWorkspaceSnapshot(); } catch (_) {}
    }
    if (app && typeof app.renderAll === 'function') {
      try { app.renderAll(); } catch (_) {}
    }
    refresh();
  }

  function postQuickReplyToTask(serverId, taskId, text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) return false;
    const hit = findTask(serverId, taskId);
    if (!hit) return false;
    const { task } = hit;
    const me = getMe();

    task.comments = Array.isArray(task.comments) ? task.comments : [];
    task.comments.push({ authorId: me.id, time: 'Только что', text: trimmed });
    task._updatedAt = Date.now();

    const store = ensureStoreLoaded();
    const k = taskKey(serverId, taskId);
    if (!store.watchedTasks.includes(k)) store.watchedTasks.push(k);

    const matchingUnread = collectAllEvents()
      .filter((e) => e.serverId === serverId && e.taskId === taskId && !isEventRead(e.id))
      .map((e) => e.id);
    markEventsRead(matchingUnread);

    const app = getApp();
    if (app && typeof app.saveWorkspaceSnapshot === 'function') {
      try { app.saveWorkspaceSnapshot(); } catch (_) {}
    }
    if (app && typeof app.renderAll === 'function') {
      try { app.renderAll(); } catch (_) {}
    }

    showToast(`Ответ отправлен в ${task.code}`, 'success');
    ui.openReplyKey = null;
    refresh();
    return true;
  }

  function postQuickReplyToChannel(serverId, chatSpaceId, channelId, text, eventId) {
    const trimmed = String(text || '').trim();
    if (!trimmed) return false;
    const srv = findServer(serverId);
    if (!srv) return false;

    let targetCh = null;
    for (const cs of srv.chatSpaces || []) {
      if (chatSpaceId && cs.id !== chatSpaceId) continue;
      const found = (cs.channels || []).find((c) => c.id === channelId);
      if (found) { targetCh = found; break; }
    }
    if (!targetCh) {
      for (const cs of srv.chatSpaces || []) {
        const found = (cs.channels || []).find((c) => c.id === channelId);
        if (found) { targetCh = found; break; }
      }
    }
    if (!targetCh) return false;

    const me = getMe();
    targetCh.messages = Array.isArray(targetCh.messages) ? targetCh.messages : [];
    targetCh.messages.push({
      id: `msg-inb-${Date.now()}`,
      authorId: me.id,
      isoTimestamp: new Date().toISOString(),
      time: 'Только что',
      text: trimmed,
      isAI: false
    });

    if (eventId) markEventsRead([eventId]);
    const app = getApp();
    if (app && typeof app.saveWorkspaceSnapshot === 'function') {
      try { app.saveWorkspaceSnapshot(); } catch (_) {}
    }
    if (app && typeof app.renderAll === 'function') {
      try { app.renderAll(); } catch (_) {}
    }

    showToast(`Ответ отправлен в #${targetCh.name}`, 'success');
    ui.openReplyKey = null;
    refresh();
    return true;
  }

  function jumpToTask(serverId, taskId, eventIdsToMark) {
    const store = ensureStoreLoaded();
    if (store.settings.autoMarkReadOnOpen && Array.isArray(eventIdsToMark) && eventIdsToMark.length) {
      markEventsRead(eventIdsToMark);
    }
    closePopover();
    const app = getApp();
    if (app && typeof app.navigateToTask === 'function') {
      app.navigateToTask(serverId, taskId);
    }
  }

  function jumpToChannel(serverId, chatSpaceId, channelId, eventId) {
    const store = ensureStoreLoaded();
    if (store.settings.autoMarkReadOnOpen && eventId) {
      markEventsRead([eventId]);
    }
    closePopover();
    const app = getApp();
    if (app && typeof app.navigateToChannel === 'function') {
      app.navigateToChannel(serverId, chatSpaceId, channelId);
    } else if (app && typeof app.openSpecialView === 'function') {
      app.openSpecialView('discord-hub');
    }
  }

  function jumpToGitHub(evt) {
    const store = ensureStoreLoaded();
    if (store.settings.autoMarkReadOnOpen && evt && evt.id) {
      markEventsRead([evt.id]);
    }
    closePopover();
    const ctx = getCtx();
    const app = getApp();
    if (ctx && typeof ctx.openSpecialView === 'function') {
      ctx.openSpecialView('github-hub');
    } else if (app && typeof app.openSpecialView === 'function') {
      app.openSpecialView('github-hub');
    } else {
      const btn = document.querySelector('[data-open-special="github-hub"]');
      if (btn) btn.click();
    }
    if (evt && window.LaconioGitHub) {
      try {
        if (evt.repoId && typeof window.LaconioGitHub.openRepo === 'function') {
          window.LaconioGitHub.openRepo(evt.repoId, evt.tabId || 'monitor');
        } else if (evt.tabId && typeof window.LaconioGitHub.openTab === 'function') {
          window.LaconioGitHub.openTab(evt.tabId);
        }
      } catch (_) {}
    }
  }

  function jumpToServerOps(evt) {
    const store = ensureStoreLoaded();
    if (store.settings.autoMarkReadOnOpen && evt && evt.id) {
      markEventsRead([evt.id]);
    }
    closePopover();
    const app = getApp();
    if (evt && evt.serverId && app && typeof app.switchServer === 'function') {
      try { app.switchServer(evt.serverId); } catch (_) {}
    }
    const ctx = getCtx();
    if (ctx && typeof ctx.openSpecialView === 'function') {
      ctx.openSpecialView('server-analytics');
    } else if (app && typeof app.openSpecialView === 'function') {
      app.openSpecialView('server-analytics');
    }
  }

  function jumpToEventTarget(evt) {
    if (!evt) return;
    if (isGitHubEvent(evt)) jumpToGitHub(evt);
    else if (isServerOpsEvent(evt)) jumpToServerOps(evt);
    else if (evt.taskId) jumpToTask(evt.serverId, evt.taskId, [evt.id]);
    else if (evt.channelId) jumpToChannel(evt.serverId, evt.chatSpaceId, evt.channelId, evt.id);
  }

  function expandToFullView() {
    closePopover();
    const app = getApp();
    if (app && typeof app.openSpecialView === 'function') {
      app.openSpecialView('inbox-hub');
    }
  }

  function addPersonalNote(title, body, serverId, tKey) {
    const t = String(title || '').trim();
    const b = String(body || '').trim();
    if (!t && !b) {
      showToast('Введите заголовок или текст заметки', 'warning');
      return;
    }
    const store = ensureStoreLoaded();
    store.notes.unshift({
      id: `note-${Date.now()}`,
      title: t || b.slice(0, 48),
      body: b,
      serverId: serverId || '',
      taskKey: tKey || '',
      done: false,
      createdAt: Date.now()
    });
    ui.noteDraftTitle = '';
    ui.noteDraftBody = '';
    ui.noteDraftTaskKey = '';
    ui.noteComposerOpen = false;
    saveStore();
    showToast('Заметка сохранена', 'success');
    refresh();
  }

  function toggleNoteDone(noteId) {
    const store = ensureStoreLoaded();
    const n = store.notes.find((x) => x.id === noteId);
    if (!n) return;
    n.done = !n.done;
    saveStore();
    refresh();
  }

  function deleteNote(noteId) {
    const store = ensureStoreLoaded();
    store.notes = store.notes.filter((x) => x.id !== noteId);
    saveStore();
    refresh();
  }

  function triggerTestNotification() {
    const srv = getServers()[0];
    if (!srv) return;
    const task = (srv.devTasks || [])[0] || null;
    const me = getMe();
    recordEvent({
      type: 'task_comment',
      serverId: srv.id,
      taskId: task ? task.id : null,
      actorId: 'u-ivan',
      targetUserId: me.id,
      mentionKind: 'direct',
      isTest: true,
      text: `@${me.username || 'username1'} тестовое уведомление — умный фильтр работает!`
    });
  }

  // =========================================================================
  // Minimalist Rendering Components
  // =========================================================================

  function renderAvatarBadgeHtml(kind) {
    const map = {
      direct: { cls: 'is-direct', html: '@' },
      role: { cls: 'is-role', html: '@' },
      everyone: { cls: 'is-everyone', html: '!' },
      ai: { cls: 'is-ai', html: '✦' },
      status: { cls: 'is-status', html: '✓' },
      assigned: { cls: 'is-assigned', html: '•' },
      comment: { cls: 'is-comment', html: '⋯' },
      github: { cls: 'is-status', html: svg('github', 9) },
      server_ops: { cls: 'is-everyone', html: svg('server', 9) }
    };
    const m = map[kind] || map.comment;
    return `<span class="lci-avatar-badge ${m.cls}" aria-hidden="true">${m.html}</span>`;
  }

  function renderStatusPillHtml(srv, task) {
    const opts = getStatusOptions(srv);
    const meta = getStatusMeta(srv, task.status);
    const bg = hexToRgba(meta.color, 0.16);
    return `
      <span class="lci-status-pill" style="background:${bg};color:${esc(meta.color)}" data-lci-stop="1" title="Изменить статус">
        <span class="lci-status-dot" style="background:${esc(meta.color)}"></span>
        <span class="lci-status-label">${esc(meta.title)}</span>
        <span class="lci-status-chev">${svg('chevron-down', 10)}</span>
        <select class="lci-status-select" data-lci-status-server="${esc(srv.id)}" data-lci-status-task="${esc(task.id)}" aria-label="Статус задачи">
          ${opts.map((st) => `<option value="${esc(st.id)}" ${task.status === st.id ? 'selected' : ''}>${esc(st.title)}</option>`).join('')}
        </select>
      </span>
    `;
  }

  function renderHeaderHtml(isFull) {
    const store = ensureStoreLoaded();
    const dnd = Boolean(store.settings.dnd);

    return `
      <div class="lci-header">
        <div class="lci-header-left">
          <span class="lci-title-icon">${svg('inbox', 15)}</span>
          <span class="lci-title">Входящие</span>
          ${dnd ? `<span class="lci-dnd-pill">${svg('moon', 10)} Без звука</span>` : ''}
        </div>
        <div class="lci-header-actions">
          <button type="button" class="lci-icon-btn ${dnd ? 'is-dnd-active' : ''}" data-lci-action="toggle-dnd" title="Не беспокоить">
            ${svg(dnd ? 'bell-off' : 'moon', 14)}
          </button>
          <button type="button" class="lci-icon-btn" data-lci-action="mark-all-read" title="Прочитать всё">
            ${svg('check-all', 15)}
          </button>
          ${!isFull ? `<button type="button" class="lci-icon-btn" data-lci-action="expand-full" title="Открыть на весь экран">${svg('expand', 13)}</button>` : ''}
          <button type="button" class="lci-icon-btn ${ui.settingsOpen ? 'is-active' : ''}" data-lci-action="toggle-settings" title="Настройки уведомлений">
            ${svg('settings', 14)}
          </button>
          ${!isFull ? `<button type="button" class="lci-icon-btn" data-lci-action="close" title="Закрыть (Esc)">${svg('close', 14)}</button>` : ''}
        </div>
      </div>
    `;
  }

  function renderTabsHtml() {
    const store = ensureStoreLoaded();
    const taskCount = collectTouchedTasks().filter((t) => !t.isDone).length;
    const unreadCount = getUnreadEvents().length;
    const mentionCount = collectAllEvents().filter((e) => e.mentionKind && !isEventRead(e.id) && isEventAllowedBySettings(e)).length;
    const notesCount = store.bookmarks.length + store.notes.length;

    const tabs = [
      { id: 'tasks', label: 'Задачи', count: taskCount, alert: false },
      { id: 'unread', label: 'Новые', count: unreadCount, alert: unreadCount > 0 },
      { id: 'mentions', label: 'Упоминания', count: mentionCount, alert: mentionCount > 0 },
      { id: 'notes', label: 'Заметки', count: notesCount, alert: false }
    ];

    return `
      <div class="lci-tabs" role="tablist">
        ${tabs
          .map(
            (t) => `
          <button type="button" role="tab" aria-selected="${ui.activeTab === t.id}" class="lci-tab ${ui.activeTab === t.id ? 'is-active' : ''}" data-lci-tab="${t.id}">
            <span>${t.label}</span>
            ${t.count > 0 ? `<span class="lci-tab-count ${t.alert ? 'is-alert' : ''}">${t.count}</span>` : ''}
          </button>
        `
          )
          .join('')}
      </div>
    `;
  }

  function renderFilterStripHtml() {
    const servers = getServers();
    const sortLabels = [
      { id: 'newest', label: 'Новые' },
      { id: 'unread', label: 'Непрочит.' },
      { id: 'priority', label: 'Приоритет' },
      { id: 'server', label: 'Сервер' },
      { id: 'status', label: 'Статус' }
    ];

    return `
      <div class="lci-filter-strip">
        <div class="lci-filter-main">
          <div class="lci-srv-pills">
            <button type="button" class="lci-pill ${ui.serverFilter === 'all' ? 'is-active' : ''}" data-lci-srv-pill="all">Все</button>
            ${servers
              .map(
                (s) => `
                <button type="button" class="lci-pill ${ui.serverFilter === s.id ? 'is-active' : ''}" data-lci-srv-pill="${esc(s.id)}">
                  <span class="lci-pill-dot" style="background:${esc(s.color || '#5f55ee')}"></span>
                  <span>${esc(shortServerLabel(s))}</span>
                </button>
              `
              )
              .join('')}
          </div>
          <div class="lci-strip-tools">
            <button type="button" class="lci-tool-btn ${ui.searchOpen || ui.searchQuery ? 'is-active' : ''}" data-lci-action="toggle-search" title="Поиск">
              ${svg('search', 13)}
            </button>
            <button type="button" class="lci-tool-btn ${ui.sortOpen || ui.sortBy !== 'newest' || ui.hideDone ? 'is-active' : ''}" data-lci-action="toggle-sort" title="Сортировка и фильтры">
              ${svg('sliders', 13)}
            </button>
          </div>
        </div>

        ${
          ui.searchOpen || ui.searchQuery
            ? `<div class="lci-expand-bar">
                <div class="lci-search-wrap">
                  ${svg('search', 12)}
                  <input type="search" class="lci-search-input" data-lci-search placeholder="Поиск по задачам, #каналам, тексту..." value="${esc(ui.searchQuery)}" />
                </div>
              </div>`
            : ''
        }

        ${
          ui.sortOpen
            ? `<div class="lci-expand-bar">
                ${sortLabels
                  .map(
                    (sl) =>
                      `<button type="button" class="lci-sort-chip ${ui.sortBy === sl.id ? 'is-active' : ''}" data-lci-sort-chip="${sl.id}">${sl.label}</button>`
                  )
                  .join('')}
                ${
                  ui.activeTab === 'tasks'
                    ? `<label class="lci-check-pill ${ui.hideDone ? 'is-active' : ''}">
                        <input type="checkbox" data-lci-hide-done ${ui.hideDone ? 'checked' : ''} />
                        <span>Без готовых</span>
                      </label>`
                    : ''
                }
              </div>`
            : ''
        }

        ${
          ui.activeTab === 'mentions'
            ? `<div class="lci-subchips">
                ${[
                  { id: 'all', label: 'Все' },
                  { id: 'direct', label: 'Личные @я' },
                  { id: 'role', label: '@роли' },
                  { id: 'everyone', label: '@everyone / @here' }
                ]
                  .map(
                    (c) =>
                      `<button type="button" class="lci-chip ${ui.mentionFilter === c.id ? 'is-active' : ''}" data-lci-mention-filter="${c.id}">${c.label}</button>`
                  )
                  .join('')}
              </div>`
            : ''
        }
      </div>
    `;
  }

  function renderQuickReplyBoxHtml(itemKey, srv, task, evt) {
    const comments = task && Array.isArray(task.comments) ? task.comments.slice(-2) : [];
    const placeholder = task
      ? `Ответить в ${task.code}...`
      : `Ответить в #${(evt && evt.channelName) || 'чат'}...`;
    return `
      <div class="lci-quick-reply" data-lci-qr-box="${esc(itemKey)}">
        ${
          comments.length
            ? `<div class="lci-qr-history">
                ${comments
                  .map((c) => {
                    const u = findUser(c.authorId);
                    return `<div class="lci-qr-msg"><strong>${esc(u.name)}:</strong> ${highlightMentionsHtml(c.text)} <span class="lci-qr-time">${esc(c.time || '')}</span></div>`;
                  })
                  .join('')}
              </div>`
            : ''
        }
        <form class="lci-qr-form" data-lci-reply-form="${esc(itemKey)}" data-lci-reply-server="${esc(srv.id)}" data-lci-reply-task="${esc(task ? task.id : '')}" data-lci-reply-cs="${esc(evt && evt.chatSpaceId ? evt.chatSpaceId : '')}" data-lci-reply-channel="${esc(evt && evt.channelId ? evt.channelId : '')}" data-lci-reply-evt="${esc(evt ? evt.id : '')}">
          <textarea class="lci-textarea" rows="1" placeholder="${esc(placeholder)}"></textarea>
          <button type="submit" class="lci-send-btn" title="Отправить (Enter)">${svg('send', 14)}</button>
        </form>
      </div>
    `;
  }

  function renderTaskRowHtml(item, isFull) {
    const { server, task } = item;
    const hasUnread = item.unreadCount > 0;
    const isSelected = isFull && ui.selectedFullKey === item.key;
    const replyOpen = !isFull && ui.openReplyKey === item.key;
    const actor = findUser(item.snippetAuthorId || task.assigneeId || 'u-ivan');
    const badgeKind =
      item.mentionKind ||
      (task.status === 'ai_review' ? 'ai' : item.reasons.some((r) => r.kind === 'assigned') ? 'assigned' : 'comment');
    const primaryTag = item.mentionKind
      ? { cls: `is-${item.mentionKind}`, label: item.mentionKind === 'direct' ? '@я' : item.mentionKind === 'everyone' ? '@everyone' : '@роль' }
      : task.status === 'ai_review'
        ? { cls: 'is-ai', label: 'ИИ-ревью' }
        : null;

    return `
      <article class="lci-row ${hasUnread ? 'is-unread' : ''} ${item.muted ? 'is-muted' : ''} ${isSelected ? 'is-selected' : ''} ${replyOpen ? 'is-reply-open' : ''}" data-lci-select-key="${esc(item.key)}">
        <div class="lci-unread-gutter">${hasUnread ? '<span class="lci-unread-dot" aria-label="Непрочитано"></span>' : ''}</div>
        <div class="lci-avatar-wrap">
          ${renderAvatarHtml(actor, 32)}
          ${renderAvatarBadgeHtml(badgeKind)}
        </div>
        <div class="lci-row-body">
          <div class="lci-row-head">
            <button type="button" class="lci-row-title ${item.isDone ? 'is-done' : ''}" data-lci-jump-task="${esc(task.id)}" data-lci-jump-server="${esc(server.id)}" data-lci-mark-ids="${esc(item.unreadEventIds.join(','))}">
              ${esc(task.title)}
            </button>
            <span class="lci-row-time">${esc(formatShortTime(item.timestamp))}</span>
          </div>

          ${
            item.snippet
              ? `<div class="lci-row-snippet">
                  ${item.snippetAuthorId ? `<span class="lci-snippet-author">${esc(actor.name)}:</span> ` : ''}${highlightMentionsHtml(item.snippet.slice(0, 170))}${item.snippet.length > 170 ? '…' : ''}
                </div>`
              : ''
          }

          <div class="lci-row-meta">
            <span class="lci-srv-inline">
              <span class="lci-srv-dot" style="background:${esc(server.color || '#5f55ee')}"></span>
              ${esc(shortServerLabel(server))}
            </span>
            <span class="lci-meta-sep">·</span>
            <span class="lci-code-text">${esc(task.code)}</span>
            ${renderStatusPillHtml(server, task)}
            ${primaryTag ? `<span class="lci-tag-micro ${primaryTag.cls}">${esc(primaryTag.label)}</span>` : ''}
          </div>

          ${replyOpen ? renderQuickReplyBoxHtml(item.key, server, task, null) : ''}
        </div>

        <div class="lci-hover-bar">
          <button type="button" class="lci-hb-btn" data-lci-toggle-reply="${esc(item.key)}" title="Быстрый ответ">${svg('message', 13)}</button>
          ${hasUnread ? `<button type="button" class="lci-hb-btn" data-lci-mark-read="${esc(item.unreadEventIds.join(','))}" title="Прочитано">${svg('check', 13)}</button>` : ''}
          <button type="button" class="lci-hb-btn ${item.bookmarked ? 'is-bookmarked' : ''}" data-lci-bookmark-server="${esc(server.id)}" data-lci-bookmark-task="${esc(task.id)}" title="${item.bookmarked ? 'Убрать закладку' : 'В закладки'}">${svg(item.bookmarked ? 'bookmark-fill' : 'bookmark', 13)}</button>
          <button type="button" class="lci-hb-btn ${item.muted ? 'is-muted-on' : ''}" data-lci-mute-server="${esc(server.id)}" data-lci-mute-task="${esc(task.id)}" title="${item.muted ? 'Включить уведомления' : 'Заглушить задачу'}">${svg(item.muted ? 'bell-off' : 'bell', 13)}</button>
          <button type="button" class="lci-hb-btn is-primary" data-lci-jump-task="${esc(task.id)}" data-lci-jump-server="${esc(server.id)}" data-lci-mark-ids="${esc(item.unreadEventIds.join(','))}" title="Открыть задачу">${svg('arrow-up-right', 14)}</button>
        </div>
      </article>
    `;
  }

  function renderEventRowHtml(evt, isFull) {
    const isGh = isGitHubEvent(evt);
    const isSrvOps = isServerOpsEvent(evt);
    const srv = findServer(evt.serverId) || (isGh || isSrvOps ? getServers()[0] : null);
    if (!srv) return '';
    const hit = evt.taskId ? findTask(evt.serverId, evt.taskId) : null;
    const task = hit ? hit.task : null;
    const actor = isGh
      ? { id: 'github', name: evt.actorName || 'GitHub', initials: 'GH', avatarColor: '#24292f' }
      : isSrvOps
        ? { id: 'server_ops', name: evt.actorName || 'Сервер', initials: 'SR', avatarColor: '#2563eb' }
        : findUser(evt.actorId);
    const isUnread = !isEventRead(evt.id);
    const evtKey = `evt::${evt.id}`;
    const isSelected = isFull && ui.selectedFullKey === evtKey;
    const replyOpen = !isFull && !isGh && !isSrvOps && ui.openReplyKey === evtKey;

    const badgeKind = isGh
      ? 'github'
      : isSrvOps
        ? 'server_ops'
        : evt.mentionKind ||
          (evt.type === 'ai_review' ? 'ai' : evt.type === 'status_change' ? 'status' : evt.type === 'task_assigned' ? 'assigned' : 'comment');

    const title = isGh
      ? evt.title || (evt.repoFullName ? `GitHub · ${evt.repoFullName}` : 'GitHub Hub')
      : isSrvOps
        ? evt.title || `Статус сервера · ${shortServerLabel(srv)}`
        : task
          ? task.title
          : `#${evt.channelName || 'общий'}`;
    const jumpAttrs = isGh
      ? `data-lci-jump-github="${esc(evt.id)}"`
      : isSrvOps
        ? `data-lci-jump-server-ops="${esc(evt.id)}"`
        : task
          ? `data-lci-jump-task="${esc(task.id)}" data-lci-jump-server="${esc(srv.id)}" data-lci-mark-ids="${esc(evt.id)}"`
          : `data-lci-jump-channel="${esc(evt.channelId || '')}" data-lci-jump-cs="${esc(evt.chatSpaceId || '')}" data-lci-jump-server="${esc(srv.id)}" data-lci-mark-ids="${esc(evt.id)}"`;

    const tag = isGh
      ? {
          cls: evt.severity === 'error' ? 'is-everyone' : 'is-status',
          label: 'GitHub',
          isGh: true
        }
      : isSrvOps
        ? {
            cls: evt.severity === 'error' ? 'is-everyone' : evt.severity === 'warn' ? 'is-ai' : 'is-status',
            label: 'Сервер'
          }
        : evt.mentionKind
          ? {
              cls: `is-${evt.mentionKind}`,
              label: evt.mentionKind === 'direct' ? '@я' : evt.mentionKind === 'everyone' ? '@everyone' : evt.mentionLabel || '@роль'
            }
          : evt.type === 'status_change'
            ? { cls: 'is-status', label: 'Статус' }
            : evt.type === 'ai_review'
              ? { cls: 'is-ai', label: 'ИИ-ревью' }
              : null;

    const avatarHtml = isGh
      ? `<span class="lci-avatar-fallback" style="width:32px;height:32px;background:var(--bg-subtle);color:var(--text-primary);border:1px solid var(--border-subtle);display:inline-flex;align-items:center;justify-content:center">${svg('github', 15)}</span>`
      : isSrvOps
        ? `<span class="lci-avatar-fallback" style="width:32px;height:32px;background:var(--cu-blue-soft);color:var(--cu-blue);border:1px solid rgba(37,99,235,0.22);display:inline-flex;align-items:center;justify-content:center">${svg('server', 15)}</span>`
        : renderAvatarHtml(actor, 32);

    return `
      <article class="lci-row ${isUnread ? 'is-unread' : ''} ${isSelected ? 'is-selected' : ''} ${replyOpen ? 'is-reply-open' : ''}" data-lci-select-key="${esc(evtKey)}">
        <div class="lci-unread-gutter">${isUnread ? '<span class="lci-unread-dot"></span>' : ''}</div>
        <div class="lci-avatar-wrap">
          ${avatarHtml}
          ${renderAvatarBadgeHtml(badgeKind)}
        </div>
        <div class="lci-row-body">
          <div class="lci-row-head">
            <button type="button" class="lci-row-title" ${jumpAttrs}>${esc(title)}</button>
            <span class="lci-row-time">${esc(formatShortTime(evt.timestamp))}</span>
          </div>

          <div class="lci-row-snippet">
            <span class="lci-snippet-author">${esc(actor.name)}:</span> ${highlightMentionsHtml(evt.text || '')}
          </div>

          <div class="lci-row-meta">
            <span class="lci-srv-inline">
              <span class="lci-srv-dot" style="background:${esc(srv.color || '#5f55ee')}"></span>
              ${esc(shortServerLabel(srv))}
            </span>
            <span class="lci-meta-sep">·</span>
            <span class="lci-code-text">${isGh ? esc(evt.repoFullName || 'GitHub') : isSrvOps ? 'Отчёт' : task ? esc(task.code) : `#${esc(evt.channelName || 'chat')}`}</span>
            ${task ? renderStatusPillHtml(srv, task) : ''}
            ${tag ? `<span class="lci-tag-micro ${tag.cls}" style="${tag.isGh ? 'display:inline-flex;align-items:center;gap:3px' : ''}">${tag.isGh ? svg('github', 10) : ''}${esc(tag.label)}</span>` : ''}
          </div>

          ${replyOpen ? renderQuickReplyBoxHtml(evtKey, srv, task, evt) : ''}
        </div>

        <div class="lci-hover-bar">
          ${!isGh && !isSrvOps ? `<button type="button" class="lci-hb-btn" data-lci-toggle-reply="${esc(evtKey)}" title="Ответить">${svg('message', 13)}</button>` : ''}
          ${
            isUnread
              ? `<button type="button" class="lci-hb-btn" data-lci-mark-read="${esc(evt.id)}" title="Прочитано">${svg('check', 13)}</button>`
              : `<button type="button" class="lci-hb-btn" data-lci-mark-unread="${esc(evt.id)}" title="Пометить новым">${svg('bell', 13)}</button>`
          }
          ${
            task
              ? `<button type="button" class="lci-hb-btn ${isBookmarked(srv.id, task.id) ? 'is-bookmarked' : ''}" data-lci-bookmark-server="${esc(srv.id)}" data-lci-bookmark-task="${esc(task.id)}" title="Закладка">${svg(isBookmarked(srv.id, task.id) ? 'bookmark-fill' : 'bookmark', 13)}</button>`
              : ''
          }
          <button type="button" class="lci-hb-btn is-primary" ${jumpAttrs} title="${isGh ? 'Открыть GitHub Hub' : 'Перейти'}">${svg('arrow-up-right', 14)}</button>
        </div>
      </article>
    `;
  }

  function renderGroupedRows(items, renderFn, isFull) {
    const useDateGroups = ui.sortBy === 'newest' || ui.sortBy === 'unread';
    if (!useDateGroups) {
      return items.map((it) => renderFn(it, isFull)).join('');
    }
    let lastGroup = '';
    const html = [];
    for (const it of items) {
      const grp = getDateGroupLabel(it.timestamp);
      if (grp !== lastGroup) {
        lastGroup = grp;
        html.push(`<div class="lci-date-group">${grp}</div>`);
      }
      html.push(renderFn(it, isFull));
    }
    return html.join('');
  }

  function renderNotesTabHtml() {
    const store = ensureStoreLoaded();
    const servers = getServers();
    const q = ui.searchQuery.trim().toLowerCase();

    const bookmarks = store.bookmarks.filter((bm) => {
      if (ui.serverFilter !== 'all' && bm.serverId !== ui.serverFilter) return false;
      if (!q) return true;
      return `${bm.code || ''} ${bm.title || ''}`.toLowerCase().includes(q);
    });

    const notes = store.notes.filter((n) => {
      if (ui.serverFilter !== 'all' && n.serverId && n.serverId !== ui.serverFilter) return false;
      if (!q) return true;
      return `${n.title || ''} ${n.body || ''}`.toLowerCase().includes(q);
    });

    const allTasks = [];
    for (const s of servers) {
      for (const t of s.devTasks || []) {
        allTasks.push({ key: taskKey(s.id, t.id), label: `[${shortServerLabel(s)}] ${t.code} — ${t.title}` });
      }
    }

    return `
      <div class="lci-section-head">
        <span>Личные заметки · ${notes.length}</span>
        <button type="button" class="lci-act-btn is-primary" style="height:24px;padding:0 9px;font-size:11px;text-transform:none;letter-spacing:0" data-lci-action="toggle-note-composer">
          ${svg(ui.noteComposerOpen ? 'close' : 'plus', 11)}
          <span>${ui.noteComposerOpen ? 'Отмена' : 'Новая'}</span>
        </button>
      </div>

      ${
        ui.noteComposerOpen
          ? `<form class="lci-note-composer" data-lci-note-form>
              <input type="text" class="lci-input" id="lci-note-title" placeholder="Заголовок заметки..." value="${esc(ui.noteDraftTitle)}" />
              <textarea class="lci-textarea" id="lci-note-body" rows="2" placeholder="Что важно не забыть? Можно указать @упоминание...">${esc(ui.noteDraftBody)}</textarea>
              <div class="lci-note-row-inputs">
                <select class="lci-select" id="lci-note-server" style="flex:1 1 120px">
                  <option value="">Без сервера</option>
                  ${servers.map((s) => `<option value="${esc(s.id)}" ${ui.noteDraftServerId === s.id ? 'selected' : ''}>${esc(shortServerLabel(s))}</option>`).join('')}
                </select>
                <select class="lci-select" id="lci-note-task" style="flex:1 1 160px">
                  <option value="">Без задачи</option>
                  ${allTasks.map((t) => `<option value="${esc(t.key)}" ${ui.noteDraftTaskKey === t.key ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}
                </select>
                <button type="submit" class="lci-act-btn is-primary" style="height:30px">Сохранить</button>
              </div>
            </form>`
          : ''
      }

      ${
        notes.length
          ? notes
              .map((n) => {
                const srv = n.serverId ? findServer(n.serverId) : null;
                const parts = n.taskKey ? n.taskKey.split('::') : null;
                const linkedHit = parts && parts.length === 2 ? findTask(parts[0], parts[1]) : null;
                return `
                  <article class="lci-note-item ${n.done ? 'is-done' : ''}">
                    <button type="button" class="lci-round-check ${n.done ? 'is-checked' : ''}" data-lci-note-toggle="${esc(n.id)}" aria-label="Отметить выполненной">
                      ${n.done ? svg('check', 10) : ''}
                    </button>
                    <div class="lci-note-content">
                      <div class="lci-row-head">
                        <div class="lci-note-title">${esc(n.title)}</div>
                        <span class="lci-row-time">${esc(formatShortTime(n.createdAt))}</span>
                      </div>
                      ${n.body ? `<div class="lci-note-body">${highlightMentionsHtml(n.body)}</div>` : ''}
                      <div class="lci-row-meta">
                        ${srv ? `<span class="lci-srv-inline"><span class="lci-srv-dot" style="background:${esc(srv.color || '#5f55ee')}"></span>${esc(shortServerLabel(srv))}</span>` : ''}
                        ${
                          linkedHit
                            ? `${srv ? '<span class="lci-meta-sep">·</span>' : ''}<button type="button" class="lci-footer-link" style="padding:0;font-size:11px" data-lci-jump-task="${esc(linkedHit.task.id)}" data-lci-jump-server="${esc(linkedHit.server.id)}">${esc(linkedHit.task.code)} ↗</button>`
                            : ''
                        }
                      </div>
                    </div>
                    <button type="button" class="lci-hb-btn lci-note-del" data-lci-note-del="${esc(n.id)}" title="Удалить">${svg('trash', 13)}</button>
                  </article>
                `;
              })
              .join('')
          : `<div class="lci-empty" style="padding:22px"><div class="lci-empty-desc">Пока нет личных заметок</div></div>`
      }

      <div class="lci-section-head" style="margin-top:6px">
        <span>Закладки задач · ${bookmarks.length}</span>
      </div>

      ${
        bookmarks.length
          ? bookmarks
              .map((bm) => {
                const hit = findTask(bm.serverId, bm.taskId);
                const srv = hit ? hit.server : findServer(bm.serverId);
                const task = hit ? hit.task : null;
                const actor = task && task.assigneeId ? findUser(task.assigneeId) : null;
                return `
                  <article class="lci-row">
                    <div class="lci-unread-gutter"></div>
                    <div class="lci-avatar-wrap">
                      ${renderAvatarHtml(actor || { name: bm.code || 'T', avatarColor: '#eab308' }, 32)}
                    </div>
                    <div class="lci-row-body">
                      <div class="lci-row-head">
                        <button type="button" class="lci-row-title" data-lci-jump-task="${esc(bm.taskId)}" data-lci-jump-server="${esc(bm.serverId)}">${esc(task ? task.title : bm.title)}</button>
                        <span class="lci-row-time">${esc(formatShortTime(bm.createdAt))}</span>
                      </div>
                      <div class="lci-row-meta">
                        ${srv ? `<span class="lci-srv-inline"><span class="lci-srv-dot" style="background:${esc(srv.color || '#5f55ee')}"></span>${esc(shortServerLabel(srv))}</span><span class="lci-meta-sep">·</span>` : ''}
                        <span class="lci-code-text">${esc(task ? task.code : bm.code || 'TASK')}</span>
                        ${srv && task ? renderStatusPillHtml(srv, task) : ''}
                      </div>
                    </div>
                    <div class="lci-hover-bar">
                      <button type="button" class="lci-hb-btn is-bookmarked" data-lci-bookmark-server="${esc(bm.serverId)}" data-lci-bookmark-task="${esc(bm.taskId)}" title="Убрать">${svg('bookmark-fill', 13)}</button>
                      <button type="button" class="lci-hb-btn is-primary" data-lci-jump-task="${esc(bm.taskId)}" data-lci-jump-server="${esc(bm.serverId)}" title="Открыть">${svg('arrow-up-right', 14)}</button>
                    </div>
                  </article>
                `;
              })
              .join('')
          : `<div class="lci-empty" style="padding:22px"><div class="lci-empty-desc">Сохраняйте важные задачи иконкой закладки</div></div>`
      }
    `;
  }

  function renderSwitchRow(settingKey, label, desc, checked) {
    return `
      <label class="lci-toggle-row">
        <div class="lci-toggle-info">
          <span class="lci-toggle-label">${esc(label)}</span>
          ${desc ? `<span class="lci-toggle-desc">${esc(desc)}</span>` : ''}
        </div>
        <span class="lci-switch">
          <input type="checkbox" data-lci-setting="${esc(settingKey)}" ${checked ? 'checked' : ''} />
          <span class="lci-switch-track"></span>
        </span>
      </label>
    `;
  }

  function renderSettingsHtml() {
    const s = ensureStoreLoaded().settings;
    const servers = getServers();

    const levels = [
      { id: 'all', label: 'Все события' },
      { id: 'mentions_and_tasks', label: 'Упоминания и задачи' },
      { id: 'direct_only', label: 'Только личные @я' },
      { id: 'none', label: 'Выключено' }
    ];

    return `
      <div class="lci-settings">
        <div class="lci-settings-back">
          <button type="button" class="lci-act-btn is-ghost" data-lci-action="toggle-settings">
            ${svg('arrow-left', 13)} <span>Назад</span>
          </button>
          <span style="font-size:12.5px;font-weight:650;color:var(--text-primary)">Уведомления</span>
          <span style="width:52px"></span>
        </div>

        <div class="lci-settings-card">
          ${renderSwitchRow('dnd', 'Не беспокоить', 'Отключает тосты и звук; счётчик становится серым.', s.dnd)}
        </div>

        <div>
          <div class="lci-settings-group-label">Режим по умолчанию</div>
          <div class="lci-settings-card is-padded">
            <div class="lci-seg-track">
              ${levels
                .map(
                  (lv) =>
                    `<button type="button" class="lci-seg-btn ${s.defaultLevel === lv.id ? 'is-active' : ''}" data-lci-default-level="${lv.id}">${esc(lv.label)}</button>`
                )
                .join('')}
            </div>
          </div>
        </div>

        <div>
          <div class="lci-settings-group-label">Упоминания</div>
          <div class="lci-settings-card">
            ${renderSwitchRow('directMentions', 'Личные (@username)', 'Подсвечивать прямые обращения к вам.', s.directMentions)}
            ${renderSwitchRow('suppressEveryone', 'Подавлять @everyone и @here', 'Скрывать массовые пинги из счётчика и тостов.', s.suppressEveryone)}
            ${renderSwitchRow('suppressRoles', 'Подавлять @роли', 'Игнорировать теги ролей команды.', s.suppressRoles)}
            ${renderSwitchRow('notifyChatMentions', 'Упоминания в каналах', 'Собирать пинги из текстовых чатов серверов.', s.notifyChatMentions)}
          </div>
        </div>

        <div>
          <div class="lci-settings-group-label">Задачи</div>
          <div class="lci-settings-card">
            ${renderSwitchRow('notifyAssigned', 'Новые назначения', 'Когда задачу или подзадачу назначают вам.', s.notifyAssigned)}
            ${renderSwitchRow('notifyStatusChange', 'Смена статуса', 'Обновления по задачам с вашим участием.', s.notifyStatusChange)}
            ${renderSwitchRow('notifyComments', 'Комментарии', 'Новые ответы в ваших задачах.', s.notifyComments)}
            ${renderSwitchRow('notifyAiReview', 'Проверка ИИ', 'Патчи агентов, ожидающие аппрува.', s.notifyAiReview)}
          </div>
        </div>

        <div>
          <div class="lci-settings-group-label">Доставка</div>
          <div class="lci-settings-card">
            ${renderSwitchRow('showToasts', 'Всплывающие уведомления', 'Тосты с быстрым переходом к задаче.', s.showToasts)}
            ${renderSwitchRow('playSound', 'Звук', 'Тихий Web Audio сигнал.', s.playSound)}
            ${renderSwitchRow('autoMarkReadOnOpen', 'Автопрочитано', 'Снимать статус «новое» при открытии.', s.autoMarkReadOnOpen)}
            ${renderSwitchRow('showBadgeCount', 'Счётчик на иконке', 'Число непрочитанных в топбаре.', s.showBadgeCount)}
          </div>
        </div>

        <div>
          <div class="lci-settings-group-label">Правила по серверам</div>
          <div class="lci-settings-card">
            ${servers
              .map((srv) => {
                const rule = getServerRule(srv.id);
                const isMuted = rule.level === 'mute';
                return `
                  <div class="lci-srv-rule-row">
                    <div class="lci-srv-rule-head">
                      <span class="lci-srv-rule-name">
                        <span class="lci-srv-dot" style="background:${esc(srv.color || '#5f55ee')}"></span>
                        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(shortServerLabel(srv))}</span>
                      </span>
                      <button type="button" class="lci-act-btn ${isMuted ? 'is-muted-on' : 'is-ghost'}" style="height:24px;padding:0 8px;font-size:11px" data-lci-srv-mute="${esc(srv.id)}">
                        ${svg(isMuted ? 'bell-off' : 'bell', 11)} <span>${isMuted ? 'Заглушён' : 'Активен'}</span>
                      </button>
                    </div>
                    <div class="lci-srv-rule-controls">
                      <select class="lci-select" data-lci-srv-level="${esc(srv.id)}">
                        <option value="inherit" ${rule.level === 'inherit' ? 'selected' : ''}>По умолчанию</option>
                        <option value="all" ${rule.level === 'all' ? 'selected' : ''}>Все события</option>
                        <option value="mentions_and_tasks" ${rule.level === 'mentions_and_tasks' ? 'selected' : ''}>Упоминания и задачи</option>
                        <option value="direct_only" ${rule.level === 'direct_only' ? 'selected' : ''}>Только личные @я</option>
                        <option value="mute" ${rule.level === 'mute' ? 'selected' : ''}>Заглушить</option>
                      </select>
                      <label class="lci-check-pill ${rule.suppressEveryone ? 'is-active' : ''}" style="margin-left:0">
                        <input type="checkbox" data-lci-srv-no-everyone="${esc(srv.id)}" ${rule.suppressEveryone ? 'checked' : ''} />
                        <span>Без @everyone</span>
                      </label>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="lci-settings-footer">
          <button type="button" class="lci-act-btn is-primary" data-lci-action="test-notify">
            ${svg('sparkles', 12)} <span>Тест уведомления</span>
          </button>
          <button type="button" class="lci-act-btn is-ghost" data-lci-action="reset-settings">
            Сбросить
          </button>
        </div>
      </div>
    `;
  }

  function renderFeedHtml(isFull) {
    if (ui.activeTab === 'notes') {
      return `<div class="lci-feed">${renderNotesTabHtml()}</div>`;
    }

    if (ui.activeTab === 'tasks') {
      const items = applyFilterAndSort(collectTouchedTasks());
      if (!items.length) {
        return `<div class="lci-feed"><div class="lci-empty">
          <div class="lci-empty-icon">${svg('check', 20)}</div>
          <div class="lci-empty-title">Пусто</div>
          <div class="lci-empty-desc">Нет задач по выбранным фильтрам.</div>
        </div></div>`;
      }
      return `<div class="lci-feed">${renderGroupedRows(items, renderTaskRowHtml, isFull)}</div>`;
    }

    if (ui.activeTab === 'unread') {
      const evts = getUnreadEvents().map((e) =>
        Object.assign({}, e, { server: findServer(e.serverId), task: e.taskId ? (findTask(e.serverId, e.taskId) || {}).task : null, isUnread: true })
      );
      const filtered = applyFilterAndSort(evts);
      if (!filtered.length) {
        return `<div class="lci-feed"><div class="lci-empty">
          <div class="lci-empty-icon">${svg('check-all', 20)}</div>
          <div class="lci-empty-title">Всё прочитано</div>
          <div class="lci-empty-desc">Новых уведомлений нет — отличный темп!</div>
        </div></div>`;
      }
      return `<div class="lci-feed">${renderGroupedRows(filtered, renderEventRowHtml, isFull)}</div>`;
    }

    const evts = getMentionEvents().map((e) =>
      Object.assign({}, e, { server: findServer(e.serverId), task: e.taskId ? (findTask(e.serverId, e.taskId) || {}).task : null, isUnread: !isEventRead(e.id) })
    );
    const filtered = applyFilterAndSort(evts);
    if (!filtered.length) {
      return `<div class="lci-feed"><div class="lci-empty">
        <div class="lci-empty-icon">${svg('at', 20)}</div>
        <div class="lci-empty-title">Упоминаний нет</div>
        <div class="lci-empty-desc">Здесь появятся @username, @роль и @everyone.</div>
      </div></div>`;
    }
    return `<div class="lci-feed">${renderGroupedRows(filtered, renderEventRowHtml, isFull)}</div>`;
  }

  function renderFullPreviewHtml() {
    if (ui.settingsOpen) return renderSettingsHtml();

    let key = ui.selectedFullKey;
    let taskHit = null;
    let evtHit = null;

    if (key && key.startsWith('evt::')) {
      const evtId = key.slice(5);
      evtHit = collectAllEvents().find((e) => e.id === evtId) || null;
      if (evtHit && evtHit.taskId) taskHit = findTask(evtHit.serverId, evtHit.taskId);
    } else if (key && key.includes('::')) {
      const parts = key.split('::');
      taskHit = findTask(parts[0], parts[1]);
    }

    if (!taskHit && !evtHit) {
      const firstTask = collectTouchedTasks()[0];
      if (firstTask) {
        ui.selectedFullKey = firstTask.key;
        taskHit = { server: firstTask.server, task: firstTask.task };
      }
    }

    if (taskHit) {
      const { server, task } = taskHit;
      const prio = getPriorityMeta(task.priority);
      const assignee = task.assigneeId ? findUser(task.assigneeId) : null;
      const comments = Array.isArray(task.comments) ? task.comments : [];
      const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
      const bm = isBookmarked(server.id, task.id);
      const muted = isTaskMuted(server.id, task.id);

      return `
        <div class="lci-preview-topbar">
          <div class="lci-preview-crumb">
            <span class="lci-srv-dot" style="background:${esc(server.color || '#5f55ee')}"></span>
            <span>${esc(server.shortName || server.name)}</span>
            <span class="lci-meta-sep">/</span>
            <span class="lci-code-text" style="color:var(--text-primary)">${esc(task.code)}</span>
          </div>
          <div class="lci-preview-topbar-actions">
            <button type="button" class="lci-icon-btn ${bm ? 'is-active' : ''}" style="${bm ? 'color:#eab308;background:rgba(234,179,8,0.12)' : ''}" data-lci-bookmark-server="${esc(server.id)}" data-lci-bookmark-task="${esc(task.id)}" title="${bm ? 'Убрать закладку' : 'В закладки'}">${svg(bm ? 'bookmark-fill' : 'bookmark', 14)}</button>
            <button type="button" class="lci-icon-btn ${muted ? 'is-dnd-active' : ''}" data-lci-mute-server="${esc(server.id)}" data-lci-mute-task="${esc(task.id)}" title="${muted ? 'Включить уведомления' : 'Заглушить'}">${svg(muted ? 'bell-off' : 'bell', 14)}</button>
            <button type="button" class="lci-act-btn is-primary" style="margin-left:4px" data-lci-jump-task="${esc(task.id)}" data-lci-jump-server="${esc(server.id)}">
              <span>Открыть задачу</span> ${svg('arrow-up-right', 13)}
            </button>
          </div>
        </div>

        <div class="lci-preview-scroll">
          <div class="lci-preview-body">
            <h2 class="lci-preview-title">${esc(task.title)}</h2>

            <div class="lci-props-row">
              <div class="lci-prop">
                ${renderStatusPillHtml(server, task)}
              </div>
              <div class="lci-prop">
                <span class="lci-prio-dot" style="background:${esc(prio.color)}"></span>
                <span>${esc(prio.label)}</span>
              </div>
              <div class="lci-prop lci-prop-avatar">
                ${assignee ? renderAvatarHtml(assignee, 20) : ''}
                <span>${esc(assignee ? assignee.name : 'Не назначен')}</span>
              </div>
              <div class="lci-prop" style="color:var(--text-muted)">
                ${task.source === 'mcp' ? 'AI / MCP' : 'Команда'}
              </div>
            </div>

            ${task.description ? `<div class="lci-preview-desc">${highlightMentionsHtml(task.description)}</div>` : ''}

            ${
              subtasks.length
                ? `<div>
                    <div class="lci-sub-section-title">
                      <span>Подзадачи</span>
                      <span class="lci-sub-section-count">${subtasks.filter((s) => s.done).length}/${subtasks.length}</span>
                    </div>
                    <div class="lci-subtasks-list">
                      ${subtasks
                        .map(
                          (st) => `
                          <label class="lci-subtask-item ${st.done ? 'is-done' : ''}">
                            <input type="checkbox" data-lci-sub-server="${esc(server.id)}" data-lci-sub-task="${esc(task.id)}" data-lci-sub-id="${esc(st.id)}" ${st.done ? 'checked' : ''} />
                            <span>${esc(st.title)}</span>
                          </label>
                        `
                        )
                        .join('')}
                    </div>
                  </div>`
                : ''
            }

            <div>
              <div class="lci-sub-section-title">
                <span>Обсуждение</span>
                <span class="lci-sub-section-count">${comments.length}</span>
              </div>
              <div class="lci-comments-thread">
                ${
                  comments.length
                    ? comments
                        .map((c) => {
                          const u = findUser(c.authorId);
                          return `
                            <div class="lci-comment-row">
                              <div class="lci-comment-avatar">${renderAvatarHtml(u, 28)}</div>
                              <div class="lci-comment-content">
                                <div class="lci-comment-head">
                                  <span class="lci-comment-author">${esc(u.name)}</span>
                                  <span class="lci-comment-time">${esc(c.time || '')}</span>
                                </div>
                                <div class="lci-comment-body">${highlightMentionsHtml(c.text)}</div>
                              </div>
                            </div>
                          `;
                        })
                        .join('')
                    : `<div style="font-size:12.5px;color:var(--text-muted)">Комментариев пока нет — напишите первый ниже.</div>`
                }
              </div>
            </div>
          </div>
        </div>

        <div class="lci-preview-composer">
          <form class="lci-composer-inner" data-lci-reply-form="preview::${esc(task.id)}" data-lci-reply-server="${esc(server.id)}" data-lci-reply-task="${esc(task.id)}">
            <textarea class="lci-textarea" rows="1" placeholder="Написать комментарий к ${esc(task.code)}..."></textarea>
            <button type="submit" class="lci-send-btn" title="Отправить (Enter)">${svg('send', 15)}</button>
          </form>
          <div class="lci-composer-hint">Enter — отправить · Shift + Enter — новая строка</div>
        </div>
      `;
    }

    if (evtHit && isServerOpsEvent(evtHit)) {
      const srv = findServer(evtHit.serverId);
      return `
        <div class="lci-preview-topbar">
          <div class="lci-preview-crumb">
            ${svg('server', 14)}
            <span>Состояние сервера</span>
            ${srv ? `<span class="lci-meta-sep">/</span><span class="lci-code-text" style="color:var(--text-primary)">${esc(shortServerLabel(srv))}</span>` : ''}
          </div>
          <div class="lci-preview-topbar-actions">
            <button type="button" class="lci-act-btn is-primary" data-lci-jump-server-ops="${esc(evtHit.id)}">
              <span>Открыть консоль</span> ${svg('arrow-up-right', 13)}
            </button>
          </div>
        </div>

        <div class="lci-preview-scroll">
          <div class="lci-preview-body">
            <h2 class="lci-preview-title">${esc(evtHit.title || 'Системное сообщение сервера')}</h2>
            <div class="lci-props-row">
              ${srv ? `<div class="lci-prop"><span class="lci-srv-dot" style="background:${esc(srv.color || '#2563eb')}"></span><span>${esc(shortServerLabel(srv))}</span></div>` : ''}
              <div class="lci-prop">${svg('server', 12)} <span>${esc(evtHit.actorName || 'Система')}</span></div>
              <div class="lci-prop" style="color:var(--text-muted)">${esc(formatShortTime(evtHit.timestamp))}</div>
            </div>
            <div class="lci-preview-desc">${highlightMentionsHtml(evtHit.text || '')}</div>
          </div>
        </div>
      `;
    }

    if (evtHit && isGitHubEvent(evtHit)) {
      const srv = findServer(evtHit.serverId);
      return `
        <div class="lci-preview-topbar">
          <div class="lci-preview-crumb">
            ${svg('github', 14)}
            <span>GitHub Hub</span>
            ${evtHit.repoFullName ? `<span class="lci-meta-sep">/</span><span class="lci-code-text" style="color:var(--text-primary)">${esc(evtHit.repoFullName)}</span>` : ''}
          </div>
          <div class="lci-preview-topbar-actions">
            <button type="button" class="lci-act-btn is-primary" data-lci-jump-github="${esc(evtHit.id)}">
              <span>Открыть GitHub Hub</span> ${svg('arrow-up-right', 13)}
            </button>
          </div>
        </div>

        <div class="lci-preview-scroll">
          <div class="lci-preview-body">
            <h2 class="lci-preview-title">${esc(evtHit.title || (evtHit.repoFullName ? `Событие в ${evtHit.repoFullName}` : 'Событие GitHub'))}</h2>
            <div class="lci-props-row">
              ${srv ? `<div class="lci-prop"><span class="lci-srv-dot" style="background:${esc(srv.color || '#5f55ee')}"></span><span>${esc(shortServerLabel(srv))}</span></div>` : ''}
              <div class="lci-prop">${svg('github', 12)} <span>${esc(evtHit.repoFullName || 'GitHub')}</span></div>
              <div class="lci-prop" style="color:var(--text-muted)">${esc(formatShortTime(evtHit.timestamp))}</div>
            </div>
            <div class="lci-preview-desc">${highlightMentionsHtml(evtHit.text || '')}</div>
          </div>
        </div>
      `;
    }

    if (evtHit) {
      const srv = findServer(evtHit.serverId);
      const actor = findUser(evtHit.actorId);
      return `
        <div class="lci-preview-topbar">
          <div class="lci-preview-crumb">
            ${srv ? `<span class="lci-srv-dot" style="background:${esc(srv.color || '#5f55ee')}"></span><span>${esc(srv.shortName || srv.name)}</span><span class="lci-meta-sep">/</span>` : ''}
            <span class="lci-code-text" style="color:var(--text-primary)">#${esc(evtHit.channelName || 'chat')}</span>
          </div>
          <div class="lci-preview-topbar-actions">
            <button type="button" class="lci-act-btn is-primary" data-lci-jump-channel="${esc(evtHit.channelId || '')}" data-lci-jump-cs="${esc(evtHit.chatSpaceId || '')}" data-lci-jump-server="${esc(evtHit.serverId)}" data-lci-mark-ids="${esc(evtHit.id)}">
              <span>Открыть канал</span> ${svg('arrow-up-right', 13)}
            </button>
          </div>
        </div>

        <div class="lci-preview-scroll">
          <div class="lci-preview-body">
            <h2 class="lci-preview-title">Упоминание в #${esc(evtHit.channelName || 'чат')}</h2>
            <div class="lci-comment-row">
              <div class="lci-comment-avatar">${renderAvatarHtml(actor, 28)}</div>
              <div class="lci-comment-content">
                <div class="lci-comment-head">
                  <span class="lci-comment-author">${esc(actor.name)}</span>
                  <span class="lci-comment-time">${esc(formatShortTime(evtHit.timestamp))}</span>
                </div>
                <div class="lci-comment-body">${highlightMentionsHtml(evtHit.text || '')}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="lci-preview-composer">
          <form class="lci-composer-inner" data-lci-reply-form="preview::${esc(evtHit.id)}" data-lci-reply-server="${esc(evtHit.serverId)}" data-lci-reply-cs="${esc(evtHit.chatSpaceId || '')}" data-lci-reply-channel="${esc(evtHit.channelId || '')}" data-lci-reply-evt="${esc(evtHit.id)}">
            <textarea class="lci-textarea" rows="1" placeholder="Ответить в #${esc(evtHit.channelName || 'чат')}..."></textarea>
            <button type="submit" class="lci-send-btn" title="Отправить (Enter)">${svg('send', 15)}</button>
          </form>
        </div>
      `;
    }

    return `<div class="lci-empty" style="height:100%">
      <div class="lci-empty-icon">${svg('inbox', 22)}</div>
      <div class="lci-empty-title">Выберите уведомление</div>
      <div class="lci-empty-desc">Слева — все ваши задачи, упоминания и заметки со всех серверов.</div>
    </div>`;
  }

  function renderPopover() {
    const pop = document.getElementById(POPOVER_ID);
    const btn = document.getElementById(TRIGGER_ID);
    if (!pop) return;

    pop.classList.toggle('hidden', !ui.popoverOpen);
    if (btn) {
      btn.setAttribute('aria-expanded', String(ui.popoverOpen));
      btn.classList.toggle('active', ui.popoverOpen);
    }
    if (!ui.popoverOpen) return;

    const activeEl = document.activeElement;
    const keepSearch = activeEl && pop.contains(activeEl) && activeEl.matches('[data-lci-search]');
    const selStart = keepSearch ? activeEl.selectionStart : null;

    if (ui.settingsOpen) {
      pop.innerHTML = `${renderHeaderHtml(false)}${renderSettingsHtml()}`;
    } else {
      pop.innerHTML = `
        ${renderHeaderHtml(false)}
        ${renderTabsHtml()}
        ${renderFilterStripHtml()}
        ${renderFeedHtml(false)}
        <div class="lci-footer">
          <span>Alt + I</span>
          <button type="button" class="lci-footer-link" data-lci-action="expand-full">Полный вид ${svg('arrow-right', 12)}</button>
        </div>
      `;
    }

    if (keepSearch) {
      const inp = pop.querySelector('[data-lci-search]');
      if (inp) {
        inp.focus();
        try { inp.setSelectionRange(selStart, selStart); } catch (_) {}
      }
    }
  }

  function renderFullContainer() {
    const el = ui.fullContainer;
    if (!el) return;
    const activeEl = document.activeElement;
    const keepSearch = activeEl && el.contains(activeEl) && activeEl.matches('[data-lci-search]');
    const selStart = keepSearch ? activeEl.selectionStart : null;

    el.innerHTML = `
      <div class="lci-full-shell" id="laconio-inbox-full">
        <div class="lci-full-left">
          ${renderHeaderHtml(true)}
          ${renderTabsHtml()}
          ${renderFilterStripHtml()}
          ${renderFeedHtml(true)}
        </div>
        <div class="lci-full-right">
          ${renderFullPreviewHtml()}
        </div>
      </div>
    `;

    if (keepSearch) {
      const inp = el.querySelector('[data-lci-search]');
      if (inp) {
        inp.focus();
        try { inp.setSelectionRange(selStart, selStart); } catch (_) {}
      }
    }
  }

  function updateBadge() {
    const badge = document.getElementById(BADGE_ID);
    if (!badge) return;
    const store = ensureStoreLoaded();
    const count = getUnreadEvents().length;
    const show = store.settings.showBadgeCount && count > 0;
    badge.textContent = count > 99 ? '99+' : String(count);
    badge.classList.toggle('hidden', !show);
    badge.classList.toggle('is-dnd', Boolean(store.settings.dnd));
  }

  function refresh() {
    ensureStoreLoaded();
    updateBadge();
    if (ui.popoverOpen) renderPopover();
    if (ui.fullContainer) renderFullContainer();
  }

  // =========================================================================
  // Delegated Event Handlers
  // =========================================================================

  function handleContainerClick(e, rootEl, isFull) {
    const t = e.target;
    if (!t || !rootEl) return;
    if (!isFull) {
      e.stopPropagation();
    }

    const actionEl = t.closest('[data-lci-action]');
    if (actionEl) {
      e.preventDefault();
      e.stopPropagation();
      const act = actionEl.dataset.lciAction;
      if (act === 'close') closePopover();
      else if (act === 'toggle-settings') { ui.settingsOpen = !ui.settingsOpen; refresh(); }
      else if (act === 'toggle-search') {
        ui.searchOpen = !ui.searchOpen;
        if (!ui.searchOpen) ui.searchQuery = '';
        refresh();
        if (ui.searchOpen) {
          const inp = rootEl.querySelector('[data-lci-search]');
          if (inp) inp.focus();
        }
      } else if (act === 'toggle-sort') {
        ui.sortOpen = !ui.sortOpen;
        refresh();
      } else if (act === 'toggle-dnd') {
        const s = ensureStoreLoaded().settings;
        s.dnd = !s.dnd;
        saveStore();
        showToast(s.dnd ? 'Режим «Не беспокоить» включён' : 'Уведомления активны', 'info');
        refresh();
      } else if (act === 'mark-all-read') markAllRead();
      else if (act === 'expand-full') expandToFullView();
      else if (act === 'toggle-note-composer') { ui.noteComposerOpen = !ui.noteComposerOpen; refresh(); }
      else if (act === 'test-notify') triggerTestNotification();
      else if (act === 'reset-settings') {
        ensureStoreLoaded().settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
        saveStore();
        showToast('Настройки сброшены', 'info');
        refresh();
      }
      return;
    }

    const sortChip = t.closest('[data-lci-sort-chip]');
    if (sortChip) {
      e.preventDefault();
      ui.sortBy = sortChip.dataset.lciSortChip;
      refresh();
      return;
    }

    const tabBtn = t.closest('[data-lci-tab]');
    if (tabBtn) {
      e.preventDefault();
      ui.activeTab = tabBtn.dataset.lciTab;
      ui.settingsOpen = false;
      ui.openReplyKey = null;
      refresh();
      return;
    }

    const srvPill = t.closest('[data-lci-srv-pill]');
    if (srvPill) {
      e.preventDefault();
      ui.serverFilter = srvPill.dataset.lciSrvPill;
      refresh();
      return;
    }

    const mChip = t.closest('[data-lci-mention-filter]');
    if (mChip) {
      e.preventDefault();
      ui.mentionFilter = mChip.dataset.lciMentionFilter;
      refresh();
      return;
    }

    const defLvBtn = t.closest('[data-lci-default-level]');
    if (defLvBtn) {
      e.preventDefault();
      ensureStoreLoaded().settings.defaultLevel = defLvBtn.dataset.lciDefaultLevel;
      saveStore();
      refresh();
      return;
    }

    const srvMuteBtn = t.closest('[data-lci-srv-mute]');
    if (srvMuteBtn) {
      e.preventDefault();
      const sid = srvMuteBtn.dataset.lciSrvMute;
      const store = ensureStoreLoaded();
      store.settings.perServer[sid] = store.settings.perServer[sid] || { level: 'inherit', suppressEveryone: false, suppressRoles: false };
      store.settings.perServer[sid].level = store.settings.perServer[sid].level === 'mute' ? 'inherit' : 'mute';
      saveStore();
      refresh();
      return;
    }

    const jumpGhBtn = t.closest('[data-lci-jump-github]');
    if (jumpGhBtn) {
      e.preventDefault();
      e.stopPropagation();
      const evtId = jumpGhBtn.dataset.lciJumpGithub;
      const foundEvt = collectAllEvents().find((ev) => ev.id === evtId) || { id: evtId, kind: 'github' };
      jumpToGitHub(foundEvt);
      return;
    }

    const jumpSrvOpsBtn = t.closest('[data-lci-jump-server-ops]');
    if (jumpSrvOpsBtn) {
      e.preventDefault();
      e.stopPropagation();
      const evtId = jumpSrvOpsBtn.dataset.lciJumpServerOps;
      const foundEvt = collectAllEvents().find((ev) => ev.id === evtId) || { id: evtId, kind: 'server_ops' };
      jumpToServerOps(foundEvt);
      return;
    }

    const jumpTaskBtn = t.closest('[data-lci-jump-task]');
    if (jumpTaskBtn) {
      e.preventDefault();
      e.stopPropagation();
      const ids = jumpTaskBtn.dataset.lciMarkIds ? jumpTaskBtn.dataset.lciMarkIds.split(',').filter(Boolean) : [];
      jumpToTask(jumpTaskBtn.dataset.lciJumpServer, jumpTaskBtn.dataset.lciJumpTask, ids);
      return;
    }

    const jumpChBtn = t.closest('[data-lci-jump-channel]');
    if (jumpChBtn) {
      e.preventDefault();
      e.stopPropagation();
      jumpToChannel(
        jumpChBtn.dataset.lciJumpServer,
        jumpChBtn.dataset.lciJumpCs || null,
        jumpChBtn.dataset.lciJumpChannel,
        jumpChBtn.dataset.lciMarkIds || null
      );
      return;
    }

    const replyToggle = t.closest('[data-lci-toggle-reply]');
    if (replyToggle) {
      e.preventDefault();
      e.stopPropagation();
      const k = replyToggle.dataset.lciToggleReply;
      if (isFull) {
        ui.selectedFullKey = k;
        ui.settingsOpen = false;
        refresh();
        const ta = ui.fullContainer && ui.fullContainer.querySelector('.lci-full-right textarea');
        if (ta) ta.focus();
      } else {
        ui.openReplyKey = ui.openReplyKey === k ? null : k;
        renderPopover();
        if (ui.openReplyKey) {
          const pop = document.getElementById(POPOVER_ID);
          const ta = pop && pop.querySelector(`[data-lci-qr-box="${CSS.escape ? CSS.escape(k) : k}"] textarea`);
          if (ta) ta.focus();
        }
      }
      return;
    }

    const markReadBtn = t.closest('[data-lci-mark-read]');
    if (markReadBtn) {
      e.preventDefault();
      e.stopPropagation();
      markEventsRead(markReadBtn.dataset.lciMarkRead.split(',').filter(Boolean));
      return;
    }

    const markUnreadBtn = t.closest('[data-lci-mark-unread]');
    if (markUnreadBtn) {
      e.preventDefault();
      e.stopPropagation();
      markEventUnread(markUnreadBtn.dataset.lciMarkUnread);
      return;
    }

    const bmBtn = t.closest('[data-lci-bookmark-task]');
    if (bmBtn) {
      e.preventDefault();
      e.stopPropagation();
      toggleBookmark(bmBtn.dataset.lciBookmarkServer, bmBtn.dataset.lciBookmarkTask);
      return;
    }

    const muteBtn = t.closest('[data-lci-mute-task]');
    if (muteBtn) {
      e.preventDefault();
      e.stopPropagation();
      toggleMuteTask(muteBtn.dataset.lciMuteServer, muteBtn.dataset.lciMuteTask);
      return;
    }

    const noteToggle = t.closest('[data-lci-note-toggle]');
    if (noteToggle) {
      e.preventDefault();
      toggleNoteDone(noteToggle.dataset.lciNoteToggle);
      return;
    }

    const noteDel = t.closest('[data-lci-note-del]');
    if (noteDel) {
      e.preventDefault();
      deleteNote(noteDel.dataset.lciNoteDel);
      return;
    }

    if (isFull && !t.closest('select, button, input, textarea, form, label, [data-lci-stop]')) {
      const card = t.closest('[data-lci-select-key]');
      if (card) {
        ui.selectedFullKey = card.dataset.lciSelectKey;
        ui.settingsOpen = false;
        renderFullContainer();
      }
    }
  }

  function handleContainerChange(e) {
    const t = e.target;
    if (!t) return;

    if (t.matches('[data-lci-hide-done]')) { ui.hideDone = Boolean(t.checked); refresh(); return; }
    if (t.matches('[data-lci-status-task]')) {
      changeTaskStatus(t.dataset.lciStatusServer, t.dataset.lciStatusTask, t.value);
      return;
    }
    if (t.matches('[data-lci-sub-id]')) {
      toggleSubtaskDone(t.dataset.lciSubServer, t.dataset.lciSubTask, t.dataset.lciSubId, t.checked);
      return;
    }
    if (t.matches('[data-lci-setting]')) {
      ensureStoreLoaded().settings[t.dataset.lciSetting] = Boolean(t.checked);
      saveStore();
      refresh();
      return;
    }
    if (t.matches('[data-lci-srv-level]')) {
      const sid = t.dataset.lciSrvLevel;
      const store = ensureStoreLoaded();
      store.settings.perServer[sid] = store.settings.perServer[sid] || { level: 'inherit', suppressEveryone: false, suppressRoles: false };
      store.settings.perServer[sid].level = t.value;
      saveStore();
      refresh();
      return;
    }
    if (t.matches('[data-lci-srv-no-everyone]')) {
      const sid = t.dataset.lciSrvNoEveryone;
      const store = ensureStoreLoaded();
      store.settings.perServer[sid] = store.settings.perServer[sid] || { level: 'inherit', suppressEveryone: false, suppressRoles: false };
      store.settings.perServer[sid].suppressEveryone = Boolean(t.checked);
      saveStore();
      refresh();
      return;
    }
    if (t.id === 'lci-note-server') ui.noteDraftServerId = t.value;
    if (t.id === 'lci-note-task') ui.noteDraftTaskKey = t.value;
  }

  function handleContainerInput(e) {
    const t = e.target;
    if (!t) return;
    if (t.matches('[data-lci-search]')) { ui.searchQuery = t.value; refresh(); return; }
    if (t.id === 'lci-note-title') ui.noteDraftTitle = t.value;
    if (t.id === 'lci-note-body') ui.noteDraftBody = t.value;
  }

  function handleContainerSubmit(e) {
    const form = e.target;
    if (!form) return;

    if (form.matches('[data-lci-reply-form]')) {
      e.preventDefault();
      const ta = form.querySelector('textarea');
      if (!ta || !ta.value.trim()) return;
      const srvId = form.dataset.lciReplyServer;
      const tId = form.dataset.lciReplyTask;
      const chId = form.dataset.lciReplyChannel;
      const csId = form.dataset.lciReplyCs || null;
      const evtId = form.dataset.lciReplyEvt || null;
      if (tId) postQuickReplyToTask(srvId, tId, ta.value);
      else if (chId) postQuickReplyToChannel(srvId, csId, chId, ta.value, evtId);
      return;
    }

    if (form.matches('[data-lci-note-form]')) {
      e.preventDefault();
      const titleEl = form.querySelector('#lci-note-title');
      const bodyEl = form.querySelector('#lci-note-body');
      const srvEl = form.querySelector('#lci-note-server');
      const taskEl = form.querySelector('#lci-note-task');
      addPersonalNote(
        titleEl ? titleEl.value : '',
        bodyEl ? bodyEl.value : '',
        srvEl ? srvEl.value : '',
        taskEl ? taskEl.value : ''
      );
    }
  }

  function handleContainerKeydown(e) {
    const ta = e.target;
    if (!ta || ta.tagName !== 'TEXTAREA') return;
    if (e.key === 'Enter' && !e.shiftKey && ta.closest('[data-lci-reply-form]')) {
      e.preventDefault();
      const form = ta.closest('[data-lci-reply-form]');
      if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    }
  }

  function bindPopoverListeners() {
    if (ui.listenersBound) return;
    const pop = document.getElementById(POPOVER_ID);
    if (!pop) return;
    pop.addEventListener('click', (e) => handleContainerClick(e, pop, false));
    pop.addEventListener('change', handleContainerChange);
    pop.addEventListener('input', handleContainerInput);
    pop.addEventListener('submit', handleContainerSubmit);
    pop.addEventListener('keydown', handleContainerKeydown);
    ui.listenersBound = true;
  }

  // =========================================================================
  // Public API
  // =========================================================================

  function init() {
    ui.initialized = true;
    ensureStoreLoaded();
    bindPopoverListeners();
    updateBadge();
  }

  function togglePopover(forceOpen) {
    bindPopoverListeners();
    ui.popoverOpen = typeof forceOpen === 'boolean' ? forceOpen : !ui.popoverOpen;
    if (ui.popoverOpen) ensureStoreLoaded();
    renderPopover();
    updateBadge();
  }

  function closePopover() {
    if (!ui.popoverOpen) return;
    ui.popoverOpen = false;
    renderPopover();
  }

  function openTab(tabId) {
    ui.activeTab = tabId || 'tasks';
    ui.settingsOpen = false;
    togglePopover(true);
  }

  function openSettings() {
    ui.settingsOpen = true;
    togglePopover(true);
  }

  function renderFullView(container) {
    if (!container) return;
    ui.fullContainer = container;
    ensureStoreLoaded();
    if (!container._lciBound) {
      container.addEventListener('click', (e) => handleContainerClick(e, container, true));
      container.addEventListener('change', handleContainerChange);
      container.addEventListener('input', handleContainerInput);
      container.addEventListener('submit', handleContainerSubmit);
      container.addEventListener('keydown', handleContainerKeydown);
      container._lciBound = true;
    }
    renderFullContainer();
    updateBadge();
  }

  function destroyFullView() {
    ui.fullContainer = null;
  }

  window.LaconioInbox = {
    init,
    togglePopover,
    closePopover,
    isPopoverOpen: () => ui.popoverOpen,
    openTab,
    openSettings,
    renderFullView,
    destroyFullView,
    recordEvent,
    getUnreadCount,
    refresh
  };
})();
