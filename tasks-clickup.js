/* ==========================================================================
   CRM Laconio — ClickUp 1:1 Tasks Workspace Module (v0.29.0)
   Exposes window.LaconioClickUpTasks:
     { render(container, ctx, scope), destroy(), openTaskModal(taskId, ctx),
       setViewType(type), toggleSidebar(), getState() }
   All mutations operate directly on srv.spaces, srv.devTasks & srv.clickupConfig
   with IndexedDB persistence (ctx.saveWorkspace) + localStorage backup.
   ========================================================================== */
(function () {
  'use strict';

  const LS_BACKUP_KEY = 'crm_laconio_cu_tasks_v1';
  const MODAL_ROOT_ID = 'cu-tasks-modal-root';

  const SWATCH_COLORS = [
    '#5f55ee', '#3b82f6', '#0ea5e9', '#10b981', '#16a34a',
    '#f59e0b', '#f97316', '#ef4444', '#ec4899', '#8b5cf6', '#64748b', '#87909e'
  ];

  const PRIORITY_META = {
    critical: { id: 'critical', label: 'Критично', short: 'Крит.', color: '#ef4444', rank: 0 },
    high: { id: 'high', label: 'Высокий', short: 'Высок.', color: '#f59e0b', rank: 1 },
    medium: { id: 'medium', label: 'Средний', short: 'Средн.', color: '#3b82f6', rank: 2 },
    low: { id: 'low', label: 'Низкий', short: 'Низк.', color: '#64748b', rank: 3 },
    none: { id: 'none', label: 'Без приоритета', short: '—', color: '#94a3b8', rank: 4 }
  };
  const PRIORITY_ORDER = ['critical', 'high', 'medium', 'low'];

  const VIEW_CATALOG = [
    { type: 'board', label: 'Доска', icon: 'kanban', desc: 'Канбан-колонки с Drag & Drop как в ClickUp и Trello', group: 'tasks' },
    { type: 'list', label: 'Список', icon: 'list', desc: 'Сворачиваемые группы, подзадачи и массовые действия', group: 'tasks' },
    { type: 'overview', label: 'Обзор', icon: 'grid', desc: 'Виджеты, сводка списков, нагрузка и аналитика', group: 'tasks' },
    { type: 'table', label: 'Таблица', icon: 'table', desc: 'Плоская таблица со всеми полями и экспортом CSV', group: 'tasks' },
    { type: 'calendar', label: 'Календарь', icon: 'calendar', desc: 'Месячная сетка сроков с перетаскиванием по дням', group: 'tasks' },
    { type: 'timeline', label: 'Таймлайн', icon: 'clock', desc: 'Диаграмма Ганта и шкала длительности задач', group: 'tasks' },
    { type: 'doc', label: 'Документ', icon: 'file-text', desc: 'Многостраничный документ с блоками, таблицами, кодом и файлами', group: 'docs' },
    { type: 'sheet', label: 'Таблица данных', icon: 'spreadsheet', desc: 'Свободная таблица с типизированными колонками, сортировкой и CSV', group: 'docs' }
  ];

  const WIDGET_CATALOG = [
    { id: 'lists_summary', title: 'Сводка списков', desc: 'Прогресс по всем вложенным спискам и папкам', wide: true },
    { id: 'status_donut', title: 'Распределение по статусам', desc: 'Диаграмма-пончик по текущим статусам', wide: false },
    { id: 'priority_bars', title: 'По приоритетам', desc: 'Количество задач каждого уровня срочности', wide: false },
    { id: 'team_workload', title: 'Нагрузка команды', desc: 'Сколько задач и подзадач на каждом участнике', wide: false },
    { id: 'due_soon', title: 'Просрочено и скоро', desc: 'Задачи с горящим сроком на ближайшие 7 дней', wide: false },
    { id: 'ai_pipeline', title: 'AI и MCP конвейер', desc: 'Задачи от MCP и на проверке разработчика', wide: true },
    { id: 'notes', title: 'Заметки пространства', desc: 'Быстрый блокнот для текущего уровня иерархии', wide: false },
    { id: 'bookmarks', title: 'Статьи Базы знаний', desc: 'Связанные документы для быстрого доступа', wide: false }
  ];

  const DEFAULT_STATUSES = [
    { id: 'backlog', title: 'Бэклог', color: '#87909e', category: 'open' },
    { id: 'in_progress', title: 'В работе', color: '#5f55ee', category: 'active' },
    { id: 'ai_review', title: 'На проверке (ИИ)', color: '#f59e0b', category: 'active', subtitle: 'Закрывает только разработчик' },
    { id: 'done', title: 'Готово', color: '#16a34a', category: 'closed' }
  ];

  const STATUS_TEMPLATES = {
    default: DEFAULT_STATUSES,
    kanban: [
      { id: 'backlog', title: 'К выполнению', color: '#87909e', category: 'open' },
      { id: 'in_progress', title: 'В работе', color: '#3b82f6', category: 'active' },
      { id: 'review', title: 'Ревью', color: '#f59e0b', category: 'active' },
      { id: 'done', title: 'Готово', color: '#16a34a', category: 'closed' }
    ],
    simple: [
      { id: 'backlog', title: 'Открыто', color: '#87909e', category: 'open' },
      { id: 'done', title: 'Закрыто', color: '#16a34a', category: 'closed' }
    ]
  };

  const DEFAULT_CUSTOM_FIELDS = [
    { id: 'cf_estimate', name: 'Оценка (ч)', type: 'number' },
    { id: 'cf_release', name: 'Релиз', type: 'dropdown', options: ['v2.4.2', 'v2.5.0', 'Backlog'] },
    { id: 'cf_progress', name: 'Прогресс %', type: 'progress' }
  ];

  const DEFAULT_AUTOMATIONS = [
    { id: 'auto_1', name: 'MCP-задача → высокий приоритет и тег #mcp', trigger: 'При создании через MCP', action: 'Приоритет: Высокий, тег #mcp', enabled: true },
    { id: 'auto_2', name: 'Все подзадачи закрыты → статус «На проверке (ИИ)»', trigger: 'При закрытии последней подзадачи', action: 'Предложить перевод в ai_review', enabled: true },
    { id: 'auto_3', name: 'Статус «Готово» → снять отметку ожидания ИИ', trigger: 'При смене статуса на closed', action: 'Очистить awaitingHumanApproval', enabled: true }
  ];

  // Runtime module state
  const rt = {
    container: null,
    ctx: null,
    mounted: false,
    scope: { kind: 'all', spaceId: null, folderId: null, listId: null },
    sidebarCollapsed: false,
    sidebarSearch: '',
    collapsedFolders: new Set(),
    collapsedSpaces: new Set(),
    collapsedBoardCols: new Set(),
    collapsedListGroups: new Set(),
    expandedCardSubs: new Set(),
    expandedListSubs: new Set(),
    selectedTaskIds: new Set(),
    lastSelectedTaskId: null,
    inlineComposerCol: null,
    inlineComposerPos: 'bottom', // 'top' | 'bottom'
    addGroupOpen: false,
    editingCardTitleId: null,
    inlineRename: null, // { kind: 'space'|'folder'|'list'|'view'|'col'|'card'|'row', id, spaceId, folderId, value }
    calMonthOffset: 0,
    tlZoom: 'day', // 'day' | 'week'
    popover: null, // { kind, anchorEl, payload }
    ctxMenu: null, // { x, y, kind, payload }
    modal: null, // { kind, payload }
    undoStack: [], // max 25 entries
    undoToastTimer: null,
    searchDebounceTimer: null,
    timer: { taskId: null, startedAt: 0, interval: null },
    listenersAttached: false,
    dndBoundRoot: null
  };

  // =========================================================================
  // Helpers & Safe Context Access
  // =========================================================================

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function svg(name, size) {
    const s = size || 14;
    const p = {
      'chevron-down': '<polyline points="6 9 12 15 18 9"></polyline>',
      'chevron-right': '<polyline points="9 18 15 12 9 6"></polyline>',
      'chevron-left': '<polyline points="15 18 9 12 15 6"></polyline>',
      'plus': '<line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line>',
      'close': '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>',
      'more': '<circle cx="12" cy="12" r="1.5"></circle><circle cx="5" cy="12" r="1.5"></circle><circle cx="19" cy="12" r="1.5"></circle>',
      'star': '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>',
      'star-fill': '<polygon fill="currentColor" points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>',
      'lock': '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>',
      'folder': '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>',
      'list': '<line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line>',
      'kanban': '<rect x="3" y="3" width="18" height="18" rx="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line><line x1="15" y1="3" x2="15" y2="21"></line>',
      'grid': '<rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect>',
      'table': '<rect x="3" y="3" width="18" height="18" rx="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="3" y1="15" x2="21" y2="15"></line><line x1="9" y1="3" x2="9" y2="21"></line>',
      'calendar': '<rect x="3" y="4" width="18" height="18" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>',
      'clock': '<circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>',
      'filter': '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>',
      'sort': '<line x1="4" y1="6" x2="20" y2="6"></line><line x1="4" y1="12" x2="14" y2="12"></line><line x1="4" y1="18" x2="9" y2="18"></line>',
      'layers': '<polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline>',
      'subtask': '<polyline points="9 11 12 14 22 4"></polyline><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>',
      'search': '<circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>',
      'sliders': '<line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line><line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line><line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line><line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line><line x1="17" y1="16" x2="23" y2="16"></line>',
      'zap': '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>',
      'share': '<circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>',
      'settings': '<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>',
      'flag': '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><line x1="4" y1="22" x2="4" y2="15"></line>',
      'tag': '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line>',
      'message': '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>',
      'user': '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle>',
      'users': '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path>',
      'check': '<polyline points="20 6 9 17 4 12"></polyline>',
      'check-circle': '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>',
      'trash': '<polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path>',
      'edit': '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>',
      'copy': '<rect x="9" y="9" width="13" height="13" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>',
      'arrow-right': '<line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline>',
      'book': '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>',
      'panel-left': '<rect x="3" y="3" width="18" height="18" rx="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line>',
      'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line>',
      'play': '<polygon points="5 3 19 12 5 21 5 3"></polygon>',
      'square': '<rect x="6" y="6" width="12" height="12" rx="1"></rect>',
      'sparkles': '<path d="M12 3l1.9 5.8L20 10.7l-5.8 1.9L12 18.5l-1.9-5.9L4 10.7l6.1-1.9L12 3z"></path>',
      'file-text': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><line x1="10" y1="9" x2="8" y2="9"></line>',
      'spreadsheet': '<rect x="3" y="3" width="18" height="18" rx="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="3" y1="15" x2="21" y2="15"></line><line x1="9" y1="3" x2="9" y2="21"></line><line x1="15" y1="9" x2="15" y2="21"></line>',
      'book-open': '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>',
      'grip': '<circle cx="9" cy="5" r="1.2" fill="currentColor" stroke="none"></circle><circle cx="15" cy="5" r="1.2" fill="currentColor" stroke="none"></circle><circle cx="9" cy="12" r="1.2" fill="currentColor" stroke="none"></circle><circle cx="15" cy="12" r="1.2" fill="currentColor" stroke="none"></circle><circle cx="9" cy="19" r="1.2" fill="currentColor" stroke="none"></circle><circle cx="15" cy="19" r="1.2" fill="currentColor" stroke="none"></circle>',
      'pin': '<path d="M12 17v5"></path><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"></path>',
      'volume': '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>',
      'hash': '<line x1="4" y1="9" x2="20" y2="9"></line><line x1="4" y1="15" x2="20" y2="15"></line><line x1="10" y1="3" x2="8" y2="21"></line><line x1="16" y1="3" x2="14" y2="21"></line>',
      'undo': '<path d="M3 7v6h6"></path><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"></path>',
      'external-link': '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line>'
    };
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p[name] || p.list}</svg>`;
  }

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function addDaysIso(iso, days) {
    const base = iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(iso + 'T12:00:00') : new Date();
    base.setHours(12, 0, 0, 0);
    base.setDate(base.getDate() + days);
    return `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(base.getDate()).padStart(2, '0')}`;
  }

  function formatShortDate(iso) {
    if (!iso) return '';
    const today = todayIso();
    if (iso === today) return 'Сегодня';
    if (iso === addDaysIso(today, 1)) return 'Завтра';
    if (iso === addDaysIso(today, -1)) return 'Вчера';
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
      const [, m, d] = iso.split('-');
      const months = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
      return `${Number(d)} ${months[Number(m) - 1] || m}`;
    }
    return iso;
  }

  function getSrv() {
    return rt.ctx && typeof rt.ctx.getActiveServer === 'function' ? rt.ctx.getActiveServer() : null;
  }

  function getUsers() {
    return rt.ctx && typeof rt.ctx.getUsers === 'function' ? rt.ctx.getUsers() : [];
  }

  function getHumanUsers() {
    return getUsers().filter((u) => !u.isAI);
  }

  function getUser(uid) {
    if (!uid) return { id: '', name: 'Не назначен', initials: '?', avatarColor: '#64748b' };
    const found = getUsers().find((u) => u.id === uid);
    return found || { id: uid, name: 'Участник', initials: '?', avatarColor: '#64748b' };
  }

  function getCurrentUser() {
    return rt.ctx && typeof rt.ctx.getCurrentSimUser === 'function'
      ? rt.ctx.getCurrentSimUser()
      : { id: 'u-alexey', name: 'Алексей Волков', initials: 'АВ', avatarColor: '#f59e0b' };
  }

  function getActiveRoleId() {
    return rt.ctx && typeof rt.ctx.getActiveRoleId === 'function' ? rt.ctx.getActiveRoleId() : 'owner';
  }

  function avatarHtml(user, sm) {
    if (rt.ctx && typeof rt.ctx.renderAvatarCircleHtml === 'function' && user && user.id) {
      return rt.ctx.renderAvatarCircleHtml(user, { sm: Boolean(sm) });
    }
    const sz = sm ? 20 : 24;
    const init = esc((user && user.initials) || (user && user.name ? user.name.slice(0, 2).toUpperCase() : '?'));
    const bg = esc((user && user.avatarColor) || '#5f55ee');
    return `<span style="display:inline-flex;align-items:center;justify-content:center;width:${sz}px;height:${sz}px;border-radius:50%;background:${bg};color:#fff;font-size:${sm ? 9 : 10}px;font-weight:700;flex-shrink:0">${init}</span>`;
  }

  function spaceBadgeHtml(space, sizeCls) {
    const color = esc((space && space.color) || '#5f55ee');
    const letter = esc(((space && (space.shortLetter || (space.name || 'S')[0])) || 'S').toUpperCase().slice(0, 2));
    return `<span class="cut-space-badge ${sizeCls || ''}" style="background:${color}">${letter}</span>`;
  }

  function toast(msg, type) {
    if (rt.ctx && typeof rt.ctx.showToast === 'function') rt.ctx.showToast(msg, type || 'info');
  }

  function emitInboxEvent(evt) {
    if (typeof window === 'undefined' || !window.LaconioInbox || typeof window.LaconioInbox.recordEvent !== 'function') return;
    try {
      const srv = getSrv();
      const me = getCurrentUser();
      window.LaconioInbox.recordEvent(
        Object.assign(
          {
            serverId: srv ? srv.id : null,
            actorId: me ? me.id : null
          },
          evt || {}
        )
      );
    } catch (_) {}
  }

  function getFolderLists(folder) {
    if (!folder) return [];
    if (!Array.isArray(folder.lists)) {
      folder.lists = Array.isArray(folder.branches) ? folder.branches : [];
    }
    return folder.lists;
  }

  function scopeKey(scope) {
    const s = scope || rt.scope;
    if (!s || s.kind === 'all') return 'all';
    if (s.kind === 'docs_hub') return 'docs_hub';
    if (s.kind === 'space') return `space:${s.spaceId}`;
    if (s.kind === 'folder') return `folder:${s.spaceId}:${s.folderId}`;
    if (s.kind === 'list') return `list:${s.listId}`;
    return 'all';
  }

  function readBackup() {
    try {
      const raw = window.localStorage.getItem(LS_BACKUP_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function writeBackup(srv) {
    if (!srv) return;
    try {
      const all = readBackup();
      all[srv.id] = {
        clickupConfig: srv.clickupConfig,
        lastScope: rt.scope,
        sidebarCollapsed: rt.sidebarCollapsed
      };
      window.localStorage.setItem(LS_BACKUP_KEY, JSON.stringify(all));
    } catch (_) {}
  }

  function saveAll(skipGlobalSync) {
    const srv = getSrv();
    if (srv) writeBackup(srv);
    if (rt.ctx && typeof rt.ctx.saveWorkspace === 'function') {
      try { rt.ctx.saveWorkspace(); } catch (_) {}
    }
    if (!skipGlobalSync && rt.ctx && typeof rt.ctx.syncGlobalShell === 'function') {
      try { rt.ctx.syncGlobalShell(); } catch (_) {}
    }
  }

  // =========================================================================
  // Undo Stack, Scroll Preservation & Inline Rename Engine
  // =========================================================================

  function hideUndoToast() {
    if (rt.undoToastTimer) {
      clearTimeout(rt.undoToastTimer);
      rt.undoToastTimer = null;
    }
    const el = document.getElementById('cut-undo-toast-el');
    if (el) el.remove();
  }

  function showUndoToast(label) {
    hideUndoToast();
    const el = document.createElement('div');
    el.id = 'cut-undo-toast-el';
    el.className = 'cut-undo-toast';
    el.innerHTML = `
      <span class="cut-undo-toast-text">${esc(label)}</span>
      <button type="button" class="cut-undo-btn" data-cu-action="undo">${svg('undo', 12)} <span>Отменить</span> <kbd>Ctrl+Z</kbd></button>
      <button type="button" class="cut-sb-mini-btn" data-cu-action="dismiss-undo" title="Скрыть">${svg('close', 11)}</button>`;
    document.body.appendChild(el);
    rt.undoToastTimer = setTimeout(hideUndoToast, 6000);
  }

  function pushUndo(label) {
    const srv = getSrv();
    const cfg = ensureConfig();
    if (!srv || !cfg) return;
    try {
      rt.undoStack.push({
        label: label || 'Действие',
        devTasks: JSON.parse(JSON.stringify(srv.devTasks || [])),
        statusesByScope: JSON.parse(JSON.stringify(cfg.statusesByScope || {})),
        spaces: JSON.parse(JSON.stringify(srv.spaces || []))
      });
      if (rt.undoStack.length > 25) rt.undoStack.shift();
      showUndoToast(label || 'Изменение применено');
    } catch (_) {}
  }

  function performUndo() {
    if (!rt.undoStack.length) return false;
    const srv = getSrv();
    const cfg = ensureConfig();
    if (!srv || !cfg) return false;
    const snap = rt.undoStack.pop();
    srv.devTasks = snap.devTasks;
    cfg.statusesByScope = snap.statusesByScope;
    srv.spaces = snap.spaces;
    rt.selectedTaskIds.clear();
    hideUndoToast();
    saveAll();
    renderWorkspace();
    if (rt.modal && rt.modal.kind === 'task') {
      const exists = (srv.devTasks || []).some((t) => t.id === rt.modal.payload.taskId);
      if (exists) renderModal(); else closeModal();
    }
    toast(`Отменено: ${snap.label}`, 'info');
    return true;
  }

  function captureScrollState() {
    if (!rt.container) return null;
    const snap = {
      board: null,
      cols: {},
      sb: null,
      content: null,
      tl: null
    };
    const board = rt.container.querySelector('.cut-board');
    if (board) snap.board = { left: board.scrollLeft, top: board.scrollTop };
    rt.container.querySelectorAll('.cut-col-cards[data-cu-dropzone]').forEach((el) => {
      snap.cols[el.dataset.cuDropzone] = el.scrollTop;
    });
    const sb = rt.container.querySelector('.cut-sb-scroll');
    if (sb) snap.sb = sb.scrollTop;
    const content = rt.container.querySelector('.cut-content');
    if (content) snap.content = { left: content.scrollLeft, top: content.scrollTop };
    const tl = rt.container.querySelector('.cut-tl-scroll');
    if (tl) snap.tl = { left: tl.scrollLeft, top: tl.scrollTop };
    return snap;
  }

  function restoreScrollState(snap) {
    if (!snap || !rt.container) return;
    if (snap.board) {
      const board = rt.container.querySelector('.cut-board');
      if (board) { board.scrollLeft = snap.board.left; board.scrollTop = snap.board.top; }
    }
    if (snap.cols) {
      rt.container.querySelectorAll('.cut-col-cards[data-cu-dropzone]').forEach((el) => {
        const k = el.dataset.cuDropzone;
        if (k in snap.cols) el.scrollTop = snap.cols[k];
      });
    }
    if (snap.sb != null) {
      const sb = rt.container.querySelector('.cut-sb-scroll');
      if (sb) sb.scrollTop = snap.sb;
    }
    if (snap.content) {
      const content = rt.container.querySelector('.cut-content');
      if (content) { content.scrollLeft = snap.content.left; content.scrollTop = snap.content.top; }
    }
    if (snap.tl) {
      const tl = rt.container.querySelector('.cut-tl-scroll');
      if (tl) { tl.scrollLeft = snap.tl.left; tl.scrollTop = snap.tl.top; }
    }
  }

  function isInlineRenaming(kind, id) {
    return Boolean(rt.inlineRename && rt.inlineRename.kind === kind && rt.inlineRename.id === id);
  }

  function startInlineRename(opts) {
    if (!opts || !opts.kind || !opts.id) return;
    closePopover();
    closeContextMenu();
    rt.editingCardTitleId = null;
    rt.inlineRename = {
      kind: opts.kind,
      id: opts.id,
      spaceId: opts.spaceId || null,
      folderId: opts.folderId || null,
      value: String(opts.value || '')
    };
    renderWorkspace();
    requestAnimationFrame(() => {
      const inp = document.getElementById('cut-inline-rename-input');
      if (inp) {
        inp.focus();
        try { inp.select(); } catch (_) {}
      }
    });
  }

  function commitInlineRename(inputEl, cancel) {
    if (!rt.inlineRename) return;
    const st = rt.inlineRename;
    rt.inlineRename = null;
    if (!cancel && inputEl) {
      const val = String(inputEl.value || '').trim();
      if (val && val !== st.value) {
        const srv = getSrv();
        if (st.kind === 'space') {
          const sp = findSpace(st.id);
          if (sp) {
            sp.name = val;
            sp.shortLetter = val[0].toUpperCase();
            saveAll();
          }
        } else if (st.kind === 'folder') {
          const fl = findFolder(st.spaceId, st.id);
          if (fl) {
            fl.name = val;
            saveAll();
          }
        } else if (st.kind === 'list') {
          const info = findListInfo(st.id);
          if (info) {
            info.list.name = val;
            saveAll();
          }
        } else if (st.kind === 'view') {
          const views = ensureScopeViews(rt.scope);
          const vw = views.find((v) => v.id === st.id);
          if (vw) {
            vw.name = val;
            if (window.LaconioTasksDocs) window.LaconioTasksDocs.syncViewRename(vw, val, docsApi());
            saveAll(true);
          }
        } else if (st.kind === 'col') {
          const bucket = getEditableStatusesBucket(rt.scope);
          const col = bucket.find((s) => s.id === st.id);
          if (col) {
            col.title = val;
            saveAll();
          }
        } else if (st.kind === 'card' || st.kind === 'row') {
          const task = ((srv && srv.devTasks) || []).find((x) => x.id === st.id);
          if (task) {
            task.title = val;
            saveAll();
          }
        }
      }
    }
    renderWorkspace();
  }

  function autoGrowTextarea(el) {
    if (!el) return;
    el.style.overflowY = 'hidden';
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight + 2, 36)}px`;
  }

  function updateAllLiveTimers() {
    if (!rt.timer.taskId) return;
    const srv = getSrv();
    const cur = ((srv && srv.devTasks) || []).find((x) => x.id === rt.timer.taskId);
    if (!cur) return;
    const formatted = formatTimerSec((cur.timeTrackedSec || 0) + Math.floor((Date.now() - rt.timer.startedAt) / 1000));
    const modalVal = document.getElementById('cut-tm-timer-val');
    if (modalVal) modalVal.textContent = formatted;
    document.querySelectorAll(`[data-cu-live-timer="${cur.id}"]`).forEach((el) => {
      el.textContent = formatted;
    });
  }

  function toggleTaskTimer(taskId) {
    const srv = getSrv();
    const task = ((srv && srv.devTasks) || []).find((x) => x.id === taskId);
    if (!task) return;
    if (rt.timer.interval) {
      clearInterval(rt.timer.interval);
      rt.timer.interval = null;
    }
    if (rt.timer.taskId === taskId) {
      task.timeTrackedSec = (task.timeTrackedSec || 0) + Math.floor((Date.now() - rt.timer.startedAt) / 1000);
      rt.timer.taskId = null;
      saveAll();
    } else {
      if (rt.timer.taskId) {
        const prev = (srv.devTasks || []).find((x) => x.id === rt.timer.taskId);
        if (prev) prev.timeTrackedSec = (prev.timeTrackedSec || 0) + Math.floor((Date.now() - rt.timer.startedAt) / 1000);
      }
      rt.timer.taskId = taskId;
      rt.timer.startedAt = Date.now();
      rt.timer.interval = setInterval(updateAllLiveTimers, 1000);
    }
    renderWorkspace();
    if (rt.modal && rt.modal.kind === 'task') renderModal();
  }

  // =========================================================================
  // Initialization & Migration of srv.clickupConfig + Task Metadata
  // =========================================================================

  function makeDefaultView(type, name) {
    const meta = VIEW_CATALOG.find((v) => v.type === type) || VIEW_CATALOG[0];
    return {
      id: `v-${type}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      name: name || meta.label,
      pinned: false,
      groupBy: type === 'table' ? 'none' : 'status',
      subtasksMode: 'collapsed', // 'collapsed' | 'expanded' | 'separate'
      sortBy: 'order',
      sortDir: 'asc',
      showClosed: true,
      meMode: false,
      searchQuery: '',
      hideEmptyGroups: false,
      filters: {
        statuses: [],
        priorities: [],
        assignees: [],
        tags: [],
        source: 'all', // 'all' | 'human' | 'mcp'
        dueFilter: 'all', // 'all' | 'overdue' | 'today' | 'week' | 'none'
        hasSubtasks: false
      },
      cardFields: {
        code: true,
        cover: true,
        tags: true,
        dueDate: true,
        priority: true,
        assignee: true,
        subtasks: true,
        comments: true,
        kb: true,
        progress: false,
        customFields: false,
        compact: false
      },
      columns: ['assignee', 'dueDate', 'priority', 'status', 'tags', 'kb', 'source']
    };
  }

  function ensureConfig() {
    const srv = getSrv();
    if (!srv) return null;
    if (!srv.clickupConfig || typeof srv.clickupConfig !== 'object') {
      const backup = readBackup()[srv.id];
      if (backup && backup.clickupConfig && typeof backup.clickupConfig === 'object') {
        srv.clickupConfig = backup.clickupConfig;
      } else {
        srv.clickupConfig = {};
      }
    }
    const cfg = srv.clickupConfig;
    if (!cfg.statusesByScope || typeof cfg.statusesByScope !== 'object') {
      cfg.statusesByScope = { default: JSON.parse(JSON.stringify(DEFAULT_STATUSES)) };
    }
    if (!Array.isArray(cfg.statusesByScope.default) || !cfg.statusesByScope.default.length) {
      cfg.statusesByScope.default = JSON.parse(JSON.stringify(DEFAULT_STATUSES));
    }
    if (!cfg.viewsByScope || typeof cfg.viewsByScope !== 'object') cfg.viewsByScope = {};
    if (!cfg.activeViewByScope || typeof cfg.activeViewByScope !== 'object') cfg.activeViewByScope = {};
    if (!Array.isArray(cfg.favorites)) cfg.favorites = [];
    if (!Array.isArray(cfg.customFields)) cfg.customFields = JSON.parse(JSON.stringify(DEFAULT_CUSTOM_FIELDS));
    if (!cfg.widgetsByScope || typeof cfg.widgetsByScope !== 'object') cfg.widgetsByScope = {};
    if (!cfg.notesByScope || typeof cfg.notesByScope !== 'object') cfg.notesByScope = {};
    if (!Array.isArray(cfg.automations)) cfg.automations = JSON.parse(JSON.stringify(DEFAULT_AUTOMATIONS));

    // Seed realistic dates & metadata once without overwriting user data
    srv.devTasks = Array.isArray(srv.devTasks) ? srv.devTasks : [];
    if (!cfg._datesSeeded) {
      const t = todayIso();
      const offsets = [
        { s: -5, d: -1, est: 6, rel: 'v2.4.2', cov: '#ef4444' },
        { s: -3, d: 0, est: 8, rel: 'v2.4.2', cov: '#5f55ee' },
        { s: -2, d: 3, est: 12, rel: 'v2.5.0', cov: '#3b82f6' },
        { s: -4, d: 1, est: 4, rel: 'v2.4.2', cov: '#f59e0b' },
        { s: -1, d: 4, est: 5, rel: 'v2.5.0', cov: '#10b981' },
        { s: -8, d: -2, est: 3, rel: 'v2.4.2', cov: '#16a34a' },
        { s: 0, d: 6, est: 4, rel: 'v2.5.0', cov: '' },
        { s: -10, d: -3, est: 10, rel: 'v2.4.2', cov: '#ec4899' },
        { s: -2, d: 2, est: 6, rel: 'v2.4.2', cov: '#5f55ee' },
        { s: 1, d: 9, est: 8, rel: 'Backlog', cov: '' }
      ];
      srv.devTasks.forEach((task, idx) => {
        const o = offsets[idx % offsets.length];
        if (!task.dueDate) task.dueDate = addDaysIso(t, o.d);
        if (!task.startDate) task.startDate = addDaysIso(t, o.s);
        if (typeof task.order !== 'number') task.order = (idx + 1) * 10;
        if (task.timeEstimate == null) task.timeEstimate = o.est;
        if (task.timeTrackedSec == null) task.timeTrackedSec = (idx % 3) * 1800;
        if (!task.customFields || typeof task.customFields !== 'object') {
          task.customFields = { cf_estimate: o.est, cf_release: o.rel, cf_progress: task.status === 'done' ? 100 : task.status === 'ai_review' ? 85 : task.status === 'in_progress' ? 45 : 10 };
        }
        if (!Array.isArray(task.checklists)) task.checklists = [];
        if (task.coverColor === undefined && o.cov && idx < 4) task.coverColor = o.cov;
      });
      cfg._datesSeeded = true;
      writeBackup(srv);
    }

    // Ensure every task has required arrays
    srv.devTasks.forEach((task, idx) => {
      if (!Array.isArray(task.tags)) task.tags = [];
      if (!Array.isArray(task.subtasks)) task.subtasks = [];
      if (!Array.isArray(task.comments)) task.comments = [];
      if (!Array.isArray(task.checklists)) task.checklists = [];
      if (!task.customFields || typeof task.customFields !== 'object') task.customFields = {};
      if (typeof task.order !== 'number') task.order = (idx + 1) * 10;
    });

    if (window.LaconioTasksDocs && typeof window.LaconioTasksDocs.ensureConfig === 'function') {
      window.LaconioTasksDocs.ensureConfig(cfg, srv, getCurrentUser());
    }

    return cfg;
  }

  function getStatusesForScope(scope) {
    const cfg = ensureConfig();
    if (!cfg) return DEFAULT_STATUSES;
    const s = scope || rt.scope;
    const list =
      (s && s.kind === 'list' && cfg.statusesByScope[`list:${s.listId}`]) ||
      (s && s.spaceId && cfg.statusesByScope[`space:${s.spaceId}`]) ||
      cfg.statusesByScope.default;
    return Array.isArray(list) && list.length ? list : DEFAULT_STATUSES;
  }

  function getEditableStatusesBucket(scope) {
    const cfg = ensureConfig();
    const s = scope || rt.scope;
    if (s && s.spaceId && cfg.statusesByScope[`space:${s.spaceId}`]) {
      return cfg.statusesByScope[`space:${s.spaceId}`];
    }
    return cfg.statusesByScope.default;
  }

  function getStatusMeta(statusId, scope) {
    const list = getStatusesForScope(scope);
    return (
      list.find((st) => st.id === statusId) ||
      DEFAULT_STATUSES.find((st) => st.id === statusId) || { id: statusId, title: statusId, color: '#87909e', category: 'open' }
    );
  }

  function isClosedStatus(statusId, scope) {
    return getStatusMeta(statusId, scope).category === 'closed';
  }

  function ensureScopeViews(scope) {
    const cfg = ensureConfig();
    const key = scopeKey(scope);
    if (!Array.isArray(cfg.viewsByScope[key]) || !cfg.viewsByScope[key].length) {
      const def =
        scope.kind === 'all' || scope.kind === 'space' || scope.kind === 'folder'
          ? [makeDefaultView('overview', 'Обзор'), makeDefaultView('board', 'Доска'), makeDefaultView('list', 'Список'), makeDefaultView('table', 'Таблица'), makeDefaultView('calendar', 'Календарь'), makeDefaultView('timeline', 'Таймлайн')]
          : [makeDefaultView('board', 'Доска'), makeDefaultView('list', 'Список'), makeDefaultView('overview', 'Обзор'), makeDefaultView('calendar', 'Календарь'), makeDefaultView('timeline', 'Таймлайн')];
      cfg.viewsByScope[key] = def;
    }
    if (scope && scope.kind === 'list' && scope.listId) {
      (cfg.docs || []).forEach((d) => {
        if (d.listId === scope.listId && !cfg.viewsByScope[key].some((v) => v.type === 'doc' && v.docId === d.id)) {
          const vid = d.viewId || `v-doc-${Math.random().toString(36).slice(2, 7)}`;
          d.viewId = vid;
          d.scopeKey = key;
          const vw = makeDefaultView('doc', d.title || 'Документ');
          vw.id = vid;
          vw.docId = d.id;
          cfg.viewsByScope[key].push(vw);
        }
      });
      (cfg.sheets || []).forEach((sh) => {
        if (sh.listId === scope.listId && !cfg.viewsByScope[key].some((v) => v.type === 'sheet' && v.sheetId === sh.id)) {
          const vid = sh.viewId || `v-sheet-${Math.random().toString(36).slice(2, 7)}`;
          sh.viewId = vid;
          sh.scopeKey = key;
          const vw = makeDefaultView('sheet', sh.title || 'Таблица данных');
          vw.id = vid;
          vw.sheetId = sh.id;
          cfg.viewsByScope[key].push(vw);
        }
      });
    }
    let activeId = cfg.activeViewByScope[key];
    if (!activeId || !cfg.viewsByScope[key].some((v) => v.id === activeId)) {
      const pref = scope.kind === 'space' || scope.kind === 'folder' ? 'overview' : 'board';
      const found = cfg.viewsByScope[key].find((v) => v.type === pref) || cfg.viewsByScope[key][0];
      activeId = found.id;
      cfg.activeViewByScope[key] = activeId;
    }
    return cfg.viewsByScope[key];
  }

  function getActiveView(scope) {
    const views = ensureScopeViews(scope || rt.scope);
    const cfg = ensureConfig();
    const activeId = cfg.activeViewByScope[scopeKey(scope || rt.scope)];
    return views.find((v) => v.id === activeId) || views[0];
  }

  function ensureScopeWidgets(scope) {
    const cfg = ensureConfig();
    const key = scopeKey(scope || rt.scope);
    if (!Array.isArray(cfg.widgetsByScope[key])) {
      cfg.widgetsByScope[key] = WIDGET_CATALOG.slice(0, 6).map((w) => ({ id: w.id, wide: w.wide }));
    }
    return cfg.widgetsByScope[key];
  }

  // =========================================================================
  // Hierarchy Lookup & Task Scope Resolution
  // =========================================================================

  function findSpace(spaceId) {
    const srv = getSrv();
    return ((srv && srv.spaces) || []).find((s) => s.id === spaceId) || null;
  }

  function findFolder(spaceId, folderId) {
    const sp = findSpace(spaceId);
    if (!sp) return null;
    return (sp.folders || []).find((f) => f.id === folderId) || null;
  }

  function findListInfo(listId) {
    const srv = getSrv();
    for (const sp of (srv && srv.spaces) || []) {
      for (const dl of sp.lists || []) {
        if (dl.id === listId) return { space: sp, folder: null, list: dl };
      }
      for (const fl of sp.folders || []) {
        for (const br of getFolderLists(fl)) {
          if (br.id === listId) return { space: sp, folder: fl, list: br };
        }
      }
    }
    return null;
  }

  function getAllTaskLists() {
    const srv = getSrv();
    const out = [];
    for (const sp of (srv && srv.spaces) || []) {
      for (const dl of sp.lists || []) {
        if (dl.type === 'dev-board' || !dl.type) out.push({ space: sp, folder: null, list: dl });
      }
      for (const fl of sp.folders || []) {
        for (const br of getFolderLists(fl)) {
          if (br.type === 'dev-board' || !br.type) out.push({ space: sp, folder: fl, list: br });
        }
      }
    }
    return out;
  }

  function normalizeScope(raw) {
    const srv = getSrv();
    if (!srv) return { kind: 'all', spaceId: null, folderId: null, listId: null };
    if (!raw || raw.kind === 'all') return { kind: 'all', spaceId: null, folderId: null, listId: null };
    if (raw.kind === 'docs_hub') return { kind: 'docs_hub', spaceId: null, folderId: null, listId: null };
    if (raw.kind === 'list' && raw.listId) {
      const info = findListInfo(raw.listId);
      if (info) return { kind: 'list', spaceId: info.space.id, folderId: info.folder ? info.folder.id : null, listId: info.list.id };
    }
    if (raw.kind === 'folder' && raw.spaceId && raw.folderId) {
      if (findFolder(raw.spaceId, raw.folderId)) return { kind: 'folder', spaceId: raw.spaceId, folderId: raw.folderId, listId: null };
    }
    if (raw.kind === 'space' && raw.spaceId && findSpace(raw.spaceId)) {
      return { kind: 'space', spaceId: raw.spaceId, folderId: null, listId: null };
    }
    return { kind: 'all', spaceId: null, folderId: null, listId: null };
  }

  function getScopeTasks(scope) {
    const srv = getSrv();
    if (!srv) return [];
    const all = (srv.devTasks || []).slice();
    const s = normalizeScope(scope || rt.scope);
    if (s.kind === 'all') return all;
    if (s.kind === 'space') return all.filter((t) => t.spaceId === s.spaceId);
    if (s.kind === 'folder') {
      const fl = findFolder(s.spaceId, s.folderId);
      if (!fl) return [];
      const lists = getFolderLists(fl);
      const listIds = new Set(lists.map((l) => l.id));
      const hasMcpList = lists.some((l) => l.filterTag === 'mcp');
      const hasMainDevBoard = lists.some((l) => l.id === 'b-dev-board');
      return all.filter((t) => {
        if (listIds.has(t.listId) || listIds.has(t.branchId)) return true;
        if (hasMcpList && t.source === 'mcp' && t.spaceId === s.spaceId) return true;
        if (hasMainDevBoard && t.spaceId === s.spaceId && (!t.listId && (!t.branchId || t.branchId === 'b-dev-board'))) return true;
        return false;
      });
    }
    if (s.kind === 'list') {
      const info = findListInfo(s.listId);
      if (!info) return [];
      const br = info.list;
      if (br.filterTag === 'mcp') return all.filter((t) => t.source === 'mcp');
      if (br.spaceFilter) return all.filter((t) => t.spaceId === br.spaceFilter);
      if (info.folder === null) {
        return all.filter((t) => t.listId === br.id || t.branchId === br.id);
      }
      if (br.id === 'b-dev-board') {
        const directListIds = new Set((info.space.lists || []).map((l) => l.id));
        const otherFolderListIds = new Set();
        (info.space.folders || []).forEach((f) => {
          getFolderLists(f).forEach((l) => {
            if (l.id !== 'b-dev-board' && l.type === 'dev-board' && !l.filterTag) otherFolderListIds.add(l.id);
          });
        });
        return all.filter((t) => {
          if (t.listId === 'b-dev-board' || t.branchId === 'b-dev-board') return true;
          if (t.spaceId !== info.space.id) return false;
          if (t.listId && (directListIds.has(t.listId) || otherFolderListIds.has(t.listId))) return false;
          if (t.branchId && (directListIds.has(t.branchId) || otherFolderListIds.has(t.branchId))) return false;
          return true;
        });
      }
      return all.filter((t) => t.listId === br.id || t.branchId === br.id);
    }
    return all;
  }

  function getScopeMeta(scope) {
    const s = normalizeScope(scope || rt.scope);
    if (s.kind === 'docs_hub') {
      return { title: 'Документы и таблицы', description: 'Общее пространство документов, таблиц и материалов листов.', color: '#5f55ee', icon: 'book-open' };
    }
    if (s.kind === 'all') {
      return { title: 'Все задачи', description: 'Единый обзор задач всех пространств, папок и списков проекта.', color: '#5f55ee', icon: 'layers' };
    }
    if (s.kind === 'space') {
      const sp = findSpace(s.spaceId);
      return { title: sp ? sp.name : 'Пространство', description: (sp && sp.description) || 'Пространство задач', color: (sp && sp.color) || '#5f55ee', space: sp };
    }
    if (s.kind === 'folder') {
      const sp = findSpace(s.spaceId);
      const fl = findFolder(s.spaceId, s.folderId);
      return { title: fl ? fl.name : 'Папка', description: `Папка в пространстве «${sp ? sp.name : ''}»`, color: (sp && sp.color) || '#5f55ee', space: sp, folder: fl };
    }
    const info = findListInfo(s.listId);
    return {
      title: info ? info.list.name : 'Список',
      description: (info && info.list.description) || '',
      color: (info && info.space.color) || '#5f55ee',
      space: info ? info.space : null,
      folder: info ? info.folder : null,
      list: info ? info.list : null
    };
  }

  function countActiveFilters(view) {
    const f = view.filters || {};
    let n = 0;
    if (f.statuses && f.statuses.length) n += f.statuses.length;
    if (f.priorities && f.priorities.length) n += f.priorities.length;
    if (f.assignees && f.assignees.length) n += f.assignees.length;
    if (f.tags && f.tags.length) n += f.tags.length;
    if (f.source && f.source !== 'all') n += 1;
    if (f.dueFilter && f.dueFilter !== 'all') n += 1;
    if (f.hasSubtasks) n += 1;
    if (view.meMode) n += 1;
    return n;
  }

  function getVisibleTasks(scope, view) {
    const s = normalizeScope(scope || rt.scope);
    const v = view || getActiveView(s);
    const f = v.filters || {};
    const me = getCurrentUser();
    const today = todayIso();
    const weekLater = addDaysIso(today, 7);
    let tasks = getScopeTasks(s);

    if (!v.showClosed) {
      tasks = tasks.filter((t) => !isClosedStatus(t.status, s));
    }
    if (v.meMode && me && me.id) {
      tasks = tasks.filter((t) => t.assigneeId === me.id);
    }
    if (f.statuses && f.statuses.length) {
      tasks = tasks.filter((t) => f.statuses.includes(t.status));
    }
    if (f.priorities && f.priorities.length) {
      tasks = tasks.filter((t) => f.priorities.includes(t.priority || 'none'));
    }
    if (f.assignees && f.assignees.length) {
      tasks = tasks.filter((t) => f.assignees.includes(t.assigneeId || '__unassigned'));
    }
    if (f.tags && f.tags.length) {
      tasks = tasks.filter((t) => f.tags.some((tg) => (t.tags || []).includes(tg)));
    }
    if (f.source && f.source !== 'all') {
      tasks = tasks.filter((t) => (f.source === 'mcp' ? t.source === 'mcp' : t.source !== 'mcp'));
    }
    if (f.dueFilter && f.dueFilter !== 'all') {
      tasks = tasks.filter((t) => {
        if (f.dueFilter === 'none') return !t.dueDate;
        if (f.dueFilter === 'overdue') return Boolean(t.dueDate && t.dueDate < today && !isClosedStatus(t.status, s));
        if (f.dueFilter === 'today') return t.dueDate === today;
        if (f.dueFilter === 'week') return Boolean(t.dueDate && t.dueDate >= today && t.dueDate <= weekLater);
        return true;
      });
    }
    if (f.hasSubtasks) {
      tasks = tasks.filter((t) => (t.subtasks || []).length > 0);
    }
    const q = String(v.searchQuery || '').trim().toLowerCase();
    if (q) {
      tasks = tasks.filter((t) =>
        (t.title || '').toLowerCase().includes(q) ||
        (t.code || '').toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        (t.tags || []).some((tg) => String(tg).toLowerCase().includes(q))
      );
    }

    // Separate subtasks mode appends pseudo-rows for List/Table
    const dir = v.sortDir === 'desc' ? -1 : 1;
    tasks.sort((a, b) => {
      switch (v.sortBy) {
        case 'priority': {
          const ra = (PRIORITY_META[a.priority] || PRIORITY_META.none).rank;
          const rb = (PRIORITY_META[b.priority] || PRIORITY_META.none).rank;
          return (ra - rb) * dir;
        }
        case 'dueDate': {
          const da = a.dueDate || '9999-99-99';
          const db = b.dueDate || '9999-99-99';
          return da.localeCompare(db) * dir;
        }
        case 'title':
          return String(a.title || '').localeCompare(String(b.title || ''), 'ru') * dir;
        case 'assignee':
          return String(getUser(a.assigneeId).name || '').localeCompare(String(getUser(b.assigneeId).name || ''), 'ru') * dir;
        case 'code':
          return String(a.code || '').localeCompare(String(b.code || ''), 'ru') * dir;
        case 'status':
          return String(getStatusMeta(a.status, s).title).localeCompare(String(getStatusMeta(b.status, s).title), 'ru') * dir;
        case 'order':
        default:
          return ((a.order || 0) - (b.order || 0)) * dir;
      }
    });

    return tasks;
  }

  function buildGroups(tasks, scope, view) {
    const s = normalizeScope(scope || rt.scope);
    const v = view || getActiveView(s);
    const g = v.groupBy || 'status';
    const statuses = getStatusesForScope(s);

    if (g === 'none') {
      return [{ key: 'all', label: 'Все задачи', color: '#5f55ee', tasks, droppable: true }];
    }
    if (g === 'status') {
      const groups = statuses.map((st) => ({
        key: st.id,
        label: st.title,
        color: st.color,
        subtitle: st.subtitle || '',
        category: st.category,
        wipLimit: Number(st.wipLimit || 0),
        isStatus: true,
        droppable: true,
        tasks: tasks.filter((t) => t.status === st.id)
      }));
      const knownIds = new Set(statuses.map((st) => st.id));
      const orphan = tasks.filter((t) => !knownIds.has(t.status));
      if (orphan.length) groups[0].tasks.push(...orphan);
      return v.hideEmptyGroups ? groups.filter((gr) => gr.tasks.length > 0) : groups;
    }
    if (g === 'priority') {
      const keys = ['critical', 'high', 'medium', 'low', 'none'];
      const groups = keys.map((k) => ({
        key: k,
        label: PRIORITY_META[k].label,
        color: PRIORITY_META[k].color,
        droppable: true,
        tasks: tasks.filter((t) => (t.priority || 'none') === k)
      }));
      return v.hideEmptyGroups ? groups.filter((gr) => gr.tasks.length > 0) : groups;
    }
    if (g === 'assignee') {
      const people = getHumanUsers();
      const groups = people.map((u) => ({
        key: u.id,
        label: u.name,
        color: u.avatarColor || '#5f55ee',
        avatar: u,
        droppable: true,
        tasks: tasks.filter((t) => t.assigneeId === u.id)
      }));
      const unassigned = tasks.filter((t) => !t.assigneeId || !people.some((u) => u.id === t.assigneeId));
      groups.push({ key: '__unassigned', label: 'Не назначено', color: '#64748b', droppable: true, tasks: unassigned });
      return v.hideEmptyGroups ? groups.filter((gr) => gr.tasks.length > 0) : groups;
    }
    if (g === 'tag') {
      const allTags = Array.from(new Set(tasks.flatMap((t) => t.tags || []))).sort();
      const groups = allTags.map((tg) => ({
        key: tg,
        label: `#${tg}`,
        color: '#5f55ee',
        droppable: true,
        tasks: tasks.filter((t) => (t.tags || []).includes(tg))
      }));
      const untagged = tasks.filter((t) => !(t.tags || []).length);
      if (untagged.length || !v.hideEmptyGroups) {
        groups.push({ key: '__notag', label: 'Без тегов', color: '#64748b', droppable: true, tasks: untagged });
      }
      return v.hideEmptyGroups ? groups.filter((gr) => gr.tasks.length > 0) : groups;
    }
    if (g === 'dueDate') {
      const today = todayIso();
      const tomorrow = addDaysIso(today, 1);
      const week = addDaysIso(today, 7);
      const buckets = [
        { key: 'overdue', label: 'Просрочено', color: '#ef4444', droppable: true, tasks: tasks.filter((t) => t.dueDate && t.dueDate < today && !isClosedStatus(t.status, s)) },
        { key: 'today', label: 'Сегодня', color: '#f59e0b', droppable: true, tasks: tasks.filter((t) => t.dueDate === today) },
        { key: 'tomorrow', label: 'Завтра', color: '#3b82f6', droppable: true, tasks: tasks.filter((t) => t.dueDate === tomorrow) },
        { key: 'week', label: 'На этой неделе', color: '#5f55ee', droppable: true, tasks: tasks.filter((t) => t.dueDate && t.dueDate > tomorrow && t.dueDate <= week) },
        { key: 'later', label: 'Позже', color: '#10b981', droppable: true, tasks: tasks.filter((t) => t.dueDate && t.dueDate > week) },
        { key: 'none', label: 'Без срока', color: '#87909e', droppable: true, tasks: tasks.filter((t) => !t.dueDate) }
      ];
      return v.hideEmptyGroups ? buckets.filter((gr) => gr.tasks.length > 0) : buckets;
    }
    if (g === 'list') {
      const allLists = getAllTaskLists();
      const groups = allLists.map((item) => ({
        key: item.list.id,
        label: item.list.name,
        color: item.space.color || '#5f55ee',
        droppable: true,
        tasks: tasks.filter((t) => (t.listId || t.branchId) === item.list.id)
      }));
      return groups.filter((gr) => gr.tasks.length > 0 || (s.kind === 'space' && allLists.some((l) => l.space.id === s.spaceId && l.list.id === gr.key)));
    }
    return [{ key: 'all', label: 'Все задачи', color: '#5f55ee', tasks, droppable: true }];
  }

  function getGroupLabel(g) {
    const map = { status: 'Статус', assignee: 'Исполнитель', priority: 'Приоритет', tag: 'Тег', dueDate: 'Срок', list: 'Список', none: 'Нет' };
    return map[g] || g;
  }

  function canEditCurrent() {
    if (!rt.ctx || typeof rt.ctx.canEdit !== 'function') return true;
    const s = normalizeScope(rt.scope);
    if (s.kind === 'list') {
      const info = findListInfo(s.listId);
      if (info && rt.ctx.getBranchEffectiveAccess) {
        const acc = rt.ctx.getBranchEffectiveAccess({ space: info.space, folder: info.folder, branch: info.list }, getActiveRoleId());
        return rt.ctx.canEdit(acc);
      }
    }
    return true;
  }

  function generateTaskCode(srv) {
    let maxNum = 110;
    (srv.devTasks || []).forEach((t) => {
      const m = String(t.code || '').match(/(\d+)$/);
      if (m) maxNum = Math.max(maxNum, Number(m[1]));
    });
    return `DEV-${maxNum + 1}`;
  }

  function createTask(payload) {
    const srv = getSrv();
    if (!srv) return null;
    srv.devTasks = Array.isArray(srv.devTasks) ? srv.devTasks : [];
    const title = String(payload.title || '').trim();
    if (!title) return null;

    const s = normalizeScope(payload.scope || rt.scope);
    let spaceId = payload.spaceId || s.spaceId;
    let listId = payload.listId || (s.kind === 'list' ? s.listId : null);

    if (!listId) {
      if (s.kind === 'folder') {
        const fl = findFolder(s.spaceId, s.folderId);
        const first = fl && getFolderLists(fl).find((l) => l.type === 'dev-board' || !l.type);
        if (first) listId = first.id;
      } else if (s.kind === 'space') {
        const sp = findSpace(s.spaceId);
        const first = (sp && (sp.lists || []).find((l) => l.type === 'dev-board' || !l.type)) ||
          (sp && (sp.folders || []).flatMap((f) => getFolderLists(f)).find((l) => l.type === 'dev-board' || !l.type));
        if (first) listId = first.id;
      } else {
        const any = getAllTaskLists()[0];
        if (any) { listId = any.list.id; spaceId = any.space.id; }
      }
    }
    if (!spaceId && listId) {
      const info = findListInfo(listId);
      if (info) spaceId = info.space.id;
    }
    spaceId = spaceId || ((srv.spaces && srv.spaces[0] && srv.spaces[0].id) || 'dev');

    const cfg = ensureConfig();
    const isMcp = payload.source === 'mcp';
    const autoMcp = cfg.automations.some((a) => a.id === 'auto_1' && a.enabled);
    const maxOrder = srv.devTasks.reduce((m, t) => Math.max(m, t.order || 0), 0);
    const minOrder = srv.devTasks.reduce((m, t) => Math.min(m, typeof t.order === 'number' ? t.order : 0), maxOrder);
    const initialOrder = typeof payload.order === 'number'
      ? payload.order
      : payload.prepend
        ? minOrder - 10
        : maxOrder + 10;

    const task = {
      id: `dev-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      code: generateTaskCode(srv),
      title,
      description: String(payload.description || ''),
      status: payload.status || (getStatusesForScope(s)[0] || DEFAULT_STATUSES[0]).id,
      priority: payload.priority || (isMcp && autoMcp ? 'high' : 'medium'),
      branchId: listId || 'b-dev-board',
      listId: listId || 'b-dev-board',
      spaceId,
      source: isMcp ? 'mcp' : 'human',
      assigneeId: payload.assigneeId || '',
      startDate: payload.startDate || todayIso(),
      dueDate: payload.dueDate || '',
      order: initialOrder,
      timeEstimate: payload.timeEstimate || null,
      timeTrackedSec: 0,
      coverColor: payload.coverColor || '',
      aiProposal: null,
      permissions: { owner: 'edit', partner: 'comment', coder: 'edit', designer: 'view', moderator: 'view' },
      userOverrides: [],
      tags: Array.isArray(payload.tags) ? payload.tags.slice() : isMcp && autoMcp ? ['mcp'] : [],
      subtasks: [],
      checklists: [],
      customFields: {},
      comments: [],
      linkedKbIds: [],
      _fresh: true
    };
    if (payload.prepend) {
      srv.devTasks.unshift(task);
      srv.devTasks.sort((a, b) => (a.order || 0) - (b.order || 0)).forEach((x, idx) => { x.order = (idx + 1) * 10; });
    } else {
      srv.devTasks.push(task);
    }
    setTimeout(() => { task._fresh = false; }, 2200);
    saveAll();
    emitInboxEvent({
      type: 'task_assigned',
      taskId: task.id,
      targetUserId: task.assigneeId || '',
      text: `Создана задача ${task.code}: ${task.title}`
    });
    toast(`Задача ${task.code} создана`, 'success');
    return task;
  }

  function applyGroupChangeToTask(task, groupBy, targetKey, sourceGroupKey) {
    if (!task || !groupBy || groupBy === 'none' || targetKey == null) return;
    if (groupBy === 'status') {
      const prevStatus = task.status;
      task.status = targetKey;
      if (isClosedStatus(targetKey, rt.scope) && task.aiProposal) {
        const cfg = ensureConfig();
        if (cfg.automations.some((a) => a.id === 'auto_3' && a.enabled)) {
          task.aiProposal.awaitingHumanApproval = false;
        }
      }
      if (prevStatus !== targetKey) {
        emitInboxEvent({
          type: targetKey === 'ai_review' ? 'ai_review' : 'status_change',
          taskId: task.id,
          nextStatus: targetKey,
          text: `Статус ${task.code} изменён на «${getStatusMeta(targetKey, rt.scope).title}».`
        });
      }
    } else if (groupBy === 'priority') {
      task.priority = targetKey === 'none' ? '' : targetKey;
    } else if (groupBy === 'assignee') {
      const prevAssignee = task.assigneeId;
      task.assigneeId = targetKey === '__unassigned' ? '' : targetKey;
      if (task.assigneeId && task.assigneeId !== prevAssignee) {
        emitInboxEvent({
          type: 'task_assigned',
          taskId: task.id,
          targetUserId: task.assigneeId,
          text: `Вам назначена задача ${task.code}: ${task.title}`
        });
      }
    } else if (groupBy === 'list') {
      const info = findListInfo(targetKey);
      if (info) {
        task.listId = info.list.id;
        task.branchId = info.list.id;
        task.spaceId = info.space.id;
      }
    } else if (groupBy === 'dueDate') {
      const t = todayIso();
      if (targetKey === 'overdue') task.dueDate = addDaysIso(t, -1);
      else if (targetKey === 'today') task.dueDate = t;
      else if (targetKey === 'tomorrow') task.dueDate = addDaysIso(t, 1);
      else if (targetKey === 'week') task.dueDate = addDaysIso(t, 3);
      else if (targetKey === 'later') task.dueDate = addDaysIso(t, 10);
      else if (targetKey === 'none') task.dueDate = '';
    } else if (groupBy === 'tag') {
      task.tags = Array.isArray(task.tags) ? task.tags.slice() : [];
      if (targetKey === '__notag') {
        task.tags = [];
      } else {
        if (sourceGroupKey && sourceGroupKey !== '__notag' && sourceGroupKey !== targetKey) {
          task.tags = task.tags.filter((tg) => tg !== sourceGroupKey);
        }
        if (!task.tags.includes(targetKey)) {
          task.tags.push(targetKey);
        }
      }
    }
  }

  function reorderTasksInGroup(taskIds, targetGroupKey, beforeTaskId, afterTaskId, index, groupBy, sourceGroupKey) {
    const srv = getSrv();
    if (!srv || !Array.isArray(srv.devTasks)) return;
    const rawIds = Array.isArray(taskIds) ? taskIds : [taskIds];
    const idSet = new Set(rawIds.filter(Boolean));
    if (!idSet.size) return;

    const view = getActiveView(rt.scope);
    const activeGroupBy = groupBy || view.groupBy || 'status';

    // Snapshot before mutation for Undo
    const movedTasksAll = srv.devTasks.filter((t) => idSet.has(t.id));
    if (!movedTasksAll.length) return;
    pushUndo(movedTasksAll.length > 1 ? `Перемещение задач (${movedTasksAll.length})` : `Перемещение ${movedTasksAll[0].code}`);

    // If view is sorted by anything other than manual order, preserve current visual order first and switch to manual
    if (view.sortBy !== 'order' || view.sortDir !== 'asc') {
      const currentVisual = getVisibleTasks(rt.scope, view);
      const visRank = new Map();
      currentVisual.forEach((t, i) => visRank.set(t.id, (i + 1) * 10));
      let tail = (currentVisual.length + 1) * 10;
      srv.devTasks.forEach((t) => {
        if (visRank.has(t.id)) t.order = visRank.get(t.id);
        else { t.order = tail; tail += 10; }
      });
      const wasAuto = view.sortBy !== 'order';
      view.sortBy = 'order';
      view.sortDir = 'asc';
      if (wasAuto) toast('Порядок переключён на ручной', 'info');
    }

    // Normalize current order before splicing
    srv.devTasks.sort((a, b) => (a.order || 0) - (b.order || 0));
    srv.devTasks.forEach((t, idx) => { t.order = (idx + 1) * 10; });

    // Preserve relative order of dragged tasks
    const movedTasks = srv.devTasks.filter((t) => idSet.has(t.id));

    // Apply group mutation to each moved task
    movedTasks.forEach((task) => {
      applyGroupChangeToTask(task, activeGroupBy, targetGroupKey, sourceGroupKey);
    });

    // Compute remaining visible tasks in target group (after group change, excluding movedTasks)
    const visAfter = getVisibleTasks(rt.scope, view);
    const groupsAfter = buildGroups(visAfter, rt.scope, view);
    const targetGroup = groupsAfter.find((g) => g.key === targetGroupKey) || groupsAfter[0];
    const groupWithoutMoved = targetGroup
      ? targetGroup.tasks.filter((t) => !idSet.has(t.id))
      : [];

    // Determine exact insertion slot inside groupWithoutMoved
    let insertAt = groupWithoutMoved.length;
    if (beforeTaskId && !idSet.has(beforeTaskId)) {
      const bi = groupWithoutMoved.findIndex((t) => t.id === beforeTaskId);
      if (bi >= 0) insertAt = bi;
    } else if (afterTaskId && !idSet.has(afterTaskId)) {
      const ai = groupWithoutMoved.findIndex((t) => t.id === afterTaskId);
      if (ai >= 0) insertAt = ai + 1;
    } else if (typeof index === 'number' && index >= 0) {
      insertAt = Math.min(index, groupWithoutMoved.length);
    }

    // Remove movedTasks from master array
    const remainingMaster = srv.devTasks.filter((t) => !idSet.has(t.id));

    // Splice movedTasks at exact anchor in master array
    if (insertAt < groupWithoutMoved.length) {
      const anchorTask = groupWithoutMoved[insertAt];
      const anchorIdx = remainingMaster.indexOf(anchorTask);
      if (anchorIdx >= 0) {
        remainingMaster.splice(anchorIdx, 0, ...movedTasks);
      } else {
        remainingMaster.push(...movedTasks);
      }
    } else if (groupWithoutMoved.length > 0) {
      const lastTask = groupWithoutMoved[groupWithoutMoved.length - 1];
      const lastIdx = remainingMaster.indexOf(lastTask);
      if (lastIdx >= 0) {
        remainingMaster.splice(lastIdx + 1, 0, ...movedTasks);
      } else {
        remainingMaster.push(...movedTasks);
      }
    } else {
      remainingMaster.push(...movedTasks);
    }

    // Re-normalize orders cleanly (i + 1) * 10
    remainingMaster.forEach((t, idx) => { t.order = (idx + 1) * 10; });
    srv.devTasks = remainingMaster;

    saveAll();
    renderWorkspace();
  }

  function handleDropTaskOnSidebar({ taskIds, targetType, listId, folderId, spaceId }) {
    const srv = getSrv();
    if (!srv) return;
    const ids = Array.isArray(taskIds) ? taskIds.filter(Boolean) : [taskIds].filter(Boolean);
    if (!ids.length) return;

    let destListId = listId || null;
    let destSpaceId = spaceId || null;
    let destLabel = '';

    if (targetType === 'list' && destListId) {
      const info = findListInfo(destListId);
      if (!info) return;
      destSpaceId = info.space.id;
      destLabel = info.list.name;
    } else if (targetType === 'folder' && spaceId && folderId) {
      const fl = findFolder(spaceId, folderId);
      const first = fl && getFolderLists(fl).find((l) => l.type === 'dev-board' || !l.type);
      if (!first) { toast('В этой папке нет списка задач', 'warning'); return; }
      destListId = first.id;
      destSpaceId = spaceId;
      destLabel = `${fl.name} / ${first.name}`;
    } else if (targetType === 'space' && spaceId) {
      const sp = findSpace(spaceId);
      const first = (sp && (sp.lists || []).find((l) => l.type === 'dev-board' || !l.type)) ||
        (sp && (sp.folders || []).flatMap((f) => getFolderLists(f)).find((l) => l.type === 'dev-board' || !l.type));
      if (!first) { toast('В пространстве нет списка задач', 'warning'); return; }
      destListId = first.id;
      destSpaceId = sp.id;
      destLabel = `${sp.name} / ${first.name}`;
    } else {
      return;
    }

    pushUndo(ids.length > 1 ? `Перенос задач (${ids.length}) в «${destLabel}»` : `Перенос в «${destLabel}»`);
    ids.forEach((id) => {
      const task = (srv.devTasks || []).find((x) => x.id === id);
      if (task) {
        task.listId = destListId;
        task.branchId = destListId;
        task.spaceId = destSpaceId;
      }
    });
    rt.selectedTaskIds.clear();
    saveAll();
    renderWorkspace();
    toast(`Перенесено в «${destLabel}»`, 'success');
  }

  function handleReorderBoardCol({ fromColKey, toColKey, position }) {
    if (!fromColKey || !toColKey || fromColKey === toColKey) return;
    if (getActiveView().groupBy !== 'status') return;
    const bucket = getEditableStatusesBucket(rt.scope);
    const fromIdx = bucket.findIndex((s) => s.id === fromColKey);
    const toIdx = bucket.findIndex((s) => s.id === toColKey);
    if (fromIdx < 0 || toIdx < 0) return;
    pushUndo('Перемещение колонки');
    const [moved] = bucket.splice(fromIdx, 1);
    let insertIdx = bucket.findIndex((s) => s.id === toColKey);
    if (position === 'after') insertIdx += 1;
    bucket.splice(Math.max(0, insertIdx), 0, moved);
    saveAll();
    renderWorkspace();
  }

  function handleReorderSidebarList({ listId, fromSpaceId, fromFolderId, toSpaceId, toFolderId, targetListId, position }) {
    const info = findListInfo(listId);
    if (!info) return;
    const targetSp = findSpace(toSpaceId || info.space.id);
    if (!targetSp) return;
    const targetFl = toFolderId ? findFolder(targetSp.id, toFolderId) : null;
    pushUndo(`Перемещение «${info.list.name}»`);

    // Remove from old container
    if (info.folder) {
      info.folder.lists = getFolderLists(info.folder).filter((l) => l.id !== listId);
    } else {
      info.space.lists = (info.space.lists || []).filter((l) => l.id !== listId);
    }

    // Insert into destination container
    const destArr = targetFl ? getFolderLists(targetFl) : (targetSp.lists = targetSp.lists || []);
    if (targetListId && targetListId !== listId) {
      let idx = destArr.findIndex((l) => l.id === targetListId);
      if (idx >= 0) {
        if (position === 'after') idx += 1;
        destArr.splice(idx, 0, info.list);
      } else {
        destArr.push(info.list);
      }
    } else {
      destArr.push(info.list);
    }

    // Update spaceId on tasks belonging to this list if moved across spaces
    if (targetSp.id !== info.space.id) {
      (getSrv().devTasks || []).forEach((t) => {
        if (t.listId === listId || t.branchId === listId) t.spaceId = targetSp.id;
      });
    }
    if (rt.scope.kind === 'list' && rt.scope.listId === listId) {
      rt.scope = { kind: 'list', spaceId: targetSp.id, folderId: targetFl ? targetFl.id : null, listId };
    }
    saveAll();
    renderWorkspace();
  }

  function handleReorderSidebarFolder({ folderId, fromSpaceId, toSpaceId, targetFolderId, position }) {
    const fromSp = findSpace(fromSpaceId);
    const toSp = findSpace(toSpaceId || fromSpaceId);
    if (!fromSp || !toSp) return;
    const fl = findFolder(fromSp.id, folderId);
    if (!fl) return;
    pushUndo(`Перемещение папки «${fl.name}»`);

    fromSp.folders = (fromSp.folders || []).filter((f) => f.id !== folderId);
    toSp.folders = toSp.folders || [];
    if (targetFolderId && targetFolderId !== folderId) {
      let idx = toSp.folders.findIndex((f) => f.id === targetFolderId);
      if (idx >= 0) {
        if (position === 'after') idx += 1;
        toSp.folders.splice(idx, 0, fl);
      } else {
        toSp.folders.push(fl);
      }
    } else {
      toSp.folders.push(fl);
    }

    if (fromSp.id !== toSp.id) {
      const listIds = new Set(getFolderLists(fl).map((l) => l.id));
      (getSrv().devTasks || []).forEach((t) => {
        if (listIds.has(t.listId) || listIds.has(t.branchId)) t.spaceId = toSp.id;
      });
    }
    if (rt.scope.kind === 'folder' && rt.scope.folderId === folderId) {
      rt.scope = { kind: 'folder', spaceId: toSp.id, folderId, listId: null };
    }
    saveAll();
    renderWorkspace();
  }

  function handleReorderSidebarSpace({ spaceId, targetSpaceId, position }) {
    const srv = getSrv();
    if (!srv || !Array.isArray(srv.spaces) || spaceId === targetSpaceId) return;
    const fromIdx = srv.spaces.findIndex((s) => s.id === spaceId);
    if (fromIdx < 0) return;
    pushUndo('Перемещение пространства');
    const [moved] = srv.spaces.splice(fromIdx, 1);
    let idx = srv.spaces.findIndex((s) => s.id === targetSpaceId);
    if (idx >= 0) {
      if (position === 'after') idx += 1;
      srv.spaces.splice(idx, 0, moved);
    } else {
      srv.spaces.push(moved);
    }
    saveAll();
    renderWorkspace();
  }

  function handleReorderFav({ favKey, targetFavKey, position }) {
    const cfg = ensureConfig();
    if (!cfg || !Array.isArray(cfg.favorites) || favKey === targetFavKey) return;
    const fromIdx = cfg.favorites.indexOf(favKey);
    if (fromIdx < 0) return;
    const [moved] = cfg.favorites.splice(fromIdx, 1);
    let idx = cfg.favorites.indexOf(targetFavKey);
    if (idx >= 0) {
      if (position === 'after') idx += 1;
      cfg.favorites.splice(idx, 0, moved);
    } else {
      cfg.favorites.push(moved);
    }
    saveAll(true);
    renderWorkspace();
  }

  function handleReorderViewTab({ viewId, targetViewId, position }) {
    if (!viewId || !targetViewId || viewId === targetViewId) return;
    const views = ensureScopeViews(rt.scope);
    const fromIdx = views.findIndex((v) => v.id === viewId);
    if (fromIdx < 0) return;
    const [moved] = views.splice(fromIdx, 1);
    let idx = views.findIndex((v) => v.id === targetViewId);
    if (idx >= 0) {
      if (position === 'after') idx += 1;
      views.splice(idx, 0, moved);
    } else {
      views.push(moved);
    }
    // Keep pinned views first
    const pinned = views.filter((v) => v.pinned);
    const regular = views.filter((v) => !v.pinned);
    views.length = 0;
    views.push(...pinned, ...regular);
    saveAll(true);
    renderWorkspace();
  }

  function handleDropCalendarTask({ taskId, targetDate }) {
    const srv = getSrv();
    const task = ((srv && srv.devTasks) || []).find((x) => x.id === taskId);
    if (!task) return;
    const nextDate = targetDate || '';
    if (task.dueDate === nextDate) return;
    pushUndo(nextDate ? `Срок ${task.code} → ${formatShortDate(nextDate)}` : `Снят срок ${task.code}`);
    task.dueDate = nextDate;
    saveAll();
    renderWorkspace();
  }

  function handleTimelineUpdate({ taskId, startDate, dueDate }) {
    const srv = getSrv();
    const task = ((srv && srv.devTasks) || []).find((x) => x.id === taskId);
    if (!task) return;
    if (task.startDate === startDate && task.dueDate === dueDate) return;
    pushUndo(`Таймлайн ${task.code}`);
    if (startDate !== undefined) task.startDate = startDate;
    if (dueDate !== undefined) task.dueDate = dueDate;
    saveAll();
    renderWorkspace();
  }

  function handleReorderWidget({ widgetId, targetWidgetId, position }) {
    if (!widgetId || !targetWidgetId || widgetId === targetWidgetId) return;
    const widgets = ensureScopeWidgets(rt.scope);
    const fromIdx = widgets.findIndex((w) => w.id === widgetId);
    if (fromIdx < 0) return;
    const [moved] = widgets.splice(fromIdx, 1);
    let idx = widgets.findIndex((w) => w.id === targetWidgetId);
    if (idx >= 0) {
      if (position === 'after') idx += 1;
      widgets.splice(idx, 0, moved);
    } else {
      widgets.push(moved);
    }
    saveAll(true);
    renderWorkspace();
  }

  function handleReorderSubtask({ taskId, fromSubId, toSubId, position }) {
    if (!taskId || !fromSubId || !toSubId || fromSubId === toSubId) return;
    const task = (getSrv().devTasks || []).find((x) => x.id === taskId);
    if (!task || !Array.isArray(task.subtasks)) return;
    const fromIdx = task.subtasks.findIndex((s) => s.id === fromSubId);
    if (fromIdx < 0) return;
    const [moved] = task.subtasks.splice(fromIdx, 1);
    let idx = task.subtasks.findIndex((s) => s.id === toSubId);
    if (idx >= 0) {
      if (position === 'after') idx += 1;
      task.subtasks.splice(idx, 0, moved);
    } else {
      task.subtasks.push(moved);
    }
    saveAll();
    renderWorkspace();
    if (rt.modal && rt.modal.kind === 'task') renderModal();
  }

  function handleReorderChecklist({ taskId, fromIdx, toIdx, position }) {
    const fi = Number(fromIdx);
    const ti = Number(toIdx);
    if (isNaN(fi) || isNaN(ti) || fi === ti) return;
    const task = (getSrv().devTasks || []).find((x) => x.id === taskId);
    if (!task || !Array.isArray(task.checklists)) return;
    if (fi < 0 || fi >= task.checklists.length || ti < 0 || ti >= task.checklists.length) return;
    const [moved] = task.checklists.splice(fi, 1);
    let insertAt = ti > fi ? ti - 1 : ti;
    if (position === 'after') insertAt += 1;
    task.checklists.splice(Math.max(0, Math.min(insertAt, task.checklists.length)), 0, moved);
    saveAll();
    if (rt.modal && rt.modal.kind === 'task') renderModal();
  }

  function initDnD() {
    if (!window.LaconioTasksDnD || typeof window.LaconioTasksDnD.init !== 'function' || !rt.container) return;
    if (rt.dndBoundRoot === rt.container) return;
    rt.dndBoundRoot = rt.container;
    window.LaconioTasksDnD.init(rt.container, {
      getSelectedTaskIds: () => Array.from(rt.selectedTaskIds),
      onAutoExpandCollapsedCol: (colKey) => {
        if (rt.collapsedBoardCols.has(colKey)) {
          rt.collapsedBoardCols.delete(colKey);
          renderWorkspace();
        }
      },
      onDropTaskInBoard: ({ taskIds, targetColKey, beforeTaskId, afterTaskId, index, sourceColKey }) => {
        const view = getActiveView();
        reorderTasksInGroup(taskIds, targetColKey, beforeTaskId, afterTaskId, index, view.groupBy, sourceColKey || rt.lastDragSourceGroupKey);
      },
      onDropTaskInList: ({ taskIds, targetGroupKey, beforeTaskId, afterTaskId, index, sourceGroupKey }) => {
        const view = getActiveView();
        reorderTasksInGroup(taskIds, targetGroupKey, beforeTaskId, afterTaskId, index, view.groupBy, sourceGroupKey || rt.lastDragSourceGroupKey);
      },
      onDropTaskOnSidebar: (payload) => handleDropTaskOnSidebar(payload),
      onReorderBoardCol: (payload) => handleReorderBoardCol(payload),
      onReorderSidebarList: (payload) => handleReorderSidebarList(payload),
      onReorderSidebarFolder: (payload) => handleReorderSidebarFolder(payload),
      onReorderSidebarSpace: (payload) => handleReorderSidebarSpace(payload),
      onReorderFav: (payload) => handleReorderFav(payload),
      onReorderViewTab: (payload) => handleReorderViewTab(payload),
      onDropCalendarTask: (payload) => handleDropCalendarTask(payload),
      onTimelineUpdate: (payload) => handleTimelineUpdate(payload),
      onReorderWidget: (payload) => handleReorderWidget(payload),
      onReorderSubtask: (payload) => handleReorderSubtask(payload),
      onReorderChecklist: (payload) => handleReorderChecklist(payload)
    });
  }

  function getAllTags() {
    const srv = getSrv();
    const set = new Set();
    ((srv && srv.devTasks) || []).forEach((t) => (t.tags || []).forEach((tg) => set.add(tg)));
    return Array.from(set).sort();
  }

  function isFav(scope) {
    const cfg = ensureConfig();
    return cfg.favorites.includes(scopeKey(scope || rt.scope));
  }

  function toggleFav(scope) {
    const cfg = ensureConfig();
    const k = scopeKey(scope || rt.scope);
    const idx = cfg.favorites.indexOf(k);
    if (idx >= 0) cfg.favorites.splice(idx, 1);
    else cfg.favorites.push(k);
    saveAll(true);
    renderWorkspace();
  }

  function parseFavKey(key) {
    if (key === 'all') return { scope: { kind: 'all' }, label: 'Все задачи', color: '#5f55ee' };
    if (key.startsWith('space:')) {
      const sp = findSpace(key.slice(6));
      return sp ? { scope: { kind: 'space', spaceId: sp.id }, label: sp.name, color: sp.color } : null;
    }
    if (key.startsWith('folder:')) {
      const [, spId, flId] = key.split(':');
      const fl = findFolder(spId, flId);
      const sp = findSpace(spId);
      return fl ? { scope: { kind: 'folder', spaceId: spId, folderId: flId }, label: fl.name, color: sp ? sp.color : '#5f55ee' } : null;
    }
    if (key.startsWith('list:')) {
      const info = findListInfo(key.slice(5));
      return info ? { scope: { kind: 'list', spaceId: info.space.id, folderId: info.folder ? info.folder.id : null, listId: info.list.id }, label: info.list.name, color: info.space.color } : null;
    }
    return null;
  }

  function isSameScope(a, b) {
    return scopeKey(a) === scopeKey(b);
  }

  function navigateToScope(nextScope) {
    rt.scope = normalizeScope(nextScope);
    rt.selectedTaskIds.clear();
    rt.inlineComposerCol = null;
    rt.addGroupOpen = false;
    closePopover();
    if (rt.ctx && rt.ctx.onScopeChange) {
      try { rt.ctx.onScopeChange(rt.scope); } catch (_) {}
    }
    saveAll(true);
    renderWorkspace();
  }

  // =========================================================================
  // Render: Sidebar (Spaces → Folders → Lists)
  // =========================================================================

  function renderSidebarHtml() {
    const srv = getSrv();
    const cfg = ensureConfig();
    const q = rt.sidebarSearch.trim().toLowerCase();
    const allCount = (srv.devTasks || []).length;

    const favHtml = cfg.favorites.length
      ? `<div class="cut-sb-section-label"><span>Избранное</span></div>` +
        cfg.favorites.map((k) => {
          const item = parseFavKey(k);
          if (!item) return '';
          const act = isSameScope(rt.scope, item.scope);
          return `
            <button type="button" class="cut-sb-item is-fav ${act ? 'is-active' : ''}" data-cu-dnd-fav="${esc(k)}" data-cu-nav-scope='${esc(JSON.stringify(item.scope))}'>
              <span style="color:#f59e0b;display:inline-flex">${svg('star-fill', 12)}</span>
              <span class="cut-sb-label">${esc(item.label)}</span>
            </button>`;
        }).join('')
      : '';

    const spacesHtml = (srv.spaces || []).map((sp) => {
      const spScope = { kind: 'space', spaceId: sp.id };
      const spActive = isSameScope(rt.scope, spScope);
      const spCollapsed = rt.collapsedSpaces.has(sp.id) && !q;
      const spCount = getScopeTasks(spScope).length;
      const spMatches = !q || sp.name.toLowerCase().includes(q);
      const spRenaming = isInlineRenaming('space', sp.id);

      const renderListItem = (folder, br) => {
        const isTaskList = br.type === 'dev-board' || !br.type;
        if (q && !br.name.toLowerCase().includes(q) && !spMatches && !(folder && folder.name.toLowerCase().includes(q))) return '';
        const lScope = { kind: 'list', spaceId: sp.id, folderId: folder ? folder.id : null, listId: br.id };
        const lAct = isTaskList && isSameScope(rt.scope, lScope);
        const lCount = isTaskList ? getScopeTasks(lScope).length : null;
        const renaming = isInlineRenaming('list', br.id);
        return `
          <div class="cut-sb-item is-list ${lAct ? 'is-active' : ''} ${isTaskList ? '' : 'is-non-task'}"
               data-cu-open-list="${esc(br.id)}"
               data-cu-dnd-list="${esc(br.id)}"
               ${isTaskList ? `data-cu-drop-list="${esc(br.id)}"` : ''}
               data-cu-space="${esc(sp.id)}"
               data-cu-folder="${esc(folder ? folder.id : '')}"
               data-cu-type="${esc(br.type || 'dev-board')}">
            <span style="color:${lAct ? 'var(--cu-purple-text)' : 'var(--text-muted)'};display:inline-flex;flex-shrink:0">
              ${svg(br.type === 'kb' ? 'book' : br.type === 'chat' ? 'message' : br.type === 'ai-board' ? 'sparkles' : 'list', 13)}
            </span>
            ${renaming
              ? `<input type="text" id="cut-inline-rename-input" class="cut-inline-rename-input" data-cu-stop="1" value="${esc(br.name)}" />`
              : `<span class="cut-sb-label" data-cu-dbl-rename="list" data-cu-rename-id="${esc(br.id)}">${esc(br.name)}</span>`}
            ${br.isPrivate ? `<span class="cut-sb-lock" title="Приватный">${svg('lock', 11)}</span>` : ''}
            ${lCount !== null ? `<span class="cut-sb-count cut-sb-count-hide-hover">${lCount}</span>` : ''}
            <div class="cut-sb-hover-actions" data-cu-stop="1">
              <button type="button" class="cut-sb-mini-btn" data-cu-pop="list-menu" data-cu-list-id="${esc(br.id)}" title="Действия">${svg('more', 12)}</button>
            </div>
          </div>`;
      };

      const directHtml = (sp.lists || []).map((dl) => renderListItem(null, dl)).join('');
      const foldersHtml = (sp.folders || []).map((fl) => {
        const flLists = getFolderLists(fl);
        const flItemsHtml = flLists.map((br) => renderListItem(fl, br)).join('');
        if (q && !fl.name.toLowerCase().includes(q) && !flItemsHtml && !spMatches) return '';
        const flScope = { kind: 'folder', spaceId: sp.id, folderId: fl.id };
        const flAct = isSameScope(rt.scope, flScope);
        const flCollapsed = rt.collapsedFolders.has(fl.id) && !q;
        const flCount = getScopeTasks(flScope).length;
        const flRenaming = isInlineRenaming('folder', fl.id);
        return `
          <div class="cut-sb-folder-block">
            <div class="cut-sb-item is-folder ${flAct ? 'is-active' : ''}"
                 data-cu-nav-scope='${esc(JSON.stringify(flScope))}'
                 data-cu-dnd-folder-handle="${esc(fl.id)}"
                 data-cu-dnd-folder="${esc(fl.id)}"
                 data-cu-drop-folder="${esc(fl.id)}"
                 data-cu-space="${esc(sp.id)}"
                 data-cu-folder="${esc(fl.id)}">
              <button type="button" class="cut-sb-chevron ${flCollapsed ? 'is-collapsed' : ''}" data-cu-toggle-folder="${esc(fl.id)}" data-cu-stop="1" title="Свернуть/развернуть">${svg('chevron-down', 12)}</button>
              <span style="display:inline-flex;color:var(--text-muted);flex-shrink:0">${svg('folder', 13)}</span>
              ${flRenaming
                ? `<input type="text" id="cut-inline-rename-input" class="cut-inline-rename-input" data-cu-stop="1" value="${esc(fl.name)}" />`
                : `<span class="cut-sb-label" data-cu-dbl-rename="folder" data-cu-rename-id="${esc(fl.id)}" data-cu-space-id="${esc(sp.id)}">${esc(fl.name)}</span>`}
              <span class="cut-sb-count cut-sb-count-hide-hover">${flCount}</span>
              <div class="cut-sb-hover-actions" data-cu-stop="1">
                <button type="button" class="cut-sb-mini-btn" data-cu-new-list-in="${esc(sp.id)}" data-cu-folder-id="${esc(fl.id)}" title="Новый список">${svg('plus', 12)}</button>
                <button type="button" class="cut-sb-mini-btn" data-cu-pop="folder-menu" data-cu-space-id="${esc(sp.id)}" data-cu-folder-id="${esc(fl.id)}" title="Меню папки">${svg('more', 12)}</button>
              </div>
            </div>
            ${flCollapsed ? '' : `<div class="cut-folder-children">${flItemsHtml || `<div style="padding:4px 8px;font-size:11px;color:var(--text-muted)">Пусто</div>`}</div>`}
          </div>`;
      }).join('');

      if (q && !spMatches && !directHtml && !foldersHtml) return '';

      return `
        <div class="cut-sb-space-block">
          <div class="cut-sb-item is-space ${spActive ? 'is-active' : ''}"
               data-cu-nav-scope='${esc(JSON.stringify(spScope))}'
               data-cu-dnd-space-handle="${esc(sp.id)}"
               data-cu-dnd-space="${esc(sp.id)}"
               data-cu-drop-space="${esc(sp.id)}"
               data-cu-space="${esc(sp.id)}">
            <button type="button" class="cut-sb-chevron ${spCollapsed ? 'is-collapsed' : ''}" data-cu-toggle-space="${esc(sp.id)}" data-cu-stop="1" title="Свернуть/развернуть">${svg('chevron-down', 12)}</button>
            ${spaceBadgeHtml(sp)}
            ${spRenaming
              ? `<input type="text" id="cut-inline-rename-input" class="cut-inline-rename-input" data-cu-stop="1" value="${esc(sp.name)}" />`
              : `<span class="cut-sb-label" data-cu-dbl-rename="space" data-cu-rename-id="${esc(sp.id)}">${esc(sp.name)}</span>`}
            ${sp.isPrivate ? `<span class="cut-sb-lock" title="Приватное пространство">${svg('lock', 11)}</span>` : ''}
            <span class="cut-sb-count cut-sb-count-hide-hover">${spCount}</span>
            <div class="cut-sb-hover-actions" data-cu-stop="1">
              <button type="button" class="cut-sb-mini-btn" data-cu-pop="space-add" data-cu-space-id="${esc(sp.id)}" title="Добавить папку, список или канал">${svg('plus', 12)}</button>
              <button type="button" class="cut-sb-mini-btn" data-cu-pop="space-menu" data-cu-space-id="${esc(sp.id)}" title="Меню пространства">${svg('more', 12)}</button>
            </div>
          </div>
          ${spCollapsed ? '' : `<div class="cut-space-children">${directHtml}${foldersHtml}</div>`}
        </div>`;
    }).join('');

    return `
      <aside class="cut-sidebar ${rt.sidebarCollapsed ? 'is-collapsed' : ''}" aria-label="Пространства задач">
        <div class="cut-sb-head">
          <span class="cut-sb-title">Пространства</span>
          <div class="cut-sb-head-actions">
            <button type="button" class="cut-icon-btn" data-cu-action="new-space" title="Новое пространство">${svg('plus', 14)}</button>
            <button type="button" class="cut-icon-btn" data-cu-action="toggle-sidebar" title="Свернуть панель">${svg('panel-left', 14)}</button>
          </div>
        </div>
        <div class="cut-sb-search-wrap">
          <div class="cut-sb-search">
            ${svg('search', 12)}
            <input type="text" id="cut-sb-search-input" value="${esc(rt.sidebarSearch)}" placeholder="Поиск пространств и списков..." />
            ${rt.sidebarSearch ? `<button type="button" class="cut-sb-mini-btn" data-cu-action="clear-sb-search">${svg('close', 11)}</button>` : ''}
          </div>
        </div>
        <div class="cut-sb-scroll">
          <button type="button" class="cut-sb-item is-all-tasks ${rt.scope.kind === 'all' ? 'is-active' : ''}" data-cu-nav-scope='{"kind":"all"}'>
            <span style="color:var(--cu-purple);display:inline-flex">${svg('layers', 14)}</span>
            <span class="cut-sb-label">Все задачи</span>
            <span class="cut-sb-count">${allCount}</span>
          </button>
          <button type="button" class="cut-sb-item is-docs-hub ${rt.scope.kind === 'docs_hub' ? 'is-active' : ''}" data-cu-nav-scope='{"kind":"docs_hub"}'>
            <span style="color:#10b981;display:inline-flex">${svg('book-open', 14)}</span>
            <span class="cut-sb-label">Документы и таблицы</span>
            <span class="cut-sb-count">${window.LaconioTasksDocs ? window.LaconioTasksDocs.getHubBadgeCount(docsApi()) : 0}</span>
          </button>
          ${favHtml}
          <div class="cut-sb-section-label">
            <span>Spaces</span>
            <button type="button" class="cut-sb-mini-btn" data-cu-action="new-space" title="Создать Space">${svg('plus', 12)}</button>
          </div>
          ${spacesHtml || `<div style="padding:12px 8px;font-size:12px;color:var(--text-muted)">Ничего не найдено</div>`}
        </div>
        <div class="cut-sb-footer">
          <button type="button" class="cut-new-space-btn" data-cu-action="new-space">${svg('plus', 13)} Новое пространство</button>
        </div>
      </aside>
      <div class="cut-sb-backdrop" data-cu-action="toggle-sidebar"></div>`;
  }

  // =========================================================================
  // Render: 3-Row ClickUp Header (Breadcrumbs + Views Bar + Toolbar)
  // =========================================================================

  function renderHeaderBarHtml(scope) {
    const s = normalizeScope(scope);
    const meta = getScopeMeta(s);
    const fav = isFav(s);
    const crumbs = [];

    if (s.kind === 'docs_hub') {
      crumbs.push(`
        <div class="cut-crumb-group">
          <button type="button" class="cut-crumb-link is-current" data-cu-nav-scope='{"kind":"docs_hub"}'>
            <span class="cut-space-badge is-sm" style="background:#10b981">${svg('book-open', 10)}</span>
            <span class="cut-crumb-text">Документы и таблицы</span>
          </button>
        </div>`);
    } else if (s.kind === 'all') {
      crumbs.push(`
        <div class="cut-crumb-group">
          <button type="button" class="cut-crumb-link is-current" data-cu-nav-scope='{"kind":"all"}'>
            <span class="cut-space-badge is-sm" style="background:#5f55ee">${svg('layers', 10)}</span>
            <span class="cut-crumb-text">Все задачи</span>
          </button>
          <button type="button" class="cut-crumb-caret" data-cu-pop="crumb-spaces" title="Переключиться к пространству">${svg('chevron-down', 12)}</button>
        </div>`);
    } else {
      const sp = meta.space;
      if (sp) {
        const spScope = { kind: 'space', spaceId: sp.id };
        crumbs.push(`
          <div class="cut-crumb-group">
            <button type="button" class="cut-crumb-link ${s.kind === 'space' ? 'is-current' : ''}" data-cu-nav-scope='${esc(JSON.stringify(spScope))}' title="Открыть пространство «${esc(sp.name)}»">
              ${spaceBadgeHtml(sp, 'is-sm')}
              <span class="cut-crumb-text">${esc(sp.name)}</span>
            </button>
            <button type="button" class="cut-crumb-caret" data-cu-pop="crumb-space" data-cu-space-id="${esc(sp.id)}" title="Показать папки и списки">${svg('chevron-down', 12)}</button>
          </div>`);
      }
      if (meta.folder) {
        const flScope = { kind: 'folder', spaceId: sp.id, folderId: meta.folder.id };
        crumbs.push(`<span class="cut-crumb-sep">/</span>`);
        crumbs.push(`
          <div class="cut-crumb-group">
            <button type="button" class="cut-crumb-link ${s.kind === 'folder' ? 'is-current' : ''}" data-cu-nav-scope='${esc(JSON.stringify(flScope))}' title="Открыть папку «${esc(meta.folder.name)}»">
              ${svg('folder', 13)}
              <span class="cut-crumb-text">${esc(meta.folder.name)}</span>
            </button>
            <button type="button" class="cut-crumb-caret" data-cu-pop="crumb-folder" data-cu-space-id="${esc(sp.id)}" data-cu-folder-id="${esc(meta.folder.id)}" title="Показать все списки в папке">${svg('chevron-down', 12)}</button>
          </div>`);
      }
      if (meta.list) {
        crumbs.push(`<span class="cut-crumb-sep">/</span>`);
        crumbs.push(`
          <div class="cut-crumb-group">
            <button type="button" class="cut-crumb-link is-current" data-cu-pop="crumb-list" data-cu-list-id="${esc(meta.list.id)}">
              ${svg('list', 13)}
              <span class="cut-crumb-text">${esc(meta.list.name)}</span>
            </button>
            <button type="button" class="cut-crumb-caret" data-cu-pop="crumb-list" data-cu-list-id="${esc(meta.list.id)}" title="Переключить список">${svg('chevron-down', 12)}</button>
          </div>`);
      }
    }

    return `
      <div class="cut-header-bar">
        <div class="cut-header-left">
          ${rt.sidebarCollapsed ? `<button type="button" class="cut-icon-btn" data-cu-action="toggle-sidebar" title="Показать панель пространств">${svg('panel-left', 15)}</button>` : ''}
          <div class="cut-breadcrumbs">${crumbs.join('')}</div>
          <button type="button" class="cut-icon-btn ${fav ? 'is-fav' : ''}" data-cu-action="toggle-fav" title="${fav ? 'Убрать из избранного' : 'В избранное'}">
            ${svg(fav ? 'star-fill' : 'star', 14)}
          </button>
        </div>
        <div class="cut-header-right">
          <button type="button" class="cut-hdr-btn" data-cu-action="open-automate" title="Автоматизации">${svg('zap', 13)} <span class="cut-hide-sm">Автоматизация</span></button>
          <button type="button" class="cut-hdr-btn" data-cu-action="open-share" title="Доступ и права">${svg('share', 13)} <span class="cut-hide-sm">Доступ</span></button>
          <button type="button" class="cut-hdr-btn is-bordered" data-cu-action="open-manage" title="Статусы, поля и настройки">${svg('settings', 13)} <span class="cut-hide-sm">Управление</span></button>
        </div>
      </div>`;
  }

  function renderViewsBarHtml(scope, activeView) {
    const rawViews = ensureScopeViews(scope);
    const views = rawViews.filter((v) => v.pinned).concat(rawViews.filter((v) => !v.pinned));
    const tabsHtml = views.map((vw) => {
      const cat = VIEW_CATALOG.find((c) => c.type === vw.type) || VIEW_CATALOG[0];
      const act = vw.id === activeView.id;
      const renaming = isInlineRenaming('view', vw.id);
      return `
        <div class="cut-view-tab-wrap ${act ? 'is-active' : ''} ${vw.pinned ? 'is-pinned' : ''}" data-cu-dnd-view="${esc(vw.id)}" data-cu-view-id="${esc(vw.id)}">
          ${renaming
            ? `<div class="cut-view-tab ${act ? 'is-active' : ''}" data-cu-stop="1">${svg(cat.icon, 13)}<input type="text" id="cut-inline-rename-input" class="cut-inline-rename-input" value="${esc(vw.name)}" style="width:110px" /></div>`
            : `<button type="button" class="cut-view-tab ${act ? 'is-active' : ''}" data-cu-select-view="${esc(vw.id)}" data-cu-dbl-rename="view" data-cu-rename-id="${esc(vw.id)}">
                ${vw.pinned ? `<span class="cut-view-tab-pin" title="Закреплённый вид">${svg('pin', 11)}</span>` : ''}
                ${svg(cat.icon, 13)}
                <span>${esc(vw.name)}</span>
              </button>`}
          <button type="button" class="cut-view-tab-menu" data-cu-pop="view-menu" data-cu-view-id="${esc(vw.id)}" data-cu-stop="1" title="Опции вида">${svg('more', 12)}</button>
        </div>`;
    }).join('');

    return `
      <div class="cut-views-bar">
        ${tabsHtml}
        <button type="button" class="cut-add-view-btn" data-cu-pop="add-view">${svg('plus', 13)} <span>Вид</span></button>
      </div>`;
  }

  function renderActiveTimerToolbarPill() {
    if (!rt.timer.taskId) return '';
    const srv = getSrv();
    const task = ((srv && srv.devTasks) || []).find((x) => x.id === rt.timer.taskId);
    if (!task) return '';
    const elapsed = (task.timeTrackedSec || 0) + Math.floor((Date.now() - rt.timer.startedAt) / 1000);
    return `
      <button type="button" class="cut-card-timer-pill is-toolbar" data-cu-toggle-timer="${esc(task.id)}" title="Остановить таймер (${esc(task.code)}: ${esc(task.title)})">
        <span class="cut-timer-dot"></span>
        <span>${esc(task.code)}</span>
        <span data-cu-live-timer="${esc(task.id)}">${formatTimerSec(elapsed)}</span>
      </button>`;
  }

  function renderToolbarHtml(view, editable) {
    const me = getCurrentUser();
    const filterCount = countActiveFilters(view);
    const isTaskListMode = view.type === 'board' || view.type === 'list' || view.type === 'table';

    const leftHtml = view.type === 'overview'
      ? `<span style="font-size:12px;color:var(--text-muted);font-weight:500">Виджеты и аналитика пространства</span>`
      : `
        ${isTaskListMode ? `
          <button type="button" class="cut-pill-btn ${view.groupBy !== 'none' ? 'is-active' : ''}" data-cu-pop="group-by">
            ${svg('layers', 12)} <span>Группа: ${esc(getGroupLabel(view.groupBy))}</span>
          </button>
          <button type="button" class="cut-pill-btn ${view.subtasksMode !== 'collapsed' ? 'is-active' : ''}" data-cu-pop="subtasks-mode">
            ${svg('subtask', 12)} <span>Подзадачи${view.subtasksMode === 'expanded' ? ': раскр.' : view.subtasksMode === 'separate' ? ': отд.' : ''}</span>
          </button>
        ` : ''}
      `;

    const rightHtml = `
      ${renderActiveTimerToolbarPill()}
      ${view.type === 'overview'
        ? `<button type="button" class="cut-tb-btn is-active" data-cu-pop="add-widget">${svg('plus', 13)} <span>Добавить виджет</span></button>`
        : `
          <button type="button" class="cut-tb-btn ${view.sortBy !== 'order' ? 'is-active' : ''}" data-cu-pop="sort" title="Сортировка">${svg('sort', 13)} <span>Сорт.</span></button>
          <button type="button" class="cut-tb-btn ${filterCount > 0 ? 'is-active' : ''}" data-cu-pop="filter">
            ${svg('filter', 13)} <span>Фильтр</span>${filterCount > 0 ? `<span class="cut-tb-badge">${filterCount}</span>` : ''}
          </button>
          <button type="button" class="cut-tb-btn ${view.showClosed ? 'is-active' : ''}" data-cu-action="toggle-closed" title="Показать/скрыть завершённые">${svg('check-circle', 13)} <span>Закрытые</span></button>
          <button type="button" class="cut-tb-btn ${view.filters.assignees.length ? 'is-active' : ''}" data-cu-pop="assignee-filter" title="Фильтр по исполнителю">${svg('users', 13)} <span>Люди</span></button>
          <button type="button" class="cut-me-btn ${view.meMode ? 'is-active' : ''}" data-cu-action="toggle-me" title="Режим «Мои задачи» (${esc(me.name)})">${avatarHtml(me, true)}</button>
          <div class="cut-search-inline">
            ${svg('search', 12)}
            <input type="text" id="cut-view-search" value="${esc(view.searchQuery || '')}" placeholder="Поиск..." />
            ${view.searchQuery ? `<button type="button" class="cut-sb-mini-btn" data-cu-action="clear-search">${svg('close', 10)}</button>` : ''}
          </div>
          <button type="button" class="cut-tb-btn" data-cu-pop="customize" title="Настроить поля карточек">${svg('sliders', 13)} <span>Вид</span></button>
        `}
      <div class="cut-split-add">
        <button type="button" class="cut-split-add-main" data-cu-action="quick-add-task" ${editable ? '' : 'disabled'}>${svg('plus', 13)} <span>Задача</span></button>
        <button type="button" class="cut-split-add-caret" data-cu-pop="add-dropdown" title="Ещё варианты создания">${svg('chevron-down', 12)}</button>
      </div>`;

    const chips = [];
    const f = view.filters || {};
    if (view.meMode) chips.push({ label: 'Только мои', kind: 'me' });
    (f.statuses || []).forEach((id) => chips.push({ label: `Статус: ${getStatusMeta(id).title}`, kind: 'status', val: id }));
    (f.priorities || []).forEach((id) => chips.push({ label: `Приоритет: ${(PRIORITY_META[id] || {}).label || id}`, kind: 'priority', val: id }));
    (f.assignees || []).forEach((id) => chips.push({ label: `Исп.: ${id === '__unassigned' ? 'Не назн.' : getUser(id).name.split(' ')[0]}`, kind: 'assignee', val: id }));
    (f.tags || []).forEach((tg) => chips.push({ label: `#${tg}`, kind: 'tag', val: tg }));
    if (f.source && f.source !== 'all') chips.push({ label: f.source === 'mcp' ? 'Источник: MCP' : 'Источник: Люди', kind: 'source' });
    if (f.dueFilter && f.dueFilter !== 'all') chips.push({ label: `Срок: ${f.dueFilter}`, kind: 'due' });
    if (f.hasSubtasks) chips.push({ label: 'Есть подзадачи', kind: 'hasSubtasks' });

    const stripHtml = chips.length
      ? `<div class="cut-active-filters-strip">
          ${chips.map((c) => `<span class="cut-filter-chip">${esc(c.label)}<button type="button" data-cu-rm-filter="${esc(c.kind)}" data-cu-rm-val="${esc(c.val || '')}">${svg('close', 10)}</button></span>`).join('')}
          <button type="button" class="cut-tb-btn" style="height:22px;font-size:11px" data-cu-action="reset-filters">Сбросить все</button>
        </div>`
      : '';

    return `<div class="cut-toolbar"><div class="cut-toolbar-left">${leftHtml}</div><div class="cut-toolbar-right">${rightHtml}</div></div>${stripHtml}`;
  }

  // =========================================================================
  // Render: BOARD VIEW (ClickUp + Trello)
  // =========================================================================

  function renderBulkBarHtml() {
    if (rt.selectedTaskIds.size <= 0) return '';
    return `
      <div class="cut-bulk-bar">
        <span class="cut-bulk-count">Выбрано: ${rt.selectedTaskIds.size}</span>
        <button type="button" class="cut-bulk-btn" data-cu-pop="bulk-status">${svg('layers', 12)} Статус</button>
        <button type="button" class="cut-bulk-btn" data-cu-pop="bulk-assignee">${svg('user', 12)} Исполнитель</button>
        <button type="button" class="cut-bulk-btn" data-cu-pop="bulk-priority">${svg('flag', 12)} Приоритет</button>
        <button type="button" class="cut-bulk-btn" data-cu-pop="bulk-move">${svg('folder', 12)} Перенести</button>
        <button type="button" class="cut-bulk-btn is-danger" data-cu-pop="confirm-bulk-delete">${svg('trash', 12)} Удалить</button>
        <button type="button" class="cut-bulk-btn" data-cu-action="bulk-clear" title="Снять выделение">${svg('close', 12)}</button>
      </div>`;
  }

  function renderBoardCardHtml(task, view, editable, gr) {
    const cf = view.cardFields || {};
    const assignee = getUser(task.assigneeId);
    const pr = PRIORITY_META[task.priority] || PRIORITY_META.none;
    const isDone = isClosedStatus(task.status);
    const subs = task.subtasks || [];
    const subDone = subs.filter((s) => s.done).length;
    const subsExpanded = view.subtasksMode === 'expanded' || rt.expandedCardSubs.has(task.id);
    const today = todayIso();
    const isOverdue = Boolean(task.dueDate && task.dueDate < today && !isDone);
    const isToday = Boolean(task.dueDate && task.dueDate === today && !isDone);
    const srv = getSrv();
    const firstKbId = (task.linkedKbIds || [])[0];
    const firstKb = firstKbId ? ((srv.knowledgeBase && srv.knowledgeBase.articles) || []).find((a) => a.id === firstKbId) : null;
    const isAiReview = task.status === 'ai_review' && task.aiProposal;
    const listInfo = rt.scope.kind !== 'list' ? findListInfo(task.listId || task.branchId) : null;
    const isSel = rt.selectedTaskIds.has(task.id);
    const isTimerRunning = rt.timer.taskId === task.id;
    const timerElapsed = isTimerRunning ? (task.timeTrackedSec || 0) + Math.floor((Date.now() - rt.timer.startedAt) / 1000) : 0;
    const isRenaming = isInlineRenaming('card', task.id) || rt.editingCardTitleId === task.id;

    const cardTitleHtml = isRenaming
      ? `<input type="text" class="cut-inline-rename-input cut-card-title-input" id="cut-inline-rename-input" data-cu-stop="1" data-cu-card-title-task="${esc(task.id)}" value="${esc(task.title)}" />`
      : `<h4 class="cut-card-title ${isDone ? 'is-done' : ''}" ${editable ? `data-cu-dbl-rename="card" data-cu-rename-id="${esc(task.id)}"` : ''}>${esc(task.title)}</h4>`;

    const progressPct = subs.length ? Math.round((subDone / subs.length) * 100) : Number((task.customFields || {}).cf_progress || 0);
    const dndEnabled = editable && (!gr || gr.droppable !== false);

    return `
      <article class="cut-card ${isAiReview ? 'is-ai-review' : ''} ${cf.compact ? 'is-compact' : ''} ${isSel ? 'is-selected' : ''}"
               data-cu-dnd-task="${esc(task.id)}"
               data-cu-dnd-enabled="${dndEnabled ? '1' : '0'}"
               data-cu-task-id="${esc(task.id)}"
               data-cu-open-task="${esc(task.id)}">
        ${cf.cover && task.coverColor ? `<div class="cut-card-cover" style="background:${esc(task.coverColor)}"></div>` : ''}
        ${editable ? `<label class="cut-card-select-chk" data-cu-stop="1" title="Выбрать (Shift+Click для диапазона)">
          <input type="checkbox" data-cu-select-task="${esc(task.id)}" ${isSel ? 'checked' : ''} />
        </label>` : ''}
        ${editable ? `<div class="cut-card-hover-tools" data-cu-stop="1">
          <button type="button" class="cut-sb-mini-btn" data-cu-edit-title="${esc(task.id)}" title="Переименовать">${svg('edit', 11)}</button>
          <button type="button" class="cut-sb-mini-btn" data-cu-pop="card-menu" data-cu-task-id="${esc(task.id)}" title="Ещё">${svg('more', 11)}</button>
        </div>` : ''}
        ${cf.code || task.source === 'mcp' || listInfo || isTimerRunning ? `
          <div class="cut-card-top">
            <div class="cut-card-id-row">
              ${cf.code ? `<span class="cut-task-code">${esc(task.code)}</span>` : ''}
              ${task.source === 'mcp' ? `<span class="mcp-chip">MCP</span>` : ''}
              ${listInfo ? `<span class="cut-card-list-chip">· ${esc(listInfo.list.name)}</span>` : ''}
              ${isTimerRunning ? `<button type="button" class="cut-card-timer-pill" data-cu-stop="1" data-cu-toggle-timer="${esc(task.id)}" title="Остановить таймер"><span class="cut-timer-dot"></span><span data-cu-live-timer="${esc(task.id)}">${formatTimerSec(timerElapsed)}</span></button>` : ''}
            </div>
          </div>` : ''}
        ${cardTitleHtml}
        ${cf.tags && (task.tags || []).length ? `
          <div class="cut-card-tags">
            ${task.tags.slice(0, 3).map((tg) => `<span class="cut-tag">#${esc(tg)}</span>`).join('')}
            ${task.tags.length > 3 ? `<span class="cut-tag">+${task.tags.length - 3}</span>` : ''}
          </div>` : ''}
        ${isAiReview ? `
          <div class="cut-card-ai-box">
            <div style="font-weight:700;color:var(--cu-amber-text);margin-bottom:2px">✦ ${esc(task.aiProposal.agentModel || 'AI')}</div>
            <div>${esc(task.aiProposal.summary)}</div>
            ${task.aiProposal.repoDiffSummary ? `<div class="cut-card-ai-diff">${esc(task.aiProposal.repoDiffSummary)}</div>` : ''}
          </div>
          <div class="cut-card-approval" data-cu-stop="1">
            <button type="button" class="btn btn-success-soft" data-cu-approve="${esc(task.id)}">Одобрить</button>
            <button type="button" class="btn btn-ghost" data-cu-reject="${esc(task.id)}">Доработать</button>
          </div>` : ''}
        ${cf.progress ? `<div class="cut-card-progress" title="${progressPct}%"><span style="width:${progressPct}%"></span></div>` : ''}
        <div class="cut-card-quickbar" data-cu-stop="1">
          <div class="cut-card-q-left">
            ${cf.assignee ? `<button type="button" class="cut-q-btn is-avatar" data-cu-pop="task-assignee" data-cu-task-id="${esc(task.id)}" title="Исполнитель: ${esc(assignee.name)}">${task.assigneeId ? avatarHtml(assignee, true) : svg('user', 13)}</button>` : ''}
            ${cf.dueDate ? `<button type="button" class="cut-q-btn ${isOverdue ? 'is-overdue' : isToday ? 'is-today' : ''}" data-cu-pop="task-due" data-cu-task-id="${esc(task.id)}" title="Срок">${svg('calendar', 12)}${task.dueDate ? `<span>${esc(formatShortDate(task.dueDate))}</span>` : ''}</button>` : ''}
            ${cf.priority ? `<button type="button" class="cut-q-btn" style="color:${pr.color}" data-cu-pop="task-priority" data-cu-task-id="${esc(task.id)}" title="Приоритет: ${esc(pr.label)}">${svg('flag', 12)}</button>` : ''}
            ${cf.tags ? `<button type="button" class="cut-q-btn" data-cu-pop="task-tags" data-cu-task-id="${esc(task.id)}" title="Теги">${svg('tag', 11)}</button>` : ''}
          </div>
          <div class="cut-card-q-right">
            ${cf.kb && firstKb ? `<button type="button" class="cut-q-btn" data-cu-open-kb="${esc(firstKb.id)}" title="БЗ: ${esc(firstKb.title)}">${svg('book', 12)}</button>` : ''}
            ${cf.subtasks && subs.length ? `<button type="button" class="cut-q-btn" data-cu-toggle-card-subs="${esc(task.id)}" title="Подзадачи">${svg('subtask', 11)}<span>${subDone}/${subs.length}</span></button>` : ''}
            ${cf.comments && (task.comments || []).length ? `<span class="cut-q-btn" title="Комментарии">${svg('message', 11)}<span>${task.comments.length}</span></span>` : ''}
          </div>
        </div>
        ${subsExpanded && subs.length ? `
          <div class="cut-card-subtasks" data-cu-stop="1">
            ${subs.map((st) => `
              <label class="cut-mini-sub ${st.done ? 'is-done' : ''}">
                <input type="checkbox" ${st.done ? 'checked' : ''} data-cu-toggle-sub="${esc(st.id)}" data-cu-parent="${esc(task.id)}" />
                <span>${esc(st.title)}</span>
              </label>`).join('')}
            ${editable ? `<form class="cut-mini-sub-add" data-cu-add-sub-form="${esc(task.id)}">
              <input type="text" placeholder="+ Подзадача..." />
            </form>` : ''}
          </div>` : ''}
      </article>`;
  }

  function renderSeparateSubtaskCardHtml(task, sub) {
    return `
      <article class="cut-card is-compact is-subtask-card is-subtask-separate-card" data-cu-open-task="${esc(task.id)}">
        <div class="cut-card-top">
          <div class="cut-card-id-row">
            <span class="cut-subtask-separate-badge" title="Родительская задача: ${esc(task.title)}">${svg('subtask', 10)} ${esc(task.code)}</span>
            ${sub.code ? `<span class="cut-task-code">${esc(sub.code)}</span>` : ''}
          </div>
        </div>
        <label class="cut-mini-sub ${sub.done ? 'is-done' : ''}" data-cu-stop="1" style="margin:2px 0 0">
          <input type="checkbox" ${sub.done ? 'checked' : ''} data-cu-toggle-sub="${esc(sub.id)}" data-cu-parent="${esc(task.id)}" />
          <span style="font-size:12.5px;font-weight:500">${esc(sub.title)}</span>
        </label>
      </article>`;
  }

  function renderInlineComposerFormHtml(gr, pos) {
    return `
      <form class="cut-inline-composer" data-cu-inline-create="${esc(gr.key)}" data-cu-inline-pos="${esc(pos || 'bottom')}">
        <input type="text" id="cut-inline-task-input" placeholder="Название задачи (Enter — создать ещё, Esc — закрыть)..." required />
        <div class="cut-inline-composer-row">
          <span style="font-size:11px;color:var(--text-muted)">${esc(gr.label)}</span>
          <div style="display:flex;gap:4px">
            <button type="button" class="btn btn-xs btn-ghost" data-cu-cancel-inline="1">Отмена</button>
            <button type="submit" class="btn btn-xs btn-primary">Создать</button>
          </div>
        </div>
      </form>`;
  }

  function renderBoardViewHtml(tasks, scope, view, editable) {
    const groups = buildGroups(tasks, scope, view);
    const colsHtml = groups.map((gr) => {
      const collapsed = rt.collapsedBoardCols.has(gr.key);
      const wipLimit = Number(gr.wipLimit || 0);
      const isWipOver = wipLimit > 0 && gr.tasks.length > wipLimit;
      if (collapsed) {
        return `
          <section class="cut-col is-collapsed ${isWipOver ? 'is-wip-over' : ''}"
                   style="--col-color:${esc(gr.color)}"
                   data-cu-col-key="${esc(gr.key)}"
                   data-cu-col-droppable="${gr.droppable && editable ? '1' : '0'}"
                   data-cu-expand-col="${esc(gr.key)}"
                   title="Развернуть «${esc(gr.label)}» (или перетащите задачу сюда)">
            <div class="cut-col-collapsed-inner">
              <span class="cut-col-count">${gr.tasks.length}${wipLimit > 0 ? `/${wipLimit}` : ''}</span>
              <span class="cut-col-collapsed-label">${esc(gr.label)}</span>
            </div>
          </section>`;
      }

      const cardsArr = [];
      gr.tasks.forEach((t) => {
        cardsArr.push(renderBoardCardHtml(t, view, editable, gr));
        if (view.subtasksMode === 'separate' && (t.subtasks || []).length) {
          t.subtasks.forEach((sub) => cardsArr.push(renderSeparateSubtaskCardHtml(t, sub)));
        }
      });
      const cardsHtml = cardsArr.length
        ? cardsArr.join('')
        : `<div class="cut-col-empty">Перетащите задачу сюда</div>`;

      const topComposerHtml = rt.inlineComposerCol === gr.key && rt.inlineComposerPos === 'top'
        ? `<div class="cut-col-inline-top">${renderInlineComposerFormHtml(gr, 'top')}</div>`
        : '';

      const footComposerHtml = rt.inlineComposerCol === gr.key && rt.inlineComposerPos !== 'top'
        ? renderInlineComposerFormHtml(gr, 'bottom')
        : `<button type="button" class="cut-col-add-btn" data-cu-open-inline="${esc(gr.key)}" data-cu-inline-pos="bottom" ${editable ? '' : 'disabled'}>${svg('plus', 13)} <span>Добавить задачу</span></button>`;

      const canDragCol = view.groupBy === 'status' && editable;
      const colRenaming = canDragCol && isInlineRenaming('col', gr.key);

      return `
        <section class="cut-col ${isWipOver ? 'is-wip-over' : ''}"
                 style="--col-color:${esc(gr.color)}"
                 data-cu-col-key="${esc(gr.key)}"
                 data-cu-col-droppable="${gr.droppable && editable ? '1' : '0'}">
          <div class="cut-col-head" ${canDragCol ? `data-cu-dnd-col-handle="${esc(gr.key)}"` : ''}>
            <div class="cut-col-head-row">
              <div class="cut-col-title-group">
                ${colRenaming
                  ? `<input type="text" id="cut-inline-rename-input" class="cut-inline-rename-input" data-cu-stop="1" value="${esc(gr.label)}" style="width:140px" />`
                  : `<span class="cut-status-pill" ${canDragCol ? `data-cu-dbl-rename="col" data-cu-rename-id="${esc(gr.key)}" title="Двойной клик для переименования"` : ''}>${esc(gr.label)}</span>`}
                ${wipLimit > 0
                  ? `<span class="cut-col-wip-badge ${isWipOver ? 'is-over' : ''}" title="WIP-лимит: ${wipLimit}">${gr.tasks.length}/${wipLimit}</span>`
                  : `<span class="cut-col-count">${gr.tasks.length}</span>`}
              </div>
              <div class="cut-col-actions" data-cu-stop="1">
                <button type="button" class="cut-sb-mini-btn" data-cu-pop="col-menu" data-cu-col-key="${esc(gr.key)}" title="Меню колонки">${svg('more', 13)}</button>
                ${editable ? `<button type="button" class="cut-sb-mini-btn" data-cu-open-inline="${esc(gr.key)}" data-cu-inline-pos="top" title="Добавить задачу в начало колонки">${svg('plus', 13)}</button>` : ''}
              </div>
            </div>
            ${gr.subtitle ? `<div class="cut-col-sub">${esc(gr.subtitle)}</div>` : ''}
          </div>
          <div class="cut-col-cards" data-cu-dropzone="${esc(gr.key)}">${topComposerHtml}${cardsHtml}</div>
          <div class="cut-col-foot">${footComposerHtml}</div>
        </section>`;
    }).join('');

    const addGroupHtml = view.groupBy === 'status' && editable
      ? `<div class="cut-add-group-col">
          ${rt.addGroupOpen
            ? `<form class="cut-add-group-form" id="cut-add-group-form">
                <input type="text" class="cut-pop-input" id="cut-new-group-name" placeholder="Название статуса..." required />
                <div class="cut-swatches" id="cut-new-group-swatches">
                  ${SWATCH_COLORS.slice(0, 8).map((c, i) => `<button type="button" class="cut-swatch ${i === 0 ? 'is-active' : ''}" data-cu-swatch="${c}" style="background:${c}"></button>`).join('')}
                </div>
                <input type="hidden" id="cut-new-group-color" value="${SWATCH_COLORS[0]}" />
                <div style="display:flex;justify-content:flex-end;gap:5px">
                  <button type="button" class="btn btn-xs btn-ghost" data-cu-action="cancel-add-group">Отмена</button>
                  <button type="submit" class="btn btn-xs btn-primary">Добавить</button>
                </div>
              </form>`
            : `<button type="button" class="cut-add-group-btn" data-cu-action="open-add-group">${svg('plus', 14)} <span>Добавить группу</span></button>`}
        </div>`
      : '';

    return `<div class="cut-board">${colsHtml}${addGroupHtml}</div>${renderBulkBarHtml()}`;
  }

  // =========================================================================
  // Render: LIST & TABLE VIEWS
  // =========================================================================

  function renderListViewHtml(tasks, scope, view, editable, isTableMode) {
    const cfg = ensureConfig();
    const groups = buildGroups(tasks, scope, view);
    const customFields = cfg.customFields || [];
    const showCf = isTableMode;
    const cols = view.columns || ['assignee', 'dueDate', 'priority', 'status', 'tags', 'kb', 'source'];

    const renderHeaders = () => `
      <tr>
        <th style="width:32px"><input type="checkbox" data-cu-select-all="1" ${tasks.length && tasks.every((t) => rt.selectedTaskIds.has(t.id)) ? 'checked' : ''} style="accent-color:var(--cu-purple)" /></th>
        <th class="is-sortable" data-cu-sort-col="title" style="min-width:260px">Задача ${view.sortBy === 'title' ? (view.sortDir === 'asc' ? '↑' : '↓') : ''}</th>
        ${cols.includes('assignee') ? `<th class="is-sortable" data-cu-sort-col="assignee">Исполнитель</th>` : ''}
        ${cols.includes('dueDate') ? `<th class="is-sortable" data-cu-sort-col="dueDate">Срок</th>` : ''}
        ${cols.includes('priority') ? `<th class="is-sortable" data-cu-sort-col="priority">Приоритет</th>` : ''}
        ${cols.includes('status') ? `<th class="is-sortable" data-cu-sort-col="status">Статус</th>` : ''}
        ${cols.includes('tags') ? `<th>Теги</th>` : ''}
        ${cols.includes('source') ? `<th>Источник</th>` : ''}
        ${showCf ? customFields.map((cf) => `<th>${esc(cf.name)}</th>`).join('') : ''}
        <th class="cut-col-add-th"><button type="button" class="cut-sb-mini-btn" data-cu-action="new-custom-field" title="Добавить колонку (поле)">${svg('plus', 12)}</button></th>
      </tr>`;

    const groupsHtml = groups.map((gr) => {
      const collapsed = rt.collapsedListGroups.has(gr.key);
      const rows = gr.tasks.map((task) => {
        const assignee = getUser(task.assigneeId);
        const pr = PRIORITY_META[task.priority] || PRIORITY_META.none;
        const st = getStatusMeta(task.status, scope);
        const subs = task.subtasks || [];
        const subOpen = view.subtasksMode === 'expanded' || rt.expandedListSubs.has(task.id);
        const isSel = rt.selectedTaskIds.has(task.id);
        const isDone = isClosedStatus(task.status, scope);
        const today = todayIso();
        const dueCls = task.dueDate && task.dueDate < today && !isDone ? 'color:var(--cu-red-text);font-weight:600' : '';

        const isRowRenaming = isInlineRenaming('row', task.id);
        const subRows = view.subtasksMode === 'separate' && subs.length
          ? subs.map((s) => `
              <tr class="cut-list-row is-subtask-separate" data-cu-open-task="${esc(task.id)}">
                <td data-cu-stop="1"><input type="checkbox" ${s.done ? 'checked' : ''} data-cu-toggle-sub="${esc(s.id)}" data-cu-parent="${esc(task.id)}" style="accent-color:var(--cu-purple)" /></td>
                <td>
                  <div class="cut-list-task-cell">
                    <span class="cut-subtask-separate-badge" title="Родительская задача: ${esc(task.title)}">${svg('subtask', 10)} ${esc(task.code)}</span>
                    <span class="cut-task-code">${esc(s.code || '')}</span>
                    <span class="cut-list-task-title ${s.done ? 'is-done' : ''}">${esc(s.title)}</span>
                  </div>
                </td>
                ${cols.includes('assignee') ? `<td>${task.assigneeId ? `<span class="cut-cell-btn">${avatarHtml(assignee, true)}<span>${esc(assignee.name.split(' ')[0])}</span></span>` : `<span style="color:var(--text-muted)">—</span>`}</td>` : ''}
                ${cols.includes('dueDate') ? `<td style="${dueCls}">${task.dueDate ? esc(formatShortDate(task.dueDate)) : '—'}</td>` : ''}
                ${cols.includes('priority') ? `<td style="color:${pr.color}">${svg('flag', 11)} ${esc(pr.short)}</td>` : ''}
                ${cols.includes('status') ? `<td><span class="cut-status-pill" style="background:${s.done ? '#16a34a' : esc(st.color)}">${s.done ? 'Готово' : esc(st.title)}</span></td>` : ''}
                ${cols.includes('tags') ? `<td>—</td>` : ''}
                ${cols.includes('source') ? `<td><span style="font-size:11px;color:var(--text-muted)">Подзадача</span></td>` : ''}
                ${showCf ? customFields.map(() => `<td>—</td>`).join('') : ''}
                <td></td>
              </tr>`).join('')
          : subOpen && subs.length
            ? subs.map((s) => `
                <tr class="cut-subtask-row">
                  <td></td>
                  <td colspan="${2 + cols.length + (showCf ? customFields.length : 0)}">
                    <label class="cut-subtask-indent" style="cursor:pointer">
                      <input type="checkbox" ${s.done ? 'checked' : ''} data-cu-toggle-sub="${esc(s.id)}" data-cu-parent="${esc(task.id)}" style="accent-color:var(--cu-purple)" />
                      <span class="cut-task-code">${esc(s.code || '')}</span>
                      <span style="${s.done ? 'text-decoration:line-through;opacity:0.6' : ''}">${esc(s.title)}</span>
                    </label>
                  </td>
                </tr>`).join('')
            : '';

        return `
          <tr class="cut-list-row ${isSel ? 'is-selected' : ''}"
              data-cu-dnd-row="${esc(task.id)}"
              data-cu-dnd-enabled="${editable ? '1' : '0'}"
              data-cu-task-id="${esc(task.id)}"
              data-cu-open-task="${esc(task.id)}">
            <td data-cu-stop="1">
              <div style="display:inline-flex;align-items:center;gap:4px">
                ${editable ? `<span class="cut-row-drag-handle" title="Перетащить">${svg('grip', 12)}</span>` : ''}
                <input type="checkbox" data-cu-select-task="${esc(task.id)}" ${isSel ? 'checked' : ''} style="accent-color:var(--cu-purple)" />
              </div>
            </td>
            <td>
              <div class="cut-list-task-cell">
                <span class="cut-list-status-dot" style="background:${esc(st.color)}" data-cu-stop="1" data-cu-pop="task-status" data-cu-task-id="${esc(task.id)}" title="${esc(st.title)}"></span>
                <span class="cut-task-code">${esc(task.code)}</span>
                ${isRowRenaming
                  ? `<input type="text" id="cut-inline-rename-input" class="cut-inline-rename-input" data-cu-stop="1" value="${esc(task.title)}" style="flex:1;min-width:140px" />`
                  : `<span class="cut-list-task-title ${isDone ? 'is-done' : ''}" ${editable ? `data-cu-dbl-rename="row" data-cu-rename-id="${esc(task.id)}"` : ''}>${esc(task.title)}</span>`}
                ${subs.length ? `<button type="button" class="cut-q-btn" data-cu-stop="1" data-cu-toggle-list-subs="${esc(task.id)}">${subOpen ? '▾' : '▸'} ${subs.filter((x) => x.done).length}/${subs.length}</button>` : ''}
              </div>
            </td>
            ${cols.includes('assignee') ? `<td data-cu-stop="1"><button type="button" class="cut-cell-btn" data-cu-pop="task-assignee" data-cu-task-id="${esc(task.id)}">${task.assigneeId ? `${avatarHtml(assignee, true)}<span>${esc(assignee.name.split(' ')[0])}</span>` : `<span style="color:var(--text-muted)">—</span>`}</button></td>` : ''}
            ${cols.includes('dueDate') ? `<td data-cu-stop="1"><button type="button" class="cut-cell-btn" style="${dueCls}" data-cu-pop="task-due" data-cu-task-id="${esc(task.id)}">${task.dueDate ? esc(formatShortDate(task.dueDate)) : '—'}</button></td>` : ''}
            ${cols.includes('priority') ? `<td data-cu-stop="1"><button type="button" class="cut-cell-btn" style="color:${pr.color}" data-cu-pop="task-priority" data-cu-task-id="${esc(task.id)}">${svg('flag', 12)} <span>${esc(pr.short)}</span></button></td>` : ''}
            ${cols.includes('status') ? `<td data-cu-stop="1"><button type="button" class="cut-status-pill" style="background:${esc(st.color)};border:none;cursor:pointer" data-cu-pop="task-status" data-cu-task-id="${esc(task.id)}">${esc(st.title)}</button></td>` : ''}
            ${cols.includes('tags') ? `<td data-cu-stop="1"><div class="cut-card-tags" data-cu-pop="task-tags" data-cu-task-id="${esc(task.id)}" style="cursor:pointer">${(task.tags || []).length ? task.tags.slice(0, 2).map((tg) => `<span class="cut-tag">#${esc(tg)}</span>`).join('') : `<span style="color:var(--text-muted)">+</span>`}</div></td>` : ''}
            ${cols.includes('source') ? `<td>${task.source === 'mcp' ? `<span class="mcp-chip">MCP</span>` : `<span style="font-size:11.5px;color:var(--text-muted)">Команда</span>`}</td>` : ''}
            ${showCf ? customFields.map((cf) => {
              const val = (task.customFields || {})[cf.id];
              if (cf.type === 'dropdown') {
                return `<td data-cu-stop="1"><select class="cut-cell-input" data-cu-cf-task="${esc(task.id)}" data-cu-cf-id="${esc(cf.id)}"><option value="">—</option>${(cf.options || []).map((opt) => `<option value="${esc(opt)}" ${val === opt ? 'selected' : ''}>${esc(opt)}</option>`).join('')}</select></td>`;
              }
              return `<td data-cu-stop="1"><input type="${cf.type === 'number' || cf.type === 'progress' ? 'number' : 'text'}" class="cut-cell-input" value="${esc(val == null ? '' : val)}" data-cu-cf-task="${esc(task.id)}" data-cu-cf-id="${esc(cf.id)}" /></td>`;
            }).join('') : ''}
            <td></td>
          </tr>${subRows}`;
      }).join('');

      return `
        <section class="cut-list-group" data-cu-list-drop="${esc(gr.key)}" data-cu-col-droppable="${gr.droppable ? '1' : '0'}">
          ${view.groupBy === 'none' ? '' : `
            <div class="cut-list-group-head" data-cu-toggle-list-group="${esc(gr.key)}">
              <div class="cut-list-group-head-left">
                <span class="cut-sb-chevron ${collapsed ? 'is-collapsed' : ''}">${svg('chevron-down', 13)}</span>
                <span class="cut-status-pill" style="background:${esc(gr.color)}">${esc(gr.label)}</span>
                <span class="cut-col-count">${gr.tasks.length}</span>
                ${gr.subtitle ? `<span style="font-size:11px;color:var(--cu-amber-text);font-weight:600">· ${esc(gr.subtitle)}</span>` : ''}
              </div>
            </div>`}
          ${collapsed ? '' : `
            <div class="cut-list-table-wrap">
              <table class="cut-list-table">
                <thead>${renderHeaders()}</thead>
                <tbody>${rows || `<tr><td colspan="12" style="padding:14px;text-align:center;color:var(--text-muted)">Нет задач в этой группе</td></tr>`}</tbody>
              </table>
            </div>
            ${editable ? `
              <div class="cut-list-add-row">
                ${rt.inlineComposerCol === gr.key
                  ? `<form data-cu-inline-create="${esc(gr.key)}" style="display:flex;gap:6px;width:100%">
                      <input type="text" id="cut-inline-task-input" class="cut-list-add-input" placeholder="Название задачи (Enter)..." required />
                      <button type="submit" class="btn btn-xs btn-primary">Создать</button>
                      <button type="button" class="btn btn-xs btn-ghost" data-cu-cancel-inline="1">Отмена</button>
                    </form>`
                  : `<button type="button" class="cut-tb-btn" data-cu-open-inline="${esc(gr.key)}">${svg('plus', 12)} Добавить задачу</button>`}
              </div>` : ''}`}
        </section>`;
    }).join('');

    const exportBtn = isTableMode
      ? `<div style="display:flex;justify-content:flex-end"><button type="button" class="btn btn-xs btn-ghost" data-cu-action="export-csv">${svg('download', 12)} Экспорт CSV</button></div>`
      : '';

    const bulkBar = renderBulkBarHtml();

    return `<div class="cut-list-view">${exportBtn}${groupsHtml}</div>${bulkBar}`;
  }

  // =========================================================================
  // Render: OVERVIEW / WIDGETS VIEW
  // =========================================================================

  function renderOverviewHtml(tasks, scope) {
    const srv = getSrv();
    const cfg = ensureConfig();
    const meta = getScopeMeta(scope);
    const widgets = ensureScopeWidgets(scope);
    const statuses = getStatusesForScope(scope);
    const doneCnt = tasks.filter((t) => isClosedStatus(t.status, scope)).length;
    const today = todayIso();
    const overdueCnt = tasks.filter((t) => t.dueDate && t.dueDate < today && !isClosedStatus(t.status, scope)).length;
    const mcpCnt = tasks.filter((t) => t.source === 'mcp').length;

    const renderWidgetBody = (wid) => {
      if (wid === 'lists_summary') {
        const s = normalizeScope(scope);
        const rows = [];
        const pushList = (sp, fl, br) => {
          const lt = getScopeTasks({ kind: 'list', spaceId: sp.id, folderId: fl ? fl.id : null, listId: br.id });
          const ld = lt.filter((t) => isClosedStatus(t.status, s)).length;
          const pct = lt.length ? Math.round((ld / lt.length) * 100) : 0;
          rows.push({ sp, fl, br, total: lt.length, done: ld, pct });
        };
        if (s.kind === 'all') {
          (srv.spaces || []).forEach((sp) => {
            (sp.lists || []).forEach((dl) => { if (dl.type === 'dev-board' || !dl.type) pushList(sp, null, dl); });
            (sp.folders || []).forEach((fl) => getFolderLists(fl).forEach((br) => { if (br.type === 'dev-board' || !br.type) pushList(sp, fl, br); }));
          });
        } else if (s.kind === 'space' && meta.space) {
          (meta.space.lists || []).forEach((dl) => { if (dl.type === 'dev-board' || !dl.type) pushList(meta.space, null, dl); });
          (meta.space.folders || []).forEach((fl) => getFolderLists(fl).forEach((br) => { if (br.type === 'dev-board' || !br.type) pushList(meta.space, fl, br); }));
        } else if (s.kind === 'folder' && meta.folder) {
          getFolderLists(meta.folder).forEach((br) => { if (br.type === 'dev-board' || !br.type) pushList(meta.space, meta.folder, br); });
        } else if (meta.list) {
          pushList(meta.space, meta.folder, meta.list);
        }
        return rows.length
          ? `<table class="cut-ov-table"><thead><tr><th>Список</th><th>Расположение</th><th>Задач</th><th style="width:160px">Прогресс</th></tr></thead><tbody>
              ${rows.map((r) => `<tr>
                <td><button type="button" class="cut-ov-link" data-cu-nav-scope='${esc(JSON.stringify({ kind: 'list', spaceId: r.sp.id, folderId: r.fl ? r.fl.id : null, listId: r.br.id }))}'>${svg('list', 12)} ${esc(r.br.name)}</button></td>
                <td style="color:var(--text-muted)">${esc(r.sp.name)}${r.fl ? ` / ${esc(r.fl.name)}` : ''}</td>
                <td>${r.done}/${r.total}</td>
                <td><div style="display:flex;align-items:center;gap:8px"><div class="cut-bar-track" style="flex:1"><div class="cut-bar-fill" style="width:${r.pct}%;background:#16a34a"></div></div><span style="font-size:11px;width:30px;text-align:right">${r.pct}%</span></div></td>
              </tr>`).join('')}
            </tbody></table>`
          : `<div style="color:var(--text-muted)">В этом разделе нет списков задач.</div>`;
      }
      if (wid === 'status_donut') {
        const total = tasks.length || 1;
        const r = 46;
        const circ = 2 * Math.PI * r;
        let offset = 0;
        const arcs = statuses.map((st) => {
          const cnt = tasks.filter((t) => t.status === st.id).length;
          const len = (cnt / total) * circ;
          const html = cnt ? `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${esc(st.color)}" stroke-width="16" stroke-dasharray="${len} ${circ - len}" stroke-dashoffset="${-offset}" transform="rotate(-90 60 60)" />` : '';
          offset += len;
          return html;
        }).join('');
        return `
          <div class="cut-donut-wrap">
            <svg width="120" height="120" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--bg-subtle)" stroke-width="16" />
              ${arcs}
              <text x="60" y="58" text-anchor="middle" fill="var(--text-primary)" font-size="18" font-weight="700">${tasks.length}</text>
              <text x="60" y="73" text-anchor="middle" fill="var(--text-muted)" font-size="10">задач</text>
            </svg>
            <div class="cut-donut-legend">
              ${statuses.map((st) => {
                const cnt = tasks.filter((t) => t.status === st.id).length;
                return `<div class="cut-legend-row"><span class="cut-legend-left"><span class="cut-dot" style="background:${esc(st.color)}"></span>${esc(st.title)}</span><strong>${cnt}</strong></div>`;
              }).join('')}
            </div>
          </div>`;
      }
      if (wid === 'priority_bars') {
        const max = Math.max(1, ...PRIORITY_ORDER.map((p) => tasks.filter((t) => t.priority === p).length));
        return `<div class="cut-bar-list">
          ${PRIORITY_ORDER.map((p) => {
            const pm = PRIORITY_META[p];
            const cnt = tasks.filter((t) => t.priority === p).length;
            return `<div class="cut-bar-row"><span style="color:${pm.color};font-weight:600">${esc(pm.label)}</span><div class="cut-bar-track"><div class="cut-bar-fill" style="width:${(cnt / max) * 100}%;background:${pm.color}"></div></div><strong style="text-align:right">${cnt}</strong></div>`;
          }).join('')}
        </div>`;
      }
      if (wid === 'team_workload') {
        const users = getHumanUsers();
        const max = Math.max(1, ...users.map((u) => tasks.filter((t) => t.assigneeId === u.id).length));
        return `<div class="cut-bar-list">
          ${users.map((u) => {
            const cnt = tasks.filter((t) => t.assigneeId === u.id).length;
            return `<div class="cut-bar-row" style="grid-template-columns:145px 1fr 34px"><span style="display:flex;align-items:center;gap:6px;min-width:0">${avatarHtml(u, true)}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(u.name.split(' ')[0])}</span></span><div class="cut-bar-track"><div class="cut-bar-fill" style="width:${(cnt / max) * 100}%;background:${esc(u.avatarColor || '#5f55ee')}"></div></div><strong style="text-align:right">${cnt}</strong></div>`;
          }).join('')}
        </div>`;
      }
      if (wid === 'due_soon') {
        const week = addDaysIso(today, 7);
        const list = tasks.filter((t) => t.dueDate && t.dueDate <= week && !isClosedStatus(t.status, scope)).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 6);
        return list.length
          ? `<div style="display:flex;flex-direction:column;gap:6px">${list.map((t) => `
              <button type="button" class="cut-pop-item" data-cu-open-task="${esc(t.id)}" style="border:1px solid var(--border-hairline);background:var(--bg-subtle)">
                <span class="cut-task-code">${esc(t.code)}</span>
                <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t.title)}</span>
                <span style="font-size:11px;font-weight:700;color:${t.dueDate < today ? 'var(--cu-red-text)' : 'var(--cu-amber-text)'}">${esc(formatShortDate(t.dueDate))}</span>
              </button>`).join('')}</div>`
          : `<div style="color:var(--text-muted)">Нет горящих задач на ближайшие 7 дней 🎉</div>`;
      }
      if (wid === 'ai_pipeline') {
        const list = tasks.filter((t) => t.status === 'ai_review' || t.source === 'mcp');
        return list.length
          ? `<div style="display:flex;flex-direction:column;gap:8px">${list.map((t) => `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border:1px solid var(--border-hairline);border-radius:8px;background:var(--bg-subtle)">
                <button type="button" class="cut-ov-link" data-cu-open-task="${esc(t.id)}" style="flex:1;min-width:0;text-align:left">
                  <span class="cut-task-code">${esc(t.code)}</span>
                  ${t.source === 'mcp' ? `<span class="mcp-chip">MCP</span>` : ''}
                  <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t.title)}</span>
                </button>
                ${t.status === 'ai_review' ? `<div style="display:flex;gap:5px"><button type="button" class="btn btn-xs btn-success-soft" data-cu-approve="${esc(t.id)}">Одобрить</button><button type="button" class="btn btn-xs btn-ghost" data-cu-reject="${esc(t.id)}">Доработать</button></div>` : `<span class="cut-status-pill" style="background:${esc(getStatusMeta(t.status).color)}">${esc(getStatusMeta(t.status).title)}</span>`}
              </div>`).join('')}</div>`
          : `<div style="color:var(--text-muted)">Нет активных AI/MCP задач.</div>`;
      }
      if (wid === 'notes') {
        const val = cfg.notesByScope[scopeKey(scope)] || '';
        return `<textarea class="cut-notes-ta" id="cut-scope-notes" placeholder="Запишите цели спринта, ссылки или договорённости...">${esc(val)}</textarea>`;
      }
      if (wid === 'bookmarks') {
        const arts = (srv.knowledgeBase && srv.knowledgeBase.articles) || [];
        return arts.length
          ? `<div style="display:flex;flex-direction:column;gap:6px">${arts.slice(0, 6).map((a) => `
              <button type="button" class="cut-pop-item" data-cu-open-kb="${esc(a.id)}" style="border:1px solid var(--border-hairline)">
                ${svg('book', 13)} <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(a.title)}</span>
              </button>`).join('')}</div>`
          : `<div style="color:var(--text-muted)">Нет статей БЗ.</div>`;
      }
      return '';
    };

    return `
      <div class="cut-overview">
        <div class="cut-ov-hero">
          <div>
            <div class="cut-ov-title-row">
              ${meta.space ? spaceBadgeHtml(meta.space, 'is-lg') : `<span class="cut-space-badge is-lg" style="background:#5f55ee">${svg('layers', 16)}</span>`}
              <h2 class="cut-ov-title">${esc(meta.title)}</h2>
            </div>
            ${meta.description ? `<p class="cut-ov-desc">${esc(meta.description)}</p>` : ''}
          </div>
          <div class="cut-ov-stats">
            <div class="cut-ov-stat"><strong>${tasks.length}</strong><span>Всего</span></div>
            <div class="cut-ov-stat"><strong style="color:var(--cu-green-text)">${doneCnt}</strong><span>Готово</span></div>
            <div class="cut-ov-stat"><strong style="color:${overdueCnt ? 'var(--cu-red-text)' : 'var(--text-primary)'}">${overdueCnt}</strong><span>Просрочено</span></div>
            <div class="cut-ov-stat"><strong style="color:var(--cu-purple-text)">${mcpCnt}</strong><span>MCP</span></div>
          </div>
        </div>
        <div class="cut-widgets-grid">
          ${widgets.map((w) => {
            const def = WIDGET_CATALOG.find((x) => x.id === w.id);
            if (!def) return '';
            return `
              <section class="cut-widget ${w.wide ? 'is-wide' : ''}" data-cu-dnd-widget="${esc(w.id)}">
                <div class="cut-widget-head">
                  <span class="cut-widget-title">${esc(def.title)}</span>
                  <div style="display:flex;gap:3px" data-cu-stop="1">
                    <button type="button" class="cut-sb-mini-btn" data-cu-widget-wide="${esc(w.id)}" title="${w.wide ? '1 колонка' : 'На всю ширину'}">${w.wide ? '◧' : '▭'}</button>
                    <button type="button" class="cut-sb-mini-btn" data-cu-widget-rm="${esc(w.id)}" title="Скрыть виджет">${svg('close', 12)}</button>
                  </div>
                </div>
                <div class="cut-widget-body">${renderWidgetBody(w.id)}</div>
              </section>`;
          }).join('')}
        </div>
      </div>`;
  }

  // =========================================================================
  // Render: CALENDAR VIEW
  // =========================================================================

  function renderCalendarViewHtml(tasks) {
    const now = new Date();
    const viewDate = new Date(now.getFullYear(), now.getMonth() + rt.calMonthOffset, 1);
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const monthName = viewDate.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
    const firstDayIdx = (viewDate.getDay() + 6) % 7; // Monday = 0
    const startGrid = new Date(year, month, 1 - firstDayIdx);
    const today = todayIso();

    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(startGrid.getFullYear(), startGrid.getMonth(), startGrid.getDate() + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const dayTasks = tasks.filter((t) => t.dueDate === iso);
      cells.push(`
        <div class="cut-cal-cell ${d.getMonth() !== month ? 'is-outside' : ''} ${iso === today ? 'is-today' : ''}" data-cu-cal-day="${iso}">
          <div class="cut-cal-day-row">
            <span class="cut-cal-day-num">${d.getDate()}</span>
            <button type="button" class="cut-cal-add-day" data-cu-cal-add="${iso}" title="Добавить задачу на ${iso}">${svg('plus', 11)}</button>
          </div>
          ${dayTasks.slice(0, 4).map((t) => {
            const st = getStatusMeta(t.status);
            return `<div class="cut-cal-pill" data-cu-dnd-cal-task="${esc(t.id)}" style="--pill-color:${esc(st.color)}" data-cu-task-id="${esc(t.id)}" data-cu-open-task="${esc(t.id)}" title="${esc(t.code + ' ' + t.title)}">${esc(t.title)}</div>`;
          }).join('')}
          ${dayTasks.length > 4 ? `<span style="font-size:10px;color:var(--text-muted);padding-left:4px">+${dayTasks.length - 4} ещё</span>` : ''}
        </div>`);
    }

    const unscheduled = tasks.filter((t) => !t.dueDate);
    return `
      <div class="cut-calendar-shell">
        <div class="cut-cal-main">
          <div class="cut-cal-head">
            <div style="display:flex;align-items:center;gap:6px">
              <button type="button" class="cut-icon-btn" data-cu-cal-nav="-1">${svg('chevron-left', 15)}</button>
              <strong style="text-transform:capitalize;min-width:140px;text-align:center">${esc(monthName)}</strong>
              <button type="button" class="cut-icon-btn" data-cu-cal-nav="1">${svg('chevron-right', 15)}</button>
            </div>
            <button type="button" class="btn btn-xs btn-ghost" data-cu-cal-nav="0">Сегодня</button>
          </div>
          <div class="cut-cal-weekdays">
            ${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((w) => `<div>${w}</div>`).join('')}
          </div>
          <div class="cut-cal-grid">${cells.join('')}</div>
        </div>
        <aside class="cut-cal-unscheduled" data-cu-cal-unscheduled="1">
          <div class="cut-cal-unscheduled-head"><span>Без срока</span><span class="cut-col-count">${unscheduled.length}</span></div>
          <div class="cut-cal-unscheduled-list">
            ${unscheduled.map((t) => `<div class="cut-cal-pill" data-cu-dnd-cal-task="${esc(t.id)}" style="--pill-color:${esc(getStatusMeta(t.status).color)}" data-cu-task-id="${esc(t.id)}" data-cu-open-task="${esc(t.id)}">${esc(t.title)}</div>`).join('') || `<div style="font-size:11.5px;color:var(--text-muted);text-align:center;padding:12px">Все задачи со сроками</div>`}
          </div>
        </aside>
      </div>`;
  }

  // =========================================================================
  // Render: TIMELINE / GANTT VIEW
  // =========================================================================

  function renderTimelineViewHtml(tasks) {
    const today = todayIso();
    const totalDays = rt.tlZoom === 'week' ? 42 : 28;
    const dayW = rt.tlZoom === 'week' ? 28 : 42;
    const startBase = addDaysIso(today, -10);
    const days = [];
    for (let i = 0; i < totalDays; i++) {
      const iso = addDaysIso(startBase, i);
      const d = new Date(iso + 'T12:00:00');
      days.push({ iso, label: `${d.getDate()}`, wd: d.toLocaleDateString('ru-RU', { weekday: 'short' }), isWeekend: d.getDay() === 0 || d.getDay() === 6, isToday: iso === today });
    }
    const dayIdx = (iso) => {
      if (!iso) return -1;
      return Math.round((new Date(iso + 'T12:00:00') - new Date(startBase + 'T12:00:00')) / 86400000);
    };
    const todayLeft = dayIdx(today) * dayW + Math.floor(dayW / 2);

    return `
      <div class="cut-timeline-shell">
        <div class="cut-tl-bar">
          <div style="font-size:12px;color:var(--text-muted)">Показано задач: <strong>${tasks.length}</strong> · Тяните полосу или её края для изменения сроков</div>
          <div style="display:flex;gap:4px">
            <button type="button" class="cut-tb-btn ${rt.tlZoom === 'day' ? 'is-active' : ''}" data-cu-tl-zoom="day">Дни</button>
            <button type="button" class="cut-tb-btn ${rt.tlZoom === 'week' ? 'is-active' : ''}" data-cu-tl-zoom="week">6 недель</button>
          </div>
        </div>
        <div class="cut-tl-scroll">
          <div class="cut-tl-table" style="--tl-day-w:${dayW}px">
            <div class="cut-tl-left">
              <div class="cut-tl-left-head">Задача</div>
              ${tasks.map((t) => {
                const st = getStatusMeta(t.status);
                return `<div class="cut-tl-left-row" data-cu-open-task="${esc(t.id)}"><span class="cut-list-status-dot" style="background:${esc(st.color)}"></span><span class="cut-task-code">${esc(t.code)}</span><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px">${esc(t.title)}</span></div>`;
              }).join('')}
            </div>
            <div class="cut-tl-right">
              <div class="cut-tl-days-head">
                ${days.map((d) => `<div class="cut-tl-day-col ${d.isWeekend ? 'is-weekend' : ''} ${d.isToday ? 'is-today' : ''}"><span>${d.label}</span><span style="font-size:9px;opacity:0.75">${esc(d.wd)}</span></div>`).join('')}
              </div>
              <div class="cut-tl-today-line" style="left:${todayLeft}px"></div>
              ${tasks.map((t) => {
                const startIso = t.startDate || t.dueDate || today;
                const dueIso = t.dueDate || addDaysIso(startIso, 2);
                const sIdx = dayIdx(startIso);
                const eIdx = dayIdx(dueIso);
                const left = Math.max(0, Math.min(sIdx, eIdx)) * dayW + 3;
                const span = Math.max(1, Math.abs(eIdx - sIdx) + 1);
                const width = Math.max(dayW - 6, span * dayW - 6);
                const st = getStatusMeta(t.status);
                return `
                  <div class="cut-tl-row-track">
                    ${days.map((d) => `<div class="cut-tl-cell ${d.isWeekend ? 'is-weekend' : ''}"></div>`).join('')}
                    <div class="cut-tl-task-bar"
                         style="left:${left}px;width:${width}px;background:${esc(st.color)}"
                         data-cu-dnd-tl-task="${esc(t.id)}"
                         data-cu-tl-start="${esc(startIso)}"
                         data-cu-tl-due="${esc(dueIso)}"
                         data-cu-tl-day-w="${dayW}"
                         data-cu-open-task="${esc(t.id)}"
                         title="${esc(t.title)} (${esc(startIso)} → ${esc(dueIso)})">
                      <span class="cut-tl-resize-l" data-cu-tl-edge="start" data-cu-stop="1" title="Изменить начало"></span>
                      <button type="button" class="cut-tl-nudge" data-cu-stop="1" data-cu-tl-nudge="${esc(t.id)}" data-cu-days="-1" title="-1 день">‹</button>
                      <span style="flex:1;overflow:hidden;text-overflow:ellipsis">${esc(t.title)}</span>
                      <button type="button" class="cut-tl-nudge" data-cu-stop="1" data-cu-tl-nudge="${esc(t.id)}" data-cu-days="1" title="+1 день">›</button>
                      <span class="cut-tl-resize-r" data-cu-tl-edge="end" data-cu-stop="1" title="Изменить срок"></span>
                    </div>
                  </div>`;
              }).join('')}
            </div>
          </div>
        </div>
      </div>`;
  }

  // =========================================================================
  // Main Workspace Render
  // =========================================================================

  function createViewOfType(type) {
    const views = ensureScopeViews(rt.scope);
    let vw = makeDefaultView(type);
    if ((type === 'doc' || type === 'sheet') && window.LaconioTasksDocs) {
      const created = window.LaconioTasksDocs.createLinkedItemForView(type, rt.scope, docsApi());
      if (created) {
        vw.name = created.name;
        if (created.docId) vw.docId = created.docId;
        if (created.sheetId) vw.sheetId = created.sheetId;
        window.LaconioTasksDocs.attachViewIdToItem(type, created.docId || created.sheetId, vw.id, docsApi());
      }
    }
    views.push(vw);
    ensureConfig().activeViewByScope[scopeKey(rt.scope)] = vw.id;
    closePopover();
    saveAll(true);
    renderWorkspace();
    toast(`Добавлен вид «${vw.name}»`, 'success');
    return vw;
  }

  function docsApi() {
    return {
      getConfig: () => ensureConfig(),
      getSrv: () => getSrv(),
      getCurrentUser: () => getCurrentUser(),
      getUser: (uid) => getUser(uid),
      getHumanUsers: () => getHumanUsers(),
      getStatusMeta: (stId) => getStatusMeta(stId, rt.scope),
      avatarHtml: (u, sm) => avatarHtml(u, sm),
      findListInfo: (lid) => findListInfo(lid),
      getAllTaskLists: () => getAllTaskLists(),
      scopeKey: (s) => scopeKey(s),
      saveAll: (skipSync) => saveAll(skipSync),
      renderWorkspace: () => renderWorkspace(),
      navigateToScope: (next) => navigateToScope(next),
      openTaskModal: (taskId) => openModal('task', { taskId }),
      createViewOfType: (type) => createViewOfType(type),
      toast: (msg, tp) => toast(msg, tp)
    };
  }

  function renderWorkspace() {
    if (!rt.container) return;
    const scrollSnap = captureScrollState();
    ensureConfig();
    rt.scope = normalizeScope(rt.scope);

    // Dedicated Space: Документы и таблицы
    if (rt.scope.kind === 'docs_hub') {
      const hubHtml = window.LaconioTasksDocs
        ? window.LaconioTasksDocs.renderDocsHubHtml(docsApi())
        : `<div style="padding:24px;color:var(--text-muted)">Модуль документов не загружен.</div>`;
      rt.container.innerHTML = `
        <div class="cut-shell">
          ${renderSidebarHtml()}
          <div class="cut-main">
            ${renderHeaderBarHtml(rt.scope)}
            <div class="cut-content" style="overflow:hidden;display:flex;flex-direction:column">${hubHtml}</div>
          </div>
        </div>`;
      restoreScrollState(scrollSnap);
      initDnD();
      return;
    }

    const activeView = getActiveView(rt.scope);
    const editable = canEditCurrent();
    const isDocOrSheetView = activeView.type === 'doc' || activeView.type === 'sheet';
    const tasks = isDocOrSheetView ? [] : getVisibleTasks(rt.scope, activeView);

    let viewHtml = '';
    if (activeView.type === 'board') viewHtml = renderBoardViewHtml(tasks, rt.scope, activeView, editable);
    else if (activeView.type === 'list') viewHtml = renderListViewHtml(tasks, rt.scope, activeView, editable, false);
    else if (activeView.type === 'table') viewHtml = renderListViewHtml(tasks, rt.scope, activeView, editable, true);
    else if (activeView.type === 'overview') viewHtml = renderOverviewHtml(tasks, rt.scope);
    else if (activeView.type === 'calendar') viewHtml = renderCalendarViewHtml(tasks);
    else if (activeView.type === 'timeline') viewHtml = renderTimelineViewHtml(tasks);
    else if (activeView.type === 'doc' && window.LaconioTasksDocs) viewHtml = window.LaconioTasksDocs.renderDocViewHtml(activeView, rt.scope, docsApi());
    else if (activeView.type === 'sheet' && window.LaconioTasksDocs) viewHtml = window.LaconioTasksDocs.renderSheetViewHtml(activeView, rt.scope, docsApi());

    const readonlyBanner = !editable
      ? `<div class="cut-readonly-banner"><span>Режим только чтения для текущей роли — изменения задач отключены.</span></div>`
      : '';

    const listEnrichHtml = (!isDocOrSheetView && rt.scope.kind === 'list' && window.LaconioTasksDocs)
      ? window.LaconioTasksDocs.renderListEnrichmentHtml(findListInfo(rt.scope.listId), docsApi())
      : '';

    rt.container.innerHTML = `
      <div class="cut-shell">
        ${renderSidebarHtml()}
        <div class="cut-main">
          ${renderHeaderBarHtml(rt.scope)}
          ${renderViewsBarHtml(rt.scope, activeView)}
          ${isDocOrSheetView ? '' : renderToolbarHtml(activeView, editable)}
          ${readonlyBanner}
          ${listEnrichHtml}
          <div class="cut-content" ${isDocOrSheetView ? 'style="overflow:hidden;display:flex;flex-direction:column"' : ''}>${viewHtml}</div>
        </div>
      </div>`;

    restoreScrollState(scrollSnap);
    initDnD();

    if (rt.inlineComposerCol) {
      requestAnimationFrame(() => {
        const inp = document.getElementById('cut-inline-task-input');
        if (inp) inp.focus();
      });
    }
    if (rt.inlineRename || rt.editingCardTitleId) {
      requestAnimationFrame(() => {
        const inp = document.getElementById('cut-inline-rename-input');
        if (inp) { inp.focus(); try { inp.select(); } catch (_) {} }
      });
    }
    if (rt.addGroupOpen) {
      requestAnimationFrame(() => {
        const inp = document.getElementById('cut-new-group-name');
        if (inp) inp.focus();
      });
    }
  }

  // =========================================================================
  // Floating Popovers & Custom Right-Click Context Menu
  // =========================================================================

  function closeContextMenu() {
    rt.ctxMenu = null;
    const old = document.getElementById('cut-ctx-menu-el');
    if (old) old.remove();
  }

  function openContextMenu(x, y, kind, payload) {
    closePopover();
    closeContextMenu();
    const html = buildContextMenuHtml(kind, payload || {});
    if (!html) return;
    rt.ctxMenu = { x, y, kind, payload: payload || {} };
    const el = document.createElement('div');
    el.id = 'cut-ctx-menu-el';
    el.className = 'cut-ctx-menu';
    el.innerHTML = html;
    document.body.appendChild(el);
    const rect = el.getBoundingClientRect();
    const left = Math.min(Math.max(8, x), Math.max(8, window.innerWidth - rect.width - 10));
    const top = Math.min(Math.max(8, y), Math.max(8, window.innerHeight - rect.height - 10));
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }

  function buildContextMenuHtml(kind, p) {
    const srv = getSrv();
    const view = getActiveView(rt.scope);
    const editable = canEditCurrent();

    if (kind === 'task') {
      const task = ((srv && srv.devTasks) || []).find((t) => t.id === p.taskId);
      if (!task) return '';
      const statuses = getStatusesForScope(rt.scope);
      const isRunning = rt.timer.taskId === task.id;
      return `
        <div class="cut-ctx-label">${esc(task.code)} · ${esc(task.title.slice(0, 28))}</div>
        <button type="button" class="cut-ctx-item" data-cu-open-task="${esc(task.id)}">${svg('external-link', 13)} Открыть задачу</button>
        ${editable ? `<button type="button" class="cut-ctx-item" data-cu-edit-title="${esc(task.id)}">${svg('edit', 13)} Переименовать</button>` : ''}
        <button type="button" class="cut-ctx-item" data-cu-toggle-timer="${esc(task.id)}">${svg(isRunning ? 'square' : 'play', 13)} ${isRunning ? 'Остановить таймер' : 'Запустить таймер'}</button>
        ${editable ? `
          <div class="cut-ctx-sep"></div>
          <div class="cut-ctx-label">Статус</div>
          ${statuses.map((st) => `<button type="button" class="cut-ctx-item ${task.status === st.id ? 'is-active' : ''}" data-cu-set-field="status" data-cu-val="${esc(st.id)}" data-cu-task-id="${esc(task.id)}" data-cu-bulk="0"><span class="cut-dot" style="background:${esc(st.color)}"></span><span>${esc(st.title)}</span>${task.status === st.id ? '<span style="margin-left:auto">✓</span>' : ''}</button>`).join('')}
          <div class="cut-ctx-sep"></div>
          <div class="cut-ctx-label">Приоритет</div>
          <div style="display:flex;gap:3px;padding:3px 6px">
            ${PRIORITY_ORDER.map((pr) => `<button type="button" class="btn btn-xs ${task.priority === pr ? 'btn-primary' : 'btn-ghost'}" style="${task.priority === pr ? '' : `color:${PRIORITY_META[pr].color}`}" data-cu-set-field="priority" data-cu-val="${pr}" data-cu-task-id="${esc(task.id)}" data-cu-bulk="0" title="${PRIORITY_META[pr].label}">${svg('flag', 11)}</button>`).join('')}
          </div>
          <div class="cut-ctx-sep"></div>
          <button type="button" class="cut-ctx-item" data-cu-dup-task="${esc(task.id)}">${svg('copy', 13)} Дублировать</button>
          <button type="button" class="cut-ctx-item is-danger" data-cu-delete-task="${esc(task.id)}">${svg('trash', 13)} Удалить задачу</button>
        ` : ''}`;
    }

    if (kind === 'col') {
      const colKey = p.colKey;
      const isCollapsed = rt.collapsedBoardCols.has(colKey);
      const isStatus = view.groupBy === 'status';
      return `
        <div class="cut-ctx-label">Колонка</div>
        ${editable ? `<button type="button" class="cut-ctx-item" data-cu-open-inline="${esc(colKey)}" data-cu-inline-pos="top">${svg('plus', 13)} Добавить задачу сверху</button>` : ''}
        ${editable ? `<button type="button" class="cut-ctx-item" data-cu-open-inline="${esc(colKey)}" data-cu-inline-pos="bottom">${svg('plus', 13)} Добавить задачу снизу</button>` : ''}
        ${isStatus && editable ? `<button type="button" class="cut-ctx-item" data-cu-rename-col="${esc(colKey)}">${svg('edit', 13)} Переименовать статус</button>` : ''}
        <div class="cut-ctx-sep"></div>
        <button type="button" class="cut-ctx-item" data-cu-${isCollapsed ? 'expand' : 'collapse'}-col="${esc(colKey)}">${svg('panel-left', 13)} ${isCollapsed ? 'Развернуть колонку' : 'Свернуть колонку'}</button>
        <button type="button" class="cut-ctx-item" data-cu-action="collapse-all-cols">${svg('layers', 13)} Свернуть все колонки</button>
        <button type="button" class="cut-ctx-item" data-cu-action="expand-all-cols">${svg('layers', 13)} Развернуть все колонки</button>
        ${isStatus ? `<div class="cut-ctx-sep"></div><button type="button" class="cut-ctx-item" data-cu-action="open-manage">${svg('settings', 13)} Управление статусами</button>` : ''}`;
    }

    if (kind === 'view') {
      const views = ensureScopeViews(rt.scope);
      const vw = views.find((v) => v.id === p.viewId);
      if (!vw) return '';
      return `
        <div class="cut-ctx-label">Вид: ${esc(vw.name)}</div>
        <button type="button" class="cut-ctx-item" data-cu-pin-view="${esc(vw.id)}">${svg('pin', 13)} ${vw.pinned ? 'Открепить вкладку' : 'Закрепить вкладку'}</button>
        <button type="button" class="cut-ctx-item" data-cu-rename-view="${esc(vw.id)}">${svg('edit', 13)} Переименовать</button>
        <button type="button" class="cut-ctx-item" data-cu-dup-view="${esc(vw.id)}">${svg('copy', 13)} Дублировать вид</button>
        <div class="cut-ctx-sep"></div>
        <button type="button" class="cut-ctx-item is-danger" data-cu-delete-view="${esc(vw.id)}">${svg('trash', 13)} Удалить вид</button>`;
    }

    if (kind === 'space') {
      const sp = findSpace(p.spaceId);
      if (!sp) return '';
      return `
        <div class="cut-ctx-label">Пространство: ${esc(sp.name)}</div>
        <button type="button" class="cut-ctx-item" data-cu-rename-space="${esc(sp.id)}">${svg('edit', 13)} Переименовать</button>
        <button type="button" class="cut-ctx-item" data-cu-edit-space="${esc(sp.id)}">${svg('settings', 13)} Настроить пространство</button>
        <div class="cut-ctx-sep"></div>
        <button type="button" class="cut-ctx-item" data-cu-new-list-in="${esc(sp.id)}" data-cu-branch-type="dev-board">${svg('list', 13)} Новый список задач</button>
        <button type="button" class="cut-ctx-item" data-cu-new-folder-in="${esc(sp.id)}">${svg('folder', 13)} Новая папка</button>
        <button type="button" class="cut-ctx-item" data-cu-new-list-in="${esc(sp.id)}" data-cu-branch-type="chat">${svg('message', 13)} Текстовый канал (чат)</button>
        <button type="button" class="cut-ctx-item" data-cu-open-channel-modal="voice">${svg('volume', 13)} Голосовой канал</button>
        <div class="cut-ctx-sep"></div>
        <button type="button" class="cut-ctx-item is-danger" data-cu-confirm-trigger="delete-space" data-cu-space-id="${esc(sp.id)}">${svg('trash', 13)} Удалить пространство</button>`;
    }

    if (kind === 'folder') {
      const fl = findFolder(p.spaceId, p.folderId);
      if (!fl) return '';
      return `
        <div class="cut-ctx-label">Папка: ${esc(fl.name)}</div>
        <button type="button" class="cut-ctx-item" data-cu-new-list-in="${esc(p.spaceId)}" data-cu-folder-id="${esc(fl.id)}" data-cu-branch-type="dev-board">${svg('list', 13)} Новый список задач</button>
        <button type="button" class="cut-ctx-item" data-cu-new-list-in="${esc(p.spaceId)}" data-cu-folder-id="${esc(fl.id)}" data-cu-branch-type="chat">${svg('message', 13)} Текстовый канал (чат)</button>
        <button type="button" class="cut-ctx-item" data-cu-rename-folder="${esc(fl.id)}" data-cu-space-id="${esc(p.spaceId)}">${svg('edit', 13)} Переименовать</button>
        <div class="cut-ctx-sep"></div>
        <button type="button" class="cut-ctx-item is-danger" data-cu-confirm-trigger="delete-folder" data-cu-space-id="${esc(p.spaceId)}" data-cu-folder-id="${esc(fl.id)}">${svg('trash', 13)} Удалить папку</button>`;
    }

    if (kind === 'list') {
      const info = findListInfo(p.listId);
      if (!info) return '';
      const isTaskList = info.list.type === 'dev-board' || !info.list.type;
      return `
        <div class="cut-ctx-label">${esc(info.list.name)}</div>
        <button type="button" class="cut-ctx-item" data-cu-open-list="${esc(info.list.id)}" data-cu-space="${esc(info.space.id)}" data-cu-folder="${esc(info.folder ? info.folder.id : '')}" data-cu-type="${esc(info.list.type || 'dev-board')}">${svg('external-link', 13)} Открыть</button>
        <button type="button" class="cut-ctx-item" data-cu-rename-list="${esc(info.list.id)}">${svg('edit', 13)} Переименовать</button>
        ${isTaskList ? `<button type="button" class="cut-ctx-item" data-cu-dup-list="${esc(info.list.id)}">${svg('copy', 13)} Дублировать</button>` : ''}
        <div class="cut-ctx-sep"></div>
        <button type="button" class="cut-ctx-item is-danger" data-cu-confirm-trigger="delete-list" data-cu-list-id="${esc(info.list.id)}">${svg('trash', 13)} Удалить</button>`;
    }
    return '';
  }

  function closePopover() {
    rt.popover = null;
    const old = document.getElementById('cut-popover-el');
    if (old) old.remove();
  }

  function openPopover(kind, anchorEl, payload) {
    if (rt.popover && rt.popover.kind === kind && JSON.stringify(rt.popover.payload || {}) === JSON.stringify(payload || {})) {
      closePopover();
      return;
    }
    closeContextMenu();
    closePopover();
    rt.popover = { kind, anchorEl, payload: payload || {} };
    const el = document.createElement('div');
    el.id = 'cut-popover-el';
    el.className = 'cut-popover';
    el.innerHTML = buildPopoverHtml(kind, payload || {});
    document.body.appendChild(el);

    const rect = anchorEl && typeof anchorEl.getBoundingClientRect === 'function'
      ? anchorEl.getBoundingClientRect()
      : { left: window.innerWidth / 2 - 110, top: window.innerHeight / 2 - 60, bottom: window.innerHeight / 2 - 60, right: window.innerWidth / 2 + 110 };
    const popRect = el.getBoundingClientRect();
    let left = rect.left;
    let top = rect.bottom + 5;
    if (left + popRect.width > window.innerWidth - 10) left = Math.max(10, window.innerWidth - popRect.width - 10);
    if (top + popRect.height > window.innerHeight - 10) top = Math.max(10, rect.top - popRect.height - 5);
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;

    if (kind === 'cal-add-task') {
      requestAnimationFrame(() => {
        const inp = document.getElementById('cut-cal-add-input');
        if (inp) inp.focus();
      });
    }
  }

  function renderPopConfirmHtml(title, subtitle, confirmAttr) {
    return `
      <div class="cut-pop-confirm">
        <div class="cut-pop-confirm-msg">${esc(title)}</div>
        ${subtitle ? `<div class="cut-pop-confirm-sub">${esc(subtitle)}</div>` : ''}
        <div class="cut-pop-confirm-actions">
          <button type="button" class="btn btn-xs btn-ghost" data-cu-close-pop="1">Отмена</button>
          <button type="button" class="btn btn-xs btn-danger" ${confirmAttr}>Удалить</button>
        </div>
      </div>`;
  }

  function buildPopoverHtml(kind, p) {
    const srv = getSrv();
    const view = getActiveView(rt.scope);

    if (kind === 'crumb-spaces') {
      return `<div class="cut-pop-title">Пространства</div>` +
        (srv.spaces || []).map((sp) => `<button type="button" class="cut-pop-item" data-cu-nav-scope='${esc(JSON.stringify({ kind: 'space', spaceId: sp.id }))}'>${spaceBadgeHtml(sp, 'is-sm')}<span>${esc(sp.name)}</span></button>`).join('') +
        `<div class="cut-pop-sep"></div><button type="button" class="cut-pop-item" data-cu-action="new-space" style="color:var(--cu-purple-text);font-weight:600">${svg('plus', 13)} Новое пространство</button>`;
    }
    if (kind === 'crumb-space') {
      const sp = findSpace(p.spaceId);
      if (!sp) return '';
      return `
        <div class="cut-pop-title">${esc(sp.name)}</div>
        <button type="button" class="cut-pop-item" data-cu-nav-scope='${esc(JSON.stringify({ kind: 'space', spaceId: sp.id }))}'>${svg('grid', 13)} Обзор пространства</button>
        ${(sp.lists || []).length ? `<div class="cut-pop-title">Списки</div>` + sp.lists.map((l) => `<button type="button" class="cut-pop-item" data-cu-open-list="${esc(l.id)}" data-cu-space="${esc(sp.id)}" data-cu-type="${esc(l.type || 'dev-board')}">${svg('list', 12)} <span>${esc(l.name)}</span></button>`).join('') : ''}
        ${(sp.folders || []).length ? `<div class="cut-pop-title">Папки</div>` + sp.folders.map((fl) => `<button type="button" class="cut-pop-item" data-cu-nav-scope='${esc(JSON.stringify({ kind: 'folder', spaceId: sp.id, folderId: fl.id }))}'>${svg('folder', 12)} <span>${esc(fl.name)}</span><span class="cut-pop-item-sub">${getFolderLists(fl).length}</span></button>`).join('') : ''}
        <div class="cut-pop-sep"></div>
        <button type="button" class="cut-pop-item" data-cu-new-folder-in="${esc(sp.id)}">${svg('folder', 12)} Новая папка</button>
        <button type="button" class="cut-pop-item" data-cu-new-list-in="${esc(sp.id)}" style="color:var(--cu-purple-text);font-weight:600">${svg('plus', 12)} Новый список</button>`;
    }
    if (kind === 'crumb-folder') {
      const fl = findFolder(p.spaceId, p.folderId);
      if (!fl) return '';
      return `
        <div class="cut-pop-title">Папка: ${esc(fl.name)}</div>
        <button type="button" class="cut-pop-item" data-cu-nav-scope='${esc(JSON.stringify({ kind: 'folder', spaceId: p.spaceId, folderId: fl.id }))}'>${svg('grid', 13)} Обзор папки</button>
        <div class="cut-pop-sep"></div>
        ${getFolderLists(fl).map((l) => `<button type="button" class="cut-pop-item" data-cu-open-list="${esc(l.id)}" data-cu-space="${esc(p.spaceId)}" data-cu-folder="${esc(fl.id)}" data-cu-type="${esc(l.type || 'dev-board')}">${svg('list', 12)} <span>${esc(l.name)}</span></button>`).join('')}
        <div class="cut-pop-sep"></div>
        <button type="button" class="cut-pop-item" data-cu-new-list-in="${esc(p.spaceId)}" data-cu-folder-id="${esc(fl.id)}" style="color:var(--cu-purple-text);font-weight:600">${svg('plus', 12)} Новый список в папке</button>`;
    }
    if (kind === 'crumb-list') {
      const info = findListInfo(p.listId);
      if (!info) return '';
      const sibs = info.folder ? getFolderLists(info.folder) : info.space.lists || [];
      return `<div class="cut-pop-title">Соседние списки</div>` +
        sibs.map((l) => `<button type="button" class="cut-pop-item ${l.id === info.list.id ? 'is-active' : ''}" data-cu-open-list="${esc(l.id)}" data-cu-space="${esc(info.space.id)}" data-cu-folder="${esc(info.folder ? info.folder.id : '')}" data-cu-type="${esc(l.type || 'dev-board')}">${svg('list', 12)} <span>${esc(l.name)}</span></button>`).join('');
    }
    if (kind === 'space-add') {
      return `
        <div class="cut-pop-title">Создать в пространстве</div>
        <button type="button" class="cut-pop-item" data-cu-new-list-in="${esc(p.spaceId)}" data-cu-branch-type="dev-board">${svg('list', 13)} Список задач</button>
        <button type="button" class="cut-pop-item" data-cu-new-folder-in="${esc(p.spaceId)}">${svg('folder', 13)} Папка (Folder)</button>
        <div class="cut-pop-sep"></div>
        <div class="cut-pop-title">Каналы и разделы</div>
        <button type="button" class="cut-pop-item" data-cu-new-list-in="${esc(p.spaceId)}" data-cu-branch-type="chat">${svg('message', 13)} Текстовый канал (чат)</button>
        <button type="button" class="cut-pop-item" data-cu-open-channel-modal="text">${svg('hash', 13)} Общий текстовый канал</button>
        <button type="button" class="cut-pop-item" data-cu-open-channel-modal="voice">${svg('volume', 13)} Голосовой канал</button>
        <button type="button" class="cut-pop-item" data-cu-new-list-in="${esc(p.spaceId)}" data-cu-branch-type="kb">${svg('book', 13)} База знаний (KB)</button>
        <button type="button" class="cut-pop-item" data-cu-new-list-in="${esc(p.spaceId)}" data-cu-branch-type="ai-board">${svg('sparkles', 13)} AI-доска</button>
        <div class="cut-pop-sep"></div>
        <button type="button" class="cut-pop-item" data-cu-create-view="doc">${svg('file-text', 13)} Документ</button>
        <button type="button" class="cut-pop-item" data-cu-create-view="sheet">${svg('spreadsheet', 13)} Таблица данных</button>`;
    }
    if (kind === 'space-menu') {
      return `
        <button type="button" class="cut-pop-item" data-cu-rename-space="${esc(p.spaceId)}">${svg('edit', 13)} Переименовать</button>
        <button type="button" class="cut-pop-item" data-cu-edit-space="${esc(p.spaceId)}">${svg('settings', 13)} Настроить пространство</button>
        <div class="cut-pop-sep"></div>
        <button type="button" class="cut-pop-item" data-cu-new-folder-in="${esc(p.spaceId)}">${svg('folder', 13)} Новая папка</button>
        <button type="button" class="cut-pop-item" data-cu-new-list-in="${esc(p.spaceId)}" data-cu-branch-type="dev-board">${svg('list', 13)} Новый список задач</button>
        <button type="button" class="cut-pop-item" data-cu-new-list-in="${esc(p.spaceId)}" data-cu-branch-type="chat">${svg('message', 13)} Новый текстовый канал</button>
        <div class="cut-pop-sep"></div>
        <button type="button" class="cut-pop-item is-danger" data-cu-confirm-trigger="delete-space" data-cu-space-id="${esc(p.spaceId)}">${svg('trash', 13)} Удалить пространство</button>`;
    }
    if (kind === 'folder-menu') {
      return `
        <div class="cut-pop-title">Создать в папке</div>
        <button type="button" class="cut-pop-item" data-cu-new-list-in="${esc(p.spaceId)}" data-cu-folder-id="${esc(p.folderId)}" data-cu-branch-type="dev-board">${svg('list', 13)} Список задач</button>
        <button type="button" class="cut-pop-item" data-cu-new-list-in="${esc(p.spaceId)}" data-cu-folder-id="${esc(p.folderId)}" data-cu-branch-type="chat">${svg('message', 13)} Текстовый канал (чат)</button>
        <button type="button" class="cut-pop-item" data-cu-new-list-in="${esc(p.spaceId)}" data-cu-folder-id="${esc(p.folderId)}" data-cu-branch-type="kb">${svg('book', 13)} База знаний</button>
        <button type="button" class="cut-pop-item" data-cu-new-list-in="${esc(p.spaceId)}" data-cu-folder-id="${esc(p.folderId)}" data-cu-branch-type="ai-board">${svg('sparkles', 13)} AI-доска</button>
        <div class="cut-pop-sep"></div>
        <button type="button" class="cut-pop-item" data-cu-rename-folder="${esc(p.folderId)}" data-cu-space-id="${esc(p.spaceId)}">${svg('edit', 13)} Переименовать</button>
        <button type="button" class="cut-pop-item is-danger" data-cu-confirm-trigger="delete-folder" data-cu-folder-id="${esc(p.folderId)}" data-cu-space-id="${esc(p.spaceId)}">${svg('trash', 13)} Удалить папку</button>`;
    }
    if (kind === 'list-menu') {
      const info = findListInfo(p.listId);
      const isTaskList = !info || info.list.type === 'dev-board' || !info.list.type;
      return `
        ${!isTaskList && info ? `<button type="button" class="cut-pop-item" data-cu-open-list="${esc(info.list.id)}" data-cu-space="${esc(info.space.id)}" data-cu-folder="${esc(info.folder ? info.folder.id : '')}" data-cu-type="${esc(info.list.type)}">${svg('external-link', 13)} Открыть</button>` : ''}
        <button type="button" class="cut-pop-item" data-cu-rename-list="${esc(p.listId)}">${svg('edit', 13)} Переименовать</button>
        ${isTaskList ? `<button type="button" class="cut-pop-item" data-cu-dup-list="${esc(p.listId)}">${svg('copy', 13)} Дублировать</button>` : ''}
        <div class="cut-pop-sep"></div>
        <button type="button" class="cut-pop-item is-danger" data-cu-confirm-trigger="delete-list" data-cu-list-id="${esc(p.listId)}">${svg('trash', 13)} Удалить</button>`;
    }
    if (kind === 'confirm-delete-space') {
      const sp = findSpace(p.spaceId);
      return renderPopConfirmHtml(
        `Точно удалить «${sp ? sp.name : 'пространство'}»?`,
        'Все папки, списки и задачи внутри будут удалены (доступен Undo).',
        `data-cu-delete-space="${esc(p.spaceId)}"`
      );
    }
    if (kind === 'confirm-delete-folder') {
      const fl = findFolder(p.spaceId, p.folderId);
      return renderPopConfirmHtml(
        `Точно удалить папку «${fl ? fl.name : ''}»?`,
        'Списки внутри папки переместятся в корень пространства.',
        `data-cu-delete-folder="${esc(p.folderId)}" data-cu-space-id="${esc(p.spaceId)}"`
      );
    }
    if (kind === 'confirm-delete-list') {
      const info = findListInfo(p.listId);
      const isTaskList = !info || info.list.type === 'dev-board' || !info.list.type;
      return renderPopConfirmHtml(
        `Точно удалить «${info ? info.list.name : ''}»?`,
        isTaskList ? 'Задачи из этого списка будут перенесены в другой список пространства.' : 'Канал будет удалён из дерева пространства.',
        `data-cu-delete-list="${esc(p.listId)}"`
      );
    }
    if (kind === 'confirm-bulk-delete') {
      return renderPopConfirmHtml(
        `Удалить выбранные задачи (${rt.selectedTaskIds.size})?`,
        'После удаления вы сможете отменить действие (Ctrl+Z).',
        `data-cu-action="bulk-delete-confirmed"`
      );
    }
    if (kind === 'cal-add-task') {
      return `
        <form id="cut-cal-add-form" data-cu-cal-date="${esc(p.date || todayIso())}" style="padding:6px;display:flex;flex-direction:column;gap:6px;min-width:228px">
          <div class="cut-pop-title" style="padding:0">Новая задача · ${esc(formatShortDate(p.date || todayIso()))}</div>
          <input type="text" class="cut-pop-input" id="cut-cal-add-input" placeholder="Название задачи (Enter)..." required />
          <div style="display:flex;justify-content:flex-end;gap:4px">
            <button type="button" class="btn btn-xs btn-ghost" data-cu-close-pop="1">Отмена</button>
            <button type="submit" class="btn btn-xs btn-primary">Создать</button>
          </div>
        </form>`;
    }
    if (kind === 'add-view') {
      const taskViews = VIEW_CATALOG.filter((vc) => vc.group !== 'docs');
      const docViews = VIEW_CATALOG.filter((vc) => vc.group === 'docs');
      return `<div class="cut-pop-title">Виды задач</div>` +
        taskViews.map((vc) => `<button type="button" class="cut-pop-item" data-cu-create-view="${vc.type}">${svg(vc.icon, 14)} <div><div style="font-weight:600">${esc(vc.label)}</div><div style="font-size:11px;color:var(--text-muted)">${esc(vc.desc)}</div></div></button>`).join('') +
        `<div class="cut-pop-sep"></div><div class="cut-pop-title">Документы и таблицы</div>` +
        docViews.map((vc) => `<button type="button" class="cut-pop-item" data-cu-create-view="${vc.type}">${svg(vc.icon, 14)} <div><div style="font-weight:600">${esc(vc.label)}</div><div style="font-size:11px;color:var(--text-muted)">${esc(vc.desc)}</div></div></button>`).join('');
    }
    if (kind === 'view-menu') {
      const views = ensureScopeViews(rt.scope);
      const vw = views.find((v) => v.id === p.viewId);
      return `
        <button type="button" class="cut-pop-item" data-cu-pin-view="${esc(p.viewId)}">${svg('pin', 13)} ${vw && vw.pinned ? 'Открепить' : 'Закрепить'}</button>
        <button type="button" class="cut-pop-item" data-cu-rename-view="${esc(p.viewId)}">${svg('edit', 13)} Переименовать</button>
        <button type="button" class="cut-pop-item" data-cu-dup-view="${esc(p.viewId)}">${svg('copy', 13)} Дублировать</button>
        <div class="cut-pop-sep"></div>
        <button type="button" class="cut-pop-item is-danger" data-cu-delete-view="${esc(p.viewId)}">${svg('trash', 13)} Удалить вид</button>`;
    }
    if (kind === 'group-by') {
      const opts = ['status', 'assignee', 'priority', 'tag', 'dueDate', 'list', 'none'];
      return `<div class="cut-pop-title">Группировать по</div>` +
        opts.map((o) => `<button type="button" class="cut-pop-item ${view.groupBy === o ? 'is-active' : ''}" data-cu-set-group="${o}"><span>${esc(getGroupLabel(o))}</span>${view.groupBy === o ? `<span class="cut-pop-item-sub">✓</span>` : ''}</button>`).join('') +
        `<div class="cut-pop-sep"></div><label class="cut-pop-toggle-row"><span>Скрыть пустые группы</span><input type="checkbox" ${view.hideEmptyGroups ? 'checked' : ''} data-cu-toggle-empty-groups="1" /></label>`;
    }
    if (kind === 'subtasks-mode') {
      const modes = [
        { id: 'collapsed', label: 'Свёрнуты', desc: 'Компактный счётчик' },
        { id: 'expanded', label: 'Развёрнуты', desc: 'Показывать внутри родителя' },
        { id: 'separate', label: 'Как отдельные', desc: 'Полноценные строки' }
      ];
      return `<div class="cut-pop-title">Подзадачи</div>` +
        modes.map((m) => `<button type="button" class="cut-pop-item ${view.subtasksMode === m.id ? 'is-active' : ''}" data-cu-set-submode="${m.id}"><div><div style="font-weight:600">${m.label}</div><div style="font-size:11px;color:var(--text-muted)">${m.desc}</div></div></button>`).join('');
    }
    if (kind === 'sort') {
      const opts = [
        { id: 'order', label: 'Вручную (порядок)' }, { id: 'priority', label: 'По приоритету' },
        { id: 'dueDate', label: 'По сроку' }, { id: 'title', label: 'По названию' },
        { id: 'assignee', label: 'По исполнителю' }, { id: 'status', label: 'По статусу' }
      ];
      return `<div class="cut-pop-title">Сортировка</div>` +
        opts.map((o) => `<button type="button" class="cut-pop-item ${view.sortBy === o.id ? 'is-active' : ''}" data-cu-set-sort="${o.id}"><span>${o.label}</span>${view.sortBy === o.id ? `<span class="cut-pop-item-sub">${view.sortDir === 'asc' ? '↑' : '↓'}</span>` : ''}</button>`).join('');
    }
    if (kind === 'filter') {
      const statuses = getStatusesForScope(rt.scope);
      const tags = getAllTags();
      const f = view.filters || {};
      return `
        <div class="cut-pop-title">Статусы</div>
        ${statuses.map((st) => `<label class="cut-pop-toggle-row"><span style="display:flex;align-items:center;gap:6px"><span class="cut-dot" style="background:${esc(st.color)}"></span>${esc(st.title)}</span><input type="checkbox" ${f.statuses.includes(st.id) ? 'checked' : ''} data-cu-filter-chk="statuses" value="${esc(st.id)}" /></label>`).join('')}
        <div class="cut-pop-sep"></div>
        <div class="cut-pop-title">Приоритет</div>
        ${PRIORITY_ORDER.map((pr) => `<label class="cut-pop-toggle-row"><span style="color:${PRIORITY_META[pr].color}">${PRIORITY_META[pr].label}</span><input type="checkbox" ${f.priorities.includes(pr) ? 'checked' : ''} data-cu-filter-chk="priorities" value="${pr}" /></label>`).join('')}
        <div class="cut-pop-sep"></div>
        <div class="cut-pop-title">Источник</div>
        <div style="display:flex;gap:4px;padding:2px 4px">
          ${[['all', 'Все'], ['human', 'Люди'], ['mcp', 'MCP']].map(([id, lb]) => `<button type="button" class="btn btn-xs ${f.source === id ? 'btn-primary' : 'btn-ghost'}" data-cu-filter-source="${id}">${lb}</button>`).join('')}
        </div>
        <div class="cut-pop-sep"></div>
        <div class="cut-pop-title">Срок</div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;padding:2px 4px">
          ${[['all', 'Любой'], ['overdue', 'Просроч.'], ['today', 'Сегодня'], ['week', 'Неделя'], ['none', 'Без срока']].map(([id, lb]) => `<button type="button" class="btn btn-xs ${f.dueFilter === id ? 'btn-primary' : 'btn-ghost'}" data-cu-filter-due="${id}">${lb}</button>`).join('')}
        </div>
        ${tags.length ? `<div class="cut-pop-sep"></div><div class="cut-pop-title">Теги</div><div style="display:flex;flex-wrap:wrap;gap:4px;padding:2px 4px">${tags.map((tg) => `<button type="button" class="btn btn-xs ${f.tags.includes(tg) ? 'btn-primary' : 'btn-ghost'}" data-cu-filter-tag="${esc(tg)}">#${esc(tg)}</button>`).join('')}</div>` : ''}
        <div class="cut-pop-sep"></div>
        <button type="button" class="cut-pop-item is-danger" data-cu-action="reset-filters">Сбросить фильтры</button>`;
    }
    if (kind === 'assignee-filter') {
      const f = view.filters || {};
      return `<div class="cut-pop-title">Фильтр по исполнителю</div>` +
        getHumanUsers().map((u) => `<label class="cut-pop-toggle-row"><span style="display:flex;align-items:center;gap:6px">${avatarHtml(u, true)}${esc(u.name)}</span><input type="checkbox" ${f.assignees.includes(u.id) ? 'checked' : ''} data-cu-filter-chk="assignees" value="${esc(u.id)}" /></label>`).join('') +
        `<label class="cut-pop-toggle-row"><span>Не назначено</span><input type="checkbox" ${f.assignees.includes('__unassigned') ? 'checked' : ''} data-cu-filter-chk="assignees" value="__unassigned" /></label>`;
    }
    if (kind === 'customize') {
      const cf = view.cardFields || {};
      const fields = [
        ['code', 'Код задачи (DEV-xxx)'], ['cover', 'Обложка (Trello)'], ['tags', 'Теги'],
        ['dueDate', 'Срок выполнения'], ['priority', 'Флаг приоритета'], ['assignee', 'Исполнитель'],
        ['subtasks', 'Счётчик подзадач'], ['comments', 'Комментарии'], ['kb', 'Ссылка на БЗ'],
        ['progress', 'Полоса прогресса'], ['compact', 'Компактные карточки']
      ];
      return `<div class="cut-pop-title">Поля карточек</div>` +
        fields.map(([k, lb]) => `<label class="cut-pop-toggle-row"><span>${lb}</span><input type="checkbox" ${cf[k] ? 'checked' : ''} data-cu-card-field="${k}" /></label>`).join('');
    }
    if (kind === 'add-dropdown') {
      const targetSpId = rt.scope.spaceId || ((srv.spaces || [])[0] && srv.spaces[0].id) || '';
      return `
        <button type="button" class="cut-pop-item" data-cu-action="quick-add-task">${svg('plus', 13)} Новая задача</button>
        <button type="button" class="cut-pop-item" data-cu-action="new-mcp-task">${svg('zap', 13)} Симулировать MCP-задачу</button>
        <div class="cut-pop-sep"></div>
        <button type="button" class="cut-pop-item" data-cu-create-view="doc">${svg('file-text', 13)} Новый документ</button>
        <button type="button" class="cut-pop-item" data-cu-create-view="sheet">${svg('spreadsheet', 13)} Новая таблица данных</button>
        <div class="cut-pop-sep"></div>
        <div class="cut-pop-title">Пространства и каналы</div>
        ${targetSpId ? `<button type="button" class="cut-pop-item" data-cu-new-list-in="${esc(targetSpId)}" data-cu-folder-id="${esc(rt.scope.folderId || '')}" data-cu-branch-type="dev-board">${svg('list', 13)} Новый список задач</button>` : ''}
        ${targetSpId ? `<button type="button" class="cut-pop-item" data-cu-new-folder-in="${esc(targetSpId)}">${svg('folder', 13)} Новая папка</button>` : ''}
        ${targetSpId ? `<button type="button" class="cut-pop-item" data-cu-new-list-in="${esc(targetSpId)}" data-cu-folder-id="${esc(rt.scope.folderId || '')}" data-cu-branch-type="chat">${svg('message', 13)} Текстовый канал (в пространстве)</button>` : ''}
        ${targetSpId ? `<button type="button" class="cut-pop-item" data-cu-new-list-in="${esc(targetSpId)}" data-cu-folder-id="${esc(rt.scope.folderId || '')}" data-cu-branch-type="kb">${svg('book', 13)} База знаний (KB)</button>` : ''}
        ${targetSpId ? `<button type="button" class="cut-pop-item" data-cu-new-list-in="${esc(targetSpId)}" data-cu-folder-id="${esc(rt.scope.folderId || '')}" data-cu-branch-type="ai-board">${svg('sparkles', 13)} AI-доска</button>` : ''}
        <div class="cut-pop-sep"></div>
        <button type="button" class="cut-pop-item" data-cu-open-channel-modal="text">${svg('hash', 13)} Общий текстовый канал</button>
        <button type="button" class="cut-pop-item" data-cu-open-channel-modal="voice">${svg('volume', 13)} Голосовой канал</button>
        <button type="button" class="cut-pop-item" data-cu-action="new-space">${svg('layers', 13)} Новое пространство</button>`;
    }
    if (kind === 'add-widget') {
      const active = ensureScopeWidgets(rt.scope).map((w) => w.id);
      return `<div class="cut-pop-title">Виджеты обзора</div>` +
        WIDGET_CATALOG.map((w) => `<label class="cut-pop-toggle-row"><div><div style="font-weight:600">${esc(w.title)}</div><div style="font-size:10.5px;color:var(--text-muted)">${esc(w.desc)}</div></div><input type="checkbox" ${active.includes(w.id) ? 'checked' : ''} data-cu-toggle-widget="${w.id}" /></label>`).join('');
    }
    if (kind === 'col-menu') {
      const isStatus = view.groupBy === 'status';
      const bucket = isStatus ? getEditableStatusesBucket(rt.scope) : [];
      const stObj = isStatus ? bucket.find((s) => s.id === p.colKey) : null;
      const groups = buildGroups(getVisibleTasks(rt.scope, view), rt.scope, view);
      const otherGroups = groups.filter((g) => g.key !== p.colKey && g.droppable);
      return `
        <button type="button" class="cut-pop-item" data-cu-open-inline="${esc(p.colKey)}" data-cu-inline-pos="top">${svg('plus', 13)} Добавить задачу сверху</button>
        <button type="button" class="cut-pop-item" data-cu-open-inline="${esc(p.colKey)}" data-cu-inline-pos="bottom">${svg('plus', 13)} Добавить задачу снизу</button>
        ${isStatus && stObj ? `<button type="button" class="cut-pop-item" data-cu-rename-col="${esc(p.colKey)}">${svg('edit', 13)} Переименовать статус</button>` : ''}
        ${isStatus && stObj ? `
          <div class="cut-pop-sep"></div>
          <div class="cut-pop-title">Цвет статуса</div>
          <div class="cut-swatches" style="padding:2px 6px 4px">
            ${SWATCH_COLORS.slice(0, 8).map((c) => `<button type="button" class="cut-swatch ${stObj.color === c ? 'is-active' : ''}" data-cu-col-color="${c}" data-cu-col-key="${esc(p.colKey)}" style="background:${c}"></button>`).join('')}
          </div>
          <div class="cut-pop-title">WIP-лимит колонки</div>
          <div style="padding:2px 6px 6px;display:flex;align-items:center;gap:6px">
            <input type="number" min="0" max="99" class="cut-pop-input" style="height:26px;width:90px" data-cu-col-wip="${esc(p.colKey)}" value="${stObj.wipLimit ? esc(stObj.wipLimit) : ''}" placeholder="Без лимита" />
            <span style="font-size:11px;color:var(--text-muted)">0 = без лимита</span>
          </div>
        ` : ''}
        ${otherGroups.length ? `
          <div class="cut-pop-sep"></div>
          <div class="cut-pop-title">Переместить все задачи в…</div>
          ${otherGroups.slice(0, 6).map((og) => `<button type="button" class="cut-pop-item" data-cu-move-col-tasks="${esc(p.colKey)}" data-cu-move-to="${esc(og.key)}"><span class="cut-dot" style="background:${esc(og.color)}"></span><span>${esc(og.label)}</span></button>`).join('')}
        ` : ''}
        <div class="cut-pop-sep"></div>
        <button type="button" class="cut-pop-item" data-cu-collapse-col="${esc(p.colKey)}">${svg('panel-left', 13)} Свернуть колонку</button>
        <button type="button" class="cut-pop-item" data-cu-action="collapse-all-cols">${svg('layers', 13)} Свернуть все</button>
        <button type="button" class="cut-pop-item" data-cu-action="expand-all-cols">${svg('layers', 13)} Развернуть все</button>
        ${isStatus ? `<div class="cut-pop-sep"></div><button type="button" class="cut-pop-item" data-cu-action="open-manage">${svg('settings', 13)} Управление статусами</button>` : ''}`;
    }
    if (kind === 'card-menu') {
      const task = (srv.devTasks || []).find((t) => t.id === p.taskId);
      if (!task) return '';
      return `
        <button type="button" class="cut-pop-item" data-cu-open-task="${esc(task.id)}">${svg('edit', 13)} Открыть</button>
        <button type="button" class="cut-pop-item" data-cu-dup-task="${esc(task.id)}">${svg('copy', 13)} Дублировать</button>
        <div class="cut-pop-title">Обложка (Trello)</div>
        <div class="cut-swatches" style="padding:2px 6px">
          <button type="button" class="cut-swatch" data-cu-cover="" data-cu-task-id="${esc(task.id)}" style="background:var(--bg-subtle);border-color:var(--border-strong)" title="Без обложки"></button>
          ${SWATCH_COLORS.slice(0, 7).map((c) => `<button type="button" class="cut-swatch ${task.coverColor === c ? 'is-active' : ''}" data-cu-cover="${c}" data-cu-task-id="${esc(task.id)}" style="background:${c}"></button>`).join('')}
        </div>
        <div class="cut-pop-sep"></div>
        <button type="button" class="cut-pop-item is-danger" data-cu-delete-task="${esc(task.id)}">${svg('trash', 13)} Удалить задачу</button>`;
    }
    if (kind === 'task-assignee' || kind === 'bulk-assignee') {
      return `<div class="cut-pop-title">Исполнитель</div>` +
        getHumanUsers().map((u) => `<button type="button" class="cut-pop-item" data-cu-set-field="assigneeId" data-cu-val="${esc(u.id)}" data-cu-task-id="${esc(p.taskId || '')}" data-cu-bulk="${kind === 'bulk-assignee' ? '1' : '0'}">${avatarHtml(u, true)} <span>${esc(u.name)}</span></button>`).join('') +
        `<button type="button" class="cut-pop-item" data-cu-set-field="assigneeId" data-cu-val="" data-cu-task-id="${esc(p.taskId || '')}" data-cu-bulk="${kind === 'bulk-assignee' ? '1' : '0'}">${svg('close', 12)} Снять назначение</button>`;
    }
    if (kind === 'task-priority' || kind === 'bulk-priority') {
      return `<div class="cut-pop-title">Приоритет</div>` +
        PRIORITY_ORDER.map((pr) => `<button type="button" class="cut-pop-item" style="color:${PRIORITY_META[pr].color}" data-cu-set-field="priority" data-cu-val="${pr}" data-cu-task-id="${esc(p.taskId || '')}" data-cu-bulk="${kind === 'bulk-priority' ? '1' : '0'}">${svg('flag', 13)} <span>${PRIORITY_META[pr].label}</span></button>`).join('');
    }
    if (kind === 'task-status' || kind === 'bulk-status') {
      return `<div class="cut-pop-title">Статус</div>` +
        getStatusesForScope(rt.scope).map((st) => `<button type="button" class="cut-pop-item" data-cu-set-field="status" data-cu-val="${esc(st.id)}" data-cu-task-id="${esc(p.taskId || '')}" data-cu-bulk="${kind === 'bulk-status' ? '1' : '0'}"><span class="cut-dot" style="background:${esc(st.color)}"></span><span>${esc(st.title)}</span></button>`).join('');
    }
    if (kind === 'bulk-move') {
      return `<div class="cut-pop-title">Перенести в список</div>` +
        getAllTaskLists().map((it) => `<button type="button" class="cut-pop-item" data-cu-bulk-move="${esc(it.list.id)}">${spaceBadgeHtml(it.space, 'is-sm')}<span>${esc(it.list.name)}</span></button>`).join('');
    }
    if (kind === 'task-due') {
      const task = (srv.devTasks || []).find((t) => t.id === p.taskId);
      const t = todayIso();
      return `
        <div class="cut-pop-title">Срок выполнения</div>
        <button type="button" class="cut-pop-item" data-cu-set-field="dueDate" data-cu-val="${t}" data-cu-task-id="${esc(p.taskId)}">${svg('calendar', 12)} Сегодня</button>
        <button type="button" class="cut-pop-item" data-cu-set-field="dueDate" data-cu-val="${addDaysIso(t, 1)}" data-cu-task-id="${esc(p.taskId)}">${svg('calendar', 12)} Завтра</button>
        <button type="button" class="cut-pop-item" data-cu-set-field="dueDate" data-cu-val="${addDaysIso(t, 7)}" data-cu-task-id="${esc(p.taskId)}">${svg('calendar', 12)} Через неделю</button>
        <div style="padding:4px 6px"><input type="date" class="cut-pop-input" value="${esc((task && task.dueDate) || '')}" data-cu-due-input="${esc(p.taskId)}" /></div>
        <button type="button" class="cut-pop-item is-danger" data-cu-set-field="dueDate" data-cu-val="" data-cu-task-id="${esc(p.taskId)}">Убрать срок</button>`;
    }
    if (kind === 'task-tags') {
      const task = (srv.devTasks || []).find((t) => t.id === p.taskId);
      if (!task) return '';
      const all = Array.from(new Set([...getAllTags(), 'баланс', 'баг', 'фича', 'срочно', 'ui']));
      return `
        <div class="cut-pop-title">Теги задачи</div>
        <div style="padding:2px 4px 6px"><input type="text" class="cut-pop-input" id="cut-new-tag-input" data-cu-tag-task="${esc(task.id)}" placeholder="Новый тег + Enter..." /></div>
        ${all.map((tg) => `<label class="cut-pop-toggle-row"><span>#${esc(tg)}</span><input type="checkbox" ${(task.tags || []).includes(tg) ? 'checked' : ''} data-cu-toggle-tag="${esc(tg)}" data-cu-task-id="${esc(task.id)}" /></label>`).join('')}`;
    }
    return '';
  }

  // =========================================================================
  // Modals (Space / Folder / List / Automate / Manage / 2-Column Task Detail)
  // =========================================================================

  function ensureModalRoot() {
    let root = document.getElementById(MODAL_ROOT_ID);
    if (!root) {
      root = document.createElement('div');
      root.id = MODAL_ROOT_ID;
      root.className = 'cut-modal-overlay hidden';
      document.body.appendChild(root);
    }
    return root;
  }

  function closeModal() {
    rt.modal = null;
    const root = document.getElementById(MODAL_ROOT_ID);
    if (root) { root.classList.add('hidden'); root.innerHTML = ''; }
  }

  function openModal(kind, payload) {
    closePopover();
    rt.modal = { kind, payload: payload || {} };
    renderModal();
  }

  function formatTimerSec(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function renderModal() {
    if (!rt.modal) return;
    const root = ensureModalRoot();
    root.classList.remove('hidden');
    const srv = getSrv();
    const cfg = ensureConfig();
    const { kind, payload: p } = rt.modal;

    if (kind === 'space') {
      const existing = p.spaceId ? findSpace(p.spaceId) : null;
      root.innerHTML = `
        <form class="cut-modal-card" id="cut-space-form">
          <div class="cut-modal-head"><h3>${existing ? 'Настройки пространства' : 'Новое пространство (Space)'}</h3><button type="button" class="cut-icon-btn" data-cu-close-modal="1">${svg('close', 16)}</button></div>
          <div class="cut-modal-body">
            <div class="cut-field"><label>Название</label><input class="cut-pop-input" id="cut-sp-name" value="${esc(existing ? existing.name : '')}" required placeholder="Например: Маркетинг и контент" /></div>
            <div class="cut-field"><label>Описание</label><input class="cut-pop-input" id="cut-sp-desc" value="${esc(existing ? existing.description || '' : '')}" placeholder="Коротко о задачах пространства..." /></div>
            <div class="cut-field"><label>Цвет</label><div class="cut-swatches" id="cut-sp-swatches">${SWATCH_COLORS.map((c) => `<button type="button" class="cut-swatch ${(existing ? existing.color : '#5f55ee') === c ? 'is-active' : ''}" data-cu-modal-swatch="${c}" style="background:${c}"></button>`).join('')}</div><input type="hidden" id="cut-sp-color" value="${esc(existing ? existing.color : '#5f55ee')}" /></div>
            <div class="cut-field-row">
              <label class="cut-pop-toggle-row" style="border:1px solid var(--border-card)"><span>Приватное пространство</span><input type="checkbox" id="cut-sp-private" ${existing && existing.isPrivate ? 'checked' : ''} /></label>
              ${existing ? '' : `<div class="cut-field"><label>Шаблон статусов</label><select class="cut-pop-input" id="cut-sp-template"><option value="default">CRM + AI Review</option><option value="kanban">Классический Kanban</option><option value="simple">Простой (Open/Done)</option></select></div>`}
            </div>
          </div>
          <div class="cut-modal-foot"><button type="button" class="btn btn-ghost" data-cu-close-modal="1">Отмена</button><button type="submit" class="btn btn-primary">${existing ? 'Сохранить' : 'Создать Space'}</button></div>
        </form>`;
      return;
    }

    if (kind === 'folder') {
      root.innerHTML = `
        <form class="cut-modal-card" id="cut-folder-form">
          <div class="cut-modal-head"><h3>Новая папка (Folder)</h3><button type="button" class="cut-icon-btn" data-cu-close-modal="1">${svg('close', 16)}</button></div>
          <div class="cut-modal-body">
            <div class="cut-field"><label>Название папки</label><input class="cut-pop-input" id="cut-fl-name" required placeholder="Например: Спринт 14" /></div>
            <label class="cut-pop-toggle-row" style="border:1px solid var(--border-card)"><span>Сразу создать первый список «Задачи»</span><input type="checkbox" id="cut-fl-init-list" checked /></label>
          </div>
          <div class="cut-modal-foot"><button type="button" class="btn btn-ghost" data-cu-close-modal="1">Отмена</button><button type="submit" class="btn btn-primary">Создать папку</button></div>
        </form>`;
      return;
    }

    if (kind === 'list') {
      const initType = p.type || 'dev-board';
      const titleMap = {
        'dev-board': 'Новый список задач (List)',
        chat: 'Новый текстовый канал (чат)',
        kb: 'Новый раздел Базы знаний',
        'ai-board': 'Новая AI-доска'
      };
      root.innerHTML = `
        <form class="cut-modal-card" id="cut-list-form">
          <div class="cut-modal-head"><h3>${esc(titleMap[initType] || 'Новый элемент')}</h3><button type="button" class="cut-icon-btn" data-cu-close-modal="1">${svg('close', 16)}</button></div>
          <div class="cut-modal-body">
            <div class="cut-field">
              <label>Тип элемента</label>
              <select class="cut-pop-input" id="cut-ls-type">
                <option value="dev-board" ${initType === 'dev-board' ? 'selected' : ''}>Список задач (доска / список / календарь)</option>
                <option value="chat" ${initType === 'chat' ? 'selected' : ''}>Текстовый канал (чат)</option>
                <option value="kb" ${initType === 'kb' ? 'selected' : ''}>База знаний (KB)</option>
                <option value="ai-board" ${initType === 'ai-board' ? 'selected' : ''}>AI-доска (Уголок нейросетей)</option>
              </select>
            </div>
            <div class="cut-field"><label>Название</label><input class="cut-pop-input" id="cut-ls-name" required placeholder="Например: Бэклог релиза или #разработка" /></div>
            <div class="cut-field"><label>Описание</label><input class="cut-pop-input" id="cut-ls-desc" placeholder="Назначение списка или канала..." /></div>
            <label class="cut-pop-toggle-row" style="border:1px solid var(--border-card)"><span>Приватный доступ</span><input type="checkbox" id="cut-ls-private" /></label>
          </div>
          <div class="cut-modal-foot"><button type="button" class="btn btn-ghost" data-cu-close-modal="1">Отмена</button><button type="submit" class="btn btn-primary">Создать</button></div>
        </form>`;
      requestAnimationFrame(() => { const inp = document.getElementById('cut-ls-name'); if (inp) inp.focus(); });
      return;
    }

    if (kind === 'automate') {
      root.innerHTML = `
        <div class="cut-modal-card is-wide">
          <div class="cut-modal-head"><h3>${svg('zap', 15)} Автоматизации задач</h3><button type="button" class="cut-icon-btn" data-cu-close-modal="1">${svg('close', 16)}</button></div>
          <div class="cut-modal-body">
            ${cfg.automations.map((a) => `
              <div class="cut-auto-row">
                <div><div style="font-weight:600">${esc(a.name)}</div><div style="font-size:11.5px;color:var(--text-muted)">${esc(a.trigger)} → ${esc(a.action)}</div></div>
                <label class="cut-switch"><input type="checkbox" ${a.enabled ? 'checked' : ''} data-cu-toggle-auto="${esc(a.id)}" /><span></span></label>
              </div>`).join('')}
            <form id="cut-add-auto-form" style="display:flex;gap:6px;margin-top:6px">
              <input class="cut-pop-input" id="cut-auto-name" placeholder="Новое правило: Если..., то..." required />
              <button type="submit" class="btn btn-primary btn-sm">Добавить</button>
            </form>
          </div>
        </div>`;
      return;
    }

    if (kind === 'manage') {
      const bucket = getEditableStatusesBucket(rt.scope);
      root.innerHTML = `
        <div class="cut-modal-card is-wide">
          <div class="cut-modal-head"><h3>${svg('settings', 15)} Управление статусами и полями</h3><button type="button" class="cut-icon-btn" data-cu-close-modal="1">${svg('close', 16)}</button></div>
          <div class="cut-modal-body">
            <div class="cut-pop-title" style="padding:0">Статусы (${bucket.length})</div>
            ${bucket.map((st, idx) => `
              <div style="display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid var(--border-card);border-radius:7px">
                <span class="cut-dot" style="background:${esc(st.color)};width:12px;height:12px"></span>
                <input class="cut-pop-input" style="flex:1" value="${esc(st.title)}" data-cu-st-rename="${idx}" />
                <select class="cut-pop-input" style="width:110px" data-cu-st-cat="${idx}">
                  <option value="open" ${st.category === 'open' ? 'selected' : ''}>Open</option>
                  <option value="active" ${st.category === 'active' ? 'selected' : ''}>Active</option>
                  <option value="closed" ${st.category === 'closed' ? 'selected' : ''}>Closed</option>
                </select>
                ${bucket.length > 2 ? `<button type="button" class="cut-icon-btn" data-cu-st-del="${idx}" title="Удалить">${svg('trash', 13)}</button>` : ''}
              </div>`).join('')}
            <div class="cut-pop-title" style="padding:8px 0 0">Кастомные поля (${cfg.customFields.length})</div>
            ${cfg.customFields.map((cf, idx) => `
              <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 10px;border:1px solid var(--border-card);border-radius:7px">
                <span><strong>${esc(cf.name)}</strong> <span style="color:var(--text-muted);font-size:11px">(${esc(cf.type)})</span></span>
                <button type="button" class="cut-icon-btn" data-cu-cf-del="${idx}">${svg('trash', 13)}</button>
              </div>`).join('')}
            <form id="cut-add-cf-form" style="display:flex;gap:6px">
              <input class="cut-pop-input" id="cut-cf-name" placeholder="Название поля..." required />
              <select class="cut-pop-input" id="cut-cf-type" style="width:140px"><option value="text">Текст</option><option value="number">Число</option><option value="progress">Прогресс %</option></select>
              <button type="submit" class="btn btn-primary btn-sm">Добавить</button>
            </form>
          </div>
          <div class="cut-modal-foot"><button type="button" class="btn btn-primary" data-cu-close-modal="1">Готово</button></div>
        </div>`;
      return;
    }

    if (kind === 'task') {
      const task = (srv.devTasks || []).find((t) => t.id === p.taskId);
      if (!task) { closeModal(); return; }
      const stList = getStatusesForScope(rt.scope);
      const st = getStatusMeta(task.status, rt.scope);
      const pr = PRIORITY_META[task.priority] || PRIORITY_META.none;
      const assignee = getUser(task.assigneeId);
      const running = rt.timer.taskId === task.id;
      const elapsed = (task.timeTrackedSec || 0) + (running ? Math.floor((Date.now() - rt.timer.startedAt) / 1000) : 0);
      const subs = task.subtasks || [];
      const subDone = subs.filter((s) => s.done).length;
      const kbArts = (srv.knowledgeBase && srv.knowledgeBase.articles) || [];

      root.innerHTML = `
        <div class="cut-task-modal">
          <div class="cut-tm-topbar">
            <div style="display:flex;align-items:center;gap:8px;min-width:0">
              <span class="cut-task-code">${esc(task.code)}</span>
              ${task.source === 'mcp' ? `<span class="mcp-chip">MCP</span>` : ''}
              <select class="cut-pop-input" style="height:26px;width:auto;max-width:290px;font-size:12px;white-space:nowrap;flex-shrink:0" data-cu-tm-move="${esc(task.id)}">
                ${getAllTaskLists().map((it) => `<option value="${esc(it.list.id)}" ${(task.listId || task.branchId) === it.list.id ? 'selected' : ''}>${esc(it.space.name)} / ${esc(it.list.name)}</option>`).join('')}
              </select>
            </div>
            <div style="display:flex;align-items:center;gap:6px">
              <button type="button" class="cut-timer-pill ${running ? 'is-running' : ''}" data-cu-toggle-timer="${esc(task.id)}" title="Трекер времени">
                ${svg(running ? 'square' : 'play', 10)} <span id="cut-tm-timer-val">${formatTimerSec(elapsed)}</span>
              </button>
              <button type="button" class="cut-icon-btn" data-cu-delete-task="${esc(task.id)}" title="Удалить задачу">${svg('trash', 14)}</button>
              <button type="button" class="cut-icon-btn" data-cu-close-modal="1" title="Закрыть">${svg('close', 16)}</button>
            </div>
          </div>
          <div class="cut-tm-body">
            <div class="cut-tm-left">
              <div class="cut-tm-status-row">
                <select class="cut-status-pill" style="background:${esc(st.color)};border:none;cursor:pointer;height:26px;padding:0 10px" data-cu-tm-status="${esc(task.id)}">
                  ${stList.map((s) => `<option value="${esc(s.id)}" ${s.id === task.status ? 'selected' : ''} style="background:var(--bg-card);color:var(--text-primary)">${esc(s.title)}</option>`).join('')}
                </select>
                <button type="button" class="cut-icon-btn" data-cu-tm-next-status="${esc(task.id)}" title="Следующий статус">${svg('arrow-right', 14)}</button>
              </div>
              <textarea rows="2" class="cut-tm-title-input" id="cut-tm-title" data-cu-tm-task="${esc(task.id)}">${esc(task.title)}</textarea>
              <div class="cut-tm-props-grid">
                <div class="cut-tm-prop"><span class="cut-tm-prop-label">Исполнитель</span><div class="cut-tm-prop-val"><button type="button" class="cut-cell-btn" data-cu-pop="task-assignee" data-cu-task-id="${esc(task.id)}">${task.assigneeId ? `${avatarHtml(assignee, true)}<span>${esc(assignee.name)}</span>` : 'Назначить'}</button></div></div>
                <div class="cut-tm-prop"><span class="cut-tm-prop-label">Приоритет</span><div class="cut-tm-prop-val"><button type="button" class="cut-cell-btn" style="color:${pr.color}" data-cu-pop="task-priority" data-cu-task-id="${esc(task.id)}">${svg('flag', 12)} <span>${esc(pr.label)}</span></button></div></div>
                <div class="cut-tm-prop"><span class="cut-tm-prop-label">Начало</span><div class="cut-tm-prop-val"><input type="date" class="cut-cell-input" style="width:130px" value="${esc(task.startDate || '')}" data-cu-tm-date="startDate" data-cu-task-id="${esc(task.id)}" /></div></div>
                <div class="cut-tm-prop"><span class="cut-tm-prop-label">Срок</span><div class="cut-tm-prop-val"><input type="date" class="cut-cell-input" style="width:130px" value="${esc(task.dueDate || '')}" data-cu-tm-date="dueDate" data-cu-task-id="${esc(task.id)}" /></div></div>
                <div class="cut-tm-prop"><span class="cut-tm-prop-label">Теги</span><div class="cut-tm-prop-val"><div class="cut-card-tags" data-cu-pop="task-tags" data-cu-task-id="${esc(task.id)}" style="cursor:pointer">${(task.tags || []).map((tg) => `<span class="cut-tag">#${esc(tg)}</span>`).join('') || `<span class="cut-tag">+ тег</span>`}</div></div></div>
                <div class="cut-tm-prop"><span class="cut-tm-prop-label">Обложка</span><div class="cut-tm-prop-val">${SWATCH_COLORS.slice(0, 6).map((c) => `<button type="button" class="cut-swatch ${task.coverColor === c ? 'is-active' : ''}" style="width:16px;height:16px;background:${c}" data-cu-cover="${c}" data-cu-task-id="${esc(task.id)}"></button>`).join('')}<button type="button" class="cut-swatch" style="width:16px;height:16px;background:var(--bg-card);border-color:var(--border-strong)" data-cu-cover="" data-cu-task-id="${esc(task.id)}" title="Убрать"></button></div></div>
              </div>
              <div class="cut-tm-section">
                <div class="cut-tm-section-head"><span>Описание</span></div>
                <textarea class="cut-tm-desc" id="cut-tm-desc" data-cu-tm-task="${esc(task.id)}" placeholder="Добавьте описание, ссылки и критерии готовности...">${esc(task.description || '')}</textarea>
              </div>
              ${task.aiProposal ? `
                <div class="cut-card-ai-box" style="padding:12px">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                    <strong style="color:var(--cu-amber-text)">✦ Предложение от ${esc(task.aiProposal.agentModel || 'AI')}</strong>
                    <span style="font-size:11px;color:var(--text-muted)">${task.status === 'ai_review' ? 'Ждёт аппрува разработчика' : task.aiProposal.approvedBy ? `Одобрил: ${esc(task.aiProposal.approvedBy)}` : 'На доработке'}</span>
                  </div>
                  <div style="font-size:12.5px;color:var(--text-primary)">${esc(task.aiProposal.summary)}</div>
                  ${task.aiProposal.repoDiffSummary ? `<div class="cut-card-ai-diff" style="white-space:normal;margin-top:6px">${esc(task.aiProposal.repoDiffSummary)}</div>` : ''}
                  ${task.status === 'ai_review' ? `<div style="display:flex;gap:8px;margin-top:10px"><button type="button" class="btn btn-sm btn-success-soft" data-cu-approve="${esc(task.id)}">Одобрить и закрыть</button><button type="button" class="btn btn-sm btn-ghost" data-cu-reject="${esc(task.id)}">На доработку</button></div>` : ''}
                </div>` : ''}
              <div class="cut-tm-section">
                <div class="cut-tm-section-head"><span>Подзадачи (${subDone}/${subs.length})</span></div>
                ${subs.map((s) => `
                  <div class="cut-tm-sub-row" data-cu-dnd-sub="${esc(s.id)}" data-cu-parent="${esc(task.id)}">
                    <span class="cut-tm-drag-handle" title="Перетащить">${svg('grip', 12)}</span>
                    <input type="checkbox" ${s.done ? 'checked' : ''} data-cu-toggle-sub="${esc(s.id)}" data-cu-parent="${esc(task.id)}" style="accent-color:var(--cu-purple);cursor:pointer" />
                    <span class="cut-task-code">${esc(s.code || '')}</span>
                    <span style="flex:1;${s.done ? 'text-decoration:line-through;opacity:0.6' : ''}">${esc(s.title)}</span>
                    <button type="button" class="cut-sb-mini-btn" data-cu-del-sub="${esc(s.id)}" data-cu-parent="${esc(task.id)}" title="Удалить подзадачу">${svg('close', 11)}</button>
                  </div>`).join('')}
                <form style="display:flex;gap:6px" data-cu-add-sub-form="${esc(task.id)}">
                  <input class="cut-pop-input" placeholder="+ Добавить подзадачу..." />
                  <button type="submit" class="btn btn-xs btn-ghost">Добавить</button>
                </form>
              </div>
              <div class="cut-tm-section">
                <div class="cut-tm-section-head"><span>Чеклист (${(task.checklists || []).filter((c) => c.done).length}/${(task.checklists || []).length})</span></div>
                ${(task.checklists || []).map((c, idx) => `
                  <div class="cut-tm-sub-row cut-tm-chk-row" data-cu-dnd-chk="${idx}" data-cu-task-id="${esc(task.id)}">
                    <span class="cut-tm-drag-handle" title="Перетащить">${svg('grip', 12)}</span>
                    <input type="checkbox" ${c.done ? 'checked' : ''} data-cu-toggle-chk="${idx}" data-cu-task-id="${esc(task.id)}" style="accent-color:var(--cu-purple);cursor:pointer" />
                    <span style="flex:1;${c.done ? 'text-decoration:line-through;opacity:0.6' : ''}">${esc(c.text)}</span>
                    <button type="button" class="cut-sb-mini-btn" data-cu-del-chk="${idx}" data-cu-task-id="${esc(task.id)}" title="Удалить пункт">${svg('close', 11)}</button>
                  </div>`).join('')}
                <form style="display:flex;gap:6px" data-cu-add-chk-form="${esc(task.id)}">
                  <input class="cut-pop-input" placeholder="+ Пункт чеклиста..." />
                  <button type="submit" class="btn btn-xs btn-ghost">Добавить</button>
                </form>
              </div>
              <div class="cut-tm-section">
                <div class="cut-tm-section-head"><span>Кастомные поля</span></div>
                <div class="cut-tm-props-grid">
                  ${cfg.customFields.map((cf) => {
                    const val = (task.customFields || {})[cf.id];
                    return `<div class="cut-tm-prop"><span class="cut-tm-prop-label">${esc(cf.name)}</span><div class="cut-tm-prop-val">${cf.type === 'dropdown' ? `<select class="cut-pop-input" style="height:26px" data-cu-cf-task="${esc(task.id)}" data-cu-cf-id="${esc(cf.id)}"><option value="">—</option>${(cf.options || []).map((o) => `<option value="${esc(o)}" ${val === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` : `<input type="${cf.type === 'number' || cf.type === 'progress' ? 'number' : 'text'}" class="cut-pop-input" style="height:26px" value="${esc(val == null ? '' : val)}" data-cu-cf-task="${esc(task.id)}" data-cu-cf-id="${esc(cf.id)}" />`}</div></div>`;
                  }).join('')}
                </div>
              </div>
              ${(task.linkedKbIds || []).length ? `
                <div class="cut-tm-section">
                  <div class="cut-tm-section-head"><span>Связанные статьи БЗ</span></div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px">
                    ${task.linkedKbIds.map((kbId) => {
                      const a = kbArts.find((x) => x.id === kbId);
                      return a ? `<button type="button" class="btn btn-xs btn-ghost" data-cu-open-kb="${esc(a.id)}">${svg('book', 12)} ${esc(a.title)}</button>` : '';
                    }).join('')}
                  </div>
                </div>` : ''}
            </div>
            <div class="cut-tm-right">
              <div class="cut-tm-right-head">Активность и комментарии (${(task.comments || []).length})</div>
              <div class="cut-tm-activity">
                ${(task.comments || []).length ? task.comments.map((c) => {
                  const au = getUser(c.authorId);
                  return `<div class="cut-tm-comment"><div class="cut-tm-comment-meta">${avatarHtml(au, true)}<strong>${esc(au.name)}</strong><span style="color:var(--text-muted);margin-left:auto">${esc(c.time)}</span></div><div>${esc(c.text)}</div></div>`;
                }).join('') : `<div style="font-size:12px;color:var(--text-muted);text-align:center;padding:24px 0">Комментариев пока нет</div>`}
              </div>
              <form class="cut-tm-comment-form" data-cu-comment-form="${esc(task.id)}">
                <textarea rows="2" placeholder="Написать комментарий (Ctrl+Enter — отправить)..." required></textarea>
                <div style="display:flex;justify-content:flex-end"><button type="submit" class="btn btn-xs btn-primary">Отправить</button></div>
              </form>
            </div>
          </div>
        </div>`;
      autoGrowTextarea(document.getElementById('cut-tm-title'));
      autoGrowTextarea(document.getElementById('cut-tm-desc'));
      requestAnimationFrame(() => {
        autoGrowTextarea(document.getElementById('cut-tm-title'));
        autoGrowTextarea(document.getElementById('cut-tm-desc'));
      });
      return;
    }
  }

  // =========================================================================
  // Event Binding (Click, Change, Input, Submit, Drag & Drop, Keydown)
  // =========================================================================

  function selectTaskRange(targetTaskId) {
    const vis = getVisibleTasks(rt.scope, getActiveView());
    const ids = vis.map((x) => x.id);
    const toIdx = ids.indexOf(targetTaskId);
    const fromIdx = rt.lastSelectedTaskId ? ids.indexOf(rt.lastSelectedTaskId) : -1;
    if (toIdx < 0) return;
    if (fromIdx < 0) {
      rt.selectedTaskIds.add(targetTaskId);
    } else {
      const lo = Math.min(fromIdx, toIdx);
      const hi = Math.max(fromIdx, toIdx);
      for (let i = lo; i <= hi; i++) rt.selectedTaskIds.add(ids[i]);
    }
    rt.lastSelectedTaskId = targetTaskId;
  }

  function onPointerDownCapture(e) {
    if (!rt.mounted || !rt.container || !rt.container.contains(e.target)) return;
    const colOrGrp = e.target.closest('.cut-col[data-cu-col-key], .cut-list-group[data-cu-list-drop]');
    rt.lastDragSourceGroupKey = colOrGrp ? (colOrGrp.dataset.cuColKey || colOrGrp.dataset.cuListDrop || null) : null;
  }

  function onScrollCapture(e) {
    if (!rt.mounted) return;
    const t = e.target;
    if (!t || t === document) return;
    if (t.closest && (t.closest('#cut-popover-el') || t.closest('#cut-ctx-menu-el') || t.closest(`#${MODAL_ROOT_ID}`))) return;
    if (rt.container && rt.container.contains(t)) {
      if (rt.popover) closePopover();
      if (rt.ctxMenu) closeContextMenu();
    }
  }

  function onContextMenu(e) {
    if (!rt.mounted || !rt.container) return;
    const t = e.target;
    if (!rt.container.contains(t)) return;
    if (t.closest('input, textarea, select, [contenteditable="true"]')) return;

    const cardOrRow = t.closest('.cut-card[data-cu-task-id], .cut-list-row[data-cu-task-id]');
    if (cardOrRow) {
      e.preventDefault();
      openContextMenu(e.clientX, e.clientY, 'task', { taskId: cardOrRow.dataset.cuTaskId });
      return;
    }
    const viewTab = t.closest('.cut-view-tab-wrap[data-cu-dnd-view]');
    if (viewTab) {
      e.preventDefault();
      openContextMenu(e.clientX, e.clientY, 'view', { viewId: viewTab.dataset.cuDndView });
      return;
    }
    const sbList = t.closest('.cut-sb-item.is-list[data-cu-open-list]');
    if (sbList) {
      e.preventDefault();
      openContextMenu(e.clientX, e.clientY, 'list', { listId: sbList.dataset.cuOpenList });
      return;
    }
    const sbFolder = t.closest('.cut-sb-item.is-folder[data-cu-folder]');
    if (sbFolder) {
      e.preventDefault();
      openContextMenu(e.clientX, e.clientY, 'folder', { spaceId: sbFolder.dataset.cuSpace, folderId: sbFolder.dataset.cuFolder });
      return;
    }
    const sbSpace = t.closest('.cut-sb-item.is-space[data-cu-space]');
    if (sbSpace) {
      e.preventDefault();
      openContextMenu(e.clientX, e.clientY, 'space', { spaceId: sbSpace.dataset.cuSpace });
      return;
    }
    const colEl = t.closest('.cut-col[data-cu-col-key]');
    if (colEl) {
      e.preventDefault();
      openContextMenu(e.clientX, e.clientY, 'col', { colKey: colEl.dataset.cuColKey });
    }
  }

  function onDblClick(e) {
    if (!rt.mounted || !rt.container) return;
    const t = e.target;
    if (!rt.container.contains(t)) return;
    if (t.closest('input, textarea, select')) return;

    const dbl = t.closest('[data-cu-dbl-rename]');
    if (!dbl) return;
    e.preventDefault();
    e.stopPropagation();
    if (rt.openTaskClickTimer) { clearTimeout(rt.openTaskClickTimer); rt.openTaskClickTimer = null; }
    if (rt.navDblClickTimer) { clearTimeout(rt.navDblClickTimer); rt.navDblClickTimer = null; }
    const kind = dbl.dataset.cuDblRename;
    const id = dbl.dataset.cuRenameId;
    if (!id) return;

    if (kind === 'space') {
      const sp = findSpace(id);
      if (sp) startInlineRename({ kind: 'space', id, value: sp.name });
    } else if (kind === 'folder') {
      const fl = findFolder(dbl.dataset.cuSpaceId, id);
      if (fl) startInlineRename({ kind: 'folder', id, spaceId: dbl.dataset.cuSpaceId, value: fl.name });
    } else if (kind === 'list') {
      const info = findListInfo(id);
      if (info) startInlineRename({ kind: 'list', id, value: info.list.name });
    } else if (kind === 'view') {
      const vw = ensureScopeViews(rt.scope).find((v) => v.id === id);
      if (vw) startInlineRename({ kind: 'view', id, value: vw.name });
    } else if (kind === 'col') {
      const st = getEditableStatusesBucket(rt.scope).find((s) => s.id === id);
      if (st) startInlineRename({ kind: 'col', id, value: st.title });
    } else if (kind === 'card' || kind === 'row') {
      if (rt.openTaskClickTimer) { clearTimeout(rt.openTaskClickTimer); rt.openTaskClickTimer = null; }
      const task = (getSrv().devTasks || []).find((x) => x.id === id);
      if (task) startInlineRename({ kind, id, value: task.title });
    }
  }

  function onClick(e) {
    const t = e.target;
    if (!rt.mounted && !document.getElementById(MODAL_ROOT_ID)) return;

    // Suppress accidental click right after a pointer drag
    if (window.LaconioTasksDnD && typeof window.LaconioTasksDnD.wasRecentDrag === 'function' && window.LaconioTasksDnD.wasRecentDrag()) {
      return;
    }

    // Close context menu if clicking outside
    if (rt.ctxMenu && !t.closest('#cut-ctx-menu-el')) {
      closeContextMenu();
    }
    // Close popover if clicking outside
    if (rt.popover && !t.closest('#cut-popover-el') && !t.closest('[data-cu-pop]')) {
      closePopover();
    }
    if (t.closest('[data-cu-close-pop]')) {
      e.stopPropagation();
      closePopover();
      closeContextMenu();
      return;
    }
    // Close modal if clicking overlay backdrop
    if (t.id === MODAL_ROOT_ID || t.closest('[data-cu-close-modal]')) {
      closeModal();
      return;
    }

    // Delegate Docs / Sheets / List Enrichment clicks
    if (window.LaconioTasksDocs && window.LaconioTasksDocs.handleClick(e, docsApi())) {
      return;
    }

    // Shift+Click directly on task selection checkbox
    const selChk = t.closest('input[data-cu-select-task]');
    if (selChk && e.shiftKey) {
      e.stopPropagation();
      selectTaskRange(selChk.dataset.cuSelectTask);
      renderWorkspace();
      return;
    }

    // Inline delete confirmation transitions inside popover or context menu
    const confirmTrig = t.closest('[data-cu-confirm-trigger]');
    if (confirmTrig) {
      e.stopPropagation();
      const trig = confirmTrig.dataset.cuConfirmTrigger;
      const payload = {
        spaceId: confirmTrig.dataset.cuSpaceId,
        folderId: confirmTrig.dataset.cuFolderId,
        listId: confirmTrig.dataset.cuListId
      };
      const confirmKind = `confirm-${trig}`;
      const pop = document.getElementById('cut-popover-el');
      if (pop && pop.contains(confirmTrig)) {
        rt.popover = { kind: confirmKind, anchorEl: rt.popover ? rt.popover.anchorEl : confirmTrig, payload };
        pop.innerHTML = buildPopoverHtml(confirmKind, payload);
      } else {
        const rectAnchor = confirmTrig;
        closeContextMenu();
        openPopover(confirmKind, rectAnchor, payload);
      }
      return;
    }

    // Open server-wide channel modal (Text / Voice)
    const openChModal = t.closest('[data-cu-open-channel-modal]');
    if (openChModal) {
      e.stopPropagation();
      const chKind = openChModal.dataset.cuOpenChannelModal || 'text';
      closePopover();
      closeContextMenu();
      if (rt.ctx && typeof rt.ctx.openChannelModal === 'function') {
        rt.ctx.openChannelModal(null, chKind);
      } else {
        toast('Окно создания каналов недоступно', 'warning');
      }
      return;
    }

    // Popover trigger
    const popBtn = t.closest('[data-cu-pop]');
    if (popBtn) {
      e.stopPropagation();
      const kind = popBtn.dataset.cuPop;
      openPopover(kind, popBtn, {
        spaceId: popBtn.dataset.cuSpaceId,
        folderId: popBtn.dataset.cuFolderId,
        listId: popBtn.dataset.cuListId,
        viewId: popBtn.dataset.cuViewId,
        colKey: popBtn.dataset.cuColKey,
        taskId: popBtn.dataset.cuTaskId
      });
      return;
    }

    // Swatches (new group / space modal / column color)
    const colColorBtn = t.closest('[data-cu-col-color]');
    if (colColorBtn) {
      e.stopPropagation();
      const bucket = getEditableStatusesBucket(rt.scope);
      const st = bucket.find((s) => s.id === colColorBtn.dataset.cuColKey);
      if (st) {
        st.color = colColorBtn.dataset.cuColColor;
        saveAll();
        renderWorkspace();
        const pop = document.getElementById('cut-popover-el');
        if (pop) pop.innerHTML = buildPopoverHtml('col-menu', { colKey: colColorBtn.dataset.cuColKey });
      }
      return;
    }
    const moveColTasksBtn = t.closest('[data-cu-move-col-tasks]');
    if (moveColTasksBtn) {
      e.stopPropagation();
      const fromKey = moveColTasksBtn.dataset.cuMoveColTasks;
      const toKey = moveColTasksBtn.dataset.cuMoveTo;
      const view = getActiveView();
      const vis = getVisibleTasks(rt.scope, view);
      const groups = buildGroups(vis, rt.scope, view);
      const srcGrp = groups.find((g) => g.key === fromKey);
      if (srcGrp && srcGrp.tasks.length && toKey && toKey !== fromKey) {
        pushUndo(`Перенос задач (${srcGrp.tasks.length})`);
        srcGrp.tasks.forEach((task) => applyGroupChangeToTask(task, view.groupBy, toKey, fromKey));
        closePopover();
        saveAll();
        renderWorkspace();
        toast(`Перемещено задач: ${srcGrp.tasks.length}`, 'success');
      } else {
        closePopover();
      }
      return;
    }
    const sw = t.closest('[data-cu-swatch]');
    if (sw) {
      const col = sw.dataset.cuSwatch;
      const inp = document.getElementById('cut-new-group-color');
      if (inp) inp.value = col;
      sw.parentElement.querySelectorAll('.cut-swatch').forEach((b) => b.classList.remove('is-active'));
      sw.classList.add('is-active');
      return;
    }
    const msw = t.closest('[data-cu-modal-swatch]');
    if (msw) {
      const inp = document.getElementById('cut-sp-color');
      if (inp) inp.value = msw.dataset.cuModalSwatch;
      msw.parentElement.querySelectorAll('.cut-swatch').forEach((b) => b.classList.remove('is-active'));
      msw.classList.add('is-active');
      return;
    }

    // Cover color
    const cov = t.closest('[data-cu-cover]');
    if (cov) {
      const task = (getSrv().devTasks || []).find((x) => x.id === cov.dataset.cuTaskId);
      if (task) {
        task.coverColor = cov.dataset.cuCover;
        saveAll(true);
        closePopover();
        renderWorkspace();
        if (rt.modal && rt.modal.kind === 'task') renderModal();
      }
      return;
    }

    // Navigation toggles
    const togSp = t.closest('[data-cu-toggle-space]');
    if (togSp) {
      e.stopPropagation();
      const id = togSp.dataset.cuToggleSpace;
      if (rt.collapsedSpaces.has(id)) rt.collapsedSpaces.delete(id); else rt.collapsedSpaces.add(id);
      renderWorkspace();
      return;
    }
    const togFl = t.closest('[data-cu-toggle-folder]');
    if (togFl) {
      e.stopPropagation();
      const id = togFl.dataset.cuToggleFolder;
      if (rt.collapsedFolders.has(id)) rt.collapsedFolders.delete(id); else rt.collapsedFolders.add(id);
      renderWorkspace();
      return;
    }
    const navScopeBtn = t.closest('[data-cu-nav-scope]');
    if (navScopeBtn && !t.closest('[data-cu-stop="1"]')) {
      e.stopPropagation();
      closeContextMenu();
      let nextSc = null;
      try { nextSc = JSON.parse(navScopeBtn.dataset.cuNavScope); } catch (_) {}
      if (!nextSc) return;
      if (isSameScope(rt.scope, nextSc)) {
        closePopover();
        return;
      }
      const onRenameLabel = t.closest('[data-cu-dbl-rename="space"], [data-cu-dbl-rename="folder"]');
      if (onRenameLabel) {
        if (rt.navDblClickTimer) clearTimeout(rt.navDblClickTimer);
        rt.navDblClickTimer = setTimeout(() => {
          rt.navDblClickTimer = null;
          if (!rt.inlineRename) navigateToScope(nextSc);
        }, 210);
        return;
      }
      navigateToScope(nextSc);
      return;
    }
    const openListBtn = t.closest('[data-cu-open-list]');
    if (openListBtn && !t.closest('[data-cu-stop="1"]')) {
      e.stopPropagation();
      closeContextMenu();
      const lType = openListBtn.dataset.cuType || 'dev-board';
      const lid = openListBtn.dataset.cuOpenList;
      const targetListScope = { kind: 'list', spaceId: openListBtn.dataset.cuSpace, folderId: openListBtn.dataset.cuFolder || null, listId: lid };
      if (lType === 'dev-board' && isSameScope(rt.scope, targetListScope)) {
        closePopover();
        return;
      }
      const doOpen = () => {
        if (lType !== 'dev-board') {
          closePopover();
          if (rt.ctx && rt.ctx.selectBranch) rt.ctx.selectBranch(lid);
          return;
        }
        navigateToScope(targetListScope);
      };
      const onListLabel = t.closest('[data-cu-dbl-rename="list"]');
      if (onListLabel) {
        if (rt.navDblClickTimer) clearTimeout(rt.navDblClickTimer);
        rt.navDblClickTimer = setTimeout(() => {
          rt.navDblClickTimer = null;
          if (!rt.inlineRename) doOpen();
        }, 210);
        return;
      }
      doOpen();
      return;
    }

    // Hierarchy CRUD triggers
    const newFl = t.closest('[data-cu-new-folder-in]');
    if (newFl) { closeContextMenu(); openModal('folder', { spaceId: newFl.dataset.cuNewFolderIn }); return; }
    const newLs = t.closest('[data-cu-new-list-in]');
    if (newLs) {
      e.stopPropagation();
      closeContextMenu();
      openModal('list', {
        spaceId: newLs.dataset.cuNewListIn,
        folderId: newLs.dataset.cuFolderId || null,
        type: newLs.dataset.cuBranchType || 'dev-board'
      });
      return;
    }
    const editSp = t.closest('[data-cu-edit-space]');
    if (editSp) { closeContextMenu(); openModal('space', { spaceId: editSp.dataset.cuEditSpace }); return; }
    const renSp = t.closest('[data-cu-rename-space]');
    if (renSp) {
      const sp = findSpace(renSp.dataset.cuRenameSpace);
      if (sp) startInlineRename({ kind: 'space', id: sp.id, value: sp.name });
      return;
    }
    const delSp = t.closest('[data-cu-delete-space]');
    if (delSp) {
      const srv = getSrv();
      if ((srv.spaces || []).length <= 1) { toast('Нельзя удалить последнее пространство', 'warning'); closePopover(); return; }
      const spId = delSp.dataset.cuDeleteSpace;
      const sp = findSpace(spId);
      pushUndo(`Удаление пространства «${sp ? sp.name : ''}»`);
      srv.spaces = srv.spaces.filter((s) => s.id !== spId);
      srv.devTasks = (srv.devTasks || []).filter((x) => x.spaceId !== spId);
      closePopover();
      navigateToScope({ kind: 'all' });
      saveAll();
      toast('Пространство удалено', 'warning');
      return;
    }
    const renFl = t.closest('[data-cu-rename-folder]');
    if (renFl) {
      const fl = findFolder(renFl.dataset.cuSpaceId, renFl.dataset.cuRenameFolder);
      if (fl) startInlineRename({ kind: 'folder', id: fl.id, spaceId: renFl.dataset.cuSpaceId, value: fl.name });
      return;
    }
    const delFl = t.closest('[data-cu-delete-folder]');
    if (delFl) {
      const sp = findSpace(delFl.dataset.cuSpaceId);
      const fl = findFolder(delFl.dataset.cuSpaceId, delFl.dataset.cuDeleteFolder);
      if (sp && fl) {
        pushUndo(`Удаление папки «${fl.name}»`);
        sp.lists = (sp.lists || []).concat(getFolderLists(fl));
        sp.folders = (sp.folders || []).filter((f) => f.id !== fl.id);
        saveAll();
        navigateToScope({ kind: 'space', spaceId: sp.id });
        toast('Папка удалена, списки перенесены в пространство', 'info');
      }
      closePopover();
      return;
    }
    const renLs = t.closest('[data-cu-rename-list]');
    if (renLs) {
      const info = findListInfo(renLs.dataset.cuRenameList);
      if (info) startInlineRename({ kind: 'list', id: info.list.id, value: info.list.name });
      return;
    }
    const dupLs = t.closest('[data-cu-dup-list]');
    if (dupLs) {
      const info = findListInfo(dupLs.dataset.cuDupList);
      if (info) {
        const copy = Object.assign({}, info.list, { id: `list-${Date.now()}`, name: `${info.list.name} (копия)` });
        if (info.folder) getFolderLists(info.folder).push(copy);
        else { info.space.lists = info.space.lists || []; info.space.lists.push(copy); }
        saveAll();
        renderWorkspace();
        toast('Список дублирован', 'success');
      }
      closePopover();
      closeContextMenu();
      return;
    }
    const delLs = t.closest('[data-cu-delete-list]');
    if (delLs) {
      const srv = getSrv();
      const info = findListInfo(delLs.dataset.cuDeleteList);
      if (info) {
        const listId = info.list.id;
        const isTaskList = info.list.type === 'dev-board' || !info.list.type;
        pushUndo(`Удаление «${info.list.name}»`);
        if (info.folder) info.folder.lists = getFolderLists(info.folder).filter((l) => l.id !== listId);
        else info.space.lists = (info.space.lists || []).filter((l) => l.id !== listId);

        // Reassign orphaned tasks to another list in the same space (or any remaining task list)
        let movedCnt = 0;
        let fallbackName = '';
        if (isTaskList) {
          const allRemaining = getAllTaskLists();
          const fallback = allRemaining.find((x) => x.space.id === info.space.id) || allRemaining[0] || null;
          (srv.devTasks || []).forEach((task) => {
            if (task.listId === listId || task.branchId === listId) {
              movedCnt += 1;
              if (fallback) {
                task.listId = fallback.list.id;
                task.branchId = fallback.list.id;
                task.spaceId = fallback.space.id;
                fallbackName = fallback.list.name;
              } else {
                task.listId = '';
                task.branchId = '';
              }
            }
          });
        }

        saveAll();
        navigateToScope(info.folder ? { kind: 'folder', spaceId: info.space.id, folderId: info.folder.id } : { kind: 'space', spaceId: info.space.id });
        if (movedCnt > 0 && fallbackName) {
          toast(`Удалено. Задачи (${movedCnt}) перенесены в «${fallbackName}»`, 'warning');
        } else {
          toast('Удалено', 'warning');
        }
      }
      closePopover();
      return;
    }

    // Views
    const selView = t.closest('[data-cu-select-view]');
    if (selView) {
      const nextViewId = selView.dataset.cuSelectView;
      const curKey = scopeKey(rt.scope);
      const cfg = ensureConfig();
      if (cfg.activeViewByScope[curKey] === nextViewId) {
        return;
      }
      const doSwitch = () => {
        ensureConfig().activeViewByScope[scopeKey(rt.scope)] = nextViewId;
        saveAll(true);
        renderWorkspace();
      };
      if (selView.matches('[data-cu-dbl-rename="view"]')) {
        if (rt.navDblClickTimer) clearTimeout(rt.navDblClickTimer);
        rt.navDblClickTimer = setTimeout(() => {
          rt.navDblClickTimer = null;
          if (!rt.inlineRename) doSwitch();
        }, 210);
        return;
      }
      doSwitch();
      return;
    }
    const createViewBtn = t.closest('[data-cu-create-view]');
    if (createViewBtn) {
      createViewOfType(createViewBtn.dataset.cuCreateView);
      return;
    }
    const pinViewBtn = t.closest('[data-cu-pin-view]');
    if (pinViewBtn) {
      const views = ensureScopeViews(rt.scope);
      const vw = views.find((v) => v.id === pinViewBtn.dataset.cuPinView);
      if (vw) {
        vw.pinned = !vw.pinned;
        const pinned = views.filter((v) => v.pinned);
        const regular = views.filter((v) => !v.pinned);
        views.length = 0;
        views.push(...pinned, ...regular);
        saveAll(true);
        renderWorkspace();
        toast(vw.pinned ? `Вид «${vw.name}» закреплён` : `Вид «${vw.name}» откреплён`, 'info');
      }
      closePopover();
      closeContextMenu();
      return;
    }
    const renView = t.closest('[data-cu-rename-view]');
    if (renView) {
      const views = ensureScopeViews(rt.scope);
      const vw = views.find((v) => v.id === renView.dataset.cuRenameView);
      if (vw) startInlineRename({ kind: 'view', id: vw.id, value: vw.name });
      return;
    }
    const renCol = t.closest('[data-cu-rename-col]');
    if (renCol) {
      const st = getEditableStatusesBucket(rt.scope).find((s) => s.id === renCol.dataset.cuRenameCol);
      if (st) startInlineRename({ kind: 'col', id: st.id, value: st.title });
      return;
    }
    const dupView = t.closest('[data-cu-dup-view]');
    if (dupView) {
      const views = ensureScopeViews(rt.scope);
      const vw = views.find((v) => v.id === dupView.dataset.cuDupView);
      if (vw) {
        const copy = JSON.parse(JSON.stringify(vw));
        copy.id = `v-${vw.type}-${Math.random().toString(36).slice(2, 7)}`;
        copy.name = `${vw.name} (копия)`;
        copy.pinned = false;
        if (window.LaconioTasksDocs) window.LaconioTasksDocs.syncViewDuplicate(vw, copy, docsApi());
        views.push(copy);
        ensureConfig().activeViewByScope[scopeKey(rt.scope)] = copy.id;
        saveAll(true);
        renderWorkspace();
      }
      closePopover();
      closeContextMenu();
      return;
    }
    const delView = t.closest('[data-cu-delete-view]');
    if (delView) {
      const views = ensureScopeViews(rt.scope);
      if (views.length <= 1) { toast('Должен остаться хотя бы один вид', 'warning'); closePopover(); closeContextMenu(); return; }
      const idx = views.findIndex((v) => v.id === delView.dataset.cuDeleteView);
      if (idx >= 0) {
        const removed = views[idx];
        if (window.LaconioTasksDocs) window.LaconioTasksDocs.syncViewDelete(removed, docsApi());
        views.splice(idx, 1);
      }
      ensureConfig().activeViewByScope[scopeKey(rt.scope)] = views[0].id;
      closePopover();
      closeContextMenu();
      saveAll(true);
      renderWorkspace();
      return;
    }

    // Toolbar Controls
    const setGroup = t.closest('[data-cu-set-group]');
    if (setGroup) { getActiveView().groupBy = setGroup.dataset.cuSetGroup; closePopover(); saveAll(true); renderWorkspace(); return; }
    const setSub = t.closest('[data-cu-set-submode]');
    if (setSub) { getActiveView().subtasksMode = setSub.dataset.cuSetSubmode; closePopover(); saveAll(true); renderWorkspace(); return; }
    const setSort = t.closest('[data-cu-set-sort]');
    if (setSort) {
      const v = getActiveView();
      if (v.sortBy === setSort.dataset.cuSetSort) v.sortDir = v.sortDir === 'asc' ? 'desc' : 'asc';
      else { v.sortBy = setSort.dataset.cuSetSort; v.sortDir = 'asc'; }
      closePopover();
      saveAll(true);
      renderWorkspace();
      return;
    }
    const sortCol = t.closest('[data-cu-sort-col]');
    if (sortCol) {
      const v = getActiveView();
      if (v.sortBy === sortCol.dataset.cuSortCol) v.sortDir = v.sortDir === 'asc' ? 'desc' : 'asc';
      else { v.sortBy = sortCol.dataset.cuSortCol; v.sortDir = 'asc'; }
      saveAll(true);
      renderWorkspace();
      return;
    }
    const fSrc = t.closest('[data-cu-filter-source]');
    if (fSrc) { getActiveView().filters.source = fSrc.dataset.cuFilterSource; closePopover(); saveAll(true); renderWorkspace(); return; }
    const fDue = t.closest('[data-cu-filter-due]');
    if (fDue) { getActiveView().filters.dueFilter = fDue.dataset.cuFilterDue; closePopover(); saveAll(true); renderWorkspace(); return; }
    const fTag = t.closest('[data-cu-filter-tag]');
    if (fTag) {
      const arr = getActiveView().filters.tags;
      const tg = fTag.dataset.cuFilterTag;
      const i = arr.indexOf(tg);
      if (i >= 0) arr.splice(i, 1); else arr.push(tg);
      saveAll(true);
      renderWorkspace();
      const pop = document.getElementById('cut-popover-el');
      if (pop) pop.innerHTML = buildPopoverHtml('filter', {});
      return;
    }
    const rmFilter = t.closest('[data-cu-rm-filter]');
    if (rmFilter) {
      const v = getActiveView();
      const k = rmFilter.dataset.cuRmFilter;
      const val = rmFilter.dataset.cuRmVal;
      if (k === 'me') v.meMode = false;
      else if (k === 'source') v.filters.source = 'all';
      else if (k === 'due') v.filters.dueFilter = 'all';
      else if (k === 'hasSubtasks') v.filters.hasSubtasks = false;
      else if (k === 'status') v.filters.statuses = v.filters.statuses.filter((x) => x !== val);
      else if (k === 'priority') v.filters.priorities = v.filters.priorities.filter((x) => x !== val);
      else if (k === 'assignee') v.filters.assignees = v.filters.assignees.filter((x) => x !== val);
      else if (k === 'tag') v.filters.tags = v.filters.tags.filter((x) => x !== val);
      saveAll(true);
      renderWorkspace();
      return;
    }

    // Direct actions
    const actBtn = t.closest('[data-cu-action]');
    if (actBtn) {
      const act = actBtn.dataset.cuAction;
      if (act === 'undo') { performUndo(); return; }
      if (act === 'dismiss-undo') { hideUndoToast(); return; }
      if (act === 'toggle-sidebar') { rt.sidebarCollapsed = !rt.sidebarCollapsed; saveAll(true); renderWorkspace(); return; }
      if (act === 'clear-sb-search') { rt.sidebarSearch = ''; renderWorkspace(); return; }
      if (act === 'clear-search') { getActiveView().searchQuery = ''; renderWorkspace(); return; }
      if (act === 'toggle-fav') { toggleFav(rt.scope); return; }
      if (act === 'toggle-closed') { const v = getActiveView(); v.showClosed = !v.showClosed; saveAll(true); renderWorkspace(); return; }
      if (act === 'toggle-me') { const v = getActiveView(); v.meMode = !v.meMode; saveAll(true); renderWorkspace(); return; }
      if (act === 'collapse-all-cols') {
        const v = getActiveView();
        buildGroups(getVisibleTasks(rt.scope, v), rt.scope, v).forEach((g) => rt.collapsedBoardCols.add(g.key));
        closePopover();
        closeContextMenu();
        renderWorkspace();
        return;
      }
      if (act === 'expand-all-cols') {
        rt.collapsedBoardCols.clear();
        closePopover();
        closeContextMenu();
        renderWorkspace();
        return;
      }
      if (act === 'reset-filters') {
        const v = getActiveView();
        v.meMode = false;
        v.filters = { statuses: [], priorities: [], assignees: [], tags: [], source: 'all', dueFilter: 'all', hasSubtasks: false };
        closePopover();
        saveAll(true);
        renderWorkspace();
        return;
      }
      if (act === 'new-space') { closePopover(); closeContextMenu(); openModal('space', {}); return; }
      if (act === 'open-automate') { openModal('automate', {}); return; }
      if (act === 'open-manage' || act === 'new-custom-field') { closePopover(); closeContextMenu(); openModal('manage', {}); return; }
      if (act === 'open-share') {
        if (rt.ctx && rt.ctx.openPermissionsModal) {
          const s = normalizeScope(rt.scope);
          if (s.kind === 'list') rt.ctx.openPermissionsModal('branch', { spaceId: s.spaceId, folderId: s.folderId, branchId: s.listId });
          else if (s.kind === 'folder') rt.ctx.openPermissionsModal('folder', { spaceId: s.spaceId, folderId: s.folderId });
          else if (s.kind === 'space') rt.ctx.openPermissionsModal('space', { spaceId: s.spaceId });
          else toast('Выберите пространство, папку или список для настройки прав', 'info');
        }
        return;
      }
      if (act === 'quick-add-task') {
        closePopover();
        if (rt.ctx && rt.ctx.openNewTaskModal) rt.ctx.openNewTaskModal('backlog', { scope: rt.scope });
        else { rt.inlineComposerCol = (getStatusesForScope(rt.scope)[0] || {}).id || 'backlog'; rt.inlineComposerPos = 'top'; renderWorkspace(); }
        return;
      }
      if (act === 'new-mcp-task') {
        closePopover();
        const task = createTask({ title: 'MCP: Проверить пик TPS после рестарта', source: 'mcp' });
        if (task) renderWorkspace();
        return;
      }
      if (act === 'open-add-group') { rt.addGroupOpen = true; renderWorkspace(); return; }
      if (act === 'cancel-add-group') { rt.addGroupOpen = false; renderWorkspace(); return; }
      if (act === 'bulk-clear') { rt.selectedTaskIds.clear(); renderWorkspace(); return; }
      if (act === 'bulk-delete-confirmed') {
        const srv = getSrv();
        const cnt = rt.selectedTaskIds.size;
        if (cnt > 0) {
          pushUndo(`Удаление задач (${cnt})`);
          srv.devTasks = (srv.devTasks || []).filter((x) => !rt.selectedTaskIds.has(x.id));
          rt.selectedTaskIds.clear();
          closePopover();
          saveAll();
          renderWorkspace();
          toast(`Удалено задач: ${cnt}`, 'warning');
        } else {
          closePopover();
        }
        return;
      }
      if (act === 'export-csv') {
        const rows = getVisibleTasks(rt.scope, getActiveView());
        const csv = [['Код', 'Название', 'Статус', 'Приоритет', 'Исполнитель', 'Срок', 'Теги'].join(';')]
          .concat(rows.map((x) => [x.code, `"${String(x.title || '').replace(/"/g, '""')}"`, getStatusMeta(x.status).title, (PRIORITY_META[x.priority] || {}).label || '', getUser(x.assigneeId).name, x.dueDate || '', (x.tags || []).join(',')].join(';')))
          .join('\n');
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `laconio-tasks-${todayIso()}.csv`;
        a.click();
        toast('Экспорт CSV готов', 'success');
        return;
      }
    }

    // Inline task composer & column collapse
    const openInl = t.closest('[data-cu-open-inline]');
    if (openInl) {
      e.stopPropagation();
      closePopover();
      closeContextMenu();
      rt.inlineComposerCol = openInl.dataset.cuOpenInline;
      rt.inlineComposerPos = openInl.dataset.cuInlinePos || 'bottom';
      renderWorkspace();
      return;
    }
    if (t.closest('[data-cu-cancel-inline]')) { rt.inlineComposerCol = null; renderWorkspace(); return; }
    const colCol = t.closest('[data-cu-collapse-col]');
    if (colCol) { rt.collapsedBoardCols.add(colCol.dataset.cuCollapseCol); closePopover(); closeContextMenu(); renderWorkspace(); return; }
    const expCol = t.closest('[data-cu-expand-col]');
    if (expCol) { rt.collapsedBoardCols.delete(expCol.dataset.cuExpandCol); closeContextMenu(); renderWorkspace(); return; }

    // Set task field (from popover or context menu, single or bulk)
    const setField = t.closest('[data-cu-set-field]');
    if (setField) {
      const srv = getSrv();
      const field = setField.dataset.cuSetField;
      const val = setField.dataset.cuVal;
      const isBulk = setField.dataset.cuBulk === '1';
      const ids = isBulk ? Array.from(rt.selectedTaskIds) : [setField.dataset.cuTaskId];
      if (field === 'status') {
        pushUndo(ids.length > 1 ? `Смена статуса (${ids.length})` : 'Смена статуса');
      }
      ids.forEach((id) => {
        const task = (srv.devTasks || []).find((x) => x.id === id);
        if (task) {
          const prevVal = task[field];
          task[field] = val;
          if (field === 'status' && prevVal !== val) {
            emitInboxEvent({
              type: val === 'ai_review' ? 'ai_review' : 'status_change',
              taskId: task.id,
              nextStatus: val,
              text: `Статус ${task.code} изменён на «${getStatusMeta(val, rt.scope).title}».`
            });
          } else if (field === 'assigneeId' && val && prevVal !== val) {
            emitInboxEvent({
              type: 'task_assigned',
              taskId: task.id,
              targetUserId: val,
              text: `Вам назначена задача ${task.code}: ${task.title}`
            });
          }
        }
      });
      closePopover();
      closeContextMenu();
      saveAll();
      renderWorkspace();
      if (rt.modal && rt.modal.kind === 'task') renderModal();
      return;
    }
    const bulkMove = t.closest('[data-cu-bulk-move]');
    if (bulkMove) {
      const srv = getSrv();
      const info = findListInfo(bulkMove.dataset.cuBulkMove);
      if (info && rt.selectedTaskIds.size) {
        pushUndo(`Перенос задач (${rt.selectedTaskIds.size})`);
        rt.selectedTaskIds.forEach((id) => {
          const task = (srv.devTasks || []).find((x) => x.id === id);
          if (task) { task.listId = info.list.id; task.branchId = info.list.id; task.spaceId = info.space.id; }
        });
        toast(`Перенесено в «${info.list.name}»`, 'success');
      }
      rt.selectedTaskIds.clear();
      closePopover();
      saveAll();
      renderWorkspace();
      return;
    }

    // Inline card/row title edit
    const editTitleBtn = t.closest('[data-cu-edit-title]');
    if (editTitleBtn) {
      e.stopPropagation();
      const task = (getSrv().devTasks || []).find((x) => x.id === editTitleBtn.dataset.cuEditTitle);
      if (task) {
        const view = getActiveView();
        startInlineRename({ kind: view.type === 'board' ? 'card' : 'row', id: task.id, value: task.title });
      }
      return;
    }

    // Expand subtasks in card/list
    const tCardSub = t.closest('[data-cu-toggle-card-subs]');
    if (tCardSub) {
      e.stopPropagation();
      const id = tCardSub.dataset.cuToggleCardSubs;
      if (rt.expandedCardSubs.has(id)) rt.expandedCardSubs.delete(id); else rt.expandedCardSubs.add(id);
      renderWorkspace();
      return;
    }
    const tListSub = t.closest('[data-cu-toggle-list-subs]');
    if (tListSub) {
      e.stopPropagation();
      const id = tListSub.dataset.cuToggleListSubs;
      if (rt.expandedListSubs.has(id)) rt.expandedListSubs.delete(id); else rt.expandedListSubs.add(id);
      renderWorkspace();
      return;
    }
    const tListGrp = t.closest('[data-cu-toggle-list-group]');
    if (tListGrp) {
      const k = tListGrp.dataset.cuToggleListGroup;
      if (rt.collapsedListGroups.has(k)) rt.collapsedListGroups.delete(k); else rt.collapsedListGroups.add(k);
      renderWorkspace();
      return;
    }

    // AI review approve/reject
    const appBtn = t.closest('[data-cu-approve]');
    if (appBtn) {
      e.stopPropagation();
      const id = appBtn.dataset.cuApprove;
      if (rt.ctx && rt.ctx.approveTask) rt.ctx.approveTask(id);
      else {
        const task = (getSrv().devTasks || []).find((x) => x.id === id);
        if (task) { task.status = 'done'; saveAll(); }
      }
      renderWorkspace();
      if (rt.modal && rt.modal.kind === 'task') renderModal();
      return;
    }
    const rejBtn = t.closest('[data-cu-reject]');
    if (rejBtn) {
      e.stopPropagation();
      const id = rejBtn.dataset.cuReject;
      if (rt.ctx && rt.ctx.rejectTask) rt.ctx.rejectTask(id);
      else {
        const task = (getSrv().devTasks || []).find((x) => x.id === id);
        if (task) { task.status = 'in_progress'; saveAll(); }
      }
      renderWorkspace();
      if (rt.modal && rt.modal.kind === 'task') renderModal();
      return;
    }

    // KB link
    const kbBtn = t.closest('[data-cu-open-kb]');
    if (kbBtn) {
      e.stopPropagation();
      closeModal();
      if (rt.ctx && rt.ctx.openKbArticle) rt.ctx.openKbArticle(kbBtn.dataset.cuOpenKb);
      return;
    }

    // Duplicate / Delete Task
    const dupTask = t.closest('[data-cu-dup-task]');
    if (dupTask) {
      const srv = getSrv();
      const orig = (srv.devTasks || []).find((x) => x.id === dupTask.dataset.cuDupTask);
      if (orig) createTask(Object.assign({}, orig, { title: `${orig.title} (копия)` }));
      closePopover();
      closeContextMenu();
      renderWorkspace();
      return;
    }
    const delTask = t.closest('[data-cu-delete-task]');
    if (delTask) {
      const srv = getSrv();
      const id = delTask.dataset.cuDeleteTask;
      const task = (srv.devTasks || []).find((x) => x.id === id);
      pushUndo(`Удаление ${task ? task.code : 'задачи'}`);
      srv.devTasks = (srv.devTasks || []).filter((x) => x.id !== id);
      rt.selectedTaskIds.delete(id);
      closePopover();
      closeContextMenu();
      if (rt.modal && rt.modal.kind === 'task') closeModal();
      saveAll();
      renderWorkspace();
      return;
    }

    // Widgets
    const wWide = t.closest('[data-cu-widget-wide]');
    if (wWide) {
      const w = ensureScopeWidgets(rt.scope).find((x) => x.id === wWide.dataset.cuWidgetWide);
      if (w) { w.wide = !w.wide; saveAll(true); renderWorkspace(); }
      return;
    }
    const wRm = t.closest('[data-cu-widget-rm]');
    if (wRm) {
      const cfg = ensureConfig();
      const k = scopeKey(rt.scope);
      cfg.widgetsByScope[k] = ensureScopeWidgets(rt.scope).filter((x) => x.id !== wRm.dataset.cuWidgetRm);
      saveAll(true);
      renderWorkspace();
      return;
    }

    // Calendar & Timeline controls
    const calNav = t.closest('[data-cu-cal-nav]');
    if (calNav) {
      const n = Number(calNav.dataset.cuCalNav);
      rt.calMonthOffset = n === 0 ? 0 : rt.calMonthOffset + n;
      renderWorkspace();
      return;
    }
    const calAdd = t.closest('[data-cu-cal-add]');
    if (calAdd) {
      e.stopPropagation();
      openPopover('cal-add-task', calAdd, { date: calAdd.dataset.cuCalAdd });
      return;
    }
    const tlZoom = t.closest('[data-cu-tl-zoom]');
    if (tlZoom) { rt.tlZoom = tlZoom.dataset.cuTlZoom; renderWorkspace(); return; }
    const tlNudge = t.closest('[data-cu-tl-nudge]');
    if (tlNudge) {
      e.stopPropagation();
      const task = (getSrv().devTasks || []).find((x) => x.id === tlNudge.dataset.cuTlNudge);
      const days = Number(tlNudge.dataset.cuDays);
      if (task) {
        pushUndo(`Сдвиг ${task.code}`);
        task.startDate = addDaysIso(task.startDate || task.dueDate || todayIso(), days);
        task.dueDate = addDaysIso(task.dueDate || task.startDate, days);
        saveAll();
        renderWorkspace();
      }
      return;
    }

    // Task modal controls
    const nextStBtn = t.closest('[data-cu-tm-next-status]');
    if (nextStBtn) {
      const task = (getSrv().devTasks || []).find((x) => x.id === nextStBtn.dataset.cuTmNextStatus);
      const list = getStatusesForScope(rt.scope);
      if (task && list.length) {
        const idx = list.findIndex((s) => s.id === task.status);
        const nextSt = list[(idx + 1) % list.length];
        pushUndo(`Статус ${task.code} → ${nextSt.title}`);
        task.status = nextSt.id;
        emitInboxEvent({
          type: nextSt.id === 'ai_review' ? 'ai_review' : 'status_change',
          taskId: task.id,
          nextStatus: nextSt.id,
          text: `Статус ${task.code} изменён на «${nextSt.title}».`
        });
        saveAll();
        renderWorkspace();
        renderModal();
      }
      return;
    }
    const timerBtn = t.closest('[data-cu-toggle-timer]');
    if (timerBtn) {
      e.stopPropagation();
      closeContextMenu();
      toggleTaskTimer(timerBtn.dataset.cuToggleTimer);
      return;
    }
    const delSub = t.closest('[data-cu-del-sub]');
    if (delSub) {
      e.stopPropagation();
      const task = (getSrv().devTasks || []).find((x) => x.id === delSub.dataset.cuParent);
      if (task && Array.isArray(task.subtasks)) {
        task.subtasks = task.subtasks.filter((s) => s.id !== delSub.dataset.cuDelSub);
        saveAll();
        renderWorkspace();
        renderModal();
      }
      return;
    }
    const delChk = t.closest('[data-cu-del-chk]');
    if (delChk) {
      const task = (getSrv().devTasks || []).find((x) => x.id === delChk.dataset.cuTaskId);
      if (task && Array.isArray(task.checklists)) {
        task.checklists.splice(Number(delChk.dataset.cuDelChk), 1);
        saveAll();
        renderModal();
      }
      return;
    }
    const stDel = t.closest('[data-cu-st-del]');
    if (stDel) {
      const bucket = getEditableStatusesBucket(rt.scope);
      const removed = bucket.splice(Number(stDel.dataset.cuStDel), 1)[0];
      if (removed && bucket[0]) {
        (getSrv().devTasks || []).forEach((x) => { if (x.status === removed.id) x.status = bucket[0].id; });
      }
      saveAll();
      renderWorkspace();
      renderModal();
      return;
    }
    const cfDel = t.closest('[data-cu-cf-del]');
    if (cfDel) {
      ensureConfig().customFields.splice(Number(cfDel.dataset.cuCfDel), 1);
      saveAll();
      renderWorkspace();
      renderModal();
      return;
    }

    // Open task modal OR multi-select with Ctrl/Cmd/Shift (lowest priority so inner buttons win)
    const openTaskEl = t.closest('[data-cu-open-task]');
    if (openTaskEl && !t.closest('[data-cu-stop="1"]')) {
      const taskId = openTaskEl.dataset.cuOpenTask;
      const isSelectable = openTaskEl.classList.contains('cut-card') || openTaskEl.classList.contains('cut-list-row');
      if (isSelectable && !openTaskEl.classList.contains('is-subtask-separate') && !openTaskEl.classList.contains('is-subtask-card')) {
        if (e.shiftKey) {
          e.preventDefault();
          selectTaskRange(taskId);
          renderWorkspace();
          return;
        }
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          if (rt.selectedTaskIds.has(taskId)) rt.selectedTaskIds.delete(taskId);
          else rt.selectedTaskIds.add(taskId);
          rt.lastSelectedTaskId = taskId;
          renderWorkspace();
          return;
        }
      }
      closePopover();
      closeContextMenu();
      const onTitleDbl = t.closest('[data-cu-dbl-rename="card"], [data-cu-dbl-rename="row"]');
      if (onTitleDbl && canEditCurrent()) {
        if (rt.openTaskClickTimer) clearTimeout(rt.openTaskClickTimer);
        rt.openTaskClickTimer = setTimeout(() => {
          rt.openTaskClickTimer = null;
          if (!rt.inlineRename) openModal('task', { taskId });
        }, 210);
        return;
      }
      openModal('task', { taskId });
      return;
    }
  }

  function onChange(e) {
    const t = e.target;
    const srv = getSrv();
    if (!srv) return;

    if (window.LaconioTasksDocs && window.LaconioTasksDocs.handleChange(e, docsApi())) {
      return;
    }

    if (t.matches('[data-cu-toggle-empty-groups]')) {
      getActiveView().hideEmptyGroups = t.checked;
      saveAll(true);
      renderWorkspace();
      return;
    }
    if (t.matches('[data-cu-filter-chk]')) {
      const key = t.dataset.cuFilterChk;
      const arr = getActiveView().filters[key];
      if (t.checked && !arr.includes(t.value)) arr.push(t.value);
      else if (!t.checked) getActiveView().filters[key] = arr.filter((x) => x !== t.value);
      saveAll(true);
      renderWorkspace();
      return;
    }
    if (t.matches('[data-cu-card-field]')) {
      getActiveView().cardFields[t.dataset.cuCardField] = t.checked;
      saveAll(true);
      renderWorkspace();
      return;
    }
    if (t.matches('[data-cu-toggle-widget]')) {
      const cfg = ensureConfig();
      const k = scopeKey(rt.scope);
      const list = ensureScopeWidgets(rt.scope);
      const id = t.dataset.cuToggleWidget;
      if (t.checked && !list.some((w) => w.id === id)) {
        const def = WIDGET_CATALOG.find((x) => x.id === id);
        list.push({ id, wide: Boolean(def && def.wide) });
      } else if (!t.checked) {
        cfg.widgetsByScope[k] = list.filter((w) => w.id !== id);
      }
      saveAll(true);
      renderWorkspace();
      return;
    }
    if (t.matches('[data-cu-toggle-tag]')) {
      const task = (srv.devTasks || []).find((x) => x.id === t.dataset.cuTaskId);
      if (task) {
        task.tags = task.tags || [];
        const tg = t.dataset.cuToggleTag;
        if (t.checked && !task.tags.includes(tg)) task.tags.push(tg);
        else if (!t.checked) task.tags = task.tags.filter((x) => x !== tg);
        saveAll();
        renderWorkspace();
        if (rt.modal && rt.modal.kind === 'task') renderModal();
      }
      return;
    }
    if (t.matches('[data-cu-due-input]')) {
      const task = (srv.devTasks || []).find((x) => x.id === t.dataset.cuDueInput);
      if (task) { task.dueDate = t.value; closePopover(); saveAll(); renderWorkspace(); if (rt.modal && rt.modal.kind === 'task') renderModal(); }
      return;
    }
    if (t.matches('[data-cu-toggle-sub]')) {
      const task = (srv.devTasks || []).find((x) => x.id === t.dataset.cuParent);
      if (task) {
        const sub = (task.subtasks || []).find((s) => s.id === t.dataset.cuToggleSub);
        if (sub) sub.done = t.checked;
        if (task.subtasks.length && task.subtasks.every((s) => s.done) && task.status === 'in_progress') {
          if (ensureConfig().automations.some((a) => a.id === 'auto_2' && a.enabled)) {
            toast(`Все подзадачи ${task.code} готовы — можно отправить на ревью`, 'info');
          }
        }
        saveAll();
        renderWorkspace();
        if (rt.modal && rt.modal.kind === 'task') renderModal();
      }
      return;
    }
    if (t.matches('[data-cu-toggle-chk]')) {
      const task = (srv.devTasks || []).find((x) => x.id === t.dataset.cuTaskId);
      if (task && task.checklists && task.checklists[Number(t.dataset.cuToggleChk)]) {
        task.checklists[Number(t.dataset.cuToggleChk)].done = t.checked;
        saveAll();
        renderModal();
      }
      return;
    }
    if (t.matches('[data-cu-col-wip]')) {
      const bucket = getEditableStatusesBucket(rt.scope);
      const st = bucket.find((s) => s.id === t.dataset.cuColWip);
      if (st) {
        const num = Math.max(0, Math.min(99, parseInt(t.value, 10) || 0));
        st.wipLimit = num;
        saveAll();
        renderWorkspace();
      }
      return;
    }
    if (t.matches('[data-cu-select-task]')) {
      const id = t.dataset.cuSelectTask;
      if (t.checked) rt.selectedTaskIds.add(id); else rt.selectedTaskIds.delete(id);
      rt.lastSelectedTaskId = id;
      renderWorkspace();
      return;
    }
    if (t.matches('[data-cu-select-all]')) {
      const vis = getVisibleTasks(rt.scope, getActiveView());
      if (t.checked) vis.forEach((x) => rt.selectedTaskIds.add(x.id));
      else rt.selectedTaskIds.clear();
      renderWorkspace();
      return;
    }
    if (t.matches('[data-cu-cf-task]')) {
      const task = (srv.devTasks || []).find((x) => x.id === t.dataset.cuCfTask);
      if (task) {
        task.customFields = task.customFields || {};
        task.customFields[t.dataset.cuCfId] = t.value;
        saveAll();
      }
      return;
    }
    if (t.matches('[data-cu-tm-status]')) {
      const task = (srv.devTasks || []).find((x) => x.id === t.dataset.cuTmStatus);
      if (task && task.status !== t.value) {
        task.status = t.value;
        emitInboxEvent({
          type: t.value === 'ai_review' ? 'ai_review' : 'status_change',
          taskId: task.id,
          nextStatus: t.value,
          text: `Статус ${task.code} изменён на «${getStatusMeta(t.value, rt.scope).title}».`
        });
        saveAll();
        renderWorkspace();
        renderModal();
      }
      return;
    }
    if (t.matches('[data-cu-tm-move]')) {
      const task = (srv.devTasks || []).find((x) => x.id === t.dataset.cuTmMove);
      const info = findListInfo(t.value);
      if (task && info) {
        task.listId = info.list.id; task.branchId = info.list.id; task.spaceId = info.space.id;
        saveAll(); renderWorkspace();
        toast(`Перенесено в «${info.list.name}»`, 'success');
      }
      return;
    }
    if (t.matches('[data-cu-tm-date]')) {
      const task = (srv.devTasks || []).find((x) => x.id === t.dataset.cuTaskId);
      if (task) { task[t.dataset.cuTmDate] = t.value; saveAll(); renderWorkspace(); }
      return;
    }
    if (t.matches('[data-cu-toggle-auto]')) {
      const auto = ensureConfig().automations.find((a) => a.id === t.dataset.cuToggleAuto);
      if (auto) { auto.enabled = t.checked; saveAll(true); }
      return;
    }
    if (t.matches('[data-cu-st-rename]')) {
      const bucket = getEditableStatusesBucket(rt.scope);
      if (bucket[Number(t.dataset.cuStRename)] && t.value.trim()) {
        bucket[Number(t.dataset.cuStRename)].title = t.value.trim();
        saveAll(); renderWorkspace();
      }
      return;
    }
    if (t.matches('[data-cu-st-cat]')) {
      const bucket = getEditableStatusesBucket(rt.scope);
      if (bucket[Number(t.dataset.cuStCat)]) {
        bucket[Number(t.dataset.cuStCat)].category = t.value;
        saveAll(); renderWorkspace();
      }
      return;
    }
    if (t.matches('#cut-tm-title')) {
      const task = (srv.devTasks || []).find((x) => x.id === t.dataset.cuTmTask);
      if (task && t.value.trim()) { task.title = t.value.trim(); saveAll(); renderWorkspace(); }
      return;
    }
    if (t.matches('#cut-tm-desc')) {
      const task = (srv.devTasks || []).find((x) => x.id === t.dataset.cuTmTask);
      if (task) { task.description = t.value; saveAll(); }
      return;
    }
  }

  function onInput(e) {
    const t = e.target;
    if (window.LaconioTasksDocs && window.LaconioTasksDocs.handleInput(e, docsApi())) {
      return;
    }
    if (t.id === 'cut-tm-title' || t.id === 'cut-tm-desc') {
      autoGrowTextarea(t);
      return;
    }
    if (t.id === 'cut-sb-search-input') {
      rt.sidebarSearch = t.value;
      const start = t.selectionStart;
      const end = t.selectionEnd;
      if (rt.searchDebounceTimer) clearTimeout(rt.searchDebounceTimer);
      rt.searchDebounceTimer = setTimeout(() => {
        rt.searchDebounceTimer = null;
        renderWorkspace();
        const inp = document.getElementById('cut-sb-search-input');
        if (inp) { inp.focus(); try { inp.setSelectionRange(start, end); } catch (_) {} }
      }, 110);
      return;
    }
    if (t.id === 'cut-view-search') {
      getActiveView().searchQuery = t.value;
      const start = t.selectionStart;
      const end = t.selectionEnd;
      if (rt.searchDebounceTimer) clearTimeout(rt.searchDebounceTimer);
      rt.searchDebounceTimer = setTimeout(() => {
        rt.searchDebounceTimer = null;
        renderWorkspace();
        const inp = document.getElementById('cut-view-search');
        if (inp) { inp.focus(); try { inp.setSelectionRange(start, end); } catch (_) {} }
      }, 110);
      return;
    }
    if (t.id === 'cut-scope-notes') {
      ensureConfig().notesByScope[scopeKey(rt.scope)] = t.value;
      saveAll(true);
      return;
    }
  }

  function onSubmit(e) {
    const form = e.target;
    if (!form) return;

    if (window.LaconioTasksDocs && window.LaconioTasksDocs.handleSubmit(e, docsApi())) {
      return;
    }

    if (form.id === 'cut-cal-add-form') {
      e.preventDefault();
      const dateIso = form.dataset.cuCalDate || todayIso();
      const inp = document.getElementById('cut-cal-add-input');
      const title = inp ? inp.value.trim() : '';
      if (!title) return;
      createTask({ title, dueDate: dateIso });
      closePopover();
      renderWorkspace();
      return;
    }

    if (form.matches('[data-cu-inline-create]')) {
      e.preventDefault();
      const colKey = form.dataset.cuInlineCreate;
      const pos = form.dataset.cuInlinePos || rt.inlineComposerPos || 'bottom';
      const inp = form.querySelector('input[type="text"]');
      const title = inp ? inp.value.trim() : '';
      if (!title) return;
      const view = getActiveView();
      const payload = { title, prepend: pos === 'top' };
      if (view.groupBy === 'status') payload.status = colKey;
      else if (view.groupBy === 'priority' && colKey !== 'none') payload.priority = colKey;
      else if (view.groupBy === 'assignee' && colKey !== '__unassigned') payload.assigneeId = colKey;
      else if (view.groupBy === 'list') payload.listId = colKey;
      else if (view.groupBy === 'tag' && colKey !== '__notag') payload.tags = [colKey];
      else if (view.groupBy === 'dueDate') {
        const t = todayIso();
        if (colKey === 'overdue') payload.dueDate = addDaysIso(t, -1);
        else if (colKey === 'today') payload.dueDate = t;
        else if (colKey === 'tomorrow') payload.dueDate = addDaysIso(t, 1);
        else if (colKey === 'week') payload.dueDate = addDaysIso(t, 3);
        else if (colKey === 'later') payload.dueDate = addDaysIso(t, 10);
      }
      createTask(payload);
      // Keep serial inline composer open and focused for rapid multi-task entry
      rt.inlineComposerCol = colKey;
      rt.inlineComposerPos = pos;
      renderWorkspace();
      requestAnimationFrame(() => {
        const nextInp = document.getElementById('cut-inline-task-input');
        if (nextInp) { nextInp.value = ''; nextInp.focus(); }
      });
      return;
    }
    if (form.id === 'cut-add-group-form') {
      e.preventDefault();
      const name = (document.getElementById('cut-new-group-name') || {}).value || '';
      const color = (document.getElementById('cut-new-group-color') || {}).value || '#5f55ee';
      if (!name.trim()) return;
      const bucket = getEditableStatusesBucket(rt.scope);
      bucket.push({ id: `st_${Date.now().toString(36)}`, title: name.trim(), color, category: 'active' });
      rt.addGroupOpen = false;
      saveAll();
      renderWorkspace();
      toast(`Статус «${name.trim()}» добавлен`, 'success');
      return;
    }
    if (form.matches('[data-cu-add-sub-form]')) {
      e.preventDefault();
      const task = (getSrv().devTasks || []).find((x) => x.id === form.dataset.cuAddSubForm);
      const inp = form.querySelector('input');
      if (task && inp && inp.value.trim()) {
        task.subtasks = task.subtasks || [];
        task.subtasks.push({ id: `st-${Date.now()}`, code: `${task.code}.${task.subtasks.length + 1}`, title: inp.value.trim(), done: false });
        saveAll();
        renderWorkspace();
        if (rt.modal && rt.modal.kind === 'task') renderModal();
      }
      return;
    }
    if (form.matches('[data-cu-add-chk-form]')) {
      e.preventDefault();
      const task = (getSrv().devTasks || []).find((x) => x.id === form.dataset.cuAddChkForm);
      const inp = form.querySelector('input');
      if (task && inp && inp.value.trim()) {
        task.checklists = task.checklists || [];
        task.checklists.push({ text: inp.value.trim(), done: false });
        saveAll();
        renderModal();
      }
      return;
    }
    if (form.matches('[data-cu-comment-form]')) {
      e.preventDefault();
      const task = (getSrv().devTasks || []).find((x) => x.id === form.dataset.cuCommentForm);
      const ta = form.querySelector('textarea');
      if (task && ta && ta.value.trim()) {
        const me = getCurrentUser();
        const commentText = ta.value.trim();
        task.comments = task.comments || [];
        task.comments.push({ authorId: me.id, time: 'Только что', text: commentText });
        emitInboxEvent({
          type: 'task_comment',
          taskId: task.id,
          text: commentText
        });
        saveAll();
        renderWorkspace();
        renderModal();
      }
      return;
    }
    if (form.id === 'cut-space-form') {
      e.preventDefault();
      const srv = getSrv();
      const name = (document.getElementById('cut-sp-name').value || '').trim();
      const desc = (document.getElementById('cut-sp-desc').value || '').trim();
      const color = document.getElementById('cut-sp-color').value || '#5f55ee';
      const isPrivate = document.getElementById('cut-sp-private').checked;
      if (!name) return;
      const existing = rt.modal.payload.spaceId ? findSpace(rt.modal.payload.spaceId) : null;
      if (existing) {
        existing.name = name;
        existing.shortLetter = name[0].toUpperCase();
        existing.description = desc;
        existing.color = color;
        existing.isPrivate = isPrivate;
        closeModal();
        saveAll();
        renderWorkspace();
        toast('Пространство обновлено', 'success');
      } else {
        const tplEl = document.getElementById('cut-sp-template');
        const tplKey = tplEl ? tplEl.value : 'default';
        const spId = `sp-${Date.now().toString(36)}`;
        const listId = `list-${Date.now().toString(36)}`;
        srv.spaces.push({
          id: spId,
          name,
          shortLetter: name[0].toUpperCase(),
          color,
          isPrivate,
          description: desc,
          permissions: { owner: 'edit', partner: isPrivate ? 'none' : 'view', coder: 'edit', designer: 'view', moderator: 'none' },
          userOverrides: [],
          lists: [{ id: listId, name: 'Список задач', type: 'dev-board', icon: 'list', description: '', permissions: { owner: 'edit', partner: 'view', coder: 'edit', designer: 'view', moderator: 'none' }, userOverrides: [] }],
          folders: []
        });
        ensureConfig().statusesByScope[`space:${spId}`] = JSON.parse(JSON.stringify(STATUS_TEMPLATES[tplKey] || DEFAULT_STATUSES));
        closeModal();
        saveAll();
        navigateToScope({ kind: 'space', spaceId: spId });
        toast(`Пространство «${name}» создано`, 'success');
      }
      return;
    }
    if (form.id === 'cut-folder-form') {
      e.preventDefault();
      const sp = findSpace(rt.modal.payload.spaceId);
      const name = (document.getElementById('cut-fl-name').value || '').trim();
      const initList = document.getElementById('cut-fl-init-list').checked;
      if (!sp || !name) return;
      const flId = `fl-${Date.now().toString(36)}`;
      const lists = initList ? [{ id: `list-${Date.now().toString(36)}`, name: 'Задачи', type: 'dev-board', icon: 'list', permissions: { owner: 'edit', partner: 'view', coder: 'edit', designer: 'view', moderator: 'none' }, userOverrides: [] }] : [];
      sp.folders = sp.folders || [];
      sp.folders.push({ id: flId, name, permissions: { owner: 'edit', partner: 'view', coder: 'edit', designer: 'view', moderator: 'none' }, userOverrides: [], lists });
      closeModal();
      saveAll();
      navigateToScope({ kind: 'folder', spaceId: sp.id, folderId: flId });
      toast(`Папка «${name}» создана`, 'success');
      return;
    }
    if (form.id === 'cut-list-form') {
      e.preventDefault();
      const sp = findSpace(rt.modal.payload.spaceId);
      const fl = rt.modal.payload.folderId ? findFolder(sp.id, rt.modal.payload.folderId) : null;
      const typeEl = document.getElementById('cut-ls-type');
      const brType = (typeEl && typeEl.value) || rt.modal.payload.type || 'dev-board';
      const name = (document.getElementById('cut-ls-name').value || '').trim();
      const desc = (document.getElementById('cut-ls-desc').value || '').trim();
      const isPrivate = document.getElementById('cut-ls-private').checked;
      if (!sp || !name) return;

      let created = null;
      if (rt.ctx && typeof rt.ctx.createSpaceBranch === 'function') {
        created = rt.ctx.createSpaceBranch({
          spaceId: sp.id,
          folderId: fl ? fl.id : null,
          name,
          type: brType,
          description: desc,
          isPrivate
        });
      }
      if (!created) {
        const iconMap = { 'dev-board': 'list', chat: 'message', kb: 'book', 'ai-board': 'sparkles' };
        created = {
          id: `${brType === 'chat' ? 'ch' : brType === 'kb' ? 'kb' : brType === 'ai-board' ? 'ai' : 'list'}-${Date.now().toString(36)}`,
          name,
          type: brType,
          icon: iconMap[brType] || 'list',
          description: desc,
          isPrivate,
          permissions: { owner: 'edit', partner: 'view', coder: 'edit', designer: 'view', moderator: 'none' },
          userOverrides: []
        };
        if (fl) getFolderLists(fl).push(created);
        else { sp.lists = sp.lists || []; sp.lists.push(created); }
      }

      closeModal();
      saveAll();
      if (brType === 'dev-board') {
        navigateToScope({ kind: 'list', spaceId: sp.id, folderId: fl ? fl.id : null, listId: created.id });
        toast(`Список «${name}» создан`, 'success');
      } else {
        renderWorkspace();
        const labelMap = { chat: 'Текстовый канал', kb: 'Раздел БЗ', 'ai-board': 'AI-доска' };
        toast(`${labelMap[brType] || 'Канал'} «${name}» создан`, 'success');
      }
      return;
    }
    if (form.id === 'cut-add-auto-form') {
      e.preventDefault();
      const val = (document.getElementById('cut-auto-name').value || '').trim();
      if (!val) return;
      ensureConfig().automations.push({ id: `auto_${Date.now()}`, name: val, trigger: 'Пользовательское правило', action: 'Выполнить автоматически', enabled: true });
      saveAll(true);
      renderModal();
      return;
    }
    if (form.id === 'cut-add-cf-form') {
      e.preventDefault();
      const name = (document.getElementById('cut-cf-name').value || '').trim();
      const type = document.getElementById('cut-cf-type').value;
      if (!name) return;
      ensureConfig().customFields.push({ id: `cf_${Date.now().toString(36)}`, name, type });
      saveAll();
      renderWorkspace();
      renderModal();
      return;
    }
  }

  function onKeydown(e) {
    if (!rt.mounted && !rt.modal) return;

    // Ctrl+Enter / Cmd+Enter inside task modal comment box submits comment
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target && e.target.closest && e.target.closest('[data-cu-comment-form]')) {
      e.preventDefault();
      const form = e.target.closest('[data-cu-comment-form]');
      if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      return;
    }

    // Inline rename Enter / Escape
    if (e.target && e.target.id === 'cut-inline-rename-input') {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitInlineRename(e.target, false);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        commitInlineRename(e.target, true);
        return;
      }
    }

    if (e.key === 'Enter' && e.target && e.target.id === 'cut-new-tag-input') {
      e.preventDefault();
      const tg = e.target.value.trim().replace(/^#/, '').toLowerCase();
      const task = (getSrv().devTasks || []).find((x) => x.id === e.target.dataset.cuTagTask);
      if (task && tg) {
        task.tags = task.tags || [];
        if (!task.tags.includes(tg)) task.tags.push(tg);
        saveAll();
        renderWorkspace();
        if (rt.modal && rt.modal.kind === 'task') renderModal();
        const pop = document.getElementById('cut-popover-el');
        if (pop) pop.innerHTML = buildPopoverHtml('task-tags', { taskId: task.id });
      }
      return;
    }

    // Global Escape cascade
    if (e.key === 'Escape') {
      if (window.LaconioTasksDnD && typeof window.LaconioTasksDnD.isDragging === 'function' && window.LaconioTasksDnD.isDragging()) {
        return;
      }
      if (rt.ctxMenu) { closeContextMenu(); return; }
      if (rt.popover) { closePopover(); return; }
      if (rt.modal) { closeModal(); return; }
      if (window.LaconioTasksDocs && window.LaconioTasksDocs.handleKeydown(e)) { renderWorkspace(); return; }
      if (rt.inlineRename) { rt.inlineRename = null; renderWorkspace(); return; }
      if (rt.inlineComposerCol || rt.addGroupOpen || rt.editingCardTitleId) {
        rt.inlineComposerCol = null; rt.addGroupOpen = false; rt.editingCardTitleId = null;
        renderWorkspace();
        return;
      }
      if (rt.selectedTaskIds.size > 0) {
        rt.selectedTaskIds.clear();
        renderWorkspace();
      }
      return;
    }

    const isEditableTarget = Boolean(
      e.target && e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]')
    );

    // Ctrl+Z / Cmd+Z Undo (when not typing in an input)
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 'z' || e.key === 'Z' || e.key === 'я' || e.key === 'Я')) {
      if (!isEditableTarget && rt.undoStack.length > 0) {
        e.preventDefault();
        performUndo();
      }
      return;
    }

    if (isEditableTarget || rt.modal || !rt.mounted) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    // Keyboard shortcuts: c (quick add), / (focus search), 1-6 (switch view)
    if (e.key === 'c' || e.key === 'C' || e.key === 'с' || e.key === 'С') {
      if (!canEditCurrent()) return;
      e.preventDefault();
      if (rt.ctx && rt.ctx.openNewTaskModal) {
        rt.ctx.openNewTaskModal('backlog', { scope: rt.scope });
      } else {
        rt.inlineComposerCol = (getStatusesForScope(rt.scope)[0] || {}).id || 'backlog';
        rt.inlineComposerPos = 'top';
        renderWorkspace();
      }
      return;
    }
    if (e.key === '/') {
      const searchInp = document.getElementById('cut-view-search') || document.getElementById('cut-sb-search-input');
      if (searchInp) {
        e.preventDefault();
        searchInp.focus();
        try { searchInp.select(); } catch (_) {}
      }
      return;
    }
    if (/^[1-6]$/.test(e.key)) {
      const idx = Number(e.key) - 1;
      const rawViews = ensureScopeViews(rt.scope);
      const orderedViews = rawViews.filter((v) => v.pinned).concat(rawViews.filter((v) => !v.pinned));
      if (orderedViews[idx]) {
        e.preventDefault();
        ensureConfig().activeViewByScope[scopeKey(rt.scope)] = orderedViews[idx].id;
        saveAll(true);
        renderWorkspace();
      }
    }
  }

  function onBlur(e) {
    if (e.target && e.target.id === 'cut-inline-rename-input') {
      commitInlineRename(e.target, false);
    }
  }

  function attachListeners() {
    if (rt.listenersAttached) return;
    document.addEventListener('pointerdown', onPointerDownCapture, true);
    document.addEventListener('click', onClick);
    document.addEventListener('dblclick', onDblClick);
    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('scroll', onScrollCapture, true);
    document.addEventListener('change', onChange);
    document.addEventListener('input', onInput);
    document.addEventListener('submit', onSubmit);
    document.addEventListener('keydown', onKeydown);
    document.addEventListener('blur', onBlur, true);
    rt.listenersAttached = true;
  }

  function detachListeners() {
    if (!rt.listenersAttached) return;
    document.removeEventListener('pointerdown', onPointerDownCapture, true);
    document.removeEventListener('click', onClick);
    document.removeEventListener('dblclick', onDblClick);
    document.removeEventListener('contextmenu', onContextMenu);
    document.removeEventListener('scroll', onScrollCapture, true);
    document.removeEventListener('change', onChange);
    document.removeEventListener('input', onInput);
    document.removeEventListener('submit', onSubmit);
    document.removeEventListener('keydown', onKeydown);
    document.removeEventListener('blur', onBlur, true);
    rt.listenersAttached = false;
  }

  // =========================================================================
  // Public API
  // =========================================================================

  function render(container, ctx, scope) {
    if (!container) return;
    rt.container = container;
    rt.ctx = ctx || rt.ctx;
    rt.mounted = true;
    ensureConfig();
    if (scope) {
      rt.scope = normalizeScope(scope);
    } else {
      const backup = readBackup()[getSrv().id];
      if (backup && backup.lastScope) rt.scope = normalizeScope(backup.lastScope);
    }
    attachListeners();
    renderWorkspace();
  }

  function destroy() {
    closePopover();
    closeContextMenu();
    closeModal();
    hideUndoToast();
    if (rt.searchDebounceTimer) { clearTimeout(rt.searchDebounceTimer); rt.searchDebounceTimer = null; }
    if (rt.openTaskClickTimer) { clearTimeout(rt.openTaskClickTimer); rt.openTaskClickTimer = null; }
    if (rt.navDblClickTimer) { clearTimeout(rt.navDblClickTimer); rt.navDblClickTimer = null; }
    if (window.LaconioTasksDnD && typeof window.LaconioTasksDnD.destroy === 'function') {
      window.LaconioTasksDnD.destroy();
    }
    rt.dndBoundRoot = null;
    rt.mounted = false;
    rt.container = null;
    if (rt.timer.interval) { clearInterval(rt.timer.interval); rt.timer.interval = null; }
    detachListeners();
  }

  function openTaskModal(taskId, ctx) {
    if (ctx) rt.ctx = ctx;
    ensureConfig();
    attachListeners();
    openModal('task', { taskId });
  }

  function setViewType(type) {
    if (!rt.mounted) return;
    const views = ensureScopeViews(rt.scope);
    const found = views.find((v) => v.type === type);
    if (found) {
      ensureConfig().activeViewByScope[scopeKey(rt.scope)] = found.id;
    } else {
      const vw = makeDefaultView(type);
      views.push(vw);
      ensureConfig().activeViewByScope[scopeKey(rt.scope)] = vw.id;
    }
    saveAll(true);
    renderWorkspace();
  }

  function toggleSidebar() {
    rt.sidebarCollapsed = !rt.sidebarCollapsed;
    saveAll(true);
    if (rt.mounted) renderWorkspace();
  }

  window.LaconioClickUpTasks = {
    render,
    destroy,
    openTaskModal,
    setViewType,
    toggleSidebar,
    getState: () => ({ scope: rt.scope, mounted: rt.mounted, sidebarCollapsed: rt.sidebarCollapsed })
  };
})();
