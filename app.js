/* ==========================================================================
   Hub Laconio — Discord RBAC + Server Analytics + Obsidian Graph
                 + Space Icon Customizer + Minimal Antigravity Model Menu
   Loads window.ORGANIZER_DATA (from ./data.js) — works on file:// & HTTP
   ========================================================================== */

(function () {
  'use strict';

  const RAW = window.ORGANIZER_DATA;
  if (!RAW) {
    document.body.innerHTML =
      '<div style="padding:32px;color:#ef4444;font-family:var(--font-sans, \'Inter\', sans-serif)">Ошибка загрузки data.js: window.ORGANIZER_DATA не найден.</div>';
    return;
  }

  const initialServers = JSON.parse(JSON.stringify(RAW.servers || []));

  function initServerRuntime(srv) {
    srv._agentMessages = [
      {
        id: `ag-welcome-${srv.id}`,
        role: 'assistant',
        modelId: 'gemini-4-neon',
        modelName: 'Gemini 4 Neon',
        time: 'Сейчас',
        text: `Подключён к серверу **${srv.shortName}** (\`${srv.serverStatus.host}\`) и живой Базе знаний. Выберите модель выше, запустите сценарий или откройте встроенный **Antigravity Full Agent** — правки сервера и Базы знаний появятся сразу, а закрытие задач разработчиков всегда ждёт вашего одобрения.`,
        steps: null,
        actions: []
      }
    ];
    srv._executedScenarios = new Set();
    srv._obsPositions = {};
    srv._activityLog = [
      {
        id: `act-${srv.id}-1`,
        time: 'Только что',
        model: 'Gemini 4 Neon',
        text: `Подключён репозиторий ${srv.serverStatus.repo} (${srv.serverStatus.host}).`
      },
      {
        id: `act-${srv.id}-2`,
        time: 'Сегодня',
        model: null,
        text: `MCP-мост активен для «${srv.shortName}» (${srv.serverStatus.playersOnline} онлайн · ${srv.serverStatus.tps} TPS).`
      }
    ];
    return srv;
  }

  initialServers.forEach(initServerRuntime);

  const flatModelsInit = JSON.parse(
    JSON.stringify(
      RAW.aiModelsFlat && RAW.aiModelsFlat.length
        ? RAW.aiModelsFlat
        : (RAW.aiModelGroups || []).reduce((acc, g) => acc.concat(g.models || []), [])
    )
  );

  const THEME_STORAGE_KEY = 'crm_laconio_theme_v1';
  const DENSITY_STORAGE_KEY = 'crm_laconio_density_v1';
  const HOME_GRID_COLS_STORAGE_PREFIX = 'crm_laconio_home_grid_cols_v1_';
  const HOME_GRID_COL_OPTIONS = [2, 3, 4, 5, 6];
  const RAIL_EXPANDED_STORAGE_KEY = 'crm_laconio_rail_expanded_v1';
  const RAIL_WIDTH_STORAGE_KEY = 'crm_laconio_rail_width_v1';
  const RAIL_EXPAND_THRESHOLD = 120;
  const RAIL_MIN_EXPANDED_W = 184;
  const RAIL_MAX_EXPANDED_W = 340;
  const SPACES_PANEL_STORAGE_KEY = 'crm_laconio_spaces_panel_open_v1';
  const CHAT_HUB_MODE_STORAGE_KEY = 'crm_laconio_chat_hub_mode_v1';
  const THEME_OPTIONS = [
    { id: 'light', label: 'Светлая', iconName: 'sun', tone: 'amber' },
    { id: 'dark', label: 'Тёмная', iconName: 'moon', tone: 'indigo' }
  ];

  const THEME_MORPH_SVG_HTML = `
    <svg class="cu-theme-morph-svg" width="16" height="16" viewBox="0 0 24 24" data-mode="light" aria-hidden="true">
      <defs>
        <mask id="cu-theme-moon-mask">
          <rect x="0" y="0" width="24" height="24" fill="#ffffff" />
          <circle class="tm-mask-cut" cx="12" cy="12" r="5.5" fill="#000000" />
        </mask>
      </defs>
      <g class="tm-celestial">
        <g class="tm-rays" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <line x1="12" y1="2.2" x2="12" y2="4.3" />
          <line x1="12" y1="19.7" x2="12" y2="21.8" />
          <line x1="2.2" y1="12" x2="4.3" y2="12" />
          <line x1="19.7" y1="12" x2="21.8" y2="12" />
          <line x1="5.07" y1="5.07" x2="6.56" y2="6.56" />
          <line x1="17.44" y1="17.44" x2="18.93" y2="18.93" />
          <line x1="5.07" y1="18.93" x2="6.56" y2="17.44" />
          <line x1="17.44" y1="6.56" x2="18.93" y2="5.07" />
        </g>
        <circle class="tm-disc" cx="12" cy="12" r="6.1" fill="currentColor" mask="url(#cu-theme-moon-mask)" />
        <path class="tm-star tm-star-1" d="M18.6 3.5l.55 1.35 1.35.55-1.35.55-.55 1.35-.55-1.35-1.35-.55 1.35-.55z" fill="currentColor" />
        <circle class="tm-star tm-star-2" cx="19.6" cy="10.2" r="0.95" fill="currentColor" />
      </g>
    </svg>
  `;

  function loadRailExpandedPreference() {
    try {
      return window.localStorage.getItem(RAIL_EXPANDED_STORAGE_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  function saveRailExpandedPreference(expanded) {
    try {
      window.localStorage.setItem(RAIL_EXPANDED_STORAGE_KEY, expanded ? '1' : '0');
    } catch (_) {}
  }

  function loadRailWidthPreference() {
    try {
      const raw = Number(window.localStorage.getItem(RAIL_WIDTH_STORAGE_KEY));
      if (Number.isFinite(raw) && raw >= RAIL_MIN_EXPANDED_W && raw <= RAIL_MAX_EXPANDED_W) {
        return Math.round(raw);
      }
    } catch (_) {}
    return null;
  }

  function saveRailWidthPreference(px) {
    const num = Math.round(Number(px));
    if (!Number.isFinite(num)) return;
    const clamped = Math.max(RAIL_MIN_EXPANDED_W, Math.min(RAIL_MAX_EXPANDED_W, num));
    try {
      window.localStorage.setItem(RAIL_WIDTH_STORAGE_KEY, String(clamped));
    } catch (_) {}
  }

  function applySavedRailWidth() {
    const saved = loadRailWidthPreference();
    if (saved) {
      document.documentElement.style.setProperty('--rail-expanded-w', `${saved}px`);
    }
  }

  function loadSpacesPanelPreference() {
    try {
      return window.localStorage.getItem(SPACES_PANEL_STORAGE_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  function saveSpacesPanelPreference(open) {
    try {
      window.localStorage.setItem(SPACES_PANEL_STORAGE_KEY, open ? '1' : '0');
    } catch (_) {}
  }

  function loadChatHubModePreference() {
    try {
      const saved = window.localStorage.getItem(CHAT_HUB_MODE_STORAGE_KEY);
      if (saved === 'dms' || saved === 'servers') return saved;
    } catch (_) {}
    return 'servers';
  }

  function saveChatHubModePreference(mode) {
    try {
      window.localStorage.setItem(CHAT_HUB_MODE_STORAGE_KEY, mode === 'dms' ? 'dms' : 'servers');
    } catch (_) {}
  }

  function normalizeDisplayDensity(mode) {
    return mode === 'compact' ? 'compact' : 'comfort';
  }

  function loadDisplayDensityPreference() {
    try {
      const saved = window.localStorage.getItem(DENSITY_STORAGE_KEY);
      if (saved === 'compact' || saved === 'comfort') return saved;
      if (saved === 'cozy') return 'comfort';
    } catch (_) {}
    if (typeof state !== 'undefined' && state.userProfile && state.userProfile.chatSettings) {
      return normalizeDisplayDensity(state.userProfile.chatSettings.displayDensity);
    }
    return 'comfort';
  }

  function saveDisplayDensityPreference(mode) {
    const norm = normalizeDisplayDensity(mode);
    try {
      window.localStorage.setItem(DENSITY_STORAGE_KEY, norm);
    } catch (_) {}
    return norm;
  }

  function applyDisplayDensity(mode, opts) {
    const norm = saveDisplayDensityPreference(mode);
    const chatDensityVal = norm === 'compact' ? 'compact' : 'cozy';
    if (typeof state !== 'undefined' && state.userProfile) {
      if (!state.userProfile.chatSettings) state.userProfile.chatSettings = {};
      state.userProfile.chatSettings.displayDensity = chatDensityVal;
      if (state.modal && state.modal.draftChat) {
        state.modal.draftChat.displayDensity = chatDensityVal;
      }
    }
    const rootEl = document.documentElement;
    if (rootEl) {
      rootEl.setAttribute('data-density', norm);
    }
    if (!opts || !opts.skipFontSync) {
      const targetFontPx = norm === 'compact' ? 13 : 14;
      const uid = typeof getCurrentSimUser === 'function' ? getCurrentSimUser().id : 'u-alexey';
      const cur = getActiveUserPrefs();
      const saved = saveUserRegionalPrefs(uid, Object.assign({}, cur, { fontSizePx: targetFontPx }));
      if (typeof state !== 'undefined' && state.modal && state.modal.type === 'profile') {
        state.modal.draftAppearance = Object.assign({}, saved);
      }
      if (rootEl) {
        rootEl.style.setProperty('--user-font-size', `${saved.fontSizePx}px`);
      }
    }
    return norm;
  }

  function normalizeHomeGridCols(val) {
    const n = parseInt(val, 10);
    return HOME_GRID_COL_OPTIONS.includes(n) ? n : 4;
  }

  function getHomeGridColsStorageKey(accIdOverride) {
    try {
      const keys = typeof getActiveStorageKeys === 'function' ? getActiveStorageKeys(accIdOverride) : null;
      const accKey = (keys && keys.accountId) || 'default';
      return `${HOME_GRID_COLS_STORAGE_PREFIX}${accKey}`;
    } catch (_) {
      return `${HOME_GRID_COLS_STORAGE_PREFIX}default`;
    }
  }

  function loadHomeGridColsPreference() {
    if (
      typeof state !== 'undefined' &&
      state.userProfile &&
      state.userProfile.prefs &&
      state.userProfile.prefs.homeGridCols != null
    ) {
      return normalizeHomeGridCols(state.userProfile.prefs.homeGridCols);
    }
    try {
      const saved = window.localStorage.getItem(getHomeGridColsStorageKey());
      if (saved != null) return normalizeHomeGridCols(saved);
    } catch (_) {}
    return 4;
  }

  function applyHomeGridCols(cols, opts) {
    const norm = normalizeHomeGridCols(cols);
    if (typeof state !== 'undefined' && state.userProfile) {
      if (!state.userProfile.prefs) state.userProfile.prefs = {};
      state.userProfile.prefs.homeGridCols = norm;
    }
    try {
      window.localStorage.setItem(getHomeGridColsStorageKey(), String(norm));
    } catch (_) {}
    const wrap = document.querySelector('.cu-home-wrap');
    if (wrap) {
      wrap.setAttribute('data-home-cols', String(norm));
    }
    document.querySelectorAll('[data-home-grid-cols]').forEach((btn) => {
      const active = parseInt(btn.getAttribute('data-home-grid-cols'), 10) === norm;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    if ((!opts || !opts.skipPersist) && typeof persistProfileState === 'function') {
      persistProfileState({ markCustomized: true });
    }
    return norm;
  }

  function isGraphStudioMounted() {
    return Boolean(
      window.LaconioGraphStudio &&
      typeof window.LaconioGraphStudio.isMounted === 'function' &&
      window.LaconioGraphStudio.isMounted()
    );
  }

  function toggleDesktopSidebar() {
    hideRailTooltip();
    if (window.innerWidth >= 1024) {
      state.railExpanded = !state.railExpanded;
      saveRailExpandedPreference(state.railExpanded);
      syncResponsiveShell();
      syncRailExpandedDom();
      renderDesktopMenubar();
      return;
    }
    state.mobileNavOpen = !state.mobileNavOpen;
    if (state.mobileNavOpen) {
      state.mobileSearchOpen = false;
      if (window.innerWidth < 1120) state.rightPanelOpen = false;
    }
    syncResponsiveShell();
    renderGlobalNavRail();
    renderDesktopMenubar();
  }

  function isInstalledAppRuntime() {
    try {
      if (window.matchMedia && (
        window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: window-controls-overlay)').matches ||
        window.matchMedia('(display-mode: minimal-ui)').matches
      )) {
        return true;
      }
      if (window.navigator && window.navigator.standalone === true) return true;
      if (typeof navigator !== 'undefined' && /Electron|LaconioDesktop/i.test(navigator.userAgent || '')) return true;
      if (window.__TAURI__ || window.electronAPI) return true;
    } catch (_) {}
    return false;
  }

  function getSystemDefaultTheme() {
    try {
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch (_) {
      return 'light';
    }
  }

  function hasExplicitThemePreference() {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'light' || saved === 'dark';
    } catch (_) {
      return false;
    }
  }

  function loadThemePreference() {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
      if (saved) window.localStorage.removeItem(THEME_STORAGE_KEY);
    } catch (_) {}
    return getSystemDefaultTheme();
  }

  function saveThemePreference(mode) {
    if (mode !== 'light' && mode !== 'dark') return;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch (_) {}
  }

  function clearThemePreference() {
    try {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
    } catch (_) {}
  }

  function getEffectiveTheme(mode) {
    const pref = mode || (typeof state !== 'undefined' && state.theme);
    if (pref === 'light' || pref === 'dark') return pref;
    return getSystemDefaultTheme();
  }

  function getThemeMeta(mode) {
    const eff = getEffectiveTheme(mode);
    return THEME_OPTIONS.find((t) => t.id === eff) || THEME_OPTIONS[0];
  }

  // =========================================================================
  // Individual Per-User Regional, Language, Font Size & UI Scale Preferences
  // =========================================================================

  const LOCALE_API = window.CRM_LOCALE || null;
  const USER_PREFS_STORAGE_PREFIX = 'crm_laconio_user_prefs_';
  const USER_PREFS_STORAGE_SUFFIX = '_v1';
  const userPrefsCache = {};

  function getDefaultRegionalPrefs() {
    if (LOCALE_API && typeof LOCALE_API.detectSystemRegionalDefaults === 'function') {
      return LOCALE_API.detectSystemRegionalDefaults();
    }
    return {
      languageChoice: 'system',
      timezone: 'Europe/Kyiv',
      timeFormat: '24h',
      dateFormat: 'dd.mm.yyyy',
      weekStart: 'monday',
      notifyTimezoneChange: true,
      fontSizePx: 14,
      uiScale: 1.0
    };
  }

  function sanitizeUserPrefs(raw) {
    const def = getDefaultRegionalPrefs();
    const p = raw && typeof raw === 'object' ? raw : {};
    const validLangs = ['system', 'ru', 'uk', 'en'];
    const validDates = ['dd/mm/yyyy', 'dd.mm.yyyy', 'mm/dd/yyyy', 'yyyy-mm-dd'];
    const tzNorm =
      LOCALE_API && typeof LOCALE_API.normalizeTimeZoneId === 'function'
        ? LOCALE_API.normalizeTimeZoneId(p.timezone || def.timezone)
        : p.timezone || def.timezone || 'Europe/Kyiv';
    const fontPxNum = Number(p.fontSizePx);
    const scaleNum = Number(p.uiScale);
    return {
      languageChoice: validLangs.includes(p.languageChoice) ? p.languageChoice : def.languageChoice,
      timezone: tzNorm,
      timeFormat: p.timeFormat === '12h' || p.timeFormat === '24h' ? p.timeFormat : def.timeFormat,
      dateFormat: validDates.includes(p.dateFormat) ? p.dateFormat : def.dateFormat,
      weekStart: p.weekStart === 'sunday' || p.weekStart === 'monday' ? p.weekStart : def.weekStart,
      notifyTimezoneChange: typeof p.notifyTimezoneChange === 'boolean' ? p.notifyTimezoneChange : true,
      fontSizePx: Number.isFinite(fontPxNum) ? Math.min(18, Math.max(12, Math.round(fontPxNum * 2) / 2)) : 14,
      uiScale: Number.isFinite(scaleNum) ? Math.min(1.2, Math.max(0.85, Math.round(scaleNum * 100) / 100)) : 1.0
    };
  }

  function getUserPrefsStorageKey(userId) {
    const uid = userId || 'u-alexey';
    if (uid === 'u-alexey') {
      return getActiveStorageKeys().prefsLocalKey;
    }
    return `${USER_PREFS_STORAGE_PREFIX}${uid}${USER_PREFS_STORAGE_SUFFIX}`;
  }

  function saveUserRegionalPrefs(userId, prefs) {
    const uid = userId || 'u-alexey';
    const key = getUserPrefsStorageKey(uid);
    const clean = sanitizeUserPrefs(prefs);
    userPrefsCache[key] = clean;
    try {
      window.localStorage.setItem(key, JSON.stringify(clean));
    } catch (_) {}
    return clean;
  }

  function loadUserRegionalPrefs(userId) {
    const uid = userId || 'u-alexey';
    const key = getUserPrefsStorageKey(uid);
    if (userPrefsCache[key]) return userPrefsCache[key];
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        const clean = sanitizeUserPrefs(parsed);
        userPrefsCache[key] = clean;
        return clean;
      }
    } catch (_) {}
    // First visit / new user -> capture system defaults automatically and persist per user
    const detected = sanitizeUserPrefs(getDefaultRegionalPrefs());
    return saveUserRegionalPrefs(uid, detected);
  }

  function getActiveUserPrefs() {
    const uid = typeof getCurrentSimUser === 'function' ? getCurrentSimUser().id : 'u-alexey';
    return loadUserRegionalPrefs(uid);
  }

  function getActiveLang() {
    const prefs = getActiveUserPrefs();
    if (LOCALE_API && typeof LOCALE_API.resolveLanguage === 'function') {
      return LOCALE_API.resolveLanguage(prefs.languageChoice);
    }
    return 'ru';
  }

  function t(key, params) {
    if (LOCALE_API && typeof LOCALE_API.t === 'function') {
      return LOCALE_API.t(key, getActiveLang(), params);
    }
    return key;
  }

  function tr(text) {
    if (LOCALE_API && typeof LOCALE_API.translateUiPhrase === 'function') {
      return LOCALE_API.translateUiPhrase(text, getActiveLang());
    }
    return String(text || '');
  }

  function applyUserAppearanceAndLocale(prefsOverride) {
    const prefs = prefsOverride || getActiveUserPrefs();
    const lang = LOCALE_API && typeof LOCALE_API.resolveLanguage === 'function'
      ? LOCALE_API.resolveLanguage(prefs.languageChoice)
      : 'ru';
    const rootEl = document.documentElement;
    if (rootEl) {
      const densityMode = loadDisplayDensityPreference();
      rootEl.setAttribute('lang', lang);
      rootEl.setAttribute('data-density', densityMode);
      rootEl.style.setProperty('--user-font-size', `${prefs.fontSizePx}px`);
      rootEl.style.setProperty('--ui-scale', String(prefs.uiScale));
    }
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.getAttribute('data-i18n');
      if (k) el.textContent = t(k);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const k = el.getAttribute('data-i18n-placeholder');
      if (k) el.setAttribute('placeholder', t(k));
    });
    document.querySelectorAll('[data-i18n-tooltip]').forEach((el) => {
      const k = el.getAttribute('data-i18n-tooltip');
      if (!k) return;
      const val = t(k);
      el.setAttribute('data-tooltip', val);
      el.setAttribute('aria-label', val);
    });
  }

  function formatDisplayTime(rawTime, isoTimestamp) {
    const prefs = getActiveUserPrefs();
    if (isoTimestamp && LOCALE_API && typeof LOCALE_API.formatTimeOnly === 'function') {
      return LOCALE_API.formatTimeOnly(isoTimestamp, prefs);
    }
    const s = String(rawTime || '').trim();
    if (/^\d{1,2}:\d{2}$/.test(s) && LOCALE_API && typeof LOCALE_API.formatTimeOnly === 'function') {
      return LOCALE_API.formatTimeOnly(s, prefs);
    }
    if (s === 'Только что' || s === 'Сейчас') {
      const lang = getActiveLang();
      if (lang === 'en') return s === 'Сейчас' ? 'Now' : 'Just now';
      if (lang === 'uk') return s === 'Сейчас' ? 'Зараз' : 'Щойно';
    }
    return s;
  }

  function formatAuditDateTime(entry) {
    const prefs = getActiveUserPrefs();
    if (!entry) return '';
    if (entry.isoTimestamp && LOCALE_API && typeof LOCALE_API.formatDateTime === 'function') {
      return LOCALE_API.formatDateTime(entry.isoTimestamp, prefs);
    }
    if (LOCALE_API && typeof LOCALE_API.formatDateOnly === 'function' && typeof LOCALE_API.formatTimeOnly === 'function') {
      const dStr = entry.date ? LOCALE_API.formatDateOnly(entry.date, prefs) : '';
      const tStr = entry.time ? LOCALE_API.formatTimeOnly(entry.time, prefs) : '';
      return `${dStr} ${tStr}`.trim();
    }
    return `${entry.date || ''} ${entry.time || ''}`.trim();
  }

  const DEFAULT_LACONIO_LOGO_SVG = `<svg width="16" height="16" viewBox="0 0 1022 1021" fill="none" aria-hidden="true"><path fill="#ff9900" d="M441.7,0H28.15C12.6,0,0,12.6,0,28.15v334.04c0,15.55,12.6,28.15,28.15,28.15h281.78c15.55,0,28.15-12.6,28.15-28.15v-54.36c0-15.55-12.6-28.15-28.15-28.15h-171.68c-15.55,0-28.15-12.6-28.15-28.15v-113.85c0-15.55,12.6-28.15,28.15-28.15h193.92c15.55,0,28.15,12.6,28.15,28.15v290.67c0,15.55-12.6,28.15-28.15,28.15H79.3c-15.55,0-28.15,12.6-28.15,28.15v50.46c0,15.55,12.6,28.15,28.15,28.15h252.86c15.55,0,28.15,12.6,28.15,28.15v290.67c0,15.55-12.6,28.15-28.15,28.15h-193.92c-15.55,0-28.15-12.6-28.15-28.15v-113.85c0-15.55,12.6-28.15,28.15-28.15h171.68c15.55,0,28.15-12.6,28.15-28.15v-54.36c0-15.55-12.6-28.15-28.15-28.15H28.15c-15.55,0-28.15,12.6-28.15,28.15v334.6c0,15.55,12.6,28.15,28.15,28.15h413.56c15.55,0,28.15-12.6,28.15-28.15V28.15c0-15.55-12.6-28.15-28.15-28.15Z"/><path fill="#ff9900" d="M883.76,279.69h-171.68c-15.55,0-28.15,12.6-28.15,28.15v54.36c0,15.55,12.6,28.15,28.15,28.15h281.78c15.55,0,28.15-12.6,28.15-28.15V28.15c0-15.55-12.6-28.15-28.15-28.15h-413.56c-15.55,0-28.15,12.6-28.15,28.15v964.04c0,15.55,12.6,28.15,28.15,28.15h413.56c15.55,0,28.15-12.6,28.15-28.15v-334.6c0-15.55-12.6-28.15-28.15-28.15h-281.78c-15.55,0-28.15,12.6-28.15,28.15v54.36c0,15.55,12.6,28.15,28.15,28.15h171.68c15.55,0,28.15,12.6,28.15,28.15v113.85c0,15.55-12.6,28.15-28.15,28.15h-193.92c-15.55,0-28.15-12.6-28.15-28.15v-290.67c0-15.55,12.6-28.15,28.15-28.15h252.86c15.55,0,28.15-12.6,28.15-28.15v-50.46c0-15.55-12.6-28.15-28.15-28.15h-252.86c-15.55,0-28.15-12.6-28.15-28.15V137.69c0-15.55,12.6-28.15,28.15-28.15h193.92c15.55,0,28.15,12.6,28.15,28.15v113.85c0,15.55,12.6,28.15,28.15,28.15Z"/></svg>`;

  const CUSTOM_LOGO_STORAGE_KEY = 'crm_laconio_custom_logo_v1';
  const USER_AVATAR_STORAGE_KEY = 'crm_laconio_user_avatar_v1';
  const PROFILE_STATE_STORAGE_KEY = 'crm_laconio_profile_state_v1';
  let activeLoadedAccountId = null;

  function getActiveStorageKeys(accIdOverride) {
    const auth = typeof window !== 'undefined' ? window.LaconioAuth : null;
    const accId =
      accIdOverride ||
      activeLoadedAccountId ||
      (auth && typeof auth.getCurrentAccountId === 'function' ? auth.getCurrentAccountId() : null);
    if (accId && auth && typeof auth.getAccountStorageKeys === 'function') {
      const k = auth.getAccountStorageKeys(accId);
      if (k && typeof k === 'object') {
        return {
          accountId: accId,
          profileLocalKey: k.profileLocalKey || `crm_laconio_acc_${accId}_profile_v1`,
          logoLocalKey: k.logoLocalKey || `crm_laconio_acc_${accId}_logo_v1`,
          avatarLocalKey: `crm_laconio_acc_${accId}_avatar_v1`,
          prefsLocalKey: k.prefsLocalKey || `${USER_PREFS_STORAGE_PREFIX}${accId}${USER_PREFS_STORAGE_SUFFIX}`,
          idbProfileKey: k.idbProfileKey || `acc:${accId}:profileStateV1`,
          idbAvatarKey: k.idbAvatarKey || `acc:${accId}:userProfileAvatar`,
          idbLogoKey: k.idbLogoKey || `acc:${accId}:customLogoV2`,
          idbWorkspaceKey: k.idbWorkspaceKey || `acc:${accId}:workspaceServersV1`
        };
      }
    }
    return {
      accountId: null,
      profileLocalKey: PROFILE_STATE_STORAGE_KEY,
      logoLocalKey: CUSTOM_LOGO_STORAGE_KEY,
      avatarLocalKey: USER_AVATAR_STORAGE_KEY,
      prefsLocalKey: `${USER_PREFS_STORAGE_PREFIX}u-alexey${USER_PREFS_STORAGE_SUFFIX}`,
      idbProfileKey: 'profileStateV1',
      idbAvatarKey: 'userProfileAvatar',
      idbLogoKey: 'customLogoV2',
      idbWorkspaceKey: 'workspaceServersV1'
    };
  }

  const IMAGE_EXT_MIME_MAP = {
    svg: 'image/svg+xml',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
    ico: 'image/x-icon',
    bmp: 'image/bmp',
    avif: 'image/avif'
  };

  function isValidImageDataUrl(val) {
    return typeof val === 'string' && val.startsWith('data:image/');
  }

  function isValidAvatarImageUrl(val) {
    return typeof val === 'string' && (val.startsWith('data:image/') || /^https?:\/\//i.test(val));
  }

  function readCustomLogoEnvelopeFromLocalStorage(accIdOverride) {
    try {
      const keys = getActiveStorageKeys(accIdOverride);
      const raw = window.localStorage.getItem(keys.logoLocalKey);
      if (!raw) return { dataUrl: null, updatedAt: 0, explicit: false, inIdbOnly: false, compactInLocal: false };
      if (raw.startsWith('data:image/')) {
        return { dataUrl: raw, updatedAt: 1, explicit: true, inIdbOnly: false, compactInLocal: false };
      }
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          dataUrl: isValidImageDataUrl(parsed.dataUrl) ? parsed.dataUrl : null,
          updatedAt: Number(parsed.updatedAt) || 0,
          explicit: true,
          inIdbOnly: Boolean(parsed.inIdbOnly),
          compactInLocal: Boolean(parsed.compactInLocal)
        };
      }
    } catch (_) {}
    return { dataUrl: null, updatedAt: 0, explicit: false, inIdbOnly: false, compactInLocal: false };
  }

  function openLogoAssetDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') { reject(new Error('IndexedDB unavailable')); return; }
      const req = indexedDB.open('crm_laconio_assets', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveAssetToIndexedDb(key, val) {
    try {
      const db = await openLogoAssetDb();
      return await new Promise((resolve) => {
        const tx = db.transaction('kv', 'readwrite');
        const store = tx.objectStore('kv');
        if (val !== null && val !== undefined) store.put(val, key);
        else store.delete(key);
        tx.oncomplete = () => { db.close(); resolve(true); };
        tx.onerror = () => { db.close(); resolve(false); };
        tx.onabort = () => { db.close(); resolve(false); };
      });
    } catch (_) {
      return false;
    }
  }

  async function loadAssetFromIndexedDb(key) {
    try {
      const db = await openLogoAssetDb();
      return await new Promise((resolve) => {
        const tx = db.transaction('kv', 'readonly');
        const req = tx.objectStore('kv').get(key);
        req.onsuccess = () => {
          const val = req.result;
          db.close();
          resolve(val !== undefined ? val : null);
        };
        req.onerror = () => { db.close(); resolve(null); };
      });
    } catch (_) {
      return null;
    }
  }

  function buildCompactLogoThumbnail(dataUrl, maxSideOverride, quality) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const maxSide = maxSideOverride || 256;
          const natW = img.naturalWidth || img.width || maxSide;
          const natH = img.naturalHeight || img.height || maxSide;
          const scale = Math.min(1, maxSide / Math.max(natW, natH, 1));
          const w = Math.max(1, Math.round(natW * scale));
          const h = Math.max(1, Math.round(natH * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          let out = canvas.toDataURL('image/png');
          if (out.length > 480000) {
            const webp = canvas.toDataURL('image/webp', quality || 0.88);
            if (webp && webp.startsWith('data:image/webp') && webp.length < out.length) out = webp;
            else out = canvas.toDataURL('image/jpeg', quality || 0.86);
          }
          resolve(out);
        } catch (_) {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    });
  }

  function normalizeUploadedImageFile(file, opts) {
    const cfg = Object.assign({ maxSide: 512, compress: false, maxChars: 350000 }, opts || {});
    return new Promise((resolve) => {
      if (!file) { resolve({ ok: false, reason: 'Файл не выбран' }); return; }
      const nameStr = String(file.name || '').toLowerCase();
      const extMatch = nameStr.match(/\.([a-z0-9]+)$/);
      const ext = extMatch ? extMatch[1] : '';
      const mappedMime = IMAGE_EXT_MIME_MAP[ext] || '';
      const reader = new FileReader();
      reader.onerror = () => resolve({ ok: false, reason: 'Не удалось прочитать файл' });
      reader.onload = async () => {
        let dataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!dataUrl || !dataUrl.startsWith('data:')) {
          resolve({ ok: false, reason: 'Неподдерживаемый формат файла' });
          return;
        }
        // Fix fallback MIME types (e.g., Windows/browser reading .svg/.ico/.webp as application/octet-stream or text/xml)
        if (!dataUrl.startsWith('data:image/')) {
          const commaIdx = dataUrl.indexOf(',');
          const header = commaIdx >= 0 ? dataUrl.slice(0, commaIdx) : '';
          const body = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
          let inferredMime = mappedMime;
          if (!inferredMime && /text\/xml|application\/xml/i.test(header)) {
            inferredMime = 'image/svg+xml';
          }
          if (!inferredMime && /;base64$/i.test(header)) {
            try {
              const sample = atob(body.slice(0, 256));
              if (/<svg[\s>]/i.test(sample)) inferredMime = 'image/svg+xml';
            } catch (_) {}
          }
          if (inferredMime && commaIdx >= 0) {
            const isBase64 = /;base64$/i.test(header);
            dataUrl = `data:${inferredMime}${isBase64 ? ';base64' : ''},${body}`;
          }
        }
        if (!isValidImageDataUrl(dataUrl)) {
          resolve({ ok: false, reason: 'Выберите изображение (PNG, JPG, WebP, SVG, GIF или ICO)' });
          return;
        }
        const isSvg = dataUrl.startsWith('data:image/svg+xml');
        if (isSvg) {
          if (dataUrl.length > 2 * 1024 * 1024) {
            resolve({ ok: false, reason: 'SVG-файл слишком большой (макс. 2 МБ)' });
            return;
          }
          resolve({ ok: true, dataUrl, isSvg: true });
          return;
        }
        if (cfg.compress) {
          const imgCheck = await new Promise((resImg) => {
            const img = new Image();
            img.onload = () => resImg({ ok: true, w: img.naturalWidth || img.width || 0, h: img.naturalHeight || img.height || 0 });
            img.onerror = () => resImg({ ok: false, w: 0, h: 0 });
            img.src = dataUrl;
          });
          if (!imgCheck.ok) {
            resolve({ ok: false, reason: 'Не удалось декодировать изображение' });
            return;
          }
          if (Math.max(imgCheck.w, imgCheck.h) > cfg.maxSide || dataUrl.length > cfg.maxChars) {
            const compact = await buildCompactLogoThumbnail(dataUrl, cfg.maxSide, 0.88);
            if (compact && isValidImageDataUrl(compact)) {
              dataUrl = compact;
            }
          }
        }
        resolve({ ok: true, dataUrl, isSvg: false });
      };
      reader.readAsDataURL(file);
    });
  }

  function loadUserAvatarFromLocalStorage(accIdOverride) {
    try {
      const keys = getActiveStorageKeys(accIdOverride);
      const raw = window.localStorage.getItem(keys.avatarLocalKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function readProfileStateFromLocalStorage(accIdOverride) {
    try {
      const keys = getActiveStorageKeys(accIdOverride);
      const raw = window.localStorage.getItem(keys.profileLocalKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function extractPersistableAvatarFields(obj) {
    return {
      avatarType: (obj && obj.avatarType) || 'initials',
      avatarColor: (obj && obj.avatarColor) || '#f59e0b',
      avatarEmojiChar: (obj && obj.avatarEmojiChar) || '',
      avatarEmojiImage: (obj && obj.avatarEmojiImage) || '',
      avatarImageUrl: obj && isValidAvatarImageUrl(obj.avatarImageUrl) ? obj.avatarImageUrl : ''
    };
  }

  function extractPersistableUserOverride(u) {
    return Object.assign(
      {
        name: u.name || '',
        username: u.username || '',
        initials: u.initials || computeInitials(u.name || 'U'),
        title: u.title || '',
        status: u.status || 'online'
      },
      extractPersistableAvatarFields(u)
    );
  }

  function syncPrimaryUserRecord() {
    if (typeof state === 'undefined' || !state.users || !state.userProfile) return;
    const uRec = state.users.find((u) => u.id === 'u-alexey');
    if (!uRec) return;
    uRec.name = state.userProfile.name;
    uRec.username = state.userProfile.username || 'username1';
    uRec.initials = state.userProfile.initials || computeInitials(state.userProfile.name);
    uRec.title = state.userProfile.title || 'Основатель и геймдиректор';
    uRec.status = state.userProfile.status || 'online';
    uRec.avatarColor = state.userProfile.avatarColor || '#f59e0b';
    uRec.avatarType = state.userProfile.avatarType || 'initials';
    uRec.avatarEmojiChar = state.userProfile.avatarEmojiChar || '';
    uRec.avatarEmojiImage = state.userProfile.avatarEmojiImage || '';
    uRec.avatarImageUrl = isValidAvatarImageUrl(state.userProfile.avatarImageUrl) ? state.userProfile.avatarImageUrl : '';
  }

  function collectPersistedChannelNicknames() {
    const out = {};
    for (const srv of state.servers || []) {
      const chatSpaces = Array.isArray(srv.chatSpaces) ? srv.chatSpaces : [];
      for (const cs of chatSpaces) {
        for (const ch of cs.channels || []) {
          if (ch && ch.id && ch.memberNicknames && Object.keys(ch.memberNicknames).length) {
            out[ch.id] = Object.assign({}, ch.memberNicknames);
          }
        }
      }
      for (const ch of srv.channels || []) {
        if (ch && ch.id && ch.memberNicknames && Object.keys(ch.memberNicknames).length) {
          out[ch.id] = Object.assign({}, ch.memberNicknames);
        }
      }
    }
    return out;
  }

  function collectPersistedSpaceAssets() {
    const out = {};
    for (const srv of state.servers || []) {
      for (const sp of srv.spaces || []) {
        if (sp && sp.id && isValidImageDataUrl(sp.imageDataUrl)) {
          out[`space:${sp.id}`] = { iconType: sp.iconType || 'image', imageDataUrl: sp.imageDataUrl };
        }
      }
      for (const cs of srv.chatSpaces || []) {
        if (cs && cs.id && isValidImageDataUrl(cs.imageDataUrl)) {
          out[`chatSpace:${cs.id}`] = { iconType: cs.iconType || 'image', imageDataUrl: cs.imageDataUrl };
        }
      }
    }
    return out;
  }

  function buildProfileStatePayload(updatedAt) {
    const rawUserIds = new Set((RAW.users || []).map((u) => u.id));
    const userOverrides = {};
    const registeredUsers = [];
    for (const u of state.users || []) {
      if (!u || !u.id || u.id === 'u-alexey') continue;
      if (u._registered || !rawUserIds.has(u.id)) {
        registeredUsers.push(Object.assign({}, u, extractPersistableAvatarFields(u), { _registered: true }));
      } else if (state._editedUserIds && state._editedUserIds.has(u.id)) {
        userOverrides[u.id] = extractPersistableUserOverride(u);
      }
    }
    const p = state.userProfile;
    return {
      version: 1,
      updatedAt: updatedAt || Date.now(),
      customized: Boolean(state._profileCustomized),
      oauthSeeded: Boolean(state._oauthSeeded),
      userProfile: Object.assign(
        {
          name: p.name,
          username: p.username || 'username1',
          initials: p.initials || computeInitials(p.name),
          title: p.title || 'Основатель и геймдиректор',
          status: p.status || 'online',
          email: p.email || '',
          googleVerified: Boolean(p.googleVerified),
          defaultModelId: p.defaultModelId || 'gemini-4-neon',
          defaultEffort: p.defaultEffort || 'Medium',
          prefs: Object.assign({ notifyAiApproval: true, notifyChatSound: true, compactCards: false }, p.prefs || {}),
          voiceSettings: Object.assign({}, p.voiceSettings || {}),
          chatSettings: Object.assign({}, p.chatSettings || {})
        },
        extractPersistableAvatarFields(p)
      ),
      userOverrides,
      registeredUsers,
      activeRoleId: state.activeRoleId || 'owner',
      activeUserId: state.activeUserId || null,
      theme: getEffectiveTheme(state.theme),
      channelNicknames: collectPersistedChannelNicknames(),
      spaceAssets: collectPersistedSpaceAssets()
    };
  }

  function applyProfileStatePayload(payload, opts) {
    if (!payload || typeof payload !== 'object') return false;
    const heavyOnly = Boolean(opts && opts.heavyOnly);
    const pData = payload.userProfile && typeof payload.userProfile === 'object' ? payload.userProfile : null;
    if (heavyOnly) {
      let changed = false;
      if (pData && isValidImageDataUrl(pData.avatarImageUrl) && state.userProfile.avatarType === 'image' && state.userProfile.avatarImageUrl !== pData.avatarImageUrl) {
        state.userProfile.avatarImageUrl = pData.avatarImageUrl;
        changed = true;
      }
      if (payload.userOverrides && typeof payload.userOverrides === 'object') {
        for (const [uid, ov] of Object.entries(payload.userOverrides)) {
          const uRec = state.users.find((u) => u.id === uid);
          if (uRec && ov && isValidImageDataUrl(ov.avatarImageUrl) && uRec.avatarType === 'image' && uRec.avatarImageUrl !== ov.avatarImageUrl) {
            uRec.avatarImageUrl = ov.avatarImageUrl;
            changed = true;
          }
        }
      }
      if (Array.isArray(payload.registeredUsers)) {
        for (const ru of payload.registeredUsers) {
          const uRec = ru && state.users.find((u) => u.id === ru.id);
          if (uRec && isValidImageDataUrl(ru.avatarImageUrl) && uRec.avatarType === 'image' && uRec.avatarImageUrl !== ru.avatarImageUrl) {
            uRec.avatarImageUrl = ru.avatarImageUrl;
            changed = true;
          }
        }
      }
      if (payload.spaceAssets && typeof payload.spaceAssets === 'object') {
        for (const srv of state.servers || []) {
          for (const sp of srv.spaces || []) {
            const sa = payload.spaceAssets[`space:${sp.id}`];
            if (sa && isValidImageDataUrl(sa.imageDataUrl) && sp.imageDataUrl !== sa.imageDataUrl) {
              sp.imageDataUrl = sa.imageDataUrl;
              sp.iconType = sa.iconType || 'image';
              changed = true;
            }
          }
          for (const cs of srv.chatSpaces || []) {
            const sa = payload.spaceAssets[`chatSpace:${cs.id}`];
            if (sa && isValidImageDataUrl(sa.imageDataUrl) && cs.imageDataUrl !== sa.imageDataUrl) {
              cs.imageDataUrl = sa.imageDataUrl;
              cs.iconType = sa.iconType || 'image';
              changed = true;
            }
          }
        }
      }
      if (changed) syncPrimaryUserRecord();
      return changed;
    }

    if (pData) {
      const prevPrefs = Object.assign({}, state.userProfile.prefs || {});
      const prevVoice = Object.assign({}, state.userProfile.voiceSettings || {});
      const prevChat = Object.assign({}, state.userProfile.chatSettings || {});
      Object.assign(state.userProfile, pData);
      state.userProfile.prefs = Object.assign(prevPrefs, pData.prefs || {});
      state.userProfile.voiceSettings = Object.assign(prevVoice, pData.voiceSettings || {});
      state.userProfile.chatSettings = Object.assign(prevChat, pData.chatSettings || {});
      if (!state.userProfile.initials && state.userProfile.name) {
        state.userProfile.initials = computeInitials(state.userProfile.name);
      }
      if (state.userProfile.defaultModelId && state.aiModelsFlat.some((m) => m.id === state.userProfile.defaultModelId)) {
        state.activeModelId = state.userProfile.defaultModelId;
      }
      if (state.userProfile.defaultEffort) {
        state.activeEffort = state.userProfile.defaultEffort;
      }
    }

    if (payload.userOverrides && typeof payload.userOverrides === 'object') {
      state._editedUserIds = state._editedUserIds || new Set();
      for (const [uid, ov] of Object.entries(payload.userOverrides)) {
        if (!ov || typeof ov !== 'object' || uid === 'u-alexey') continue;
        const uRec = state.users.find((u) => u.id === uid);
        if (uRec) {
          Object.assign(uRec, ov);
          state._editedUserIds.add(uid);
        }
      }
    }

    if (Array.isArray(payload.registeredUsers)) {
      for (const ru of payload.registeredUsers) {
        if (!ru || !ru.id) continue;
        const existingIdx = state.users.findIndex((u) => u.id === ru.id);
        const normalized = Object.assign({ status: 'online', isAI: false, _registered: true }, ru, { _registered: true });
        if (existingIdx >= 0) Object.assign(state.users[existingIdx], normalized);
        else state.users.push(normalized);
      }
    }

    if (payload.activeRoleId && state.roles.some((r) => r.id === payload.activeRoleId)) {
      state.activeRoleId = payload.activeRoleId;
    }
    if (payload.activeUserId === null) {
      state.activeUserId = null;
    } else if (payload.activeUserId && state.users.some((u) => u.id === payload.activeUserId)) {
      state.activeUserId = payload.activeUserId;
    }

    if (payload.channelNicknames && typeof payload.channelNicknames === 'object') {
      for (const srv of state.servers || []) {
        for (const cs of srv.chatSpaces || []) {
          for (const ch of cs.channels || []) {
            if (ch && ch.id && payload.channelNicknames[ch.id]) {
              ch.memberNicknames = Object.assign({}, payload.channelNicknames[ch.id]);
            }
          }
        }
        for (const ch of srv.channels || []) {
          if (ch && ch.id && payload.channelNicknames[ch.id]) {
            ch.memberNicknames = Object.assign({}, payload.channelNicknames[ch.id]);
          }
        }
      }
    }

    if (payload.spaceAssets && typeof payload.spaceAssets === 'object') {
      for (const srv of state.servers || []) {
        for (const sp of srv.spaces || []) {
          const sa = payload.spaceAssets[`space:${sp.id}`];
          if (sa && isValidImageDataUrl(sa.imageDataUrl)) {
            sp.imageDataUrl = sa.imageDataUrl;
            sp.iconType = sa.iconType || 'image';
          }
        }
        for (const cs of srv.chatSpaces || []) {
          const sa = payload.spaceAssets[`chatSpace:${cs.id}`];
          if (sa && isValidImageDataUrl(sa.imageDataUrl)) {
            cs.imageDataUrl = sa.imageDataUrl;
            cs.iconType = sa.iconType || 'image';
          }
        }
      }
    }

    state._profileUpdatedAt = Number(payload.updatedAt) || Date.now();
    state._profileCustomized = Boolean(payload.customized);
    state._oauthSeeded = Boolean(payload.oauthSeeded);
    state._profileHeavyInIdb = Boolean(payload._heavyAssetsInIdb);
    syncPrimaryUserRecord();
    return true;
  }

  async function persistUserAvatar(profile, opts) {
    if (!profile) return { ok: false, localSaved: false, dbSaved: false };
    const keys = getActiveStorageKeys(opts && opts.accountId);
    const updatedAt = Date.now();
    const payload = Object.assign(extractPersistableAvatarFields(profile), { updatedAt });
    const dbSaved = await saveAssetToIndexedDb(keys.idbAvatarKey, payload);
    let localSaved = false;
    try {
      window.localStorage.setItem(keys.avatarLocalKey, JSON.stringify(payload));
      localSaved = true;
    } catch (_) {
      try {
        window.localStorage.setItem(keys.avatarLocalKey, JSON.stringify(Object.assign({}, payload, { avatarImageUrl: '', _heavyInIdb: true })));
        localSaved = true;
      } catch (__) {}
    }
    return { ok: Boolean(dbSaved || localSaved), localSaved, dbSaved };
  }

  async function persistProfileState(opts) {
    const cfg = opts || {};
    const keys = getActiveStorageKeys(cfg.accountId);
    if (cfg.markCustomized) state._profileCustomized = true;
    if (cfg.oauthSeeded) state._oauthSeeded = true;
    syncPrimaryUserRecord();
    const updatedAt = Date.now();
    state._profileUpdatedAt = updatedAt;
    const payload = buildProfileStatePayload(updatedAt);

    const dbSaved = await saveAssetToIndexedDb(keys.idbProfileKey, payload);
    // Keep avatar mirror synced with matching timestamp
    const avPayload = Object.assign(extractPersistableAvatarFields(state.userProfile), { updatedAt });
    await saveAssetToIndexedDb(keys.idbAvatarKey, avPayload);
    try {
      window.localStorage.setItem(keys.avatarLocalKey, JSON.stringify(avPayload));
    } catch (_) {
      try {
        window.localStorage.setItem(keys.avatarLocalKey, JSON.stringify(Object.assign({}, avPayload, { avatarImageUrl: '', _heavyInIdb: true })));
      } catch (__) {}
    }

    let localSaved = false;
    state._profileHeavyInIdb = false;
    try {
      window.localStorage.setItem(keys.profileLocalKey, JSON.stringify(payload));
      localSaved = true;
    } catch (_) {
      // Fallback: keep all text/settings/nicknames in localStorage while heavy image blobs live in IndexedDB
      const lightOverrides = {};
      for (const [uid, ov] of Object.entries(payload.userOverrides || {})) {
        lightOverrides[uid] = Object.assign({}, ov, { avatarImageUrl: '' });
      }
      const lightRegistered = (payload.registeredUsers || []).map((u) => Object.assign({}, u, { avatarImageUrl: '' }));
      const lightPayload = Object.assign({}, payload, {
        _heavyAssetsInIdb: true,
        userProfile: Object.assign({}, payload.userProfile, { avatarImageUrl: '' }),
        userOverrides: lightOverrides,
        registeredUsers: lightRegistered,
        spaceAssets: {}
      });
      try {
        window.localStorage.setItem(keys.profileLocalKey, JSON.stringify(lightPayload));
        localSaved = true;
        state._profileHeavyInIdb = true;
      } catch (__) {}
    }

    return { ok: Boolean(dbSaved || localSaved), localSaved, dbSaved, updatedAt };
  }

  async function persistCustomLogo(dataUrl, opts) {
    const keys = getActiveStorageKeys(opts && opts.accountId);
    const cleanUrl = isValidImageDataUrl(dataUrl) ? dataUrl : null;
    const updatedAt = Date.now();
    const envelope = { dataUrl: cleanUrl, updatedAt };
    state.customLogoDataUrl = cleanUrl;
    state._customLogoUpdatedAt = updatedAt;
    state._customLogoExplicit = true;
    state._customLogoInIdbOnly = false;
    state._customLogoCompactInLocal = false;

    const dbSaved = await saveAssetToIndexedDb(keys.idbLogoKey, envelope);
    if (!keys.accountId) {
      await saveAssetToIndexedDb('customLogoDataUrl', null);
    }

    let localSaved = false;
    try {
      window.localStorage.setItem(keys.logoLocalKey, JSON.stringify(envelope));
      localSaved = true;
    } catch (_) {
      if (cleanUrl) {
        const compact = await buildCompactLogoThumbnail(cleanUrl, 256, 0.85);
        if (compact) {
          try {
            window.localStorage.setItem(keys.logoLocalKey, JSON.stringify({ dataUrl: compact, updatedAt, compactInLocal: true }));
            localSaved = true;
            state._customLogoCompactInLocal = true;
          } catch (__) {}
        }
        if (!localSaved && dbSaved) {
          try {
            window.localStorage.setItem(keys.logoLocalKey, JSON.stringify({ dataUrl: null, updatedAt, inIdbOnly: true }));
            state._customLogoInIdbOnly = true;
          } catch (__) {}
        }
      }
    }
    return { ok: Boolean(dbSaved || localSaved), localSaved, dbSaved, updatedAt };
  }

  function deriveHandleFromIdentity(raw, fallback) {
    const base = String(raw || '')
      .trim()
      .toLowerCase()
      .replace(/@.*$/, '')
      .replace(/[^a-z0-9._-]+/g, '_')
      .replace(/^[._-]+|[._-]+$/g, '')
      .slice(0, 24);
    if (isUsernameValidFormat(base) && !isUsernameTaken(base, 'u-alexey')) return base;
    if (base.length >= 2) {
      for (let i = 1; i <= 99; i++) {
        const cand = `${base.slice(0, 20)}${i}`;
        if (isUsernameValidFormat(cand) && !isUsernameTaken(cand, 'u-alexey')) return cand;
      }
    }
    return fallback || 'username1';
  }

  async function hydrateOAuth2ProxyIdentity() {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return false;
    // Defer /oauth2/userinfo probing to LaconioAuth.bootstrap() when auth layer is active
    if (window.LaconioAuth) return false;
    if (window.location && window.location.protocol === 'file:') return false;
    let info = null;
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
      if (!resp || !resp.ok) return false;
      const ct = (resp.headers && resp.headers.get('content-type')) || '';
      if (!ct.includes('json')) return false;
      info = await resp.json();
    } catch (_) {
      return false;
    }
    if (!info || typeof info !== 'object') return false;
    const email = typeof info.email === 'string' ? info.email.trim() : '';
    const prefUser = typeof info.preferredUsername === 'string' ? info.preferredUsername.trim() : '';
    const rawUser = typeof info.user === 'string' ? info.user.trim() : '';
    const rawName = typeof info.name === 'string' ? info.name.trim() : '';
    if (!email && !prefUser && !rawName && !rawUser) return false;

    let changed = false;
    if (!state._profileCustomized) {
      const emailLocal = email ? email.split('@')[0] : '';
      const displayName = rawName || prefUser || emailLocal || rawUser;
      const handleSeed = prefUser || emailLocal || rawUser;
      if (displayName && state.userProfile.name !== displayName) {
        state.userProfile.name = displayName;
        state.userProfile.initials = computeInitials(displayName);
        changed = true;
      }
      if (handleSeed) {
        const nextHandle = deriveHandleFromIdentity(handleSeed, state.userProfile.username);
        if (nextHandle && state.userProfile.username !== nextHandle) {
          state.userProfile.username = nextHandle;
          changed = true;
        }
      }
      if (email && state.userProfile.email !== email) {
        state.userProfile.email = email;
        changed = true;
      }
      if (!state.userProfile.googleVerified) {
        state.userProfile.googleVerified = true;
        changed = true;
      }
      if (changed) {
        await persistProfileState({ markCustomized: false, oauthSeeded: true });
      }
    } else if (email && (!state.userProfile.email || state.userProfile.email === 'alexey.volkov@laconio.gg')) {
      state.userProfile.email = email;
      state.userProfile.googleVerified = true;
      changed = true;
      await persistProfileState({ markCustomized: true });
    }
    return changed;
  }

  async function hydrateAsyncAssetsAndIdentity(accIdOverride) {
    let updated = false;
    const keys = getActiveStorageKeys(accIdOverride);

    // 1. Hydrate custom top-left logo with strict updatedAt comparison (respecting explicit resets!)
    const dbLogoV2 = await loadAssetFromIndexedDb(keys.idbLogoKey);
    if (dbLogoV2 && typeof dbLogoV2 === 'object') {
      const dbTs = Number(dbLogoV2.updatedAt) || 0;
      const localTs = Number(state._customLogoUpdatedAt) || 0;
      const dbUrl = isValidImageDataUrl(dbLogoV2.dataUrl) ? dbLogoV2.dataUrl : null;
      if (
        dbTs > localTs ||
        (dbTs === localTs && (state._customLogoInIdbOnly || state._customLogoCompactInLocal) && dbUrl && dbUrl !== state.customLogoDataUrl)
      ) {
        state.customLogoDataUrl = dbUrl;
        state._customLogoUpdatedAt = dbTs;
        state._customLogoExplicit = true;
        state._customLogoInIdbOnly = false;
        state._customLogoCompactInLocal = false;
        updated = true;
      }
    } else if (!keys.accountId && !state._customLogoExplicit) {
      const legacyLogo = await loadAssetFromIndexedDb('customLogoDataUrl');
      if (isValidImageDataUrl(legacyLogo) && legacyLogo !== state.customLogoDataUrl) {
        state.customLogoDataUrl = legacyLogo;
        state._customLogoUpdatedAt = 1;
        state._customLogoExplicit = true;
        updated = true;
      }
    }

    // 2. Hydrate full profile state from IndexedDB using updatedAt comparison
    const dbProfileState = await loadAssetFromIndexedDb(keys.idbProfileKey);
    if (dbProfileState && typeof dbProfileState === 'object') {
      const dbTs = Number(dbProfileState.updatedAt) || 0;
      const localTs = Number(state._profileUpdatedAt) || 0;
      if (dbTs > localTs) {
        if (applyProfileStatePayload(dbProfileState)) updated = true;
      } else if (dbTs === localTs && state._profileHeavyInIdb) {
        if (applyProfileStatePayload(dbProfileState, { heavyOnly: true })) updated = true;
      }
    } else if (!state._profileUpdatedAt) {
      const dbAv = await loadAssetFromIndexedDb(keys.idbAvatarKey);
      const localAv = loadUserAvatarFromLocalStorage(keys.accountId);
      const dbAvTs = (dbAv && Number(dbAv.updatedAt)) || 0;
      const localAvTs = (localAv && Number(localAv.updatedAt)) || 0;
      if (
        dbAv &&
        typeof dbAv === 'object' &&
        (dbAvTs > localAvTs || (!localAv && isValidImageDataUrl(dbAv.avatarImageUrl)) || (localAv && localAv._heavyInIdb && isValidImageDataUrl(dbAv.avatarImageUrl)))
      ) {
        Object.assign(state.userProfile, extractPersistableAvatarFields(dbAv));
        syncPrimaryUserRecord();
        updated = true;
      }
    }

    // 3. Optional Google / oauth2-proxy identity auto-hydration (skipped when LaconioAuth manages auth)
    const oauthChanged = await hydrateOAuth2ProxyIdentity();
    if (oauthChanged) updated = true;

    if (updated) {
      applyUserAppearanceAndLocale();
      renderAll();
    }
  }

  function serializeServersForSnapshot(servers) {
    return (servers || []).map((srv) => {
      const cloned = JSON.parse(
        JSON.stringify(srv, (key, value) => {
          if (key === '_executedScenarios' && value instanceof Set) {
            return Array.from(value);
          }
          return value;
        })
      );
      if (srv && srv._executedScenarios instanceof Set) {
        cloned._executedScenarios = Array.from(srv._executedScenarios);
      }
      return cloned;
    });
  }

  function restoreServersFromSnapshot(rawServers) {
    if (!Array.isArray(rawServers) || !rawServers.length) {
      const fresh = JSON.parse(JSON.stringify(RAW.servers || []));
      fresh.forEach(initServerRuntime);
      return fresh;
    }
    return rawServers.map((rawSrv) => {
      const srv = JSON.parse(JSON.stringify(rawSrv));
      const savedExec = Array.isArray(srv._executedScenarios) ? srv._executedScenarios : [];
      const savedMessages = Array.isArray(srv._agentMessages) && srv._agentMessages.length ? srv._agentMessages : null;
      const savedPositions = srv._obsPositions && typeof srv._obsPositions === 'object' ? srv._obsPositions : null;
      const savedActivity = Array.isArray(srv._activityLog) && srv._activityLog.length ? srv._activityLog : null;
      initServerRuntime(srv);
      (srv.spaces || []).forEach((sp) => {
        (sp.folders || []).forEach((fl) => {
          (fl.branches || []).forEach((br) => {
            if (br && br.type === 'ai-board' && typeof br.name === 'string') {
              if (br.name === 'Уголок нейросетей (AI)') {
                br.name = 'ИИ-Агент';
              } else if (/^Уголок ИИ\b/i.test(br.name)) {
                br.name = br.name.replace(/^Уголок ИИ\b/i, 'ИИ-Агент');
              }
            }
          });
        });
      });
      srv._executedScenarios = new Set(savedExec);
      if (savedMessages) srv._agentMessages = savedMessages;
      if (savedPositions) srv._obsPositions = savedPositions;
      if (savedActivity) srv._activityLog = savedActivity;
      return srv;
    });
  }

  function normalizeRolesWithDefaultPerms(rolesList) {
    if (!Array.isArray(rolesList)) return rolesList;
    const rawRoles = Array.isArray(RAW.roles) ? RAW.roles : [];
    const permDefs = Array.isArray(RAW.rolePermissionDefs) ? RAW.rolePermissionDefs : [];
    for (const r of rolesList) {
      if (!r || typeof r !== 'object') continue;
      if (!r.perms || typeof r.perms !== 'object') r.perms = {};
      const defRole = rawRoles.find((dr) => dr.id === r.id);
      const defPerms = (defRole && defRole.perms) || {};
      for (const pd of permDefs) {
        if (!pd || !pd.id) continue;
        if (r.perms[pd.id] === undefined) {
          if (Object.prototype.hasOwnProperty.call(defPerms, pd.id)) {
            r.perms[pd.id] = Boolean(defPerms[pd.id]);
          } else {
            r.perms[pd.id] = Boolean(r.isOwner || r.perms.admin);
          }
        }
      }
    }
    return rolesList;
  }

  function serializeDmThreadsForSnapshot(threads) {
    if (!threads || typeof threads !== 'object') return {};
    try {
      return JSON.parse(JSON.stringify(threads));
    } catch (_) {
      return {};
    }
  }

  async function saveAccountWorkspaceSnapshot(accId) {
    const auth = typeof window !== 'undefined' ? window.LaconioAuth : null;
    const targetAccId =
      accId ||
      activeLoadedAccountId ||
      (auth && typeof auth.getCurrentAccountId === 'function' ? auth.getCurrentAccountId() : null);
    if (!targetAccId) return false;
    const keys = getActiveStorageKeys(targetAccId);
    try {
      const snapshot = {
        version: 2,
        accountId: targetAccId,
        updatedAt: Date.now(),
        theme: getEffectiveTheme(state.theme),
        activeServerId: state.activeServerId,
        activeRoleId: state.activeRoleId || 'owner',
        activeUserId: state.activeUserId || null,
        specialView: state.specialView,
        activeBranchId: state.activeBranchId,
        expandedSpaceId: state.expandedSpaceId,
        devViewMode: state.devViewMode || 'board',
        tasksScope: state.tasksScope || null,
        dmThreads: serializeDmThreadsForSnapshot(state.dmThreads),
        activeDmUserId: state.activeDmUserId || null,
        telegramSnapshot:
          window.LaconioTelegramCore && typeof window.LaconioTelegramCore.exportSnapshot === 'function'
            ? window.LaconioTelegramCore.exportSnapshot()
            : null,
        studioSnapshot:
          window.LaconioStudioData && typeof window.LaconioStudioData.exportSnapshot === 'function'
            ? window.LaconioStudioData.exportSnapshot()
            : null,
        github:
          window.LaconioGitHub && typeof window.LaconioGitHub.exportSnapshot === 'function'
            ? window.LaconioGitHub.exportSnapshot()
            : window.LaconioGitHubCore && typeof window.LaconioGitHubCore.exportSnapshot === 'function'
              ? window.LaconioGitHubCore.exportSnapshot()
              : null,
        servers: serializeServersForSnapshot(state.servers)
      };
      await saveAssetToIndexedDb(keys.idbWorkspaceKey, snapshot);
      await persistProfileState({ accountId: targetAccId });
      if (state._customLogoExplicit) {
        await persistCustomLogo(state.customLogoDataUrl, { accountId: targetAccId });
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function resetStateToCleanAccountBaseline() {
    const freshServers = JSON.parse(JSON.stringify(RAW.servers || []));
    freshServers.forEach(initServerRuntime);

    state.workspace = JSON.parse(JSON.stringify(RAW.workspace || { name: 'Hub Laconio' }));
    state.roles = normalizeRolesWithDefaultPerms(JSON.parse(JSON.stringify(RAW.roles || [])));
    state.users = JSON.parse(JSON.stringify(RAW.users || []));
    state.servers = freshServers;
    state.activeServerId = RAW.defaultServerId || (freshServers[0] && freshServers[0].id) || 'srv-paxmain';
    state.aiFeatureToggles = JSON.parse(JSON.stringify(RAW.aiFeatureToggles || []));

    const baseProfile = JSON.parse(
      JSON.stringify(
        RAW.userProfile || {
          name: 'Алексей Волков',
          username: 'username1',
          initials: 'АВ',
          title: 'Основатель и геймдиректор',
          status: 'online',
          avatarColor: '#f59e0b',
          email: '',
          googleVerified: false,
          defaultModelId: 'gemini-4-neon',
          defaultEffort: 'Medium',
          prefs: { notifyAiApproval: true, notifyChatSound: true, compactCards: false, homeGridCols: 4 }
        }
      )
    );
    baseProfile.username = baseProfile.username || 'username1';
    baseProfile.avatarType = 'initials';
    baseProfile.avatarEmojiChar = '';
    baseProfile.avatarEmojiImage = '';
    baseProfile.avatarImageUrl = '';
    baseProfile.voiceSettings = Object.assign(
      {
        inputDevice: 'default-quadcast',
        outputDevice: 'default-dt770',
        inputVolume: 100,
        outputVolume: 100,
        inputMode: 'vad',
        pttKey: 'KeyV',
        pttDelayMs: 200,
        sensitivityDb: -54,
        autoSensitivity: true,
        noiseSuppression: 'krisp',
        echoCancellation: true,
        autoGainControl: true,
        bitrateKbps: 96,
        confirmDisconnect: false
      },
      baseProfile.voiceSettings || {}
    );
    baseProfile.chatSettings = Object.assign(
      {
        displayDensity: 'cozy',
        showEmbeds: true,
        enterToSend: true,
        notifyLevel: 'mentions',
        voiceSounds: true
      },
      baseProfile.chatSettings || {}
    );
    state.userProfile = baseProfile;

    state.customLogoDataUrl = null;
    state._customLogoUpdatedAt = 0;
    state._customLogoExplicit = false;
    state._customLogoInIdbOnly = false;
    state._customLogoCompactInLocal = false;
    state._profileUpdatedAt = 0;
    state._profileCustomized = false;
    state._oauthSeeded = false;
    state._profileHeavyInIdb = false;
    state._editedUserIds = new Set();

    state.activeRoleId = 'owner';
    state.activeUserId = null;
    state.specialView = 'home';
    state.activeBranchId = 'b-dev-board';
    state.expandedSpaceId = 'dev';
    state.collapsedFolders = new Set();
    state.collapsedListGroups = new Set();
    state.expandedListTaskIds = new Set();
    state.openPopover = null;
    state.openMenuBarId = null;
    state.navHistory = [];
    state.navHistoryIdx = -1;
    state.devViewMode = 'board';
    state.devFilter = 'all';
    state.globalSearch = '';
    state.activeChatSpaceId = null;
    state.activeChannelId = null;
    state.activeVoiceChannelId = null;
    state.dmThreads = {};
    state.activeDmUserId = null;
    state.activeModelId = baseProfile.defaultModelId || 'gemini-4-neon';
    state.activeEffort = baseProfile.defaultEffort || 'Medium';
    state.rightPanelOpen = false;
    state.contextMenu = null;
  }

  async function loadAccountIntoAppState(account) {
    if (!account || !account.id) return false;
    resetStateToCleanAccountBaseline();
    activeLoadedAccountId = account.id;
    const keys = getActiveStorageKeys(account.id);

    // Clear cached prefs entry so we read fresh account-scoped prefs
    if (userPrefsCache[keys.prefsLocalKey]) {
      delete userPrefsCache[keys.prefsLocalKey];
    }

    // 1. Load account-scoped workspace snapshot (servers, active view)
    const wsSnapshot = await loadAssetFromIndexedDb(keys.idbWorkspaceKey);
    if (wsSnapshot && typeof wsSnapshot === 'object') {
      if (Array.isArray(wsSnapshot.servers) && wsSnapshot.servers.length) {
        state.servers = restoreServersFromSnapshot(wsSnapshot.servers);
      }
      if (wsSnapshot.activeServerId && state.servers.some((s) => s.id === wsSnapshot.activeServerId)) {
        state.activeServerId = wsSnapshot.activeServerId;
      } else if (state.servers[0]) {
        state.activeServerId = state.servers[0].id;
      }
      if (wsSnapshot.activeRoleId && state.roles.some((r) => r.id === wsSnapshot.activeRoleId)) {
        state.activeRoleId = wsSnapshot.activeRoleId;
      }
      if (wsSnapshot.specialView === null || typeof wsSnapshot.specialView === 'string') {
        state.specialView = wsSnapshot.specialView;
      }
      if (wsSnapshot.activeBranchId) state.activeBranchId = wsSnapshot.activeBranchId;
      if (wsSnapshot.expandedSpaceId) state.expandedSpaceId = wsSnapshot.expandedSpaceId;
      if (wsSnapshot.devViewMode === 'board' || wsSnapshot.devViewMode === 'list') {
        state.devViewMode = wsSnapshot.devViewMode;
      }
      if (wsSnapshot.tasksScope && typeof wsSnapshot.tasksScope === 'object') {
        state.tasksScope = wsSnapshot.tasksScope;
      }
      if (wsSnapshot.dmThreads && typeof wsSnapshot.dmThreads === 'object') {
        state.dmThreads = serializeDmThreadsForSnapshot(wsSnapshot.dmThreads);
      }
      if (typeof wsSnapshot.activeDmUserId === 'string' && wsSnapshot.activeDmUserId && state.dmThreads[wsSnapshot.activeDmUserId]) {
        state.activeDmUserId = wsSnapshot.activeDmUserId;
        state.lastActiveDmId = wsSnapshot.activeDmUserId;
        state.chatHubMode = 'dms';
      }
      ensureTelegramCoreInit();
      if (
        wsSnapshot.telegramSnapshot &&
        typeof wsSnapshot.telegramSnapshot === 'object' &&
        window.LaconioTelegramCore &&
        typeof window.LaconioTelegramCore.importSnapshot === 'function'
      ) {
        try {
          window.LaconioTelegramCore.importSnapshot(wsSnapshot.telegramSnapshot);
        } catch (err) {
          console.warn('[Hub Laconio] Telegram snapshot restore error:', err);
        }
      }
      if (
        wsSnapshot.studioSnapshot &&
        typeof wsSnapshot.studioSnapshot === 'object' &&
        window.LaconioStudioData &&
        typeof window.LaconioStudioData.importSnapshot === 'function'
      ) {
        try {
          window.LaconioStudioData.importSnapshot(wsSnapshot.studioSnapshot);
        } catch (err) {
          console.warn('[Hub Laconio] Studio snapshot restore error:', err);
        }
      }
      const ghSnap = wsSnapshot.github || wsSnapshot.githubSnapshot;
      if (ghSnap && typeof ghSnap === 'object') {
        try {
          if (window.LaconioGitHub && typeof window.LaconioGitHub.importSnapshot === 'function') {
            window.LaconioGitHub.importSnapshot(ghSnap);
          } else if (window.LaconioGitHubCore && typeof window.LaconioGitHubCore.importSnapshot === 'function') {
            window.LaconioGitHubCore.importSnapshot(ghSnap);
          }
        } catch (err) {
          console.warn('[Hub Laconio] GitHub snapshot restore error:', err);
        }
      }
      normalizeRolesWithDefaultPerms(state.roles);
      applyStudioLabsFlagsSafe();
    } else {
      ensureTelegramCoreInit();
      applyStudioLabsFlagsSafe();
    }

    // 2. Load account-scoped custom logo (localStorage + IndexedDB updatedAt reconciliation)
    const localLogoEnv = readCustomLogoEnvelopeFromLocalStorage(account.id);
    state.customLogoDataUrl = localLogoEnv.dataUrl;
    state._customLogoUpdatedAt = localLogoEnv.updatedAt;
    state._customLogoExplicit = localLogoEnv.explicit;
    state._customLogoInIdbOnly = localLogoEnv.inIdbOnly;
    state._customLogoCompactInLocal = localLogoEnv.compactInLocal;

    const dbLogoV2 = await loadAssetFromIndexedDb(keys.idbLogoKey);
    if (dbLogoV2 && typeof dbLogoV2 === 'object') {
      const dbTs = Number(dbLogoV2.updatedAt) || 0;
      const localTs = Number(state._customLogoUpdatedAt) || 0;
      const dbUrl = isValidImageDataUrl(dbLogoV2.dataUrl) ? dbLogoV2.dataUrl : null;
      if (
        dbTs > localTs ||
        (dbTs === localTs && (state._customLogoInIdbOnly || state._customLogoCompactInLocal) && dbUrl && dbUrl !== state.customLogoDataUrl)
      ) {
        state.customLogoDataUrl = dbUrl;
        state._customLogoUpdatedAt = dbTs;
        state._customLogoExplicit = true;
        state._customLogoInIdbOnly = false;
        state._customLogoCompactInLocal = false;
      }
    }

    // 3. Load account-scoped profile state (localStorage + IndexedDB updatedAt reconciliation)
    let hasSavedProfile = false;
    const localProfileState = readProfileStateFromLocalStorage(account.id);
    if (localProfileState) {
      applyProfileStatePayload(localProfileState);
      hasSavedProfile = true;
    }
    const dbProfileState = await loadAssetFromIndexedDb(keys.idbProfileKey);
    if (dbProfileState && typeof dbProfileState === 'object') {
      const dbTs = Number(dbProfileState.updatedAt) || 0;
      const localTs = Number(state._profileUpdatedAt) || 0;
      if (dbTs > localTs || !hasSavedProfile) {
        applyProfileStatePayload(dbProfileState);
        hasSavedProfile = true;
      } else if (dbTs === localTs && state._profileHeavyInIdb) {
        applyProfileStatePayload(dbProfileState, { heavyOnly: true });
      }
    }

    // 4. Overlay authoritative identity fields from the signed-in AccountRecord
    const preservedIdbImage = isValidImageDataUrl(state.userProfile.avatarImageUrl) ? state.userProfile.avatarImageUrl : '';
    if (account.name) {
      state.userProfile.name = account.name;
      state.userProfile.initials = account.initials || computeInitials(account.name);
    }
    if (account.username) state.userProfile.username = account.username;
    if (typeof account.email === 'string') state.userProfile.email = account.email;
    if (account.title) {
      state.userProfile.title = account.title;
    } else if (!hasSavedProfile) {
      state.userProfile.title = 'Участник команды';
    }
    if (account.status) state.userProfile.status = account.status;
    state.userProfile.googleVerified = Boolean(account.googleVerified || account.provider === 'google');

    if (account.avatarColor) state.userProfile.avatarColor = account.avatarColor;
    if (account.avatarType) state.userProfile.avatarType = account.avatarType;
    if (account.avatarEmojiChar !== undefined) state.userProfile.avatarEmojiChar = account.avatarEmojiChar || '';
    if (account.avatarEmojiImage !== undefined) state.userProfile.avatarEmojiImage = account.avatarEmojiImage || '';
    if (account.avatarType === 'image') {
      if (isValidImageDataUrl(account.avatarImageUrl) || (typeof account.avatarImageUrl === 'string' && /^https?:\/\//i.test(account.avatarImageUrl))) {
        state.userProfile.avatarImageUrl = account.avatarImageUrl;
      } else if (preservedIdbImage) {
        state.userProfile.avatarImageUrl = preservedIdbImage;
      }
    } else if (!hasSavedProfile) {
      state.userProfile.avatarImageUrl = '';
    }

    state._profileCustomized = true;

    // 5. Sync theme (persisted user choice or fresh OS default) and regional prefs
    state.theme = loadThemePreference();

    syncPrimaryUserRecord();
    applyUserAppearanceAndLocale();
    renderAll();
    return true;
  }

  function collectAllRegionalPrefs() {
    const out = {};
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(USER_PREFS_STORAGE_PREFIX) && k.endsWith(USER_PREFS_STORAGE_SUFFIX)) {
          const uid = k.slice(USER_PREFS_STORAGE_PREFIX.length, k.length - USER_PREFS_STORAGE_SUFFIX.length);
          const raw = window.localStorage.getItem(k);
          if (uid && raw) {
            try { out[uid] = sanitizeUserPrefs(JSON.parse(raw)); } catch (_) {}
          }
        }
      }
    } catch (_) {}
    const curUid = typeof getCurrentSimUser === 'function' ? getCurrentSimUser().id : 'u-alexey';
    if (!out[curUid]) out[curUid] = getActiveUserPrefs();
    return out;
  }

  function exportWorkspaceProfileSnapshot() {
    const srv = getActiveServer();
    const snapshot = {
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      app: 'Hub Laconio',
      theme: state.theme,
      customLogoDataUrl: state.customLogoDataUrl || null,
      profileState: buildProfileStatePayload(Date.now()),
      regionalPrefs: collectAllRegionalPrefs(),
      telegramSnapshot:
        window.LaconioTelegramCore && typeof window.LaconioTelegramCore.exportSnapshot === 'function'
          ? window.LaconioTelegramCore.exportSnapshot()
          : null,
      studioSnapshot:
        window.LaconioStudioData && typeof window.LaconioStudioData.exportSnapshot === 'function'
          ? window.LaconioStudioData.exportSnapshot()
          : null,
      github:
        window.LaconioGitHub && typeof window.LaconioGitHub.exportSnapshot === 'function'
          ? window.LaconioGitHub.exportSnapshot()
          : window.LaconioGitHubCore && typeof window.LaconioGitHubCore.exportSnapshot === 'function'
            ? window.LaconioGitHubCore.exportSnapshot()
            : null,
      server: srv
    };
    const payload = JSON.stringify(snapshot, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = (state.userProfile.username || srv.shortName || 'laconio').toLowerCase().replace(/[^a-z0-9._-]+/gi, '-');
    a.download = `hub-laconio-${slug}-snapshot.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Профиль, логотип и настройки экспортированы (.json)', 'success');
  }

  async function importWorkspaceProfileSnapshot(file) {
    if (!file) return false;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object') {
        showToast('Некорректный JSON-файл снимка', 'warning');
        return false;
      }
      const hasKnownData = Boolean(
        parsed.profileState ||
        parsed.userProfile ||
        Object.prototype.hasOwnProperty.call(parsed, 'customLogoDataUrl') ||
        parsed.theme ||
        parsed.regionalPrefs ||
        parsed.telegramSnapshot ||
        parsed.studioSnapshot ||
        parsed.github ||
        parsed.githubSnapshot
      );
      if (!hasKnownData) {
        showToast('В файле не найдены данные профиля или логотипа Hub Laconio', 'warning');
        return false;
      }

      if (parsed.profileState && typeof parsed.profileState === 'object') {
        const ps = Object.assign({}, parsed.profileState, { updatedAt: Date.now(), customized: true });
        applyProfileStatePayload(ps);
      } else if (parsed.userProfile && typeof parsed.userProfile === 'object') {
        applyProfileStatePayload({ version: 1, updatedAt: Date.now(), customized: true, userProfile: parsed.userProfile });
      }

      if (parsed.theme === 'light' || parsed.theme === 'dark') {
        state.theme = parsed.theme;
        saveThemePreference(state.theme);
      }

      if (parsed.regionalPrefs && typeof parsed.regionalPrefs === 'object') {
        for (const [uid, prefs] of Object.entries(parsed.regionalPrefs)) {
          if (uid && prefs && typeof prefs === 'object') {
            saveUserRegionalPrefs(uid, prefs);
          }
        }
      }

      if (
        parsed.telegramSnapshot &&
        typeof parsed.telegramSnapshot === 'object' &&
        window.LaconioTelegramCore &&
        typeof window.LaconioTelegramCore.importSnapshot === 'function'
      ) {
        ensureTelegramCoreInit();
        try {
          window.LaconioTelegramCore.importSnapshot(parsed.telegramSnapshot);
        } catch (err) {
          console.warn('[Hub Laconio] Telegram snapshot import error:', err);
        }
      }

      if (
        parsed.studioSnapshot &&
        typeof parsed.studioSnapshot === 'object' &&
        window.LaconioStudioData &&
        typeof window.LaconioStudioData.importSnapshot === 'function'
      ) {
        try {
          window.LaconioStudioData.importSnapshot(parsed.studioSnapshot);
          applyStudioLabsFlagsSafe();
        } catch (err) {
          console.warn('[Hub Laconio] Studio snapshot import error:', err);
        }
      }

      const parsedGhSnap = parsed.github || parsed.githubSnapshot;
      if (parsedGhSnap && typeof parsedGhSnap === 'object') {
        try {
          if (window.LaconioGitHub && typeof window.LaconioGitHub.importSnapshot === 'function') {
            window.LaconioGitHub.importSnapshot(parsedGhSnap);
          } else if (window.LaconioGitHubCore && typeof window.LaconioGitHubCore.importSnapshot === 'function') {
            window.LaconioGitHubCore.importSnapshot(parsedGhSnap);
          }
        } catch (err) {
          console.warn('[Hub Laconio] GitHub snapshot import error:', err);
        }
      }

      let logoOk = true;
      if (Object.prototype.hasOwnProperty.call(parsed, 'customLogoDataUrl')) {
        const logoUrl = isValidImageDataUrl(parsed.customLogoDataUrl) ? parsed.customLogoDataUrl : null;
        const logoRes = await persistCustomLogo(logoUrl);
        logoOk = logoRes.ok;
      }

      const profRes = await persistProfileState({ markCustomized: true });
      if (window.LaconioAuth && typeof window.LaconioAuth.updateActiveAccountProfile === 'function') {
        window.LaconioAuth.updateActiveAccountProfile({
          name: state.userProfile.name,
          username: state.userProfile.username,
          email: state.userProfile.email,
          title: state.userProfile.title,
          status: state.userProfile.status,
          initials: state.userProfile.initials,
          avatarType: state.userProfile.avatarType,
          avatarColor: state.userProfile.avatarColor,
          avatarEmojiChar: state.userProfile.avatarEmojiChar,
          avatarEmojiImage: state.userProfile.avatarEmojiImage,
          avatarImageUrl: state.userProfile.avatarImageUrl,
          googleVerified: Boolean(state.userProfile.googleVerified)
        });
      }
      applyUserAppearanceAndLocale();
      if (state.modal && state.modal.type === 'profile') {
        const keepTab = state.modal.activeTab || 'profile';
        openProfileModal(keepTab);
      }
      renderAll();
      if (profRes.ok && logoOk) {
        showToast('Профиль, логотип и настройки импортированы и сохранены', 'success');
      } else {
        showToast('Снимок применён, но браузер ограничил сохранение части данных', 'warning');
      }
      return true;
    } catch (_) {
      showToast('Не удалось прочитать файл снимка (.json)', 'warning');
      return false;
    }
  }

  const hasAuthSubsystem = Boolean(typeof window !== 'undefined' && window.LaconioAuth);
  const initialCustomLogoEnv = hasAuthSubsystem
    ? { dataUrl: null, updatedAt: 0, explicit: false, inIdbOnly: false, compactInLocal: false }
    : readCustomLogoEnvelopeFromLocalStorage();
  const initialSavedProfileState = hasAuthSubsystem ? null : readProfileStateFromLocalStorage();
  const initialLegacyAvatar = hasAuthSubsystem || initialSavedProfileState ? null : loadUserAvatarFromLocalStorage();

  const state = {
    workspace: JSON.parse(JSON.stringify(RAW.workspace || { name: 'Hub Laconio' })),
    roles: JSON.parse(JSON.stringify(RAW.roles || [])),
    users: JSON.parse(JSON.stringify(RAW.users || [])),
    servers: initialServers,
    activeServerId: RAW.defaultServerId || initialServers[0].id,

    aiModelsFlat: flatModelsInit,
    aiFeatureToggles: JSON.parse(JSON.stringify(RAW.aiFeatureToggles || [])),
    discordPermissionDefs: JSON.parse(JSON.stringify(RAW.discordPermissionDefs || [])),
    rolePermissionDefs: JSON.parse(JSON.stringify(RAW.rolePermissionDefs || [])),
    audioDevices: JSON.parse(
      JSON.stringify(
        RAW.audioDevices || {
          inputs: [{ id: 'default-quadcast', label: 'По умолчанию (HyperX QuadCast S)' }],
          outputs: [{ id: 'default-dt770', label: 'По умолчанию (Beyerdynamic DT 770 Pro)' }]
        }
      )
    ),
    spaceIconPresets: JSON.parse(JSON.stringify(RAW.spaceIconPresets || [])),
    spaceColorPresets: JSON.parse(
      JSON.stringify(
        RAW.spaceColorPresets || [
          '#7b68ee', '#3b82f6', '#06b6d4', '#10b981', '#22c55e',
          '#eab308', '#f59e0b', '#f97316', '#ec4899', '#ef4444'
        ]
      )
    ),
    userProfile: Object.assign(
      JSON.parse(
        JSON.stringify(
          RAW.userProfile || {
            name: 'Алексей Волков',
            initials: 'АВ',
            title: 'Основатель и геймдиректор',
            status: 'online',
            avatarColor: '#f59e0b',
            email: 'alexey.volkov@laconio.gg',
            googleVerified: false,
            defaultModelId: 'gemini-4-neon',
            defaultEffort: 'Medium',
            prefs: { notifyAiApproval: true, notifyChatSound: true, compactCards: false, homeGridCols: 4 }
          }
        )
      ),
      initialLegacyAvatar ? extractPersistableAvatarFields(initialLegacyAvatar) : {}
    ),
    customLogoDataUrl: initialCustomLogoEnv.dataUrl,
    _customLogoUpdatedAt: initialCustomLogoEnv.updatedAt,
    _customLogoExplicit: initialCustomLogoEnv.explicit,
    _customLogoInIdbOnly: initialCustomLogoEnv.inIdbOnly,
    _customLogoCompactInLocal: initialCustomLogoEnv.compactInLocal,
    _profileUpdatedAt: 0,
    _profileCustomized: false,
    _oauthSeeded: false,
    _profileHeavyInIdb: false,
    _editedUserIds: new Set(),

    // Theme & Navigation
    theme: loadThemePreference(),
    activeRoleId: 'owner',
    activeUserId: null, // Optional specific simulated user override (e.g. newly registered user)
    specialView: 'home', // 'home' | null | 'tasks-hub' | 'server-analytics' | 'obsidian-graph' | 'boards-hub' | 'studio-hub' | 'chat-hub' | 'tickets-hub' | 'finance-hub'
    tasksScope: null,
    activeBranchId: 'b-dev-board',
    expandedSpaceId: 'dev',
    collapsedFolders: new Set(),
    collapsedListGroups: new Set(),
    expandedListTaskIds: new Set(),
    showLockedItems: true,

    // App Window State & Floating Test Module Windows (v0.19.0)
    appWindowMode: null, // null | 'minimized' | 'closed' | 'exited'
    moduleWindow: null, // null | { id: 'tickets-hub' | 'finance-hub', minimized: boolean }
    _mountedCanvasModule: null,
    _mountedWindowModule: null,

    // Popovers, Desktop Menu Bar, Navigation History & Quick Switcher
    openPopover: null,
    openMenuBarId: null,
    railExpanded: loadRailExpandedPreference(),
    spacesPanelOpen: loadSpacesPanelPreference(),
    navHistory: [],
    navHistoryIdx: -1,
    isRestoringHistory: false,
    lastEditableFocusEl: null,
    openModelFlyoutId: null,
    searchOpen: false,
    searchCategory: 'all', // 'all' | 'channels' | 'tasks' | 'wiki' | 'people' | 'actions'
    searchMode: '', // '' | '#' | '@' | '>'
    searchQuery: '',
    searchActiveIndex: 0,

    // Dev / AI / KB Filters
    devViewMode: 'board',
    devFilter: 'all',
    globalSearch: '',
    aiTopicFilter: 'all',
    aiModelFilter: 'all',
    kbCategoryFilter: 'all',
    activeKbArticleId: 'kb-factories',

    // Server Analytics state
    consoleFilter: 'all', // 'all' | 'warn' | 'mcp' | 'git'
    serverAnalyticsSubView: 'overview', // 'overview' | 'players'

    // Multi-Channel Text & Voice Chat Hub state
    chatHubMode: loadChatHubModePreference(), // 'dms' | 'servers'
    activeChatSpaceId: null,
    activeChannelId: null,
    lastActiveServerChannelId: null,
    activeVoiceChannelId: null,
    dmThreads: {},
    activeDmUserId: null,
    lastActiveDmId: null,
    chatDmSearch: '',
    dmNewPickerOpen: false,
    voiceSeconds: 0,
    voiceMuted: false,
    voiceDeafened: false,
    voiceScreenShare: false,
    chatMembersOpen: typeof window !== 'undefined' ? window.innerWidth >= 1180 : true,
    collapsedChannelCategories: {},

    // Obsidian Graph state
    obsMode: 'graph', // 'graph' | 'focus' | 'tree'
    obsDarkCanvas: true,
    obsTheme: null, // null (follows global theme) | 'light' | 'dark'
    obsLayer: 'all', // 'all' | 'tasks' | 'wiki' | 'impact'
    obsSearch: '',
    obsSelectedNodeId: 'kb-factories',
    obsPinnedNodeId: null,
    obsPinnedEdge: null,
    obsIsolatePinned: false,
    obsShowSubtasks: false,
    obsHoveredNodeId: null,
    obsInspectorOpen: false,
    obsZoom: 1,
    obsPanX: 0,
    obsPanY: 0,
    obsCollapsedTasks: new Set(),
    obsExpandedTasks: new Set(),
    obsCollapsedSections: new Set(),

    // Right Drawer & Antigravity Model state + Responsive Shell state
    rightPanelOpen: false,
    mobileNavOpen: false,
    mobileSearchOpen: false,
    mobileChatChannelsOpen: false,
    mobileObsTreeOpen: false,
    rightTab: 'agent',
    activeModelId: 'gemini-4-neon',
    activeEffort: 'Medium',
    agentBusy: false,
    googleAuthLoading: false,

    modal: null,
    contextMenu: null,
    micTestActive: false,
    pttListening: false
  };

  // Ensure voiceSettings & chatSettings always exist on userProfile
  state.userProfile.username = state.userProfile.username || 'username1';
  state.userProfile.voiceSettings = Object.assign(
    {
      inputDevice: 'default-quadcast',
      outputDevice: 'default-dt770',
      inputVolume: 100,
      outputVolume: 100,
      inputMode: 'vad',
      pttKey: 'KeyV',
      pttDelayMs: 200,
      sensitivityDb: -54,
      autoSensitivity: true,
      noiseSuppression: 'krisp',
      echoCancellation: true,
      autoGainControl: true,
      bitrateKbps: 96,
      confirmDisconnect: false
    },
    state.userProfile.voiceSettings || {}
  );
  const initialSavedDensity = loadDisplayDensityPreference();
  state.userProfile.chatSettings = Object.assign(
    {
      displayDensity: initialSavedDensity === 'compact' ? 'compact' : 'cozy',
      showEmbeds: true,
      enterToSend: true,
      notifyLevel: 'mentions',
      voiceSounds: true
    },
    state.userProfile.chatSettings || {}
  );
  if (window.localStorage && window.localStorage.getItem(DENSITY_STORAGE_KEY)) {
    state.userProfile.chatSettings.displayDensity = initialSavedDensity === 'compact' ? 'compact' : 'cozy';
  }

  // Synchronously hydrate saved full profile, users, nicknames & space logos before first render
  if (initialSavedProfileState) {
    applyProfileStatePayload(initialSavedProfileState);
  } else {
    syncPrimaryUserRecord();
  }

  // =========================================================================
  // Constants, Icons & Provider SVG Logos
  // =========================================================================

  const ACCESS_LABELS = {
    edit: 'Редактирование',
    comment: 'Комментарии',
    view: 'Только просмотр',
    none: 'Нет доступа'
  };

  const ACCESS_ORDER = { none: 0, view: 1, comment: 2, edit: 3 };
  const PRIORITY_LABELS = { critical: 'Критично', high: 'Высокий', medium: 'Средний', low: 'Низкий' };

  const USER_STATUS_META = {
    online: { label: 'Онлайн', cls: 'st-online' },
    dev: { label: 'В разработке', cls: 'st-dev' },
    dnd: { label: 'Не беспокоить', cls: 'st-dnd' },
    offline: { label: 'Офлайн', cls: 'st-offline' }
  };

  const STATUS_COLUMNS = [
    { id: 'backlog', title: 'Бэклог', color: '#87909e' },
    { id: 'in_progress', title: 'В работе', color: '#3b82f6' },
    { id: 'ai_review', title: 'На проверке (от ИИ)', color: '#f59e0b', subtitle: 'Закрывает только разработчик' },
    { id: 'done', title: 'Готово', color: '#22c55e' }
  ];

  const LIST_STATUS_ORDER = ['ai_review', 'in_progress', 'backlog', 'done'];
  const SWATCH_COLORS_6 = ['#f59e0b', '#7b68ee', '#3b82f6', '#10b981', '#ec4899', '#ef4444'];

  const APPLE_SHEET = window.APPLE_EMOJI_SHEET || {
    url32: 'https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.1.2/img/apple/sheets-256/32.png',
    img64Base: 'https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.1.2/img/apple/64/',
    size: 2108,
    cell: 34
  };
  const APPLE_CATEGORIES = window.APPLE_EMOJI_CATEGORIES || [
    { id: 'Popular', label: 'Популярные' },
    { id: 'Smileys & Emotion', label: 'Смайлы' },
    { id: 'People & Body', label: 'Люди' },
    { id: 'Animals & Nature', label: 'Природа' },
    { id: 'Food & Drink', label: 'Еда' },
    { id: 'Activities', label: 'Игры и спорт' },
    { id: 'Travel & Places', label: 'Места' },
    { id: 'Objects', label: 'Предметы' },
    { id: 'Symbols', label: 'Символы' },
    { id: 'Flags', label: 'Флаги' }
  ];
  const APPLE_EMOJIS = Array.isArray(window.APPLE_EMOJIS) ? window.APPLE_EMOJIS : [];
  const POPULAR_EMOJI_CHARS = [
    '🔥', '⚔️', '🛡️', '💎', '🚀', '💡', '👑', '🎮', '⚙️', '📘',
    '🧪', '🗺️', '💰', '🏆', '⚡', '🎯', '🤖', '🐉', '🏰', '🍺',
    '💣', '🧭', '🔧', '🎨', '💬', '📢', '🔔', '🔒', '⭐', '❤️',
    '💀', '🍀', '🌍', '📦', '🧠', '🛠️', '🎉', '✨', '🪙', '🪄'
  ];
  let appleSheetAvailable = true;
  (function probeAppleSheet() {
    if (!APPLE_SHEET.url32) { appleSheetAvailable = false; return; }
    const img = new Image();
    img.onerror = () => {
      appleSheetAvailable = false;
      if (state.modal && state.modal.type === 'space' && state.modal.draftIconTab === 'emoji') {
        renderSpaceEmojiGridOnly();
      }
    };
    img.src = APPLE_SHEET.url32;
  })();

  function getPopularAppleEmojis() {
    if (!APPLE_EMOJIS.length) {
      return POPULAR_EMOJI_CHARS.map((ch) => [ch, ch, 'Popular', 0, 0, '', '']);
    }
    const popImgs = Array.isArray(window.APPLE_POPULAR_IMAGES) ? window.APPLE_POPULAR_IMAGES : [];
    if (popImgs.length) {
      const byImg = new Map();
      for (const row of APPLE_EMOJIS) byImg.set(row[5], row);
      const out = [];
      for (const img of popImgs) {
        const hit = byImg.get(img);
        if (hit) out.push(hit);
      }
      if (out.length) return out;
    }
    const byChar = new Map();
    for (const row of APPLE_EMOJIS) byChar.set(row[0], row);
    const out = [];
    for (const ch of POPULAR_EMOJI_CHARS) {
      const exact = byChar.get(ch) || byChar.get(ch.replace(/\uFE0F/g, ''));
      if (exact) out.push(exact);
    }
    return out.length ? out : APPLE_EMOJIS.slice(0, 48);
  }

  function filterAppleEmojis(catId, query) {
    const q = String(query || '').trim().toLowerCase();
    if (q) {
      const matches = [];
      for (let i = 0; i < APPLE_EMOJIS.length; i++) {
        const row = APPLE_EMOJIS[i];
        const hay = `${row[0]} ${row[1] || ''} ${row[6] || ''}`;
        if (hay.includes(q)) {
          matches.push(row);
          if (matches.length >= 240) break;
        }
      }
      return matches;
    }
    if (catId === 'Popular') return getPopularAppleEmojis();
    return APPLE_EMOJIS.filter((row) => row[2] === catId);
  }

  function findAppleEmojiRow(char, imgName) {
    if (!APPLE_EMOJIS.length) return null;
    if (imgName) {
      const byImg = APPLE_EMOJIS.find((r) => r[5] === imgName);
      if (byImg) return byImg;
    }
    if (char) {
      return APPLE_EMOJIS.find((r) => r[0] === char) || APPLE_EMOJIS.find((r) => r[0].replace(/\uFE0F/g, '') === String(char).replace(/\uFE0F/g, '')) || null;
    }
    return null;
  }

  function renderAvatarCircleHtml(user, opts) {
    const o = opts || {};
    const u = user || {};
    const bg = o.bgColor || u.avatarColor || '#7b68ee';
    const cls = `avatar-circle${o.sm ? ' sm' : ''}${u.isAI ? ' ai-avatar' : ''}${o.extraClass ? ` ${o.extraClass}` : ''}`;
    const sizeStyles = o.sizePx ? `width:${o.sizePx}px;height:${o.sizePx}px;font-size:${o.fontSizePx || Math.max(9, Math.round(o.sizePx * 0.34))}px;` : '';
    const styleStr = `${sizeStyles}background:${esc(bg)};${o.styleExtra || ''}`;
    const type = u.avatarType || (u.avatarImageUrl ? 'image' : u.avatarEmojiChar || u.avatarEmojiImage ? 'emoji' : 'initials');

    let inner = esc(u.initials || computeInitials(u.name || '?'));
    if (type === 'image' && u.avatarImageUrl) {
      inner = `<img class="avatar-circle-img" src="${esc(u.avatarImageUrl)}" alt="" />`;
    } else if (type === 'emoji' && (u.avatarEmojiChar || u.avatarEmojiImage)) {
      const row = findAppleEmojiRow(u.avatarEmojiChar, u.avatarEmojiImage);
      if (appleSheetAvailable && APPLE_SHEET.url32 && row && row[5]) {
        const px = (row[3] * 100) / 63;
        const py = (row[4] * 100) / 63;
        inner = `<span class="avatar-emoji-sprite" style="background-image:url('${esc(APPLE_SHEET.url32)}');background-size:6400% 6400%;background-position:${px.toFixed(4)}% ${py.toFixed(4)}%" aria-hidden="true"></span>`;
      } else {
        inner = `<span class="avatar-emoji-native">${esc(u.avatarEmojiChar || '🙂')}</span>`;
      }
    }
    return `<span class="${cls}" style="${styleStr}"${o.attrs ? ` ${o.attrs}` : ''}>${inner}</span>`;
  }

  function renderAppleEmojiSpriteHtml(row) {
    const char = row[0];
    const sheetX = row[3];
    const sheetY = row[4];
    if (appleSheetAvailable && APPLE_SHEET.url32 && row[5]) {
      const x = sheetX * APPLE_SHEET.cell + 1;
      const y = sheetY * APPLE_SHEET.cell + 1;
      return `<span class="sp-emoji-sprite" style="background-image:url('${esc(APPLE_SHEET.url32)}');background-size:${APPLE_SHEET.size}px ${APPLE_SHEET.size}px;background-position:-${x}px -${y}px" aria-hidden="true"></span>`;
    }
    return `<span class="sp-emoji-native">${esc(char)}</span>`;
  }

  const OBS_TYPE_COLORS = {
    'kb-mech': '#10b981',
    'kb-doc': '#f59e0b',
    task: '#7b68ee',
    subtask: '#818cf8',
    concept: '#ec4899',
    ai: '#38bdf8'
  };

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatInlineMd(text) {
    let html = esc(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong style="color:var(--text-primary)">$1</strong>')
      .replace(
        /`([^`]+)`/g,
        '<code class="mono" style="background:var(--bg-subtle);padding:1px 4px;border-radius:4px;font-size:11.5px;color:var(--cu-purple-text)">$1</code>'
      );
    // Highlight clickable @username mentions matching known users / AI agents
    html = html.replace(/(^|[\s(])@([a-zA-Z0-9._-]{2,24})/g, (full, pre, handle) => {
      const lower = handle.toLowerCase();
      const matched =
        (state.userProfile.username && state.userProfile.username.toLowerCase() === lower
          ? getUser('u-alexey')
          : state.users.find((u) => (u.username || '').toLowerCase() === lower));
      if (!matched) return full;
      return `${pre}<button type="button" class="mention-chip" data-open-user-profile="${esc(matched.id)}" data-user-hover="${esc(matched.id)}" data-stop-card-click="1">@${esc(matched.username)}</button>`;
    });
    return html;
  }

  function formatAgentMd(text) {
    const raw = String(text || '');
    if (raw.indexOf('\n') === -1) return formatInlineMd(raw);
    const lines = raw.split(/\r?\n/);
    const out = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        out.push('<div style="height:4px"></div>');
      } else if (/^###\s+/.test(trimmed)) {
        out.push(`<div style="font-size:12px;font-weight:700;color:var(--text-primary);margin:4px 0 2px">${formatInlineMd(trimmed.replace(/^###\s+/, ''))}</div>`);
      } else if (/^##\s+/.test(trimmed)) {
        out.push(`<div style="font-size:12.5px;font-weight:700;color:var(--text-primary);margin:5px 0 2px">${formatInlineMd(trimmed.replace(/^##\s+/, ''))}</div>`);
      } else if (/^[-*•]\s+/.test(trimmed)) {
        out.push(`<div style="padding-left:10px;position:relative;margin:1px 0"><span style="position:absolute;left:0;color:var(--text-muted)">•</span>${formatInlineMd(trimmed.replace(/^[-*•]\s+/, ''))}</div>`);
      } else {
        out.push(`<div style="margin:1px 0">${formatInlineMd(trimmed)}</div>`);
      }
    }
    return out.join('');
  }

  function getNextFreeUsername(usersList) {
    const taken = new Set();
    if (state.userProfile && state.userProfile.username) {
      taken.add(String(state.userProfile.username).toLowerCase());
    }
    for (const u of usersList || state.users || []) {
      if (u && u.username) taken.add(String(u.username).toLowerCase());
    }
    let n = 1;
    while (taken.has(`username${n}`)) n += 1;
    return `username${n}`;
  }

  function isUsernameValidFormat(val) {
    return /^[a-zA-Z0-9._-]{2,24}$/.test(String(val || ''));
  }

  function isUsernameTaken(val, excludeUserId) {
    const lower = String(val || '').trim().toLowerCase();
    if (!lower) return false;
    if (excludeUserId !== 'u-alexey' && state.userProfile.username && state.userProfile.username.toLowerCase() === lower) {
      return true;
    }
    return (state.users || []).some((u) => u.id !== excludeUserId && String(u.username || '').toLowerCase() === lower);
  }

  function generateRandomHandle() {
    const stems = ['dog', 'wolf', 'craft', 'pixel', 'nova', 'forge', 'spark', 'koda', 'lynx', 'iron'];
    for (let i = 0; i < 30; i++) {
      const cand = `${stems[Math.floor(Math.random() * stems.length)]}${Math.floor(100 + Math.random() * 899)}`;
      if (!isUsernameTaken(cand, null)) return cand;
    }
    return getNextFreeUsername(state.users);
  }

  function getChannelDisplayName(user, ch) {
    if (!user) return 'Участник';
    if (ch && ch.memberNicknames && ch.memberNicknames[user.id]) {
      return ch.memberNicknames[user.id];
    }
    return user.name;
  }

  function canChangeChannelNickname(ch, targetUserId) {
    if (!ch) return false;
    const actor = getCurrentSimUser();
    const actorRole = getRole(state.activeRoleId);
    if (targetUserId === actor.id) {
      return hasChannelPerm(ch, 'changeNickname', state.activeRoleId, actor.id);
    }
    if (!hasChannelPerm(ch, 'manageNicknames', state.activeRoleId, actor.id)) return false;
    if (actorRole && actorRole.isOwner) return true;
    const targetUser = getUser(targetUserId);
    const targetRole = getRole(targetUser.roleId);
    return ((actorRole && actorRole.rank) || 0) > ((targetRole && targetRole.rank) || 0);
  }

  function computeInitials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function getActiveServer() {
    return state.servers.find((s) => s.id === state.activeServerId) || state.servers[0];
  }

  function getActiveModel() {
    return state.aiModelsFlat.find((m) => m.id === state.activeModelId) || state.aiModelsFlat[0];
  }

  function getModelClass(modelName) {
    const lower = String(modelName || '').toLowerCase();
    if (lower.includes('claude')) return 'claude';
    if (lower.includes('gpt')) return 'gpt';
    return 'gemini';
  }

  function shortModelLabel(modelName) {
    const s = String(modelName || '');
    if (s.includes('Antigravity')) return 'Antigravity';
    if (s.includes('Claude Sonnet')) return 'Sonnet 5.5';
    if (s.includes('Claude Opus')) return 'Opus 5.5';
    if (s.includes('Gemini 4 Neon')) return 'Gemini Neon';
    if (s.includes('Gemini 4 Carbon')) return 'Gemini Carbon';
    if (s.includes('Gemini 4 Hydrogen')) return 'Gemini Hydro';
    if (s.includes('Orchestrator')) return 'Orchestrator';
    return s;
  }

  // Authentic Crisp Inline SVG Logos for AI Providers
  function providerLogoSvg(provider, size) {
    const s = size || 15;
    if (provider === 'antigravity') {
      // Geometric Delta Prism A
      return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <defs><linearGradient id="agLg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#7b68ee"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient></defs>
        <path d="M12 2.5L21 19.5H16.2L12 11.2L7.8 19.5H3L12 2.5Z" fill="url(#agLg)"/>
        <polygon points="12,14.5 14.8,19.5 9.2,19.5" fill="#ec4899"/>
      </svg>`;
    }
    if (provider === 'gemini') {
      // Iconic 4-point Gemini sparkle
      return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <defs><linearGradient id="gmLg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3b82f6"/><stop offset="55%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#06b6d4"/></linearGradient></defs>
        <path d="M12 2C12.7 7.6 16.4 11.3 22 12C16.4 12.7 12.7 16.4 12 22C11.3 16.4 7.6 12.7 2 12C7.6 11.3 11.3 7.6 12 2Z" fill="url(#gmLg)"/>
      </svg>`;
    }
    if (provider === 'claude') {
      // Anthropic / Claude sunburst rays
      return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
        <line x1="12" y1="2.5" x2="12" y2="21.5"/>
        <line x1="2.5" y1="12" x2="21.5" y2="12"/>
        <line x1="5.2" y1="5.2" x2="18.8" y2="18.8"/>
        <line x1="18.8" y1="5.2" x2="5.2" y2="18.8"/>
        <circle cx="12" cy="12" r="2.2" fill="#d97706"/>
      </svg>`;
    }
    // OpenAI / GPT hexagonal rosette
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true">
      <polygon points="12,2.5 20,7 20,17 12,21.5 4,17 4,7"/>
      <circle cx="12" cy="12" r="3.4"/>
      <line x1="12" y1="2.5" x2="12" y2="8.6"/>
      <line x1="20" y1="17" x2="15" y2="13.8"/>
      <line x1="4" y1="17" x2="9" y2="13.8"/>
    </svg>`;
  }

  // Full 20+ Hub Laconio Minimal Monochrome SVG Icon Library
  function iconSvg(name, size) {
    const s = size || 14;
    const base = `width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
    const map = {
      // Core UI + 20 Space Icon Presets
      lightbulb: `<svg ${base}><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>`,
      code: `<svg ${base}><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
      terminal: `<svg ${base}><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`,
      book: `<svg ${base}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
      shield: `<svg ${base}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
      palette: `<svg ${base}><circle cx="13.5" cy="6.5" r=".6"/><circle cx="17.5" cy="10.5" r=".6"/><circle cx="8.5" cy="7.5" r=".6"/><circle cx="6.5" cy="12.5" r=".6"/><path d="M12 2a10 10 0 1 0 0 20c1.4 0 2-.9 2-1.8 0-.5-.2-.9-.5-1.3-.3-.4-.4-.8-.4-1.2a1.7 1.7 0 0 1 1.7-1.7h2c3 0 5.2-2.4 5.2-5.4C22 6 17.5 2 12 2z"/></svg>`,
      flame: `<svg ${base}><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.1.4-2.3 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`,
      cpu: `<svg ${base}><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></svg>`,
      rocket: `<svg ${base}><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/></svg>`,
      star: `<svg ${base}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
      crown: `<svg ${base}><path d="M2 18h20l-2-11-5 5-3-7-3 7-5-5-2 11z"/></svg>`,
      bug: `<svg ${base}><rect x="8" y="6" width="8" height="14" rx="4"/><path d="M19 7l-3 2"/><path d="M5 7l3 2"/><path d="M19 19l-3-2"/><path d="M5 19l3-2"/><path d="M20 13h-4"/><path d="M4 13h4"/><path d="M10 4l1 2"/><path d="M14 4l-1 2"/></svg>`,
      server: `<svg ${base}><rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><line x1="6" y1="6.5" x2="6.01" y2="6.5"/><line x1="6" y1="17.5" x2="6.01" y2="17.5"/></svg>`,
      trophy: `<svg ${base}><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
      map: `<svg ${base}><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>`,
      lock: `<svg ${base}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
      bolt: `<svg ${base}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
      compass: `<svg ${base}><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`,
      wrench: `<svg ${base}><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
      layers: `<svg ${base}><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
      sparkles: `<svg ${base}><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>`,
      activity: `<svg ${base}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
      network: `<svg ${base}><circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><line x1="10.7" y1="7.2" x2="6.3" y2="15.8"/><line x1="13.3" y1="7.2" x2="17.7" y2="15.8"/><line x1="7.5" y1="18" x2="16.5" y2="18"/></svg>`,
      boards: `<svg ${base}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="8.5" y="14" width="7" height="7" rx="1.5"/><path d="M10 6.5h4"/><path d="M6.5 10v1.5A2.5 2.5 0 0 0 9 14h.5"/><path d="M17.5 10v1.5A2.5 2.5 0 0 1 15 14h-.5"/></svg>`,
      studio: `<svg ${base}><path d="M12 2 3 7l9 5 9-5-9-5Z"/><path d="M3 7v10l9 5 9-5V7"/><path d="M12 12v10"/></svg>`,
      kanban: `<svg ${base}><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg>`,
      list: `<svg ${base}><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>`,
      plug: `<svg ${base}><path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/></svg>`,
      message: `<svg ${base}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
      cog: `<svg ${base}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
      calendar: `<svg ${base}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
      chevron: `<svg ${base}><polyline points="6 9 12 15 18 9"/></svg>`,
      'chevron-left': `<svg ${base}><polyline points="15 18 9 12 15 6"/></svg>`,
      'chevron-right': `<svg ${base}><polyline points="9 18 15 12 9 6"/></svg>`,
      volume: `<svg ${base}><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
      mic: `<svg ${base}><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`,
      headphones: `<svg ${base}><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>`,
      monitor: `<svg ${base}><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
      users: `<svg ${base}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
      hash: `<svg ${base}><line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/></svg>`,
      folder: `<svg ${base}><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
      home: `<svg ${base}><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9 21v-6h6v6"/></svg>`,
      database: `<svg ${base}><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>`,
      globe: `<svg ${base}><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
      sword: `<svg ${base}><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" y1="19" x2="19" y2="13"/><line x1="16" y1="16" x2="20" y2="20"/><line x1="19" y1="21" x2="21" y2="19"/></svg>`,
      hammer: `<svg ${base}><path d="M15 12l-8.5 8.5a2.12 2.12 0 0 1-3-3L12 9"/><path d="M17.64 15L22 10.64"/><path d="M20.91 11.7l-1.25-1.25c-.6-.6-.93-1.4-.93-2.25V7.86c0-.55-.45-1-1-1H14.5c-.85 0-1.65-.33-2.25-.93L11 4.71a2.12 2.12 0 0 0-3 0l-1.5 1.5"/></svg>`,
      flask: `<svg ${base}><path d="M9 3h6"/><path d="M10 3v6.5L4.5 19a2 2 0 0 0 1.7 3h11.6a2 2 0 0 0 1.7-3L14 9.5V3"/><line x1="7.5" y1="15" x2="16.5" y2="15"/></svg>`,
      bell: `<svg ${base}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
      megaphone: `<svg ${base}><path d="M3 11v2a1 1 0 0 0 1 1h2l4 5h2l-2-5h3l7 4V6l-7 4H4a1 1 0 0 0-1 1z"/></svg>`,
      video: `<svg ${base}><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>`,
      camera: `<svg ${base}><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
      gamepad: `<svg ${base}><rect x="2" y="6" width="20" height="12" rx="4"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15.5" cy="11" r=".8" fill="currentColor"/><circle cx="17.5" cy="13" r=".8" fill="currentColor"/></svg>`,
      puzzle: `<svg ${base}><path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.5 2.5 0 1 0-3.214 3.214c.446.166.855.497.925.968a.98.98 0 0 1-.276.837l-1.61 1.61a2.4 2.4 0 0 1-1.705.707 2.4 2.4 0 0 1-1.704-.706l-1.568-1.568a1.03 1.03 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.03 1.03 0 0 0-.289-.877l-1.568-1.568A2.4 2.4 0 0 1 2 12c0-.617.236-1.234.706-1.704L4.317 8.685a.98.98 0 0 1 .837-.276c.47.07.802.48.968.925a2.5 2.5 0 1 0 3.214-3.214c-.446-.166-.855-.497-.925-.968a.98.98 0 0 1 .276-.837l1.61-1.61a2.4 2.4 0 0 1 3.409 0l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02z"/></svg>`,
      target: `<svg ${base}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
      clock: `<svg ${base}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
      chart: `<svg ${base}><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
      coins: `<svg ${base}><circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="M16.71 13.88l.7.71-2.82 2.82"/></svg>`,
      gem: `<svg ${base}><polygon points="6 3 18 3 22 9 12 22 2 9 6 3"/><line x1="2" y1="9" x2="22" y2="9"/><polyline points="12 22 8 9 12 3 16 9 12 22"/></svg>`,
      key: `<svg ${base}><circle cx="7.5" cy="15.5" r="5.5"/><path d="M21 2l-9.6 9.6"/><path d="M15.5 7.5l3 3L22 7l-3-3"/></svg>`,
      eye: `<svg ${base}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
      heart: `<svg ${base}><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
      bot: `<svg ${base}><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8.01" y2="16"/><line x1="16" y1="16" x2="16.01" y2="16"/></svg>`,
      tag: `<svg ${base}><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>`,
      bookmark: `<svg ${base}><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
      cloud: `<svg ${base}><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>`,
      inbox: `<svg ${base}><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>`,
      search: `<svg ${base}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
      check: `<svg ${base}><polyline points="20 6 9 17 4 12"/></svg>`,
      plus: `<svg ${base}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
      edit: `<svg ${base}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
      flag: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>`,
      close: `<svg ${base}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
      sun: `<svg ${base}><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`,
      moon: `<svg ${base}><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`,
      pin: `<svg ${base}><line x1="12" y1="17" x2="12" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/></svg>`,
      'mic-off': `<svg ${base}><line x1="1" y1="1" x2="23" y2="23"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`,
      'headphones-off': `<svg ${base}><path d="M3 18v-6a9 9 0 0 1 14.7-7M21 12v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/><line x1="2" y1="2" x2="22" y2="22"/></svg>`,
      clipboard: `<svg ${base}><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>`,
      'check-square': `<svg ${base}><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
      'square-check': `<svg ${base}><rect x="3" y="3" width="18" height="18" rx="3"/><path d="m9 12 2 2 4-4"/></svg>`,
      smartphone: `<svg ${base}><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>`,
      refresh: `<svg ${base}><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>`,
      shuffle: `<svg ${base}><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>`,
      trash: `<svg ${base}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
      stop: `<svg ${base}><rect x="6" y="6" width="12" height="12" rx="2"/></svg>`,
      minus: `<svg ${base}><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
      'arrow-right': `<svg ${base}><polyline points="9 18 15 12 9 6"/></svg>`,
      'log-out': `<svg ${base}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
      languages: `<svg ${base}><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>`,
      'user-plus': `<svg ${base}><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>`,
      send: `<svg ${base}><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
      ticket: `<svg ${base}><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/></svg>`,
      wallet: `<svg ${base}><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>`,
      'external-link': `<svg ${base}><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>`,
      maximize: `<svg ${base}><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
      'panel-left': `<svg ${base}><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>`,
      'help-circle': `<svg ${base}><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
      github: `<svg ${base}><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>`,
      google: `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.9-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24z"/><path fill="#FBBC05" d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10 0 12s.4 3.8 1.2 5.4l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.6l4 3.1c.9-2.9 3.6-4.9 6.8-4.9z"/></svg>`
    };
    return map[name] || map.folder;
  }

  function swarmBeeIconHtml(size = 15) {
    const s = Number(size) || 15;
    return `<img src="./swarm-bee.svg?v=0.38.2" class="cu-swarm-bee-ico" width="${s}" height="${s}" alt="" aria-hidden="true" />`;
  }

  function colorIconSvg(name, size, tone) {
    return `<span class="ui-ico ui-ico-${esc(tone || 'slate')}">${iconSvg(name, size)}</span>`;
  }

  function renderSpaceAvatarHtml(space, sizePx) {
    const sz = sizePx || 20;
    const color = space.color || '#7b68ee';
    const iconType = space.iconType || (space.iconValue ? 'icon' : 'letter');
    const style = `background:${esc(color)};width:${sz}px;height:${sz}px;font-size:${Math.round(sz * 0.54)}px`;

    if (iconType === 'image' && space.imageDataUrl) {
      return `<span class="cu-space-avatar" style="${style}"><img src="${esc(space.imageDataUrl)}" alt="" /></span>`;
    }
    if (iconType === 'emoji' && (space.emojiImage || space.emojiChar)) {
      const tintStyle = `background:${esc(color)}22;border:1px solid ${esc(color)}55;width:${sz}px;height:${sz}px;font-size:${Math.round(sz * 0.62)}px`;
      if (space.emojiImage && APPLE_SHEET.img64Base) {
        const imgUrl = `${APPLE_SHEET.img64Base}${space.emojiImage}`;
        return `<span class="cu-space-avatar is-emoji-avatar" style="${tintStyle}"><img src="${esc(imgUrl)}" alt="${esc(space.emojiChar || '')}" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline';" /><span class="sp-emoji-fallback" style="display:none">${esc(space.emojiChar || '✨')}</span></span>`;
      }
      return `<span class="cu-space-avatar is-emoji-avatar" style="${tintStyle}"><span class="sp-emoji-fallback">${esc(space.emojiChar || '✨')}</span></span>`;
    }
    if (iconType === 'icon' && space.iconValue) {
      return `<span class="cu-space-avatar" style="${style}">${iconSvg(space.iconValue === 'kanban' ? 'square-check' : space.iconValue, Math.round(sz * 0.62))}</span>`;
    }
    const letter = space.shortLetter || (space.name ? space.name.trim()[0].toUpperCase() : 'S');
    return `<span class="cu-space-avatar" style="${style}">${esc(letter)}</span>`;
  }

  function priorityFlagHtml(priority, showLabel) {
    const lbl = PRIORITY_LABELS[priority] || priority;
    return `<span class="cu-flag cu-flag-${esc(priority)}" title="Приоритет: ${esc(lbl)}">${iconSvg('flag', 12)}${showLabel ? `<span>${esc(lbl)}</span>` : ''}</span>`;
  }

  function getRole(roleId) {
    return state.roles.find((r) => r.id === roleId) || state.roles[0];
  }

  function getSortedRoles() {
    return state.roles.slice().sort((a, b) => (b.rank || 0) - (a.rank || 0));
  }

  function hasRolePerm(roleId, permId) {
    const r = getRole(roleId || state.activeRoleId);
    if (!r) return false;
    if (r.isOwner || (r.perms && r.perms.admin)) return true;
    return Boolean(r.perms && r.perms[permId]);
  }

  function canUseAiAgent(roleId) {
    return hasRolePerm(roleId || state.activeRoleId, 'aiAgentAccess');
  }

  function getUserRoles(user) {
    if (!user) return [];
    const ids = [user.roleId, ...(user.extraRoleIds || [])].filter(Boolean);
    const seen = new Set();
    const out = [];
    for (const id of ids) {
      if (seen.has(id)) continue;
      seen.add(id);
      const r = state.roles.find((x) => x.id === id);
      if (r) out.push(r);
    }
    return out.sort((a, b) => (b.rank || 0) - (a.rank || 0));
  }

  function getUsersWithRole(roleId) {
    return state.users
      .filter((u) => !u.isAI && (u.roleId === roleId || (u.extraRoleIds || []).includes(roleId)))
      .map((u) => (u.id === 'u-alexey' ? getUser('u-alexey') : u));
  }

  function formatUserOptionLabel(user) {
    if (!user) return '';
    const sameNameCount = state.users.filter((x) => !x.isAI && x.name === user.name).length;
    return sameNameCount > 1 ? `${user.name} · @${user.username || 'user'}` : user.name;
  }

  function renderUserRolesDropdownHtml(user, opts) {
    const o = opts || {};
    const roles = getUserRoles(user);
    const isOpen = Boolean(o.isOpen);
    const dotsHtml = roles
      .slice(0, 4)
      .map((r) => `<span style="background:${esc(r.color || '#7b68ee')}"></span>`)
      .join('');
    const listHtml = roles.length
      ? roles
          .map(
            (r) => `
              <div class="uhc-role-item">
                <span class="role-dot" style="background:${esc(r.color || '#7b68ee')};margin-top:4px;flex-shrink:0"></span>
                <div style="min-width:0;flex:1">
                  <div class="uhc-role-item-name">
                    <span>${esc(r.name)}</span>
                    <span class="uhc-role-item-rank">Ранг ${r.rank || 0}</span>
                  </div>
                  ${r.description ? `<div class="uhc-role-item-desc">${esc(r.description)}</div>` : ''}
                </div>
              </div>
            `
          )
          .join('')
      : `<div style="font-size:11.5px;color:var(--text-muted);padding:6px">Роли не назначены</div>`;

    return `
      <div class="uhc-roles-dropdown ${isOpen ? 'open' : ''}">
        <button type="button" class="uhc-roles-trigger" data-uhc-roles-toggle="1" aria-expanded="${isOpen ? 'true' : 'false'}" title="Показать выданные роли">
          <span class="uhc-roles-dots">${dotsHtml}</span>
          <span>Роли (${roles.length})</span>
          <span style="display:inline-flex;opacity:0.75">${iconSvg('chevron', 11)}</span>
        </button>
        <div class="uhc-roles-menu" role="menu">
          <div class="uhc-roles-menu-title">${user.isAI ? 'Роль и специализация' : 'Выданные роли'}</div>
          ${listHtml}
        </div>
      </div>
    `;
  }

  const userHoverState = {
    open: false,
    userId: null,
    channelId: null,
    pinned: false,
    rolesOpen: false,
    openTimer: null,
    closeTimer: null
  };

  function getOrCreateUserHoverCard() {
    let el = document.getElementById('user-hover-card');
    if (!el) {
      el = document.createElement('div');
      el.id = 'user-hover-card';
      el.className = 'user-hover-card hidden';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-label', 'Краткая карточка участника');
      document.body.appendChild(el);
    }
    return el;
  }

  function clearUserHoverTimers() {
    if (userHoverState.openTimer) { clearTimeout(userHoverState.openTimer); userHoverState.openTimer = null; }
    if (userHoverState.closeTimer) { clearTimeout(userHoverState.closeTimer); userHoverState.closeTimer = null; }
  }

  function closeUserHoverCard() {
    clearUserHoverTimers();
    userHoverState.open = false;
    userHoverState.userId = null;
    userHoverState.channelId = null;
    userHoverState.pinned = false;
    userHoverState.rolesOpen = false;
    const card = document.getElementById('user-hover-card');
    if (card) {
      card.classList.add('hidden');
      card.innerHTML = '';
    }
  }

  function openUserHoverCard(userId, channelId, anchorPos, opts) {
    if (!userId) return;
    const srv = getActiveServer();
    const user = getUser(userId);
    if (!user) return;
    const o = opts || {};
    const primaryRole = getRole(user.roleId);
    const foundCh = channelId ? findAnyChannel(srv, channelId) : null;
    const ch = foundCh ? foundCh.channel : null;
    const chNick = ch && ch.memberNicknames && ch.memberNicknames[user.id] ? ch.memberNicknames[user.id] : '';
    const statusMeta = USER_STATUS_META[user.status] || USER_STATUS_META.online;
    const voiceCh = getAllServerChannels(srv).find((c) => c.kind === 'voice' && (c.activeVoiceUserIds || []).includes(user.id));
    const isSelf = user.id === getCurrentSimUser().id;

    userHoverState.open = true;
    userHoverState.userId = user.id;
    userHoverState.channelId = ch ? ch.id : null;
    userHoverState.pinned = Boolean(o.pinned);
    userHoverState.rolesOpen = Boolean(o.rolesOpen);

    const actionsHtml = isSelf
      ? `
        <div class="uhc-footer-actions is-self">
          <button type="button" class="btn btn-xs btn-primary" data-open-user-profile="${esc(user.id)}" data-open-user-card="${esc(user.id)}" data-profile-channel-id="${esc(ch ? ch.id : '')}">Полный профиль</button>
          <button type="button" class="btn btn-xs" data-open-user-settings="1">${iconSvg('edit', 11)} Редактировать</button>
        </div>
      `
      : `
        <div class="uhc-footer-actions">
          <button type="button" class="btn btn-xs uhc-btn-dm" data-open-dm="${esc(user.id)}">${iconSvg('message', 11)} Личные сообщения</button>
          <button type="button" class="btn btn-xs uhc-btn-invite" data-open-invite-user="${esc(user.id)}">${iconSvg('user-plus', 11)} Пригласить</button>
          <button type="button" class="btn btn-xs" data-open-user-profile="${esc(user.id)}" data-open-user-card="${esc(user.id)}" data-profile-channel-id="${esc(ch ? ch.id : '')}">Полный профиль</button>
          <button type="button" class="btn btn-xs" data-insert-mention="${esc(user.username || 'user')}">@ Упомянуть</button>
        </div>
      `;

    const card = getOrCreateUserHoverCard();
    card.innerHTML = `
      <div class="uhc-banner" style="background:linear-gradient(135deg, ${esc(user.avatarColor || '#7b68ee')}, ${esc(primaryRole.color || '#3b82f6')})">
        <div class="uhc-top-actions">
          ${renderUserRolesDropdownHtml(user, { isOpen: userHoverState.rolesOpen })}
          ${userHoverState.pinned ? `<button type="button" class="uhc-close-btn" data-uhc-close="1" title="Закрыть">×</button>` : ''}
        </div>
      </div>
      <div class="uhc-body">
        <div class="uhc-header-row">
          <span class="uhc-avatar-wrap">
            ${renderAvatarCircleHtml(user, { sizePx: 42, fontSizePx: 14 })}
            <span class="uhc-status-dot ${statusMeta.cls}"></span>
          </span>
        </div>
        <div>
          <div class="uhc-name">${esc(user.name)}</div>
          <div class="uhc-subline">
            <span class="mono">@${esc(user.username || 'user')}</span>
            <span>· ${esc(statusMeta.label)}</span>
            ${voiceCh ? `<span style="color:var(--cu-green-text);display:inline-flex;align-items:center;gap:3px">· ${colorIconSvg('volume', 11, 'emerald')} ${esc(voiceCh.name)}</span>` : ''}
          </div>
          ${chNick && chNick !== user.name ? `<div style="margin-top:4px"><span class="ch-nick-tag">В канале: ${esc(chNick)}</span></div>` : ''}
        </div>
        ${user.title ? `<div class="uhc-bio">${esc(user.title)}</div>` : ''}
        ${actionsHtml}
      </div>
    `;

    card.classList.remove('hidden');
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = card.getBoundingClientRect();
    const bottomSafe = vw <= 767 ? 70 : 12;
    const topSafe = vw <= 767 ? 54 : 10;
    let left = 16;
    let top = topSafe;
    if (vw <= 600) {
      left = Math.max(8, Math.round((vw - rect.width) / 2));
      if (anchorPos && typeof anchorPos.clientY === 'number') {
        top = Math.min(Math.max(topSafe, anchorPos.clientY + 10), Math.max(topSafe, vh - rect.height - bottomSafe));
      } else if (anchorPos && typeof anchorPos.bottom === 'number') {
        top = Math.min(Math.max(topSafe, anchorPos.bottom + 8), Math.max(topSafe, vh - rect.height - bottomSafe));
      } else {
        top = Math.max(topSafe, Math.round((vh - rect.height) / 2));
      }
    } else if (anchorPos && typeof anchorPos.clientX === 'number') {
      left = Math.min(Math.max(10, anchorPos.clientX + 12), Math.max(10, vw - rect.width - 12));
      top = Math.min(Math.max(10, anchorPos.clientY + 12), Math.max(10, vh - rect.height - bottomSafe));
    } else if (anchorPos && typeof anchorPos.left === 'number') {
      left = anchorPos.right + 10 + rect.width <= vw - 10
        ? anchorPos.right + 10
        : Math.max(10, anchorPos.left - rect.width - 10);
      if (anchorPos.right + 10 + rect.width > vw - 10 && anchorPos.left - rect.width - 10 < 10) {
        left = Math.min(Math.max(10, anchorPos.left), Math.max(10, vw - rect.width - 12));
      }
      top = Math.min(Math.max(10, anchorPos.top - 8), Math.max(10, vh - rect.height - bottomSafe));
    }
    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
  }

  function scheduleUserHoverOpen(userId, channelId, anchorRect) {
    clearUserHoverTimers();
    if (userHoverState.open && userHoverState.pinned) return;
    userHoverState.openTimer = setTimeout(() => {
      userHoverState.openTimer = null;
      openUserHoverCard(userId, channelId, anchorRect, { pinned: false });
    }, 170);
  }

  function scheduleUserHoverClose() {
    if (userHoverState.openTimer) { clearTimeout(userHoverState.openTimer); userHoverState.openTimer = null; }
    if (userHoverState.pinned) return;
    if (userHoverState.closeTimer) clearTimeout(userHoverState.closeTimer);
    userHoverState.closeTimer = setTimeout(() => {
      userHoverState.closeTimer = null;
      if (!userHoverState.pinned) closeUserHoverCard();
    }, 210);
  }

  function syncUserSelectPreview(selectEl) {
    if (!selectEl) return;
    const btnId = selectEl.dataset.userHoverSelect;
    const btn = btnId ? document.getElementById(btnId) : null;
    if (!btn) return;
    btn.dataset.userHover = selectEl.value || '';
  }

  function createCustomRole() {
    const nonOwners = getSortedRoles().filter((r) => !r.isOwner);
    const minRank = nonOwners.length ? Math.min(...nonOwners.map((r) => r.rank || 10)) : 40;
    const newRank = Math.max(1, minRank - 5);
    const palette = ['#06b6d4', '#8b5cf6', '#f97316', '#22c55e', '#ec4899', '#eab308', '#3b82f6'];
    const customCount = state.roles.filter((r) => !['owner', 'partner', 'coder', 'moderator', 'designer'].includes(r.id)).length + 1;
    const newRole = {
      id: `role-${Date.now()}`,
      name: customCount === 1 ? 'Новая роль' : `Новая роль ${customCount}`,
      color: palette[state.roles.length % palette.length],
      badge: 'NEW',
      rank: newRank,
      isOwner: false,
      hoist: false,
      mentionable: true,
      defaultWorkspaceAccess: 'view',
      description: 'Пользовательская роль с гибкой настройкой прав.',
      perms: {
        admin: false,
        manageServer: false,
        manageRoles: false,
        manageChannels: false,
        viewAuditLog: false,
        manageWorkspace: false,
        approveAiTasks: false,
        aiAgentAccess: false,
        viewChannel: true,
        sendMessages: true,
        manageMessages: false,
        mentionAll: false,
        connect: true,
        speak: true,
        streamScreen: true,
        muteMembers: false,
        deafenMembers: false,
        kickMembers: false,
        changeNickname: true,
        manageNicknames: false,
        githubAccess: false,
        githubWrite: false,
        githubDeploy: false,
        githubManageAccounts: false,
        githubAiBridge: false,
        serverReportView: false,
        serverPowerControl: false,
        serverConsoleCmd: false,
        serverBackupManage: false,
        serverNotifySubscribe: false
      }
    };
    state.roles.push(newRole);
    const cs = getActiveChatSpace(getActiveServer());
    if (cs) appendChatAuditLog(cs, 'members', newRole.name, 'Создание роли', `Создана новая роль «${newRole.name}» (ранг ${newRole.rank}).`);
    return newRole;
  }

  function moveRoleRank(roleId, delta) {
    const sorted = getSortedRoles();
    const idx = sorted.findIndex((r) => r.id === roleId);
    if (idx === -1 || sorted[idx].isOwner) return;
    const swapIdx = idx + delta;
    if (swapIdx < 0 || swapIdx >= sorted.length || sorted[swapIdx].isOwner) return;
    const tmp = sorted[idx].rank;
    sorted[idx].rank = sorted[swapIdx].rank;
    sorted[swapIdx].rank = tmp;
    if (sorted[idx].rank === sorted[swapIdx].rank) {
      sorted[idx].rank = delta < 0 ? sorted[swapIdx].rank + 5 : Math.max(1, sorted[swapIdx].rank - 5);
    }
  }

  function deleteCustomRole(roleId) {
    const target = state.roles.find((r) => r.id === roleId);
    if (!target || target.isOwner || state.roles.length <= 2) return false;
    state.roles = state.roles.filter((r) => r.id !== roleId);
    const sorted = getSortedRoles();
    const fallbackRole = sorted[sorted.length - 1] || sorted[0];
    for (const u of state.users) {
      if (u.extraRoleIds) u.extraRoleIds = u.extraRoleIds.filter((id) => id !== roleId);
      if (u.roleId === roleId && fallbackRole) {
        u.roleId = (u.extraRoleIds && u.extraRoleIds.shift()) || fallbackRole.id;
      }
    }
    if (state.activeRoleId === roleId) {
      state.activeRoleId = 'owner';
      state.activeUserId = null;
    }
    const cs = getActiveChatSpace(getActiveServer());
    if (cs) appendChatAuditLog(cs, 'members', target.name, 'Удаление роли', `Роль «${target.name}» удалена; участники переведены на «${fallbackRole ? fallbackRole.name : 'базовую'}».`);
    return true;
  }

  function getUser(userId) {
    if (!userId) {
      return {
        id: '',
        name: 'Не назначен',
        username: 'unassigned',
        initials: '—',
        roleId: 'coder',
        avatarColor: '#64748b',
        status: 'offline',
        isAI: false
      };
    }
    if (userId === 'u-alexey') {
      return {
        id: 'u-alexey',
        name: state.userProfile.name,
        username: state.userProfile.username || 'username1',
        initials: state.userProfile.initials,
        roleId: 'owner',
        avatarColor: state.userProfile.avatarColor,
        avatarType: state.userProfile.avatarType || 'initials',
        avatarEmojiChar: state.userProfile.avatarEmojiChar || '',
        avatarEmojiImage: state.userProfile.avatarEmojiImage || '',
        avatarImageUrl: state.userProfile.avatarImageUrl || '',
        status: state.userProfile.status || 'online',
        title: state.userProfile.title || 'Основатель и геймдиректор',
        isAI: false
      };
    }
    return (
      state.users.find((u) => u.id === userId) || {
        id: userId,
        name: 'Участник',
        username: 'user',
        initials: '??',
        roleId: 'coder',
        avatarColor: '#7b68ee',
        status: 'online',
        isAI: false
      }
    );
  }

  function getCurrentSimUser() {
    if (state.activeUserId) {
      const exact = getUser(state.activeUserId);
      if (exact && exact.id === state.activeUserId) return exact;
    }
    if (state.activeRoleId === 'owner') return getUser('u-alexey');
    return state.users.find((u) => !u.isAI && u.roleId === state.activeRoleId) || getUser('u-alexey');
  }

  function getFolderLists(folder) {
    if (!folder) return [];
    if (Array.isArray(folder.lists)) return folder.lists;
    if (Array.isArray(folder.branches)) {
      folder.lists = folder.branches;
      return folder.lists;
    }
    folder.lists = [];
    return folder.lists;
  }

  function setUserStatus(statusKey) {
    if (!statusKey || !USER_STATUS_META[statusKey]) return false;
    const curUser = getCurrentSimUser();
    state.userProfile.status = statusKey;
    if (curUser.id === 'u-alexey') {
      syncPrimaryUserRecord();
    } else {
      const uRec = state.users.find((u) => u.id === curUser.id);
      if (uRec) {
        uRec.status = statusKey;
        state._editedUserIds = state._editedUserIds || new Set();
        state._editedUserIds.add(curUser.id);
      }
      syncPrimaryUserRecord();
    }
    if (state.modal && state.modal.type === 'profile') {
      state.modal.draftStatus = statusKey;
    }
    try {
      persistProfileState({ markCustomized: true });
    } catch (_) {}
    if (window.LaconioAuth && typeof window.LaconioAuth.updateActiveAccountProfile === 'function') {
      try {
        window.LaconioAuth.updateActiveAccountProfile({ status: statusKey });
      } catch (_) {}
    }
    renderAll();
    return true;
  }

  function findBranchLocationOnServer(srv, branchId) {
    if (!srv) return null;
    for (const space of srv.spaces || []) {
      for (const directList of space.lists || []) {
        if (directList.id === branchId) return { space, folder: null, branch: directList };
      }
      for (const folder of space.folders || []) {
        for (const branch of getFolderLists(folder)) {
          if (branch.id === branchId) return { space, folder, branch };
        }
      }
    }
    return null;
  }

  function findBranchLocation(branchId) {
    const srv = getActiveServer();
    const exact = findBranchLocationOnServer(srv, branchId);
    if (exact) return exact;
    const sp = srv.spaces && srv.spaces[0];
    if (sp && sp.lists && sp.lists[0]) return { space: sp, folder: null, branch: sp.lists[0] };
    const fl = (sp && sp.folders && sp.folders[0]) || { id: 'f-empty', name: 'Основное', lists: [] };
    const br = getFolderLists(fl)[0] || { id: 'b-empty', name: 'Борда', type: 'dev-board', permissions: { owner: 'edit' } };
    return { space: sp, folder: fl, branch: br };
  }

  function findFirstBranchByType(type) {
    const srv = getActiveServer();
    for (const space of srv.spaces || []) {
      for (const directList of space.lists || []) {
        if (directList.type === type) return { space, folder: null, branch: directList };
      }
      for (const folder of space.folders || []) {
        for (const branch of getFolderLists(folder)) {
          if (branch.type === type) return { space, folder, branch };
        }
      }
    }
    return null;
  }

  function getEffectiveAccess(entity, roleId) {
    const role = getRole(roleId);
    if (role && (role.isOwner || (role.perms && role.perms.admin))) return 'edit';
    if (!entity) return 'view';
    const simUser = getCurrentSimUser();
    const ov = (entity.userOverrides || []).find((o) => o.userId === simUser.id);
    if (ov) return ov.access;
    if (!entity.permissions) return (role && role.defaultWorkspaceAccess) || 'view';
    if (entity.permissions[roleId] !== undefined) return entity.permissions[roleId];
    const isRestricted = Object.entries(entity.permissions).some(([rid, lvl]) => rid !== 'owner' && lvl === 'none');
    if (isRestricted) return 'none';
    return (role && role.defaultWorkspaceAccess) || 'view';
  }

  function getBranchEffectiveAccess(loc, roleId) {
    const role = getRole(roleId);
    if (role && (role.isOwner || (role.perms && role.perms.admin))) return 'edit';
    const simUser = getCurrentSimUser();
    if (loc.branch) {
      const bOv = (loc.branch.userOverrides || []).find((o) => o.userId === simUser.id);
      if (bOv) return bOv.access;
      if (loc.branch.permissions && loc.branch.permissions[roleId] !== undefined) return loc.branch.permissions[roleId];
    }
    if (loc.folder) {
      const fOv = (loc.folder.userOverrides || []).find((o) => o.userId === simUser.id);
      if (fOv) return fOv.access;
      if (loc.folder.permissions && loc.folder.permissions[roleId] !== undefined) return loc.folder.permissions[roleId];
    }
    return getEffectiveAccess(loc.space, roleId);
  }

  function canEdit(access) { return ACCESS_ORDER[access] >= ACCESS_ORDER.edit; }
  function canComment(access) { return ACCESS_ORDER[access] >= ACCESS_ORDER.comment; }

  // Multi-Channel Text & Voice Helpers + Granular Discord RBAC & Voice Moderation
  let voiceTimerHandle = null;

  function getVoiceModState(srv) {
    if (!srv.voiceModerationState) {
      srv.voiceModerationState = { mutedUserIds: [], deafenedUserIds: [] };
    }
    return srv.voiceModerationState;
  }

  function hasChannelPerm(ch, permId, roleId, userId) {
    const rId = roleId || state.activeRoleId;
    const role = getRole(rId);
    if (role && (role.isOwner || (role.perms && role.perms.admin))) return true;
    if (!ch) return false;
    const uid = userId || getCurrentSimUser().id;
    const uOv = (ch.discordUserOverrides || []).find((o) => o.userId === uid);
    if (uOv && uOv.perms && typeof uOv.perms[permId] === 'boolean') {
      return uOv.perms[permId];
    }
    if (ch.discordPerms && ch.discordPerms[rId] && typeof ch.discordPerms[rId][permId] === 'boolean') {
      return ch.discordPerms[rId][permId];
    }
    if (ch.permissions && ch.permissions[rId] !== undefined) {
      const base = ch.permissions[rId];
      if (permId === 'viewChannel' || permId === 'connect') return base !== 'none';
      if (permId === 'sendMessages' || permId === 'speak' || permId === 'streamScreen') return base === 'comment' || base === 'edit';
      return base === 'edit';
    }
    if (ch.isPrivate) return false;
    return hasRolePerm(rId, permId);
  }

  function syncChannelAccessFromDiscordPerms(ch) {
    if (!ch || !ch.discordPerms) return;
    ch.permissions = ch.permissions || {};
    for (const r of state.roles) {
      if (r.isOwner) {
        ch.permissions[r.id] = 'edit';
        continue;
      }
      const dp = ch.discordPerms[r.id];
      if (!dp) continue;
      if (!dp.viewChannel) ch.permissions[r.id] = 'none';
      else if (dp.manageChannel || dp.manageMessages) ch.permissions[r.id] = 'edit';
      else if (dp.sendMessages || dp.speak) ch.permissions[r.id] = 'comment';
      else ch.permissions[r.id] = 'view';
    }
    ch.isPrivate = Object.entries(ch.permissions).some(([rid, lvl]) => rid !== 'owner' && lvl === 'none');
  }

  function canModerateVoiceTarget(ch, targetUserId, permId) {
    const actor = getCurrentSimUser();
    const actorRole = getRole(state.activeRoleId);
    const targetUser = getUser(targetUserId);
    const targetRole = getRole(targetUser.roleId);
    if (!hasChannelPerm(ch, permId, state.activeRoleId, actor.id)) return false;
    if (permId === 'kickMembers' && targetUserId === actor.id) return false;
    if (actorRole && actorRole.isOwner) return true;
    const actorRank = (actorRole && actorRole.rank) || 0;
    const targetRank = (targetRole && targetRole.rank) || 0;
    return actorRank > targetRank;
  }

  function toggleServerMuteUser(targetUserId, ch) {
    const srv = getActiveServer();
    if (!canModerateVoiceTarget(ch, targetUserId, 'muteMembers')) {
      showToast('Недостаточно прав или ранга роли для Server Mute', 'warning');
      return;
    }
    const mod = getVoiceModState(srv);
    const idx = mod.mutedUserIds.indexOf(targetUserId);
    const target = getUser(targetUserId);
    if (idx === -1) {
      mod.mutedUserIds.push(targetUserId);
      if (targetUserId === getCurrentSimUser().id) state.voiceMuted = true;
      showToast(`Server Mute: ${target.name} замучен в голосе`, 'warning');
    } else {
      mod.mutedUserIds.splice(idx, 1);
      showToast(`Снят Server Mute с ${target.name}`, 'success');
    }
    renderAll();
  }

  function toggleServerDeafenUser(targetUserId, ch) {
    const srv = getActiveServer();
    if (!canModerateVoiceTarget(ch, targetUserId, 'deafenMembers')) {
      showToast('Недостаточно прав или ранга роли для Server Deafen', 'warning');
      return;
    }
    const mod = getVoiceModState(srv);
    const idx = mod.deafenedUserIds.indexOf(targetUserId);
    const target = getUser(targetUserId);
    if (idx === -1) {
      mod.deafenedUserIds.push(targetUserId);
      if (targetUserId === getCurrentSimUser().id) {
        state.voiceDeafened = true;
        state.voiceMuted = true;
      }
      showToast(`Server Deafen: ${target.name} заглушен в голосе`, 'warning');
    } else {
      mod.deafenedUserIds.splice(idx, 1);
      showToast(`Снят Server Deafen с ${target.name}`, 'success');
    }
    renderAll();
  }

  function kickUserFromVoice(targetUserId, ch) {
    const srv = getActiveServer();
    if (!canModerateVoiceTarget(ch, targetUserId, 'kickMembers')) {
      showToast('Недостаточно прав или ранга роли для кика из голоса', 'warning');
      return;
    }
    const target = getUser(targetUserId);
    for (const c of getServerChannels(srv)) {
      if (c.kind === 'voice' && c.activeVoiceUserIds) {
        c.activeVoiceUserIds = c.activeVoiceUserIds.filter((uid) => uid !== targetUserId);
      }
    }
    if (targetUserId === getCurrentSimUser().id) {
      state.activeVoiceChannelId = null;
      if (voiceTimerHandle) { clearInterval(voiceTimerHandle); voiceTimerHandle = null; }
    }
    showToast(`${target.name} отключён от голосовой комнаты`, 'warning');
    renderAll();
  }

  function moveUserToVoiceChannel(targetUserId, targetChannelId) {
    const srv = getActiveServer();
    const channels = getServerChannels(srv);
    const dest = channels.find((c) => c.id === targetChannelId && c.kind === 'voice');
    if (!dest) return;
    if (!canModerateVoiceTarget(dest, targetUserId, 'kickMembers')) {
      showToast('Недостаточно прав для перемещения участника', 'warning');
      return;
    }
    for (const c of channels) {
      if (c.kind === 'voice' && c.activeVoiceUserIds) {
        c.activeVoiceUserIds = c.activeVoiceUserIds.filter((uid) => uid !== targetUserId);
      }
    }
    dest.activeVoiceUserIds = dest.activeVoiceUserIds || [];
    if (!dest.activeVoiceUserIds.includes(targetUserId)) dest.activeVoiceUserIds.push(targetUserId);
    if (targetUserId === getCurrentSimUser().id) {
      state.activeVoiceChannelId = dest.id;
      state.activeChannelId = dest.id;
    }
    showToast(`${getUser(targetUserId).name} перемещён в «${dest.name}»`, 'info');
    renderAll();
  }

  function renderChatSpaceAvatarHtml(cs, sizePx) {
    if (!cs) return '';
    return renderSpaceAvatarHtml(
      {
        name: cs.name || 'Сервер',
        color: cs.color || '#7b68ee',
        iconType: cs.iconType || (cs.iconValue ? 'icon' : 'letter'),
        iconValue: cs.iconValue || 'message',
        emojiChar: cs.emojiChar || '💬',
        emojiImage: cs.emojiImage || '',
        shortLetter: cs.shortLetter || (cs.name ? cs.name[0] : 'С'),
        imageDataUrl: cs.imageDataUrl || null
      },
      sizePx || 20
    );
  }

  function appendChatAuditLog(cs, category, targetLabel, actionTitle, message) {
    if (!cs) return;
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const actor = getCurrentSimUser();
    cs.auditLog = cs.auditLog || [];
    cs.auditLog.unshift({
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      isoTimestamp: now.toISOString(),
      date: `${yyyy}-${mm}-${dd}`,
      time: `${hh}:${min}`,
      category: category || 'system',
      actorId: actor.id,
      targetLabel: targetLabel || cs.name,
      actionTitle: actionTitle || 'Событие сервера',
      message: message || actionTitle || ''
    });
    // Also mirror into configured #системный channel if present
    const sysId = cs.settings && cs.settings.systemChannelId;
    if (sysId) {
      const sysCh = (cs.channels || []).find((c) => c.id === sysId);
      if (sysCh) {
        sysCh.messages = sysCh.messages || [];
        sysCh.messages.push({
          id: `sys-${Date.now()}`,
          authorId: actor.id,
          isoTimestamp: now.toISOString(),
          time: `${hh}:${min}`,
          text: `**[${actionTitle}]** ${message}`
        });
      }
    }
  }

  function getChatSpaces(srv) {
    if (!srv.chatSpaces || !srv.chatSpaces.length) {
      const legacy = Array.isArray(srv.chatChannels) ? srv.chatChannels : [];
      const sysId = `ch-${srv.id}-sys`;
      const sysCh = {
        id: sysId,
        chatSpaceId: `cs-${srv.id}-main`,
        name: 'системный',
        kind: 'text',
        isSystemDefault: true,
        category: 'СИСТЕМНЫЕ',
        topic: 'Системные уведомления, входы участников и события сервера',
        isPrivate: false,
        permissions: { owner: 'edit', partner: 'edit', coder: 'view', designer: 'view', moderator: 'comment' },
        userOverrides: [],
        discordPerms: {},
        discordUserOverrides: [],
        memberNicknames: {},
        activeVoiceUserIds: [],
        hasUnread: false,
        messages: [{ id: `sys-init-${srv.id}`, authorId: 'u-alexey', time: 'Сегодня', text: `Системный канал сервера **${srv.shortName}** создан.` }]
      };
      srv.chatSpaces = [
        {
          id: `cs-${srv.id}-main`,
          name: `${srv.shortName} · Общий штаб`,
          shortLetter: (srv.shortName || 'L')[0].toUpperCase(),
          color: srv.color || '#7b68ee',
          iconType: 'icon',
          iconValue: 'users',
          description: `Сервер команды ${srv.shortName}`,
          isPrivate: false,
          permissions: { owner: 'edit', partner: 'edit', coder: 'comment', designer: 'comment', moderator: 'comment' },
          userOverrides: [],
          settings: {
            systemChannelId: sysId,
            afkChannelId: '',
            afkTimeoutMin: 0,
            defaultNotify: 'mentions',
            allowMemberCreateChannels: false,
            allowMentionAll: true
          },
          auditLog: [
            {
              id: `aud-init-${srv.id}`,
              date: '2026-12-17',
              time: '03:00',
              category: 'system',
              actorId: 'u-alexey',
              targetLabel: `${srv.shortName} · Общий штаб`,
              actionTitle: 'Создание сервера',
              message: `Создан сервер «${srv.shortName} · Общий штаб» и системный канал #системный.`
            }
          ],
          channels: legacy.length
            ? [sysCh, ...legacy]
            : [
                sysCh,
                {
                  id: `ch-${srv.id}-general`,
                  name: 'общий',
                  kind: 'text',
                  category: 'Текстовые каналы',
                  topic: `Общение всей команды ${srv.shortName}`,
                  isPrivate: false,
                  permissions: { owner: 'edit', partner: 'edit', coder: 'edit', designer: 'comment', moderator: 'comment' },
                  userOverrides: [],
                  discordPerms: {},
                  discordUserOverrides: [],
                  memberNicknames: {},
                  activeVoiceUserIds: [],
                  hasUnread: false,
                  messages: (srv.teamChat || []).slice()
                },
                {
                  id: `ch-${srv.id}-v-staff`,
                  name: 'Основной голосовой',
                  kind: 'voice',
                  category: 'Голосовые каналы',
                  topic: `Голосовая комната команды ${srv.shortName}`,
                  isPrivate: false,
                  permissions: { owner: 'edit', partner: 'edit', coder: 'comment', designer: 'comment', moderator: 'comment' },
                  userOverrides: [],
                  discordPerms: {},
                  discordUserOverrides: [],
                  memberNicknames: {},
                  activeVoiceUserIds: [],
                  hasUnread: false,
                  messages: []
                }
              ]
        }
      ];
    }
    return srv.chatSpaces;
  }

  function getChatSpaceAccess(cs, roleId) {
    const rId = roleId || state.activeRoleId;
    const role = getRole(rId);
    if (role && (role.isOwner || (role.perms && role.perms.admin))) return 'edit';
    if (!cs) return 'none';
    const simUser = getCurrentSimUser();
    const ov = (cs.userOverrides || []).find((o) => o.userId === simUser.id);
    if (ov) return ov.access;
    if (cs.permissions && cs.permissions[rId] !== undefined) return cs.permissions[rId];
    if (cs.isPrivate) return 'none';
    if (role && role.perms && role.perms.manageServer) return 'edit';
    if (role && role.perms && role.perms.sendMessages) return 'comment';
    return (role && role.defaultWorkspaceAccess) || 'view';
  }

  function getActiveChatSpace(srv) {
    const spaces = getChatSpaces(srv);
    let cs = spaces.find((s) => s.id === state.activeChatSpaceId);
    if (!cs) {
      cs = spaces.find((s) => getChatSpaceAccess(s, state.activeRoleId) !== 'none') || spaces[0];
      if (cs) state.activeChatSpaceId = cs.id;
    }
    return cs;
  }

  function getAllServerChannels(srv) {
    const out = [];
    for (const cs of getChatSpaces(srv)) {
      for (const ch of cs.channels || []) out.push(ch);
    }
    return out;
  }

  function findAnyChannel(srv, channelId) {
    for (const cs of getChatSpaces(srv)) {
      const ch = (cs.channels || []).find((c) => c.id === channelId);
      if (ch) return { chatSpace: cs, channel: ch };
    }
    return null;
  }

  function getServerChannels(srv) {
    const cs = getActiveChatSpace(srv);
    if (!cs) return [];
    cs.channels = cs.channels || [];
    return cs.channels;
  }

  function getChatSpaceUnreadCount(cs) {
    if (!cs || getChatSpaceAccess(cs, state.activeRoleId) === 'none') return 0;
    let cnt = 0;
    for (const ch of cs.channels || []) {
      if (ch.kind === 'text' && ch.hasUnread && getChannelAccess(ch, state.activeRoleId) !== 'none') {
        cnt += 1;
      }
    }
    return cnt;
  }

  function getServerChatsUnreadCount(srv) {
    let total = 0;
    for (const cs of getChatSpaces(srv)) {
      total += getChatSpaceUnreadCount(cs);
    }
    return total;
  }

  // =========================================================================
  // Classic Telegram Desktop Messenger Bridge (v0.25.0)
  // =========================================================================

  function startTelegramDirectCall(peerUserId, opts) {
    const o = opts || {};
    const peer = peerUserId ? getUser(peerUserId) : null;
    const participantIds =
      Array.isArray(o.participantIds) && o.participantIds.length
        ? o.participantIds.slice()
        : peer && peer.id
          ? [peer.id]
          : [];
    const callTitle = o.chatTitle || (peer ? peer.name : 'Личный звонок');
    const dmCallChannel = {
      id:
        Array.isArray(o.participantIds) && o.participantIds.length > 1
          ? `tg-group-call-${Date.now()}`
          : `tg-dm-call-${peerUserId || 'direct'}`,
      name: `${o.video ? 'Видеозвонок' : 'Звонок'} · ${callTitle}`,
      kind: 'voice',
      activeVoiceUserIds: participantIds
    };
    if (window.LaconioCallStage && typeof window.LaconioCallStage.openStage === 'function') {
      try {
        window.LaconioCallStage.openStage({
          channel: dmCallChannel,
          ctx: buildLaconioContext(),
          initialTab: 'stage'
        });
        showToast(`${o.video ? 'Видеозвонок' : 'Аудиозвонок'}: ${callTitle}`, 'info');
        return true;
      } catch (err) {
        console.warn('[Hub Laconio] Telegram CallStage open error:', err);
      }
    }
    showToast(`${o.video ? 'Видеозвонок' : 'Звонок'}: ${callTitle}`, 'info');
    return false;
  }

  function buildTelegramBridge() {
    return {
      getCurrentUser: () => getCurrentSimUser(),
      getUsers: () => (state.users || []).map((u) => (u && u.id === 'u-alexey' ? getUser('u-alexey') : u)),
      getUser: (userId) => getUser(userId),
      getRole: (roleId) => getRole(roleId),
      getTheme: () => getEffectiveTheme(state.theme),
      setTheme: (nextTheme) => {
        const normalized = nextTheme === 'dark' ? 'dark' : 'light';
        state.theme = normalized;
        saveThemePreference(normalized);
        if (state.modal && state.modal.type === 'profile') state.modal.draftTheme = normalized;
        renderTopbar();
        renderDesktopMenubar();
        if (
          window.LaconioTelegramUI &&
          typeof window.LaconioTelegramUI.setTheme === 'function' &&
          typeof window.LaconioTelegramUI.isMounted === 'function' &&
          window.LaconioTelegramUI.isMounted()
        ) {
          window.LaconioTelegramUI.setTheme(normalized);
        }
      },
      startDirectCall: (peerUserId, opts) => startTelegramDirectCall(peerUserId, opts),
      notifyUnreadChanged: () => {
        if (_tgInitializing || _tgNotifyingUnread) {
          if (_tgInitializing && !_tgDeferredUnreadQueued) {
            _tgDeferredUnreadQueued = true;
            setTimeout(() => {
              _tgDeferredUnreadQueued = false;
              refreshTelegramUnreadBadgesSafe();
            }, 0);
          }
          return;
        }
        refreshTelegramUnreadBadgesSafe();
      },
      showToast: (msg, type) => showToast(msg, type),
      openUserProfile: (userId) => {
        if (userId) openUserProfileCardModal(userId, null);
      },
      persistWorkspace: () => {
        if (activeLoadedAccountId) return saveAccountWorkspaceSnapshot(activeLoadedAccountId);
      },
      renderAvatarHtml: (user, opts) => renderAvatarCircleHtml(user, opts),
      getLegacyDmThreads: () => serializeDmThreadsForSnapshot(state.dmThreads),
      getAccountId: () =>
        activeLoadedAccountId ||
        (window.LaconioAuth && typeof window.LaconioAuth.getCurrentAccountId === 'function'
          ? window.LaconioAuth.getCurrentAccountId()
          : 'default')
    };
  }

  let _tgInitializing = false;
  let _tgNotifyingUnread = false;
  let _tgDeferredUnreadQueued = false;

  function refreshTelegramUnreadBadgesSafe() {
    if (_tgNotifyingUnread || _tgInitializing) return;
    _tgNotifyingUnread = true;
    try {
      renderGlobalNavRail();
      renderMobileBottomNav();
      if (document.getElementById('sidebar-mobile-quick-nav')) {
        renderSidebar();
      }
    } catch (_) {
    } finally {
      _tgNotifyingUnread = false;
    }
  }

  function ensureTelegramCoreInit() {
    const core = window.LaconioTelegramCore;
    if (!core || typeof core.init !== 'function') return false;
    if (typeof core.isInitialized === 'function' && core.isInitialized()) return true;
    if (_tgInitializing) return false;
    _tgInitializing = true;
    try {
      core.init(buildTelegramBridge());
      return true;
    } catch (err) {
      console.warn('[Hub Laconio] TelegramCore init error:', err);
      return false;
    } finally {
      _tgInitializing = false;
    }
  }

  function isTelegramUiMounted() {
    return Boolean(
      window.LaconioTelegramUI &&
        typeof window.LaconioTelegramUI.isMounted === 'function' &&
        window.LaconioTelegramUI.isMounted()
    );
  }

  function unmountTelegramUiSafe() {
    if (isTelegramUiMounted() && typeof window.LaconioTelegramUI.unmount === 'function') {
      try {
        window.LaconioTelegramUI.unmount();
      } catch (err) {
        console.warn('[Hub Laconio] TelegramUI unmount error:', err);
      }
    }
  }

  function getUnreadDmCount() {
    const core = window.LaconioTelegramCore;
    if (core && typeof core.getTotalUnreadCount === 'function') {
      if (_tgInitializing) return 0;
      if (typeof core.isInitialized !== 'function' || !core.isInitialized()) {
        ensureTelegramCoreInit();
      }
      try {
        return Number(core.getTotalUnreadCount()) || 0;
      } catch (_) {}
    }
    let cnt = 0;
    const threads = state.dmThreads || {};
    for (const k of Object.keys(threads)) {
      if (threads[k] && threads[k].hasUnread) cnt += 1;
    }
    return cnt;
  }

  function getUnreadChatsCount(srv) {
    return getUnreadDmCount() + getServerChatsUnreadCount(srv);
  }

  function getDmPeerCandidates() {
    const curUser = getCurrentSimUser();
    return (state.users || []).filter((u) => u && !u.isAI && u.id !== curUser.id);
  }

  function resolvePreferredDmPeerId() {
    const curUser = getCurrentSimUser();
    const candidates = getDmPeerCandidates();
    if (state.activeDmUserId && state.activeDmUserId !== curUser.id && candidates.some((u) => u.id === state.activeDmUserId)) {
      return state.activeDmUserId;
    }
    if (state.lastActiveDmId && state.lastActiveDmId !== curUser.id && candidates.some((u) => u.id === state.lastActiveDmId)) {
      return state.lastActiveDmId;
    }
    const threads = Object.values(state.dmThreads || {})
      .filter((th) => th && th.peerUserId && th.peerUserId !== curUser.id && candidates.some((u) => u.id === th.peerUserId))
      .sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0));
    if (threads.length) return threads[0].peerUserId;
    return candidates.length ? candidates[0].id : null;
  }

  function isChatHubSpecialView(viewId) {
    return viewId === 'chat-hub' || viewId === 'dms-hub' || viewId === 'discord-hub';
  }

  function setChatHubMode(mode) {
    const nextMode = mode === 'dms' ? 'dms' : 'servers';
    const srv = getActiveServer();
    if (nextMode === 'dms') {
      if (state.activeChannelId) state.lastActiveServerChannelId = state.activeChannelId;
      state.chatHubMode = 'dms';
      state.specialView = 'dms-hub';
      saveChatHubModePreference('dms');
      const targetPeerId = resolvePreferredDmPeerId();
      if (targetPeerId) {
        const th = ensureDmThread(targetPeerId);
        if (th) th.hasUnread = false;
        state.activeDmUserId = targetPeerId;
        state.lastActiveDmId = targetPeerId;
      } else {
        state.activeDmUserId = null;
      }
      state.dmNewPickerOpen = false;
    } else {
      if (state.activeDmUserId) state.lastActiveDmId = state.activeDmUserId;
      state.chatHubMode = 'servers';
      state.specialView = 'discord-hub';
      saveChatHubModePreference('servers');
      state.activeDmUserId = null;
      state.dmNewPickerOpen = false;
      if (state.lastActiveServerChannelId) {
        const found = findAnyChannel(srv, state.lastActiveServerChannelId);
        if (found) {
          state.activeChatSpaceId = found.chatSpace.id;
          state.activeChannelId = found.channel.id;
        }
      }
      if (!state.activeChannelId) {
        const fallbackCh = getActiveChannel(srv);
        if (fallbackCh) {
          state.activeChannelId = fallbackCh.id;
          state.lastActiveServerChannelId = fallbackCh.id;
        }
      }
    }
    state.openPopover = null;
    renderAll();
  }

  function ensureDmThread(peerUserId) {
    if (!peerUserId) return null;
    state.dmThreads = state.dmThreads || {};
    if (!state.dmThreads[peerUserId]) {
      state.dmThreads[peerUserId] = {
        id: `dm-${peerUserId}`,
        peerUserId,
        hasUnread: false,
        updatedAt: Date.now(),
        messages: []
      };
    }
    const th = state.dmThreads[peerUserId];
    if (!Array.isArray(th.messages)) th.messages = [];
    return th;
  }

  function openDirectMessage(peerUserId, opts) {
    if (!peerUserId) return;
    const curUser = getCurrentSimUser();
    if (peerUserId === curUser.id) return;
    if (state.activeChannelId) state.lastActiveServerChannelId = state.activeChannelId;
    ensureTelegramCoreInit();
    if (window.LaconioTelegramCore && typeof window.LaconioTelegramCore.openOrCreateDmByUserId === 'function') {
      try {
        window.LaconioTelegramCore.openOrCreateDmByUserId(peerUserId);
      } catch (_) {}
    }
    const thread = ensureDmThread(peerUserId);
    if (thread) thread.hasUnread = false;
    state.specialView = 'dms-hub';
    state.chatHubMode = 'dms';
    saveChatHubModePreference('dms');
    state.activeDmUserId = peerUserId;
    state.lastActiveDmId = peerUserId;
    state._pendingTgPeerUserId = peerUserId;
    state.dmNewPickerOpen = false;
    state.openPopover = null;
    if (window.innerWidth <= 960) {
      state.mobileChatChannelsOpen = false;
    }
    closeUserHoverCard();
    if (state.modal) closeModal();
    renderAll();
    const shouldFocus = !opts || opts.focusInput !== false;
    if (shouldFocus) {
      requestAnimationFrame(() => {
        const inp = document.querySelector('.tgm-composer-input') || document.getElementById('main-chat-input');
        if (inp && !inp.disabled) inp.focus();
      });
    }
  }

  function addDirectMessage(peerUserId, text) {
    const trimmed = String(text || '').trim();
    if (!trimmed || !peerUserId) return;
    const thread = ensureDmThread(peerUserId);
    if (!thread) return;
    const simUser = getCurrentSimUser();
    const nowIso = new Date().toISOString();
    thread.messages.push({
      id: `dm-msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      authorId: simUser.id,
      isoTimestamp: nowIso,
      time: formatDisplayTime('', nowIso),
      text: trimmed,
      isAI: false
    });
    thread.updatedAt = Date.now();
    thread.hasUnread = false;
    saveAccountWorkspaceSnapshot();
    renderAll();
    requestAnimationFrame(() => {
      const inp = document.getElementById('main-chat-input');
      if (inp && !inp.disabled) inp.focus();
    });
  }

  function collectInviteDestinations() {
    const items = [];
    for (const srv of state.servers || []) {
      const chatSpaces = getChatSpaces(srv);
      for (const cs of chatSpaces) {
        items.push({
          kind: 'chatSpace',
          serverId: srv.id,
          serverName: srv.name || srv.shortName,
          spaceId: cs.id,
          spaceName: '',
          targetId: cs.id,
          targetName: cs.name,
          targetType: 'chat-space',
          color: cs.color || srv.color || '#7b68ee'
        });
        for (const ch of cs.channels || []) {
          items.push({
            kind: 'channel',
            serverId: srv.id,
            serverName: srv.name || srv.shortName,
            spaceId: cs.id,
            spaceName: cs.name,
            targetId: ch.id,
            targetName: ch.name,
            targetType: ch.kind || 'text',
            color: cs.color || srv.color || '#7b68ee'
          });
        }
      }
      for (const sp of srv.spaces || []) {
        for (const dl of sp.lists || []) {
          if (dl.type === 'chat') continue;
          items.push({
            kind: 'branch',
            serverId: srv.id,
            serverName: srv.name || srv.shortName,
            spaceId: sp.id,
            spaceName: sp.name,
            targetId: dl.id,
            targetName: dl.name,
            targetType: dl.type || 'dev-board',
            color: sp.color || srv.color || '#7b68ee'
          });
        }
        for (const fl of sp.folders || []) {
          for (const br of getFolderLists(fl)) {
            if (br.type === 'chat') continue;
            items.push({
              kind: 'branch',
              serverId: srv.id,
              serverName: srv.name || srv.shortName,
              spaceId: sp.id,
              spaceName: `${sp.name} / ${fl.name}`,
              targetId: br.id,
              targetName: br.name,
              targetType: br.type || 'dev-board',
              color: sp.color || srv.color || '#7b68ee'
            });
          }
        }
      }
    }
    return items;
  }

  function sendInviteToDm(peerUserId, invitePayload) {
    if (!peerUserId || !invitePayload) return;
    const peer = getUser(peerUserId);
    const thread = ensureDmThread(peerUserId);
    if (!thread) return;
    const simUser = getCurrentSimUser();
    const nowIso = new Date().toISOString();
    thread.messages.push({
      id: `dm-inv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      authorId: simUser.id,
      isoTimestamp: nowIso,
      time: formatDisplayTime('', nowIso),
      text: `Приглашение в **${invitePayload.targetName}** (${invitePayload.serverName}${invitePayload.spaceName ? ` · ${invitePayload.spaceName}` : ''})`,
      isAI: false,
      invite: {
        kind: invitePayload.kind,
        serverId: invitePayload.serverId,
        serverName: invitePayload.serverName,
        spaceId: invitePayload.spaceId || '',
        spaceName: invitePayload.spaceName || '',
        targetId: invitePayload.targetId,
        targetName: invitePayload.targetName,
        targetType: invitePayload.targetType || 'text',
        color: invitePayload.color || '#7b68ee'
      }
    });
    thread.updatedAt = Date.now();
    ensureTelegramCoreInit();
    if (window.LaconioTelegramCore && typeof window.LaconioTelegramCore.addInviteMessage === 'function') {
      try {
        window.LaconioTelegramCore.addInviteMessage(
          peerUserId,
          {
            kind: invitePayload.kind,
            serverId: invitePayload.serverId,
            serverName: invitePayload.serverName,
            spaceId: invitePayload.spaceId || '',
            spaceName: invitePayload.spaceName || '',
            targetId: invitePayload.targetId,
            targetName: invitePayload.targetName,
            targetType: invitePayload.targetType || 'text',
            color: invitePayload.color || '#7b68ee'
          },
          `Приглашение в **${invitePayload.targetName}** (${invitePayload.serverName}${invitePayload.spaceName ? ` · ${invitePayload.spaceName}` : ''})`
        );
      } catch (_) {}
    }
    saveAccountWorkspaceSnapshot();
    if (state.modal && state.modal.type === 'invite-user') {
      closeModal();
    }
    if (isChatHubSpecialView(state.specialView)) {
      renderAll();
    }
    showToast(
      `Приглашение отправлено @${peer.username || 'user'} в ЛС`,
      'success',
      'Открыть ЛС →',
      () => openDirectMessage(peerUserId, { focusInput: true })
    );
  }

  function acceptChatInvite(msgId, dmPeerId) {
    if (!msgId) return;
    let foundMsg = null;
    if (dmPeerId && state.dmThreads && state.dmThreads[dmPeerId]) {
      foundMsg = (state.dmThreads[dmPeerId].messages || []).find((m) => m.id === msgId);
    }
    if (!foundMsg && state.dmThreads) {
      for (const k of Object.keys(state.dmThreads)) {
        const th = state.dmThreads[k];
        const hit = th && (th.messages || []).find((m) => m.id === msgId);
        if (hit) { foundMsg = hit; break; }
      }
    }
    if (!foundMsg) {
      for (const srv of state.servers || []) {
        for (const ch of getAllServerChannels(srv)) {
          const hit = (ch.messages || []).find((m) => m.id === msgId);
          if (hit) { foundMsg = hit; break; }
        }
        if (foundMsg) break;
      }
    }
    const inv = foundMsg && foundMsg.invite;
    if (!inv) return;

    if (inv.serverId && inv.serverId !== state.activeServerId) {
      const targetSrv = state.servers.find((s) => s.id === inv.serverId);
      if (targetSrv) {
        switchServer(targetSrv.id);
      }
    }
    state.activeDmUserId = null;

    if (inv.kind === 'channel') {
      state.specialView = 'discord-hub';
      const srv = getActiveServer();
      const foundCh = findAnyChannel(srv, inv.targetId);
      if (foundCh) {
        state.activeChatSpaceId = foundCh.chatSpace.id;
        if (inv.targetType === 'voice' || foundCh.channel.kind === 'voice') {
          joinVoiceChannel(foundCh.channel.id);
        } else {
          selectChatChannel(foundCh.channel.id);
        }
      } else {
        renderAll();
      }
    } else if (inv.kind === 'branch') {
      state.specialView = null;
      selectBranch(inv.targetId);
    } else if (inv.kind === 'chatSpace') {
      state.specialView = 'discord-hub';
      switchChatSpace(inv.targetId);
    } else {
      renderAll();
    }

    showToast(`Вы перешли в «${inv.targetName}» (${inv.serverName})`, 'success');
  }

  function switchChatSpace(chatSpaceId) {
    const srv = getActiveServer();
    const cs = getChatSpaces(srv).find((s) => s.id === chatSpaceId);
    if (!cs) return;
    if (state.activeDmUserId) state.lastActiveDmId = state.activeDmUserId;
    state.activeDmUserId = null;
    state.chatHubMode = 'servers';
    saveChatHubModePreference('servers');
    state.activeChatSpaceId = cs.id;
    state.specialView = 'discord-hub';
    state.openPopover = null;
    const csAccess = getChatSpaceAccess(cs, state.activeRoleId);
    const firstOpenText =
      (cs.channels || []).find((c) => c.kind === 'text' && getChannelAccess(c, state.activeRoleId) !== 'none') ||
      (cs.channels || []).find((c) => c.kind === 'text') ||
      (cs.channels || [])[0];
    if (firstOpenText) {
      state.activeChannelId = firstOpenText.id;
      state.lastActiveServerChannelId = firstOpenText.id;
      if (csAccess !== 'none' && firstOpenText.kind === 'text' && getChannelAccess(firstOpenText, state.activeRoleId) !== 'none') {
        firstOpenText.hasUnread = false;
      }
    } else {
      state.activeChannelId = null;
    }
    renderAll();
  }

  function selectChatChannel(channelId) {
    const srv = getActiveServer();
    const found = findAnyChannel(srv, channelId);
    if (!found) return;
    if (state.activeDmUserId) state.lastActiveDmId = state.activeDmUserId;
    state.activeDmUserId = null;
    state.chatHubMode = 'servers';
    saveChatHubModePreference('servers');
    state.activeChatSpaceId = found.chatSpace.id;
    state.activeChannelId = found.channel.id;
    state.specialView = 'discord-hub';
    state.lastActiveServerChannelId = found.channel.id;
    if (
      found.channel.kind === 'text' &&
      getChatSpaceAccess(found.chatSpace, state.activeRoleId) !== 'none' &&
      getChannelAccess(found.channel, state.activeRoleId) !== 'none'
    ) {
      found.channel.hasUnread = false;
    }
    if (window.innerWidth <= 960) {
      state.mobileChatChannelsOpen = false;
    }
    renderAll();
  }

  function renderChatSpaceDropdownMenuHtml(srv, activeCs, roleId) {
    const spaces = getChatSpaces(srv);
    const rows = spaces
      .map((cs) => {
        const acc = getChatSpaceAccess(cs, roleId);
        const locked = acc === 'none';
        if (locked && !state.showLockedItems) return '';
        const unread = getChatSpaceUnreadCount(cs);
        const isActive = activeCs && activeCs.id === cs.id;
        return `
          <div style="display:flex;align-items:center;gap:3px">
            <button type="button" class="ch-srv-menu-item ${isActive ? 'active' : ''} ${locked ? 'is-locked' : ''}" data-switch-chat-space="${esc(cs.id)}" style="flex:1">
              ${renderChatSpaceAvatarHtml(cs, 20)}
              <span class="tree-label">${esc(cs.name)}</span>
              ${locked ? `<span style="color:var(--cu-red);display:inline-flex">${iconSvg('lock', 12)}</span>` : unread > 0 ? `<span class="cu-unread-badge">${unread}</span>` : isActive ? `<span style="color:var(--cu-purple-text);display:inline-flex">${iconSvg('check', 12)}</span>` : ''}
            </button>
            <button type="button" class="cu-icon-btn" style="width:24px;height:24px;flex-shrink:0" data-open-chat-space-settings="${esc(cs.id)}" title="Настройка сервера «${esc(cs.name)}»">${iconSvg('cog', 12)}</button>
          </div>
        `;
      })
      .join('');

    return `
      <div class="cu-popover ch-srv-menu">
        <div class="cu-role-menu-title">Сервера</div>
        ${rows}
        <div class="cu-crumb-menu-divider"></div>
        <button type="button" class="ch-srv-menu-item" style="color:var(--cu-purple-text);font-weight:600" id="create-chat-space-btn">
          ${iconSvg('plus', 13)} <span>Создать сервер</span>
        </button>
      </div>
    `;
  }

  function getChannelAccess(ch, roleId) {
    const role = getRole(roleId);
    if (role && (role.isOwner || (role.perms && role.perms.admin))) return 'edit';
    if (!ch) return 'none';
    const simUser = getCurrentSimUser();
    const dOv = (ch.discordUserOverrides || []).find((o) => o.userId === simUser.id);
    if (dOv && dOv.perms) {
      if (dOv.perms.viewChannel === false) return 'none';
      if (dOv.perms.manageChannel === true || dOv.perms.manageMessages === true) return 'edit';
      if (dOv.perms.sendMessages === true || dOv.perms.speak === true) return 'comment';
      if (dOv.perms.viewChannel === true) return 'view';
    }
    const ov = (ch.userOverrides || []).find((o) => o.userId === simUser.id);
    if (ov) return ov.access;
    if (ch.discordPerms && ch.discordPerms[roleId]) {
      const dp = ch.discordPerms[roleId];
      if (!dp.viewChannel) return 'none';
      if (dp.manageChannel || dp.manageMessages) return 'edit';
      if (dp.sendMessages || dp.speak) return 'comment';
      return 'view';
    }
    if (ch.permissions && ch.permissions[roleId] !== undefined) return ch.permissions[roleId];
    if (ch.isPrivate) return 'none';
    if (hasRolePerm(roleId, 'manageChannels')) return 'edit';
    if (hasRolePerm(roleId, 'sendMessages') || hasRolePerm(roleId, 'speak')) return 'comment';
    if (hasRolePerm(roleId, 'viewChannel')) return 'view';
    return 'none';
  }

  function getActiveChannel(srv) {
    const channels = getServerChannels(srv);
    let ch = channels.find((c) => c.id === state.activeChannelId);
    if (!ch) {
      ch = channels.find((c) => c.kind === 'text') || channels[0];
      if (ch) state.activeChannelId = ch.id;
    }
    return ch;
  }

  function getActiveTextChannel(srv) {
    const channels = getServerChannels(srv);
    const cur = channels.find((c) => c.id === state.activeChannelId && c.kind === 'text');
    return cur || channels.find((c) => c.kind === 'text') || channels[0];
  }

  function formatVoiceTimer(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function startVoiceTimer() {
    if (voiceTimerHandle) clearInterval(voiceTimerHandle);
    state.voiceSeconds = 0;
    voiceTimerHandle = setInterval(() => {
      if (!state.activeVoiceChannelId) {
        clearInterval(voiceTimerHandle);
        voiceTimerHandle = null;
        return;
      }
      state.voiceSeconds += 1;
      const el = document.getElementById('ch-voice-timer');
      if (el) el.textContent = formatVoiceTimer(state.voiceSeconds);
    }, 1000);
  }

  function joinVoiceChannel(channelId) {
    const srv = getActiveServer();
    const channels = getServerChannels(srv);
    const targetCh = channels.find((c) => c.id === channelId && c.kind === 'voice');
    if (!targetCh) return;
    if (state.activeDmUserId) state.lastActiveDmId = state.activeDmUserId;
    state.activeDmUserId = null;
    state.chatHubMode = 'servers';
    saveChatHubModePreference('servers');
    state.lastActiveServerChannelId = targetCh.id;
    const access = getChannelAccess(targetCh, state.activeRoleId);
    if (access === 'none') {
      state.activeChannelId = targetCh.id;
      showToast(`Нет доступа к голосовому каналу «${targetCh.name}» для роли «${getRole(state.activeRoleId).name}»`, 'warning');
      renderAll();
      return;
    }

    const simUser = getCurrentSimUser();
    for (const c of getAllServerChannels(srv)) {
      if (c.kind === 'voice' && c.activeVoiceUserIds) {
        c.activeVoiceUserIds = c.activeVoiceUserIds.filter((uid) => uid !== simUser.id);
      }
    }
    targetCh.activeVoiceUserIds = targetCh.activeVoiceUserIds || [];
    if (!targetCh.activeVoiceUserIds.includes(simUser.id)) {
      targetCh.activeVoiceUserIds.push(simUser.id);
    }

    state.activeVoiceChannelId = targetCh.id;
    if (window.innerWidth <= 960) {
      state.mobileChatChannelsOpen = false;
    }
    state.activeChannelId = targetCh.id;
    state.voiceScreenShare = false;
    startVoiceTimer();
    showToast(`Подключено к голосу: ${targetCh.name}`, 'success');
    renderAll();
  }

  function leaveVoiceChannel() {
    const srv = getActiveServer();
    const channels = getServerChannels(srv);
    const simUser = getCurrentSimUser();
    for (const c of getAllServerChannels(srv)) {
      if (c.kind === 'voice' && c.activeVoiceUserIds) {
        c.activeVoiceUserIds = c.activeVoiceUserIds.filter((uid) => uid !== simUser.id);
      }
    }
    if (voiceTimerHandle) {
      clearInterval(voiceTimerHandle);
      voiceTimerHandle = null;
    }
    state.activeVoiceChannelId = null;
    state.voiceSeconds = 0;
    state.voiceScreenShare = false;
    if (window.LaconioCallStage && typeof window.LaconioCallStage.closeStage === 'function') {
      try {
        if (typeof window.LaconioCallStage.isOpen !== 'function' || window.LaconioCallStage.isOpen()) {
          window.LaconioCallStage.closeStage();
        }
      } catch (_) {}
    }
    showToast('Вы отключились от голосового канала', 'info');
    renderAll();
  }

  function postAiVoiceSummary() {
    const srv = getActiveServer();
    const ch = getActiveChannel(srv);
    if (!ch) return;
    const model = getActiveModel();
    ch.messages = ch.messages || [];
    ch.messages.push({
      id: `ai-sum-${Date.now()}`,
      authorId: 'gemini-agent',
      time: 'Только что',
      modelTag: model.name,
      isAI: true,
      text: `✦ **ИИ-конспект созвона («${ch.name}»)** от ${model.name}:\n• Зафиксированы приоритеты по серверу **${srv.shortName}**.\n• Участники согласовали правки баланса и аппрув задач в «На проверке (от ИИ)».\n• Договорённости готовы к переносу в задачи и Базу знаний.`
    });
    showToast('ИИ-конспект созвона добавлен в чат канала', 'success');
    renderAll();
  }

  function getBranchItemCount(branch, space) {
    const srv = getActiveServer();
    if (branch.type === 'ai-board') return (srv.aiTasks || []).length;
    if (branch.type === 'chat') return (srv.teamChat || []).length;
    if (branch.type === 'kb') return null;
    if (branch.filterTag === 'mcp') return (srv.devTasks || []).filter((t) => t.source === 'mcp').length;
    const spId = branch.spaceFilter || (space && space.id);
    if (spId) return (srv.devTasks || []).filter((t) => t.spaceId === spId).length;
    return null;
  }

  function showToast(message, type, actionLabel, actionCb) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    while (container.children.length >= 2) container.firstElementChild.remove();
    const el = document.createElement('div');
    el.className = `toast ${type || 'info'}`;
    el.innerHTML = `<span>${esc(message)}</span>`;
    if (actionLabel && typeof actionCb === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-xs btn-primary';
      btn.textContent = actionLabel;
      btn.addEventListener('click', () => { actionCb(); el.remove(); });
      el.appendChild(btn);
    }
    container.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 3000);
  }

  // =========================================================================
  // ClickUp-Style Desktop Menu Bar (File | Edit | View | History | Window) & Nav History
  // =========================================================================

  function captureCurrentNavEntry() {
    const srv = getActiveServer();
    const cs = getActiveChatSpace(srv);
    const ch = getActiveChannel(srv);
    const loc = findBranchLocation(state.activeBranchId);
    const curArt = ((srv.knowledgeBase && srv.knowledgeBase.articles) || []).find((a) => a.id === state.activeKbArticleId);

    let key = `${srv.id}|`;
    let label = srv.shortName;
    let sub = srv.name;

    if (state.specialView === 'home') {
      key += 'home';
      label = t('nav.home');
      sub = srv.shortName;
    } else if (state.specialView === 'dms-hub' || (state.specialView === 'chat-hub' && state.chatHubMode === 'dms')) {
      const dmPeer = state.activeDmUserId ? getUser(state.activeDmUserId) : null;
      key += `dms|${state.activeDmUserId || ''}`;
      label = dmPeer ? dmPeer.name : t('nav.dmsHub');
      sub = `${t('nav.dmsHub')} · Telegram`;
    } else if (state.specialView === 'discord-hub' || state.specialView === 'chat-hub') {
      key += `discord|${cs ? cs.id : ''}|${ch ? ch.id : ''}`;
      label = ch ? `${ch.kind === 'voice' ? '' : '#'}${ch.name}` : t('nav.discordHub');
      sub = `${cs ? cs.name : t('nav.discordHub')} · Discord`;
    } else if (state.specialView === 'obsidian-graph') {
      key += `graph`;
      label = t('nav.obsidianGraph');
      sub = srv.shortName;
    } else if (state.specialView === 'boards-hub') {
      key += `boards-hub`;
      label = t('nav.boardsHub');
      sub = srv.shortName;
    } else if (state.specialView === 'studio-hub') {
      key += `studio-hub`;
      label = t('nav.studioHub');
      sub = srv.shortName;
    } else if (state.specialView === 'server-analytics') {
      const subView = state.serverAnalyticsSubView === 'players' ? 'players' : 'overview';
      key += `analytics|${subView}`;
      label = subView === 'players' ? 'Статистика игроков' : t('nav.serverStatus');
      sub = srv.shortName;
    } else if (state.specialView === 'tickets-hub') {
      key += `tickets-hub`;
      label = t('nav.ticketsHubTitle');
      sub = srv.shortName;
    } else if (state.specialView === 'finance-hub') {
      key += `finance-hub`;
      label = t('nav.financeHub');
      sub = srv.shortName;
    } else if (state.specialView === 'moderation-hub') {
      key += `moderation-hub`;
      label = t('nav.moderationHubTitle');
      sub = srv.shortName;
    } else if (state.specialView === 'github-hub') {
      key += `github-hub`;
      label = t('nav.githubHubTitle');
      sub = srv.shortName;
    } else if (loc && loc.branch && (loc.branch.type === 'kb' || loc.branch.type === 'kb-view')) {
      key += `kb|${loc.branch.id}|${curArt ? curArt.id : ''}`;
      label = curArt ? curArt.title.split('—')[0].trim() : tr(loc.branch.name);
      sub = `${srv.shortName} · ${t('nav.knowledgeBase')}`;
    } else {
      const mode = state.devViewMode || 'board';
      key += `branch|${loc ? loc.branch.id : state.activeBranchId}|${mode}`;
      label = loc && loc.branch ? tr(loc.branch.name) : t('nav.boards');
      sub = `${srv.shortName} · ${loc && loc.space ? tr(loc.space.name) : ''}`;
    }

    return {
      key,
      label,
      sub,
      serverId: srv.id,
      specialView: state.specialView || null,
      branchId: state.activeBranchId,
      devViewMode: state.devViewMode || 'board',
      chatSpaceId: state.activeChatSpaceId,
      channelId: state.activeChannelId,
      dmUserId: state.activeDmUserId,
      kbId: state.activeKbArticleId,
      serverAnalyticsSubView: state.serverAnalyticsSubView || 'overview'
    };
  }

  function recordNavHistorySnapshot() {
    if (state.isRestoringHistory) return;
    const entry = captureCurrentNavEntry();
    const cur = state.navHistory[state.navHistoryIdx];
    if (cur && cur.key === entry.key) return;
    if (state.navHistoryIdx < state.navHistory.length - 1) {
      state.navHistory = state.navHistory.slice(0, state.navHistoryIdx + 1);
    }
    state.navHistory.push(entry);
    if (state.navHistory.length > 24) {
      state.navHistory.shift();
    }
    state.navHistoryIdx = state.navHistory.length - 1;
  }

  function applyNavHistoryEntry(entry) {
    if (!entry) return;
    state.isRestoringHistory = true;
    try {
      if (entry.serverId && entry.serverId !== state.activeServerId) {
        const srvObj = state.servers.find((s) => s.id === entry.serverId);
        if (srvObj) {
          state.activeServerId = srvObj.id;
          state.obsPinnedNodeId = null;
          state.obsPinnedEdge = null;
          state.obsSelectedNodeId = null;
        }
      }
      state.specialView = entry.specialView || null;
      if (state.specialView === 'dms-hub') {
        state.chatHubMode = 'dms';
      } else if (state.specialView === 'discord-hub') {
        state.chatHubMode = 'servers';
      }
      if (entry.branchId) state.activeBranchId = entry.branchId;
      if (entry.devViewMode) state.devViewMode = entry.devViewMode;
      if (entry.chatSpaceId !== undefined) state.activeChatSpaceId = entry.chatSpaceId;
      if (entry.channelId !== undefined) state.activeChannelId = entry.channelId;
      if (entry.dmUserId !== undefined) state.activeDmUserId = entry.dmUserId;
      if (entry.kbId) state.activeKbArticleId = entry.kbId;
      if (entry.serverAnalyticsSubView) state.serverAnalyticsSubView = entry.serverAnalyticsSubView;
      else if (state.specialView === 'server-analytics') state.serverAnalyticsSubView = 'overview';
      renderAll();
    } finally {
      state.isRestoringHistory = false;
    }
  }

  function navigateHistoryDelta(delta) {
    const nextIdx = state.navHistoryIdx + delta;
    if (nextIdx < 0 || nextIdx >= state.navHistory.length) return;
    state.navHistoryIdx = nextIdx;
    applyNavHistoryEntry(state.navHistory[nextIdx]);
  }

  function jumpToHistoryIndex(idx) {
    if (idx < 0 || idx >= state.navHistory.length) return;
    state.navHistoryIdx = idx;
    applyNavHistoryEntry(state.navHistory[idx]);
  }

  function buildMenubarDropdownItems(menuId) {
    const lang = typeof getActiveLang === 'function' ? getActiveLang() : 'ru';
    const isEn = lang === 'en';
    const isUk = lang === 'uk';
    const L = (ru, uk, en) => (isEn ? en : isUk ? uk : ru);
    const srv = getActiveServer();
    const prefs = typeof getActiveUserPrefs === 'function' ? getActiveUserPrefs() : { uiScale: 1 };
    const scalePct = Math.round((prefs.uiScale || 1) * 100);
    const sidebarVisible = window.innerWidth >= 1024 ? Boolean(state.railExpanded) : state.mobileNavOpen;
    const isFullscreen = Boolean(document.fullscreenElement);
    const loc = findBranchLocation(state.activeBranchId);
    const onStandardBranch = !state.specialView && loc && loc.branch && loc.branch.type !== 'kb-view' && loc.branch.type !== 'chat';

    if (menuId === 'file') {
      return [
        { type: 'section', label: L('Создание', 'Створення', 'Create') },
        { action: 'new-task', icon: 'plus', tone: 'purple', label: L('Создать задачу', 'Створити завдання', 'New Task'), kbd: 'Alt+N' },
        { action: 'new-space', icon: 'layers', tone: 'indigo', label: L('Создать пространство', 'Створити простір', 'New Space') },
        { action: 'new-channel', icon: 'hash', tone: 'emerald', label: L('Новый канал (Чат / Голос)', 'Новий канал (Чат / Голос)', 'New Channel') },
        { action: 'new-server', icon: 'server', tone: 'sky', label: L('Подключить сервер', 'Підключити сервер', 'Connect Server') },
        { type: 'sep' },
        { action: 'quick-search', icon: 'search', tone: 'slate', label: L('Быстрый поиск...', 'Швидкий пошук...', 'Quick Search...'), kbd: 'Ctrl+K' },
        { action: 'open-settings', icon: 'cog', tone: 'slate', label: L('Настройки профиля...', 'Налаштування профілю...', 'Settings...'), kbd: 'Ctrl+,' },
        { type: 'sep' },
        { action: 'export-snapshot', icon: 'database', tone: 'amber', label: L('Экспорт профиля и данных (.json)', 'Експорт профілю та даних (.json)', 'Export Profile & Snapshot (.json)') },
        { action: 'import-snapshot', icon: 'folder', tone: 'emerald', label: L('Импорт профиля и данных (.json)', 'Імпорт профілю та даних (.json)', 'Import Profile & Snapshot (.json)') },
        { action: 'reload-app', icon: 'refresh', tone: 'slate', label: L('Перезагрузить приложение', 'Перезавантажити застосунок', 'Reload Workspace'), kbd: 'Ctrl+R' },
        { type: 'sep' },
        { action: 'app-exit', icon: 'log-out', tone: 'rose', label: t('menu.exit') }
      ];
    }

    if (menuId === 'edit') {
      const edEl = state.lastEditableFocusEl && document.contains(state.lastEditableFocusEl) ? state.lastEditableFocusEl : null;
      const canEditFocused = Boolean(edEl && !edEl.readOnly && !edEl.disabled);
      return [
        { action: 'edit-undo', icon: 'refresh', tone: 'slate', label: L('Отменить', 'Скасувати', 'Undo'), kbd: 'Ctrl+Z', disabled: !canEditFocused },
        { action: 'edit-redo', icon: 'refresh', tone: 'slate', label: L('Повторить', 'Повторити', 'Redo'), kbd: 'Ctrl+Y', disabled: !canEditFocused },
        { type: 'sep' },
        { action: 'edit-cut', icon: 'edit', tone: 'slate', label: L('Вырезать', 'Вирізати', 'Cut'), kbd: 'Ctrl+X', disabled: !canEditFocused },
        { action: 'edit-copy', icon: 'clipboard', tone: 'sky', label: L('Копировать', 'Копіювати', 'Copy'), kbd: 'Ctrl+C' },
        { action: 'edit-paste', icon: 'clipboard', tone: 'emerald', label: L('Вставить', 'Вставити', 'Paste'), kbd: 'Ctrl+V', disabled: !canEditFocused },
        { action: 'edit-select-all', icon: 'check-square', tone: 'indigo', label: L('Выделить всё', 'Виділити все', 'Select All'), kbd: 'Ctrl+A', disabled: !edEl },
        { type: 'sep' },
        { action: 'quick-search', icon: 'search', tone: 'purple', label: L('Поиск', 'Пошук', 'Search'), kbd: 'Ctrl+K' }
      ];
    }

    if (menuId === 'view') {
      return [
        { type: 'section', label: L('Панели и разделы', 'Панелі та розділи', 'Panels & Views') },
        { action: 'toggle-sidebar', checked: sidebarVisible, label: L('Боковая панель', 'Бічна панель', 'Sidebar'), kbd: 'Ctrl+\\' },
        { action: 'toggle-ai-panel', checked: Boolean(state.rightPanelOpen), label: L('Панель ИИ-Агента', 'Панель ШІ-Агента', 'AI Agent Drawer'), kbd: 'Ctrl+Shift+\\' },
        { type: 'sep' },
        { action: 'open-special', val: 'home', checked: state.specialView === 'home', label: t('nav.home') },
        { action: 'view-board', checked: onStandardBranch && state.devViewMode === 'board', label: t('view.board') },
        { action: 'view-list', checked: onStandardBranch && state.devViewMode === 'list', label: t('view.list') },
        { action: 'open-special', val: 'obsidian-graph', checked: state.specialView === 'obsidian-graph', label: t('nav.obsidianGraph') },
        { action: 'open-special', val: 'boards-hub', checked: state.specialView === 'boards-hub', label: t('nav.boardsHub') },
        { action: 'open-special', val: 'studio-hub', checked: state.specialView === 'studio-hub', label: t('nav.studioHub') },
        { action: 'open-special', val: 'github-hub', checked: state.specialView === 'github-hub', label: t('nav.githubHubTitle') },
        { action: 'open-special', val: 'dms-hub', checked: state.specialView === 'dms-hub', label: t('nav.dmsHub') },
        { action: 'open-special', val: 'discord-hub', checked: state.specialView === 'discord-hub', label: t('nav.discordHub') },
        { action: 'open-special', val: 'server-analytics', checked: state.specialView === 'server-analytics', label: t('nav.serverStatus') },
        { action: 'open-special', val: 'tickets-hub', checked: state.specialView === 'tickets-hub', label: t('nav.ticketsHubTitle') },
        { action: 'open-special', val: 'finance-hub', checked: state.specialView === 'finance-hub', label: t('nav.financeHub') },
        { action: 'open-special', val: 'moderation-hub', checked: state.specialView === 'moderation-hub', label: t('nav.moderationHubTitle') },
        { type: 'sep' },
        { type: 'section', label: `${L('Масштаб', 'Масштаб', 'Scale')} · ${scalePct}%` },
        { action: 'zoom-reset', icon: 'refresh', tone: 'slate', label: L('Сбросить масштаб (100%)', 'Скинути масштаб (100%)', 'Actual Size (100%)'), kbd: 'Ctrl+0' },
        { action: 'zoom-in', icon: 'plus', tone: 'slate', label: L('Увеличить масштаб', 'Збільшити масштаб', 'Zoom In'), kbd: 'Ctrl++', disabled: scalePct >= 120 },
        { action: 'zoom-out', icon: 'minus', tone: 'slate', label: L('Уменьшить масштаб', 'Зменшити масштаб', 'Zoom Out'), kbd: 'Ctrl+-', disabled: scalePct <= 85 },
        { type: 'sep' },
        ...THEME_OPTIONS.map((opt) => ({
          action: 'set-theme',
          val: opt.id,
          checked: state.theme === opt.id,
          label: `${L('Тема:', 'Тема:', 'Theme:')} ${tr(opt.label)}`
        })),
        { type: 'sep' },
        { action: 'set-density', val: 'comfort', checked: loadDisplayDensityPreference() === 'comfort', label: `${L('Плотность:', 'Щільність:', 'Density:')} ${t('settings.scale.densityComfort')}` },
        { action: 'set-density', val: 'compact', checked: loadDisplayDensityPreference() === 'compact', label: `${L('Плотность:', 'Щільність:', 'Density:')} ${t('settings.scale.densityCompact')}` },
        { type: 'sep' },
        { action: 'toggle-fullscreen', checked: isFullscreen, label: L('Полноэкранный режим', 'Повноекранний режим', 'Toggle Full Screen'), kbd: 'F11' },
        { action: 'reload-app', icon: 'refresh', tone: 'slate', label: L('Обновить окно', 'Оновити вікно', 'Force Reload'), kbd: 'Ctrl+R' }
      ];
    }

    if (menuId === 'history') {
      const canBack = state.navHistoryIdx > 0;
      const canFwd = state.navHistoryIdx >= 0 && state.navHistoryIdx < state.navHistory.length - 1;
      const recentList = state.navHistory
        .map((h, i) => ({ h, i }))
        .slice(-8)
        .reverse();
      return [
        { action: 'hist-back', icon: 'chevron-left', tone: 'slate', label: L('Назад', 'Назад', 'Back'), kbd: 'Alt+←', disabled: !canBack },
        { action: 'hist-forward', icon: 'arrow-right', tone: 'slate', label: L('Вперёд', 'Вперед', 'Forward'), kbd: 'Alt+→', disabled: !canFwd },
        { type: 'sep' },
        { type: 'section', label: L('Недавно открытые', 'Нещодавно відкриті', 'Recently Viewed') },
        ...(recentList.length
          ? recentList.map(({ h, i }) => ({
              action: 'hist-jump',
              val: String(i),
              checked: i === state.navHistoryIdx,
              label: `${h.label}${h.sub ? ` — ${h.sub}` : ''}`
            }))
          : [{ action: 'noop', label: L('История пока пуста', 'Історія поки порожня', 'No history yet'), disabled: true }]),
        { type: 'sep' },
        { action: 'hist-clear', icon: 'trash', tone: 'rose', label: L('Очистить историю', 'Очистити історію', 'Clear History'), disabled: state.navHistory.length <= 1 }
      ];
    }

    // 'window'
    return [
      { type: 'section', label: `${L('Рабочие области', 'Робочі області', 'Workspaces')} (${srv.shortName})` },
      ...state.servers.map((s) => ({
        action: 'switch-server',
        val: s.id,
        checked: s.id === state.activeServerId,
        label: s.name
      })),
      { type: 'sep' },
      { action: 'toggle-sidebar', checked: sidebarVisible, label: L('Показать боковую панель', 'Показати бічну панель', 'Show Sidebar') },
      { action: 'toggle-ai-panel', checked: Boolean(state.rightPanelOpen), label: L('Панель ИИ-Агента', 'Панель ШІ-Агента', 'AI Agent Panel'), kbd: 'Ctrl+\\' },
      { action: 'toggle-fullscreen', checked: isFullscreen, label: L('Во весь экран', 'На весь екран', 'Full Screen'), kbd: 'F11' },
      { type: 'sep' },
      { action: 'close-overlays', icon: 'close', tone: 'slate', label: L('Закрыть меню и окна', 'Закрити меню та вікна', 'Close Popovers & Modals'), kbd: 'Esc' },
      { type: 'sep' },
      { action: 'window-minimize', icon: 'minus', tone: 'slate', label: t('menu.minimizeWindow') },
      { action: 'window-close', icon: 'close', tone: 'rose', label: t('menu.closeWindow') }
    ];
  }

  function executeMenubarAction(action, val) {
    state.openMenuBarId = null;
    const edEl = state.lastEditableFocusEl && document.contains(state.lastEditableFocusEl) ? state.lastEditableFocusEl : null;

    if (action === 'new-task') { openNewTaskModal(); return; }
    if (action === 'new-space') { openSpaceModal(null); return; }
    if (action === 'new-channel') { openChannelModal(null, 'text'); return; }
    if (action === 'new-server') { openNewServerModal(); return; }
    if (action === 'quick-search') { openQuickSearch(true); return; }
    if (action === 'open-settings') { openProfileModal('profile'); return; }
    if (action === 'reload-app') { window.location.reload(); return; }
    if (action === 'app-exit') {
      renderDesktopMenubar();
      triggerAppExit();
      return;
    }
    if (action === 'window-minimize') {
      renderDesktopMenubar();
      setAppWindowMode('minimized');
      return;
    }
    if (action === 'window-close') {
      renderDesktopMenubar();
      triggerAppWindowClose();
      return;
    }

    if (action === 'export-snapshot') {
      exportWorkspaceProfileSnapshot();
      renderDesktopMenubar();
      return;
    }

    if (action === 'import-snapshot') {
      const impInp = document.getElementById('workspace-snapshot-import-file');
      if (impInp) impInp.click();
      renderDesktopMenubar();
      return;
    }

    if (action === 'edit-undo' || action === 'edit-redo' || action === 'edit-cut' || action === 'edit-copy' || action === 'edit-paste' || action === 'edit-select-all') {
      if (action === 'edit-copy') {
        const winSel = window.getSelection ? String(window.getSelection()) : '';
        const inputSel = edEl && edEl.selectionEnd > edEl.selectionStart ? edEl.value.slice(edEl.selectionStart, edEl.selectionEnd) : '';
        const copyStr = inputSel || winSel || `${getActiveServer().shortName} · ${captureCurrentNavEntry().label}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(copyStr).catch(() => {});
        }
        showToast(inputSel || winSel ? 'Скопировано в буфер обмена' : `Скопировано: ${copyStr}`, 'info');
      } else if (edEl) {
        edEl.focus();
        if (action === 'edit-select-all') {
          if (typeof edEl.select === 'function') edEl.select();
        } else if (action === 'edit-paste' && navigator.clipboard && navigator.clipboard.readText) {
          navigator.clipboard.readText().then((txt) => {
            if (!txt) return;
            const s = edEl.selectionStart || 0;
            const e = edEl.selectionEnd || 0;
            edEl.value = edEl.value.slice(0, s) + txt + edEl.value.slice(e);
            edEl.setSelectionRange(s + txt.length, s + txt.length);
            edEl.dispatchEvent(new Event('input', { bubbles: true }));
          }).catch(() => {});
        } else {
          const cmdMap = { 'edit-undo': 'undo', 'edit-redo': 'redo', 'edit-cut': 'cut' };
          try { document.execCommand(cmdMap[action]); } catch (_) {}
        }
      }
      renderDesktopMenubar();
      return;
    }

    if (action === 'toggle-sidebar') {
      toggleDesktopSidebar();
      return;
    }
    if (action === 'toggle-ai-panel') {
      state.rightPanelOpen = !state.rightPanelOpen;
      renderTopbar();
      renderGlobalNavRail();
      renderRightPanel();
      return;
    }
    if (action === 'view-board' || action === 'view-list') {
      const targetMode = action === 'view-list' ? 'list' : 'board';
      state.devViewMode = targetMode;
      if (window.LaconioClickUpTasks) {
        state.specialView = 'tasks-hub';
        state.spacesPanelOpen = false;
        renderAll();
        if (typeof window.LaconioClickUpTasks.setViewType === 'function') {
          window.LaconioClickUpTasks.setViewType(targetMode);
        }
        return;
      }
      state.specialView = null;
      const loc = findBranchLocation(state.activeBranchId);
      if (!loc || loc.branch.type === 'kb-view' || loc.branch.type === 'chat') {
        const dev = findFirstBranchByType('dev-board');
        if (dev) state.activeBranchId = dev.branch.id;
      }
      renderAll();
      return;
    }
    if (action === 'open-special') {
      openSpecialView(val);
      return;
    }
    if (action === 'zoom-in' || action === 'zoom-out' || action === 'zoom-reset') {
      const uid = getCurrentSimUser().id;
      const prefs = getActiveUserPrefs();
      const steps = [0.85, 0.9, 0.95, 1.0, 1.05, 1.1, 1.15, 1.2];
      let nextScale = 1.0;
      if (action === 'zoom-in') {
        nextScale = steps.find((s) => s > (prefs.uiScale || 1) + 0.001) || 1.2;
      } else if (action === 'zoom-out') {
        nextScale = [...steps].reverse().find((s) => s < (prefs.uiScale || 1) - 0.001) || 0.85;
      }
      const nextPrefs = Object.assign({}, prefs, { uiScale: nextScale });
      if (action === 'zoom-reset') nextPrefs.fontSizePx = loadDisplayDensityPreference() === 'compact' ? 13 : 14;
      saveUserRegionalPrefs(uid, nextPrefs);
      renderAll();
      showToast(`Масштаб интерфейса: ${Math.round(nextScale * 100)}%`, 'info');
      return;
    }
    if (action === 'set-density') {
      const norm = applyDisplayDensity(val);
      renderAll();
      showToast(norm === 'compact' ? t('settings.scale.densityCompact') : t('settings.scale.densityComfort'), 'info');
      return;
    }
    if (action === 'set-theme') {
      const nextTheme = val === 'dark' ? 'dark' : 'light';
      state.theme = nextTheme;
      saveThemePreference(nextTheme);
      if (state.modal && state.modal.type === 'profile') state.modal.draftTheme = nextTheme;
      renderTopbar();
      renderDesktopMenubar();
      showToast(`Тема: ${getThemeMeta(nextTheme).label}`, 'info');
      return;
    }
    if (action === 'toggle-fullscreen') {
      if (document.fullscreenElement) {
        if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      } else if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
      renderDesktopMenubar();
      return;
    }
    if (action === 'hist-back') { navigateHistoryDelta(-1); return; }
    if (action === 'hist-forward') { navigateHistoryDelta(1); return; }
    if (action === 'hist-jump') { jumpToHistoryIndex(Number(val)); return; }
    if (action === 'hist-clear') {
      const cur = captureCurrentNavEntry();
      state.navHistory = [cur];
      state.navHistoryIdx = 0;
      renderDesktopMenubar();
      return;
    }
    if (action === 'switch-server') {
      switchServer(val);
      return;
    }
    if (action === 'close-overlays') {
      closeUserHoverCard();
      closeContextMenu();
      closeModal();
      if (state.moduleWindow) closeModuleWindow();
      state.openPopover = null;
      state.openMenuBarId = null;
      renderAll();
      return;
    }
    renderDesktopMenubar();
  }

  // =========================================================================
  // App Window State Overlay (Minimize / Close Window / Exit App) &
  // Test Module Panels Wiring + Standalone Floating Window (v0.19.0)
  // =========================================================================

  function getAppWindowStateRoot() {
    let el = document.getElementById('app-window-state-root');
    if (!el) {
      el = document.createElement('div');
      el.id = 'app-window-state-root';
      el.className = 'app-win-overlay hidden';
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }

  function renderAppWindowState() {
    const root = getAppWindowStateRoot();
    const appEl = document.getElementById('app');
    const mode = state.appWindowMode;
    const lang = typeof getActiveLang === 'function' ? getActiveLang() : 'ru';
    const L = (ru, uk, en) => (lang === 'en' ? en : lang === 'uk' ? uk : ru);

    if (appEl) {
      appEl.classList.toggle('is-app-minimized', mode === 'minimized');
      appEl.classList.toggle('is-app-hidden-frame', mode === 'closed' || mode === 'exited');
    }

    if (!mode) {
      root.className = 'app-win-overlay hidden';
      root.innerHTML = '';
      return;
    }

    if (mode === 'minimized') {
      root.className = 'app-win-overlay is-minimized';
      root.innerHTML = `
        <button type="button" class="app-win-restore-pill" data-app-win-restore="1" title="${esc(L('Развернуть окно (Esc)', 'Розгорнути вікно (Esc)', 'Restore window (Esc)'))}">
          <span class="app-win-pill-mark" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 1022 1021" fill="none">
              <path fill="#ff9900" d="M441.7,0H28.15C12.6,0,0,12.6,0,28.15v334.04c0,15.55,12.6,28.15,28.15,28.15h281.78c15.55,0,28.15-12.6,28.15-28.15v-54.36c0-15.55-12.6-28.15-28.15-28.15h-171.68c-15.55,0-28.15-12.6-28.15-28.15v-113.85c0-15.55,12.6-28.15,28.15-28.15h193.92c15.55,0,28.15,12.6,28.15,28.15v290.67c0,15.55-12.6,28.15-28.15,28.15H79.3c-15.55,0-28.15,12.6-28.15,28.15v50.46c0,15.55,12.6,28.15,28.15,28.15h252.86c15.55,0,28.15,12.6,28.15,28.15v290.67c0,15.55-12.6,28.15-28.15,28.15h-193.92c-15.55,0-28.15-12.6-28.15-28.15v-113.85c0-15.55,12.6-28.15,28.15-28.15h171.68c15.55,0,28.15-12.6,28.15-28.15v-54.36c0-15.55-12.6-28.15-28.15-28.15H28.15c-15.55,0-28.15,12.6-28.15,28.15v334.6c0,15.55,12.6,28.15,28.15,28.15h413.56c15.55,0,28.15-12.6,28.15-28.15V28.15c0-15.55-12.6-28.15-28.15-28.15Z"/>
              <path fill="#ff9900" d="M883.76,279.69h-171.68c-15.55,0-28.15,12.6-28.15,28.15v54.36c0,15.55,12.6,28.15,28.15,28.15h281.78c15.55,0,28.15-12.6,28.15-28.15V28.15c0-15.55-12.6-28.15-28.15-28.15h-413.56c-15.55,0-28.15,12.6-28.15,28.15v964.04c0,15.55,12.6,28.15,28.15,28.15h413.56c15.55,0,28.15-12.6,28.15-28.15v-334.6c0-15.55-12.6-28.15-28.15-28.15h-281.78c-15.55,0-28.15,12.6-28.15,28.15v54.36c0,15.55,12.6,28.15,28.15,28.15h171.68c15.55,0,28.15,12.6,28.15,28.15v113.85c0,15.55-12.6,28.15-28.15,28.15h-193.92c-15.55,0-28.15-12.6-28.15-28.15v-290.67c0-15.55,12.6-28.15,28.15-28.15h252.86c15.55,0,28.15-12.6,28.15-28.15v-50.46c0-15.55-12.6-28.15-28.15-28.15h-252.86c-15.55,0-28.15-12.6-28.15-28.15V137.69c0-15.55,12.6-28.15,28.15-28.15h193.92c15.55,0,28.15,12.6,28.15,28.15v113.85c0,15.55-12.6,28.15-28.15,28.15Z"/>
            </svg>
          </span>
          <span class="app-win-pill-text">${esc(L('Hub Laconio — Развернуть окно', 'Hub Laconio — Розгорнути вікно', 'Hub Laconio — Restore Window'))}</span>
          <span class="app-win-pill-icon">${iconSvg('maximize', 13)}</span>
        </button>
      `;
      return;
    }

    const isExit = mode === 'exited';
    const title = isExit
      ? L('Вы вышли из приложения', 'Ви вийшли із застосунку', 'You have exited the app')
      : L('Окно закрыто', 'Вікно закрито', 'Window Closed');
    const desc = isExit
      ? L('Вы вышли из приложения. Эту вкладку можно закрыть.', 'Ви вийшли із застосунку. Цю вкладку можна закрити.', 'You have exited the application. You can safely close this tab.')
      : L('Сессия рабочего пространства сохранена. Эту вкладку браузера можно закрыть.', 'Сесію робочого простору збережено. Цю вкладку браузера можна закрити.', 'Your workspace session is saved. You can safely close this browser tab.');
    const btnLabel = isExit
      ? L('Войти снова / Вернуться', 'Увійти знову / Повернутися', 'Sign In Again / Return')
      : L('Вернуться в Hub Laconio', 'Повернутися в Hub Laconio', 'Return to Hub Laconio');

    root.className = 'app-win-overlay is-card-screen';
    root.innerHTML = `
      <div class="app-win-card" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="app-win-card-logo" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 1022 1021" fill="none">
            <path fill="#ff9900" d="M441.7,0H28.15C12.6,0,0,12.6,0,28.15v334.04c0,15.55,12.6,28.15,28.15,28.15h281.78c15.55,0,28.15-12.6,28.15-28.15v-54.36c0-15.55-12.6-28.15-28.15-28.15h-171.68c-15.55,0-28.15-12.6-28.15-28.15v-113.85c0-15.55,12.6-28.15,28.15-28.15h193.92c15.55,0,28.15,12.6,28.15,28.15v290.67c0,15.55-12.6,28.15-28.15,28.15H79.3c-15.55,0-28.15,12.6-28.15,28.15v50.46c0,15.55,12.6,28.15,28.15,28.15h252.86c15.55,0,28.15,12.6,28.15,28.15v290.67c0,15.55-12.6,28.15-28.15,28.15h-193.92c-15.55,0-28.15-12.6-28.15-28.15v-113.85c0-15.55,12.6-28.15,28.15-28.15h171.68c15.55,0,28.15-12.6,28.15-28.15v-54.36c0-15.55-12.6-28.15-28.15-28.15H28.15c-15.55,0-28.15,12.6-28.15,28.15v334.6c0,15.55,12.6,28.15,28.15,28.15h413.56c15.55,0,28.15-12.6,28.15-28.15V28.15c0-15.55-12.6-28.15-28.15-28.15Z"/>
            <path fill="#ff9900" d="M883.76,279.69h-171.68c-15.55,0-28.15,12.6-28.15,28.15v54.36c0,15.55,12.6,28.15,28.15,28.15h281.78c15.55,0,28.15-12.6,28.15-28.15V28.15c0-15.55-12.6-28.15-28.15-28.15h-413.56c-15.55,0-28.15,12.6-28.15,28.15v964.04c0,15.55,12.6,28.15,28.15,28.15h413.56c15.55,0,28.15-12.6,28.15-28.15v-334.6c0-15.55-12.6-28.15-28.15-28.15h-281.78c-15.55,0-28.15,12.6-28.15,28.15v54.36c0,15.55,12.6,28.15,28.15,28.15h171.68c15.55,0,28.15,12.6,28.15,28.15v113.85c0,15.55-12.6,28.15-28.15,28.15h-193.92c-15.55,0-28.15-12.6-28.15-28.15v-290.67c0-15.55,12.6-28.15,28.15-28.15h252.86c15.55,0,28.15-12.6,28.15-28.15v-50.46c0-15.55-12.6-28.15-28.15-28.15h-252.86c-15.55,0-28.15-12.6-28.15-28.15V137.69c0-15.55,12.6-28.15,28.15-28.15h193.92c15.55,0,28.15,12.6,28.15,28.15v113.85c0,15.55-12.6,28.15-28.15,28.15Z"/>
          </svg>
        </div>
        <h2 class="app-win-card-title">${esc(title)}</h2>
        <p class="app-win-card-desc">${esc(desc)}</p>
        <div class="app-win-card-actions">
          <button type="button" class="btn btn-primary" data-app-win-restore="1">${esc(btnLabel)}</button>
        </div>
      </div>
    `;
  }

  function setAppWindowMode(mode) {
    state.appWindowMode = mode || null;
    if (mode) {
      state.openMenuBarId = null;
      state.openPopover = null;
      closeUserHoverCard();
      closeContextMenu();
    }
    renderAppWindowState();
  }

  function tryCloseBrowserTab() {
    try { window.open('', '_self'); } catch (_) {}
    try { window.close(); } catch (_) {}
  }

  function triggerAppWindowClose() {
    if (typeof saveAccountWorkspaceSnapshot === 'function') {
      try { saveAccountWorkspaceSnapshot(); } catch (_) {}
    }
    tryCloseBrowserTab();
    setAppWindowMode('closed');
  }

  function triggerAppExit() {
    if (typeof saveAccountWorkspaceSnapshot === 'function') {
      try { saveAccountWorkspaceSnapshot(); } catch (_) {}
    }
    tryCloseBrowserTab();
    setAppWindowMode('exited');
  }

  function getTestModuleMeta(moduleId) {
    if (moduleId === 'tickets-hub') {
      return {
        id: 'tickets-hub',
        title: t('nav.ticketsHubTitle'),
        shortTitle: t('nav.ticketsHub'),
        icon: 'ticket',
        color: '#3b82f6',
        globalName: 'LaconioTickets'
      };
    }
    if (moduleId === 'finance-hub') {
      return {
        id: 'finance-hub',
        title: t('nav.financeHub'),
        shortTitle: t('nav.financeHub'),
        icon: 'wallet',
        color: '#10b981',
        globalName: 'LaconioFinance'
      };
    }
    if (moduleId === 'moderation-hub') {
      return {
        id: 'moderation-hub',
        title: t('nav.moderationHubTitle'),
        shortTitle: t('nav.moderationHub'),
        icon: 'shield',
        color: '#f59e0b',
        globalName: 'LaconioModeration'
      };
    }
    if (moduleId === 'boards-hub') {
      return {
        id: 'boards-hub',
        title: t('nav.boardsHub'),
        shortTitle: t('nav.boardsHubShort'),
        icon: 'boards',
        color: '#7b68ee',
        globalName: 'LaconioBoards'
      };
    }
    if (moduleId === 'studio-hub') {
      return {
        id: 'studio-hub',
        title: t('nav.studioHub'),
        shortTitle: t('rail.studio'),
        icon: 'studio',
        color: '#7b68ee',
        globalName: 'LaconioStudio'
      };
    }
    if (moduleId === 'github-hub') {
      return {
        id: 'github-hub',
        title: t('nav.githubHubTitle'),
        shortTitle: t('nav.githubHub'),
        icon: 'github',
        color: 'var(--accent-primary)',
        globalName: 'LaconioGitHub'
      };
    }
    return null;
  }

  function getTicketsUnreadCountSafe() {
    try {
      if (window.LaconioTickets && typeof window.LaconioTickets.getUnreadCount === 'function') {
        const n = Number(window.LaconioTickets.getUnreadCount());
        return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
      }
    } catch (_) {}
    return 0;
  }

  function getModerationPendingCountSafe() {
    try {
      if (window.LaconioModeration && typeof window.LaconioModeration.getPendingCount === 'function') {
        const n = Number(window.LaconioModeration.getPendingCount());
        return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
      }
    } catch (_) {}
    return 0;
  }

  function getGitHubAlertCountSafe() {
    try {
      if (!hasRolePerm(state.activeRoleId, 'githubAccess')) return 0;
      const ctx = buildLaconioContext();
      if (window.LaconioGitHub && typeof window.LaconioGitHub.getAlertCount === 'function') {
        const n = Number(window.LaconioGitHub.getAlertCount(ctx));
        return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
      }
      if (window.LaconioGitHubCore && typeof window.LaconioGitHubCore.getAlertCount === 'function') {
        const n = Number(window.LaconioGitHubCore.getAlertCount(ctx));
        return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
      }
    } catch (_) {}
    return 0;
  }

  function refreshBadges() {
    const unread = getTicketsUnreadCountSafe();
    const sidebarBadge = document.getElementById('sidebar-tickets-unread-badge');
    if (sidebarBadge) {
      sidebarBadge.textContent = String(unread);
      sidebarBadge.classList.toggle('hidden', unread <= 0);
      sidebarBadge.title = `${t('nav.ticketsHubTitle')}: ${unread}`;
    }
    document.querySelectorAll('[data-tickets-unread-badge]').forEach((el) => {
      el.textContent = String(unread);
      el.classList.toggle('hidden', unread <= 0);
    });
    const modPending = getModerationPendingCountSafe();
    const modSidebarBadge = document.getElementById('sidebar-moderation-unread-badge');
    if (modSidebarBadge) {
      modSidebarBadge.textContent = modPending > 99 ? '99+' : String(modPending);
      modSidebarBadge.classList.toggle('hidden', modPending <= 0);
      modSidebarBadge.title = `${t('nav.moderationHubTitle')}: ${modPending}`;
    }
    document.querySelectorAll('[data-moderation-unread-badge]').forEach((el) => {
      el.textContent = modPending > 99 ? '99+' : String(modPending);
      el.classList.toggle('hidden', modPending <= 0);
    });
    const ghAlerts = getGitHubAlertCountSafe();
    const ghSidebarBadge = document.getElementById('sidebar-github-alert-badge');
    if (ghSidebarBadge) {
      ghSidebarBadge.textContent = ghAlerts > 99 ? '99+' : String(ghAlerts);
      ghSidebarBadge.classList.toggle('hidden', ghAlerts <= 0);
      ghSidebarBadge.title = `${t('nav.githubHubTitle')}: ${ghAlerts}`;
    }
    document.querySelectorAll('[data-github-alert-badge]').forEach((el) => {
      el.textContent = ghAlerts > 99 ? '99+' : String(ghAlerts);
      el.classList.toggle('hidden', ghAlerts <= 0);
    });
    if (window.LaconioInbox && typeof window.LaconioInbox.refresh === 'function') {
      try { window.LaconioInbox.refresh(); } catch (_) {}
    }
    if (window.LaconioGuide && typeof window.LaconioGuide.refresh === 'function') {
      try { window.LaconioGuide.refresh(); } catch (_) {}
    }
  }

  function buildLaconioContext() {
    const prefs = typeof getActiveUserPrefs === 'function' ? getActiveUserPrefs() : {};
    const effectiveTheme = getEffectiveTheme(state.theme);
    return {
      state,
      currentServer: getActiveServer(),
      servers: state.servers || [],
      roles: state.roles || [],
      members: (state.users || []).filter((u) => !u.isAI),
      users: state.users || [],
      activeServerId: state.activeServerId,
      activeBranchId: state.activeBranchId,
      specialView: state.specialView || null,
      expandedSpaceId: state.expandedSpaceId,
      currentUser: getCurrentSimUser(),
      userProfile: state.userProfile,
      activeRoleId: state.activeRoleId,
      currentRoleId: state.activeRoleId,
      theme: effectiveTheme || (prefs && prefs.theme) || 'dark',
      hasRolePerm: (roleId, permId) => hasRolePerm(roleId, permId),
      statusMeta: USER_STATUS_META,
      statusColumns: STATUS_COLUMNS,
      priorityLabels: PRIORITY_LABELS,
      openRightAiPanel: (promptText, autoRun) => {
        const aiSplit = window.LaconioAISplit && typeof window.LaconioAISplit.getState === 'function'
          ? window.LaconioAISplit.getState()
          : null;
        if (aiSplit && aiSplit.open && aiSplit.isAI) {
          state.rightTab = 'agent';
          renderRightPanel();
        } else {
          state.rightPanelOpen = true;
          state.rightTab = 'agent';
          renderTopbar();
          renderRightPanel();
        }
        if (promptText && autoRun) {
          runCustomAgentPrompt(String(promptText));
        } else {
          const inp = document.getElementById('agent-input');
          if (inp) {
            if (promptText) inp.value = String(promptText);
            inp.focus();
          }
        }
      },
      openKbArticle: (articleId) => openKbArticle(articleId),
      renderKbArticleHtml: (art) => renderKbArticleHtml(art),
      openSpecialView: (viewId) => openSpecialView(viewId),
      openModuleWindow: (modId) => openModuleWindow(modId),
      pushGitConsoleLog: (serverId, source, level, message) => {
        const targetSrv =
          (serverId && serverId !== '*' && (state.servers || []).find((s) => s.id === serverId)) ||
          getActiveServer();
        if (!targetSrv) return false;
        if (!targetSrv.serverAnalytics || typeof targetSrv.serverAnalytics !== 'object') {
          targetSrv.serverAnalytics = { consoleLogs: [] };
        }
        if (!Array.isArray(targetSrv.serverAnalytics.consoleLogs)) {
          targetSrv.serverAnalytics.consoleLogs = [];
        }
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const ts = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
        targetSrv.serverAnalytics.consoleLogs.unshift({
          time: ts,
          level: String(level || 'GIT').toUpperCase(),
          source: String(source || 'GitHub'),
          message: String(message || '')
        });
        if (targetSrv.serverAnalytics.consoleLogs.length > 120) {
          targetSrv.serverAnalytics.consoleLogs = targetSrv.serverAnalytics.consoleLogs.slice(0, 120);
        }
        if (window.LaconioServerOps && typeof window.LaconioServerOps.ingestConsoleLog === 'function') {
          try {
            window.LaconioServerOps.ingestConsoleLog(targetSrv.id, {
              level: String(level || 'GIT').toUpperCase(),
              source: String(source || 'GitHub'),
              message: String(message || '')
            });
          } catch (_) {}
        }
        if (
          targetSrv.id === state.activeServerId &&
          state.specialView === 'server-analytics' &&
          state.serverAnalyticsSubView !== 'players'
        ) {
          if (!window.LaconioServerOps) renderMainCanvas();
        }
        return true;
      },
      recordInboxEvent: (evt) => {
        if (window.LaconioInbox && typeof window.LaconioInbox.recordEvent === 'function') {
          try {
            return window.LaconioInbox.recordEvent(
              Object.assign({ serverId: state.activeServerId, kind: 'github', source: 'github' }, evt || {})
            );
          } catch (_) {}
        }
        return null;
      },
      createLinkedTask: (opts) => {
        const o = opts || {};
        const repoName = String(o.repoFullName || '').trim();
        const issueRef = o.issueNumber ? `#${o.issueNumber}` : '';
        const ghMetaLine = repoName ? `\n\n[GitHub: ${repoName}${issueRef ? ` ${issueRef}` : ''}]` : '';
        const tags = ['github'];
        if (repoName) {
          const shortRepo = repoName.split('/').pop();
          if (shortRepo) tags.push(shortRepo);
        }
        if (issueRef) tags.push(issueRef);
        const res = createQuickTask({
          title: o.title || 'Задача из GitHub',
          description: `${String(o.description || '').trim()}${ghMetaLine}`.trim(),
          priority: o.priority || 'medium',
          serverId: o.serverId && o.serverId !== '*' ? o.serverId : state.activeServerId,
          tags,
          source: 'human'
        });
        if (res && res.ok && res.task) {
          showToast(
            `Задача ${res.task.code} создана из GitHub`,
            'success',
            'Открыть →',
            () => navigateToTask(res.serverId, res.task.id)
          );
          return Object.assign({}, res, { id: res.task.id, code: res.task.code });
        }
        return res;
      },
      openRolesSettings: (roleId) => {
        openRolesModal(roleId || state.activeRoleId);
        if (state.modal && state.modal.type === 'roles-studio') {
          state.modal.studioSubTab = 'perms';
          renderModal();
        }
      },
      refreshBadges: () => refreshBadges(),
      showToast: (msg, type, actionLabel, actionCb) => showToast(msg, type, actionLabel, actionCb)
    };
  }

  function buildServerVaultContext() {
    return {
      getServers: () => state.servers || [],
      setServers: (nextServers) => {
        if (Array.isArray(nextServers)) {
          state.servers = nextServers;
        }
      },
      getActiveServerId: () => state.activeServerId,
      setActiveServerId: (nextId) => {
        const targetSrv = (state.servers || []).find((s) => s.id === nextId) || (state.servers || [])[0] || null;
        if (!targetSrv) {
          state.activeServerId = nextId || null;
          state.activeBranchId = null;
          state.expandedSpaceId = null;
          state.activeChatSpaceId = null;
          state.activeChannelId = null;
          if (voiceTimerHandle) { clearInterval(voiceTimerHandle); voiceTimerHandle = null; }
          state.activeVoiceChannelId = null;
          state.voiceSeconds = 0;
          return;
        }
        state.activeServerId = targetSrv.id;
        state.devFilter = 'all';
        state.aiTopicFilter = 'all';
        state.aiModelFilter = 'all';
        state.kbCategoryFilter = 'all';
        const firstDev = findFirstBranchByType('dev-board');
        if (firstDev) {
          state.activeBranchId = firstDev.branch.id;
          state.expandedSpaceId = firstDev.space.id;
        } else if (targetSrv.spaces && targetSrv.spaces[0]) {
          state.expandedSpaceId = targetSrv.spaces[0].id;
          const dl = targetSrv.spaces[0].lists && targetSrv.spaces[0].lists[0];
          const fl = targetSrv.spaces[0].folders && targetSrv.spaces[0].folders[0];
          const flList = getFolderLists(fl)[0];
          if (dl) state.activeBranchId = dl.id;
          else if (flList) state.activeBranchId = flList.id;
        }
        const firstKbArt = targetSrv.knowledgeBase && targetSrv.knowledgeBase.articles && targetSrv.knowledgeBase.articles[0];
        if (firstKbArt) {
          state.activeKbArticleId = firstKbArt.id;
          state.obsSelectedNodeId = firstKbArt.id;
        }
        if (voiceTimerHandle) { clearInterval(voiceTimerHandle); voiceTimerHandle = null; }
        state.activeVoiceChannelId = null;
        state.voiceSeconds = 0;
        state.activeChatSpaceId = null;
        const firstCs = getActiveChatSpace(targetSrv);
        const srvChannels = firstCs ? firstCs.channels || [] : [];
        const firstText = srvChannels.find((c) => c.kind === 'text') || srvChannels[0];
        state.activeChannelId = firstText ? firstText.id : null;
      },
      getActiveServer: () => getActiveServer(),
      getRoles: () => state.roles || [],
      setRoles: (nextRoles) => {
        if (Array.isArray(nextRoles)) {
          state.roles = normalizeRolesWithDefaultPerms(nextRoles);
        }
      },
      getUsers: () => state.users || [],
      getActiveRoleId: () => state.activeRoleId,
      getCurrentSimUser: () => getCurrentSimUser(),
      getUserProfile: () => state.userProfile,
      initServerRuntime: (srv) => initServerRuntime(srv),
      normalizeServer: (raw) => {
        const res = restoreServersFromSnapshot([raw]);
        return res && res[0] ? res[0] : initServerRuntime(raw);
      },
      closeModal: () => closeModal(),
      closePopover: () => {
        state.openPopover = null;
      },
      openProfileModal: (tab, opts) => openProfileModal(tab, opts),
      switchServer: (id) => switchServer(id),
      renderAll: () => renderAll(),
      renderTopbar: () => renderTopbar(),
      renderModal: () => renderModal(),
      persistWorkspace: () => {
        if (activeLoadedAccountId) return saveAccountWorkspaceSnapshot(activeLoadedAccountId);
      },
      showToast: (msg, type) => showToast(msg, type)
    };
  }

  let serverVaultInitialized = false;
  function initServerVaultSafe() {
    if (serverVaultInitialized) return;
    if (window.LaconioServerVault && typeof window.LaconioServerVault.init === 'function') {
      serverVaultInitialized = true;
      try {
        window.LaconioServerVault.init(buildServerVaultContext);
      } catch (err) {
        console.warn('[Hub Laconio] ServerVault init error:', err);
      }
    }
  }

  let githubCoreInitialized = false;
  function initGitHubCoreSafe() {
    if (githubCoreInitialized) return;
    if (window.LaconioGitHubCore && typeof window.LaconioGitHubCore.init === 'function') {
      githubCoreInitialized = true;
      try {
        window.LaconioGitHubCore.init(buildLaconioContext());
        if (typeof window.LaconioGitHubCore.subscribe === 'function') {
          window.LaconioGitHubCore.subscribe(() => {
            try { refreshBadges(); } catch (_) {}
          });
        }
        refreshBadges();
      } catch (err) {
        console.warn('[Hub Laconio] GitHubCore init error:', err);
      }
    }
  }

  function exitFullscreenAiForCanvasNav() {
    try {
      const aiSplit =
        window.LaconioAISplit && typeof window.LaconioAISplit.getState === 'function'
          ? window.LaconioAISplit.getState()
          : null;
      if (aiSplit && aiSplit.open && aiSplit.mode === 'fullscreen') {
        if (window.innerWidth > 900 && typeof window.LaconioAISplit.setMode === 'function') {
          window.LaconioAISplit.setMode('split-right');
        } else if (typeof window.LaconioAISplit.close === 'function') {
          window.LaconioAISplit.close();
        }
      }
    } catch (_) {}
  }

  let aiStudioInitialized = false;
  function initAiStudioSafe() {
    if (aiStudioInitialized) return;
    aiStudioInitialized = true;
    try {
      if (window.LaconioAICrmTools && typeof window.LaconioAICrmTools.connectBridge === 'function') {
        window.LaconioAICrmTools.connectBridge({
          getActiveServer: () => getActiveServer(),
          getState: () => state,
          getUsers: () => state.users || [],
          getRoles: () => state.roles || [],
          renderAll: () => renderAll(),
          persistState: () => {
            try {
              if (activeLoadedAccountId) {
                saveAccountWorkspaceSnapshot(activeLoadedAccountId);
              } else {
                persistProfileState({ markCustomized: false });
              }
            } catch (_) {}
          },
          showToast: (msg, type, actionLabel, actionCb) => showToast(msg, type, actionLabel, actionCb),
          openBranch: (branchId) => {
            exitFullscreenAiForCanvasNav();
            selectBranch(branchId);
          },
          openTask: (taskId) => {
            openTaskDetailModal(taskId);
          },
          openKbArticle: (articleId) => {
            exitFullscreenAiForCanvasNav();
            openKbArticle(articleId);
          },
          openSpecialView: (viewId) => {
            exitFullscreenAiForCanvasNav();
            openSpecialView(viewId);
          }
        });
      }
    } catch (err) {
      console.warn('[Hub Laconio] AI CRM Tools bridge init error:', err);
    }
    try {
      if (window.LaconioAIUI && typeof window.LaconioAIUI.mount === 'function') {
        window.LaconioAIUI.mount();
      }
    } catch (err) {
      console.warn('[Hub Laconio] AI Studio UI mount error:', err);
    }
  }

  function refreshServerVaultPopoverIndicator() {
    if (state.openPopover !== 'server') return;
    const btn = document.getElementById('open-server-vault-btn');
    if (!btn || !window.LaconioServerVault || typeof window.LaconioServerVault.getSecuritySummary !== 'function') return;
    try {
      const sum = window.LaconioServerVault.getSecuritySummary() || {};
      const badge = btn.querySelector('.cu-vault-count-badge');
      if (badge) badge.textContent = String(Number(sum.totalBackups || 0));
      const dot = btn.querySelector('.cu-vault-live-dot');
      if (dot) dot.classList.toggle('is-active', Boolean(sum.autoBackupEnabled));
    } catch (_) {}
  }

  window.addEventListener('laconio:vault-updated', () => {
    refreshServerVaultPopoverIndicator();
  });

  function unmountExternalModuleSafe(moduleId) {
    const meta = getTestModuleMeta(moduleId);
    if (!meta) return;
    const mod = window[meta.globalName];
    if (mod && typeof mod.destroy === 'function') {
      try { mod.destroy(); } catch (_) {}
    }
  }

  function mountExternalModule(moduleId, container) {
    if (!container) return false;
    const meta = getTestModuleMeta(moduleId);
    if (!meta) return false;
    const mod = window[meta.globalName];
    if (mod && typeof mod.render === 'function') {
      try {
        container.innerHTML = '';
        mod.render(container, buildLaconioContext());
        refreshBadges();
        return true;
      } catch (err) {
        console.error(`[Hub Laconio] Error rendering ${meta.globalName}:`, err);
        container.innerHTML = `
          <div class="cu-module-fallback">
            <div class="cu-module-fallback-icon">${iconSvg(meta.icon, 22)}</div>
            <h3>${esc(meta.title)}</h3>
            <p>Не удалось отобразить модуль <code>${esc(meta.globalName)}</code>. Проверьте консоль браузера.</p>
            <button type="button" class="btn btn-sm btn-primary" data-retry-module="${esc(moduleId)}">Повторить</button>
          </div>
        `;
        return false;
      }
    }
    container.innerHTML = `
      <div class="cu-module-fallback">
        <div class="cu-module-fallback-icon">${iconSvg(meta.icon, 22)}</div>
        <h3>${esc(meta.title)} <span class="cu-test-tag">TEST</span></h3>
        <p>Модуль <code>${esc(meta.globalName)}</code> ещё не загружен или недоступен. Обновите страницу или нажмите «Повторить».</p>
        <button type="button" class="btn btn-sm btn-primary" data-retry-module="${esc(moduleId)}">Повторить загрузку</button>
      </div>
    `;
    return false;
  }

  function openSpecialView(viewId) {
    if (!viewId) return;
    let nextView = viewId;
    if (nextView === 'chat-hub') {
      nextView = state.chatHubMode === 'dms' ? 'dms-hub' : 'discord-hub';
    }
    if (nextView === 'dms-hub') {
      if (state.activeChannelId) state.lastActiveServerChannelId = state.activeChannelId;
      state.chatHubMode = 'dms';
      saveChatHubModePreference('dms');
      ensureTelegramCoreInit();
      state.dmNewPickerOpen = false;
    } else if (nextView === 'discord-hub') {
      const srv = getActiveServer();
      if (state.activeDmUserId) state.lastActiveDmId = state.activeDmUserId;
      state.chatHubMode = 'servers';
      saveChatHubModePreference('servers');
      state.activeDmUserId = null;
      state.dmNewPickerOpen = false;
      if (state.lastActiveServerChannelId) {
        const found = findAnyChannel(srv, state.lastActiveServerChannelId);
        if (found) {
          state.activeChatSpaceId = found.chatSpace.id;
          state.activeChannelId = found.channel.id;
        }
      }
      if (!state.activeChannelId) {
        const fallbackCh = getActiveChannel(srv);
        if (fallbackCh) {
          state.activeChannelId = fallbackCh.id;
          state.lastActiveServerChannelId = fallbackCh.id;
        }
      }
    }
    if (state.moduleWindow && state.moduleWindow.id === nextView) {
      closeModuleWindow({ skipCanvasRerender: true });
    }
    if (nextView === 'server-analytics') {
      state.serverAnalyticsSubView = 'overview';
    }
    state.specialView = nextView;
    state.spacesPanelOpen = false;
    saveSpacesPanelPreference(false);
    state.openPopover = null;
    state.openMenuBarId = null;
    if (window.innerWidth < 1024) state.mobileNavOpen = false;
    renderAll();
  }

  function openServerAnalyticsSubView(subView) {
    state.specialView = 'server-analytics';
    state.serverAnalyticsSubView = subView === 'players' ? 'players' : 'overview';
    state.spacesPanelOpen = false;
    saveSpacesPanelPreference(false);
    state.openPopover = null;
    state.openMenuBarId = null;
    if (window.innerWidth < 1024) state.mobileNavOpen = false;
    renderAll();
  }

  function buildPlayerAnalyticsContext() {
    return {
      server: getActiveServer(),
      theme: getEffectiveTheme(state.theme),
      role: getRole(state.activeRoleId),
      showToast,
      onBackToOverview: () => openServerAnalyticsSubView('overview'),
      runAgentPrompt: (prompt) => runCustomAgentPrompt(prompt)
    };
  }

  function getModuleWindowRoot() {
    let el = document.getElementById('module-window-root');
    if (!el) {
      el = document.createElement('div');
      el.id = 'module-window-root';
      el.className = 'mw-overlay hidden';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      document.body.appendChild(el);
    }
    return el;
  }

  function renderModuleWindow() {
    const root = getModuleWindowRoot();
    const mw = state.moduleWindow;
    if (!mw) {
      if (state._mountedWindowModule) {
        if (state._mountedCanvasModule !== state._mountedWindowModule) {
          unmountExternalModuleSafe(state._mountedWindowModule);
        }
        state._mountedWindowModule = null;
      }
      root.className = 'mw-overlay hidden';
      root.innerHTML = '';
      return;
    }

    const meta = getTestModuleMeta(mw.id);
    if (!meta) {
      state.moduleWindow = null;
      root.className = 'mw-overlay hidden';
      root.innerHTML = '';
      return;
    }

    const lang = typeof getActiveLang === 'function' ? getActiveLang() : 'ru';
    const L = (ru, uk, en) => (lang === 'en' ? en : lang === 'uk' ? uk : ru);
    const srv = getActiveServer();

    const isTestPanel = mw.id === 'tickets-hub' || mw.id === 'finance-hub' || mw.id === 'moderation-hub';
    const mwIconBg = String(meta.color || '').startsWith('var(') ? 'var(--accent-primary-soft)' : `${meta.color}1a`;

    if (mw.minimized) {
      if (state._mountedWindowModule) {
        if (state._mountedCanvasModule !== state._mountedWindowModule) {
          unmountExternalModuleSafe(state._mountedWindowModule);
        }
        state._mountedWindowModule = null;
      }
      root.className = 'mw-overlay is-minimized';
      root.innerHTML = `
        <div class="mw-minimized-pill" role="region" aria-label="${esc(meta.title)}">
          <button type="button" class="mw-minimized-restore" data-mw-action="restore" title="${esc(L('Развернуть окно', 'Розгорнути вікно', 'Restore window'))}">
            <span class="mw-title-ico" style="color:${esc(meta.color)}">${iconSvg(meta.icon, 14)}</span>
            <span class="mw-minimized-name">${esc(meta.title)}</span>
            ${isTestPanel ? '<span class="cu-test-tag">TEST</span>' : ''}
          </button>
          <button type="button" class="mw-ctrl-btn" data-mw-action="expand" title="${esc(L('Открыть в рабочей области', 'Відкрити в робочій області', 'Open in workspace canvas'))}">
            ${iconSvg('maximize', 13)}
          </button>
          <button type="button" class="mw-ctrl-btn is-danger" data-mw-action="close" title="${esc(L('Закрыть окно', 'Закрити вікно', 'Close window'))}">
            ${iconSvg('close', 13)}
          </button>
        </div>
      `;
      return;
    }

    if (state._mountedWindowModule && state._mountedWindowModule !== mw.id) {
      if (state._mountedCanvasModule !== state._mountedWindowModule) {
        unmountExternalModuleSafe(state._mountedWindowModule);
      }
      state._mountedWindowModule = null;
    }

    root.className = 'mw-overlay is-open';
    root.innerHTML = `
      <div class="mw-window" data-mw-id="${esc(mw.id)}">
        <header class="mw-titlebar">
          <div class="mw-titlebar-left">
            <span class="mw-title-ico" style="background:${esc(mwIconBg)};color:${esc(meta.color)}">${iconSvg(meta.icon, 14)}</span>
            <strong class="mw-title-text">${esc(meta.title)}</strong>
            ${isTestPanel ? '<span class="cu-test-tag">TEST</span>' : ''}
            <span class="mw-server-pill">${esc(srv.shortName)}</span>
          </div>
          <div class="mw-titlebar-actions">
            <button type="button" class="mw-ctrl-btn" data-mw-action="minimize" title="${esc(L('Свернуть', 'Згорнути', 'Minimize'))}" aria-label="${esc(L('Свернуть', 'Згорнути', 'Minimize'))}">
              ${iconSvg('minus', 14)}
            </button>
            <button type="button" class="mw-ctrl-btn" data-mw-action="expand" title="${esc(L('Развернуть в рабочую область', 'Розгорнути в робочу область', 'Expand to main canvas'))}" aria-label="${esc(L('Развернуть в рабочую область', 'Розгорнути в робочу область', 'Expand to main canvas'))}">
              ${iconSvg('maximize', 13)}
            </button>
            <button type="button" class="mw-ctrl-btn is-danger" data-mw-action="close" title="${esc(L('Закрыть (Esc)', 'Закрити (Esc)', 'Close (Esc)'))}" aria-label="${esc(L('Закрыть', 'Закрити', 'Close'))}">
              ${iconSvg('close', 14)}
            </button>
          </div>
        </header>
        <div class="mw-body" id="module-window-body"></div>
      </div>
    `;

    const bodyEl = root.querySelector('#module-window-body');
    if (bodyEl) {
      state._mountedWindowModule = mw.id;
      mountExternalModule(mw.id, bodyEl);
    }
  }

  function openModuleWindow(moduleId) {
    const meta = getTestModuleMeta(moduleId);
    if (!meta) return;
    state.openPopover = null;
    state.openMenuBarId = null;
    if (window.innerWidth < 1024) state.mobileNavOpen = false;
    state.moduleWindow = { id: moduleId, minimized: false };
    // If the same module is open in main canvas, update canvas placeholder first so only 1 live instance exists
    if (state.specialView === moduleId) {
      renderMainCanvas();
    }
    renderModuleWindow();
  }

  function minimizeModuleWindow() {
    if (!state.moduleWindow) return;
    const prevId = state.moduleWindow.id;
    state.moduleWindow.minimized = true;
    renderModuleWindow();
    if (state.specialView === prevId) {
      renderMainCanvas();
    }
  }

  function restoreModuleWindow() {
    if (!state.moduleWindow) return;
    state.moduleWindow.minimized = false;
    if (state.specialView === state.moduleWindow.id) {
      renderMainCanvas();
    }
    renderModuleWindow();
  }

  function expandModuleWindowToCanvas() {
    if (!state.moduleWindow) return;
    const targetId = state.moduleWindow.id;
    closeModuleWindow({ skipCanvasRerender: true });
    openSpecialView(targetId);
  }

  function closeModuleWindow(opts) {
    const prevId = state.moduleWindow ? state.moduleWindow.id : null;
    state.moduleWindow = null;
    renderModuleWindow();
    if (!opts?.skipCanvasRerender && prevId && state.specialView === prevId) {
      renderMainCanvas();
    }
  }

  function renderDesktopMenubar() {
    const bar = document.getElementById('desktop-menubar');
    if (!bar) return;
    const menus = [
      { id: 'file', label: t('menu.file') },
      { id: 'edit', label: t('menu.edit') },
      { id: 'view', label: t('menu.view') },
      { id: 'history', label: t('menu.history') },
      { id: 'window', label: t('menu.window') }
    ];
    const isOpen = Boolean(state.openMenuBarId);
    const activeId = isOpen && menus.some((m) => m.id === state.openMenuBarId) ? state.openMenuBarId : 'file';
    const items = isOpen ? buildMenubarDropdownItems(activeId) : [];
    const ddHtml = isOpen
      ? items
          .map((it) => {
            if (it.type === 'sep') return '<div class="cu-menubar-sep"></div>';
            if (it.type === 'section') return `<div class="cu-menubar-section-lbl">${esc(it.label)}</div>`;
            const leftVisual =
              it.checked !== undefined
                ? `<span class="cu-menubar-check">${it.checked ? iconSvg('check', 12) : ''}</span>`
                : it.icon
                ? colorIconSvg(it.icon, 12, it.tone || 'slate')
                : `<span class="cu-menubar-check"></span>`;
            return `
              <button type="button" class="cu-menubar-item ${it.checked ? 'is-checked' : ''}" data-menubar-action="${esc(it.action)}" ${it.val !== undefined ? `data-menubar-val="${esc(it.val)}"` : ''} role="menuitem" ${it.disabled ? 'disabled' : ''}>
                <span class="cu-menubar-item-left">${leftVisual}<span class="cu-menubar-item-label">${esc(it.label)}</span></span>
                ${it.kbd ? `<span class="cu-menubar-kbd">${esc(it.kbd)}</span>` : ''}
              </button>
            `;
          })
          .join('')
      : '';

    const menuTitle = menus.map((m) => m.label).join(' · ');
    bar.innerHTML = `
      <button type="button" id="app-menu-toggle-btn" class="cu-app-menu-trigger ${isOpen ? 'open' : ''}" data-app-menu-toggle="1" aria-haspopup="menu" aria-expanded="${isOpen ? 'true' : 'false'}" title="${esc(menuTitle)}">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <line x1="4" y1="7" x2="20" y2="7"></line>
          <line x1="4" y1="12" x2="20" y2="12"></line>
          <line x1="4" y1="17" x2="20" y2="17"></line>
        </svg>
        <svg class="cu-app-menu-chev" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </button>
      <div class="cu-app-menu-popover ${isOpen ? '' : 'hidden'}" role="menu" aria-label="Меню приложения">
        <div class="cu-app-menu-tabs" role="tablist">
          ${menus
            .map((m) => {
              const tabActive = isOpen && activeId === m.id;
              return `<button type="button" class="cu-menubar-trigger ${tabActive ? 'open' : ''}" role="menuitem" aria-haspopup="menu" aria-expanded="${tabActive ? 'true' : 'false'}" data-menubar-trigger="${m.id}">${esc(m.label)}</button>`;
            })
            .join('')}
        </div>
        <div class="cu-menubar-dropdown cu-menubar-dropdown-inline" role="menu" data-menubar-menu="${activeId}">${ddHtml}</div>
      </div>
    `;
  }

  // =========================================================================
  // Top Bar Rendering
  // =========================================================================

  function renderTopbar() {
    applyUserAppearanceAndLocale();
    renderDesktopMenubar();
    const effTheme = getEffectiveTheme(state.theme);
    document.documentElement.setAttribute('data-theme', effTheme);
    if (
      window.LaconioTelegramUI &&
      typeof window.LaconioTelegramUI.setTheme === 'function' &&
      typeof window.LaconioTelegramUI.isMounted === 'function' &&
      window.LaconioTelegramUI.isMounted()
    ) {
      window.LaconioTelegramUI.setTheme(effTheme);
    }
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) metaThemeColor.setAttribute('content', effTheme === 'dark' ? '#16171b' : '#fbfbfa');
    document.body.classList.toggle('compact-cards', Boolean(state.userProfile.prefs && state.userProfile.prefs.compactCards));

    const srv = getActiveServer();
    const logoBtn = document.getElementById('laconio-logo-btn');
    const wsNameEl = document.getElementById('workspace-name');
    const srvDot = document.getElementById('server-status-dot');
    const srvLabel = document.getElementById('server-status-label');
    const srvPop = document.getElementById('server-status-popover');
    const srvBtn = document.getElementById('server-status-btn');
    const roleDot = document.getElementById('role-trigger-dot');
    const roleName = document.getElementById('role-trigger-name');
    const roleBtn = document.getElementById('role-dropdown-btn');
    const roleMenu = document.getElementById('role-dropdown-menu');
    const themeIcon = document.getElementById('theme-toggle-icon');
    const toggleRightBtn = document.getElementById('toggle-right-panel-btn');
    const rightPanel = document.getElementById('right-panel');

    if (wsNameEl) wsNameEl.textContent = state.workspace.name || 'Hub Laconio';

    if (logoBtn) {
      logoBtn.classList.toggle('has-image', Boolean(state.customLogoDataUrl));
      logoBtn.title = state.customLogoDataUrl
        ? 'Логотип сервера Локония (клик — заменить, ПКМ — меню)'
        : 'Логотип сервера Локония (клик — загрузить свой, ПКМ — меню)';
      logoBtn.innerHTML = state.customLogoDataUrl
        ? `<img src="${esc(state.customLogoDataUrl)}" alt="Laconio Logo" />`
        : DEFAULT_LACONIO_LOGO_SVG;
    }

    const safeSrv = srv || {
      shortName: 'Нет серверов',
      color: '#64748b',
      serverStatus: { host: '—', playersOnline: 0, maxPlayers: 0, tps: '—', repo: '—' }
    };
    const opsDotState =
      srv && window.LaconioServerOps && typeof window.LaconioServerOps.getServerState === 'function'
        ? window.LaconioServerOps.getServerState(srv.id)
        : null;
    if (srvDot) {
      if (opsDotState && opsDotState.status && opsDotState.status !== 'online') {
        srvDot.style.background = opsDotState.dotColor || '#f59e0b';
      } else {
        srvDot.style.background = safeSrv.color || '#22c55e';
      }
    }
    if (srvLabel) {
      const suffix =
        opsDotState && opsDotState.status && opsDotState.status !== 'online'
          ? opsDotState.statusShortLabel
          : 'MCP';
      srvLabel.textContent = srv ? `${safeSrv.shortName} • ${suffix}` : safeSrv.shortName;
    }

    const srvOpen = state.openPopover === 'server';
    if (srvBtn) srvBtn.setAttribute('aria-expanded', String(srvOpen));
    if (srvPop) {
      srvPop.classList.toggle('hidden', !srvOpen);
      const ss = safeSrv.serverStatus || {};
      const vaultApi = window.LaconioServerVault || null;
      const vaultCtx = vaultApi ? buildServerVaultContext() : null;
      const canManageServers = Boolean(
        vaultApi && typeof vaultApi.canManageServers === 'function' && vaultApi.canManageServers(vaultCtx)
      );
      let vaultSummary = null;
      if (vaultApi && typeof vaultApi.getSecuritySummary === 'function') {
        try {
          vaultSummary = vaultApi.getSecuritySummary() || {};
        } catch (_) {
          vaultSummary = {};
        }
      }
      const vaultBackupCount = vaultSummary ? Number(vaultSummary.totalBackups || 0) : 0;
      const vaultAutoActive = Boolean(vaultSummary && vaultSummary.autoBackupEnabled);
      const serversListHtml = (state.servers || []).length
        ? state.servers
            .map((s) => {
              const active = s.id === state.activeServerId;
              const sStatus = s.serverStatus || {};
              const itemBtnHtml = `
                <button type="button" class="cu-server-item ${active ? 'active' : ''}" data-switch-server="${esc(s.id)}">
                  <span class="cu-server-dot" style="background:${esc(s.color)}"></span>
                  <div style="flex:1;min-width:0">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                      <span class="cu-server-name">${esc(s.name)}</span>
                      ${active ? `<span style="color:var(--cu-purple-text);flex-shrink:0">${iconSvg('check', 13)}</span>` : `<span class="ag-model-tag" style="flex-shrink:0">${esc(s.badge || 'Сервер')}</span>`}
                    </div>
                    <div class="mono cu-server-meta">
                      ${esc(sStatus.host || '—')} · ${esc(sStatus.playersOnline ?? 0)} онлайн · ${esc(sStatus.repo || '—')}
                    </div>
                  </div>
                </button>
              `;
              if (!canManageServers) return itemBtnHtml;
              return `
                <div class="cu-server-row ${active ? 'active' : ''}">
                  ${itemBtnHtml}
                  <div class="cu-server-row-actions">
                    <button type="button" class="cu-server-act-btn" data-edit-server="${esc(s.id)}" title="${esc(t('topbar.editServer'))}" aria-label="${esc(t('topbar.editServer'))}">${iconSvg('edit', 12)}</button>
                    <button type="button" class="cu-server-act-btn is-danger" data-delete-server="${esc(s.id)}" title="${esc(t('topbar.deleteServerProtected'))}" aria-label="${esc(t('topbar.deleteServerProtected'))}">${iconSvg('trash', 12)}</button>
                  </div>
                </div>
              `;
            })
            .join('')
        : `<div class="cu-server-empty">Нет активных серверов — восстановите из «Копии» или создайте новый.</div>`;

      srvPop.innerHTML = `
        <div class="cu-role-menu-title">${esc(t('topbar.serverMenuTitle'))}</div>
        <div class="cu-server-list">
          ${serversListHtml}
        </div>
        ${
          srv
            ? `<div class="cu-server-telemetry">
                <div class="popover-row"><span class="popover-label">Хост</span><span class="popover-val mono">${esc(ss.host)}</span></div>
                <div class="popover-row"><span class="popover-label">Онлайн / TPS</span><span class="popover-val">${esc(ss.playersOnline)}/${esc(ss.maxPlayers || 150)} · ${esc(ss.tps)} TPS</span></div>
                <div class="popover-row"><span class="popover-label">Репозиторий</span><span class="popover-val mono" style="font-size:10.5px">${esc(ss.repo)}</span></div>
              </div>`
            : ''
        }
        <div class="cu-server-footer-actions">
          <button type="button" class="btn btn-xs" data-open-special="server-analytics">${iconSvg('activity', 12)} <span>${esc(t('topbar.diagnostics'))}</span></button>
          ${
            vaultApi
              ? `<button type="button" class="btn btn-xs cu-vault-trigger-btn" id="open-server-vault-btn" title="${esc(t('topbar.backupsTooltip'))}">${iconSvg('shield', 12)} <span>${esc(t('topbar.backups'))}</span><span class="cu-vault-live-dot ${vaultAutoActive ? 'is-active' : ''}" aria-hidden="true"></span><span class="cu-vault-count-badge">${vaultBackupCount}</span></button>`
              : ''
          }
          <button type="button" class="btn btn-primary btn-xs" id="open-new-server-btn">${iconSvg('plus', 12)} <span>${esc(t('topbar.newServer'))}</span></button>
        </div>
      `;
    }

    const activeRole = getRole(state.activeRoleId);
    if (roleDot) roleDot.style.background = activeRole.color;
    if (roleName) roleName.textContent = tr(activeRole.name);
    const roleOpen = state.openPopover === 'role';
    if (roleBtn) roleBtn.setAttribute('aria-expanded', String(roleOpen));

    if (roleMenu) {
      roleMenu.classList.toggle('hidden', !roleOpen);
      roleMenu.innerHTML = `
        <div class="cu-role-menu-title">${esc(tr('Симулятор роли (RBAC)'))}</div>
        ${getSortedRoles()
          .map((r) => {
            const active = r.id === state.activeRoleId && !state.activeUserId;
            return `
              <button type="button" class="cu-role-option ${active ? 'active' : ''}" data-sim-role="${esc(r.id)}">
                <span class="role-dot" style="background:${esc(r.color)};margin-top:5px"></span>
                <div style="flex:1;min-width:0">
                  <div class="cu-role-option-name">
                    <span>${esc(tr(r.name))}</span>
                    <span class="ag-model-tag" style="margin-left:auto">${esc(r.badge)} · ${r.rank || 0}</span>
                  </div>
                  <div class="cu-role-option-desc">${esc(r.description)}</div>
                </div>
              </button>
            `;
          })
          .join('')}
        ${(() => {
          const customUsers = state.users.filter((u) => u._registered);
          return customUsers.length
            ? `<div class="cu-crumb-menu-divider"></div>
               <div class="cu-role-menu-title" style="padding-bottom:2px">Новые пользователи</div>
               ${customUsers
                 .map(
                   (cu) => `
                   <button type="button" class="cu-role-option ${state.activeUserId === cu.id ? 'active' : ''}" data-sim-user="${esc(cu.id)}">
                     ${renderAvatarCircleHtml(cu, { sm: true })}
                     <div style="flex:1;min-width:0">
                       <div class="cu-role-option-top"><span style="font-size:12px;font-weight:600">${esc(cu.name)}</span><span class="mono" style="font-size:10.5px;color:var(--text-muted)">@${esc(cu.username)}</span></div>
                     </div>
                   </button>
                 `
                 )
                 .join('')}`
            : '';
        })()}
        <div class="cu-crumb-menu-divider"></div>
        <button type="button" class="ch-srv-menu-item" style="font-weight:600" id="open-roles-studio-btn">
          ${iconSvg('cog', 13)} <span>Настроить и создать роли</span>
        </button>
        <button type="button" class="ch-srv-menu-item" style="color:var(--cu-purple-text);font-weight:600" data-open-register-user="1">
          ${iconSvg('plus', 13)} <span>Новый пользователь · @${esc(getNextFreeUsername(state.users))}</span>
        </button>
      `;
    }

    if (themeIcon) {
      let morphSvg = themeIcon.querySelector('.cu-theme-morph-svg');
      if (!morphSvg) {
        themeIcon.innerHTML = THEME_MORPH_SVG_HTML;
        morphSvg = themeIcon.querySelector('.cu-theme-morph-svg');
      }
      if (morphSvg) {
        morphSvg.setAttribute('data-mode', effTheme);
      }
    }
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    if (themeToggleBtn) {
      const nextLabel = effTheme === 'dark' ? 'Переключить на светлую тему' : 'Переключить на тёмную тему';
      themeToggleBtn.setAttribute('title', nextLabel);
      themeToggleBtn.setAttribute('aria-label', nextLabel);
      themeToggleBtn.setAttribute('aria-pressed', String(effTheme === 'dark'));
    }
    if (toggleRightBtn) toggleRightBtn.classList.toggle('active', state.rightPanelOpen);
    if (rightPanel) rightPanel.classList.toggle('collapsed', !state.rightPanelOpen);
    syncRailAiSplitBtn();
    syncRightPanelEdgeTab();
    syncResponsiveShell();
    renderMobileBottomNav();
    renderSearchPopover();
    if (window.LaconioInbox && typeof window.LaconioInbox.refresh === 'function') {
      try { window.LaconioInbox.refresh(); } catch (_) {}
    }
    if (window.LaconioGuide && typeof window.LaconioGuide.refresh === 'function') {
      try { window.LaconioGuide.refresh(); } catch (_) {}
    }
  }

  function syncResponsiveShell() {
    const appEl = document.getElementById('app');
    const backdropEl = document.getElementById('mobile-drawer-backdrop');
    const navBtn = document.getElementById('mobile-nav-toggle-btn');
    const searchBtn = document.getElementById('mobile-search-toggle-btn');
    const vw = window.innerWidth;

    if (appEl) {
      appEl.classList.toggle('mobile-nav-open', Boolean(state.mobileNavOpen));
      appEl.classList.toggle('mobile-search-open', Boolean(state.mobileSearchOpen));
      appEl.classList.toggle('rail-expanded', Boolean(state.railExpanded));
      appEl.classList.toggle('desktop-sidebar-hidden', !state.spacesPanelOpen);
    }
    if (navBtn) {
      navBtn.classList.toggle('active', Boolean(state.mobileNavOpen));
      navBtn.setAttribute('aria-expanded', String(Boolean(state.mobileNavOpen)));
    }
    if (searchBtn) {
      searchBtn.classList.toggle('active', Boolean(state.mobileSearchOpen));
      searchBtn.setAttribute('aria-expanded', String(Boolean(state.mobileSearchOpen)));
    }
    if (backdropEl) {
      const needBackdrop = (vw < 1024 && state.mobileNavOpen) || (vw < 1120 && state.rightPanelOpen);
      backdropEl.classList.toggle('hidden', !needBackdrop);
      backdropEl.setAttribute('aria-hidden', String(!needBackdrop));
    }
    syncRightPanelEdgeTab();
  }

  let overlayWindowObserver = null;
  let overlayBodyObserver = null;
  const observedOverlayIds = new Set();

  function getAiSplitStateSafe() {
    if (window.LaconioAISplit && typeof window.LaconioAISplit.getState === 'function') {
      try {
        return window.LaconioAISplit.getState();
      } catch (_) {}
    }
    return null;
  }

  function syncRailAiSplitBtn() {
    const btn = document.getElementById('rail-ai-split-btn');
    if (!btn) return;
    const aiSplit = getAiSplitStateSafe();
    const isOpen = Boolean(aiSplit && aiSplit.open && aiSplit.isAI);
    btn.classList.toggle('active', isOpen);
    btn.classList.toggle('is-open', isOpen);
    btn.setAttribute('aria-expanded', String(isOpen));
    btn.title = isOpen
      ? 'Свернуть Antigravity AI'
      : 'Antigravity AI · Split-Screen / Full-Screen';
  }

  function ensureRightPanelEdgeDock() {
    let dock = document.getElementById('right-panel-edge-dock');
    if (!dock) {
      const body = document.querySelector('.cu-body');
      if (body) {
        dock = document.createElement('div');
        dock.id = 'right-panel-edge-dock';
        dock.className = 'cu-ai-edge-dock';
        dock.setAttribute('role', 'button');
        dock.setAttribute('tabindex', '-1');
        dock.setAttribute('aria-label', 'Открыть панель ИИ-Агента (Ctrl + Shift + \\)');
        dock.setAttribute('title', 'Открыть панель ИИ-Агента (Ctrl + Shift + \\)');
        const rightPanel = document.getElementById('right-panel');
        if (rightPanel && rightPanel.parentElement === body) {
          body.insertBefore(dock, rightPanel);
        } else {
          body.appendChild(dock);
        }
      }
    }
    if (dock && !dock.dataset.hoverBound) {
      dock.dataset.hoverBound = '1';
      dock.addEventListener('pointerenter', () => {
        const tab = document.getElementById('right-panel-edge-tab');
        if (tab) tab.classList.add('is-dock-hovered');
      });
      dock.addEventListener('pointerleave', () => {
        const tab = document.getElementById('right-panel-edge-tab');
        if (tab) tab.classList.remove('is-dock-hovered');
      });
    }
    return dock;
  }

  function ensureRightPanelEdgeTab() {
    let tab = document.getElementById('right-panel-edge-tab');
    if (!tab && document.body) {
      tab = document.createElement('button');
      tab.id = 'right-panel-edge-tab';
      tab.className = 'cu-ai-edge-tab';
      tab.type = 'button';
      tab.setAttribute('aria-label', 'Открыть панель ИИ-Агента');
      tab.setAttribute('title', 'Открыть панель ИИ-Агента (Ctrl + Shift + \\)');
      tab.innerHTML = `
        <span class="cu-ai-edge-tab-arrow" aria-hidden="true">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </span>
        <span class="cu-ai-orb-icon cu-ai-edge-tab-orb" aria-hidden="true">✦</span>
      `;
      document.body.appendChild(tab);
    }
    return tab;
  }

  function syncOverlayWindowPresence() {
    if (!document.body) return;
    const modalRoot = document.getElementById('modal-root');
    const moduleWinRoot = document.getElementById('module-window-root');
    const callStageRoot = document.getElementById('call-stage-root');
    const quickTaskRoot = document.getElementById('laconio-quick-task-root');
    const vaultModalRoot = document.getElementById('laconio-server-vault-modal');
    const studioModal = document.querySelector('.st-modal-backdrop:not(.hidden)');
    const appWinRoot = document.getElementById('app-window-state-root');
    const authGate = document.getElementById('laconio-auth-gate');

    const hasOverlay = Boolean(
      (modalRoot && !modalRoot.classList.contains('hidden')) ||
      (moduleWinRoot && !moduleWinRoot.classList.contains('hidden') && !moduleWinRoot.classList.contains('is-minimized')) ||
      (callStageRoot && !callStageRoot.classList.contains('hidden')) ||
      (quickTaskRoot && !quickTaskRoot.classList.contains('is-hidden')) ||
      (vaultModalRoot && !vaultModalRoot.classList.contains('hidden')) ||
      studioModal
    );

    const appWinOpen = Boolean(appWinRoot && !appWinRoot.classList.contains('hidden'));
    const authOpen = Boolean(authGate && !authGate.classList.contains('hidden'));

    document.body.classList.toggle('has-active-overlay-window', hasOverlay);
    document.body.classList.toggle('app-window-overlay-open', appWinOpen);
    document.body.classList.toggle('auth-gate-open', authOpen);
  }

  function attachOverlayClassObservers() {
    if (!overlayWindowObserver) return;
    const ids = [
      'modal-root',
      'module-window-root',
      'call-stage-root',
      'app-window-state-root',
      'laconio-auth-gate',
      'laconio-quick-task-root',
      'laconio-server-vault-modal',
    ];
    ids.forEach((id) => {
      if (observedOverlayIds.has(id)) return;
      const el = document.getElementById(id);
      if (!el) return;
      observedOverlayIds.add(id);
      overlayWindowObserver.observe(el, { attributes: true, attributeFilter: ['class'] });
    });
  }

  function initOverlayWindowObserver() {
    if (typeof MutationObserver === 'undefined' || !document.body) return;
    if (!overlayWindowObserver) {
      overlayWindowObserver = new MutationObserver(() => {
        syncOverlayWindowPresence();
      });
    }
    attachOverlayClassObservers();
    if (!overlayBodyObserver) {
      overlayBodyObserver = new MutationObserver(() => {
        attachOverlayClassObservers();
        syncOverlayWindowPresence();
      });
      overlayBodyObserver.observe(document.body, { childList: true });
    }
    syncOverlayWindowPresence();
  }

  function syncRightPanelEdgeTab() {
    const dock = ensureRightPanelEdgeDock();
    const tab = ensureRightPanelEdgeTab();
    syncOverlayWindowPresence();
    if (!tab) return;
    const isOpen = Boolean(state.rightPanelOpen);
    const label = isOpen
      ? 'Свернуть панель ИИ-Агента'
      : 'Открыть панель ИИ-Агента (Ctrl + Shift + \\)';
    tab.classList.toggle('is-open', isOpen);
    tab.classList.remove('is-dock-hovered');
    tab.setAttribute('aria-expanded', String(isOpen));
    tab.setAttribute('aria-label', label);
    tab.setAttribute('title', label);
    if (dock) {
      dock.classList.toggle('is-open', isOpen);
      dock.setAttribute('aria-expanded', String(isOpen));
      dock.setAttribute('aria-label', label);
      dock.setAttribute('title', label);
    }
  }

  function renderMobileBottomNav() {
    const navEl = document.getElementById('mobile-bottom-nav');
    if (!navEl) return;
    const srv = getActiveServer();
    const curLoc = findBranchLocation(state.activeBranchId);
    const isChat = isChatHubSpecialView(state.specialView) || (!state.specialView && curLoc.branch.type === 'chat');
    const isObs = state.specialView === 'obsidian-graph';
    const isBoardsHub = state.specialView === 'boards-hub';
    const isStudioHub = state.specialView === 'studio-hub';
    const isAnalytics = state.specialView === 'server-analytics';
    const isAiDrawer = window.innerWidth < 1120 && state.rightPanelOpen;
    const isBoards = !isChat && !isObs && !isBoardsHub && !isStudioHub && !isAnalytics && !isAiDrawer;
    const unreadChats = getUnreadChatsCount(srv);

    navEl.innerHTML = `
      <button type="button" class="mbn-btn ${isBoards ? 'active' : ''}" data-mobile-nav="boards" aria-label="${esc(t('nav.boards'))}">
        ${iconSvg('square-check', 18)}
        <span>${esc(t('nav.boards'))}</span>
      </button>
      <button type="button" class="mbn-btn ${isBoardsHub && !isAiDrawer ? 'active' : ''}" data-mobile-nav="boards-hub" aria-label="${esc(t('nav.boardsHub'))}">
        ${iconSvg('boards', 18)}
        <span>${esc(t('nav.boardsHubShort'))}</span>
      </button>
      <button type="button" class="mbn-btn ${isChat && !isAiDrawer ? 'active' : ''}" data-mobile-nav="chat" aria-label="${esc(t('nav.chatHub'))}">
        <span class="mbn-icon-wrap">
          ${iconSvg('message', 18)}
          ${unreadChats > 0 ? `<span class="mbn-badge">${unreadChats > 99 ? '99+' : unreadChats}</span>` : ''}
        </span>
        <span>${esc(t('nav.chatShort'))}</span>
      </button>
      <button type="button" class="mbn-btn ${isObs && !isAiDrawer ? 'active' : ''}" data-mobile-nav="obsidian" aria-label="${esc(t('nav.obsidianGraph'))}">
        ${iconSvg('network', 18)}
        <span>${esc(t('nav.graphShort'))}</span>
      </button>
      <button type="button" class="mbn-btn ${isAnalytics && !isAiDrawer ? 'active' : ''}" data-mobile-nav="analytics" aria-label="${esc(t('nav.serverStatus'))}">
        ${iconSvg('activity', 18)}
        <span>${esc(t('nav.serverShort'))}</span>
      </button>
      <button type="button" class="mbn-btn ${isAiDrawer ? 'active' : ''}" data-mobile-nav="ai" aria-label="${esc(t('topbar.aiAgent'))}">
        <span class="cu-sparkle-grad" style="font-size:17px;line-height:1">✦</span>
        <span>${esc(t('nav.aiShort'))}</span>
      </button>
    `;
  }

  // =========================================================================
  // Centered Notion / Discord / Linear Command Palette (Ctrl + K)
  // =========================================================================

  const QS_RECENT_KEY = 'laconio_qs_recent_v1';
  const QS_CATS = [
    { id: 'all', label: 'Все' },
    { id: 'channels', label: 'Каналы' },
    { id: 'tasks', label: 'Задачи' },
    { id: 'wiki', label: 'Вики' },
    { id: 'people', label: 'Команда' },
    { id: 'actions', label: 'Действия' }
  ];
  const QS_MODE_META = {
    '#': { label: 'Каналы', cat: 'channels', placeholder: 'Найти текстовый или голосовой канал...' },
    '@': { label: 'Команда', cat: 'people', placeholder: 'Найти участника или роль...' },
    '>': { label: 'Действия', cat: 'actions', placeholder: 'Найти раздел, пространство или команду...' }
  };

  let lastQuickSearchItems = [];

  function loadQuickSearchRecent() {
    try {
      const raw = window.localStorage.getItem(QS_RECENT_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.slice(0, 5).map((r) => (r && r.icon === 'kanban' ? { ...r, icon: 'square-check' } : r))
        : [];
    } catch (_) {
      return [];
    }
  }

  function saveQuickSearchRecent(item) {
    if (!item || !item.kind || !item.value) return;
    if (item.kind === 'action' && item.value === 'toggle-theme') return;
    const entry = {
      kind: item.kind,
      value: item.value,
      title: item.title,
      sub: item.sub || '',
      icon: item.icon || 'search',
      dotColor: item.dotColor || '',
      channelKind: item.channelKind || '',
      badge: item.badge || ''
    };
    const prev = loadQuickSearchRecent().filter((r) => !(r.kind === entry.kind && r.value === entry.value));
    const next = [entry, ...prev].slice(0, 5);
    try {
      window.localStorage.setItem(QS_RECENT_KEY, JSON.stringify(next));
    } catch (_) {}
  }

  function clearQuickSearchRecent() {
    try {
      window.localStorage.removeItem(QS_RECENT_KEY);
    } catch (_) {}
  }

  function highlightMatchHtml(text, query) {
    const raw = String(text || '');
    const q = String(query || '').trim();
    if (!q) return esc(raw);
    const lower = raw.toLowerCase();
    const idx = lower.indexOf(q.toLowerCase());
    if (idx === -1) return esc(raw);
    return (
      esc(raw.slice(0, idx)) +
      `<mark class="qs-hl">${esc(raw.slice(idx, idx + q.length))}</mark>` +
      esc(raw.slice(idx + q.length))
    );
  }

  function qsMatchScore(item, ql) {
    if (!ql) return 0;
    const title = String(item.title || '').toLowerCase();
    const sub = String(item.sub || '').toLowerCase();
    const kw = String(item.keywords || '').toLowerCase();
    if (title === ql) return 100;
    if (title.startsWith(ql)) return 85;
    if (title.includes(` ${ql}`)) return 72;
    if (title.includes(ql)) return 60;
    if (sub.includes(ql)) return 40;
    if (kw.includes(ql)) return 25;
    return -1;
  }

  function getQuickSearchItems(rawQuery, catFilter, modePrefix) {
    const srv = getActiveServer();
    const trimmed = String(rawQuery || '').trim();
    let mode = modePrefix || '';
    let q = trimmed;
    if (!mode && (trimmed.startsWith('#') || trimmed.startsWith('@') || trimmed.startsWith('>'))) {
      mode = trimmed[0];
      q = trimmed.slice(1).trim();
    }
    const ql = q.toLowerCase();
    const effectiveCat = mode && QS_MODE_META[mode] ? QS_MODE_META[mode].cat : (catFilter || 'all');

    const devLoc = findFirstBranchByType('dev-board');
    const aiLoc = findFirstBranchByType('ai-board');
    const kbLoc = findFirstBranchByType('kb');
    const aiAccess = aiLoc ? getBranchEffectiveAccess(aiLoc, state.activeRoleId) : 'edit';
    const kbAccess = kbLoc ? getBranchEffectiveAccess(kbLoc, state.activeRoleId) : 'edit';

    // Collect full catalog tagged with bucket
    const navEntries = [
      { bucket: 'actions', group: 'Быстрый переход', icon: 'home', title: 'Главная', sub: `Обзор разделов и пространств · ${srv.shortName}`, badge: 'Раздел', kind: 'special', value: 'home', keywords: 'home main главная головна навигация старт обзор', featured: true },
      { bucket: 'actions', group: 'Быстрый переход', icon: 'activity', title: 'Состояние сервера', sub: `TPS, RAM, логи и диагностика · ${srv.shortName}`, badge: 'Раздел', kind: 'special', value: 'server-analytics', keywords: 'server analytics tps ram console статус диагностика мониторинг', featured: true },
      { bucket: 'actions', group: 'Быстрый переход', icon: 'users', title: 'Статистика игроков', sub: `Онлайн, активность, удержание · ${srv.shortName}`, badge: 'Аналитика', kind: 'srv-subview', value: 'players', keywords: 'players online active retention игроки онлайн активные постоянные статистика сессии удержание' },
      { bucket: 'actions', group: 'Быстрый переход', icon: 'network', title: 'Карта связей', sub: 'Интерактивный граф зависимостей', badge: 'Раздел', kind: 'special', value: 'obsidian-graph', keywords: 'graph map карта связей граф дерево связи' },
      { bucket: 'actions', group: 'Быстрый переход', icon: 'boards', title: t('nav.boardsHub'), sub: 'Интерактивные доски, схемы и холст', badge: 'Доски', kind: 'special', value: 'boards-hub', keywords: 'boards relations canvas whiteboard draw paint figma miro схемы доски связи иерархия рисование холст' },
      { bucket: 'actions', group: 'Быстрый переход', icon: 'studio', title: t('nav.studioHub'), sub: 'Ресурсы, исходники, промпты и Labs', badge: 'Студия', kind: 'special', value: 'studio-hub', keywords: 'studio студия склад warehouse assets 3d sprites textures tools prompts ai мастерская ресурсы ассеты код' },
      { bucket: 'actions', group: 'Быстрый переход', icon: 'github', title: t('nav.githubHubTitle'), sub: 'Репозитории, коммиты, PR и плагины', badge: hasRolePerm(state.activeRoleId, 'githubAccess') ? 'GitHub' : 'Закрыто', locked: !hasRolePerm(state.activeRoleId, 'githubAccess'), kind: 'special', value: 'github-hub', keywords: 'github git repo pr actions plugins commits issues releases гитхаб гит репозитории коммиты плагины релизы' },
      { bucket: 'actions', group: 'Быстрый переход', icon: 'flask', title: `${t('nav.studioHub')} → Labs`, sub: 'Эксперименты, тестовые серверы и боты', badge: 'Labs', kind: 'studio-tab', value: 'labs', keywords: 'labs лабс эксперименты r&d beta alpha плагины серверы мини-игры боты механики студия studio' },
      { bucket: 'actions', group: 'Быстрый переход', icon: 'send', title: t('nav.dmsHub'), sub: 'Личные диалоги в стиле Telegram', badge: 'ЛС', kind: 'special', value: 'dms-hub', keywords: 'dm direct telegram личные сообщения лс чат переписка', featured: true },
      { bucket: 'actions', group: 'Быстрый переход', icon: 'server', title: t('nav.discordHub'), sub: 'Серверы Discord, текстовые и голосовые каналы', badge: 'Discord', kind: 'special', value: 'discord-hub', keywords: 'discord servers chat voice дискорд серверы голос каналы связь', featured: true },
      { bucket: 'actions', group: 'Быстрый переход', icon: 'shield', title: t('nav.moderationHubTitle'), sub: 'Вызовы, жалобы, наказания и RCON-мост', badge: 'Модерация', kind: 'special', value: 'moderation-hub', keywords: 'moderation mod модерация модер бан мут жалобы вызовы rcon telegram discord', featured: true },
      { bucket: 'actions', group: 'Быстрый переход', icon: 'sparkles', title: t('nav.aiCorner'), sub: 'Борда автономных задач ИИ', badge: aiAccess === 'none' ? 'Закрыто' : 'ИИ', locked: aiAccess === 'none', kind: 'branch', value: aiLoc && aiLoc.branch.id, keywords: 'ai ии агент ии-агент нейросети gemini claude gpt' },
      { bucket: 'actions', group: 'Быстрый переход', icon: 'book', title: 'База знаний', sub: 'Документация, рецепты и хроника', badge: kbAccess === 'none' ? 'Закрыто' : 'Вики', locked: kbAccess === 'none', kind: 'branch', value: kbLoc && kbLoc.branch.id, keywords: 'docs wiki бз база знаний вики документация', featured: true }
    ];

    if (devLoc) {
      const dAcc = getBranchEffectiveAccess(devLoc, state.activeRoleId);
      navEntries.splice(1, 0, {
        bucket: 'actions',
        group: 'Быстрый переход',
        icon: 'square-check',
        title: 'Задачи',
        sub: `${devLoc.space.name} · Доска и Список`,
        badge: dAcc === 'none' ? 'Закрыто' : 'Задачи',
        locked: dAcc === 'none',
        kind: 'branch',
        value: devLoc.branch.id,
        keywords: 'dev board kanban list борда задачи разработка',
        featured: true
      });
    }

    const actionEntries = [
      { bucket: 'actions', group: 'Быстрые действия', icon: 'square-check', title: 'Создать задачу', sub: 'Новая задача на доске разработчиков', badge: 'Действие', kind: 'action', value: 'create-task', keywords: 'new task создать задачу баг фича mcp', featured: true },
      { bucket: 'actions', group: 'Быстрые действия', icon: 'hash', title: 'Создать канал', sub: 'Текстовый или голосовой канал с правами', badge: 'Действие', kind: 'action', value: 'create-channel', keywords: 'new channel создать канал голос чат', featured: true },
      { bucket: 'actions', group: 'Быстрые действия', icon: 'plus', title: 'Создать пространство', sub: 'Новое пространство с иконкой или эмодзи', badge: 'Действие', kind: 'action', value: 'create-space', keywords: 'new space создать пространство папка' },
      { bucket: 'actions', group: 'Быстрые действия', icon: 'sparkles', title: 'Переключить тему', sub: `Сейчас: ${getThemeMeta(state.theme).label}`, badge: 'Тема', kind: 'action', value: 'toggle-theme', keywords: 'theme dark light тема светлая тёмная', featured: true },
      { bucket: 'actions', group: 'Быстрые действия', icon: 'sparkles', title: 'Antigravity AI — Split-Screen', sub: 'Открыть AI-ассистент рядом с Hub', badge: 'AI', kind: 'action', value: 'open-ai-split-right', keywords: 'antigravity ai split screen разделить экран ии', featured: true },
      { bucket: 'actions', group: 'Быстрые действия', icon: 'sparkles', title: 'Antigravity AI — На весь экран', sub: 'Полноэкранное рабочее пространство AI', badge: 'AI', kind: 'action', value: 'open-ai-split-fullscreen', keywords: 'antigravity ai fullscreen полный экран ии' },
      { bucket: 'actions', group: 'Быстрые действия', icon: 'bot', title: state.rightPanelOpen ? 'Скрыть панель ИИ-агента' : 'Открыть панель ИИ-агента', sub: 'Боковая панель быстрого чата', badge: 'Панель', kind: 'action', value: 'toggle-right-panel', keywords: 'panel drawer agent панель ии агент' },
      { bucket: 'actions', group: 'Быстрые действия', icon: 'cog', title: 'Настройки профиля', sub: `${state.userProfile.name} · аккаунт и тема`, badge: 'Профиль', kind: 'action', value: 'open-profile', keywords: 'profile settings профиль аккаунт google' }
    ];

    const allCatalog = [];

    for (const e of navEntries) {
      if (e.kind === 'branch' && !e.value) continue;
      allCatalog.push(e);
    }
    for (const e of actionEntries) allCatalog.push(e);

    // Servers
    for (const s of state.servers) {
      allCatalog.push({
        bucket: 'actions',
        group: 'Серверы',
        icon: 'server',
        dotColor: s.color,
        title: s.name,
        sub: `${s.serverStatus.host} · ${s.serverStatus.playersOnline} онлайн`,
        badge: s.id === state.activeServerId ? 'Текущий' : 'Сервер',
        kind: 'server',
        value: s.id,
        keywords: `${s.shortName} сервер server`
      });
    }

    // Spaces & Lists
    for (const sp of srv.spaces || []) {
      const spAcc = getEffectiveAccess(sp, state.activeRoleId);
      const firstBr =
        (sp.lists && sp.lists[0]) ||
        (sp.folders && sp.folders[0] && getFolderLists(sp.folders[0])[0]);
      if (firstBr) {
        allCatalog.push({
          bucket: 'actions',
          group: 'Пространства и листы',
          spaceAvatar: sp,
          title: sp.name,
          sub: sp.description || `Пространство · ${(sp.folders || []).length} папок`,
          badge: spAcc === 'none' ? 'Закрыто' : 'Пространство',
          locked: spAcc === 'none',
          kind: 'branch',
          value: firstBr.id,
          keywords: 'пространство space'
        });
      }
      for (const dl of sp.lists || []) {
        const dlAcc = getBranchEffectiveAccess({ space: sp, folder: null, branch: dl }, state.activeRoleId);
        allCatalog.push({
          bucket: 'actions',
          group: 'Пространства и листы',
          icon: dl.icon || 'list',
          title: dl.name,
          sub: `${sp.name} · Лист`,
          badge: dlAcc === 'none' ? 'Закрыто' : 'Лист',
          locked: dlAcc === 'none',
          kind: 'branch',
          value: dl.id,
          keywords: `${sp.name} лист`
        });
      }
      for (const fl of sp.folders || []) {
        for (const br of getFolderLists(fl)) {
          const brAcc = getBranchEffectiveAccess({ space: sp, folder: fl, branch: br }, state.activeRoleId);
          allCatalog.push({
            bucket: 'actions',
            group: 'Пространства и листы',
            icon: !br.icon || br.icon === 'kanban' ? 'square-check' : br.icon,
            title: br.name,
            sub: `${sp.name} / ${fl.name}`,
            badge: brAcc === 'none' ? 'Закрыто' : 'Лист',
            locked: brAcc === 'none',
            kind: 'branch',
            value: br.id,
            keywords: `${sp.name} ${fl.name} лист папка`
          });
        }
      }
    }

    // Channels & Chat Spaces
    for (const cs of getChatSpaces(srv)) {
      const csAcc = getChatSpaceAccess(cs, state.activeRoleId);
      allCatalog.push({
        bucket: 'channels',
        group: 'Серверы чата',
        spaceAvatar: cs,
        title: cs.name,
        sub: cs.description || `${(cs.channels || []).length} каналов`,
        badge: csAcc === 'none' ? 'Закрыт' : 'Сервер',
        locked: csAcc === 'none',
        kind: 'chat-space',
        value: cs.id,
        keywords: 'сервер discord'
      });
      for (const ch of cs.channels || []) {
        const chAcc = csAcc === 'none' ? 'none' : getChannelAccess(ch, state.activeRoleId);
        allCatalog.push({
          bucket: 'channels',
          group: 'Каналы',
          icon: ch.kind === 'voice' ? 'volume' : 'hash',
          title: `${ch.kind === 'voice' ? '' : '#'}${ch.name}`,
          sub: `${cs.name}${ch.topic ? ` · ${ch.topic}` : ''}`,
          badge: chAcc === 'none' ? 'Закрыт' : ch.kind === 'voice' ? 'Голос' : ch.hasUnread ? 'Новое' : '',
          locked: chAcc === 'none',
          kind: 'channel',
          value: ch.id,
          channelKind: ch.kind,
          keywords: `${ch.category || ''} ${cs.name} ${ch.kind === 'voice' ? 'голос voice' : 'чат текст канал'}`
        });
      }
    }

    // Dev Tasks, Subtasks & AI Tasks
    for (const t of srv.devTasks || []) {
      const loc = findBranchLocation(t.branchId);
      const acc = getBranchEffectiveAccess(loc, state.activeRoleId);
      allCatalog.push({
        bucket: 'tasks',
        group: 'Задачи',
        icon: 'square-check',
        title: `${t.code} · ${t.title}`,
        sub: `${(STATUS_COLUMNS.find((c) => c.id === t.status) || {}).title || t.status}${t.source === 'mcp' ? ' · MCP' : ''}`,
        badge: acc === 'none' ? 'Закрыто' : '',
        locked: acc === 'none',
        kind: 'task',
        value: t.id,
        keywords: `${t.description || ''} ${(t.tags || []).join(' ')} ${t.source || ''}`
      });
      for (const st of t.subtasks || []) {
        allCatalog.push({
          bucket: 'tasks',
          group: 'Подзадачи',
          icon: 'check',
          title: `${st.code} · ${st.title}`,
          sub: `В задаче ${t.code}: ${t.title}`,
          badge: st.done ? 'Готово' : '',
          locked: acc === 'none',
          kind: 'task',
          value: t.id,
          keywords: `${t.code} ${t.title}`
        });
      }
    }
    for (const ai of srv.aiTasks || []) {
      allCatalog.push({
        bucket: 'tasks',
        group: 'Задачи ИИ',
        icon: 'sparkles',
        title: `${ai.code} · ${ai.title}`,
        sub: `${ai.topic} · ${ai.agentModel}`,
        badge: aiAccess === 'none' ? 'Закрыто' : 'AI',
        locked: aiAccess === 'none',
        kind: 'ai-task',
        value: ai.topic,
        keywords: `${ai.summary || ''} ${ai.topic || ''}`
      });
    }

    // Knowledge Base (Wiki)
    for (const art of (srv.knowledgeBase && srv.knowledgeBase.articles) || []) {
      const cat = ((srv.knowledgeBase && srv.knowledgeBase.categories) || []).find((c) => c.id === art.categoryId);
      const artAccess =
        window.LaconioKnowledgeBase && typeof window.LaconioKnowledgeBase.getEffectiveArticleAccess === 'function'
          ? window.LaconioKnowledgeBase.getEffectiveArticleAccess(art, state.activeRoleId, state.roles, kbAccess, cat)
          : kbAccess;
      if (artAccess === 'none') continue;
      const secText = (art.sections || []).map((s) => `${s.heading || ''} ${s.body || ''}`).join(' ');
      allCatalog.push({
        bucket: 'wiki',
        group: 'База знаний',
        icon: 'book',
        title: art.title,
        sub: art.summary || art.repoPath || 'Документация сервера',
        badge: artAccess === 'view' ? 'Чтение' : '',
        locked: false,
        kind: 'kb',
        value: art.id,
        keywords: `${art.repoPath || ''} ${(art.tags || []).join(' ')} ${secText}`
      });
    }

    // People & Roles
    for (const u of state.users.filter((x) => !x.isAI)) {
      allCatalog.push({
        bucket: 'people',
        group: 'Команда',
        icon: 'users',
        dotColor: u.avatarColor,
        title: u.name,
        sub: `@${u.username || 'user'}`,
        badge: '',
        kind: 'user',
        value: u.id,
        keywords: 'участник команда человек user'
      });
    }
    for (const r of state.roles) {
      allCatalog.push({
        bucket: 'people',
        group: 'Роли (RBAC)',
        icon: 'shield',
        dotColor: r.color,
        title: r.name,
        sub: r.description,
        badge: r.id === state.activeRoleId ? 'Активна' : r.badge,
        kind: 'role',
        value: r.id,
        keywords: `роль role ${r.id} ${r.badge || ''}`
      });
    }

    // Calm curated empty state when no query & All tab & no mode prefix
    if (!ql && effectiveCat === 'all' && !mode) {
      const recents = loadQuickSearchRecent().slice(0, 4).map((r) => ({
        ...r,
        bucket: 'recent',
        group: 'Недавние',
        isRecent: true
      }));
      const quickNav = navEntries.filter((e) => e.featured && (e.kind !== 'branch' || e.value));
      const quickAct = actionEntries.filter((e) => e.featured);
      const counts = {};
      return {
        items: [...recents, ...quickNav, ...quickAct],
        highlightTerm: '',
        effectiveCat: 'all',
        mode: '',
        counts,
        isCurated: true
      };
    }

    // Score matches per bucket for subtle counts on tabs
    const counts = { all: 0, channels: 0, tasks: 0, wiki: 0, people: 0, actions: 0 };
    const scored = [];
    for (const item of allCatalog) {
      const sc = ql ? qsMatchScore(item, ql) : 1;
      if (sc < 0) continue;
      counts.all += 1;
      if (counts[item.bucket] !== undefined) counts[item.bucket] += 1;
      if (effectiveCat === 'all' || item.bucket === effectiveCat) {
        scored.push({ item, score: sc });
      }
    }

    if (ql) {
      scored.sort((a, b) => b.score - a.score);
    }

    // Group cleanly while preserving group order
    const groupOrder = [];
    const grouped = new Map();
    for (const { item } of scored.slice(0, 36)) {
      if (!grouped.has(item.group)) {
        grouped.set(item.group, []);
        groupOrder.push(item.group);
      }
      grouped.get(item.group).push(item);
    }
    const items = [];
    for (const g of groupOrder) {
      for (const it of grouped.get(g)) items.push(it);
    }

    return { items, highlightTerm: q, effectiveCat, mode, counts, isCurated: false };
  }

  function ensureSearchPaletteShell() {
    const pop = document.getElementById('global-search-popover');
    if (!pop) return null;
    if (pop.dataset.qsReady === '1') return pop;
    pop.dataset.qsReady = '1';
    pop.innerHTML = `
      <div class="qs-input-row">
        <span class="qs-search-ico">${iconSvg('search', 16)}</span>
        <span id="qs-mode-slot"></span>
        <input id="qs-palette-input" type="text" placeholder="Поиск каналов, задач, вики, действий..." autocomplete="off" spellcheck="false" aria-label="Поиск по Hub Laconio" />
        <button type="button" id="qs-clear-btn" class="qs-clear-btn hidden" title="Очистить запрос" aria-label="Очистить">${iconSvg('close', 13)}</button>
        <button type="button" class="qs-esc-btn" data-qs-close="1" title="Закрыть (Esc)">Esc</button>
      </div>
      <div class="qs-tabs-bar">
        <div class="qs-tabs" id="qs-tabs-slot" role="tablist" aria-label="Фильтр категорий"></div>
        <span class="qs-count-label" id="qs-count-slot"></span>
      </div>
      <div class="qs-results" id="qs-results-scroll" role="listbox"></div>
      <div class="qs-footer">
        <span class="qs-footer-hints">
          <span><kbd>↑</kbd><kbd>↓</kbd> выбор</span>
          <span><kbd>Tab</kbd> вкладка</span>
          <span><kbd>↵</kbd> открыть</span>
        </span>
        <span class="qs-footer-modes">
          <button type="button" class="qs-prefix-btn" data-qs-set-mode="#" title="Фильтр по каналам"><code>#</code> каналы</button>
          <button type="button" class="qs-prefix-btn" data-qs-set-mode="@" title="Фильтр по команде и ролям"><code>@</code> команда</button>
          <button type="button" class="qs-prefix-btn" data-qs-set-mode=">" title="Фильтр по действиям и разделам"><code>&gt;</code> действия</button>
        </span>
      </div>
    `;
    return pop;
  }

  function updateSearchPaletteContent() {
    const pop = ensureSearchPaletteShell();
    if (!pop) return;

    const { items, highlightTerm, effectiveCat, mode, counts, isCurated } = getQuickSearchItems(
      state.searchQuery,
      state.searchCategory,
      state.searchMode
    );
    lastQuickSearchItems = items;
    if (state.searchActiveIndex >= items.length) state.searchActiveIndex = Math.max(0, items.length - 1);
    if (state.searchActiveIndex < 0) state.searchActiveIndex = 0;

    // Mode pill inside input row
    const modeSlot = document.getElementById('qs-mode-slot');
    const inp = document.getElementById('qs-palette-input');
    const clearBtn = document.getElementById('qs-clear-btn');
    if (modeSlot) {
      if (mode && QS_MODE_META[mode]) {
        modeSlot.innerHTML = `<button type="button" class="qs-mode-pill" data-qs-clear-mode="1" title="Сбросить режим (Backspace)"><span>${esc(mode)}</span> ${esc(QS_MODE_META[mode].label)} <span class="qs-mode-x">×</span></button>`;
      } else {
        modeSlot.innerHTML = '';
      }
    }
    if (inp) {
      const targetPlaceholder = mode && QS_MODE_META[mode]
        ? QS_MODE_META[mode].placeholder
        : 'Поиск каналов, задач, вики, действий...';
      if (inp.placeholder !== targetPlaceholder) inp.placeholder = targetPlaceholder;
      if (inp.value !== state.searchQuery) inp.value = state.searchQuery;
    }
    if (clearBtn) {
      clearBtn.classList.toggle('hidden', !state.searchQuery && !mode);
    }

    // Category tabs with subtle match counts when searching
    const tabsSlot = document.getElementById('qs-tabs-slot');
    if (tabsSlot) {
      const hasQuery = Boolean(state.searchQuery.trim());
      tabsSlot.innerHTML = QS_CATS.map((c) => {
        const cnt = hasQuery && counts && typeof counts[c.id] === 'number' ? counts[c.id] : null;
        const isActive = effectiveCat === c.id;
        return `<button type="button" class="qs-tab ${isActive ? 'active' : ''}" data-qs-cat="${c.id}" role="tab" aria-selected="${isActive}">${c.label}${cnt !== null && cnt > 0 ? `<span class="qs-tab-cnt">${cnt}</span>` : ''}</button>`;
      }).join('');
    }

    const countSlot = document.getElementById('qs-count-slot');
    if (countSlot) {
      countSlot.textContent = isCurated ? '' : `${items.length}`;
    }

    // Highlight active mode button in footer
    pop.querySelectorAll('[data-qs-set-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.qsSetMode === mode);
    });

    const resultsEl = document.getElementById('qs-results-scroll');
    if (!resultsEl) return;

    if (!items.length) {
      const queryDisp = esc(state.searchQuery.trim());
      resultsEl.innerHTML = `
        <div class="qs-empty">
          <div class="qs-empty-ico">${iconSvg('search', 20)}</div>
          <div class="qs-empty-title">${queryDisp ? `Ничего не найдено по «${queryDisp}»` : 'В этой категории пока пусто'}</div>
          <div class="qs-empty-sub">Попробуйте другой запрос или переключитесь на фильтр</div>
          <div class="qs-empty-actions">
            <button type="button" class="qs-empty-pill" data-qs-set-mode="#"><code>#</code> Каналы</button>
            <button type="button" class="qs-empty-pill" data-qs-set-mode="@"><code>@</code> Команда</button>
            <button type="button" class="qs-empty-pill" data-qs-set-mode=">"><code>&gt;</code> Действия</button>
            <button type="button" class="qs-empty-pill is-reset" data-qs-reset="1">Сбросить</button>
          </div>
        </div>
      `;
      return;
    }

    let lastGroup = null;
    resultsEl.innerHTML = items
      .map((it, idx) => {
        let groupHdr = '';
        if (it.group !== lastGroup) {
          const extra = it.group === 'Недавние'
            ? `<button type="button" class="qs-group-action" data-qs-clear-recent="1">Очистить</button>`
            : '';
          groupHdr = `<div class="qs-group-head"><span>${esc(it.group)}</span>${extra}</div>`;
          lastGroup = it.group;
        }
        const iconHtml = it.spaceAvatar
          ? renderSpaceAvatarHtml(it.spaceAvatar, 26)
          : `<span class="qs-icon" style="${it.dotColor ? `color:${esc(it.dotColor)}` : ''}">${iconSvg(it.locked ? 'lock' : it.isRecent ? 'clock' : it.icon || 'search', 14)}</span>`;
        const metaBadge = it.locked
          ? `<span class="qs-meta is-locked">${iconSvg('lock', 11)} Закрыто</span>`
          : it.badge
          ? `<span class="qs-meta">${esc(it.badge)}</span>`
          : '';
        return `
          ${groupHdr}
          <button type="button" class="qs-item ${idx === state.searchActiveIndex ? 'active' : ''} ${it.locked ? 'is-locked' : ''}" data-qs-idx="${idx}" ${it.kind === 'task' ? `data-ctx="task" data-ctx-id="${esc(it.value)}"` : ''} role="option" aria-selected="${idx === state.searchActiveIndex}">
            ${iconHtml}
            <span class="qs-main">
              <span class="qs-title">${highlightMatchHtml(it.title, highlightTerm)}</span>
              ${it.sub ? `<span class="qs-sub">${highlightMatchHtml(it.sub, highlightTerm)}</span>` : ''}
            </span>
            ${metaBadge}
            <span class="qs-enter-hint" aria-hidden="true">↵</span>
          </button>
        `;
      })
      .join('');

    const activeRow = resultsEl.querySelector('.qs-item.active');
    if (activeRow) activeRow.scrollIntoView({ block: 'nearest' });
  }

  function updateQuickSearchActiveRow(nextIdx) {
    const resultsEl = document.getElementById('qs-results-scroll');
    if (!resultsEl || !lastQuickSearchItems.length) return;
    const bounded = ((nextIdx % lastQuickSearchItems.length) + lastQuickSearchItems.length) % lastQuickSearchItems.length;
    state.searchActiveIndex = bounded;
    resultsEl.querySelectorAll('.qs-item').forEach((el) => {
      const active = Number(el.dataset.qsIdx) === bounded;
      el.classList.toggle('active', active);
      el.setAttribute('aria-selected', String(active));
      if (active) el.scrollIntoView({ block: 'nearest' });
    });
  }

  function openQuickSearch(focusInput, seedQuery) {
    state.openPopover = null;
    state.searchOpen = true;
    state.searchActiveIndex = 0;
    if (typeof seedQuery === 'string') {
      state.searchQuery = seedQuery;
    }
    const overlay = document.getElementById('global-search-overlay');
    if (overlay) overlay.classList.remove('hidden');
    updateSearchPaletteContent();
    if (focusInput) {
      requestAnimationFrame(() => {
        const inp = document.getElementById('qs-palette-input');
        if (inp) {
          inp.focus();
          inp.select();
        }
      });
    }
  }

  function closeQuickSearch(blurInput) {
    state.searchOpen = false;
    state.mobileSearchOpen = false;
    const overlay = document.getElementById('global-search-overlay');
    if (overlay) overlay.classList.add('hidden');
    if (blurInput) {
      const pInp = document.getElementById('qs-palette-input');
      if (pInp) pInp.blur();
      const inp = document.getElementById('global-search-input');
      if (inp) inp.blur();
    }
    syncResponsiveShell();
  }

  function renderSearchPopover() {
    const overlay = document.getElementById('global-search-overlay');
    if (!overlay) return;
    if (!state.searchOpen) {
      overlay.classList.add('hidden');
      return;
    }
    overlay.classList.remove('hidden');
    updateSearchPaletteContent();
  }

  function executeQuickSearchItem(item) {
    if (!item) return;
    saveQuickSearchRecent(item);
    closeQuickSearch(true);

    if (item.kind === 'special') {
      state.specialView = item.value;
      if (item.value === 'server-analytics') state.serverAnalyticsSubView = 'overview';
      renderAll();
      return;
    }
    if (item.kind === 'srv-subview') {
      openServerAnalyticsSubView(item.value);
      return;
    }
    if (item.kind === 'studio-tab') {
      state.specialView = 'studio-hub';
      renderAll();
      if (window.LaconioStudio && typeof window.LaconioStudio.openTab === 'function') {
        window.LaconioStudio.openTab(item.value || 'labs');
      }
      return;
    }
    if (item.kind === 'action') {
      if (item.value === 'create-space') openSpaceModal(null);
      else if (item.value === 'create-task') openNewTaskModal('backlog');
      else if (item.value === 'create-channel') openChannelModal(null, 'text');
      else if (item.value === 'open-profile') openProfileModal();
      else if (item.value === 'toggle-theme') {
        const nextTheme = getEffectiveTheme(state.theme) === 'dark' ? 'light' : 'dark';
        state.theme = nextTheme;
        saveThemePreference(nextTheme);
        if (state.modal && state.modal.type === 'profile') state.modal.draftTheme = nextTheme;
        renderTopbar();
        renderDesktopMenubar();
        showToast(`Тема: ${getThemeMeta(nextTheme).label}`, 'info');
      } else if (item.value === 'toggle-right-panel') {
        state.rightPanelOpen = !state.rightPanelOpen;
        renderTopbar();
      } else if (item.value === 'open-ai-split-right') {
        if (window.LaconioAISplit && typeof window.LaconioAISplit.openAntigravity === 'function') {
          window.LaconioAISplit.openAntigravity('split-right');
        }
      } else if (item.value === 'open-ai-split-fullscreen') {
        if (window.LaconioAISplit && typeof window.LaconioAISplit.openAntigravity === 'function') {
          window.LaconioAISplit.openAntigravity('fullscreen');
        }
      }
      return;
    }
    if (item.kind === 'role') {
      state.activeRoleId = item.value;
      showToast(`Роль: «${getRole(state.activeRoleId).name}»`, 'info');
      renderAll();
      return;
    }
    if (item.kind === 'user') {
      openUserProfileCardModal(item.value, null);
      return;
    }
    if (item.kind === 'server') {
      switchServer(item.value);
      return;
    }
    if (item.kind === 'branch') {
      selectBranch(item.value);
      return;
    }
    if (item.kind === 'chat-space') {
      state.specialView = 'discord-hub';
      state.chatHubMode = 'servers';
      saveChatHubModePreference('servers');
      switchChatSpace(item.value);
      return;
    }
    if (item.kind === 'channel') {
      state.specialView = 'discord-hub';
      state.chatHubMode = 'servers';
      saveChatHubModePreference('servers');
      const found = findAnyChannel(getActiveServer(), item.value);
      if (found) state.activeChatSpaceId = found.chatSpace.id;
      if (item.channelKind === 'voice' && !item.locked) {
        joinVoiceChannel(item.value);
      } else {
        selectChatChannel(item.value);
        if (item.locked) showToast(`Канал закрыт для роли «${getRole(state.activeRoleId).name}»`, 'warning');
      }
      return;
    }
    if (item.kind === 'task') {
      if (item.locked) {
        showToast(`Нет доступа к задаче для роли «${getRole(state.activeRoleId).name}»`, 'warning');
        return;
      }
      const srv = getActiveServer();
      const t = (srv.devTasks || []).find((x) => x.id === item.value);
      if (t) {
        if (t.branchId) selectBranch(t.branchId);
        openTaskDetailModal(t.id);
      }
      return;
    }
    if (item.kind === 'ai-task') {
      const aiLoc = findFirstBranchByType('ai-board');
      if (aiLoc) {
        state.aiTopicFilter = item.value || 'all';
        selectBranch(aiLoc.branch.id);
      }
      return;
    }
    if (item.kind === 'kb') {
      openKbArticle(item.value);
    }
  }

  // =========================================================================
  // ClickUp 4.0 Expandable Global Navigation Rail (58px collapsed / 236px expanded)
  // =========================================================================

  function renderGlobalNavRail() {
    const railEl = document.getElementById('cu-global-rail');
    if (!railEl) return;

    const srv = getActiveServer();
    const curLoc = findBranchLocation(state.activeBranchId);
    const chatLoc = findFirstBranchByType('chat');
    const aiLoc = findFirstBranchByType('ai-board');
    const kbLoc = findFirstBranchByType('kb');
    const unreadDms = getUnreadDmCount();
    const unreadServers = getServerChatsUnreadCount(srv);
    const ticketsUnread = getTicketsUnreadCountSafe();
    const moderationPending = getModerationPendingCountSafe();
    const githubAlerts = getGitHubAlertCountSafe();
    const tpsVal = (srv.serverAnalytics && srv.serverAnalytics.tpsCurrent) || srv.serverStatus.tps || 20.0;
    const tpsHealthy = Number(tpsVal) >= 19.5;
    const tpsColor = tpsHealthy ? 'var(--cu-green-text)' : 'var(--cu-amber-text)';

    const isHome = state.specialView === 'home';
    const isDms = state.specialView === 'dms-hub' || (state.specialView === 'chat-hub' && state.chatHubMode === 'dms');
    const isDiscord =
      state.specialView === 'discord-hub' ||
      (state.specialView === 'chat-hub' && state.chatHubMode !== 'dms') ||
      (!state.specialView && curLoc.branch.type === 'chat');
    const isServer = state.specialView === 'server-analytics';
    const isGraph = state.specialView === 'obsidian-graph';
    const isBoardsHub = state.specialView === 'boards-hub';
    const isStudioHub = state.specialView === 'studio-hub';
    const isGithubHub = state.specialView === 'github-hub';
    const isAiCorner = !state.specialView && curLoc.branch.type === 'ai-board';
    const isKb = !state.specialView && curLoc.branch.type === 'kb';
    const isTickets = state.specialView === 'tickets-hub';
    const isFinance = state.specialView === 'finance-hub';
    const isModeration = state.specialView === 'moderation-hub';
    const isSpaces =
      state.specialView === 'tasks-hub' ||
      Boolean(state.spacesPanelOpen) ||
      (!state.specialView && curLoc.branch.type !== 'chat' && !isAiCorner && !isKb);
    const aiLocked = aiLoc && getBranchEffectiveAccess(aiLoc, state.activeRoleId) === 'none';
    const kbLocked = kbLoc && getBranchEffectiveAccess(kbLoc, state.activeRoleId) === 'none';
    const githubLocked = !hasRolePerm(state.activeRoleId, 'githubAccess');

    const role = getRole(state.activeRoleId);
    const displayUser = getCurrentSimUser();
    const isPrimaryProfile = displayUser.id === 'u-alexey';
    const activeStatusKey = isPrimaryProfile
      ? state.userProfile.status || 'online'
      : displayUser.status || state.userProfile.status || 'online';
    const statusMeta = USER_STATUS_META[activeStatusKey] || USER_STATUS_META.online;
    const avatarBg = isPrimaryProfile ? state.userProfile.avatarColor : displayUser.avatarColor || role.color;
    const authAccountsCount =
      window.LaconioAuthCore && typeof window.LaconioAuthCore.getAccounts === 'function'
        ? window.LaconioAuthCore.getAccounts().length
        : 0;

    const expanded = Boolean(state.railExpanded);
    const sidebarToggleTitle = expanded ? t('rail.toggleSidebar') : t('rail.expandSidebar');
    const sidebarToggleShort = expanded ? t('rail.toggleSidebar').split('(')[0].trim() : t('rail.expandSidebar').split('(')[0].trim();
    const aiSplit = getAiSplitStateSafe();
    const isAiSplitOpen = Boolean(aiSplit && aiSplit.open && aiSplit.isAI);
    const aiSplitLabel = isAiSplitOpen ? 'Свернуть Antigravity AI' : 'Antigravity AI';
    const aiSplitTitle = isAiSplitOpen ? 'Свернуть Antigravity AI' : 'Antigravity AI · Split-Screen / Full-Screen';
    const quickCreateShort = t('rail.quickCreate').split('(')[0].trim();

    function railTipAttrs(label, opts) {
      const cfg = opts || {};
      const titleText = cfg.title || label;
      const ariaText = cfg.ariaLabel || label;
      let attrs = `data-rail-tooltip="${esc(label)}" data-rail-title="${esc(titleText)}" aria-label="${esc(ariaText)}"`;
      if (cfg.meta) {
        attrs += ` data-rail-tooltip-meta="${esc(cfg.meta)}"`;
      }
      if (cfg.metaColor) {
        attrs += ` data-rail-tooltip-meta-color="${esc(cfg.metaColor)}"`;
      }
      if (expanded && titleText) {
        attrs += ` title="${esc(titleText)}"`;
      }
      return attrs;
    }

    railEl.classList.toggle('is-expanded', expanded);
    if (expanded) hideRailTooltip();

    railEl.innerHTML = `
      <div class="cu-rail-top">
        <button type="button" class="cu-rail-item ${isHome ? 'active' : ''}" data-open-special="home" ${railTipAttrs(t('rail.home'), { title: t('nav.home') })}>
          <span class="cu-rail-ico">${iconSvg('home', 16)}</span>
          <span class="cu-rail-label cu-rail-label-short">${esc(t('rail.home'))}</span>
          <span class="cu-rail-label cu-rail-label-full">${esc(t('nav.home'))}</span>
        </button>
        <button type="button" class="cu-rail-item ${isSpaces ? 'active' : ''} ${state.spacesPanelOpen ? 'is-panel-open' : ''}" data-rail-action="spaces" ${railTipAttrs(t('rail.spaces'), { title: t('nav.tasks') })} aria-expanded="${String(Boolean(state.spacesPanelOpen))}">
          <span class="cu-rail-ico">${iconSvg('square-check', 16)}</span>
          <span class="cu-rail-label cu-rail-label-short">${esc(t('rail.spaces'))}</span>
          <span class="cu-rail-label cu-rail-label-full">${esc(t('nav.tasks'))}</span>
          <span class="cu-rail-chevron" aria-hidden="true">${iconSvg('chevron-right', 13)}</span>
        </button>
        <div class="cu-rail-divider" aria-hidden="true"></div>
        <button type="button" class="cu-rail-item ${isDms ? 'active' : ''}" data-open-special="dms-hub" ${railTipAttrs(t('rail.dms'), { title: t('nav.dmsHub') })}>
          <span class="cu-rail-ico">
            ${iconSvg('send', 15)}
            ${unreadDms > 0 ? `<span class="cu-rail-badge cu-rail-badge-ico">${unreadDms > 99 ? '99+' : unreadDms}</span>` : ''}
          </span>
          <span class="cu-rail-label cu-rail-label-short">${esc(t('rail.dms'))}</span>
          <span class="cu-rail-label cu-rail-label-full">${esc(t('nav.dmsHub'))}</span>
          ${unreadDms > 0 ? `<span class="cu-unread-badge cu-rail-meta-pill">${unreadDms > 99 ? '99+' : unreadDms}</span>` : ''}
        </button>
        <button type="button" class="cu-rail-item ${isDiscord ? 'active' : ''}" data-open-special="discord-hub" ${railTipAttrs(t('rail.discord'), { title: t('nav.discordHub') })}>
          <span class="cu-rail-ico">
            ${iconSvg('server', 16)}
            ${unreadServers > 0 ? `<span class="cu-rail-badge cu-rail-badge-ico">${unreadServers > 99 ? '99+' : unreadServers}</span>` : ''}
          </span>
          <span class="cu-rail-label cu-rail-label-short">${esc(t('rail.discord'))}</span>
          <span class="cu-rail-label cu-rail-label-full">${esc(t('nav.discordHub'))}</span>
          ${unreadServers > 0 ? `<span class="cu-unread-badge cu-rail-meta-pill">${unreadServers > 99 ? '99+' : unreadServers}</span>` : ''}
        </button>
        <div class="cu-rail-divider" aria-hidden="true"></div>
        <button type="button" class="cu-rail-item ${isServer ? 'active' : ''}" data-open-special="server-analytics" ${railTipAttrs(t('rail.server'), { title: `${t('nav.serverStatus')} (${Number(tpsVal).toFixed(1)} TPS)`, meta: `${Number(tpsVal).toFixed(1)} TPS`, metaColor: tpsColor })}>
          <span class="cu-rail-ico">
            ${iconSvg('activity', 16)}
            <span class="cu-rail-dot ${tpsHealthy ? 'is-ok' : 'is-warn'}" aria-hidden="true"></span>
          </span>
          <span class="cu-rail-label cu-rail-label-short">${esc(t('rail.server'))}</span>
          <span class="cu-rail-label cu-rail-label-full">${esc(t('nav.serverStatus'))}</span>
          <span class="cu-rail-tps mono" style="color:${tpsColor}">${Number(tpsVal).toFixed(1)} TPS</span>
        </button>
        <button type="button" class="cu-rail-item ${isGraph ? 'active' : ''}" data-open-special="obsidian-graph" ${railTipAttrs(t('rail.graph'), { title: t('nav.obsidianGraph') })}>
          <span class="cu-rail-ico">${iconSvg('network', 16)}</span>
          <span class="cu-rail-label cu-rail-label-short">${esc(t('rail.graph'))}</span>
          <span class="cu-rail-label cu-rail-label-full">${esc(t('nav.obsidianGraph'))}</span>
        </button>
        <button type="button" class="cu-rail-item ${isBoardsHub ? 'active' : ''}" data-open-special="boards-hub" ${railTipAttrs(t('rail.boards'), { title: t('nav.boardsHub') })}>
          <span class="cu-rail-ico">${iconSvg('boards', 16)}</span>
          <span class="cu-rail-label cu-rail-label-short">${esc(t('rail.boards'))}</span>
          <span class="cu-rail-label cu-rail-label-full">${esc(t('nav.boardsHub'))}</span>
        </button>
        <button type="button" class="cu-rail-item ${isStudioHub ? 'active' : ''}" data-open-special="studio-hub" ${railTipAttrs(t('rail.studio'), { title: t('nav.studioHub') })}>
          <span class="cu-rail-ico">${iconSvg('studio', 16)}</span>
          <span class="cu-rail-label cu-rail-label-short">${esc(t('rail.studio'))}</span>
          <span class="cu-rail-label cu-rail-label-full">${esc(t('nav.studioHub'))}</span>
        </button>
        <div class="cu-rail-split-row ${isGithubHub ? 'active' : ''}">
          <button type="button" class="cu-rail-item cu-rail-split-main ${isGithubHub ? 'active' : ''} ${githubLocked ? 'is-locked' : ''}" data-open-special="github-hub" ${railTipAttrs(t('rail.github'), { title: t('nav.githubHubTitle') })}>
            <span class="cu-rail-ico">
              ${githubLocked ? iconSvg('lock', 15) : iconSvg('github', 16)}
              <span class="cu-rail-badge cu-rail-badge-ico ${!githubLocked && githubAlerts > 0 ? '' : 'hidden'}" data-github-alert-badge>${githubAlerts > 99 ? '99+' : githubAlerts}</span>
            </span>
            <span class="cu-rail-label cu-rail-label-short">${esc(t('rail.github'))}</span>
            <span class="cu-rail-label cu-rail-label-full">${esc(t('nav.githubHub'))}</span>
            <span id="sidebar-github-alert-badge" class="cu-unread-badge cu-rail-meta-pill ${!githubLocked && githubAlerts > 0 ? '' : 'hidden'}" data-github-alert-badge>${githubAlerts > 99 ? '99+' : githubAlerts}</span>
          </button>
          <button type="button" class="cu-nav-popout-btn cu-rail-popout-btn" data-open-module-window="github-hub" title="Открыть GitHub Hub в отдельном окне" aria-label="Открыть GitHub Hub в отдельном окне">
            ${iconSvg('external-link', 12)}
          </button>
        </div>
        ${
          aiLoc
            ? `<button type="button" class="cu-rail-item cu-rail-item-expanded-only ${isAiCorner ? 'active' : ''} ${aiLocked ? 'is-locked' : ''}" data-branch-id="${esc(aiLoc.branch.id)}" ${railTipAttrs(t('nav.aiCorner'))}>
                <span class="cu-rail-ico">${aiLocked ? iconSvg('lock', 15) : `<span class="cu-sparkle-grad" style="font-size:14px;line-height:1">✦</span>`}</span>
                <span class="cu-rail-label cu-rail-label-full">${esc(t('nav.aiCorner'))}</span>
              </button>`
            : ''
        }
        ${
          kbLoc
            ? `<button type="button" class="cu-rail-item ${isKb ? 'active' : ''} ${kbLocked ? 'is-locked' : ''}" data-branch-id="${esc(kbLoc.branch.id)}" ${railTipAttrs(t('rail.kb'), { title: t('nav.knowledgeBase') })}>
                <span class="cu-rail-ico">${kbLocked ? iconSvg('lock', 15) : iconSvg('book', 16)}</span>
                <span class="cu-rail-label cu-rail-label-short">${esc(t('rail.kb'))}</span>
                <span class="cu-rail-label cu-rail-label-full">${esc(t('nav.knowledgeBase'))}</span>
              </button>`
            : ''
        }

        <div class="cu-rail-group-header">
          <span class="cu-section-label">${esc(t('nav.testPanels'))}</span>
          <span class="cu-test-tag">TEST</span>
        </div>

        <div class="cu-rail-split-row ${isTickets ? 'active' : ''}">
          <button type="button" class="cu-rail-item cu-rail-split-main ${isTickets ? 'active' : ''}" data-open-special="tickets-hub" ${railTipAttrs(t('rail.tickets'), { title: t('nav.ticketsHubTitle') })}>
            <span class="cu-rail-ico">
              ${iconSvg('ticket', 16)}
              <span class="cu-rail-badge cu-rail-badge-ico ${ticketsUnread > 0 ? '' : 'hidden'}" data-tickets-unread-badge>${ticketsUnread > 99 ? '99+' : ticketsUnread}</span>
            </span>
            <span class="cu-rail-label cu-rail-label-short">${esc(t('rail.tickets'))}</span>
            <span class="cu-rail-label cu-rail-label-full">${esc(t('nav.ticketsHub'))}</span>
            <span id="sidebar-tickets-unread-badge" class="cu-unread-badge cu-rail-meta-pill ${ticketsUnread > 0 ? '' : 'hidden'}" data-tickets-unread-badge>${ticketsUnread > 99 ? '99+' : ticketsUnread}</span>
          </button>
          <button type="button" class="cu-nav-popout-btn cu-rail-popout-btn" data-open-module-window="tickets-hub" title="Открыть в отдельном окне" aria-label="Открыть «Тикеты» в отдельном окне">
            ${iconSvg('external-link', 12)}
          </button>
        </div>

        <div class="cu-rail-split-row ${isFinance ? 'active' : ''}">
          <button type="button" class="cu-rail-item cu-rail-split-main ${isFinance ? 'active' : ''}" data-open-special="finance-hub" ${railTipAttrs(t('rail.finance'), { title: t('nav.financeHub') })}>
            <span class="cu-rail-ico">${iconSvg('wallet', 16)}</span>
            <span class="cu-rail-label cu-rail-label-short">${esc(t('rail.finance'))}</span>
            <span class="cu-rail-label cu-rail-label-full">${esc(t('nav.financeHub'))}</span>
          </button>
          <button type="button" class="cu-nav-popout-btn cu-rail-popout-btn" data-open-module-window="finance-hub" title="Открыть в отдельном окне" aria-label="Открыть «Финансовый отчёт» в отдельном окне">
            ${iconSvg('external-link', 12)}
          </button>
        </div>

        <div class="cu-rail-split-row ${isModeration ? 'active' : ''}">
          <button type="button" class="cu-rail-item cu-rail-split-main ${isModeration ? 'active' : ''}" data-open-special="moderation-hub" ${railTipAttrs(t('nav.moderationHub'), { title: t('nav.moderationHubTitle') })}>
            <span class="cu-rail-ico">
              ${iconSvg('shield', 16)}
              <span class="cu-rail-badge cu-rail-badge-ico ${moderationPending > 0 ? '' : 'hidden'}" data-moderation-unread-badge>${moderationPending > 99 ? '99+' : moderationPending}</span>
            </span>
            <span class="cu-rail-label cu-rail-label-short">${esc(t('rail.moderation'))}</span>
            <span class="cu-rail-label cu-rail-label-full">${esc(t('nav.moderationHub'))}</span>
            <span id="sidebar-moderation-unread-badge" class="cu-unread-badge cu-rail-meta-pill ${moderationPending > 0 ? '' : 'hidden'}" data-moderation-unread-badge>${moderationPending > 99 ? '99+' : moderationPending}</span>
          </button>
          <button type="button" class="cu-nav-popout-btn cu-rail-popout-btn" data-open-module-window="moderation-hub" title="Открыть в отдельном окне" aria-label="Открыть «Центр модерации» в отдельном окне">
            ${iconSvg('external-link', 12)}
          </button>
        </div>
      </div>
      <div class="cu-rail-bottom">
        <button id="rail-quick-create-btn" type="button" class="cu-rail-util-btn cu-rail-create-btn" data-rail-action="quick-create" ${railTipAttrs(quickCreateShort, { title: t('rail.quickCreate'), ariaLabel: t('rail.quickCreate'), meta: 'Alt+N' })}>
          <span class="cu-rail-util-ico">${iconSvg('plus', 15)}</span>
          <span class="cu-rail-util-label">${esc(quickCreateShort)}</span>
        </button>
        <button id="rail-ai-split-btn" type="button" class="cu-rail-util-btn cu-rail-ai-btn ${isAiSplitOpen ? 'active is-open' : ''}" data-rail-action="toggle-ai-split" ${railTipAttrs(aiSplitLabel, { title: aiSplitTitle, ariaLabel: 'Antigravity AI' })} aria-expanded="${String(isAiSplitOpen)}">
          <span class="cu-rail-util-ico">
            <span class="cu-ai-orb-icon" aria-hidden="true">✦</span>
            <span class="cu-rail-ai-dot" aria-hidden="true"></span>
          </span>
          <span class="cu-rail-util-label">Antigravity AI</span>
        </button>
        ${(() => {
          const isGuideOpen = Boolean(window.LaconioGuide && typeof window.LaconioGuide.isPanelOpen === 'function' && window.LaconioGuide.isPanelOpen());
          const gState = window.LaconioGuide && typeof window.LaconioGuide.getState === 'function' ? window.LaconioGuide.getState() : null;
          const gDone = Boolean(gState && gState.tourCompleted);
          const gStats = gState && gState.stats ? gState.stats : { done: 0, total: 6 };
          const gAllDone = gDone && gStats.done === gStats.total;
          return `<button id="rail-guide-btn" type="button" class="cu-rail-util-btn cu-rail-guide-btn ${isGuideOpen ? 'active is-open' : ''}" data-rail-action="toggle-guide" ${railTipAttrs(t('rail.guideShort'), { title: t('rail.guide'), ariaLabel: t('rail.guide'), meta: 'Alt+H' })} aria-expanded="${String(isGuideOpen)}">
          <span class="cu-rail-util-ico">
            ${iconSvg('help-circle', 16)}
            <span class="cu-rail-guide-dot" aria-hidden="true" style="${gDone ? 'display:none' : ''}"></span>
          </span>
          <span class="cu-rail-util-label">${esc(t('rail.guideShort'))}</span>
          <span class="cu-rail-guide-pill ${gAllDone ? 'is-done' : ''}">${gAllDone ? '✓' : `${gStats.done}/${gStats.total}`}</span>
        </button>`;
        })()}
        <button id="rail-sidebar-toggle-btn" type="button" class="cu-rail-util-btn ${expanded ? 'active' : ''}" data-rail-action="toggle-sidebar" ${railTipAttrs(sidebarToggleShort, { title: sidebarToggleTitle, ariaLabel: sidebarToggleTitle, meta: 'Ctrl+\\' })} aria-pressed="${String(expanded)}">
          <span class="cu-rail-util-ico">${iconSvg('panel-left', 15)}</span>
          <span class="cu-rail-util-label">${esc(sidebarToggleShort)}</span>
        </button>
        <div class="cu-rail-profile-row">
          <button type="button" class="cu-rail-avatar-btn" data-footer-popout-toggle="1" ${railTipAttrs(displayUser.name, { title: `${displayUser.name} (@${displayUser.username || 'username1'}) · ${statusMeta.label}`, ariaLabel: displayUser.name, meta: statusMeta.label })}>
            <span class="cu-rail-util-ico">
              <span class="cu-footer-avatar-wrap">
                ${renderAvatarCircleHtml(displayUser, { bgColor: avatarBg })}
                <span class="cu-user-status-dot ${statusMeta.cls}"></span>
              </span>
            </span>
            <span class="cu-rail-profile-meta">
              <span class="cu-footer-profile-name">${esc(displayUser.name)}</span>
              <span class="cu-footer-profile-sub"><span class="mono">@${esc(displayUser.username || 'username1')}</span> · ${esc(statusMeta.label)}</span>
            </span>
            ${authAccountsCount > 1 ? `<span class="cu-tab-badge cu-rail-acc-count" style="font-size:10px;padding:0 5px;flex-shrink:0" title="Аккаунтов на устройстве: ${authAccountsCount}">${authAccountsCount}</span>` : ''}
          </button>
          <button type="button" class="cu-footer-settings-btn cu-rail-settings-btn" data-open-user-settings="1" title="Настройки пользователя" aria-label="Настройки пользователя">
            ${iconSvg('cog', 15)}
          </button>
        </div>
      </div>
      <div class="cu-rail-resizer" data-rail-resizer="1" role="separator" aria-orientation="vertical" aria-label="Изменить ширину левой панели" title="Потяните, чтобы расширить или сузить панель (двойной клик — переключить)"></div>
    `;
  }

  function syncRailExpandedDom() {
    const railEl = document.getElementById('cu-global-rail');
    if (!railEl || !railEl.children.length) {
      renderGlobalNavRail();
      return;
    }
    const expanded = Boolean(state.railExpanded);
    railEl.classList.toggle('is-expanded', expanded);
    if (expanded) hideRailTooltip();

    const sidebarToggleTitle = expanded ? t('rail.toggleSidebar') : t('rail.expandSidebar');
    const sidebarToggleShort = expanded ? t('rail.toggleSidebar').split('(')[0].trim() : t('rail.expandSidebar').split('(')[0].trim();

    railEl.querySelectorAll('[data-rail-tooltip]').forEach((btn) => {
      if (expanded) {
        const titleText = btn.getAttribute('data-rail-title') || btn.getAttribute('data-rail-tooltip') || '';
        if (titleText) btn.setAttribute('title', titleText);
      } else {
        btn.removeAttribute('title');
      }
    });

    const toggleBtn = document.getElementById('rail-sidebar-toggle-btn');
    if (toggleBtn) {
      toggleBtn.classList.toggle('active', expanded);
      toggleBtn.setAttribute('aria-pressed', String(expanded));
      toggleBtn.setAttribute('aria-label', sidebarToggleTitle);
      toggleBtn.setAttribute('data-rail-tooltip', sidebarToggleShort);
      toggleBtn.setAttribute('data-rail-title', sidebarToggleTitle);
      if (expanded) {
        toggleBtn.setAttribute('title', sidebarToggleTitle);
      } else {
        toggleBtn.removeAttribute('title');
      }
      const labelEl = toggleBtn.querySelector('.cu-rail-util-label');
      if (labelEl) labelEl.textContent = sidebarToggleShort;
    }
  }

  let railTooltipEl = null;
  let railTooltipTarget = null;
  let railInteractionsBound = false;

  function ensureRailTooltip() {
    if (!railTooltipEl || !railTooltipEl.isConnected) {
      railTooltipEl = document.getElementById('cu-rail-tooltip');
      if (!railTooltipEl) {
        railTooltipEl = document.createElement('div');
        railTooltipEl.id = 'cu-rail-tooltip';
        railTooltipEl.className = 'cu-rail-tooltip';
        railTooltipEl.setAttribute('role', 'tooltip');
        railTooltipEl.setAttribute('aria-hidden', 'true');
        document.body.appendChild(railTooltipEl);
      }
    }
    return railTooltipEl;
  }

  function hideRailTooltip() {
    railTooltipTarget = null;
    if (railTooltipEl) {
      railTooltipEl.classList.remove('is-visible');
      railTooltipEl.setAttribute('aria-hidden', 'true');
    }
  }

  function showRailTooltip(triggerEl) {
    if (!triggerEl) {
      hideRailTooltip();
      return;
    }
    const railEl = document.getElementById('cu-global-rail');
    if (!railEl || railEl.classList.contains('is-expanded') || railEl.classList.contains('is-resizing')) {
      hideRailTooltip();
      return;
    }
    const label = triggerEl.getAttribute('data-rail-tooltip');
    if (!label) {
      hideRailTooltip();
      return;
    }
    const meta = triggerEl.getAttribute('data-rail-tooltip-meta') || '';
    const metaColor = triggerEl.getAttribute('data-rail-tooltip-meta-color') || '';
    const tip = ensureRailTooltip();
    tip.textContent = '';

    const labelSpan = document.createElement('span');
    labelSpan.textContent = label;
    tip.appendChild(labelSpan);

    if (meta) {
      const metaSpan = document.createElement('span');
      metaSpan.className = 'cu-rail-tooltip-meta';
      metaSpan.textContent = meta;
      if (metaColor) metaSpan.style.color = metaColor;
      tip.appendChild(metaSpan);
    }

    const railRect = railEl.getBoundingClientRect();
    const rect = triggerEl.getBoundingClientRect();
    const centerY = Math.max(20, Math.min(window.innerHeight - 20, rect.top + rect.height / 2));

    tip.style.left = `${Math.round(railRect.right + 10)}px`;
    tip.style.top = `${Math.round(centerY)}px`;
    tip.classList.add('is-visible');
    tip.setAttribute('aria-hidden', 'false');
    railTooltipTarget = triggerEl;
  }

  function initGlobalRailInteractions() {
    if (railInteractionsBound) return;
    railInteractionsBound = true;

    let activeDrag = null;

    document.addEventListener('pointerover', (e) => {
      if (e.pointerType === 'touch') return;
      const railEl = document.getElementById('cu-global-rail');
      if (!railEl || !railEl.contains(e.target)) return;
      if (railEl.classList.contains('is-expanded') || railEl.classList.contains('is-resizing')) {
        hideRailTooltip();
        return;
      }
      const trigger = e.target.closest('[data-rail-tooltip]');
      if (!trigger || !railEl.contains(trigger)) {
        hideRailTooltip();
        return;
      }
      if (trigger === railTooltipTarget) return;
      showRailTooltip(trigger);
    });

    document.addEventListener('pointerout', (e) => {
      if (!railTooltipTarget) return;
      if (e.relatedTarget && railTooltipTarget.contains(e.relatedTarget)) return;
      const railEl = document.getElementById('cu-global-rail');
      const nextTrigger =
        e.relatedTarget && railEl && railEl.contains(e.relatedTarget) && e.relatedTarget.closest
          ? e.relatedTarget.closest('[data-rail-tooltip]')
          : null;
      if (nextTrigger && nextTrigger !== railTooltipTarget) {
        showRailTooltip(nextTrigger);
        return;
      }
      hideRailTooltip();
    });

    document.addEventListener('focusin', (e) => {
      const railEl = document.getElementById('cu-global-rail');
      if (!railEl || !railEl.contains(e.target)) return;
      if (railEl.classList.contains('is-expanded') || railEl.classList.contains('is-resizing')) {
        hideRailTooltip();
        return;
      }
      const trigger = e.target.closest('[data-rail-tooltip]');
      if (!trigger || !railEl.contains(trigger)) return;
      try {
        if (!trigger.matches(':focus-visible')) return;
      } catch (_) {}
      showRailTooltip(trigger);
    });

    document.addEventListener('focusout', (e) => {
      if (railTooltipTarget && e.target.closest && e.target.closest('[data-rail-tooltip]') === railTooltipTarget) {
        hideRailTooltip();
      }
    });

    document.addEventListener(
      'pointerdown',
      (e) => {
        hideRailTooltip();
        const resizer = e.target.closest('[data-rail-resizer]');
        if (!resizer || e.button !== 0 || window.innerWidth < 1024) return;
        const railEl = document.getElementById('cu-global-rail');
        const appEl = document.getElementById('app');
        if (!railEl) return;

        e.preventDefault();
        const railRect = railEl.getBoundingClientRect();
        const rootScale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui-scale')) || 1;
        const vw = window.innerWidth;
        const baseCollapsedW = vw >= 2400 ? 68 : vw >= 1920 ? 62 : vw <= 1439 ? 54 : 58;
        const collapsedW = Math.round(baseCollapsedW * rootScale);

        activeDrag = {
          pointerId: e.pointerId,
          resizer,
          railEl,
          appEl,
          railLeft: railRect.left,
          startX: e.clientX,
          collapsedW,
          lastRawW: railRect.width,
          moved: false
        };

        try {
          resizer.setPointerCapture(e.pointerId);
        } catch (_) {}
        railEl.classList.add('is-resizing');
        document.body.classList.add('cu-rail-resizing');
      },
      true
    );

    document.addEventListener('pointermove', (e) => {
      if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
      if (!activeDrag.moved && Math.abs(e.clientX - activeDrag.startX) < 3) return;
      activeDrag.moved = true;

      const rawW = Math.max(activeDrag.collapsedW, Math.min(RAIL_MAX_EXPANDED_W, e.clientX - activeDrag.railLeft));
      activeDrag.lastRawW = rawW;
      activeDrag.railEl.style.width = `${Math.round(rawW)}px`;

      const shouldExpand = rawW >= RAIL_EXPAND_THRESHOLD;
      activeDrag.railEl.classList.toggle('is-expanded', shouldExpand);
      if (activeDrag.appEl) {
        activeDrag.appEl.classList.toggle('rail-expanded', shouldExpand);
      }
    });

    function finishRailDrag(e) {
      if (!activeDrag || (e && e.pointerId !== activeDrag.pointerId)) return;
      const drag = activeDrag;
      activeDrag = null;

      try {
        if (drag.resizer && drag.resizer.hasPointerCapture && drag.resizer.hasPointerCapture(drag.pointerId)) {
          drag.resizer.releasePointerCapture(drag.pointerId);
        }
      } catch (_) {}

      document.body.classList.remove('cu-rail-resizing');

      if (drag.moved) {
        if (drag.lastRawW >= RAIL_EXPAND_THRESHOLD) {
          const finalW = Math.max(RAIL_MIN_EXPANDED_W, Math.min(RAIL_MAX_EXPANDED_W, Math.round(drag.lastRawW)));
          saveRailWidthPreference(finalW);
          document.documentElement.style.setProperty('--rail-expanded-w', `${finalW}px`);
          state.railExpanded = true;
          saveRailExpandedPreference(true);
        } else {
          state.railExpanded = false;
          saveRailExpandedPreference(false);
        }
        drag.railEl.classList.remove('is-resizing');
        void drag.railEl.offsetWidth;
        drag.railEl.style.width = '';
        syncResponsiveShell();
        syncRailExpandedDom();
        renderDesktopMenubar();
      } else {
        drag.railEl.classList.remove('is-resizing');
        drag.railEl.style.width = '';
      }
    }

    document.addEventListener('pointerup', finishRailDrag);
    document.addEventListener('pointercancel', finishRailDrag);

    document.addEventListener('dblclick', (e) => {
      const resizer = e.target.closest('[data-rail-resizer]');
      if (!resizer || window.innerWidth < 1024) return;
      e.preventDefault();
      toggleDesktopSidebar();
    });

    document.addEventListener('click', () => hideRailTooltip(), true);
    document.addEventListener('scroll', () => hideRailTooltip(), true);
    window.addEventListener('blur', () => hideRailTooltip());
    window.addEventListener('resize', () => hideRailTooltip());
  }

  // =========================================================================
  // Dedicated Left Spaces Panel (Collapsible Tree + Mobile User Footer)
  // =========================================================================

  function renderSidebar() {
    renderGlobalNavRail();
    const srv = getActiveServer();
    const mobileNavEl = document.getElementById('sidebar-mobile-quick-nav');
    const noticeEl = document.getElementById('sidebar-rbac-notice');
    const treeEl = document.getElementById('sidebar-spaces-tree');
    const footerEl = document.getElementById('sidebar-user-footer');

    if (mobileNavEl) {
      const unreadDms = getUnreadDmCount();
      const unreadServers = getServerChatsUnreadCount(srv);
      const ticketsUnread = getTicketsUnreadCountSafe();
      const moderationPending = getModerationPendingCountSafe();
      const githubAlerts = getGitHubAlertCountSafe();
      const githubLocked = !hasRolePerm(state.activeRoleId, 'githubAccess');
      mobileNavEl.innerHTML = `
        <button type="button" class="cu-nav-item ${state.specialView === 'home' ? 'active' : ''}" data-open-special="home">
          ${iconSvg('home', 14)}
          <span class="tree-label">${esc(t('nav.home'))}</span>
        </button>
        <button type="button" class="cu-nav-item ${state.specialView === 'studio-hub' ? 'active' : ''}" data-open-special="studio-hub">
          ${iconSvg('studio', 14)}
          <span class="tree-label">${esc(t('nav.studioHub'))}</span>
        </button>
        <button type="button" class="cu-nav-item ${state.specialView === 'github-hub' ? 'active' : ''} ${githubLocked ? 'is-locked' : ''}" data-open-special="github-hub">
          ${githubLocked ? iconSvg('lock', 13) : iconSvg('github', 14)}
          <span class="tree-label">${esc(t('nav.githubHub'))}</span>
          <span class="cu-unread-badge ${!githubLocked && githubAlerts > 0 ? '' : 'hidden'}" data-github-alert-badge>${githubAlerts > 99 ? '99+' : githubAlerts}</span>
        </button>
        <button type="button" class="cu-nav-item ${state.specialView === 'dms-hub' ? 'active' : ''}" data-open-special="dms-hub">
          ${iconSvg('send', 14)}
          <span class="tree-label">${esc(t('nav.dmsHub'))}</span>
          ${unreadDms > 0 ? `<span class="cu-unread-badge">${unreadDms > 99 ? '99+' : unreadDms}</span>` : ''}
        </button>
        <button type="button" class="cu-nav-item ${state.specialView === 'discord-hub' ? 'active' : ''}" data-open-special="discord-hub">
          ${iconSvg('server', 14)}
          <span class="tree-label">${esc(t('nav.discordHub'))}</span>
          ${unreadServers > 0 ? `<span class="cu-unread-badge">${unreadServers > 99 ? '99+' : unreadServers}</span>` : ''}
        </button>
        <button type="button" class="cu-nav-item ${state.specialView === 'tickets-hub' ? 'active' : ''}" data-open-special="tickets-hub">
          ${iconSvg('ticket', 14)}
          <span class="tree-label">${esc(t('nav.ticketsHub'))}</span>
          ${ticketsUnread > 0 ? `<span class="cu-unread-badge">${ticketsUnread > 99 ? '99+' : ticketsUnread}</span>` : ''}
        </button>
        <button type="button" class="cu-nav-item ${state.specialView === 'finance-hub' ? 'active' : ''}" data-open-special="finance-hub">
          ${iconSvg('wallet', 14)}
          <span class="tree-label">${esc(t('nav.financeHub'))}</span>
        </button>
        <button type="button" class="cu-nav-item ${state.specialView === 'moderation-hub' ? 'active' : ''}" data-open-special="moderation-hub">
          ${iconSvg('shield', 14)}
          <span class="tree-label">${esc(t('nav.moderationHub'))}</span>
          ${moderationPending > 0 ? `<span class="cu-unread-badge" data-moderation-unread-badge>${moderationPending > 99 ? '99+' : moderationPending}</span>` : ''}
        </button>
        <button type="button" class="cu-nav-item" data-rail-action="toggle-guide">
          ${iconSvg('help-circle', 14)}
          <span class="tree-label">${esc(t('nav.guide'))}</span>
        </button>
      `;
    }

    if (treeEl) {
      let lockedBranches = 0;
      const renderListRow = (space, folder, branch, isDirect) => {
        const bAccess = getBranchEffectiveAccess({ space, folder, branch }, state.activeRoleId);
        const bLocked = bAccess === 'none';
        if (bLocked) lockedBranches += 1;
        if (bLocked && !state.showLockedItems) return '';

        const isActive = !state.specialView && branch.id === state.activeBranchId;
        const cnt = getBranchItemCount(branch, space);
        return `
          <div class="cu-branch-row ${isDirect ? 'tree-direct-list' : ''} ${isActive ? 'active' : ''} ${bLocked ? 'is-locked' : ''}"
               data-branch-id="${esc(branch.id)}"
               data-ctx="list"
               data-ctx-space-id="${esc(space.id)}"
               data-ctx-folder-id="${esc(folder ? folder.id : '')}"
               data-ctx-id="${esc(branch.id)}"
               title="${esc(branch.name)} (${ACCESS_LABELS[bAccess]}) · ПКМ — меню">
            <span style="color:${bLocked ? 'var(--cu-red)' : isActive ? 'var(--cu-purple)' : 'var(--text-muted)'};display:inline-flex;flex-shrink:0">
              ${bLocked ? iconSvg('lock', 13) : iconSvg(branch.icon === 'kanban' ? 'square-check' : (branch.icon || 'list'), 13)}
            </span>
            <span class="tree-label">${esc(branch.name)}</span>
            ${cnt !== null && !bLocked ? `<span class="cu-nav-count">${cnt}</span>` : ''}
            <button type="button" class="perm-trigger-btn"
                    data-open-perms="branch"
                    data-space-id="${esc(space.id)}"
                    data-folder-id="${esc(folder ? folder.id : '')}"
                    data-branch-id="${esc(branch.id)}"
                    title="Права листа">
              ${iconSvg('shield', 12)}
            </button>
          </div>
        `;
      };

      treeEl.innerHTML = (srv.spaces || [])
        .map((space) => {
          const spAccess = getEffectiveAccess(space, state.activeRoleId);
          const spLocked = spAccess === 'none';
          const isExpanded = state.expandedSpaceId === space.id;

          // 1. Direct folderless Lists under Space (Space -> List)
          let directListsHtml = '';
          for (const directList of space.lists || []) {
            directListsHtml += renderListRow(space, null, directList, true);
          }

          // 2. Folders -> Lists under Space (Space -> Folder -> List)
          let foldersHtml = '';
          for (const folder of space.folders || []) {
            const flCollapsed = state.collapsedFolders.has(folder.id);
            let branchesHtml = '';
            for (const branch of getFolderLists(folder)) {
              branchesHtml += renderListRow(space, folder, branch, false);
            }

            if (!branchesHtml && !state.showLockedItems) continue;

            foldersHtml += `
              <div class="cu-folder-group">
                <div class="cu-folder-row"
                     data-toggle-folder="${esc(folder.id)}"
                     data-ctx="folder"
                     data-ctx-space-id="${esc(space.id)}"
                     data-ctx-id="${esc(folder.id)}"
                     title="Папка: ${esc(folder.name)} · ПКМ — меню">
                  <span class="tree-chevron ${flCollapsed ? 'collapsed' : ''}">${iconSvg('chevron', 11)}</span>
                  <span style="color:var(--text-muted);display:inline-flex">${iconSvg('folder', 13)}</span>
                  <span class="tree-label">${esc(folder.name)}</span>
                  <div class="space-row-actions">
                    <button type="button" class="space-action-btn" data-new-branch-folder="${esc(folder.id)}" data-space-id="${esc(space.id)}" title="Новый лист в папке">
                      ${iconSvg('plus', 11)}
                    </button>
                    <button type="button" class="space-action-btn" data-open-perms="folder" data-space-id="${esc(space.id)}" data-folder-id="${esc(folder.id)}" title="Права папки">
                      ${iconSvg('shield', 11)}
                    </button>
                  </div>
                </div>
                ${flCollapsed ? '' : `<div class="cu-folder-children">${branchesHtml}</div>`}
              </div>
            `;
          }

          if (spLocked && !state.showLockedItems && !foldersHtml && !directListsHtml) return '';

          return `
            <div class="cu-space-block">
              <div class="cu-space-row ${spLocked ? 'is-locked' : ''}"
                   data-toggle-space="${esc(space.id)}"
                   data-ctx="space"
                   data-ctx-id="${esc(space.id)}"
                   title="${esc(space.name)} · ПКМ — меню">
                <span class="tree-chevron ${isExpanded ? '' : 'collapsed'}">${iconSvg('chevron', 11)}</span>
                ${renderSpaceAvatarHtml(space, 20)}
                <span class="tree-label">${esc(space.name)}</span>
                ${spLocked ? `<span style="color:var(--cu-red);display:inline-flex">${iconSvg('lock', 12)}</span>` : ''}
                <div class="space-row-actions">
                  <button type="button" class="space-action-btn" data-new-direct-list="${esc(space.id)}" title="Новый лист в пространстве">
                    ${iconSvg('plus', 11)}
                  </button>
                  <button type="button" class="space-action-btn" data-edit-space="${esc(space.id)}" title="Редактировать иконку и пространство">
                    ${iconSvg('edit', 11)}
                  </button>
                  <button type="button" class="space-action-btn" data-open-perms="space" data-space-id="${esc(space.id)}" title="Права пространства">
                    ${iconSvg('shield', 11)}
                  </button>
                </div>
              </div>
              ${isExpanded ? `<div class="cu-space-children">${directListsHtml}${foldersHtml}</div>` : ''}
            </div>
          `;
        })
        .join('');

      if (noticeEl) {
        if (lockedBranches > 0) {
          noticeEl.classList.remove('hidden');
          noticeEl.innerHTML = `${iconSvg('lock', 12)}<span>Закрыто для «${esc(getRole(state.activeRoleId).name)}»: ${lockedBranches}</span>`;
        } else {
          noticeEl.classList.add('hidden');
        }
      }
    }

    if (footerEl) {
      const role = getRole(state.activeRoleId);
      const displayUser = getCurrentSimUser();
      const isPrimaryProfile = displayUser.id === 'u-alexey';
      const activeStatusKey = isPrimaryProfile
        ? state.userProfile.status || 'online'
        : displayUser.status || state.userProfile.status || 'online';
      const statusMeta = USER_STATUS_META[activeStatusKey] || USER_STATUS_META.online;
      const avatarBg = isPrimaryProfile ? state.userProfile.avatarColor : displayUser.avatarColor || role.color;
      const authAccountsCount =
        window.LaconioAuth && typeof window.LaconioAuth.getAccounts === 'function'
          ? window.LaconioAuth.getAccounts().length
          : 0;

      delete footerEl.dataset.userHover;
      footerEl.removeAttribute('data-user-hover');
      footerEl.removeAttribute('title');

      const profileBtnTitle =
        authAccountsCount > 1
          ? `Статус, аккаунты (${authAccountsCount}) и выход`
          : 'Статус, профиль и смена аккаунта';

      footerEl.innerHTML = `
        <button type="button" class="cu-footer-profile-btn" data-footer-popout-toggle="1" title="${esc(profileBtnTitle)}">
          <span class="cu-footer-avatar-wrap">
            ${renderAvatarCircleHtml(displayUser, { bgColor: avatarBg })}
            <span class="cu-user-status-dot ${statusMeta.cls}"></span>
          </span>
          <span class="cu-footer-profile-meta">
            <span class="cu-footer-profile-name">${esc(displayUser.name)}</span>
            <span class="cu-footer-profile-sub"><span class="mono">@${esc(displayUser.username || 'username1')}</span> · ${esc(statusMeta.label)}</span>
          </span>
          ${authAccountsCount > 1 ? `<span class="cu-tab-badge cu-footer-acc-count" style="font-size:10px;padding:0 5px;flex-shrink:0" title="Аккаунтов на устройстве: ${authAccountsCount}">${authAccountsCount}</span>` : ''}
        </button>
        <button type="button" class="cu-footer-settings-btn" data-open-user-settings="1" title="Настройки пользователя" aria-label="Настройки пользователя">
          ${iconSvg('cog', 15)}
        </button>
      `;
    }
  }

  // =========================================================================
  // Main Canvas Dispatcher (Special Views + Hub Laconio Views Header)
  // =========================================================================

  function renderMainCanvas() {
    recordNavHistorySnapshot();
    renderDesktopMenubar();
    const srv = getActiveServer();
    const headerEl = document.getElementById('cu-views-header');
    const contentEl = document.getElementById('canvas-content');
    if (!headerEl || !contentEl) return;

    contentEl.classList.toggle('is-obsidian-mode', state.specialView === 'obsidian-graph');
    const isTelegramDmMode =
      state.specialView === 'dms-hub' ||
      (state.specialView === 'chat-hub' && state.chatHubMode === 'dms');
    const isChatHubActive =
      isChatHubSpecialView(state.specialView) ||
      (!state.specialView && findBranchLocation(state.activeBranchId).branch.type === 'chat');
    contentEl.classList.toggle('is-chat-hub-mode', isChatHubActive);
    contentEl.classList.toggle('is-telegram-mode', isTelegramDmMode);
    const isClickUpTasksActive =
      Boolean(window.LaconioClickUpTasks && typeof window.LaconioClickUpTasks.render === 'function') &&
      (state.specialView === 'tasks-hub' || (!state.specialView && findBranchLocation(state.activeBranchId).branch.type === 'dev-board'));
    const isModuleHubActive =
      state.specialView === 'tickets-hub' ||
      state.specialView === 'finance-hub' ||
      state.specialView === 'moderation-hub' ||
      state.specialView === 'github-hub' ||
      state.specialView === 'boards-hub' ||
      state.specialView === 'studio-hub' ||
      state.specialView === 'inbox-hub';
    contentEl.classList.toggle('is-module-hub-mode', isModuleHubActive || isClickUpTasksActive);
    contentEl.classList.toggle('is-clickup-tasks-mode', isClickUpTasksActive);
    contentEl.classList.toggle('is-boards-hub-mode', state.specialView === 'boards-hub');
    contentEl.classList.toggle('is-studio-hub-mode', state.specialView === 'studio-hub');
    const isServerAnalyticsPlayers =
      state.specialView === 'server-analytics' &&
      state.serverAnalyticsSubView === 'players' &&
      Boolean(window.LaconioPlayerAnalytics && typeof window.LaconioPlayerAnalytics.render === 'function');
    contentEl.classList.toggle('is-server-analytics-mode', state.specialView === 'server-analytics' && !isServerAnalyticsPlayers);
    const isKbWikiActive =
      !state.specialView &&
      Boolean(window.LaconioKnowledgeBase && typeof window.LaconioKnowledgeBase.render === 'function') &&
      findBranchLocation(state.activeBranchId).branch.type === 'kb';
    contentEl.classList.toggle('is-kb-wiki-mode', isKbWikiActive);

    if (!isKbWikiActive && window.LaconioKnowledgeBase && typeof window.LaconioKnowledgeBase.destroy === 'function') {
      try { window.LaconioKnowledgeBase.destroy(); } catch (_) {}
    }

    if (state.specialView !== 'inbox-hub' && window.LaconioInbox && typeof window.LaconioInbox.destroyFullView === 'function') {
      try { window.LaconioInbox.destroyFullView(); } catch (_) {}
    }

    if (!isClickUpTasksActive && window.LaconioClickUpTasks && typeof window.LaconioClickUpTasks.destroy === 'function') {
      const cuSt = window.LaconioClickUpTasks.getState ? window.LaconioClickUpTasks.getState() : null;
      if (cuSt && cuSt.mounted) {
        try { window.LaconioClickUpTasks.destroy(); } catch (_) {}
      }
    }

    if (!isTelegramDmMode && !isClickUpTasksActive) {
      headerEl.classList.remove('hidden');
      unmountTelegramUiSafe();
    } else if (!isTelegramDmMode) {
      unmountTelegramUiSafe();
    }

    // Special View: Full-Canvas ClickUp + Discord Inbox ('inbox-hub')
    if (state.specialView === 'inbox-hub' && window.LaconioInbox && typeof window.LaconioInbox.renderFullView === 'function') {
      headerEl.classList.add('hidden');
      headerEl.innerHTML = '';
      window.LaconioInbox.renderFullView(contentEl);
      return;
    }

    // Special View: ClickUp 1:1 Tasks Workspace ('tasks-hub' or any dev-board list)
    if (isClickUpTasksActive) {
      headerEl.classList.add('hidden');
      headerEl.innerHTML = '';
      let targetScope = state.tasksScope;
      if (state.specialView !== 'tasks-hub') {
        const loc = findBranchLocation(state.activeBranchId);
        if (loc && loc.branch && loc.branch.type === 'dev-board') {
          targetScope = {
            kind: 'list',
            spaceId: loc.space.id,
            folderId: loc.folder ? loc.folder.id : null,
            listId: loc.branch.id
          };
          state.tasksScope = targetScope;
        }
      }
      window.LaconioClickUpTasks.render(contentEl, buildClickUpTasksContext(), targetScope || undefined);
      return;
    }

    if (state.specialView !== 'obsidian-graph' && isGraphStudioMounted()) {
      window.LaconioGraphStudio.destroy();
    }

    if (
      !(state.specialView === 'server-analytics' && state.serverAnalyticsSubView === 'players') &&
      window.LaconioPlayerAnalytics &&
      typeof window.LaconioPlayerAnalytics.destroy === 'function'
    ) {
      window.LaconioPlayerAnalytics.destroy();
    }

    if (
      !(state.specialView === 'server-analytics' && state.serverAnalyticsSubView !== 'players') &&
      window.LaconioServerOps &&
      typeof window.LaconioServerOps.destroy === 'function'
    ) {
      window.LaconioServerOps.destroy();
    }

    if (state._mountedCanvasModule && state._mountedCanvasModule !== state.specialView) {
      if (state._mountedWindowModule !== state._mountedCanvasModule) {
        unmountExternalModuleSafe(state._mountedCanvasModule);
      }
      state._mountedCanvasModule = null;
    }

    // Special View -1: Home Navigation Hub (Главная)
    if (state.specialView === 'home') {
      headerEl.innerHTML = `
        <div class="cu-breadcrumb-bar">
          <div class="cu-breadcrumbs">
            <span class="cu-space-avatar" style="background:${esc(srv.color)};width:18px;height:18px;flex-shrink:0">${iconSvg('home', 11)}</span>
            <span style="white-space:nowrap">${esc(srv.shortName)}</span>
            <span class="cu-crumb-sep">/</span>
            <strong style="white-space:nowrap">${esc(t('nav.home'))}</strong>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
            <button type="button" class="btn btn-xs lcg-top-guide-btn" id="home-guide-btn" data-guide-action="start-tour" title="${esc(t('rail.guide'))}">${iconSvg('help-circle', 13)} <span>${esc(t('nav.guide'))}</span></button>
            <button type="button" class="btn btn-xs btn-primary" id="new-task-top-btn">${iconSvg('plus', 12)} <span>${esc(t('view.addTask'))}</span></button>
          </div>
        </div>
      `;
      renderHomeHubView(contentEl);
      return;
    }

    // Special View 0: Separate Telegram Desktop DMs ('dms-hub') & Discord-style Servers ('discord-hub')
    if (isChatHubSpecialView(state.specialView)) {
      const cs = getActiveChatSpace(srv);
      const ch = getActiveChannel(srv);
      const topCsOpen = state.openPopover === 'chat-space-top';
      const isDmMode =
        state.specialView === 'dms-hub' ||
        (state.specialView === 'chat-hub' && state.chatHubMode === 'dms');
      state.chatHubMode = isDmMode ? 'dms' : 'servers';

      if (isDmMode && window.LaconioTelegramUI && typeof window.LaconioTelegramUI.mount === 'function') {
        headerEl.classList.add('hidden');
        headerEl.innerHTML = '';
        ensureTelegramCoreInit();
        const curSim = getCurrentSimUser();
        const tgUserSig = `${curSim.id}|${curSim.name}|${curSim.username}|${curSim.avatarType || ''}|${curSim.avatarColor || ''}|${curSim.avatarImageUrl ? 'img' : ''}`;
        const alreadyMountedHere = isTelegramUiMounted() && Boolean(contentEl.querySelector('.tgm-shell'));
        const pendingPeer = state._pendingTgPeerUserId || null;
        state._pendingTgPeerUserId = null;
        if (!alreadyMountedHere) {
          state._lastTgProfileSig = tgUserSig;
          window.LaconioTelegramUI.mount(
            contentEl,
            buildTelegramBridge(),
            pendingPeer ? { initialPeerUserId: pendingPeer } : undefined
          );
        } else {
          if (typeof window.LaconioTelegramUI.setTheme === 'function') {
            window.LaconioTelegramUI.setTheme(getEffectiveTheme(state.theme));
          }
          if (pendingPeer && typeof window.LaconioTelegramUI.selectPeerUser === 'function') {
            window.LaconioTelegramUI.selectPeerUser(pendingPeer);
          }
          if (state._lastTgProfileSig !== tgUserSig) {
            state._lastTgProfileSig = tgUserSig;
            if (typeof window.LaconioTelegramUI.refresh === 'function') {
              window.LaconioTelegramUI.refresh();
            }
          }
        }
        return;
      }

      headerEl.classList.remove('hidden');
      if (isDmMode && !state.activeDmUserId) {
        const prefDm = resolvePreferredDmPeerId();
        if (prefDm) {
          state.activeDmUserId = prefDm;
          state.lastActiveDmId = prefDm;
        }
      }
      const dmPeer = isDmMode && state.activeDmUserId ? getUser(state.activeDmUserId) : null;
      headerEl.innerHTML = `
        <div class="cu-breadcrumb-bar cu-chat-crumb-bar">
          <div class="cu-breadcrumbs">
            <span class="cu-space-avatar" style="background:${esc(isDmMode ? (dmPeer && dmPeer.avatarColor) || '#2aabee' : (cs && cs.color) || srv.color)};width:18px;height:18px;flex-shrink:0">${iconSvg(isDmMode ? 'send' : 'server', 10)}</span>
            ${
              isDmMode
                ? `
                  <span class="cu-chat-srv-short">${esc(t('chat.dmTitle'))}</span>
                  ${
                    dmPeer
                      ? `<span class="cu-crumb-sep">/</span>
                         <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(dmPeer.name)}</strong>
                         <span class="mono cu-chat-crumb-ch" style="font-size:11.5px;color:var(--text-muted)">@${esc(dmPeer.username || 'user')}</span>`
                      : ''
                  }
                `
                : `
                  <span class="cu-chat-srv-short">${esc(t('rail.discord'))}</span>
                  <span class="cu-crumb-sep cu-chat-srv-short">/</span>
                  <div class="popover-anchor">
                    <button type="button" class="cu-crumb-btn is-current ${topCsOpen ? 'open' : ''}" data-toggle-crumb="chat-space-top" data-ctx="chat-space" data-ctx-id="${esc(cs ? cs.id : '')}" title="Переключить сервер">
                      ${renderChatSpaceAvatarHtml(cs, 16)}
                      <span class="crumb-text">${esc(cs ? cs.name : t('nav.discordHub'))}</span>
                      ${iconSvg('chevron', 11)}
                    </button>
                    ${topCsOpen ? renderChatSpaceDropdownMenuHtml(srv, cs, state.activeRoleId) : ''}
                  </div>
                  ${ch ? `<span class="cu-crumb-sep cu-chat-crumb-ch">·</span><span class="cu-chat-crumb-ch" style="font-size:12px;color:var(--text-muted);display:inline-flex;align-items:center;gap:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${ch.kind === 'voice' ? colorIconSvg('volume', 11, 'emerald') : '#'}${esc(ch.name)}</span>` : ''}
                `
            }
          </div>
          <div class="cu-chat-top-actions">
            ${
              isDmMode
                ? ''
                : `
                  ${cs ? `<button type="button" class="btn btn-ghost btn-xs" data-open-chat-space-audit="${esc(cs.id)}" title="Журнал действий сервера">${colorIconSvg('clipboard', 12, 'slate')} <span>Журнал</span></button>` : ''}
                  ${cs ? `<button type="button" class="btn btn-ghost btn-xs" data-open-chat-space-settings="${esc(cs.id)}" title="Настройка сервера">${iconSvg('cog', 12)} <span class="cu-hide-narrow">Настройки</span></button>` : ''}
                  <button type="button" class="btn btn-xs btn-primary" id="create-channel-btn-top">${iconSvg('plus', 12)} <span>Канал</span></button>
                `
            }
          </div>
        </div>
      `;
      renderChatHubView(contentEl);
      return;
    }

    // Special View 1: Server Analytics & Dev Diagnostics (+ Player Activity Sub-Page)
    if (state.specialView === 'server-analytics') {
      const isPlayersSubView =
        state.serverAnalyticsSubView === 'players' &&
        window.LaconioPlayerAnalytics &&
        typeof window.LaconioPlayerAnalytics.render === 'function';
      if (isPlayersSubView) {
        headerEl.innerHTML = `
          <div class="cu-breadcrumb-bar">
            <div class="cu-breadcrumbs" style="overflow:hidden">
              <span class="cu-space-avatar" style="background:${esc(srv.color)};width:18px;height:18px;flex-shrink:0">${iconSvg('users', 11)}</span>
              <span style="white-space:nowrap;flex-shrink:0">${esc(srv.name)}</span>
              <span class="cu-crumb-sep">/</span>
              <button type="button" class="srv-crumb-link" data-srv-subview="overview">Состояние сервера и диагностика</button>
              <span class="cu-crumb-sep">/</span>
              <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Статистика игроков и активности</strong>
            </div>
            <button type="button" class="btn btn-xs" data-srv-subview="overview" style="flex-shrink:0">← К обзору сервера</button>
          </div>
        `;
        window.LaconioPlayerAnalytics.render(contentEl, buildPlayerAnalyticsContext());
        return;
      }
      headerEl.innerHTML = `
        <div class="cu-breadcrumb-bar">
          <div class="cu-breadcrumbs">
            <span class="cu-space-avatar" style="background:${esc(srv.color)};width:18px;height:18px">${iconSvg('activity', 11)}</span>
            <span style="white-space:nowrap">${esc(srv.name)}</span>
            <span class="cu-crumb-sep">/</span>
            <strong style="white-space:nowrap">Состояние сервера и диагностика</strong>
          </div>
          <span class="mono" style="font-size:11.5px;color:var(--text-muted);flex-shrink:0">${esc(srv.serverStatus.host)} · ${esc(srv.serverStatus.repo)}</span>
        </div>
      `;
      renderServerAnalyticsView(contentEl);
      return;
    }

    // Special View 2: Obsidian Graph & Tree Canvas
    if (state.specialView === 'obsidian-graph') {
      headerEl.innerHTML = `
        <div class="cu-breadcrumb-bar">
          <div class="cu-breadcrumbs" style="overflow:hidden">
            <span class="cu-space-avatar" style="background:#7b68ee;width:18px;height:18px">${iconSvg('network', 11)}</span>
            <span style="white-space:nowrap;flex-shrink:0">${esc(srv.shortName)}</span>
            <span class="cu-crumb-sep">/</span>
            <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(t('nav.obsidianGraph'))}</strong>
            <span class="obs-header-sub">Задачи · Подзадачи · Вики · ИИ</span>
          </div>
          <button type="button" class="btn btn-xs" id="exit-obsidian-btn" style="flex-shrink:0">← ${esc(t('nav.backToBoards'))}</button>
        </div>
      `;
      renderObsidianGraphView(contentEl);
      return;
    }

    // Special View 2.5: Unified Spatial Workspace — Связи и Доски (boards-hub)
    if (state.specialView === 'boards-hub') {
      const meta = getTestModuleMeta('boards-hub');
      const lang = typeof getActiveLang === 'function' ? getActiveLang() : 'ru';
      const L = (ru, uk, en) => (lang === 'en' ? en : lang === 'uk' ? uk : ru);
      headerEl.innerHTML = `
        <div class="cu-breadcrumb-bar">
          <div class="cu-breadcrumbs" style="overflow:hidden">
            <span class="cu-space-avatar" style="background:${esc(meta.color)};width:18px;height:18px;flex-shrink:0">${iconSvg(meta.icon, 11)}</span>
            <span style="white-space:nowrap;flex-shrink:0">${esc(srv.shortName)}</span>
            <span class="cu-crumb-sep">/</span>
            <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(meta.title)}</strong>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
            <button type="button" class="btn btn-xs btn-ghost" id="boards-hub-call-stage-btn" title="${esc(L('Открыть сцену звонка и общую доску', 'Відкрити сцену дзвінка та спільну дошку', 'Open Call Stage & Collaborative Board'))}">
              ${iconSvg('video', 12)} <span>${esc(t('callStage.openStage'))}</span>
            </button>
          </div>
        </div>
      `;
      state._mountedCanvasModule = 'boards-hub';
      mountExternalModule('boards-hub', contentEl);
      return;
    }

    // Special View 2.6: Laconio Studio & Labs (studio-hub)
    if (state.specialView === 'studio-hub') {
      const meta = getTestModuleMeta('studio-hub');
      const lang = typeof getActiveLang === 'function' ? getActiveLang() : 'ru';
      const L = (ru, uk, en) => (lang === 'en' ? en : lang === 'uk' ? uk : ru);
      headerEl.innerHTML = `
        <div class="cu-breadcrumb-bar">
          <div class="cu-breadcrumbs" style="overflow:hidden">
            <span class="cu-space-avatar" style="background:${esc(meta.color)};width:18px;height:18px;flex-shrink:0">${iconSvg(meta.icon, 11)}</span>
            <span style="white-space:nowrap;flex-shrink:0">${esc(srv.shortName)}</span>
            <span class="cu-crumb-sep">/</span>
            <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(meta.title)}</strong>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
            <button type="button" class="btn btn-xs btn-ghost" id="studio-hub-labs-btn" title="${esc(L('Открыть вкладку Labs — R&D лаборатория фич, серверов, плагинов и ботов', 'Відкрити вкладку Labs — R&D лабораторія фіч, серверів, плагінів та ботів', 'Open Labs — R&D feature, server, plugin & bot lab'))}">
              ${iconSvg('flask', 12)} <span>${esc(t('studio.labs'))}</span>
            </button>
            <button type="button" class="btn btn-xs btn-ghost" id="studio-hub-export-btn" title="${esc(L('Настройки экспорта Студии', 'Налаштування експорту Студії', 'Studio Export Settings'))}">
              ${iconSvg('cog', 12)} <span>${esc(L('Экспорт', 'Експорт', 'Export'))}</span>
            </button>
          </div>
        </div>
      `;
      state._mountedCanvasModule = 'studio-hub';
      mountExternalModule('studio-hub', contentEl);
      return;
    }

    // Special View 3 & 4: External Module Panels (GitHub Hub / Tickets / Financial Report / Moderation Center)
    if (
      state.specialView === 'tickets-hub' ||
      state.specialView === 'finance-hub' ||
      state.specialView === 'moderation-hub' ||
      state.specialView === 'github-hub'
    ) {
      const modId = state.specialView;
      const meta = getTestModuleMeta(modId);
      const isTestPanel = modId !== 'github-hub';
      const lang = typeof getActiveLang === 'function' ? getActiveLang() : 'ru';
      const L = (ru, uk, en) => (lang === 'en' ? en : lang === 'uk' ? uk : ru);
      const openInWindow = Boolean(state.moduleWindow && !state.moduleWindow.minimized && state.moduleWindow.id === modId);
      const avatarInk = String(meta.color || '').startsWith('var(') ? 'color:var(--accent-primary-ink);' : '';
      headerEl.innerHTML = `
        <div class="cu-breadcrumb-bar">
          <div class="cu-breadcrumbs" style="overflow:hidden">
            <span class="cu-space-avatar" style="background:${esc(meta.color)};${avatarInk}width:18px;height:18px;flex-shrink:0">${iconSvg(meta.icon, 11)}</span>
            <span style="white-space:nowrap;flex-shrink:0">${esc(srv.shortName)}</span>
            <span class="cu-crumb-sep">/</span>
            <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(meta.title)}</strong>
            ${isTestPanel ? '<span class="cu-test-tag">TEST</span>' : ''}
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
            <button type="button" class="btn btn-xs btn-ghost" data-open-module-window="${esc(modId)}" title="${esc(L('Открыть в отдельном окне', 'Відкрити в окремому вікні', 'Open in standalone floating window'))}">
              ${iconSvg('external-link', 12)} <span>${esc(L('В окне', 'У вікні', 'Pop out'))}</span>
            </button>
          </div>
        </div>
      `;
      if (openInWindow) {
        if (state._mountedCanvasModule === modId) state._mountedCanvasModule = null;
        contentEl.innerHTML = `
          <div class="cu-module-fallback">
            <div class="cu-module-fallback-icon">${iconSvg(meta.icon, 22)}</div>
            <h3>${esc(meta.title)}</h3>
            <p>${esc(L('Панель сейчас открыта в отдельном плавающем окне.', 'Панель зараз відкрита в окремому плаваючому вікні.', 'This panel is currently open in a floating window.'))}</p>
            <button type="button" class="btn btn-sm btn-primary" data-mw-action="expand">${esc(L('Вернуть в рабочую область', 'Повернути в робочу область', 'Dock back to canvas'))}</button>
          </div>
        `;
      } else {
        state._mountedCanvasModule = modId;
        mountExternalModule(modId, contentEl);
      }
      return;
    }

    // Standard Hub Laconio Space/Folder/Branch Views
    const loc = findBranchLocation(state.activeBranchId);
    const access = getBranchEffectiveAccess(loc, state.activeRoleId);
    const editable = canEdit(access);
    let viewTabsHtml = '';
    let inlineToolbarHtml = '';

    if (access !== 'none') {
      if (loc.branch.type === 'dev-board') {
        viewTabsHtml = `
          <button type="button" class="cu-view-tab ${state.devViewMode === 'board' ? 'active' : ''}" data-dev-view="board">${iconSvg('kanban', 13)} <span>${esc(t('view.board'))}</span></button>
          <button type="button" class="cu-view-tab ${state.devViewMode === 'list' ? 'active' : ''}" data-dev-view="list">${iconSvg('list', 13)} <span>${esc(t('view.list'))}</span></button>
        `;
        inlineToolbarHtml = `
          <div class="cu-filter-group">
            <button type="button" class="cu-filter-btn ${state.devFilter === 'all' ? 'active' : ''}" data-dev-filter="all">${esc(t('filter.all'))}</button>
            <button type="button" class="cu-filter-btn ${state.devFilter === 'mcp' ? 'active' : ''}" data-dev-filter="mcp">${esc(t('filter.mcp'))}</button>
            <button type="button" class="cu-filter-btn ${state.devFilter === 'ai_review' ? 'active' : ''}" data-dev-filter="ai_review">${esc(t('filter.aiReview'))}</button>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="new-task-btn" ${editable ? '' : 'disabled title="Нет прав редактирования"'}>
            ${iconSvg('plus', 13)} <span>${esc(t('view.addTaskFull'))}</span>
          </button>
        `;
      } else if (loc.branch.type === 'ai-board') {
        viewTabsHtml = `<button type="button" class="cu-view-tab active"><span class="cu-sparkle-grad">✦</span> <span>AI-доски по темам</span></button>`;
        inlineToolbarHtml = `
          <div class="cu-filter-group">
            <button type="button" class="cu-filter-btn ${state.aiModelFilter === 'all' ? 'active' : ''}" data-ai-model-filter="all">Все модели</button>
            <button type="button" class="cu-filter-btn ${state.aiModelFilter === 'Gemini' ? 'active' : ''}" data-ai-model-filter="Gemini">Gemini</button>
            <button type="button" class="cu-filter-btn ${state.aiModelFilter === 'Claude' ? 'active' : ''}" data-ai-model-filter="Claude">Claude</button>
            <button type="button" class="cu-filter-btn ${state.aiModelFilter === 'GPT' ? 'active' : ''}" data-ai-model-filter="GPT">GPT</button>
          </div>
        `;
      } else if (loc.branch.type === 'kb') {
        viewTabsHtml =
          window.LaconioKnowledgeBase && typeof window.LaconioKnowledgeBase.render === 'function'
            ? ''
            : `<button type="button" class="cu-view-tab active">${iconSvg('book', 13)} <span>База знаний · Живая вики</span></button>`;
      } else if (loc.branch.type === 'chat') {
        viewTabsHtml = `<button type="button" class="cu-view-tab active">${iconSvg('message', 13)} <span>Канал и события</span></button>`;
      }
    }

    const spMenuOpen = state.openPopover === 'crumb-space';
    const flMenuOpen = state.openPopover === 'crumb-folder';
    const brMenuOpen = state.openPopover === 'crumb-branch';

    const spaceMenuHtml = spMenuOpen
      ? `
        <div class="cu-popover cu-crumb-menu">
          <div class="cu-role-menu-title">${esc(loc.space.name)}</div>
          ${(loc.space.lists || []).length ? `<div style="font-size:10.5px;font-weight:600;color:var(--text-muted);padding:4px 8px 2px">Прямые листы</div>` : ''}
          ${(loc.space.lists || [])
            .map((dl) => `<button type="button" class="cu-crumb-menu-item ${dl.id === loc.branch.id ? 'active' : ''}" data-branch-id="${esc(dl.id)}">${iconSvg(dl.icon === 'kanban' ? 'square-check' : (dl.icon || 'list'), 12)} <span class="tree-label">${esc(dl.name)}</span></button>`)
            .join('')}
          ${(loc.space.folders || [])
            .map(
              (fl) => `
              <div style="font-size:10.5px;font-weight:600;color:var(--text-muted);padding:4px 8px 2px">${esc(fl.name)}</div>
              ${getFolderLists(fl)
                .map(
                  (br) => `<button type="button" class="cu-crumb-menu-item ${br.id === loc.branch.id ? 'active' : ''}" data-branch-id="${esc(br.id)}">${iconSvg(br.icon === 'kanban' ? 'square-check' : (br.icon || 'list'), 12)} <span class="tree-label">${esc(br.name)}</span></button>`
                )
                .join('')}
            `
            )
            .join('')}
          <div class="cu-crumb-menu-divider"></div>
          <button type="button" class="cu-crumb-menu-item" style="color:var(--cu-purple-text);font-weight:600" data-new-direct-list="${esc(loc.space.id)}">${iconSvg('plus', 12)} <span>Новый лист</span></button>
          <button type="button" class="cu-crumb-menu-item" data-new-folder-space="${esc(loc.space.id)}">${iconSvg('folder', 12)} <span>Новая папка</span></button>
          <button type="button" class="cu-crumb-menu-item" data-edit-space="${esc(loc.space.id)}">${iconSvg('edit', 12)} <span>Редактировать пространство</span></button>
          <button type="button" class="cu-crumb-menu-item" data-open-perms="space" data-space-id="${esc(loc.space.id)}">${iconSvg('shield', 12)} <span>Права пространства</span></button>
        </div>
      `
      : '';

    const folderMenuHtml = flMenuOpen && loc.folder
      ? `
        <div class="cu-popover cu-crumb-menu">
          <div class="cu-role-menu-title">Папка: ${esc(loc.folder.name)}</div>
          ${getFolderLists(loc.folder)
            .map((br) => `<button type="button" class="cu-crumb-menu-item ${br.id === loc.branch.id ? 'active' : ''}" data-branch-id="${esc(br.id)}">${iconSvg(br.icon === 'kanban' ? 'square-check' : (br.icon || 'list'), 12)} <span class="tree-label">${esc(br.name)}</span></button>`)
            .join('')}
          <div class="cu-crumb-menu-divider"></div>
          <button type="button" class="cu-crumb-menu-item" style="color:var(--cu-purple-text);font-weight:600" data-new-branch-folder="${esc(loc.folder.id)}" data-space-id="${esc(loc.space.id)}">${iconSvg('plus', 12)} <span>Новый лист</span></button>
        </div>
      `
      : '';

    const siblingLists = loc.folder ? getFolderLists(loc.folder) : loc.space.lists || [];
    const branchMenuHtml = brMenuOpen
      ? `
        <div class="cu-popover cu-crumb-menu">
          <div class="cu-role-menu-title">${loc.folder ? `Листы в «${esc(loc.folder.name)}»` : `Прямые листы «${esc(loc.space.name)}»`}</div>
          ${siblingLists
            .map((br) => `<button type="button" class="cu-crumb-menu-item ${br.id === loc.branch.id ? 'active' : ''}" data-branch-id="${esc(br.id)}">${iconSvg(br.icon === 'kanban' ? 'square-check' : (br.icon || 'list'), 12)} <span class="tree-label">${esc(br.name)}</span>${br.id === loc.branch.id ? `<span style="margin-left:auto">${iconSvg('check', 12)}</span>` : ''}</button>`)
            .join('')}
        </div>
      `
      : '';

    headerEl.innerHTML = `
      <div class="cu-breadcrumb-bar">
        <div class="cu-breadcrumbs">
          <div class="popover-anchor">
            <button type="button" class="cu-crumb-btn ${spMenuOpen ? 'open' : ''}" data-toggle-crumb="crumb-space" title="${esc(loc.space.name)}">
              ${renderSpaceAvatarHtml(loc.space, 18)}
              <span class="crumb-text">${esc(loc.space.name)}</span>
            </button>
            ${spaceMenuHtml}
          </div>
          ${
            loc.folder
              ? `<span class="cu-crumb-sep">/</span>
                 <div class="popover-anchor">
                   <button type="button" class="cu-crumb-btn ${flMenuOpen ? 'open' : ''}" data-toggle-crumb="crumb-folder" title="${esc(loc.folder.name)}">
                     <span class="crumb-text">${esc(loc.folder.name)}</span>
                   </button>
                   ${folderMenuHtml}
                 </div>`
              : ''
          }
          <span class="cu-crumb-sep">/</span>
          <div class="popover-anchor">
            <button type="button" class="cu-crumb-btn is-current ${brMenuOpen ? 'open' : ''}" data-toggle-crumb="crumb-branch" title="${esc(loc.branch.name)}">
              <span class="crumb-text">${esc(loc.branch.name)}</span>
              ${iconSvg('chevron', 11)}
            </button>
            ${branchMenuHtml}
          </div>
          ${access !== 'edit' ? `<span class="access-pill access-${access}" style="flex-shrink:0;margin-left:4px">${ACCESS_LABELS[access]}</span>` : ''}
        </div>
        <button type="button" class="btn btn-ghost btn-xs" id="branch-perms-btn" style="flex-shrink:0" title="${esc(t('common.permissions'))}">
          ${iconSvg('shield', 12)} <span>${esc(t('view.shareAndPerms'))}</span>
        </button>
      </div>
      ${
        viewTabsHtml || inlineToolbarHtml
          ? `<div class="cu-views-bar"><div class="cu-view-tabs">${viewTabsHtml}</div><div class="cu-toolbar-inline">${inlineToolbarHtml}</div></div>`
          : ''
      }
    `;

    if (loc.branch.type === 'chat') {
      renderChatHubView(contentEl);
      return;
    }

    if (access === 'none') {
      const role = getRole(state.activeRoleId);
      contentEl.innerHTML = `
        <div class="access-denied-card">
          <div class="access-denied-icon">${iconSvg('lock', 22)}</div>
          <h2>Нет доступа для роли «${esc(role.name)}»</h2>
          <p>Ветка <strong>«${esc(loc.branch.name)}»</strong> закрыта настройками прав доступа. Переключите роль в верхней панели или откройте «Поделиться и права».</p>
          <div class="access-denied-actions">
            <button type="button" class="btn btn-primary" data-open-perms="branch" data-space-id="${esc(loc.space.id)}" data-folder-id="${esc(loc.folder.id)}" data-branch-id="${esc(loc.branch.id)}">${iconSvg('shield', 13)} Настроить права</button>
            <button type="button" class="btn" data-sim-role="owner">Роль «Владелец»</button>
            <button type="button" class="btn btn-ghost" data-jump-accessible="1">Доступная ветка</button>
          </div>
        </div>
      `;
      return;
    }

    if (loc.branch.type === 'dev-board') renderDevTasksView(contentEl, loc, access);
    else if (loc.branch.type === 'ai-board') renderAiBoardView(contentEl);
    else if (loc.branch.type === 'kb') renderKbView(contentEl, loc, access);
    else if (loc.branch.type === 'chat') renderChatHubView(contentEl);
  }

  // =========================================================================
  // Dedicated View: Home Navigation Hub (Главная)
  // =========================================================================

  function renderHomeHubView(container) {
    const srv = getActiveServer();
    const curUser = getCurrentSimUser();
    const role = getRole(state.activeRoleId);
    const lang = typeof getActiveLang === 'function' ? getActiveLang() : 'ru';
    const isEn = lang === 'en';
    const isUk = lang === 'uk';
    const L = (ru, uk, en) => (isEn ? en : isUk ? uk : ru);

    const firstName = String((curUser && curUser.name) || 'Пользователь').trim().split(/\s+/)[0];
    const devLoc = findFirstBranchByType('dev-board');
    const aiLoc = findFirstBranchByType('ai-board');
    const kbLoc = findFirstBranchByType('kb');
    const devLocked = devLoc && getBranchEffectiveAccess(devLoc, state.activeRoleId) === 'none';
    const aiLocked = aiLoc && getBranchEffectiveAccess(aiLoc, state.activeRoleId) === 'none';
    const kbLocked = kbLoc && getBranchEffectiveAccess(kbLoc, state.activeRoleId) === 'none';

    const tpsVal = (srv.serverAnalytics && srv.serverAnalytics.tpsCurrent) || (srv.serverStatus && srv.serverStatus.tps) || 20.0;
    const tpsColor = tpsVal >= 19.5 ? 'var(--cu-green-text)' : 'var(--cu-amber-text)';
    const unreadDms = getUnreadDmCount();
    const unreadServers = getServerChatsUnreadCount(srv);
    const ticketsUnread = getTicketsUnreadCountSafe();
    const githubAlerts = getGitHubAlertCountSafe();
    const githubLocked = !hasRolePerm(state.activeRoleId, 'githubAccess');

    const cards = [
      {
        title: t('nav.boardsHub'),
        desc: L(
          'Единое пространство схем, иерархий, живых CRM-карточек людей и отчётов, гибких связей и студии рисования.',
          'Єдиний простір схем, ієрархій, живих CRM-карток людей і звітів, гнучких звʼязків та студії малювання.',
          'Unified spatial workspace for hierarchies, live CRM people & report cards, flexible links, and creative drawing studio.'
        ),
        icon: 'boards',
        tone: 'purple',
        accent: 'boards',
        attrs: 'data-open-special="boards-hub"'
      },
      {
        title: t('nav.studioHub'),
        desc: L(
          'Мастерская ресурсов, исходного кода, промптов/ИИ, интеграций программ, зеркала Базы знаний и раздела Labs.',
          'Майстерня ресурсів, вихідного коду, промптів/ШІ, інтеграцій програм, дзеркала Бази знань та розділу Labs.',
          'Developer workshop for server assets, source templates, AI prompts, external tools, live KB mirror, and Labs.'
        ),
        icon: 'studio',
        tone: 'purple',
        accent: 'studio',
        pill: '<span class="cu-home-card-pill">Labs</span>',
        attrs: 'data-open-special="studio-hub"'
      },
      {
        title: t('nav.githubHub'),
        desc: L(
          'Мультиаккаунтный GitHub Hub: репозитории Hub Laconio, серверов и плагинов, код, PR/Issues, CI/CD Actions, релизы и мост с Antigravity AI.',
          'Мультиакаунтний GitHub Hub: репозиторії Hub Laconio, серверів і плагінів, код, PR/Issues, CI/CD Actions, релізи та міст із Antigravity AI.',
          'Multi-account GitHub Hub: repositories for Hub Laconio, servers & plugins, in-app code editor, PR/Issues, CI/CD Actions, releases, and Antigravity AI bridge.'
        ),
        icon: 'github',
        tone: 'slate',
        accent: 'github',
        locked: Boolean(githubLocked),
        pill: !githubLocked
          ? `<span class="cu-home-card-pill is-unread ${githubAlerts > 0 ? '' : 'hidden'}" data-github-alert-badge="1">${githubAlerts}</span>`
          : '',
        attrs: 'data-open-special="github-hub"'
      },
      {
        title: t('nav.obsidianGraph'),
        desc: L(
          'Интерактивный граф зависимостей между задачами, подзадачами, механиками и статьями Базы знаний.',
          'Інтерактивний граф зв’язків між завданнями, підзавданнями, механіками та статтями Бази знань.',
          'Interactive dependency graph connecting tasks, subtasks, mechanics, and Knowledge Base articles.'
        ),
        icon: 'network',
        tone: 'indigo',
        accent: 'graph',
        attrs: 'data-open-special="obsidian-graph"'
      },
      {
        title: t('nav.dmsHub'),
        desc: L(
          'Личные сообщения 1-на-1 в стиле Telegram: поиск по @username, быстрые звонки и приглашения в каналы.',
          'Особисті повідомлення 1-на-1 у стилі Telegram: пошук за @username, швидкі дзвінки та запрошення.',
          'Telegram-style direct messages: @username search, quick calls, and direct channel invitations.'
        ),
        icon: 'send',
        tone: 'sky',
        accent: 'dms',
        pill: unreadDms > 0 ? `<span class="cu-home-card-pill is-unread">${unreadDms}</span>` : '',
        attrs: 'data-open-special="dms-hub"'
      },
      {
        title: t('nav.discordHub'),
        desc: L(
          'Серверы общения в стиле Discord: выбор серверов слева, свои настройки, текстовые и голосовые каналы, RBAC и журнал.',
          'Сервери спілкування у стилі Discord: вибір серверів зліва, власні налаштування, текстові й голосові канали, RBAC.',
          'Discord-style servers: far-left guild rail, per-server settings, text & voice channels, RBAC, and audit log.'
        ),
        icon: 'server',
        tone: 'indigo',
        accent: 'discord',
        pill: unreadServers > 0 ? `<span class="cu-home-card-pill is-unread">${unreadServers}</span>` : '',
        attrs: 'data-open-special="discord-hub"'
      },
      {
        title: t('nav.tasks'),
        desc: L(
          'Задачи команды и MCP-входящие, спринты, колонка проверки задач от ИИ и переключение Доска / Список.',
          'Завдання команди та MCP-вхідні, спринти, колонка перевірки задач від ШІ та Дошка / Список.',
          'Team & MCP tasks, sprints, AI review approval column, and Board / List views.'
        ),
        icon: 'square-check',
        tone: 'purple',
        accent: 'tasks',
        locked: Boolean(devLocked),
        attrs: devLoc ? `data-branch-id="${esc(devLoc.branch.id)}"` : ''
      },
      {
        title: t('nav.serverStatus'),
        desc: L(
          'Телеметрия TPS и MSPT, онлайн игроков, нагрузка по плагинам, синхронизация с БЗ и консоль.',
          'Телеметрія TPS і MSPT, онлайн гравців, навантаження плагінів, синхронізація з БЗ і консоль.',
          'Live TPS & MSPT telemetry, player online count, plugin profiler, KB sync, and server console.'
        ),
        icon: 'activity',
        tone: 'emerald',
        accent: 'server',
        pill: `<span class="cu-home-card-pill mono" style="color:${tpsColor}">${Number(tpsVal).toFixed(1)} TPS</span>`,
        attrs: 'data-open-special="server-analytics"'
      },
      {
        title: t('nav.aiCorner'),
        desc: L(
          'Изолированная доска автономных задач нейросетей (Gemini, Claude, GPT), разбитая по темам.',
          'Ізольована дошка автономних завдань нейромереж (Gemini, Claude, GPT) за темами.',
          'Isolated workspace board for autonomous AI agent tasks (Gemini, Claude, GPT) grouped by topic.'
        ),
        icon: 'sparkles',
        tone: 'purple',
        accent: 'ai',
        locked: Boolean(aiLocked),
        attrs: aiLoc ? `data-branch-id="${esc(aiLoc.branch.id)}"` : ''
      },
      {
        title: t('nav.knowledgeBase'),
        desc: L(
          'Механики сервера, заводы крафта, рецепты, история ивентов и живой контекст из репозитория.',
          'Механіки сервера, заводи крафту, рецепти, історія івентів і живий контекст із репозиторію.',
          'Server mechanics, crafting factories, recipes, event chronicle, and live repository context.'
        ),
        icon: 'book',
        tone: 'amber',
        accent: 'kb',
        locked: Boolean(kbLocked),
        attrs: kbLoc ? `data-branch-id="${esc(kbLoc.branch.id)}"` : ''
      },
      {
        title: t('nav.ticketsHubTitle'),
        desc: L(
          'Единый центр тикетов Discord и сообщений Telegram-бота с живым диалогом, заметками и симулятором входящих.',
          'Єдиний центр тікетів Discord та повідомлень Telegram-бота з живим діалогом, нотатками та симулятором вхідних.',
          'Unified Discord ticket inbox & Telegram bot feedback center with direct replies, staff notes, and incoming simulator.'
        ),
        icon: 'ticket',
        tone: 'sky',
        accent: 'tickets',
        pill: `<span style="display:inline-flex;align-items:center;gap:4px"><span class="cu-test-tag">TEST</span><span class="cu-home-card-pill is-unread ${ticketsUnread > 0 ? '' : 'hidden'}" data-tickets-unread-badge="1">${ticketsUnread}</span></span>`,
        attrs: 'data-open-special="tickets-hub"'
      },
      {
        title: t('nav.financeHub'),
        desc: L(
          'Аналитика доходов и расходов, подписки и скины по SKU, папка игроков, операции по датам и настройка прав доступа.',
          'Аналітика доходів і витрат, підписки та скіни по SKU, папка гравців, операції за датами та права доступу.',
          'Revenue & expense analytics, SKU breakdown for subscriptions & skins, player folder, date ledger, and RBAC permissions.'
        ),
        icon: 'wallet',
        tone: 'emerald',
        accent: 'finance',
        pill: '<span class="cu-test-tag">TEST</span>',
        attrs: 'data-open-special="finance-hub"'
      },
      {
        title: t('nav.moderationHubTitle'),
        desc: L(
          'Очередь вызовов (/helpop, !mod, Telegram-бот), прямые ссылки над сообщениями, сплит-чаты и дистанционные баны/муты через RCON и ботов.',
          'Черга викликів (/helpop, !mod, Telegram-бот), прямі посилання над повідомленнями, спліт-чати та дистанційні бани/мути через RCON та ботів.',
          'Moderator calls queue (/helpop, !mod, TG Bot), direct top links above messages, live split chats, and remote bans/mutes via RCON & bots.'
        ),
        icon: 'shield',
        tone: 'amber',
        accent: 'moderation',
        pill: `<span style="display:inline-flex;align-items:center;gap:4px"><span class="cu-test-tag">TEST</span><span class="cu-home-card-pill is-unread ${getModerationPendingCountSafe() > 0 ? '' : 'hidden'}" data-moderation-unread-badge="1">${getModerationPendingCountSafe()}</span></span>`,
        attrs: 'data-open-special="moderation-hub"'
      }
    ];

    const pluralRu = (n, one, few, many) =>
      n % 10 === 1 && n % 100 !== 11
        ? one
        : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)
          ? few
          : many;
    const formatFolders = (n) =>
      isEn
        ? `${n} ${n === 1 ? 'folder' : 'folders'}`
        : isUk
          ? `${n} ${pluralRu(n, 'папка', 'папки', 'папок')}`
          : `${n} ${pluralRu(n, 'папка', 'папки', 'папок')}`;
    const formatLists = (n) =>
      isEn
        ? `${n} ${n === 1 ? 'list' : 'lists'}`
        : isUk
          ? `${n} ${pluralRu(n, 'лист', 'листи', 'листів')}`
          : `${n} ${pluralRu(n, 'лист', 'листа', 'листов')}`;

    const visibleSpaces = (srv.spaces || []).filter((sp) => {
      const acc = getEffectiveAccess(sp, state.activeRoleId);
      const locked = acc === 'none';
      return !locked || state.showLockedItems;
    });

    const cardInfoLabel = L('Описание раздела', 'Опис розділу', 'Section description');

    const spacesHtml = visibleSpaces
      .map((sp) => {
        const acc = getEffectiveAccess(sp, state.activeRoleId);
        const locked = acc === 'none';
        const folders = Array.isArray(sp.folders) ? sp.folders : [];
        const directLists = Array.isArray(sp.lists) ? sp.lists : [];
        const foldersCount = folders.length;
        const listsCount = directLists.length + folders.reduce((sum, fl) => sum + getFolderLists(fl).length, 0);
        const statsHtml = locked
          ? `<span class="cu-home-space-stat is-locked-stat">${iconSvg('lock', 11)}<span>${esc(L('Нет доступа', 'Немає доступу', 'No access'))}</span></span>`
          : [
              foldersCount > 0
                ? `<span class="cu-home-space-stat">${iconSvg('folder', 11)}<span>${esc(formatFolders(foldersCount))}</span></span>`
                : '',
              listsCount > 0
                ? `<span class="cu-home-space-stat">${iconSvg('list', 11)}<span>${esc(formatLists(listsCount))}</span></span>`
                : '',
              foldersCount === 0 && listsCount === 0
                ? `<span class="cu-home-space-stat">${iconSvg('layers', 11)}<span>${esc(L('Пустое пространство', 'Порожній простір', 'Empty space'))}</span></span>`
                : ''
            ].join('');
        return `
          <button type="button" class="cu-home-space-card ${locked ? 'is-locked' : ''}" data-open-home-space="${esc(sp.id)}" data-home-desc="${esc(sp.description || '')}" style="--home-accent:${esc(sp.color || '#7b68ee')}" ${locked ? 'disabled title="Нет доступа для текущей роли"' : ''}>
            <div class="cu-home-space-top">
              ${renderSpaceAvatarHtml(sp, 32)}
              ${locked ? `<span class="cu-home-space-lock" aria-hidden="true">${iconSvg('lock', 12)}</span>` : `<span class="cu-home-space-go" aria-hidden="true">${iconSvg('chevron-right', 13)}</span>`}
            </div>
            <div class="cu-home-space-body">
              <span class="cu-home-space-name">${esc(tr(sp.name))}</span>
            </div>
            <div class="cu-home-space-footer">
              <div class="cu-home-space-stats">${statsHtml}</div>
              ${!locked && sp.description ? `<span role="button" tabindex="0" class="cu-home-card-info-btn is-inline" data-home-card-info="1" aria-expanded="false" aria-haspopup="dialog" aria-label="${esc(cardInfoLabel)}" title="${esc(cardInfoLabel)}">?</span>` : ''}
            </div>
          </button>
        `;
      })
      .join('');

    const homeGridCols = loadHomeGridColsPreference();
    const homeScaleMeta = {
      2: L('2 в ряд — Крупные', '2 в ряд — Великі', '2 per row — Large'),
      3: L('3 в ряд — Большие', '3 в ряд — Більші', '3 per row — Big'),
      4: L('4 в ряд — Стандарт', '4 в ряд — Стандарт', '4 per row — Default'),
      5: L('5 в ряд — Компактные', '5 в ряд — Компактні', '5 per row — Compact'),
      6: L('6 в ряд — Мелкие', '6 в ряд — Дрібні', '6 per row — Small')
    };

    container.innerHTML = `
      <div class="cu-home-wrap" data-home-cols="${homeGridCols}">
        <header class="cu-home-hero">
          <div class="cu-home-hero-copy">
            <h1 class="cu-home-title">
              <span>${esc(L('Добро пожаловать', 'Вітаємо', 'Welcome'))}, ${esc(firstName)}</span>
              ${colorIconSvg('sparkles', 22, 'purple')}
            </h1>
            <p class="cu-home-subtitle">
              ${esc(L('Рабочая область', 'Робоча область', 'Workspace'))} <strong>${esc(state.workspace.name || 'Hub Laconio')} · ${esc(srv.shortName)}</strong>.
              ${esc(L('Ваша роль —', 'Ваша роль —', 'Your role is'))} <strong>${esc(tr(role.name).toLowerCase())}</strong>.<br/>
              ${esc(role.description || L('Выберите нужный раздел или пространство ниже для быстрого перехода.', 'Оберіть потрібний розділ або простір нижче для швидкого переходу.', 'Choose a section or space below to jump right in.'))}
            </p>
          </div>
          <div class="cu-home-scale-bar" role="group" aria-label="${esc(L('Масштаб сетки плиток', 'Масштаб сітки плиток', 'Tile grid scale'))}">
            <span class="cu-home-scale-label" aria-hidden="true">${iconSvg('boards', 13)}<span>${esc(L('Сетка', 'Сітка', 'Grid'))}</span></span>
            <div class="cu-home-scale-pills">
              ${HOME_GRID_COL_OPTIONS.map(
                (n) => `<button type="button" class="cu-home-scale-btn ${homeGridCols === n ? 'is-active' : ''}" data-home-grid-cols="${n}" aria-pressed="${homeGridCols === n}" title="${esc(homeScaleMeta[n] || `${n}`)}">${n}</button>`
              ).join('')}
            </div>
          </div>
        </header>

        ${window.LaconioGuide && typeof window.LaconioGuide.renderHomeBannerHtml === 'function' ? window.LaconioGuide.renderHomeBannerHtml() : ''}

        <section class="cu-home-section">
          <div class="cu-home-grid">
            ${cards
              .map(
                (c) => `
                <button type="button" class="cu-home-card ${c.locked ? 'is-locked' : ''}" data-home-accent="${esc(c.accent || 'boards')}" data-home-desc="${esc(c.desc || '')}" ${c.attrs} ${c.locked ? 'disabled title="Нет доступа для текущей роли"' : ''}>
                  ${c.pill ? `<div class="cu-home-card-badges">${c.pill}</div>` : ''}
                  <div class="cu-home-card-cover">
                    <span class="cu-home-card-icon-wrap" aria-hidden="true">${c.locked ? colorIconSvg('lock', 20, 'rose') : colorIconSvg(c.icon, 20, c.tone)}</span>
                    <span class="cu-home-card-title">${esc(c.title)}</span>
                  </div>
                  ${!c.locked && c.desc ? `<span role="button" tabindex="0" class="cu-home-card-info-btn" data-home-card-info="1" aria-expanded="false" aria-haspopup="dialog" aria-label="${esc(cardInfoLabel)}" title="${esc(cardInfoLabel)}">?</span>` : ''}
                </button>
              `
              )
              .join('')}
          </div>
        </section>

        ${window.LaconioGuide && typeof window.LaconioGuide.renderHomeCardsSectionHtml === 'function' ? window.LaconioGuide.renderHomeCardsSectionHtml() : ''}

        ${
          spacesHtml
            ? `<section class="cu-home-section cu-home-section--spaces">
                 <div class="cu-home-section-head">
                   <span class="cu-home-section-icon" aria-hidden="true">${iconSvg('layers', 12)}</span>
                   <div class="cu-home-section-label">${esc(t('nav.spaces'))} · ${esc(srv.shortName)}</div>
                   <span class="cu-home-section-count">${visibleSpaces.length}</span>
                 </div>
                 <div class="cu-home-spaces-grid">${spacesHtml}</div>
               </section>`
            : ''
        }
      </div>
    `;
  }

  // =========================================================================
  // Dedicated View: Server Analytics & Dev Diagnostics (Состояние сервера)
  // =========================================================================

  function renderServerAnalyticsView(container) {
    const srv = getActiveServer();
    const a = srv.serverAnalytics || {
      tpsCurrent: srv.serverStatus.tps || 20.0,
      tpsTarget: 20.0,
      msptCurrent: 12.0,
      msptMax: 50.0,
      playersOnline: srv.serverStatus.playersOnline || 0,
      playersMax: srv.serverStatus.maxPlayers || 100,
      peakToday: srv.serverStatus.playersOnline || 0,
      newPlayersToday: 4,
      retention7d: '60%',
      ramUsedGb: 3.2,
      ramMaxGb: 8.0,
      cpuPercent: 18,
      diskUsedGb: 14.0,
      diskMaxGb: 60.0,
      uptime: '2д 04ч',
      avgPingMs: 24,
      chunksLoaded: 1240,
      entitiesCount: 680,
      activeSystemsLabel: 'Сервер активен',
      history24h: [
        { time: '00:00', tps: 20.0, mspt: 9.0, online: 10 },
        { time: '12:00', tps: 19.9, mspt: 12.0, online: 22 },
        { time: 'Сейчас', tps: 20.0, mspt: 11.5, online: srv.serverStatus.playersOnline || 12 }
      ],
      tickConsumers: [],
      plugins: [],
      consoleLogs: []
    };

    const devLoc = findFirstBranchByType('dev-board');
    const canSeeDevDiag = devLoc ? getBranchEffectiveAccess(devLoc, state.activeRoleId) !== 'none' : true;
    const tpsGood = a.tpsCurrent >= 19.5;

    // Build Dual-Metric 24h Telemetry SVG Chart (TPS + Online)
    const pts = a.history24h || [];
    const availW = (container && container.clientWidth) || 1280;
    const estLeftW = availW >= 1080 ? Math.round(availW * 0.58) : availW;
    const W = Math.max(520, Math.min(1120, estLeftW - 64));
    const H = 190;
    const padL = 34;
    const padR = 32;
    const padT = 16;
    const padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxOnline = Math.max(10, ...pts.map((p) => p.online), a.playersMax * 0.75);
    const hitW = pts.length > 1 ? Math.max(24, plotW / pts.length) : plotW;

    const xAt = (i) => padL + (pts.length > 1 ? (i / (pts.length - 1)) * plotW : plotW / 2);
    const yTps = (v) => padT + (1 - Math.max(0, Math.min(1, (v - 16) / 4))) * plotH;
    const yOnline = (v) => padT + (1 - Math.max(0, Math.min(1, v / maxOnline))) * plotH;

    const tpsPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yTps(p.tps).toFixed(1)}`).join(' ');
    const onlineLine = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yOnline(p.online).toFixed(1)}`).join(' ');
    const onlineArea = pts.length
      ? `${onlineLine} L${xAt(pts.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)} L${xAt(0).toFixed(1)},${(padT + plotH).toFixed(1)} Z`
      : '';

    const chartSvg = `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:100%;display:block" id="srv-telemetry-svg">
        <defs>
          <linearGradient id="onGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#7b68ee" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#7b68ee" stop-opacity="0.02"/>
          </linearGradient>
        </defs>
        ${[16, 18, 20]
          .map(
            (v) => `
            <line x1="${padL}" y1="${yTps(v).toFixed(1)}" x2="${W - padR}" y2="${yTps(v).toFixed(1)}" stroke="var(--border-hairline)" stroke-dasharray="3 3"/>
            <text x="${padL - 6}" y="${(yTps(v) + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--text-muted)">${v}</text>
          `
          )
          .join('')}
        <path d="${onlineArea}" fill="url(#onGrad)"/>
        <path d="${onlineLine}" fill="none" stroke="#7b68ee" stroke-width="2" stroke-linejoin="round"/>
        <path d="${tpsPath}" fill="none" stroke="#22c55e" stroke-width="2.2" stroke-linejoin="round"/>
        ${pts
          .map((p, i) => {
            const x = xAt(i).toFixed(1);
            const yt = yTps(p.tps).toFixed(1);
            const yo = yOnline(p.online).toFixed(1);
            const spike = p.tps < 19.3;
            return `
              <circle cx="${x}" cy="${yo}" r="3" fill="#7b68ee"/>
              <circle cx="${x}" cy="${yt}" r="${spike ? 4.5 : 3.2}" fill="${spike ? '#ef4444' : '#22c55e'}"/>
              <text x="${x}" y="${H - 6}" text-anchor="middle" font-size="10" fill="var(--text-muted)">${esc(p.time)}</text>
              <rect x="${(xAt(i) - hitW / 2).toFixed(1)}" y="${padT}" width="${hitW.toFixed(1)}" height="${plotH}" fill="transparent" style="cursor:pointer"
                    data-chart-idx="${i}" data-chart-time="${esc(p.time)}" data-chart-tps="${p.tps}" data-chart-mspt="${p.mspt}" data-chart-online="${p.online}"/>
            `;
          })
          .join('')}
      </svg>
    `;

    // Console Logs Filtering
    const filteredLogs = (a.consoleLogs || []).filter((l) => {
      if (state.consoleFilter === 'warn') return l.level === 'WARN' || l.level === 'ERR';
      if (state.consoleFilter === 'mcp') return l.level === 'MCP';
      if (state.consoleFilter === 'git') return l.level === 'GIT';
      return true;
    });

    const opsState =
      window.LaconioServerOps && typeof window.LaconioServerOps.getServerState === 'function'
        ? window.LaconioServerOps.getServerState(srv.id)
        : null;
    const effTps = opsState && opsState.tpsOverride != null ? opsState.tpsOverride : a.tpsCurrent;
    const effMspt = opsState && opsState.msptOverride != null ? opsState.msptOverride : a.msptCurrent;
    const effOnline = opsState && opsState.playersOverride != null ? opsState.playersOverride : a.playersOnline;
    const effDotColor = opsState ? opsState.dotColor : (effTps >= 19.5 ? 'var(--cu-green)' : 'var(--cu-amber)');
    const effStatusSub = opsState && opsState.status !== 'online'
      ? `${opsState.statusLabel} · MSPT: <strong>${effMspt} ms</strong>`
      : `MSPT: <strong>${effMspt} ms</strong> (порог ${a.msptMax} ms)`;

    const devSectionHtml = canSeeDevDiag
      ? `
        <div class="srv-split-grid">
          <!-- Developer Tick Profiler -->
          <section class="srv-card">
            <div class="srv-card-head">
              <h3 class="srv-card-title">Нагрузка по плагинам и системам (Профайлер)</h3>
              <span class="mono" style="font-size:11px;color:var(--text-muted)">MSPT ${effMspt} / ${a.msptMax} ms</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px">
              ${(a.tickConsumers || [])
                .map(
                  (tc) => `
                  <div class="profiler-row">
                    <div class="profiler-top">
                      <strong style="color:var(--text-primary)">${esc(tc.name)}</strong>
                      <span class="mono" style="font-size:11.5px;font-weight:600;color:${tc.status === 'critical' ? 'var(--cu-red-text)' : tc.status === 'warn' ? 'var(--cu-amber-text)' : 'var(--cu-green-text)'}">
                        ${tc.sharePercent}% · ${tc.mspt} ms
                      </span>
                    </div>
                    <div class="profiler-bar-track"><div class="profiler-bar-fill st-${esc(tc.status)}" style="width:${Math.min(100, tc.sharePercent)}%"></div></div>
                    <div style="font-size:11.5px;color:var(--text-secondary)">${esc(tc.note)}</div>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:2px">
                      ${tc.linkedKbId ? `<button type="button" class="btn btn-xs" data-open-kb="${esc(tc.linkedKbId)}">${iconSvg('book', 11)} БЗ</button>` : ''}
                      ${tc.linkedDevCode ? `<button type="button" class="btn btn-xs" data-jump-task-code="${esc(tc.linkedDevCode)}">→ ${esc(tc.linkedDevCode)}</button>` : ''}
                      <button type="button" class="btn btn-xs btn-primary" style="margin-left:auto" data-optimize-consumer="${esc(tc.name)}">✦ Отдать ИИ на оптимизацию</button>
                    </div>
                  </div>
                `
                )
                .join('')}
            </div>
          </section>

          <!-- Plugins & Repo Sync -->
          <section class="srv-card">
            <div class="srv-card-head">
              <h3 class="srv-card-title">Плагины и синхронизация с БЗ</h3>
              <span style="font-size:11.5px;color:var(--text-muted)">${(a.plugins || []).length} активных</span>
            </div>
            <div class="kb-table-wrap srv-table-wrap">
              <table class="kb-table srv-table">
                <thead><tr><th>Плагин</th><th>Версия</th><th>Коммит</th><th>БЗ</th></tr></thead>
                <tbody>
                  ${(a.plugins || [])
                    .map(
                      (pl) => `
                      <tr>
                        <td>
                          <div style="display:flex;align-items:center;gap:6px">
                            <span class="status-dot" style="background:${pl.status === 'warn' ? 'var(--cu-amber)' : 'var(--cu-green)'}"></span>
                            <span>${esc(pl.name)}</span>
                          </div>
                        </td>
                        <td class="mono" style="font-size:11px">${esc(pl.version)}</td>
                        <td class="mono" style="font-size:11px;color:var(--cu-purple-text)">#${esc(pl.lastCommit)}</td>
                        <td>${pl.syncedWithKb ? `<span class="badge-updated-live">Синк</span>` : `<span style="font-size:11px;color:var(--cu-amber-text);font-weight:600">Нужен синк</span>`}</td>
                      </tr>
                    `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
            ${!window.LaconioServerOps ? `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;flex-wrap:wrap">
                <h3 class="srv-card-title">Консоль сервера и MCP</h3>
                <div class="cu-filter-group">
                  <button type="button" class="cu-filter-btn ${state.consoleFilter === 'all' ? 'active' : ''}" data-console-filter="all">Все</button>
                  <button type="button" class="cu-filter-btn ${state.consoleFilter === 'warn' ? 'active' : ''}" data-console-filter="warn">WARN/ERR</button>
                  <button type="button" class="cu-filter-btn ${state.consoleFilter === 'mcp' ? 'active' : ''}" data-console-filter="mcp">MCP</button>
                  <button type="button" class="cu-filter-btn ${state.consoleFilter === 'git' ? 'active' : ''}" data-console-filter="git">GIT</button>
                </div>
              </div>
              <div class="srv-console-box">
                ${filteredLogs
                  .map(
                    (lg) => `
                    <div class="srv-log-line">
                      <span style="color:#6c7589">${esc(lg.time)}</span>
                      <span class="log-lvl log-lvl-${esc(lg.level)}">${esc(lg.level)}</span>
                      <span style="color:#93c5fd">[${esc(lg.source)}]</span>
                      <span>${esc(lg.message)}</span>
                    </div>
                  `
                  )
                  .join('')}
              </div>
            ` : `
              <div style="margin-top:auto;padding-top:8px;border-top:1px dashed var(--border-hairline);font-size:12px;color:var(--text-muted);line-height:1.45">
                Все события плагинов, MCP, Git, бэкапы, бэклоги и ручные команды объединены в панели <strong>«Системный отчёт и консоль управления»</strong> справа.
              </div>
            `}
          </section>
        </div>
      `
      : `
        <div class="srv-card" style="text-align:center;padding:24px">
          <div style="color:var(--cu-amber-text);font-weight:600;margin-bottom:4px">${iconSvg('lock', 15)} Профайлер тиков и диагностика плагинов ограничены RBAC</div>
          <div style="font-size:12.5px;color:var(--text-secondary)">Роль «${esc(getRole(state.activeRoleId).name)}» видит общую сводку здоровья и онлайна сервера. Для доступа к профайлеру плагинов переключитесь на «Кодер» или «Владелец».</div>
        </div>
      `;

    container.innerHTML = `
      <div class="srv-analytics-wrap srv-analytics-split-shell">
        <div class="srv-analytics-main">
          <div class="srv-kpi-grid">
            <div class="srv-kpi-card">
              <div class="srv-kpi-label"><span>TPS сервера</span><span id="srv-kpi-tps-dot" class="status-dot" style="background:${effDotColor}"></span></div>
              <div class="srv-kpi-val mono"><span id="srv-kpi-tps-val">${Number(effTps).toFixed(2)}</span> <span style="font-size:12.5px;font-weight:500;color:var(--text-muted)">/ ${a.tpsTarget.toFixed(1)}</span></div>
              <div class="srv-kpi-sub" id="srv-kpi-tps-sub">${effStatusSub}</div>
            </div>
            <div class="srv-kpi-card is-interactive" role="button" tabindex="0" data-srv-subview="players" title="Открыть подробную статистику игроков, активности и удержания">
              <div class="srv-kpi-label"><span>Игроки онлайн</span><span>Пик ${a.peakToday}</span></div>
              <div class="srv-kpi-val"><span id="srv-kpi-online-val">${effOnline}</span> <span style="font-size:12.5px;font-weight:500;color:var(--text-muted)">/ ${a.playersMax}</span></div>
              <div class="srv-kpi-sub">+${a.newPlayersToday} новых сегодня · Удержание D7: <strong>${esc(a.retention7d)}</strong></div>
              <div class="srv-kpi-action-hint"><span>Подробная статистика и фильтры</span><span aria-hidden="true">→</span></div>
            </div>
            <div class="srv-kpi-card">
              <div class="srv-kpi-label"><span>RAM и CPU</span><span>Диск ${a.diskUsedGb}/${a.diskMaxGb} GB</span></div>
              <div class="srv-kpi-val">${a.ramUsedGb} <span style="font-size:12.5px;font-weight:500;color:var(--text-muted)">/ ${a.ramMaxGb} GB</span></div>
              <div class="srv-kpi-sub">Загрузка CPU: <strong>${a.cpuPercent}%</strong> · Хост <span class="mono">${esc(srv.serverStatus.host)}</span></div>
            </div>
            <div class="srv-kpi-card">
              <div class="srv-kpi-label"><span>Чанки и сущности</span></div>
              <div class="srv-kpi-val">${Number(a.chunksLoaded).toLocaleString('ru-RU')}</div>
              <div class="srv-kpi-sub">${Number(a.entitiesCount).toLocaleString('ru-RU')} сущностей · ${esc(a.activeSystemsLabel)}</div>
            </div>
            <div class="srv-kpi-card">
              <div class="srv-kpi-label"><span>Аптайм и сеть</span></div>
              <div class="srv-kpi-val">${esc(a.uptime)}</div>
              <div class="srv-kpi-sub">Средний пинг: <strong>${a.avgPingMs} ms</strong></div>
            </div>
            <div class="srv-kpi-card">
              <div class="srv-kpi-label"><span>Интеграция Antigravity</span></div>
              <div class="srv-kpi-val" style="font-size:15px;color:var(--cu-green-text)">MCP Active</div>
              <div class="srv-kpi-sub mono" style="font-size:11px">${esc(srv.serverStatus.repo)}</div>
            </div>
          </div>

          <section class="srv-card">
            <div class="srv-card-head">
              <h3 class="srv-card-title">Телеметрия за 24 часа: TPS и Онлайн</h3>
              <div style="display:flex;align-items:center;gap:12px;font-size:11.5px;color:var(--text-muted)">
                <span><span style="display:inline-block;width:9px;height:3px;background:#22c55e;vertical-align:middle;margin-right:4px"></span>TPS</span>
                <span><span style="display:inline-block;width:9px;height:3px;background:#7b68ee;vertical-align:middle;margin-right:4px"></span>Онлайн</span>
              </div>
            </div>
            <div class="srv-chart-stage">
              ${chartSvg}
              <div id="srv-chart-tooltip" class="srv-chart-tooltip hidden"></div>
            </div>
          </section>

          ${devSectionHtml}
        </div>

        <aside class="srv-ops-pane" aria-label="Боковая панель системного отчёта и консоли">
          <div id="srv-ops-mount" class="srv-ops-mount"></div>
        </aside>
      </div>
    `;

    const opsMount = container.querySelector('#srv-ops-mount');
    if (opsMount && window.LaconioServerOps && typeof window.LaconioServerOps.render === 'function') {
      window.LaconioServerOps.render(opsMount, buildServerOpsContext(srv));
    }
  }

  function syncServerOpsKpis(serverId, opsState) {
    renderTopbar();
    if (state.specialView !== 'server-analytics' || state.serverAnalyticsSubView === 'players') return;
    const srv = getActiveServer();
    if (!srv || srv.id !== serverId || !opsState) return;
    const a = srv.serverAnalytics || {
      tpsCurrent: srv.serverStatus.tps || 20.0,
      msptCurrent: 12.0,
      msptMax: 50.0,
      playersOnline: srv.serverStatus.playersOnline || 0
    };
    const effTps = opsState.tpsOverride != null ? opsState.tpsOverride : a.tpsCurrent;
    const effMspt = opsState.msptOverride != null ? opsState.msptOverride : a.msptCurrent;
    const effOnline = opsState.playersOverride != null ? opsState.playersOverride : a.playersOnline;

    const dotEl = document.getElementById('srv-kpi-tps-dot');
    const tpsValEl = document.getElementById('srv-kpi-tps-val');
    const tpsSubEl = document.getElementById('srv-kpi-tps-sub');
    const onlineEl = document.getElementById('srv-kpi-online-val');

    if (dotEl) dotEl.style.background = opsState.dotColor || 'var(--cu-green)';
    if (tpsValEl) tpsValEl.textContent = Number(effTps).toFixed(2);
    if (tpsSubEl) {
      tpsSubEl.innerHTML =
        opsState.status !== 'online'
          ? `${esc(opsState.statusLabel)} · MSPT: <strong>${esc(effMspt)} ms</strong>`
          : `MSPT: <strong>${esc(effMspt)} ms</strong> (порог ${esc(a.msptMax)} ms)`;
    }
    if (onlineEl) onlineEl.textContent = String(effOnline);
  }

  function buildServerOpsContext(srv) {
    return {
      server: srv,
      servers: state.servers || [],
      role: getRole(state.activeRoleId),
      user: getCurrentSimUser(),
      userEmail: (state.userProfile && state.userProfile.email) || '',
      accountId: activeLoadedAccountId || 'default',
      hasRolePerm: (permId) => hasRolePerm(state.activeRoleId, permId),
      showToast,
      openRolesSettings: () => {
        openRolesModal(state.activeRoleId);
        if (state.modal && state.modal.type === 'roles-studio') {
          state.modal.studioSubTab = 'perms';
          renderModal();
        }
      },
      onStatusChange: (serverId, nextState) => syncServerOpsKpis(serverId, nextState)
    };
  }

  // =========================================================================
  // Dedicated View: Obsidian Graph & Tree Canvas (Карта связей)
  // =========================================================================

  function buildObsidianGraph(srv) {
    const nodes = [];
    const nodeMap = {};
    const edges = [];
    const edgeSet = new Set();

    function addNode(n) {
      if (nodeMap[n.id]) return;
      nodeMap[n.id] = n;
      nodes.push(n);
    }

    function addEdge(source, target, label) {
      if (!nodeMap[source] || !nodeMap[target] || source === target) return;
      const key = `${source}->${target}`;
      if (edgeSet.has(key)) return;
      edgeSet.add(key);
      edges.push({ source, target, label: label || 'связь' });
    }

    // 1. KB Articles
    for (const art of (srv.knowledgeBase && srv.knowledgeBase.articles) || []) {
      const cleanTitle = art.title.split('—')[0].split('(')[0].replace(/^Ивент\s*/i, '').trim();
      const shortLbl = cleanTitle.length > 20 ? `${cleanTitle.slice(0, 19)}…` : cleanTitle;
      addNode({
        id: art.id,
        type: art.categoryId === 'mechanics' ? 'kb-mech' : 'kb-doc',
        label: shortLbl,
        fullTitle: art.title,
        summary: art.summary,
        badge: art.categoryId === 'mechanics' ? 'Механика БЗ' : 'Вики БЗ',
        refType: 'kb',
        refId: art.id
      });
    }

    // 2. Future Concepts
    for (const c of srv.futureConcepts || []) {
      const shortC = c.title.replace(/\s*\(Концепт\)/i, '').trim();
      addNode({
        id: c.id,
        type: 'concept',
        label: shortC.length > 18 ? `${shortC.slice(0, 17)}…` : shortC,
        fullTitle: c.title,
        summary: c.summary,
        badge: c.category || 'Концепт',
        refType: 'concept',
        refId: c.id
      });
    }

    // 3. Dev Tasks & Subtasks
    for (const t of srv.devTasks || []) {
      const tShort = `${t.code} ${t.title.slice(0, 13)}${t.title.length > 13 ? '…' : ''}`;
      addNode({
        id: t.id,
        type: 'task',
        label: tShort,
        fullTitle: `${t.code}: ${t.title}`,
        summary: t.description,
        badge: t.status === 'ai_review' ? 'На проверке (ИИ)' : t.status === 'done' ? 'Готово' : 'Задача',
        refType: 'task',
        refId: t.id,
        subtasks: t.subtasks || []
      });

      for (const st of t.subtasks || []) {
        addNode({
          id: st.id,
          type: 'subtask',
          code: st.code,
          label: `${st.code} ${st.title.slice(0, 16)}${st.title.length > 16 ? '…' : ''}`,
          shortCode: st.code,
          fullTitle: `${st.code}: ${st.title}`,
          summary: `Подзадача для ${t.code} (${st.done ? 'Выполнена' : 'В работе'}).`,
          badge: st.done ? 'Подзадача · Готово' : 'Подзадача',
          refType: 'subtask',
          parentTaskId: t.id,
          refId: st.id,
          done: st.done
        });
      }
    }

    // 4. AI Tasks (top 5 so graph stays crisp and readable)
    for (const ai of (srv.aiTasks || []).slice(0, 5)) {
      addNode({
        id: ai.id,
        type: 'ai',
        label: `${ai.code} ${ai.title.slice(0, 12)}…`,
        fullTitle: `${ai.code}: ${ai.title}`,
        summary: ai.summary,
        badge: `ИИ · ${ai.agentModel}`,
        refType: 'ai',
        refId: ai.id
      });
    }

    // 5. Explicit Labeled Obsidian Links
    for (const lnk of srv.obsidianLinks || []) {
      addEdge(lnk.source, lnk.target, lnk.label);
    }

    // 6. Derived Links (Task -> KB, Subtask -> Parent Task & KB, AI -> Dev Task & KB)
    for (const t of srv.devTasks || []) {
      for (const kbId of t.linkedKbIds || []) addEdge(t.id, kbId, 'связано с БЗ');
      for (const st of t.subtasks || []) {
        addEdge(t.id, st.id, 'подзадача');
        if (st.linkedKbId) addEdge(st.id, st.linkedKbId, 'влияет на');
      }
    }
    for (const ai of (srv.aiTasks || []).slice(0, 5)) {
      if (ai.linkedDevTaskCode) {
        const dt = (srv.devTasks || []).find((x) => x.code === ai.linkedDevTaskCode);
        if (dt) addEdge(ai.id, dt.id, 'анализ ИИ');
      }
      if (ai.kbUpdatedTitle) {
        const kbArt = ((srv.knowledgeBase && srv.knowledgeBase.articles) || []).find((x) => x.title === ai.kbUpdatedTitle);
        if (kbArt) addEdge(ai.id, kbArt.id, 'синк БЗ');
      }
    }

    // Compute connection degrees for hub sizing
    const degree = {};
    for (const n of nodes) degree[n.id] = 0;
    for (const e of edges) {
      degree[e.source] = (degree[e.source] || 0) + 1;
      degree[e.target] = (degree[e.target] || 0) + 1;
    }

    // Filter by Layer, Subtasks visibility & Search (decluttered default: hide leaf subtasks unless toggled or parent selected/pinned)
    const q = state.obsSearch.trim().toLowerCase();
    const visibleNodes = nodes.filter((n) => {
      if (n.type === 'subtask' && !state.obsShowSubtasks && !q) {
        const keepParent = n.parentTaskId === state.obsSelectedNodeId || n.parentTaskId === state.obsPinnedNodeId;
        const keepSelf = n.id === state.obsSelectedNodeId || n.id === state.obsPinnedNodeId;
        if (!keepParent && !keepSelf) return false;
      }
      if (state.obsLayer === 'tasks' && n.type !== 'task' && n.type !== 'subtask') return false;
      if (state.obsLayer === 'wiki' && n.type !== 'kb-mech' && n.type !== 'kb-doc' && n.type !== 'concept') return false;
      if (state.obsLayer === 'impact' && n.type !== 'kb-mech' && n.type !== 'task' && n.type !== 'concept' && n.type !== 'ai') return false;
      if (q && !n.fullTitle.toLowerCase().includes(q) && !(n.summary || '').toLowerCase().includes(q)) return false;
      return true;
    });
    const visibleIds = new Set(visibleNodes.map((n) => n.id));
    const visibleEdges = edges.filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target));

    // Compute Spacious Zero-Overlap Positions inside 960x700 virtual Obsidian canvas
    const positions = {};
    if (state.obsMode === 'tree') {
      const cols = [
        visibleNodes.filter((n) => n.type === 'kb-mech' || n.type === 'kb-doc' || n.type === 'concept'),
        visibleNodes.filter((n) => n.type === 'task'),
        visibleNodes.filter((n) => n.type === 'subtask'),
        visibleNodes.filter((n) => n.type === 'ai')
      ];
      const colX = [115, 355, 610, 845];
      cols.forEach((colNodes, ci) => {
        const step = Math.max(46, Math.min(78, 560 / Math.max(1, colNodes.length)));
        const startY = Math.max(76, 350 - ((colNodes.length - 1) * step) / 2);
        colNodes.forEach((n, idx) => {
          positions[n.id] = { x: colX[ci], y: startY + idx * step };
        });
      });
    } else {
      const hubs = visibleNodes.filter((n) => n.type === 'kb-mech' || n.type === 'kb-doc');
      const concepts = visibleNodes.filter((n) => n.type === 'concept');
      const tasks = visibleNodes.filter((n) => n.type === 'task');
      const subtasks = visibleNodes.filter((n) => n.type === 'subtask');
      const ais = visibleNodes.filter((n) => n.type === 'ai');

      const cx = 480;
      const cy = 350;
      hubs.forEach((n, i) => {
        const ang = (i / Math.max(1, hubs.length)) * Math.PI * 2 - Math.PI / 2;
        const rad = hubs.length === 1 ? 0 : 122;
        positions[n.id] = { x: cx + Math.cos(ang) * rad, y: cy + Math.sin(ang) * rad * 0.82 };
      });
      concepts.forEach((n, i) => {
        const ang = -Math.PI * 0.78 + i * 1.35;
        positions[n.id] = { x: cx + Math.cos(ang) * 218, y: cy + Math.sin(ang) * 165 };
      });
      tasks.forEach((n, i) => {
        const ang = (i / Math.max(1, tasks.length)) * Math.PI * 2 + 0.25;
        positions[n.id] = { x: cx + Math.cos(ang) * 255, y: cy + Math.sin(ang) * 195 };
      });

      // Group subtasks by parentTaskId so siblings fan cleanly apart
      const subsByParent = {};
      subtasks.forEach((st) => {
        const k = st.parentTaskId || '_root';
        subsByParent[k] = subsByParent[k] || [];
        subsByParent[k].push(st);
      });
      Object.entries(subsByParent).forEach(([pId, list]) => {
        const parentPos = positions[pId] || { x: cx, y: cy };
        const baseAng = Math.atan2(parentPos.y - cy, parentPos.x - cx);
        list.forEach((st, idx) => {
          const offset = (idx - (list.length - 1) / 2) * 0.56;
          positions[st.id] = {
            x: parentPos.x + Math.cos(baseAng + offset) * 96,
            y: parentPos.y + Math.sin(baseAng + offset) * 82
          };
        });
      });

      ais.forEach((n, i) => {
        const ang = (i / Math.max(1, ais.length)) * Math.PI * 2 + 0.65;
        positions[n.id] = { x: cx + Math.cos(ang) * 355, y: cy + Math.sin(ang) * 255 };
      });

      // Deterministic Label Bounding-Box Repulsion Pass -> guarantees ZERO overlapping labels!
      const boxFor = (n) => {
        const isLeaf = n.type === 'subtask';
        const txt = isLeaf ? (n.shortCode || n.label) : n.label;
        return {
          w: Math.max(isLeaf ? 76 : 118, txt.length * 6.8 + 26),
          h: isLeaf ? 38 : 48
        };
      };
      for (let iter = 0; iter < 42; iter++) {
        for (let i = 0; i < visibleNodes.length; i++) {
          const a = visibleNodes[i];
          const pa = positions[a.id];
          const ba = boxFor(a);
          for (let j = i + 1; j < visibleNodes.length; j++) {
            const b = visibleNodes[j];
            const pb = positions[b.id];
            const bb = boxFor(b);
            const dx = pb.x - pa.x;
            const dy = pb.y - pa.y;
            const minX = (ba.w + bb.w) * 0.5;
            const minY = (ba.h + bb.h) * 0.5;
            const ox = minX - Math.abs(dx);
            const oy = minY - Math.abs(dy);
            if (ox > 0 && oy > 0) {
              if (ox < oy) {
                const push = (ox * 0.52) * (dx >= 0 ? 1 : -1);
                pa.x -= push;
                pb.x += push;
              } else {
                const push = (oy * 0.52) * (dy >= 0 ? 1 : -1);
                pa.y -= push;
                pb.y += push;
              }
            }
          }
          pa.x = Math.max(82, Math.min(878, pa.x));
          pa.y = Math.max(76, Math.min(624, pa.y));
        }
      }

      for (const id of Object.keys(srv._obsPositions || {})) {
        if (positions[id]) positions[id] = srv._obsPositions[id];
      }
    }

    return { nodes: visibleNodes, allNodes: nodeMap, edges: visibleEdges, allEdges: edges, degree, positions };
  }

  let currentObsGraphCache = null;

  function buildObsidianPinnedHtml(graph) {
    if (!graph) return '';
    if (state.obsPinnedEdge) {
      const sNode = graph.allNodes[state.obsPinnedEdge.source];
      const tNode = graph.allNodes[state.obsPinnedEdge.target];
      const edgeText = `${sNode ? sNode.label : state.obsPinnedEdge.source} ↔ ${tNode ? tNode.label : state.obsPinnedEdge.target}`;
      return `
        <div class="obs-pinned-bar" id="obs-pinned-bar">
          <span style="display:inline-flex;align-items:center;gap:4px">${colorIconSvg('pin', 12, 'amber')} Связь:</span>
          <span class="obs-pinned-title" title="${esc(edgeText)}">${esc(edgeText)}</span>
          <button type="button" class="obs-pinned-btn ${state.obsIsolatePinned ? 'active' : ''}" id="obs-toggle-isolate-btn">Скрыть остальные</button>
          <button type="button" class="obs-pinned-btn" id="obs-unpin-btn">Открепить ×</button>
        </div>
      `;
    }
    const pinnedNode = state.obsPinnedNodeId ? graph.allNodes[state.obsPinnedNodeId] : null;
    if (!pinnedNode) return '';
    const pinDeg = graph.edges.filter((e) => e.source === pinnedNode.id || e.target === pinnedNode.id).length;
    return `
      <div class="obs-pinned-bar" id="obs-pinned-bar">
        <span style="display:inline-flex;align-items:center;gap:4px">${colorIconSvg('pin', 12, 'amber')} Закреплено:</span>
        <span class="obs-pinned-title" title="${esc(pinnedNode.fullTitle)}">«${esc(pinnedNode.label)}»</span>
        <span style="opacity:0.72">· ${pinDeg} связей</span>
        <button type="button" class="obs-pinned-btn ${state.obsIsolatePinned ? 'active' : ''}" id="obs-toggle-isolate-btn">Скрыть остальные</button>
        <button type="button" class="obs-pinned-btn" id="obs-unpin-btn">Открепить ×</button>
      </div>
    `;
  }

  function buildObsidianInspectorHtml(srv, graph) {
    if (!graph || !state.obsInspectorOpen) return '';
    const selectedNode = graph.allNodes[state.obsSelectedNodeId] || graph.nodes[0];
    if (!selectedNode) return '';
    const incoming = graph.allEdges.filter((e) => e.target === selectedNode.id);
    const outgoing = graph.allEdges.filter((e) => e.source === selectedNode.id);
    const isPinnedSel = state.obsPinnedNodeId === selectedNode.id;
    const taskObj =
      selectedNode.refType === 'task'
        ? (srv.devTasks || []).find((t) => t.id === selectedNode.refId)
        : selectedNode.refType === 'subtask'
        ? (srv.devTasks || []).find((t) => t.id === selectedNode.parentTaskId)
        : null;

    const openTargetBtn =
      selectedNode.refType === 'kb'
        ? `<button type="button" class="btn btn-primary btn-sm" style="width:100%" data-open-kb="${esc(selectedNode.refId)}">Открыть в Базе знаний</button>`
        : taskObj
        ? `<button type="button" class="btn btn-primary btn-sm" style="width:100%" data-jump-task-code="${esc(taskObj.code)}">Открыть ${esc(taskObj.code)} на доске</button>`
        : selectedNode.refType === 'ai'
        ? `<button type="button" class="btn btn-primary btn-sm" style="width:100%" data-branch-id="${esc((findFirstBranchByType('ai-board') || { branch: { id: state.activeBranchId } }).branch.id)}">Открыть в ИИ-Агенте</button>`
        : '';

    return `
      <aside class="obs-inspector">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
          <span class="cu-status-badge" style="background:${OBS_TYPE_COLORS[selectedNode.type] || '#7b68ee'}">${esc(selectedNode.badge)}</span>
          <button type="button" class="cu-icon-btn" id="close-obs-inspector-btn" title="Скрыть инспектор" style="color:inherit">${iconSvg('close', 14)}</button>
        </div>
        <h3 style="margin:0;font-size:14px;line-height:1.35">${esc(selectedNode.fullTitle)}</h3>
        <p style="margin:0;font-size:12px;opacity:0.84;line-height:1.48">${esc(selectedNode.summary || '')}</p>

        <button type="button" class="btn btn-xs ${isPinnedSel ? 'btn-primary' : ''}" style="width:100%" data-obs-pin-toggle="${esc(selectedNode.id)}">
          ${colorIconSvg('pin', 12, isPinnedSel ? 'amber' : 'purple')} <span>${isPinnedSel ? 'Открепить связи' : 'Закрепить только эти связи'}</span>
        </button>

        ${
          taskObj && (taskObj.subtasks || []).length
            ? `<div>
                <div class="obs-tree-group-title" style="padding-left:0">Подзадачи (${taskObj.subtasks.filter((s) => s.done).length}/${taskObj.subtasks.length})</div>
                <div style="display:flex;flex-direction:column;gap:4px">
                  ${taskObj.subtasks
                    .map(
                      (st) => `
                      <label class="obs-subtask-row ${st.done ? 'is-done' : ''}">
                        <input type="checkbox" ${st.done ? 'checked' : ''} data-toggle-subtask="${esc(st.id)}" data-parent-task="${esc(taskObj.id)}" style="accent-color:#7b68ee;margin:0" />
                        <span>${esc(st.code)} ${esc(st.title)}</span>
                      </label>
                    `
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }

        ${
          incoming.length
            ? `<div>
                <div class="obs-tree-group-title" style="padding-left:0">Входящие связи (Backlinks · ${incoming.length})</div>
                <div style="display:flex;flex-direction:column;gap:4px">
                  ${incoming
                    .map((e) => {
                      const nb = graph.allNodes[e.source];
                      if (!nb) return '';
                      return `<button type="button" class="obs-insp-link" data-obs-node="${esc(nb.id)}"><span class="tree-label">← ${esc(nb.label)}</span><span style="font-size:10px;opacity:0.65">${esc(e.label)}</span></button>`;
                    })
                    .join('')}
                </div>
              </div>`
            : ''
        }

        ${
          outgoing.length
            ? `<div>
                <div class="obs-tree-group-title" style="padding-left:0">Исходящие связи (${outgoing.length})</div>
                <div style="display:flex;flex-direction:column;gap:4px">
                  ${outgoing
                    .map((e) => {
                      const nb = graph.allNodes[e.target];
                      if (!nb) return '';
                      return `<button type="button" class="obs-insp-link" data-obs-node="${esc(nb.id)}"><span class="tree-label">→ ${esc(nb.label)}</span><span style="font-size:10px;opacity:0.65">${esc(e.label)}</span></button>`;
                    })
                    .join('')}
                </div>
              </div>`
            : ''
        }

        <div style="margin-top:auto;padding-top:6px">${openTargetBtn}</div>
      </aside>
    `;
  }

  function updateObsidianNodeDragDom(nodeId, nx, ny) {
    const svg = document.getElementById('obs-svg');
    if (!svg || !currentObsGraphCache) return;
    const nodeG = svg.querySelector(`.obs-node-group[data-obs-node="${nodeId}"]`);
    if (nodeG) nodeG.setAttribute('transform', `translate(${nx.toFixed(1)}, ${ny.toFixed(1)})`);
    const isTree = state.obsMode === 'tree';
    svg.querySelectorAll('.obs-edge').forEach((edgeG) => {
      const s = edgeG.getAttribute('data-edge-src');
      const d = edgeG.getAttribute('data-edge-dst');
      if (s !== nodeId && d !== nodeId) return;
      const p1 = currentObsGraphCache.positions[s];
      const p2 = currentObsGraphCache.positions[d];
      if (!p1 || !p2) return;
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2 - (isTree ? 0 : 14);
      const pathD = isTree ? `M${p1.x},${p1.y} C${mx},${p1.y} ${mx},${p2.y} ${p2.x},${p2.y}` : `M${p1.x},${p1.y} Q${mx},${my} ${p2.x},${p2.y}`;
      const hit = edgeG.querySelector('.obs-edge-hit');
      const line = edgeG.querySelector('.obs-edge-line');
      const lbl = edgeG.querySelector('.obs-edge-label');
      if (hit) hit.setAttribute('d', pathD);
      if (line) line.setAttribute('d', pathD);
      if (lbl) {
        lbl.setAttribute('x', mx.toFixed(1));
        lbl.setAttribute('y', (my - 3).toFixed(1));
      }
    });
  }

  function syncObsidianSelectionUi() {
    const ws = document.getElementById('obs-workspace');
    if (!ws || !currentObsGraphCache) {
      if (state.specialView === 'obsidian-graph') renderMainCanvas();
      return;
    }
    const srv = getActiveServer();
    ws.classList.toggle('obs-light', !state.obsDarkCanvas);
    ws.classList.toggle('mobile-obs-tree-open', Boolean(state.mobileObsTreeOpen));

    const mobTreeBtn = document.getElementById('obs-mobile-tree-btn');
    if (mobTreeBtn) mobTreeBtn.classList.toggle('active', Boolean(state.mobileObsTreeOpen));
    const inspToggleBtn = document.getElementById('toggle-obs-inspector-btn');
    if (inspToggleBtn) inspToggleBtn.classList.toggle('active', Boolean(state.obsInspectorOpen));

    ws.querySelectorAll('[data-obs-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.obsMode === state.obsMode);
    });
    ws.querySelectorAll('[data-obs-theme]').forEach((btn) => {
      const darkBtn = btn.dataset.obsTheme === 'dark';
      btn.classList.toggle('active', darkBtn === Boolean(state.obsDarkCanvas));
    });

    const vp = document.getElementById('obs-viewport');
    if (vp) vp.setAttribute('transform', `translate(${state.obsPanX}, ${state.obsPanY}) scale(${state.obsZoom})`);

    // Sync left tree highlights & pin buttons in-place (preserving exact scroll position)
    ws.querySelectorAll('.obs-tree-item[data-obs-node]').forEach((el) => {
      const nid = el.getAttribute('data-obs-node');
      const isPin = state.obsPinnedNodeId === nid;
      el.classList.toggle('active', state.obsSelectedNodeId === nid);
      el.classList.toggle('is-pinned', isPin);
      const pinBtn = el.querySelector('.obs-tree-pin-btn');
      if (pinBtn) {
        pinBtn.title = isPin ? 'Открепить связи' : 'Закрепить связи';
        pinBtn.innerHTML = colorIconSvg('pin', 11, isPin ? 'amber' : 'slate');
      }
    });

    // Sync SVG node halos, pin rings & theme label colors in-place
    const labelColor = state.obsDarkCanvas ? '#dce2f0' : '#292d34';
    ws.querySelectorAll('.obs-node-group[data-obs-node]').forEach((g) => {
      const nid = g.getAttribute('data-obs-node');
      const isSel = state.obsSelectedNodeId === nid;
      const isPin = state.obsPinnedNodeId === nid;
      g.classList.toggle('is-selected', isSel);
      g.classList.toggle('is-pinned', isPin);
      const t = g.querySelector('.obs-node-label');
      if (t) t.setAttribute('fill', labelColor);
    });

    // Sync edge stroke base color + hover focus dimming
    const edgeColor = state.obsDarkCanvas ? 'rgba(180, 192, 218, 0.28)' : 'rgba(71, 85, 105, 0.32)';
    ws.querySelectorAll('.obs-edge .obs-edge-line').forEach((p) => {
      p.setAttribute('stroke', edgeColor);
    });

    const pinSlot = document.getElementById('obs-pinned-slot');
    if (pinSlot) pinSlot.innerHTML = buildObsidianPinnedHtml(currentObsGraphCache);

    const inspSlot = document.getElementById('obs-inspector-slot');
    if (inspSlot) inspSlot.innerHTML = buildObsidianInspectorHtml(srv, currentObsGraphCache);

    applyObsidianFocusState();
  }

  function pinObsidianNode(nodeId, isolateOpt) {
    if (!nodeId || !currentObsGraphCache || !currentObsGraphCache.allNodes[nodeId]) return;
    state.obsPinnedNodeId = nodeId;
    state.obsPinnedEdge = null;
    state.obsSelectedNodeId = nodeId;
    if (typeof isolateOpt === 'boolean') state.obsIsolatePinned = isolateOpt;
    syncObsidianSelectionUi();
  }

  function pinObsidianEdge(source, target, label) {
    if (!source || !target) return;
    state.obsPinnedEdge = { source, target, label: label || 'связь' };
    state.obsPinnedNodeId = null;
    state.obsSelectedNodeId = source;
    syncObsidianSelectionUi();
  }

  function unpinObsidianNode() {
    if (!state.obsPinnedNodeId && !state.obsPinnedEdge) return;
    state.obsPinnedNodeId = null;
    state.obsPinnedEdge = null;
    state.obsIsolatePinned = false;
    if (state.obsMode === 'focus') state.obsMode = 'graph';
    syncObsidianSelectionUi();
  }

  function togglePinObsidianNode(nodeId) {
    if (state.obsPinnedNodeId === nodeId) {
      unpinObsidianNode();
    } else {
      pinObsidianNode(nodeId);
    }
  }

  function renderObsidianGraphView(container) {
    const prevTreeEl = container ? container.querySelector('.obs-tree-scroll') : null;
    const prevTreeScroll = prevTreeEl ? prevTreeEl.scrollTop : 0;
    const srv = getActiveServer();
    const graph = buildObsidianGraph(srv);
    currentObsGraphCache = graph;

    if (window.LaconioGraphStudio && typeof window.LaconioGraphStudio.render === 'function') {
      window.LaconioGraphStudio.render(container, {
        server: srv,
        graph,
        theme: getEffectiveTheme(),
        obsTheme: state.obsTheme,
        onThemeChange: (nextObsTheme) => {
          state.obsTheme = nextObsTheme;
          state.obsDarkCanvas = nextObsTheme === 'dark';
        },
        openTask: (taskId) => openTaskDetailModal(taskId),
        openKbArticle: (articleId) => {
          state.specialView = null;
          const kbLoc = findFirstBranchByType('kb');
          const kbBr =
            (kbLoc && kbLoc.branch) ||
            (srv.spaces || [])
              .flatMap((sp) => [
                ...(sp.lists || []),
                ...(sp.branches || []),
                ...(sp.folders || []).flatMap((f) => [...(f.lists || []), ...(f.branches || [])])
              ])
              .find((b) => b.type === 'kb');
          if (kbBr) state.activeBranchId = kbBr.id;
          state.activeKbArticleId = articleId;
          renderAll();
        },
        toggleSubtask: (taskId, subtaskId) => {
          const t = (srv.devTasks || []).find((x) => x.id === taskId);
          const st = t && (t.subtasks || []).find((s) => s.id === subtaskId);
          if (st) {
            st.done = !st.done;
            renderMainCanvas();
          }
        },
        showToast: (msg, type) => showToast(msg, type)
      });
      return;
    }

    if (!graph.allNodes[state.obsSelectedNodeId] && graph.nodes.length) {
      state.obsSelectedNodeId = graph.nodes[0].id;
    }
    if (state.obsPinnedNodeId && !graph.allNodes[state.obsPinnedNodeId]) {
      state.obsPinnedNodeId = null;
      state.obsIsolatePinned = false;
    }
    const selectedNode = graph.allNodes[state.obsSelectedNodeId] || graph.nodes[0];
    const pinnedNode = state.obsPinnedNodeId ? graph.allNodes[state.obsPinnedNodeId] : null;

    // Clearer Left Navigator (Wiki -> Tasks with collapsed subtasks -> Concepts & AI, with connection count badges & hover pin)
    const wikiArticles = (srv.knowledgeBase && srv.knowledgeBase.articles) || [];
    const wikiTreeHtml = wikiArticles
      .map((art) => {
        const col = art.categoryId === 'mechanics' ? OBS_TYPE_COLORS['kb-mech'] : OBS_TYPE_COLORS['kb-doc'];
        const deg = graph.degree[art.id] || 0;
        const isPinned = state.obsPinnedNodeId === art.id;
        return `
          <div class="obs-tree-item ${state.obsSelectedNodeId === art.id ? 'active' : ''} ${isPinned ? 'is-pinned' : ''}" data-obs-node="${esc(art.id)}" data-ctx="kb" data-ctx-id="${esc(art.id)}" title="${esc(art.title)} · ${deg} связей (2× клик — закрепить)">
            <span class="role-dot" style="background:${col}"></span>
            <span class="tree-label">${esc(art.title.split('—')[0].trim())}</span>
            ${deg ? `<span class="obs-tree-deg" title="${deg} связей">${deg}</span>` : ''}
            <button type="button" class="obs-tree-pin-btn" data-obs-pin-toggle="${esc(art.id)}" title="${isPinned ? 'Открепить связи' : 'Закрепить связи'}">${colorIconSvg('pin', 11, isPinned ? 'amber' : 'slate')}</button>
          </div>
        `;
      })
      .join('');

    const devTasks = srv.devTasks || [];
    const tasksTreeHtml = devTasks
      .map((t) => {
        const subs = t.subtasks || [];
        const active = state.obsSelectedNodeId === t.id;
        const isPinned = state.obsPinnedNodeId === t.id;
        const isExpanded = state.obsExpandedTasks.has(t.id);
        const deg = graph.degree[t.id] || 0;
        const doneSub = subs.filter((s) => s.done).length;
        return `
          <div>
            <div class="obs-tree-item ${active ? 'active' : ''} ${isPinned ? 'is-pinned' : ''}" data-obs-node="${esc(t.id)}" data-ctx="task" data-ctx-id="${esc(t.id)}" title="${esc(t.code)} ${esc(t.title)} · ${deg} связей">
              ${
                subs.length
                  ? `<button type="button" class="obs-sub-chevron" data-obs-toggle-task-subs="${esc(t.id)}" title="${isExpanded ? 'Свернуть подзадачи' : 'Развернуть подзадачи'}">${isExpanded ? '▾' : '▸'}</button>`
                  : `<span class="role-dot" style="background:${OBS_TYPE_COLORS.task}"></span>`
              }
              <span class="tree-label">${esc(t.code)} ${esc(t.title)}</span>
              ${subs.length ? `<span class="obs-tree-deg" title="Подзадачи">${doneSub}/${subs.length}</span>` : deg ? `<span class="obs-tree-deg" title="${deg} связей">${deg}</span>` : ''}
              <button type="button" class="obs-tree-pin-btn" data-obs-pin-toggle="${esc(t.id)}" title="${isPinned ? 'Открепить связи' : 'Закрепить связи'}">${colorIconSvg('pin', 11, isPinned ? 'amber' : 'slate')}</button>
            </div>
            ${
              subs.length && isExpanded
                ? `<div class="obs-subtasks-nest">
                    ${subs
                      .map(
                        (st) => `
                        <div class="obs-subtask-row ${st.done ? 'is-done' : ''}" data-obs-node="${esc(st.id)}" data-ctx="subtask" data-ctx-task-id="${esc(t.id)}" data-ctx-id="${esc(st.id)}">
                          <input type="checkbox" ${st.done ? 'checked' : ''} data-toggle-subtask="${esc(st.id)}" data-parent-task="${esc(t.id)}" style="accent-color:#7b68ee;margin:0" />
                          <span class="tree-label">${esc(st.code)} ${esc(st.title)}</span>
                        </div>
                      `
                      )
                      .join('')}
                  </div>`
                : ''
            }
          </div>
        `;
      })
      .join('');

    const conceptItems = srv.futureConcepts || [];
    const aiItems = (srv.aiTasks || []).slice(0, 5);
    const conceptAiHtml = [
      ...conceptItems.map((c) => {
        const deg = graph.degree[c.id] || 0;
        const isPinned = state.obsPinnedNodeId === c.id;
        return `
          <div class="obs-tree-item ${state.obsSelectedNodeId === c.id ? 'active' : ''} ${isPinned ? 'is-pinned' : ''}" data-obs-node="${esc(c.id)}">
            <span class="role-dot" style="background:${OBS_TYPE_COLORS.concept}"></span>
            <span class="tree-label">${esc(c.title)}</span>
            ${deg ? `<span class="obs-tree-deg">${deg}</span>` : ''}
            <button type="button" class="obs-tree-pin-btn" data-obs-pin-toggle="${esc(c.id)}" title="${isPinned ? 'Открепить' : 'Закрепить связи'}">${colorIconSvg('pin', 11, isPinned ? 'amber' : 'slate')}</button>
          </div>
        `;
      }),
      ...aiItems.map((ai) => {
        const deg = graph.degree[ai.id] || 0;
        const isPinned = state.obsPinnedNodeId === ai.id;
        return `
          <div class="obs-tree-item ${state.obsSelectedNodeId === ai.id ? 'active' : ''} ${isPinned ? 'is-pinned' : ''}" data-obs-node="${esc(ai.id)}">
            <span class="role-dot" style="background:${OBS_TYPE_COLORS.ai}"></span>
            <span class="tree-label">${esc(ai.code)} ${esc(ai.title)}</span>
            ${deg ? `<span class="obs-tree-deg">${deg}</span>` : ''}
            <button type="button" class="obs-tree-pin-btn" data-obs-pin-toggle="${esc(ai.id)}" title="${isPinned ? 'Открепить' : 'Закрепить связи'}">${colorIconSvg('pin', 11, isPinned ? 'amber' : 'slate')}</button>
          </div>
        `;
      })
    ].join('');

    // Center SVG Graph HTML
    const edgeColor = state.obsDarkCanvas ? 'rgba(180, 192, 218, 0.28)' : 'rgba(71, 85, 105, 0.32)';
    const labelColor = state.obsDarkCanvas ? '#dce2f0' : '#292d34';

    const edgesSvg = graph.edges
      .map((e, idx) => {
        const p1 = graph.positions[e.source];
        const p2 = graph.positions[e.target];
        if (!p1 || !p2) return '';
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2 - (state.obsMode === 'tree' ? 0 : 14);
        const pathD =
          state.obsMode === 'tree'
            ? `M${p1.x},${p1.y} C${mx},${p1.y} ${mx},${p2.y} ${p2.x},${p2.y}`
            : `M${p1.x},${p1.y} Q${mx},${my} ${p2.x},${p2.y}`;
        return `
          <g class="obs-edge" data-edge-src="${esc(e.source)}" data-edge-dst="${esc(e.target)}" data-edge-label="${esc(e.label)}" data-edge-idx="${idx}">
            <path class="obs-edge-hit" d="${pathD}" fill="none" stroke="transparent" stroke-width="12"/>
            <path class="obs-edge-line" d="${pathD}" fill="none" stroke="${edgeColor}" stroke-width="1.5"/>
            <text x="${mx.toFixed(1)}" y="${(my - 3).toFixed(1)}" text-anchor="middle" font-size="9.5" fill="#9ca6ba" class="obs-edge-label" style="opacity:0;pointer-events:none">${esc(e.label)}</text>
          </g>
        `;
      })
      .join('');

    const nodesSvg = graph.nodes
      .map((n) => {
        const p = graph.positions[n.id];
        if (!p) return '';
        const deg = graph.degree[n.id] || 0;
        const isLeaf = n.type === 'subtask';
        const r = isLeaf ? 6 : Math.min(15, 8.5 + deg * 1.1);
        const col = OBS_TYPE_COLORS[n.type] || '#7b68ee';
        const isSel = selectedNode && selectedNode.id === n.id;
        const isPinned = state.obsPinnedNodeId === n.id;
        const displayLabel = isLeaf && !isSel && !isPinned && state.obsZoom < 1.25 ? (n.shortCode || n.label) : n.label;
        const labelOpacity = isLeaf && !isSel && !isPinned && state.obsZoom < 1.25 ? 0.74 : 1;
        return `
          <g class="obs-node-group ${isSel ? 'is-selected' : ''} ${isPinned ? 'is-pinned' : ''}" data-obs-drag="${esc(n.id)}" data-obs-node="${esc(n.id)}" transform="translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})">
            <title>${esc(n.fullTitle)} (${deg} связей — клик или 2× клик для выбора связей)</title>
            <circle class="obs-pin-ring" r="${(r + 11).toFixed(1)}" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="4 3"/>
            <circle class="obs-sel-halo" r="${(r + 6).toFixed(1)}" fill="${col}"/>
            <circle class="obs-node-core" r="${r.toFixed(1)}" fill="${col}" stroke="rgba(0,0,0,0.4)" stroke-width="1.2"/>
            <text class="obs-node-label" y="${(r + 14).toFixed(1)}" text-anchor="middle" font-size="${isLeaf ? 10 : 12}" font-weight="550" fill="${labelColor}" opacity="${labelOpacity}" data-full-label="${esc(n.label)}" data-short-label="${esc(displayLabel)}" style="pointer-events:none">${esc(displayLabel)}</text>
          </g>
        `;
      })
      .join('');

    // Pinned Status Pill & Inspector Slot inside .obs-graph-stage
    const pinnedBannerHtml = buildObsidianPinnedHtml(graph);
    const inspectorHtml = buildObsidianInspectorHtml(srv, graph);

    const secWikiOpen = !state.obsCollapsedSections.has('wiki');
    const secTasksOpen = !state.obsCollapsedSections.has('tasks');
    const secConceptsOpen = !state.obsCollapsedSections.has('concepts');

    container.innerHTML = `
      <div id="obs-workspace" class="obs-workspace ${state.obsDarkCanvas ? '' : 'obs-light'} ${state.mobileObsTreeOpen ? 'mobile-obs-tree-open' : ''}">
        <aside class="obs-tree-pane">
          <div class="obs-tree-head">
            <div style="display:flex;align-items:center;gap:6px">
              <input id="obs-search-input" class="obs-search" type="search" placeholder="Найти узел..." value="${esc(state.obsSearch)}" style="flex:1;min-width:0" />
              <button type="button" class="cu-icon-btn obs-mobile-only-btn" id="obs-mobile-tree-close-btn" title="Закрыть навигатор" style="color:inherit;flex-shrink:0">${iconSvg('close', 14)}</button>
            </div>
            <div class="obs-layer-pills">
              <button type="button" class="obs-layer-pill ${state.obsLayer === 'all' ? 'active' : ''}" data-obs-layer="all">Все</button>
              <button type="button" class="obs-layer-pill ${state.obsLayer === 'wiki' ? 'active' : ''}" data-obs-layer="wiki">Вики</button>
              <button type="button" class="obs-layer-pill ${state.obsLayer === 'tasks' ? 'active' : ''}" data-obs-layer="tasks">Задачи</button>
              <button type="button" class="obs-layer-pill ${state.obsLayer === 'impact' ? 'active' : ''}" data-obs-layer="impact">Влияние</button>
            </div>
          </div>
          <div class="obs-tree-scroll">
            <div>
              <button type="button" class="obs-tree-section-head" data-obs-toggle-section="wiki">
                <span style="display:inline-flex;align-items:center;gap:5px">${secWikiOpen ? '▾' : '▸'} ${colorIconSvg('book', 12, 'sky')} База знаний и Вики</span>
                <span class="obs-tree-deg">${wikiArticles.length}</span>
              </button>
              ${secWikiOpen ? wikiTreeHtml : ''}
            </div>
            <div>
              <button type="button" class="obs-tree-section-head" data-obs-toggle-section="tasks">
                <span style="display:inline-flex;align-items:center;gap:5px">${secTasksOpen ? '▾' : '▸'} ${colorIconSvg('clipboard', 12, 'purple')} Задачи</span>
                <span class="obs-tree-deg">${devTasks.length}</span>
              </button>
              ${secTasksOpen ? tasksTreeHtml : ''}
            </div>
            <div>
              <button type="button" class="obs-tree-section-head" data-obs-toggle-section="concepts">
                <span style="display:inline-flex;align-items:center;gap:5px">${secConceptsOpen ? '▾' : '▸'} ${colorIconSvg('lightbulb', 12, 'amber')} Концепты и ИИ</span>
                <span class="obs-tree-deg">${conceptItems.length + aiItems.length}</span>
              </button>
              ${secConceptsOpen ? conceptAiHtml : ''}
            </div>
          </div>
        </aside>

        <section class="obs-graph-stage" id="obs-graph-stage">
          <div class="obs-floating-controls">
            <div class="obs-ctrl-pill obs-mobile-only-btn">
              <button type="button" class="obs-ctrl-btn obs-mobile-only-btn ${state.mobileObsTreeOpen ? 'active' : ''}" id="obs-mobile-tree-btn" data-obs-mobile-tree="1" title="Навигатор узлов">☰ Узлы</button>
            </div>
            <div class="obs-ctrl-pill">
              <button type="button" class="obs-ctrl-btn ${state.obsMode === 'graph' ? 'active' : ''}" data-obs-mode="graph">Вся карта</button>
              <button type="button" class="obs-ctrl-btn ${state.obsMode === 'focus' ? 'active' : ''}" data-obs-mode="focus" title="Показать только связи выбранного узла">Только связи</button>
              <button type="button" class="obs-ctrl-btn ${state.obsMode === 'tree' ? 'active' : ''}" data-obs-mode="tree">Древо путей</button>
              <span class="obs-ctrl-sep" aria-hidden="true"></span>
              <button type="button" class="obs-ctrl-btn ${state.obsShowSubtasks ? 'active' : ''}" id="obs-toggle-subtasks-btn" title="Показать или скрыть листья подзадач на графе">Подзадачи</button>
            </div>
            <div class="obs-ctrl-pill obs-theme-pill" role="group" aria-label="Тема карты связей">
              <button type="button" class="obs-ctrl-btn obs-theme-ico-btn ${!state.obsDarkCanvas ? 'active' : ''}" data-obs-theme="light" aria-label="Светлая тема" title="Светлая тема">
                ${iconSvg('sun', 13)}
              </button>
              <button type="button" class="obs-ctrl-btn obs-theme-ico-btn ${state.obsDarkCanvas ? 'active' : ''}" data-obs-theme="dark" aria-label="Тёмная тема" title="Тёмная тема">
                ${iconSvg('moon', 13)}
              </button>
            </div>
            <div class="obs-ctrl-pill">
              <button type="button" class="obs-ctrl-btn" data-obs-zoom="out" title="Отдалить">−</button>
              <button type="button" class="obs-ctrl-btn" data-obs-zoom="reset" title="Сбросить масштаб">↺</button>
              <button type="button" class="obs-ctrl-btn" data-obs-zoom="in" title="Приблизить">+</button>
              <button type="button" class="obs-ctrl-btn ${state.obsInspectorOpen ? 'active' : ''}" id="toggle-obs-inspector-btn" title="Инспектор узла">Инспектор</button>
            </div>
          </div>

          <svg id="obs-svg" class="obs-svg" viewBox="0 0 960 700" preserveAspectRatio="xMidYMid meet" style="touch-action:none">
            <g id="obs-viewport" transform="translate(${state.obsPanX}, ${state.obsPanY}) scale(${state.obsZoom})">
              ${edgesSvg}
              ${nodesSvg}
            </g>
          </svg>

          <div id="obs-inspector-slot">${inspectorHtml}</div>

          <div class="obs-bottom-stack">
            <div id="obs-pinned-slot">${pinnedBannerHtml}</div>
            <div class="obs-micro-hint">Клик по узлу или линии — выбрать связи · Клик по фону — сброс</div>
            <div class="obs-legend">
              <span class="obs-legend-item"><span class="role-dot" style="background:#10b981"></span>Механики</span>
              <span class="obs-legend-item"><span class="role-dot" style="background:#f59e0b"></span>Ивенты/БЗ</span>
              <span class="obs-legend-item"><span class="role-dot" style="background:#7b68ee"></span>Задачи</span>
              ${state.obsShowSubtasks ? `<span class="obs-legend-item"><span class="role-dot" style="background:#818cf8"></span>Подзадачи</span>` : ''}
              <span class="obs-legend-item"><span class="role-dot" style="background:#ec4899"></span>Концепты</span>
              <span class="obs-legend-item"><span class="role-dot" style="background:#38bdf8"></span>ИИ</span>
            </div>
          </div>
        </section>
      </div>
    `;

    const nextTreeEl = container ? container.querySelector('.obs-tree-scroll') : null;
    if (nextTreeEl && prevTreeScroll) nextTreeEl.scrollTop = prevTreeScroll;
    applyObsidianFocusState();
  }

  function applyObsidianFocusState() {
    const svg = document.getElementById('obs-svg');
    if (!svg || !currentObsGraphCache) return;

    // 1. Pinned single edge focus: keep ONLY this link + its 2 endpoint nodes bright
    if (state.obsPinnedEdge) {
      const pe = state.obsPinnedEdge;
      const endNodes = new Set([pe.source, pe.target]);
      svg.querySelectorAll('.obs-node-group').forEach((g) => {
        const id = g.getAttribute('data-obs-node');
        const isEnd = endNodes.has(id);
        g.classList.toggle('obs-hidden-node', !isEnd && state.obsIsolatePinned);
        g.classList.toggle('obs-deep-dimmed', !isEnd && !state.obsIsolatePinned);
        g.classList.remove('obs-dimmed');
        const t = g.querySelector('.obs-node-label');
        if (t) {
          if (isEnd && t.dataset.fullLabel) t.textContent = t.dataset.fullLabel;
          else if (t.dataset.shortLabel) t.textContent = t.dataset.shortLabel;
        }
      });
      svg.querySelectorAll('.obs-edge').forEach((g) => {
        const s = g.getAttribute('data-edge-src');
        const d = g.getAttribute('data-edge-dst');
        const isMatch = (s === pe.source && d === pe.target) || (s === pe.target && d === pe.source);
        g.classList.toggle('obs-hidden-node', !isMatch && state.obsIsolatePinned);
        g.classList.toggle('obs-deep-dimmed', !isMatch && !state.obsIsolatePinned);
        g.classList.remove('obs-dimmed');
        const lbl = g.querySelector('.obs-edge-label');
        const path = g.querySelector('.obs-edge-line');
        if (lbl) lbl.style.opacity = isMatch ? '1' : '0';
        if (path) {
          path.setAttribute('stroke-width', isMatch ? '2.8' : '1.5');
          if (isMatch) path.style.stroke = '#9f90ff';
          else path.style.stroke = '';
        }
      });
      return;
    }

    // 2. Pinned node/task branch takes priority over hover so clicked connections stay preserved when moving cursor away
    const focusId = state.obsPinnedNodeId || state.obsHoveredNodeId;
    const isPinActive = Boolean(state.obsPinnedNodeId && focusId === state.obsPinnedNodeId);

    if (!focusId) {
      svg.querySelectorAll('.obs-node-group, .obs-edge').forEach((el) => {
        el.classList.remove('obs-dimmed', 'obs-deep-dimmed', 'obs-hidden-node');
      });
      svg.querySelectorAll('.obs-node-label').forEach((t) => {
        if (t.dataset.shortLabel) t.textContent = t.dataset.shortLabel;
      });
      svg.querySelectorAll('.obs-edge-label').forEach((el) => { el.style.opacity = '0'; });
      svg.querySelectorAll('.obs-edge .obs-edge-line').forEach((p) => { p.setAttribute('stroke-width', '1.5'); p.style.stroke = ''; });
      return;
    }

    const neighbors = new Set([focusId]);
    for (const e of currentObsGraphCache.edges) {
      if (e.source === focusId) neighbors.add(e.target);
      if (e.target === focusId) neighbors.add(e.source);
    }

    svg.querySelectorAll('.obs-node-group').forEach((g) => {
      const id = g.getAttribute('data-obs-node');
      const isRel = neighbors.has(id);
      g.classList.toggle('obs-hidden-node', !isRel && isPinActive && state.obsIsolatePinned);
      g.classList.toggle('obs-deep-dimmed', !isRel && isPinActive && !state.obsIsolatePinned);
      g.classList.toggle('obs-dimmed', !isRel && !isPinActive);
      const t = g.querySelector('.obs-node-label');
      if (t) {
        if ((id === focusId || isRel) && t.dataset.fullLabel) t.textContent = t.dataset.fullLabel;
        else if (t.dataset.shortLabel) t.textContent = t.dataset.shortLabel;
      }
    });
    svg.querySelectorAll('.obs-edge').forEach((g) => {
      const s = g.getAttribute('data-edge-src');
      const d = g.getAttribute('data-edge-dst');
      const connected = s === focusId || d === focusId;
      g.classList.toggle('obs-hidden-node', !connected && isPinActive && state.obsIsolatePinned);
      g.classList.toggle('obs-deep-dimmed', !connected && isPinActive && !state.obsIsolatePinned);
      g.classList.toggle('obs-dimmed', !connected && !isPinActive);
      const lbl = g.querySelector('.obs-edge-label');
      const path = g.querySelector('.obs-edge-line');
      if (lbl) lbl.style.opacity = connected ? '1' : '0';
      if (path) {
        path.setAttribute('stroke-width', connected ? '2.5' : '1.5');
        path.style.stroke = connected && isPinActive ? '#9f90ff' : '';
      }
    });
  }

  function applyObsidianHoverFocus(nodeId) {
    state.obsHoveredNodeId = nodeId || null;
    applyObsidianFocusState();
  }

  // =========================================================================
  // View A: Hub Laconio Board View + Grouped List View
  // =========================================================================

  function getFilteredDevTasks(loc) {
    const srv = getActiveServer();
    let tasks = (srv.devTasks || []).slice();
    if (loc.branch.filterTag === 'mcp') {
      tasks = tasks.filter((t) => t.source === 'mcp');
    } else if (loc.folder === null) {
      // Direct folderless List under Space shows tasks assigned to that specific List
      tasks = tasks.filter((t) => t.listId === loc.branch.id || t.branchId === loc.branch.id);
    } else if (loc.branch.spaceFilter) {
      tasks = tasks.filter((t) => t.spaceId === loc.branch.spaceFilter);
    } else {
      tasks = tasks.filter((t) => t.spaceId === loc.space.id);
    }

    if (state.devFilter === 'mcp') tasks = tasks.filter((t) => t.source === 'mcp');
    else if (state.devFilter === 'ai_review') tasks = tasks.filter((t) => t.status === 'ai_review');

    const q = state.globalSearch.trim().toLowerCase();
    if (q) {
      tasks = tasks.filter(
        (t) => t.title.toLowerCase().includes(q) || t.code.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q)
      );
    }
    return tasks;
  }

  function renderDevTasksView(container, loc, branchAccess) {
    const editable = canEdit(branchAccess);
    const role = getRole(state.activeRoleId);
    const tasks = getFilteredDevTasks(loc);

    const readonlyStrip = !editable
      ? `<div class="readonly-strip"><span>Режим «${ACCESS_LABELS[branchAccess]}» для роли «${esc(role.name)}» — редактирование и одобрение задач отключены.</span><button type="button" class="btn btn-xs" data-open-perms="branch" data-space-id="${esc(loc.space.id)}" data-folder-id="${esc(loc.folder ? loc.folder.id : '')}" data-branch-id="${esc(loc.branch.id)}">Права</button></div>`
      : '';

    if (state.devViewMode === 'list') {
      container.innerHTML = `${readonlyStrip}${renderCrmLaconioListHtml(tasks, branchAccess, editable)}`;
      return;
    }

    const colsHtml = STATUS_COLUMNS.map((col) => {
      const colTasks = tasks.filter((t) => t.status === col.id);
      const cardsHtml = colTasks.length
        ? colTasks.map((t) => renderBoardCardHtml(t, branchAccess)).join('')
        : `<div style="padding:18px 8px;text-align:center;font-size:11.5px;color:var(--text-muted)">Нет задач</div>`;

      return `
        <section class="cu-column" style="--col-color:${col.color}">
          <div class="cu-col-header">
            <div class="cu-col-top">
              <div class="cu-col-title-wrap">
                <span class="cu-col-dot" style="background:${col.color}"></span>
                <span class="cu-col-title">${esc(t(`status.${col.id}`))}</span>
                <span class="cu-col-count">${colTasks.length}</span>
              </div>
              ${editable ? `<button type="button" class="cu-icon-btn" data-inline-new-task="${esc(col.id)}" title="${esc(t('view.addTask'))}" aria-label="${esc(t('view.addTask'))}">${iconSvg('plus', 13)}</button>` : ''}
            </div>
            ${col.subtitle ? `<div class="cu-col-sub">${esc(t('status.aiReviewSub'))}</div>` : ''}
          </div>
          <div class="cu-cards">${cardsHtml}</div>
        </section>
      `;
    }).join('');

    container.innerHTML = `${readonlyStrip}<div class="cu-board">${colsHtml}</div>`;
  }

  function getTodayIsoLocal() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatTaskDueBadgeHtml(task) {
    if (!task || !task.dueDate) return '';
    const raw = String(task.dueDate).trim();
    if (!raw) return '';
    const todayIso = getTodayIsoLocal();
    const isOverdue = task.status !== 'done' && raw < todayIso;
    const isDueToday = task.status !== 'done' && raw === todayIso;
    let label = raw;
    if (raw === todayIso) {
      label = 'Сегодня';
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const parts = raw.split('-');
      label = `${parts[2]}.${parts[1]}`;
    }
    return `<span class="task-due-badge ${isOverdue ? 'overdue' : isDueToday ? 'due-soon' : ''}" title="Срок: ${esc(raw)}">${iconSvg('calendar', 10)} ${esc(label)}</span>`;
  }

  function renderTaskTagsHtml(task, maxCount) {
    const rawTags = Array.isArray(task && task.tags) ? task.tags.map((x) => String(x || '').trim()).filter(Boolean) : [];
    if (!rawTags.length) return '';
    const visible = typeof maxCount === 'number' && maxCount > 0 ? rawTags.slice(0, maxCount) : rawTags;
    const extra = rawTags.length - visible.length;
    return `
      <div class="task-tags-row">
        ${visible.map((tg) => `<span class="task-tag-pill">#${esc(tg)}</span>`).join('')}
        ${extra > 0 ? `<span class="task-tag-pill task-tag-pill-more" title="${esc(rawTags.slice(visible.length).map((tg) => `#${tg}`).join(', '))}">+${extra}</span>` : ''}
      </div>
    `;
  }

  function renderBoardCardHtml(task, branchAccess) {
    const srv = getActiveServer();
    const taskAccess = getEffectiveAccess(task, state.activeRoleId);
    const effectiveEdit = canEdit(branchAccess) && canEdit(taskAccess);
    const canApprove = effectiveEdit && hasRolePerm(state.activeRoleId, 'approveAiTasks');
    const assignee = getUser(task.assigneeId);
    const isAiReview = task.status === 'ai_review' && task.aiProposal;

    const firstKbId = (task.linkedKbIds || [])[0];
    const firstKb = firstKbId ? ((srv.knowledgeBase && srv.knowledgeBase.articles) || []).find((a) => a.id === firstKbId) : null;
    const kbShort = firstKb ? firstKb.title.split('—')[0].trim() : '';
    const subTotal = (task.subtasks || []).length;
    const subDone = (task.subtasks || []).filter((s) => s.done).length;
    const dueHtml = formatTaskDueBadgeHtml(task);
    const tagsHtml = renderTaskTagsHtml(task, 2);

    if (isAiReview) {
      const mClass = getModelClass(task.aiProposal.agentModel);
      return `
        <article class="cu-card is-ai-review ${task._fresh ? 'highlight-fresh' : ''}" data-open-task="${esc(task.id)}" data-ctx="task" data-ctx-id="${esc(task.id)}">
          <div class="cu-card-top">
            <div class="cu-code-group">
              <span class="cu-task-code">${esc(task.code)}</span>
              ${task.source === 'mcp' ? `<span class="mcp-chip">MCP</span>` : ''}
            </div>
            <span class="model-badge ${mClass}" title="${esc(task.aiProposal.agentModel)}">${esc(shortModelLabel(task.aiProposal.agentModel))}</span>
          </div>
          <h3 class="cu-card-title">${esc(task.title)}</h3>
          ${dueHtml || tagsHtml ? `<div class="cu-card-badges-row">${dueHtml}${tagsHtml}</div>` : ''}
          <p class="cu-ai-summary">${esc(task.aiProposal.summary)}</p>
          <div class="cu-diff-line" title="${esc(task.aiProposal.repoDiffSummary)}">${esc(task.aiProposal.repoDiffSummary)}</div>
          <div class="cu-approval-row" data-stop-card-click="1">
            <button type="button" class="btn btn-success-soft" data-approve-task="${esc(task.id)}" ${canApprove ? '' : 'disabled title="Нужно право Одобрение задач от ИИ"'}>${esc(t('action.approve'))}</button>
            <button type="button" class="btn btn-ghost" data-reject-task="${esc(task.id)}" ${canApprove ? '' : 'disabled'}>${esc(t('action.rework'))}</button>
          </div>
        </article>
      `;
    }

    return `
      <article class="cu-card ${task._fresh ? 'highlight-fresh' : ''}" data-open-task="${esc(task.id)}" data-ctx="task" data-ctx-id="${esc(task.id)}">
        <div class="cu-card-top">
          <div class="cu-code-group">
            <span class="cu-task-code">${esc(task.code)}</span>
            ${task.source === 'mcp' ? `<span class="mcp-chip">MCP</span>` : ''}
          </div>
          ${priorityFlagHtml(task.priority, false)}
        </div>
        <h3 class="cu-card-title">${esc(task.title)}</h3>
        ${dueHtml || tagsHtml ? `<div class="cu-card-badges-row">${dueHtml}${tagsHtml}</div>` : ''}
        <div class="cu-card-footer">
          ${firstKb ? `<button type="button" class="kb-link-quiet" data-open-kb="${esc(firstKb.id)}" data-stop-card-click="1" title="${esc(firstKb.title)}">${iconSvg('book', 11)} ${esc(kbShort)}</button>` : `<span></span>`}
          <div class="cu-card-meta">
            ${subTotal ? `<span title="Подзадачи" style="display:inline-flex;align-items:center;gap:3px">${colorIconSvg('check-square', 11, 'emerald')} ${subDone}/${subTotal}</span>` : ''}
            ${(task.comments || []).length ? `<span>${iconSvg('message', 11)} ${task.comments.length}</span>` : ''}
            ${renderAvatarCircleHtml(assignee, { sm: true, styleExtra: 'cursor:pointer', attrs: assignee.id ? `data-user-hover="${esc(assignee.id)}" data-stop-card-click="1" title="${esc(assignee.name)}"` : `title="${esc(assignee.name)}"` })}
          </div>
        </div>
      </article>
    `;
  }

  function renderCrmLaconioListHtml(tasks, branchAccess, editable) {
    const srv = getActiveServer();
    const groupsHtml = LIST_STATUS_ORDER.map((statusId) => {
      const col = STATUS_COLUMNS.find((c) => c.id === statusId);
      const groupTasks = tasks.filter((t) => t.status === statusId);
      const collapsed = state.collapsedListGroups.has(statusId);

      const rowsHtml = groupTasks.length
        ? groupTasks
            .map((t) => {
              const assignee = getUser(t.assigneeId);
              const taskAccess = getEffectiveAccess(t, state.activeRoleId);
              const effectiveEdit = canEdit(branchAccess) && canEdit(taskAccess);
    const canApprove = effectiveEdit && hasRolePerm(state.activeRoleId, 'approveAiTasks');
              const firstKbId = (t.linkedKbIds || [])[0];
              const firstKb = firstKbId ? ((srv.knowledgeBase && srv.knowledgeBase.articles) || []).find((a) => a.id === firstKbId) : null;
              const actionsCell =
                t.status === 'ai_review'
                  ? `<div style="display:flex;gap:5px" data-stop-card-click="1"><button type="button" class="btn btn-xs btn-success-soft" data-approve-task="${esc(t.id)}" ${effectiveEdit ? '' : 'disabled'}>Одобрить</button><button type="button" class="btn btn-xs btn-ghost" data-reject-task="${esc(t.id)}" ${effectiveEdit ? '' : 'disabled'}>Доработать</button></div>`
                  : `<span style="font-size:11.5px;color:var(--text-muted)">${(t.comments || []).length} комм.</span>`;

              const subList = t.subtasks || [];
              const subExpanded = state.expandedListTaskIds.has(t.id);
              const subToggleBtn = subList.length
                ? `<button type="button" class="btn btn-xs btn-ghost" style="padding:1px 5px;font-size:10.5px" data-toggle-list-subtasks="${esc(t.id)}" data-stop-card-click="1" title="Показать подзадачи">${subExpanded ? '▾' : '▸'} ${colorIconSvg('check-square', 10, 'emerald')} ${subList.filter((s) => s.done).length}/${subList.length}</button>`
                : '';
              const subRowsHtml =
                subList.length && subExpanded
                  ? `<tr><td colspan="6" style="padding:0"><div class="cu-list-subtasks-row">${subList
                      .map(
                        (st) => `
                        <label class="cu-list-subtask-item" data-ctx="subtask" data-ctx-task-id="${esc(t.id)}" data-ctx-id="${esc(st.id)}" style="cursor:pointer">
                          <input type="checkbox" ${st.done ? 'checked' : ''} data-toggle-subtask="${esc(st.id)}" data-parent-task="${esc(t.id)}" style="accent-color:var(--cu-purple)" />
                          <span class="cu-task-code">${esc(st.code)}</span>
                          <span style="${st.done ? 'text-decoration:line-through;opacity:0.6' : ''}">${esc(st.title)}</span>
                        </label>
                      `
                      )
                      .join('')}</div></td></tr>`
                  : '';

              return `
                <tr class="cu-list-row" data-open-task="${esc(t.id)}" data-ctx="task" data-ctx-id="${esc(t.id)}">
                  <td><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span class="cu-task-code">${esc(t.code)}</span><span style="font-weight:600;color:var(--text-primary)">${esc(t.title)}</span>${formatTaskDueBadgeHtml(t)}${renderTaskTagsHtml(t, 2)}${subToggleBtn}</div></td>
                  <td>${t.source === 'mcp' ? `<span class="mcp-chip">MCP</span>` : `<span style="font-size:11.5px;color:var(--text-muted)">Человек</span>`}</td>
                  <td><div style="display:inline-flex;align-items:center;gap:6px;cursor:pointer" data-user-hover="${esc(assignee.id)}" data-stop-card-click="1">${renderAvatarCircleHtml(assignee, { sm: true })}<span style="font-size:12px;color:var(--text-secondary)">${esc(assignee.name.split(' ')[0])}</span></div></td>
                  <td>${priorityFlagHtml(t.priority, true)}</td>
                  <td data-stop-card-click="1">${firstKb ? `<button type="button" class="kb-link-quiet" style="max-width:140px" data-open-kb="${esc(firstKb.id)}">${iconSvg('book', 11)} ${esc(firstKb.title.split('—')[0].trim())}</button>` : `<span style="color:var(--text-muted)">—</span>`}</td>
                  <td>${actionsCell}</td>
                </tr>
                ${subRowsHtml}
              `;
            })
            .join('')
        : `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:14px">Нет задач в этом статусе</td></tr>`;

      return `
        <section class="cu-list-group">
          <div class="cu-list-group-header" data-toggle-list-group="${esc(statusId)}">
            <div style="display:flex;align-items:center;gap:9px">
              <span class="tree-chevron ${collapsed ? 'collapsed' : ''}">${iconSvg('chevron', 12)}</span>
              <span class="cu-status-badge" style="background:${col.color}">${esc(col.title)}</span>
              <span class="cu-col-count">${groupTasks.length}</span>
              ${col.subtitle ? `<span class="cu-col-sub">· ${esc(col.subtitle)}</span>` : ''}
            </div>
          </div>
          ${
            collapsed
              ? ''
              : `<div class="cu-list-wrap"><table class="cu-list-table"><thead><tr><th style="width:38%">Задача</th><th>Источник</th><th>Ответственный</th><th>Приоритет</th><th>База знаний</th><th>Действия</th></tr></thead><tbody>${rowsHtml}</tbody></table></div><div class="cu-list-add-row"><button type="button" class="btn btn-ghost btn-xs" data-inline-new-task="${esc(statusId)}" ${editable ? '' : 'disabled'}>${iconSvg('plus', 12)} Добавить задачу</button></div>`
          }
        </section>
      `;
    }).join('');

    return `<div class="cu-list-view">${groupsHtml}</div>`;
  }

  // =========================================================================
  // View B: AI Sandbox, View C: Docs, View D: Chat
  // =========================================================================

  function renderAiBoardView(container) {
    const srv = getActiveServer();
    const allAi = srv.aiTasks || [];
    const topics = Array.from(new Set(allAi.map((t) => t.topic)));
    let filtered = allAi.slice();
    if (state.aiTopicFilter !== 'all') filtered = filtered.filter((t) => t.topic === state.aiTopicFilter);
    if (state.aiModelFilter !== 'all') {
      filtered = filtered.filter((t) => String(t.agentModel || '').toLowerCase().includes(state.aiModelFilter.toLowerCase()));
    }

    const doneCnt = allAi.filter((t) => t.status === 'completed').length;
    const runCnt = allAi.filter((t) => t.status === 'running').length;
    const queueCnt = allAi.filter((t) => t.status === 'queued').length;
    const visibleTopics = state.aiTopicFilter === 'all' ? topics : topics.filter((tp) => tp === state.aiTopicFilter);

    const sectionsHtml = visibleTopics
      .map((topic) => {
        const topicTasks = filtered.filter((t) => t.topic === topic);
        if (!topicTasks.length) return '';
        const cardsHtml = topicTasks
          .map((t) => {
            const mClass = getModelClass(t.agentModel);
            const statusText = t.status === 'completed' ? 'Выполнено' : t.status === 'running' ? 'В работе' : 'В очереди';
            const kbArt = ((srv.knowledgeBase && srv.knowledgeBase.articles) || []).find((a) => a.title === t.kbUpdatedTitle);
            return `
              <article class="ai-task-card ${t._fresh ? 'highlight-fresh' : ''}">
                <div class="cu-card-top">
                  <div class="cu-code-group"><span class="cu-task-code">${esc(t.code)}</span><span class="model-badge ${mClass}">${esc(t.agentModel)}</span></div>
                  <span class="ai-status-${esc(t.status)}" style="font-size:11px;font-weight:600">${statusText} · ${esc(t.duration)}</span>
                </div>
                <h3 class="cu-card-title">${esc(t.title)}</h3>
                <p class="cu-ai-summary">${esc(t.summary)}</p>
                <div class="cu-card-footer">
                  <div style="display:flex;align-items:center;gap:8px;min-width:0">
                    ${t.repoCommit ? `<span class="commit-pill">#${esc(t.repoCommit)}</span>` : ''}
                    ${kbArt ? `<button type="button" class="kb-link-quiet" style="max-width:155px" data-open-kb="${esc(kbArt.id)}">${iconSvg('book', 11)} ${esc(kbArt.title.split('—')[0].trim())}</button>` : ''}
                  </div>
                  ${t.linkedDevTaskCode ? `<button type="button" class="kb-link-quiet" style="color:var(--cu-purple-text);font-weight:600" data-jump-task-code="${esc(t.linkedDevTaskCode)}">→ ${esc(t.linkedDevTaskCode)}</button>` : ''}
                </div>
              </article>
            `;
          })
          .join('');
        return `<section class="ai-topic-section"><div class="ai-topic-header"><span>${esc(topic)}</span><span style="color:var(--text-muted);font-weight:500">${topicTasks.length}</span></div><div class="ai-cards-grid">${cardsHtml}</div></section>`;
      })
      .join('');

    container.innerHTML = `
      <div class="ai-inline-stats">
        <span>Изолировано для «${esc(srv.shortName)}» · <strong>${allAi.length} задач</strong> · ${doneCnt} готово · ${runCnt} в работе · ${queueCnt} в очереди</span>
        <div class="cu-filter-group">
          <button type="button" class="cu-filter-btn ${state.aiTopicFilter === 'all' ? 'active' : ''}" data-ai-topic="all">Все темы</button>
          ${topics.map((tp) => `<button type="button" class="cu-filter-btn ${state.aiTopicFilter === tp ? 'active' : ''}" data-ai-topic="${esc(tp)}">${esc(tp)}</button>`).join('')}
        </div>
      </div>
      ${sectionsHtml || '<div style="padding:36px;text-align:center;color:var(--text-muted)">Нет AI-задач по фильтру.</div>'}
    `;
  }

  function buildKbContext(loc, access) {
    const srv = getActiveServer();
    return {
      server: srv,
      state,
      loc,
      roles: getSortedRoles(),
      users: state.users || [],
      activeRoleId: state.activeRoleId,
      currentUser: getCurrentSimUser(),
      branchAccess: access || 'edit',
      globalSearch: state.globalSearch || '',
      iconSvg,
      esc,
      showToast,
      persist: () => saveAccountWorkspaceSnapshot(),
      renderAll,
      openKbArticle,
      openTask: openTaskDetailModal,
      runScenario: runAgentScenario,
      switchRole: (roleId) => {
        state.activeRoleId = roleId;
        renderAll();
      },
      shareToChat: (art) => {
        addTeamChatMessage(`Делюсь статьёй БЗ: **${art.title}**`, true);
        showToast(`Ссылка на «${art.title}» отправлена в чат`, 'success');
      },
      openInGraph: (artId) => {
        state.obsSelectedNodeId = artId;
        state.obsInspectorOpen = true;
        state.specialView = 'obsidian-graph';
        renderAll();
      }
    };
  }

  function renderKbView(container, loc, access) {
    if (window.LaconioKnowledgeBase && typeof window.LaconioKnowledgeBase.render === 'function') {
      window.LaconioKnowledgeBase.render(container, buildKbContext(loc, access));
      return;
    }
    const srv = getActiveServer();
    const kb = srv.knowledgeBase || { categories: [], articles: [] };
    const categories = kb.categories || [];
    const articles = kb.articles || [];
    const q = state.globalSearch.trim().toLowerCase();

    const filteredArticles = articles.filter((a) => {
      if (state.kbCategoryFilter !== 'all' && a.categoryId !== state.kbCategoryFilter) return false;
      if (!q) return true;
      return a.title.toLowerCase().includes(q) || (a.summary || '').toLowerCase().includes(q);
    });

    let activeArticle = articles.find((a) => a.id === state.activeKbArticleId) || filteredArticles[0] || articles[0];
    if (activeArticle) state.activeKbArticleId = activeArticle.id;

    const catsHtml = `
      <button type="button" class="cu-docs-cat ${state.kbCategoryFilter === 'all' ? 'active' : ''}" data-kb-cat="all"><span>Все страницы</span><span style="color:var(--text-muted)">${articles.length}</span></button>
      ${categories.map((cat) => `<button type="button" class="cu-docs-cat ${state.kbCategoryFilter === cat.id ? 'active' : ''}" data-kb-cat="${esc(cat.id)}"><span>${esc(cat.name)}</span><span style="color:var(--text-muted)">${articles.filter((a) => a.categoryId === cat.id).length}</span></button>`).join('')}
    `;

    const listHtml = filteredArticles.length
      ? filteredArticles
          .map((art) => `<button type="button" class="cu-doc-item ${activeArticle && art.id === activeArticle.id ? 'active' : ''}" data-select-kb="${esc(art.id)}" data-ctx="kb" data-ctx-id="${esc(art.id)}"><div class="cu-doc-item-title">${esc(art.title)}</div><div class="cu-doc-item-meta"><span>${esc(art.updatedAt)}</span>${art._justUpdated ? `<span class="badge-updated-live">Обновлено</span>` : ''}</div></button>`)
          .join('')
      : `<div style="padding:10px 4px;font-size:12px;color:var(--text-muted)">Ничего не найдено</div>`;

    container.innerHTML = `
      <div class="cu-docs-layout">
        <aside class="cu-docs-outline">
          <div class="cu-section-label" style="padding:2px 6px">База знаний · ${esc(srv.shortName)}</div>
          <div style="display:flex;flex-direction:column;gap:2px">${catsHtml}</div>
          <div class="cu-docs-list">${listHtml}</div>
        </aside>
        <article class="cu-doc-page">${activeArticle ? renderKbArticleHtml(activeArticle) : '<p>Выберите страницу.</p>'}</article>
      </div>
    `;
  }

  function renderKbArticleHtml(art) {
    const srv = getActiveServer();
    const kb = srv.knowledgeBase || { categories: [], articles: [] };
    const cat = (kb.categories || []).find((c) => c.id === art.categoryId);

    const metaHtml = art.meta
      ? `<div class="event-meta-grid"><div><div class="event-meta-label">Срок проведения</div><div class="event-meta-value">${esc(art.meta.dates)}</div></div><div><div class="event-meta-label">Количество игроков</div><div class="event-meta-value">${esc(art.meta.playersCount)}</div></div><div><div class="event-meta-label">Зачем нужен был ивент</div><div class="event-meta-value">${esc(art.meta.goal)}</div></div><div><div class="event-meta-label">Итоги и выводы</div><div class="event-meta-value">${esc(art.meta.outcome)}</div></div></div>`
      : '';

    let recipeHtml = '';
    if (art.recipeTable && art.recipeTable.rows) {
      const headers = art.recipeTable.headers.map((h) => `<th>${esc(h)}</th>`).join('');
      const rows = art.recipeTable.rows
        .map((row) => {
          const rowClass = row.updatedByAi ? 'row-updated-by-ai' : row.flagged ? 'row-unfair' : '';
          const cells = row.cells
            .map((cell, idx) => {
              if (row.updatedByAi && row._previousCells && row._previousCells[idx] !== cell) {
                const badge = idx === row.cells.length - 1 ? `<span class="badge-updated-live" style="margin-left:6px">Обновлено агентом</span>` : '';
                return `<td><span class="old-val-strike">${esc(row._previousCells[idx])}</span><span class="new-val-green">${esc(cell)}</span>${badge}</td>`;
              }
              if (row.flagged && idx === row.cells.length - 1) return `<td><span style="color:var(--cu-red-text);font-weight:600">${esc(cell)}</span></td>`;
              return `<td>${esc(cell)}</td>`;
            })
            .join('');
          return `<tr class="${rowClass}">${cells}</tr>`;
        })
        .join('');
      const matchingScen = (srv.agentDemoScenarios || []).find(
        (s) => s.mutations && s.mutations.kbUpdate && s.mutations.kbUpdate.articleId === art.id && s.mutations.kbUpdate.recipeRowId
      );
      recipeHtml = `<section class="kb-section"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3>Таблица параметров и рецептов (живой синк)</h3>${matchingScen && !srv._executedScenarios.has(matchingScen.id) ? `<button type="button" class="btn btn-xs btn-primary" data-run-scenario="${esc(matchingScen.id)}">✦ Поправить через ИИ</button>` : ''}</div><div class="kb-table-wrap"><table class="kb-table"><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table></div></section>`;
    }

    const materialsHtml = art.materials && art.materials.length
      ? `<section class="kb-section"><h3>Материалы и компоненты</h3><div class="kb-two-col-list">${art.materials.map((m) => `<div><div style="font-size:13px;font-weight:600;color:var(--text-primary)">${esc(m.name)} <span style="color:var(--text-muted);font-weight:500">· ${esc(m.tier)}</span></div><div style="font-size:12px;color:var(--text-secondary)">${esc(m.source)} — ${esc(m.note)}</div></div>`).join('')}</div></section>`
      : '';
    const stationsHtml = art.stations && art.stations.length
      ? `<section class="kb-section"><h3>Станции и модули</h3><div class="kb-two-col-list">${art.stations.map((st) => `<div><div style="font-size:13px;font-weight:600;color:var(--text-primary)">${esc(st.name)} <span style="color:var(--text-muted);font-weight:500">· ${esc(st.power)}</span></div><div style="font-size:12px;color:var(--text-secondary)">${esc(st.role)}</div></div>`).join('')}</div></section>`
      : '';
    const timelineHtml = art.timeline && art.timeline.length
      ? `<section class="kb-section"><h3>Хроника</h3><div style="display:flex;flex-direction:column;gap:9px;border-left:2px solid var(--border-card);padding-left:14px">${art.timeline.map((tl) => `<div><div style="font-size:12px;font-weight:600;color:var(--cu-purple-text)">${esc(tl.day)}</div><div style="font-size:13px;color:var(--text-secondary)">${esc(tl.text)}</div></div>`).join('')}</div></section>`
      : '';
    const painPointsHtml = art.painPoints && art.painPoints.length
      ? `<section class="kb-section"><h3>История проблем комьюнити</h3><div style="display:flex;flex-direction:column;gap:11px">${art.painPoints.map((pp) => `<div style="border-left:2.5px solid ${pp.severity === 'high' ? '#ef4444' : pp.severity === 'medium' ? '#f59e0b' : '#3b82f6'};padding-left:12px"><div style="font-size:13px;font-weight:600;color:var(--text-primary)">${esc(pp.title)} <span style="font-size:11.5px;color:var(--text-muted);font-weight:500">· ${esc(pp.status)}</span></div><div style="font-size:12.5px;color:var(--text-secondary)">${esc(pp.context)}</div></div>`).join('')}</div></section>`
      : '';
    const sectionsHtml = (art.sections || []).map((sec) => `<section class="kb-section"><h3>${esc(sec.heading)}</h3><p>${esc(sec.body)}</p></section>`).join('');

    const aiLinksHtml = art.aiContextLinks && art.aiContextLinks.length
      ? `<section class="kb-section"><div class="cu-ai-callout"><div class="cu-ai-callout-title"><span class="cu-sparkle-grad">✦</span> Контекст и связи для ИИ-агентов</div>${art.aiContextLinks.map((lnk) => {
          const targetArt = (kb.articles || []).find((a) => a.id === lnk.targetArticleId);
          const isSelf = lnk.targetArticleId === art.id;
          const scenMatch = (srv.agentDemoScenarios || []).find((s) =>
            lnk.futureFeature.toLowerCase().includes('пушка') ? s.id === 'sc-cannon-design' : lnk.futureFeature.toLowerCase().includes('алкоголь') ? s.id === 'sc-alcohol-cooking' : false
          );
          return `<div class="ai-link-row"><div><div style="font-size:13px;font-weight:600;color:var(--text-primary)">${esc(lnk.futureFeature)} <span style="color:var(--cu-purple-text);font-weight:550">→ ${esc(lnk.relation)}</span></div><div style="font-size:12.5px;color:var(--text-secondary)">${esc(lnk.hint)}</div></div><div style="display:flex;gap:6px;flex-shrink:0">${scenMatch ? `<button type="button" class="btn btn-xs btn-primary" data-run-scenario="${esc(scenMatch.id)}">Спросить ИИ</button>` : ''}${targetArt && !isSelf ? `<button type="button" class="btn btn-xs" data-open-kb="${esc(targetArt.id)}">Открыть</button>` : ''}</div></div>`;
        }).join('')}</div></section>`
      : '';

    const historyHtml = `<section class="kb-section"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3>Авто-синхронизация из Git</h3><span class="mono" style="font-size:11px;color:var(--text-muted)">${esc(art.repoPath || '')}</span></div><div>${(art.autoUpdateHistory || []).map((entry) => `<div class="auto-update-entry ${entry._isNew ? 'is-new' : ''}"><span class="commit-pill">#${esc(entry.commit)}</span><span class="model-badge ${getModelClass(entry.agentModel)}">${esc(entry.agentModel)}</span><span style="flex:1;color:var(--text-secondary)">${esc(entry.summary)}</span><span style="font-size:11px;color:var(--text-muted);white-space:nowrap">${esc(entry.date)}</span></div>`).join('')}</div></section>`;

    return `
      <header class="cu-doc-header">
        <div class="cu-doc-cover-row"><span>База знаний / ${cat ? esc(cat.name) : ''}</span><span>Обновлено: ${esc(art.updatedAt)} · ${esc(art.updatedBy)}</span></div>
        <div class="cu-doc-icon-badge">${iconSvg(cat ? cat.icon : 'book', 17)}</div>
        <h2 class="cu-doc-title">${esc(art.title)}</h2>
        <p class="cu-doc-summary">${esc(art.summary)}</p>
      </header>
      ${metaHtml}${recipeHtml}${materialsHtml}${stationsHtml}${timelineHtml}${painPointsHtml}${sectionsHtml}${aiLinksHtml}${historyHtml}
    `;
  }

  function getInviteDestinationIconName(inv) {
    if (!inv) return 'hash';
    if (inv.kind === 'chatSpace') return 'server';
    if (inv.kind === 'channel') return inv.targetType === 'voice' ? 'volume' : 'hash';
    if (inv.targetType === 'kb') return 'book';
    if (inv.targetType === 'ai-board') return 'sparkles';
    return 'square-check';
  }

  function getInviteDestinationLabel(inv) {
    if (!inv) return 'Приглашение';
    if (inv.kind === 'chatSpace') return 'ПРИГЛАШЕНИЕ НА СЕРВЕР ЧАТА';
    if (inv.kind === 'channel') {
      return inv.targetType === 'voice' ? 'ПРИГЛАШЕНИЕ В ГОЛОСОВОЙ КАНАЛ' : 'ПРИГЛАШЕНИЕ В КАНАЛ';
    }
    if (inv.targetType === 'kb') return 'ПРИГЛАШЕНИЕ В БАЗУ ЗНАНИЙ';
    if (inv.targetType === 'ai-board') return 'ПРИГЛАШЕНИЕ В ИИ-АГЕНТ';
    return 'ПРИГЛАШЕНИЕ В ПРОСТРАНСТВО / ДОСКУ';
  }

  function renderChatMessageHtml(msg, ch, dmPeerId, opts) {
    const o = opts || {};
    const author = getUser(msg.authorId);
    const displayName = getChannelDisplayName(author, ch);
    const hasChNick = Boolean(ch && ch.memberNicknames && ch.memberNicknames[author.id] && ch.memberNicknames[author.id] !== author.name);
    const showEmbeds = !state.userProfile.chatSettings || state.userProfile.chatSettings.showEmbeds !== false;
    const inv = msg && msg.invite ? msg.invite : null;
    const inviteCardHtml = inv
      ? `
        <div class="chat-invite-card" style="--invite-accent:${esc(inv.color || '#7b68ee')}">
          <div class="chat-invite-kicker">${esc(getInviteDestinationLabel(inv))}</div>
          <div class="chat-invite-body">
            <span class="chat-invite-icon" style="background:${esc(inv.color || '#7b68ee')};color:#fff;border-color:transparent">${iconSvg(getInviteDestinationIconName(inv), 17)}</span>
            <div class="chat-invite-meta">
              <div class="chat-invite-title">${inv.kind === 'channel' && inv.targetType !== 'voice' ? '#' : ''}${esc(inv.targetName)}</div>
              <div class="chat-invite-sub">${esc(inv.serverName)}${inv.spaceName ? ` · ${esc(inv.spaceName)}` : ''}</div>
            </div>
            <button type="button" data-accept-invite="${esc(msg.id || '')}" data-dm-peer="${esc(dmPeerId || '')}">Перейти</button>
          </div>
        </div>
      `
      : '';
    const snapshotHtml = msg.imageDataUrl
      ? `<div class="chat-snapshot-card">
           <a href="${esc(msg.imageDataUrl)}" target="_blank" rel="noopener noreferrer" title="Открыть снимок в полном размере">
             <img class="chat-snapshot-img" src="${esc(msg.imageDataUrl)}" alt="${esc(msg.imageCaption || 'Снимок доски')}" loading="lazy" />
           </a>
           <div class="chat-snapshot-meta">
             <span>${esc(msg.imageCaption || 'Снимок доски')}</span>
             <a class="chat-snapshot-dl" href="${esc(msg.imageDataUrl)}" download="laconio-board-snapshot.png">Скачать PNG</a>
           </div>
         </div>`
      : '';
    const linkedEmbedsHtml =
      showEmbeds && (msg.linkedTaskCode || msg.linkedKbId)
        ? `<div class="chat-msg-links" style="display:flex;gap:10px;margin-top:4px">${msg.linkedTaskCode ? `<button type="button" class="kb-link-quiet" style="color:var(--cu-purple-text);font-weight:600" data-jump-task-code="${esc(msg.linkedTaskCode)}">→ ${esc(msg.linkedTaskCode)}</button>` : ''}${msg.linkedKbId ? `<button type="button" class="kb-link-quiet" data-open-kb="${esc(msg.linkedKbId)}">${iconSvg('book', 11)} Статья БЗ</button>` : ''}</div>`
        : '';

    if (o.discordMode) {
      const isGrouped = Boolean(o.grouped);
      const authorRole = getRole(author.roleId);
      const roleColorStyle = !author.isAI && authorRole && authorRole.color ? ` style="color:${esc(authorRole.color)}"` : '';
      const timeLabel = formatDisplayTime(msg.time, msg.isoTimestamp);
      return `
        <div class="chat-msg chat-msg-card dc-msg ${isGrouped ? 'dc-msg-grouped' : ''}" data-ctx="message" data-ctx-id="${esc(msg.id || '')}" data-ctx-author="${esc(displayName)}" data-ctx-author-id="${esc(author.id)}" data-ctx-channel-id="${esc(ch ? ch.id : '')}">
          ${
            isGrouped
              ? `<span class="dc-msg-gutter"><span class="dc-msg-gutter-time" aria-hidden="true">${esc(timeLabel)}</span></span>`
              : `<span class="dc-msg-avatar">${renderAvatarCircleHtml(author, { sizePx: 40, fontSizePx: 14, styleExtra: 'cursor:pointer', attrs: `data-open-user-profile="${esc(author.id)}" data-profile-channel-id="${esc(ch ? ch.id : '')}" data-user-hover="${esc(author.id)}" data-hover-channel-id="${esc(ch ? ch.id : '')}" title="${esc(author.name)} (@${esc(author.username)})"` })}</span>`
          }
          <div class="chat-msg-body">
            ${
              isGrouped
                ? ''
                : `<div class="chat-msg-meta">
                     <button type="button" class="chat-author-btn"${roleColorStyle} data-open-user-profile="${esc(author.id)}" data-profile-channel-id="${esc(ch ? ch.id : '')}" data-user-hover="${esc(author.id)}" data-hover-channel-id="${esc(ch ? ch.id : '')}" title="${hasChNick ? `Ник в канале · Основной: ${esc(author.name)} (@${esc(author.username)})` : `@${esc(author.username)}`}">${esc(displayName)}</button>
                     ${hasChNick ? `<span class="ch-nick-tag" title="Основной ник: ${esc(author.name)}">ник канала</span>` : ''}
                     ${author.isAI ? `<span class="dc-bot-tag" title="${esc(msg.modelTag || author.name)}">BOT</span>` : ''}
                     <span class="chat-time">${esc(timeLabel)}</span>
                   </div>`
            }
            ${msg.text ? `<div class="chat-text">${formatInlineMd(msg.text)}</div>` : ''}
            ${snapshotHtml}
            ${inviteCardHtml}
            ${linkedEmbedsHtml}
          </div>
        </div>
      `;
    }

    return `
      <div class="chat-msg chat-msg-card" data-ctx="message" data-ctx-id="${esc(msg.id || '')}" data-ctx-author="${esc(displayName)}" data-ctx-author-id="${esc(author.id)}" data-ctx-channel-id="${esc(ch ? ch.id : '')}">
        ${renderAvatarCircleHtml(author, { sm: true, styleExtra: 'margin-top:2px;cursor:pointer', attrs: `data-open-user-profile="${esc(author.id)}" data-profile-channel-id="${esc(ch ? ch.id : '')}" data-user-hover="${esc(author.id)}" data-hover-channel-id="${esc(ch ? ch.id : '')}" title="${esc(author.name)} (@${esc(author.username)})"` })}
        <div class="chat-msg-body">
          <div class="chat-msg-meta">
            <button type="button" class="chat-author-btn" data-open-user-profile="${esc(author.id)}" data-profile-channel-id="${esc(ch ? ch.id : '')}" data-user-hover="${esc(author.id)}" data-hover-channel-id="${esc(ch ? ch.id : '')}" title="${hasChNick ? `Ник в канале · Основной: ${esc(author.name)} (@${esc(author.username)})` : `@${esc(author.username)}`}">${esc(displayName)}</button>
            ${hasChNick ? `<span class="ch-nick-tag" title="Основной ник: ${esc(author.name)}">ник канала</span>` : ''}
            ${author.isAI ? `<span class="model-badge ${getModelClass(msg.modelTag || author.name)}">${esc(msg.modelTag || 'AI')}</span>` : ''}
            <span class="chat-time">${esc(formatDisplayTime(msg.time, msg.isoTimestamp))}</span>
          </div>
          ${msg.text ? `<div class="chat-text">${formatInlineMd(msg.text)}</div>` : ''}
          ${snapshotHtml}
          ${inviteCardHtml}
          ${linkedEmbedsHtml}
        </div>
      </div>
    `;
  }

  function renderDmSidebarListHtml() {
    const curUser = getCurrentSimUser();
    const q = String(state.chatDmSearch || '').trim().toLowerCase();
    const dmThreadMap = state.dmThreads || {};
    const allCandidates = getDmPeerCandidates();

    const activeDmThreads = Object.values(dmThreadMap)
      .filter((th) => th && th.peerUserId && th.peerUserId !== curUser.id)
      .sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0));

    const existingPeerIds = new Set(activeDmThreads.map((th) => th.peerUserId));
    const otherPeers = allCandidates.filter((u) => !existingPeerIds.has(u.id));

    const matchesQuery = (peer, thread) => {
      if (!q) return true;
      const name = String(peer.name || '').toLowerCase();
      const uname = String(peer.username || '').toLowerCase();
      const roleName = String((getRole(peer.roleId) || {}).name || '').toLowerCase();
      const lastMsg =
        thread && thread.messages && thread.messages.length
          ? String(thread.messages[thread.messages.length - 1].text || '').toLowerCase()
          : '';
      return name.includes(q) || uname.includes(q) || `@${uname}`.includes(q) || roleName.includes(q) || lastMsg.includes(q);
    };

    const renderDmRowHtml = (peerId, thread) => {
      const peer = getUser(peerId);
      if (!peer) return '';
      const st = USER_STATUS_META[peer.status] || USER_STATUS_META.online;
      const isActiveRow = state.chatHubMode === 'dms' && state.activeDmUserId === peer.id;
      const unreadCount =
        thread && !isActiveRow
          ? typeof thread.unreadCount === 'number' && thread.unreadCount > 0
            ? thread.unreadCount
            : thread.hasUnread
            ? 1
            : 0
          : 0;
      const hasUnread = unreadCount > 0;
      const lastMsg = thread && thread.messages && thread.messages.length ? thread.messages[thread.messages.length - 1] : null;
      const peerRole = getRole(peer.roleId);
      const previewText = lastMsg
        ? lastMsg.invite
          ? `Приглашение: ${lastMsg.invite.targetName}`
          : String(lastMsg.text || '').replace(/\*\*/g, '')
        : `${st.label}${peerRole ? ` · ${tr(peerRole.name)}` : ''}`;
      return `
        <button type="button" class="ch-dm-row ${isActiveRow ? 'active' : ''} ${hasUnread ? 'is-unread' : ''}" data-open-dm="${esc(peer.id)}" title="${esc(peer.name)} (@${esc(peer.username || 'user')})">
          <span class="ch-dm-avatar">
            ${renderAvatarCircleHtml(peer, { sm: true, sizePx: 26, fontSizePx: 10 })}
            <span class="cu-user-status-dot ${st.cls}"></span>
          </span>
          <span class="ch-dm-info">
            <span class="ch-dm-name-row">
              <span class="ch-dm-name">${esc(peer.name)}</span>
              <span class="ch-dm-handle mono">@${esc(peer.username || 'user')}</span>
            </span>
            <span class="ch-dm-sub">${esc(previewText)}</span>
          </span>
          ${hasUnread ? `<span class="ch-dm-unread-pill" title="Непрочитанные сообщения">${unreadCount > 99 ? '99+' : unreadCount}</span>` : ''}
        </button>
      `;
    };

    const filteredThreads = activeDmThreads.filter((th) => matchesQuery(getUser(th.peerUserId), th));
    const filteredOtherPeers = otherPeers.filter((u) => matchesQuery(u, null));

    const parts = [];
    if (filteredThreads.length) {
      parts.push(`
        <div class="ch-dm-group">
          <div class="ch-cat-head">
            <span>${esc(t('chat.dmRecent'))}</span>
            <span class="cu-nav-count">${filteredThreads.length}</span>
          </div>
          <div class="ch-list ch-dm-list">
            ${filteredThreads.map((th) => renderDmRowHtml(th.peerUserId, th)).join('')}
          </div>
        </div>
      `);
    }
    if (filteredOtherPeers.length) {
      parts.push(`
        <div class="ch-dm-group">
          <div class="ch-cat-head">
            <span>${esc(t('chat.dmAllPeople'))}</span>
            <span class="cu-nav-count">${filteredOtherPeers.length}</span>
          </div>
          <div class="ch-list ch-dm-list">
            ${filteredOtherPeers.map((u) => renderDmRowHtml(u.id, null)).join('')}
          </div>
        </div>
      `);
    }

    if (!parts.length) {
      return `<div class="ch-dm-empty-list">${esc(t('chat.noDms'))}</div>`;
    }
    return parts.join('');
  }

  function renderChatHubView(container) {
    const srv = getActiveServer();
    const activeCs = getActiveChatSpace(srv);
    const csAccess = getChatSpaceAccess(activeCs, state.activeRoleId);
    const channels = getServerChannels(srv);
    const systemChannels = channels.filter((c) => c.isSystemDefault || c.category === 'СИСТЕМНЫЕ');
    const voiceChannels = channels.filter((c) => c.kind === 'voice' && !c.isSystemDefault && c.category !== 'СИСТЕМНЫЕ');
    const textChannels = channels.filter((c) => c.kind === 'text' && !c.isSystemDefault && c.category !== 'СИСТЕМНЫЕ');
    const activeCh = getActiveChannel(srv);
    const chAccess = csAccess === 'none' ? 'none' : getChannelAccess(activeCh, state.activeRoleId);
    const canWrite = csAccess !== 'none' && hasChannelPerm(activeCh, 'sendMessages');
    const connectedVoiceCh = getAllServerChannels(srv).find((c) => c.kind === 'voice' && c.id === state.activeVoiceChannelId) || null;
    const role = getRole(state.activeRoleId);
    const modState = getVoiceModState(srv);
    const isCompactChat = state.userProfile.chatSettings && state.userProfile.chatSettings.displayDensity === 'compact';
    const sideCsOpen = state.openPopover === 'chat-space-side';

    const curUser = getCurrentSimUser();
    const isDmMode =
      state.specialView === 'dms-hub' ||
      (state.specialView === 'chat-hub' && state.chatHubMode === 'dms');
    if (isDmMode && (!state.activeDmUserId || state.activeDmUserId === curUser.id)) {
      const prefDm = resolvePreferredDmPeerId();
      if (prefDm) {
        state.activeDmUserId = prefDm;
        state.lastActiveDmId = prefDm;
      }
    }
    const isDmActive = Boolean(isDmMode && state.activeDmUserId && state.activeDmUserId !== curUser.id);
    const activeDmPeer = isDmActive ? getUser(state.activeDmUserId) : null;
    const activeDmThread = isDmActive ? ensureDmThread(state.activeDmUserId) : null;

    const getDcStatusCls = (statusKey) => {
      if (statusKey === 'dnd') return 'dnd st-dnd';
      if (statusKey === 'offline') return 'offline st-offline';
      if (statusKey === 'dev' || statusKey === 'idle') return 'idle st-dev';
      return 'online st-online';
    };

    // Build Discord-style far-left vertical server icon rail (only in Discord Servers view)
    let serverRailHtml = '';
    if (!isDmMode) {
      const allChatSpaces = getChatSpaces(srv);
      const serverItemsHtml = allChatSpaces
        .map((cs) => {
          const acc = getChatSpaceAccess(cs, state.activeRoleId);
          const locked = acc === 'none';
          if (locked && !state.showLockedItems) return '';
          const unread = locked ? 0 : getChatSpaceUnreadCount(cs);
          const isActive = activeCs && activeCs.id === cs.id;
          return `
            <div class="dc-srv-item-wrap ${isActive ? 'active' : ''} ${unread > 0 ? 'has-unread' : ''} ${locked ? 'is-locked' : ''}">
              <span class="dc-srv-pill" aria-hidden="true"></span>
              <button type="button"
                      class="dc-srv-btn ${isActive ? 'active' : ''} ${locked ? 'is-locked' : ''}"
                      data-switch-chat-space="${esc(cs.id)}"
                      data-ctx="chat-space"
                      data-ctx-id="${esc(cs.id)}"
                      data-tooltip="${esc(cs.name)}"
                      title="${esc(cs.name)}${locked ? ' (Нет доступа)' : unread > 0 ? ` · ${unread} непрочит.` : ''}"
                      aria-label="${esc(cs.name)}">
                ${renderChatSpaceAvatarHtml(cs, 48)}
                ${locked ? `<span class="dc-srv-lock-badge">${iconSvg('lock', 9)}</span>` : ''}
                ${unread > 0 ? `<span class="dc-srv-unread-badge">${unread > 99 ? '99+' : unread}</span>` : ''}
              </button>
            </div>
          `;
        })
        .join('');

      serverRailHtml = `
        <nav class="dc-server-rail" aria-label="${esc(t('rail.discord'))}">
          <div class="dc-server-rail-list">
            ${serverItemsHtml}
          </div>
          <div class="dc-srv-divider" aria-hidden="true"></div>
          <div class="dc-srv-item-wrap">
            <span class="dc-srv-pill" aria-hidden="true"></span>
            <button type="button" class="dc-srv-btn dc-srv-add-btn" data-create-chat-space="1" data-tooltip="Создать сервер" title="Создать сервер" aria-label="Создать сервер">
              ${iconSvg('plus', 20)}
            </button>
          </div>
        </nav>
      `;
    }

    // 1. Sidebar Content: EITHER Direct Messages ONLY OR Server Channels ONLY
    let sidebarInnerHtml = '';
    if (isDmMode) {
      const dmCandidates = getDmPeerCandidates();
      const pickerHtml = state.dmNewPickerOpen
        ? `
          <div class="ch-dm-picker-panel">
            <div class="ch-dm-picker-head">
              <span>${esc(t('chat.dmPickPerson'))}</span>
              <button type="button" class="cu-icon-btn" style="width:18px;height:18px" id="ch-new-dm-close-btn" title="Закрыть">${iconSvg('close', 11)}</button>
            </div>
            <div class="ch-dm-picker-list">
              ${
                dmCandidates.length
                  ? dmCandidates
                      .map((u) => {
                        const st = USER_STATUS_META[u.status] || USER_STATUS_META.online;
                        const uRole = getRole(u.roleId);
                        return `
                          <button type="button" class="ch-dm-picker-item" data-open-dm="${esc(u.id)}">
                            <span class="ch-dm-avatar">
                              ${renderAvatarCircleHtml(u, { sm: true, sizePx: 22, fontSizePx: 9 })}
                              <span class="cu-user-status-dot ${st.cls}"></span>
                            </span>
                            <span class="ch-dm-info">
                              <span class="ch-dm-name">${esc(u.name)}</span>
                              <span class="ch-dm-sub mono">@${esc(u.username || 'user')}${uRole ? ` · ${esc(tr(uRole.name))}` : ''}</span>
                            </span>
                          </button>
                        `;
                      })
                      .join('')
                  : `<div class="ch-dm-empty-list">${esc(t('chat.noDms'))}</div>`
              }
            </div>
          </div>
        `
        : '';

      sidebarInnerHtml = `
        <div class="ch-sidebar-head tg-sidebar-head">
          <div class="tg-sidebar-title-wrap">
            <span class="tg-sidebar-ico">${iconSvg('send', 13)}</span>
            <span class="tg-sidebar-title">${esc(t('chat.dmTitle'))}</span>
          </div>
          <div style="display:flex;align-items:center;gap:4px">
            <button type="button" class="cu-icon-btn" style="width:24px;height:24px;flex-shrink:0" id="ch-new-dm-btn" title="${esc(t('chat.newDm'))}">${iconSvg('plus', 13)}</button>
            <button type="button" class="cu-icon-btn ch-mobile-only-btn" style="width:24px;height:24px;flex-shrink:0" id="ch-mobile-channels-close-btn" title="Закрыть список">${iconSvg('close', 13)}</button>
          </div>
        </div>
        <div class="ch-dm-toolbar">
          <div class="ch-dm-search-box">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input id="ch-dm-search-input" type="search" value="${esc(state.chatDmSearch || '')}" placeholder="${esc(t('chat.dmSearchPlaceholder'))}" autocomplete="off" />
          </div>
          ${pickerHtml}
        </div>
        <div class="ch-sidebar-scroll ch-dm-scroll" id="ch-dm-list-wrap">
          ${renderDmSidebarListHtml()}
        </div>
      `;
    } else {
      // Classic Discord (2015-2018) Channel Sidebar: Guild Header + Collapsible Categories + Bottom Voice/User/Server Dock
      const catScopeId = activeCs ? activeCs.id : srv.id;
      const collapsedMap = state.collapsedChannelCategories || {};
      const isCatCollapsed = (catKey) => Boolean(collapsedMap[`${catScopeId}:${catKey}`]);

      const renderTextChannelRow = (tc, collapsed) => {
        const tAccess = csAccess === 'none' ? 'none' : getChannelAccess(tc, state.activeRoleId);
        const locked = tAccess === 'none';
        if (locked && !state.showLockedItems) return '';
        const isSelected = activeCh && activeCh.id === tc.id;
        const isUnread = Boolean(tc.hasUnread && !locked);
        if (collapsed && !isSelected && !isUnread) return '';
        const isSys = Boolean(tc.isSystemDefault || tc.category === 'СИСТЕМНЫЕ');

        return `
          <div class="dc-ch-row ${isSelected ? 'active' : ''} ${locked ? 'is-locked' : ''} ${isUnread ? 'is-unread' : ''}"
               data-select-channel="${esc(tc.id)}"
               data-ctx="channel"
               data-ctx-id="${esc(tc.id)}"
               title="${esc(tc.topic || tc.name)} (${ACCESS_LABELS[tAccess]}) · ПКМ — меню">
            ${isUnread ? `<span class="dc-ch-unread-pill" aria-hidden="true"></span>` : ''}
            <span class="dc-ch-ico">${locked ? iconSvg('lock', 15) : isSys ? iconSvg('bell', 15) : iconSvg('hash', 16)}</span>
            <span class="dc-ch-name">${esc(tc.name)}</span>
            ${tc.isPrivate && !locked ? `<span class="dc-ch-private-ico" title="Приватный канал">${iconSvg('lock', 11)}</span>` : ''}
            <div class="dc-ch-actions" data-stop-card-click="1">
              <button type="button" class="dc-ch-act-btn" data-edit-channel="${esc(tc.id)}" title="Настроить канал" aria-label="Настроить канал">${iconSvg('cog', 13)}</button>
              <button type="button" class="dc-ch-act-btn" data-open-perms="channel" data-channel-id="${esc(tc.id)}" title="Права канала (RBAC)" aria-label="Права канала">${iconSvg('shield', 13)}</button>
            </div>
          </div>
        `;
      };

      const renderVoiceChannelRow = (vc, collapsed) => {
        const vAccess = csAccess === 'none' ? 'none' : getChannelAccess(vc, state.activeRoleId);
        const locked = vAccess === 'none';
        if (locked && !state.showLockedItems) return '';
        const isConnected = state.activeVoiceChannelId === vc.id;
        const isSelected = activeCh && activeCh.id === vc.id;
        const participants = (vc.activeVoiceUserIds || []).map((uid) => getUser(uid)).filter(Boolean);
        if (collapsed && !isConnected && !isSelected && !participants.length) return '';

        return `
          <div class="dc-voice-group">
            <div class="dc-ch-row is-voice ${isConnected ? 'is-voice-connected' : ''} ${isSelected ? 'active' : ''} ${locked ? 'is-locked' : ''}"
                 data-join-voice="${esc(vc.id)}"
                 data-ctx="channel"
                 data-ctx-id="${esc(vc.id)}"
                 title="${esc(vc.topic || vc.name)} (${ACCESS_LABELS[vAccess]}) · ПКМ — меню">
              <span class="dc-ch-ico">${locked ? iconSvg('lock', 15) : iconSvg('volume', 16)}</span>
              <span class="dc-ch-name">${esc(vc.name)}</span>
              ${participants.length && !locked ? `<span class="dc-ch-vcount" title="${participants.length} в голосе">${participants.length}</span>` : ''}
              ${vc.isPrivate && !locked ? `<span class="dc-ch-private-ico" title="Приватный канал">${iconSvg('lock', 11)}</span>` : ''}
              <div class="dc-ch-actions" data-stop-card-click="1">
                <button type="button" class="dc-ch-act-btn" data-edit-channel="${esc(vc.id)}" title="Настроить канал" aria-label="Настроить канал">${iconSvg('cog', 13)}</button>
                <button type="button" class="dc-ch-act-btn" data-open-perms="channel" data-channel-id="${esc(vc.id)}" title="Права канала (RBAC)" aria-label="Права канала">${iconSvg('shield', 13)}</button>
              </div>
            </div>
            ${
              participants.length && !locked
                ? `<div class="dc-voice-members">
                    ${participants
                      .map((u) => {
                        const isSelf = u.id === curUser.id;
                        const sMuted = modState.mutedUserIds.includes(u.id);
                        const sDeaf = modState.deafenedUserIds.includes(u.id);
                        const uMuted = (isSelf && state.voiceMuted) || sMuted;
                        const uDeaf = (isSelf && state.voiceDeafened) || sDeaf;
                        const isSpeaking = !uMuted && !uDeaf;
                        return `
                          <div class="dc-voice-member" data-ctx="member" data-ctx-id="${esc(u.id)}" data-ctx-channel-id="${esc(vc.id)}" data-open-user-profile="${esc(u.id)}" data-profile-channel-id="${esc(vc.id)}" data-user-hover="${esc(u.id)}" data-hover-channel-id="${esc(vc.id)}" title="${esc(u.name)} · ПКМ — действия и роли">
                            <span class="dc-vm-avatar ${isSpeaking ? 'is-speaking' : ''}">
                              ${renderAvatarCircleHtml(u, { sm: true, sizePx: 24, fontSizePx: 10 })}
                            </span>
                            <span class="dc-vm-name">${esc(getChannelDisplayName(u, vc))}</span>
                            ${
                              uMuted || uDeaf
                                ? `<span class="dc-vm-flags">
                                     ${uMuted ? `<span class="dc-vm-flag" title="${sMuted ? 'Server Muted' : 'Микрофон выключен'}">${iconSvg('mic-off', 13)}</span>` : ''}
                                     ${uDeaf ? `<span class="dc-vm-flag" title="${sDeaf ? 'Server Deafened' : 'Звук выключен'}">${iconSvg('headphones-off', 13)}</span>` : ''}
                                   </span>`
                                : ''
                            }
                          </div>
                        `;
                      })
                      .join('')}
                  </div>`
                : ''
            }
          </div>
        `;
      };

      const sysCollapsed = isCatCollapsed('system');
      const textCollapsed = isCatCollapsed('text');
      const voiceCollapsed = isCatCollapsed('voice');

      const hasVisibleSystem = systemChannels.some((tc) => {
        const acc = csAccess === 'none' ? 'none' : getChannelAccess(tc, state.activeRoleId);
        return acc !== 'none' || state.showLockedItems;
      });
      const systemListHtml = systemChannels.map((tc) => renderTextChannelRow(tc, sysCollapsed)).join('');
      const textListHtml = textChannels.map((tc) => renderTextChannelRow(tc, textCollapsed)).join('');
      const voiceListHtml = voiceChannels.map((vc) => renderVoiceChannelRow(vc, voiceCollapsed)).join('');

      const openVoice =
        voiceChannels.find((v) => getChannelAccess(v, state.activeRoleId) !== 'none' && (v.activeVoiceUserIds || []).length > 0) ||
        voiceChannels.find((v) => getChannelAccess(v, state.activeRoleId) !== 'none');

      let voiceDockHtml = '';
      if (connectedVoiceCh) {
        const canStream = hasChannelPerm(connectedVoiceCh, 'streamScreen');
        voiceDockHtml = `
          <div class="dc-voice-panel">
            <div class="dc-voice-conn-row">
              <button type="button" class="dc-voice-conn-info" data-select-channel="${esc(connectedVoiceCh.id)}" title="Перейти в голосовой канал «${esc(connectedVoiceCh.name)}»">
                <div class="dc-voice-status-line">
                  <span class="dc-voice-signal" aria-hidden="true">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="2" y="14" width="4" height="8" rx="1"/><rect x="10" y="9" width="4" height="13" rx="1"/><rect x="18" y="3" width="4" height="19" rx="1"/></svg>
                  </span>
                  <span class="dc-voice-status-text">Голосовая связь подключена</span>
                </div>
                <div class="dc-voice-sub-row">
                  <span class="dc-voice-channel-sub">${esc(connectedVoiceCh.name)} / ${esc(activeCs ? activeCs.name : srv.shortName)}</span>
                  <span id="ch-voice-timer" class="dc-voice-timer mono">${formatVoiceTimer(state.voiceSeconds)}</span>
                </div>
              </button>
              <div class="dc-voice-conn-actions">
                <button type="button" class="dc-dock-icon-btn is-disconnect" id="voice-leave-btn" title="Отключиться" aria-label="Отключиться">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="23" y1="1" x2="1" y2="23"/></svg>
                </button>
              </div>
            </div>
            <div class="dc-voice-action-grid">
              <button type="button" class="dc-voice-act-btn" id="voice-stage-open-btn" title="${esc(t('callStage.openStage'))}">
                ${iconSvg('video', 14)}<span>Видео</span>
              </button>
              <button type="button" class="dc-voice-act-btn ${state.voiceScreenShare ? 'is-on' : ''}" id="voice-screen-btn" ${canStream ? '' : 'disabled'} title="${canStream ? (state.voiceScreenShare ? esc(t('callStage.liveActive')) : esc(t('callStage.goLive'))) : 'Нет права Демонстрация экрана'}">
                ${iconSvg('monitor', 14)}<span>Экран</span>
              </button>
              <button type="button" class="dc-voice-act-btn" id="voice-board-open-btn" title="${esc(t('callStage.openBoard'))}">
                ${iconSvg('boards', 14)}<span>Доска</span>
              </button>
              <button type="button" class="dc-voice-act-btn" id="voice-ai-summary-btn" title="ИИ-конспект звонка">
                <span class="cu-sparkle-grad">✦</span><span>ИИ</span>
              </button>
            </div>
          </div>
        `;
      } else if (openVoice) {
        const openVoiceCnt = (openVoice.activeVoiceUserIds || []).length;
        voiceDockHtml = `
          <div class="dc-voice-idle-bar">
            <div class="dc-voice-idle-info" data-join-voice="${esc(openVoice.id)}" style="cursor:pointer" title="Войти в голосовой канал «${esc(openVoice.name)}»">
              <span class="dc-voice-idle-ico" style="display:inline-flex;flex-shrink:0">${iconSvg('volume', 14)}</span>
              <span class="dc-voice-idle-name">${esc(openVoice.name)}</span>
              ${openVoiceCnt > 0 ? `<span class="dc-voice-idle-count">${openVoiceCnt}</span>` : ''}
            </div>
            <div class="dc-voice-idle-actions">
              <button type="button" class="dc-dock-icon-btn dc-voice-idle-board-btn" data-join-voice-board="${esc(openVoice.id)}" title="${esc(t('callStage.joinWithBoard'))}" aria-label="${esc(t('callStage.joinWithBoard'))}">
                ${iconSvg('boards', 14)}
              </button>
              <button type="button" class="dc-dock-icon-btn dc-voice-idle-join-btn" data-join-voice="${esc(openVoice.id)}" title="Войти в голосовой канал" aria-label="Войти в голосовой канал">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
              </button>
            </div>
          </div>
        `;
      }

      const curStatusCls = getDcStatusCls(curUser.status);
      const userPanelHtml = `
        <div class="dc-user-panel">
          <button type="button" class="dc-user-self" data-open-user-profile="${esc(curUser.id)}" title="Профиль и статус">
            <span class="dc-avatar-wrap">
              ${renderAvatarCircleHtml(curUser, { sm: true, sizePx: 32, fontSizePx: 12 })}
              <span class="dc-status-dot ${curStatusCls}"></span>
            </span>
            <span class="dc-user-meta">
              <span class="dc-user-name">${esc(curUser.name)}</span>
              <span class="dc-user-tag mono">@${esc(curUser.username || 'user')}</span>
            </span>
          </button>
          <div class="dc-user-controls">
            <button type="button" class="dc-dock-icon-btn ${state.voiceMuted ? 'is-off' : ''}" id="voice-mute-btn" title="${state.voiceMuted ? 'Включить микрофон' : 'Выключить микрофон'}" aria-label="${state.voiceMuted ? 'Включить микрофон' : 'Выключить микрофон'}" aria-pressed="${state.voiceMuted ? 'true' : 'false'}">
              ${iconSvg(state.voiceMuted ? 'mic-off' : 'mic', 17)}
            </button>
            <button type="button" class="dc-dock-icon-btn ${state.voiceDeafened ? 'is-off' : ''}" id="voice-deafen-btn" title="${state.voiceDeafened ? 'Включить звук' : 'Выключить звук'}" aria-label="${state.voiceDeafened ? 'Включить звук' : 'Выключить звук'}" aria-pressed="${state.voiceDeafened ? 'true' : 'false'}">
              ${iconSvg(state.voiceDeafened ? 'headphones-off' : 'headphones', 17)}
            </button>
            <button type="button" class="dc-dock-icon-btn" id="voice-audio-settings-btn" title="Настройки голоса и звука" aria-label="Настройки голоса и звука">
              ${iconSvg('cog', 17)}
            </button>
          </div>
        </div>
      `;

      const serverFooterHtml = activeCs
        ? `<div class="dc-server-footer">
             <button type="button" class="dc-server-footer-btn" data-open-chat-space-settings="${esc(activeCs.id)}" title="Настройка и переименование сервера">
               ${renderChatSpaceAvatarHtml(activeCs, 16)}
               <span class="dc-server-footer-name">${esc(activeCs.name)}</span>
               <span class="dc-server-footer-ico">${iconSvg('cog', 13)}</span>
             </button>
           </div>`
        : '';

      sidebarInnerHtml = `
        <div class="dc-guild-header popover-anchor">
          <button type="button" class="dc-guild-title-btn" data-toggle-crumb="chat-space-side" data-ctx="chat-space" data-ctx-id="${esc(activeCs ? activeCs.id : '')}" title="Меню сервера · ПКМ — настройка">
            <span class="dc-guild-name">${esc(activeCs ? activeCs.name : srv.shortName)}</span>
            <span class="dc-guild-chevron">${iconSvg('chevron', 15)}</span>
          </button>
          <button type="button" class="dc-dock-icon-btn ch-mobile-only-btn" id="ch-mobile-channels-close-btn" title="Закрыть список" aria-label="Закрыть список">${iconSvg('close', 15)}</button>
          ${sideCsOpen ? renderChatSpaceDropdownMenuHtml(srv, activeCs, state.activeRoleId) : ''}
        </div>
        <div class="dc-channels-scroll">
          ${
            hasVisibleSystem
              ? `<div class="dc-category ${sysCollapsed ? 'is-collapsed' : ''}">
                   <div class="dc-cat-header" data-toggle-ch-cat="${esc(`${catScopeId}:system`)}">
                     <span class="dc-cat-arrow">${iconSvg('chevron', 11)}</span>
                     <span class="dc-cat-label">СИСТЕМНЫЕ</span>
                   </div>
                   <div class="dc-cat-list">${systemListHtml}</div>
                 </div>`
              : ''
          }
          <div class="dc-category ${textCollapsed ? 'is-collapsed' : ''}">
            <div class="dc-cat-header" data-toggle-ch-cat="${esc(`${catScopeId}:text`)}" data-ctx="chat-category" data-ctx-kind="text">
              <span class="dc-cat-arrow">${iconSvg('chevron', 11)}</span>
              <span class="dc-cat-label">ТЕКСТОВЫЕ КАНАЛЫ</span>
              <button type="button" class="dc-cat-add-btn" data-create-channel="text" data-stop-card-click="1" title="Создать текстовый канал" aria-label="Создать текстовый канал">${iconSvg('plus', 13)}</button>
            </div>
            <div class="dc-cat-list">${textListHtml}</div>
          </div>
          <div class="dc-category ${voiceCollapsed ? 'is-collapsed' : ''}">
            <div class="dc-cat-header" data-toggle-ch-cat="${esc(`${catScopeId}:voice`)}" data-ctx="chat-category" data-ctx-kind="voice">
              <span class="dc-cat-arrow">${iconSvg('chevron', 11)}</span>
              <span class="dc-cat-label">ГОЛОСОВЫЕ КАНАЛЫ</span>
              <button type="button" class="dc-cat-add-btn" data-create-channel="voice" data-stop-card-click="1" title="Создать голосовой канал" aria-label="Создать голосовой канал">${iconSvg('plus', 13)}</button>
            </div>
            <div class="dc-cat-list">${voiceListHtml}</div>
          </div>
        </div>
        <div class="dc-sidebar-dock">
          ${voiceDockHtml}
          ${userPanelHtml}
          ${serverFooterHtml}
        </div>
      `;
    }

    // 2. Top Voice Stage Bar — COMPLETELY REMOVED (all voice controls live in bottom-left .dc-sidebar-dock!)
    const voiceTopBarHtml = '';

    // 3. Center Messages: Direct Message Thread OR Server Channel (with RBAC)
    let bodyHtml = '';
    if (isDmMode) {
      if (isDmActive && activeDmPeer && activeDmThread) {
        const dmMsgs = activeDmThread.messages || [];
        bodyHtml = `
          <div class="chat-messages-scroll" id="hub-messages-scroll">
            ${
              dmMsgs.length
                ? dmMsgs.map((m) => renderChatMessageHtml(m, null, activeDmPeer.id)).join('')
                : `
                  <div class="ch-dm-empty" style="padding:36px 18px;text-align:center;color:var(--text-muted);display:flex;flex-direction:column;align-items:center;gap:10px">
                    ${renderAvatarCircleHtml(activeDmPeer, { sizePx: 54, fontSizePx: 18 })}
                    <div style="font-size:15px;font-weight:700;color:var(--text-primary)">${esc(activeDmPeer.name)}</div>
                    <div style="font-size:12.5px;max-width:340px">Это начало вашей личной переписки с <span class="mono">@${esc(activeDmPeer.username || 'user')}</span>. Вы можете написать сообщение или отправить приглашение в любой канал или пространство.</div>
                    <button type="button" class="btn btn-xs btn-primary" data-open-invite-user="${esc(activeDmPeer.id)}">${iconSvg('user-plus', 12)} Пригласить в канал / пространство</button>
                  </div>
                `
            }
          </div>
          <div class="cu-brain-dock">
            <div id="main-mention-popup" class="mention-popup hidden" role="listbox"></div>
            <form class="cu-composer-form" id="main-chat-form">
              <div class="cu-composer-wrap">
                <input id="main-chat-input" type="text" autocomplete="off" placeholder="Написать ${esc(activeDmPeer.name)} (@${esc(activeDmPeer.username || 'user')})..." />
                <button type="submit" class="btn btn-primary btn-sm">${esc(t('panel.send'))}</button>
              </div>
            </form>
          </div>
        `;
      } else {
        bodyHtml = `
          <div class="ch-dm-empty" style="margin:auto;padding:42px 20px;text-align:center;color:var(--text-muted);display:flex;flex-direction:column;align-items:center;gap:10px">
            <div class="access-denied-icon">${iconSvg('message', 22)}</div>
            <div style="font-size:15px;font-weight:700;color:var(--text-primary)">${esc(t('chat.dmEmptyTitle'))}</div>
            <div style="font-size:12.5px;max-width:320px">${esc(t('chat.dmEmptyDesc'))}</div>
          </div>
        `;
      }
    } else if (csAccess === 'none') {
      const openCs = getChatSpaces(srv).find((s) => getChatSpaceAccess(s, state.activeRoleId) !== 'none');
      bodyHtml = `
        <div class="access-denied-card" style="margin:auto">
          <div class="access-denied-icon">${iconSvg('lock', 22)}</div>
          <h2>Нет доступа к серверу «${esc(activeCs ? activeCs.name : '')}»</h2>
          <p>Этот сервер закрыт настройками RBAC для роли «${esc(role.name)}». Переключитесь на открытый сервер или настройте права доступа.</p>
          <div class="access-denied-actions">
            ${openCs ? `<button type="button" class="btn btn-primary" data-switch-chat-space="${esc(openCs.id)}">Открыть «${esc(openCs.name)}»</button>` : ''}
            ${activeCs ? `<button type="button" class="btn" data-open-chat-space-settings="${esc(activeCs.id)}">${iconSvg('cog', 13)} Настройка сервера</button>` : ''}
            <button type="button" class="btn" data-sim-role="owner">Роль «Владелец»</button>
          </div>
        </div>
      `;
    } else if (!activeCh || chAccess === 'none') {
      bodyHtml = `
        <div class="access-denied-card" style="margin:auto">
          <div class="access-denied-icon">${iconSvg('lock', 22)}</div>
          <h2>Нет доступа к каналу «${esc(activeCh ? activeCh.name : '')}»</h2>
          <p>Этот канал закрыт настройками RBAC для роли «${esc(role.name)}». Выберите открытый канал слева или измените права доступа.</p>
          <div class="access-denied-actions">
            ${activeCh ? `<button type="button" class="btn btn-primary" data-open-perms="channel" data-channel-id="${esc(activeCh.id)}">${iconSvg('shield', 13)} Настроить права</button>` : ''}
            <button type="button" class="btn" data-sim-role="owner">Роль «Владелец»</button>
          </div>
        </div>
      `;
    } else {
      const msgs = activeCh.messages || [];
      const welcomeHtml = `
        <div class="dc-channel-welcome">
          <div class="dc-welcome-icon">${activeCh.kind === 'voice' ? iconSvg('volume', 34) : iconSvg('hash', 34)}</div>
          <h3>Добро пожаловать в ${activeCh.kind === 'voice' ? '' : '#'}${esc(activeCh.name)}!</h3>
          <p>Это начало канала ${activeCh.kind === 'voice' ? `«${esc(activeCh.name)}»` : `#${esc(activeCh.name)}`}.${activeCh.topic ? ` ${esc(activeCh.topic)}` : ''}</p>
        </div>
      `;
      const messagesHtml = msgs
        .map((m, idx) => {
          const prev = idx > 0 ? msgs[idx - 1] : null;
          const isGrouped = Boolean(
            prev &&
              prev.authorId === m.authorId &&
              !m.invite &&
              !prev.invite &&
              !m.imageDataUrl &&
              !prev.imageDataUrl &&
              !m.replyTo
          );
          return renderChatMessageHtml(m, activeCh, '', { discordMode: true, grouped: isGrouped });
        })
        .join('');

      bodyHtml = `
        <div class="chat-messages-scroll dc-messages-scroll" id="hub-messages-scroll">
          ${welcomeHtml}
          ${messagesHtml}
        </div>
        <div class="dc-composer-dock">
          <div id="main-mention-popup" class="mention-popup hidden" role="listbox"></div>
          <form class="cu-composer-form dc-composer-form" id="main-chat-form">
            <div class="dc-composer-box ${canWrite ? '' : 'is-disabled'}">
              <button type="button" class="dc-composer-plus-btn" data-dc-composer-mention="1" title="Упомянуть участника (@)" aria-label="Упомянуть участника" ${canWrite ? '' : 'disabled'}>
                ${iconSvg('plus', 15)}
              </button>
              <input id="main-chat-input" type="text" autocomplete="off" placeholder="${
                canWrite
                  ? `Написать в ${activeCh.kind === 'voice' ? '' : '#'}${esc(activeCh.name)}`
                  : 'Только чтение — отправка сообщений отключена для вашей роли'
              }" ${canWrite ? '' : 'disabled'} />
              <button type="submit" class="dc-composer-send-btn" title="${esc(t('panel.send'))}" aria-label="${esc(t('panel.send'))}" ${canWrite ? '' : 'disabled'}>
                ${iconSvg('send', 16)}
              </button>
            </div>
          </form>
        </div>
      `;
    }

    // 4. Collapsible Right Member List (Classic Discord Grouping — ONLY in Servers mode; completely hidden in DM mode)
    let membersHtml = '';
    if (!isDmMode && state.chatMembersOpen && activeCh) {
      const activeVoiceIds = new Set();
      voiceChannels.forEach((vc) => {
        if (getChannelAccess(vc, state.activeRoleId) !== 'none') {
          (vc.activeVoiceUserIds || []).forEach((uid) => activeVoiceIds.add(uid));
        }
      });
      if (connectedVoiceCh && connectedVoiceCh.activeVoiceUserIds) {
        connectedVoiceCh.activeVoiceUserIds.forEach((uid) => activeVoiceIds.add(uid));
      }
      const allowedHumans = state.users.filter((u) => {
        if (u.isAI) return false;
        return hasChannelPerm(activeCh, 'viewChannel', u.roleId, u.id);
      });
      const aiBots = state.users.filter((u) => u.isAI);
      const inVoice = allowedHumans.filter((u) => activeVoiceIds.has(u.id));
      const onlineHumans = allowedHumans.filter((u) => !activeVoiceIds.has(u.id) && u.status !== 'offline');
      const offlineHumans = allowedHumans.filter((u) => !activeVoiceIds.has(u.id) && u.status === 'offline');

      const renderMember = (u, isOffline) => {
        const displayU = u.id === 'u-alexey' ? getUser('u-alexey') : u;
        const chName = getChannelDisplayName(displayU, activeCh);
        const uRole = getRole(displayU.roleId);
        const uStatusCls = u.isAI ? 'online st-online' : getDcStatusCls(displayU.status);
        const sMuted = modState.mutedUserIds.includes(u.id);
        const sDeaf = modState.deafenedUserIds.includes(u.id);
        const roleColorStyle = !u.isAI && uRole && uRole.color ? ` style="color:${esc(uRole.color)}"` : '';
        return `
          <div class="dc-member-row ${isOffline ? 'is-offline' : ''}" data-ctx="member" data-ctx-id="${esc(u.id)}" data-ctx-channel-id="${esc(activeCh.id)}" data-open-user-profile="${esc(u.id)}" data-profile-channel-id="${esc(activeCh.id)}" data-user-hover="${esc(u.id)}" data-hover-channel-id="${esc(activeCh.id)}" title="${esc(displayU.name)} · Наведите или ПКМ для ролей">
            <span class="dc-avatar-wrap">
              ${renderAvatarCircleHtml(displayU, { sm: true, sizePx: 32, fontSizePx: 12 })}
              <span class="dc-status-dot ${uStatusCls}"></span>
            </span>
            <div class="dc-member-info">
              <div class="dc-member-name-row">
                <span class="dc-member-name"${roleColorStyle}>${esc(chName)}</span>
                ${u.isAI ? `<span class="dc-bot-tag">BOT</span>` : ''}
              </div>
              <div class="dc-member-sub">${esc(u.isAI ? (u.roleLabel || 'ИИ-агент') : (uRole ? tr(uRole.name) : `@${displayU.username || 'user'}`))}</div>
            </div>
            ${
              sMuted || sDeaf
                ? `<span class="dc-vm-flags">
                     ${sMuted ? `<span class="dc-vm-flag" title="Server Muted">${iconSvg('mic-off', 12)}</span>` : ''}
                     ${sDeaf ? `<span class="dc-vm-flag" title="Server Deafened">${iconSvg('headphones-off', 12)}</span>` : ''}
                   </span>`
                : ''
            }
          </div>
        `;
      };

      membersHtml = `
        <aside class="ch-members dc-members-sidebar">
          <div class="dc-members-scroll">
            ${inVoice.length ? `<div class="dc-members-group"><div class="dc-members-group-title">В ГОЛОСЕ — ${inVoice.length}</div>${inVoice.map((u) => renderMember(u, false)).join('')}</div>` : ''}
            ${onlineHumans.length ? `<div class="dc-members-group"><div class="dc-members-group-title">В СЕТИ — ${onlineHumans.length}</div>${onlineHumans.map((u) => renderMember(u, false)).join('')}</div>` : ''}
            ${aiBots.length ? `<div class="dc-members-group"><div class="dc-members-group-title">БОТЫ И ИИ — ${aiBots.length}</div>${aiBots.map((u) => renderMember(u, false)).join('')}</div>` : ''}
            ${offlineHumans.length ? `<div class="dc-members-group"><div class="dc-members-group-title">НЕ В СЕТИ — ${offlineHumans.length}</div>${offlineHumans.map((u) => renderMember(u, true)).join('')}</div>` : ''}
          </div>
          <div class="dc-members-footer">
            <button type="button" class="dc-register-user-btn" id="open-register-user-btn" title="Зарегистрировать нового пользователя (${esc(getNextFreeUsername(state.users))})">${iconSvg('user-plus', 14)}<span>Новый пользователь</span></button>
          </div>
        </aside>
      `;
    }

    const activePopulatedVoiceCh = voiceChannels.find(
      (v) => getChannelAccess(v, state.activeRoleId) !== 'none' && (v.activeVoiceUserIds || []).length > 0
    );
    const headerVoiceTarget = connectedVoiceCh || activePopulatedVoiceCh || voiceChannels.find((v) => getChannelAccess(v, state.activeRoleId) !== 'none');
    const displayVoiceCh =
      connectedVoiceCh ||
      (activeCh && activeCh.kind === 'voice' && (activeCh.activeVoiceUserIds || []).length > 0 ? activeCh : null) ||
      activePopulatedVoiceCh ||
      headerVoiceTarget;
    const headerVoiceUsers = (displayVoiceCh && displayVoiceCh.activeVoiceUserIds ? displayVoiceCh.activeVoiceUserIds : [])
      .map((uid) => getUser(uid))
      .filter(Boolean);
    const MAX_VISIBLE_VOICE_AVATARS = 3;

    const headerVoiceWidgetHtml = headerVoiceTarget
      ? (() => {
          const isConn = Boolean(connectedVoiceCh);
          const hasUsers = headerVoiceUsers.length > 0;
          const visibleUsers = headerVoiceUsers.slice(0, MAX_VISIBLE_VOICE_AVATARS);
          const extraCount = Math.max(0, headerVoiceUsers.length - MAX_VISIBLE_VOICE_AVATARS);

          const stackHtml = hasUsers
            ? `<div class="dc-hv-stack">
                ${visibleUsers
                  .map((u) => {
                    const isSelf = u.id === curUser.id;
                    const sMuted = modState.mutedUserIds.includes(u.id);
                    const sDeaf = modState.deafenedUserIds.includes(u.id);
                    const isSpeaking = !((isSelf && (state.voiceMuted || state.voiceDeafened)) || sMuted || sDeaf);
                    return `<span class="dc-hv-avatar-item ${isSpeaking ? 'is-speaking' : ''}" title="${esc(getChannelDisplayName(u, displayVoiceCh))}">${renderAvatarCircleHtml(u, { sm: true, sizePx: 20, fontSizePx: 9 })}</span>`;
                  })
                  .join('')}
                ${extraCount > 0 ? `<span class="dc-hv-more" tabindex="0" aria-label="Ещё ${extraCount} в голосе">+${extraCount}</span>` : ''}
              </div>`
            : '';

          const dropdownHtml =
            hasUsers && displayVoiceCh
              ? `<div class="dc-hv-dropdown" role="region" aria-label="Участники голосового канала">
                  <div class="dc-hv-dd-card">
                    <div class="dc-hv-dd-head">
                      <span class="dc-hv-dd-head-left">
                        ${iconSvg('volume', 14)}
                        <span class="dc-hv-dd-head-title">${esc(displayVoiceCh.name)}</span>
                      </span>
                      <span class="dc-hv-dd-count">${headerVoiceUsers.length}</span>
                    </div>
                    <div class="dc-hv-dd-list">
                      ${headerVoiceUsers
                        .map((u) => {
                          const uRole = getRole(u.roleId);
                          const isSelf = u.id === curUser.id;
                          const sMuted = modState.mutedUserIds.includes(u.id);
                          const sDeaf = modState.deafenedUserIds.includes(u.id);
                          const uMuted = (isSelf && state.voiceMuted) || sMuted;
                          const uDeaf = (isSelf && state.voiceDeafened) || sDeaf;
                          const isSpeaking = !uMuted && !uDeaf;
                          const canMute = canModerateVoiceTarget(displayVoiceCh, u.id, 'muteMembers');
                          const canDeaf = canModerateVoiceTarget(displayVoiceCh, u.id, 'deafenMembers');
                          const canKick = canModerateVoiceTarget(displayVoiceCh, u.id, 'kickMembers');
                          const modBtns =
                            canMute || canDeaf || canKick
                              ? `<span class="dc-hv-dd-mod" data-stop-card-click="1">
                                  ${canMute ? `<button type="button" class="dc-hv-mod-btn ${sMuted ? 'is-active' : ''}" data-voice-mod="mute" data-user-id="${esc(u.id)}" data-channel-id="${esc(displayVoiceCh.id)}" title="Server Mute">${iconSvg(sMuted ? 'mic-off' : 'mic', 12)}</button>` : ''}
                                  ${canDeaf ? `<button type="button" class="dc-hv-mod-btn ${sDeaf ? 'is-active' : ''}" data-voice-mod="deafen" data-user-id="${esc(u.id)}" data-channel-id="${esc(displayVoiceCh.id)}" title="Server Deafen">${iconSvg(sDeaf ? 'headphones-off' : 'headphones', 12)}</button>` : ''}
                                  ${canKick ? `<button type="button" class="dc-hv-mod-btn is-kick" data-voice-mod="kick" data-user-id="${esc(u.id)}" data-channel-id="${esc(displayVoiceCh.id)}" title="Выгнать из голоса">${iconSvg('close', 12)}</button>` : ''}
                                </span>`
                              : '';
                          return `
                            <div class="dc-hv-dd-row" data-ctx="member" data-ctx-id="${esc(u.id)}" data-ctx-channel-id="${esc(displayVoiceCh.id)}" data-open-user-profile="${esc(u.id)}" data-profile-channel-id="${esc(displayVoiceCh.id)}" data-user-hover="${esc(u.id)}" data-hover-channel-id="${esc(displayVoiceCh.id)}">
                              <span class="dc-vm-avatar ${isSpeaking ? 'is-speaking' : ''}">
                                ${renderAvatarCircleHtml(u, { sm: true, sizePx: 24, fontSizePx: 10 })}
                              </span>
                              <span class="dc-hv-dd-name"${!u.isAI && uRole && uRole.color ? ` style="color:${esc(uRole.color)}"` : ''}>${esc(getChannelDisplayName(u, displayVoiceCh))}</span>
                              ${
                                uMuted || uDeaf
                                  ? `<span class="dc-vm-flags">
                                       ${uMuted ? `<span class="dc-vm-flag" title="${sMuted ? 'Server Muted' : 'Микрофон выключен'}">${iconSvg('mic-off', 12)}</span>` : ''}
                                       ${uDeaf ? `<span class="dc-vm-flag" title="${sDeaf ? 'Server Deafened' : 'Звук выключен'}">${iconSvg('headphones-off', 12)}</span>` : ''}
                                     </span>`
                                  : ''
                              }
                              ${modBtns}
                            </div>
                          `;
                        })
                        .join('')}
                    </div>
                    <div class="dc-hv-dd-foot">
                      ${
                        connectedVoiceCh && connectedVoiceCh.id === displayVoiceCh.id
                          ? `<button type="button" class="dc-hv-dd-btn" data-voice-action="stage">${iconSvg('video', 13)}<span>Открыть сцену</span></button>
                             <button type="button" class="dc-hv-dd-btn is-danger" data-voice-action="leave">${iconSvg('log-out', 13)}<span>Отключиться</span></button>`
                          : `<button type="button" class="dc-hv-dd-btn is-primary" data-join-voice="${esc(displayVoiceCh.id)}">${iconSvg('volume', 13)}<span>Войти в канал</span></button>`
                      }
                    </div>
                  </div>
                </div>`
              : '';

          return `
            <div class="dc-header-voice-widget ${isConn ? 'is-connected' : ''} ${hasUsers ? 'has-users' : ''}">
              ${
                isConn
                  ? `<button type="button" class="dc-header-voice-btn is-connected ${hasUsers ? 'has-users' : ''}" data-select-channel="${esc(connectedVoiceCh.id)}" title="В голосе: ${esc(connectedVoiceCh.name)}" aria-label="В голосе: ${esc(connectedVoiceCh.name)}">${iconSvg('volume', 18)}</button>`
                  : `<button type="button" class="dc-header-voice-btn ${hasUsers ? 'has-users' : ''}" data-join-voice="${esc(headerVoiceTarget.id)}" title="Войти в голос: ${esc(headerVoiceTarget.name)}" aria-label="Войти в голос: ${esc(headerVoiceTarget.name)}">${iconSvg('volume', 18)}</button>`
              }
              ${stackHtml}
              ${dropdownHtml}
            </div>
          `;
        })()
      : '';

    container.innerHTML = `
      <div class="ch-workspace ${isDmMode ? 'is-dm-mode tg-workspace' : 'is-servers-mode dc-workspace'} ${isCompactChat ? 'chat-density-compact' : ''} ${state.mobileChatChannelsOpen ? 'mobile-ch-open' : ''} ${!isDmMode && state.chatMembersOpen ? 'mobile-members-open' : ''}">
        ${serverRailHtml}
        <aside class="ch-sidebar ${isDmMode ? 'tg-sidebar' : 'dc-channel-sidebar'}">
          ${sidebarInnerHtml}
        </aside>

        <section class="ch-main">
          <div class="ch-header ${isDmMode ? '' : 'dc-chat-header'}">
            ${
              isDmMode
                ? activeDmPeer
                  ? (() => {
                      const peerStatus = USER_STATUS_META[activeDmPeer.status] || USER_STATUS_META.online;
                      const peerRole = getRole(activeDmPeer.roleId);
                      return `
                        <div class="ch-header-left">
                          <button type="button" id="ch-mobile-channels-btn" class="btn btn-xs ch-mobile-only-btn" title="${esc(t('chat.tabDms'))}">${iconSvg('list', 13)} <span>${esc(t('chat.tabDms'))}</span></button>
                          <span class="ch-dm-avatar" style="flex-shrink:0">
                            ${renderAvatarCircleHtml(activeDmPeer, { sm: true, sizePx: 26, fontSizePx: 10 })}
                            <span class="cu-user-status-dot ${peerStatus.cls}"></span>
                          </span>
                          <span class="ch-header-title">${esc(activeDmPeer.name)}</span>
                          ${peerRole ? `<span class="ch-dm-header-role" style="--role-col:${esc(peerRole.color)}"><span class="role-dot" style="background:${esc(peerRole.color)}"></span>${esc(tr(peerRole.name))}</span>` : ''}
                          <span class="ch-header-topic mono">@${esc(activeDmPeer.username || 'user')} · ${esc(peerStatus.label)}</span>
                        </div>
                        <div class="ch-header-actions">
                          <button type="button" class="btn btn-ghost btn-xs" data-dm-quick-call="${esc(activeDmPeer.id)}" title="${esc(t('chat.call'))} ${esc(activeDmPeer.name)}">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                            <span class="cu-hide-narrow">${esc(t('chat.call'))}</span>
                          </button>
                          <button type="button" class="btn btn-xs btn-primary" data-open-invite-user="${esc(activeDmPeer.id)}" title="${esc(t('chat.invite'))}">${iconSvg('user-plus', 12)} <span>${esc(t('chat.invite'))}</span></button>
                          <button type="button" class="btn btn-ghost btn-xs" data-open-user-profile="${esc(activeDmPeer.id)}" title="${esc(t('chat.profile'))}">${iconSvg('users', 12)} <span class="cu-hide-narrow">${esc(t('chat.profile'))}</span></button>
                        </div>
                      `;
                    })()
                  : `
                    <div class="ch-header-left">
                      <button type="button" id="ch-mobile-channels-btn" class="btn btn-xs ch-mobile-only-btn" title="${esc(t('chat.tabDms'))}">${iconSvg('list', 13)} <span>${esc(t('chat.tabDms'))}</span></button>
                      <span style="color:var(--text-muted);display:inline-flex">${iconSvg('message', 15)}</span>
                      <span class="ch-header-title">${esc(t('chat.dmTitle'))}</span>
                    </div>
                  `
                : `
                  <div class="dc-header-left">
                    <button type="button" id="ch-mobile-channels-btn" class="dc-header-icon-btn ch-mobile-only-btn" title="Каналы и серверы" aria-label="Каналы и серверы">${iconSvg('list', 18)}</button>
                    <span class="dc-header-hash">${activeCh && activeCh.kind === 'voice' ? iconSvg('volume', 20) : iconSvg('hash', 20)}</span>
                    <span class="dc-header-title">${esc(activeCh ? activeCh.name : 'Чат')}</span>
                    ${activeCh && activeCh.topic ? `<span class="dc-header-divider" aria-hidden="true"></span><span class="dc-header-topic" title="${esc(activeCh.topic)}">${esc(activeCh.topic)}</span>` : ''}
                    ${chAccess !== 'edit' ? `<span class="dc-header-access-pill access-pill access-${chAccess}" style="flex-shrink:0">${ACCESS_LABELS[chAccess]}</span>` : ''}
                  </div>
                  <div class="dc-header-toolbar">
                    ${headerVoiceWidgetHtml}
                    ${activeCh ? `<button type="button" class="dc-header-icon-btn" data-open-perms="channel" data-channel-id="${esc(activeCh.id)}" title="Права доступа к каналу" aria-label="Права доступа к каналу">${iconSvg('shield', 18)}</button>` : ''}
                    <button type="button" class="dc-header-icon-btn ${state.chatMembersOpen ? 'active' : ''}" id="toggle-chat-members-btn" aria-pressed="${state.chatMembersOpen ? 'true' : 'false'}" title="Список участников" aria-label="Список участников">${iconSvg('users', 18)}</button>
                  </div>
                `
            }
          </div>

          ${voiceTopBarHtml}
          ${bodyHtml}
        </section>

        ${membersHtml}
      </div>
    `;

    const scrollBox = document.getElementById('hub-messages-scroll');
    if (scrollBox) scrollBox.scrollTop = scrollBox.scrollHeight;
  }

  // =========================================================================
  // Right Drawer: Minimal Antigravity Hover-Effort Model Menu + Embedded Widget
  // =========================================================================

  function renderRightPanel() {
    const srv = getActiveServer();
    document.querySelectorAll('.cu-brain-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.rightTab === state.rightTab);
    });
    const agentPane = document.getElementById('right-tab-agent');
    const chatPane = document.getElementById('right-tab-chat');
    if (agentPane) agentPane.classList.toggle('active', state.rightTab === 'agent');
    if (chatPane) chatPane.classList.toggle('active', state.rightTab === 'chat');

    const chatCountEl = document.getElementById('chat-tab-count');
    if (chatCountEl) chatCountEl.textContent = String((srv.teamChat || []).length);

    // 1. Minimal Antigravity Trigger Button: [Provider SVG] Model Name (Effort)
    const activeModel = getActiveModel();
    const modelBtn = document.getElementById('model-dropdown-btn');
    const modelMenu = document.getElementById('model-dropdown-menu');
    const modelOpen = state.openPopover === 'model';
    const isWidgetMode = Boolean(activeModel && activeModel.requiresGoogleAuth);

    if (modelBtn && activeModel) {
      modelBtn.setAttribute('aria-expanded', String(modelOpen));
      modelBtn.innerHTML = `
        <span class="cu-model-trigger-left">
          <span class="ag-provider-icon">${providerLogoSvg(activeModel.provider, 16)}</span>
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(activeModel.name)} (${esc(state.activeEffort)})</span>
        </span>
        ${iconSvg('chevron', 13)}
      `;
    }

    // 2. Minimal Flat Dropdown List (NO category breaks, NO inline button clutter, Hover Flyout for Effort!)
    if (modelMenu) {
      modelMenu.classList.toggle('hidden', !modelOpen);
      modelMenu.innerHTML = state.aiModelsFlat
        .map((m) => {
          const isSelected = m.id === state.activeModelId;
          const efforts = m.efforts || [];
          const hasMulti = efforts.length > 1;
          const labelText = isSelected ? `${m.name} (${state.activeEffort})` : m.name;

          return `
            <div class="ag-flat-row ${isSelected ? 'active' : ''} ${state.openModelFlyoutId === m.id ? 'flyout-open' : ''}" data-pick-model="${esc(m.id)}">
              <span class="ag-flat-left">
                <span class="ag-provider-icon">${providerLogoSvg(m.provider, 15)}</span>
                <span class="tree-label">${esc(labelText)}</span>
              </span>
              <span class="ag-flat-right">
                ${m.badge ? `<span class="ag-model-tag">${esc(m.badge)}</span>` : ''}
                ${hasMulti ? `<button type="button" class="ag-flat-arrow ag-flat-arrow-btn" data-toggle-model-flyout="${esc(m.id)}" title="Выбрать мощность">${iconSvg('chevron-left', 12)}</button>` : ''}
              </span>
              ${
                efforts.length
                  ? `
                    <div class="ag-effort-flyout" data-stop-row-click="1">
                      <div class="ag-flyout-title">Мощность</div>
                      ${efforts
                        .map((eff) => {
                          const effActive = isSelected && state.activeEffort === eff;
                          return `
                            <button type="button" class="ag-flyout-opt ${effActive ? 'active' : ''}" data-pick-model="${esc(m.id)}" data-pick-effort="${esc(eff)}">
                              <span>${esc(eff)}</span>
                              ${effActive ? iconSvg('check', 12) : ''}
                            </button>
                          `;
                        })
                        .join('')}
                    </div>
                  `
                  : ''
              }
            </div>
          `;
        })
        .join('');
    }

    // 3. Compact 1-Row Feature Toggles
    const togglesBar = document.getElementById('ai-feature-toggles-bar');
    if (togglesBar) {
      const icons = {
        kb: colorIconSvg('book', 11, 'sky'),
        mcp: colorIconSvg('plug', 11, 'emerald'),
        web: colorIconSvg('globe', 11, 'amber'),
        swarm: swarmBeeIconHtml(15)
      };
      togglesBar.innerHTML = state.aiFeatureToggles
        .map((ft) => `<button type="button" class="ai-feat-toggle ${ft.enabled ? 'active' : ''}" data-toggle-ai-feat="${esc(ft.id)}">${icons[ft.id] || '•'} <span>${esc(ft.label)}</span></button>`)
        .join('');
    }

    // 4. Role RBAC Check for Embedded AI Agent (uses dynamic role.perms.aiAgentAccess)
    const aiLoc = findFirstBranchByType('ai-board') || findFirstBranchByType('dev-board');
    const aiLocked = !canUseAiAgent(state.activeRoleId) || (aiLoc ? getBranchEffectiveAccess(aiLoc, state.activeRoleId) === 'none' : false);
    const currentRole = getRole(state.activeRoleId);

    const lockNoticeEl = document.getElementById('agent-rbac-lock');
    if (lockNoticeEl) {
      if (aiLocked) {
        lockNoticeEl.classList.remove('hidden');
        lockNoticeEl.innerHTML = `${iconSvg('lock', 13)}<span>ИИ-агент закрыт для роли «${esc(currentRole.name)}». Доступен «Чат команды».</span>`;
      } else {
        lockNoticeEl.classList.add('hidden');
      }
    }

    // 5. Embedded Antigravity Full Widget Mode
    const widgetShell = document.getElementById('antigravity-widget-shell');
    const agentFeedEl = document.getElementById('agent-feed');
    const bottomDock = document.getElementById('agent-bottom-dock');
    const widgetNeedsAuth = isWidgetMode && !state.userProfile.googleVerified && !aiLocked;

    if (widgetShell) {
      if (isWidgetMode && !aiLocked) {
        widgetShell.classList.remove('hidden');
        if (!state.userProfile.googleVerified) {
          widgetShell.innerHTML = `
            <div class="ag-widget-head">
              <span style="display:inline-flex;align-items:center;gap:6px">${providerLogoSvg('antigravity', 13)} ANTIGRAVITY EMBEDDED · HUB LACONIO</span>
              <span style="opacity:0.75">Google Auth</span>
            </div>
            <div class="ag-widget-body">
              <div class="ag-google-gate">
                <div style="font-size:12.5px;color:var(--text-primary);font-weight:600">Доступ к встроенному Antigravity защищён</div>
                <div style="font-size:11.5px;color:var(--text-secondary)">Подтвердите Google-почту команды для доступа к серверу <strong>${esc(srv.shortName)}</strong> и режиму Swarm.</div>
                <form id="ag-google-auth-form" style="display:flex;flex-direction:column;gap:8px">
                  <input id="ag-google-email-input" class="form-input" type="email" required value="${esc(state.userProfile.email)}" placeholder="team@laconio.gg" />
                  <button type="submit" class="ag-google-btn" ${state.googleAuthLoading ? 'disabled' : ''}>
                    ${state.googleAuthLoading ? '<span class="spinner-mini"></span><span>Проверка Google OAuth...</span>' : `${iconSvg('google', 15)}<span>Войти через Google</span>`}
                  </button>
                </form>
              </div>
            </div>
          `;
        } else {
          widgetShell.innerHTML = `
            <div class="ag-widget-head">
              <span style="display:inline-flex;align-items:center;gap:6px">${providerLogoSvg('antigravity', 13)} ANTIGRAVITY EMBEDDED · HUB LACONIO</span>
              <button type="button" id="ag-google-logout-btn" style="border:none;background:rgba(255,255,255,0.14);color:#fff;border-radius:4px;padding:2px 6px;font-size:10px;font-weight:600">Выйти</button>
            </div>
            <div class="ag-widget-body">
              <div class="ag-widget-status-strip"><span class="status-dot online"></span><span>Подключён к ${esc(srv.serverStatus.repo)} · Swarm готов · MCP</span></div>
              <div style="font-size:11px;color:var(--text-muted)">Аккаунт: <strong style="color:var(--text-primary)">${esc(state.userProfile.email)}</strong></div>
              <div class="cu-sparkle-chips">
                <button type="button" class="cu-sparkle-chip" data-widget-cmd="/swarm Проверить баланс сервера и обновить БЗ">${swarmBeeIconHtml(14)}<span>/swarm</span></button>
                <button type="button" class="cu-sparkle-chip" data-widget-cmd="Правка плагина на ${esc(srv.shortName)}">Правка плагина</button>
                <button type="button" class="cu-sparkle-chip" data-widget-cmd="Синхронизировать всю Базу знаний с репозиторием">Обновить БЗ</button>
              </div>
            </div>
          `;
        }
      } else {
        widgetShell.classList.add('hidden');
      }
    }

    if (agentFeedEl) agentFeedEl.classList.toggle('hidden', widgetNeedsAuth);
    if (bottomDock) bottomDock.classList.toggle('hidden', widgetNeedsAuth);

    const ghBridgeAllowed = !aiLocked && hasRolePerm(state.activeRoleId, 'githubAiBridge') && Boolean(window.LaconioGitHub || window.LaconioGitHubCore);
    const ghChips = ghBridgeAllowed
      ? `<button type="button" class="cu-sparkle-chip" data-run-scenario="gh-monitor-ci" title="Проверить статус GitHub, коммиты и упавшие CI/Actions" ${state.agentBusy ? 'disabled' : ''}>${iconSvg('github', 11)} GitHub: мониторинг и CI</button><button type="button" class="cu-sparkle-chip" data-run-scenario="gh-review-pr" title="Сделать ревью открытых PR и проверить плагины в GitHub" ${state.agentBusy ? 'disabled' : ''}>${iconSvg('github', 11)} Ревью PR и плагинов</button>`
      : '';

    const featuresMap = {};
    (state.aiFeatureToggles || []).forEach((ft) => {
      if (ft && ft.id) featuresMap[ft.id] = Boolean(ft.enabled);
    });

    if (window.LaconioAIUI && typeof window.LaconioAIUI.render === 'function') {
      try {
        if (typeof window.LaconioAIUI.isMounted === 'function' && !window.LaconioAIUI.isMounted() && typeof window.LaconioAIUI.mount === 'function') {
          window.LaconioAIUI.mount();
        }
        window.LaconioAIUI.render({
          server: srv,
          activeModel,
          activeEffort: state.activeEffort,
          aiLocked,
          lockedRoleName: currentRole ? currentRole.name : '',
          githubChipsHtml: ghChips,
          demoScenarios: srv.agentDemoScenarios || [],
          agentBusy: state.agentBusy,
          features: featuresMap,
          onFallbackPrompt: (text) => runCustomAgentPrompt(text, { skipAIUI: true })
        });
      } catch (err) {
        console.warn('[Hub Laconio] LaconioAIUI render error:', err);
      }
    } else {
      const scenListEl = document.getElementById('agent-scenarios-list');
      if (scenListEl) {
        const baseChips = (srv.agentDemoScenarios || [])
          .map((sc) => `<button type="button" class="cu-sparkle-chip" data-run-scenario="${esc(sc.id)}" title="${esc(sc.title)}" ${aiLocked || state.agentBusy ? 'disabled' : ''}>✦ ${esc(sc.shortLabel || sc.title)}</button>`)
          .join('');
        scenListEl.innerHTML = baseChips + ghChips;
      }

      const agentInput = document.getElementById('agent-input');
      const agentSendBtn = document.getElementById('agent-send-btn');
      if (agentInput) {
        agentInput.disabled = aiLocked || state.agentBusy;
        agentInput.placeholder = aiLocked ? `Недоступно для роли «${currentRole.name}»` : `Задача для ${srv.shortName} (${activeModel.name})...`;
      }
      if (agentSendBtn) agentSendBtn.disabled = aiLocked || state.agentBusy;

      if (agentFeedEl && !widgetNeedsAuth) {
        agentFeedEl.innerHTML = (srv._agentMessages || [])
          .map((m) => {
            if (m.role === 'user') return `<div class="agent-bubble user"><div>${esc(m.text)}</div></div>`;
            const mClass = getModelClass(m.modelName || m.modelId);
            const stepsHtml = m.steps && m.steps.length
              ? `<div class="trace-steps">${m.steps.map((st) => `<div class="trace-step ${st.state === 'done' ? 'done' : st.state === 'active' ? 'active' : ''}"><span class="trace-icon">${st.state === 'done' ? `<span style="color:var(--cu-green)">${iconSvg('check', 11)}</span>` : st.state === 'active' ? `<span class="spinner-mini"></span>` : `<span style="width:5px;height:5px;border-radius:50%;background:var(--text-muted)"></span>`}</span><span>${esc(st.title)}</span></div>`).join('')}</div>`
              : '';
            const actionsHtml = m.actions && m.actions.length
              ? `<div class="agent-result-actions">${m.actions
                  .map((a) => {
                    if (a.action === 'gh-ai-action' || a.ghActionId) {
                      const cls = a.kind === 'primary' ? 'btn-primary' : a.kind === 'danger' ? 'btn-danger-soft' : '';
                      return `<button type="button" class="btn btn-xs ${cls}" data-gh-ai-action="${esc(a.ghActionId || a.id || '')}" data-gh-ai-payload="${esc(JSON.stringify(a.payload || {}))}" data-gh-ai-requires-approval="${a.requiresApproval ? '1' : '0'}">${esc(a.label)}</button>`;
                    }
                    if (a.action === 'open-kb') return `<button type="button" class="btn btn-xs btn-primary" data-open-kb="${esc(a.value)}">${esc(a.label)}</button>`;
                    if (a.action === 'open-task') return `<button type="button" class="btn btn-xs btn-success-soft" data-open-task="${esc(a.value)}">${esc(a.label)}</button>`;
                    return `<button type="button" class="btn btn-xs" data-branch-id="${esc(a.value)}">${esc(a.label)}</button>`;
                  })
                  .join('')}</div>`
              : '';
            return `<div class="agent-bubble assistant"><div class="agent-bubble-header"><span class="model-badge ${mClass}">${esc(m.modelName || 'Gemini 4 Neon')}</span><span style="color:var(--text-muted)">${esc(m.time)}</span></div>${stepsHtml}${m.text ? `<div>${formatAgentMd(m.text)}</div>` : ''}${actionsHtml}</div>`;
          })
          .join('');
        agentFeedEl.scrollTop = agentFeedEl.scrollHeight;
      }
    }

    // Sync Right Drawer Team Chat with active text channel
    const activeTextCh = getActiveTextChannel(srv);
    const textChAccess = getChannelAccess(activeTextCh, state.activeRoleId);
    const canChatWrite = canComment(textChAccess);
    const panelChBar = document.getElementById('panel-chat-channel-bar');
    if (panelChBar && activeTextCh) {
      panelChBar.innerHTML = `
        <span style="display:inline-flex;align-items:center;gap:5px;min-width:0">
          ${textChAccess === 'none' ? iconSvg('lock', 12) : iconSvg('hash', 12)}
          <span class="tree-label">${esc(activeTextCh.name)}</span>
        </span>
        <button type="button" class="btn btn-xs btn-ghost" data-open-special="discord-hub" style="padding:1px 6px;font-size:11px">Все каналы →</button>
      `;
    }

    const panelChatFeed = document.getElementById('panel-chat-feed');
    if (panelChatFeed) {
      if (!activeTextCh || textChAccess === 'none') {
        panelChatFeed.innerHTML = `<div style="padding:24px 12px;text-align:center;color:var(--text-muted);font-size:12px">${iconSvg('lock', 16)}<div style="margin-top:6px">Нет доступа к #${esc(activeTextCh ? activeTextCh.name : '')} для роли «${esc(currentRole.name)}».</div></div>`;
      } else {
        panelChatFeed.innerHTML = (activeTextCh.messages || []).map((m) => renderChatMessageHtml(m, activeTextCh)).join('');
        panelChatFeed.scrollTop = panelChatFeed.scrollHeight;
      }
    }

    const chatCountElSync = document.getElementById('chat-tab-count');
    if (chatCountElSync && activeTextCh) chatCountElSync.textContent = String((activeTextCh.messages || []).length);

    const panelInput = document.getElementById('panel-chat-input');
    const panelSend = document.getElementById('panel-chat-send-btn');
    if (panelInput) {
      panelInput.disabled = !canChatWrite;
      panelInput.placeholder = canChatWrite
        ? `Написать в #${activeTextCh ? activeTextCh.name : 'чат'}...`
        : `Чат недоступен для роли «${currentRole.name}»`;
    }
    if (panelSend) panelSend.disabled = !canChatWrite;
  }

  // =========================================================================
  // Live AI Scenario Execution & Custom Prompt Runner
  // =========================================================================

  function runAgentScenario(scenarioId) {
    if (state.agentBusy) return;
    if (scenarioId === 'gh-monitor-ci') {
      runCustomAgentPrompt('GitHub: покажи мониторинг, открытые PR и упавшие CI/Actions');
      return;
    }
    if (scenarioId === 'gh-review-pr') {
      runCustomAgentPrompt('GitHub: сделай ревью открытых PR и проверь статус плагинов');
      return;
    }
    const srv = getActiveServer();
    const aiLoc = findFirstBranchByType('ai-board') || findFirstBranchByType('dev-board');
    if (aiLoc && getBranchEffectiveAccess(aiLoc, state.activeRoleId) === 'none') {
      showToast(`ИИ-агент закрыт для роли «${getRole(state.activeRoleId).name}»`, 'warning');
      return;
    }
    const scenario = (srv.agentDemoScenarios || []).find((s) => s.id === scenarioId);
    if (!scenario) return;

    const model = getActiveModel();
    if (model.requiresGoogleAuth && !state.userProfile.googleVerified) {
      state.rightPanelOpen = true;
      state.rightTab = 'agent';
      renderAll();
      showToast('Подтвердите Google-почту во встроенном Antigravity виджете', 'warning');
      return;
    }

    const aiSplitScen =
      window.LaconioAISplit && typeof window.LaconioAISplit.getState === 'function'
        ? window.LaconioAISplit.getState()
        : null;
    if (!(aiSplitScen && aiSplitScen.open && aiSplitScen.isAI)) {
      state.rightPanelOpen = true;
    }
    state.rightTab = 'agent';
    state.agentBusy = true;

    srv._agentMessages.push({ id: `ag-u-${Date.now()}`, role: 'user', time: 'Только что', text: scenario.prompt });
    const assistantMsg = {
      id: `ag-a-${Date.now()}`,
      role: 'assistant',
      modelId: model.id,
      modelName: `${model.name} (${state.activeEffort})`,
      time: 'Только что',
      steps: scenario.steps.map((s, idx) => ({ title: s.title, state: idx === 0 ? 'active' : 'pending' })),
      text: '',
      actions: []
    };
    srv._agentMessages.push(assistantMsg);
    renderAll();

    let stepIdx = 0;
    const tick = () => {
      if (stepIdx < assistantMsg.steps.length) {
        assistantMsg.steps[stepIdx].state = 'done';
        stepIdx += 1;
        if (stepIdx < assistantMsg.steps.length) {
          assistantMsg.steps[stepIdx].state = 'active';
          renderRightPanel();
          setTimeout(tick, 350);
          return;
        }
      }

      const actions = applyScenarioMutations(srv, scenario, model);
      assistantMsg.text = scenario.responseSummary;
      assistantMsg.actions = actions;
      srv._executedScenarios.add(scenario.id);
      state.agentBusy = false;
      renderAll();

      const primary = actions[0];
      showToast(
        `${model.name}: ${scenario.shortLabel || scenario.title} — обновлено`,
        'success',
        primary ? primary.label : null,
        primary
          ? () => {
              if (primary.action === 'open-kb') openKbArticle(primary.value);
              else if (primary.action === 'open-task') {
                const devBr = findFirstBranchByType('dev-board');
                if (devBr) selectBranch(devBr.branch.id);
                openTaskDetailModal(primary.value);
              }
            }
          : null
      );
    };
    setTimeout(tick, 350);
  }

  function applyScenarioMutations(srv, scenario, model) {
    const mut = scenario.mutations || {};
    const actions = [];

    if (mut.kbUpdate) {
      const art = ((srv.knowledgeBase && srv.knowledgeBase.articles) || []).find((a) => a.id === mut.kbUpdate.articleId);
      if (art) {
        if (mut.kbUpdate.recipeRowId && mut.kbUpdate.updatedCells && art.recipeTable) {
          const row = art.recipeTable.rows.find((r) => r.id === mut.kbUpdate.recipeRowId);
          if (row) {
            if (!row._previousCells) row._previousCells = row.cells.slice();
            row.cells = mut.kbUpdate.updatedCells.slice();
            row.flagged = false;
            row.updatedByAi = true;
          }
        }
        if (mut.kbUpdate.logEntry) {
          art.autoUpdateHistory = art.autoUpdateHistory || [];
          art.autoUpdateHistory.unshift({
            commit: mut.kbUpdate.logEntry.commit,
            agentModel: model.name,
            date: 'Только что',
            summary: mut.kbUpdate.logEntry.summary,
            filesChanged: mut.kbUpdate.logEntry.filesChanged || [],
            _isNew: true
          });
        }
        art.updatedAt = 'Только что';
        art.updatedBy = model.name;
        art._justUpdated = true;
        actions.push({ label: `БЗ: ${art.title.split('—')[0].trim()}`, action: 'open-kb', value: art.id });
      }
    }

    if (mut.devTaskUpdate) {
      const t = (srv.devTasks || []).find((dt) => dt.id === mut.devTaskUpdate.taskId);
      if (t) {
        t.status = mut.devTaskUpdate.newStatus || 'ai_review';
        t._fresh = true;
        t.aiProposal = Object.assign({}, mut.devTaskUpdate.aiProposal, { agentModel: model.name, awaitingHumanApproval: true });
        t.comments = t.comments || [];
        t.comments.push({ authorId: 'gemini-agent', time: 'Только что', text: `Правка применена (${model.name} · ${state.activeEffort}) и синхронизирована с Базой знаний. Жду одобрения разработчика.` });
        actions.push({ label: `Проверить ${t.code}`, action: 'open-task', value: t.id });
      }
    }

    if (mut.devTaskCreate) {
      const existing = (srv.devTasks || []).find((dt) => dt.id === mut.devTaskCreate.id);
      if (!existing) {
        const clone = JSON.parse(JSON.stringify(mut.devTaskCreate));
        clone._fresh = true;
        if (clone.aiProposal) clone.aiProposal.agentModel = model.name;
        srv.devTasks.unshift(clone);
      }
      actions.push({ label: `Проверить ${mut.devTaskCreate.code}`, action: 'open-task', value: mut.devTaskCreate.id });
    }

    if (mut.newAiTask) {
      const existingAi = (srv.aiTasks || []).find((at) => at.id === mut.newAiTask.id);
      const aiObj = Object.assign({}, mut.newAiTask, { agentModel: model.name, _fresh: true });
      if (!existingAi) srv.aiTasks.unshift(aiObj);
      else Object.assign(existingAi, aiObj);
      const aiBr = findFirstBranchByType('ai-board');
      if (aiBr) actions.push({ label: 'ИИ-Агент', action: 'open-branch', value: aiBr.branch.id });
    }

    srv._activityLog.unshift({ id: `act-${Date.now()}`, time: 'Только что', model: model.name, text: `${scenario.shortLabel || scenario.title}: обновлена БЗ и отправлено на проверку.` });
    return actions;
  }

  function runCustomAgentPrompt(promptText, opts) {
    const trimmed = String(promptText == null ? '' : promptText).trim();
    if (state.agentBusy || !trimmed) return;
    const srv = getActiveServer();
    const aiLoc = findFirstBranchByType('ai-board') || findFirstBranchByType('dev-board');
    const aiLocked = !canUseAiAgent(state.activeRoleId) || (aiLoc ? getBranchEffectiveAccess(aiLoc, state.activeRoleId) === 'none' : false);
    if (aiLocked) {
      showToast(`ИИ-агент закрыт для роли «${getRole(state.activeRoleId).name}»`, 'warning');
      return;
    }

    const ghBridge =
      (window.LaconioGitHub && window.LaconioGitHub.aiBridge) ||
      (window.LaconioGitHubCore && window.LaconioGitHubCore.aiBridge) ||
      null;
    if (ghBridge && typeof ghBridge.handlePrompt === 'function') {
      let ghRes = null;
      try {
        ghRes = ghBridge.handlePrompt(trimmed, buildLaconioContext());
      } catch (err) {
        console.warn('[Hub Laconio] GitHub AI Bridge error:', err);
      }
      if (ghRes && ghRes.handled) {
        const aiSplit = window.LaconioAISplit && typeof window.LaconioAISplit.getState === 'function'
          ? window.LaconioAISplit.getState()
          : null;
        if (!(aiSplit && aiSplit.open && aiSplit.isAI)) {
          state.rightPanelOpen = true;
        }
        state.rightTab = 'agent';
        state.agentBusy = true;
        const model = getActiveModel();
        srv._agentMessages.push({ id: `ag-u-${Date.now()}`, role: 'user', time: 'Только что', text: trimmed });
        const assistantMsg = {
          id: `ag-a-${Date.now()}`,
          role: 'assistant',
          modelId: model.id,
          modelName: `${model.name} · GitHub Bridge`,
          time: 'Только что',
          steps: [
            { title: 'Проверка прав доступа GitHub AI Bridge', state: 'active' },
            { title: ghRes.title || 'Анализ репозиториев, PR и CI/Actions', state: 'pending' }
          ],
          text: '',
          actions: []
        };
        srv._agentMessages.push(assistantMsg);
        renderAll();

        let ghStep = 0;
        const finishGhStep = () => {
          assistantMsg.steps[ghStep].state = 'done';
          ghStep += 1;
          if (ghStep < assistantMsg.steps.length) {
            assistantMsg.steps[ghStep].state = 'active';
            renderRightPanel();
            setTimeout(finishGhStep, 220);
            return;
          }
          assistantMsg.text = ghRes.markdown || ghRes.title || 'Анализ GitHub завершён.';
          assistantMsg.actions = Array.isArray(ghRes.actions)
            ? ghRes.actions.map((act) => ({
                action: 'gh-ai-action',
                ghActionId: act.id,
                label: act.label,
                kind: act.kind || 'default',
                payload: act.payload || {},
                requiresApproval: Boolean(ghRes.requiresApproval)
              }))
            : [];
          state.agentBusy = false;
          renderAll();
        };
        setTimeout(finishGhStep, 220);
        return;
      }
    }

    const aiUiReady = Boolean(
      window.LaconioAIUI &&
      typeof window.LaconioAIUI.submitPrompt === 'function' &&
      (typeof window.LaconioAIUI.isMounted !== 'function' || window.LaconioAIUI.isMounted())
    );
    const engineConfigured = Boolean(
      window.LaconioAIEngine &&
      typeof window.LaconioAIEngine.isConfigured === 'function' &&
      window.LaconioAIEngine.isConfigured()
    );
    const isDirectStudioCmd = /^\/(image|settings|clear)(\s|$)/i.test(trimmed);
    if (aiUiReady && !(opts && opts.skipAIUI) && (engineConfigured || isDirectStudioCmd)) {
      const aiSplit = window.LaconioAISplit && typeof window.LaconioAISplit.getState === 'function'
        ? window.LaconioAISplit.getState()
        : null;
      if (!(aiSplit && aiSplit.open && aiSplit.isAI)) {
        state.rightPanelOpen = true;
      }
      state.rightTab = 'agent';
      renderTopbar();
      renderRightPanel();
      window.LaconioAIUI.submitPrompt(trimmed);
      return;
    }

    const lower = trimmed.toLowerCase();
    for (const sc of srv.agentDemoScenarios || []) {
      if (
        (sc.id === 'sc-rebalance-factory' && (lower.includes('каркас') || lower.includes('титан'))) ||
        (sc.id === 'sc-cannon-design' && lower.includes('пушк')) ||
        (sc.id === 'sc-alcohol-cooking' && (lower.includes('алкогол') || lower.includes('таверн')))
      ) {
        runAgentScenario(sc.id);
        return;
      }
    }

    const aiSplitDemo = window.LaconioAISplit && typeof window.LaconioAISplit.getState === 'function'
      ? window.LaconioAISplit.getState()
      : null;
    if (!(aiSplitDemo && aiSplitDemo.open && aiSplitDemo.isAI)) {
      state.rightPanelOpen = true;
    }
    state.rightTab = 'agent';
    state.agentBusy = true;
    const model = getActiveModel();
    const swarmEnabled = state.aiFeatureToggles.some((f) => f.id === 'swarm' && f.enabled) || lower.startsWith('/swarm');

    srv._agentMessages.push({ id: `ag-u-${Date.now()}`, role: 'user', time: 'Только что', text: trimmed });
    const assistantMsg = {
      id: `ag-a-${Date.now()}`,
      role: 'assistant',
      modelId: model.id,
      modelName: `${model.name} (${state.activeEffort})`,
      time: 'Только что',
      steps: [
        { title: `Чтение Базы знаний и профайлера «${srv.shortName}»`, state: 'active' },
        { title: swarmEnabled ? 'Координация Swarm-воркеров' : `Анализ узкого места на ${srv.serverStatus.host}`, state: 'pending' },
        { title: 'Фиксация результата в ИИ-Агенте', state: 'pending' }
      ],
      text: '',
      actions: []
    };
    srv._agentMessages.push(assistantMsg);
    renderAll();

    let idx = 0;
    const stepFn = () => {
      assistantMsg.steps[idx].state = 'done';
      idx += 1;
      if (idx < assistantMsg.steps.length) {
        assistantMsg.steps[idx].state = 'active';
        renderRightPanel();
        setTimeout(stepFn, 330);
        return;
      }
      const nextCode = `AI-${300 + (srv.aiTasks || []).length}`;
      srv.aiTasks.unshift({
        id: `ai-custom-${Date.now()}`,
        code: nextCode,
        topic: swarmEnabled ? 'Swarm-операции' : 'Авто-рефакторинг и баги',
        title: trimmed.slice(0, 68),
        agentModel: model.name,
        status: 'completed',
        duration: '8 сек',
        repoCommit: Math.random().toString(16).slice(2, 9),
        kbUpdatedTitle: ((srv.knowledgeBase && srv.knowledgeBase.articles && srv.knowledgeBase.articles[0]) || {}).title || null,
        summary: `Выполнено через ${model.name} (${state.activeEffort}) для сервера «${srv.shortName}».`,
        linkedDevTaskCode: null,
        _fresh: true
      });
      const aiBr = findFirstBranchByType('ai-board');
      assistantMsg.text = `Готово! Запрос обработан моделью **${model.name}** (\`${state.activeEffort}\`) и записан в ИИ-Агент как **${nextCode}**.`;
      assistantMsg.actions = aiBr ? [{ label: 'Открыть ИИ-Агент', action: 'open-branch', value: aiBr.branch.id }] : [];
      state.agentBusy = false;
      renderAll();
    };
    setTimeout(stepFn, 330);
  }

  // =========================================================================
  // Modals (Space Icon Customizer, Profile, Permissions, Task Detail, New Task, New Server, New Branch)
  // =========================================================================

  function openModal(modalObj) {
    state.openPopover = null;
    state.modal = modalObj;
    renderTopbar();
    renderMainCanvas();
    renderRightPanel();
    renderModal();
  }

  function openPermissionsModal(targetSpec, initialTab, focusUserId) {
    openModal({
      type: 'permissions',
      target: targetSpec,
      rbacTab: initialTab || (focusUserId ? 'users' : 'roles'),
      selectedEntityId: focusUserId || (initialTab === 'users' ? null : 'coder')
    });
  }
  function buildClickUpTasksContext() {
    return {
      getActiveServer: () => getActiveServer(),
      getUsers: () => state.users || [],
      getRoles: () => state.roles || [],
      getCurrentSimUser: () => getCurrentSimUser(),
      getActiveRoleId: () => state.activeRoleId,
      getBranchEffectiveAccess: (loc, roleId) => getBranchEffectiveAccess(loc, roleId),
      getEffectiveAccess: (entity, roleId) => getEffectiveAccess(entity, roleId),
      canEdit: (access) => canEdit(access),
      canComment: (access) => canComment(access),
      hasRolePerm: (roleId, perm) => hasRolePerm(roleId, perm),
      renderAvatarCircleHtml: (user, opts) => renderAvatarCircleHtml(user, opts),
      approveTask: (taskId) => approveTask(taskId),
      rejectTask: (taskId) => rejectTask(taskId),
      openKbArticle: (articleId) => openKbArticle(articleId),
      openPermissionsModal: (kind, opts) => {
        const o = opts || {};
        openPermissionsModal({ kind, spaceId: o.spaceId, folderId: o.folderId, branchId: o.branchId, taskId: o.taskId });
      },
      openNewTaskModal: (defaultStatus, opts) => {
        const o = opts || {};
        const sc = o.scope || state.tasksScope || {};
        openNewTaskModal(defaultStatus || 'backlog', {
          spaceId: sc.spaceId || undefined,
          branchId: sc.kind === 'list' ? sc.listId : undefined
        });
      },
      selectBranch: (branchId) => selectBranch(branchId),
      openChannelModal: (chId, kind) => openChannelModal(chId || null, kind || 'text'),
      createSpaceBranch: (opts) => {
        const srv = getActiveServer();
        const o = opts || {};
        const sp = (srv.spaces || []).find((s) => s.id === o.spaceId);
        if (!sp || !o.name) return null;
        const fl = o.folderId ? (sp.folders || []).find((f) => f.id === o.folderId) : null;
        const type = o.type || 'dev-board';
        const iconMap = { 'dev-board': 'list', chat: 'message', kb: 'book', 'ai-board': 'sparkles' };
        const br = {
          id: `${type === 'chat' ? 'ch' : type === 'kb' ? 'kb' : type === 'ai-board' ? 'ai' : 'list'}-${Date.now().toString(36)}`,
          name: String(o.name).trim(),
          type,
          icon: iconMap[type] || 'list',
          description: String(o.description || '').trim(),
          isPrivate: Boolean(o.isPrivate),
          permissions: { owner: 'edit', partner: 'view', coder: 'edit', designer: 'view', moderator: 'none' },
          userOverrides: []
        };
        if (fl) {
          if (!Array.isArray(fl.lists)) fl.lists = Array.isArray(fl.branches) ? fl.branches : [];
          fl.lists.push(br);
        } else {
          sp.lists = Array.isArray(sp.lists) ? sp.lists : [];
          sp.lists.push(br);
        }
        renderSidebar();
        refreshBadges();
        if (activeLoadedAccountId) saveAccountWorkspaceSnapshot(activeLoadedAccountId);
        return br;
      },
      onScopeChange: (nextScope) => {
        state.tasksScope = nextScope;
        if (nextScope && nextScope.kind === 'list' && nextScope.listId) {
          state.activeBranchId = nextScope.listId;
        }
        if (nextScope && nextScope.spaceId) {
          state.expandedSpaceId = nextScope.spaceId;
        }
      },
      saveWorkspace: () => {
        if (activeLoadedAccountId) return saveAccountWorkspaceSnapshot(activeLoadedAccountId);
      },
      syncGlobalShell: () => {
        renderSidebar();
        refreshBadges();
      },
      showToast: (msg, type) => showToast(msg, type)
    };
  }

  function openTaskDetailModal(taskId) {
    if (window.LaconioClickUpTasks && typeof window.LaconioClickUpTasks.openTaskModal === 'function') {
      window.LaconioClickUpTasks.openTaskModal(taskId, buildClickUpTasksContext());
      return;
    }
    openModal({ type: 'task-detail', taskId });
  }
  function openNewTaskModal(defaultStatus, opts) {
    if (window.LaconioQuickTask && typeof window.LaconioQuickTask.open === 'function') {
      window.LaconioQuickTask.open(Object.assign({ defaultStatus: defaultStatus || 'backlog' }, opts || {}));
      return;
    }
    openModal({ type: 'new-task', defaultStatus: defaultStatus || 'backlog' });
  }
  function openInviteUserModal(peerUserId) {
    if (!peerUserId || peerUserId === getCurrentSimUser().id) return;
    closeUserHoverCard();
    openModal({
      type: 'invite-user',
      peerUserId,
      search: '',
      destinations: collectInviteDestinations()
    });
    requestAnimationFrame(() => {
      const inp = document.getElementById('invite-picker-search');
      if (inp) inp.focus();
    });
  }
  function openProfileModal(initialTab, opts) {
    stopMicTest();
    stopAvatarCameraStream();
    state.pttListening = false;
    const o = opts || {};
    const curUser = getCurrentSimUser();
    const p = state.userProfile;
    const curType = curUser.avatarType || (curUser.avatarImageUrl ? 'image' : curUser.avatarEmojiChar || curUser.avatarEmojiImage ? 'emoji' : 'initials');
    openModal({
      type: 'profile',
      activeTab: initialTab || 'profile',
      draftDisplayName: curUser.name || p.name,
      draftUsername: curUser.username || p.username || 'username1',
      draftStatus: curUser.id === 'u-alexey' ? (p.status || 'online') : (curUser.status || 'online'),
      draftDefaultModelId: p.defaultModelId || 'gemini-4-neon',
      draftPrefAi: Boolean(p.prefs && p.prefs.notifyAiApproval),
      draftPrefSound: Boolean(p.prefs && p.prefs.notifyChatSound),
      draftPrefCompact: Boolean(p.prefs && p.prefs.compactCards),
      draftVoice: Object.assign({}, p.voiceSettings || {}),
      draftChat: Object.assign({}, p.chatSettings || {}),
      draftColor: curUser.avatarColor || p.avatarColor,
      draftAvatarTab: curType,
      draftAvatarType: curType,
      draftEmojiChar: curUser.avatarEmojiChar || '🔥',
      draftEmojiImage: curUser.avatarEmojiImage || '',
      draftEmojiCat: 'Popular',
      draftEmojiSearch: '',
      draftImageUrl: curUser.avatarImageUrl || null,
      draftCropSrc: null,
      cropPanX: 0,
      cropPanY: 0,
      cropZoom: 1,
      cropFitW: 172,
      cropFitH: 172,
      cropCircleD: 172,
      cameraFacing: 'user',
      cameraActive: false,
      cameraError: '',
      draftTheme: state.theme,
      themeDropdownOpen: false
    });
    if (o.scrollToAccounts) {
      requestAnimationFrame(() => {
        setTimeout(() => {
          const sec = document.getElementById('prof-auth-account-section');
          if (!sec) return;
          try {
            sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } catch (_) {
            sec.scrollIntoView();
          }
          sec.classList.remove('auth-section-highlight');
          void sec.offsetWidth;
          sec.classList.add('auth-section-highlight');
          setTimeout(() => {
            if (sec && sec.classList) sec.classList.remove('auth-section-highlight');
          }, 1800);
        }, 40);
      });
    }
  }

  function captureActiveProfileModalTabDrafts(opts) {
    if (!state.modal || state.modal.type !== 'profile') return;
    const m = state.modal;
    const bakePendingCrop = Boolean(opts && opts.bakeCrop);
    const nInp = document.getElementById('prof-name');
    const uInp = document.getElementById('prof-username');
    const stEl = document.getElementById('prof-status');
    const thEl = document.getElementById('prof-theme');
    const dmEl = document.getElementById('prof-default-model');
    const pAi = document.getElementById('prof-pref-ai');
    const pSnd = document.getElementById('prof-pref-sound');
    const pCmp = document.getElementById('prof-pref-compact');
    if (nInp) m.draftDisplayName = nInp.value;
    if (uInp) m.draftUsername = uInp.value;
    if (stEl) m.draftStatus = stEl.value;
    if (thEl) m.draftTheme = thEl.value;
    if (dmEl) m.draftDefaultModelId = dmEl.value;
    if (pAi) m.draftPrefAi = pAi.checked;
    if (pSnd) m.draftPrefSound = pSnd.checked;
    if (pCmp) m.draftPrefCompact = pCmp.checked;

    if (bakePendingCrop && m.draftCropSrc) {
      const baked = bakeCroppedAvatarToDataUrl();
      if (baked && isValidImageDataUrl(baked)) {
        m.draftImageUrl = baked;
        m.draftCropSrc = null;
        m.draftAvatarType = 'image';
      }
    }

    // Voice tab inputs
    const inDev = document.getElementById('vs-input-device');
    const outDev = document.getElementById('vs-output-device');
    const inVol = document.getElementById('vs-input-vol');
    const outVol = document.getElementById('vs-output-vol');
    const sens = document.getElementById('vs-sens-db');
    const autoS = document.getElementById('vs-auto-sens');
    const pttD = document.getElementById('vs-ptt-delay');
    const ns = document.getElementById('vs-noise');
    const br = document.getElementById('vs-bitrate');
    const ec = document.getElementById('vs-echo');
    const agc = document.getElementById('vs-agc');
    const dc = document.getElementById('vs-confirm-dc');
    if (inDev || outDev || inVol || ns || ec) {
      m.draftVoice = Object.assign({}, state.userProfile.voiceSettings || {}, m.draftVoice || {});
      if (inDev) m.draftVoice.inputDevice = inDev.value;
      if (outDev) m.draftVoice.outputDevice = outDev.value;
      if (inVol) m.draftVoice.inputVolume = Number(inVol.value);
      if (outVol) m.draftVoice.outputVolume = Number(outVol.value);
      if (sens) m.draftVoice.sensitivityDb = Number(sens.value);
      if (autoS) m.draftVoice.autoSensitivity = autoS.checked;
      if (pttD) m.draftVoice.pttDelayMs = Number(pttD.value);
      if (ns) m.draftVoice.noiseSuppression = ns.value;
      if (br) m.draftVoice.bitrateKbps = Number(br.value);
      if (ec) m.draftVoice.echoCancellation = ec.checked;
      if (agc) m.draftVoice.autoGainControl = agc.checked;
      if (dc) m.draftVoice.confirmDisconnect = dc.checked;
    }

    // Chat tab inputs
    const dens = document.getElementById('cs-density');
    const notf = document.getElementById('cs-notify');
    const emb = document.getElementById('cs-embeds');
    const ent = document.getElementById('cs-enter');
    const vsnd = document.getElementById('cs-voice-sounds');
    if (dens || notf || emb || ent || vsnd) {
      m.draftChat = Object.assign({}, state.userProfile.chatSettings || {}, m.draftChat || {});
      if (dens) m.draftChat.displayDensity = dens.value;
      if (notf) m.draftChat.notifyLevel = notf.value;
      if (emb) m.draftChat.showEmbeds = emb.checked;
      if (ent) m.draftChat.enterToSend = ent.checked;
      if (vsnd) m.draftChat.voiceSounds = vsnd.checked;
    }

    // Appearance tab inputs
    const fRange = document.getElementById('pref-font-size-range');
    const langSel = document.getElementById('pref-lang-select');
    const tzSel = document.getElementById('pref-tz-select');
    const notifyTz = document.getElementById('pref-notify-tz');
    const dateFmtSel = document.getElementById('pref-date-format-select');
    const weekRadio = document.querySelector('input[name="pref-week-start"]:checked');
    const timeRadio = document.querySelector('input[name="pref-time-format"]:checked');
    if (fRange || langSel || tzSel || dateFmtSel) {
      const cur = Object.assign({}, m.draftAppearance || {}, getActiveUserPrefs());
      if (fRange) cur.fontSizePx = Number(fRange.value);
      if (langSel) cur.languageChoice = langSel.value;
      if (tzSel) cur.timezone = tzSel.value;
      if (notifyTz) cur.notifyTimezoneChange = notifyTz.checked;
      if (dateFmtSel) cur.dateFormat = dateFmtSel.value;
      if (weekRadio) cur.weekStart = weekRadio.value;
      if (timeRadio) cur.timeFormat = timeRadio.value;
      m.draftAppearance = cur;
    }
  }
  function markProfileModalDirty() {
    if (!state.modal || state.modal.type !== 'profile') return;
    state.modal.isDirty = true;
    const bar = document.querySelector('#modal-root .dc-settings-save-bar');
    if (bar) bar.classList.add('is-dirty');
    const msg = document.querySelector('#modal-root .dc-settings-save-msg');
    if (msg) msg.textContent = 'Аккуратнее — у вас есть несохранённые изменения!';
  }

  function openNewServerModal() { openModal({ type: 'new-server', draftColor: '#3b82f6' }); }
  function openNewBranchModal(spaceId, folderId) { openModal({ type: 'new-branch', spaceId, folderId: folderId || null }); }
  function openNewFolderModal(spaceId) { openModal({ type: 'new-folder', spaceId }); }
  function openUserProfileCardModal(userId, channelId) {
    const srv = getActiveServer();
    const chId = channelId || (state.specialView === 'discord-hub' || state.specialView === 'chat-hub' ? (getActiveChannel(srv) || {}).id : null);
    openModal({ type: 'user-profile-card', userId, channelId: chId || null });
  }
  function openRegisterUserModal() {
    openModal({
      type: 'register-user',
      allocatedUsername: getNextFreeUsername(state.users),
      draftRoleId: 'coder'
    });
  }
  function openRolesModal(selectedRoleId) {
    normalizeRolesWithDefaultPerms(state.roles);
    const sorted = getSortedRoles();
    const defId = selectedRoleId || (sorted[1] ? sorted[1].id : sorted[0].id);
    openModal({
      type: 'roles-studio',
      studioRoleId: defId,
      studioSubTab: 'display',
      studioPermSearch: ''
    });
  }

  function openChatSpaceModal(chatSpaceId, initialTab) {
    const srv = getActiveServer();
    const existing = chatSpaceId ? getChatSpaces(srv).find((s) => s.id === chatSpaceId) : null;
    const settings = (existing && existing.settings) || {};
    const initIconTab = existing
      ? existing.iconType === 'image'
        ? 'image'
        : existing.iconType === 'emoji'
        ? 'emoji'
        : existing.iconType === 'letter'
        ? 'letter'
        : 'icon'
      : 'icon';
    openModal({
      type: 'chat-space',
      chatSpaceId: chatSpaceId || null,
      activeTab: initialTab || 'overview',
      draftName: existing ? existing.name : '',
      draftLetter: existing ? existing.shortLetter || existing.name[0] : 'С',
      draftColor: existing ? existing.color || '#7b68ee' : '#7b68ee',
      draftIconTab: initIconTab,
      draftIconValue: existing ? existing.iconValue || 'users' : 'users',
      draftEmojiChar: existing ? existing.emojiChar || '💬' : '💬',
      draftEmojiImage: existing ? existing.emojiImage || '1f4ac.png' : '1f4ac.png',
      draftEmojiCat: 'Popular',
      draftEmojiSearch: '',
      draftImageUrl: existing ? existing.imageDataUrl || null : null,
      draftDesc: existing ? existing.description || '' : '',
      draftSystemCh: settings.systemChannelId || '',
      draftAfkCh: settings.afkChannelId || '',
      draftAfkMin: settings.afkTimeoutMin !== undefined ? Number(settings.afkTimeoutMin) : 0,
      draftNotify: settings.defaultNotify || 'mentions',
      draftAllowCreate: Boolean(settings.allowMemberCreateChannels),
      draftAllowMentionAll: settings.allowMentionAll !== false,
      draftPerms: existing
        ? JSON.parse(JSON.stringify(existing.permissions))
        : { owner: 'edit', partner: 'edit', coder: 'comment', designer: 'comment', moderator: 'comment' },
      draftUserOverrides: existing ? JSON.parse(JSON.stringify(existing.userOverrides || [])) : [],
      auditSearch: '',
      auditDateFrom: '',
      auditDateTo: '',
      auditRange: 'all',
      auditUser: 'all',
      auditCategory: 'all',
      confirmDeleteOpen: false,
      confirmDeleteText: '',
      csRolesSubMode: 'constructor', // 'constructor' | 'server-access'
      studioRoleId: (getSortedRoles()[1] || getSortedRoles()[0]).id,
      studioSubTab: 'display',
      studioPermSearch: ''
    });
  }

  // Live Mic Test (attempts getUserMedia gracefully, falls back to clean visual waveform)
  let micTestHandle = null;
  let micTestStream = null;
  let micTestCtx = null;

  function stopMicTest() {
    state.micTestActive = false;
    if (micTestHandle) { cancelAnimationFrame(micTestHandle); clearInterval(micTestHandle); micTestHandle = null; }
    if (micTestStream) {
      try { micTestStream.getTracks().forEach((t) => t.stop()); } catch (_) {}
      micTestStream = null;
    }
    if (micTestCtx) {
      try { micTestCtx.close(); } catch (_) {}
      micTestCtx = null;
    }
  }

  function startMicTest() {
    stopMicTest();
    state.micTestActive = true;
    const runFallbackWave = () => {
      let phase = 0;
      micTestHandle = setInterval(() => {
        if (!state.micTestActive) { clearInterval(micTestHandle); return; }
        phase += 0.35;
        const vol = (state.userProfile.voiceSettings.inputVolume || 100) / 100;
        const level = Math.min(100, Math.max(8, Math.round((34 + Math.sin(phase) * 24 + Math.random() * 22) * vol)));
        const bar = document.getElementById('mic-vu-fill');
        const lbl = document.getElementById('mic-vu-db');
        if (bar) bar.style.width = `${level}%`;
        if (lbl) lbl.textContent = `${Math.round(-60 + level * 0.54)} dB`;
      }, 95);
    };

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          if (!state.micTestActive) { stream.getTracks().forEach((t) => t.stop()); return; }
          micTestStream = stream;
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) { runFallbackWave(); return; }
          micTestCtx = new AudioCtx();
          const src = micTestCtx.createMediaStreamSource(stream);
          const analyser = micTestCtx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            if (!state.micTestActive) return;
            analyser.getByteFrequencyData(data);
            let sum = 0;
            for (let i = 0; i < data.length; i++) sum += data[i];
            const avg = sum / data.length;
            const vol = (state.userProfile.voiceSettings.inputVolume || 100) / 100;
            const pct = Math.min(100, Math.round((avg / 140) * 100 * vol));
            const bar = document.getElementById('mic-vu-fill');
            const lbl = document.getElementById('mic-vu-db');
            if (bar) bar.style.width = `${pct}%`;
            if (lbl) lbl.textContent = `${Math.round(-60 + pct * 0.56)} dB`;
            micTestHandle = requestAnimationFrame(tick);
          };
          tick();
        })
        .catch(() => {
          runFallbackWave();
        });
    } else {
      runFallbackWave();
    }
  }

  function openChannelModal(channelId, defaultKind) {
    const srv = getActiveServer();
    const existing = channelId ? getServerChannels(srv).find((c) => c.id === channelId) : null;
    openModal({
      type: 'channel',
      channelId: channelId || null,
      draftKind: existing ? existing.kind : defaultKind || 'text',
      draftName: existing ? existing.name : '',
      draftTopic: existing ? existing.topic || '' : '',
      draftPrivate: existing ? Boolean(existing.isPrivate) : false,
      draftPerms: existing
        ? JSON.parse(JSON.stringify(existing.permissions))
        : { owner: 'edit', partner: 'edit', coder: 'edit', designer: 'comment', moderator: 'comment' }
    });
  }

  function openSpaceModal(spaceId) {
    const srv = getActiveServer();
    const existing = spaceId ? (srv.spaces || []).find((s) => s.id === spaceId) : null;
    const initTab = existing
      ? existing.iconType === 'image'
        ? 'image'
        : existing.iconType === 'emoji'
        ? 'emoji'
        : existing.iconType === 'letter'
        ? 'letter'
        : 'icon'
      : 'icon';
    openModal({
      type: 'space',
      spaceId: spaceId || null,
      draftName: existing ? existing.name : '',
      draftDesc: existing ? existing.description || '' : '',
      draftColor: existing ? existing.color || '#7b68ee' : '#7b68ee',
      draftIconTab: initTab,
      draftIconValue: existing ? existing.iconValue || 'lightbulb' : 'lightbulb',
      draftEmojiChar: existing ? existing.emojiChar || '🔥' : '🔥',
      draftEmojiImage: existing ? existing.emojiImage || '1f525.png' : '1f525.png',
      draftEmojiCat: 'Popular',
      draftEmojiSearch: '',
      draftLetter: existing ? existing.shortLetter || existing.name[0] : 'Н',
      draftImageUrl: existing ? existing.imageDataUrl || null : null,
      draftPerms: existing
        ? JSON.parse(JSON.stringify(existing.permissions))
        : { owner: 'edit', partner: 'comment', coder: 'edit', designer: 'view', moderator: 'view' }
    });
  }

  let activeAvatarCameraStream = null;

  function stopAvatarCameraStream() {
    if (activeAvatarCameraStream) {
      try {
        activeAvatarCameraStream.getTracks().forEach((tr) => tr.stop());
      } catch (_) {}
      activeAvatarCameraStream = null;
    }
    const vid = document.getElementById('prof-camera-video');
    if (vid) vid.srcObject = null;
  }

  async function startAvatarCamera() {
    if (!state.modal || state.modal.type !== 'profile') return;
    captureActiveProfileModalTabDrafts();
    stopAvatarCameraStream();
    state.modal.cameraError = '';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      state.modal.cameraError = 'Браузер не поддерживает прямой доступ к камере — нажмите «Камера телефона / Файл».';
      renderModal();
      return;
    }
    try {
      const facing = state.modal.cameraFacing || 'user';
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 720 }, height: { ideal: 720 } },
        audio: false
      });
      if (!state.modal || state.modal.type !== 'profile' || state.modal.draftAvatarTab !== 'camera') {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      activeAvatarCameraStream = stream;
      state.modal.cameraActive = true;
      renderModal();
      const vid = document.getElementById('prof-camera-video');
      if (vid) {
        vid.srcObject = stream;
        vid.play().catch(() => {});
      }
    } catch (_) {
      if (state.modal && state.modal.type === 'profile') {
        state.modal.cameraActive = false;
        state.modal.cameraError = 'Доступ к веб-камере отклонён или камера не найдена. Нажмите «Камера телефона / Файл», чтобы выбрать снимок или снять через систему.';
        renderModal();
      }
    }
  }

  function captureAvatarFromCamera() {
    if (!state.modal || state.modal.type !== 'profile') return;
    captureActiveProfileModalTabDrafts();
    const vid = document.getElementById('prof-camera-video');
    if (!vid || !vid.videoWidth || !vid.videoHeight) {
      showToast('Камера ещё инициализируется', 'warning');
      return;
    }
    const w = vid.videoWidth;
    const h = vid.videoHeight;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if ((state.modal.cameraFacing || 'user') === 'user') {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(vid, 0, 0, w, h);
    const snapUrl = canvas.toDataURL('image/png');
    stopAvatarCameraStream();
    state.modal.cameraActive = false;
    state.modal.draftCropSrc = snapUrl;
    state.modal.cropPanX = 0;
    state.modal.cropPanY = 0;
    state.modal.cropZoom = 1;
    state.modal.draftAvatarTab = 'image';
    state.modal.draftAvatarType = 'image';
    renderModal();
    initAvatarCropperLayout();
    showToast('Снимок сделан — подтяните положение и масштаб', 'info');
  }

  function getCropStageMetrics() {
    const stage = document.getElementById('prof-avatar-cropper');
    const S = (stage && stage.clientWidth) || 192;
    const D = Math.max(80, S - 20);
    return { stage, S, D };
  }

  function clampAvatarCropState(m) {
    if (!m) return;
    const fitW = m.cropFitW || 172;
    const fitH = m.cropFitH || 172;
    const D = m.cropCircleD || 172;
    const z = Math.min(3, Math.max(0.65, Number(m.cropZoom) || 1));
    m.cropZoom = z;
    const curW = fitW * z;
    const curH = fitH * z;
    const maxX = Math.max(32, Math.abs(curW - D) / 2);
    const maxY = Math.max(32, Math.abs(curH - D) / 2);
    m.cropPanX = Math.min(maxX, Math.max(-maxX, Number(m.cropPanX) || 0));
    m.cropPanY = Math.min(maxY, Math.max(-maxY, Number(m.cropPanY) || 0));
  }

  function updateCropperDomOnly() {
    if (!state.modal || state.modal.type !== 'profile') return;
    const m = state.modal;
    clampAvatarCropState(m);
    const imgEl = document.getElementById('prof-crop-img');
    if (imgEl) {
      if (m.cropFitW && m.cropFitH) {
        imgEl.style.width = `${m.cropFitW}px`;
        imgEl.style.height = `${m.cropFitH}px`;
      }
      imgEl.style.transform = `translate(-50%, -50%) translate(${m.cropPanX}px, ${m.cropPanY}px) scale(${m.cropZoom})`;
    }
    const zSlider = document.getElementById('prof-crop-zoom');
    if (zSlider && Math.abs(Number(zSlider.value) - m.cropZoom) > 0.005) zSlider.value = String(m.cropZoom);
    const zLabel = document.getElementById('prof-crop-zoom-val');
    if (zLabel) zLabel.textContent = `${Math.round(m.cropZoom * 100)}%`;
  }

  function initAvatarCropperLayout() {
    const imgEl = document.getElementById('prof-crop-img');
    if (!imgEl || !state.modal || state.modal.type !== 'profile') return;
    const applyDims = () => {
      if (!state.modal || state.modal.type !== 'profile') return;
      const { D } = getCropStageMetrics();
      const natW = imgEl.naturalWidth || 256;
      const natH = imgEl.naturalHeight || 256;
      const baseScale = Math.max(D / natW, D / natH);
      state.modal.cropCircleD = D;
      state.modal.cropFitW = natW * baseScale;
      state.modal.cropFitH = natH * baseScale;
      updateCropperDomOnly();
    };
    if (imgEl.complete && imgEl.naturalWidth) applyDims();
    else imgEl.onload = applyDims;
  }

  function bakeCroppedAvatarToDataUrl() {
    if (!state.modal || state.modal.type !== 'profile' || !state.modal.draftCropSrc) return null;
    const imgEl = document.getElementById('prof-crop-img');
    if (!imgEl || !imgEl.naturalWidth) return state.modal.draftCropSrc;
    const m = state.modal;
    const outSize = 256;
    const D = m.cropCircleD || 172;
    const ratio = outSize / D;
    const fitW = m.cropFitW || D;
    const fitH = m.cropFitH || D;
    const z = m.cropZoom || 1;
    const outW = fitW * z * ratio;
    const outH = fitH * z * ratio;
    const drawX = outSize / 2 + (m.cropPanX || 0) * ratio - outW / 2;
    const drawY = outSize / 2 + (m.cropPanY || 0) * ratio - outH / 2;

    const canvas = document.createElement('canvas');
    canvas.width = outSize;
    canvas.height = outSize;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.beginPath();
    ctx.arc(outSize / 2, outSize / 2, outSize / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = m.draftColor || state.userProfile.avatarColor || '#7b68ee';
    ctx.fillRect(0, 0, outSize, outSize);
    ctx.drawImage(imgEl, drawX, drawY, outW, outH);
    ctx.restore();
    let out = canvas.toDataURL('image/png');
    if (out.length > 420000) {
      const webp = canvas.toDataURL('image/webp', 0.9);
      if (webp && webp.startsWith('data:image/webp') && webp.length < out.length) out = webp;
      else out = canvas.toDataURL('image/jpeg', 0.88);
    }
    return out;
  }

  function closeModal() {
    stopMicTest();
    stopAvatarCameraStream();
    state.pttListening = false;
    state.modal = null;
    const root = document.getElementById('modal-root');
    if (root) {
      root.classList.add('hidden');
      root.classList.remove('modal-root--dc-settings');
      root.innerHTML = '';
    }
  }

  function resolvePermissionTarget(target) {
    const srv = getActiveServer();
    if (target.kind === 'space') {
      const sp = (srv.spaces || []).find((s) => s.id === target.spaceId);
      return { entity: sp, label: 'Пространство', name: sp ? sp.name : '' };
    }
    if (target.kind === 'folder') {
      const sp = (srv.spaces || []).find((s) => s.id === target.spaceId);
      const fl = sp && (sp.folders || []).find((f) => f.id === target.folderId);
      return { entity: fl, label: 'Папка', name: fl ? fl.name : '' };
    }
    if (target.kind === 'branch') {
      const loc = findBranchLocation(target.branchId);
      return { entity: loc.branch, label: 'Список / Ветка', name: loc.branch.name };
    }
    if (target.kind === 'task') {
      const task = (srv.devTasks || []).find((t) => t.id === target.taskId);
      return { entity: task, label: 'Задача', name: task ? `${task.code}: ${task.title}` : '' };
    }
    if (target.kind === 'channel') {
      const found = findAnyChannel(srv, target.channelId);
      const ch = found ? found.channel : null;
      return { entity: ch, label: ch && ch.kind === 'voice' ? 'Голосовой канал' : 'Текстовый канал', name: ch ? ch.name : '' };
    }
    return null;
  }

  function renderModal() {
    const root = document.getElementById('modal-root');
    if (!root || !state.modal) return;
    root.classList.remove('hidden');
    root.classList.toggle('modal-root--dc-settings', state.modal.type === 'profile');

    if (state.modal.type === 'permissions') renderPermissionsModalHtml(root, state.modal.target);
    else if (state.modal.type === 'task-detail') renderTaskDetailModalHtml(root, state.modal.taskId);
    else if (state.modal.type === 'new-task') renderNewTaskModalHtml(root, state.modal.defaultStatus);
    else if (state.modal.type === 'profile') {
      renderProfileModalHtml(root);
      if (state.modal.draftCropSrc) initAvatarCropperLayout();
      if (activeAvatarCameraStream) {
        const vid = document.getElementById('prof-camera-video');
        if (vid) { vid.srcObject = activeAvatarCameraStream; vid.play().catch(() => {}); }
      }
    }
    else if (state.modal.type === 'space') renderSpaceModalHtml(root);
    else if (state.modal.type === 'new-server') renderNewServerModalHtml(root);
    else if (state.modal.type === 'new-branch') renderNewBranchModalHtml(root);
    else if (state.modal.type === 'new-folder') renderNewFolderModalHtml(root);
    else if (state.modal.type === 'channel') renderChannelModalHtml(root);
    else if (state.modal.type === 'chat-space') renderChatSpaceModalHtml(root);
    else if (state.modal.type === 'user-profile-card') renderUserProfileCardModalHtml(root);
    else if (state.modal.type === 'invite-user') renderInviteUserModalHtml(root);
    else if (state.modal.type === 'register-user') renderRegisterUserModalHtml(root);
    else if (state.modal.type === 'roles-studio') renderRolesStudioModalHtml(root);
  }

  function renderRoleStudioBodyHtml(m) {
    const sorted = getSortedRoles();
    if (!sorted.some((r) => r.id === m.studioRoleId)) {
      m.studioRoleId = (sorted[1] || sorted[0]).id;
    }
    const selRole = getRole(m.studioRoleId);
    const subTab = m.studioSubTab || 'display';
    const membersWithRole = getUsersWithRole(selRole.id);
    const isOwnerRole = Boolean(selRole.isOwner);
    const canDeleteRole = !isOwnerRole && state.roles.length > 2;

    const leftListHtml = sorted
      .map((r, idx) => {
        const cnt = getUsersWithRole(r.id).length;
        const canUp = !r.isOwner && idx > 0 && !sorted[idx - 1].isOwner;
        const canDown = !r.isOwner && idx < sorted.length - 1;
        return `
          <div class="role-studio-item ${r.id === selRole.id ? 'active' : ''}" data-studio-pick-role="${esc(r.id)}">
            <div class="role-reorder-col" data-stop-card-click="1">
              <button type="button" class="role-reorder-btn" data-role-move="${esc(r.id)}" data-move-dir="-1" ${canUp ? '' : 'disabled'} title="Выше в иерархии">▲</button>
              <button type="button" class="role-reorder-btn" data-role-move="${esc(r.id)}" data-move-dir="1" ${canDown ? '' : 'disabled'} title="Ниже в иерархии">▼</button>
            </div>
            <span class="role-dot" style="background:${esc(r.color)};flex-shrink:0"></span>
            <div style="flex:1;min-width:0">
              <div class="tree-label" style="font-size:12px;font-weight:600;color:var(--text-primary)">${esc(r.name)}</div>
              <div style="font-size:10px;color:var(--text-muted)">Ранг ${r.rank || 0} · ${cnt} уч.</div>
            </div>
          </div>
        `;
      })
      .join('');

    let rightSubHtml = '';
    if (subTab === 'display') {
      const wsOpts = [
        { id: 'edit', label: 'Редактирование' },
        { id: 'comment', label: 'Комментирование' },
        { id: 'view', label: 'Просмотр' },
        { id: 'none', label: 'Скрыто' }
      ];
      rightSubHtml = `
        <div class="form-grid-2">
          <div class="form-field">
            <label for="role-name-input">Название роли</label>
            <input id="role-name-input" class="form-input" type="text" value="${esc(selRole.name)}" ${isOwnerRole ? 'disabled' : ''} />
          </div>
          <div class="form-field">
            <label for="role-badge-input">Короткий бейдж (например QA)</label>
            <input id="role-badge-input" class="form-input mono" type="text" maxlength="10" value="${esc(selRole.badge || '')}" ${isOwnerRole ? 'disabled' : ''} />
          </div>
        </div>
        <div class="form-field">
          <label>Цвет роли</label>
          <div class="color-swatch-row" style="align-items:center">
            ${state.spaceColorPresets.map((c) => `<button type="button" class="color-swatch-btn ${selRole.color === c ? 'active' : ''}" style="background:${c}" data-role-swatch="${c}"></button>`).join('')}
            <input id="role-custom-color" class="sp-custom-color-input" type="color" value="${esc(selRole.color || '#7b68ee')}" title="Свой цвет" />
          </div>
        </div>
        <div class="form-field">
          <label for="role-desc-input">Описание роли</label>
          <input id="role-desc-input" class="form-input" type="text" value="${esc(selRole.description || '')}" placeholder="За что отвечает эта роль..." />
        </div>
        <div class="form-field">
          <label for="role-default-ws">Доступ по умолчанию к рабочим доскам и пространствам</label>
          <select id="role-default-ws" class="form-select" ${isOwnerRole ? 'disabled' : ''}>
            ${wsOpts.map((o) => `<option value="${o.id}" ${(selRole.defaultWorkspaceAccess || 'view') === o.id ? 'selected' : ''}>${o.label}</option>`).join('')}
          </select>
        </div>
        <div style="display:flex;flex-direction:column;gap:5px">
          <label class="pref-toggle-row"><span>Показывать отдельно в списке участников</span><input id="role-hoist-chk" type="checkbox" ${selRole.hoist ? 'checked' : ''} /></label>
          <label class="pref-toggle-row"><span>Разрешить упоминание @${esc(selRole.name)}</span><input id="role-mention-chk" type="checkbox" ${selRole.mentionable !== false ? 'checked' : ''} /></label>
        </div>
      `;
    } else if (subTab === 'perms') {
      const q = String(m.studioPermSearch || '').trim().toLowerCase();
      const defs = (state.rolePermissionDefs || []).filter(
        (d) => !q || d.label.toLowerCase().includes(q) || (d.group || '').toLowerCase().includes(q) || (d.description || '').toLowerCase().includes(q)
      );
      const groups = [];
      const seenG = new Set();
      for (const d of defs) {
        if (!seenG.has(d.group)) { seenG.add(d.group); groups.push(d.group); }
      }
      rightSubHtml = `
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <input id="role-perm-search" class="form-input" style="flex:1;min-width:140px;padding:5px 8px;font-size:12px" type="search" value="${esc(m.studioPermSearch || '')}" placeholder="Поиск права..." autocomplete="off" />
          ${
            !isOwnerRole
              ? `<button type="button" class="btn btn-xs" data-role-preset="all">Все права</button>
                 <button type="button" class="btn btn-xs" data-role-preset="basic">Базовый</button>
                 <button type="button" class="btn btn-xs" data-role-preset="readonly">Чтение</button>`
              : ''
          }
        </div>
        <div id="role-perms-list-box" style="display:flex;flex-direction:column;gap:8px">
          ${groups
            .map(
              (g) => `
              <div>
                <div class="role-perm-group-title">${esc(g)}</div>
                <div style="display:flex;flex-direction:column;gap:4px">
                  ${defs
                    .filter((d) => d.group === g)
                    .map((d) => {
                      const checked = isOwnerRole || Boolean(selRole.perms && selRole.perms[d.id]);
                      return `
                        <label class="role-perm-toggle-row" title="${esc(d.description || d.label)}">
                          <span>${esc(d.label)}</span>
                          <input type="checkbox" ${checked ? 'checked' : ''} ${isOwnerRole ? 'disabled' : ''} data-toggle-role-perm="${esc(d.id)}" />
                        </label>
                      `;
                    })
                    .join('')}
                </div>
              </div>
            `
            )
            .join('')}
        </div>
      `;
    } else {
      const availToAssign = state.users.filter((u) => !u.isAI && u.roleId !== selRole.id && !(u.extraRoleIds || []).includes(selRole.id));
      rightSubHtml = `
        <div style="display:flex;flex-direction:column;gap:6px">
          ${
            membersWithRole.length
              ? membersWithRole
                  .map(
                    (u) => `
                    <div class="rbac-row" style="padding:6px 9px">
                      <div class="rbac-entity" data-user-hover="${esc(u.id)}" style="cursor:pointer">
                        ${renderAvatarCircleHtml(u, { sm: true })}
                        <div>
                          <div style="font-size:12.5px;font-weight:600">${esc(u.name)}</div>
                          <div class="mono" style="font-size:10.5px;color:var(--text-muted)">@${esc(u.username || 'user')}</div>
                        </div>
                      </div>
                      ${
                        !isOwnerRole && u.id !== 'u-alexey'
                          ? `<button type="button" class="btn btn-xs btn-ghost" data-role-unassign-user="${esc(u.id)}" title="Снять роль">Снять</button>`
                          : `<span class="ag-model-tag">Основная</span>`
                      }
                    </div>
                  `
                  )
                  .join('')
              : `<div style="font-size:12px;color:var(--text-muted);padding:10px 4px">У этой роли пока нет участников — назначьте ниже.</div>`
          }
        </div>
        ${
          availToAssign.length
            ? `<div class="override-add-row">
                 <select id="role-assign-user-select" class="form-select" style="flex:1" data-user-hover-select="role-assign-preview-btn">
                   ${availToAssign.map((u) => `<option value="${esc(u.id)}">${esc(formatUserOptionLabel(u))}</option>`).join('')}
                 </select>
                 <button type="button" id="role-assign-preview-btn" class="user-select-info-btn" data-user-hover="${esc(availToAssign[0].id)}" data-user-card-click="1" title="Карточка и роли участника">${iconSvg('users', 13)}</button>
                 <button type="button" class="btn btn-primary btn-sm" id="role-assign-user-btn">+ Назначить участнику</button>
               </div>`
            : ''
        }
      `;
    }

    return `
      <div class="role-studio-split">
        <div class="role-studio-left">
          <button type="button" class="btn btn-primary btn-xs" id="create-role-btn" style="width:100%">${iconSvg('plus', 12)} <span>Создать роль</span></button>
          <div class="role-studio-list">${leftListHtml}</div>
        </div>
        <div class="role-studio-right">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <div style="display:flex;align-items:center;gap:7px">
              <span class="role-dot" style="background:${esc(selRole.color)};width:10px;height:10px"></span>
              <strong style="font-size:14px">${esc(selRole.name)}</strong>
              <span class="ag-model-tag">Ранг ${selRole.rank || 0}</span>
            </div>
            ${canDeleteRole ? `<button type="button" class="btn btn-xs" style="color:var(--cu-red-text)" id="delete-role-btn">Удалить роль</button>` : ''}
          </div>
          <div class="sp-picker-tabs" style="margin:0">
            <button type="button" class="sp-picker-tab ${subTab === 'display' ? 'active' : ''}" data-role-subtab="display">Внешний вид</button>
            <button type="button" class="sp-picker-tab ${subTab === 'perms' ? 'active' : ''}" data-role-subtab="perms">Права (${(state.rolePermissionDefs || []).length})</button>
            <button type="button" class="sp-picker-tab ${subTab === 'members' ? 'active' : ''}" data-role-subtab="members">Участники (${membersWithRole.length})</button>
          </div>
          ${rightSubHtml}
        </div>
      </div>
    `;
  }

  function renderRolesStudioModalHtml(root) {
    const m = state.modal;
    root.innerHTML = `
      <div class="modal-card wide" style="max-width:780px">
        <div class="modal-header">
          <div>
            <h2 class="modal-title">${iconSvg('shield', 16)} Конструктор ролей и иерархия (RBAC)</h2>
            <p class="modal-subtitle">Создавайте роли, настраивайте ранги, разрешения для серверов и досок, назначайте участникам</p>
          </div>
          <button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button>
        </div>
        <div class="modal-body">
          ${renderRoleStudioBodyHtml(m)}
        </div>
        <div class="modal-footer">
          <span style="font-size:11.5px;color:var(--text-muted);margin-right:auto">Все изменения ролей и рангов применяются мгновенно.</span>
          <button type="button" class="btn btn-primary" data-close-modal="1">Готово</button>
        </div>
      </div>
    `;
  }

  function renderUserProfileCardModalHtml(root) {
    const srv = getActiveServer();
    const m = state.modal;
    const user = getUser(m.userId);
    const role = getRole(user.roleId);
    const foundCh = m.channelId ? findAnyChannel(srv, m.channelId) : null;
    const ch = foundCh ? foundCh.channel : null;
    const chNick = ch && ch.memberNicknames && ch.memberNicknames[user.id] ? ch.memberNicknames[user.id] : '';
    const canRename = ch ? canChangeChannelNickname(ch, user.id) : false;
    const isSelf = user.id === getCurrentSimUser().id;
    const statusMeta = USER_STATUS_META[user.status] || USER_STATUS_META.online;
    const voiceCh = getAllServerChannels(srv).find((c) => c.kind === 'voice' && (c.activeVoiceUserIds || []).includes(user.id));
    const modState = getVoiceModState(srv);
    const sMuted = modState.mutedUserIds.includes(user.id);
    const sDeaf = modState.deafenedUserIds.includes(user.id);

    root.innerHTML = `
      <div class="modal-card" style="max-width:460px">
        <div class="modal-header" style="border-bottom:none;padding-bottom:8px">
          <span style="font-size:12px;font-weight:600;color:var(--text-muted)">Профиль участника</span>
          <button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 15)}</button>
        </div>
        <div class="modal-body" style="padding-top:0">
          <div class="up-card-banner" style="background:linear-gradient(135deg, ${esc(user.avatarColor || '#7b68ee')}, ${esc(role.color || '#3b82f6')})"></div>

          <!-- TOP: Primary Global Identity -->
          <div class="up-card-top">
            <div class="up-card-avatar-ring">
              ${renderAvatarCircleHtml(user, { sizePx: 54, fontSizePx: 18 })}
            </div>
            <div style="flex:1;min-width:0;padding-top:26px">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <h2 class="up-card-primary-name">${esc(user.name)}</h2>
                ${renderUserRolesDropdownHtml(user, { isOpen: Boolean(m.rolesDropdownOpen) })}
              </div>
              <div style="display:flex;align-items:center;gap:8px;margin-top:2px;flex-wrap:wrap">
                <span class="up-card-username">@${esc(user.username || 'user')}</span>
                <span style="font-size:11px;color:var(--text-muted)">· ${esc(statusMeta.label)}</span>
              </div>
            </div>
          </div>

          ${(() => {
            const actorRole = getRole(state.activeRoleId);
            const canEditRoles =
              !user.isAI &&
              user.id !== 'u-alexey' &&
              hasRolePerm(state.activeRoleId, 'manageRoles') &&
              (actorRole.isOwner || (actorRole.rank || 0) > (role.rank || 0));
            if (!canEditRoles) return '';
            const assignedIds = new Set(getUserRoles(user).map((r) => r.id));
            const assignable = getSortedRoles().filter((r) => !r.isOwner && !assignedIds.has(r.id) && (actorRole.isOwner || (actorRole.rank || 0) > (r.rank || 0)));
            return `
              <div style="display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-radius:8px;background:var(--bg-subtle);border:1px solid var(--border-hairline)">
                <div style="font-size:10.5px;font-weight:700;text-transform:uppercase;color:var(--text-muted)">Роли участника</div>
                <div style="display:flex;flex-wrap:wrap;gap:5px">
                  ${getUserRoles(user)
                    .map(
                      (ur) => `<span class="role-member-pill"><span class="role-dot" style="background:${esc(ur.color)}"></span>${esc(ur.name)}${getUserRoles(user).length > 1 ? `<button type="button" style="border:none;background:transparent;cursor:pointer;padding:0 2px;color:var(--text-muted)" data-up-remove-role="${esc(ur.id)}" data-up-user="${esc(user.id)}">×</button>` : ''}</span>`
                    )
                    .join('')}
                </div>
                ${
                  assignable.length
                    ? `<div style="display:flex;gap:6px">
                         <select id="up-role-select" class="form-select" style="flex:1;padding:4px 7px;font-size:11.5px">${assignable.map((r) => `<option value="${esc(r.id)}">${esc(r.name)} (Ранг ${r.rank || 0})</option>`).join('')}</select>
                         <button type="button" class="btn btn-xs btn-primary" id="up-assign-role-btn" data-up-user="${esc(user.id)}">+ Роль</button>
                       </div>`
                    : ''
                }
              </div>
            `;
          })()}

          ${user.title ? `<div style="font-size:12.5px;color:var(--text-secondary)">${esc(user.title)}</div>` : ''}

          <!-- Quick Social, Mention & Voice Mod Actions -->
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${
              !isSelf
                ? `
                  <button type="button" class="btn btn-xs btn-primary" data-open-dm="${esc(user.id)}">${iconSvg('message', 11)} Личные сообщения</button>
                  <button type="button" class="btn btn-xs" data-open-invite-user="${esc(user.id)}">${iconSvg('user-plus', 11)} Пригласить</button>
                  <button type="button" class="btn btn-xs" data-insert-mention="${esc(user.username || 'user')}">@ Упомянуть @${esc(user.username || 'user')}</button>
                `
                : `<button type="button" class="btn btn-xs btn-primary" data-open-user-settings="1">${iconSvg('edit', 11)} Редактировать профиль</button>`
            }
            ${
              voiceCh && !user.isAI && canModerateVoiceTarget(voiceCh, user.id, 'muteMembers')
                ? `<button type="button" class="btn btn-xs" data-voice-mod="mute" data-user-id="${esc(user.id)}" data-channel-id="${esc(voiceCh.id)}">${colorIconSvg(sMuted ? 'mic-off' : 'mic', 11, sMuted ? 'rose' : 'emerald')} ${sMuted ? 'Снять Mute' : 'Server Mute'}</button>`
                : ''
            }
            ${
              voiceCh && !user.isAI && canModerateVoiceTarget(voiceCh, user.id, 'deafenMembers')
                ? `<button type="button" class="btn btn-xs" data-voice-mod="deafen" data-user-id="${esc(user.id)}" data-channel-id="${esc(voiceCh.id)}">${colorIconSvg(sDeaf ? 'headphones-off' : 'headphones', 11, sDeaf ? 'rose' : 'purple')} ${sDeaf ? 'Снять Deafen' : 'Server Deafen'}</button>`
                : ''
            }
            ${
              voiceCh && !user.isAI && canModerateVoiceTarget(voiceCh, user.id, 'kickMembers')
                ? `<button type="button" class="btn btn-xs" style="color:var(--cu-red-text)" data-voice-mod="kick" data-user-id="${esc(user.id)}" data-channel-id="${esc(voiceCh.id)}">✕ Кик из голоса</button>`
                : ''
            }
          </div>

          <!-- BOTTOM: Channel-Specific Nickname Identity -->
          ${
            ch
              ? `
                <div class="up-card-channel-box">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                    <span class="up-card-channel-label">Ник в канале «${ch.kind === 'voice' ? '' : '#'}${esc(ch.name)}»</span>
                    ${chNick ? `<span class="ch-nick-tag">Локальный ник</span>` : ''}
                  </div>
                  <div style="font-size:13.5px;font-weight:600;color:var(--text-primary)">
                    ${chNick ? esc(chNick) : `<span style="color:var(--text-muted);font-weight:500">Не задан (используется основной: ${esc(user.name)})</span>`}
                  </div>
                  ${
                    canRename
                      ? `
                        <form id="channel-nickname-form" data-nick-user-id="${esc(user.id)}" data-nick-channel-id="${esc(ch.id)}" style="display:flex;flex-direction:column;gap:7px;margin-top:2px">
                          <input id="ch-nick-input" class="form-input" type="text" maxlength="32" value="${esc(chNick)}" placeholder="Введите локальный ник только для этого канала..." />
                          <div style="display:flex;gap:6px">
                            <button type="submit" class="btn btn-primary btn-xs">Сохранить ник в канале</button>
                            ${chNick ? `<button type="button" class="btn btn-xs btn-ghost" id="reset-ch-nick-btn" data-nick-user-id="${esc(user.id)}" data-nick-channel-id="${esc(ch.id)}">Сбросить</button>` : ''}
                          </div>
                        </form>
                      `
                      : `<div style="font-size:11.5px;color:var(--text-muted)">${isSelf ? 'Роль не имеет права «Смена своего ника в канале».' : 'Нет права «Управление никами других участников» или ранг вашей роли не выше ранга участника.'}</div>`
                  }
                </div>
              `
              : ''
          }
        </div>
      </div>
    `;
  }

  function renderInvitePickerListHtml(destinations, query) {
    const q = String(query || '').trim().toLowerCase();
    const filtered = (destinations || [])
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        if (!q) return true;
        const hay = `${item.targetName} ${item.spaceName} ${item.serverName} ${item.targetType} ${item.kind}`.toLowerCase();
        return hay.includes(q);
      });

    if (!filtered.length) {
      return `<div class="invite-picker-empty" style="padding:26px 12px;text-align:center;color:var(--text-muted);font-size:12.5px">Ничего не найдено по запросу «${esc(query)}»</div>`;
    }

    const byServer = new Map();
    for (const entry of filtered) {
      const key = entry.item.serverId || 'default';
      if (!byServer.has(key)) byServer.set(key, { name: entry.item.serverName, entries: [] });
      byServer.get(key).entries.push(entry);
    }

    const kindBadge = (item) => {
      if (item.kind === 'chatSpace') return 'Сервер чата';
      if (item.kind === 'channel') return item.targetType === 'voice' ? 'Голосовой' : 'Канал';
      if (item.targetType === 'kb') return 'База знаний';
      if (item.targetType === 'ai-board') return 'ИИ-Агент';
      return 'Доска / Список';
    };

    let html = '';
    for (const group of byServer.values()) {
      html += `
        <div class="invite-picker-group">
          <div class="invite-picker-group-title">${esc(group.name)}</div>
          ${group.entries
            .map(({ item, idx }) => `
              <div class="invite-picker-row">
                <span class="invite-picker-icon" style="background:${esc(item.color || '#7b68ee')};color:#fff">${iconSvg(getInviteDestinationIconName(item), 14)}</span>
                <div class="invite-picker-info">
                  <div class="invite-picker-title">${item.kind === 'channel' && item.targetType !== 'voice' ? '#' : ''}${esc(item.targetName)}</div>
                  <div class="invite-picker-sub">${esc(kindBadge(item))}${item.spaceName ? ` · ${esc(item.spaceName)}` : ''}</div>
                </div>
                <button type="button" class="invite-picker-btn" data-send-invite-idx="${idx}">Пригласить</button>
              </div>
            `)
            .join('')}
        </div>
      `;
    }
    return html;
  }

  function renderInviteUserModalHtml(root) {
    const m = state.modal;
    const peer = getUser(m.peerUserId);
    const destinations = Array.isArray(m.destinations) ? m.destinations : collectInviteDestinations();
    m.destinations = destinations;
    root.innerHTML = `
      <div class="modal-card invite-picker-modal" style="max-width:520px">
        <div class="modal-header">
          <div style="display:flex;align-items:center;gap:10px;min-width:0">
            ${renderAvatarCircleHtml(peer, { sizePx: 34, fontSizePx: 12 })}
            <div style="min-width:0">
              <h2 class="modal-title" style="font-size:15px">Пригласить ${esc(peer.name)}</h2>
              <p class="modal-subtitle">Отправить карточку-приглашение в личные сообщения (<span class="mono">@${esc(peer.username || 'user')}</span>)</p>
            </div>
          </div>
          <button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button>
        </div>
        <div class="modal-body" style="gap:4px">
          <input id="invite-picker-search" class="invite-picker-search" type="text" autocomplete="off" value="${esc(m.search || '')}" placeholder="Поиск канала, пространства, доски или статьи..." />
          <div id="invite-picker-list" class="invite-picker-list">
            ${renderInvitePickerListHtml(destinations, m.search || '')}
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-ghost" data-close-modal="1">Закрыть</button>
        </div>
      </div>
    `;
  }

  function renderRegisterUserModalHtml(root) {
    const m = state.modal;
    const nextHandle = m.allocatedUsername || getNextFreeUsername(state.users);
    root.innerHTML = `
      <div class="modal-card" style="max-width:460px">
        <div class="modal-header">
          <div>
            <h2 class="modal-title">${iconSvg('users', 16)} Новый пользователь</h2>
            <p class="modal-subtitle">Автоматическое выделение свободного @username с заполнением пробелов</p>
          </div>
          <button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button>
        </div>
        <form id="register-user-form">
          <div class="modal-body">
            <div class="cu-private-toggle-bar">
              <span>Свободный юзернейм по порядку:</span>
              <strong class="mono" style="color:var(--cu-purple-text);font-size:13px">@${esc(nextHandle)}</strong>
            </div>
            <div class="form-grid-2">
              <div class="form-field">
                <label for="reg-name">Отображаемое имя</label>
                <input id="reg-name" class="form-input" type="text" required value="Новый пользователь" />
              </div>
              <div class="form-field">
                <label for="reg-role">Роль в проекте</label>
                <select id="reg-role" class="form-select">
                  ${state.roles.map((r) => `<option value="${esc(r.id)}" ${m.draftRoleId === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
                </select>
              </div>
            </div>
            <label class="pref-toggle-row">
              <span>Переключиться на этого пользователя сразу</span>
              <input id="reg-switch-now" type="checkbox" checked />
            </label>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" data-close-modal="1">Отмена</button>
            <button type="submit" class="btn btn-primary">Зарегистрировать @${esc(nextHandle)}</button>
          </div>
        </form>
      </div>
    `;
  }

  function filterChatAuditLog(cs, m) {
    const log = (cs && cs.auditLog) || [];
    const q = String(m.auditSearch || '').trim().toLowerCase();
    const from = m.auditDateFrom || '';
    const to = m.auditDateTo || '';
    const userF = m.auditUser || 'all';
    const catF = m.auditCategory || 'all';
    const refNow = new Date('2026-12-17T23:59:59');

    return log.filter((entry) => {
      if (catF !== 'all' && entry.category !== catF) return false;
      if (userF !== 'all' && entry.actorId !== userF) return false;
      if (from && entry.date < from) return false;
      if (to && entry.date > to) return false;
      if (m.auditRange && m.auditRange !== 'all' && !from && !to && entry.date) {
        const d = new Date(`${entry.date}T12:00:00`);
        const diffDays = Math.floor((refNow - d) / (1000 * 60 * 60 * 24));
        if (m.auditRange === '7d' && diffDays > 7) return false;
        if (m.auditRange === '30d' && diffDays > 30) return false;
        if (m.auditRange === 'older' && diffDays <= 30) return false;
      }
      if (q) {
        const actor = getUser(entry.actorId);
        const hay = `${entry.actionTitle} ${entry.message} ${entry.targetLabel} ${entry.date} ${actor.name} ${actor.username}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderAuditLogRowsHtml(entries) {
    const catLabels = { members: 'Участники и роли', channels: 'Каналы и права', voice: 'Голос и ники', system: 'Система' };
    if (!entries.length) {
      return `<div style="padding:22px 10px;text-align:center;font-size:12px;color:var(--text-muted)">По выбранным фильтрам записей в журнале нет.</div>`;
    }
    return entries
      .map((e) => {
        const actor = getUser(e.actorId);
        return `
          <div class="audit-row">
            <div class="audit-row-top">
              <div style="display:flex;align-items:center;gap:7px;min-width:0">
                ${renderAvatarCircleHtml(actor, { sm: true, sizePx: 18, fontSizePx: 8.5 })}
                <strong style="font-size:12px;color:var(--text-primary)">${esc(actor.name)}</strong>
                <span class="mono" style="font-size:10.5px;color:var(--text-muted)">@${esc(actor.username || 'user')}</span>
                <span class="audit-cat-badge audit-cat-${esc(e.category || 'system')}">${esc(catLabels[e.category] || 'Система')}</span>
              </div>
              <span class="mono" style="font-size:10.5px;color:var(--text-muted)">${esc(formatAuditDateTime(e))}</span>
            </div>
            <div style="font-size:12.5px;color:var(--text-primary)"><strong>${esc(e.actionTitle)}</strong> · <span style="color:var(--text-secondary)">${esc(e.targetLabel)}</span></div>
            <div style="font-size:12px;color:var(--text-secondary);line-height:1.4">${esc(e.message)}</div>
          </div>
        `;
      })
      .join('');
  }

  function renderChatSpaceAuditListOnly() {
    if (!state.modal || state.modal.type !== 'chat-space') return;
    const srv = getActiveServer();
    const cs = getChatSpaces(srv).find((s) => s.id === state.modal.chatSpaceId);
    const listEl = document.getElementById('cs-audit-list-box');
    const countEl = document.getElementById('cs-audit-count-label');
    const filtered = filterChatAuditLog(cs, state.modal);
    if (countEl) countEl.textContent = `Записей: ${filtered.length} из ${(cs && cs.auditLog ? cs.auditLog.length : 0)}`;
    if (listEl) listEl.innerHTML = renderAuditLogRowsHtml(filtered);
  }

  function renderChatSpaceModalHtml(root) {
    const srv = getActiveServer();
    const m = state.modal;
    const isEdit = Boolean(m.chatSpaceId);
    const existing = isEdit ? getChatSpaces(srv).find((s) => s.id === m.chatSpaceId) : null;
    const chs = existing ? existing.channels || [] : [];
    const textChs = chs.filter((c) => c.kind === 'text');
    const voiceChs = chs.filter((c) => c.kind === 'voice');
    const tab = m.activeTab || 'overview';
    const levels = [
      { id: 'none', label: 'Нет' },
      { id: 'view', label: 'Просмотр' },
      { id: 'comment', label: 'Общение' },
      { id: 'edit', label: 'Управление' }
    ];

    // Exact-name typed Delete Confirmation view
    if (isEdit && m.confirmDeleteOpen && existing) {
      const exactMatch = String(m.confirmDeleteText || '').trim() === existing.name;
      root.innerHTML = `
        <div class="modal-card" style="max-width:460px">
          <div class="modal-header">
            <div>
              <h2 class="modal-title" style="color:var(--cu-red-text)">Вы точно хотите удалить сервер?</h2>
              <p class="modal-subtitle">Это действие нельзя отменить — все каналы и история будут удалены</p>
            </div>
            <button type="button" class="cu-icon-btn" id="cancel-delete-cs-confirm-btn">${iconSvg('close', 16)}</button>
          </div>
          <div class="modal-body">
            <div class="delete-confirm-box">
              <div style="font-size:12.5px;color:var(--text-primary);line-height:1.45">
                Чтобы подтвердить удаление, введите точное название сервера: <strong>«${esc(existing.name)}»</strong>
              </div>
              <input id="delete-cs-confirm-input" class="form-input" type="text" value="${esc(m.confirmDeleteText || '')}" placeholder="${esc(existing.name)}" autocomplete="off" />
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" id="cancel-delete-cs-confirm-btn-2">Назад</button>
            <button type="button" class="btn btn-danger-solid" id="confirm-delete-cs-btn" ${exactMatch ? '' : 'disabled'}>Удалить сервер</button>
          </div>
        </div>
      `;
      return;
    }

    const presets = state.spaceIconPresets.length
      ? state.spaceIconPresets
      : ['users', 'code', 'palette', 'shield', 'sword', 'trophy', 'star', 'flame', 'rocket', 'crown'].map((id) => ({ id, name: id }));

    const previewCs = {
      name: m.draftName || 'Новый сервер',
      color: m.draftColor,
      iconType: m.draftIconTab,
      iconValue: m.draftIconValue,
      emojiChar: m.draftEmojiChar,
      emojiImage: m.draftEmojiImage,
      shortLetter: m.draftLetter,
      imageDataUrl: m.draftImageUrl
    };

    let tabHtml = '';
    if (tab === 'overview') {
      let iconPickerBody = '';
      if (m.draftIconTab === 'icon') {
        iconPickerBody = `
          <div class="sp-icon-grid">
            ${presets
              .map(
                (ic) => `<button type="button" class="sp-icon-opt ${m.draftIconValue === ic.id ? 'active' : ''}" data-pick-sp-icon="${esc(ic.id)}" title="${esc(ic.name)}" style="color:${esc(m.draftColor)}">${iconSvg(ic.id, 17)}</button>`
              )
              .join('')}
          </div>
        `;
      } else if (m.draftIconTab === 'emoji') {
        iconPickerBody = renderAppleEmojiPickerHtml(m);
      } else if (m.draftIconTab === 'letter') {
        iconPickerBody = `
          <div style="display:flex;align-items:center;gap:10px;padding:6px 2px">
            <input id="cs-letter-input" class="form-input" style="width:90px;text-align:center;font-weight:700;font-size:15px" type="text" maxlength="2" value="${esc(m.draftLetter)}" placeholder="С" />
            <span style="font-size:12px;color:var(--text-muted)">Введите 1–2 буквы для бейджа сервера на выбранном цвете.</span>
          </div>
        `;
      } else {
        iconPickerBody = `
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <button type="button" class="btn btn-sm" id="cs-upload-img-btn">Загрузить PNG / JPG / SVG</button>
            <input id="cs-img-file-input" type="file" accept="image/*" class="hidden" />
            ${m.draftImageUrl ? `<button type="button" class="btn btn-xs btn-ghost" id="cs-reset-img-btn">Сбросить фото</button>` : `<span style="font-size:12px;color:var(--text-muted)">Загруженный аватар отобразится в списке серверов и шапке</span>`}
          </div>
        `;
      }

      const afkPresets = [0, 5, 15, 30, 60];
      tabHtml = `
        <div class="sp-preview-bar">
          ${renderChatSpaceAvatarHtml(previewCs, 44)}
          <div style="flex:1;min-width:0">
            <div style="font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:6px">Цвет и иконка сервера</div>
            <div class="color-swatch-row" style="align-items:center">
              ${state.spaceColorPresets.map((c) => `<button type="button" class="color-swatch-btn ${m.draftColor === c ? 'active' : ''}" style="background:${c}" data-pick-swatch="${c}"></button>`).join('')}
              <input id="cs-custom-color" class="sp-custom-color-input" type="color" value="${esc(m.draftColor)}" title="Свой цвет" />
            </div>
          </div>
        </div>

        <div>
          <div class="sp-picker-tabs">
            <button type="button" class="sp-picker-tab ${m.draftIconTab === 'icon' ? 'active' : ''}" data-sp-icon-tab="icon">Иконки (${presets.length})</button>
            <button type="button" class="sp-picker-tab ${m.draftIconTab === 'emoji' ? 'active' : ''}" data-sp-icon-tab="emoji">Эмодзи (iOS)</button>
            <button type="button" class="sp-picker-tab ${m.draftIconTab === 'letter' ? 'active' : ''}" data-sp-icon-tab="letter">Буква</button>
            <button type="button" class="sp-picker-tab ${m.draftIconTab === 'image' ? 'active' : ''}" data-sp-icon-tab="image">Своё фото</button>
          </div>
          ${iconPickerBody}
        </div>

        <div class="form-grid-2">
          <div class="form-field">
            <label for="cs-name-input">Название сервера</label>
            <input id="cs-name-input" class="form-input" type="text" required value="${esc(m.draftName)}" placeholder="Например: Ивент-штаб или Комьюнити" />
          </div>
          <div class="form-field">
            <label for="cs-desc-input">Описание и правила сервера</label>
            <input id="cs-desc-input" class="form-input" type="text" value="${esc(m.draftDesc)}" placeholder="Короткое описание назначения сервера..." />
          </div>
        </div>

        <div class="form-grid-2">
          <div class="form-field">
            <label for="cs-sys-ch">Системный канал</label>
            <select id="cs-sys-ch" class="form-select">
              <option value="">Без системного канала</option>
              ${textChs.map((c) => `<option value="${esc(c.id)}" ${m.draftSystemCh === c.id ? 'selected' : ''}>#${esc(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label for="cs-afk-ch">Канал AFK</label>
            <select id="cs-afk-ch" class="form-select">
              <option value="" ${!m.draftAfkCh ? 'selected' : ''}>Без AFK-канала</option>
              ${voiceChs.map((c) => `<option value="${esc(c.id)}" ${m.draftAfkCh === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="form-grid-2">
          <div class="form-field">
            <label for="cs-afk-timeout">Таймаут AFK (любое число минут)</label>
            <div class="afk-input-wrap">
              <div class="afk-input-row">
                <input id="cs-afk-timeout" class="form-input mono" type="number" min="0" max="1440" value="${Number(m.draftAfkMin) || 0}" />
                <span style="font-size:12px;color:var(--text-muted)">мин</span>
              </div>
              <div class="afk-presets">
                ${afkPresets.map((p) => `<button type="button" class="afk-preset-pill ${Number(m.draftAfkMin) === p ? 'active' : ''}" data-afk-preset="${p}">${p}</button>`).join('')}
              </div>
            </div>
          </div>
          <div class="form-field">
            <label for="cs-notify">Уведомления по умолчанию</label>
            <select id="cs-notify" class="form-select">
              <option value="all" ${m.draftNotify === 'all' ? 'selected' : ''}>Все сообщения</option>
              <option value="mentions" ${m.draftNotify === 'mentions' ? 'selected' : ''}>Только @упоминания</option>
            </select>
          </div>
        </div>
      `;
    } else if (tab === 'roles') {
      const subMode = m.csRolesSubMode || 'constructor';
      const humanUsers = state.users.filter((u) => !u.isAI);
      const availUsers = humanUsers.filter((u) => !(m.draftUserOverrides || []).some((o) => o.userId === u.id));
      const serverAccessHtml = `
        <div>
          <div class="rbac-section-title">Доступ по ролям к этому серверу</div>
          <div class="rbac-rows">
            ${getSortedRoles()
              .map((role) => {
                const curLvl = role.isOwner ? 'edit' : m.draftPerms[role.id] !== undefined ? m.draftPerms[role.id] : 'none';
                return `
                  <div class="rbac-row">
                    <div class="rbac-entity">
                      <span class="role-dot" style="background:${esc(role.color)}"></span>
                      <span style="font-size:12.5px;font-weight:600">${esc(role.name)}</span>
                      <span style="font-size:10px;color:var(--text-muted)">Ранг ${role.rank || 0}</span>
                    </div>
                    <div class="rbac-segment">
                      ${levels.map((lv) => `<button type="button" class="rbac-seg-btn ${curLvl === lv.id ? `active-${lv.id}` : ''}" data-cs-draft-perm="${esc(role.id)}" data-perm-level="${lv.id}" ${role.isOwner ? 'disabled' : ''}>${lv.label}</button>`).join('')}
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
        <div>
          <div class="rbac-section-title">Индивидуальные права участников (${(m.draftUserOverrides || []).length})</div>
          <div class="rbac-rows">
            ${
              (m.draftUserOverrides || []).length
                ? m.draftUserOverrides
                    .map((ov) => {
                      const u = getUser(ov.userId);
                      return `
                        <div class="rbac-row">
                          <div class="rbac-entity" data-user-hover="${esc(u.id)}" style="cursor:pointer">
                            ${renderAvatarCircleHtml(u, { sm: true })}
                            <span style="font-size:12.5px;font-weight:600">${esc(u.name)}</span>
                          </div>
                          <div style="display:flex;align-items:center;gap:6px">
                            <div class="rbac-segment">
                              ${levels.map((lv) => `<button type="button" class="rbac-seg-btn ${ov.access === lv.id ? `active-${lv.id}` : ''}" data-cs-set-user="${esc(u.id)}" data-perm-level="${lv.id}">${lv.label}</button>`).join('')}
                            </div>
                            <button type="button" class="cu-icon-btn" data-cs-rem-user="${esc(u.id)}">${iconSvg('close', 13)}</button>
                          </div>
                        </div>
                      `;
                    })
                    .join('')
                : `<div style="font-size:12px;color:var(--text-muted)">Исключений нет — действуют права ролей.</div>`
            }
          </div>
          ${
            availUsers.length
              ? `<div class="override-add-row">
                   <select id="cs-user-select" class="form-select" style="flex:1" data-user-hover-select="cs-user-preview-btn">${availUsers.map((u) => `<option value="${esc(u.id)}">${esc(formatUserOptionLabel(u))}</option>`).join('')}</select>
                   <button type="button" id="cs-user-preview-btn" class="user-select-info-btn" data-user-hover="${esc(availUsers[0].id)}" data-user-card-click="1" title="Карточка и роли участника">${iconSvg('users', 13)}</button>
                   <select id="cs-user-level" class="form-select"><option value="edit">Управление</option><option value="comment" selected>Общение</option><option value="view">Просмотр</option><option value="none">Нет доступа</option></select>
                   <button type="button" class="btn btn-primary btn-sm" id="cs-add-user-btn">+ Добавить</button>
                 </div>`
              : ''
          }
        </div>
        <div style="display:flex;flex-direction:column;gap:6px">
          <label class="pref-toggle-row"><span>Участники могут создавать каналы на этом сервере</span><input id="cs-allow-create" type="checkbox" ${m.draftAllowCreate ? 'checked' : ''} /></label>
          <label class="pref-toggle-row"><span>Разрешить упоминания @all / @here</span><input id="cs-allow-mention" type="checkbox" ${m.draftAllowMentionAll ? 'checked' : ''} /></label>
        </div>
      `;

      tabHtml = `
        <div class="sp-picker-tabs" style="margin:0">
          <button type="button" class="sp-picker-tab ${subMode === 'constructor' ? 'active' : ''}" data-cs-roles-submode="constructor">Роли и иерархия (${state.roles.length})</button>
          <button type="button" class="sp-picker-tab ${subMode === 'server-access' ? 'active' : ''}" data-cs-roles-submode="server-access">Доступ к этому серверу</button>
        </div>
        ${subMode === 'constructor' ? renderRoleStudioBodyHtml(m) : serverAccessHtml}
      `;
    } else {
      const filteredAudit = filterChatAuditLog(existing, m);
      const canClearLog = existing && (canEdit(getChatSpaceAccess(existing, state.activeRoleId)) || hasRolePerm(state.activeRoleId, 'viewAuditLog'));
      const allHumans = state.users.filter((u) => !u.isAI);
      const ranges = [
        { id: 'all', label: 'Всё время' },
        { id: '7d', label: '7 дней' },
        { id: '30d', label: '30 дней' },
        { id: 'older', label: 'Старше 30 дн.' }
      ];
      tabHtml = `
        <div class="audit-filters">
          <div class="audit-filters-row">
            <input id="audit-search-input" class="form-input" style="flex:1;min-width:180px" type="search" value="${esc(m.auditSearch || '')}" placeholder="Поиск по сообщению, причине, каналу..." autocomplete="off" />
            <select id="audit-user-filter" class="form-select">
              <option value="all">Все участники</option>
              ${allHumans.map((u) => `<option value="${esc(u.id)}" ${m.auditUser === u.id ? 'selected' : ''}>${esc(u.name)} (@${esc(u.username || 'user')})</option>`).join('')}
            </select>
            <select id="audit-cat-filter" class="form-select">
              <option value="all" ${m.auditCategory === 'all' ? 'selected' : ''}>Все события</option>
              <option value="members" ${m.auditCategory === 'members' ? 'selected' : ''}>Участники и роли</option>
              <option value="channels" ${m.auditCategory === 'channels' ? 'selected' : ''}>Каналы и права</option>
              <option value="voice" ${m.auditCategory === 'voice' ? 'selected' : ''}>Голос и ники</option>
              <option value="system" ${m.auditCategory === 'system' ? 'selected' : ''}>Система</option>
            </select>
          </div>
          <div class="audit-filters-row" style="justify-content:space-between">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
              <span style="font-size:11px;color:var(--text-muted)">От</span>
              <input id="audit-date-from" class="form-input" type="date" value="${esc(m.auditDateFrom || '')}" />
              <span style="font-size:11px;color:var(--text-muted)">До</span>
              <input id="audit-date-to" class="form-input" type="date" value="${esc(m.auditDateTo || '')}" />
              <div class="afk-presets">
                ${ranges.map((rg) => `<button type="button" class="afk-preset-pill ${(m.auditRange || 'all') === rg.id ? 'active' : ''}" data-audit-range="${rg.id}">${rg.label}</button>`).join('')}
              </div>
            </div>
            ${canClearLog ? `<button type="button" class="btn btn-xs" style="color:var(--cu-red-text)" id="clear-audit-log-btn">${colorIconSvg('trash', 12, 'rose')} <span>Очистить журнал</span></button>` : ''}
          </div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;color:var(--text-muted)">
          <span id="cs-audit-count-label">Записей: ${filteredAudit.length} из ${(existing && existing.auditLog ? existing.auditLog.length : 0)}</span>
          <span>Журнал хранит полную историю без ограничения по дням</span>
        </div>
        <div id="cs-audit-list-box" class="audit-list">${renderAuditLogRowsHtml(filteredAudit)}</div>
      `;
    }

    const canDeleteServer = isEdit && getChatSpaces(srv).length > 1;
    root.innerHTML = `
      <div class="modal-card wide">
        <div class="modal-header">
          <div>
            <h2 class="modal-title">${iconSvg('cog', 16)} ${isEdit ? 'Настройка сервера' : 'Создать сервер'}</h2>
            <p class="modal-subtitle">Проект: ${esc(srv.name)} · Изолированный сервер, каналы, права и журнал действий</p>
          </div>
          <button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button>
        </div>
        <form id="chat-space-settings-form">
          <div class="modal-body">
            <div class="settings-tabs">
              <button type="button" class="settings-tab-btn ${tab === 'overview' ? 'active' : ''}" data-cs-tab="overview">Обзор и название</button>
              <button type="button" class="settings-tab-btn ${tab === 'roles' ? 'active' : ''}" data-cs-tab="roles">Роли и участники</button>
              ${isEdit ? `<button type="button" class="settings-tab-btn ${tab === 'audit' ? 'active' : ''}" data-cs-tab="audit">${colorIconSvg('clipboard', 13, 'slate')} <span>Журнал действий</span></button>` : ''}
            </div>
            ${tabHtml}
          </div>
          <div class="modal-footer">
            ${isEdit ? `<button type="button" class="btn btn-danger-outline" id="open-delete-cs-confirm-btn" ${canDeleteServer ? '' : 'disabled title="Нельзя удалить последний сервер"'}>Удалить</button>` : ''}
            <button type="button" class="btn btn-ghost" data-close-modal="1">Отмена</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Сохранить настройки' : 'Создать сервер'}</button>
          </div>
        </form>
      </div>
    `;
  }

  function renderNewFolderModalHtml(root) {
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <h2 class="modal-title">${iconSvg('folder', 16)} Новая папка в пространстве</h2>
            <p class="modal-subtitle">Группирует несколько листов и их общие права доступа</p>
          </div>
          <button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button>
        </div>
        <form id="new-folder-form">
          <div class="modal-body">
            <div class="form-field"><label for="nf-name">Название папки</label><input id="nf-name" class="form-input" type="text" required placeholder="Например: Сезонные ивенты" /></div>
            <div class="form-field"><label for="nf-first-list">Стартовый лист внутри папки</label><input id="nf-first-list" class="form-input" type="text" value="Задачи папки" /></div>
          </div>
          <div class="modal-footer"><button type="button" class="btn btn-ghost" data-close-modal="1">Отмена</button><button type="submit" class="btn btn-primary">Создать папку</button></div>
        </form>
      </div>
    `;
  }

  function renderChannelModalHtml(root) {
    const srv = getActiveServer();
    const m = state.modal;
    const isEdit = Boolean(m.channelId);
    const levels = [
      { id: 'none', label: 'Нет' },
      { id: 'view', label: 'Просмотр' },
      { id: 'comment', label: 'Писать' },
      { id: 'edit', label: 'Управление' }
    ];

    root.innerHTML = `
      <div class="modal-card wide">
        <div class="modal-header">
          <div>
            <h2 class="modal-title">${isEdit ? 'Редактировать канал' : 'Создать канал'} · ${esc(srv.shortName)}</h2>
            <p class="modal-subtitle">Текстовые и голосовые каналы с правами RBAC</p>
          </div>
          <button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button>
        </div>

        <form id="channel-editor-form">
          <div class="modal-body">
            <div class="form-field">
              <label>Тип канала</label>
              <div class="sp-picker-tabs" style="margin:0">
                <button type="button" class="sp-picker-tab ${m.draftKind === 'text' ? 'active' : ''}" data-ch-draft-kind="text"># Текстовый канал</button>
                <button type="button" class="sp-picker-tab ${m.draftKind === 'voice' ? 'active' : ''}" data-ch-draft-kind="voice">${colorIconSvg('volume', 13, 'emerald')} <span>Голосовой канал</span></button>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-field">
                <label for="ch-name-input">Название канала</label>
                <input id="ch-name-input" class="form-input" type="text" required value="${esc(m.draftName)}" placeholder="${m.draftKind === 'voice' ? 'Например: Штаб разработки' : 'Например: релизы-и-патчи'}" />
              </div>
              <div class="form-field">
                <label for="ch-topic-input">Тема / Описание</label>
                <input id="ch-topic-input" class="form-input" type="text" value="${esc(m.draftTopic)}" placeholder="Для чего нужен этот канал..." />
              </div>
            </div>

            <div class="cu-private-toggle-bar">
              <div style="display:flex;align-items:center;gap:8px">
                ${iconSvg('lock', 14)}
                <span><strong>Закрытый канал:</strong> ${m.draftPrivate ? 'Доступ только выбранным ролям' : 'Открыт команде по умолчанию'}</span>
              </div>
              <button type="button" class="btn btn-xs" id="ch-toggle-private-btn">${m.draftPrivate ? 'Сделать открытым' : `${colorIconSvg('lock', 11, 'amber')} Сделать закрытым`}</button>
            </div>

            <div>
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
                <div class="rbac-section-title" style="margin:0">Права доступа по ролям</div>
                ${isEdit ? `<button type="button" class="btn btn-xs" data-open-perms="channel" data-channel-id="${esc(m.channelId)}">${iconSvg('shield', 12)} Матрица + исключения</button>` : ''}
              </div>
              <div class="rbac-rows">
                ${state.roles
                  .map((role) => {
                    const curLvl = role.isOwner ? 'edit' : m.draftPerms[role.id] || 'none';
                    return `
                      <div class="rbac-row">
                        <div class="rbac-entity">
                          <span class="role-dot" style="background:${esc(role.color)}"></span>
                          <span style="font-size:12.5px;font-weight:600">${esc(role.name)}</span>
                        </div>
                        <div class="rbac-segment">
                          ${levels
                            .map(
                              (lv) => `<button type="button" class="rbac-seg-btn ${curLvl === lv.id ? `active-${lv.id}` : ''}" data-ch-draft-perm="${esc(role.id)}" data-perm-level="${lv.id}" ${role.isOwner ? 'disabled' : ''}>${lv.label}</button>`
                            )
                            .join('')}
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" data-close-modal="1">Отмена</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Сохранить канал' : 'Создать канал'}</button>
          </div>
        </form>
      </div>
    `;
  }

  function renderAppleEmojiPickerHtml(m) {
    const filteredEmojis = filterAppleEmojis(m.draftEmojiCat || 'Popular', m.draftEmojiSearch || '');
    return `
      <div class="sp-emoji-panel">
        <div class="sp-emoji-search-row">
          <input id="sp-emoji-search" class="form-input" type="search" value="${esc(m.draftEmojiSearch || '')}" placeholder="Поиск среди ${APPLE_EMOJIS.length || 1895} Apple эмодзи (огонь, меч, rocket, game)..." autocomplete="off" />
          <span id="sp-emoji-count-label" class="sp-emoji-count">${m.draftEmojiSearch ? `Найдено: ${filteredEmojis.length}` : `${filteredEmojis.length} / ${APPLE_EMOJIS.length || filteredEmojis.length}`}</span>
        </div>
        <div class="sp-emoji-cats">
          ${APPLE_CATEGORIES.map(
            (cat) => `<button type="button" class="sp-emoji-cat-btn ${(m.draftEmojiCat || 'Popular') === cat.id && !m.draftEmojiSearch ? 'active' : ''}" data-sp-emoji-cat="${esc(cat.id)}">${esc(cat.label)}</button>`
          ).join('')}
        </div>
        <div id="sp-emoji-grid-box" class="sp-emoji-grid">
          ${
            filteredEmojis.length
              ? filteredEmojis
                  .map((row) => {
                    const isActive = m.draftEmojiImage ? m.draftEmojiImage === row[5] : m.draftEmojiChar === row[0];
                    return `<button type="button" class="sp-emoji-btn ${isActive ? 'active' : ''}" data-pick-apple-emoji="${esc(row[0])}" data-pick-apple-img="${esc(row[5])}" title="${esc(row[1] || row[0])}">${renderAppleEmojiSpriteHtml(row)}</button>`;
                  })
                  .join('')
              : `<div style="grid-column:1/-1;padding:18px;text-align:center;font-size:12px;color:var(--text-muted)">Эмодзи не найдены</div>`
          }
        </div>
      </div>
    `;
  }

  function renderSpaceEmojiGridOnly() {
    if (!state.modal || (state.modal.type !== 'space' && state.modal.type !== 'chat-space' && state.modal.type !== 'profile')) return;
    const m = state.modal;
    const gridEl = document.getElementById('sp-emoji-grid-box');
    const countEl = document.getElementById('sp-emoji-count-label');
    const filtered = filterAppleEmojis(m.draftEmojiCat || 'Popular', m.draftEmojiSearch || '');
    if (countEl) {
      countEl.textContent = m.draftEmojiSearch
        ? `Найдено: ${filtered.length}`
        : `${filtered.length} / ${APPLE_EMOJIS.length || filtered.length}`;
    }
    if (!gridEl) return;
    gridEl.innerHTML = filtered.length
      ? filtered
          .map((row) => {
            const isActive = m.draftEmojiImage ? m.draftEmojiImage === row[5] : m.draftEmojiChar === row[0];
            return `<button type="button" class="sp-emoji-btn ${isActive ? 'active' : ''}" data-pick-apple-emoji="${esc(row[0])}" data-pick-apple-img="${esc(row[5])}" title="${esc(row[1] || row[0])}">${renderAppleEmojiSpriteHtml(row)}</button>`;
          })
          .join('')
      : `<div style="grid-column:1/-1;padding:18px;text-align:center;font-size:12px;color:var(--text-muted)">Эмодзи не найдены — попробуйте «огонь», «меч», «rocket»</div>`;
  }

  function renderSpaceModalHtml(root) {
    const srv = getActiveServer();
    const m = state.modal;
    const isEdit = Boolean(m.spaceId);
    const levels = [{ id: 'none', label: 'Нет' }, { id: 'view', label: 'Просмотр' }, { id: 'comment', label: 'Коммент.' }, { id: 'edit', label: 'Редакт.' }];

    const previewSpace = {
      name: m.draftName || 'Новое пространство',
      color: m.draftColor,
      iconType: m.draftIconTab,
      iconValue: m.draftIconValue,
      emojiChar: m.draftEmojiChar,
      emojiImage: m.draftEmojiImage,
      shortLetter: m.draftLetter,
      imageDataUrl: m.draftImageUrl
    };

    const presets = state.spaceIconPresets.length
      ? state.spaceIconPresets
      : ['lightbulb', 'code', 'book', 'shield', 'palette', 'flame', 'cpu', 'rocket', 'star', 'crown', 'bug', 'server', 'trophy', 'map', 'lock', 'bolt', 'compass', 'wrench', 'layers', 'sparkles'].map((id) => ({ id, name: id }));

    let tabBodyHtml = '';
    if (m.draftIconTab === 'icon') {
      tabBodyHtml = `
        <div class="sp-icon-grid">
          ${presets
            .map(
              (ic) => `
              <button type="button" class="sp-icon-opt ${m.draftIconValue === ic.id ? 'active' : ''}" data-pick-sp-icon="${esc(ic.id)}" title="${esc(ic.name)}" style="color:${esc(m.draftColor)}">
                ${iconSvg(ic.id, 17)}
              </button>
            `
            )
            .join('')}
        </div>
      `;
    } else if (m.draftIconTab === 'emoji') {
      tabBodyHtml = renderAppleEmojiPickerHtml(m);
    } else if (m.draftIconTab === 'letter') {
      tabBodyHtml = `
        <div style="display:flex;align-items:center;gap:10px;padding:6px 2px">
          <input id="sp-letter-input" class="form-input" style="width:90px;text-align:center;font-weight:700;font-size:15px" type="text" maxlength="2" value="${esc(m.draftLetter)}" placeholder="A" />
          <span style="font-size:12px;color:var(--text-muted)">Введите 1–2 буквы для монограммы пространства на выбранном цвете.</span>
        </div>
      `;
    } else {
      tabBodyHtml = `
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <button type="button" class="btn btn-sm" id="sp-upload-img-btn">Загрузить PNG / JPG / SVG</button>
          <input id="sp-img-file-input" type="file" accept="image/*" class="hidden" />
          ${m.draftImageUrl ? `<button type="button" class="btn btn-xs btn-ghost" id="sp-reset-img-btn">Сбросить фото</button>` : `<span style="font-size:12px;color:var(--text-muted)">Изображение отобразится в боковом меню и крошках</span>`}
        </div>
      `;
    }

    root.innerHTML = `
      <div class="modal-card wide">
        <div class="modal-header">
          <div>
            <h2 class="modal-title">${isEdit ? 'Редактировать пространство' : 'Создать пространство'}</h2>
            <p class="modal-subtitle">Сервер: ${esc(srv.name)} · Hub Laconio Icon & Apple Emoji Customizer + RBAC</p>
          </div>
          <button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button>
        </div>

        <form id="space-editor-form">
          <div class="modal-body">
            <!-- Live Preview + Color Swatches -->
            <div class="sp-preview-bar">
              ${renderSpaceAvatarHtml(previewSpace, 44)}
              <div style="flex:1;min-width:0">
                <div style="font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:6px">Цвет иконки и пространства</div>
                <div class="color-swatch-row" style="align-items:center">
                  ${state.spaceColorPresets.map((c) => `<button type="button" class="color-swatch-btn ${m.draftColor === c ? 'active' : ''}" style="background:${c}" data-pick-swatch="${c}"></button>`).join('')}
                  <input id="sp-custom-color" class="sp-custom-color-input" type="color" value="${esc(m.draftColor)}" title="Свой цвет" />
                </div>
              </div>
            </div>

            <!-- 4-Tab Hub Laconio Icon & Apple Emoji Picker -->
            <div>
              <div class="sp-picker-tabs">
                <button type="button" class="sp-picker-tab ${m.draftIconTab === 'icon' ? 'active' : ''}" data-sp-icon-tab="icon">Иконки (${presets.length})</button>
                <button type="button" class="sp-picker-tab ${m.draftIconTab === 'emoji' ? 'active' : ''}" data-sp-icon-tab="emoji">Эмодзи (iOS)</button>
                <button type="button" class="sp-picker-tab ${m.draftIconTab === 'letter' ? 'active' : ''}" data-sp-icon-tab="letter">Буква</button>
                <button type="button" class="sp-picker-tab ${m.draftIconTab === 'image' ? 'active' : ''}" data-sp-icon-tab="image">Своё фото</button>
              </div>
              ${tabBodyHtml}
            </div>

            <div class="form-grid-2">
              <div class="form-field">
                <label for="sp-name">Название пространства</label>
                <input id="sp-name" class="form-input" type="text" required value="${esc(m.draftName)}" placeholder="Например: Экономика и донат" />
              </div>
              <div class="form-field">
                <label for="sp-desc">Описание</label>
                <input id="sp-desc" class="form-input" type="text" value="${esc(m.draftDesc)}" placeholder="За что отвечает пространство..." />
              </div>
            </div>

            ${!isEdit ? `<div class="form-field"><label for="sp-init-branch">Стартовая ветка (в папке «Основное»)</label><input id="sp-init-branch" class="form-input" type="text" value="Борда задач" /></div>` : ''}

            <div>
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
                <div class="rbac-section-title" style="margin:0">Быстрые права по ролям</div>
                ${isEdit ? `<button type="button" class="btn btn-xs" data-open-perms="space" data-space-id="${esc(m.spaceId)}">${iconSvg('shield', 12)} Полная матрица + исключения</button>` : ''}
              </div>
              <div class="rbac-rows">
                ${state.roles
                  .map((role) => {
                    const curLvl = role.isOwner ? 'edit' : m.draftPerms[role.id] || 'none';
                    return `<div class="rbac-row"><div class="rbac-entity"><span class="role-dot" style="background:${esc(role.color)}"></span><span style="font-size:12.5px;font-weight:600">${esc(role.name)}</span></div><div class="rbac-segment">${levels.map((lv) => `<button type="button" class="rbac-seg-btn ${curLvl === lv.id ? `active-${lv.id}` : ''}" data-draft-space-perm="${esc(role.id)}" data-perm-level="${lv.id}" ${role.isOwner ? 'disabled' : ''}>${lv.label}</button>`).join('')}</div></div>`;
                  })
                  .join('')}
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" data-close-modal="1">Отмена</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Сохранить изменения' : 'Создать пространство'}</button>
          </div>
        </form>
      </div>
    `;
  }

  function renderProfileModalHtml(root) {
    const p = state.userProfile;
    const m = state.modal || {};
    const vs = m.draftVoice || p.voiceSettings;
    const cs = m.draftChat || p.chatSettings;
    const curUser = getCurrentSimUser();
    const activeTab = m.activeTab || 'profile';
    const draftColor = m.draftColor || p.avatarColor;
    const isDirty = Boolean(m.isDirty);

    const sliderPct = (val, min, max) => {
      const n = Number(val);
      const lo = Number(min);
      const hi = Number(max);
      if (!Number.isFinite(n) || !Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) return '0%';
      const pct = Math.max(0, Math.min(100, ((n - lo) / (hi - lo)) * 100));
      return `${pct.toFixed(1)}%`;
    };

    const dcChevronSvg = `<span class="dc-select-chevron" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg></span>`;

    const dcSwitchHtml = (id, checked) => `
      <span class="dc-switch">
        <input id="${esc(id)}" type="checkbox" ${checked ? 'checked' : ''} />
        <span class="dc-switch-track">
          <span class="dc-switch-thumb" aria-hidden="true">
            <svg class="dc-switch-ico-off" width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="2.5" y1="2.5" x2="9.5" y2="9.5"></line><line x1="9.5" y1="2.5" x2="2.5" y2="9.5"></line></svg>
            <svg class="dc-switch-ico-on" width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="2.2 6.2 4.8 8.8 9.8 3.2"></polyline></svg>
          </span>
        </span>
      </span>
    `;

    const tabTitleMap = {
      profile: t('settings.tab.profile'),
      security: t('settings.tab.security'),
      appearance: t('settings.tab.appearance'),
      voice: t('settings.tab.voice'),
      chat: t('settings.tab.chat')
    };
    const pageTitle = tabTitleMap[activeTab] || t('settings.title');

    let tabBody = '';
    if (activeTab === 'profile') {
      const draftUname = m.draftUsername !== undefined ? m.draftUsername : curUser.username || p.username || 'username1';
      const draftDispName = m.draftDisplayName !== undefined ? m.draftDisplayName : curUser.name || p.name;
      const draftStatus = m.draftStatus !== undefined ? m.draftStatus : (curUser.id === 'u-alexey' ? p.status : curUser.status) || 'online';
      const draftDefModel = m.draftDefaultModelId !== undefined ? m.draftDefaultModelId : p.defaultModelId;
      const draftPrefAi = m.draftPrefAi !== undefined ? m.draftPrefAi : Boolean(p.prefs && p.prefs.notifyAiApproval);
      const draftPrefSound = m.draftPrefSound !== undefined ? m.draftPrefSound : Boolean(p.prefs && p.prefs.notifyChatSound);
      const draftPrefCompact = m.draftPrefCompact !== undefined ? m.draftPrefCompact : Boolean(p.prefs && p.prefs.compactCards);
      const validFmt = isUsernameValidFormat(draftUname);
      const taken = validFmt && isUsernameTaken(draftUname, curUser.id);
      const unameStatusHtml = !validFmt
        ? `<div id="prof-username-status" class="username-status-line is-err">✕ Латиница, цифры, . _ - (от 2 до 24 символов)</div>`
        : taken
        ? `<div id="prof-username-status" class="username-status-line is-err">✕ Юзернейм @${esc(draftUname)} уже занят</div>`
        : `<div id="prof-username-status" class="username-status-line is-ok">✓ @${esc(draftUname)} свободен</div>`;

      const avTab = m.draftAvatarTab || 'initials';
      const avType = m.draftAvatarType || 'initials';
      const previewDraftUser = {
        name: draftDispName,
        initials: computeInitials(draftDispName),
        avatarColor: draftColor,
        avatarType: avType === 'image' && m.draftCropSrc && !m.draftImageUrl ? 'initials' : avType,
        avatarEmojiChar: m.draftEmojiChar,
        avatarEmojiImage: m.draftEmojiImage,
        avatarImageUrl: m.draftImageUrl || m.draftCropSrc
      };
      if (avType === 'image' && (m.draftImageUrl || m.draftCropSrc)) {
        previewDraftUser.avatarType = 'image';
        previewDraftUser.avatarImageUrl = m.draftImageUrl || m.draftCropSrc;
      }

      const colorPaletteHtml = `
        <div class="color-swatch-row">
          ${SWATCH_COLORS_6.map((c) => `<button type="button" class="color-swatch-btn ${draftColor === c ? 'active' : ''}" style="background:${c}" data-pick-swatch="${c}"></button>`).join('')}
          <label class="color-swatch-custom" title="Свой цвет фона">
            <input id="prof-custom-color" type="color" value="${esc(draftColor)}" />
            <span>+</span>
          </label>
        </div>
      `;

      let avatarStudioBody = '';
      if (avTab === 'initials') {
        avatarStudioBody = `
          <div>
            <div class="dc-field-label" style="margin-bottom:6px">Цвет фона инициалов и баннера</div>
            ${colorPaletteHtml}
          </div>
        `;
      } else if (avTab === 'emoji') {
        avatarStudioBody = `
          <div style="display:flex;flex-direction:column;gap:8px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
              <span class="dc-field-label" style="margin:0">Фон под эмодзи</span>
              ${colorPaletteHtml}
            </div>
            ${renderAppleEmojiPickerHtml(m)}
          </div>
        `;
      } else if (avTab === 'image') {
        const cropZ = m.cropZoom || 1;
        avatarStudioBody = `
          <div style="display:flex;flex-direction:column;gap:9px">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <button type="button" class="dc-btn-blurple" style="height:34px;padding:0 14px;font-size:12.5px" id="prof-avatar-upload-btn">${colorIconSvg('folder', 13, 'amber')} <span>Выбрать файл / логотип</span></button>
              <input id="prof-avatar-file" type="file" accept="image/*,.svg,.ico,.webp" class="hidden" />
              ${m.draftCropSrc ? `<button type="button" class="dc-btn-green" id="prof-apply-crop-btn">✓ Применить кадр</button>` : ''}
              ${m.draftCropSrc ? `<button type="button" class="dc-btn-link" id="prof-reset-crop-btn">↺ Сбросить масштаб</button>` : ''}
              ${m.draftImageUrl || m.draftCropSrc ? `<button type="button" class="dc-btn-danger" style="height:32px;padding:0 12px;font-size:12px" id="prof-clear-avatar-img-btn">Удалить фото</button>` : ''}
            </div>
            ${
              m.draftCropSrc
                ? `<div class="avatar-crop-card">
                     <div id="prof-avatar-cropper" class="avatar-crop-stage">
                       <img id="prof-crop-img" class="avatar-crop-img" src="${esc(m.draftCropSrc)}" alt="" draggable="false" />
                       <div class="avatar-crop-mask"></div>
                     </div>
                     <div class="avatar-crop-controls">
                       <button type="button" class="btn btn-xs" data-crop-zoom-step="-0.15" title="Уменьшить">−</button>
                       <input id="prof-crop-zoom" type="range" min="0.65" max="3" step="0.02" value="${cropZ}" />
                       <button type="button" class="btn btn-xs" data-crop-zoom-step="0.15" title="Приблизить">+</button>
                       <span id="prof-crop-zoom-val" class="avatar-crop-zoom-val">${Math.round(cropZ * 100)}%</span>
                     </div>
                     <div class="avatar-crop-hint">Потяните изображение пальцем или мышью внутри круга · колёсико и ползунок меняют размер</div>
                   </div>`
                : `<div class="dc-field-hint">Загрузите PNG, JPG, WebP или SVG-логотип — сразу откроется кадрирование с изменением масштаба и перетаскиванием.</div>`
            }
          </div>
        `;
      } else {
        const camOn = Boolean(m.cameraActive && activeAvatarCameraStream);
        avatarStudioBody = `
          <div class="avatar-cam-card">
            <div class="avatar-cam-stage">
              <video id="prof-camera-video" class="avatar-cam-video ${camOn ? '' : 'hidden'}" style="transform:${(m.cameraFacing || 'user') === 'user' ? 'scaleX(-1)' : 'none'}" autoplay playsinline muted></video>
              ${
                camOn
                  ? ''
                  : `<div class="avatar-cam-placeholder">${m.cameraError ? esc(m.cameraError) : 'Нажмите «Включить камеру» или выберите системную камеру телефона / файл.'}</div>`
              }
            </div>
            <div style="display:flex;align-items:center;justify-content:center;gap:7px;flex-wrap:wrap">
              ${
                camOn
                  ? `<button type="button" class="dc-btn-blurple" style="height:34px;padding:0 14px;font-size:12.5px" id="prof-cam-snap-btn">${colorIconSvg('camera', 13, 'sky')} <span>Сделать фото</span></button>
                     <button type="button" class="dc-btn-secondary" style="height:34px;padding:0 12px;font-size:12px" id="prof-cam-flip-btn">${colorIconSvg('refresh', 12, 'indigo')} <span>Камера (${m.cameraFacing === 'environment' ? 'Задняя' : 'Фронтальная'})</span></button>
                     <button type="button" class="dc-btn-link" id="prof-cam-stop-btn">Выключить</button>`
                  : `<button type="button" class="dc-btn-blurple" style="height:34px;padding:0 14px;font-size:12.5px" id="prof-cam-start-btn">${colorIconSvg('camera', 13, 'sky')} <span>Включить камеру</span></button>
                     <button type="button" class="dc-btn-secondary" style="height:34px;padding:0 14px;font-size:12.5px" id="prof-cam-native-btn">${colorIconSvg('smartphone', 13, 'purple')} <span>Камера телефона / Файл</span></button>`
              }
              <input id="prof-camera-native-file" type="file" accept="image/*" capture="user" class="hidden" />
            </div>
          </div>
        `;
      }

      const curTheme = getEffectiveTheme(m.draftTheme || state.theme);
      tabBody = `
        <div class="dc-profile-card">
          <div class="dc-profile-banner" style="background:${esc(draftColor)}"></div>
          <div class="dc-profile-header-row">
            <div class="dc-profile-avatar-ring">
              ${renderAvatarCircleHtml(previewDraftUser, { sizePx: 80, fontSizePx: 26 })}
              <span class="dc-profile-status-badge st-${esc(draftStatus)}" title="${esc((USER_STATUS_META[draftStatus] && USER_STATUS_META[draftStatus].label) || draftStatus)}"></span>
            </div>
            <div class="dc-profile-identity">
              <div class="dc-profile-display-name">${esc(draftDispName)}</div>
              <div class="dc-profile-username-sub">@${esc(draftUname || 'user')}</div>
            </div>
          </div>
          <div class="dc-profile-inner-box">
            <div class="dc-settings-grid-2">
              <div class="dc-field">
                <label class="dc-field-label" for="prof-name">Отображаемое имя</label>
                <input id="prof-name" class="dc-input" type="text" required value="${esc(draftDispName)}" />
              </div>
              <div class="dc-field">
                <label class="dc-field-label" for="prof-username">
                  <span>Имя пользователя (@)</span>
                  <button type="button" class="dc-btn-link" id="prof-random-username-btn" style="padding:0 4px;font-size:11px;display:inline-flex;align-items:center;gap:4px">${colorIconSvg('shuffle', 11, 'purple')} <span>Случайный</span></button>
                </label>
                <input id="prof-username" class="dc-input mono" type="text" required value="${esc(draftUname)}" placeholder="dog558" autocomplete="off" />
                ${unameStatusHtml}
              </div>
            </div>
          </div>
        </div>

        <div class="prof-avatar-card">
          <div class="prof-avatar-top">
            <div class="prof-avatar-preview-wrap">
              ${renderAvatarCircleHtml(previewDraftUser, { sizePx: 52, fontSizePx: 18 })}
            </div>
            <div style="flex:1;min-width:190px">
              <div class="dc-field-label" style="margin-bottom:6px">Аватар профиля</div>
              <div class="sp-picker-tabs" style="margin:0">
                <button type="button" class="sp-picker-tab ${avTab === 'initials' ? 'active' : ''}" data-prof-avatar-tab="initials">Буквы</button>
                <button type="button" class="sp-picker-tab ${avTab === 'emoji' ? 'active' : ''}" data-prof-avatar-tab="emoji">Эмодзи</button>
                <button type="button" class="sp-picker-tab ${avTab === 'image' ? 'active' : ''}" data-prof-avatar-tab="image">Файл / Лого</button>
                <button type="button" class="sp-picker-tab ${avTab === 'camera' ? 'active' : ''}" data-prof-avatar-tab="camera">${colorIconSvg('camera', 12, 'sky')} <span>Камера</span></button>
              </div>
            </div>
          </div>
          ${avatarStudioBody}
        </div>

        <div class="dc-settings-grid-2">
          <div class="dc-field">
            <label class="dc-field-label" for="prof-status">Статус</label>
            <div class="dc-select-wrap">
              <select id="prof-status" class="dc-select">${Object.entries(USER_STATUS_META).map(([k, v]) => `<option value="${k}" ${draftStatus === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select>
              ${dcChevronSvg}
            </div>
          </div>
          <div class="dc-field">
            <label class="dc-field-label" for="prof-default-model">ИИ-модель по умолчанию</label>
            <div class="dc-select-wrap">
              <select id="prof-default-model" class="dc-select">${state.aiModelsFlat.map((mod) => `<option value="${esc(mod.id)}" ${draftDefModel === mod.id ? 'selected' : ''}>${esc(mod.name)}</option>`).join('')}</select>
              ${dcChevronSvg}
            </div>
          </div>
        </div>

        <hr class="dc-settings-divider" />

        <div class="dc-field">
          <div class="dc-field-label">Тема интерфейса</div>
          <input type="hidden" id="prof-theme" value="${esc(curTheme)}" />
          <div class="dc-theme-cards" role="radiogroup" aria-label="Тема интерфейса">
            ${THEME_OPTIONS.map((opt) => `
              <button type="button" class="dc-radio-card ${curTheme === opt.id ? 'active' : ''}" data-prof-pick-theme="${opt.id}" role="radio" aria-checked="${curTheme === opt.id ? 'true' : 'false'}">
                <span class="dc-radio-dot" aria-hidden="true"></span>
                ${colorIconSvg(opt.iconName, 14, opt.tone)}
                <span>${opt.label}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <hr class="dc-settings-divider" />

        <div class="dc-section-heading" style="margin-bottom:8px">Уведомления и интерфейс</div>
        <div class="dc-toggle-list">
          <label class="dc-toggle-row">
            <div class="dc-toggle-info">
              <div class="dc-toggle-title">Уведомления о задачах ИИ на проверке</div>
              <div class="dc-toggle-desc">Показывать сигналы, когда ИИ-агент завершил задачу и ждёт подтверждения.</div>
            </div>
            ${dcSwitchHtml('prof-pref-ai', draftPrefAi)}
          </label>
          <label class="dc-toggle-row">
            <div class="dc-toggle-info">
              <div class="dc-toggle-title">Звук сообщений в командном чате</div>
              <div class="dc-toggle-desc">Воспроизводить звуковое оповещение при входящих сообщениях команды.</div>
            </div>
            ${dcSwitchHtml('prof-pref-sound', draftPrefSound)}
          </label>
          <label class="dc-toggle-row">
            <div class="dc-toggle-info">
              <div class="dc-toggle-title">Компактные карточки на доске</div>
              <div class="dc-toggle-desc">Уменьшить отступы и высоту карточек задач на канбан-доске.</div>
            </div>
            ${dcSwitchHtml('prof-pref-compact', draftPrefCompact)}
          </label>
        </div>

        <hr class="dc-settings-divider" />

        <div class="dc-stack-12">
          <div class="dc-info-card">
            <div style="display:flex;align-items:center;gap:12px;min-width:0">
              ${iconSvg('google', 18)}
              <div style="min-width:0">
                <div style="font-size:14px;font-weight:600;color:var(--dcs-heading)">Google-аккаунт (Antigravity Widget)</div>
                <div style="font-size:12px;color:${p.googleVerified ? 'var(--dcs-green)' : 'var(--dcs-text-muted)'}">${p.googleVerified ? `Подтверждён: ${esc(p.email)}` : `Не подтверждён (${esc(p.email)})`}</div>
              </div>
            </div>
            <button type="button" class="${p.googleVerified ? 'dc-btn-secondary' : 'dc-btn-blurple'}" style="height:32px;padding:0 14px;font-size:12.5px" id="profile-toggle-google-btn">${p.googleVerified ? 'Отключить' : 'Подтвердить'}</button>
          </div>

          <div class="dc-info-card">
            <div style="display:flex;align-items:center;gap:12px;min-width:0">
              ${colorIconSvg('database', 16, 'amber')}
              <div style="min-width:0">
                <div style="font-size:14px;font-weight:600;color:var(--dcs-heading)">Резервная копия профиля и логотипа</div>
                <div style="font-size:12px;color:var(--dcs-text-muted)">Перенос никнейма, аватара, логотипа и настроек между браузерами (.json)</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
              <button type="button" class="dc-btn-secondary" style="height:32px;padding:0 12px;font-size:12.5px" id="prof-export-snapshot-btn">Экспорт</button>
              <button type="button" class="dc-btn-blurple" style="height:32px;padding:0 12px;font-size:12.5px" id="prof-import-snapshot-btn">Импорт</button>
            </div>
          </div>
        </div>

        <div style="margin-top:20px">
          ${window.LaconioAuthUI && typeof window.LaconioAuthUI.renderProfileAccountSectionHtml === 'function' ? window.LaconioAuthUI.renderProfileAccountSectionHtml() : ''}
        </div>
      `;
    } else if (activeTab === 'voice') {
      const inputs = state.audioDevices.inputs || [];
      const outputs = state.audioDevices.outputs || [];
      const pttLabel = String(vs.pttKey || 'KeyV').replace(/^Key/, '');
      const inVolPct = sliderPct(vs.inputVolume, 0, 200);
      const outVolPct = sliderPct(vs.outputVolume, 0, 200);
      const sensPct = sliderPct(vs.sensitivityDb, -100, 0);
      const pttDelayPct = sliderPct(vs.pttDelayMs, 0, 1000);
      tabBody = `
        <div class="dc-section-heading">Настройки голоса</div>

        <div class="dc-settings-grid-2">
          <div class="dc-field">
            <label class="dc-field-label" for="vs-input-device">Устройство ввода</label>
            <div class="dc-select-wrap">
              <select id="vs-input-device" class="dc-select">${inputs.map((d) => `<option value="${esc(d.id)}" ${vs.inputDevice === d.id ? 'selected' : ''}>${esc(d.label)}</option>`).join('')}</select>
              ${dcChevronSvg}
            </div>
          </div>
          <div class="dc-field">
            <label class="dc-field-label" for="vs-output-device">Устройство вывода</label>
            <div class="dc-select-wrap">
              <select id="vs-output-device" class="dc-select">${outputs.map((d) => `<option value="${esc(d.id)}" ${vs.outputDevice === d.id ? 'selected' : ''}>${esc(d.label)}</option>`).join('')}</select>
              ${dcChevronSvg}
            </div>
          </div>
        </div>

        <div class="dc-settings-grid-2" style="margin-top:22px">
          <div class="dc-field">
            <label class="dc-field-label" for="vs-input-vol">
              <span>Громкость микрофона</span>
              <span id="vs-input-vol-val" class="dc-field-label-val">${vs.inputVolume}%</span>
            </label>
            <div class="dc-slider-wrap has-mid-mark">
              <input id="vs-input-vol" class="dc-slider" type="range" min="0" max="200" value="${vs.inputVolume}" style="--slider-pct:${inVolPct}" />
            </div>
          </div>
          <div class="dc-field">
            <label class="dc-field-label" for="vs-output-vol">
              <span>Громкость звука</span>
              <span id="vs-output-vol-val" class="dc-field-label-val">${vs.outputVolume}%</span>
            </label>
            <div class="dc-slider-wrap has-mid-mark">
              <input id="vs-output-vol" class="dc-slider" type="range" min="0" max="200" value="${vs.outputVolume}" style="--slider-pct:${outVolPct}" />
            </div>
          </div>
        </div>

        <div class="dc-field" style="margin-top:24px">
          <div class="dc-field-label">Проверка микрофона</div>
          <p class="dc-field-desc">Проблемы с микрофоном? Начните проверку и скажите что-нибудь — мы покажем уровень входного сигнала.</p>
          <div class="dc-mic-test-row">
            <button type="button" class="${state.micTestActive ? 'dc-btn-danger' : 'dc-btn-blurple'}" id="toggle-mic-test-btn">${state.micTestActive ? 'Остановить' : 'Давайте проверим'}</button>
            <div class="dc-mic-vu-track"><div id="mic-vu-fill" class="mic-vu-fill"></div></div>
            <span id="mic-vu-db" class="dc-mic-vu-db">${state.micTestActive ? '-32 dB' : '— dB'}</span>
          </div>
        </div>

        <hr class="dc-settings-divider" />

        <div class="dc-field">
          <div class="dc-field-label">Режим ввода</div>
          <div class="dc-radio-group" role="radiogroup" aria-label="Режим ввода">
            <button type="button" class="dc-radio-card ${vs.inputMode === 'vad' ? 'active' : ''}" data-vs-input-mode="vad" role="radio" aria-checked="${vs.inputMode === 'vad' ? 'true' : 'false'}">
              <span class="dc-radio-dot" aria-hidden="true"></span>
              <span class="dc-radio-card-meta">
                <span>Активация по голосу</span>
                <span class="dc-radio-card-desc">Микрофон автоматически включается, когда вы говорите</span>
              </span>
            </button>
            <button type="button" class="dc-radio-card ${vs.inputMode === 'ptt' ? 'active' : ''}" data-vs-input-mode="ptt" role="radio" aria-checked="${vs.inputMode === 'ptt' ? 'true' : 'false'}">
              <span class="dc-radio-dot" aria-hidden="true"></span>
              <span class="dc-radio-card-meta">
                <span>Режим рации (Push-to-Talk)</span>
                <span class="dc-radio-card-desc">Микрофон включается только при удержании выбранной клавиши</span>
              </span>
            </button>
          </div>
        </div>

        <div style="margin-top:22px">
          ${
            vs.inputMode === 'ptt'
              ? `<div class="dc-settings-grid-2">
                   <div class="dc-field">
                     <div class="dc-field-label">Клавиша рации (PTT)</div>
                     <button type="button" class="dc-ptt-bind-btn ${state.pttListening ? 'is-listening' : ''}" id="bind-ptt-key-btn">
                       <span>${state.pttListening ? 'Нажмите любую клавишу...' : esc(pttLabel)}</span>
                       <span class="dc-ptt-bind-pill">${state.pttListening ? 'ESC — отмена' : 'Изменить'}</span>
                     </button>
                   </div>
                   <div class="dc-field">
                     <label class="dc-field-label" for="vs-ptt-delay">
                       <span>Задержка отпускания</span>
                       <span id="vs-ptt-delay-val" class="dc-field-label-val">${vs.pttDelayMs} мс</span>
                     </label>
                     <div class="dc-slider-wrap">
                       <input id="vs-ptt-delay" class="dc-slider" type="range" min="0" max="1000" step="50" value="${vs.pttDelayMs}" style="--slider-pct:${pttDelayPct}" />
                     </div>
                   </div>
                 </div>`
              : `<div class="dc-field">
                   <div class="dc-field-label">
                     <span>Чувствительность ввода</span>
                     <span id="vs-sens-db-val" class="dc-field-label-val">${vs.sensitivityDb} dB</span>
                   </div>
                   <label class="dc-auto-sens-row" for="vs-auto-sens">
                     <span class="dc-auto-sens-text">Автоматически определять чувствительность ввода</span>
                     ${dcSwitchHtml('vs-auto-sens', vs.autoSensitivity)}
                   </label>
                   <div class="dc-slider-wrap">
                     <input id="vs-sens-db" class="dc-slider dc-slider-sens" type="range" min="-100" max="0" value="${vs.sensitivityDb}" style="--slider-pct:${sensPct}" ${vs.autoSensitivity ? 'disabled' : ''} />
                   </div>
                   <div class="dc-slider-scale"><span>-100 dB</span><span>-50 dB</span><span>0 dB</span></div>
                 </div>`
          }
        </div>

        <hr class="dc-settings-divider" />

        <div class="dc-section-heading">Обработка голоса</div>

        <div class="dc-settings-grid-2" style="margin-bottom:14px">
          <div class="dc-field">
            <label class="dc-field-label" for="vs-noise">Шумоподавление</label>
            <div class="dc-select-wrap">
              <select id="vs-noise" class="dc-select">
                <option value="krisp" ${vs.noiseSuppression === 'krisp' ? 'selected' : ''}>Krisp (ИИ-фильтр)</option>
                <option value="standard" ${vs.noiseSuppression === 'standard' ? 'selected' : ''}>Стандартное</option>
                <option value="off" ${vs.noiseSuppression === 'off' ? 'selected' : ''}>Выключено</option>
              </select>
              ${dcChevronSvg}
            </div>
            <div class="dc-field-hint">Подавляет фоновый шум с микрофона при разговоре.</div>
          </div>
          <div class="dc-field">
            <label class="dc-field-label" for="vs-bitrate">Битрейт голоса</label>
            <div class="dc-select-wrap">
              <select id="vs-bitrate" class="dc-select">
                <option value="64" ${Number(vs.bitrateKbps) === 64 ? 'selected' : ''}>64 kbps (Экономный)</option>
                <option value="96" ${Number(vs.bitrateKbps) === 96 ? 'selected' : ''}>96 kbps (Стандарт)</option>
                <option value="128" ${Number(vs.bitrateKbps) === 128 ? 'selected' : ''}>128 kbps (Студийный)</option>
              </select>
              ${dcChevronSvg}
            </div>
            <div class="dc-field-hint">Качество передачи голоса в голосовых каналах.</div>
          </div>
        </div>

        <div class="dc-toggle-list">
          <label class="dc-toggle-row">
            <div class="dc-toggle-info">
              <div class="dc-toggle-title">Эхоподавление</div>
              <div class="dc-toggle-desc">Убирает эхо и обратную связь, когда звук попадает в микрофон из динамиков.</div>
            </div>
            ${dcSwitchHtml('vs-echo', vs.echoCancellation)}
          </label>
          <label class="dc-toggle-row">
            <div class="dc-toggle-info">
              <div class="dc-toggle-title">Автоматическая регулировка усиления</div>
              <div class="dc-toggle-desc">Автоматически выравнивает громкость вашего голоса, чтобы вас было одинаково хорошо слышно.</div>
            </div>
            ${dcSwitchHtml('vs-agc', vs.autoGainControl)}
          </label>
          <label class="dc-toggle-row">
            <div class="dc-toggle-info">
              <div class="dc-toggle-title">Подтверждать выход из голосового канала</div>
              <div class="dc-toggle-desc">Спрашивать подтверждение перед отключением от активного голосового канала.</div>
            </div>
            ${dcSwitchHtml('vs-confirm-dc', vs.confirmDisconnect)}
          </label>
        </div>
      `;
    } else if (activeTab === 'chat') {
      tabBody = `
        <div class="dc-section-heading">Отображение сообщений</div>

        <div class="dc-settings-grid-2">
          <div class="dc-field">
            <label class="dc-field-label" for="cs-density">Плотность сообщений чата</label>
            <div class="dc-select-wrap">
              <select id="cs-density" class="dc-select">
                <option value="cozy" ${cs.displayDensity !== 'compact' ? 'selected' : ''}>${esc(t('settings.scale.densityComfort'))}</option>
                <option value="compact" ${cs.displayDensity === 'compact' ? 'selected' : ''}>${esc(t('settings.scale.densityCompact'))}</option>
              </select>
              ${dcChevronSvg}
            </div>
          </div>
          <div class="dc-field">
            <label class="dc-field-label" for="cs-notify">Уровень уведомлений</label>
            <div class="dc-select-wrap">
              <select id="cs-notify" class="dc-select">
                <option value="all" ${cs.notifyLevel === 'all' ? 'selected' : ''}>Все сообщения</option>
                <option value="mentions" ${cs.notifyLevel === 'mentions' ? 'selected' : ''}>Только @упоминания</option>
                <option value="none" ${cs.notifyLevel === 'none' ? 'selected' : ''}>Тишина (Отключены)</option>
              </select>
              ${dcChevronSvg}
            </div>
          </div>
        </div>

        <hr class="dc-settings-divider" />

        <div class="dc-section-heading" style="margin-bottom:8px">Поведение чата и звуки</div>
        <div class="dc-toggle-list">
          <label class="dc-toggle-row">
            <div class="dc-toggle-info">
              <div class="dc-toggle-title">Показывать превью ссылок, задач и статей БЗ</div>
              <div class="dc-toggle-desc">Автоматически отображать встроенные карточки при вставке ссылок и кодов задач.</div>
            </div>
            ${dcSwitchHtml('cs-embeds', cs.showEmbeds)}
          </label>
          <label class="dc-toggle-row">
            <div class="dc-toggle-info">
              <div class="dc-toggle-title">Отправлять сообщения по клавише Enter</div>
              <div class="dc-toggle-desc">Если выключено, новая строка вставляется по Enter, а отправка — по Ctrl + Enter.</div>
            </div>
            ${dcSwitchHtml('cs-enter', cs.enterToSend)}
          </label>
          <label class="dc-toggle-row">
            <div class="dc-toggle-info">
              <div class="dc-toggle-title">Звуки входа/выхода и мута в голосовых каналах</div>
              <div class="dc-toggle-desc">Проигрывать фирменные сигналы подключения, отключения и переключения микрофона.</div>
            </div>
            ${dcSwitchHtml('cs-voice-sounds', cs.voiceSounds)}
          </label>
        </div>
      `;
    } else if (activeTab === 'appearance') {
      const prefs = getActiveUserPrefs();
      const tzList = LOCALE_API && typeof LOCALE_API.getTimezoneList === 'function'
        ? LOCALE_API.getTimezoneList()
        : [{ id: 'Europe/Kyiv', display: 'Europe/Kyiv (UTC+02:00)' }];
      const tzInfo = LOCALE_API && typeof LOCALE_API.getTimezoneInfo === 'function'
        ? LOCALE_API.getTimezoneInfo(prefs.timezone)
        : { id: prefs.timezone, display: prefs.timezone };
      const langOptions = LOCALE_API && Array.isArray(LOCALE_API.SUPPORTED_LANGUAGES)
        ? LOCALE_API.SUPPORTED_LANGUAGES
        : [
            { id: 'system', labelKey: 'lang.system' },
            { id: 'ru', labelKey: 'lang.ru', nativeLabel: 'Русский' },
            { id: 'uk', labelKey: 'lang.uk', nativeLabel: 'Українська' },
            { id: 'en', labelKey: 'lang.en', nativeLabel: 'English' }
          ];
      const dateFormats = LOCALE_API && Array.isArray(LOCALE_API.DATE_FORMATS)
        ? LOCALE_API.DATE_FORMATS
        : [
            { id: 'dd/mm/yyyy', label: 'dd/mm/yyyy' },
            { id: 'dd.mm.yyyy', label: 'dd.mm.yyyy' },
            { id: 'mm/dd/yyyy', label: 'mm/dd/yyyy' },
            { id: 'yyyy-mm-dd', label: 'yyyy-mm-dd' }
          ];
      const activeDensity = loadDisplayDensityPreference();
      const fontPresets = [
        { val: 12, label: '12px' },
        { val: 13, label: '13px' },
        { val: 14, label: `14px (${t('settings.scale.presetDefault')})` },
        { val: 16, label: '16px' },
        { val: 18, label: '18px' }
      ];
      const scalePresets = [
        { val: 0.85, label: '85%' },
        { val: 0.95, label: '95%' },
        { val: 1.0, label: `100% (${t('settings.scale.presetDefault')})` },
        { val: 1.1, label: '110%' },
        { val: 1.2, label: '120%' }
      ];
      const livePreview = LOCALE_API && typeof LOCALE_API.formatDateTime === 'function'
        ? LOCALE_API.formatDateTime(new Date(), prefs)
        : new Date().toLocaleString();
      const weekStartLabel = prefs.weekStart === 'sunday' ? t('settings.datetime.sunday') : t('settings.datetime.monday');
      const fontPct = sliderPct(prefs.fontSizePx, 12, 18);

      tabBody = `
        <div class="cu-settings-stack">
          <section class="cu-settings-section">
            <div class="cu-settings-section-head">
              <div>
                <h3 class="cu-settings-section-title">${esc(t('settings.scale.title'))}</h3>
                <p class="cu-settings-section-sub">${esc(t('settings.scale.subtitle'))}</p>
              </div>
              <button type="button" class="dc-btn-link" style="font-size:12px" id="pref-reset-scale-btn">${esc(t('settings.scale.reset'))}</button>
            </div>
            <div class="cu-settings-card">
              <div class="cu-settings-row">
                <div class="cu-settings-row-info">
                  <div class="cu-settings-row-title">${esc(t('settings.scale.density'))}</div>
                  <div class="cu-settings-row-desc">${esc(t('settings.scale.densityHint'))}</div>
                </div>
                <div class="cu-density-toggle" role="group" aria-label="${esc(t('settings.scale.density'))}">
                  <button type="button" class="cu-density-btn ${activeDensity === 'comfort' ? 'active' : ''}" data-set-density="comfort" aria-pressed="${activeDensity === 'comfort' ? 'true' : 'false'}">${esc(t('settings.scale.densityComfort'))}</button>
                  <button type="button" class="cu-density-btn ${activeDensity === 'compact' ? 'active' : ''}" data-set-density="compact" aria-pressed="${activeDensity === 'compact' ? 'true' : 'false'}">${esc(t('settings.scale.densityCompact'))}</button>
                </div>
              </div>
              <div class="cu-settings-row align-top">
                <div class="cu-settings-row-info">
                  <div class="cu-settings-row-title">${esc(t('settings.scale.fontSize'))}</div>
                  <div class="cu-settings-row-desc">${esc(t('settings.scale.fontSizeHint'))}</div>
                </div>
                <div class="cu-scale-controls">
                  <div class="cu-scale-range-row" style="gap:12px">
                    <div class="dc-slider-wrap" style="flex:1">
                      <input id="pref-font-size-range" class="dc-slider" type="range" min="12" max="18" step="0.5" value="${prefs.fontSizePx}" style="--slider-pct:${fontPct}" />
                    </div>
                    <span id="pref-font-size-val" class="cu-scale-val-pill">${prefs.fontSizePx}px</span>
                  </div>
                  <div class="cu-scale-chips">
                    ${fontPresets
                      .map((fp) => `<button type="button" class="cu-scale-chip ${Math.abs(prefs.fontSizePx - fp.val) < 0.01 ? 'active' : ''}" data-set-font-size="${fp.val}">${esc(fp.label)}</button>`)
                      .join('')}
                  </div>
                </div>
              </div>
              <div class="cu-settings-row align-top">
                <div class="cu-settings-row-info">
                  <div class="cu-settings-row-title">${esc(t('settings.scale.uiScale'))}</div>
                  <div class="cu-settings-row-desc">${esc(t('settings.scale.uiScaleHint'))}</div>
                </div>
                <div class="cu-scale-controls">
                  <div class="cu-scale-chips">
                    ${scalePresets
                      .map((sp) => `<button type="button" class="cu-scale-chip ${Math.abs(prefs.uiScale - sp.val) < 0.01 ? 'active' : ''}" data-set-ui-scale="${sp.val}">${esc(sp.label)}</button>`)
                      .join('')}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section class="cu-settings-section">
            <div class="cu-settings-section-head">
              <div>
                <h3 class="cu-settings-section-title">${esc(t('settings.region.title'))}</h3>
                <p class="cu-settings-section-sub">${esc(t('settings.region.subtitle'))}</p>
              </div>
              <button type="button" class="dc-btn-link" style="font-size:12px" id="pref-detect-system-btn">${esc(t('settings.region.detectSystem'))}</button>
            </div>
            <div class="cu-settings-card">
              <div class="cu-settings-row">
                <div class="cu-settings-row-info">
                  <div class="cu-settings-row-title">${esc(t('settings.region.language'))}</div>
                  <div class="cu-settings-row-desc">${esc(t('settings.region.languageHint'))}</div>
                </div>
                <div class="cu-settings-row-control">
                  <div class="cu-pill-select">
                    <span class="cu-pill-select-icon" aria-hidden="true">${colorIconSvg('languages', 14, 'indigo')}</span>
                    <select id="pref-lang-select" aria-label="${esc(t('settings.region.language'))}">
                      ${langOptions
                        .map((lo) => `<option value="${esc(lo.id)}" ${prefs.languageChoice === lo.id ? 'selected' : ''}>${esc(lo.nativeLabel || t(lo.labelKey))}</option>`)
                        .join('')}
                    </select>
                  </div>
                </div>
              </div>
              <div class="cu-settings-row">
                <div class="cu-settings-row-info">
                  <div class="cu-settings-row-title">${esc(t('settings.region.timezone'))}</div>
                  <div class="cu-settings-row-desc">${esc(t('settings.region.timezoneHint'))}</div>
                </div>
                <div class="cu-settings-row-control">
                  <div class="cu-pill-select">
                    <span class="cu-pill-select-icon" aria-hidden="true">${colorIconSvg('globe', 14, 'sky')}</span>
                    <select id="pref-tz-select" aria-label="${esc(t('settings.region.timezone'))}">
                      ${tzList
                        .map((tz) => `<option value="${esc(tz.id)}" ${prefs.timezone === tz.id ? 'selected' : ''}>${esc(tz.display)}</option>`)
                        .join('')}
                    </select>
                  </div>
                </div>
              </div>
              <div class="cu-settings-row">
                <div class="cu-settings-row-info">
                  <div class="cu-settings-row-title">${esc(t('settings.region.notifyTz'))}</div>
                  <div class="cu-settings-row-desc">${esc(t('settings.region.notifyTzHint'))}</div>
                </div>
                <div class="cu-settings-row-control">
                  <label for="pref-notify-tz" style="display:inline-flex;align-items:center">
                    ${dcSwitchHtml('pref-notify-tz', prefs.notifyTimezoneChange)}
                  </label>
                </div>
              </div>
            </div>
          </section>

          <section class="cu-settings-section">
            <div class="cu-settings-section-head">
              <div>
                <h3 class="cu-settings-section-title">${esc(t('settings.datetime.title'))}</h3>
                <p class="cu-settings-section-sub">${esc(t('settings.datetime.subtitle'))}</p>
              </div>
            </div>
            <div class="cu-settings-card">
              <div class="cu-settings-row align-top">
                <div class="cu-settings-row-info">
                  <div class="cu-settings-row-title">${esc(t('settings.datetime.weekStart'))}</div>
                  <div class="cu-settings-row-desc">${esc(t('settings.datetime.weekStartHint'))}</div>
                </div>
                <div class="cu-settings-row-control">
                  <div class="cu-radio-stack">
                    <label class="cu-radio-option">
                      <input type="radio" name="pref-week-start" value="sunday" ${prefs.weekStart === 'sunday' ? 'checked' : ''} />
                      <span>${esc(t('settings.datetime.sunday'))}</span>
                    </label>
                    <label class="cu-radio-option">
                      <input type="radio" name="pref-week-start" value="monday" ${prefs.weekStart === 'monday' ? 'checked' : ''} />
                      <span>${esc(t('settings.datetime.monday'))}</span>
                    </label>
                  </div>
                </div>
              </div>
              <div class="cu-settings-row align-top">
                <div class="cu-settings-row-info">
                  <div class="cu-settings-row-title">${esc(t('settings.datetime.timeFormat'))}</div>
                  <div class="cu-settings-row-desc">${esc(t('settings.datetime.timeFormatHint'))}</div>
                </div>
                <div class="cu-settings-row-control">
                  <div class="cu-radio-stack">
                    <label class="cu-radio-option">
                      <input type="radio" name="pref-time-format" value="24h" ${prefs.timeFormat === '24h' ? 'checked' : ''} />
                      <span>${esc(t('settings.datetime.24h'))}</span>
                    </label>
                    <label class="cu-radio-option">
                      <input type="radio" name="pref-time-format" value="12h" ${prefs.timeFormat === '12h' ? 'checked' : ''} />
                      <span>${esc(t('settings.datetime.12h'))}</span>
                    </label>
                  </div>
                </div>
              </div>
              <div class="cu-settings-row">
                <div class="cu-settings-row-info">
                  <div class="cu-settings-row-title">${esc(t('settings.datetime.dateFormat'))}</div>
                  <div class="cu-settings-row-desc">${esc(t('settings.datetime.dateFormatHint'))}</div>
                </div>
                <div class="cu-settings-row-control">
                  <div class="cu-pill-select">
                    <span class="cu-pill-select-icon" aria-hidden="true">${colorIconSvg('calendar', 14, 'amber')}</span>
                    <select id="pref-date-format-select" aria-label="${esc(t('settings.datetime.dateFormat'))}">
                      ${dateFormats
                        .map((df) => `<option value="${esc(df.id)}" ${prefs.dateFormat === df.id ? 'selected' : ''}>${esc(df.label)}</option>`)
                        .join('')}
                    </select>
                  </div>
                </div>
              </div>
            </div>
            <div class="cu-live-preview-banner">
              <span class="cu-live-preview-label">${esc(t('settings.datetime.preview'))}</span>
              <span id="pref-live-datetime-preview" class="cu-live-preview-value">${esc(livePreview)} · ${esc(tzInfo.display)} · ${esc(weekStartLabel)}</span>
            </div>
          </section>
        </div>
      `;
    } else if (activeTab === 'security') {
      tabBody = `<div id="prof-security-vault-pane" class="prof-security-vault-pane"></div>`;
    }

    const isEntering = !m._dcRenderedOnce;
    if (state.modal) state.modal._dcRenderedOnce = true;

    root.innerHTML = `
      <form id="profile-settings-form" class="dc-settings-shell ${isEntering ? 'is-entering' : ''}">
        <aside class="dc-settings-sidebar-region" aria-label="${esc(t('settings.title'))}">
          <div class="dc-settings-mobile-header">
            <span class="dc-settings-mobile-title">${esc(t('settings.title'))}</span>
            <button type="button" class="dc-settings-close-btn" data-close-modal="1" aria-label="${esc(t('common.close'))}" style="width:32px;height:32px">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
          <nav class="dc-settings-sidebar-nav" role="tablist">
            <div class="dc-settings-sidebar-user">
              ${renderAvatarCircleHtml(curUser, { sizePx: 32, fontSizePx: 12 })}
              <div class="dc-settings-sidebar-user-meta">
                <div class="dc-settings-sidebar-user-name">${esc(curUser.name)}</div>
                <div class="dc-settings-sidebar-user-handle">@${esc(curUser.username || 'user')}</div>
              </div>
            </div>

            <div class="dc-settings-cat-label">${esc(t('settings.title'))}</div>
            <button type="button" role="tab" aria-selected="${activeTab === 'profile' ? 'true' : 'false'}" class="dc-settings-nav-item ${activeTab === 'profile' ? 'active' : ''}" data-settings-tab="profile">
              <span>${esc(t('settings.tab.profile'))}</span>
            </button>
            <button type="button" role="tab" aria-selected="${activeTab === 'security' ? 'true' : 'false'}" class="dc-settings-nav-item ${activeTab === 'security' ? 'active' : ''}" data-settings-tab="security" data-prof-tab="security" title="${esc(t('settings.tab.securityTooltip'))}">
              ${colorIconSvg('shield', 14, 'amber')}
              <span>${esc(t('settings.tab.security'))}</span>
            </button>

            <div class="dc-settings-nav-divider"></div>

            <div class="dc-settings-cat-label">Настройки приложения</div>
            <button type="button" role="tab" aria-selected="${activeTab === 'appearance' ? 'true' : 'false'}" class="dc-settings-nav-item ${activeTab === 'appearance' ? 'active' : ''}" data-settings-tab="appearance">
              ${colorIconSvg('globe', 14, 'sky')}
              <span>${esc(t('settings.tab.appearance'))}</span>
            </button>
            <button type="button" role="tab" aria-selected="${activeTab === 'voice' ? 'true' : 'false'}" class="dc-settings-nav-item ${activeTab === 'voice' ? 'active' : ''}" data-settings-tab="voice">
              ${colorIconSvg('mic', 14, 'emerald')}
              <span>${esc(t('settings.tab.voice'))}</span>
            </button>
            <button type="button" role="tab" aria-selected="${activeTab === 'chat' ? 'true' : 'false'}" class="dc-settings-nav-item ${activeTab === 'chat' ? 'active' : ''}" data-settings-tab="chat">
              ${colorIconSvg('message', 14, 'purple')}
              <span>${esc(t('settings.tab.chat'))}</span>
            </button>

            <div class="dc-settings-nav-divider"></div>

            <div class="dc-settings-version">
              Hub Laconio v0.30.0<br />
              Discord Settings UI
            </div>
          </nav>
        </aside>

        <section class="dc-settings-content-region modal-body">
          <div class="dc-settings-content-column">
            <h1 class="dc-settings-page-title">${esc(pageTitle)}</h1>
            ${tabBody}
          </div>
          <div class="dc-settings-close-col">
            <button type="button" class="dc-settings-close-btn" data-close-modal="1" aria-label="${esc(t('common.close'))}" title="${esc(t('common.close'))} (ESC)">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
            <span class="dc-settings-close-keybind" aria-hidden="true">ESC</span>
          </div>
        </section>

        <div class="dc-settings-save-bar ${isDirty ? 'is-dirty' : ''}" role="region" aria-label="Сохранение настроек">
          <span class="dc-settings-save-msg">${isDirty ? 'Аккуратнее — у вас есть несохранённые изменения!' : 'Измените параметры и сохраните'}</span>
          <div class="dc-settings-save-actions">
            <button type="button" class="dc-btn-link" id="dc-settings-reset-btn">Сбросить</button>
            <button type="submit" class="dc-btn-green">${esc(t('common.saveChanges'))}</button>
          </div>
        </div>
      </form>
    `;
    if (activeTab === 'security') {
      const secPane = root.querySelector('#prof-security-vault-pane');
      if (secPane) {
        if (window.LaconioServerVault && typeof window.LaconioServerVault.renderProfileSecurityTabHtml === 'function') {
          const vaultCtx = buildServerVaultContext();
          secPane.innerHTML = window.LaconioServerVault.renderProfileSecurityTabHtml(vaultCtx) || '';
          if (typeof window.LaconioServerVault.bindProfileSecurityTab === 'function') {
            window.LaconioServerVault.bindProfileSecurityTab(secPane, vaultCtx);
          }
        } else {
          secPane.innerHTML = `<div class="cu-rbac-notice">Модуль безопасности серверов и резервного копирования не загружен.</div>`;
        }
      }
    }
    if (window.LaconioAuthUI && typeof window.LaconioAuthUI.bindProfileSectionEvents === 'function') {
      window.LaconioAuthUI.bindProfileSectionEvents(root);
    }
  }

  function refreshProfileAuthSectionInPlace() {
    if (!state.modal || state.modal.type !== 'profile') return;
    if ((state.modal.activeTab || 'profile') !== 'profile') return;
    if (!window.LaconioAuthUI || typeof window.LaconioAuthUI.renderProfileAccountSectionHtml !== 'function') return;
    const modalRoot = document.getElementById('modal-root');
    if (!modalRoot) return;
    const existing = modalRoot.querySelector('#prof-auth-account-section');
    if (existing) {
      const nextHtml = window.LaconioAuthUI.renderProfileAccountSectionHtml();
      if (nextHtml) {
        existing.outerHTML = nextHtml;
        if (typeof window.LaconioAuthUI.bindProfileSectionEvents === 'function') {
          window.LaconioAuthUI.bindProfileSectionEvents(modalRoot);
        }
      }
    }
  }

  function renderNewServerModalHtml(root) {
    const draftColor = state.modal.draftColor || '#3b82f6';
    const draftName = state.modal.draftName !== undefined ? state.modal.draftName : '';
    const draftHost = state.modal.draftHost !== undefined ? state.modal.draftHost : 'localhost:25568';
    const draftRepo = state.modal.draftRepo !== undefined ? state.modal.draftRepo : 'laconio-skyblock (main)';
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header"><div><h2 class="modal-title">${iconSvg('plus', 16)} Подключить новый сервер</h2><p class="modal-subtitle">Создаст полностью изолированное рабочее пространство или восстановит его из резервной копии</p></div><button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button></div>
        <form id="new-server-form">
          <div class="modal-body">
            <div class="form-field"><label for="ns-name">Название сервера</label><input id="ns-name" class="form-input" type="text" value="${esc(draftName)}" placeholder="Например: Laconio SkyBlock (Сервер 4)" /></div>
            <div class="form-grid-2">
              <div class="form-field"><label for="ns-host">Локальный хост</label><input id="ns-host" class="form-input mono" type="text" value="${esc(draftHost)}" /></div>
              <div class="form-field"><label for="ns-repo">Репозиторий</label><input id="ns-repo" class="form-input mono" type="text" value="${esc(draftRepo)}" /></div>
            </div>
            <div id="ns-vault-backup-picker"></div>
            <div class="form-field"><label>Цвет проекта</label><div class="color-swatch-row">${SWATCH_COLORS_6.map((c) => `<button type="button" class="color-swatch-btn ${draftColor === c ? 'active' : ''}" style="background:${c}" data-pick-swatch="${c}"></button>`).join('')}</div></div>
          </div>
          <div class="modal-footer"><button type="button" class="btn btn-ghost" data-close-modal="1">Отмена</button><button type="submit" class="btn btn-primary">Подключить сервер</button></div>
        </form>
      </div>
    `;
    if (window.LaconioServerVault && typeof window.LaconioServerVault.renderNewServerBackupPickerHtml === 'function') {
      const pickerEl = root.querySelector('#ns-vault-backup-picker');
      if (pickerEl) {
        const vaultCtx = buildServerVaultContext();
        pickerEl.innerHTML = window.LaconioServerVault.renderNewServerBackupPickerHtml(vaultCtx) || '';
        if (typeof window.LaconioServerVault.bindNewServerBackupPicker === 'function') {
          window.LaconioServerVault.bindNewServerBackupPicker(pickerEl, vaultCtx);
        }
      }
    }
  }

  function renderNewBranchModalHtml(root) {
    const isDirect = !state.modal.folderId;
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header"><div><h2 class="modal-title">${iconSvg('plus', 16)} ${isDirect ? 'Новый прямой лист в пространстве' : 'Новый лист в папке'}</h2><p class="modal-subtitle">Добавит рабочую доску задач, страницу Базы знаний или канал чата</p></div><button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button></div>
        <form id="new-branch-form">
          <div class="modal-body">
            <div class="form-field"><label for="nb-name">Название листа</label><input id="nb-name" class="form-input" type="text" required placeholder="Например: Баланс боссов" /></div>
            <div class="form-field"><label for="nb-type">Тип листа</label><select id="nb-type" class="form-select"><option value="dev-board">Борда задач (Доска + Список)</option><option value="kb">База знаний</option><option value="chat">Канал чата</option></select></div>
          </div>
          <div class="modal-footer"><button type="button" class="btn btn-ghost" data-close-modal="1">Отмена</button><button type="submit" class="btn btn-primary">Создать лист</button></div>
        </form>
      </div>
    `;
  }

  function renderPermissionsModalHtml(root, target) {
    const resolved = resolvePermissionTarget(target);
    if (!resolved || !resolved.entity) { closeModal(); return; }
    const entity = resolved.entity;
    entity.permissions = entity.permissions || { owner: 'edit', partner: 'view', coder: 'edit', designer: 'view', moderator: 'view' };
    entity.userOverrides = entity.userOverrides || [];
    const humanUsers = state.users.filter((u) => !u.isAI);
    const rbacTab = state.modal.rbacTab || 'roles';

    // Authentic Discord Granular 3-State Matrix for Text & Voice Channels
    if (target.kind === 'channel') {
      entity.discordPerms = entity.discordPerms || {};
      entity.discordUserOverrides = entity.discordUserOverrides || [];
      const defs = state.discordPermissionDefs || [];

      let activeEntityId = state.modal.selectedEntityId;
      if (rbacTab === 'roles') {
        if (!state.roles.some((r) => r.id === activeEntityId)) activeEntityId = 'moderator';
      } else {
        if (!entity.discordUserOverrides.some((o) => o.userId === activeEntityId)) {
          activeEntityId = entity.discordUserOverrides[0] ? entity.discordUserOverrides[0].userId : null;
        }
      }
      state.modal.selectedEntityId = activeEntityId;

      const availableUsers = humanUsers.filter((u) => !entity.discordUserOverrides.some((o) => o.userId === u.id));
      const entitiesSidebarHtml =
        rbacTab === 'roles'
          ? getSortedRoles()
              .map(
                (r) => `
                <button type="button" class="discord-rbac-entity-btn ${activeEntityId === r.id ? 'active' : ''}" data-rbac-pick-entity="${esc(r.id)}">
                  <span class="role-dot" style="background:${esc(r.color)}"></span>
                  <span class="tree-label">${esc(r.name)}</span>
                  <span style="font-size:9.5px;opacity:0.65">${r.rank || 0}</span>
                </button>
              `
              )
              .join('') +
            `<div style="margin-top:6px;border-top:1px solid var(--border-hairline);padding-top:6px"><button type="button" class="btn btn-xs" style="width:100%" id="open-roles-studio-btn">+ Новая роль</button></div>`
          : `
            ${entity.discordUserOverrides
              .map((ov) => {
                const u = getUser(ov.userId);
                return `
                  <div style="display:flex;align-items:center;gap:3px">
                    <button type="button" class="discord-rbac-entity-btn ${activeEntityId === u.id ? 'active' : ''}" data-rbac-pick-entity="${esc(u.id)}" data-user-hover="${esc(u.id)}" style="flex:1">
                      ${renderAvatarCircleHtml(u, { sm: true, sizePx: 18, fontSizePx: 8 })}
                      <span class="tree-label">${esc(u.name.split(' ')[0])}</span>
                    </button>
                    <button type="button" class="cu-icon-btn" style="width:20px;height:20px" data-remove-discord-user-override="${esc(u.id)}" title="Удалить исключение">${iconSvg('close', 11)}</button>
                  </div>
                `;
              })
              .join('')}
            ${
              availableUsers.length
                ? `<div style="margin-top:6px;display:flex;flex-direction:column;gap:5px;border-top:1px solid var(--border-hairline);padding-top:6px">
                     <div style="display:flex;align-items:center;gap:4px">
                       <select id="discord-add-user-select" class="form-select" style="flex:1;min-width:0;padding:4px 6px;font-size:11.5px" data-user-hover-select="discord-add-user-preview-btn">
                         ${availableUsers.map((u) => `<option value="${esc(u.id)}">${esc(formatUserOptionLabel(u))}</option>`).join('')}
                       </select>
                       <button type="button" id="discord-add-user-preview-btn" class="user-select-info-btn sm" data-user-hover="${esc(availableUsers[0].id)}" data-user-card-click="1" title="Карточка и роли">${iconSvg('users', 11)}</button>
                     </div>
                     <button type="button" class="btn btn-xs btn-primary" id="add-discord-user-override-btn">+ Добавить участника</button>
                   </div>`
                : ''
            }
          `;

      let permRowsHtml = '';
      if (!activeEntityId) {
        permRowsHtml = `<div style="padding:28px 14px;text-align:center;font-size:12.5px;color:var(--text-muted)">Добавьте конкретного участника слева, чтобы выдать или забрать индивидуальные права для этого канала.</div>`;
      } else {
        const isOwnerRole = rbacTab === 'roles' && getRole(activeEntityId).isOwner;
        const userOvObj = rbacTab === 'users' ? entity.discordUserOverrides.find((o) => o.userId === activeEntityId) : null;
        const rolePermObj = rbacTab === 'roles' ? entity.discordPerms[activeEntityId] || {} : null;

        permRowsHtml = defs
          .map((d) => {
            let val = null; // null = inherit, true = allow, false = deny
            if (isOwnerRole) val = true;
            else if (rbacTab === 'roles') val = typeof rolePermObj[d.id] === 'boolean' ? rolePermObj[d.id] : false;
            else val = userOvObj && userOvObj.perms && typeof userOvObj.perms[d.id] === 'boolean' ? userOvObj.perms[d.id] : null;

            const catLabel = d.group || (d.category === 'nicknames' ? 'Никнеймы' : d.category === 'voice' ? 'Голос и модерация' : d.category === 'text' ? 'Текстовый чат' : 'Общее');
            return `
              <div class="discord-perm-row">
                <div class="discord-perm-info">
                  <div class="discord-perm-group">${catLabel}</div>
                  <div class="discord-perm-name">${esc(d.label)}</div>
                </div>
                <div class="tri-switch">
                  <button type="button" class="tri-btn ${val === false ? 'is-deny' : ''}" data-set-discord-perm="${esc(d.id)}" data-perm-val="false" title="Запретить" ${isOwnerRole ? 'disabled' : ''}>✕</button>
                  ${rbacTab === 'users' ? `<button type="button" class="tri-btn ${val === null ? 'is-inherit' : ''}" data-set-discord-perm="${esc(d.id)}" data-perm-val="inherit" title="Наследовать от роли">/</button>` : ''}
                  <button type="button" class="tri-btn ${val === true ? 'is-allow' : ''}" data-set-discord-perm="${esc(d.id)}" data-perm-val="true" title="Разрешить" ${isOwnerRole ? 'disabled' : ''}>✓</button>
                </div>
              </div>
            `;
          })
          .join('');
      }

      root.innerHTML = `
        <div class="modal-card wide">
          <div class="modal-header">
            <div>
              <h2 class="modal-title">${iconSvg('shield', 16)} Права канала (RBAC)</h2>
              <p class="modal-subtitle">${esc(resolved.label)}: <strong style="color:var(--text-primary)">${esc(resolved.name)}</strong> · Настройка по ролям и конкретным участникам</p>
            </div>
            <button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button>
          </div>
          <div class="modal-body">
            <div class="rbac-tabs-bar">
              <button type="button" class="rbac-tab-btn ${rbacTab === 'roles' ? 'active' : ''}" data-rbac-tab="roles">Роли (${state.roles.length})</button>
              <button type="button" class="rbac-tab-btn ${rbacTab === 'users' ? 'active' : ''}" data-rbac-tab="users">Участники / Люди (${entity.discordUserOverrides.length})</button>
            </div>
            <div class="discord-rbac-split">
              <div class="discord-rbac-entities">${entitiesSidebarHtml}</div>
              <div class="discord-perm-list">${permRowsHtml}</div>
            </div>
          </div>
          <div class="modal-footer">
            <span style="font-size:11.5px;color:var(--text-muted);margin-right:auto">✕ Запретить · / Наследовать · ✓ Разрешить (применяется сразу)</span>
            <button type="button" class="btn btn-primary" data-close-modal="1">Готово</button>
          </div>
        </div>
      `;
      return;
    }

    // Standard Space / Folder / List / Task RBAC with clear Roles + Specific Users tabs
    const isPrivate = Object.entries(entity.permissions).some(([rId, lvl]) => rId !== 'owner' && lvl === 'none');
    const levels = [{ id: 'none', label: 'Нет' }, { id: 'view', label: 'Просмотр' }, { id: 'comment', label: 'Коммент.' }, { id: 'edit', label: 'Редакт.' }];

    const roleRowsHtml = getSortedRoles().map((role) => {
      const curLvl = role.isOwner ? 'edit' : entity.permissions[role.id] !== undefined ? entity.permissions[role.id] : (isPrivate ? 'none' : role.defaultWorkspaceAccess || 'view');
      return `<div class="rbac-row"><div class="rbac-entity"><span class="role-dot" style="background:${esc(role.color)};width:8px;height:8px"></span><div><div style="font-weight:600;font-size:13px">${esc(role.name)}</div><div style="font-size:10.5px;color:var(--text-muted)">${esc(role.badge)} · Ранг ${role.rank || 0}</div></div></div><div class="rbac-segment">${levels.map((lv) => `<button type="button" class="rbac-seg-btn ${curLvl === lv.id ? `active-${lv.id}` : ''}" data-set-role-perm="${esc(role.id)}" data-perm-level="${lv.id}" ${role.isOwner ? 'disabled' : ''}>${lv.label}</button>`).join('')}</div></div>`;
    }).join('');

    const overridesHtml = entity.userOverrides.length
      ? entity.userOverrides.map((ov) => {
          const u = getUser(ov.userId);
          return `<div class="rbac-row"><div class="rbac-entity" data-user-hover="${esc(u.id)}" style="cursor:pointer">${renderAvatarCircleHtml(u, { sm: true })}<div><div style="font-weight:600;font-size:12.5px">${esc(u.name)}</div><div class="mono" style="font-size:10.5px;color:var(--text-muted)">@${esc(u.username || 'user')}</div></div></div><div style="display:flex;align-items:center;gap:6px"><div class="rbac-segment">${levels.map((lv) => `<button type="button" class="rbac-seg-btn ${ov.access === lv.id ? `active-${lv.id}` : ''}" data-set-user-perm="${esc(ov.userId)}" data-perm-level="${lv.id}">${lv.label}</button>`).join('')}</div><button type="button" class="cu-icon-btn" data-remove-user-perm="${esc(ov.userId)}">${iconSvg('close', 13)}</button></div></div>`;
        }).join('')
      : `<div style="font-size:12px;color:var(--text-muted)">Индивидуальных прав пользователей пока нет — действуют права ролей.</div>`;

    const availableUsers = humanUsers.filter((u) => !entity.userOverrides.some((ov) => ov.userId === u.id));
    root.innerHTML = `
      <div class="modal-card wide">
        <div class="modal-header"><div><h2 class="modal-title">${iconSvg('shield', 16)} Поделиться и права доступа</h2><p class="modal-subtitle">${esc(resolved.label)}: <strong style="color:var(--text-primary)">${esc(resolved.name)}</strong></p></div><button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button></div>
        <div class="modal-body">
          <div class="cu-private-toggle-bar"><div style="display:flex;align-items:center;gap:8px">${iconSvg('lock', 14)}<span><strong>Приватность (RBAC):</strong> ${isPrivate ? 'Ограничено для части ролей' : 'Открыто всем ролям'}</span></div><button type="button" class="btn btn-xs" id="toggle-private-lock-btn">${isPrivate ? 'Открыть всем' : 'Сделать приватным'}</button></div>
          <div class="rbac-tabs-bar">
            <button type="button" class="rbac-tab-btn ${rbacTab === 'roles' ? 'active' : ''}" data-rbac-tab="roles">Роли (${state.roles.length})</button>
            <button type="button" class="rbac-tab-btn ${rbacTab === 'users' ? 'active' : ''}" data-rbac-tab="users">Участники / Люди (${entity.userOverrides.length})</button>
          </div>
          ${
            rbacTab === 'roles'
              ? `<div><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px"><div class="rbac-section-title" style="margin:0">Права по ролям</div><button type="button" class="btn btn-xs" id="open-roles-studio-btn">+ Новая роль</button></div><div class="rbac-rows">${roleRowsHtml}</div></div>`
              : `<div><div class="rbac-section-title">Индивидуальные права конкретных пользователей</div><div class="rbac-rows">${overridesHtml}</div>${availableUsers.length ? `<div class="override-add-row"><select id="override-user-select" class="form-select" style="flex:1" data-user-hover-select="override-user-preview-btn">${availableUsers.map((u) => `<option value="${esc(u.id)}">${esc(formatUserOptionLabel(u))}</option>`).join('')}</select><button type="button" id="override-user-preview-btn" class="user-select-info-btn" data-user-hover="${esc(availableUsers[0].id)}" data-user-card-click="1" title="Карточка и роли участника">${iconSvg('users', 13)}</button><select id="override-level-select" class="form-select"><option value="edit">Редактирование</option><option value="comment" selected>Комментарии</option><option value="view">Только просмотр</option><option value="none">Нет доступа</option></select><button type="button" class="btn btn-primary btn-sm" id="add-override-btn">+ Добавить пользователя</button></div>` : ''}</div>`
          }
        </div>
        <div class="modal-footer"><span style="font-size:11.5px;color:var(--text-muted);margin-right:auto">Права ролей и пользователей применяются в реальном времени.</span><button type="button" class="btn btn-primary" data-close-modal="1">Готово</button></div>
      </div>
    `;
  }

  // =========================================================================
  // Universal Right-Click Context Menu (#context-menu)
  // =========================================================================

  let currentCtxActions = {};

  function closeContextMenu() {
    state.contextMenu = null;
    currentCtxActions = {};
    const menu = document.getElementById('context-menu');
    if (menu) { menu.classList.add('hidden'); menu.innerHTML = ''; }
  }

  function showContextMenu(clientX, clientY, title, entries, opts) {
    const menu = document.getElementById('context-menu');
    if (!menu) return;
    closeUserHoverCard();
    currentCtxActions = {};
    let idx = 0;

    let userCardHeadHtml = '';
    if (opts && opts.userCard && opts.userCard.userId) {
      const srv = getActiveServer();
      const cu = getUser(opts.userCard.userId);
      const foundCh = opts.userCard.channelId ? findAnyChannel(srv, opts.userCard.channelId) : null;
      const chObj = foundCh ? foundCh.channel : null;
      const chNick = chObj && chObj.memberNicknames && chObj.memberNicknames[cu.id] ? chObj.memberNicknames[cu.id] : '';
      const statusMeta = USER_STATUS_META[cu.status] || USER_STATUS_META.online;
      userCardHeadHtml = `
        <div class="ctx-user-card-head">
          <div class="ctx-user-card-top">
            <span class="uhc-avatar-wrap" style="padding:0;background:transparent">
              ${renderAvatarCircleHtml(cu, { sm: true, sizePx: 28, fontSizePx: 11 })}
              <span class="uhc-status-dot ${statusMeta.cls}" style="width:8px;height:8px;right:-1px;bottom:-1px"></span>
            </span>
            <div style="min-width:0;flex:1">
              <div style="font-size:12.5px;font-weight:700;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(cu.name)}</div>
              <div style="font-size:10.5px;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><span class="mono">@${esc(cu.username || 'user')}</span> · ${esc(statusMeta.label)}</div>
            </div>
          </div>
          ${chNick && chNick !== cu.name ? `<div style="font-size:10.5px;color:var(--cu-purple-text)">В канале: ${esc(chNick)}</div>` : ''}
          ${cu.title ? `<div style="font-size:11px;color:var(--text-secondary);line-height:1.3">${esc(cu.title)}</div>` : ''}
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
            ${renderUserRolesDropdownHtml(cu, { isOpen: false })}
          </div>
        </div>
      `;
    }

    const html = [
      userCardHeadHtml || (title ? `<div class="ctx-head">${esc(title)}</div>` : ''),
      ...entries.map((entry) => {
        if (entry.sep) return `<div class="ctx-sep"></div>`;
        if (entry.pills) {
          return `
            <div class="ctx-pills-group">
              <div class="ctx-pills-title">${esc(entry.title)}</div>
              <div class="ctx-pills-row">
                ${entry.pills
                  .map((p) => {
                    const aid = `p-${idx++}`;
                    currentCtxActions[aid] = p.onClick;
                    return `<button type="button" class="ctx-pill ${p.active ? 'active' : ''}" data-ctx-run="${aid}">${esc(p.label)}</button>`;
                  })
                  .join('')}
              </div>
            </div>
          `;
        }
        const aid = `a-${idx++}`;
        if (!entry.disabled && entry.onClick) currentCtxActions[aid] = entry.onClick;
        return `
          <button type="button" class="ctx-item ${entry.danger ? 'is-danger' : ''} ${entry.disabled ? 'is-disabled' : ''}" data-ctx-run="${aid}" ${entry.disabled ? 'disabled' : ''} role="menuitem">
            <span class="ctx-item-icon">${entry.icon ? iconSvg(entry.icon, 13) : ''}</span>
            <span class="ctx-item-label">${esc(entry.label)}</span>
            ${entry.badge ? `<span class="ctx-sub-badge">${esc(entry.badge)}</span>` : ''}
          </button>
        `;
      })
    ].join('');

    menu.innerHTML = html;
    menu.classList.remove('hidden');
    state.contextMenu = true;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = menu.getBoundingClientRect();
    const bottomPad = vw <= 767 ? 68 : 10;
    const left = Math.min(Math.max(8, clientX), Math.max(8, vw - rect.width - 10));
    const top = Math.min(Math.max(8, clientY), Math.max(8, vh - rect.height - bottomPad));
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
  }

  function buildContextMenuForElement(ctxEl, clientX, clientY) {
    const srv = getActiveServer();
    const kind = ctxEl.dataset.ctx;
    const id = ctxEl.dataset.ctxId;

    if (kind === 'logo') {
      showContextMenu(clientX, clientY, 'Логотип сервера Локония', [
        {
          icon: 'palette',
          label: state.customLogoDataUrl ? 'Заменить логотип' : 'Загрузить логотип',
          onClick: () => {
            const fileInp = document.getElementById('laconio-logo-file');
            if (fileInp) fileInp.click();
          }
        },
        {
          icon: 'close',
          label: 'Сбросить по умолчанию',
          danger: true,
          disabled: !state.customLogoDataUrl,
          onClick: async () => {
            const res = await persistCustomLogo(null);
            renderTopbar();
            showToast(res.ok ? 'Логотип сброшен на фирменный Laconio' : 'Логотип сброшен (хранилище браузера недоступно)', res.ok ? 'info' : 'warning');
          }
        }
      ]);
      return;
    }

    if (kind === 'space') {
      const sp = (srv.spaces || []).find((s) => s.id === id);
      if (!sp) return;
      showContextMenu(clientX, clientY, `Пространство · ${sp.name}`, [
        { icon: 'chevron', label: state.expandedSpaceId === sp.id ? 'Свернуть пространство' : 'Развернуть пространство', onClick: () => { state.expandedSpaceId = state.expandedSpaceId === sp.id ? null : sp.id; renderSidebar(); } },
        { icon: 'plus', label: '+ Новый лист', onClick: () => openNewBranchModal(sp.id, null) },
        { icon: 'folder', label: '+ Новая папка', onClick: () => openNewFolderModal(sp.id) },
        { sep: true },
        { icon: 'edit', label: 'Переименовать', onClick: () => { const n = window.prompt('Новое название пространства:', sp.name); if (n && n.trim()) { sp.name = n.trim(); renderAll(); showToast(`Переименовано в «${sp.name}»`, 'success'); } } },
        { icon: 'palette', label: 'Иконка и цвет', onClick: () => openSpaceModal(sp.id) },
        { icon: 'shield', label: 'Права доступа (Роли и люди)', onClick: () => openPermissionsModal({ kind: 'space', spaceId: sp.id }) },
        { sep: true },
        { icon: 'close', label: 'Удалить пространство', danger: true, disabled: (srv.spaces || []).length <= 1, onClick: () => { srv.spaces = srv.spaces.filter((s) => s.id !== sp.id); renderAll(); showToast(`Пространство «${sp.name}» удалено`, 'warning'); } }
      ]);
      return;
    }

    if (kind === 'folder') {
      const sp = (srv.spaces || []).find((s) => s.id === ctxEl.dataset.ctxSpaceId);
      const fl = sp && (sp.folders || []).find((f) => f.id === id);
      if (!sp || !fl) return;
      showContextMenu(clientX, clientY, `Папка · ${fl.name}`, [
        { icon: 'plus', label: '+ Новый лист в папке', onClick: () => openNewBranchModal(sp.id, fl.id) },
        { icon: 'edit', label: 'Переименовать папку', onClick: () => { const n = window.prompt('Новое название папки:', fl.name); if (n && n.trim()) { fl.name = n.trim(); renderAll(); showToast(`Папка переименована: «${fl.name}»`, 'success'); } } },
        { icon: 'shield', label: 'Права доступа папки', onClick: () => openPermissionsModal({ kind: 'folder', spaceId: sp.id, folderId: fl.id }) },
        { sep: true },
        { icon: 'close', label: 'Удалить папку', danger: true, onClick: () => { sp.folders = (sp.folders || []).filter((f) => f.id !== fl.id); renderAll(); showToast(`Папка «${fl.name}» удалена`, 'warning'); } }
      ]);
      return;
    }

    if (kind === 'list') {
      const loc = findBranchLocation(id);
      if (!loc || !loc.branch) return;
      const br = loc.branch;
      showContextMenu(clientX, clientY, `Лист · ${br.name}`, [
        { icon: 'square-check', label: 'Открыть лист', onClick: () => selectBranch(br.id) },
        { icon: 'plus', label: '+ Новый таск в листе', onClick: () => { selectBranch(br.id); openNewTaskModal('backlog'); } },
        { icon: 'edit', label: 'Переименовать лист', onClick: () => { const n = window.prompt('Новое название листа:', br.name); if (n && n.trim()) { br.name = n.trim(); renderAll(); showToast(`Лист переименован: «${br.name}»`, 'success'); } } },
        { icon: 'shield', label: 'Права доступа листа', onClick: () => openPermissionsModal({ kind: 'branch', spaceId: loc.space.id, folderId: loc.folder ? loc.folder.id : null, branchId: br.id }) },
        { icon: 'layers', label: 'Дублировать лист', onClick: () => { const copy = JSON.parse(JSON.stringify(br)); copy.id = `list-${Date.now()}`; copy.name = `${br.name} (копия)`; if (loc.folder) getFolderLists(loc.folder).push(copy); else { loc.space.lists = loc.space.lists || []; loc.space.lists.push(copy); } selectBranch(copy.id); showToast(`Создана копия «${copy.name}»`, 'success'); } },
        { sep: true },
        { icon: 'close', label: 'Удалить лист', danger: true, onClick: () => { if (loc.folder) loc.folder.lists = getFolderLists(loc.folder).filter((x) => x.id !== br.id); else loc.space.lists = (loc.space.lists || []).filter((x) => x.id !== br.id); renderAll(); showToast(`Лист «${br.name}» удалён`, 'warning'); } }
      ]);
      return;
    }

    if (kind === 'task') {
      const task = (srv.devTasks || []).find((t) => t.id === id);
      if (!task) return;
      showContextMenu(clientX, clientY, `Таск · ${task.code}`, [
        { icon: 'square-check', label: 'Открыть таск', onClick: () => openTaskDetailModal(task.id) },
        {
          title: 'Статус',
          pills: STATUS_COLUMNS.map((c) => ({
            label: c.id === 'ai_review' ? 'Проверка' : c.title,
            active: task.status === c.id,
            onClick: () => { task.status = c.id; renderAll(); showToast(`${task.code} → ${c.title}`, 'info'); }
          }))
        },
        {
          title: 'Приоритет',
          pills: ['critical', 'high', 'medium', 'low'].map((p) => ({
            label: PRIORITY_LABELS[p],
            active: task.priority === p,
            onClick: () => { task.priority = p; renderAll(); showToast(`${task.code}: приоритет «${PRIORITY_LABELS[p]}»`, 'info'); }
          }))
        },
        { sep: true },
        { icon: 'plus', label: '+ Добавить подзадачу', onClick: () => { const title = window.prompt(`Новая подзадача для ${task.code}:`); if (title && title.trim()) { task.subtasks = task.subtasks || []; task.subtasks.push({ id: `st-${Date.now()}`, code: `${task.code}.${task.subtasks.length + 1}`, title: title.trim(), done: false }); state.expandedListTaskIds.add(task.id); renderAll(); showToast(`Подзадача добавлена в ${task.code}`, 'success'); } } },
        { icon: 'tag', label: `Скопировать код (${task.code})`, onClick: () => { try { navigator.clipboard.writeText(task.code); } catch (_) {} showToast(`Скопировано: ${task.code}`, 'info'); } },
        { icon: 'shield', label: 'Права доступа таска', onClick: () => openPermissionsModal({ kind: 'task', taskId: task.id }) },
        { sep: true },
        { icon: 'close', label: 'Удалить таск', danger: true, onClick: () => { srv.devTasks = (srv.devTasks || []).filter((t) => t.id !== task.id); renderAll(); showToast(`Таск ${task.code} удалён`, 'warning'); } }
      ]);
      return;
    }

    if (kind === 'subtask') {
      const task = (srv.devTasks || []).find((t) => t.id === ctxEl.dataset.ctxTaskId);
      const st = task && (task.subtasks || []).find((s) => s.id === id);
      if (!task || !st) return;
      showContextMenu(clientX, clientY, `Подзадача · ${st.code}`, [
        { icon: 'check', label: st.done ? 'Вернуть в работу' : 'Отметить выполненной', onClick: () => { st.done = !st.done; renderAll(); showToast(`${st.code}: ${st.done ? 'выполнена' : 'в работе'}`, 'info'); } },
        { icon: 'square-check', label: `Открыть таск ${task.code}`, onClick: () => openTaskDetailModal(task.id) },
        { sep: true },
        { icon: 'close', label: 'Удалить подзадачу', danger: true, onClick: () => { task.subtasks = (task.subtasks || []).filter((s) => s.id !== st.id); renderAll(); showToast(`Подзадача ${st.code} удалена`, 'warning'); } }
      ]);
      return;
    }

    if (kind === 'kb') {
      const art = ((srv.knowledgeBase && srv.knowledgeBase.articles) || []).find((a) => a.id === id);
      if (!art) return;
      showContextMenu(clientX, clientY, `Вики · ${art.title}`, [
        { icon: 'book', label: 'Открыть статью', onClick: () => openKbArticle(art.id) },
        { icon: 'network', label: 'Показать в Карте связей', onClick: () => { state.obsSelectedNodeId = art.id; state.obsInspectorOpen = true; state.specialView = 'obsidian-graph'; renderAll(); } },
        { icon: 'message', label: 'Поделиться в чат канала', onClick: () => { addTeamChatMessage(`Делюсь статьёй БЗ: **${art.title}**`, true); showToast(`Ссылка на «${art.title}» отправлена в чат`, 'success'); } },
        { sep: true },
        { icon: 'close', label: 'Удалить статью', danger: true, onClick: () => { srv.knowledgeBase.articles = srv.knowledgeBase.articles.filter((a) => a.id !== art.id); renderAll(); showToast(`Статья «${art.title}» удалена`, 'warning'); } }
      ]);
      return;
    }

    if (kind === 'chat-category') {
      const chKind = ctxEl.dataset.ctxKind === 'voice' ? 'voice' : 'text';
      showContextMenu(clientX, clientY, chKind === 'voice' ? 'Категория · Голосовые' : 'Категория · Текстовые', [
        { icon: 'plus', label: '+ Новый текстовый канал', onClick: () => openChannelModal(null, 'text') },
        { icon: 'volume', label: '+ Новый голосовой канал', onClick: () => openChannelModal(null, 'voice') }
      ]);
      return;
    }

    if (kind === 'chat-space') {
      const cs = getChatSpaces(srv).find((s) => s.id === id) || getActiveChatSpace(srv);
      if (!cs) return;
      showContextMenu(clientX, clientY, `Сервер · ${cs.name}`, [
        { icon: 'cog', label: 'Настройка сервера', onClick: () => openChatSpaceModal(cs.id, 'overview') },
        { icon: 'edit', label: 'Переименовать сервер', onClick: () => { const n = window.prompt('Новое название сервера:', cs.name); if (n && n.trim()) { const old = cs.name; cs.name = n.trim(); appendChatAuditLog(cs, 'system', cs.name, 'Переименование сервера', `Название изменено с «${old}» на «${cs.name}».`); renderAll(); showToast(`Сервер переименован: «${cs.name}»`, 'success'); } } },
        { icon: 'shield', label: 'Роли и участники сервера', onClick: () => openChatSpaceModal(cs.id, 'roles') },
        { icon: 'book', label: 'Журнал действий', onClick: () => openChatSpaceModal(cs.id, 'audit') },
        { sep: true },
        { icon: 'hash', label: '+ Новый текстовый канал', onClick: () => openChannelModal(null, 'text') },
        { icon: 'volume', label: '+ Новый голосовой канал', onClick: () => openChannelModal(null, 'voice') },
        { icon: 'plus', label: '+ Создать новый сервер', onClick: () => openChatSpaceModal(null, 'overview') },
        { sep: true },
        { icon: 'close', label: 'Удалить сервер', danger: true, disabled: getChatSpaces(srv).length <= 1, onClick: () => { openChatSpaceModal(cs.id, 'overview'); state.modal.confirmDeleteOpen = true; renderModal(); } }
      ]);
      return;
    }

    if (kind === 'channel') {
      const found = findAnyChannel(srv, id);
      const ch = found ? found.channel : null;
      if (!ch) return;
      const isConnected = state.activeVoiceChannelId === ch.id;
      const entries = [];
      if (ch.kind === 'voice') {
        entries.push({ icon: 'volume', label: isConnected ? 'Отключиться от голоса' : 'Подключиться к голосу', onClick: () => (isConnected ? leaveVoiceChannel() : joinVoiceChannel(ch.id)) });
      } else {
        entries.push({ icon: 'hash', label: 'Открыть канал', onClick: () => selectChatChannel(ch.id) });
        entries.push({
          icon: 'check',
          label: ch.hasUnread ? 'Отметить прочитанным' : 'Отметить непрочитанным',
          onClick: () => { ch.hasUnread = !ch.hasUnread; renderAll(); showToast(ch.hasUnread ? `#${ch.name} отмечен непрочитанным` : `#${ch.name} прочитан`, 'info'); }
        });
      }
      entries.push(
        { icon: 'edit', label: 'Редактировать канал', onClick: () => openChannelModal(ch.id) },
        { icon: 'shield', label: 'Права канала (Роли и люди)', onClick: () => openPermissionsModal({ kind: 'channel', channelId: ch.id }) },
        { sep: true },
        {
          icon: 'close',
          label: 'Удалить канал',
          danger: true,
          disabled: (found.chatSpace.channels || []).length <= 1,
          onClick: () => {
            found.chatSpace.channels = (found.chatSpace.channels || []).filter((c) => c.id !== ch.id);
            if (found.chatSpace.settings && found.chatSpace.settings.systemChannelId === ch.id) {
              found.chatSpace.settings.systemChannelId = '';
            }
            if (found.chatSpace.settings && found.chatSpace.settings.afkChannelId === ch.id) {
              found.chatSpace.settings.afkChannelId = '';
            }
            if (state.activeChannelId === ch.id) state.activeChannelId = null;
            if (state.activeVoiceChannelId === ch.id) leaveVoiceChannel();
            appendChatAuditLog(found.chatSpace, 'channels', `#${ch.name}`, 'Удаление канала', `Удалён канал «${ch.name}».`);
            renderAll();
            showToast(`Канал «${ch.name}» удалён`, 'warning');
          }
        }
      );
      showContextMenu(clientX, clientY, `${ch.kind === 'voice' ? '' : '# '}${ch.name}`, entries);
      return;
    }

    if (kind === 'member') {
      const user = getUser(id);
      const foundMCh = ctxEl.dataset.ctxChannelId ? findAnyChannel(srv, ctxEl.dataset.ctxChannelId) : null;
      const ch = (foundMCh && foundMCh.channel) || getActiveChannel(srv);
      const modState = getVoiceModState(srv);
      const sMuted = modState.mutedUserIds.includes(user.id);
      const sDeaf = modState.deafenedUserIds.includes(user.id);
      const canMute = canModerateVoiceTarget(ch, user.id, 'muteMembers');
      const canDeaf = canModerateVoiceTarget(ch, user.id, 'deafenMembers');
      const canKick = canModerateVoiceTarget(ch, user.id, 'kickMembers');
      const canNick = canChangeChannelNickname(ch, user.id);
      const voiceChannels = getServerChannels(srv).filter((c) => c.kind === 'voice');
      const inVoiceCh = voiceChannels.find((vc) => (vc.activeVoiceUserIds || []).includes(user.id));

      const entries = [
        { icon: 'users', label: 'Открыть профиль', onClick: () => openUserProfileCardModal(user.id, ch ? ch.id : null) },
        {
          icon: 'edit',
          label: 'Изменить ник в канале',
          disabled: !canNick || !ch,
          badge: canNick ? '' : 'Нет прав',
          onClick: () => openUserProfileCardModal(user.id, ch ? ch.id : null)
        },
        {
          icon: 'shield',
          label: 'Права этого пользователя',
          disabled: user.isAI,
          onClick: () => {
            if (ch) {
              ch.discordUserOverrides = ch.discordUserOverrides || [];
              if (!ch.discordUserOverrides.some((o) => o.userId === user.id)) {
                ch.discordUserOverrides.push({ userId: user.id, perms: {} });
              }
              openPermissionsModal({ kind: 'channel', channelId: ch.id }, 'users', user.id);
            }
          }
        }
      ];

      if (user.id !== getCurrentSimUser().id) {
        entries.push(
          {
            icon: 'message',
            label: 'Личные сообщения',
            onClick: () => openDirectMessage(user.id, { focusInput: true })
          },
          {
            icon: 'user-plus',
            label: 'Пригласить в канал / пространство',
            onClick: () => openInviteUserModal(user.id)
          },
          {
            icon: 'message',
            label: `Упомянуть @${user.username || 'user'}`,
            onClick: () => {
              const inp = document.getElementById('main-chat-input') || document.getElementById('panel-chat-input');
              if (inp && !inp.disabled) {
                inp.value = `${inp.value ? inp.value + ' ' : ''}@${user.username || 'user'} `;
                inp.focus();
              }
            }
          }
        );
      }

      if (!user.isAI) {
        entries.push(
          { sep: true },
          { icon: 'mic', label: sMuted ? 'Снять Server Mute' : 'Замутить микрофон (Server Mute)', disabled: !canMute, badge: canMute ? '' : 'Нет прав', onClick: () => toggleServerMuteUser(user.id, ch) },
          { icon: 'headphones', label: sDeaf ? 'Снять Server Deafen' : 'Заглушить звук (Server Deafen)', disabled: !canDeaf, badge: canDeaf ? '' : 'Нет прав', onClick: () => toggleServerDeafenUser(user.id, ch) }
        );
        const otherVoice = voiceChannels.filter((vc) => (!inVoiceCh || vc.id !== inVoiceCh.id) && getChannelAccess(vc, state.activeRoleId) !== 'none');
        if (otherVoice.length) {
          entries.push({
            icon: 'volume',
            label: `Переместить в «${otherVoice[0].name}»`,
            disabled: !canKick,
            onClick: () => moveUserToVoiceChannel(user.id, otherVoice[0].id)
          });
        }
        entries.push({
          icon: 'close',
          label: 'Выгнать из голоса (Кик)',
          danger: true,
          disabled: !canKick || !inVoiceCh,
          onClick: () => kickUserFromVoice(user.id, ch)
        });
      }

      showContextMenu(clientX, clientY, user.name, entries, { userCard: { userId: user.id, channelId: ch ? ch.id : null } });
      return;
    }

    if (kind === 'message') {
      const foundMsgCh = ctxEl.dataset.ctxChannelId ? findAnyChannel(srv, ctxEl.dataset.ctxChannelId) : null;
      const ch = (foundMsgCh && foundMsgCh.channel) || getActiveChannel(srv);
      const msg = ch && (ch.messages || []).find((m) => m.id === id);
      const authorId = ctxEl.dataset.ctxAuthorId || (msg && msg.authorId) || 'u-alexey';
      const authorUser = getUser(authorId);
      const authorName = ctxEl.dataset.ctxAuthor || getChannelDisplayName(authorUser, ch);
      const canDel = hasChannelPerm(ch, 'manageMessages') || (msg && msg.authorId === getCurrentSimUser().id);
      const canNick = canChangeChannelNickname(ch, authorUser.id);
      showContextMenu(clientX, clientY, authorName, [
        { icon: 'users', label: `Профиль @${authorUser.username || 'user'}`, onClick: () => openUserProfileCardModal(authorUser.id, ch ? ch.id : null) },
        { icon: 'edit', label: 'Изменить ник в канале', disabled: !canNick || !ch, onClick: () => openUserProfileCardModal(authorUser.id, ch ? ch.id : null) },
        {
          icon: 'message',
          label: `Ответить @${authorUser.username || 'user'}`,
          onClick: () => {
            const inp = document.getElementById('main-chat-input') || document.getElementById('panel-chat-input');
            if (inp && !inp.disabled) {
              inp.value = `@${authorUser.username || 'user'} `;
              inp.focus();
            }
          }
        },
        {
          icon: 'square-check',
          label: 'Создать таск из сообщения',
          onClick: () => {
            const devLoc = findFirstBranchByType('dev-board');
            const nextNum = 110 + (srv.devTasks || []).length;
            const titleText = msg ? msg.text.replace(/\*\*/g, '').slice(0, 68) : 'Задача из чата';
            srv.devTasks.unshift({
              id: `dev-${Date.now()}`,
              code: `DEV-${nextNum}`,
              title: titleText,
              description: `Создано из сообщения ${authorName} в канале #${ch ? ch.name : 'чат'}.`,
              status: 'backlog',
              priority: 'medium',
              branchId: devLoc ? devLoc.branch.id : state.activeBranchId,
              listId: devLoc ? devLoc.branch.id : state.activeBranchId,
              spaceId: devLoc ? devLoc.space.id : srv.spaces[0].id,
              source: 'human',
              assigneeId: getCurrentSimUser().id,
              aiProposal: null,
              permissions: { owner: 'edit', partner: 'comment', coder: 'edit', designer: 'view', moderator: 'none' },
              userOverrides: [],
              tags: ['из-чата'],
              comments: [],
              linkedKbIds: [],
              subtasks: [],
              _fresh: true
            });
            showToast(`Создан таск DEV-${nextNum} из сообщения`, 'success');
            renderAll();
          }
        },
        { sep: true },
        {
          icon: 'close',
          label: 'Удалить сообщение',
          danger: true,
          disabled: !canDel || !msg,
          onClick: () => {
            ch.messages = (ch.messages || []).filter((m) => m.id !== id);
            renderAll();
            showToast('Сообщение удалено', 'info');
          }
        }
      ], { userCard: { userId: authorUser.id, channelId: ch ? ch.id : null } });
    }
  }

  function renderTaskDetailModalHtml(root, taskId) {
    const srv = getActiveServer();
    const task = (srv.devTasks || []).find((t) => t.id === taskId);
    if (!task) { closeModal(); return; }
    const loc = findBranchLocation(state.activeBranchId);
    const branchAccess = getBranchEffectiveAccess(loc, state.activeRoleId);
    const taskAccess = getEffectiveAccess(task, state.activeRoleId);
    const editable = canEdit(branchAccess) && canEdit(taskAccess);
    const commentable = canComment(branchAccess) && canComment(taskAccess);
    const assignee = getUser(task.assigneeId);

    const linkedKbHtml = (task.linkedKbIds || []).map((kbId) => {
      const art = ((srv.knowledgeBase && srv.knowledgeBase.articles) || []).find((a) => a.id === kbId);
      return art ? `<button type="button" class="kb-link-chip" data-open-kb="${esc(kbId)}" data-close-after="1">${iconSvg('book', 11)} ${esc(art.title)}</button>` : '';
    }).join('');

    const subtasksHtml = (task.subtasks || []).length
      ? `<div><div class="rbac-section-title">Подзадачи (${task.subtasks.filter((s) => s.done).length}/${task.subtasks.length})</div><div style="display:flex;flex-direction:column;gap:5px">${task.subtasks.map((st) => `<label class="pref-toggle-row" style="justify-content:flex-start;gap:8px;cursor:pointer"><input type="checkbox" ${st.done ? 'checked' : ''} data-toggle-subtask="${esc(st.id)}" data-parent-task="${esc(task.id)}" style="accent-color:var(--cu-purple)" /><span class="cu-task-code">${esc(st.code)}</span><span style="${st.done ? 'text-decoration:line-through;opacity:0.6' : ''}">${esc(st.title)}</span></label>`).join('')}</div></div>`
      : '';

    const aiBlockHtml = task.aiProposal
      ? `<div class="modal-ai-proposal"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><span class="model-badge ${getModelClass(task.aiProposal.agentModel)}">Предложение от ${esc(task.aiProposal.agentModel)}</span><span style="font-size:11px;font-weight:600;color:var(--cu-amber-text)">${task.status === 'ai_review' ? 'Ожидает одобрения разработчика' : task.aiProposal.approvedBy ? `Одобрено: ${esc(task.aiProposal.approvedBy)}` : 'На доработке'}</span></div><div style="font-size:13px;color:var(--text-primary)">${esc(task.aiProposal.summary)}</div><div class="cu-diff-line" style="white-space:normal">${esc(task.aiProposal.repoDiffSummary)}</div>${task.status === 'ai_review' ? `<div style="display:flex;gap:8px;margin-top:4px"><button type="button" class="btn btn-success" data-approve-task="${esc(task.id)}" ${editable ? '' : 'disabled'}>Одобрить и закрыть</button><button type="button" class="btn" data-reject-task="${esc(task.id)}" ${editable ? '' : 'disabled'}>Вернуть на доработку</button></div>` : ''}</div>`
      : '';

    const commentsHtml = (task.comments || []).length
      ? task.comments.map((c) => {
          const author = getUser(c.authorId);
          return `<div class="comment-item"><div class="chat-msg-meta">${renderAvatarCircleHtml(author, { sm: true, styleExtra: 'cursor:pointer', attrs: `data-open-user-profile="${esc(author.id)}" data-user-hover="${esc(author.id)}"` })}<button type="button" class="chat-author-btn" data-open-user-profile="${esc(author.id)}" data-user-hover="${esc(author.id)}">${esc(author.name)}</button><span class="chat-time">${esc(c.time)}</span></div><div class="chat-text">${esc(c.text)}</div></div>`;
        }).join('')
      : `<div style="font-size:12px;color:var(--text-muted)">Комментариев пока нет.</div>`;

    root.innerHTML = `
      <div class="modal-card wide">
        <div class="modal-header">
          <div>
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:5px;flex-wrap:wrap"><span class="cu-task-code">${esc(task.code)}</span>${task.source === 'mcp' ? `<span class="mcp-chip">Создано через MCP</span>` : `<span style="font-size:11px;color:var(--text-muted)">Создано человеком</span>`}${priorityFlagHtml(task.priority, true)}${formatTaskDueBadgeHtml(task)}</div>
            <h2 class="modal-title">${esc(task.title)}</h2>
            ${renderTaskTagsHtml(task)}
          </div>
          <div style="display:flex;gap:6px"><button type="button" class="btn btn-xs" data-open-perms="task" data-task-id="${esc(task.id)}">${iconSvg('shield', 12)} Права</button><button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button></div>
        </div>
        <div class="modal-body">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;background:var(--bg-subtle);border-radius:8px">
            <div style="display:flex;align-items:center;gap:8px;cursor:pointer" data-open-user-profile="${esc(assignee.id)}" data-user-hover="${esc(assignee.id)}">${renderAvatarCircleHtml(assignee, { sm: true })}<span style="font-size:12.5px;font-weight:600">${esc(assignee.name)}</span></div>
            <div style="display:flex;align-items:center;gap:8px"><label style="font-size:12px;color:var(--text-muted)" for="detail-status-select">Статус:</label><select id="detail-status-select" class="form-select" data-task-status-change="${esc(task.id)}" ${editable ? '' : 'disabled'}>${STATUS_COLUMNS.map((col) => `<option value="${col.id}" ${task.status === col.id ? 'selected' : ''}>${esc(col.title)}</option>`).join('')}</select></div>
          </div>
          <div style="font-size:13.5px;color:var(--text-secondary);line-height:1.6">${esc(task.description)}</div>
          ${subtasksHtml}
          ${linkedKbHtml ? `<div><div class="rbac-section-title">Связанные статьи Базы знаний</div><div style="display:flex;flex-wrap:wrap;gap:6px">${linkedKbHtml}</div></div>` : ''}
          ${aiBlockHtml}
          <div>
            <div class="rbac-section-title">Комментарии (${(task.comments || []).length})</div>
            <div class="comments-list">${commentsHtml}</div>
            <form id="task-comment-form" data-comment-task-id="${esc(task.id)}" style="margin-top:10px;display:flex;gap:8px"><input id="task-comment-input" class="form-input" style="flex:1" type="text" placeholder="${commentable ? 'Добавить комментарий...' : 'Комментирование недоступно'}" ${commentable ? '' : 'disabled'} /><button type="submit" class="btn btn-primary btn-sm" ${commentable ? '' : 'disabled'}>Отправить</button></form>
          </div>
        </div>
      </div>
    `;
  }

  function renderNewTaskModalHtml(root, defaultStatus) {
    const srv = getActiveServer();
    const humanUsers = state.users.filter((u) => !u.isAI);
    const kbOptions = (srv.knowledgeBase && srv.knowledgeBase.articles) || [];
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header"><div><h2 class="modal-title">${iconSvg('plus', 16)} Новая задача · ${esc(srv.shortName)}</h2><p class="modal-subtitle">Создайте вручную или симулируйте входящее событие через MCP</p></div><button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button></div>
        <form id="create-task-form">
          <div class="modal-body">
            <div class="form-field"><label for="nt-source">Источник</label><select id="nt-source" class="form-select"><option value="human">Создано человеком</option><option value="mcp">Симулировать входящую через MCP</option></select></div>
            <div class="form-field"><label for="nt-title">Название задачи</label><input id="nt-title" class="form-input" type="text" required placeholder="Например: Оптимизировать расход пара в Прессе Т2" /></div>
            <div class="form-field"><label for="nt-desc">Описание</label><textarea id="nt-desc" class="form-textarea" rows="3"></textarea></div>
            <div class="form-grid-2">
              <div class="form-field"><label for="nt-priority">Приоритет</label><select id="nt-priority" class="form-select"><option value="critical">Критично</option><option value="high" selected>Высокий</option><option value="medium">Средний</option><option value="low">Низкий</option></select></div>
              <div class="form-field"><label for="nt-assignee">Ответственный</label><select id="nt-assignee" class="form-select">${humanUsers.map((u) => `<option value="${esc(u.id)}">${esc(formatUserOptionLabel(u))}</option>`).join('')}</select></div>
            </div>
            <div class="form-grid-2">
              <div class="form-field"><label for="nt-status">Статус</label><select id="nt-status" class="form-select">${STATUS_COLUMNS.map((c) => `<option value="${c.id}" ${defaultStatus === c.id ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}</select></div>
              <div class="form-field"><label for="nt-kb">Связать с Базой знаний</label><select id="nt-kb" class="form-select"><option value="">Без привязки</option>${kbOptions.map((a) => `<option value="${esc(a.id)}">${esc(a.title)}</option>`).join('')}</select></div>
            </div>
          </div>
          <div class="modal-footer"><button type="button" class="btn btn-ghost" data-close-modal="1">Отмена</button><button type="submit" class="btn btn-primary">Создать задачу</button></div>
        </form>
      </div>
    `;
  }

  // =========================================================================
  // Navigation & Actions
  // =========================================================================

  function switchServer(serverId) {
    const srv = state.servers.find((s) => s.id === serverId);
    if (!srv) return;
    state.activeServerId = srv.id;
    state.openPopover = null;
    state.devFilter = 'all';
    state.aiTopicFilter = 'all';
    state.aiModelFilter = 'all';
    state.kbCategoryFilter = 'all';
    state.obsZoom = 1;
    state.obsPanX = 0;
    state.obsPanY = 0;

    const firstDev = findFirstBranchByType('dev-board');
    if (firstDev) {
      state.activeBranchId = firstDev.branch.id;
      state.expandedSpaceId = firstDev.space.id;
    } else if (srv.spaces[0]) {
      state.expandedSpaceId = srv.spaces[0].id;
      const dl = srv.spaces[0].lists && srv.spaces[0].lists[0];
      const fl = srv.spaces[0].folders && srv.spaces[0].folders[0];
      const flList = getFolderLists(fl)[0];
      if (dl) state.activeBranchId = dl.id;
      else if (flList) state.activeBranchId = flList.id;
    }
    const firstKbArt = srv.knowledgeBase && srv.knowledgeBase.articles && srv.knowledgeBase.articles[0];
    if (firstKbArt) {
      state.activeKbArticleId = firstKbArt.id;
      state.obsSelectedNodeId = firstKbArt.id;
    }
    // Reset active chat space & voice channel to the new server's chatSpaces
    if (voiceTimerHandle) { clearInterval(voiceTimerHandle); voiceTimerHandle = null; }
    state.activeVoiceChannelId = null;
    state.voiceSeconds = 0;
    state.activeChatSpaceId = null;
    const firstCs = getActiveChatSpace(srv);
    const srvChannels = firstCs ? firstCs.channels || [] : [];
    const firstText = srvChannels.find((c) => c.kind === 'text') || srvChannels[0];
    state.activeChannelId = firstText ? firstText.id : null;

    showToast(`Переключён проект: ${srv.name}`, 'info');
    renderAll();
  }

  function selectBranch(branchId) {
    const loc = findBranchLocation(branchId);
    if (loc.branch.type === 'dev-board' && window.LaconioClickUpTasks) {
      state.specialView = 'tasks-hub';
      state.spacesPanelOpen = false;
      state.activeBranchId = loc.branch.id;
      state.expandedSpaceId = loc.space.id;
      state.tasksScope = {
        kind: 'list',
        spaceId: loc.space.id,
        folderId: loc.folder ? loc.folder.id : null,
        listId: loc.branch.id
      };
      state.openPopover = null;
      if (window.innerWidth < 1024) state.mobileNavOpen = false;
      if (loc.folder) state.collapsedFolders.delete(loc.folder.id);
      renderAll();
      return;
    }
    state.specialView = null;
    state.activeBranchId = loc.branch.id;
    state.expandedSpaceId = loc.space.id;
    state.openPopover = null;
    if (window.innerWidth < 1024) state.mobileNavOpen = false;
    if (loc.folder) state.collapsedFolders.delete(loc.folder.id);
    if (loc.branch.type === 'kb') {
      if (loc.branch.articleId) state.activeKbArticleId = loc.branch.articleId;
      state.kbCategoryFilter = 'all';
    }
    if (loc.branch.type === 'dev-board') state.devFilter = 'all';
    if (loc.branch.type === 'chat') {
      const srv = getActiveServer();
      const chs = getServerChannels(srv);
      if (loc.branch.id === 'b-mod-chat') {
        const modCh = chs.find((c) => c.id === 'ch-rpg-mod');
        if (modCh) state.activeChannelId = modCh.id;
      } else {
        const genCh = chs.find((c) => c.kind === 'text');
        if (genCh) state.activeChannelId = genCh.id;
      }
    }
    renderAll();
  }

  function openKbArticle(articleId) {
    const srv = getActiveServer();
    state.specialView = null;
    state.activeKbArticleId = articleId;
    state.kbCategoryFilter = 'all';
    let targetBranchId = null;
    for (const sp of srv.spaces || []) {
      for (const dl of sp.lists || []) {
        if (dl.type === 'kb' && dl.articleId === articleId) targetBranchId = dl.id;
      }
      for (const fl of sp.folders || []) {
        for (const br of getFolderLists(fl)) {
          if (br.type === 'kb' && br.articleId === articleId) targetBranchId = br.id;
        }
      }
    }
    if (!targetBranchId) {
      const anyKb = findFirstBranchByType('kb');
      targetBranchId = anyKb ? anyKb.branch.id : state.activeBranchId;
    }
    selectBranch(targetBranchId);
  }

  function findFirstDevBoardOnServer(srv, preferredSpaceId) {
    if (!srv) return null;
    const spaces = srv.spaces || [];
    const orderedSpaces = preferredSpaceId
      ? [
          ...spaces.filter((s) => s.id === preferredSpaceId),
          ...spaces.filter((s) => s.id !== preferredSpaceId)
        ]
      : spaces;
    for (const space of orderedSpaces) {
      for (const directList of space.lists || []) {
        if (directList.type === 'dev-board' && !directList.filterTag) {
          return { space, folder: null, branch: directList };
        }
      }
      for (const folder of space.folders || []) {
        for (const branch of getFolderLists(folder)) {
          if (branch.type === 'dev-board' && !branch.filterTag) {
            return { space, folder, branch };
          }
        }
      }
    }
    for (const space of orderedSpaces) {
      for (const directList of space.lists || []) {
        if (directList.type === 'dev-board') return { space, folder: null, branch: directList };
      }
      for (const folder of space.folders || []) {
        for (const branch of getFolderLists(folder)) {
          if (branch.type === 'dev-board') return { space, folder, branch };
        }
      }
    }
    return null;
  }

  function createQuickTask(payload) {
    const p = payload || {};
    const title = String(p.title || '').trim();
    if (!title) return { ok: false, error: 'Название задачи обязательно' };

    const targetSrv =
      (p.serverId && state.servers.find((s) => s.id === p.serverId)) ||
      getActiveServer();
    if (!targetSrv) return { ok: false, error: 'Сервер не найден' };

    targetSrv.devTasks = targetSrv.devTasks || [];

    const reqBranchId = p.branchId || p.listId || null;
    let loc = reqBranchId ? findBranchLocationOnServer(targetSrv, reqBranchId) : null;
    if (!loc) {
      loc = findFirstDevBoardOnServer(targetSrv, p.spaceId || null);
    }
    if (!loc && targetSrv.id === state.activeServerId) {
      loc = findBranchLocation(state.activeBranchId);
    }

    const fallbackSpace = (targetSrv.spaces && targetSrv.spaces[0]) || { id: 'dev' };
    const resolvedBranch = loc && loc.branch ? loc.branch : null;
    const resolvedSpace = loc && loc.space ? loc.space : fallbackSpace;
    const resolvedBranchId = (resolvedBranch && resolvedBranch.id) || reqBranchId || 'b-dev-board';
    const resolvedListId = p.listId || resolvedBranchId;
    const resolvedSpaceId =
      (resolvedBranch && resolvedBranch.spaceFilter) ||
      (loc && loc.folder !== null && resolvedSpace && resolvedSpace.id) ||
      p.spaceId ||
      (resolvedSpace && resolvedSpace.id) ||
      'dev';

    const validStatuses = new Set(STATUS_COLUMNS.map((c) => c.id));
    const status = validStatuses.has(p.status) ? p.status : 'backlog';
    const priority = PRIORITY_LABELS[p.priority] ? p.priority : 'medium';
    const source = p.source === 'mcp' ? 'mcp' : 'human';
    const assigneeId = p.assigneeId !== undefined ? String(p.assigneeId || '') : getCurrentSimUser().id;
    const dueDate = String(p.dueDate || '').trim() || null;

    let tags = [];
    if (Array.isArray(p.tags)) {
      tags = p.tags.map((x) => String(x || '').trim()).filter(Boolean);
    } else if (typeof p.tags === 'string' && p.tags.trim()) {
      tags = p.tags.split(',').map((x) => x.trim()).filter(Boolean);
    }
    if (!tags.length) {
      tags = [source === 'mcp' ? 'mcp' : 'ручная'];
    }

    let linkedKbIds = [];
    if (Array.isArray(p.linkedKbIds)) {
      linkedKbIds = p.linkedKbIds.filter(Boolean);
    } else if (p.linkedKbId) {
      linkedKbIds = [String(p.linkedKbId)];
    }

    const existingCodes = new Set(targetSrv.devTasks.map((t) => t.code));
    let nextNum = 110 + targetSrv.devTasks.length;
    while (existingCodes.has(`DEV-${nextNum}`)) nextNum += 1;

    const newTask = {
      id: `dev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: `DEV-${nextNum}`,
      title,
      description: String(p.description || '').trim() || `Создано в Hub Laconio (${targetSrv.shortName}).`,
      status,
      priority,
      branchId: resolvedBranchId,
      listId: resolvedListId,
      spaceId: resolvedSpaceId,
      source,
      assigneeId,
      dueDate,
      aiProposal:
        status === 'ai_review'
          ? {
              agentModel: getActiveModel().name,
              summary: 'Подготовлен патч через Antigravity. Требуется одобрение разработчика.',
              repoDiffSummary: 'plugins/Core/config.yml (+12 / -4)',
              kbArticleId: linkedKbIds[0] || null,
              kbUpdatePreview: 'Обновление Базы знаний готово к публикации.',
              awaitingHumanApproval: true
            }
          : null,
      permissions: Object.assign(
        { owner: 'edit', partner: 'comment', coder: 'edit', designer: 'view', moderator: 'none' },
        (resolvedBranch && resolvedBranch.permissions) || {}
      ),
      userOverrides: [],
      tags,
      comments: [],
      linkedKbIds,
      subtasks: [],
      _fresh: true
    };

    targetSrv.devTasks.unshift(newTask);
    saveAccountWorkspaceSnapshot();
    if (window.LaconioInbox && typeof window.LaconioInbox.recordEvent === 'function') {
      try {
        window.LaconioInbox.recordEvent({
          type: 'task_assigned',
          serverId: targetSrv.id,
          taskId: newTask.id,
          actorId: getCurrentSimUser().id,
          targetUserId: newTask.assigneeId || '',
          text: `Создана задача ${newTask.code}: ${newTask.title}`
        });
      } catch (_) {}
    }
    renderAll();
    return { ok: true, serverId: targetSrv.id, task: newTask };
  }

  function navigateToChannel(serverId, chatSpaceId, channelId) {
    let targetSrv = (serverId && state.servers.find((s) => s.id === serverId)) || getActiveServer();
    if (!targetSrv) return false;
    if (targetSrv.id !== state.activeServerId) {
      switchServer(targetSrv.id);
      targetSrv = getActiveServer();
    }
    if (chatSpaceId) state.activeChatSpaceId = chatSpaceId;
    if (channelId) {
      state.activeChannelId = channelId;
      state.lastActiveServerChannelId = channelId;
    }
    openSpecialView('discord-hub');
    return true;
  }

  function navigateToTask(serverId, taskId) {
    if (!taskId) return false;
    let targetSrv =
      (serverId && state.servers.find((s) => s.id === serverId)) ||
      state.servers.find((s) => (s.devTasks || []).some((t) => t.id === taskId)) ||
      getActiveServer();
    if (!targetSrv) return false;

    if (targetSrv.id !== state.activeServerId) {
      switchServer(targetSrv.id);
      targetSrv = getActiveServer();
    }

    const task = (targetSrv.devTasks || []).find((t) => t.id === taskId);
    if (!task) return false;

    state.activeDmUserId = null;
    state.specialView = null;

    let targetLoc =
      (task.listId && findBranchLocationOnServer(targetSrv, task.listId)) ||
      (task.branchId && findBranchLocationOnServer(targetSrv, task.branchId)) ||
      findFirstDevBoardOnServer(targetSrv, task.spaceId || null);

    if (targetLoc && targetLoc.branch) {
      selectBranch(targetLoc.branch.id);
    } else {
      renderAll();
    }

    openTaskDetailModal(task.id);
    return true;
  }

  function approveTask(taskId) {
    const srv = getActiveServer();
    const task = (srv.devTasks || []).find((t) => t.id === taskId);
    if (!task) return;
    const simUser = getCurrentSimUser();
    task.status = 'done';
    task._fresh = true;
    if (task.aiProposal) { task.aiProposal.awaitingHumanApproval = false; task.aiProposal.approvedBy = simUser.name; }
    task.comments = task.comments || [];
    task.comments.push({ authorId: simUser.id, time: 'Только что', text: `Одобрено и закрыто разработчиком (${simUser.name}).` });
    srv._activityLog.unshift({ id: `act-${Date.now()}`, time: 'Только что', model: task.aiProposal ? task.aiProposal.agentModel : null, text: `${simUser.name} одобрил и закрыл ${task.code}.` });
    if (window.LaconioInbox && typeof window.LaconioInbox.recordEvent === 'function') {
      try {
        window.LaconioInbox.recordEvent({
          type: 'status_change',
          serverId: srv.id,
          taskId: task.id,
          actorId: simUser.id,
          nextStatus: 'done',
          text: `Задача ${task.code} одобрена и переведена в «Готово».`
        });
      } catch (_) {}
    }
    showToast(`Задача ${task.code} одобрена и переведена в «Готово»`, 'success');
    renderAll();
    if (state.modal && state.modal.type === 'task-detail') renderModal();
  }

  function rejectTask(taskId) {
    const srv = getActiveServer();
    const task = (srv.devTasks || []).find((t) => t.id === taskId);
    if (!task) return;
    const simUser = getCurrentSimUser();
    task.status = 'in_progress';
    task._fresh = true;
    task.comments = task.comments || [];
    task.comments.push({ authorId: simUser.id, time: 'Только что', text: `Возвращено на доработку (${simUser.name}).` });
    if (window.LaconioInbox && typeof window.LaconioInbox.recordEvent === 'function') {
      try {
        window.LaconioInbox.recordEvent({
          type: 'status_change',
          serverId: srv.id,
          taskId: task.id,
          actorId: simUser.id,
          nextStatus: 'in_progress',
          text: `Задача ${task.code} возвращена в «В работе».`
        });
      } catch (_) {}
    }
    showToast(`Задача ${task.code} возвращена в «В работе»`, 'warning');
    renderAll();
    if (state.modal && state.modal.type === 'task-detail') renderModal();
  }

  function addTeamChatMessage(text, fromPanel) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const srv = getActiveServer();
    const simUser = getCurrentSimUser();
    const targetCh = fromPanel ? getActiveTextChannel(srv) : getActiveChannel(srv);
    if (!targetCh) return;
    targetCh.messages = targetCh.messages || [];
    const nowIso = new Date().toISOString();
    targetCh.messages.push({
      id: `msg-${Date.now()}`,
      authorId: simUser.id,
      isoTimestamp: nowIso,
      time: formatDisplayTime('', nowIso),
      text: trimmed,
      isAI: false,
      linkedTaskCode: null,
      linkedKbId: null
    });

    // Quick AI reply when mentioning @AI or @Gemini in channel chat
    if (/@(ai|ии|gemini|claude|gpt)/i.test(trimmed)) {
      const m = getActiveModel();
      const aiNowIso = new Date().toISOString();
      targetCh.messages.push({
        id: `msg-ai-${Date.now() + 1}`,
        authorId: 'gemini-agent',
        isoTimestamp: aiNowIso,
        time: formatDisplayTime('', aiNowIso),
        modelTag: m.name,
        isAI: true,
        text: `Принял в канале **#${targetCh.name}** (${srv.shortName})! Модель **${m.name}** сверила контекст Базы знаний — если нужно применить правки на сервере, запустите задачу в правой панели ИИ-Агента.`
      });
    }
    if (window.LaconioInbox && typeof window.LaconioInbox.recordEvent === 'function') {
      try {
        const activeCs = getActiveChatSpace(srv);
        window.LaconioInbox.recordEvent({
          type: 'chat_message',
          serverId: srv.id,
          chatSpaceId: activeCs ? activeCs.id : null,
          channelId: targetCh.id,
          channelName: targetCh.name,
          actorId: simUser.id,
          text: trimmed
        });
      } catch (_) {}
    }
    renderAll();
  }

  function renderAll() {
    applyUserAppearanceAndLocale();
    renderTopbar();
    renderSidebar();
    renderMainCanvas();
    renderRightPanel();
    if (state.moduleWindow && !state.moduleWindow.minimized) {
      renderModuleWindow();
    } else if (state.moduleWindow && state.moduleWindow.minimized) {
      renderModuleWindow();
    }
    if (state.appWindowMode) {
      renderAppWindowState();
    }
  }

  // =========================================================================
  // Obsidian Graph Drag / Pan & Telemetry Hover Listeners
  // =========================================================================

  let dragState = null;
  let holdPinTimer = null;

  function cancelHoldPinTimer() {
    if (holdPinTimer) {
      clearTimeout(holdPinTimer);
      holdPinTimer = null;
    }
  }

  document.addEventListener('pointerdown', (e) => {
    if (isGraphStudioMounted()) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const nodeG = e.target.closest('[data-obs-drag]');
    if (nodeG && state.specialView === 'obsidian-graph' && currentObsGraphCache) {
      const id = nodeG.getAttribute('data-obs-drag');
      const p = currentObsGraphCache.positions[id];
      if (p) {
        if (e.pointerType === 'touch') e.preventDefault();
        dragState = { kind: 'node', id, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, origX: p.x, origY: p.y, moved: false, holdPinned: false };
        cancelHoldPinTimer();
        holdPinTimer = setTimeout(() => {
          if (dragState && dragState.kind === 'node' && dragState.id === id && !dragState.moved) {
            dragState.holdPinned = true;
            pinObsidianNode(id);
          }
        }, 300);
      }
      return;
    }
    if (e.target.id === 'obs-svg' && state.specialView === 'obsidian-graph') {
      if (e.pointerType === 'touch') e.preventDefault();
      dragState = { kind: 'pan', pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, origX: state.obsPanX, origY: state.obsPanY, moved: false };
      e.target.classList.add('is-panning');
    }
  });

  document.addEventListener('pointermove', (e) => {
    // 24h Telemetry Chart Tooltip
    const chartRect = e.target.closest('[data-chart-idx]');
    const tip = document.getElementById('srv-chart-tooltip');
    if (chartRect && tip) {
      const stage = chartRect.closest('.srv-chart-stage');
      if (stage) {
        const box = stage.getBoundingClientRect();
        tip.classList.remove('hidden');
        tip.innerHTML = `<strong>${esc(chartRect.dataset.chartTime)}</strong> · TPS <span style="color:#4ade80">${esc(chartRect.dataset.chartTps)}</span> · MSPT ${esc(chartRect.dataset.chartMspt)}ms · Онлайн <span style="color:#a5b4fc">${esc(chartRect.dataset.chartOnline)}</span>`;
        const lx = Math.min(box.width - 240, Math.max(8, e.clientX - box.left + 10));
        tip.style.left = `${lx}px`;
        tip.style.top = '8px';
      }
    } else if (tip && !tip.classList.contains('hidden')) {
      tip.classList.add('hidden');
    }

    if (isGraphStudioMounted()) return;
    if (!dragState) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragState.moved = true;
      cancelHoldPinTimer();
    }

    if (dragState.kind === 'pan' && dragState.moved) {
      state.obsPanX = dragState.origX + dx;
      state.obsPanY = dragState.origY + dy;
      const vp = document.getElementById('obs-viewport');
      if (vp) vp.setAttribute('transform', `translate(${state.obsPanX}, ${state.obsPanY}) scale(${state.obsZoom})`);
    } else if (dragState.kind === 'node' && dragState.moved) {
      const srv = getActiveServer();
      const nx = dragState.origX + dx / state.obsZoom;
      const ny = dragState.origY + dy / state.obsZoom;
      srv._obsPositions[dragState.id] = { x: nx, y: ny };
      if (currentObsGraphCache) currentObsGraphCache.positions[dragState.id] = { x: nx, y: ny };
      updateObsidianNodeDragDom(dragState.id, nx, ny);
    }
  });

  document.addEventListener('pointerup', () => {
    if (isGraphStudioMounted()) return;
    cancelHoldPinTimer();
    const svg = document.getElementById('obs-svg');
    if (svg) svg.classList.remove('is-panning');
    if (dragState && (dragState.moved || dragState.holdPinned)) {
      setTimeout(() => { dragState = null; }, 30);
    } else {
      dragState = null;
    }
  });

  document.addEventListener('pointercancel', () => {
    if (isGraphStudioMounted()) return;
    cancelHoldPinTimer();
    const svg = document.getElementById('obs-svg');
    if (svg) svg.classList.remove('is-panning');
    dragState = null;
  });

  document.addEventListener('mouseover', (e) => {
    if (isGraphStudioMounted()) return;
    if (state.specialView !== 'obsidian-graph') return;
    const nEl = e.target.closest('[data-obs-node]');
    if (nEl) applyObsidianHoverFocus(nEl.getAttribute('data-obs-node'));
    else if (e.target.id === 'obs-svg' || e.target.closest('.obs-tree-scroll') === null) {
      if (state.obsHoveredNodeId) applyObsidianHoverFocus(null);
    }
  });

  document.addEventListener('dblclick', (e) => {
    if (isGraphStudioMounted()) return;
    if (state.specialView !== 'obsidian-graph') return;
    const nEl = e.target.closest('[data-obs-node]');
    if (nEl && !e.target.closest('[data-toggle-subtask]') && !e.target.closest('[data-obs-toggle-task-subs]')) {
      e.preventDefault();
      pinObsidianNode(nEl.getAttribute('data-obs-node'));
    }
  });

  // =========================================================================
  // Global Click / Change / Input / Submit Delegation
  // =========================================================================

  // Universal Right-Click / Touch Long-Press Context Menu & User Hover Mini-Card Listeners
  let lastTouchInteractionTs = 0;
  let suppressNextTouchClickTs = 0;
  let touchLongPressTimer = null;
  let touchStartInfo = null;

  function cancelTouchLongPress() {
    if (touchLongPressTimer) {
      clearTimeout(touchLongPressTimer);
      touchLongPressTimer = null;
    }
    touchStartInfo = null;
  }

  document.addEventListener(
    'touchstart',
    (e) => {
      lastTouchInteractionTs = Date.now();
      cancelTouchLongPress();
      if (!e.touches || e.touches.length !== 1) return;
      const t = e.touches[0];
      const targetEl = e.target;
      const hoverUserEl = targetEl && targetEl.closest ? targetEl.closest('[data-user-hover], [data-user-hover-select]') : null;
      const ctxEl = targetEl && targetEl.closest ? targetEl.closest('[data-ctx]') : null;
      if (!ctxEl && !hoverUserEl) return;
      touchStartInfo = { x: t.clientX, y: t.clientY, ctxEl, hoverUserEl };
      touchLongPressTimer = setTimeout(() => {
        if (!touchStartInfo) return;
        const { x, y, ctxEl: cEl, hoverUserEl: hEl } = touchStartInfo;
        touchStartInfo = null;
        touchLongPressTimer = null;
        suppressNextTouchClickTs = Date.now() + 450;
        if (hEl && (!cEl || (cEl !== hEl && cEl.contains(hEl) && cEl.dataset.ctx !== 'member'))) {
          const info = resolveHoverUserTarget(hEl);
          if (info && info.userId) {
            closeContextMenu();
            openUserHoverCard(info.userId, info.channelId, { clientX: x, clientY: y }, { pinned: true });
            return;
          }
        }
        if (cEl) buildContextMenuForElement(cEl, x, y);
      }, 480);
    },
    { passive: true }
  );

  document.addEventListener(
    'touchmove',
    (e) => {
      if (!touchStartInfo || !e.touches || !e.touches[0]) return;
      const dx = Math.abs(e.touches[0].clientX - touchStartInfo.x);
      const dy = Math.abs(e.touches[0].clientY - touchStartInfo.y);
      if (dx > 10 || dy > 10) cancelTouchLongPress();
    },
    { passive: true }
  );

  document.addEventListener('touchend', cancelTouchLongPress, { passive: true });
  document.addEventListener('touchcancel', cancelTouchLongPress, { passive: true });

  function resolveHoverUserTarget(el) {
    if (!el) return null;
    if (el.dataset && el.dataset.userHoverSelect !== undefined) {
      return { userId: el.value || '', channelId: el.dataset.hoverChannelId || null, isSelect: true };
    }
    if (el.dataset && el.dataset.userHover) {
      return { userId: el.dataset.userHover, channelId: el.dataset.hoverChannelId || null, isSelect: false };
    }
    return null;
  }

  document.addEventListener('mouseover', (e) => {
    if (Date.now() - lastTouchInteractionTs < 700) return;
    if (state.openMenuBarId) {
      const mTrig = e.target.closest('[data-menubar-trigger]');
      if (mTrig && mTrig.dataset.menubarTrigger !== state.openMenuBarId) {
        state.openMenuBarId = mTrig.dataset.menubarTrigger;
        renderDesktopMenubar();
        return;
      }
    }
    if (e.target.closest('#user-hover-card')) {
      clearUserHoverTimers();
      return;
    }
    const hoverEl = e.target.closest('[data-user-hover], [data-user-hover-select]');
    if (!hoverEl) return;
    if (e.relatedTarget && hoverEl.contains(e.relatedTarget)) return;
    const info = resolveHoverUserTarget(hoverEl);
    if (!info || !info.userId) return;
    scheduleUserHoverOpen(info.userId, info.channelId, hoverEl.getBoundingClientRect());
  });

  document.addEventListener('mouseout', (e) => {
    if (Date.now() - lastTouchInteractionTs < 700) return;
    if (state.openMenuBarId) {
      const mTrig = e.target.closest('[data-menubar-trigger]');
      if (mTrig && mTrig.dataset.menubarTrigger !== state.openMenuBarId) {
        state.openMenuBarId = mTrig.dataset.menubarTrigger;
        renderDesktopMenubar();
        return;
      }
    }
    if (e.target.closest('#user-hover-card')) {
      const next = e.relatedTarget;
      const card = document.getElementById('user-hover-card');
      if (!next || (card && !card.contains(next))) scheduleUserHoverClose();
      return;
    }
    const hoverEl = e.target.closest('[data-user-hover], [data-user-hover-select]');
    if (!hoverEl) return;
    if (e.relatedTarget && (hoverEl.contains(e.relatedTarget) || e.relatedTarget.closest('#user-hover-card'))) return;
    scheduleUserHoverClose();
  });

  let homePeekingCard = null;
  let homePeekingRect = null;
  let homePeekPinned = false;
  let homePeekTriggerBtn = null;

  function ensureHomePeekPopover() {
    let el = document.getElementById('cu-home-peek-popover');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cu-home-peek-popover';
      el.className = 'cu-home-peek-popover hidden';
      el.setAttribute('role', 'tooltip');
      el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
    }
    return el;
  }

  function hideHomeCardPeek() {
    if (homePeekingCard) {
      homePeekingCard.classList.remove('is-peeking');
      homePeekingCard = null;
      homePeekingRect = null;
    }
    if (homePeekTriggerBtn) {
      homePeekTriggerBtn.classList.remove('is-open');
      homePeekTriggerBtn.setAttribute('aria-expanded', 'false');
      homePeekTriggerBtn = null;
    }
    homePeekPinned = false;
    const el = document.getElementById('cu-home-peek-popover');
    if (el) {
      el.classList.add('hidden');
      el.classList.remove('is-pinned', 'is-animating');
      el.setAttribute('aria-hidden', 'true');
    }
  }

  function showHomeCardPeek(card, opts) {
    if (!card) return;
    const options = opts && typeof opts === 'object' ? opts : {};
    const triggerBtn = options.triggerBtn || null;
    const isPinned = !!triggerBtn;
    const isSpace = card.classList.contains('cu-home-space-card');
    const titleEl = card.querySelector(isSpace ? '.cu-home-space-name' : '.cu-home-card-title');
    const descEl = card.querySelector(isSpace ? '.cu-home-space-desc' : '.cu-home-card-desc');
    const iconSrc = card.querySelector(isSpace ? '.cu-space-avatar' : '.cu-home-card-icon-wrap');
    const badgesSrc = card.querySelector(isSpace ? '.cu-home-space-stats' : '.cu-home-card-badges');

    const title = titleEl ? titleEl.textContent.trim() : '';
    const desc = (
      (card.dataset && card.dataset.homeDesc ? card.dataset.homeDesc : '') ||
      (descEl ? descEl.textContent : '')
    ).trim();
    if (!title && !desc) return;

    if (homePeekingCard && homePeekingCard !== card) {
      homePeekingCard.classList.remove('is-peeking');
    }
    if (homePeekTriggerBtn && homePeekTriggerBtn !== triggerBtn) {
      homePeekTriggerBtn.classList.remove('is-open');
      homePeekTriggerBtn.setAttribute('aria-expanded', 'false');
    }

    homePeekingCard = card;
    homePeekingRect = card.getBoundingClientRect();
    homePeekPinned = isPinned;
    homePeekTriggerBtn = triggerBtn;
    card.classList.add('is-peeking');
    if (triggerBtn) {
      triggerBtn.classList.add('is-open');
      triggerBtn.setAttribute('aria-expanded', 'true');
    }

    const pop = ensureHomePeekPopover();
    if (card.dataset && card.dataset.homeAccent) {
      pop.setAttribute('data-home-accent', card.dataset.homeAccent);
    } else {
      pop.removeAttribute('data-home-accent');
    }
    const iconHtml = iconSrc ? iconSrc.outerHTML : '';
    const badgesHtml = badgesSrc ? badgesSrc.innerHTML : '';
    const curLang =
      window.LaconioI18n && typeof window.LaconioI18n.getLang === 'function'
        ? window.LaconioI18n.getLang()
        : 'ru';
    const closeLabel = curLang === 'en' ? 'Close' : curLang === 'uk' ? 'Закрити' : 'Закрыть';
    const hintText = isPinned
      ? curLang === 'en'
        ? 'Click the card to open this section'
        : curLang === 'uk'
          ? 'Натисніть на картку, щоб відкрити розділ'
          : 'Нажмите на карточку, чтобы открыть раздел'
      : curLang === 'en'
        ? 'Release RMB or move away to close · LMB to open'
        : curLang === 'uk'
          ? 'Відпустіть ПКМ або відведіть курсор, щоб сховати · ЛКМ — відкрити'
          : 'Отпустите ПКМ или отведите курсор, чтобы скрыть · ЛКМ — открыть';

    pop.innerHTML = `
      <div class="cu-home-peek-head">
        ${iconHtml ? `<span class="cu-home-peek-icon" aria-hidden="true">${iconHtml}</span>` : ''}
        <div class="cu-home-peek-title-wrap">
          <div class="cu-home-peek-title">${esc(title)}</div>
          ${badgesHtml ? `<div class="cu-home-peek-badges">${badgesHtml}</div>` : ''}
        </div>
        ${isPinned ? `<button type="button" class="cu-home-peek-close" data-close-home-peek="1" aria-label="${esc(closeLabel)}" title="${esc(closeLabel)}">&times;</button>` : ''}
      </div>
      ${desc ? `<p class="cu-home-peek-desc">${esc(desc)}</p>` : ''}
      <div class="cu-home-peek-hint">${esc(hintText)}</div>
    `;

    pop.setAttribute('role', isPinned ? 'dialog' : 'tooltip');
    pop.classList.toggle('is-pinned', isPinned);
    pop.classList.remove('hidden', 'is-animating');
    pop.setAttribute('aria-hidden', 'false');

    // Measure & safely position inside viewport (12px padding)
    const pRect = pop.getBoundingClientRect();
    const pad = 12;
    let left;
    let top;
    let originX = 0;
    let originY = 0;

    if (triggerBtn) {
      const aRect = triggerBtn.getBoundingClientRect();
      const canvasEl = document.getElementById('canvas-content');
      const canvasRect = canvasEl ? canvasEl.getBoundingClientRect() : null;
      const minLeft = canvasRect && window.innerWidth >= 768 ? Math.max(pad, Math.round(canvasRect.left) + pad) : pad;
      const maxRight = canvasRect && window.innerWidth >= 768 ? Math.min(window.innerWidth - pad, Math.round(canvasRect.right) - pad) : window.innerWidth - pad;
      const gap = 8;
      left = aRect.right - pRect.width;
      if (left < minLeft && aRect.left + pRect.width <= maxRight) {
        left = aRect.left;
      }
      top = aRect.top - pRect.height - gap;
      let openedAbove = true;
      if (top < pad) {
        top = aRect.bottom + gap;
        openedAbove = false;
      }
      left = Math.max(minLeft, Math.min(maxRight - pRect.width, left));
      top = Math.max(pad, Math.min(window.innerHeight - pRect.height - pad, top));
      originX = Math.max(14, Math.min(pRect.width - 14, aRect.left + aRect.width / 2 - left));
      originY = openedAbove ? pRect.height : 0;
      pop.style.transformOrigin = `${Math.round(originX)}px ${Math.round(originY)}px`;
    } else {
      const clientX = typeof options.clientX === 'number' ? options.clientX : 0;
      const clientY = typeof options.clientY === 'number' ? options.clientY : 0;
      left = clientX + 16;
      if (left + pRect.width > window.innerWidth - pad) {
        left = Math.max(pad, clientX - pRect.width - 16);
      }
      top = clientY + 14;
      if (top + pRect.height > window.innerHeight - pad) {
        top = Math.max(pad, window.innerHeight - pRect.height - pad);
      }
      pop.style.transformOrigin = 'top left';
    }

    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
    void pop.offsetWidth;
    pop.classList.add('is-animating');
  }

  // Capture-phase interception so clicking/activating "?" never triggers card navigation or guide actions
  document.addEventListener(
    'mousedown',
    (e) => {
      if (e.button === 0 && e.target && e.target.closest && e.target.closest('[data-home-card-info]')) {
        e.stopPropagation();
      }
    },
    true
  );

  document.addEventListener(
    'click',
    (e) => {
      const t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-close-home-peek]')) {
        e.preventDefault();
        e.stopPropagation();
        hideHomeCardPeek();
        return;
      }
      const infoBtn = t.closest('[data-home-card-info]');
      if (infoBtn) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        const card = infoBtn.closest('.cu-home-card, .cu-home-space-card');
        if (homePeekPinned && homePeekTriggerBtn === infoBtn) {
          hideHomeCardPeek();
        } else if (card) {
          showHomeCardPeek(card, { triggerBtn: infoBtn });
        }
        return;
      }
      if (homePeekPinned && !t.closest('#cu-home-peek-popover')) {
        hideHomeCardPeek();
      }
    },
    true
  );

  document.addEventListener(
    'keydown',
    (e) => {
      const active = document.activeElement;
      if (
        (e.key === 'Enter' || e.key === ' ') &&
        active &&
        active.matches &&
        active.matches('[data-home-card-info]')
      ) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        const card = active.closest('.cu-home-card, .cu-home-space-card');
        if (homePeekPinned && homePeekTriggerBtn === active) {
          hideHomeCardPeek();
        } else if (card) {
          showHomeCardPeek(card, { triggerBtn: active });
        }
        return;
      }
      if (e.key === 'Escape' && homePeekingCard) {
        hideHomeCardPeek();
      }
    },
    true
  );

  document.addEventListener(
    'scroll',
    () => {
      if (homePeekPinned) hideHomeCardPeek();
    },
    { passive: true, capture: true }
  );

  window.addEventListener('resize', () => {
    if (homePeekPinned) hideHomeCardPeek();
  });

  document.addEventListener('mousedown', (e) => {
    if (e.button !== 2) return;
    const card = e.target && e.target.closest ? e.target.closest('.cu-home-card, .cu-home-space-card') : null;
    if (!card) return;
    closeContextMenu();
    showHomeCardPeek(card, { clientX: e.clientX, clientY: e.clientY });
  });

  document.addEventListener('mouseup', (e) => {
    if (!homePeekingCard || homePeekPinned) return;
    if (e.button === 2 || (e.buttons & 2) === 0) {
      hideHomeCardPeek();
    }
  });

  document.addEventListener('mousemove', (e) => {
    if (!homePeekingCard || homePeekPinned) return;
    if ((e.buttons & 2) === 0) {
      hideHomeCardPeek();
      return;
    }
    const r = homePeekingRect || homePeekingCard.getBoundingClientRect();
    const margin = 28;
    const outside =
      e.clientX < r.left - margin ||
      e.clientX > r.right + margin ||
      e.clientY < r.top - margin ||
      e.clientY > r.bottom + margin;
    if (outside) {
      hideHomeCardPeek();
    }
  });

  window.addEventListener('blur', () => {
    if (homePeekingCard && !homePeekPinned) hideHomeCardPeek();
  });

  document.addEventListener('contextmenu', (e) => {
    if (e.target && e.target.closest && e.target.closest('.cu-home-card, .cu-home-space-card')) {
      e.preventDefault();
      e.stopPropagation();
      closeContextMenu();
      return;
    }
    if (e.target && e.target.closest && e.target.closest('#laconio-server-vault-modal')) return;
    if (e.target && e.target.closest && e.target.closest('.tgm-shell')) {
      closeContextMenu();
      return;
    }
    const hoverUserEl = e.target.closest('[data-user-hover], [data-user-hover-select]');
    const ctxEl = e.target.closest('[data-ctx]');
    if (hoverUserEl && (!ctxEl || (ctxEl !== hoverUserEl && ctxEl.contains(hoverUserEl) && ctxEl.dataset.ctx !== 'member'))) {
      const info = resolveHoverUserTarget(hoverUserEl);
      if (info && info.userId) {
        e.preventDefault();
        e.stopPropagation();
        closeContextMenu();
        openUserHoverCard(info.userId, info.channelId, { clientX: e.clientX, clientY: e.clientY }, { pinned: true });
        return;
      }
    }
    if (!ctxEl) {
      closeContextMenu();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    buildContextMenuForElement(ctxEl, e.clientX, e.clientY);
  });

  window.addEventListener('scroll', (e) => {
    if (state.contextMenu) closeContextMenu();
    if (userHoverState.open && !userHoverState.pinned && (!e.target || !e.target.closest || !e.target.closest('#user-hover-card'))) {
      closeUserHoverCard();
    }
  }, true);

  document.addEventListener('click', (e) => {
    if (Date.now() < suppressNextTouchClickTs) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const target = e.target;
    if (
      target &&
      target.closest &&
      (target.closest('#laconio-auth-gate') ||
        target.closest('#laconio-footer-popout') ||
        target.closest('#laconio-quick-task-root') ||
        target.closest('#laconio-server-vault-modal') ||
        target.closest('#laconio-inbox-popover') ||
        target.closest('#laconio-inbox-full') ||
        target.closest('#laconio-ai-settings-root') ||
        target.closest('#laconio-ai-lightbox-root'))
    ) {
      return;
    }
    if (target && target.closest && target.closest('.tgm-shell')) {
      if (state.contextMenu) closeContextMenu();
      if (state.openMenuBarId || state.openPopover) {
        state.openMenuBarId = null;
        state.openPopover = null;
        renderTopbar();
      }
      return;
    }

    // Topbar Compact App Menu Dropdown (File | Edit | View | History | Window)
    const appMenuToggle = target.closest('[data-app-menu-toggle]');
    if (appMenuToggle) {
      e.preventDefault();
      e.stopPropagation();
      state.openPopover = null;
      state.openMenuBarId = state.openMenuBarId ? null : 'file';
      renderTopbar();
      return;
    }
    const menubarTrigger = target.closest('[data-menubar-trigger]');
    if (menubarTrigger) {
      e.preventDefault();
      e.stopPropagation();
      const mid = menubarTrigger.dataset.menubarTrigger;
      state.openPopover = null;
      state.openMenuBarId = mid;
      renderDesktopMenubar();
      return;
    }
    const menubarAction = target.closest('[data-menubar-action]');
    if (menubarAction) {
      e.preventDefault();
      e.stopPropagation();
      executeMenubarAction(menubarAction.dataset.menubarAction, menubarAction.dataset.menubarVal);
      return;
    }
    if (state.openMenuBarId && !target.closest('#desktop-menubar')) {
      state.openMenuBarId = null;
      renderDesktopMenubar();
    }

    // Top Roles Dropdown toggle inside Mini-Card, Context Menu, or Full Profile Modal
    const rolesToggleBtn = target.closest('[data-uhc-roles-toggle]');
    if (rolesToggleBtn) {
      e.preventDefault();
      e.stopPropagation();
      const dd = rolesToggleBtn.closest('.uhc-roles-dropdown');
      if (dd) {
        const nextOpen = !dd.classList.contains('open');
        dd.classList.toggle('open', nextOpen);
        rolesToggleBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
        if (rolesToggleBtn.closest('#user-hover-card')) userHoverState.rolesOpen = nextOpen;
        if (rolesToggleBtn.closest('#modal-root') && state.modal && state.modal.type === 'user-profile') {
          state.modal.rolesDropdownOpen = nextOpen;
        }
      }
      return;
    }

    if (target.closest('[data-uhc-close]')) {
      e.preventDefault();
      closeUserHoverCard();
      return;
    }

    const cardClickTrigger = target.closest('[data-user-card-click]');
    if (cardClickTrigger) {
      e.preventDefault();
      e.stopPropagation();
      const info = resolveHoverUserTarget(cardClickTrigger);
      if (info && info.userId) {
        openUserHoverCard(info.userId, info.channelId, cardClickTrigger.getBoundingClientRect(), { pinned: true });
      }
      return;
    }

    if (userHoverState.open && !target.closest('#user-hover-card') && !target.closest('[data-user-card-click]')) {
      closeUserHoverCard();
    }

    // Context Menu Execution / Dismiss
    const ctxRunBtn = target.closest('[data-ctx-run]');
    if (ctxRunBtn) {
      const fn = currentCtxActions[ctxRunBtn.dataset.ctxRun];
      closeContextMenu();
      if (typeof fn === 'function') fn();
      return;
    }
    if (state.contextMenu && !target.closest('#context-menu')) {
      closeContextMenu();
    }

    const hoverTapOnlyEl = target.closest('[data-user-hover]');
    if (hoverTapOnlyEl && !hoverTapOnlyEl.closest('[data-open-user-profile]') && !hoverTapOnlyEl.closest('[data-ctx="member"]') && ((window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches) || Date.now() - lastTouchInteractionTs < 900)) {
      const info = resolveHoverUserTarget(hoverTapOnlyEl);
      if (info && info.userId) {
        e.preventDefault();
        e.stopPropagation();
        openUserHoverCard(info.userId, info.channelId, hoverTapOnlyEl.getBoundingClientRect(), { pinned: true });
        return;
      }
    }

    // Laconio Logo Placeholder Upload
    if (target.closest('#laconio-logo-btn')) {
      const fileInp = document.getElementById('laconio-logo-file');
      if (fileInp) fileInp.click();
      return;
    }

    // Mobile Responsive Shell Controls (Nav Drawer, Backdrop, Mobile Search, Bottom Nav)
    if (target.closest('#mobile-nav-toggle-btn')) {
      state.mobileNavOpen = !state.mobileNavOpen;
      if (state.mobileNavOpen) {
        state.mobileSearchOpen = false;
        if (window.innerWidth < 1120) state.rightPanelOpen = false;
        state.openPopover = null;
      }
      renderTopbar();
      return;
    }
    if (target.closest('#mobile-sidebar-close-btn')) {
      state.mobileNavOpen = false;
      renderTopbar();
      return;
    }
    if (target.closest('#mobile-drawer-backdrop')) {
      state.mobileNavOpen = false;
      if (window.innerWidth < 1120) state.rightPanelOpen = false;
      renderTopbar();
      return;
    }
    if (target.closest('#mobile-search-toggle-btn')) {
      if (state.searchOpen) {
        closeQuickSearch(true);
      } else {
        state.mobileNavOpen = false;
        if (window.innerWidth < 1120) state.rightPanelOpen = false;
        openQuickSearch(true);
      }
      renderTopbar();
      return;
    }
    const mobileNavBtn = target.closest('[data-mobile-nav]');
    if (mobileNavBtn) {
      const dest = mobileNavBtn.dataset.mobileNav;
      state.openPopover = null;
      state.mobileSearchOpen = false;
      if (dest === 'ai') {
        state.rightPanelOpen = !state.rightPanelOpen;
        if (state.rightPanelOpen) {
          state.rightTab = 'agent';
          state.mobileNavOpen = false;
        }
        renderAll();
        return;
      }
      state.mobileNavOpen = false;
      if (window.innerWidth < 1120) state.rightPanelOpen = false;
      if (dest === 'boards') {
        state.specialView = null;
        if (findBranchLocation(state.activeBranchId).branch.type === 'chat') {
          const devLoc = findFirstBranchByType('dev-board');
          if (devLoc) state.activeBranchId = devLoc.branch.id;
        }
      } else if (dest === 'boards-hub') {
        state.specialView = 'boards-hub';
      } else if (dest === 'chat') {
        openSpecialView(state.chatHubMode === 'dms' ? 'dms-hub' : 'discord-hub');
        return;
      } else if (dest === 'obsidian') {
        state.specialView = 'obsidian-graph';
      } else if (dest === 'analytics') {
        state.specialView = 'server-analytics';
      }
      renderAll();
      return;
    }

    const homeSpaceBtn = target.closest('[data-open-home-space]');
    if (homeSpaceBtn) {
      const spId = homeSpaceBtn.dataset.openHomeSpace;
      const srv = getActiveServer();
      const sp = (srv.spaces || []).find((s) => s.id === spId);
      if (sp) {
        state.expandedSpaceId = sp.id;
        let firstBr = (sp.lists || []).find((dl) => getBranchEffectiveAccess({ space: sp, folder: null, branch: dl }, state.activeRoleId) !== 'none') || null;
        if (!firstBr) {
          for (const fl of sp.folders || []) {
            const match = getFolderLists(fl).find((br) => getBranchEffectiveAccess({ space: sp, folder: fl, branch: br }, state.activeRoleId) !== 'none');
            if (match) { firstBr = match; break; }
          }
        }
        if (firstBr) selectBranch(firstBr.id);
        else renderAll();
      }
      return;
    }

    // App Window State Overlay (Restore from Minimized / Closed / Exited)
    if (target.closest('[data-app-win-restore]')) {
      setAppWindowMode(null);
      return;
    }

    // Floating Test Module Window Controls & Popout Triggers
    const popoutModBtn = target.closest('[data-open-module-window]');
    if (popoutModBtn) {
      e.stopPropagation();
      openModuleWindow(popoutModBtn.dataset.openModuleWindow);
      return;
    }
    const mwActionBtn = target.closest('[data-mw-action]');
    if (mwActionBtn) {
      e.stopPropagation();
      const act = mwActionBtn.dataset.mwAction;
      if (act === 'minimize') minimizeModuleWindow();
      else if (act === 'restore') restoreModuleWindow();
      else if (act === 'expand') expandModuleWindowToCanvas();
      else if (act === 'close') closeModuleWindow();
      return;
    }
    if (target.id === 'module-window-root' && state.moduleWindow && !state.moduleWindow.minimized) {
      closeModuleWindow();
      return;
    }
    const retryModBtn = target.closest('[data-retry-module]');
    if (retryModBtn) {
      const modId = retryModBtn.dataset.retryModule;
      if (state.moduleWindow && !state.moduleWindow.minimized && state.moduleWindow.id === modId) {
        renderModuleWindow();
      } else if (state.specialView === modId) {
        renderMainCanvas();
      }
      return;
    }

    // Onboarding Guide & Tips Center Actions (Home cards, banner & top button)
    const guideActionBtn = target.closest('[data-guide-action]');
    if (guideActionBtn) {
      e.preventDefault();
      e.stopPropagation();
      state.openPopover = null;
      state.openMenuBarId = null;
      if (window.innerWidth < 1024) state.mobileNavOpen = false;
      if (window.LaconioInbox && typeof window.LaconioInbox.closePopover === 'function') {
        try { window.LaconioInbox.closePopover(); } catch (_) {}
      }
      if (window.LaconioGuide && typeof window.LaconioGuide.handleAction === 'function') {
        window.LaconioGuide.handleAction(guideActionBtn.dataset.guideAction);
      }
      return;
    }

    // ClickUp 4.0 Expandable Global Navigation Rail & Spaces Panel Hooks
    const railActBtn = target.closest('[data-rail-action]');
    if (railActBtn) {
      const act = railActBtn.dataset.railAction;
      if (act === 'toggle-guide') {
        e.preventDefault();
        e.stopPropagation();
        state.openPopover = null;
        state.openMenuBarId = null;
        if (window.innerWidth < 1024) state.mobileNavOpen = false;
        if (window.LaconioInbox && typeof window.LaconioInbox.closePopover === 'function') {
          try { window.LaconioInbox.closePopover(); } catch (_) {}
        }
        renderTopbar();
        if (window.LaconioGuide && typeof window.LaconioGuide.togglePanel === 'function') {
          window.LaconioGuide.togglePanel();
        }
        return;
      }
      if (act === 'quick-create') {
        openNewTaskModal('backlog');
        return;
      }
      if (act === 'toggle-sidebar') {
        toggleDesktopSidebar();
        return;
      }
      if (act === 'close-spaces') {
        state.spacesPanelOpen = false;
        saveSpacesPanelPreference(false);
        syncResponsiveShell();
        renderGlobalNavRail();
        return;
      }
      if (act === 'toggle-ai-split') {
        if (window.LaconioAISplit && typeof window.LaconioAISplit.toggle === 'function') {
          window.LaconioAISplit.toggle();
          syncRailAiSplitBtn();
          syncRightPanelEdgeTab();
        } else {
          state.rightPanelOpen = !state.rightPanelOpen;
          if (state.rightPanelOpen && window.innerWidth < 1120) {
            state.mobileNavOpen = false;
            state.mobileSearchOpen = false;
          }
          renderTopbar();
          renderGlobalNavRail();
          renderRightPanel();
        }
        return;
      }
      if (act === 'toggle-brain') {
        state.rightPanelOpen = !state.rightPanelOpen;
        if (state.rightPanelOpen && window.innerWidth < 1120) {
          state.mobileNavOpen = false;
          state.mobileSearchOpen = false;
        }
        renderTopbar();
        renderGlobalNavRail();
        renderRightPanel();
        return;
      }
      if (act === 'spaces') {
        if (window.LaconioClickUpTasks && typeof window.LaconioClickUpTasks.render === 'function') {
          if (state.specialView === 'tasks-hub') {
            if (typeof window.LaconioClickUpTasks.toggleSidebar === 'function') {
              window.LaconioClickUpTasks.toggleSidebar();
            }
            return;
          }
          state.spacesPanelOpen = false;
          saveSpacesPanelPreference(false);
          state.specialView = 'tasks-hub';
          state.openPopover = null;
          state.openMenuBarId = null;
          if (!state.tasksScope) {
            const boardLoc = findFirstBranchByType('dev-board');
            if (boardLoc && boardLoc.branch) {
              state.tasksScope = {
                kind: 'list',
                spaceId: boardLoc.space.id,
                folderId: boardLoc.folder ? boardLoc.folder.id : null,
                listId: boardLoc.branch.id
              };
            } else {
              state.tasksScope = { kind: 'all', spaceId: null, folderId: null, listId: null };
            }
          }
          renderAll();
          return;
        }
        const curLoc = findBranchLocation(state.activeBranchId);
        const onSpaceView =
          !state.specialView &&
          curLoc &&
          curLoc.branch &&
          curLoc.branch.type !== 'chat' &&
          curLoc.branch.type !== 'ai-board' &&
          curLoc.branch.type !== 'kb';
        if (onSpaceView) {
          state.spacesPanelOpen = !state.spacesPanelOpen;
          saveSpacesPanelPreference(state.spacesPanelOpen);
          syncResponsiveShell();
          renderGlobalNavRail();
          return;
        }
        state.spacesPanelOpen = true;
        saveSpacesPanelPreference(true);
        state.specialView = null;
        state.openPopover = null;
        state.openMenuBarId = null;
        if (curLoc && curLoc.branch && (curLoc.branch.type === 'chat' || curLoc.branch.type === 'ai-board' || curLoc.branch.type === 'kb')) {
          const boardLoc = findFirstBranchByType('dev-board') || findFirstBranchByType('kb') || findFirstBranchByType('ai-board');
          if (boardLoc && boardLoc.branch) {
            state.activeBranchId = boardLoc.branch.id;
            if (boardLoc.space) state.expandedSpaceId = boardLoc.space.id;
          }
        }
        renderAll();
        return;
      }
    }

    // Special Views (Home / Server Analytics / Obsidian Graph / Chat Hub / Tickets / Finance)
    const homeColsBtn = target.closest('[data-home-grid-cols]');
    if (homeColsBtn) {
      applyHomeGridCols(homeColsBtn.dataset.homeGridCols);
      return;
    }
    const specBtn = target.closest('[data-open-special]');
    if (specBtn) {
      if (specBtn.closest('#ai-split-workspace')) exitFullscreenAiForCanvasNav();
      openSpecialView(specBtn.dataset.openSpecial);
      return;
    }
    if (target.closest('#exit-obsidian-btn')) {
      state.specialView = null;
      renderAll();
      return;
    }

    // Server Analytics: Sub-view switch, Console Filter & Optimize with AI
    const srvSubBtn = target.closest('[data-srv-subview]');
    if (srvSubBtn) {
      openServerAnalyticsSubView(srvSubBtn.dataset.srvSubview || srvSubBtn.getAttribute('data-srv-subview'));
      return;
    }
    const conFilterBtn = target.closest('[data-console-filter]');
    if (conFilterBtn) {
      state.consoleFilter = conFilterBtn.dataset.consoleFilter;
      renderMainCanvas();
      return;
    }
    const optBtn = target.closest('[data-optimize-consumer]');
    if (optBtn) {
      const targetName = optBtn.dataset.optimizeConsumer;
      runCustomAgentPrompt(`Проведи профилирование и оптимизируй нагрузку «${targetName}» на сервере ${getActiveServer().shortName}, затем предложи патч на ревью.`);
      return;
    }

    // Obsidian Controls (Legacy fallback — bypassed completely when Graph Studio is mounted)
    if (!isGraphStudioMounted()) {
      const obsPinToggle = target.closest('[data-obs-pin-toggle]');
      if (obsPinToggle) {
        e.stopPropagation();
        togglePinObsidianNode(obsPinToggle.dataset.obsPinToggle);
        return;
      }
      if (target.closest('#obs-unpin-btn')) {
        unpinObsidianNode();
        return;
      }
      if (target.closest('#obs-toggle-isolate-btn')) {
        state.obsIsolatePinned = !state.obsIsolatePinned;
        syncObsidianSelectionUi();
        return;
      }
      if (target.closest('#obs-toggle-subtasks-btn')) {
        state.obsShowSubtasks = !state.obsShowSubtasks;
        renderObsidianGraphView(document.getElementById('canvas-content'));
        return;
      }
      const obsSecToggle = target.closest('[data-obs-toggle-section]');
      if (obsSecToggle) {
        const sec = obsSecToggle.dataset.obsToggleSection;
        if (state.obsCollapsedSections.has(sec)) state.obsCollapsedSections.delete(sec);
        else state.obsCollapsedSections.add(sec);
        renderObsidianGraphView(document.getElementById('canvas-content'));
        return;
      }
      const obsTaskSubToggle = target.closest('[data-obs-toggle-task-subs]');
      if (obsTaskSubToggle) {
        e.stopPropagation();
        const tid = obsTaskSubToggle.dataset.obsToggleTaskSubs;
        if (state.obsExpandedTasks.has(tid)) state.obsExpandedTasks.delete(tid);
        else state.obsExpandedTasks.add(tid);
        renderObsidianGraphView(document.getElementById('canvas-content'));
        return;
      }
      const obsModeBtn = target.closest('[data-obs-mode]');
      if (obsModeBtn) {
        const prevMode = state.obsMode;
        const nextMode = obsModeBtn.dataset.obsMode;
        state.obsMode = nextMode;
        if (nextMode === 'focus') {
          const targetId = state.obsPinnedNodeId || state.obsSelectedNodeId || (currentObsGraphCache && currentObsGraphCache.nodes[0] && currentObsGraphCache.nodes[0].id);
          if (targetId) {
            state.obsPinnedNodeId = targetId;
            state.obsSelectedNodeId = targetId;
            state.obsIsolatePinned = true;
          }
        } else {
          state.obsIsolatePinned = false;
        }
        if (prevMode === 'tree' || nextMode === 'tree') renderObsidianGraphView(document.getElementById('canvas-content'));
        else syncObsidianSelectionUi();
        return;
      }
      const obsThemeBtn = target.closest('[data-obs-theme]');
      if (obsThemeBtn) {
        state.obsDarkCanvas = obsThemeBtn.dataset.obsTheme === 'dark';
        syncObsidianSelectionUi();
        return;
      }
      const obsLayerBtn = target.closest('[data-obs-layer]');
      if (obsLayerBtn) {
        state.obsLayer = obsLayerBtn.dataset.obsLayer;
        renderObsidianGraphView(document.getElementById('canvas-content'));
        return;
      }
      const obsZoomBtn = target.closest('[data-obs-zoom]');
      if (obsZoomBtn) {
        const z = obsZoomBtn.dataset.obsZoom;
        if (z === 'in') state.obsZoom = Math.min(1.8, +(state.obsZoom + 0.15).toFixed(2));
        else if (z === 'out') state.obsZoom = Math.max(0.55, +(state.obsZoom - 0.15).toFixed(2));
        else { state.obsZoom = 1; state.obsPanX = 0; state.obsPanY = 0; }
        syncObsidianSelectionUi();
        return;
      }
      if (target.closest('#obs-mobile-tree-btn') || target.closest('[data-obs-mobile-tree]')) {
        state.mobileObsTreeOpen = !state.mobileObsTreeOpen;
        if (state.mobileObsTreeOpen && window.innerWidth <= 900) state.obsInspectorOpen = false;
        syncObsidianSelectionUi();
        return;
      }
      if (target.closest('#obs-mobile-tree-close-btn')) {
        state.mobileObsTreeOpen = false;
        syncObsidianSelectionUi();
        return;
      }
      if (target.closest('#close-obs-inspector-btn')) {
        state.obsInspectorOpen = false;
        syncObsidianSelectionUi();
        return;
      }
      if (target.closest('#toggle-obs-inspector-btn')) {
        state.obsInspectorOpen = !state.obsInspectorOpen;
        if (state.obsInspectorOpen && window.innerWidth <= 900) state.mobileObsTreeOpen = false;
        syncObsidianSelectionUi();
        return;
      }
      if (target.id === 'obs-svg' && state.specialView === 'obsidian-graph' && !(dragState && dragState.moved)) {
        if (state.obsPinnedNodeId || state.obsPinnedEdge) {
          unpinObsidianNode();
        }
        return;
      }
      const obsEdgeEl = target.closest('.obs-edge');
      if (obsEdgeEl && state.specialView === 'obsidian-graph') {
        pinObsidianEdge(obsEdgeEl.getAttribute('data-edge-src'), obsEdgeEl.getAttribute('data-edge-dst'), obsEdgeEl.getAttribute('data-edge-label'));
        return;
      }
      const obsNodeEl = target.closest('[data-obs-node]');
      if (obsNodeEl && !target.closest('[data-toggle-subtask]') && !target.closest('[data-obs-toggle-task-subs]') && !(dragState && (dragState.moved || dragState.holdPinned))) {
        const clickedId = obsNodeEl.getAttribute('data-obs-node');
        state.obsSelectedNodeId = clickedId;
        state.obsPinnedNodeId = clickedId;
        state.obsPinnedEdge = null;
        state.obsHoveredNodeId = null;
        if (obsNodeEl.closest('.obs-tree-pane') && window.innerWidth <= 900) {
          state.mobileObsTreeOpen = false;
        }
        syncObsidianSelectionUi();
        return;
      }
    }

    // Discord-style Split Sidebar User Footer (Left Popout + Right Settings Gear)
    if (target.closest('[data-open-user-settings]')) {
      if (window.LaconioAuthUI && typeof window.LaconioAuthUI.closeFooterPopout === 'function') {
        window.LaconioAuthUI.closeFooterPopout();
      }
      closeUserHoverCard();
      openProfileModal('profile');
      return;
    }
    const footerPopBtn = target.closest('[data-footer-popout-toggle]');
    if (footerPopBtn) {
      closeUserHoverCard();
      if (window.LaconioAuthUI && typeof window.LaconioAuthUI.toggleFooterPopout === 'function') {
        const anchorEl = footerPopBtn.closest('#cu-global-rail')
          ? footerPopBtn
          : document.getElementById('sidebar-user-footer') || footerPopBtn;
        window.LaconioAuthUI.toggleFooterPopout(anchorEl);
      } else {
        openProfileModal('profile');
      }
      return;
    }

    // Create / Edit Space
    if (target.closest('#create-space-btn')) { openSpaceModal(null); return; }
    const editSpaceBtn = target.closest('[data-edit-space]');
    if (editSpaceBtn) { e.stopPropagation(); openSpaceModal(editSpaceBtn.dataset.editSpace); return; }

    // Quick Switcher & Centered Command Palette Interactions
    if (target.closest('#global-search-kbd') || target.closest('.cu-command-bar')) {
      if (!state.searchOpen) openQuickSearch(true);
      else {
        const pInp = document.getElementById('qs-palette-input');
        if (pInp) pInp.focus();
      }
      return;
    }
    if (target.closest('[data-qs-close]')) {
      closeQuickSearch(true);
      return;
    }
    if (target.closest('#qs-clear-btn')) {
      state.searchQuery = '';
      state.searchMode = '';
      state.searchCategory = 'all';
      state.searchActiveIndex = 0;
      updateSearchPaletteContent();
      const pInp = document.getElementById('qs-palette-input');
      if (pInp) pInp.focus();
      return;
    }
    if (target.closest('[data-qs-clear-mode]')) {
      state.searchMode = '';
      state.searchCategory = 'all';
      state.searchActiveIndex = 0;
      updateSearchPaletteContent();
      const pInp = document.getElementById('qs-palette-input');
      if (pInp) pInp.focus();
      return;
    }
    if (target.closest('[data-qs-clear-recent]')) {
      clearQuickSearchRecent();
      state.searchActiveIndex = 0;
      updateSearchPaletteContent();
      const pInp = document.getElementById('qs-palette-input');
      if (pInp) pInp.focus();
      return;
    }
    if (target.closest('[data-qs-reset]')) {
      state.searchQuery = '';
      state.searchMode = '';
      state.searchCategory = 'all';
      state.searchActiveIndex = 0;
      updateSearchPaletteContent();
      const pInp = document.getElementById('qs-palette-input');
      if (pInp) pInp.focus();
      return;
    }
    const qsModeBtn = target.closest('[data-qs-set-mode]');
    if (qsModeBtn) {
      const m = qsModeBtn.dataset.qsSetMode;
      state.searchMode = state.searchMode === m ? '' : m;
      state.searchCategory = state.searchMode && QS_MODE_META[state.searchMode] ? QS_MODE_META[state.searchMode].cat : 'all';
      state.searchActiveIndex = 0;
      updateSearchPaletteContent();
      const pInp = document.getElementById('qs-palette-input');
      if (pInp) pInp.focus();
      return;
    }
    const qsCatBtn = target.closest('[data-qs-cat]');
    if (qsCatBtn) {
      state.searchCategory = qsCatBtn.dataset.qsCat;
      if (state.searchMode && QS_MODE_META[state.searchMode] && QS_MODE_META[state.searchMode].cat !== state.searchCategory) {
        state.searchMode = '';
      }
      state.searchActiveIndex = 0;
      updateSearchPaletteContent();
      const pInp = document.getElementById('qs-palette-input');
      if (pInp) pInp.focus();
      return;
    }
    const qsItemBtn = target.closest('[data-qs-idx]');
    if (qsItemBtn) {
      const idx = Number(qsItemBtn.dataset.qsIdx);
      executeQuickSearchItem(lastQuickSearchItems[idx]);
      return;
    }

    // Space, Chat-Space & Profile Avatar Icon/Emoji Customizer
    const isIconModal = state.modal && (state.modal.type === 'space' || state.modal.type === 'chat-space' || (state.modal.type === 'profile' && state.modal.activeTab === 'profile'));
    const syncIconModalDrafts = () => {
      if (!state.modal) return;
      if (state.modal.type === 'space') {
        const nameInp = document.getElementById('sp-name');
        const descInp = document.getElementById('sp-desc');
        if (nameInp) state.modal.draftName = nameInp.value;
        if (descInp) state.modal.draftDesc = descInp.value;
      } else if (state.modal.type === 'chat-space') {
        const nInp = document.getElementById('cs-name-input');
        const lInp = document.getElementById('cs-letter-input');
        const dInp = document.getElementById('cs-desc-input');
        const afkInp = document.getElementById('cs-afk-timeout');
        const afkCh = document.getElementById('cs-afk-ch');
        const sysCh = document.getElementById('cs-sys-ch');
        if (nInp) state.modal.draftName = nInp.value;
        if (lInp) state.modal.draftLetter = lInp.value;
        if (dInp) state.modal.draftDesc = dInp.value;
        if (afkInp) state.modal.draftAfkMin = Math.max(0, Number(afkInp.value) || 0);
        if (afkCh) state.modal.draftAfkCh = afkCh.value;
        if (sysCh) state.modal.draftSystemCh = sysCh.value;
      } else if (state.modal.type === 'profile') {
        captureActiveProfileModalTabDrafts();
      }
    };
    const spTabBtn = target.closest('[data-sp-icon-tab]');
    if (spTabBtn && isIconModal) {
      syncIconModalDrafts();
      state.modal.draftIconTab = spTabBtn.dataset.spIconTab;
      renderModal();
      return;
    }
    const spIconPick = target.closest('[data-pick-sp-icon]');
    if (spIconPick && isIconModal) {
      syncIconModalDrafts();
      state.modal.draftIconValue = spIconPick.dataset.pickSpIcon;
      renderModal();
      return;
    }
    const spEmojiCatBtn = target.closest('[data-sp-emoji-cat]');
    if (spEmojiCatBtn && isIconModal) {
      syncIconModalDrafts();
      state.modal.draftEmojiCat = spEmojiCatBtn.dataset.spEmojiCat;
      state.modal.draftEmojiSearch = '';
      renderModal();
      return;
    }
    const spApplePick = target.closest('[data-pick-apple-emoji]');
    if (spApplePick && isIconModal) {
      syncIconModalDrafts();
      state.modal.draftEmojiChar = spApplePick.dataset.pickAppleEmoji;
      state.modal.draftEmojiImage = spApplePick.dataset.pickAppleImg || '';
      if (state.modal.type === 'profile') {
        state.modal.draftAvatarTab = 'emoji';
        state.modal.draftAvatarType = 'emoji';
      } else {
        state.modal.draftIconTab = 'emoji';
      }
      renderModal();
      return;
    }
    if (target.closest('#sp-upload-img-btn')) {
      const f = document.getElementById('sp-img-file-input');
      if (f) f.click();
      return;
    }
    if (target.closest('#cs-upload-img-btn')) {
      const f = document.getElementById('cs-img-file-input');
      if (f) f.click();
      return;
    }
    if ((target.closest('#sp-reset-img-btn') || target.closest('#cs-reset-img-btn')) && isIconModal) {
      syncIconModalDrafts();
      state.modal.draftImageUrl = null;
      state.modal.draftIconTab = 'icon';
      renderModal();
      return;
    }

    // New Server, Direct List, Folder & New Branch
    if (target.closest('#open-new-server-btn')) { openNewServerModal(); return; }
    const newDirectListBtn = target.closest('[data-new-direct-list]');
    if (newDirectListBtn) { e.stopPropagation(); openNewBranchModal(newDirectListBtn.dataset.newDirectList, null); return; }
    const newFolderSpaceBtn = target.closest('[data-new-folder-space]');
    if (newFolderSpaceBtn) { e.stopPropagation(); openNewFolderModal(newFolderSpaceBtn.dataset.newFolderSpace); return; }
    const newBranchBtn = target.closest('[data-new-branch-folder]');
    if (newBranchBtn) { e.stopPropagation(); openNewBranchModal(newBranchBtn.dataset.spaceId, newBranchBtn.dataset.newBranchFolder); return; }

    // Popover Toggles
    if (target.closest('#topbar-inbox-btn')) {
      e.preventDefault();
      e.stopPropagation();
      state.openPopover = null;
      state.openMenuBarId = null;
      renderTopbar();
      if (window.LaconioInbox && typeof window.LaconioInbox.togglePopover === 'function') {
        window.LaconioInbox.togglePopover();
      }
      if (window.LaconioGuide && typeof window.LaconioGuide.closePanel === 'function') {
        window.LaconioGuide.closePanel();
      }
      return;
    }
    if (target.closest('#server-status-btn')) {
      if (window.LaconioInbox && typeof window.LaconioInbox.closePopover === 'function') window.LaconioInbox.closePopover();
      if (window.LaconioGuide && typeof window.LaconioGuide.closePanel === 'function') window.LaconioGuide.closePanel();
      state.openPopover = state.openPopover === 'server' ? null : 'server'; renderAll(); return;
    }
    if (target.closest('#role-dropdown-btn')) {
      if (window.LaconioInbox && typeof window.LaconioInbox.closePopover === 'function') window.LaconioInbox.closePopover();
      if (window.LaconioGuide && typeof window.LaconioGuide.closePanel === 'function') window.LaconioGuide.closePanel();
      state.openPopover = state.openPopover === 'role' ? null : 'role'; renderAll(); return;
    }
    if (target.closest('#model-dropdown-btn')) { state.openPopover = state.openPopover === 'model' ? null : 'model'; renderAll(); return; }
    const crumbToggle = target.closest('[data-toggle-crumb]');
    if (crumbToggle) {
      const w = crumbToggle.dataset.toggleCrumb;
      state.openPopover = state.openPopover === w ? null : w;
      renderAll();
      return;
    }

    // Server Governance Actions (Edit / Delete / Backups Vault) — MUST run BEFORE [data-switch-server]
    const editServerBtn = target.closest('[data-edit-server]');
    if (editServerBtn) {
      e.preventDefault();
      e.stopPropagation();
      const srvId = editServerBtn.dataset.editServer;
      state.openPopover = null;
      renderTopbar();
      if (window.LaconioServerVault && typeof window.LaconioServerVault.openEditServerModal === 'function') {
        window.LaconioServerVault.openEditServerModal(srvId, buildServerVaultContext());
      }
      return;
    }
    const deleteServerBtn = target.closest('[data-delete-server]');
    if (deleteServerBtn) {
      e.preventDefault();
      e.stopPropagation();
      const srvId = deleteServerBtn.dataset.deleteServer;
      state.openPopover = null;
      renderTopbar();
      if (window.LaconioServerVault && typeof window.LaconioServerVault.openDeleteServerModal === 'function') {
        window.LaconioServerVault.openDeleteServerModal(srvId, buildServerVaultContext());
      }
      return;
    }
    if (target.closest('#open-server-vault-btn')) {
      e.preventDefault();
      e.stopPropagation();
      state.openPopover = null;
      renderTopbar();
      if (window.LaconioServerVault && typeof window.LaconioServerVault.openBackupsVaultModal === 'function') {
        window.LaconioServerVault.openBackupsVaultModal(buildServerVaultContext());
      }
      return;
    }

    // Server Switch
    const swServerBtn = target.closest('[data-switch-server]');
    if (swServerBtn) { switchServer(swServerBtn.dataset.switchServer); return; }

    // Minimal Antigravity Model + Touch/Hover Effort Flyout Selection
    const toggleFlyoutBtn = target.closest('[data-toggle-model-flyout]');
    if (toggleFlyoutBtn) {
      e.preventDefault();
      e.stopPropagation();
      const fmId = toggleFlyoutBtn.dataset.toggleModelFlyout;
      state.openModelFlyoutId = state.openModelFlyoutId === fmId ? null : fmId;
      renderRightPanel();
      return;
    }
    const pickModelEl = target.closest('[data-pick-model]');
    if (pickModelEl) {
      const mId = pickModelEl.dataset.pickModel;
      const eff = pickModelEl.dataset.pickEffort;
      const found = state.aiModelsFlat.find((m) => m.id === mId);
      const isTouchMode = (window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches) || window.innerWidth <= 900;
      if (found && !eff && isTouchMode && (found.efforts || []).length > 1 && state.openModelFlyoutId !== found.id) {
        state.openModelFlyoutId = found.id;
        renderRightPanel();
        return;
      }
      if (found) {
        state.activeModelId = found.id;
        state.activeEffort = eff || (found.efforts && found.efforts.includes(state.activeEffort) ? state.activeEffort : found.defaultEffort);
        state.openModelFlyoutId = null;
        state.openPopover = null;
        showToast(`${found.name} (${state.activeEffort})`, 'info');
        renderAll();
      }
      return;
    }

    // AI Feature Toggles
    const featToggleBtn = target.closest('[data-toggle-ai-feat]');
    if (featToggleBtn) {
      const ft = state.aiFeatureToggles.find((f) => f.id === featToggleBtn.dataset.toggleAiFeat);
      if (ft) { ft.enabled = !ft.enabled; renderRightPanel(); }
      return;
    }

    // Embedded Antigravity Widget Logout / Quick Cmds
    if (target.closest('#ag-google-logout-btn')) {
      state.userProfile.googleVerified = false;
      persistProfileState({ markCustomized: true });
      showToast('Вы вышли из Google-сессии встроенного Antigravity', 'info');
      renderRightPanel();
      return;
    }
    const widgetCmdBtn = target.closest('[data-widget-cmd]');
    if (widgetCmdBtn) { runCustomAgentPrompt(widgetCmdBtn.dataset.widgetCmd); return; }

    // Close open popover when clicking outside
    if (window.LaconioInbox && typeof window.LaconioInbox.isPopoverOpen === 'function' && window.LaconioInbox.isPopoverOpen()) {
      if (!target.closest('#laconio-inbox-popover') && !target.closest('#topbar-inbox-btn')) {
        window.LaconioInbox.closePopover();
      }
    }
    if (state.openPopover && !target.closest('.cu-popover') && !target.closest('.popover-anchor')) {
      state.openPopover = null;
      renderAll();
    }

    // Modal close
    if (target.id === 'modal-root' || target.closest('[data-close-modal]')) { closeModal(); return; }

    // Swatch Picker inside Modals
    const swatchBtn = target.closest('[data-pick-swatch]');
    if (swatchBtn && state.modal) {
      if (state.modal.type === 'space') {
        const nameInp = document.getElementById('sp-name');
        const descInp = document.getElementById('sp-desc');
        if (nameInp) state.modal.draftName = nameInp.value;
        if (descInp) state.modal.draftDesc = descInp.value;
      } else if (state.modal.type === 'chat-space') {
        const nInp = document.getElementById('cs-name-input');
        const lInp = document.getElementById('cs-letter-input');
        const dInp = document.getElementById('cs-desc-input');
        if (nInp) state.modal.draftName = nInp.value;
        if (lInp) state.modal.draftLetter = lInp.value;
        if (dInp) state.modal.draftDesc = dInp.value;
      } else if (state.modal.type === 'new-server') {
        const nInp = document.getElementById('ns-name');
        const hInp = document.getElementById('ns-host');
        const rInp = document.getElementById('ns-repo');
        if (nInp) state.modal.draftName = nInp.value;
        if (hInp) state.modal.draftHost = hInp.value;
        if (rInp) state.modal.draftRepo = rInp.value;
      } else if (state.modal.type === 'profile') {
        captureActiveProfileModalTabDrafts();
      }
      state.modal.draftColor = swatchBtn.dataset.pickSwatch;
      renderModal();
      return;
    }

    // Draft Space Permissions
    const draftPermBtn = target.closest('[data-draft-space-perm]');
    if (draftPermBtn && state.modal && state.modal.type === 'space') {
      const nameInp = document.getElementById('sp-name');
      const descInp = document.getElementById('sp-desc');
      if (nameInp) state.modal.draftName = nameInp.value;
      if (descInp) state.modal.draftDesc = descInp.value;
      state.modal.draftPerms[draftPermBtn.dataset.draftSpacePerm] = draftPermBtn.dataset.permLevel;
      renderModal();
      return;
    }

    // Profile & Audio Settings Modal Controls
    const settingsTabBtn = target.closest('[data-settings-tab], [data-prof-tab]');
    if (settingsTabBtn && state.modal && state.modal.type === 'profile') {
      captureActiveProfileModalTabDrafts({ bakeCrop: true });
      stopMicTest();
      stopAvatarCameraStream();
      state.modal.cameraActive = false;
      state.pttListening = false;
      state.modal.activeTab = settingsTabBtn.dataset.settingsTab || settingsTabBtn.dataset.profTab;
      renderModal();
      return;
    }
    const densityPresetBtn = target.closest('[data-set-density]');
    if (densityPresetBtn) {
      const norm = applyDisplayDensity(densityPresetBtn.dataset.setDensity);
      applyUserAppearanceAndLocale();
      renderAll();
      if (state.modal && state.modal.type === 'profile') renderModal();
      showToast(norm === 'compact' ? t('settings.scale.densityCompact') : t('settings.scale.densityComfort'), 'info');
      return;
    }
    const fontPresetBtn = target.closest('[data-set-font-size]');
    if (fontPresetBtn && state.modal && state.modal.type === 'profile') {
      const uid = getCurrentSimUser().id;
      const next = Object.assign({}, getActiveUserPrefs(), { fontSizePx: Number(fontPresetBtn.dataset.setFontSize) });
      const saved = saveUserRegionalPrefs(uid, next);
      state.modal.draftAppearance = Object.assign({}, saved);
      applyUserAppearanceAndLocale(saved);
      renderModal();
      return;
    }
    const scalePresetBtn = target.closest('[data-set-ui-scale]');
    if (scalePresetBtn && state.modal && state.modal.type === 'profile') {
      const uid = getCurrentSimUser().id;
      const next = Object.assign({}, getActiveUserPrefs(), { uiScale: Number(scalePresetBtn.dataset.setUiScale) });
      const saved = saveUserRegionalPrefs(uid, next);
      state.modal.draftAppearance = Object.assign({}, saved);
      applyUserAppearanceAndLocale(saved);
      renderModal();
      return;
    }
    if (target.closest('#pref-reset-scale-btn') && state.modal && state.modal.type === 'profile') {
      const uid = getCurrentSimUser().id;
      applyDisplayDensity('comfort', { skipFontSync: true });
      const next = Object.assign({}, getActiveUserPrefs(), { fontSizePx: 14, uiScale: 1.0 });
      const saved = saveUserRegionalPrefs(uid, next);
      state.modal.draftAppearance = Object.assign({}, saved);
      applyUserAppearanceAndLocale(saved);
      renderModal();
      showToast(t('toast.regionalApplied'), 'info');
      return;
    }
    if (target.closest('#pref-detect-system-btn') && state.modal && state.modal.type === 'profile') {
      const uid = getCurrentSimUser().id;
      const cur = getActiveUserPrefs();
      const sysDef = getDefaultRegionalPrefs();
      const next = Object.assign({}, cur, {
        languageChoice: 'system',
        timezone: sysDef.timezone,
        timeFormat: sysDef.timeFormat,
        dateFormat: sysDef.dateFormat,
        weekStart: sysDef.weekStart
      });
      const saved = saveUserRegionalPrefs(uid, next);
      state.modal.draftAppearance = Object.assign({}, saved);
      applyUserAppearanceAndLocale(saved);
      renderAll();
      renderModal();
      showToast(t('toast.tzDetected'), 'success');
      return;
    }
    const profAvTabBtn = target.closest('[data-prof-avatar-tab]');
    if (profAvTabBtn && state.modal && state.modal.type === 'profile') {
      syncIconModalDrafts();
      const nextTab = profAvTabBtn.dataset.profAvatarTab;
      if (nextTab !== 'camera') {
        stopAvatarCameraStream();
        state.modal.cameraActive = false;
      }
      state.modal.draftAvatarTab = nextTab;
      if (nextTab === 'initials' || nextTab === 'emoji') {
        state.modal.draftAvatarType = nextTab;
      } else if (nextTab === 'image' && (state.modal.draftImageUrl || state.modal.draftCropSrc)) {
        state.modal.draftAvatarType = 'image';
      }
      renderModal();
      return;
    }
    if (target.closest('#prof-avatar-upload-btn')) {
      const f = document.getElementById('prof-avatar-file');
      if (f) f.click();
      return;
    }
    if (target.closest('#prof-cam-native-btn')) {
      const f = document.getElementById('prof-camera-native-file');
      if (f) f.click();
      return;
    }
    if (target.closest('#prof-apply-crop-btn') && state.modal && state.modal.type === 'profile') {
      syncIconModalDrafts();
      const baked = bakeCroppedAvatarToDataUrl();
      if (baked) {
        state.modal.draftImageUrl = baked;
        state.modal.draftCropSrc = null;
        state.modal.draftAvatarType = 'image';
        renderModal();
        showToast('Кадр применён — нажмите «Сохранить настройки»', 'success');
      }
      return;
    }
    if (target.closest('#prof-reset-crop-btn') && state.modal && state.modal.type === 'profile') {
      state.modal.cropPanX = 0;
      state.modal.cropPanY = 0;
      state.modal.cropZoom = 1;
      updateCropperDomOnly();
      return;
    }
    const zoomStepBtn = target.closest('[data-crop-zoom-step]');
    if (zoomStepBtn && state.modal && state.modal.type === 'profile') {
      const step = Number(zoomStepBtn.dataset.cropZoomStep) || 0;
      state.modal.cropZoom = Math.min(3, Math.max(0.65, (Number(state.modal.cropZoom) || 1) + step));
      updateCropperDomOnly();
      return;
    }
    if (target.closest('#prof-clear-avatar-img-btn') && state.modal && state.modal.type === 'profile') {
      syncIconModalDrafts();
      state.modal.draftImageUrl = null;
      state.modal.draftCropSrc = null;
      state.modal.draftAvatarType = 'initials';
      state.modal.draftAvatarTab = 'initials';
      renderModal();
      return;
    }
    if (target.closest('#prof-cam-start-btn') && state.modal && state.modal.type === 'profile') {
      startAvatarCamera();
      return;
    }
    if (target.closest('#prof-cam-stop-btn') && state.modal && state.modal.type === 'profile') {
      captureActiveProfileModalTabDrafts();
      stopAvatarCameraStream();
      state.modal.cameraActive = false;
      renderModal();
      return;
    }
    if (target.closest('#prof-cam-flip-btn') && state.modal && state.modal.type === 'profile') {
      state.modal.cameraFacing = state.modal.cameraFacing === 'environment' ? 'user' : 'environment';
      startAvatarCamera();
      return;
    }
    if (target.closest('#prof-cam-snap-btn') && state.modal && state.modal.type === 'profile') {
      captureAvatarFromCamera();
      return;
    }
    if (target.closest('#toggle-mic-test-btn') && state.modal && state.modal.type === 'profile') {
      captureActiveProfileModalTabDrafts();
      if (state.micTestActive) stopMicTest();
      else startMicTest();
      renderModal();
      return;
    }
    const vsModeBtn = target.closest('[data-vs-input-mode]');
    if (vsModeBtn && state.modal && state.modal.type === 'profile') {
      captureActiveProfileModalTabDrafts();
      state.modal.draftVoice = Object.assign({}, state.userProfile.voiceSettings, state.modal.draftVoice || {}, { inputMode: vsModeBtn.dataset.vsInputMode });
      state.userProfile.voiceSettings.inputMode = vsModeBtn.dataset.vsInputMode;
      state.modal.isDirty = true;
      state.pttListening = false;
      renderModal();
      return;
    }
    if (target.closest('#dc-settings-reset-btn') && state.modal && state.modal.type === 'profile') {
      openProfileModal(state.modal.activeTab || 'voice');
      showToast('Несохранённые изменения сброшены', 'info');
      return;
    }
    if (target.closest('#bind-ptt-key-btn') && state.modal && state.modal.type === 'profile') {
      captureActiveProfileModalTabDrafts();
      state.pttListening = !state.pttListening;
      renderModal();
      return;
    }
    if (target.closest('#prof-export-snapshot-btn')) {
      exportWorkspaceProfileSnapshot();
      return;
    }
    if (target.closest('#prof-import-snapshot-btn')) {
      const impInp = document.getElementById('workspace-snapshot-import-file');
      if (impInp) impInp.click();
      return;
    }
    if (target.closest('#profile-toggle-google-btn')) {
      captureActiveProfileModalTabDrafts();
      state.userProfile.googleVerified = !state.userProfile.googleVerified;
      persistProfileState({ markCustomized: true });
      if (window.LaconioAuth && typeof window.LaconioAuth.updateActiveAccountProfile === 'function') {
        window.LaconioAuth.updateActiveAccountProfile({ googleVerified: Boolean(state.userProfile.googleVerified) });
      }
      showToast(state.userProfile.googleVerified ? `Google-почта ${state.userProfile.email} подтверждена` : 'Google-аккаунт отключён', state.userProfile.googleVerified ? 'success' : 'info');
      renderModal();
      renderRightPanel();
      return;
    }

    // Theme Toggle (Topbar Sun <-> Moon & Profile Settings Light / Dark)
    if (target.closest('#theme-toggle-btn')) {
      const nextTheme = getEffectiveTheme(state.theme) === 'dark' ? 'light' : 'dark';
      state.theme = nextTheme;
      saveThemePreference(nextTheme);
      state.openPopover = null;
      if (state.modal && state.modal.type === 'profile') state.modal.draftTheme = nextTheme;
      renderTopbar();
      renderDesktopMenubar();
      if (state.modal && state.modal.type === 'profile') renderModal();
      showToast(`Тема: ${getThemeMeta(nextTheme).label}`, 'info');
      return;
    }
    const pickProfTheme = target.closest('[data-prof-pick-theme]');
    if (pickProfTheme && state.modal && state.modal.type === 'profile') {
      const nextTheme = pickProfTheme.dataset.profPickTheme === 'dark' ? 'dark' : 'light';
      captureActiveProfileModalTabDrafts();
      state.modal.draftTheme = nextTheme;
      state.modal.themeChangedExplicitly = true;
      state.theme = nextTheme;
      saveThemePreference(nextTheme);
      renderTopbar();
      renderDesktopMenubar();
      renderModal();
      return;
    }

    // Role Switch & Registered User Switch
    const roleBtn = target.closest('[data-sim-role]');
    if (roleBtn) {
      state.activeRoleId = roleBtn.dataset.simRole;
      state.activeUserId = null;
      state.openPopover = null;
      persistProfileState({ markCustomized: false });
      applyUserAppearanceAndLocale(getActiveUserPrefs());
      showToast(`${t('topbar.rolePrefix')} «${tr(getRole(state.activeRoleId).name)}»`, 'info');
      renderAll();
      return;
    }
    const simUserBtn = target.closest('[data-sim-user]');
    if (simUserBtn) {
      const u = getUser(simUserBtn.dataset.simUser);
      state.activeUserId = u.id;
      state.activeRoleId = u.roleId;
      state.openPopover = null;
      persistProfileState({ markCustomized: false });
      applyUserAppearanceAndLocale(loadUserRegionalPrefs(u.id));
      showToast(`Активный пользователь: ${u.name} (@${u.username})`, 'info');
      renderAll();
      return;
    }
    if (target.closest('#open-register-user-btn') || target.closest('[data-open-register-user]')) {
      openRegisterUserModal();
      return;
    }
    if (target.closest('#open-roles-studio-btn')) {
      openRolesModal();
      return;
    }

    // Flexible Role Constructor Studio Controls (works in both standalone modal AND Server Settings Tab 2!)
    const csRolesSubBtn = target.closest('[data-cs-roles-submode]');
    if (csRolesSubBtn && state.modal && state.modal.type === 'chat-space') {
      state.modal.csRolesSubMode = csRolesSubBtn.dataset.csRolesSubmode;
      renderModal();
      return;
    }
    if (target.closest('#create-role-btn') && state.modal && (state.modal.type === 'roles-studio' || state.modal.type === 'chat-space')) {
      const nr = createCustomRole();
      state.modal.studioRoleId = nr.id;
      state.modal.studioSubTab = 'display';
      renderModal();
      renderTopbar();
      showToast(`Создана роль «${nr.name}»`, 'success');
      return;
    }
    const moveRoleBtn = target.closest('[data-role-move]');
    if (moveRoleBtn && state.modal && (state.modal.type === 'roles-studio' || state.modal.type === 'chat-space')) {
      e.stopPropagation();
      moveRoleRank(moveRoleBtn.dataset.roleMove, Number(moveRoleBtn.dataset.moveDir));
      renderModal();
      renderTopbar();
      return;
    }
    const pickStudioRole = target.closest('[data-studio-pick-role]');
    if (pickStudioRole && !target.closest('[data-stop-card-click]') && state.modal && (state.modal.type === 'roles-studio' || state.modal.type === 'chat-space')) {
      state.modal.studioRoleId = pickStudioRole.dataset.studioPickRole;
      renderModal();
      return;
    }
    const roleSubBtn = target.closest('[data-role-subtab]');
    if (roleSubBtn && state.modal && (state.modal.type === 'roles-studio' || state.modal.type === 'chat-space')) {
      state.modal.studioSubTab = roleSubBtn.dataset.roleSubtab;
      renderModal();
      return;
    }
    const roleSwatchBtn = target.closest('[data-role-swatch]');
    if (roleSwatchBtn && state.modal && (state.modal.type === 'roles-studio' || state.modal.type === 'chat-space')) {
      const r = getRole(state.modal.studioRoleId);
      if (r) { r.color = roleSwatchBtn.dataset.roleSwatch; renderModal(); renderAll(); }
      return;
    }
    const rolePresetBtn = target.closest('[data-role-preset]');
    if (rolePresetBtn && state.modal && (state.modal.type === 'roles-studio' || state.modal.type === 'chat-space')) {
      const r = getRole(state.modal.studioRoleId);
      if (r && !r.isOwner) {
        const preset = rolePresetBtn.dataset.rolePreset;
        r.perms = r.perms || {};
        for (const d of state.rolePermissionDefs || []) {
          if (preset === 'all') r.perms[d.id] = true;
          else if (preset === 'basic') r.perms[d.id] = ['viewChannel', 'sendMessages', 'connect', 'speak', 'streamScreen', 'changeNickname'].includes(d.id);
          else r.perms[d.id] = d.id === 'viewChannel' || d.id === 'connect';
        }
        renderModal();
        renderAll();
        showToast(`Пресет прав применён к роли «${r.name}»`, 'info');
      }
      return;
    }
    if (target.closest('#role-assign-user-btn') && state.modal && (state.modal.type === 'roles-studio' || state.modal.type === 'chat-space')) {
      const sel = document.getElementById('role-assign-user-select');
      const r = getRole(state.modal.studioRoleId);
      if (sel && sel.value && r) {
        const u = state.users.find((x) => x.id === sel.value);
        if (u) {
          u.extraRoleIds = u.extraRoleIds || [];
          if (u.roleId !== r.id && !u.extraRoleIds.includes(r.id)) u.extraRoleIds.push(r.id);
          showToast(`Роль «${r.name}» назначена ${u.name}`, 'success');
          renderModal();
          renderAll();
        }
      }
      return;
    }
    const unassignRoleBtn = target.closest('[data-role-unassign-user]');
    if (unassignRoleBtn && state.modal && (state.modal.type === 'roles-studio' || state.modal.type === 'chat-space')) {
      const uid = unassignRoleBtn.dataset.roleUnassignUser;
      const rid = state.modal.studioRoleId;
      const u = state.users.find((x) => x.id === uid);
      if (u) {
        if (u.extraRoleIds && u.extraRoleIds.includes(rid)) {
          u.extraRoleIds = u.extraRoleIds.filter((x) => x !== rid);
        } else if (u.roleId === rid) {
          const fallback = getSortedRoles().find((x) => x.id !== rid && !x.isOwner) || getSortedRoles()[0];
          u.roleId = (u.extraRoleIds && u.extraRoleIds.shift()) || fallback.id;
        }
        renderModal();
        renderAll();
      }
      return;
    }
    if (target.closest('#delete-role-btn') && state.modal && (state.modal.type === 'roles-studio' || state.modal.type === 'chat-space')) {
      const r = getRole(state.modal.studioRoleId);
      if (r && !r.isOwner && window.confirm(`Удалить роль «${r.name}»?`)) {
        deleteCustomRole(r.id);
        state.modal.studioRoleId = (getSortedRoles()[1] || getSortedRoles()[0]).id;
        renderModal();
        renderAll();
        showToast(`Роль «${r.name}» удалена`, 'warning');
      }
      return;
    }
    // Profile Card Role Assign / Remove
    const upAssignBtn = target.closest('#up-assign-role-btn');
    if (upAssignBtn) {
      const sel = document.getElementById('up-role-select');
      const u = state.users.find((x) => x.id === upAssignBtn.dataset.upUser);
      if (sel && sel.value && u) {
        u.extraRoleIds = u.extraRoleIds || [];
        if (u.roleId !== sel.value && !u.extraRoleIds.includes(sel.value)) u.extraRoleIds.push(sel.value);
        showToast(`Роль «${getRole(sel.value).name}» назначена ${u.name}`, 'success');
        renderModal();
        renderAll();
      }
      return;
    }
    const upRemRoleBtn = target.closest('[data-up-remove-role]');
    if (upRemRoleBtn) {
      const u = state.users.find((x) => x.id === upRemRoleBtn.dataset.upUser);
      const rid = upRemRoleBtn.dataset.upRemoveRole;
      if (u) {
        if (u.extraRoleIds && u.extraRoleIds.includes(rid)) {
          u.extraRoleIds = u.extraRoleIds.filter((x) => x !== rid);
        } else if (u.roleId === rid && u.extraRoleIds && u.extraRoleIds.length) {
          u.roleId = u.extraRoleIds.shift();
        }
        renderModal();
        renderAll();
      }
      return;
    }
    if (target.closest('#prof-random-username-btn') && state.modal && state.modal.type === 'profile') {
      captureActiveProfileModalTabDrafts();
      state.modal.draftUsername = generateRandomHandle();
      renderModal();
      return;
    }
    const openUserProfEl = target.closest('[data-open-user-profile], [data-open-user-card]');
    if (openUserProfEl && !target.closest('[data-voice-mod]') && !target.closest('[data-uhc-roles-toggle]')) {
      e.stopPropagation();
      closeUserHoverCard();
      const targetUid = openUserProfEl.dataset.openUserProfile || openUserProfEl.dataset.openUserCard;
      openUserProfileCardModal(targetUid, openUserProfEl.dataset.profileChannelId || null);
      return;
    }
    const openDmBtn = target.closest('[data-open-dm]');
    if (openDmBtn) {
      e.stopPropagation();
      openDirectMessage(openDmBtn.dataset.openDm, { focusInput: true });
      return;
    }
    const openInviteUserBtn = target.closest('[data-open-invite-user]');
    if (openInviteUserBtn) {
      e.stopPropagation();
      openInviteUserModal(openInviteUserBtn.dataset.openInviteUser);
      return;
    }
    const sendInviteBtn = target.closest('[data-send-invite-idx]');
    if (sendInviteBtn && state.modal && state.modal.type === 'invite-user') {
      const idx = Number(sendInviteBtn.dataset.sendInviteIdx);
      const dest = Array.isArray(state.modal.destinations) ? state.modal.destinations[idx] : null;
      if (dest && state.modal.peerUserId) {
        sendInviteToDm(state.modal.peerUserId, dest);
      }
      return;
    }
    const acceptInviteBtn = target.closest('[data-accept-invite]');
    if (acceptInviteBtn) {
      e.stopPropagation();
      acceptChatInvite(acceptInviteBtn.dataset.acceptInvite, acceptInviteBtn.dataset.dmPeer || '');
      return;
    }
    const insertMentBtn = target.closest('[data-insert-mention]');
    if (insertMentBtn) {
      const handle = insertMentBtn.dataset.insertMention;
      closeUserHoverCard();
      closeModal();
      const inp = document.getElementById('main-chat-input') || document.getElementById('panel-chat-input');
      if (inp && !inp.disabled) {
        inp.value = `${inp.value ? inp.value + ' ' : ''}@${handle} `;
        inp.focus();
      }
      return;
    }
    if (target.closest('#reset-ch-nick-btn')) {
      const btn = target.closest('#reset-ch-nick-btn');
      const srv = getActiveServer();
      const found = findAnyChannel(srv, btn.dataset.nickChannelId);
      if (found && found.channel && found.channel.memberNicknames) {
        delete found.channel.memberNicknames[btn.dataset.nickUserId];
        persistProfileState({ markCustomized: false });
        showToast('Локальный ник в канале сброшен', 'info');
        renderModal();
        renderAll();
      }
      return;
    }
    const mentionPickBtn = target.closest('[data-mention-pick]');
    if (mentionPickBtn) {
      const inpId = mentionPickBtn.dataset.mentionInput;
      const inp = document.getElementById(inpId);
      if (inp) applyMentionChoice(inp, mentionPickBtn.dataset.mentionPick);
      return;
    }

    // Right Drawer Toggle (Topbar button, built-in dock rail & universal right-edge pull-tab)
    if (
      target.closest('#toggle-right-panel-btn') ||
      target.closest('#right-panel-edge-tab') ||
      target.closest('#right-panel-edge-dock')
    ) {
      syncOverlayWindowPresence();
      state.rightPanelOpen = !state.rightPanelOpen;
      if (state.rightPanelOpen && window.innerWidth < 1120) {
        state.mobileNavOpen = false;
        state.mobileSearchOpen = false;
      }
      renderTopbar();
      renderRightPanel();
      return;
    }
    if (target.closest('#close-right-panel-btn')) { state.rightPanelOpen = false; renderTopbar(); renderGlobalNavRail(); return; }

    // Chat Space Switcher, Settings & Channel Controls
    const swChatSpaceBtn = target.closest('[data-switch-chat-space]');
    if (swChatSpaceBtn) {
      switchChatSpace(swChatSpaceBtn.dataset.switchChatSpace);
      return;
    }
    const openCsSettingsBtn = target.closest('[data-open-chat-space-settings]');
    if (openCsSettingsBtn) {
      e.stopPropagation();
      openChatSpaceModal(openCsSettingsBtn.dataset.openChatSpaceSettings, 'overview');
      return;
    }
    const openCsAuditBtn = target.closest('[data-open-chat-space-audit]');
    if (openCsAuditBtn) {
      e.stopPropagation();
      openChatSpaceModal(openCsAuditBtn.dataset.openChatSpaceAudit, 'audit');
      return;
    }
    if (target.closest('#create-chat-space-btn') || target.closest('[data-create-chat-space]')) {
      openChatSpaceModal(null, 'overview');
      return;
    }
    const csTabBtn = target.closest('[data-cs-tab]');
    if (csTabBtn && state.modal && state.modal.type === 'chat-space') {
      syncIconModalDrafts();
      state.modal.activeTab = csTabBtn.dataset.csTab;
      renderModal();
      return;
    }
    const afkPresetBtn = target.closest('[data-afk-preset]');
    if (afkPresetBtn && state.modal && state.modal.type === 'chat-space') {
      syncIconModalDrafts();
      state.modal.draftAfkMin = Number(afkPresetBtn.dataset.afkPreset) || 0;
      renderModal();
      return;
    }
    const auditRangeBtn = target.closest('[data-audit-range]');
    if (auditRangeBtn && state.modal && state.modal.type === 'chat-space') {
      state.modal.auditRange = auditRangeBtn.dataset.auditRange;
      state.modal.auditDateFrom = '';
      state.modal.auditDateTo = '';
      renderModal();
      return;
    }
    if (target.closest('#clear-audit-log-btn') && state.modal && state.modal.type === 'chat-space') {
      const srv = getActiveServer();
      const cs = getChatSpaces(srv).find((s) => s.id === state.modal.chatSpaceId);
      if (cs && canEdit(getChatSpaceAccess(cs, state.activeRoleId))) {
        if (window.confirm(`Очистить весь журнал действий сервера «${cs.name}»?`)) {
          cs.auditLog = [];
          renderModal();
          showToast('Журнал действий очищен', 'info');
        }
      }
      return;
    }
    if (target.closest('#open-delete-cs-confirm-btn') && state.modal && state.modal.type === 'chat-space') {
      syncIconModalDrafts();
      state.modal.confirmDeleteOpen = true;
      state.modal.confirmDeleteText = '';
      renderModal();
      return;
    }
    if ((target.closest('#cancel-delete-cs-confirm-btn') || target.closest('#cancel-delete-cs-confirm-btn-2')) && state.modal && state.modal.type === 'chat-space') {
      state.modal.confirmDeleteOpen = false;
      state.modal.confirmDeleteText = '';
      renderModal();
      return;
    }
    if (target.closest('#confirm-delete-cs-btn') && state.modal && state.modal.type === 'chat-space') {
      const srv = getActiveServer();
      const spaces = getChatSpaces(srv);
      const targetCs = spaces.find((s) => s.id === state.modal.chatSpaceId);
      if (spaces.length > 1 && targetCs && String(state.modal.confirmDeleteText || '').trim() === targetCs.name) {
        srv.chatSpaces = spaces.filter((s) => s.id !== targetCs.id);
        state.activeChatSpaceId = null;
        state.activeChannelId = null;
        closeModal();
        renderAll();
        showToast(`Сервер «${targetCs.name}» удалён`, 'warning');
      }
      return;
    }
    const csPermBtn = target.closest('[data-cs-draft-perm]');
    if (csPermBtn && state.modal && state.modal.type === 'chat-space') {
      state.modal.draftPerms[csPermBtn.dataset.csDraftPerm] = csPermBtn.dataset.permLevel;
      renderModal();
      return;
    }
    if (target.closest('#cs-add-user-btn') && state.modal && state.modal.type === 'chat-space') {
      const uSel = document.getElementById('cs-user-select');
      const lSel = document.getElementById('cs-user-level');
      if (uSel && lSel && uSel.value) {
        state.modal.draftUserOverrides = state.modal.draftUserOverrides || [];
        state.modal.draftUserOverrides.push({ userId: uSel.value, access: lSel.value });
        renderModal();
      }
      return;
    }
    const csSetUserBtn = target.closest('[data-cs-set-user]');
    if (csSetUserBtn && state.modal && state.modal.type === 'chat-space') {
      const ov = (state.modal.draftUserOverrides || []).find((o) => o.userId === csSetUserBtn.dataset.csSetUser);
      if (ov) ov.access = csSetUserBtn.dataset.permLevel;
      renderModal();
      return;
    }
    const csRemUserBtn = target.closest('[data-cs-rem-user]');
    if (csRemUserBtn && state.modal && state.modal.type === 'chat-space') {
      state.modal.draftUserOverrides = (state.modal.draftUserOverrides || []).filter((o) => o.userId !== csRemUserBtn.dataset.csRemUser);
      renderModal();
      return;
    }
    if (target.closest('#delete-chat-space-btn') && state.modal && state.modal.type === 'chat-space') {
      const srv = getActiveServer();
      const spaces = getChatSpaces(srv);
      if (spaces.length > 1 && state.modal.chatSpaceId) {
        const gone = spaces.find((s) => s.id === state.modal.chatSpaceId);
        srv.chatSpaces = spaces.filter((s) => s.id !== state.modal.chatSpaceId);
        state.activeChatSpaceId = null;
        state.activeChannelId = null;
        closeModal();
        renderAll();
        showToast(`Сервер «${gone ? gone.name : ''}» удалён`, 'warning');
      }
      return;
    }

    // Chat Hub Mode Switcher (Личные | Серверы), New DM Picker & Quick Call
    const chatModeBtn = target.closest('[data-chat-hub-mode]');
    if (chatModeBtn) {
      setChatHubMode(chatModeBtn.dataset.chatHubMode);
      return;
    }
    if (target.closest('#ch-new-dm-btn')) {
      state.dmNewPickerOpen = !state.dmNewPickerOpen;
      renderMainCanvas();
      return;
    }
    if (target.closest('#ch-new-dm-close-btn')) {
      state.dmNewPickerOpen = false;
      renderMainCanvas();
      return;
    }
    const dmCallBtn = target.closest('[data-dm-quick-call]');
    if (dmCallBtn) {
      const peer = getUser(dmCallBtn.dataset.dmQuickCall);
      if (peer) {
        showToast(`Вызов ${peer.name} (@${peer.username || 'user'}) — аудиозвонок 1-на-1`, 'info');
      }
      return;
    }

    // Chat & Voice Hub Controls
    const toggleChCatEl = target.closest('[data-toggle-ch-cat]');
    if (toggleChCatEl && !target.closest('[data-stop-card-click]')) {
      const catKey = toggleChCatEl.dataset.toggleChCat;
      if (catKey) {
        state.collapsedChannelCategories = state.collapsedChannelCategories || {};
        state.collapsedChannelCategories[catKey] = !state.collapsedChannelCategories[catKey];
        renderMainCanvas();
      }
      return;
    }
    const voiceActionEl = target.closest('[data-voice-action]');
    if (voiceActionEl) {
      e.stopPropagation();
      const act = voiceActionEl.dataset.voiceAction;
      if (act === 'stage') {
        openCallStage('stage');
      } else if (act === 'leave') {
        if (state.userProfile.voiceSettings && state.userProfile.voiceSettings.confirmDisconnect) {
          if (!window.confirm('Отключиться от голосового канала?')) return;
        }
        leaveVoiceChannel();
      }
      return;
    }
    if (target.closest('[data-dc-composer-mention]')) {
      const inp = document.getElementById('main-chat-input');
      if (inp && !inp.disabled) {
        const val = inp.value || '';
        const prefix = val && !/\s$/.test(val) ? ' @' : '@';
        inp.value = `${val}${prefix}`;
        inp.focus();
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return;
    }
    if (target.closest('#create-channel-btn') || target.closest('#create-channel-btn-top')) {
      openChannelModal(null, 'text');
      return;
    }
    const createChBtn = target.closest('[data-create-channel]');
    if (createChBtn) {
      e.stopPropagation();
      openChannelModal(null, createChBtn.dataset.createChannel || 'text');
      return;
    }
    const editChBtn = target.closest('[data-edit-channel]');
    if (editChBtn) {
      e.stopPropagation();
      openChannelModal(editChBtn.dataset.editChannel);
      return;
    }
    if (target.closest('#boards-hub-call-stage-btn')) {
      openCallStage('stage');
      return;
    }
    if (target.closest('#studio-hub-labs-btn')) {
      if (window.LaconioStudio && typeof window.LaconioStudio.openTab === 'function') {
        window.LaconioStudio.openTab('labs');
      }
      return;
    }
    if (target.closest('#studio-hub-export-btn')) {
      if (window.LaconioStudio && typeof window.LaconioStudio.openExportModal === 'function') {
        window.LaconioStudio.openExportModal();
      }
      return;
    }
    const joinVoiceBoardEl = target.closest('[data-join-voice-board]');
    if (joinVoiceBoardEl && !target.closest('[data-stop-card-click]')) {
      const chId = joinVoiceBoardEl.dataset.joinVoiceBoard;
      if (chId) joinVoiceChannel(chId);
      openCallStage('board');
      return;
    }
    const joinVoiceEl = target.closest('[data-join-voice]');
    if (joinVoiceEl && !target.closest('[data-stop-card-click]')) {
      joinVoiceChannel(joinVoiceEl.dataset.joinVoice);
      return;
    }
    const selectChEl = target.closest('[data-select-channel]');
    if (selectChEl && !target.closest('[data-stop-card-click]')) {
      selectChatChannel(selectChEl.dataset.selectChannel);
      return;
    }
    if (target.closest('#voice-mute-btn')) {
      state.voiceMuted = !state.voiceMuted;
      if (!state.voiceMuted && state.voiceDeafened) state.voiceDeafened = false;
      renderMainCanvas();
      return;
    }
    if (target.closest('#voice-deafen-btn')) {
      state.voiceDeafened = !state.voiceDeafened;
      if (state.voiceDeafened) state.voiceMuted = true;
      renderMainCanvas();
      return;
    }
    if (target.closest('#voice-screen-btn')) {
      const srv = getActiveServer();
      const connectedVoiceCh = getAllServerChannels(srv).find((c) => c.kind === 'voice' && c.id === state.activeVoiceChannelId) || null;
      if (window.LaconioCallStage) {
        const csState = typeof window.LaconioCallStage.getState === 'function' ? window.LaconioCallStage.getState() : null;
        if (csState && csState.streaming && typeof window.LaconioCallStage.openStage === 'function') {
          window.LaconioCallStage.openStage({ channel: connectedVoiceCh, ctx: buildLaconioContext(), initialTab: 'stage' });
        } else if (typeof window.LaconioCallStage.openGoLiveModal === 'function') {
          window.LaconioCallStage.openGoLiveModal({ channel: connectedVoiceCh, ctx: buildLaconioContext() });
        }
        return;
      }
      state.voiceScreenShare = !state.voiceScreenShare;
      showToast(state.voiceScreenShare ? 'Трансляция экрана запущена' : 'Трансляция экрана остановлена', 'info');
      renderMainCanvas();
      return;
    }
    if (target.closest('#voice-stage-open-btn')) {
      openCallStage('stage');
      return;
    }
    if (target.closest('#voice-board-open-btn')) {
      openCallStage('board');
      return;
    }
    if (target.closest('#voice-ai-summary-btn')) {
      postAiVoiceSummary();
      return;
    }
    if (target.closest('#voice-audio-settings-btn')) {
      openProfileModal('voice');
      return;
    }
    const voiceModBtn = target.closest('[data-voice-mod]');
    if (voiceModBtn) {
      e.stopPropagation();
      const srv = getActiveServer();
      const ch = getServerChannels(srv).find((c) => c.id === voiceModBtn.dataset.channelId) || getActiveChannel(srv);
      const action = voiceModBtn.dataset.voiceMod;
      const uid = voiceModBtn.dataset.userId;
      if (action === 'mute') toggleServerMuteUser(uid, ch);
      else if (action === 'deafen') toggleServerDeafenUser(uid, ch);
      else if (action === 'kick') kickUserFromVoice(uid, ch);
      return;
    }
    if (target.closest('#voice-leave-btn')) {
      if (state.userProfile.voiceSettings && state.userProfile.voiceSettings.confirmDisconnect) {
        if (!window.confirm('Отключиться от голосового канала?')) return;
      }
      leaveVoiceChannel();
      return;
    }
    if (target.closest('#ch-mobile-channels-btn')) {
      state.mobileChatChannelsOpen = !state.mobileChatChannelsOpen;
      if (state.mobileChatChannelsOpen && window.innerWidth <= 960) state.chatMembersOpen = false;
      renderMainCanvas();
      return;
    }
    if (target.closest('#ch-mobile-channels-close-btn')) {
      state.mobileChatChannelsOpen = false;
      renderMainCanvas();
      return;
    }
    if (target.closest('#toggle-chat-members-btn')) {
      state.chatMembersOpen = !state.chatMembersOpen;
      if (state.chatMembersOpen && window.innerWidth <= 960) state.mobileChatChannelsOpen = false;
      renderMainCanvas();
      return;
    }

    // Channel Editor Modal Controls
    const chKindBtn = target.closest('[data-ch-draft-kind]');
    if (chKindBtn && state.modal && state.modal.type === 'channel') {
      const nameInp = document.getElementById('ch-name-input');
      const topicInp = document.getElementById('ch-topic-input');
      if (nameInp) state.modal.draftName = nameInp.value;
      if (topicInp) state.modal.draftTopic = topicInp.value;
      state.modal.draftKind = chKindBtn.dataset.chDraftKind;
      renderModal();
      return;
    }
    if (target.closest('#ch-toggle-private-btn') && state.modal && state.modal.type === 'channel') {
      const nameInp = document.getElementById('ch-name-input');
      const topicInp = document.getElementById('ch-topic-input');
      if (nameInp) state.modal.draftName = nameInp.value;
      if (topicInp) state.modal.draftTopic = topicInp.value;
      state.modal.draftPrivate = !state.modal.draftPrivate;
      if (state.modal.draftPrivate) {
        state.modal.draftPerms.designer = 'none';
        state.modal.draftPerms.moderator = 'none';
      } else {
        for (const r of state.roles) {
          if (!r.isOwner && state.modal.draftPerms[r.id] === 'none') {
            state.modal.draftPerms[r.id] = 'comment';
          }
        }
      }
      renderModal();
      return;
    }
    const chDraftPermBtn = target.closest('[data-ch-draft-perm]');
    if (chDraftPermBtn && state.modal && state.modal.type === 'channel') {
      const nameInp = document.getElementById('ch-name-input');
      const topicInp = document.getElementById('ch-topic-input');
      if (nameInp) state.modal.draftName = nameInp.value;
      if (topicInp) state.modal.draftTopic = topicInp.value;
      state.modal.draftPerms[chDraftPermBtn.dataset.chDraftPerm] = chDraftPermBtn.dataset.permLevel;
      state.modal.draftPrivate = Object.entries(state.modal.draftPerms).some(([rId, lvl]) => rId !== 'owner' && lvl === 'none');
      renderModal();
      return;
    }

    // Permissions Modal Triggers
    const permBtn = target.closest('[data-open-perms]');
    if (permBtn) {
      e.stopPropagation();
      openPermissionsModal({
        kind: permBtn.dataset.openPerms,
        spaceId: permBtn.dataset.spaceId,
        folderId: permBtn.dataset.folderId,
        branchId: permBtn.dataset.branchId,
        taskId: permBtn.dataset.taskId,
        channelId: permBtn.dataset.channelId
      });
      return;
    }
    if (target.closest('#branch-perms-btn')) {
      const loc = findBranchLocation(state.activeBranchId);
      openPermissionsModal({ kind: 'branch', spaceId: loc.space.id, folderId: loc.folder ? loc.folder.id : null, branchId: loc.branch.id });
      return;
    }

    // RBAC Modal Controls (Roles / Users Tabs + Granular Discord Channel Matrix)
    const rbacTabBtn = target.closest('[data-rbac-tab]');
    if (rbacTabBtn && state.modal && state.modal.type === 'permissions') {
      state.modal.rbacTab = rbacTabBtn.dataset.rbacTab;
      if (state.modal.rbacTab === 'roles') state.modal.selectedEntityId = 'moderator';
      else state.modal.selectedEntityId = null;
      renderModal();
      return;
    }
    const rbacPickBtn = target.closest('[data-rbac-pick-entity]');
    if (rbacPickBtn && state.modal && state.modal.type === 'permissions') {
      state.modal.selectedEntityId = rbacPickBtn.dataset.rbacPickEntity;
      renderModal();
      return;
    }
    if (target.closest('#add-discord-user-override-btn') && state.modal && state.modal.type === 'permissions') {
      const sel = document.getElementById('discord-add-user-select');
      const resolved = resolvePermissionTarget(state.modal.target);
      if (resolved && resolved.entity && sel && sel.value) {
        resolved.entity.discordUserOverrides = resolved.entity.discordUserOverrides || [];
        if (!resolved.entity.discordUserOverrides.some((o) => o.userId === sel.value)) {
          resolved.entity.discordUserOverrides.push({ userId: sel.value, perms: {} });
        }
        state.modal.selectedEntityId = sel.value;
        renderModal();
        renderAll();
      }
      return;
    }
    const remDiscordUserBtn = target.closest('[data-remove-discord-user-override]');
    if (remDiscordUserBtn && state.modal && state.modal.type === 'permissions') {
      const resolved = resolvePermissionTarget(state.modal.target);
      if (resolved && resolved.entity) {
        const uid = remDiscordUserBtn.dataset.removeDiscordUserOverride;
        resolved.entity.discordUserOverrides = (resolved.entity.discordUserOverrides || []).filter((o) => o.userId !== uid);
        if (state.modal.selectedEntityId === uid) state.modal.selectedEntityId = null;
        renderModal();
        renderAll();
      }
      return;
    }
    const setDiscordPermBtn = target.closest('[data-set-discord-perm]');
    if (setDiscordPermBtn && state.modal && state.modal.type === 'permissions') {
      const permId = setDiscordPermBtn.dataset.setDiscordPerm;
      const rawVal = setDiscordPermBtn.dataset.permVal;
      const resolved = resolvePermissionTarget(state.modal.target);
      const entId = state.modal.selectedEntityId;
      if (resolved && resolved.entity && entId) {
        if (state.modal.rbacTab === 'roles') {
          resolved.entity.discordPerms = resolved.entity.discordPerms || {};
          resolved.entity.discordPerms[entId] = resolved.entity.discordPerms[entId] || {};
          resolved.entity.discordPerms[entId][permId] = rawVal === 'true';
          syncChannelAccessFromDiscordPerms(resolved.entity);
        } else {
          resolved.entity.discordUserOverrides = resolved.entity.discordUserOverrides || [];
          let ov = resolved.entity.discordUserOverrides.find((o) => o.userId === entId);
          if (!ov) { ov = { userId: entId, perms: {} }; resolved.entity.discordUserOverrides.push(ov); }
          ov.perms = ov.perms || {};
          if (rawVal === 'inherit') delete ov.perms[permId];
          else ov.perms[permId] = rawVal === 'true';
        }
        renderModal();
        renderAll();
      }
      return;
    }

    if (target.closest('#toggle-private-lock-btn') && state.modal && state.modal.type === 'permissions') {
      const resolved = resolvePermissionTarget(state.modal.target);
      if (resolved && resolved.entity) {
        const isPrivate = Object.entries(resolved.entity.permissions).some(([rId, lvl]) => rId !== 'owner' && lvl === 'none');
        const nextLevel = isPrivate ? 'view' : 'none';
        for (const r of state.roles) {
          if (!r.isOwner && (isPrivate ? resolved.entity.permissions[r.id] === 'none' : r.id !== 'coder')) resolved.entity.permissions[r.id] = nextLevel;
        }
        if (state.modal.target.kind === 'channel') {
          resolved.entity.isPrivate = !isPrivate;
        }
        renderModal();
        renderAll();
      }
      return;
    }
    const setRolePermBtn = target.closest('[data-set-role-perm]');
    if (setRolePermBtn && state.modal && state.modal.type === 'permissions') {
      const roleId = setRolePermBtn.dataset.setRolePerm;
      const level = setRolePermBtn.dataset.permLevel;
      const resolved = resolvePermissionTarget(state.modal.target);
      if (resolved && resolved.entity) {
        const prevLevel = resolved.entity.permissions[roleId];
        resolved.entity.permissions[roleId] = level;
        if (state.modal.target.kind === 'channel') {
          resolved.entity.isPrivate = Object.entries(resolved.entity.permissions).some(([rId, lvl]) => rId !== 'owner' && lvl === 'none');
        }
        if (state.modal.target.kind === 'space') {
          for (const dl of resolved.entity.lists || []) {
            if (level === 'none' || dl.permissions[roleId] === prevLevel || dl.permissions[roleId] === 'none') dl.permissions[roleId] = level;
          }
          for (const fl of resolved.entity.folders || []) {
            if (level === 'none' || fl.permissions[roleId] === prevLevel || fl.permissions[roleId] === 'none') fl.permissions[roleId] = level;
            for (const br of getFolderLists(fl)) {
              if (level === 'none' || br.permissions[roleId] === prevLevel || br.permissions[roleId] === 'none') br.permissions[roleId] = level;
            }
          }
        }
        if (state.modal.target.kind === 'folder') {
          for (const br of getFolderLists(resolved.entity)) {
            if (level === 'none' || br.permissions[roleId] === prevLevel || br.permissions[roleId] === 'none') br.permissions[roleId] = level;
          }
        }
        renderModal();
        renderAll();
        showToast(`${getRole(roleId).name}: ${ACCESS_LABELS[level]}`, 'info');
      }
      return;
    }
    const setUserPermBtn = target.closest('[data-set-user-perm]');
    if (setUserPermBtn && state.modal && state.modal.type === 'permissions') {
      const resolved = resolvePermissionTarget(state.modal.target);
      if (resolved && resolved.entity) {
        const ov = (resolved.entity.userOverrides || []).find((o) => o.userId === setUserPermBtn.dataset.setUserPerm);
        if (ov) ov.access = setUserPermBtn.dataset.permLevel;
        renderModal();
        renderAll();
      }
      return;
    }
    const remUserBtn = target.closest('[data-remove-user-perm]');
    if (remUserBtn && state.modal && state.modal.type === 'permissions') {
      const resolved = resolvePermissionTarget(state.modal.target);
      if (resolved && resolved.entity) {
        resolved.entity.userOverrides = (resolved.entity.userOverrides || []).filter((o) => o.userId !== remUserBtn.dataset.removeUserPerm);
        renderModal();
        renderAll();
      }
      return;
    }
    if (target.closest('#add-override-btn') && state.modal && state.modal.type === 'permissions') {
      const userSel = document.getElementById('override-user-select');
      const levelSel = document.getElementById('override-level-select');
      const resolved = resolvePermissionTarget(state.modal.target);
      if (resolved && resolved.entity && userSel && levelSel) {
        resolved.entity.userOverrides = resolved.entity.userOverrides || [];
        resolved.entity.userOverrides.push({ userId: userSel.value, access: levelSel.value });
        renderModal();
        renderAll();
      }
      return;
    }

    // Sidebar Accordion Space & Folder Toggles
    const spaceToggle = target.closest('[data-toggle-space]');
    if (spaceToggle && !target.closest('.space-row-actions')) {
      const spId = spaceToggle.dataset.toggleSpace;
      state.expandedSpaceId = state.expandedSpaceId === spId ? null : spId;
      renderSidebar();
      return;
    }
    const folderToggle = target.closest('[data-toggle-folder]');
    if (folderToggle && !target.closest('[data-open-perms]') && !target.closest('.space-row-actions')) {
      const flId = folderToggle.dataset.toggleFolder;
      if (state.collapsedFolders.has(flId)) state.collapsedFolders.delete(flId);
      else state.collapsedFolders.add(flId);
      renderSidebar();
      return;
    }
    const branchEl = target.closest('[data-branch-id]');
    if (branchEl && !target.closest('[data-open-perms]')) {
      if (branchEl.closest('#cu-global-rail')) {
        state.spacesPanelOpen = false;
        saveSpacesPanelPreference(false);
      }
      if (branchEl.closest('#ai-split-workspace')) exitFullscreenAiForCanvasNav();
      selectBranch(branchEl.dataset.branchId);
      return;
    }

    if (target.closest('[data-jump-accessible]')) {
      const srv = getActiveServer();
      for (const sp of srv.spaces || []) {
        for (const dl of sp.lists || []) {
          if (getBranchEffectiveAccess({ space: sp, folder: null, branch: dl }, state.activeRoleId) !== 'none') { selectBranch(dl.id); return; }
        }
        for (const fl of sp.folders || []) {
          for (const br of getFolderLists(fl)) {
            if (getBranchEffectiveAccess({ space: sp, folder: fl, branch: br }, state.activeRoleId) !== 'none') { selectBranch(br.id); return; }
          }
        }
      }
      return;
    }

    // View Modes, Subtasks Expand in List View, Filters, Approvals, Jump Links
    const subExpandBtn = target.closest('[data-toggle-list-subtasks]');
    if (subExpandBtn) {
      e.stopPropagation();
      const tid = subExpandBtn.dataset.toggleListSubtasks;
      if (state.expandedListTaskIds.has(tid)) state.expandedListTaskIds.delete(tid);
      else state.expandedListTaskIds.add(tid);
      renderMainCanvas();
      return;
    }
    const viewModeBtn = target.closest('[data-dev-view]');
    if (viewModeBtn) { state.devViewMode = viewModeBtn.dataset.devView; renderMainCanvas(); return; }
    const listGroupHdr = target.closest('[data-toggle-list-group]');
    if (listGroupHdr) {
      const sid = listGroupHdr.dataset.toggleListGroup;
      if (state.collapsedListGroups.has(sid)) state.collapsedListGroups.delete(sid);
      else state.collapsedListGroups.add(sid);
      renderMainCanvas();
      return;
    }
    const inlineAddBtn = target.closest('[data-inline-new-task]');
    if (inlineAddBtn) { openNewTaskModal(inlineAddBtn.dataset.inlineNewTask); return; }
    const devFilterBtn = target.closest('[data-dev-filter]');
    if (devFilterBtn) { state.devFilter = devFilterBtn.dataset.devFilter; renderMainCanvas(); return; }
    if (target.closest('#new-task-btn') || target.closest('#new-task-top-btn')) { openNewTaskModal('backlog'); return; }

    const approveBtn = target.closest('[data-approve-task]');
    if (approveBtn) { e.stopPropagation(); approveTask(approveBtn.dataset.approveTask); return; }
    const rejectBtn = target.closest('[data-reject-task]');
    if (rejectBtn) { e.stopPropagation(); rejectTask(rejectBtn.dataset.rejectTask); return; }

    const openKbBtn = target.closest('[data-open-kb]');
    if (openKbBtn) { e.stopPropagation(); if (openKbBtn.dataset.closeAfter) closeModal(); if (openKbBtn.closest('#ai-split-workspace')) exitFullscreenAiForCanvasNav(); openKbArticle(openKbBtn.dataset.openKb); return; }

    const jumpCodeBtn = target.closest('[data-jump-task-code]');
    if (jumpCodeBtn) {
      const srv = getActiveServer();
      const found = (srv.devTasks || []).find((t) => t.code === jumpCodeBtn.dataset.jumpTaskCode);
      if (found) {
        const sp = (srv.spaces || []).find((s) => s.id === found.spaceId);
        let brId = null;
        if (sp) {
          for (const fl of sp.folders || []) {
            for (const br of getFolderLists(fl)) {
              if (br.type === 'dev-board' && !br.filterTag) { brId = br.id; break; }
            }
            if (brId) break;
          }
        }
        if (brId) selectBranch(brId);
        openTaskDetailModal(found.id);
      }
      return;
    }

    const openTaskEl = target.closest('[data-open-task]');
    if (openTaskEl && !target.closest('[data-stop-card-click]')) { openTaskDetailModal(openTaskEl.dataset.openTask); return; }

    const aiTopicBtn = target.closest('[data-ai-topic]');
    if (aiTopicBtn) { state.aiTopicFilter = aiTopicBtn.dataset.aiTopic; renderMainCanvas(); return; }
    const aiModelFilterBtn = target.closest('[data-ai-model-filter]');
    if (aiModelFilterBtn) { state.aiModelFilter = aiModelFilterBtn.dataset.aiModelFilter; renderMainCanvas(); return; }
    const kbCatBtn = target.closest('[data-kb-cat]');
    if (kbCatBtn) { state.kbCategoryFilter = kbCatBtn.dataset.kbCat; renderMainCanvas(); return; }
    const selKbBtn = target.closest('[data-select-kb]');
    if (selKbBtn) { state.activeKbArticleId = selKbBtn.dataset.selectKb; renderMainCanvas(); return; }

    const rightTabBtn = target.closest('[data-right-tab]');
    if (rightTabBtn) { state.rightTab = rightTabBtn.dataset.rightTab; renderRightPanel(); return; }
    const scenBtn = target.closest('[data-run-scenario]');
    if (scenBtn) { runAgentScenario(scenBtn.dataset.runScenario); return; }

    const ghAiActionBtn = target.closest('[data-gh-ai-action]');
    if (ghAiActionBtn) {
      e.stopPropagation();
      const actionId = ghAiActionBtn.dataset.ghAiAction;
      let payload = {};
      try {
        if (ghAiActionBtn.dataset.ghAiPayload) payload = JSON.parse(ghAiActionBtn.dataset.ghAiPayload);
      } catch (_) {}
      const requiresApproval = ghAiActionBtn.dataset.ghAiRequiresApproval === '1';
      const isNavOnly = actionId === 'open_github_repo' || actionId === 'open_github_pr' || actionId === 'open_github_hub';
      if (!isNavOnly && !hasRolePerm(state.activeRoleId, 'githubAiBridge')) {
        showToast(`Нет права «Доступ ИИ-агентов к GitHub» для роли «${getRole(state.activeRoleId).name}»`, 'warning');
        return;
      }
      if (!isNavOnly && requiresApproval && !hasRolePerm(state.activeRoleId, 'approveAiTasks')) {
        showToast(`Требуется право «Одобрение задач от ИИ» для выполнения действия роли «${getRole(state.activeRoleId).name}»`, 'warning');
        return;
      }
      const ghBridge =
        (window.LaconioGitHub && window.LaconioGitHub.aiBridge) ||
        (window.LaconioGitHubCore && window.LaconioGitHubCore.aiBridge) ||
        null;
      if (!ghBridge || typeof ghBridge.executeAction !== 'function') {
        showToast('Модуль GitHub AI Bridge недоступен', 'warning');
        return;
      }
      const handleExecResult = (res) => {
        if (res && res.ok === false) {
          showToast(res.error || res.message || 'Не удалось выполнить действие GitHub', 'warning');
        } else if (res && res.message) {
          showToast(res.message, 'success');
        }
        refreshBadges();
        renderAll();
      };
      try {
        const execOut = ghBridge.executeAction(actionId, payload, buildLaconioContext());
        if (execOut && typeof execOut.then === 'function') {
          execOut.then(handleExecResult).catch((err) => {
            showToast(`Ошибка GitHub AI: ${(err && err.message) || err}`, 'warning');
          });
        } else {
          handleExecResult(execOut);
        }
      } catch (err) {
        showToast(`Ошибка GitHub AI: ${(err && err.message) || err}`, 'warning');
      }
      return;
    }
  });

  // Change listeners
  document.addEventListener('change', (e) => {
    if (
      e.target &&
      e.target.closest &&
      (e.target.closest('#laconio-auth-gate') ||
        e.target.closest('#laconio-server-vault-modal') ||
        e.target.closest('#laconio-ai-settings-root') ||
        e.target.closest('#laconio-ai-lightbox-root'))
    ) {
      return;
    }
    // Subtask Checkbox Toggle (works live in Obsidian Tree, Inspector, AND Task Detail Modal!)
    if (e.target.matches('[data-toggle-subtask]')) {
      if (isGraphStudioMounted() && e.target.closest('.obs-workspace')) return;
      const srv = getActiveServer();
      const t = (srv.devTasks || []).find((x) => x.id === e.target.dataset.parentTask);
      const st = t && (t.subtasks || []).find((s) => s.id === e.target.dataset.toggleSubtask);
      if (st) {
        st.done = e.target.checked;
        showToast(`${st.code}: ${st.done ? 'выполнена' : 'возвращена в работу'}`, 'info');
        if (state.specialView === 'obsidian-graph') renderObsidianGraphView(document.getElementById('canvas-content'));
        else renderMainCanvas();
        if (state.modal && state.modal.type === 'task-detail') renderModal();
      }
      return;
    }

    if (e.target.id === 'laconio-logo-file') {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (file) {
        (async () => {
          const norm = await normalizeUploadedImageFile(file, { maxSide: 512, compress: true, maxChars: 350000 });
          if (!norm.ok) {
            showToast(norm.reason || 'Не удалось загрузить логотип', 'warning');
            return;
          }
          const saveRes = await persistCustomLogo(norm.dataUrl);
          renderTopbar();
          if (saveRes.ok) {
            showToast('Логотип Hub Laconio сохранён', 'success');
          } else {
            showToast('Логотип показан, но браузер заблокировал сохранение в хранилище', 'warning');
          }
        })();
      }
      return;
    }

    if (e.target.id === 'workspace-snapshot-import-file') {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (file) {
        importWorkspaceProfileSnapshot(file);
      }
      return;
    }

    if ((e.target.id === 'sp-img-file-input' || e.target.id === 'cs-img-file-input') && state.modal && (state.modal.type === 'space' || state.modal.type === 'chat-space')) {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (file) {
        (async () => {
          const norm = await normalizeUploadedImageFile(file, { maxSide: 256, compress: true, maxChars: 180000 });
          if (!norm.ok) {
            showToast(norm.reason || 'Не удалось загрузить изображение', 'warning');
            return;
          }
          if (state.modal && (state.modal.type === 'space' || state.modal.type === 'chat-space')) {
            state.modal.draftImageUrl = norm.dataUrl;
            state.modal.draftIconTab = 'image';
            renderModal();
          }
        })();
      }
      return;
    }
    if ((e.target.id === 'prof-avatar-file' || e.target.id === 'prof-camera-native-file') && state.modal && state.modal.type === 'profile') {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (file) {
        captureActiveProfileModalTabDrafts();
        (async () => {
          const norm = await normalizeUploadedImageFile(file, { maxSide: 1024, compress: false });
          if (!norm.ok) {
            showToast(norm.reason || 'Не удалось загрузить файл аватара', 'warning');
            return;
          }
          if (!state.modal || state.modal.type !== 'profile') return;
          stopAvatarCameraStream();
          state.modal.cameraActive = false;
          state.modal.draftCropSrc = norm.dataUrl;
          state.modal.cropPanX = 0;
          state.modal.cropPanY = 0;
          state.modal.cropZoom = 1;
          state.modal.draftAvatarTab = 'image';
          state.modal.draftAvatarType = 'image';
          renderModal();
          initAvatarCropperLayout();
        })();
      }
      return;
    }
    if (e.target.matches('[data-toggle-role-perm]') && state.modal && (state.modal.type === 'roles-studio' || state.modal.type === 'chat-space')) {
      const r = getRole(state.modal.studioRoleId);
      if (r && !r.isOwner) {
        r.perms = r.perms || {};
        r.perms[e.target.dataset.toggleRolePerm] = e.target.checked;
        renderAll();
      }
      return;
    }
    if (e.target.id === 'role-default-ws' && state.modal && (state.modal.type === 'roles-studio' || state.modal.type === 'chat-space')) {
      const r = getRole(state.modal.studioRoleId);
      if (r && !r.isOwner) { r.defaultWorkspaceAccess = e.target.value; renderAll(); }
      return;
    }
    if ((e.target.id === 'role-hoist-chk' || e.target.id === 'role-mention-chk') && state.modal && (state.modal.type === 'roles-studio' || state.modal.type === 'chat-space')) {
      const r = getRole(state.modal.studioRoleId);
      if (r) {
        if (e.target.id === 'role-hoist-chk') r.hoist = e.target.checked;
        else r.mentionable = e.target.checked;
      }
      return;
    }
    if (e.target.id === 'audit-user-filter' && state.modal && state.modal.type === 'chat-space') {
      state.modal.auditUser = e.target.value;
      renderChatSpaceAuditListOnly();
      return;
    }
    if (e.target.id === 'audit-cat-filter' && state.modal && state.modal.type === 'chat-space') {
      state.modal.auditCategory = e.target.value;
      renderChatSpaceAuditListOnly();
      return;
    }
    if ((e.target.id === 'audit-date-from' || e.target.id === 'audit-date-to') && state.modal && state.modal.type === 'chat-space') {
      if (e.target.id === 'audit-date-from') state.modal.auditDateFrom = e.target.value;
      else state.modal.auditDateTo = e.target.value;
      state.modal.auditRange = 'all';
      renderChatSpaceAuditListOnly();
      return;
    }

    if (e.target.id === 'vs-auto-sens' && state.modal && state.modal.type === 'profile') {
      captureActiveProfileModalTabDrafts();
      state.userProfile.voiceSettings.autoSensitivity = e.target.checked;
      if (state.modal.draftVoice) state.modal.draftVoice.autoSensitivity = e.target.checked;
      state.modal.isDirty = true;
      renderModal();
      return;
    }
    if (e.target.id === 'cs-density' && state.modal && state.modal.type === 'profile') {
      captureActiveProfileModalTabDrafts();
      applyDisplayDensity(e.target.value);
      applyUserAppearanceAndLocale();
      markProfileModalDirty();
      renderMainCanvas();
      return;
    }
    if (
      state.modal &&
      state.modal.type === 'profile' &&
      e.target.closest &&
      e.target.closest('#profile-settings-form') &&
      !e.target.closest('#prof-security-vault-pane') &&
      e.target.id !== 'pref-lang-select' &&
      e.target.id !== 'pref-tz-select' &&
      e.target.id !== 'pref-notify-tz' &&
      e.target.id !== 'pref-date-format-select' &&
      e.target.name !== 'pref-week-start' &&
      e.target.name !== 'pref-time-format' &&
      e.target.id !== 'prof-avatar-file' &&
      e.target.id !== 'prof-camera-native-file'
    ) {
      markProfileModalDirty();
    }
    if (
      state.modal &&
      state.modal.type === 'profile' &&
      (e.target.id === 'pref-lang-select' ||
        e.target.id === 'pref-tz-select' ||
        e.target.id === 'pref-notify-tz' ||
        e.target.id === 'pref-date-format-select' ||
        e.target.name === 'pref-week-start' ||
        e.target.name === 'pref-time-format')
    ) {
      const uid = getCurrentSimUser().id;
      const cur = Object.assign({}, getActiveUserPrefs());
      if (e.target.id === 'pref-lang-select') cur.languageChoice = e.target.value;
      else if (e.target.id === 'pref-tz-select') cur.timezone = e.target.value;
      else if (e.target.id === 'pref-notify-tz') cur.notifyTimezoneChange = e.target.checked;
      else if (e.target.id === 'pref-date-format-select') cur.dateFormat = e.target.value;
      else if (e.target.name === 'pref-week-start') cur.weekStart = e.target.value;
      else if (e.target.name === 'pref-time-format') cur.timeFormat = e.target.value;
      const saved = saveUserRegionalPrefs(uid, cur);
      state.modal.draftAppearance = Object.assign({}, saved);
      applyUserAppearanceAndLocale(saved);
      const modalBody = document.querySelector('#modal-root .modal-body');
      const prevScroll = modalBody ? modalBody.scrollTop : 0;
      renderAll();
      renderModal();
      const modalBodyAfter = document.querySelector('#modal-root .modal-body');
      if (modalBodyAfter) modalBodyAfter.scrollTop = prevScroll;
      return;
    }
    if (e.target.id === 'show-locked-toggle') {
      state.showLockedItems = e.target.checked;
      if (!state.showLockedItems) {
        const srv = getActiveServer();
        const curCh = getActiveChannel(srv);
        if (curCh && getChannelAccess(curCh, state.activeRoleId) === 'none') {
          const fallback = getServerChannels(srv).find((c) => c.kind === 'text' && getChannelAccess(c, state.activeRoleId) !== 'none') || getServerChannels(srv).find((c) => getChannelAccess(c, state.activeRoleId) !== 'none');
          if (fallback) state.activeChannelId = fallback.id;
        }
      }
      renderAll();
      return;
    }

    if (e.target.matches('[data-user-hover-select]')) {
      syncUserSelectPreview(e.target);
      if (userHoverState.open && !userHoverState.pinned) {
        openUserHoverCard(e.target.value, null, e.target.getBoundingClientRect(), { pinned: false });
      }
      return;
    }

    if (e.target.matches('[data-task-status-change]')) {
      const srv = getActiveServer();
      const task = (srv.devTasks || []).find((t) => t.id === e.target.dataset.taskStatusChange);
      if (task) { task.status = e.target.value; showToast(`Статус ${task.code} обновлён`, 'info'); renderAll(); }
    }
  });

  document.addEventListener('focusin', (e) => {
    if (e.target && e.target.id === 'global-search-input' && !state.searchOpen) {
      const curVal = e.target.value || '';
      e.target.value = '';
      openQuickSearch(true, curVal || undefined);
    }
  });

  document.addEventListener('mouseover', (e) => {
    if (!state.searchOpen) return;
    const row = e.target && e.target.closest && e.target.closest('#qs-results-scroll .qs-item[data-qs-idx]');
    if (!row) return;
    const idx = Number(row.dataset.qsIdx);
    if (!Number.isNaN(idx) && idx !== state.searchActiveIndex) {
      state.searchActiveIndex = idx;
      const resultsEl = document.getElementById('qs-results-scroll');
      if (resultsEl) {
        resultsEl.querySelectorAll('.qs-item').forEach((el) => {
          const active = Number(el.dataset.qsIdx) === idx;
          el.classList.toggle('active', active);
          el.setAttribute('aria-selected', String(active));
        });
      }
    }
  });

  document.addEventListener('input', (e) => {
    if (
      e.target &&
      e.target.closest &&
      (e.target.closest('#laconio-auth-gate') ||
        e.target.closest('#laconio-footer-popout') ||
        e.target.closest('#laconio-quick-task-root') ||
        e.target.closest('#laconio-server-vault-modal') ||
        e.target.closest('#laconio-ai-settings-root') ||
        e.target.closest('#laconio-ai-lightbox-root'))
    ) {
      return;
    }
    if (e.target.id === 'invite-picker-search' && state.modal && state.modal.type === 'invite-user') {
      state.modal.search = e.target.value;
      const listEl = document.getElementById('invite-picker-list');
      if (listEl) {
        listEl.innerHTML = renderInvitePickerListHtml(state.modal.destinations || [], state.modal.search);
      }
      return;
    }
    if (e.target.id === 'qs-palette-input') {
      let val = e.target.value;
      if (!state.searchMode && (val.startsWith('#') || val.startsWith('@') || val.startsWith('>'))) {
        const prefix = val[0];
        state.searchMode = prefix;
        state.searchCategory = QS_MODE_META[prefix].cat;
        val = val.slice(1);
        e.target.value = val;
      }
      state.searchQuery = val;
      state.searchActiveIndex = 0;
      updateSearchPaletteContent();
      return;
    }
    if (e.target.id === 'global-search-input') {
      const val = e.target.value;
      e.target.value = '';
      openQuickSearch(true, val);
      return;
    }
    if (e.target.id === 'sp-emoji-search' && state.modal && (state.modal.type === 'space' || state.modal.type === 'chat-space' || state.modal.type === 'profile')) {
      state.modal.draftEmojiSearch = e.target.value;
      renderSpaceEmojiGridOnly();
      return;
    }
    if (e.target.id === 'prof-custom-color' && state.modal && state.modal.type === 'profile') {
      captureActiveProfileModalTabDrafts();
      state.modal.draftColor = e.target.value;
      renderModal();
      return;
    }
    if (e.target.id === 'prof-crop-zoom' && state.modal && state.modal.type === 'profile') {
      state.modal.cropZoom = Number(e.target.value) || 1;
      updateCropperDomOnly();
      return;
    }
    if (e.target.id === 'role-name-input' && state.modal && (state.modal.type === 'roles-studio' || state.modal.type === 'chat-space')) {
      const r = getRole(state.modal.studioRoleId);
      if (r && !r.isOwner && e.target.value.trim()) {
        r.name = e.target.value.trim();
        renderTopbar();
        const activeLeft = document.querySelector(`.role-studio-item[data-studio-pick-role="${r.id}"] .tree-label`);
        if (activeLeft) activeLeft.textContent = r.name;
      }
      return;
    }
    if (e.target.id === 'role-badge-input' && state.modal && (state.modal.type === 'roles-studio' || state.modal.type === 'chat-space')) {
      const r = getRole(state.modal.studioRoleId);
      if (r && !r.isOwner) { r.badge = e.target.value.trim().toUpperCase(); renderTopbar(); }
      return;
    }
    if (e.target.id === 'role-desc-input' && state.modal && (state.modal.type === 'roles-studio' || state.modal.type === 'chat-space')) {
      const r = getRole(state.modal.studioRoleId);
      if (r) r.description = e.target.value;
      return;
    }
    if (e.target.id === 'role-custom-color' && state.modal && (state.modal.type === 'roles-studio' || state.modal.type === 'chat-space')) {
      const r = getRole(state.modal.studioRoleId);
      if (r) { r.color = e.target.value; renderModal(); renderAll(); }
      return;
    }
    if (e.target.id === 'role-perm-search' && state.modal && (state.modal.type === 'roles-studio' || state.modal.type === 'chat-space')) {
      state.modal.studioPermSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderModal();
      const inp = document.getElementById('role-perm-search');
      if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
      return;
    }
    if (e.target.id === 'audit-search-input' && state.modal && state.modal.type === 'chat-space') {
      state.modal.auditSearch = e.target.value;
      renderChatSpaceAuditListOnly();
      return;
    }
    if (e.target.id === 'delete-cs-confirm-input' && state.modal && state.modal.type === 'chat-space') {
      state.modal.confirmDeleteText = e.target.value;
      const srv = getActiveServer();
      const cs = getChatSpaces(srv).find((s) => s.id === state.modal.chatSpaceId);
      const confirmBtn = document.getElementById('confirm-delete-cs-btn');
      if (confirmBtn && cs) confirmBtn.disabled = e.target.value.trim() !== cs.name;
      return;
    }
    if (e.target.id === 'cs-afk-timeout' && state.modal && state.modal.type === 'chat-space') {
      state.modal.draftAfkMin = Math.max(0, Number(e.target.value) || 0);
      return;
    }
    if (e.target.id === 'cs-custom-color' && state.modal && state.modal.type === 'chat-space') {
      state.modal.draftColor = e.target.value;
      const nInp = document.getElementById('cs-name-input');
      const dInp = document.getElementById('cs-desc-input');
      if (nInp) state.modal.draftName = nInp.value;
      if (dInp) state.modal.draftDesc = dInp.value;
      renderModal();
      return;
    }
    if (e.target.id === 'cs-letter-input' && state.modal && state.modal.type === 'chat-space') {
      state.modal.draftLetter = e.target.value || 'С';
      const prevBar = document.querySelector('.sp-preview-bar .cu-space-avatar');
      if (prevBar) prevBar.textContent = (state.modal.draftLetter || 'С').toUpperCase();
      return;
    }
    if (e.target.id === 'ch-dm-search-input') {
      state.chatDmSearch = e.target.value;
      const wrap = document.getElementById('ch-dm-list-wrap');
      if (wrap) wrap.innerHTML = renderDmSidebarListHtml();
      return;
    }
    if (e.target.id === 'obs-search-input' && !isGraphStudioMounted()) {
      state.obsSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderObsidianGraphView(document.getElementById('canvas-content'));
      const r = document.getElementById('obs-search-input');
      if (r) { r.focus(); r.setSelectionRange(pos, pos); }
      return;
    }
    if (e.target.id === 'sp-custom-color' && state.modal && state.modal.type === 'space') {
      state.modal.draftColor = e.target.value;
      const nameInp = document.getElementById('sp-name');
      const descInp = document.getElementById('sp-desc');
      if (nameInp) state.modal.draftName = nameInp.value;
      if (descInp) state.modal.draftDesc = descInp.value;
      renderModal();
      return;
    }
    if (e.target.id === 'pref-font-size-range' && state.modal && state.modal.type === 'profile') {
      const uid = getCurrentSimUser().id;
      const val = Number(e.target.value);
      const next = Object.assign({}, getActiveUserPrefs(), { fontSizePx: val });
      const saved = saveUserRegionalPrefs(uid, next);
      state.modal.draftAppearance = Object.assign({}, saved);
      applyUserAppearanceAndLocale(saved);
      e.target.style.setProperty('--slider-pct', `${Math.max(0, Math.min(100, ((val - 12) / 6) * 100)).toFixed(1)}%`);
      const valEl = document.getElementById('pref-font-size-val');
      if (valEl) valEl.textContent = `${next.fontSizePx}px`;
      document.querySelectorAll('[data-set-font-size]').forEach((btn) => {
        btn.classList.toggle('active', Math.abs(Number(btn.dataset.setFontSize) - next.fontSizePx) < 0.01);
      });
      return;
    }
    if (e.target.id === 'vs-input-vol') {
      const v = Number(e.target.value);
      state.userProfile.voiceSettings.inputVolume = v;
      if (state.modal && state.modal.draftVoice) state.modal.draftVoice.inputVolume = v;
      e.target.style.setProperty('--slider-pct', `${Math.max(0, Math.min(100, (v / 200) * 100)).toFixed(1)}%`);
      const lbl = document.getElementById('vs-input-vol-val');
      if (lbl) lbl.textContent = `${e.target.value}%`;
      markProfileModalDirty();
      return;
    }
    if (e.target.id === 'vs-output-vol') {
      const v = Number(e.target.value);
      state.userProfile.voiceSettings.outputVolume = v;
      if (state.modal && state.modal.draftVoice) state.modal.draftVoice.outputVolume = v;
      e.target.style.setProperty('--slider-pct', `${Math.max(0, Math.min(100, (v / 200) * 100)).toFixed(1)}%`);
      const lbl = document.getElementById('vs-output-vol-val');
      if (lbl) lbl.textContent = `${e.target.value}%`;
      markProfileModalDirty();
      return;
    }
    if (e.target.id === 'vs-ptt-delay') {
      const v = Number(e.target.value);
      state.userProfile.voiceSettings.pttDelayMs = v;
      if (state.modal && state.modal.draftVoice) state.modal.draftVoice.pttDelayMs = v;
      e.target.style.setProperty('--slider-pct', `${Math.max(0, Math.min(100, (v / 1000) * 100)).toFixed(1)}%`);
      const lbl = document.getElementById('vs-ptt-delay-val');
      if (lbl) lbl.textContent = `${e.target.value} мс`;
      markProfileModalDirty();
      return;
    }
    if (e.target.id === 'vs-sens-db') {
      const v = Number(e.target.value);
      state.userProfile.voiceSettings.sensitivityDb = v;
      if (state.modal && state.modal.draftVoice) state.modal.draftVoice.sensitivityDb = v;
      e.target.style.setProperty('--slider-pct', `${Math.max(0, Math.min(100, ((v + 100) / 100) * 100)).toFixed(1)}%`);
      const lbl = document.getElementById('vs-sens-db-val');
      if (lbl) lbl.textContent = `${e.target.value} dB`;
      markProfileModalDirty();
      return;
    }
    if (e.target.id === 'prof-name' && state.modal && state.modal.type === 'profile') {
      state.modal.draftDisplayName = e.target.value;
      const previewName = document.querySelector('#modal-root .dc-profile-display-name');
      if (previewName) previewName.textContent = e.target.value || 'Пользователь';
      markProfileModalDirty();
      return;
    }
    if (e.target.id === 'prof-username' && state.modal && state.modal.type === 'profile') {
      const val = e.target.value.trim();
      state.modal.draftUsername = val;
      const previewHandle = document.querySelector('#modal-root .dc-profile-username-sub');
      if (previewHandle) previewHandle.textContent = `@${val || 'user'}`;
      markProfileModalDirty();
      const curUser = getCurrentSimUser();
      const stEl = document.getElementById('prof-username-status');
      if (stEl) {
        if (!isUsernameValidFormat(val)) {
          stEl.className = 'username-status-line is-err';
          stEl.textContent = '✕ Латиница, цифры, . _ - (от 2 до 24 символов)';
        } else if (isUsernameTaken(val, curUser.id)) {
          stEl.className = 'username-status-line is-err';
          stEl.textContent = `✕ Юзернейм @${val} уже занят`;
        } else {
          stEl.className = 'username-status-line is-ok';
          stEl.textContent = `✓ @${val} свободен`;
        }
      }
      return;
    }
    if (e.target.id === 'main-chat-input' || e.target.id === 'panel-chat-input') {
      updateMentionAutocomplete(e.target);
      return;
    }
    if (e.target.id === 'sp-letter-input' && state.modal && state.modal.type === 'space') {
      state.modal.draftLetter = e.target.value || 'S';
      const prevBar = document.querySelector('.sp-preview-bar .cu-space-avatar');
      if (prevBar) prevBar.textContent = (state.modal.draftLetter || 'S').toUpperCase();
    }
  });

  // Form Submissions
  document.addEventListener('submit', (e) => {
    if (
      e.target &&
      e.target.closest &&
      (e.target.closest('#laconio-auth-gate') ||
        e.target.closest('#laconio-footer-popout') ||
        e.target.closest('#laconio-quick-task-root') ||
        e.target.closest('#laconio-server-vault-modal') ||
        e.target.closest('#laconio-ai-settings-root') ||
        e.target.closest('#laconio-ai-lightbox-root'))
    ) {
      return;
    }
    if (e.target.id === 'ag-google-auth-form') {
      e.preventDefault();
      const emailInp = document.getElementById('ag-google-email-input');
      if (emailInp && emailInp.value.trim()) state.userProfile.email = emailInp.value.trim();
      state.googleAuthLoading = true;
      renderRightPanel();
      setTimeout(() => {
        state.googleAuthLoading = false;
        state.userProfile.googleVerified = true;
        persistProfileState({ markCustomized: true });
        showToast(`Google-почта ${state.userProfile.email} подтверждена — Antigravity Widget открыт`, 'success');
        renderRightPanel();
      }, 600);
      return;
    }

    if (e.target.id === 'register-user-form') {
      e.preventDefault();
      const nameVal = (document.getElementById('reg-name').value || '').trim() || 'Новый пользователь';
      const roleId = document.getElementById('reg-role').value || 'coder';
      const switchNow = Boolean(document.getElementById('reg-switch-now').checked);
      const handle = getNextFreeUsername(state.users);
      const colors = ['#7b68ee', '#3b82f6', '#10b981', '#ec4899', '#f59e0b', '#06b6d4'];
      const newUser = {
        id: `u-reg-${Date.now()}`,
        name: nameVal,
        username: handle,
        initials: computeInitials(nameVal),
        roleId,
        status: 'online',
        title: `Зарегистрирован как @${handle}`,
        isAI: false,
        avatarColor: colors[state.users.length % colors.length],
        _registered: true
      };
      state.users.push(newUser);
      // Automatically capture system regional & appearance defaults for the newly registered user
      const newUserDefaults = saveUserRegionalPrefs(newUser.id, getDefaultRegionalPrefs());
      if (switchNow) {
        state.activeUserId = newUser.id;
        state.activeRoleId = roleId;
        applyUserAppearanceAndLocale(newUserDefaults);
      }
      persistProfileState({ markCustomized: false });
      closeModal();
      renderAll();
      showToast(`Зарегистрирован ${newUser.name} (@${newUser.username})`, 'success');
      return;
    }

    if (e.target.id === 'channel-nickname-form') {
      e.preventDefault();
      const srv = getActiveServer();
      const uid = e.target.dataset.nickUserId;
      const cid = e.target.dataset.nickChannelId;
      const found = findAnyChannel(srv, cid);
      const inp = document.getElementById('ch-nick-input');
      if (found && found.channel && inp) {
        const val = inp.value.trim();
        found.channel.memberNicknames = found.channel.memberNicknames || {};
        if (val) {
          found.channel.memberNicknames[uid] = val;
          appendChatAuditLog(found.chatSpace, 'voice', `#${found.channel.name}`, 'Смена ника в канале', `Участнику ${getUser(uid).name} установлен ник «${val}» в канале #${found.channel.name}.`);
          showToast(`Ник в канале #${found.channel.name}: «${val}»`, 'success');
        } else {
          delete found.channel.memberNicknames[uid];
          appendChatAuditLog(found.chatSpace, 'voice', `#${found.channel.name}`, 'Сброс ника в канале', `Участнику ${getUser(uid).name} сброшен локальный ник в канале #${found.channel.name}.`);
          showToast('Локальный ник сброшен на основной', 'info');
        }
        persistProfileState({ markCustomized: false });
        renderModal();
        renderAll();
      }
      return;
    }

    if (e.target.id === 'profile-settings-form') {
      e.preventDefault();
      if (e.submitter && e.submitter.closest && e.submitter.closest('#prof-security-vault-pane')) return;
      if (!state.modal || state.modal.type !== 'profile') return;
      captureActiveProfileModalTabDrafts({ bakeCrop: true });
      const m = state.modal;
      const curUser = getCurrentSimUser();
      const nameVal = String(m.draftDisplayName !== undefined ? m.draftDisplayName : curUser.name || '').trim();
      const unameVal = String(m.draftUsername !== undefined ? m.draftUsername : curUser.username || '').trim();

      if (!isUsernameValidFormat(unameVal)) {
        m.activeTab = 'profile';
        renderModal();
        showToast('Некорректный @юзернейм (2–24 символа: латиница, цифры, . _ -)', 'warning');
        return;
      }
      if (isUsernameTaken(unameVal, curUser.id)) {
        m.activeTab = 'profile';
        renderModal();
        showToast(`Юзернейм @${unameVal} уже занят`, 'warning');
        return;
      }

      const finalAvType = m.draftAvatarType || 'initials';
      const finalAvColor = m.draftColor || curUser.avatarColor || state.userProfile.avatarColor;
      const finalAvEmojiChar = m.draftEmojiChar || '';
      const finalAvEmojiImage = m.draftEmojiImage || '';
      const finalAvImgUrl = finalAvType === 'image' && isValidAvatarImageUrl(m.draftImageUrl) ? m.draftImageUrl : '';

      if (curUser.id === 'u-alexey') {
        if (nameVal) {
          state.userProfile.name = nameVal;
          state.userProfile.initials = computeInitials(nameVal);
        }
        if (unameVal) state.userProfile.username = unameVal;
        state.userProfile.avatarColor = finalAvColor;
        state.userProfile.avatarType = finalAvType;
        state.userProfile.avatarEmojiChar = finalAvEmojiChar;
        state.userProfile.avatarEmojiImage = finalAvEmojiImage;
        state.userProfile.avatarImageUrl = finalAvImgUrl;
        if (m.draftStatus) state.userProfile.status = m.draftStatus;
        syncPrimaryUserRecord();
      } else {
        const uRec = state.users.find((u) => u.id === curUser.id);
        if (uRec) {
          if (nameVal) {
            uRec.name = nameVal;
            uRec.initials = computeInitials(nameVal);
          }
          if (unameVal) uRec.username = unameVal;
          if (m.draftStatus) uRec.status = m.draftStatus;
          uRec.avatarColor = finalAvColor;
          uRec.avatarType = finalAvType;
          uRec.avatarEmojiChar = finalAvEmojiChar;
          uRec.avatarEmojiImage = finalAvEmojiImage;
          uRec.avatarImageUrl = finalAvImgUrl;
          state._editedUserIds = state._editedUserIds || new Set();
          state._editedUserIds.add(curUser.id);
        }
      }

      if (m.themeChangedExplicitly && (m.draftTheme === 'light' || m.draftTheme === 'dark')) {
        state.theme = m.draftTheme;
        saveThemePreference(state.theme);
      }
      if (m.draftDefaultModelId) {
        state.userProfile.defaultModelId = m.draftDefaultModelId;
        state.activeModelId = m.draftDefaultModelId;
        const mObj = state.aiModelsFlat.find((x) => x.id === m.draftDefaultModelId);
        if (mObj) {
          state.activeEffort = mObj.defaultEffort;
          state.userProfile.defaultEffort = mObj.defaultEffort;
        }
      }
      if (m.draftPrefAi !== undefined) state.userProfile.prefs.notifyAiApproval = Boolean(m.draftPrefAi);
      if (m.draftPrefSound !== undefined) state.userProfile.prefs.notifyChatSound = Boolean(m.draftPrefSound);
      if (m.draftPrefCompact !== undefined) state.userProfile.prefs.compactCards = Boolean(m.draftPrefCompact);

      if (m.draftVoice && typeof m.draftVoice === 'object') {
        Object.assign(state.userProfile.voiceSettings, m.draftVoice);
      }
      if (m.draftChat && typeof m.draftChat === 'object') {
        Object.assign(state.userProfile.chatSettings, m.draftChat);
      }
      if (m.draftAppearance && typeof m.draftAppearance === 'object') {
        const savedReg = saveUserRegionalPrefs(curUser.id, m.draftAppearance);
        applyUserAppearanceAndLocale(savedReg);
      }

      (async () => {
        const saveRes = await persistProfileState({ markCustomized: true });
        if (curUser.id === 'u-alexey' && window.LaconioAuth && typeof window.LaconioAuth.updateActiveAccountProfile === 'function') {
          window.LaconioAuth.updateActiveAccountProfile({
            name: state.userProfile.name,
            username: state.userProfile.username,
            email: state.userProfile.email,
            title: state.userProfile.title,
            status: state.userProfile.status,
            initials: state.userProfile.initials,
            avatarType: state.userProfile.avatarType,
            avatarColor: state.userProfile.avatarColor,
            avatarEmojiChar: state.userProfile.avatarEmojiChar,
            avatarEmojiImage: state.userProfile.avatarEmojiImage,
            avatarImageUrl: state.userProfile.avatarImageUrl,
            googleVerified: Boolean(state.userProfile.googleVerified)
          });
        }
        closeModal();
        renderAll();
        if (saveRes.ok) {
          showToast('Профиль и настройки сохранены', 'success');
        } else {
          showToast('Настройки применены, но браузер ограничил локальное сохранение', 'warning');
        }
      })();
      return;
    }

    if (e.target.id === 'space-editor-form') {
      e.preventDefault();
      const srv = getActiveServer();
      const m = state.modal;
      const name = document.getElementById('sp-name').value.trim();
      const desc = document.getElementById('sp-desc').value.trim();
      if (!name) return;

      const color = m.draftColor || '#7b68ee';
      const iconType =
        m.draftIconTab === 'image' && m.draftImageUrl
          ? 'image'
          : m.draftIconTab === 'emoji'
          ? 'emoji'
          : m.draftIconTab === 'letter'
          ? 'letter'
          : 'icon';
      const iconValue = m.draftIconValue || 'lightbulb';
      const emojiChar = m.draftEmojiChar || '🔥';
      const emojiImage = m.draftEmojiImage || '1f525.png';
      const shortLetter = (m.draftLetter || name[0]).toUpperCase();
      const imageDataUrl = m.draftImageUrl || null;
      const perms = Object.assign({ owner: 'edit' }, m.draftPerms);

      if (m.spaceId) {
        const sp = (srv.spaces || []).find((s) => s.id === m.spaceId);
        if (sp) {
          sp.name = name;
          sp.description = desc;
          sp.color = color;
          sp.iconType = iconType;
          sp.iconValue = iconValue;
          sp.emojiChar = emojiChar;
          sp.emojiImage = emojiImage;
          sp.shortLetter = shortLetter;
          sp.imageDataUrl = imageDataUrl;
          sp.permissions = perms;
          for (const dl of sp.lists || []) {
            for (const r of state.roles) {
              if (!r.isOwner && perms[r.id] === 'none') dl.permissions[r.id] = 'none';
            }
          }
          for (const fl of sp.folders || []) {
            for (const r of state.roles) {
              if (!r.isOwner && perms[r.id] === 'none') {
                fl.permissions[r.id] = 'none';
                for (const br of getFolderLists(fl)) br.permissions[r.id] = 'none';
              }
            }
          }
        }
        persistProfileState({ markCustomized: false });
        closeModal();
        renderAll();
        showToast(`Пространство «${name}» обновлено`, 'success');
      } else {
        const spId = `sp-${Date.now()}`;
        const flId = `fl-${Date.now()}`;
        const brId = `br-${Date.now()}`;
        const initBranchName = ((document.getElementById('sp-init-branch') || {}).value || '').trim() || 'Борда задач';

        srv.spaces.push({
          id: spId,
          name,
          shortLetter,
          color,
          iconType,
          iconValue,
          emojiChar,
          emojiImage,
          imageDataUrl,
          icon: iconValue,
          description: desc,
          permissions: perms,
          userOverrides: [],
          lists: [],
          folders: [
            {
              id: flId,
              name: 'Основное',
              permissions: Object.assign({}, perms),
              userOverrides: [],
              lists: [
                {
                  id: brId,
                  name: initBranchName,
                  type: 'dev-board',
                  icon: 'square-check',
                  spaceFilter: spId,
                  description: desc || `Рабочая борда пространства «${name}».`,
                  permissions: Object.assign({}, perms),
                  userOverrides: []
                }
              ]
            }
          ]
        });
        persistProfileState({ markCustomized: false });
        closeModal();
        selectBranch(brId);
        showToast(`Пространство «${name}» создано`, 'success');
      }
      return;
    }

    if (e.target.id === 'new-server-form') {
      e.preventDefault();
      const formEl = e.target;
      const nameInp = document.getElementById('ns-name');
      const hostInp = document.getElementById('ns-host');
      const repoInp = document.getElementById('ns-repo');
      const name = nameInp ? nameInp.value.trim() : '';
      const hostRaw = hostInp ? hostInp.value.trim() : '';
      const repoRaw = repoInp ? repoInp.value.trim() : '';
      const color = state.modal.draftColor || '#3b82f6';

      const vaultApi = window.LaconioServerVault;
      const selectedBackup =
        vaultApi && typeof vaultApi.getSelectedNewServerBackup === 'function'
          ? vaultApi.getSelectedNewServerBackup(formEl)
          : null;

      if (
        selectedBackup &&
        (typeof selectedBackup === 'string' || selectedBackup.backupId || selectedBackup.importedSnapshot) &&
        typeof vaultApi.restoreBackupAsNewServer === 'function'
      ) {
        const sourceArg =
          typeof selectedBackup === 'string'
            ? selectedBackup
            : selectedBackup.importedSnapshot || selectedBackup.backupId;
        const overrides = {
          name: name || undefined,
          host: hostRaw || undefined,
          repo: repoRaw || undefined,
          color: color || undefined
        };
        const submitBtn = formEl.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.disabled = true;
        (async () => {
          try {
            const restored = await vaultApi.restoreBackupAsNewServer(sourceArg, overrides, buildServerVaultContext());
            if (restored) {
              closeModal();
              if (restored.id && state.servers.some((s) => s.id === restored.id)) {
                switchServer(restored.id);
              } else {
                renderAll();
              }
            }
          } catch (err) {
            console.error('[Hub Laconio] Failed to restore backup as new server:', err);
            showToast('Не удалось восстановить сервер из резервной копии', 'warning');
          } finally {
            if (submitBtn) submitBtn.disabled = false;
          }
        })();
        return;
      }

      if (!name) {
        if (nameInp) nameInp.focus();
        showToast('Введите название сервера', 'warning');
        return;
      }
      const host = hostRaw || 'localhost:25568';
      const repo = repoRaw || 'laconio-new (main)';

      const shortName = name.split('(')[0].trim();
      const id = `srv-${Date.now()}`;
      const spDev = `${id}-dev`;
      const spKb = `${id}-kb`;
      const brBoard = `${id}-board`;
      const brAi = `${id}-ai`;
      const brChat = `${id}-chat`;
      const brKb = `${id}-doc`;
      const artId = `${id}-art-1`;

      const newSrv = initServerRuntime({
        id,
        name,
        shortName,
        badge: 'Новый',
        color,
        serverStatus: { host, repo, playersOnline: 0, maxPlayers: 100, tps: 20.0, mcpConnected: true, syncState: 'Repo Synced • MCP Active' },
        spaces: [
          {
            id: spDev,
            name: 'Разработка сервера',
            shortLetter: shortName[0].toUpperCase(),
            color,
            iconType: 'icon',
            iconValue: 'code',
            icon: 'code',
            permissions: { owner: 'edit', partner: 'comment', coder: 'edit', designer: 'view', moderator: 'none' },
            userOverrides: [],
            folders: [
              {
                id: `${id}-f1`,
                name: 'Задачи и ИИ',
                permissions: { owner: 'edit', partner: 'comment', coder: 'edit', designer: 'view', moderator: 'none' },
                userOverrides: [],
                branches: [
                  { id: brBoard, name: 'Задачи', type: 'dev-board', icon: 'square-check', spaceFilter: spDev, permissions: { owner: 'edit', partner: 'comment', coder: 'edit', designer: 'view', moderator: 'none' }, userOverrides: [] },
                  { id: brAi, name: 'ИИ-Агент', type: 'ai-board', icon: 'sparkles', permissions: { owner: 'edit', partner: 'view', coder: 'edit', designer: 'none', moderator: 'none' }, userOverrides: [] },
                  { id: brChat, name: 'Чат проекта', type: 'chat', icon: 'message', permissions: { owner: 'edit', partner: 'edit', coder: 'edit', designer: 'comment', moderator: 'comment' }, userOverrides: [] }
                ]
              }
            ]
          },
          {
            id: spKb,
            name: 'База знаний проекта',
            shortLetter: 'Б',
            color: '#10b981',
            iconType: 'icon',
            iconValue: 'book',
            icon: 'book',
            permissions: { owner: 'edit', partner: 'edit', coder: 'edit', designer: 'comment', moderator: 'view' },
            userOverrides: [],
            folders: [
              {
                id: `${id}-f2`,
                name: 'Документация',
                permissions: { owner: 'edit', partner: 'edit', coder: 'edit', designer: 'comment', moderator: 'view' },
                userOverrides: [],
                branches: [{ id: brKb, name: 'Стартовая спецификация', type: 'kb', articleId: artId, icon: 'book', permissions: { owner: 'edit', partner: 'edit', coder: 'edit', designer: 'comment', moderator: 'view' }, userOverrides: [] }]
              }
            ]
          }
        ],
        devTasks: [{ id: `${id}-t1`, code: 'NEW-101', title: `Настроить MCP-мост для ${shortName}`, description: `Подключение ${repo} (${host}).`, status: 'backlog', priority: 'high', branchId: brBoard, spaceId: spDev, source: 'mcp', assigneeId: 'u-ivan', aiProposal: null, permissions: { owner: 'edit', partner: 'comment', coder: 'edit', designer: 'view', moderator: 'none' }, userOverrides: [], tags: ['старт'], comments: [], linkedKbIds: [artId], subtasks: [] }],
        aiTasks: [{ id: `${id}-ai1`, code: 'AI-101', topic: 'Синхронизация БЗ', title: `Инициализация Базы знаний для ${shortName}`, agentModel: 'Gemini 4 Neon', status: 'completed', duration: '5 сек', repoCommit: 'init001', kbUpdatedTitle: `Стартовая спецификация ${shortName}`, summary: 'Создана изолированная структура проекта.', linkedDevTaskCode: 'NEW-101' }],
        futureConcepts: [],
        obsidianLinks: [],
        knowledgeBase: {
          categories: [{ id: 'mechanics', name: 'Механики сервера', icon: 'cog' }],
          articles: [{ id: artId, categoryId: 'mechanics', title: `Стартовая спецификация ${shortName}`, updatedAt: 'Только что', updatedBy: state.userProfile.name, repoPath: `${repo}/config.yml`, summary: `Изолированная база знаний для ${name}.`, sections: [], aiContextLinks: [], autoUpdateHistory: [{ commit: 'init001', agentModel: 'Gemini 4 Neon', date: 'Только что', summary: 'Создана стартовая страница.' }] }]
        },
        teamChat: [{ id: `${id}-m1`, channelId: brChat, authorId: 'gemini-agent', time: 'Только что', modelTag: 'Gemini', text: `Изолированный проект **${name}** подключён к Hub Laconio (\`${host}\`).`, linkedTaskCode: 'NEW-101', linkedKbId: artId }],
        chatChannels: [
          {
            id: `${id}-v-general`,
            name: 'Общий штаб',
            kind: 'voice',
            category: 'Голосовые',
            topic: `Голосовой созвон команды ${shortName}`,
            isPrivate: false,
            permissions: { owner: 'edit', partner: 'edit', coder: 'edit', designer: 'comment', moderator: 'comment' },
            userOverrides: [],
            activeVoiceUserIds: [],
            messages: [{ id: `${id}-vm1`, authorId: 'gemini-agent', time: 'Только что', modelTag: 'Gemini', text: `Голосовая комната **Общий штаб** готова для ${name}.` }]
          },
          {
            id: `${id}-ch-general`,
            name: 'общий-чат',
            kind: 'text',
            category: 'Текстовые',
            topic: `Командный чат сервера ${shortName}`,
            isPrivate: false,
            permissions: { owner: 'edit', partner: 'edit', coder: 'edit', designer: 'comment', moderator: 'comment' },
            userOverrides: [],
            activeVoiceUserIds: [],
            messages: [{ id: `${id}-m1`, authorId: 'gemini-agent', time: 'Только что', modelTag: 'Gemini', text: `Изолированный проект **${name}** подключён к Hub Laconio (\`${host}\`).`, linkedTaskCode: 'NEW-101', linkedKbId: artId }]
          }
        ],
        agentDemoScenarios: []
      });

      state.servers.push(newSrv);
      closeModal();
      switchServer(newSrv.id);
      return;
    }

    if (e.target.id === 'new-folder-form') {
      e.preventDefault();
      const srv = getActiveServer();
      const name = document.getElementById('nf-name').value.trim();
      const firstListName = (document.getElementById('nf-first-list').value || '').trim() || 'Задачи папки';
      if (!name) return;
      const sp = (srv.spaces || []).find((s) => s.id === state.modal.spaceId);
      if (sp) {
        sp.folders = sp.folders || [];
        const flId = `fl-${Date.now()}`;
        const brId = `list-${Date.now()}`;
        sp.folders.push({
          id: flId,
          name,
          permissions: Object.assign({}, sp.permissions),
          userOverrides: [],
          lists: [
            {
              id: brId,
              name: firstListName,
              type: 'dev-board',
              icon: 'square-check',
              spaceFilter: sp.id,
              permissions: Object.assign({}, sp.permissions),
              userOverrides: []
            }
          ]
        });
        closeModal();
        selectBranch(brId);
        showToast(`Папка «${name}» создана`, 'success');
      }
      return;
    }

    if (e.target.id === 'new-branch-form') {
      e.preventDefault();
      const srv = getActiveServer();
      const name = document.getElementById('nb-name').value.trim();
      const type = document.getElementById('nb-type').value;
      if (!name) return;
      const sp = (srv.spaces || []).find((s) => s.id === state.modal.spaceId);
      const fl = sp && state.modal.folderId ? (sp.folders || []).find((f) => f.id === state.modal.folderId) : null;
      if (sp) {
        const brId = `list-${Date.now()}`;
        const basePerms = Object.assign({}, fl ? fl.permissions : sp.permissions);
        const newList = {
          id: brId,
          name,
          type,
          icon: type === 'kb' ? 'book' : type === 'chat' ? 'message' : 'list',
          spaceFilter: fl && type === 'dev-board' ? sp.id : undefined,
          permissions: basePerms,
          userOverrides: []
        };
        if (fl) {
          getFolderLists(fl).push(newList);
        } else {
          sp.lists = sp.lists || [];
          sp.lists.push(newList);
        }
        closeModal();
        selectBranch(brId);
        showToast(`Лист «${name}» добавлен`, 'success');
      }
      return;
    }

    if (e.target.id === 'agent-form') {
      if (e._laconioHandled || (window.LaconioAIUI && typeof window.LaconioAIUI.isMounted === 'function' && window.LaconioAIUI.isMounted())) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      const inp = document.getElementById('agent-input');
      if (inp && inp.value.trim()) { const val = inp.value; inp.value = ''; runCustomAgentPrompt(val); }
      return;
    }

    if (e.target.id === 'chat-space-settings-form') {
      e.preventDefault();
      const srv = getActiveServer();
      const m = state.modal;
      const nInp = document.getElementById('cs-name-input');
      const lInp = document.getElementById('cs-letter-input');
      const dInp = document.getElementById('cs-desc-input');
      const sysInp = document.getElementById('cs-sys-ch');
      const afkInp = document.getElementById('cs-afk-ch');
      const afkMinInp = document.getElementById('cs-afk-timeout');
      const notfInp = document.getElementById('cs-notify');
      const crInp = document.getElementById('cs-allow-create');
      const mnInp = document.getElementById('cs-allow-mention');

      const name = (nInp ? nInp.value : m.draftName || '').trim();
      if (!name) return;
      const shortLetter = (lInp ? lInp.value : m.draftLetter || name[0]).trim() || name[0].toUpperCase();
      const desc = (dInp ? dInp.value : m.draftDesc || '').trim();
      const iconType =
        m.draftIconTab === 'image' && m.draftImageUrl
          ? 'image'
          : m.draftIconTab === 'emoji'
          ? 'emoji'
          : m.draftIconTab === 'letter'
          ? 'letter'
          : 'icon';
      const perms = Object.assign({ owner: 'edit' }, m.draftPerms);
      const isPrivate = Object.entries(perms).some(([rId, lvl]) => rId !== 'owner' && lvl === 'none');
      const nextSettings = {
        systemChannelId: sysInp ? sysInp.value : m.draftSystemCh || '',
        afkChannelId: afkInp ? afkInp.value : m.draftAfkCh || '',
        afkTimeoutMin: afkMinInp ? Math.max(0, Number(afkMinInp.value) || 0) : Math.max(0, Number(m.draftAfkMin) || 0),
        defaultNotify: notfInp ? notfInp.value : m.draftNotify || 'mentions',
        allowMemberCreateChannels: crInp ? crInp.checked : Boolean(m.draftAllowCreate),
        allowMentionAll: mnInp ? mnInp.checked : Boolean(m.draftAllowMentionAll)
      };

      const spaces = getChatSpaces(srv);
      if (m.chatSpaceId) {
        const cs = spaces.find((s) => s.id === m.chatSpaceId);
        if (cs) {
          const oldName = cs.name;
          cs.name = name;
          cs.shortLetter = shortLetter;
          cs.color = m.draftColor || cs.color;
          cs.iconType = iconType;
          cs.iconValue = m.draftIconValue || 'users';
          cs.emojiChar = m.draftEmojiChar || '💬';
          cs.emojiImage = m.draftEmojiImage || '1f4ac.png';
          cs.imageDataUrl = m.draftImageUrl || null;
          cs.description = desc;
          cs.isPrivate = isPrivate;
          cs.permissions = perms;
          cs.userOverrides = JSON.parse(JSON.stringify(m.draftUserOverrides || []));
          cs.settings = nextSettings;
          appendChatAuditLog(
            cs,
            'system',
            cs.name,
            oldName !== name ? 'Переименование и настройка сервера' : 'Обновление настроек сервера',
            `Сохранены настройки сервера «${name}» (AFK: ${nextSettings.afkTimeoutMin} мин).`
          );
        }
        persistProfileState({ markCustomized: false });
        closeModal();
        renderAll();
        showToast(`Сервер «${name}» обновлён`, 'success');
      } else {
        const csId = `cs-${Date.now()}`;
        const sysId = `ch-${Date.now()}-sys`;
        const tId = `ch-${Date.now()}-gen`;
        const vId = `ch-${Date.now()}-v`;
        const newCs = {
          id: csId,
          name,
          shortLetter,
          color: m.draftColor || '#7b68ee',
          iconType,
          iconValue: m.draftIconValue || 'users',
          emojiChar: m.draftEmojiChar || '💬',
          emojiImage: m.draftEmojiImage || '1f4ac.png',
          imageDataUrl: m.draftImageUrl || null,
          description: desc || `Сервер «${name}»`,
          isPrivate,
          permissions: perms,
          userOverrides: JSON.parse(JSON.stringify(m.draftUserOverrides || [])),
          settings: Object.assign(nextSettings, { systemChannelId: sysId }),
          auditLog: [
            {
              id: `aud-${Date.now()}`,
              date: '2026-12-17',
              time: 'Сейчас',
              category: 'system',
              actorId: getCurrentSimUser().id,
              targetLabel: name,
              actionTitle: 'Создание сервера',
              message: `Создан сервер «${name}» с каналами #системный, #общий и голосовой комнатой Основной голосовой.`
            }
          ],
          channels: [
            {
              id: sysId,
              chatSpaceId: csId,
              name: 'системный',
              kind: 'text',
              isSystemDefault: true,
              category: 'СИСТЕМНЫЕ',
              topic: 'Системные уведомления, входы участников и события сервера',
              isPrivate,
              permissions: Object.assign({}, perms),
              userOverrides: [],
              discordPerms: {},
              discordUserOverrides: [],
              memberNicknames: {},
              activeVoiceUserIds: [],
              hasUnread: false,
              messages: [
                {
                  id: `m-sys-${Date.now()}`,
                  authorId: getCurrentSimUser().id,
                  time: 'Только что',
                  text: `Сервер **${name}** создан! Системные уведомления приходят сюда (канал можно настроить или удалить).`
                }
              ]
            },
            {
              id: tId,
              chatSpaceId: csId,
              name: 'общий',
              kind: 'text',
              category: 'Текстовые каналы',
              topic: `Основной чат сервера «${name}»`,
              isPrivate,
              permissions: Object.assign({}, perms),
              userOverrides: [],
              discordPerms: {},
              discordUserOverrides: [],
              memberNicknames: {},
              activeVoiceUserIds: [],
              hasUnread: false,
              messages: [
                {
                  id: `m-${Date.now()}`,
                  authorId: 'gemini-agent',
                  time: 'Только что',
                  modelTag: 'Gemini',
                  text: `Добро пожаловать на сервер **${name}**!`
                }
              ]
            },
            {
              id: vId,
              chatSpaceId: csId,
              name: 'Основной голосовой',
              kind: 'voice',
              category: 'Голосовые каналы',
              topic: `Голосовая комната сервера ${name}`,
              isPrivate,
              permissions: Object.assign({}, perms),
              userOverrides: [],
              discordPerms: {},
              discordUserOverrides: [],
              memberNicknames: {},
              activeVoiceUserIds: [],
              hasUnread: false,
              messages: []
            }
          ]
        };
        spaces.push(newCs);
        state.activeChatSpaceId = csId;
        state.activeChannelId = tId;
        persistProfileState({ markCustomized: false });
        closeModal();
        renderAll();
        showToast(`Создан сервер «${name}»`, 'success');
      }
      return;
    }

    if (e.target.id === 'channel-editor-form') {
      e.preventDefault();
      const srv = getActiveServer();
      const m = state.modal;
      const rawName = (document.getElementById('ch-name-input').value || '').trim();
      const topic = (document.getElementById('ch-topic-input').value || '').trim();
      if (!rawName) return;

      const kind = m.draftKind === 'voice' ? 'voice' : 'text';
      const cleanName = kind === 'text' ? rawName.toLowerCase().replace(/\s+/g, '-') : rawName;
      const perms = Object.assign({ owner: 'edit' }, m.draftPerms);
      const isPrivate = Object.entries(perms).some(([rId, lvl]) => rId !== 'owner' && lvl === 'none');
      const channels = getServerChannels(srv);

      if (m.channelId) {
        const ch = channels.find((c) => c.id === m.channelId);
        if (ch) {
          ch.name = cleanName;
          ch.kind = kind;
          ch.category = kind === 'voice' ? 'Голосовые' : 'Текстовые';
          ch.topic = topic;
          ch.isPrivate = isPrivate;
          ch.permissions = perms;
        }
        closeModal();
        renderAll();
        showToast(`Канал «${cleanName}» обновлён`, 'success');
      } else {
        const newCh = {
          id: `ch-${Date.now()}`,
          name: cleanName,
          kind,
          category: kind === 'voice' ? 'Голосовые' : 'Текстовые',
          topic: topic || (kind === 'voice' ? 'Голосовой канал команды' : 'Текстовый канал команды'),
          isPrivate,
          permissions: perms,
          userOverrides: [],
          activeVoiceUserIds: [],
          messages: [
            {
              id: `m-${Date.now()}`,
              authorId: 'gemini-agent',
              time: 'Только что',
              modelTag: 'Gemini',
              text: `Создан ${kind === 'voice' ? 'голосовой' : 'текстовый'} канал **${cleanName}**${isPrivate ? ' (закрытый доступ RBAC)' : ''}.`
            }
          ]
        };
        channels.push(newCh);
        state.activeChannelId = newCh.id;
        appendChatAuditLog(getActiveChatSpace(srv), 'channels', `${kind === 'voice' ? '' : '#'}${cleanName}`, 'Создание канала', `Создан ${kind === 'voice' ? 'голосовой' : 'текстовый'} канал «${cleanName}».`);
        closeModal();
        renderAll();
        showToast(`Канал ${kind === 'voice' ? '' : '#'}${cleanName} создан`, 'success');
      }
      return;
    }

    if (e.target.id === 'panel-chat-form' || e.target.id === 'main-chat-form') {
      e.preventDefault();
      const inp = e.target.querySelector('input');
      if (inp && inp.value.trim()) {
        if (e.target.id === 'main-chat-form' && state.chatHubMode === 'dms' && state.activeDmUserId) {
          addDirectMessage(state.activeDmUserId, inp.value);
        } else {
          addTeamChatMessage(inp.value, e.target.id === 'panel-chat-form');
        }
        inp.value = '';
      }
      return;
    }

    if (e.target.id === 'task-comment-form') {
      e.preventDefault();
      const srv = getActiveServer();
      const task = (srv.devTasks || []).find((t) => t.id === e.target.dataset.commentTaskId);
      const inp = document.getElementById('task-comment-input');
      if (task && inp && inp.value.trim()) {
        const cText = inp.value.trim();
        task.comments = task.comments || [];
        task.comments.push({ authorId: getCurrentSimUser().id, time: 'Только что', text: cText });
        inp.value = '';
        if (window.LaconioInbox && typeof window.LaconioInbox.recordEvent === 'function') {
          try {
            window.LaconioInbox.recordEvent({
              type: 'task_comment',
              serverId: srv.id,
              taskId: task.id,
              actorId: getCurrentSimUser().id,
              text: cText
            });
          } catch (_) {}
        }
        renderModal();
        renderMainCanvas();
      }
      return;
    }

    if (e.target.id === 'create-task-form') {
      e.preventDefault();
      const srv = getActiveServer();
      const loc = findBranchLocation(state.activeBranchId);
      const source = document.getElementById('nt-source').value;
      const title = document.getElementById('nt-title').value.trim();
      const desc = document.getElementById('nt-desc').value.trim();
      const priority = document.getElementById('nt-priority').value;
      const assigneeId = document.getElementById('nt-assignee').value;
      const status = document.getElementById('nt-status').value;
      const kbId = document.getElementById('nt-kb').value;
      if (!title) return;
      const nextNum = 110 + (srv.devTasks || []).length;
      const newTask = {
        id: `dev-${Date.now()}`,
        code: `DEV-${nextNum}`,
        title,
        description: desc || `Создано в Hub Laconio (${srv.shortName}).`,
        status,
        priority,
        branchId: loc.branch.id,
        listId: loc.branch.id,
        spaceId: loc.branch.spaceFilter || loc.space.id,
        source,
        assigneeId,
        aiProposal: status === 'ai_review' ? { agentModel: getActiveModel().name, summary: 'Подготовлен патч через Antigravity. Требуется одобрение разработчика.', repoDiffSummary: 'plugins/Core/config.yml (+12 / -4)', kbArticleId: kbId || null, kbUpdatePreview: 'Обновление Базы знаний готово к публикации.', awaitingHumanApproval: true } : null,
        permissions: Object.assign({}, loc.branch.permissions),
        userOverrides: [],
        tags: [source === 'mcp' ? 'mcp' : 'ручная'],
        comments: [],
        linkedKbIds: kbId ? [kbId] : [],
        subtasks: [],
        _fresh: true
      };
      srv.devTasks.unshift(newTask);
      saveAccountWorkspaceSnapshot();
      closeModal();
      renderAll();
      showToast(`Задача ${newTask.code} создана`, 'success');
    }
  });

  // =========================================================================
  // @username Mention Autocomplete Engine (#main-chat-input / #panel-chat-input)
  // =========================================================================

  let mentionState = { open: false, inputId: null, items: [], activeIdx: 0, startPos: 0, endPos: 0 };

  function hideMentionPopups() {
    mentionState.open = false;
    mentionState.items = [];
    document.querySelectorAll('.mention-popup').forEach((p) => { p.classList.add('hidden'); p.innerHTML = ''; });
  }

  function getOrCreateMentionPopup(inputEl) {
    const popupId = inputEl.id === 'panel-chat-input' ? 'panel-mention-popup' : 'main-mention-popup';
    let pop = document.getElementById(popupId);
    if (!pop) {
      const dock = inputEl.closest('.cu-brain-dock');
      if (dock) {
        pop = document.createElement('div');
        pop.id = popupId;
        pop.className = 'mention-popup hidden';
        pop.setAttribute('role', 'listbox');
        dock.insertBefore(pop, dock.firstChild);
      }
    }
    return pop;
  }

  function updateMentionAutocomplete(inputEl) {
    const val = inputEl.value || '';
    const caret = inputEl.selectionStart !== null ? inputEl.selectionStart : val.length;
    const before = val.slice(0, caret);
    const m = before.match(/(^|\s)@([a-zA-Z0-9._-]*)$/);
    if (!m) {
      hideMentionPopups();
      return;
    }
    const query = m[2].toLowerCase();
    const srv = getActiveServer();
    const ch = inputEl.id === 'panel-chat-input' ? getActiveTextChannel(srv) : getActiveChannel(srv);
    const allUsers = state.users.map((u) => (u.id === 'u-alexey' ? getUser('u-alexey') : u));
    const matches = allUsers
      .filter((u) => {
        const chName = getChannelDisplayName(u, ch).toLowerCase();
        const uname = String(u.username || '').toLowerCase();
        return !query || uname.includes(query) || chName.includes(query) || u.name.toLowerCase().includes(query);
      })
      .slice(0, 8);

    const pop = getOrCreateMentionPopup(inputEl);
    if (!pop || !matches.length) {
      hideMentionPopups();
      return;
    }

    mentionState = {
      open: true,
      inputId: inputEl.id,
      items: matches,
      activeIdx: 0,
      startPos: caret - m[2].length - 1,
      endPos: caret
    };
    renderMentionPopup(pop, ch);
  }

  function renderMentionPopup(pop, ch) {
    if (!pop || !mentionState.open) return;
    pop.classList.remove('hidden');
    pop.innerHTML = mentionState.items
      .map((u, idx) => {
        const chName = getChannelDisplayName(u, ch);
        return `
          <button type="button" class="mention-opt ${idx === mentionState.activeIdx ? 'active' : ''}" data-mention-pick="${esc(u.username || 'user')}" data-mention-input="${esc(mentionState.inputId)}">
            ${renderAvatarCircleHtml(u, { sm: true })}
            <span class="tree-label" style="font-weight:600">${esc(chName)}</span>
            <span class="mention-opt-handle">@${esc(u.username || 'user')}</span>
            ${u.isAI ? `<span class="ag-model-tag">AI</span>` : ''}
          </button>
        `;
      })
      .join('');
  }

  function applyMentionChoice(inputEl, username) {
    const val = inputEl.value || '';
    const before = val.slice(0, mentionState.startPos);
    const after = val.slice(mentionState.endPos);
    const insert = `@${username} `;
    inputEl.value = `${before}${insert}${after}`;
    const pos = before.length + insert.length;
    inputEl.focus();
    try { inputEl.setSelectionRange(pos, pos); } catch (_) {}
    hideMentionPopups();
  }

  document.addEventListener('keydown', (e) => {
    if (window.LaconioAuthUI && typeof window.LaconioAuthUI.isGateOpen === 'function' && window.LaconioAuthUI.isGateOpen()) return;
    if (window.LaconioQuickTask && typeof window.LaconioQuickTask.isOpen === 'function' && window.LaconioQuickTask.isOpen()) return;
    const vaultModalEl = document.getElementById('laconio-server-vault-modal');
    if ((vaultModalEl && !vaultModalEl.classList.contains('hidden')) || (e.target && e.target.closest && e.target.closest('#laconio-server-vault-modal'))) return;
    // Mention autocomplete keyboard selection (Tab / Enter / Arrows / Esc)
    if (mentionState.open && document.activeElement && document.activeElement.id === mentionState.inputId) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        mentionState.activeIdx = (mentionState.activeIdx + 1) % mentionState.items.length;
        const pop = getOrCreateMentionPopup(document.activeElement);
        renderMentionPopup(pop, getActiveChannel(getActiveServer()));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        mentionState.activeIdx = (mentionState.activeIdx - 1 + mentionState.items.length) % mentionState.items.length;
        const pop = getOrCreateMentionPopup(document.activeElement);
        renderMentionPopup(pop, getActiveChannel(getActiveServer()));
        return;
      }
      if (e.key === 'Tab' || e.key === 'Enter') {
        e.preventDefault();
        const picked = mentionState.items[mentionState.activeIdx];
        if (picked) applyMentionChoice(document.activeElement, picked.username || 'user');
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        hideMentionPopups();
        return;
      }
    }
    // PTT Key Binding capture inside Voice Settings
    if (state.pttListening && state.modal && state.modal.type === 'profile') {
      e.preventDefault();
      if (e.key !== 'Escape') {
        state.userProfile.voiceSettings.pttKey = e.code || e.key;
        if (state.modal && state.modal.draftVoice) state.modal.draftVoice.pttKey = e.code || e.key;
        showToast(`Клавиша рации (PTT): ${String(e.code || e.key).replace(/^Key/, '')}`, 'success');
      }
      state.pttListening = false;
      renderModal();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (state.searchOpen) closeQuickSearch(true);
      else openQuickSearch(true);
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && document.activeElement && document.activeElement.matches && document.activeElement.matches('[data-srv-subview]')) {
      e.preventDefault();
      openServerAnalyticsSubView(document.activeElement.dataset.srvSubview || document.activeElement.getAttribute('data-srv-subview'));
      return;
    }
    if (state.searchOpen) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        updateQuickSearchActiveRow(state.searchActiveIndex + 1);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        updateQuickSearchActiveRow(state.searchActiveIndex - 1);
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        const curIdx = QS_CATS.findIndex((c) => c.id === state.searchCategory);
        const dir = e.shiftKey ? -1 : 1;
        const nextIdx = ((curIdx === -1 ? 0 : curIdx) + dir + QS_CATS.length) % QS_CATS.length;
        state.searchMode = '';
        state.searchCategory = QS_CATS[nextIdx].id;
        state.searchActiveIndex = 0;
        updateSearchPaletteContent();
        return;
      }
      if (e.key === 'Backspace' && state.searchMode && document.activeElement && document.activeElement.id === 'qs-palette-input' && !document.activeElement.value) {
        e.preventDefault();
        state.searchMode = '';
        state.searchCategory = 'all';
        state.searchActiveIndex = 0;
        updateSearchPaletteContent();
        return;
      }
      if (e.key === 'Enter' && (!document.activeElement || document.activeElement.id === 'qs-palette-input' || document.activeElement.id === 'global-search-input')) {
        e.preventDefault();
        if (lastQuickSearchItems[state.searchActiveIndex]) {
          executeQuickSearchItem(lastQuickSearchItems[state.searchActiveIndex]);
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        closeQuickSearch(true);
        return;
      }
    }
    if (e.key === 'Escape') {
      const aiLightbox = document.getElementById('laconio-ai-lightbox-root');
      if (aiLightbox && !aiLightbox.classList.contains('hidden')) return;
      const aiSettings = document.getElementById('laconio-ai-settings-root');
      if (aiSettings && !aiSettings.classList.contains('hidden')) return;
      if (window.LaconioGuide && typeof window.LaconioGuide.isTourActive === 'function' && window.LaconioGuide.isTourActive()) {
        e.preventDefault();
        window.LaconioGuide.stopTour();
        return;
      }
      if (window.LaconioGuide && typeof window.LaconioGuide.isPanelOpen === 'function' && window.LaconioGuide.isPanelOpen()) {
        e.preventDefault();
        window.LaconioGuide.closePanel();
        return;
      }
      if (window.LaconioInbox && typeof window.LaconioInbox.isPopoverOpen === 'function' && window.LaconioInbox.isPopoverOpen()) {
        e.preventDefault();
        window.LaconioInbox.closePopover();
        return;
      }
      if (state.appWindowMode === 'minimized') { setAppWindowMode(null); return; }
      if (state.moduleWindow && !state.moduleWindow.minimized) { closeModuleWindow(); return; }
      if (state.openMenuBarId) { state.openMenuBarId = null; renderDesktopMenubar(); }
      else if (userHoverState.open) closeUserHoverCard();
      else if (state.contextMenu) closeContextMenu();
      else if (state.modal) closeModal();
      else if (state.openPopover) { state.openPopover = null; renderAll(); }
      else if (state.dmNewPickerOpen) { state.dmNewPickerOpen = false; renderMainCanvas(); }
      else if (state.mobileNavOpen || state.mobileSearchOpen) { state.mobileNavOpen = false; state.mobileSearchOpen = false; renderTopbar(); }
      else if (state.specialView === 'obsidian-graph' && !isGraphStudioMounted() && (state.obsPinnedNodeId || state.obsPinnedEdge)) unpinObsidianNode();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !state.appWindowMode) {
      if (e.key === '0' || e.code === 'Digit0' || e.code === 'Numpad0') {
        e.preventDefault();
        executeMenubarAction('zoom-reset');
        return;
      }
      if (e.key === '+' || e.key === '=' || e.code === 'Equal' || e.code === 'NumpadAdd') {
        e.preventDefault();
        executeMenubarAction('zoom-in');
        return;
      }
      if (e.key === '-' || e.key === '_' || e.code === 'Minus' || e.code === 'NumpadSubtract') {
        e.preventDefault();
        executeMenubarAction('zoom-out');
        return;
      }
    }
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.key === 'ArrowLeft') {
      if (!document.activeElement || !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        e.preventDefault();
        navigateHistoryDelta(-1);
        return;
      }
    }
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.key === 'ArrowRight') {
      if (!document.activeElement || !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        e.preventDefault();
        navigateHistoryDelta(1);
        return;
      }
    }
    if (e.altKey && e.key.toLowerCase() === 'n' && !state.modal) {
      e.preventDefault();
      openNewTaskModal();
      return;
    }
    if (e.altKey && e.key.toLowerCase() === 'i') {
      const tag = document.activeElement ? document.activeElement.tagName : '';
      if (!['INPUT', 'TEXTAREA'].includes(tag)) {
        e.preventDefault();
        if (window.LaconioInbox && typeof window.LaconioInbox.togglePopover === 'function') {
          window.LaconioInbox.togglePopover();
        }
        return;
      }
    }
    if (e.altKey && e.key.toLowerCase() === 'h') {
      const tag = document.activeElement ? document.activeElement.tagName : '';
      if (!['INPUT', 'TEXTAREA'].includes(tag)) {
        e.preventDefault();
        if (window.LaconioGuide && typeof window.LaconioGuide.togglePanel === 'function') {
          window.LaconioGuide.togglePanel();
        }
        return;
      }
    }
    if ((e.ctrlKey || e.metaKey) && e.key === ',') {
      e.preventDefault();
      openProfileModal('profile');
      return;
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === '\\' || e.code === 'Backslash')) {
      e.preventDefault();
      if (e.shiftKey) {
        state.rightPanelOpen = !state.rightPanelOpen;
        renderTopbar();
        renderGlobalNavRail();
        renderRightPanel();
      } else {
        toggleDesktopSidebar();
      }
      return;
    }
  });

  document.addEventListener('focusin', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') && e.target.type !== 'checkbox' && e.target.type !== 'radio' && e.target.type !== 'range' && e.target.type !== 'file' && e.target.type !== 'color') {
      state.lastEditableFocusEl = e.target;
    }
  });

  let resizeSyncTimer = null;
  let lastViewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1440;
  window.addEventListener('resize', () => {
    if (resizeSyncTimer) clearTimeout(resizeSyncTimer);
    resizeSyncTimer = setTimeout(() => {
      const vw = window.innerWidth;
      const crossedToDesktop = lastViewportWidth < 1024 && vw >= 1024;
      const crossedToWide = lastViewportWidth < 1120 && vw >= 1120;
      const crossedToNarrow = lastViewportWidth >= 1120 && vw < 1120;
      lastViewportWidth = vw;

      if (vw >= 1024) {
        state.mobileNavOpen = false;
        state.mobileSearchOpen = false;
      }
      if (vw > 960) {
        state.mobileChatChannelsOpen = false;
      }
      if (vw > 900) {
        state.mobileObsTreeOpen = false;
      }
      if (crossedToNarrow) {
        state.rightPanelOpen = false;
      }
      if (userHoverState.open) {
        const card = document.getElementById('user-hover-card');
        if (card) {
          const r = card.getBoundingClientRect();
          card.style.left = `${Math.min(Math.max(8, parseFloat(card.style.left) || 8), Math.max(8, vw - r.width - 10))}px`;
        }
      }
      if (state.contextMenu) closeContextMenu();
      if (crossedToDesktop || crossedToWide || crossedToNarrow) {
        renderAll();
      } else {
        syncResponsiveShell();
        renderMobileBottomNav();
      }
    }, 120);
  });

  if (window.matchMedia) {
    const mqDark = window.matchMedia('(prefers-color-scheme: dark)');
    const onSysThemeChange = () => {
      if (!hasExplicitThemePreference()) {
        state.theme = getSystemDefaultTheme();
        renderTopbar();
        renderDesktopMenubar();
      }
    };
    if (mqDark.addEventListener) mqDark.addEventListener('change', onSysThemeChange);
    else if (mqDark.addListener) mqDark.addListener(onSysThemeChange);
  }

  // Profile Avatar Circular Cropper Drag & Wheel Zoom
  let avatarCropDrag = null;
  document.addEventListener('pointerdown', (e) => {
    const stage = e.target.closest('#prof-avatar-cropper');
    if (!stage || !state.modal || state.modal.type !== 'profile') return;
    e.preventDefault();
    try { stage.setPointerCapture(e.pointerId); } catch (_) {}
    stage.classList.add('is-dragging');
    avatarCropDrag = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      basePanX: state.modal.cropPanX || 0,
      basePanY: state.modal.cropPanY || 0
    };
  });

  document.addEventListener('pointermove', (e) => {
    if (!avatarCropDrag || e.pointerId !== avatarCropDrag.pointerId || !state.modal || state.modal.type !== 'profile') return;
    state.modal.cropPanX = avatarCropDrag.basePanX + (e.clientX - avatarCropDrag.startX);
    state.modal.cropPanY = avatarCropDrag.basePanY + (e.clientY - avatarCropDrag.startY);
    updateCropperDomOnly();
  });

  const endAvatarCropDrag = (e) => {
    if (!avatarCropDrag || (e && e.pointerId !== avatarCropDrag.pointerId)) return;
    const stage = document.getElementById('prof-avatar-cropper');
    if (stage) stage.classList.remove('is-dragging');
    avatarCropDrag = null;
  };
  document.addEventListener('pointerup', endAvatarCropDrag);
  document.addEventListener('pointercancel', endAvatarCropDrag);

  document.addEventListener(
    'wheel',
    (e) => {
      const stage = e.target.closest('#prof-avatar-cropper');
      if (!stage || !state.modal || state.modal.type !== 'profile' || !state.modal.draftCropSrc) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      state.modal.cropZoom = Math.min(3, Math.max(0.65, (Number(state.modal.cropZoom) || 1) + delta));
      updateCropperDomOnly();
    },
    { passive: false }
  );

  // Mobile Virtual Keyboard / VisualViewport height sync
  if (window.visualViewport) {
    const syncVisualViewportHeight = () => {
      document.documentElement.style.setProperty('--app-vh', `${Math.round(window.visualViewport.height)}px`);
    };
    syncVisualViewportHeight();
    window.visualViewport.addEventListener('resize', syncVisualViewportHeight);
    window.visualViewport.addEventListener('scroll', syncVisualViewportHeight);
  }

  // =========================================================================
  // Auth-Gated Boot & Multi-Account Lifecycle Integration (v0.15.0)
  // =========================================================================

  function closeAllTransientUiForAuthTransition() {
    closeUserHoverCard();
    closeContextMenu();
    closeModal();
    if (window.LaconioAuthUI && typeof window.LaconioAuthUI.closeFooterPopout === 'function') {
      try { window.LaconioAuthUI.closeFooterPopout(); } catch (_) {}
    }
    if (window.LaconioQuickTask && typeof window.LaconioQuickTask.close === 'function') {
      try { window.LaconioQuickTask.close(); } catch (_) {}
    }
    if (state.moduleWindow) closeModuleWindow({ skipCanvasRerender: true });
    if (state.appWindowMode) setAppWindowMode(null);
    unmountTelegramUiSafe();
    state.openPopover = null;
    state.openMenuBarId = null;
    state.searchOpen = false;
    state.mobileNavOpen = false;
    state.mobileSearchOpen = false;
    if (window.LaconioAISplit && typeof window.LaconioAISplit.close === 'function') {
      try { window.LaconioAISplit.close(); } catch (_) {}
    }
    if (window.LaconioGuide) {
      if (typeof window.LaconioGuide.stopTour === 'function') {
        try { window.LaconioGuide.stopTour(); } catch (_) {}
      }
      if (typeof window.LaconioGuide.closePanel === 'function') {
        try { window.LaconioGuide.closePanel(); } catch (_) {}
      }
    }
  }

  function applyStudioLabsFlagsSafe() {
    try {
      if (window.LaconioStudioData && typeof window.LaconioStudioData.applyLabsFlags === 'function') {
        window.LaconioStudioData.applyLabsFlags();
      }
    } catch (err) {
      console.warn('[Hub Laconio] Studio Labs flags apply error:', err);
    }
  }

  async function bootLaconioApp() {
    applyStudioLabsFlagsSafe();
    applySavedRailWidth();
    initGlobalRailInteractions();
    initOverlayWindowObserver();
    syncRightPanelEdgeTab();
    initAiStudioSafe();
    if (window.LaconioAuth && window.LaconioAuthUI) {
      try {
        window.LaconioAuthUI.init();

        window.LaconioAuth.on('login', async (payload) => {
          const account = payload && payload.account ? payload.account : window.LaconioAuth.getCurrentAccount();
          if (!account) return;
          if (activeLoadedAccountId && activeLoadedAccountId !== account.id) {
            await saveAccountWorkspaceSnapshot(activeLoadedAccountId);
          }
          closeAllTransientUiForAuthTransition();
          if (payload && payload.isNew && window.LaconioGuide && typeof window.LaconioGuide.markNewAccount === 'function') {
            try { window.LaconioGuide.markNewAccount(account.id); } catch (_) {}
          }
          await loadAccountIntoAppState(account);
          window.LaconioAuthUI.closeGate();
        });

        window.LaconioAuth.on('switch', async (payload) => {
          const fromId = payload && payload.fromAccountId;
          const toAccount = payload && payload.toAccount ? payload.toAccount : window.LaconioAuth.getCurrentAccount();
          if (fromId && activeLoadedAccountId === fromId) {
            await saveAccountWorkspaceSnapshot(fromId);
          }
          const wasProfileModalOpen = Boolean(state.modal && state.modal.type === 'profile');
          const prevProfileTab = wasProfileModalOpen ? state.modal.activeTab || 'profile' : 'profile';
          closeAllTransientUiForAuthTransition();
          if (toAccount) {
            if (payload && payload.isNew && window.LaconioGuide && typeof window.LaconioGuide.markNewAccount === 'function') {
              try { window.LaconioGuide.markNewAccount(toAccount.id); } catch (_) {}
            }
            await loadAccountIntoAppState(toAccount);
            window.LaconioAuthUI.closeGate();
            if (wasProfileModalOpen) {
              openProfileModal(prevProfileTab);
            }
          }
        });

        const handleAuthSignOutOrExpire = async (payload, isExpired) => {
          const prevId = payload && payload.previousAccountId;
          if (prevId && activeLoadedAccountId === prevId) {
            await saveAccountWorkspaceSnapshot(prevId);
          }
          activeLoadedAccountId = null;
          // In a regular browser, signing out resets saved theme so next sign-in pulls OS system theme again.
          // In an installed app (PWA standalone / Electron / Desktop), chosen theme stays locked until reinstall.
          if (!isInstalledAppRuntime()) {
            clearThemePreference();
            state.theme = loadThemePreference();
          }
          closeAllTransientUiForAuthTransition();
          renderAll();
          window.LaconioAuthUI.openGate({
            mode: 'login',
            reason: isExpired ? 'expired' : (payload && payload.reason) || 'signed-out'
          });
          if (isExpired) {
            showToast(t('auth.sessionExpired'), 'warning');
          }
        };

        window.LaconioAuth.on('logout', (payload) => {
          handleAuthSignOutOrExpire(payload, false);
        });

        window.LaconioAuth.on('session-expired', (payload) => {
          handleAuthSignOutOrExpire(payload, true);
        });

        window.LaconioAuth.on('account-updated', (payload) => {
          const acc = payload && payload.account;
          if (acc && acc.id === activeLoadedAccountId) {
            renderSidebar();
          }
          refreshProfileAuthSectionInPlace();
        });

        window.LaconioAuth.on('accounts-changed', () => {
          renderSidebar();
          refreshProfileAuthSectionInPlace();
        });

        window.LaconioAuth.on('policy-changed', () => {
          refreshProfileAuthSectionInPlace();
        });

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden' && activeLoadedAccountId) {
            saveAccountWorkspaceSnapshot(activeLoadedAccountId);
          }
        });
        window.addEventListener('pagehide', () => {
          if (activeLoadedAccountId) {
            saveAccountWorkspaceSnapshot(activeLoadedAccountId);
          }
        });

        const boot = await window.LaconioAuth.bootstrap();
        if (boot && boot.authenticated && boot.account) {
          if (boot.isNew && window.LaconioGuide && typeof window.LaconioGuide.markNewAccount === 'function') {
            try { window.LaconioGuide.markNewAccount(boot.account.id); } catch (_) {}
          }
          await loadAccountIntoAppState(boot.account);
          window.LaconioAuthUI.closeGate();
        } else {
          renderAll();
          window.LaconioAuthUI.openGate({
            reason: (boot && boot.reason) || 'none'
          });
        }
      } catch (err) {
        console.error('[Hub Laconio] Auth boot error:', err);
        renderAll();
        try {
          window.LaconioAuthUI.openGate({ reason: 'none' });
        } catch (_) {}
      } finally {
        document.documentElement.classList.remove('auth-boot-pending');
        initServerVaultSafe();
        initGitHubCoreSafe();
        if (window.LaconioInbox && typeof window.LaconioInbox.init === 'function') {
          try { window.LaconioInbox.init(); } catch (_) {}
        }
        if (window.LaconioGuide && typeof window.LaconioGuide.init === 'function') {
          try { window.LaconioGuide.init(); } catch (_) {}
        }
      }
      return;
    }

    document.documentElement.classList.remove('auth-boot-pending');
    renderAll();
    initServerVaultSafe();
    initGitHubCoreSafe();
    if (window.LaconioInbox && typeof window.LaconioInbox.init === 'function') {
      try { window.LaconioInbox.init(); } catch (_) {}
    }
    if (window.LaconioGuide && typeof window.LaconioGuide.init === 'function') {
      try { window.LaconioGuide.init(); } catch (_) {}
    }
    hydrateAsyncAssetsAndIdentity();
  }

  function getConnectedVoiceChannel() {
    const srv = getActiveServer();
    if (!srv) return null;
    const allCh = getAllServerChannels(srv);
    if (state.activeVoiceChannelId) {
      const found = allCh.find((c) => c.kind === 'voice' && c.id === state.activeVoiceChannelId);
      if (found) return found;
    }
    return null;
  }

  function openCallStage(initialTab) {
    const srv = getActiveServer();
    let connectedVoiceCh = getConnectedVoiceChannel();
    if (!connectedVoiceCh && srv) {
      const voiceList = getAllServerChannels(srv).filter((c) => c.kind === 'voice' && getChannelAccess(c, state.activeRoleId) !== 'none');
      const preferred = voiceList.find((c) => (c.activeVoiceUserIds || []).length > 0) || voiceList[0] || null;
      if (preferred) {
        joinVoiceChannel(preferred.id);
        connectedVoiceCh = getConnectedVoiceChannel() || preferred;
      }
    }
    if (!window.LaconioCallStage) {
      showToast('Модуль сцены звонка ещё не загружен', 'warning');
      return false;
    }
    const tab = initialTab || 'stage';
    const payload = { channel: connectedVoiceCh, ctx: buildLaconioContext(), initialTab: tab };
    if (tab === 'board' && typeof window.LaconioCallStage.openCallBoard === 'function') {
      window.LaconioCallStage.openCallBoard(payload);
    } else if (tab === 'golive' && typeof window.LaconioCallStage.openGoLiveModal === 'function') {
      window.LaconioCallStage.openGoLiveModal(payload);
    } else if (typeof window.LaconioCallStage.openStage === 'function') {
      window.LaconioCallStage.openStage(payload);
    }
    return true;
  }

  function postBoardSnapshotToChat(dataUrl, caption) {
    if (!dataUrl || typeof dataUrl !== 'string') {
      showToast('Не удалось получить изображение снимка доски', 'warning');
      return false;
    }
    const srv = getActiveServer();
    if (!srv) return false;
    const allCh = getAllServerChannels(srv);
    let targetCh =
      (state.activeChannelId ? allCh.find((c) => c.id === state.activeChannelId) : null) ||
      getConnectedVoiceChannel() ||
      allCh.find((c) => c.kind === 'text' && getChannelAccess(c, state.activeRoleId) !== 'none') ||
      allCh[0] ||
      null;
    if (!targetCh) {
      showToast('Нет доступного канала для отправки снимка', 'warning');
      return false;
    }
    const curUser = getCurrentSimUser();
    const label = String(caption || 'Снимок доски «Связи и Доски»').trim();
    targetCh.messages = targetCh.messages || [];
    targetCh.messages.push({
      id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      authorId: curUser ? curUser.id : 'u-alexey',
      time: 'Только что',
      isoTimestamp: new Date().toISOString(),
      text: `🖼 **${label}**`,
      imageDataUrl: dataUrl,
      imageCaption: label
    });
    try {
      saveAccountWorkspaceSnapshot();
    } catch (_) {}
    renderRightPanel();
    if (isChatHubSpecialView(state.specialView)) {
      renderMainCanvas();
    }
    showToast(`Снимок отправлен в ${targetCh.kind === 'voice' ? '' : '#'}${targetCh.name}`, 'success');
    return true;
  }

  function refreshVoiceBarIfVisible() {
    const curLoc = findBranchLocation(state.activeBranchId);
    const onChat =
      isChatHubSpecialView(state.specialView) ||
      (!state.specialView && curLoc && curLoc.branch && curLoc.branch.type === 'chat');
    if (onChat) renderMainCanvas();
  }

  const callControls = {
    toggleMute: () => {
      state.voiceMuted = !state.voiceMuted;
      if (!state.voiceMuted && state.voiceDeafened) state.voiceDeafened = false;
      refreshVoiceBarIfVisible();
      return { voiceMuted: state.voiceMuted, voiceDeafened: state.voiceDeafened };
    },
    toggleDeafen: () => {
      state.voiceDeafened = !state.voiceDeafened;
      if (state.voiceDeafened) state.voiceMuted = true;
      refreshVoiceBarIfVisible();
      return { voiceMuted: state.voiceMuted, voiceDeafened: state.voiceDeafened };
    },
    leaveVoice: () => {
      leaveVoiceChannel();
    },
    setScreenShareActive: (active) => {
      state.voiceScreenShare = !!active;
      refreshVoiceBarIfVisible();
    },
    getVoiceState: () => ({
      activeVoiceChannelId: state.activeVoiceChannelId,
      voiceMuted: state.voiceMuted,
      voiceDeafened: state.voiceDeafened,
      voiceScreenShare: state.voiceScreenShare,
      voiceSeconds: state.voiceSeconds
    })
  };

  if (typeof window.showToast !== 'function') {
    window.showToast = showToast;
  }

  // Public Contract Bridge for Auth Popout, Quick Task Creator & Test Modules (v0.19.0)
  window.LaconioApp = {
    getContext: buildLaconioContext,
    getServerVaultContext: buildServerVaultContext,
    setUserStatus,
    openProfileModal,
    createQuickTask,
    navigateToTask,
    navigateToChannel,
    renderAvatarCircleHtml,
    openDirectMessage,
    openInviteUserModal,
    openSpecialView,
    switchServer,
    openModuleWindow,
    closeModuleWindow,
    refreshBadges,
    callControls,
    postBoardSnapshotToChat,
    openCallStage,
    saveWorkspaceSnapshot: () => saveAccountWorkspaceSnapshot(),
    renderAll,
    showToast,
    USER_STATUS_META,
    STATUS_COLUMNS,
    PRIORITY_LABELS
  };

  window.addEventListener('laconio:ai-split-change', () => {
    syncRailAiSplitBtn();
    syncRightPanelEdgeTab();
  });

  bootLaconioApp();
})();
