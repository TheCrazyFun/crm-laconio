/* ==========================================================================
   Hub Laconio — Player Activity & Retention Analytics Sub-Page (v0.31.0)
   Export: window.LaconioPlayerAnalytics = { render, destroy, getState }
   Smart Filters · Active Duration Threshold (≥1h default) · Core Regulars
   Cohort Retention · 7×12 Heatmap · Duration Buckets · Player Inspector Drawer
   Future-Ready Custom Events & Metrics Telemetry Registry (localStorage)
   ========================================================================== */

(function (globalScope) {
  'use strict';

  const TELEMETRY_LS_KEY = 'crm_laconio_telemetry_metrics_v1';
  const HEATMAP_PALETTE_LS_PREFIX = 'crm_laconio_pa_heatmap_palette_v1_';

  function getHeatmapPaletteAccountKey() {
    try {
      const accId =
        globalScope.LaconioAuth && typeof globalScope.LaconioAuth.getCurrentAccountId === 'function'
          ? globalScope.LaconioAuth.getCurrentAccountId()
          : null;
      return `${HEATMAP_PALETTE_LS_PREFIX}${accId || 'default'}`;
    } catch (_) {
      return `${HEATMAP_PALETTE_LS_PREFIX}default`;
    }
  }

  function loadHeatmapPalette() {
    try {
      const val = globalScope.localStorage.getItem(getHeatmapPaletteAccountKey());
      return val === 'color' ? 'color' : 'mono';
    } catch (_) {
      return 'mono';
    }
  }

  function saveHeatmapPalette(mode) {
    const norm = mode === 'color' ? 'color' : 'mono';
    try {
      globalScope.localStorage.setItem(getHeatmapPaletteAccountKey(), norm);
    } catch (_) {}
    return norm;
  }

  const PLAYERS_PAGE_SIZE_LS_PREFIX = 'crm_laconio_pa_page_size_v1_';
  const PLAYERS_PAGE_SIZES = [10, 50, 100, 200];

  function getPlayersPageSizeAccountKey() {
    try {
      const accId =
        globalScope.LaconioAuth && typeof globalScope.LaconioAuth.getCurrentAccountId === 'function'
          ? globalScope.LaconioAuth.getCurrentAccountId()
          : null;
      return `${PLAYERS_PAGE_SIZE_LS_PREFIX}${accId || 'default'}`;
    } catch (_) {
      return `${PLAYERS_PAGE_SIZE_LS_PREFIX}default`;
    }
  }

  function normalizePlayersPageSize(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 10;
    const clamped = clamp(Math.round(n), 10, 200);
    return PLAYERS_PAGE_SIZES.includes(clamped) ? clamped : 10;
  }

  function loadPlayersPageSize() {
    try {
      const raw = globalScope.localStorage.getItem(getPlayersPageSizeAccountKey());
      if (raw != null) return normalizePlayersPageSize(raw);
    } catch (_) {}
    return 10;
  }

  function savePlayersPageSize(size) {
    const norm = normalizePlayersPageSize(size);
    try {
      globalScope.localStorage.setItem(getPlayersPageSizeAccountKey(), String(norm));
    } catch (_) {}
    return norm;
  }

  const CHART_MODE_LS_PREFIX = 'crm_laconio_pa_chart_mode_v1_';
  const CHART_MODES = ['line', 'bar', 'candle', 'baseline'];

  function getChartModeAccountKey() {
    try {
      const accId =
        globalScope.LaconioAuth && typeof globalScope.LaconioAuth.getCurrentAccountId === 'function'
          ? globalScope.LaconioAuth.getCurrentAccountId()
          : null;
      return `${CHART_MODE_LS_PREFIX}${accId || 'default'}`;
    } catch (_) {
      return `${CHART_MODE_LS_PREFIX}default`;
    }
  }

  function loadChartMode() {
    try {
      const raw = globalScope.localStorage.getItem(getChartModeAccountKey());
      if (CHART_MODES.includes(raw)) return raw;
    } catch (_) {}
    return 'line';
  }

  function saveChartMode(mode) {
    const norm = CHART_MODES.includes(mode) ? mode : 'line';
    try {
      globalScope.localStorage.setItem(getChartModeAccountKey(), norm);
    } catch (_) {}
    return norm;
  }

  // Server-agnostic default filters persisted per serverId in memory
  const stateByServer = new Map();
  const datasetCache = new Map();

  let mountedContainer = null;
  let currentCtx = null;
  let currentServerId = null;
  let keydownHandler = null;
  let scrollTargetEl = null;
  let scrollHandler = null;
  let resizeHandler = null;
  let scrollRafId = null;
  let tooltipEl = null;
  let lastComputed = null;

  const SVG_ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    download: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 19h16"/>',
    sparkles: '<path d="M12 3l2.2 6.2L20.5 11.5l-6.3 2.3L12 20l-2.2-6.2L3.5 11.5l6.3-2.3L12 3z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrowUp: '<path d="M12 19V5"/><path d="M5 12l7-7 7 7"/>',
    arrowDown: '<path d="M12 5v14"/><path d="M19 12l-7 7-7-7"/>',
    chevLeft: '<path d="M15 18l-6-6 6-6"/>',
    chevRight: '<path d="M9 6l6 6-6 6"/>',
    trash: '<path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/><path d="M9 7V4h6v3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    arrowRight: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>'
  };

  const SEGMENT_META = {
    regular: { label: 'Постоянный', full: 'Постоянный (Core)', cls: 'pa-seg-regular', color: '#7b68ee' },
    active: { label: 'Активный', full: 'Активный', cls: 'pa-seg-active', color: '#16a34a' },
    'new-engaged': { label: 'Новый · вовлечён', full: 'Новый (вовлечённый ≥ порога)', cls: 'pa-seg-new-engaged', color: '#2563eb' },
    'new-trial': { label: 'Новый · проба', full: 'Новый (15м–порог)', cls: 'pa-seg-new-trial', color: '#64748b' },
    'new-bounce': { label: 'Новый · <15м', full: 'Новый (короткий визит <15м)', cls: 'pa-seg-new-bounce', color: '#d97706' },
    'at-risk': { label: 'Риск оттока', full: 'Риск оттока', cls: 'pa-seg-at-risk', color: '#dc2626' },
    inactive: { label: 'Эпизодический', full: 'Эпизодический', cls: 'pa-seg-inactive', color: '#94a3b8' }
  };

  const DURATION_BUCKETS = [
    { id: 'lt15', label: '< 15 мин', min: 0, max: 15 },
    { id: '15_30', label: '15–30 мин', min: 15, max: 30 },
    { id: '30_60', label: '30–60 мин', min: 30, max: 60 },
    { id: '60_120', label: '1–2 ч', min: 60, max: 120 },
    { id: '120_240', label: '2–4 ч', min: 120, max: 240 },
    { id: 'gt240', label: '4+ ч', min: 240, max: 100000 }
  ];

  const DAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const HOUR_WINDOWS = ['00', '02', '04', '06', '08', '10', '12', '14', '16', '18', '20', '22'];

  const NICK_POOL = [
    'IronVanguard', 'Kaelen_RU', 'LaconioSmith', 'AshWarden', 'PixelMancer',
    'NordicFox', 'ShadowKite', 'RedstonePro', 'Valkyrja', 'SableCraft',
    'StormBrick', 'Mireille', 'KragHammer', 'DuskRunner', 'VelvetWolf',
    'RiftWalker', 'AmberGrain', 'FrostMoth', 'Tarkus_77', 'SoraBuilder',
    'BlightZero', 'CinderOak', 'OnyxByte', 'LumenMage', 'FeralLynx',
    'GildedOre', 'KiraNight', 'DrifterKZ', 'CobaltRay', 'HexForge',
    'Vesperia', 'BrambleArt', 'RuneKeeper', 'Kestrel99', 'ZephyrIO',
    'MagmaPulse', 'QuarryKing', 'TundraOwl', 'SlateBlade', 'Aetheris',
    'Korsak_UA', 'VortexLow', 'BirchLeaf', 'NoxenDev', 'SaffronMix',
    'IronMoss', 'PrismDust', 'HearthGuy', 'MallowPlay', 'DuneRider',
    'ThornVale', 'EchoShard', 'Kometka', 'DriftWood', 'GraniteX',
    'FlickerSun', 'OpalStream', 'CanyonFox', 'SteelBark', 'Veridian',
    'GlitchCat', 'BorealSky', 'RivetMan', 'YarrowTea', 'ChalkLine',
    'Solstice', 'BrineSalt', 'LoomCraft', 'AshenBell', 'FableDot',
    'QuillInk', 'EmberPin', 'HarborFog', 'SpruceLog', 'TidePool'
  ];

  const AVATAR_COLORS = [
    '#5f55ee', '#2563eb', '#0891b2', '#16a34a', '#ca8a04',
    '#ea580c', '#dc2626', '#db2777', '#7c3aed', '#4f46e5'
  ];

  // =========================================================================
  // 1. Utility Helpers
  // =========================================================================

  function icon(name, size) {
    const s = size || 14;
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SVG_ICONS[name] || ''}</svg>`;
  }

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function hashString(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || 'laconio');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function getTodayMidnight() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function dateDaysAgo(daysAgo) {
    const d = getTodayMidnight();
    d.setDate(d.getDate() - daysAgo);
    return d;
  }

  function toIsoDate(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function formatShortDate(daysAgo) {
    if (daysAgo === 0) return 'Сегодня';
    if (daysAgo === 1) return 'Вчера';
    const d = dateDaysAgo(daysAgo);
    return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}`;
  }

  function formatDuration(minutes) {
    const m = Math.max(0, Math.round(Number(minutes) || 0));
    if (m < 60) return `${m}м`;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem === 0 ? `${h}ч` : `${h}ч ${rem}м`;
  }

  function formatThresholdLabel(minutes) {
    const m = Math.max(5, Math.round(Number(minutes) || 60));
    if (m % 60 === 0) return `${m / 60}ч`;
    if (m > 60) return `${Math.floor(m / 60)}ч ${m % 60}м`;
    return `${m}м`;
  }

  function formatRelativeSeen(daysAgo, isOnlineNow) {
    if (isOnlineNow) return 'Онлайн';
    if (daysAgo === 0) return 'Сегодня';
    if (daysAgo === 1) return 'Вчера';
    if (daysAgo < 5) return `${daysAgo} дн. назад`;
    return `${daysAgo} дн. назад`;
  }

  function initials(nick) {
    const clean = String(nick || 'PL').replace(/[^a-zA-Z0-9а-яА-ЯёЁ]/g, '');
    return (clean.slice(0, 2) || 'PL').toUpperCase();
  }

  function parseRetentionPercent(val) {
    const n = parseFloat(String(val || '').replace(/[^0-9.]/g, ''));
    return Number.isFinite(n) && n > 0 ? clamp(n, 5, 99) : 60;
  }

  function getServerThemeProfile(srv) {
    const id = String((srv && srv.id) || '').toLowerCase();
    const name = String((srv && srv.name) || '').toLowerCase();
    if (id.includes('anarchy') || name.includes('анарх') || name.includes('anarchy')) {
      return {
        clans: ['Кровь Пустоши', 'Титан', 'Ночной Рейд', 'Обсидиан', 'Вне клана', 'Элитра-Сквад'],
        modes: ['Рейд баз', 'PvP арена', 'Фарм ресурсов', 'Охрана периметра', 'Торговля', 'Разведка'],
        roles: ['Рейдер', 'Боец', 'Ветеран', 'Строитель', 'Новичок']
      };
    }
    if (id.includes('mini') || id.includes('game') || name.includes('мини') || name.includes('game')) {
      return {
        clans: ['SkyTeam', 'BedBreakers', 'Apex ELO', 'Solo Queue', 'Турнирная лига', 'Без команды'],
        modes: ['BedWars 4×4', 'BedWars Solo', 'Дуэли ELO', 'Турнирный матч', 'Хаб / Паркур', 'Кастом-лобби'],
        roles: ['Мастер ELO', 'Игрок', 'Премиум', 'Стример', 'Новичок']
      };
    }
    return {
      clans: ['Железный Бастион', 'Орден Пепла', 'Лига Ремесленников', 'Северный Фарватер', 'Гильдия Поваров', 'Без клана'],
      modes: ['Заводы и прессы', 'Кулинария и крафт', 'Клановый ивент', 'Данж / PvE', 'Экономика и рынок', 'Строительство'],
      roles: ['Ремесленник', 'Глава клана', 'Ветеран', 'Искатель', 'Новичок']
    };
  }

  // =========================================================================
  // 2. State Management
  // =========================================================================

  function createDefaultState() {
    const todayIso = toIsoDate(getTodayMidnight());
    const weekAgoIso = toIsoDate(dateDaysAgo(6));
    return {
      tab: 'overview', // 'overview' | 'players' | 'telemetry'
      period: '7d', // '24h' | '7d' | '14d' | '30d' | '90d' | 'custom'
      customFrom: weekAgoIso,
      customTo: todayIso,
      thresholdMin: 60, // Default: ≥ 1 hour!
      segment: 'all', // 'all' | 'regular' | 'active' | 'new-engaged' | 'new-trial' | 'new-bounce' | 'at-risk'
      bucketFilter: null, // duration bucket id or null
      minSessions: 1,
      onlineOnly: false,
      search: '',
      chartMode: loadChartMode(), // 'line' | 'bar' | 'candle' | 'baseline'
      heatmapMode: 'active', // 'all' | 'active'
      heatmapSelectedLevels: [],
      heatmapHoverLevel: null,
      seriesVisible: {
        total: true,
        active: true,
        regular: true,
        newPlayers: true
      },
      sortBy: 'totalPlayMin',
      sortDir: 'desc',
      overviewPlayersExpanded: false,
      playersPage: 1,
      selectedPlayerId: null
    };
  }

  function getUiState(serverId) {
    const key = serverId || 'default';
    if (!stateByServer.has(key)) {
      stateByServer.set(key, createDefaultState());
    }
    return stateByServer.get(key);
  }

  // =========================================================================
  // 3. Telemetry Custom Metrics Storage (Future-Ready Registry)
  // =========================================================================

  function getDefaultTelemetryMetrics(srv) {
    const id = String((srv && srv.id) || '').toLowerCase();
    const isAnarchy = id.includes('anarchy');
    const isMini = id.includes('mini') || id.includes('game');
    return [
      {
        id: 'tm-event-participation',
        title: isAnarchy ? 'Участие в рейдах и осадах' : isMini ? 'Участие в турнирах выходного дня' : 'Участие в клановых ивентах',
        eventKey: isAnarchy ? 'raid.zone.enter' : isMini ? 'tournament.match.join' : 'event.citadel.participate',
        calcType: 'unique_players',
        windowLabel: 'За день / неделю',
        status: 'planned',
        enabled: true,
        description: 'Сколько уникальных игроков зашло в ивент-зону и провело там не менее 15 минут.'
      },
      {
        id: 'tm-daily-quests',
        title: 'Выполнение ежедневных заданий',
        eventKey: 'quest.daily.complete',
        calcType: 'count',
        windowLabel: 'За сутки / 7д',
        status: 'planned',
        enabled: true,
        description: 'Общее число завершённых квестов и процент игроков, закрывающих цепочку до конца.'
      },
      {
        id: 'tm-core-duration',
        title: isAnarchy ? 'Время в бою и зонах лута' : isMini ? 'Длительность серий матчей' : 'Время в крафте и на заводах',
        eventKey: isAnarchy ? 'combat.session.duration' : isMini ? 'match.streak.duration' : 'factory.active.duration',
        calcType: 'duration',
        windowLabel: 'По сессии',
        status: 'ready',
        enabled: true,
        description: 'Оценка чистого вовлечённого времени без учёта AFK на спавне.'
      },
      {
        id: 'tm-economy-actions',
        title: 'Сделки и действия в экономике',
        eventKey: 'economy.trade.complete',
        calcType: 'count',
        windowLabel: 'За неделю / 30д',
        status: 'planned',
        enabled: true,
        description: 'Аукцион, обмен между игроками и оборот валюты на активного пользователя.'
      },
      {
        id: 'tm-newbie-onboarding',
        title: 'Прохождение обучения новичками',
        eventKey: 'onboarding.step.finish',
        calcType: 'unique_players',
        windowLabel: 'Первые 24ч',
        status: 'ready',
        enabled: true,
        description: 'Конверсия новых игроков из первого входа в завершение стартового маршрута.'
      }
    ];
  }

  function loadTelemetryMetrics(srv) {
    const srvId = (srv && srv.id) || 'default';
    try {
      const raw = globalScope.localStorage.getItem(TELEMETRY_LS_KEY);
      if (raw) {
        const map = JSON.parse(raw);
        if (map && Array.isArray(map[srvId])) {
          return map[srvId];
        }
      }
    } catch (_) {}
    return getDefaultTelemetryMetrics(srv);
  }

  function saveTelemetryMetrics(srvId, list) {
    try {
      let map = {};
      const raw = globalScope.localStorage.getItem(TELEMETRY_LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') map = parsed;
      }
      map[srvId || 'default'] = list;
      globalScope.localStorage.setItem(TELEMETRY_LS_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  // =========================================================================
  // 4. Deterministic Server-Anchored Dataset Generator
  // =========================================================================

  function buildDataset(srv) {
    const sa = (srv && srv.serverAnalytics) || {};
    const ss = (srv && srv.serverStatus) || {};
    const srvId = (srv && srv.id) || 'default';
    const onlineNow = Number(sa.playersOnline != null ? sa.playersOnline : ss.playersOnline || 42);
    const maxPlayers = Math.max(onlineNow, Number(sa.playersMax != null ? sa.playersMax : ss.maxPlayers || 100));
    const peakToday = Math.max(onlineNow, Number(sa.peakToday != null ? sa.peakToday : onlineNow));
    const newPlayersToday = Math.max(0, Number(sa.newPlayersToday != null ? sa.newPlayersToday : 12));
    const retention7d = parseRetentionPercent(sa.retention7d || '64%');

    const cacheKey = `${srvId}|${onlineNow}|${maxPlayers}|${peakToday}|${newPlayersToday}|${retention7d}`;
    if (datasetCache.has(cacheKey)) {
      return datasetCache.get(cacheKey);
    }

    const rng = mulberry32(hashString(`pa_v1:${srvId}:${onlineNow}:${peakToday}`));
    const theme = getServerThemeProfile(srv);

    // 1. Hourly Today series anchored to srv.serverAnalytics.history24h
    const rawHist = Array.isArray(sa.history24h) && sa.history24h.length
      ? sa.history24h
      : [
          { time: '00:00', online: Math.round(onlineNow * 0.45) },
          { time: '04:00', online: Math.round(onlineNow * 0.22) },
          { time: '08:00', online: Math.round(onlineNow * 0.5) },
          { time: '12:00', online: Math.round(onlineNow * 0.85) },
          { time: '16:00', online: peakToday },
          { time: '20:00', online: Math.round(onlineNow * 1.04) },
          { time: 'Сейчас', online: onlineNow }
        ];

    const hourlyToday = rawHist.map((pt, idx) => {
      const online = Number(pt.online || 0);
      const t = rawHist.length > 1 ? idx / (rawHist.length - 1) : 1;
      const isNight = idx <= 3;
      const newShare = isNight ? 0.06 : 0.14 + 0.08 * Math.sin(t * Math.PI);
      const newJoined = Math.max(0, Math.round(online * newShare * (0.7 + rng() * 0.5)));
      // Realistic base durations per slot for threshold recalculation
      const regRatio = isNight ? 0.48 : 0.34 + 0.08 * rng();
      const act60Ratio = isNight ? 0.72 : 0.58 + 0.12 * rng();
      return {
        label: pt.time,
        online,
        avgDurationMin: Math.round((isNight ? 115 : 74) + rng() * 34),
        regBaseRatio: regRatio,
        act60BaseRatio: act60Ratio,
        newJoinedWeight: newJoined
      };
    });

    // Normalize hourly newJoined so sum across today matches newPlayersToday exactly
    const sumNewW = hourlyToday.reduce((s, x) => s + x.newJoinedWeight, 0) || 1;
    let assignedNew = 0;
    hourlyToday.forEach((h, idx) => {
      if (idx === hourlyToday.length - 1) {
        h.newTotal = Math.max(0, newPlayersToday - assignedNew);
      } else {
        const val = Math.round((h.newJoinedWeight / sumNewW) * newPlayersToday);
        h.newTotal = Math.min(val, Math.max(0, newPlayersToday - assignedNew));
        assignedNew += h.newTotal;
      }
    });

    // 2. Daily 90-day baseline telemetry anchored to today's peak/new/retention
    const daily90d = [];
    const baseUniqueToday = Math.max(peakToday, Math.round(peakToday * 1.45));
    for (let daysAgo = 89; daysAgo >= 0; daysAgo--) {
      const d = dateDaysAgo(daysAgo);
      const dow = d.getDay(); // 0=Sun, 6=Sat
      const isWeekend = dow === 0 || dow === 6;
      const growthTrend = 0.84 + (0.16 * (89 - daysAgo)) / 89;
      const seasonal = (isWeekend ? 1.18 : 0.96) * (0.9 + rng() * 0.2);
      const isToday = daysAgo === 0;
      const unique = isToday ? baseUniqueToday : Math.max(12, Math.round(baseUniqueToday * growthTrend * seasonal));
      const peak = isToday ? peakToday : Math.min(maxPlayers, Math.max(8, Math.round(unique * (0.64 + rng() * 0.14))));
      const newCount = isToday ? newPlayersToday : Math.max(2, Math.round(newPlayersToday * growthTrend * (isWeekend ? 1.25 : 0.92) * (0.78 + rng() * 0.44)));
      const avgSessionMin = Math.round((isWeekend ? 88 : 68) + rng() * 26);
      const d7Rate = clamp(retention7d + (rng() * 8 - 4), 25, 92);
      daily90d.push({
        daysAgo,
        iso: toIsoDate(d),
        label: `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}`,
        dow,
        isWeekend,
        unique,
        peak,
        newTotal: newCount,
        avgSessionMin,
        d7Rate
      });
    }

    // 3. 72 Realistic Player Profiles with 90-day Session History
    const TOTAL_PLAYERS = 72;
    const newTodayInCohort = clamp(newPlayersToday, 6, 22);
    const coreCount = 19;
    const activeCount = 18;
    const newRecentCount = 8;
    const atRiskCount = Math.max(6, TOTAL_PLAYERS - (coreCount + activeCount + newTodayInCohort + newRecentCount));

    const archetypes = [];
    for (let i = 0; i < coreCount; i++) archetypes.push('core');
    for (let i = 0; i < activeCount; i++) archetypes.push('active');
    for (let i = 0; i < newTodayInCohort; i++) archetypes.push('new-today');
    for (let i = 0; i < newRecentCount; i++) archetypes.push('new-recent');
    for (let i = 0; i < atRiskCount; i++) archetypes.push('at-risk');

    // Shuffle nicknames deterministically
    const nickPool = NICK_POOL.slice();
    for (let i = nickPool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = nickPool[i];
      nickPool[i] = nickPool[j];
      nickPool[j] = tmp;
    }

    const desiredOnlineInCohort = clamp(Math.round((onlineNow / Math.max(1, peakToday)) * 34), 10, 38);
    let onlineAssigned = 0;

    const players = archetypes.map((arch, idx) => {
      const nick = nickPool[idx % nickPool.length] + (idx >= nickPool.length ? idx : '');
      const color = AVATAR_COLORS[idx % AVATAR_COLORS.length];
      const clan = theme.clans[Math.floor(rng() * theme.clans.length)];
      const favMode = theme.modes[Math.floor(rng() * theme.modes.length)];
      const isNewArch = arch === 'new-today' || arch === 'new-recent';
      const role = isNewArch ? 'Новичок' : arch === 'core' ? theme.roles[Math.floor(rng() * 3)] : theme.roles[1 + Math.floor(rng() * 3)];

      let firstJoinDaysAgo = 0;
      const sessions = [];
      let isOnlineNow = false;
      let currentSessionMin = 0;

      const pickHour = (pref) => {
        const r = rng();
        if (pref === 'night') return r < 0.7 ? Math.floor(rng() * 5) : 21 + Math.floor(rng() * 3);
        if (pref === 'day') return 11 + Math.floor(rng() * 6);
        if (pref === 'morning') return 7 + Math.floor(rng() * 5);
        return 16 + Math.floor(rng() * 7); // evening
      };
      const hourPrefs = ['evening', 'evening', 'day', 'night', 'morning'];
      const pref = hourPrefs[Math.floor(rng() * hourPrefs.length)];

      if (arch === 'core') {
        firstJoinDaysAgo = 30 + Math.floor(rng() * 140);
        const span = Math.min(89, firstJoinDaysAgo);
        const chance = 0.62 + rng() * 0.25;
        for (let d = span; d >= 0; d--) {
          if (d === 0 || rng() < chance) {
            const countToday = rng() < 0.38 ? 2 : 1;
            for (let s = 0; s < countToday; s++) {
              const dur = rng() < 0.16
                ? Math.round(240 + rng() * 95) // 4h..5h35m hardcore session
                : Math.round(55 + rng() * 175); // 55m to 3h50m
              sessions.push({
                daysAgo: d,
                hour: pickHour(pref),
                durationMin: dur,
                mode: rng() < 0.65 ? favMode : theme.modes[Math.floor(rng() * theme.modes.length)]
              });
            }
          }
        }
        if (onlineAssigned < desiredOnlineInCohort && (rng() < 0.72 || idx < 10)) {
          isOnlineNow = true;
          currentSessionMin = Math.round(45 + rng() * 140);
          onlineAssigned++;
        }
      } else if (arch === 'active') {
        firstJoinDaysAgo = 12 + Math.floor(rng() * 65);
        const span = Math.min(89, firstJoinDaysAgo);
        const chance = 0.34 + rng() * 0.22;
        for (let d = span; d >= 0; d--) {
          if (rng() < chance) {
            const dur = Math.round(35 + rng() * 115); // 35m to 2h30m
            sessions.push({
              daysAgo: d,
              hour: pickHour(pref),
              durationMin: dur,
              mode: rng() < 0.55 ? favMode : theme.modes[Math.floor(rng() * theme.modes.length)]
            });
          }
        }
        if (sessions.length === 0) {
          sessions.push({ daysAgo: 1, hour: pickHour(pref), durationMin: 68, mode: favMode });
        }
        if (onlineAssigned < desiredOnlineInCohort && rng() < 0.55) {
          isOnlineNow = true;
          currentSessionMin = Math.round(18 + rng() * 75);
          if (!sessions.some((s) => s.daysAgo === 0)) {
            sessions.push({ daysAgo: 0, hour: 18, durationMin: currentSessionMin, mode: favMode });
          }
          onlineAssigned++;
        }
      } else if (arch === 'new-today') {
        firstJoinDaysAgo = 0;
        const rType = rng();
        let dur = 10;
        if (rType < 0.34) {
          dur = Math.round(68 + rng() * 105); // engaged ≥ 1h!
        } else if (rType < 0.64) {
          dur = Math.round(18 + rng() * 34); // trial 18..52m
        } else {
          dur = Math.round(4 + rng() * 10); // bounce <15m
        }
        sessions.push({ daysAgo: 0, hour: pickHour(pref), durationMin: dur, mode: favMode });
        if (dur >= 65 && rng() < 0.45) {
          sessions.push({ daysAgo: 0, hour: Math.min(23, pickHour(pref) + 2), durationMin: Math.round(25 + rng() * 45), mode: theme.modes[Math.floor(rng() * theme.modes.length)] });
        }
        if (onlineAssigned < desiredOnlineInCohort && dur >= 15 && rng() < 0.5) {
          isOnlineNow = true;
          currentSessionMin = Math.min(dur, Math.round(12 + rng() * 55));
          onlineAssigned++;
        }
      } else if (arch === 'new-recent') {
        firstJoinDaysAgo = 2 + Math.floor(rng() * 16);
        const rType = rng();
        for (let d = firstJoinDaysAgo; d >= 0; d--) {
          const shouldPlay = d === firstJoinDaysAgo || (rType < 0.55 && rng() < 0.45);
          if (shouldPlay) {
            const dur = rType < 0.42
              ? Math.round(62 + rng() * 88)
              : rType < 0.72
                ? Math.round(18 + rng() * 35)
                : Math.round(5 + rng() * 9);
            sessions.push({ daysAgo: d, hour: pickHour(pref), durationMin: dur, mode: favMode });
          }
        }
        if (onlineAssigned < desiredOnlineInCohort && rType < 0.45 && rng() < 0.35) {
          isOnlineNow = true;
          currentSessionMin = Math.round(15 + rng() * 45);
          if (!sessions.some((s) => s.daysAgo === 0)) {
            sessions.push({ daysAgo: 0, hour: 19, durationMin: currentSessionMin, mode: favMode });
          }
          onlineAssigned++;
        }
      } else {
        // at-risk: active 7..45 days ago, quiet for last 5..14 days
        firstJoinDaysAgo = 24 + Math.floor(rng() * 60);
        const lastSeen = 6 + Math.floor(rng() * 10);
        const span = Math.min(89, firstJoinDaysAgo);
        for (let d = span; d >= lastSeen; d--) {
          if (rng() < 0.4) {
            sessions.push({
              daysAgo: d,
              hour: pickHour(pref),
              durationMin: Math.round(45 + rng() * 110),
              mode: favMode
            });
          }
        }
        if (sessions.length === 0) {
          sessions.push({ daysAgo: lastSeen, hour: pickHour(pref), durationMin: 82, mode: favMode });
        }
      }

      sessions.sort((a, b) => a.daysAgo - b.daysAgo || b.hour - a.hour);
      const daysAgoLastSeen = isOnlineNow ? 0 : (sessions.length ? sessions[0].daysAgo : firstJoinDaysAgo);
      const favWindow = pref === 'morning' ? 'Утро (07–12)' : pref === 'day' ? 'День (12–17)' : pref === 'night' ? 'Ночь (22–05)' : 'Вечер (17–23)';

      return {
        id: `pl-${srvId}-${idx}`,
        nick,
        clan,
        role,
        color,
        arch,
        isOnlineNow,
        currentSessionMin,
        firstJoinDaysAgo,
        daysAgoLastSeen,
        favoriteWindow: favWindow,
        sessions
      };
    });

    const dataset = {
      serverId: srvId,
      serverName: (srv && srv.shortName) || (srv && srv.name) || 'Сервер',
      onlineNow,
      maxPlayers,
      peakToday,
      newPlayersToday,
      retention7d,
      hourlyToday,
      daily90d,
      players
    };
    datasetCache.set(cacheKey, dataset);
    return dataset;
  }

  // =========================================================================
  // 5. Pure Analytics Aggregation Engine
  // =========================================================================

  function getPeriodWindow(ui) {
    const today = getTodayMidnight();
    if (ui.period === '24h') return { minDaysAgo: 0, maxDaysAgo: 0, days: 1, label: 'За 24 часа' };
    if (ui.period === '7d') return { minDaysAgo: 0, maxDaysAgo: 6, days: 7, label: 'За 7 дней' };
    if (ui.period === '14d') return { minDaysAgo: 0, maxDaysAgo: 13, days: 14, label: 'За 14 дней' };
    if (ui.period === '30d') return { minDaysAgo: 0, maxDaysAgo: 29, days: 30, label: 'За 30 дней' };
    if (ui.period === '90d') return { minDaysAgo: 0, maxDaysAgo: 89, days: 90, label: 'За 90 дней' };
    if (ui.period === 'custom') {
      const fromD = ui.customFrom ? new Date(`${ui.customFrom}T00:00:00`) : dateDaysAgo(6);
      const toD = ui.customTo ? new Date(`${ui.customTo}T00:00:00`) : today;
      const msDay = 86400000;
      const d1 = clamp(Math.round((today - fromD) / msDay), 0, 89);
      const d2 = clamp(Math.round((today - toD) / msDay), 0, 89);
      const maxDaysAgo = Math.max(d1, d2);
      const minDaysAgo = Math.min(d1, d2);
      const days = Math.max(1, maxDaysAgo - minDaysAgo + 1);
      return {
        minDaysAgo,
        maxDaysAgo,
        days,
        label: `${formatShortDate(maxDaysAgo)} — ${formatShortDate(minDaysAgo)}`
      };
    }
    return { minDaysAgo: 0, maxDaysAgo: 6, days: 7, label: 'За 7 дней' };
  }

  function computeAnalytics(dataset, ui) {
    const win = getPeriodWindow(ui);
    const thresholdMin = clamp(Number(ui.thresholdMin) || 60, 5, 600);
    const is24h = ui.period === '24h';

    // 1. Classify every player in the cohort for the selected window & threshold
    const enrichedPlayers = dataset.players.map((p) => {
      const inWinSessions = p.sessions.filter((s) => s.daysAgo >= win.minDaysAgo && s.daysAgo <= win.maxDaysAgo);
      const recent7Sessions = p.sessions.filter((s) => s.daysAgo >= 0 && s.daysAgo <= 6);
      const prior30Sessions = p.sessions.filter((s) => s.daysAgo >= 0 && s.daysAgo <= 29);

      const totalPlayMin = inWinSessions.reduce((sum, s) => sum + s.durationMin, 0);
      const sessionsCount = inWinSessions.length;
      const avgSessionMin = sessionsCount ? Math.round(totalPlayMin / sessionsCount) : 0;
      const maxSessionMin = sessionsCount ? Math.max(...inWinSessions.map((s) => s.durationMin)) : 0;
      const qualifyingSessions = inWinSessions.filter((s) => s.durationMin >= thresholdMin).length;

      const byDay = new Map();
      inWinSessions.forEach((s) => {
        byDay.set(s.daysAgo, (byDay.get(s.daysAgo) || 0) + s.durationMin);
      });
      const activeDays = byDay.size;
      let qualifyingDays = 0;
      byDay.forEach((dayMin) => {
        if (dayMin >= thresholdMin) qualifyingDays++;
      });

      const byDay7 = new Map();
      recent7Sessions.forEach((s) => {
        byDay7.set(s.daysAgo, (byDay7.get(s.daysAgo) || 0) + s.durationMin);
      });
      let recent7QualDays = 0;
      byDay7.forEach((dayMin) => {
        if (dayMin >= thresholdMin) recent7QualDays++;
      });

      const isNewInPeriod = is24h
        ? p.firstJoinDaysAgo === 0
        : (p.firstJoinDaysAgo >= win.minDaysAgo && p.firstJoinDaysAgo <= win.maxDaysAgo);

      let segment = 'inactive';
      if (isNewInPeriod) {
        if (totalPlayMin >= thresholdMin) segment = 'new-engaged';
        else if (totalPlayMin < 15) segment = 'new-bounce';
        else segment = 'new-trial';
      } else if (sessionsCount > 0) {
        const regNeedDays = is24h ? 1 : Math.max(2, Math.min(5, Math.ceil(win.days * 0.35)));
        const isRegular = is24h
          ? (totalPlayMin >= thresholdMin && recent7QualDays >= 4)
          : (qualifyingDays >= regNeedDays || qualifyingSessions >= 4);
        if (isRegular) segment = 'regular';
        else if (totalPlayMin >= thresholdMin || qualifyingSessions >= 1) segment = 'active';
        else if (p.daysAgoLastSeen >= 5 && prior30Sessions.length >= 2) segment = 'at-risk';
        else segment = 'inactive';
      } else if (prior30Sessions.length >= 2 && p.daysAgoLastSeen >= 5) {
        segment = 'at-risk';
      }

      // Compute qualifying streak ending at today/yesterday
      let streakDays = 0;
      const allByDay = new Map();
      p.sessions.forEach((s) => allByDay.set(s.daysAgo, (allByDay.get(s.daysAgo) || 0) + s.durationMin));
      let cursor = allByDay.get(0) >= thresholdMin ? 0 : 1;
      while (cursor < 90 && (allByDay.get(cursor) || 0) >= thresholdMin) {
        streakDays++;
        cursor++;
      }

      return {
        ...p,
        inWinSessions,
        sessionsCount,
        totalPlayMin,
        avgSessionMin,
        maxSessionMin,
        qualifyingSessions,
        activeDays,
        qualifyingDays,
        streakDays,
        isNewInPeriod,
        segment
      };
    });

    const playersInPeriod = enrichedPlayers.filter((p) => p.sessionsCount > 0);
    const allSessionsInPeriod = playersInPeriod.flatMap((p) => p.inWinSessions);

    // 2. Duration Distribution Buckets (by player max/avg or by sessions)
    const bucketRows = DURATION_BUCKETS.map((b) => {
      const matchingSessions = allSessionsInPeriod.filter((s) => s.durationMin >= b.min && s.durationMin < b.max);
      const matchingPlayers = playersInPeriod.filter((p) => p.maxSessionMin >= b.min && p.maxSessionMin < b.max);
      return {
        ...b,
        sessions: matchingSessions.length,
        players: matchingPlayers.length,
        sharePct: allSessionsInPeriod.length ? Math.round((matchingSessions.length / allSessionsInPeriod.length) * 100) : 0,
        qualifies: b.max > thresholdMin && b.min >= thresholdMin
          ? true
          : (b.min < thresholdMin && b.max > thresholdMin)
      };
    });

    // Mark buckets strictly: qualifying = bucket starts at/above threshold OR overlaps strongly
    bucketRows.forEach((b) => {
      b.isQualifying = b.min >= thresholdMin;
      b.isBoundary = b.min < thresholdMin && b.max > thresholdMin;
    });

    // 3. Headline Cohort Counters
    const totalVisitorsCohort = playersInPeriod.length;
    const activeQualifiedCohort = playersInPeriod.filter((p) => p.totalPlayMin >= thresholdMin || p.qualifyingSessions >= 1).length;
    const regularCohort = playersInPeriod.filter((p) => p.segment === 'regular').length;
    const newCohortList = enrichedPlayers.filter((p) => p.isNewInPeriod);
    const newEngagedCohort = newCohortList.filter((p) => p.segment === 'new-engaged').length;
    const newTrialCohort = newCohortList.filter((p) => p.segment === 'new-trial').length;
    const newBounceCohort = newCohortList.filter((p) => p.segment === 'new-bounce').length;
    const atRiskCount = enrichedPlayers.filter((p) => p.segment === 'at-risk').length;
    const qualifyingPlayerDays = playersInPeriod.reduce((s, p) => s + p.qualifyingDays, 0);

    // 4. Period-Anchored Aggregate KPI Numbers
    const dailySlice = dataset.daily90d.filter((d) => d.daysAgo >= win.minDaysAgo && d.daysAgo <= win.maxDaysAgo);
    const periodPeak = is24h ? dataset.peakToday : Math.max(dataset.peakToday, ...dailySlice.map((d) => d.peak));
    const avgOnline = is24h
      ? Math.round(dataset.hourlyToday.reduce((s, h) => s + h.online, 0) / Math.max(1, dataset.hourlyToday.length))
      : Math.round(dailySlice.reduce((s, d) => s + d.peak * 0.72, 0) / Math.max(1, dailySlice.length));

    const newTotalDisplay = is24h
      ? dataset.newPlayersToday
      : dailySlice.reduce((s, d) => s + d.newTotal, 0);

    const newEngagedRatio = newCohortList.length ? newEngagedCohort / newCohortList.length : 0.3;
    const newBounceRatio = newCohortList.length ? newBounceCohort / newCohortList.length : 0.35;
    const newEngagedDisplay = Math.round(newTotalDisplay * newEngagedRatio);
    const newBounceDisplay = Math.round(newTotalDisplay * newBounceRatio);
    const newTrialDisplay = Math.max(0, newTotalDisplay - newEngagedDisplay - newBounceDisplay);

    const sessionDurationsSorted = allSessionsInPeriod.map((s) => s.durationMin).sort((a, b) => a - b);
    const avgSessionMin = sessionDurationsSorted.length
      ? Math.round(sessionDurationsSorted.reduce((s, v) => s + v, 0) / sessionDurationsSorted.length)
      : 0;
    const medianSessionMin = sessionDurationsSorted.length
      ? sessionDurationsSorted[Math.floor(sessionDurationsSorted.length / 2)]
      : 0;
    const totalHours = Math.round(allSessionsInPeriod.reduce((s, v) => s + v.durationMin, 0) / 60);
    const avgLoginsPerPlayer = totalVisitorsCohort ? (allSessionsInPeriod.length / totalVisitorsCohort).toFixed(1) : '0.0';

    const dauCount = enrichedPlayers.filter((p) => p.inWinSessions.some((s) => s.daysAgo === win.minDaysAgo) || (is24h && p.sessions.some((s) => s.daysAgo === 0))).length;
    const mauCount = enrichedPlayers.filter((p) => p.sessions.some((s) => s.daysAgo <= 29)).length || 1;
    const stickinessPct = Math.round(clamp((dauCount / mauCount) * 100, 12, 95));

    const d7 = Math.round(dataset.retention7d);
    const d1 = Math.round(clamp(d7 + 16, 40, 96));
    const d30 = Math.round(clamp(d7 - 21, 14, 78));

    const activeSharePct = totalVisitorsCohort ? Math.round((activeQualifiedCohort / totalVisitorsCohort) * 100) : 0;
    const regularSharePct = activeQualifiedCohort ? Math.round((regularCohort / activeQualifiedCohort) * 100) : 0;
    const newBouncePct = newTotalDisplay ? Math.round((newBounceDisplay / newTotalDisplay) * 100) : 0;
    const newEngagedPct = newTotalDisplay ? Math.round((newEngagedDisplay / newTotalDisplay) * 100) : 0;

    // 5. Timeline Series for the Main SVG Chart
    // Threshold scaling factor smoothly adjusts historical points when user switches 30m -> 1h -> 2h -> 3h
    const threshFactor = clamp(60 / thresholdMin, 0.32, 1.45);
    const regFactor = clamp(Math.pow(60 / thresholdMin, 0.55), 0.38, 1.28);

    let timeline = [];
    if (is24h) {
      timeline = dataset.hourlyToday.map((h) => {
        const activeQualified = Math.min(h.online, Math.max(0, Math.round(h.online * clamp(h.act60BaseRatio * Math.pow(threshFactor, 0.52), 0.14, 0.94))));
        const regulars = Math.min(activeQualified, Math.max(0, Math.round(h.online * clamp(h.regBaseRatio * regFactor, 0.08, 0.78))));
        const newQ = Math.min(h.newTotal, Math.round(h.newTotal * newEngagedRatio));
        return {
          label: h.label,
          total: h.online,
          active: activeQualified,
          regular: regulars,
          newPlayers: h.newTotal,
          newQualified: newQ,
          avgSessionMin: h.avgDurationMin
        };
      });
    } else if (dailySlice.length <= 35) {
      timeline = dailySlice.map((d) => {
        const actRate = clamp(activeSharePct / 100 * (0.9 + ((d.dow === 0 || d.dow === 6) ? 0.1 : -0.02)), 0.12, 0.92);
        const activeVal = Math.min(d.unique, Math.max(1, Math.round(d.unique * actRate)));
        const regVal = Math.min(activeVal, Math.max(0, Math.round(activeVal * clamp(regularSharePct / 100, 0.18, 0.85))));
        return {
          label: d.label,
          total: d.unique,
          active: activeVal,
          regular: regVal,
          newPlayers: d.newTotal,
          newQualified: Math.round(d.newTotal * newEngagedRatio),
          avgSessionMin: d.avgSessionMin
        };
      });
    } else {
      // Weekly aggregation for 90d so the chart stays crisp and uncluttered
      const chunkSize = 7;
      for (let i = 0; i < dailySlice.length; i += chunkSize) {
        const chunk = dailySlice.slice(i, i + chunkSize);
        if (!chunk.length) continue;
        const avgU = Math.round(chunk.reduce((s, d) => s + d.unique, 0) / chunk.length);
        const sumN = Math.round(chunk.reduce((s, d) => s + d.newTotal, 0) / chunk.length);
        const avgDur = Math.round(chunk.reduce((s, d) => s + d.avgSessionMin, 0) / chunk.length);
        const activeVal = Math.min(avgU, Math.max(1, Math.round(avgU * clamp(activeSharePct / 100, 0.12, 0.92))));
        const regVal = Math.min(activeVal, Math.max(0, Math.round(activeVal * clamp(regularSharePct / 100, 0.18, 0.85))));
        timeline.push({
          label: chunk[0].label,
          total: avgU,
          active: activeVal,
          regular: regVal,
          newPlayers: sumN,
          newQualified: Math.round(sumN * newEngagedRatio),
          avgSessionMin: avgDur
        });
      }
    }

    // 6. Engagement Funnel (from Cohort)
    const funnelBase = Math.max(1, totalVisitorsCohort);
    const over15m = playersInPeriod.filter((p) => p.totalPlayMin >= 15).length;
    const overThreshold = activeQualifiedCohort;
    const multiSession = playersInPeriod.filter((p) => p.qualifyingDays >= 2 || (is24h && p.qualifyingSessions >= 2)).length;
    const funnel = [
      { label: 'Зашли на сервер', count: totalVisitorsCohort, pct: 100, color: '#94a3b8' },
      { label: 'Задержались > 15 мин', count: over15m, pct: Math.round((over15m / funnelBase) * 100), color: '#2563eb' },
      { label: `Активные (≥ ${formatThresholdLabel(thresholdMin)})`, count: overThreshold, pct: Math.round((overThreshold / funnelBase) * 100), color: '#16a34a' },
      { label: is24h ? 'Повторный вход / >1 сессии' : '2+ активных дня', count: multiSession, pct: Math.round((multiSession / funnelBase) * 100), color: '#5f55ee' },
      { label: 'Постоянные (Core)', count: regularCohort, pct: Math.round((regularCohort / funnelBase) * 100), color: '#7b68ee' }
    ];

    // 7. 7×12 Activity Heatmap (Mon–Sun × 2-hour slots)
    const hmAll = Array.from({ length: 7 }, () => Array(12).fill(0));
    const hmActive = Array.from({ length: 7 }, () => Array(12).fill(0));
    const hmOffline = Array.from({ length: 7 }, () => Array(12).fill(false));
    allSessionsInPeriod.forEach((s) => {
      const d = dateDaysAgo(s.daysAgo);
      const monIdx = (d.getDay() + 6) % 7; // Mon=0 .. Sun=6
      const slotIdx = clamp(Math.floor((s.hour || 0) / 2), 0, 11);
      hmAll[monIdx][slotIdx]++;
      if (s.durationMin >= thresholdMin) {
        hmActive[monIdx][slotIdx]++;
      }
    });
    // Mark deterministic maintenance/offline night windows (04:00–06:00) where server logged 0 sessions
    const zeroMaintCandidates = [];
    for (let di = 0; di < 7; di++) {
      if (hmAll[di][2] === 0) zeroMaintCandidates.push(di);
    }
    const maintDays = zeroMaintCandidates
      .map((di) => ({ di, rank: hashString(`${dataset.serverId}:offline:${di}`) }))
      .sort((a, b) => a.rank - b.rank)
      .slice(0, 2);
    maintDays.forEach(({ di }) => {
      hmOffline[di][2] = true;
    });
    // Fallback: if 04:00 slot always had sessions, mark up to 2 zero-session night slots (02:00/06:00) so offline state stays distinguishable when present
    if (!maintDays.length) {
      const altCandidates = [];
      for (let di = 0; di < 7; di++) {
        for (const hi of [1, 3]) {
          if (hmAll[di][hi] === 0) {
            altCandidates.push({ di, hi, rank: hashString(`${dataset.serverId}:offline:${di}:${hi}`) });
          }
        }
      }
      altCandidates
        .sort((a, b) => a.rank - b.rank)
        .slice(0, 2)
        .forEach(({ di, hi }) => {
          hmOffline[di][hi] = true;
        });
    }

    // 8. Cohort Retention Matrix (5 weekly cohorts)
    const cohorts = [];
    for (let w = 0; w < 5; w++) {
      const startDaysAgo = w * 7 + 6;
      const endDaysAgo = w * 7;
      const label = `${formatShortDate(startDaysAgo)}–${formatShortDate(endDaysAgo)}`;
      const jitter = (seed) => {
        const r = mulberry32(hashString(`${dataset.serverId}:coh:${w}:${seed}`))();
        return Math.round(r * 8 - 4);
      };
      const baseSize = Math.max(18, Math.round(dataset.newPlayersToday * (5.8 + (w % 2 === 0 ? 0.6 : -0.3))));
      cohorts.push({
        label,
        size: baseSize,
        d1: clamp(d1 + jitter(1), 35, 96),
        d3: w === 0 ? null : clamp(Math.round((d1 + d7) / 2) + jitter(2), 25, 90),
        d7: w === 0 ? null : clamp(d7 + jitter(3), 20, 86),
        d14: w < 2 ? null : clamp(Math.round(d7 - 11) + jitter(4), 14, 78),
        d30: w < 4 ? null : clamp(d30 + jitter(5), 10, 68)
      });
    }

    // 9. Filtered & Sorted Player Directory Rows
    const q = String(ui.search || '').trim().toLowerCase();
    const minSess = Math.max(0, Number(ui.minSessions) || 0);
    const selectedBucket = ui.bucketFilter ? DURATION_BUCKETS.find((b) => b.id === ui.bucketFilter) : null;

    let filteredPlayers = enrichedPlayers.filter((p) => {
      if (ui.onlineOnly && !p.isOnlineNow) return false;
      if (ui.segment !== 'all' && ui.segment !== 'at-risk' && p.segment !== ui.segment) return false;
      if (ui.segment === 'at-risk' && p.segment !== 'at-risk') return false;
      if (ui.segment === 'all' && minSess > 0 && p.sessionsCount < minSess && p.segment !== 'at-risk') return false;
      if (ui.segment !== 'all' && ui.segment !== 'at-risk' && minSess > 0 && p.sessionsCount < minSess) return false;
      if (selectedBucket && !(p.maxSessionMin >= selectedBucket.min && p.maxSessionMin < selectedBucket.max)) return false;
      if (q) {
        const hay = `${p.nick} ${p.clan} ${p.role} ${SEGMENT_META[p.segment]?.full || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sortKey = ui.sortBy || 'totalPlayMin';
    const dir = ui.sortDir === 'asc' ? 1 : -1;
    filteredPlayers.sort((a, b) => {
      let va = a[sortKey];
      let vb = b[sortKey];
      if (typeof va === 'string') return va.localeCompare(vb, 'ru') * dir;
      return ((Number(va) || 0) - (Number(vb) || 0)) * dir;
    });

    return {
      window: win,
      thresholdMin,
      is24h,
      kpis: {
        onlineNow: dataset.onlineNow,
        maxPlayers: dataset.maxPlayers,
        periodPeak,
        avgOnline,
        totalVisitorsCohort,
        activeQualifiedCohort,
        activeSharePct,
        qualifyingPlayerDays,
        regularCohort,
        regularSharePct,
        stickinessPct,
        newTotalDisplay,
        newEngagedDisplay,
        newTrialDisplay,
        newBounceDisplay,
        newEngagedPct,
        newBouncePct,
        newCohortCount: newCohortList.length,
        avgSessionMin,
        medianSessionMin,
        totalHours,
        avgLoginsPerPlayer,
        d1,
        d7,
        d30,
        atRiskCount
      },
      timeline,
      bucketRows,
      funnel,
      heatmap: { all: hmAll, active: hmActive, offline: hmOffline },
      cohorts,
      enrichedPlayers,
      filteredPlayers
    };
  }

  // =========================================================================
  // 6. Tooltip & Export Helpers
  // =========================================================================

  function ensureTooltip() {
    if (tooltipEl && document.body.contains(tooltipEl)) return tooltipEl;
    tooltipEl = document.createElement('div');
    tooltipEl.className = 'pa-tooltip is-hidden';
    tooltipEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(tooltipEl);
    return tooltipEl;
  }

  function showTooltip(html, clientX, clientY) {
    const tt = ensureTooltip();
    tt.innerHTML = html;
    tt.classList.remove('is-hidden');
    const rect = tt.getBoundingClientRect();
    let x = clientX + 14;
    let y = clientY - rect.height / 2;
    if (x + rect.width > window.innerWidth - 12) x = clientX - rect.width - 14;
    if (y < 10) y = 10;
    if (y + rect.height > window.innerHeight - 10) y = window.innerHeight - rect.height - 10;
    tt.style.left = `${x}px`;
    tt.style.top = `${y}px`;
  }

  function hideTooltip() {
    if (tooltipEl) tooltipEl.classList.add('is-hidden');
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCsv() {
    if (!lastComputed || !currentCtx) return;
    const srv = currentCtx.server || {};
    const ui = getUiState(srv.id);
    const headers = [
      'Ник', 'Клан', 'Роль', 'Онлайн', 'Сегмент',
      'Сессий', 'Всего минут', 'Средняя сессия (мин)',
      `Дней >= ${ui.thresholdMin}м`, 'Серия (дн)', 'Был последний раз (дн назад)'
    ];
    const rows = lastComputed.filteredPlayers.map((p) => [
      p.nick,
      p.clan,
      p.role,
      p.isOnlineNow ? 'Да' : 'Нет',
      (SEGMENT_META[p.segment] && SEGMENT_META[p.segment].full) || p.segment,
      p.sessionsCount,
      p.totalPlayMin,
      p.avgSessionMin,
      p.qualifyingDays,
      p.streakDays,
      p.daysAgoLastSeen
    ]);
    const csvLine = (arr) => arr.map((v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`).join(';');
    const bom = '\uFEFF';
    const content = bom + [csvLine(headers), ...rows.map(csvLine)].join('\r\n');
    downloadFile(`laconio-players-${srv.id || 'server'}-${ui.period}.csv`, content, 'text/csv;charset=utf-8');
    if (currentCtx.showToast) currentCtx.showToast(`Экспортировано ${rows.length} строк в CSV`, 'success');
  }

  function exportJson() {
    if (!lastComputed || !currentCtx) return;
    const srv = currentCtx.server || {};
    const ui = getUiState(srv.id);
    const payload = {
      exportedAt: new Date().toISOString(),
      server: { id: srv.id, name: srv.name },
      filters: {
        period: ui.period,
        thresholdMin: ui.thresholdMin,
        segment: ui.segment,
        minSessions: ui.minSessions,
        onlineOnly: ui.onlineOnly
      },
      kpis: lastComputed.kpis,
      timeline: lastComputed.timeline,
      playersCount: lastComputed.filteredPlayers.length,
      players: lastComputed.filteredPlayers.map((p) => ({
        nick: p.nick,
        clan: p.clan,
        segment: p.segment,
        sessionsCount: p.sessionsCount,
        totalPlayMin: p.totalPlayMin,
        qualifyingDays: p.qualifyingDays,
        streakDays: p.streakDays,
        isOnlineNow: p.isOnlineNow
      }))
    };
    downloadFile(`laconio-players-${srv.id || 'server'}-${ui.period}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    if (currentCtx.showToast) currentCtx.showToast('Отчёт сохранён в JSON', 'success');
  }

  // =========================================================================
  // 7. SVG & Component Renderers
  // =========================================================================

  function buildSmoothPath(points) {
    if (!points.length) return '';
    if (points.length === 1) return `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
    let d = `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
    }
    return d;
  }

  function renderMainTimelineChart(computed, ui) {
    const pts = computed.timeline || [];
    const vis = ui.seriesVisible;
    const isCryptoMode = ui.chartMode === 'candle' || ui.chartMode === 'baseline';
    const W = Math.max(820, Math.min(1680, Math.round(((mountedContainer && mountedContainer.clientWidth) || 1280) - 64)));
    const H = 220;
    const padL = 38;
    const padR = isCryptoMode ? 48 : 16;
    const padT = 14;
    const padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const primaryKey = vis.active ? 'active' : (vis.total ? 'total' : (vis.regular ? 'regular' : 'newPlayers'));
    const candles = [];
    let prevClose = 0;
    pts.forEach((p, i) => {
      const close = Number(p[primaryKey]) || 0;
      const openSeed = (hashString(`${computed.serverId || 'srv'}:o0:${primaryKey}`) % 16) / 100;
      const open = i === 0 ? Math.max(0, Math.round(close * (0.92 + openSeed))) : prevClose;
      const hiSeed = (hashString(`${p.label}:hi:${i}:${primaryKey}`) % 10) / 100;
      const loSeed = (hashString(`${p.label}:lo:${i}:${primaryKey}`) % 10) / 100;
      const swingUp = Math.max(2, Math.round(Math.max(open, close) * (0.05 + hiSeed)));
      const swingDn = Math.max(2, Math.round(Math.min(open, close) * (0.05 + loSeed)));
      let high = Math.max(open, close) + swingUp;
      if (primaryKey === 'active' && (p.total || 0) > Math.max(open, close)) {
        high = Math.min(p.total, high);
      }
      const low = Math.max(0, Math.min(open, close) - swingDn);
      const deltaPct = open > 0 ? Math.round(((close - open) / open) * 1000) / 10 : (close > 0 ? 100 : 0);
      candles.push({ open, high, low, close, isUp: close >= open, deltaPct, vol: p.total || p.newPlayers || close });
      prevClose = close;
    });
    const baselineVal = pts.length
      ? Math.round(pts.reduce((acc, p) => acc + (Number(p[primaryKey]) || 0), 0) / pts.length)
      : 0;
    computed._primaryKey = primaryKey;
    computed._candles = candles;
    computed._baselineVal = baselineVal;

    const maxVal = Math.max(
      10,
      ...pts.map((p, i) => {
        if (ui.chartMode === 'candle' && candles[i]) {
          return candles[i].high;
        }
        if (ui.chartMode === 'baseline') {
          return Math.max(Number(p[primaryKey]) || 0, baselineVal);
        }
        return Math.max(
          vis.total ? p.total : 0,
          vis.active ? p.active : 0,
          vis.regular ? p.regular : 0,
          vis.newPlayers ? p.newPlayers : 0
        );
      })
    );
    const yMax = Math.ceil(maxVal / 10) * 10 || 10;
    const xAt = (i) => padL + (pts.length > 1 ? (i / (pts.length - 1)) * plotW : plotW / 2);
    const yAt = (v) => padT + (1 - clamp(v / yMax, 0, 1)) * plotH;

    const gridLevels = [0, 0.25, 0.5, 0.75, 1];
    const gridHtml = gridLevels.map((frac) => {
      const val = Math.round(yMax * frac);
      const y = yAt(val).toFixed(1);
      return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border-hairline)" stroke-dasharray="${frac === 0 ? '' : '3 3'}" />
        <text x="${padL - 7}" y="${(Number(y) + 3.5).toFixed(1)}" text-anchor="end" font-size="10.5" fill="var(--text-muted)">${val}</text>
      `;
    }).join('');

    const stepX = pts.length > 16 ? Math.ceil(pts.length / 10) : (pts.length > 10 ? 2 : 1);
    const xLabelsHtml = pts.map((p, i) => {
      if (i % stepX !== 0 && i !== pts.length - 1) return '';
      return `<text x="${xAt(i).toFixed(1)}" y="${H - 7}" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">${esc(p.label)}</text>`;
    }).join('');

    let seriesHtml = '';
    let extraDefs = '';

    if (ui.chartMode === 'candle' && pts.length) {
      const maxVol = Math.max(1, ...candles.map((c) => c.vol));
      const slotW = pts.length > 1 ? plotW / (pts.length - 1) : plotW;
      const bodyW = clamp(slotW * 0.44, 5, 22);
      const volW = clamp(slotW * 0.36, 4, 18);
      const volMaxH = plotH * 0.22;

      // Subtle volume bars at bottom
      const volHtml = candles.map((c, i) => {
        const cx = xAt(i);
        const h = Math.max(2, (c.vol / maxVol) * volMaxH);
        const y = padT + plotH - h;
        const fill = c.isUp ? '#22c55e' : '#ef4444';
        return `<rect x="${(cx - volW / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${volW.toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="${fill}" opacity="0.16" />`;
      }).join('');

      // Candlesticks (wicks + bodies)
      const candleHtml = candles.map((c, i) => {
        const cx = xAt(i);
        const color = c.isUp ? '#22c55e' : '#ef4444';
        const yHi = yAt(c.high);
        const yLo = yAt(c.low);
        const yO = yAt(c.open);
        const yC = yAt(c.close);
        const bodyTop = Math.min(yO, yC);
        const bodyH = Math.max(3, Math.abs(yC - yO));
        return `
          <line x1="${cx.toFixed(1)}" y1="${yHi.toFixed(1)}" x2="${cx.toFixed(1)}" y2="${yLo.toFixed(1)}" stroke="${color}" stroke-width="1.5" stroke-linecap="round" />
          <rect x="${(cx - bodyW / 2).toFixed(1)}" y="${bodyTop.toFixed(1)}" width="${bodyW.toFixed(1)}" height="${bodyH.toFixed(1)}" rx="1.5" fill="${color}" />
        `;
      }).join('');

      // MA-3 trend line
      const maPts = candles.map((c, i) => {
        const start = Math.max(0, i - 2);
        const slice = candles.slice(start, i + 1);
        const avg = slice.reduce((acc, s) => acc + s.close, 0) / slice.length;
        return { x: xAt(i), y: yAt(avg) };
      });
      const maPath = buildSmoothPath(maPts);

      // Last value horizontal guide + TradingView pill tag on right edge
      const lastC = candles[candles.length - 1];
      const yLast = yAt(lastC.close);
      const lastColor = lastC.isUp ? '#16a34a' : '#dc2626';
      const lastPillHtml = `
        <line x1="${padL}" y1="${yLast.toFixed(1)}" x2="${W - padR}" y2="${yLast.toFixed(1)}" stroke="${lastColor}" stroke-width="1" stroke-dasharray="3 3" opacity="0.65" />
        <rect x="${(W - padR + 4).toFixed(1)}" y="${(yLast - 9.5).toFixed(1)}" width="40" height="19" rx="4" fill="${lastColor}" />
        <text x="${(W - padR + 24).toFixed(1)}" y="${(yLast + 3.8).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="600" fill="#ffffff">${lastC.close}</text>
      `;

      seriesHtml = `
        ${volHtml}
        ${candleHtml}
        <path d="${maPath}" fill="none" stroke="#f59e0b" stroke-width="1.4" stroke-dasharray="3 2" opacity="0.72" />
        ${lastPillHtml}
      `;
    } else if (ui.chartMode === 'baseline' && pts.length) {
      const yBase = yAt(baselineVal);
      const curvePts = pts.map((p, i) => ({ x: xAt(i), y: yAt(Number(p[primaryKey]) || 0) }));
      const lineD = buildSmoothPath(curvePts);
      const areaD = `${lineD} L${xAt(pts.length - 1).toFixed(1)},${yBase.toFixed(1)} L${xAt(0).toFixed(1)},${yBase.toFixed(1)} Z`;

      extraDefs = `
        <clipPath id="paBaseAbove">
          <rect x="${padL - 2}" y="${padT - 6}" width="${plotW + 4}" height="${Math.max(0, yBase - padT + 6).toFixed(1)}" />
        </clipPath>
        <clipPath id="paBaseBelow">
          <rect x="${padL - 2}" y="${yBase.toFixed(1)}" width="${plotW + 4}" height="${Math.max(0, padT + plotH - yBase + 6).toFixed(1)}" />
        </clipPath>
        <linearGradient id="paBaseGreenGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#22c55e" stop-opacity="0.32" />
          <stop offset="100%" stop-color="#22c55e" stop-opacity="0.02" />
        </linearGradient>
        <linearGradient id="paBaseRedGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ef4444" stop-opacity="0.02" />
          <stop offset="100%" stop-color="#ef4444" stop-opacity="0.30" />
        </linearGradient>
      `;

      const lastVal = Number(pts[pts.length - 1][primaryKey]) || 0;
      const lastX = xAt(pts.length - 1);
      const lastY = yAt(lastVal);
      const lastUp = lastVal >= baselineVal;
      const lastColor = lastUp ? '#16a34a' : '#dc2626';

      seriesHtml = `
        <g clip-path="url(#paBaseAbove)">
          <path d="${areaD}" fill="url(#paBaseGreenGrad)" />
          <path d="${lineD}" fill="none" stroke="#22c55e" stroke-width="2.2" stroke-linejoin="round" />
        </g>
        <g clip-path="url(#paBaseBelow)">
          <path d="${areaD}" fill="url(#paBaseRedGrad)" />
          <path d="${lineD}" fill="none" stroke="#ef4444" stroke-width="2.2" stroke-linejoin="round" />
        </g>
        <line x1="${padL}" y1="${yBase.toFixed(1)}" x2="${W - padR}" y2="${yBase.toFixed(1)}" stroke="var(--text-muted)" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.85" />
        <rect x="${(padL + 6).toFixed(1)}" y="${(yBase - 18).toFixed(1)}" width="66" height="16" rx="4" fill="var(--bg-card)" stroke="var(--border-card)" stroke-width="1" />
        <text x="${(padL + 39).toFixed(1)}" y="${(yBase - 6.5).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--text-secondary)">Средн. ${baselineVal}</text>
        <circle cx="${lastX.toFixed(1)}" cy="${lastY.toFixed(1)}" r="6" fill="${lastColor}" opacity="0.22" />
        <circle cx="${lastX.toFixed(1)}" cy="${lastY.toFixed(1)}" r="3.4" fill="${lastColor}" stroke="var(--bg-card)" stroke-width="1.5" />
        <rect x="${(W - padR + 4).toFixed(1)}" y="${(lastY - 9.5).toFixed(1)}" width="40" height="19" rx="4" fill="${lastColor}" />
        <text x="${(W - padR + 24).toFixed(1)}" y="${(lastY + 3.8).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="600" fill="#ffffff">${lastVal}</text>
      `;
    } else if (ui.chartMode === 'bar') {
      const groupW = pts.length > 0 ? Math.min(40, (plotW / pts.length) * 0.76) : 20;
      const activeKeys = ['total', 'active', 'regular', 'newPlayers'].filter((k) => vis[k]);
      const barColors = { total: '#94a3b8', active: '#16a34a', regular: '#7b68ee', newPlayers: '#2563eb' };
      const bw = activeKeys.length ? Math.max(2, (groupW - (activeKeys.length - 1) * 1.5) / activeKeys.length) : 4;
      seriesHtml = pts.map((p, i) => {
        const cx = xAt(i);
        const startX = cx - groupW / 2;
        return activeKeys.map((k, ki) => {
          const val = p[k] || 0;
          const h = Math.max(0, plotH - (yAt(val) - padT));
          const x = (startX + ki * (bw + 1.5)).toFixed(1);
          const y = yAt(val).toFixed(1);
          return `<rect x="${x}" y="${y}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${barColors[k]}" opacity="${k === 'total' ? '0.45' : '0.88'}" />`;
        }).join('');
      }).join('');
    } else {
      const buildLine = (key) => pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt(p[key] || 0).toFixed(1)}`).join(' ');
      if (vis.total && pts.length) {
        const lineD = buildLine('total');
        const areaD = `${lineD} L${xAt(pts.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)} L${xAt(0).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;
        seriesHtml += `<path d="${areaD}" fill="url(#paTotalGrad)" />`;
        seriesHtml += `<path d="${lineD}" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-dasharray="4 3" stroke-linejoin="round" />`;
      }
      if (vis.active && pts.length) {
        const lineD = buildLine('active');
        const areaD = `${lineD} L${xAt(pts.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)} L${xAt(0).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;
        seriesHtml += `<path d="${areaD}" fill="url(#paActiveGrad)" />`;
        seriesHtml += `<path d="${lineD}" fill="none" stroke="#16a34a" stroke-width="2.3" stroke-linejoin="round" />`;
      }
      if (vis.regular && pts.length) {
        seriesHtml += `<path d="${buildLine('regular')}" fill="none" stroke="#7b68ee" stroke-width="2.1" stroke-linejoin="round" />`;
      }
      if (vis.newPlayers && pts.length) {
        seriesHtml += `<path d="${buildLine('newPlayers')}" fill="none" stroke="#2563eb" stroke-width="1.9" stroke-linejoin="round" />`;
      }
      if (pts.length <= 20) {
        seriesHtml += pts.map((p, i) => {
          const x = xAt(i).toFixed(1);
          return `
            ${vis.active ? `<circle cx="${x}" cy="${yAt(p.active).toFixed(1)}" r="3.2" fill="#16a34a" />` : ''}
            ${vis.regular ? `<circle cx="${x}" cy="${yAt(p.regular).toFixed(1)}" r="2.8" fill="#7b68ee" />` : ''}
            ${vis.newPlayers ? `<circle cx="${x}" cy="${yAt(p.newPlayers).toFixed(1)}" r="2.6" fill="#2563eb" />` : ''}
          `;
        }).join('');
      }
    }

    const hitW = pts.length > 1 ? Math.max(14, plotW / pts.length) : plotW;
    const hitHtml = pts.map((p, i) => {
      const cx = xAt(i);
      return `<rect x="${(cx - hitW / 2).toFixed(1)}" y="${padT}" width="${hitW.toFixed(1)}" height="${plotH}" fill="transparent" style="cursor:crosshair" data-pa-chart-idx="${i}" />`;
    }).join('');

    return `
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Динамика онлайна и активности игроков">
        <defs>
          <linearGradient id="paActiveGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#16a34a" stop-opacity="0.22" />
            <stop offset="100%" stop-color="#16a34a" stop-opacity="0.01" />
          </linearGradient>
          <linearGradient id="paTotalGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#94a3b8" stop-opacity="0.16" />
            <stop offset="100%" stop-color="#94a3b8" stop-opacity="0.01" />
          </linearGradient>
          ${extraDefs}
        </defs>
        ${gridHtml}
        ${seriesHtml}
        ${xLabelsHtml}
        ${hitHtml}
      </svg>
    `;
  }

  function renderFilterBar(ui, computed) {
    const periods = [
      { id: '24h', label: '24ч' },
      { id: '7d', label: '7д' },
      { id: '14d', label: '14д' },
      { id: '30d', label: '30д' },
      { id: '90d', label: '90д' },
      { id: 'custom', label: 'Свой' }
    ];
    const thresholds = [
      { val: 30, label: '≥30м' },
      { val: 60, label: '≥1ч' },
      { val: 120, label: '≥2ч' },
      { val: 180, label: '≥3ч' }
    ];

    const hasActiveExtraFilters =
      ui.segment !== 'all' ||
      Boolean(ui.bucketFilter) ||
      ui.minSessions > 1 ||
      ui.onlineOnly ||
      Boolean(ui.search.trim()) ||
      ui.thresholdMin !== 60 ||
      ui.period !== '7d';

    const chips = [];
    if (ui.bucketFilter) {
      const b = DURATION_BUCKETS.find((x) => x.id === ui.bucketFilter);
      if (b) chips.push(`<span class="pa-chip">Длительность: ${esc(b.label)} <button type="button" data-pa-clear-bucket aria-label="Снять фильтр длительности">×</button></span>`);
    }
    if (ui.segment !== 'all') {
      const sm = SEGMENT_META[ui.segment];
      chips.push(`<span class="pa-chip">Сегмент: ${esc(sm ? sm.label : ui.segment)} <button type="button" data-pa-clear-segment aria-label="Снять фильтр сегмента">×</button></span>`);
    }
    if (ui.onlineOnly) {
      chips.push(`<span class="pa-chip">Только онлайн <button type="button" data-pa-toggle-online aria-label="Показать всех">×</button></span>`);
    }

    return `
      <div class="pa-filter-bar">
        <div class="pa-filter-row">
          <div class="pa-filter-group">
            <span class="pa-filter-label">Период</span>
            <div class="pa-seg" role="group" aria-label="Выбор периода">
              ${periods.map((p) => `<button type="button" class="pa-seg-btn ${ui.period === p.id ? 'is-active' : ''}" data-pa-period="${p.id}">${p.label}</button>`).join('')}
            </div>
            ${ui.period === 'custom' ? `
              <div class="pa-custom-dates">
                <input type="date" id="pa-date-from" value="${esc(ui.customFrom)}" aria-label="Дата начала" />
                <span>—</span>
                <input type="date" id="pa-date-to" value="${esc(ui.customTo)}" aria-label="Дата окончания" />
              </div>
            ` : ''}
          </div>

          <div class="pa-filter-group">
            <span class="pa-filter-label" title="Минимальная длительность игры, чтобы считать игрока реально активным">Порог активности</span>
            <div class="pa-seg" role="group" aria-label="Порог активной сессии">
              ${thresholds.map((t) => `<button type="button" class="pa-seg-btn ${ui.thresholdMin === t.val ? 'is-active' : ''}" data-pa-threshold="${t.val}">${t.label}</button>`).join('')}
            </div>
            <div class="pa-threshold-custom ${![30, 60, 120, 180].includes(ui.thresholdMin) ? 'is-custom-active' : ''}" data-pa-threshold-stepper="1" title="Задать свой порог в минутах (кнопки ±5м, колесо мыши или ввод вручную; Shift — шаг 15м)">
              <span class="pa-threshold-prefix">свой</span>
              <button type="button" class="pa-step-btn" data-pa-threshold-step="-5" aria-label="Уменьшить порог на 5 минут" ${ui.thresholdMin <= 5 ? 'disabled' : ''}>−</button>
              <div class="pa-threshold-val-wrap">
                <input id="pa-threshold-input" type="text" inputmode="numeric" pattern="[0-9]*" value="${esc(ui.thresholdMin)}" aria-label="Свой порог в минутах" />
                <span class="pa-threshold-unit">м</span>
              </div>
              <button type="button" class="pa-step-btn" data-pa-threshold-step="5" aria-label="Увеличить порог на 5 минут" ${ui.thresholdMin >= 600 ? 'disabled' : ''}>+</button>
            </div>
          </div>
        </div>

        <div class="pa-filter-row">
          <div class="pa-filter-group">
            <span class="pa-filter-label">Сегмент</span>
            <select id="pa-segment-select" class="pa-select" aria-label="Фильтр по сегменту">
              <option value="all" ${ui.segment === 'all' ? 'selected' : ''}>Все игроки</option>
              <option value="regular" ${ui.segment === 'regular' ? 'selected' : ''}>Постоянные (Core)</option>
              <option value="active" ${ui.segment === 'active' ? 'selected' : ''}>Активные (≥${esc(formatThresholdLabel(ui.thresholdMin))})</option>
              <option value="new-engaged" ${ui.segment === 'new-engaged' ? 'selected' : ''}>Новые · вовлечённые</option>
              <option value="new-trial" ${ui.segment === 'new-trial' ? 'selected' : ''}>Новые · пробный визит</option>
              <option value="new-bounce" ${ui.segment === 'new-bounce' ? 'selected' : ''}>Новые · короткий (<15м)</option>
              <option value="at-risk" ${ui.segment === 'at-risk' ? 'selected' : ''}>Риск оттока</option>
            </select>
          </div>

          <div class="pa-filter-group">
            <span class="pa-filter-label">Мин. сессий</span>
            <select id="pa-min-sessions" class="pa-select" aria-label="Минимум сессий">
              <option value="0" ${ui.minSessions === 0 ? 'selected' : ''}>Любое</option>
              <option value="1" ${ui.minSessions === 1 ? 'selected' : ''}>1+</option>
              <option value="2" ${ui.minSessions === 2 ? 'selected' : ''}>2+</option>
              <option value="3" ${ui.minSessions === 3 ? 'selected' : ''}>3+</option>
              <option value="5" ${ui.minSessions === 5 ? 'selected' : ''}>5+</option>
              <option value="10" ${ui.minSessions === 10 ? 'selected' : ''}>10+</option>
            </select>
          </div>

          <button type="button" class="pa-toggle-chip ${ui.onlineOnly ? 'is-active' : ''}" data-pa-toggle-online>
            <span class="pa-dot ${ui.onlineOnly ? 'is-online' : ''}"></span>
            <span>Только онлайн</span>
          </button>

          <div class="pa-search-wrap">
            ${icon('search', 13)}
            <input id="pa-search-input" class="pa-search-input" type="search" placeholder="Поиск по нику, клану, роли..." value="${esc(ui.search)}" autocomplete="off" />
          </div>

          ${hasActiveExtraFilters ? `<button type="button" class="pa-reset-btn" data-pa-reset>Сбросить фильтры</button>` : ''}
        </div>

        ${chips.length ? `<div class="pa-active-chips">${chips.join('')}</div>` : ''}
      </div>
    `;
  }

  function renderKpiStrip(computed) {
    const k = computed.kpis;
    const tLabel = formatThresholdLabel(computed.thresholdMin);
    const loadPct = k.maxPlayers ? Math.round((k.onlineNow / k.maxPlayers) * 100) : 0;

    return `
      <div class="pa-kpi-grid">
        <div class="pa-kpi-card is-accent-purple">
          <div class="pa-kpi-label"><span>Онлайн сейчас</span><span>Пик ${k.periodPeak}</span></div>
          <div class="pa-kpi-val">${k.onlineNow} <span class="pa-kpi-val-muted">/ ${k.maxPlayers}</span><span class="pa-kpi-delta is-neutral">${loadPct}%</span></div>
          <div class="pa-kpi-meter"><div class="pa-kpi-meter-fill" style="width:${clamp(loadPct, 0, 100)}%"></div></div>
          <div class="pa-kpi-sub">Средний онлайн (${esc(computed.window.label.toLowerCase())}): <strong>${k.avgOnline}</strong></div>
        </div>

        <div class="pa-kpi-card is-accent-green">
          <div class="pa-kpi-label"><span>Активные ≥ ${esc(tLabel)}</span><span>${k.activeSharePct}% зашедших</span></div>
          <div class="pa-kpi-val">${k.activeQualifiedCohort} <span class="pa-kpi-val-muted">из ${k.totalVisitorsCohort}</span><span class="pa-kpi-delta is-up">≥ ${esc(tLabel)}</span></div>
          <div class="pa-kpi-meter"><div class="pa-kpi-meter-fill is-green" style="width:${clamp(k.activeSharePct, 0, 100)}%"></div></div>
          <div class="pa-kpi-sub">Человеко-дней с игрой ≥ ${esc(tLabel)}: <strong>${k.qualifyingPlayerDays}</strong></div>
        </div>

        <div class="pa-kpi-card is-accent-purple">
          <div class="pa-kpi-label"><span>Постоянные (Core)</span><span>DAU/MAU ${k.stickinessPct}%</span></div>
          <div class="pa-kpi-val">${k.regularCohort} <span class="pa-kpi-val-muted">(${k.regularSharePct}% активных)</span></div>
          <div class="pa-kpi-meter"><div class="pa-kpi-meter-fill" style="width:${clamp(k.regularSharePct, 0, 100)}%"></div></div>
          <div class="pa-kpi-sub">Регулярно возвращаются · Риск оттока: <strong>${k.atRiskCount}</strong></div>
        </div>

        <div class="pa-kpi-card is-accent-blue">
          <div class="pa-kpi-label"><span>Новые игроки</span><span>${computed.is24h ? 'Сегодня' : esc(computed.window.label)}</span></div>
          <div class="pa-kpi-val">+${k.newTotalDisplay} <span class="pa-kpi-delta is-up">${k.newEngagedPct}% ≥ ${esc(tLabel)}</span></div>
          <div class="pa-kpi-meter"><div class="pa-kpi-meter-fill is-blue" style="width:${clamp(k.newEngagedPct, 0, 100)}%"></div></div>
          <div class="pa-kpi-sub">Вовлечены: <strong>${k.newEngagedDisplay}</strong> · Проба: <strong>${k.newTrialDisplay}</strong> · &lt;15м: <strong>${k.newBounceDisplay}</strong> (${k.newBouncePct}%)</div>
        </div>

        <div class="pa-kpi-card is-accent-amber">
          <div class="pa-kpi-label"><span>Длительность сессий</span><span>${k.totalHours} ч всего</span></div>
          <div class="pa-kpi-val">${esc(formatDuration(k.avgSessionMin))} <span class="pa-kpi-val-muted">мед. ${esc(formatDuration(k.medianSessionMin))}</span></div>
          <div class="pa-kpi-meter"><div class="pa-kpi-meter-fill is-amber" style="width:${clamp(Math.round((k.avgSessionMin / 180) * 100), 5, 100)}%"></div></div>
          <div class="pa-kpi-sub">В среднем <strong>${k.avgLoginsPerPlayer}</strong> сессии на игрока за период</div>
        </div>

        <div class="pa-kpi-card is-accent-green">
          <div class="pa-kpi-label"><span>Удержание (Retention)</span><span>D7: ${k.d7}%</span></div>
          <div class="pa-kpi-val">${k.d7}% <span class="pa-kpi-delta is-up">D1: ${k.d1}%</span></div>
          <div class="pa-kpi-meter"><div class="pa-kpi-meter-fill is-green" style="width:${clamp(k.d7, 0, 100)}%"></div></div>
          <div class="pa-kpi-sub">D1: <strong>${k.d1}%</strong> · D7: <strong>${k.d7}%</strong> · D30: <strong>${k.d30}%</strong></div>
        </div>
      </div>
    `;
  }

  function renderPlayersTableRows(players, thresholdMin) {
    if (!players.length) {
      return `<tr><td colspan="7"><div class="pa-empty">По выбранным фильтрам игроки не найдены. Попробуйте уменьшить порог активности или сбросить фильтры.</div></td></tr>`;
    }
    const maxPlay = Math.max(60, ...players.map((p) => p.totalPlayMin));
    return players.map((p) => {
      const seg = SEGMENT_META[p.segment] || SEGMENT_META.inactive;
      const fillPct = clamp(Math.round((p.totalPlayMin / maxPlay) * 100), 4, 100);
      return `
        <tr class="pa-player-row" data-pa-player-id="${esc(p.id)}" title="Открыть историю сессий игрока ${esc(p.nick)}">
          <td>
            <div class="pa-player-cell">
              <span class="pa-avatar" style="background:${esc(p.color)}">
                ${esc(initials(p.nick))}
                ${p.isOnlineNow ? '<span class="pa-avatar-dot" aria-label="В сети"></span>' : ''}
              </span>
              <div class="pa-player-info">
                <span class="pa-player-nick">${esc(p.nick)}</span>
                <span class="pa-player-meta">${esc(p.clan)} · ${esc(p.role)}</span>
              </div>
            </div>
          </td>
          <td><span class="pa-seg-badge ${seg.cls}">${esc(seg.label)}</span></td>
          <td class="pa-num"><strong>${p.sessionsCount}</strong></td>
          <td>
            <div class="pa-playtime-bar">
              <span class="pa-num" style="font-weight:600;color:var(--text-primary)">${esc(formatDuration(p.totalPlayMin))} <span style="font-weight:400;color:var(--text-muted);font-size:11px">(ср. ${esc(formatDuration(p.avgSessionMin))})</span></span>
              <div class="pa-playtime-track"><div class="pa-playtime-fill ${p.totalPlayMin >= thresholdMin ? 'is-high' : ''}" style="width:${fillPct}%"></div></div>
            </div>
          </td>
          <td>
            <span class="pa-qday-pill ${p.qualifyingDays > 0 ? 'is-good' : ''}">
              ${p.qualifyingDays} дн.
            </span>
          </td>
          <td class="pa-num">${p.streakDays > 0 ? `<strong>${p.streakDays} дн.</strong>` : '—'}</td>
          <td class="pa-num" style="white-space:nowrap">${p.isOnlineNow ? `<span style="color:var(--cu-green-text);font-weight:600">● Онлайн</span>` : esc(formatRelativeSeen(p.daysAgoLastSeen, false))}</td>
        </tr>
      `;
    }).join('');
  }

  function renderOverviewTab(computed, ui) {
    const tLabel = formatThresholdLabel(computed.thresholdMin);
    const vis = ui.seriesVisible;
    const maxBucketSessions = Math.max(1, ...computed.bucketRows.map((b) => b.sessions));

    const hmMatrix = ui.heatmapMode === 'active' ? computed.heatmap.active : computed.heatmap.all;
    const hmOffline = computed.heatmap.offline || Array.from({ length: 7 }, () => Array(12).fill(false));
    const hmPalette = loadHeatmapPalette();
    const hmMax = Math.max(1, ...hmMatrix.flat());
    const hmLevel = (v) => {
      if (v <= 0) return 'lvl-0';
      const r = v / hmMax;
      if (r < 0.2) return 'lvl-1';
      if (r < 0.4) return 'lvl-2';
      if (r < 0.62) return 'lvl-3';
      if (r < 0.82) return 'lvl-4';
      return 'lvl-5';
    };

    const topPlayers = computed.filteredPlayers.slice(0, 8);
    const cohortBg = (v) => {
      if (v == null) return '';
      if (v <= 0) return 'background: rgba(22, 163, 74, 0.06);';
      const alpha = clamp(0.10 + (v / 100) * 0.52, 0.10, 0.62);
      return `background: rgba(22, 163, 74, ${alpha.toFixed(2)});`;
    };

    const hmLevelCounts = { offline: 0, 'lvl-0': 0, 'lvl-1': 0, 'lvl-2': 0, 'lvl-3': 0, 'lvl-4': 0, 'lvl-5': 0 };
    const hmLevelLabels = {
      offline: 'Сервер отключён / техработы',
      'lvl-0': hmPalette === 'color' ? '0 / Спад (онлайн)' : 'Нет активности (0)',
      'lvl-1': 'Минимальная активность',
      'lvl-2': 'Низкая активность',
      'lvl-3': 'Средняя активность',
      'lvl-4': 'Высокая активность',
      'lvl-5': hmPalette === 'color' ? 'Пик активности' : 'Максимальная активность'
    };
    const hmCellsData = DAYS_SHORT.map((day, di) =>
      HOUR_WINDOWS.map((h, hi) => {
        const val = hmMatrix[di][hi];
        const isOffline = Boolean(hmOffline[di] && hmOffline[di][hi]);
        const levelKey = isOffline ? 'offline' : hmLevel(val);
        hmLevelCounts[levelKey] = (hmLevelCounts[levelKey] || 0) + 1;
        return { day, di, h, hi, val, isOffline, levelKey };
      })
    );
    const hmSelectedSet = new Set(Array.isArray(ui.heatmapSelectedLevels) ? ui.heatmapSelectedLevels : []);
    const renderLegendSwatch = (key) => {
      const cnt = hmLevelCounts[key] || 0;
      const sel = hmSelectedSet.has(key);
      const label = hmLevelLabels[key] || key;
      return `<button type="button" class="pa-hm-legend-box pa-hm-cell ${key === 'offline' ? 'is-offline' : key} ${sel ? 'is-selected' : ''}" data-pa-hm-legend="${key}" data-pa-hm-legend-label="${esc(label)}" data-pa-hm-legend-count="${cnt}" aria-pressed="${sel}" aria-label="${esc(label)} (${cnt} слотов)" title="${esc(label)} · ${cnt} слотов"></button>`;
    };

    return `
      <section class="pa-card">
        <div class="pa-card-head">
          <div class="pa-card-title-wrap">
            <h3 class="pa-card-title">Динамика онлайна и реально активных игроков (${esc(computed.window.label)})</h3>
            <span class="pa-card-sub">Сравнение всех заходов с теми, кто действительно играет ≥ ${esc(tLabel)}, постоянными (Core) и новыми игроками</span>
          </div>
          <div class="pa-chart-controls">
            <div class="pa-legend-list">
              <button type="button" class="pa-legend-pill ${vis.total ? '' : 'is-off'}" data-pa-series="total">
                <span class="pa-legend-swatch" style="background:#94a3b8"></span><span>${computed.is24h ? 'Общий онлайн' : 'Всего уникальных'}</span>
              </button>
              <button type="button" class="pa-legend-pill ${vis.active ? '' : 'is-off'}" data-pa-series="active">
                <span class="pa-legend-swatch" style="background:#16a34a"></span><span>Активные ≥ ${esc(tLabel)}</span>
              </button>
              <button type="button" class="pa-legend-pill ${vis.regular ? '' : 'is-off'}" data-pa-series="regular">
                <span class="pa-legend-swatch" style="background:#7b68ee"></span><span>Постоянные</span>
              </button>
              <button type="button" class="pa-legend-pill ${vis.newPlayers ? '' : 'is-off'}" data-pa-series="newPlayers">
                <span class="pa-legend-swatch" style="background:#2563eb"></span><span>Новые</span>
              </button>
            </div>
            <div class="pa-seg pa-chart-mode-seg" role="group" aria-label="Тип графика">
              <button type="button" class="pa-seg-btn ${ui.chartMode === 'line' ? 'is-active' : ''}" data-pa-chart-mode="line" aria-pressed="${ui.chartMode === 'line'}">Линии</button>
              <button type="button" class="pa-seg-btn ${ui.chartMode === 'bar' ? 'is-active' : ''}" data-pa-chart-mode="bar" aria-pressed="${ui.chartMode === 'bar'}">Столбцы</button>
              <button type="button" class="pa-seg-btn ${ui.chartMode === 'candle' ? 'is-active' : ''}" data-pa-chart-mode="candle" aria-pressed="${ui.chartMode === 'candle'}" title="Японские свечи OHLC + MA-3 + объём">Свечи</button>
              <button type="button" class="pa-seg-btn ${ui.chartMode === 'baseline' ? 'is-active' : ''}" data-pa-chart-mode="baseline" aria-pressed="${ui.chartMode === 'baseline'}" title="Базовая линия (зелёная выше среднего, красная ниже)">Базовая</button>
            </div>
          </div>
        </div>
        <div class="pa-chart-stage">
          ${renderMainTimelineChart(computed, ui)}
        </div>
      </section>

      <div class="pa-grid-main">
        <section class="pa-card">
          <div class="pa-card-head">
            <div class="pa-card-title-wrap">
              <h3 class="pa-card-title">Распределение по длительности сессий</h3>
              <span class="pa-card-sub">Нажмите на столбец, чтобы отфильтровать игроков (зелёным — ≥ ${esc(tLabel)})</span>
            </div>
          </div>
          <div class="pa-buckets">
            ${computed.bucketRows.map((b) => `
              <button type="button" class="pa-bucket-row ${b.isQualifying ? 'is-qualifying' : ''} ${ui.bucketFilter === b.id ? 'is-selected' : ''}" data-pa-bucket="${esc(b.id)}">
                <span class="pa-bucket-label">${esc(b.label)}</span>
                <div class="pa-bucket-track">
                  <div class="pa-bucket-bar" style="width:${clamp(Math.round((b.sessions / maxBucketSessions) * 100), b.sessions ? 4 : 0, 100)}%"></div>
                </div>
                <span class="pa-bucket-stats"><strong>${b.sessions}</strong> сесс. · ${b.sharePct}%</span>
              </button>
            `).join('')}
          </div>
        </section>

        <section class="pa-card">
          <div class="pa-card-head">
            <div class="pa-card-title-wrap">
              <h3 class="pa-card-title">Воронка вовлечённости</h3>
              <span class="pa-card-sub">От случайного захода до постоянного игрока сервера</span>
            </div>
          </div>
          <div class="pa-funnel">
            ${computed.funnel.map((st) => `
              <div class="pa-funnel-step">
                <div class="pa-funnel-head">
                  <span class="pa-funnel-name">${esc(st.label)}</span>
                  <span class="pa-funnel-meta"><strong>${st.count}</strong> · ${st.pct}%</span>
                </div>
                <div class="pa-funnel-track">
                  <div class="pa-funnel-fill" style="width:${clamp(st.pct, 2, 100)}%;background:${st.color}"></div>
                </div>
              </div>
            `).join('')}
          </div>
        </section>
      </div>

      <div class="pa-grid-2">
        <section class="pa-card">
          <div class="pa-card-head">
            <div class="pa-card-title-wrap">
              <h3 class="pa-card-title">Тепловая карта активности (Пн–Вс × 2ч)</h3>
              <span class="pa-card-sub">В какие часы и дни чаще играют ${ui.heatmapMode === 'active' ? `длительные сессии ≥ ${esc(tLabel)}` : 'все игроки'}</span>
            </div>
            <div class="pa-seg">
              <button type="button" class="pa-seg-btn ${ui.heatmapMode === 'active' ? 'is-active' : ''}" data-pa-hm-mode="active">Активные ≥${esc(tLabel)}</button>
              <button type="button" class="pa-seg-btn ${ui.heatmapMode === 'all' ? 'is-active' : ''}" data-pa-hm-mode="all">Все входы</button>
            </div>
          </div>
          <div class="pa-heatmap-wrap" data-pa-palette="${hmPalette}">
            <div class="pa-heatmap">
              <span></span>
              ${HOUR_WINDOWS.map((h) => `<span class="pa-hm-hour">${h}</span>`).join('')}
              ${hmCellsData.map((row, di) => `
                <span class="pa-hm-day">${DAYS_SHORT[di]}</span>
                ${row.map(({ day, h, hi, val, isOffline, levelKey }) => {
                  if (isOffline) {
                    return `<button type="button" class="pa-hm-cell is-offline" data-pa-hm-level="offline" data-pa-hm-day="${di}" data-pa-hm-hour="${hi}" data-pa-hm-val="0" data-pa-hm-offline="1" aria-label="${day} ${h}:00 — сервер отключён / нет данных"></button>`;
                  }
                  return `<button type="button" class="pa-hm-cell ${levelKey}" data-pa-hm-level="${levelKey}" data-pa-hm-day="${di}" data-pa-hm-hour="${hi}" data-pa-hm-val="${val}" aria-label="${day} ${h}:00 — ${val} сессий"></button>`;
                }).join('')}
              `).join('')}
            </div>
            <div class="pa-hm-footer">
              <div class="pa-seg pa-hm-palette-seg" role="group" aria-label="Палитра тепловой карты">
                <button type="button" class="pa-seg-btn ${hmPalette === 'mono' ? 'is-active' : ''}" data-pa-hm-palette="mono" aria-pressed="${hmPalette === 'mono'}">
                  <span class="pa-hm-swatch-dot is-mono" aria-hidden="true"></span><span>Монохром</span>
                </button>
                <button type="button" class="pa-seg-btn ${hmPalette === 'color' ? 'is-active' : ''}" data-pa-hm-palette="color" aria-pressed="${hmPalette === 'color'}">
                  <span class="pa-hm-swatch-dot is-color" aria-hidden="true"></span><span>Цветная</span>
                </button>
              </div>
              <div class="pa-hm-legend">
                ${renderLegendSwatch('offline')}
                <span>Оффлайн</span>
                <span class="pa-hm-legend-sep" aria-hidden="true"></span>
                <span>${hmPalette === 'color' ? '0 / Спад' : 'Меньше'}</span>
                ${renderLegendSwatch('lvl-0')}
                ${renderLegendSwatch('lvl-1')}
                ${renderLegendSwatch('lvl-2')}
                ${renderLegendSwatch('lvl-3')}
                ${renderLegendSwatch('lvl-4')}
                ${renderLegendSwatch('lvl-5')}
                <span>${hmPalette === 'color' ? 'Пик' : 'Больше'}</span>
                <button type="button" class="pa-hm-legend-reset ${hmSelectedSet.size > 0 ? '' : 'is-hidden'}" data-pa-hm-legend-reset="1" aria-hidden="${hmSelectedSet.size === 0}" tabindex="${hmSelectedSet.size > 0 ? '0' : '-1'}" title="Сбросить выделение">Сброс</button>
              </div>
            </div>
          </div>
        </section>

        <section class="pa-card">
          <div class="pa-card-head">
            <div class="pa-card-title-wrap">
              <h3 class="pa-card-title">Когортное удержание (Retention)</h3>
              <span class="pa-card-sub">Какая доля новых игроков возвращается на D1, D3, D7, D14 и D30</span>
            </div>
          </div>
          <div class="pa-cohort-wrap">
            <table class="pa-cohort-table">
              <thead>
                <tr>
                  <th>Когорта</th>
                  <th>Новых</th>
                  <th>D1</th>
                  <th>D3</th>
                  <th>D7</th>
                  <th>D14</th>
                  <th>D30</th>
                </tr>
              </thead>
              <tbody>
                ${computed.cohorts.map((c) => `
                  <tr>
                    <td><strong>${esc(c.label)}</strong></td>
                    <td style="text-align:center;color:var(--text-secondary)">${c.size}</td>
                    ${[c.d1, c.d3, c.d7, c.d14, c.d30].map((v) =>
                      v == null
                        ? `<td class="pa-cohort-cell is-empty">—</td>`
                        : `<td class="pa-cohort-cell" style="${cohortBg(v)}">${v}%</td>`
                    ).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section class="pa-card pa-players-card" data-pa-players-card="1">
        ${(() => {
          const allPlayers = computed.filteredPlayers;
          const total = allPlayers.length;
          const expanded = Boolean(ui.overviewPlayersExpanded);
          const pageSize = loadPlayersPageSize();
          const totalPages = Math.max(1, Math.ceil(total / pageSize));
          const page = clamp(ui.playersPage || 1, 1, totalPages);
          ui.playersPage = page;
          const rowsSlice = expanded
            ? allPlayers.slice((page - 1) * pageSize, page * pageSize)
            : topPlayers;
          const sortArrow = (key) => (ui.sortBy === key ? (ui.sortDir === 'asc' ? ' ▲' : ' ▼') : '');
          const sortCls = (key) => (expanded ? `is-sortable ${ui.sortBy === key ? 'is-sorted' : ''}` : '');
          const sortAttr = (key) => (expanded ? ` data-pa-sort="${key}"` : '');
          const rangeLabel = expanded && total > 0
            ? `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} из ${total}`
            : `${rowsSlice.length} из ${total}`;
          return `
            <div class="pa-card-head">
              <div class="pa-card-title-wrap">
                <h3 class="pa-card-title">${expanded ? `Все игроки по фильтрам (${total})` : 'Топ активных игроков по фильтрам'}</h3>
                <span class="pa-card-sub">Показано ${rangeLabel} игроков · Нажмите на строку для деталей сессий</span>
              </div>
              <div class="pa-players-head-controls">
                ${expanded ? renderPageSizeControl(pageSize) : ''}
                <button type="button" class="pa-action-btn ${expanded ? 'is-active' : ''}" data-pa-toggle-all-players="1">
                  <span>${expanded ? 'Скрыть список' : `Открыть всех (${total})`}</span>
                  ${expanded ? icon('arrowUp', 13) : icon('arrowRight', 13)}
                </button>
              </div>
            </div>
            <div class="pa-table-wrap">
              <table class="pa-table">
                <thead>
                  <tr>
                    <th class="${sortCls('nick')}"${sortAttr('nick')}>Игрок${expanded ? sortArrow('nick') : ''}</th>
                    <th class="${sortCls('segment')}"${sortAttr('segment')}>Сегмент${expanded ? sortArrow('segment') : ''}</th>
                    <th class="${sortCls('sessionsCount')}"${sortAttr('sessionsCount')}>Сессий${expanded ? sortArrow('sessionsCount') : ''}</th>
                    <th class="${sortCls('totalPlayMin')}"${sortAttr('totalPlayMin')}>Время в игре${expanded ? sortArrow('totalPlayMin') : ''}</th>
                    <th class="${sortCls('qualifyingDays')}"${sortAttr('qualifyingDays')}>Дней ≥ ${esc(tLabel)}${expanded ? sortArrow('qualifyingDays') : ''}</th>
                    <th class="${sortCls('streakDays')}"${sortAttr('streakDays')}>Серия${expanded ? sortArrow('streakDays') : ''}</th>
                    <th class="${sortCls('daysAgoLastSeen')}"${sortAttr('daysAgoLastSeen')}>Статус${expanded ? sortArrow('daysAgoLastSeen') : ''}</th>
                  </tr>
                </thead>
                <tbody>${renderPlayersTableRows(rowsSlice, computed.thresholdMin)}</tbody>
              </table>
            </div>
            ${expanded ? renderPlayersPaginationBar(total, page, pageSize) : ''}
          `;
        })()}
      </section>
    `;
  }

  function buildPageItems(current, total) {
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const items = [1];
    if (current > 3) items.push('...');
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let p = start; p <= end; p++) items.push(p);
    if (current < total - 2) items.push('...');
    items.push(total);
    return items;
  }

  function renderPageSizeControl(pageSize) {
    return `
      <div class="pa-pagesize-wrap">
        <span>Показывать:</span>
        <div class="pa-seg pa-pagesize-seg" role="group" aria-label="Игроков на странице">
          ${PLAYERS_PAGE_SIZES.map(
            (sz) => `<button type="button" class="pa-seg-btn ${pageSize === sz ? 'is-active' : ''}" data-pa-page-size="${sz}" aria-pressed="${pageSize === sz}">${sz}</button>`
          ).join('')}
        </div>
      </div>
    `;
  }

  function renderPlayersPaginationBar(totalCount, page, pageSize) {
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const safePage = clamp(page, 1, totalPages);
    const startIdx = totalCount === 0 ? 0 : (safePage - 1) * pageSize + 1;
    const endIdx = Math.min(safePage * pageSize, totalCount);
    const items = buildPageItems(safePage, totalPages);

    return `
      <div class="pa-pagination-bar" role="navigation" aria-label="Страницы списка игроков">
        <span class="pa-pag-info">Показано <strong>${startIdx}–${endIdx}</strong> из <strong>${totalCount}</strong></span>
        <div class="pa-pag-pages">
          <button type="button" class="pa-pag-btn" data-pa-page="${safePage - 1}" ${safePage <= 1 ? 'disabled' : ''} title="Предыдущая страница" aria-label="Предыдущая страница">
            ${icon('chevLeft', 14)}
          </button>
          ${items.map((it) =>
            it === '...'
              ? '<span class="pa-pag-ellipsis" aria-hidden="true">…</span>'
              : `<button type="button" class="pa-pag-btn ${it === safePage ? 'is-active' : ''}" data-pa-page="${it}" aria-current="${it === safePage ? 'page' : 'false'}">${it}</button>`
          ).join('')}
          <button type="button" class="pa-pag-btn" data-pa-page="${safePage + 1}" ${safePage >= totalPages ? 'disabled' : ''} title="Следующая страница" aria-label="Следующая страница">
            ${icon('chevRight', 14)}
          </button>
        </div>
        <div class="pa-scroll-jump-group">
          <button type="button" class="pa-scroll-jump-btn is-hidden" data-pa-scroll-jump="top" title="В начало списка" aria-label="Прокрутить в начало списка">${icon('arrowUp', 14)}</button>
          <button type="button" class="pa-scroll-jump-btn is-hidden" data-pa-scroll-jump="bottom" title="В конец списка" aria-label="Прокрутить в конец списка">${icon('arrowDown', 14)}</button>
        </div>
      </div>
    `;
  }

  function renderPlayersTab(computed, ui) {
    const tLabel = formatThresholdLabel(computed.thresholdMin);
    const sortArrow = (key) => (ui.sortBy === key ? (ui.sortDir === 'asc' ? ' ▲' : ' ▼') : '');
    const sortCls = (key) => `is-sortable ${ui.sortBy === key ? 'is-sorted' : ''}`;
    const total = computed.filteredPlayers.length;
    const pageSize = loadPlayersPageSize();
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = clamp(ui.playersPage || 1, 1, totalPages);
    ui.playersPage = page;
    const pageSlice = computed.filteredPlayers.slice((page - 1) * pageSize, page * pageSize);

    return `
      <section class="pa-card pa-players-card" data-pa-players-card="1">
        <div class="pa-card-head">
          <div class="pa-card-title-wrap">
            <h3 class="pa-card-title">Справочник игроков и сессий (${total})</h3>
            <span class="pa-card-sub">Показано ${total ? `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)}` : '0'} из ${total} · Порог активности ≥ ${esc(tLabel)} · Нажмите на игрока для журнала сессий</span>
          </div>
          <div class="pa-players-head-controls">
            ${renderPageSizeControl(pageSize)}
            <button type="button" class="pa-action-btn" data-pa-tab="overview">
              <span>К обзору</span>
            </button>
          </div>
        </div>
        <div class="pa-table-wrap">
          <table class="pa-table">
            <thead>
              <tr>
                <th class="${sortCls('nick')}" data-pa-sort="nick">Игрок${sortArrow('nick')}</th>
                <th class="${sortCls('segment')}" data-pa-sort="segment">Сегмент${sortArrow('segment')}</th>
                <th class="${sortCls('sessionsCount')}" data-pa-sort="sessionsCount">Сессий${sortArrow('sessionsCount')}</th>
                <th class="${sortCls('totalPlayMin')}" data-pa-sort="totalPlayMin">Время в игре${sortArrow('totalPlayMin')}</th>
                <th class="${sortCls('qualifyingDays')}" data-pa-sort="qualifyingDays">Дней ≥ ${esc(tLabel)}${sortArrow('qualifyingDays')}</th>
                <th class="${sortCls('streakDays')}" data-pa-sort="streakDays">Серия${sortArrow('streakDays')}</th>
                <th class="${sortCls('daysAgoLastSeen')}" data-pa-sort="daysAgoLastSeen">Последний вход${sortArrow('daysAgoLastSeen')}</th>
              </tr>
            </thead>
            <tbody>${renderPlayersTableRows(pageSlice, computed.thresholdMin)}</tbody>
          </table>
        </div>
        ${renderPlayersPaginationBar(total, page, pageSize)}
      </section>
    `;
  }

  function renderTelemetryTab(srv) {
    const metrics = loadTelemetryMetrics(srv);
    const calcLabels = {
      unique_players: 'Уникальные игроки',
      count: 'Количество событий',
      duration: 'Длительность / время'
    };
    const statusMeta = {
      ready: { label: 'Схема готова', cls: 'is-ready' },
      planned: { label: 'Запланировано', cls: 'is-planned' },
      paused: { label: 'На паузе', cls: 'is-paused' }
    };

    return `
      <div class="pa-telemetry-banner">
        <div style="display:flex;flex-direction:column;gap:4px;max-width:720px">
          <strong style="font-size:14px;color:var(--text-primary)">Единый хаб телеметрии и кастомных событий сервера</strong>
          <span style="font-size:12.5px;color:var(--text-secondary)">
            Сюда можно подключать любые будущие метрики: участие в ивентах, выполнение заданий, экономические действия, PvP-бои, время в конкретных режимах и прохождение обучения новичками. Пока данные сохраняются как реестр метрик в <code>localStorage</code> для дальнейшей интеграции с MCP / плагинами.
          </span>
        </div>
        <span class="pa-note-pill">${icon('radar', 12)} ${metrics.filter((m) => m.enabled).length} из ${metrics.length} активно</span>
      </div>

      <section class="pa-card">
        <div class="pa-card-head">
          <div class="pa-card-title-wrap">
            <h3 class="pa-card-title">Добавить новую метрику / событие</h3>
            <span class="pa-card-sub">Подготовьте спецификацию для будущего трекера прямо сейчас</span>
          </div>
        </div>
        <form id="pa-telemetry-form" class="pa-telemetry-form">
          <div class="pa-field">
            <label for="pa-tm-title">Название метрики</label>
            <input id="pa-tm-title" type="text" placeholder="Напр. Захват цитадели" required />
          </div>
          <div class="pa-field">
            <label for="pa-tm-key">Ключ события</label>
            <input id="pa-tm-key" type="text" placeholder="event.citadel.capture" required />
          </div>
          <div class="pa-field">
            <label for="pa-tm-calc">Тип расчёта</label>
            <select id="pa-tm-calc">
              <option value="unique_players">Уникальные игроки</option>
              <option value="count">Количество событий</option>
              <option value="duration">Длительность / время</option>
            </select>
          </div>
          <div class="pa-field" style="flex-direction:row;align-items:flex-end;gap:6px">
            <div style="flex:1;display:flex;flex-direction:column;gap:4px">
              <label for="pa-tm-window">Период</label>
              <input id="pa-tm-window" type="text" value="За день / неделю" />
            </div>
            <button type="submit" class="pa-action-btn is-primary" style="height:30px">
              ${icon('plus', 13)} <span>Добавить</span>
            </button>
          </div>
        </form>
      </section>

      <div class="pa-telemetry-grid">
        ${metrics.map((m) => {
          const st = m.enabled ? (statusMeta[m.status] || statusMeta.planned) : statusMeta.paused;
          return `
            <article class="pa-telemetry-card ${m.enabled ? '' : 'is-paused'}">
              <div class="pa-telemetry-head">
                <div style="display:flex;flex-direction:column;gap:4px;min-width:0">
                  <strong style="font-size:13.5px;color:var(--text-primary)">${esc(m.title)}</strong>
                  <span class="pa-telemetry-key">${esc(m.eventKey)}</span>
                </div>
                <span class="pa-telemetry-status ${st.cls}">${esc(st.label)}</span>
              </div>
              <p style="margin:0;font-size:12px;color:var(--text-secondary)">${esc(m.description || 'Кастомная метрика активности и поведения игроков.')}</p>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:auto;padding-top:6px;border-top:1px solid var(--border-hairline);flex-wrap:wrap">
                <span style="font-size:11.5px;color:var(--text-muted)">${esc(calcLabels[m.calcType] || m.calcType)} · ${esc(m.windowLabel)}</span>
                <div style="display:flex;align-items:center;gap:6px">
                  <button type="button" class="pa-action-btn" style="height:24px;padding:0 8px;font-size:11px" data-pa-tm-toggle="${esc(m.id)}">${m.enabled ? 'Пауза' : 'Включить'}</button>
                  <button type="button" class="pa-action-btn" style="height:24px;padding:0 7px;font-size:11px" data-pa-tm-delete="${esc(m.id)}" title="Удалить метрику">${icon('trash', 12)}</button>
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderPlayerDrawer(computed, ui) {
    if (!ui.selectedPlayerId) return '';
    const p = computed.enrichedPlayers.find((x) => x.id === ui.selectedPlayerId);
    if (!p) return '';
    const seg = SEGMENT_META[p.segment] || SEGMENT_META.inactive;
    const tLabel = formatThresholdLabel(computed.thresholdMin);
    const sessionsToShow = p.sessions.slice(0, 28);

    return `
      <div class="pa-drawer-backdrop" data-pa-drawer-backdrop>
        <aside class="pa-drawer" role="dialog" aria-modal="true" aria-label="Инспектор игрока ${esc(p.nick)}">
          <div class="pa-drawer-head">
            <div class="pa-player-cell">
              <span class="pa-avatar" style="background:${esc(p.color)};width:38px;height:38px;font-size:13px">
                ${esc(initials(p.nick))}
                ${p.isOnlineNow ? '<span class="pa-avatar-dot"></span>' : ''}
              </span>
              <div class="pa-player-info">
                <strong style="font-size:15px;color:var(--text-primary)">${esc(p.nick)}</strong>
                <span class="pa-player-meta">${esc(p.clan)} · ${esc(p.role)} · ${esc(p.favoriteWindow)}</span>
                <div style="margin-top:4px"><span class="pa-seg-badge ${seg.cls}">${esc(seg.full)}</span></div>
              </div>
            </div>
            <button type="button" class="pa-close-btn" data-pa-close-drawer aria-label="Закрыть">${icon('close', 14)}</button>
          </div>

          <div class="pa-drawer-body">
            <div class="pa-drawer-stats">
              <div class="pa-drawer-stat">
                <span class="pa-drawer-stat-lbl">Время за период</span>
                <span class="pa-drawer-stat-val">${esc(formatDuration(p.totalPlayMin))}</span>
              </div>
              <div class="pa-drawer-stat">
                <span class="pa-drawer-stat-lbl">Средняя сессия</span>
                <span class="pa-drawer-stat-val">${esc(formatDuration(p.avgSessionMin))}</span>
              </div>
              <div class="pa-drawer-stat">
                <span class="pa-drawer-stat-lbl">Дней ≥ ${esc(tLabel)}</span>
                <span class="pa-drawer-stat-val" style="color:var(--cu-green-text)">${p.qualifyingDays} / ${p.activeDays}</span>
              </div>
              <div class="pa-drawer-stat">
                <span class="pa-drawer-stat-lbl">Текущая серия</span>
                <span class="pa-drawer-stat-val">${p.streakDays} дн.</span>
              </div>
            </div>

            <div style="font-size:12px;color:var(--text-secondary);background:var(--bg-subtle);border:1px solid var(--border-hairline);border-radius:8px;padding:9px 11px">
              Первый вход: <strong>${p.firstJoinDaysAgo === 0 ? 'Сегодня' : `${p.firstJoinDaysAgo} дн. назад`}</strong> ·
              Последний визит: <strong>${p.isOnlineNow ? `Онлайн (${p.currentSessionMin}м)` : formatRelativeSeen(p.daysAgoLastSeen, false)}</strong> ·
              Всего сессий в истории: <strong>${p.sessions.length}</strong>
            </div>

            <div style="display:flex;flex-direction:column;gap:8px">
              <div style="display:flex;align-items:center;justify-content:space-between">
                <strong style="font-size:12.5px">Журнал сессий (последние ${sessionsToShow.length})</strong>
                <span style="font-size:11px;color:var(--text-muted)">Зелёным — ≥ ${esc(tLabel)}</span>
              </div>
              <div class="pa-session-list">
                ${sessionsToShow.map((s) => {
                  const qual = s.durationMin >= computed.thresholdMin;
                  return `
                    <div class="pa-session-item ${qual ? 'is-qualifying' : ''}">
                      <span class="pa-session-date">${esc(formatShortDate(s.daysAgo))} ${pad2(s.hour)}:00</span>
                      <span class="pa-session-mode">${esc(s.mode)}</span>
                      <span class="pa-session-dur">${esc(formatDuration(s.durationMin))}</span>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>

          <div class="pa-drawer-foot">
            <button type="button" class="pa-action-btn" data-pa-close-drawer>Закрыть</button>
            <button type="button" class="pa-action-btn is-primary" data-pa-ai-player="${esc(p.id)}">
              ${icon('sparkles', 13)} <span>Разобрать с ИИ</span>
            </button>
          </div>
        </aside>
      </div>
    `;
  }

  function syncHeatmapHighlight(container, ui) {
    if (!container || !ui) return;
    const wrap = container.querySelector('.pa-heatmap-wrap');
    if (!wrap) return;
    const selected = Array.isArray(ui.heatmapSelectedLevels) ? ui.heatmapSelectedLevels : [];
    const selectedSet = new Set(selected);
    const hoverLvl = ui.heatmapHoverLevel || null;
    const activeSet = new Set(selectedSet);
    if (hoverLvl) activeSet.add(hoverLvl);
    const hasFocus = activeSet.size > 0;

    wrap.classList.toggle('has-hm-focus', hasFocus);
    wrap.querySelectorAll('.pa-heatmap .pa-hm-cell').forEach((cell) => {
      const lvl = cell.dataset.paHmLevel || '';
      const isMatch = hasFocus && activeSet.has(lvl);
      cell.classList.toggle('is-hm-highlighted', isMatch);
      cell.classList.toggle('is-hm-dimmed', hasFocus && !isMatch);
    });
    wrap.querySelectorAll('[data-pa-hm-legend]').forEach((btn) => {
      const lvl = btn.dataset.paHmLegend || '';
      const isSel = selectedSet.has(lvl);
      const isHov = hoverLvl === lvl;
      btn.classList.toggle('is-selected', isSel);
      btn.classList.toggle('is-hovered', isHov);
      btn.classList.toggle('is-legend-dimmed', selectedSet.size > 0 && !isSel && !isHov);
      btn.setAttribute('aria-pressed', String(isSel));
    });
    const resetBtn = wrap.querySelector('[data-pa-hm-legend-reset]');
    if (resetBtn) {
      const hidden = selectedSet.size === 0;
      resetBtn.classList.toggle('is-hidden', hidden);
      resetBtn.setAttribute('aria-hidden', String(hidden));
      resetBtn.setAttribute('tabindex', hidden ? '-1' : '0');
    }
  }

  function findScrollContainer(el) {
    let cur = el ? el.parentElement : null;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      try {
        const cs = globalScope.getComputedStyle(cur);
        if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && cur.scrollHeight > cur.clientHeight + 2) {
          return cur;
        }
      } catch (_) {}
      cur = cur.parentElement;
    }
    return globalScope;
  }

  function scrollPlayersCardTo(edge) {
    if (!mountedContainer) return;
    const card = mountedContainer.querySelector('[data-pa-players-card]');
    if (!card) return;
    const scroller = findScrollContainer(card);
    const cardRect = card.getBoundingClientRect();
    if (scroller === globalScope) {
      const targetY = edge === 'bottom'
        ? Math.max(0, globalScope.scrollY + cardRect.bottom - globalScope.innerHeight + 16)
        : Math.max(0, globalScope.scrollY + cardRect.top - 12);
      globalScope.scrollTo({ top: targetY, behavior: 'smooth' });
    } else {
      const sRect = scroller.getBoundingClientRect();
      const targetTop = edge === 'bottom'
        ? scroller.scrollTop + (cardRect.bottom - sRect.bottom) + 16
        : scroller.scrollTop + (cardRect.top - sRect.top) - 12;
      scroller.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
    }
  }

  function syncScrollJumpArrows() {
    if (!mountedContainer) return;
    const card = mountedContainer.querySelector('[data-pa-players-card]');
    if (!card) return;
    const upBtn = card.querySelector('[data-pa-scroll-jump="top"]');
    const downBtn = card.querySelector('[data-pa-scroll-jump="bottom"]');
    if (!upBtn && !downBtn) return;

    const scroller = findScrollContainer(card);
    const cardRect = card.getBoundingClientRect();
    const sRect = scroller === globalScope
      ? { top: 0, bottom: globalScope.innerHeight }
      : scroller.getBoundingClientRect();
    const viewTop = Math.max(0, sRect.top);
    const viewBottom = Math.min(globalScope.innerHeight, sRect.bottom);
    const atScrollerBottom = scroller === globalScope
      ? (globalScope.scrollY + globalScope.innerHeight >= document.documentElement.scrollHeight - 4)
      : (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4);

    const canGoUp = cardRect.top < viewTop - 24;
    const canGoDown = !atScrollerBottom && cardRect.bottom > viewBottom + 24;
    if (upBtn) upBtn.classList.toggle('is-hidden', !canGoUp);
    if (downBtn) downBtn.classList.toggle('is-hidden', !canGoDown);
  }

  function ensureScrollWatcher() {
    if (!mountedContainer) return;
    if (!scrollHandler) {
      scrollHandler = () => {
        if (scrollRafId != null) return;
        scrollRafId = globalScope.requestAnimationFrame(() => {
          scrollRafId = null;
          syncScrollJumpArrows();
        });
      };
      document.addEventListener('scroll', scrollHandler, { passive: true, capture: true });
      scrollTargetEl = document;
    }
    if (!resizeHandler) {
      resizeHandler = () => syncScrollJumpArrows();
      globalScope.addEventListener('resize', resizeHandler, { passive: true });
    }
  }

  // =========================================================================
  // 8. Main Render & Partial Update
  // =========================================================================

  function renderView(opts) {
    if (!mountedContainer || !currentCtx || !currentCtx.server) return;
    hideTooltip();

    const srv = currentCtx.server;
    const ui = getUiState(srv.id);
    const dataset = buildDataset(srv);
    const computed = computeAnalytics(dataset, ui);
    lastComputed = computed;

    // Preserve search input focus/caret if re-rendering during typing
    let restoreSearch = null;
    if (opts && opts.preserveSearch) {
      const inp = mountedContainer.querySelector('#pa-search-input');
      if (inp && document.activeElement === inp) {
        restoreSearch = { start: inp.selectionStart, end: inp.selectionEnd };
      }
    }

    const bodyHtml = ui.tab === 'players'
      ? renderPlayersTab(computed, ui)
      : ui.tab === 'telemetry'
        ? renderTelemetryTab(srv)
        : renderOverviewTab(computed, ui);

    mountedContainer.innerHTML = `
      <div class="pa-root">
        <div class="pa-subnav">
          <div class="pa-subnav-tabs" role="tablist">
            <button type="button" class="pa-tab-btn ${ui.tab === 'overview' ? 'is-active' : ''}" data-pa-tab="overview">
              ${icon('activity', 13)}
              <span>Обзор и онлайн</span>
            </button>
            <button type="button" class="pa-tab-btn ${ui.tab === 'players' ? 'is-active' : ''}" data-pa-tab="players">
              ${icon('users', 13)}
              <span>Игроки и сессии</span>
              <span class="pa-tab-badge">${computed.filteredPlayers.length}</span>
            </button>
            <button type="button" class="pa-tab-btn ${ui.tab === 'telemetry' ? 'is-active' : ''}" data-pa-tab="telemetry">
              ${icon('radar', 13)}
              <span>События и метрики</span>
              <span class="pa-tab-badge">Скоро</span>
            </button>
          </div>

          <div class="pa-subnav-actions">
            <button type="button" class="pa-action-btn" data-pa-export="csv" title="Скачать таблицу в CSV (Excel)">
              ${icon('download', 12)} <span>CSV</span>
            </button>
            <button type="button" class="pa-action-btn" data-pa-export="json" title="Скачать сводку в JSON">
              ${icon('download', 12)} <span>JSON</span>
            </button>
            <button type="button" class="pa-action-btn is-primary" data-pa-ai-summary title="Запросить анализ у Antigravity ИИ">
              ${icon('sparkles', 12)} <span>ИИ-выводы</span>
            </button>
          </div>
        </div>

        ${ui.tab !== 'telemetry' ? renderFilterBar(ui, computed) : ''}
        ${ui.tab !== 'telemetry' ? renderKpiStrip(computed) : ''}
        ${bodyHtml}
        ${renderPlayerDrawer(computed, ui)}
      </div>
    `;

    if (restoreSearch) {
      const inp = mountedContainer.querySelector('#pa-search-input');
      if (inp) {
        inp.focus();
        try {
          if (restoreSearch.start != null) inp.setSelectionRange(restoreSearch.start, restoreSearch.end);
        } catch (_) {}
      }
    }

    syncHeatmapHighlight(mountedContainer, ui);
    ensureScrollWatcher();
    syncScrollJumpArrows();
  }

  // =========================================================================
  // 9. Event Delegation
  // =========================================================================

  function applyThresholdMinutes(ui, nextVal) {
    const cleaned = typeof nextVal === 'string' ? nextVal.replace(/[^\d]/g, '') : nextVal;
    const v = clamp(Math.round(Number(cleaned) || 60), 5, 600);
    if (ui.thresholdMin === v) {
      const inp = mountedContainer && mountedContainer.querySelector('#pa-threshold-input');
      if (inp && inp.value !== String(v)) inp.value = String(v);
      return;
    }
    ui.thresholdMin = v;
    ui.playersPage = 1;
    renderView();
  }

  function onClick(e) {
    if (!mountedContainer || !currentCtx || !currentCtx.server) return;
    const target = e.target;
    if (!target || !target.closest) return;
    const ui = getUiState(currentCtx.server.id);

    const tabBtn = target.closest('[data-pa-tab]');
    if (tabBtn) {
      ui.tab = tabBtn.dataset.paTab;
      renderView();
      return;
    }

    const periodBtn = target.closest('[data-pa-period]');
    if (periodBtn) {
      ui.period = periodBtn.dataset.paPeriod;
      ui.playersPage = 1;
      renderView();
      return;
    }

    const threshBtn = target.closest('[data-pa-threshold]');
    if (threshBtn) {
      applyThresholdMinutes(ui, Number(threshBtn.dataset.paThreshold) || 60);
      return;
    }

    const stepBtn = target.closest('[data-pa-threshold-step]');
    if (stepBtn && !stepBtn.disabled) {
      const step = Number(stepBtn.dataset.paThresholdStep) || 0;
      const mult = e.shiftKey ? 3 : 1;
      applyThresholdMinutes(ui, (Number(ui.thresholdMin) || 60) + step * mult);
      return;
    }

    if (target.closest('[data-pa-toggle-online]')) {
      ui.onlineOnly = !ui.onlineOnly;
      ui.playersPage = 1;
      renderView();
      return;
    }

    if (target.closest('[data-pa-clear-bucket]')) {
      ui.bucketFilter = null;
      ui.playersPage = 1;
      renderView();
      return;
    }

    if (target.closest('[data-pa-clear-segment]')) {
      ui.segment = 'all';
      ui.playersPage = 1;
      renderView();
      return;
    }

    if (target.closest('[data-pa-reset]')) {
      const keepTab = ui.tab;
      stateByServer.set(currentCtx.server.id, { ...createDefaultState(), tab: keepTab });
      renderView();
      return;
    }

    const chartModeBtn = target.closest('[data-pa-chart-mode]');
    if (chartModeBtn) {
      ui.chartMode = saveChartMode(chartModeBtn.dataset.paChartMode);
      renderView();
      return;
    }

    const seriesBtn = target.closest('[data-pa-series]');
    if (seriesBtn) {
      const key = seriesBtn.dataset.paSeries;
      const visibleCount = Object.values(ui.seriesVisible).filter(Boolean).length;
      if (ui.seriesVisible[key] && visibleCount <= 1) return; // keep at least one visible
      ui.seriesVisible[key] = !ui.seriesVisible[key];
      renderView();
      return;
    }

    const hmModeBtn = target.closest('[data-pa-hm-mode]');
    if (hmModeBtn) {
      ui.heatmapMode = hmModeBtn.dataset.paHmMode;
      renderView();
      return;
    }

    const hmPalBtn = target.closest('[data-pa-hm-palette]');
    if (hmPalBtn) {
      saveHeatmapPalette(hmPalBtn.dataset.paHmPalette);
      renderView();
      return;
    }

    const hmLegBtn = target.closest('[data-pa-hm-legend]');
    if (hmLegBtn) {
      const key = hmLegBtn.dataset.paHmLegend;
      if (!Array.isArray(ui.heatmapSelectedLevels)) ui.heatmapSelectedLevels = [];
      const idx = ui.heatmapSelectedLevels.indexOf(key);
      if (idx >= 0) ui.heatmapSelectedLevels.splice(idx, 1);
      else ui.heatmapSelectedLevels.push(key);
      syncHeatmapHighlight(mountedContainer, ui);
      return;
    }

    if (target.closest('[data-pa-hm-legend-reset]')) {
      ui.heatmapSelectedLevels = [];
      ui.heatmapHoverLevel = null;
      syncHeatmapHighlight(mountedContainer, ui);
      hideTooltip();
      return;
    }

    if (target.closest('[data-pa-toggle-all-players]')) {
      ui.overviewPlayersExpanded = !ui.overviewPlayersExpanded;
      ui.playersPage = 1;
      renderView();
      return;
    }

    const pageSizeBtn = target.closest('[data-pa-page-size]');
    if (pageSizeBtn) {
      savePlayersPageSize(Number(pageSizeBtn.dataset.paPageSize));
      ui.playersPage = 1;
      renderView();
      return;
    }

    const pageBtn = target.closest('[data-pa-page]');
    if (pageBtn && !pageBtn.disabled) {
      ui.playersPage = Number(pageBtn.dataset.paPage) || 1;
      renderView();
      const card = mountedContainer.querySelector('[data-pa-players-card]');
      if (card) {
        const scroller = findScrollContainer(card);
        const viewTop = scroller === globalScope ? 0 : scroller.getBoundingClientRect().top;
        if (card.getBoundingClientRect().top < viewTop) {
          scrollPlayersCardTo('top');
        }
      }
      return;
    }

    const scrollJumpBtn = target.closest('[data-pa-scroll-jump]');
    if (scrollJumpBtn) {
      scrollPlayersCardTo(scrollJumpBtn.dataset.paScrollJump === 'bottom' ? 'bottom' : 'top');
      return;
    }

    const bucketBtn = target.closest('[data-pa-bucket]');
    if (bucketBtn) {
      const bId = bucketBtn.dataset.paBucket;
      ui.bucketFilter = ui.bucketFilter === bId ? null : bId;
      ui.playersPage = 1;
      renderView();
      return;
    }

    const sortTh = target.closest('[data-pa-sort]');
    if (sortTh) {
      const key = sortTh.dataset.paSort;
      if (ui.sortBy === key) ui.sortDir = ui.sortDir === 'desc' ? 'asc' : 'desc';
      else {
        ui.sortBy = key;
        ui.sortDir = key === 'nick' || key === 'segment' ? 'asc' : 'desc';
      }
      ui.playersPage = 1;
      renderView();
      return;
    }

    const playerRow = target.closest('[data-pa-player-id]');
    if (playerRow) {
      ui.selectedPlayerId = playerRow.dataset.paPlayerId;
      renderView();
      return;
    }

    if (target.closest('[data-pa-close-drawer]') || target.matches('[data-pa-drawer-backdrop]')) {
      ui.selectedPlayerId = null;
      renderView();
      return;
    }

    const exportBtn = target.closest('[data-pa-export]');
    if (exportBtn) {
      if (exportBtn.dataset.paExport === 'csv') exportCsv();
      else exportJson();
      return;
    }

    if (target.closest('[data-pa-ai-summary]')) {
      if (currentCtx.runAgentPrompt && lastComputed) {
        const k = lastComputed.kpis;
        const srv = currentCtx.server;
        const tLabel = formatThresholdLabel(lastComputed.thresholdMin);
        currentCtx.runAgentPrompt(
          `Проанализируй статистику игроков сервера ${srv.shortName} (${lastComputed.window.label}, порог активности ≥ ${tLabel}): ` +
          `онлайн ${k.onlineNow}/${k.maxPlayers} (пик ${k.periodPeak}), реально активных ≥ ${tLabel}: ${k.activeQualifiedCohort} из ${k.totalVisitorsCohort} (${k.activeSharePct}%), ` +
          `постоянных (Core): ${k.regularCohort}, новых: +${k.newTotalDisplay} (вовлечённых ${k.newEngagedPct}%, коротких <15м ${k.newBouncePct}%), ` +
          `удержание D1 ${k.d1}% / D7 ${k.d7}% / D30 ${k.d30}%. Дай 3 конкретные рекомендации по удержанию новичков и росту активного ядра.`
        );
      }
      return;
    }

    const aiPlayerBtn = target.closest('[data-pa-ai-player]');
    if (aiPlayerBtn && lastComputed && currentCtx.runAgentPrompt) {
      const p = lastComputed.enrichedPlayers.find((x) => x.id === aiPlayerBtn.dataset.paAiPlayer);
      if (p) {
        const seg = (SEGMENT_META[p.segment] && SEGMENT_META[p.segment].full) || p.segment;
        currentCtx.runAgentPrompt(
          `Разбери профиль игрока ${p.nick} (${p.clan}, ${seg}) на сервере ${currentCtx.server.shortName}: ` +
          `${p.sessionsCount} сессий, ${formatDuration(p.totalPlayMin)} за период, средняя сессия ${formatDuration(p.avgSessionMin)}, ` +
          `дней ≥ ${formatThresholdLabel(lastComputed.thresholdMin)}: ${p.qualifyingDays}, серия: ${p.streakDays} дн. Какие механики или ивенты подойдут для его удержания?`
        );
      }
      return;
    }

    const tmToggle = target.closest('[data-pa-tm-toggle]');
    if (tmToggle) {
      const id = tmToggle.dataset.paTmToggle;
      const list = loadTelemetryMetrics(currentCtx.server).map((m) =>
        m.id === id ? { ...m, enabled: !m.enabled } : m
      );
      saveTelemetryMetrics(currentCtx.server.id, list);
      renderView();
      return;
    }

    const tmDel = target.closest('[data-pa-tm-delete]');
    if (tmDel) {
      const id = tmDel.dataset.paTmDelete;
      const list = loadTelemetryMetrics(currentCtx.server).filter((m) => m.id !== id);
      saveTelemetryMetrics(currentCtx.server.id, list);
      if (currentCtx.showToast) currentCtx.showToast('Метрика удалена', 'info');
      renderView();
      return;
    }
  }

  function onInput(e) {
    if (!mountedContainer || !currentCtx || !currentCtx.server) return;
    const target = e.target;
    if (!target) return;
    const ui = getUiState(currentCtx.server.id);

    if (target.id === 'pa-search-input') {
      ui.search = target.value;
      ui.playersPage = 1;
      renderView({ preserveSearch: true });
    }
  }

  function onChange(e) {
    if (!mountedContainer || !currentCtx || !currentCtx.server) return;
    const target = e.target;
    if (!target) return;
    const ui = getUiState(currentCtx.server.id);

    if (target.id === 'pa-segment-select') {
      ui.segment = target.value;
      ui.playersPage = 1;
      renderView();
    } else if (target.id === 'pa-min-sessions') {
      ui.minSessions = Number(target.value) || 0;
      ui.playersPage = 1;
      renderView();
    } else if (target.id === 'pa-threshold-input') {
      applyThresholdMinutes(ui, target.value);
    } else if (target.id === 'pa-date-from') {
      ui.customFrom = target.value;
      renderView();
    } else if (target.id === 'pa-date-to') {
      ui.customTo = target.value;
      renderView();
    }
  }

  function onSubmit(e) {
    if (!mountedContainer || !currentCtx || !currentCtx.server) return;
    if (!e.target || e.target.id !== 'pa-telemetry-form') return;
    e.preventDefault();
    const titleEl = mountedContainer.querySelector('#pa-tm-title');
    const keyEl = mountedContainer.querySelector('#pa-tm-key');
    const calcEl = mountedContainer.querySelector('#pa-tm-calc');
    const winEl = mountedContainer.querySelector('#pa-tm-window');
    const title = titleEl ? titleEl.value.trim() : '';
    const eventKey = keyEl ? keyEl.value.trim() : '';
    if (!title || !eventKey) return;
    const list = loadTelemetryMetrics(currentCtx.server);
    list.unshift({
      id: `tm-${Date.now()}`,
      title,
      eventKey,
      calcType: calcEl ? calcEl.value : 'unique_players',
      windowLabel: (winEl && winEl.value.trim()) || 'За день / неделю',
      status: 'planned',
      enabled: true,
      description: 'Пользовательская метрика телеметрии. Готова к привязке в плагин / MCP.'
    });
    saveTelemetryMetrics(currentCtx.server.id, list);
    if (currentCtx.showToast) currentCtx.showToast(`Метрика «${title}» добавлена`, 'success');
    renderView();
  }

  function onMouseMove(e) {
    if (!mountedContainer || !lastComputed || !currentCtx || !currentCtx.server) return;
    const target = e.target;
    if (!target || !target.closest) {
      hideTooltip();
      return;
    }

    const ui = getUiState(currentCtx.server.id);
    const chartHit = target.closest('[data-pa-chart-idx]');
    if (chartHit) {
      const idx = Number(chartHit.dataset.paChartIdx);
      const pt = lastComputed.timeline[idx];
      if (pt) {
        const tLabel = formatThresholdLabel(lastComputed.thresholdMin);
        let extraHtml = '';
        if (ui.chartMode === 'candle' && lastComputed._candles && lastComputed._candles[idx]) {
          const c = lastComputed._candles[idx];
          const deltaColor = c.isUp ? '#22c55e' : '#ef4444';
          const sign = c.deltaPct > 0 ? '+' : '';
          extraHtml = `
            <div class="pa-tt-row" style="margin-top:4px;padding-top:4px;border-top:1px solid var(--border-hairline)">
              <span class="pa-tt-label">OHLC</span>
              <strong style="font-variant-numeric:tabular-nums">O:${c.open} H:${c.high} L:${c.low} C:${c.close}</strong>
            </div>
            <div class="pa-tt-row">
              <span class="pa-tt-label">Δ к открытию</span>
              <strong style="color:${deltaColor}">${sign}${c.deltaPct}%</strong>
            </div>
          `;
        } else if (ui.chartMode === 'baseline' && lastComputed._baselineVal != null) {
          const base = lastComputed._baselineVal;
          const pKey = lastComputed._primaryKey || 'active';
          const val = Number(pt[pKey]) || 0;
          const diffPct = base > 0 ? Math.round(((val - base) / base) * 1000) / 10 : 0;
          const diffColor = val >= base ? '#22c55e' : '#ef4444';
          const sign = diffPct > 0 ? '+' : '';
          extraHtml = `
            <div class="pa-tt-row" style="margin-top:4px;padding-top:4px;border-top:1px solid var(--border-hairline)">
              <span class="pa-tt-label">vs среднее (${base})</span>
              <strong style="color:${diffColor}">${sign}${diffPct}%</strong>
            </div>
          `;
        }
        showTooltip(`
          <div class="pa-tt-title">${esc(pt.label)}</div>
          <div class="pa-tt-row"><span class="pa-tt-label"><span class="pa-tt-dot" style="background:#94a3b8"></span>${lastComputed.is24h ? 'Онлайн' : 'Уникальных'}</span><strong>${pt.total}</strong></div>
          <div class="pa-tt-row"><span class="pa-tt-label"><span class="pa-tt-dot" style="background:#16a34a"></span>Активных ≥${esc(tLabel)}</span><strong>${pt.active}</strong></div>
          <div class="pa-tt-row"><span class="pa-tt-label"><span class="pa-tt-dot" style="background:#7b68ee"></span>Постоянных</span><strong>${pt.regular}</strong></div>
          <div class="pa-tt-row"><span class="pa-tt-label"><span class="pa-tt-dot" style="background:#2563eb"></span>Новых</span><strong>+${pt.newPlayers} (акт. ${pt.newQualified})</strong></div>
          <div class="pa-tt-row"><span class="pa-tt-label">Ср. сессия</span><strong>${esc(formatDuration(pt.avgSessionMin))}</strong></div>
          ${extraHtml}
        `, e.clientX, e.clientY);
        return;
      }
    }

    const legBtn = target.closest('[data-pa-hm-legend]');
    if (legBtn) {
      const key = legBtn.dataset.paHmLegend;
      if (ui.heatmapHoverLevel !== key) {
        ui.heatmapHoverLevel = key;
        syncHeatmapHighlight(mountedContainer, ui);
      }
      const isSelected = Array.isArray(ui.heatmapSelectedLevels) && ui.heatmapSelectedLevels.includes(key);
      const label = legBtn.dataset.paHmLegendLabel || key;
      const cnt = Number(legBtn.dataset.paHmLegendCount) || 0;
      showTooltip(`
        <div class="pa-tt-title">${esc(label)}</div>
        <div class="pa-tt-row"><span class="pa-tt-label">Слотов в сетке</span><strong>${cnt}</strong></div>
        <div class="pa-tt-row"><span class="pa-tt-label">${isSelected ? 'Клик — снять выделение' : 'Клик — закрепить выделение'}</span></div>
      `, e.clientX, e.clientY);
      return;
    }

    if (ui.heatmapHoverLevel !== null) {
      ui.heatmapHoverLevel = null;
      syncHeatmapHighlight(mountedContainer, ui);
    }

    const hmCell = target.closest('[data-pa-hm-val]');
    if (hmCell) {
      const di = Number(hmCell.dataset.paHmDay);
      const hi = Number(hmCell.dataset.paHmHour);
      const val = Number(hmCell.dataset.paHmVal);
      const isOffline = hmCell.dataset.paHmOffline === '1';
      const hStart = HOUR_WINDOWS[hi] || '00';
      const hEnd = pad2((Number(hStart) + 2) % 24);
      if (isOffline) {
        showTooltip(`
          <div class="pa-tt-title">${esc(DAYS_SHORT[di] || '')} · ${hStart}:00–${hEnd}:00</div>
          <div class="pa-tt-row"><span class="pa-tt-label"><span class="pa-tt-dot" style="background:#94a3b8"></span>Сервер отключён / техработы</span><strong>—</strong></div>
        `, e.clientX, e.clientY);
        return;
      }
      const modeLabel = ui.heatmapMode === 'active'
        ? `Сессий ≥ ${esc(formatThresholdLabel(lastComputed.thresholdMin))}`
        : 'Всего сессий';
      const statusHint = val <= 0
        ? '<div class="pa-tt-row"><span class="pa-tt-label"><span class="pa-tt-dot" style="background:#c93b3b"></span>Нет активности (сервер онлайн)</span><strong>0</strong></div>'
        : `<div class="pa-tt-row"><span class="pa-tt-label">${modeLabel}</span><strong>${val}</strong></div>`;
      showTooltip(`
        <div class="pa-tt-title">${esc(DAYS_SHORT[di] || '')} · ${hStart}:00–${hEnd}:00</div>
        ${statusHint}
      `, e.clientX, e.clientY);
      return;
    }

    hideTooltip();
  }

  function onMouseLeave() {
    if (mountedContainer && currentCtx && currentCtx.server) {
      const ui = getUiState(currentCtx.server.id);
      if (ui.heatmapHoverLevel !== null) {
        ui.heatmapHoverLevel = null;
        syncHeatmapHighlight(mountedContainer, ui);
      }
    }
    hideTooltip();
  }

  function onFocusIn(e) {
    const target = e.target;
    if (target && target.id === 'pa-threshold-input') {
      try {
        target.select();
      } catch (_) {}
    }
  }

  function onContainerKeyDown(e) {
    if (!mountedContainer || !currentCtx || !currentCtx.server) return;
    const target = e.target;
    if (!target || target.id !== 'pa-threshold-input') return;
    const ui = getUiState(currentCtx.server.id);
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const mult = e.shiftKey ? 3 : 1;
      const delta = (e.key === 'ArrowUp' ? 5 : -5) * mult;
      const cur = Number(String(target.value).replace(/[^\d]/g, '')) || Number(ui.thresholdMin) || 60;
      applyThresholdMinutes(ui, cur + delta);
      const nextInp = mountedContainer && mountedContainer.querySelector('#pa-threshold-input');
      if (nextInp) {
        nextInp.focus();
        try { nextInp.select(); } catch (_) {}
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      applyThresholdMinutes(ui, target.value);
      try { target.blur(); } catch (_) {}
    }
  }

  function onWheel(e) {
    if (!mountedContainer || !currentCtx || !currentCtx.server) return;
    const target = e.target;
    if (!target || !target.closest) return;
    const stepper = target.closest('[data-pa-threshold-stepper]');
    if (!stepper) return;
    e.preventDefault();
    const ui = getUiState(currentCtx.server.id);
    const mult = e.shiftKey ? 3 : 1;
    const dir = e.deltaY < 0 ? 1 : -1;
    applyThresholdMinutes(ui, (Number(ui.thresholdMin) || 60) + dir * 5 * mult);
  }

  function bindContainer(el) {
    el.addEventListener('click', onClick);
    el.addEventListener('input', onInput);
    el.addEventListener('change', onChange);
    el.addEventListener('submit', onSubmit);
    el.addEventListener('mousemove', onMouseMove);
    el.addEventListener('mouseleave', onMouseLeave);
    el.addEventListener('focusin', onFocusIn);
    el.addEventListener('keydown', onContainerKeyDown);
    el.addEventListener('wheel', onWheel, { passive: false });
    if (!keydownHandler) {
      keydownHandler = (e) => {
        if (e.key === 'Escape' && currentCtx && currentCtx.server) {
          const ui = getUiState(currentCtx.server.id);
          if (ui.selectedPlayerId) {
            e.preventDefault();
            e.stopPropagation();
            ui.selectedPlayerId = null;
            renderView();
          }
        }
      };
      document.addEventListener('keydown', keydownHandler, true);
    }
  }

  function unbindContainer(el) {
    if (!el) return;
    el.removeEventListener('click', onClick);
    el.removeEventListener('input', onInput);
    el.removeEventListener('change', onChange);
    el.removeEventListener('submit', onSubmit);
    el.removeEventListener('mousemove', onMouseMove);
    el.removeEventListener('mouseleave', onMouseLeave);
    el.removeEventListener('focusin', onFocusIn);
    el.removeEventListener('keydown', onContainerKeyDown);
    el.removeEventListener('wheel', onWheel);
  }

  // =========================================================================
  // 10. Public Module API
  // =========================================================================

  function render(containerEl, ctx) {
    if (!containerEl) return;
    if (mountedContainer && mountedContainer !== containerEl) {
      unbindContainer(mountedContainer);
    }
    const isNewMount = mountedContainer !== containerEl;
    mountedContainer = containerEl;
    currentCtx = ctx || {};
    currentServerId = (currentCtx.server && currentCtx.server.id) || 'default';
    if (isNewMount) {
      bindContainer(mountedContainer);
    } else if (!keydownHandler) {
      unbindContainer(mountedContainer);
      bindContainer(mountedContainer);
    }
    renderView();
  }

  function destroy() {
    hideTooltip();
    if (scrollRafId != null) {
      globalScope.cancelAnimationFrame(scrollRafId);
      scrollRafId = null;
    }
    if (scrollTargetEl && scrollHandler) {
      scrollTargetEl.removeEventListener('scroll', scrollHandler, { capture: true });
      scrollTargetEl = null;
      scrollHandler = null;
    }
    if (resizeHandler) {
      globalScope.removeEventListener('resize', resizeHandler);
      resizeHandler = null;
    }
    if (mountedContainer) {
      unbindContainer(mountedContainer);
      mountedContainer = null;
    }
    if (keydownHandler) {
      document.removeEventListener('keydown', keydownHandler, true);
      keydownHandler = null;
    }
    currentCtx = null;
    lastComputed = null;
  }

  function getState() {
    return currentServerId ? { ...getUiState(currentServerId) } : null;
  }

  globalScope.LaconioPlayerAnalytics = {
    render,
    destroy,
    getState
  };
})(window);
