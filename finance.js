/* ==========================================================================
   Hub Laconio — Financial Report, Analytics & Access Control Panel (v0.22.0)
   Exposes window.LaconioFinance = {
     render(container, ctx), canAccess(ctx), getSummary(), destroy(),
     exportServerSnapshot(serverId), importServerSnapshot(targetServerId, snapshot, opts),
     deleteServerData(serverId), getServerStats(serverId)
   }
   Persists ledger in localStorage ('laconio_finance_v1')
   Persists RBAC matrix in localStorage ('laconio_finance_perms_v1')
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_TX_KEY = 'laconio_finance_v1';
  const STORAGE_PERMS_KEY = 'laconio_finance_perms_v1';
  const STORAGE_UI_KEY = 'laconio_finance_ui_v1';

  const CURRENCIES = {
    RUB: { code: 'RUB', symbol: '₽', rate: 1, decimals: 0 },
    USD: { code: 'USD', symbol: '$', rate: 1 / 92, decimals: 2 },
    EUR: { code: 'EUR', symbol: '€', rate: 1 / 100, decimals: 2 }
  };

  const SERVERS = [
    { id: 'all', name: 'Все серверы', short: 'Все' },
    { id: 'Laconio Paxmain', name: 'Laconio Paxmain', short: 'Paxmain', serverId: 'srv-laconio-rpg' },
    { id: 'Laconio Anarchy PvP', name: 'Laconio Anarchy PvP', short: 'Anarchy PvP', serverId: 'srv-laconio-anarchy' },
    { id: 'Laconio Mini-Games', name: 'Laconio Mini-Games', short: 'Mini-Games', serverId: 'srv-laconio-creative' },
    { id: 'Общая инфраструктура', name: 'Общая инфраструктура', short: 'Инфра', serverId: '' }
  ];

  const KNOWN_SERVER_ALIASES = {
    'srv-laconio-rpg': ['srv-laconio-rpg', 'Laconio Paxmain', 'Laconio Paxmain (Сервер 1)'],
    'srv-laconio-anarchy': ['srv-laconio-anarchy', 'Laconio Anarchy PvP', 'Laconio Anarchy PvP (Сервер 2)', 'Laconio PvP'],
    'srv-laconio-creative': ['srv-laconio-creative', 'Laconio Mini-Games', 'Laconio Mini-Games (Сервер 3)', 'Laconio Games']
  };

  const INCOME_CATEGORIES = [
    { id: 'subscriptions', label: 'Подписки', color: '#5f55ee', badge: 'is-purple' },
    { id: 'skins', label: 'Скины', color: '#3b82f6', badge: 'is-blue' },
    { id: 'customization', label: 'Кастомизация', color: '#ec4899', badge: 'is-purple' },
    { id: 'access', label: 'Доступы и проходки', color: '#16a34a', badge: 'is-green' },
    { id: 'currency', label: 'Игровая валюта', color: '#d97706', badge: 'is-amber' }
  ];

  const EXPENSE_CATEGORIES = [
    { id: 'payroll', label: 'Выплаты команде', color: '#5f55ee', badge: 'is-purple' },
    { id: 'hosting', label: 'Хостинг и серверы', color: '#3b82f6', badge: 'is-blue' },
    { id: 'tools', label: 'Подписки и инструменты', color: '#d97706', badge: 'is-amber' },
    { id: 'procurement', label: 'Закупки и реклама', color: '#dc2626', badge: 'is-red' }
  ];

  const ALL_CATEGORIES = INCOME_CATEGORIES.concat(EXPENSE_CATEGORIES);
  const CATEGORY_MAP = {};
  ALL_CATEGORIES.forEach((c) => { CATEGORY_MAP[c.id] = c; });

  const STATUS_META = {
    completed: { id: 'completed', label: 'Проведено', badge: 'is-green' },
    pending: { id: 'pending', label: 'Ожидает', badge: 'is-amber' },
    refunded: { id: 'refunded', label: 'Возврат', badge: 'is-red' }
  };

  const PAYMENT_METHODS = [
    'ЮKassa / СБП',
    'Карта РФ',
    'Stripe / Visa',
    'Crypto (USDT)',
    'Расчётный счёт',
    'Корп. карта',
    'Крипта / Перевод'
  ];

  const KNOWN_SKUS = [
    { name: 'Подписка Laconio+ (30д)', category: 'subscriptions', price: 690 },
    { name: 'VIP Pass', category: 'subscriptions', price: 1490 },
    { name: 'MVP Eternal', category: 'subscriptions', price: 4990 },
    { name: 'Season Pass S4', category: 'subscriptions', price: 1190 },
    { name: 'Скин "Кибер-Клинок"', category: 'skins', price: 890 },
    { name: 'Скин "Дракон Пустоты"', category: 'skins', price: 1590 },
    { name: 'Пак брони "Обсидиан"', category: 'skins', price: 1890 },
    { name: 'Крылья Эфира', category: 'customization', price: 1290 },
    { name: 'Аура Неона', category: 'customization', price: 790 },
    { name: 'Кастомный префикс', category: 'customization', price: 490 },
    { name: 'Проходка: Приватный мир', category: 'access', price: 990 },
    { name: 'Доступ к Beta', category: 'access', price: 590 },
    { name: 'Разбан', category: 'access', price: 1200 },
    { name: 'Пакет 1 000 Лаконов', category: 'currency', price: 500 },
    { name: 'Пакет 5 000 Лаконов', category: 'currency', price: 2190 }
  ];

  const PERM_DEFS = [
    { id: 'access', label: 'Доступ к модулю', short: 'Модуль' },
    { id: 'view_revenue', label: 'Просмотр доходов и SKU', short: 'Доходы / SKU' },
    { id: 'view_players', label: 'Папка «По игрокам»', short: 'Игроки' },
    { id: 'view_expenses', label: 'Расходы и зарплаты', short: 'Расходы' },
    { id: 'manage_entries', label: 'Добавление и правка операций', short: 'Редактор' },
    { id: 'export_data', label: 'Экспорт CSV/JSON', short: 'Экспорт' },
    { id: 'manage_permissions', label: 'Управление правами', short: 'Права' }
  ];

  const DEFAULT_ROLES = [
    {
      id: 'owner',
      name: 'Владелец',
      badge: 'OWNER',
      color: '#f59e0b',
      locked: true,
      builtin: true,
      perms: {
        access: true,
        view_revenue: true,
        view_players: true,
        view_expenses: true,
        manage_entries: true,
        export_data: true,
        manage_permissions: true
      }
    },
    {
      id: 'financier',
      name: 'Финансист',
      badge: 'FIN',
      color: '#16a34a',
      locked: false,
      builtin: true,
      perms: {
        access: true,
        view_revenue: true,
        view_players: true,
        view_expenses: true,
        manage_entries: true,
        export_data: true,
        manage_permissions: false
      }
    },
    {
      id: 'admin',
      name: 'Администратор',
      badge: 'ADMIN',
      color: '#5f55ee',
      locked: false,
      builtin: true,
      perms: {
        access: true,
        view_revenue: true,
        view_players: true,
        view_expenses: false,
        manage_entries: true,
        export_data: true,
        manage_permissions: false
      }
    },
    {
      id: 'developer',
      name: 'Разработчик',
      badge: 'DEV',
      color: '#3b82f6',
      locked: false,
      builtin: true,
      perms: {
        access: true,
        view_revenue: true,
        view_players: false,
        view_expenses: true,
        manage_entries: false,
        export_data: false,
        manage_permissions: false
      }
    },
    {
      id: 'moderator',
      name: 'Модератор',
      badge: 'MOD',
      color: '#10b981',
      locked: false,
      builtin: true,
      perms: {
        access: true,
        view_revenue: false,
        view_players: true,
        view_expenses: false,
        manage_entries: false,
        export_data: false,
        manage_permissions: false
      }
    },
    {
      id: 'viewer',
      name: 'Зритель',
      badge: 'VIEW',
      color: '#64748b',
      locked: false,
      builtin: true,
      perms: {
        access: true,
        view_revenue: true,
        view_players: false,
        view_expenses: false,
        manage_entries: false,
        export_data: false,
        manage_permissions: false
      }
    }
  ];

  const FALLBACK_STAFF = [
    { id: 'u-alexey', name: 'Алексей Волков', roleId: 'owner', title: 'Основатель', color: '#f59e0b' },
    { id: 'u-dmitry', name: 'Дмитрий Соколов', roleId: 'financier', title: 'Куратор экономики', color: '#a855f7' },
    { id: 'u-ivan', name: 'Иван Морозов', roleId: 'developer', title: 'Ведущий разработчик', color: '#38bdf8' },
    { id: 'u-sergey', name: 'Сергей Крылов', roleId: 'developer', title: 'Разработчик механик', color: '#0ea5e9' },
    { id: 'u-alina', name: 'Алина Белова', roleId: 'viewer', title: 'Левел-дизайнер', color: '#ec4899' },
    { id: 'u-maksim', name: 'Максим Громов', roleId: 'moderator', title: 'Старший модератор', color: '#10b981' },
    { id: 'u-elena', name: 'Елена Тихонова', roleId: 'moderator', title: 'Модератор тикетов', color: '#14b8a6' }
  ];

  // =========================================================================
  // Utilities
  // =========================================================================

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatIsoDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function daysAgoIso(days) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - days);
    return formatIsoDate(d);
  }

  function parseIso(iso) {
    if (!iso) return new Date();
    const parts = String(iso).split('-').map(Number);
    return new Date(parts[0] || 2026, (parts[1] || 1) - 1, parts[2] || 1, 12, 0, 0);
  }

  const RU_MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  const RU_MONTHS_FULL = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];

  function formatDateRu(iso) {
    if (!iso) return '—';
    const d = parseIso(iso);
    return `${String(d.getDate()).padStart(2, '0')} ${RU_MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
  }

  function formatShortDate(iso) {
    if (!iso) return '';
    const d = parseIso(iso);
    return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function formatMonthRu(ym) {
    const parts = String(ym).split('-').map(Number);
    if (parts.length < 2) return ym;
    return `${RU_MONTHS_FULL[(parts[1] || 1) - 1]} ${parts[0]}`;
  }

  function formatMoney(rubAmount, currencyCode, opts) {
    const o = opts || {};
    const cur = CURRENCIES[currencyCode] || CURRENCIES.RUB;
    const raw = Number(rubAmount || 0) * cur.rate;
    const sign = raw < 0 ? '−' : (o.forcePlus && raw > 0 ? '+' : '');
    const abs = Math.abs(raw);

    if (o.compact && abs >= 1000000) {
      return `${sign}${(abs / 1000000).toFixed(1)}M ${cur.symbol}`;
    }
    if (o.compact && abs >= 10000) {
      return `${sign}${Math.round(abs / 1000)}k ${cur.symbol}`;
    }

    const formatted = abs.toLocaleString('ru-RU', {
      minimumFractionDigits: cur.decimals,
      maximumFractionDigits: cur.decimals
    });

    if (cur.code === 'USD' || cur.code === 'EUR') {
      return `${sign}${cur.symbol}${formatted}`;
    }
    return `${sign}${formatted} ${cur.symbol}`;
  }

  function hashColor(str) {
    const palette = ['#5f55ee', '#3b82f6', '#16a34a', '#d97706', '#ec4899', '#0ea5e9', '#14b8a6', '#8b5cf6', '#f97316'];
    let h = 0;
    const s = String(str || 'x');
    for (let i = 0; i < s.length; i++) {
      h = ((h << 5) - h) + s.charCodeAt(i);
      h |= 0;
    }
    return palette[Math.abs(h) % palette.length];
  }

  function initials(name) {
    const parts = String(name || '?').trim().split(/[\s_.-]+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function toast(msg, type) {
    if (window.LaconioApp && typeof window.LaconioApp.showToast === 'function') {
      window.LaconioApp.showToast(msg, type || 'info');
    }
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // =========================================================================
  // Inline Crisp SVG Icons
  // =========================================================================

  function icon(name, size) {
    const s = size || 14;
    const a = `width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
    switch (name) {
      case 'chart': return `<svg ${a}><path d="M3 3v18h18"/><path d="M7 14l4-4 4 3 5-6"/></svg>`;
      case 'database': return `<svg ${a}><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/></svg>`;
      case 'package': return `<svg ${a}><path d="M16.5 9.4l-9-5.19"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`;
      case 'users': return `<svg ${a}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
      case 'calendar': return `<svg ${a}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
      case 'wallet': return `<svg ${a}><path d="M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/><path d="M16 14h.01"/><path d="M6 7V5a2 2 0 0 1 2-2h10"/></svg>`;
      case 'shield': return `<svg ${a}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`;
      case 'lock': return `<svg ${a}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;
      case 'plus': return `<svg ${a}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;
      case 'download': return `<svg ${a}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;
      case 'search': return `<svg ${a}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
      case 'chevron-down': return `<svg ${a}><polyline points="6 9 12 15 18 9"/></svg>`;
      case 'chevron-right': return `<svg ${a}><polyline points="9 18 15 12 9 6"/></svg>`;
      case 'arrow-left': return `<svg ${a}><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`;
      case 'close': return `<svg ${a}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
      case 'server': return `<svg ${a}><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>`;
      case 'edit': return `<svg ${a}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
      case 'trash': return `<svg ${a}><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`;
      case 'refresh': return `<svg ${a}><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`;
      case 'trending-up': return `<svg ${a}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`;
      case 'trending-down': return `<svg ${a}><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>`;
      case 'repeat': return `<svg ${a}><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`;
      case 'layers': return `<svg ${a}><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`;
      case 'info': return `<svg ${a}><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
      default: return '';
    }
  }

  // =========================================================================
  // Rich Coherent Seed Dataset (~58 Operations across 90 Days)
  // =========================================================================

  function buildSeedTransactions() {
    const raw = [
      // Recent 0..7 days
      { d: 0, type: 'income', cat: 'subscriptions', item: 'Подписка Laconio+ (30д)', party: 'ShadowVortex', srv: 'Laconio Paxmain', method: 'ЮKassa / СБП', status: 'completed', amount: 690, note: 'Автопродление подписки (3-й цикл)' },
      { d: 0, type: 'income', cat: 'skins', item: 'Скин "Дракон Пустоты"', party: 'Kira_Craft', srv: 'Laconio Paxmain', method: 'ЮKassa / СБП', status: 'completed', amount: 1590, note: 'Покупка из сезонной витрины' },
      { d: 1, type: 'income', cat: 'subscriptions', item: 'MVP Eternal', party: 'ObsidianKing', srv: 'Laconio Anarchy PvP', method: 'Stripe / Visa', status: 'completed', amount: 4990, note: 'Апгрейд статуса с VIP Pass' },
      { d: 1, type: 'expense', cat: 'tools', item: 'Anthropic & Gemini AI API (месяц)', party: 'OpenRouter / Google AI', srv: 'Общая инфраструктура', method: 'Корп. карта', status: 'completed', amount: 6400, note: 'Расход ИИ-агентов MCP и поддержки тикетов' },
      { d: 1, type: 'income', cat: 'customization', item: 'Крылья Эфира', party: 'Valkyrie_99', srv: 'Laconio Paxmain', method: 'Карта РФ', status: 'completed', amount: 1290, note: 'Косметика лобби и RPG-мира' },
      { d: 2, type: 'income', cat: 'access', item: 'Проходка: Приватный мир', party: 'NordicWolf', srv: 'Laconio Paxmain', method: 'ЮKassa / СБП', status: 'completed', amount: 990, note: 'Доступ на текущий сезон' },
      { d: 2, type: 'income', cat: 'currency', item: 'Пакет 5 000 Лаконов', party: 'ShadowVortex', srv: 'Laconio Anarchy PvP', method: 'Crypto (USDT)', status: 'completed', amount: 2190, note: 'Пополнение перед клановой осадой' },
      { d: 3, type: 'expense', cat: 'hosting', item: 'Hetzner AX102 Dedicated (нода 1)', party: 'Hetzner Online GmbH', srv: 'Laconio Paxmain', method: 'Корп. карта', status: 'completed', amount: 14800, note: 'Основной выделенный сервер Ryzen 9 7950X3D' },
      { d: 3, type: 'income', cat: 'subscriptions', item: 'Season Pass S4', party: 'AetherDrifter', srv: 'Laconio Mini-Games', method: 'ЮKassa / СБП', status: 'completed', amount: 1190, note: 'Боевой пропуск Сезон 4' },
      { d: 4, type: 'income', cat: 'skins', item: 'Скин "Кибер-Клинок"', party: 'FrostByte', srv: 'Laconio Anarchy PvP', method: 'Карта РФ', status: 'completed', amount: 890, note: 'Модель оружия для PvP-арены' },
      { d: 4, type: 'income', cat: 'access', item: 'Разбан', party: 'DuskBlade', srv: 'Laconio Anarchy PvP', method: 'Crypto (USDT)', status: 'pending', amount: 1200, note: 'Ожидает подтверждения транзакции в сети TRC20' },
      { d: 5, type: 'expense', cat: 'payroll', item: 'Аванс — ведущий разработчик', party: 'Иван Морозов', srv: 'Laconio Paxmain', method: 'Расчётный счёт', status: 'completed', amount: 28000, note: 'Разработка ядра Factories v2 и оптимизация MSPT' },
      { d: 5, type: 'income', cat: 'customization', item: 'Аура Неона', party: 'MistyRaven', srv: 'Laconio Mini-Games', method: 'ЮKassa / СБП', status: 'completed', amount: 790, note: 'Частицы в лобби Mini-Games' },
      { d: 6, type: 'income', cat: 'subscriptions', item: 'VIP Pass', party: 'SolarisGG', srv: 'Laconio Paxmain', method: 'Stripe / Visa', status: 'completed', amount: 1490, note: 'Месячный VIP-пакет' },
      { d: 6, type: 'income', cat: 'skins', item: 'Пак брони "Обсидиан"', party: 'ObsidianKing', srv: 'Laconio Anarchy PvP', method: 'Карта РФ', status: 'completed', amount: 1890, note: 'Полный сет кастомной брони' },

      // 8..30 days
      { d: 8, type: 'expense', cat: 'hosting', item: 'DDoS-защита TCPShield Enterprise', party: 'TCPShield Inc.', srv: 'Общая инфраструктура', method: 'Корп. карта', status: 'completed', amount: 9200, note: 'L7-фильтрация трафика Minecraft прокси' },
      { d: 9, type: 'income', cat: 'subscriptions', item: 'Подписка Laconio+ (30д)', party: 'Kira_Craft', srv: 'Laconio Paxmain', method: 'ЮKassa / СБП', status: 'completed', amount: 690, note: 'Продление подписки' },
      { d: 10, type: 'income', cat: 'customization', item: 'Кастомный префикс', party: 'PixelMonk', srv: 'Laconio Mini-Games', method: 'ЮKassa / СБП', status: 'completed', amount: 490, note: 'Градиентный тег в чате' },
      { d: 11, type: 'income', cat: 'skins', item: 'Скин "Дракон Пустоты"', party: 'ShadowVortex', srv: 'Laconio Paxmain', method: 'ЮKassa / СБП', status: 'completed', amount: 1590, note: 'Коллекционный сет оружия' },
      { d: 12, type: 'expense', cat: 'payroll', item: 'Выплата — механики и MCP-мост', party: 'Сергей Крылов', srv: 'Laconio Paxmain', method: 'Крипта / Перевод', status: 'completed', amount: 24500, note: 'Интеграция плагинов и телеметрия' },
      { d: 12, type: 'income', cat: 'access', item: 'Доступ к Beta', party: 'RiftWalker', srv: 'Laconio Paxmain', method: 'Карта РФ', status: 'completed', amount: 590, note: 'Закрытый тест биома Цитадель' },
      { d: 13, type: 'income', cat: 'currency', item: 'Пакет 1 000 Лаконов', party: 'NeonFox', srv: 'Laconio Mini-Games', method: 'ЮKassa / СБП', status: 'completed', amount: 500, note: 'Пополнение внутриигрового кошелька' },
      { d: 14, type: 'income', cat: 'subscriptions', item: 'Season Pass S4', party: 'Valkyrie_99', srv: 'Laconio Paxmain', method: 'Stripe / Visa', status: 'completed', amount: 1190, note: 'Активация сезонных наград' },
      { d: 15, type: 'expense', cat: 'procurement', item: 'YouTube-интеграция (KraftPlay)', party: 'ИП Ковалёв / KraftPlay', srv: 'Laconio Anarchy PvP', method: 'Расчётный счёт', status: 'completed', amount: 18500, note: 'Ролик + закреплённый комментарий на 140k просмотров' },
      { d: 16, type: 'income', cat: 'skins', item: 'Скин "Кибер-Клинок"', party: 'NordicWolf', srv: 'Laconio Anarchy PvP', method: 'ЮKassa / СБП', status: 'refunded', amount: 890, note: 'Возврат по обращению в тикет #TK-418 (дубль оплаты)' },
      { d: 17, type: 'income', cat: 'subscriptions', item: 'VIP Pass', party: 'IronBastian', srv: 'Laconio Paxmain', method: 'Карта РФ', status: 'completed', amount: 1490, note: 'Привилегия на 30 дней' },
      { d: 18, type: 'expense', cat: 'payroll', item: 'Выплата — левел-дизайн и ивенты', party: 'Алина Белова', srv: 'Laconio Paxmain', method: 'Расчётный счёт', status: 'completed', amount: 19000, note: 'Сборка ивента «Осада Цитадели»' },
      { d: 19, type: 'income', cat: 'customization', item: 'Крылья Эфира', party: 'LumaStar', srv: 'Laconio Mini-Games', method: 'ЮKassa / СБП', status: 'completed', amount: 1290, note: 'Покупка в магазине косметики' },
      { d: 20, type: 'expense', cat: 'hosting', item: 'OVH Game VPS (Anarchy + Mini-Games)', party: 'OVHcloud SAS', srv: 'Laconio Anarchy PvP', method: 'Корп. карта', status: 'completed', amount: 11200, note: 'Два игровых узла EU-Central' },
      { d: 21, type: 'income', cat: 'subscriptions', item: 'Подписка Laconio+ (30д)', party: 'AetherDrifter', srv: 'Laconio Paxmain', method: 'ЮKassa / СБП', status: 'completed', amount: 690, note: 'Оформление на 1 месяц' },
      { d: 22, type: 'expense', cat: 'tools', item: 'Хостинг Discord/TG ботов + BetterStack', party: 'Timeweb Cloud', srv: 'Общая инфраструктура', method: 'Карта РФ', status: 'completed', amount: 3450, note: 'Нода тикет-бота, вебхуки и аптайм-мониторинг' },
      { d: 23, type: 'income', cat: 'skins', item: 'Пак брони "Обсидиан"', party: 'ShadowVortex', srv: 'Laconio Paxmain', method: 'ЮKassa / СБП', status: 'completed', amount: 1890, note: 'Лимитированный сет брони' },
      { d: 24, type: 'income', cat: 'access', item: 'Проходка: Приватный мир', party: 'LumaStar', srv: 'Laconio Paxmain', method: 'Stripe / Visa', status: 'completed', amount: 990, note: 'Вход в приватный RPG-мир' },
      { d: 25, type: 'expense', cat: 'payroll', item: 'Премия модерации (2 сотрудника)', party: 'Максим Громов / Елена Тихонова', srv: 'Общая инфраструктура', method: 'Крипта / Перевод', status: 'completed', amount: 14000, note: 'Закрытие 320+ тикетов и дежурство на ивентах' },
      { d: 26, type: 'income', cat: 'currency', item: 'Пакет 5 000 Лаконов', party: 'ObsidianKing', srv: 'Laconio Anarchy PvP', method: 'Crypto (USDT)', status: 'completed', amount: 2190, note: 'Внутриигровая валюта' },
      { d: 27, type: 'income', cat: 'subscriptions', item: 'MVP Eternal', party: 'SolarisGG', srv: 'Laconio Paxmain', method: 'Stripe / Visa', status: 'completed', amount: 4990, note: 'Постоянный статус MVP' },
      { d: 28, type: 'expense', cat: 'tools', item: 'Платёжные комиссии эквайринга', party: 'ЮKassa / Stripe Fees', srv: 'Общая инфраструктура', method: 'Расчётный счёт', status: 'completed', amount: 4120, note: 'Агрегированная комиссия 3.1% за месяц' },
      { d: 29, type: 'income', cat: 'customization', item: 'Аура Неона', party: 'Kira_Craft', srv: 'Laconio Paxmain', method: 'ЮKassa / СБП', status: 'completed', amount: 790, note: 'Эффект ауры' },

      // 31..60 days
      { d: 31, type: 'income', cat: 'subscriptions', item: 'Подписка Laconio+ (30д)', party: 'ShadowVortex', srv: 'Laconio Paxmain', method: 'ЮKassa / СБП', status: 'completed', amount: 690, note: 'Прошлый биллинговый период' },
      { d: 33, type: 'expense', cat: 'hosting', item: 'Hetzner AX102 Dedicated (прошлый мес)', party: 'Hetzner Online GmbH', srv: 'Laconio Paxmain', method: 'Корп. карта', status: 'completed', amount: 14600, note: 'Ежемесячная аренда ноды' },
      { d: 35, type: 'income', cat: 'skins', item: 'Скин "Дракон Пустоты"', party: 'Valkyrie_99', srv: 'Laconio Paxmain', method: 'Карта РФ', status: 'completed', amount: 1590, note: 'Покупка со скидкой 0%' },
      { d: 37, type: 'expense', cat: 'procurement', item: 'Заказ 3D-моделей Blockbench (пак скинов)', party: '3D-художник ArtVoxel', srv: 'Laconio Paxmain', method: 'Крипта / Перевод', status: 'completed', amount: 12500, note: 'Модели «Дракон Пустоты» и «Крылья Эфира»' },
      { d: 39, type: 'income', cat: 'subscriptions', item: 'VIP Pass', party: 'NordicWolf', srv: 'Laconio Anarchy PvP', method: 'ЮKassa / СБП', status: 'completed', amount: 1490, note: 'VIP-доступ на Anarchy PvP' },
      { d: 41, type: 'income', cat: 'access', item: 'Проходка: Приватный мир', party: 'FrostByte', srv: 'Laconio Paxmain', method: 'Карта РФ', status: 'completed', amount: 990, note: 'Открытие приватного мира' },
      { d: 43, type: 'expense', cat: 'payroll', item: 'Выплата — куратор экономики', party: 'Дмитрий Соколов', srv: 'Общая инфраструктура', method: 'Расчётный счёт', status: 'completed', amount: 22000, note: 'Баланс донат-витрины и сезонных пропусков' },
      { d: 45, type: 'income', cat: 'subscriptions', item: 'Season Pass S4', party: 'MistyRaven', srv: 'Laconio Mini-Games', method: 'ЮKassa / СБП', status: 'completed', amount: 1190, note: 'Ранний доступ к Season Pass' },
      { d: 47, type: 'expense', cat: 'tools', item: 'Figma Pro + GitHub Team + Cloudflare', party: 'SaaS Subscriptions', srv: 'Общая инфраструктура', method: 'Корп. карта', status: 'completed', amount: 5100, note: 'Дизайн-система, CI/CD и DNS-прокси' },
      { d: 49, type: 'income', cat: 'currency', item: 'Пакет 1 000 Лаконов', party: 'PixelMonk', srv: 'Laconio Mini-Games', method: 'ЮKassa / СБП', status: 'completed', amount: 500, note: 'Покупка игровой валюты' },
      { d: 52, type: 'income', cat: 'customization', item: 'Кастомный префикс', party: 'RiftWalker', srv: 'Laconio Paxmain', method: 'Карта РФ', status: 'completed', amount: 490, note: 'Префикс в таб-листе' },
      { d: 55, type: 'expense', cat: 'hosting', item: 'Backblaze S3 Бэкапы + Домены .ru/.net', party: 'Backblaze / Reg.ru', srv: 'Общая инфраструктура', method: 'Корп. карта', status: 'completed', amount: 2950, note: 'Ежедневные снапшоты миров (1.4 ТБ)' },
      { d: 58, type: 'income', cat: 'skins', item: 'Скин "Кибер-Клинок"', party: 'IronBastian', srv: 'Laconio Anarchy PvP', method: 'ЮKassa / СБП', status: 'completed', amount: 890, note: 'Оружейный скин' },

      // 61..88 days
      { d: 63, type: 'expense', cat: 'payroll', item: 'Оплата билдер-студии (спавн S4)', party: 'CraftGuild Studio', srv: 'Laconio Mini-Games', method: 'Крипта / Перевод', status: 'completed', amount: 16500, note: 'Новый хаб Mini-Games и 3 арены' },
      { d: 66, type: 'income', cat: 'subscriptions', item: 'MVP Eternal', party: 'ShadowVortex', srv: 'Laconio Paxmain', method: 'Stripe / Visa', status: 'completed', amount: 4990, note: 'Покупка вечного статуса' },
      { d: 70, type: 'income', cat: 'access', item: 'Разбан', party: 'NeonFox', srv: 'Laconio Anarchy PvP', method: 'Карта РФ', status: 'refunded', amount: 1200, note: 'Амнистия — возврат средств после апелляции' },
      { d: 74, type: 'expense', cat: 'procurement', item: 'Telegram Ads + Лицензии плагинов', party: 'TG Ads / Polymart', srv: 'Общая инфраструктура', method: 'Корп. карта', status: 'completed', amount: 11400, note: 'Трафик на запуск сезона + ModelEngine' },
      { d: 78, type: 'income', cat: 'subscriptions', item: 'VIP Pass', party: 'Kira_Craft', srv: 'Laconio Paxmain', method: 'ЮKassa / СБП', status: 'completed', amount: 1490, note: 'Первая подписка игрока' },
      { d: 82, type: 'income', cat: 'customization', item: 'Крылья Эфира', party: 'SolarisGG', srv: 'Laconio Paxmain', method: 'Stripe / Visa', status: 'completed', amount: 1290, note: 'Косметический предмет' },
      { d: 85, type: 'expense', cat: 'hosting', item: 'Hetzner AX102 + TCPShield (2 мес назад)', party: 'Hetzner / TCPShield', srv: 'Общая инфраструктура', method: 'Корп. карта', status: 'completed', amount: 23400, note: 'Базовая инфраструктура проекта' },
      { d: 87, type: 'income', cat: 'access', item: 'Доступ к Beta', party: 'ObsidianKing', srv: 'Laconio Paxmain', method: 'Crypto (USDT)', status: 'pending', amount: 590, note: 'Тестовый инвойс — проверка шлюза' },

      // 96..345 days (historical yearly trend across months 4..12 ago)
      { d: 98, type: 'income', cat: 'subscriptions', item: 'VIP Pass', party: 'ShadowVortex', srv: 'Laconio Paxmain', method: 'ЮKassa / СБП', status: 'completed', amount: 1490, note: 'Продление квартального статуса' },
      { d: 112, type: 'expense', cat: 'hosting', item: 'Hetzner AX102 + OVH Game VPS', party: 'Hetzner / OVH', srv: 'Общая инфраструктура', method: 'Корп. карта', status: 'completed', amount: 25600, note: 'Выделенные ноды за 4-й месяц' },
      { d: 124, type: 'income', cat: 'skins', item: 'Пак брони "Обсидиан"', party: 'ObsidianKing', srv: 'Laconio Anarchy PvP', method: 'Карта РФ', status: 'completed', amount: 1890, note: 'Сезонная распродажа' },
      { d: 142, type: 'expense', cat: 'payroll', item: 'Выплата — разработка и баланс', party: 'Иван Морозов', srv: 'Laconio Paxmain', method: 'Расчётный счёт', status: 'completed', amount: 31000, note: 'Обновление кланов и экономики' },
      { d: 158, type: 'income', cat: 'subscriptions', item: 'MVP Eternal', party: 'Valkyrie_99', srv: 'Laconio Paxmain', method: 'Stripe / Visa', status: 'completed', amount: 4990, note: 'Долгосрочный статус игрока' },
      { d: 176, type: 'income', cat: 'currency', item: 'Пакет 5 000 Лаконов', party: 'SolarisGG', srv: 'Laconio Anarchy PvP', method: 'Crypto (USDT)', status: 'completed', amount: 2190, note: 'Пополнение перед вайпом' },
      { d: 194, type: 'expense', cat: 'procurement', item: 'Рекламная кампания (YouTube / TG)', party: 'Creator Network', srv: 'Общая инфраструктура', method: 'Расчётный счёт', status: 'completed', amount: 19800, note: 'Привлечение аудитории на релиз' },
      { d: 214, type: 'income', cat: 'subscriptions', item: 'Season Pass S4', party: 'Kira_Craft', srv: 'Laconio Mini-Games', method: 'ЮKassa / СБП', status: 'completed', amount: 1190, note: 'Пропуск мини-игр' },
      { d: 232, type: 'expense', cat: 'hosting', item: 'Инфраструктура и DDoS-защита', party: 'Hetzner / TCPShield', srv: 'Общая инфраструктура', method: 'Корп. карта', status: 'completed', amount: 22900, note: 'Плановый счёт за серверы' },
      { d: 256, type: 'income', cat: 'customization', item: 'Крылья Эфира', party: 'AetherDrifter', srv: 'Laconio Paxmain', method: 'ЮKassa / СБП', status: 'completed', amount: 1290, note: 'Коллекционная косметика' },
      { d: 278, type: 'expense', cat: 'payroll', item: 'Выплата команде и модерации', party: 'Команда Laconio', srv: 'Общая инфраструктура', method: 'Расчётный счёт', status: 'completed', amount: 27500, note: 'Поддержка серверов и тикетов' },
      { d: 298, type: 'income', cat: 'skins', item: 'Скин "Дракон Пустоты"', party: 'NordicWolf', srv: 'Laconio Paxmain', method: 'Карта РФ', status: 'completed', amount: 1590, note: 'Лимитированный релиз скина' },
      { d: 318, type: 'expense', cat: 'tools', item: 'SaaS, API и резервные копии', party: 'OpenRouter / Backblaze', srv: 'Общая инфраструктура', method: 'Корп. карта', status: 'completed', amount: 8900, note: 'Годовая подписка и облачные бэкапы' },
      { d: 339, type: 'income', cat: 'subscriptions', item: 'MVP Eternal', party: 'IronBastian', srv: 'Laconio Paxmain', method: 'Stripe / Visa', status: 'completed', amount: 4990, note: 'Ранний основатель сезона' }
    ];

    return raw.map((r, idx) => ({
      id: `FIN-${String(1040 + idx).padStart(4, '0')}`,
      date: daysAgoIso(r.d),
      type: r.type,
      category: r.cat,
      item: r.item,
      counterparty: r.party,
      server: r.srv,
      serverId: inferServerId(r.srv),
      serverName: r.srv,
      method: r.method,
      status: r.status,
      amount: r.amount,
      note: r.note || ''
    }));
  }

  // =========================================================================
  // Server Identity Resolution & Dynamic Server List (v0.22.0)
  // =========================================================================

  function getWorkspaceServers() {
    let liveCtx = null;
    if (window.LaconioApp && typeof window.LaconioApp.getContext === 'function') {
      try {
        liveCtx = window.LaconioApp.getContext() || null;
      } catch (_) {
        liveCtx = null;
      }
    }
    const ctx = liveCtx || S.ctx || {};
    const raw =
      (Array.isArray(ctx.servers) && ctx.servers.length ? ctx.servers : null) ||
      (ctx.state && Array.isArray(ctx.state.servers) && ctx.state.servers.length ? ctx.state.servers : null) ||
      (S.ctx && Array.isArray(S.ctx.servers) && S.ctx.servers.length ? S.ctx.servers : null) ||
      (S.ctx && S.ctx.state && Array.isArray(S.ctx.state.servers) && S.ctx.state.servers.length ? S.ctx.state.servers : null) ||
      [];
    return raw
      .filter((sv) => sv && (sv.id || sv.name || sv.shortName))
      .map((sv) => ({
        id: String(sv.id || '').trim(),
        name: String(sv.name || sv.shortName || sv.id || '').trim(),
        shortName: String(sv.shortName || sv.name || sv.id || '').trim()
      }));
  }

  function inferServerId(serverNameOrId) {
    const val = String(serverNameOrId || '').trim();
    if (!val || val === 'all' || val === 'Общая инфраструктура') return '';
    if (KNOWN_SERVER_ALIASES[val]) return val;

    const ws = getWorkspaceServers();
    for (let i = 0; i < ws.length; i++) {
      if (ws[i].id === val || ws[i].name === val || ws[i].shortName === val) {
        return ws[i].id;
      }
    }

    const knownKeys = Object.keys(KNOWN_SERVER_ALIASES);
    for (let i = 0; i < knownKeys.length; i++) {
      const k = knownKeys[i];
      if (KNOWN_SERVER_ALIASES[k].indexOf(val) >= 0) return k;
    }
    return '';
  }

  function resolveServerDisplayName(serverId, preferredName) {
    if (preferredName && String(preferredName).trim()) return String(preferredName).trim();
    const sid = String(serverId || '').trim();
    if (!sid) return '';
    const ws = getWorkspaceServers();
    const hit = ws.find((sv) => sv.id === sid);
    if (hit) return hit.shortName || hit.name || sid;
    if (KNOWN_SERVER_ALIASES[sid] && KNOWN_SERVER_ALIASES[sid][1]) {
      return KNOWN_SERVER_ALIASES[sid][1];
    }
    return sid;
  }

  function buildServerAliasSet(serverIdOrName) {
    const target = String(serverIdOrName || '').trim();
    const set = new Set();
    if (!target) return set;
    set.add(target);

    const resolvedId = inferServerId(target);
    if (resolvedId) set.add(resolvedId);

    const lookupId = KNOWN_SERVER_ALIASES[target] ? target : resolvedId;
    if (lookupId && KNOWN_SERVER_ALIASES[lookupId]) {
      KNOWN_SERVER_ALIASES[lookupId].forEach((a) => set.add(a));
    }

    const ws = getWorkspaceServers();
    ws.forEach((sv) => {
      if (sv.id === target || sv.name === target || sv.shortName === target || (resolvedId && sv.id === resolvedId)) {
        if (sv.id) set.add(sv.id);
        if (sv.name) set.add(sv.name);
        if (sv.shortName) set.add(sv.shortName);
      }
    });

    return set;
  }

  function matchesServer(tx, serverIdOrName) {
    if (!tx || typeof tx !== 'object') return false;
    const target = String(serverIdOrName || '').trim();
    if (!target) return false;

    const txId = String(tx.serverId || '').trim();
    if (txId) {
      if (txId === target) return true;
      // Allow UI filter by display name to match transactions tagged with that server's ID,
      // while preventing cross-matching between two distinct serverIds.
      const isTargetKnownServerId =
        Boolean(KNOWN_SERVER_ALIASES[target]) ||
        getWorkspaceServers().some((sv) => sv.id === target) ||
        /^srv[-_]/i.test(target);
      if (isTargetKnownServerId) return false;
      const inferred = inferServerId(target);
      if (inferred && inferred === txId) return true;
      const txLabel = String(tx.server || tx.serverName || '').trim();
      return Boolean(txLabel && txLabel === target);
    }

    const aliasSet = buildServerAliasSet(target);
    const txSrv = String(tx.server || tx.serverName || '').trim();
    return Boolean(txSrv && aliasSet.has(txSrv));
  }

  function getAvailableServers(includeAll) {
    const list = [];
    const seen = new Set();
    const add = (id, name, short) => {
      const k = String(id || '').trim();
      if (!k || seen.has(k)) return;
      seen.add(k);
      list.push({ id: k, name: name || k, short: short || name || k });
    };

    if (includeAll) add('all', 'Все серверы', 'Все');

    const ws = getWorkspaceServers();
    if (ws.length) {
      ws.forEach((sv) => {
        const label = sv.shortName || sv.name || sv.id;
        add(label, label, label);
      });
    } else {
      SERVERS.forEach((sv) => {
        if (sv.id !== 'all' && sv.id !== 'Общая инфраструктура') {
          add(sv.id, sv.name, sv.short);
        }
      });
    }

    if (Array.isArray(S.transactions)) {
      S.transactions.forEach((tx) => {
        const lbl = tx && String(tx.server || tx.serverName || '').trim();
        if (lbl && lbl !== 'Общая инфраструктура') add(lbl, lbl, lbl);
      });
    }

    add('Общая инфраструктура', 'Общая инфраструктура', 'Инфра');
    return list;
  }

  // =========================================================================
  // Persistent State & RBAC Storage
  // =========================================================================

  let lastSavedTxJson = null;
  let txStorageDirty = false;
  let lastSavedPermsJson = null;
  let permsStorageDirty = false;

  function loadTransactions() {
    try {
      const raw = localStorage.getItem(STORAGE_TX_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          lastSavedTxJson = raw;
          txStorageDirty = false;
          return parsed;
        }
      }
    } catch (_) {}
    const seeded = buildSeedTransactions();
    saveTransactions(seeded);
    return seeded;
  }

  function saveTransactions(list) {
    try {
      const json = JSON.stringify(list);
      localStorage.setItem(STORAGE_TX_KEY, json);
      lastSavedTxJson = json;
      txStorageDirty = false;
    } catch (_) {
      txStorageDirty = true;
    }
  }

  function syncLatestTransactions() {
    if (!Array.isArray(S.transactions)) {
      S.transactions = loadTransactions();
      return S.transactions;
    }
    if (txStorageDirty) return S.transactions;
    try {
      const raw = localStorage.getItem(STORAGE_TX_KEY);
      if (raw !== null && raw !== lastSavedTxJson) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          S.transactions = parsed;
          lastSavedTxJson = raw;
        }
      }
    } catch (_) {}
    return S.transactions;
  }

  function buildDefaultPermsStore() {
    return {
      roles: clone(DEFAULT_ROLES),
      memberOverrides: {} // { [memberId]: { roleId, customPerms: null | {...} } }
    };
  }

  function loadPermsStore() {
    try {
      const raw = localStorage.getItem(STORAGE_PERMS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.roles) && parsed.roles.length > 0) {
          lastSavedPermsJson = raw;
          permsStorageDirty = false;
          return {
            roles: parsed.roles,
            memberOverrides: parsed.memberOverrides || {}
          };
        }
      }
    } catch (_) {}
    const def = buildDefaultPermsStore();
    savePermsStore(def);
    return def;
  }

  function savePermsStore(store) {
    try {
      const json = JSON.stringify(store);
      localStorage.setItem(STORAGE_PERMS_KEY, json);
      lastSavedPermsJson = json;
      permsStorageDirty = false;
    } catch (_) {
      permsStorageDirty = true;
    }
  }

  function syncLatestPermsStore() {
    if (!S.permsStore || !Array.isArray(S.permsStore.roles)) {
      S.permsStore = loadPermsStore();
      return S.permsStore;
    }
    if (permsStorageDirty) return S.permsStore;
    try {
      const raw = localStorage.getItem(STORAGE_PERMS_KEY);
      if (raw && raw !== lastSavedPermsJson) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.roles) && parsed.roles.length > 0) {
          S.permsStore = {
            roles: parsed.roles,
            memberOverrides: parsed.memberOverrides || {}
          };
          lastSavedPermsJson = raw;
        }
      }
    } catch (_) {}
    return S.permsStore;
  }

  function loadUiPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_UI_KEY);
      if (raw) return JSON.parse(raw) || {};
    } catch (_) {}
    return {};
  }

  function saveUiPrefs(partial) {
    try {
      const prev = loadUiPrefs();
      localStorage.setItem(STORAGE_UI_KEY, JSON.stringify(Object.assign({}, prev, partial)));
    } catch (_) {}
  }

  // =========================================================================
  // Module Runtime State
  // =========================================================================

  const uiPrefs = loadUiPrefs();

  const CHART_MODES = ['bars', 'line', 'diverging', 'baseline', 'cumulative'];

  const PERIOD_PRESETS = [
    { id: '7d', label: '7д', title: 'Неделя (7 дней)' },
    { id: '14d', label: '14д', title: '2 недели (14 дней)' },
    { id: '30d', label: '30д', title: 'Месяц (30 дней)' },
    { id: '90d', label: '90д', title: 'Квартал (90 дней)' },
    { id: '1y', label: '1г', title: 'Год (365 дней)' },
    { id: 'all', label: 'Всё', title: 'Вся статистика' },
    { id: 'custom', label: 'Свой', title: 'Произвольный диапазон дат' }
  ];
  const VALID_PERIODS = PERIOD_PRESETS.map((p) => p.id);

  const CHART_GRANULARITIES = [
    { id: 'auto', label: 'Авто', title: 'Автоматический шаг под выбранный период' },
    { id: 'day', label: 'Дни', title: 'Разбивка по дням' },
    { id: 'week', label: 'Недели', title: 'Разбивка по неделям' },
    { id: 'month', label: 'Месяцы', title: 'Разбивка по месяцам' }
  ];
  const VALID_GRANULARITIES = CHART_GRANULARITIES.map((g) => g.id);

  const S = {
    container: null,
    ctx: null,
    transactions: [],
    permsStore: null,

    // Global toolbar filters
    period: VALID_PERIODS.includes(uiPrefs.period) ? uiPrefs.period : '30d', // '7d' | '14d' | '30d' | '90d' | '1y' | 'all' | 'custom'
    dateFrom: uiPrefs.dateFrom || daysAgoIso(30),
    dateTo: uiPrefs.dateTo || daysAgoIso(0),
    server: uiPrefs.server || 'all',
    currency: uiPrefs.currency || 'RUB',
    activeRoleId: uiPrefs.activeRoleId || 'owner', // 'owner' | 'financier' | ... | 'member:<id>'

    // Cashflow chart view state
    chartMode: CHART_MODES.includes(uiPrefs.chartMode) ? uiPrefs.chartMode : 'bars',
    chartGranularity: VALID_GRANULARITIES.includes(uiPrefs.chartGranularity) ? uiPrefs.chartGranularity : 'auto',
    chartSeries: Object.assign(
      { income: true, expense: true, net: true },
      uiPrefs.chartSeries && typeof uiPrefs.chartSeries === 'object' ? uiPrefs.chartSeries : {}
    ),
    chartMeasuredWidth: 0,
    chartResizeObserver: null,
    lastChartBuckets: [],
    lastChartMeta: null,

    // Navigation & folder sub-state
    folder: 'overview', // 'overview' | 'ledger' | 'catalog' | 'players' | 'dates' | 'expenses' | 'permissions' | 'custom-doc'
    activeDocId: uiPrefs.activeDocId || null,
    exportMenuOpen: false,

    // Ledger state
    ledgerSearch: '',
    ledgerFilter: 'all', // 'all' | 'income' | 'expense' | categoryId
    ledgerSkuFilter: '',
    ledgerSortKey: 'date',
    ledgerSortDir: 'desc',

    // Catalog SKU state
    catalogTab: 'all', // 'all' | income categoryId
    catalogSortKey: 'revenue',
    catalogSortDir: 'desc',
    selectedSku: '',

    // Players state
    playerSearch: '',
    playerSortKey: 'ltv',
    playerSortDir: 'desc',
    selectedPlayer: '',

    // Dates state
    dateGroupMode: 'day', // 'day' | 'month'
    expandedDates: {},

    // Expenses state
    expenseTab: 'all', // 'all' | 'payroll' | 'hosting' | 'tools' | 'procurement'
    expenseSearch: '',

    // Permissions UI state
    newRoleName: '',
    newRoleTemplate: 'viewer',
    selectedMemberToAdd: '',

    // Modals / Drawers
    drawerTxId: null,
    modalMode: null, // null | 'create' | 'edit'
    modalTxId: null,
    modalFormType: 'income',

    // Listeners cleanup
    boundKeydown: null,
    boundDocClick: null
  };

  S.transactions = loadTransactions();
  S.permsStore = loadPermsStore();

  // =========================================================================
  // Role & Permission Resolution
  // =========================================================================

  function mapExternalRoleId(rawRoleId) {
    const map = {
      owner: 'owner',
      partner: 'financier',
      admin: 'admin',
      coder: 'developer',
      developer: 'developer',
      moderator: 'moderator',
      designer: 'viewer',
      viewer: 'viewer',
      financier: 'financier'
    };
    return map[rawRoleId] || rawRoleId || 'owner';
  }

  function getStaffMembers() {
    const ctx = S.ctx || {};
    const raw = Array.isArray(ctx.members) && ctx.members.length
      ? ctx.members
      : (Array.isArray(ctx.users) && ctx.users.length
        ? ctx.users
        : (ctx.state && Array.isArray(ctx.state.users) ? ctx.state.users : []));

    const humans = raw.filter((u) => u && !u.isAI);
    if (!humans.length) return FALLBACK_STAFF;

    return humans.map((u) => ({
      id: u.id,
      name: u.name || u.username || u.id,
      roleId: mapExternalRoleId(u.roleId),
      title: u.title || '',
      color: u.avatarColor || u.color || hashColor(u.name)
    }));
  }

  function getRoleById(roleId) {
    return S.permsStore.roles.find((r) => r.id === roleId) || S.permsStore.roles[0] || DEFAULT_ROLES[0];
  }

  function resolveActiveIdentity() {
    if (String(S.activeRoleId).startsWith('member:')) {
      const mId = S.activeRoleId.slice(7);
      const staff = getStaffMembers();
      const member = staff.find((m) => m.id === mId);
      const ov = S.permsStore.memberOverrides[mId];
      if (member && ov) {
        const baseRole = getRoleById(ov.roleId || member.roleId);
        const perms = Object.assign({}, baseRole.perms, ov.customPerms || {});
        return {
          id: S.activeRoleId,
          isMember: true,
          memberId: mId,
          name: `${member.name} (перс.)`,
          shortName: member.name,
          badge: 'STAFF',
          color: member.color || baseRole.color,
          perms
        };
      }
      S.activeRoleId = 'owner';
    }
    const role = getRoleById(S.activeRoleId);
    return {
      id: role.id,
      isMember: false,
      name: role.name,
      shortName: role.name,
      badge: role.badge || 'ROLE',
      color: role.color || 'var(--cu-purple, #5f55ee)',
      perms: Object.assign({}, role.perms)
    };
  }

  function hasPerm(permId) {
    const id = resolveActiveIdentity();
    if (!id.perms.access && permId !== 'manage_permissions') return false;
    return Boolean(id.perms[permId]);
  }

  function canAccess(ctx) {
    if (ctx) S.ctx = ctx;
    // Check active preview role or ctx role
    const identity = resolveActiveIdentity();
    return Boolean(identity.perms && identity.perms.access);
  }

  // =========================================================================
  // Filtering & Analytics Computation
  // =========================================================================

  function getPeriodBounds() {
    const today = daysAgoIso(0);
    if (S.period === '7d') return { from: daysAgoIso(6), to: today, days: 7 };
    if (S.period === '14d') return { from: daysAgoIso(13), to: today, days: 14 };
    if (S.period === '30d') return { from: daysAgoIso(29), to: today, days: 30 };
    if (S.period === '90d') return { from: daysAgoIso(89), to: today, days: 90 };
    if (S.period === '1y') return { from: daysAgoIso(364), to: today, days: 365 };
    if (S.period === 'custom') {
      let from = S.dateFrom || daysAgoIso(29);
      let to = S.dateTo || today;
      if (from > to) {
        const tmp = from;
        from = to;
        to = tmp;
      }
      const diff = Math.max(1, Math.round((parseIso(to) - parseIso(from)) / 86400000) + 1);
      return { from, to, days: diff };
    }
    return { from: '2000-01-01', to: '2099-12-31', days: 365 };
  }

  function filterTransactions(list, opts) {
    const o = opts || {};
    const bounds = o.bounds || getPeriodBounds();
    const server = o.server !== undefined ? o.server : S.server;

    return list.filter((tx) => {
      if (tx.date < bounds.from || tx.date > bounds.to) return false;
      if (server && server !== 'all' && !matchesServer(tx, server)) return false;
      if (o.respectPerms) {
        if (tx.type === 'income' && !hasPerm('view_revenue')) return false;
        if (tx.type === 'expense' && !hasPerm('view_expenses')) return false;
      }
      return true;
    });
  }

  function getPreviousPeriodBounds() {
    const b = getPeriodBounds();
    if (S.period === 'all') return null;
    const fromDate = parseIso(b.from);
    const prevTo = new Date(fromDate.getTime() - 86400000);
    const prevFrom = new Date(prevTo.getTime() - (b.days - 1) * 86400000);
    return { from: formatIsoDate(prevFrom), to: formatIsoDate(prevTo), days: b.days };
  }

  function computeMetrics(txList) {
    let grossIncome = 0;
    let totalExpense = 0;
    let refundedTotal = 0;
    let completedIncomeCount = 0;
    let mrr = 0;
    const payingPlayers = new Set();

    const subMonthlyFactor = (item) => {
      if (/eternal/i.test(item)) return 0.15; // amortized monthly equivalent
      if (/season/i.test(item)) return 0.34;  // 3-month season pass
      return 1;
    };

    txList.forEach((tx) => {
      if (tx.type === 'income') {
        if (tx.status === 'refunded') {
          refundedTotal += tx.amount;
        } else if (tx.status === 'completed') {
          grossIncome += tx.amount;
          completedIncomeCount += 1;
          if (tx.counterparty) payingPlayers.add(tx.counterparty);
          if (tx.category === 'subscriptions') {
            mrr += Math.round(tx.amount * subMonthlyFactor(tx.item));
          }
        }
      } else if (tx.type === 'expense') {
        if (tx.status !== 'refunded') {
          totalExpense += tx.amount;
        }
      }
    });

    // Normalize MRR to 30-day run-rate across the active period
    const bounds = getPeriodBounds();
    let spanDays = Math.max(1, bounds.days);
    if (S.period === 'all') {
      let minIso = '';
      let maxIso = '';
      txList.forEach((tx) => {
        if (!tx || !tx.date) return;
        const dStr = String(tx.date).slice(0, 10);
        if (!minIso || dStr < minIso) minIso = dStr;
        if (!maxIso || dStr > maxIso) maxIso = dStr;
      });
      if (minIso && maxIso) {
        spanDays = Math.max(30, Math.round((parseIso(maxIso) - parseIso(minIso)) / 86400000) + 1);
      } else {
        spanDays = 30;
      }
    }
    const mrrNormalized = Math.round(mrr * (30 / spanDays));

    const netProfit = grossIncome - totalExpense;
    const marginPct = grossIncome > 0 ? (netProfit / grossIncome) * 100 : 0;
    const avgCheck = completedIncomeCount > 0 ? Math.round(grossIncome / completedIncomeCount) : 0;
    const arppu = payingPlayers.size > 0 ? Math.round(grossIncome / payingPlayers.size) : 0;

    return {
      grossIncome,
      totalExpense,
      netProfit,
      marginPct,
      avgCheck,
      arppu,
      payingPlayersCount: payingPlayers.size,
      completedIncomeCount,
      refundedTotal,
      mrr: mrrNormalized
    };
  }

  function calcDeltaPct(curr, prev) {
    if (!prev || prev === 0) return null;
    return Math.round(((curr - prev) / Math.abs(prev)) * 100);
  }

  function getChartRangeInfo(txList) {
    let from = '';
    let to = '';
    let days = 0;

    if (S.period === 'all') {
      (txList || []).forEach((tx) => {
        if (!tx || !tx.date) return;
        const dStr = String(tx.date).slice(0, 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dStr)) return;
        if (!from || dStr < from) from = dStr;
        if (!to || dStr > to) to = dStr;
      });
      if (!from || !to) {
        return { from: null, to: null, days: 0, granularity: 'month', rangeLabel: '' };
      }
      days = Math.max(1, Math.round((parseIso(to) - parseIso(from)) / 86400000) + 1);
    } else {
      const b = getPeriodBounds();
      from = b.from;
      to = b.to;
      days = Math.max(1, b.days);
    }

    let granularity = VALID_GRANULARITIES.includes(S.chartGranularity) ? S.chartGranularity : 'auto';
    if (granularity === 'auto') {
      granularity = days <= 31 ? 'day' : (days <= 120 ? 'week' : 'month');
    } else if (granularity === 'day' && days > 366) {
      granularity = 'week';
    } else if (granularity === 'week' && days > 1825) {
      granularity = 'month';
    }

    const rangeLabel = from === to
      ? formatDateRu(from)
      : `${formatDateRu(from)} — ${formatDateRu(to)}`;

    return { from, to, days, granularity, rangeLabel };
  }

  function buildTimeBuckets(txList, rangeInfo) {
    const info = rangeInfo || getChartRangeInfo(txList);
    if (!info.from || !info.to) return [];

    const buckets = [];
    const start = parseIso(info.from);
    const end = parseIso(info.to);

    if (info.granularity === 'day') {
      let cur = new Date(start.getTime());
      while (cur <= end) {
        const iso = formatIsoDate(cur);
        buckets.push({
          key: iso,
          label: formatShortDate(iso),
          fullLabel: formatDateRu(iso),
          from: iso,
          to: iso,
          income: 0,
          expense: 0,
          net: 0
        });
        cur = new Date(cur.getTime() + 86400000);
      }
    } else if (info.granularity === 'week') {
      const totalWeeks = Math.ceil(info.days / 7);
      let cur = new Date(start.getTime());
      while (cur <= end) {
        const bEnd = new Date(Math.min(end.getTime(), cur.getTime() + 6 * 86400000));
        const fromIso = formatIsoDate(cur);
        const toIso = formatIsoDate(bEnd);
        buckets.push({
          key: `${fromIso}_${toIso}`,
          label: (totalWeeks <= 7 && fromIso !== toIso)
            ? `${formatShortDate(fromIso)}–${formatShortDate(toIso)}`
            : formatShortDate(fromIso),
          fullLabel: fromIso === toIso
            ? formatDateRu(fromIso)
            : `${formatDateRu(fromIso)} — ${formatDateRu(toIso)}`,
          from: fromIso,
          to: toIso,
          income: 0,
          expense: 0,
          net: 0
        });
        cur = new Date(bEnd.getTime() + 86400000);
      }
    } else {
      const startYm = info.from.slice(0, 7);
      const endYm = info.to.slice(0, 7);
      let [y, m] = startYm.split('-').map(Number);
      const [endY, endM] = endYm.split('-').map(Number);
      while (y < endY || (y === endY && m <= endM)) {
        const ym = `${y}-${String(m).padStart(2, '0')}`;
        const lastDay = new Date(y, m, 0, 12, 0, 0).getDate();
        buckets.push({
          key: ym,
          label: `${RU_MONTHS_SHORT[m - 1]} ${String(y).slice(2)}`,
          fullLabel: formatMonthRu(ym),
          from: `${ym}-01`,
          to: `${ym}-${String(lastDay).padStart(2, '0')}`,
          income: 0,
          expense: 0,
          net: 0
        });
        m += 1;
        if (m > 12) {
          m = 1;
          y += 1;
        }
      }
    }

    (txList || []).forEach((tx) => {
      if (!tx || tx.status === 'refunded') return;
      for (let i = 0; i < buckets.length; i++) {
        const b = buckets[i];
        if (tx.date >= b.from && tx.date <= b.to) {
          if (tx.type === 'income' && tx.status === 'completed') b.income += tx.amount;
          if (tx.type === 'expense') b.expense += tx.amount;
          break;
        }
      }
    });

    buckets.forEach((b) => { b.net = b.income - b.expense; });
    return buckets;
  }

  function buildCategoryBreakdown(txList, type) {
    const defs = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const totals = {};
    defs.forEach((d) => { totals[d.id] = 0; });

    txList.forEach((tx) => {
      if (tx.type !== type || tx.status === 'refunded') return;
      if (type === 'income' && tx.status !== 'completed') return;
      totals[tx.category] = (totals[tx.category] || 0) + tx.amount;
    });

    const sum = Object.values(totals).reduce((a, b) => a + b, 0);
    return defs.map((d) => ({
      id: d.id,
      label: d.label,
      color: d.color,
      amount: totals[d.id] || 0,
      share: sum > 0 ? ((totals[d.id] || 0) / sum) * 100 : 0
    })).sort((a, b) => b.amount - a.amount);
  }

  function buildSkuAnalytics(txList) {
    const map = {};
    const bounds = getPeriodBounds();
    const midDate = formatIsoDate(new Date((parseIso(bounds.from).getTime() + parseIso(bounds.to).getTime()) / 2));

    let totalCatalogRev = 0;

    txList.forEach((tx) => {
      if (tx.type !== 'income' || tx.status !== 'completed') return;
      totalCatalogRev += tx.amount;
      if (!map[tx.item]) {
        map[tx.item] = {
          name: tx.item,
          category: tx.category,
          sales: 0,
          players: new Set(),
          revenue: 0,
          firstHalf: 0,
          secondHalf: 0,
          txs: []
        };
      }
      const row = map[tx.item];
      row.sales += 1;
      row.revenue += tx.amount;
      if (tx.counterparty) row.players.add(tx.counterparty);
      if (tx.date >= midDate) row.secondHalf += tx.amount;
      else row.firstHalf += tx.amount;
      row.txs.push(tx);
    });

    return Object.values(map).map((r) => {
      let trend = 0;
      if (r.firstHalf > 0) trend = Math.round(((r.secondHalf - r.firstHalf) / r.firstHalf) * 100);
      else if (r.secondHalf > 0) trend = 100;
      return {
        name: r.name,
        category: r.category,
        sales: r.sales,
        uniquePlayers: r.players.size,
        revenue: r.revenue,
        share: totalCatalogRev > 0 ? (r.revenue / totalCatalogRev) * 100 : 0,
        avgPrice: r.sales > 0 ? Math.round(r.revenue / r.sales) : 0,
        trend,
        txs: r.txs.sort((a, b) => b.date.localeCompare(a.date))
      };
    });
  }

  function buildPlayerAnalytics(txList) {
    const map = {};

    txList.forEach((tx) => {
      if (tx.type !== 'income') return;
      const nick = tx.counterparty || 'Неизвестный игрок';
      if (!map[nick]) {
        map[nick] = {
          nick,
          servers: {},
          activeSub: null,
          purchases: 0,
          refunds: 0,
          ltv: 0,
          lastPurchase: '',
          subs: new Set(),
          skins: new Set(),
          customization: new Set(),
          access: new Set(),
          txs: []
        };
      }
      const p = map[nick];
      p.txs.push(tx);
      p.servers[tx.server] = (p.servers[tx.server] || 0) + 1;

      if (tx.status === 'refunded') {
        p.refunds += 1;
      } else if (tx.status === 'completed') {
        p.purchases += 1;
        p.ltv += tx.amount;
        if (!p.lastPurchase || tx.date > p.lastPurchase) p.lastPurchase = tx.date;
        if (tx.category === 'subscriptions') {
          p.subs.add(tx.item);
          if (!p.activeSub || /eternal|mvp|vip/i.test(tx.item)) p.activeSub = tx.item;
        }
        if (tx.category === 'skins') p.skins.add(tx.item);
        if (tx.category === 'customization') p.customization.add(tx.item);
        if (tx.category === 'access') p.access.add(tx.item);
      }
    });

    return Object.values(map).map((p) => {
      const mainServer = Object.keys(p.servers).sort((a, b) => p.servers[b] - p.servers[a])[0] || '—';
      const avgCheck = p.purchases > 0 ? Math.round(p.ltv / p.purchases) : 0;

      let segment = { label: 'Новый', badge: 'is-neutral' };
      if (p.refunds > 0 && p.purchases === 0) segment = { label: 'Возврат', badge: 'is-red' };
      else if (p.ltv >= 5000) segment = { label: 'VIP / Кит', badge: 'is-purple' };
      else if (p.purchases >= 2) segment = { label: 'Постоянный', badge: 'is-green' };
      else if (p.activeSub) segment = { label: 'Подписчик', badge: 'is-blue' };

      return {
        nick: p.nick,
        server: mainServer,
        activeSub: p.activeSub || 'Нет',
        purchases: p.purchases,
        refunds: p.refunds,
        ltv: p.ltv,
        avgCheck,
        lastPurchase: p.lastPurchase || (p.txs[0] ? p.txs[0].date : ''),
        segment,
        subs: Array.from(p.subs),
        skins: Array.from(p.skins),
        customization: Array.from(p.customization),
        access: Array.from(p.access),
        txs: p.txs.sort((a, b) => b.date.localeCompare(a.date))
      };
    });
  }

  // =========================================================================
  // Export Helpers (CSV / JSON)
  // =========================================================================

  function triggerDownload(filename, content, mime) {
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

  function exportFiltered(format) {
    if (!hasPerm('export_data')) {
      toast('Недостаточно прав для экспорта отчёта', 'error');
      return;
    }
    const list = filterTransactions(S.transactions, { respectPerms: true });
    const maskPlayers = !hasPerm('view_players');
    const cleanRows = list.map((tx) => ({
      id: tx.id,
      date: tx.date,
      type: tx.type === 'income' ? 'Доход' : 'Расход',
      category: (CATEGORY_MAP[tx.category] && CATEGORY_MAP[tx.category].label) || tx.category,
      item: tx.item,
      counterparty: (tx.type === 'income' && maskPlayers) ? 'Скрыто правами' : tx.counterparty,
      server: tx.server,
      method: tx.method,
      status: (STATUS_META[tx.status] && STATUS_META[tx.status].label) || tx.status,
      amount_rub: tx.type === 'expense' ? -tx.amount : tx.amount,
      note: tx.note
    }));

    const stamp = formatIsoDate(new Date());
    if (format === 'json') {
      triggerDownload(`laconio-finance-${stamp}.json`, JSON.stringify(cleanRows, null, 2), 'application/json;charset=utf-8');
      toast(`Экспортировано ${cleanRows.length} операций (JSON)`, 'success');
      return;
    }

    const headers = ['ID', 'Дата', 'Тип', 'Категория', 'Товар / Назначение', 'Игрок / Контрагент', 'Сервер', 'Метод оплаты', 'Статус', 'Сумма (RUB)', 'Примечание'];
    const csvCell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const lines = [headers.map(csvCell).join(';')].concat(
      cleanRows.map((r) => [
        r.id, r.date, r.type, r.category, r.item, r.counterparty, r.server, r.method, r.status, r.amount_rub, r.note
      ].map(csvCell).join(';'))
    );
    triggerDownload(`laconio-finance-${stamp}.csv`, '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8');
    toast(`Экспортировано ${cleanRows.length} операций (CSV)`, 'success');
  }

  // =========================================================================
  // SVG Charts Renderers (Zero External Libraries, 1:1 Crisp Pixel Geometry)
  // =========================================================================

  const CHART_HEIGHT = 264;

  function computeNiceScale(minVal, maxVal, targetIntervals) {
    const intervals = Math.max(3, targetIntervals || 4);
    let lo = Number.isFinite(minVal) ? minVal : 0;
    let hi = Number.isFinite(maxVal) ? maxVal : 0;

    if (lo === 0 && hi === 0) {
      return { min: 0, max: 1000, step: 250, ticks: [0, 250, 500, 750, 1000] };
    }
    if (lo === hi) {
      if (hi > 0) lo = 0;
      else hi = 0;
    }

    const rawRange = Math.max(1e-6, hi - lo);
    const roughStep = rawRange / intervals;
    const mag = Math.pow(10, Math.floor(Math.log10(roughStep)));
    const norm = roughStep / mag;
    let niceNorm = 1;
    if (norm <= 1) niceNorm = 1;
    else if (norm <= 2) niceNorm = 2;
    else if (norm <= 2.5) niceNorm = 2.5;
    else if (norm <= 5) niceNorm = 5;
    else niceNorm = 10;

    const step = niceNorm * mag;
    const niceMin = Math.floor(lo / step) * step;
    const niceMax = Math.ceil(hi / step) * step;

    const ticks = [];
    const count = Math.min(12, Math.max(1, Math.round((niceMax - niceMin) / step)));
    for (let i = 0; i <= count; i++) {
      const v = niceMin + i * step;
      ticks.push(Math.abs(v) < step * 1e-6 ? 0 : Math.round(v * 100) / 100);
    }

    return { min: niceMin, max: niceMax, step, ticks };
  }

  function formatAxisMoney(rubAmount, currencyCode, scaleMaxAbs) {
    const cur = CURRENCIES[currencyCode] || CURRENCIES.RUB;
    const raw = Number(rubAmount || 0) * cur.rate;
    const refAbs = Math.abs(Number(scaleMaxAbs || 0) * cur.rate);
    const sign = raw < -1e-6 ? '−' : '';
    const abs = Math.abs(raw);

    const wrap = (numStr) => (cur.code === 'USD' || cur.code === 'EUR')
      ? `${sign}${cur.symbol}${numStr}`
      : `${sign}${numStr} ${cur.symbol}`;

    if (abs < 1e-6) {
      return cur.code === 'USD' || cur.code === 'EUR' ? `${cur.symbol}0` : `0 ${cur.symbol}`;
    }

    if (refAbs >= 1000000) {
      const m = abs / 1000000;
      const str = (Math.abs(m - Math.round(m)) < 0.05) ? String(Math.round(m)) : m.toFixed(1).replace(/\.0$/, '');
      return wrap(`${str}M`);
    }

    if (refAbs >= 10000) {
      const k = abs / 1000;
      const str = (Math.abs(k - Math.round(k)) < 0.05) ? String(Math.round(k)) : k.toFixed(1).replace(/\.0$/, '');
      return wrap(`${str}k`);
    }

    if (cur.code === 'USD' || cur.code === 'EUR') {
      const decimals = refAbs < 20 ? 1 : 0;
      return wrap(abs.toLocaleString('ru-RU', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
    }

    return wrap(Math.round(abs).toLocaleString('ru-RU'));
  }

  function buildMonotonePath(points) {
    if (!points || !points.length) return '';
    if (points.length === 1) {
      return `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
    }
    if (points.length === 2) {
      return `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)} L${points[1].x.toFixed(1)},${points[1].y.toFixed(1)}`;
    }

    const n = points.length;
    const dx = new Array(n - 1);
    const dy = new Array(n - 1);
    const m = new Array(n - 1);
    for (let i = 0; i < n - 1; i++) {
      dx[i] = points[i + 1].x - points[i].x;
      dy[i] = points[i + 1].y - points[i].y;
      m[i] = dx[i] !== 0 ? dy[i] / dx[i] : 0;
    }

    const tangents = new Array(n);
    tangents[0] = m[0];
    tangents[n - 1] = m[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (m[i - 1] * m[i] <= 0) tangents[i] = 0;
      else tangents[i] = (m[i - 1] + m[i]) / 2;
    }

    for (let i = 0; i < n - 1; i++) {
      if (Math.abs(m[i]) < 1e-9) {
        tangents[i] = 0;
        tangents[i + 1] = 0;
      } else {
        const a = tangents[i] / m[i];
        const b = tangents[i + 1] / m[i];
        const s = a * a + b * b;
        if (s > 9) {
          const t = 3 / Math.sqrt(s);
          tangents[i] = t * a * m[i];
          tangents[i + 1] = t * b * m[i];
        }
      }
    }

    let d = `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
    for (let i = 0; i < n - 1; i++) {
      const h = dx[i] / 3;
      const cp1x = points[i].x + h;
      const cp1y = points[i].y + tangents[i] * h;
      const cp2x = points[i + 1].x - h;
      const cp2y = points[i + 1].y - tangents[i + 1] * h;
      d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${points[i + 1].x.toFixed(1)},${points[i + 1].y.toFixed(1)}`;
    }
    return d;
  }

  function roundedBarPath(x, y, w, h, rTop, rBottom) {
    if (h <= 0.2 || w <= 0.2) return '';
    const rt = Math.max(0, Math.min(rTop || 0, w / 2, h / 2));
    const rb = Math.max(0, Math.min(rBottom || 0, w / 2, h / 2));
    const x1 = x + w;
    const y1 = y + h;
    return [
      `M${(x + rt).toFixed(1)},${y.toFixed(1)}`,
      `H${(x1 - rt).toFixed(1)}`,
      rt > 0 ? `Q${x1.toFixed(1)},${y.toFixed(1)} ${x1.toFixed(1)},${(y + rt).toFixed(1)}` : `L${x1.toFixed(1)},${y.toFixed(1)}`,
      `V${(y1 - rb).toFixed(1)}`,
      rb > 0 ? `Q${x1.toFixed(1)},${y1.toFixed(1)} ${(x1 - rb).toFixed(1)},${y1.toFixed(1)}` : `L${x1.toFixed(1)},${y1.toFixed(1)}`,
      `H${(x + rb).toFixed(1)}`,
      rb > 0 ? `Q${x.toFixed(1)},${y1.toFixed(1)} ${x.toFixed(1)},${(y1 - rb).toFixed(1)}` : `L${x.toFixed(1)},${y1.toFixed(1)}`,
      `V${(y + rt).toFixed(1)}`,
      rt > 0 ? `Q${x.toFixed(1)},${y.toFixed(1)} ${(x + rt).toFixed(1)},${y.toFixed(1)}` : `L${x.toFixed(1)},${y.toFixed(1)}`,
      'Z'
    ].join(' ');
  }

  function getActiveChartSeries(canInc, canExp) {
    const allowed = {
      income: Boolean(canInc),
      expense: Boolean(canExp),
      net: Boolean(canInc && canExp)
    };
    const vis = {
      income: allowed.income && Boolean(S.chartSeries.income),
      expense: allowed.expense && Boolean(S.chartSeries.expense),
      net: allowed.net && Boolean(S.chartSeries.net)
    };
    if (!vis.income && !vis.expense && !vis.net) {
      if (allowed.income) vis.income = true;
      else if (allowed.expense) vis.expense = true;
      else if (allowed.net) vis.net = true;
    }
    return { allowed, vis };
  }

  function estimateChartWidth() {
    if (S.container) {
      const wrap = S.container.querySelector('[data-lf-chart="cashflow"]');
      if (wrap && wrap.clientWidth > 120) return Math.round(wrap.clientWidth);
      const main = S.container.querySelector('.lf-main');
      if (main && main.clientWidth > 220) return Math.max(460, Math.round(main.clientWidth - 82));
    }
    return 860;
  }

  function buildCashflowSvgHtml(buckets, widthPx) {
    const canInc = hasPerm('view_revenue');
    const canExp = hasPerm('view_expenses');
    const mode = CHART_MODES.includes(S.chartMode) ? S.chartMode : 'bars';
    const { vis } = getActiveChartSeries(canInc, canExp);

    const W = Math.max(460, Math.round(widthPx || S.chartMeasuredWidth || estimateChartWidth()));
    const H = CHART_HEIGHT;
    const padT = 18;
    const padB = 34;

    // Prepare cumulative series if needed
    let cumInc = 0;
    let cumExp = 0;
    const cumRows = buckets.map((b) => {
      cumInc += canInc ? Number(b.income || 0) : 0;
      cumExp += canExp ? Number(b.expense || 0) : 0;
      return {
        income: cumInc,
        expense: cumExp,
        net: cumInc - cumExp
      };
    });

    // Determine baseline series & reference value
    let baselineKey = 'net';
    let baselineVal = 0;
    let baselineLabel = 'Безубыточность 0';
    if (canInc && canExp) {
      baselineKey = 'net';
      baselineVal = 0;
      baselineLabel = 'Безубыточность';
    } else if (canInc) {
      baselineKey = 'income';
      baselineVal = buckets.length ? Math.round(buckets.reduce((s, b) => s + (b.income || 0), 0) / buckets.length) : 0;
      baselineLabel = `Средн. ${formatMoney(baselineVal, S.currency, { compact: true })}`;
    } else {
      baselineKey = 'expense';
      baselineVal = buckets.length ? Math.round(buckets.reduce((s, b) => s + (b.expense || 0), 0) / buckets.length) : 0;
      baselineLabel = `Средн. ${formatMoney(baselineVal, S.currency, { compact: true })}`;
    }

    // Compute raw min/max for Y scale
    let rawMin = 0;
    let rawMax = 0;
    if (mode === 'diverging') {
      if (vis.income) rawMax = Math.max(rawMax, ...buckets.map((b) => Number(b.income || 0)));
      if (vis.expense) rawMin = Math.min(rawMin, ...buckets.map((b) => -Number(b.expense || 0)));
      if (vis.net) {
        buckets.forEach((b) => {
          rawMax = Math.max(rawMax, Number(b.net || 0));
          rawMin = Math.min(rawMin, Number(b.net || 0));
        });
      }
    } else if (mode === 'baseline') {
      const vals = buckets.map((b) => Number(b[baselineKey] || 0));
      rawMin = Math.min(baselineVal, ...vals);
      rawMax = Math.max(baselineVal, ...vals);
      if (canInc && canExp && rawMin >= 0) rawMin = -Math.max(500, Math.round(rawMax * 0.12));
    } else if (mode === 'cumulative') {
      cumRows.forEach((c) => {
        if (vis.income) { rawMax = Math.max(rawMax, c.income); rawMin = Math.min(rawMin, c.income); }
        if (vis.expense) { rawMax = Math.max(rawMax, c.expense); rawMin = Math.min(rawMin, c.expense); }
        if (vis.net) { rawMax = Math.max(rawMax, c.net); rawMin = Math.min(rawMin, c.net); }
      });
    } else {
      // 'bars' or 'line'
      buckets.forEach((b) => {
        if (vis.income) rawMax = Math.max(rawMax, Number(b.income || 0));
        if (vis.expense) rawMax = Math.max(rawMax, Number(b.expense || 0));
        if (vis.net) {
          rawMax = Math.max(rawMax, Number(b.net || 0));
          rawMin = Math.min(rawMin, Number(b.net || 0));
        }
      });
    }

    const scale = computeNiceScale(rawMin, rawMax, 4);
    const scaleMaxAbs = Math.max(Math.abs(scale.min), Math.abs(scale.max), 1);

    // Format ticks & compute dynamic padL so nothing ever clips
    const formattedTicks = scale.ticks.map((v) => ({
      val: v,
      text: formatAxisMoney(v, S.currency, scaleMaxAbs)
    }));
    const maxTickChars = formattedTicks.reduce((m, t) => Math.max(m, t.text.length), 3);
    const padL = Math.max(58, Math.ceil(maxTickChars * 6.8) + 18);

    // Compute right-edge pill text and dynamic padR for baseline & cumulative modes
    let endPillText = '';
    let endPillVal = 0;
    let endPillColor = '#16a34a';
    let endPillSeriesKey = 'net';
    if (mode === 'baseline' && buckets.length) {
      const lastB = buckets[buckets.length - 1];
      endPillVal = Number(lastB[baselineKey] || 0);
      endPillText = formatAxisMoney(endPillVal, S.currency, Math.max(scaleMaxAbs, Math.abs(endPillVal)));
      endPillColor = endPillVal >= baselineVal ? 'var(--lf-income)' : 'var(--lf-expense)';
      endPillSeriesKey = baselineKey;
    } else if (mode === 'cumulative' && cumRows.length) {
      const lastC = cumRows[cumRows.length - 1];
      if (vis.net) {
        endPillVal = lastC.net;
        endPillColor = lastC.net >= 0 ? 'var(--lf-net)' : 'var(--lf-expense)';
        endPillSeriesKey = 'net';
      } else if (vis.income) {
        endPillVal = lastC.income;
        endPillColor = 'var(--lf-income)';
        endPillSeriesKey = 'income';
      } else {
        endPillVal = lastC.expense;
        endPillColor = 'var(--lf-expense)';
        endPillSeriesKey = 'expense';
      }
      endPillText = formatAxisMoney(endPillVal, S.currency, Math.max(scaleMaxAbs, Math.abs(endPillVal)));
    }

    const padR = endPillText
      ? Math.max(68, Math.ceil(endPillText.length * 6.5) + 22)
      : 18;

    const plotW = Math.max(120, W - padL - padR);
    const plotH = H - padT - padB;
    const range = Math.max(1e-6, scale.max - scale.min);
    const yAt = (val) => padT + plotH - ((val - scale.min) / range) * plotH;
    const y0 = yAt(Math.max(scale.min, Math.min(scale.max, 0)));

    // X positioning: bars/diverging use column centers; line/baseline/cumulative use edge-to-edge points
    const isBandMode = mode === 'bars' || mode === 'diverging';
    const colW = plotW / Math.max(1, buckets.length);
    const xAt = (idx) => {
      if (buckets.length <= 1) return padL + plotW / 2;
      if (isBandMode) return padL + idx * colW + colW / 2;
      return padL + (idx / (buckets.length - 1)) * plotW;
    };

    // Grid lines (crisp half-pixel strokes)
    const gridHtml = formattedTicks.map((t) => {
      const y = Math.round(yAt(t.val)) + 0.5;
      const isZero = Math.abs(t.val) < 1e-6;
      return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" shape-rendering="crispEdges" class="${isZero ? 'lf-chart-zero-line' : 'lf-chart-grid-line'}" />
        <text x="${padL - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="lf-chart-axis-text">${esc(t.text)}</text>
      `;
    }).join('');

    // Smart X-axis label stepping without collision
    const maxXLabels = Math.max(2, Math.floor(plotW / 62));
    const stepX = buckets.length <= maxXLabels ? 1 : Math.ceil(buckets.length / maxXLabels);
    const xLabelsHtml = buckets.map((b, idx) => {
      const isLast = idx === buckets.length - 1;
      const isStep = idx % stepX === 0;
      if (!isStep && !isLast) return '';
      if (!isLast && isStep && stepX > 1 && (buckets.length - 1 - idx) < Math.ceil(stepX * 0.6)) return '';
      return `<text x="${xAt(idx).toFixed(1)}" y="${H - 10}" text-anchor="middle" class="lf-chart-axis-text">${esc(b.label)}</text>`;
    }).join('');

    let defsHtml = `
      <linearGradient id="lfIncBarGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--lf-income)" stop-opacity="0.96" />
        <stop offset="100%" stop-color="var(--lf-income)" stop-opacity="0.68" />
      </linearGradient>
      <linearGradient id="lfExpBarGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--lf-expense)" stop-opacity="0.94" />
        <stop offset="100%" stop-color="var(--lf-expense)" stop-opacity="0.66" />
      </linearGradient>
      <linearGradient id="lfExpBarDownGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--lf-expense)" stop-opacity="0.66" />
        <stop offset="100%" stop-color="var(--lf-expense)" stop-opacity="0.94" />
      </linearGradient>
      <linearGradient id="lfIncAreaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--lf-income)" stop-opacity="0.22" />
        <stop offset="100%" stop-color="var(--lf-income)" stop-opacity="0.01" />
      </linearGradient>
      <linearGradient id="lfExpAreaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--lf-expense)" stop-opacity="0.20" />
        <stop offset="100%" stop-color="var(--lf-expense)" stop-opacity="0.01" />
      </linearGradient>
      <linearGradient id="lfNetAreaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--lf-net)" stop-opacity="0.24" />
        <stop offset="100%" stop-color="var(--lf-net)" stop-opacity="0.01" />
      </linearGradient>
    `;

    let seriesHtml = '';
    const hoverPoints = buckets.map((b, idx) => ({
      idx,
      x: xAt(idx),
      colX: isBandMode ? padL + idx * colW + 2 : Math.max(padL, xAt(idx) - Math.max(10, colW / 2)),
      colW: isBandMode ? Math.max(8, colW - 4) : Math.max(16, Math.min(plotW, colW)),
      fullLabel: b.fullLabel,
      income: Number(b.income || 0),
      expense: Number(b.expense || 0),
      net: Number(b.net || 0),
      cumIncome: cumRows[idx].income,
      cumExpense: cumRows[idx].expense,
      cumNet: cumRows[idx].net,
      dots: []
    }));

    const showMarkers = buckets.length <= 24;

    if (mode === 'bars') {
      const barSeriesCount = (vis.income ? 1 : 0) + (vis.expense ? 1 : 0);
      const groupGap = colW < 10 ? 1 : 3;
      const maxFitBarW = barSeriesCount > 0
        ? Math.max(1.5, (colW * 0.72 - (barSeriesCount - 1) * groupGap) / barSeriesCount)
        : 0;
      const barW = barSeriesCount > 0 ? Math.min(28, maxFitBarW) : 0;
      const groupTotalW = barSeriesCount * barW + Math.max(0, barSeriesCount - 1) * groupGap;

      buckets.forEach((b, idx) => {
        const cx = xAt(idx);
        let curX = cx - groupTotalW / 2;

        if (vis.income) {
          const val = Number(b.income || 0);
          if (val > 0) {
            const topY = yAt(val);
            const h = Math.max(2, y0 - topY);
            seriesHtml += `<path d="${roundedBarPath(curX, y0 - h, barW, h, 4, 0)}" fill="url(#lfIncBarGrad)" />`;
          }
          hoverPoints[idx].dots.push({ y: yAt(val), color: 'var(--lf-income)' });
          curX += barW + groupGap;
        }
        if (vis.expense) {
          const val = Number(b.expense || 0);
          if (val > 0) {
            const topY = yAt(val);
            const h = Math.max(2, y0 - topY);
            seriesHtml += `<path d="${roundedBarPath(curX, y0 - h, barW, h, 4, 0)}" fill="url(#lfExpBarGrad)" />`;
          }
          hoverPoints[idx].dots.push({ y: yAt(val), color: 'var(--lf-expense)' });
        }
      });

      if (vis.net) {
        const netPts = buckets.map((b, idx) => ({ x: xAt(idx), y: yAt(Number(b.net || 0)) }));
        netPts.forEach((p, idx) => hoverPoints[idx].dots.push({ y: p.y, color: 'var(--lf-net)' }));
        if (netPts.length > 1) {
          seriesHtml += `<path d="${buildMonotonePath(netPts)}" class="lf-net-line" pointer-events="none" />`;
        }
        if (showMarkers) {
          seriesHtml += netPts.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.4" class="lf-net-dot" pointer-events="none" />`).join('');
        }
      }
    } else if (mode === 'line') {
      const renderSmoothSeries = (key, color, areaGradId, strokeW) => {
        const pts = buckets.map((b, idx) => ({ x: xAt(idx), y: yAt(Number(b[key] || 0)) }));
        pts.forEach((p, idx) => hoverPoints[idx].dots.push({ y: p.y, color }));
        if (!pts.length) return;
        const lineD = buildMonotonePath(pts);
        if (areaGradId && pts.length > 1) {
          const areaD = `${lineD} L${pts[pts.length - 1].x.toFixed(1)},${y0.toFixed(1)} L${pts[0].x.toFixed(1)},${y0.toFixed(1)} Z`;
          seriesHtml += `<path d="${areaD}" fill="url(#${areaGradId})" pointer-events="none" />`;
        }
        seriesHtml += `<path d="${lineD}" fill="none" stroke="${color}" stroke-width="${strokeW}" stroke-linecap="round" stroke-linejoin="round" pointer-events="none" />`;
        if (showMarkers) {
          seriesHtml += pts.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.2" fill="var(--bg-card)" stroke="${color}" stroke-width="2" pointer-events="none" />`).join('');
        }
      };

      if (vis.income) renderSmoothSeries('income', 'var(--lf-income)', 'lfIncAreaGrad', 2.2);
      if (vis.expense) renderSmoothSeries('expense', 'var(--lf-expense)', 'lfExpAreaGrad', 2.2);
      if (vis.net) renderSmoothSeries('net', 'var(--lf-net)', '', 2.3);
    } else if (mode === 'diverging') {
      const barW = Math.min(34, Math.max(2, colW * 0.58));
      buckets.forEach((b, idx) => {
        const cx = xAt(idx);
        const bx = cx - barW / 2;

        if (vis.income) {
          const val = Number(b.income || 0);
          if (val > 0) {
            const topY = yAt(val);
            const h = Math.max(2, y0 - topY);
            seriesHtml += `<path d="${roundedBarPath(bx, y0 - h, barW, h, 4, 0)}" fill="url(#lfIncBarGrad)" />`;
          }
          hoverPoints[idx].dots.push({ y: yAt(val), color: 'var(--lf-income)' });
        }
        if (vis.expense) {
          const val = Number(b.expense || 0);
          if (val > 0) {
            const botY = yAt(-val);
            const h = Math.max(2, botY - y0);
            seriesHtml += `<path d="${roundedBarPath(bx, y0, barW, h, 0, 4)}" fill="url(#lfExpBarDownGrad)" />`;
          }
          hoverPoints[idx].dots.push({ y: yAt(-val), color: 'var(--lf-expense)' });
        }
      });

      if (vis.net) {
        const netPts = buckets.map((b, idx) => ({
          x: xAt(idx),
          y: yAt(Number(b.net || 0)),
          net: Number(b.net || 0)
        }));
        netPts.forEach((p, idx) => {
          hoverPoints[idx].dots.push({ y: p.y, color: p.net >= 0 ? 'var(--lf-income)' : 'var(--lf-expense)' });
        });
        if (netPts.length > 1) {
          seriesHtml += `<path d="${buildMonotonePath(netPts)}" fill="none" stroke="var(--text-primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0.88" pointer-events="none" />`;
        }
        if (showMarkers) {
          seriesHtml += netPts.map((p) => {
            const dotColor = p.net >= 0 ? 'var(--lf-income)' : 'var(--lf-expense)';
            return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.6" fill="${dotColor}" stroke="var(--bg-card)" stroke-width="1.8" pointer-events="none" />`;
          }).join('');
        }
      }
    } else if (mode === 'baseline') {
      const yBase = yAt(baselineVal);
      const curvePts = buckets.map((b, idx) => ({
        x: xAt(idx),
        y: yAt(Number(b[baselineKey] || 0)),
        val: Number(b[baselineKey] || 0)
      }));
      curvePts.forEach((p, idx) => {
        hoverPoints[idx].dots.push({ y: p.y, color: p.val >= baselineVal ? 'var(--lf-income)' : 'var(--lf-expense)' });
      });

      if (curvePts.length) {
        const lineD = buildMonotonePath(curvePts);
        const areaD = curvePts.length > 1
          ? `${lineD} L${curvePts[curvePts.length - 1].x.toFixed(1)},${yBase.toFixed(1)} L${curvePts[0].x.toFixed(1)},${yBase.toFixed(1)} Z`
          : '';

        defsHtml += `
          <clipPath id="lfBaseAbove">
            <rect x="${padL - 2}" y="${padT - 8}" width="${plotW + 4}" height="${Math.max(0, yBase - padT + 8).toFixed(1)}" />
          </clipPath>
          <clipPath id="lfBaseBelow">
            <rect x="${padL - 2}" y="${yBase.toFixed(1)}" width="${plotW + 4}" height="${Math.max(0, padT + plotH - yBase + 8).toFixed(1)}" />
          </clipPath>
          <linearGradient id="lfBaseGreenGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--lf-income)" stop-opacity="0.30" />
            <stop offset="100%" stop-color="var(--lf-income)" stop-opacity="0.02" />
          </linearGradient>
          <linearGradient id="lfBaseRedGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--lf-expense)" stop-opacity="0.02" />
            <stop offset="100%" stop-color="var(--lf-expense)" stop-opacity="0.28" />
          </linearGradient>
        `;

        const baseTagW = Math.max(88, Math.ceil(baselineLabel.length * 6.4) + 18);
        const baseTagY = yBase > padT + 26 ? yBase - 21 : yBase + 5;
        const lastP = curvePts[curvePts.length - 1];
        const pillW = Math.max(52, Math.ceil(endPillText.length * 6.5) + 14);
        const pillY = Math.max(padT, Math.min(padT + plotH - 20, lastP.y - 10));

        seriesHtml = `
          <g clip-path="url(#lfBaseAbove)" pointer-events="none">
            ${areaD ? `<path d="${areaD}" fill="url(#lfBaseGreenGrad)" />` : ''}
            <path d="${lineD}" fill="none" stroke="var(--lf-income)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
          </g>
          <g clip-path="url(#lfBaseBelow)" pointer-events="none">
            ${areaD ? `<path d="${areaD}" fill="url(#lfBaseRedGrad)" />` : ''}
            <path d="${lineD}" fill="none" stroke="var(--lf-expense)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
          </g>
          <line x1="${padL}" y1="${(Math.round(yBase) + 0.5)}" x2="${W - padR}" y2="${(Math.round(yBase) + 0.5)}" shape-rendering="crispEdges" stroke="var(--text-muted)" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.85" pointer-events="none" />
          <rect x="${(padL + 6).toFixed(1)}" y="${baseTagY.toFixed(1)}" width="${baseTagW}" height="17" rx="4" fill="var(--bg-card)" stroke="var(--border-card)" stroke-width="1" pointer-events="none" />
          <text x="${(padL + 6 + baseTagW / 2).toFixed(1)}" y="${(baseTagY + 12).toFixed(1)}" text-anchor="middle" class="lf-chart-base-tag-text" pointer-events="none">${esc(baselineLabel)}</text>
          <circle cx="${lastP.x.toFixed(1)}" cy="${lastP.y.toFixed(1)}" r="7" fill="${endPillColor}" opacity="0.22" pointer-events="none" />
          <circle cx="${lastP.x.toFixed(1)}" cy="${lastP.y.toFixed(1)}" r="3.6" fill="${endPillColor}" stroke="var(--bg-card)" stroke-width="1.6" pointer-events="none" />
          <rect x="${(W - padR + 6).toFixed(1)}" y="${pillY.toFixed(1)}" width="${pillW}" height="20" rx="4" fill="${endPillColor}" pointer-events="none" />
          <text x="${(W - padR + 6 + pillW / 2).toFixed(1)}" y="${(pillY + 13.8).toFixed(1)}" text-anchor="middle" class="lf-chart-pill-text" pointer-events="none">${esc(endPillText)}</text>
        `;
      }
    } else if (mode === 'cumulative') {
      const renderCumSeries = (key, color, areaGradId, strokeW) => {
        const pts = cumRows.map((c, idx) => ({ x: xAt(idx), y: yAt(c[key]) }));
        pts.forEach((p, idx) => hoverPoints[idx].dots.push({ y: p.y, color }));
        if (!pts.length) return;
        const lineD = buildMonotonePath(pts);
        if (areaGradId && pts.length > 1) {
          const areaD = `${lineD} L${pts[pts.length - 1].x.toFixed(1)},${y0.toFixed(1)} L${pts[0].x.toFixed(1)},${y0.toFixed(1)} Z`;
          seriesHtml += `<path d="${areaD}" fill="url(#${areaGradId})" pointer-events="none" />`;
        }
        seriesHtml += `<path d="${lineD}" fill="none" stroke="${color}" stroke-width="${strokeW}" stroke-linecap="round" stroke-linejoin="round" pointer-events="none" />`;
        if (showMarkers) {
          seriesHtml += pts.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3" fill="var(--bg-card)" stroke="${color}" stroke-width="1.8" pointer-events="none" />`).join('');
        }
      };

      if (vis.income) renderCumSeries('income', 'var(--lf-income)', 'lfIncAreaGrad', 2.2);
      if (vis.expense) renderCumSeries('expense', 'var(--lf-expense)', 'lfExpAreaGrad', 2.2);
      if (vis.net) renderCumSeries('net', 'var(--lf-net)', 'lfNetAreaGrad', 2.5);

      if (cumRows.length) {
        const lastX = xAt(cumRows.length - 1);
        const lastY = yAt(cumRows[cumRows.length - 1][endPillSeriesKey]);
        const pillW = Math.max(52, Math.ceil(endPillText.length * 6.5) + 14);
        const pillY = Math.max(padT, Math.min(padT + plotH - 20, lastY - 10));
        seriesHtml += `
          <line x1="${padL}" y1="${(Math.round(lastY) + 0.5)}" x2="${W - padR}" y2="${(Math.round(lastY) + 0.5)}" shape-rendering="crispEdges" stroke="${endPillColor}" stroke-width="1" stroke-dasharray="3 3" opacity="0.55" pointer-events="none" />
          <circle cx="${lastX.toFixed(1)}" cy="${lastY.toFixed(1)}" r="7" fill="${endPillColor}" opacity="0.22" pointer-events="none" />
          <circle cx="${lastX.toFixed(1)}" cy="${lastY.toFixed(1)}" r="3.6" fill="${endPillColor}" stroke="var(--bg-card)" stroke-width="1.6" pointer-events="none" />
          <rect x="${(W - padR + 6).toFixed(1)}" y="${pillY.toFixed(1)}" width="${pillW}" height="20" rx="4" fill="${endPillColor}" pointer-events="none" />
          <text x="${(W - padR + 6 + pillW / 2).toFixed(1)}" y="${(pillY + 13.8).toFixed(1)}" text-anchor="middle" class="lf-chart-pill-text" pointer-events="none">${esc(endPillText)}</text>
        `;
      }
    }

    // Hit zones for crisp pointer tracking
    const hitHtml = hoverPoints.map((pt, idx) => {
      const hitX = isBandMode
        ? padL + idx * colW
        : (idx === 0 ? padL : (hoverPoints[idx - 1].x + pt.x) / 2);
      const hitEnd = isBandMode
        ? padL + (idx + 1) * colW
        : (idx === hoverPoints.length - 1 ? W - padR : (pt.x + hoverPoints[idx + 1].x) / 2);
      const hitW = Math.max(2, hitEnd - hitX);
      return `<rect x="${hitX.toFixed(1)}" y="${padT}" width="${hitW.toFixed(1)}" height="${plotH}" class="lf-chart-hit" data-lf-idx="${idx}" />`;
    }).join('');

    S.lastChartMeta = {
      mode,
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      plotH,
      baselineKey,
      baselineVal,
      baselineLabel,
      canInc,
      canExp,
      vis,
      points: hoverPoints
    };

    return `
      <svg class="lf-chart-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Динамика доходов, расходов и чистой прибыли">
        <defs>${defsHtml}</defs>
        ${gridHtml}
        <g data-lf-hover-layer="1" pointer-events="none">
          <rect data-lf-hover-col="1" x="0" y="${padT}" width="0" height="${plotH}" rx="4" class="lf-chart-hover-col" style="display:none" />
          <line data-lf-crosshair="1" x1="0" y1="${padT}" x2="0" y2="${padT + plotH}" class="lf-chart-crosshair" style="display:none" />
        </g>
        ${seriesHtml}
        <g data-lf-hover-dots="1" pointer-events="none">
          <circle data-lf-hover-dot="0" r="4.5" stroke="var(--bg-card)" stroke-width="2" style="display:none" />
          <circle data-lf-hover-dot="1" r="4.5" stroke="var(--bg-card)" stroke-width="2" style="display:none" />
          <circle data-lf-hover-dot="2" r="4.5" stroke="var(--bg-card)" stroke-width="2" style="display:none" />
        </g>
        ${xLabelsHtml}
        ${hitHtml}
      </svg>
    `;
  }

  function renderCashflowChartHtml(buckets) {
    S.lastChartBuckets = Array.isArray(buckets) ? buckets : [];
    if (!S.lastChartBuckets.length) {
      S.lastChartMeta = null;
      return `<div class="lf-empty">Нет данных за выбранный период</div>`;
    }

    const svgHtml = buildCashflowSvgHtml(S.lastChartBuckets, S.chartMeasuredWidth);
    return `
      <div class="lf-chart-wrap" data-lf-chart="cashflow">
        ${svgHtml}
        <div class="lf-chart-tooltip" data-lf-tooltip="1"></div>
      </div>
    `;
  }

  function rerenderCashflowSvgOnly(wrap) {
    if (!wrap || !S.lastChartBuckets || !S.lastChartBuckets.length) return;
    const oldSvg = wrap.querySelector('.lf-chart-svg');
    if (!oldSvg) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = buildCashflowSvgHtml(S.lastChartBuckets, S.chartMeasuredWidth);
    const nextSvg = tmp.firstElementChild;
    if (nextSvg) oldSvg.replaceWith(nextSvg);
  }

  function attachCashflowResizeObserver() {
    if (S.chartResizeObserver) {
      S.chartResizeObserver.disconnect();
      S.chartResizeObserver = null;
    }
    if (!S.container) return;
    const wrap = S.container.querySelector('[data-lf-chart="cashflow"]');
    if (!wrap) return;

    const syncWidth = () => {
      const w = Math.round(wrap.clientWidth);
      if (w > 120 && Math.abs(w - S.chartMeasuredWidth) >= 4) {
        S.chartMeasuredWidth = w;
        rerenderCashflowSvgOnly(wrap);
      }
    };

    syncWidth();

    if (typeof ResizeObserver !== 'undefined') {
      let rafId = 0;
      S.chartResizeObserver = new ResizeObserver(() => {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          if (wrap.isConnected) syncWidth();
        });
      });
      S.chartResizeObserver.observe(wrap);
    }
  }

  function renderDonutBreakdownHtml(items, totalAmount, centerLabel, clickTargetFolder) {
    const size = 128;
    const stroke = 14;
    const r = (size - stroke) / 2;
    const circ = 2 * Math.PI * r;
    let offset = 0;

    const segments = items.filter((it) => it.amount > 0).map((it) => {
      const len = totalAmount > 0 ? (it.amount / totalAmount) * circ : 0;
      const seg = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${esc(it.color)}" stroke-width="${stroke}" stroke-dasharray="${len.toFixed(2)} ${(circ - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})" />`;
      offset += len;
      return seg;
    }).join('');

    const rows = items.map((it) => `
      <div class="lf-breakdown-row" data-lf-jump-cat="${esc(it.id)}" data-lf-jump-folder="${esc(clickTargetFolder)}" title="Открыть операции категории «${esc(it.label)}»">
        <div class="lf-breakdown-top">
          <span class="lf-breakdown-name">
            <span class="lf-legend-dot" style="background:${esc(it.color)}"></span>
            <span class="lf-breakdown-label-text">${esc(it.label)}</span>
          </span>
          <span class="lf-breakdown-vals">
            <span class="lf-mono">${esc(formatMoney(it.amount, S.currency))}</span>
            <span class="lf-mono lf-breakdown-pct">${it.share.toFixed(0)}%</span>
          </span>
        </div>
        <div class="lf-bar-track">
          <div class="lf-bar-fill" style="width:${Math.max(it.amount > 0 ? 3 : 0, it.share).toFixed(1)}%;background:${esc(it.color)}"></div>
        </div>
      </div>
    `).join('');

    return `
      <div class="lf-breakdown-layout">
        <div class="lf-donut-wrap">
          <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
            <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--bg-subtle)" stroke-width="${stroke}" />
            ${segments}
          </svg>
          <div class="lf-donut-center">
            <span class="lf-donut-total">${esc(formatMoney(totalAmount, S.currency, { compact: true }))}</span>
            <span class="lf-donut-label">${esc(centerLabel)}</span>
          </div>
        </div>
        <div class="lf-breakdown-list">${rows}</div>
      </div>
    `;
  }

  // =========================================================================
  // Restricted State Helper
  // =========================================================================

  function renderRestrictedCard(title, desc, permLabel) {
    const identity = resolveActiveIdentity();
    return `
      <div class="lf-restricted">
        <div class="lf-restricted-icon">${icon('lock', 20)}</div>
        <h3>${esc(title)}</h3>
        <p>${esc(desc)}</p>
        <div class="lf-badge is-neutral">Текущая роль: ${esc(identity.name)} · Требуется: ${esc(permLabel)}</div>
        <div style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap;justify-content:center">
          <button type="button" class="lf-btn lf-btn-primary" data-lf-switch-role="owner">Переключиться на Владельца</button>
          <button type="button" class="lf-btn" data-lf-folder="permissions">Настроить права</button>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // Folder 1: Обзор (Аналитика)
  // =========================================================================

  function renderOverviewFolder(filteredAll) {
    const canInc = hasPerm('view_revenue');
    const canExp = hasPerm('view_expenses');

    const metrics = computeMetrics(filteredAll);
    const prevBounds = getPreviousPeriodBounds();
    const prevTx = prevBounds ? filterTransactions(S.transactions, { bounds: prevBounds }) : [];
    const prevMetrics = prevBounds ? computeMetrics(prevTx) : null;

    const deltaHtml = (curr, prev, invertColor) => {
      if (!prevMetrics) return `<span class="lf-delta is-flat">за всё время</span>`;
      const d = calcDeltaPct(curr, prev);
      if (d === null) return `<span class="lf-delta is-flat">н/д</span>`;
      const positive = invertColor ? d <= 0 : d >= 0;
      const cls = d === 0 ? 'is-flat' : (positive ? 'is-up' : 'is-down');
      return `<span class="lf-delta ${cls}">${d > 0 ? '+' : ''}${d}%</span>`;
    };

    const kpiCards = [
      {
        title: 'Валовой доход',
        icon: 'trending-up',
        iconCls: 'is-green',
        allowed: canInc,
        val: formatMoney(metrics.grossIncome, S.currency),
        sub: `${metrics.completedIncomeCount} проведённых продаж`,
        right: deltaHtml(metrics.grossIncome, prevMetrics && prevMetrics.grossIncome, false)
      },
      {
        title: 'Расходы',
        icon: 'trending-down',
        iconCls: 'is-red',
        allowed: canExp,
        val: formatMoney(metrics.totalExpense, S.currency),
        sub: `Команда, сервера, сервисы`,
        right: deltaHtml(metrics.totalExpense, prevMetrics && prevMetrics.totalExpense, true)
      },
      {
        title: 'Чистая прибыль',
        icon: 'wallet',
        iconCls: 'is-purple',
        allowed: canInc && canExp,
        val: formatMoney(metrics.netProfit, S.currency, { forcePlus: true }),
        sub: `Маржа ${metrics.marginPct.toFixed(1)}%`,
        right: deltaHtml(metrics.netProfit, prevMetrics && prevMetrics.netProfit, false)
      },
      {
        title: 'Ср. чек / ARPPU',
        icon: 'users',
        iconCls: 'is-blue',
        allowed: canInc,
        val: `${formatMoney(metrics.avgCheck, S.currency)}`,
        sub: `ARPPU: ${formatMoney(metrics.arppu, S.currency)} (${metrics.payingPlayersCount} игр.)`,
        right: ''
      },
      {
        title: 'Подписки MRR',
        icon: 'repeat',
        iconCls: 'is-amber',
        allowed: canInc,
        val: formatMoney(metrics.mrr, S.currency),
        sub: `Регулярная выручка / мес`,
        right: ''
      }
    ];

    const kpiHtml = `
      <div class="lf-kpi-grid">
        ${kpiCards.map((c) => `
          <div class="lf-kpi-card">
            <div class="lf-kpi-head">
              <span>${esc(c.title)}</span>
              <span class="lf-kpi-icon ${c.iconCls}">${icon(c.icon, 13)}</span>
            </div>
            <div class="lf-kpi-val ${c.allowed ? '' : 'is-masked'}">${c.allowed ? esc(c.val) : '••• Скрыто'}</div>
            <div class="lf-kpi-foot">
              <span>${c.allowed ? esc(c.sub) : 'Ограничено правами роли'}</span>
              ${c.allowed ? c.right : ''}
            </div>
          </div>
        `).join('')}
      </div>
    `;

    const rangeInfo = getChartRangeInfo(filteredAll);
    const buckets = buildTimeBuckets(filteredAll, rangeInfo);
    const granularityLabelMap = {
      day: 'По дням',
      week: 'По неделям',
      month: 'По месяцам'
    };
    const activeGranularityLabel = granularityLabelMap[rangeInfo.granularity] || 'По периоду';
    const { vis: chartVis } = getActiveChartSeries(canInc, canExp);
    const chartSubByMode = {
      bars: `${activeGranularityLabel} · наведите для детализации`,
      line: `Плавная динамика денежных потоков (${activeGranularityLabel.toLowerCase()})`,
      diverging: `Доходы вверх от нуля, расходы вниз (${activeGranularityLabel.toLowerCase()})`,
      baseline: (canInc && canExp)
        ? `Отклонение чистой прибыли от безубыточности (${activeGranularityLabel.toLowerCase()})`
        : `Отклонение показателя от среднего (${activeGranularityLabel.toLowerCase()})`,
      cumulative: `Накопительный итог доходов, расходов и баланса (${activeGranularityLabel.toLowerCase()})`
    };
    const chartLegendHtml = S.chartMode === 'baseline' ? `
      <div class="lf-legend-list">
        <span class="lf-legend-pill is-static">
          <span class="lf-legend-dot" style="background:var(--lf-income)"></span>
          <span>${(canInc && canExp) ? 'Прибыль' : 'Выше среднего'}</span>
        </span>
        <span class="lf-legend-pill is-static">
          <span class="lf-legend-dot" style="background:var(--lf-expense)"></span>
          <span>${(canInc && canExp) ? 'Убыток' : 'Ниже среднего'}</span>
        </span>
      </div>
    ` : `
      <div class="lf-legend-list">
        ${canInc ? `
          <button type="button" class="lf-legend-pill ${chartVis.income ? '' : 'is-off'}" data-lf-chart-series="income" aria-pressed="${chartVis.income}">
            <span class="lf-legend-dot" style="background:var(--lf-income)"></span><span>Доходы</span>
          </button>` : ''}
        ${canExp ? `
          <button type="button" class="lf-legend-pill ${chartVis.expense ? '' : 'is-off'}" data-lf-chart-series="expense" aria-pressed="${chartVis.expense}">
            <span class="lf-legend-dot" style="background:var(--lf-expense)"></span><span>Расходы</span>
          </button>` : ''}
        ${(canInc && canExp) ? `
          <button type="button" class="lf-legend-pill ${chartVis.net ? '' : 'is-off'}" data-lf-chart-series="net" aria-pressed="${chartVis.net}">
            <span class="lf-legend-dot" style="background:var(--lf-net)"></span><span>Чистая прибыль</span>
          </button>` : ''}
      </div>
    `;
    const cashflowCard = (canInc || canExp) ? `
      <div class="lf-card">
        <div class="lf-card-head lf-chart-card-head">
          <div class="lf-chart-head-info">
            <h3 class="lf-card-title">${icon('chart', 14)} Доходы vs Расходы и Чистая прибыль</h3>
            <div class="lf-card-sub">${esc(chartSubByMode[S.chartMode] || chartSubByMode.bars)}</div>
          </div>
          <div class="lf-chart-controls">
            ${chartLegendHtml}
            <div class="lf-seg-group lf-chart-mode-seg" role="group" aria-label="Тип графика">
              <button type="button" class="lf-seg-btn ${S.chartMode === 'bars' ? 'is-active' : ''}" data-lf-chart-mode="bars" aria-pressed="${S.chartMode === 'bars'}" title="Столбцы доходов и расходов + линия прибыли">Столбцы</button>
              <button type="button" class="lf-seg-btn ${S.chartMode === 'line' ? 'is-active' : ''}" data-lf-chart-mode="line" aria-pressed="${S.chartMode === 'line'}" title="Плавные линии доходов, расходов и прибыли">Линии</button>
              <button type="button" class="lf-seg-btn ${S.chartMode === 'diverging' ? 'is-active' : ''}" data-lf-chart-mode="diverging" aria-pressed="${S.chartMode === 'diverging'}" title="Зеркальный баланс: доходы вверх, расходы вниз">Баланс</button>
              <button type="button" class="lf-seg-btn ${S.chartMode === 'baseline' ? 'is-active' : ''}" data-lf-chart-mode="baseline" aria-pressed="${S.chartMode === 'baseline'}" title="Базовая линия: зелёная зона прибыли, красная убытка">Базовая</button>
              <button type="button" class="lf-seg-btn ${S.chartMode === 'cumulative' ? 'is-active' : ''}" data-lf-chart-mode="cumulative" aria-pressed="${S.chartMode === 'cumulative'}" title="Накопительный cashflow за период">Накопление</button>
            </div>
          </div>
        </div>
        <div class="lf-chart-period-bar">
          <div class="lf-chart-filter-group">
            <span class="lf-chart-filter-label">Период</span>
            <div class="lf-seg-group" role="group" aria-label="Период статистики">
              ${PERIOD_PRESETS.map((p) => `
                <button type="button" class="lf-seg-btn ${S.period === p.id ? 'is-active' : ''}" data-lf-period="${p.id}" aria-pressed="${S.period === p.id}" title="${esc(p.title)}">${p.label}</button>
              `).join('')}
            </div>
            ${S.period === 'custom' ? `
              <div class="lf-date-range">
                <input type="date" data-lf-date-bound="from" value="${esc(S.dateFrom)}" aria-label="Дата начала" />
                <span>—</span>
                <input type="date" data-lf-date-bound="to" value="${esc(S.dateTo)}" aria-label="Дата окончания" />
              </div>
            ` : ''}
          </div>
          <div class="lf-chart-filter-group">
            <span class="lf-chart-filter-label">Шаг</span>
            <div class="lf-seg-group" role="group" aria-label="Группировка по времени">
              ${CHART_GRANULARITIES.map((g) => `
                <button type="button" class="lf-seg-btn ${S.chartGranularity === g.id ? 'is-active' : ''}" data-lf-chart-granularity="${g.id}" aria-pressed="${S.chartGranularity === g.id}" title="${esc(g.title)}">${g.label}</button>
              `).join('')}
            </div>
            ${rangeInfo.rangeLabel ? `<span class="lf-chart-range-meta lf-mono">${esc(rangeInfo.rangeLabel)}</span>` : ''}
          </div>
        </div>
        <div class="lf-card-body">
          ${renderCashflowChartHtml(buckets)}
        </div>
      </div>
    ` : renderRestrictedCard(
      'Аналитика доходов и расходов скрыта',
      'Для текущей роли отключён просмотр как доходов, так и расходов. Вы можете переключить роль сверху или открыть доступные папки.',
      'Просмотр доходов или Расходы'
    );

    const incBreakdown = buildCategoryBreakdown(filteredAll, 'income');
    const expBreakdown = buildCategoryBreakdown(filteredAll, 'expense');

    const breakdownsHtml = (canInc || canExp) ? `
      <div class="lf-charts-grid">
        <div class="lf-card">
          <div class="lf-card-head">
            <h3 class="lf-card-title">${icon('package', 14)} Структура доходов</h3>
            <span class="lf-card-sub">Клик — фильтр по категории</span>
          </div>
          <div class="lf-card-body">
            ${canInc
              ? renderDonutBreakdownHtml(incBreakdown, metrics.grossIncome, 'Выручка', 'ledger')
              : `<div class="lf-empty">${icon('lock', 16)}<div style="margin-top:6px">Скрыто правами текущей роли</div></div>`}
          </div>
        </div>
        <div class="lf-card">
          <div class="lf-card-head">
            <h3 class="lf-card-title">${icon('wallet', 14)} Структура расходов</h3>
            <span class="lf-card-sub">Клик — переход к расходам</span>
          </div>
          <div class="lf-card-body">
            ${canExp
              ? renderDonutBreakdownHtml(expBreakdown, metrics.totalExpense, 'Расходы', 'expenses')
              : `<div class="lf-empty">${icon('lock', 16)}<div style="margin-top:6px">Скрыто правами текущей роли</div></div>`}
          </div>
        </div>
      </div>
    ` : '';

    return `
      <div class="lf-view-header">
        <div>
          <h2 class="lf-view-title">Обзор и аналитика</h2>
          <p class="lf-view-sub">Сводные финансовые показатели Hub Laconio за выбранный период</p>
        </div>
      </div>
      ${kpiHtml}
      ${cashflowCard}
      ${breakdownsHtml}
    `;
  }

  // =========================================================================
  // Folder 2: Все операции (База данных)
  // =========================================================================

  function renderTxRowHtml(tx, opts) {
    const o = opts || {};
    const cat = CATEGORY_MAP[tx.category] || { label: tx.category, badge: 'is-neutral' };
    const st = STATUS_META[tx.status] || STATUS_META.completed;
    const maskPlayer = tx.type === 'income' && !hasPerm('view_players');
    const displayParty = maskPlayer ? `Игрок #${tx.id.slice(-3)}` : tx.counterparty;

    const amountCls = tx.status === 'refunded'
      ? 'lf-amount-refund'
      : (tx.type === 'income' ? 'lf-amount-pos' : 'lf-amount-neg');
    const signedAmt = tx.type === 'income' ? tx.amount : -tx.amount;

    return `
      <tr class="is-clickable ${tx.status === 'refunded' ? 'is-refund' : ''}" data-lf-open-tx="${esc(tx.id)}">
        ${o.hideDate ? '' : `<td class="lf-mono" style="white-space:nowrap">${esc(formatDateRu(tx.date))}</td>`}
        <td class="lf-mono" style="color:var(--text-muted);white-space:nowrap">${esc(tx.id)}</td>
        <td>
          <span class="lf-badge ${tx.type === 'income' ? 'is-green' : 'is-red'}">
            ${tx.type === 'income' ? 'Доход' : 'Расход'}
          </span>
        </td>
        <td><span class="lf-badge ${cat.badge}">${esc(cat.label)}</span></td>
        <td>
          <div class="lf-cell-main">${esc(tx.item)}</div>
          ${tx.note ? `<div class="lf-cell-sub">${esc(tx.note.length > 56 ? tx.note.slice(0, 56) + '…' : tx.note)}</div>` : ''}
        </td>
        <td>${esc(displayParty)}</td>
        <td style="white-space:nowrap;color:var(--text-secondary)">${esc(tx.server)}</td>
        <td style="white-space:nowrap;color:var(--text-secondary)">${esc(tx.method)}</td>
        <td><span class="lf-badge ${st.badge}"><span class="lf-badge-dot"></span>${esc(st.label)}</span></td>
        <td class="is-right lf-mono ${amountCls}" style="white-space:nowrap">
          ${esc(formatMoney(signedAmt, S.currency, { forcePlus: tx.type === 'income' && tx.status !== 'refunded' }))}
        </td>
      </tr>
    `;
  }

  function renderLedgerFolder(filteredAll) {
    const canInc = hasPerm('view_revenue');
    const canExp = hasPerm('view_expenses');

    if (!canInc && !canExp) {
      return renderRestrictedCard(
        'База операций недоступна',
        'У вашей роли отключён просмотр доходов и расходов.',
        'Просмотр доходов или Расходы'
      );
    }

    let rows = filteredAll.filter((tx) => {
      if (tx.type === 'income' && !canInc) return false;
      if (tx.type === 'expense' && !canExp) return false;
      if (S.ledgerSkuFilter && tx.item !== S.ledgerSkuFilter) return false;
      if (S.ledgerFilter === 'income' && tx.type !== 'income') return false;
      if (S.ledgerFilter === 'expense' && tx.type !== 'expense') return false;
      if (S.ledgerFilter !== 'all' && S.ledgerFilter !== 'income' && S.ledgerFilter !== 'expense' && tx.category !== S.ledgerFilter) return false;
      if (S.ledgerSearch.trim()) {
        const q = S.ledgerSearch.trim().toLowerCase();
        const hay = `${tx.id} ${tx.item} ${hasPerm('view_players') || tx.type === 'expense' ? tx.counterparty : ''} ${tx.server} ${tx.method} ${tx.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const dir = S.ledgerSortDir === 'asc' ? 1 : -1;
    rows = rows.slice().sort((a, b) => {
      const k = S.ledgerSortKey;
      if (k === 'amount') {
        const va = a.type === 'income' ? a.amount : -a.amount;
        const vb = b.type === 'income' ? b.amount : -b.amount;
        return (va - vb) * dir;
      }
      return String(a[k] || '').localeCompare(String(b[k] || ''), 'ru') * dir;
    });

    const pills = [
      { id: 'all', label: 'Все' },
      ...(canInc ? [{ id: 'income', label: 'Доходы' }] : []),
      ...(canExp ? [{ id: 'expense', label: 'Расходы' }] : []),
      ...(canInc ? [
        { id: 'subscriptions', label: 'Подписки' },
        { id: 'skins', label: 'Скины' },
        { id: 'customization', label: 'Кастомизация' },
        { id: 'access', label: 'Доступы' },
        { id: 'currency', label: 'Валюта' }
      ] : []),
      ...(canExp ? [
        { id: 'payroll', label: 'Выплаты' },
        { id: 'hosting', label: 'Хостинг' },
        { id: 'tools', label: 'Инструменты' },
        { id: 'procurement', label: 'Закупки' }
      ] : [])
    ];

    const th = (key, label, isRight) => {
      const active = S.ledgerSortKey === key;
      const arrow = active ? (S.ledgerSortDir === 'asc' ? '▲' : '▼') : '';
      return `<th class="is-sortable ${isRight ? 'is-right' : ''}" data-lf-sort="ledger:${key}">${esc(label)}${arrow ? `<span class="lf-sort-ind">${arrow}</span>` : ''}</th>`;
    };

    const noticeParts = [];
    if (!canInc) noticeParts.push('Доходы скрыты правами роли');
    if (!canExp) noticeParts.push('Расходы и зарплаты скрыты правами роли');
    if (!hasPerm('view_players')) noticeParts.push('Ники игроков замаскированы');

    return `
      <div class="lf-view-header">
        <div>
          <h2 class="lf-view-title">Все операции</h2>
          <p class="lf-view-sub">Найдено записей: <span class="lf-mono">${rows.length}</span> · Кликните по строке для деталей${hasPerm('manage_entries') ? ' и редактирования' : ''}</p>
        </div>
      </div>

      ${noticeParts.length ? `
        <div class="lf-banner lf-banner-amber">
          <div class="lf-banner-left">${icon('shield', 14)} <span>${esc(noticeParts.join(' · '))}</span></div>
        </div>
      ` : ''}

      ${S.ledgerSkuFilter ? `
        <div class="lf-banner">
          <div class="lf-banner-left">${icon('package', 14)} <span>Активен фильтр по товару: <strong>${esc(S.ledgerSkuFilter)}</strong></span></div>
          <button type="button" class="lf-btn lf-btn-sm" data-lf-clear-sku-filter="1">× Сбросить</button>
        </div>
      ` : ''}

      <div class="lf-controls-bar">
        <div class="lf-search-box">
          <span class="lf-search-icon">${icon('search', 13)}</span>
          <input type="text" class="lf-search-input" data-lf-focus-key="ledgerSearch" data-lf-input="ledgerSearch" value="${esc(S.ledgerSearch)}" placeholder="Поиск по ID, товару, игроку, серверу…" />
        </div>
        <div class="lf-pills-row">
          ${pills.map((p) => `
            <button type="button" class="lf-pill-btn ${S.ledgerFilter === p.id ? 'is-active' : ''}" data-lf-ledger-filter="${esc(p.id)}">${esc(p.label)}</button>
          `).join('')}
        </div>
      </div>

      <div class="lf-card">
        <div class="lf-table-wrap">
          <table class="lf-table">
            <thead>
              <tr>
                ${th('date', 'Дата')}
                ${th('id', 'ID')}
                ${th('type', 'Тип')}
                ${th('category', 'Категория')}
                ${th('item', 'Товар / Назначение')}
                ${th('counterparty', 'Игрок / Контрагент')}
                ${th('server', 'Сервер')}
                ${th('method', 'Метод оплаты')}
                ${th('status', 'Статус')}
                ${th('amount', 'Сумма', true)}
              </tr>
            </thead>
            <tbody>
              ${rows.length ? rows.map((tx) => renderTxRowHtml(tx)).join('') : `<tr><td colspan="10"><div class="lf-empty">Нет операций по текущему фильтру</div></td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // Folder 3: Подписки, скины и кастомизация (Каталог SKU)
  // =========================================================================

  function renderCatalogFolder(filteredAll) {
    if (!hasPerm('view_revenue')) {
      return renderRestrictedCard(
        'Каталог SKU и подписки скрыты',
        'Просмотр выручки по товарам, подпискам и кастомизации требует права «Просмотр доходов и SKU».',
        'Просмотр доходов и SKU'
      );
    }

    const allSkus = buildSkuAnalytics(filteredAll);
    const filteredSkus = S.catalogTab === 'all'
      ? allSkus
      : allSkus.filter((s) => s.category === S.catalogTab);

    const dir = S.catalogSortDir === 'asc' ? 1 : -1;
    const sorted = filteredSkus.slice().sort((a, b) => {
      const k = S.catalogSortKey;
      if (k === 'name' || k === 'category') return String(a[k]).localeCompare(String(b[k]), 'ru') * dir;
      return ((a[k] || 0) - (b[k] || 0)) * dir;
    });

    const totalRev = filteredSkus.reduce((s, x) => s + x.revenue, 0);
    const totalSales = filteredSkus.reduce((s, x) => s + x.sales, 0);
    const topSku = sorted.slice().sort((a, b) => b.revenue - a.revenue)[0];
    const subRev = allSkus.filter((s) => s.category === 'subscriptions').reduce((s, x) => s + x.revenue, 0);
    const allRev = allSkus.reduce((s, x) => s + x.revenue, 0);

    const tabs = [{ id: 'all', label: 'Все товары' }].concat(
      INCOME_CATEGORIES.map((c) => ({ id: c.id, label: c.label }))
    );

    const selectedSkuObj = S.selectedSku ? allSkus.find((x) => x.name === S.selectedSku) : null;

    const th = (key, label, isRight) => {
      const active = S.catalogSortKey === key;
      const arrow = active ? (S.catalogSortDir === 'asc' ? '▲' : '▼') : '';
      return `<th class="is-sortable ${isRight ? 'is-right' : ''}" data-lf-sort="catalog:${key}">${esc(label)}${arrow ? `<span class="lf-sort-ind">${arrow}</span>` : ''}</th>`;
    };

    return `
      <div class="lf-view-header">
        <div>
          <h2 class="lf-view-title">Подписки, скины и кастомизация</h2>
          <p class="lf-view-sub">Детализация продаж по каждой позиции каталога (SKU) · Клик по товару показывает транзакции</p>
        </div>
      </div>

      <div class="lf-kpi-grid is-4">
        <div class="lf-kpi-card">
          <div class="lf-kpi-head"><span>Выручка выборки</span><span class="lf-kpi-icon is-purple">${icon('package', 13)}</span></div>
          <div class="lf-kpi-val">${esc(formatMoney(totalRev, S.currency))}</div>
          <div class="lf-kpi-foot"><span>${totalSales} продаж · ${filteredSkus.length} SKU</span></div>
        </div>
        <div class="lf-kpi-card">
          <div class="lf-kpi-head"><span>Топ-товар периода</span><span class="lf-kpi-icon is-green">${icon('trending-up', 13)}</span></div>
          <div class="lf-kpi-val" style="font-size:15px">${esc(topSku ? topSku.name : '—')}</div>
          <div class="lf-kpi-foot"><span>${topSku ? `${formatMoney(topSku.revenue, S.currency)} (${topSku.sales} шт.)` : 'Нет продаж'}</span></div>
        </div>
        <div class="lf-kpi-card">
          <div class="lf-kpi-head"><span>Доля подписок</span><span class="lf-kpi-icon is-blue">${icon('repeat', 13)}</span></div>
          <div class="lf-kpi-val">${allRev > 0 ? Math.round((subRev / allRev) * 100) : 0}%</div>
          <div class="lf-kpi-foot"><span>${esc(formatMoney(subRev, S.currency))} от каталога</span></div>
        </div>
        <div class="lf-kpi-card">
          <div class="lf-kpi-head"><span>Ср. выручка на SKU</span><span class="lf-kpi-icon is-amber">${icon('layers', 13)}</span></div>
          <div class="lf-kpi-val">${esc(formatMoney(filteredSkus.length ? Math.round(totalRev / filteredSkus.length) : 0, S.currency))}</div>
          <div class="lf-kpi-foot"><span>Активных позиций: ${filteredSkus.length}</span></div>
        </div>
      </div>

      <div class="lf-pills-row">
        ${tabs.map((t) => `
          <button type="button" class="lf-pill-btn ${S.catalogTab === t.id ? 'is-active' : ''}" data-lf-catalog-tab="${esc(t.id)}">${esc(t.label)}</button>
        `).join('')}
      </div>

      <div class="lf-card">
        <div class="lf-table-wrap">
          <table class="lf-table">
            <thead>
              <tr>
                ${th('name', 'Товар / SKU')}
                ${th('category', 'Категория')}
                ${th('sales', 'Продажи', true)}
                ${th('uniquePlayers', 'Уник. игроки', true)}
                ${th('revenue', 'Выручка', true)}
                ${th('share', 'Доля %', true)}
                ${th('avgPrice', 'Средняя цена', true)}
                ${th('trend', 'Тренд', true)}
              </tr>
            </thead>
            <tbody>
              ${sorted.length ? sorted.map((sku) => {
                const cat = CATEGORY_MAP[sku.category] || { label: sku.category, badge: 'is-neutral' };
                const isSel = S.selectedSku === sku.name;
                const trCls = sku.trend > 0 ? 'is-up' : (sku.trend < 0 ? 'is-down' : 'is-flat');
                return `
                  <tr class="is-clickable ${isSel ? 'is-selected' : ''}" data-lf-select-sku="${esc(sku.name)}">
                    <td class="lf-cell-main">${esc(sku.name)}</td>
                    <td><span class="lf-badge ${cat.badge}">${esc(cat.label)}</span></td>
                    <td class="is-right lf-mono">${sku.sales}</td>
                    <td class="is-right lf-mono">${sku.uniquePlayers}</td>
                    <td class="is-right lf-mono lf-amount-pos">${esc(formatMoney(sku.revenue, S.currency))}</td>
                    <td class="is-right">
                      <span class="lf-share-cell">
                        <span class="lf-share-mini"><span class="lf-share-mini-fill" style="width:${Math.min(100, sku.share).toFixed(1)}%"></span></span>
                        <span class="lf-mono">${sku.share.toFixed(1)}%</span>
                      </span>
                    </td>
                    <td class="is-right lf-mono">${esc(formatMoney(sku.avgPrice, S.currency))}</td>
                    <td class="is-right"><span class="lf-delta ${trCls}">${sku.trend > 0 ? '+' : ''}${sku.trend}%</span></td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="8"><div class="lf-empty">Нет продаж SKU в выбранной категории</div></td></tr>`}
            </tbody>
          </table>
        </div>
      </div>

      ${selectedSkuObj ? `
        <div class="lf-card">
          <div class="lf-card-head">
            <div>
              <h3 class="lf-card-title">${icon('package', 14)} Операции по товару «${esc(selectedSkuObj.name)}»</h3>
              <div class="lf-card-sub">Всего продаж: ${selectedSkuObj.sales} · Выручка: ${esc(formatMoney(selectedSkuObj.revenue, S.currency))}</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              <button type="button" class="lf-btn lf-btn-sm" data-lf-open-sku-ledger="${esc(selectedSkuObj.name)}">Открыть в «Все операции» →</button>
              <button type="button" class="lf-btn lf-btn-ghost lf-btn-sm" data-lf-select-sku="">${icon('close', 13)}</button>
            </div>
          </div>
          <div class="lf-table-wrap">
            <table class="lf-table">
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>ID</th>
                  <th>Тип</th>
                  <th>Категория</th>
                  <th>Товар</th>
                  <th>Игрок</th>
                  <th>Сервер</th>
                  <th>Оплата</th>
                  <th>Статус</th>
                  <th class="is-right">Сумма</th>
                </tr>
              </thead>
              <tbody>
                ${selectedSkuObj.txs.map((tx) => renderTxRowHtml(tx)).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}
    `;
  }

  // =========================================================================
  // Folder 4: По игрокам (Папка игроков)
  // =========================================================================

  function renderPlayersFolder(filteredAll) {
    if (!hasPerm('view_players')) {
      return renderRestrictedCard(
        'Папка «По игрокам» недоступна',
        'Персональные карточки игроков, их LTV и история покупок защищены правом «Папка «По игрокам»».',
        'Папка «По игрокам»'
      );
    }

    const players = buildPlayerAnalytics(filteredAll);

    // If a specific player sub-folder is opened
    if (S.selectedPlayer) {
      const p = players.find((x) => x.nick === S.selectedPlayer);
      if (p) {
        const refundTxs = p.txs.filter((t) => t.status === 'refunded');
        return `
          <div class="lf-breadcrumb">
            <button type="button" class="lf-crumb-link" data-lf-select-player="">${icon('arrow-left', 12)} Все игроки</button>
            <span>/</span>
            <strong style="color:var(--text-primary)">${esc(p.nick)}</strong>
          </div>

          <div class="lf-player-hero">
            <div class="lf-player-hero-left">
              <span class="lf-player-hero-avatar" style="background:${hashColor(p.nick)}">${esc(initials(p.nick))}</span>
              <div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                  <h2 class="lf-view-title" style="margin:0">${esc(p.nick)}</h2>
                  <span class="lf-badge ${p.segment.badge}">${esc(p.segment.label)}</span>
                </div>
                <p class="lf-view-sub">Основной сервер: ${esc(p.server)} · Подписка: ${esc(p.activeSub)} · Последняя покупка: ${esc(formatDateRu(p.lastPurchase))}</p>
              </div>
            </div>
            <div style="display:flex;gap:14px;flex-wrap:wrap">
              <div>
                <div class="lf-cell-sub">LTV (потрачено)</div>
                <div class="lf-mono" style="font-size:17px;font-weight:600;color:var(--cu-green-text)">${hasPerm('view_revenue') ? esc(formatMoney(p.ltv, S.currency)) : '•••'}</div>
              </div>
              <div>
                <div class="lf-cell-sub">Покупок / Возвратов</div>
                <div class="lf-mono" style="font-size:17px;font-weight:600">${p.purchases} / <span style="color:${p.refunds ? 'var(--cu-red-text)' : 'var(--text-muted)'}">${p.refunds}</span></div>
              </div>
              <div>
                <div class="lf-cell-sub">Средний чек</div>
                <div class="lf-mono" style="font-size:17px;font-weight:600">${hasPerm('view_revenue') ? esc(formatMoney(p.avgCheck, S.currency)) : '•••'}</div>
              </div>
            </div>
          </div>

          <div class="lf-inventory-grid">
            <div class="lf-inv-box">
              <div class="lf-inv-title">Подписки и статусы</div>
              <div class="lf-inv-tags">
                ${p.subs.length ? p.subs.map((x) => `<span class="lf-badge is-purple">${esc(x)}</span>`).join('') : `<span class="lf-cell-sub">Нет активных подписок</span>`}
              </div>
            </div>
            <div class="lf-inv-box">
              <div class="lf-inv-title">Скины и кастомизация</div>
              <div class="lf-inv-tags">
                ${(p.skins.length || p.customization.length)
                  ? p.skins.concat(p.customization).map((x) => `<span class="lf-badge is-blue">${esc(x)}</span>`).join('')
                  : `<span class="lf-cell-sub">Покупок косметики нет</span>`}
              </div>
            </div>
            <div class="lf-inv-box">
              <div class="lf-inv-title">Доступы и возвраты</div>
              <div class="lf-inv-tags">
                ${p.access.map((x) => `<span class="lf-badge is-green">${esc(x)}</span>`).join('')}
                ${refundTxs.map((r) => `<span class="lf-badge is-red">Возврат: ${esc(r.item)} (${esc(formatDateRu(r.date))})</span>`).join('')}
                ${(!p.access.length && !refundTxs.length) ? `<span class="lf-cell-sub">Нет записей</span>` : ''}
              </div>
            </div>
          </div>

          <div class="lf-card">
            <div class="lf-card-head">
              <h3 class="lf-card-title">${icon('database', 14)} История транзакций игрока ${esc(p.nick)}</h3>
              <span class="lf-card-sub">Операций: ${p.txs.length}</span>
            </div>
            <div class="lf-table-wrap">
              <table class="lf-table">
                <thead>
                  <tr>
                    <th>Дата</th>
                    <th>ID</th>
                    <th>Тип</th>
                    <th>Категория</th>
                    <th>Товар / Назначение</th>
                    <th>Игрок</th>
                    <th>Сервер</th>
                    <th>Метод</th>
                    <th>Статус</th>
                    <th class="is-right">Сумма</th>
                  </tr>
                </thead>
                <tbody>
                  ${p.txs.map((tx) => {
                    if (!hasPerm('view_revenue')) {
                      const st = STATUS_META[tx.status] || STATUS_META.completed;
                      const cat = CATEGORY_MAP[tx.category] || { label: tx.category, badge: 'is-neutral' };
                      return `
                        <tr class="is-clickable" data-lf-open-tx="${esc(tx.id)}">
                          <td class="lf-mono">${esc(formatDateRu(tx.date))}</td>
                          <td class="lf-mono" style="color:var(--text-muted)">${esc(tx.id)}</td>
                          <td><span class="lf-badge is-green">Покупка</span></td>
                          <td><span class="lf-badge ${cat.badge}">${esc(cat.label)}</span></td>
                          <td class="lf-cell-main">${esc(tx.item)}</td>
                          <td>${esc(tx.counterparty)}</td>
                          <td>${esc(tx.server)}</td>
                          <td>${esc(tx.method)}</td>
                          <td><span class="lf-badge ${st.badge}"><span class="lf-badge-dot"></span>${esc(st.label)}</span></td>
                          <td class="is-right lf-mono" style="color:var(--text-muted)">•••</td>
                        </tr>
                      `;
                    }
                    return renderTxRowHtml(tx);
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }
      S.selectedPlayer = '';
    }

    let list = players;
    if (S.playerSearch.trim()) {
      const q = S.playerSearch.trim().toLowerCase();
      list = list.filter((p) => `${p.nick} ${p.server} ${p.activeSub} ${p.segment.label}`.toLowerCase().includes(q));
    }

    const dir = S.playerSortDir === 'asc' ? 1 : -1;
    list = list.slice().sort((a, b) => {
      const k = S.playerSortKey;
      if (k === 'nick' || k === 'server' || k === 'activeSub' || k === 'lastPurchase') {
        return String(a[k]).localeCompare(String(b[k]), 'ru') * dir;
      }
      return ((a[k] || 0) - (b[k] || 0)) * dir;
    });

    const th = (key, label, isRight) => {
      const active = S.playerSortKey === key;
      const arrow = active ? (S.playerSortDir === 'asc' ? '▲' : '▼') : '';
      return `<th class="is-sortable ${isRight ? 'is-right' : ''}" data-lf-sort="players:${key}">${esc(label)}${arrow ? `<span class="lf-sort-ind">${arrow}</span>` : ''}</th>`;
    };

    return `
      <div class="lf-view-header">
        <div>
          <h2 class="lf-view-title">Папка «По игрокам»</h2>
          <p class="lf-view-sub">Платящих игроков в выборке: <span class="lf-mono">${list.length}</span> · Кликните по игроку для открытия персональной карточки</p>
        </div>
      </div>

      ${!hasPerm('view_revenue') ? `
        <div class="lf-banner lf-banner-amber">
          <div class="lf-banner-left">${icon('shield', 14)} <span>Суммы LTV и среднего чека скрыты, так как у роли нет права «Просмотр доходов и SKU».</span></div>
        </div>
      ` : ''}

      <div class="lf-controls-bar">
        <div class="lf-search-box">
          <span class="lf-search-icon">${icon('search', 13)}</span>
          <input type="text" class="lf-search-input" data-lf-focus-key="playerSearch" data-lf-input="playerSearch" value="${esc(S.playerSearch)}" placeholder="Поиск игрока по нику, серверу, подписке…" />
        </div>
      </div>

      <div class="lf-card">
        <div class="lf-table-wrap">
          <table class="lf-table">
            <thead>
              <tr>
                ${th('nick', 'Игрок')}
                ${th('server', 'Сервер')}
                ${th('activeSub', 'Активная подписка')}
                ${th('purchases', 'Покупок', true)}
                ${th('ltv', 'LTV (всего)', true)}
                ${th('avgCheck', 'Средний чек', true)}
                ${th('lastPurchase', 'Последняя покупка')}
                <th>Сегмент</th>
              </tr>
            </thead>
            <tbody>
              ${list.length ? list.map((p) => `
                <tr class="is-clickable" data-lf-select-player="${esc(p.nick)}">
                  <td>
                    <div class="lf-player-cell">
                      <span class="lf-avatar" style="background:${hashColor(p.nick)}">${esc(initials(p.nick))}</span>
                      <div>
                        <div class="lf-cell-main">${esc(p.nick)}</div>
                        ${p.refunds ? `<div class="lf-cell-sub" style="color:var(--cu-red-text)">Возвратов: ${p.refunds}</div>` : ''}
                      </div>
                    </div>
                  </td>
                  <td style="color:var(--text-secondary)">${esc(p.server)}</td>
                  <td>${p.activeSub !== 'Нет' ? `<span class="lf-badge is-purple">${esc(p.activeSub)}</span>` : `<span style="color:var(--text-muted)">—</span>`}</td>
                  <td class="is-right lf-mono">${p.purchases}</td>
                  <td class="is-right lf-mono lf-amount-pos">${hasPerm('view_revenue') ? esc(formatMoney(p.ltv, S.currency)) : '•••'}</td>
                  <td class="is-right lf-mono">${hasPerm('view_revenue') ? esc(formatMoney(p.avgCheck, S.currency)) : '•••'}</td>
                  <td class="lf-mono" style="color:var(--text-secondary)">${esc(formatDateRu(p.lastPurchase))}</td>
                  <td><span class="lf-badge ${p.segment.badge}">${esc(p.segment.label)}</span></td>
                </tr>
              `).join('') : `<tr><td colspan="8"><div class="lf-empty">Игроки по запросу не найдены</div></td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // Folder 5: По датам (Папка по датам)
  // =========================================================================

  function renderDatesFolder(filteredAll) {
    const canInc = hasPerm('view_revenue');
    const canExp = hasPerm('view_expenses');

    if (!canInc && !canExp) {
      return renderRestrictedCard(
        'Папка «По датам» недоступна',
        'У вашей роли отключён просмотр доходов и расходов.',
        'Просмотр доходов или Расходы'
      );
    }

    const visible = filteredAll.filter((tx) => (tx.type === 'income' && canInc) || (tx.type === 'expense' && canExp));
    const groupsMap = {};

    visible.forEach((tx) => {
      const key = S.dateGroupMode === 'month' ? tx.date.slice(0, 7) : tx.date;
      if (!groupsMap[key]) {
        groupsMap[key] = {
          key,
          label: S.dateGroupMode === 'month' ? formatMonthRu(key) : formatDateRu(key),
          income: 0,
          expense: 0,
          txs: []
        };
      }
      const g = groupsMap[key];
      g.txs.push(tx);
      if (tx.type === 'income' && tx.status === 'completed') g.income += tx.amount;
      if (tx.type === 'expense' && tx.status !== 'refunded') g.expense += tx.amount;
    });

    const groups = Object.values(groupsMap).sort((a, b) => b.key.localeCompare(a.key));
    const allOpen = groups.length > 0 && groups.every((g) => S.expandedDates[g.key]);

    return `
      <div class="lf-view-header">
        <div>
          <h2 class="lf-view-title">Папка «По датам»</h2>
          <p class="lf-view-sub">Кликните по дате, чтобы раскрыть все операции за этот день или месяц</p>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <div class="lf-seg-group">
            <button type="button" class="lf-seg-btn ${S.dateGroupMode === 'day' ? 'is-active' : ''}" data-lf-date-mode="day">По дням</button>
            <button type="button" class="lf-seg-btn ${S.dateGroupMode === 'month' ? 'is-active' : ''}" data-lf-date-mode="month">По месяцам</button>
          </div>
          ${groups.length ? `<button type="button" class="lf-btn" data-lf-toggle-all-dates="${allOpen ? '0' : '1'}">${allOpen ? 'Свернуть всё' : 'Развернуть всё'}</button>` : ''}
        </div>
      </div>

      <div class="lf-card">
        <div class="lf-date-row is-head">
          <span></span>
          <span>${S.dateGroupMode === 'month' ? 'Месяц' : 'Дата'}</span>
          <span class="is-right" style="text-align:right">Операций</span>
          <span style="text-align:right">Доход</span>
          <span style="text-align:right">Расход</span>
          <span style="text-align:right">Нетто-итог</span>
        </div>

        ${groups.length ? groups.map((g) => {
          const open = Boolean(S.expandedDates[g.key]);
          const net = g.income - g.expense;
          const netCls = net > 0 ? 'lf-amount-pos' : (net < 0 ? 'lf-amount-neg' : '');
          return `
            <div class="lf-date-group ${open ? 'is-open' : ''}">
              <div class="lf-date-row" data-lf-toggle-date="${esc(g.key)}">
                <span class="lf-date-chevron">${icon('chevron-right', 14)}</span>
                <span class="lf-cell-main lf-mono">${esc(g.label)}</span>
                <span class="lf-mono" style="text-align:right;color:var(--text-secondary)">${g.txs.length}</span>
                <span class="lf-mono lf-amount-pos" style="text-align:right">${canInc ? esc(formatMoney(g.income, S.currency)) : '•••'}</span>
                <span class="lf-mono lf-amount-neg" style="text-align:right">${canExp ? esc(formatMoney(g.expense, S.currency)) : '•••'}</span>
                <span class="lf-mono ${netCls}" style="text-align:right">${(canInc && canExp) ? esc(formatMoney(net, S.currency, { forcePlus: true })) : '•••'}</span>
              </div>
              ${open ? `
                <div class="lf-date-children">
                  <div class="lf-table-wrap">
                    <table class="lf-table">
                      <thead>
                        <tr>
                          ${S.dateGroupMode === 'month' ? '<th>Дата</th>' : ''}
                          <th>ID</th>
                          <th>Тип</th>
                          <th>Категория</th>
                          <th>Товар / Назначение</th>
                          <th>Игрок / Контрагент</th>
                          <th>Сервер</th>
                          <th>Оплата</th>
                          <th>Статус</th>
                          <th class="is-right">Сумма</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${g.txs.map((tx) => renderTxRowHtml(tx, { hideDate: S.dateGroupMode === 'day' })).join('')}
                      </tbody>
                    </table>
                  </div>
                </div>
              ` : ''}
            </div>
          `;
        }).join('') : `<div class="lf-empty">Нет операций за выбранный период</div>`}
      </div>
    `;
  }

  // =========================================================================
  // Folder 6: Расходы, выплаты и инфраструктура
  // =========================================================================

  function renderExpensesFolder(filteredAll) {
    if (!hasPerm('view_expenses')) {
      return renderRestrictedCard(
        'Расходы и выплаты команде скрыты',
        'Информация о зарплатах команды, расходах на серверы, DDoS-защиту и закупки доступна только ролям с правом «Расходы и зарплаты».',
        'Расходы и зарплаты'
      );
    }

    const expenses = filteredAll.filter((tx) => tx.type === 'expense');
    const byCat = {};
    EXPENSE_CATEGORIES.forEach((c) => { byCat[c.id] = 0; });
    expenses.forEach((tx) => {
      if (tx.status !== 'refunded') byCat[tx.category] = (byCat[tx.category] || 0) + tx.amount;
    });
    const totalExp = Object.values(byCat).reduce((a, b) => a + b, 0);

    let list = S.expenseTab === 'all' ? expenses : expenses.filter((tx) => tx.category === S.expenseTab);
    if (S.expenseSearch.trim()) {
      const q = S.expenseSearch.trim().toLowerCase();
      list = list.filter((tx) => `${tx.id} ${tx.item} ${tx.counterparty} ${tx.server} ${tx.note}`.toLowerCase().includes(q));
    }
    list = list.slice().sort((a, b) => b.date.localeCompare(a.date));

    const tabs = [{ id: 'all', label: 'Все расходы', count: expenses.length }].concat(
      EXPENSE_CATEGORIES.map((c) => ({
        id: c.id,
        label: c.label,
        count: expenses.filter((tx) => tx.category === c.id).length
      }))
    );

    const cardMeta = [
      { id: 'payroll', iconCls: 'is-purple', icon: 'users', sub: 'Зарплаты и премии' },
      { id: 'hosting', iconCls: 'is-blue', icon: 'server', sub: 'VDS, DDoS, S3, домены' },
      { id: 'tools', iconCls: 'is-amber', icon: 'layers', sub: 'ИИ-API, боты, комиссии' },
      { id: 'procurement', iconCls: 'is-red', icon: 'package', sub: 'Реклама, 3D, плагины' }
    ];

    return `
      <div class="lf-view-header">
        <div>
          <h2 class="lf-view-title">Расходы, выплаты и инфраструктура</h2>
          <p class="lf-view-sub">Итого расходов за период: <span class="lf-mono" style="color:var(--cu-red-text);font-weight:600">${esc(formatMoney(totalExp, S.currency))}</span></p>
        </div>
      </div>

      <div class="lf-kpi-grid is-4">
        ${cardMeta.map((m) => {
          const cat = CATEGORY_MAP[m.id];
          const amt = byCat[m.id] || 0;
          const pct = totalExp > 0 ? Math.round((amt / totalExp) * 100) : 0;
          return `
            <div class="lf-kpi-card" style="cursor:pointer;${S.expenseTab === m.id ? 'border-color:var(--cu-purple)' : ''}" data-lf-expense-tab="${esc(m.id)}">
              <div class="lf-kpi-head">
                <span>${esc(cat.label)}</span>
                <span class="lf-kpi-icon ${m.iconCls}">${icon(m.icon, 13)}</span>
              </div>
              <div class="lf-kpi-val">${esc(formatMoney(amt, S.currency))}</div>
              <div class="lf-kpi-foot">
                <span>${esc(m.sub)}</span>
                <span class="lf-mono">${pct}%</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="lf-controls-bar">
        <div class="lf-pills-row">
          ${tabs.map((t) => `
            <button type="button" class="lf-pill-btn ${S.expenseTab === t.id ? 'is-active' : ''}" data-lf-expense-tab="${esc(t.id)}">
              <span>${esc(t.label)}</span>
              <span class="lf-pill-count">${t.count}</span>
            </button>
          `).join('')}
        </div>
        <div class="lf-search-box">
          <span class="lf-search-icon">${icon('search', 13)}</span>
          <input type="text" class="lf-search-input" data-lf-focus-key="expenseSearch" data-lf-input="expenseSearch" value="${esc(S.expenseSearch)}" placeholder="Поиск по получателю или статье…" />
        </div>
      </div>

      <div class="lf-card">
        <div class="lf-table-wrap">
          <table class="lf-table">
            <thead>
              <tr>
                <th>Дата</th>
                <th>ID</th>
                <th>Тип</th>
                <th>Категория</th>
                <th>Статья расхода</th>
                <th>Получатель / Провайдер</th>
                <th>Сервер</th>
                <th>Метод</th>
                <th>Статус</th>
                <th class="is-right">Сумма</th>
              </tr>
            </thead>
            <tbody>
              ${list.length ? list.map((tx) => renderTxRowHtml(tx)).join('') : `<tr><td colspan="10"><div class="lf-empty">Расходов по выбранной категории нет</div></td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // Folder 7: Права доступа (RBAC Matrix & Personal Member Access)
  // =========================================================================

  function renderPermissionsFolder() {
    const canManage = hasPerm('manage_permissions');
    const staff = getStaffMembers();
    const overrides = S.permsStore.memberOverrides || {};
    const availableStaff = staff.filter((m) => !overrides[m.id]);

    return `
      <div class="lf-view-header">
        <div>
          <h2 class="lf-view-title">Права доступа к финансовому модулю</h2>
          <p class="lf-view-sub">Гранулярная матрица RBAC · Переключайте активную роль в верхней панели для мгновенной проверки ограничений</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${!canManage ? `<button type="button" class="lf-btn lf-btn-primary" data-lf-switch-role="owner">Переключиться на Владельца</button>` : ''}
          ${canManage ? `<button type="button" class="lf-btn" data-lf-reset-perms="1">${icon('refresh', 13)} Сбросить права</button>` : ''}
        </div>
      </div>

      ${!canManage ? `
        <div class="lf-banner lf-banner-amber">
          <div class="lf-banner-left">${icon('lock', 14)} <span>Режим только для чтения: текущая роль <strong>${esc(resolveActiveIdentity().name)}</strong> не имеет права «Управление правами».</span></div>
        </div>
      ` : ''}

      <div class="lf-card">
        <div class="lf-card-head">
          <div>
            <h3 class="lf-card-title">${icon('shield', 14)} Матрица ролей</h3>
            <div class="lf-card-sub">Все изменения сохраняются автоматически в localStorage</div>
          </div>
        </div>
        <div class="lf-table-wrap">
          <table class="lf-table">
            <thead>
              <tr>
                <th>Роль</th>
                ${PERM_DEFS.map((p) => `<th style="text-align:center" title="${esc(p.label)}">${esc(p.short)}</th>`).join('')}
                <th class="is-right">Действия</th>
              </tr>
            </thead>
            <tbody>
              ${S.permsStore.roles.map((r) => {
                const isActive = S.activeRoleId === r.id;
                return `
                  <tr class="${isActive ? 'is-selected' : ''}">
                    <td>
                      <div class="lf-perm-role-cell">
                        <span class="lf-role-dot" style="background:${esc(r.color)}"></span>
                        <div>
                          <div class="lf-cell-main">${esc(r.name)} ${r.locked ? `<span class="lf-badge is-amber" style="margin-left:4px">Системная</span>` : ''}</div>
                          <div class="lf-cell-sub lf-mono">${esc(r.badge || r.id.toUpperCase())}</div>
                        </div>
                      </div>
                    </td>
                    ${PERM_DEFS.map((p) => {
                      const on = Boolean(r.perms && r.perms[p.id]);
                      const disabled = !canManage || r.locked;
                      return `
                        <td style="text-align:center">
                          <button type="button"
                            class="lf-switch ${on ? 'is-on' : ''}"
                            role="switch"
                            aria-checked="${on ? 'true' : 'false'}"
                            aria-label="${esc(r.name)}: ${esc(p.label)}"
                            ${disabled ? 'disabled' : ''}
                            data-lf-toggle-perm="${esc(r.id)}:${esc(p.id)}">
                            <span class="lf-switch-knob"></span>
                          </button>
                        </td>
                      `;
                    }).join('')}
                    <td class="is-right" style="white-space:nowrap">
                      <button type="button" class="lf-btn lf-btn-sm ${isActive ? 'lf-btn-primary' : ''}" data-lf-switch-role="${esc(r.id)}">
                        ${isActive ? 'Активна' : 'Тест'}
                      </button>
                      ${(!r.builtin && canManage) ? `<button type="button" class="lf-btn lf-btn-ghost lf-btn-sm" data-lf-delete-role="${esc(r.id)}" title="Удалить роль">${icon('trash', 13)}</button>` : ''}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
        ${canManage ? `
          <div class="lf-inline-form">
            <input type="text" class="lf-input" style="max-width:220px" data-lf-focus-key="newRoleName" data-lf-input="newRoleName" value="${esc(S.newRoleName)}" placeholder="Название новой роли (напр. Бухгалтер)…" />
            <select class="lf-form-select" style="max-width:190px" data-lf-select="newRoleTemplate">
              ${S.permsStore.roles.map((r) => `<option value="${esc(r.id)}" ${S.newRoleTemplate === r.id ? 'selected' : ''}>Шаблон: ${esc(r.name)}</option>`).join('')}
            </select>
            <button type="button" class="lf-btn lf-btn-primary" data-lf-add-role="1">${icon('plus', 13)} Добавить роль</button>
          </div>
        ` : ''}
      </div>

      <div class="lf-card">
        <div class="lf-card-head">
          <div>
            <h3 class="lf-card-title">${icon('users', 14)} Персональный доступ сотрудников</h3>
            <div class="lf-card-sub">Индивидуальные права для участников команды Hub Laconio поверх их базовой роли</div>
          </div>
        </div>
        <div class="lf-table-wrap">
          <table class="lf-table">
            <thead>
              <tr>
                <th>Сотрудник</th>
                ${PERM_DEFS.map((p) => `<th style="text-align:center" title="${esc(p.label)}">${esc(p.short)}</th>`).join('')}
                <th class="is-right">Действия</th>
              </tr>
            </thead>
            <tbody>
              ${Object.keys(overrides).length ? Object.keys(overrides).map((mId) => {
                const m = staff.find((x) => x.id === mId) || { id: mId, name: mId, title: '', color: 'var(--cu-purple, #5f55ee)', roleId: 'viewer' };
                const ov = overrides[mId];
                const base = getRoleById(ov.roleId || m.roleId);
                const eff = Object.assign({}, base.perms, ov.customPerms || {});
                const previewKey = `member:${mId}`;
                const isActive = S.activeRoleId === previewKey;
                return `
                  <tr class="${isActive ? 'is-selected' : ''}">
                    <td>
                      <div class="lf-player-cell">
                        <span class="lf-avatar" style="background:${esc(m.color)}">${esc(initials(m.name))}</span>
                        <div>
                          <div class="lf-cell-main">${esc(m.name)}</div>
                          <div class="lf-cell-sub">${esc(m.title || base.name)}</div>
                        </div>
                      </div>
                    </td>
                    ${PERM_DEFS.map((p) => {
                      const on = Boolean(eff[p.id]);
                      return `
                        <td style="text-align:center">
                          <button type="button"
                            class="lf-switch ${on ? 'is-on' : ''}"
                            role="switch"
                            aria-checked="${on ? 'true' : 'false'}"
                            ${!canManage ? 'disabled' : ''}
                            data-lf-toggle-member-perm="${esc(mId)}:${esc(p.id)}">
                            <span class="lf-switch-knob"></span>
                          </button>
                        </td>
                      `;
                    }).join('')}
                    <td class="is-right" style="white-space:nowrap">
                      <button type="button" class="lf-btn lf-btn-sm ${isActive ? 'lf-btn-primary' : ''}" data-lf-switch-role="${esc(previewKey)}">${isActive ? 'Активен' : 'Тест'}</button>
                      ${canManage ? `<button type="button" class="lf-btn lf-btn-ghost lf-btn-sm" data-lf-remove-member-ov="${esc(mId)}" title="Сбросить персональный доступ">${icon('trash', 13)}</button>` : ''}
                    </td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="9"><div class="lf-empty">Персональных переопределений пока нет — выберите сотрудника ниже</div></td></tr>`}
            </tbody>
          </table>
        </div>
        ${canManage && availableStaff.length ? `
          <div class="lf-inline-form">
            <select class="lf-form-select" style="max-width:260px" data-lf-select="selectedMemberToAdd">
              <option value="">Выберите сотрудника…</option>
              ${availableStaff.map((m) => `<option value="${esc(m.id)}" ${S.selectedMemberToAdd === m.id ? 'selected' : ''}>${esc(m.name)}${m.title ? ` — ${esc(m.title)}` : ''}</option>`).join('')}
            </select>
            <button type="button" class="lf-btn lf-btn-primary" data-lf-add-member-ov="1">${icon('plus', 13)} Назначить персональный доступ</button>
          </div>
        ` : ''}
      </div>
    `;
  }

  // =========================================================================
  // Slide-over Detail Drawer & Add/Edit Operation Modal
  // =========================================================================

  function renderDrawerHtml() {
    if (!S.drawerTxId) return '';
    const tx = S.transactions.find((x) => x.id === S.drawerTxId);
    if (!tx) { S.drawerTxId = null; return ''; }

    const cat = CATEGORY_MAP[tx.category] || { label: tx.category, badge: 'is-neutral' };
    const st = STATUS_META[tx.status] || STATUS_META.completed;
    const canManage = hasPerm('manage_entries');
    const maskPlayer = tx.type === 'income' && !hasPerm('view_players');
    const hideMoney = (tx.type === 'income' && !hasPerm('view_revenue')) || (tx.type === 'expense' && !hasPerm('view_expenses'));

    return `
      <div class="lf-overlay" data-lf-backdrop="drawer">
        <div class="lf-drawer" role="dialog" aria-modal="true" aria-label="Детали операции">
          <div class="lf-panel-head">
            <div>
              <h3 class="lf-panel-title">Операция <span class="lf-mono">${esc(tx.id)}</span></h3>
              <div class="lf-cell-sub">${esc(formatDateRu(tx.date))}</div>
            </div>
            <button type="button" class="lf-btn lf-btn-ghost lf-btn-sm" data-lf-close-overlay="1">${icon('close', 15)}</button>
          </div>
          <div class="lf-panel-body">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:var(--r-sm,8px);background:var(--bg-subtle);border:1px solid var(--border-hairline)">
              <div>
                <div class="lf-cell-sub">${tx.type === 'income' ? 'Поступление' : 'Списание'}</div>
                <div class="lf-mono ${tx.status === 'refunded' ? 'lf-amount-refund' : (tx.type === 'income' ? 'lf-amount-pos' : 'lf-amount-neg')}" style="font-size:20px">
                  ${hideMoney ? '••• Скрыто' : esc(formatMoney(tx.type === 'income' ? tx.amount : -tx.amount, S.currency, { forcePlus: tx.type === 'income' }))}
                </div>
              </div>
              <span class="lf-badge ${st.badge}"><span class="lf-badge-dot"></span>${esc(st.label)}</span>
            </div>

            <div class="lf-detail-list">
              <div class="lf-detail-row"><span class="lf-detail-key">Тип</span><span class="lf-detail-val"><span class="lf-badge ${tx.type === 'income' ? 'is-green' : 'is-red'}">${tx.type === 'income' ? 'Доход' : 'Расход'}</span></span></div>
              <div class="lf-detail-row"><span class="lf-detail-key">Категория</span><span class="lf-detail-val"><span class="lf-badge ${cat.badge}">${esc(cat.label)}</span></span></div>
              <div class="lf-detail-row"><span class="lf-detail-key">Товар / Назначение</span><span class="lf-detail-val">${esc(tx.item)}</span></div>
              <div class="lf-detail-row"><span class="lf-detail-key">${tx.type === 'income' ? 'Игрок' : 'Контрагент'}</span><span class="lf-detail-val">${esc(maskPlayer ? 'Скрыто правами' : tx.counterparty)}</span></div>
              <div class="lf-detail-row"><span class="lf-detail-key">Сервер</span><span class="lf-detail-val">${esc(tx.server)}</span></div>
              <div class="lf-detail-row"><span class="lf-detail-key">Метод оплаты</span><span class="lf-detail-val">${esc(tx.method)}</span></div>
              <div class="lf-detail-row"><span class="lf-detail-key">Базовая сумма (RUB)</span><span class="lf-detail-val lf-mono">${hideMoney ? '•••' : esc(formatMoney(tx.amount, 'RUB'))}</span></div>
              <div class="lf-detail-row"><span class="lf-detail-key">Примечание</span><span class="lf-detail-val">${esc(tx.note || '—')}</span></div>
            </div>
          </div>
          <div class="lf-panel-foot">
            ${canManage ? `
              <button type="button" class="lf-btn lf-btn-danger" data-lf-delete-tx="${esc(tx.id)}">${icon('trash', 13)} Удалить</button>
              <button type="button" class="lf-btn lf-btn-primary" data-lf-edit-tx="${esc(tx.id)}">${icon('edit', 13)} Редактировать</button>
            ` : `
              <span class="lf-cell-sub">${icon('lock', 12)} Только просмотр для текущей роли</span>
              <button type="button" class="lf-btn" data-lf-close-overlay="1">Закрыть</button>
            `}
          </div>
        </div>
      </div>
    `;
  }

  function renderModalHtml() {
    if (!S.modalMode) return '';
    if (!hasPerm('manage_entries')) { S.modalMode = null; return ''; }

    const isEdit = S.modalMode === 'edit';
    const existing = isEdit ? S.transactions.find((x) => x.id === S.modalTxId) : null;
    const type = S.modalFormType || (existing ? existing.type : 'income');
    const cats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const activeCat = existing && cats.some((c) => c.id === existing.category) ? existing.category : cats[0].id;

    const valDate = existing ? existing.date : daysAgoIso(0);
    const valItem = existing ? existing.item : '';
    const valParty = existing ? existing.counterparty : '';
    const valServer = existing ? existing.server : (type === 'expense' ? 'Общая инфраструктура' : 'Laconio Paxmain');
    const valMethod = existing ? existing.method : (type === 'expense' ? 'Расчётный счёт' : 'ЮKassa / СБП');
    const valStatus = existing ? existing.status : 'completed';
    const valAmount = existing ? existing.amount : '';
    const valNote = existing ? existing.note : '';

    return `
      <div class="lf-overlay is-center" data-lf-backdrop="modal">
        <div class="lf-modal" role="dialog" aria-modal="true" aria-label="${isEdit ? 'Редактировать операцию' : 'Новая операция'}">
          <div class="lf-panel-head">
            <h3 class="lf-panel-title">${isEdit ? `Редактирование ${esc(existing ? existing.id : '')}` : 'Новая финансовая операция'}</h3>
            <button type="button" class="lf-btn lf-btn-ghost lf-btn-sm" data-lf-close-overlay="1">${icon('close', 15)}</button>
          </div>
          <form id="lf-tx-form" style="display:flex;flex-direction:column;flex:1;min-height:0">
            <div class="lf-panel-body">
              <div class="lf-seg-group" style="align-self:flex-start">
                <button type="button" class="lf-seg-btn ${type === 'income' ? 'is-active' : ''}" data-lf-modal-type="income">Доход (поступление)</button>
                <button type="button" class="lf-seg-btn ${type === 'expense' ? 'is-active' : ''}" data-lf-modal-type="expense">Расход (выплата / сервис)</button>
              </div>

              <div class="lf-form-grid">
                <label class="lf-field">
                  <span class="lf-field-label">Дата</span>
                  <input type="date" name="date" class="lf-input lf-mono" value="${esc(valDate)}" required />
                </label>
                <label class="lf-field">
                  <span class="lf-field-label">Сумма (в ₽)</span>
                  <input type="number" name="amount" min="1" step="1" class="lf-input lf-mono" value="${esc(valAmount)}" placeholder="1490" required />
                </label>

                <label class="lf-field">
                  <span class="lf-field-label">Категория</span>
                  <select name="category" class="lf-form-select">
                    ${cats.map((c) => `<option value="${esc(c.id)}" ${c.id === activeCat ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
                  </select>
                </label>
                <label class="lf-field">
                  <span class="lf-field-label">Статус</span>
                  <select name="status" class="lf-form-select">
                    <option value="completed" ${valStatus === 'completed' ? 'selected' : ''}>Проведено</option>
                    <option value="pending" ${valStatus === 'pending' ? 'selected' : ''}>Ожидает</option>
                    <option value="refunded" ${valStatus === 'refunded' ? 'selected' : ''}>Возврат</option>
                  </select>
                </label>

                <label class="lf-field is-full">
                  <span class="lf-field-label">${type === 'income' ? 'Товар / SKU' : 'Назначение расхода'}</span>
                  <input type="text" name="item" list="lf-sku-datalist" class="lf-input" value="${esc(valItem)}" placeholder="${type === 'income' ? 'Например: Подписка Laconio+ (30д)' : 'Например: Аренда Hetzner AX102'}" required />
                  <datalist id="lf-sku-datalist">
                    ${KNOWN_SKUS.map((k) => `<option value="${esc(k.name)}"></option>`).join('')}
                  </datalist>
                </label>

                <label class="lf-field">
                  <span class="lf-field-label">${type === 'income' ? 'Ник игрока' : 'Получатель / Контрагент'}</span>
                  <input type="text" name="counterparty" class="lf-input" value="${esc(valParty)}" placeholder="${type === 'income' ? 'ShadowVortex' : 'Иван Морозов / Hetzner'}" required />
                </label>
                <label class="lf-field">
                  <span class="lf-field-label">Сервер</span>
                  <select name="server" class="lf-form-select">
                    ${getAvailableServers(false).map((sv) => `<option value="${esc(sv.id)}" ${sv.id === valServer ? 'selected' : ''}>${esc(sv.name)}</option>`).join('')}
                  </select>
                </label>

                <label class="lf-field is-full">
                  <span class="lf-field-label">Метод оплаты</span>
                  <select name="method" class="lf-form-select">
                    ${PAYMENT_METHODS.map((m) => `<option value="${esc(m)}" ${m === valMethod ? 'selected' : ''}>${esc(m)}</option>`).join('')}
                  </select>
                </label>

                <label class="lf-field is-full">
                  <span class="lf-field-label">Примечание</span>
                  <textarea name="note" class="lf-textarea" placeholder="Комментарий, номер тикета или детали инвойса…">${esc(valNote)}</textarea>
                </label>
              </div>
            </div>
            <div class="lf-panel-foot">
              <button type="button" class="lf-btn" data-lf-close-overlay="1">Отмена</button>
              <button type="submit" class="lf-btn lf-btn-primary">${isEdit ? 'Сохранить изменения' : 'Добавить операцию'}</button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // Custom Docs Integration Bridge (LaconioFinanceDocs)
  // =========================================================================

  function buildDocsHelpers() {
    return {
      esc,
      icon,
      formatMoney,
      currency: S.currency,
      canEdit: hasPerm('manage_entries'),
      canExport: hasPerm('export_data'),
      identity: resolveActiveIdentity(),
      staff: getStaffMembers(),
      activeDocId: S.activeDocId,
      toast,
      openDoc: (pageId) => {
        S.folder = 'custom-doc';
        S.activeDocId = pageId || null;
        S.exportMenuOpen = false;
        saveUiPrefs({ activeDocId: S.activeDocId });
        renderApp({ resetScroll: true });
      },
      closeDoc: () => {
        S.folder = 'overview';
        S.activeDocId = null;
        saveUiPrefs({ activeDocId: null });
        renderApp({ resetScroll: true });
      },
      requestRender: () => renderApp()
    };
  }

  // =========================================================================
  // Master Render
  // =========================================================================

  function renderApp(opts) {
    if (!S.container) return;

    const prevMain = S.container.querySelector('.lf-main');
    const prevScrollTop = (opts && opts.resetScroll) ? 0 : (prevMain ? prevMain.scrollTop : 0);

    // Preserve focused search/input caret across re-renders
    let focusKey = null;
    let focusAttr = 'data-lf-focus-key';
    let selStart = null;
    let selEnd = null;
    const activeEl = document.activeElement;
    if (activeEl && S.container.contains(activeEl) && activeEl.dataset) {
      if (activeEl.dataset.lfFocusKey) {
        focusKey = activeEl.dataset.lfFocusKey;
        focusAttr = 'data-lf-focus-key';
      } else if (activeEl.dataset.lfdFocusKey) {
        focusKey = activeEl.dataset.lfdFocusKey;
        focusAttr = 'data-lfd-focus-key';
      }
      if (focusKey) {
        try {
          selStart = activeEl.selectionStart;
          selEnd = activeEl.selectionEnd;
        } catch (_) {}
      }
    }

    const docs = window.LaconioFinanceDocs || null;
    const docsHelpers = buildDocsHelpers();

    const identity = resolveActiveIdentity();
    const filteredAll = filterTransactions(S.transactions);
    const visibleLedgerCount = filteredAll.filter((tx) => (tx.type === 'income' && hasPerm('view_revenue')) || (tx.type === 'expense' && hasPerm('view_expenses'))).length;
    const skuCount = buildSkuAnalytics(filteredAll).length;
    const playerCount = buildPlayerAnalytics(filteredAll).length;
    const expenseCount = filteredAll.filter((tx) => tx.type === 'expense').length;

    const folders = [
      { id: 'overview', label: 'Обзор', icon: 'chart', count: null, locked: !identity.perms.access },
      { id: 'ledger', label: 'Все операции', icon: 'database', count: visibleLedgerCount, locked: !hasPerm('view_revenue') && !hasPerm('view_expenses') },
      { id: 'catalog', label: 'Подписки и SKU', icon: 'package', count: hasPerm('view_revenue') ? skuCount : null, locked: !hasPerm('view_revenue') },
      { id: 'players', label: 'По игрокам', icon: 'users', count: hasPerm('view_players') ? playerCount : null, locked: !hasPerm('view_players') },
      { id: 'dates', label: 'По датам', icon: 'calendar', count: null, locked: !hasPerm('view_revenue') && !hasPerm('view_expenses') },
      { id: 'expenses', label: 'Расходы и выплаты', icon: 'wallet', count: hasPerm('view_expenses') ? expenseCount : null, locked: !hasPerm('view_expenses') },
      { id: 'permissions', label: 'Права доступа', icon: 'shield', count: S.permsStore.roles.length, locked: false }
    ];

    // Role switcher options (Roles + Personal member overrides)
    const staff = getStaffMembers();
    const ovKeys = Object.keys(S.permsStore.memberOverrides || {});
    const roleOptionsHtml = `
      <optgroup label="Роли">
        ${S.permsStore.roles.map((r) => `<option value="${esc(r.id)}" ${S.activeRoleId === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
      </optgroup>
      ${ovKeys.length ? `
        <optgroup label="Персональный доступ">
          ${ovKeys.map((mId) => {
            const m = staff.find((x) => x.id === mId);
            const val = `member:${mId}`;
            return `<option value="${esc(val)}" ${S.activeRoleId === val ? 'selected' : ''}>${esc(m ? m.name : mId)}</option>`;
          }).join('')}
        </optgroup>
      ` : ''}
    `;

    // Main folder view content
    let mainContentHtml = '';
    if (!identity.perms.access && S.folder !== 'permissions') {
      mainContentHtml = renderRestrictedCard(
        'Доступ к финансовому модулю запрещён',
        `Для роли «${identity.name}» отключён базовый доступ к модулю «Финансовый отчёт». Переключите роль в верхней панели или откройте «Права доступа».`,
        'Доступ к модулю'
      );
    } else {
      switch (S.folder) {
        case 'overview': mainContentHtml = renderOverviewFolder(filteredAll); break;
        case 'ledger': mainContentHtml = renderLedgerFolder(filteredAll); break;
        case 'catalog': mainContentHtml = renderCatalogFolder(filteredAll); break;
        case 'players': mainContentHtml = renderPlayersFolder(filteredAll); break;
        case 'dates': mainContentHtml = renderDatesFolder(filteredAll); break;
        case 'expenses': mainContentHtml = renderExpensesFolder(filteredAll); break;
        case 'permissions': mainContentHtml = renderPermissionsFolder(); break;
        case 'custom-doc':
          mainContentHtml = docs
            ? docs.renderPageWorkspace(S.activeDocId, docsHelpers)
            : renderOverviewFolder(filteredAll);
          break;
        default: mainContentHtml = renderOverviewFolder(filteredAll);
      }
    }

    const grantedCount = PERM_DEFS.filter((p) => identity.perms[p.id]).length;

    S.container.innerHTML = `
      <div class="lf-root">
        <!-- Top Minimalist Toolbar -->
        <div class="lf-toolbar">
          <div class="lf-toolbar-left">
            <div class="lf-seg-group" role="group" aria-label="Период">
              ${PERIOD_PRESETS.map((p) => `
                <button type="button" class="lf-seg-btn ${S.period === p.id ? 'is-active' : ''}" data-lf-period="${p.id}" aria-pressed="${S.period === p.id}" title="${esc(p.title)}">${p.label}</button>
              `).join('')}
            </div>

            ${S.period === 'custom' ? `
              <div class="lf-date-range">
                <span>от</span>
                <input type="date" data-lf-date-bound="from" value="${esc(S.dateFrom)}" aria-label="Дата от" />
                <span>до</span>
                <input type="date" data-lf-date-bound="to" value="${esc(S.dateTo)}" aria-label="Дата до" />
              </div>
            ` : ''}

            <label class="lf-select-wrap" title="Фильтр по серверу">
              <span class="lf-select-icon">${icon('server', 13)}</span>
              <select class="lf-select" data-lf-select="server" aria-label="Сервер">
                ${getAvailableServers(true).map((sv) => `<option value="${esc(sv.id)}" ${S.server === sv.id ? 'selected' : ''}>${esc(sv.name)}</option>`).join('')}
              </select>
              <span class="lf-select-caret">${icon('chevron-down', 12)}</span>
            </label>

            <div class="lf-seg-group" role="group" aria-label="Валюта">
              ${['RUB', 'USD', 'EUR'].map((c) => `
                <button type="button" class="lf-seg-btn lf-mono ${S.currency === c ? 'is-active' : ''}" data-lf-currency="${c}">${CURRENCIES[c].symbol}</button>
              `).join('')}
            </div>
          </div>

          <div class="lf-toolbar-right">
            <label class="lf-select-wrap is-role-pill" title="Переключатель активной роли для проверки прав доступа">
              <span class="lf-role-dot" style="background:${esc(identity.color)}"></span>
              <span class="lf-select-label">Роль:</span>
              <select class="lf-select" data-lf-select="activeRoleId" aria-label="Активная роль">
                ${roleOptionsHtml}
              </select>
              <span class="lf-select-caret">${icon('chevron-down', 12)}</span>
            </label>

            ${hasPerm('export_data') ? `
              <div class="lf-export-wrap">
                <button type="button" class="lf-btn" data-lf-toggle-export="1">
                  ${icon('download', 13)}
                  <span>Экспорт</span>
                  ${icon('chevron-down', 11)}
                </button>
                ${S.exportMenuOpen ? `
                  <div class="lf-dropdown-menu">
                    <button type="button" class="lf-dropdown-item" data-lf-export="csv">${icon('download', 13)} Скачать CSV (Excel)</button>
                    <button type="button" class="lf-dropdown-item" data-lf-export="json">${icon('download', 13)} Скачать JSON</button>
                  </div>
                ` : ''}
              </div>
            ` : ''}

            ${hasPerm('manage_entries') ? `
              <button type="button" class="lf-btn lf-btn-primary" data-lf-open-create="1">
                ${icon('plus', 13)}
                <span>Операция</span>
              </button>
            ` : ''}
          </div>
        </div>

        <!-- Main Shell -->
        <div class="lf-shell">
          <aside class="lf-sidebar" aria-label="Папки отчёта">
            <div class="lf-sidebar-top">
              <div>
                <div class="lf-nav-section-title">Папки отчёта</div>
                <nav class="lf-nav-list">
                  ${folders.map((f) => `
                    <button type="button" class="lf-nav-item ${S.folder === f.id ? 'is-active' : ''} ${f.locked ? 'is-locked' : ''}" data-lf-folder="${f.id}">
                      <span class="lf-nav-icon">${icon(f.icon, 14)}</span>
                      <span class="lf-nav-label">${esc(f.label)}</span>
                      ${f.locked
                        ? `<span class="lf-nav-lock" title="Нет доступа для текущей роли">${icon('lock', 12)}</span>`
                        : (f.count !== null ? `<span class="lf-nav-count">${f.count}</span>` : '')}
                    </button>
                  `).join('')}
                </nav>
              </div>
              ${docs ? docs.renderSidebarSection(S.folder === 'custom-doc' ? S.activeDocId : null, docsHelpers) : ''}
            </div>

            <div class="lf-sidebar-footer">
              <div class="lf-role-summary-card">
                <div class="lf-role-summary-head">
                  <span style="display:inline-flex;align-items:center;gap:6px">
                    <span class="lf-role-dot" style="background:${esc(identity.color)}"></span>
                    <span>${esc(identity.shortName)}</span>
                  </span>
                  <span class="lf-mono" style="font-size:11px;color:var(--text-muted)">${grantedCount}/${PERM_DEFS.length}</span>
                </div>
                <div class="lf-role-summary-meta">
                  ${grantedCount === PERM_DEFS.length ? 'Полный доступ ко всем разделам и операциям' : 'Применены ограничения прав доступа роли'}
                </div>
              </div>
              <button type="button" class="lf-btn lf-btn-ghost lf-btn-sm" data-lf-reset-demo="1" style="justify-content:flex-start">
                ${icon('refresh', 12)}
                <span>Сбросить демо-данные</span>
              </button>
            </div>
          </aside>

          <section class="lf-main">
            ${mainContentHtml}
          </section>
        </div>

        ${renderDrawerHtml()}
        ${renderModalHtml()}
        ${docs ? docs.renderModals(docsHelpers) : ''}
      </div>
    `;

    // Restore main scroll position across re-renders
    const nextMain = S.container.querySelector('.lf-main');
    if (nextMain && prevScrollTop > 0) {
      nextMain.scrollTop = prevScrollTop;
    }

    // Restore input focus if needed
    if (focusKey) {
      const el = S.container.querySelector(`[${focusAttr}="${focusKey}"]`);
      if (el) {
        el.focus();
        try {
          if (selStart !== null && selEnd !== null) el.setSelectionRange(selStart, selEnd);
        } catch (_) {}
      }
    }

    // Keep cashflow SVG sized 1:1 with its container for crisp typography
    attachCashflowResizeObserver();
  }

  // =========================================================================
  // Delegated Event Handling
  // =========================================================================

  function bindContainerEvents(container) {
    if (container.__lfBound) return;
    container.__lfBound = true;

    container.addEventListener('click', (e) => {
      const target = e.target;

      // Custom Financial Docs click delegation
      if (window.LaconioFinanceDocs && window.LaconioFinanceDocs.handleClick(e, container, buildDocsHelpers())) {
        return;
      }

      // Backdrop close
      const backdrop = target.closest('[data-lf-backdrop]');
      if (backdrop && target === backdrop) {
        S.drawerTxId = null;
        S.modalMode = null;
        renderApp();
        return;
      }

      const closeOv = target.closest('[data-lf-close-overlay]');
      if (closeOv) {
        S.drawerTxId = null;
        S.modalMode = null;
        renderApp();
        return;
      }

      // Period buttons
      const periodBtn = target.closest('[data-lf-period]');
      if (periodBtn) {
        const nextPeriod = periodBtn.dataset.lfPeriod;
        if (VALID_PERIODS.includes(nextPeriod)) {
          S.period = nextPeriod;
          saveUiPrefs({ period: S.period });
          renderApp();
        }
        return;
      }

      // Cashflow chart time granularity switcher
      const granularityBtn = target.closest('[data-lf-chart-granularity]');
      if (granularityBtn) {
        const nextGran = granularityBtn.dataset.lfChartGranularity;
        if (VALID_GRANULARITIES.includes(nextGran) && S.chartGranularity !== nextGran) {
          S.chartGranularity = nextGran;
          saveUiPrefs({ chartGranularity: S.chartGranularity });
          renderApp();
        }
        return;
      }

      // Currency buttons
      const curBtn = target.closest('[data-lf-currency]');
      if (curBtn) {
        S.currency = curBtn.dataset.lfCurrency;
        saveUiPrefs({ currency: S.currency });
        renderApp();
        return;
      }

      // Cashflow chart mode switcher
      const chartModeBtn = target.closest('[data-lf-chart-mode]');
      if (chartModeBtn) {
        const nextMode = chartModeBtn.dataset.lfChartMode;
        if (CHART_MODES.includes(nextMode) && S.chartMode !== nextMode) {
          S.chartMode = nextMode;
          saveUiPrefs({ chartMode: S.chartMode });
          renderApp();
        }
        return;
      }

      // Cashflow chart legend series toggle
      const chartSeriesBtn = target.closest('[data-lf-chart-series]');
      if (chartSeriesBtn) {
        const key = chartSeriesBtn.dataset.lfChartSeries;
        const canInc = hasPerm('view_revenue');
        const canExp = hasPerm('view_expenses');
        const { allowed, vis } = getActiveChartSeries(canInc, canExp);
        if (!allowed[key]) return;
        const visibleCount = Object.keys(vis).filter((k) => vis[k]).length;
        if (vis[key] && visibleCount <= 1) return; // keep at least one series visible
        S.chartSeries[key] = !vis[key];
        saveUiPrefs({ chartSeries: S.chartSeries });
        renderApp();
        return;
      }

      // Folder nav
      const folderBtn = target.closest('[data-lf-folder]');
      if (folderBtn) {
        S.folder = folderBtn.dataset.lfFolder;
        S.exportMenuOpen = false;
        renderApp();
        return;
      }

      // Role quick switch
      const switchRoleBtn = target.closest('[data-lf-switch-role]');
      if (switchRoleBtn) {
        S.activeRoleId = switchRoleBtn.dataset.lfSwitchRole;
        saveUiPrefs({ activeRoleId: S.activeRoleId });
        toast(`Активная роль: ${resolveActiveIdentity().name}`, 'info');
        renderApp();
        return;
      }

      // Export menu toggle & items
      const expToggle = target.closest('[data-lf-toggle-export]');
      if (expToggle) {
        e.stopPropagation();
        S.exportMenuOpen = !S.exportMenuOpen;
        renderApp();
        return;
      }

      const expBtn = target.closest('[data-lf-export]');
      if (expBtn) {
        S.exportMenuOpen = false;
        exportFiltered(expBtn.dataset.lfExport);
        renderApp();
        return;
      }

      // Create operation modal
      const createBtn = target.closest('[data-lf-open-create]');
      if (createBtn) {
        if (!hasPerm('manage_entries')) {
          toast('Нет прав на добавление операций', 'error');
          return;
        }
        S.modalMode = 'create';
        S.modalTxId = null;
        S.modalFormType = S.folder === 'expenses' ? 'expense' : 'income';
        S.exportMenuOpen = false;
        renderApp();
        return;
      }

      // Modal type toggle
      const modalTypeBtn = target.closest('[data-lf-modal-type]');
      if (modalTypeBtn) {
        S.modalFormType = modalTypeBtn.dataset.lfModalType;
        renderApp();
        return;
      }

      // Open tx drawer
      const openTxRow = target.closest('[data-lf-open-tx]');
      if (openTxRow) {
        S.drawerTxId = openTxRow.dataset.lfOpenTx;
        renderApp();
        return;
      }

      // Edit tx from drawer
      const editTxBtn = target.closest('[data-lf-edit-tx]');
      if (editTxBtn) {
        if (!hasPerm('manage_entries')) return;
        const tx = S.transactions.find((x) => x.id === editTxBtn.dataset.lfEditTx);
        if (!tx) return;
        S.drawerTxId = null;
        S.modalMode = 'edit';
        S.modalTxId = tx.id;
        S.modalFormType = tx.type;
        renderApp();
        return;
      }

      // Delete tx from drawer
      const delTxBtn = target.closest('[data-lf-delete-tx]');
      if (delTxBtn) {
        if (!hasPerm('manage_entries')) return;
        const id = delTxBtn.dataset.lfDeleteTx;
        if (!window.confirm(`Удалить операцию ${id}?`)) return;
        S.transactions = S.transactions.filter((x) => x.id !== id);
        saveTransactions(S.transactions);
        S.drawerTxId = null;
        toast(`Операция ${id} удалена`, 'info');
        renderApp();
        return;
      }

      // Breakdown category click jump
      const jumpCat = target.closest('[data-lf-jump-cat]');
      if (jumpCat) {
        const catId = jumpCat.dataset.lfJumpCat;
        const tgtFolder = jumpCat.dataset.lfJumpFolder;
        if (tgtFolder === 'expenses') {
          S.folder = 'expenses';
          S.expenseTab = catId;
        } else {
          S.folder = 'ledger';
          S.ledgerFilter = catId;
          S.ledgerSkuFilter = '';
        }
        renderApp();
        return;
      }

      // Ledger quick filter pills
      const ledgerPill = target.closest('[data-lf-ledger-filter]');
      if (ledgerPill) {
        S.ledgerFilter = ledgerPill.dataset.lfLedgerFilter;
        renderApp();
        return;
      }

      const clearSkuBtn = target.closest('[data-lf-clear-sku-filter]');
      if (clearSkuBtn) {
        S.ledgerSkuFilter = '';
        renderApp();
        return;
      }

      // Table column sorting
      const sortTh = target.closest('[data-lf-sort]');
      if (sortTh) {
        const [scope, key] = sortTh.dataset.lfSort.split(':');
        if (scope === 'ledger') {
          if (S.ledgerSortKey === key) S.ledgerSortDir = S.ledgerSortDir === 'asc' ? 'desc' : 'asc';
          else { S.ledgerSortKey = key; S.ledgerSortDir = key === 'amount' || key === 'date' ? 'desc' : 'asc'; }
        } else if (scope === 'catalog') {
          if (S.catalogSortKey === key) S.catalogSortDir = S.catalogSortDir === 'asc' ? 'desc' : 'asc';
          else { S.catalogSortKey = key; S.catalogSortDir = key === 'name' ? 'asc' : 'desc'; }
        } else if (scope === 'players') {
          if (S.playerSortKey === key) S.playerSortDir = S.playerSortDir === 'asc' ? 'desc' : 'asc';
          else { S.playerSortKey = key; S.playerSortDir = key === 'nick' ? 'asc' : 'desc'; }
        }
        renderApp();
        return;
      }

      // Catalog tabs & SKU drilldown
      const catTab = target.closest('[data-lf-catalog-tab]');
      if (catTab) {
        S.catalogTab = catTab.dataset.lfCatalogTab;
        renderApp();
        return;
      }

      const selSku = target.closest('[data-lf-select-sku]');
      if (selSku) {
        const val = selSku.dataset.lfSelectSku;
        S.selectedSku = S.selectedSku === val ? '' : val;
        renderApp();
        return;
      }

      const openSkuLedger = target.closest('[data-lf-open-sku-ledger]');
      if (openSkuLedger) {
        S.ledgerSkuFilter = openSkuLedger.dataset.lfOpenSkuLedger;
        S.ledgerFilter = 'all';
        S.ledgerSearch = '';
        S.folder = 'ledger';
        renderApp();
        return;
      }

      // Player card navigation
      const selPlayer = target.closest('[data-lf-select-player]');
      if (selPlayer) {
        S.selectedPlayer = selPlayer.dataset.lfSelectPlayer;
        renderApp();
        return;
      }

      // Dates mode & expand/collapse
      const dateModeBtn = target.closest('[data-lf-date-mode]');
      if (dateModeBtn) {
        S.dateGroupMode = dateModeBtn.dataset.lfDateMode;
        S.expandedDates = {};
        renderApp();
        return;
      }

      const toggleDateRow = target.closest('[data-lf-toggle-date]');
      if (toggleDateRow) {
        const k = toggleDateRow.dataset.lfToggleDate;
        S.expandedDates[k] = !S.expandedDates[k];
        renderApp();
        return;
      }

      const toggleAllDates = target.closest('[data-lf-toggle-all-dates]');
      if (toggleAllDates) {
        const open = toggleAllDates.dataset.lfToggleAllDates === '1';
        const filtered = filterTransactions(S.transactions);
        S.expandedDates = {};
        if (open) {
          filtered.forEach((tx) => {
            const k = S.dateGroupMode === 'month' ? tx.date.slice(0, 7) : tx.date;
            S.expandedDates[k] = true;
          });
        }
        renderApp();
        return;
      }

      // Expenses tabs
      const expTab = target.closest('[data-lf-expense-tab]');
      if (expTab) {
        S.expenseTab = expTab.dataset.lfExpenseTab;
        renderApp();
        return;
      }

      // RBAC: Toggle role permission
      const togglePerm = target.closest('[data-lf-toggle-perm]');
      if (togglePerm) {
        if (!hasPerm('manage_permissions')) return;
        const [roleId, permId] = togglePerm.dataset.lfTogglePerm.split(':');
        const role = S.permsStore.roles.find((r) => r.id === roleId);
        if (!role || role.locked) return;
        role.perms[permId] = !role.perms[permId];
        savePermsStore(S.permsStore);
        renderApp();
        return;
      }

      // RBAC: Add custom role
      const addRoleBtn = target.closest('[data-lf-add-role]');
      if (addRoleBtn) {
        if (!hasPerm('manage_permissions')) return;
        const name = S.newRoleName.trim();
        if (!name) {
          toast('Введите название новой роли', 'error');
          return;
        }
        const tpl = getRoleById(S.newRoleTemplate);
        const id = 'custom_' + Date.now().toString(36);
        S.permsStore.roles.push({
          id,
          name,
          badge: name.slice(0, 5).toUpperCase(),
          color: hashColor(name),
          locked: false,
          builtin: false,
          perms: clone(tpl.perms)
        });
        S.newRoleName = '';
        savePermsStore(S.permsStore);
        toast(`Роль «${name}» добавлена`, 'success');
        renderApp();
        return;
      }

      // RBAC: Delete custom role
      const delRoleBtn = target.closest('[data-lf-delete-role]');
      if (delRoleBtn) {
        if (!hasPerm('manage_permissions')) return;
        const id = delRoleBtn.dataset.lfDeleteRole;
        S.permsStore.roles = S.permsStore.roles.filter((r) => r.id !== id || r.builtin);
        if (S.activeRoleId === id) S.activeRoleId = 'owner';
        savePermsStore(S.permsStore);
        toast('Пользовательская роль удалена', 'info');
        renderApp();
        return;
      }

      // RBAC: Add personal member override
      const addMemOvBtn = target.closest('[data-lf-add-member-ov]');
      if (addMemOvBtn) {
        if (!hasPerm('manage_permissions')) return;
        const mId = S.selectedMemberToAdd;
        if (!mId) {
          toast('Выберите сотрудника из списка', 'error');
          return;
        }
        const staffList = getStaffMembers();
        const m = staffList.find((x) => x.id === mId);
        const baseRole = getRoleById(m ? m.roleId : 'viewer');
        S.permsStore.memberOverrides[mId] = {
          roleId: baseRole.id,
          customPerms: clone(baseRole.perms)
        };
        S.selectedMemberToAdd = '';
        savePermsStore(S.permsStore);
        toast(`Добавлен персональный доступ для ${m ? m.name : mId}`, 'success');
        renderApp();
        return;
      }

      // RBAC: Toggle member permission
      const toggleMemPerm = target.closest('[data-lf-toggle-member-perm]');
      if (toggleMemPerm) {
        if (!hasPerm('manage_permissions')) return;
        const [mId, permId] = toggleMemPerm.dataset.lfToggleMemberPerm.split(':');
        const ov = S.permsStore.memberOverrides[mId];
        if (!ov) return;
        ov.customPerms = ov.customPerms || clone(getRoleById(ov.roleId).perms);
        ov.customPerms[permId] = !ov.customPerms[permId];
        savePermsStore(S.permsStore);
        renderApp();
        return;
      }

      // RBAC: Remove member override
      const remMemOv = target.closest('[data-lf-remove-member-ov]');
      if (remMemOv) {
        if (!hasPerm('manage_permissions')) return;
        const mId = remMemOv.dataset.lfRemoveMemberOv;
        delete S.permsStore.memberOverrides[mId];
        if (S.activeRoleId === `member:${mId}`) S.activeRoleId = 'owner';
        savePermsStore(S.permsStore);
        toast('Персональный доступ сброшен', 'info');
        renderApp();
        return;
      }

      // Reset permissions
      const resetPermsBtn = target.closest('[data-lf-reset-perms]');
      if (resetPermsBtn) {
        if (!hasPerm('manage_permissions')) return;
        if (!window.confirm('Сбросить матрицу прав доступа к значениям по умолчанию?')) return;
        S.permsStore = buildDefaultPermsStore();
        S.activeRoleId = 'owner';
        savePermsStore(S.permsStore);
        saveUiPrefs({ activeRoleId: 'owner' });
        toast('Права доступа сброшены', 'info');
        renderApp();
        return;
      }

      // Reset demo transactions
      const resetDemoBtn = target.closest('[data-lf-reset-demo]');
      if (resetDemoBtn) {
        if (!window.confirm('Восстановить исходный демо-набор финансовых операций (~58 записей)?')) return;
        S.transactions = buildSeedTransactions();
        saveTransactions(S.transactions);
        S.drawerTxId = null;
        S.modalMode = null;
        toast('Демо-данные восстановлены', 'success');
        renderApp();
        return;
      }
    });

    // Select & Date bound changes
    container.addEventListener('change', (e) => {
      if (window.LaconioFinanceDocs && window.LaconioFinanceDocs.handleChange(e, container, buildDocsHelpers())) {
        return;
      }
      const el = e.target;
      if (el.dataset.lfSelect) {
        const key = el.dataset.lfSelect;
        S[key] = el.value;
        if (key === 'server' || key === 'activeRoleId') {
          saveUiPrefs({ [key]: el.value });
        }
        if (key === 'activeRoleId') {
          toast(`Переключено на роль: ${resolveActiveIdentity().name}`, 'info');
        }
        renderApp();
        return;
      }
      if (el.dataset.lfDateBound) {
        if (el.dataset.lfDateBound === 'from') S.dateFrom = el.value;
        if (el.dataset.lfDateBound === 'to') S.dateTo = el.value;
        saveUiPrefs({ dateFrom: S.dateFrom, dateTo: S.dateTo });
        renderApp();
        return;
      }
    });

    // Live inputs
    container.addEventListener('input', (e) => {
      if (window.LaconioFinanceDocs && window.LaconioFinanceDocs.handleInput(e, container, buildDocsHelpers())) {
        return;
      }
      const el = e.target;
      if (el.dataset.lfInput) {
        S[el.dataset.lfInput] = el.value;
        renderApp();
      }
    });

    // Create / Edit Operation Form Submit
    container.addEventListener('submit', (e) => {
      if (window.LaconioFinanceDocs && window.LaconioFinanceDocs.handleSubmit(e, container, buildDocsHelpers())) {
        return;
      }
      const form = e.target;
      if (form.id !== 'lf-tx-form') return;
      e.preventDefault();
      if (!hasPerm('manage_entries')) return;

      const fd = new FormData(form);
      const amount = Math.round(Number(fd.get('amount') || 0));
      const item = String(fd.get('item') || '').trim();
      const counterparty = String(fd.get('counterparty') || '').trim();

      if (!item || !counterparty || amount <= 0) {
        toast('Заполните название, контрагента и корректную сумму', 'error');
        return;
      }

      const selectedServerName = String(fd.get('server') || 'Laconio Paxmain');
      const payload = {
        date: String(fd.get('date') || daysAgoIso(0)),
        type: S.modalFormType,
        category: String(fd.get('category') || (S.modalFormType === 'income' ? 'subscriptions' : 'payroll')),
        item,
        counterparty,
        server: selectedServerName,
        serverId: inferServerId(selectedServerName),
        serverName: selectedServerName,
        method: String(fd.get('method') || 'ЮKassa / СБП'),
        status: String(fd.get('status') || 'completed'),
        amount,
        note: String(fd.get('note') || '').trim()
      };

      if (S.modalMode === 'edit' && S.modalTxId) {
        const idx = S.transactions.findIndex((x) => x.id === S.modalTxId);
        if (idx >= 0) {
          S.transactions[idx] = Object.assign({}, S.transactions[idx], payload);
          saveTransactions(S.transactions);
          toast(`Операция ${S.modalTxId} обновлена`, 'success');
        }
      } else {
        const nextNum = S.transactions.reduce((max, t) => {
          const m = Number(String(t.id).replace(/\D+/g, '')) || 1000;
          return Math.max(max, m);
        }, 1099) + 1;
        const newTx = Object.assign({ id: `FIN-${nextNum}` }, payload);
        S.transactions.unshift(newTx);
        saveTransactions(S.transactions);
        toast(`Добавлена операция ${newTx.id}`, 'success');
      }

      S.modalMode = null;
      S.modalTxId = null;
      renderApp();
    });

    // Interactive SVG Chart Hover Tooltip, Crosshair & Active Dots
    const hideCashflowHover = (wrap) => {
      if (!wrap) return;
      const tip = wrap.querySelector('[data-lf-tooltip]');
      if (tip) tip.classList.remove('is-visible');
      const ch = wrap.querySelector('[data-lf-crosshair]');
      if (ch) ch.style.display = 'none';
      const hc = wrap.querySelector('[data-lf-hover-col]');
      if (hc) hc.style.display = 'none';
      wrap.querySelectorAll('[data-lf-hover-dot]').forEach((d) => { d.style.display = 'none'; });
    };

    container.addEventListener('mousemove', (e) => {
      if (window.LaconioFinanceDocs && window.LaconioFinanceDocs.handleMouseMove(e, container)) {
        return;
      }
      const wrap = e.target.closest('[data-lf-chart="cashflow"]');
      if (!wrap) return;
      const hit = e.target.closest('.lf-chart-hit[data-lf-idx]');
      const meta = S.lastChartMeta;
      const tip = wrap.querySelector('[data-lf-tooltip]');
      if (!tip || !meta || !hit) {
        hideCashflowHover(wrap);
        return;
      }

      const idx = Number(hit.dataset.lfIdx);
      const pt = meta.points && meta.points[idx];
      if (!pt) {
        hideCashflowHover(wrap);
        return;
      }

      const ch = wrap.querySelector('[data-lf-crosshair]');
      if (ch) {
        ch.setAttribute('x1', pt.x.toFixed(1));
        ch.setAttribute('x2', pt.x.toFixed(1));
        ch.style.display = '';
      }
      const hc = wrap.querySelector('[data-lf-hover-col]');
      if (hc && (meta.mode === 'bars' || meta.mode === 'diverging')) {
        hc.setAttribute('x', pt.colX.toFixed(1));
        hc.setAttribute('width', pt.colW.toFixed(1));
        hc.style.display = '';
      } else if (hc) {
        hc.style.display = 'none';
      }

      const dotEls = wrap.querySelectorAll('[data-lf-hover-dot]');
      dotEls.forEach((dotEl, di) => {
        const d = pt.dots && pt.dots[di];
        if (d) {
          dotEl.setAttribute('cx', pt.x.toFixed(1));
          dotEl.setAttribute('cy', d.y.toFixed(1));
          dotEl.setAttribute('fill', d.color);
          dotEl.style.display = '';
        } else {
          dotEl.style.display = 'none';
        }
      });

      const incStr = meta.canInc ? esc(formatMoney(pt.income, S.currency)) : 'Скрыто';
      const expStr = meta.canExp ? esc(formatMoney(pt.expense, S.currency)) : 'Скрыто';
      const netStr = (meta.canInc && meta.canExp) ? esc(formatMoney(pt.net, S.currency, { forcePlus: true })) : 'Скрыто';
      const rows = [];

      if (meta.mode === 'cumulative') {
        if (meta.canInc) {
          rows.push(`<div class="lf-tt-row"><span class="lf-tt-label"><span class="lf-tt-dot" style="background:var(--lf-income)"></span>Накопл. доходы</span><span class="lf-tt-val is-inc">${esc(formatMoney(pt.cumIncome, S.currency))}</span></div>`);
        }
        if (meta.canExp) {
          rows.push(`<div class="lf-tt-row"><span class="lf-tt-label"><span class="lf-tt-dot" style="background:var(--lf-expense)"></span>Накопл. расходы</span><span class="lf-tt-val is-exp">${esc(formatMoney(pt.cumExpense, S.currency))}</span></div>`);
        }
        if (meta.canInc && meta.canExp) {
          rows.push(`<div class="lf-tt-row"><span class="lf-tt-label"><span class="lf-tt-dot" style="background:var(--lf-net)"></span>Накопл. прибыль</span><span class="lf-tt-val is-net">${esc(formatMoney(pt.cumNet, S.currency, { forcePlus: true }))}</span></div>`);
        }
        rows.push('<div class="lf-tt-sep"></div>');
        if (meta.canInc) rows.push(`<div class="lf-tt-row is-sub"><span>За период (доход)</span><span>${incStr}</span></div>`);
        if (meta.canExp) rows.push(`<div class="lf-tt-row is-sub"><span>За период (расход)</span><span>${expStr}</span></div>`);
      } else if (meta.mode === 'baseline') {
        const primaryVal = pt[meta.baselineKey];
        const diff = primaryVal - meta.baselineVal;
        const diffCls = diff >= 0 ? 'is-inc' : 'is-exp';
        const pLabel = meta.baselineKey === 'net' ? 'Чистая прибыль' : (meta.baselineKey === 'income' ? 'Доходы' : 'Расходы');
        rows.push(`<div class="lf-tt-row"><span class="lf-tt-label"><span class="lf-tt-dot" style="background:${diff >= 0 ? 'var(--lf-income)' : 'var(--lf-expense)'}"></span>${pLabel}</span><span class="lf-tt-val ${diffCls}">${esc(formatMoney(primaryVal, S.currency, { forcePlus: meta.baselineKey === 'net' }))}</span></div>`);
        if (meta.baselineVal !== 0) {
          rows.push(`<div class="lf-tt-row is-sub"><span>Отклонение от базы</span><span class="lf-tt-val ${diffCls}">${esc(formatMoney(diff, S.currency, { forcePlus: true }))}</span></div>`);
        }
        if (meta.canInc && meta.canExp) {
          rows.push('<div class="lf-tt-sep"></div>');
          rows.push(`<div class="lf-tt-row is-sub"><span>Доходы</span><span>${incStr}</span></div>`);
          rows.push(`<div class="lf-tt-row is-sub"><span>Расходы</span><span>${expStr}</span></div>`);
        }
      } else {
        if (meta.canInc) {
          rows.push(`<div class="lf-tt-row"><span class="lf-tt-label"><span class="lf-tt-dot" style="background:var(--lf-income)"></span>Доходы</span><span class="lf-tt-val is-inc">${incStr}</span></div>`);
        }
        if (meta.canExp) {
          rows.push(`<div class="lf-tt-row"><span class="lf-tt-label"><span class="lf-tt-dot" style="background:var(--lf-expense)"></span>Расходы</span><span class="lf-tt-val is-exp">${expStr}</span></div>`);
        }
        if (meta.canInc && meta.canExp) {
          rows.push(`<div class="lf-tt-row"><span class="lf-tt-label"><span class="lf-tt-dot" style="background:var(--lf-net)"></span>Чистая прибыль</span><span class="lf-tt-val ${pt.net >= 0 ? 'is-net' : 'is-exp'}">${netStr}</span></div>`);
          if (pt.income > 0) {
            const margin = ((pt.net / pt.income) * 100).toFixed(1);
            rows.push('<div class="lf-tt-sep"></div>');
            rows.push(`<div class="lf-tt-row is-sub"><span>Маржа периода</span><span>${margin}%</span></div>`);
          }
        }
      }

      tip.innerHTML = `<div class="lf-tt-title">${esc(pt.fullLabel)}</div>${rows.join('')}`;

      const rect = wrap.getBoundingClientRect();
      const tipW = 212;
      const tipH = 124;
      let left = e.clientX - rect.left + 16;
      let top = e.clientY - rect.top - 18;
      if (left + tipW > rect.width) left = Math.max(8, e.clientX - rect.left - tipW - 14);
      if (top < 6) top = 6;
      if (top + tipH > rect.height) top = Math.max(6, rect.height - tipH);

      tip.style.left = `${left}px`;
      tip.style.top = `${top}px`;
      tip.classList.add('is-visible');
    });

    container.addEventListener('mouseleave', (e) => {
      if (e.target && e.target.closest && e.target.closest('[data-lf-chart="cashflow"]')) {
        hideCashflowHover(e.target.closest('[data-lf-chart="cashflow"]'));
      } else {
        hideCashflowHover(container.querySelector('[data-lf-chart="cashflow"]'));
      }
      container.querySelectorAll('[data-lfd-tooltip]').forEach((t) => t.classList.remove('is-visible'));
    }, true);
  }

  function bindGlobalListeners() {
    if (!S.boundKeydown) {
      S.boundKeydown = (e) => {
        if (e.key === 'Escape') {
          if (window.LaconioFinanceDocs && window.LaconioFinanceDocs.handleEscape(buildDocsHelpers())) {
            return;
          }
          if (S.drawerTxId || S.modalMode || S.exportMenuOpen) {
            S.drawerTxId = null;
            S.modalMode = null;
            S.exportMenuOpen = false;
            renderApp();
          }
        }
      };
      document.addEventListener('keydown', S.boundKeydown);
    }

    if (!S.boundDocClick) {
      S.boundDocClick = (e) => {
        if (S.exportMenuOpen && !e.target.closest('.lf-export-wrap')) {
          S.exportMenuOpen = false;
          renderApp();
        }
      };
      document.addEventListener('click', S.boundDocClick);
    }
  }

  // =========================================================================
  // Public API Export
  // =========================================================================

  function render(container, ctx) {
    if (!container) return;
    S.container = container;
    S.ctx = ctx || (window.LaconioApp && typeof window.LaconioApp.getContext === 'function' ? window.LaconioApp.getContext() : {});

    bindContainerEvents(container);
    bindGlobalListeners();
    renderApp();
  }

  function destroy() {
    if (S.chartResizeObserver) {
      S.chartResizeObserver.disconnect();
      S.chartResizeObserver = null;
    }
    S.lastChartMeta = null;
    if (S.boundKeydown) {
      document.removeEventListener('keydown', S.boundKeydown);
      S.boundKeydown = null;
    }
    if (S.boundDocClick) {
      document.removeEventListener('click', S.boundDocClick);
      S.boundDocClick = null;
    }
    if (S.container) {
      S.container.innerHTML = '';
      S.container = null;
    }
    S.drawerTxId = null;
    S.modalMode = null;
    S.exportMenuOpen = false;
  }

  function getSummary() {
    const txs = syncLatestTransactions();
    const currencyCode = S.currency && CURRENCIES[S.currency] ? S.currency : 'RUB';
    const cur = CURRENCIES[currencyCode] || CURRENCIES.RUB;
    const conv = (rubVal) => {
      const n = Number(rubVal || 0) * cur.rate;
      return cur.decimals > 0 ? Number(n.toFixed(cur.decimals)) : Math.round(n);
    };

    let revenueRub = 0;
    let expensesRub = 0;
    let pendingCount = 0;
    const monthBuckets = {};
    const catTotals = {};

    txs.forEach((tx) => {
      if (!tx) return;
      const amt = Number(tx.amount || 0);
      if (tx.status === 'pending') pendingCount += 1;
      const ym = String(tx.date || '').slice(0, 7) || formatIsoDate(new Date()).slice(0, 7);
      if (!monthBuckets[ym]) monthBuckets[ym] = { ym, income: 0, expense: 0 };

      if (tx.type === 'income') {
        if (tx.status === 'completed') {
          revenueRub += amt;
          monthBuckets[ym].income += amt;
          const catId = tx.category || 'subscriptions';
          catTotals[catId] = (catTotals[catId] || 0) + amt;
        }
      } else if (tx.type === 'expense') {
        if (tx.status !== 'refunded') {
          expensesRub += amt;
          monthBuckets[ym].expense += amt;
        }
      }
    });

    const netProfitRub = revenueRub - expensesRub;
    const monthlySeries = Object.keys(monthBuckets)
      .sort()
      .slice(-6)
      .map((ym) => {
        const parts = ym.split('-').map(Number);
        const mLabel = RU_MONTHS_SHORT[(parts[1] || 1) - 1] || ym;
        return {
          label: mLabel.charAt(0).toUpperCase() + mLabel.slice(1),
          ym,
          income: conv(monthBuckets[ym].income),
          expense: conv(monthBuckets[ym].expense)
        };
      });

    const categories = INCOME_CATEGORIES.map((c) => ({
      id: c.id,
      label: c.label,
      value: conv(catTotals[c.id] || 0),
      color: c.color
    }))
      .filter((c) => c.value > 0)
      .sort((a, b) => b.value - a.value);

    return {
      currency: cur.code,
      currencySymbol: cur.symbol,
      revenue: conv(revenueRub),
      expenses: conv(expensesRub),
      netProfit: conv(netProfitRub),
      balance: conv(netProfitRub),
      pendingCount,
      monthlySeries,
      categories,
      updatedAt: new Date().toISOString()
    };
  }

  // =========================================================================
  // Server Backup Vault Hooks (v0.22.0)
  // =========================================================================

  function exportServerSnapshot(serverId) {
    const sid = String(serverId || '').trim();
    const txs = syncLatestTransactions();
    const perms = syncLatestPermsStore();
    const matched = sid ? txs.filter((tx) => matchesServer(tx, sid)) : [];
    return {
      version: 1,
      serverId: sid,
      exportedAt: Date.now(),
      transactions: clone(matched),
      perms: clone(perms),
      customDocs: window.LaconioFinanceDocs ? window.LaconioFinanceDocs.exportData() : null
    };
  }

  function importServerSnapshot(targetServerId, snapshot, opts) {
    const sid = String(targetServerId || '').trim();
    const o = opts && typeof opts === 'object' ? opts : {};
    if (!sid || !snapshot || typeof snapshot !== 'object' || !Array.isArray(snapshot.transactions)) {
      return { ok: false, restoredCount: 0, error: 'Invalid finance snapshot' };
    }

    const currentList = syncLatestTransactions();
    const merge = Boolean(o.merge);
    let remaining = merge
      ? currentList.slice()
      : currentList.filter((tx) => !matchesServer(tx, sid));

    const explicitName = o.serverName ? String(o.serverName).trim() : '';
    const resolvedTargetName = resolveServerDisplayName(sid, explicitName);
    const isRemappedServer = Boolean(snapshot.serverId && String(snapshot.serverId).trim() !== sid);

    const restoredTxs = [];
    snapshot.transactions.forEach((raw) => {
      if (!raw || typeof raw !== 'object') return;
      const tx = clone(raw);
      tx.serverId = sid;
      if (explicitName) {
        tx.serverName = explicitName;
        tx.server = explicitName;
      } else if (isRemappedServer && resolvedTargetName && resolvedTargetName !== sid) {
        tx.serverName = resolvedTargetName;
        tx.server = resolvedTargetName;
      } else {
        if (!tx.server) tx.server = resolvedTargetName || sid;
        if (!tx.serverName) tx.serverName = tx.server;
      }
      restoredTxs.push(tx);
    });

    if (merge && restoredTxs.length) {
      const incomingIds = new Set(restoredTxs.map((tx) => String(tx.id || '')).filter(Boolean));
      remaining = remaining.filter((tx) => !(matchesServer(tx, sid) && incomingIds.has(String(tx.id || ''))));
    }

    S.transactions = restoredTxs.concat(remaining);
    saveTransactions(S.transactions);

    if (snapshot.perms && typeof snapshot.perms === 'object' && !o.skipPerms) {
      const defPerms = buildDefaultPermsStore();
      const nextRoles = Array.isArray(snapshot.perms.roles) && snapshot.perms.roles.length > 0
        ? clone(snapshot.perms.roles)
        : defPerms.roles;
      const nextOverrides = snapshot.perms.memberOverrides && typeof snapshot.perms.memberOverrides === 'object'
        ? clone(snapshot.perms.memberOverrides)
        : {};
      S.permsStore = {
        roles: nextRoles,
        memberOverrides: nextOverrides
      };
      savePermsStore(S.permsStore);
    }

    if (snapshot.customDocs && window.LaconioFinanceDocs && typeof window.LaconioFinanceDocs.importData === 'function') {
      window.LaconioFinanceDocs.importData(snapshot.customDocs);
    }

    if (S.drawerTxId && !S.transactions.some((tx) => tx && tx.id === S.drawerTxId)) {
      S.drawerTxId = null;
    }

    if (S.container) {
      renderApp();
    }

    return { ok: true, restoredCount: restoredTxs.length };
  }

  function deleteServerData(serverId) {
    const sid = String(serverId || '').trim();
    if (!sid) return { ok: false, deletedCount: 0 };

    const currentList = syncLatestTransactions();
    const before = currentList.length;
    S.transactions = currentList.filter((tx) => !matchesServer(tx, sid));
    const deletedCount = before - S.transactions.length;

    if (S.server && S.server !== 'all') {
      const deletedAliases = buildServerAliasSet(sid);
      if (deletedAliases.has(S.server)) {
        S.server = 'all';
        saveUiPrefs({ server: 'all' });
      }
    }

    if (snapshot.customDocs && window.LaconioFinanceDocs && typeof window.LaconioFinanceDocs.importData === 'function') {
      window.LaconioFinanceDocs.importData(snapshot.customDocs);
    }

    if (S.drawerTxId && !S.transactions.some((tx) => tx && tx.id === S.drawerTxId)) {
      S.drawerTxId = null;
    }

    saveTransactions(S.transactions);

    if (S.container) {
      renderApp();
    }

    return { ok: true, deletedCount };
  }

  function getServerStats(serverId) {
    const sid = String(serverId || '').trim();
    const txs = syncLatestTransactions();
    let count = 0;
    let revenue = 0;
    let expense = 0;

    if (!sid) return { count, revenue, expense };

    txs.forEach((tx) => {
      if (!tx || !matchesServer(tx, sid)) return;
      count += 1;
      const amt = Number(tx.amount || 0);
      if (tx.type === 'income' && tx.status === 'completed') {
        revenue += amt;
      } else if (tx.type === 'expense' && tx.status !== 'refunded') {
        expense += amt;
      }
    });

    return { count, revenue, expense };
  }

  window.LaconioFinance = {
    render,
    canAccess,
    getSummary,
    destroy,
    exportServerSnapshot,
    importServerSnapshot,
    deleteServerData,
    getServerStats
  };
})();
