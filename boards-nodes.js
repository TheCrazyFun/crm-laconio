/* ==========================================================================
   Laconio Hub — Unified Boards & Relations Engine (Nodes, CRM Elements, SVG Charts, Auto-Layout)
   File: boards-nodes.js (Classic Browser IIFE — no ES module import/export)

   Attaches window.LaconioBoardsCore.Nodes:
   - NODE_TYPES, PERSON_PRESETS, PERSON_FIELDS, SHAPE_VARIANTS, CHART_TYPES,
     REPORT_SOURCES, IMAGE_MASKS, BLEND_MODES, ACCENT_PALETTE
   - createNode(type, overrides, ctx)
   - createPersonNode(userOrId, overrides, ctx)
   - createReportNode(source, chartType, overrides, ctx)
   - createTaskNode(taskOrId, overrides, ctx)
   - createTicketNode(ticketOrId, overrides, ctx)
   - createSpaceNode(spaceOrId, overrides, ctx)
   - reassignPersonNode(node, newUserId, ctx)
   - getCrmUsers(ctx), getFinanceSummary(ctx), getTicketsSummary(ctx),
     getTasksSummary(ctx), getServerSummary(ctx)
   - syncNodeLiveData(node, ctx), syncBoardLiveNodes(board, ctx)
   - getCrmCatalog(ctx, query)
   - buildImageFilterCss(node)
   - renderChartSvg(node, opts)
   - renderNodeInnerHtml(node, ctx, opts)
   - handleNodeAction(action, node, ctx, extra)
   - applyAutoLayout(nodes, edges, mode, opts)
   - alignNodes(nodes, selectedIds, alignment)
   ========================================================================== */

(function (global) {
  'use strict';

  var Core = (global.LaconioBoardsCore = global.LaconioBoardsCore || {});
  var U = Core.Utils || {
    uid: function (p) { return (p || 'n') + '_' + Math.random().toString(36).slice(2, 9); },
    deepClone: function (o) { return JSON.parse(JSON.stringify(o)); },
    escHtml: function (s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    },
    clamp: function (v, lo, hi) { return Math.min(hi, Math.max(lo, Number(v) || 0)); },
    formatNum: function (n) { return Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '); },
    formatMoney: function (n) { return Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽'; }
  };

  // =========================================================================
  // 1. Metadata & Constants
  // =========================================================================

  var ACCENT_PALETTE = [
    '#5f55ee', '#7b68ee', '#3b82f6', '#06b6d4', '#10b981',
    '#f59e0b', '#ec4899', '#ef4444', '#8b5cf6', '#64748b'
  ];

  var NODE_TYPES = {
    person:    { type: 'person',    label: 'Сотрудник CRM',     w: 272, h: 152, category: 'crm',    minW: 190, minH: 64 },
    report:    { type: 'report',    label: 'Отчёт CRM (KPI)',   w: 310, h: 256, category: 'crm',    minW: 240, minH: 180 },
    chart:     { type: 'chart',     label: 'График CRM',        w: 344, h: 256, category: 'crm',    minW: 250, minH: 190 },
    task:      { type: 'task',      label: 'Задача CRM',        w: 276, h: 156, category: 'crm',    minW: 210, minH: 110 },
    ticket:    { type: 'ticket',    label: 'Тикет поддержки',   w: 276, h: 148, category: 'crm',    minW: 210, minH: 110 },
    space:     { type: 'space',     label: 'Пространство CRM',  w: 268, h: 118, category: 'crm',    minW: 200, minH: 88 },
    shape:     { type: 'shape',     label: 'Фигура',            w: 190, h: 86,  category: 'basic',  minW: 64,  minH: 44 },
    sticky:    { type: 'sticky',    label: 'Стикер',            w: 230, h: 156, category: 'basic',  minW: 140, minH: 100 },
    text:      { type: 'text',      label: 'Текст',             w: 240, h: 58,  category: 'basic',  minW: 80,  minH: 32 },
    frame:     { type: 'frame',     label: 'Секция / Фрейм',    w: 480, h: 320, category: 'basic',  minW: 200, minH: 140 },
    image:     { type: 'image',     label: 'Изображение',       w: 320, h: 220, category: 'media',  minW: 80,  minH: 60 },
    file:      { type: 'file',      label: 'Файл / Вложение',   w: 270, h: 116, category: 'media',  minW: 200, minH: 86 },
    table:     { type: 'table',     label: 'Таблица',           w: 340, h: 196, category: 'widget', minW: 220, minH: 120 },
    checklist: { type: 'checklist', label: 'Чек-лист',          w: 250, h: 185, category: 'widget', minW: 180, minH: 110 }
  };

  var PERSON_PRESETS = [
    { id: 'compact',  label: 'Бейдж',        w: 224, h: 74,  desc: 'Компактный бейдж для плотных схем' },
    { id: 'standard', label: 'Карточка',     w: 272, h: 152, desc: 'Сбалансированная карточка ClickUp' },
    { id: 'dossier',  label: 'Досье',        w: 306, h: 220, desc: 'Расширенная карточка с KPI, тегами и заметкой' },
    { id: 'org',      label: 'Оргструктура', w: 276, h: 164, desc: 'Узел иерархии с акцентной цветной шапкой' },
    { id: 'glass',    label: 'Стекло',       w: 282, h: 166, desc: 'Стеклянная акцентная карточка' }
  ];

  var PERSON_FIELDS = [
    { id: 'avatar',     label: 'Аватар' },
    { id: 'role',       label: 'Роль CRM' },
    { id: 'status',     label: 'Статус онлайн' },
    { id: 'department', label: 'Отдел / Команда' },
    { id: 'kpi',        label: 'KPI / Метрика' },
    { id: 'tags',       label: 'Теги' },
    { id: 'note',       label: 'Заметка' },
    { id: 'handle',     label: '@логин' }
  ];

  var SHAPE_VARIANTS = [
    { id: 'rect',          label: 'Прямоугольник' },
    { id: 'rounded',       label: 'Скруглённый' },
    { id: 'pill',          label: 'Капсула' },
    { id: 'diamond',       label: 'Ромб (условие)' },
    { id: 'circle',        label: 'Круг / Овал' },
    { id: 'hexagon',       label: 'Шестиугольник' },
    { id: 'database',      label: 'База данных' },
    { id: 'parallelogram', label: 'Ввод / Вывод' }
  ];

  var CHART_TYPES = [
    { id: 'bar',      label: 'Столбцы' },
    { id: 'line',     label: 'Линия / Площадь' },
    { id: 'donut',    label: 'Кольцевая' },
    { id: 'kpi',      label: 'KPI Карточка' },
    { id: 'progress', label: 'Прогресс-бары' }
  ];

  var REPORT_SOURCES = [
    { id: 'finance', label: 'Финансы CRM' },
    { id: 'tickets', label: 'Тикеты поддержки' },
    { id: 'tasks',   label: 'Задачи спринта' },
    { id: 'server',  label: 'Телеметрия сервера' },
    { id: 'custom',  label: 'Свои данные' }
  ];

  var IMAGE_MASKS = [
    { id: 'none',    label: 'Без маски' },
    { id: 'rounded', label: 'Скругление' },
    { id: 'circle',  label: 'Круг' },
    { id: 'diamond', label: 'Ромб' }
  ];

  var BLEND_MODES = [
    { id: 'normal',   label: 'Обычный' },
    { id: 'multiply', label: 'Умножение' },
    { id: 'screen',   label: 'Экран' },
    { id: 'overlay',  label: 'Перекрытие' }
  ];

  var STATUS_LABELS = {
    online:  { label: 'В сети',     color: '#22c55e' },
    busy:    { label: 'Занят',      color: '#ef4444' },
    idle:    { label: 'Отошёл',     color: '#f59e0b' },
    offline: { label: 'Не в сети',  color: '#64748b' }
  };

  var TASK_STATUS_META = {
    backlog:     { label: 'Бэклог',      color: '#64748b' },
    in_progress: { label: 'В работе',    color: '#3b82f6' },
    ai_review:   { label: 'AI Review',   color: '#7b68ee' },
    done:        { label: 'Готово',      color: '#16a34a' }
  };

  var PRIORITY_META = {
    critical: { label: 'Критичный', color: '#ef4444' },
    urgent:   { label: 'Срочный',   color: '#ef4444' },
    high:     { label: 'Высокий',   color: '#f59e0b' },
    medium:   { label: 'Средний',   color: '#3b82f6' },
    low:      { label: 'Низкий',    color: '#64748b' }
  };

  // =========================================================================
  // 2. Live CRM Data Resolvers (Finance, Tickets, Tasks, Server, Users)
  // =========================================================================

  function getCrmUsers(ctx) {
    var rawUsers = (ctx && Array.isArray(ctx.users) && ctx.users.length)
      ? ctx.users
      : (ctx && Array.isArray(ctx.members) && ctx.members.length)
        ? ctx.members
        : (global.ORGANIZER_DATA && Array.isArray(global.ORGANIZER_DATA.users) ? global.ORGANIZER_DATA.users : null);

    var rawRoles = (ctx && Array.isArray(ctx.roles) && ctx.roles.length)
      ? ctx.roles
      : (global.ORGANIZER_DATA && Array.isArray(global.ORGANIZER_DATA.roles) ? global.ORGANIZER_DATA.roles : []);

    var roleMap = {};
    rawRoles.forEach(function (r) { roleMap[r.id] = r; });

    if (rawUsers && rawUsers.length) {
      return rawUsers.map(function (u) {
        var r = roleMap[u.roleId] || {};
        return {
          id: u.id,
          name: u.name || 'Сотрудник',
          username: u.username || u.id,
          initials: u.initials || (u.name || '??').slice(0, 2).toUpperCase(),
          roleId: u.roleId || 'member',
          roleName: r.name || u.roleId || 'Участник',
          roleBadge: r.badge || (u.isAI ? 'AI' : 'TEAM'),
          roleColor: r.color || u.avatarColor || '#7b68ee',
          status: u.status || 'online',
          title: u.title || r.name || 'Сотрудник CRM',
          isAI: !!u.isAI,
          avatarColor: u.avatarColor || r.color || '#7b68ee',
          avatarUrl: u.avatarUrl || u.avatar || null
        };
      });
    }

    return [
      { id: 'u-alexey', name: 'Алексей Волков', username: 'username1', initials: 'АВ', roleId: 'owner', roleName: 'Владелец', roleBadge: 'OWNER', roleColor: '#f59e0b', status: 'online', title: 'Основатель и геймдиректор', isAI: false, avatarColor: '#f59e0b' },
      { id: 'u-dmitry', name: 'Дмитрий Соколов', username: 'dmitriy', initials: 'ДС', roleId: 'partner', roleName: 'Партнёр', roleBadge: 'PARTNER', roleColor: '#a855f7', status: 'online', title: 'Сооснователь и куратор экономики', isAI: false, avatarColor: '#a855f7' },
      { id: 'u-ivan', name: 'Иван Морозов', username: 'ivan', initials: 'ИМ', roleId: 'coder', roleName: 'Кодер', roleBadge: 'DEV', roleColor: '#38bdf8', status: 'online', title: 'Ведущий Kotlin/Java-разработчик', isAI: false, avatarColor: '#38bdf8' },
      { id: 'u-sergey', name: 'Сергей Крылов', username: 'username4', initials: 'СК', roleId: 'coder', roleName: 'Кодер', roleBadge: 'DEV', roleColor: '#0ea5e9', status: 'busy', title: 'Разработчик механик и MCP-моста', isAI: false, avatarColor: '#0ea5e9' },
      { id: 'u-alina', name: 'Алина Белова', username: 'username5', initials: 'АБ', roleId: 'designer', roleName: 'Дизайнер', roleBadge: 'DESIGN', roleColor: '#ec4899', status: 'online', title: 'Левел-дизайнер и автор ивентов', isAI: false, avatarColor: '#ec4899' },
      { id: 'u-maksim', name: 'Максим Громов', username: 'maksim', initials: 'МГ', roleId: 'moderator', roleName: 'Модератор', roleBadge: 'MOD', roleColor: '#10b981', status: 'online', title: 'Старший модератор комьюнити', isAI: false, avatarColor: '#10b981' },
      { id: 'u-elena', name: 'Елена Тихонова', username: 'elena', initials: 'ЕТ', roleId: 'moderator', roleName: 'Модератор', roleBadge: 'MOD', roleColor: '#14b8a6', status: 'idle', title: 'Модератор тикетов и ивентов', isAI: false, avatarColor: '#14b8a6' }
    ];
  }

  function getFinanceSummary() {
    // 1. Direct live bridge from window.LaconioFinance.getSummary()
    try {
      if (global.LaconioFinance && typeof global.LaconioFinance.getSummary === 'function') {
        var live = global.LaconioFinance.getSummary();
        if (live && typeof live === 'object') return live;
      }
    } catch (_) {}

    // 2. Fallback: read localStorage ledger directly
    try {
      var raw = global.localStorage ? global.localStorage.getItem('laconio_finance_v1') : null;
      if (raw) {
        var list = JSON.parse(raw);
        if (Array.isArray(list) && list.length) {
          var rev = 0, exp = 0, pend = 0;
          var catMap = {};
          var monthMap = {};
          var monthNames = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
          list.forEach(function (tx) {
            var amt = Number(tx.amountRub != null ? tx.amountRub : tx.amount) || 0;
            if (tx.status === 'pending') pend++;
            if (tx.status === 'refunded') return;
            var d = tx.date ? new Date(tx.date) : new Date();
            var mk = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
            if (!monthMap[mk]) monthMap[mk] = { key: mk, label: monthNames[d.getMonth()] || mk, income: 0, expense: 0 };
            if (tx.type === 'income') {
              rev += amt;
              monthMap[mk].income += amt;
              catMap[tx.category || 'other'] = (catMap[tx.category || 'other'] || 0) + amt;
            } else {
              exp += amt;
              monthMap[mk].expense += amt;
            }
          });
          var monthly = Object.keys(monthMap).sort().slice(-6).map(function (k) { return monthMap[k]; });
          var colors = ['#5f55ee', '#3b82f6', '#10b981', '#f59e0b', '#ec4899'];
          var cats = Object.keys(catMap).map(function (k, i) {
            return { label: k, value: catMap[k], color: colors[i % colors.length] };
          });
          return {
            currency: 'RUB',
            revenue: rev,
            expenses: exp,
            netProfit: rev - exp,
            balance: rev - exp,
            pendingCount: pend,
            monthlySeries: monthly,
            categories: cats,
            updatedAt: new Date().toISOString()
          };
        }
      }
    } catch (_) {}

    // 3. Rich realistic fallback
    return {
      currency: 'RUB',
      revenue: 486400,
      expenses: 194200,
      netProfit: 292200,
      balance: 318500,
      pendingCount: 3,
      monthlySeries: [
        { label: 'Окт', income: 310000, expense: 148000 },
        { label: 'Ноя', income: 356000, expense: 162000 },
        { label: 'Дек', income: 428000, expense: 184000 },
        { label: 'Янв', income: 394000, expense: 171000 },
        { label: 'Фев', income: 449000, expense: 186000 },
        { label: 'Мар', income: 486400, expense: 194200 }
      ],
      categories: [
        { label: 'Подписки', value: 214000, color: '#5f55ee' },
        { label: 'Скины', value: 118400, color: '#3b82f6' },
        { label: 'Кастомизация', value: 68000, color: '#ec4899' },
        { label: 'Доступы', value: 52000, color: '#10b981' },
        { label: 'Валюта', value: 34000, color: '#f59e0b' }
      ],
      updatedAt: new Date().toISOString()
    };
  }

  function getTicketsSummary() {
    // 1. Live bridge
    try {
      if (global.LaconioTickets && typeof global.LaconioTickets.getSummary === 'function') {
        var live = global.LaconioTickets.getSummary();
        if (live && typeof live === 'object') return live;
      }
    } catch (_) {}

    // 2. Fallback: localStorage tickets
    try {
      var raw = global.localStorage ? global.localStorage.getItem('laconio_tickets_v1') : null;
      if (raw) {
        var parsed = JSON.parse(raw);
        var arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed && parsed.tickets) ? parsed.tickets : null);
        if (arr && arr.length) {
          var open = 0, inProg = 0, resolved = 0, urgent = 0;
          var byPlat = { discord: 0, telegram: 0, web: 0 };
          arr.forEach(function (t) {
            if (t.status === 'resolved' || t.status === 'closed') resolved++;
            else if (t.status === 'in_progress') inProg++;
            else open++;
            if (t.priority === 'urgent' || t.priority === 'critical' || t.priority === 'high') urgent++;
            var p = String(t.platform || 'web').toLowerCase();
            if (p.indexOf('disc') >= 0) byPlat.discord++;
            else if (p.indexOf('tele') >= 0 || p === 'tg') byPlat.telegram++;
            else byPlat.web++;
          });
          return {
            total: arr.length,
            open: open,
            inProgress: inProg,
            resolved: resolved,
            urgent: urgent,
            byPlatform: byPlat,
            recent: arr.slice(0, 6).map(function (t) {
              return {
                id: t.id,
                title: t.title || t.subject || 'Обращение игрока',
                platform: t.platform || 'discord',
                status: t.status || 'open',
                priority: t.priority || 'medium',
                author: t.playerName || t.author || 'Игрок'
              };
            })
          };
        }
      }
    } catch (_) {}

    // 3. Rich realistic fallback
    return {
      total: 42,
      open: 11,
      inProgress: 8,
      resolved: 23,
      urgent: 4,
      byPlatform: { discord: 21, telegram: 14, web: 7 },
      recent: [
        { id: 'TKT-409', title: 'Жалоба на расход титана в Прессе Т2', platform: 'discord', status: 'open', priority: 'urgent', author: 'IronClad_RU' },
        { id: 'TKT-408', title: 'Не выдался Season Pass после оплаты СБП', platform: 'telegram', status: 'in_progress', priority: 'high', author: 'KiraCraft' },
        { id: 'TKT-407', title: 'Вопрос по клановым границам на ивенте', platform: 'discord', status: 'open', priority: 'medium', author: 'NordWolf' },
        { id: 'TKT-406', title: 'Предложение по бочке ферментации', platform: 'web', status: 'resolved', priority: 'low', author: 'Alchemist77' }
      ]
    };
  }

  function getTasksSummary(ctx) {
    var servers = (ctx && ctx.state && Array.isArray(ctx.state.servers) && ctx.state.servers.length)
      ? ctx.state.servers
      : (global.ORGANIZER_DATA && Array.isArray(global.ORGANIZER_DATA.servers) ? global.ORGANIZER_DATA.servers : []);

    var allTasks = [];
    servers.forEach(function (srv) {
      if (srv && Array.isArray(srv.devTasks)) {
        srv.devTasks.forEach(function (t) {
          allTasks.push(Object.assign({}, t, { serverId: srv.id, serverName: srv.shortName || srv.name }));
        });
      }
    });

    if (!allTasks.length) {
      allTasks = [
        { id: 'dev-101', code: 'DEV-101', title: 'Перебалансировать крафт «Усиленного стального каркаса»', status: 'backlog', priority: 'critical', assigneeId: 'u-ivan', tags: ['баланс', 'заводы'] },
        { id: 'dev-102', code: 'DEV-102', title: 'Устранить просадку TPS при >40 Заводах', status: 'in_progress', priority: 'high', assigneeId: 'u-sergey', tags: ['tps', 'mcp'] },
        { id: 'dev-103', code: 'DEV-103', title: 'Спроектировать механику «Пушка» на сплавах', status: 'in_progress', priority: 'medium', assigneeId: 'u-ivan', tags: ['пушка'] },
        { id: 'dev-104', code: 'DEV-104', title: 'Исправить дублирование стаков в Прессе Т2', status: 'ai_review', priority: 'critical', assigneeId: 'u-ivan', tags: ['дюп-фикс'] },
        { id: 'dev-107', code: 'DEV-107', title: 'Добавить API-слот ферментации в CulinaryCore', status: 'ai_review', priority: 'medium', assigneeId: 'u-sergey', tags: ['cooking'] }
      ];
    }

    var counts = { backlog: 0, in_progress: 0, ai_review: 0, done: 0 };
    allTasks.forEach(function (t) {
      var st = t.status || 'backlog';
      counts[st] = (counts[st] || 0) + 1;
    });

    return {
      total: allTasks.length,
      counts: counts,
      tasks: allTasks
    };
  }

  function getServerSummary(ctx) {
    var srv = (ctx && ctx.currentServer)
      || (ctx && ctx.state && Array.isArray(ctx.state.servers) && ctx.state.servers[0])
      || (global.ORGANIZER_DATA && Array.isArray(global.ORGANIZER_DATA.servers) && global.ORGANIZER_DATA.servers[0]);

    var an = srv && srv.serverAnalytics ? srv.serverAnalytics : null;
    if (an) {
      return {
        name: srv.shortName || srv.name || 'Laconio Paxmain',
        tps: an.tpsCurrent,
        mspt: an.msptCurrent,
        online: an.playersOnline,
        maxPlayers: an.playersMax,
        ramUsedGb: an.ramUsedGb,
        ramMaxGb: an.ramMaxGb,
        cpuPercent: an.cpuPercent,
        tickConsumers: an.tickConsumers || [],
        history24h: an.history24h || []
      };
    }
    return {
      name: 'Laconio Paxmain',
      tps: 19.86,
      mspt: 18.4,
      online: 78,
      maxPlayers: 150,
      ramUsedGb: 6.4,
      ramMaxGb: 12.0,
      cpuPercent: 41,
      tickConsumers: [
        { name: 'Factories', mspt: 7.0, sharePercent: 38 },
        { name: 'Paper World', mspt: 4.4, sharePercent: 24 },
        { name: 'CulinaryCore', mspt: 2.6, sharePercent: 14 },
        { name: 'LaconioClans', mspt: 2.0, sharePercent: 11 },
        { name: 'Entities', mspt: 1.7, sharePercent: 9 }
      ],
      history24h: [
        { time: '08:00', online: 38 },
        { time: '12:00', online: 72 },
        { time: '14:00', online: 94 },
        { time: '18:00', online: 82 },
        { time: 'Сейчас', online: 78 }
      ]
    };
  }

  function buildChartDatasetForSource(source, ctx) {
    if (source === 'finance') {
      var f = getFinanceSummary(ctx);
      var series = (f.monthlySeries || []).map(function (m) {
        return { label: m.label, value: Number(m.income) || 0, secondary: Number(m.expense) || 0, color: '#5f55ee' };
      });
      var cats = (f.categories || []).map(function (c, i) {
        return { label: c.label, value: Number(c.value) || 0, color: c.color || ACCENT_PALETTE[i % ACCENT_PALETTE.length] };
      });
      var margin = f.revenue > 0 ? Math.round((f.netProfit / f.revenue) * 100) : 0;
      return {
        source: 'finance',
        sourceLabel: 'Финансы CRM',
        kpiValue: U.formatMoney(f.netProfit, f.currency),
        kpiSub: 'Выручка ' + U.formatMoney(f.revenue, f.currency) + ' • Расходы ' + U.formatMoney(f.expenses, f.currency),
        kpiDelta: (margin >= 0 ? '+' : '') + margin + '% маржа',
        kpiDeltaPositive: margin >= 0,
        kpis: [
          { label: 'Выручка', value: U.formatMoney(f.revenue, f.currency), color: '#10b981' },
          { label: 'Расходы', value: U.formatMoney(f.expenses, f.currency), color: '#ef4444' },
          { label: 'Прибыль', value: U.formatMoney(f.netProfit, f.currency), color: '#5f55ee' }
        ],
        series: series.length ? series : cats,
        donutSeries: cats.length ? cats : series,
        unit: f.currency === 'USD' ? '$' : f.currency === 'EUR' ? '€' : '₽',
        updatedAt: f.updatedAt || new Date().toISOString()
      };
    }

    if (source === 'tickets') {
      var tk = getTicketsSummary(ctx);
      var bp = tk.byPlatform || { discord: 0, telegram: 0, web: 0 };
      var platSeries = [
        { label: 'Discord', value: bp.discord || 0, color: '#5865f2' },
        { label: 'Telegram', value: bp.telegram || 0, color: '#0ea5e9' },
        { label: 'Web', value: bp.web || 0, color: '#10b981' }
      ];
      var statusSeries = [
        { label: 'Открытые', value: tk.open || 0, color: '#f59e0b' },
        { label: 'В работе', value: tk.inProgress || 0, color: '#3b82f6' },
        { label: 'Решённые', value: tk.resolved || 0, color: '#10b981' }
      ];
      return {
        source: 'tickets',
        sourceLabel: 'Тикеты CRM',
        kpiValue: String(tk.open + tk.inProgress) + ' активных',
        kpiSub: 'Всего ' + tk.total + ' • Срочных: ' + tk.urgent,
        kpiDelta: tk.resolved + ' закрыто',
        kpiDeltaPositive: true,
        kpis: [
          { label: 'Открыто', value: String(tk.open), color: '#f59e0b' },
          { label: 'В работе', value: String(tk.inProgress), color: '#3b82f6' },
          { label: 'Решено', value: String(tk.resolved), color: '#10b981' }
        ],
        series: statusSeries,
        donutSeries: platSeries,
        unit: 'шт',
        updatedAt: new Date().toISOString()
      };
    }

    if (source === 'tasks') {
      var ts = getTasksSummary(ctx);
      var c = ts.counts;
      var sList = [
        { label: 'Бэклог', value: c.backlog || 0, color: '#64748b' },
        { label: 'В работе', value: c.in_progress || 0, color: '#3b82f6' },
        { label: 'AI Review', value: c.ai_review || 0, color: '#7b68ee' },
        { label: 'Готово', value: c.done || 0, color: '#10b981' }
      ];
      var pct = ts.total > 0 ? Math.round(((c.done || 0) / ts.total) * 100) : 0;
      return {
        source: 'tasks',
        sourceLabel: 'Задачи CRM',
        kpiValue: ts.total + ' задач',
        kpiSub: 'В работе: ' + (c.in_progress || 0) + ' • AI Review: ' + (c.ai_review || 0),
        kpiDelta: pct + '% готово',
        kpiDeltaPositive: true,
        kpis: [
          { label: 'Бэклог', value: String(c.backlog || 0), color: '#64748b' },
          { label: 'В работе', value: String(c.in_progress || 0), color: '#3b82f6' },
          { label: 'AI Review', value: String(c.ai_review || 0), color: '#7b68ee' }
        ],
        series: sList,
        donutSeries: sList,
        unit: 'зад.',
        updatedAt: new Date().toISOString()
      };
    }

    if (source === 'server') {
      var sv = getServerSummary(ctx);
      var tc = (sv.tickConsumers || []).slice(0, 5).map(function (item, idx) {
        return {
          label: String(item.name || '').split(' ')[0],
          value: Number(item.mspt) || Number(item.sharePercent) || 1,
          color: ACCENT_PALETTE[idx % ACCENT_PALETTE.length]
        };
      });
      return {
        source: 'server',
        sourceLabel: sv.name,
        kpiValue: sv.tps + ' TPS',
        kpiSub: 'Онлайн ' + sv.online + '/' + sv.maxPlayers + ' • MSPT ' + sv.mspt + ' мс',
        kpiDelta: 'RAM ' + sv.ramUsedGb + '/' + sv.ramMaxGb + ' ГБ',
        kpiDeltaPositive: Number(sv.tps) >= 19.0,
        kpis: [
          { label: 'TPS', value: String(sv.tps), color: '#10b981' },
          { label: 'MSPT', value: sv.mspt + 'ms', color: '#f59e0b' },
          { label: 'Онлайн', value: sv.online + '/' + sv.maxPlayers, color: '#3b82f6' }
        ],
        series: tc,
        donutSeries: tc,
        unit: 'мс',
        updatedAt: new Date().toISOString()
      };
    }

    // Custom fallback
    return {
      source: 'custom',
      sourceLabel: 'Свой набор',
      kpiValue: '84%',
      kpiSub: 'Пользовательские показатели',
      kpiDelta: '+12%',
      kpiDeltaPositive: true,
      kpis: [
        { label: 'План', value: '100', color: '#64748b' },
        { label: 'Факт', value: '84', color: '#5f55ee' },
        { label: 'Рост', value: '+12%', color: '#10b981' }
      ],
      series: [
        { label: 'Q1', value: 42, color: '#5f55ee' },
        { label: 'Q2', value: 64, color: '#3b82f6' },
        { label: 'Q3', value: 58, color: '#10b981' },
        { label: 'Q4', value: 84, color: '#f59e0b' }
      ],
      donutSeries: [
        { label: 'A', value: 42, color: '#5f55ee' },
        { label: 'B', value: 34, color: '#3b82f6' },
        { label: 'C', value: 24, color: '#10b981' }
      ],
      unit: '',
      updatedAt: new Date().toISOString()
    };
  }

  // =========================================================================
  // 3. Node Factory Helpers
  // =========================================================================

  function createPersonNode(userOrId, overrides, ctx) {
    var users = getCrmUsers(ctx);
    var user = null;
    if (userOrId && typeof userOrId === 'object') {
      user = users.find(function (u) { return u.id === userOrId.id; }) || userOrId;
    } else if (typeof userOrId === 'string') {
      user = users.find(function (u) { return u.id === userOrId; });
    }
    if (!user) user = users[0];

    var ov = overrides || {};
    var preset = (ov.data && ov.data.preset) || ov.preset || 'standard';
    var presetMeta = PERSON_PRESETS.find(function (p) { return p.id === preset; }) || PERSON_PRESETS[1];

    return {
      id: ov.id || U.uid('node'),
      type: 'person',
      x: ov.x != null ? ov.x : 140,
      y: ov.y != null ? ov.y : 120,
      w: ov.w || presetMeta.w,
      h: ov.h || presetMeta.h,
      rotation: ov.rotation || 0,
      zIndex: ov.zIndex != null ? ov.zIndex : 10,
      opacity: ov.opacity != null ? ov.opacity : 1,
      locked: !!ov.locked,
      hidden: !!ov.hidden,
      groupId: ov.groupId || null,
      style: Object.assign({
        accentColor: user.avatarColor || user.roleColor || '#7b68ee',
        borderStyle: 'solid'
      }, ov.style || {}),
      data: Object.assign({
        userId: user.id,
        name: user.name,
        username: user.username || user.id,
        initials: user.initials || (user.name || '??').slice(0, 2).toUpperCase(),
        roleId: user.roleId || 'member',
        roleName: user.roleName || 'Участник',
        roleBadge: user.roleBadge || 'TEAM',
        roleColor: user.roleColor || user.avatarColor || '#7b68ee',
        status: user.status || 'online',
        isAI: !!user.isAI,
        avatarUrl: user.avatarUrl || null,
        title: user.title || 'Сотрудник CRM',
        department: 'Команда Laconio',
        kpi: '',
        tags: [],
        note: '',
        preset: preset,
        visibleFields: {
          avatar: true,
          role: true,
          status: true,
          department: true,
          kpi: false,
          tags: false,
          note: false,
          handle: preset === 'dossier' || preset === 'glass'
        }
      }, ov.data || {})
    };
  }

  function reassignPersonNode(node, newUserId, ctx) {
    if (!node || node.type !== 'person') return node;
    var users = getCrmUsers(ctx);
    var user = users.find(function (u) { return u.id === newUserId; });
    if (!user) return node;
    node.data = node.data || {};
    node.data.userId = user.id;
    node.data.name = user.name;
    node.data.username = user.username || user.id;
    node.data.initials = user.initials || (user.name || '??').slice(0, 2).toUpperCase();
    node.data.roleId = user.roleId;
    node.data.roleName = user.roleName;
    node.data.roleBadge = user.roleBadge;
    node.data.roleColor = user.roleColor;
    node.data.status = user.status;
    node.data.isAI = !!user.isAI;
    node.data.avatarUrl = user.avatarUrl || null;
    node.data.title = user.title;
    node.style = node.style || {};
    node.style.accentColor = user.avatarColor || user.roleColor || node.style.accentColor || '#7b68ee';
    return node;
  }

  function createReportNode(source, chartType, overrides, ctx) {
    var ov = overrides || {};
    var src = source || (ov.data && ov.data.source) || 'finance';
    var cType = chartType || (ov.data && ov.data.chartType) || (src === 'finance' ? 'line' : src === 'tickets' ? 'donut' : 'bar');
    var nodeType = ov.type === 'report' || cType === 'kpi' ? 'report' : 'chart';
    var ds = buildChartDatasetForSource(src, ctx);
    var titleDefaults = {
      finance: cType === 'kpi' ? 'Финансовый KPI' : 'Финансы и Cashflow',
      tickets: 'Аналитика тикетов',
      tasks: 'Прогресс задач спринта',
      server: 'Телеметрия сервера',
      custom: 'Пользовательский график'
    };
    return {
      id: ov.id || U.uid('node'),
      type: nodeType,
      x: ov.x != null ? ov.x : 180,
      y: ov.y != null ? ov.y : 140,
      w: ov.w || (nodeType === 'report' ? 310 : 344),
      h: ov.h || 258,
      rotation: ov.rotation || 0,
      zIndex: ov.zIndex != null ? ov.zIndex : 10,
      opacity: ov.opacity != null ? ov.opacity : 1,
      locked: !!ov.locked,
      hidden: !!ov.hidden,
      groupId: ov.groupId || null,
      style: Object.assign({ accentColor: src === 'finance' ? '#10b981' : src === 'tickets' ? '#f59e0b' : '#5f55ee' }, ov.style || {}),
      data: Object.assign({
        title: titleDefaults[src] || 'Отчёт CRM',
        subtitle: ds.sourceLabel,
        source: src,
        chartType: cType,
        autoSync: src !== 'custom',
        customSeries: U.deepClone(ds.series),
        kpiValue: ds.kpiValue,
        kpiSub: ds.kpiSub,
        kpiDelta: ds.kpiDelta,
        kpiDeltaPositive: ds.kpiDeltaPositive,
        lastSyncedAt: ds.updatedAt
      }, ov.data || {})
    };
  }

  function createTaskNode(taskOrId, overrides, ctx) {
    var ts = getTasksSummary(ctx);
    var task = null;
    if (taskOrId && typeof taskOrId === 'object') {
      task = ts.tasks.find(function (t) { return t.id === taskOrId.id; }) || taskOrId;
    } else if (typeof taskOrId === 'string') {
      task = ts.tasks.find(function (t) { return t.id === taskOrId || t.code === taskOrId; });
    }
    if (!task) task = ts.tasks[0] || { id: 'dev-101', code: 'DEV-101', title: 'Новая задача CRM', status: 'backlog', priority: 'medium', tags: [] };

    var users = getCrmUsers(ctx);
    var assignee = users.find(function (u) { return u.id === task.assigneeId; });
    var subs = Array.isArray(task.subtasks) ? task.subtasks : [];
    var doneSubs = subs.filter(function (s) { return s.done; }).length;
    var ov = overrides || {};

    return {
      id: ov.id || U.uid('node'),
      type: 'task',
      x: ov.x != null ? ov.x : 180,
      y: ov.y != null ? ov.y : 160,
      w: ov.w || 276,
      h: ov.h || 156,
      rotation: ov.rotation || 0,
      zIndex: ov.zIndex != null ? ov.zIndex : 10,
      opacity: ov.opacity != null ? ov.opacity : 1,
      locked: !!ov.locked,
      hidden: !!ov.hidden,
      groupId: ov.groupId || null,
      style: Object.assign({ accentColor: (PRIORITY_META[task.priority] || PRIORITY_META.medium).color }, ov.style || {}),
      data: Object.assign({
        taskId: task.id,
        code: task.code || 'TASK',
        title: task.title || 'Задача CRM',
        status: task.status || 'backlog',
        priority: task.priority || 'medium',
        assigneeId: task.assigneeId || null,
        assigneeName: assignee ? assignee.name : 'Не назначен',
        assigneeInitials: assignee ? assignee.initials : '—',
        assigneeColor: assignee ? assignee.avatarColor : '#64748b',
        tags: Array.isArray(task.tags) ? task.tags.slice(0, 4) : [],
        subtasksDone: doneSubs,
        subtasksTotal: subs.length,
        autoSync: true
      }, ov.data || {})
    };
  }

  function createTicketNode(ticketOrId, overrides, ctx) {
    var summary = getTicketsSummary(ctx);
    var recent = summary.recent || [];
    var ticket = null;
    if (ticketOrId && typeof ticketOrId === 'object') {
      ticket = ticketOrId;
    } else if (typeof ticketOrId === 'string') {
      ticket = recent.find(function (t) { return t.id === ticketOrId; });
    }
    if (!ticket) ticket = recent[0] || { id: 'TKT-409', title: 'Обращение игрока', platform: 'discord', status: 'open', priority: 'high', author: 'Игрок' };

    var ov = overrides || {};
    return {
      id: ov.id || U.uid('node'),
      type: 'ticket',
      x: ov.x != null ? ov.x : 200,
      y: ov.y != null ? ov.y : 160,
      w: ov.w || 276,
      h: ov.h || 148,
      rotation: ov.rotation || 0,
      zIndex: ov.zIndex != null ? ov.zIndex : 10,
      opacity: ov.opacity != null ? ov.opacity : 1,
      locked: !!ov.locked,
      hidden: !!ov.hidden,
      groupId: ov.groupId || null,
      style: Object.assign({ accentColor: '#f59e0b' }, ov.style || {}),
      data: Object.assign({
        ticketId: ticket.id,
        title: ticket.title,
        platform: ticket.platform || 'discord',
        status: ticket.status || 'open',
        priority: ticket.priority || 'medium',
        author: ticket.author || 'Игрок',
        autoSync: true
      }, ov.data || {})
    };
  }

  function createSpaceNode(spaceOrId, overrides, ctx) {
    var srv = (ctx && ctx.currentServer)
      || (ctx && ctx.state && Array.isArray(ctx.state.servers) && ctx.state.servers[0])
      || (global.ORGANIZER_DATA && Array.isArray(global.ORGANIZER_DATA.servers) && global.ORGANIZER_DATA.servers[0]);
    var spaces = (srv && Array.isArray(srv.spaces)) ? srv.spaces : [];
    var space = null;
    if (spaceOrId && typeof spaceOrId === 'object') {
      space = spaceOrId;
    } else if (typeof spaceOrId === 'string') {
      space = spaces.find(function (s) { return s.id === spaceOrId; });
    }
    if (!space) {
      space = spaces[0] || { id: 'dev', name: 'Разработка и сервер', shortLetter: 'Р', color: '#7b68ee', description: 'Инженерный контур CRM' };
    }
    var listsCount = (Array.isArray(space.lists) ? space.lists.length : 0)
      + (Array.isArray(space.folders) ? space.folders.reduce(function (acc, f) { return acc + ((f.lists || []).length); }, 0) : 0);

    var ov = overrides || {};
    return {
      id: ov.id || U.uid('node'),
      type: 'space',
      x: ov.x != null ? ov.x : 200,
      y: ov.y != null ? ov.y : 160,
      w: ov.w || 268,
      h: ov.h || 118,
      rotation: ov.rotation || 0,
      zIndex: ov.zIndex != null ? ov.zIndex : 10,
      opacity: ov.opacity != null ? ov.opacity : 1,
      locked: !!ov.locked,
      hidden: !!ov.hidden,
      groupId: ov.groupId || null,
      style: Object.assign({ accentColor: space.color || '#7b68ee' }, ov.style || {}),
      data: Object.assign({
        spaceId: space.id,
        name: space.name,
        shortLetter: space.shortLetter || (space.name || 'S').slice(0, 1).toUpperCase(),
        color: space.color || '#7b68ee',
        description: space.description || '',
        listsCount: listsCount,
        serverName: (srv && (srv.shortName || srv.name)) || 'Laconio Paxmain'
      }, ov.data || {})
    };
  }

  function createNode(type, overrides, ctx) {
    var ov = overrides || {};
    if (type === 'person') return createPersonNode(ov.userId || (ov.data && ov.data.userId), ov, ctx);
    if (type === 'report' || type === 'chart') {
      return createReportNode(ov.source || (ov.data && ov.data.source), ov.chartType || (ov.data && ov.data.chartType), Object.assign({ type: type }, ov), ctx);
    }
    if (type === 'task') return createTaskNode(ov.taskId || (ov.data && ov.data.taskId), ov, ctx);
    if (type === 'ticket') return createTicketNode(ov.ticketId || (ov.data && ov.data.ticketId), ov, ctx);
    if (type === 'space') return createSpaceNode(ov.spaceId || (ov.data && ov.data.spaceId), ov, ctx);

    var meta = NODE_TYPES[type] || NODE_TYPES.shape;
    var base = {
      id: ov.id || U.uid('node'),
      type: meta.type,
      x: ov.x != null ? ov.x : 180,
      y: ov.y != null ? ov.y : 140,
      w: ov.w || meta.w,
      h: ov.h || meta.h,
      rotation: ov.rotation || 0,
      zIndex: ov.zIndex != null ? ov.zIndex : (meta.type === 'frame' ? 1 : 10),
      opacity: ov.opacity != null ? ov.opacity : 1,
      locked: !!ov.locked,
      hidden: !!ov.hidden,
      groupId: ov.groupId || null,
      style: Object.assign({ accentColor: '#5f55ee' }, ov.style || {}),
      data: {}
    };

    switch (meta.type) {
      case 'shape':
        base.style = Object.assign({ accentColor: '#5f55ee', fill: 'rgba(95,85,238,0.12)', stroke: '#5f55ee', strokeWidth: 2, borderStyle: 'solid' }, ov.style || {});
        base.data = Object.assign({ variant: 'rounded', label: 'Новый блок', sublabel: '' }, ov.data || {});
        break;
      case 'sticky':
        base.style = Object.assign({ accentColor: '#f59e0b', fill: '#fef9c3' }, ov.style || {});
        base.data = Object.assign({ title: 'Заметка', text: 'Двойной клик для редактирования текста...', tag: 'Идея' }, ov.data || {});
        break;
      case 'text':
        base.style = Object.assign({ color: '', fontSize: 18, fontWeight: 700, align: 'left' }, ov.style || {});
        base.data = Object.assign({ text: 'Заголовок раздела' }, ov.data || {});
        break;
      case 'frame':
        base.style = Object.assign({ accentColor: '#7b68ee', fill: 'rgba(123,104,238,0.045)', borderStyle: 'dashed' }, ov.style || {});
        base.data = Object.assign({ title: 'Новая секция', subtitle: 'Группа элементов' }, ov.data || {});
        break;
      case 'image':
        base.style = Object.assign({ borderRadius: 10, shadow: true, borderWidth: 1, borderColor: '' }, ov.style || {});
        base.data = Object.assign({
          src: '',
          originalSrc: '',
          caption: 'Изображение',
          filters: { brightness: 100, contrast: 100, saturate: 100, blur: 0 },
          mask: 'rounded',
          flipH: false,
          flipV: false,
          blendMode: 'normal'
        }, ov.data || {});
        break;
      case 'file':
        base.style = Object.assign({ accentColor: '#3b82f6' }, ov.style || {});
        base.data = Object.assign({
          fileName: 'document.pdf',
          fileSize: 0,
          mimeType: 'application/octet-stream',
          dataUrl: '',
          previewText: ''
        }, ov.data || {});
        break;
      case 'table':
        base.style = Object.assign({ accentColor: '#5f55ee' }, ov.style || {});
        base.data = Object.assign({
          title: 'Сводная таблица',
          columns: ['Параметр', 'Ответственный', 'Статус'],
          rows: [
            ['Баланс Заводов', 'Иван Морозов', 'В работе'],
            ['Арена Сезона 4', 'Алина Белова', 'Готово'],
            ['Очередь тикетов', 'Максим Громов', 'SLA 96%']
          ]
        }, ov.data || {});
        break;
      case 'checklist':
        base.style = Object.assign({ accentColor: '#10b981' }, ov.style || {});
        base.data = Object.assign({
          title: 'Чек-лист',
          items: [
            { text: 'Согласовать схему с командой', done: true },
            { text: 'Привязать карточки CRM', done: false },
            { text: 'Сохранить версию доски', done: false }
          ]
        }, ov.data || {});
        break;
    }

    return base;
  }

  // =========================================================================
  // 4. Live Sync & Searchable CRM Catalog
  // =========================================================================

  function syncNodeLiveData(node, ctx) {
    if (!node || !node.data) return node;
    if (node.type === 'person' && node.data.userId) {
      var users = getCrmUsers(ctx);
      var u = users.find(function (item) { return item.id === node.data.userId; });
      if (u) {
        node.data.status = u.status;
        node.data.roleName = u.roleName;
        node.data.roleBadge = u.roleBadge;
        node.data.roleColor = u.roleColor;
      }
    } else if ((node.type === 'report' || node.type === 'chart') && node.data.autoSync !== false && node.data.source !== 'custom') {
      var ds = buildChartDatasetForSource(node.data.source || 'finance', ctx);
      node.data.kpiValue = ds.kpiValue;
      node.data.kpiSub = ds.kpiSub;
      node.data.kpiDelta = ds.kpiDelta;
      node.data.kpiDeltaPositive = ds.kpiDeltaPositive;
      node.data.lastSyncedAt = ds.updatedAt;
      node.data._liveDataset = ds;
    } else if (node.type === 'task' && node.data.taskId && node.data.autoSync !== false) {
      var ts = getTasksSummary(ctx);
      var foundTask = ts.tasks.find(function (t) { return t.id === node.data.taskId; });
      if (foundTask) {
        node.data.title = foundTask.title;
        node.data.status = foundTask.status;
        node.data.priority = foundTask.priority;
        var subs = Array.isArray(foundTask.subtasks) ? foundTask.subtasks : [];
        node.data.subtasksDone = subs.filter(function (s) { return s.done; }).length;
        node.data.subtasksTotal = subs.length;
      }
    }
    return node;
  }

  function syncBoardLiveNodes(board, ctx) {
    if (!board || !Array.isArray(board.nodes)) return board;
    board.nodes.forEach(function (n) { syncNodeLiveData(n, ctx); });
    return board;
  }

  function getCrmCatalog(ctx, query) {
    var q = String(query || '').trim().toLowerCase();
    function matches(text) {
      return !q || String(text || '').toLowerCase().indexOf(q) >= 0;
    }

    var people = getCrmUsers(ctx).filter(function (u) {
      return matches(u.name + ' ' + u.roleName + ' ' + u.title + ' ' + u.username);
    });

    var reportTemplates = [
      { id: 'tpl-fin-kpi', source: 'finance', chartType: 'kpi', title: 'Финансовый KPI (Прибыль / Выручка)', desc: 'Живые цифры из модуля Финансы' },
      { id: 'tpl-fin-line', source: 'finance', chartType: 'line', title: 'График Cashflow по месяцам', desc: 'Доходы и расходы CRM' },
      { id: 'tpl-fin-donut', source: 'finance', chartType: 'donut', title: 'Структура доходов по категориям', desc: 'Кольцевая диаграмма SKU' },
      { id: 'tpl-tkt-donut', source: 'tickets', chartType: 'donut', title: 'Тикеты по платформам', desc: 'Discord, Telegram, Web' },
      { id: 'tpl-tkt-bar', source: 'tickets', chartType: 'bar', title: 'Статусы очереди тикетов', desc: 'Открытые, в работе, решённые' },
      { id: 'tpl-tsk-prog', source: 'tasks', chartType: 'progress', title: 'Прогресс задач спринта', desc: 'Живой срез канбана CRM' },
      { id: 'tpl-srv-bar', source: 'server', chartType: 'bar', title: 'Профайлер тиков сервера (MSPT)', desc: 'Нагрузка плагинов Paxmain' },
      { id: 'tpl-custom-bar', source: 'custom', chartType: 'bar', title: 'Свой редактируемый график', desc: 'Ручной ввод значений и подписей' }
    ].filter(function (r) {
      return matches(r.title + ' ' + r.desc + ' ' + r.source);
    });

    var tasks = getTasksSummary(ctx).tasks.filter(function (t) {
      return matches((t.code || '') + ' ' + (t.title || '') + ' ' + (t.tags || []).join(' '));
    });

    var tickets = (getTicketsSummary(ctx).recent || []).filter(function (t) {
      return matches((t.id || '') + ' ' + (t.title || '') + ' ' + (t.platform || '') + ' ' + (t.author || ''));
    });

    var srv = (ctx && ctx.currentServer)
      || (ctx && ctx.state && Array.isArray(ctx.state.servers) && ctx.state.servers[0])
      || (global.ORGANIZER_DATA && Array.isArray(global.ORGANIZER_DATA.servers) && global.ORGANIZER_DATA.servers[0]);
    var spaces = ((srv && Array.isArray(srv.spaces)) ? srv.spaces : []).filter(function (s) {
      return matches(s.name + ' ' + (s.description || ''));
    });

    return {
      people: people,
      reports: reportTemplates,
      tasks: tasks,
      tickets: tickets,
      spaces: spaces
    };
  }

  // =========================================================================
  // 5. Crisp Responsive SVG Chart Renderer
  // =========================================================================

  function resolveChartData(node, ctx) {
    var d = (node && node.data) || {};
    var src = d.source || 'finance';
    if (src === 'custom' && Array.isArray(d.customSeries) && d.customSeries.length) {
      var tot = d.customSeries.reduce(function (acc, it) { return acc + (Number(it.value) || 0); }, 0);
      return {
        source: 'custom',
        sourceLabel: 'Свои данные',
        kpiValue: d.kpiValue || U.formatNum(tot),
        kpiSub: d.kpiSub || (d.customSeries.length + ' показателей'),
        kpiDelta: d.kpiDelta || '',
        kpiDeltaPositive: d.kpiDeltaPositive !== false,
        kpis: d.customSeries.slice(0, 3).map(function (it, i) {
          return { label: it.label, value: U.formatNum(it.value), color: it.color || ACCENT_PALETTE[i % ACCENT_PALETTE.length] };
        }),
        series: d.customSeries,
        donutSeries: d.customSeries,
        unit: d.unit || ''
      };
    }
    return d._liveDataset || buildChartDatasetForSource(src, ctx);
  }

  function renderChartSvg(node, ctx) {
    var d = (node && node.data) || {};
    var chartType = d.chartType || (node.type === 'report' ? 'kpi' : 'bar');
    var ds = resolveChartData(node, ctx);
    var series = (chartType === 'donut' ? ds.donutSeries : ds.series) || [];
    var accent = (node.style && node.style.accentColor) || '#5f55ee';
    var uidSuffix = String(node.id || 'c').replace(/[^a-zA-Z0-9_-]/g, '');

    if (chartType === 'kpi') {
      var spark = (ds.series || []).slice(-6);
      var maxS = Math.max.apply(null, spark.map(function (s) { return Math.max(1, Number(s.value) || 0); }).concat([1]));
      var sw = 240, sh = 52;
      var pts = spark.map(function (s, idx) {
        var x = spark.length > 1 ? (idx / (spark.length - 1)) * (sw - 12) + 6 : sw / 2;
        var y = sh - 8 - ((Number(s.value) || 0) / maxS) * (sh - 16);
        return x.toFixed(1) + ',' + y.toFixed(1);
      }).join(' ');
      var areaPts = '6,' + (sh - 4) + ' ' + pts + ' ' + (sw - 6) + ',' + (sh - 4);
      var kpiCardsHtml = (ds.kpis || []).slice(0, 3).map(function (k) {
        return '<div class="lb-kpi-mini">' +
          '<span class="lb-kpi-mini-lbl">' + U.escHtml(k.label) + '</span>' +
          '<strong class="lb-kpi-mini-val" style="color:' + U.escHtml(k.color || 'var(--text-primary)') + '">' + U.escHtml(k.value) + '</strong>' +
        '</div>';
      }).join('');

      return '<div class="lb-chart-kpi">' +
        '<div class="lb-kpi-hero">' +
          '<div class="lb-kpi-main">' + U.escHtml(ds.kpiValue) + '</div>' +
          (ds.kpiDelta ? '<span class="lb-kpi-delta ' + (ds.kpiDeltaPositive ? 'is-pos' : 'is-neg') + '">' + U.escHtml(ds.kpiDelta) + '</span>' : '') +
        '</div>' +
        '<div class="lb-kpi-sub">' + U.escHtml(ds.kpiSub) + '</div>' +
        '<svg class="lb-svg-spark" viewBox="0 0 ' + sw + ' ' + sh + '" preserveAspectRatio="none">' +
          '<defs><linearGradient id="spg_' + uidSuffix + '" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="' + U.escHtml(accent) + '" stop-opacity="0.28"/>' +
            '<stop offset="100%" stop-color="' + U.escHtml(accent) + '" stop-opacity="0.01"/>' +
          '</linearGradient></defs>' +
          (spark.length > 1 ? '<polygon points="' + areaPts + '" fill="url(#spg_' + uidSuffix + ')"/>' : '') +
          (spark.length > 1 ? '<polyline points="' + pts + '" fill="none" stroke="' + U.escHtml(accent) + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' : '') +
        '</svg>' +
        '<div class="lb-kpi-grid">' + kpiCardsHtml + '</div>' +
      '</div>';
    }

    if (chartType === 'progress') {
      var totalP = series.reduce(function (a, s) { return a + Math.max(0, Number(s.value) || 0); }, 0) || 1;
      var maxP = Math.max.apply(null, series.map(function (s) { return Number(s.value) || 0; }).concat([1]));
      return '<div class="lb-chart-progress">' +
        series.slice(0, 6).map(function (item, idx) {
          var val = Number(item.value) || 0;
          var pct = Math.round((val / totalP) * 100);
          var barW = Math.max(6, Math.round((val / maxP) * 100));
          var col = item.color || ACCENT_PALETTE[idx % ACCENT_PALETTE.length];
          return '<div class="lb-prog-row" title="' + U.escHtml(item.label + ': ' + U.formatNum(val) + ' (' + pct + '%)') + '">' +
            '<div class="lb-prog-head">' +
              '<span class="lb-prog-label">' + U.escHtml(item.label) + '</span>' +
              '<span class="lb-prog-val">' + U.escHtml(U.formatNum(val)) + ' <small>(' + pct + '%)</small></span>' +
            '</div>' +
            '<div class="lb-prog-track"><div class="lb-prog-fill" style="width:' + barW + '%;background:' + U.escHtml(col) + '"></div></div>' +
          '</div>';
        }).join('') +
      '</div>';
    }

    if (chartType === 'donut') {
      var totalD = series.reduce(function (a, s) { return a + Math.max(0, Number(s.value) || 0); }, 0) || 1;
      var r = 42, cx = 56, cy = 56, circ = 2 * Math.PI * r;
      var offset = 0;
      var arcs = series.slice(0, 6).map(function (item, idx) {
        var val = Math.max(0, Number(item.value) || 0);
        var frac = val / totalD;
        var dash = Math.max(0.5, frac * circ - 1.5);
        var col = item.color || ACCENT_PALETTE[idx % ACCENT_PALETTE.length];
        var seg = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + U.escHtml(col) + '" stroke-width="14" ' +
          'stroke-dasharray="' + dash.toFixed(2) + ' ' + circ.toFixed(2) + '" stroke-dashoffset="' + (-offset).toFixed(2) + '" ' +
          'transform="rotate(-90 ' + cx + ' ' + cy + ')">' +
          '<title>' + U.escHtml(item.label + ': ' + U.formatNum(val) + ' (' + Math.round(frac * 100) + '%)') + '</title></circle>';
        offset += frac * circ;
        return seg;
      }).join('');

      var legend = series.slice(0, 5).map(function (item, idx) {
        var col = item.color || ACCENT_PALETTE[idx % ACCENT_PALETTE.length];
        var pct = Math.round(((Number(item.value) || 0) / totalD) * 100);
        return '<div class="lb-donut-item">' +
          '<span class="lb-donut-dot" style="background:' + U.escHtml(col) + '"></span>' +
          '<span class="lb-donut-name">' + U.escHtml(item.label) + '</span>' +
          '<span class="lb-donut-num">' + pct + '%</span>' +
        '</div>';
      }).join('');

      return '<div class="lb-chart-donut">' +
        '<svg class="lb-svg-donut" viewBox="0 0 112 112">' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="var(--border-hairline, rgba(148,163,184,0.2))" stroke-width="14"/>' +
          arcs +
          '<text x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle" fill="var(--text-primary, #f1f2f6)" font-size="13" font-weight="700">' + U.escHtml(U.formatNum(totalD)) + '</text>' +
          '<text x="' + cx + '" y="' + (cy + 13) + '" text-anchor="middle" fill="var(--text-muted, #94a3b8)" font-size="8.5">' + U.escHtml(ds.unit || 'всего') + '</text>' +
        '</svg>' +
        '<div class="lb-donut-legend">' + legend + '</div>' +
      '</div>';
    }

    if (chartType === 'line') {
      var lw = 280, lh = 132, padL = 12, padR = 12, padT = 16, padB = 26;
      var plotW = lw - padL - padR;
      var plotH = lh - padT - padB;
      var vals = series.map(function (s) { return Number(s.value) || 0; });
      var secVals = series.map(function (s) { return Number(s.secondary) || 0; });
      var hasSecondary = secVals.some(function (v) { return v > 0; });
      var maxL = Math.max.apply(null, vals.concat(secVals, [1]));

      var gridLines = [0.25, 0.5, 0.75, 1].map(function (f) {
        var gy = padT + plotH * (1 - f);
        return '<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (lw - padR) + '" y2="' + gy.toFixed(1) + '" stroke="var(--border-hairline, rgba(148,163,184,0.18))" stroke-dasharray="3 3" stroke-width="1"/>';
      }).join('');

      var mainCoords = series.map(function (s, idx) {
        var x = series.length > 1 ? padL + (idx / (series.length - 1)) * plotW : padL + plotW / 2;
        var y = padT + plotH - ((Number(s.value) || 0) / maxL) * plotH;
        return { x: x, y: y, item: s };
      });

      var lineStr = mainCoords.map(function (p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' ');
      var areaStr = (padL) + ',' + (padT + plotH) + ' ' + lineStr + ' ' + (lw - padR) + ',' + (padT + plotH);

      var secPolyline = '';
      if (hasSecondary && series.length > 1) {
        var secStr = series.map(function (s, idx) {
          var x = padL + (idx / (series.length - 1)) * plotW;
          var y = padT + plotH - ((Number(s.secondary) || 0) / maxL) * plotH;
          return x.toFixed(1) + ',' + y.toFixed(1);
        }).join(' ');
        secPolyline = '<polyline points="' + secStr + '" fill="none" stroke="#ef4444" stroke-width="1.8" stroke-dasharray="4 3" stroke-linecap="round"/>';
      }

      var dotsAndLabels = mainCoords.map(function (p) {
        return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="3.4" fill="' + U.escHtml(accent) + '" stroke="var(--bg-card, #1b1c22)" stroke-width="1.5">' +
          '<title>' + U.escHtml(p.item.label + ': ' + U.formatNum(p.item.value) + (ds.unit ? ' ' + ds.unit : '')) + '</title></circle>' +
          '<text x="' + p.x.toFixed(1) + '" y="' + (lh - 7) + '" text-anchor="middle" fill="var(--text-muted, #94a3b8)" font-size="9.5">' + U.escHtml(String(p.item.label || '').slice(0, 6)) + '</text>';
      }).join('');

      return '<svg class="lb-svg-chart" viewBox="0 0 ' + lw + ' ' + lh + '" preserveAspectRatio="xMidYMid meet">' +
        '<defs><linearGradient id="lg_' + uidSuffix + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + U.escHtml(accent) + '" stop-opacity="0.26"/>' +
          '<stop offset="100%" stop-color="' + U.escHtml(accent) + '" stop-opacity="0.01"/>' +
        '</linearGradient></defs>' +
        gridLines +
        (mainCoords.length > 1 ? '<polygon points="' + areaStr + '" fill="url(#lg_' + uidSuffix + ')"/>' : '') +
        secPolyline +
        (mainCoords.length > 1 ? '<polyline points="' + lineStr + '" fill="none" stroke="' + U.escHtml(accent) + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' : '') +
        dotsAndLabels +
      '</svg>';
    }

    // Default: 'bar'
    var bw = 280, bh = 132, bPadL = 10, bPadR = 10, bPadT = 16, bPadB = 26;
    var bPlotW = bw - bPadL - bPadR;
    var bPlotH = bh - bPadT - bPadB;
    var items = series.slice(0, 7);
    var maxB = Math.max.apply(null, items.map(function (s) { return Number(s.value) || 0; }).concat([1]));
    var slotW = items.length ? bPlotW / items.length : bPlotW;
    var barW = Math.min(30, Math.max(10, slotW * 0.56));

    var barsSvg = items.map(function (item, idx) {
      var val = Number(item.value) || 0;
      var h = Math.max(4, (val / maxB) * bPlotH);
      var x = bPadL + idx * slotW + (slotW - barW) / 2;
      var y = bPadT + bPlotH - h;
      var col = item.color || ACCENT_PALETTE[idx % ACCENT_PALETTE.length];
      return '<g>' +
        '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="4" fill="' + U.escHtml(col) + '" opacity="0.92">' +
          '<title>' + U.escHtml(item.label + ': ' + U.formatNum(val) + (ds.unit ? ' ' + ds.unit : '')) + '</title>' +
        '</rect>' +
        '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (y - 4).toFixed(1) + '" text-anchor="middle" fill="var(--text-secondary, #94a3b8)" font-size="8.5" font-weight="600">' + U.escHtml(val >= 1000 ? Math.round(val / 1000) + 'k' : String(val)) + '</text>' +
        '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (bh - 7) + '" text-anchor="middle" fill="var(--text-muted, #94a3b8)" font-size="9">' + U.escHtml(String(item.label || '').slice(0, 7)) + '</text>' +
      '</g>';
    }).join('');

    return '<svg class="lb-svg-chart" viewBox="0 0 ' + bw + ' ' + bh + '" preserveAspectRatio="xMidYMid meet">' +
      '<line x1="' + bPadL + '" y1="' + (bPadT + bPlotH) + '" x2="' + (bw - bPadR) + '" y2="' + (bPadT + bPlotH) + '" stroke="var(--border-hairline, rgba(148,163,184,0.25))" stroke-width="1"/>' +
      barsSvg +
    '</svg>';
  }

  // =========================================================================
  // 6. Image Filter / Mask CSS Builder & Shape SVG Generator
  // =========================================================================

  function buildImageFilterCss(node) {
    var f = (node && node.data && node.data.filters) || {};
    var b = f.brightness != null ? Number(f.brightness) : 100;
    var c = f.contrast != null ? Number(f.contrast) : 100;
    var s = f.saturate != null ? Number(f.saturate) : 100;
    var bl = f.blur != null ? Number(f.blur) : 0;
    return 'brightness(' + b + '%) contrast(' + c + '%) saturate(' + s + '%) blur(' + bl + 'px)';
  }

  function buildMaskCss(mask, radius) {
    switch (mask) {
      case 'circle':  return 'border-radius:50%;';
      case 'diamond': return 'clip-path:polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%);';
      case 'rounded': return 'border-radius:' + (radius != null ? radius : 12) + 'px;';
      case 'none':
      default:        return 'border-radius:0px;';
    }
  }

  function renderShapeSvg(variant, w, h, style) {
    var st = style || {};
    var fill = st.fill || 'rgba(95,85,238,0.12)';
    var stroke = st.stroke || st.accentColor || '#5f55ee';
    var sw = Number(st.strokeWidth) || 2;
    var dash = st.borderStyle === 'dashed' ? '6 4' : st.borderStyle === 'dotted' ? '2 4' : '';
    var dashAttr = dash ? ' stroke-dasharray="' + dash + '"' : '';
    var pad = sw + 1;
    var iw = Math.max(8, w - pad * 2);
    var ih = Math.max(8, h - pad * 2);
    var body = '';

    switch (variant) {
      case 'rect':
        body = '<rect x="' + pad + '" y="' + pad + '" width="' + iw + '" height="' + ih + '" rx="3" fill="' + U.escHtml(fill) + '" stroke="' + U.escHtml(stroke) + '" stroke-width="' + sw + '"' + dashAttr + '/>';
        break;
      case 'pill':
        body = '<rect x="' + pad + '" y="' + pad + '" width="' + iw + '" height="' + ih + '" rx="' + (ih / 2).toFixed(1) + '" fill="' + U.escHtml(fill) + '" stroke="' + U.escHtml(stroke) + '" stroke-width="' + sw + '"' + dashAttr + '/>';
        break;
      case 'circle':
        body = '<ellipse cx="' + (w / 2).toFixed(1) + '" cy="' + (h / 2).toFixed(1) + '" rx="' + (iw / 2).toFixed(1) + '" ry="' + (ih / 2).toFixed(1) + '" fill="' + U.escHtml(fill) + '" stroke="' + U.escHtml(stroke) + '" stroke-width="' + sw + '"' + dashAttr + '/>';
        break;
      case 'diamond':
        body = '<polygon points="' + (w / 2) + ',' + pad + ' ' + (w - pad) + ',' + (h / 2) + ' ' + (w / 2) + ',' + (h - pad) + ' ' + pad + ',' + (h / 2) + '" fill="' + U.escHtml(fill) + '" stroke="' + U.escHtml(stroke) + '" stroke-width="' + sw + '" stroke-linejoin="round"' + dashAttr + '/>';
        break;
      case 'hexagon': {
        var dx = Math.min(26, iw * 0.2);
        var pts = (pad + dx) + ',' + pad + ' ' + (w - pad - dx) + ',' + pad + ' ' + (w - pad) + ',' + (h / 2) + ' ' + (w - pad - dx) + ',' + (h - pad) + ' ' + (pad + dx) + ',' + (h - pad) + ' ' + pad + ',' + (h / 2);
        body = '<polygon points="' + pts + '" fill="' + U.escHtml(fill) + '" stroke="' + U.escHtml(stroke) + '" stroke-width="' + sw + '" stroke-linejoin="round"' + dashAttr + '/>';
        break;
      }
      case 'parallelogram': {
        var sk = Math.min(24, iw * 0.16);
        var ppts = (pad + sk) + ',' + pad + ' ' + (w - pad) + ',' + pad + ' ' + (w - pad - sk) + ',' + (h - pad) + ' ' + pad + ',' + (h - pad);
        body = '<polygon points="' + ppts + '" fill="' + U.escHtml(fill) + '" stroke="' + U.escHtml(stroke) + '" stroke-width="' + sw + '" stroke-linejoin="round"' + dashAttr + '/>';
        break;
      }
      case 'database': {
        var ry = Math.min(14, ih * 0.18);
        var rx = iw / 2;
        var cx = w / 2;
        var topY = pad + ry;
        var botY = h - pad - ry;
        body =
          '<path d="M ' + pad + ' ' + topY + ' L ' + pad + ' ' + botY + ' A ' + rx + ' ' + ry + ' 0 0 0 ' + (w - pad) + ' ' + botY + ' L ' + (w - pad) + ' ' + topY + ' Z" fill="' + U.escHtml(fill) + '" stroke="' + U.escHtml(stroke) + '" stroke-width="' + sw + '"' + dashAttr + '/>' +
          '<ellipse cx="' + cx + '" cy="' + topY + '" rx="' + rx + '" ry="' + ry + '" fill="' + U.escHtml(fill) + '" stroke="' + U.escHtml(stroke) + '" stroke-width="' + sw + '"' + dashAttr + '/>';
        break;
      }
      case 'rounded':
      default:
        body = '<rect x="' + pad + '" y="' + pad + '" width="' + iw + '" height="' + ih + '" rx="12" fill="' + U.escHtml(fill) + '" stroke="' + U.escHtml(stroke) + '" stroke-width="' + sw + '"' + dashAttr + '/>';
        break;
    }

    return '<svg class="lb-shape-svg" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' + body + '</svg>';
  }

  function formatFileSize(bytes) {
    var b = Number(bytes) || 0;
    if (b <= 0) return 'Файл';
    if (b < 1024) return b + ' Б';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' КБ';
    return (b / (1024 * 1024)).toFixed(2) + ' МБ';
  }

  // =========================================================================
  // 7. Unified Node Inner HTML Renderer (All 14 Node Types)
  // =========================================================================

  function renderPersonHtml(node) {
    var d = node.data || {};
    var st = node.style || {};
    var vf = Object.assign({ avatar: true, role: true, status: true, department: true, kpi: false, tags: false, note: false, handle: false }, d.visibleFields || {});
    var preset = d.preset || 'standard';
    var accent = st.accentColor || d.roleColor || '#7b68ee';
    var statusInfo = STATUS_LABELS[d.status] || STATUS_LABELS.online;
    var borderStyle = st.borderStyle || 'solid';

    var avatarHtml = vf.avatar
      ? '<div class="lb-person-avatar" style="background:' + U.escHtml(accent) + '">' +
          (d.avatarUrl
            ? '<img src="' + U.escHtml(d.avatarUrl) + '" alt="" />'
            : '<span>' + U.escHtml(d.initials || (d.name || '?').slice(0, 2).toUpperCase()) + '</span>') +
          (vf.status ? '<i class="lb-person-status" style="background:' + U.escHtml(statusInfo.color) + '" title="' + U.escHtml(statusInfo.label) + '"></i>' : '') +
        '</div>'
      : '';

    var rolePill = vf.role
      ? '<span class="lb-person-role" style="--role-col:' + U.escHtml(d.roleColor || accent) + '">' + U.escHtml(d.roleName || d.roleBadge || 'Команда') + '</span>'
      : '';

    var kpiHtml = (vf.kpi && d.kpi)
      ? '<div class="lb-person-kpi"><span class="lb-kpi-dot" style="background:' + U.escHtml(accent) + '"></span>' + U.escHtml(d.kpi) + '</div>'
      : '';

    var tagsHtml = (vf.tags && Array.isArray(d.tags) && d.tags.length)
      ? '<div class="lb-person-tags">' + d.tags.slice(0, 5).map(function (tg) {
          return '<span class="lb-tag-chip">' + U.escHtml(tg) + '</span>';
        }).join('') + '</div>'
      : '';

    var noteHtml = (vf.note && d.note)
      ? '<div class="lb-person-note">' + U.escHtml(d.note) + '</div>'
      : '';

    var handleHtml = (vf.handle && d.username)
      ? '<span class="lb-person-handle">@' + U.escHtml(d.username) + '</span>'
      : '';

    var actionsHtml = '<div class="lb-person-actions">' +
      '<button type="button" class="lb-mini-btn" data-node-action="open-profile" title="Открыть профиль CRM">Профиль</button>' +
      '<button type="button" class="lb-mini-btn" data-node-action="message-user" title="Написать в ЛС">Написать</button>' +
    '</div>';

    var orgBanner = preset === 'org'
      ? '<div class="lb-person-org-bar" style="background:' + U.escHtml(accent) + '">' +
          '<span>' + U.escHtml(d.department || d.roleName || 'Отдел') + '</span>' +
          (d.isAI ? '<span class="lb-ai-chip">AI</span>' : '<span>' + U.escHtml(d.roleBadge || '') + '</span>') +
        '</div>'
      : '';

    return '<div class="lb-card lb-person-card is-preset-' + U.escHtml(preset) + '" style="--card-accent:' + U.escHtml(accent) + ';border-style:' + U.escHtml(borderStyle) + '">' +
      orgBanner +
      '<div class="lb-person-body">' +
        '<div class="lb-person-head">' +
          avatarHtml +
          '<div class="lb-person-ident">' +
            '<div class="lb-person-name-row">' +
              '<span class="lb-person-name" data-inline-field="name">' + U.escHtml(d.name || 'Сотрудник') + '</span>' +
              handleHtml +
            '</div>' +
            '<div class="lb-person-title" data-inline-field="title">' + U.escHtml(d.title || '') + '</div>' +
            (preset !== 'compact' ? '<div class="lb-person-meta">' + rolePill + (vf.department && d.department && preset !== 'org' ? '<span class="lb-person-dept">' + U.escHtml(d.department) + '</span>' : '') + '</div>' : '') +
          '</div>' +
        '</div>' +
        (preset !== 'compact' ? kpiHtml + tagsHtml + noteHtml + actionsHtml : '') +
      '</div>' +
    '</div>';
  }

  function renderReportOrChartHtml(node, ctx) {
    var d = node.data || {};
    var st = node.style || {};
    var accent = st.accentColor || '#5f55ee';
    var ds = resolveChartData(node, ctx);
    var chartSvg = renderChartSvg(node, ctx);

    return '<div class="lb-card lb-report-card" style="--card-accent:' + U.escHtml(accent) + '">' +
      '<div class="lb-report-head">' +
        '<div class="lb-report-titles">' +
          '<div class="lb-report-title-row">' +
            '<span class="lb-report-title" data-inline-field="title">' + U.escHtml(d.title || 'Аналитика CRM') + '</span>' +
            (d.autoSync !== false && d.source !== 'custom' ? '<span class="lb-live-pill">LIVE</span>' : '') +
          '</div>' +
          '<div class="lb-report-sub">' + U.escHtml(d.subtitle || ds.sourceLabel || '') + '</div>' +
        '</div>' +
        '<div class="lb-report-tools">' +
          '<button type="button" class="lb-icon-mini" data-node-action="sync-node" title="Обновить данные">↻</button>' +
          (d.source !== 'custom' ? '<button type="button" class="lb-mini-btn" data-node-action="open-source" title="Открыть модуль CRM">Источник ↗</button>' : '') +
        '</div>' +
      '</div>' +
      '<div class="lb-report-body">' + chartSvg + '</div>' +
    '</div>';
  }

  function renderTaskHtml(node) {
    var d = node.data || {};
    var stMeta = TASK_STATUS_META[d.status] || TASK_STATUS_META.backlog;
    var prMeta = PRIORITY_META[d.priority] || PRIORITY_META.medium;
    var subPct = d.subtasksTotal > 0 ? Math.round((d.subtasksDone / d.subtasksTotal) * 100) : 0;

    return '<div class="lb-card lb-task-card" style="--card-accent:' + U.escHtml(prMeta.color) + '">' +
      '<div class="lb-task-top">' +
        '<span class="lb-task-code">' + U.escHtml(d.code || 'TASK') + '</span>' +
        '<span class="lb-status-pill" style="--pill-col:' + U.escHtml(stMeta.color) + '">' + U.escHtml(stMeta.label) + '</span>' +
        '<span class="lb-prio-dot" style="background:' + U.escHtml(prMeta.color) + '" title="' + U.escHtml(prMeta.label) + '"></span>' +
      '</div>' +
      '<div class="lb-task-title" data-inline-field="title">' + U.escHtml(d.title || 'Задача CRM') + '</div>' +
      (d.subtasksTotal > 0
        ? '<div class="lb-task-subprog"><div class="lb-prog-track"><div class="lb-prog-fill" style="width:' + subPct + '%;background:' + U.escHtml(stMeta.color) + '"></div></div><span>' + d.subtasksDone + '/' + d.subtasksTotal + '</span></div>'
        : '') +
      '<div class="lb-task-foot">' +
        '<div class="lb-task-assignee">' +
          '<span class="lb-mini-ava" style="background:' + U.escHtml(d.assigneeColor || '#5f55ee') + '">' + U.escHtml(d.assigneeInitials || '•') + '</span>' +
          '<span>' + U.escHtml(d.assigneeName || 'Не назначен') + '</span>' +
        '</div>' +
        '<button type="button" class="lb-mini-btn" data-node-action="open-task">Открыть ↗</button>' +
      '</div>' +
    '</div>';
  }

  function renderTicketHtml(node) {
    var d = node.data || {};
    var prMeta = PRIORITY_META[d.priority] || PRIORITY_META.medium;
    var platColors = { discord: '#5865f2', telegram: '#0ea5e9', web: '#10b981' };
    var pCol = platColors[String(d.platform || 'web').toLowerCase()] || '#64748b';

    return '<div class="lb-card lb-ticket-card" style="--card-accent:' + U.escHtml(pCol) + '">' +
      '<div class="lb-task-top">' +
        '<span class="lb-task-code">' + U.escHtml(d.ticketId || 'TKT') + '</span>' +
        '<span class="lb-status-pill" style="--pill-col:' + U.escHtml(pCol) + '">' + U.escHtml(String(d.platform || 'web').toUpperCase()) + '</span>' +
        '<span class="lb-prio-dot" style="background:' + U.escHtml(prMeta.color) + '" title="' + U.escHtml(prMeta.label) + '"></span>' +
      '</div>' +
      '<div class="lb-task-title" data-inline-field="title">' + U.escHtml(d.title || 'Тикет игрока') + '</div>' +
      '<div class="lb-task-foot">' +
        '<span class="lb-ticket-author">Игрок: <strong>' + U.escHtml(d.author || 'Игрок') + '</strong></span>' +
        '<button type="button" class="lb-mini-btn" data-node-action="open-ticket">Тикеты ↗</button>' +
      '</div>' +
    '</div>';
  }

  function renderSpaceHtml(node) {
    var d = node.data || {};
    var col = d.color || (node.style && node.style.accentColor) || '#7b68ee';
    return '<div class="lb-card lb-space-card" style="--card-accent:' + U.escHtml(col) + '">' +
      '<div class="lb-space-head">' +
        '<div class="lb-space-badge" style="background:' + U.escHtml(col) + '">' + U.escHtml(d.shortLetter || 'S') + '</div>' +
        '<div class="lb-space-info">' +
          '<div class="lb-space-name" data-inline-field="name">' + U.escHtml(d.name || 'Пространство') + '</div>' +
          '<div class="lb-space-meta">' + U.escHtml(d.serverName || 'Laconio Hub') + (d.listsCount ? ' • ' + d.listsCount + ' списков' : '') + '</div>' +
        '</div>' +
      '</div>' +
      (d.description ? '<div class="lb-space-desc">' + U.escHtml(d.description) + '</div>' : '') +
    '</div>';
  }

  function renderNodeInnerHtml(node, ctx) {
    if (!node) return '';
    var d = node.data || {};
    var st = node.style || {};

    switch (node.type) {
      case 'person':
        return renderPersonHtml(node, ctx);
      case 'report':
      case 'chart':
        return renderReportOrChartHtml(node, ctx);
      case 'task':
        return renderTaskHtml(node);
      case 'ticket':
        return renderTicketHtml(node);
      case 'space':
        return renderSpaceHtml(node);

      case 'shape':
        return '<div class="lb-shape-wrap">' +
          renderShapeSvg(d.variant || 'rounded', node.w || 180, node.h || 80, st) +
          '<div class="lb-shape-text">' +
            '<div class="lb-shape-label" data-inline-field="label">' + U.escHtml(d.label || '') + '</div>' +
            (d.sublabel ? '<div class="lb-shape-sub" data-inline-field="sublabel">' + U.escHtml(d.sublabel) + '</div>' : '') +
          '</div>' +
        '</div>';

      case 'sticky':
        return '<div class="lb-sticky-card" style="background:' + U.escHtml(st.fill || '#fef9c3') + ';--sticky-accent:' + U.escHtml(st.accentColor || '#f59e0b') + '">' +
          '<div class="lb-sticky-head">' +
            '<span class="lb-sticky-title" data-inline-field="title">' + U.escHtml(d.title || 'Заметка') + '</span>' +
            (d.tag ? '<span class="lb-sticky-tag">' + U.escHtml(d.tag) + '</span>' : '') +
          '</div>' +
          '<div class="lb-sticky-body" data-inline-field="text">' + U.escHtml(d.text || '') + '</div>' +
        '</div>';

      case 'text':
        return '<div class="lb-text-node" data-inline-field="text" style="font-size:' + (Number(st.fontSize) || 18) + 'px;font-weight:' + (Number(st.fontWeight) || 700) + ';text-align:' + U.escHtml(st.align || 'left') + ';' + (st.color ? 'color:' + U.escHtml(st.color) + ';' : '') + '">' +
          U.escHtml(d.text || 'Текст') +
        '</div>';

      case 'frame':
        return '<div class="lb-frame-box" style="--frame-accent:' + U.escHtml(st.accentColor || '#7b68ee') + ';background:' + U.escHtml(st.fill || 'rgba(123,104,238,0.045)') + ';border-style:' + U.escHtml(st.borderStyle || 'dashed') + '">' +
          '<div class="lb-frame-header">' +
            '<span class="lb-frame-dot" style="background:' + U.escHtml(st.accentColor || '#7b68ee') + '"></span>' +
            '<span class="lb-frame-title" data-inline-field="title">' + U.escHtml(d.title || 'Секция') + '</span>' +
            (d.subtitle ? '<span class="lb-frame-sub">' + U.escHtml(d.subtitle) + '</span>' : '') +
          '</div>' +
        '</div>';

      case 'image': {
        var filterCss = buildImageFilterCss(node);
        var maskCss = buildMaskCss(d.mask || 'rounded', st.borderRadius);
        var sx = d.flipH ? -1 : 1;
        var sy = d.flipV ? -1 : 1;
        var transformCss = (sx !== 1 || sy !== 1) ? 'transform:scale(' + sx + ',' + sy + ');' : '';
        var blendCss = d.blendMode && d.blendMode !== 'normal' ? 'mix-blend-mode:' + U.escHtml(d.blendMode) + ';' : '';
        var shadowClass = st.shadow !== false ? ' has-shadow' : '';
        var hasImg = d.src && d.src.indexOf('__idb__:') !== 0;
        return '<div class="lb-image-card' + shadowClass + '" style="' + maskCss + blendCss + '">' +
          (hasImg
            ? '<img class="lb-image-el" src="' + U.escHtml(d.src) + '" alt="' + U.escHtml(d.caption || '') + '" draggable="false" style="filter:' + U.escHtml(filterCss) + ';' + transformCss + '" />'
            : '<div class="lb-image-placeholder">Загрузка изображения...</div>') +
          (d.caption ? '<div class="lb-image-caption" data-inline-field="caption">' + U.escHtml(d.caption) + '</div>' : '') +
        '</div>';
      }

      case 'file': {
        var ext = String(d.fileName || 'FILE').split('.').pop().toUpperCase().slice(0, 5);
        return '<div class="lb-card lb-file-card" style="--card-accent:' + U.escHtml(st.accentColor || '#3b82f6') + '">' +
          '<div class="lb-file-badge">' + U.escHtml(ext) + '</div>' +
          '<div class="lb-file-info">' +
            '<div class="lb-file-name" title="' + U.escHtml(d.fileName || '') + '">' + U.escHtml(d.fileName || 'file') + '</div>' +
            '<div class="lb-file-meta">' + U.escHtml(formatFileSize(d.fileSize)) + (d.mimeType ? ' • ' + U.escHtml(d.mimeType.split('/')[1] || d.mimeType) : '') + '</div>' +
            (d.previewText ? '<div class="lb-file-preview">' + U.escHtml(String(d.previewText).slice(0, 80)) + '</div>' : '') +
          '</div>' +
          '<button type="button" class="lb-mini-btn" data-node-action="download-file" title="Скачать файл">↓</button>' +
        '</div>';
      }

      case 'table': {
        var cols = Array.isArray(d.columns) ? d.columns : ['Колонка 1', 'Колонка 2'];
        var rows = Array.isArray(d.rows) ? d.rows : [];
        return '<div class="lb-card lb-table-card" style="--card-accent:' + U.escHtml(st.accentColor || '#5f55ee') + '">' +
          '<div class="lb-widget-title" data-inline-field="title">' + U.escHtml(d.title || 'Таблица') + '</div>' +
          '<table class="lb-mini-table"><thead><tr>' +
            cols.map(function (c) { return '<th>' + U.escHtml(c) + '</th>'; }).join('') +
          '</tr></thead><tbody>' +
            rows.map(function (r) {
              return '<tr>' + (Array.isArray(r) ? r : []).map(function (cell) { return '<td>' + U.escHtml(cell) + '</td>'; }).join('') + '</tr>';
            }).join('') +
          '</tbody></table>' +
        '</div>';
      }

      case 'checklist': {
        var items = Array.isArray(d.items) ? d.items : [];
        var doneCnt = items.filter(function (it) { return it && it.done; }).length;
        var pctC = items.length ? Math.round((doneCnt / items.length) * 100) : 0;
        return '<div class="lb-card lb-checklist-card" style="--card-accent:' + U.escHtml(st.accentColor || '#10b981') + '">' +
          '<div class="lb-checklist-head">' +
            '<span class="lb-widget-title" data-inline-field="title">' + U.escHtml(d.title || 'Чек-лист') + '</span>' +
            '<span class="lb-checklist-cnt">' + doneCnt + '/' + items.length + '</span>' +
          '</div>' +
          '<div class="lb-prog-track"><div class="lb-prog-fill" style="width:' + pctC + '%;background:' + U.escHtml(st.accentColor || '#10b981') + '"></div></div>' +
          '<div class="lb-checklist-items">' +
            items.map(function (it, idx) {
              return '<label class="lb-check-row' + (it.done ? ' is-done' : '') + '">' +
                '<input type="checkbox" data-node-action="toggle-check" data-check-index="' + idx + '"' + (it.done ? ' checked' : '') + ' />' +
                '<span>' + U.escHtml(it.text || '') + '</span>' +
              '</label>';
            }).join('') +
          '</div>' +
        '</div>';
      }

      default:
        return '<div class="lb-card">' + U.escHtml(d.title || d.label || node.type) + '</div>';
    }
  }

  // =========================================================================
  // 8. Quick Action Dispatcher (CRM Hooks)
  // =========================================================================

  function handleNodeAction(action, node, ctx, extra) {
    if (!node) return false;
    var d = node.data || {};
    var app = global.LaconioApp;

    switch (action) {
      case 'open-profile':
        if (app && typeof app.openProfileModal === 'function') {
          app.openProfileModal('profile', d.userId);
          return true;
        }
        return false;

      case 'message-user':
        if (app && typeof app.openDirectMessage === 'function' && d.userId) {
          app.openDirectMessage(d.userId, { focusInput: true });
          return true;
        }
        return false;

      case 'open-source': {
        if (!app || typeof app.openSpecialView !== 'function') return false;
        if (d.source === 'finance') { app.openSpecialView('finance-hub'); return true; }
        if (d.source === 'tickets') { app.openSpecialView('tickets-hub'); return true; }
        if (d.source === 'server') { app.openSpecialView('server-analytics'); return true; }
        return false;
      }

      case 'open-task':
        if (app && typeof app.navigateToTask === 'function' && d.taskId) {
          app.navigateToTask(d.taskId);
          return true;
        }
        return false;

      case 'open-ticket':
        if (app && typeof app.openSpecialView === 'function') {
          app.openSpecialView('tickets-hub');
          return true;
        }
        return false;

      case 'sync-node':
        syncNodeLiveData(node, ctx);
        return true;

      case 'toggle-check': {
        var idx = extra && extra.index != null ? Number(extra.index) : -1;
        if (Array.isArray(d.items) && d.items[idx]) {
          d.items[idx].done = !d.items[idx].done;
          return true;
        }
        return false;
      }

      case 'download-file': {
        if (!d.dataUrl || !global.document) return false;
        var a = global.document.createElement('a');
        a.href = d.dataUrl;
        a.download = d.fileName || 'attachment';
        global.document.body.appendChild(a);
        a.click();
        a.remove();
        return true;
      }

      default:
        return false;
    }
  }

  // =========================================================================
  // 9. Auto-Layout Algorithms & Align / Distribute Helpers
  // =========================================================================

  function computeHierarchyLevels(movableNodes, edges) {
    var idSet = {};
    movableNodes.forEach(function (n) { idSet[n.id] = n; });

    var childrenMap = {};
    var inDeg = {};
    movableNodes.forEach(function (n) {
      childrenMap[n.id] = [];
      inDeg[n.id] = 0;
    });

    (edges || []).forEach(function (e) {
      if (e && idSet[e.from] && idSet[e.to] && e.from !== e.to) {
        childrenMap[e.from].push(e.to);
        inDeg[e.to] = (inDeg[e.to] || 0) + 1;
      }
    });

    var roots = movableNodes.filter(function (n) { return inDeg[n.id] === 0; });
    if (!roots.length && movableNodes.length) {
      roots = [movableNodes[0]];
    }

    var levelOf = {};
    var queue = [];
    roots.forEach(function (r) {
      levelOf[r.id] = 0;
      queue.push(r.id);
    });

    var visitedOrder = [];
    while (queue.length) {
      var cur = queue.shift();
      visitedOrder.push(cur);
      var kids = childrenMap[cur] || [];
      kids.forEach(function (k) {
        if (levelOf[k] == null) {
          levelOf[k] = levelOf[cur] + 1;
          queue.push(k);
        }
      });
    }

    // Disconnected nodes
    var maxLvl = 0;
    Object.keys(levelOf).forEach(function (k) { if (levelOf[k] > maxLvl) maxLvl = levelOf[k]; });
    movableNodes.forEach(function (n) {
      if (levelOf[n.id] == null) {
        levelOf[n.id] = maxLvl + 1;
      }
    });

    var levels = {};
    movableNodes.forEach(function (n) {
      var lv = levelOf[n.id];
      if (!levels[lv]) levels[lv] = [];
      levels[lv].push(n);
    });

    return Object.keys(levels).map(Number).sort(function (a, b) { return a - b; }).map(function (lv) {
      return levels[lv];
    });
  }

  function applyAutoLayout(nodes, edges, mode, opts) {
    var o = opts || {};
    var list = Array.isArray(nodes) ? nodes : [];
    var movable = list.filter(function (n) {
      return n && !n.locked && !n.hidden && n.type !== 'frame';
    });
    if (!movable.length) return list;

    var gapX = o.gapX || 68;
    var gapY = o.gapY || 82;
    var startX = o.startX != null ? o.startX : 80;
    var startY = o.startY != null ? o.startY : 80;

    if (mode === 'grid') {
      var cols = o.cols || Math.max(2, Math.ceil(Math.sqrt(movable.length)));
      var colW = Math.max.apply(null, movable.map(function (n) { return n.w || 260; })) + gapX;
      var rowH = Math.max.apply(null, movable.map(function (n) { return n.h || 160; })) + gapY;
      movable.forEach(function (n, idx) {
        var c = idx % cols;
        var r = Math.floor(idx / cols);
        n.x = Math.round(startX + c * colW);
        n.y = Math.round(startY + r * rowH);
      });
      return list;
    }

    var levels = computeHierarchyLevels(movable, edges);

    if (mode === 'tree-down') {
      var maxRowW = 0;
      var rowWidths = levels.map(function (row) {
        var total = row.reduce(function (acc, n) { return acc + (n.w || 240); }, 0) + Math.max(0, row.length - 1) * gapX;
        if (total > maxRowW) maxRowW = total;
        return total;
      });
      var curY = startY;
      levels.forEach(function (row, rIdx) {
        var curX = startX + (maxRowW - rowWidths[rIdx]) / 2;
        var maxH = 0;
        row.forEach(function (n) {
          n.x = Math.round(curX);
          n.y = Math.round(curY);
          curX += (n.w || 240) + gapX;
          if ((n.h || 140) > maxH) maxH = (n.h || 140);
        });
        curY += maxH + gapY;
      });
      return list;
    }

    if (mode === 'tree-right') {
      var maxColH = 0;
      var colHeights = levels.map(function (col) {
        var total = col.reduce(function (acc, n) { return acc + (n.h || 150); }, 0) + Math.max(0, col.length - 1) * gapY;
        if (total > maxColH) maxColH = total;
        return total;
      });
      var curX = startX;
      levels.forEach(function (col, cIdx) {
        var curY = startY + (maxColH - colHeights[cIdx]) / 2;
        var maxW = 0;
        col.forEach(function (n) {
          n.x = Math.round(curX);
          n.y = Math.round(curY);
          curY += (n.h || 150) + gapY;
          if ((n.w || 240) > maxW) maxW = (n.w || 240);
        });
        curX += maxW + gapX + 20;
      });
      return list;
    }

    if (mode === 'radial') {
      var centerX = o.centerX != null ? o.centerX : 620;
      var centerY = o.centerY != null ? o.centerY : 420;
      var baseRing = 300;
      levels.forEach(function (ring, rIdx) {
        if (rIdx === 0 && ring.length === 1) {
          var root = ring[0];
          root.x = Math.round(centerX - (root.w || 240) / 2);
          root.y = Math.round(centerY - (root.h || 140) / 2);
          return;
        }
        var radius = rIdx === 0 ? 180 : baseRing * rIdx;
        var step = (Math.PI * 2) / Math.max(1, ring.length);
        ring.forEach(function (n, idx) {
          var angle = -Math.PI / 2 + idx * step;
          n.x = Math.round(centerX + Math.cos(angle) * radius - (n.w || 240) / 2);
          n.y = Math.round(centerY + Math.sin(angle) * radius - (n.h || 140) / 2);
        });
      });
      return list;
    }

    return list;
  }

  function alignNodes(nodes, selectedIds, alignment) {
    var selSet = {};
    (selectedIds || []).forEach(function (id) { selSet[id] = true; });
    var targets = (nodes || []).filter(function (n) { return n && selSet[n.id] && !n.locked; });
    if (targets.length < 2) return targets;

    var minX = Math.min.apply(null, targets.map(function (n) { return n.x; }));
    var maxX = Math.max.apply(null, targets.map(function (n) { return n.x + (n.w || 180); }));
    var minY = Math.min.apply(null, targets.map(function (n) { return n.y; }));
    var maxY = Math.max.apply(null, targets.map(function (n) { return n.y + (n.h || 80); }));
    var midX = (minX + maxX) / 2;
    var midY = (minY + maxY) / 2;

    switch (alignment) {
      case 'left':
        targets.forEach(function (n) { n.x = Math.round(minX); });
        break;
      case 'center':
        targets.forEach(function (n) { n.x = Math.round(midX - (n.w || 180) / 2); });
        break;
      case 'right':
        targets.forEach(function (n) { n.x = Math.round(maxX - (n.w || 180)); });
        break;
      case 'top':
        targets.forEach(function (n) { n.y = Math.round(minY); });
        break;
      case 'middle':
        targets.forEach(function (n) { n.y = Math.round(midY - (n.h || 80) / 2); });
        break;
      case 'bottom':
        targets.forEach(function (n) { n.y = Math.round(maxY - (n.h || 80)); });
        break;
      case 'distribute-h': {
        if (targets.length < 3) break;
        var sortedX = targets.slice().sort(function (a, b) { return a.x - b.x; });
        var totalW = sortedX.reduce(function (s, n) { return s + (n.w || 180); }, 0);
        var spanX = (sortedX[sortedX.length - 1].x + (sortedX[sortedX.length - 1].w || 180)) - sortedX[0].x;
        var gapH = (spanX - totalW) / (sortedX.length - 1);
        var cursorX = sortedX[0].x;
        sortedX.forEach(function (n) {
          n.x = Math.round(cursorX);
          cursorX += (n.w || 180) + gapH;
        });
        break;
      }
      case 'distribute-v': {
        if (targets.length < 3) break;
        var sortedY = targets.slice().sort(function (a, b) { return a.y - b.y; });
        var totalH = sortedY.reduce(function (s, n) { return s + (n.h || 80); }, 0);
        var spanY = (sortedY[sortedY.length - 1].y + (sortedY[sortedY.length - 1].h || 80)) - sortedY[0].y;
        var gapV = (spanY - totalH) / (sortedY.length - 1);
        var cursorY = sortedY[0].y;
        sortedY.forEach(function (n) {
          n.y = Math.round(cursorY);
          cursorY += (n.h || 80) + gapV;
        });
        break;
      }
    }
    return targets;
  }

  Core.Nodes = {
    NODE_TYPES: NODE_TYPES,
    PERSON_PRESETS: PERSON_PRESETS,
    PERSON_FIELDS: PERSON_FIELDS,
    SHAPE_VARIANTS: SHAPE_VARIANTS,
    CHART_TYPES: CHART_TYPES,
    REPORT_SOURCES: REPORT_SOURCES,
    IMAGE_MASKS: IMAGE_MASKS,
    BLEND_MODES: BLEND_MODES,
    ACCENT_PALETTE: ACCENT_PALETTE,
    TASK_STATUS_META: TASK_STATUS_META,
    PRIORITY_META: PRIORITY_META,
    createNode: createNode,
    createPersonNode: createPersonNode,
    createReportNode: createReportNode,
    createTaskNode: createTaskNode,
    createTicketNode: createTicketNode,
    createSpaceNode: createSpaceNode,
    reassignPersonNode: reassignPersonNode,
    getCrmUsers: getCrmUsers,
    getFinanceSummary: getFinanceSummary,
    getTicketsSummary: getTicketsSummary,
    getTasksSummary: getTasksSummary,
    getServerSummary: getServerSummary,
    syncNodeLiveData: syncNodeLiveData,
    syncBoardLiveNodes: syncBoardLiveNodes,
    getCrmCatalog: getCrmCatalog,
    buildImageFilterCss: buildImageFilterCss,
    renderChartSvg: renderChartSvg,
    renderNodeInnerHtml: renderNodeInnerHtml,
    handleNodeAction: handleNodeAction,
    applyAutoLayout: applyAutoLayout,
    alignNodes: alignNodes
  };
})(typeof window !== 'undefined' ? window : globalThis);
