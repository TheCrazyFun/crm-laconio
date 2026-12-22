/* ==========================================================================
   Hub Laconio — Classic Telegram Desktop (2017-2018) UI & Interaction Layer
   Exposes: window.LaconioTelegramUI
   Depends on: window.LaconioTelegramCore (telegram-core.js)
               telegram-messenger.css
               emojis.js (optional, falls back gracefully)
   ========================================================================== */
(function (global) {
  'use strict';

  /* ------------------------------------------------------------------------
     Crisp Classic Telegram Desktop SVG Icons
     ------------------------------------------------------------------------ */
  const ICONS = {
    burger: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="15" y1="4" x2="15" y2="20"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v17l-6-3.6L6 21V4z"/></svg>',
    bookmarkOutline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
    group: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 3l5 5-2 2-1.5-.5-3.3 3.3.8 4.2-1.5 1.5-3.5-3.5-5 5-1.4-1.4 5-5L5.1 10.1 6.6 8.6l4.2.8 3.3-3.3L13.6 4.6 16 3z"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    attach: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>',
    smile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    tickSending: '<svg viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="6" r="4.5"/><polyline points="8 3.6 8 6.2 9.8 7.4"/></svg>',
    tickSent: '<svg viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6.5 6.2 9.5 13 2.8"/></svg>',
    tickRead: '<svg viewBox="0 0 18 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><polyline points="1.5 6.5 4.8 9.6 11.2 2.8"/><polyline points="6.5 6.5 9.8 9.6 16.2 2.8"/></svg>',
    reply: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>',
    forward: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 14 20 9 15 4"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
    select: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="9 12 11 14 15 10"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="12" x2="12" y2="18"/><polyline points="9 15 12 18 15 15"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="7 4 20 12 7 20 7 4"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
    chevDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
    chevUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>',
    at: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94"/></svg>',
    infoCircle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    unread: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>',
    leave: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    zoom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>'
  };

  const GROUP_COLORS = ['#40a7e3', '#5288c1', '#20c997', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444'];
  const GROUP_EMOJIS = ['', '🚀', '⚙️', '💬', '🔥', '🎯', '🛡️', '🎨', '📊', '⚡', '👑', '🧩'];

  const FALLBACK_EMOJIS = [
    '😀','😃','😄','😁','😆','😅','🤣','😂','🙂','😉','😊','😍','🥰','😎','🤔','😮','😢','😭','😡','🤯',
    '👍','👎','👌','✌️','🤞','👏','🙌','🤝','🙏','💪','👋','🔥','⚡','✨','💯','❤️','💙','💚','🎉','🚀',
    '✅','❌','⚠️','📌','📎','📝','💻','⚙️','🐛','📊','☕','🌙','⭐','🏆','🎯','🔔'
  ];

  /* ------------------------------------------------------------------------
     Internal UI State (scoped cleanly per mount lifecycle)
     ------------------------------------------------------------------------ */
  let mounted = false;
  let containerEl = null;
  let shellEl = null;
  let bridge = null;
  let unsubscribeCore = null;

  const ui = {
    activeChatId: null,
    theme: 'light',
    sidebarQuery: '',
    drawerOpen: false,
    infoOpen: false,
    infoMediaTab: 'photos', // 'photos' | 'files' | 'links' | 'voice'
    moreMenuOpen: false,

    // In-chat search
    inChatSearchOpen: false,
    inChatSearchQuery: '',
    inChatSearchHits: [],
    inChatSearchIdx: -1,

    // Composer state
    replyToId: null,
    editMsgId: null,
    emojiOpen: false,
    emojiTab: 'emoji', // 'emoji' | 'stickers'
    emojiQuery: '',

    // Multi-select
    selectMode: false,
    selectedMsgIds: new Set(),

    // Voice recording
    recording: false,
    recStartTs: 0,
    recTimerId: null,
    recWaveform: [],
    mediaRecorder: null,
    mediaStream: null,
    mediaChunks: [],

    // Voice playback
    voicePlayer: {
      chatId: null,
      msgId: null,
      playing: false,
      speed: 1, // 1 | 1.5 | 2
      progress: 0, // 0..1
      durationSec: 1,
      audioEl: null,
      rafId: null,
      lastFrameTs: 0,
      synthCtx: null,
      synthTimerId: null
    },

    // Overlays
    ctxMenu: null, // { type: 'chat'|'msg', x, y, chatId, msgId? }
    modal: null,   // { type, data }
    lightbox: null, // { src, caption, authorName, time, zoomed }

    // Scroll tracking
    isNearBottom: true,
    flashTimerId: null,
    dragCounter: 0
  };

  // Cached DOM references inside shell
  const dom = {};

  // Cached Emoji Index (built once lazily from window.APPLE_EMOJIS)
  let emojiIndexCache = null;

  /* ------------------------------------------------------------------------
     Utility Helpers
     ------------------------------------------------------------------------ */
  function core() {
    return global.LaconioTelegramCore;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function setHidden(el, isHidden) {
    if (!el) return;
    const hide = Boolean(isHidden);
    el.hidden = hide;
    el.classList.toggle('tgm-hidden', hide);
  }

  function stripInlineMarkdown(text) {
    return String(text == null ? '' : text)
      .replace(/```(?:[a-zA-Z0-9_+-]{1,16}\r?\n)?([\s\S]*?)```/g, '$1')
      .replace(/`([^`\n]+)`/g, '$1')
      .replace(/\*\*([^*\n]+)\*\*/g, '$1')
      .replace(/__([^_\n]+)__/g, '$1')
      .replace(/~~([^~\n]+)~~/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function toast(msg, type) {
    if (bridge && typeof bridge.showToast === 'function') {
      bridge.showToast(msg, type || 'info');
    }
  }

  function copyToClipboard(text) {
    const str = String(text || '');
    if (!str) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).catch(function () {
        fallbackCopy(str);
      });
    } else {
      fallbackCopy(str);
    }
  }

  function fallbackCopy(str) {
    try {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (_) {}
  }

  function triggerDownload(dataUrl, filename) {
    if (!dataUrl) {
      toast('Файл недоступен для скачивания', 'warning');
      return;
    }
    try {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = filename || 'file';
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (_) {
      toast('Не удалось скачать файл', 'warning');
    }
  }

  function getInitials(name) {
    const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function getTicksHtml(status) {
    if (status === 'sending') {
      return '<span class="tgm-ticks is-sending" title="Отправляется">' + ICONS.tickSending + '</span>';
    }
    if (status === 'read') {
      return '<span class="tgm-ticks is-read" title="Прочитано">' + ICONS.tickRead + '</span>';
    }
    return '<span class="tgm-ticks is-sent" title="Отправлено">' + ICONS.tickSent + '</span>';
  }

  function renderUserAvatarHtml(user, sizeClass, showOnline) {
    const cls = 'tgm-avatar' + (sizeClass ? ' ' + sizeClass : '');
    const onlineDot = showOnline && user && user.status === 'online'
      ? '<span class="tgm-online-dot"></span>'
      : '';

    if (!user) {
      return '<div class="' + cls + '" style="background:#5ca7e2">?</div>';
    }

    if (user.avatarType === 'image' && user.avatarImageUrl) {
      return '<div class="' + cls + '" style="background:' + esc(user.avatarColor || '#5ca7e2') + '">' +
        '<img src="' + esc(user.avatarImageUrl) + '" alt="' + esc(user.name) + '">' +
        onlineDot + '</div>';
    }

    if (user.avatarType === 'emoji' && user.avatarEmojiChar) {
      return '<div class="' + cls + '" style="background:' + esc(user.avatarColor || '#5ca7e2') + '">' +
        '<span>' + esc(user.avatarEmojiChar) + '</span>' +
        onlineDot + '</div>';
    }

    if (bridge && typeof bridge.renderAvatarHtml === 'function') {
      const sizeMap = { 'tgm-avatar-sm': 34, 'tgm-avatar-md': 40, 'tgm-avatar-lg': 58, 'tgm-avatar-xl': 72 };
      const px = sizeMap[sizeClass] || 46;
      try {
        const inner = bridge.renderAvatarHtml(user, { sizePx: px, fontSizePx: Math.round(px * 0.36) });
        if (inner) {
          return '<div class="' + cls + '" style="background:' + esc(user.avatarColor || '#5ca7e2') + '">' +
            inner + onlineDot + '</div>';
        }
      } catch (_) {}
    }

    const initials = user.initials || getInitials(user.name);
    return '<div class="' + cls + '" style="background:' + esc(user.avatarColor || '#5ca7e2') + '">' +
      esc(initials) + onlineDot + '</div>';
  }

  function renderChatAvatarHtml(chat, sizeClass, showOnline) {
    const cls = 'tgm-avatar' + (sizeClass ? ' ' + sizeClass : '');
    if (!chat) return '<div class="' + cls + '">?</div>';

    if (chat.type === 'saved') {
      return '<div class="' + cls + ' is-saved">' + ICONS.bookmark + '</div>';
    }

    if (chat.type === 'private') {
      const peer = core().getUser(chat.peerUserId);
      return renderUserAvatarHtml(peer || { name: chat.title, avatarColor: chat.avatarColor }, sizeClass, showOnline);
    }

    // Group avatar
    const bg = chat.avatarColor || '#40a7e3';
    if (chat.photoDataUrl) {
      return '<div class="' + cls + ' is-group" style="background:' + esc(bg) + '">' +
        '<img src="' + esc(chat.photoDataUrl) + '" alt="' + esc(chat.title) + '"></div>';
    }
    const content = chat.avatarEmoji
      ? '<span>' + esc(chat.avatarEmoji) + '</span>'
      : esc(getInitials(chat.title));
    return '<div class="' + cls + ' is-group" style="background:' + esc(bg) + '">' + content + '</div>';
  }

  function buildEmojiIndex() {
    if (emojiIndexCache) return emojiIndexCache;

    const categories = [];
    const byCat = {};
    const allList = [];

    if (Array.isArray(global.APPLE_EMOJIS) && global.APPLE_EMOJIS.length) {
      const catDefs = Array.isArray(global.APPLE_EMOJI_CATEGORIES)
        ? global.APPLE_EMOJI_CATEGORIES
        : [{ id: 'Popular', label: 'Популярные' }];
      const popularSet = new Set(Array.isArray(global.APPLE_POPULAR_IMAGES) ? global.APPLE_POPULAR_IMAGES : []);
      const popularItems = [];

      catDefs.forEach(function (c) {
        byCat[c.id] = [];
      });

      global.APPLE_EMOJIS.forEach(function (row) {
        if (!Array.isArray(row) || !row[0]) return;
        const item = {
          ch: row[0],
          search: ((row[1] || '') + ' ' + (row[6] || '')).toLowerCase(),
          cat: row[2] || 'Smileys & Emotion',
          img: row[5] || ''
        };
        allList.push(item);
        if (popularSet.has(item.img)) {
          popularItems.push(item);
        }
        if (byCat[item.cat]) {
          // Keep up to 72 per category for snappy DOM rendering; search still spans ALL 1895 emojis!
          if (byCat[item.cat].length < 72) {
            byCat[item.cat].push(item);
          }
        }
      });

      if (popularItems.length) {
        byCat['Popular'] = popularItems;
      }

      catDefs.forEach(function (c) {
        if (byCat[c.id] && byCat[c.id].length) {
          categories.push({ id: c.id, label: c.label, items: byCat[c.id] });
        }
      });
    } else {
      const items = FALLBACK_EMOJIS.map(function (ch) {
        return { ch: ch, search: '', cat: 'Popular', img: '' };
      });
      categories.push({ id: 'Popular', label: 'Популярные', items: items });
      allList.push.apply(allList, items);
    }

    emojiIndexCache = { categories: categories, all: allList };
    return emojiIndexCache;
  }

  /* ------------------------------------------------------------------------
     Shell Skeleton (Rendered ONCE on mount — preserves input focus!)
     ------------------------------------------------------------------------ */
  function buildShellDom() {
    const root = document.createElement('div');
    root.className = 'tgm-shell tg-app';
    root.setAttribute('data-tg-theme', ui.theme);

    root.innerHTML = [
      // 1. Left Sidebar
      '<aside class="tgm-sidebar" aria-label="Список чатов">',
        '<div class="tgm-sidebar-head">',
          '<button type="button" class="tgm-burger-btn" data-action="open-drawer" title="Меню" aria-label="Меню">' + ICONS.burger + '</button>',
          '<div class="tgm-search-wrap">',
            '<span class="tgm-search-icon">' + ICONS.search + '</span>',
            '<input type="text" class="tgm-search-input" placeholder="Поиск" autocomplete="off" aria-label="Поиск по чатам и сообщениям">',
            '<button type="button" class="tgm-search-clear tgm-hidden" data-action="clear-sidebar-search" title="Очистить" hidden>' + ICONS.close + '</button>',
          '</div>',
        '</div>',
        '<div class="tgm-chat-list" role="listbox" aria-label="Чаты"></div>',
      '</aside>',

      // Slide-out Telegram Drawer Menu
      '<div class="tgm-drawer-backdrop" data-action="close-drawer"></div>',
      '<nav class="tgm-drawer" aria-label="Меню Telegram"></nav>',

      // 2. Center Chat Column
      '<section class="tgm-main">',
        '<div class="tgm-empty-state"><div class="tgm-empty-pill">Выберите чат, чтобы начать общение</div></div>',

        '<div class="tgm-chat-header tgm-hidden" hidden></div>',
        '<div class="tgm-select-bar tgm-hidden" hidden></div>',
        '<div class="tgm-pinned-bar tgm-hidden" hidden></div>',
        '<div class="tgm-search-bar tgm-hidden" hidden>',
          '<span class="tgm-search-icon">' + ICONS.search + '</span>',
          '<input type="text" class="tgm-search-bar-input" placeholder="Поиск в этом чате..." autocomplete="off">',
          '<span class="tgm-search-count"></span>',
          '<button type="button" class="tgm-icon-btn" data-action="inchat-prev" title="Предыдущее совпадение">' + ICONS.chevUp + '</button>',
          '<button type="button" class="tgm-icon-btn" data-action="inchat-next" title="Следующее совпадение">' + ICONS.chevDown + '</button>',
          '<button type="button" class="tgm-icon-btn" data-action="close-inchat-search" title="Закрыть поиск">' + ICONS.close + '</button>',
        '</div>',

        '<div class="tgm-messages-wrap tgm-hidden" hidden>',
          '<div class="tgm-drop-overlay">',
            '<div style="width:42px;height:42px;display:flex;align-items:center;justify-content:center">' + ICONS.attach + '</div>',
            '<div>Отпустите файлы, чтобы отправить в чат</div>',
          '</div>',
          '<div class="tgm-messages-list"></div>',
          '<button type="button" class="tgm-scroll-bottom-btn" data-action="scroll-bottom" title="Вниз">',
            ICONS.chevDown,
            '<span class="tgm-scroll-badge tgm-hidden" hidden></span>',
          '</button>',
        '</div>',

        '<div class="tgm-composer-area tgm-hidden" hidden>',
          '<div class="tgm-emoji-popover" aria-label="Эмодзи и стикеры">',
            '<div class="tgm-emoji-tabs">',
              '<button type="button" class="tgm-emoji-tab is-active" data-action="emoji-tab" data-tab="emoji">Эмодзи</button>',
              '<button type="button" class="tgm-emoji-tab" data-action="emoji-tab" data-tab="stickers">Стикеры</button>',
            '</div>',
            '<div class="tgm-emoji-search-wrap">',
              '<input type="text" class="tgm-emoji-search" placeholder="Поиск эмодзи..." autocomplete="off">',
            '</div>',
            '<div class="tgm-emoji-body"></div>',
            '<div class="tgm-sticker-body tgm-hidden" hidden></div>',
          '</div>',
          '<div class="tgm-composer-context tgm-hidden" hidden></div>',
          '<div class="tgm-composer-row">',
            '<input type="file" class="tgm-file-input tgm-hidden" multiple hidden>',
            '<button type="button" class="tgm-composer-btn" data-action="trigger-attach" title="Прикрепить файл или фото">' + ICONS.attach + '</button>',
            '<textarea class="tgm-composer-input" rows="1" placeholder="Написать сообщение..."></textarea>',
            '<button type="button" class="tgm-composer-btn tgm-emoji-toggle" data-action="toggle-emoji" title="Эмодзи и стикеры">' + ICONS.smile + '</button>',
            '<button type="button" class="tgm-mic-btn" data-action="start-voice" title="Записать голосовое сообщение">' + ICONS.mic + '</button>',
            '<button type="button" class="tgm-send-btn tgm-hidden" data-action="send-message" title="Отправить" hidden>' + ICONS.send + '</button>',
          '</div>',
          '<div class="tgm-voice-rec-bar tgm-hidden" hidden>',
            '<span class="tgm-rec-dot"></span>',
            '<span class="tgm-rec-timer">0:00</span>',
            '<div class="tgm-rec-wave">' + '<span></span>'.repeat(18) + '</div>',
            '<button type="button" class="tgm-rec-cancel" data-action="cancel-voice">Отмена</button>',
            '<button type="button" class="tgm-rec-send" data-action="finish-voice" title="Отправить голосовое">' + ICONS.send + '</button>',
          '</div>',
        '</div>',
      '</section>',

      // 3. Right Info Panel
      '<aside class="tgm-info-panel" aria-label="Информация о чате"></aside>',

      // 4. Scoped Overlays Mount Points
      '<div class="tgm-ctx-mount"></div>',
      '<div class="tgm-modal-mount"></div>',
      '<div class="tgm-lightbox-mount"></div>'
    ].join('');

    return root;
  }

  function cacheDomRefs(root) {
    dom.sidebar = root.querySelector('.tgm-sidebar');
    dom.searchInput = root.querySelector('.tgm-search-input');
    dom.searchClear = root.querySelector('.tgm-search-clear');
    dom.chatList = root.querySelector('.tgm-chat-list');
    dom.drawer = root.querySelector('.tgm-drawer');
    dom.drawerBackdrop = root.querySelector('.tgm-drawer-backdrop');

    dom.main = root.querySelector('.tgm-main');
    dom.emptyState = root.querySelector('.tgm-empty-state');
    dom.chatHeader = root.querySelector('.tgm-chat-header');
    dom.selectBar = root.querySelector('.tgm-select-bar');
    dom.pinnedBar = root.querySelector('.tgm-pinned-bar');
    dom.searchBar = root.querySelector('.tgm-search-bar');
    dom.inChatSearchInput = root.querySelector('.tgm-search-bar-input');
    dom.inChatSearchCount = root.querySelector('.tgm-search-count');

    dom.messagesWrap = root.querySelector('.tgm-messages-wrap');
    dom.dropOverlay = root.querySelector('.tgm-drop-overlay');
    dom.messagesList = root.querySelector('.tgm-messages-list');
    dom.scrollBottomBtn = root.querySelector('.tgm-scroll-bottom-btn');
    dom.scrollBadge = root.querySelector('.tgm-scroll-badge');

    dom.composerArea = root.querySelector('.tgm-composer-area');
    dom.composerContext = root.querySelector('.tgm-composer-context');
    dom.composerRow = root.querySelector('.tgm-composer-row');
    dom.fileInput = root.querySelector('.tgm-file-input');
    dom.composerInput = root.querySelector('.tgm-composer-input');
    dom.emojiToggle = root.querySelector('.tgm-emoji-toggle');
    dom.micBtn = root.querySelector('.tgm-mic-btn');
    dom.sendBtn = root.querySelector('.tgm-send-btn');
    dom.voiceRecBar = root.querySelector('.tgm-voice-rec-bar');
    dom.recTimer = root.querySelector('.tgm-rec-timer');

    dom.emojiPopover = root.querySelector('.tgm-emoji-popover');
    dom.emojiSearchWrap = root.querySelector('.tgm-emoji-search-wrap');
    dom.emojiSearchInput = root.querySelector('.tgm-emoji-search');
    dom.emojiBody = root.querySelector('.tgm-emoji-body');
    dom.stickerBody = root.querySelector('.tgm-sticker-body');

    dom.infoPanel = root.querySelector('.tgm-info-panel');
    dom.ctxMount = root.querySelector('.tgm-ctx-mount');
    dom.modalMount = root.querySelector('.tgm-modal-mount');
    dom.lightboxMount = root.querySelector('.tgm-lightbox-mount');
  }

  function applySettingsClasses() {
    if (!shellEl || !core()) return;
    const s = core().getSettings();
    shellEl.classList.remove(
      'tgm-wp-classic', 'tgm-wp-doodle', 'tgm-wp-minimal', 'tgm-wp-night',
      'tgm-text-sm', 'tgm-text-md', 'tgm-text-lg'
    );
    shellEl.classList.add('tgm-wp-' + (s.wallpaper || 'classic'));
    shellEl.classList.add('tgm-text-' + (s.textSize || 'md'));
  }

  /* ------------------------------------------------------------------------
     Targeted Renderers (Zero focus loss!)
     ------------------------------------------------------------------------ */
  function renderDrawer() {
    if (!dom.drawer || !core()) return;
    const me = core().getCurrentUser() || { name: 'Пользователь', username: 'user' };
    const role = me.roleId ? core().getRole(me.roleId) : null;
    const isDark = ui.theme === 'dark';

    dom.drawer.innerHTML = [
      '<div class="tgm-drawer-head">',
        '<div class="tgm-drawer-user-top">',
          renderUserAvatarHtml(me, 'tgm-avatar-lg', false),
          '<button type="button" class="tgm-icon-btn" data-action="close-drawer" title="Закрыть">' + ICONS.close + '</button>',
        '</div>',
        '<div>',
          '<div class="tgm-drawer-name">' + esc(me.name) + '</div>',
          '<div class="tgm-drawer-handle">@' + esc(me.username || 'user') + (role ? ' · ' + esc(role.name) : '') + '</div>',
        '</div>',
      '</div>',
      '<div class="tgm-drawer-nav">',
        '<button type="button" class="tgm-drawer-item" data-action="modal-new-group">',
          '<span class="tgm-drawer-icon">' + ICONS.group + '</span>',
          '<span class="tgm-drawer-label">Новая группа</span>',
        '</button>',
        '<button type="button" class="tgm-drawer-item" data-action="modal-contacts">',
          '<span class="tgm-drawer-icon">' + ICONS.user + '</span>',
          '<span class="tgm-drawer-label">Контакты</span>',
        '</button>',
        '<button type="button" class="tgm-drawer-item" data-action="modal-calls">',
          '<span class="tgm-drawer-icon">' + ICONS.phone + '</span>',
          '<span class="tgm-drawer-label">Звонки</span>',
        '</button>',
        '<button type="button" class="tgm-drawer-item" data-action="open-saved">',
          '<span class="tgm-drawer-icon">' + ICONS.bookmarkOutline + '</span>',
          '<span class="tgm-drawer-label">Избранное</span>',
        '</button>',
        '<button type="button" class="tgm-drawer-item" data-action="modal-settings">',
          '<span class="tgm-drawer-icon">' + ICONS.settings + '</span>',
          '<span class="tgm-drawer-label">Настройки</span>',
        '</button>',
        '<div class="tgm-drawer-divider"></div>',
        '<div class="tgm-drawer-item" data-action="toggle-night-mode" role="button" tabindex="0">',
          '<span class="tgm-drawer-icon">' + ICONS.moon + '</span>',
          '<span class="tgm-drawer-label">Ночной режим</span>',
          '<label class="tgm-switch' + (isDark ? ' is-on' : '') + '" style="pointer-events:none">',
            '<input type="checkbox"' + (isDark ? ' checked' : '') + ' tabindex="-1">',
            '<span class="tgm-switch-track"></span>',
          '</label>',
        '</div>',
      '</div>',
      '<div class="tgm-drawer-footer">Telegram Desktop • Hub Laconio</div>'
    ].join('');
  }

  function renderChatRowHtml(chat, myId) {
    const isActive = chat.id === ui.activeChatId;
    const msgs = chat.messages || [];
    const lastMsg = msgs.length ? msgs[msgs.length - 1] : null;
    const typers = core().getTypingUsers(chat.id);
    const hasDraft = Boolean(chat.draft && String(chat.draft).trim());
    const unreadCnt = Number(chat.unreadCount) || 0;
    const isUnread = unreadCnt > 0 || Boolean(chat.markedUnread);

    const rowCls = [
      'tgm-chat-item',
      isActive ? 'is-active' : '',
      chat.pinned ? 'is-pinned' : '',
      chat.muted ? 'is-muted' : '',
      chat.type === 'saved' ? 'is-saved' : '',
      isUnread ? 'is-unread' : ''
    ].filter(Boolean).join(' ');

    // Top right meta: outgoing ticks + time
    let ticksHtml = '';
    if (!hasDraft && lastMsg && lastMsg.type !== 'service' && lastMsg.authorId === myId && chat.type !== 'saved') {
      ticksHtml = getTicksHtml(lastMsg.status);
    }
    const timeStr = lastMsg ? core().formatChatListTime(lastMsg.createdAt) : (chat.updatedAt ? core().formatChatListTime(chat.updatedAt) : '');

    // Bottom left preview
    let previewHtml = '';
    if (typers.length) {
      const label = chat.type === 'group'
        ? (String(typers[0].name || '').split(' ')[0] + ' печатает...')
        : 'печатает...';
      previewHtml = '<span class="tgm-typing-inline">' + esc(label) + '</span>';
    } else if (hasDraft && !isActive) {
      previewHtml = '<span class="tgm-draft-label">Черновик:</span><span class="tgm-preview-text">' + esc(chat.draft) + '</span>';
    } else if (hasDraft && isActive) {
      previewHtml = '<span class="tgm-draft-label">Черновик:</span><span class="tgm-preview-text">' + esc(chat.draft) + '</span>';
    } else if (lastMsg) {
      let senderPrefix = '';
      if (lastMsg.type !== 'service') {
        if (lastMsg.authorId === myId && chat.type !== 'saved') {
          senderPrefix = '<span class="tgm-preview-sender">Вы:</span>';
        } else if (chat.type === 'group') {
          const author = core().getUser(lastMsg.authorId);
          const first = author ? String(author.name || '').split(' ')[0] : '';
          if (first) senderPrefix = '<span class="tgm-preview-sender">' + esc(first) + ':</span>';
        }
      }
      previewHtml = senderPrefix + '<span class="tgm-preview-text">' + esc(stripInlineMarkdown(core().getMessagePreviewText(lastMsg))) + '</span>';
    } else {
      previewHtml = '<span class="tgm-preview-text">Нет сообщений</span>';
    }

    // Bottom right badges
    let badgesHtml = '';
    if (isUnread) {
      const badgeVal = unreadCnt > 0 ? String(unreadCnt) : '1';
      badgesHtml += '<span class="tgm-unread-badge' + (chat.muted ? ' is-muted' : '') + '">' + badgeVal + '</span>';
    }
    if (chat.pinned && !isUnread) {
      badgesHtml += '<span class="tgm-pin-icon" title="Закреплено">' + ICONS.pin + '</span>';
    } else if (chat.pinned && isUnread) {
      badgesHtml = '<span class="tgm-pin-icon" title="Закреплено">' + ICONS.pin + '</span>' + badgesHtml;
    }

    return [
      '<div class="' + rowCls + '" data-action="select-chat" data-chat-id="' + esc(chat.id) + '" role="option" aria-selected="' + (isActive ? 'true' : 'false') + '">',
        renderChatAvatarHtml(chat, '', true),
        '<div class="tgm-chat-body">',
          '<div class="tgm-chat-row-top">',
            '<div class="tgm-chat-title-wrap">',
              chat.type === 'group' ? '<span class="tgm-chat-group-icon" title="Группа">' + ICONS.group + '</span>' : '',
              '<span class="tgm-chat-title">' + esc(chat.title) + '</span>',
              chat.muted ? '<span class="tgm-mute-icon" title="Уведомления выключены">' + ICONS.mute + '</span>' : '',
            '</div>',
            '<div class="tgm-chat-meta">',
              ticksHtml,
              '<span class="tgm-chat-time">' + esc(timeStr) + '</span>',
            '</div>',
          '</div>',
          '<div class="tgm-chat-row-bottom">',
            '<div class="tgm-chat-preview">' + previewHtml + '</div>',
            badgesHtml ? '<div class="tgm-chat-badges">' + badgesHtml + '</div>' : '',
          '</div>',
        '</div>',
      '</div>'
    ].join('');
  }

  function renderChatList() {
    if (!dom.chatList || !core()) return;
    const me = core().getCurrentUser();
    const myId = me ? me.id : 'u-alexey';
    const q = ui.sidebarQuery.trim();

    if (dom.searchClear) {
      setHidden(dom.searchClear, !q);
    }

    if (!q) {
      const chats = core().getChats();
      if (!chats.length) {
        dom.chatList.innerHTML = '<div class="tgm-search-empty">Список чатов пуст.<br>Откройте меню, чтобы начать диалог или создать группу.</div>';
        return;
      }
      dom.chatList.innerHTML = chats.map(function (c) {
        return renderChatRowHtml(c, myId);
      }).join('');
      return;
    }

    // Global search results: chats, contacts, messages
    const res = core().searchChatsAndMessages(q);
    const parts = [];

    if (res.chats.length) {
      parts.push('<div class="tgm-list-section-label">Чаты и группы</div>');
      res.chats.forEach(function (c) {
        parts.push(renderChatRowHtml(c, myId));
      });
    }

    if (res.contacts.length) {
      parts.push('<div class="tgm-list-section-label">Контакты</div>');
      res.contacts.forEach(function (u) {
        const ls = core().formatLastSeen(u);
        parts.push([
          '<div class="tgm-chat-item" data-action="open-contact-dm" data-user-id="' + esc(u.id) + '">',
            renderUserAvatarHtml(u, '', true),
            '<div class="tgm-chat-body">',
              '<div class="tgm-chat-row-top">',
                '<div class="tgm-chat-title-wrap"><span class="tgm-chat-title">' + esc(u.name) + '</span></div>',
              '</div>',
              '<div class="tgm-chat-row-bottom">',
                '<div class="tgm-chat-preview"><span class="tgm-preview-text">' + esc(ls.text) + ' · @' + esc(u.username || '') + '</span></div>',
              '</div>',
            '</div>',
          '</div>'
        ].join(''));
      });
    }

    if (res.messages.length) {
      parts.push('<div class="tgm-list-section-label">Сообщения (' + res.messages.length + ')</div>');
      res.messages.forEach(function (hit) {
        const m = hit.message;
        const chat = hit.chat;
        const snippetHtml = core().formatMessageHtml(hit.snippet, { highlightQuery: q });
        parts.push([
          '<div class="tgm-chat-item" data-action="jump-search-hit" data-chat-id="' + esc(hit.chatId) + '" data-msg-id="' + esc(m.id) + '">',
            renderChatAvatarHtml(chat, '', false),
            '<div class="tgm-chat-body">',
              '<div class="tgm-chat-row-top">',
                '<div class="tgm-chat-title-wrap"><span class="tgm-chat-title">' + esc(chat.title) + '</span></div>',
                '<div class="tgm-chat-meta"><span class="tgm-chat-time">' + esc(core().formatChatListTime(m.createdAt)) + '</span></div>',
              '</div>',
              '<div class="tgm-chat-row-bottom">',
                '<div class="tgm-chat-preview"><span class="tgm-preview-text">' + snippetHtml + '</span></div>',
              '</div>',
            '</div>',
          '</div>'
        ].join(''));
      });
    }

    if (!parts.length) {
      parts.push('<div class="tgm-search-empty">По запросу «' + esc(q) + '» ничего не найдено</div>');
    }
    dom.chatList.innerHTML = parts.join('');
  }

  function renderMainVisibility() {
    const hasChat = Boolean(ui.activeChatId && core().getChat(ui.activeChatId));
    setHidden(dom.emptyState, hasChat);
    setHidden(dom.messagesWrap, !hasChat);
    setHidden(dom.composerArea, !hasChat);

    if (!hasChat) {
      setHidden(dom.chatHeader, true);
      setHidden(dom.selectBar, true);
      setHidden(dom.pinnedBar, true);
      setHidden(dom.searchBar, true);
      shellEl.classList.remove('is-chat-open');
    } else {
      setHidden(dom.chatHeader, ui.selectMode);
      setHidden(dom.selectBar, !ui.selectMode);
    }
  }

  function renderChatHeader() {
    if (!dom.chatHeader || !core()) return;
    const chat = ui.activeChatId ? core().getChat(ui.activeChatId) : null;
    renderMainVisibility();
    if (!chat) return;

    const sub = core().formatChatSubtitle(chat);
    const statusCls = [
      'tgm-header-status',
      sub.isOnline ? 'is-online' : '',
      sub.isTyping ? 'is-typing' : ''
    ].filter(Boolean).join(' ');

    const typingDots = sub.isTyping
      ? '<span class="tgm-typing-dots"><span></span><span></span><span></span></span>'
      : '';

    const moreMenuHtml = ui.moreMenuOpen ? [
      '<div class="tgm-dropdown-menu" role="menu">',
        chat.type !== 'saved'
          ? '<button type="button" class="tgm-ctx-item" data-action="start-video-call">' + ICONS.video + '<span>Видеозвонок</span></button>'
          : '',
        '<button type="button" class="tgm-ctx-item" data-action="enter-select-mode">' + ICONS.select + '<span>Выбрать сообщения</span></button>',
        chat.type !== 'saved'
          ? '<button type="button" class="tgm-ctx-item" data-action="toggle-mute-active">' + (chat.muted ? ICONS.bell : ICONS.mute) + '<span>' + (chat.muted ? 'Включить уведомления' : 'Выключить уведомления') + '</span></button>'
          : '',
        '<button type="button" class="tgm-ctx-item" data-action="toggle-inchat-search">' + ICONS.search + '<span>Поиск в чате</span></button>',
        '<div class="tgm-ctx-divider"></div>',
        '<button type="button" class="tgm-ctx-item" data-action="confirm-clear-chat" data-chat-id="' + esc(chat.id) + '">' + ICONS.trash + '<span>Очистить историю</span></button>',
        chat.type === 'private'
          ? '<button type="button" class="tgm-ctx-item is-danger" data-action="confirm-delete-chat" data-chat-id="' + esc(chat.id) + '">' + ICONS.trash + '<span>Удалить чат</span></button>'
          : '',
        chat.type === 'group'
          ? '<button type="button" class="tgm-ctx-item is-danger" data-action="confirm-leave-group" data-chat-id="' + esc(chat.id) + '">' + ICONS.leave + '<span>Покинуть группу</span></button>'
          : '',
      '</div>'
    ].join('') : '';

    dom.chatHeader.innerHTML = [
      '<button type="button" class="tgm-back-btn" data-action="mobile-back" title="Назад к чатам">' + ICONS.back + '</button>',
      '<div class="tgm-header-peer" data-action="toggle-info" title="Информация о чате">',
        renderChatAvatarHtml(chat, 'tgm-avatar-md', true),
        '<div class="tgm-header-info">',
          '<div class="tgm-header-title">' + esc(chat.title) + '</div>',
          '<div class="' + statusCls + '"><span>' + esc(sub.text) + '</span>' + typingDots + '</div>',
        '</div>',
      '</div>',
      '<div class="tgm-header-actions">',
        '<button type="button" class="tgm-icon-btn' + (ui.inChatSearchOpen ? ' is-active' : '') + '" data-action="toggle-inchat-search" title="Поиск в чате (Ctrl+F)">' + ICONS.search + '</button>',
        chat.type !== 'saved'
          ? '<button type="button" class="tgm-icon-btn" data-action="start-voice-call" title="Позвонить">' + ICONS.phone + '</button>'
          : '',
        '<button type="button" class="tgm-icon-btn' + (ui.infoOpen ? ' is-active' : '') + '" data-action="toggle-info" title="Информация">' + ICONS.info + '</button>',
        '<div class="tgm-more-wrap">',
          '<button type="button" class="tgm-icon-btn' + (ui.moreMenuOpen ? ' is-active' : '') + '" data-action="toggle-more-menu" title="Ещё">' + ICONS.more + '</button>',
          moreMenuHtml,
        '</div>',
      '</div>'
    ].join('');
  }

  function renderSelectBar() {
    if (!dom.selectBar) return;
    shellEl.classList.toggle('is-select-mode', ui.selectMode);
    if (!ui.selectMode || !ui.activeChatId) {
      setHidden(dom.selectBar, true);
      setHidden(dom.chatHeader, !ui.activeChatId);
      return;
    }
    setHidden(dom.chatHeader, true);
    setHidden(dom.selectBar, false);

    const count = ui.selectedMsgIds.size;
    dom.selectBar.innerHTML = [
      '<div class="tgm-select-actions">',
        '<span class="tgm-select-count">Выбрано: ' + count + '</span>',
        '<button type="button" class="tgm-btn tgm-btn-primary" data-action="select-forward"' + (count ? '' : ' disabled') + '>Переслать' + (count ? ' (' + count + ')' : '') + '</button>',
        '<button type="button" class="tgm-btn" data-action="select-copy"' + (count ? '' : ' disabled') + '>Копировать</button>',
        '<button type="button" class="tgm-btn tgm-btn-danger" data-action="select-delete"' + (count ? '' : ' disabled') + '>Удалить' + (count ? ' (' + count + ')' : '') + '</button>',
      '</div>',
      '<button type="button" class="tgm-btn tgm-btn-ghost" data-action="exit-select-mode">Отмена</button>'
    ].join('');
  }

  function renderPinnedBar() {
    if (!dom.pinnedBar || !core()) return;
    const pinned = ui.activeChatId ? core().getPinnedMessage(ui.activeChatId) : null;
    if (!pinned) {
      setHidden(dom.pinnedBar, true);
      dom.pinnedBar.innerHTML = '';
      return;
    }
    setHidden(dom.pinnedBar, false);
    dom.pinnedBar.innerHTML = [
      '<span class="tgm-pinned-accent"></span>',
      '<div class="tgm-pinned-body" data-action="jump-msg" data-msg-id="' + esc(pinned.id) + '">',
        '<div class="tgm-pinned-label">Закреплённое сообщение</div>',
        '<div class="tgm-pinned-text">' + esc(stripInlineMarkdown(core().getMessagePreviewText(pinned))) + '</div>',
      '</div>',
      '<button type="button" class="tgm-pinned-unpin" data-action="unpin-active" title="Открепить">' + ICONS.close + '</button>'
    ].join('');
  }

  function renderInChatSearchStatus() {
    if (!dom.searchBar) return;
    setHidden(dom.searchBar, !ui.inChatSearchOpen || !ui.activeChatId);
    if (!ui.inChatSearchOpen) return;

    const q = ui.inChatSearchQuery.trim();
    if (!q) {
      dom.inChatSearchCount.textContent = '';
    } else if (!ui.inChatSearchHits.length) {
      dom.inChatSearchCount.textContent = '0 совпадений';
    } else {
      dom.inChatSearchCount.textContent = (ui.inChatSearchIdx + 1) + ' из ' + ui.inChatSearchHits.length;
    }
  }

  function renderVoiceCardHtml(msg) {
    const v = msg.voice || {};
    const wave = Array.isArray(v.waveform) && v.waveform.length ? v.waveform : [30, 55, 40, 80, 62, 48, 70, 35, 90, 60, 44, 75, 50, 30, 66, 82, 42, 58, 72, 36, 52, 64, 40, 28];
    const vp = ui.voicePlayer;
    const isCurrent = vp.chatId === msg.chatId && vp.msgId === msg.id;
    const isPlaying = isCurrent && vp.playing;
    const progress = isCurrent ? vp.progress : 0;
    const playedCount = Math.round(progress * wave.length);
    const durSec = Number(v.durationSec) || 1;
    const displaySec = isCurrent && progress > 0 && progress < 1
      ? Math.max(0, Math.round(progress * durSec))
      : durSec;
    const speed = isCurrent ? vp.speed : 1;

    const barsHtml = wave.map(function (amp, idx) {
      const pct = Math.max(18, Math.min(100, Number(amp) || 40));
      const playedCls = idx < playedCount ? ' is-played' : '';
      return '<span class="tgm-voice-bar' + playedCls + '" data-bar-idx="' + idx + '" style="height:' + pct + '%"></span>';
    }).join('');

    return [
      '<div class="tgm-voice-card" data-voice-msg-id="' + esc(msg.id) + '">',
        '<button type="button" class="tgm-voice-play-btn" data-action="voice-toggle" data-msg-id="' + esc(msg.id) + '" title="' + (isPlaying ? 'Пауза' : 'Воспроизвести') + '">',
          isPlaying ? ICONS.pause : ICONS.play,
        '</button>',
        '<div class="tgm-voice-body">',
          '<div class="tgm-voice-wave" data-action="voice-seek" data-msg-id="' + esc(msg.id) + '">' + barsHtml + '</div>',
          '<div class="tgm-voice-footer">',
            '<span class="tgm-voice-dur">' + esc(core().formatDuration(displaySec)) + '</span>',
            '<button type="button" class="tgm-voice-speed" data-action="voice-speed" data-msg-id="' + esc(msg.id) + '" title="Скорость воспроизведения">' + speed + 'x</button>',
          '</div>',
        '</div>',
      '</div>'
    ].join('');
  }

  function renderMessageBubbleHtml(chat, msg, meta) {
    const isOut = meta.isOut;
    const hlQuery = ui.inChatSearchOpen ? ui.inChatSearchQuery.trim() : '';

    const isSticker = msg.type === 'sticker';
    const isPhotoOnly = msg.type === 'photo' && !((msg.photo && msg.photo.caption) || msg.text);

    const bubbleCls = [
      'tgm-bubble',
      meta.isLastInGroup && !isSticker ? 'has-tail' : '',
      isSticker ? 'is-sticker' : '',
      isPhotoOnly ? 'is-photo-only' : ''
    ].filter(Boolean).join(' ');

    const parts = [];

    // Group sender name on first incoming bubble in group
    if (chat.type === 'group' && !isOut && meta.isFirstInGroup && !isSticker) {
      const author = core().getUser(msg.authorId);
      const authorColor = core().getAuthorColor(msg.authorId);
      parts.push(
        '<div class="tgm-msg-author" style="color:' + esc(authorColor) + '" data-action="open-author-dm" data-user-id="' + esc(msg.authorId) + '">' +
        esc(author ? author.name : 'Участник') + '</div>'
      );
    }

    // Forwarded header
    if (msg.forwardedFrom) {
      const fwd = msg.forwardedFrom;
      const canJump = Boolean(fwd.sourceChatId && fwd.sourceMsgId && core().getChat(fwd.sourceChatId));
      const jumpAttrs = canJump
        ? ' data-action="jump-forwarded" data-chat-id="' + esc(fwd.sourceChatId) + '" data-msg-id="' + esc(fwd.sourceMsgId) + '" title="Перейти к оригиналу"'
        : '';
      parts.push(
        '<div class="tgm-fwd-label' + (canJump ? ' is-clickable' : '') + '"' + jumpAttrs + '>' +
        '<span>Переслано от <strong>' + esc(fwd.name || 'Пользователь') + '</strong></span>' +
        (canJump ? ' ↗' : '') +
        '</div>'
      );
    }

    // Reply quote block
    if (msg.replyToId) {
      const rp = core().getReplyPreview(chat.id, msg.replyToId);
      if (rp) {
        parts.push([
          '<div class="tgm-reply-quote" data-action="jump-msg" data-msg-id="' + esc(rp.id) + '" title="Перейти к сообщению">',
            '<div class="tgm-reply-author">' + esc(rp.authorName) + '</div>',
            '<div class="tgm-reply-text">' + esc(stripInlineMarkdown(rp.snippet)) + '</div>',
          '</div>'
        ].join(''));
      }
    }

    // Body by type
    if (msg.type === 'photo' && msg.photo) {
      const cap = msg.photo.caption || msg.text || '';
      parts.push([
        '<div class="tgm-photo-card">',
          '<img class="tgm-photo-img" src="' + esc(msg.photo.dataUrl) + '" alt="Фото" data-action="open-lightbox" data-msg-id="' + esc(msg.id) + '">',
          cap ? '<div class="tgm-photo-caption tgm-msg-text">' + core().formatMessageHtml(cap, { highlightQuery: hlQuery }) + '</div>' : '',
        '</div>'
      ].join(''));
    } else if (msg.type === 'file' && msg.file) {
      parts.push([
        '<div class="tgm-file-card" data-action="download-file" data-msg-id="' + esc(msg.id) + '" title="Скачать файл">',
          '<span class="tgm-file-icon">' + ICONS.file + '</span>',
          '<div class="tgm-file-info">',
            '<div class="tgm-file-name">' + esc(msg.file.name) + '</div>',
            '<div class="tgm-file-size">' + esc(core().formatFileSize(msg.file.size)) + '</div>',
          '</div>',
        '</div>'
      ].join(''));
      if (msg.text) {
        parts.push('<div class="tgm-msg-text">' + core().formatMessageHtml(msg.text, { highlightQuery: hlQuery }) + '</div>');
      }
    } else if (msg.type === 'voice' && msg.voice) {
      parts.push(renderVoiceCardHtml(msg));
    } else if (msg.type === 'sticker' && msg.sticker) {
      const st = msg.sticker;
      const svgArt = st.svg || (core().getSticker(st.packId, st.stickerId || st.id) || {}).svg || '';
      parts.push(
        '<div class="tgm-sticker-wrap" title="' + esc(st.label || st.emoji || 'Стикер') + '">' +
        (svgArt || '<span style="font-size:84px">' + esc(st.emoji || '😊') + '</span>') +
        '</div>'
      );
    } else if (msg.type === 'invite' && msg.invite) {
      const inv = msg.invite;
      parts.push([
        '<div class="tgm-invite-card">',
          '<div class="tgm-invite-title">' + esc(inv.targetName || 'Приглашение CRM') + '</div>',
          '<div class="tgm-invite-desc">' + esc([inv.serverName, inv.spaceName].filter(Boolean).join(' · ') || 'Hub Laconio') + '</div>',
          msg.text ? '<div class="tgm-msg-text" style="font-size:12.5px">' + core().formatMessageHtml(msg.text, { highlightQuery: hlQuery }) + '</div>' : '',
          '<button type="button" class="tgm-invite-btn" data-action="open-invite" data-msg-id="' + esc(msg.id) + '">Открыть в CRM</button>',
        '</div>'
      ].join(''));
    } else {
      parts.push('<div class="tgm-msg-text">' + core().formatMessageHtml(msg.text || '', { highlightQuery: hlQuery }) + '</div>');
    }

    // Meta: edited + time + ticks
    const metaPillCls = (isSticker || isPhotoOnly) ? ' is-pill' : '';
    const ticksHtml = isOut && chat.type !== 'saved' ? getTicksHtml(msg.status) : '';
    const editedHtml = msg.editedAt ? '<span class="tgm-msg-edited">изм.</span>' : '';
    parts.push(
      '<span class="tgm-msg-meta' + metaPillCls + '">' +
      editedHtml +
      '<span class="tgm-msg-time">' + esc(core().formatTime(msg.createdAt)) + '</span>' +
      ticksHtml +
      '</span>'
    );

    return '<div class="' + bubbleCls + '">' + parts.join('') + '</div>';
  }

  function renderMessages(opts) {
    if (!dom.messagesList || !core()) return;
    const chat = ui.activeChatId ? core().getChat(ui.activeChatId) : null;
    if (!chat) {
      dom.messagesList.innerHTML = '';
      return;
    }

    const preserveScroll = opts && opts.preserveScroll;
    const prevScrollTop = dom.messagesList.scrollTop;
    const prevWasNearBottom = isListNearBottom();

    const me = core().getCurrentUser();
    const myId = me ? me.id : 'u-alexey';
    const msgs = chat.messages || [];

    if (!msgs.length) {
      const hint = chat.type === 'saved'
        ? 'Здесь можно хранить личные заметки, файлы и пересланные сообщения.'
        : 'Сообщений пока нет. Напишите первое сообщение!';
      dom.messagesList.innerHTML = '<div class="tgm-service-pill" style="margin-top:auto;margin-bottom:auto">' + esc(hint) + '</div>';
      updateScrollBottomBtn();
      return;
    }

    const html = [];
    let lastDayKey = '';

    for (let i = 0; i < msgs.length; i++) {
      const m = msgs[i];
      const dayKey = new Date(m.createdAt || 0).toDateString();
      if (dayKey !== lastDayKey) {
        html.push('<div class="tgm-date-pill">' + esc(core().formatDateDivider(m.createdAt)) + '</div>');
        lastDayKey = dayKey;
      }

      if (m.type === 'service') {
        const jumpId = m.service && m.service.messageId;
        html.push(
          '<div class="tgm-service-pill"' +
          (jumpId ? ' style="cursor:pointer" data-action="jump-msg" data-msg-id="' + esc(jumpId) + '"' : '') +
          '>' + esc(m.text) + '</div>'
        );
        continue;
      }

      const isOut = chat.type === 'saved' ? true : (m.authorId === myId);
      const prev = i > 0 ? msgs[i - 1] : null;
      const next = i < msgs.length - 1 ? msgs[i + 1] : null;

      const sameAsPrev = Boolean(
        prev && prev.type !== 'service' &&
        prev.authorId === m.authorId &&
        new Date(prev.createdAt || 0).toDateString() === dayKey &&
        Math.abs((m.createdAt || 0) - (prev.createdAt || 0)) <= 5 * 60 * 1000
      );
      const sameAsNext = Boolean(
        next && next.type !== 'service' &&
        next.authorId === m.authorId &&
        new Date(next.createdAt || 0).toDateString() === dayKey &&
        Math.abs((next.createdAt || 0) - (m.createdAt || 0)) <= 5 * 60 * 1000
      );

      const isFirstInGroup = !sameAsPrev;
      const isLastInGroup = !sameAsNext;
      const isSelected = ui.selectedMsgIds.has(m.id);
      const isSearchCurrent = ui.inChatSearchOpen && ui.inChatSearchIdx >= 0 && ui.inChatSearchHits[ui.inChatSearchIdx] === m.id;

      const rowCls = [
        'tgm-msg-row',
        isOut ? 'is-out' : 'is-in',
        sameAsPrev ? 'is-grouped' : '',
        isFirstInGroup ? 'is-first-in-group' : '',
        isLastInGroup ? 'is-last-in-group' : '',
        isSelected ? 'is-selected' : '',
        isSearchCurrent ? 'is-search-current' : '',
        m.type === 'sticker' ? 'is-sticker-row' : ''
      ].filter(Boolean).join(' ');

      let avatarColHtml = '';
      if (chat.type === 'group' && !isOut) {
        if (isLastInGroup) {
          const author = core().getUser(m.authorId);
          avatarColHtml = '<div class="tgm-msg-avatar-col" data-action="open-author-dm" data-user-id="' + esc(m.authorId) + '">' +
            renderUserAvatarHtml(author, 'tgm-avatar-sm', false) + '</div>';
        } else {
          avatarColHtml = '<div class="tgm-msg-avatar-col"></div>';
        }
      }

      html.push([
        '<div class="' + rowCls + '" data-msg-id="' + esc(m.id) + '" data-author-id="' + esc(m.authorId) + '">',
          '<span class="tgm-msg-checkbox" data-action="toggle-select-msg" data-msg-id="' + esc(m.id) + '">' + ICONS.check + '</span>',
          avatarColHtml,
          renderMessageBubbleHtml(chat, m, {
            isOut: isOut,
            isFirstInGroup: isFirstInGroup,
            isLastInGroup: isLastInGroup
          }),
        '</div>'
      ].join(''));
    }

    dom.messagesList.innerHTML = html.join('');

    if (opts && opts.scrollToBottom) {
      scrollToBottom(false);
    } else if (preserveScroll && !prevWasNearBottom) {
      dom.messagesList.scrollTop = prevScrollTop;
    } else if (!preserveScroll && prevWasNearBottom) {
      scrollToBottom(false);
    }
    updateScrollBottomBtn();
  }

  function renderComposerContext() {
    if (!dom.composerContext || !core()) return;
    if (!ui.activeChatId || (!ui.replyToId && !ui.editMsgId)) {
      setHidden(dom.composerContext, true);
      dom.composerContext.innerHTML = '';
      updateSendMicButton();
      return;
    }

    if (ui.editMsgId) {
      const msg = core().getMessage(ui.activeChatId, ui.editMsgId);
      if (!msg) {
        ui.editMsgId = null;
        setHidden(dom.composerContext, true);
        updateSendMicButton();
        return;
      }
      setHidden(dom.composerContext, false);
      dom.composerContext.innerHTML = [
        '<span class="tgm-ctx-icon">' + ICONS.edit + '</span>',
        '<div class="tgm-ctx-body">',
          '<div class="tgm-ctx-title">Редактирование сообщения</div>',
          '<div class="tgm-ctx-preview">' + esc(stripInlineMarkdown(core().getMessagePreviewText(msg))) + '</div>',
        '</div>',
        '<button type="button" class="tgm-ctx-close" data-action="cancel-composer-ctx" title="Отмена">' + ICONS.close + '</button>'
      ].join('');
    } else if (ui.replyToId) {
      const rp = core().getReplyPreview(ui.activeChatId, ui.replyToId);
      if (!rp) {
        ui.replyToId = null;
        setHidden(dom.composerContext, true);
        updateSendMicButton();
        return;
      }
      setHidden(dom.composerContext, false);
      dom.composerContext.innerHTML = [
        '<span class="tgm-ctx-icon">' + ICONS.reply + '</span>',
        '<div class="tgm-ctx-body">',
          '<div class="tgm-ctx-title">Ответ для ' + esc(rp.authorName) + '</div>',
          '<div class="tgm-ctx-preview">' + esc(stripInlineMarkdown(rp.snippet)) + '</div>',
        '</div>',
        '<button type="button" class="tgm-ctx-close" data-action="cancel-composer-ctx" title="Отмена">' + ICONS.close + '</button>'
      ].join('');
    }
    updateSendMicButton();
  }

  function updateSendMicButton() {
    if (!dom.composerInput || !dom.sendBtn || !dom.micBtn) return;
    const hasText = dom.composerInput.value.trim().length > 0;
    const showSend = hasText || Boolean(ui.editMsgId);
    setHidden(dom.sendBtn, !showSend);
    setHidden(dom.micBtn, showSend);
    dom.sendBtn.innerHTML = ui.editMsgId ? ICONS.check : ICONS.send;
    dom.sendBtn.title = ui.editMsgId ? 'Сохранить изменения' : 'Отправить';
  }

  function autoResizeComposer() {
    if (!dom.composerInput) return;
    dom.composerInput.style.height = 'auto';
    const next = Math.min(150, Math.max(36, dom.composerInput.scrollHeight));
    dom.composerInput.style.height = next + 'px';
  }

  function renderEmojiPopoverBody() {
    if (!dom.emojiPopover) return;
    dom.emojiPopover.classList.toggle('is-open', ui.emojiOpen);
    if (dom.emojiToggle) dom.emojiToggle.classList.toggle('is-active', ui.emojiOpen);
    if (!ui.emojiOpen) return;

    const tabs = dom.emojiPopover.querySelectorAll('.tgm-emoji-tab');
    tabs.forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-tab') === ui.emojiTab);
    });

    const isEmoji = ui.emojiTab === 'emoji';
    setHidden(dom.emojiSearchWrap, !isEmoji);
    setHidden(dom.emojiBody, !isEmoji);
    setHidden(dom.stickerBody, isEmoji);

    if (isEmoji) {
      const idx = buildEmojiIndex();
      const q = ui.emojiQuery.trim().toLowerCase();
      if (q) {
        const hits = idx.all.filter(function (it) {
          return it.ch.includes(q) || it.search.includes(q);
        }).slice(0, 96);
        if (!hits.length) {
          dom.emojiBody.innerHTML = '<div class="tgm-media-empty">Ничего не найдено</div>';
        } else {
          dom.emojiBody.innerHTML = '<div class="tgm-emoji-cat-title">Результаты поиска</div><div class="tgm-emoji-grid">' +
            hits.map(function (it) {
              return '<button type="button" class="tgm-emoji-btn" data-action="insert-emoji" data-emoji="' + esc(it.ch) + '">' + esc(it.ch) + '</button>';
            }).join('') + '</div>';
        }
      } else {
        dom.emojiBody.innerHTML = idx.categories.map(function (cat) {
          return '<div class="tgm-emoji-cat-title">' + esc(cat.label) + '</div><div class="tgm-emoji-grid">' +
            cat.items.map(function (it) {
              return '<button type="button" class="tgm-emoji-btn" data-action="insert-emoji" data-emoji="' + esc(it.ch) + '">' + esc(it.ch) + '</button>';
            }).join('') + '</div>';
        }).join('');
      }
    } else {
      const packs = core().getStickerPacks();
      dom.stickerBody.innerHTML = packs.map(function (pack) {
        return '<div class="tgm-sticker-pack-title">' + esc(pack.icon + ' ' + pack.title) + '</div>' +
          '<div class="tgm-sticker-grid">' +
          pack.stickers.map(function (st) {
            return '<button type="button" class="tgm-sticker-btn" data-action="send-sticker" data-pack-id="' + esc(pack.id) + '" data-sticker-id="' + esc(st.id) + '" title="' + esc(st.label) + '">' +
              '<span class="tgm-sticker-art">' + st.svg + '</span>' +
              '<span class="tgm-sticker-caption">' + esc(st.label) + '</span>' +
            '</button>';
          }).join('') + '</div>';
      }).join('');
    }
  }

  function renderInfoPanel() {
    if (!dom.infoPanel || !shellEl || !core()) return;
    const chat = ui.activeChatId ? core().getChat(ui.activeChatId) : null;
    const shouldShow = Boolean(ui.infoOpen && chat);
    shellEl.classList.toggle('is-info-open', shouldShow);
    dom.infoPanel.classList.toggle('is-open', shouldShow);

    if (!shouldShow) return;

    const me = core().getCurrentUser();
    const myId = me ? me.id : 'u-alexey';
    const sub = core().formatChatSubtitle(chat);
    const peer = chat.type === 'private' ? core().getUser(chat.peerUserId) : null;
    const role = peer && peer.roleId ? core().getRole(peer.roleId) : null;
    const shared = core().getSharedMedia(chat.id);
    const isAdmin = chat.type === 'group' && (
      chat.creatorId === myId || (Array.isArray(chat.adminIds) && chat.adminIds.includes(myId))
    );

    const headTitle = chat.type === 'group' ? 'О группе' : (chat.type === 'saved' ? 'Избранное' : 'Информация');

    // Metadata rows
    const metaRows = [];
    const bioText = chat.type === 'private'
      ? (peer && peer.title) || chat.description || ''
      : (chat.description || '');
    if (bioText) {
      metaRows.push(
        '<div class="tgm-info-row">' +
          '<span class="tgm-info-row-icon">' + ICONS.infoCircle + '</span>' +
          '<div class="tgm-info-row-body">' +
            '<div class="tgm-info-val">' + esc(bioText) + '</div>' +
            '<div class="tgm-info-label">' + (chat.type === 'group' ? 'Описание' : 'О себе') + '</div>' +
          '</div>' +
        '</div>'
      );
    }
    if (peer && peer.username) {
      metaRows.push(
        '<div class="tgm-info-row" style="cursor:pointer" data-action="copy-username" data-username="' + esc(peer.username) + '" title="Нажмите, чтобы скопировать">' +
          '<span class="tgm-info-row-icon">' + ICONS.at + '</span>' +
          '<div class="tgm-info-row-body">' +
            '<div class="tgm-info-val">@' + esc(peer.username) + '</div>' +
            '<div class="tgm-info-label">Имя пользователя</div>' +
          '</div>' +
        '</div>'
      );
    }
    if (role) {
      metaRows.push(
        '<div class="tgm-info-row">' +
          '<span class="tgm-info-row-icon">' + ICONS.user + '</span>' +
          '<div class="tgm-info-row-body">' +
            '<div class="tgm-info-val">' + esc(role.name) + '</div>' +
            '<div class="tgm-info-label">Роль в Hub Laconio</div>' +
          '</div>' +
        '</div>'
      );
    }
    if (peer && bridge && typeof bridge.openUserProfile === 'function') {
      metaRows.push(
        '<div class="tgm-info-row" style="cursor:pointer" data-action="open-crm-profile" data-user-id="' + esc(peer.id) + '">' +
          '<span class="tgm-info-row-icon">' + ICONS.link + '</span>' +
          '<div class="tgm-info-row-body">' +
            '<div class="tgm-info-val" style="color:var(--tgm-accent-strong);font-weight:600">Открыть профиль CRM</div>' +
          '</div>' +
        '</div>'
      );
    }
    if (chat.type !== 'saved') {
      metaRows.push(
        '<div class="tgm-info-row" style="cursor:pointer" data-action="toggle-mute-active">' +
          '<span class="tgm-info-row-icon">' + (chat.muted ? ICONS.mute : ICONS.bell) + '</span>' +
          '<div class="tgm-info-row-body">' +
            '<div class="tgm-info-val">Уведомления</div>' +
            '<div class="tgm-info-label">' + (chat.muted ? 'Выключены' : 'Включены') + '</div>' +
          '</div>' +
          '<label class="tgm-switch' + (!chat.muted ? ' is-on' : '') + '" style="pointer-events:none">' +
            '<input type="checkbox"' + (!chat.muted ? ' checked' : '') + ' tabindex="-1">' +
            '<span class="tgm-switch-track"></span>' +
          '</label>' +
        '</div>'
      );
    }

    // Shared Media Tab Content
    let mediaHtml = '';
    if (ui.infoMediaTab === 'photos') {
      if (!shared.photos.length) {
        mediaHtml = '<div class="tgm-media-empty">Нет фотографий</div>';
      } else {
        mediaHtml = '<div class="tgm-media-grid">' + shared.photos.map(function (m) {
          return '<button type="button" class="tgm-media-thumb" data-action="open-lightbox" data-msg-id="' + esc(m.id) + '" title="Открыть фото">' +
            '<img src="' + esc(m.photo.dataUrl) + '" alt="Фото"></button>';
        }).join('') + '</div>';
      }
    } else if (ui.infoMediaTab === 'files') {
      if (!shared.files.length) {
        mediaHtml = '<div class="tgm-media-empty">Нет файлов</div>';
      } else {
        mediaHtml = '<div class="tgm-media-list">' + shared.files.map(function (m) {
          return '<div class="tgm-media-item" data-action="download-file" data-msg-id="' + esc(m.id) + '">' +
            '<span class="tgm-file-icon" style="width:34px;height:34px">' + ICONS.file + '</span>' +
            '<div class="tgm-file-info">' +
              '<div class="tgm-file-name">' + esc(m.file.name) + '</div>' +
              '<div class="tgm-file-size">' + esc(core().formatFileSize(m.file.size) + ' · ' + core().formatChatListTime(m.createdAt)) + '</div>' +
            '</div>' +
          '</div>';
        }).join('') + '</div>';
      }
    } else if (ui.infoMediaTab === 'links') {
      if (!shared.links.length) {
        mediaHtml = '<div class="tgm-media-empty">Нет ссылок</div>';
      } else {
        mediaHtml = '<div class="tgm-media-list">' + shared.links.map(function (item) {
          return '<a class="tgm-media-item" href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">' +
            '<span class="tgm-file-icon" style="width:34px;height:34px">' + ICONS.link + '</span>' +
            '<div class="tgm-file-info">' +
              '<div class="tgm-file-name" style="color:var(--tgm-link)">' + esc(item.url) + '</div>' +
              '<div class="tgm-file-size">' + esc(core().formatChatListTime(item.createdAt)) + '</div>' +
            '</div>' +
          '</a>';
        }).join('') + '</div>';
      }
    } else if (ui.infoMediaTab === 'voice') {
      if (!shared.voice.length) {
        mediaHtml = '<div class="tgm-media-empty">Нет голосовых сообщений</div>';
      } else {
        mediaHtml = '<div class="tgm-media-list">' + shared.voice.map(function (m) {
          const author = core().getUser(m.authorId);
          const isPlaying = ui.voicePlayer.playing && ui.voicePlayer.msgId === m.id;
          return '<div class="tgm-media-item" data-action="voice-toggle" data-msg-id="' + esc(m.id) + '">' +
            '<span class="tgm-file-icon" style="width:34px;height:34px">' + (isPlaying ? ICONS.pause : ICONS.play) + '</span>' +
            '<div class="tgm-file-info">' +
              '<div class="tgm-file-name">' + esc(author ? author.name : 'Голосовое') + '</div>' +
              '<div class="tgm-file-size">' + esc(core().formatDuration(m.voice.durationSec) + ' · ' + core().formatChatListTime(m.createdAt)) + '</div>' +
            '</div>' +
          '</div>';
        }).join('') + '</div>';
      }
    }

    // Group Members Section
    let membersHtml = '';
    if (chat.type === 'group') {
      const mIds = Array.isArray(chat.memberIds) ? chat.memberIds : [];
      const adminSet = new Set(Array.isArray(chat.adminIds) ? chat.adminIds : []);
      if (chat.creatorId) adminSet.add(chat.creatorId);

      membersHtml = [
        '<div class="tgm-info-divider"></div>',
        '<div class="tgm-members-section">',
          '<div class="tgm-members-head">',
            '<span>Участники (' + mIds.length + ')</span>',
            '<button type="button" class="tgm-text-btn" data-action="modal-add-members">+ Добавить</button>',
          '</div>',
          '<div class="tgm-members-list">',
            mIds.map(function (uidVal) {
              const u = core().getUser(uidVal);
              if (!u) return '';
              const ls = core().formatLastSeen(u);
              const memberIsAdmin = adminSet.has(u.id);
              const canManage = isAdmin && u.id !== myId;
              return [
                '<div class="tgm-member-item">',
                  renderUserAvatarHtml(u, 'tgm-avatar-sm', true),
                  '<div class="tgm-member-info" style="cursor:pointer" data-action="open-author-dm" data-user-id="' + esc(u.id) + '">',
                    '<div class="tgm-member-name">' + esc(u.name) + (u.id === myId ? ' (вы)' : '') + '</div>',
                    '<div class="tgm-member-status' + (ls.isOnline ? ' is-online' : '') + '">' + esc(ls.text) + '</div>',
                  '</div>',
                  memberIsAdmin ? '<span class="tgm-member-badge" ' + (canManage ? 'style="cursor:pointer" data-action="toggle-member-admin" data-user-id="' + esc(u.id) + '" title="Снять права админа"' : '') + '>админ</span>' : '',
                  canManage
                    ? '<button type="button" class="tgm-member-remove" data-action="remove-group-member" data-user-id="' + esc(u.id) + '" title="Удалить из группы">' + ICONS.close + '</button>'
                    : '',
                '</div>'
              ].join('');
            }).join(''),
          '</div>',
        '</div>'
      ].join('');
    }

    dom.infoPanel.innerHTML = [
      '<div class="tgm-info-head">',
        '<span class="tgm-info-title">' + esc(headTitle) + '</span>',
        '<div style="display:flex;align-items:center;gap:2px">',
          chat.type === 'group'
            ? '<button type="button" class="tgm-icon-btn" data-action="modal-edit-group" title="Редактировать группу">' + ICONS.edit + '</button>'
            : '',
          '<button type="button" class="tgm-icon-btn" data-action="close-info" title="Закрыть">' + ICONS.close + '</button>',
        '</div>',
      '</div>',
      '<div class="tgm-info-scroll">',
        '<div class="tgm-info-profile">',
          renderChatAvatarHtml(chat, 'tgm-avatar-lg', true),
          '<div class="tgm-info-profile-meta">',
            '<div class="tgm-info-name">' + esc(chat.title) + '</div>',
            '<div class="tgm-info-status' + (sub.isOnline ? ' is-online' : '') + '">' + esc(sub.text) + '</div>',
          '</div>',
        '</div>',
        '<div class="tgm-info-section">' + metaRows.join('') + '</div>',
        '<div class="tgm-info-divider"></div>',
        '<div class="tgm-media-tabs">',
          '<button type="button" class="tgm-media-tab' + (ui.infoMediaTab === 'photos' ? ' is-active' : '') + '" data-action="info-media-tab" data-tab="photos">Медиа' + (shared.photos.length ? ' ' + shared.photos.length : '') + '</button>',
          '<button type="button" class="tgm-media-tab' + (ui.infoMediaTab === 'files' ? ' is-active' : '') + '" data-action="info-media-tab" data-tab="files">Файлы' + (shared.files.length ? ' ' + shared.files.length : '') + '</button>',
          '<button type="button" class="tgm-media-tab' + (ui.infoMediaTab === 'links' ? ' is-active' : '') + '" data-action="info-media-tab" data-tab="links">Ссылки' + (shared.links.length ? ' ' + shared.links.length : '') + '</button>',
          '<button type="button" class="tgm-media-tab' + (ui.infoMediaTab === 'voice' ? ' is-active' : '') + '" data-action="info-media-tab" data-tab="voice">Голосовые' + (shared.voice.length ? ' ' + shared.voice.length : '') + '</button>',
        '</div>',
        '<div class="tgm-media-content">' + mediaHtml + '</div>',
        membersHtml,
        '<div class="tgm-info-divider"></div>',
        '<div class="tgm-info-actions">',
          '<button type="button" class="tgm-info-action-btn" data-action="toggle-inchat-search">' + ICONS.search + '<span>Поиск в чате</span></button>',
          '<button type="button" class="tgm-info-action-btn" data-action="confirm-clear-chat" data-chat-id="' + esc(chat.id) + '">' + ICONS.trash + '<span>Очистить историю</span></button>',
          chat.type === 'private'
            ? '<button type="button" class="tgm-info-action-btn is-danger" data-action="confirm-delete-chat" data-chat-id="' + esc(chat.id) + '">' + ICONS.trash + '<span>Удалить чат</span></button>'
            : '',
          chat.type === 'group'
            ? '<button type="button" class="tgm-info-action-btn is-danger" data-action="confirm-leave-group" data-chat-id="' + esc(chat.id) + '">' + ICONS.leave + '<span>Покинуть группу</span></button>'
            : '',
        '</div>',
      '</div>'
    ].join('');
  }

  /* ------------------------------------------------------------------------
     Context Menus, Modals & Lightbox
     ------------------------------------------------------------------------ */
  function closeContextMenu() {
    ui.ctxMenu = null;
    if (dom.ctxMount) dom.ctxMount.innerHTML = '';
  }

  function openContextMenu(spec) {
    ui.ctxMenu = spec;
    ui.moreMenuOpen = false;
    renderChatHeader();
    renderContextMenu();
  }

  function renderContextMenu() {
    if (!dom.ctxMount) return;
    const cm = ui.ctxMenu;
    if (!cm) {
      dom.ctxMount.innerHTML = '';
      return;
    }

    const items = [];
    if (cm.type === 'chat') {
      const chat = core().getChat(cm.chatId);
      if (!chat) { closeContextMenu(); return; }
      const isUnread = (Number(chat.unreadCount) || 0) > 0 || Boolean(chat.markedUnread);

      items.push(
        '<button type="button" class="tgm-ctx-item" data-action="ctx-pin-chat" data-chat-id="' + esc(chat.id) + '">' +
        ICONS.pin + '<span>' + (chat.pinned ? 'Открепить' : 'Закрепить') + '</span></button>'
      );
      if (chat.type !== 'saved') {
        items.push(
          '<button type="button" class="tgm-ctx-item" data-action="ctx-mute-chat" data-chat-id="' + esc(chat.id) + '">' +
          (chat.muted ? ICONS.bell : ICONS.mute) + '<span>' + (chat.muted ? 'Включить уведомления' : 'Выключить уведомления') + '</span></button>'
        );
        items.push(
          '<button type="button" class="tgm-ctx-item" data-action="ctx-unread-chat" data-chat-id="' + esc(chat.id) + '">' +
          ICONS.unread + '<span>' + (isUnread ? 'Пометить прочитанным' : 'Пометить непрочитанным') + '</span></button>'
        );
      }
      items.push(
        '<button type="button" class="tgm-ctx-item" data-action="ctx-info-chat" data-chat-id="' + esc(chat.id) + '">' +
        ICONS.infoCircle + '<span>Информация</span></button>'
      );
      items.push('<div class="tgm-ctx-divider"></div>');
      items.push(
        '<button type="button" class="tgm-ctx-item" data-action="confirm-clear-chat" data-chat-id="' + esc(chat.id) + '">' +
        ICONS.trash + '<span>Очистить историю</span></button>'
      );
      if (chat.type === 'private') {
        items.push(
          '<button type="button" class="tgm-ctx-item is-danger" data-action="confirm-delete-chat" data-chat-id="' + esc(chat.id) + '">' +
          ICONS.trash + '<span>Удалить чат</span></button>'
        );
      } else if (chat.type === 'group') {
        items.push(
          '<button type="button" class="tgm-ctx-item is-danger" data-action="confirm-leave-group" data-chat-id="' + esc(chat.id) + '">' +
          ICONS.leave + '<span>Покинуть группу</span></button>'
        );
      }
    } else if (cm.type === 'msg') {
      const chat = core().getChat(cm.chatId);
      const msg = core().getMessage(cm.chatId, cm.msgId);
      if (!chat || !msg || msg.type === 'service') { closeContextMenu(); return; }
      const me = core().getCurrentUser();
      const myId = me ? me.id : 'u-alexey';
      const isOwn = msg.authorId === myId;
      const canEdit = isOwn && (msg.type === 'text' || msg.type === 'photo');
      const isPinned = chat.pinnedMessageId === msg.id;

      items.push(
        '<button type="button" class="tgm-ctx-item" data-action="ctx-reply-msg" data-msg-id="' + esc(msg.id) + '">' +
        ICONS.reply + '<span>Ответить</span></button>'
      );
      if (canEdit) {
        items.push(
          '<button type="button" class="tgm-ctx-item" data-action="ctx-edit-msg" data-msg-id="' + esc(msg.id) + '">' +
          ICONS.edit + '<span>Редактировать</span></button>'
        );
      }
      items.push(
        '<button type="button" class="tgm-ctx-item" data-action="ctx-pin-msg" data-msg-id="' + esc(msg.id) + '">' +
        ICONS.pin + '<span>' + (isPinned ? 'Открепить' : 'Закрепить') + '</span></button>'
      );
      if (msg.text || (msg.photo && msg.photo.caption)) {
        items.push(
          '<button type="button" class="tgm-ctx-item" data-action="ctx-copy-msg" data-msg-id="' + esc(msg.id) + '">' +
          ICONS.copy + '<span>Копировать текст</span></button>'
        );
      }
      items.push(
        '<button type="button" class="tgm-ctx-item" data-action="ctx-forward-msg" data-msg-id="' + esc(msg.id) + '">' +
        ICONS.forward + '<span>Переслать</span></button>'
      );
      if (chat.type !== 'saved') {
        items.push(
          '<button type="button" class="tgm-ctx-item" data-action="ctx-save-msg" data-msg-id="' + esc(msg.id) + '">' +
          ICONS.bookmarkOutline + '<span>В Избранное</span></button>'
        );
      }
      items.push(
        '<button type="button" class="tgm-ctx-item" data-action="ctx-select-msg" data-msg-id="' + esc(msg.id) + '">' +
        ICONS.select + '<span>Выбрать</span></button>'
      );
      items.push('<div class="tgm-ctx-divider"></div>');
      items.push(
        '<button type="button" class="tgm-ctx-item is-danger" data-action="ctx-delete-msg" data-msg-id="' + esc(msg.id) + '">' +
        ICONS.trash + '<span>Удалить</span></button>'
      );
    }

    dom.ctxMount.innerHTML = '<div class="tgm-ctx-menu" role="menu" style="left:' + cm.x + 'px;top:' + cm.y + 'px">' + items.join('') + '</div>';

    // Clamp menu inside viewport
    const menuEl = dom.ctxMount.querySelector('.tgm-ctx-menu');
    if (menuEl) {
      const rect = menuEl.getBoundingClientRect();
      let left = cm.x;
      let top = cm.y;
      if (left + rect.width > global.innerWidth - 8) {
        left = Math.max(8, global.innerWidth - rect.width - 8);
      }
      if (top + rect.height > global.innerHeight - 8) {
        top = Math.max(8, global.innerHeight - rect.height - 8);
      }
      menuEl.style.left = left + 'px';
      menuEl.style.top = top + 'px';
    }
  }

  function closeModal() {
    ui.modal = null;
    if (dom.modalMount) dom.modalMount.innerHTML = '';
  }

  function openModal(type, data) {
    closeContextMenu();
    closeDrawer();
    ui.modal = { type: type, data: data || {} };
    renderModal();
  }

  function renderModal() {
    if (!dom.modalMount) return;
    const m = ui.modal;
    if (!m) {
      dom.modalMount.innerHTML = '';
      return;
    }

    let modalHtml = '';

    if (m.type === 'new-group') {
      const d = m.data;
      if (!d.selectedIds) d.selectedIds = new Set();
      if (!d.color) d.color = GROUP_COLORS[0];
      if (d.emoji == null) d.emoji = '';
      if (d.title == null) d.title = '';
      if (d.description == null) d.description = '';
      if (d.query == null) d.query = '';

      modalHtml = [
        '<div class="tgm-modal tgm-modal-md" role="dialog" aria-modal="true">',
          '<div class="tgm-modal-head">',
            '<span class="tgm-modal-title">Новая группа</span>',
            '<button type="button" class="tgm-icon-btn" data-action="close-modal">' + ICONS.close + '</button>',
          '</div>',
          '<div class="tgm-modal-body">',
            '<div style="display:flex;align-items:center;gap:14px">',
              '<div class="tgm-avatar tgm-avatar-lg is-group tgm-ng-preview" style="background:' + esc(d.color) + '">' +
                (d.photoDataUrl
                  ? '<img src="' + esc(d.photoDataUrl) + '" alt="Аватар">'
                  : esc(d.emoji || getInitials(d.title || 'НГ'))) +
              '</div>',
              '<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:8px">',
                '<input type="text" class="tgm-input tgm-ng-title" placeholder="Название группы" value="' + esc(d.title) + '">',
                '<input type="text" class="tgm-input tgm-ng-desc" placeholder="Описание (необязательно)" value="' + esc(d.description) + '">',
              '</div>',
            '</div>',
            '<div class="tgm-field">',
              '<div class="tgm-field-label">Цвет и иконка</div>',
              '<div class="tgm-avatar-picker">',
                GROUP_COLORS.map(function (c) {
                  return '<button type="button" class="tgm-color-swatch' + (d.color === c ? ' is-active' : '') + '" data-action="ng-color" data-color="' + esc(c) + '" style="background:' + esc(c) + '"></button>';
                }).join(''),
                '<label class="tgm-btn" style="height:28px;padding:0 10px;font-size:12px;margin-left:auto">Фото<input type="file" accept="image/*" class="tgm-ng-photo-input" hidden></label>',
              '</div>',
              '<div class="tgm-avatar-picker" style="margin-top:4px">',
                GROUP_EMOJIS.map(function (em) {
                  return '<button type="button" class="tgm-btn' + (d.emoji === em ? ' tgm-btn-primary' : '') + '" style="height:28px;min-width:30px;padding:0 7px" data-action="ng-emoji" data-emoji="' + esc(em) + '">' + (em ? esc(em) : 'Aa') + '</button>';
                }).join(''),
              '</div>',
            '</div>',
            '<div class="tgm-field">',
              '<div class="tgm-field-label">Участники (<span class="tgm-ng-count">' + d.selectedIds.size + '</span> выбрано)</div>',
              '<input type="text" class="tgm-input tgm-ng-search" placeholder="Поиск коллег..." value="' + esc(d.query) + '">',
              '<div class="tgm-pick-list tgm-ng-list"></div>',
            '</div>',
          '</div>',
          '<div class="tgm-modal-foot">',
            '<button type="button" class="tgm-btn tgm-btn-ghost" data-action="close-modal">Отмена</button>',
            '<button type="button" class="tgm-btn tgm-btn-primary" data-action="ng-submit">Создать группу</button>',
          '</div>',
        '</div>'
      ].join('');
    } else if (m.type === 'edit-group') {
      const chat = core().getChat(m.data.chatId);
      if (!chat) { closeModal(); return; }
      const d = m.data;
      if (d.title == null) d.title = chat.title || '';
      if (d.description == null) d.description = chat.description || '';
      if (d.color == null) d.color = chat.avatarColor || GROUP_COLORS[0];
      if (d.emoji == null) d.emoji = chat.avatarEmoji || '';
      if (d.photoDataUrl == null) d.photoDataUrl = chat.photoDataUrl || '';

      modalHtml = [
        '<div class="tgm-modal tgm-modal-sm" role="dialog" aria-modal="true">',
          '<div class="tgm-modal-head">',
            '<span class="tgm-modal-title">Редактировать группу</span>',
            '<button type="button" class="tgm-icon-btn" data-action="close-modal">' + ICONS.close + '</button>',
          '</div>',
          '<div class="tgm-modal-body">',
            '<div style="display:flex;align-items:center;gap:14px">',
              '<div class="tgm-avatar tgm-avatar-lg is-group tgm-ng-preview" style="background:' + esc(d.color) + '">' +
                (d.photoDataUrl ? '<img src="' + esc(d.photoDataUrl) + '" alt="Аватар">' : esc(d.emoji || getInitials(d.title))) +
              '</div>',
              '<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:8px">',
                '<input type="text" class="tgm-input tgm-ng-title" placeholder="Название группы" value="' + esc(d.title) + '">',
                '<input type="text" class="tgm-input tgm-ng-desc" placeholder="Описание группы" value="' + esc(d.description) + '">',
              '</div>',
            '</div>',
            '<div class="tgm-field">',
              '<div class="tgm-field-label">Цвет и иконка</div>',
              '<div class="tgm-avatar-picker">',
                GROUP_COLORS.map(function (c) {
                  return '<button type="button" class="tgm-color-swatch' + (d.color === c ? ' is-active' : '') + '" data-action="ng-color" data-color="' + esc(c) + '" style="background:' + esc(c) + '"></button>';
                }).join(''),
                '<label class="tgm-btn" style="height:28px;padding:0 10px;font-size:12px;margin-left:auto">Фото<input type="file" accept="image/*" class="tgm-ng-photo-input" hidden></label>',
              '</div>',
              '<div class="tgm-avatar-picker" style="margin-top:4px">',
                GROUP_EMOJIS.map(function (em) {
                  return '<button type="button" class="tgm-btn' + (d.emoji === em ? ' tgm-btn-primary' : '') + '" style="height:28px;min-width:30px;padding:0 7px" data-action="ng-emoji" data-emoji="' + esc(em) + '">' + (em ? esc(em) : 'Aa') + '</button>';
                }).join(''),
              '</div>',
            '</div>',
          '</div>',
          '<div class="tgm-modal-foot">',
            '<button type="button" class="tgm-btn tgm-btn-ghost" data-action="close-modal">Отмена</button>',
            '<button type="button" class="tgm-btn tgm-btn-primary" data-action="eg-submit">Сохранить</button>',
          '</div>',
        '</div>'
      ].join('');
    } else if (m.type === 'add-members') {
      const d = m.data;
      if (!d.selectedIds) d.selectedIds = new Set();
      if (d.query == null) d.query = '';
      modalHtml = [
        '<div class="tgm-modal tgm-modal-sm" role="dialog" aria-modal="true">',
          '<div class="tgm-modal-head">',
            '<span class="tgm-modal-title">Добавить участников</span>',
            '<button type="button" class="tgm-icon-btn" data-action="close-modal">' + ICONS.close + '</button>',
          '</div>',
          '<div class="tgm-modal-body">',
            '<input type="text" class="tgm-input tgm-am-search" placeholder="Поиск коллег..." value="' + esc(d.query) + '">',
            '<div class="tgm-pick-list tgm-am-list"></div>',
          '</div>',
          '<div class="tgm-modal-foot">',
            '<button type="button" class="tgm-btn tgm-btn-ghost" data-action="close-modal">Отмена</button>',
            '<button type="button" class="tgm-btn tgm-btn-primary" data-action="am-submit">Добавить</button>',
          '</div>',
        '</div>'
      ].join('');
    } else if (m.type === 'forward') {
      const d = m.data;
      if (d.query == null) d.query = '';
      const count = (d.msgIds || []).length;
      modalHtml = [
        '<div class="tgm-modal tgm-modal-sm" role="dialog" aria-modal="true">',
          '<div class="tgm-modal-head">',
            '<span class="tgm-modal-title">Переслать' + (count > 1 ? ' (' + count + ')' : '') + '</span>',
            '<button type="button" class="tgm-icon-btn" data-action="close-modal">' + ICONS.close + '</button>',
          '</div>',
          '<div class="tgm-modal-body">',
            '<input type="text" class="tgm-input tgm-fwd-search" placeholder="Поиск чата..." value="' + esc(d.query) + '">',
            '<div class="tgm-pick-list tgm-fwd-list"></div>',
          '</div>',
          '<div class="tgm-modal-foot">',
            '<button type="button" class="tgm-btn tgm-btn-ghost" data-action="close-modal">Отмена</button>',
          '</div>',
        '</div>'
      ].join('');
    } else if (m.type === 'contacts') {
      const d = m.data;
      if (d.query == null) d.query = '';
      modalHtml = [
        '<div class="tgm-modal tgm-modal-sm" role="dialog" aria-modal="true">',
          '<div class="tgm-modal-head">',
            '<span class="tgm-modal-title">Контакты</span>',
            '<button type="button" class="tgm-icon-btn" data-action="close-modal">' + ICONS.close + '</button>',
          '</div>',
          '<div class="tgm-modal-body">',
            '<input type="text" class="tgm-input tgm-contacts-search" placeholder="Поиск контактов..." value="' + esc(d.query) + '">',
            '<div class="tgm-pick-list tgm-contacts-list"></div>',
          '</div>',
          '<div class="tgm-modal-foot">',
            '<button type="button" class="tgm-btn tgm-btn-ghost" data-action="close-modal">Закрыть</button>',
          '</div>',
        '</div>'
      ].join('');
    } else if (m.type === 'calls') {
      const calls = core().getCalls();
      const rowsHtml = calls.length ? calls.map(function (c) {
        const peer = c.peerUserId ? core().getUser(c.peerUserId) : null;
        const chat = c.chatId ? core().getChat(c.chatId) : null;
        const dirLabel = c.direction === 'missed'
          ? '<span style="color:var(--tgm-danger)">Пропущенный</span>'
          : (c.direction === 'incoming' ? 'Входящий' : 'Исходящий');
        const kindLabel = c.kind === 'video' ? 'видеозвонок' : 'звонок';
        const durLabel = c.durationSec > 0 ? ' · ' + core().formatDuration(c.durationSec) : '';
        return [
          '<div class="tgm-call-row">',
            peer ? renderUserAvatarHtml(peer, 'tgm-avatar-md', true) : renderChatAvatarHtml(chat, 'tgm-avatar-md', false),
            '<div class="tgm-member-info">',
              '<div class="tgm-member-name">' + esc(c.title || (peer ? peer.name : 'Звонок')) + '</div>',
              '<div class="tgm-member-status">' + dirLabel + ' ' + kindLabel + esc(durLabel) + ' · ' + esc(core().formatChatListTime(c.createdAt)) + '</div>',
            '</div>',
            '<button type="button" class="tgm-icon-btn" data-action="call-from-history" data-peer-id="' + esc(c.peerUserId || '') + '" data-chat-id="' + esc(c.chatId || '') + '" data-kind="voice" title="Позвонить">' + ICONS.phone + '</button>',
            '<button type="button" class="tgm-icon-btn" data-action="call-from-history" data-peer-id="' + esc(c.peerUserId || '') + '" data-chat-id="' + esc(c.chatId || '') + '" data-kind="video" title="Видеозвонок">' + ICONS.video + '</button>',
          '</div>'
        ].join('');
      }).join('') : '<div class="tgm-media-empty">История звонков пуста</div>';

      modalHtml = [
        '<div class="tgm-modal tgm-modal-md" role="dialog" aria-modal="true">',
          '<div class="tgm-modal-head">',
            '<span class="tgm-modal-title">Звонки</span>',
            '<button type="button" class="tgm-icon-btn" data-action="close-modal">' + ICONS.close + '</button>',
          '</div>',
          '<div class="tgm-modal-body">',
            '<div class="tgm-pick-list">' + rowsHtml + '</div>',
          '</div>',
          '<div class="tgm-modal-foot">',
            calls.length ? '<button type="button" class="tgm-btn tgm-btn-danger" data-action="clear-calls" style="margin-right:auto">Очистить</button>' : '',
            '<button type="button" class="tgm-btn tgm-btn-ghost" data-action="close-modal">Закрыть</button>',
          '</div>',
        '</div>'
      ].join('');
    } else if (m.type === 'settings') {
      const s = core().getSettings();
      const isDark = ui.theme === 'dark';
      modalHtml = [
        '<div class="tgm-modal tgm-modal-md" role="dialog" aria-modal="true">',
          '<div class="tgm-modal-head">',
            '<span class="tgm-modal-title">Настройки мессенджера</span>',
            '<button type="button" class="tgm-icon-btn" data-action="close-modal">' + ICONS.close + '</button>',
          '</div>',
          '<div class="tgm-modal-body">',
            '<div class="tgm-field">',
              '<div class="tgm-field-label">Фон чата</div>',
              '<div class="tgm-wp-grid">',
                '<button type="button" class="tgm-wp-card' + (s.wallpaper === 'classic' ? ' is-active' : '') + '" data-action="set-wallpaper" data-wp="classic">Классика 2017</button>',
                '<button type="button" class="tgm-wp-card' + (s.wallpaper === 'doodle' ? ' is-active' : '') + '" data-action="set-wallpaper" data-wp="doodle">Мятный узор</button>',
                '<button type="button" class="tgm-wp-card' + (s.wallpaper === 'minimal' ? ' is-active' : '') + '" data-action="set-wallpaper" data-wp="minimal">Минимал</button>',
                '<button type="button" class="tgm-wp-card' + (s.wallpaper === 'night' ? ' is-active' : '') + '" data-action="set-wallpaper" data-wp="night">Ночное небо</button>',
              '</div>',
            '</div>',
            '<div class="tgm-setting-row">',
              '<span>Размер текста</span>',
              '<div class="tgm-seg-control">',
                '<button type="button" class="tgm-seg-btn' + (s.textSize === 'sm' ? ' is-active' : '') + '" data-action="set-text-size" data-size="sm">Мелкий</button>',
                '<button type="button" class="tgm-seg-btn' + (s.textSize === 'md' ? ' is-active' : '') + '" data-action="set-text-size" data-size="md">Обычный</button>',
                '<button type="button" class="tgm-seg-btn' + (s.textSize === 'lg' ? ' is-active' : '') + '" data-action="set-text-size" data-size="lg">Крупный</button>',
              '</div>',
            '</div>',
            '<div class="tgm-setting-row">',
              '<div><div style="font-size:13.5px">Отправка по Enter</div><div style="font-size:11.5px;color:var(--tgm-text-muted)">Если выкл. — отправка по Ctrl+Enter</div></div>',
              '<label class="tgm-switch"><input type="checkbox" data-setting="sendByEnter"' + (s.sendByEnter ? ' checked' : '') + '><span class="tgm-switch-track"></span></label>',
            '</div>',
            '<div class="tgm-setting-row">',
              '<div><div style="font-size:13.5px">Звуки сообщений</div><div style="font-size:11.5px;color:var(--tgm-text-muted)">Мягкие звуки отправки и входящих</div></div>',
              '<label class="tgm-switch"><input type="checkbox" data-setting="soundEnabled"' + (s.soundEnabled ? ' checked' : '') + '><span class="tgm-switch-track"></span></label>',
            '</div>',
            '<div class="tgm-setting-row">',
              '<div><div style="font-size:13.5px">Демо-ответы коллег</div><div style="font-size:11.5px;color:var(--tgm-text-muted)">Имитация «печатает...» и ответов в личке</div></div>',
              '<label class="tgm-switch"><input type="checkbox" data-setting="autoReplyDemo"' + (s.autoReplyDemo ? ' checked' : '') + '><span class="tgm-switch-track"></span></label>',
            '</div>',
            '<div class="tgm-setting-row">',
              '<div><div style="font-size:13.5px">Ночной режим</div><div style="font-size:11.5px;color:var(--tgm-text-muted)">Тёмная тема Night Blue 2018</div></div>',
              '<label class="tgm-switch"><input type="checkbox" data-setting="nightMode"' + (isDark ? ' checked' : '') + '><span class="tgm-switch-track"></span></label>',
            '</div>',
          '</div>',
          '<div class="tgm-modal-foot">',
            '<button type="button" class="tgm-btn tgm-btn-primary" data-action="close-modal">Готово</button>',
          '</div>',
        '</div>'
      ].join('');
    } else if (m.type === 'delete-msg') {
      const chat = core().getChat(m.data.chatId);
      const count = (m.data.msgIds || []).length;
      const peerLabel = chat && chat.type === 'group'
        ? 'Также удалить для всех участников'
        : (chat && chat.type === 'private' ? 'Также удалить для ' + chat.title : '');
      modalHtml = [
        '<div class="tgm-modal tgm-modal-sm" role="dialog" aria-modal="true">',
          '<div class="tgm-modal-head">',
            '<span class="tgm-modal-title">' + (count > 1 ? 'Удалить сообщения (' + count + ')' : 'Удалить сообщение') + '</span>',
            '<button type="button" class="tgm-icon-btn" data-action="close-modal">' + ICONS.close + '</button>',
          '</div>',
          '<div class="tgm-modal-body">',
            '<div style="font-size:13.5px;line-height:1.45">Вы действительно хотите удалить ' + (count > 1 ? 'выбранные сообщения (' + count + ')?' : 'это сообщение?') + '</div>',
            peerLabel
              ? '<label class="tgm-checkbox-row"><input type="checkbox" class="tgm-del-everyone" checked><span>' + esc(peerLabel) + '</span></label>'
              : '',
          '</div>',
          '<div class="tgm-modal-foot">',
            '<button type="button" class="tgm-btn tgm-btn-ghost" data-action="close-modal">Отмена</button>',
            '<button type="button" class="tgm-btn tgm-btn-danger" data-action="confirm-delete-msg">Удалить</button>',
          '</div>',
        '</div>'
      ].join('');
    } else if (m.type === 'confirm') {
      const d = m.data;
      modalHtml = [
        '<div class="tgm-modal tgm-modal-sm" role="dialog" aria-modal="true">',
          '<div class="tgm-modal-head">',
            '<span class="tgm-modal-title">' + esc(d.title || 'Подтверждение') + '</span>',
            '<button type="button" class="tgm-icon-btn" data-action="close-modal">' + ICONS.close + '</button>',
          '</div>',
          '<div class="tgm-modal-body">',
            '<div style="font-size:13.5px;line-height:1.45">' + esc(d.body || '') + '</div>',
          '</div>',
          '<div class="tgm-modal-foot">',
            '<button type="button" class="tgm-btn tgm-btn-ghost" data-action="close-modal">Отмена</button>',
            '<button type="button" class="tgm-btn tgm-btn-danger" data-action="confirm-ok">' + esc(d.okLabel || 'Подтвердить') + '</button>',
          '</div>',
        '</div>'
      ].join('');
    }

    dom.modalMount.innerHTML = '<div class="tgm-modal-backdrop" data-action="backdrop-close-modal">' + modalHtml + '</div>';

    // Populate dynamic pick lists cleanly (preserving search input focus later)
    if (m.type === 'new-group') renderNewGroupPickList();
    if (m.type === 'add-members') renderAddMembersPickList();
    if (m.type === 'forward') renderForwardPickList();
    if (m.type === 'contacts') renderContactsPickList();

    // Auto-focus first input inside modal
    const firstInput = dom.modalMount.querySelector('input[type="text"]');
    if (firstInput) {
      setTimeout(function () {
        if (mounted && firstInput.isConnected) firstInput.focus();
      }, 20);
    }
  }

  function renderNewGroupPickList() {
    if (!ui.modal || ui.modal.type !== 'new-group') return;
    const listEl = dom.modalMount.querySelector('.tgm-ng-list');
    const countEl = dom.modalMount.querySelector('.tgm-ng-count');
    if (!listEl) return;
    const d = ui.modal.data;
    const q = String(d.query || '').trim().toLowerCase();
    const contacts = core().getContacts().filter(function (u) {
      if (!q) return true;
      return (u.name + ' ' + (u.username || '') + ' ' + (u.title || '')).toLowerCase().includes(q);
    });
    if (countEl) countEl.textContent = String(d.selectedIds.size);

    if (!contacts.length) {
      listEl.innerHTML = '<div class="tgm-media-empty">Контакты не найдены</div>';
      return;
    }
    listEl.innerHTML = contacts.map(function (u) {
      const sel = d.selectedIds.has(u.id);
      const ls = core().formatLastSeen(u);
      return [
        '<div class="tgm-pick-item' + (sel ? ' is-selected' : '') + '" data-action="ng-toggle-member" data-user-id="' + esc(u.id) + '">',
          '<input type="checkbox"' + (sel ? ' checked' : '') + ' style="pointer-events:none;accent-color:var(--tgm-accent)">',
          renderUserAvatarHtml(u, 'tgm-avatar-sm', true),
          '<div class="tgm-member-info">',
            '<div class="tgm-member-name">' + esc(u.name) + '</div>',
            '<div class="tgm-member-status' + (ls.isOnline ? ' is-online' : '') + '">' + esc(ls.text) + '</div>',
          '</div>',
        '</div>'
      ].join('');
    }).join('');
  }

  function renderAddMembersPickList() {
    if (!ui.modal || ui.modal.type !== 'add-members') return;
    const listEl = dom.modalMount.querySelector('.tgm-am-list');
    if (!listEl) return;
    const d = ui.modal.data;
    const chat = core().getChat(d.chatId);
    const existing = new Set(chat && Array.isArray(chat.memberIds) ? chat.memberIds : []);
    const q = String(d.query || '').trim().toLowerCase();
    const candidates = core().getContacts().filter(function (u) {
      if (existing.has(u.id)) return false;
      if (!q) return true;
      return (u.name + ' ' + (u.username || '')).toLowerCase().includes(q);
    });
    if (!candidates.length) {
      listEl.innerHTML = '<div class="tgm-media-empty">Все коллеги уже в этой группе</div>';
      return;
    }
    listEl.innerHTML = candidates.map(function (u) {
      const sel = d.selectedIds.has(u.id);
      const ls = core().formatLastSeen(u);
      return [
        '<div class="tgm-pick-item' + (sel ? ' is-selected' : '') + '" data-action="am-toggle-member" data-user-id="' + esc(u.id) + '">',
          '<input type="checkbox"' + (sel ? ' checked' : '') + ' style="pointer-events:none;accent-color:var(--tgm-accent)">',
          renderUserAvatarHtml(u, 'tgm-avatar-sm', true),
          '<div class="tgm-member-info">',
            '<div class="tgm-member-name">' + esc(u.name) + '</div>',
            '<div class="tgm-member-status' + (ls.isOnline ? ' is-online' : '') + '">' + esc(ls.text) + '</div>',
          '</div>',
        '</div>'
      ].join('');
    }).join('');
  }

  function renderForwardPickList() {
    if (!ui.modal || ui.modal.type !== 'forward') return;
    const listEl = dom.modalMount.querySelector('.tgm-fwd-list');
    if (!listEl) return;
    const q = String(ui.modal.data.query || '').trim().toLowerCase();
    const all = core().getChats().slice();
    // Ensure Saved Messages is at very top for quick forwarding
    all.sort(function (a, b) {
      if (a.type === 'saved') return -1;
      if (b.type === 'saved') return 1;
      return 0;
    });
    const filtered = all.filter(function (c) {
      return !q || (c.title || '').toLowerCase().includes(q);
    });
    if (!filtered.length) {
      listEl.innerHTML = '<div class="tgm-media-empty">Чаты не найдены</div>';
      return;
    }
    listEl.innerHTML = filtered.map(function (c) {
      const sub = core().formatChatSubtitle(c);
      return [
        '<div class="tgm-pick-item" data-action="fwd-pick-chat" data-chat-id="' + esc(c.id) + '">',
          renderChatAvatarHtml(c, 'tgm-avatar-md', true),
          '<div class="tgm-member-info">',
            '<div class="tgm-member-name">' + esc(c.title) + '</div>',
            '<div class="tgm-member-status' + (sub.isOnline ? ' is-online' : '') + '">' + esc(sub.text) + '</div>',
          '</div>',
        '</div>'
      ].join('');
    }).join('');
  }

  function renderContactsPickList() {
    if (!ui.modal || ui.modal.type !== 'contacts') return;
    const listEl = dom.modalMount.querySelector('.tgm-contacts-list');
    if (!listEl) return;
    const q = String(ui.modal.data.query || '').trim().toLowerCase();
    const contacts = core().getContacts().filter(function (u) {
      if (!q) return true;
      return (u.name + ' ' + (u.username || '') + ' ' + (u.title || '')).toLowerCase().includes(q);
    });
    if (!contacts.length) {
      listEl.innerHTML = '<div class="tgm-media-empty">Контакты не найдены</div>';
      return;
    }
    listEl.innerHTML = contacts.map(function (u) {
      const ls = core().formatLastSeen(u);
      const role = u.roleId ? core().getRole(u.roleId) : null;
      return [
        '<div class="tgm-pick-item" data-action="open-contact-dm" data-user-id="' + esc(u.id) + '">',
          renderUserAvatarHtml(u, 'tgm-avatar-md', true),
          '<div class="tgm-member-info">',
            '<div class="tgm-member-name">' + esc(u.name) + '</div>',
            '<div class="tgm-member-status' + (ls.isOnline ? ' is-online' : '') + '">' + esc(ls.text) + (role ? ' · ' + esc(role.name) : '') + '</div>',
          '</div>',
        '</div>'
      ].join('');
    }).join('');
  }

  /* ------------------------------------------------------------------------
     Photo Lightbox
     ------------------------------------------------------------------------ */
  function openLightbox(msgId) {
    const msg = ui.activeChatId ? core().getMessage(ui.activeChatId, msgId) : null;
    if (!msg || !msg.photo || !msg.photo.dataUrl) return;
    const author = core().getUser(msg.authorId);
    ui.lightbox = {
      src: msg.photo.dataUrl,
      caption: msg.photo.caption || msg.text || '',
      authorName: author ? author.name : 'Фотография',
      time: core().formatChatListTime(msg.createdAt) + ' ' + core().formatTime(msg.createdAt),
      zoomed: false
    };
    renderLightbox();
  }

  function closeLightbox() {
    ui.lightbox = null;
    if (dom.lightboxMount) dom.lightboxMount.innerHTML = '';
  }

  function renderLightbox() {
    if (!dom.lightboxMount) return;
    const lb = ui.lightbox;
    if (!lb) {
      dom.lightboxMount.innerHTML = '';
      return;
    }
    dom.lightboxMount.innerHTML = [
      '<div class="tgm-lightbox" role="dialog" aria-modal="true" data-action="lightbox-backdrop">',
        '<div class="tgm-lightbox-topbar">',
          '<div>',
            '<div style="font-size:14px;font-weight:600">' + esc(lb.authorName) + '</div>',
            '<div style="font-size:11.5px;opacity:0.75">' + esc(lb.time) + '</div>',
          '</div>',
          '<div style="display:flex;align-items:center;gap:4px">',
            '<button type="button" class="tgm-icon-btn" data-action="lightbox-zoom" title="Масштаб">' + ICONS.zoom + '</button>',
            '<button type="button" class="tgm-icon-btn" data-action="lightbox-download" title="Скачать">' + ICONS.download + '</button>',
            '<button type="button" class="tgm-icon-btn" data-action="close-lightbox" title="Закрыть">' + ICONS.close + '</button>',
          '</div>',
        '</div>',
        '<div class="tgm-lightbox-stage">',
          '<img class="tgm-lightbox-img" src="' + esc(lb.src) + '" alt="Просмотр фото" data-action="lightbox-zoom" style="cursor:' + (lb.zoomed ? 'zoom-out' : 'zoom-in') + ';transform:' + (lb.zoomed ? 'scale(1.45)' : 'scale(1)') + ';transition:transform 0.18s ease">',
        '</div>',
        lb.caption ? '<div class="tgm-lightbox-caption">' + esc(lb.caption) + '</div>' : '',
      '</div>'
    ].join('');
  }

  /* ------------------------------------------------------------------------
     Voice Message Playback (Real Audio + Gentle WebAudio Synth Fallback)
     ------------------------------------------------------------------------ */
  function stopVoicePlayback(resetProgress) {
    const vp = ui.voicePlayer;
    if (vp.rafId) {
      cancelAnimationFrame(vp.rafId);
      vp.rafId = null;
    }
    if (vp.synthTimerId) {
      clearInterval(vp.synthTimerId);
      vp.synthTimerId = null;
    }
    if (vp.audioEl) {
      try { vp.audioEl.pause(); } catch (_) {}
      vp.audioEl = null;
    }
    const prevMsgId = vp.msgId;
    vp.playing = false;
    if (resetProgress) {
      vp.progress = 0;
      vp.msgId = null;
      vp.chatId = null;
    }
    if (prevMsgId) updateVoiceCardDom(prevMsgId);
    if (ui.infoOpen && ui.infoMediaTab === 'voice') renderInfoPanel();
  }

  function playGentleSynthTick(seed, stepIdx) {
    try {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      const vp = ui.voicePlayer;
      if (!vp.synthCtx) vp.synthCtx = new AudioCtx();
      if (vp.synthCtx.state === 'suspended') {
        vp.synthCtx.resume().catch(function () {});
      }
      const notes = [261.63, 293.66, 329.63, 392.0, 440.0, 329.63, 349.23, 293.66];
      const freq = notes[(seed + stepIdx) % notes.length];
      const now = vp.synthCtx.currentTime;
      const osc = vp.synthCtx.createOscillator();
      const gain = vp.synthCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.018, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(gain);
      gain.connect(vp.synthCtx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    } catch (_) {}
  }

  function updateVoiceCardDom(msgId) {
    if (!dom.messagesList) return;
    const card = dom.messagesList.querySelector('.tgm-voice-card[data-voice-msg-id="' + msgId + '"]');
    if (!card || !ui.activeChatId) return;
    const msg = core().getMessage(ui.activeChatId, msgId);
    if (!msg || !msg.voice) return;

    const vp = ui.voicePlayer;
    const isCurrent = vp.chatId === msg.chatId && vp.msgId === msg.id;
    const isPlaying = isCurrent && vp.playing;
    const progress = isCurrent ? vp.progress : 0;
    const durSec = Number(msg.voice.durationSec) || 1;
    const displaySec = isCurrent && progress > 0 && progress < 1
      ? Math.max(0, Math.round(progress * durSec))
      : durSec;

    const playBtn = card.querySelector('.tgm-voice-play-btn');
    if (playBtn) {
      playBtn.innerHTML = isPlaying ? ICONS.pause : ICONS.play;
      playBtn.title = isPlaying ? 'Пауза' : 'Воспроизвести';
    }
    const durEl = card.querySelector('.tgm-voice-dur');
    if (durEl) durEl.textContent = core().formatDuration(displaySec);
    const speedBtn = card.querySelector('.tgm-voice-speed');
    if (speedBtn) speedBtn.textContent = (isCurrent ? vp.speed : 1) + 'x';

    const bars = card.querySelectorAll('.tgm-voice-bar');
    const playedCount = Math.round(progress * bars.length);
    bars.forEach(function (bar, i) {
      bar.classList.toggle('is-played', i < playedCount);
    });
  }

  function toggleVoicePlay(msgId) {
    if (!ui.activeChatId) return;
    const msg = core().getMessage(ui.activeChatId, msgId);
    if (!msg || !msg.voice) return;
    const vp = ui.voicePlayer;

    // Toggle pause if same message is currently playing
    if (vp.chatId === msg.chatId && vp.msgId === msg.id && vp.playing) {
      stopVoicePlayback(false);
      return;
    }

    const resumingSame = vp.chatId === msg.chatId && vp.msgId === msg.id && vp.progress > 0 && vp.progress < 0.99;
    const resumeProgress = resumingSame ? vp.progress : 0;
    stopVoicePlayback(true);

    vp.chatId = msg.chatId;
    vp.msgId = msg.id;
    vp.playing = true;
    vp.progress = resumeProgress;
    vp.durationSec = Math.max(1, Number(msg.voice.durationSec) || 5);
    vp.lastFrameTs = performance.now();

    if (msg.voice.audioDataUrl) {
      try {
        const audio = new Audio(msg.voice.audioDataUrl);
        audio.playbackRate = vp.speed;
        audio.addEventListener('loadedmetadata', function () {
          if (audio.duration && isFinite(audio.duration)) {
            vp.durationSec = audio.duration;
            if (resumeProgress > 0) audio.currentTime = resumeProgress * audio.duration;
          }
        });
        audio.addEventListener('ended', function () {
          stopVoicePlayback(true);
        });
        vp.audioEl = audio;
        audio.play().catch(function () {
          // Fallback to simulated progress if browser blocks audio
          vp.audioEl = null;
        });
      } catch (_) {
        vp.audioEl = null;
      }
    } else {
      // Gentle WebAudio waveform pulse for demo voice messages
      let step = 0;
      const seed = Number(msg.voice.synthSeed) || 17;
      playGentleSynthTick(seed, step++);
      vp.synthTimerId = setInterval(function () {
        if (!vp.playing) return;
        playGentleSynthTick(seed, step++);
      }, Math.round(380 / vp.speed));
    }

    function tick(now) {
      if (!vp.playing || vp.msgId !== msg.id) return;
      if (vp.audioEl && vp.audioEl.duration && isFinite(vp.audioEl.duration)) {
        vp.progress = Math.min(1, vp.audioEl.currentTime / vp.audioEl.duration);
      } else {
        const dt = (now - vp.lastFrameTs) / 1000;
        vp.lastFrameTs = now;
        vp.progress += (dt * vp.speed) / vp.durationSec;
      }
      if (vp.progress >= 1) {
        stopVoicePlayback(true);
        return;
      }
      updateVoiceCardDom(msg.id);
      vp.rafId = requestAnimationFrame(tick);
    }

    updateVoiceCardDom(msg.id);
    if (ui.infoOpen && ui.infoMediaTab === 'voice') renderInfoPanel();
    vp.rafId = requestAnimationFrame(tick);
  }

  function seekVoiceMessage(msgId, ratio) {
    if (!ui.activeChatId) return;
    const msg = core().getMessage(ui.activeChatId, msgId);
    if (!msg || !msg.voice) return;
    const clamped = Math.max(0, Math.min(0.99, ratio));
    const vp = ui.voicePlayer;
    if (vp.msgId !== msgId) {
      vp.chatId = msg.chatId;
      vp.msgId = msgId;
      vp.durationSec = Math.max(1, Number(msg.voice.durationSec) || 5);
    }
    vp.progress = clamped;
    if (vp.audioEl && vp.audioEl.duration && isFinite(vp.audioEl.duration)) {
      vp.audioEl.currentTime = clamped * vp.audioEl.duration;
    }
    updateVoiceCardDom(msgId);
  }

  function cycleVoiceSpeed(msgId) {
    const vp = ui.voicePlayer;
    const order = [1, 1.5, 2];
    const nextIdx = (order.indexOf(vp.speed) + 1) % order.length;
    vp.speed = order[nextIdx];
    if (vp.audioEl) {
      try { vp.audioEl.playbackRate = vp.speed; } catch (_) {}
    }
    updateVoiceCardDom(msgId);
  }

  /* ------------------------------------------------------------------------
     Voice Recording (MediaRecorder + Seamless Simulated Fallback)
     ------------------------------------------------------------------------ */
  function startVoiceRecording() {
    if (!ui.activeChatId || ui.recording) return;
    ui.recording = true;
    ui.recStartTs = Date.now();
    ui.recWaveform = [];
    ui.mediaChunks = [];

    setHidden(dom.composerRow, true);
    setHidden(dom.voiceRecBar, false);
    dom.recTimer.textContent = '0:00';

    ui.recTimerId = setInterval(function () {
      const sec = Math.floor((Date.now() - ui.recStartTs) / 1000);
      dom.recTimer.textContent = core().formatDuration(sec);
      ui.recWaveform.push(24 + Math.floor(Math.random() * 72));
      if (ui.recWaveform.length > 36) ui.recWaveform.shift();
    }, 250);

    // Optional real MediaRecorder (never crashes if denied or unsupported)
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof global.MediaRecorder === 'function') {
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        if (!ui.recording) {
          stream.getTracks().forEach(function (t) { t.stop(); });
          return;
        }
        ui.mediaStream = stream;
        try {
          const rec = new global.MediaRecorder(stream);
          ui.mediaRecorder = rec;
          rec.ondataavailable = function (e) {
            if (e.data && e.data.size > 0) ui.mediaChunks.push(e.data);
          };
          rec.start();
        } catch (_) {
          ui.mediaRecorder = null;
        }
      }).catch(function () {
        // Simulated recording continues smoothly without error!
      });
    }
  }

  function cleanupVoiceRecording() {
    if (ui.recTimerId) {
      clearInterval(ui.recTimerId);
      ui.recTimerId = null;
    }
    if (ui.mediaStream) {
      try { ui.mediaStream.getTracks().forEach(function (t) { t.stop(); }); } catch (_) {}
      ui.mediaStream = null;
    }
    ui.mediaRecorder = null;
    ui.recording = false;
    setHidden(dom.voiceRecBar, true);
    setHidden(dom.composerRow, false);
  }

  function cancelVoiceRecording() {
    if (!ui.recording) return;
    if (ui.mediaRecorder && ui.mediaRecorder.state !== 'inactive') {
      try { ui.mediaRecorder.stop(); } catch (_) {}
    }
    cleanupVoiceRecording();
  }

  function finishVoiceRecording() {
    if (!ui.recording || !ui.activeChatId) return;
    const chatId = ui.activeChatId;
    const durationSec = Math.max(1, Math.round((Date.now() - ui.recStartTs) / 1000));
    const wave = ui.recWaveform.length >= 12
      ? ui.recWaveform.slice(0, 30)
      : Array.from({ length: 28 }, function () { return 22 + Math.floor(Math.random() * 75); });
    const replyToId = ui.replyToId;

    const finalize = function (audioDataUrl) {
      core().sendVoice(chatId, {
        durationSec: durationSec,
        waveform: wave,
        audioDataUrl: audioDataUrl || null,
        replyToId: replyToId
      });
      ui.replyToId = null;
      renderComposerContext();
      scrollToBottom(true);
    };

    if (ui.mediaRecorder && ui.mediaRecorder.state !== 'inactive') {
      const rec = ui.mediaRecorder;
      rec.onstop = function () {
        const blob = new Blob(ui.mediaChunks, { type: rec.mimeType || 'audio/webm' });
        cleanupVoiceRecording();
        if (blob.size > 0) {
          const reader = new FileReader();
          reader.onload = function () { finalize(reader.result); };
          reader.onerror = function () { finalize(null); };
          reader.readAsDataURL(blob);
        } else {
          finalize(null);
        }
      };
      try {
        rec.stop();
      } catch (_) {
        cleanupVoiceRecording();
        finalize(null);
      }
    } else {
      cleanupVoiceRecording();
      finalize(null);
    }
  }

  /* ------------------------------------------------------------------------
     Scrolling, Navigation & Chat Switching
     ------------------------------------------------------------------------ */
  function isListNearBottom() {
    if (!dom.messagesList) return true;
    const dist = dom.messagesList.scrollHeight - dom.messagesList.scrollTop - dom.messagesList.clientHeight;
    return dist < 120;
  }

  function updateScrollBottomBtn() {
    if (!dom.messagesList || !dom.scrollBottomBtn) return;
    const dist = dom.messagesList.scrollHeight - dom.messagesList.scrollTop - dom.messagesList.clientHeight;
    const show = dist > 220;
    dom.scrollBottomBtn.classList.toggle('is-visible', show);
    ui.isNearBottom = dist < 120;

    const chat = ui.activeChatId ? core().getChat(ui.activeChatId) : null;
    const unread = chat ? Number(chat.unreadCount) || 0 : 0;
    if (dom.scrollBadge) {
      setHidden(dom.scrollBadge, !(show && unread > 0));
      dom.scrollBadge.textContent = unread > 0 ? String(unread) : '';
    }
  }

  function scrollToBottom(smooth) {
    if (!dom.messagesList) return;
    try {
      dom.messagesList.scrollTo({
        top: dom.messagesList.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto'
      });
    } catch (_) {
      dom.messagesList.scrollTop = dom.messagesList.scrollHeight;
    }
    updateScrollBottomBtn();
  }

  function scrollToMessage(msgId, flash) {
    if (!dom.messagesList || !msgId) return;
    const row = dom.messagesList.querySelector('.tgm-msg-row[data-msg-id="' + msgId + '"]');
    if (!row) return;
    row.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (flash) {
      row.classList.remove('is-highlight-flash');
      void row.offsetWidth;
      row.classList.add('is-highlight-flash');
      if (ui.flashTimerId) clearTimeout(ui.flashTimerId);
      ui.flashTimerId = setTimeout(function () {
        row.classList.remove('is-highlight-flash');
      }, 1750);
    }
  }

  function selectChat(chatId, opts) {
    if (!core()) return;
    const chat = chatId ? core().getChat(chatId) : null;
    if (!chat) return;

    // Save current draft before leaving previous chat
    if (ui.activeChatId && ui.activeChatId !== chat.id && dom.composerInput && !ui.editMsgId) {
      core().setDraft(ui.activeChatId, dom.composerInput.value);
    }

    stopVoicePlayback(true);
    cancelVoiceRecording();
    closeContextMenu();
    ui.moreMenuOpen = false;
    ui.emojiOpen = false;
    ui.selectMode = false;
    ui.selectedMsgIds.clear();
    ui.replyToId = null;
    ui.editMsgId = null;
    ui.inChatSearchOpen = false;
    ui.inChatSearchQuery = '';
    ui.inChatSearchHits = [];
    ui.inChatSearchIdx = -1;
    if (dom.inChatSearchInput) dom.inChatSearchInput.value = '';

    ui.activeChatId = chat.id;
    core().setActiveChatId(chat.id);
    if (shellEl && !(opts && opts.skipMobileOpen)) {
      shellEl.classList.add('is-chat-open');
    }

    // Load draft into composer without losing smoothness
    if (dom.composerInput) {
      dom.composerInput.value = core().getDraft(chat.id) || '';
      autoResizeComposer();
      updateSendMicButton();
    }

    renderChatList();
    renderChatHeader();
    renderSelectBar();
    renderPinnedBar();
    renderInChatSearchStatus();
    renderComposerContext();
    renderEmojiPopoverBody();
    renderMessages({ scrollToBottom: !(opts && opts.jumpMsgId) });
    if (ui.infoOpen) renderInfoPanel();

    if (opts && opts.jumpMsgId) {
      setTimeout(function () {
        scrollToMessage(opts.jumpMsgId, true);
      }, 30);
    }
  }

  function openDrawer() {
    closeContextMenu();
    ui.drawerOpen = true;
    renderDrawer();
    if (shellEl) shellEl.classList.add('is-drawer-open');
    if (dom.drawer) dom.drawer.classList.add('is-open');
    if (dom.drawerBackdrop) dom.drawerBackdrop.classList.add('is-open');
  }

  function closeDrawer() {
    ui.drawerOpen = false;
    if (shellEl) shellEl.classList.remove('is-drawer-open');
    if (dom.drawer) dom.drawer.classList.remove('is-open');
    if (dom.drawerBackdrop) dom.drawerBackdrop.classList.remove('is-open');
  }

  function toggleInChatSearch(forceState) {
    if (!ui.activeChatId) return;
    const next = typeof forceState === 'boolean' ? forceState : !ui.inChatSearchOpen;
    ui.inChatSearchOpen = next;
    ui.moreMenuOpen = false;
    if (!next) {
      ui.inChatSearchQuery = '';
      ui.inChatSearchHits = [];
      ui.inChatSearchIdx = -1;
      if (dom.inChatSearchInput) dom.inChatSearchInput.value = '';
    }
    renderChatHeader();
    renderInChatSearchStatus();
    renderMessages({ preserveScroll: true });
    if (next && dom.inChatSearchInput) {
      dom.inChatSearchInput.focus();
      dom.inChatSearchInput.select();
    }
  }

  function runInChatSearch(query, jumpLast) {
    ui.inChatSearchQuery = query;
    if (!ui.activeChatId || !query.trim()) {
      ui.inChatSearchHits = [];
      ui.inChatSearchIdx = -1;
      renderInChatSearchStatus();
      renderMessages({ preserveScroll: true });
      return;
    }
    ui.inChatSearchHits = core().searchInChat(ui.activeChatId, query);
    ui.inChatSearchIdx = ui.inChatSearchHits.length ? (jumpLast ? ui.inChatSearchHits.length - 1 : 0) : -1;
    renderInChatSearchStatus();
    renderMessages({ preserveScroll: true });
    if (ui.inChatSearchIdx >= 0) {
      scrollToMessage(ui.inChatSearchHits[ui.inChatSearchIdx], true);
    }
  }

  function stepInChatSearch(dir) {
    if (!ui.inChatSearchHits.length) return;
    const len = ui.inChatSearchHits.length;
    ui.inChatSearchIdx = (ui.inChatSearchIdx + dir + len) % len;
    renderInChatSearchStatus();
    renderMessages({ preserveScroll: true });
    scrollToMessage(ui.inChatSearchHits[ui.inChatSearchIdx], true);
  }

  /* ------------------------------------------------------------------------
     Sending Text, Files, Photos, Stickers & Calls
     ------------------------------------------------------------------------ */
  function submitComposer() {
    if (!ui.activeChatId || !dom.composerInput) return;
    const text = dom.composerInput.value.trim();

    if (ui.editMsgId) {
      const msg = core().getMessage(ui.activeChatId, ui.editMsgId);
      if (msg && msg.type === 'text' && !text) {
        toast('Текст сообщения не может быть пустым', 'warning');
        return;
      }
      core().editMessage(ui.activeChatId, ui.editMsgId, text);
      ui.editMsgId = null;
      dom.composerInput.value = core().getDraft(ui.activeChatId) || '';
      autoResizeComposer();
      renderComposerContext();
      return;
    }

    if (!text) return;

    const replyToId = ui.replyToId;
    ui.replyToId = null;
    dom.composerInput.value = '';
    autoResizeComposer();
    renderComposerContext();
    core().sendText(ui.activeChatId, text, { replyToId: replyToId });
    scrollToBottom(true);
    dom.composerInput.focus();
  }

  function handleFilesUpload(fileList) {
    if (!ui.activeChatId || !fileList || !fileList.length) return;
    const chatId = ui.activeChatId;
    const replyToId = ui.replyToId;
    const files = Array.from(fileList);

    files.forEach(function (file, idx) {
      const reader = new FileReader();
      reader.onload = function () {
        const dataUrl = reader.result;
        if (String(file.type || '').startsWith('image/')) {
          const img = new Image();
          img.onload = function () {
            core().sendPhoto(chatId, {
              dataUrl: dataUrl,
              width: img.naturalWidth || 640,
              height: img.naturalHeight || 400,
              caption: idx === 0 && dom.composerInput ? dom.composerInput.value.trim() : '',
              replyToId: idx === 0 ? replyToId : null
            });
            if (idx === 0 && dom.composerInput && dom.composerInput.value.trim()) {
              dom.composerInput.value = '';
              autoResizeComposer();
              updateSendMicButton();
            }
            scrollToBottom(true);
          };
          img.onerror = function () {
            core().sendPhoto(chatId, { dataUrl: dataUrl, caption: '', replyToId: idx === 0 ? replyToId : null });
            scrollToBottom(true);
          };
          img.src = dataUrl;
        } else {
          core().sendFile(chatId, {
            name: file.name || 'document',
            size: file.size || 0,
            mime: file.type || 'application/octet-stream',
            dataUrl: dataUrl,
            replyToId: idx === 0 ? replyToId : null
          });
          scrollToBottom(true);
        }
      };
      reader.readAsDataURL(file);
    });

    if (ui.replyToId) {
      ui.replyToId = null;
      renderComposerContext();
    }
  }

  function startCallForChat(chatId, kind) {
    const chat = core().getChat(chatId);
    if (!chat || chat.type === 'saved') return;
    const isVideo = kind === 'video';

    core().logCall(chat.id, isVideo ? 'video' : 'voice', 0);

    if (bridge && typeof bridge.startDirectCall === 'function') {
      const targetPeer = chat.type === 'private'
        ? chat.peerUserId
        : ((chat.memberIds || []).find(function (id) {
            const me = core().getCurrentUser();
            return !me || id !== me.id;
          }) || null);
      bridge.startDirectCall(targetPeer, {
        video: isVideo,
        chatTitle: chat.title,
        participantIds: chat.type === 'group' ? (chat.memberIds || []).slice() : undefined
      });
    } else {
      toast((isVideo ? 'Видеозвонок: ' : 'Звонок: ') + chat.title, 'info');
    }
  }

  function startEditMessage(msgId) {
    if (!ui.activeChatId) return;
    const msg = core().getMessage(ui.activeChatId, msgId);
    if (!msg) return;
    const me = core().getCurrentUser();
    if (!me || msg.authorId !== me.id) return;
    if (msg.type !== 'text' && msg.type !== 'photo') return;

    ui.replyToId = null;
    ui.editMsgId = msg.id;
    dom.composerInput.value = msg.type === 'photo' ? ((msg.photo && msg.photo.caption) || msg.text || '') : (msg.text || '');
    autoResizeComposer();
    renderComposerContext();
    dom.composerInput.focus();
    dom.composerInput.setSelectionRange(dom.composerInput.value.length, dom.composerInput.value.length);
  }

  function startReplyMessage(msgId) {
    if (!ui.activeChatId) return;
    const msg = core().getMessage(ui.activeChatId, msgId);
    if (!msg || msg.type === 'service') return;
    ui.editMsgId = null;
    ui.replyToId = msg.id;
    renderComposerContext();
    if (dom.composerInput) dom.composerInput.focus();
  }

  function toggleSelectMessage(msgId) {
    if (!msgId) return;
    if (!ui.selectMode) ui.selectMode = true;
    if (ui.selectedMsgIds.has(msgId)) {
      ui.selectedMsgIds.delete(msgId);
    } else {
      ui.selectedMsgIds.add(msgId);
    }
    if (ui.selectedMsgIds.size === 0) {
      ui.selectMode = false;
    }
    renderSelectBar();
    const row = dom.messagesList && dom.messagesList.querySelector('.tgm-msg-row[data-msg-id="' + msgId + '"]');
    if (row) row.classList.toggle('is-selected', ui.selectedMsgIds.has(msgId));
  }

  function exitSelectMode() {
    ui.selectMode = false;
    ui.selectedMsgIds.clear();
    renderSelectBar();
    renderChatHeader();
    if (dom.messagesList) {
      dom.messagesList.querySelectorAll('.tgm-msg-row.is-selected').forEach(function (el) {
        el.classList.remove('is-selected');
      });
    }
  }

  /* ------------------------------------------------------------------------
     Delegated Event Handlers
     ------------------------------------------------------------------------ */
  function handleShellClick(e) {
    const target = e.target;

    // Close context menu on any outside click
    if (ui.ctxMenu && !target.closest('.tgm-ctx-menu')) {
      closeContextMenu();
    }

    // Close more dropdown on outside click
    if (ui.moreMenuOpen && !target.closest('.tgm-more-wrap')) {
      ui.moreMenuOpen = false;
      renderChatHeader();
    }

    // Close emoji popover on outside click
    if (ui.emojiOpen && !target.closest('.tgm-emoji-popover') && !target.closest('.tgm-emoji-toggle')) {
      ui.emojiOpen = false;
      renderEmojiPopoverBody();
    }

    // Click on @mention or #hashtag inside message text
    const mentionEl = target.closest('.tgm-mention');
    if (mentionEl) {
      const handle = mentionEl.getAttribute('data-mention');
      if (handle) {
        const u = core().getUsers().find(function (x) { return String(x.username || '').toLowerCase() === handle.toLowerCase(); });
        if (u) {
          openDm(u.id);
        } else {
          toast('@' + handle, 'info');
        }
        return;
      }
    }
    const hashtagEl = target.closest('.tgm-hashtag');
    if (hashtagEl) {
      const tag = hashtagEl.getAttribute('data-hashtag');
      if (tag && ui.activeChatId) {
        toggleInChatSearch(true);
        if (dom.inChatSearchInput) dom.inChatSearchInput.value = '#' + tag;
        runInChatSearch('#' + tag, true);
        return;
      }
    }

    // Voice waveform seek click
    const waveEl = target.closest('.tgm-voice-wave');
    if (waveEl) {
      const msgId = waveEl.getAttribute('data-msg-id');
      const rect = waveEl.getBoundingClientRect();
      if (rect.width > 0) {
        seekVoiceMessage(msgId, (e.clientX - rect.left) / rect.width);
      }
      return;
    }

    // Action button dispatch
    const actionEl = target.closest('[data-action]');
    if (actionEl) {
      const act = actionEl.getAttribute('data-action');
      handleAction(act, actionEl, e);
      return;
    }

    // Message row click in select mode or Ctrl/Cmd+click
    const msgRow = target.closest('.tgm-msg-row');
    if (msgRow && !target.closest('a')) {
      const msgId = msgRow.getAttribute('data-msg-id');
      if (ui.selectMode || e.ctrlKey || e.metaKey) {
        e.preventDefault();
        toggleSelectMessage(msgId);
      }
    }
  }

  function handleAction(act, el, e) {
    switch (act) {
      /* Drawer & Navigation */
      case 'open-drawer':
        openDrawer();
        break;
      case 'close-drawer':
        closeDrawer();
        break;
      case 'clear-sidebar-search':
        ui.sidebarQuery = '';
        if (dom.searchInput) { dom.searchInput.value = ''; dom.searchInput.focus(); }
        renderChatList();
        break;
      case 'select-chat':
        selectChat(el.getAttribute('data-chat-id'));
        break;
      case 'open-contact-dm': {
        const uidVal = el.getAttribute('data-user-id');
        if (ui.sidebarQuery) {
          ui.sidebarQuery = '';
          if (dom.searchInput) dom.searchInput.value = '';
        }
        closeModal();
        openDm(uidVal);
        break;
      }
      case 'open-author-dm': {
        const uidVal = el.getAttribute('data-user-id');
        const me = core().getCurrentUser();
        if (me && uidVal === me.id) {
          openSaved();
        } else if (uidVal) {
          openDm(uidVal);
        }
        break;
      }
      case 'jump-search-hit': {
        const cid = el.getAttribute('data-chat-id');
        const mid = el.getAttribute('data-msg-id');
        selectChat(cid, { jumpMsgId: mid });
        break;
      }
      case 'open-saved':
        closeDrawer();
        openSaved();
        break;
      case 'toggle-night-mode': {
        const nextTheme = ui.theme === 'dark' ? 'light' : 'dark';
        if (bridge && typeof bridge.setTheme === 'function') {
          bridge.setTheme(nextTheme);
        }
        setTheme(nextTheme);
        break;
      }
      case 'mobile-back':
        if (shellEl) shellEl.classList.remove('is-chat-open');
        break;

      /* Header & Info Panel */
      case 'toggle-info':
        if (!ui.activeChatId) return;
        ui.infoOpen = !ui.infoOpen;
        renderChatHeader();
        renderInfoPanel();
        break;
      case 'close-info':
        ui.infoOpen = false;
        renderChatHeader();
        renderInfoPanel();
        break;
      case 'toggle-more-menu':
        e.stopPropagation();
        ui.moreMenuOpen = !ui.moreMenuOpen;
        renderChatHeader();
        break;
      case 'start-voice-call':
        startCallForChat(ui.activeChatId, 'voice');
        break;
      case 'start-video-call':
        ui.moreMenuOpen = false;
        renderChatHeader();
        startCallForChat(ui.activeChatId, 'video');
        break;
      case 'toggle-inchat-search':
        toggleInChatSearch();
        break;
      case 'close-inchat-search':
        toggleInChatSearch(false);
        break;
      case 'inchat-prev':
        stepInChatSearch(-1);
        break;
      case 'inchat-next':
        stepInChatSearch(1);
        break;
      case 'jump-msg':
        scrollToMessage(el.getAttribute('data-msg-id'), true);
        break;
      case 'jump-forwarded': {
        const srcCid = el.getAttribute('data-chat-id');
        const srcMid = el.getAttribute('data-msg-id');
        if (srcCid && core().getChat(srcCid)) {
          selectChat(srcCid, { jumpMsgId: srcMid });
        }
        break;
      }
      case 'unpin-active':
        e.stopPropagation();
        if (ui.activeChatId) core().unpinMessage(ui.activeChatId);
        break;
      case 'scroll-bottom':
        scrollToBottom(true);
        break;

      /* Multi-select */
      case 'enter-select-mode':
        ui.moreMenuOpen = false;
        ui.selectMode = true;
        renderChatHeader();
        renderSelectBar();
        break;
      case 'exit-select-mode':
        exitSelectMode();
        break;
      case 'toggle-select-msg':
        e.stopPropagation();
        toggleSelectMessage(el.getAttribute('data-msg-id'));
        break;
      case 'select-forward':
        if (ui.selectedMsgIds.size) {
          openModal('forward', { fromChatId: ui.activeChatId, msgIds: Array.from(ui.selectedMsgIds) });
        }
        break;
      case 'select-copy': {
        const msgs = core().getMessages(ui.activeChatId).filter(function (m) {
          return ui.selectedMsgIds.has(m.id);
        });
        const txt = msgs.map(function (m) { return core().getMessagePreviewText(m); }).join('\n');
        copyToClipboard(txt);
        toast('Скопировано сообщений: ' + msgs.length, 'success');
        exitSelectMode();
        break;
      }
      case 'select-delete':
        if (ui.selectedMsgIds.size) {
          openModal('delete-msg', { chatId: ui.activeChatId, msgIds: Array.from(ui.selectedMsgIds) });
        }
        break;

      /* Composer, Attachments, Voice & Emoji */
      case 'cancel-composer-ctx':
        if (ui.editMsgId && dom.composerInput) {
          dom.composerInput.value = core().getDraft(ui.activeChatId) || '';
          autoResizeComposer();
        }
        ui.replyToId = null;
        ui.editMsgId = null;
        renderComposerContext();
        break;
      case 'trigger-attach':
        if (dom.fileInput) {
          dom.fileInput.value = '';
          dom.fileInput.click();
        }
        break;
      case 'toggle-emoji':
        e.stopPropagation();
        ui.emojiOpen = !ui.emojiOpen;
        renderEmojiPopoverBody();
        if (ui.emojiOpen && ui.emojiTab === 'emoji' && dom.emojiSearchInput) {
          dom.emojiSearchInput.focus();
        }
        break;
      case 'emoji-tab':
        ui.emojiTab = el.getAttribute('data-tab') || 'emoji';
        renderEmojiPopoverBody();
        break;
      case 'insert-emoji': {
        const ch = el.getAttribute('data-emoji') || '';
        if (ch && dom.composerInput) {
          const inp = dom.composerInput;
          const start = inp.selectionStart != null ? inp.selectionStart : inp.value.length;
          const end = inp.selectionEnd != null ? inp.selectionEnd : inp.value.length;
          inp.value = inp.value.slice(0, start) + ch + inp.value.slice(end);
          inp.focus();
          const pos = start + ch.length;
          inp.setSelectionRange(pos, pos);
          autoResizeComposer();
          updateSendMicButton();
          if (ui.activeChatId && !ui.editMsgId) core().setDraft(ui.activeChatId, inp.value);
        }
        break;
      }
      case 'send-sticker': {
        const packId = el.getAttribute('data-pack-id');
        const stickerId = el.getAttribute('data-sticker-id');
        if (ui.activeChatId && packId && stickerId) {
          core().sendSticker(ui.activeChatId, packId, stickerId, { replyToId: ui.replyToId });
          ui.replyToId = null;
          ui.emojiOpen = false;
          renderComposerContext();
          renderEmojiPopoverBody();
          scrollToBottom(true);
        }
        break;
      }
      case 'send-message':
        submitComposer();
        break;
      case 'start-voice':
        startVoiceRecording();
        break;
      case 'cancel-voice':
        cancelVoiceRecording();
        break;
      case 'finish-voice':
        finishVoiceRecording();
        break;

      /* Media & Voice Playback */
      case 'voice-toggle':
        e.stopPropagation();
        toggleVoicePlay(el.getAttribute('data-msg-id'));
        break;
      case 'voice-speed':
        e.stopPropagation();
        cycleVoiceSpeed(el.getAttribute('data-msg-id'));
        break;
      case 'download-file': {
        const msg = ui.activeChatId ? core().getMessage(ui.activeChatId, el.getAttribute('data-msg-id')) : null;
        if (msg && msg.file) {
          triggerDownload(msg.file.dataUrl, msg.file.name);
          toast('Скачивание: ' + msg.file.name, 'info');
        }
        break;
      }
      case 'open-lightbox':
        openLightbox(el.getAttribute('data-msg-id'));
        break;
      case 'close-lightbox':
        closeLightbox();
        break;
      case 'lightbox-backdrop':
        if (e.target === el || e.target.classList.contains('tgm-lightbox-stage')) closeLightbox();
        break;
      case 'lightbox-zoom':
        if (ui.lightbox) {
          ui.lightbox.zoomed = !ui.lightbox.zoomed;
          renderLightbox();
        }
        break;
      case 'lightbox-download':
        if (ui.lightbox) {
          triggerDownload(ui.lightbox.src, 'telegram-photo.png');
        }
        break;
      case 'open-invite': {
        const msg = ui.activeChatId ? core().getMessage(ui.activeChatId, el.getAttribute('data-msg-id')) : null;
        const name = msg && msg.invite ? msg.invite.targetName : 'CRM';
        toast('Приглашение в «' + name + '» принято', 'success');
        break;
      }

      /* Info Panel Actions */
      case 'info-media-tab':
        ui.infoMediaTab = el.getAttribute('data-tab') || 'photos';
        renderInfoPanel();
        break;
      case 'copy-username': {
        const uname = el.getAttribute('data-username');
        if (uname) {
          copyToClipboard('@' + uname);
          toast('Скопировано: @' + uname, 'success');
        }
        break;
      }
      case 'open-crm-profile': {
        const uidVal = el.getAttribute('data-user-id');
        if (uidVal && bridge && typeof bridge.openUserProfile === 'function') {
          bridge.openUserProfile(uidVal);
        }
        break;
      }
      case 'toggle-mute-active':
        ui.moreMenuOpen = false;
        if (ui.activeChatId) {
          const muted = core().toggleMuteChat(ui.activeChatId);
          toast(muted ? 'Уведомления выключены' : 'Уведомления включены', 'info');
        }
        break;
      case 'remove-group-member': {
        const uidVal = el.getAttribute('data-user-id');
        if (ui.activeChatId && uidVal) {
          core().removeGroupMember(ui.activeChatId, uidVal);
        }
        break;
      }
      case 'toggle-member-admin': {
        const uidVal = el.getAttribute('data-user-id');
        if (ui.activeChatId && uidVal) {
          core().toggleGroupAdmin(ui.activeChatId, uidVal);
        }
        break;
      }

      /* Context Menu Actions (Chat) */
      case 'ctx-pin-chat': {
        const cid = el.getAttribute('data-chat-id');
        closeContextMenu();
        const res = core().togglePinChat(cid);
        if (res && !res.ok && res.error) {
          toast(res.error, 'warning');
        }
        break;
      }
      case 'ctx-mute-chat': {
        const cid = el.getAttribute('data-chat-id');
        closeContextMenu();
        const muted = core().toggleMuteChat(cid);
        toast(muted ? 'Уведомления выключены' : 'Уведомления включены', 'info');
        break;
      }
      case 'ctx-unread-chat': {
        const cid = el.getAttribute('data-chat-id');
        const c = core().getChat(cid);
        closeContextMenu();
        if (c) {
          const isUnread = (Number(c.unreadCount) || 0) > 0 || Boolean(c.markedUnread);
          if (isUnread) core().markAsRead(cid);
          else core().markAsUnread(cid);
        }
        break;
      }
      case 'ctx-info-chat': {
        const cid = el.getAttribute('data-chat-id');
        closeContextMenu();
        ui.infoOpen = true;
        selectChat(cid);
        renderInfoPanel();
        break;
      }

      /* Context Menu Actions (Message) */
      case 'ctx-reply-msg': {
        const mid = el.getAttribute('data-msg-id');
        closeContextMenu();
        startReplyMessage(mid);
        break;
      }
      case 'ctx-edit-msg': {
        const mid = el.getAttribute('data-msg-id');
        closeContextMenu();
        startEditMessage(mid);
        break;
      }
      case 'ctx-pin-msg': {
        const mid = el.getAttribute('data-msg-id');
        const c = core().getChat(ui.activeChatId);
        closeContextMenu();
        if (c) {
          if (c.pinnedMessageId === mid) core().unpinMessage(c.id);
          else core().pinMessage(c.id, mid);
        }
        break;
      }
      case 'ctx-copy-msg': {
        const msg = core().getMessage(ui.activeChatId, el.getAttribute('data-msg-id'));
        closeContextMenu();
        if (msg) {
          copyToClipboard(msg.text || (msg.photo && msg.photo.caption) || '');
          toast('Текст скопирован', 'success');
        }
        break;
      }
      case 'ctx-forward-msg': {
        const mid = el.getAttribute('data-msg-id');
        closeContextMenu();
        openModal('forward', { fromChatId: ui.activeChatId, msgIds: [mid] });
        break;
      }
      case 'ctx-save-msg': {
        const mid = el.getAttribute('data-msg-id');
        closeContextMenu();
        core().forwardMessages(ui.activeChatId, [mid], 'saved');
        toast('Сохранено в Избранное', 'success');
        break;
      }
      case 'ctx-select-msg': {
        const mid = el.getAttribute('data-msg-id');
        closeContextMenu();
        toggleSelectMessage(mid);
        break;
      }
      case 'ctx-delete-msg': {
        const mid = el.getAttribute('data-msg-id');
        closeContextMenu();
        openModal('delete-msg', { chatId: ui.activeChatId, msgIds: [mid] });
        break;
      }

      /* Modals Open / Submit / Close */
      case 'modal-new-group':
        openModal('new-group', {});
        break;
      case 'modal-edit-group':
        openModal('edit-group', { chatId: ui.activeChatId });
        break;
      case 'modal-add-members':
        openModal('add-members', { chatId: ui.activeChatId });
        break;
      case 'modal-contacts':
        openModal('contacts', {});
        break;
      case 'modal-calls':
        openModal('calls', {});
        break;
      case 'modal-settings':
        openModal('settings', {});
        break;
      case 'close-modal':
        closeModal();
        break;
      case 'backdrop-close-modal':
        if (e.target === el) closeModal();
        break;

      case 'ng-color':
        if (ui.modal && (ui.modal.type === 'new-group' || ui.modal.type === 'edit-group')) {
          ui.modal.data.color = el.getAttribute('data-color');
          ui.modal.data.photoDataUrl = '';
          updateGroupModalPreview();
        }
        break;
      case 'ng-emoji':
        if (ui.modal && (ui.modal.type === 'new-group' || ui.modal.type === 'edit-group')) {
          ui.modal.data.emoji = el.getAttribute('data-emoji') || '';
          ui.modal.data.photoDataUrl = '';
          updateGroupModalPreview();
        }
        break;
      case 'ng-toggle-member':
        if (ui.modal && ui.modal.type === 'new-group') {
          const uidVal = el.getAttribute('data-user-id');
          if (ui.modal.data.selectedIds.has(uidVal)) ui.modal.data.selectedIds.delete(uidVal);
          else ui.modal.data.selectedIds.add(uidVal);
          renderNewGroupPickList();
        }
        break;
      case 'ng-submit':
        if (ui.modal && ui.modal.type === 'new-group') {
          const d = ui.modal.data;
          const title = String(d.title || '').trim();
          if (!title) {
            toast('Введите название группы', 'warning');
            return;
          }
          const grp = core().createGroup({
            title: title,
            description: String(d.description || '').trim(),
            memberIds: Array.from(d.selectedIds || []),
            avatarColor: d.color,
            avatarEmoji: d.emoji,
            photoDataUrl: d.photoDataUrl || ''
          });
          closeModal();
          if (grp) {
            selectChat(grp.id);
            toast('Группа «' + grp.title + '» создана', 'success');
          }
        }
        break;
      case 'eg-submit':
        if (ui.modal && ui.modal.type === 'edit-group') {
          const d = ui.modal.data;
          const title = String(d.title || '').trim();
          if (!title) {
            toast('Введите название группы', 'warning');
            return;
          }
          core().updateGroupInfo(d.chatId, {
            title: title,
            description: String(d.description || '').trim(),
            avatarColor: d.color,
            avatarEmoji: d.emoji,
            photoDataUrl: d.photoDataUrl || ''
          });
          closeModal();
          toast('Изменения группы сохранены', 'success');
        }
        break;
      case 'am-toggle-member':
        if (ui.modal && ui.modal.type === 'add-members') {
          const uidVal = el.getAttribute('data-user-id');
          if (ui.modal.data.selectedIds.has(uidVal)) ui.modal.data.selectedIds.delete(uidVal);
          else ui.modal.data.selectedIds.add(uidVal);
          renderAddMembersPickList();
        }
        break;
      case 'am-submit':
        if (ui.modal && ui.modal.type === 'add-members') {
          const ids = Array.from(ui.modal.data.selectedIds || []);
          if (!ids.length) {
            toast('Выберите хотя бы одного участника', 'warning');
            return;
          }
          core().addGroupMembers(ui.modal.data.chatId, ids);
          closeModal();
          toast('Участники добавлены', 'success');
        }
        break;
      case 'fwd-pick-chat':
        if (ui.modal && ui.modal.type === 'forward') {
          const toChatId = el.getAttribute('data-chat-id');
          const fromChatId = ui.modal.data.fromChatId;
          const msgIds = ui.modal.data.msgIds || [];
          const targetChat = core().getChat(toChatId);
          closeModal();
          exitSelectMode();
          if (fromChatId && toChatId && msgIds.length) {
            core().forwardMessages(fromChatId, msgIds, toChatId);
            selectChat(toChatId);
            toast('Переслано в «' + (targetChat ? targetChat.title : 'чат') + '»', 'success');
          }
        }
        break;
      case 'call-from-history': {
        const cid = el.getAttribute('data-chat-id');
        const pid = el.getAttribute('data-peer-id');
        const kind = el.getAttribute('data-kind') || 'voice';
        closeModal();
        const resolvedId = cid && core().getChat(cid) ? cid : (pid ? core().openOrCreateDmByUserId(pid) : null);
        if (resolvedId) startCallForChat(resolvedId, kind);
        break;
      }
      case 'clear-calls':
        core().clearCalls();
        renderModal();
        toast('История звонков очищена', 'info');
        break;
      case 'set-wallpaper': {
        const wp = el.getAttribute('data-wp');
        core().updateSettings({ wallpaper: wp });
        applySettingsClasses();
        renderModal();
        break;
      }
      case 'set-text-size': {
        const sz = el.getAttribute('data-size');
        core().updateSettings({ textSize: sz });
        applySettingsClasses();
        renderModal();
        break;
      }
      case 'confirm-delete-msg':
        if (ui.modal && ui.modal.type === 'delete-msg') {
          const cid = ui.modal.data.chatId;
          const ids = ui.modal.data.msgIds || [];
          closeModal();
          core().deleteMessages(cid, ids);
          exitSelectMode();
        }
        break;
      case 'confirm-clear-chat': {
        const cid = el.getAttribute('data-chat-id') || ui.activeChatId;
        const c = core().getChat(cid);
        ui.moreMenuOpen = false;
        closeContextMenu();
        if (!c) return;
        openModal('confirm', {
          title: 'Очистить историю',
          body: 'Удалить все сообщения в чате «' + c.title + '»?',
          okLabel: 'Очистить',
          onOk: function () {
            core().clearChatHistory(cid);
            toast('История очищена', 'info');
          }
        });
        break;
      }
      case 'confirm-delete-chat': {
        const cid = el.getAttribute('data-chat-id') || ui.activeChatId;
        const c = core().getChat(cid);
        ui.moreMenuOpen = false;
        closeContextMenu();
        if (!c || c.type === 'saved') return;
        openModal('confirm', {
          title: 'Удалить чат',
          body: 'Удалить переписку с «' + c.title + '»?',
          okLabel: 'Удалить',
          onOk: function () {
            core().deleteChat(cid);
            if (ui.activeChatId === cid) {
              ui.activeChatId = null;
              ui.infoOpen = false;
              renderChatHeader();
              renderMessages();
              renderInfoPanel();
            }
            toast('Чат удалён', 'info');
          }
        });
        break;
      }
      case 'confirm-leave-group': {
        const cid = el.getAttribute('data-chat-id') || ui.activeChatId;
        const c = core().getChat(cid);
        ui.moreMenuOpen = false;
        closeContextMenu();
        if (!c || c.type !== 'group') return;
        openModal('confirm', {
          title: 'Покинуть группу',
          body: 'Вы уверены, что хотите покинуть группу «' + c.title + '»?',
          okLabel: 'Покинуть',
          onOk: function () {
            core().leaveGroup(cid);
            if (ui.activeChatId === cid) {
              ui.activeChatId = null;
              ui.infoOpen = false;
              renderChatHeader();
              renderMessages();
              renderInfoPanel();
            }
            toast('Вы покинули группу «' + c.title + '»', 'info');
          }
        });
        break;
      }
      case 'confirm-ok':
        if (ui.modal && ui.modal.type === 'confirm') {
          const fn = ui.modal.data.onOk;
          closeModal();
          if (typeof fn === 'function') fn();
        }
        break;
    }
  }

  function updateGroupModalPreview() {
    if (!ui.modal || !dom.modalMount) return;
    const d = ui.modal.data;
    const prev = dom.modalMount.querySelector('.tgm-ng-preview');
    if (prev) {
      prev.style.background = d.color || GROUP_COLORS[0];
      prev.innerHTML = d.photoDataUrl
        ? '<img src="' + esc(d.photoDataUrl) + '" alt="Аватар">'
        : esc(d.emoji || getInitials(d.title || 'НГ'));
    }
    dom.modalMount.querySelectorAll('.tgm-color-swatch').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-color') === d.color);
    });
    dom.modalMount.querySelectorAll('[data-action="ng-emoji"]').forEach(function (btn) {
      const active = (btn.getAttribute('data-emoji') || '') === (d.emoji || '');
      btn.classList.toggle('tgm-btn-primary', active);
    });
  }

  function handleContextMenu(e) {
    const chatRow = e.target.closest('.tgm-chat-item[data-action="select-chat"]');
    if (chatRow) {
      e.preventDefault();
      openContextMenu({
        type: 'chat',
        chatId: chatRow.getAttribute('data-chat-id'),
        x: e.clientX,
        y: e.clientY
      });
      return;
    }

    const msgRow = e.target.closest('.tgm-msg-row');
    if (msgRow && ui.activeChatId) {
      e.preventDefault();
      openContextMenu({
        type: 'msg',
        chatId: ui.activeChatId,
        msgId: msgRow.getAttribute('data-msg-id'),
        x: e.clientX,
        y: e.clientY
      });
    }
  }

  function handleDblClick(e) {
    if (ui.selectMode) return;
    const msgRow = e.target.closest('.tgm-msg-row');
    if (!msgRow || e.target.closest('button, a, input, img')) return;
    const msgId = msgRow.getAttribute('data-msg-id');
    if (msgId) startReplyMessage(msgId);
  }

  function handleShellInput(e) {
    const t = e.target;

    if (t === dom.searchInput) {
      ui.sidebarQuery = t.value;
      renderChatList();
      return;
    }

    if (t === dom.inChatSearchInput) {
      runInChatSearch(t.value, true);
      return;
    }

    if (t === dom.emojiSearchInput) {
      ui.emojiQuery = t.value;
      renderEmojiPopoverBody();
      return;
    }

    if (t === dom.composerInput) {
      autoResizeComposer();
      updateSendMicButton();
      if (ui.activeChatId && !ui.editMsgId) {
        core().setDraft(ui.activeChatId, t.value);
      }
      return;
    }

    // Modal inputs (never re-render the modal wrapper so focus stays rock-solid!)
    if (ui.modal) {
      if (t.classList.contains('tgm-ng-title')) {
        ui.modal.data.title = t.value;
        updateGroupModalPreview();
      } else if (t.classList.contains('tgm-ng-desc')) {
        ui.modal.data.description = t.value;
      } else if (t.classList.contains('tgm-ng-search')) {
        ui.modal.data.query = t.value;
        renderNewGroupPickList();
      } else if (t.classList.contains('tgm-am-search')) {
        ui.modal.data.query = t.value;
        renderAddMembersPickList();
      } else if (t.classList.contains('tgm-fwd-search')) {
        ui.modal.data.query = t.value;
        renderForwardPickList();
      } else if (t.classList.contains('tgm-contacts-search')) {
        ui.modal.data.query = t.value;
        renderContactsPickList();
      }
    }
  }

  function handleShellChange(e) {
    const t = e.target;

    if (t === dom.fileInput && t.files && t.files.length) {
      handleFilesUpload(t.files);
      return;
    }

    if (t.classList.contains('tgm-ng-photo-input') && t.files && t.files[0] && ui.modal) {
      const reader = new FileReader();
      reader.onload = function () {
        ui.modal.data.photoDataUrl = reader.result;
        updateGroupModalPreview();
      };
      reader.readAsDataURL(t.files[0]);
      return;
    }

    const settingKey = t.getAttribute('data-setting');
    if (settingKey) {
      if (settingKey === 'nightMode') {
        const nextTheme = t.checked ? 'dark' : 'light';
        if (bridge && typeof bridge.setTheme === 'function') {
          bridge.setTheme(nextTheme);
        }
        setTheme(nextTheme);
      } else {
        const patch = {};
        patch[settingKey] = Boolean(t.checked);
        core().updateSettings(patch);
      }
    }
  }

  function handleComposerKeydown(e) {
    const s = core().getSettings();

    if (e.key === 'Enter') {
      const shouldSend = s.sendByEnter
        ? (!e.shiftKey && !e.ctrlKey && !e.metaKey)
        : (e.ctrlKey || e.metaKey);
      if (shouldSend) {
        e.preventDefault();
        submitComposer();
      }
      return;
    }

    // Classic Telegram: ArrowUp on empty input edits last own text message
    if (e.key === 'ArrowUp' && !dom.composerInput.value && !ui.editMsgId && ui.activeChatId) {
      const me = core().getCurrentUser();
      const myId = me ? me.id : 'u-alexey';
      const msgs = core().getMessages(ui.activeChatId);
      for (let i = msgs.length - 1; i >= 0; i--) {
        if (msgs[i].authorId === myId && msgs[i].type === 'text') {
          e.preventDefault();
          startEditMessage(msgs[i].id);
          break;
        }
      }
    }
  }

  function handleComposerPaste(e) {
    const cd = e.clipboardData;
    if (!cd || !cd.items) return;
    const files = [];
    for (let i = 0; i < cd.items.length; i++) {
      if (cd.items[i].kind === 'file') {
        const f = cd.items[i].getAsFile();
        if (f) files.push(f);
      }
    }
    if (files.length) {
      e.preventDefault();
      handleFilesUpload(files);
    }
  }

  function handleWindowKeydown(e) {
    if (!mounted) return;

    // Ctrl+F / Cmd+F opens in-chat search when a chat is active
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f' && ui.activeChatId && !ui.modal && !ui.lightbox) {
      e.preventDefault();
      toggleInChatSearch(true);
      return;
    }

    if (e.key === 'Enter' && document.activeElement === dom.inChatSearchInput) {
      e.preventDefault();
      stepInChatSearch(e.shiftKey ? -1 : 1);
      return;
    }

    if (e.key === 'Escape') {
      if (ui.lightbox) { closeLightbox(); return; }
      if (ui.modal) { closeModal(); return; }
      if (ui.ctxMenu) { closeContextMenu(); return; }
      if (ui.moreMenuOpen) { ui.moreMenuOpen = false; renderChatHeader(); return; }
      if (ui.emojiOpen) { ui.emojiOpen = false; renderEmojiPopoverBody(); return; }
      if (ui.drawerOpen) { closeDrawer(); return; }
      if (ui.inChatSearchOpen) { toggleInChatSearch(false); return; }
      if (ui.selectMode) { exitSelectMode(); return; }
      if (ui.editMsgId || ui.replyToId) {
        if (ui.editMsgId && dom.composerInput) {
          dom.composerInput.value = core().getDraft(ui.activeChatId) || '';
          autoResizeComposer();
        }
        ui.editMsgId = null;
        ui.replyToId = null;
        renderComposerContext();
      }
    }
  }

  /* ------------------------------------------------------------------------
     Drag & Drop File Upload onto Message Canvas
     ------------------------------------------------------------------------ */
  function bindDragAndDrop() {
    if (!dom.messagesWrap) return;

    dom.messagesWrap.addEventListener('dragenter', function (e) {
      if (!ui.activeChatId) return;
      e.preventDefault();
      ui.dragCounter += 1;
      dom.dropOverlay.classList.add('is-visible');
    });
    dom.messagesWrap.addEventListener('dragover', function (e) {
      if (!ui.activeChatId) return;
      e.preventDefault();
    });
    dom.messagesWrap.addEventListener('dragleave', function (e) {
      e.preventDefault();
      ui.dragCounter = Math.max(0, ui.dragCounter - 1);
      if (ui.dragCounter === 0) {
        dom.dropOverlay.classList.remove('is-visible');
      }
    });
    dom.messagesWrap.addEventListener('drop', function (e) {
      e.preventDefault();
      ui.dragCounter = 0;
      dom.dropOverlay.classList.remove('is-visible');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        handleFilesUpload(e.dataTransfer.files);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Core Subscription Handler (Targeted DOM updates only!)
     ------------------------------------------------------------------------ */
  function handleCoreEvent(evt) {
    if (!mounted || !evt) return;

    switch (evt.type) {
      case 'draft':
        // Only update chat list preview — NEVER touch the active composer textarea!
        renderChatList();
        break;

      case 'typing':
        renderChatList();
        if (evt.chatId === ui.activeChatId) renderChatHeader();
        break;

      case 'read':
        renderChatList();
        if (evt.chatId === ui.activeChatId) updateScrollBottomBtn();
        break;

      case 'settings':
        applySettingsClasses();
        break;

      case 'calls':
        if (ui.modal && ui.modal.type === 'calls') renderModal();
        if (evt.chatId === ui.activeChatId) renderMessages({ preserveScroll: true });
        renderChatList();
        break;

      case 'message:added':
        renderChatList();
        if (evt.chatId === ui.activeChatId) {
          const shouldScroll = ui.isNearBottom || (evt.message && core().getCurrentUser() && evt.message.authorId === core().getCurrentUser().id);
          renderMessages({ scrollToBottom: shouldScroll, preserveScroll: !shouldScroll });
          renderChatHeader();
          if (ui.infoOpen) renderInfoPanel();
        }
        break;

      case 'message:updated':
      case 'message:deleted':
        renderChatList();
        if (evt.chatId === ui.activeChatId) {
          renderMessages({ preserveScroll: true });
          renderPinnedBar();
          if (ui.infoOpen) renderInfoPanel();
        }
        break;

      case 'chat:updated':
      case 'chat:created':
      case 'chat:deleted':
        renderChatList();
        if (evt.chatId === ui.activeChatId || evt.type === 'chat:deleted') {
          if (ui.activeChatId && !core().getChat(ui.activeChatId)) {
            ui.activeChatId = null;
            ui.infoOpen = false;
          }
          renderChatHeader();
          renderPinnedBar();
          renderMessages({ preserveScroll: true });
          if (ui.infoOpen) renderInfoPanel();
        }
        break;

      case 'open_chat':
        if (evt.chatId && evt.chatId !== ui.activeChatId) {
          selectChat(evt.chatId);
        }
        break;

      case 'snapshot_imported':
      case 'init':
        applySettingsClasses();
        renderDrawer();
        renderChatList();
        if (ui.activeChatId && !core().getChat(ui.activeChatId)) {
          ui.activeChatId = null;
        }
        renderChatHeader();
        renderPinnedBar();
        renderMessages({ preserveScroll: true });
        if (ui.infoOpen) renderInfoPanel();
        break;
    }
  }

  /* ------------------------------------------------------------------------
     Public API: mount / unmount / openDm / openSaved / openGroup / setTheme
     ------------------------------------------------------------------------ */
  function mount(container, bridgeObj, opts) {
    if (!container) return false;
    if (!core()) {
      console.error('[LaconioTelegramUI] window.LaconioTelegramCore is not loaded.');
      return false;
    }

    if (mounted) unmount();

    containerEl = container;
    bridge = bridgeObj || {};
    core().init(bridge);

    // Sync initial theme
    const bridgeTheme = typeof bridge.getTheme === 'function' ? bridge.getTheme() : null;
    const docTheme = document.documentElement.getAttribute('data-theme');
    ui.theme = (bridgeTheme || docTheme) === 'dark' ? 'dark' : 'light';

    // Reset transient UI state
    ui.sidebarQuery = '';
    ui.drawerOpen = false;
    ui.moreMenuOpen = false;
    ui.inChatSearchOpen = false;
    ui.inChatSearchQuery = '';
    ui.inChatSearchHits = [];
    ui.inChatSearchIdx = -1;
    ui.replyToId = null;
    ui.editMsgId = null;
    ui.emojiOpen = false;
    ui.selectMode = false;
    ui.selectedMsgIds.clear();
    ui.ctxMenu = null;
    ui.modal = null;
    ui.lightbox = null;
    ui.dragCounter = 0;

    // Build DOM shell once
    containerEl.innerHTML = '';
    shellEl = buildShellDom();
    containerEl.appendChild(shellEl);
    cacheDomRefs(shellEl);
    applySettingsClasses();

    // Bind delegated listeners
    shellEl.addEventListener('click', handleShellClick);
    shellEl.addEventListener('contextmenu', handleContextMenu);
    shellEl.addEventListener('dblclick', handleDblClick);
    shellEl.addEventListener('input', handleShellInput);
    shellEl.addEventListener('change', handleShellChange);

    dom.composerInput.addEventListener('keydown', handleComposerKeydown);
    dom.composerInput.addEventListener('paste', handleComposerPaste);
    dom.messagesList.addEventListener('scroll', updateScrollBottomBtn, { passive: true });
    bindDragAndDrop();

    global.addEventListener('keydown', handleWindowKeydown);
    unsubscribeCore = core().subscribe(handleCoreEvent);
    mounted = true;

    // Initial renders
    renderDrawer();
    renderChatList();

    // Choose initial chat cleanly
    const o = opts || {};
    if (o.initialPeerUserId) {
      openDm(o.initialPeerUserId);
    } else if (o.initialChatId && core().getChat(o.initialChatId)) {
      selectChat(o.initialChatId);
    } else {
      const savedActive = core().getActiveChatId();
      if (savedActive && core().getChat(savedActive)) {
        selectChat(savedActive, { skipMobileOpen: global.innerWidth <= 767 });
      } else if (global.innerWidth > 767) {
        // On desktop first open, select a rich read chat (e.g. Алина) so unread pills stay intact in sidebar!
        const chats = core().getChats();
        const preferred = chats.find(function (c) {
          return c.type === 'private' && (Number(c.unreadCount) || 0) === 0 && (c.messages || []).length > 0;
        }) || chats[0];
        if (preferred) {
          selectChat(preferred.id, { skipMobileOpen: true });
        } else {
          renderMainVisibility();
        }
      } else {
        renderMainVisibility();
      }
    }

    return true;
  }

  function unmount() {
    if (!mounted) return;

    stopVoicePlayback(true);
    cancelVoiceRecording();
    if (ui.flashTimerId) {
      clearTimeout(ui.flashTimerId);
      ui.flashTimerId = null;
    }

    if (ui.activeChatId && dom.composerInput && !ui.editMsgId && core()) {
      core().setDraft(ui.activeChatId, dom.composerInput.value);
    }

    global.removeEventListener('keydown', handleWindowKeydown);
    if (unsubscribeCore) {
      unsubscribeCore();
      unsubscribeCore = null;
    }

    if (shellEl) {
      shellEl.removeEventListener('click', handleShellClick);
      shellEl.removeEventListener('contextmenu', handleContextMenu);
      shellEl.removeEventListener('dblclick', handleDblClick);
      shellEl.removeEventListener('input', handleShellInput);
      shellEl.removeEventListener('change', handleShellChange);
    }

    if (containerEl) {
      containerEl.innerHTML = '';
    }

    shellEl = null;
    containerEl = null;
    mounted = false;
  }

  function openDm(peerUserId) {
    if (!core() || !peerUserId) return null;
    const chatId = core().openOrCreateDmByUserId(peerUserId);
    if (chatId && mounted) {
      selectChat(chatId);
    }
    return chatId;
  }

  function openSaved() {
    if (!core()) return null;
    const saved = core().getSavedChat();
    if (saved && mounted) {
      selectChat(saved.id);
    }
    return saved ? saved.id : null;
  }

  function openGroup(groupId) {
    if (!core() || !groupId) return null;
    const grp = core().getChat(groupId);
    if (grp && mounted) {
      selectChat(grp.id);
    }
    return grp ? grp.id : null;
  }

  function setTheme(theme) {
    ui.theme = theme === 'dark' ? 'dark' : 'light';
    if (shellEl) {
      shellEl.setAttribute('data-tg-theme', ui.theme);
    }
    if (mounted) {
      renderDrawer();
      if (ui.modal && ui.modal.type === 'settings') renderModal();
    }
  }

  function isMounted() {
    return mounted;
  }

  function refresh() {
    if (!mounted) return;
    applySettingsClasses();
    renderDrawer();
    renderChatList();
    renderChatHeader();
    renderSelectBar();
    renderPinnedBar();
    renderMessages({ preserveScroll: true });
    if (ui.infoOpen) renderInfoPanel();
  }

  /* ------------------------------------------------------------------------
     Public Export
     ------------------------------------------------------------------------ */
  global.LaconioTelegramUI = {
    mount: mount,
    unmount: unmount,
    openDm: openDm,
    selectPeerUser: openDm,
    openSaved: openSaved,
    openGroup: openGroup,
    setTheme: setTheme,
    isMounted: isMounted,
    refresh: refresh
  };
})(typeof window !== 'undefined' ? window : globalThis);
