/* ==========================================================================
   CRM Laconio — Discord-Grade Call Stage, Screen Share & Collaborative Board
   Module: window.LaconioCallStage (Classic Browser IIFE)
   ========================================================================== */
(function () {
  'use strict';

  const DRAFT_STORAGE_KEY = 'crm_laconio_call_board_drafts_v1';
  const ACCESS_STORAGE_KEY = 'crm_laconio_call_access_v1';

  const RESOLUTION_MAP = {
    '720p': { width: 1280, height: 720, label: '720p' },
    '1080p': { width: 1920, height: 1080, label: '1080p' },
    '1440p': { width: 2560, height: 1440, label: '1440p Source' }
  };

  const ACCESS_MODE_META = {
    'all-edit': {
      label: 'Все: полный доступ',
      short: 'Все редактируют',
      desc: 'Все участники звонка могут редактировать схемы, рисовать и добавлять файлы.'
    },
    'all-draw': {
      label: 'Все: только рисование поверх',
      short: 'Только рисование',
      desc: 'Схема и фон ведущего защищены; участники рисуют и оставляют пометки поверх.'
    },
    'by-roles': {
      label: 'Гибко по ролям CRM (RBAC)',
      short: 'По ролям RBAC',
      desc: 'Индивидуальный уровень прав для каждой роли рабочего пространства.'
    },
    'per-user': {
      label: 'Индивидуально по участникам',
      short: 'По участникам',
      desc: 'Точечная настройка доступа для каждого участника голосового канала.'
    },
    'host-only': {
      label: 'Только ведущий (презентация)',
      short: 'Только ведущий',
      desc: 'Режим презентации. Участники смотрят и могут запросить маркер.'
    }
  };

  const LEVEL_LABELS = {
    edit: 'Редактор',
    draw: 'Только рисование',
    view: 'Только просмотр',
    none: 'Запретить'
  };

  const ANNOT_COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#7b68ee', '#ffffff'];
  const REACTION_EMOJIS = ['🔥', '👏', '👍', '❤️', '🎉', '🚀', '💡'];
  const CURSOR_PALETTE = ['#22c55e', '#3b82f6', '#f59e0b', '#ec4899', '#14b8a6', '#a855f7'];

  // --------------------------------------------------------------------------
  // SVG Icons (Crisp 1.8px Lucide-style icons)
  // --------------------------------------------------------------------------
  function ico(name, size) {
    const s = size || 16;
    const paths = {
      volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
      mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
      'mic-off': '<line x1="2" x2="22" y1="2" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" x2="12" y1="19" y2="22"/>',
      headphones: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
      'headphones-off': '<path d="M21 14h-1.343"/><path d="M9.128 3.47A9 9 0 0 1 21 12v3.343"/><path d="m2 2 20 20"/><path d="M20.414 20.414A2 2 0 0 1 19 21h-1a2 2 0 0 1-2-2v-3"/><path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 2.636-6.364"/>',
      video: '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
      'video-off': '<path d="M10.66 6H14a2 2 0 0 1 2 2v2.5l5.248-3.062A.5.5 0 0 1 22 7.87v8.196"/><path d="M16 16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2"/><path d="m2 2 20 20"/>',
      monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>',
      pen: '<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>',
      scissors: '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
      board: '<rect width="18" height="14" x="3" y="3" rx="2"/><path d="M7 17v4"/><path d="M17 17v4"/><path d="M8 9h4"/><path d="M8 13h8"/>',
      smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" x2="9.01" y1="9" y2="9"/><line x1="15" x2="15.01" y1="9" y2="9"/>',
      shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
      phoneOff: '<path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="22" x2="2" y1="2" y2="22"/>',
      pip: '<path d="M21 9V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v10c0 1.1.9 2 2 2h4"/><rect width="10" height="7" x="12" y="13" rx="2"/>',
      maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
      x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
      chevronDown: '<path d="m6 9 6 6 6-6"/>',
      camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
      save: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
      users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
      eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
      eyeOff: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
      sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
      layoutSplit: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 3v18"/>',
      layoutGrid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
      layoutFocus: '<rect width="18" height="12" x="3" y="3" rx="2"/><rect width="5" height="3" x="3" y="18" rx="1"/><rect width="5" height="3" x="9.5" y="18" rx="1"/><rect width="5" height="3" x="16" y="18" rx="1"/>',
      cursor: '<path d="M4.037 4.688a.495.495 0 0 1 .651-.651l16 6.5a.5.5 0 0 1-.063.947l-6.124 1.58a2 2 0 0 0-1.438 1.435l-1.579 6.126a.5.5 0 0 1-.947.063z"/>',
      undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
      trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
      arrowUpRight: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
      download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
      send: '<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>',
      lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'
    };
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function initials(name) {
    const parts = String(name || 'U').trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return String(name || 'U').slice(0, 2).toUpperCase();
  }

  function formatTimer(totalSec) {
    const s = Math.max(0, Math.floor(Number(totalSec) || 0));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    const pad = (n) => (n < 10 ? '0' + n : '' + n);
    return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
  }

  function loadJsonStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveJsonStorage(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (_) {}
  }

  // --------------------------------------------------------------------------
  // Internal State
  // --------------------------------------------------------------------------
  const st = {
    open: false,
    pip: false,
    theater: false,
    layout: 'focus', // 'focus' | 'grid' | 'split' | 'board'
    splitLeftPct: 46,

    ctx: null,
    channel: null,
    participants: [],
    activeSpeakerId: null,

    // Call audio/video
    callSeconds: 0,
    rtcPing: 21,
    rtcBitrate: 128,
    cameraOn: false,
    cameraStream: null,

    // Stream state
    streaming: false,
    streamHidden: false,
    streamFitFill: false,
    streamVolume: 80,
    streamMediaStream: null,
    streamMeta: {
      source: 'demo', // 'screen' | 'camera' | 'demo'
      demoScene: 'dashboard', // 'dashboard' | 'code' | 'presentation'
      resolution: '1080p',
      fps: 60,
      audio: true,
      optimize: 'smooth', // 'smooth' | 'clarity'
      title: 'Обзор CRM Laconio · Спринт Q2',
      visibility: 'all', // 'all' | 'roles'
      allowedRoleIds: [],
      streamerName: '',
      streamerId: ''
    },

    // Go Live modal draft config
    goLiveConfig: {
      source: 'demo',
      demoScene: 'dashboard',
      resolution: '1080p',
      fps: 60,
      audio: true,
      optimize: 'smooth',
      title: 'Обзор CRM Laconio · Спринт Q2',
      visibility: 'all',
      allowedRoleIds: []
    },

    // Screen Annotation Overlay
    annotActive: false,
    annotTool: 'brush', // 'brush' | 'highlighter' | 'arrow' | 'laser' | 'text'
    annotColor: '#ef4444',
    annotWidth: 4,
    annotStrokes: [],
    annotLaserPoints: [],
    annotDrawing: null,

    // Region Snip
    snipActive: false,
    snipRect: null, // { x1, y1, x2, y2 } in viewport client/local coords

    // Collaborative Board inside Call
    boardController: null,
    boardMountedChannelId: null,
    boardDataCache: null,
    pendingSnips: [],
    simCursorsEnabled: true,
    simCursorsState: [],
    pendingDrawRequest: null, // { userId, userName, color }

    // Granular Access Control
    access: {
      mode: 'all-edit',
      roleAccess: {},
      userAccess: {},
      hostGrantedMarkers: [],
      flags: {
        canUploadFiles: true,
        canExport: true,
        canDeleteOthers: false,
        lockBackground: false
      },
      previewAs: null // null | 'view' | 'draw' | 'member'
    },

    // Modals & Popovers
    activeModal: null, // null | 'golive' | 'access' | 'save'
    activePopover: null, // null | 'reactions' | 'screen-menu' | 'viewers' | 'rtc'

    // Floating PiP position
    pipPos: null, // { left, top }
    cornerPos: null
  };

  // DOM References & Loops
  let rootEl = null;
  let shellCreated = false;
  let demoMasterCanvas = null;
  let demoMasterCtx = null;
  let demoRafId = null;
  let demoLastFrameTime = 0;
  let timerInterval = null;
  let speakerInterval = null;
  let cursorInterval = null;
  let laserRafId = null;
  let draftSaveTimer = null;
  let activeDragCleanup = null;

  // --------------------------------------------------------------------------
  // Helpers: Context, Users, Voice State, Notifications
  // --------------------------------------------------------------------------
  function getCtx() {
    if (st.ctx) return st.ctx;
    if (window.LaconioApp && typeof window.LaconioApp.getContext === 'function') {
      try {
        st.ctx = window.LaconioApp.getContext();
      } catch (_) {}
    }
    return st.ctx || { users: [], roles: [], currentUser: { id: 'u-me', name: 'Вы', color: '#7b68ee' } };
  }

  function getCurrentUser() {
    const ctx = getCtx();
    if (ctx.currentUser) return ctx.currentUser;
    if (ctx.users && ctx.users.length) return ctx.users[0];
    return { id: 'u-host', name: 'Алексей (Вы)', username: 'alex', color: '#7b68ee' };
  }

  function getVoiceStateSafe() {
    try {
      if (window.LaconioApp && window.LaconioApp.callControls && typeof window.LaconioApp.callControls.getVoiceState === 'function') {
        return window.LaconioApp.callControls.getVoiceState() || {};
      }
    } catch (_) {}
    return {
      voiceMuted: false,
      voiceDeafened: false,
      voiceScreenShare: st.streaming,
      voiceSeconds: st.callSeconds
    };
  }

  function resolveChannel(passedCh) {
    if (passedCh) return passedCh;
    const ctx = getCtx();
    const srv = ctx.currentServer || (ctx.servers && ctx.servers[0]);
    const voiceState = getVoiceStateSafe();
    if (srv && srv.channels) {
      const active = srv.channels.find((c) => c.id === voiceState.activeVoiceChannelId);
      if (active) return active;
      const firstVoice = srv.channels.find((c) => c.kind === 'voice');
      if (firstVoice) return firstVoice;
    }
    return {
      id: 'vc-main-stage',
      name: 'Голосовая переговорная',
      kind: 'voice',
      activeVoiceUserIds: []
    };
  }

  function buildParticipants() {
    const ctx = getCtx();
    const me = getCurrentUser();
    const allUsers = (ctx.users || []).filter((u) => u && !u.isAI);
    const ch = st.channel || {};
    const ids = Array.isArray(ch.activeVoiceUserIds) ? ch.activeVoiceUserIds.slice() : [];
    const seen = new Set();
    const list = [];

    const addByObj = (u, isHost) => {
      if (!u || seen.has(u.id)) return;
      seen.add(u.id);
      list.push({
        id: u.id,
        name: u.name || 'Участник',
        username: u.username || 'member',
        role: u.roleTitle || u.title || (isHost ? 'Ведущий' : 'Команда CRM'),
        roleId: u.roleId || null,
        color: u.color || CURSOR_PALETTE[list.length % CURSOR_PALETTE.length],
        avatarUrl: u.avatarUrl || u.avatar || null,
        isHost: !!isHost,
        isMe: u.id === me.id,
        muted: false,
        deafened: false
      });
    };

    addByObj(me, true);
    ids.forEach((uid) => {
      const found = allUsers.find((u) => u.id === uid);
      if (found) addByObj(found, false);
    });

    // Ensure at least 3 realistic participants for rich Discord stage feel
    if (list.length < 3) {
      allUsers.forEach((u) => {
        if (list.length < 4 && !seen.has(u.id)) addByObj(u, false);
      });
    }
    if (list.length < 3) {
      const fallbacks = [
        { id: 'u-sim-1', name: 'Мария Волкова', username: 'mvolkova', roleTitle: 'Продакт-дизайнер', color: '#22c55e' },
        { id: 'u-sim-2', name: 'Артём Соколов', username: 'asokolov', roleTitle: 'Lead Разработчик', color: '#3b82f6' },
        { id: 'u-sim-3', name: 'Елена Морозова', username: 'emorozova', roleTitle: 'Финансы & Операции', color: '#f59e0b' }
      ];
      fallbacks.forEach((f) => {
        if (list.length < 4) addByObj(f, false);
      });
    }

    st.participants = list;
    if (!st.activeSpeakerId && list.length) st.activeSpeakerId = list[0].id;
  }

  function showStageToast(msg, type) {
    if (window.LaconioApp && typeof window.LaconioApp.showToast === 'function') {
      try { window.LaconioApp.showToast(msg, type === 'warn' ? 'warning' : type || 'info'); } catch (_) {}
    }
    if (!rootEl) return;
    const stack = rootEl.querySelector('#cs-toast-stack');
    if (!stack) return;
    const item = document.createElement('div');
    item.className = `cs-toast is-${type || 'info'}`;
    item.textContent = msg;
    stack.appendChild(item);
    setTimeout(() => {
      item.style.opacity = '0';
      item.style.transition = 'opacity 180ms ease';
      setTimeout(() => item.remove(), 200);
    }, 3200);
  }

  // --------------------------------------------------------------------------
  // Access Control Logic & Effective Permissions
  // --------------------------------------------------------------------------
  function loadChannelAccess(channelId) {
    const all = loadJsonStorage(ACCESS_STORAGE_KEY, {});
    const saved = all && all[channelId];
    const ctx = getCtx();
    const defaultRoles = {};
    (ctx.roles || []).forEach((r, idx) => {
      defaultRoles[r.id] = idx <= 1 ? 'edit' : 'draw';
    });
    const defaultUsers = {};
    st.participants.forEach((p) => {
      defaultUsers[p.id] = p.isHost ? 'edit' : 'edit';
    });

    if (saved) {
      st.access = {
        mode: saved.mode || 'all-edit',
        roleAccess: Object.assign(defaultRoles, saved.roleAccess || {}),
        userAccess: Object.assign(defaultUsers, saved.userAccess || {}),
        hostGrantedMarkers: Array.isArray(saved.hostGrantedMarkers) ? saved.hostGrantedMarkers : [],
        flags: Object.assign(
          { canUploadFiles: true, canExport: true, canDeleteOthers: false, lockBackground: false },
          saved.flags || {}
        ),
        previewAs: null
      };
    } else {
      st.access = {
        mode: 'all-edit',
        roleAccess: defaultRoles,
        userAccess: defaultUsers,
        hostGrantedMarkers: [],
        flags: { canUploadFiles: true, canExport: true, canDeleteOthers: false, lockBackground: false },
        previewAs: null
      };
    }
  }

  function persistChannelAccess() {
    if (!st.channel) return;
    const all = loadJsonStorage(ACCESS_STORAGE_KEY, {});
    all[st.channel.id] = {
      mode: st.access.mode,
      roleAccess: st.access.roleAccess,
      userAccess: st.access.userAccess,
      hostGrantedMarkers: st.access.hostGrantedMarkers,
      flags: st.access.flags
    };
    saveJsonStorage(ACCESS_STORAGE_KEY, all);
  }

  function computeEffectiveBoardPermissions() {
    const flags = st.access.flags || {};
    const preview = st.access.previewAs;

    // Host previewing participant permissions
    if (preview === 'view') {
      return {
        canDraw: false,
        canEditNodes: false,
        canUploadFiles: false,
        canDeleteOthers: false,
        canExport: !!flags.canExport,
        lockBackground: true
      };
    }
    if (preview === 'draw') {
      return {
        canDraw: true,
        canEditNodes: false,
        canUploadFiles: false,
        canDeleteOthers: false,
        canExport: !!flags.canExport,
        lockBackground: true
      };
    }
    if (preview === 'member') {
      const m = st.access.mode;
      if (m === 'host-only') {
        return {
          canDraw: false,
          canEditNodes: false,
          canUploadFiles: false,
          canDeleteOthers: false,
          canExport: !!flags.canExport,
          lockBackground: true
        };
      }
      if (m === 'all-draw' || flags.lockBackground) {
        return {
          canDraw: true,
          canEditNodes: false,
          canUploadFiles: !!flags.canUploadFiles,
          canDeleteOthers: false,
          canExport: !!flags.canExport,
          lockBackground: true
        };
      }
      if (m === 'by-roles') {
        const ctx = getCtx();
        const roleLevel = st.access.roleAccess[ctx.activeRoleId] || 'draw';
        return {
          canDraw: roleLevel === 'edit' || roleLevel === 'draw',
          canEditNodes: roleLevel === 'edit' && !flags.lockBackground,
          canUploadFiles: roleLevel === 'edit' && !!flags.canUploadFiles,
          canDeleteOthers: roleLevel === 'edit' && !!flags.canDeleteOthers,
          canExport: roleLevel !== 'none' && !!flags.canExport,
          lockBackground: roleLevel !== 'edit' || !!flags.lockBackground
        };
      }
      if (m === 'per-user') {
        const peer = st.participants.find((p) => !p.isHost);
        const uLevel = peer ? (st.access.userAccess[peer.id] || 'draw') : 'draw';
        return {
          canDraw: uLevel === 'edit' || uLevel === 'draw',
          canEditNodes: uLevel === 'edit' && !flags.lockBackground,
          canUploadFiles: uLevel === 'edit' && !!flags.canUploadFiles,
          canDeleteOthers: uLevel === 'edit' && !!flags.canDeleteOthers,
          canExport: uLevel !== 'none' && !!flags.canExport,
          lockBackground: uLevel !== 'edit' || !!flags.lockBackground
        };
      }
      return {
        canDraw: true,
        canEditNodes: !flags.lockBackground,
        canUploadFiles: !!flags.canUploadFiles,
        canDeleteOthers: !!flags.canDeleteOthers,
        canExport: !!flags.canExport,
        lockBackground: !!flags.lockBackground
      };
    }

    // Host default view (still respects lockBackground toggle if host locked background)
    return {
      canDraw: true,
      canEditNodes: !flags.lockBackground,
      canUploadFiles: true,
      canDeleteOthers: true,
      canExport: true,
      lockBackground: !!flags.lockBackground
    };
  }

  function pushPermissionsToBoard() {
    persistChannelAccess();
    const perms = computeEffectiveBoardPermissions();
    if (st.boardController && typeof st.boardController.setPermissions === 'function') {
      try {
        st.boardController.setPermissions(perms);
      } catch (err) {
        console.warn('[LaconioCallStage] setPermissions error:', err);
      }
    }
    renderBoardBar();
    renderDock();
  }

  // --------------------------------------------------------------------------
  // Interactive High-FPS Demo Stream Engine (Dashboard / Code / Roadmap)
  // --------------------------------------------------------------------------
  function ensureDemoCanvas() {
    if (!demoMasterCanvas) {
      demoMasterCanvas = document.createElement('canvas');
      demoMasterCanvas.width = 1280;
      demoMasterCanvas.height = 720;
      demoMasterCtx = demoMasterCanvas.getContext('2d');
    }
    return demoMasterCanvas;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function renderDemoFrame(ts) {
    ensureDemoCanvas();
    const ctx = demoMasterCtx;
    const W = demoMasterCanvas.width;
    const H = demoMasterCanvas.height;
    const t = ts * 0.001;
    const scene = st.streaming ? st.streamMeta.demoScene : st.goLiveConfig.demoScene;

    // Deep studio obsidian background
    ctx.fillStyle = '#0e1017';
    ctx.fillRect(0, 0, W, H);

    // Subtle grid dots
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let gx = 28; gx < W; gx += 32) {
      for (let gy = 28; gy < H; gy += 32) {
        ctx.fillRect(gx, gy, 1.5, 1.5);
      }
    }

    // Window chrome bar
    ctx.fillStyle = '#161923';
    ctx.fillRect(0, 0, W, 46);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 46);
    ctx.lineTo(W, 46);
    ctx.stroke();

    ['#ef4444', '#f59e0b', '#22c55e'].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(24 + i * 20, 23, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#e5e7f0';
    ctx.font = '600 14px Inter, Segoe UI, sans-serif';
    const sceneTitle =
      scene === 'code'
        ? 'CRM Laconio — Architecture & Live MCP Telemetry'
        : scene === 'presentation'
        ? 'CRM Laconio Q2 — Roadmap & Release Review'
        : 'CRM Laconio — Live Executive Dashboard & Cashflow';
    ctx.fillText(sceneTitle, 92, 28);

    // Live clock pill
    const now = new Date();
    const clockStr = now.toTimeString().slice(0, 8);
    drawRoundedRect(ctx, W - 210, 10, 192, 26, 13);
    ctx.fillStyle = 'rgba(123, 104, 238, 0.2)';
    ctx.fill();
    ctx.fillStyle = '#cfc7ff';
    ctx.font = '600 12px monospace';
    ctx.fillText(`LIVE SYNC • ${clockStr}`, W - 194, 27);

    if (scene === 'dashboard') {
      // 4 KPI Cards
      const kpis = [
        { label: 'ВЫРУЧКА МЕСЯЦА', val: '2 480 500 ₽', delta: '+18.4%', col: '#22c55e' },
        { label: 'АКТИВНЫЕ СДЕЛКИ', val: '42 проекта', delta: '+6 за неделю', col: '#7b68ee' },
        { label: 'ОНЛАЙН СЕРВЕРА', val: `${Math.round(78 + Math.sin(t * 0.9) * 3)} / 150`, delta: 'TPS 19.86', col: '#3b82f6' },
        { label: 'ОТКРЫТЫЕ ТИКЕТЫ', val: '11 в работе', delta: 'SLA 98.2%', col: '#f59e0b' }
      ];
      kpis.forEach((k, idx) => {
        const cx = 36 + idx * 306;
        const cy = 72;
        drawRoundedRect(ctx, cx, cy, 286, 114, 14);
        ctx.fillStyle = '#171a24';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.09)';
        ctx.stroke();

        ctx.fillStyle = k.col;
        drawRoundedRect(ctx, cx + 16, cy + 16, 4, 26, 2);
        ctx.fill();

        ctx.fillStyle = '#8b93a7';
        ctx.font = '700 11px Inter, sans-serif';
        ctx.fillText(k.label, cx + 28, cy + 28);

        ctx.fillStyle = '#f4f6fb';
        ctx.font = '700 24px Inter, sans-serif';
        ctx.fillText(k.val, cx + 28, cy + 68);

        ctx.fillStyle = k.col;
        ctx.font = '600 12px Inter, sans-serif';
        ctx.fillText(k.delta, cx + 28, cy + 94);
      });

      // Left Large Wave Chart Card
      drawRoundedRect(ctx, 36, 208, 760, 476, 16);
      ctx.fillStyle = '#171a24';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.09)';
      ctx.stroke();

      ctx.fillStyle = '#f2f4f8';
      ctx.font = '700 16px Inter, sans-serif';
      ctx.fillText('Динамика Cashflow и нагрузки кластера (Real-Time)', 60, 244);

      // Chart grid lines
      for (let r = 0; r < 5; r++) {
        const ly = 290 + r * 74;
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.moveTo(60, ly);
        ctx.lineTo(768, ly);
        ctx.stroke();
      }

      // Animated area curve
      ctx.beginPath();
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const px = 60 + (i / 24) * 708;
        const wave = Math.sin(i * 0.45 + t * 1.4) * 44 + Math.cos(i * 0.22 - t * 0.8) * 28;
        const py = 460 - wave - i * 4.2;
        pts.push({ x: px, y: py });
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = '#7b68ee';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Area fill
      ctx.lineTo(768, 620);
      ctx.lineTo(60, 620);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, 280, 0, 620);
      grad.addColorStop(0, 'rgba(123, 104, 238, 0.34)');
      grad.addColorStop(1, 'rgba(123, 104, 238, 0.0)');
      ctx.fillStyle = grad;
      ctx.fill();

      // Secondary green curve
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const px = 60 + (i / 24) * 708;
        const py = 515 - Math.cos(i * 0.35 + t * 1.1) * 32 - i * 2.8;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Highlight moving point
      const hiIdx = Math.floor(((Math.sin(t * 0.6) + 1) / 2) * 20) + 2;
      const hp = pts[hiIdx] || pts[10];
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(hp.x, hp.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7b68ee';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Right Card: Live Sprint Board Preview
      drawRoundedRect(ctx, 818, 208, 426, 476, 16);
      ctx.fillStyle = '#171a24';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.09)';
      ctx.stroke();

      ctx.fillStyle = '#f2f4f8';
      ctx.font = '700 16px Inter, sans-serif';
      ctx.fillText('Задачи в фокусе звонка', 842, 244);

      const tasks = [
        { code: 'CRM-412', title: 'Единые доски связей + Финансы', pct: 0.92, col: '#22c55e' },
        { code: 'CRM-418', title: 'Discord Call Stage & Go Live 60 FPS', pct: 0.86, col: '#7b68ee' },
        { code: 'CRM-421', title: 'RBAC-доступ на общей доске', pct: 0.78, col: '#3b82f6' },
        { code: 'CRM-425', title: 'Вырезка области экрана → Доска', pct: 0.95, col: '#f59e0b' }
      ];
      tasks.forEach((tk, i) => {
        const ty = 272 + i * 96;
        drawRoundedRect(ctx, 840, ty, 382, 82, 11);
        ctx.fillStyle = '#1f2331';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.07)';
        ctx.stroke();

        ctx.fillStyle = tk.col;
        ctx.font = '700 11px monospace';
        ctx.fillText(tk.code, 856, ty + 24);

        ctx.fillStyle = '#f2f4f8';
        ctx.font = '600 13.5px Inter, sans-serif';
        ctx.fillText(tk.title, 856, ty + 47);

        // Progress track
        drawRoundedRect(ctx, 856, ty + 60, 348, 7, 3.5);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fill();
        const animPct = Math.min(1, tk.pct + Math.sin(t + i) * 0.03);
        drawRoundedRect(ctx, 856, ty + 60, 348 * animPct, 7, 3.5);
        ctx.fillStyle = tk.col;
        ctx.fill();
      });
    } else if (scene === 'code') {
      // Split Code Editor + Live Console
      drawRoundedRect(ctx, 32, 68, 760, 620, 14);
      ctx.fillStyle = '#141721';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.stroke();

      const lines = [
        ['// Laconio WebRTC + Collaborative Board Bridge', '#6b7280'],
        ['async function startDiscordStageStream(opts) {', '#c084fc'],
        ['  const constraints = {', '#e2e8f0'],
        ['    video: { width: 1920, height: 1080, frameRate: 60 },', '#60a5fa'],
        ['    audio: opts.systemAudio === true', '#4ade80'],
        ['  };', '#e2e8f0'],
        ['  const stream = await mediaDevices.getDisplayMedia(constraints);', '#f8fafc'],
        ['  stage.attachStream(stream, { codec: "VP9", bitrateKbps: 5200 });', '#fbbf24'],
        ['', '#ffffff'],
        ['  // Snip screen region straight to Unified Board', '#6b7280'],
        ['  stage.on("region-snip", ({ pngDataUrl, rect }) => {', '#c084fc'],
        ['    boardController.addScreenCapture(pngDataUrl, {', '#e2e8f0'],
        ['      title: `Снимок экрана ${rect.w}x${rect.h}`,', '#4ade80'],
        ['      filters: { brightness: 100, contrast: 105 }', '#60a5fa'],
        ['    });', '#e2e8f0'],
        ['  });', '#c084fc'],
        ['  return stage.getState();', '#f472b6'],
        ['}', '#c084fc']
      ];
      const highlightLine = Math.floor(t * 1.6) % lines.length;
      lines.forEach((ln, idx) => {
        const y = 114 + idx * 30;
        if (idx === highlightLine) {
          ctx.fillStyle = 'rgba(123, 104, 238, 0.16)';
          ctx.fillRect(34, y - 20, 756, 28);
        }
        ctx.fillStyle = '#4b5563';
        ctx.font = '500 13px monospace';
        ctx.fillText(String(idx + 1).padStart(2, ' '), 50, y);
        ctx.fillStyle = ln[1];
        ctx.font = '500 14px monospace';
        ctx.fillText(ln[0], 90, y);
      });

      // Right Telemetry Terminal
      drawRoundedRect(ctx, 814, 68, 434, 620, 14);
      ctx.fillStyle = '#10131b';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.stroke();

      ctx.fillStyle = '#22c55e';
      ctx.font = '700 13px monospace';
      ctx.fillText('● LIVE WEBRTC & MCP STREAM LOGS', 836, 102);

      const logLines = [
        '[RTC] ICE connected: eu-central-1 (21 ms)',
        '[VID] VP9 SVC 1080p @ 60fps — 4 820 kbps',
        '[AUD] Opus Stereo 48kHz — 128 kbps',
        '[BRD] Synced 18 nodes, 14 hybrid edges',
        '[ACL] Mode: all-edit | LockBg: false',
        '[MCP] Hot-reload bridge: OK (19.86 TPS)',
        '[SNP] Screen capture pipeline ready'
      ];
      logLines.forEach((lg, i) => {
        ctx.fillStyle = i % 2 === 0 ? '#cbd5e1' : '#94a3b8';
        ctx.font = '500 12.5px monospace';
        ctx.fillText(lg, 836, 142 + i * 32);
      });

      // Live CPU/Net Bars
      const bars = [
        { label: 'Encode FPS', pct: 0.94 + Math.sin(t * 2) * 0.04, col: '#22c55e' },
        { label: 'Bitrate Health', pct: 0.88 + Math.cos(t * 1.5) * 0.05, col: '#7b68ee' },
        { label: 'Board Sync', pct: 0.98, col: '#3b82f6' }
      ];
      bars.forEach((b, i) => {
        const by = 430 + i * 74;
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '600 13px Inter, sans-serif';
        ctx.fillText(b.label, 836, by);
        drawRoundedRect(ctx, 836, by + 14, 388, 12, 6);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fill();
        drawRoundedRect(ctx, 836, by + 14, 388 * Math.min(1, b.pct), 12, 6);
        ctx.fillStyle = b.col;
        ctx.fill();
      });
    } else {
      // Presentation / Sprint Roadmap Deck
      drawRoundedRect(ctx, 56, 76, W - 112, H - 112, 20);
      ctx.fillStyle = '#151823';
      ctx.fill();
      ctx.strokeStyle = 'rgba(123, 104, 238, 0.38)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#a78bfa';
      ctx.font = '700 13px Inter, sans-serif';
      ctx.fillText('ПРЕЗЕНТАЦИЯ РЕЛИЗА • CRM LACONIO v0.21', 96, 126);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 34px Inter, sans-serif';
      ctx.fillText('Единая экосистема Досок и Звонков', 96, 174);

      const cards = [
        { num: '01', title: 'Иерархии и CRM-карточки', body: 'Живые люди, отчёты, графики финансов и гибридные связи с раскрытием по наведению.', col: '#7b68ee' },
        { num: '02', title: 'Студия Paint + Figma', body: 'Кисть, маркер, лазер, кроп, лассо-вырезка и цветокоррекция прямо на холсте.', col: '#22c55e' },
        { num: '03', title: 'Discord Go Live + Доска', body: 'Трансляция 60 FPS, пометки поверх экрана, вырезка области и гибкий RBAC-доступ.', col: '#3b82f6' }
      ];
      cards.forEach((c, idx) => {
        const cx = 96 + idx * 366;
        const cy = 228 + Math.sin(t * 1.4 + idx * 1.2) * 5;
        drawRoundedRect(ctx, cx, cy, 344, 340, 16);
        ctx.fillStyle = '#1d2130';
        ctx.fill();
        ctx.strokeStyle = c.col;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = c.col;
        ctx.font = '800 28px monospace';
        ctx.fillText(c.num, cx + 26, cy + 54);

        ctx.fillStyle = '#ffffff';
        ctx.font = '700 20px Inter, sans-serif';
        ctx.fillText(c.title, cx + 26, cy + 106);

        ctx.fillStyle = '#a5acc0';
        ctx.font = '500 14px Inter, sans-serif';
        const words = c.body.split(' ');
        let line = '';
        let ly = cy + 148;
        words.forEach((w) => {
          if ((line + w).length > 34) {
            ctx.fillText(line.trim(), cx + 26, ly);
            line = w + ' ';
            ly += 24;
          } else {
            line += w + ' ';
          }
        });
        if (line.trim()) ctx.fillText(line.trim(), cx + 26, ly);
      });
    }

    // Mirror to any active demo canvases in DOM (Main stage, Go Live modal preview, PiP, Board corner card)
    if (rootEl) {
      const mirrors = rootEl.querySelectorAll('canvas[data-cs-demo-mirror="1"]');
      mirrors.forEach((c) => {
        if (!c.offsetParent && c.offsetWidth === 0) return;
        const mctx = c.getContext('2d');
        if (mctx) {
          mctx.drawImage(demoMasterCanvas, 0, 0, c.width, c.height);
        }
      });
    }
  }

  function startDemoLoop() {
    if (demoRafId) return;
    ensureDemoCanvas();
    const tick = (ts) => {
      const shouldRun =
        (st.open || st.pip) &&
        ((st.streaming && st.streamMeta.source === 'demo') || st.activeModal === 'golive');
      if (!shouldRun) {
        demoRafId = null;
        return;
      }
      const targetFps = Math.max(15, Math.min(60, Number(st.streamMeta.fps) || 30));
      const minInterval = 1000 / targetFps;
      if (ts - demoLastFrameTime >= minInterval - 2) {
        demoLastFrameTime = ts;
        renderDemoFrame(ts);
      }
      demoRafId = requestAnimationFrame(tick);
    };
    demoRafId = requestAnimationFrame(tick);
  }

  function stopDemoLoop() {
    if (demoRafId) {
      cancelAnimationFrame(demoRafId);
      demoRafId = null;
    }
  }

  // --------------------------------------------------------------------------
  // MediaStream Lifecycle (Screen / Camera / Demo)
  // --------------------------------------------------------------------------
  function stopStreamTracksOnly() {
    if (st.streamMediaStream) {
      try {
        st.streamMediaStream.getTracks().forEach((tr) => tr.stop());
      } catch (_) {}
      st.streamMediaStream = null;
    }
  }

  function stopCameraTracks() {
    if (st.cameraStream) {
      try {
        st.cameraStream.getTracks().forEach((tr) => tr.stop());
      } catch (_) {}
      st.cameraStream = null;
    }
    st.cameraOn = false;
  }

  function syncAppScreenShare(active) {
    try {
      if (window.LaconioApp && window.LaconioApp.callControls && typeof window.LaconioApp.callControls.setScreenShareActive === 'function') {
        window.LaconioApp.callControls.setScreenShareActive(!!active);
      }
    } catch (_) {}
  }

  async function startStream(config) {
    const cfg = Object.assign({}, st.goLiveConfig, config || {});
    stopStreamTracksOnly();

    const res = RESOLUTION_MAP[cfg.resolution] || RESOLUTION_MAP['1080p'];
    const me = getCurrentUser();
    let finalSource = cfg.source || 'demo';

    if (finalSource === 'screen') {
      if (navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function') {
        try {
          const stream = await navigator.mediaDevices.getDisplayMedia({
            video: {
              width: { ideal: res.width },
              height: { ideal: res.height },
              frameRate: { ideal: Number(cfg.fps) || 30 }
            },
            audio: !!cfg.audio
          });
          st.streamMediaStream = stream;
          const vTrack = stream.getVideoTracks()[0];
          if (vTrack) {
            vTrack.onended = () => {
              stopStream(true);
            };
          }
        } catch (err) {
          finalSource = 'demo';
          showStageToast('Захват экрана отклонён или недоступен — запущена Демо-трансляция CRM', 'warn');
        }
      } else {
        finalSource = 'demo';
        showStageToast('Браузер не поддерживает getDisplayMedia — запущена Демо-трансляция CRM', 'warn');
      }
    } else if (finalSource === 'camera') {
      if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: {
              width: { ideal: res.width },
              height: { ideal: res.height },
              frameRate: { ideal: Number(cfg.fps) || 30 }
            },
            audio: false
          });
          st.streamMediaStream = stream;
          const vTrack = stream.getVideoTracks()[0];
          if (vTrack) {
            vTrack.onended = () => stopStream(true);
          }
        } catch (err) {
          finalSource = 'demo';
          showStageToast('Камера недоступна — запущена Демо-трансляция CRM', 'warn');
        }
      } else {
        finalSource = 'demo';
        showStageToast('Камера недоступна — запущена Демо-трансляция CRM', 'warn');
      }
    }

    st.streaming = true;
    st.streamHidden = false;
    st.rtcBitrate = cfg.resolution === '1440p' ? 6400 : cfg.resolution === '1080p' ? 4820 : 2650;
    st.streamMeta = {
      source: finalSource,
      demoScene: cfg.demoScene || 'dashboard',
      resolution: cfg.resolution || '1080p',
      fps: Number(cfg.fps) || 60,
      audio: !!cfg.audio,
      optimize: cfg.optimize || 'smooth',
      title: (cfg.title || '').trim() || 'Трансляция CRM Laconio',
      visibility: cfg.visibility || 'all',
      allowedRoleIds: Array.isArray(cfg.allowedRoleIds) ? cfg.allowedRoleIds.slice() : [],
      streamerName: cfg.streamerName || me.name || 'Ведущий',
      streamerId: cfg.streamerId || me.id
    };

    st.activeModal = null;
    syncAppScreenShare(true);

    renderAllRegions();
    attachMediaStreamsToVideos();
    if (finalSource === 'demo') startDemoLoop();

    showStageToast(`Трансляция «${st.streamMeta.title}» в эфире (${st.streamMeta.resolution} • ${st.streamMeta.fps} FPS)`, 'success');
  }

  function stopStream(silent) {
    stopStreamTracksOnly();
    st.streaming = false;
    st.annotActive = false;
    st.snipActive = false;
    st.rtcBitrate = 128;
    syncAppScreenShare(false);
    if (st.activeModal !== 'golive') stopDemoLoop();
    renderAllRegions();
    if (!silent) showStageToast('Трансляция экрана остановлена', 'info');
  }

  async function toggleSelfCamera() {
    if (st.cameraOn) {
      stopCameraTracks();
      renderParticipants();
      renderDock();
      showStageToast('Камера выключена', 'info');
      return;
    }
    st.cameraOn = true;
    if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
      try {
        st.cameraStream = await navigator.mediaDevices.getUserMedia({ video: { width: 480, height: 320 }, audio: false });
      } catch (_) {
        st.cameraStream = null;
      }
    }
    renderParticipants();
    attachMediaStreamsToVideos();
    renderDock();
    showStageToast(st.cameraStream ? 'Камера включена' : 'Камера включена (виртуальный режим)', 'success');
  }

  function attachMediaStreamsToVideos() {
    if (!rootEl) return;
    if (st.streamMediaStream) {
      rootEl.querySelectorAll('video[data-cs-stream-video="1"]').forEach((v) => {
        if (v.srcObject !== st.streamMediaStream) {
          v.srcObject = st.streamMediaStream;
        }
        v.volume = Math.max(0, Math.min(1, st.streamVolume / 100));
        v.muted = !st.streamMeta.audio || st.streamVolume === 0;
        const p = v.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      });
    }
    if (st.cameraStream) {
      rootEl.querySelectorAll('video[data-cs-cam-video="1"]').forEach((v) => {
        if (v.srcObject !== st.cameraStream) v.srcObject = st.cameraStream;
        const p = v.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      });
    }
  }

  // --------------------------------------------------------------------------
  // Screen Annotation Overlay Engine (Brush / Highlighter / Arrow / Laser / Text)
  // --------------------------------------------------------------------------
  function getAnnotCanvas() {
    return rootEl ? rootEl.querySelector('#cs-annot-canvas') : null;
  }

  function syncAnnotCanvasSize() {
    const c = getAnnotCanvas();
    if (!c) return;
    const rect = c.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
      redrawAnnotations();
    }
  }

  function redrawAnnotations() {
    const c = getAnnotCanvas();
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const W = c.width;
    const H = c.height;
    ctx.clearRect(0, 0, W, H);

    const drawItem = (item) => {
      ctx.save();
      if (item.tool === 'highlighter') {
        ctx.globalAlpha = 0.36;
        ctx.lineWidth = (item.width || 4) * 4.2;
      } else {
        ctx.globalAlpha = 1;
        ctx.lineWidth = (item.width || 4) * 1.4;
      }
      ctx.strokeStyle = item.color || '#ef4444';
      ctx.fillStyle = item.color || '#ef4444';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (item.tool === 'brush' || item.tool === 'highlighter') {
        const pts = item.points || [];
        if (pts.length > 1) {
          ctx.beginPath();
          ctx.moveTo(pts[0].x * W, pts[0].y * H);
          for (let i = 1; i < pts.length; i++) {
            const prev = pts[i - 1];
            const cur = pts[i];
            const mx = ((prev.x + cur.x) / 2) * W;
            const my = ((prev.y + cur.y) / 2) * H;
            ctx.quadraticCurveTo(prev.x * W, prev.y * H, mx, my);
          }
          const last = pts[pts.length - 1];
          ctx.lineTo(last.x * W, last.y * H);
          ctx.stroke();
        }
      } else if (item.tool === 'arrow' && item.start && item.end) {
        const x1 = item.start.x * W;
        const y1 = item.start.y * H;
        const x2 = item.end.x * W;
        const y2 = item.end.y * H;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        const ang = Math.atan2(y2 - y1, x2 - x1);
        const head = Math.max(14, (item.width || 4) * 3.8);
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - head * Math.cos(ang - Math.PI / 6), y2 - head * Math.sin(ang - Math.PI / 6));
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - head * Math.cos(ang + Math.PI / 6), y2 - head * Math.sin(ang + Math.PI / 6));
        ctx.stroke();
      } else if (item.tool === 'text' && item.pos && item.text) {
        const tx = item.pos.x * W;
        const ty = item.pos.y * H;
        ctx.font = `700 ${Math.round(16 * (W / 900 + 0.5))}px Inter, sans-serif`;
        const metrics = ctx.measureText(item.text);
        const padX = 12;
        const boxH = 30;
        drawRoundedRect(ctx, tx - padX, ty - 20, metrics.width + padX * 2, boxH, 8);
        ctx.fillStyle = 'rgba(14, 16, 24, 0.86)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = item.color || '#ef4444';
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(item.text, tx, ty + 1);
      }
      ctx.restore();
    };

    st.annotStrokes.forEach(drawItem);
    if (st.annotDrawing) drawItem(st.annotDrawing);

    // Fading Laser Trail
    const now = performance.now();
    st.annotLaserPoints = st.annotLaserPoints.filter((p) => now - p.t < 1500);
    if (st.annotLaserPoints.length > 1) {
      for (let i = 1; i < st.annotLaserPoints.length; i++) {
        const a = st.annotLaserPoints[i - 1];
        const b = st.annotLaserPoints[i];
        if (b.break) continue;
        const age = 1 - (now - b.t) / 1500;
        ctx.save();
        ctx.strokeStyle = '#ff3b5c';
        ctx.shadowColor = '#ff3b5c';
        ctx.shadowBlur = 14;
        ctx.globalAlpha = Math.max(0, age);
        ctx.lineWidth = Math.max(2, age * 8);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.x * W, a.y * H);
        ctx.lineTo(b.x * W, b.y * H);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function ensureLaserLoop() {
    if (laserRafId) return;
    const step = () => {
      if (!st.annotLaserPoints.length) {
        laserRafId = null;
        return;
      }
      redrawAnnotations();
      laserRafId = requestAnimationFrame(step);
    };
    laserRafId = requestAnimationFrame(step);
  }

  function bindAnnotationPointerEvents(canvas) {
    if (!canvas || canvas.dataset.csBound === '1') return;
    canvas.dataset.csBound = '1';

    const getNormPt = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
        y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)))
      };
    };

    canvas.addEventListener('pointerdown', (e) => {
      if (!st.annotActive) return;
      e.preventDefault();
      syncAnnotCanvasSize();
      const pt = getNormPt(e);

      if (st.annotTool === 'text') {
        const txt = window.prompt('Текст пометки поверх экрана:', 'Обратите внимание сюда');
        if (txt && txt.trim()) {
          st.annotStrokes.push({
            tool: 'text',
            color: st.annotColor,
            pos: pt,
            text: txt.trim()
          });
          redrawAnnotations();
        }
        return;
      }

      try {
        if (typeof canvas.setPointerCapture === 'function') canvas.setPointerCapture(e.pointerId);
      } catch (_) {}
      if (st.annotTool === 'laser') {
        st.annotLaserPoints.push({ x: pt.x, y: pt.y, t: performance.now(), break: true });
        st.annotDrawing = { tool: 'laser' };
        ensureLaserLoop();
      } else if (st.annotTool === 'arrow') {
        st.annotDrawing = {
          tool: 'arrow',
          color: st.annotColor,
          width: st.annotWidth,
          start: pt,
          end: pt
        };
      } else {
        st.annotDrawing = {
          tool: st.annotTool,
          color: st.annotColor,
          width: st.annotWidth,
          points: [pt]
        };
      }
      redrawAnnotations();
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!st.annotDrawing) return;
      const pt = getNormPt(e);
      if (st.annotDrawing.tool === 'laser') {
        st.annotLaserPoints.push({ x: pt.x, y: pt.y, t: performance.now(), break: false });
        ensureLaserLoop();
      } else if (st.annotDrawing.tool === 'arrow') {
        st.annotDrawing.end = pt;
      } else {
        st.annotDrawing.points.push(pt);
      }
      redrawAnnotations();
    });

    const finishStroke = () => {
      if (!st.annotDrawing) return;
      if (st.annotDrawing.tool !== 'laser') {
        st.annotStrokes.push(st.annotDrawing);
      }
      st.annotDrawing = null;
      redrawAnnotations();
    };
    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);
  }

  // --------------------------------------------------------------------------
  // Screen-to-Board Capture & Region Snip
  // --------------------------------------------------------------------------
  function captureStreamComposite(cropNorm) {
    const outW = 1280;
    const outH = 720;
    const base = document.createElement('canvas');
    base.width = outW;
    base.height = outH;
    const bctx = base.getContext('2d');
    bctx.fillStyle = '#0e1017';
    bctx.fillRect(0, 0, outW, outH);

    // 1. Draw live video or demo master canvas
    if (st.streaming && st.streamMeta.source !== 'demo' && rootEl) {
      const videoEl = rootEl.querySelector('video[data-cs-stream-video="1"]');
      if (videoEl && videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
        bctx.drawImage(videoEl, 0, 0, outW, outH);
      }
    } else {
      ensureDemoCanvas();
      renderDemoFrame(performance.now());
      bctx.drawImage(demoMasterCanvas, 0, 0, outW, outH);
    }

    // 2. Overlay any live screen annotations
    const annotCanvas = getAnnotCanvas();
    if (annotCanvas && st.annotStrokes.length > 0 && annotCanvas.width > 0 && annotCanvas.height > 0) {
      bctx.drawImage(annotCanvas, 0, 0, outW, outH);
    }

    // 3. Optional Region Snip Crop
    if (cropNorm && cropNorm.w > 0.02 && cropNorm.h > 0.02) {
      const sx = Math.round(Math.max(0, cropNorm.x) * outW);
      const sy = Math.round(Math.max(0, cropNorm.y) * outH);
      const sw = Math.max(40, Math.round(Math.min(1 - cropNorm.x, cropNorm.w) * outW));
      const sh = Math.max(40, Math.round(Math.min(1 - cropNorm.y, cropNorm.h) * outH));
      const cropCanvas = document.createElement('canvas');
      cropCanvas.width = sw;
      cropCanvas.height = sh;
      cropCanvas.getContext('2d').drawImage(base, sx, sy, sw, sh, 0, 0, sw, sh);
      return {
        dataUrl: cropCanvas.toDataURL('image/png'),
        width: sw,
        height: sh
      };
    }

    return {
      dataUrl: base.toDataURL('image/png'),
      width: outW,
      height: outH
    };
  }

  function sendCaptureToCallBoard(cropNorm, customTitle) {
    const cap = captureStreamComposite(cropNorm);
    const meta = {
      title: customTitle || (cropNorm ? `Вырезка с экрана (${cap.width}×${cap.height})` : `Кадр трансляции · ${st.streamMeta.title}`),
      width: Math.min(480, Math.max(220, Math.round(cap.width * 0.48))),
      height: Math.min(340, Math.max(140, Math.round(cap.height * 0.48))),
      source: 'call-stage-capture',
      timestamp: new Date().toISOString()
    };

    // Switch to split mode if board is hidden so the user immediately sees the snipped image land on the board!
    if (st.layout === 'focus' || st.layout === 'grid') {
      setLayout('split');
    } else {
      ensureBoardMounted();
    }

    if (st.boardController) {
      try {
        if (typeof st.boardController.addScreenCapture === 'function') {
          st.boardController.addScreenCapture(cap.dataUrl, meta);
        } else if (typeof st.boardController.addImageLayer === 'function') {
          st.boardController.addImageLayer(cap.dataUrl, meta);
        }
        showStageToast(cropNorm ? 'Вырезанная область добавлена на общую доску!' : 'Кадр с пометками добавлен на общую доску!', 'success');
        return;
      } catch (err) {
        console.warn('[LaconioCallStage] addImageLayer error:', err);
      }
    }

    // Queue if board mounts slightly later
    st.pendingSnips.push({ dataUrl: cap.dataUrl, meta });
    showStageToast('Снимок подготовлен для общей доски', 'info');
  }

  function startRegionSnipMode() {
    if (!st.streaming) {
      // Auto-launch demo stream so user can immediately snip even without starting a stream manually
      startStream({ source: 'demo', demoScene: 'dashboard' });
    }
    if (st.layout === 'board') {
      setLayout('split');
    }
    st.snipActive = true;
    st.snipRect = null;
    renderStageViewport();
    showStageToast('Выделите область на экране — она сразу попадёт на доску', 'info');
  }

  // --------------------------------------------------------------------------
  // Collaborative Board Mounting, Draft Persistence & Simulated Cursors
  // --------------------------------------------------------------------------
  function loadChannelBoardDraft(channelId) {
    const all = loadJsonStorage(DRAFT_STORAGE_KEY, {});
    return (all && all[channelId]) || null;
  }

  function scheduleSaveChannelBoardDraft(boardData) {
    if (!st.channel || !boardData) return;
    st.boardDataCache = boardData;
    if (draftSaveTimer) clearTimeout(draftSaveTimer);
    draftSaveTimer = setTimeout(() => {
      try {
        const all = loadJsonStorage(DRAFT_STORAGE_KEY, {});
        all[st.channel.id] = boardData;
        saveJsonStorage(DRAFT_STORAGE_KEY, all);
      } catch (_) {}
    }, 350);
  }

  function buildInitialSimulatedCursors() {
    const peers = st.participants.filter((p) => !p.isMe).slice(0, 3);
    const actions = ['рисует пометку', 'изучает схему', 'добавляет связь'];
    st.simCursorsState = peers.map((p, i) => ({
      id: p.id,
      name: p.name,
      color: p.color || CURSOR_PALETTE[i % CURSOR_PALETTE.length],
      x: 240 + i * 210,
      y: 190 + i * 110,
      tx: 320 + i * 190,
      ty: 240 + i * 95,
      tool: i === 0 ? 'brush' : 'select',
      status: actions[i % actions.length]
    }));
    return st.simCursorsState.map((c) => ({
      id: c.id,
      name: c.name,
      color: c.color,
      x: Math.round(c.x),
      y: Math.round(c.y),
      tool: c.tool,
      status: c.status
    }));
  }

  function startSimulatedCursorsLoop() {
    if (cursorInterval) clearInterval(cursorInterval);
    if (!st.simCursorsState.length) buildInitialSimulatedCursors();
    cursorInterval = setInterval(() => {
      if (!st.open || st.pip || !st.boardController) return;
      if (typeof st.boardController.setRemoteCursors !== 'function') return;
      if (!st.simCursorsEnabled) {
        st.boardController.setRemoteCursors([]);
        return;
      }
      st.simCursorsState.forEach((c) => {
        const dx = c.tx - c.x;
        const dy = c.ty - c.y;
        if (Math.hypot(dx, dy) < 18) {
          c.tx = 140 + Math.random() * 760;
          c.ty = 110 + Math.random() * 440;
        } else {
          c.x += dx * 0.14;
          c.y += dy * 0.14;
        }
      });
      try {
        st.boardController.setRemoteCursors(
          st.simCursorsState.map((c) => ({
            id: c.id,
            name: c.name,
            color: c.color,
            x: Math.round(c.x),
            y: Math.round(c.y),
            tool: c.tool,
            status: c.status
          }))
        );
      } catch (_) {}
    }, 220);
  }

  function unmountBoard() {
    if (st.boardController && typeof st.boardController.destroy === 'function') {
      try {
        const latest = typeof st.boardController.getBoardData === 'function' ? st.boardController.getBoardData() : null;
        if (latest) scheduleSaveChannelBoardDraft(latest);
        st.boardController.destroy();
      } catch (_) {}
    }
    st.boardController = null;
    st.boardMountedChannelId = null;
  }

  function ensureBoardMounted() {
    if (!rootEl) return;
    const mountEl = rootEl.querySelector('#cs-board-mount');
    if (!mountEl) return;

    const chId = st.channel ? st.channel.id : 'vc-default';
    if (st.boardController && st.boardMountedChannelId === chId) {
      return;
    }

    unmountBoard();
    mountEl.innerHTML = '';

    if (!window.LaconioBoards || typeof window.LaconioBoards.mountEmbedded !== 'function') {
      mountEl.innerHTML = `
        <div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;text-align:center;color:var(--cs-text-2)">
          <div style="font-size:15px;font-weight:700;color:var(--cs-text)">Модуль «Связи и Доски» загружается...</div>
          <div style="font-size:12.5px;max-width:360px">Убедитесь, что скрипт boards.js подключён. Нажмите «Повторить», чтобы смонтировать общую доску.</div>
          <button type="button" class="cs-btn is-primary" data-cs-action="retry-mount-board">Подключить доску</button>
        </div>
      `;
      return;
    }

    const me = getCurrentUser();
    const perms = computeEffectiveBoardPermissions();
    const draft = loadChannelBoardDraft(chId);

    try {
      st.boardController = window.LaconioBoards.mountEmbedded(mountEl, {
        ctx: getCtx(),
        boardData: draft || undefined,
        readOnly: !perms.canDraw && !perms.canEditNodes,
        permissions: perms,
        authorId: me.id,
        authorName: me.name || 'Ведущий',
        authorColor: me.color || '#7b68ee',
        compactMode: st.layout === 'split',
        remoteCursors: st.simCursorsEnabled ? buildInitialSimulatedCursors() : [],
        onBoardChange: (updated) => {
          scheduleSaveChannelBoardDraft(updated);
        },
        onSaveToWorkspace: () => {
          openModal('save');
        },
        onSendToChat: (dataUrl, caption) => {
          sendBoardSnapshotToChat(dataUrl, caption);
        }
      });
      st.boardMountedChannelId = chId;

      // Flush any queued snips
      if (st.pendingSnips.length) {
        const queued = st.pendingSnips.splice(0);
        queued.forEach((item) => {
          if (typeof st.boardController.addScreenCapture === 'function') {
            st.boardController.addScreenCapture(item.dataUrl, item.meta);
          } else if (typeof st.boardController.addImageLayer === 'function') {
            st.boardController.addImageLayer(item.dataUrl, item.meta);
          }
        });
      }

      startSimulatedCursorsLoop();
    } catch (err) {
      console.error('[LaconioCallStage] mountEmbedded failed:', err);
      mountEl.innerHTML = `<div style="padding:24px;color:var(--cs-live-red)">Ошибка запуска встроенной доски: ${esc(err && err.message)}</div>`;
    }
  }

  // --------------------------------------------------------------------------
  // Save & Export Call Board Helpers
  // --------------------------------------------------------------------------
  function getCurrentCallBoardData() {
    if (st.boardController && typeof st.boardController.getBoardData === 'function') {
      try {
        const data = st.boardController.getBoardData();
        if (data) return data;
      } catch (_) {}
    }
    if (st.boardDataCache) return st.boardDataCache;
    return loadChannelBoardDraft(st.channel ? st.channel.id : 'vc-default');
  }

  function triggerDownload(href, filename) {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function exportCallBoardPng(scale) {
    if (st.boardController && typeof st.boardController.exportPng === 'function') {
      try {
        const res = await st.boardController.exportPng({ scale: scale || 2, download: false });
        const url = typeof res === 'string' ? res : res && typeof res.dataUrl === 'string' ? res.dataUrl : null;
        if (url && url.startsWith('data:')) {
          triggerDownload(url, `laconio-call-board-${scale || 2}x.png`);
          showStageToast(`Экспорт PNG (${scale || 2}x) завершён`, 'success');
          return url;
        }
        // If controller handled download internally without returning a string
        showStageToast(`Экспорт PNG (${scale || 2}x) выполнен`, 'success');
        return null;
      } catch (err) {
        console.warn('[LaconioCallStage] exportPng fallback:', err);
      }
    }
    const cap = captureStreamComposite(null);
    triggerDownload(cap.dataUrl, `laconio-call-snapshot-${scale || 1}x.png`);
    showStageToast('Экспорт PNG завершён', 'success');
    return cap.dataUrl;
  }

  function exportCallBoardSvg() {
    const data = getCurrentCallBoardData();
    if (st.boardController && typeof st.boardController.exportSvg === 'function') {
      try {
        const svgStr = st.boardController.exportSvg();
        if (svgStr) {
          const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          triggerDownload(url, 'laconio-call-board.svg');
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          showStageToast('Векторный SVG скачан', 'success');
          return;
        }
      } catch (_) {}
    }
    // Clean fallback SVG generator from board data
    const nodes = (data && data.nodes) || [];
    const svgNodes = nodes
      .map((n) => {
        const x = Math.round(n.x || 0);
        const y = Math.round(n.y || 0);
        const w = Math.round(n.w || n.width || 180);
        const h = Math.round(n.h || n.height || 80);
        return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#1e2230" stroke="#7b68ee" stroke-width="1.5"/><text x="${x + 14}" y="${y + 28}" fill="#f1f5f9" font-family="Inter,sans-serif" font-size="13" font-weight="600">${esc(n.title || n.label || n.type || 'Элемент')}</text></g>`;
      })
      .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="900" viewBox="0 0 1400 900"><rect width="100%" height="100%" fill="#11131a"/>${svgNodes}</svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, 'laconio-call-board.svg');
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showStageToast('Векторный SVG скачан', 'success');
  }

  function exportCallBoardJson() {
    const data = getCurrentCallBoardData() || { name: 'Call Board', nodes: [], edges: [], strokes: [] };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `laconio-call-board-${Date.now()}.laconio-board.json`);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showStageToast('JSON-бэкап доски звонка сохранён', 'success');
  }

  async function sendBoardSnapshotToChat(explicitDataUrl, explicitCaption) {
    let dataUrl = explicitDataUrl;
    if (!dataUrl) {
      if (st.boardController && typeof st.boardController.exportPng === 'function') {
        try {
          const res = await st.boardController.exportPng({ scale: 1.5, background: 'theme', download: false });
          const extracted = typeof res === 'string' ? res : res && typeof res.dataUrl === 'string' ? res.dataUrl : null;
          if (extracted && extracted.startsWith('data:')) dataUrl = extracted;
        } catch (_) {}
      }
      if (!dataUrl) dataUrl = captureStreamComposite(null).dataUrl;
    }
    const chName = st.channel ? st.channel.name : 'Звонок';
    const caption = explicitCaption || `Снимок общей доски из звонка «${chName}»`;
    if (window.LaconioApp && typeof window.LaconioApp.postBoardSnapshotToChat === 'function') {
      try {
        window.LaconioApp.postBoardSnapshotToChat(dataUrl, caption);
        showStageToast('Снимок доски отправлен в чат канала!', 'success');
        return true;
      } catch (err) {
        console.warn('[LaconioCallStage] postBoardSnapshotToChat error:', err);
      }
    }
    showStageToast('Снимок подготовлен (чат канала недоступен)', 'warn');
    return false;
  }

  function saveCallBoardToWorkspace(opts) {
    const data = getCurrentCallBoardData();
    if (!data) {
      showStageToast('Нет данных доски для сохранения — откройте общую доску сначала', 'warn');
      return null;
    }
    if (!window.LaconioBoards || typeof window.LaconioBoards.saveExternalBoard !== 'function') {
      showStageToast('Модуль «Связи и Доски» недоступен для сохранения', 'warn');
      return null;
    }
    try {
      const savedRes = window.LaconioBoards.saveExternalBoard(data, {
        name: opts.name,
        tag: opts.tag,
        folder: opts.tag,
        sourceChannelName: st.channel ? st.channel.name : 'Голосовой звонок',
        overwriteId: opts.overwriteId || null
      });
      const savedId = typeof savedRes === 'string' ? savedRes : (savedRes && savedRes.id) || null;
      st.lastSavedBoardId = savedId;
      st.activeModal = null;
      renderModal();
      showStageToast(`Доска «${opts.name}» сохранена в раздел «Связи и Доски»!`, 'success');
      if (opts.openAfterSave) {
        closeStage();
        if (window.LaconioApp && typeof window.LaconioApp.openSpecialView === 'function') {
          window.LaconioApp.openSpecialView('boards-hub');
        }
        if (savedId && window.LaconioBoards && typeof window.LaconioBoards.openBoardById === 'function') {
          setTimeout(() => {
            try { window.LaconioBoards.openBoardById(savedId); } catch (_) {}
          }, 80);
        }
      }
      return savedId;
    } catch (err) {
      console.error('[LaconioCallStage] saveExternalBoard error:', err);
      showStageToast('Не удалось сохранить доску в рабочее пространство', 'warn');
      return null;
    }
  }

  // --------------------------------------------------------------------------
  // Reactions Spawner
  // --------------------------------------------------------------------------
  function spawnReaction(emoji) {
    if (!rootEl) return;
    const layer = rootEl.querySelector('#cs-reactions-stage');
    if (!layer) return;
    const burst = 3;
    for (let i = 0; i < burst; i++) {
      const el = document.createElement('span');
      el.className = 'cs-floating-emoji';
      el.textContent = emoji;
      const leftPct = 18 + Math.random() * 64;
      const drift = Math.round((Math.random() - 0.5) * 90) + 'px';
      el.style.left = leftPct + '%';
      el.style.setProperty('--cs-drift', drift);
      el.style.animationDelay = i * 110 + 'ms';
      layer.appendChild(el);
      setTimeout(() => el.remove(), 2500);
    }
  }

  // --------------------------------------------------------------------------
  // Layout & Shell DOM Construction (Modular — Never Nukes Mounted Board!)
  // --------------------------------------------------------------------------
  function ensureRootElement() {
    rootEl = document.getElementById('call-stage-root');
    if (!rootEl) {
      rootEl = document.createElement('div');
      rootEl.id = 'call-stage-root';
      rootEl.className = 'cs-root hidden';
      rootEl.setAttribute('aria-label', 'Сцена звонка и трансляции');
      document.body.appendChild(rootEl);
    }
    if (!shellCreated) {
      rootEl.innerHTML = `
        <div class="cs-overlay" id="cs-overlay">
          <header class="cs-header" id="cs-header"></header>
          <div class="cs-body layout-focus" id="cs-body">
            <section class="cs-stage-pane" id="cs-stage-pane">
              <div class="cs-viewport" id="cs-viewport"></div>
              <div id="cs-participants-host"></div>
            </section>
            <div class="cs-split-handle" id="cs-split-handle" title="Перетащите для изменения ширины"></div>
            <section class="cs-board-pane" id="cs-board-pane">
              <div class="cs-board-bar" id="cs-board-bar"></div>
              <div id="cs-board-banners"></div>
              <div class="cs-board-mount" id="cs-board-mount"></div>
              <div id="cs-board-corner-host"></div>
            </section>
            <div class="cs-reactions-stage" id="cs-reactions-stage"></div>
            <div class="cs-dock-wrap" id="cs-dock-wrap"></div>
          </div>
          <div class="cs-toast-stack" id="cs-toast-stack"></div>
          <div id="cs-floating-pop-host"></div>
        </div>
        <div id="cs-pip-host"></div>
        <div id="cs-modal-host"></div>
      `;
      shellCreated = true;
      bindGlobalDelegatedHandlers();
      bindSplitResizeHandle();
    }
  }

  function setLayout(newLayout) {
    const valid = ['focus', 'grid', 'split', 'board'];
    st.layout = valid.includes(newLayout) ? newLayout : 'focus';
    if (!rootEl) return;
    const body = rootEl.querySelector('#cs-body');
    if (body) {
      body.className = `cs-body layout-${st.layout}`;
      body.style.setProperty('--cs-split-left', st.splitLeftPct + '%');
    }
    if (st.layout === 'split' || st.layout === 'board') {
      ensureBoardMounted();
    }
    renderHeader();
    renderStageViewport();
    renderParticipants();
    renderBoardBar();
    renderBoardCornerStream();
    renderDock();
    attachMediaStreamsToVideos();
    if (st.streaming && st.streamMeta.source === 'demo') startDemoLoop();
    setTimeout(() => {
      syncAnnotCanvasSize();
      window.dispatchEvent(new Event('resize'));
    }, 60);
  }

  // --------------------------------------------------------------------------
  // Modular Renderers
  // --------------------------------------------------------------------------
  function renderHeader() {
    if (!rootEl) return;
    const hdr = rootEl.querySelector('#cs-header');
    if (!hdr) return;
    const chName = (st.channel && st.channel.name) || 'Голосовой канал';
    const vs = getVoiceStateSafe();
    const timerSec = typeof vs.voiceSeconds === 'number' && vs.voiceSeconds > 0 ? vs.voiceSeconds : st.callSeconds;

    hdr.innerHTML = `
      <div class="cs-header-left">
        <span class="cs-channel-badge" title="${esc(chName)}">
          <span class="cs-channel-dot"></span>
          ${ico('volume', 14)}
          <span>${esc(chName)}</span>
        </span>
        <span class="cs-timer" id="cs-header-timer">${formatTimer(timerSec)}</span>
        <button type="button" class="cs-rtc-pill" data-cs-action="toggle-popover" data-cs-pop="rtc" title="Качество WebRTC соединения">
          <span class="cs-signal-bars"><span></span><span></span><span></span><span></span></span>
          <span class="cs-rtc-mono" id="cs-rtc-ping">${st.rtcPing} ms</span>
          <span>•</span>
          <span class="cs-rtc-mono">${st.rtcBitrate} kbps</span>
        </button>
      </div>

      <div class="cs-header-center" role="tablist" aria-label="Режим сцены">
        <button type="button" class="cs-layout-btn ${st.layout === 'focus' ? 'is-active' : ''}" data-cs-layout="focus">
          ${ico('layoutFocus', 13)} Фокус
        </button>
        <button type="button" class="cs-layout-btn ${st.layout === 'grid' ? 'is-active' : ''}" data-cs-layout="grid">
          ${ico('layoutGrid', 13)} Сетка
        </button>
        <button type="button" class="cs-layout-btn ${st.layout === 'split' ? 'is-active' : ''}" data-cs-layout="split">
          ${ico('layoutSplit', 13)} Сплит: Экран + Доска
        </button>
        <button type="button" class="cs-layout-btn ${st.layout === 'board' ? 'is-active' : ''}" data-cs-layout="board">
          ${ico('board', 13)} Только доска
        </button>
      </div>

      <div class="cs-header-right">
        <button type="button" class="cs-hdr-btn" data-cs-action="toggle-theater" title="Полноэкранный режим">
          ${ico('maximize', 13)} <span>${st.theater ? 'Обычный' : 'Экран'}</span>
        </button>
        <button type="button" class="cs-hdr-btn is-accent" data-cs-action="to-pip" title="Свернуть в мини-окно (PiP)">
          ${ico('pip', 13)} <span>Мини-окно</span>
        </button>
        <button type="button" class="cs-hdr-btn is-icon is-close" data-cs-action="close-stage" title="Закрыть сцену звонка">
          ${ico('x', 15)}
        </button>
      </div>
    `;
  }

  function renderStageViewport() {
    if (!rootEl) return;
    const vp = rootEl.querySelector('#cs-viewport');
    if (!vp) return;

    // In Grid mode without active stream, hide big viewport so grid takes full height
    if (st.layout === 'grid' && !st.streaming) {
      vp.style.display = 'none';
      return;
    }
    vp.style.display = 'flex';

    if (!st.streaming) {
      vp.innerHTML = `
        <div class="cs-empty-stage">
          <div class="cs-empty-icon">${ico('monitor', 26)}</div>
          <h3 class="cs-empty-title">Сцена звонка готова к работе</h3>
          <p class="cs-empty-sub">Запустите трансляцию экрана в 60 FPS (как в Discord Go Live), откройте единую общую доску со схемами и Paint, или посмотрите живую демо-трансляцию CRM.</p>
          <div class="cs-empty-actions">
            <button type="button" class="cs-cta-btn is-primary" data-cs-action="open-golive">
              ${ico('monitor', 15)} Начать трансляцию (Go Live)
            </button>
            <button type="button" class="cs-cta-btn is-green" data-cs-action="quick-demo-stream">
              ${ico('sparkles', 15)} Демо-трансляция CRM
            </button>
            <button type="button" class="cs-cta-btn" data-cs-layout="board">
              ${ico('board', 15)} Открыть общую доску
            </button>
          </div>
        </div>
      `;
      return;
    }

    const viewersCount = Math.max(1, st.participants.length);
    const meta = st.streamMeta;

    const mediaHtml = st.streamHidden
      ? `
        <div class="cs-stream-hidden-cover">
          <div style="opacity:0.65">${ico('eyeOff', 34)}</div>
          <div style="font-size:15px;font-weight:700">Просмотр стрима скрыт</div>
          <div style="font-size:12.5px;color:#9ea6bc">Трансляция «${esc(meta.title)}» продолжается в фоне</div>
          <button type="button" class="cs-cta-btn is-primary" data-cs-action="toggle-hide-stream">${ico('eye', 14)} Смотреть стрим</button>
        </div>
      `
      : meta.source === 'demo'
      ? `<canvas class="cs-stream-canvas" width="1280" height="720" data-cs-demo-mirror="1"></canvas>`
      : `<video class="cs-stream-video" autoplay playsinline data-cs-stream-video="1"></video>`;

    const annotBarHtml = st.annotActive
      ? `
        <div class="cs-annot-toolbar" data-cs-stop="1">
          <button type="button" class="cs-annot-btn ${st.annotTool === 'brush' ? 'is-active' : ''}" data-cs-annot-tool="brush">${ico('pen', 12)} Кисть</button>
          <button type="button" class="cs-annot-btn ${st.annotTool === 'highlighter' ? 'is-active' : ''}" data-cs-annot-tool="highlighter">Маркер</button>
          <button type="button" class="cs-annot-btn ${st.annotTool === 'arrow' ? 'is-active' : ''}" data-cs-annot-tool="arrow">${ico('arrowUpRight', 12)} Стрелка</button>
          <button type="button" class="cs-annot-btn ${st.annotTool === 'laser' ? 'is-active' : ''}" data-cs-annot-tool="laser">Лазер</button>
          <button type="button" class="cs-annot-btn ${st.annotTool === 'text' ? 'is-active' : ''}" data-cs-annot-tool="text">Текст</button>
          <span class="cs-annot-sep"></span>
          ${ANNOT_COLORS.map((col) => `<button type="button" class="cs-color-dot ${st.annotColor === col ? 'is-active' : ''}" style="background:${col}" data-cs-annot-color="${col}" title="Цвет ${col}"></button>`).join('')}
          <span class="cs-annot-sep"></span>
          <button type="button" class="cs-annot-btn" data-cs-action="annot-undo" title="Отменить">${ico('undo', 12)}</button>
          <button type="button" class="cs-annot-btn" data-cs-action="annot-clear" title="Очистить">${ico('trash', 12)}</button>
          <span class="cs-annot-sep"></span>
          <button type="button" class="cs-annot-btn is-capture" data-cs-action="capture-frame-to-board">${ico('camera', 12)} Снять кадр на доску</button>
          <button type="button" class="cs-annot-btn is-capture" data-cs-action="start-snip">${ico('scissors', 12)} Вырезать область</button>
        </div>
      `
      : '';

    const snipOverlayHtml = st.snipActive
      ? `
        <div class="cs-snip-overlay" id="cs-snip-overlay">
          <div class="cs-snip-hint">
            ${ico('scissors', 13)} Протяните рамку по экрану для вырезки на доску
            <button type="button" class="cs-hud-btn" style="height:22px;padding:0 8px" data-cs-action="cancel-snip">Отмена</button>
          </div>
          <div class="cs-snip-box" id="cs-snip-box" style="display:none"><span class="cs-snip-dims" id="cs-snip-dims"></span></div>
        </div>
      `
      : '';

    const demoSceneBtns =
      meta.source === 'demo' && !st.streamHidden
        ? `
          <div class="cs-hud-group">
            <span class="cs-hud-chip" style="opacity:0.85">Демо-сцена:</span>
            <button type="button" class="cs-hud-btn ${meta.demoScene === 'dashboard' ? 'is-active' : ''}" data-cs-demo-scene="dashboard">Дашборд CRM</button>
            <button type="button" class="cs-hud-btn ${meta.demoScene === 'code' ? 'is-active' : ''}" data-cs-demo-scene="code">Код и MCP</button>
            <button type="button" class="cs-hud-btn ${meta.demoScene === 'presentation' ? 'is-active' : ''}" data-cs-demo-scene="presentation">Презентация</button>
          </div>
        `
        : '<div></div>';

    vp.innerHTML = `
      <div class="cs-stream-media-wrap ${st.streamFitFill ? 'is-fill' : ''}" id="cs-stream-media-wrap">
        ${mediaHtml}
        <canvas class="cs-annot-canvas ${st.annotActive ? 'is-active' : ''}" id="cs-annot-canvas"></canvas>
      </div>

      <div class="cs-stream-hud-top">
        <div class="cs-hud-group">
          <span class="cs-live-pill"><span class="cs-live-dot"></span> В ЭФИРЕ • LIVE</span>
          <span class="cs-hud-chip">${esc(meta.resolution)} • ${esc(meta.fps)} FPS</span>
          <span class="cs-hud-chip" title="${esc(meta.title)}">${esc(meta.title)}</span>
          <button type="button" class="cs-hud-btn" data-cs-action="toggle-popover" data-cs-pop="viewers" title="Кто смотрит трансляцию">
            ${ico('users', 13)} ${viewersCount} смотрят
          </button>
        </div>
        <div class="cs-hud-group">
          <span class="cs-hud-chip" title="Громкость стрима">
            ${ico('volume', 12)}
            <input type="range" class="cs-volume-slider" min="0" max="100" value="${st.streamVolume}" data-cs-stream-vol="1" />
          </span>
          <button type="button" class="cs-hud-btn" data-cs-action="toggle-fit" title="Вписать / Заполнить">
            ${st.streamFitFill ? 'Вписать' : 'Заполнить'}
          </button>
          <button type="button" class="cs-hud-btn" data-cs-action="toggle-hide-stream">
            ${st.streamHidden ? ico('eye', 12) + ' Смотреть' : ico('eyeOff', 12) + ' Скрыть'}
          </button>
          <button type="button" class="cs-hud-btn" data-cs-action="open-golive">Сменить источник</button>
          <button type="button" class="cs-hud-btn is-danger" data-cs-action="stop-stream">Стоп</button>
        </div>
      </div>

      ${annotBarHtml}

      <div class="cs-stream-hud-bottom">
        ${demoSceneBtns}
        <div class="cs-hud-group">
          <button type="button" class="cs-hud-btn" data-cs-action="capture-frame-to-board" title="Снять текущий кадр на общую доску">
            ${ico('camera', 12)} Кадр на доску
          </button>
          <button type="button" class="cs-hud-btn" data-cs-action="start-snip" title="Вырезать прямоугольную область экрана на доску">
            ${ico('scissors', 12)} Вырезать область
          </button>
        </div>
      </div>

      ${snipOverlayHtml}
    `;

    const annotCanvas = getAnnotCanvas();
    if (annotCanvas) {
      bindAnnotationPointerEvents(annotCanvas);
      setTimeout(() => syncAnnotCanvasSize(), 30);
    }

    if (st.snipActive) {
      bindSnipOverlayHandlers();
    }

    attachMediaStreamsToVideos();
    if (meta.source === 'demo') renderDemoFrame(performance.now());
  }

  function bindSnipOverlayHandlers() {
    const overlay = rootEl && rootEl.querySelector('#cs-snip-overlay');
    const box = rootEl && rootEl.querySelector('#cs-snip-box');
    const dims = rootEl && rootEl.querySelector('#cs-snip-dims');
    if (!overlay || !box) return;

    let dragging = false;
    let startX = 0;
    let startY = 0;

    overlay.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      e.preventDefault();
      const rect = overlay.getBoundingClientRect();
      dragging = true;
      startX = e.clientX - rect.left;
      startY = e.clientY - rect.top;
      box.style.display = 'block';
      box.style.left = startX + 'px';
      box.style.top = startY + 'px';
      box.style.width = '0px';
      box.style.height = '0px';
      try {
        if (typeof overlay.setPointerCapture === 'function') overlay.setPointerCapture(e.pointerId);
      } catch (_) {}
    });

    overlay.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const rect = overlay.getBoundingClientRect();
      const curX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
      const curY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
      const x = Math.min(startX, curX);
      const y = Math.min(startY, curY);
      const w = Math.abs(curX - startX);
      const h = Math.abs(curY - startY);
      box.style.left = x + 'px';
      box.style.top = y + 'px';
      box.style.width = w + 'px';
      box.style.height = h + 'px';
      if (dims) dims.textContent = `${Math.round(w)} × ${Math.round(h)} px`;
      st.snipRect = {
        x: x / Math.max(1, rect.width),
        y: y / Math.max(1, rect.height),
        w: w / Math.max(1, rect.width),
        h: h / Math.max(1, rect.height)
      };
    });

    const endSnip = () => {
      if (!dragging) return;
      dragging = false;
      const crop = st.snipRect;
      st.snipActive = false;
      st.snipRect = null;
      renderStageViewport();
      if (crop && crop.w > 0.03 && crop.h > 0.03) {
        sendCaptureToCallBoard(crop);
      } else {
        showStageToast('Выделена слишком маленькая область — попробуйте ещё раз', 'warn');
      }
    };
    overlay.addEventListener('pointerup', endSnip);
    overlay.addEventListener('pointercancel', endSnip);
  }

  function renderParticipants() {
    if (!rootEl) return;
    const host = rootEl.querySelector('#cs-participants-host');
    if (!host) return;
    const vs = getVoiceStateSafe();
    const cls = st.layout === 'grid' ? 'cs-participants-grid' : 'cs-participants-strip';

    host.className = cls;
    host.innerHTML = st.participants
      .map((p) => {
        const isMuted = p.isMe ? !!vs.voiceMuted : !!p.muted;
        const isDeaf = p.isMe ? !!vs.voiceDeafened : !!p.deafened;
        const isSpeaking = !isMuted && !isDeaf && st.activeSpeakerId === p.id;
        const isLiveStreamer = st.streaming && st.streamMeta.streamerId === p.id;
        const avatarInner = p.avatarUrl
          ? `<img src="${esc(p.avatarUrl)}" alt="${esc(p.name)}" />`
          : esc(initials(p.name));

        return `
          <div class="cs-p-tile ${isSpeaking ? 'is-speaking' : ''}">
            ${p.isMe && st.cameraOn && st.cameraStream ? `<video class="cs-self-cam-video" autoplay muted playsinline data-cs-cam-video="1"></video>` : ''}
            <div class="cs-p-badges">
              <div style="display:flex;gap:4px">
                ${p.isHost ? `<span class="cs-p-tag is-host">Ведущий</span>` : ''}
                ${isLiveStreamer ? `<span class="cs-p-tag is-live">LIVE</span>` : ''}
              </div>
              <div class="cs-p-status-icons">
                ${isMuted ? `<span class="cs-p-status-ico" title="Микрофон выкл.">${ico('mic-off', 11)}</span>` : ''}
                ${isDeaf ? `<span class="cs-p-status-ico" title="Звук выкл.">${ico('headphones-off', 11)}</span>` : ''}
              </div>
            </div>
            <div class="cs-p-avatar" style="background:${esc(p.color || '#7b68ee')}">${avatarInner}</div>
            <div class="cs-p-name">${esc(p.name)}${p.isMe ? ' (Вы)' : ''}</div>
            <div class="cs-p-role">${esc(p.role)}</div>
            <div class="cs-p-hover-actions">
              ${!p.isMe ? `<button type="button" class="cs-p-act-btn" data-cs-sim-stream="${esc(p.id)}" title="Симулировать стрим этого участника">Стрим</button>` : ''}
              <button type="button" class="cs-p-act-btn" data-cs-action="open-access" title="Права на доске">Права</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderBoardBar() {
    if (!rootEl) return;
    const bar = rootEl.querySelector('#cs-board-bar');
    const banners = rootEl.querySelector('#cs-board-banners');
    if (!bar) return;

    const modeMeta = ACCESS_MODE_META[st.access.mode] || ACCESS_MODE_META['all-edit'];
    const restricted = st.access.mode !== 'all-edit' || st.access.flags.lockBackground;

    bar.innerHTML = `
      <div class="cs-board-bar-left">
        <span class="cs-board-title-pill">${ico('board', 14)} Общая доска звонка</span>
        <button type="button" class="cs-access-pill ${restricted ? 'is-restricted' : ''}" data-cs-action="open-access" title="Настройка доступа к доске и трансляции">
          ${ico('shield', 12)} <span>${esc(modeMeta.short)}</span>
        </button>
      </div>
      <div class="cs-board-bar-right">
        <button type="button" class="cs-mini-btn ${st.simCursorsEnabled ? 'is-active' : ''}" data-cs-action="toggle-sim-cursors" title="Показать живые курсоры участников звонка">
          ${ico('cursor', 12)} <span>Курсоры (${st.simCursorsEnabled ? 'вкл' : 'выкл'})</span>
        </button>
        ${
          st.streaming
            ? `<button type="button" class="cs-mini-btn" data-cs-action="capture-frame-to-board" title="Вставить текущий кадр экрана на доску">${ico('camera', 12)} Кадр</button>`
            : ''
        }
        <button type="button" class="cs-mini-btn is-primary" data-cs-action="open-save-board" title="Сохранить доску в «Связи и Доски» или экспортировать">
          ${ico('save', 12)} <span>Сохранить</span>
        </button>
      </div>
    `;

    if (banners) {
      let html = '';
      if (st.access.previewAs) {
        const previewText =
          st.access.previewAs === 'view'
            ? 'Предпросмотр: Только просмотр (участник не может рисовать и менять схему)'
            : st.access.previewAs === 'draw'
            ? 'Предпросмотр: Только рисование (участник рисует поверх заблокированной схемы)'
            : `Предпросмотр роли участника по текущим правилам (${modeMeta.short})`;
        html += `
          <div class="cs-board-banner is-preview">
            <span>${ico('eye', 13)} <strong>${esc(previewText)}</strong></span>
            <button type="button" class="cs-mini-btn" data-cs-action="exit-preview-access">Вернуться к правам ведущего</button>
          </div>
        `;
      }
      if (st.pendingDrawRequest) {
        html += `
          <div class="cs-board-banner is-request">
            <span><strong>${esc(st.pendingDrawRequest.userName)}</strong> запрашивает маркер для рисования на доске</span>
            <div style="display:flex;gap:6px">
              <button type="button" class="cs-mini-btn is-primary" data-cs-action="approve-draw-req">Выдать маркер</button>
              <button type="button" class="cs-mini-btn" data-cs-action="deny-draw-req">Отклонить</button>
            </div>
          </div>
        `;
      }
      banners.innerHTML = html;
    }
  }

  function renderBoardCornerStream() {
    if (!rootEl) return;
    const host = rootEl.querySelector('#cs-board-corner-host');
    if (!host) return;
    if (st.layout !== 'board' || !st.streaming) {
      host.innerHTML = '';
      return;
    }
    const posStyle = st.cornerPos ? `left:${st.cornerPos.left}px;top:${st.cornerPos.top}px;right:auto;` : '';
    const media =
      st.streamMeta.source === 'demo'
        ? `<canvas width="640" height="360" data-cs-demo-mirror="1"></canvas>`
        : `<video autoplay playsinline muted data-cs-stream-video="1"></video>`;
    host.innerHTML = `
      <div class="cs-board-corner-stream" id="cs-board-corner-card" style="${posStyle}">
        <div class="cs-board-corner-head" id="cs-board-corner-drag">
          <span style="display:inline-flex;align-items:center;gap:5px"><span class="cs-live-dot" style="background:#ef4444"></span> ${esc(st.streamMeta.title)}</span>
          <span style="opacity:0.7">${esc(st.streamMeta.resolution)}</span>
        </div>
        <div class="cs-board-corner-video">${media}</div>
        <div class="cs-board-corner-actions">
          <button type="button" data-cs-action="capture-frame-to-board">Кадр на доску</button>
          <button type="button" data-cs-action="start-snip">Вырезать</button>
          <button type="button" data-cs-layout="split">Сплит</button>
        </div>
      </div>
    `;
    const card = host.querySelector('#cs-board-corner-card');
    const handle = host.querySelector('#cs-board-corner-drag');
    if (card && handle) makeDraggable(card, handle, (pos) => { st.cornerPos = pos; });
    attachMediaStreamsToVideos();
  }

  function renderDock() {
    if (!rootEl) return;
    const wrap = rootEl.querySelector('#cs-dock-wrap');
    if (!wrap) return;
    const vs = getVoiceStateSafe();
    const isBoardVisible = st.layout === 'split' || st.layout === 'board';

    let popoverHtml = '';
    if (st.activePopover === 'reactions') {
      popoverHtml = `
        <div class="cs-popover cs-reactions-pop" data-cs-stop="1">
          ${REACTION_EMOJIS.map((em) => `<button type="button" class="cs-react-btn" data-cs-react="${em}" title="Реакция ${em}">${em}</button>`).join('')}
        </div>
      `;
    } else if (st.activePopover === 'screen-menu') {
      popoverHtml = `
        <div class="cs-popover cs-menu-pop" data-cs-stop="1">
          <div class="cs-menu-title">Управление трансляцией</div>
          <button type="button" class="cs-menu-item" data-cs-action="open-golive"><span>Настройки качества / Источник</span><span>${esc(st.streamMeta.resolution)}</span></button>
          <button type="button" class="cs-menu-item" data-cs-action="quick-demo-stream"><span>Демо-трансляция CRM (60 FPS)</span><span>⚡</span></button>
          <button type="button" class="cs-menu-item" data-cs-action="capture-frame-to-board"><span>Снять кадр на доску</span><span>📸</span></button>
          <button type="button" class="cs-menu-item" data-cs-action="start-snip"><span>Вырезать область экрана</span><span>✂️</span></button>
          ${st.streaming ? `<button type="button" class="cs-menu-item is-danger" data-cs-action="stop-stream"><span>Остановить трансляцию</span><span>✕</span></button>` : ''}
        </div>
      `;
    }

    wrap.innerHTML = `
      ${popoverHtml}
      <div class="cs-dock" role="toolbar" aria-label="Панель управления звонком">
        <button type="button" class="cs-dock-btn is-icon-only ${vs.voiceMuted ? 'is-off' : ''}" data-cs-action="toggle-mute" title="${vs.voiceMuted ? 'Включить микрофон' : 'Выключить микрофон'}">
          ${ico(vs.voiceMuted ? 'mic-off' : 'mic', 17)}
        </button>
        <button type="button" class="cs-dock-btn is-icon-only ${vs.voiceDeafened ? 'is-off' : ''}" data-cs-action="toggle-deafen" title="${vs.voiceDeafened ? 'Включить звук' : 'Выключить звук'}">
          ${ico(vs.voiceDeafened ? 'headphones-off' : 'headphones', 17)}
        </button>
        <button type="button" class="cs-dock-btn is-icon-only ${st.cameraOn ? 'is-on' : ''}" data-cs-action="toggle-camera" title="${st.cameraOn ? 'Выключить камеру' : 'Включить камеру'}">
          ${ico(st.cameraOn ? 'video' : 'video-off', 17)}
        </button>

        <span class="cs-dock-sep"></span>

        <div class="cs-dock-split">
          <button type="button" class="cs-dock-btn ${st.streaming ? 'is-on' : ''}" data-cs-action="dock-screen-main" title="Трансляция экрана (Go Live)">
            ${ico('monitor', 16)} <span>${st.streaming ? 'В эфире' : 'Экран'}</span>
          </button>
          <button type="button" class="cs-dock-btn cs-dock-caret ${st.streaming ? 'is-on' : ''}" data-cs-action="toggle-popover" data-cs-pop="screen-menu" title="Параметры стрима">
            ${ico('chevronDown', 13)}
          </button>
        </div>

        <button type="button" class="cs-dock-btn ${st.annotActive ? 'is-active' : ''}" data-cs-action="toggle-annot" title="Рисовать пометки поверх экрана">
          ${ico('pen', 15)} <span>Поверх экрана</span>
        </button>

        <button type="button" class="cs-dock-btn ${st.snipActive ? 'is-active' : ''}" data-cs-action="start-snip" title="Вырезать область экрана прямо на доску">
          ${ico('scissors', 15)} <span>Вырезать на доску</span>
        </button>

        <button type="button" class="cs-dock-btn ${isBoardVisible ? 'is-active' : ''}" data-cs-action="toggle-board" title="Открыть / скрыть общую доску звонка">
          ${ico('board', 15)} <span>Общая доска</span>
        </button>

        <span class="cs-dock-sep"></span>

        <button type="button" class="cs-dock-btn is-icon-only ${st.activePopover === 'reactions' ? 'is-active' : ''}" data-cs-action="toggle-popover" data-cs-pop="reactions" title="Быстрые реакции">
          ${ico('smile', 17)}
        </button>

        <button type="button" class="cs-dock-btn is-icon-only ${st.activeModal === 'access' ? 'is-active' : ''}" data-cs-action="open-access" title="Настройка доступа к доске и трансляции">
          ${ico('shield', 17)}
        </button>

        ${
          isBoardVisible
            ? `<button type="button" class="cs-dock-btn is-icon-only" data-cs-action="open-save-board" title="Сохранить доску звонка">${ico('save', 16)}</button>`
            : ''
        }

        <span class="cs-dock-sep"></span>

        <button type="button" class="cs-dock-btn is-hangup" data-cs-action="hangup" title="Завершить звонок">
          ${ico('phoneOff', 16)} <span>Выйти</span>
        </button>
      </div>
    `;
  }

  function renderFloatingPopover() {
    if (!rootEl) return;
    const host = rootEl.querySelector('#cs-floating-pop-host');
    if (!host) return;

    if (st.activePopover === 'viewers') {
      host.innerHTML = `
        <div class="cs-floating-pop-anchor" style="top:102px;left:24px" data-cs-stop="1">
          <div class="cs-popover cs-menu-pop">
            <div class="cs-menu-title">Смотрят трансляцию (${st.participants.length})</div>
            ${st.participants
              .map(
                (p) => `
              <div class="cs-menu-item" style="cursor:default">
                <span style="display:inline-flex;align-items:center;gap:8px">
                  <span style="width:22px;height:22px;border-radius:50%;background:${esc(p.color)};color:#fff;font-size:10px;font-weight:700;display:inline-flex;align-items:center;justify-content:center">${esc(initials(p.name))}</span>
                  <span>${esc(p.name)}</span>
                </span>
                <span style="font-size:11px;color:var(--cs-green)">● LIVE</span>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `;
    } else if (st.activePopover === 'rtc') {
      host.innerHTML = `
        <div class="cs-floating-pop-anchor" style="top:56px;left:220px" data-cs-stop="1">
          <div class="cs-popover cs-menu-pop">
            <div class="cs-menu-title">Диагностика WebRTC</div>
            <div class="cs-menu-item" style="cursor:default"><span>Задержка (Ping)</span><strong class="cs-rtc-mono">${st.rtcPing} ms</strong></div>
            <div class="cs-menu-item" style="cursor:default"><span>Битрейт</span><strong class="cs-rtc-mono">${st.rtcBitrate} kbps</strong></div>
            <div class="cs-menu-item" style="cursor:default"><span>Кодек видео / аудио</span><strong class="cs-rtc-mono">VP9 / Opus</strong></div>
            <div class="cs-menu-item" style="cursor:default"><span>Потеря пакетов</span><strong style="color:var(--cs-green)">0.0%</strong></div>
            <div class="cs-menu-item" style="cursor:default"><span>Регион медиа-сервера</span><span>Frankfurt-EU</span></div>
          </div>
        </div>
      `;
    } else {
      host.innerHTML = '';
    }
  }

  // --------------------------------------------------------------------------
  // Modals: Go Live, Granular Access Control, Save Call Board
  // --------------------------------------------------------------------------
  function openModal(name) {
    st.activePopover = null;
    st.activeModal = name;
    renderDock();
    renderFloatingPopover();
    renderModal();
    if (name === 'golive') {
      startDemoLoop();
      renderDemoFrame(performance.now());
    }
  }

  function renderModal() {
    if (!rootEl) return;
    const host = rootEl.querySelector('#cs-modal-host');
    if (!host) return;
    if (!st.activeModal) {
      host.innerHTML = '';
      if (!st.streaming || st.streamMeta.source !== 'demo') stopDemoLoop();
      return;
    }

    if (st.activeModal === 'golive') {
      const cfg = st.goLiveConfig;
      const ctx = getCtx();
      const roles = ctx.roles || [];

      host.innerHTML = `
        <div class="cs-modal-backdrop" data-cs-backdrop="1">
          <div class="cs-modal is-wide" role="dialog" aria-label="Настройка трансляции Go Live">
            <div class="cs-modal-head">
              <div class="cs-modal-title-wrap">
                <span class="cs-modal-ico">${ico('monitor', 18)}</span>
                <div>
                  <h3 class="cs-modal-title">Начать трансляцию (Go Live)</h3>
                  <div class="cs-modal-sub">Выберите источник, качество и видимость трансляции для канала «${esc((st.channel && st.channel.name) || 'Голос')}»</div>
                </div>
              </div>
              <button type="button" class="cs-hdr-btn is-icon" data-cs-action="close-modal">${ico('x', 15)}</button>
            </div>

            <div class="cs-modal-body">
              <div class="cs-source-tabs">
                <button type="button" class="cs-source-card ${cfg.source === 'screen' ? 'is-selected' : ''}" data-cs-gl-source="screen">
                  ${ico('monitor', 18)}
                  <span class="cs-source-card-title">Весь экран / Окно</span>
                  <span class="cs-source-card-sub">Системный захват окна или монитора через WebRTC</span>
                </button>
                <button type="button" class="cs-source-card ${cfg.source === 'camera' ? 'is-selected' : ''}" data-cs-gl-source="camera">
                  ${ico('video', 18)}
                  <span class="cs-source-card-title">Камера</span>
                  <span class="cs-source-card-sub">Видеопоток веб-камеры высокой чёткости</span>
                </button>
                <button type="button" class="cs-source-card ${cfg.source === 'demo' ? 'is-selected' : ''}" data-cs-gl-source="demo">
                  ${ico('sparkles', 18)}
                  <span class="cs-source-card-title">Демо-трансляция CRM</span>
                  <span class="cs-source-card-sub">Интерактивный стрим 60 FPS для мгновенного теста всех фич</span>
                </button>
              </div>

              <div class="cs-golive-preview">
                <canvas width="640" height="360" data-cs-demo-mirror="1"></canvas>
                <span class="cs-golive-preview-badge">
                  ${cfg.source === 'demo' ? 'Предпросмотр: Демо-трансляция CRM' : cfg.source === 'screen' ? 'Готов к системному захвату экрана (с авто-фолбэком в Демо)' : 'Готов к захвату камеры'}
                  • ${esc(cfg.resolution)} @ ${esc(cfg.fps)} FPS
                </span>
              </div>

              ${
                cfg.source === 'demo'
                  ? `
                <div class="cs-field">
                  <span class="cs-label">Сцена демо-трансляции</span>
                  <div class="cs-seg-group">
                    <button type="button" class="cs-seg-btn ${cfg.demoScene === 'dashboard' ? 'is-active' : ''}" data-cs-gl-demo="dashboard">Дашборд CRM</button>
                    <button type="button" class="cs-seg-btn ${cfg.demoScene === 'code' ? 'is-active' : ''}" data-cs-gl-demo="code">Код и MCP логи</button>
                    <button type="button" class="cs-seg-btn ${cfg.demoScene === 'presentation' ? 'is-active' : ''}" data-cs-gl-demo="presentation">Презентация Q2</button>
                  </div>
                </div>
              `
                  : ''
              }

              <div class="cs-form-grid">
                <div class="cs-field">
                  <span class="cs-label">Разрешение</span>
                  <div class="cs-seg-group">
                    <button type="button" class="cs-seg-btn ${cfg.resolution === '720p' ? 'is-active' : ''}" data-cs-gl-res="720p">720p</button>
                    <button type="button" class="cs-seg-btn ${cfg.resolution === '1080p' ? 'is-active' : ''}" data-cs-gl-res="1080p">1080p</button>
                    <button type="button" class="cs-seg-btn ${cfg.resolution === '1440p' ? 'is-active' : ''}" data-cs-gl-res="1440p">1440p Source</button>
                  </div>
                </div>

                <div class="cs-field">
                  <span class="cs-label">Частота кадров (FPS)</span>
                  <div class="cs-seg-group">
                    <button type="button" class="cs-seg-btn ${Number(cfg.fps) === 15 ? 'is-active' : ''}" data-cs-gl-fps="15">15 FPS</button>
                    <button type="button" class="cs-seg-btn ${Number(cfg.fps) === 30 ? 'is-active' : ''}" data-cs-gl-fps="30">30 FPS</button>
                    <button type="button" class="cs-seg-btn ${Number(cfg.fps) === 60 ? 'is-active' : ''}" data-cs-gl-fps="60">60 FPS</button>
                  </div>
                </div>

                <div class="cs-field">
                  <span class="cs-label">Название трансляции</span>
                  <input type="text" class="cs-input" id="cs-gl-title" value="${esc(cfg.title)}" placeholder="Например: Обзор спринта и доски" />
                </div>

                <div class="cs-field">
                  <span class="cs-label">Оптимизация кодека</span>
                  <div class="cs-seg-group">
                    <button type="button" class="cs-seg-btn ${cfg.optimize === 'smooth' ? 'is-active' : ''}" data-cs-gl-opt="smooth">Плавность видео</button>
                    <button type="button" class="cs-seg-btn ${cfg.optimize === 'clarity' ? 'is-active' : ''}" data-cs-gl-opt="clarity">Чёткость текста</button>
                  </div>
                </div>
              </div>

              <div class="cs-switch-row">
                <div class="cs-switch-info">
                  <span class="cs-switch-title">Передавать звук системы</span>
                  <span class="cs-switch-desc">Звук приложения или вкладки браузера в стерео Opus 48 kHz</span>
                </div>
                <button type="button" class="cs-toggle ${cfg.audio ? 'is-on' : ''}" data-cs-gl-toggle="audio" aria-pressed="${cfg.audio}"></button>
              </div>

              <div class="cs-field">
                <span class="cs-label">Видимость трансляции</span>
                <div class="cs-seg-group">
                  <button type="button" class="cs-seg-btn ${cfg.visibility === 'all' ? 'is-active' : ''}" data-cs-gl-vis="all">Все в канале</button>
                  <button type="button" class="cs-seg-btn ${cfg.visibility === 'roles' ? 'is-active' : ''}" data-cs-gl-vis="roles">Только выбранные роли</button>
                </div>
                ${
                  cfg.visibility === 'roles' && roles.length
                    ? `<div class="cs-perm-table" style="margin-top:6px">
                        ${roles
                          .map((r) => {
                            const checked = cfg.allowedRoleIds.includes(r.id);
                            return `<label class="cs-perm-row" style="cursor:pointer">
                              <span class="cs-perm-row-left"><span class="cs-role-dot" style="background:${esc(r.color || '#7b68ee')}"></span>${esc(r.name)}</span>
                              <input type="checkbox" ${checked ? 'checked' : ''} data-cs-gl-role="${esc(r.id)}" />
                            </label>`;
                          })
                          .join('')}
                      </div>`
                    : ''
                }
              </div>
            </div>

            <div class="cs-modal-foot">
              <button type="button" class="cs-btn" data-cs-action="close-modal">Отмена</button>
              <button type="button" class="cs-btn is-primary" data-cs-action="start-golive">
                ${ico('monitor', 15)} Начать трансляцию
              </button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    if (st.activeModal === 'access') {
      const ctx = getCtx();
      const roles = ctx.roles || [];
      const acc = st.access;

      const roleRowsHtml =
        acc.mode === 'by-roles'
          ? `
            <div class="cs-field">
              <span class="cs-label">Права по ролям CRM (RBAC)</span>
              <div class="cs-perm-table">
                ${
                  roles.length
                    ? roles
                        .map((r) => {
                          const lvl = acc.roleAccess[r.id] || 'draw';
                          return `
                            <div class="cs-perm-row">
                              <span class="cs-perm-row-left">
                                <span class="cs-role-dot" style="background:${esc(r.color || '#7b68ee')}"></span>
                                <span>${esc(r.name)}</span>
                              </span>
                              <select class="cs-select" style="height:29px" data-cs-role-level="${esc(r.id)}">
                                ${Object.keys(LEVEL_LABELS)
                                  .map((k) => `<option value="${k}" ${lvl === k ? 'selected' : ''}>${LEVEL_LABELS[k]}</option>`)
                                  .join('')}
                              </select>
                            </div>
                          `;
                        })
                        .join('')
                    : `<div style="font-size:12px;color:var(--cs-text-muted)">Роли не найдены в контексте</div>`
                }
              </div>
            </div>
          `
          : '';

      const userRowsHtml =
        acc.mode === 'per-user'
          ? `
            <div class="cs-field">
              <span class="cs-label">Индивидуальные права участников звонка</span>
              <div class="cs-perm-table">
                ${st.participants
                  .map((p) => {
                    const lvl = p.isHost ? 'edit' : acc.userAccess[p.id] || 'draw';
                    return `
                      <div class="cs-perm-row">
                        <span class="cs-perm-row-left">
                          <span style="width:22px;height:22px;border-radius:50%;background:${esc(p.color)};color:#fff;font-size:10px;font-weight:700;display:inline-flex;align-items:center;justify-content:center">${esc(initials(p.name))}</span>
                          <span>${esc(p.name)}</span>
                          ${p.isHost ? `<span class="cs-p-tag is-host">Ведущий</span>` : ''}
                        </span>
                        ${
                          p.isHost
                            ? `<span style="font-size:11.5px;color:var(--cs-text-muted)">Полный контроль</span>`
                            : `<select class="cs-select" style="height:29px" data-cs-user-level="${esc(p.id)}">
                                ${Object.keys(LEVEL_LABELS)
                                  .map((k) => `<option value="${k}" ${lvl === k ? 'selected' : ''}>${LEVEL_LABELS[k]}</option>`)
                                  .join('')}
                              </select>`
                        }
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          `
          : '';

      const hostOnlyHtml =
        acc.mode === 'host-only'
          ? `
            <div class="cs-field">
              <span class="cs-label">Управление маркером (режим презентации)</span>
              <div class="cs-perm-table">
                ${st.participants
                  .filter((p) => !p.isHost)
                  .map((p) => {
                    const granted = acc.hostGrantedMarkers.includes(p.id);
                    return `
                      <div class="cs-perm-row">
                        <span class="cs-perm-row-left">
                          <span class="cs-role-dot" style="background:${esc(p.color)}"></span>
                          <span>${esc(p.name)}</span>
                        </span>
                        <button type="button" class="cs-mini-btn ${granted ? 'is-primary' : ''}" data-cs-grant-marker="${esc(p.id)}">
                          ${granted ? '✓ Маркер выдан' : 'Выдать маркер участнику'}
                        </button>
                      </div>
                    `;
                  })
                  .join('')}
                <div style="padding-top:4px">
                  <button type="button" class="cs-mini-btn" data-cs-action="sim-draw-request">
                    ✦ Симулировать запрос участника на рисование
                  </button>
                </div>
              </div>
            </div>
          `
          : '';

      host.innerHTML = `
        <div class="cs-modal-backdrop" data-cs-backdrop="1">
          <div class="cs-modal is-wide" role="dialog" aria-label="Настройка доступа к доске и трансляции">
            <div class="cs-modal-head">
              <div class="cs-modal-title-wrap">
                <span class="cs-modal-ico">${ico('shield', 18)}</span>
                <div>
                  <h3 class="cs-modal-title">Настройка доступа к доске и трансляции</h3>
                  <div class="cs-modal-sub">Гибкое управление правами редактирования, рисования и модерации в реальном времени</div>
                </div>
              </div>
              <button type="button" class="cs-hdr-btn is-icon" data-cs-action="close-modal">${ico('x', 15)}</button>
            </div>

            <div class="cs-modal-body">
              <div class="cs-field">
                <span class="cs-label">Режим доступа участников</span>
                <div class="cs-preset-list">
                  ${Object.keys(ACCESS_MODE_META)
                    .map((key) => {
                      const m = ACCESS_MODE_META[key];
                      const sel = acc.mode === key;
                      return `
                        <button type="button" class="cs-preset-item ${sel ? 'is-selected' : ''}" data-cs-access-mode="${key}">
                          <div>
                            <div class="cs-switch-title">${esc(m.label)}</div>
                            <div class="cs-switch-desc">${esc(m.desc)}</div>
                          </div>
                          <span class="cs-preset-radio"></span>
                        </button>
                      `;
                    })
                    .join('')}
                </div>
              </div>

              ${roleRowsHtml}
              ${userRowsHtml}
              ${hostOnlyHtml}

              <div class="cs-field">
                <span class="cs-label">Детальные переключатели прав</span>
                <div style="display:flex;flex-direction:column;gap:6px">
                  <div class="cs-switch-row">
                    <div class="cs-switch-info">
                      <span class="cs-switch-title">Разрешить загрузку файлов и изображений</span>
                      <span class="cs-switch-desc">Участники могут перетаскивать картинки и документы на доску</span>
                    </div>
                    <button type="button" class="cs-toggle ${acc.flags.canUploadFiles ? 'is-on' : ''}" data-cs-access-flag="canUploadFiles"></button>
                  </div>
                  <div class="cs-switch-row">
                    <div class="cs-switch-info">
                      <span class="cs-switch-title">Разрешить экспорт и сохранение участникам</span>
                      <span class="cs-switch-desc">Скачивание PNG/SVG/JSON и сохранение копии доски</span>
                    </div>
                    <button type="button" class="cs-toggle ${acc.flags.canExport ? 'is-on' : ''}" data-cs-access-flag="canExport"></button>
                  </div>
                  <div class="cs-switch-row">
                    <div class="cs-switch-info">
                      <span class="cs-switch-title">Разрешить удалять чужие объекты</span>
                      <span class="cs-switch-desc">Отключите, чтобы участники не могли случайно удалить узлы схемы</span>
                    </div>
                    <button type="button" class="cs-toggle ${acc.flags.canDeleteOthers ? 'is-on' : ''}" data-cs-access-flag="canDeleteOthers"></button>
                  </div>
                  <div class="cs-switch-row">
                    <div class="cs-switch-info">
                      <span class="cs-switch-title">Заблокировать схему и фон</span>
                      <span class="cs-switch-desc">Участники смогут только рисовать кистью/маркером поверх схемы ведущего</span>
                    </div>
                    <button type="button" class="cs-toggle ${acc.flags.lockBackground ? 'is-on' : ''}" data-cs-access-flag="lockBackground"></button>
                  </div>
                </div>
              </div>

              <div class="cs-field">
                <span class="cs-label">Быстрая модерация и проверка прав</span>
                <div class="cs-mod-actions">
                  <button type="button" class="cs-btn is-danger" data-cs-action="clear-others-strokes">
                    ${ico('trash', 14)} Очистить только чужие штрихи
                  </button>
                  <button type="button" class="cs-btn ${acc.previewAs === 'draw' ? 'is-primary' : ''}" data-cs-preview-access="draw">
                    ${ico('eye', 14)} Симулировать: Только рисование
                  </button>
                  <button type="button" class="cs-btn ${acc.previewAs === 'view' ? 'is-primary' : ''}" data-cs-preview-access="view">
                    ${ico('lock', 14)} Симулировать: Только просмотр
                  </button>
                  ${
                    acc.previewAs
                      ? `<button type="button" class="cs-btn" data-cs-action="exit-preview-access">Сбросить предпросмотр</button>`
                      : ''
                  }
                </div>
              </div>
            </div>

            <div class="cs-modal-foot">
              <span style="font-size:12px;color:var(--cs-text-muted)">Изменения мгновенно применяются к активной доске</span>
              <button type="button" class="cs-btn is-primary" data-cs-action="close-modal">Готово</button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    if (st.activeModal === 'save') {
      const chName = (st.channel && st.channel.name) || 'Голосовой канал';
      const today = new Date().toLocaleDateString('ru-RU');
      const defaultName = `Доска звонка: ${chName} · ${today}`;
      let existingBoards = [];
      try {
        if (window.LaconioBoards && typeof window.LaconioBoards.getBoardsList === 'function') {
          existingBoards = window.LaconioBoards.getBoardsList() || [];
        }
      } catch (_) {}

      host.innerHTML = `
        <div class="cs-modal-backdrop" data-cs-backdrop="1">
          <div class="cs-modal" role="dialog" aria-label="Сохранить доску звонка">
            <div class="cs-modal-head">
              <div class="cs-modal-title-wrap">
                <span class="cs-modal-ico">${ico('save', 18)}</span>
                <div>
                  <h3 class="cs-modal-title">Сохранить доску звонка</h3>
                  <div class="cs-modal-sub">Сохраните в CRM «Связи и Доски», экспортируйте файл или отправьте снимок в чат</div>
                </div>
              </div>
              <button type="button" class="cs-hdr-btn is-icon" data-cs-action="close-modal">${ico('x', 15)}</button>
            </div>

            <div class="cs-modal-body">
              <div class="cs-save-section">
                <div class="cs-save-section-title">${ico('board', 15)} Сохранить в раздел «Связи и Доски»</div>
                <div class="cs-field">
                  <span class="cs-label">Название доски</span>
                  <input type="text" class="cs-input" id="cs-save-name" value="${esc(defaultName)}" />
                </div>
                <div class="cs-form-grid">
                  <div class="cs-field">
                    <span class="cs-label">Папка / Тег</span>
                    <select class="cs-select" id="cs-save-tag">
                      <option value="Звонки">Звонки</option>
                      <option value="Архитектура">Архитектура</option>
                      <option value="Спринты">Спринты</option>
                      <option value="Финансы">Финансы</option>
                      <option value="Дизайн">Дизайн</option>
                    </select>
                  </div>
                  <div class="cs-field">
                    <span class="cs-label">Режим сохранения</span>
                    <select class="cs-select" id="cs-save-overwrite">
                      <option value="">Создать новую доску</option>
                      ${existingBoards
                        .map((b) => `<option value="${esc(b.id)}">Обновить: ${esc(b.name || b.title || b.id)}</option>`)
                        .join('')}
                    </select>
                  </div>
                </div>
                <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap">
                  <button type="button" class="cs-btn" data-cs-action="confirm-save-and-open">
                    Сохранить и открыть в «Связи и Доски»
                  </button>
                  <button type="button" class="cs-btn is-primary" data-cs-action="confirm-save-workspace">
                    ${ico('save', 14)} Сохранить в «Связи и Доски»
                  </button>
                </div>
              </div>

              <div class="cs-save-section">
                <div class="cs-save-section-title">${ico('download', 15)} Экспорт файлов</div>
                <div class="cs-export-row">
                  <button type="button" class="cs-btn" data-cs-export="png1">PNG (1x)</button>
                  <button type="button" class="cs-btn" data-cs-export="png2">PNG HD (2x)</button>
                  <button type="button" class="cs-btn" data-cs-export="svg">Вектор SVG</button>
                  <button type="button" class="cs-btn" data-cs-export="json">JSON Бэкап</button>
                </div>
              </div>

              <div class="cs-save-section">
                <div class="cs-save-section-title">${ico('send', 15)} Отправить снимок в чат канала</div>
                <div style="display:flex;gap:8px">
                  <input type="text" class="cs-input" id="cs-chat-caption" style="flex:1" value="${esc('Итоги звонка «' + chName + '» — снимок общей доски')}" />
                  <button type="button" class="cs-btn is-green" data-cs-action="send-board-chat">Отправить</button>
                </div>
              </div>
            </div>

            <div class="cs-modal-foot">
              <span style="font-size:11.5px;color:var(--cs-text-muted)">Черновик канала также автосохраняется локально</span>
              <button type="button" class="cs-btn" data-cs-action="close-modal">Закрыть</button>
            </div>
          </div>
        </div>
      `;
    }
  }

  // --------------------------------------------------------------------------
  // Draggable Floating Picture-in-Picture (PiP) Mini-Player
  // --------------------------------------------------------------------------
  function renderPiP() {
    if (!rootEl) return;
    const host = rootEl.querySelector('#cs-pip-host');
    const overlay = rootEl.querySelector('#cs-overlay');
    if (!host || !overlay) return;

    if (!st.open || !st.pip) {
      host.innerHTML = '';
      overlay.classList.remove('is-hidden-for-pip');
      return;
    }

    overlay.classList.add('is-hidden-for-pip');
    const vs = getVoiceStateSafe();
    const chName = (st.channel && st.channel.name) || 'Голосовой звонок';
    const posStyle = st.pipPos ? `left:${st.pipPos.left}px;top:${st.pipPos.top}px;right:auto;bottom:auto;` : '';

    let mediaHtml = '';
    if (st.streaming) {
      mediaHtml =
        st.streamMeta.source === 'demo'
          ? `<canvas width="640" height="360" data-cs-demo-mirror="1"></canvas>`
          : `<video autoplay playsinline muted data-cs-stream-video="1"></video>`;
    } else {
      mediaHtml = `
        <div style="display:flex;flex-direction:column;align-items:center;gap:6px;padding:16px;text-align:center">
          <div style="display:flex;gap:-6px">
            ${st.participants
              .slice(0, 4)
              .map(
                (p) =>
                  `<span style="width:34px;height:34px;border-radius:50%;background:${esc(p.color)};border:2px solid #14161f;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;margin-left:-6px">${esc(initials(p.name))}</span>`
              )
              .join('')}
          </div>
          <div style="font-size:12px;font-weight:600;color:#eef0f6">${st.participants.length} в звонке • ${formatTimer(st.callSeconds)}</div>
        </div>
      `;
    }

    host.innerHTML = `
      <div class="cs-pip" id="cs-pip-window" style="${posStyle}">
        <div class="cs-pip-head" id="cs-pip-drag">
          <span class="cs-pip-title">
            ${st.streaming ? `<span class="cs-live-dot" style="background:#ef4444"></span>` : `<span class="cs-channel-dot"></span>`}
            <span>${esc(chName)}</span>
          </span>
          <button type="button" class="cs-pip-btn is-primary" style="height:24px;padding:0 8px" data-cs-action="from-pip">Развернуть</button>
        </div>
        <div class="cs-pip-media">${mediaHtml}</div>
        <div class="cs-pip-controls">
          <button type="button" class="cs-pip-btn ${vs.voiceMuted ? 'is-off' : ''}" data-cs-action="toggle-mute" title="Микрофон">${ico(vs.voiceMuted ? 'mic-off' : 'mic', 13)}</button>
          <button type="button" class="cs-pip-btn ${st.streaming ? 'is-primary' : ''}" data-cs-action="pip-screen" title="Экран">${ico('monitor', 13)} Экран</button>
          <button type="button" class="cs-pip-btn" data-cs-action="pip-board" title="Доска">${ico('board', 13)} Доска</button>
          <button type="button" class="cs-pip-btn is-hangup" data-cs-action="hangup" title="Выйти">${ico('phoneOff', 13)}</button>
        </div>
      </div>
    `;

    const pipEl = host.querySelector('#cs-pip-window');
    const dragHandle = host.querySelector('#cs-pip-drag');
    if (pipEl && dragHandle) makeDraggable(pipEl, dragHandle, (pos) => { st.pipPos = pos; });
    attachMediaStreamsToVideos();
    if (st.streaming && st.streamMeta.source === 'demo') startDemoLoop();
  }

  function makeDraggable(targetEl, handleEl, onSavePos) {
    handleEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      e.preventDefault();
      const rect = targetEl.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const baseLeft = rect.left;
      const baseTop = rect.top;

      const onMove = (ev) => {
        const nx = Math.max(8, Math.min(window.innerWidth - rect.width - 8, baseLeft + (ev.clientX - startX)));
        const ny = Math.max(8, Math.min(window.innerHeight - rect.height - 8, baseTop + (ev.clientY - startY)));
        targetEl.style.left = nx + 'px';
        targetEl.style.top = ny + 'px';
        targetEl.style.right = 'auto';
        targetEl.style.bottom = 'auto';
        if (onSavePos) onSavePos({ left: Math.round(nx), top: Math.round(ny) });
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  }

  function bindSplitResizeHandle() {
    const handle = rootEl && rootEl.querySelector('#cs-split-handle');
    const body = rootEl && rootEl.querySelector('#cs-body');
    if (!handle || !body) return;

    handle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      handle.classList.add('is-dragging');
      const rect = body.getBoundingClientRect();
      const onMove = (ev) => {
        const pct = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 100;
        st.splitLeftPct = Math.max(26, Math.min(72, Math.round(pct * 10) / 10));
        body.style.setProperty('--cs-split-left', st.splitLeftPct + '%');
      };
      const onUp = () => {
        handle.classList.remove('is-dragging');
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        syncAnnotCanvasSize();
        window.dispatchEvent(new Event('resize'));
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  }

  function renderAllRegions() {
    if (!rootEl) return;
    renderHeader();
    renderStageViewport();
    renderParticipants();
    renderBoardBar();
    renderBoardCornerStream();
    renderDock();
    renderFloatingPopover();
    renderModal();
    renderPiP();
  }

  // --------------------------------------------------------------------------
  // Delegated Event Handlers (Single Clean Listener on Root)
  // --------------------------------------------------------------------------
  function bindGlobalDelegatedHandlers() {
    if (!rootEl || rootEl.dataset.csDelegated === '1') return;
    rootEl.dataset.csDelegated = '1';

    rootEl.addEventListener('click', (e) => {
      const target = e.target;

      // Backdrop click closes modal
      if (target.dataset && target.dataset.csBackdrop === '1') {
        st.activeModal = null;
        renderModal();
        return;
      }

      // Close popover when clicking outside popover
      if (st.activePopover && !target.closest('[data-cs-stop="1"]') && !target.closest('[data-cs-action="toggle-popover"]')) {
        st.activePopover = null;
        renderDock();
        renderFloatingPopover();
      }

      const btn = target.closest('button');
      if (!btn) return;

      // Layout switcher
      if (btn.dataset.csLayout) {
        setLayout(btn.dataset.csLayout);
        return;
      }

      // Reactions
      if (btn.dataset.csReact) {
        spawnReaction(btn.dataset.csReact);
        st.activePopover = null;
        renderDock();
        return;
      }

      // Demo scene switcher in stream HUD
      if (btn.dataset.csDemoScene) {
        st.streamMeta.demoScene = btn.dataset.csDemoScene;
        st.goLiveConfig.demoScene = btn.dataset.csDemoScene;
        renderStageViewport();
        renderDemoFrame(performance.now());
        return;
      }

      // Annotation tools & colors (update toolbar in-place without flickering live video!)
      if (btn.dataset.csAnnotTool) {
        st.annotTool = btn.dataset.csAnnotTool;
        const tb = rootEl.querySelector('.cs-annot-toolbar');
        if (tb) {
          tb.querySelectorAll('[data-cs-annot-tool]').forEach((b) => {
            b.classList.toggle('is-active', b.dataset.csAnnotTool === st.annotTool);
          });
        } else {
          renderStageViewport();
        }
        return;
      }
      if (btn.dataset.csAnnotColor) {
        st.annotColor = btn.dataset.csAnnotColor;
        const tb = rootEl.querySelector('.cs-annot-toolbar');
        if (tb) {
          tb.querySelectorAll('[data-cs-annot-color]').forEach((b) => {
            b.classList.toggle('is-active', b.dataset.csAnnotColor === st.annotColor);
          });
        } else {
          renderStageViewport();
        }
        return;
      }

      // Simulate teammate stream
      if (btn.dataset.csSimStream) {
        const peer = st.participants.find((p) => p.id === btn.dataset.csSimStream);
        if (peer) {
          startStream({
            source: 'demo',
            demoScene: 'code',
            resolution: '1080p',
            fps: 60,
            title: `Экран ${peer.name} · Рабочий процесс`,
            streamerName: peer.name,
            streamerId: peer.id
          });
        }
        return;
      }

      // Go Live modal config buttons
      if (btn.dataset.csGlSource) {
        st.goLiveConfig.source = btn.dataset.csGlSource;
        renderModal();
        renderDemoFrame(performance.now());
        return;
      }
      if (btn.dataset.csGlDemo) {
        st.goLiveConfig.demoScene = btn.dataset.csGlDemo;
        renderModal();
        renderDemoFrame(performance.now());
        return;
      }
      if (btn.dataset.csGlRes) {
        st.goLiveConfig.resolution = btn.dataset.csGlRes;
        renderModal();
        return;
      }
      if (btn.dataset.csGlFps) {
        st.goLiveConfig.fps = Number(btn.dataset.csGlFps);
        renderModal();
        return;
      }
      if (btn.dataset.csGlOpt) {
        st.goLiveConfig.optimize = btn.dataset.csGlOpt;
        renderModal();
        return;
      }
      if (btn.dataset.csGlVis) {
        st.goLiveConfig.visibility = btn.dataset.csGlVis;
        renderModal();
        return;
      }
      if (btn.dataset.csGlToggle === 'audio') {
        st.goLiveConfig.audio = !st.goLiveConfig.audio;
        renderModal();
        return;
      }

      // Access Control modal buttons
      if (btn.dataset.csAccessMode) {
        st.access.mode = btn.dataset.csAccessMode;
        if (st.access.mode === 'all-draw') st.access.flags.lockBackground = true;
        else if (st.access.mode === 'all-edit') st.access.flags.lockBackground = false;
        pushPermissionsToBoard();
        renderModal();
        return;
      }
      if (btn.dataset.csAccessFlag) {
        const flag = btn.dataset.csAccessFlag;
        st.access.flags[flag] = !st.access.flags[flag];
        pushPermissionsToBoard();
        renderModal();
        return;
      }
      if (btn.dataset.csGrantMarker) {
        const uid = btn.dataset.csGrantMarker;
        const idx = st.access.hostGrantedMarkers.indexOf(uid);
        if (idx >= 0) st.access.hostGrantedMarkers.splice(idx, 1);
        else st.access.hostGrantedMarkers.push(uid);
        pushPermissionsToBoard();
        renderModal();
        return;
      }
      if (btn.dataset.csPreviewAccess) {
        const nextMode = btn.dataset.csPreviewAccess;
        st.access.previewAs = st.access.previewAs === nextMode ? null : nextMode;
        pushPermissionsToBoard();
        renderModal();
        if (st.access.previewAs && st.layout !== 'split' && st.layout !== 'board') {
          setLayout('split');
        }
        return;
      }

      // Export buttons inside Save Modal
      if (btn.dataset.csExport) {
        const kind = btn.dataset.csExport;
        if (kind === 'png1') exportCallBoardPng(1);
        else if (kind === 'png2') exportCallBoardPng(2);
        else if (kind === 'svg') exportCallBoardSvg();
        else if (kind === 'json') exportCallBoardJson();
        return;
      }

      // Named Actions
      const act = btn.dataset.csAction;
      if (!act) return;

      switch (act) {
        case 'close-stage':
          closeStage();
          break;
        case 'close-modal':
          st.activeModal = null;
          renderModal();
          break;
        case 'toggle-theater':
          st.theater = !st.theater;
          if (st.theater && document.documentElement.requestFullscreen) {
            try { document.documentElement.requestFullscreen().catch(() => {}); } catch (_) {}
          } else if (!st.theater && document.fullscreenElement && document.exitFullscreen) {
            try { document.exitFullscreen().catch(() => {}); } catch (_) {}
          }
          renderHeader();
          break;
        case 'to-pip':
          togglePiP(true);
          break;
        case 'from-pip':
          togglePiP(false);
          break;
        case 'pip-screen':
          togglePiP(false);
          openModal('golive');
          break;
        case 'pip-board':
          togglePiP(false);
          setLayout(st.streaming ? 'split' : 'board');
          break;
        case 'toggle-popover': {
          const pop = btn.dataset.csPop;
          st.activePopover = st.activePopover === pop ? null : pop;
          renderDock();
          renderFloatingPopover();
          break;
        }
        case 'toggle-mute':
          if (window.LaconioApp && window.LaconioApp.callControls && window.LaconioApp.callControls.toggleMute) {
            window.LaconioApp.callControls.toggleMute();
          }
          renderParticipants();
          renderDock();
          renderPiP();
          break;
        case 'toggle-deafen':
          if (window.LaconioApp && window.LaconioApp.callControls && window.LaconioApp.callControls.toggleDeafen) {
            window.LaconioApp.callControls.toggleDeafen();
          }
          renderParticipants();
          renderDock();
          renderPiP();
          break;
        case 'toggle-camera':
          toggleSelfCamera();
          break;
        case 'dock-screen-main':
          if (st.streaming) {
            st.activePopover = st.activePopover === 'screen-menu' ? null : 'screen-menu';
            renderDock();
          } else {
            openModal('golive');
          }
          break;
        case 'open-golive':
          st.activePopover = null;
          openModal('golive');
          break;
        case 'start-golive': {
          const titleInp = rootEl.querySelector('#cs-gl-title');
          if (titleInp) st.goLiveConfig.title = titleInp.value;
          startStream(st.goLiveConfig);
          break;
        }
        case 'quick-demo-stream':
          st.activePopover = null;
          startStream({
            source: 'demo',
            demoScene: 'dashboard',
            resolution: '1080p',
            fps: 60,
            title: 'Демо-трансляция CRM Laconio'
          });
          break;
        case 'stop-stream':
          st.activePopover = null;
          stopStream(false);
          break;
        case 'toggle-hide-stream':
          st.streamHidden = !st.streamHidden;
          renderStageViewport();
          break;
        case 'toggle-fit':
          st.streamFitFill = !st.streamFitFill;
          renderStageViewport();
          break;
        case 'toggle-annot':
          if (!st.streaming) {
            startStream({ source: 'demo', demoScene: 'dashboard' });
          }
          if (st.layout === 'board') setLayout('split');
          st.annotActive = !st.annotActive;
          renderStageViewport();
          renderDock();
          if (st.annotActive) showStageToast('Режим пометок поверх экрана активен', 'info');
          break;
        case 'annot-undo':
          st.annotStrokes.pop();
          redrawAnnotations();
          break;
        case 'annot-clear':
          st.annotStrokes = [];
          redrawAnnotations();
          break;
        case 'capture-frame-to-board':
          st.activePopover = null;
          sendCaptureToCallBoard(null);
          break;
        case 'start-snip':
          st.activePopover = null;
          startRegionSnipMode();
          break;
        case 'cancel-snip':
          st.snipActive = false;
          st.snipRect = null;
          renderStageViewport();
          break;
        case 'toggle-board':
          if (st.layout === 'split' || st.layout === 'board') {
            setLayout('focus');
          } else {
            setLayout(st.streaming ? 'split' : 'board');
          }
          break;
        case 'retry-mount-board':
          ensureBoardMounted();
          break;
        case 'toggle-sim-cursors':
          st.simCursorsEnabled = !st.simCursorsEnabled;
          if (!st.simCursorsEnabled && st.boardController && st.boardController.setRemoteCursors) {
            st.boardController.setRemoteCursors([]);
          }
          renderBoardBar();
          break;
        case 'open-access':
          openModal('access');
          break;
        case 'open-save-board':
          ensureBoardMounted();
          openModal('save');
          break;
        case 'clear-others-strokes':
          if (st.boardController && typeof st.boardController.clearStrokesByOthers === 'function') {
            st.boardController.clearStrokesByOthers(getCurrentUser().id);
            showStageToast('Штрихи других участников очищены (ваша схема сохранена)', 'success');
          } else {
            showStageToast('Откройте общую доску, чтобы очистить штрихи участников', 'warn');
          }
          break;
        case 'exit-preview-access':
          st.access.previewAs = null;
          pushPermissionsToBoard();
          renderModal();
          break;
        case 'sim-draw-request': {
          const peer = st.participants.find((p) => !p.isMe) || { id: 'u-sim-1', name: 'Артём Соколов', color: '#3b82f6' };
          st.pendingDrawRequest = { userId: peer.id, userName: peer.name, color: peer.color };
          st.activeModal = null;
          if (st.layout !== 'split' && st.layout !== 'board') setLayout('split');
          renderModal();
          renderBoardBar();
          showStageToast(`${peer.name} просит выдать маркер на доске`, 'info');
          break;
        }
        case 'approve-draw-req':
          if (st.pendingDrawRequest) {
            const req = st.pendingDrawRequest;
            if (!st.access.hostGrantedMarkers.includes(req.userId)) {
              st.access.hostGrantedMarkers.push(req.userId);
            }
            st.pendingDrawRequest = null;
            pushPermissionsToBoard();
            showStageToast(`Участнику ${req.userName} выдан маркер для рисования!`, 'success');
          }
          break;
        case 'deny-draw-req':
          st.pendingDrawRequest = null;
          renderBoardBar();
          showStageToast('Запрос на рисование отклонён', 'info');
          break;
        case 'confirm-save-workspace':
        case 'confirm-save-and-open': {
          const nameEl = rootEl.querySelector('#cs-save-name');
          const tagEl = rootEl.querySelector('#cs-save-tag');
          const ovEl = rootEl.querySelector('#cs-save-overwrite');
          const name = (nameEl && nameEl.value.trim()) || 'Доска звонка';
          const tag = (tagEl && tagEl.value) || 'Звонки';
          const overwriteId = (ovEl && ovEl.value) || null;
          saveCallBoardToWorkspace({ name, tag, overwriteId, openAfterSave: act === 'confirm-save-and-open' });
          break;
        }
        case 'send-board-chat': {
          const capEl = rootEl.querySelector('#cs-chat-caption');
          const caption = (capEl && capEl.value.trim()) || 'Снимок общей доски звонка';
          sendBoardSnapshotToChat(null, caption);
          st.activeModal = null;
          renderModal();
          break;
        }
        case 'hangup':
          if (window.LaconioApp && window.LaconioApp.callControls && window.LaconioApp.callControls.leaveVoice) {
            try { window.LaconioApp.callControls.leaveVoice(); } catch (_) {}
          }
          closeStage();
          break;
      }
    });

    // Inputs & Selects (Volume, Role/User Access dropdowns, Go Live inputs)
    rootEl.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset && t.dataset.csStreamVol === '1') {
        st.streamVolume = Number(t.value);
        attachMediaStreamsToVideos();
      } else if (t.id === 'cs-gl-title') {
        st.goLiveConfig.title = t.value;
      }
    });

    rootEl.addEventListener('change', (e) => {
      const t = e.target;
      if (!t.dataset) return;
      if (t.dataset.csGlRole) {
        const rid = t.dataset.csGlRole;
        const list = st.goLiveConfig.allowedRoleIds;
        if (t.checked && !list.includes(rid)) list.push(rid);
        if (!t.checked) {
          const idx = list.indexOf(rid);
          if (idx >= 0) list.splice(idx, 1);
        }
      } else if (t.dataset.csRoleLevel) {
        st.access.roleAccess[t.dataset.csRoleLevel] = t.value;
        pushPermissionsToBoard();
      } else if (t.dataset.csUserLevel) {
        st.access.userAccess[t.dataset.csUserLevel] = t.value;
        pushPermissionsToBoard();
      }
    });
  }

  // --------------------------------------------------------------------------
  // Background Timers (Call Clock, RTC Ping Jitter, Speaking Ring)
  // --------------------------------------------------------------------------
  function startStageTimers() {
    if (!timerInterval) {
      timerInterval = setInterval(() => {
        if (!st.open) return;
        st.callSeconds += 1;
        st.rtcPing = 18 + Math.floor(Math.random() * 11);
        const timerEl = rootEl && rootEl.querySelector('#cs-header-timer');
        if (timerEl) {
          const vs = getVoiceStateSafe();
          const sec = typeof vs.voiceSeconds === 'number' && vs.voiceSeconds > 0 ? vs.voiceSeconds : st.callSeconds;
          timerEl.textContent = formatTimer(sec);
        }
        const pingEl = rootEl && rootEl.querySelector('#cs-rtc-ping');
        if (pingEl) pingEl.textContent = `${st.rtcPing} ms`;
      }, 1000);
    }

    if (!speakerInterval) {
      speakerInterval = setInterval(() => {
        if (!st.open || st.pip || !st.participants.length) return;
        const pick = st.participants[Math.floor(Math.random() * st.participants.length)];
        st.activeSpeakerId = pick ? pick.id : null;
        if (st.layout !== 'board') renderParticipants();
      }, 3400);
    }
  }

  function stopStageTimers() {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    if (speakerInterval) { clearInterval(speakerInterval); speakerInterval = null; }
    if (cursorInterval) { clearInterval(cursorInterval); cursorInterval = null; }
    if (laserRafId) { cancelAnimationFrame(laserRafId); laserRafId = null; }
    if (draftSaveTimer) { clearTimeout(draftSaveTimer); draftSaveTimer = null; }
  }

  function onGlobalKeyDown(e) {
    if (!st.open) return;
    if (e.key === 'Escape') {
      if (st.snipActive) {
        st.snipActive = false;
        st.snipRect = null;
        renderStageViewport();
      } else if (st.activeModal) {
        st.activeModal = null;
        renderModal();
      } else if (st.activePopover) {
        st.activePopover = null;
        renderDock();
        renderFloatingPopover();
      }
    }
  }

  function onWindowResize() {
    if (st.open && !st.pip) syncAnnotCanvasSize();
  }

  // --------------------------------------------------------------------------
  // Public API Implementation
  // --------------------------------------------------------------------------
  function openStage(opts) {
    const o = opts || {};
    if (o.ctx) st.ctx = o.ctx;
    st.channel = resolveChannel(o.channel);
    buildParticipants();
    loadChannelAccess(st.channel.id);

    ensureRootElement();
    rootEl.classList.remove('hidden');

    st.open = true;
    st.pip = false;
    st.activePopover = null;
    st.activeModal = null;

    const initialTab = o.initialTab || 'stage';
    if (initialTab === 'board') {
      st.layout = st.streaming ? 'split' : 'board';
    } else if (initialTab === 'golive') {
      st.layout = st.layout === 'board' ? 'split' : 'focus';
      st.activeModal = 'golive';
    } else {
      if (!st.layout) st.layout = 'focus';
    }

    const body = rootEl.querySelector('#cs-body');
    if (body) {
      body.className = `cs-body layout-${st.layout}`;
      body.style.setProperty('--cs-split-left', st.splitLeftPct + '%');
    }

    startStageTimers();
    renderAllRegions();

    if (st.layout === 'split' || st.layout === 'board') {
      ensureBoardMounted();
    }
    if (st.activeModal === 'golive' || (st.streaming && st.streamMeta.source === 'demo')) {
      startDemoLoop();
    }

    window.removeEventListener('keydown', onGlobalKeyDown);
    window.addEventListener('keydown', onGlobalKeyDown);
    window.removeEventListener('resize', onWindowResize);
    window.addEventListener('resize', onWindowResize);
  }

  function closeStage() {
    if (!st.open && !st.pip) return;
    stopStream(true);
    stopCameraTracks();
    stopDemoLoop();
    stopStageTimers();
    unmountBoard();

    st.open = false;
    st.pip = false;
    st.theater = false;
    st.activeModal = null;
    st.activePopover = null;
    st.annotActive = false;
    st.snipActive = false;
    st.pendingDrawRequest = null;

    if (rootEl) {
      rootEl.classList.add('hidden');
      const pipHost = rootEl.querySelector('#cs-pip-host');
      if (pipHost) pipHost.innerHTML = '';
      const modalHost = rootEl.querySelector('#cs-modal-host');
      if (modalHost) modalHost.innerHTML = '';
    }

    window.removeEventListener('keydown', onGlobalKeyDown);
    window.removeEventListener('resize', onWindowResize);
  }

  function togglePiP(forceState) {
    if (!st.open) return;
    const next = typeof forceState === 'boolean' ? forceState : !st.pip;
    st.pip = next;
    st.activeModal = null;
    st.activePopover = null;
    renderModal();
    renderPiP();
    if (!st.pip) {
      renderAllRegions();
      setTimeout(() => {
        syncAnnotCanvasSize();
        window.dispatchEvent(new Event('resize'));
      }, 60);
    }
  }

  function openGoLiveModal(opts) {
    const o = Object.assign({}, opts || {}, { initialTab: 'golive' });
    openStage(o);
  }

  function openCallBoard(opts) {
    const o = Object.assign({}, opts || {}, { initialTab: 'board' });
    openStage(o);
  }

  function isOpen() {
    return !!st.open;
  }

  function getState() {
    return {
      open: !!st.open,
      pip: !!st.pip,
      streaming: !!st.streaming,
      streamMeta: Object.assign({}, st.streamMeta),
      boardOpen: !!(st.open && (st.layout === 'split' || st.layout === 'board')),
      accessMode: st.access.mode,
      viewersCount: st.streaming ? Math.max(1, st.participants.length) : 0
    };
  }

  function destroy() {
    closeStage();
    if (activeDragCleanup) {
      try { activeDragCleanup(); } catch (_) {}
      activeDragCleanup = null;
    }
    if (rootEl) {
      rootEl.innerHTML = '';
      shellCreated = false;
    }
  }

  window.LaconioCallStage = {
    openStage,
    closeStage,
    togglePiP,
    openGoLiveModal,
    openCallBoard,
    isOpen,
    getState,
    destroy
  };
})();
