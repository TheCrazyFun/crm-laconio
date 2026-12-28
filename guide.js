/* ==========================================================================
   Hub Laconio — Onboarding Guide, Home Cards & Rail Help Center (v0.34.0)
   Exposes window.LaconioGuide:
     { init, refresh, togglePanel, openPanel, closePanel, isPanelOpen,
       startTour, stopTour, isTourActive, getState, renderHomeWidget,
       renderHomeBannerHtml, renderHomeCardsSectionHtml, syncRailButton,
       markNewAccount, dismissHomeBanner, shouldShowHomeBanner }
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_PREFIX = 'crm_laconio_guide_v1:';
  const ROOT_ID = 'laconio-guide-root';
  const PANEL_ID = 'laconio-guide-panel';
  const RAIL_BTN_ID = 'rail-guide-btn';

  const CHECKLIST_IDS = [
    'tour_done',
    'visited_tasks',
    'visited_chats',
    'visited_boards_or_studio',
    'opened_inbox',
    'tried_ai'
  ];

  const ui = {
    initialized: false,
    panelOpen: false,
    activeTab: 'overview', // 'overview' | 'modules' | 'tips' | 'hotkeys'
    searchQuery: '',
    tourActive: false,
    tourStep: 0,
    currentUserId: null,
    store: null,
    listenersBound: false,
    repositionTimer: null,
    navToken: 0
  };

  // =========================================================================
  // Helpers: App Context, Language, Escaping, Icons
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

  function getLang() {
    try {
      if (window.LaconioI18n && typeof window.LaconioI18n.getLang === 'function') {
        const l = window.LaconioI18n.getLang();
        if (l === 'en' || l === 'uk' || l === 'ru') return l;
      }
      if (document.documentElement && document.documentElement.lang) {
        const dl = document.documentElement.lang.toLowerCase();
        if (dl.startsWith('en')) return 'en';
        if (dl.startsWith('uk')) return 'uk';
      }
    } catch (_) {}
    return 'ru';
  }

  function L(ru, uk, en) {
    const lang = getLang();
    if (lang === 'en') return en;
    if (lang === 'uk') return uk;
    return ru;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function icon(name, size) {
    const s = size || 15;
    const base = `width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
    const map = {
      'help-circle': `<svg ${base}><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
      compass: `<svg ${base}><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`,
      play: `<svg ${base}><polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/></svg>`,
      lightbulb: `<svg ${base}><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>`,
      keyboard: `<svg ${base}><rect x="2" y="4" width="20" height="16" rx="2"/><line x1="6" y1="8" x2="6.01" y2="8"/><line x1="10" y1="8" x2="10.01" y2="8"/><line x1="14" y1="8" x2="14.01" y2="8"/><line x1="18" y1="8" x2="18.01" y2="8"/><line x1="6" y1="12" x2="6.01" y2="12"/><line x1="10" y1="12" x2="10.01" y2="12"/><line x1="14" y1="12" x2="14.01" y2="12"/><line x1="18" y1="12" x2="18.01" y2="12"/><line x1="7" y1="16" x2="17" y2="16"/></svg>`,
      check: `<svg ${base}><polyline points="20 6 9 17 4 12"/></svg>`,
      close: `<svg ${base}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
      search: `<svg ${base}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
      sparkles: `<svg ${base}><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>`,
      home: `<svg ${base}><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9 21v-6h6v6"/></svg>`,
      kanban: `<svg ${base}><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg>`,
      'square-check': `<svg ${base}><rect x="3" y="3" width="18" height="18" rx="3"/><path d="m9 12 2 2 4-4"/></svg>`,
      send: `<svg ${base}><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
      server: `<svg ${base}><rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><line x1="6" y1="6.5" x2="6.01" y2="6.5"/><line x1="6" y1="17.5" x2="6.01" y2="17.5"/></svg>`,
      activity: `<svg ${base}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
      network: `<svg ${base}><circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><line x1="10.7" y1="7.2" x2="6.3" y2="15.8"/><line x1="13.3" y1="7.2" x2="17.7" y2="15.8"/><line x1="7.5" y1="18" x2="16.5" y2="18"/></svg>`,
      boards: `<svg ${base}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="8.5" y="14" width="7" height="7" rx="1.5"/><path d="M10 6.5h4"/><path d="M6.5 10v1.5A2.5 2.5 0 0 0 9 14h.5"/><path d="M17.5 10v1.5A2.5 2.5 0 0 1 15 14h-.5"/></svg>`,
      studio: `<svg ${base}><path d="M12 2 3 7l9 5 9-5-9-5Z"/><path d="M3 7v10l9 5 9-5V7"/><path d="M12 12v10"/></svg>`,
      book: `<svg ${base}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
      ticket: `<svg ${base}><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/></svg>`,
      wallet: `<svg ${base}><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>`,
      shield: `<svg ${base}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
      inbox: `<svg ${base}><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>`,
      layers: `<svg ${base}><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
      'chevron-down': `<svg ${base}><polyline points="6 9 12 15 18 9"/></svg>`,
      'chevron-up': `<svg ${base}><polyline points="18 15 12 9 6 15"/></svg>`,
      'arrow-right': `<svg ${base}><polyline points="9 18 15 12 9 6"/></svg>`,
      'arrow-left': `<svg ${base}><polyline points="15 18 9 12 15 6"/></svg>`,
      refresh: `<svg ${base}><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>`
    };
    return map[name] || map['help-circle'];
  }

  // =========================================================================
  // Per-Account Persistence
  // =========================================================================

  function getAuthAccountId() {
    try {
      if (window.LaconioAuth && typeof window.LaconioAuth.getCurrentAccountId === 'function') {
        const aid = window.LaconioAuth.getCurrentAccountId();
        if (aid) return String(aid);
      }
    } catch (_) {}
    return '';
  }

  function getActiveUserId() {
    const authId = getAuthAccountId();
    if (authId) return authId;
    const ctx = getCtx();
    if (ctx && ctx.currentUser && ctx.currentUser.id) return String(ctx.currentUser.id);
    return 'default';
  }

  function defaultStore(overrides) {
    return Object.assign(
      {
        tourCompleted: false,
        lastTourStep: 0,
        checklist: {},
        homeBannerCollapsed: false,
        homeBannerDismissed: false,
        isNewAccountOnboarding: false,
        visitedViews: []
      },
      overrides || {}
    );
  }

  function ensureStoreLoaded() {
    const uid = getActiveUserId();
    if (ui.store && ui.currentUserId === uid) return ui.store;
    ui.currentUserId = uid;
    try {
      const raw = window.localStorage.getItem(STORAGE_PREFIX + uid);
      if (raw) {
        const parsed = JSON.parse(raw);
        const hasFlag = parsed && Object.prototype.hasOwnProperty.call(parsed, 'isNewAccountOnboarding');
        ui.store = Object.assign(defaultStore(), parsed || {}, {
          checklist: Object.assign({}, parsed && parsed.checklist),
          visitedViews: Array.isArray(parsed && parsed.visitedViews) ? parsed.visitedViews.slice() : [],
          isNewAccountOnboarding: hasFlag ? Boolean(parsed.isNewAccountOnboarding) : false,
          homeBannerDismissed: hasFlag
            ? Boolean(parsed.homeBannerDismissed)
            : Boolean((parsed && parsed.homeBannerDismissed) || (parsed && parsed.tourCompleted))
        });
        return ui.store;
      }
    } catch (_) {}

    const hasAuthAccount = Boolean(getAuthAccountId());
    if (hasAuthAccount) {
      let migrated = defaultStore({
        isNewAccountOnboarding: false,
        homeBannerDismissed: true
      });
      try {
        const legacyRaw = window.localStorage.getItem(STORAGE_PREFIX + 'u-alexey');
        if (legacyRaw) {
          const legacy = JSON.parse(legacyRaw);
          if (legacy && typeof legacy === 'object') {
            migrated = Object.assign(migrated, {
              tourCompleted: Boolean(legacy.tourCompleted),
              lastTourStep: Number(legacy.lastTourStep) || 0,
              checklist: Object.assign({}, legacy.checklist),
              visitedViews: Array.isArray(legacy.visitedViews) ? legacy.visitedViews.slice() : []
            });
          }
        }
      } catch (_) {}
      ui.store = migrated;
      saveStore();
      return ui.store;
    }

    ui.store = defaultStore({
      isNewAccountOnboarding: true,
      homeBannerDismissed: false
    });
    return ui.store;
  }

  function markNewAccount(accountId) {
    const uid = accountId ? String(accountId) : getActiveUserId();
    const fresh = defaultStore({
      isNewAccountOnboarding: true,
      homeBannerDismissed: false
    });
    ui.currentUserId = uid;
    ui.store = fresh;
    try {
      window.localStorage.setItem(STORAGE_PREFIX + uid, JSON.stringify(fresh));
    } catch (_) {}
    return fresh;
  }

  function shouldShowHomeBanner(store) {
    const s = store || ensureStoreLoaded();
    if (!s || !s.isNewAccountOnboarding) return false;
    if (s.homeBannerDismissed) return false;
    const total = CHECKLIST_IDS.length;
    const done = CHECKLIST_IDS.filter((id) => Boolean(s.checklist && s.checklist[id])).length;
    const allDone = Boolean(s.tourCompleted && done === total);
    if (s.tourCompleted || allDone) return false;
    return true;
  }

  function dismissHomeBanner() {
    const store = ensureStoreLoaded();
    store.homeBannerDismissed = true;
    saveStore();
    refreshHomeMountInPlace();
    syncRailButton();
    const app = getApp();
    if (app && typeof app.showToast === 'function') {
      app.showToast(
        L(
          'Панель обучения закрыта. Гайд и подсказки всегда доступны по кнопке «?» снизу слева (Alt + H).',
          'Панель навчання закрито. Гайд і підказки завжди доступні за кнопкою «?» знизу зліва (Alt + H).',
          'Onboarding banner closed. Guide & Tips are always available via the “?” button bottom-left (Alt + H).'
        ),
        'info'
      );
    }
  }

  function saveStore() {
    const store = ensureStoreLoaded();
    try {
      window.localStorage.setItem(STORAGE_PREFIX + ui.currentUserId, JSON.stringify(store));
    } catch (_) {}
  }

  function getChecklistStats() {
    const store = ensureStoreLoaded();
    const total = CHECKLIST_IDS.length;
    const done = CHECKLIST_IDS.filter((id) => Boolean(store.checklist[id])).length;
    return { done, total, pct: Math.round((done / total) * 100) };
  }

  // =========================================================================
  // View Detection & Auto-Progress Tracking
  // =========================================================================

  function detectActiveViewKey() {
    const ctx = getCtx();
    if (!ctx) return 'home';
    const sv = ctx.specialView || (ctx.state && ctx.state.specialView) || null;
    if (sv) return sv;
    const branchId = ctx.activeBranchId || (ctx.state && ctx.state.activeBranchId);
    const srv = ctx.currentServer;
    if (srv && branchId) {
      for (const sp of srv.spaces || []) {
        for (const br of sp.lists || sp.branches || []) {
          if (br.id === branchId) return br.type || 'dev-board';
        }
        for (const f of sp.folders || []) {
          for (const br of f.lists || f.branches || []) {
            if (br.id === branchId) return br.type || 'dev-board';
          }
        }
      }
    }
    if (ctx.activeBranchType) return ctx.activeBranchType;
    return 'home';
  }

  function autoTrackProgress() {
    const store = ensureStoreLoaded();
    const viewKey = detectActiveViewKey();
    let changed = false;

    if (viewKey && !store.visitedViews.includes(viewKey)) {
      store.visitedViews.push(viewKey);
      changed = true;
    }

    if ((viewKey === 'tasks-hub' || viewKey === 'dev-board') && !store.checklist.visited_tasks) {
      store.checklist.visited_tasks = true;
      changed = true;
    }
    if ((viewKey === 'dms-hub' || viewKey === 'discord-hub' || viewKey === 'chat-hub' || viewKey === 'chat') && !store.checklist.visited_chats) {
      store.checklist.visited_chats = true;
      changed = true;
    }
    if ((viewKey === 'boards-hub' || viewKey === 'studio-hub' || viewKey === 'obsidian-graph') && !store.checklist.visited_boards_or_studio) {
      store.checklist.visited_boards_or_studio = true;
      changed = true;
    }
    if (viewKey === 'inbox-hub' && !store.checklist.opened_inbox) {
      store.checklist.opened_inbox = true;
      changed = true;
    }
    if (window.LaconioInbox && typeof window.LaconioInbox.isPopoverOpen === 'function' && window.LaconioInbox.isPopoverOpen()) {
      if (!store.checklist.opened_inbox) {
        store.checklist.opened_inbox = true;
        changed = true;
      }
    }
    if (window.LaconioAISplit && typeof window.LaconioAISplit.getState === 'function') {
      try {
        const ai = window.LaconioAISplit.getState();
        if (ai && ai.open && ai.isAI && !store.checklist.tried_ai) {
          store.checklist.tried_ai = true;
          changed = true;
        }
      } catch (_) {}
    }

    if (store.tourCompleted || getChecklistStats().done === CHECKLIST_IDS.length) {
      if (!store.homeBannerDismissed) {
        store.homeBannerDismissed = true;
        changed = true;
      }
    }

    if (changed) saveStore();
    return changed;
  }

  // =========================================================================
  // Localized Content Data
  // =========================================================================

  function getContextTipsMap() {
    return {
      home: {
        title: L('Главная (Hub)', 'Головна (Hub)', 'Home Hub'),
        icon: 'home',
        summary: L(
          'Стартовый экран с быстрым доступом ко всем модулям, пространствам и блоку обучения.',
          'Стартовий екран зі швидким доступом до всіх модулів, просторів і блоку навчання.',
          'Landing workspace with quick jumps to every module, space, and onboarding cards.'
        ),
        tips: [
          L('Переключайте серверы в верхнем баре слева — карточки и пространства обновятся под выбранный проект.', 'Перемикайте сервери у верхньому барі зліва — картки й простори оновляться під вибраний проєкт.', 'Switch servers from the top-left pill — cards and spaces update for that project.'),
          L('Используйте карточки «Обучение, гайд и подсказки» ниже, чтобы в любой момент вернуться к туру или клавишам.', 'Використовуйте картки «Навчання, гайд і підказки» нижче, щоб у будь-який момент повернутися до туру або клавіш.', 'Use the Guide & Tips cards below to relaunch the tour or check shortcuts anytime.'),
          L('Нажмите Ctrl + K для мгновенного поиска по каналам #, задачам, вики и разделам.', 'Натисніть Ctrl + K для миттєвого пошуку по каналах #, завданнях, вікі та розділах.', 'Press Ctrl + K for instant search across #channels, tasks, wiki, and views.')
        ],
        keys: ['Ctrl + K', 'Alt + N', 'Alt + H']
      },
      'tasks-hub': {
        title: L('Задачи и пространства', 'Завдання і простори', 'Tasks & Spaces'),
        icon: 'square-check',
        summary: L(
          'ClickUp-рабочая область с Доской, Списком, спринтами и колонкой ревью задач от ИИ.',
          'ClickUp-робоча область із Дошкою, Списком, спринтами та колонкою рев’ю завдань від ШІ.',
          'ClickUp-style task workspace with Board, List, sprints, and AI review queue.'
        ),
        tips: [
          L('Нажмите Alt + N в любом разделе, чтобы быстро создать задачу с приоритетом и исполнителем.', 'Натисніть Alt + N у будь-якому розділі, щоб швидко створити завдання з пріоритетом і виконавцем.', 'Press Alt + N anywhere to quick-create a task with priority and assignee.'),
          L('Правый клик (ПКМ) по задаче, списку или папке открывает контекстное меню прав и действий.', 'Правий клік (ПКМ) по завданню, списку або папці відкриває контекстне меню прав і дій.', 'Right-click any task, list, or folder for context actions and RBAC permissions.'),
          L('Повторный клик по иконке «Задачи» на левой панели сворачивает/раскрывает дерево пространств.', 'Повторний клік по іконці «Завдання» на лівій панелі згортає/розгортає дерево просторів.', 'Click the Tasks rail icon again to toggle the spaces tree sidebar.')
        ],
        keys: ['Alt + N', 'Ctrl + \\', 'ПКМ']
      },
      'dev-board': {
        title: L('Доска разработки', 'Дошка розробки', 'Dev Board'),
        icon: 'square-check',
        summary: L(
          'Канбан и список задач выбранного пространства с синхронизацией ИИ-ревью.',
          'Канбан і список завдань вибраного простору із синхронізацією ШІ-рев’ю.',
          'Kanban and list view for the active space with AI review synchronization.'
        ),
        tips: [
          L('Используйте быстрое создание Alt + N для добавления карточек прямо в нужную колонку.', 'Використовуйте швидке створення Alt + N для додавання карток одразу в потрібну колонку.', 'Use Alt + N to add new cards straight into your target column.'),
          L('Проверьте права доступа через иконку щита у списка или через переключатель роли вверху.', 'Перевірте права доступу через іконку щита біля списку або перемикач ролі вгорі.', 'Inspect RBAC permissions using the list shield icon or topbar role switcher.')
        ],
        keys: ['Alt + N', 'Ctrl + K']
      },
      'dms-hub': {
        title: L('Личные сообщения', 'Особисті повідомлення', 'Direct Messages'),
        icon: 'send',
        summary: L(
          'Мессенджер 1-на-1 в стиле Telegram с поиском по @username, звонками и быстрыми инвайтами.',
          'Месенджер 1-на-1 у стилі Telegram із пошуком за @username, дзвінками та швидкими інвайтами.',
          'Telegram-style 1-on-1 messenger with @username search, voice calls, and invites.'
        ),
        tips: [
          L('Начните новый диалог через поиск по имени или @username участника.', 'Почніть новий діалог через пошук за ім’ям або @username учасника.', 'Start a chat by searching a teammate’s name or @username.'),
          L('Из личного чата можно сразу открыть звонок или пригласить собеседника в канал сервера.', 'З особистого чату можна одразу відкрити дзвінок або запросити співрозмовника в канал сервера.', 'Launch a call or invite a teammate directly into a server channel from the chat.')
        ],
        keys: ['Ctrl + K', 'Alt + I']
      },
      'discord-hub': {
        title: L('Серверы (Discord)', 'Сервери (Discord)', 'Discord Servers'),
        icon: 'server',
        summary: L(
          'Текстовые и голосовые каналы, демонстрация экрана, общая доска звонка и RBAC-права.',
          'Текстові та голосові канали, демонстрація екрана, спільна дошка дзвінка та RBAC-права.',
          'Text & voice channels, screen sharing, collaborative call board, and RBAC roles.'
        ),
        tips: [
          L('Упомяните коллегу через @ник или роль — уведомление мгновенно попадёт в Почтовый ящик (Alt + I).', 'Згадайте колегу через @нік або роль — сповіщення миттєво потрапить у Поштову скриньку (Alt + I).', 'Mention teammates with @handle or role — alerts land instantly in Inbox (Alt + I).'),
          L('В голосовом канале можно открыть сцену звонка с демонстрацией экрана и совместной доской.', 'У голосовому каналі можна відкрити сцену дзвінка з демонстрацією екрана та спільною дошкою.', 'Inside a voice channel, open the Call Stage for screen share and shared whiteboard.')
        ],
        keys: ['Alt + I', 'Ctrl + K']
      },
      'server-analytics': {
        title: L('Диагностика сервера', 'Діагностика сервера', 'Server Diagnostics'),
        icon: 'activity',
        summary: L(
          'Телеметрия TPS/MSPT, нагрузка по плагинам, онлайн-консоль и аналитика активности игроков.',
          'Телеметрія TPS/MSPT, навантаження плагінів, онлайн-консоль та аналітика активності гравців.',
          'TPS/MSPT telemetry, plugin profiler, live console, and player retention analytics.'
        ),
        tips: [
          L('Перейдите в подстраницу активности игроков, чтобы смотреть удержание и пиковый онлайн.', 'Перейдіть на підсторінку активності гравців, щоб дивитися утримання та піковий онлайн.', 'Open the Player Activity sub-page to track retention cohorts and peak online.'),
          L('Кнопка оптимизации рядом с нагрузкой плагина отправляет контекстный запрос в ИИ-Агент.', 'Кнопка оптимізації поруч із навантаженням плагіна надсилає контекстний запит у ШІ-Агент.', 'Click Optimize next to any heavy consumer to send profiling context straight to AI.')
        ],
        keys: ['Ctrl + Shift + \\']
      },
      'obsidian-graph': {
        title: L('Граф связей', 'Граф зв’язків', 'Knowledge Graph'),
        icon: 'network',
        summary: L(
          'Интерактивная карта зависимостей между задачами, подзадачами, механиками и статьями БЗ.',
          'Інтерактивна карта залежностей між завданнями, підзавданнями, механіками та статтями БЗ.',
          'Interactive dependency map linking tasks, subtasks, mechanics, and KB articles.'
        ),
        tips: [
          L('Перетаскивайте узлы, приближайте колесом мыши и закрепляйте важную ветку кликом.', 'Перетягуйте вузли, наближайте колесом миші та закріплюйте важливу гілку кліком.', 'Drag nodes, zoom with scroll, and click to pin and inspect a dependency branch.'),
          L('Нажмите Esc, чтобы быстро снять закрепление выбранного узла или связи.', 'Натисніть Esc, щоб швидко зняти закріплення вибраного вузла або зв’язку.', 'Press Esc to unpin the active node or edge.')
        ],
        keys: ['Esc', 'Ctrl + 0']
      },
      'boards-hub': {
        title: L('Связи и Доски', 'Зв’язки та Дошки', 'Boards & Canvas'),
        icon: 'boards',
        summary: L(
          'Свободные схемы, иерархии, живые CRM-карточки людей, отчёты и студия рисования.',
          'Вільні схеми, ієрархії, живі CRM-картки людей, звіти та студія малювання.',
          'Spatial canvases for hierarchies, live CRM cards, reports, and drawing studio.'
        ),
        tips: [
          L('Соединяйте узлы гибкими связями и отправляйте снимок доски прямо в чат команды.', 'З’єднуйте вузли гнучкими зв’язками та надсилайте знімок дошки прямо в чат команди.', 'Connect nodes with flexible edges and post a board snapshot directly to team chat.'),
          L('Откройте Antigravity AI (Ctrl + Shift + \\) рядом с доской для генерации идей и схем.', 'Відкрийте Antigravity AI (Ctrl + Shift + \\) поруч із дошкою для генерації ідей та схем.', 'Open Antigravity AI (Ctrl + Shift + \\) alongside your board to brainstorm structures.')
        ],
        keys: ['Ctrl + Shift + \\', 'Ctrl + 0']
      },
      'studio-hub': {
        title: L('Студия (Labs)', 'Студія (Labs)', 'Studio (Labs)'),
        icon: 'studio',
        summary: L(
          'Мастерская ресурсов, шаблонов кода, ИИ-промптов, интеграций и зеркала Базы знаний.',
          'Майстерня ресурсів, шаблонів коду, ШІ-промптів, інтеграцій і дзеркала Бази знань.',
          'Workshop for assets, code templates, AI prompts, external tools, and KB mirror.'
        ),
        tips: [
          L('Используйте вкладку Labs, чтобы включать и тестировать экспериментальные функции Hub Laconio.', 'Використовуйте вкладку Labs, щоб вмикати й тестувати експериментальні функції Hub Laconio.', 'Use the Labs tab to toggle and test experimental Hub Laconio features.'),
          L('Все сохранённые промпты можно быстро передавать в боковую панель ИИ-Агента.', 'Усі збережені промпти можна швидко передавати у бічну панель ШІ-Агента.', 'Copy saved prompts straight into the Antigravity AI side panel.')
        ],
        keys: ['Ctrl + K', 'Ctrl + Shift + \\']
      },
      kb: {
        title: L('База знаний', 'База знань', 'Knowledge Base'),
        icon: 'book',
        summary: L(
          'Документация механик сервера, заводов крафта, рецептов и хроники ивентов.',
          'Документація механік сервера, заводів крафту, рецептів і хроніки івентів.',
          'Documentation of server mechanics, crafting factories, recipes, and event chronicle.'
        ),
        tips: [
          L('Статьи БЗ мгновенно индексируются в глобальном поиске Ctrl + K и связаны в Графе.', 'Статті БЗ миттєво індексуються у глобальному пошуку Ctrl + K і зв’язані у Графі.', 'KB articles are indexed in Ctrl + K search and automatically linked inside the Graph.'),
          L('Проверьте права доступа к разделу через переключатель ролей в правом верхнем углу.', 'Перевірте права доступу до розділу через перемикач ролей у правому верхньому куті.', 'Preview how other roles see articles with the top-right role switcher.')
        ],
        keys: ['Ctrl + K']
      },
      'ai-board': {
        title: L('ИИ-Агент', 'ШІ-Агент', 'AI Agent'),
        icon: 'sparkles',
        summary: L(
          'Изолированная доска автономных задач для нейросетей (Gemini, Claude, GPT).',
          'Ізольована дошка автономних завдань для нейромереж (Gemini, Claude, GPT).',
          'Isolated board for autonomous AI agent tasks across Gemini, Claude, and GPT.'
        ),
        tips: [
          L('Используйте кнопку Antigravity AI внизу левой панели для режима Split-Screen или Full-Screen.', 'Використовуйте кнопку Antigravity AI внизу лівої панелі для режиму Split-Screen або Full-Screen.', 'Use the Antigravity AI button at the bottom-left rail for Split-Screen or Full-Screen.'),
          L('Задачи из ИИ-Агента удобно переводить в колонку ревью перед выпуском на сервер.', 'Завдання із ШІ-Агента зручно переводити у колонку рев’ю перед випуском на сервер.', 'Route completed agent tasks through AI review before pushing live.')
        ],
        keys: ['Ctrl + Shift + \\']
      },
      'tickets-hub': {
        title: L('Тикеты', 'Тікети', 'Tickets'),
        icon: 'ticket',
        summary: L(
          'Единая очередь обращений Discord и Telegram-бота с ответами и заметками для стаффа.',
          'Єдина черга звернень Discord і Telegram-бота з відповідями та нотатками для стафу.',
          'Unified Discord & Telegram bot ticket queue with replies and internal staff notes.'
        ),
        tips: [
          L('Откройте «Тикеты» в отдельном плавающем окне (Pop-out) с расширенной левой панели.', 'Відкрийте «Тікети» в окремому плаваючому вікні (Pop-out) із розширеної лівої панелі.', 'Pop out Tickets into a floating window from the expanded left rail.'),
          L('Используйте внутренние заметки, чтобы обсуждать сложные кейсы без отправки игроку.', 'Використовуйте внутрішні нотатки, щоб обговорювати складні кейси без надсилання гравцю.', 'Use internal notes to collaborate with staff without sending messages to the player.')
        ],
        keys: ['Alt + I', 'Esc']
      },
      'finance-hub': {
        title: L('Финансы', 'Фінанси', 'Finance'),
        icon: 'wallet',
        summary: L(
          'Notion-подобные папки, отчёты, умные таблицы доходов/расходов, SKU и живые SVG-графики.',
          'Notion-подібні папки, звіти, розумні таблиці доходів/витрат, SKU та живі SVG-графіки.',
          'Notion-style folders, report pages, smart ledgers, SKU analytics, and live SVG charts.'
        ),
        tips: [
          L('Создавайте собственные папки и отчёты, комбинируя таблицы операций и графики.', 'Створюйте власні папки та звіти, комбінуючи таблиці операцій і графіки.', 'Create custom folders and reports combining ledger tables and SVG charts.'),
          L('Модуль также доступен в отдельном плавающем окне (Pop-out) поверх других разделов.', 'Модуль також доступний в окремому плаваючому вікні (Pop-out) поверх інших розділів.', 'You can also pop out Finance as a floating overlay window.')
        ],
        keys: ['Ctrl + K', 'Esc']
      },
      'moderation-hub': {
        title: L('Центр модерации', 'Центр модерації', 'Moderation Center'),
        icon: 'shield',
        summary: L(
          'Очередь вызовов (/helpop, !mod, TG-бот), сплит-чаты и дистанционные команды RCON/ботов.',
          'Черга викликів (/helpop, !mod, TG-бот), спліт-чати та дистанційні команди RCON/ботів.',
          'Calls queue (/helpop, !mod, TG bot), split chats, and remote RCON/bot actions.'
        ),
        tips: [
          L('Закрепляйте прямые ссылки над сообщениями и отвечайте в сплит-чате без потери очереди.', 'Закріплюйте прямі посилання над повідомленнями та відповідайте у спліт-чаті без втрати черги.', 'Use pinned top links above messages and reply in split chats without losing the queue.'),
          L('Сверьте доступ ролей модерации через выпадающий список «Роль» в верхнем баре.', 'Звірте доступ ролей модерації через випадний список «Роль» у верхньому барі.', 'Verify moderator permissions via the topbar Role preview switcher.')
        ],
        keys: ['Alt + I', 'Esc']
      },
      'inbox-hub': {
        title: L('Почтовый ящик', 'Поштова скринька', 'Inbox'),
        icon: 'inbox',
        summary: L(
          'Все ваши задачи по всем серверам, упоминания @ник, непрочитанное и личные заметки.',
          'Усі ваші завдання по всіх серверах, згадки @нік, непрочитане та особисті нотатки.',
          'Cross-server tasks, @mentions, unread alerts, and personal bookmarks in one place.'
        ),
        tips: [
          L('Открывайте компактный поповер из любого места с помощью Alt + I.', 'Відкривайте компактний поповер із будь-якого місця за допомогою Alt + I.', 'Toggle the quick Inbox popover from anywhere using Alt + I.'),
          L('В настройках Inbox можно включить «Не беспокоить» или настроить фильтры @everyone по серверам.', 'У налаштуваннях Inbox можна ввімкнути «Не турбувати» або налаштувати фільтри @everyone по серверах.', 'Use Inbox settings for DND mode and per-server @everyone suppression.')
        ],
        keys: ['Alt + I', 'Esc']
      }
    };
  }

  function getChecklistItems() {
    return [
      {
        id: 'tour_done',
        label: L('Пройти полный интерактивный гайд', 'Пройти повний інтерактивний гайд', 'Complete the full interactive tour'),
        hint: L('10 шагов по всему интерфейсу', '10 кроків по всьому інтерфейсу', '10 guided steps across the app')
      },
      {
        id: 'visited_tasks',
        label: L('Открыть «Задачи» и пространства', 'Відкрити «Завдання» і простори', 'Open Tasks & Spaces'),
        hint: L('Канбан, список и Alt + N', 'Канбан, список і Alt + N', 'Board, list, and Alt + N')
      },
      {
        id: 'visited_chats',
        label: L('Заглянуть в «Личные» или «Серверы»', 'Зазирнути в «Особисті» або «Сервери»', 'Visit Direct Messages or Servers'),
        hint: L('Чаты, звонки и демонстрация экрана', 'Чати, дзвінки та демонстрація екрана', 'Chats, voice calls & screen share')
      },
      {
        id: 'visited_boards_or_studio',
        label: L('Исследовать «Доски», «Граф» или «Студию»', 'Дослідити «Дошки», «Граф» або «Студію»', 'Explore Boards, Graph, or Studio'),
        hint: L('Схемы, связи и инструменты Labs', 'Схеми, зв’язки та інструменти Labs', 'Canvases, links & Labs tools')
      },
      {
        id: 'opened_inbox',
        label: L('Проверить «Почтовый ящик» (Alt + I)', 'Перевірити «Поштову скриньку» (Alt + I)', 'Check Inbox (Alt + I)'),
        hint: L('Задачи, упоминания и заметки', 'Завдання, згадки та нотатки', 'Tasks, mentions & bookmarks')
      },
      {
        id: 'tried_ai',
        label: L('Открыть Antigravity AI (Split-Screen)', 'Відкрити Antigravity AI (Split-Screen)', 'Try Antigravity AI (Split-Screen)'),
        hint: L('Иконка ✦ внизу левой панели', 'Іконка ✦ внизу лівої панелі', 'Click ✦ at the bottom-left rail')
      }
    ];
  }

  function getModulesCatalog() {
    return [
      {
        id: 'home',
        special: 'home',
        icon: 'home',
        title: L('Главная', 'Головна', 'Home Hub'),
        tag: 'Hub',
        desc: L('Карточки всех разделов, пространства проекта и постоянный блок обучения.', 'Картки всіх розділів, простори проєкту та постійний блок навчання.', 'Quick cards for all modules, project spaces, and permanent guide hub.')
      },
      {
        id: 'tasks-hub',
        action: 'spaces',
        icon: 'square-check',
        title: L('Задачи и пространства', 'Завдання і простори', 'Tasks & Spaces'),
        tag: 'ClickUp',
        desc: L('Доски, списки, спринты, ревью от ИИ и быстрое создание через Alt + N.', 'Дошки, списки, спринти, рев’ю від ШІ та швидке створення через Alt + N.', 'Boards, lists, sprints, AI review column, and Alt + N quick create.')
      },
      {
        id: 'dms-hub',
        special: 'dms-hub',
        icon: 'send',
        title: L('Личные сообщения', 'Особисті повідомлення', 'Direct Messages'),
        tag: 'Telegram',
        desc: L('Диалоги 1-на-1, поиск по @username, звонки и приглашения в каналы.', 'Діалоги 1-на-1, пошук за @username, дзвінки та запрошення в канали.', '1-on-1 chats, @username search, voice calls, and channel invites.')
      },
      {
        id: 'discord-hub',
        special: 'discord-hub',
        icon: 'server',
        title: L('Серверы общения', 'Сервери спілкування', 'Discord Servers'),
        tag: 'Discord',
        desc: L('Текстовые и голосовые каналы, сцена звонка, стрим экрана и права RBAC.', 'Текстові й голосові канали, сцена дзвінка, стрім екрана та права RBAC.', 'Text & voice channels, call stage, screen share, and RBAC roles.')
      },
      {
        id: 'server-analytics',
        special: 'server-analytics',
        icon: 'activity',
        title: L('Диагностика сервера', 'Діагностика сервера', 'Server Diagnostics'),
        tag: 'Live',
        desc: L('TPS/MSPT, профилировщик плагинов, консоль и удержание игроков.', 'TPS/MSPT, профайлер плагінів, консоль та утримання гравців.', 'TPS/MSPT, plugin profiler, live console, and player retention.')
      },
      {
        id: 'obsidian-graph',
        special: 'obsidian-graph',
        icon: 'network',
        title: L('Граф связей', 'Граф зв’язків', 'Knowledge Graph'),
        tag: 'Graph',
        desc: L('Визуальные зависимости между задачами, механиками и статьями БЗ.', 'Візуальні залежності між завданнями, механіками та статтями БЗ.', 'Visual dependencies linking tasks, mechanics, and KB articles.')
      },
      {
        id: 'boards-hub',
        special: 'boards-hub',
        icon: 'boards',
        title: L('Связи и Доски', 'Зв’язки та Дошки', 'Boards & Canvas'),
        tag: 'Canvas',
        desc: L('Пространственные схемы, CRM-карточки, гибкие связи и рисование.', 'Просторові схеми, CRM-картки, гнучкі зв’язки та малювання.', 'Spatial schemas, CRM cards, flexible edges, and drawing tools.')
      },
      {
        id: 'studio-hub',
        special: 'studio-hub',
        icon: 'studio',
        title: L('Студия (Labs)', 'Студія (Labs)', 'Studio (Labs)'),
        tag: 'Labs',
        desc: L('Ресурсы, шаблоны кода, ИИ-промпты, интеграции и флаги Labs.', 'Ресурси, шаблони коду, ШІ-промпти, інтеграції та прапорці Labs.', 'Assets, code templates, AI prompts, tools, and Labs flags.')
      },
      {
        id: 'kb',
        branchType: 'kb',
        icon: 'book',
        title: L('База знаний', 'База знань', 'Knowledge Base'),
        tag: 'Wiki',
        desc: L('Механики сервера, заводы крафта, рецепты и история ивентов.', 'Механіки сервера, заводи крафту, рецепти та історія івентів.', 'Server mechanics, crafting factories, recipes, and event history.')
      },
      {
        id: 'tickets-hub',
        special: 'tickets-hub',
        icon: 'ticket',
        title: L('Тикеты', 'Тікети', 'Tickets'),
        tag: 'TEST · Pop-out',
        desc: L('Обращения из Discord и Telegram-бота с ответами и заметками стаффа.', 'Звернення з Discord і Telegram-бота з відповідями та нотатками стафу.', 'Discord & Telegram bot ticket inbox with replies and staff notes.')
      },
      {
        id: 'finance-hub',
        special: 'finance-hub',
        icon: 'wallet',
        title: L('Финансы', 'Фінанси', 'Finance'),
        tag: 'TEST · Pop-out',
        desc: L('Папки и отчёты в стиле Notion, таблицы доходов/расходов и SKU.', 'Папки та звіти в стилі Notion, таблиці доходів/витрат і SKU.', 'Notion-style folders & reports, revenue/expense tables, and SKU.')
      },
      {
        id: 'moderation-hub',
        special: 'moderation-hub',
        icon: 'shield',
        title: L('Центр модерации', 'Центр модерації', 'Moderation Center'),
        tag: 'TEST · Pop-out',
        desc: L('Очередь вызовов, сплит-чаты и удалённые команды RCON и ботов.', 'Черга викликів, спліт-чати та віддалені команди RCON і ботів.', 'Calls queue, split chats, and remote RCON/bot moderation actions.')
      },
      {
        id: 'inbox-hub',
        special: 'inbox-hub',
        icon: 'inbox',
        title: L('Почтовый ящик', 'Поштова скринька', 'Inbox'),
        tag: 'Alt + I',
        desc: L('Сводка всех задач, упоминаний @ник, непрочитанного и закладок.', 'Зведення всіх завдань, згадок @нік, непрочитаного та закладок.', 'Unified cross-server tasks, @mentions, unread alerts, and bookmarks.')
      }
    ];
  }

  function getTipsCategories() {
    return [
      {
        category: L('Навигация и поиск', 'Навігація та пошук', 'Navigation & Search'),
        items: [
          {
            title: L('Мгновенная командная строка', 'Миттєвий командний рядок', 'Instant command bar'),
            body: L('Нажмите Ctrl + K, чтобы найти канал по #, задачу, статью БЗ или сразу переключиться в нужный модуль без мыши.', 'Натисніть Ctrl + K, щоб знайти канал за #, завдання, статтю БЗ або одразу перейти у потрібний модуль без миші.', 'Press Ctrl + K to jump to #channels, tasks, KB articles, or any module hands-free.')
          },
          {
            title: L('История переходов как в браузере', 'Історія переходів як у браузері', 'Browser-style history'),
            body: L('Комбинации Alt + ← и Alt + → возвращают к предыдущему или следующему экрану внутри Hub Laconio.', 'Комбінації Alt + ← та Alt + → повертають до попереднього або наступного екрана всередині Hub Laconio.', 'Use Alt + ← and Alt + → to move back and forward through visited screens.')
          },
          {
            title: L('Сворачивание и расширение панелей', 'Згортання та розширення панелей', 'Toggle panels cleanly'),
            body: L('Ctrl + \\ разворачивает левую навигацию с полными названиями и кнопками Pop-out, а Ctrl + Shift + \\ открывает правую панель.', 'Ctrl + \\ розгортає ліву навігацію з повними назвами та кнопками Pop-out, а Ctrl + Shift + \\ відкриває праву панель.', 'Ctrl + \\ expands the left rail with full labels and Pop-out buttons; Ctrl + Shift + \\ toggles the right panel.')
          }
        ]
      },
      {
        category: L('ИИ-Агент Antigravity', 'ШІ-Агент Antigravity', 'Antigravity AI'),
        items: [
          {
            title: L('Split-Screen и Full-Screen ИИ', 'Split-Screen та Full-Screen ШІ', 'Split-Screen & Full-Screen AI'),
            body: L('Нажмите на иконку ✦ внизу левой панели (или правый язычок экрана), чтобы открыть Antigravity AI параллельно с текущей работой.', 'Натисніть на іконку ✦ внизу лівої панелі (або правий язичок екрана), щоб відкрити Antigravity AI паралельно з поточною роботою.', 'Click ✦ at the bottom-left rail (or the right-edge pull-tab) to run Antigravity AI alongside any view.')
          },
          {
            title: L('Переключение моделей и усилий', 'Перемикання моделей і зусиль', 'Model & effort selector'),
            body: L('В выпадающем меню модели внутри правой панели можно быстро выбирать подходящий уровень reasoning под задачу.', 'У випадному меню моделі всередині правої панелі можна швидко вибирати потрібний рівень reasoning під задачу.', 'Pick the optimal model and reasoning effort from the dropdown inside the AI panel.')
          }
        ]
      },
      {
        category: L('Задачи и окна Pop-out', 'Завдання та вікна Pop-out', 'Tasks & Pop-out Windows'),
        items: [
          {
            title: L('Отдельные плавающие окна', 'Окремі плаваючі вікна', 'Floating Pop-out windows'),
            body: L('Тикеты, Финансы и Модерацию можно вынести в отдельное плавающее окно поверх других экранов через кнопку Pop-out на расширенной панели.', 'Тікети, Фінанси та Модерацію можна винести в окреме плаваюче вікно поверх інших екранів через кнопку Pop-out на розширеній панелі.', 'Pop out Tickets, Finance, or Moderation into floating windows from the expanded left rail.')
          },
          {
            title: L('Контекстное меню ПКМ', 'Контекстне меню ПКМ', 'Right-click context menu'),
            body: L('Правый клик по пространствам, папкам, спискам, каналам или задачам открывает быстрые действия: права, дублирование и удаление.', 'Правий клік по просторах, папках, списках, каналах або завданнях відкриває швидкі дії: права, дублювання та видалення.', 'Right-click spaces, folders, lists, channels, or tasks for quick permissions and actions.')
          }
        ]
      },
      {
        category: L('Серверы и права RBAC', 'Сервери та права RBAC', 'Servers & RBAC'),
        items: [
          {
            title: L('Предпросмотр глазами любой роли', 'Попередній перегляд очима будь-якої ролі', 'Preview as any role'),
            body: L('Меню «Роль» в верхнем баре мгновенно показывает, какие разделы и кнопки видят Модератор, Кодер, Дизайнер или Партнёр.', 'Меню «Роль» у верхньому барі миттєво показує, які розділи й кнопки бачать Модератор, Кодер, Дизайнер або Партнер.', 'Use the topbar Role dropdown to preview visibility for Moderator, Coder, Designer, or Partner.')
          },
          {
            title: L('Резервные копии серверов', 'Резервні копії серверів', 'Server backups vault'),
            body: L('В выпадающем меню сервера (вверху слева) есть кнопка «Копии» для снимков состояния и быстрого отката.', 'У випадному меню сервера (згори зліва) є кнопка «Копії» для знімків стану та швидкого відкату.', 'Open the top-left server menu and hit Backups to manage snapshots and rollbacks.')
          }
        ]
      },
      {
        category: L('Общение и звонки', 'Спілкування та дзвінки', 'Communication & Calls'),
        items: [
          {
            title: L('Почтовый ящик как в Discord + ClickUp', 'Поштова скринька як у Discord + ClickUp', 'Discord + ClickUp Inbox'),
            body: L('Нажмите Alt + I, чтобы увидеть задачи сразу по всем серверам, упоминания @ник, закладки и настройки «Не беспокоить».', 'Натисніть Alt + I, щоб побачити завдання одразу по всіх серверах, згадки @нік, закладки та налаштування «Не турбувати».', 'Press Alt + I for cross-server tasks, @mentions, bookmarks, and Do Not Disturb settings.')
          },
          {
            title: L('Звонки с общей доской', 'Дзвінки зі спільною дошкою', 'Calls with shared board'),
            body: L('В голосовых каналах доступна сцена звонка с демонстрацией экрана и встроенной совместной доской.', 'У голосових каналах доступна сцена дзвінка з демонстрацією екрана та вбудованою спільною дошкою.', 'Voice channels include a full Call Stage with screen sharing and a collaborative board.')
          }
        ]
      }
    ];
  }

  function getHotkeysList() {
    return [
      { keys: ['Ctrl', 'K'], desc: L('Быстрый поиск (каналы #, задачи, вики, модули)', 'Швидкий пошук (канали #, завдання, вікі, модулі)', 'Global command search (#channels, tasks, wiki)') },
      { keys: ['Alt', 'H'], desc: L('Открыть / скрыть панель «Гайд и советы»', 'Відкрити / сховати панель «Гайд і поради»', 'Toggle Guide & Tips center') },
      { keys: ['Alt', 'N'], desc: L('Быстро создать задачу', 'Швидко створити завдання', 'Quick-create a new task') },
      { keys: ['Alt', 'I'], desc: L('Открыть «Почтовый ящик» и уведомления', 'Відкрити «Поштову скриньку» та сповіщення', 'Toggle Inbox & notifications') },
      { keys: ['Ctrl', '\\'], desc: L('Развернуть / свернуть левую панель навигации', 'Розгорнути / згорнути ліву панель навігації', 'Expand / collapse left navigation rail') },
      { keys: ['Ctrl', 'Shift', '\\'], desc: L('Открыть / скрыть правую панель ИИ-Агента', 'Відкрити / сховати праву панель ШІ-Агента', 'Toggle right AI Agent panel') },
      { keys: ['Ctrl', ','], desc: L('Открыть настройки профиля и аккаунтов', 'Відкрити налаштування профілю та акаунтів', 'Open profile & account settings') },
      { keys: ['Alt', '← / →'], desc: L('Назад / вперёд по истории экранов', 'Назад / вперед по історії екранів', 'Navigate back / forward in history') },
      { keys: ['Ctrl', '+ / − / 0'], desc: L('Масштаб интерфейса и сброс к 100%', 'Масштаб інтерфейсу та скидання до 100%', 'Zoom UI in / out / reset to 100%') },
      { keys: ['Esc'], desc: L('Закрыть тур, панель, поповер или модалку', 'Закрити тур, панель, поповер або модалку', 'Close tour, panel, popover, or modal') },
      { keys: ['ПКМ'], desc: L('Контекстное меню задач, папок и каналов', 'Контекстне меню завдань, папок і каналів', 'Context menu for tasks, folders, and channels') }
    ];
  }

  function getTourSteps() {
    return [
      {
        id: 'home-welcome',
        target: '.cu-home-hero',
        ensureHome: true,
        placement: 'bottom',
        icon: 'home',
        title: L('Добро пожаловать в Hub Laconio!', 'Ласкаво просимо до Hub Laconio!', 'Welcome to Hub Laconio!'),
        desc: L(
          'Это единый центр управления проектом: задачи, чаты, серверы, аналитика, доски, база знаний и ИИ-Агент Antigravity. Пройдём короткий тур по главным элементам.',
          'Це єдиний центр керування проєктом: завдання, чати, сервери, аналітика, дошки, база знань і ШІ-Агент Antigravity. Пройдемо короткий тур головними елементами.',
          'Your unified project workspace: tasks, chats, servers, analytics, boards, KB, and Antigravity AI. Let’s take a quick tour of the key areas.'
        ),
        tip: L(
          'На главной странице всегда есть карточки обучения — вы сможете перезапустить этот гайд в любой момент.',
          'На головній сторінці завжди є картки навчання — ви зможете перезапустити цей гайд у будь-який момент.',
          'The Home Hub always keeps Guide & Tips cards handy so you can revisit this tour anytime.'
        )
      },
      {
        id: 'server-switcher',
        target: '#server-status-btn',
        placement: 'bottom',
        icon: 'server',
        title: L('Переключатель серверов и копии', 'Перемикач серверів і копії', 'Server switcher & backups'),
        desc: L(
          'Здесь отображается активный проект и его онлайн-статус. В меню можно переключать серверы, создавать новые или открывать хранилище резервных копий.',
          'Тут відображається активний проєкт і його онлайн-статус. У меню можна перемикати сервери, створювати нові або відкривати сховище резервних копій.',
          'Displays the active project and status dot. Switch servers, add new ones, or open the Backups Vault to manage snapshots.'
        ),
        tip: L(
          'Каждый сервер имеет свои пространства, каналы, графики TPS и права доступа.',
          'Кожен сервер має власні простори, канали, графіки TPS і права доступу.',
          'Each server maintains its own spaces, channels, TPS telemetry, and RBAC settings.'
        )
      },
      {
        id: 'command-search',
        target: '.cu-command-bar',
        placement: 'bottom',
        icon: 'search',
        title: L('Умный поиск (Ctrl + K)', 'Розумний пошук (Ctrl + K)', 'Command search (Ctrl + K)'),
        desc: L(
          'Мгновенный поиск по каналам через #, задачам, статьям Базы знаний и разделам интерфейса. Рядом находится переключатель светлой и тёмной темы.',
          'Миттєвий пошук по каналах через #, завданнях, статтях Бази знань і розділах інтерфейсу. Поруч — перемикач світлої й темної теми.',
          'Search #channels, tasks, Knowledge Base articles, and UI actions instantly. Theme toggle sits right next to it.'
        ),
        tip: L(
          'Используйте стрелки ↑/↓ и Enter, чтобы переходить по результатам вообще без мыши.',
          'Використовуйте стрілки ↑/↓ та Enter, щоб переходити по результатах узагалі без миші.',
          'Use ↑/↓ arrows and Enter to jump straight to any result with the keyboard.'
        )
      },
      {
        id: 'inbox-roles',
        target: '#topbar-inbox-btn',
        fallbackTarget: '#role-dropdown-btn',
        placement: 'bottom',
        icon: 'inbox',
        title: L('Почтовый ящик и роли (Alt + I)', 'Поштова скринька та ролі (Alt + I)', 'Inbox & role preview (Alt + I)'),
        desc: L(
          'В Inbox собираются задачи со всех серверов, упоминания @ник и закладки. Справа от него — переключатель «Роль» для проверки интерфейса глазами других участников.',
          'В Inbox збираються завдання з усіх серверів, згадки @нік і закладки. Праворуч від нього — перемикач «Роль» для перевірки інтерфейсу очима інших учасників.',
          'Inbox aggregates cross-server tasks, @mentions, and bookmarks. Right beside it, the Role switcher previews RBAC access for any role.'
        ),
        tip: L(
          'Внутри Inbox можно включить режим «Не беспокоить» и заглушить @everyone по каждому серверу.',
          'Усередині Inbox можна ввімкнути режим «Не турбувати» і заглушити @everyone по кожному серверу.',
          'Inside Inbox you can toggle Do Not Disturb and mute @everyone per server.'
        )
      },
      {
        id: 'global-rail',
        target: '#cu-global-rail .cu-rail-top',
        fallbackTarget: '#cu-global-rail',
        placement: 'right',
        icon: 'layers',
        title: L('Глобальная левая панель', 'Глобальна ліва панель', 'Global navigation rail'),
        desc: L(
          'Главный пульт переключения между всеми модулями: Задачи, Личные, Серверы, Диагностика, Граф, Доски, Студия, Знания, Тикеты, Финансы и Модерация.',
          'Головний пульт перемикання між усіма модулями: Завдання, Особисті, Сервери, Діагностика, Граф, Дошки, Студія, Знання, Тікети, Фінанси та Модерація.',
          'Fast switcher across every module: Tasks, DMs, Servers, Diagnostics, Graph, Boards, Studio, KB, Tickets, Finance, and Moderation.'
        ),
        tip: L(
          'Разверните панель (Ctrl + \\), чтобы увидеть полные названия и кнопки Pop-out для отдельных окон.',
          'Розгорніть панель (Ctrl + \\), щоб побачити повні назви й кнопки Pop-out для окремих вікон.',
          'Expand the rail (Ctrl + \\) to see full labels and Pop-out buttons for floating windows.'
        )
      },
      {
        id: 'tasks-spaces',
        target: '[data-rail-action="spaces"]',
        placement: 'right',
        icon: 'square-check',
        title: L('Задачи и пространства', 'Завдання і простори', 'Tasks & Spaces'),
        desc: L(
          'Полноценное рабочее пространство в стиле ClickUp: Доска, Список, спринты, колонка проверки задач от ИИ и гибкое дерево папок.',
          'Повноцінний робочий простір у стилі ClickUp: Дошка, Список, спринти, колонка перевірки завдань від ШІ та гнучке дерево папок.',
          'ClickUp-grade workspace with Board, List, sprints, an AI review column, and structured folder trees.'
        ),
        tip: L(
          'Быстрое создание задачи всегда доступно по Alt + N или по сиреневой кнопке «+» внизу панели.',
          'Швидке створення завдання завжди доступне за Alt + N або за кнопкою «+» внизу панелі.',
          'Quick-create a task anytime with Alt + N or the purple + button at the bottom of the rail.'
        )
      },
      {
        id: 'comms-hub',
        target: '[data-open-special="dms-hub"]',
        fallbackTarget: '[data-open-special="discord-hub"]',
        placement: 'right',
        icon: 'send',
        title: L('Личные чаты и серверы', 'Особисті чати й сервери', 'Direct chats & servers'),
        desc: L(
          '«Личные» — мессенджер 1-на-1 в стиле Telegram с @username. Ниже «Серверы» — Discord-каналы, голосовые комнаты, стрим экрана и общая доска звонка.',
          '«Особисті» — месенджер 1-на-1 у стилі Telegram з @username. Нижче «Сервери» — Discord-канали, голосові кімнати, стрім екрана та спільна дошка дзвінка.',
          'Direct Messages work like Telegram with @handles. Servers right below give you Discord-style text/voice channels and Call Stage.'
        ),
        tip: L(
          'Фиолетовые бейджи на иконках показывают живое число непрочитанных сообщений.',
          'Фіолетові бейджі на іконках показують живу кількість непрочитаних повідомлень.',
          'Purple badges show live unread message counts.'
        )
      },
      {
        id: 'analytics-creative',
        target: '[data-open-special="server-analytics"]',
        fallbackTarget: '[data-open-special="boards-hub"]',
        placement: 'right',
        icon: 'activity',
        title: L('Аналитика, Доски и Студия', 'Аналітика, Дошки та Студія', 'Analytics, Boards & Studio'),
        desc: L(
          'Следите за TPS/MSPT и удержанием игроков в «Сервере», стройте зависимости в «Графе», рисуйте схемы на «Досках» и настраивайте эксперименты в «Студии».',
          'Стежте за TPS/MSPT і утриманням гравців у «Сервері», будуйте залежності у «Графі», малюйте схеми на «Дошках» і налаштовуйте експерименти у «Студії».',
          'Track TPS/MSPT and retention in Server, map links in Graph, sketch flows in Boards, and manage tools/Labs in Studio.'
        ),
        tip: L(
          'Зелёная точка у иконки «Сервер» означает стабильный TPS (≥ 19.5).',
          'Зелена крапка біля іконки «Сервер» означає стабільний TPS (≥ 19.5).',
          'The green dot on the Server icon indicates healthy TPS (≥ 19.5).'
        )
      },
      {
        id: 'ai-antigravity',
        target: '#rail-ai-split-btn',
        fallbackTarget: '#toggle-right-panel-btn',
        placement: 'right',
        icon: 'sparkles',
        title: L('Antigravity AI всегда под рукой', 'Antigravity AI завжди під рукою', 'Antigravity AI on demand'),
        desc: L(
          'Кнопка ✦ запускает ИИ-Агента в режиме Split-Screen или Full-Screen рядом с любым модулем — можно анализировать логи, писать код и создавать задачи.',
          'Кнопка ✦ запускає ШІ-Агента в режимі Split-Screen або Full-Screen поруч із будь-яким модулем — можна аналізувати логи, писати код і створювати завдання.',
          'The ✦ button toggles Antigravity AI in Split-Screen or Full-Screen alongside any module for logs, code, and task drafting.'
        ),
        tip: L(
          'Также правую панель можно быстро открыть с клавиатуры через Ctrl + Shift + \\.',
          'Також праву панель можна швидко відкрити з клавіатури через Ctrl + Shift + \\.',
          'You can also toggle the right AI panel with Ctrl + Shift + \\.'
        )
      },
      {
        id: 'guide-rail-btn',
        target: '#rail-guide-btn',
        placement: 'right',
        icon: 'help-circle',
        title: L('Центр подсказок и гайдов', 'Центр підказок і гайдів', 'Help & Guide Center'),
        desc: L(
          'Вот кнопка «?» — нажмите её в любой момент (или Alt + H), чтобы получить советы именно для текущего экрана, список всех разделов, горячие клавиши и повторно запустить этот гайд.',
          'Ось кнопка «?» — натисніть її в будь-який момент (або Alt + H), щоб отримати поради саме для поточного екрана, список усіх розділів, гарячі клавіші та повторно запустити цей гайд.',
          'This “?” button (or Alt + H) opens contextual tips for whichever screen you are on, the full module guide, hotkeys, and a button to replay this tour.'
        ),
        tip: L(
          'Готово! Вы всегда можете вернуться сюда и нажать «Пройти полный гайд».',
          'Готово! Ви завжди можете повернутися сюди та натиснути «Пройти повний гайд».',
          'All set! Come back here anytime and click Replay Full Guide.'
        )
      }
    ];
  }

  // =========================================================================
  // Home Hub HTML Builders (Banner + Separate 4-Card Section)
  // =========================================================================

  function renderHomeBannerHtml() {
    const store = ensureStoreLoaded();
    if (!shouldShowHomeBanner(store)) return '';
    const stats = getChecklistStats();
    const allDone = store.tourCompleted && stats.done === stats.total;
    const isCompact = Boolean(store.homeBannerCollapsed);
    const hasProgress = store.lastTourStep > 0 && !store.tourCompleted;

    const primaryLabel = store.tourCompleted
      ? L('Пройти гайд заново', 'Пройти гайд заново', 'Replay Guide')
      : hasProgress
        ? L('Продолжить гайд', 'Продовжити гайд', 'Resume Guide')
        : L('Запустить полный гайд', 'Запустити повний гайд', 'Start Full Guide');

    return `
      <div class="lcg-home-banner ${isCompact ? 'is-compact' : ''} ${allDone ? 'is-done' : ''}" data-lcg-banner="1">
        <div class="lcg-home-banner-main">
          <div class="lcg-home-banner-ico">
            ${icon(allDone ? 'check' : 'compass', 20)}
          </div>
          <div class="lcg-home-banner-copy">
            <div class="lcg-home-banner-title-row">
              <h2 class="lcg-home-banner-title">
                ${esc(
                  allDone
                    ? L('Обучение пройдено!', 'Навчання пройдено!', 'Onboarding complete!')
                    : L('Быстрый старт в Hub Laconio', 'Швидкий старт у Hub Laconio', 'Quick start in Hub Laconio')
                )}
              </h2>
              <span class="lcg-badge ${allDone ? 'is-done' : ''}">
                ${esc(
                  store.tourCompleted
                    ? L('Тур 10/10 ✓', 'Тур 10/10 ✓', 'Tour 10/10 ✓')
                    : hasProgress
                      ? L(`Шаг ${store.lastTourStep + 1}/10`, `Крок ${store.lastTourStep + 1}/10`, `Step ${store.lastTourStep + 1}/10`)
                      : L('Интерактивный тур · 2 мин', 'Інтерактивний тур · 2 хв', 'Interactive tour · 2 min')
                )}
              </span>
            </div>
            <p class="lcg-home-banner-desc">
              ${esc(
                L(
                  'Узнайте, где находятся задачи, чаты, аналитика, доски, горячие клавиши и ИИ-Агент Antigravity.',
                  'Дізнайтеся, де знаходяться завдання, чати, аналітика, дошки, гарячі клавіші та ШІ-Агент Antigravity.',
                  'Discover where tasks, chats, analytics, boards, shortcuts, and Antigravity AI live.'
                )
              )}
            </p>
            <div class="lcg-home-progress-wrap">
              <div class="lcg-progress-track">
                <div class="lcg-progress-fill ${stats.done === stats.total ? 'is-done' : ''}" style="width:${stats.pct}%"></div>
              </div>
              <span class="lcg-progress-label">${stats.done}/${stats.total}</span>
            </div>
          </div>
        </div>
        <div class="lcg-home-banner-actions">
          <button type="button" class="lcg-btn lcg-btn-primary" data-guide-action="${hasProgress ? 'resume-tour' : 'start-tour'}">
            ${icon(store.tourCompleted ? 'refresh' : 'play', 12)}
            <span>${esc(primaryLabel)}</span>
          </button>
          <button type="button" class="lcg-btn" data-guide-action="open-panel:overview">
            ${icon('help-circle', 13)}
            <span>${esc(L('Подсказки', 'Підказки', 'Tips Center'))}</span>
          </button>
          <button type="button" class="lcg-home-banner-toggle" data-guide-action="toggle-home-banner" title="${esc(isCompact ? L('Развернуть баннер', 'Розгорнути банер', 'Expand banner') : L('Свернуть баннер', 'Згорнути банер', 'Collapse banner'))}" aria-label="${esc(isCompact ? L('Развернуть баннер', 'Розгорнути банер', 'Expand banner') : L('Свернуть баннер', 'Згорнути банер', 'Collapse banner'))}">
            ${icon(isCompact ? 'chevron-down' : 'chevron-up', 15)}
          </button>
          <button type="button" class="lcg-home-banner-close" data-guide-action="dismiss-home-banner" title="${esc(L('Закрыть навсегда', 'Закрити назавжди', 'Dismiss permanently'))}" aria-label="${esc(L('Закрыть панель обучения навсегда', 'Закрити панель навчання назавжди', 'Dismiss onboarding banner permanently'))}">
            ${icon('close', 15)}
          </button>
        </div>
      </div>
    `;
  }

  function renderHomeCardsSectionHtml() {
    const store = ensureStoreLoaded();
    const stats = getChecklistStats();
    const hasProgress = store.lastTourStep > 0 && !store.tourCompleted;

    const guideCards = [
      {
        accent: 'guide-tour',
        action: 'start-tour',
        icon: 'compass',
        title: L('Полный интерактивный гайд', 'Повний інтерактивний гайд', 'Full Interactive Tour'),
        pill: store.tourCompleted
          ? `<span class="cu-home-card-pill" style="background:var(--cu-green-soft);color:var(--cu-green-text)">${esc(L('Пройден ✓', 'Пройдено ✓', 'Done ✓'))}</span>`
          : `<span class="cu-home-card-pill" style="background:var(--cu-purple-soft);color:var(--cu-purple-text)">${hasProgress ? `${store.lastTourStep + 1}/10` : '0/10'}</span>`,
        desc: L(
          'Пошаговая подсветка всех ключевых элементов: поиск, роли, Inbox, левая панель, ИИ-Агент и кнопка «?».',
          'Покрокове підсвічування всіх ключових елементів: пошук, ролі, Inbox, ліва панель, ШІ-Агент і кнопка «?».',
          'Step-by-step spotlight tour covering search, roles, Inbox, left rail, AI Agent, and the “?” button.'
        )
      },
      {
        accent: 'guide-modules',
        action: 'open-panel:modules',
        icon: 'layers',
        title: L('Гид по разделам', 'Гід по розділах', 'Modules Guide'),
        pill: '<span class="cu-home-card-pill">13</span>',
        desc: L(
          'Краткий обзор каждого модуля Hub Laconio — от Задач и Досок до Тикетов, Финансов и Модерации.',
          'Короткий огляд кожного модуля Hub Laconio — від Завдань і Дощок до Тікетів, Фінансів і Модерації.',
          'Quick overview of all 13 modules — from Tasks and Boards to Tickets, Finance, and Moderation.'
        )
      },
      {
        accent: 'guide-tips',
        action: 'open-panel:tips',
        icon: 'lightbulb',
        title: L('Советы и фишки', 'Поради та фішки', 'Tips & Tricks'),
        pill: `<span class="cu-home-card-pill">${esc(L('PRO', 'PRO', 'PRO'))}</span>`,
        desc: L(
          'Полезные сценарии: окна Pop-out, меню ПКМ, Antigravity AI Split-Screen, бэкапы и проверка ролей RBAC.',
          'Корисні сценарії: вікна Pop-out, меню ПКМ, Antigravity AI Split-Screen, бекапи та перевірка ролей RBAC.',
          'Power-user workflows: Pop-out windows, right-click menus, AI Split-Screen, backups, and RBAC preview.'
        )
      },
      {
        accent: 'guide-keys',
        action: 'open-panel:hotkeys',
        icon: 'keyboard',
        title: L('Клавиши и чек-лист', 'Клавіші та чек-лист', 'Hotkeys & Checklist'),
        pill: `<span class="cu-home-card-pill" style="${stats.done === stats.total ? 'background:var(--cu-green-soft);color:var(--cu-green-text)' : ''}">${stats.done}/${stats.total}</span>`,
        desc: L(
          'Шпаргалка горячих клавиш (Ctrl + K, Alt + N, Alt + I, Alt + H) и прогресс знакомства с приложением.',
          'Шпаргалка гарячих клавіш (Ctrl + K, Alt + N, Alt + I, Alt + H) і прогрес знайомства з застосунком.',
          'Keyboard shortcut cheat-sheet (Ctrl + K, Alt + N, Alt + I, Alt + H) and onboarding checklist progress.'
        )
      }
    ];

    const cardInfoLabel = L('Описание раздела', 'Опис розділу', 'Section description');

    return `
      <section class="cu-home-section lcg-home-cards-section" id="home-guide-section">
        <div class="lcg-home-section-head">
          <div class="cu-home-section-label">${esc(L('Обучение, гайд и подсказки', 'Навчання, гайд і підказки', 'Onboarding, Guide & Tips'))}</div>
          <span class="lcg-home-section-hint">
            ${esc(L('Всегда доступно через', 'Завжди доступно через', 'Always available via'))}
            <strong>?</strong>
            ${esc(L('снизу слева или', 'знизу зліва або', 'bottom-left or'))}
            <kbd>Alt + H</kbd>
          </span>
        </div>
        <div class="cu-home-grid">
          ${guideCards
            .map(
              (c) => `
              <button type="button" class="cu-home-card" data-home-accent="${esc(c.accent)}" data-guide-action="${esc(c.action)}" data-home-desc="${esc(c.desc || '')}">
                ${c.pill ? `<div class="cu-home-card-badges">${c.pill}</div>` : ''}
                <div class="cu-home-card-cover">
                  <span class="cu-home-card-icon-wrap" aria-hidden="true">${icon(c.icon, 20)}</span>
                  <span class="cu-home-card-title">${esc(c.title)}</span>
                </div>
                ${c.desc ? `<span role="button" tabindex="0" class="cu-home-card-info-btn" data-home-card-info="1" aria-expanded="false" aria-haspopup="dialog" aria-label="${esc(cardInfoLabel)}" title="${esc(cardInfoLabel)}">?</span>` : ''}
              </button>
            `
            )
            .join('')}
        </div>
      </section>
    `;
  }

  function renderHomeWidget(container) {
    const html = `${renderHomeBannerHtml()}${renderHomeCardsSectionHtml()}`;
    if (container) container.innerHTML = html;
    return html;
  }

  function refreshHomeMountInPlace() {
    const existingBanner = document.querySelector('.lcg-home-banner[data-lcg-banner="1"]');
    const nextBannerHtml = renderHomeBannerHtml().trim();
    if (existingBanner && !nextBannerHtml) {
      existingBanner.remove();
    } else if (existingBanner && nextBannerHtml) {
      const wrap = document.createElement('div');
      wrap.innerHTML = nextBannerHtml;
      if (wrap.firstElementChild) existingBanner.replaceWith(wrap.firstElementChild);
    } else if (!existingBanner && nextBannerHtml) {
      const hero = document.querySelector('.cu-home-wrap .cu-home-hero');
      if (hero) {
        const wrap = document.createElement('div');
        wrap.innerHTML = nextBannerHtml;
        if (wrap.firstElementChild) hero.insertAdjacentElement('afterend', wrap.firstElementChild);
      }
    }
    const section = document.getElementById('home-guide-section');
    if (section) {
      const wrap = document.createElement('div');
      wrap.innerHTML = renderHomeCardsSectionHtml().trim();
      if (wrap.firstElementChild) section.replaceWith(wrap.firstElementChild);
    }
  }

  // =========================================================================
  // Rail Button Indicator Sync
  // =========================================================================

  function syncRailButton() {
    const btn = document.getElementById(RAIL_BTN_ID);
    const store = ensureStoreLoaded();
    const stats = getChecklistStats();
    const appEl = document.getElementById('app');

    if (document.body) {
      document.body.classList.toggle('lcg-rail-expanded', Boolean(appEl && appEl.classList.contains('rail-expanded')));
    }

    if (!btn) return;
    btn.classList.toggle('is-open', ui.panelOpen);
    btn.classList.toggle('active', ui.panelOpen);
    btn.setAttribute('aria-expanded', String(ui.panelOpen));

    const dot = btn.querySelector('.cu-rail-guide-dot');
    if (dot) {
      dot.style.display = store.tourCompleted ? 'none' : '';
    }
    const pill = btn.querySelector('.cu-rail-guide-pill');
    if (pill) {
      const doneAll = store.tourCompleted && stats.done === stats.total;
      pill.classList.toggle('is-done', doneAll);
      pill.textContent = doneAll ? '✓' : `${stats.done}/${stats.total}`;
    }
  }

  // =========================================================================
  // Root Overlay Container
  // =========================================================================

  function getRoot() {
    let el = document.getElementById(ROOT_ID);
    if (!el && document.body) {
      el = document.createElement('div');
      el.id = ROOT_ID;
      el.className = 'lcg-root';
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }

  // =========================================================================
  // Help & Tips Panel Rendering
  // =========================================================================

  function renderOverviewTabHtml(q) {
    const store = ensureStoreLoaded();
    const stats = getChecklistStats();
    const viewKey = detectActiveViewKey();
    const tipsMap = getContextTipsMap();
    const ctxInfo = tipsMap[viewKey] || tipsMap.home;
    const checklist = getChecklistItems();
    const hasProgress = store.lastTourStep > 0 && !store.tourCompleted;

    const filteredChecklist = q
      ? checklist.filter((item) => (item.label + ' ' + item.hint).toLowerCase().includes(q))
      : checklist;

    const contextHtml = `
      <div class="lcg-context-card">
        <div class="lcg-context-head">
          <span class="lcg-context-ico">${icon(ctxInfo.icon, 14)}</span>
          <div style="min-width:0">
            <div class="lcg-context-kicker">${esc(L('Вы сейчас здесь', 'Ви зараз тут', 'Current screen'))}</div>
            <div class="lcg-context-title">${esc(ctxInfo.title)}</div>
          </div>
        </div>
        <p class="lcg-context-summary">${esc(ctxInfo.summary)}</p>
        <ul class="lcg-context-list">
          ${ctxInfo.tips.map((tip) => `<li>${esc(tip)}</li>`).join('')}
        </ul>
        ${
          ctxInfo.keys && ctxInfo.keys.length
            ? `<div class="lcg-context-keys">${ctxInfo.keys.map((k) => `<kbd class="lcg-kbd">${esc(k)}</kbd>`).join('')}</div>`
            : ''
        }
      </div>
    `;

    const tourCardHtml = `
      <div class="lcg-tour-launch-card">
        <div class="lcg-tour-launch-top">
          <div style="min-width:0">
            <h3 class="lcg-tour-launch-title">${esc(L('Полный интерактивный гайд', 'Повний інтерактивний гайд', 'Full interactive tour'))}</h3>
            <p class="lcg-tour-launch-desc">
              ${esc(
                store.tourCompleted
                  ? L('Вы уже прошли все 10 шагов. Можно запустить тур заново в любой момент.', 'Ви вже пройшли всі 10 кроків. Можна запустити тур заново в будь-який момент.', 'You completed all 10 steps. Replay anytime to refresh.')
                  : L('10 шагов с подсветкой ключевых кнопок и панелей прямо на экране.', '10 кроків із підсвічуванням ключових кнопок і панелей просто на екрані.', '10 steps highlighting real buttons and panels right in the app.')
              )}
            </p>
          </div>
          <span class="lcg-badge ${store.tourCompleted ? 'is-done' : ''}">
            ${store.tourCompleted ? L('Готово ✓', 'Готово ✓', 'Done ✓') : hasProgress ? `${store.lastTourStep + 1}/10` : '10'}
          </span>
        </div>
        <div class="lcg-tour-launch-actions">
          <button type="button" class="lcg-btn lcg-btn-primary" data-guide-action="${hasProgress ? 'resume-tour' : 'start-tour'}">
            ${icon(store.tourCompleted ? 'refresh' : 'play', 11)}
            <span>${esc(store.tourCompleted ? L('Повторить тур', 'Повторити тур', 'Replay tour') : hasProgress ? L('Продолжить', 'Продовжити', 'Resume') : L('Запустить гайд', 'Запустити гайд', 'Start guide'))}</span>
          </button>
          ${
            hasProgress
              ? `<button type="button" class="lcg-btn" data-guide-action="start-tour">${esc(L('Сначала', 'Спочатку', 'Restart'))}</button>`
              : ''
          }
        </div>
      </div>
    `;

    const checklistHtml = `
      <div class="lcg-section-label">
        <span>${esc(L('Чек-лист знакомства', 'Чек-лист знайомства', 'Onboarding checklist'))}</span>
        <span>${stats.done}/${stats.total} · ${stats.pct}%</span>
      </div>
      <div class="lcg-progress-track">
        <div class="lcg-progress-fill ${stats.done === stats.total ? 'is-done' : ''}" style="width:${stats.pct}%"></div>
      </div>
      <div class="lcg-checklist">
        ${
          filteredChecklist.length
            ? filteredChecklist
                .map((item) => {
                  const done = Boolean(store.checklist[item.id]);
                  return `
                    <button type="button" class="lcg-check-item ${done ? 'is-done' : ''}" data-lcg-check="${esc(item.id)}" aria-pressed="${String(done)}">
                      <span class="lcg-check-box">${done ? icon('check', 12) : ''}</span>
                      <span class="lcg-check-text">
                        <span class="lcg-check-label">${esc(item.label)}</span>
                        <span class="lcg-check-hint">${esc(item.hint)}</span>
                      </span>
                    </button>
                  `;
                })
                .join('')
            : `<div class="lcg-empty">${esc(L('Ничего не найдено', 'Нічого не знайдено', 'No matching items'))}</div>`
        }
      </div>
    `;

    return `${!q ? contextHtml + tourCardHtml : ''}${checklistHtml}`;
  }

  function renderModulesTabHtml(q) {
    const viewKey = detectActiveViewKey();
    const modules = getModulesCatalog();
    const filtered = q
      ? modules.filter((m) => (m.title + ' ' + m.desc + ' ' + m.tag).toLowerCase().includes(q))
      : modules;

    if (!filtered.length) {
      return `<div class="lcg-empty">${esc(L('Разделы по запросу не найдены', 'Розділи за запитом не знайдено', 'No matching modules'))}</div>`;
    }

    return `
      <div class="lcg-modules-list">
        ${filtered
          .map((m) => {
            const isCurrent = viewKey === m.id || (m.id === 'tasks-hub' && viewKey === 'dev-board');
            return `
              <div class="lcg-module-row ${isCurrent ? 'is-current' : ''}">
                <span class="lcg-module-ico">${icon(m.icon, 15)}</span>
                <div class="lcg-module-body">
                  <div class="lcg-module-head">
                    <span class="lcg-module-name">${esc(m.title)}</span>
                    <span class="lcg-module-tag">${esc(m.tag)}</span>
                    ${isCurrent ? `<span class="lcg-badge">${esc(L('Открыт', 'Відкрито', 'Open'))}</span>` : ''}
                  </div>
                  <p class="lcg-module-desc">${esc(m.desc)}</p>
                </div>
                <button type="button" class="lcg-btn lcg-btn-xs lcg-module-go"
                  data-lcg-open-module="${esc(m.id)}"
                  ${m.special ? `data-lcg-special="${esc(m.special)}"` : ''}
                  ${m.action ? `data-lcg-action="${esc(m.action)}"` : ''}
                  ${m.branchType ? `data-lcg-branch-type="${esc(m.branchType)}"` : ''}>
                  ${esc(isCurrent ? L('Здесь', 'Тут', 'Here') : L('Открыть', 'Відкрити', 'Open'))}
                </button>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function renderTipsTabHtml(q) {
    const groups = getTipsCategories();
    const htmlParts = [];
    for (const g of groups) {
      const items = q
        ? g.items.filter((it) => (g.category + ' ' + it.title + ' ' + it.body).toLowerCase().includes(q))
        : g.items;
      if (!items.length) continue;
      htmlParts.push(`
        <div class="lcg-tips-group">
          <div class="lcg-section-label">${esc(g.category)}</div>
          ${items
            .map(
              (it) => `
                <div class="lcg-tip-card">
                  <div class="lcg-tip-title">
                    <span style="color:var(--cu-purple-text);display:inline-flex">${icon('lightbulb', 13)}</span>
                    <span>${esc(it.title)}</span>
                  </div>
                  <p class="lcg-tip-body">${esc(it.body)}</p>
                </div>
              `
            )
            .join('')}
        </div>
      `);
    }
    return htmlParts.length
      ? htmlParts.join('')
      : `<div class="lcg-empty">${esc(L('Советы по запросу не найдены', 'Поради за запитом не знайдено', 'No matching tips'))}</div>`;
  }

  function renderHotkeysTabHtml(q) {
    const list = getHotkeysList();
    const filtered = q
      ? list.filter((item) => (item.desc + ' ' + item.keys.join(' ')).toLowerCase().includes(q))
      : list;

    if (!filtered.length) {
      return `<div class="lcg-empty">${esc(L('Клавиши по запросу не найдены', 'Клавіші за запитом не знайдено', 'No matching shortcuts'))}</div>`;
    }

    return `
      <div class="lcg-keys-list">
        ${filtered
          .map(
            (item) => `
              <div class="lcg-key-row">
                <span class="lcg-key-desc">${esc(item.desc)}</span>
                <span class="lcg-kbd-combo">
                  ${item.keys.map((k) => `<kbd class="lcg-kbd">${esc(k)}</kbd>`).join('')}
                </span>
              </div>
            `
          )
          .join('')}
      </div>
    `;
  }

  function renderOverlay() {
    const root = getRoot();
    if (!root) return;

    if (ui.tourActive) {
      renderTourOverlay(root);
      syncRailButton();
      return;
    }

    if (!ui.panelOpen) {
      root.innerHTML = '';
      syncRailButton();
      return;
    }

    const q = String(ui.searchQuery || '').trim().toLowerCase();
    const stats = getChecklistStats();
    let bodyHtml = '';
    if (ui.activeTab === 'modules') bodyHtml = renderModulesTabHtml(q);
    else if (ui.activeTab === 'tips') bodyHtml = renderTipsTabHtml(q);
    else if (ui.activeTab === 'hotkeys') bodyHtml = renderHotkeysTabHtml(q);
    else bodyHtml = renderOverviewTabHtml(q);

    const tabs = [
      { id: 'overview', label: L('Обзор', 'Огляд', 'Overview') },
      { id: 'modules', label: L('Разделы', 'Розділи', 'Modules') },
      { id: 'tips', label: L('Советы', 'Поради', 'Tips') },
      { id: 'hotkeys', label: L('Клавиши', 'Клавіші', 'Keys') }
    ];

    const existingBody = root.querySelector('.lcg-panel-body');
    const prevScroll = existingBody ? existingBody.scrollTop : 0;
    const prevSearchFocused = document.activeElement && document.activeElement.id === 'lcg-search-input';
    const prevSelStart = prevSearchFocused ? document.activeElement.selectionStart : null;

    root.innerHTML = `
      <div class="lcg-panel-backdrop" data-lcg-close-panel="1" aria-hidden="true"></div>
      <section id="${PANEL_ID}" class="lcg-panel" role="dialog" aria-label="${esc(L('Гайд и подсказки Hub Laconio', 'Гайд і підказки Hub Laconio', 'Hub Laconio Guide & Tips'))}">
        <header class="lcg-panel-header">
          <div class="lcg-panel-title-wrap">
            <span class="lcg-panel-ico">${icon('help-circle', 16)}</span>
            <div style="min-width:0">
              <h2 class="lcg-panel-title">${esc(L('Гайд и подсказки', 'Гайд і підказки', 'Guide & Tips'))}</h2>
              <div class="lcg-panel-sub">${esc(L(`Прогресс: ${stats.done}/${stats.total} · Alt + H`, `Прогрес: ${stats.done}/${stats.total} · Alt + H`, `Progress: ${stats.done}/${stats.total} · Alt + H`))}</div>
            </div>
          </div>
          <div class="lcg-panel-head-actions">
            <button type="button" class="lcg-btn lcg-btn-primary lcg-btn-xs" data-guide-action="start-tour">
              ${icon('play', 10)}
              <span>${esc(L('Полный гайд', 'Повний гайд', 'Full guide'))}</span>
            </button>
            <button type="button" class="lcg-icon-btn" data-lcg-close-panel="1" title="${esc(L('Закрыть (Esc)', 'Закрити (Esc)', 'Close (Esc)'))}" aria-label="${esc(L('Закрыть', 'Закрити', 'Close'))}">
              ${icon('close', 15)}
            </button>
          </div>
        </header>

        <div class="lcg-panel-tools">
          <div class="lcg-search-wrap">
            <span class="lcg-search-ico">${icon('search', 13)}</span>
            <input id="lcg-search-input" class="lcg-search-input" type="text" value="${esc(ui.searchQuery)}" placeholder="${esc(L('Поиск советов, разделов, клавиш...', 'Пошук порад, розділів, клавіш...', 'Search tips, modules, hotkeys...'))}" autocomplete="off" />
            ${
              ui.searchQuery
                ? `<button type="button" class="lcg-search-clear" data-lcg-clear-search="1" aria-label="${esc(L('Очистить', 'Очистити', 'Clear'))}">${icon('close', 12)}</button>`
                : ''
            }
          </div>
          <div class="lcg-tabs" role="tablist">
            ${tabs
              .map(
                (t) => `
                  <button type="button" role="tab" aria-selected="${String(ui.activeTab === t.id)}" class="lcg-tab ${ui.activeTab === t.id ? 'active' : ''}" data-lcg-tab="${esc(t.id)}">${esc(t.label)}</button>
                `
              )
              .join('')}
          </div>
        </div>

        <div class="lcg-panel-body">${bodyHtml}</div>

        <footer class="lcg-panel-footer">
          <button type="button" class="lcg-btn lcg-btn-primary lcg-btn-xs" data-guide-action="start-tour">
            ${icon('compass', 12)}
            <span>${esc(L('Пройти полный гайд', 'Пройти повний гайд', 'Start full guide'))}</span>
          </button>
          <button type="button" class="lcg-btn lcg-btn-ghost lcg-btn-xs" data-lcg-reset-progress="1">
            ${icon('refresh', 11)}
            <span>${esc(L('Сбросить', 'Скинути', 'Reset'))}</span>
          </button>
        </footer>
      </section>
    `;

    const newBody = root.querySelector('.lcg-panel-body');
    if (newBody && prevScroll > 0 && !q) {
      newBody.scrollTop = prevScroll;
    }
    if (prevSearchFocused) {
      const inp = document.getElementById('lcg-search-input');
      if (inp) {
        inp.focus();
        if (typeof prevSelStart === 'number') {
          try { inp.setSelectionRange(prevSelStart, prevSelStart); } catch (_) {}
        }
      }
    }
    syncRailButton();
  }

  // =========================================================================
  // Interactive Spotlight Tour
  // =========================================================================

  function isElementVisible(el) {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) return false;
    const st = window.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
    return true;
  }

  function findStepTarget(step) {
    if (!step) return null;
    if (step.target) {
      const el = document.querySelector(step.target);
      if (isElementVisible(el)) return el;
    }
    if (step.fallbackTarget) {
      const fb = document.querySelector(step.fallbackTarget);
      if (isElementVisible(fb)) return fb;
    }
    return null;
  }

  function positionTourElements() {
    if (!ui.tourActive) return;
    const steps = getTourSteps();
    const step = steps[ui.tourStep];
    if (!step) return;

    const backdrop = document.getElementById('lcg-tour-backdrop');
    const spot = document.getElementById('lcg-spotlight');
    const card = document.getElementById('lcg-tour-card');
    if (!card) return;

    const target = findStepTarget(step);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 12;

    if (!target || vw < 480) {
      if (backdrop) backdrop.classList.remove('has-spotlight');
      if (spot) spot.style.display = 'none';
      card.classList.add('is-centered');
      card.style.top = '';
      card.style.left = '';
      return;
    }

    const r = target.getBoundingClientRect();
    const spotPad = step.id === 'global-rail' ? 4 : 6;
    const sTop = Math.max(4, r.top - spotPad);
    const sLeft = Math.max(4, r.left - spotPad);
    const sWidth = Math.min(vw - sLeft - 4, r.width + spotPad * 2);
    const sHeight = Math.min(vh - sTop - 4, r.height + spotPad * 2);

    if (backdrop) backdrop.classList.add('has-spotlight');
    if (spot) {
      spot.style.display = 'block';
      spot.style.top = `${Math.round(sTop)}px`;
      spot.style.left = `${Math.round(sLeft)}px`;
      spot.style.width = `${Math.round(sWidth)}px`;
      spot.style.height = `${Math.round(sHeight)}px`;
    }

    card.classList.remove('is-centered');
    const cRect = card.getBoundingClientRect();
    const cW = cRect.width || 364;
    const cH = cRect.height || 260;
    const gap = 16;

    const placements = [];
    if (step.placement) placements.push(step.placement);
    ['right', 'bottom', 'left', 'top'].forEach((p) => {
      if (!placements.includes(p)) placements.push(p);
    });

    let chosenTop = null;
    let chosenLeft = null;

    for (const pl of placements) {
      if (pl === 'right' && sLeft + sWidth + gap + cW <= vw - pad) {
        chosenLeft = sLeft + sWidth + gap;
        chosenTop = sTop + sHeight / 2 - cH / 2;
        break;
      }
      if (pl === 'left' && sLeft - gap - cW >= pad) {
        chosenLeft = sLeft - gap - cW;
        chosenTop = sTop + sHeight / 2 - cH / 2;
        break;
      }
      if (pl === 'bottom' && sTop + sHeight + gap + cH <= vh - pad) {
        chosenLeft = sLeft + sWidth / 2 - cW / 2;
        chosenTop = sTop + sHeight + gap;
        break;
      }
      if (pl === 'top' && sTop - gap - cH >= pad) {
        chosenLeft = sLeft + sWidth / 2 - cW / 2;
        chosenTop = sTop - gap - cH;
        break;
      }
    }

    if (chosenTop === null || chosenLeft === null) {
      card.classList.add('is-centered');
      card.style.top = '';
      card.style.left = '';
      return;
    }

    chosenLeft = Math.max(pad, Math.min(vw - cW - pad, chosenLeft));
    chosenTop = Math.max(pad, Math.min(vh - cH - pad, chosenTop));
    card.style.left = `${Math.round(chosenLeft)}px`;
    card.style.top = `${Math.round(chosenTop)}px`;
  }

  function renderTourOverlay(root) {
    const steps = getTourSteps();
    const total = steps.length;
    const idx = Math.max(0, Math.min(total - 1, ui.tourStep));
    ui.tourStep = idx;
    const step = steps[idx];
    const pct = Math.round(((idx + 1) / total) * 100);
    const isLast = idx === total - 1;

    root.innerHTML = `
      <div id="lcg-tour-backdrop" class="lcg-tour-backdrop" data-lcg-tour-skip="1"></div>
      <div id="lcg-spotlight" class="lcg-spotlight" style="display:none" aria-hidden="true"></div>
      <div id="lcg-tour-card" class="lcg-tour-card is-centered" role="dialog" aria-modal="true" aria-label="${esc(step.title)}">
        <div class="lcg-tour-progress-bar">
          <div class="lcg-tour-progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="lcg-tour-body">
          <div class="lcg-tour-meta">
            <span class="lcg-tour-step-badge">${esc(L(`Шаг ${idx + 1} из ${total}`, `Крок ${idx + 1} із ${total}`, `Step ${idx + 1} of ${total}`))}</span>
            <button type="button" class="lcg-icon-btn" data-lcg-tour-skip="1" title="${esc(L('Закрыть гайд (Esc)', 'Закрити гайд (Esc)', 'Close tour (Esc)'))}" aria-label="${esc(L('Закрыть', 'Закрити', 'Close'))}">
              ${icon('close', 14)}
            </button>
          </div>
          <div class="lcg-tour-title-row">
            <span class="lcg-tour-ico">${icon(step.icon, 16)}</span>
            <h3 class="lcg-tour-title">${esc(step.title)}</h3>
          </div>
          <p class="lcg-tour-desc">${esc(step.desc)}</p>
          ${
            step.tip
              ? `<div class="lcg-tour-tip">
                   <span class="lcg-tour-tip-ico">${icon('lightbulb', 13)}</span>
                   <span>${esc(step.tip)}</span>
                 </div>`
              : ''
          }
          <div class="lcg-tour-dots" aria-label="${esc(L('Шаги гайда', 'Кроки гайда', 'Tour steps'))}">
            ${steps
              .map(
                (s, i) => `
                  <button type="button" class="lcg-tour-dot ${i === idx ? 'active' : i < idx ? 'is-past' : ''}" data-lcg-tour-jump="${i}" aria-label="${esc(L(`Шаг ${i + 1}`, `Крок ${i + 1}`, `Step ${i + 1}`))}" title="${esc(s.title)}"></button>
                `
              )
              .join('')}
          </div>
        </div>
        <div class="lcg-tour-footer">
          <button type="button" class="lcg-btn lcg-btn-ghost lcg-btn-xs" data-lcg-tour-skip="1">
            ${esc(L('Пропустить', 'Пропустити', 'Skip'))}
          </button>
          <div class="lcg-tour-nav">
            ${
              idx > 0
                ? `<button type="button" class="lcg-btn lcg-btn-xs" data-lcg-tour-prev="1">${icon('arrow-left', 12)}<span>${esc(L('Назад', 'Назад', 'Back'))}</span></button>`
                : ''
            }
            <button type="button" class="lcg-btn lcg-btn-primary lcg-btn-xs" data-lcg-tour-next="1">
              <span>${esc(isLast ? L('Завершить', 'Завершити', 'Finish') : L('Далее', 'Далі', 'Next'))}</span>
              ${isLast ? icon('check', 12) : icon('arrow-right', 12)}
            </button>
          </div>
        </div>
      </div>
    `;

    positionTourElements();
    window.requestAnimationFrame(() => positionTourElements());
  }

  function goToTourStep(nextIndex) {
    const steps = getTourSteps();
    const clamped = Math.max(0, Math.min(steps.length - 1, nextIndex));
    const step = steps[clamped];
    ui.tourStep = clamped;

    const store = ensureStoreLoaded();
    store.lastTourStep = clamped;
    saveStore();

    const token = ++ui.navToken;
    const app = getApp();

    if (step.ensureHome && detectActiveViewKey() !== 'home' && app && typeof app.openSpecialView === 'function') {
      app.openSpecialView('home');
      window.setTimeout(() => {
        if (token !== ui.navToken || !ui.tourActive) return;
        const target = findStepTarget(step);
        if (target && typeof target.scrollIntoView === 'function') {
          try { target.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
        }
        renderOverlay();
        window.setTimeout(() => {
          if (token === ui.navToken && ui.tourActive) positionTourElements();
        }, 120);
      }, 60);
      return;
    }

    const target = findStepTarget(step);
    if (target && typeof target.scrollIntoView === 'function') {
      try { target.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'nearest' }); } catch (_) {}
    }
    renderOverlay();
    window.setTimeout(() => {
      if (token === ui.navToken && ui.tourActive) positionTourElements();
    }, 90);
  }

  function completeTour() {
    const store = ensureStoreLoaded();
    store.tourCompleted = true;
    store.homeBannerDismissed = true;
    store.lastTourStep = 0;
    store.checklist.tour_done = true;
    saveStore();

    ui.tourActive = false;
    ui.navToken++;
    renderOverlay();
    refreshHomeMountInPlace();
    syncRailButton();

    const app = getApp();
    if (app && typeof app.showToast === 'function') {
      app.showToast(
        L(
          'Гайд пройден! Подсказки всегда доступны по кнопке «?» (Alt + H).',
          'Гайд пройдено! Підказки завжди доступні за кнопкою «?» (Alt + H).',
          'Guide complete! Tips are always available via the “?” button (Alt + H).'
        ),
        'success'
      );
    }
  }

  function startTour(startIndex) {
    const store = ensureStoreLoaded();
    if (window.LaconioInbox && typeof window.LaconioInbox.closePopover === 'function') {
      try { window.LaconioInbox.closePopover(); } catch (_) {}
    }
    ui.panelOpen = false;
    ui.tourActive = true;
    const initial =
      typeof startIndex === 'number'
        ? startIndex
        : startIndex === 'resume' && store.lastTourStep > 0 && !store.tourCompleted
          ? store.lastTourStep
          : 0;
    goToTourStep(initial);
  }

  function stopTour() {
    if (!ui.tourActive) return;
    ui.tourActive = false;
    ui.navToken++;
    renderOverlay();
    refreshHomeMountInPlace();
    syncRailButton();
  }

  // =========================================================================
  // Panel Controls
  // =========================================================================

  function openPanel(tab) {
    if (window.LaconioInbox && typeof window.LaconioInbox.closePopover === 'function') {
      try { window.LaconioInbox.closePopover(); } catch (_) {}
    }
    if (ui.tourActive) stopTour();
    if (tab && ['overview', 'modules', 'tips', 'hotkeys'].includes(tab)) {
      ui.activeTab = tab;
    }
    autoTrackProgress();
    ui.panelOpen = true;
    renderOverlay();
  }

  function closePanel() {
    if (!ui.panelOpen) return;
    ui.panelOpen = false;
    renderOverlay();
  }

  function togglePanel(tab) {
    if (ui.panelOpen && (!tab || ui.activeTab === tab)) {
      closePanel();
    } else {
      openPanel(tab || ui.activeTab);
    }
  }

  function navigateToModule(btn) {
    const app = getApp();
    const special = btn.getAttribute('data-lcg-special');
    const action = btn.getAttribute('data-lcg-action');
    const branchType = btn.getAttribute('data-lcg-branch-type');

    if (special && app && typeof app.openSpecialView === 'function') {
      app.openSpecialView(special);
    } else if (action === 'spaces') {
      const railSpaces = document.querySelector('[data-rail-action="spaces"]');
      if (railSpaces) railSpaces.click();
    } else if (branchType) {
      const ctx = getCtx();
      const srv = ctx && ctx.currentServer;
      let targetBranchId = null;
      if (srv) {
        outer: for (const sp of srv.spaces || []) {
          for (const br of sp.lists || sp.branches || []) {
            if (br.type === branchType) { targetBranchId = br.id; break outer; }
          }
          for (const f of sp.folders || []) {
            for (const br of f.lists || f.branches || []) {
              if (br.type === branchType) { targetBranchId = br.id; break outer; }
            }
          }
        }
      }
      if (targetBranchId) {
        const el = document.querySelector(`[data-branch-id="${targetBranchId}"]`);
        if (el) el.click();
      }
    }

    autoTrackProgress();
    ui.activeTab = 'overview';
    ui.searchQuery = '';
    refreshHomeMountInPlace();
    renderOverlay();
  }

  // =========================================================================
  // Global Event Listeners
  // =========================================================================

  function scheduleReposition() {
    if (!ui.tourActive) return;
    if (ui.repositionTimer) window.clearTimeout(ui.repositionTimer);
    ui.repositionTimer = window.setTimeout(() => positionTourElements(), 40);
  }

  function bindListeners() {
    if (ui.listenersBound) return;
    ui.listenersBound = true;

    document.addEventListener('click', (e) => {
      const target = e.target;
      if (!target || !target.closest) return;

      // Tour buttons
      if (target.closest('[data-lcg-tour-next]')) {
        e.preventDefault();
        e.stopPropagation();
        const steps = getTourSteps();
        if (ui.tourStep >= steps.length - 1) completeTour();
        else goToTourStep(ui.tourStep + 1);
        return;
      }
      if (target.closest('[data-lcg-tour-prev]')) {
        e.preventDefault();
        e.stopPropagation();
        goToTourStep(ui.tourStep - 1);
        return;
      }
      const jumpBtn = target.closest('[data-lcg-tour-jump]');
      if (jumpBtn) {
        e.preventDefault();
        e.stopPropagation();
        goToTourStep(Number(jumpBtn.getAttribute('data-lcg-tour-jump')) || 0);
        return;
      }
      if (target.closest('[data-lcg-tour-skip]')) {
        e.preventDefault();
        e.stopPropagation();
        stopTour();
        return;
      }

      // Panel tabs
      const tabBtn = target.closest('[data-lcg-tab]');
      if (tabBtn) {
        e.preventDefault();
        e.stopPropagation();
        ui.activeTab = tabBtn.getAttribute('data-lcg-tab') || 'overview';
        renderOverlay();
        return;
      }

      // Clear search
      if (target.closest('[data-lcg-clear-search]')) {
        e.preventDefault();
        ui.searchQuery = '';
        renderOverlay();
        const inp = document.getElementById('lcg-search-input');
        if (inp) inp.focus();
        return;
      }

      // Checklist toggle
      const checkBtn = target.closest('[data-lcg-check]');
      if (checkBtn) {
        e.preventDefault();
        e.stopPropagation();
        const id = checkBtn.getAttribute('data-lcg-check');
        if (id) {
          const store = ensureStoreLoaded();
          store.checklist[id] = !store.checklist[id];
          if (id === 'tour_done' && store.checklist[id]) {
            store.tourCompleted = true;
          }
          if (store.tourCompleted || getChecklistStats().done === CHECKLIST_IDS.length) {
            store.homeBannerDismissed = true;
          }
          saveStore();
          refreshHomeMountInPlace();
          renderOverlay();
        }
        return;
      }

      // Module open
      const modBtn = target.closest('[data-lcg-open-module]');
      if (modBtn) {
        e.preventDefault();
        e.stopPropagation();
        navigateToModule(modBtn);
        return;
      }

      // Reset progress
      if (target.closest('[data-lcg-reset-progress]')) {
        e.preventDefault();
        e.stopPropagation();
        ui.store = defaultStore({
          isNewAccountOnboarding: false,
          homeBannerDismissed: true
        });
        saveStore();
        refreshHomeMountInPlace();
        renderOverlay();
        const app = getApp();
        if (app && typeof app.showToast === 'function') {
          app.showToast(L('Прогресс обучения сброшен.', 'Прогрес навчання скинуто.', 'Onboarding progress reset.'), 'info');
        }
        return;
      }

      // Close panel button / backdrop
      if (target.closest('[data-lcg-close-panel]')) {
        e.preventDefault();
        e.stopPropagation();
        closePanel();
        return;
      }

      // Outside click closes panel
      if (ui.panelOpen) {
        const insidePanel = target.closest(`#${PANEL_ID}`);
        const insideRailBtn = target.closest(`#${RAIL_BTN_ID}`);
        const insideAction = target.closest('[data-guide-action]');
        const insideToggle = target.closest('[data-rail-action="toggle-guide"]');
        if (!insidePanel && !insideRailBtn && !insideAction && !insideToggle) {
          closePanel();
        }
      }
    });

    document.addEventListener('input', (e) => {
      if (e.target && e.target.id === 'lcg-search-input') {
        ui.searchQuery = e.target.value || '';
        renderOverlay();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (!ui.tourActive) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        stopTour();
      } else if (e.key === 'ArrowRight' || (e.key === 'Enter' && !['BUTTON', 'A'].includes(e.target.tagName))) {
        e.preventDefault();
        const steps = getTourSteps();
        if (ui.tourStep >= steps.length - 1) completeTour();
        else goToTourStep(ui.tourStep + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToTourStep(ui.tourStep - 1);
      }
    });

    window.addEventListener('resize', scheduleReposition);
    window.addEventListener('scroll', scheduleReposition, true);
    window.addEventListener('laconio:ai-split-change', () => {
      autoTrackProgress();
      refreshHomeMountInPlace();
      syncRailButton();
      if (ui.panelOpen) renderOverlay();
    });
  }

  // =========================================================================
  // Public Lifecycle & Contract
  // =========================================================================

  function refresh() {
    ensureStoreLoaded();
    const changed = autoTrackProgress();
    syncRailButton();
    if (changed) refreshHomeMountInPlace();
    if (ui.panelOpen) renderOverlay();
    if (ui.tourActive) scheduleReposition();
  }

  function handleAction(action) {
    const act = String(action || '').trim();
    if (!act) return false;
    if (act === 'start-tour') {
      startTour(0);
      return true;
    }
    if (act === 'resume-tour') {
      startTour('resume');
      return true;
    }
    if (act === 'toggle-home-banner') {
      const store = ensureStoreLoaded();
      store.homeBannerCollapsed = !store.homeBannerCollapsed;
      saveStore();
      refreshHomeMountInPlace();
      return true;
    }
    if (act === 'dismiss-home-banner') {
      dismissHomeBanner();
      return true;
    }
    if (act === 'open-panel' || act.startsWith('open-panel:')) {
      const tab = act.includes(':') ? act.split(':')[1] : 'overview';
      openPanel(tab);
      return true;
    }
    return false;
  }

  function init() {
    if (ui.initialized) {
      refresh();
      return;
    }
    ui.initialized = true;
    getRoot();
    bindListeners();
    ensureStoreLoaded();
    autoTrackProgress();
    syncRailButton();
    refreshHomeMountInPlace();
  }

  function getState() {
    const store = ensureStoreLoaded();
    return {
      panelOpen: ui.panelOpen,
      activeTab: ui.activeTab,
      tourActive: ui.tourActive,
      tourStep: ui.tourStep,
      tourCompleted: store.tourCompleted,
      checklist: Object.assign({}, store.checklist),
      stats: getChecklistStats()
    };
  }

  window.LaconioGuide = {
    init,
    refresh,
    handleAction,
    togglePanel,
    openPanel,
    closePanel,
    isPanelOpen: () => ui.panelOpen,
    startTour,
    stopTour,
    isTourActive: () => ui.tourActive,
    getState,
    renderHomeWidget,
    renderHomeBannerHtml,
    renderHomeCardsSectionHtml,
    syncRailButton,
    markNewAccount,
    dismissHomeBanner,
    shouldShowHomeBanner
  };
})();
