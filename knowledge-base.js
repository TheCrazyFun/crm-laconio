/* ==========================================================================
   Hub Laconio — Knowledge Base Module (knowledge-base.js v0.46.0)
   PolitMine-inspired calm wiki design + Notion block editor + GitBook tree
   Exposes window.LaconioKnowledgeBase
   ========================================================================== */
(function () {
  'use strict';

  const ACCESS_RANK = { none: 0, view: 1, comment: 2, edit: 3 };
  const ACCESS_LABELS = {
    edit: 'Редактирование',
    comment: 'Комментирование',
    view: 'Просмотр',
    none: 'Нет доступа'
  };

  const STATUS_OPTIONS = [
    { id: 'published', label: 'Актуально', color: '#16a34a' },
    { id: 'in_progress', label: 'В работе', color: '#2563eb' },
    { id: 'review', label: 'На проверке', color: '#d97706' },
    { id: 'draft', label: 'Черновик', color: '#6c707c' },
    { id: 'outdated', label: 'Устарело', color: '#dc2626' },
    { id: 'archived', label: 'Архив', color: '#8a8f9c' }
  ];

  const PRIORITY_OPTIONS = [
    { id: 'critical', label: 'Критичный', color: '#dc2626' },
    { id: 'high', label: 'Высокий', color: '#d97706' },
    { id: 'medium', label: 'Средний', color: '#2563eb' },
    { id: 'low', label: 'Низкий', color: '#6c707c' },
    { id: 'none', label: 'Без приоритета', color: '#8a8f9c' }
  ];

  const DOC_TYPES = [
    { id: 'mechanic', label: 'Механика', icon: 'cog' },
    { id: 'plugin', label: 'Плагин', icon: 'plug' },
    { id: 'craft', label: 'Крафты', icon: 'hammer' },
    { id: 'event', label: 'Ивент', icon: 'calendar' },
    { id: 'concept', label: 'Концепция', icon: 'compass' },
    { id: 'guide', label: 'Гайд', icon: 'book' },
    { id: 'note', label: 'Заметка', icon: 'lightbulb' }
  ];

  const AI_POLICIES = [
    {
      id: 'allow',
      symbol: '✦',
      short: 'ИИ: Читает',
      label: 'Разрешено (полный контекст)',
      desc: 'ИИ-агент читает весь документ, таблицы, рецепты и блоки.'
    },
    {
      id: 'summary',
      symbol: '◐',
      short: 'ИИ: Сводка',
      label: 'Только сводка',
      desc: 'ИИ видит только название, статус, теги и краткое описание.'
    },
    {
      id: 'deny',
      symbol: '⊘',
      short: 'ИИ: Запрет',
      label: 'Запрещено для ИИ',
      desc: 'Документ полностью скрыт от ИИ-агента и его контекста.'
    }
  ];

  const COVER_PRESETS = [
    { id: '', label: 'Без обложки' },
    { id: 'stone', label: 'Камень' },
    { id: 'slate', label: 'Графит' },
    { id: 'forest', label: 'Шалфей' },
    { id: 'ocean', label: 'Океан' },
    { id: 'amber', label: 'Янтарь' }
  ];

  const CATEGORY_ICONS = [
    'cog', 'plug', 'hammer', 'calendar', 'compass', 'book',
    'shield', 'sword', 'layers', 'database', 'code', 'terminal',
    'sparkles', 'flame', 'map', 'trophy', 'users', 'bolt',
    'wrench', 'flask', 'chart', 'coins', 'gem', 'key'
  ];

  const PAGE_EMOJI_PICKS = ['📘', '⚙️', '🧩', '🔨', '⚔️', '🏰', '🍳', '🌾', '🧭', '📋', '💡', '🛡️', '📊', '🚀', '🧪', '📌', '🔧', '💎'];

  const CALLOUT_TONES = [
    { id: 'info', label: 'Инфо', icon: 'ℹ️' },
    { id: 'tip', label: 'Совет', icon: '✅' },
    { id: 'warning', label: 'Важно', icon: '⚠️' },
    { id: 'danger', label: 'Риск', icon: '🚨' },
    { id: 'ai_rule', label: 'Правило ИИ', icon: '✦' }
  ];

  const CODE_LANGS = ['yaml', 'json', 'kotlin', 'java', 'bash', 'sql', 'text'];

  const QUICK_ADD_BLOCKS = [
    { type: 'heading', label: '+ Заголовок' },
    { type: 'text', label: '+ Текст' },
    { type: 'table', label: '+ Таблица' },
    { type: 'recipes', label: '+ Рецепты' },
    { type: 'cards_grid', label: '+ Карточки' },
    { type: 'callout', label: '+ Выноска' },
    { type: 'code', label: '+ Код' }
  ];

  const BLOCK_PALETTE_GROUPS = [
    {
      title: 'Базовые блоки',
      items: [
        { type: 'heading', short: 'H2', label: 'Заголовок раздела' },
        { type: 'text', short: '¶', label: 'Текст / Markdown' },
        { type: 'callout', short: '!', label: 'Выноска / Правило' },
        { type: 'checklist', short: '☑', label: 'Чек-лист' },
        { type: 'toggle', short: '▸', label: 'Спойлер / Аккордеон' },
        { type: 'divider', short: '—', label: 'Разделитель' }
      ]
    },
    {
      title: 'Сервер и данные',
      items: [
        { type: 'recipes', short: '⚗', label: 'Таблица рецептов' },
        { type: 'table', short: '⊞', label: 'Таблица данных' },
        { type: 'cards_grid', short: '▤', label: 'Сетка карточек' },
        { type: 'code', short: '</>', label: 'Код / YAML-конфиг' },
        { type: 'event_meta', short: '◆', label: 'Сводка ивента' },
        { type: 'timeline', short: '⋮', label: 'Хроника / Этапы' },
        { type: 'pain_points', short: '⚑', label: 'Проблемы и риски' }
      ]
    }
  ];

  const PAGE_TEMPLATES = [
    {
      id: 'blank',
      title: 'Пустая страница',
      desc: 'Чистый лист с заголовком и текстом',
      docType: 'note',
      icon: '📘',
      buildBlocks: () => [{ id: uid('blk'), type: 'text', body: '' }]
    },
    {
      id: 'plugin',
      title: 'Плагин сервера',
      desc: 'Команды, права (permissions), YAML-конфиг и нюансы',
      docType: 'plugin',
      icon: '🧩',
      buildBlocks: () => [
        { id: uid('blk'), type: 'heading', icon: '📋', level: 2, text: 'Команды и права' },
        {
          id: uid('blk'),
          type: 'table',
          title: 'Список команд',
          headers: ['Команда', 'Permission', 'Действие'],
          rows: [
            ['/plugin reload', 'laconio.plugin.admin', 'Перезагрузить конфиг без рестарта'],
            ['/plugin info', 'laconio.plugin.user', 'Показать статус механики']
          ]
        },
        { id: uid('blk'), type: 'heading', icon: '⚙️', level: 2, text: 'Конфигурация (config.yml)' },
        { id: uid('blk'), type: 'code', lang: 'yaml', title: 'plugins/MyPlugin/config.yml', code: 'enabled: true\ndebug: false\nlimits:\n  max-per-chunk: 24\n' },
        { id: uid('blk'), type: 'heading', icon: '💡', level: 2, text: 'Нюансы и ограничения' },
        { id: uid('blk'), type: 'text', body: '- Проверять нагрузку на TPS перед обновлением на прод.\n- Все правки баланса фиксировать в коммите и здесь.' }
      ]
    },
    {
      id: 'mechanic',
      title: 'Механика и крафты',
      desc: 'Описание системы, таблица рецептов, материалы и правила',
      docType: 'craft',
      icon: '🔨',
      buildBlocks: () => [
        { id: uid('blk'), type: 'heading', icon: '⚙️', level: 2, text: 'Как работает механика' },
        { id: uid('blk'), type: 'text', body: 'Опишите, как механика встроена в экономику сервера и зачем она нужна игрокам.' },
        {
          id: uid('blk'),
          type: 'recipes',
          title: 'Таблица рецептов',
          headers: ['Предмет', 'Станция', 'Ингредиенты', 'Время', 'Статус баланса'],
          rows: [
            { id: uid('rcp'), flagged: false, cells: ['Новый компонент', 'Сборочный станок', '2× Сталь, 1× Медь', '20 сек', 'Черновик'] }
          ]
        },
        {
          id: uid('blk'),
          type: 'cards_grid',
          title: 'Материалы и компоненты',
          items: [{ name: 'Базовый ресурс', badge: 'Т1', sub: 'Добыча / шахты', desc: 'Основной входной материал.' }]
        },
        { id: uid('blk'), type: 'callout', tone: 'ai_rule', title: 'Правило для команды и ИИ', body: 'Не вводить новые руды/сплавы, если задачу решает существующий ресурс.' }
      ]
    },
    {
      id: 'event',
      title: 'Ивент / Отчёт',
      desc: 'Карточка ивента, хроника, награды и выводы',
      docType: 'event',
      icon: '⚔️',
      buildBlocks: () => [
        {
          id: uid('blk'),
          type: 'event_meta',
          title: 'Сводка ивента',
          data: { dates: 'Укажите даты проведения', playersCount: '— уникальных / пик —', goal: 'Цель ивента', outcome: 'Итоги и выводы' }
        },
        {
          id: uid('blk'),
          type: 'timeline',
          title: 'Хроника',
          items: [
            { day: 'День 1', text: 'Открытие и старт активности.' },
            { day: 'Финал', text: 'Подведение итогов и выдача наград.' }
          ]
        },
        {
          id: uid('blk'),
          type: 'table',
          title: 'Награды',
          headers: ['Место / Роль', 'Награда', 'Примечание'],
          rows: [['1 место', 'Титул + ресурсы', 'Выдаётся командой']]
        }
      ]
    },
    {
      id: 'guide',
      title: 'Концепция / Гайд',
      desc: 'Пошаговое руководство, выноска и чек-лист',
      docType: 'guide',
      icon: '🧭',
      buildBlocks: () => [
        { id: uid('blk'), type: 'callout', tone: 'tip', title: 'Главная идея', body: 'Кратко сформулируйте, зачем существует эта система или инструкция.' },
        { id: uid('blk'), type: 'heading', icon: '🚀', level: 2, text: 'Основные шаги' },
        { id: uid('blk'), type: 'text', body: '1. Опишите первый шаг.\n2. Опишите второй шаг.' },
        {
          id: uid('blk'),
          type: 'checklist',
          title: 'Чек-лист',
          items: [
            { id: uid('ci'), text: 'Проверить актуальность данных', done: false },
            { id: uid('ci'), text: 'Согласовать с командой', done: false }
          ]
        }
      ]
    }
  ];

  // Ephemeral UI State — Default to calm READING mode (PolitMine style)
  const ui = {
    container: null,
    ctx: null,
    shellEl: null,
    searchOpen: false,
    searchQuery: '',
    quickFilter: 'all', // 'all' | 'fav' | 'ai_allow' | 'ai_deny'
    statusFilter: 'all',
    priorityFilter: 'all',
    showLocked: true,
    sidebarCollapsed: false,
    rightCollapsed: false,
    rightPane: 'toc', // 'toc' | 'settings' | 'comments'
    mode: 'read', // 'read' by default for calm PolitMine UX
    collapsedCats: new Set(),
    collapsedPages: new Set(),
    commentsFilter: 'all',
    paletteOpen: false,
    iconPickerOpen: false,
    moreMenuOpen: false,
    treeMenuPageId: null,
    ssotPickerOpen: false,
    ssotPickerQuery: '',
    lastFocusedFieldMeta: null,
    historyOpen: true,
    addLinkOpen: false,
    modal: null,
    dragArticleId: null,
    persistTimer: null,
    docKeyBound: null,
    scrollRaf: null,
    activeTocId: null,
    tagDraft: ''
  };

  // =========================================================================
  // Core Helpers
  // =========================================================================

  function uid(prefix) {
    return `${prefix || 'kb'}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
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
    if (ui.ctx && typeof ui.ctx.iconSvg === 'function') {
      return ui.ctx.iconSvg(name, size || 14);
    }
    return '';
  }

  function getStatusMeta(id) {
    return STATUS_OPTIONS.find((s) => s.id === id) || STATUS_OPTIONS[0];
  }

  function getPriorityMeta(id) {
    return PRIORITY_OPTIONS.find((p) => p.id === id) || PRIORITY_OPTIONS[2];
  }

  function getDocTypeMeta(id) {
    return DOC_TYPES.find((t) => t.id === id) || DOC_TYPES[0];
  }

  function getAiMeta(id) {
    return AI_POLICIES.find((p) => p.id === id) || AI_POLICIES[0];
  }

  function isEmoji(str) {
    return Boolean(str && /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(str));
  }

  function renderPageIconHtml(art, size) {
    const ic = (art && art.icon) || '';
    if (isEmoji(ic)) {
      return `<span style="font-size:${size ? size + 2 : 16}px;line-height:1">${esc(ic)}</span>`;
    }
    if (ic) return icon(ic, size || 15);
    const dt = getDocTypeMeta(art && art.docType);
    return icon(dt.icon || 'book', size || 15);
  }

  function getDefaultRolePerms(roles) {
    const map = { owner: 'edit', partner: 'comment', coder: 'edit', moderator: 'view', designer: 'comment' };
    if (Array.isArray(roles)) {
      for (const r of roles) {
        if (!r || !r.id) continue;
        if (r.isOwner || r.id === 'owner') map[r.id] = 'edit';
        else if (!map[r.id]) map[r.id] = r.defaultWorkspaceAccess || 'view';
      }
    }
    return map;
  }

  function safeUrl(raw) {
    const u = String(raw || '').trim();
    if (!u) return '';
    if (/^(https?:\/\/|mailto:|\.\/|\/)/i.test(u)) return u;
    return '';
  }

  function renderSsotTokensInHtml(htmlStr) {
    if (!htmlStr || htmlStr.indexOf('{{') === -1) return htmlStr;
    const core = window.LaconioSSOTCore;
    const srv = ui.ctx && ui.ctx.server;
    if (!core || !srv) return htmlStr;
    return htmlStr.replace(/\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\.([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g, (match, oKey, fKey) => {
      const res = core.resolveToken(srv, oKey, fKey);
      if (!res.found) return `<span class="kbw-ssot-chip is-missing" title="Переменная SSOT не найдена">${esc(match)}</span>`;
      const title = `SSOT: ${oKey}.${fKey} (v${res.version})${res.isFormula ? ' · формула' : ''} · клик — открыть объект`;
      return `<button type="button" class="kbw-ssot-chip ${res.isFormula ? 'is-formula' : ''}" data-kbw-open-ssot="${esc(res.object.id)}" title="${esc(title)}"><span class="kbw-ssot-dot"></span><span>${esc(res.formatted)}</span></button>`;
    });
  }

  function renderInlineMd(text) {
    let s = esc(text == null ? '' : text);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (m, label, url) => {
      const cleaned = safeUrl(url);
      if (!cleaned) return label;
      return `<a href="${cleaned}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    });
    return renderSsotTokensInHtml(s);
  }

  function renderMarkdownBlock(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return '<p style="color:var(--text-muted);font-style:italic">Пустой текстовый блок</p>';
    const lines = text.split(/\r?\n/);
    const out = [];
    let listType = null;
    let paraBuf = [];
    const flushPara = () => {
      if (paraBuf.length) {
        out.push(`<p>${paraBuf.map(renderInlineMd).join('<br />')}</p>`);
        paraBuf = [];
      }
    };
    const flushList = () => {
      if (listType) {
        out.push(`</${listType}>`);
        listType = null;
      }
    };
    for (const rawLine of lines) {
      const line = rawLine.trimEnd();
      const ulMatch = line.match(/^\s*[-*•]\s+(.+)$/);
      const olMatch = line.match(/^\s*\d+[.)]\s+(.+)$/);
      if (ulMatch) {
        flushPara();
        if (listType !== 'ul') { flushList(); out.push('<ul>'); listType = 'ul'; }
        out.push(`<li>${renderInlineMd(ulMatch[1])}</li>`);
      } else if (olMatch) {
        flushPara();
        if (listType !== 'ol') { flushList(); out.push('<ol>'); listType = 'ol'; }
        out.push(`<li>${renderInlineMd(olMatch[1])}</li>`);
      } else if (!line.trim()) {
        flushPara();
        flushList();
      } else {
        flushList();
        paraBuf.push(line);
      }
    }
    flushPara();
    flushList();
    return out.join('');
  }

  function formatNowLabel() {
    const d = new Date();
    return `Сегодня, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function getModelBadgeClass(name) {
    const n = String(name || '').toLowerCase();
    if (n.includes('gemini')) return 'model-gemini';
    if (n.includes('claude')) return 'model-claude';
    if (n.includes('gpt')) return 'model-gpt';
    return '';
  }

  function autoResizeTextarea(el) {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, 26)}px`;
  }

  // =========================================================================
  // Data Normalization, RBAC, AI Policy & Plain-Text Extraction
  // =========================================================================

  function inferDocType(art) {
    if (!art) return 'note';
    if (art.docType) return art.docType;
    if (art.categoryId === 'events' || art.meta) return 'event';
    if (art.categoryId === 'concept' || art.painPoints) return 'concept';
    if (art.recipeTable) return 'craft';
    if ((art.title || '').toLowerCase().includes('плагин')) return 'plugin';
    if (art.categoryId === 'mechanics') return 'mechanic';
    return 'note';
  }

  function hydrateBlocksFromLegacy(art) {
    const blocks = [];
    if (art.meta && typeof art.meta === 'object') {
      blocks.push({
        id: `blk-meta-${art.id}`,
        type: 'event_meta',
        title: 'Сводка ивента',
        data: { dates: art.meta.dates || '', playersCount: art.meta.playersCount || '', goal: art.meta.goal || '', outcome: art.meta.outcome || '' }
      });
    }
    if (art.recipeTable && Array.isArray(art.recipeTable.rows)) {
      blocks.push({
        id: `blk-recipes-${art.id}`,
        type: 'recipes',
        title: 'Таблица параметров и рецептов (живой синк)',
        bindLiveRecipeTable: true
      });
    }
    if (Array.isArray(art.materials) && art.materials.length) {
      blocks.push({
        id: `blk-mat-${art.id}`,
        type: 'cards_grid',
        title: 'Материалы и компоненты',
        items: art.materials.map((m) => ({ name: m.name || '', badge: m.tier || '', sub: m.source || '', desc: m.note || '' }))
      });
    }
    if (Array.isArray(art.stations) && art.stations.length) {
      blocks.push({
        id: `blk-st-${art.id}`,
        type: 'cards_grid',
        title: 'Станции и модули',
        items: art.stations.map((st) => ({ name: st.name || '', badge: st.power || st.tier || '', sub: st.tier && st.power ? st.tier : '', desc: st.role || '' }))
      });
    }
    if (Array.isArray(art.timeline) && art.timeline.length) {
      blocks.push({
        id: `blk-tl-${art.id}`,
        type: 'timeline',
        title: 'Хроника',
        items: art.timeline.map((t) => ({ day: t.day || '', text: t.text || '' }))
      });
    }
    if (Array.isArray(art.painPoints) && art.painPoints.length) {
      blocks.push({
        id: `blk-pp-${art.id}`,
        type: 'pain_points',
        title: 'История проблем комьюнити',
        items: art.painPoints.map((pp) => ({ id: pp.id || uid('pp'), severity: pp.severity || 'medium', title: pp.title || '', status: pp.status || '', context: pp.context || '' }))
      });
    }
    if (Array.isArray(art.sections) && art.sections.length) {
      art.sections.forEach((sec, idx) => {
        if (sec.heading) blocks.push({ id: `blk-h-${art.id}-${idx}`, type: 'heading', level: 2, text: sec.heading });
        if (sec.body != null && sec.body !== '') blocks.push({ id: `blk-t-${art.id}-${idx}`, type: 'text', body: sec.body });
      });
    }
    if (!blocks.length) blocks.push({ id: uid('blk'), type: 'text', body: '' });
    return blocks;
  }

  function normalizeKnowledgeBase(srv, roles) {
    if (!srv) return { categories: [], articles: [] };
    if (!srv.knowledgeBase || typeof srv.knowledgeBase !== 'object') {
      srv.knowledgeBase = { categories: [], articles: [] };
    }
    const kb = srv.knowledgeBase;
    if (!Array.isArray(kb.categories)) kb.categories = [];
    if (!Array.isArray(kb.articles)) kb.articles = [];
    const defaultPerms = getDefaultRolePerms(roles);

    kb.categories.forEach((cat, idx) => {
      if (!cat.id) cat.id = uid('cat');
      if (!cat.name) cat.name = 'Раздел';
      if (!cat.icon) cat.icon = 'folder';
      if (typeof cat.description !== 'string') cat.description = '';
      if (typeof cat.order !== 'number') cat.order = idx;
      if (!cat.defaultAiAccess) cat.defaultAiAccess = 'allow';
      if (!cat.defaultPermissions || typeof cat.defaultPermissions !== 'object') {
        cat.defaultPermissions = Object.assign({}, defaultPerms);
      } else {
        Object.keys(defaultPerms).forEach((rid) => {
          if (!cat.defaultPermissions[rid]) cat.defaultPermissions[rid] = defaultPerms[rid];
        });
      }
      cat.defaultPermissions.owner = 'edit';
    });

    const catMap = new Map(kb.categories.map((c) => [c.id, c]));
    const fallbackCatId = kb.categories[0] ? kb.categories[0].id : null;

    kb.articles.forEach((art, idx) => {
      if (!art.id) art.id = uid('kb');
      if (!art.categoryId || (fallbackCatId && !catMap.has(art.categoryId))) art.categoryId = fallbackCatId || 'mechanics';
      if (typeof art.parentId === 'undefined') art.parentId = null;
      if (typeof art.order !== 'number') art.order = idx;
      const cat = catMap.get(art.categoryId);
      art.docType = inferDocType(art);
      if (!art.icon) art.icon = (cat && cat.icon) || getDocTypeMeta(art.docType).icon || 'book';
      if (typeof art.cover !== 'string') art.cover = '';
      if (!art.status) art.status = 'published';
      if (!art.priority) art.priority = art.id === 'kb-factories' || art.id === 'kb-concept' ? 'high' : 'medium';
      if (typeof art.favorite !== 'boolean') art.favorite = false;
      if (!art.aiAccess) art.aiAccess = (cat && cat.defaultAiAccess) || 'allow';
      if (typeof art.aiNote !== 'string') art.aiNote = '';
      if (!art.permissions || typeof art.permissions !== 'object') {
        art.permissions = Object.assign({}, (cat && cat.defaultPermissions) || defaultPerms);
      } else {
        const baseP = (cat && cat.defaultPermissions) || defaultPerms;
        Object.keys(baseP).forEach((rid) => {
          if (!art.permissions[rid]) art.permissions[rid] = baseP[rid];
        });
      }
      art.permissions.owner = 'edit';
      if (!Array.isArray(art.tags)) art.tags = [];
      if (typeof art.repoPath !== 'string') art.repoPath = '';
      if (typeof art.autoSync !== 'boolean') art.autoSync = false;
      if (typeof art.summary !== 'string') art.summary = '';
      if (!Array.isArray(art.blocks) || !art.blocks.length) art.blocks = hydrateBlocksFromLegacy(art);
      if (!Array.isArray(art.comments)) art.comments = [];
      if (!Array.isArray(art.aiContextLinks)) art.aiContextLinks = [];
      if (!Array.isArray(art.autoUpdateHistory)) art.autoUpdateHistory = [];
    });

    const artIds = new Set(kb.articles.map((a) => a.id));
    kb.articles.forEach((art) => {
      if (art.parentId && (!artIds.has(art.parentId) || art.parentId === art.id)) art.parentId = null;
    });
    return kb;
  }

  function getAiAccessPolicy(art, category) {
    const val = (art && art.aiAccess) || (category && category.defaultAiAccess) || 'allow';
    return val === 'deny' || val === 'summary' ? val : 'allow';
  }

  function getEffectiveArticleAccess(art, roleId, roles, branchAccess, category) {
    const roleObj = Array.isArray(roles) ? roles.find((r) => r && r.id === roleId) : null;
    if (roleId === 'owner' || (roleObj && roleObj.isOwner)) return 'edit';
    let docPerm = (art && art.permissions && art.permissions[roleId])
      || (category && category.defaultPermissions && category.defaultPermissions[roleId])
      || (roleObj && roleObj.defaultWorkspaceAccess)
      || 'view';
    if (!(docPerm in ACCESS_RANK)) docPerm = 'view';
    const bPerm = branchAccess && branchAccess in ACCESS_RANK ? branchAccess : 'edit';
    return ACCESS_RANK[docPerm] <= ACCESS_RANK[bPerm] ? docPerm : bPerm;
  }

  function extractArticlePlainText(art) {
    if (!art) return '';
    const parts = [art.title || '', art.subtitle || '', art.summary || '', (art.tags || []).join(' ')];
    if (Array.isArray(art.blocks)) {
      for (const blk of art.blocks) {
        if (!blk) continue;
        if (blk.title) parts.push(blk.title);
        if (blk.text) parts.push(blk.text);
        if (blk.body) parts.push(blk.body);
        if (blk.code) parts.push(blk.code);
        if (blk.type === 'recipes') {
          const table = blk.bindLiveRecipeTable && art.recipeTable ? art.recipeTable : blk;
          if (Array.isArray(table.rows)) table.rows.forEach((r) => { if (Array.isArray(r.cells)) parts.push(r.cells.join(' ')); });
        }
        if (blk.type === 'table' && Array.isArray(blk.rows)) blk.rows.forEach((r) => { if (Array.isArray(r)) parts.push(r.join(' ')); });
        if (blk.type === 'cards_grid' && Array.isArray(blk.items)) blk.items.forEach((it) => parts.push(`${it.name || ''} ${it.badge || ''} ${it.sub || ''} ${it.desc || ''}`));
        if (blk.type === 'timeline' && Array.isArray(blk.items)) blk.items.forEach((it) => parts.push(`${it.day || ''} ${it.text || ''}`));
        if (blk.type === 'pain_points' && Array.isArray(blk.items)) blk.items.forEach((it) => parts.push(`${it.title || ''} ${it.status || ''} ${it.context || ''}`));
        if (blk.type === 'checklist' && Array.isArray(blk.items)) blk.items.forEach((it) => parts.push(it.text || ''));
        if (blk.type === 'event_meta' && blk.data) parts.push(`${blk.data.dates || ''} ${blk.data.playersCount || ''} ${blk.data.goal || ''} ${blk.data.outcome || ''}`);
      }
    } else if (Array.isArray(art.sections)) {
      art.sections.forEach((s) => parts.push(`${s.heading || ''} ${s.body || ''}`));
    }
    const joined = parts.filter(Boolean).join('\n');
    const core = window.LaconioSSOTCore;
    const srv = ui.ctx && ui.ctx.server;
    return core && srv ? core.resolveTokensInText(srv, joined) : joined;
  }

  function syncLegacyFieldsFromBlocks(art) {
    if (!art || !Array.isArray(art.blocks)) return;
    const sections = [];
    let currentHeading = '';
    let buf = [];
    const flush = () => {
      const body = buf.join('\n\n').trim();
      if (currentHeading || body) sections.push({ heading: currentHeading || 'Описание', body });
      buf = [];
    };
    for (const blk of art.blocks) {
      if (blk.type === 'heading') { flush(); currentHeading = String(blk.text || '').trim(); }
      else if (blk.type === 'text' || blk.type === 'toggle') { if (blk.body && String(blk.body).trim()) buf.push(String(blk.body).trim()); }
      else if (blk.type === 'callout') { const t = [blk.title, blk.body].filter(Boolean).join(': '); if (t) buf.push(t); }
      else if (blk.type === 'event_meta' && blk.data) art.meta = Object.assign({}, blk.data);
    }
    flush();
    if (sections.length) art.sections = sections;
  }

  function touchArticle(art) {
    if (!art) return;
    art.updatedAt = formatNowLabel();
    const u = ui.ctx && ui.ctx.currentUser;
    if (u && u.name) art.updatedBy = u.name;
    syncLegacyFieldsFromBlocks(art);
    schedulePersist();
  }

  function schedulePersist() {
    if (ui.persistTimer) clearTimeout(ui.persistTimer);
    ui.persistTimer = setTimeout(() => {
      ui.persistTimer = null;
      if (ui.ctx && typeof ui.ctx.persist === 'function') { try { ui.ctx.persist(); } catch (_) {} }
    }, 280);
  }

  function persistNow() {
    if (ui.persistTimer) { clearTimeout(ui.persistTimer); ui.persistTimer = null; }
    if (ui.ctx && typeof ui.ctx.persist === 'function') { try { ui.ctx.persist(); } catch (_) {} }
  }

  function getKb() { return normalizeKnowledgeBase(ui.ctx && ui.ctx.server, (ui.ctx && ui.ctx.roles) || []); }
  function getSortedCategories(kb) { return (kb.categories || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0)); }
  function getActiveRoleId() { return (ui.ctx && ui.ctx.activeRoleId) || 'owner'; }
  function getRoles() { return (ui.ctx && ui.ctx.roles) || []; }
  function getBranchAccess() { return (ui.ctx && ui.ctx.branchAccess) || 'edit'; }
  function getArticleById(id) { return getKb().articles.find((a) => a.id === id) || null; }
  function getCategoryById(id) { return getKb().categories.find((c) => c.id === id) || null; }

  function getDescendantIds(artId, articles) {
    const out = new Set();
    const visit = (pid) => {
      for (const a of articles) {
        if (a.parentId === pid && !out.has(a.id)) { out.add(a.id); visit(a.id); }
      }
    };
    visit(artId);
    return out;
  }

  function hasActiveFilter() {
    return ui.quickFilter !== 'all' || ui.statusFilter !== 'all' || ui.priorityFilter !== 'all';
  }

  function matchesFilters(art, cat, effAccess, ignoreQuery) {
    if (!ui.showLocked && effAccess === 'none') return false;
    if (ui.quickFilter === 'fav' && !art.favorite) return false;
    if (ui.quickFilter === 'ai_allow' && getAiAccessPolicy(art, cat) === 'deny') return false;
    if (ui.quickFilter === 'ai_deny' && getAiAccessPolicy(art, cat) !== 'deny') return false;
    if (ui.statusFilter !== 'all' && art.status !== ui.statusFilter) return false;
    if (ui.priorityFilter !== 'all' && art.priority !== ui.priorityFilter) return false;
    if (!ignoreQuery) {
      const q = (ui.searchQuery || '').trim().toLowerCase();
      if (q && !extractArticlePlainText(art).toLowerCase().includes(q)) return false;
    }
    return true;
  }

  function getOrderedAccessibleArticles(kb) {
    const cats = getSortedCategories(kb);
    const ordered = [];
    const roleId = getActiveRoleId();
    const roles = getRoles();
    const bAcc = getBranchAccess();
    const visit = (list, cat) => {
      list.slice().sort((a, b) => (a.order || 0) - (b.order || 0)).forEach((art) => {
        if (getEffectiveArticleAccess(art, roleId, roles, bAcc, cat) !== 'none') ordered.push(art);
        const kids = kb.articles.filter((x) => x.categoryId === cat.id && x.parentId === art.id);
        if (kids.length) visit(kids, cat);
      });
    };
    cats.forEach((cat) => visit(kb.articles.filter((a) => a.categoryId === cat.id && !a.parentId), cat));
    return ordered;
  }

  function getBreadcrumbs(art, kb) {
    const chain = [];
    let cur = art;
    let guard = 0;
    while (cur && guard < 10) {
      chain.unshift(cur);
      cur = cur.parentId ? kb.articles.find((a) => a.id === cur.parentId) : null;
      guard++;
    }
    return chain;
  }

  function reorderSibling(art, delta) {
    const kb = getKb();
    const siblings = kb.articles
      .filter((a) => a.categoryId === art.categoryId && (a.parentId || null) === (art.parentId || null))
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    const idx = siblings.findIndex((a) => a.id === art.id);
    const nextIdx = idx + delta;
    if (idx < 0 || nextIdx < 0 || nextIdx >= siblings.length) return;
    const tmp = siblings[idx];
    siblings[idx] = siblings[nextIdx];
    siblings[nextIdx] = tmp;
    siblings.forEach((s, i) => { s.order = i; });
    persistNow();
    renderDom();
  }

  function exportArticleToMarkdown(art, cat) {
    const lines = [];
    lines.push('---', `title: "${String(art.title || '').replace(/"/g, '\\"')}"`);
    if (cat) lines.push(`category: "${String(cat.name || '').replace(/"/g, '\\"')}"`);
    lines.push(`status: ${getStatusMeta(art.status).label}`, `priority: ${getPriorityMeta(art.priority).label}`, `ai_access: ${getAiAccessPolicy(art, cat)}`);
    if (art.tags && art.tags.length) lines.push(`tags: [${art.tags.join(', ')}]`);
    if (art.repoPath) lines.push(`repo_path: ${art.repoPath}`);
    lines.push('---', '', `# ${art.title || 'Без названия'}`, '');
    if (art.summary) lines.push(art.summary, '');
    for (const blk of art.blocks || []) {
      if (blk.type === 'heading') lines.push(`${'#'.repeat(blk.level === 3 ? 3 : 2)} ${blk.icon ? blk.icon + ' ' : ''}${blk.text || ''}`, '');
      else if (blk.type === 'text') lines.push(blk.body || '', '');
      else if (blk.type === 'callout') lines.push(`> **${blk.title || 'Примечание'}:** ${blk.body || ''}`, '');
      else if (blk.type === 'code') lines.push(`\`\`\`${blk.lang || ''}`, blk.code || '', '```', '');
      else if (blk.type === 'checklist') { if (blk.title) lines.push(`### ${blk.title}`, ''); (blk.items || []).forEach((it) => lines.push(`- [${it.done ? 'x' : ' '}] ${it.text || ''}`)); lines.push(''); }
      else if (blk.type === 'recipes') {
        const tbl = blk.bindLiveRecipeTable && art.recipeTable ? art.recipeTable : blk;
        if (blk.title) lines.push(`### ${blk.title}`, '');
        if (Array.isArray(tbl.headers)) { lines.push(`| ${tbl.headers.join(' | ')} |`, `| ${tbl.headers.map(() => '---').join(' | ')} |`); (tbl.rows || []).forEach((r) => lines.push(`| ${(r.cells || []).join(' | ')} |`)); lines.push(''); }
      } else if (blk.type === 'table') {
        if (blk.title) lines.push(`### ${blk.title}`, '');
        if (Array.isArray(blk.headers)) { lines.push(`| ${blk.headers.join(' | ')} |`, `| ${blk.headers.map(() => '---').join(' | ')} |`); (blk.rows || []).forEach((r) => lines.push(`| ${(r || []).join(' | ')} |`)); lines.push(''); }
      } else if (blk.type === 'cards_grid') { if (blk.title) lines.push(`### ${blk.title}`, ''); (blk.items || []).forEach((it) => lines.push(`- **${it.name}** (${it.badge || ''}): ${it.sub ? it.sub + ' — ' : ''}${it.desc || ''}`)); lines.push(''); }
      else if (blk.type === 'timeline') { if (blk.title) lines.push(`### ${blk.title}`, ''); (blk.items || []).forEach((it) => lines.push(`- **${it.day}:** ${it.text || ''}`)); lines.push(''); }
      else if (blk.type === 'pain_points') { if (blk.title) lines.push(`### ${blk.title}`, ''); (blk.items || []).forEach((it) => lines.push(`- **[${it.severity}] ${it.title}** (${it.status}): ${it.context || ''}`)); lines.push(''); }
      else if (blk.type === 'toggle') lines.push(`<details><summary>${blk.title || 'Подробности'}</summary>`, '', blk.body || '', '', '</details>', '');
      else if (blk.type === 'divider') lines.push('---', '');
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = (art.id || 'wiki-page').replace(/[^a-z0-9-_]/gi, '_');
    a.href = url; a.download = `${safeName}.md`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (ui.ctx && ui.ctx.showToast) ui.ctx.showToast(`Экспортирован ${safeName}.md`, 'success');
  }

  // =========================================================================
  // Rendering: Left PolitMine Sidebar (Pure Structure, Zero Clutter)
  // =========================================================================

  function renderSidebarHtml(kb, activeArt) {
    const roleId = getActiveRoleId();
    const roles = getRoles();
    const bAcc = getBranchAccess();
    const cats = getSortedCategories(kb);
    const canCreateAnywhere = bAcc === 'edit' || roleId === 'owner';
    const filteredMode = hasActiveFilter();

    const activeFilterChips = [];
    if (ui.quickFilter === 'fav') activeFilterChips.push(['quick', '★ Избранные']);
    if (ui.quickFilter === 'ai_allow') activeFilterChips.push(['quick', '✦ Для ИИ']);
    if (ui.quickFilter === 'ai_deny') activeFilterChips.push(['quick', '⊘ Скрыто от ИИ']);
    if (ui.statusFilter !== 'all') activeFilterChips.push(['status', `Статус: ${getStatusMeta(ui.statusFilter).label}`]);
    if (ui.priorityFilter !== 'all') activeFilterChips.push(['priority', `Приоритет: ${getPriorityMeta(ui.priorityFilter).label}`]);

    const renderPageNode = (art, cat) => {
      const eff = getEffectiveArticleAccess(art, roleId, roles, bAcc, cat);
      const isLocked = eff === 'none';
      const isActive = activeArt && activeArt.id === art.id;
      const children = kb.articles
        .filter((x) => x.categoryId === cat.id && x.parentId === art.id)
        .sort((a, b) => (a.order || 0) - (b.order || 0));

      const visibleChildrenHtml = children.map((ch) => renderPageNode(ch, cat)).filter(Boolean).join('');
      const selfMatches = matchesFilters(art, cat, eff, true);
      if (!selfMatches && !visibleChildrenHtml) return '';

      const isCollapsed = ui.collapsedPages.has(art.id) && !filteredMode;
      const aiPolicy = getAiAccessPolicy(art, cat);
      const canEditDoc = eff === 'edit';
      const menuOpen = ui.treeMenuPageId === art.id;

      const indicators = [];
      if (isLocked) indicators.push(`<span title="Нет доступа">${icon('lock', 12)}</span>`);
      if (art._justUpdated) indicators.push(`<span class="kbw-page-live-dot" title="Обновлено"></span>`);
      if (art.favorite) indicators.push(`<span class="kbw-page-fav" title="В избранном">★</span>`);
      if (aiPolicy === 'deny') indicators.push(`<span class="kbw-page-ai-deny" title="Скрыто от ИИ">⊘</span>`);
      else if (aiPolicy === 'summary') indicators.push(`<span class="kbw-page-ai-sum" title="ИИ: только сводка">◐</span>`);

      return `
        <div class="kbw-tree-node">
          <div class="kbw-page-item ${isActive ? 'is-active' : ''} ${isLocked ? 'is-locked' : ''} ${menuOpen ? 'is-menu-open' : ''}"
               draggable="${canEditDoc ? 'true' : 'false'}"
               data-kbw-action="select-page"
               data-kbw-page-id="${esc(art.id)}"
               data-kbw-drop-page="${esc(art.id)}"
               data-ctx="kb" data-ctx-id="${esc(art.id)}">
            ${children.length
              ? `<button type="button" class="kbw-page-chev ${isCollapsed ? '' : 'is-open'}" data-kbw-action="toggle-page" data-kbw-page-id="${esc(art.id)}" title="${isCollapsed ? 'Развернуть' : 'Свернуть'}">${icon('chevron-right', 12)}</button>`
              : ''}
            <span class="kbw-page-icon">${renderPageIconHtml(art, 15)}</span>
            <span class="kbw-page-title" data-kbw-sidebar-title="${esc(art.id)}" title="${esc(art.title)}">${esc(art.title)}</span>
            <span class="kbw-page-indicators">${indicators.join('')}</span>
            ${canEditDoc
              ? `<span class="kbw-page-hover-actions">
                   <button type="button" class="kbw-mini-act" data-kbw-action="new-subpage" data-kbw-page-id="${esc(art.id)}" title="Добавить подстраницу">+</button>
                   <button type="button" class="kbw-mini-act" data-kbw-action="toggle-tree-menu" data-kbw-page-id="${esc(art.id)}" title="Действия">•••</button>
                 </span>`
              : ''}
            ${menuOpen
              ? `<div class="kbw-popover" style="right:4px;top:34px;min-width:170px">
                   <button type="button" class="kbw-pop-item" data-kbw-action="tree-move" data-kbw-page-id="${esc(art.id)}" data-kbw-val="-1">↑ Переместить выше</button>
                   <button type="button" class="kbw-pop-item" data-kbw-action="tree-move" data-kbw-page-id="${esc(art.id)}" data-kbw-val="1">↓ Переместить ниже</button>
                   <button type="button" class="kbw-pop-item" data-kbw-action="new-subpage" data-kbw-page-id="${esc(art.id)}">+ Подстраница</button>
                   <button type="button" class="kbw-pop-item" data-kbw-action="duplicate-target" data-kbw-page-id="${esc(art.id)}">⧉ Дублировать</button>
                   <div class="kbw-pop-sep"></div>
                   <button type="button" class="kbw-pop-item is-danger" data-kbw-action="ask-delete-target" data-kbw-page-id="${esc(art.id)}">× Удалить</button>
                 </div>`
              : ''}
          </div>
          ${children.length && !isCollapsed ? `<div class="kbw-tree-children">${visibleChildrenHtml}</div>` : ''}
        </div>
      `;
    };

    const treeHtml = cats.map((cat) => {
      const roots = kb.articles.filter((a) => a.categoryId === cat.id && !a.parentId).sort((a, b) => (a.order || 0) - (b.order || 0));
      const nodesHtml = roots.map((r) => renderPageNode(r, cat)).filter(Boolean).join('');
      if (filteredMode && !nodesHtml) return '';
      const isCatCollapsed = ui.collapsedCats.has(cat.id) && !filteredMode;
      return `
        <div class="kbw-cat-group" data-kbw-drop-cat="${esc(cat.id)}">
          <div class="kbw-cat-head" data-kbw-action="toggle-cat" data-kbw-cat-id="${esc(cat.id)}">
            <span class="kbw-cat-name" title="${esc(cat.description || cat.name)}">${esc(cat.name)}</span>
            ${canCreateAnywhere
              ? `<span class="kbw-cat-actions">
                   <button type="button" class="kbw-mini-act" data-kbw-action="new-page-in-cat" data-kbw-cat-id="${esc(cat.id)}" title="Новая страница в разделе">+</button>
                   <button type="button" class="kbw-mini-act" data-kbw-action="edit-cat" data-kbw-cat-id="${esc(cat.id)}" title="Настроить раздел">${icon('cog', 12)}</button>
                 </span>`
              : ''}
          </div>
          ${!isCatCollapsed ? `<div class="kbw-cat-pages">${nodesHtml || `<div class="kbw-cat-empty">Пустой раздел</div>`}</div>` : ''}
        </div>
      `;
    }).filter(Boolean).join('');

    return `
      <aside class="kbw-sidebar" aria-label="Разделы Базы знаний">
        <div class="kbw-sidebar-head">
          <div class="kbw-sidebar-head-left">
            ${canCreateAnywhere
              ? `<button type="button" class="kbw-btn is-primary is-sm is-pill" style="height:28px;padding:0 11px" data-kbw-action="open-new-page">+ Страница</button>
                 <button type="button" class="kbw-icon-btn" data-kbw-action="open-new-cat" title="Новый раздел">${icon('folder', 15)}</button>`
              : `<span class="kbw-right-label" style="padding-left:2px">База знаний</span>`}
          </div>
          <div class="kbw-sidebar-head-right">
            <button type="button" class="kbw-icon-btn" data-kbw-action="toggle-search" title="Поиск и фильтры (/)">${icon('search', 15)}</button>
            <button type="button" class="kbw-icon-btn" data-kbw-action="toggle-sidebar" title="Скрыть меню">${icon('chevron-left', 15)}</button>
          </div>
        </div>

        ${activeFilterChips.length
          ? `<div class="kbw-active-filter-bar">
               ${activeFilterChips.map(([k, label]) => `<span class="kbw-filter-chip">${esc(label)}<button type="button" data-kbw-action="clear-filter" data-kbw-val="${k}">×</button></span>`).join('')}
             </div>`
          : ''}

        <div class="kbw-sidebar-tree">
          ${treeHtml || `<div class="kbw-search-empty">По фильтрам ничего нет.<br /><button type="button" class="kbw-btn is-sm" style="margin-top:8px" data-kbw-action="reset-filters">Сбросить</button></div>`}
          <div class="kbw-sidebar-foot-link">
            ${canCreateAnywhere ? `<button type="button" class="kbw-btn is-ghost is-sm" style="padding-left:4px" data-kbw-action="open-new-cat">+ Новый раздел</button>` : '<span></span>'}
            <span class="kbw-sidebar-count">${cats.length} разд. · ${kb.articles.length} стр.</span>
          </div>
        </div>
      </aside>
    `;
  }

  // =========================================================================
  // Rendering: Floating PolitMine Search & Filter Popover
  // =========================================================================

  function renderSearchPopoverHtml(kb) {
    if (!ui.searchOpen) return '';
    const roleId = getActiveRoleId();
    const roles = getRoles();
    const bAcc = getBranchAccess();
    const q = (ui.searchQuery || '').trim().toLowerCase();

    const results = kb.articles.filter((art) => {
      const cat = getCategoryById(art.categoryId);
      const eff = getEffectiveArticleAccess(art, roleId, roles, bAcc, cat);
      return matchesFilters(art, cat, eff, false);
    });

    return `
      <div class="kbw-search-backdrop" data-kbw-action="close-search"></div>
      <div class="kbw-search-popover" role="dialog" aria-label="Поиск по базе знаний">
        <div class="kbw-search-input-wrap">
          ${icon('search', 15)}
          <input type="search" class="kbw-search-big" data-kbw-search="1" value="${esc(ui.searchQuery)}" placeholder="Поиск по вики..." autofocus autocomplete="off" />
        </div>
        <div class="kbw-search-filters">
          <div class="kbw-quick-pills">
            <button type="button" class="kbw-qpill ${ui.quickFilter === 'all' ? 'is-active' : ''}" data-kbw-action="quick-filter" data-kbw-val="all">Все</button>
            <button type="button" class="kbw-qpill ${ui.quickFilter === 'fav' ? 'is-active' : ''}" data-kbw-action="quick-filter" data-kbw-val="fav">★ Избр.</button>
            <button type="button" class="kbw-qpill ${ui.quickFilter === 'ai_allow' ? 'is-active' : ''}" data-kbw-action="quick-filter" data-kbw-val="ai_allow">✦ Для ИИ</button>
            <button type="button" class="kbw-qpill ${ui.quickFilter === 'ai_deny' ? 'is-active' : ''}" data-kbw-action="quick-filter" data-kbw-val="ai_deny">⊘ Скрыто</button>
          </div>
          <div class="kbw-field-row">
            <select class="kbw-inline-select" data-kbw-filter="status">
              <option value="all" ${ui.statusFilter === 'all' ? 'selected' : ''}>Статус: все</option>
              ${STATUS_OPTIONS.map((s) => `<option value="${s.id}" ${ui.statusFilter === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
            </select>
            <select class="kbw-inline-select" data-kbw-filter="priority">
              <option value="all" ${ui.priorityFilter === 'all' ? 'selected' : ''}>Приоритет: все</option>
              ${PRIORITY_OPTIONS.map((p) => `<option value="${p.id}" ${ui.priorityFilter === p.id ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}
            </select>
          </div>
          <label class="kbw-locked-row">
            <input type="checkbox" data-kbw-toggle="show-locked" ${ui.showLocked ? 'checked' : ''} />
            <span>Показывать закрытые страницы</span>
          </label>
        </div>
        <div class="kbw-search-results">
          ${results.length
            ? results.map((art) => {
                const cat = getCategoryById(art.categoryId);
                const st = getStatusMeta(art.status);
                const ai = getAiAccessPolicy(art, cat);
                return `
                  <button type="button" class="kbw-search-result" data-kbw-action="pick-search-page" data-kbw-page-id="${esc(art.id)}">
                    <span class="kbw-page-icon" style="margin-top:2px">${renderPageIconHtml(art, 15)}</span>
                    <div style="min-width:0;flex:1">
                      <div class="kbw-search-res-title">${esc(art.title)}</div>
                      <div class="kbw-search-res-meta">
                        <span>${esc(cat ? cat.name : '')}</span>
                        <span>·</span>
                        <span style="display:inline-flex;align-items:center;gap:4px"><span class="kbw-dot" style="background:${esc(st.color)}"></span>${esc(st.label)}</span>
                        ${ai === 'deny' ? `<span class="kbw-page-ai-deny">· ⊘ Скрыто от ИИ</span>` : ''}
                      </div>
                      ${art.summary ? `<div class="kbw-search-res-excerpt">${esc(art.summary)}</div>` : ''}
                    </div>
                  </button>
                `;
              }).join('')
            : `<div class="kbw-search-empty">${q ? 'Ничего не найдено по запросу.' : 'Нет страниц по выбранным фильтрам.'}</div>`}
        </div>
      </div>
    `;
  }

  // =========================================================================
  // Rendering: Blocks (PolitMine Spacious Style + Edit Mode)
  // =========================================================================

  function renderBlockHtml(blk, idx, total, art, isEditing) {
    const typeLabelMap = {
      heading: blk.level === 3 ? 'H3' : 'H2',
      text: 'Текст',
      callout: 'Выноска',
      recipes: 'Рецепты',
      table: 'Таблица',
      cards_grid: 'Карточки',
      event_meta: 'Ивент',
      timeline: 'Хроника',
      pain_points: 'Проблемы',
      checklist: 'Чек-лист',
      code: 'Код',
      toggle: 'Спойлер',
      divider: 'Линия'
    };

    const toolbar = isEditing
      ? `<div class="kbw-block-toolbar">
           <span class="kbw-blk-type-label">${esc(typeLabelMap[blk.type] || blk.type)}</span>
           <button type="button" class="kbw-mini-act" data-kbw-action="blk-up" data-kbw-blk-id="${esc(blk.id)}" ${idx === 0 ? 'disabled' : ''} title="Выше">↑</button>
           <button type="button" class="kbw-mini-act" data-kbw-action="blk-down" data-kbw-blk-id="${esc(blk.id)}" ${idx === total - 1 ? 'disabled' : ''} title="Ниже">↓</button>
           <button type="button" class="kbw-mini-act" data-kbw-action="blk-dup" data-kbw-blk-id="${esc(blk.id)}" title="Дублировать">⧉</button>
           <button type="button" class="kbw-mini-act" style="color:var(--cu-red-text)" data-kbw-action="blk-del" data-kbw-blk-id="${esc(blk.id)}" title="Удалить">×</button>
         </div>`
      : '';

    let inner = '';

    if (blk.type === 'heading') {
      if (isEditing) {
        inner = `
          <div class="kbw-h-input-row">
            <input type="text" class="kbw-h-emoji-input" data-kbw-blk-field="icon" data-kbw-blk-id="${esc(blk.id)}" value="${esc(blk.icon || '')}" placeholder="§" title="Эмодзи-иконка раздела" />
            <button type="button" class="kbw-btn is-sm" data-kbw-action="blk-toggle-hlevel" data-kbw-blk-id="${esc(blk.id)}">${blk.level === 3 ? 'H3' : 'H2'}</button>
            <input type="text" class="kbw-h-input ${blk.level === 3 ? 'is-h3' : 'is-h2'}" data-kbw-blk-field="text" data-kbw-blk-id="${esc(blk.id)}" value="${esc(blk.text || '')}" placeholder="Название раздела..." />
          </div>
        `;
      } else {
        const ic = blk.icon ? `<span style="font-size:${blk.level === 3 ? '16px' : '20px'};line-height:1">${esc(blk.icon)}</span>` : '';
        inner = blk.level === 3
          ? `<h3 class="kbw-h3">${ic}<span>${esc(blk.text || '')}</span></h3>`
          : `<h2 class="kbw-h2">${ic}<span>${esc(blk.text || '')}</span></h2>`;
      }
    } else if (blk.type === 'text') {
      inner = isEditing
        ? `<textarea class="kbw-text-edit" data-kbw-blk-field="body" data-kbw-blk-id="${esc(blk.id)}" data-kbw-autosize="1" placeholder="Введите текст (поддерживается **жирный**, *курсив*, \`код\`, списки - и 1.)...">${esc(blk.body || '')}</textarea>`
        : `<div class="kbw-text-view">${renderMarkdownBlock(blk.body)}</div>`;
    } else if (blk.type === 'callout') {
      const tone = CALLOUT_TONES.find((t) => t.id === blk.tone) || CALLOUT_TONES[0];
      inner = isEditing
        ? `<div class="kbw-callout tone-${esc(tone.id)}">
             <span class="kbw-callout-icon">${tone.icon}</span>
             <div class="kbw-callout-body">
               <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                 <input type="text" class="kbw-input" style="height:28px;flex:1;min-width:140px;font-weight:600" data-kbw-blk-field="title" data-kbw-blk-id="${esc(blk.id)}" value="${esc(blk.title || '')}" placeholder="Заголовок выноски..." />
                 <select class="kbw-role-select" data-kbw-blk-field="tone" data-kbw-blk-id="${esc(blk.id)}">
                   ${CALLOUT_TONES.map((t) => `<option value="${t.id}" ${tone.id === t.id ? 'selected' : ''}>${t.icon} ${esc(t.label)}</option>`).join('')}
                 </select>
               </div>
               <textarea class="kbw-text-edit" style="min-height:54px" data-kbw-blk-field="body" data-kbw-blk-id="${esc(blk.id)}" data-kbw-autosize="1" placeholder="Текст выноски...">${esc(blk.body || '')}</textarea>
             </div>
           </div>`
        : `<div class="kbw-callout tone-${esc(tone.id)}">
             <span class="kbw-callout-icon">${tone.icon}</span>
             <div class="kbw-callout-body">
               ${blk.title ? `<div class="kbw-callout-title">${esc(blk.title)}</div>` : ''}
               <div class="kbw-callout-text">${renderMarkdownBlock(blk.body)}</div>
             </div>
           </div>`;
    } else if (blk.type === 'recipes') {
      const tbl = blk.bindLiveRecipeTable && art.recipeTable ? art.recipeTable : blk;
      const headers = Array.isArray(tbl.headers) ? tbl.headers : ['Предмет', 'Станция', 'Ингредиенты', 'Время', 'Статус'];
      const rows = Array.isArray(tbl.rows) ? tbl.rows : [];
      const srv = ui.ctx && ui.ctx.server;
      const matchingScen = srv && Array.isArray(srv.agentDemoScenarios)
        ? srv.agentDemoScenarios.find((s) => s.mutations && s.mutations.kbUpdate && s.mutations.kbUpdate.articleId === art.id && s.mutations.kbUpdate.recipeRowId)
        : null;
      const showScenBtn = matchingScen && (!srv._executedScenarios || !srv._executedScenarios.has(matchingScen.id));
      inner = `
        <div class="kbw-sec-head">
          ${isEditing
            ? `<input type="text" class="kbw-sec-title-input" data-kbw-blk-field="title" data-kbw-blk-id="${esc(blk.id)}" value="${esc(blk.title || 'Таблица рецептов')}" />`
            : `<h3 class="kbw-sec-title">${esc(blk.title || 'Таблица рецептов')}</h3>`}
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
            ${showScenBtn ? `<button type="button" class="kbw-btn is-primary is-sm is-pill" data-run-scenario="${esc(matchingScen.id)}">✦ Поправить через ИИ</button>` : ''}
            ${isEditing ? `<button type="button" class="kbw-btn is-sm" data-kbw-action="rcp-add-row" data-kbw-blk-id="${esc(blk.id)}">+ Рецепт</button>` : ''}
          </div>
        </div>
        <div class="kbw-table-wrap">
          <table class="kbw-table">
            <thead>
              <tr>
                ${headers.map((h) => `<th>${esc(h)}</th>`).join('')}
                ${isEditing ? `<th style="width:62px"></th>` : ''}
              </tr>
            </thead>
            <tbody>
              ${rows.map((row, rIdx) => {
                const rowClass = row.updatedByAi ? 'row-updated-by-ai' : row.flagged ? 'row-unfair' : '';
                const cellsHtml = headers.map((_, cIdx) => {
                  const val = (row.cells && row.cells[cIdx]) != null ? row.cells[cIdx] : '';
                  if (isEditing) return `<td><textarea rows="1" class="kbw-cell-input" data-kbw-autosize="1" data-kbw-rcp-cell="${rIdx}:${cIdx}" data-kbw-blk-id="${esc(blk.id)}">${esc(val)}</textarea></td>`;
                  if (row.updatedByAi && row._previousCells && row._previousCells[cIdx] !== val) {
                    const badge = cIdx === headers.length - 1 ? `<span class="badge-updated-live" style="margin-left:6px">Обновлено агентом</span>` : '';
                    return `<td><span class="old-val-strike">${esc(row._previousCells[cIdx])}</span><span class="new-val-green">${esc(val)}</span>${badge}</td>`;
                  }
                  if (row.flagged && cIdx === headers.length - 1) return `<td><span style="color:var(--cu-red-text);font-weight:600">${renderSsotTokensInHtml(esc(val))}</span></td>`;
                  return `<td>${renderSsotTokensInHtml(esc(val))}</td>`;
                }).join('');
                const actTd = isEditing
                  ? `<td style="white-space:nowrap;text-align:right">
                       <button type="button" class="kbw-mini-act" data-kbw-action="rcp-flag" data-kbw-blk-id="${esc(blk.id)}" data-kbw-row-idx="${rIdx}" title="Флаг дисбаланса" style="${row.flagged ? 'color:var(--cu-red-text)' : ''}">⚑</button>
                       <button type="button" class="kbw-mini-act" data-kbw-action="rcp-del-row" data-kbw-blk-id="${esc(blk.id)}" data-kbw-row-idx="${rIdx}" title="Удалить">×</button>
                     </td>`
                  : '';
                return `<tr class="${rowClass}">${cellsHtml}${actTd}</tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (blk.type === 'table') {
      const headers = Array.isArray(blk.headers) ? blk.headers : ['Колонка 1', 'Колонка 2'];
      const rows = Array.isArray(blk.rows) ? blk.rows : [];
      inner = `
        <div class="kbw-sec-head">
          ${isEditing
            ? `<input type="text" class="kbw-sec-title-input" data-kbw-blk-field="title" data-kbw-blk-id="${esc(blk.id)}" value="${esc(blk.title || 'Таблица данных')}" />`
            : `<h3 class="kbw-sec-title">${esc(blk.title || 'Таблица данных')}</h3>`}
          ${isEditing
            ? `<div style="display:flex;gap:5px">
                 <button type="button" class="kbw-btn is-sm" data-kbw-action="tbl-add-row" data-kbw-blk-id="${esc(blk.id)}">+ Строка</button>
                 <button type="button" class="kbw-btn is-sm" data-kbw-action="tbl-add-col" data-kbw-blk-id="${esc(blk.id)}">+ Колонка</button>
               </div>`
            : ''}
        </div>
        <div class="kbw-table-wrap">
          <table class="kbw-table">
            <thead>
              <tr>
                ${headers.map((h, cIdx) => isEditing
                  ? `<th><div style="display:flex;align-items:center;gap:2px"><input type="text" class="kbw-cell-input" style="font-weight:600" data-kbw-tbl-head="${cIdx}" data-kbw-blk-id="${esc(blk.id)}" value="${esc(h)}" />${headers.length > 1 ? `<button type="button" class="kbw-mini-act" data-kbw-action="tbl-del-col" data-kbw-blk-id="${esc(blk.id)}" data-kbw-col-idx="${cIdx}">×</button>` : ''}</div></th>`
                  : `<th>${esc(h)}</th>`).join('')}
                ${isEditing ? `<th style="width:32px"></th>` : ''}
              </tr>
            </thead>
            <tbody>
              ${rows.map((row, rIdx) => `
                <tr>
                  ${headers.map((_, cIdx) => {
                    const val = (row && row[cIdx]) != null ? row[cIdx] : '';
                    return isEditing
                      ? `<td><textarea rows="1" class="kbw-cell-input" data-kbw-autosize="1" data-kbw-tbl-cell="${rIdx}:${cIdx}" data-kbw-blk-id="${esc(blk.id)}">${esc(val)}</textarea></td>`
                      : `<td>${renderInlineMd(val)}</td>`;
                  }).join('')}
                  ${isEditing ? `<td><button type="button" class="kbw-mini-act" data-kbw-action="tbl-del-row" data-kbw-blk-id="${esc(blk.id)}" data-kbw-row-idx="${rIdx}">×</button></td>` : ''}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (blk.type === 'cards_grid') {
      const items = Array.isArray(blk.items) ? blk.items : [];
      inner = `
        <div class="kbw-sec-head">
          ${isEditing
            ? `<input type="text" class="kbw-sec-title-input" data-kbw-blk-field="title" data-kbw-blk-id="${esc(blk.id)}" value="${esc(blk.title || 'Карточки')}" />`
            : `<h3 class="kbw-sec-title">${esc(blk.title || 'Карточки')}</h3>`}
          ${isEditing ? `<button type="button" class="kbw-btn is-sm" data-kbw-action="card-add" data-kbw-blk-id="${esc(blk.id)}">+ Карточка</button>` : ''}
        </div>
        <div class="kbw-cards-grid">
          ${items.map((it, i) => isEditing
            ? `<div class="kbw-info-card">
                 <div class="kbw-info-card-top">
                   <input type="text" class="kbw-cell-input" style="font-weight:600;color:var(--text-primary)" data-kbw-card-field="${i}:name" data-kbw-blk-id="${esc(blk.id)}" value="${esc(it.name || '')}" placeholder="Название" />
                   <input type="text" class="kbw-cell-input" style="max-width:92px;text-align:right;font-size:12px" data-kbw-card-field="${i}:badge" data-kbw-blk-id="${esc(blk.id)}" value="${esc(it.badge || '')}" placeholder="Тир" />
                   <button type="button" class="kbw-mini-act" data-kbw-action="card-del" data-kbw-blk-id="${esc(blk.id)}" data-kbw-idx="${i}">×</button>
                 </div>
                 <input type="text" class="kbw-cell-input" style="font-size:12px;color:var(--text-muted)" data-kbw-card-field="${i}:sub" data-kbw-blk-id="${esc(blk.id)}" value="${esc(it.sub || '')}" placeholder="Источник" />
                 <input type="text" class="kbw-cell-input" style="font-size:13px" data-kbw-card-field="${i}:desc" data-kbw-blk-id="${esc(blk.id)}" value="${esc(it.desc || '')}" placeholder="Описание" />
               </div>`
            : `<div class="kbw-info-card">
                 <div class="kbw-info-card-top">
                   <span class="kbw-info-card-name">${renderSsotTokensInHtml(esc(it.name || ''))}</span>
                   ${it.badge ? `<span class="kbw-info-card-badge">${renderSsotTokensInHtml(esc(it.badge))}</span>` : ''}
                 </div>
                 ${it.sub ? `<div class="kbw-info-card-sub">${renderSsotTokensInHtml(esc(it.sub))}</div>` : ''}
                 ${it.desc ? `<div class="kbw-info-card-desc">${renderSsotTokensInHtml(esc(it.desc))}</div>` : ''}
               </div>`).join('')}
        </div>
      `;
    } else if (blk.type === 'event_meta') {
      const d = blk.data || {};
      const fields = [['dates', 'Срок проведения'], ['playersCount', 'Количество игроков'], ['goal', 'Цель ивента'], ['outcome', 'Итоги и выводы']];
      inner = `<div class="kbw-event-meta">${fields.map(([k, l]) => `<div><div class="kbw-event-meta-label">${l}</div>${isEditing ? `<input type="text" class="kbw-input" style="height:29px" data-kbw-em-field="${k}" data-kbw-blk-id="${esc(blk.id)}" value="${esc(d[k] || '')}" />` : `<div class="kbw-event-meta-value">${renderSsotTokensInHtml(esc(d[k] || '—'))}</div>`}</div>`).join('')}</div>`;
    } else if (blk.type === 'timeline') {
      const items = Array.isArray(blk.items) ? blk.items : [];
      inner = `
        <div class="kbw-sec-head">
          ${isEditing ? `<input type="text" class="kbw-sec-title-input" data-kbw-blk-field="title" data-kbw-blk-id="${esc(blk.id)}" value="${esc(blk.title || 'Хроника')}" />` : `<h3 class="kbw-sec-title">${esc(blk.title || 'Хроника')}</h3>`}
          ${isEditing ? `<button type="button" class="kbw-btn is-sm" data-kbw-action="tl-add" data-kbw-blk-id="${esc(blk.id)}">+ Этап</button>` : ''}
        </div>
        <div class="kbw-timeline">
          ${items.map((it, i) => isEditing
            ? `<div style="display:flex;gap:6px;align-items:center"><input type="text" class="kbw-input" style="height:28px;max-width:160px;font-weight:600" data-kbw-tl-field="${i}:day" data-kbw-blk-id="${esc(blk.id)}" value="${esc(it.day || '')}" /><input type="text" class="kbw-input" style="height:28px;flex:1" data-kbw-tl-field="${i}:text" data-kbw-blk-id="${esc(blk.id)}" value="${esc(it.text || '')}" /><button type="button" class="kbw-mini-act" data-kbw-action="tl-del" data-kbw-blk-id="${esc(blk.id)}" data-kbw-idx="${i}">×</button></div>`
            : `<div class="kbw-tl-item"><div class="kbw-tl-day">${renderSsotTokensInHtml(esc(it.day || ''))}</div><div class="kbw-tl-text">${renderSsotTokensInHtml(esc(it.text || ''))}</div></div>`).join('')}
        </div>
      `;
    } else if (blk.type === 'pain_points') {
      const items = Array.isArray(blk.items) ? blk.items : [];
      inner = `
        <div class="kbw-sec-head">
          ${isEditing ? `<input type="text" class="kbw-sec-title-input" data-kbw-blk-field="title" data-kbw-blk-id="${esc(blk.id)}" value="${esc(blk.title || 'Проблемы и риски')}" />` : `<h3 class="kbw-sec-title">${esc(blk.title || 'Проблемы и риски')}</h3>`}
          ${isEditing ? `<button type="button" class="kbw-btn is-sm" data-kbw-action="pp-add" data-kbw-blk-id="${esc(blk.id)}">+ Пункт</button>` : ''}
        </div>
        <div class="kbw-pp-list">
          ${items.map((pp, i) => isEditing
            ? `<div class="kbw-pp-item sev-${esc(pp.severity || 'medium')}"><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><select class="kbw-role-select" data-kbw-pp-field="${i}:severity" data-kbw-blk-id="${esc(blk.id)}"><option value="high" ${pp.severity === 'high' ? 'selected' : ''}>Высокая</option><option value="medium" ${pp.severity === 'medium' ? 'selected' : ''}>Средняя</option><option value="low" ${pp.severity === 'low' ? 'selected' : ''}>Низкая</option></select><input type="text" class="kbw-input" style="height:28px;flex:1;min-width:130px;font-weight:600" data-kbw-pp-field="${i}:title" data-kbw-blk-id="${esc(blk.id)}" value="${esc(pp.title || '')}" /><input type="text" class="kbw-input" style="height:28px;max-width:150px" data-kbw-pp-field="${i}:status" data-kbw-blk-id="${esc(blk.id)}" value="${esc(pp.status || '')}" /><button type="button" class="kbw-mini-act" data-kbw-action="pp-del" data-kbw-blk-id="${esc(blk.id)}" data-kbw-idx="${i}">×</button></div><input type="text" class="kbw-input" style="height:28px" data-kbw-pp-field="${i}:context" data-kbw-blk-id="${esc(blk.id)}" value="${esc(pp.context || '')}" /></div>`
            : `<div class="kbw-pp-item sev-${esc(pp.severity || 'medium')}"><div class="kbw-pp-title">${renderSsotTokensInHtml(esc(pp.title || ''))} ${pp.status ? `<span style="color:var(--text-muted);font-weight:500;font-size:12px">· ${esc(pp.status)}</span>` : ''}</div><div class="kbw-pp-context">${renderSsotTokensInHtml(esc(pp.context || ''))}</div></div>`).join('')}
        </div>
      `;
    } else if (blk.type === 'checklist') {
      const items = Array.isArray(blk.items) ? blk.items : [];
      const doneCnt = items.filter((it) => it.done).length;
      inner = `
        <div class="kbw-checklist">
          <div class="kbw-sec-head" style="margin:0 0 2px">
            ${isEditing ? `<input type="text" class="kbw-sec-title-input" style="font-size:15px" data-kbw-blk-field="title" data-kbw-blk-id="${esc(blk.id)}" value="${esc(blk.title || 'Чек-лист')}" />` : `<h3 class="kbw-sec-title" style="font-size:15px">${esc(blk.title || 'Чек-лист')}</h3>`}
            <div style="display:flex;gap:6px;align-items:center"><span class="kbw-badge">${doneCnt}/${items.length}</span>${isEditing ? `<button type="button" class="kbw-btn is-sm" data-kbw-action="chk-add" data-kbw-blk-id="${esc(blk.id)}">+ Пункт</button>` : ''}</div>
          </div>
          ${items.map((it, i) => `<div class="kbw-chk-row ${it.done ? 'is-done' : ''}"><input type="checkbox" ${it.done ? 'checked' : ''} ${isEditing ? '' : 'disabled'} data-kbw-action="chk-toggle" data-kbw-blk-id="${esc(blk.id)}" data-kbw-idx="${i}" />${isEditing ? `<input type="text" class="kbw-cell-input" style="flex:1" data-kbw-chk-text="${i}" data-kbw-blk-id="${esc(blk.id)}" value="${esc(it.text || '')}" /><button type="button" class="kbw-mini-act" data-kbw-action="chk-del" data-kbw-blk-id="${esc(blk.id)}" data-kbw-idx="${i}">×</button>` : `<span>${renderSsotTokensInHtml(esc(it.text || ''))}</span>`}</div>`).join('')}
        </div>
      `;
    } else if (blk.type === 'code') {
      inner = `
        <div class="kbw-code-card">
          <div class="kbw-code-head">
            <div style="display:flex;align-items:center;gap:8px;flex:1;min-width:0">
              ${isEditing
                ? `<select class="kbw-role-select" data-kbw-blk-field="lang" data-kbw-blk-id="${esc(blk.id)}">${CODE_LANGS.map((l) => `<option value="${l}" ${(blk.lang || 'yaml') === l ? 'selected' : ''}>${l}</option>`).join('')}</select>
                   <input type="text" class="kbw-input mono" style="height:26px;font-size:12px" data-kbw-blk-field="title" data-kbw-blk-id="${esc(blk.id)}" value="${esc(blk.title || '')}" placeholder="config.yml" />`
                : `<span class="mono" style="font-weight:600;color:var(--text-secondary)">${esc(blk.title || blk.lang || 'code')}</span>`}
            </div>
            <button type="button" class="kbw-btn is-sm is-ghost" data-kbw-action="copy-code" data-kbw-blk-id="${esc(blk.id)}">Копировать</button>
          </div>
          ${isEditing
            ? `<textarea class="kbw-code-edit" data-kbw-blk-field="code" data-kbw-blk-id="${esc(blk.id)}" data-kbw-autosize="1" spellcheck="false" placeholder="# Вставьте YAML, JSON или команды...">${esc(blk.code || '')}</textarea>`
            : `<pre class="kbw-code-pre">${esc(blk.code || '')}</pre>`}
        </div>
      `;
    } else if (blk.type === 'toggle') {
      const open = blk._open !== false;
      inner = `
        <div class="kbw-toggle">
          <div class="kbw-toggle-head" data-kbw-action="toggle-spoiler" data-kbw-blk-id="${esc(blk.id)}">
            <span style="display:inline-flex;transform:rotate(${open ? '90deg' : '0deg'})">${icon('chevron-right', 13)}</span>
            ${isEditing ? `<input type="text" class="kbw-input" style="height:26px;flex:1;font-weight:600" data-kbw-blk-field="title" data-kbw-blk-id="${esc(blk.id)}" value="${esc(blk.title || 'Подробности')}" data-kbw-stop="1" />` : `<span>${esc(blk.title || 'Подробности')}</span>`}
          </div>
          ${open ? `<div class="kbw-toggle-body">${isEditing ? `<textarea class="kbw-text-edit" data-kbw-blk-field="body" data-kbw-blk-id="${esc(blk.id)}" data-kbw-autosize="1">${esc(blk.body || '')}</textarea>` : renderMarkdownBlock(blk.body)}</div>` : ''}
        </div>
      `;
    } else if (blk.type === 'divider') {
      inner = `<div class="kbw-divider-wrap"><span class="kbw-divider-glyph">◆</span></div>`;
    }

    return `<div class="kbw-block ${isEditing ? 'is-editing' : ''}" id="kb-blk-${esc(blk.id)}" data-kbw-blk-wrap="${esc(blk.id)}">${toolbar}${inner}</div>`;
  }

  // =========================================================================
  // Rendering: Center PolitMine Editorial Canvas
  // =========================================================================

  function renderMainHtml(kb, art) {
    if (!art) {
      const canCreate = getBranchAccess() === 'edit' || getActiveRoleId() === 'owner';
      return `
        <section class="kbw-main">
          <div class="kbw-topbar">
            <div class="kbw-topbar-left">
              ${ui.sidebarCollapsed ? `<button type="button" class="kbw-icon-btn" data-kbw-action="toggle-sidebar">${icon('list', 15)}</button>` : ''}
              <span class="kbw-right-label">База знаний</span>
            </div>
            <div class="kbw-topbar-right">
              <button type="button" class="kbw-icon-btn" data-kbw-action="toggle-search">${icon('search', 15)}</button>
            </div>
          </div>
          <div class="kbw-access-denied">
            <div class="kbw-access-denied-icon">${icon('book', 20)}</div>
            <h3>База знаний пуста</h3>
            <p>Создайте первую страницу — для плагина, механики, крафтов или ивента.</p>
            ${canCreate ? `<button type="button" class="kbw-btn is-primary is-pill" data-kbw-action="open-new-page">+ Создать страницу</button>` : ''}
          </div>
        </section>
      `;
    }

    const cat = getCategoryById(art.categoryId);
    const cats = getSortedCategories(kb);
    const roleId = getActiveRoleId();
    const roles = getRoles();
    const bAcc = getBranchAccess();
    const effAccess = getEffectiveArticleAccess(art, roleId, roles, bAcc, cat);
    const canEditDoc = effAccess === 'edit';
    const isEditing = canEditDoc && ui.mode === 'edit';
    const aiPolicy = getAiAccessPolicy(art, cat);
    const aiMeta = getAiMeta(aiPolicy);
    const stMeta = getStatusMeta(art.status);
    const prMeta = getPriorityMeta(art.priority);
    const crumbs = getBreadcrumbs(art, kb);
    const openCommentsCount = (art.comments || []).filter((c) => !c.resolved).length;

    const topbar = `
      <div class="kbw-topbar">
        <div class="kbw-topbar-left">
          ${ui.sidebarCollapsed ? `<button type="button" class="kbw-icon-btn" data-kbw-action="toggle-sidebar" title="Показать меню">${icon('list', 15)}</button>` : ''}
          <div class="kbw-breadcrumbs">
            ${cat ? `<button type="button" class="kbw-crumb-btn" data-kbw-action="reveal-cat" data-kbw-cat-id="${esc(cat.id)}">${esc(cat.name)}</button>` : ''}
            ${crumbs.slice(0, -1).map((c) => `<span class="kbw-crumb-sep">/</span><button type="button" class="kbw-crumb-btn" data-kbw-action="select-page" data-kbw-page-id="${esc(c.id)}">${esc(c.title)}</button>`).join('')}
          </div>
        </div>
        <div class="kbw-topbar-right">
          <button type="button" class="kbw-icon-btn" data-kbw-action="toggle-search" title="Поиск по вики (/)">${icon('search', 15)}</button>
          <button type="button" class="kbw-ai-pill is-${aiPolicy}" data-kbw-action="open-right-pane" data-kbw-val="settings" title="Политика ИИ и права доступа">
            <span>${aiMeta.symbol}</span><span class="kbw-hide-sm">${esc(aiMeta.short)}</span>
          </button>
          ${isEditing && window.LaconioSSOTCore
            ? `<div style="position:relative">
                 <button type="button" class="kbw-btn is-sm ${ui.ssotPickerOpen ? 'is-primary' : ''}" data-kbw-action="toggle-ssot-picker" title="Вставить живую переменную SSOT {{obj.field}}">
                   <span class="mono">{x}</span><span class="kbw-hide-sm"> SSOT</span>
                 </button>
                 ${ui.ssotPickerOpen
                   ? `<div class="kbw-popover kbw-ssot-picker" style="right:0;top:34px">
                        <input type="search" class="kbw-input" style="height:28px;font-size:12px;margin-bottom:6px" data-kbw-ssot-picker-search="1" value="${esc(ui.ssotPickerQuery)}" placeholder="Поиск переменной..." autocomplete="off" />
                        <div class="kbw-ssot-picker-list">
                          ${window.LaconioSSOTCore.listAllVariables(ui.ctx.server)
                            .filter((v) => { const q = (ui.ssotPickerQuery || '').trim().toLowerCase(); return !q || (v.token + ' ' + v.objectName + ' ' + v.fieldLabel).toLowerCase().includes(q); })
                            .slice(0, 40)
                            .map((v) => `<button type="button" class="kbw-ssot-pick-item" data-kbw-insert-ssot="${esc(v.token)}"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><strong class="mono">${esc(v.objectKey + '.' + v.fieldKey)}</strong> <span style="color:var(--text-muted)">${esc(v.fieldLabel)}</span></span><span class="kbw-ssot-pick-val">${esc(v.formatted)}</span></button>`).join('')}
                        </div>
                      </div>`
                   : ''}
               </div>`
            : ''}
          <button type="button" class="kbw-btn is-ghost is-sm" data-kbw-action="open-right-pane" data-kbw-val="settings" title="Свойства и права доступа">
            ${icon('shield', 14)}
          </button>
          <button type="button" class="kbw-btn is-ghost is-sm" data-kbw-action="open-right-pane" data-kbw-val="comments" title="Комментарии">
            ${icon('message', 14)}<span>${openCommentsCount || (art.comments || []).length}</span>
          </button>
          ${effAccess !== 'none' && canEditDoc
            ? `<button type="button" class="kbw-btn is-primary is-pill" data-kbw-action="toggle-mode">
                 ${isEditing ? '✓ Готово' : '✎ Редактировать'}
               </button>`
            : ''}
          <div style="position:relative">
            <button type="button" class="kbw-icon-btn" data-kbw-action="toggle-more-menu" title="Действия">•••</button>
            ${ui.moreMenuOpen
              ? `<div class="kbw-popover" style="right:0;top:34px">
                   ${canEditDoc ? `<button type="button" class="kbw-pop-item" data-kbw-action="new-subpage" data-kbw-page-id="${esc(art.id)}">+ Добавить подстраницу</button>` : ''}
                   <button type="button" class="kbw-pop-item" data-kbw-action="toggle-fav">${art.favorite ? '★ Убрать из избранного' : '☆ В избранное'}</button>
                   ${canEditDoc ? `<button type="button" class="kbw-pop-item" data-kbw-action="cycle-cover">${art.cover ? '🖼 Сменить обложку' : '🖼 Добавить обложку'}</button>` : ''}
                   ${canEditDoc ? `<button type="button" class="kbw-pop-item" data-kbw-action="duplicate-page">⧉ Дублировать</button>` : ''}
                   <button type="button" class="kbw-pop-item" data-kbw-action="export-md">↓ Экспорт Markdown (.md)</button>
                   <button type="button" class="kbw-pop-item" data-kbw-action="share-chat">${icon('message', 13)} Поделиться в чат</button>
                   <button type="button" class="kbw-pop-item" data-kbw-action="open-graph">${icon('network', 13)} Карта связей</button>
                   ${canEditDoc ? `<div class="kbw-pop-sep"></div><button type="button" class="kbw-pop-item is-danger" data-kbw-action="ask-delete-page">× Удалить страницу</button>` : ''}
                 </div>`
              : ''}
          </div>
          ${ui.rightCollapsed ? `<button type="button" class="kbw-icon-btn" data-kbw-action="toggle-right" title="Показать оглавление">${icon('layers', 15)}</button>` : ''}
        </div>
      </div>
    `;

    if (effAccess === 'none') {
      const roleObj = roles.find((r) => r.id === roleId);
      const nextAccessible = getOrderedAccessibleArticles(kb)[0];
      return `
        <section class="kbw-main">
          ${topbar}
          <div class="kbw-access-denied">
            <div class="kbw-access-denied-icon">${icon('lock', 20)}</div>
            <h3>Нет доступа к странице</h3>
            <p>Страница <strong>«${esc(art.title)}»</strong> закрыта для роли <strong>«${esc(roleObj ? roleObj.name : roleId)}»</strong>.</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:4px">
              <button type="button" class="kbw-btn is-primary is-pill" data-kbw-action="switch-owner">Роль «Владелец»</button>
              ${nextAccessible ? `<button type="button" class="kbw-btn is-pill" data-kbw-action="select-page" data-kbw-page-id="${esc(nextAccessible.id)}">Открыть доступную</button>` : ''}
            </div>
          </div>
        </section>
      `;
    }

    const desc = getDescendantIds(art.id, kb.articles);
    const parentCandidates = kb.articles.filter((a) => a.categoryId === art.categoryId && a.id !== art.id && !desc.has(a.id));

    const subpages = kb.articles
      .filter((x) => x.parentId === art.id)
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .filter((x) => getEffectiveArticleAccess(x, roleId, roles, bAcc, cat) !== 'none');

    const subpagesHtml = subpages.length
      ? `<section class="kbw-footer-sec">
           <div class="kbw-sec-head" style="margin:0">
             <h3 class="kbw-sec-title" style="font-size:15.5px">Подстраницы</h3>
             ${canEditDoc ? `<button type="button" class="kbw-btn is-sm" data-kbw-action="new-subpage" data-kbw-page-id="${esc(art.id)}">+ Подстраница</button>` : ''}
           </div>
           <div class="kbw-subpages-grid">
             ${subpages.map((sp) => `
               <button type="button" class="kbw-subpage-card" data-kbw-action="select-page" data-kbw-page-id="${esc(sp.id)}">
                 <span class="kbw-page-icon">${renderPageIconHtml(sp, 16)}</span>
                 <div style="min-width:0;flex:1">
                   <div style="font-size:13.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(sp.title)}</div>
                   <div style="font-size:12px;color:var(--text-muted)">${esc(getStatusMeta(sp.status).label)}</div>
                 </div>
               </button>
             `).join('')}
           </div>
         </section>`
      : '';

    const srv = ui.ctx && ui.ctx.server;
    const aiLinksHtml = (art.aiContextLinks && art.aiContextLinks.length) || isEditing
      ? `<section class="kbw-footer-sec">
           <div class="cu-ai-callout">
             <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
               <div class="cu-ai-callout-title" style="margin:0"><span class="cu-sparkle-grad">✦</span> Связи для ИИ-агентов</div>
               ${isEditing ? `<button type="button" class="kbw-btn is-sm" data-kbw-action="toggle-add-link">+ Связь</button>` : ''}
             </div>
             ${ui.addLinkOpen && isEditing
               ? `<div style="display:flex;flex-direction:column;gap:7px;padding:10px;border:1px solid var(--border-card);border-radius:10px;background:var(--bg-card)">
                    <div class="kbw-field-row">
                      <input type="text" class="kbw-input" id="kbw-new-link-feature" placeholder="Будущая фича / тема" />
                      <input type="text" class="kbw-input" id="kbw-new-link-rel" placeholder="Связь" />
                    </div>
                    <select class="kbw-select" id="kbw-new-link-target">${kb.articles.map((a) => `<option value="${esc(a.id)}">${esc(a.title)}</option>`).join('')}</select>
                    <textarea class="kbw-textarea" id="kbw-new-link-hint" style="min-height:48px" placeholder="Подсказка для ИИ-агента..."></textarea>
                    <div style="display:flex;gap:6px;justify-content:flex-end">
                      <button type="button" class="kbw-btn is-sm" data-kbw-action="toggle-add-link">Отмена</button>
                      <button type="button" class="kbw-btn is-primary is-sm" data-kbw-action="save-new-link">Сохранить</button>
                    </div>
                  </div>`
               : ''}
             ${(art.aiContextLinks || []).map((lnk, lIdx) => {
               const targetArt = kb.articles.find((a) => a.id === lnk.targetArticleId);
               const isSelf = lnk.targetArticleId === art.id;
               const scenMatch = srv && Array.isArray(srv.agentDemoScenarios)
                 ? srv.agentDemoScenarios.find((s) => (lnk.futureFeature || '').toLowerCase().includes('пушка') ? s.id === 'sc-cannon-design' : (lnk.futureFeature || '').toLowerCase().includes('алкоголь') ? s.id === 'sc-alcohol-cooking' : false)
                 : null;
               return `
                 <div class="ai-link-row">
                   <div>
                     <div style="font-size:13.5px;font-weight:600;color:var(--text-primary)">${esc(lnk.futureFeature)} <span style="color:var(--text-muted);font-weight:500">→ ${esc(lnk.relation)}</span></div>
                     <div style="font-size:13px;color:var(--text-secondary)">${esc(lnk.hint)}</div>
                   </div>
                   <div style="display:flex;gap:6px;flex-shrink:0;align-items:center">
                     ${scenMatch ? `<button type="button" class="kbw-btn is-primary is-sm is-pill" data-run-scenario="${esc(scenMatch.id)}">Спросить ИИ</button>` : ''}
                     ${targetArt && !isSelf ? `<button type="button" class="kbw-btn is-sm" data-open-kb="${esc(targetArt.id)}">Открыть</button>` : ''}
                     ${isEditing ? `<button type="button" class="kbw-mini-act" data-kbw-action="del-link" data-kbw-idx="${lIdx}">×</button>` : ''}
                   </div>
                 </div>
               `;
             }).join('')}
           </div>
         </section>`
      : '';

    const historyHtml = art.autoUpdateHistory && art.autoUpdateHistory.length
      ? `<section class="kbw-footer-sec">
           <div class="kbw-sec-head" style="margin:0;cursor:pointer" data-kbw-action="toggle-history">
             <h3 class="kbw-sec-title" style="font-size:14.5px;display:flex;align-items:center;gap:6px;color:var(--text-secondary)">
               <span style="display:inline-flex;transform:rotate(${ui.historyOpen ? '90deg' : '0deg'})">${icon('chevron-right', 12)}</span>
               История синхронизации Git (${art.autoUpdateHistory.length})
             </h3>
             <span class="mono" style="font-size:12px;color:var(--text-muted)">${esc(art.repoPath || '')}</span>
           </div>
           ${ui.historyOpen
             ? `<div>${art.autoUpdateHistory.map((entry) => `<div class="auto-update-entry ${entry._isNew ? 'is-new' : ''}"><span class="commit-pill">#${esc(entry.commit)}</span><span class="model-badge ${getModelBadgeClass(entry.agentModel)}">${esc(entry.agentModel)}</span><span style="flex:1;color:var(--text-secondary)">${esc(entry.summary)}</span><span style="font-size:12px;color:var(--text-muted);white-space:nowrap">${esc(entry.date)}</span></div>`).join('')}</div>`
             : ''}
         </section>`
      : '';

    const ordered = getOrderedAccessibleArticles(kb);
    const curIdx = ordered.findIndex((a) => a.id === art.id);
    const prevArt = curIdx > 0 ? ordered[curIdx - 1] : null;
    const nextArt = curIdx >= 0 && curIdx < ordered.length - 1 ? ordered[curIdx + 1] : null;
    const prevCat = prevArt ? getCategoryById(prevArt.categoryId) : null;
    const nextCat = nextArt ? getCategoryById(nextArt.categoryId) : null;

    const prevNextHtml = prevArt || nextArt
      ? `<nav class="kbw-prev-next" aria-label="Навигация по статьям">
           ${prevArt
             ? `<button type="button" class="kbw-pn-card" data-kbw-action="select-page" data-kbw-page-id="${esc(prevArt.id)}">
                  <span class="kbw-pn-dir">← Назад</span>
                  <span class="kbw-pn-title">${prevCat ? `${esc(prevCat.name)}: ` : ''}${isEmoji(prevArt.icon) ? `${esc(prevArt.icon)} ` : ''}${esc(prevArt.title)}</span>
                </button>`
             : `<div></div>`}
           ${nextArt
             ? `<button type="button" class="kbw-pn-card is-next" data-kbw-action="select-page" data-kbw-page-id="${esc(nextArt.id)}">
                  <span class="kbw-pn-dir">Далее →</span>
                  <span class="kbw-pn-title">${nextCat ? `${esc(nextCat.name)}: ` : ''}${isEmoji(nextArt.icon) ? `${esc(nextArt.icon)} ` : ''}${esc(nextArt.title)}</span>
                </button>`
             : `<div></div>`}
         </nav>`
      : '';

    return `
      <section class="kbw-main">
        ${topbar}
        <div class="kbw-page-scroll">
          <article class="kbw-page">
            ${art.cover
              ? `<div class="kbw-cover kbw-cover-${esc(art.cover)}">
                   ${isEditing ? `<div class="kbw-cover-actions"><button type="button" class="kbw-btn is-sm" data-kbw-action="cycle-cover">Сменить</button><button type="button" class="kbw-btn is-sm" data-kbw-action="remove-cover">Убрать</button></div>` : ''}
                 </div>`
              : ''}

            ${!canEditDoc
              ? `<div class="kbw-readonly-banner">
                   <span>${icon('eye', 14)} Режим: <strong>${esc(ACCESS_LABELS[effAccess])}</strong>${effAccess === 'comment' ? ' — можно оставлять комментарии.' : ' — только чтение.'}</span>
                   <button type="button" class="kbw-btn is-sm" data-kbw-action="open-right-pane" data-kbw-val="settings">Права доступа</button>
                 </div>`
              : ''}

            <header class="kbw-doc-header">
              <div class="kbw-doc-title-row">
                <div style="position:relative">
                  <button type="button" class="kbw-doc-icon-btn" ${isEditing ? 'data-kbw-action="toggle-icon-picker"' : 'disabled'} title="${isEditing ? 'Сменить иконку' : ''}">${renderPageIconHtml(art, 24)}</button>
                  ${ui.iconPickerOpen && isEditing
                    ? `<div class="kbw-popover" style="left:0;top:44px;width:230px">
                         <div style="font-size:12px;color:var(--text-muted);padding:2px 6px">Эмодзи</div>
                         <div class="kbw-icon-picker-grid">${PAGE_EMOJI_PICKS.map((em) => `<button type="button" class="kbw-icon-pick-btn" data-kbw-action="set-page-icon" data-kbw-val="${esc(em)}">${em}</button>`).join('')}</div>
                         <div class="kbw-pop-sep"></div>
                         <div style="font-size:12px;color:var(--text-muted);padding:2px 6px">Иконки</div>
                         <div class="kbw-icon-picker-grid">${CATEGORY_ICONS.slice(0, 12).map((ic) => `<button type="button" class="kbw-icon-pick-btn" data-kbw-action="set-page-icon" data-kbw-val="${ic}">${icon(ic, 15)}</button>`).join('')}</div>
                       </div>`
                    : ''}
                </div>
                ${isEditing
                  ? `<textarea rows="1" class="kbw-doc-title-input" data-kbw-doc-field="title" data-kbw-autosize="1" placeholder="Название страницы...">${esc(art.title || '')}</textarea>`
                  : `<h1 class="kbw-doc-title-view">${esc(art.title || 'Без названия')}</h1>`}
              </div>

              ${isEditing
                ? `<textarea rows="1" class="kbw-doc-summary-input" data-kbw-doc-field="summary" data-kbw-autosize="1" placeholder="Краткое описание (одна строка под заголовком)...">${esc(art.summary || '')}</textarea>`
                : art.summary ? `<p class="kbw-doc-summary-view">${renderInlineMd(art.summary)}</p>` : ''}

              <div class="kbw-meta-strip">
                <span class="kbw-badge"><span class="kbw-dot" style="background:${esc(stMeta.color)}"></span>${esc(stMeta.label)}</span>
                <span class="kbw-badge"><span class="kbw-dot" style="background:${esc(prMeta.color)}"></span>${esc(prMeta.label)}</span>
                <span>Обновлено: ${esc(art.updatedAt || '—')}</span>
                ${(art.tags || []).slice(0, 3).map((tg) => `<span class="kbw-badge">#${esc(tg)}</span>`).join('')}
                <button type="button" class="kbw-meta-link" data-kbw-action="open-right-pane" data-kbw-val="settings">Свойства и права →</button>
              </div>
            </header>

            ${(() => {
              const core = window.LaconioSSOTCore;
              const srvRef = ui.ctx && ui.ctx.server;
              if (!core || !srvRef) return '';
              const pendRevs = core.getPendingReviewsForArticle(srvRef, art.id);
              if (!pendRevs.length) return '';
              return `<div class="kbw-ssot-review-banner">
                <div class="kbw-ssot-review-banner-text">
                  <strong>⚠ Требует ревью SSOT (${pendRevs.length})</strong>
                  <span>${pendRevs.slice(0, 2).map((r) => `${esc(r.sourceObjectName)}: ${esc(r.summary)}`).join(' · ')}</span>
                </div>
                <div class="kbw-ssot-review-banner-actions">
                  <button type="button" class="kbw-btn is-primary is-sm" data-kbw-action="ssot-ai-review-art" data-kbw-rev-id="${esc(pendRevs[0].id)}">✦ Обновить через ИИ</button>
                  <button type="button" class="kbw-btn is-sm" data-kbw-action="open-right-pane" data-kbw-val="ssot">Открыть ревью</button>
                  <button type="button" class="kbw-btn is-sm" data-kbw-action="ssot-resolve-rev" data-kbw-rev-id="${esc(pendRevs[0].id)}">✓ Актуально</button>
                </div>
              </div>`;
            })()}

            ${isEditing
              ? `<div class="kbw-edit-props-bar">
                   <select class="kbw-inline-select" data-kbw-prop="status" title="Статус">${STATUS_OPTIONS.map((s) => `<option value="${s.id}" ${art.status === s.id ? 'selected' : ''}>● ${esc(s.label)}</option>`).join('')}</select>
                   <select class="kbw-inline-select" data-kbw-prop="priority" title="Приоритет">${PRIORITY_OPTIONS.map((p) => `<option value="${p.id}" ${art.priority === p.id ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}</select>
                   <select class="kbw-inline-select" data-kbw-prop="categoryId" title="Раздел">${cats.map((c) => `<option value="${esc(c.id)}" ${art.categoryId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
                   <select class="kbw-inline-select" data-kbw-prop="parentId" title="Вложить в страницу"><option value="">Корень раздела</option>${parentCandidates.map((p) => `<option value="${esc(p.id)}" ${art.parentId === p.id ? 'selected' : ''}>↳ ${esc(p.title)}</option>`).join('')}</select>
                   <select class="kbw-inline-select" data-kbw-prop="aiAccess" title="Доступ для ИИ">${AI_POLICIES.map((p) => `<option value="${p.id}" ${aiPolicy === p.id ? 'selected' : ''}>${p.symbol} ${esc(p.short)}</option>`).join('')}</select>
                 </div>`
              : ''}

            <section class="kbw-blocks">
              ${(art.blocks || []).map((blk, idx, arr) => renderBlockHtml(blk, idx, arr.length, art, isEditing)).join('')}
            </section>

            ${isEditing
              ? `<div class="kbw-quick-add-bar">
                   ${QUICK_ADD_BLOCKS.map((b) => `<button type="button" class="kbw-quick-add-btn" data-kbw-action="add-block" data-kbw-val="${b.type}">${esc(b.label)}</button>`).join('')}
                   <button type="button" class="kbw-quick-add-btn" data-kbw-action="toggle-palette">+ Ещё ▾</button>
                   ${ui.paletteOpen
                     ? `<div class="kbw-block-palette">
                          ${BLOCK_PALETTE_GROUPS.map((g) => `
                            <div>
                              <div class="kbw-palette-group-title">${esc(g.title)}</div>
                              <div class="kbw-palette-grid">
                                ${g.items.map((it) => `<button type="button" class="kbw-palette-item" data-kbw-action="add-block" data-kbw-val="${it.type}"><span class="kbw-palette-short">${esc(it.short)}</span><span>${esc(it.label)}</span></button>`).join('')}
                              </div>
                            </div>
                          `).join('')}
                        </div>`
                     : ''}
                 </div>`
              : ''}

            ${subpagesHtml}
            ${aiLinksHtml}
            ${historyHtml}
            ${prevNextHtml}
          </article>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // Rendering: Right Column — Pure PolitMine TOC + On-Demand Drawer
  // =========================================================================

  function renderRightColumnHtml(kb, art) {
    if (!art) {
      return `<aside class="kbw-right"><div class="kbw-right-body"><div class="kbw-search-empty">Нет активной страницы</div></div></aside>`;
    }
    const cat = getCategoryById(art.categoryId);
    const roles = getRoles();
    const roleId = getActiveRoleId();
    const bAcc = getBranchAccess();
    const effAccess = getEffectiveArticleAccess(art, roleId, roles, bAcc, cat);
    const canEditDoc = effAccess === 'edit';
    const canComment = effAccess === 'edit' || effAccess === 'comment';
    const aiPolicy = getAiAccessPolicy(art, cat);
    const comments = art.comments || [];
    const openCount = comments.filter((c) => !c.resolved).length;

    const ssotCore = window.LaconioSSOTCore;
    const ssotSrv = ui.ctx && ui.ctx.server;
    const ssotPendingRevs = ssotCore && ssotSrv ? ssotCore.getPendingReviewsForArticle(ssotSrv, art.id) : [];

    if (ui.rightPane === 'ssot' && ssotCore && ssotSrv) {
      const reg = ssotCore.ensureRegistry(ssotSrv);
      const scan = ssotCore.scanKbReferences(ssotSrv);
      const pageTokens = scan.byArticleId[art.id] || [];
      const linkedObjs = (reg.relations || [])
        .filter((r) => r.targetType === 'kb' && r.targetId === art.id)
        .map((r) => ({ rel: r, obj: ssotCore.findObjectByIdOrKey(reg, r.sourceId) }))
        .filter((x) => x.obj);
      return `
        <aside class="kbw-right" aria-label="SSOT и зависимости">
          <div class="kbw-right-head">
            <button type="button" class="kbw-btn is-ghost is-sm" style="padding-left:4px" data-kbw-action="open-right-pane" data-kbw-val="toc">← На этой странице</button>
            <button type="button" class="kbw-icon-btn" data-kbw-action="toggle-right" title="Закрыть">×</button>
          </div>
          <div class="kbw-right-body">
            ${ssotPendingRevs.length
              ? `<div class="kbw-insp-section">
                   <div class="kbw-insp-title" style="color:var(--cu-amber-text)">Требует ревью (${ssotPendingRevs.length})</div>
                   ${ssotPendingRevs.map((r) => `<div style="border:1px solid var(--border-card);border-left:3px solid var(--cu-amber);border-radius:10px;padding:9px 11px;background:var(--bg-subtle);display:flex;flex-direction:column;gap:6px"><div style="font-size:12.5px;font-weight:600">${esc(r.sourceObjectName)}</div><div class="mono" style="font-size:12px;color:var(--text-secondary)">${esc(r.summary)}</div><div style="display:flex;gap:5px;flex-wrap:wrap"><button type="button" class="kbw-btn is-primary is-sm" data-kbw-action="ssot-ai-review-art" data-kbw-rev-id="${esc(r.id)}">✦ ИИ</button><button type="button" class="kbw-btn is-sm" data-kbw-action="ssot-resolve-rev" data-kbw-rev-id="${esc(r.id)}">✓ Актуально</button></div></div>`).join('')}
                 </div>`
              : ''}
            <div class="kbw-insp-section">
              <div class="kbw-insp-title">Живые переменные (${pageTokens.length})</div>
              ${pageTokens.length
                ? `<div style="display:flex;flex-direction:column;gap:5px">${pageTokens.map((tk) => { const res = ssotCore.resolveToken(ssotSrv, tk.objectKey, tk.fieldKey); return `<button type="button" class="kbw-ssot-insp-row" ${res.found ? `data-kbw-open-ssot="${esc(res.object.id)}"` : 'disabled'}><span class="mono" style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(tk.objectKey + '.' + tk.fieldKey)}</span><span class="kbw-ssot-pick-val">${res.found ? esc(res.formatted) : 'нет'}</span></button>`; }).join('')}</div>`
                : `<div style="font-size:12.5px;color:var(--text-muted)">Токенов {{объект.поле}} пока нет. В режиме правки нажмите «{x} SSOT».</div>`}
            </div>
            <div class="kbw-insp-section">
              <div class="kbw-insp-title">Связанные объекты (${linkedObjs.length})</div>
              ${linkedObjs.length
                ? `<div style="display:flex;flex-direction:column;gap:5px">${linkedObjs.map(({ rel, obj }) => `<button type="button" class="kbw-ssot-insp-row" data-kbw-open-ssot="${esc(obj.id)}"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><strong>${esc(obj.name)}</strong><br /><span style="font-size:12px;color:var(--text-muted)">${esc(rel.label)}</span></span><span class="mono" style="font-size:12px;color:var(--text-muted)">v${obj.version || 1}</span></button>`).join('')}</div>`
                : `<div style="font-size:12.5px;color:var(--text-muted)">Нет связей с объектами SSOT.</div>`}
              <button type="button" class="kbw-btn is-sm" style="margin-top:4px;width:100%" data-kbw-action="open-ssot-hub">Открыть Реестр SSOT →</button>
            </div>
          </div>
        </aside>
      `;
    }

    if (ui.rightPane === 'toc') {
      const tocItems = (art.blocks || []).filter((b) =>
        b.type === 'heading' ||
        (b.title && ['recipes', 'table', 'cards_grid', 'event_meta', 'timeline', 'pain_points', 'checklist'].includes(b.type))
      );
      if (!ui.activeTocId && tocItems[0]) ui.activeTocId = tocItems[0].id;
      return `
        <aside class="kbw-right" aria-label="На этой странице">
          <div class="kbw-right-head">
            <span class="kbw-right-label">На этой странице</span>
            <button type="button" class="kbw-icon-btn" data-kbw-action="toggle-right" title="Скрыть оглавление">×</button>
          </div>
          <div class="kbw-right-body">
            ${tocItems.length
              ? `<nav class="kbw-toc-list">
                   ${tocItems.map((b) => `
                     <button type="button" class="kbw-toc-link ${b.level === 3 ? 'is-sub' : ''} ${ui.activeTocId === b.id ? 'is-active' : ''}" data-kbw-action="jump-blk" data-kbw-blk-id="${esc(b.id)}">
                       ${b.icon ? `<span style="font-size:13px;line-height:1;flex-shrink:0">${esc(b.icon)}</span>` : ''}
                       <span class="kbw-toc-text">${esc(b.type === 'heading' ? b.text || 'Раздел' : b.title)}</span>
                     </button>
                   `).join('')}
                 </nav>`
              : `<div style="font-size:12.5px;color:var(--text-muted);padding:0 10px">Добавьте заголовки H2, чтобы появилось оглавление.</div>`}

            <div class="kbw-right-footer-links">
              <button type="button" class="kbw-drawer-link" data-kbw-action="open-right-pane" data-kbw-val="settings">
                <span>Свойства и права</span>
                <span class="kbw-drawer-link-sub">${getAiMeta(aiPolicy).symbol} · ${roles.length} рол.</span>
              </button>
              <button type="button" class="kbw-drawer-link" data-kbw-action="open-right-pane" data-kbw-val="comments">
                <span>Комментарии</span>
                <span class="kbw-drawer-link-sub">${openCount || comments.length}</span>
              </button>
              ${ssotCore
                ? `<button type="button" class="kbw-drawer-link" data-kbw-action="open-right-pane" data-kbw-val="ssot">
                     <span>Объекты SSOT</span>
                     <span class="kbw-drawer-link-sub">${ssotPendingRevs.length ? `⚠ ${ssotPendingRevs.length}` : '→'}</span>
                   </button>`
                : ''}
            </div>
          </div>
        </aside>
      `;
    }

    if (ui.rightPane === 'settings') {
      const cats = getSortedCategories(kb);
      const desc = getDescendantIds(art.id, kb.articles);
      const parentCandidates = kb.articles.filter((a) => a.categoryId === art.categoryId && a.id !== art.id && !desc.has(a.id));
      return `
        <aside class="kbw-right" aria-label="Свойства и доступ">
          <div class="kbw-right-head">
            <button type="button" class="kbw-btn is-ghost is-sm" style="padding-left:4px" data-kbw-action="open-right-pane" data-kbw-val="toc">← На этой странице</button>
            <button type="button" class="kbw-icon-btn" data-kbw-action="toggle-right" title="Закрыть">×</button>
          </div>
          <div class="kbw-right-body">
            <div class="kbw-insp-section">
              <div class="kbw-insp-title">Доступ для нейросети (ИИ)</div>
              <div class="kbw-ai-radio-list">
                ${AI_POLICIES.map((p) => `
                  <button type="button" class="kbw-ai-radio ${aiPolicy === p.id ? 'is-active is-' + p.id : ''}" data-kbw-action="set-ai-policy" data-kbw-val="${p.id}" ${canEditDoc ? '' : 'disabled'}>
                    <span style="font-size:15px;line-height:1.2">${p.symbol}</span>
                    <div style="min-width:0"><div class="kbw-ai-radio-title">${esc(p.label)}</div><div class="kbw-ai-radio-desc">${esc(p.desc)}</div></div>
                  </button>
                `).join('')}
              </div>
              <div class="kbw-field">
                <label for="kbw-insp-ainote">Примечание для ИИ</label>
                <textarea id="kbw-insp-ainote" class="kbw-textarea" style="min-height:54px;font-size:12.5px" data-kbw-doc-field="aiNote" ${canEditDoc ? '' : 'disabled'} placeholder="Напр.: учитывать лимит TPS...">${esc(art.aiNote || '')}</textarea>
              </div>
            </div>

            <div class="kbw-insp-section">
              <div class="kbw-insp-title">Права доступа по ролям</div>
              <div class="kbw-role-matrix">
                ${roles.map((r) => {
                  const isOwnerRole = r.isOwner || r.id === 'owner';
                  const val = isOwnerRole ? 'edit' : ((art.permissions && art.permissions[r.id]) || (cat && cat.defaultPermissions && cat.defaultPermissions[r.id]) || r.defaultWorkspaceAccess || 'view');
                  return `
                    <div class="kbw-role-row">
                      <div class="kbw-role-info"><span class="kbw-dot" style="background:${esc(r.color || '#8a8f9c')}"></span><span class="kbw-role-name">${esc(r.name)}</span></div>
                      <select class="kbw-role-select" data-kbw-role-perm="${esc(r.id)}" ${!canEditDoc || isOwnerRole ? 'disabled' : ''}>
                        <option value="edit" ${val === 'edit' ? 'selected' : ''}>Редакт.</option>
                        <option value="comment" ${val === 'comment' ? 'selected' : ''}>Комм.</option>
                        <option value="view" ${val === 'view' ? 'selected' : ''}>Чтение</option>
                        <option value="none" ${val === 'none' ? 'selected' : ''}>Нет</option>
                      </select>
                    </div>
                  `;
                }).join('')}
              </div>
              ${canEditDoc
                ? `<div class="kbw-preset-grid">
                     <button type="button" class="kbw-btn is-sm" data-kbw-action="perm-preset" data-kbw-val="all-view">Всем чтение</button>
                     <button type="button" class="kbw-btn is-sm" data-kbw-action="perm-preset" data-kbw-val="dev-only">Только девы</button>
                     <button type="button" class="kbw-btn is-sm" data-kbw-action="perm-preset" data-kbw-val="private">Приватный</button>
                     <button type="button" class="kbw-btn is-sm" data-kbw-action="perm-preset" data-kbw-val="from-cat">Как в разделе</button>
                   </div>`
                : ''}
            </div>

            <div class="kbw-insp-section">
              <div class="kbw-insp-title">Свойства страницы</div>
              <div class="kbw-field-row">
                <div class="kbw-field">
                  <label>Статус</label>
                  <select class="kbw-select" data-kbw-prop="status" ${canEditDoc ? '' : 'disabled'}>${STATUS_OPTIONS.map((s) => `<option value="${s.id}" ${art.status === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}</select>
                </div>
                <div class="kbw-field">
                  <label>Приоритет</label>
                  <select class="kbw-select" data-kbw-prop="priority" ${canEditDoc ? '' : 'disabled'}>${PRIORITY_OPTIONS.map((p) => `<option value="${p.id}" ${art.priority === p.id ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}</select>
                </div>
              </div>
              <div class="kbw-field">
                <label>Раздел</label>
                <select class="kbw-select" data-kbw-prop="categoryId" ${canEditDoc ? '' : 'disabled'}>${cats.map((c) => `<option value="${esc(c.id)}" ${art.categoryId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
              </div>
              <div class="kbw-field">
                <label>Родительская страница</label>
                <select class="kbw-select" data-kbw-prop="parentId" ${canEditDoc ? '' : 'disabled'}><option value="">Корень раздела</option>${parentCandidates.map((p) => `<option value="${esc(p.id)}" ${art.parentId === p.id ? 'selected' : ''}>${esc(p.title)}</option>`).join('')}</select>
              </div>
              <div class="kbw-field">
                <label>Тип документа</label>
                <select class="kbw-select" data-kbw-prop="docType" ${canEditDoc ? '' : 'disabled'}>${DOC_TYPES.map((t) => `<option value="${t.id}" ${art.docType === t.id ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}</select>
              </div>
              <div class="kbw-field">
                <label>Теги</label>
                <div style="display:flex;flex-wrap:wrap;gap:5px">
                  ${(art.tags || []).map((tg, i) => `<span class="kbw-tag-chip">${esc(tg)}${canEditDoc ? `<button type="button" data-kbw-action="rm-tag" data-kbw-idx="${i}">×</button>` : ''}</span>`).join('')}
                  ${canEditDoc ? `<input type="text" class="kbw-tag-add-input" data-kbw-tag-input="1" value="${esc(ui.tagDraft)}" placeholder="+ тег (Enter)" />` : ''}
                </div>
              </div>
              <div class="kbw-field">
                <label>Файл в Git</label>
                <input type="text" class="kbw-input mono" style="font-size:12px" data-kbw-doc-field="repoPath" value="${esc(art.repoPath || '')}" ${canEditDoc ? '' : 'disabled'} placeholder="plugins/.../config.yml" />
                ${canEditDoc ? `<label class="kbw-locked-row" style="margin-top:3px"><input type="checkbox" data-kbw-doc-check="autoSync" ${art.autoSync ? 'checked' : ''} /><span>Авто-синк с репозиторием</span></label>` : ''}
              </div>
            </div>
          </div>
        </aside>
      `;
    }

    const visibleComments = ui.commentsFilter === 'open' ? comments.filter((c) => !c.resolved) : comments;
    const curUser = ui.ctx && ui.ctx.currentUser;
    return `
      <aside class="kbw-right" aria-label="Комментарии">
        <div class="kbw-right-head">
          <button type="button" class="kbw-btn is-ghost is-sm" style="padding-left:4px" data-kbw-action="open-right-pane" data-kbw-val="toc">← На этой странице</button>
          <button type="button" class="kbw-icon-btn" data-kbw-action="toggle-right" title="Закрыть">×</button>
        </div>
        <div class="kbw-right-body">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
            <span class="kbw-insp-title">Комментарии (${comments.length})</span>
            <div class="kbw-quick-pills">
              <button type="button" class="kbw-qpill ${ui.commentsFilter === 'all' ? 'is-active' : ''}" data-kbw-action="cmt-filter" data-kbw-val="all">Все</button>
              <button type="button" class="kbw-qpill ${ui.commentsFilter === 'open' ? 'is-active' : ''}" data-kbw-action="cmt-filter" data-kbw-val="open">${openCount}</button>
            </div>
          </div>
          <div class="kbw-comment-list">
            ${visibleComments.length
              ? visibleComments.map((c) => {
                  const initials = String(c.authorName || '?').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
                  const isMine = curUser && c.authorId === curUser.id;
                  const roleObj = roles.find((r) => r.id === c.authorRoleId);
                  return `
                    <div class="kbw-comment-card ${c.resolved ? 'is-resolved' : ''}">
                      <div class="kbw-comment-head">
                        <span class="kbw-avatar" style="background:${esc((roleObj && roleObj.color) || '#5c606c')}">${esc(initials)}</span>
                        <span class="kbw-comment-author">${esc(c.authorName || 'Участник')}</span>
                        <span class="kbw-comment-time">${esc(c.time || '')}</span>
                      </div>
                      <div class="kbw-comment-body">${esc(c.text || '')}</div>
                      ${(canEditDoc || isMine)
                        ? `<div class="kbw-comment-actions">
                             ${canEditDoc ? `<button type="button" class="kbw-btn is-sm is-ghost" data-kbw-action="cmt-resolve" data-kbw-cmt-id="${esc(c.id)}">${c.resolved ? 'Вернуть' : '✓ Решено'}</button>` : ''}
                             <button type="button" class="kbw-btn is-sm is-ghost is-danger" data-kbw-action="cmt-del" data-kbw-cmt-id="${esc(c.id)}">Удалить</button>
                           </div>`
                        : ''}
                    </div>
                  `;
                }).join('')
              : `<div class="kbw-search-empty" style="padding:14px 6px">Комментариев пока нет.</div>`}
          </div>
          ${canComment
            ? `<form class="kbw-comment-form" data-kbw-comment-form="1">
                 <textarea class="kbw-textarea" id="kbw-comment-input" style="min-height:68px;font-size:12.5px" placeholder="Оставить комментарий..."></textarea>
                 <div style="display:flex;justify-content:flex-end"><button type="submit" class="kbw-btn is-primary is-sm is-pill">Отправить</button></div>
               </form>`
            : `<div style="font-size:12.5px;color:var(--text-muted);background:var(--bg-subtle);border:1px solid var(--border-hairline);border-radius:10px;padding:10px 12px">Для вашей роли комментирование ограничено.</div>`}
        </div>
      </aside>
    `;
  }

  // =========================================================================
  // Rendering: Modals
  // =========================================================================

  function renderModalHtml(kb) {
    if (!ui.modal) return '';
    const m = ui.modal;
    const cats = getSortedCategories(kb);
    const roles = getRoles();

    if (m.type === 'new-page') {
      const targetCatId = m.categoryId || (cats[0] && cats[0].id) || '';
      const parentOpts = kb.articles.filter((a) => a.categoryId === targetCatId);
      return `
        <div class="kbw-modal-backdrop" data-kbw-modal-close="backdrop">
          <div class="kbw-modal" role="dialog" aria-modal="true">
            <div class="kbw-modal-head"><h3>Новая страница</h3><button type="button" class="kbw-icon-btn" data-kbw-modal-close="1">×</button></div>
            <div class="kbw-modal-body">
              <div class="kbw-field">
                <label>Шаблон</label>
                <div class="kbw-template-grid">${PAGE_TEMPLATES.map((tpl) => `<button type="button" class="kbw-tpl-card ${m.templateId === tpl.id ? 'is-active' : ''}" data-kbw-action="modal-tpl" data-kbw-val="${tpl.id}"><span class="kbw-tpl-title">${esc(tpl.icon)} ${esc(tpl.title)}</span><span class="kbw-tpl-desc">${esc(tpl.desc)}</span></button>`).join('')}</div>
              </div>
              <div class="kbw-field"><label for="kbw-np-title">Название страницы</label><input type="text" class="kbw-input" id="kbw-np-title" value="${esc(m.title || '')}" placeholder="Например: Плагин ClansCore или Крафты брони Т3" autofocus /></div>
              <div class="kbw-field-row">
                <div class="kbw-field"><label for="kbw-np-cat">Раздел</label><select class="kbw-select" id="kbw-np-cat" data-kbw-modal-field="categoryId">${cats.map((c) => `<option value="${esc(c.id)}" ${c.id === targetCatId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
                <div class="kbw-field"><label for="kbw-np-parent">Вложить в страницу</label><select class="kbw-select" id="kbw-np-parent"><option value="">Корень раздела</option>${parentOpts.map((p) => `<option value="${esc(p.id)}" ${p.id === m.parentId ? 'selected' : ''}>${esc(p.title)}</option>`).join('')}</select></div>
              </div>
              <div class="kbw-field-row">
                <div class="kbw-field"><label for="kbw-np-status">Статус</label><select class="kbw-select" id="kbw-np-status">${STATUS_OPTIONS.map((s) => `<option value="${s.id}" ${(m.status || 'draft') === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}</select></div>
                <div class="kbw-field"><label for="kbw-np-priority">Приоритет</label><select class="kbw-select" id="kbw-np-priority">${PRIORITY_OPTIONS.map((p) => `<option value="${p.id}" ${(m.priority || 'medium') === p.id ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}</select></div>
              </div>
              <div class="kbw-field"><label for="kbw-np-ai">Доступ для нейросети (ИИ)</label><select class="kbw-select" id="kbw-np-ai">${AI_POLICIES.map((p) => `<option value="${p.id}" ${(m.aiAccess || 'allow') === p.id ? 'selected' : ''}>${p.symbol} ${esc(p.label)}</option>`).join('')}</select></div>
            </div>
            <div class="kbw-modal-foot">
              <span style="font-size:12px;color:var(--text-muted)">Права ролей наследуются из раздела</span>
              <div style="display:flex;gap:8px"><button type="button" class="kbw-btn is-pill" data-kbw-modal-close="1">Отмена</button><button type="button" class="kbw-btn is-primary is-pill" data-kbw-action="modal-create-page">Создать страницу</button></div>
            </div>
          </div>
        </div>
      `;
    }

    if (m.type === 'category') {
      const isEdit = Boolean(m.catId);
      const otherCats = cats.filter((c) => c.id !== m.catId);
      const perms = m.defaultPermissions || getDefaultRolePerms(roles);
      return `
        <div class="kbw-modal-backdrop" data-kbw-modal-close="backdrop">
          <div class="kbw-modal" role="dialog" aria-modal="true">
            <div class="kbw-modal-head"><h3>${isEdit ? 'Настройка раздела' : 'Новый раздел'}</h3><button type="button" class="kbw-icon-btn" data-kbw-modal-close="1">×</button></div>
            <div class="kbw-modal-body">
              <div class="kbw-field"><label for="kbw-cat-name">Название раздела</label><input type="text" class="kbw-input" id="kbw-cat-name" value="${esc(m.name || '')}" placeholder="Например: Плагины, Крафты, Экономика" autofocus /></div>
              <div class="kbw-field"><label for="kbw-cat-desc">Описание</label><input type="text" class="kbw-input" id="kbw-cat-desc" value="${esc(m.description || '')}" placeholder="Что хранится в этом разделе" /></div>
              <div class="kbw-field"><label>Политика ИИ по умолчанию</label><select class="kbw-select" id="kbw-cat-ai">${AI_POLICIES.map((p) => `<option value="${p.id}" ${(m.defaultAiAccess || 'allow') === p.id ? 'selected' : ''}>${p.symbol} ${esc(p.label)}</option>`).join('')}</select></div>
              <div class="kbw-field">
                <label>Права ролей по умолчанию</label>
                <div class="kbw-role-matrix">
                  ${roles.map((r) => {
                    const isOwnerRole = r.isOwner || r.id === 'owner';
                    const val = isOwnerRole ? 'edit' : (perms[r.id] || r.defaultWorkspaceAccess || 'view');
                    return `<div class="kbw-role-row"><div class="kbw-role-info"><span class="kbw-dot" style="background:${esc(r.color || '#8a8f9c')}"></span><span class="kbw-role-name">${esc(r.name)}</span></div><select class="kbw-role-select" data-kbw-cat-perm="${esc(r.id)}" ${isOwnerRole ? 'disabled' : ''}><option value="edit" ${val === 'edit' ? 'selected' : ''}>Редакт.</option><option value="comment" ${val === 'comment' ? 'selected' : ''}>Комм.</option><option value="view" ${val === 'view' ? 'selected' : ''}>Чтение</option><option value="none" ${val === 'none' ? 'selected' : ''}>Нет</option></select></div>`;
                  }).join('')}
                </div>
              </div>
              ${isEdit
                ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:10px;border-top:1px solid var(--border-hairline)">
                     <div style="display:flex;gap:6px"><button type="button" class="kbw-btn is-sm" data-kbw-action="modal-cat-move" data-kbw-val="-1">↑ Выше</button><button type="button" class="kbw-btn is-sm" data-kbw-action="modal-cat-move" data-kbw-val="1">↓ Ниже</button></div>
                     ${otherCats.length ? `<div style="display:flex;gap:6px;align-items:center"><select class="kbw-inline-select" id="kbw-del-cat-target">${otherCats.map((c) => `<option value="${esc(c.id)}">Перенести в: ${esc(c.name)}</option>`).join('')}</select><button type="button" class="kbw-btn is-sm is-danger" data-kbw-action="modal-del-cat">Удалить</button></div>` : ''}
                   </div>`
                : ''}
            </div>
            <div class="kbw-modal-foot"><div></div><div style="display:flex;gap:8px"><button type="button" class="kbw-btn is-pill" data-kbw-modal-close="1">Отмена</button><button type="button" class="kbw-btn is-primary is-pill" data-kbw-action="modal-save-cat">${isEdit ? 'Сохранить' : 'Создать раздел'}</button></div></div>
          </div>
        </div>
      `;
    }

    if (m.type === 'confirm-delete-page') {
      const art = getArticleById(m.pageId);
      const kids = kb.articles.filter((a) => a.parentId === m.pageId);
      return `
        <div class="kbw-modal-backdrop" data-kbw-modal-close="backdrop">
          <div class="kbw-modal" style="max-width:440px" role="dialog" aria-modal="true">
            <div class="kbw-modal-head"><h3>Удалить страницу?</h3><button type="button" class="kbw-icon-btn" data-kbw-modal-close="1">×</button></div>
            <div class="kbw-modal-body"><p style="margin:0;font-size:13.5px;color:var(--text-secondary);line-height:1.55">Страница <strong>«${esc(art ? art.title : '')}»</strong> будет удалена без возможности восстановления.${kids.length ? `<br />Подстраницы (${kids.length}) поднимутся на уровень выше.` : ''}</p></div>
            <div class="kbw-modal-foot"><div></div><div style="display:flex;gap:8px"><button type="button" class="kbw-btn is-pill" data-kbw-modal-close="1">Отмена</button><button type="button" class="kbw-btn is-danger is-pill" data-kbw-action="confirm-delete-page">Удалить</button></div></div>
          </div>
        </div>
      `;
    }

    return '';
  }

  // =========================================================================
  // Master Render & Events
  // =========================================================================

  function closePopovers() {
    ui.paletteOpen = false;
    ui.iconPickerOpen = false;
    ui.moreMenuOpen = false;
    ui.treeMenuPageId = null;
    ui.ssotPickerOpen = false;
  }

  function bindScrollSpy() {
    const scrollEl = ui.container && ui.container.querySelector('.kbw-page-scroll');
    if (!scrollEl || ui.rightPane !== 'toc') return;
    scrollEl.addEventListener('scroll', () => {
      if (ui.scrollRaf) return;
      ui.scrollRaf = requestAnimationFrame(() => {
        ui.scrollRaf = null;
        if (!ui.container || ui.rightPane !== 'toc') return;
        const tocLinks = ui.container.querySelectorAll('.kbw-toc-link[data-kbw-blk-id]');
        if (!tocLinks.length) return;
        const topEdge = scrollEl.getBoundingClientRect().top + 96;
        let currentId = tocLinks[0].dataset.kbwBlkId;
        tocLinks.forEach((lnk) => {
          const blk = ui.container.querySelector(`#kb-blk-${CSS.escape(lnk.dataset.kbwBlkId)}`);
          if (blk && blk.getBoundingClientRect().top <= topEdge) currentId = lnk.dataset.kbwBlkId;
        });
        if (currentId !== ui.activeTocId) {
          ui.activeTocId = currentId;
          tocLinks.forEach((lnk) => lnk.classList.toggle('is-active', lnk.dataset.kbwBlkId === currentId));
        }
      });
    }, { passive: true });
  }

  function renderDom() {
    if (!ui.container || !ui.ctx) return;
    const kb = getKb();
    const st = ui.ctx.state;

    let activeArt = kb.articles.find((a) => a.id === st.activeKbArticleId) || null;
    if (!activeArt) {
      activeArt = getOrderedAccessibleArticles(kb)[0] || kb.articles[0] || null;
      if (activeArt) st.activeKbArticleId = activeArt.id;
    }

    const prevScrollEl = ui.container.querySelector('.kbw-page-scroll');
    const prevScrollTop = prevScrollEl ? prevScrollEl.scrollTop : 0;
    const prevTreeEl = ui.container.querySelector('.kbw-sidebar-tree');
    const prevTreeTop = prevTreeEl ? prevTreeEl.scrollTop : 0;
    const pageChanged = ui._lastRenderedPageId !== (activeArt ? activeArt.id : null);
    ui._lastRenderedPageId = activeArt ? activeArt.id : null;
    if (pageChanged) ui.activeTocId = null;

    const classes = ['kbw-shell'];
    if (ui.sidebarCollapsed) classes.push('sidebar-collapsed');
    if (ui.rightCollapsed) classes.push('right-collapsed');

    ui.container.innerHTML = `
      <div class="${classes.join(' ')}">
        ${renderSidebarHtml(kb, activeArt)}
        ${renderMainHtml(kb, activeArt)}
        ${renderRightColumnHtml(kb, activeArt)}
        ${renderSearchPopoverHtml(kb)}
        ${renderModalHtml(kb)}
      </div>
    `;

    ui.shellEl = ui.container.querySelector('.kbw-shell');
    bindShellEvents(ui.shellEl);
    bindScrollSpy();
    ui.container.querySelectorAll('textarea[data-kbw-autosize]').forEach(autoResizeTextarea);

    if (!pageChanged) {
      const nextScrollEl = ui.container.querySelector('.kbw-page-scroll');
      if (nextScrollEl) nextScrollEl.scrollTop = prevScrollTop;
    }
    const nextTreeEl = ui.container.querySelector('.kbw-sidebar-tree');
    if (nextTreeEl) nextTreeEl.scrollTop = prevTreeTop;
  }

  function makeNewBlock(type) {
    const id = uid('blk');
    switch (type) {
      case 'heading': return { id, type: 'heading', icon: '', level: 2, text: 'Новый раздел' };
      case 'text': return { id, type: 'text', body: '' };
      case 'callout': return { id, type: 'callout', tone: 'info', title: 'Примечание', body: '' };
      case 'recipes': return { id, type: 'recipes', title: 'Таблица рецептов', headers: ['Предмет', 'Станция', 'Ингредиенты', 'Время', 'Статус'], rows: [{ id: uid('rcp'), flagged: false, cells: ['', '', '', '', 'Черновик'] }] };
      case 'table': return { id, type: 'table', title: 'Таблица данных', headers: ['Параметр', 'Значение', 'Комментарий'], rows: [['', '', '']] };
      case 'cards_grid': return { id, type: 'cards_grid', title: 'Компоненты', items: [{ name: 'Элемент', badge: 'Т1', sub: '', desc: '' }] };
      case 'event_meta': return { id, type: 'event_meta', title: 'Сводка ивента', data: { dates: '', playersCount: '', goal: '', outcome: '' } };
      case 'timeline': return { id, type: 'timeline', title: 'Хроника', items: [{ day: 'Этап 1', text: '' }] };
      case 'pain_points': return { id, type: 'pain_points', title: 'Проблемы и риски', items: [{ id: uid('pp'), severity: 'medium', title: 'Проблема', status: 'Открыто', context: '' }] };
      case 'checklist': return { id, type: 'checklist', title: 'Чек-лист', items: [{ id: uid('ci'), text: 'Первый пункт', done: false }] };
      case 'code': return { id, type: 'code', lang: 'yaml', title: 'config.yml', code: '' };
      case 'toggle': return { id, type: 'toggle', title: 'Подробности', body: '', _open: true };
      case 'divider': return { id, type: 'divider' };
      default: return { id, type: 'text', body: '' };
    }
  }

  function handleAction(action, el, e) {
    const kb = getKb();
    const st = ui.ctx.state;
    const art = getArticleById(st.activeKbArticleId);
    const val = el.dataset.kbwVal;
    const pageId = el.dataset.kbwPageId;
    const catId = el.dataset.kbwCatId;
    const blkId = el.dataset.kbwBlkId;
    const idx = Number(el.dataset.kbwIdx);

    switch (action) {
      case 'toggle-ssot-picker':
        e.stopPropagation(); { const n = !ui.ssotPickerOpen; closePopovers(); ui.ssotPickerOpen = n; renderDom(); } break;
      case 'open-ssot-hub':
        if (ui.ctx && typeof ui.ctx.openSsotObject === 'function') ui.ctx.openSsotObject(null); break;
      case 'ssot-resolve-rev':
        if (window.LaconioSSOTCore && ui.ctx && ui.ctx.server) {
          const u = ui.ctx.currentUser;
          window.LaconioSSOTCore.resolveReview(ui.ctx.server, el.dataset.kbwRevId, 'resolved', (u && u.name) || 'Владелец');
          persistNow(); if (ui.ctx.showToast) ui.ctx.showToast('Ревью SSOT отмечено актуальным', 'success'); renderDom();
        }
        break;
      case 'ssot-ai-review-art':
        if (window.LaconioSSOTCore && ui.ctx && ui.ctx.server && typeof ui.ctx.openRightAiPanel === 'function') {
          const reg = window.LaconioSSOTCore.ensureRegistry(ui.ctx.server);
          const rev = (reg.reviewQueue || []).find((r) => r && r.id === el.dataset.kbwRevId);
          if (rev) ui.ctx.openRightAiPanel(`Используй get_ssot_smart_context для объекта ${rev.sourceObjectKey}. Изменились параметры: ${rev.summary}. Проверь статью БЗ «${art ? art.title : rev.targetTitle}» и предложи точные смысловые правки для актуализации.`, true);
        }
        break;
      case 'toggle-sidebar': ui.sidebarCollapsed = !ui.sidebarCollapsed; renderDom(); break;
      case 'toggle-right': ui.rightCollapsed = !ui.rightCollapsed; renderDom(); break;
      case 'open-right-pane':
        ui.rightPane = val || 'toc';
        ui.rightCollapsed = false;
        closePopovers();
        renderDom();
        break;
      case 'toggle-mode': ui.mode = ui.mode === 'edit' ? 'read' : 'edit'; closePopovers(); renderDom(); break;
      case 'toggle-search':
        e.stopPropagation();
        closePopovers();
        ui.searchOpen = !ui.searchOpen;
        renderDom();
        if (ui.searchOpen) {
          const si = ui.container.querySelector('.kbw-search-big');
          if (si) si.focus();
        }
        break;
      case 'close-search': ui.searchOpen = false; renderDom(); break;
      case 'pick-search-page':
        if (pageId) { st.activeKbArticleId = pageId; ui.searchOpen = false; closePopovers(); renderDom(); }
        break;
      case 'quick-filter': ui.quickFilter = val || 'all'; renderDom(); break;
      case 'clear-filter':
        if (val === 'quick') ui.quickFilter = 'all';
        else if (val === 'status') ui.statusFilter = 'all';
        else if (val === 'priority') ui.priorityFilter = 'all';
        renderDom();
        break;
      case 'reset-filters': ui.searchQuery = ''; ui.quickFilter = 'all'; ui.statusFilter = 'all'; ui.priorityFilter = 'all'; ui.showLocked = true; renderDom(); break;
      case 'toggle-cat': if (ui.collapsedCats.has(catId)) ui.collapsedCats.delete(catId); else ui.collapsedCats.add(catId); renderDom(); break;
      case 'reveal-cat': ui.collapsedCats.delete(catId); ui.sidebarCollapsed = false; renderDom(); break;
      case 'toggle-page': e.stopPropagation(); if (ui.collapsedPages.has(pageId)) ui.collapsedPages.delete(pageId); else ui.collapsedPages.add(pageId); renderDom(); break;
      case 'toggle-tree-menu': e.stopPropagation(); ui.treeMenuPageId = ui.treeMenuPageId === pageId ? null : pageId; renderDom(); break;
      case 'tree-move':
        e.stopPropagation();
        {
          const tgt = getArticleById(pageId);
          ui.treeMenuPageId = null;
          if (tgt) reorderSibling(tgt, Number(val));
        }
        break;
      case 'select-page':
        if (pageId) { st.activeKbArticleId = pageId; closePopovers(); ui.addLinkOpen = false; renderDom(); }
        break;
      case 'switch-owner': if (ui.ctx && typeof ui.ctx.switchRole === 'function') ui.ctx.switchRole('owner'); break;
      case 'toggle-fav': if (art) { art.favorite = !art.favorite; closePopovers(); persistNow(); renderDom(); } break;
      case 'toggle-history': ui.historyOpen = !ui.historyOpen; renderDom(); break;
      case 'toggle-more-menu': e.stopPropagation(); { const w = ui.moreMenuOpen; closePopovers(); ui.moreMenuOpen = !w; renderDom(); } break;
      case 'toggle-icon-picker': e.stopPropagation(); { const w = ui.iconPickerOpen; closePopovers(); ui.iconPickerOpen = !w; renderDom(); } break;
      case 'toggle-palette': e.stopPropagation(); { const w = ui.paletteOpen; closePopovers(); ui.paletteOpen = !w; renderDom(); } break;
      case 'set-page-icon': if (art && val) { art.icon = val; touchArticle(art); closePopovers(); renderDom(); } break;
      case 'cycle-cover':
        if (art) {
          const curI = COVER_PRESETS.findIndex((c) => c.id === art.cover);
          art.cover = COVER_PRESETS[(curI + 1) % COVER_PRESETS.length].id || COVER_PRESETS[1].id;
          touchArticle(art); closePopovers(); renderDom();
        }
        break;
      case 'remove-cover': if (art) { art.cover = ''; touchArticle(art); renderDom(); } break;
      case 'set-ai-policy':
        if (art && val && getEffectiveArticleAccess(art, getActiveRoleId(), getRoles(), getBranchAccess(), getCategoryById(art.categoryId)) === 'edit') {
          art.aiAccess = val; touchArticle(art); renderDom();
          if (ui.ctx.showToast) ui.ctx.showToast(`Политика ИИ: ${getAiMeta(val).label}`, 'info');
        }
        break;
      case 'perm-preset':
        if (art) {
          const cat = getCategoryById(art.categoryId);
          art.permissions = art.permissions || {};
          getRoles().forEach((r) => {
            if (r.isOwner || r.id === 'owner') art.permissions[r.id] = 'edit';
            else if (val === 'all-view') art.permissions[r.id] = 'view';
            else if (val === 'dev-only') art.permissions[r.id] = r.id === 'coder' || r.id === 'partner' ? 'edit' : 'none';
            else if (val === 'private') art.permissions[r.id] = 'none';
            else if (val === 'from-cat') art.permissions[r.id] = (cat && cat.defaultPermissions && cat.defaultPermissions[r.id]) || r.defaultWorkspaceAccess || 'view';
          });
          touchArticle(art); renderDom();
          if (ui.ctx.showToast) ui.ctx.showToast('Права обновлены', 'success');
        }
        break;
      case 'rm-tag': if (art && Array.isArray(art.tags) && idx >= 0) { art.tags.splice(idx, 1); touchArticle(art); renderDom(); } break;
      case 'add-block':
        if (art && val) {
          const nb = makeNewBlock(val);
          art.blocks.push(nb);
          touchArticle(art); closePopovers(); renderDom();
          const elBlk = ui.container.querySelector(`#kb-blk-${CSS.escape(nb.id)}`);
          if (elBlk) elBlk.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        break;
      case 'blk-up': if (art && blkId) { const i = art.blocks.findIndex((b) => b.id === blkId); if (i > 0) { [art.blocks[i - 1], art.blocks[i]] = [art.blocks[i], art.blocks[i - 1]]; touchArticle(art); renderDom(); } } break;
      case 'blk-down': if (art && blkId) { const i = art.blocks.findIndex((b) => b.id === blkId); if (i >= 0 && i < art.blocks.length - 1) { [art.blocks[i], art.blocks[i + 1]] = [art.blocks[i + 1], art.blocks[i]]; touchArticle(art); renderDom(); } } break;
      case 'blk-dup':
        if (art && blkId) {
          const i = art.blocks.findIndex((b) => b.id === blkId);
          if (i >= 0) {
            const copy = JSON.parse(JSON.stringify(art.blocks[i]));
            copy.id = uid('blk');
            if (copy.bindLiveRecipeTable && art.recipeTable) { delete copy.bindLiveRecipeTable; copy.headers = (art.recipeTable.headers || []).slice(); copy.rows = JSON.parse(JSON.stringify(art.recipeTable.rows || [])); }
            art.blocks.splice(i + 1, 0, copy); touchArticle(art); renderDom();
          }
        }
        break;
      case 'blk-del': if (art && blkId) { art.blocks = art.blocks.filter((b) => b.id !== blkId); touchArticle(art); renderDom(); } break;
      case 'blk-toggle-hlevel': if (art && blkId) { const b = art.blocks.find((x) => x.id === blkId); if (b) { b.level = b.level === 3 ? 2 : 3; touchArticle(art); renderDom(); } } break;
      case 'rcp-add-row': if (art && blkId) { const b = art.blocks.find((x) => x.id === blkId); if (b) { const t = b.bindLiveRecipeTable && art.recipeTable ? art.recipeTable : b; t.rows = t.rows || []; t.rows.push({ id: uid('rcp'), flagged: false, cells: (t.headers || []).map(() => '') }); touchArticle(art); renderDom(); } } break;
      case 'rcp-del-row': if (art && blkId) { const b = art.blocks.find((x) => x.id === blkId); if (b) { const t = b.bindLiveRecipeTable && art.recipeTable ? art.recipeTable : b; if (Array.isArray(t.rows)) t.rows.splice(Number(el.dataset.kbwRowIdx), 1); touchArticle(art); renderDom(); } } break;
      case 'rcp-flag': if (art && blkId) { const b = art.blocks.find((x) => x.id === blkId); if (b) { const t = b.bindLiveRecipeTable && art.recipeTable ? art.recipeTable : b; const ri = Number(el.dataset.kbwRowIdx); if (t.rows && t.rows[ri]) t.rows[ri].flagged = !t.rows[ri].flagged; touchArticle(art); renderDom(); } } break;
      case 'tbl-add-row': if (art && blkId) { const b = art.blocks.find((x) => x.id === blkId); if (b) { b.rows = b.rows || []; b.rows.push((b.headers || []).map(() => '')); touchArticle(art); renderDom(); } } break;
      case 'tbl-del-row': if (art && blkId) { const b = art.blocks.find((x) => x.id === blkId); if (b && Array.isArray(b.rows)) { b.rows.splice(Number(el.dataset.kbwRowIdx), 1); touchArticle(art); renderDom(); } } break;
      case 'tbl-add-col': if (art && blkId) { const b = art.blocks.find((x) => x.id === blkId); if (b) { b.headers = b.headers || []; b.headers.push(`Колонка ${b.headers.length + 1}`); (b.rows || []).forEach((r) => r.push('')); touchArticle(art); renderDom(); } } break;
      case 'tbl-del-col': if (art && blkId) { const b = art.blocks.find((x) => x.id === blkId); const ci = Number(el.dataset.kbwColIdx); if (b && b.headers && b.headers.length > 1) { b.headers.splice(ci, 1); (b.rows || []).forEach((r) => r.splice(ci, 1)); touchArticle(art); renderDom(); } } break;
      case 'card-add': if (art && blkId) { const b = art.blocks.find((x) => x.id === blkId); if (b) { b.items = b.items || []; b.items.push({ name: 'Новый элемент', badge: '', sub: '', desc: '' }); touchArticle(art); renderDom(); } } break;
      case 'card-del': if (art && blkId) { const b = art.blocks.find((x) => x.id === blkId); if (b && Array.isArray(b.items)) { b.items.splice(idx, 1); touchArticle(art); renderDom(); } } break;
      case 'tl-add': if (art && blkId) { const b = art.blocks.find((x) => x.id === blkId); if (b) { b.items = b.items || []; b.items.push({ day: `Этап ${b.items.length + 1}`, text: '' }); touchArticle(art); renderDom(); } } break;
      case 'tl-del': if (art && blkId) { const b = art.blocks.find((x) => x.id === blkId); if (b && Array.isArray(b.items)) { b.items.splice(idx, 1); touchArticle(art); renderDom(); } } break;
      case 'pp-add': if (art && blkId) { const b = art.blocks.find((x) => x.id === blkId); if (b) { b.items = b.items || []; b.items.push({ id: uid('pp'), severity: 'medium', title: 'Новая проблема', status: 'Открыто', context: '' }); touchArticle(art); renderDom(); } } break;
      case 'pp-del': if (art && blkId) { const b = art.blocks.find((x) => x.id === blkId); if (b && Array.isArray(b.items)) { b.items.splice(idx, 1); touchArticle(art); renderDom(); } } break;
      case 'chk-add': if (art && blkId) { const b = art.blocks.find((x) => x.id === blkId); if (b) { b.items = b.items || []; b.items.push({ id: uid('ci'), text: '', done: false }); touchArticle(art); renderDom(); } } break;
      case 'chk-del': if (art && blkId) { const b = art.blocks.find((x) => x.id === blkId); if (b && Array.isArray(b.items)) { b.items.splice(idx, 1); touchArticle(art); renderDom(); } } break;
      case 'chk-toggle': if (art && blkId) { const b = art.blocks.find((x) => x.id === blkId); if (b && b.items && b.items[idx]) { b.items[idx].done = Boolean(el.checked); touchArticle(art); renderDom(); } } break;
      case 'toggle-spoiler': if (art && blkId && !e.target.closest('[data-kbw-stop]')) { const b = art.blocks.find((x) => x.id === blkId); if (b) { b._open = b._open === false; renderDom(); } } break;
      case 'copy-code': if (art && blkId) { const b = art.blocks.find((x) => x.id === blkId); if (b && navigator.clipboard) { navigator.clipboard.writeText(b.code || '').catch(() => {}); if (ui.ctx.showToast) ui.ctx.showToast('Код скопирован', 'success'); } } break;
      case 'jump-blk': {
        const tgt = ui.container.querySelector(`#kb-blk-${CSS.escape(blkId)}`);
        if (tgt) {
          ui.activeTocId = blkId;
          ui.container.querySelectorAll('.kbw-toc-link').forEach((l) => l.classList.toggle('is-active', l.dataset.kbwBlkId === blkId));
          tgt.scrollIntoView({ behavior: 'smooth', block: 'start' });
          tgt.classList.remove('is-highlight'); void tgt.offsetWidth; tgt.classList.add('is-highlight');
        }
        break;
      }
      case 'toggle-add-link': ui.addLinkOpen = !ui.addLinkOpen; renderDom(); break;
      case 'save-new-link':
        if (art) {
          const ff = (ui.container.querySelector('#kbw-new-link-feature') || {}).value || '';
          const rel = (ui.container.querySelector('#kbw-new-link-rel') || {}).value || '';
          const tgt = (ui.container.querySelector('#kbw-new-link-target') || {}).value || art.id;
          const hint = (ui.container.querySelector('#kbw-new-link-hint') || {}).value || '';
          if (ff.trim()) {
            art.aiContextLinks = art.aiContextLinks || [];
            art.aiContextLinks.push({ targetArticleId: tgt, futureFeature: ff.trim(), relation: rel.trim() || 'Связанная система', hint: hint.trim() });
            ui.addLinkOpen = false; touchArticle(art); renderDom();
          }
        }
        break;
      case 'del-link': if (art && Array.isArray(art.aiContextLinks)) { art.aiContextLinks.splice(idx, 1); touchArticle(art); renderDom(); } break;
      case 'cmt-filter': ui.commentsFilter = val || 'all'; renderDom(); break;
      case 'cmt-resolve': if (art && el.dataset.kbwCmtId) { const c = (art.comments || []).find((x) => x.id === el.dataset.kbwCmtId); if (c) { c.resolved = !c.resolved; persistNow(); renderDom(); } } break;
      case 'cmt-del': if (art && el.dataset.kbwCmtId) { art.comments = (art.comments || []).filter((x) => x.id !== el.dataset.kbwCmtId); persistNow(); renderDom(); } break;
      case 'export-md': if (art) { closePopovers(); exportArticleToMarkdown(art, getCategoryById(art.categoryId)); renderDom(); } break;
      case 'share-chat': if (art && ui.ctx.shareToChat) { closePopovers(); ui.ctx.shareToChat(art); renderDom(); } break;
      case 'open-graph': if (art && ui.ctx.openInGraph) { closePopovers(); ui.ctx.openInGraph(art.id); } break;
      case 'duplicate-page':
      case 'duplicate-target':
        {
          const srcArt = action === 'duplicate-target' ? getArticleById(pageId) : art;
          if (srcArt) {
            const copy = JSON.parse(JSON.stringify(srcArt));
            copy.id = uid('kb'); copy.title = `${srcArt.title} (копия)`; copy.updatedAt = formatNowLabel(); copy.comments = []; copy.order = kb.articles.length;
            copy.blocks.forEach((b) => { b.id = uid('blk'); if (b.bindLiveRecipeTable && srcArt.recipeTable) { delete b.bindLiveRecipeTable; b.headers = (srcArt.recipeTable.headers || []).slice(); b.rows = JSON.parse(JSON.stringify(srcArt.recipeTable.rows || [])); } });
            kb.articles.push(copy); st.activeKbArticleId = copy.id; closePopovers(); persistNow(); renderDom();
            if (ui.ctx.showToast) ui.ctx.showToast('Страница продублирована', 'success');
          }
        }
        break;
      case 'ask-delete-page': if (art) { closePopovers(); ui.modal = { type: 'confirm-delete-page', pageId: art.id }; renderDom(); } break;
      case 'ask-delete-target': if (pageId) { closePopovers(); ui.modal = { type: 'confirm-delete-page', pageId }; renderDom(); } break;
      case 'confirm-delete-page':
        if (ui.modal && ui.modal.pageId) {
          const delId = ui.modal.pageId;
          const delArt = getArticleById(delId);
          kb.articles.forEach((a) => { if (a.parentId === delId) a.parentId = delArt ? delArt.parentId : null; });
          kb.articles = kb.articles.filter((a) => a.id !== delId);
          const next = getOrderedAccessibleArticles(kb)[0] || kb.articles[0] || null;
          st.activeKbArticleId = next ? next.id : null;
          ui.modal = null; persistNow(); renderDom();
          if (ui.ctx.showToast) ui.ctx.showToast('Страница удалена', 'warning');
        }
        break;
      case 'open-new-page':
      case 'new-page-in-cat':
        e.stopPropagation(); closePopovers();
        ui.modal = { type: 'new-page', templateId: 'plugin', title: '', categoryId: catId || (art && art.categoryId) || (kb.categories[0] && kb.categories[0].id) || '', parentId: '', status: 'draft', priority: 'medium', aiAccess: 'allow' };
        renderDom();
        break;
      case 'new-subpage':
        e.stopPropagation(); closePopovers();
        {
          const parent = getArticleById(pageId);
          ui.modal = { type: 'new-page', templateId: 'blank', title: '', categoryId: parent ? parent.categoryId : (kb.categories[0] && kb.categories[0].id) || '', parentId: parent ? parent.id : '', status: 'draft', priority: 'medium', aiAccess: parent ? getAiAccessPolicy(parent, getCategoryById(parent.categoryId)) : 'allow' };
          renderDom();
        }
        break;
      case 'modal-tpl':
        if (ui.modal) { const te = ui.container.querySelector('#kbw-np-title'); if (te) ui.modal.title = te.value; ui.modal.templateId = val; renderDom(); }
        break;
      case 'modal-create-page':
        if (ui.modal) {
          const tpl = PAGE_TEMPLATES.find((t) => t.id === ui.modal.templateId) || PAGE_TEMPLATES[0];
          const title = ((ui.container.querySelector('#kbw-np-title') || {}).value || '').trim() || `Новая страница (${tpl.title})`;
          const chosenCatId = (ui.container.querySelector('#kbw-np-cat') || {}).value || (kb.categories[0] && kb.categories[0].id);
          const chosenParentId = (ui.container.querySelector('#kbw-np-parent') || {}).value || null;
          const cat = getCategoryById(chosenCatId);
          const curUser = ui.ctx && ui.ctx.currentUser;
          const newArt = {
            id: uid('kb'), categoryId: chosenCatId, parentId: chosenParentId || null, order: kb.articles.length,
            icon: tpl.icon || '📘', cover: '', docType: tpl.docType || 'note',
            status: (ui.container.querySelector('#kbw-np-status') || {}).value || 'draft',
            priority: (ui.container.querySelector('#kbw-np-priority') || {}).value || 'medium',
            favorite: false, aiAccess: (ui.container.querySelector('#kbw-np-ai') || {}).value || 'allow', aiNote: '',
            permissions: Object.assign({}, (cat && cat.defaultPermissions) || getDefaultRolePerms(getRoles())),
            title, subtitle: '', summary: '', tags: [], repoPath: '', autoSync: false,
            updatedAt: formatNowLabel(), updatedBy: (curUser && curUser.name) || 'Владелец',
            blocks: tpl.buildBlocks(), sections: [], aiContextLinks: [], autoUpdateHistory: [], comments: []
          };
          newArt.permissions.owner = 'edit';
          syncLegacyFieldsFromBlocks(newArt);
          kb.articles.push(newArt);
          if (chosenParentId) ui.collapsedPages.delete(chosenParentId);
          ui.collapsedCats.delete(chosenCatId);
          st.activeKbArticleId = newArt.id;
          ui.mode = 'edit'; ui.modal = null; persistNow(); renderDom();
          if (ui.ctx.showToast) ui.ctx.showToast(`Создана страница «${newArt.title}»`, 'success');
        }
        break;
      case 'open-new-cat':
        e.stopPropagation(); closePopovers();
        ui.modal = { type: 'category', catId: null, name: '', description: '', icon: 'folder', defaultAiAccess: 'allow', defaultPermissions: getDefaultRolePerms(getRoles()) };
        renderDom();
        break;
      case 'edit-cat':
        e.stopPropagation(); closePopovers();
        {
          const cat = getCategoryById(catId);
          if (cat) {
            ui.modal = { type: 'category', catId: cat.id, name: cat.name, description: cat.description || '', icon: cat.icon || 'folder', defaultAiAccess: cat.defaultAiAccess || 'allow', defaultPermissions: Object.assign({}, cat.defaultPermissions || getDefaultRolePerms(getRoles())) };
            renderDom();
          }
        }
        break;
      case 'modal-save-cat':
        if (ui.modal) {
          const name = ((ui.container.querySelector('#kbw-cat-name') || {}).value || '').trim();
          if (!name) { if (ui.ctx.showToast) ui.ctx.showToast('Введите название раздела', 'warning'); return; }
          const description = ((ui.container.querySelector('#kbw-cat-desc') || {}).value || '').trim();
          const defaultAiAccess = (ui.container.querySelector('#kbw-cat-ai') || {}).value || 'allow';
          const defaultPermissions = Object.assign({}, ui.modal.defaultPermissions || getDefaultRolePerms(getRoles()));
          ui.container.querySelectorAll('[data-kbw-cat-perm]').forEach((sel) => { defaultPermissions[sel.dataset.kbwCatPerm] = sel.value; });
          defaultPermissions.owner = 'edit';
          if (ui.modal.catId) {
            const cat = getCategoryById(ui.modal.catId);
            if (cat) { cat.name = name; cat.description = description; cat.defaultAiAccess = defaultAiAccess; cat.defaultPermissions = defaultPermissions; }
          } else {
            const slug = name.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 20);
            kb.categories.push({ id: `${slug || 'cat'}-${Date.now().toString(36).slice(-4)}`, name, description, icon: 'folder', order: kb.categories.length, defaultAiAccess, defaultPermissions });
          }
          ui.modal = null; persistNow(); renderDom();
          if (ui.ctx.showToast) ui.ctx.showToast(`Раздел «${name}» сохранён`, 'success');
        }
        break;
      case 'modal-cat-move':
        if (ui.modal && ui.modal.catId) {
          const sorted = getSortedCategories(kb);
          const i = sorted.findIndex((c) => c.id === ui.modal.catId);
          const tIdx = i + Number(val);
          if (i >= 0 && tIdx >= 0 && tIdx < sorted.length) {
            [sorted[i], sorted[tIdx]] = [sorted[tIdx], sorted[i]];
            sorted.forEach((c, j) => { c.order = j; });
            persistNow(); renderDom();
          }
        }
        break;
      case 'modal-del-cat':
        if (ui.modal && ui.modal.catId) {
          const delId = ui.modal.catId;
          const targetCatId = (ui.container.querySelector('#kbw-del-cat-target') || {}).value;
          if (!targetCatId) return;
          kb.articles.forEach((a) => { if (a.categoryId === delId) { a.categoryId = targetCatId; a.parentId = null; } });
          kb.categories = kb.categories.filter((c) => c.id !== delId);
          ui.modal = null; persistNow(); renderDom();
          if (ui.ctx.showToast) ui.ctx.showToast('Раздел удалён, страницы перенесены', 'warning');
        }
        break;
    }
  }

  function bindShellEvents(shell) {
    if (!shell) return;

    shell.addEventListener('click', (e) => {
      // ALWAYS check action buttons BEFORE modal backdrop close!
      const actEl = e.target.closest('[data-kbw-action]');
      if (actEl) {
        if (actEl.dataset.kbwAction === 'chk-toggle') return;
        handleAction(actEl.dataset.kbwAction, actEl, e);
        return;
      }
      const closeModal = e.target.closest('[data-kbw-modal-close]');
      if (closeModal) {
        if (closeModal.dataset.kbwModalClose === 'backdrop' && e.target !== closeModal) return;
        ui.modal = null; renderDom(); return;
      }
      const openSsotEl = e.target.closest('[data-kbw-open-ssot]');
      if (openSsotEl) {
        e.preventDefault();
        if (ui.ctx && typeof ui.ctx.openSsotObject === 'function') ui.ctx.openSsotObject(openSsotEl.getAttribute('data-kbw-open-ssot'));
        return;
      }
      const insertSsotEl = e.target.closest('[data-kbw-insert-ssot]');
      if (insertSsotEl) {
        e.preventDefault();
        const token = insertSsotEl.getAttribute('data-kbw-insert-ssot');
        let inserted = false;
        const meta = ui.lastFocusedFieldMeta;
        if (meta && ui.container) {
          const fieldEl = ui.container.querySelector(meta.selector);
          if (fieldEl && (fieldEl.tagName === 'TEXTAREA' || fieldEl.tagName === 'INPUT')) {
            const start = typeof meta.start === 'number' ? meta.start : fieldEl.value.length;
            const end = typeof meta.end === 'number' ? meta.end : start;
            fieldEl.value = fieldEl.value.slice(0, start) + token + fieldEl.value.slice(end);
            fieldEl.dispatchEvent(new Event('input', { bubbles: true }));
            try { fieldEl.focus(); fieldEl.setSelectionRange(start + token.length, start + token.length); } catch (_) {}
            inserted = true;
          }
        }
        ui.ssotPickerOpen = false;
        renderDom();
        if (ui.ctx && ui.ctx.showToast) ui.ctx.showToast(inserted ? `Вставлена переменная ${token}` : `Скопировано ${token}`, inserted ? 'success' : 'info');
        if (!inserted) { try { navigator.clipboard.writeText(token); } catch (_) {} }
        return;
      }
      if ((ui.paletteOpen || ui.iconPickerOpen || ui.moreMenuOpen || ui.treeMenuPageId || ui.ssotPickerOpen) && !e.target.closest('.kbw-popover') && !e.target.closest('.kbw-block-palette')) {
        closePopovers(); renderDom();
      }
    });

    shell.addEventListener('focusin', (e) => {
      const t = e.target;
      if (!t || (t.tagName !== 'TEXTAREA' && t.tagName !== 'INPUT')) return;
      let selector = '';
      if (t.dataset.kbwBlkId && t.dataset.kbwBlkField) selector = `[data-kbw-blk-id="${CSS.escape(t.dataset.kbwBlkId)}"][data-kbw-blk-field="${CSS.escape(t.dataset.kbwBlkField)}"]`;
      else if (t.dataset.kbwBlkId && t.dataset.kbwRcpCell) selector = `[data-kbw-blk-id="${CSS.escape(t.dataset.kbwBlkId)}"][data-kbw-rcp-cell="${CSS.escape(t.dataset.kbwRcpCell)}"]`;
      else if (t.dataset.kbwDocField) selector = `[data-kbw-doc-field="${CSS.escape(t.dataset.kbwDocField)}"]`;
      if (selector) ui.lastFocusedFieldMeta = { selector, start: t.selectionStart, end: t.selectionEnd };
    });

    shell.addEventListener('change', (e) => {
      const t = e.target;
      const art = getArticleById(ui.ctx.state.activeKbArticleId);
      if (t.matches('[data-kbw-action="chk-toggle"]')) { handleAction('chk-toggle', t, e); return; }
      if (t.matches('[data-kbw-filter="status"]')) { ui.statusFilter = t.value; renderDom(); return; }
      if (t.matches('[data-kbw-filter="priority"]')) { ui.priorityFilter = t.value; renderDom(); return; }
      if (t.matches('[data-kbw-toggle="show-locked"]')) { ui.showLocked = Boolean(t.checked); renderDom(); return; }
      if (t.matches('[data-kbw-modal-field="categoryId"]') && ui.modal) {
        const te = ui.container.querySelector('#kbw-np-title'); if (te) ui.modal.title = te.value;
        ui.modal.categoryId = t.value; ui.modal.parentId = ''; renderDom(); return;
      }
      if (!art) return;
      if (t.matches('[data-kbw-prop]')) {
        const f = t.dataset.kbwProp;
        if (f === 'parentId') art.parentId = t.value || null;
        else if (f === 'categoryId') { art.categoryId = t.value; art.parentId = null; ui.collapsedCats.delete(t.value); }
        else art[f] = t.value;
        touchArticle(art); renderDom(); return;
      }
      if (t.matches('[data-kbw-doc-check="autoSync"]')) { art.autoSync = Boolean(t.checked); touchArticle(art); return; }
      if (t.matches('[data-kbw-role-perm]')) {
        const rId = t.dataset.kbwRolePerm;
        if (rId && rId !== 'owner') { art.permissions = art.permissions || {}; art.permissions[rId] = t.value; touchArticle(art); renderDom(); }
        return;
      }
      if (t.matches('[data-kbw-blk-field="tone"], [data-kbw-blk-field="lang"]')) {
        const b = art.blocks.find((x) => x.id === t.dataset.kbwBlkId);
        if (b) { b[t.dataset.kbwBlkField] = t.value; touchArticle(art); renderDom(); }
        return;
      }
      if (t.matches('[data-kbw-pp-field$=":severity"]')) {
        const [iStr] = t.dataset.kbwPpField.split(':');
        const b = art.blocks.find((x) => x.id === t.dataset.kbwBlkId);
        if (b && b.items && b.items[Number(iStr)]) { b.items[Number(iStr)].severity = t.value; touchArticle(art); renderDom(); }
        return;
      }
      if (t.matches('[data-kbw-cat-perm]') && ui.modal) {
        ui.modal.defaultPermissions = ui.modal.defaultPermissions || {};
        ui.modal.defaultPermissions[t.dataset.kbwCatPerm] = t.value;
      }
    });

    shell.addEventListener('input', (e) => {
      const t = e.target;
      if (t.matches('[data-kbw-autosize]')) autoResizeTextarea(t);
      if (t.matches('[data-kbw-search]')) {
        ui.searchQuery = t.value;
        const pos = t.selectionStart;
        renderDom();
        const ni = ui.container.querySelector('[data-kbw-search]');
        if (ni) { ni.focus(); try { ni.setSelectionRange(pos, pos); } catch (_) {} }
        return;
      }
      if (t.matches('[data-kbw-ssot-picker-search]')) {
        ui.ssotPickerQuery = t.value;
        const pos = t.selectionStart;
        renderDom();
        const np = ui.container.querySelector('[data-kbw-ssot-picker-search]');
        if (np) { np.focus(); try { np.setSelectionRange(pos, pos); } catch (_) {} }
        return;
      }
      if (t.matches('[data-kbw-tag-input]')) { ui.tagDraft = t.value; return; }
      const art = getArticleById(ui.ctx.state.activeKbArticleId);
      if (!art) return;
      if (t.matches('[data-kbw-doc-field]')) {
        const f = t.dataset.kbwDocField;
        art[f] = t.value;
        if (f === 'title') {
          const sb = ui.container.querySelector(`[data-kbw-sidebar-title="${CSS.escape(art.id)}"]`);
          if (sb) { sb.textContent = t.value || 'Без названия'; sb.title = t.value || ''; }
        }
        touchArticle(art); return;
      }
      if (t.matches('[data-kbw-blk-field]')) {
        const b = art.blocks.find((x) => x.id === t.dataset.kbwBlkId);
        if (b) { b[t.dataset.kbwBlkField] = t.value; touchArticle(art); }
        return;
      }
      if (t.matches('[data-kbw-rcp-cell]')) {
        const [r, c] = t.dataset.kbwRcpCell.split(':').map(Number);
        const b = art.blocks.find((x) => x.id === t.dataset.kbwBlkId);
        if (b) { const tbl = b.bindLiveRecipeTable && art.recipeTable ? art.recipeTable : b; if (tbl.rows && tbl.rows[r] && tbl.rows[r].cells) { tbl.rows[r].cells[c] = t.value; touchArticle(art); } }
        return;
      }
      if (t.matches('[data-kbw-tbl-head]')) { const b = art.blocks.find((x) => x.id === t.dataset.kbwBlkId); if (b && b.headers) { b.headers[Number(t.dataset.kbwTblHead)] = t.value; touchArticle(art); } return; }
      if (t.matches('[data-kbw-tbl-cell]')) { const [r, c] = t.dataset.kbwTblCell.split(':').map(Number); const b = art.blocks.find((x) => x.id === t.dataset.kbwBlkId); if (b && b.rows && b.rows[r]) { b.rows[r][c] = t.value; touchArticle(art); } return; }
      if (t.matches('[data-kbw-card-field]')) { const [i, f] = t.dataset.kbwCardField.split(':'); const b = art.blocks.find((x) => x.id === t.dataset.kbwBlkId); if (b && b.items && b.items[Number(i)]) { b.items[Number(i)][f] = t.value; touchArticle(art); } return; }
      if (t.matches('[data-kbw-em-field]')) { const b = art.blocks.find((x) => x.id === t.dataset.kbwBlkId); if (b) { b.data = b.data || {}; b.data[t.dataset.kbwEmField] = t.value; touchArticle(art); } return; }
      if (t.matches('[data-kbw-tl-field]')) { const [i, f] = t.dataset.kbwTlField.split(':'); const b = art.blocks.find((x) => x.id === t.dataset.kbwBlkId); if (b && b.items && b.items[Number(i)]) { b.items[Number(i)][f] = t.value; touchArticle(art); } return; }
      if (t.matches('[data-kbw-pp-field]')) { const [i, f] = t.dataset.kbwPpField.split(':'); const b = art.blocks.find((x) => x.id === t.dataset.kbwBlkId); if (b && b.items && b.items[Number(i)]) { b.items[Number(i)][f] = t.value; touchArticle(art); } return; }
      if (t.matches('[data-kbw-chk-text]')) { const b = art.blocks.find((x) => x.id === t.dataset.kbwBlkId); const i = Number(t.dataset.kbwChkText); if (b && b.items && b.items[i]) { b.items[i].text = t.value; touchArticle(art); } }
    });

    shell.addEventListener('keydown', (e) => {
      if (e.target.matches('[data-kbw-tag-input]') && e.key === 'Enter') {
        e.preventDefault();
        const art = getArticleById(ui.ctx.state.activeKbArticleId);
        const tag = String(e.target.value || '').trim().toLowerCase();
        if (art && tag) { art.tags = art.tags || []; if (!art.tags.includes(tag)) art.tags.push(tag); ui.tagDraft = ''; touchArticle(art); renderDom(); }
      } else if (e.key === 'Enter' && ui.modal && e.target.matches('#kbw-np-title, #kbw-cat-name')) {
        e.preventDefault();
        const act = ui.modal.type === 'new-page' ? 'modal-create-page' : 'modal-save-cat';
        handleAction(act, shell, e);
      } else if (e.key === 'Escape' && (ui.modal || ui.searchOpen)) {
        ui.modal = null; ui.searchOpen = false; renderDom();
      }
    });

    shell.addEventListener('submit', (e) => {
      if (e.target.matches('[data-kbw-comment-form]')) {
        e.preventDefault();
        const art = getArticleById(ui.ctx.state.activeKbArticleId);
        const input = shell.querySelector('#kbw-comment-input');
        const text = input ? input.value.trim() : '';
        if (!art || !text) return;
        const u = ui.ctx && ui.ctx.currentUser;
        art.comments = art.comments || [];
        art.comments.push({ id: uid('cmt'), authorId: (u && u.id) || 'u-owner', authorName: (u && u.name) || 'Владелец', authorRoleId: getActiveRoleId(), time: formatNowLabel(), isoTime: new Date().toISOString(), text, resolved: false });
        persistNow(); renderDom();
        if (ui.ctx.showToast) ui.ctx.showToast('Комментарий добавлен', 'success');
      }
    });

    // Drag-and-drop move/nest pages in sidebar
    shell.addEventListener('dragstart', (e) => {
      const item = e.target.closest('[data-kbw-page-id][draggable="true"]');
      if (!item) return;
      ui.dragArticleId = item.dataset.kbwPageId;
      try { e.dataTransfer.setData('text/plain', ui.dragArticleId); } catch (_) {}
      e.dataTransfer.effectAllowed = 'move';
    });
    shell.addEventListener('dragover', (e) => {
      if (!ui.dragArticleId) return;
      const p = e.target.closest('[data-kbw-drop-page]');
      const c = e.target.closest('[data-kbw-drop-cat]');
      if (p || c) {
        e.preventDefault();
        shell.querySelectorAll('.is-drop-target').forEach((n) => n.classList.remove('is-drop-target'));
        if (p && p.dataset.kbwDropPage !== ui.dragArticleId) p.classList.add('is-drop-target');
        else if (c) c.classList.add('is-drop-target');
      }
    });
    shell.addEventListener('dragleave', (e) => { const t = e.target.closest('.is-drop-target'); if (t) t.classList.remove('is-drop-target'); });
    shell.addEventListener('drop', (e) => {
      if (!ui.dragArticleId) return;
      const dragId = ui.dragArticleId; ui.dragArticleId = null;
      shell.querySelectorAll('.is-drop-target').forEach((n) => n.classList.remove('is-drop-target'));
      const kb = getKb();
      const dragged = kb.articles.find((a) => a.id === dragId);
      if (!dragged) return;
      const p = e.target.closest('[data-kbw-drop-page]');
      if (p) {
        e.preventDefault();
        const target = kb.articles.find((a) => a.id === p.dataset.kbwDropPage);
        if (!target || target.id === dragged.id || getDescendantIds(dragged.id, kb.articles).has(target.id)) return;
        dragged.categoryId = target.categoryId; dragged.parentId = target.id;
        ui.collapsedPages.delete(target.id); touchArticle(dragged); renderDom(); return;
      }
      const c = e.target.closest('[data-kbw-drop-cat]');
      if (c) {
        e.preventDefault();
        dragged.categoryId = c.dataset.kbwDropCat; dragged.parentId = null;
        ui.collapsedCats.delete(dragged.categoryId); touchArticle(dragged); renderDom();
      }
    });
    shell.addEventListener('dragend', () => {
      ui.dragArticleId = null;
      shell.querySelectorAll('.is-drop-target').forEach((n) => n.classList.remove('is-drop-target'));
    });
  }

  // =========================================================================
  // Public API
  // =========================================================================

  function render(container, ctx) {
    if (!container || !ctx) return;
    ui.container = container;
    ui.ctx = ctx;

    const kb = getKb();
    const activeArt = kb.articles.find((a) => a.id === ctx.state.activeKbArticleId);
    if (activeArt) {
      const eff = getEffectiveArticleAccess(activeArt, ctx.activeRoleId, ctx.roles, ctx.branchAccess, getCategoryById(activeArt.categoryId));
      if (eff !== 'edit') ui.mode = 'read';
    }

    if (!ui.docKeyBound) {
      ui.docKeyBound = (e) => {
        if (e.key === 'Escape' && (ui.paletteOpen || ui.iconPickerOpen || ui.moreMenuOpen || ui.treeMenuPageId || ui.searchOpen)) {
          ui.searchOpen = false; closePopovers(); renderDom();
        } else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
          const tag = (document.activeElement && document.activeElement.tagName) || '';
          if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && ui.container) {
            e.preventDefault();
            ui.searchOpen = true; closePopovers(); renderDom();
            const si = ui.container.querySelector('.kbw-search-big');
            if (si) si.focus();
          }
        }
      };
      document.addEventListener('keydown', ui.docKeyBound);
    }

    renderDom();
  }

  function destroy() {
    if (ui.persistTimer) {
      clearTimeout(ui.persistTimer); ui.persistTimer = null;
      if (ui.ctx && typeof ui.ctx.persist === 'function') { try { ui.ctx.persist(); } catch (_) {} }
    }
    if (ui.scrollRaf) { cancelAnimationFrame(ui.scrollRaf); ui.scrollRaf = null; }
    if (ui.docKeyBound) { document.removeEventListener('keydown', ui.docKeyBound); ui.docKeyBound = null; }
    ui.container = null; ui.shellEl = null; ui.searchOpen = false; ui.modal = null; closePopovers();
  }

  window.LaconioKnowledgeBase = {
    render,
    destroy,
    normalizeKnowledgeBase,
    getEffectiveArticleAccess,
    getAiAccessPolicy,
    extractArticlePlainText
  };
})();
