/* ==========================================================================
   Hub Laconio — GitBook + Notion Knowledge Base Module (knowledge-base.js)
   Exposes window.LaconioKnowledgeBase
   Features:
   - Dynamic categories CRUD + order + default RBAC & AI policy
   - Nested subpages tree (GitBook navigation + drag-and-drop move/nest)
   - Notion-style editorial block editor (13 block types + live recipe binding)
   - Per-document Status, Priority, DocType, Tags, Cover, Icon, Git metadata
   - Per-role RBAC matrix (edit / comment / view / none) + owner override
   - AI Context Policy (allow / summary / deny) + AI note + policy enforcement
   - Per-document Comments (with resolved toggle & role permissions check)
   - Right Inspector (Outline / Access & AI / Comments) + Markdown Export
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
  const ACCESS_SHORT = {
    edit: 'Ред.',
    comment: 'Комм.',
    view: 'Чтение',
    none: 'Нет'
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

  const PAGE_EMOJI_PICKS = ['📘', '⚙️', '🧩', '🔨', '⚔️', '🏰', '🍳', '🌾', '🧭', '📋', '💡', '🛡️', '📊', '🚀', '🧪', '📌', '🔧', '📖'];

  const CALLOUT_TONES = [
    { id: 'info', label: 'Инфо', icon: 'ℹ️' },
    { id: 'tip', label: 'Совет', icon: '✅' },
    { id: 'warning', label: 'Важно', icon: '⚠️' },
    { id: 'danger', label: 'Риск', icon: '🚨' },
    { id: 'ai_rule', label: 'Правило ИИ', icon: '✦' }
  ];

  const CODE_LANGS = ['yaml', 'json', 'kotlin', 'java', 'bash', 'sql', 'text'];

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
      desc: 'Чистый лист Notion с заголовком и текстовым блоком',
      docType: 'note',
      icon: 'book',
      buildBlocks: () => [
        { id: uid('blk'), type: 'text', body: '' }
      ]
    },
    {
      id: 'plugin',
      title: 'Плагин сервера',
      desc: 'Назначение, YAML-конфиг, таблица команд и прав, известные нюансы',
      docType: 'plugin',
      icon: 'plug',
      buildBlocks: () => [
        { id: uid('blk'), type: 'callout', tone: 'info', title: 'Кратко о плагине', body: 'Версия, зависимости (Paper/Spigot API), автор и статус на проде.' },
        { id: uid('blk'), type: 'heading', level: 2, text: 'Команды и права (Permissions)' },
        {
          id: uid('blk'),
          type: 'table',
          title: 'Список команд',
          headers: ['Команда', 'Permission', 'Кто имеет доступ', 'Описание'],
          rows: [
            ['/plugin reload', 'laconio.plugin.admin', 'Администратор', 'Перезагрузить конфиг без рестарта'],
            ['/plugin info', 'laconio.plugin.user', 'Все игроки', 'Показать статус механики']
          ]
        },
        { id: uid('blk'), type: 'heading', level: 2, text: 'Конфигурация (config.yml)' },
        { id: uid('blk'), type: 'code', lang: 'yaml', title: 'plugins/MyPlugin/config.yml', code: 'enabled: true\ndebug: false\nlimits:\n  max-per-chunk: 24\n' },
        { id: uid('blk'), type: 'heading', level: 2, text: 'Нюансы и ограничения' },
        { id: uid('blk'), type: 'text', body: '- Проверять нагрузку на TPS перед обновлением на прод.\n- Все правки баланса фиксировать в коммите и здесь.' }
      ]
    },
    {
      id: 'mechanic',
      title: 'Механика и крафты',
      desc: 'Описание системы, таблица рецептов, материалы, станции и правила баланса',
      docType: 'craft',
      icon: 'hammer',
      buildBlocks: () => [
        { id: uid('blk'), type: 'heading', level: 2, text: 'Суть механики' },
        { id: uid('blk'), type: 'text', body: 'Опишите, как механика встроена в экономику сервера и зачем она нужна игрокам.' },
        {
          id: uid('blk'),
          type: 'recipes',
          title: 'Таблица рецептов и параметров',
          headers: ['Предмет', 'Станция', 'Ингредиенты', 'Время', 'Статус баланса'],
          rows: [
            { id: uid('rcp'), flagged: false, cells: ['Новый компонент', 'Сборочный станок', '2× Сталь, 1× Медь', '20 сек', 'Черновик'] }
          ]
        },
        {
          id: uid('blk'),
          type: 'cards_grid',
          title: 'Материалы и компоненты',
          items: [
            { name: 'Базовый ресурс', badge: 'Т1', sub: 'Добыча / шахты', desc: 'Основной входной материал.' }
          ]
        },
        { id: uid('blk'), type: 'callout', tone: 'ai_rule', title: 'Правило для команды и ИИ', body: 'Не вводить новые руды/сплавы, если задачу решает существующий ресурс.' }
      ]
    },
    {
      id: 'event',
      title: 'Ивент / Отчёт',
      desc: 'Карточка ивента, хроника по дням, награды и выводы по экономике',
      docType: 'event',
      icon: 'calendar',
      buildBlocks: () => [
        {
          id: uid('blk'),
          type: 'event_meta',
          title: 'Сводка ивента',
          data: {
            dates: 'Укажите даты проведения',
            playersCount: '— уникальных / пик —',
            goal: 'Цель ивента',
            outcome: 'Итоги и выводы'
          }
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
          rows: [
            ['1 место', 'Титул + ресурсы', 'Выдаётся вручную / командой']
          ]
        },
        { id: uid('blk'), type: 'heading', level: 2, text: 'Что улучшить в следующий раз' },
        { id: uid('blk'), type: 'text', body: '- Зафиксируйте жалобы и сильные стороны ивента.' }
      ]
    },
    {
      id: 'guide',
      title: 'Концепция / Гайд',
      desc: 'Цели, разделы, чек-лист действий и золотые правила команды',
      docType: 'guide',
      icon: 'compass',
      buildBlocks: () => [
        { id: uid('blk'), type: 'callout', tone: 'tip', title: 'Главная идея', body: 'Кратко сформулируйте, зачем существует эта система или инструкция.' },
        { id: uid('blk'), type: 'heading', level: 2, text: 'Основные принципы' },
        { id: uid('blk'), type: 'text', body: '1. Опишите первый шаг.\n2. Опишите второй шаг.' },
        {
          id: uid('blk'),
          type: 'checklist',
          title: 'Чек-лист выполнения',
          items: [
            { id: uid('ci'), text: 'Проверить актуальность данных', done: false },
            { id: uid('ci'), text: 'Согласовать с командой', done: false }
          ]
        }
      ]
    }
  ];

  // Ephemeral UI State
  const ui = {
    container: null,
    ctx: null,
    shellEl: null,
    searchQuery: '',
    quickFilter: 'all', // 'all' | 'fav' | 'ai_allow' | 'ai_deny'
    statusFilter: 'all',
    priorityFilter: 'all',
    showLocked: true,
    sidebarCollapsed: false,
    inspectorCollapsed: false,
    inspectorTab: 'outline', // 'outline' | 'access' | 'comments'
    mode: 'edit', // 'edit' | 'read'
    propsCollapsed: false,
    collapsedCats: new Set(),
    collapsedPages: new Set(),
    commentsFilter: 'all', // 'all' | 'open'
    paletteOpen: false,
    iconPickerOpen: false,
    coverMenuOpen: false,
    moreMenuOpen: false,
    ssotPickerOpen: false,
    ssotPickerQuery: '',
    lastFocusedFieldMeta: null,
    historyOpen: true,
    addLinkOpen: false,
    modal: null, // { type: 'new-page' | 'category' | 'confirm-delete-page', ... }
    dragArticleId: null,
    persistTimer: null,
    docClickBound: null,
    docKeyBound: null,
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

  function renderPageIconHtml(art, size) {
    const ic = (art && art.icon) || '';
    if (ic && /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(ic)) {
      return `<span style="font-size:${size ? size + 1 : 14}px;line-height:1">${esc(ic)}</span>`;
    }
    if (ic) return icon(ic, size || 14);
    const dt = getDocTypeMeta(art && art.docType);
    return icon(dt.icon || 'book', size || 14);
  }

  function getDefaultRolePerms(roles) {
    const map = {
      owner: 'edit',
      partner: 'comment',
      coder: 'edit',
      moderator: 'view',
      designer: 'comment'
    };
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
      if (!res.found) {
        return `<span class="kbw-ssot-chip is-missing" title="Переменная SSOT не найдена">${esc(match)}</span>`;
      }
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
        if (listType !== 'ul') {
          flushList();
          out.push('<ul>');
          listType = 'ul';
        }
        out.push(`<li>${renderInlineMd(ulMatch[1])}</li>`);
      } else if (olMatch) {
        flushPara();
        if (listType !== 'ol') {
          flushList();
          out.push('<ol>');
          listType = 'ol';
        }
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
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `Сегодня, ${hh}:${mm}`;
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
        data: {
          dates: art.meta.dates || '',
          playersCount: art.meta.playersCount || '',
          goal: art.meta.goal || '',
          outcome: art.meta.outcome || ''
        }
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
        items: art.materials.map((m) => ({
          name: m.name || '',
          badge: m.tier || '',
          sub: m.source || '',
          desc: m.note || ''
        }))
      });
    }
    if (Array.isArray(art.stations) && art.stations.length) {
      blocks.push({
        id: `blk-st-${art.id}`,
        type: 'cards_grid',
        title: 'Станции и модули',
        items: art.stations.map((st) => ({
          name: st.name || '',
          badge: st.power || st.tier || '',
          sub: st.tier && st.power ? st.tier : '',
          desc: st.role || ''
        }))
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
        items: art.painPoints.map((pp) => ({
          id: pp.id || uid('pp'),
          severity: pp.severity || 'medium',
          title: pp.title || '',
          status: pp.status || '',
          context: pp.context || ''
        }))
      });
    }
    if (Array.isArray(art.sections) && art.sections.length) {
      art.sections.forEach((sec, idx) => {
        if (sec.heading) {
          blocks.push({
            id: `blk-h-${art.id}-${idx}`,
            type: 'heading',
            level: 2,
            text: sec.heading
          });
        }
        if (sec.body != null && sec.body !== '') {
          blocks.push({
            id: `blk-t-${art.id}-${idx}`,
            type: 'text',
            body: sec.body
          });
        }
      });
    }
    if (!blocks.length) {
      blocks.push({ id: uid('blk'), type: 'text', body: '' });
    }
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
      if (!art.categoryId || (fallbackCatId && !catMap.has(art.categoryId))) {
        art.categoryId = fallbackCatId || 'mechanics';
      }
      if (typeof art.parentId === 'undefined') art.parentId = null;
      if (typeof art.order !== 'number') art.order = idx;
      const cat = catMap.get(art.categoryId);
      art.docType = inferDocType(art);
      if (!art.icon) art.icon = (cat && cat.icon) || getDocTypeMeta(art.docType).icon || 'book';
      if (typeof art.cover !== 'string') art.cover = '';
      if (!art.status) art.status = 'published';
      if (!art.priority) {
        art.priority = art.id === 'kb-factories' || art.id === 'kb-concept' ? 'high' : 'medium';
      }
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
      if (!Array.isArray(art.blocks) || !art.blocks.length) {
        art.blocks = hydrateBlocksFromLegacy(art);
      }
      if (!Array.isArray(art.comments)) art.comments = [];
      if (!Array.isArray(art.aiContextLinks)) art.aiContextLinks = [];
      if (!Array.isArray(art.autoUpdateHistory)) art.autoUpdateHistory = [];
    });

    // Guard against orphaned parentIds
    const artIds = new Set(kb.articles.map((a) => a.id));
    kb.articles.forEach((art) => {
      if (art.parentId && (!artIds.has(art.parentId) || art.parentId === art.id)) {
        art.parentId = null;
      }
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

    let docPerm = null;
    if (art && art.permissions && art.permissions[roleId]) {
      docPerm = art.permissions[roleId];
    } else if (category && category.defaultPermissions && category.defaultPermissions[roleId]) {
      docPerm = category.defaultPermissions[roleId];
    } else if (roleObj && roleObj.defaultWorkspaceAccess) {
      docPerm = roleObj.defaultWorkspaceAccess;
    } else {
      docPerm = 'view';
    }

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
          if (Array.isArray(table.rows)) {
            table.rows.forEach((r) => {
              if (Array.isArray(r.cells)) parts.push(r.cells.join(' '));
            });
          }
        }
        if (blk.type === 'table' && Array.isArray(blk.rows)) {
          blk.rows.forEach((r) => {
            if (Array.isArray(r)) parts.push(r.join(' '));
          });
        }
        if (blk.type === 'cards_grid' && Array.isArray(blk.items)) {
          blk.items.forEach((it) => parts.push(`${it.name || ''} ${it.badge || ''} ${it.sub || ''} ${it.desc || ''}`));
        }
        if (blk.type === 'timeline' && Array.isArray(blk.items)) {
          blk.items.forEach((it) => parts.push(`${it.day || ''} ${it.text || ''}`));
        }
        if (blk.type === 'pain_points' && Array.isArray(blk.items)) {
          blk.items.forEach((it) => parts.push(`${it.title || ''} ${it.status || ''} ${it.context || ''}`));
        }
        if (blk.type === 'checklist' && Array.isArray(blk.items)) {
          blk.items.forEach((it) => parts.push(it.text || ''));
        }
        if (blk.type === 'event_meta' && blk.data) {
          parts.push(`${blk.data.dates || ''} ${blk.data.playersCount || ''} ${blk.data.goal || ''} ${blk.data.outcome || ''}`);
        }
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
      if (currentHeading || body) {
        sections.push({ heading: currentHeading || 'Описание', body });
      }
      buf = [];
    };
    for (const blk of art.blocks) {
      if (blk.type === 'heading') {
        flush();
        currentHeading = String(blk.text || '').trim();
      } else if (blk.type === 'text' || blk.type === 'toggle') {
        if (blk.body && String(blk.body).trim()) buf.push(String(blk.body).trim());
      } else if (blk.type === 'callout') {
        const t = [blk.title, blk.body].filter(Boolean).join(': ');
        if (t) buf.push(t);
      } else if (blk.type === 'event_meta' && blk.data) {
        art.meta = Object.assign({}, blk.data);
      }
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
      if (ui.ctx && typeof ui.ctx.persist === 'function') {
        try { ui.ctx.persist(); } catch (_) {}
      }
    }, 280);
  }

  function persistNow() {
    if (ui.persistTimer) {
      clearTimeout(ui.persistTimer);
      ui.persistTimer = null;
    }
    if (ui.ctx && typeof ui.ctx.persist === 'function') {
      try { ui.ctx.persist(); } catch (_) {}
    }
  }

  function getKb() {
    const srv = ui.ctx && ui.ctx.server;
    const roles = (ui.ctx && ui.ctx.roles) || [];
    return normalizeKnowledgeBase(srv, roles);
  }

  function getSortedCategories(kb) {
    return (kb.categories || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  function getActiveRoleId() {
    return (ui.ctx && ui.ctx.activeRoleId) || 'owner';
  }

  function getRoles() {
    return (ui.ctx && ui.ctx.roles) || [];
  }

  function getBranchAccess() {
    return (ui.ctx && ui.ctx.branchAccess) || 'edit';
  }

  function getArticleById(id) {
    const kb = getKb();
    return kb.articles.find((a) => a.id === id) || null;
  }

  function getCategoryById(id) {
    const kb = getKb();
    return kb.categories.find((c) => c.id === id) || null;
  }

  function getDescendantIds(artId, articles) {
    const out = new Set();
    const visit = (pid) => {
      for (const a of articles) {
        if (a.parentId === pid && !out.has(a.id)) {
          out.add(a.id);
          visit(a.id);
        }
      }
    };
    visit(artId);
    return out;
  }

  function matchesFilters(art, cat, effAccess) {
    if (!ui.showLocked && effAccess === 'none') return false;
    if (ui.quickFilter === 'fav' && !art.favorite) return false;
    if (ui.quickFilter === 'ai_allow' && getAiAccessPolicy(art, cat) === 'deny') return false;
    if (ui.quickFilter === 'ai_deny' && getAiAccessPolicy(art, cat) !== 'deny') return false;
    if (ui.statusFilter !== 'all' && art.status !== ui.statusFilter) return false;
    if (ui.priorityFilter !== 'all' && art.priority !== ui.priorityFilter) return false;
    const q = (ui.searchQuery || '').trim().toLowerCase();
    if (q) {
      const hay = extractArticlePlainText(art).toLowerCase();
      if (!hay.includes(q)) return false;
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
      const sorted = list.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
      for (const art of sorted) {
        const eff = getEffectiveArticleAccess(art, roleId, roles, bAcc, cat);
        if (eff !== 'none') ordered.push(art);
        const kids = kb.articles.filter((x) => x.categoryId === cat.id && x.parentId === art.id);
        if (kids.length) visit(kids, cat);
      }
    };

    for (const cat of cats) {
      const roots = kb.articles.filter((a) => a.categoryId === cat.id && !a.parentId);
      visit(roots, cat);
    }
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

  function exportArticleToMarkdown(art, cat) {
    const lines = [];
    const st = getStatusMeta(art.status);
    const pr = getPriorityMeta(art.priority);
    const ai = getAiMeta(getAiAccessPolicy(art, cat));
    lines.push('---');
    lines.push(`title: "${String(art.title || '').replace(/"/g, '\\"')}"`);
    if (cat) lines.push(`category: "${String(cat.name || '').replace(/"/g, '\\"')}"`);
    lines.push(`type: ${art.docType}`);
    lines.push(`status: ${st.label}`);
    lines.push(`priority: ${pr.label}`);
    lines.push(`ai_access: ${ai.id}`);
    if (art.tags && art.tags.length) lines.push(`tags: [${art.tags.join(', ')}]`);
    if (art.repoPath) lines.push(`repo_path: ${art.repoPath}`);
    lines.push(`updated_at: ${art.updatedAt || ''}`);
    lines.push('---', '');
    lines.push(`# ${art.title || 'Без названия'}`, '');
    if (art.summary) lines.push(art.summary, '');

    for (const blk of art.blocks || []) {
      if (blk.type === 'heading') {
        lines.push(`${'#'.repeat(blk.level === 3 ? 3 : 2)} ${blk.text || ''}`, '');
      } else if (blk.type === 'text') {
        lines.push(blk.body || '', '');
      } else if (blk.type === 'callout') {
        lines.push(`> **${blk.title || 'Примечание'}:** ${blk.body || ''}`, '');
      } else if (blk.type === 'code') {
        lines.push(`\`\`\`${blk.lang || ''}`, blk.code || '', '```', '');
      } else if (blk.type === 'checklist') {
        if (blk.title) lines.push(`### ${blk.title}`, '');
        (blk.items || []).forEach((it) => lines.push(`- [${it.done ? 'x' : ' '}] ${it.text || ''}`));
        lines.push('');
      } else if (blk.type === 'recipes') {
        const tbl = blk.bindLiveRecipeTable && art.recipeTable ? art.recipeTable : blk;
        if (blk.title) lines.push(`### ${blk.title}`, '');
        if (Array.isArray(tbl.headers)) {
          lines.push(`| ${tbl.headers.join(' | ')} |`);
          lines.push(`| ${tbl.headers.map(() => '---').join(' | ')} |`);
          (tbl.rows || []).forEach((r) => lines.push(`| ${(r.cells || []).join(' | ')} |`));
          lines.push('');
        }
      } else if (blk.type === 'table') {
        if (blk.title) lines.push(`### ${blk.title}`, '');
        if (Array.isArray(blk.headers)) {
          lines.push(`| ${blk.headers.join(' | ')} |`);
          lines.push(`| ${blk.headers.map(() => '---').join(' | ')} |`);
          (blk.rows || []).forEach((r) => lines.push(`| ${(r || []).join(' | ')} |`));
          lines.push('');
        }
      } else if (blk.type === 'cards_grid') {
        if (blk.title) lines.push(`### ${blk.title}`, '');
        (blk.items || []).forEach((it) => lines.push(`- **${it.name}** (${it.badge || ''}): ${it.sub ? it.sub + ' — ' : ''}${it.desc || ''}`));
        lines.push('');
      } else if (blk.type === 'timeline') {
        if (blk.title) lines.push(`### ${blk.title}`, '');
        (blk.items || []).forEach((it) => lines.push(`- **${it.day}:** ${it.text || ''}`));
        lines.push('');
      } else if (blk.type === 'pain_points') {
        if (blk.title) lines.push(`### ${blk.title}`, '');
        (blk.items || []).forEach((it) => lines.push(`- **[${it.severity}] ${it.title}** (${it.status}): ${it.context || ''}`));
        lines.push('');
      } else if (blk.type === 'toggle') {
        lines.push(`<details><summary>${blk.title || 'Подробности'}</summary>`, '', blk.body || '', '', '</details>', '');
      } else if (blk.type === 'divider') {
        lines.push('---', '');
      }
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = (art.id || 'wiki-page').replace(/[^a-z0-9-_]/gi, '_');
    a.href = url;
    a.download = `${safeName}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (ui.ctx && ui.ctx.showToast) ui.ctx.showToast(`Экспортирован файл ${safeName}.md`, 'success');
  }

  // =========================================================================
  // Rendering: Left GitBook Sidebar
  // =========================================================================

  function renderSidebarHtml(kb, activeArt) {
    const srv = ui.ctx.server;
    const roleId = getActiveRoleId();
    const roles = getRoles();
    const bAcc = getBranchAccess();
    const cats = getSortedCategories(kb);
    const canCreateAnywhere = bAcc === 'edit' || roleId === 'owner';

    const hasFilters = Boolean(
      (ui.searchQuery || '').trim() ||
      ui.quickFilter !== 'all' ||
      ui.statusFilter !== 'all' ||
      ui.priorityFilter !== 'all'
    );

    const renderPageNode = (art, cat) => {
      const eff = getEffectiveArticleAccess(art, roleId, roles, bAcc, cat);
      const isLocked = eff === 'none';
      const isActive = activeArt && activeArt.id === art.id;
      const children = kb.articles
        .filter((x) => x.categoryId === cat.id && x.parentId === art.id)
        .sort((a, b) => (a.order || 0) - (b.order || 0));

      const visibleChildrenHtml = children
        .map((ch) => renderPageNode(ch, cat))
        .filter(Boolean)
        .join('');

      const selfMatches = matchesFilters(art, cat, eff);
      if (!selfMatches && !visibleChildrenHtml) return '';

      const isCollapsed = ui.collapsedPages.has(art.id) && !hasFilters;
      const aiPolicy = getAiAccessPolicy(art, cat);
      const canEditDoc = eff === 'edit';

      const indicators = [];
      if (isLocked) indicators.push(`<span title="Нет доступа для вашей роли">${icon('lock', 12)}</span>`);
      if (art._justUpdated) indicators.push(`<span class="kbw-page-live-dot" title="Недавно обновлено"></span>`);
      if (art.favorite) indicators.push(`<span class="kbw-page-fav" title="В избранном">★</span>`);
      if (aiPolicy === 'deny') indicators.push(`<span class="kbw-page-ai-deny" title="Скрыто от ИИ">⊘</span>`);
      else if (aiPolicy === 'summary') indicators.push(`<span class="kbw-page-ai-sum" title="ИИ: только сводка">◐</span>`);

      return `
        <div class="kbw-tree-node" data-kbw-node="${esc(art.id)}">
          <div class="kbw-page-item ${isActive ? 'is-active' : ''} ${isLocked ? 'is-locked' : ''}"
               draggable="${canEditDoc ? 'true' : 'false'}"
               data-kbw-action="select-page"
               data-kbw-page-id="${esc(art.id)}"
               data-kbw-drop-page="${esc(art.id)}"
               data-ctx="kb" data-ctx-id="${esc(art.id)}">
            ${
              children.length
                ? `<button type="button" class="kbw-page-chev ${isCollapsed ? '' : 'is-open'}" data-kbw-action="toggle-page" data-kbw-page-id="${esc(art.id)}" title="${isCollapsed ? 'Развернуть' : 'Свернуть'}">${icon('chevron-right', 11)}</button>`
                : `<span class="kbw-page-chev-spacer"></span>`
            }
            <span class="kbw-page-icon">${renderPageIconHtml(art, 13)}</span>
            <span class="kbw-page-title" data-kbw-sidebar-title="${esc(art.id)}" title="${esc(art.title)}">${esc(art.title)}</span>
            <span class="kbw-page-indicators">${indicators.join('')}</span>
            ${
              canEditDoc
                ? `<span class="kbw-page-hover-actions">
                     <button type="button" class="kbw-mini-act" data-kbw-action="new-subpage" data-kbw-page-id="${esc(art.id)}" title="Добавить подстраницу">+</button>
                   </span>`
                : ''
            }
          </div>
          ${
            children.length && !isCollapsed
              ? `<div class="kbw-tree-children">${visibleChildrenHtml}</div>`
              : ''
          }
        </div>
      `;
    };

    const treeHtml = cats
      .map((cat) => {
        const roots = kb.articles
          .filter((a) => a.categoryId === cat.id && !a.parentId)
          .sort((a, b) => (a.order || 0) - (b.order || 0));
        const totalInCat = kb.articles.filter((a) => a.categoryId === cat.id).length;
        const nodesHtml = roots.map((r) => renderPageNode(r, cat)).filter(Boolean).join('');
        if (hasFilters && !nodesHtml) return '';
        const isCatCollapsed = ui.collapsedCats.has(cat.id) && !hasFilters;
        return `
          <div class="kbw-cat-group" data-kbw-drop-cat="${esc(cat.id)}">
            <div class="kbw-cat-head" data-kbw-action="toggle-cat" data-kbw-cat-id="${esc(cat.id)}">
              <span class="kbw-cat-chev ${isCatCollapsed ? '' : 'is-open'}">${icon('chevron-right', 11)}</span>
              <span class="kbw-cat-icon">${icon(cat.icon || 'folder', 13)}</span>
              <span class="kbw-cat-name" title="${esc(cat.description || cat.name)}">${esc(cat.name)}</span>
              <span class="kbw-cat-count">${totalInCat}</span>
              ${
                canCreateAnywhere
                  ? `<span class="kbw-cat-actions">
                       <button type="button" class="kbw-mini-act" data-kbw-action="new-page-in-cat" data-kbw-cat-id="${esc(cat.id)}" title="Создать страницу в категории">+</button>
                       <button type="button" class="kbw-mini-act" data-kbw-action="edit-cat" data-kbw-cat-id="${esc(cat.id)}" title="Настроить категорию">${icon('cog', 11)}</button>
                     </span>`
                  : ''
              }
            </div>
            ${
              !isCatCollapsed
                ? `<div class="kbw-cat-pages">${nodesHtml || `<div class="kbw-cat-empty">Пока нет страниц</div>`}</div>`
                : ''
            }
          </div>
        `;
      })
      .filter(Boolean)
      .join('');

    const aiCount = kb.articles.filter((a) => getAiAccessPolicy(a, getCategoryById(a.categoryId)) !== 'deny').length;

    return `
      <aside class="kbw-sidebar" aria-label="Навигация Базы знаний">
        <div class="kbw-sidebar-head">
          <div class="kbw-sidebar-brand">
            ${icon('book', 14)}
            <span class="kbw-sidebar-title">База знаний</span>
          </div>
          <div class="kbw-sidebar-head-actions">
            ${canCreateAnywhere ? `<button type="button" class="kbw-icon-btn" data-kbw-action="open-new-page" title="Создать страницу">${icon('plus', 14)}</button>` : ''}
            ${canCreateAnywhere ? `<button type="button" class="kbw-icon-btn" data-kbw-action="open-new-cat" title="Создать категорию">${icon('folder', 13)}</button>` : ''}
            <button type="button" class="kbw-icon-btn" data-kbw-action="toggle-sidebar" title="Свернуть боковую панель">${icon('chevron-left', 14)}</button>
          </div>
        </div>

        <div class="kbw-sidebar-controls">
          <div class="kbw-search-wrap">
            ${icon('search', 12)}
            <input type="search" class="kbw-search-input" data-kbw-search="1" value="${esc(ui.searchQuery)}" placeholder="Поиск по страницам и тегам..." autocomplete="off" />
          </div>
          <div class="kbw-quick-pills">
            <button type="button" class="kbw-qpill ${ui.quickFilter === 'all' ? 'is-active' : ''}" data-kbw-action="quick-filter" data-kbw-val="all">Все</button>
            <button type="button" class="kbw-qpill ${ui.quickFilter === 'fav' ? 'is-active' : ''}" data-kbw-action="quick-filter" data-kbw-val="fav">★ Избр.</button>
            <button type="button" class="kbw-qpill ${ui.quickFilter === 'ai_allow' ? 'is-active' : ''}" data-kbw-action="quick-filter" data-kbw-val="ai_allow">✦ Для ИИ</button>
            <button type="button" class="kbw-qpill ${ui.quickFilter === 'ai_deny' ? 'is-active' : ''}" data-kbw-action="quick-filter" data-kbw-val="ai_deny">⊘ Скрыто</button>
          </div>
          <div class="kbw-filter-row">
            <select class="kbw-filter-select" data-kbw-filter="status" aria-label="Фильтр по статусу">
              <option value="all" ${ui.statusFilter === 'all' ? 'selected' : ''}>Статус: все</option>
              ${STATUS_OPTIONS.map((s) => `<option value="${esc(s.id)}" ${ui.statusFilter === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
            </select>
            <select class="kbw-filter-select" data-kbw-filter="priority" aria-label="Фильтр по приоритету">
              <option value="all" ${ui.priorityFilter === 'all' ? 'selected' : ''}>Приор.: все</option>
              ${PRIORITY_OPTIONS.map((p) => `<option value="${esc(p.id)}" ${ui.priorityFilter === p.id ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}
            </select>
          </div>
          <label class="kbw-locked-row">
            <input type="checkbox" data-kbw-toggle="show-locked" ${ui.showLocked ? 'checked' : ''} />
            <span>Показывать закрытые страницы</span>
          </label>
        </div>

        <div class="kbw-sidebar-tree">
          ${treeHtml || `<div class="kbw-empty-tree">По текущим фильтрам ничего не найдено.<br /><button type="button" class="kbw-btn is-sm" style="margin-top:8px" data-kbw-action="reset-filters">Сбросить фильтры</button></div>`}
        </div>

        <div class="kbw-sidebar-foot">
          <div class="kbw-sidebar-stats">${cats.length} разд. · ${kb.articles.length} стр. · ${aiCount} для ИИ</div>
          ${
            canCreateAnywhere
              ? `<div class="kbw-sidebar-foot-btns">
                   <button type="button" class="kbw-btn is-primary" data-kbw-action="open-new-page">+ Страница</button>
                   <button type="button" class="kbw-btn" data-kbw-action="open-new-cat">+ Раздел</button>
                 </div>`
              : `<div class="kbw-sidebar-stats">Режим роли: ${esc(ACCESS_LABELS[bAcc] || bAcc)}</div>`
          }
        </div>
      </aside>
    `;
  }

  // =========================================================================
  // Rendering: Blocks (Read & Edit)
  // =========================================================================

  function renderBlockHtml(blk, idx, total, art, isEditing) {
    const typeLabelMap = {
      heading: blk.level === 3 ? 'Заголовок H3' : 'Заголовок H2',
      text: 'Текст',
      callout: 'Выноска',
      recipes: 'Рецепты',
      table: 'Таблица',
      cards_grid: 'Карточки',
      event_meta: 'Сводка ивента',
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
           <button type="button" class="kbw-mini-act" data-kbw-action="blk-up" data-kbw-blk-id="${esc(blk.id)}" ${idx === 0 ? 'disabled' : ''} title="Переместить выше">↑</button>
           <button type="button" class="kbw-mini-act" data-kbw-action="blk-down" data-kbw-blk-id="${esc(blk.id)}" ${idx === total - 1 ? 'disabled' : ''} title="Переместить ниже">↓</button>
           <button type="button" class="kbw-mini-act" data-kbw-action="blk-dup" data-kbw-blk-id="${esc(blk.id)}" title="Дублировать блок">⧉</button>
           <button type="button" class="kbw-mini-act" style="color:var(--cu-red-text)" data-kbw-action="blk-del" data-kbw-blk-id="${esc(blk.id)}" title="Удалить блок">×</button>
         </div>`
      : '';

    let inner = '';

    if (blk.type === 'heading') {
      if (isEditing) {
        inner = `
          <div class="kbw-h-input-row">
            <button type="button" class="kbw-btn is-sm" data-kbw-action="blk-toggle-hlevel" data-kbw-blk-id="${esc(blk.id)}" title="Переключить уровень заголовка">${blk.level === 3 ? 'H3' : 'H2'}</button>
            <input type="text" class="kbw-h-input ${blk.level === 3 ? 'is-h3' : 'is-h2'}" data-kbw-blk-field="text" data-kbw-blk-id="${esc(blk.id)}" value="${esc(blk.text || '')}" placeholder="Название раздела..." />
          </div>
        `;
      } else {
        inner = blk.level === 3
          ? `<h3 class="kbw-h3">${esc(blk.text || '')}</h3>`
          : `<h2 class="kbw-h2">${esc(blk.text || '')}</h2>`;
      }
    } else if (blk.type === 'text') {
      if (isEditing) {
        inner = `<textarea class="kbw-text-edit" data-kbw-blk-field="body" data-kbw-blk-id="${esc(blk.id)}" data-kbw-autosize="1" placeholder="Введите текст (поддерживается **жирный**, *курсив*, \`код\`, списки - и 1.)...">${esc(blk.body || '')}</textarea>`;
      } else {
        inner = `<div class="kbw-text-view">${renderMarkdownBlock(blk.body)}</div>`;
      }
    } else if (blk.type === 'callout') {
      const tone = CALLOUT_TONES.find((t) => t.id === blk.tone) || CALLOUT_TONES[0];
      if (isEditing) {
        inner = `
          <div class="kbw-callout tone-${esc(tone.id)}">
            <span class="kbw-callout-icon">${tone.icon}</span>
            <div class="kbw-callout-body">
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                <input type="text" class="kbw-prop-input" style="font-weight:600;padding-left:4px" data-kbw-blk-field="title" data-kbw-blk-id="${esc(blk.id)}" value="${esc(blk.title || '')}" placeholder="Заголовок выноски..." />
                <select class="kbw-role-select" data-kbw-blk-field="tone" data-kbw-blk-id="${esc(blk.id)}">
                  ${CALLOUT_TONES.map((t) => `<option value="${esc(t.id)}" ${tone.id === t.id ? 'selected' : ''}>${t.icon} ${esc(t.label)}</option>`).join('')}
                </select>
              </div>
              <textarea class="kbw-text-edit" style="min-height:50px" data-kbw-blk-field="body" data-kbw-blk-id="${esc(blk.id)}" data-kbw-autosize="1" placeholder="Текст выноски...">${esc(blk.body || '')}</textarea>
            </div>
          </div>
        `;
      } else {
        inner = `
          <div class="kbw-callout tone-${esc(tone.id)}">
            <span class="kbw-callout-icon">${tone.icon}</span>
            <div class="kbw-callout-body">
              ${blk.title ? `<div class="kbw-callout-title">${esc(blk.title)}</div>` : ''}
              <div class="kbw-callout-text">${renderMarkdownBlock(blk.body)}</div>
            </div>
          </div>
        `;
      }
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
            ${showScenBtn ? `<button type="button" class="kbw-btn is-primary is-sm" data-run-scenario="${esc(matchingScen.id)}">✦ Поправить через ИИ</button>` : ''}
            ${isEditing ? `<button type="button" class="kbw-btn is-sm" data-kbw-action="rcp-add-row" data-kbw-blk-id="${esc(blk.id)}">+ Рецепт</button>` : ''}
          </div>
        </div>
        <div class="kbw-table-wrap">
          <table class="kbw-table">
            <thead>
              <tr>
                ${headers.map((h) => `<th>${esc(h)}</th>`).join('')}
                ${isEditing ? `<th style="width:68px"></th>` : ''}
              </tr>
            </thead>
            <tbody>
              ${rows.map((row, rIdx) => {
                const rowClass = row.updatedByAi ? 'row-updated-by-ai' : row.flagged ? 'row-unfair' : '';
                const cellsHtml = headers.map((_, cIdx) => {
                  const val = (row.cells && row.cells[cIdx]) != null ? row.cells[cIdx] : '';
                  if (isEditing) {
                    return `<td><input type="text" class="kbw-cell-input" data-kbw-rcp-cell="${rIdx}:${cIdx}" data-kbw-blk-id="${esc(blk.id)}" value="${esc(val)}" /></td>`;
                  }
                  if (row.updatedByAi && row._previousCells && row._previousCells[cIdx] !== val) {
                    const badge = cIdx === headers.length - 1 ? `<span class="badge-updated-live" style="margin-left:6px">Обновлено агентом</span>` : '';
                    return `<td><span class="old-val-strike">${esc(row._previousCells[cIdx])}</span><span class="new-val-green">${esc(val)}</span>${badge}</td>`;
                  }
                  if (row.flagged && cIdx === headers.length - 1) {
                    return `<td><span style="color:var(--cu-red-text);font-weight:600">${renderSsotTokensInHtml(esc(val))}</span></td>`;
                  }
                  return `<td>${renderSsotTokensInHtml(esc(val))}</td>`;
                }).join('');
                const actTd = isEditing
                  ? `<td style="white-space:nowrap;text-align:right">
                       <button type="button" class="kbw-mini-act" data-kbw-action="rcp-flag" data-kbw-blk-id="${esc(blk.id)}" data-kbw-row-idx="${rIdx}" title="${row.flagged ? 'Снять метку проблемы' : 'Отметить дисбаланс/жалобу'}" style="${row.flagged ? 'color:var(--cu-red-text)' : ''}">⚑</button>
                       <button type="button" class="kbw-mini-act" data-kbw-action="rcp-del-row" data-kbw-blk-id="${esc(blk.id)}" data-kbw-row-idx="${rIdx}" title="Удалить строку">×</button>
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
                  ? `<th><div style="display:flex;align-items:center;gap:2px"><input type="text" class="kbw-cell-input" style="font-weight:600" data-kbw-tbl-head="${cIdx}" data-kbw-blk-id="${esc(blk.id)}" value="${esc(h)}" />${headers.length > 1 ? `<button type="button" class="kbw-mini-act" data-kbw-action="tbl-del-col" data-kbw-blk-id="${esc(blk.id)}" data-kbw-col-idx="${cIdx}" title="Удалить колонку">×</button>` : ''}</div></th>`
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
                      ? `<td><input type="text" class="kbw-cell-input" data-kbw-tbl-cell="${rIdx}:${cIdx}" data-kbw-blk-id="${esc(blk.id)}" value="${esc(val)}" /></td>`
                      : `<td>${renderInlineMd(val)}</td>`;
                  }).join('')}
                  ${isEditing ? `<td><button type="button" class="kbw-mini-act" data-kbw-action="tbl-del-row" data-kbw-blk-id="${esc(blk.id)}" data-kbw-row-idx="${rIdx}" title="Удалить строку">×</button></td>` : ''}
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
                   <input type="text" class="kbw-cell-input" style="max-width:96px;text-align:right;font-size:12px" data-kbw-card-field="${i}:badge" data-kbw-blk-id="${esc(blk.id)}" value="${esc(it.badge || '')}" placeholder="Тир / бейдж" />
                   <button type="button" class="kbw-mini-act" data-kbw-action="card-del" data-kbw-blk-id="${esc(blk.id)}" data-kbw-idx="${i}" title="Удалить">×</button>
                 </div>
                 <input type="text" class="kbw-cell-input" style="font-size:12px;color:var(--text-muted)" data-kbw-card-field="${i}:sub" data-kbw-blk-id="${esc(blk.id)}" value="${esc(it.sub || '')}" placeholder="Источник / питание (опционально)" />
                 <input type="text" class="kbw-cell-input" style="font-size:12.5px" data-kbw-card-field="${i}:desc" data-kbw-blk-id="${esc(blk.id)}" value="${esc(it.desc || '')}" placeholder="Описание..." />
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
      const fields = [
        ['dates', 'Срок проведения'],
        ['playersCount', 'Количество игроков'],
        ['goal', 'Зачем нужен был ивент'],
        ['outcome', 'Итоги и выводы']
      ];
      inner = `
        <div class="kbw-event-meta">
          ${fields.map(([key, label]) => `
            <div>
              <div class="kbw-event-meta-label">${label}</div>
              ${isEditing
                ? `<input type="text" class="kbw-input" style="height:28px;font-size:12.5px" data-kbw-em-field="${key}" data-kbw-blk-id="${esc(blk.id)}" value="${esc(d[key] || '')}" />`
                : `<div class="kbw-event-meta-value">${renderSsotTokensInHtml(esc(d[key] || '—'))}</div>`}
            </div>
          `).join('')}
        </div>
      `;
    } else if (blk.type === 'timeline') {
      const items = Array.isArray(blk.items) ? blk.items : [];
      inner = `
        <div class="kbw-sec-head">
          ${isEditing
            ? `<input type="text" class="kbw-sec-title-input" data-kbw-blk-field="title" data-kbw-blk-id="${esc(blk.id)}" value="${esc(blk.title || 'Хроника')}" />`
            : `<h3 class="kbw-sec-title">${esc(blk.title || 'Хроника')}</h3>`}
          ${isEditing ? `<button type="button" class="kbw-btn is-sm" data-kbw-action="tl-add" data-kbw-blk-id="${esc(blk.id)}">+ Этап</button>` : ''}
        </div>
        <div class="kbw-timeline">
          ${items.map((it, i) => isEditing
            ? `<div class="kbw-tl-item" style="gap:4px">
                 <div style="display:flex;gap:6px;align-items:center">
                   <input type="text" class="kbw-input" style="height:26px;max-width:170px;font-weight:600;font-size:12px" data-kbw-tl-field="${i}:day" data-kbw-blk-id="${esc(blk.id)}" value="${esc(it.day || '')}" placeholder="День / этап" />
                   <input type="text" class="kbw-input" style="height:26px;flex:1;font-size:12.5px" data-kbw-tl-field="${i}:text" data-kbw-blk-id="${esc(blk.id)}" value="${esc(it.text || '')}" placeholder="Описание..." />
                   <button type="button" class="kbw-mini-act" data-kbw-action="tl-del" data-kbw-blk-id="${esc(blk.id)}" data-kbw-idx="${i}">×</button>
                 </div>
               </div>`
            : `<div class="kbw-tl-item">
                 <div class="kbw-tl-day">${renderSsotTokensInHtml(esc(it.day || ''))}</div>
                 <div class="kbw-tl-text">${renderSsotTokensInHtml(esc(it.text || ''))}</div>
               </div>`).join('')}
        </div>
      `;
    } else if (blk.type === 'pain_points') {
      const items = Array.isArray(blk.items) ? blk.items : [];
      inner = `
        <div class="kbw-sec-head">
          ${isEditing
            ? `<input type="text" class="kbw-sec-title-input" data-kbw-blk-field="title" data-kbw-blk-id="${esc(blk.id)}" value="${esc(blk.title || 'Проблемы и риски')}" />`
            : `<h3 class="kbw-sec-title">${esc(blk.title || 'Проблемы и риски')}</h3>`}
          ${isEditing ? `<button type="button" class="kbw-btn is-sm" data-kbw-action="pp-add" data-kbw-blk-id="${esc(blk.id)}">+ Пункт</button>` : ''}
        </div>
        <div class="kbw-pp-list">
          ${items.map((pp, i) => isEditing
            ? `<div class="kbw-pp-item sev-${esc(pp.severity || 'medium')}">
                 <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                   <select class="kbw-role-select" data-kbw-pp-field="${i}:severity" data-kbw-blk-id="${esc(blk.id)}">
                     <option value="high" ${pp.severity === 'high' ? 'selected' : ''}>Высокая</option>
                     <option value="medium" ${pp.severity === 'medium' ? 'selected' : ''}>Средняя</option>
                     <option value="low" ${pp.severity === 'low' ? 'selected' : ''}>Низкая</option>
                   </select>
                   <input type="text" class="kbw-input" style="height:26px;flex:1;min-width:140px;font-weight:600;font-size:12.5px" data-kbw-pp-field="${i}:title" data-kbw-blk-id="${esc(blk.id)}" value="${esc(pp.title || '')}" placeholder="Заголовок проблемы" />
                   <input type="text" class="kbw-input" style="height:26px;max-width:160px;font-size:12px" data-kbw-pp-field="${i}:status" data-kbw-blk-id="${esc(blk.id)}" value="${esc(pp.status || '')}" placeholder="Статус" />
                   <button type="button" class="kbw-mini-act" data-kbw-action="pp-del" data-kbw-blk-id="${esc(blk.id)}" data-kbw-idx="${i}">×</button>
                 </div>
                 <input type="text" class="kbw-input" style="height:26px;font-size:12.5px" data-kbw-pp-field="${i}:context" data-kbw-blk-id="${esc(blk.id)}" value="${esc(pp.context || '')}" placeholder="Контекст и влияние..." />
               </div>`
            : `<div class="kbw-pp-item sev-${esc(pp.severity || 'medium')}">
                 <div class="kbw-pp-title">${renderSsotTokensInHtml(esc(pp.title || ''))} ${pp.status ? `<span style="color:var(--text-muted);font-weight:500;font-size:12px">· ${esc(pp.status)}</span>` : ''}</div>
                 <div class="kbw-pp-context">${renderSsotTokensInHtml(esc(pp.context || ''))}</div>
               </div>`).join('')}
        </div>
      `;
    } else if (blk.type === 'checklist') {
      const items = Array.isArray(blk.items) ? blk.items : [];
      const doneCnt = items.filter((it) => it.done).length;
      inner = `
        <div class="kbw-checklist">
          <div class="kbw-sec-head" style="margin-bottom:2px">
            ${isEditing
              ? `<input type="text" class="kbw-sec-title-input" data-kbw-blk-field="title" data-kbw-blk-id="${esc(blk.id)}" value="${esc(blk.title || 'Чек-лист')}" />`
              : `<h3 class="kbw-sec-title">${esc(blk.title || 'Чек-лист')}</h3>`}
            <div style="display:flex;gap:6px;align-items:center">
              <span class="kbw-badge">${doneCnt}/${items.length}</span>
              ${isEditing ? `<button type="button" class="kbw-btn is-sm" data-kbw-action="chk-add" data-kbw-blk-id="${esc(blk.id)}">+ Пункт</button>` : ''}
            </div>
          </div>
          ${items.map((it, i) => `
            <div class="kbw-chk-row ${it.done ? 'is-done' : ''}">
              <input type="checkbox" ${it.done ? 'checked' : ''} ${isEditing ? '' : 'disabled'} data-kbw-action="chk-toggle" data-kbw-blk-id="${esc(blk.id)}" data-kbw-idx="${i}" />
              ${isEditing
                ? `<input type="text" class="kbw-cell-input" style="flex:1" data-kbw-chk-text="${i}" data-kbw-blk-id="${esc(blk.id)}" value="${esc(it.text || '')}" placeholder="Пункт..." />
                   <button type="button" class="kbw-mini-act" data-kbw-action="chk-del" data-kbw-blk-id="${esc(blk.id)}" data-kbw-idx="${i}">×</button>`
                : `<span>${renderSsotTokensInHtml(esc(it.text || ''))}</span>`}
            </div>
          `).join('')}
        </div>
      `;
    } else if (blk.type === 'code') {
      inner = `
        <div class="kbw-code-card">
          <div class="kbw-code-head">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1">
              ${isEditing
                ? `<select class="kbw-role-select" data-kbw-blk-field="lang" data-kbw-blk-id="${esc(blk.id)}">
                     ${CODE_LANGS.map((l) => `<option value="${l}" ${(blk.lang || 'yaml') === l ? 'selected' : ''}>${l}</option>`).join('')}
                   </select>
                   <input type="text" class="kbw-prop-input" style="font-family:var(--font-mono);font-size:12px" data-kbw-blk-field="title" data-kbw-blk-id="${esc(blk.id)}" value="${esc(blk.title || '')}" placeholder="путь/к/файлу.yml" />`
                : `<span class="mono" style="font-weight:600;color:var(--text-secondary)">${esc(blk.title || blk.lang || 'code')}</span>`}
            </div>
            <button type="button" class="kbw-btn is-sm is-ghost" data-kbw-action="copy-code" data-kbw-blk-id="${esc(blk.id)}">Копировать</button>
          </div>
          ${isEditing
            ? `<textarea class="kbw-code-edit" data-kbw-blk-field="code" data-kbw-blk-id="${esc(blk.id)}" data-kbw-autosize="1" spellcheck="false" placeholder="# Вставьте YAML, JSON, код или команды...">${esc(blk.code || '')}</textarea>`
            : `<pre class="kbw-code-pre">${esc(blk.code || '')}</pre>`}
        </div>
      `;
    } else if (blk.type === 'toggle') {
      const open = blk._open !== false;
      inner = `
        <div class="kbw-toggle">
          <div class="kbw-toggle-head" data-kbw-action="toggle-spoiler" data-kbw-blk-id="${esc(blk.id)}">
            <span style="display:inline-flex;transform:rotate(${open ? '90deg' : '0deg'});transition:transform 0.14s">${icon('chevron-right', 12)}</span>
            ${isEditing
              ? `<input type="text" class="kbw-prop-input" style="font-weight:600;flex:1" data-kbw-blk-field="title" data-kbw-blk-id="${esc(blk.id)}" value="${esc(blk.title || 'Подробности')}" data-kbw-stop="1" />`
              : `<span>${esc(blk.title || 'Подробности')}</span>`}
          </div>
          ${open
            ? `<div class="kbw-toggle-body">
                 ${isEditing
                   ? `<textarea class="kbw-text-edit" data-kbw-blk-field="body" data-kbw-blk-id="${esc(blk.id)}" data-kbw-autosize="1" placeholder="Содержимое спойлера...">${esc(blk.body || '')}</textarea>`
                   : renderMarkdownBlock(blk.body)}
               </div>`
            : ''}
        </div>
      `;
    } else if (blk.type === 'divider') {
      inner = `<hr class="kbw-divider" />`;
    }

    return `
      <div class="kbw-block ${isEditing ? 'is-editing' : ''}" id="kb-blk-${esc(blk.id)}" data-kbw-blk-wrap="${esc(blk.id)}">
        ${toolbar}
        ${inner}
      </div>
    `;
  }

  // =========================================================================
  // Rendering: Center Notion Document Canvas
  // =========================================================================

  function renderMainHtml(kb, art) {
    if (!art) {
      const bAcc = getBranchAccess();
      const canCreate = bAcc === 'edit' || getActiveRoleId() === 'owner';
      return `
        <section class="kbw-main">
          <div class="kbw-topbar">
            <div class="kbw-topbar-left">
              ${ui.sidebarCollapsed ? `<button type="button" class="kbw-icon-btn" data-kbw-action="toggle-sidebar" title="Показать навигацию">${icon('list', 14)}</button>` : ''}
              <span class="kbw-crumb-current">База знаний</span>
            </div>
          </div>
          <div class="kbw-access-denied">
            <div class="kbw-access-denied-icon">${icon('book', 20)}</div>
            <h3>Выберите или создайте страницу</h3>
            <p>Организуйте плагины, механики, крафты, ивенты и гайды в виде структурированной Википедии.</p>
            ${canCreate ? `<button type="button" class="kbw-btn is-primary" data-kbw-action="open-new-page">+ Создать первую страницу</button>` : ''}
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
          ${ui.sidebarCollapsed ? `<button type="button" class="kbw-icon-btn" data-kbw-action="toggle-sidebar" title="Показать навигацию">${icon('list', 14)}</button>` : ''}
          <div class="kbw-breadcrumbs">
            ${cat ? `<button type="button" class="kbw-crumb-btn" data-kbw-action="reveal-cat" data-kbw-cat-id="${esc(cat.id)}">${esc(cat.name)}</button><span class="kbw-crumb-sep">/</span>` : ''}
            ${crumbs.slice(0, -1).map((c) => `<button type="button" class="kbw-crumb-btn" data-kbw-action="select-page" data-kbw-page-id="${esc(c.id)}">${esc(c.title)}</button><span class="kbw-crumb-sep">/</span>`).join('')}
            <span class="kbw-crumb-current" data-kbw-crumb-title="${esc(art.id)}">${esc(art.title)}</span>
          </div>
        </div>

        <div class="kbw-topbar-right">
          ${
            effAccess !== 'none'
              ? `<div class="kbw-mode-seg" role="group" aria-label="Режим страницы">
                   <button type="button" class="${!isEditing ? 'is-active' : ''}" data-kbw-action="set-mode" data-kbw-val="read">Чтение</button>
                   <button type="button" class="${isEditing ? 'is-active' : ''}" data-kbw-action="set-mode" data-kbw-val="edit" ${canEditDoc ? '' : 'disabled title="Ваша роль не может редактировать эту страницу"'}>Редакт.</button>
                 </div>`
              : ''
          }
          <button type="button" class="kbw-ai-pill is-${aiPolicy}" data-kbw-action="open-inspector-tab" data-kbw-val="access" title="Политика доступа для ИИ-агента">
            <span>${aiMeta.symbol}</span><span class="kbw-hide-sm">${esc(aiMeta.short)}</span>
          </button>
          ${
            isEditing && window.LaconioSSOTCore
              ? `<div style="position:relative">
                   <button type="button" class="kbw-btn is-sm ${ui.ssotPickerOpen ? 'is-primary' : ''}" data-kbw-action="toggle-ssot-picker" title="Вставить живую переменную SSOT {{obj.field}}">
                     <span class="mono">{x}</span><span class="kbw-hide-sm"> SSOT</span>
                   </button>
                   ${
                     ui.ssotPickerOpen
                       ? `<div class="kbw-popover kbw-ssot-picker" style="right:0;top:32px">
                            <input type="search" class="kbw-input" style="height:28px;font-size:12px;margin-bottom:6px" data-kbw-ssot-picker-search="1" value="${esc(ui.ssotPickerQuery)}" placeholder="Поиск переменной..." autocomplete="off" />
                            <div class="kbw-ssot-picker-list">
                              ${window.LaconioSSOTCore.listAllVariables(ui.ctx.server)
                                .filter((v) => {
                                  const q = (ui.ssotPickerQuery || '').trim().toLowerCase();
                                  if (!q) return true;
                                  return (v.token + ' ' + v.objectName + ' ' + v.fieldLabel).toLowerCase().includes(q);
                                })
                                .slice(0, 40)
                                .map((v) => `<button type="button" class="kbw-ssot-pick-item" data-kbw-insert-ssot="${esc(v.token)}">
                                  <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><strong class="mono">${esc(v.objectKey + '.' + v.fieldKey)}</strong> <span style="color:var(--text-muted)">${esc(v.fieldLabel)}</span></span>
                                  <span class="kbw-ssot-pick-val">${esc(v.formatted)}</span>
                                </button>`).join('')}
                            </div>
                          </div>`
                       : ''
                   }
                 </div>`
              : ''
          }
          <button type="button" class="kbw-icon-btn" data-kbw-action="open-inspector-tab" data-kbw-val="access" title="Права доступа по ролям">
            ${icon('shield', 14)}
          </button>
          <button type="button" class="kbw-btn is-ghost is-sm" data-kbw-action="open-inspector-tab" data-kbw-val="comments" title="Комментарии">
            ${icon('message', 13)}<span>${openCommentsCount || (art.comments || []).length}</span>
          </button>
          <button type="button" class="kbw-icon-btn ${art.favorite ? 'is-fav' : ''}" data-kbw-action="toggle-fav" title="${art.favorite ? 'Убрать из избранного' : 'В избранное'}">
            ${art.favorite ? '★' : '☆'}
          </button>
          <div style="position:relative">
            <button type="button" class="kbw-icon-btn" data-kbw-action="toggle-more-menu" title="Действия со страницей">•••</button>
            ${
              ui.moreMenuOpen
                ? `<div class="kbw-popover" style="right:0;top:32px">
                     ${canEditDoc ? `<button type="button" class="kbw-pop-item" data-kbw-action="new-subpage" data-kbw-page-id="${esc(art.id)}">+ Добавить подстраницу</button>` : ''}
                     ${canEditDoc ? `<button type="button" class="kbw-pop-item" data-kbw-action="duplicate-page">⧉ Дублировать страницу</button>` : ''}
                     <button type="button" class="kbw-pop-item" data-kbw-action="export-md">↓ Экспорт в Markdown (.md)</button>
                     <button type="button" class="kbw-pop-item" data-kbw-action="share-chat">${icon('message', 13)} Поделиться в чат команды</button>
                     <button type="button" class="kbw-pop-item" data-kbw-action="open-graph">${icon('network', 13)} Показать в Карте связей</button>
                     ${canEditDoc ? `<div class="kbw-pop-sep"></div><button type="button" class="kbw-pop-item is-danger" data-kbw-action="ask-delete-page">× Удалить страницу</button>` : ''}
                   </div>`
                : ''
            }
          </div>
          <button type="button" class="kbw-icon-btn ${!ui.inspectorCollapsed ? 'is-active' : ''}" data-kbw-action="toggle-inspector" title="Инспектор (Оглавление / Доступ / Комментарии)">${icon('layers', 14)}</button>
        </div>
      </div>
    `;

    // RBAC Denied Gate
    if (effAccess === 'none') {
      const roleObj = roles.find((r) => r.id === roleId);
      const nextAccessible = getOrderedAccessibleArticles(kb)[0];
      return `
        <section class="kbw-main">
          ${topbar}
          <div class="kbw-access-denied">
            <div class="kbw-access-denied-icon">${icon('lock', 20)}</div>
            <h3>Нет доступа к странице</h3>
            <p>Страница <strong>«${esc(art.title)}»</strong> закрыта для роли <strong>«${esc(roleObj ? roleObj.name : roleId)}»</strong>. Переключите роль или выберите доступный документ.</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:4px">
              <button type="button" class="kbw-btn is-primary" data-kbw-action="switch-owner">Роль «Владелец»</button>
              ${nextAccessible ? `<button type="button" class="kbw-btn" data-kbw-action="select-page" data-kbw-page-id="${esc(nextAccessible.id)}">Открыть доступную</button>` : ''}
            </div>
          </div>
        </section>
      `;
    }

    // Allowed parent options (prevent cycles)
    const desc = getDescendantIds(art.id, kb.articles);
    const parentCandidates = kb.articles.filter((a) => a.categoryId === art.categoryId && a.id !== art.id && !desc.has(a.id));

    // Role chips preview
    const roleChipsHtml = roles.slice(0, 5).map((r) => {
      const p = getEffectiveArticleAccess(art, r.id, roles, 'edit', cat);
      return `<span class="kbw-role-chip" title="${esc(r.name)}: ${esc(ACCESS_LABELS[p])}"><span class="kbw-dot" style="background:${esc(r.color || '#8a8f9c')}"></span>${esc(r.name)}: ${esc(ACCESS_SHORT[p])}</span>`;
    }).join('');

    // Subpages strip
    const subpages = kb.articles
      .filter((x) => x.parentId === art.id)
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .filter((x) => getEffectiveArticleAccess(x, roleId, roles, bAcc, cat) !== 'none');

    const subpagesHtml = subpages.length || isEditing
      ? `<section class="kbw-subpages-section">
           <div class="kbw-sec-head" style="margin-bottom:0">
             <h3 class="kbw-sec-title">Подстраницы (${subpages.length})</h3>
             ${canEditDoc ? `<button type="button" class="kbw-btn is-sm" data-kbw-action="new-subpage" data-kbw-page-id="${esc(art.id)}">+ Подстраница</button>` : ''}
           </div>
           ${subpages.length
             ? `<div class="kbw-subpages-grid">
                  ${subpages.map((sp) => `
                    <button type="button" class="kbw-subpage-card" data-kbw-action="select-page" data-kbw-page-id="${esc(sp.id)}">
                      <span style="display:inline-flex;color:var(--text-secondary)">${renderPageIconHtml(sp, 15)}</span>
                      <div style="min-width:0;flex:1">
                        <div style="font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(sp.title)}</div>
                        <div style="font-size:12px;color:var(--text-muted)">${esc(getStatusMeta(sp.status).label)} · ${esc(sp.updatedAt || '')}</div>
                      </div>
                    </button>
                  `).join('')}
                </div>`
             : `<div style="font-size:12.5px;color:var(--text-muted)">Пока нет вложенных подстраниц.</div>`}
         </section>`
      : '';

    // AI Context Links
    const srv = ui.ctx && ui.ctx.server;
    const aiLinksHtml = (art.aiContextLinks && art.aiContextLinks.length) || isEditing
      ? `<section class="kbw-footer-sec">
           <div class="cu-ai-callout">
             <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
               <div class="cu-ai-callout-title" style="margin:0"><span class="cu-sparkle-grad">✦</span> Контекст и связи для ИИ-агентов</div>
               ${isEditing ? `<button type="button" class="kbw-btn is-sm" data-kbw-action="toggle-add-link">+ Добавить связь</button>` : ''}
             </div>
             ${ui.addLinkOpen && isEditing
               ? `<div style="display:flex;flex-direction:column;gap:6px;padding:9px;border:1px solid var(--border-card);border-radius:8px;background:var(--bg-card)">
                    <div class="kbw-field-row">
                      <input type="text" class="kbw-input" id="kbw-new-link-feature" placeholder="Будущая фича / тема" />
                      <input type="text" class="kbw-input" id="kbw-new-link-rel" placeholder="Связь (напр. Переиспользование)" />
                    </div>
                    <select class="kbw-select" id="kbw-new-link-target">
                      ${kb.articles.map((a) => `<option value="${esc(a.id)}">${esc(a.title)}</option>`).join('')}
                    </select>
                    <textarea class="kbw-textarea" id="kbw-new-link-hint" style="min-height:48px" placeholder="Подсказка для ИИ-агента..."></textarea>
                    <div style="display:flex;gap:6px;justify-content:flex-end">
                      <button type="button" class="kbw-btn is-sm" data-kbw-action="toggle-add-link">Отмена</button>
                      <button type="button" class="kbw-btn is-primary is-sm" data-kbw-action="save-new-link">Сохранить связь</button>
                    </div>
                  </div>`
               : ''}
             ${(art.aiContextLinks || []).map((lnk, lIdx) => {
               const targetArt = kb.articles.find((a) => a.id === lnk.targetArticleId);
               const isSelf = lnk.targetArticleId === art.id;
               const scenMatch = srv && Array.isArray(srv.agentDemoScenarios)
                 ? srv.agentDemoScenarios.find((s) =>
                     (lnk.futureFeature || '').toLowerCase().includes('пушка') ? s.id === 'sc-cannon-design'
                       : (lnk.futureFeature || '').toLowerCase().includes('алкоголь') ? s.id === 'sc-alcohol-cooking'
                         : false
                   )
                 : null;
               return `
                 <div class="ai-link-row">
                   <div>
                     <div style="font-size:13px;font-weight:600;color:var(--text-primary)">${esc(lnk.futureFeature)} <span style="color:var(--text-muted);font-weight:500">→ ${esc(lnk.relation)}</span></div>
                     <div style="font-size:12.5px;color:var(--text-secondary)">${esc(lnk.hint)}</div>
                   </div>
                   <div style="display:flex;gap:6px;flex-shrink:0;align-items:center">
                     ${scenMatch ? `<button type="button" class="kbw-btn is-primary is-sm" data-run-scenario="${esc(scenMatch.id)}">Спросить ИИ</button>` : ''}
                     ${targetArt && !isSelf ? `<button type="button" class="kbw-btn is-sm" data-open-kb="${esc(targetArt.id)}">Открыть</button>` : ''}
                     ${isEditing ? `<button type="button" class="kbw-mini-act" data-kbw-action="del-link" data-kbw-idx="${lIdx}" title="Удалить связь">×</button>` : ''}
                   </div>
                 </div>
               `;
             }).join('')}
           </div>
         </section>`
      : '';

    // Git history footer
    const historyHtml = art.autoUpdateHistory && art.autoUpdateHistory.length
      ? `<section class="kbw-footer-sec">
           <div class="kbw-sec-head" style="margin-bottom:0;cursor:pointer" data-kbw-action="toggle-history">
             <h3 class="kbw-sec-title" style="display:flex;align-items:center;gap:6px">
               <span style="display:inline-flex;transform:rotate(${ui.historyOpen ? '90deg' : '0deg'});transition:transform 0.14s">${icon('chevron-right', 12)}</span>
               Авто-синхронизация из Git (${art.autoUpdateHistory.length})
             </h3>
             <span class="mono" style="font-size:12px;color:var(--text-muted)">${esc(art.repoPath || '')}</span>
           </div>
           ${ui.historyOpen
             ? `<div>${art.autoUpdateHistory.map((entry) => `
                  <div class="auto-update-entry ${entry._isNew ? 'is-new' : ''}">
                    <span class="commit-pill">#${esc(entry.commit)}</span>
                    <span class="model-badge ${getModelBadgeClass(entry.agentModel)}">${esc(entry.agentModel)}</span>
                    <span style="flex:1;color:var(--text-secondary)">${esc(entry.summary)}</span>
                    <span style="font-size:12px;color:var(--text-muted);white-space:nowrap">${esc(entry.date)}</span>
                  </div>
                `).join('')}</div>`
             : ''}
         </section>`
      : '';

    // Prev / Next reading order
    const ordered = getOrderedAccessibleArticles(kb);
    const curIdx = ordered.findIndex((a) => a.id === art.id);
    const prevArt = curIdx > 0 ? ordered[curIdx - 1] : null;
    const nextArt = curIdx >= 0 && curIdx < ordered.length - 1 ? ordered[curIdx + 1] : null;

    const prevNextHtml = prevArt || nextArt
      ? `<nav class="kbw-prev-next" aria-label="Навигация по страницам">
           ${prevArt
             ? `<button type="button" class="kbw-pn-card" data-kbw-action="select-page" data-kbw-page-id="${esc(prevArt.id)}">
                  <span class="kbw-pn-dir">← Предыдущая</span>
                  <span class="kbw-pn-title">${esc(prevArt.title)}</span>
                </button>`
             : `<div></div>`}
           ${nextArt
             ? `<button type="button" class="kbw-pn-card is-next" data-kbw-action="select-page" data-kbw-page-id="${esc(nextArt.id)}">
                  <span class="kbw-pn-dir">Следующая →</span>
                  <span class="kbw-pn-title">${esc(nextArt.title)}</span>
                </button>`
             : `<div></div>`}
         </nav>`
      : '';

    return `
      <section class="kbw-main">
        ${topbar}
        <div class="kbw-page-scroll">
          <article class="kbw-page">
            ${
              art.cover
                ? `<div class="kbw-cover kbw-cover-${esc(art.cover)}">
                     ${isEditing
                       ? `<div class="kbw-cover-actions">
                            <button type="button" class="kbw-btn is-sm" data-kbw-action="cycle-cover">Сменить обложку</button>
                            <button type="button" class="kbw-btn is-sm" data-kbw-action="remove-cover">Убрать</button>
                          </div>`
                       : ''}
                   </div>`
                : ''
            }

            ${
              !canEditDoc
                ? `<div class="kbw-readonly-banner">
                     <span>${icon('eye', 13)} Режим: <strong>${esc(ACCESS_LABELS[effAccess])}</strong>${effAccess === 'comment' ? ' — вы можете читать и оставлять комментарии.' : ' — документ доступен только для чтения.'}</span>
                     <button type="button" class="kbw-btn is-sm" data-kbw-action="open-inspector-tab" data-kbw-val="access">Права доступа</button>
                   </div>`
                : ''
            }

            <header class="kbw-doc-header">
              <div class="kbw-doc-top-row">
                <div style="position:relative">
                  <button type="button" class="kbw-doc-icon-btn" ${isEditing ? 'data-kbw-action="toggle-icon-picker"' : 'disabled'} title="${isEditing ? 'Сменить иконку' : ''}">${renderPageIconHtml(art, 18)}</button>
                  ${
                    ui.iconPickerOpen && isEditing
                      ? `<div class="kbw-popover" style="left:0;top:46px;width:230px">
                           <div style="font-size:12px;color:var(--text-muted);padding:2px 6px">Эмодзи</div>
                           <div class="kbw-icon-picker-grid">
                             ${PAGE_EMOJI_PICKS.map((em) => `<button type="button" class="kbw-icon-pick-btn" data-kbw-action="set-page-icon" data-kbw-val="${esc(em)}">${em}</button>`).join('')}
                           </div>
                           <div class="kbw-pop-sep"></div>
                           <div style="font-size:12px;color:var(--text-muted);padding:2px 6px">Иконки</div>
                           <div class="kbw-icon-picker-grid">
                             ${CATEGORY_ICONS.slice(0, 12).map((ic) => `<button type="button" class="kbw-icon-pick-btn" data-kbw-action="set-page-icon" data-kbw-val="${ic}">${icon(ic, 15)}</button>`).join('')}
                           </div>
                         </div>`
                      : ''
                  }
                </div>
                <div class="kbw-doc-header-meta">
                  <span class="kbw-badge"><span class="kbw-dot" style="background:${esc(stMeta.color)}"></span>${esc(stMeta.label)}</span>
                  <span class="kbw-badge"><span class="kbw-dot" style="background:${esc(prMeta.color)}"></span>${esc(prMeta.label)}</span>
                  <span class="kbw-badge">${esc(getDocTypeMeta(art.docType).label)}</span>
                  ${isEditing && !art.cover ? `<button type="button" class="kbw-btn is-sm is-ghost" data-kbw-action="cycle-cover">+ Обложка</button>` : ''}
                </div>
              </div>
              ${
                isEditing
                  ? `<textarea rows="1" class="kbw-doc-title-input" data-kbw-doc-field="title" data-kbw-autosize="1" placeholder="Название документа...">${esc(art.title || '')}</textarea>
                     <textarea rows="1" class="kbw-doc-summary-input" data-kbw-doc-field="summary" data-kbw-autosize="1" placeholder="Краткое описание или суть страницы...">${esc(art.summary || '')}</textarea>`
                  : `<h1 class="kbw-doc-title-view">${esc(art.title || 'Без названия')}</h1>
                     ${art.summary ? `<p class="kbw-doc-summary-view">${renderInlineMd(art.summary)}</p>` : ''}`
              }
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
                  <button type="button" class="kbw-btn is-sm" data-kbw-action="open-inspector-tab" data-kbw-val="ssot">Открыть ревью</button>
                  <button type="button" class="kbw-btn is-sm" data-kbw-action="ssot-resolve-rev" data-kbw-rev-id="${esc(pendRevs[0].id)}">✓ Актуально</button>
                </div>
              </div>`;
            })()}

            <section class="kbw-props-card ${ui.propsCollapsed ? 'is-collapsed' : ''}">
              <div class="kbw-props-head" data-kbw-action="toggle-props">
                <span>Свойства документа</span>
                <span style="display:inline-flex;align-items:center;gap:6px;font-weight:500">
                  <span>Обновлено: ${esc(art.updatedAt || '—')} · ${esc(art.updatedBy || 'Команда')}</span>
                  ${icon(ui.propsCollapsed ? 'chevron-right' : 'chevron', 12)}
                </span>
              </div>
              <div class="kbw-props-grid">
                <div class="kbw-prop-label">Статус</div>
                <div class="kbw-prop-value">
                  <span class="kbw-dot" style="background:${esc(stMeta.color)}"></span>
                  <select class="kbw-prop-select" data-kbw-prop="status" ${canEditDoc ? '' : 'disabled'}>
                    ${STATUS_OPTIONS.map((s) => `<option value="${s.id}" ${art.status === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
                  </select>
                </div>

                <div class="kbw-prop-label">Приоритет</div>
                <div class="kbw-prop-value">
                  <span class="kbw-dot" style="background:${esc(prMeta.color)}"></span>
                  <select class="kbw-prop-select" data-kbw-prop="priority" ${canEditDoc ? '' : 'disabled'}>
                    ${PRIORITY_OPTIONS.map((p) => `<option value="${p.id}" ${art.priority === p.id ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}
                  </select>
                </div>

                <div class="kbw-prop-label">Категория</div>
                <div class="kbw-prop-value">
                  <select class="kbw-prop-select" data-kbw-prop="categoryId" ${canEditDoc ? '' : 'disabled'}>
                    ${cats.map((c) => `<option value="${esc(c.id)}" ${art.categoryId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                  </select>
                </div>

                <div class="kbw-prop-label">Родительская стр.</div>
                <div class="kbw-prop-value">
                  <select class="kbw-prop-select" data-kbw-prop="parentId" ${canEditDoc ? '' : 'disabled'}>
                    <option value="">Корень категории</option>
                    ${parentCandidates.map((p) => `<option value="${esc(p.id)}" ${art.parentId === p.id ? 'selected' : ''}>${esc(p.title)}</option>`).join('')}
                  </select>
                </div>

                <div class="kbw-prop-label">Тип документа</div>
                <div class="kbw-prop-value">
                  <select class="kbw-prop-select" data-kbw-prop="docType" ${canEditDoc ? '' : 'disabled'}>
                    ${DOC_TYPES.map((t) => `<option value="${t.id}" ${art.docType === t.id ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}
                  </select>
                </div>

                <div class="kbw-prop-label">Доступ для ИИ</div>
                <div class="kbw-prop-value" style="gap:8px">
                  <div class="kbw-ai-seg">
                    ${AI_POLICIES.map((p) => `<button type="button" class="${aiPolicy === p.id ? 'is-active is-' + p.id : ''}" data-kbw-action="set-ai-policy" data-kbw-val="${p.id}" ${canEditDoc ? '' : 'disabled'}>${p.symbol} ${esc(p.id === 'allow' ? 'Полный' : p.id === 'summary' ? 'Сводка' : 'Запрет')}</button>`).join('')}
                  </div>
                  ${isEditing
                    ? `<input type="text" class="kbw-prop-input" data-kbw-doc-field="aiNote" value="${esc(art.aiNote || '')}" placeholder="Подсказка для ИИ..." />`
                    : art.aiNote ? `<span style="font-size:12px;color:var(--text-muted)">${esc(art.aiNote)}</span>` : ''}
                </div>

                <div class="kbw-prop-label">Права ролей</div>
                <div class="kbw-prop-value">
                  ${roleChipsHtml}
                  <button type="button" class="kbw-btn is-sm is-ghost" data-kbw-action="open-inspector-tab" data-kbw-val="access">Настроить →</button>
                </div>

                <div class="kbw-prop-label">Теги</div>
                <div class="kbw-prop-value">
                  ${(art.tags || []).map((tg, i) => `
                    <span class="kbw-tag-chip">${esc(tg)}${canEditDoc ? `<button type="button" data-kbw-action="rm-tag" data-kbw-idx="${i}" title="Удалить тег">×</button>` : ''}</span>
                  `).join('')}
                  ${canEditDoc ? `<input type="text" class="kbw-tag-add-input" data-kbw-tag-input="1" value="${esc(ui.tagDraft)}" placeholder="+ тег (Enter)" />` : ''}
                </div>

                <div class="kbw-prop-label">Git / Файл</div>
                <div class="kbw-prop-value">
                  ${isEditing
                    ? `<input type="text" class="kbw-prop-input mono" style="font-size:12px" data-kbw-doc-field="repoPath" value="${esc(art.repoPath || '')}" placeholder="plugins/.../config.yml" />
                       <label class="kbw-locked-row" style="white-space:nowrap">
                         <input type="checkbox" data-kbw-doc-check="autoSync" ${art.autoSync ? 'checked' : ''} />
                         <span>Авто-синк</span>
                       </label>`
                    : `<span class="mono" style="font-size:12px;color:var(--text-secondary)">${esc(art.repoPath || 'Не привязан')}</span>${art.autoSync ? `<span class="kbw-badge is-allow">Авто-синк</span>` : ''}`}
                </div>
              </div>
            </section>

            <section class="kbw-blocks">
              ${(art.blocks || []).map((blk, idx, arr) => renderBlockHtml(blk, idx, arr.length, art, isEditing)).join('')}
            </section>

            ${
              isEditing
                ? `<div class="kbw-add-block-wrap">
                     <button type="button" class="kbw-btn is-primary" data-kbw-action="toggle-palette">+ Добавить блок</button>
                     <span style="font-size:12px;color:var(--text-muted)">Заголовки, таблицы, рецепты, YAML-конфиг, выноски и чек-листы</span>
                     ${
                       ui.paletteOpen
                         ? `<div class="kbw-block-palette">
                              ${BLOCK_PALETTE_GROUPS.map((g) => `
                                <div>
                                  <div class="kbw-palette-group-title">${esc(g.title)}</div>
                                  <div class="kbw-palette-grid">
                                    ${g.items.map((it) => `
                                      <button type="button" class="kbw-palette-item" data-kbw-action="add-block" data-kbw-val="${it.type}">
                                        <span class="kbw-palette-short">${esc(it.short)}</span>
                                        <span>${esc(it.label)}</span>
                                      </button>
                                    `).join('')}
                                  </div>
                                </div>
                              `).join('')}
                            </div>`
                         : ''
                     }
                   </div>`
                : ''
            }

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
  // Rendering: Right Inspector (Outline / Access & AI / Comments)
  // =========================================================================

  function renderInspectorHtml(kb, art) {
    if (!art) {
      return `<aside class="kbw-inspector"><div class="kbw-inspector-body"><div class="kbw-empty-tree">Нет активной страницы</div></div></aside>`;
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

    let bodyHtml = '';

    if (ui.inspectorTab === 'ssot' && ssotCore && ssotSrv) {
      const reg = ssotCore.ensureRegistry(ssotSrv);
      const scan = ssotCore.scanKbReferences(ssotSrv);
      const pageTokens = scan.byArticleId[art.id] || [];
      const linkedObjs = (reg.relations || [])
        .filter((r) => r.targetType === 'kb' && r.targetId === art.id)
        .map((r) => ({ rel: r, obj: ssotCore.findObjectByIdOrKey(reg, r.sourceId) }))
        .filter((x) => x.obj);

      bodyHtml = `
        ${ssotPendingRevs.length
          ? `<div class="kbw-insp-section">
               <div class="kbw-insp-title" style="color:var(--cu-amber-text)">Требует ревью (${ssotPendingRevs.length})</div>
               ${ssotPendingRevs.map((r) => `
                 <div class="kbw-summary-card" style="border-left:3px solid var(--cu-amber);gap:6px;display:flex;flex-direction:column">
                   <div style="font-size:12.5px;font-weight:600">${esc(r.sourceObjectName)}</div>
                   <div class="mono" style="font-size:12px;color:var(--text-secondary)">${esc(r.summary)}</div>
                   <div style="display:flex;gap:5px;flex-wrap:wrap">
                     <button type="button" class="kbw-btn is-primary is-sm" data-kbw-action="ssot-ai-review-art" data-kbw-rev-id="${esc(r.id)}">✦ ИИ</button>
                     <button type="button" class="kbw-btn is-sm" data-kbw-action="ssot-resolve-rev" data-kbw-rev-id="${esc(r.id)}">✓ Актуально</button>
                   </div>
                 </div>
               `).join('')}
             </div>`
          : ''}
        <div class="kbw-insp-section">
          <div class="kbw-insp-title">Живые переменные на странице (${pageTokens.length})</div>
          ${pageTokens.length
            ? `<div style="display:flex;flex-direction:column;gap:5px">
                 ${pageTokens.map((tk) => {
                   const res = ssotCore.resolveToken(ssotSrv, tk.objectKey, tk.fieldKey);
                   return `<button type="button" class="kbw-ssot-insp-row" ${res.found ? `data-kbw-open-ssot="${esc(res.object.id)}"` : 'disabled'}>
                     <span class="mono" style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(tk.objectKey + '.' + tk.fieldKey)}</span>
                     <span class="kbw-ssot-pick-val">${res.found ? esc(res.formatted) : 'нет'}</span>
                   </button>`;
                 }).join('')}
               </div>`
            : `<div style="font-size:12.5px;color:var(--text-muted)">На этой странице пока нет токенов {{объект.поле}}. В режиме редактирования нажмите «{x} SSOT».</div>`}
        </div>
        <div class="kbw-insp-section">
          <div class="kbw-insp-title">Связанные объекты SSOT (${linkedObjs.length})</div>
          ${linkedObjs.length
            ? `<div style="display:flex;flex-direction:column;gap:5px">
                 ${linkedObjs.map(({ rel, obj }) => `
                   <button type="button" class="kbw-ssot-insp-row" data-kbw-open-ssot="${esc(obj.id)}">
                     <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><strong>${esc(obj.name)}</strong><br /><span style="font-size:12px;color:var(--text-muted)">${esc(rel.label)}</span></span>
                     <span class="mono" style="font-size:12px;color:var(--text-muted)">v${obj.version || 1}</span>
                   </button>
                 `).join('')}
               </div>`
            : `<div style="font-size:12.5px;color:var(--text-muted)">Нет смысловых связей с объектами SSOT.</div>`}
          <button type="button" class="kbw-btn is-sm" style="margin-top:6px;width:100%" data-kbw-action="open-ssot-hub">Открыть Реестр SSOT →</button>
        </div>
      `;
    } else if (ui.inspectorTab === 'outline') {
      const tocItems = (art.blocks || []).filter((b) =>
        b.type === 'heading' ||
        (b.title && ['recipes', 'table', 'cards_grid', 'event_meta', 'timeline', 'pain_points', 'checklist'].includes(b.type))
      );
      bodyHtml = `
        <div class="kbw-insp-section">
          <div class="kbw-insp-title">На этой странице</div>
          ${tocItems.length
            ? `<div class="kbw-toc-list">
                 ${tocItems.map((b) => `
                   <button type="button" class="kbw-toc-link ${b.level === 3 ? 'is-sub' : ''}" data-kbw-action="jump-blk" data-kbw-blk-id="${esc(b.id)}">${esc(b.type === 'heading' ? b.text || 'Раздел' : b.title)}</button>
                 `).join('')}
               </div>`
            : `<div style="font-size:12.5px;color:var(--text-muted)">Добавьте заголовки, чтобы здесь появилось оглавление.</div>`}
        </div>
        <div class="kbw-insp-section">
          <div class="kbw-insp-title">Сводка</div>
          <div class="kbw-summary-card">
            <div class="kbw-kv-row"><span class="kbw-kv-k">Статус</span><span class="kbw-kv-v">${esc(getStatusMeta(art.status).label)}</span></div>
            <div class="kbw-kv-row"><span class="kbw-kv-k">Приоритет</span><span class="kbw-kv-v">${esc(getPriorityMeta(art.priority).label)}</span></div>
            <div class="kbw-kv-row"><span class="kbw-kv-k">Политика ИИ</span><span class="kbw-kv-v">${esc(getAiMeta(aiPolicy).short)}</span></div>
            <div class="kbw-kv-row"><span class="kbw-kv-k">Ваш доступ</span><span class="kbw-kv-v">${esc(ACCESS_LABELS[effAccess])}</span></div>
            <div class="kbw-kv-row"><span class="kbw-kv-k">Блоков</span><span class="kbw-kv-v">${(art.blocks || []).length}</span></div>
            <div class="kbw-kv-row"><span class="kbw-kv-k">Обновлено</span><span class="kbw-kv-v">${esc(art.updatedAt || '—')}</span></div>
          </div>
        </div>
      `;
    } else if (ui.inspectorTab === 'access') {
      bodyHtml = `
        <div class="kbw-insp-section">
          <div class="kbw-insp-title">Доступ для нейросети (ИИ)</div>
          <div class="kbw-ai-radio-list">
            ${AI_POLICIES.map((p) => `
              <button type="button" class="kbw-ai-radio ${aiPolicy === p.id ? 'is-active is-' + p.id : ''}" data-kbw-action="set-ai-policy" data-kbw-val="${p.id}" ${canEditDoc ? '' : 'disabled'}>
                <span style="font-size:15px;line-height:1.2">${p.symbol}</span>
                <div style="min-width:0">
                  <div class="kbw-ai-radio-title">${esc(p.label)}</div>
                  <div class="kbw-ai-radio-desc">${esc(p.desc)}</div>
                </div>
              </button>
            `).join('')}
          </div>
          <div class="kbw-field" style="margin-top:4px">
            <label for="kbw-insp-ainote">Примечание / инструкция для ИИ</label>
            <textarea id="kbw-insp-ainote" class="kbw-textarea" style="min-height:58px;font-size:12.5px" data-kbw-doc-field="aiNote" ${canEditDoc ? '' : 'disabled'} placeholder="Например: Не менять лимиты TPS без теста на staging...">${esc(art.aiNote || '')}</textarea>
          </div>
        </div>

        <div class="kbw-insp-section">
          <div class="kbw-insp-title">Права по ролям</div>
          ${bAcc !== 'edit' && roleId !== 'owner'
            ? `<div style="font-size:12px;color:var(--cu-amber-text);background:var(--cu-amber-soft);padding:7px 9px;border-radius:6px">Ветка «База знаний» ограничивает вашу роль уровнем «${esc(ACCESS_LABELS[bAcc])}».</div>`
            : ''}
          <div class="kbw-role-matrix">
            ${roles.map((r) => {
              const isOwnerRole = r.isOwner || r.id === 'owner';
              const val = isOwnerRole ? 'edit' : ((art.permissions && art.permissions[r.id]) || (cat && cat.defaultPermissions && cat.defaultPermissions[r.id]) || r.defaultWorkspaceAccess || 'view');
              return `
                <div class="kbw-role-row">
                  <div class="kbw-role-info">
                    <span class="kbw-dot" style="background:${esc(r.color || '#8a8f9c')}"></span>
                    <span class="kbw-role-name" title="${esc(r.name)}">${esc(r.name)}</span>
                  </div>
                  <select class="kbw-role-select" data-kbw-role-perm="${esc(r.id)}" ${!canEditDoc || isOwnerRole ? 'disabled' : ''}>
                    <option value="edit" ${val === 'edit' ? 'selected' : ''}>Редактирование</option>
                    <option value="comment" ${val === 'comment' ? 'selected' : ''}>Комментирование</option>
                    <option value="view" ${val === 'view' ? 'selected' : ''}>Просмотр</option>
                    <option value="none" ${val === 'none' ? 'selected' : ''}>Нет доступа</option>
                  </select>
                </div>
              `;
            }).join('')}
          </div>
          ${
            canEditDoc
              ? `<div class="kbw-preset-grid">
                   <button type="button" class="kbw-btn is-sm" data-kbw-action="perm-preset" data-kbw-val="all-view">Всем чтение</button>
                   <button type="button" class="kbw-btn is-sm" data-kbw-action="perm-preset" data-kbw-val="dev-only">Только девы</button>
                   <button type="button" class="kbw-btn is-sm" data-kbw-action="perm-preset" data-kbw-val="private">Приватный</button>
                   <button type="button" class="kbw-btn is-sm" data-kbw-action="perm-preset" data-kbw-val="from-cat">Как в разделе</button>
                 </div>`
              : ''
          }
          <div style="font-size:12px;color:var(--text-muted);line-height:1.45">Переключите роль в верхней панели Hub Laconio, чтобы проверить права вживую.</div>
        </div>
      `;
    } else {
      const visibleComments = ui.commentsFilter === 'open' ? comments.filter((c) => !c.resolved) : comments;
      const curUser = ui.ctx && ui.ctx.currentUser;
      bodyHtml = `
        <div class="kbw-insp-section">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
            <div class="kbw-insp-title">Обсуждение (${comments.length})</div>
            <div class="kbw-quick-pills">
              <button type="button" class="kbw-qpill ${ui.commentsFilter === 'all' ? 'is-active' : ''}" data-kbw-action="cmt-filter" data-kbw-val="all">Все</button>
              <button type="button" class="kbw-qpill ${ui.commentsFilter === 'open' ? 'is-active' : ''}" data-kbw-action="cmt-filter" data-kbw-val="open">Открытые (${openCount})</button>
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
              : `<div class="kbw-empty-tree" style="padding:12px 6px">Комментариев пока нет.</div>`}
          </div>

          ${
            canComment
              ? `<form class="kbw-comment-form" data-kbw-comment-form="1">
                   <textarea class="kbw-textarea" id="kbw-comment-input" style="min-height:66px;font-size:12.5px" placeholder="Оставить комментарий к странице..."></textarea>
                   <div style="display:flex;justify-content:flex-end">
                     <button type="submit" class="kbw-btn is-primary is-sm">Отправить</button>
                   </div>
                 </form>`
              : `<div style="font-size:12px;color:var(--text-muted);background:var(--bg-card);border:1px solid var(--border-card);border-radius:8px;padding:9px 10px">Ваша роль имеет права только на просмотр — комментирование ограничено.</div>`
          }
        </div>
      `;
    }

    return `
      <aside class="kbw-inspector" aria-label="Инспектор документа">
        <div class="kbw-insp-tabs" role="tablist">
          <button type="button" class="kbw-insp-tab ${ui.inspectorTab === 'outline' ? 'is-active' : ''}" data-kbw-action="open-inspector-tab" data-kbw-val="outline">План</button>
          <button type="button" class="kbw-insp-tab ${ui.inspectorTab === 'access' ? 'is-active' : ''}" data-kbw-action="open-inspector-tab" data-kbw-val="access">ИИ/Права</button>
          <button type="button" class="kbw-insp-tab ${ui.inspectorTab === 'ssot' ? 'is-active' : ''}" data-kbw-action="open-inspector-tab" data-kbw-val="ssot">SSOT${ssotPendingRevs.length ? ` (${ssotPendingRevs.length})` : ''}</button>
          <button type="button" class="kbw-insp-tab ${ui.inspectorTab === 'comments' ? 'is-active' : ''}" data-kbw-action="open-inspector-tab" data-kbw-val="comments">Комм.${openCount ? ` (${openCount})` : ''}</button>
        </div>
        <div class="kbw-inspector-body">
          ${bodyHtml}
        </div>
      </aside>
    `;
  }

  // =========================================================================
  // Rendering: Modals (New Page, Edit Category, Confirm Delete)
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
            <div class="kbw-modal-head">
              <h3>Новая страница в Базе знаний</h3>
              <button type="button" class="kbw-icon-btn" data-kbw-modal-close="1">×</button>
            </div>
            <div class="kbw-modal-body">
              <div class="kbw-field">
                <label>Шаблон документа</label>
                <div class="kbw-template-grid">
                  ${PAGE_TEMPLATES.map((tpl) => `
                    <button type="button" class="kbw-tpl-card ${m.templateId === tpl.id ? 'is-active' : ''}" data-kbw-action="modal-tpl" data-kbw-val="${tpl.id}">
                      <span class="kbw-tpl-title">${esc(tpl.title)}</span>
                      <span class="kbw-tpl-desc">${esc(tpl.desc)}</span>
                    </button>
                  `).join('')}
                </div>
              </div>
              <div class="kbw-field">
                <label for="kbw-np-title">Название страницы</label>
                <input type="text" class="kbw-input" id="kbw-np-title" value="${esc(m.title || '')}" placeholder="Например: Плагин ClansCore или Крафты брони Т3" autofocus />
              </div>
              <div class="kbw-field-row">
                <div class="kbw-field">
                  <label for="kbw-np-cat">Категория</label>
                  <select class="kbw-select" id="kbw-np-cat" data-kbw-modal-field="categoryId">
                    ${cats.map((c) => `<option value="${esc(c.id)}" ${c.id === targetCatId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                  </select>
                </div>
                <div class="kbw-field">
                  <label for="kbw-np-parent">Вложить в страницу</label>
                  <select class="kbw-select" id="kbw-np-parent">
                    <option value="">Корень категории</option>
                    ${parentOpts.map((p) => `<option value="${esc(p.id)}" ${p.id === m.parentId ? 'selected' : ''}>${esc(p.title)}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="kbw-field-row">
                <div class="kbw-field">
                  <label for="kbw-np-status">Статус</label>
                  <select class="kbw-select" id="kbw-np-status">
                    ${STATUS_OPTIONS.map((s) => `<option value="${s.id}" ${(m.status || 'draft') === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
                  </select>
                </div>
                <div class="kbw-field">
                  <label for="kbw-np-priority">Приоритет</label>
                  <select class="kbw-select" id="kbw-np-priority">
                    ${PRIORITY_OPTIONS.map((p) => `<option value="${p.id}" ${(m.priority || 'medium') === p.id ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="kbw-field">
                <label for="kbw-np-ai">Доступ для нейросети (ИИ)</label>
                <select class="kbw-select" id="kbw-np-ai">
                  ${AI_POLICIES.map((p) => `<option value="${p.id}" ${(m.aiAccess || 'allow') === p.id ? 'selected' : ''}>${p.symbol} ${esc(p.label)}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="kbw-modal-foot">
              <span style="font-size:12px;color:var(--text-muted)">Права ролей наследуются из категории</span>
              <div style="display:flex;gap:8px">
                <button type="button" class="kbw-btn" data-kbw-modal-close="1">Отмена</button>
                <button type="button" class="kbw-btn is-primary" data-kbw-action="modal-create-page">Создать страницу</button>
              </div>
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
            <div class="kbw-modal-head">
              <h3>${isEdit ? 'Настройка категории' : 'Новая категория'}</h3>
              <button type="button" class="kbw-icon-btn" data-kbw-modal-close="1">×</button>
            </div>
            <div class="kbw-modal-body">
              <div class="kbw-field">
                <label for="kbw-cat-name">Название раздела</label>
                <input type="text" class="kbw-input" id="kbw-cat-name" value="${esc(m.name || '')}" placeholder="Например: Плагины, Крафты, Экономика" autofocus />
              </div>
              <div class="kbw-field">
                <label for="kbw-cat-desc">Описание</label>
                <input type="text" class="kbw-input" id="kbw-cat-desc" value="${esc(m.description || '')}" placeholder="Что хранится в этой категории" />
              </div>
              <div class="kbw-field">
                <label>Иконка</label>
                <div class="kbw-icon-picker-grid" style="grid-template-columns:repeat(8,1fr);border:1px solid var(--border-hairline);border-radius:8px;background:var(--bg-subtle)">
                  ${CATEGORY_ICONS.map((ic) => `<button type="button" class="kbw-icon-pick-btn" style="${m.icon === ic ? 'background:var(--bg-card);border-color:var(--accent-primary)' : ''}" data-kbw-action="modal-cat-icon" data-kbw-val="${ic}">${icon(ic, 15)}</button>`).join('')}
                </div>
              </div>
              <div class="kbw-field">
                <label for="kbw-cat-ai">Политика ИИ по умолчанию</label>
                <select class="kbw-select" id="kbw-cat-ai">
                  ${AI_POLICIES.map((p) => `<option value="${p.id}" ${(m.defaultAiAccess || 'allow') === p.id ? 'selected' : ''}>${p.symbol} ${esc(p.label)}</option>`).join('')}
                </select>
              </div>
              <div class="kbw-field">
                <label>Права ролей по умолчанию для новых страниц</label>
                <div class="kbw-role-matrix">
                  ${roles.map((r) => {
                    const isOwnerRole = r.isOwner || r.id === 'owner';
                    const val = isOwnerRole ? 'edit' : (perms[r.id] || r.defaultWorkspaceAccess || 'view');
                    return `
                      <div class="kbw-role-row">
                        <div class="kbw-role-info">
                          <span class="kbw-dot" style="background:${esc(r.color || '#8a8f9c')}"></span>
                          <span class="kbw-role-name">${esc(r.name)}</span>
                        </div>
                        <select class="kbw-role-select" data-kbw-cat-perm="${esc(r.id)}" ${isOwnerRole ? 'disabled' : ''}>
                          <option value="edit" ${val === 'edit' ? 'selected' : ''}>Редактирование</option>
                          <option value="comment" ${val === 'comment' ? 'selected' : ''}>Комментирование</option>
                          <option value="view" ${val === 'view' ? 'selected' : ''}>Просмотр</option>
                          <option value="none" ${val === 'none' ? 'selected' : ''}>Нет доступа</option>
                        </select>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
              ${isEdit
                ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:8px;border-top:1px solid var(--border-hairline)">
                     <div style="display:flex;gap:6px">
                       <button type="button" class="kbw-btn is-sm" data-kbw-action="modal-cat-move" data-kbw-val="-1">↑ Выше</button>
                       <button type="button" class="kbw-btn is-sm" data-kbw-action="modal-cat-move" data-kbw-val="1">↓ Ниже</button>
                     </div>
                     ${otherCats.length
                       ? `<div style="display:flex;gap:6px;align-items:center">
                            <select class="kbw-select" style="height:26px;font-size:12px" id="kbw-del-cat-target">
                              ${otherCats.map((c) => `<option value="${esc(c.id)}">Перенести в: ${esc(c.name)}</option>`).join('')}
                            </select>
                            <button type="button" class="kbw-btn is-sm is-danger" data-kbw-action="modal-del-cat">Удалить</button>
                          </div>`
                       : ''}
                   </div>`
                : ''}
            </div>
            <div class="kbw-modal-foot">
              <div></div>
              <div style="display:flex;gap:8px">
                <button type="button" class="kbw-btn" data-kbw-modal-close="1">Отмена</button>
                <button type="button" class="kbw-btn is-primary" data-kbw-action="modal-save-cat">${isEdit ? 'Сохранить' : 'Создать раздел'}</button>
              </div>
            </div>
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
            <div class="kbw-modal-head">
              <h3>Удалить страницу?</h3>
              <button type="button" class="kbw-icon-btn" data-kbw-modal-close="1">×</button>
            </div>
            <div class="kbw-modal-body">
              <p style="margin:0;font-size:13.5px;color:var(--text-secondary);line-height:1.55">
                Страница <strong>«${esc(art ? art.title : '')}»</strong> будет удалена без возможности восстановления.
                ${kids.length ? `<br />Вложенные подстраницы (${kids.length}) будут перенесены на уровень выше.` : ''}
              </p>
            </div>
            <div class="kbw-modal-foot">
              <div></div>
              <div style="display:flex;gap:8px">
                <button type="button" class="kbw-btn" data-kbw-modal-close="1">Отмена</button>
                <button type="button" class="kbw-btn is-danger" data-kbw-action="confirm-delete-page">Удалить</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    return '';
  }

  // =========================================================================
  // Master Render & Event Wiring
  // =========================================================================

  function renderDom() {
    if (!ui.container || !ui.ctx) return;
    const kb = getKb();
    const st = ui.ctx.state;

    // Sync global search from topbar if user typed there
    if (ui.ctx.globalSearch != null && ui.ctx.globalSearch !== ui._lastGlobalSearch) {
      ui._lastGlobalSearch = ui.ctx.globalSearch;
      if (ui.ctx.globalSearch) ui.searchQuery = ui.ctx.globalSearch;
    }

    let activeArt = kb.articles.find((a) => a.id === st.activeKbArticleId) || null;
    if (!activeArt) {
      activeArt = getOrderedAccessibleArticles(kb)[0] || kb.articles[0] || null;
      if (activeArt) st.activeKbArticleId = activeArt.id;
    }

    // Preserve scroll positions across re-renders
    const prevScrollEl = ui.container.querySelector('.kbw-page-scroll');
    const prevScrollTop = prevScrollEl ? prevScrollEl.scrollTop : 0;
    const prevTreeEl = ui.container.querySelector('.kbw-sidebar-tree');
    const prevTreeTop = prevTreeEl ? prevTreeEl.scrollTop : 0;

    // Keep track of whether active page changed
    const pageChanged = ui._lastRenderedPageId !== (activeArt ? activeArt.id : null);
    ui._lastRenderedPageId = activeArt ? activeArt.id : null;

    const classes = ['kbw-shell'];
    if (ui.sidebarCollapsed) classes.push('sidebar-collapsed');
    if (ui.inspectorCollapsed) classes.push('inspector-collapsed');

    ui.container.innerHTML = `
      <div class="${classes.join(' ')}">
        ${renderSidebarHtml(kb, activeArt)}
        ${renderMainHtml(kb, activeArt)}
        ${renderInspectorHtml(kb, activeArt)}
        ${renderModalHtml(kb)}
      </div>
    `;

    ui.shellEl = ui.container.querySelector('.kbw-shell');
    bindShellEvents(ui.shellEl);

    // Autosize all visible textareas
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
      case 'heading': return { id, type: 'heading', level: 2, text: 'Новый раздел' };
      case 'text': return { id, type: 'text', body: '' };
      case 'callout': return { id, type: 'callout', tone: 'info', title: 'Примечание', body: '' };
      case 'recipes':
        return {
          id,
          type: 'recipes',
          title: 'Таблица рецептов',
          headers: ['Предмет', 'Станция', 'Ингредиенты', 'Время', 'Статус'],
          rows: [{ id: uid('rcp'), flagged: false, cells: ['', '', '', '', 'Черновик'] }]
        };
      case 'table':
        return {
          id,
          type: 'table',
          title: 'Таблица данных',
          headers: ['Параметр', 'Значение', 'Комментарий'],
          rows: [['', '', '']]
        };
      case 'cards_grid':
        return {
          id,
          type: 'cards_grid',
          title: 'Компоненты и модули',
          items: [{ name: 'Элемент', badge: 'Т1', sub: '', desc: '' }]
        };
      case 'event_meta':
        return {
          id,
          type: 'event_meta',
          title: 'Сводка ивента',
          data: { dates: '', playersCount: '', goal: '', outcome: '' }
        };
      case 'timeline':
        return {
          id,
          type: 'timeline',
          title: 'Хроника',
          items: [{ day: 'Этап 1', text: '' }]
        };
      case 'pain_points':
        return {
          id,
          type: 'pain_points',
          title: 'Проблемы и риски',
          items: [{ id: uid('pp'), severity: 'medium', title: 'Проблема', status: 'Открыто', context: '' }]
        };
      case 'checklist':
        return {
          id,
          type: 'checklist',
          title: 'Чек-лист',
          items: [{ id: uid('ci'), text: 'Первый пункт', done: false }]
        };
      case 'code':
        return { id, type: 'code', lang: 'yaml', title: 'config.yml', code: '' };
      case 'toggle':
        return { id, type: 'toggle', title: 'Спойлер / Подробности', body: '', _open: true };
      case 'divider':
        return { id, type: 'divider' };
      default:
        return { id, type: 'text', body: '' };
    }
  }

  function closePopovers() {
    ui.paletteOpen = false;
    ui.iconPickerOpen = false;
    ui.coverMenuOpen = false;
    ui.moreMenuOpen = false;
    ui.ssotPickerOpen = false;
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
      case 'toggle-sidebar':
        ui.sidebarCollapsed = !ui.sidebarCollapsed;
        renderDom();
        break;
      case 'toggle-inspector':
        ui.inspectorCollapsed = !ui.inspectorCollapsed;
        renderDom();
        break;
      case 'open-inspector-tab':
        ui.inspectorTab = val || 'outline';
        ui.inspectorCollapsed = false;
        closePopovers();
        renderDom();
        break;
      case 'toggle-ssot-picker':
        e.stopPropagation();
        {
          const next = !ui.ssotPickerOpen;
          closePopovers();
          ui.ssotPickerOpen = next;
          renderDom();
        }
        break;
      case 'open-ssot-hub':
        if (ui.ctx && typeof ui.ctx.openSsotObject === 'function') {
          ui.ctx.openSsotObject(null);
        }
        break;
      case 'ssot-resolve-rev':
        if (window.LaconioSSOTCore && ui.ctx && ui.ctx.server) {
          const revId = el.dataset.kbwRevId;
          const u = ui.ctx.currentUser;
          window.LaconioSSOTCore.resolveReview(ui.ctx.server, revId, 'resolved', (u && u.name) || 'Владелец');
          persistNow();
          if (ui.ctx.showToast) ui.ctx.showToast('Ревью SSOT отмечено актуальным', 'success');
          renderDom();
        }
        break;
      case 'ssot-ai-review-art':
        if (window.LaconioSSOTCore && ui.ctx && ui.ctx.server && typeof ui.ctx.openRightAiPanel === 'function') {
          const revId = el.dataset.kbwRevId;
          const reg = window.LaconioSSOTCore.ensureRegistry(ui.ctx.server);
          const rev = (reg.reviewQueue || []).find((r) => r && r.id === revId);
          if (rev) {
            const prompt = `Используй get_ssot_smart_context для объекта ${rev.sourceObjectKey}. Изменились параметры: ${rev.summary}. Проверь статью БЗ «${art ? art.title : rev.targetTitle}» и предложи точные смысловые правки для актуализации.`;
            ui.ctx.openRightAiPanel(prompt, true);
          }
        }
        break;
      case 'set-mode':
        ui.mode = val === 'read' ? 'read' : 'edit';
        closePopovers();
        renderDom();
        break;
      case 'quick-filter':
        ui.quickFilter = val || 'all';
        renderDom();
        break;
      case 'reset-filters':
        ui.searchQuery = '';
        ui.quickFilter = 'all';
        ui.statusFilter = 'all';
        ui.priorityFilter = 'all';
        ui.showLocked = true;
        renderDom();
        break;
      case 'toggle-cat':
        if (ui.collapsedCats.has(catId)) ui.collapsedCats.delete(catId);
        else ui.collapsedCats.add(catId);
        renderDom();
        break;
      case 'reveal-cat':
        ui.collapsedCats.delete(catId);
        ui.sidebarCollapsed = false;
        renderDom();
        break;
      case 'toggle-page':
        e.stopPropagation();
        if (ui.collapsedPages.has(pageId)) ui.collapsedPages.delete(pageId);
        else ui.collapsedPages.add(pageId);
        renderDom();
        break;
      case 'select-page':
        if (pageId) {
          st.activeKbArticleId = pageId;
          closePopovers();
          ui.addLinkOpen = false;
          renderDom();
        }
        break;
      case 'switch-owner':
        if (ui.ctx && typeof ui.ctx.switchRole === 'function') ui.ctx.switchRole('owner');
        break;
      case 'toggle-fav':
        if (art) {
          art.favorite = !art.favorite;
          persistNow();
          renderDom();
        }
        break;
      case 'toggle-props':
        ui.propsCollapsed = !ui.propsCollapsed;
        renderDom();
        break;
      case 'toggle-history':
        ui.historyOpen = !ui.historyOpen;
        renderDom();
        break;
      case 'toggle-more-menu':
        e.stopPropagation();
        const wasMore = ui.moreMenuOpen;
        closePopovers();
        ui.moreMenuOpen = !wasMore;
        renderDom();
        break;
      case 'toggle-icon-picker':
        e.stopPropagation();
        const wasIcon = ui.iconPickerOpen;
        closePopovers();
        ui.iconPickerOpen = !wasIcon;
        renderDom();
        break;
      case 'toggle-palette':
        e.stopPropagation();
        const wasPal = ui.paletteOpen;
        closePopovers();
        ui.paletteOpen = !wasPal;
        renderDom();
        break;
      case 'set-page-icon':
        if (art && val) {
          art.icon = val;
          touchArticle(art);
          closePopovers();
          renderDom();
        }
        break;
      case 'cycle-cover':
        if (art) {
          const curI = COVER_PRESETS.findIndex((c) => c.id === art.cover);
          const next = COVER_PRESETS[(curI + 1) % COVER_PRESETS.length];
          art.cover = next.id || COVER_PRESETS[1].id;
          touchArticle(art);
          renderDom();
        }
        break;
      case 'remove-cover':
        if (art) {
          art.cover = '';
          touchArticle(art);
          renderDom();
        }
        break;
      case 'set-ai-policy':
        if (art && val) {
          const cat = getCategoryById(art.categoryId);
          if (getEffectiveArticleAccess(art, getActiveRoleId(), getRoles(), getBranchAccess(), cat) === 'edit') {
            art.aiAccess = val;
            touchArticle(art);
            renderDom();
            if (ui.ctx.showToast) {
              const m = getAiMeta(val);
              ui.ctx.showToast(`Политика ИИ для страницы: ${m.label}`, 'info');
            }
          }
        }
        break;
      case 'perm-preset':
        if (art) {
          const cat = getCategoryById(art.categoryId);
          const roles = getRoles();
          art.permissions = art.permissions || {};
          roles.forEach((r) => {
            if (r.isOwner || r.id === 'owner') art.permissions[r.id] = 'edit';
            else if (val === 'all-view') art.permissions[r.id] = 'view';
            else if (val === 'dev-only') art.permissions[r.id] = r.id === 'coder' || r.id === 'partner' ? 'edit' : 'none';
            else if (val === 'private') art.permissions[r.id] = 'none';
            else if (val === 'from-cat') art.permissions[r.id] = (cat && cat.defaultPermissions && cat.defaultPermissions[r.id]) || r.defaultWorkspaceAccess || 'view';
          });
          touchArticle(art);
          renderDom();
          if (ui.ctx.showToast) ui.ctx.showToast('Права доступа обновлены', 'success');
        }
        break;
      case 'rm-tag':
        if (art && Array.isArray(art.tags) && idx >= 0) {
          art.tags.splice(idx, 1);
          touchArticle(art);
          renderDom();
        }
        break;
      case 'add-block':
        if (art && val) {
          art.blocks.push(makeNewBlock(val));
          touchArticle(art);
          closePopovers();
          renderDom();
          const last = art.blocks[art.blocks.length - 1];
          const elBlk = ui.container.querySelector(`#kb-blk-${CSS.escape(last.id)}`);
          if (elBlk) elBlk.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        break;
      case 'blk-up':
        if (art && blkId) {
          const i = art.blocks.findIndex((b) => b.id === blkId);
          if (i > 0) {
            const tmp = art.blocks[i - 1];
            art.blocks[i - 1] = art.blocks[i];
            art.blocks[i] = tmp;
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'blk-down':
        if (art && blkId) {
          const i = art.blocks.findIndex((b) => b.id === blkId);
          if (i >= 0 && i < art.blocks.length - 1) {
            const tmp = art.blocks[i + 1];
            art.blocks[i + 1] = art.blocks[i];
            art.blocks[i] = tmp;
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'blk-dup':
        if (art && blkId) {
          const i = art.blocks.findIndex((b) => b.id === blkId);
          if (i >= 0) {
            const src = art.blocks[i];
            const copy = JSON.parse(JSON.stringify(src));
            copy.id = uid('blk');
            if (copy.bindLiveRecipeTable && art.recipeTable) {
              delete copy.bindLiveRecipeTable;
              copy.headers = (art.recipeTable.headers || []).slice();
              copy.rows = JSON.parse(JSON.stringify(art.recipeTable.rows || []));
            }
            art.blocks.splice(i + 1, 0, copy);
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'blk-del':
        if (art && blkId) {
          art.blocks = art.blocks.filter((b) => b.id !== blkId);
          touchArticle(art);
          renderDom();
        }
        break;
      case 'blk-toggle-hlevel':
        if (art && blkId) {
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk) {
            blk.level = blk.level === 3 ? 2 : 3;
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'rcp-add-row':
        if (art && blkId) {
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk) {
            const tbl = blk.bindLiveRecipeTable && art.recipeTable ? art.recipeTable : blk;
            tbl.rows = tbl.rows || [];
            tbl.rows.push({ id: uid('rcp'), flagged: false, cells: (tbl.headers || []).map(() => '') });
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'rcp-del-row':
        if (art && blkId) {
          const rIdx = Number(el.dataset.kbwRowIdx);
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk) {
            const tbl = blk.bindLiveRecipeTable && art.recipeTable ? art.recipeTable : blk;
            if (Array.isArray(tbl.rows)) tbl.rows.splice(rIdx, 1);
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'rcp-flag':
        if (art && blkId) {
          const rIdx = Number(el.dataset.kbwRowIdx);
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk) {
            const tbl = blk.bindLiveRecipeTable && art.recipeTable ? art.recipeTable : blk;
            if (tbl.rows && tbl.rows[rIdx]) tbl.rows[rIdx].flagged = !tbl.rows[rIdx].flagged;
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'tbl-add-row':
        if (art && blkId) {
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk) {
            blk.rows = blk.rows || [];
            blk.rows.push((blk.headers || []).map(() => ''));
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'tbl-del-row':
        if (art && blkId) {
          const rIdx = Number(el.dataset.kbwRowIdx);
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk && Array.isArray(blk.rows)) {
            blk.rows.splice(rIdx, 1);
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'tbl-add-col':
        if (art && blkId) {
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk) {
            blk.headers = blk.headers || [];
            blk.headers.push(`Колонка ${blk.headers.length + 1}`);
            (blk.rows || []).forEach((r) => r.push(''));
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'tbl-del-col':
        if (art && blkId) {
          const cIdx = Number(el.dataset.kbwColIdx);
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk && blk.headers && blk.headers.length > 1) {
            blk.headers.splice(cIdx, 1);
            (blk.rows || []).forEach((r) => r.splice(cIdx, 1));
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'card-add':
        if (art && blkId) {
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk) {
            blk.items = blk.items || [];
            blk.items.push({ name: 'Новый элемент', badge: '', sub: '', desc: '' });
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'card-del':
        if (art && blkId) {
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk && Array.isArray(blk.items)) {
            blk.items.splice(idx, 1);
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'tl-add':
        if (art && blkId) {
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk) {
            blk.items = blk.items || [];
            blk.items.push({ day: `Этап ${blk.items.length + 1}`, text: '' });
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'tl-del':
        if (art && blkId) {
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk && Array.isArray(blk.items)) {
            blk.items.splice(idx, 1);
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'pp-add':
        if (art && blkId) {
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk) {
            blk.items = blk.items || [];
            blk.items.push({ id: uid('pp'), severity: 'medium', title: 'Новая проблема', status: 'Открыто', context: '' });
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'pp-del':
        if (art && blkId) {
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk && Array.isArray(blk.items)) {
            blk.items.splice(idx, 1);
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'chk-add':
        if (art && blkId) {
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk) {
            blk.items = blk.items || [];
            blk.items.push({ id: uid('ci'), text: '', done: false });
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'chk-del':
        if (art && blkId) {
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk && Array.isArray(blk.items)) {
            blk.items.splice(idx, 1);
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'chk-toggle':
        if (art && blkId) {
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk && blk.items && blk.items[idx]) {
            blk.items[idx].done = Boolean(el.checked);
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'toggle-spoiler':
        if (art && blkId && !e.target.closest('[data-kbw-stop]')) {
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk) {
            blk._open = blk._open === false;
            renderDom();
          }
        }
        break;
      case 'copy-code':
        if (art && blkId) {
          const blk = art.blocks.find((b) => b.id === blkId);
          if (blk && navigator.clipboard) {
            navigator.clipboard.writeText(blk.code || '').catch(() => {});
            if (ui.ctx.showToast) ui.ctx.showToast('Код скопирован', 'success');
          }
        }
        break;
      case 'jump-blk': {
        const target = ui.container.querySelector(`#kb-blk-${CSS.escape(blkId)}`);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          target.classList.remove('is-highlight');
          void target.offsetWidth;
          target.classList.add('is-highlight');
        }
        break;
      }
      case 'toggle-add-link':
        ui.addLinkOpen = !ui.addLinkOpen;
        renderDom();
        break;
      case 'save-new-link':
        if (art) {
          const ff = (ui.container.querySelector('#kbw-new-link-feature') || {}).value || '';
          const rel = (ui.container.querySelector('#kbw-new-link-rel') || {}).value || '';
          const tgt = (ui.container.querySelector('#kbw-new-link-target') || {}).value || art.id;
          const hint = (ui.container.querySelector('#kbw-new-link-hint') || {}).value || '';
          if (ff.trim()) {
            art.aiContextLinks = art.aiContextLinks || [];
            art.aiContextLinks.push({ targetArticleId: tgt, futureFeature: ff.trim(), relation: rel.trim() || 'Связанная система', hint: hint.trim() });
            ui.addLinkOpen = false;
            touchArticle(art);
            renderDom();
          }
        }
        break;
      case 'del-link':
        if (art && Array.isArray(art.aiContextLinks)) {
          art.aiContextLinks.splice(idx, 1);
          touchArticle(art);
          renderDom();
        }
        break;
      case 'cmt-filter':
        ui.commentsFilter = val || 'all';
        renderDom();
        break;
      case 'cmt-resolve':
        if (art && el.dataset.kbwCmtId) {
          const c = (art.comments || []).find((x) => x.id === el.dataset.kbwCmtId);
          if (c) {
            c.resolved = !c.resolved;
            persistNow();
            renderDom();
          }
        }
        break;
      case 'cmt-del':
        if (art && el.dataset.kbwCmtId) {
          art.comments = (art.comments || []).filter((x) => x.id !== el.dataset.kbwCmtId);
          persistNow();
          renderDom();
        }
        break;
      case 'export-md':
        if (art) {
          closePopovers();
          exportArticleToMarkdown(art, getCategoryById(art.categoryId));
          renderDom();
        }
        break;
      case 'share-chat':
        if (art && ui.ctx.shareToChat) {
          closePopovers();
          ui.ctx.shareToChat(art);
          renderDom();
        }
        break;
      case 'open-graph':
        if (art && ui.ctx.openInGraph) {
          closePopovers();
          ui.ctx.openInGraph(art.id);
        }
        break;
      case 'duplicate-page':
        if (art) {
          const copy = JSON.parse(JSON.stringify(art));
          copy.id = uid('kb');
          copy.title = `${art.title} (копия)`;
          copy.updatedAt = formatNowLabel();
          copy.comments = [];
          copy.order = kb.articles.length;
          copy.blocks.forEach((b) => {
            b.id = uid('blk');
            if (b.bindLiveRecipeTable && art.recipeTable) {
              delete b.bindLiveRecipeTable;
              b.headers = (art.recipeTable.headers || []).slice();
              b.rows = JSON.parse(JSON.stringify(art.recipeTable.rows || []));
            }
          });
          kb.articles.push(copy);
          st.activeKbArticleId = copy.id;
          closePopovers();
          persistNow();
          renderDom();
          if (ui.ctx.showToast) ui.ctx.showToast('Страница продублирована', 'success');
        }
        break;
      case 'ask-delete-page':
        if (art) {
          closePopovers();
          ui.modal = { type: 'confirm-delete-page', pageId: art.id };
          renderDom();
        }
        break;
      case 'confirm-delete-page':
        if (ui.modal && ui.modal.pageId) {
          const delId = ui.modal.pageId;
          const delArt = getArticleById(delId);
          kb.articles.forEach((a) => {
            if (a.parentId === delId) a.parentId = delArt ? delArt.parentId : null;
          });
          kb.articles = kb.articles.filter((a) => a.id !== delId);
          const next = getOrderedAccessibleArticles(kb)[0] || kb.articles[0] || null;
          st.activeKbArticleId = next ? next.id : null;
          ui.modal = null;
          persistNow();
          renderDom();
          if (ui.ctx.showToast) ui.ctx.showToast('Страница удалена', 'warning');
        }
        break;
      case 'open-new-page':
      case 'new-page-in-cat':
        e.stopPropagation();
        closePopovers();
        ui.modal = {
          type: 'new-page',
          templateId: 'plugin',
          title: '',
          categoryId: catId || (art && art.categoryId) || (kb.categories[0] && kb.categories[0].id) || '',
          parentId: '',
          status: 'draft',
          priority: 'medium',
          aiAccess: 'allow'
        };
        renderDom();
        break;
      case 'new-subpage':
        e.stopPropagation();
        closePopovers();
        {
          const parent = getArticleById(pageId);
          ui.modal = {
            type: 'new-page',
            templateId: 'blank',
            title: '',
            categoryId: parent ? parent.categoryId : (kb.categories[0] && kb.categories[0].id) || '',
            parentId: parent ? parent.id : '',
            status: 'draft',
            priority: 'medium',
            aiAccess: parent ? getAiAccessPolicy(parent, getCategoryById(parent.categoryId)) : 'allow'
          };
          renderDom();
        }
        break;
      case 'modal-tpl':
        if (ui.modal) {
          const titleEl = ui.container.querySelector('#kbw-np-title');
          if (titleEl) ui.modal.title = titleEl.value;
          ui.modal.templateId = val;
          renderDom();
        }
        break;
      case 'modal-create-page':
        if (ui.modal) {
          const tpl = PAGE_TEMPLATES.find((t) => t.id === ui.modal.templateId) || PAGE_TEMPLATES[0];
          const title = ((ui.container.querySelector('#kbw-np-title') || {}).value || '').trim() || `Новая страница (${tpl.title})`;
          const chosenCatId = (ui.container.querySelector('#kbw-np-cat') || {}).value || (kb.categories[0] && kb.categories[0].id);
          const chosenParentId = (ui.container.querySelector('#kbw-np-parent') || {}).value || null;
          const chosenStatus = (ui.container.querySelector('#kbw-np-status') || {}).value || 'draft';
          const chosenPrio = (ui.container.querySelector('#kbw-np-priority') || {}).value || 'medium';
          const chosenAi = (ui.container.querySelector('#kbw-np-ai') || {}).value || 'allow';
          const cat = getCategoryById(chosenCatId);
          const curUser = ui.ctx && ui.ctx.currentUser;
          const newArt = {
            id: uid('kb'),
            categoryId: chosenCatId,
            parentId: chosenParentId || null,
            order: kb.articles.length,
            icon: tpl.icon || (cat && cat.icon) || 'book',
            cover: '',
            docType: tpl.docType || 'note',
            status: chosenStatus,
            priority: chosenPrio,
            favorite: false,
            aiAccess: chosenAi,
            aiNote: '',
            permissions: Object.assign({}, (cat && cat.defaultPermissions) || getDefaultRolePerms(getRoles())),
            title,
            subtitle: '',
            summary: '',
            tags: [],
            repoPath: '',
            autoSync: false,
            updatedAt: formatNowLabel(),
            updatedBy: (curUser && curUser.name) || 'Владелец',
            blocks: tpl.buildBlocks(),
            sections: [],
            aiContextLinks: [],
            autoUpdateHistory: [],
            comments: []
          };
          newArt.permissions.owner = 'edit';
          syncLegacyFieldsFromBlocks(newArt);
          kb.articles.push(newArt);
          if (chosenParentId) ui.collapsedPages.delete(chosenParentId);
          ui.collapsedCats.delete(chosenCatId);
          st.activeKbArticleId = newArt.id;
          ui.mode = 'edit';
          ui.modal = null;
          persistNow();
          renderDom();
          if (ui.ctx.showToast) ui.ctx.showToast(`Создана страница «${newArt.title}»`, 'success');
        }
        break;
      case 'open-new-cat':
        e.stopPropagation();
        closePopovers();
        ui.modal = {
          type: 'category',
          catId: null,
          name: '',
          description: '',
          icon: 'plug',
          defaultAiAccess: 'allow',
          defaultPermissions: getDefaultRolePerms(getRoles())
        };
        renderDom();
        break;
      case 'edit-cat':
        e.stopPropagation();
        closePopovers();
        {
          const cat = getCategoryById(catId);
          if (cat) {
            ui.modal = {
              type: 'category',
              catId: cat.id,
              name: cat.name,
              description: cat.description || '',
              icon: cat.icon || 'folder',
              defaultAiAccess: cat.defaultAiAccess || 'allow',
              defaultPermissions: Object.assign({}, cat.defaultPermissions || getDefaultRolePerms(getRoles()))
            };
            renderDom();
          }
        }
        break;
      case 'modal-cat-icon':
        if (ui.modal) {
          const n = ui.container.querySelector('#kbw-cat-name');
          const d = ui.container.querySelector('#kbw-cat-desc');
          if (n) ui.modal.name = n.value;
          if (d) ui.modal.description = d.value;
          ui.modal.icon = val;
          renderDom();
        }
        break;
      case 'modal-save-cat':
        if (ui.modal) {
          const name = ((ui.container.querySelector('#kbw-cat-name') || {}).value || '').trim();
          if (!name) {
            if (ui.ctx.showToast) ui.ctx.showToast('Введите название категории', 'warning');
            return;
          }
          const description = ((ui.container.querySelector('#kbw-cat-desc') || {}).value || '').trim();
          const defaultAiAccess = (ui.container.querySelector('#kbw-cat-ai') || {}).value || 'allow';
          const defaultPermissions = Object.assign({}, ui.modal.defaultPermissions || getDefaultRolePerms(getRoles()));
          ui.container.querySelectorAll('[data-kbw-cat-perm]').forEach((sel) => {
            defaultPermissions[sel.dataset.kbwCatPerm] = sel.value;
          });
          defaultPermissions.owner = 'edit';

          if (ui.modal.catId) {
            const cat = getCategoryById(ui.modal.catId);
            if (cat) {
              cat.name = name;
              cat.description = description;
              cat.icon = ui.modal.icon || 'folder';
              cat.defaultAiAccess = defaultAiAccess;
              cat.defaultPermissions = defaultPermissions;
            }
          } else {
            const slug = name.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 20);
            kb.categories.push({
              id: `${slug || 'cat'}-${Date.now().toString(36).slice(-4)}`,
              name,
              description,
              icon: ui.modal.icon || 'folder',
              order: kb.categories.length,
              defaultAiAccess,
              defaultPermissions
            });
          }
          ui.modal = null;
          persistNow();
          renderDom();
          if (ui.ctx.showToast) ui.ctx.showToast(`Категория «${name}» сохранена`, 'success');
        }
        break;
      case 'modal-cat-move':
        if (ui.modal && ui.modal.catId) {
          const sorted = getSortedCategories(kb);
          const i = sorted.findIndex((c) => c.id === ui.modal.catId);
          const delta = Number(val);
          const targetIdx = i + delta;
          if (i >= 0 && targetIdx >= 0 && targetIdx < sorted.length) {
            const tmp = sorted[i];
            sorted[i] = sorted[targetIdx];
            sorted[targetIdx] = tmp;
            sorted.forEach((c, idx2) => { c.order = idx2; });
            persistNow();
            renderDom();
          }
        }
        break;
      case 'modal-del-cat':
        if (ui.modal && ui.modal.catId) {
          const delId = ui.modal.catId;
          const targetCatId = (ui.container.querySelector('#kbw-del-cat-target') || {}).value;
          if (!targetCatId) return;
          kb.articles.forEach((a) => {
            if (a.categoryId === delId) {
              a.categoryId = targetCatId;
              a.parentId = null;
            }
          });
          kb.categories = kb.categories.filter((c) => c.id !== delId);
          ui.modal = null;
          persistNow();
          renderDom();
          if (ui.ctx.showToast) ui.ctx.showToast('Категория удалена, страницы перенесены', 'warning');
        }
        break;
    }
  }

  function bindShellEvents(shell) {
    if (!shell) return;

    shell.addEventListener('click', (e) => {
      const actEl = e.target.closest('[data-kbw-action]');
      if (actEl) {
        if (actEl.dataset.kbwAction === 'chk-toggle') return; // handled in change event
        handleAction(actEl.dataset.kbwAction, actEl, e);
        return;
      }
      const closeModal = e.target.closest('[data-kbw-modal-close]');
      if (closeModal) {
        if (closeModal.dataset.kbwModalClose === 'backdrop' && e.target !== closeModal) return;
        ui.modal = null;
        renderDom();
        return;
      }
      const openSsotEl = e.target.closest('[data-kbw-open-ssot]');
      if (openSsotEl) {
        e.preventDefault();
        const objId = openSsotEl.getAttribute('data-kbw-open-ssot');
        if (ui.ctx && typeof ui.ctx.openSsotObject === 'function') {
          ui.ctx.openSsotObject(objId);
        }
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
            const nextVal = fieldEl.value.slice(0, start) + token + fieldEl.value.slice(end);
            fieldEl.value = nextVal;
            fieldEl.dispatchEvent(new Event('input', { bubbles: true }));
            try { fieldEl.focus(); fieldEl.setSelectionRange(start + token.length, start + token.length); } catch (_) {}
            inserted = true;
          }
        }
        ui.ssotPickerOpen = false;
        if (inserted) {
          renderDom();
          if (ui.ctx && ui.ctx.showToast) ui.ctx.showToast(`Вставлена переменная ${token}`, 'success');
        } else {
          try { navigator.clipboard.writeText(token); } catch (_) {}
          renderDom();
          if (ui.ctx && ui.ctx.showToast) ui.ctx.showToast(`Скопировано ${token} — вставьте в текстовый блок`, 'info');
        }
        return;
      }
      // Close open popovers when clicking outside them inside shell
      if ((ui.paletteOpen || ui.iconPickerOpen || ui.moreMenuOpen || ui.ssotPickerOpen) && !e.target.closest('.kbw-popover') && !e.target.closest('.kbw-block-palette')) {
        closePopovers();
        renderDom();
      }
    });

    shell.addEventListener('focusin', (e) => {
      const t = e.target;
      if (!t || (t.tagName !== 'TEXTAREA' && t.tagName !== 'INPUT')) return;
      if (t.matches('[data-kbw-search], [data-kbw-ssot-picker-search], [data-kbw-tag-input]')) return;
      let selector = null;
      if (t.dataset.kbwBlkId && t.dataset.kbwBlkField) {
        selector = `[data-kbw-blk-id="${CSS.escape(t.dataset.kbwBlkId)}"][data-kbw-blk-field="${CSS.escape(t.dataset.kbwBlkField)}"]`;
      } else if (t.dataset.kbwBlkId && t.dataset.kbwTblCell) {
        selector = `[data-kbw-blk-id="${CSS.escape(t.dataset.kbwBlkId)}"][data-kbw-tbl-cell="${CSS.escape(t.dataset.kbwTblCell)}"]`;
      } else if (t.dataset.kbwBlkId && t.dataset.kbwRcpCell) {
        selector = `[data-kbw-blk-id="${CSS.escape(t.dataset.kbwBlkId)}"][data-kbw-rcp-cell="${CSS.escape(t.dataset.kbwRcpCell)}"]`;
      } else if (t.dataset.kbwDocField) {
        selector = `[data-kbw-doc-field="${CSS.escape(t.dataset.kbwDocField)}"]`;
      }
      if (selector) {
        ui.lastFocusedFieldMeta = { selector, start: t.selectionStart, end: t.selectionEnd };
      }
    });

    shell.addEventListener('change', (e) => {
      const t = e.target;
      const kb = getKb();
      const art = getArticleById(ui.ctx.state.activeKbArticleId);

      if (t.matches('[data-kbw-action="chk-toggle"]')) {
        handleAction('chk-toggle', t, e);
        return;
      }
      if (t.matches('[data-kbw-filter="status"]')) {
        ui.statusFilter = t.value;
        renderDom();
        return;
      }
      if (t.matches('[data-kbw-filter="priority"]')) {
        ui.priorityFilter = t.value;
        renderDom();
        return;
      }
      if (t.matches('[data-kbw-toggle="show-locked"]')) {
        ui.showLocked = Boolean(t.checked);
        renderDom();
        return;
      }
      if (t.matches('[data-kbw-modal-field="categoryId"]') && ui.modal) {
        const titleEl = ui.container.querySelector('#kbw-np-title');
        if (titleEl) ui.modal.title = titleEl.value;
        ui.modal.categoryId = t.value;
        ui.modal.parentId = '';
        renderDom();
        return;
      }
      if (!art) return;

      if (t.matches('[data-kbw-prop]')) {
        const field = t.dataset.kbwProp;
        if (field === 'parentId') {
          art.parentId = t.value || null;
        } else if (field === 'categoryId') {
          art.categoryId = t.value;
          art.parentId = null;
          ui.collapsedCats.delete(t.value);
        } else {
          art[field] = t.value;
        }
        touchArticle(art);
        renderDom();
        return;
      }
      if (t.matches('[data-kbw-doc-check="autoSync"]')) {
        art.autoSync = Boolean(t.checked);
        touchArticle(art);
        return;
      }
      if (t.matches('[data-kbw-role-perm]')) {
        const rId = t.dataset.kbwRolePerm;
        if (rId && rId !== 'owner') {
          art.permissions = art.permissions || {};
          art.permissions[rId] = t.value;
          touchArticle(art);
          renderDom();
        }
        return;
      }
      if (t.matches('[data-kbw-blk-field="tone"], [data-kbw-blk-field="lang"]')) {
        const blk = art.blocks.find((b) => b.id === t.dataset.kbwBlkId);
        if (blk) {
          blk[t.dataset.kbwBlkField] = t.value;
          touchArticle(art);
          renderDom();
        }
        return;
      }
      if (t.matches('[data-kbw-pp-field$=":severity"]')) {
        const [iStr] = t.dataset.kbwPpField.split(':');
        const blk = art.blocks.find((b) => b.id === t.dataset.kbwBlkId);
        if (blk && blk.items && blk.items[Number(iStr)]) {
          blk.items[Number(iStr)].severity = t.value;
          touchArticle(art);
          renderDom();
        }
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

      // Sidebar live search (keep focus cleanly!)
      if (t.matches('[data-kbw-search]')) {
        ui.searchQuery = t.value;
        const pos = t.selectionStart;
        renderDom();
        const nextInput = ui.container.querySelector('[data-kbw-search]');
        if (nextInput) {
          nextInput.focus();
          try { nextInput.setSelectionRange(pos, pos); } catch (_) {}
        }
        return;
      }

      if (t.matches('[data-kbw-ssot-picker-search]')) {
        ui.ssotPickerQuery = t.value;
        const pos = t.selectionStart;
        renderDom();
        const nextP = ui.container.querySelector('[data-kbw-ssot-picker-search]');
        if (nextP) {
          nextP.focus();
          try { nextP.setSelectionRange(pos, pos); } catch (_) {}
        }
        return;
      }

      if (t.matches('[data-kbw-tag-input]')) {
        ui.tagDraft = t.value;
        return;
      }

      const art = getArticleById(ui.ctx.state.activeKbArticleId);
      if (!art) return;

      // Doc-level fields — mutate in place without re-render!
      if (t.matches('[data-kbw-doc-field]')) {
        const field = t.dataset.kbwDocField;
        art[field] = t.value;
        if (field === 'title') {
          const sb = ui.container.querySelector(`[data-kbw-sidebar-title="${CSS.escape(art.id)}"]`);
          if (sb) { sb.textContent = t.value || 'Без названия'; sb.title = t.value || ''; }
          const cr = ui.container.querySelector(`[data-kbw-crumb-title="${CSS.escape(art.id)}"]`);
          if (cr) cr.textContent = t.value || 'Без названия';
        }
        if (field === 'aiNote') {
          ui.container.querySelectorAll('[data-kbw-doc-field="aiNote"]').forEach((other) => {
            if (other !== t) other.value = t.value;
          });
        }
        touchArticle(art);
        return;
      }

      // Block fields — mutate in place without losing focus!
      if (t.matches('[data-kbw-blk-field]')) {
        const blk = art.blocks.find((b) => b.id === t.dataset.kbwBlkId);
        if (blk) {
          blk[t.dataset.kbwBlkField] = t.value;
          touchArticle(art);
        }
        return;
      }
      if (t.matches('[data-kbw-rcp-cell]')) {
        const [rIdx, cIdx] = t.dataset.kbwRcpCell.split(':').map(Number);
        const blk = art.blocks.find((b) => b.id === t.dataset.kbwBlkId);
        if (blk) {
          const tbl = blk.bindLiveRecipeTable && art.recipeTable ? art.recipeTable : blk;
          if (tbl.rows && tbl.rows[rIdx] && tbl.rows[rIdx].cells) {
            tbl.rows[rIdx].cells[cIdx] = t.value;
            touchArticle(art);
          }
        }
        return;
      }
      if (t.matches('[data-kbw-tbl-head]')) {
        const blk = art.blocks.find((b) => b.id === t.dataset.kbwBlkId);
        if (blk && blk.headers) {
          blk.headers[Number(t.dataset.kbwTblHead)] = t.value;
          touchArticle(art);
        }
        return;
      }
      if (t.matches('[data-kbw-tbl-cell]')) {
        const [rIdx, cIdx] = t.dataset.kbwTblCell.split(':').map(Number);
        const blk = art.blocks.find((b) => b.id === t.dataset.kbwBlkId);
        if (blk && blk.rows && blk.rows[rIdx]) {
          blk.rows[rIdx][cIdx] = t.value;
          touchArticle(art);
        }
        return;
      }
      if (t.matches('[data-kbw-card-field]')) {
        const [idxStr, field] = t.dataset.kbwCardField.split(':');
        const blk = art.blocks.find((b) => b.id === t.dataset.kbwBlkId);
        if (blk && blk.items && blk.items[Number(idxStr)]) {
          blk.items[Number(idxStr)][field] = t.value;
          touchArticle(art);
        }
        return;
      }
      if (t.matches('[data-kbw-em-field]')) {
        const blk = art.blocks.find((b) => b.id === t.dataset.kbwBlkId);
        if (blk) {
          blk.data = blk.data || {};
          blk.data[t.dataset.kbwEmField] = t.value;
          touchArticle(art);
        }
        return;
      }
      if (t.matches('[data-kbw-tl-field]')) {
        const [idxStr, field] = t.dataset.kbwTlField.split(':');
        const blk = art.blocks.find((b) => b.id === t.dataset.kbwBlkId);
        if (blk && blk.items && blk.items[Number(idxStr)]) {
          blk.items[Number(idxStr)][field] = t.value;
          touchArticle(art);
        }
        return;
      }
      if (t.matches('[data-kbw-pp-field]')) {
        const [idxStr, field] = t.dataset.kbwPpField.split(':');
        const blk = art.blocks.find((b) => b.id === t.dataset.kbwBlkId);
        if (blk && blk.items && blk.items[Number(idxStr)]) {
          blk.items[Number(idxStr)][field] = t.value;
          touchArticle(art);
        }
        return;
      }
      if (t.matches('[data-kbw-chk-text]')) {
        const blk = art.blocks.find((b) => b.id === t.dataset.kbwBlkId);
        const i = Number(t.dataset.kbwChkText);
        if (blk && blk.items && blk.items[i]) {
          blk.items[i].text = t.value;
          touchArticle(art);
        }
      }
    });

    shell.addEventListener('keydown', (e) => {
      if (e.target.matches('[data-kbw-tag-input]') && e.key === 'Enter') {
        e.preventDefault();
        const art = getArticleById(ui.ctx.state.activeKbArticleId);
        const tag = String(e.target.value || '').trim().toLowerCase();
        if (art && tag) {
          art.tags = art.tags || [];
          if (!art.tags.includes(tag)) art.tags.push(tag);
          ui.tagDraft = '';
          touchArticle(art);
          renderDom();
        }
      } else if (e.key === 'Escape' && ui.modal) {
        ui.modal = null;
        renderDom();
      }
    });

    shell.addEventListener('submit', (e) => {
      if (e.target.matches('[data-kbw-comment-form]')) {
        e.preventDefault();
        const art = getArticleById(ui.ctx.state.activeKbArticleId);
        const input = shell.querySelector('#kbw-comment-input');
        const text = input ? input.value.trim() : '';
        if (!art || !text) return;
        const curUser = ui.ctx && ui.ctx.currentUser;
        art.comments = art.comments || [];
        art.comments.push({
          id: uid('cmt'),
          authorId: (curUser && curUser.id) || 'u-owner',
          authorName: (curUser && curUser.name) || 'Владелец',
          authorRoleId: getActiveRoleId(),
          time: formatNowLabel(),
          isoTime: new Date().toISOString(),
          text,
          resolved: false
        });
        persistNow();
        renderDom();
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
      const pageDrop = e.target.closest('[data-kbw-drop-page]');
      const catDrop = e.target.closest('[data-kbw-drop-cat]');
      if (pageDrop || catDrop) {
        e.preventDefault();
        shell.querySelectorAll('.is-drop-target').forEach((n) => n.classList.remove('is-drop-target'));
        if (pageDrop && pageDrop.dataset.kbwDropPage !== ui.dragArticleId) {
          pageDrop.classList.add('is-drop-target');
        } else if (catDrop) {
          catDrop.classList.add('is-drop-target');
        }
      }
    });

    shell.addEventListener('dragleave', (e) => {
      const t = e.target.closest('.is-drop-target');
      if (t) t.classList.remove('is-drop-target');
    });

    shell.addEventListener('drop', (e) => {
      if (!ui.dragArticleId) return;
      const dragId = ui.dragArticleId;
      ui.dragArticleId = null;
      shell.querySelectorAll('.is-drop-target').forEach((n) => n.classList.remove('is-drop-target'));
      const kb = getKb();
      const dragged = kb.articles.find((a) => a.id === dragId);
      if (!dragged) return;

      const pageDrop = e.target.closest('[data-kbw-drop-page]');
      if (pageDrop) {
        e.preventDefault();
        const targetId = pageDrop.dataset.kbwDropPage;
        const target = kb.articles.find((a) => a.id === targetId);
        if (!target || target.id === dragged.id) return;
        const desc = getDescendantIds(dragged.id, kb.articles);
        if (desc.has(target.id)) return;
        dragged.categoryId = target.categoryId;
        dragged.parentId = target.id;
        ui.collapsedPages.delete(target.id);
        touchArticle(dragged);
        renderDom();
        return;
      }

      const catDrop = e.target.closest('[data-kbw-drop-cat]');
      if (catDrop) {
        e.preventDefault();
        const targetCatId = catDrop.dataset.kbwDropCat;
        dragged.categoryId = targetCatId;
        dragged.parentId = null;
        ui.collapsedCats.delete(targetCatId);
        touchArticle(dragged);
        renderDom();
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

    // Ensure role downgrade immediately switches off edit mode if needed
    const kb = getKb();
    const activeArt = kb.articles.find((a) => a.id === ctx.state.activeKbArticleId);
    if (activeArt) {
      const eff = getEffectiveArticleAccess(activeArt, ctx.activeRoleId, ctx.roles, ctx.branchAccess, getCategoryById(activeArt.categoryId));
      if (eff !== 'edit') ui.mode = 'read';
    }

    if (!ui.docKeyBound) {
      ui.docKeyBound = (e) => {
        if (e.key === 'Escape' && (ui.paletteOpen || ui.iconPickerOpen || ui.moreMenuOpen)) {
          closePopovers();
          renderDom();
        }
      };
      document.addEventListener('keydown', ui.docKeyBound);
    }

    renderDom();
  }

  function destroy() {
    if (ui.persistTimer) {
      clearTimeout(ui.persistTimer);
      ui.persistTimer = null;
      if (ui.ctx && typeof ui.ctx.persist === 'function') {
        try { ui.ctx.persist(); } catch (_) {}
      }
    }
    if (ui.docKeyBound) {
      document.removeEventListener('keydown', ui.docKeyBound);
      ui.docKeyBound = null;
    }
    ui.container = null;
    ui.shellEl = null;
    closePopovers();
    ui.modal = null;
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
