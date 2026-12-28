(function () {
  const DEFAULT_FALLBACK_TIMEZONE = 'Europe/Kyiv';
  const DEFAULT_FONT_SIZE_PX = 14;
  const DEFAULT_UI_SCALE = 1.0;

  const SUPPORTED_LANGUAGES = [
    { id: 'system', labelKey: 'lang.system' },
    { id: 'ru', labelKey: 'lang.ru', nativeLabel: 'Русский' },
    { id: 'uk', labelKey: 'lang.uk', nativeLabel: 'Українська' },
    { id: 'en', labelKey: 'lang.en', nativeLabel: 'English' }
  ];

  const DATE_FORMATS = [
    { id: 'dd/mm/yyyy', label: 'dd/mm/yyyy', example: '25/12/2026' },
    { id: 'dd.mm.yyyy', label: 'dd.mm.yyyy', example: '25.12.2026' },
    { id: 'mm/dd/yyyy', label: 'mm/dd/yyyy', example: '12/25/2026' },
    { id: 'yyyy-mm-dd', label: 'yyyy-mm-dd', example: '2026-12-25' }
  ];

  const POPULAR_TIMEZONES = [
    'Europe/Kyiv',
    'Europe/Warsaw',
    'Europe/Berlin',
    'Europe/Prague',
    'Europe/Vienna',
    'Europe/London',
    'Europe/Paris',
    'Europe/Amsterdam',
    'Europe/Madrid',
    'Europe/Rome',
    'Europe/Zurich',
    'Europe/Stockholm',
    'Europe/Helsinki',
    'Europe/Tallinn',
    'Europe/Riga',
    'Europe/Vilnius',
    'Europe/Athens',
    'Europe/Bucharest',
    'Europe/Istanbul',
    'Europe/Moscow',
    'Europe/Minsk',
    'Asia/Tbilisi',
    'Asia/Yerevan',
    'Asia/Baku',
    'Asia/Dubai',
    'Asia/Almaty',
    'Asia/Tashkent',
    'Asia/Singapore',
    'Asia/Shanghai',
    'Asia/Tokyo',
    'Asia/Seoul',
    'Australia/Sydney',
    'America/New_York',
    'America/Toronto',
    'America/Chicago',
    'America/Denver',
    'America/Los_Angeles',
    'America/Sao_Paulo',
    'UTC'
  ];

  function getSystemLocaleString() {
    try {
      if (typeof navigator !== 'undefined') {
        if (navigator.language) return String(navigator.language);
        if (Array.isArray(navigator.languages) && navigator.languages.length) {
          return String(navigator.languages[0]);
        }
      }
    } catch (_) {}
    return 'ru-RU';
  }

  function resolveLanguage(languageChoice) {
    if (languageChoice === 'ru' || languageChoice === 'uk' || languageChoice === 'en') {
      return languageChoice;
    }
    const nav = getSystemLocaleString().toLowerCase();
    if (nav.startsWith('uk')) return 'uk';
    if (nav.startsWith('en')) return 'en';
    return 'ru';
  }

  function getLocaleTagForLang(lang) {
    const resolved = resolveLanguage(lang);
    if (resolved === 'uk') return 'uk-UA';
    if (resolved === 'en') return 'en-US';
    return 'ru-RU';
  }

  function isValidTimeZone(tz) {
    if (!tz || typeof tz !== 'string') return false;
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: tz }).format(new Date());
      return true;
    } catch (_) {
      return false;
    }
  }

  function normalizeTimeZoneId(tz) {
    if (!tz || typeof tz !== 'string') return DEFAULT_FALLBACK_TIMEZONE;
    const trimmed = tz.trim();
    if (trimmed === 'Europe/Kiev' && isValidTimeZone('Europe/Kyiv')) return 'Europe/Kyiv';
    if (isValidTimeZone(trimmed)) return trimmed;
    if (trimmed === 'Europe/Kyiv' && isValidTimeZone('Europe/Kiev')) return 'Europe/Kiev';
    return isValidTimeZone(DEFAULT_FALLBACK_TIMEZONE) ? DEFAULT_FALLBACK_TIMEZONE : 'UTC';
  }

  function detectSystemTimeFormat(sysLocale) {
    try {
      const opts = new Intl.DateTimeFormat(sysLocale, { hour: 'numeric' }).resolvedOptions();
      if (typeof opts.hour12 === 'boolean') {
        return opts.hour12 ? '12h' : '24h';
      }
    } catch (_) {}
    return '24h';
  }

  function detectSystemDateFormat(sysLocale) {
    try {
      const sample = new Date(Date.UTC(2026, 10, 25, 12, 0, 0));
      const parts = new Intl.DateTimeFormat(sysLocale, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        timeZone: 'UTC'
      }).formatToParts(sample);

      const order = [];
      let sep = '.';
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (p.type === 'day' || p.type === 'month' || p.type === 'year') {
          order.push(p.type);
        } else if (p.type === 'literal' && order.length === 1) {
          const lit = p.value.trim();
          if (lit === '/' || lit === '.' || lit === '-') sep = lit;
        }
      }
      const key = order.join('-');
      if (key === 'year-month-day') return 'yyyy-mm-dd';
      if (key === 'month-day-year') return 'mm/dd/yyyy';
      if (key === 'day-month-year') return sep === '/' ? 'dd/mm/yyyy' : 'dd.mm.yyyy';
    } catch (_) {}
    return 'dd.mm.yyyy';
  }

  function detectSystemWeekStart(sysLocale) {
    try {
      if (typeof Intl !== 'undefined' && typeof Intl.Locale === 'function') {
        const loc = new Intl.Locale(sysLocale);
        const info = typeof loc.getWeekInfo === 'function' ? loc.getWeekInfo() : loc.weekInfo;
        if (info && typeof info.firstDay === 'number') {
          return info.firstDay === 7 ? 'sunday' : 'monday';
        }
      }
    } catch (_) {}
    const parts = String(sysLocale || '').split(/[-_]/);
    const region = parts.length > 1 ? parts[1].toUpperCase() : '';
    const sundayRegions = ['US', 'CA', 'JP', 'BR', 'IL', 'PH', 'TW', 'MX', 'CO', 'ZA'];
    if (sundayRegions.indexOf(region) !== -1) return 'sunday';
    return 'monday';
  }

  function detectSystemRegionalDefaults() {
    const sysLocale = getSystemLocaleString();
    let tz = DEFAULT_FALLBACK_TIMEZONE;
    try {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (detected) tz = normalizeTimeZoneId(detected);
    } catch (_) {
      tz = normalizeTimeZoneId(DEFAULT_FALLBACK_TIMEZONE);
    }

    return {
      languageChoice: 'system',
      timezone: tz,
      timeFormat: detectSystemTimeFormat(sysLocale),
      dateFormat: detectSystemDateFormat(sysLocale),
      weekStart: detectSystemWeekStart(sysLocale),
      notifyTimezoneChange: true,
      fontSizePx: DEFAULT_FONT_SIZE_PX,
      uiScale: DEFAULT_UI_SCALE
    };
  }

  function computeOffsetMinutes(tzId, refDate) {
    const d = refDate instanceof Date ? refDate : new Date();
    if (tzId === 'UTC' || tzId === 'Etc/UTC' || tzId === 'Etc/GMT') return 0;
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: tzId,
        timeZoneName: 'longOffset'
      }).formatToParts(d);
      const tzPart = parts.find(function (p) { return p.type === 'timeZoneName'; });
      if (tzPart && tzPart.value) {
        const m = tzPart.value.match(/GMT([+-])(\d{1,2}):?(\d{2})?/i);
        if (m) {
          const sign = m[1] === '-' ? -1 : 1;
          const hrs = parseInt(m[2], 10) || 0;
          const mins = parseInt(m[3] || '0', 10) || 0;
          return sign * (hrs * 60 + mins);
        }
        if (/^GMT$/i.test(tzPart.value.trim()) || /^UTC$/i.test(tzPart.value.trim())) return 0;
      }
    } catch (_) {}

    // Fallback via UTC vs local formatted parts
    try {
      const p = new Intl.DateTimeFormat('en-US', {
        timeZone: tzId,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).formatToParts(d);
      const map = {};
      for (let i = 0; i < p.length; i++) map[p[i].type] = parseInt(p[i].value, 10);
      const hr = map.hour === 24 ? 0 : map.hour;
      const asUtc = Date.UTC(map.year, map.month - 1, map.day, hr, map.minute);
      const origUtc = Date.UTC(
        d.getUTCFullYear(),
        d.getUTCMonth(),
        d.getUTCDate(),
        d.getUTCHours(),
        d.getUTCMinutes()
      );
      return Math.round((asUtc - origUtc) / 60000);
    } catch (_) {
      return 0;
    }
  }

  function formatOffsetLabel(offsetMinutes) {
    const sign = offsetMinutes < 0 ? '-' : '+';
    const abs = Math.abs(offsetMinutes);
    const hh = String(Math.floor(abs / 60)).padStart(2, '0');
    const mm = String(abs % 60).padStart(2, '0');
    return 'UTC' + sign + hh + ':' + mm;
  }

  let cachedTimezones = null;

  function getTimezoneList() {
    if (cachedTimezones) return cachedTimezones;
    const rawSet = new Set();
    const now = new Date();

    for (let i = 0; i < POPULAR_TIMEZONES.length; i++) {
      const z = POPULAR_TIMEZONES[i];
      if (isValidTimeZone(z)) rawSet.add(z);
    }

    try {
      if (typeof Intl !== 'undefined' && typeof Intl.supportedValuesOf === 'function') {
        const supported = Intl.supportedValuesOf('timeZone');
        for (let i = 0; i < supported.length; i++) {
          const z = supported[i];
          if (z === 'Europe/Kiev' && rawSet.has('Europe/Kyiv')) continue;
          rawSet.add(z);
        }
      }
    } catch (_) {}

    const list = [];
    rawSet.forEach(function (id) {
      const offsetMinutes = computeOffsetMinutes(id, now);
      const offsetLabel = formatOffsetLabel(offsetMinutes);
      list.push({
        id: id,
        offsetMinutes: offsetMinutes,
        offsetLabel: offsetLabel,
        display: id + ' (' + offsetLabel + ')'
      });
    });

    list.sort(function (a, b) {
      if (a.offsetMinutes !== b.offsetMinutes) return a.offsetMinutes - b.offsetMinutes;
      return a.id.localeCompare(b.id);
    });

    cachedTimezones = list;
    return list;
  }

  function getTimezoneInfo(tzId) {
    const norm = normalizeTimeZoneId(tzId);
    const list = getTimezoneList();
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === norm) return list[i];
    }
    const offsetMinutes = computeOffsetMinutes(norm, new Date());
    const offsetLabel = formatOffsetLabel(offsetMinutes);
    return { id: norm, offsetMinutes: offsetMinutes, offsetLabel: offsetLabel, display: norm + ' (' + offsetLabel + ')' };
  }

  function coerceDate(dateInput) {
    if (dateInput instanceof Date && !isNaN(dateInput.getTime())) return dateInput;
    if (typeof dateInput === 'number' && isFinite(dateInput)) return new Date(dateInput);
    if (typeof dateInput === 'string') {
      const trimmed = dateInput.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        const p = trimmed.split('-');
        return new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 12, 0, 0));
      }
      if (/^\d{1,2}:\d{2}$/.test(trimmed)) {
        const hm = trimmed.split(':');
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(hm[0]), Number(hm[1]), 0);
      }
      const parsed = new Date(trimmed);
      if (!isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
  }

  function formatTimeOnly(dateInput, prefs) {
    const d = coerceDate(dateInput);
    const p = prefs || {};
    const tz = normalizeTimeZoneId(p.timezone || DEFAULT_FALLBACK_TIMEZONE);
    const hour12 = p.timeFormat === '12h';
    const localeTag = hour12 ? 'en-US' : getLocaleTagForLang(p.languageChoice || 'system');
    try {
      return new Intl.DateTimeFormat(localeTag, {
        timeZone: tz,
        hour: '2-digit',
        minute: '2-digit',
        hour12: hour12
      }).format(d);
    } catch (_) {
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      return hh + ':' + mm;
    }
  }

  function formatDateOnly(dateInput, prefs) {
    const d = coerceDate(dateInput);
    const p = prefs || {};
    const tz = normalizeTimeZoneId(p.timezone || DEFAULT_FALLBACK_TIMEZONE);
    const fmt = p.dateFormat || 'dd.mm.yyyy';
    let dd = '01';
    let mm = '01';
    let yyyy = '2026';
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(d);
      for (let i = 0; i < parts.length; i++) {
        if (parts[i].type === 'day') dd = parts[i].value.padStart(2, '0');
        else if (parts[i].type === 'month') mm = parts[i].value.padStart(2, '0');
        else if (parts[i].type === 'year') yyyy = parts[i].value;
      }
    } catch (_) {
      dd = String(d.getDate()).padStart(2, '0');
      mm = String(d.getMonth() + 1).padStart(2, '0');
      yyyy = String(d.getFullYear());
    }

    if (fmt === 'dd/mm/yyyy') return dd + '/' + mm + '/' + yyyy;
    if (fmt === 'mm/dd/yyyy') return mm + '/' + dd + '/' + yyyy;
    if (fmt === 'yyyy-mm-dd') return yyyy + '-' + mm + '-' + dd;
    return dd + '.' + mm + '.' + yyyy;
  }

  function formatDateTime(dateInput, prefs) {
    return formatDateOnly(dateInput, prefs) + ', ' + formatTimeOnly(dateInput, prefs);
  }

  // =========================================================================
  // Translations Dictionary: Russian (ru), Ukrainian (uk), English (en)
  // =========================================================================

  const DICT = {
    ru: {
      // Language names
      'lang.system': 'Системный (авто)',
      'lang.ru': 'Русский',
      'lang.uk': 'Українська',
      'lang.en': 'English',

      // Topbar
      'topbar.searchPlaceholder': 'Поиск задач, каналов, БЗ...',
      // Topbar & Desktop Menu Bar
      'menu.file': 'Файл',
      'menu.edit': 'Правка',
      'menu.view': 'Вид',
      'menu.history': 'История',
      'menu.window': 'Окно',
      'menu.exit': 'Выйти',
      'menu.minimizeWindow': 'Свернуть окно',
      'menu.closeWindow': 'Закрыть окно',
      'topbar.rolePrefix': 'Роль:',
      'topbar.aiAgent': 'ИИ-Агент',
      'topbar.quickCreate': 'Создать',
      'topbar.themeToggle': 'Сменить тему',
      'topbar.navTitle': 'Навигация',
      'topbar.serverMenuTitle': 'Серверы и проекты Hub Laconio',
      'topbar.diagnostics': 'Диагностика',
      'topbar.newServer': 'Новый сервер',
      'topbar.backups': 'Копии',
      'topbar.backupsTooltip': 'Хранилище резервных копий и откат серверов',
      'topbar.editServer': 'Редактировать сервер',
      'topbar.deleteServer': 'Удалить сервер',
      'topbar.deleteServerProtected': 'Удалить сервер (с защитой)',

      // Sidebar
      'nav.home': 'Главная',
      'nav.serverStatus': 'Состояние сервера',
      'nav.obsidianGraph': 'Карта связей',
      'nav.boardsHub': 'Связи и Доски',
      'nav.boardsHubShort': 'Доски',
      'nav.studioHub': 'Студия',
      'studio.labs': 'Labs',
      'nav.backToBoards': 'К доскам',
      'nav.chatHub': 'Чат и связь',
      'nav.dmsHub': 'Личные сообщения',
      'nav.discordHub': 'Серверы и каналы',
      'nav.aiCorner': 'ИИ-Агент',
      'nav.knowledgeBase': 'База знаний',
      'nav.ssotHub': 'Объекты (SSOT)',
      'nav.ssotHubTitle': 'Реестр объектов (SSOT)',
      'nav.testPanels': 'Тестовые панели',
      'nav.ticketsHub': 'Тикеты',
      'nav.ticketsHubTitle': 'Тикеты',
      'nav.financeHub': 'Финансовый отчёт',
      'nav.moderationHub': 'Модерация',
      'nav.moderationHubTitle': 'Центр модерации',
      'nav.githubHub': 'GitHub Hub',
      'nav.githubHubTitle': 'GitHub · Репозитории и Мониторинг',
      'nav.spaces': 'Пространства',
      'nav.tasks': 'Задачи',
      'nav.spacesTab': 'Пространства',
      'nav.navTab': 'Навигация',
      'nav.locks': 'Замки',
      'nav.locksTooltip': 'Показать скрытые и заблокированные чаты и пространства',
      'nav.createSpace': 'Создать пространство',
      'nav.boards': 'Доски',
      'nav.chatShort': 'Чат',
      'nav.graphShort': 'Граф',
      'nav.serverShort': 'Сервер',
      'nav.aiShort': 'ИИ',
      'rail.home': 'Главная',
      'rail.spaces': 'Задачи',
      'rail.chat': 'Чат',
      'rail.dms': 'Личные',
      'rail.discord': 'Серверы',
      'rail.server': 'Сервер',
      'rail.graph': 'Граф',
      'rail.boards': 'Доски',
      'rail.studio': 'Студия',
      'rail.kb': 'Знания',
      'rail.ssot': 'Объекты',
      'rail.tickets': 'Тикеты',
      'rail.finance': 'Финансы',
      'rail.moderation': 'Модер.',
      'rail.github': 'GitHub',
      'callStage.openStage': 'Сцена звонка',
      'callStage.openBoard': 'Общая доска',
      'callStage.joinWithBoard': 'Звонок + Доска',
      'callStage.goLive': 'Экран',
      'callStage.liveActive': 'Экран идёт',
      'rail.quickCreate': 'Создать задачу (Alt+N)',
      'rail.toggleSidebar': 'Свернуть панель (Ctrl+\\)',
      'rail.expandSidebar': 'Развернуть панель (Ctrl+\\)',
      'rail.guide': 'Обучение и помощь (Alt+H)',
      'rail.guideShort': 'Гайд',
      'nav.guide': 'Гайд и помощь',

      // Chat Hub (DM vs Servers)
      'chat.tabDms': 'Личные',
      'chat.tabServers': 'Серверы',
      'chat.dmTitle': 'Личные сообщения',
      'chat.dmSearchPlaceholder': 'Найти человека или @ник...',
      'chat.newDm': 'Новый диалог',
      'chat.dmPickPerson': 'Выберите участника',
      'chat.dmRecent': 'Диалоги',
      'chat.dmAllPeople': 'Команда',
      'chat.noDms': 'Нет совпадений',
      'chat.dmEmptyTitle': 'Личные сообщения',
      'chat.dmEmptyDesc': 'Выберите участника слева или начните новый диалог 1-на-1.',
      'chat.invite': 'Пригласить',
      'chat.profile': 'Профиль',
      'chat.call': 'Позвонить',
      'chat.backToServers': 'К серверам',
      'chat.savedMessages': 'Избранное',
      'chat.newGroup': 'Новая группа',
      'chat.contacts': 'Контакты',
      'chat.calls': 'Звонки',
      'chat.nightMode': 'Ночной режим',
      'chat.telegramSubtitle': 'Личные чаты, группы и Избранное (Telegram Desktop)',

      // Views & Board
      'view.board': 'Доска',
      'view.list': 'Список',
      'view.shareAndPerms': 'Поделиться и права',
      'view.addTask': 'Задача',
      'view.addTaskFull': 'Добавить задачу',
      'filter.all': 'Все',
      'filter.mcp': 'MCP',
      'filter.aiReview': 'Ждут аппрув',
      'status.backlog': 'Бэклог',
      'status.in_progress': 'В работе',
      'status.ai_review': 'На проверке (от ИИ)',
      'status.done': 'Готово',
      'status.aiReviewSub': 'Закрывает только разработчик',
      'action.approve': 'Одобрить',
      'action.approveAndClose': 'Одобрить и закрыть',
      'action.rework': 'Доработать',

      // Right Panel
      'panel.aiAgent': 'ИИ-Агент',
      'panel.teamChat': 'Чат команды',
      'panel.run': 'Запустить',
      'panel.send': 'Отправить',
      'panel.agentPlaceholder': 'Спросите ИИ-агента или опишите правку сервера...',
      'panel.chatPlaceholder': 'Написать в чат команды...',

      // Profile & Settings Modal Tabs
      'settings.title': 'Настройки пользователя',
      'settings.tab.profile': 'Профиль',
      'settings.tab.appearance': 'Язык и вид',
      'settings.tab.voice': 'Голос и видео',
      'settings.tab.chat': 'Текст и чат',
      'settings.tab.security': 'Безопасность',
      'settings.tab.securityTooltip': 'Безопасность серверов и резервные копии',

      // Card 1: Font Size & Interface Scale
      'settings.scale.title': 'Размер шрифта и интерфейса',
      'settings.scale.subtitle': 'Настройте плотность и масштаб интерфейса под ваш экран (индивидуально для аккаунта).',
      'settings.scale.fontSize': 'Размер шрифта',
      'settings.scale.fontSizeHint': 'Базовый размер текста интерфейса (стандарт 14px).',
      'settings.scale.density': 'Плотность интерфейса',
      'settings.scale.densityHint': 'Комфортный (14px) для спокойной работы или Компактный (13px) для высокой плотности данных.',
      'settings.scale.densityComfort': 'Комфортный (14px)',
      'settings.scale.densityCompact': 'Компактный (13px)',
      'settings.scale.uiScale': 'Масштаб интерфейса',
      'settings.scale.uiScaleHint': 'Пропорционально изменяет панели, кнопки и карточки.',
      'settings.scale.presetDefault': 'Стандарт',
      'settings.scale.reset': 'Сбросить к стандарту',

      // Card 2: Language & Region
      'settings.region.title': 'Язык и регион',
      'settings.region.subtitle': 'Настройте предпочтения языка и часового пояса для вашего профиля.',
      'settings.region.language': 'Язык',
      'settings.region.languageHint': 'Выберите язык интерфейса Hub Laconio.',
      'settings.region.timezone': 'Часовой пояс',
      'settings.region.timezoneHint': 'Используется для отображения времени сообщений, логов и событий.',
      'settings.region.notifyTz': 'Уведомлять о смене часового пояса',
      'settings.region.notifyTzHint': 'Показать уведомление, если системный часовой пояс устройства изменится.',
      'settings.region.detectSystem': 'Определить по системе',

      // Card 3: Time & Date Format
      'settings.datetime.title': 'Формат времени и дат',
      'settings.datetime.subtitle': 'Настройте отображение календаря, часов и дат в вашем интерфейсе.',
      'settings.datetime.weekStart': 'Начало календарной недели',
      'settings.datetime.weekStartHint': 'Какой день отображается первым в календарях и расписаниях.',
      'settings.datetime.sunday': 'Воскресенье',
      'settings.datetime.monday': 'Понедельник',
      'settings.datetime.timeFormat': 'Формат времени',
      'settings.datetime.timeFormatHint': 'Выберите 24-часовой или 12-часовой (AM/PM) формат часов.',
      'settings.datetime.24h': '24-часовой',
      'settings.datetime.12h': '12-часовой',
      'settings.datetime.dateFormat': 'Формат даты',
      'settings.datetime.dateFormatHint': 'Порядок отображения дня, месяца и года.',
      'settings.datetime.preview': 'Превью даты и времени:',

      // Common Modals & Actions
      'common.save': 'Сохранить',
      'common.saveChanges': 'Сохранить изменения',
      'common.cancel': 'Отмена',
      'common.close': 'Закрыть',
      'common.create': 'Создать',
      'common.delete': 'Удалить',
      'common.edit': 'Редактировать',
      'common.permissions': 'Права доступа',
      'common.auditLog': 'Журнал действий',
      'common.serverSettings': 'Настройка сервера',
      'common.roles': 'Роли и права',
      'common.channels': 'Каналы',
      'common.members': 'Участники',

      // Common Toasts
      'toast.settingsSaved': 'Настройки профиля сохранены',
      'toast.regionalApplied': 'Язык, масштаб и часовой пояс применены',
      'toast.tzDetected': 'Определены системные региональные настройки',
      'toast.taskApproved': 'Задача одобрена и переведена в «Готово»',
      'toast.taskRework': 'Задача возвращена на доработку',
      'toast.copied': 'Скопировано в буфер обмена',

      // Authentication, Multi-Account, Vault & Session Policy
      'auth.titleLogin': 'Вход в Hub Laconio',
      'auth.titleRegister': 'Регистрация в Hub Laconio',
      'auth.titleAddAccount': 'Добавить аккаунт',
      'auth.subtitle': 'Рабочее пространство команды, задачи, ИИ-агент и серверная аналитика',
      'auth.tabLogin': 'Вход',
      'auth.tabRegister': 'Регистрация',
      'auth.backToCrm': '← Вернуться в Hub Laconio',
      'auth.identifierLabel': 'Почта или @юзернейм',
      'auth.identifierPlaceholder': 'name@laconio.gg или @username',
      'auth.nameLabel': 'Никнейм',
      'auth.namePlaceholder': 'Введите никнейм',
      'auth.emailLabel': 'Электронная почта',
      'auth.emailPlaceholder': 'Введите ваш email',
      'auth.usernameLabel': '@username',
      'auth.usernamePlaceholder': 'Введите юзернейм',
      'auth.passwordLabel': 'Пароль',
      'auth.passwordConfirmLabel': 'Подтвердите пароль',
      'auth.pwMatchOk': 'Пароли совпадают',
      'auth.pwMismatch': 'Пароли не совпадают',
      'auth.emailValid': 'Email корректен',
      'auth.nicknameValid': 'Никнейм подходит',
      'auth.pwWeak': 'Слабый пароль',
      'auth.pwFair': 'Средний пароль',
      'auth.pwGood': 'Хороший пароль',
      'auth.pwStrong': 'Надёжный пароль',
      'auth.savePassword': 'Сохранить пароль на будущее',
      'auth.autoLoginLabel': 'Автоматический вход',
      'auth.autoLoginHint': 'Оставаться в системе после закрытия и повторного открытия браузера',
      'auth.submitLogin': 'Войти',
      'auth.submitRegister': 'Создать аккаунт',
      'auth.orContinueWith': 'или продолжить через',
      'auth.continueGoogle': 'Продолжить с Google',
      'auth.continueApple': 'Продолжить с Apple',
      'auth.continueTelegram': 'Продолжить с Telegram',
      'auth.openGoogleOAuth': 'Войти через сервисы Google',
      'auth.openAppleOAuth': 'Продолжить через Apple ID',
      'auth.openTelegramBot': 'Перейти в Telegram',
      'auth.configureProviders': 'Настроить OAuth-провайдеры',
      'auth.savedAccountsTitle': 'Сохранённые аккаунты',
      'auth.savedPasswordBadge': 'Пароль сохранён',
      'auth.quickSignIn': 'Быстрый вход',
      'auth.forgetAccount': 'Забыть',
      'auth.profileSectionTitle': 'Аккаунты и безопасность входа',
      'auth.accountsTitle': 'Аккаунты на этом устройстве',
      'auth.activeBadge': 'Активный',
      'auth.switchAccount': 'Переключиться',
      'auth.addAccount': 'Добавить аккаунт',
      'auth.removeAccount': 'Удалить',
      'auth.sessionTitle': 'Автоматический вход и сессия',
      'auth.autoLoginSetting': 'Автоматический вход',
      'auth.autoLoginSettingDesc': 'Сохранять активную сессию между перезапусками браузера',
      'auth.sessionModeLabel': 'Режим хранения сессии',
      'auth.sessionPersistent': 'Постоянная (между сеансами)',
      'auth.sessionTabOnly': 'Только текущая вкладка',
      'auth.inactivityLabel': 'Тайм-аут неактивности',
      'auth.inactivityNever': 'Никогда',
      'auth.inactivity30m': '30 минут',
      'auth.inactivity2h': '2 часа',
      'auth.inactivity24h': '24 часа',
      'auth.clearVault': 'Очистить сохранённые пароли',
      'auth.signOut': 'Выйти из аккаунта',
      'auth.signOutAll': 'Выйти из всех аккаунтов',
      'auth.menuSignOut': 'Выйти из аккаунта',
      'auth.providerPassword': 'Пароль',
      'auth.providerGoogle': 'Google',
      'auth.providerApple': 'Apple',
      'auth.providerTelegram': 'Telegram',
      'auth.welcomeBack': 'Добро пожаловать, {name}!',
      'auth.switchedTo': 'Аккаунт переключён: {name}',
      'auth.signedOut': 'Вы вышли из аккаунта',
      'auth.sessionExpired': 'Сессия завершена из-за неактивности. Войдите снова.',
      'auth.legacyBannerTitle': 'Найден сохранённый профиль v0.14',
      'auth.legacyBannerDesc': 'Перенесите существующий профиль и настройки в аккаунт в 1 клик',
      'auth.legacyContinue': 'Продолжить с профилем',
      'auth.providerConfigTitle': 'Настройка OAuth-провайдеров',
      'auth.vaultCleared': 'Хранилище паролей очищено',
      'auth.errorInvalidCredentials': 'Неверный логин или пароль',
      'auth.errorPasswordMismatch': 'Пароли не совпадают',
      'auth.errorRequiredFields': 'Заполните все обязательные поля',

      // Social: Direct Messages & Invites
      'social.dm': 'Личные сообщения',
      'social.dms': 'Личные сообщения',
      'social.openDm': 'Открыть ЛС',
      'social.invite': 'Пригласить',
      'social.inviteTitle': 'Пригласить в канал или пространство',
      'social.inviteSearchPlaceholder': 'Поиск серверов, пространств, досок, каналов...',
      'social.inviteSent': 'Приглашение отправлено @{username} в ЛС',
      'social.inviteEmpty': 'Подходящие каналы или пространства не найдены',
      'social.inviteKicker': 'Приглашение в канал / пространство',
      'social.joinChannel': 'Присоединиться',
      'social.goToTarget': 'Перейти',
      'social.mention': 'Упомянуть',
      'social.fullProfile': 'Полный профиль',
      'social.editProfile': 'Редактировать профиль',

      // Quick Task Creator
      'quickTask.title': 'Быстрая задача',
      'quickTask.create': 'Создать задачу',
      'quickTask.taskTitle': 'Название задачи',
      'quickTask.taskTitlePlaceholder': 'Например: Настроить права канала или исправить баг...',
      'quickTask.description': 'Описание',
      'quickTask.descriptionPlaceholder': 'Добавьте детали, критерии готовности или ссылки...',
      'quickTask.destination': 'Куда добавить',
      'quickTask.server': 'Сервер',
      'quickTask.space': 'Пространство',
      'quickTask.list': 'Список / Доска',
      'quickTask.status': 'Статус',
      'quickTask.priority': 'Приоритет',
      'quickTask.assignee': 'Исполнитель',
      'quickTask.dueDate': 'Срок',
      'quickTask.tags': 'Теги',
      'quickTask.tagsPlaceholder': 'Добавить тег и нажать Enter...',
      'quickTask.source': 'Источник',
      'quickTask.linkedKb': 'Статья базы знаний',
      'quickTask.createdToast': 'Задача создана',
      'quickTask.openTask': 'Открыть →'
    },

    uk: {
      // Language names
      'lang.system': 'Системна (авто)',
      'lang.ru': 'Русский',
      'lang.uk': 'Українська',
      'lang.en': 'English',

      // Topbar
      'topbar.searchPlaceholder': 'Пошук завдань, каналів, БЗ...',
      // Topbar & Desktop Menu Bar
      'menu.file': 'Файл',
      'menu.edit': 'Редагування',
      'menu.view': 'Вигляд',
      'menu.history': 'Історія',
      'menu.window': 'Вікно',
      'menu.exit': 'Вийти',
      'menu.minimizeWindow': 'Згорнути вікно',
      'menu.closeWindow': 'Закрити вікно',
      'topbar.rolePrefix': 'Роль:',
      'topbar.aiAgent': 'ШІ-Агент',
      'topbar.quickCreate': 'Створити',
      'topbar.themeToggle': 'Змінити тему',
      'topbar.navTitle': 'Навігація',
      'topbar.serverMenuTitle': 'Сервери та проєкти Hub Laconio',
      'topbar.diagnostics': 'Діагностика',
      'topbar.newServer': 'Новий сервер',
      'topbar.backups': 'Копії',
      'topbar.backupsTooltip': 'Сховище резервних копій і відкат серверів',
      'topbar.editServer': 'Редагувати сервер',
      'topbar.deleteServer': 'Видалити сервер',
      'topbar.deleteServerProtected': 'Видалити сервер (із захистом)',

      // Sidebar
      'nav.home': 'Головна',
      'nav.serverStatus': 'Стан сервера',
      'nav.obsidianGraph': 'Карта зв’язків',
      'nav.boardsHub': 'Звʼязки і Дошки',
      'nav.boardsHubShort': 'Дошки',
      'nav.studioHub': 'Студія',
      'studio.labs': 'Labs',
      'nav.backToBoards': 'До дощок',
      'nav.chatHub': 'Чат і зв’язок',
      'nav.dmsHub': 'Особисті повідомлення',
      'nav.discordHub': 'Сервери та канали',
      'nav.aiCorner': 'ШІ-Агент',
      'nav.knowledgeBase': 'База знань',
      'nav.ssotHub': 'Об’єкти (SSOT)',
      'nav.ssotHubTitle': 'Реєстр об’єктів (SSOT)',
      'nav.testPanels': 'Тестові панелі',
      'nav.ticketsHub': 'Тікети',
      'nav.ticketsHubTitle': 'Тікети',
      'nav.financeHub': 'Фінансовий звіт',
      'nav.moderationHub': 'Модерація',
      'nav.moderationHubTitle': 'Центр модерації',
      'nav.githubHub': 'GitHub Hub',
      'nav.githubHubTitle': 'GitHub · Репозиторії та Моніторинг',
      'nav.spaces': 'Простори',
      'nav.tasks': 'Завдання',
      'nav.spacesTab': 'Простори',
      'nav.navTab': 'Навігація',
      'nav.locks': 'Замки',
      'nav.locksTooltip': 'Показати приховані та заблоковані чати й простори',
      'nav.createSpace': 'Створити простір',
      'nav.boards': 'Дошки',
      'nav.chatShort': 'Чат',
      'nav.graphShort': 'Граф',
      'nav.serverShort': 'Сервер',
      'nav.aiShort': 'ШІ',
      'rail.home': 'Головна',
      'rail.spaces': 'Завдання',
      'rail.chat': 'Чат',
      'rail.dms': 'Особисті',
      'rail.discord': 'Сервери',
      'rail.server': 'Сервер',
      'rail.graph': 'Граф',
      'rail.boards': 'Дошки',
      'rail.studio': 'Студія',
      'rail.kb': 'Знання',
      'rail.ssot': 'Об’єкти',
      'rail.tickets': 'Тікети',
      'rail.finance': 'Фінанси',
      'rail.moderation': 'Модер.',
      'rail.github': 'GitHub',
      'callStage.openStage': 'Сцена дзвінка',
      'callStage.openBoard': 'Спільна дошка',
      'callStage.joinWithBoard': 'Дзвінок + Дошка',
      'callStage.goLive': 'Екран',
      'callStage.liveActive': 'Ефір йде',
      'rail.quickCreate': 'Створити завдання (Alt+N)',
      'rail.toggleSidebar': 'Згорнути панель (Ctrl+\\)',
      'rail.expandSidebar': 'Розгорнути панель (Ctrl+\\)',
      'rail.guide': 'Навчання та допомога (Alt+H)',
      'rail.guideShort': 'Гайд',
      'nav.guide': 'Гайд і допомога',

      // Chat Hub (DM vs Servers)
      'chat.tabDms': 'Особисті',
      'chat.tabServers': 'Сервери',
      'chat.dmTitle': 'Особисті повідомлення',
      'chat.dmSearchPlaceholder': 'Знайти людину або @нік...',
      'chat.newDm': 'Новий діалог',
      'chat.dmPickPerson': 'Оберіть учасника',
      'chat.dmRecent': 'Діалоги',
      'chat.dmAllPeople': 'Команда',
      'chat.noDms': 'Немає збігів',
      'chat.dmEmptyTitle': 'Особисті повідомлення',
      'chat.dmEmptyDesc': 'Оберіть учасника зліва або почніть новий діалог 1-на-1.',
      'chat.invite': 'Запросити',
      'chat.profile': 'Профіль',
      'chat.call': 'Подзвонити',
      'chat.backToServers': 'До серверів',
      'chat.savedMessages': 'Збережене',
      'chat.newGroup': 'Нова група',
      'chat.contacts': 'Контакти',
      'chat.calls': 'Дзвінки',
      'chat.nightMode': 'Нічний режим',
      'chat.telegramSubtitle': 'Особисті чати, групи та Збережене (Telegram Desktop)',

      // Views & Board
      'view.board': 'Дошка',
      'view.list': 'Список',
      'view.shareAndPerms': 'Поділитися і права',
      'view.addTask': 'Завдання',
      'view.addTaskFull': 'Додати завдання',
      'filter.all': 'Усі',
      'filter.mcp': 'MCP',
      'filter.aiReview': 'Чекають апрув',
      'status.backlog': 'Беклог',
      'status.in_progress': 'У роботі',
      'status.ai_review': 'На перевірці (від ШІ)',
      'status.done': 'Готово',
      'status.aiReviewSub': 'Закриває лише розробник',
      'action.approve': 'Схвалити',
      'action.approveAndClose': 'Схвалити і закрити',
      'action.rework': 'На доопрацювання',

      // Right Panel
      'panel.aiAgent': 'ШІ-Агент',
      'panel.teamChat': 'Чат команди',
      'panel.run': 'Запустити',
      'panel.send': 'Надіслати',
      'panel.agentPlaceholder': 'Запитайте ШІ-агента або опишіть правку сервера...',
      'panel.chatPlaceholder': 'Написати в чат команди...',

      // Profile & Settings Modal Tabs
      'settings.title': 'Налаштування користувача',
      'settings.tab.profile': 'Профіль',
      'settings.tab.appearance': 'Мова і вигляд',
      'settings.tab.voice': 'Голос і відео',
      'settings.tab.chat': 'Текст і чат',
      'settings.tab.security': 'Безпека',
      'settings.tab.securityTooltip': 'Безпека серверів і резервні копії',

      // Card 1: Font Size & Interface Scale
      'settings.scale.title': 'Розмір шрифту та інтерфейсу',
      'settings.scale.subtitle': 'Налаштуйте щільність і масштаб інтерфейсу під ваш екран (індивідуально для акаунту).',
      'settings.scale.fontSize': 'Розмір шрифту',
      'settings.scale.fontSizeHint': 'Базовий розмір тексту інтерфейсу (стандарт 14px).',
      'settings.scale.density': 'Щільність інтерфейсу',
      'settings.scale.densityHint': 'Комфортний (14px) для спокійної роботи або Компактний (13px) для високої щільності даних.',
      'settings.scale.densityComfort': 'Комфортний (14px)',
      'settings.scale.densityCompact': 'Компактний (13px)',
      'settings.scale.uiScale': 'Масштаб інтерфейсу',
      'settings.scale.uiScaleHint': 'Пропорційно змінює панелі, кнопки та картки.',
      'settings.scale.presetDefault': 'Стандарт',
      'settings.scale.reset': 'Скинути до стандарту',

      // Card 2: Language & Region
      'settings.region.title': 'Мова та регіон',
      'settings.region.subtitle': 'Налаштуйте вподобання мови та часового поясу для вашого профілю.',
      'settings.region.language': 'Мова',
      'settings.region.languageHint': 'Оберіть мову інтерфейсу Hub Laconio.',
      'settings.region.timezone': 'Часовий пояс',
      'settings.region.timezoneHint': 'Використовується для відображення часу повідомлень, логів і подій.',
      'settings.region.notifyTz': 'Сповіщати про зміну часового поясу',
      'settings.region.notifyTzHint': 'Показати сповіщення, якщо системний часовий пояс пристрою зміниться.',
      'settings.region.detectSystem': 'Визначити за системою',

      // Card 3: Time & Date Format
      'settings.datetime.title': 'Формат часу і дат',
      'settings.datetime.subtitle': 'Налаштуйте відображення календаря, годинника та дат у вашому інтерфейсі.',
      'settings.datetime.weekStart': 'Початок календарного тижня',
      'settings.datetime.weekStartHint': 'Який день відображається першим у календарях та розкладах.',
      'settings.datetime.sunday': 'Неділя',
      'settings.datetime.monday': 'Понеділок',
      'settings.datetime.timeFormat': 'Формат часу',
      'settings.datetime.timeFormatHint': 'Оберіть 24-годинний або 12-годинний (AM/PM) формат годинника.',
      'settings.datetime.24h': '24-годинний',
      'settings.datetime.12h': '12-годинний',
      'settings.datetime.dateFormat': 'Формат дати',
      'settings.datetime.dateFormatHint': 'Порядок відображення дня, місяця та року.',
      'settings.datetime.preview': 'Попередній перегляд дати й часу:',

      // Common Modals & Actions
      'common.save': 'Зберегти',
      'common.saveChanges': 'Зберегти зміни',
      'common.cancel': 'Скасувати',
      'common.close': 'Закрити',
      'common.create': 'Створити',
      'common.delete': 'Видалити',
      'common.edit': 'Редагувати',
      'common.permissions': 'Права доступу',
      'common.auditLog': 'Журнал дій',
      'common.serverSettings': 'Налаштування сервера',
      'common.roles': 'Ролі та права',
      'common.channels': 'Канали',
      'common.members': 'Учасники',

      // Common Toasts
      'toast.settingsSaved': 'Налаштування профілю збережено',
      'toast.regionalApplied': 'Мову, масштаб і часовий пояс застосовано',
      'toast.tzDetected': 'Визначено системні регіональні налаштування',
      'toast.taskApproved': 'Завдання схвалено та переведено в «Готово»',
      'toast.taskRework': 'Завдання повернуто на доопрацювання',
      'toast.copied': 'Скопійовано до буфера обміну',

      // Authentication, Multi-Account, Vault & Session Policy
      'auth.titleLogin': 'Вхід у Hub Laconio',
      'auth.titleRegister': 'Реєстрація в Hub Laconio',
      'auth.titleAddAccount': 'Додати акаунт',
      'auth.subtitle': 'Робочий простір команди, завдання, ШІ-агент та серверна аналітика',
      'auth.tabLogin': 'Вхід',
      'auth.tabRegister': 'Реєстрація',
      'auth.backToCrm': '← Повернутися до Hub Laconio',
      'auth.identifierLabel': 'Пошта або @юзернейм',
      'auth.identifierPlaceholder': 'name@laconio.gg або @username',
      'auth.nameLabel': 'Нікнейм',
      'auth.namePlaceholder': 'Введіть нікнейм',
      'auth.emailLabel': 'Електронна пошта',
      'auth.emailPlaceholder': 'Введіть ваш email',
      'auth.usernameLabel': '@username',
      'auth.usernamePlaceholder': 'Введіть юзернейм',
      'auth.passwordLabel': 'Пароль',
      'auth.passwordConfirmLabel': 'Підтвердіть пароль',
      'auth.pwMatchOk': 'Паролі збігаються',
      'auth.pwMismatch': 'Паролі не збігаються',
      'auth.emailValid': 'Email коректний',
      'auth.nicknameValid': 'Нікнейм підходить',
      'auth.pwWeak': 'Слабкий пароль',
      'auth.pwFair': 'Середній пароль',
      'auth.pwGood': 'Добрий пароль',
      'auth.pwStrong': 'Надійний пароль',
      'auth.savePassword': 'Зберегти пароль на майбутнє',
      'auth.autoLoginLabel': 'Автоматичний вхід',
      'auth.autoLoginHint': 'Залишатися в системі після закриття та повторного відкриття браузера',
      'auth.submitLogin': 'Увійти',
      'auth.submitRegister': 'Створити акаунт',
      'auth.orContinueWith': 'або продовжити через',
      'auth.continueGoogle': 'Продовжити з Google',
      'auth.continueApple': 'Продовжити з Apple',
      'auth.continueTelegram': 'Продовжити з Telegram',
      'auth.openGoogleOAuth': 'Увійти через сервіси Google',
      'auth.openAppleOAuth': 'Продовжити через Apple ID',
      'auth.openTelegramBot': 'Перейти в Telegram',
      'auth.configureProviders': 'Налаштувати OAuth-провайдери',
      'auth.savedAccountsTitle': 'Збережені акаунти',
      'auth.savedPasswordBadge': 'Пароль збережено',
      'auth.quickSignIn': 'Швидкий вхід',
      'auth.forgetAccount': 'Забути',
      'auth.profileSectionTitle': 'Акаунти та безпека входу',
      'auth.accountsTitle': 'Акаунти на цьому пристрої',
      'auth.activeBadge': 'Активний',
      'auth.switchAccount': 'Перемкнутися',
      'auth.addAccount': 'Додати акаунт',
      'auth.removeAccount': 'Видалити',
      'auth.sessionTitle': 'Автоматичний вхід і сесія',
      'auth.autoLoginSetting': 'Автоматичний вхід',
      'auth.autoLoginSettingDesc': 'Зберігати активну сесію між перезапусками браузера',
      'auth.sessionModeLabel': 'Режим зберігання сесії',
      'auth.sessionPersistent': 'Постійна (між сеансами)',
      'auth.sessionTabOnly': 'Лише поточна вкладка',
      'auth.inactivityLabel': 'Тайм-аут неактивності',
      'auth.inactivityNever': 'Ніколи',
      'auth.inactivity30m': '30 хвилин',
      'auth.inactivity2h': '2 години',
      'auth.inactivity24h': '24 години',
      'auth.clearVault': 'Очистити збережені паролі',
      'auth.signOut': 'Вийти з акаунта',
      'auth.signOutAll': 'Вийти з усіх акаунтів',
      'auth.menuSignOut': 'Вийти з акаунта',
      'auth.providerPassword': 'Пароль',
      'auth.providerGoogle': 'Google',
      'auth.providerApple': 'Apple',
      'auth.providerTelegram': 'Telegram',
      'auth.welcomeBack': 'Ласкаво просимо, {name}!',
      'auth.switchedTo': 'Акаунт перемкнено: {name}',
      'auth.signedOut': 'Ви вийшли з акаунта',
      'auth.sessionExpired': 'Сесію завершено через неактивність. Увійдіть знову.',
      'auth.legacyBannerTitle': 'Знайдено збережений профіль v0.14',
      'auth.legacyBannerDesc': 'Перенесіть існуючий профіль і налаштування в акаунт в 1 клік',
      'auth.legacyContinue': 'Продовжити з профілем',
      'auth.providerConfigTitle': 'Налаштування OAuth-провайдерів',
      'auth.vaultCleared': 'Сховище паролів очищено',
      'auth.errorInvalidCredentials': 'Невірний логін або пароль',
      'auth.errorPasswordMismatch': 'Паролі не співпадають',
      'auth.errorRequiredFields': 'Заповніть усі обов’язкові поля',

      // Social: Direct Messages & Invites
      'social.dm': 'Особисті повідомлення',
      'social.dms': 'Особисті повідомлення',
      'social.openDm': 'Відкрити ОП',
      'social.invite': 'Запросити',
      'social.inviteTitle': 'Запросити до каналу або простору',
      'social.inviteSearchPlaceholder': 'Пошук серверів, просторів, дощок, каналів...',
      'social.inviteSent': 'Запрошення надіслано @{username} в ОП',
      'social.inviteEmpty': 'Відповідних каналів або просторів не знайдено',
      'social.inviteKicker': 'Запрошення до каналу / простору',
      'social.joinChannel': 'Приєднатися',
      'social.goToTarget': 'Перейти',
      'social.mention': 'Згадати',
      'social.fullProfile': 'Повний профіль',
      'social.editProfile': 'Редагувати профіль',

      // Quick Task Creator
      'quickTask.title': 'Швидке завдання',
      'quickTask.create': 'Створити завдання',
      'quickTask.taskTitle': 'Назва завдання',
      'quickTask.taskTitlePlaceholder': 'Наприклад: Налаштувати права каналу або виправити баг...',
      'quickTask.description': 'Опис',
      'quickTask.descriptionPlaceholder': 'Додайте деталі, критерії готовності або посилання...',
      'quickTask.destination': 'Куди додати',
      'quickTask.server': 'Сервер',
      'quickTask.space': 'Простір',
      'quickTask.list': 'Список / Дошка',
      'quickTask.status': 'Статус',
      'quickTask.priority': 'Пріоритет',
      'quickTask.assignee': 'Виконавець',
      'quickTask.dueDate': 'Термін',
      'quickTask.tags': 'Теги',
      'quickTask.tagsPlaceholder': 'Додати тег і натиснути Enter...',
      'quickTask.source': 'Джерело',
      'quickTask.linkedKb': 'Стаття бази знань',
      'quickTask.createdToast': 'Завдання створено',
      'quickTask.openTask': 'Відкрити →'
    },

    en: {
      // Language names
      'lang.system': 'System (auto)',
      'lang.ru': 'Русский',
      'lang.uk': 'Українська',
      'lang.en': 'English',

      // Topbar
      'topbar.searchPlaceholder': 'Search tasks, channels, wiki...',
      // Topbar & Desktop Menu Bar
      'menu.file': 'File',
      'menu.edit': 'Edit',
      'menu.view': 'View',
      'menu.history': 'History',
      'menu.window': 'Window',
      'menu.exit': 'Exit',
      'menu.minimizeWindow': 'Minimize Window',
      'menu.closeWindow': 'Close Window',
      'topbar.rolePrefix': 'Role:',
      'topbar.aiAgent': 'AI Agent',
      'topbar.quickCreate': 'New',
      'topbar.themeToggle': 'Toggle theme',
      'topbar.navTitle': 'Navigation',
      'topbar.serverMenuTitle': 'Hub Laconio Servers & Projects',
      'topbar.diagnostics': 'Diagnostics',
      'topbar.newServer': 'New server',
      'topbar.backups': 'Backups',
      'topbar.backupsTooltip': 'Server backup vault & point-in-time rollback',
      'topbar.editServer': 'Edit server',
      'topbar.deleteServer': 'Delete server',
      'topbar.deleteServerProtected': 'Delete server (protected)',

      // Sidebar
      'nav.home': 'Home',
      'nav.serverStatus': 'Server Status',
      'nav.obsidianGraph': 'Link Graph',
      'nav.boardsHub': 'Boards & Relations',
      'nav.boardsHubShort': 'Boards',
      'nav.studioHub': 'Studio',
      'studio.labs': 'Labs',
      'nav.backToBoards': 'To boards',
      'nav.chatHub': 'Chat & Voice',
      'nav.dmsHub': 'Direct Messages',
      'nav.discordHub': 'Servers & Channels',
      'nav.aiCorner': 'AI Agent',
      'nav.knowledgeBase': 'Knowledge Base',
      'nav.ssotHub': 'Objects (SSOT)',
      'nav.ssotHubTitle': 'SSOT Object Registry',
      'nav.testPanels': 'Test Panels',
      'nav.ticketsHub': 'Tickets',
      'nav.ticketsHubTitle': 'Tickets',
      'nav.financeHub': 'Financial Report',
      'nav.moderationHub': 'Moderation',
      'nav.moderationHubTitle': 'Moderation Center',
      'nav.githubHub': 'GitHub Hub',
      'nav.githubHubTitle': 'GitHub · Repositories & Monitoring',
      'nav.spaces': 'Spaces',
      'nav.tasks': 'Tasks',
      'nav.spacesTab': 'Spaces',
      'nav.navTab': 'Navigation',
      'nav.locks': 'Locks',
      'nav.locksTooltip': 'Show hidden and locked chats & spaces',
      'nav.createSpace': 'Create space',
      'nav.boards': 'Boards',
      'nav.chatShort': 'Chat',
      'nav.graphShort': 'Graph',
      'nav.serverShort': 'Server',
      'nav.aiShort': 'AI',
      'rail.home': 'Home',
      'rail.spaces': 'Tasks',
      'rail.chat': 'Chat',
      'rail.dms': 'Direct',
      'rail.discord': 'Servers',
      'rail.server': 'Server',
      'rail.graph': 'Graph',
      'rail.boards': 'Boards',
      'rail.studio': 'Studio',
      'rail.kb': 'KB',
      'rail.ssot': 'Objects',
      'rail.tickets': 'Tickets',
      'rail.finance': 'Finance',
      'rail.moderation': 'Mod',
      'rail.github': 'GitHub',
      'callStage.openStage': 'Call Stage',
      'callStage.openBoard': 'Call Board',
      'callStage.joinWithBoard': 'Call + Board',
      'callStage.goLive': 'Screen',
      'callStage.liveActive': 'Live',
      'rail.quickCreate': 'New task (Alt+N)',
      'rail.toggleSidebar': 'Collapse sidebar (Ctrl+\\)',
      'rail.expandSidebar': 'Expand sidebar (Ctrl+\\)',
      'rail.guide': 'Guide & Help (Alt+H)',
      'rail.guideShort': 'Guide',
      'nav.guide': 'Guide & Help',

      // Chat Hub (DM vs Servers)
      'chat.tabDms': 'Direct',
      'chat.tabServers': 'Servers',
      'chat.dmTitle': 'Direct Messages',
      'chat.dmSearchPlaceholder': 'Find person or @handle...',
      'chat.newDm': 'New chat',
      'chat.dmPickPerson': 'Choose teammate',
      'chat.dmRecent': 'Conversations',
      'chat.dmAllPeople': 'Team',
      'chat.noDms': 'No matches found',
      'chat.dmEmptyTitle': 'Direct Messages',
      'chat.dmEmptyDesc': 'Pick a teammate on the left or start a new 1-on-1 conversation.',
      'chat.invite': 'Invite',
      'chat.profile': 'Profile',
      'chat.call': 'Call',
      'chat.backToServers': 'To servers',
      'chat.savedMessages': 'Saved Messages',
      'chat.newGroup': 'New Group',
      'chat.contacts': 'Contacts',
      'chat.calls': 'Calls',
      'chat.nightMode': 'Night Mode',
      'chat.telegramSubtitle': 'Direct chats, groups & Saved Messages (Telegram Desktop)',

      // Views & Board
      'view.board': 'Board',
      'view.list': 'List',
      'view.shareAndPerms': 'Share & Permissions',
      'view.addTask': 'Task',
      'view.addTaskFull': 'Add task',
      'filter.all': 'All',
      'filter.mcp': 'MCP',
      'filter.aiReview': 'Awaiting approval',
      'status.backlog': 'Backlog',
      'status.in_progress': 'In Progress',
      'status.ai_review': 'AI Review',
      'status.done': 'Done',
      'status.aiReviewSub': 'Developer approval required',
      'action.approve': 'Approve',
      'action.approveAndClose': 'Approve & Close',
      'action.rework': 'Rework',

      // Right Panel
      'panel.aiAgent': 'AI Agent',
      'panel.teamChat': 'Team Chat',
      'panel.run': 'Run',
      'panel.send': 'Send',
      'panel.agentPlaceholder': 'Ask the AI agent or describe a server change...',
      'panel.chatPlaceholder': 'Message team chat...',

      // Profile & Settings Modal Tabs
      'settings.title': 'User Settings',
      'settings.tab.profile': 'Profile',
      'settings.tab.appearance': 'Language & View',
      'settings.tab.voice': 'Voice & Video',
      'settings.tab.chat': 'Text & Chat',
      'settings.tab.security': 'Security',
      'settings.tab.securityTooltip': 'Server security & backups',

      // Card 1: Font Size & Interface Scale
      'settings.scale.title': 'Font Size & Interface Scale',
      'settings.scale.subtitle': 'Customize text density and workspace scale for your screen (saved per account).',
      'settings.scale.fontSize': 'Font size',
      'settings.scale.fontSizeHint': 'Base UI font size (standard 14px).',
      'settings.scale.density': 'Interface density',
      'settings.scale.densityHint': 'Comfort (14px) for calm reading or Compact (13px) for dense views.',
      'settings.scale.densityComfort': 'Comfort (14px)',
      'settings.scale.densityCompact': 'Compact (13px)',
      'settings.scale.uiScale': 'Interface scale',
      'settings.scale.uiScaleHint': 'Proportionally scales panels, buttons, and cards.',
      'settings.scale.presetDefault': 'Standard',
      'settings.scale.reset': 'Reset to default',

      // Card 2: Language & Region
      'settings.region.title': 'Language & Region',
      'settings.region.subtitle': 'Customize your language and timezone preferences.',
      'settings.region.language': 'Language',
      'settings.region.languageHint': 'Choose the display language for Hub Laconio.',
      'settings.region.timezone': 'Time zone',
      'settings.region.timezoneHint': 'Used for timestamps across chat, audit logs, and events.',
      'settings.region.notifyTz': 'Notify me of time zone changes',
      'settings.region.notifyTzHint': 'Show a notification if your device system time zone changes.',
      'settings.region.detectSystem': 'Detect from system',

      // Card 3: Time & Date Format
      'settings.datetime.title': 'Time & Date Format',
      'settings.datetime.subtitle': 'Choose how calendars, clocks, and dates appear in your workspace.',
      'settings.datetime.weekStart': 'Start of the calendar week',
      'settings.datetime.weekStartHint': 'Which day appears first in calendars and schedules.',
      'settings.datetime.sunday': 'Sunday',
      'settings.datetime.monday': 'Monday',
      'settings.datetime.timeFormat': 'Time format',
      'settings.datetime.timeFormatHint': 'Choose between 24-hour and 12-hour (AM/PM) clocks.',
      'settings.datetime.24h': '24 hour',
      'settings.datetime.12h': '12 hour',
      'settings.datetime.dateFormat': 'Date format',
      'settings.datetime.dateFormatHint': 'Order of day, month, and year across dates.',
      'settings.datetime.preview': 'Live date & time preview:',

      // Common Modals & Actions
      'common.save': 'Save',
      'common.saveChanges': 'Save changes',
      'common.cancel': 'Cancel',
      'common.close': 'Close',
      'common.create': 'Create',
      'common.delete': 'Delete',
      'common.edit': 'Edit',
      'common.permissions': 'Permissions',
      'common.auditLog': 'Audit Log',
      'common.serverSettings': 'Server Settings',
      'common.roles': 'Roles & Permissions',
      'common.channels': 'Channels',
      'common.members': 'Members',

      // Common Toasts
      'toast.settingsSaved': 'Profile settings saved',
      'toast.regionalApplied': 'Language, scale, and time zone applied',
      'toast.tzDetected': 'System regional defaults detected',
      'toast.taskApproved': 'Task approved and moved to Done',
      'toast.taskRework': 'Task returned for rework',
      'toast.copied': 'Copied to clipboard',

      // Authentication, Multi-Account, Vault & Session Policy
      'auth.titleLogin': 'Sign in to Hub Laconio',
      'auth.titleRegister': 'Create a Hub Laconio Account',
      'auth.titleAddAccount': 'Add Account',
      'auth.subtitle': 'Team workspace, boards, AI agent, and live server analytics',
      'auth.tabLogin': 'Sign In',
      'auth.tabRegister': 'Sign Up',
      'auth.backToCrm': '← Back to Hub Laconio',
      'auth.identifierLabel': 'Email or @username',
      'auth.identifierPlaceholder': 'name@laconio.gg or @username',
      'auth.nameLabel': 'Nickname',
      'auth.namePlaceholder': 'Enter nickname',
      'auth.emailLabel': 'Email address',
      'auth.emailPlaceholder': 'Enter your email',
      'auth.usernameLabel': '@username',
      'auth.usernamePlaceholder': 'Enter username',
      'auth.passwordLabel': 'Password',
      'auth.passwordConfirmLabel': 'Confirm password',
      'auth.pwMatchOk': 'Passwords match',
      'auth.pwMismatch': 'Passwords do not match',
      'auth.emailValid': 'Valid email',
      'auth.nicknameValid': 'Nickname looks good',
      'auth.pwWeak': 'Weak password',
      'auth.pwFair': 'Fair password',
      'auth.pwGood': 'Good password',
      'auth.pwStrong': 'Strong password',
      'auth.savePassword': 'Save password for future sign-ins',
      'auth.autoLoginLabel': 'Automatic sign-in',
      'auth.autoLoginHint': 'Stay signed in across browser restarts',
      'auth.submitLogin': 'Sign In',
      'auth.submitRegister': 'Create Account',
      'auth.orContinueWith': 'or continue with',
      'auth.continueGoogle': 'Continue with Google',
      'auth.continueApple': 'Continue with Apple',
      'auth.continueTelegram': 'Continue with Telegram',
      'auth.openGoogleOAuth': 'Sign in with Google Services',
      'auth.openAppleOAuth': 'Continue with Apple ID',
      'auth.openTelegramBot': 'Open Telegram',
      'auth.configureProviders': 'Configure OAuth Providers',
      'auth.savedAccountsTitle': 'Saved Accounts',
      'auth.savedPasswordBadge': 'Password saved',
      'auth.quickSignIn': 'Quick Sign-In',
      'auth.forgetAccount': 'Forget',
      'auth.profileSectionTitle': 'Accounts & Sign-In Security',
      'auth.accountsTitle': 'Accounts on this device',
      'auth.activeBadge': 'Active',
      'auth.switchAccount': 'Switch',
      'auth.addAccount': 'Add account',
      'auth.removeAccount': 'Remove',
      'auth.sessionTitle': 'Auto-Login & Session Policy',
      'auth.autoLoginSetting': 'Automatic sign-in',
      'auth.autoLoginSettingDesc': 'Keep your session active after closing and reopening the browser',
      'auth.sessionModeLabel': 'Session persistence',
      'auth.sessionPersistent': 'Persistent (across browser sessions)',
      'auth.sessionTabOnly': 'Current tab only',
      'auth.inactivityLabel': 'Inactivity timeout',
      'auth.inactivityNever': 'Never',
      'auth.inactivity30m': '30 minutes',
      'auth.inactivity2h': '2 hours',
      'auth.inactivity24h': '24 hours',
      'auth.clearVault': 'Clear saved passwords',
      'auth.signOut': 'Sign Out',
      'auth.signOutAll': 'Sign Out All Accounts',
      'auth.menuSignOut': 'Sign Out',
      'auth.providerPassword': 'Password',
      'auth.providerGoogle': 'Google',
      'auth.providerApple': 'Apple',
      'auth.providerTelegram': 'Telegram',
      'auth.welcomeBack': 'Welcome back, {name}!',
      'auth.switchedTo': 'Switched account to {name}',
      'auth.signedOut': 'Signed out of account',
      'auth.sessionExpired': 'Your session expired due to inactivity. Please sign in again.',
      'auth.legacyBannerTitle': 'Saved v0.14 profile found',
      'auth.legacyBannerDesc': 'Migrate your existing profile and settings into an account in 1 click',
      'auth.legacyContinue': 'Continue with profile',
      'auth.providerConfigTitle': 'OAuth Provider Configuration',
      'auth.vaultCleared': 'Saved passwords vault cleared',
      'auth.errorInvalidCredentials': 'Invalid email/username or password',
      'auth.errorPasswordMismatch': 'Passwords do not match',
      'auth.errorRequiredFields': 'Please fill in all required fields',

      // Social: Direct Messages & Invites
      'social.dm': 'Direct Messages',
      'social.dms': 'Direct Messages',
      'social.openDm': 'Open DM',
      'social.invite': 'Invite',
      'social.inviteTitle': 'Invite to Channel or Space',
      'social.inviteSearchPlaceholder': 'Search servers, spaces, boards, channels...',
      'social.inviteSent': 'Invite sent to @{username} via DM',
      'social.inviteEmpty': 'No matching channels or spaces found',
      'social.inviteKicker': 'Invitation to Channel / Space',
      'social.joinChannel': 'Join',
      'social.goToTarget': 'Open',
      'social.mention': 'Mention',
      'social.fullProfile': 'Full Profile',
      'social.editProfile': 'Edit Profile',

      // Quick Task Creator
      'quickTask.title': 'Quick Task',
      'quickTask.create': 'Create Task',
      'quickTask.taskTitle': 'Task title',
      'quickTask.taskTitlePlaceholder': 'e.g. Configure channel permissions or fix a bug...',
      'quickTask.description': 'Description',
      'quickTask.descriptionPlaceholder': 'Add details, acceptance criteria, or references...',
      'quickTask.destination': 'Destination',
      'quickTask.server': 'Server',
      'quickTask.space': 'Space',
      'quickTask.list': 'List / Board',
      'quickTask.status': 'Status',
      'quickTask.priority': 'Priority',
      'quickTask.assignee': 'Assignee',
      'quickTask.dueDate': 'Due date',
      'quickTask.tags': 'Tags',
      'quickTask.tagsPlaceholder': 'Add a tag and press Enter...',
      'quickTask.source': 'Source',
      'quickTask.linkedKb': 'Knowledge Base doc',
      'quickTask.createdToast': 'Task created',
      'quickTask.openTask': 'Open →'
    }
  };

  // Direct phrase lookup map for dynamic Russian strings rendered inside app.js
  const PHRASE_MAP = {
    uk: {
      'Главная': 'Головна',
      'Состояние сервера': 'Стан сервера',
      'Состояние сервера и диагностика': 'Стан сервера та діагностика',
      'Карта связей': 'Карта зв’язків',
      'К доскам': 'До дощок',
      'Чат и связь': 'Чат і зв’язок',
      'База знаний': 'База знань',
      'Студия': 'Студія',
      'Пространства': 'Простори',
      'ПРОСТРАНСТВА': 'ПРОСТОРИ',
      'Замки': 'Замки',
      'Навигация': 'Навігація',
      'Доска': 'Дошка',
      'Список': 'Список',
      'Доски': 'Дошки',
      'Чат': 'Чат',
      'Граф': 'Граф',
      'Сервер': 'Сервер',
      'ИИ': 'ШІ',
      'ИИ-Агент': 'ШІ-Агент',
      'Чат команды': 'Чат команди',
      'Бэклог': 'Беклог',
      'В работе': 'У роботі',
      'На проверке (от ИИ)': 'На перевірці (від ШІ)',
      'Закрывает только разработчик': 'Закриває лише розробник',
      'Готово': 'Готово',
      'Все': 'Усі',
      'Ждут аппрув': 'Чекають апрув',
      'Поделиться и права': 'Поділитися і права',
      'Задача': 'Завдання',
      'Добавить задачу': 'Додати завдання',
      'Новая задача': 'Нове завдання',
      'Одобрить': 'Схвалити',
      'Одобрить и закрыть': 'Схвалити і закрити',
      'Доработать': 'Доопрацювати',
      'Запустить': 'Запустити',
      'Отправить': 'Надіслати',
      'Сохранить': 'Зберегти',
      'Сохранить изменения': 'Зберегти зміни',
      'Отмена': 'Скасувати',
      'Закрыть': 'Закрити',
      'Создать': 'Створити',
      'Удалить': 'Видалити',
      'Редактировать': 'Редагувати',
      'Права': 'Права',
      'Права доступа': 'Права доступу',
      'Настройки': 'Налаштування',
      'Настройка сервера': 'Налаштування сервера',
      'Журнал': 'Журнал',
      'Журнал действий': 'Журнал дій',
      'Канал': 'Канал',
      'Каналы': 'Канали',
      'Участники': 'Учасники',
      'Профиль': 'Профіль',
      'Язык и вид': 'Мова і вигляд',
      'Голос и видео': 'Голос і відео',
      'Текст и чат': 'Текст і чат',
      'Роль:': 'Роль:',
      'Симулятор роли (RBAC)': 'Симулятор ролі (RBAC)',
      'Настроить и создать роли': 'Налаштувати та створити ролі',
      'Серверы и проекты Hub Laconio': 'Сервери та проєкти Hub Laconio',
      'Диагностика': 'Діагностика',
      'Новый сервер': 'Новий сервер',
      'Владелец': 'Власник',
      'Партнёр': 'Партнер',
      'Кодер': 'Кодер',
      'Модератор': 'Модератор',
      'Дизайнер': 'Дизайнер',
      'Только просмотр': 'Лише перегляд',
      'Комментирование': 'Коментування',
      'Редактирование': 'Редагування',
      'Нет доступа': 'Немає доступу',
      'Вся карта': 'Уся карта',
      'Только связи': 'Лише зв’язки',
      'Древо путей': 'Дерево шляхів',
      'Подзадачи': 'Підзавдання',
      'Светлая': 'Світла',
      'Инспектор': 'Інспектор',
      'Войти в голос': 'Увійти в голос',
      'Отключиться': 'Відключитися',
      'Микрофон': 'Мікрофон',
      'Звук': 'Звук',
      'Экран': 'Екран',
      'ИИ-конспект': 'ШІ-конспект',
      'Личные сообщения': 'Особисті повідомлення',
      'Пригласить': 'Запросити',
      'Перейти': 'Перейти',
      'Присоединиться': 'Приєднатися',
      'Полный профиль': 'Повний профіль',
      'Редактировать профиль': 'Редагувати профіль',
      'Сменить аккаунт': 'Змінити акаунт',
      'Управление аккаунтами': 'Керування акаунтами',
      'Быстрая задача': 'Швидке завдання',
      'Создать задачу': 'Створити завдання'
    },
    en: {
      'Главная': 'Home',
      'Состояние сервера': 'Server Status',
      'Состояние сервера и диагностика': 'Server Status & Diagnostics',
      'Карта связей': 'Link Graph',
      'К доскам': 'To boards',
      'Чат и связь': 'Chat & Voice',
      'База знаний': 'Knowledge Base',
      'Студия': 'Studio',
      'Пространства': 'Spaces',
      'ПРОСТРАНСТВА': 'SPACES',
      'Замки': 'Locks',
      'Навигация': 'Navigation',
      'Доска': 'Board',
      'Список': 'List',
      'Доски': 'Boards',
      'Чат': 'Chat',
      'Граф': 'Graph',
      'Сервер': 'Server',
      'ИИ': 'AI',
      'ИИ-Агент': 'AI Agent',
      'Чат команды': 'Team Chat',
      'Бэклог': 'Backlog',
      'В работе': 'In Progress',
      'На проверке (от ИИ)': 'AI Review',
      'Закрывает только разработчик': 'Developer approval required',
      'Готово': 'Done',
      'Все': 'All',
      'Ждут аппрув': 'Awaiting approval',
      'Поделиться и права': 'Share & Permissions',
      'Задача': 'Task',
      'Добавить задачу': 'Add task',
      'Новая задача': 'New task',
      'Одобрить': 'Approve',
      'Одобрить и закрыть': 'Approve & Close',
      'Доработать': 'Rework',
      'Запустить': 'Run',
      'Отправить': 'Send',
      'Сохранить': 'Save',
      'Сохранить изменения': 'Save changes',
      'Отмена': 'Cancel',
      'Закрыть': 'Close',
      'Создать': 'Create',
      'Удалить': 'Delete',
      'Редактировать': 'Edit',
      'Права': 'Permissions',
      'Права доступа': 'Permissions',
      'Настройки': 'Settings',
      'Настройка сервера': 'Server Settings',
      'Журнал': 'Audit Log',
      'Журнал действий': 'Audit Log',
      'Канал': 'Channel',
      'Каналы': 'Channels',
      'Участники': 'Members',
      'Профиль': 'Profile',
      'Язык и вид': 'Language & View',
      'Голос и видео': 'Voice & Video',
      'Текст и чат': 'Text & Chat',
      'Роль:': 'Role:',
      'Симулятор роли (RBAC)': 'Role Simulator (RBAC)',
      'Настроить и создать роли': 'Manage & Create Roles',
      'Серверы и проекты Hub Laconio': 'Hub Laconio Servers & Projects',
      'Диагностика': 'Diagnostics',
      'Новый сервер': 'New server',
      'Владелец': 'Owner',
      'Партнёр': 'Partner',
      'Кодер': 'Developer',
      'Модератор': 'Moderator',
      'Дизайнер': 'Designer',
      'Только просмотр': 'View only',
      'Комментирование': 'Comment',
      'Редактирование': 'Edit',
      'Нет доступа': 'No access',
      'Вся карта': 'Full Graph',
      'Только связи': 'Connections Only',
      'Древо путей': 'Path Tree',
      'Подзадачи': 'Subtasks',
      'Светлая': 'Light',
      'Инспектор': 'Inspector',
      'Войти в голос': 'Join Voice',
      'Отключиться': 'Disconnect',
      'Микрофон': 'Microphone',
      'Звук': 'Audio',
      'Экран': 'Screen',
      'ИИ-конспект': 'AI Summary',
      'Личные сообщения': 'Direct Messages',
      'Пригласить': 'Invite',
      'Перейти': 'Open',
      'Присоединиться': 'Join',
      'Полный профиль': 'Full Profile',
      'Редактировать профиль': 'Edit Profile',
      'Сменить аккаунт': 'Switch Account',
      'Управление аккаунтами': 'Manage Accounts',
      'Быстрая задача': 'Quick Task',
      'Создать задачу': 'Create Task'
    }
  };

  function t(key, lang, params) {
    const resolved = resolveLanguage(lang);
    const table = DICT[resolved] || DICT.ru;
    let str = (table && Object.prototype.hasOwnProperty.call(table, key))
      ? table[key]
      : (Object.prototype.hasOwnProperty.call(DICT.ru, key) ? DICT.ru[key] : key);

    if (params && typeof params === 'object') {
      Object.keys(params).forEach(function (pk) {
        str = str.replace(new RegExp('\\{' + pk + '\\}', 'g'), String(params[pk]));
      });
    }
    return str;
  }

  function translateUiPhrase(text, lang) {
    if (text === null || text === undefined) return '';
    const raw = String(text);
    const resolved = resolveLanguage(lang);
    if (resolved === 'ru') return raw;
    const map = PHRASE_MAP[resolved];
    if (!map) return raw;
    if (Object.prototype.hasOwnProperty.call(map, raw)) return map[raw];
    const trimmed = raw.trim();
    if (Object.prototype.hasOwnProperty.call(map, trimmed)) {
      return raw.replace(trimmed, map[trimmed]);
    }
    return raw;
  }

  window.CRM_LOCALE = {
    DEFAULT_FALLBACK_TIMEZONE: DEFAULT_FALLBACK_TIMEZONE,
    DEFAULT_FONT_SIZE_PX: DEFAULT_FONT_SIZE_PX,
    DEFAULT_UI_SCALE: DEFAULT_UI_SCALE,
    SUPPORTED_LANGUAGES: SUPPORTED_LANGUAGES,
    DATE_FORMATS: DATE_FORMATS,
    DICT: DICT,
    resolveLanguage: resolveLanguage,
    getLocaleTagForLang: getLocaleTagForLang,
    normalizeTimeZoneId: normalizeTimeZoneId,
    detectSystemRegionalDefaults: detectSystemRegionalDefaults,
    getTimezoneList: getTimezoneList,
    getTimezoneInfo: getTimezoneInfo,
    formatTimeOnly: formatTimeOnly,
    formatDateOnly: formatDateOnly,
    formatDateTime: formatDateTime,
    t: t,
    translateUiPhrase: translateUiPhrase
  };
})();
