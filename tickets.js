/* ==========================================================================
   CRM Laconio — Discord Tickets & Telegram Bot Feedback Center (v0.22.0)
   Exposes: window.LaconioTickets = {
     render(container, ctx), getUnreadCount(), getSummary(), destroy(),
     exportServerSnapshot(serverId), importServerSnapshot(targetServerId, snapshot, opts),
     deleteServerData(serverId), getServerStats(serverId)
   }
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'laconio_tickets_v1';

  const DEFAULT_SERVERS = [
    { id: 'srv-laconio-rpg', name: 'Laconio Paxmain', shortName: 'Laconio Paxmain', color: 'var(--cu-purple, #5f55ee)' },
    { id: 'srv-laconio-anarchy', name: 'Laconio Anarchy PvP', shortName: 'Laconio Anarchy PvP', color: '#ef4444' },
    { id: 'srv-laconio-creative', name: 'Laconio Mini-Games', shortName: 'Laconio Mini-Games', color: '#10b981' }
  ];

  const DEFAULT_STAFF = [
    { id: 'u-alexey', name: 'Алексей Волков', initials: 'АВ', avatarColor: '#f59e0b', title: 'Основатель' },
    { id: 'u-dmitry', name: 'Дмитрий Соколов', initials: 'ДС', avatarColor: '#a855f7', title: 'Куратор экономики' },
    { id: 'u-ivan', name: 'Иван Морозов', initials: 'ИМ', avatarColor: '#38bdf8', title: 'Ведущий разработчик' },
    { id: 'u-sergey', name: 'Сергей Крылов', initials: 'СК', avatarColor: '#0ea5e9', title: 'Разработчик механик' },
    { id: 'u-alina', name: 'Алина Белова', initials: 'АБ', avatarColor: '#ec4899', title: 'Левел-дизайнер' },
    { id: 'u-maksim', name: 'Максим Громов', initials: 'МГ', avatarColor: '#10b981', title: 'Старший модератор' },
    { id: 'u-elena', name: 'Елена Тихонова', initials: 'ЕТ', avatarColor: '#14b8a6', title: 'Модератор тикетов' }
  ];

  const STATUS_META = {
    open: { id: 'open', label: 'Открыт', filterLabel: 'Открытые' },
    in_progress: { id: 'in_progress', label: 'В работе', filterLabel: 'В работе' },
    waiting: { id: 'waiting', label: 'Ожидает', filterLabel: 'Ожидают' },
    closed: { id: 'closed', label: 'Закрыт', filterLabel: 'Закрытые' }
  };

  const PRIORITY_META = {
    low: { id: 'low', label: 'Низкий' },
    medium: { id: 'medium', label: 'Средний' },
    high: { id: 'high', label: 'Высокий' },
    urgent: { id: 'urgent', label: 'Срочный' }
  };

  const CATEGORIES = [
    'Донат и оплата',
    'Техподдержка',
    'Жалоба',
    'Баг-репорт',
    'Обратная связь'
  ];

  const QUICK_TEMPLATES = [
    {
      id: 'tpl-welcome',
      name: 'Приветствие и принятие',
      text: 'Привет, {player}! Взял твоё обращение {ticketId} в работу. Сейчас проверю информацию по серверу {server} и вернусь с ответом в ближайшее время.'
    },
    {
      id: 'tpl-payment',
      name: 'Проверка оплаты / Laconio+',
      text: 'Привет, {player}! Чтобы мы быстрее проверили активацию доната на {server}, пришли, пожалуйста, номер заказа, дату/время платежа и скриншот чека (если ещё не прикреплял).'
    },
    {
      id: 'tpl-logs',
      name: 'Запрос логов и скриншотов',
      text: 'Спасибо за репорт, {player}! Для воспроизведения проблемы на {server} прикрепи, пожалуйста, скриншот с открытым F3 и файл latest.log из папки .minecraft/logs.'
    },
    {
      id: 'tpl-escalate',
      name: 'Передача разработчикам',
      text: 'Подтвердили воспроизведение бага по тикету {ticketId}. Передал задачу технической команде {server}, ориентировочный фикс — в ближайшем патче. Сообщу сюда сразу после обновления.'
    },
    {
      id: 'tpl-resolve',
      name: 'Решение вопроса и закрытие',
      text: 'Готово, {player}! Вопрос по обращению {ticketId} решён — проверь, пожалуйста, в игре. Если больше ничего не потребуется, закрою тикет. Приятной игры на Laconio!'
    }
  ];

  const SIM_DISCORD_TEMPLATES = [
    {
      subject: 'Не выдались ключи от легендарного кейса после рестарта',
      category: 'Донат и оплата',
      priority: 'urgent',
      serverId: 'srv-laconio-rpg',
      tags: ['донат', 'кейсы', 'чек'],
      requester: {
        playerNick: 'ValkyrieMC',
        discordTag: 'valkyrie_mc',
        telegramHandle: '',
        chatId: '',
        avatarColor: '#8b5cf6',
        baseTicketCount: 2
      },
      message: 'Купил 5 ключей от Легендарного кейса прямо перед плановым рестартом Paxmain. Деньги списались (заказ #ORD-89104), но в /cart пусто. Можете проверить?',
      attachments: [
        { name: 'order_89104_receipt.png', type: 'image', size: '184 KB', preview: 'Чек оплаты #ORD-89104 · 5× Ключ Легендарного кейса · 690 ₽ · Статус: Оплачено (СБП)' }
      ]
    },
    {
      subject: 'Пропал сундук с ресурсами после отката чанка на базе',
      category: 'Баг-репорт',
      priority: 'high',
      serverId: 'srv-laconio-anarchy',
      tags: ['баг', 'чанк', 'рейд'],
      requester: {
        playerNick: 'GrimReaper77',
        discordTag: 'grimreaper77',
        telegramHandle: '',
        chatId: '',
        avatarColor: '#ef4444',
        baseTicketCount: 1
      },
      message: 'Около 15 минут назад был лаг на Anarchy PvP в координатах X: -1420, Z: 890. После перезахода исчез двойной сундук с незеритовой бронёй, хотя приват цел.',
      attachments: [
        { name: 'f3_chunk_coords.png', type: 'image', size: '412 KB', preview: 'Скриншот F3 · Координаты -1420 / 64 / 890 · Чанк [-89, 55] · Laconio Anarchy PvP' }
      ]
    },
    {
      subject: 'Жалоба на оскорбления и спам в глобальном чате',
      category: 'Жалоба',
      priority: 'medium',
      serverId: 'srv-laconio-creative',
      tags: ['чат', 'жалоба', 'модерация'],
      requester: {
        playerNick: 'SovaBuild',
        discordTag: 'sova_build',
        telegramHandle: '',
        chatId: '',
        avatarColor: '#10b981',
        baseTicketCount: 3
      },
      message: 'Игрок ToxicMiner99 уже 10 минут флудит рекламой стороннего сервера в лобби Mini-Games и обходит антиспам символами. Прикладываю лог чата.',
      attachments: [
        { name: 'chat_spam_log.txt', type: 'log', size: '6.2 KB', preview: '[18:41:12] [G] ToxicMiner99: Заходите на ...\n[18:41:15] [G] ToxicMiner99: Бесплатный донат всем...\n[18:41:19] [AntiSpam] Warn issued to ToxicMiner99' }
      ]
    }
  ];

  const SIM_TELEGRAM_TEMPLATES = [
    {
      subject: 'Предложение добавить сезонный пропуск на Mini-Games',
      category: 'Обратная связь',
      priority: 'medium',
      serverId: 'srv-laconio-creative',
      tags: ['telegram', 'идея', 'пропуск'],
      requester: {
        playerNick: 'TimoPlay',
        discordTag: '',
        telegramHandle: '@timo_play',
        chatId: '812490315',
        avatarColor: '#0ea5e9',
        baseTicketCount: 1
      },
      message: 'Здравствуйте! Пишу через бота Laconio. Очень понравился новый режим SkyWars — планируете ли добавить сезонный боевой пропуск с косметикой за победы?',
      attachments: []
    },
    {
      subject: 'Не приходит код подтверждения привязки аккаунта в Telegram',
      category: 'Техподдержка',
      priority: 'high',
      serverId: 'srv-laconio-rpg',
      tags: ['2fa', 'бот', 'привязка'],
      requester: {
        playerNick: 'AnyaStar',
        discordTag: 'anyastar',
        telegramHandle: '@anya_star_mc',
        chatId: '630118942',
        avatarColor: '#ec4899',
        baseTicketCount: 1
      },
      message: 'Ввела в игре /link tg на Paxmain, бот выдал кнопку подтверждения, но после нажатия в чате сервера статус не обновился. Подскажите, как перепривязать?',
      attachments: []
    },
    {
      subject: 'Вопрос по переносу клана перед новым сезоном Anarchy',
      category: 'Обратная связь',
      priority: 'low',
      serverId: 'srv-laconio-anarchy',
      tags: ['кланы', 'вайп', 'вопрос'],
      requester: {
        playerNick: 'NordKing',
        discordTag: '',
        telegramHandle: '@nord_king',
        chatId: '495772108',
        avatarColor: '#f59e0b',
        baseTicketCount: 4
      },
      message: 'Привет команде! Сохранится ли тег клана и уровень престижа после запланированного вайпа на Anarchy PvP? Хотим заранее собрать состав из 12 человек.',
      attachments: []
    }
  ];

  const FOLLOWUP_REPLIES = {
    'Донат и оплата': [
      'Отправил чек и скрин из личного кабинета банка! Оплата прошла ровно в 14:22 по МСК, ник вводил точно без опечаток.',
      'Проверил /cart ещё раз после перезахода — пока не появилось. Подожду вашего ответа, спасибо!'
    ],
    'Баг-репорт': [
      'Да, воспроизводится стабильно каждый раз после телепорта через /hub. Приложил бы ещё видео, если нужно!',
      'Заметил, что на версии 1.20.4 без Optifine баг тоже повторяется. Надеюсь, это поможет разработчикам.'
    ],
    'Жалоба': [
      'Он сейчас снова зашёл на сервер и продолжает нарушать в том же регионе. Можете глянуть по логам?',
      'Спасибо за быструю реакцию! Если потребуются дополнительные таймкоды из реплея — сразу скину.'
    ],
    'Техподдержка': [
      'Попробовал перезапустить лаунчер и очистить кэш — стало чуть лучше, но уведомление всё равно не приходит.',
      'Понял, спасибо! А можно уточнить, нужно ли при этом выходить с сервера во время сброса?'
    ],
    'Обратная связь': [
      'Ещё ребята из нашего клана поддержали идею — готовы поучаствовать в открытом бета-тесте, если будет набор!',
      'Супер, спасибо за подробный ответ! Будем следить за анонсами в Telegram-канале Laconio.'
    ]
  };

  // =========================================================================
  // Module State
  // =========================================================================

  let store = null;
  let lastSavedStoreJson = null;
  let storeStorageDirty = false;
  let activeContainer = null;
  let activeCtx = {};
  let simCursorDiscord = 0;
  let simCursorTelegram = 0;
  let simCursorFollowup = 0;
  let globalListenersBound = false;

  const ui = {
    sourceFilter: 'all', // all | discord | telegram
    statusFilter: 'all', // all | open | in_progress | waiting | closed
    serverFilter: 'all',
    search: '',
    selectedId: null,
    composerMode: 'reply', // reply | note
    draftText: '',
    inspectorOpen: true,
    mobileThreadView: false,
    simMenuOpen: false,
    templatesOpen: false,
    settingsOpen: false,
    tgTokenVisible: false,
    tgPolling: false,
    previewAttachment: null
  };

  // =========================================================================
  // Utilities
  // =========================================================================

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function minsAgo(mins) {
    return new Date(Date.now() - mins * 60000).toISOString();
  }

  function getInitials(name) {
    const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function formatRelTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    const diffMs = Date.now() - d.getTime();
    if (isNaN(diffMs)) return '';
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'только что';
    if (diffMin < 60) return `${diffMin} мин`;
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return `${diffH} ч`;
    const diffD = Math.floor(diffH / 24);
    if (diffD === 1) return 'вчера';
    if (diffD < 7) return `${diffD} дн`;
    return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
  }

  function formatClock(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  }

  function formatFullDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function readAppContext(explicitCtx) {
    if (explicitCtx && typeof explicitCtx === 'object') return explicitCtx;
    if (window.LaconioApp && typeof window.LaconioApp.getContext === 'function') {
      try {
        return window.LaconioApp.getContext() || {};
      } catch (_) {
        return {};
      }
    }
    return {};
  }

  function deepClone(val) {
    return val === undefined ? undefined : JSON.parse(JSON.stringify(val));
  }

  function getServers() {
    const liveCtx = (window.LaconioApp && typeof window.LaconioApp.getContext === 'function')
      ? (() => { try { return window.LaconioApp.getContext() || {}; } catch (_) { return {}; } })()
      : {};
    const raw =
      (Array.isArray(liveCtx.servers) && liveCtx.servers.length ? liveCtx.servers : null) ||
      (liveCtx.state && Array.isArray(liveCtx.state.servers) && liveCtx.state.servers.length ? liveCtx.state.servers : null) ||
      (Array.isArray(activeCtx.servers) && activeCtx.servers.length ? activeCtx.servers : null) ||
      (activeCtx.state && Array.isArray(activeCtx.state.servers) && activeCtx.state.servers.length ? activeCtx.state.servers : null) ||
      DEFAULT_SERVERS;
    return raw.map((s) => ({
      id: s.id,
      name: s.shortName || s.name || s.id,
      fullName: s.name || s.shortName || s.id,
      color: s.color || 'var(--cu-purple, #5f55ee)'
    }));
  }

  function findServer(serverId, fallbackName) {
    const list = getServers();
    const hit = list.find((s) => s.id === serverId) || DEFAULT_SERVERS.find((s) => s.id === serverId);
    if (hit) return hit;
    if (fallbackName) {
      return {
        id: serverId || '',
        name: String(fallbackName),
        fullName: String(fallbackName),
        color: 'var(--cu-purple, #5f55ee)'
      };
    }
    return list[0] || DEFAULT_SERVERS[0];
  }

  function getStaffMembers() {
    const candidates =
      (Array.isArray(activeCtx.members) && activeCtx.members.length ? activeCtx.members : null) ||
      (Array.isArray(activeCtx.users) && activeCtx.users.length ? activeCtx.users : null) ||
      (activeCtx.state && Array.isArray(activeCtx.state.members) && activeCtx.state.members.length ? activeCtx.state.members : null) ||
      (activeCtx.state && Array.isArray(activeCtx.state.users) && activeCtx.state.users.length ? activeCtx.state.users : null) ||
      DEFAULT_STAFF;

    const humans = candidates.filter((u) => u && !u.isAI);
    return (humans.length ? humans : DEFAULT_STAFF).map((u) => ({
      id: u.id || u.username || u.name,
      name: u.name || u.username || 'Сотрудник',
      initials: u.initials || getInitials(u.name || u.username),
      avatarColor: u.avatarColor || u.color || 'var(--cu-purple, #5f55ee)',
      title: u.title || ''
    }));
  }

  function getCurrentStaff() {
    const cu = activeCtx.currentUser || (activeCtx.state && activeCtx.state.currentUser) || activeCtx.userProfile || null;
    if (cu && (cu.name || cu.username)) {
      return {
        id: cu.id || 'u-alexey',
        name: cu.name || cu.username,
        initials: cu.initials || getInitials(cu.name || cu.username),
        avatarColor: cu.avatarColor || cu.color || 'var(--cu-purple, #5f55ee)'
      };
    }
    const staff = getStaffMembers();
    return staff[0] || DEFAULT_STAFF[0];
  }

  function showToast(message, type) {
    if (window.LaconioApp && typeof window.LaconioApp.showToast === 'function') {
      try {
        window.LaconioApp.showToast(message, type || 'info');
        return;
      } catch (_) {}
    }
    // Graceful lightweight fallback if run outside host shell
    if (!activeContainer) return;
    const old = activeContainer.querySelector('.lt-fallback-toast');
    if (old) old.remove();
    const el = document.createElement('div');
    el.className = 'lt-fallback-toast';
    el.style.cssText = 'position:absolute;bottom:16px;right:16px;z-index:90;padding:8px 13px;border-radius:var(--r-sm,8px);background:var(--bg-popover);border:1px solid var(--border-card);box-shadow:var(--shadow-pop);color:var(--text-primary);font-family:var(--font-sans,Inter,sans-serif);font-size:12px;font-weight:500;';
    el.textContent = message;
    const appEl = activeContainer.querySelector('.lt-app') || activeContainer;
    appEl.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function notifyBadges() {
    if (window.LaconioApp && typeof window.LaconioApp.refreshBadges === 'function') {
      try {
        window.LaconioApp.refreshBadges();
      } catch (_) {}
    }
  }

  // =========================================================================
  // Seed Data & Persistence
  // =========================================================================

  function createDefaultBotConfig() {
    return {
      discord: {
        bridgeUrl: '',
        guildId: '118492038471928374',
        categoryId: '118492038471928500',
        webhookUrl: '',
        autoSync: true
      },
      telegram: {
        token: '',
        relayUrl: '',
        welcomeText: 'Привет! Это бот поддержки Laconio. Опишите ваш вопрос, укажите игровой ник и сервер — оператор ответит в этом чате.',
        lastUpdateId: 0
      }
    };
  }

  function createSeedTickets() {
    return [
      {
        id: 'TK-1048',
        source: 'discord',
        channelLabel: '#ticket-1048',
        serverId: 'srv-laconio-rpg',
        subject: 'Не пришла подписка Laconio+ после оплаты',
        status: 'open',
        priority: 'urgent',
        category: 'Донат и оплата',
        assigneeId: 'u-dmitry',
        tags: ['донат', 'laconio+', 'оплата'],
        unread: true,
        createdAt: minsAgo(14),
        updatedAt: minsAgo(6),
        requester: {
          playerNick: 'KiraBlade',
          discordTag: 'kirablade',
          telegramHandle: '@kira_blade',
          chatId: '',
          avatarColor: '#7b68ee',
          baseTicketCount: 2
        },
        messages: [
          {
            id: 'm-1048-1',
            kind: 'incoming',
            author: 'KiraBlade',
            authorColor: '#7b68ee',
            source: 'discord',
            text: 'Добрый день! Оплатил подписку Laconio+ на 30 дней через СБП (заказ #ORD-88412), деньги списались 10 минут назад, но на Laconio Paxmain привилегия так и не активировалась. Пробовал перезаходить на сервер.',
            createdAt: minsAgo(14),
            attachments: [
              {
                name: 'receipt_laconio_plus.png',
                type: 'image',
                size: '218 KB',
                preview: 'Чек оплаты #ORD-88412 · Подписка Laconio+ (30 дн.) · 499 ₽ · Ник: KiraBlade · Сервер: Laconio Paxmain'
              }
            ]
          },
          {
            id: 'm-1048-2',
            kind: 'incoming',
            author: 'KiraBlade',
            authorColor: '#7b68ee',
            source: 'discord',
            text: 'Если нужно, могу ещё скинуть ID транзакции из приложения банка.',
            createdAt: minsAgo(6),
            attachments: []
          }
        ]
      },
      {
        id: 'TK-1047',
        source: 'telegram',
        channelLabel: '@vortex_pvp',
        serverId: 'srv-laconio-anarchy',
        subject: 'Вопрос по дате вайпа Anarchy PvP и сохранению китов',
        status: 'open',
        priority: 'high',
        category: 'Обратная связь',
        assigneeId: 'u-maksim',
        tags: ['вайп', 'anarchy', 'киты'],
        unread: true,
        createdAt: minsAgo(32),
        updatedAt: minsAgo(24),
        requester: {
          playerNick: 'ShadowVortex',
          discordTag: 'vortex_pvp',
          telegramHandle: '@vortex_pvp',
          chatId: '519204811',
          avatarColor: '#ef4444',
          baseTicketCount: 3
        },
        messages: [
          {
            id: 'm-1047-1',
            kind: 'incoming',
            author: 'ShadowVortex',
            authorColor: '#ef4444',
            source: 'telegram',
            text: 'Привет! В клане ходят слухи, что на следующей неделе вайп на Anarchy PvP. Подскажите точную дату, и перенесутся ли купленные вечные киты и титул?',
            createdAt: minsAgo(32),
            attachments: []
          },
          {
            id: 'm-1047-2',
            kind: 'note',
            author: 'Максим Громов',
            authorColor: '#10b981',
            text: 'Уточнил у Алексея: дата вайпа фиксируется на пятницу 20:00 МСК, все вечные привилегии и киты сохраняются автоматически. Можно отвечать игроку.',
            createdAt: minsAgo(24),
            attachments: []
          }
        ]
      },
      {
        id: 'TK-1046',
        source: 'discord',
        channelLabel: '#ticket-1046',
        serverId: 'srv-laconio-rpg',
        subject: 'Баг со скином и 3D-шляпой после телепорта в хаб',
        status: 'in_progress',
        priority: 'high',
        category: 'Баг-репорт',
        assigneeId: 'u-ivan',
        tags: ['скин', 'ресурспак', 'хаб'],
        unread: true,
        createdAt: minsAgo(95),
        updatedAt: minsAgo(41),
        requester: {
          playerNick: 'MishaCraft',
          discordTag: 'mishacraft',
          telegramHandle: '@misha_craft',
          chatId: '502841920',
          avatarColor: '#3b82f6',
          baseTicketCount: 4
        },
        messages: [
          {
            id: 'm-1046-1',
            kind: 'incoming',
            author: 'MishaCraft',
            authorColor: '#3b82f6',
            source: 'discord',
            text: 'После возвращения из подземелья в хаб через /spawn слетает кастомный скин (становится Стив), а 3D-шляпа из сезонного набора съезжает вбок.',
            createdAt: minsAgo(95),
            attachments: [
              {
                name: 'skin_glitch_hub.png',
                type: 'image',
                size: '346 KB',
                preview: 'Скриншот клиента 1.20.4 · Хаб Paxmain · Модель шляпы смещена на +0.4 по оси Y'
              },
              {
                name: 'latest_client.log',
                type: 'log',
                size: '14.8 KB',
                preview: '[17:12:04] [Render thread/WARN]: Failed to bind custom armor model laconio:hat_alchemist\n[17:12:04] [Netty Client IO/INFO]: SkinRestorer packet delayed (timeout 3000ms)'
              }
            ]
          },
          {
            id: 'm-1046-2',
            kind: 'staff',
            author: 'Елена Тихонова',
            authorColor: '#14b8a6',
            source: 'discord',
            text: 'Привет, MishaCraft! Спасибо за логи — видим задержку пакета SkinRestorer при смене мира. Передала разработчикам, проверяем прямо сейчас.',
            deliveryStatus: 'delivered',
            deliveryLabel: 'Отправлено в Discord',
            createdAt: minsAgo(68),
            attachments: []
          },
          {
            id: 'm-1046-3',
            kind: 'note',
            author: 'Иван Морозов',
            authorColor: '#38bdf8',
            text: 'Воспроизвёл локально: конфликт между CosmeticCore и WorldSwitchHook. Готовлю хотфикс в ветке fix/skin-sync, залью на тестовый через 30 минут.',
            createdAt: minsAgo(52),
            attachments: []
          },
          {
            id: 'm-1046-4',
            kind: 'incoming',
            author: 'MishaCraft',
            authorColor: '#3b82f6',
            source: 'discord',
            text: 'Кстати, если снять шляпу в меню /cosmetics и надеть обратно — скин возвращается, но до следующего телепорта.',
            createdAt: minsAgo(41),
            attachments: []
          }
        ]
      },
      {
        id: 'TK-1045',
        source: 'discord',
        channelLabel: '#ticket-1045',
        serverId: 'srv-laconio-anarchy',
        subject: 'Жалоба на игрока xX_DarkRaid_Xx (KillAura у спавна)',
        status: 'open',
        priority: 'high',
        category: 'Жалоба',
        assigneeId: 'u-maksim',
        tags: ['читы', 'pvp', 'проверка'],
        unread: false,
        createdAt: minsAgo(150),
        updatedAt: minsAgo(130),
        requester: {
          playerNick: 'NekoSniper',
          discordTag: 'nekosniper',
          telegramHandle: '',
          chatId: '',
          avatarColor: '#f97316',
          baseTicketCount: 1
        },
        messages: [
          {
            id: 'm-1045-1',
            kind: 'incoming',
            author: 'NekoSniper',
            authorColor: '#f97316',
            source: 'discord',
            text: 'Игрок xX_DarkRaid_Xx бьёт спиной за 5 блоков на PvP-арене у выхода со спавна (Anarchy PvP). Есть запись момента и таймкод 00:18.',
            createdAt: minsAgo(150),
            attachments: [
              {
                name: 'pvp_evidence_clip.mp4',
                type: 'log',
                size: '8.4 MB',
                preview: 'Видеоклип 00:34 · Anarchy PvP · Подозреваемый: xX_DarkRaid_Xx · Срабатывание GrimAC Reach/Aim (VL 14)'
              }
            ]
          },
          {
            id: 'm-1045-2',
            kind: 'note',
            author: 'Максим Громов',
            authorColor: '#10b981',
            text: 'Проверил логи GrimAC: 6 флагов за последний час. Вызываю подозреваемого на проверку в Discord.',
            createdAt: minsAgo(130),
            attachments: []
          }
        ]
      },
      {
        id: 'TK-1044',
        source: 'telegram',
        channelLabel: '@lina_pixel',
        serverId: 'srv-laconio-creative',
        subject: 'Фидбек по кастомизации профилей и градиентам в лобби',
        status: 'waiting',
        priority: 'medium',
        category: 'Обратная связь',
        assigneeId: 'u-alina',
        tags: ['кастомизация', 'лобби', 'ux'],
        unread: false,
        createdAt: minsAgo(260),
        updatedAt: minsAgo(210),
        requester: {
          playerNick: 'LinaPixel',
          discordTag: 'linapixel',
          telegramHandle: '@lina_pixel',
          chatId: '682910443',
          avatarColor: '#ec4899',
          baseTicketCount: 2
        },
        messages: [
          {
            id: 'm-1044-1',
            kind: 'incoming',
            author: 'LinaPixel',
            authorColor: '#ec4899',
            source: 'telegram',
            text: 'Обновление меню кастомизации в лобби Mini-Games выглядит потрясающе! Было бы круто добавить предпросмотр градиента ника прямо в чате до покупки.',
            createdAt: minsAgo(260),
            attachments: []
          },
          {
            id: 'm-1044-2',
            kind: 'staff',
            author: 'Алина Белова',
            authorColor: '#ec4899',
            source: 'telegram',
            text: 'Спасибо за тёплый отзыв, LinaPixel! Идея с предпросмотром в чате отличная — записали в бэклог дизайна. Подскажи, какие ещё палитры градиентов хотелось бы видеть?',
            deliveryStatus: 'delivered',
            deliveryLabel: 'Доставлено в Telegram',
            createdAt: minsAgo(210),
            attachments: []
          }
        ]
      },
      {
        id: 'TK-1043',
        source: 'discord',
        channelLabel: '#ticket-1043',
        serverId: 'srv-laconio-rpg',
        subject: 'Заявка на роль младшего модератора (Paxmain)',
        status: 'in_progress',
        priority: 'medium',
        category: 'Техподдержка',
        assigneeId: 'u-maksim',
        tags: ['набор', 'модератор', 'анкета'],
        unread: false,
        createdAt: minsAgo(420),
        updatedAt: minsAgo(310),
        requester: {
          playerNick: 'ArtyomGG',
          discordTag: 'artyom_gg',
          telegramHandle: '@artyom_gg',
          chatId: '391820411',
          avatarColor: '#10b981',
          baseTicketCount: 1
        },
        messages: [
          {
            id: 'm-1043-1',
            kind: 'incoming',
            author: 'ArtyomGG',
            authorColor: '#10b981',
            source: 'discord',
            text: 'Здравствуйте! Подаю заявку на младшего модератора Laconio Paxmain. Возраст 19 лет, играю на сервере 7 месяцев (онлайн ~4 часа в день), ранее модерировал SMP-проект на 200 онлайна.',
            createdAt: minsAgo(420),
            attachments: []
          },
          {
            id: 'm-1043-2',
            kind: 'note',
            author: 'Максим Громов',
            authorColor: '#10b981',
            text: 'Нарушений по истории аккаунта нет, активный и адекватный игрок в чате. Назначу короткий созвон на завтра 19:00.',
            createdAt: minsAgo(360),
            attachments: []
          },
          {
            id: 'm-1043-3',
            kind: 'staff',
            author: 'Максим Громов',
            authorColor: '#10b981',
            source: 'discord',
            text: 'Привет, ArtyomGG! Анкета понравилась, нарушений нет. Удобно ли тебе завтра в 19:00 МСК зайти в голосовой на 15-минутное знакомство?',
            deliveryStatus: 'delivered',
            deliveryLabel: 'Отправлено в Discord',
            createdAt: minsAgo(310),
            attachments: []
          }
        ]
      },
      {
        id: 'TK-1042',
        source: 'telegram',
        channelLabel: '@danya_mc',
        serverId: 'srv-laconio-creative',
        subject: 'Не засчитывается победа в BedWars при выходе последней команды',
        status: 'open',
        priority: 'medium',
        category: 'Баг-репорт',
        assigneeId: '',
        tags: ['bedwars', 'статистика', 'баг'],
        unread: true,
        createdAt: minsAgo(510),
        updatedAt: minsAgo(510),
        requester: {
          playerNick: 'DanyaSpeed',
          discordTag: '',
          telegramHandle: '@danya_mc',
          chatId: '744102938',
          avatarColor: '#06b6d4',
          baseTicketCount: 2
        },
        messages: [
          {
            id: 'm-1042-1',
            kind: 'incoming',
            author: 'DanyaSpeed',
            authorColor: '#06b6d4',
            source: 'telegram',
            text: 'На арене BedWars #04 если последний соперник выходит через /hub до слома кровати, матч заканчивается, но победа не идёт в /stats и не начисляются монеты.',
            createdAt: minsAgo(510),
            attachments: [
              {
                name: 'bw_arena_04.log',
                type: 'log',
                size: '4.1 KB',
                preview: '[12:08:41] Arena BW-04 ended: reason=OPPONENT_QUIT\n[12:08:41] RewardService: skipped payout (winnerSet empty)'
              }
            ]
          }
        ]
      },
      {
        id: 'TK-1041',
        source: 'discord',
        channelLabel: '#ticket-1041',
        serverId: 'srv-laconio-rpg',
        subject: 'Как привязать двухфакторную защиту через Telegram-бота?',
        status: 'waiting',
        priority: 'low',
        category: 'Техподдержка',
        assigneeId: 'u-elena',
        tags: ['2fa', 'безопасность', 'инструкция'],
        unread: false,
        createdAt: minsAgo(920),
        updatedAt: minsAgo(840),
        requester: {
          playerNick: 'FrostyFox',
          discordTag: 'frostyfox',
          telegramHandle: '@frosty_fox',
          chatId: '619044210',
          avatarColor: '#6366f1',
          baseTicketCount: 1
        },
        messages: [
          {
            id: 'm-1041-1',
            kind: 'incoming',
            author: 'FrostyFox',
            authorColor: '#6366f1',
            source: 'discord',
            text: 'Подскажите команду, чтобы включить подтверждение входа через Telegram на Paxmain, а то в /help не нашёл.',
            createdAt: minsAgo(920),
            attachments: []
          },
          {
            id: 'm-1041-2',
            kind: 'staff',
            author: 'Елена Тихонова',
            authorColor: '#14b8a6',
            source: 'discord',
            text: 'Привет! Введи в лобби команду `/2fa telegram`, затем открой ссылку на нашего бота @LaconioSupportBot и нажми «Подтвердить вход». Напиши, если всё получилось!',
            deliveryStatus: 'delivered',
            deliveryLabel: 'Отправлено в Discord',
            createdAt: minsAgo(840),
            attachments: []
          }
        ]
      },
      {
        id: 'TK-1040',
        source: 'telegram',
        channelLabel: '@maxraid_gg',
        serverId: 'srv-laconio-anarchy',
        subject: 'Уточнение по комиссии при пополнении баланса кейсов',
        status: 'closed',
        priority: 'low',
        category: 'Донат и оплата',
        assigneeId: 'u-dmitry',
        tags: ['оплата', 'решено'],
        unread: false,
        createdAt: minsAgo(1680),
        updatedAt: minsAgo(1520),
        requester: {
          playerNick: 'MaxRaid',
          discordTag: 'maxraid',
          telegramHandle: '@maxraid_gg',
          chatId: '410829551',
          avatarColor: '#64748b',
          baseTicketCount: 3
        },
        messages: [
          {
            id: 'm-1040-1',
            kind: 'incoming',
            author: 'MaxRaid',
            authorColor: '#64748b',
            source: 'telegram',
            text: 'Есть ли комиссия при оплате через СБП на сайте магазина Laconio?',
            createdAt: minsAgo(1680),
            attachments: []
          },
          {
            id: 'm-1040-2',
            kind: 'staff',
            author: 'Дмитрий Соколов',
            authorColor: '#a855f7',
            source: 'telegram',
            text: 'Привет, MaxRaid! При оплате через СБП комиссия 0% — вся сумма зачисляется на баланс без доплат.',
            deliveryStatus: 'delivered',
            deliveryLabel: 'Доставлено в Telegram',
            createdAt: minsAgo(1590),
            attachments: []
          },
          {
            id: 'm-1040-3',
            kind: 'incoming',
            author: 'MaxRaid',
            authorColor: '#64748b',
            source: 'telegram',
            text: 'Понял, спасибо за быстрый ответ! Можно закрывать.',
            createdAt: minsAgo(1525),
            attachments: []
          },
          {
            id: 'm-1040-4',
            kind: 'system',
            text: 'Тикет закрыт · Дмитрий Соколов',
            createdAt: minsAgo(1520)
          }
        ]
      }
    ];
  }

  function loadStore() {
    if (store) return store;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.tickets)) {
          const defCfg = createDefaultBotConfig();
          store = {
            version: 1,
            nextSeq: Number(parsed.nextSeq) || 1049,
            tickets: parsed.tickets,
            botConfig: {
              discord: Object.assign({}, defCfg.discord, (parsed.botConfig && parsed.botConfig.discord) || {}),
              telegram: Object.assign({}, defCfg.telegram, (parsed.botConfig && parsed.botConfig.telegram) || {})
            }
          };
          lastSavedStoreJson = raw;
          storeStorageDirty = false;
          return store;
        }
      }
    } catch (_) {}

    store = {
      version: 1,
      nextSeq: 1049,
      tickets: createSeedTickets(),
      botConfig: createDefaultBotConfig()
    };
    saveStore();
    return store;
  }

  function saveStore() {
    if (!store) return;
    try {
      const json = JSON.stringify(store);
      localStorage.setItem(STORAGE_KEY, json);
      lastSavedStoreJson = json;
      storeStorageDirty = false;
    } catch (_) {
      storeStorageDirty = true;
    }
  }

  function resetDemoData() {
    const existingCfg = store ? store.botConfig : createDefaultBotConfig();
    store = {
      version: 1,
      nextSeq: 1049,
      tickets: createSeedTickets(),
      botConfig: existingCfg
    };
    ui.selectedId = store.tickets[0] ? store.tickets[0].id : null;
    ui.sourceFilter = 'all';
    ui.statusFilter = 'all';
    ui.serverFilter = 'all';
    ui.search = '';
    ui.settingsOpen = false;
    saveStore();
    notifyBadges();
    renderAll();
    showToast('Демо-данные тикетов восстановлены', 'success');
  }

  // =========================================================================
  // SVG Icons (inline minimal)
  // =========================================================================

  function icon(name, size) {
    const s = size || 14;
    const stroke = `width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
    switch (name) {
      case 'discord':
        return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.27 5.33A18.1 18.1 0 0 0 14.8 3.9a12.3 12.3 0 0 0-.56 1.15 16.7 16.7 0 0 0-4.48 0A12.3 12.3 0 0 0 9.2 3.9a18.1 18.1 0 0 0-4.47 1.43C1.9 9.57 1.13 13.7 1.51 17.77a18.3 18.3 0 0 0 5.49 2.78c.44-.61.84-1.26 1.18-1.94-.65-.24-1.27-.55-1.85-.9.15-.11.3-.23.45-.35 3.57 1.66 7.45 1.66 10.98 0 .15.12.3.24.45.35-.58.35-1.2.66-1.86.9.34.68.74 1.33 1.18 1.94a18.2 18.2 0 0 0 5.5-2.78c.45-4.72-.76-8.81-3.78-12.44ZM8.68 15.27c-1.08 0-1.96-1-1.96-2.22s.86-2.22 1.96-2.22c1.1 0 1.98 1 1.96 2.22 0 1.22-.86 2.22-1.96 2.22Zm6.64 0c-1.08 0-1.96-1-1.96-2.22s.86-2.22 1.96-2.22c1.1 0 1.98 1 1.96 2.22 0 1.22-.86 2.22-1.96 2.22Z"/></svg>`;
      case 'telegram':
        return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.43 4.18a1.2 1.2 0 0 0-1.26-.16L2.78 11.1a1.15 1.15 0 0 0 .08 2.15l4.38 1.43 1.68 5.26a1 1 0 0 0 1.66.4l2.44-2.36 4.44 3.26a1.25 1.25 0 0 0 1.97-.76l2.63-15.08a1.2 1.2 0 0 0-.63-1.22ZM9.45 14.32l8.53-6.67-6.64 7.72-.32 2.86-1.57-3.91Z"/></svg>`;
      case 'inbox':
        return `<svg ${stroke}><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>`;
      case 'search':
        return `<svg ${stroke}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
      case 'close':
        return `<svg ${stroke}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
      case 'plus':
        return `<svg ${stroke}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;
      case 'settings':
        return `<svg ${stroke}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
      case 'panel-right':
        return `<svg ${stroke}><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="15" y1="3" x2="15" y2="21"/></svg>`;
      case 'chevron-down':
        return `<svg ${stroke}><polyline points="6 9 12 15 18 9"/></svg>`;
      case 'arrow-left':
        return `<svg ${stroke}><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`;
      case 'send':
        return `<svg ${stroke}><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`;
      case 'lock':
        return `<svg ${stroke}><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;
      case 'message':
        return `<svg ${stroke}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`;
      case 'sparkles':
        return `<svg ${stroke}><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>`;
      case 'paperclip':
        return `<svg ${stroke}><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`;
      case 'image':
        return `<svg ${stroke}><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`;
      case 'file-text':
        return `<svg ${stroke}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`;
      case 'check':
        return `<svg ${stroke}><polyline points="20 6 9 17 4 12"/></svg>`;
      case 'check-double':
        return `<svg ${stroke}><path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/></svg>`;
      case 'download':
        return `<svg ${stroke}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;
      case 'eye':
        return `<svg ${stroke}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
      case 'eye-off':
        return `<svg ${stroke}><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
      case 'refresh':
        return `<svg ${stroke}><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`;
      case 'copy':
        return `<svg ${stroke}><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
      default:
        return '';
    }
  }

  // =========================================================================
  // Queries & Filtering
  // =========================================================================

  function getUnreadCountBySource(source) {
    const s = loadStore();
    return s.tickets.reduce((acc, t) => {
      if (!t.unread) return acc;
      if (source && source !== 'all' && t.source !== source) return acc;
      return acc + 1;
    }, 0);
  }

  function getFilteredTickets() {
    const s = loadStore();
    const q = ui.search.trim().toLowerCase();

    return s.tickets
      .filter((t) => {
        if (ui.sourceFilter !== 'all' && t.source !== ui.sourceFilter) return false;
        if (ui.statusFilter !== 'all' && t.status !== ui.statusFilter) return false;
        if (ui.serverFilter !== 'all' && t.serverId !== ui.serverFilter) return false;
        if (q) {
          const hay = [
            t.id,
            '#' + t.id,
            t.subject,
            t.category,
            t.channelLabel,
            t.requester && t.requester.playerNick,
            t.requester && t.requester.discordTag,
            t.requester && t.requester.telegramHandle,
            (t.tags || []).join(' '),
            (t.messages || []).map((m) => m.text).join(' ')
          ].filter(Boolean).join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .slice()
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  function getActiveTicket() {
    const s = loadStore();
    if (ui.selectedId) {
      const exact = s.tickets.find((t) => t.id === ui.selectedId);
      if (exact) return exact;
    }
    const filtered = getFilteredTickets();
    if (filtered.length) {
      ui.selectedId = filtered[0].id;
      return filtered[0];
    }
    return s.tickets[0] || null;
  }

  function getRequesterTicketCount(ticket) {
    const s = loadStore();
    if (!ticket || !ticket.requester) return 1;
    const nick = (ticket.requester.playerNick || '').toLowerCase();
    const tg = (ticket.requester.telegramHandle || '').toLowerCase();
    const activeMatches = s.tickets.filter((t) => {
      if (!t.requester) return false;
      if (nick && (t.requester.playerNick || '').toLowerCase() === nick) return true;
      if (tg && (t.requester.telegramHandle || '').toLowerCase() === tg) return true;
      return false;
    }).length;
    return Math.max(activeMatches, (ticket.requester.baseTicketCount || 0) + activeMatches - 1);
  }

  function getLastMessageSnippet(ticket) {
    const msgs = ticket.messages || [];
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].kind !== 'system') {
        const prefix = msgs[i].kind === 'note' ? 'Заметка: ' : (msgs[i].kind === 'staff' ? 'Вы: ' : '');
        return prefix + String(msgs[i].text || '').replace(/\s+/g, ' ').trim();
      }
    }
    return 'Нет сообщений';
  }

  function isBotLive(channel) {
    const cfg = loadStore().botConfig;
    if (channel === 'discord') {
      return Boolean((cfg.discord.bridgeUrl && cfg.discord.bridgeUrl.trim()) || (cfg.discord.webhookUrl && cfg.discord.webhookUrl.trim()));
    }
    if (channel === 'telegram') {
      return Boolean((cfg.telegram.token && cfg.telegram.token.trim()) || (cfg.telegram.relayUrl && cfg.telegram.relayUrl.trim()));
    }
    return isBotLive('discord') || isBotLive('telegram');
  }

  // =========================================================================
  // Ticket Actions, Delivery & Bot Integration
  // =========================================================================

  function selectTicket(ticketId) {
    const s = loadStore();
    const ticket = s.tickets.find((t) => t.id === ticketId);
    if (!ticket) return;
    ui.selectedId = ticket.id;
    ui.mobileThreadView = true;
    ui.templatesOpen = false;
    if (ticket.unread) {
      ticket.unread = false;
      saveStore();
      notifyBadges();
    }
    renderAll();
    scrollMessagesToBottom();
  }

  function updateTicketStatus(ticketId, newStatus) {
    const s = loadStore();
    const ticket = s.tickets.find((t) => t.id === ticketId);
    if (!ticket || !STATUS_META[newStatus] || ticket.status === newStatus) return;

    const staff = getCurrentStaff();
    ticket.status = newStatus;
    ticket.updatedAt = new Date().toISOString();
    ticket.unread = false;

    if (newStatus === 'in_progress' && !ticket.assigneeId) {
      ticket.assigneeId = staff.id;
    }

    ticket.messages.push({
      id: 'sys-' + Date.now(),
      kind: 'system',
      text: `Статус: ${STATUS_META[newStatus].label} · ${staff.name}`,
      createdAt: ticket.updatedAt
    });

    saveStore();
    notifyBadges();
    renderAll();
    scrollMessagesToBottom();
    showToast(`Тикет #${ticket.id}: статус «${STATUS_META[newStatus].label}»`, 'info');
  }

  function takeTicketInWork(ticketId) {
    const s = loadStore();
    const ticket = s.tickets.find((t) => t.id === ticketId);
    if (!ticket) return;

    const staff = getCurrentStaff();
    ticket.status = 'in_progress';
    ticket.assigneeId = staff.id;
    ticket.unread = false;
    ticket.updatedAt = new Date().toISOString();
    ticket.messages.push({
      id: 'sys-' + Date.now(),
      kind: 'system',
      text: `Взято в работу · ${staff.name}`,
      createdAt: ticket.updatedAt
    });

    saveStore();
    notifyBadges();
    renderAll();
    scrollMessagesToBottom();
    showToast(`Тикет #${ticket.id} взят в работу`, 'success');
  }

  function updateTicketField(ticketId, field, value) {
    const s = loadStore();
    const ticket = s.tickets.find((t) => t.id === ticketId);
    if (!ticket) return;
    ticket[field] = value;
    ticket.updatedAt = new Date().toISOString();
    saveStore();
    renderAll();
  }

  function addTicketTag(ticketId, rawTag) {
    const tag = String(rawTag || '').trim().toLowerCase().replace(/^#/, '');
    if (!tag) return;
    const s = loadStore();
    const ticket = s.tickets.find((t) => t.id === ticketId);
    if (!ticket) return;
    if (!Array.isArray(ticket.tags)) ticket.tags = [];
    if (!ticket.tags.includes(tag)) {
      ticket.tags.push(tag);
      saveStore();
      renderAll();
    }
  }

  function removeTicketTag(ticketId, tag) {
    const s = loadStore();
    const ticket = s.tickets.find((t) => t.id === ticketId);
    if (!ticket || !Array.isArray(ticket.tags)) return;
    ticket.tags = ticket.tags.filter((t) => t !== tag);
    saveStore();
    renderAll();
  }

  async function attemptRealOutboundDelivery(ticket, msgObj) {
    const cfg = loadStore().botConfig;

    if (ticket.source === 'telegram') {
      const relayUrl = (cfg.telegram.relayUrl || '').trim();
      const token = (cfg.telegram.token || '').trim();
      const chatId = ticket.requester && ticket.requester.chatId ? String(ticket.requester.chatId).trim() : '';

      if (relayUrl) {
        try {
          const res = await fetch(relayUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              source: 'telegram',
              ticketId: ticket.id,
              chat_id: chatId,
              username: ticket.requester.telegramHandle || '',
              staff: msgObj.author,
              text: msgObj.text
            })
          });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          msgObj.deliveryStatus = 'delivered';
          msgObj.deliveryLabel = 'Доставлено в Telegram (Relay)';
          showToast('Ответ доставлен через Telegram Relay', 'success');
        } catch (err) {
          msgObj.deliveryStatus = 'error';
          msgObj.deliveryLabel = 'Сохранено локально · Relay недоступен';
          showToast('Relay недоступен (' + (err.message || 'CORS/сеть') + ') — ответ сохранён локально', 'warning');
        }
        saveStore();
        renderMessagesOnly(ticket);
        return;
      }

      if (token) {
        if (!chatId) {
          msgObj.deliveryStatus = 'delivered';
          msgObj.deliveryLabel = 'Доставлено в Telegram (нет chat_id · локально)';
          showToast('У игрока не указан Telegram chat_id — ответ сохранён локально', 'warning');
          saveStore();
          renderMessagesOnly(ticket);
          return;
        }
        try {
          const endpoint = `https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`;
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: chatId,
              text: `[#${ticket.id}] ${msgObj.text}`
            })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || data.ok === false) {
            throw new Error((data && data.description) || ('HTTP ' + res.status));
          }
          msgObj.deliveryStatus = 'delivered';
          msgObj.deliveryLabel = 'Доставлено в Telegram (Bot API)';
          showToast(`Отправлено в Telegram (${ticket.requester.telegramHandle || chatId})`, 'success');
        } catch (err) {
          msgObj.deliveryStatus = 'error';
          msgObj.deliveryLabel = 'Сохранено локально · ошибка Bot API';
          showToast('Telegram API: ' + (err.message || 'ошибка сети') + ' — ответ сохранён локально', 'warning');
        }
        saveStore();
        renderMessagesOnly(ticket);
      }
      return;
    }

    if (ticket.source === 'discord') {
      const bridgeUrl = (cfg.discord.bridgeUrl || '').trim();
      const webhookUrl = (cfg.discord.webhookUrl || '').trim();

      if (bridgeUrl) {
        try {
          const res = await fetch(bridgeUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              source: 'discord',
              ticketId: ticket.id,
              channel: ticket.channelLabel,
              guildId: cfg.discord.guildId,
              staff: msgObj.author,
              content: msgObj.text
            })
          });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          msgObj.deliveryStatus = 'delivered';
          msgObj.deliveryLabel = 'Отправлено в Discord (Bridge)';
          showToast('Ответ отправлен через Discord Bridge', 'success');
        } catch (err) {
          msgObj.deliveryStatus = 'error';
          msgObj.deliveryLabel = 'Сохранено локально · Bridge недоступен';
          showToast('Discord Bridge недоступен (' + (err.message || 'сеть') + ') — сохранено локально', 'warning');
        }
        saveStore();
        renderMessagesOnly(ticket);
        return;
      }

      if (webhookUrl) {
        try {
          const res = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              username: `Laconio Support · ${msgObj.author}`,
              content: `**[${ticket.id} · ${ticket.requester.playerNick}]**\n${msgObj.text}`
            })
          });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          msgObj.deliveryStatus = 'delivered';
          msgObj.deliveryLabel = 'Отправлено в Discord (Webhook)';
          showToast('Сообщение отправлено в Discord Webhook', 'success');
        } catch (err) {
          msgObj.deliveryStatus = 'error';
          msgObj.deliveryLabel = 'Сохранено локально · ошибка Webhook';
          showToast('Discord Webhook: ' + (err.message || 'CORS/сеть') + ' — ответ сохранён локально', 'warning');
        }
        saveStore();
        renderMessagesOnly(ticket);
      }
    }
  }

  function sendComposerMessage() {
    const ticket = getActiveTicket();
    if (!ticket) return;
    const text = ui.draftText.trim();
    if (!text) return;

    const staff = getCurrentStaff();
    const nowIso = new Date().toISOString();
    const isNote = ui.composerMode === 'note';

    if (isNote) {
      ticket.messages.push({
        id: 'note-' + Date.now(),
        kind: 'note',
        author: staff.name,
        authorColor: staff.avatarColor,
        text: text,
        createdAt: nowIso,
        attachments: []
      });
      ticket.updatedAt = nowIso;
      ticket.unread = false;
      ui.draftText = '';
      saveStore();
      notifyBadges();
      renderAll();
      scrollMessagesToBottom();
      focusComposer();
      showToast('Внутренняя заметка добавлена (скрыта от игрока)', 'info');
      return;
    }

    const willAttemptReal = isBotLive(ticket.source);
    const defaultLabel = ticket.source === 'telegram' ? 'Доставлено в Telegram' : 'Отправлено в Discord';

    const msgObj = {
      id: 'msg-' + Date.now(),
      kind: 'staff',
      author: staff.name,
      authorColor: staff.avatarColor,
      source: ticket.source,
      text: text,
      deliveryStatus: willAttemptReal ? 'pending' : 'delivered',
      deliveryLabel: willAttemptReal
        ? (ticket.source === 'telegram' ? 'Отправка в Telegram…' : 'Отправка в Discord…')
        : defaultLabel,
      createdAt: nowIso,
      attachments: []
    };

    ticket.messages.push(msgObj);
    ticket.updatedAt = nowIso;
    ticket.unread = false;
    if (ticket.status === 'open') {
      ticket.status = 'in_progress';
      if (!ticket.assigneeId) ticket.assigneeId = staff.id;
    }

    ui.draftText = '';
    ui.templatesOpen = false;
    saveStore();
    notifyBadges();
    renderAll();
    scrollMessagesToBottom();
    focusComposer();

    if (willAttemptReal) {
      attemptRealOutboundDelivery(ticket, msgObj);
    } else {
      showToast(defaultLabel, 'success');
    }
  }

  async function pollTelegramGetUpdates(tokenOverride) {
    const s = loadStore();
    const token = String(tokenOverride != null ? tokenOverride : s.botConfig.telegram.token || '').trim();
    if (!token) {
      showToast('Введите Telegram Bot Token для проверки getUpdates (или используйте «+ Тест входящего»)', 'warning');
      return;
    }

    s.botConfig.telegram.token = token;
    saveStore();

    ui.tgPolling = true;
    renderAll();

    try {
      const offset = (Number(s.botConfig.telegram.lastUpdateId) || 0) + 1;
      const url = `https://api.telegram.org/bot${encodeURIComponent(token)}/getUpdates?offset=${offset}&timeout=0`;
      const res = await fetch(url);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error((data && data.description) || ('HTTP ' + res.status));
      }

      const updates = Array.isArray(data.result) ? data.result : [];
      let imported = 0;

      for (let i = 0; i < updates.length; i++) {
        const upd = updates[i];
        if (upd.update_id >= (s.botConfig.telegram.lastUpdateId || 0)) {
          s.botConfig.telegram.lastUpdateId = upd.update_id;
        }
        const msg = upd.message || upd.edited_message;
        if (!msg || !msg.chat) continue;
        const text = (msg.text || msg.caption || '').trim();
        if (!text) continue;

        const chatId = String(msg.chat.id);
        const username = msg.from && msg.from.username ? '@' + msg.from.username : ('tg_' + chatId.slice(-5));
        const displayName = (msg.from && [msg.from.first_name, msg.from.last_name].filter(Boolean).join(' ')) || username;
        const msgIso = msg.date ? new Date(msg.date * 1000).toISOString() : new Date().toISOString();

        let existing = s.tickets.find((t) =>
          t.source === 'telegram' &&
          t.status !== 'closed' &&
          t.requester &&
          String(t.requester.chatId) === chatId
        );

        if (existing) {
          existing.messages.push({
            id: 'tg-upd-' + upd.update_id,
            kind: 'incoming',
            author: displayName,
            authorColor: existing.requester.avatarColor || '#229ed9',
            source: 'telegram',
            text: text,
            createdAt: msgIso,
            attachments: []
          });
          existing.updatedAt = msgIso;
          existing.unread = true;
        } else {
          const nextId = 'TK-' + (s.nextSeq++);
          const subject = text.length > 64 ? text.slice(0, 61) + '…' : text;
          s.tickets.unshift({
            id: nextId,
            source: 'telegram',
            channelLabel: username,
            serverId: (getServers()[0] && getServers()[0].id) || 'srv-laconio-rpg',
            subject: subject,
            status: 'open',
            priority: 'medium',
            category: 'Обратная связь',
            assigneeId: '',
            tags: ['telegram', 'live'],
            unread: true,
            createdAt: msgIso,
            updatedAt: msgIso,
            requester: {
              playerNick: displayName,
              discordTag: '',
              telegramHandle: username,
              chatId: chatId,
              avatarColor: '#229ed9',
              baseTicketCount: 1
            },
            messages: [
              {
                id: 'tg-upd-' + upd.update_id,
                kind: 'incoming',
                author: displayName,
                authorColor: '#229ed9',
                source: 'telegram',
                text: text,
                createdAt: msgIso,
                attachments: []
              }
            ]
          });
          ui.selectedId = nextId;
        }
        imported++;
      }

      saveStore();
      notifyBadges();
      if (imported > 0) {
        showToast(`Telegram getUpdates: импортировано ${imported} новых сообщений`, 'success');
      } else {
        showToast('Telegram Bot API подключён · новых входящих сообщений пока нет', 'success');
      }
    } catch (err) {
      showToast('Ошибка getUpdates: ' + (err.message || 'проверьте токен или сеть'), 'error');
    } finally {
      ui.tgPolling = false;
      renderAll();
    }
  }

  // =========================================================================
  // Simulator Actions
  // =========================================================================

  function simulateIncoming(type) {
    const s = loadStore();
    ui.simMenuOpen = false;
    const nowIso = new Date().toISOString();

    if (type === 'followup') {
      const ticket = getActiveTicket();
      if (!ticket) {
        showToast('Нет выбранного тикета для имитации ответа', 'warning');
        renderAll();
        return;
      }
      const pool = FOLLOWUP_REPLIES[ticket.category] || FOLLOWUP_REPLIES['Обратная связь'];
      const text = pool[simCursorFollowup % pool.length];
      simCursorFollowup++;

      if (ticket.status === 'closed') {
        ticket.status = 'open';
        ticket.messages.push({
          id: 'sys-reopen-' + Date.now(),
          kind: 'system',
          text: 'Тикет автоматически переоткрыт новым ответом игрока',
          createdAt: nowIso
        });
      }

      ticket.messages.push({
        id: 'sim-reply-' + Date.now(),
        kind: 'incoming',
        author: ticket.requester.playerNick,
        authorColor: ticket.requester.avatarColor || 'var(--cu-purple, #5f55ee)',
        source: ticket.source,
        text: text,
        createdAt: nowIso,
        attachments: []
      });
      ticket.updatedAt = nowIso;
      ticket.unread = true;

      saveStore();
      notifyBadges();
      renderAll();
      scrollMessagesToBottom();
      showToast(`Новый ответ от ${ticket.requester.playerNick} в #${ticket.id}`, 'info');
      return;
    }

    const isDiscord = type === 'discord';
    const tplPool = isDiscord ? SIM_DISCORD_TEMPLATES : SIM_TELEGRAM_TEMPLATES;
    const tpl = isDiscord
      ? tplPool[simCursorDiscord++ % tplPool.length]
      : tplPool[simCursorTelegram++ % tplPool.length];

    const newId = 'TK-' + (s.nextSeq++);
    const newTicket = {
      id: newId,
      source: isDiscord ? 'discord' : 'telegram',
      channelLabel: isDiscord ? `#ticket-${newId.slice(3)}` : tpl.requester.telegramHandle,
      serverId: tpl.serverId,
      subject: tpl.subject,
      status: 'open',
      priority: tpl.priority,
      category: tpl.category,
      assigneeId: '',
      tags: tpl.tags.slice(),
      unread: true,
      createdAt: nowIso,
      updatedAt: nowIso,
      requester: Object.assign({}, tpl.requester),
      messages: [
        {
          id: 'sim-m-' + Date.now(),
          kind: 'incoming',
          author: tpl.requester.playerNick,
          authorColor: tpl.requester.avatarColor,
          source: isDiscord ? 'discord' : 'telegram',
          text: tpl.message,
          createdAt: nowIso,
          attachments: (tpl.attachments || []).map((a) => Object.assign({}, a))
        }
      ]
    };

    s.tickets.unshift(newTicket);
    if (ui.sourceFilter !== 'all' && ui.sourceFilter !== newTicket.source) {
      ui.sourceFilter = 'all';
    }
    if (ui.statusFilter !== 'all' && ui.statusFilter !== 'open') {
      ui.statusFilter = 'all';
    }
    ui.selectedId = newTicket.id;

    saveStore();
    notifyBadges();
    renderAll();
    scrollMessagesToBottom();
    showToast(
      isDiscord
        ? `Входящий Discord-тикет #${newId} от ${newTicket.requester.playerNick}`
        : `Новое сообщение в Telegram-бот #${newId} (${newTicket.requester.telegramHandle})`,
      'info'
    );
  }

  // =========================================================================
  // Transcript Export
  // =========================================================================

  function exportTranscript(format) {
    const ticket = getActiveTicket();
    if (!ticket) return;
    const srv = findServer(ticket.serverId, ticket.serverName);
    const staffList = getStaffMembers();
    const assignee = staffList.find((u) => u.id === ticket.assigneeId);

    let content = '';
    let mime = 'text/plain;charset=utf-8';
    let ext = 'txt';

    if (format === 'json') {
      ext = 'json';
      mime = 'application/json;charset=utf-8';
      content = JSON.stringify({
        exportedAt: new Date().toISOString(),
        ticketId: ticket.id,
        source: ticket.source,
        channel: ticket.channelLabel,
        server: srv ? srv.name : ticket.serverId,
        subject: ticket.subject,
        status: ticket.status,
        priority: ticket.priority,
        category: ticket.category,
        assignee: assignee ? assignee.name : null,
        tags: ticket.tags || [],
        requester: ticket.requester,
        messages: ticket.messages
      }, null, 2);
    } else {
      const lines = [
        `CRM Laconio — Экспорт тикета #${ticket.id}`,
        `==================================================`,
        `Тема: ${ticket.subject}`,
        `Источник: ${ticket.source === 'discord' ? 'Discord' : 'Telegram'} (${ticket.channelLabel})`,
        `Сервер: ${srv ? srv.name : ticket.serverId}`,
        `Статус: ${(STATUS_META[ticket.status] && STATUS_META[ticket.status].label) || ticket.status}`,
        `Приоритет: ${(PRIORITY_META[ticket.priority] && PRIORITY_META[ticket.priority].label) || ticket.priority}`,
        `Категория: ${ticket.category}`,
        `Ответственный: ${assignee ? assignee.name : 'Не назначен'}`,
        `Игрок: ${ticket.requester.playerNick}` +
          (ticket.requester.discordTag ? ` | Discord: ${ticket.requester.discordTag}` : '') +
          (ticket.requester.telegramHandle ? ` | Telegram: ${ticket.requester.telegramHandle}` : '') +
          (ticket.requester.chatId ? ` (chat_id: ${ticket.requester.chatId})` : ''),
        `Теги: ${(ticket.tags || []).join(', ') || '—'}`,
        `Создан: ${formatFullDate(ticket.createdAt)}`,
        `--------------------------------------------------`,
        ``
      ];

      (ticket.messages || []).forEach((m) => {
        const ts = formatFullDate(m.createdAt);
        if (m.kind === 'system') {
          lines.push(`[${ts}] --- ${m.text} ---`);
        } else if (m.kind === 'note') {
          lines.push(`[${ts}] [ВНУТРЕННЯЯ ЗАМЕТКА · ${m.author}]:`);
          lines.push(m.text);
        } else {
          const roleTag = m.kind === 'staff' ? 'Поддержка' : (m.source === 'telegram' ? 'Telegram' : 'Discord');
          lines.push(`[${ts}] ${m.author} (${roleTag}):`);
          lines.push(m.text);
          if (m.attachments && m.attachments.length) {
            lines.push('  Вложения: ' + m.attachments.map((a) => `${a.name} (${a.size})`).join(', '));
          }
        }
        lines.push('');
      });

      content = lines.join('\n');
    }

    try {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `laconio-${ticket.id.toLowerCase()}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Транскрипт #${ticket.id} сохранён (.${ext})`, 'success');
    } catch (_) {
      showToast('Не удалось сформировать файл экспорта', 'error');
    }
  }

  function applyQuickTemplate(tplId) {
    const tpl = QUICK_TEMPLATES.find((t) => t.id === tplId);
    const ticket = getActiveTicket();
    if (!tpl || !ticket) return;

    const srv = findServer(ticket.serverId, ticket.serverName);
    const staff = getCurrentStaff();
    const resolved = tpl.text
      .replace(/\{player\}/g, (ticket.requester && ticket.requester.playerNick) || 'игрок')
      .replace(/\{ticketId\}/g, '#' + ticket.id)
      .replace(/\{server\}/g, srv ? srv.name : 'Laconio')
      .replace(/\{staff\}/g, staff.name);

    ui.draftText = ui.draftText.trim() ? (ui.draftText.trim() + '\n\n' + resolved) : resolved;
    ui.composerMode = 'reply';
    ui.templatesOpen = false;
    renderAll();
    focusComposer();
  }

  // =========================================================================
  // Rendering
  // =========================================================================

  function renderInboxListHtml(filtered, activeTicket) {
    if (!filtered.length) {
      return `
        <div class="lt-empty">
          <span class="lt-empty-icon">${icon('inbox', 18)}</span>
          <div class="lt-empty-title">Обращений не найдено</div>
          <div class="lt-empty-sub">Измените фильтры или нажмите «+ Тест входящего» для проверки нового диалога.</div>
        </div>
      `;
    }

    return filtered.map((t) => {
      const srv = findServer(t.serverId, t.serverName);
      const isSelected = activeTicket && activeTicket.id === t.id;
      const stMeta = STATUS_META[t.status] || STATUS_META.open;
      const playerLabel = t.source === 'telegram' && t.requester.telegramHandle
        ? `${t.requester.playerNick} · ${t.requester.telegramHandle}`
        : `${t.requester.playerNick}`;

      return `
        <button
          type="button"
          class="lt-card is-prio-${esc(t.priority)} ${isSelected ? 'is-active' : ''} ${t.unread ? 'is-unread' : ''}"
          data-lt-select="${esc(t.id)}"
        >
          <div class="lt-card-top">
            <span class="lt-card-id-wrap">
              <span class="lt-source-badge-sm is-${esc(t.source)}" title="${t.source === 'discord' ? 'Discord' : 'Telegram'}">
                ${icon(t.source, 11)}
              </span>
              <span class="lt-ticket-code">#${esc(t.id)}</span>
              ${t.unread ? '<span class="lt-unread-dot" title="Непрочитано"></span>' : ''}
            </span>
            <span class="lt-card-time">${esc(formatRelTime(t.updatedAt))}</span>
          </div>
          <div class="lt-card-subject">${esc(t.subject)}</div>
          <div class="lt-card-snippet">${esc(getLastMessageSnippet(t))}</div>
          <div class="lt-card-meta">
            <span class="lt-card-player">
              <span class="lt-srv-dot" style="background:${esc(srv.color)}"></span>
              <span>${esc(playerLabel)}</span>
            </span>
            <span class="lt-status-chip is-${esc(t.status)}">${esc(stMeta.label)}</span>
          </div>
        </button>
      `;
    }).join('');
  }

  function renderMessagesHtml(ticket) {
    if (!ticket || !ticket.messages || !ticket.messages.length) {
      return `
        <div class="lt-empty">
          <div class="lt-empty-title">Сообщений пока нет</div>
        </div>
      `;
    }

    return ticket.messages.map((m) => {
      if (m.kind === 'system') {
        return `
          <div class="lt-msg-row is-system">
            <span class="lt-sys-pill">${esc(m.text)} · ${esc(formatClock(m.createdAt))}</span>
          </div>
        `;
      }

      if (m.kind === 'note') {
        return `
          <div class="lt-msg-row is-note">
            <div class="lt-note-card">
              <div class="lt-note-head">
                <span class="lt-note-label">
                  ${icon('lock', 12)}
                  <span>Внутренняя заметка · скрыто от игрока</span>
                </span>
                <span>${esc(m.author)} · ${esc(formatClock(m.createdAt))}</span>
              </div>
              <div class="lt-note-body">${esc(m.text)}</div>
            </div>
          </div>
        `;
      }

      const isStaff = m.kind === 'staff';
      const attachmentsHtml = (m.attachments && m.attachments.length)
        ? `<div class="lt-attachments">${m.attachments.map((att, idx) => `
            <button
              type="button"
              class="lt-attach-pill"
              data-lt-preview-msg="${esc(m.id)}"
              data-lt-preview-idx="${idx}"
              title="Открыть предпросмотр вложения"
            >
              ${icon(att.type === 'image' ? 'image' : 'file-text', 12)}
              <span>${esc(att.name)}</span>
              ${att.size ? `<span class="lt-attach-size">${esc(att.size)}</span>` : ''}
            </button>
          `).join('')}</div>`
        : '';

      const deliveryHtml = isStaff && m.deliveryLabel
        ? `<div class="lt-delivery-meta is-${esc(m.deliveryStatus || 'delivered')}">
            ${icon(m.deliveryStatus === 'error' ? 'close' : 'check-double', 12)}
            <span>${esc(m.deliveryLabel)}</span>
          </div>`
        : '';

      return `
        <div class="lt-msg-row ${isStaff ? 'is-staff' : 'is-incoming'}">
          <div class="lt-msg-header">
            <span class="lt-msg-avatar" style="background:${esc(m.authorColor || 'var(--cu-purple, #5f55ee)')}">${esc(getInitials(m.author))}</span>
            <span class="lt-msg-author">${esc(m.author)}</span>
            <span class="lt-msg-source-tag is-${isStaff ? 'staff' : esc(m.source || ticket.source)}">
              ${isStaff ? 'Поддержка' : (ticket.source === 'telegram' ? 'Telegram' : 'Discord')}
            </span>
            <span>${esc(formatClock(m.createdAt))}</span>
          </div>
          <div class="lt-msg-bubble"><div class="lt-msg-text">${esc(m.text)}</div>${attachmentsHtml}</div>
          ${deliveryHtml}
        </div>
      `;
    }).join('');
  }

  function renderThreadPaneHtml(ticket) {
    if (!ticket) {
      return `
        <section class="lt-thread">
          <div class="lt-empty">
            <span class="lt-empty-icon">${icon('message', 18)}</span>
            <div class="lt-empty-title">Выберите тикет слева</div>
            <div class="lt-empty-sub">Здесь откроется переписка из Discord или Telegram-бота с быстрым ответом и внутренними заметками.</div>
          </div>
        </section>
      `;
    }

    const srv = findServer(ticket.serverId, ticket.serverName);
    const isClosed = ticket.status === 'closed';
    const isNote = ui.composerMode === 'note';
    const channelBadgeText = ticket.source === 'discord'
      ? `Discord · ${ticket.channelLabel || '#ticket'}`
      : `Telegram · ${ticket.channelLabel || (ticket.requester && ticket.requester.telegramHandle) || 'бот'}`;

    const statusOptionsHtml = Object.keys(STATUS_META).map((key) => (
      `<option value="${key}" ${ticket.status === key ? 'selected' : ''}>${esc(STATUS_META[key].label)}</option>`
    )).join('');

    const templatesPopoverHtml = ui.templatesOpen ? `
      <div class="lt-templates-popover lt-scroll" role="menu">
        <div class="lt-dropdown-head">Быстрые шаблоны ответа</div>
        ${QUICK_TEMPLATES.map((tpl) => `
          <button type="button" class="lt-template-item" data-lt-template="${esc(tpl.id)}">
            <span class="lt-template-name">${esc(tpl.name)}</span>
            <span class="lt-template-preview">${esc(tpl.text)}</span>
          </button>
        `).join('')}
      </div>
    ` : '';

    return `
      <section class="lt-thread">
        <header class="lt-thread-header">
          <div class="lt-thread-head-main">
            <button type="button" class="lt-btn lt-btn-icon lt-btn-sm lt-back-btn" data-lt-action="mobile-back" title="К списку обращений">
              ${icon('arrow-left', 14)}
            </button>
            <div class="lt-thread-title-block">
              <div class="lt-thread-title-line">
                <button type="button" class="lt-thread-code-btn" data-lt-copy-id="${esc(ticket.id)}" title="Копировать ID тикета">
                  <span>#${esc(ticket.id)}</span>
                  ${icon('copy', 11)}
                </button>
                <h3 class="lt-thread-subject" title="${esc(ticket.subject)}">${esc(ticket.subject)}</h3>
              </div>
              <div class="lt-thread-badges">
                <span class="lt-channel-pill is-${esc(ticket.source)}">
                  ${icon(ticket.source, 11)}
                  <span>${esc(channelBadgeText)}</span>
                </span>
                <span class="lt-server-pill">
                  <span class="lt-srv-dot" style="background:${esc(srv.color)}"></span>
                  <span>${esc(srv.name)}</span>
                </span>
              </div>
            </div>
          </div>

          <div class="lt-thread-head-actions">
            <div class="lt-status-select-wrap">
              <select class="lt-select" data-lt-status-switch="${esc(ticket.id)}" aria-label="Статус тикета">
                ${statusOptionsHtml}
              </select>
              <span class="lt-select-caret">${icon('chevron-down', 12)}</span>
            </div>

            ${ticket.status !== 'in_progress' && !isClosed ? `
              <button type="button" class="lt-btn lt-btn-soft lt-btn-sm" data-lt-action="take-work">
                Взять в работу
              </button>
            ` : ''}

            ${!isClosed ? `
              <button type="button" class="lt-btn lt-btn-subtle lt-btn-sm" data-lt-action="close-ticket">
                Закрыть
              </button>
            ` : `
              <button type="button" class="lt-btn lt-btn-soft lt-btn-sm" data-lt-action="reopen-ticket">
                Открыть снова
              </button>
            `}
          </div>
        </header>

        <div class="lt-messages lt-scroll" data-lt-messages-box>
          ${renderMessagesHtml(ticket)}
        </div>

        <div class="lt-composer-wrap">
          <div class="lt-composer-box ${isNote ? 'is-note-mode' : ''}">
            <div class="lt-composer-bar">
              <div class="lt-mode-switch" role="tablist">
                <button
                  type="button"
                  class="lt-mode-btn ${!isNote ? 'is-active' : ''}"
                  data-lt-mode="reply"
                >
                  ${icon('message', 12)}
                  <span>Ответить игроку</span>
                </button>
                <button
                  type="button"
                  class="lt-mode-btn is-note ${isNote ? 'is-active' : ''}"
                  data-lt-mode="note"
                >
                  ${icon('lock', 12)}
                  <span>Внутренняя заметка</span>
                </button>
              </div>

              <div class="lt-composer-tools">
                <div class="lt-templates-anchor">
                  <button
                    type="button"
                    class="lt-btn lt-btn-subtle lt-btn-sm ${ui.templatesOpen ? 'is-active' : ''}"
                    data-lt-action="toggle-templates"
                  >
                    ${icon('sparkles', 12)}
                    <span>Шаблоны</span>
                  </button>
                  ${templatesPopoverHtml}
                </div>
              </div>
            </div>

            <textarea
              class="lt-composer-input lt-scroll"
              data-lt-composer
              rows="2"
              placeholder="${isNote
                ? 'Внутренняя заметка для команды (игрок её не увидит)…'
                : (ticket.source === 'telegram'
                  ? 'Написать ответ в Telegram-бота игроку…'
                  : 'Написать ответ в Discord-канал тикета…')}"
            >${esc(ui.draftText)}</textarea>

            <div class="lt-composer-foot">
              <div class="lt-composer-hint">
                <span class="lt-composer-channel">${esc(isNote
                  ? 'Только для команды'
                  : (isBotLive(ticket.source)
                    ? `Live · ${channelBadgeText}`
                    : `Локально · ${channelBadgeText}`))}</span>
                <span class="lt-composer-keys"><span class="lt-kbd">Enter</span> отправить · <span class="lt-kbd">⇧Enter</span> перенос</span>
              </div>

              <button
                type="button"
                class="lt-btn ${isNote ? '' : 'lt-btn-primary'} lt-btn-sm"
                data-lt-action="send-msg"
                ${!ui.draftText.trim() ? 'disabled' : ''}
              >
                ${icon(isNote ? 'lock' : 'send', 12)}
                <span>${isNote ? 'Сохранить заметку' : 'Отправить'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderInspectorHtml(ticket) {
    if (!ticket) {
      return `<aside class="lt-inspector lt-scroll ${ui.inspectorOpen ? '' : 'is-collapsed'}"></aside>`;
    }

    const srv = findServer(ticket.serverId, ticket.serverName);
    const staffList = getStaffMembers();
    const currentStaff = getCurrentStaff();
    const req = ticket.requester || {};
    const totalCount = getRequesterTicketCount(ticket);

    const prioOptions = Object.keys(PRIORITY_META).map((k) => (
      `<option value="${k}" ${ticket.priority === k ? 'selected' : ''}>${esc(PRIORITY_META[k].label)}</option>`
    )).join('');

    const catOptions = CATEGORIES.map((c) => (
      `<option value="${esc(c)}" ${ticket.category === c ? 'selected' : ''}>${esc(c)}</option>`
    )).join('');

    const staffOptions = [
      `<option value="" ${!ticket.assigneeId ? 'selected' : ''}>Не назначен</option>`
    ].concat(staffList.map((u) => (
      `<option value="${esc(u.id)}" ${ticket.assigneeId === u.id ? 'selected' : ''}>${esc(u.name)}</option>`
    ))).join('');

    const tagsHtml = (ticket.tags || []).map((tag) => `
      <span class="lt-tag-chip">
        <span>#${esc(tag)}</span>
        <button type="button" class="lt-tag-rm" data-lt-rm-tag="${esc(tag)}" aria-label="Удалить тег ${esc(tag)}">
          ${icon('close', 10)}
        </button>
      </span>
    `).join('');

    return `
      <aside class="lt-inspector lt-scroll ${ui.inspectorOpen ? '' : 'is-collapsed'}">
        <div class="lt-insp-section">
          <div class="lt-insp-heading">
            <span>Профиль игрока</span>
            <button type="button" class="lt-btn lt-btn-icon lt-btn-sm lt-btn-subtle" data-lt-action="toggle-inspector" title="Свернуть инспектор">
              ${icon('close', 12)}
            </button>
          </div>
          <div class="lt-profile-card">
            <span class="lt-profile-avatar" style="background:${esc(req.avatarColor || 'var(--cu-purple, #5f55ee)')}">
              ${esc(getInitials(req.playerNick || 'PL'))}
            </span>
            <div class="lt-profile-info">
              <span class="lt-profile-nick">${esc(req.playerNick || 'Игрок')}</span>
              <span class="lt-profile-sub">Обращений: ${totalCount}</span>
            </div>
          </div>

          <div class="lt-kv-list">
            <div class="lt-kv-row">
              <span class="lt-kv-label">Minecraft ник</span>
              <span class="lt-kv-val is-mono">${esc(req.playerNick || '—')}</span>
            </div>
            <div class="lt-kv-row">
              <span class="lt-kv-label">Discord</span>
              <span class="lt-kv-val is-mono">${esc(req.discordTag || '—')}</span>
            </div>
            <div class="lt-kv-row">
              <span class="lt-kv-label">Telegram</span>
              <span class="lt-kv-val is-mono">${esc(req.telegramHandle || '—')}</span>
            </div>
            <div class="lt-kv-row">
              <span class="lt-kv-label">chat_id</span>
              <span class="lt-kv-val is-mono">${esc(req.chatId || '—')}</span>
            </div>
            <div class="lt-kv-row">
              <span class="lt-kv-label">Сервер</span>
              <span class="lt-kv-val">${esc(srv.name)}</span>
            </div>
            <div class="lt-kv-row">
              <span class="lt-kv-label">Создан</span>
              <span class="lt-kv-val">${esc(formatFullDate(ticket.createdAt))}</span>
            </div>
          </div>
        </div>

        <div class="lt-insp-section">
          <div class="lt-insp-heading"><span>Параметры тикета</span></div>

          <div class="lt-field">
            <label class="lt-field-label" for="lt-insp-prio">Приоритет</label>
            <div class="lt-select-wrap">
              <select id="lt-insp-prio" class="lt-select" data-lt-field="priority">
                ${prioOptions}
              </select>
              <span class="lt-select-caret">${icon('chevron-down', 12)}</span>
            </div>
          </div>

          <div class="lt-field">
            <label class="lt-field-label" for="lt-insp-cat">Категория</label>
            <div class="lt-select-wrap">
              <select id="lt-insp-cat" class="lt-select" data-lt-field="category">
                ${catOptions}
              </select>
              <span class="lt-select-caret">${icon('chevron-down', 12)}</span>
            </div>
          </div>

          <div class="lt-field">
            <div class="lt-field-label-row">
              <label class="lt-field-label" for="lt-insp-assignee">Ответственный</label>
              ${ticket.assigneeId !== currentStaff.id ? `
                <button type="button" class="lt-link-btn" data-lt-action="assign-me">Назначить меня</button>
              ` : ''}
            </div>
            <div class="lt-select-wrap">
              <select id="lt-insp-assignee" class="lt-select" data-lt-field="assigneeId">
                ${staffOptions}
              </select>
              <span class="lt-select-caret">${icon('chevron-down', 12)}</span>
            </div>
          </div>

          <div class="lt-field">
            <label class="lt-field-label" for="lt-tag-add">Теги</label>
            ${tagsHtml ? `<div class="lt-tags-list">${tagsHtml}</div>` : ''}
            <input
              id="lt-tag-add"
              type="text"
              class="lt-tag-input"
              data-lt-tag-input
              placeholder="Добавить тег (Enter)…"
              autocomplete="off"
            />
          </div>
        </div>

        <div class="lt-insp-section">
          <div class="lt-insp-heading"><span>Экспорт транскрипта</span></div>
          <div class="lt-export-row">
            <button type="button" class="lt-btn lt-btn-subtle lt-btn-sm" data-lt-export="txt">
              ${icon('download', 12)}
              <span>.TXT</span>
            </button>
            <button type="button" class="lt-btn lt-btn-subtle lt-btn-sm" data-lt-export="json">
              ${icon('download', 12)}
              <span>.JSON</span>
            </button>
          </div>
        </div>
      </aside>
    `;
  }

  function renderBotSettingsDrawerHtml() {
    if (!ui.settingsOpen) return '';
    const cfg = loadStore().botConfig;
    const discordLive = isBotLive('discord');
    const tgLive = isBotLive('telegram');

    return `
      <div class="lt-overlay" data-lt-overlay-close="settings">
        <div class="lt-drawer" role="dialog" aria-modal="true" aria-label="Подключение ботов">
          <div class="lt-drawer-header">
            <div>
              <h3 class="lt-drawer-title">Подключение ботов</h3>
              <div class="lt-drawer-sub">Настройка интеграции Discord-тикетов и Telegram-бота</div>
            </div>
            <button type="button" class="lt-btn lt-btn-icon lt-btn-subtle" data-lt-action="close-settings" aria-label="Закрыть">
              ${icon('close', 15)}
            </button>
          </div>

          <form class="lt-drawer-body lt-scroll" data-lt-bot-form>
            <!-- Discord Bot Card -->
            <div class="lt-bot-card">
              <div class="lt-bot-card-head">
                <div class="lt-bot-brand">
                  <span class="lt-bot-logo is-discord">${icon('discord', 16)}</span>
                  <div>
                    <div class="lt-bot-name">Discord Тикет-бот</div>
                  </div>
                </div>
                <span class="lt-bot-status ${discordLive ? 'is-live' : ''}">
                  <span class="lt-stat-dot ${discordLive ? '' : 'is-demo'}"></span>
                  <span>${discordLive ? (cfg.discord.bridgeUrl ? 'Bridge активен' : 'Webhook готов') : 'Демо-режим'}</span>
                </span>
              </div>

              <div class="lt-field">
                <label class="lt-field-label" for="lt-dc-bridge">Bridge / Relay URL</label>
                <input id="lt-dc-bridge" name="dcBridgeUrl" type="url" class="lt-input is-mono" value="${esc(cfg.discord.bridgeUrl)}" placeholder="https://relay.laconio.gg/discord/tickets" />
              </div>

              <div class="lt-grid-2">
                <div class="lt-field">
                  <label class="lt-field-label" for="lt-dc-guild">Guild ID</label>
                  <input id="lt-dc-guild" name="dcGuildId" type="text" class="lt-input is-mono" value="${esc(cfg.discord.guildId)}" placeholder="118492038471928374" />
                </div>
                <div class="lt-field">
                  <label class="lt-field-label" for="lt-dc-cat">Ticket Category ID</label>
                  <input id="lt-dc-cat" name="dcCategoryId" type="text" class="lt-input is-mono" value="${esc(cfg.discord.categoryId)}" placeholder="118492038471928500" />
                </div>
              </div>

              <div class="lt-field">
                <label class="lt-field-label" for="lt-dc-webhook">Webhook URL (прямая отправка ответов)</label>
                <input id="lt-dc-webhook" name="dcWebhookUrl" type="url" class="lt-input is-mono" value="${esc(cfg.discord.webhookUrl)}" placeholder="https://discord.com/api/webhooks/..." />
              </div>

              <div class="lt-toggle-row">
                <span class="lt-field-label">Автосинхронизация новых тикетов</span>
                <label class="lt-switch">
                  <input type="checkbox" name="dcAutoSync" ${cfg.discord.autoSync ? 'checked' : ''} />
                  <span class="lt-switch-track"></span>
                </label>
              </div>
            </div>

            <!-- Telegram Bot Card -->
            <div class="lt-bot-card">
              <div class="lt-bot-card-head">
                <div class="lt-bot-brand">
                  <span class="lt-bot-logo is-telegram">${icon('telegram', 16)}</span>
                  <div>
                    <div class="lt-bot-name">Telegram-бот обратной связи</div>
                  </div>
                </div>
                <span class="lt-bot-status ${tgLive ? 'is-live' : ''}">
                  <span class="lt-stat-dot ${tgLive ? '' : 'is-demo'}"></span>
                  <span>${tgLive ? (cfg.telegram.token ? 'Bot API активен' : 'Relay активен') : 'Демо-режим'}</span>
                </span>
              </div>

              <div class="lt-field">
                <label class="lt-field-label" for="lt-tg-token">Bot Token (от @BotFather)</label>
                <div class="lt-input-group">
                  <input
                    id="lt-tg-token"
                    name="tgToken"
                    type="${ui.tgTokenVisible ? 'text' : 'password'}"
                    class="lt-input is-mono"
                    value="${esc(cfg.telegram.token)}"
                    placeholder="1234567890:AAH..."
                    autocomplete="off"
                  />
                  <button type="button" class="lt-btn lt-btn-icon lt-btn-subtle" data-lt-action="toggle-tg-token" title="${ui.tgTokenVisible ? 'Скрыть токен' : 'Показать токен'}">
                    ${icon(ui.tgTokenVisible ? 'eye-off' : 'eye', 14)}
                  </button>
                </div>
                <div class="lt-helper-note">Хранится локально в этом браузере (localStorage). Для продакшена рекомендуем использовать Relay URL.</div>
              </div>

              <div class="lt-field">
                <label class="lt-field-label" for="lt-tg-relay">Relay / Webhook URL (опционально)</label>
                <input id="lt-tg-relay" name="tgRelayUrl" type="url" class="lt-input is-mono" value="${esc(cfg.telegram.relayUrl)}" placeholder="https://relay.laconio.gg/telegram/webhook" />
              </div>

              <div class="lt-bot-actions">
                <button type="button" class="lt-btn lt-btn-soft lt-btn-sm" data-lt-action="poll-tg" ${ui.tgPolling ? 'disabled' : ''}>
                  ${icon('refresh', 12)}
                  <span>${ui.tgPolling ? 'Запрос getUpdates…' : 'Проверить getUpdates'}</span>
                </button>
                <span class="lt-helper-note">Импортирует реальные сообщения бота</span>
              </div>

              <div class="lt-field">
                <label class="lt-field-label" for="lt-tg-welcome">Приветственное авто-сообщение</label>
                <textarea id="lt-tg-welcome" name="tgWelcome" class="lt-textarea" rows="3">${esc(cfg.telegram.welcomeText)}</textarea>
              </div>
            </div>
          </form>

          <div class="lt-drawer-footer">
            <button type="button" class="lt-btn lt-btn-danger-ghost lt-btn-sm" data-lt-action="reset-demo">
              Сбросить демо-данные
            </button>
            <div style="display:flex;gap:8px;">
              <button type="button" class="lt-btn lt-btn-subtle lt-btn-sm" data-lt-action="close-settings">Отмена</button>
              <button type="button" class="lt-btn lt-btn-primary lt-btn-sm" data-lt-action="save-settings">Сохранить</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderAttachmentPreviewHtml() {
    if (!ui.previewAttachment) return '';
    const att = ui.previewAttachment;
    const isImg = att.type === 'image';

    return `
      <div class="lt-overlay is-center" data-lt-overlay-close="preview">
        <div class="lt-preview-modal" role="dialog" aria-modal="true" aria-label="Предпросмотр вложения">
          <div class="lt-drawer-header">
            <div>
              <h3 class="lt-drawer-title">${esc(att.name)}</h3>
              <div class="lt-drawer-sub">${isImg ? 'Изображение / скриншот' : 'Файл / лог'} ${att.size ? '· ' + esc(att.size) : ''}</div>
            </div>
            <button type="button" class="lt-btn lt-btn-icon lt-btn-subtle" data-lt-action="close-preview" aria-label="Закрыть">
              ${icon('close', 14)}
            </button>
          </div>
          <div class="lt-preview-body">
            ${isImg ? `
              <div class="lt-preview-mock-img">
                ${icon('image', 28)}
                <div style="font-weight:600;color:var(--text-primary);">${esc(att.name)}</div>
                <div style="font-size:12px;">${esc(att.preview || 'Предпросмотр изображения из тикета')}</div>
              </div>
            ` : `
              <pre class="lt-preview-code lt-scroll">${esc(att.preview || 'Содержимое файла недоступно в демо-режиме.')}</pre>
            `}
          </div>
        </div>
      </div>
    `;
  }

  function renderMessagesOnly(ticket) {
    if (!activeContainer || !ticket) return;
    const box = activeContainer.querySelector('[data-lt-messages-box]');
    if (box) {
      box.innerHTML = renderMessagesHtml(ticket);
      scrollMessagesToBottom();
    }
  }

  function renderInboxOnly() {
    if (!activeContainer) return;
    const listEl = activeContainer.querySelector('[data-lt-ticket-list]');
    if (!listEl) return;
    const filtered = getFilteredTickets();
    const activeTicket = getActiveTicket();
    listEl.innerHTML = renderInboxListHtml(filtered, activeTicket);
  }

  function renderAll() {
    if (!activeContainer) return;
    const s = loadStore();
    const servers = getServers();
    const filtered = getFilteredTickets();
    const activeTicket = getActiveTicket();

    const unreadAll = getUnreadCountBySource('all');
    const unreadDiscord = getUnreadCountBySource('discord');
    const unreadTelegram = getUnreadCountBySource('telegram');
    const openCount = s.tickets.filter((t) => t.status === 'open' || t.status === 'in_progress').length;
    const anyBotLive = isBotLive();

    const statusCounts = {
      all: s.tickets.length,
      open: s.tickets.filter((t) => t.status === 'open').length,
      in_progress: s.tickets.filter((t) => t.status === 'in_progress').length,
      waiting: s.tickets.filter((t) => t.status === 'waiting').length,
      closed: s.tickets.filter((t) => t.status === 'closed').length
    };

    const statusTabs = [
      { id: 'all', label: 'Все' },
      { id: 'open', label: 'Открытые' },
      { id: 'in_progress', label: 'В работе' },
      { id: 'waiting', label: 'Ожидают' },
      { id: 'closed', label: 'Закрытые' }
    ];

    const simMenuHtml = ui.simMenuOpen ? `
      <div class="lt-dropdown" role="menu">
        <div class="lt-dropdown-head">Симулятор входящих событий</div>
        <button type="button" class="lt-dropdown-item" data-lt-sim="discord">
          <span class="lt-dropdown-icon is-discord">${icon('discord', 14)}</span>
          <span class="lt-dropdown-text">
            <span class="lt-dropdown-title">Новый Discord-тикет</span>
            <span class="lt-dropdown-desc">Донат, баг-репорт или жалоба с вложением</span>
          </span>
        </button>
        <button type="button" class="lt-dropdown-item" data-lt-sim="telegram">
          <span class="lt-dropdown-icon is-telegram">${icon('telegram', 14)}</span>
          <span class="lt-dropdown-text">
            <span class="lt-dropdown-title">Сообщение в Telegram-бот</span>
            <span class="lt-dropdown-desc">Входящий фидбек или вопрос с @username и chat_id</span>
          </span>
        </button>
        <button type="button" class="lt-dropdown-item" data-lt-sim="followup" ${activeTicket ? '' : 'disabled'}>
          <span class="lt-dropdown-icon is-reply">${icon('message', 14)}</span>
          <span class="lt-dropdown-text">
            <span class="lt-dropdown-title">Ответ игрока в текущий тикет</span>
            <span class="lt-dropdown-desc">${activeTicket ? `От ${esc(activeTicket.requester.playerNick)} в #${esc(activeTicket.id)}` : 'Сначала выберите тикет'}</span>
          </span>
        </button>
      </div>
    ` : '';

    activeContainer.innerHTML = `
      <div class="lt-app">
        <!-- Minimalist Top Bar -->
        <header class="lt-topbar">
          <div class="lt-topbar-left">
            <span class="lt-brand-icon">${icon('inbox', 16)}</span>
            <div class="lt-title-group">
              <div class="lt-title-row">
                <h2 class="lt-title">Тикеты и Telegram-бот</h2>
                <div class="lt-stats-pills">
                  <span class="lt-stat-chip">Активных: ${openCount}</span>
                  ${unreadAll > 0 ? `<span class="lt-stat-chip is-accent">Новых: ${unreadAll}</span>` : ''}
                  <span class="lt-stat-chip" title="Статус подключения ботов">
                    <span class="lt-stat-dot ${anyBotLive ? '' : 'is-demo'}"></span>
                    <span>${anyBotLive ? 'Live API' : 'Демо-режим'}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div class="lt-topbar-actions">
            <div class="lt-menu-anchor">
              <button
                type="button"
                class="lt-btn lt-btn-soft ${ui.simMenuOpen ? 'is-active' : ''}"
                data-lt-action="toggle-sim"
              >
                ${icon('plus', 13)}
                <span>Тест входящего</span>
                ${icon('chevron-down', 12)}
              </button>
              ${simMenuHtml}
            </div>

            <button
              type="button"
              class="lt-btn ${ui.settingsOpen ? 'is-active' : ''}"
              data-lt-action="open-settings"
            >
              <span class="lt-conn-indicator ${anyBotLive ? 'is-live' : ''}"></span>
              ${icon('settings', 13)}
              <span>Подключение ботов</span>
            </button>

            <button
              type="button"
              class="lt-btn lt-btn-icon lt-btn-subtle ${ui.inspectorOpen ? 'is-active' : ''}"
              data-lt-action="toggle-inspector"
              title="${ui.inspectorOpen ? 'Скрыть инспектор' : 'Показать инспектор'}"
              aria-label="Переключить инспектор"
            >
              ${icon('panel-right', 15)}
            </button>
          </div>
        </header>

        <!-- 3-Pane Helpdesk Workspace -->
        <div class="lt-workspace ${ui.mobileThreadView ? 'is-mobile-thread' : ''}">
          <!-- Left Pane: Unified Inbox -->
          <aside class="lt-inbox">
            <div class="lt-inbox-controls">
              <div class="lt-source-pills" role="tablist" aria-label="Фильтр по источнику">
                <button type="button" class="lt-source-pill ${ui.sourceFilter === 'all' ? 'is-active' : ''}" data-lt-source="all">
                  <span>Все</span>
                  ${unreadAll > 0 ? `<span class="lt-pill-count">${unreadAll}</span>` : ''}
                </button>
                <button type="button" class="lt-source-pill ${ui.sourceFilter === 'discord' ? 'is-active' : ''}" data-lt-source="discord">
                  <span class="lt-source-glyph">${icon('discord', 13)}</span>
                  <span>Discord</span>
                  ${unreadDiscord > 0 ? `<span class="lt-pill-count">${unreadDiscord}</span>` : ''}
                </button>
                <button type="button" class="lt-source-pill ${ui.sourceFilter === 'telegram' ? 'is-active' : ''}" data-lt-source="telegram">
                  <span class="lt-source-glyph">${icon('telegram', 13)}</span>
                  <span>Telegram</span>
                  ${unreadTelegram > 0 ? `<span class="lt-pill-count">${unreadTelegram}</span>` : ''}
                </button>
              </div>

              <div class="lt-filter-row">
                <div class="lt-search-box">
                  <span class="lt-search-icon">${icon('search', 13)}</span>
                  <input
                    type="text"
                    class="lt-search-input"
                    data-lt-search
                    value="${esc(ui.search)}"
                    placeholder="Поиск #TK, ник, @tg, текст…"
                    autocomplete="off"
                  />
                  <button
                    type="button"
                    class="lt-search-clear"
                    data-lt-action="clear-search"
                    aria-label="Очистить поиск"
                    style="${ui.search ? '' : 'display:none'}"
                  >
                    ${icon('close', 11)}
                  </button>
                </div>

                <div class="lt-server-select-wrap">
                  <select class="lt-select" data-lt-server-filter aria-label="Фильтр по серверу">
                    <option value="all" ${ui.serverFilter === 'all' ? 'selected' : ''}>Все серверы</option>
                    ${servers.map((srv) => (
                      `<option value="${esc(srv.id)}" ${ui.serverFilter === srv.id ? 'selected' : ''}>${esc(srv.name)}</option>`
                    )).join('')}
                  </select>
                  <span class="lt-select-caret">${icon('chevron-down', 12)}</span>
                </div>
              </div>

              <div class="lt-status-strip" role="tablist" aria-label="Фильтр по статусу">
                ${statusTabs.map((tab) => `
                  <button
                    type="button"
                    class="lt-status-tab ${ui.statusFilter === tab.id ? 'is-active' : ''}"
                    data-lt-status="${tab.id}"
                  >
                    <span>${esc(tab.label)}</span>
                    <span class="lt-status-tab-num">${statusCounts[tab.id] || 0}</span>
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="lt-ticket-list lt-scroll" data-lt-ticket-list>
              ${renderInboxListHtml(filtered, activeTicket)}
            </div>
          </aside>

          <!-- Center Pane: Live Thread & Direct Reply -->
          ${renderThreadPaneHtml(activeTicket)}

          <!-- Right Collapsible Inspector -->
          ${renderInspectorHtml(activeTicket)}
        </div>

        ${renderBotSettingsDrawerHtml()}
        ${renderAttachmentPreviewHtml()}
      </div>
    `;
  }

  function scrollMessagesToBottom() {
    if (!activeContainer) return;
    const box = activeContainer.querySelector('[data-lt-messages-box]');
    if (box) {
      box.scrollTop = box.scrollHeight;
    }
  }

  function focusComposer() {
    if (!activeContainer) return;
    const input = activeContainer.querySelector('[data-lt-composer]');
    if (input) {
      input.focus();
      const len = input.value.length;
      try { input.setSelectionRange(len, len); } catch (_) {}
    }
  }

  // =========================================================================
  // Event Delegation & Lifecycle
  // =========================================================================

  function syncBotFormIntoStore() {
    if (!activeContainer) return false;
    const form = activeContainer.querySelector('[data-lt-bot-form]');
    if (!form) return false;
    const s = loadStore();
    const fd = new FormData(form);

    s.botConfig.discord.bridgeUrl = String(fd.get('dcBridgeUrl') || '').trim();
    s.botConfig.discord.guildId = String(fd.get('dcGuildId') || '').trim();
    s.botConfig.discord.categoryId = String(fd.get('dcCategoryId') || '').trim();
    s.botConfig.discord.webhookUrl = String(fd.get('dcWebhookUrl') || '').trim();
    const autoSyncEl = form.querySelector('[name="dcAutoSync"]');
    s.botConfig.discord.autoSync = Boolean(autoSyncEl && autoSyncEl.checked);

    s.botConfig.telegram.token = String(fd.get('tgToken') || '').trim();
    s.botConfig.telegram.relayUrl = String(fd.get('tgRelayUrl') || '').trim();
    s.botConfig.telegram.welcomeText = String(fd.get('tgWelcome') || '').trim();
    return true;
  }

  function saveBotSettingsFromForm() {
    if (!syncBotFormIntoStore()) return;
    saveStore();
    ui.settingsOpen = false;
    renderAll();
    showToast('Настройки подключения ботов сохранены', 'success');
  }

  function handleContainerClick(e) {
    const target = e.target;
    if (!target || !activeContainer) return;

    // Close overlay if clicked directly on backdrop
    const overlayEl = target.closest('[data-lt-overlay-close]');
    if (overlayEl && target === overlayEl) {
      const which = overlayEl.getAttribute('data-lt-overlay-close');
      if (which === 'settings') ui.settingsOpen = false;
      if (which === 'preview') ui.previewAttachment = null;
      renderAll();
      return;
    }

    // Source filter pill
    const srcBtn = target.closest('[data-lt-source]');
    if (srcBtn) {
      ui.sourceFilter = srcBtn.getAttribute('data-lt-source') || 'all';
      renderAll();
      return;
    }

    // Status filter tab
    const stBtn = target.closest('[data-lt-status]');
    if (stBtn) {
      const val = stBtn.getAttribute('data-lt-status') || 'all';
      ui.statusFilter = (ui.statusFilter === val && val !== 'all') ? 'all' : val;
      renderAll();
      return;
    }

    // Select ticket card
    const cardBtn = target.closest('[data-lt-select]');
    if (cardBtn) {
      selectTicket(cardBtn.getAttribute('data-lt-select'));
      return;
    }

    // Simulator item
    const simBtn = target.closest('[data-lt-sim]');
    if (simBtn) {
      simulateIncoming(simBtn.getAttribute('data-lt-sim'));
      return;
    }

    // Composer mode switch
    const modeBtn = target.closest('[data-lt-mode]');
    if (modeBtn) {
      ui.composerMode = modeBtn.getAttribute('data-lt-mode') === 'note' ? 'note' : 'reply';
      ui.templatesOpen = false;
      renderAll();
      focusComposer();
      return;
    }

    // Quick-reply template pick
    const tplBtn = target.closest('[data-lt-template]');
    if (tplBtn) {
      applyQuickTemplate(tplBtn.getAttribute('data-lt-template'));
      return;
    }

    // Copy ticket ID
    const copyBtn = target.closest('[data-lt-copy-id]');
    if (copyBtn) {
      const code = '#' + copyBtn.getAttribute('data-lt-copy-id');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      showToast(`Скопирован ID ${code}`, 'info');
      return;
    }

    // Attachment preview
    const previewBtn = target.closest('[data-lt-preview-msg]');
    if (previewBtn) {
      const ticket = getActiveTicket();
      const msgId = previewBtn.getAttribute('data-lt-preview-msg');
      const idx = Number(previewBtn.getAttribute('data-lt-preview-idx') || 0);
      const msg = ticket && (ticket.messages || []).find((m) => m.id === msgId);
      if (msg && msg.attachments && msg.attachments[idx]) {
        ui.previewAttachment = msg.attachments[idx];
        renderAll();
      }
      return;
    }

    // Remove tag
    const rmTagBtn = target.closest('[data-lt-rm-tag]');
    if (rmTagBtn) {
      const ticket = getActiveTicket();
      if (ticket) removeTicketTag(ticket.id, rmTagBtn.getAttribute('data-lt-rm-tag'));
      return;
    }

    // Export transcript
    const exportBtn = target.closest('[data-lt-export]');
    if (exportBtn) {
      exportTranscript(exportBtn.getAttribute('data-lt-export'));
      return;
    }

    // Named actions
    const actionEl = target.closest('[data-lt-action]');
    if (actionEl) {
      const action = actionEl.getAttribute('data-lt-action');
      const ticket = getActiveTicket();
      switch (action) {
        case 'toggle-sim':
          ui.simMenuOpen = !ui.simMenuOpen;
          ui.templatesOpen = false;
          renderAll();
          return;
        case 'open-settings':
          ui.settingsOpen = true;
          ui.simMenuOpen = false;
          ui.templatesOpen = false;
          renderAll();
          return;
        case 'close-settings':
          ui.settingsOpen = false;
          renderAll();
          return;
        case 'save-settings':
          saveBotSettingsFromForm();
          return;
        case 'toggle-tg-token': {
          syncBotFormIntoStore();
          ui.tgTokenVisible = !ui.tgTokenVisible;
          renderAll();
          return;
        }
        case 'poll-tg': {
          syncBotFormIntoStore();
          pollTelegramGetUpdates(loadStore().botConfig.telegram.token);
          return;
        }
        case 'reset-demo':
          resetDemoData();
          return;
        case 'close-preview':
          ui.previewAttachment = null;
          renderAll();
          return;
        case 'toggle-inspector':
          ui.inspectorOpen = !ui.inspectorOpen;
          renderAll();
          return;
        case 'mobile-back':
          ui.mobileThreadView = false;
          renderAll();
          return;
        case 'clear-search':
          ui.search = '';
          renderAll();
          return;
        case 'take-work':
          if (ticket) takeTicketInWork(ticket.id);
          return;
        case 'close-ticket':
          if (ticket) updateTicketStatus(ticket.id, 'closed');
          return;
        case 'reopen-ticket':
          if (ticket) updateTicketStatus(ticket.id, 'open');
          return;
        case 'assign-me':
          if (ticket) {
            const me = getCurrentStaff();
            updateTicketField(ticket.id, 'assigneeId', me.id);
            showToast(`Назначен ответственный: ${me.name}`, 'info');
          }
          return;
        case 'toggle-templates':
          ui.templatesOpen = !ui.templatesOpen;
          ui.simMenuOpen = false;
          renderAll();
          return;
        case 'send-msg':
          sendComposerMessage();
          return;
        default:
          break;
      }
    }

    // Close open popovers when clicking elsewhere inside container
    if ((ui.simMenuOpen && !target.closest('.lt-menu-anchor')) ||
        (ui.templatesOpen && !target.closest('.lt-templates-anchor'))) {
      ui.simMenuOpen = false;
      ui.templatesOpen = false;
      renderAll();
    }
  }

  function handleContainerInput(e) {
    const target = e.target;
    if (!target || !activeContainer) return;

    if (target.matches('[data-lt-search]')) {
      ui.search = target.value;
      const clr = activeContainer.querySelector('[data-lt-action="clear-search"]');
      if (clr) clr.style.display = ui.search ? '' : 'none';
      renderInboxOnly();
      return;
    }

    if (target.matches('[data-lt-composer]')) {
      ui.draftText = target.value;
      // Auto-grow textarea smoothly
      target.style.height = 'auto';
      target.style.height = Math.min(target.scrollHeight, 180) + 'px';
      // Mark active ticket read when staff starts replying
      const active = getActiveTicket();
      if (active && active.unread) {
        active.unread = false;
        saveStore();
        notifyBadges();
        renderInboxOnly();
      }
      const sendBtn = activeContainer.querySelector('[data-lt-action="send-msg"]');
      if (sendBtn) sendBtn.disabled = !ui.draftText.trim();
    }
  }

  function handleContainerChange(e) {
    const target = e.target;
    if (!target) return;

    if (target.matches('[data-lt-server-filter]')) {
      ui.serverFilter = target.value || 'all';
      renderAll();
      return;
    }

    if (target.matches('[data-lt-status-switch]')) {
      const id = target.getAttribute('data-lt-status-switch');
      updateTicketStatus(id, target.value);
      return;
    }

    if (target.matches('[data-lt-field]')) {
      const ticket = getActiveTicket();
      if (!ticket) return;
      const field = target.getAttribute('data-lt-field');
      updateTicketField(ticket.id, field, target.value);
    }
  }

  function handleContainerKeyDown(e) {
    const target = e.target;
    if (!target) return;

    if (target.matches('[data-lt-composer]')) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        sendComposerMessage();
      }
      return;
    }

    if (target.matches('[data-lt-tag-input]')) {
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault();
        const ticket = getActiveTicket();
        if (ticket && target.value.trim()) {
          addTicketTag(ticket.id, target.value);
          const nextInput = activeContainer && activeContainer.querySelector('[data-lt-tag-input]');
          if (nextInput) nextInput.focus();
        }
      }
    }
  }

  function handleGlobalKeyDown(e) {
    if (e.key === 'Escape' && activeContainer) {
      if (ui.previewAttachment) {
        ui.previewAttachment = null;
        renderAll();
      } else if (ui.settingsOpen) {
        ui.settingsOpen = false;
        renderAll();
      } else if (ui.simMenuOpen || ui.templatesOpen) {
        ui.simMenuOpen = false;
        ui.templatesOpen = false;
        renderAll();
      }
    }
  }

  function bindContainerEvents(container) {
    container.addEventListener('click', handleContainerClick);
    container.addEventListener('input', handleContainerInput);
    container.addEventListener('change', handleContainerChange);
    container.addEventListener('keydown', handleContainerKeyDown);
  }

  function unbindContainerEvents(container) {
    if (!container) return;
    container.removeEventListener('click', handleContainerClick);
    container.removeEventListener('input', handleContainerInput);
    container.removeEventListener('change', handleContainerChange);
    container.removeEventListener('keydown', handleContainerKeyDown);
  }

  // =========================================================================
  // Public API
  // =========================================================================

  function render(container, ctx) {
    if (!container) return;
    loadStore();

    if (activeContainer && activeContainer !== container) {
      unbindContainerEvents(activeContainer);
    }

    activeCtx = readAppContext(ctx);
    const isNewContainer = activeContainer !== container;
    activeContainer = container;

    if (isNewContainer) {
      bindContainerEvents(container);
    }

    if (!globalListenersBound) {
      document.addEventListener('keydown', handleGlobalKeyDown);
      globalListenersBound = true;
    }

    // Default inspector collapsed on narrow containers (< 1040px) on first mount
    if (isNewContainer && container.clientWidth && container.clientWidth < 1040) {
      ui.inspectorOpen = false;
    }

    if (!ui.selectedId) {
      const first = getFilteredTickets()[0] || loadStore().tickets[0];
      ui.selectedId = first ? first.id : null;
    }

    renderAll();
    scrollMessagesToBottom();
  }

  function getUnreadCount() {
    return getUnreadCountBySource('all');
  }

  function destroy() {
    if (activeContainer) {
      unbindContainerEvents(activeContainer);
      activeContainer = null;
    }
    if (globalListenersBound) {
      document.removeEventListener('keydown', handleGlobalKeyDown);
      globalListenersBound = false;
    }
    ui.simMenuOpen = false;
    ui.templatesOpen = false;
    ui.settingsOpen = false;
    ui.previewAttachment = null;
  }

  function getSummary() {
    const st = loadStore();
    const list = Array.isArray(st && st.tickets) ? st.tickets : [];
    let open = 0;
    let inProgress = 0;
    let resolved = 0;
    let urgent = 0;
    const byPlatform = { discord: 0, telegram: 0, web: 0 };

    list.forEach((tk) => {
      if (!tk) return;
      const status = String(tk.status || 'open');
      if (status === 'open') open += 1;
      else if (status === 'in_progress' || status === 'waiting') inProgress += 1;
      else if (status === 'closed' || status === 'resolved') resolved += 1;

      if (tk.priority === 'urgent' && status !== 'closed' && status !== 'resolved') {
        urgent += 1;
      }

      const src = String(tk.source || 'web').toLowerCase();
      if (src === 'discord') byPlatform.discord += 1;
      else if (src === 'telegram') byPlatform.telegram += 1;
      else byPlatform.web += 1;
    });

    const recent = list.slice(0, 6).map((tk) => ({
      id: tk.id || '',
      title: tk.subject || tk.title || tk.id || 'Тикет',
      platform: tk.source || 'web',
      status: tk.status || 'open',
      priority: tk.priority || 'medium',
      author: (tk.requester && (tk.requester.playerNick || tk.requester.discordTag || tk.requester.telegramHandle)) || 'Игрок'
    }));

    return {
      total: list.length,
      open,
      inProgress,
      resolved,
      urgent,
      unread: getUnreadCount(),
      byPlatform,
      recent
    };
  }

  // =========================================================================
  // Server Backup Vault Hooks (v0.22.0)
  // =========================================================================

  function syncLatestStore() {
    const s = loadStore();
    if (storeStorageDirty) return s;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw && raw !== lastSavedStoreJson) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.tickets)) {
          const defCfg = createDefaultBotConfig();
          store = {
            version: Number(parsed.version) || 1,
            nextSeq: Math.max(Number(parsed.nextSeq) || 1049, Number(s.nextSeq) || 1049),
            tickets: parsed.tickets,
            botConfig: {
              discord: Object.assign({}, defCfg.discord, (parsed.botConfig && parsed.botConfig.discord) || {}),
              telegram: Object.assign({}, defCfg.telegram, (parsed.botConfig && parsed.botConfig.telegram) || {})
            }
          };
          lastSavedStoreJson = raw;
          return store;
        }
      }
    } catch (_) {}
    return s;
  }

  function exportServerSnapshot(serverId) {
    const sid = String(serverId || '').trim();
    const s = syncLatestStore();
    const list = Array.isArray(s.tickets) ? s.tickets : [];
    const matched = sid ? list.filter((t) => t && String(t.serverId || '').trim() === sid) : [];
    return {
      version: 1,
      serverId: sid,
      exportedAt: Date.now(),
      tickets: deepClone(matched),
      botConfig: deepClone(s.botConfig || createDefaultBotConfig())
    };
  }

  function importServerSnapshot(targetServerId, snapshot, opts) {
    const sid = String(targetServerId || '').trim();
    const o = opts && typeof opts === 'object' ? opts : {};
    if (!sid || !snapshot || typeof snapshot !== 'object' || !Array.isArray(snapshot.tickets)) {
      return { ok: false, restoredCount: 0, error: 'Invalid tickets snapshot' };
    }

    const s = syncLatestStore();
    const merge = Boolean(o.merge);
    const currentList = Array.isArray(s.tickets) ? s.tickets : [];
    let baseTickets = merge
      ? currentList.slice()
      : currentList.filter((t) => !t || String(t.serverId || '').trim() !== sid);

    const restoredTickets = [];
    snapshot.tickets.forEach((raw) => {
      if (!raw || typeof raw !== 'object') return;
      const cloned = deepClone(raw);
      cloned.serverId = sid;
      if (o.serverName) {
        cloned.serverName = String(o.serverName);
      }
      const matchNum = String(cloned.id || '').match(/(\d+)$/);
      if (matchNum) {
        const num = Number(matchNum[1]);
        if (Number.isFinite(num) && num >= (Number(s.nextSeq) || 1049)) {
          s.nextSeq = num + 1;
        }
      }
      restoredTickets.push(cloned);
    });

    if (merge && restoredTickets.length) {
      const incomingIds = new Set(restoredTickets.map((t) => String(t.id || '')).filter(Boolean));
      baseTickets = baseTickets.filter((t) => !(t && String(t.serverId || '').trim() === sid && incomingIds.has(String(t.id || ''))));
    }

    s.tickets = restoredTickets.concat(baseTickets);

    if (snapshot.botConfig && typeof snapshot.botConfig === 'object' && !o.skipBotConfig) {
      const defCfg = createDefaultBotConfig();
      const prevCfg = s.botConfig || defCfg;
      s.botConfig = {
        discord: Object.assign({}, defCfg.discord, prevCfg.discord || {}, snapshot.botConfig.discord || {}),
        telegram: Object.assign({}, defCfg.telegram, prevCfg.telegram || {}, snapshot.botConfig.telegram || {})
      };
    }

    store = s;
    saveStore();
    notifyBadges();

    if (ui.selectedId && !s.tickets.some((t) => t && t.id === ui.selectedId)) {
      ui.selectedId = s.tickets[0] ? s.tickets[0].id : null;
    } else if (!ui.selectedId && s.tickets.length) {
      ui.selectedId = s.tickets[0].id;
    }

    if (activeContainer) {
      activeCtx = readAppContext();
      renderAll();
    }

    return { ok: true, restoredCount: restoredTickets.length };
  }

  function deleteServerData(serverId) {
    const sid = String(serverId || '').trim();
    if (!sid) return { ok: false, deletedCount: 0 };

    const s = syncLatestStore();
    const list = Array.isArray(s.tickets) ? s.tickets : [];
    const before = list.length;
    s.tickets = list.filter((t) => !t || String(t.serverId || '').trim() !== sid);
    const deletedCount = before - s.tickets.length;

    if (ui.serverFilter === sid) {
      ui.serverFilter = 'all';
    }
    if (ui.selectedId && !s.tickets.some((t) => t && t.id === ui.selectedId)) {
      ui.selectedId = s.tickets[0] ? s.tickets[0].id : null;
    }

    store = s;
    saveStore();
    notifyBadges();

    if (activeContainer) {
      activeCtx = readAppContext();
      renderAll();
    }

    return { ok: true, deletedCount };
  }

  function getServerStats(serverId) {
    const sid = String(serverId || '').trim();
    const s = syncLatestStore();
    const list = Array.isArray(s.tickets) ? s.tickets : [];
    let count = 0;
    let openCount = 0;
    let unreadCount = 0;

    list.forEach((t) => {
      if (!t || !sid || String(t.serverId || '').trim() !== sid) return;
      count += 1;
      const st = String(t.status || 'open');
      if (st !== 'closed' && st !== 'resolved') openCount += 1;
      if (t.unread) unreadCount += 1;
    });

    return { count, openCount, unreadCount };
  }

  window.LaconioTickets = {
    render: render,
    getUnreadCount: getUnreadCount,
    getSummary: getSummary,
    destroy: destroy,
    exportServerSnapshot: exportServerSnapshot,
    importServerSnapshot: importServerSnapshot,
    deleteServerData: deleteServerData,
    getServerStats: getServerStats
  };
})();
