/* ==========================================================================
   Hub Laconio — Interactive Graph & Connections Studio (v0.21.0)
   Bridge: window.LaconioGraphStudio = { render(container, ctx), destroy(), isMounted() }
   Zero-dependency SVG Engine · 5 Animated Layouts · 24 Vector Icons
   Unified Groups · Edge Studio · Built-in & Custom Templates · Presentation Mode
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'crm_laconio_graph_studio_v1';
  const STAGE_W = 1200;
  const STAGE_H = 800;

  // =========================================================================
  // 1. Crisp 24-Icon Vector SVG Library + UI Utility Icons
  // =========================================================================

  const VECTOR_ICON_LIST = [
    'bolt', 'link', 'lock', 'sync', 'bot', 'cube',
    'target', 'chat', 'scale', 'shield', 'sparkle', 'bug',
    'coin', 'map', 'doc', 'gamepad', 'flame', 'gear',
    'chart', 'globe', 'puzzle', 'rocket', 'gem', 'crown'
  ];

  const VECTOR_ICON_META = {
    bolt: { label: 'Молния / Триггер', svg: '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>' },
    link: { label: 'Связь / Зависимость', svg: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>' },
    lock: { label: 'Блокировка', svg: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>' },
    sync: { label: 'Поток / Синхронизация', svg: '<path d="M21 12a9 9 0 0 0-15.5-6.3L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15.5 6.3L21 16"/><path d="M16 16h5v5"/>' },
    bot: { label: 'ИИ / Автоматизация', svg: '<rect x="3" y="8" width="18" height="12" rx="3"/><path d="M12 3v5"/><circle cx="12" cy="3" r="1"/><circle cx="9" cy="14" r="1.2"/><circle cx="15" cy="14" r="1.2"/>' },
    cube: { label: 'Механика / Модуль', svg: '<path d="M12 2l9 5v10l-9 5-9-5V7l9-5z"/><path d="M12 22V12"/><path d="M21 7l-9 5-9-5"/>' },
    target: { label: 'Задача / Цель', svg: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>' },
    chat: { label: 'Коммуникация / Чат', svg: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.8A8 8 0 1 1 21 12z"/>' },
    scale: { label: 'Баланс / Экономика', svg: '<path d="M12 3v18"/><path d="M5 7h14"/><path d="M5 7l-2.5 6h5L5 7z"/><path d="M19 7l-2.5 6h5L19 7z"/><path d="M8 21h8"/>' },
    shield: { label: 'Защита / Безопасность', svg: '<path d="M12 2l8 3.5v6c0 5-3.4 9.1-8 10.5-4.6-1.4-8-5.5-8-10.5v-6L12 2z"/>' },
    sparkle: { label: 'Идея / Концепт', svg: '<path d="M12 3l2.2 6.2L20.5 11.5l-6.3 2.3L12 20l-2.2-6.2L3.5 11.5l6.3-2.3L12 3z"/>' },
    bug: { label: 'Баг / Исправление', svg: '<rect x="8" y="8" width="8" height="11" rx="4"/><path d="M10 8V6a2 2 0 0 1 4 0v2"/><path d="M4 11h4M16 11h4M4 16h4M16 16h4M5 6l3 3M19 6l-3 3"/>' },
    coin: { label: 'Валюта / Донат', svg: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.2c0-1.2-1.1-2-2.5-2s-2.5.8-2.5 2 1 1.8 2.5 2.2 2.5 1 2.5 2.3-1.1 2.1-2.5 2.1-2.5-.9-2.5-2.1"/><path d="M12 5.5v13"/>' },
    map: { label: 'Карта / Локация', svg: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z"/><path d="M9 4v14"/><path d="M15 6v14"/>' },
    doc: { label: 'Документ / Вики', svg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h6"/>' },
    gamepad: { label: 'Ивент / Геймплей', svg: '<rect x="2.5" y="7.5" width="19" height="10" rx="4.5"/><path d="M8 10.5v4M6 12.5h4"/><circle cx="15.5" cy="11.5" r="0.9"/><circle cx="17.5" cy="13.5" r="0.9"/>' },
    flame: { label: 'PvP / Активность', svg: '<path d="M12 2.5c2.2 3 5.5 5.4 5.5 10a5.5 5.5 0 1 1-11 0c0-2.5 1.3-4.7 2.8-6.3.1 2 1.2 3.1 2.2 3.4-.3-2.7-.2-5.1.5-7.1z"/>' },
    gear: { label: 'Система / Настройка', svg: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v2.3M12 19.2v2.3M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.3M19.2 12h2.3M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/>' },
    chart: { label: 'Метрики / Аналитика', svg: '<path d="M4 20h16"/><path d="M7 16v-5"/><path d="M12 16V7"/><path d="M17 16v-8"/>' },
    globe: { label: 'Сервер / Мир', svg: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z"/>' },
    puzzle: { label: 'Подзадача / Фрагмент', svg: '<path d="M10 4h4v3a1.8 1.8 0 0 0 3.6 0V4h2.4v6h-3a1.8 1.8 0 0 0 0 3.6h3v6.4h-6v-3a1.8 1.8 0 0 0-3.6 0v3H4v-6.4h3a1.8 1.8 0 0 0 0-3.6H4V4h6z"/>' },
    rocket: { label: 'Релиз / Запуск', svg: '<path d="M5 19c1.5-4.5 5.5-9.5 13-13 1 7.5-4 11.5-8.5 13L5 19z"/><path d="M9 15l-4 4"/><circle cx="14.5" cy="9.5" r="1.4"/>' },
    gem: { label: 'Ценность / Кристалл', svg: '<path d="M6 4h12l4 5-10 12L2 9l4-5z"/><path d="M2 9h20"/><path d="M12 21L8.5 9 12 4l3.5 5L12 21z"/>' },
    crown: { label: 'Босс / Приоритет', svg: '<path d="M3 18h18l-1.5-10-4.5 4.2L12 6l-3 6.2L4.5 8 3 18z"/>' }
  };

  const UI_ICONS = {
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z"/>',
    eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.7"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 10.6a2.6 2.6 0 0 0 3.7 3.7"/><path d="M9.9 5.3A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16.5 16.5 0 0 1-3.2 4.1"/><path d="M6.4 6.4A16.5 16.5 0 0 0 2.5 12s3.5 6.5 9.5 6.5c1.5 0 2.9-.3 4.1-.9"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/><path d="M9 7V4h6v3"/>',
    edit: '<path d="M15.5 4.5l4 4L8 20H4v-4L15.5 4.5z"/>',
    pin: '<path d="M14 4l6 6-3 1-3.5 3.5.5 4.5-3-3-5 5-1-1 5-5-3-3 4.5.5L13 7l1-3z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    swap: '<path d="M7 16l-4-4 4-4"/><path d="M3 12h18"/><path d="M17 8l4 4-4 4"/>',
    layers: '<path d="M12 3l9 4.5-9 4.5-9-4.5L12 3z"/><path d="M3 12l9 4.5 9-4.5"/><path d="M3 16.5l9 4.5 9-4.5"/>',
    presentation: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20l4-4 4 4"/><path d="M12 16v4"/>',
    sliders: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.2"/><circle cx="15" cy="17" r="2.2"/>',
    rotate: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    chevDown: '<path d="M6 9l6 6 6-6"/>',
    chevRight: '<path d="M9 6l6 6-6 6"/>',
    focus: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    external: '<path d="M14 4h6v6"/><path d="M10 14L20 4"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    save: '<path d="M5 4h11l3 3v13H5V4z"/><path d="M8 4v5h7V4"/><path d="M8 20v-6h8v6"/>'
  };

  function htmlIcon(name, size, strokeWidth) {
    const s = size || 14;
    const sw = strokeWidth || 2;
    const inner = (VECTOR_ICON_META[name] && VECTOR_ICON_META[name].svg) || UI_ICONS[name] || VECTOR_ICON_META.link.svg;
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  }

  function svgIconPaths(name, size, color, strokeWidth) {
    const s = size || 12;
    const half = s / 2;
    const scale = s / 24;
    const inner = (VECTOR_ICON_META[name] && VECTOR_ICON_META[name].svg) || VECTOR_ICON_META.link.svg;
    return `<g transform="translate(${(-half).toFixed(2)}, ${(-half).toFixed(2)}) scale(${scale.toFixed(4)})" fill="none" stroke="${color || '#ffffff'}" stroke-width="${(strokeWidth || 2.2).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" pointer-events="none">${inner}</g>`;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function hexToRgba(hex, alpha) {
    if (!hex || typeof hex !== 'string') return `rgba(123, 104, 238, ${alpha})`;
    const clean = hex.replace('#', '').trim();
    if (clean.length === 3) {
      const r = parseInt(clean[0] + clean[0], 16);
      const g = parseInt(clean[1] + clean[1], 16);
      const b = parseInt(clean[2] + clean[2], 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    if (clean.length === 6) {
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    return `rgba(123, 104, 238, ${alpha})`;
  }

  // =========================================================================
  // 2. Semantic Presets, Default Groups & Built-in Templates
  // =========================================================================

  const GROUP_SWATCHES = [
    '#10b981', '#f59e0b', '#7b68ee', '#38bdf8',
    '#ec4899', '#ef4444', '#6366f1', '#14b8a6',
    '#f97316', '#8b5cf6', '#22c55e', '#64748b'
  ];

  const SEMANTIC_PRESETS = {
    dependency: { id: 'dependency', label: 'Зависимость', color: '#6366f1', icon: 'link', style: 'solid' },
    blocker:    { id: 'blocker',    label: 'Блокирует',    color: '#ef4444', icon: 'lock', style: 'solid' },
    trigger:    { id: 'trigger',    label: 'Триггер',      color: '#f59e0b', icon: 'bolt', style: 'flow' },
    dataflow:   { id: 'dataflow',   label: 'Поток данных', color: '#06b6d4', icon: 'sync', style: 'flow' },
    ai:         { id: 'ai',         label: 'ИИ-связь',     color: '#38bdf8', icon: 'bot',  style: 'flow' },
    balance:    { id: 'balance',    label: 'Баланс',       color: '#10b981', icon: 'scale', style: 'dashed' },
    idea:       { id: 'idea',       label: 'Идея',         color: '#ec4899', icon: 'sparkle', style: 'dashed' }
  };

  const SEMANTIC_ORDER = ['dependency', 'blocker', 'trigger', 'dataflow', 'ai', 'balance', 'idea'];

  const LAYOUT_MODES = [
    { id: 'web',       label: 'Паутина',   hint: 'Органическая сеть с кластерным притяжением' },
    { id: 'hierarchy', label: 'Структура', hint: 'Слоистая архитектура сверху вниз' },
    { id: 'mindmap',   label: 'Ветки',     hint: 'Горизонтальная интеллект-карта с ветвями' },
    { id: 'clusters',  label: 'Группы',    hint: 'Узлы внутри визуальных контейнеров групп' },
    { id: 'radial',    label: 'Орбита',    hint: 'Концентрические орбиты вокруг центрального узла' }
  ];

  const DEFAULT_GROUPS = [
    { id: 'grp-mech',     name: 'Ядро механик',          color: '#10b981', icon: 'cube',    isDefault: true },
    { id: 'grp-wiki',     name: 'Ивенты и база знаний',  color: '#f59e0b', icon: 'doc',     isDefault: true },
    { id: 'grp-dev',      name: 'Разработка',            color: '#7b68ee', icon: 'target',  isDefault: true },
    { id: 'grp-ai',       name: 'ИИ и автоматизация',    color: '#38bdf8', icon: 'bot',     isDefault: true },
    { id: 'grp-concepts', name: 'Концепты',              color: '#ec4899', icon: 'sparkle', isDefault: true }
  ];

  const BUILTIN_TEMPLATES = [
    {
      id: 'tpl-full-arch',
      name: 'Полная архитектура',
      layout: 'web',
      icon: 'globe',
      desc: 'Все группы на органической паутине с иконками узлов и чистыми бейджами связей.',
      config: {
        layout: 'web',
        showHulls: false,
        showNodeIcons: true,
        showEdgeIcons: true,
        showFlow: false,
        showSubtasks: false,
        highlightDeps: false,
        hiddenGroupIds: [],
        soloGroupId: null
      }
    },
    {
      id: 'tpl-team-pres',
      name: 'Презентация команды',
      layout: 'clusters',
      icon: 'presentation',
      desc: 'Визуальные контейнеры групп, контрастные иконки и мягкий поток связей для созвонов.',
      config: {
        layout: 'clusters',
        showHulls: true,
        showNodeIcons: true,
        showEdgeIcons: true,
        showFlow: true,
        showSubtasks: false,
        highlightDeps: false,
        hiddenGroupIds: [],
        soloGroupId: null
      }
    },
    {
      id: 'tpl-roadmap',
      name: 'Дорожная карта (Ветки)',
      layout: 'mindmap',
      icon: 'rocket',
      desc: 'Ветвящаяся карта от ключевых механик к задачам разработки, подзадачам и ИИ.',
      config: {
        layout: 'mindmap',
        showHulls: false,
        showNodeIcons: true,
        showEdgeIcons: true,
        showFlow: true,
        showSubtasks: true,
        highlightDeps: false,
        hiddenGroupIds: [],
        soloGroupId: null
      }
    },
    {
      id: 'tpl-dep-audit',
      name: 'Аудит зависимостей',
      layout: 'hierarchy',
      icon: 'shield',
      desc: 'Слоистая структура с акцентом на зависимости, блокеры и направления влияния.',
      config: {
        layout: 'hierarchy',
        showHulls: false,
        showNodeIcons: true,
        showEdgeIcons: true,
        showFlow: true,
        showSubtasks: false,
        highlightDeps: true,
        hiddenGroupIds: [],
        soloGroupId: null
      }
    },
    {
      id: 'tpl-ai-mcp',
      name: 'ИИ и MCP-пайплайн',
      layout: 'radial',
      icon: 'bot',
      desc: 'Орбитальный фокус на связке Механики + ИИ/MCP-автоматизация и ключевые задачи.',
      config: {
        layout: 'radial',
        showHulls: true,
        showNodeIcons: true,
        showEdgeIcons: true,
        showFlow: true,
        showSubtasks: false,
        highlightDeps: false,
        hiddenGroupIds: ['grp-concepts'],
        soloGroupId: null,
        preferAiCenter: true
      }
    }
  ];

  // =========================================================================
  // 3. Smart Semantic Inference for Nodes & Edges
  // =========================================================================

  function inferDefaultNodeIcon(node) {
    const text = `${node.fullTitle || ''} ${node.badge || ''} ${node.summary || ''}`.toLowerCase();
    if (node.type === 'ai') return 'bot';
    if (node.type === 'subtask') return 'puzzle';
    if (node.type === 'concept') {
      if (/экономик|рынок|монет|валют|донат|аукцион/.test(text)) return 'coin';
      if (/босс|рейд|турнир|корон/.test(text)) return 'crown';
      if (/запуск|релиз|сезон|вайп/.test(text)) return 'rocket';
      return 'sparkle';
    }
    if (node.type === 'task') {
      if (/баг|фикс|ошибк|краш|fix|bug|уязвим|дюп/.test(text)) return 'bug';
      if (/баланс|экономик|цен|дроп/.test(text)) return 'scale';
      if (/защит|античит|безопасн|правах/.test(text)) return 'shield';
      if (/метрик|tps|онлайн|график|аналит/.test(text)) return 'chart';
      if (/pvp|бой|арен|урон|меч/.test(text)) return 'flame';
      return 'target';
    }
    if (node.type === 'kb-mech') {
      if (/экономик|рынок|монет|торг|валют|аукцион/.test(text)) return 'coin';
      if (/pvp|бой|арен|урон|клан/.test(text)) return 'flame';
      if (/защит|приват|античит|регион/.test(text)) return 'shield';
      if (/крафт|настройк|систем|движ/.test(text)) return 'gear';
      if (/кристалл|артефакт|донат|редк/.test(text)) return 'gem';
      if (/карт|мир|локац|данж/.test(text)) return 'map';
      return 'cube';
    }
    if (node.type === 'kb-doc') {
      if (/ивент|event|босс|турнир|праздн/.test(text)) return 'gamepad';
      if (/правил|модер|безопасн|защит/.test(text)) return 'shield';
      if (/экономик|рынок|магазин/.test(text)) return 'coin';
      if (/карт|мир|биом/.test(text)) return 'map';
      return 'doc';
    }
    return 'cube';
  }

  function inferEdgeSemantic(label, srcNode, dstNode) {
    const l = String(label || '').toLowerCase();
    if (/блок|запрет|крит|stop|block/.test(l)) return 'blocker';
    if (/ии|ai|mcp|анализ ии|автомат/.test(l) || (srcNode && srcNode.type === 'ai')) return 'ai';
    if (/синк|синхр|поток|данн|обновл|sync|api/.test(l)) return 'dataflow';
    if (/триггер|влияет|вызыва|запуск|событ|trigger/.test(l)) return 'trigger';
    if (/баланс|эконом|цен|дроп|scale/.test(l)) return 'balance';
    if (/идея|концепт|план|будущ|гипотез/.test(l) || (srcNode && srcNode.type === 'concept') || (dstNode && dstNode.type === 'concept')) return 'idea';
    return 'dependency';
  }

  function defaultGroupIdForNode(node) {
    if (node.type === 'kb-mech') return 'grp-mech';
    if (node.type === 'kb-doc') return 'grp-wiki';
    if (node.type === 'ai') return 'grp-ai';
    if (node.type === 'concept') return 'grp-concepts';
    return 'grp-dev';
  }

  // =========================================================================
  // 4. Persistence Helpers (localStorage keyed by serverId + custom templates)
  // =========================================================================

  function loadStorageRoot() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { servers: {}, templates: [] };
      const parsed = JSON.parse(raw);
      return {
        servers: (parsed && typeof parsed.servers === 'object' && parsed.servers) || {},
        templates: Array.isArray(parsed && parsed.templates) ? parsed.templates : []
      };
    } catch (_e) {
      return { servers: {}, templates: [] };
    }
  }

  function saveStorageRoot(root) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(root));
    } catch (_e) {
      // Ignore quota / privacy mode errors gracefully
    }
  }

  function createDefaultServerState() {
    return {
      layout: 'web',
      groups: DEFAULT_GROUPS.map((g) => ({ ...g })),
      nodeGroupMap: {},
      nodeIcons: {},
      edgeOverrides: {},
      customEdges: [],
      hiddenEdges: [],
      showHulls: false,
      showEdgeIcons: true,
      showNodeIcons: true,
      showFlow: false,
      showSubtasks: false,
      highlightDeps: false,
      hiddenGroupIds: [],
      soloGroupId: null,
      activeTemplateId: 'tpl-full-arch',
      activeSidebarTab: 'groups',
      manualPositions: {}
    };
  }

  function loadServerState(serverId) {
    const root = loadStorageRoot();
    const saved = root.servers[serverId];
    const base = createDefaultServerState();
    if (!saved || typeof saved !== 'object') return base;
    const merged = {
      ...base,
      ...saved,
      groups: Array.isArray(saved.groups) && saved.groups.length ? saved.groups.map((g) => ({ ...g })) : base.groups,
      nodeGroupMap: (saved.nodeGroupMap && typeof saved.nodeGroupMap === 'object') ? { ...saved.nodeGroupMap } : {},
      nodeIcons: (saved.nodeIcons && typeof saved.nodeIcons === 'object') ? { ...saved.nodeIcons } : {},
      edgeOverrides: (saved.edgeOverrides && typeof saved.edgeOverrides === 'object') ? { ...saved.edgeOverrides } : {},
      customEdges: Array.isArray(saved.customEdges) ? saved.customEdges.map((e) => ({ ...e })) : [],
      hiddenEdges: Array.isArray(saved.hiddenEdges) ? saved.hiddenEdges.slice() : [],
      hiddenGroupIds: Array.isArray(saved.hiddenGroupIds) ? saved.hiddenGroupIds.slice() : [],
      manualPositions: (saved.manualPositions && typeof saved.manualPositions === 'object') ? saved.manualPositions : {}
    };
    return merged;
  }

  // =========================================================================
  // 5. Studio Instance State & Runtime Variables
  // =========================================================================

  let mounted = false;
  let hostContainer = null;
  let rootEl = null;
  let currentCtx = null;
  let lastServerId = null;

  let srvState = createDefaultServerState();
  let customTemplates = [];

  // Runtime transient state (preserved across soft re-renders of same server)
  let obsTheme = 'dark';
  let searchQuery = '';
  let edgeTypeFilter = 'all';
  let selectedNodeId = null;
  let selectedEdgeId = null;
  let pinnedNodeId = null;
  let pinnedEdgeId = null;
  let isolatePinned = false;
  let hoveredNodeId = null;
  let hoveredEdgeId = null;
  let inspectorOpen = false;
  let isPresentation = false;
  let mobileTreeOpen = false;

  // Sidebar UI inline form states
  let collapsedGroupIds = new Set();
  let expandedTaskSubIds = new Set();
  let showGroupForm = false;
  let editingGroupId = null;
  let groupFormDraft = { name: '', color: '#6366f1', icon: 'cube' };

  let showEdgeForm = false;
  let edgeFormDraft = { source: '', target: '', label: '', semantic: 'dependency', icon: 'link', style: 'solid' };

  let showQuickConnectInInspector = false;
  let quickConnectDraft = { target: '', label: '', semantic: 'dependency' };

  let showSaveTemplateForm = false;
  let saveTemplateName = '';

  // Viewport & animation state
  let panX = 0;
  let panY = 0;
  let zoom = 1;
  let currentPositions = {};
  let layoutRafId = null;
  let cameraRafId = null;

  // Live rendered graph model cache
  let modelCache = null;

  // Drag / pan gesture state
  let dragState = null;
  let suppressNextClick = false;

  // Window/document listener cleanup list
  let boundCleanups = [];

  function persistState() {
    if (!currentCtx || !currentCtx.server) return;
    const sid = currentCtx.server.id || 'default';
    const root = loadStorageRoot();
    root.servers[sid] = {
      layout: srvState.layout,
      groups: srvState.groups,
      nodeGroupMap: srvState.nodeGroupMap,
      nodeIcons: srvState.nodeIcons,
      edgeOverrides: srvState.edgeOverrides,
      customEdges: srvState.customEdges,
      hiddenEdges: srvState.hiddenEdges,
      showHulls: srvState.showHulls,
      showEdgeIcons: srvState.showEdgeIcons,
      showNodeIcons: srvState.showNodeIcons,
      showFlow: srvState.showFlow,
      showSubtasks: srvState.showSubtasks,
      highlightDeps: srvState.highlightDeps,
      hiddenGroupIds: srvState.hiddenGroupIds,
      soloGroupId: srvState.soloGroupId,
      activeTemplateId: srvState.activeTemplateId,
      activeSidebarTab: srvState.activeSidebarTab,
      manualPositions: srvState.manualPositions
    };
    root.templates = customTemplates;
    saveStorageRoot(root);
  }

  function toast(msg, type) {
    if (currentCtx && typeof currentCtx.showToast === 'function') {
      currentCtx.showToast(msg, type || 'info');
    }
  }

  // =========================================================================
  // 6. Graph Data Compilation (Merging ctx.graph + Groups + Custom Edges)
  // =========================================================================

  function buildStudioModel() {
    const graph = (currentCtx && currentCtx.graph) || {};
    const srv = (currentCtx && currentCtx.server) || {};

    const rawNodes = graph.allNodes ? Object.values(graph.allNodes) : (graph.nodes || []);
    const rawEdges = graph.allEdges || graph.edges || [];

    const groupById = {};
    for (const g of srvState.groups) {
      groupById[g.id] = g;
    }

    // Build enriched nodes
    const allNodes = [];
    const allNodesMap = {};
    for (const n of rawNodes) {
      let gid = srvState.nodeGroupMap[n.id];
      if (!gid || !groupById[gid]) {
        gid = defaultGroupIdForNode(n);
        if (!groupById[gid] && srvState.groups[0]) gid = srvState.groups[0].id;
      }
      const grp = groupById[gid] || srvState.groups[0] || DEFAULT_GROUPS[0];
      const icon = srvState.nodeIcons[n.id] || inferDefaultNodeIcon(n);
      const enriched = {
        ...n,
        groupId: grp.id,
        groupColor: grp.color,
        groupName: grp.name,
        icon
      };
      allNodes.push(enriched);
      allNodesMap[enriched.id] = enriched;
    }

    // Build enriched edges (built-in + custom, honoring overrides & hidden)
    const hiddenEdgeSet = new Set(srvState.hiddenEdges || []);
    const allEdges = [];
    const allEdgesMap = {};

    for (const e of rawEdges) {
      if (!allNodesMap[e.source] || !allNodesMap[e.target] || e.source === e.target) continue;
      const baseId = `e_${e.source}__${e.target}`;
      if (hiddenEdgeSet.has(baseId)) continue;
      const ov = srvState.edgeOverrides[baseId] || {};
      const effSource = ov.reversed ? e.target : e.source;
      const effTarget = ov.reversed ? e.source : e.target;
      const sNode = allNodesMap[effSource];
      const tNode = allNodesMap[effTarget];
      const semantic = ov.semantic || inferEdgeSemantic(ov.label || e.label, sNode, tNode);
      const preset = SEMANTIC_PRESETS[semantic] || SEMANTIC_PRESETS.dependency;
      const edgeObj = {
        id: baseId,
        source: effSource,
        target: effTarget,
        label: ov.label != null ? ov.label : (e.label || preset.label),
        semantic,
        color: ov.color || preset.color,
        icon: ov.icon || preset.icon,
        style: ov.style || preset.style,
        isCustom: false,
        reversed: Boolean(ov.reversed)
      };
      allEdges.push(edgeObj);
      allEdgesMap[edgeObj.id] = edgeObj;
    }

    for (const ce of srvState.customEdges || []) {
      if (!allNodesMap[ce.source] || !allNodesMap[ce.target] || ce.source === ce.target) continue;
      const ov = srvState.edgeOverrides[ce.id] || {};
      const effSource = ov.reversed ? ce.target : ce.source;
      const effTarget = ov.reversed ? ce.source : ce.target;
      const semantic = ov.semantic || ce.semantic || 'dependency';
      const preset = SEMANTIC_PRESETS[semantic] || SEMANTIC_PRESETS.dependency;
      const edgeObj = {
        id: ce.id,
        source: effSource,
        target: effTarget,
        label: ov.label != null ? ov.label : (ce.label || preset.label),
        semantic,
        color: ov.color || ce.color || preset.color,
        icon: ov.icon || ce.icon || preset.icon,
        style: ov.style || ce.style || preset.style,
        isCustom: true,
        reversed: Boolean(ov.reversed)
      };
      allEdges.push(edgeObj);
      allEdgesMap[edgeObj.id] = edgeObj;
    }

    // Compute total degree for sizing
    const degree = {};
    for (const n of allNodes) degree[n.id] = 0;
    for (const e of allEdges) {
      degree[e.source] = (degree[e.source] || 0) + 1;
      degree[e.target] = (degree[e.target] || 0) + 1;
    }

    // Filter visible nodes (Group visibility, Solo group, Subtasks toggle, Search)
    const hiddenGrpSet = new Set(srvState.hiddenGroupIds || []);
    const q = searchQuery.trim().toLowerCase();

    const visibleNodes = allNodes.filter((n) => {
      if (srvState.soloGroupId && n.groupId !== srvState.soloGroupId) return false;
      if (!srvState.soloGroupId && hiddenGrpSet.has(n.groupId)) return false;
      if (n.type === 'subtask' && !srvState.showSubtasks && !q) {
        const keepParent = n.parentTaskId === selectedNodeId || n.parentTaskId === pinnedNodeId;
        const keepSelf = n.id === selectedNodeId || n.id === pinnedNodeId;
        if (!keepParent && !keepSelf) return false;
      }
      if (q) {
        const hay = `${n.fullTitle || ''} ${n.label || ''} ${n.summary || ''} ${n.groupName || ''} ${n.badge || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const visibleNodeSet = new Set(visibleNodes.map((n) => n.id));
    const visibleEdges = allEdges.filter((e) => visibleNodeSet.has(e.source) && visibleNodeSet.has(e.target));

    // Group members (all & active respecting subtasks/search so sidebar & legend counts always match)
    const groupMembers = {};
    const groupActiveMembers = {};
    for (const g of srvState.groups) {
      groupMembers[g.id] = [];
      groupActiveMembers[g.id] = [];
    }
    for (const n of allNodes) {
      if (!groupMembers[n.groupId]) groupMembers[n.groupId] = [];
      if (!groupActiveMembers[n.groupId]) groupActiveMembers[n.groupId] = [];
      groupMembers[n.groupId].push(n);
      const isHiddenSub =
        n.type === 'subtask' &&
        !srvState.showSubtasks &&
        !q &&
        n.parentTaskId !== selectedNodeId &&
        n.parentTaskId !== pinnedNodeId &&
        n.id !== selectedNodeId &&
        n.id !== pinnedNodeId;
      if (!isHiddenSub) {
        if (!q) {
          groupActiveMembers[n.groupId].push(n);
        } else {
          const hay = `${n.fullTitle || ''} ${n.label || ''} ${n.summary || ''} ${n.groupName || ''} ${n.badge || ''}`.toLowerCase();
          if (hay.includes(q)) groupActiveMembers[n.groupId].push(n);
        }
      }
    }

    // Task map for subtask checklist
    const taskMap = {};
    for (const t of srv.devTasks || []) {
      taskMap[t.id] = t;
    }

    return {
      allNodes,
      allNodesMap,
      allEdges,
      allEdgesMap,
      visibleNodes,
      visibleNodeSet,
      visibleEdges,
      degree,
      groupById,
      groupMembers,
      groupActiveMembers,
      taskMap
    };
  }

  function getNodeRadius(node, degreeMap) {
    if (node.type === 'subtask') return 11;
    const deg = (degreeMap && degreeMap[node.id]) || 0;
    return Math.min(23, 15 + Math.sqrt(deg) * 2.4);
  }

  // =========================================================================
  // 7. Five Interactive Layout Engines (web, hierarchy, mindmap, clusters, radial)
  // =========================================================================

  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 10000) / 10000;
  }

  function resolveLabelOverlaps(nodes, posMap, minX, maxX, minY, maxY, iterations) {
    const iters = iterations || 36;
    const boxFor = (n) => {
      const isLeaf = n.type === 'subtask';
      const txt = n.label || '';
      return {
        w: Math.max(isLeaf ? 84 : 126, txt.length * 6.9 + 34),
        h: isLeaf ? 48 : 62
      };
    };
    for (let it = 0; it < iters; it++) {
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        const pa = posMap[a.id];
        if (!pa) continue;
        const ba = boxFor(a);
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const pb = posMap[b.id];
          if (!pb) continue;
          const bb = boxFor(b);
          const dx = pb.x - pa.x;
          const dy = pb.y - pa.y;
          const reqX = (ba.w + bb.w) * 0.5;
          const reqY = (ba.h + bb.h) * 0.5;
          const ox = reqX - Math.abs(dx);
          const oy = reqY - Math.abs(dy);
          if (ox > 0 && oy > 0) {
            if (ox < oy) {
              const push = ox * 0.52 * (dx >= 0 ? 1 : -1);
              pa.x -= push;
              pb.x += push;
            } else {
              const push = oy * 0.52 * (dy >= 0 ? 1 : -1);
              pa.y -= push;
              pb.y += push;
            }
          }
        }
        pa.x = Math.max(minX, Math.min(maxX, pa.x));
        pa.y = Math.max(minY, Math.min(maxY, pa.y));
      }
    }
  }

  function computeWebLayout(model) {
    const nodes = model.visibleNodes;
    const edges = model.visibleEdges;
    const pos = {};
    const cx = STAGE_W / 2;
    const cy = STAGE_H / 2;

    if (!nodes.length) return { positions: pos, guides: [], clusterBoxes: null };

    // Determine group cluster anchors around center
    const activeGroups = [];
    const seenG = new Set();
    for (const n of nodes) {
      if (!seenG.has(n.groupId)) {
        seenG.add(n.groupId);
        activeGroups.push(n.groupId);
      }
    }
    const groupAnchor = {};
    activeGroups.forEach((gid, idx) => {
      const ang = (idx / Math.max(1, activeGroups.length)) * Math.PI * 2 - Math.PI / 2;
      const rad = activeGroups.length === 1 ? 0 : 215;
      groupAnchor[gid] = { x: cx + Math.cos(ang) * rad * 1.18, y: cy + Math.sin(ang) * rad * 0.88 };
    });

    // Deterministic initial placement around group anchors
    nodes.forEach((n, idx) => {
      const anc = groupAnchor[n.groupId] || { x: cx, y: cy };
      const a = hashSeed(n.id + 'a') * Math.PI * 2 + idx * 0.37;
      const r = 45 + hashSeed(n.id + 'r') * 85;
      pos[n.id] = { x: anc.x + Math.cos(a) * r, y: anc.y + Math.sin(a) * r };
    });

    // Force-directed simulation (repulsion + edge spring + cluster cohesion)
    const disp = {};
    for (const n of nodes) disp[n.id] = { x: 0, y: 0 };

    const kRepel = 14500;
    const kSpring = 0.032;
    const idealLen = 155;
    const kCluster = 0.022;
    const kGravity = 0.008;

    for (let iter = 0; iter < 85; iter++) {
      const temp = Math.max(3, 38 * (1 - iter / 85));
      for (const n of nodes) {
        disp[n.id].x = 0;
        disp[n.id].y = 0;
      }

      // Pairwise repulsion
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        const pa = pos[a.id];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const pb = pos[b.id];
          let dx = pb.x - pa.x;
          let dy = pb.y - pa.y;
          let distSq = dx * dx + dy * dy;
          if (distSq < 1) {
            dx = (i % 2 === 0 ? 1 : -1) * 1.5;
            dy = (j % 2 === 0 ? 1 : -1) * 1.5;
            distSq = dx * dx + dy * dy;
          }
          const dist = Math.sqrt(distSq);
          const sameGroup = a.groupId === b.groupId;
          const force = (sameGroup ? kRepel * 0.85 : kRepel * 1.2) / distSq;
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          disp[a.id].x -= fx;
          disp[a.id].y -= fy;
          disp[b.id].x += fx;
          disp[b.id].y += fy;
        }
      }

      // Edge spring attraction
      for (const e of edges) {
        const ps = pos[e.source];
        const pt = pos[e.target];
        if (!ps || !pt) continue;
        const dx = pt.x - ps.x;
        const dy = pt.y - ps.y;
        const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
        const delta = dist - idealLen;
        const f = delta * kSpring;
        const fx = (dx / dist) * f;
        const fy = (dy / dist) * f;
        disp[e.source].x += fx;
        disp[e.source].y += fy;
        disp[e.target].x -= fx;
        disp[e.target].y -= fy;
      }

      // Cluster cohesion & mild gravity
      for (const n of nodes) {
        const p = pos[n.id];
        const anc = groupAnchor[n.groupId] || { x: cx, y: cy };
        disp[n.id].x += (anc.x - p.x) * kCluster + (cx - p.x) * kGravity;
        disp[n.id].y += (anc.y - p.y) * kCluster + (cy - p.y) * kGravity;

        const dMag = Math.max(0.01, Math.sqrt(disp[n.id].x ** 2 + disp[n.id].y ** 2));
        const step = Math.min(temp, dMag);
        p.x += (disp[n.id].x / dMag) * step;
        p.y += (disp[n.id].y / dMag) * step;
        p.x = Math.max(95, Math.min(STAGE_W - 95, p.x));
        p.y = Math.max(88, Math.min(STAGE_H - 88, p.y));
      }
    }

    resolveLabelOverlaps(nodes, pos, 95, STAGE_W - 95, 88, STAGE_H - 88, 40);
    return { positions: pos, guides: [], clusterBoxes: null };
  }

  function computeHierarchyLayout(model) {
    const nodes = model.visibleNodes;
    const edges = model.visibleEdges;
    const pos = {};
    if (!nodes.length) return { positions: pos, guides: [], clusterBoxes: null };

    const tierLabels = ['Ядро механик', 'Ивенты и База знаний', 'Задачи разработки', 'ИИ · Концепты · Подзадачи'];
    const tiers = [[], [], [], []];

    for (const n of nodes) {
      if (n.type === 'kb-mech') tiers[0].push(n);
      else if (n.type === 'kb-doc') tiers[1].push(n);
      else if (n.type === 'task') tiers[2].push(n);
      else tiers[3].push(n);
    }

    // Build adjacency map for barycenter crossing minimization
    const adj = {};
    for (const n of nodes) adj[n.id] = [];
    for (const e of edges) {
      if (adj[e.source]) adj[e.source].push(e.target);
      if (adj[e.target]) adj[e.target].push(e.source);
    }

    // Initial placement
    const nonEmptyTiers = tiers
      .map((list, idx) => ({ list, label: tierLabels[idx], idx }))
      .filter((t) => t.list.length > 0);

    const topPad = 136;
    const tierStepY = nonEmptyTiers.length > 1 ? Math.max(198, Math.min(228, (STAGE_H - 180) / (nonEmptyTiers.length - 1))) : 0;

    let globalMinX = 44;
    let globalMaxX = STAGE_W - 44;

    function assignTierX(tierObj, tierRowIdx) {
      const list = tierObj.list;
      const baseY = nonEmptyTiers.length === 1 ? STAGE_H / 2 : topPad + tierRowIdx * tierStepY;
      const maxLblLen = list.reduce((mx, n) => Math.max(mx, (n.label || '').length), 12);
      const minSpacing = Math.max(186, Math.min(230, Math.round(maxLblLen * 7.4 + 46)));
      const totalW = Math.max(STAGE_W - 180, (list.length - 1) * minSpacing);
      const stepX = list.length > 1 ? totalW / (list.length - 1) : 0;
      const startX = STAGE_W / 2 - ((list.length - 1) * stepX) / 2;
      const stagger = list.length >= 6 ? 16 : 0;
      list.forEach((n, i) => {
        const x = startX + i * stepX;
        const y = baseY + (stagger ? (i % 2 === 0 ? -stagger : stagger) : 0);
        pos[n.id] = { x, y };
        globalMinX = Math.min(globalMinX, x - 95);
        globalMaxX = Math.max(globalMaxX, x + 95);
      });
    }

    nonEmptyTiers.forEach((t, rowIdx) => {
      t.list.sort((a, b) => (model.degree[b.id] || 0) - (model.degree[a.id] || 0));
      assignTierX(t, rowIdx);
    });

    // 3 barycenter passes to align linked nodes cleanly
    for (let pass = 0; pass < 3; pass++) {
      globalMinX = 44;
      globalMaxX = STAGE_W - 44;
      nonEmptyTiers.forEach((t, rowIdx) => {
        t.list.sort((a, b) => {
          const avgX = (node) => {
            const nbs = (adj[node.id] || []).filter((id) => pos[id]);
            if (!nbs.length) return pos[node.id] ? pos[node.id].x : STAGE_W / 2;
            return nbs.reduce((s, id) => s + pos[id].x, 0) / nbs.length;
          };
          return avgX(a) - avgX(b);
        });
        assignTierX(t, rowIdx);
      });
    }

    // Build horizontal architectural guide lines placed cleanly ABOVE each tier's nodes
    const guides = nonEmptyTiers.map((t, rowIdx) => {
      const baseY = nonEmptyTiers.length === 1 ? STAGE_H / 2 : topPad + rowIdx * tierStepY;
      const guideY = baseY - (t.list.length >= 6 ? 62 : 48);
      return { type: 'tier', y: guideY, x1: globalMinX, x2: globalMaxX, label: t.label };
    });

    return { positions: pos, guides, clusterBoxes: null };
  }

  function computeMindmapLayout(model) {
    const nodes = model.visibleNodes;
    const edges = model.visibleEdges;
    const pos = {};
    if (!nodes.length) return { positions: pos, guides: [], clusterBoxes: null };

    // Build undirected adjacency
    const adj = {};
    for (const n of nodes) adj[n.id] = [];
    for (const e of edges) {
      if (adj[e.source] && adj[e.target]) {
        adj[e.source].push(e.target);
        adj[e.target].push(e.source);
      }
    }

    // Pick central root hub: selected hub if visible & connected, else highest-degree mechanic/hub
    let root = null;
    if (selectedNodeId && model.visibleNodeSet.has(selectedNodeId)) {
      root = model.allNodesMap[selectedNodeId];
    }
    if (!root) {
      const sorted = nodes.slice().sort((a, b) => {
        const prio = (x) => (x.type === 'kb-mech' ? 3 : x.type === 'kb-doc' ? 2 : x.type === 'task' ? 1 : 0);
        const dp = prio(b) - prio(a);
        if (dp !== 0) return dp;
        return (model.degree[b.id] || 0) - (model.degree[a.id] || 0);
      });
      root = sorted[0];
    }

    // Build BFS spanning tree from root
    const children = {};
    const visited = new Set([root.id]);
    const queue = [root.id];
    for (const n of nodes) children[n.id] = [];

    while (queue.length) {
      const cur = queue.shift();
      const nbs = (adj[cur] || []).slice().sort((a, b) => (model.degree[b] || 0) - (model.degree[a] || 0));
      for (const nb of nbs) {
        if (!visited.has(nb)) {
          visited.add(nb);
          children[cur].push(nb);
          queue.push(nb);
        }
      }
    }

    // Attach disconnected nodes cleanly to root so nothing floats off-screen
    const orphans = nodes.filter((n) => !visited.has(n.id));
    for (const o of orphans) {
      visited.add(o.id);
      children[root.id].push(o.id);
      const oQueue = [o.id];
      while (oQueue.length) {
        const cur = oQueue.shift();
        for (const nb of adj[cur] || []) {
          if (!visited.has(nb)) {
            visited.add(nb);
            children[cur].push(nb);
            oQueue.push(nb);
          }
        }
      }
    }

    // Compute subtree leaf heights
    const leafSpan = {};
    function measure(id) {
      const ch = children[id] || [];
      if (!ch.length) {
        leafSpan[id] = 1;
        return 1;
      }
      let sum = 0;
      for (const c of ch) sum += measure(c);
      leafSpan[id] = Math.max(1, sum);
      return leafSpan[id];
    }
    measure(root.id);

    // Split root's direct children into balanced Right & Left wings
    const rootKids = (children[root.id] || []).slice().sort((a, b) => leafSpan[b] - leafSpan[a]);
    const rightKids = [];
    const leftKids = [];
    let rightWeight = 0;
    let leftWeight = 0;

    for (const kid of rootKids) {
      if (rightWeight <= leftWeight) {
        rightKids.push(kid);
        rightWeight += leafSpan[kid];
      } else {
        leftKids.push(kid);
        leftWeight += leafSpan[kid];
      }
    }

    const cx = STAGE_W / 2;
    const cy = STAGE_H / 2;
    pos[root.id] = { x: cx, y: cy };

    const xStep = 215;
    const yStep = 72;

    function layoutWing(wingKids, dir) {
      const totalLeaves = wingKids.reduce((s, id) => s + leafSpan[id], 0);
      let cursorY = cy - ((totalLeaves - 1) * yStep) / 2;

      function placeSubtree(id, depth) {
        const span = leafSpan[id];
        const ch = children[id] || [];
        const x = cx + dir * depth * xStep;
        if (!ch.length) {
          pos[id] = { x, y: cursorY };
          cursorY += yStep;
          return pos[id].y;
        }
        const childYs = [];
        for (const c of ch) {
          childYs.push(placeSubtree(c, depth + 1));
        }
        const midY = (childYs[0] + childYs[childYs.length - 1]) / 2;
        pos[id] = { x, y: midY };
        return midY;
      }

      for (const k of wingKids) {
        placeSubtree(k, 1);
      }
    }

    layoutWing(rightKids, 1);
    layoutWing(leftKids, -1);

    return { positions: pos, guides: [], clusterBoxes: null };
  }

  function computeClustersLayout(model) {
    const nodes = model.visibleNodes;
    const pos = {};
    const clusterBoxes = {};
    if (!nodes.length) return { positions: pos, guides: [], clusterBoxes };

    const groupsWithNodes = srvState.groups
      .map((g) => ({
        group: g,
        members: nodes.filter((n) => n.groupId === g.id)
      }))
      .filter((item) => item.members.length > 0);

    // Measure each group container box with generous label clearance
    const cellH = 94;
    const padX = 44;
    const headerH = 54;
    const padBottom = 34;

    const measured = groupsWithNodes.map((item) => {
      const count = item.members.length;
      const maxLbl = item.members.reduce((mx, n) => Math.max(mx, (n.label || '').length), 12);
      const cellW = Math.max(188, Math.min(232, Math.round(maxLbl * 7.4 + 46)));
      const cols = count <= 2 ? count : count <= 6 ? Math.min(3, Math.ceil(Math.sqrt(count))) : Math.min(3, Math.ceil(Math.sqrt(count)));
      const rows = Math.ceil(count / Math.max(1, cols));
      const width = Math.max(250, cols * cellW + padX * 2);
      const height = headerH + rows * cellH + padBottom;
      return { ...item, cellW, cols, rows, width, height };
    });

    // Arrange containers in a balanced 2-row or 3-column grid
    const maxCols = measured.length <= 2 ? measured.length : measured.length <= 4 ? 2 : 3;
    const rowsArr = [];
    for (let i = 0; i < measured.length; i += maxCols) {
      rowsArr.push(measured.slice(i, i + maxCols));
    }

    const gapX = 56;
    const gapY = 52;
    const totalHeight = rowsArr.reduce((sum, r) => sum + Math.max(...r.map((b) => b.height)), 0) + (rowsArr.length - 1) * gapY;
    let curY = STAGE_H / 2 - totalHeight / 2;

    for (const row of rowsArr) {
      const rowH = Math.max(...row.map((b) => b.height));
      const rowW = row.reduce((sum, b) => sum + b.width, 0) + (row.length - 1) * gapX;
      let curX = STAGE_W / 2 - rowW / 2;

      for (const box of row) {
        const bx = curX;
        const by = curY + (rowH - box.height) / 2;
        clusterBoxes[box.group.id] = {
          group: box.group,
          x: bx,
          y: by,
          w: box.width,
          h: box.height,
          count: box.members.length
        };

        // Place members neatly inside container
        const innerW = box.width - padX * 2;
        box.members.forEach((n, idx) => {
          const r = Math.floor(idx / box.cols);
          const c = idx % box.cols;
          const itemsInRow = r === box.rows - 1 ? box.members.length - r * box.cols : box.cols;
          const rowSpanW = itemsInRow * box.cellW;
          const rowStartX = bx + padX + (innerW - rowSpanW) / 2 + box.cellW / 2;
          const ny = by + headerH + r * cellH + cellH * 0.46;
          pos[n.id] = {
            x: rowStartX + c * box.cellW,
            y: ny
          };
        });

        curX += box.width + gapX;
      }
      curY += rowH + gapY;
    }

    return { positions: pos, guides: [], clusterBoxes };
  }

  function computeRadialLayout(model, preferAiCenter) {
    const nodes = model.visibleNodes;
    const edges = model.visibleEdges;
    const pos = {};
    const cx = STAGE_W / 2;
    const cy = STAGE_H / 2;
    if (!nodes.length) return { positions: pos, guides: [], clusterBoxes: null };

    // Choose center hub
    let centerNode = null;
    if (preferAiCenter) {
      centerNode = nodes.find((n) => n.type === 'ai') || null;
    }
    if (!centerNode && selectedNodeId && model.visibleNodeSet.has(selectedNodeId)) {
      centerNode = model.allNodesMap[selectedNodeId];
    }
    if (!centerNode) {
      centerNode = nodes.slice().sort((a, b) => (model.degree[b.id] || 0) - (model.degree[a.id] || 0))[0];
    }

    // BFS rings from centerNode
    const adj = {};
    for (const n of nodes) adj[n.id] = [];
    for (const e of edges) {
      if (adj[e.source] && adj[e.target]) {
        adj[e.source].push(e.target);
        adj[e.target].push(e.source);
      }
    }

    const dist = { [centerNode.id]: 0 };
    const queue = [centerNode.id];
    while (queue.length) {
      const cur = queue.shift();
      for (const nb of adj[cur] || []) {
        if (dist[nb] == null) {
          dist[nb] = Math.min(3, dist[cur] + 1);
          queue.push(nb);
        }
      }
    }

    const rings = [[centerNode], [], [], []];
    for (const n of nodes) {
      if (n.id === centerNode.id) continue;
      const d = dist[n.id] != null ? dist[n.id] : 3;
      rings[Math.min(3, d)].push(n);
    }

    pos[centerNode.id] = { x: cx, y: cy };
    const ringRadii = [0, 185, 345, 485];
    const guides = [];

    for (let rIdx = 1; rIdx <= 3; rIdx++) {
      const list = rings[rIdx];
      if (!list.length) continue;
      // Sort by groupId to keep orbital sectors clean
      list.sort((a, b) => a.groupId.localeCompare(b.groupId) || (model.degree[b.id] || 0) - (model.degree[a.id] || 0));
      const baseR = Math.max(ringRadii[rIdx], (list.length * 110) / (Math.PI * 2));
      guides.push({ type: 'orbit', cx, cy, r: baseR });
      list.forEach((n, idx) => {
        const ang = (idx / list.length) * Math.PI * 2 - Math.PI / 2 + (rIdx % 2) * 0.18;
        pos[n.id] = {
          x: cx + Math.cos(ang) * baseR,
          y: cy + Math.sin(ang) * baseR * 0.86
        };
      });
    }

    return { positions: pos, guides, clusterBoxes: null };
  }

  function computeLayout(model, opts) {
    const mode = srvState.layout || 'web';
    let result;
    if (mode === 'hierarchy') result = computeHierarchyLayout(model);
    else if (mode === 'mindmap') result = computeMindmapLayout(model);
    else if (mode === 'clusters') result = computeClustersLayout(model);
    else if (mode === 'radial') result = computeRadialLayout(model, Boolean(opts && opts.preferAiCenter));
    else result = computeWebLayout(model);

    // Apply user's saved manual positions for this layout unless explicitly resetting
    if (!opts || !opts.ignoreManual) {
      const savedMap = (srvState.manualPositions && srvState.manualPositions[mode]) || {};
      for (const n of model.visibleNodes) {
        if (savedMap[n.id] && typeof savedMap[n.id].x === 'number' && typeof savedMap[n.id].y === 'number') {
          result.positions[n.id] = { x: savedMap[n.id].x, y: savedMap[n.id].y };
        }
      }
    }

    return result;
  }

  // =========================================================================
  // 8. SVG Geometry: Curves, Midpoint Badges, Arrowheads & Dynamic Hulls
  // =========================================================================

  function computeEdgeGeometry(edge, posMap, degreeMap, allNodesMap, layoutMode) {
    const p1 = posMap[edge.source];
    const p2 = posMap[edge.target];
    if (!p1 || !p2) return null;

    const srcNode = allNodesMap[edge.source];
    const dstNode = allNodesMap[edge.target];
    const r1 = srcNode ? getNodeRadius(srcNode, degreeMap) : 16;
    const r2 = dstNode ? getNodeRadius(dstNode, degreeMap) : 16;

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    const ux = dx / dist;
    const uy = dy / dist;

    // Trim endpoints cleanly to circle borders
    const startPad = r1 + 3;
    const endPad = r2 + 7;
    const sx = p1.x + ux * Math.min(startPad, dist * 0.35);
    const sy = p1.y + uy * Math.min(startPad, dist * 0.35);
    const tx = p2.x - ux * Math.min(endPad, dist * 0.35);
    const ty = p2.y - uy * Math.min(endPad, dist * 0.35);

    let pathD = '';
    let mx = (sx + tx) / 2;
    let my = (sy + ty) / 2;
    let endAngle = Math.atan2(ty - sy, tx - sx);

    if (layoutMode === 'hierarchy') {
      const midY = (sy + ty) / 2;
      pathD = `M${sx.toFixed(1)},${sy.toFixed(1)} C${sx.toFixed(1)},${midY.toFixed(1)} ${tx.toFixed(1)},${midY.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)}`;
      // Cubic bezier midpoint at t=0.5: 0.125*P0 + 0.375*P1 + 0.375*P2 + 0.125*P3
      mx = 0.5 * (sx + tx);
      my = midY;
      endAngle = Math.atan2(ty - midY, 0.001) || Math.atan2(ty - sy, tx - sx);
    } else if (layoutMode === 'mindmap') {
      const midX = (sx + tx) / 2;
      pathD = `M${sx.toFixed(1)},${sy.toFixed(1)} C${midX.toFixed(1)},${sy.toFixed(1)} ${midX.toFixed(1)},${ty.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)}`;
      mx = midX;
      my = 0.5 * (sy + ty);
      endAngle = Math.atan2(0, tx - midX);
    } else {
      // Smooth organic quadratic arc (slightly stronger arc for cross-group links in clusters mode)
      const crossGroup = srcNode && dstNode && srcNode.groupId !== dstNode.groupId;
      const bow = layoutMode === 'clusters' && crossGroup ? Math.min(48, dist * 0.16) : Math.min(28, dist * 0.11);
      // Perpendicular normal
      const nx = -uy;
      const ny = ux;
      const cpx = (sx + tx) / 2 + nx * bow;
      const cpy = (sy + ty) / 2 + ny * bow;
      pathD = `M${sx.toFixed(1)},${sy.toFixed(1)} Q${cpx.toFixed(1)},${cpy.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)}`;
      // Exact quadratic bezier midpoint at t=0.5: 0.25*P0 + 0.5*CP + 0.25*P2
      mx = 0.25 * sx + 0.5 * cpx + 0.25 * tx;
      my = 0.25 * sy + 0.5 * cpy + 0.25 * ty;
      endAngle = Math.atan2(ty - cpy, tx - cpx);
    }

    // Build crisp arrowhead triangle at (tx, ty) oriented along endAngle
    const arrowLen = 8.5;
    const arrowHalfW = 4.2;
    const ax1 = tx - Math.cos(endAngle) * arrowLen + Math.sin(endAngle) * arrowHalfW;
    const ay1 = ty - Math.sin(endAngle) * arrowLen - Math.cos(endAngle) * arrowHalfW;
    const ax2 = tx - Math.cos(endAngle) * arrowLen - Math.sin(endAngle) * arrowHalfW;
    const ay2 = ty - Math.sin(endAngle) * arrowLen + Math.cos(endAngle) * arrowHalfW;
    const arrowPoints = `${tx.toFixed(1)},${ty.toFixed(1)} ${ax1.toFixed(1)},${ay1.toFixed(1)} ${ax2.toFixed(1)},${ay2.toFixed(1)}`;

    return { pathD, mx, my, arrowPoints };
  }

  function computeGroupHulls(model, posMap, clusterBoxes) {
    const hulls = [];
    const show = srvState.showHulls || srvState.layout === 'clusters';
    if (!show) return hulls;

    for (const g of srvState.groups) {
      const members = model.visibleNodes.filter((n) => n.groupId === g.id && posMap[n.id]);
      if (!members.length) continue;

      // Always compute tight live bounding box from actual positions so dragging nodes expands the hull smoothly
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const n of members) {
        const p = posMap[n.id];
        const r = getNodeRadius(n, model.degree);
        const labelHalfW = Math.min(72, Math.max(36, (n.label || '').length * 3.4));
        minX = Math.min(minX, p.x - Math.max(r + 14, labelHalfW));
        maxX = Math.max(maxX, p.x + Math.max(r + 14, labelHalfW));
        minY = Math.min(minY, p.y - r - 12);
        maxY = Math.max(maxY, p.y + r + 26);
      }

      const padX = 26;
      const headerH = 42;
      const padBottom = 20;
      let x = minX - padX;
      let y = minY - headerH;
      let w = Math.max(170, maxX - minX + padX * 2);
      let h = Math.max(104, maxY - minY + headerH + padBottom);

      // In clusters mode, union with neat preset box if nodes haven't been dragged outside
      if (srvState.layout === 'clusters' && clusterBoxes && clusterBoxes[g.id]) {
        const cb = clusterBoxes[g.id];
        const x1 = Math.min(x, cb.x);
        const y1 = Math.min(y, cb.y);
        const x2 = Math.max(x + w, cb.x + cb.w);
        const y2 = Math.max(y + h, cb.y + cb.h);
        x = x1;
        y = y1;
        w = x2 - x1;
        h = y2 - y1;
      }

      hulls.push({ group: g, x, y, w, h, count: members.length });
    }
    return hulls;
  }

  // =========================================================================
  // 9. Smooth Camera Fit & Animated Layout Transitions (requestAnimationFrame)
  // =========================================================================

  function cancelAnimations() {
    if (layoutRafId) {
      cancelAnimationFrame(layoutRafId);
      layoutRafId = null;
    }
    if (cameraRafId) {
      cancelAnimationFrame(cameraRafId);
      cameraRafId = null;
    }
  }

  function applyViewportTransform() {
    if (!rootEl) return;
    const vp = rootEl.querySelector('#obs-viewport');
    if (vp) {
      vp.setAttribute('transform', `translate(${panX.toFixed(2)}, ${panY.toFixed(2)}) scale(${zoom.toFixed(4)})`);
    }
    const zRead = rootEl.querySelector('#gs-zoom-readout');
    if (zRead) {
      zRead.textContent = `${Math.round(zoom * 100)}%`;
    }
  }

  function fitToView(animate, targetPositions) {
    if (!modelCache || !modelCache.visibleNodes.length) return;
    const posSource = targetPositions || currentPositions;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const n of modelCache.visibleNodes) {
      const p = posSource[n.id];
      if (!p) continue;
      minX = Math.min(minX, p.x - 108);
      maxX = Math.max(maxX, p.x + 108);
      minY = Math.min(minY, p.y - 84);
      maxY = Math.max(maxY, p.y + 72);
    }
    if (!isFinite(minX)) return;

    const bw = Math.max(260, maxX - minX);
    const bh = Math.max(220, maxY - minY);
    const padRatio = isPresentation ? 0.88 : 0.84;
    const targetZoom = Math.max(0.38, Math.min(1.38, Math.min((STAGE_W * padRatio) / bw, (STAGE_H * padRatio) / bh)));
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    const targetPanX = STAGE_W / 2 - midX * targetZoom;
    const targetPanY = STAGE_H / 2 - midY * targetZoom + 14;

    if (!animate) {
      panX = targetPanX;
      panY = targetPanY;
      zoom = targetZoom;
      applyViewportTransform();
      return;
    }

    if (cameraRafId) cancelAnimationFrame(cameraRafId);
    const sPanX = panX;
    const sPanY = panY;
    const sZoom = zoom;
    const start = performance.now();
    const dur = 360;

    function tick(now) {
      const raw = Math.min(1, (now - start) / dur);
      const t = 1 - Math.pow(1 - raw, 3);
      panX = sPanX + (targetPanX - sPanX) * t;
      panY = sPanY + (targetPanY - sPanY) * t;
      zoom = sZoom + (targetZoom - sZoom) * t;
      applyViewportTransform();
      if (raw < 1) {
        cameraRafId = requestAnimationFrame(tick);
      } else {
        cameraRafId = null;
      }
    }
    cameraRafId = requestAnimationFrame(tick);
  }

  function updateSvgGeometryInPlace(clusterBoxes) {
    if (!rootEl || !modelCache) return;
    const svg = rootEl.querySelector('#obs-svg');
    if (!svg) return;

    // 1. Update nodes
    svg.querySelectorAll('.obs-node-group[data-obs-node]').forEach((g) => {
      const id = g.getAttribute('data-obs-node');
      const p = currentPositions[id];
      if (p) g.setAttribute('transform', `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})`);
    });

    // 2. Update edges & midpoint icon badges & arrowheads
    svg.querySelectorAll('.gs-edge-group[data-edge-id]').forEach((eg) => {
      const eid = eg.getAttribute('data-edge-id');
      const edge = modelCache.allEdgesMap[eid];
      if (!edge) return;
      const geom = computeEdgeGeometry(edge, currentPositions, modelCache.degree, modelCache.allNodesMap, srvState.layout);
      if (!geom) return;
      const hit = eg.querySelector('.gs-edge-hit');
      const line = eg.querySelector('.gs-edge-line');
      const arrow = eg.querySelector('.gs-edge-arrow');
      const badge = eg.querySelector('.gs-edge-badge-g');
      if (hit) hit.setAttribute('d', geom.pathD);
      if (line) line.setAttribute('d', geom.pathD);
      if (arrow) arrow.setAttribute('points', geom.arrowPoints);
      if (badge) badge.setAttribute('transform', `translate(${geom.mx.toFixed(1)}, ${geom.my.toFixed(1)})`);
    });

    // 3. Update group hulls
    const hullsLayer = svg.querySelector('#obs-hulls');
    if (hullsLayer) {
      hullsLayer.innerHTML = renderHullsSvg(modelCache, currentPositions, clusterBoxes);
    }
  }

  function animateToLayout(targetLayoutResult, shouldFit) {
    if (!modelCache) return;
    if (layoutRafId) cancelAnimationFrame(layoutRafId);

    const fromPos = {};
    const toPos = targetLayoutResult.positions;
    for (const n of modelCache.visibleNodes) {
      const cur = currentPositions[n.id];
      const dst = toPos[n.id] || { x: STAGE_W / 2, y: STAGE_H / 2 };
      fromPos[n.id] = cur ? { x: cur.x, y: cur.y } : { x: dst.x, y: dst.y };
    }

    // Update guides immediately
    if (rootEl) {
      const guidesEl = rootEl.querySelector('#obs-guides');
      if (guidesEl) guidesEl.innerHTML = renderGuidesSvg(targetLayoutResult.guides);
    }

    if (shouldFit) {
      fitToView(true, toPos);
    }

    const start = performance.now();
    const duration = 460;

    function step(now) {
      const raw = Math.min(1, (now - start) / duration);
      const t = 1 - Math.pow(1 - raw, 3); // easeOutCubic
      for (const n of modelCache.visibleNodes) {
        const a = fromPos[n.id];
        const b = toPos[n.id];
        if (!a || !b) continue;
        currentPositions[n.id] = {
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t
        };
      }
      updateSvgGeometryInPlace(raw >= 0.99 ? targetLayoutResult.clusterBoxes : null);
      if (raw < 1) {
        layoutRafId = requestAnimationFrame(step);
      } else {
        layoutRafId = null;
        updateSvgGeometryInPlace(targetLayoutResult.clusterBoxes);
      }
    }

    layoutRafId = requestAnimationFrame(step);
  }

  // =========================================================================
  // 10. SVG Layer Renderers (Guides, Group Hulls, Edges, Nodes)
  // =========================================================================

  function renderGuidesSvg(guides) {
    if (!guides || !guides.length) return '';
    return guides
      .map((g) => {
        if (g.type === 'orbit') {
          return `<ellipse class="gs-stage-guide" cx="${g.cx.toFixed(1)}" cy="${g.cy.toFixed(1)}" rx="${g.r.toFixed(1)}" ry="${(g.r * 0.86).toFixed(1)}" />`;
        }
        if (g.type === 'tier') {
          const x1 = typeof g.x1 === 'number' ? g.x1 : 36;
          const x2 = typeof g.x2 === 'number' ? g.x2 : STAGE_W - 36;
          return `
            <g>
              <line class="gs-stage-guide" x1="${x1.toFixed(1)}" y1="${g.y.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${g.y.toFixed(1)}" />
              <text class="gs-stage-guide-label" x="${(x1 + 6).toFixed(1)}" y="${(g.y - 7).toFixed(1)}">${esc(g.label)}</text>
            </g>
          `;
        }
        return '';
      })
      .join('');
  }

  function renderHullsSvg(model, posMap, clusterBoxes) {
    const hulls = computeGroupHulls(model, posMap, clusterBoxes);
    if (!hulls.length) return '';
    const isLight = obsTheme === 'light';
    return hulls
      .map((h) => {
        const fillOp = isLight ? 0.085 : 0.11;
        const strokeOp = isLight ? 0.34 : 0.38;
        const headFill = hexToRgba(h.group.color, isLight ? 0.14 : 0.22);
        const titleColor = isLight ? '#1f2328' : '#eef1f8';
        return `
          <g class="gs-hull-group" data-hull-group="${esc(h.group.id)}">
            <rect class="gs-hull-rect" x="${h.x.toFixed(1)}" y="${h.y.toFixed(1)}" width="${h.w.toFixed(1)}" height="${h.h.toFixed(1)}" rx="16"
              fill="${hexToRgba(h.group.color, fillOp)}" stroke="${hexToRgba(h.group.color, strokeOp)}" stroke-width="1.5" stroke-dasharray="${srvState.layout === 'clusters' ? 'none' : '6 4'}" />
            <rect class="gs-hull-header-bg" x="${(h.x + 10).toFixed(1)}" y="${(h.y + 8).toFixed(1)}" width="${Math.min(h.w - 20, Math.max(120, h.group.name.length * 7.4 + 56)).toFixed(1)}" height="24" rx="7" fill="${headFill}" />
            <g transform="translate(${(h.x + 23).toFixed(1)}, ${(h.y + 20).toFixed(1)})">${svgIconPaths(h.group.icon || 'cube', 13, h.group.color, 2.2)}</g>
            <text class="gs-hull-title" x="${(h.x + 35).toFixed(1)}" y="${(h.y + 24).toFixed(1)}" font-size="11.5" fill="${titleColor}">${esc(h.group.name)}</text>
            <text class="gs-hull-count" x="${(h.x + h.w - 14).toFixed(1)}" y="${(h.y + 24).toFixed(1)}" text-anchor="end" font-size="10.5" fill="${h.group.color}">${h.count}</text>
          </g>
        `;
      })
      .join('');
  }

  function renderEdgesSvg(model, posMap) {
    const isLight = obsTheme === 'light';
    return model.visibleEdges
      .map((e) => {
        const geom = computeEdgeGeometry(e, posMap, model.degree, model.allNodesMap, srvState.layout);
        if (!geom) return '';
        const isSel = selectedEdgeId === e.id;
        const isDepPriority = srvState.highlightDeps && (e.semantic === 'dependency' || e.semantic === 'blocker');
        const effectiveFlow = e.style === 'flow' || (srvState.showFlow && e.style !== 'dashed');
        const lineClass = effectiveFlow ? 'is-flow' : e.style === 'dashed' ? 'is-dashed' : '';
        const strokeWidth = isSel ? 3 : isDepPriority ? 2.5 : 1.75;
        const strokeOp = isSel || isDepPriority ? 0.96 : (isLight ? 0.68 : 0.64);
        const showCaption = isSel || isDepPriority;
        const captionText = e.label.length > 20 ? `${e.label.slice(0, 19)}…` : e.label;
        const captionW = Math.max(54, captionText.length * 6.1 + 14);

        const badgeHtml = srvState.showEdgeIcons
          ? `
            <g class="gs-edge-badge-g" transform="translate(${geom.mx.toFixed(1)}, ${geom.my.toFixed(1)})">
              <title>${esc(e.label)} (${esc((SEMANTIC_PRESETS[e.semantic] || {}).label || 'Связь')}) — клик для редактирования</title>
              <circle class="gs-edge-badge-circle" r="${isSel ? 12.5 : 10.5}" stroke="${e.color}" />
              ${svgIconPaths(e.icon || 'link', 11.5, e.color, 2.2)}
              <g class="gs-edge-caption" style="opacity:${showCaption ? 1 : 0};pointer-events:none" transform="translate(0, 19)">
                <rect class="gs-edge-caption-bg" x="${(-captionW / 2).toFixed(1)}" y="-8" width="${captionW.toFixed(1)}" height="16" rx="5" stroke="${hexToRgba(e.color, 0.45)}" />
                <text class="gs-edge-caption-text" x="0" y="3.2" text-anchor="middle">${esc(captionText)}</text>
              </g>
            </g>
          `
          : `
            <g class="gs-edge-badge-g" transform="translate(${geom.mx.toFixed(1)}, ${geom.my.toFixed(1)})">
              <g class="gs-edge-caption" style="opacity:${showCaption ? 1 : 0};pointer-events:none">
                <rect class="gs-edge-caption-bg" x="${(-captionW / 2).toFixed(1)}" y="-8" width="${captionW.toFixed(1)}" height="16" rx="5" stroke="${hexToRgba(e.color, 0.45)}" />
                <text class="gs-edge-caption-text" x="0" y="3.2" text-anchor="middle">${esc(captionText)}</text>
              </g>
            </g>
          `;

        return `
          <g class="gs-edge-group ${isSel ? 'is-selected' : ''}" data-edge-id="${esc(e.id)}" data-edge-src="${esc(e.source)}" data-edge-dst="${esc(e.target)}">
            <path class="gs-edge-hit" d="${geom.pathD}" />
            <path class="gs-edge-line ${lineClass}" d="${geom.pathD}" stroke="${e.color}" stroke-width="${strokeWidth}" stroke-opacity="${strokeOp}" />
            <polygon class="gs-edge-arrow" points="${geom.arrowPoints}" fill="${e.color}" fill-opacity="${Math.min(1, strokeOp + 0.16)}" />
            ${badgeHtml}
          </g>
        `;
      })
      .join('');
  }

  function renderNodesSvg(model, posMap) {
    return model.visibleNodes
      .map((n) => {
        const p = posMap[n.id];
        if (!p) return '';
        const r = getNodeRadius(n, model.degree);
        const col = n.groupColor || '#7b68ee';
        const isSel = selectedNodeId === n.id;
        const isPinned = pinnedNodeId === n.id;
        const deg = model.degree[n.id] || 0;
        const iconSize = Math.max(10, Math.round(r * 1.04));

        return `
          <g class="obs-node-group ${isSel ? 'is-selected' : ''} ${isPinned ? 'is-pinned' : ''}"
             data-obs-node="${esc(n.id)}" transform="translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})">
            <title>${esc(n.fullTitle)} · ${esc(n.groupName)} (${deg} связей · 2× клик — закрепить)</title>
            <circle class="gs-node-pin-ring" r="${(r + 10).toFixed(1)}" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="4 3" />
            <circle class="gs-node-halo" r="${(r + 7).toFixed(1)}" fill="${col}" />
            <circle class="gs-node-core" r="${r.toFixed(1)}" fill="${col}" />
            ${srvState.showNodeIcons ? svgIconPaths(n.icon, iconSize, '#ffffff', 2.2) : ''}
            <text class="gs-node-label" y="${(r + 16).toFixed(1)}" text-anchor="middle" font-size="${n.type === 'subtask' ? 10 : 11.5}">${esc(n.label)}</text>
          </g>
        `;
      })
      .join('');
  }

  // =========================================================================
  // 11. Focus & Hover Dimming
  // =========================================================================

  function applyFocusState() {
    if (!rootEl || !modelCache) return;
    const svg = rootEl.querySelector('#obs-svg');
    if (!svg) return;

    // 1. Pinned or Selected Edge focus (if pinnedEdgeId active, or hoveredEdgeId when nothing pinned)
    const activeEdgeId = pinnedEdgeId || (!pinnedNodeId ? hoveredEdgeId : null);
    if (activeEdgeId && modelCache.allEdgesMap[activeEdgeId]) {
      const edge = modelCache.allEdgesMap[activeEdgeId];
      const endSet = new Set([edge.source, edge.target]);
      const isPin = Boolean(pinnedEdgeId);

      svg.querySelectorAll('.obs-node-group').forEach((g) => {
        const nid = g.getAttribute('data-obs-node');
        const keep = endSet.has(nid);
        g.classList.toggle('gs-hidden-el', !keep && isPin && isolatePinned);
        g.classList.toggle('gs-deep-dimmed', !keep && isPin && !isolatePinned);
        g.classList.toggle('gs-dimmed', !keep && !isPin);
      });
      svg.querySelectorAll('.gs-edge-group').forEach((g) => {
        const eid = g.getAttribute('data-edge-id');
        const match = eid === activeEdgeId;
        g.classList.toggle('gs-hidden-el', !match && isPin && isolatePinned);
        g.classList.toggle('gs-deep-dimmed', !match && isPin && !isolatePinned);
        g.classList.toggle('gs-dimmed', !match && !isPin);
        const cap = g.querySelector('.gs-edge-caption');
        if (cap) cap.style.opacity = match ? '1' : '0';
      });
      return;
    }

    // 2. Pinned or Hovered Node focus
    const focusNodeId = pinnedNodeId || hoveredNodeId;
    const isPin = Boolean(pinnedNodeId && focusNodeId === pinnedNodeId);

    if (!focusNodeId) {
      svg.querySelectorAll('.obs-node-group, .gs-edge-group').forEach((el) => {
        el.classList.remove('gs-dimmed', 'gs-deep-dimmed', 'gs-hidden-el');
      });
      svg.querySelectorAll('.gs-edge-group').forEach((g) => {
        const eid = g.getAttribute('data-edge-id');
        const e = modelCache.allEdgesMap[eid];
        const keepCap = eid === selectedEdgeId || (srvState.highlightDeps && e && (e.semantic === 'dependency' || e.semantic === 'blocker'));
        const cap = g.querySelector('.gs-edge-caption');
        if (cap) cap.style.opacity = keepCap ? '1' : '0';
      });
      return;
    }

    const neighbors = new Set([focusNodeId]);
    for (const e of modelCache.visibleEdges) {
      if (e.source === focusNodeId) neighbors.add(e.target);
      if (e.target === focusNodeId) neighbors.add(e.source);
    }

    svg.querySelectorAll('.obs-node-group').forEach((g) => {
      const nid = g.getAttribute('data-obs-node');
      const rel = neighbors.has(nid);
      g.classList.toggle('gs-hidden-el', !rel && isPin && isolatePinned);
      g.classList.toggle('gs-deep-dimmed', !rel && isPin && !isolatePinned);
      g.classList.toggle('gs-dimmed', !rel && !isPin);
    });

    svg.querySelectorAll('.gs-edge-group').forEach((g) => {
      const s = g.getAttribute('data-edge-src');
      const d = g.getAttribute('data-edge-dst');
      const rel = s === focusNodeId || d === focusNodeId;
      g.classList.toggle('gs-hidden-el', !rel && isPin && isolatePinned);
      g.classList.toggle('gs-deep-dimmed', !rel && isPin && !isolatePinned);
      g.classList.toggle('gs-dimmed', !rel && !isPin);
      const cap = g.querySelector('.gs-edge-caption');
      if (cap) cap.style.opacity = rel ? '1' : '0';
    });
  }

  // =========================================================================
  // 12. Left Sidebar HTML Builders (Группы | Связи | Шаблоны)
  // =========================================================================

  function renderIconPickerGridHtml(selectedIcon, actionAttr, compact) {
    return `
      <div class="gs-icon-grid ${compact ? 'compact' : ''}">
        ${VECTOR_ICON_LIST.map((iconKey) => {
          const meta = VECTOR_ICON_META[iconKey];
          return `
            <button type="button" class="gs-icon-choice ${selectedIcon === iconKey ? 'active' : ''}"
              ${actionAttr}="${esc(iconKey)}" title="${esc(meta.label)}">
              ${htmlIcon(iconKey, compact ? 13 : 14)}
            </button>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderGroupsTabHtml(model) {
    const hiddenSet = new Set(srvState.hiddenGroupIds || []);
    const q = searchQuery.trim().toLowerCase();

    const groupFormHtml = showGroupForm
      ? `
        <div class="gs-inline-card" id="gs-group-form">
          <div class="gs-inline-card-title">
            <span>${editingGroupId ? 'Редактировать группу' : 'Новая группа'}</span>
            <button type="button" class="gs-icon-btn" data-gs-action="close-group-form">${htmlIcon('close', 13)}</button>
          </div>
          <div class="gs-field">
            <label class="gs-field-label">Название</label>
            <input type="text" class="gs-input" id="gs-group-name-input" placeholder="Например: Сезон 2 · PvP" value="${esc(groupFormDraft.name)}" />
          </div>
          <div class="gs-field">
            <label class="gs-field-label">Цвет группы</label>
            <div class="gs-swatch-row">
              ${GROUP_SWATCHES.map((c) => `
                <button type="button" class="gs-swatch ${groupFormDraft.color === c ? 'active' : ''}"
                  style="background:${c}" data-gs-group-color="${c}" title="${c}"></button>
              `).join('')}
            </div>
          </div>
          <div class="gs-field">
            <label class="gs-field-label">Иконка группы</label>
            ${renderIconPickerGridHtml(groupFormDraft.icon, 'data-gs-group-icon', true)}
          </div>
          <div style="display:flex;gap:6px">
            <button type="button" class="gs-btn primary full" data-gs-action="save-group-form">
              ${editingGroupId ? 'Сохранить' : 'Создать группу'}
            </button>
          </div>
        </div>
      `
      : '';

    const groupsHtml = srvState.groups
      .map((g) => {
        const filteredMembers = model.groupActiveMembers[g.id] || [];
        const isHidden = hiddenSet.has(g.id) || (srvState.soloGroupId && srvState.soloGroupId !== g.id);
        const isSolo = srvState.soloGroupId === g.id;
        const isCollapsed = collapsedGroupIds.has(g.id) && !q;

        const membersHtml = isCollapsed
          ? ''
          : `
            <div class="gs-group-nodes">
              ${
                filteredMembers.length
                  ? filteredMembers
                      .map((n) => {
                        const isSel = selectedNodeId === n.id;
                        const isPin = pinnedNodeId === n.id;
                        const deg = model.degree[n.id] || 0;
                        const taskObj = n.refType === 'task' ? model.taskMap[n.refId] : null;
                        const subs = (taskObj && taskObj.subtasks) || [];
                        const subsOpen = expandedTaskSubIds.has(n.id);
                        return `
                          <div>
                            <div class="gs-node-row ${isSel ? 'active' : ''} ${isPin ? 'is-pinned' : ''}" data-gs-select-node="${esc(n.id)}" title="${esc(n.fullTitle)}">
                              ${
                                subs.length
                                  ? `<button type="button" class="gs-icon-btn" style="width:16px;height:16px" data-gs-toggle-subs="${esc(n.id)}" title="Подзадачи">${htmlIcon(subsOpen ? 'chevDown' : 'chevRight', 11)}</button>`
                                  : ''
                              }
                              <span class="gs-node-ico-dot" style="background:${g.color}">${htmlIcon(n.icon, 11)}</span>
                              <span class="gs-node-row-label">${esc(n.label)}</span>
                              <span class="gs-node-deg">${deg}</span>
                              <button type="button" class="gs-icon-btn ${isPin ? 'active' : ''}" data-gs-pin-node="${esc(n.id)}" title="${isPin ? 'Открепить' : 'Закрепить связи'}">
                                ${htmlIcon('pin', 11)}
                              </button>
                            </div>
                            ${
                              subs.length && subsOpen
                                ? `<div class="gs-subtask-list">
                                    ${subs
                                      .map(
                                        (st) => `
                                      <label class="gs-subtask-item ${st.done ? 'is-done' : ''}">
                                        <input type="checkbox" ${st.done ? 'checked' : ''} data-gs-subtask-task="${esc(taskObj.id)}" data-gs-subtask-id="${esc(st.id)}" />
                                        <span class="gs-node-row-label">${esc(st.code)} ${esc(st.title)}</span>
                                      </label>
                                    `
                                      )
                                      .join('')}
                                  </div>`
                                : ''
                            }
                          </div>
                        `;
                      })
                      .join('')
                  : `<div style="padding:6px 8px;font-size:11px;color:var(--gs-text-muted)">Нет узлов в группе</div>`
              }
            </div>
          `;

        return `
          <div class="gs-group-card ${isHidden ? 'is-hidden-group' : ''} ${isSolo ? 'is-solo' : ''}">
            <div class="gs-group-head" data-gs-toggle-group-collapse="${esc(g.id)}">
              <span style="display:inline-flex;color:var(--gs-text-muted)">${htmlIcon(isCollapsed ? 'chevRight' : 'chevDown', 12)}</span>
              <span class="gs-group-badge" style="background:${g.color}">${htmlIcon(g.icon || 'cube', 12)}</span>
              <span class="gs-group-name" title="${esc(g.name)}">${esc(g.name)}</span>
              <span class="gs-group-count">${filteredMembers.length}</span>
              <div class="gs-group-actions">
                <button type="button" class="gs-icon-btn ${isSolo ? 'active' : ''}" data-gs-solo-group="${esc(g.id)}" title="${isSolo ? 'Показать все группы' : 'Только эта группа (Соло)'}">${htmlIcon('focus', 12)}</button>
                <button type="button" class="gs-icon-btn" data-gs-eye-group="${esc(g.id)}" title="${hiddenSet.has(g.id) ? 'Показать группу' : 'Скрыть группу'}">${htmlIcon(hiddenSet.has(g.id) ? 'eyeOff' : 'eye', 12)}</button>
                <button type="button" class="gs-icon-btn" data-gs-edit-group="${esc(g.id)}" title="Настроить группу">${htmlIcon('edit', 11)}</button>
                ${
                  !g.isDefault
                    ? `<button type="button" class="gs-icon-btn danger" data-gs-delete-group="${esc(g.id)}" title="Удалить группу">${htmlIcon('trash', 11)}</button>`
                    : ''
                }
              </div>
            </div>
            ${membersHtml}
          </div>
        `;
      })
      .join('');

    return `
      <div class="gs-section-actions">
        <button type="button" class="gs-btn primary sm" style="flex:1" data-gs-action="open-group-form">${htmlIcon('plus', 12)} Группа</button>
        <button type="button" class="gs-btn sm ${srvState.showSubtasks ? 'active' : ''}" data-gs-action="toggle-subtasks" title="Показать/скрыть подзадачи на графе">Подзадачи</button>
      </div>
      ${groupFormHtml}
      ${groupsHtml}
    `;
  }

  function renderEdgesTabHtml(model) {
    const q = searchQuery.trim().toLowerCase();
    const baseEdges = model.visibleEdges;
    const filteredEdges = baseEdges.filter((e) => {
      if (edgeTypeFilter !== 'all' && e.semantic !== edgeTypeFilter) return false;
      if (!q) return true;
      const sn = model.allNodesMap[e.source];
      const tn = model.allNodesMap[e.target];
      const hay = `${e.label} ${sn ? sn.fullTitle : ''} ${tn ? tn.fullTitle : ''}`.toLowerCase();
      return hay.includes(q);
    });

    const edgeCreatorHtml = showEdgeForm
      ? `
        <div class="gs-inline-card" id="gs-edge-form">
          <div class="gs-inline-card-title">
            <span>Новая связь</span>
            <button type="button" class="gs-icon-btn" data-gs-action="close-edge-form">${htmlIcon('close', 13)}</button>
          </div>
          <div class="gs-field">
            <label class="gs-field-label">Источник</label>
            <select class="gs-select" id="gs-edge-src-select">
              ${model.allNodes.map((n) => `<option value="${esc(n.id)}" ${edgeFormDraft.source === n.id ? 'selected' : ''}>${esc(n.label)}</option>`).join('')}
            </select>
          </div>
          <div class="gs-field">
            <label class="gs-field-label">Цель</label>
            <select class="gs-select" id="gs-edge-dst-select">
              ${model.allNodes.map((n) => `<option value="${esc(n.id)}" ${edgeFormDraft.target === n.id ? 'selected' : ''}>${esc(n.label)}</option>`).join('')}
            </select>
          </div>
          <div class="gs-field">
            <label class="gs-field-label">Тип и цвет</label>
            <div class="gs-semantic-grid">
              ${SEMANTIC_ORDER.map((key) => {
                const p = SEMANTIC_PRESETS[key];
                const act = edgeFormDraft.semantic === key;
                return `
                  <button type="button" class="gs-semantic-pill ${act ? 'active' : ''}"
                    style="${act ? `background:${p.color};border-color:${p.color}` : ''}"
                    data-gs-new-edge-semantic="${key}">
                    <span class="gs-chip-dot" style="background:${act ? '#fff' : p.color}"></span>${esc(p.label)}
                  </button>
                `;
              }).join('')}
            </div>
          </div>
          <div class="gs-field">
            <label class="gs-field-label">Подпись связи</label>
            <input type="text" class="gs-input" id="gs-edge-label-input" placeholder="Например: запускает ивент" value="${esc(edgeFormDraft.label)}" />
          </div>
          <div class="gs-field">
            <label class="gs-field-label">Стиль линии</label>
            <div class="gs-style-seg">
              ${[
                { id: 'solid', label: 'Сплошная' },
                { id: 'dashed', label: 'Пунктир' },
                { id: 'flow', label: 'Поток' }
              ]
                .map(
                  (st) => `
                <button type="button" class="gs-style-btn ${edgeFormDraft.style === st.id ? 'active' : ''}" data-gs-new-edge-style="${st.id}">${st.label}</button>
              `
                )
                .join('')}
            </div>
          </div>
          <div class="gs-field">
            <label class="gs-field-label">Иконка на связи</label>
            ${renderIconPickerGridHtml(edgeFormDraft.icon, 'data-gs-new-edge-icon', true)}
          </div>
          <button type="button" class="gs-btn primary full" data-gs-action="create-edge">Добавить связь</button>
        </div>
      `
      : '';

    const styleLabels = { solid: 'Линия', dashed: 'Пунктир', flow: 'Поток' };

    const edgesListHtml = filteredEdges.length
      ? filteredEdges
          .map((e) => {
            const sn = model.allNodesMap[e.source];
            const tn = model.allNodesMap[e.target];
            const isSel = selectedEdgeId === e.id;
            return `
              <div class="gs-edge-card ${isSel ? 'active' : ''}" data-gs-select-edge="${esc(e.id)}">
                <span class="gs-edge-badge" style="background:${e.color}">${htmlIcon(e.icon, 13)}</span>
                <div class="gs-edge-card-body">
                  <div class="gs-edge-card-title">
                    <span>${esc(e.label)}</span>
                    <span class="gs-edge-style-tag">${styleLabels[e.style] || 'Линия'}</span>
                  </div>
                  <div class="gs-edge-card-path" title="${esc(sn ? sn.label : '')} → ${esc(tn ? tn.label : '')}">
                    ${esc(sn ? sn.label : e.source)} → ${esc(tn ? tn.label : e.target)}
                  </div>
                </div>
                ${
                  e.isCustom
                    ? `<button type="button" class="gs-icon-btn danger" data-gs-delete-edge="${esc(e.id)}" title="Удалить связь">${htmlIcon('trash', 12)}</button>`
                    : ''
                }
              </div>
            `;
          })
          .join('')
      : `<div class="gs-empty-state">Связей по этому фильтру нет.<br/>Нажмите «+ Новая связь», чтобы создать свою.</div>`;

    return `
      <div class="gs-section-actions">
        <button type="button" class="gs-btn primary sm full" data-gs-action="open-edge-form">${htmlIcon('plus', 12)} Новая связь</button>
      </div>
      ${edgeCreatorHtml}
      <div class="gs-filter-chips">
        <button type="button" class="gs-chip ${edgeTypeFilter === 'all' ? 'active' : ''}" data-gs-edge-filter="all">Все (${baseEdges.length})</button>
        ${SEMANTIC_ORDER.map((k) => {
          const p = SEMANTIC_PRESETS[k];
          return `
            <button type="button" class="gs-chip ${edgeTypeFilter === k ? 'active' : ''}" data-gs-edge-filter="${k}">
              <span class="gs-chip-dot" style="background:${p.color}"></span>${esc(p.label)}
            </button>
          `;
        }).join('')}
      </div>
      <div style="display:flex;flex-direction:column;gap:5px">${edgesListHtml}</div>
    `;
  }

  function renderTemplatesTabHtml() {
    const layoutNameById = {};
    for (const m of LAYOUT_MODES) layoutNameById[m.id] = m.label;

    const saveFormHtml = showSaveTemplateForm
      ? `
        <div class="gs-inline-card">
          <div class="gs-inline-card-title">
            <span>Сохранить текущий шаблон</span>
            <button type="button" class="gs-icon-btn" data-gs-action="close-save-tpl">${htmlIcon('close', 13)}</button>
          </div>
          <div class="gs-field">
            <label class="gs-field-label">Название шаблона</label>
            <input type="text" class="gs-input" id="gs-tpl-name-input" placeholder="Например: Спринт · Релиз 0.21" value="${esc(saveTemplateName)}" />
          </div>
          <button type="button" class="gs-btn primary full" data-gs-action="confirm-save-tpl">${htmlIcon('save', 12)} Сохранить</button>
        </div>
      `
      : `<button type="button" class="gs-btn primary sm full" data-gs-action="open-save-tpl">${htmlIcon('plus', 12)} Сохранить текущий как шаблон</button>`;

    const builtInHtml = BUILTIN_TEMPLATES.map((tpl) => {
      const active = srvState.activeTemplateId === tpl.id;
      return `
        <div class="gs-tpl-card ${active ? 'active' : ''}" data-gs-apply-tpl="${esc(tpl.id)}">
          <div class="gs-tpl-top">
            <span class="gs-tpl-name">${htmlIcon(tpl.icon, 13)} ${esc(tpl.name)}</span>
            <span class="gs-tpl-pill">${esc(layoutNameById[tpl.layout] || tpl.layout)}</span>
          </div>
          <div class="gs-tpl-desc">${esc(tpl.desc)}</div>
        </div>
      `;
    }).join('');

    const customHtml = customTemplates.length
      ? customTemplates
          .map((tpl) => {
            const active = srvState.activeTemplateId === tpl.id;
            return `
              <div class="gs-tpl-card ${active ? 'active' : ''}" data-gs-apply-custom-tpl="${esc(tpl.id)}">
                <div class="gs-tpl-top">
                  <span class="gs-tpl-name">${htmlIcon('sparkle', 13)} ${esc(tpl.name)}</span>
                  <div style="display:inline-flex;align-items:center;gap:4px">
                    <span class="gs-tpl-pill">${esc(layoutNameById[tpl.config.layout] || tpl.config.layout)}</span>
                    <button type="button" class="gs-icon-btn danger" data-gs-delete-custom-tpl="${esc(tpl.id)}" title="Удалить шаблон">${htmlIcon('trash', 11)}</button>
                  </div>
                </div>
                <div class="gs-tpl-desc">Сохранён пользователем · ${(tpl.config.groups || []).length} групп</div>
              </div>
            `;
          })
          .join('')
      : `<div style="font-size:11px;color:var(--gs-text-muted);padding:4px 2px">Пока нет пользовательских шаблонов</div>`;

    const toggles = [
      { key: 'showHulls', label: 'Контуры групп' },
      { key: 'showEdgeIcons', label: 'Иконки на связях' },
      { key: 'showNodeIcons', label: 'Иконки на узлах' },
      { key: 'showFlow', label: 'Поток связей' },
      { key: 'showSubtasks', label: 'Показывать подзадачи' }
    ];

    return `
      ${saveFormHtml}
      <div class="gs-subhead"><span>Встроенные шаблоны</span><span>${BUILTIN_TEMPLATES.length}</span></div>
      <div style="display:flex;flex-direction:column;gap:6px">${builtInHtml}</div>
      <div class="gs-subhead" style="margin-top:4px"><span>Мои шаблоны</span><span>${customTemplates.length}</span></div>
      <div style="display:flex;flex-direction:column;gap:6px">${customHtml}</div>
      <div class="gs-subhead" style="margin-top:4px"><span>Визуальные эффекты</span></div>
      <div class="gs-toggle-list">
        ${toggles
          .map(
            (tg) => `
          <div class="gs-toggle-row" data-gs-toggle-flag="${tg.key}">
            <span>${tg.label}</span>
            <span class="gs-switch ${srvState[tg.key] ? 'on' : ''}"></span>
          </div>
        `
          )
          .join('')}
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:4px">
        <button type="button" class="gs-btn sm" data-gs-action="reset-layout">${htmlIcon('rotate', 11)} Сбросить раскладку</button>
        <button type="button" class="gs-btn sm danger" data-gs-action="reset-all">Сбросить всё</button>
      </div>
    `;
  }

  // =========================================================================
  // 13. Collapsible Right Inspector (Node Mode + Connection/Edge Mode)
  // =========================================================================

  function renderInspectorHtml(model) {
    if (!inspectorOpen || isPresentation) return '';

    // Mode A: Selected Edge / Connection Inspector
    if (selectedEdgeId && model.allEdgesMap[selectedEdgeId]) {
      const edge = model.allEdgesMap[selectedEdgeId];
      const srcNode = model.allNodesMap[edge.source];
      const dstNode = model.allNodesMap[edge.target];
      const isPin = pinnedEdgeId === edge.id;

      return `
        <aside class="gs-inspector" id="gs-inspector">
          <div class="gs-insp-head">
            <span class="gs-insp-type-pill" style="background:${edge.color}">
              ${htmlIcon(edge.icon, 12)} ${esc((SEMANTIC_PRESETS[edge.semantic] || {}).label || 'Связь')}
            </span>
            <button type="button" class="gs-icon-btn" data-gs-action="close-inspector" title="Скрыть инспектор">${htmlIcon('close', 14)}</button>
          </div>

          <div class="gs-edge-endpoints">
            <button type="button" class="gs-endpoint-btn" data-gs-select-node="${esc(edge.source)}" title="${esc(srcNode ? srcNode.fullTitle : '')}">
              ${esc(srcNode ? srcNode.label : edge.source)}
            </button>
            <span style="color:${edge.color};font-weight:700">→</span>
            <button type="button" class="gs-endpoint-btn" data-gs-select-node="${esc(edge.target)}" title="${esc(dstNode ? dstNode.fullTitle : '')}">
              ${esc(dstNode ? dstNode.label : edge.target)}
            </button>
          </div>

          <div class="gs-field">
            <label class="gs-field-label">Подпись связи</label>
            <input type="text" class="gs-input" id="gs-insp-edge-label" value="${esc(edge.label)}" placeholder="Название связи..." />
          </div>

          <div class="gs-insp-section">
            <div class="gs-insp-section-title"><span>Семантика и цвет</span></div>
            <div class="gs-semantic-grid">
              ${SEMANTIC_ORDER.map((key) => {
                const p = SEMANTIC_PRESETS[key];
                const act = edge.semantic === key;
                return `
                  <button type="button" class="gs-semantic-pill ${act ? 'active' : ''}"
                    style="${act ? `background:${p.color};border-color:${p.color}` : ''}"
                    data-gs-edge-semantic="${key}">
                    <span class="gs-chip-dot" style="background:${act ? '#fff' : p.color}"></span>${esc(p.label)}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div class="gs-insp-section">
            <div class="gs-insp-section-title"><span>Стиль линии</span></div>
            <div class="gs-style-seg">
              ${[
                { id: 'solid', label: 'Сплошная' },
                { id: 'dashed', label: 'Пунктир' },
                { id: 'flow', label: 'Поток' }
              ]
                .map(
                  (st) => `
                <button type="button" class="gs-style-btn ${edge.style === st.id ? 'active' : ''}" data-gs-edge-style="${st.id}">${st.label}</button>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="gs-insp-section">
            <div class="gs-insp-section-title"><span>Иконка на связи (24)</span></div>
            ${renderIconPickerGridHtml(edge.icon, 'data-gs-edge-icon', false)}
          </div>

          <div class="gs-insp-section">
            <div class="gs-insp-actions-row">
              <button type="button" class="gs-btn sm" data-gs-action="reverse-edge">${htmlIcon('swap', 12)} Развернуть</button>
              <button type="button" class="gs-btn sm ${isPin ? 'active' : ''}" data-gs-action="pin-edge">${htmlIcon('pin', 12)} ${isPin ? 'Открепить' : 'Фокус'}</button>
            </div>
            ${
              edge.isCustom
                ? `<button type="button" class="gs-btn sm danger full" data-gs-delete-edge="${esc(edge.id)}">${htmlIcon('trash', 12)} Удалить связь</button>`
                : `<button type="button" class="gs-btn sm full" data-gs-action="hide-builtin-edge">${htmlIcon('eyeOff', 12)} Скрыть эту связь</button>`
            }
          </div>
        </aside>
      `;
    }

    // Mode B: Selected Node Inspector
    const node = (selectedNodeId && model.allNodesMap[selectedNodeId]) || model.visibleNodes[0];
    if (!node) return '';

    const incoming = model.allEdges.filter((e) => e.target === node.id);
    const outgoing = model.allEdges.filter((e) => e.source === node.id);
    const isPin = pinnedNodeId === node.id;
    const taskObj =
      node.refType === 'task'
        ? model.taskMap[node.refId]
        : node.refType === 'subtask'
        ? model.taskMap[node.parentTaskId]
        : null;

    const openEntityBtn =
      node.refType === 'kb'
        ? `<button type="button" class="gs-btn primary full" data-gs-open-kb="${esc(node.refId)}">${htmlIcon('external', 12)} Открыть в Базе знаний</button>`
        : taskObj
        ? `<button type="button" class="gs-btn primary full" data-gs-open-task="${esc(taskObj.id)}">${htmlIcon('external', 12)} Открыть задачу ${esc(taskObj.code || '')}</button>`
        : '';

    const quickConnectHtml = showQuickConnectInInspector
      ? `
        <div class="gs-inline-card">
          <div class="gs-inline-card-title">
            <span>Добавить связь от узла</span>
            <button type="button" class="gs-icon-btn" data-gs-action="close-quick-connect">${htmlIcon('close', 12)}</button>
          </div>
          <select class="gs-select" id="gs-qc-target">
            ${model.allNodes
              .filter((x) => x.id !== node.id)
              .map((x) => `<option value="${esc(x.id)}" ${quickConnectDraft.target === x.id ? 'selected' : ''}>→ ${esc(x.label)}</option>`)
              .join('')}
          </select>
          <select class="gs-select" id="gs-qc-semantic">
            ${SEMANTIC_ORDER.map((k) => `<option value="${k}" ${quickConnectDraft.semantic === k ? 'selected' : ''}>${esc(SEMANTIC_PRESETS[k].label)}</option>`).join('')}
          </select>
          <input type="text" class="gs-input" id="gs-qc-label" placeholder="Подпись (опционально)" value="${esc(quickConnectDraft.label)}" />
          <button type="button" class="gs-btn primary sm full" data-gs-action="submit-quick-connect">Создать связь</button>
        </div>
      `
      : '';

    return `
      <aside class="gs-inspector" id="gs-inspector">
        <div class="gs-insp-head">
          <span class="gs-insp-type-pill" style="background:${node.groupColor}">
            ${htmlIcon(node.icon, 12)} ${esc(node.badge || node.groupName)}
          </span>
          <button type="button" class="gs-icon-btn" data-gs-action="close-inspector" title="Скрыть инспектор">${htmlIcon('close', 14)}</button>
        </div>

        <div>
          <h3 class="gs-insp-title">${esc(node.fullTitle)}</h3>
          ${node.summary ? `<p class="gs-insp-desc" style="margin-top:4px">${esc(node.summary)}</p>` : ''}
        </div>

        <div class="gs-insp-actions-row">
          <button type="button" class="gs-btn sm ${isPin ? 'active' : ''}" data-gs-pin-node="${esc(node.id)}">${htmlIcon('pin', 12)} ${isPin ? 'Открепить' : 'Закрепить'}</button>
          <button type="button" class="gs-btn sm" data-gs-action="open-quick-connect">${htmlIcon('plus', 12)} Связь от узла</button>
        </div>

        ${quickConnectHtml}

        <div class="gs-insp-section">
          <div class="gs-insp-section-title"><span>Группа узла</span></div>
          <select class="gs-select" id="gs-insp-node-group" data-gs-node-group-for="${esc(node.id)}">
            ${srvState.groups.map((g) => `<option value="${esc(g.id)}" ${node.groupId === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}
          </select>
        </div>

        <div class="gs-insp-section">
          <div class="gs-insp-section-title"><span>Иконка узла (24)</span></div>
          ${renderIconPickerGridHtml(node.icon, 'data-gs-node-icon', false)}
        </div>

        ${
          taskObj && (taskObj.subtasks || []).length
            ? `
              <div class="gs-insp-section">
                <div class="gs-insp-section-title">
                  <span>Подзадачи</span>
                  <span class="gs-mono">${taskObj.subtasks.filter((s) => s.done).length}/${taskObj.subtasks.length}</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:3px">
                  ${taskObj.subtasks
                    .map(
                      (st) => `
                    <label class="gs-subtask-item ${st.done ? 'is-done' : ''}">
                      <input type="checkbox" ${st.done ? 'checked' : ''} data-gs-subtask-task="${esc(taskObj.id)}" data-gs-subtask-id="${esc(st.id)}" />
                      <span class="gs-node-row-label">${esc(st.code)} ${esc(st.title)}</span>
                    </label>
                  `
                    )
                    .join('')}
                </div>
              </div>
            `
            : ''
        }

        ${
          incoming.length
            ? `
              <div class="gs-insp-section">
                <div class="gs-insp-section-title"><span>Входящие связи</span><span class="gs-mono">${incoming.length}</span></div>
                <div style="display:flex;flex-direction:column;gap:4px">
                  ${incoming
                    .map((e) => {
                      const nb = model.allNodesMap[e.source];
                      return `
                        <button type="button" class="gs-insp-link-btn" data-gs-select-edge="${esc(e.id)}">
                          <span class="gs-insp-link-main">
                            <span style="color:${e.color};display:inline-flex">${htmlIcon(e.icon, 12)}</span>
                            <span>← ${esc(nb ? nb.label : e.source)}</span>
                          </span>
                          <span class="gs-insp-link-meta">${esc(e.label)}</span>
                        </button>
                      `;
                    })
                    .join('')}
                </div>
              </div>
            `
            : ''
        }

        ${
          outgoing.length
            ? `
              <div class="gs-insp-section">
                <div class="gs-insp-section-title"><span>Исходящие связи</span><span class="gs-mono">${outgoing.length}</span></div>
                <div style="display:flex;flex-direction:column;gap:4px">
                  ${outgoing
                    .map((e) => {
                      const nb = model.allNodesMap[e.target];
                      return `
                        <button type="button" class="gs-insp-link-btn" data-gs-select-edge="${esc(e.id)}">
                          <span class="gs-insp-link-main">
                            <span style="color:${e.color};display:inline-flex">${htmlIcon(e.icon, 12)}</span>
                            <span>→ ${esc(nb ? nb.label : e.target)}</span>
                          </span>
                          <span class="gs-insp-link-meta">${esc(e.label)}</span>
                        </button>
                      `;
                    })
                    .join('')}
                </div>
              </div>
            `
            : ''
        }

        ${openEntityBtn ? `<div style="margin-top:auto;padding-top:6px">${openEntityBtn}</div>` : ''}
      </aside>
    `;
  }

  // =========================================================================
  // 14. Top Floating Toolbar & Bottom Stack (Pinned Bar + Interactive Legend)
  // =========================================================================

  function renderFloatingBarHtml() {
    if (isPresentation) {
      return `
        <div class="gs-floating-bar">
          <div class="gs-bar-group">
            <span class="gs-pres-badge">${htmlIcon('presentation', 13)} Режим презентации</span>
            <span class="gs-bar-sep"></span>
            ${LAYOUT_MODES.map(
              (m) => `
              <button type="button" class="gs-bar-btn ${srvState.layout === m.id ? 'active' : ''}" data-gs-layout="${m.id}" title="${esc(m.hint)}">${esc(m.label)}</button>
            `
            ).join('')}
          </div>
          <div class="gs-bar-group">
            <button type="button" class="gs-bar-btn icon-only" data-gs-zoom="out" title="Отдалить">−</button>
            <span class="gs-zoom-readout" id="gs-zoom-readout">${Math.round(zoom * 100)}%</span>
            <button type="button" class="gs-bar-btn icon-only" data-gs-zoom="in" title="Приблизить">+</button>
            <button type="button" class="gs-bar-btn" data-gs-zoom="fit" title="По размеру">${htmlIcon('fit', 12)} По размеру</button>
            <span class="gs-bar-sep"></span>
            <button type="button" class="gs-bar-btn active" data-gs-action="toggle-presentation" title="Выйти из режима презентации (Esc)">${htmlIcon('close', 12)} Выход (Esc)</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="gs-floating-bar">
        <div class="gs-bar-group">
          <button type="button" class="gs-bar-btn gs-mobile-only ${mobileTreeOpen ? 'active' : ''}" data-gs-action="toggle-mobile-tree" title="Боковая панель">${htmlIcon('menu', 13)} Панель</button>
          ${LAYOUT_MODES.map(
            (m) => `
            <button type="button" class="gs-bar-btn ${srvState.layout === m.id ? 'active' : ''}" data-gs-layout="${m.id}" title="${esc(m.hint)}">${esc(m.label)}</button>
          `
          ).join('')}
        </div>

        <div class="gs-bar-group">
          <button type="button" class="gs-bar-btn ${srvState.showHulls || srvState.layout === 'clusters' ? 'active' : ''}" data-gs-toggle-flag="showHulls" title="Показать визуальные контуры групп">${htmlIcon('layers', 12)} Контуры</button>
          <button type="button" class="gs-bar-btn ${srvState.showEdgeIcons ? 'active' : ''}" data-gs-toggle-flag="showEdgeIcons" title="Иконки на связях">${htmlIcon('link', 12)} Иконки связей</button>
          <button type="button" class="gs-bar-btn ${srvState.showFlow ? 'active' : ''}" data-gs-toggle-flag="showFlow" title="Анимация потока связей">${htmlIcon('sync', 12)} Поток</button>
          <span class="gs-bar-sep"></span>
          <button type="button" class="gs-bar-btn" data-gs-action="toggle-presentation" title="Чистый полноэкранный режим для презентаций">${htmlIcon('presentation', 12)} Презентация</button>
        </div>

        <div class="gs-bar-group">
          <button type="button" class="gs-bar-btn icon-only ${obsTheme === 'light' ? 'active' : ''}" data-gs-theme="light" title="Светлая сцена">${htmlIcon('sun', 13)}</button>
          <button type="button" class="gs-bar-btn icon-only ${obsTheme === 'dark' ? 'active' : ''}" data-gs-theme="dark" title="Тёмная сцена">${htmlIcon('moon', 13)}</button>
          <span class="gs-bar-sep"></span>
          <button type="button" class="gs-bar-btn icon-only" data-gs-zoom="out" title="Отдалить">−</button>
          <button type="button" class="gs-bar-btn" data-gs-zoom="reset" title="100%" style="padding:5px 6px"><span class="gs-zoom-readout" id="gs-zoom-readout">${Math.round(zoom * 100)}%</span></button>
          <button type="button" class="gs-bar-btn icon-only" data-gs-zoom="in" title="Приблизить">+</button>
          <button type="button" class="gs-bar-btn" data-gs-zoom="fit" title="Вписать граф по размеру">${htmlIcon('fit', 12)} По размеру</button>
          <span class="gs-bar-sep"></span>
          <button type="button" class="gs-bar-btn ${inspectorOpen ? 'active' : ''}" data-gs-action="toggle-inspector" title="Инспектор узла / связи">${htmlIcon('sliders', 12)} Инспектор</button>
        </div>
      </div>
    `;
  }

  function renderPinnedBannerHtml(model) {
    if (pinnedEdgeId && model.allEdgesMap[pinnedEdgeId]) {
      const e = model.allEdgesMap[pinnedEdgeId];
      const s = model.allNodesMap[e.source];
      const t = model.allNodesMap[e.target];
      return `
        <div class="gs-pinned-bar">
          <span style="display:inline-flex;align-items:center;gap:5px;color:#f59e0b;font-weight:650">${htmlIcon('pin', 12)} Связь:</span>
          <span>${esc(s ? s.label : e.source)} → ${esc(t ? t.label : e.target)}</span>
          <span style="opacity:0.7">(${esc(e.label)})</span>
          <button type="button" class="gs-btn sm ${isolatePinned ? 'active' : ''}" data-gs-action="toggle-isolate">Скрыть остальные</button>
          <button type="button" class="gs-btn sm" data-gs-action="clear-pin">Открепить ×</button>
        </div>
      `;
    }
    if (pinnedNodeId && model.allNodesMap[pinnedNodeId]) {
      const n = model.allNodesMap[pinnedNodeId];
      return `
        <div class="gs-pinned-bar">
          <span style="display:inline-flex;align-items:center;gap:5px;color:#f59e0b;font-weight:650">${htmlIcon('pin', 12)} Закреплено:</span>
          <span>«${esc(n.label)}»</span>
          <span class="gs-mono" style="opacity:0.72">· ${model.degree[n.id] || 0} связей</span>
          <button type="button" class="gs-btn sm ${isolatePinned ? 'active' : ''}" data-gs-action="toggle-isolate">Скрыть остальные</button>
          <button type="button" class="gs-btn sm" data-gs-action="clear-pin">Открепить ×</button>
        </div>
      `;
    }
    return '';
  }

  function renderLegendHtml(model) {
    const hiddenSet = new Set(srvState.hiddenGroupIds || []);
    return `
      <div class="gs-legend">
        ${srvState.groups
          .map((g) => {
            const cnt = (model.groupActiveMembers[g.id] || []).length;
            const isHidden = hiddenSet.has(g.id) || (srvState.soloGroupId && srvState.soloGroupId !== g.id);
            return `
              <span class="gs-legend-item ${isHidden ? 'is-hidden' : ''}" data-gs-eye-group="${esc(g.id)}" title="Клик — скрыть/показать группу «${esc(g.name)}»">
                <span class="gs-legend-dot" style="background:${g.color}"></span>
                <span>${esc(g.name)}</span>
                <span class="gs-mono" style="opacity:0.65;font-size:10px">${cnt}</span>
              </span>
            `;
          })
          .join('')}
      </div>
    `;
  }

  // =========================================================================
  // 15. Full Studio DOM Assembly & Partial Updates
  // =========================================================================

  function renderStudioDom(opts) {
    if (!hostContainer || !currentCtx) return;

    const prevScroll = rootEl && rootEl.querySelector('.gs-pane-body') ? rootEl.querySelector('.gs-pane-body').scrollTop : 0;
    const prevSearchFocused = document.activeElement && document.activeElement.id === 'gs-search-input';
    const prevSelStart = prevSearchFocused ? document.activeElement.selectionStart : null;

    modelCache = buildStudioModel();
    const layoutRes = computeLayout(modelCache, opts);

    // Ensure every visible node has an initial currentPosition
    if (opts && opts.animateLayout) {
      for (const n of modelCache.visibleNodes) {
        if (!currentPositions[n.id]) {
          currentPositions[n.id] = { x: STAGE_W / 2, y: STAGE_H / 2 };
        }
      }
    } else {
      for (const n of modelCache.visibleNodes) {
        currentPositions[n.id] = { ...layoutRes.positions[n.id] };
      }
    }

    const activeTab = srvState.activeSidebarTab || 'groups';
    let tabBodyHtml = '';
    if (activeTab === 'edges') tabBodyHtml = renderEdgesTabHtml(modelCache);
    else if (activeTab === 'templates') tabBodyHtml = renderTemplatesTabHtml();
    else tabBodyHtml = renderGroupsTabHtml(modelCache);

    const workspaceHtml = `
      <div id="obs-workspace" class="obs-workspace gs-studio ${obsTheme === 'light' ? 'obs-light' : ''} ${isPresentation ? 'is-presentation' : ''} ${mobileTreeOpen ? 'mobile-obs-tree-open' : ''}">
        <aside class="obs-tree-pane">
          <div class="gs-pane-header">
            <div class="gs-pane-title-row">
              <div class="gs-pane-brand">
                <span class="gs-pane-brand-dot">${htmlIcon('globe', 13)}</span>
                <span>Студия связей</span>
              </div>
              <span class="gs-pane-stats">${modelCache.visibleNodes.length} узл · ${modelCache.visibleEdges.length} св</span>
              <button type="button" class="gs-icon-btn gs-mobile-only" data-gs-action="toggle-mobile-tree">${htmlIcon('close', 14)}</button>
            </div>

            <div class="gs-tabs" role="tablist">
              <button type="button" class="gs-tab-btn ${activeTab === 'groups' ? 'active' : ''}" data-gs-tab="groups">
                Группы <span class="gs-tab-count">${srvState.groups.length}</span>
              </button>
              <button type="button" class="gs-tab-btn ${activeTab === 'edges' ? 'active' : ''}" data-gs-tab="edges">
                Связи <span class="gs-tab-count">${modelCache.visibleEdges.length}</span>
              </button>
              <button type="button" class="gs-tab-btn ${activeTab === 'templates' ? 'active' : ''}" data-gs-tab="templates">
                Шаблоны
              </button>
            </div>

            ${
              activeTab !== 'templates'
                ? `
                  <div class="gs-search-row">
                    <div class="gs-search-wrap">
                      <span class="gs-search-ico">${htmlIcon('search', 12)}</span>
                      <input id="gs-search-input" class="gs-search-input" type="text" placeholder="${activeTab === 'edges' ? 'Поиск связей...' : 'Поиск узлов и групп...'}" value="${esc(searchQuery)}" />
                      ${searchQuery ? `<button type="button" class="gs-search-clear" data-gs-action="clear-search">${htmlIcon('close', 11)}</button>` : ''}
                    </div>
                  </div>
                `
                : ''
            }
          </div>

          <div class="gs-pane-body" id="gs-pane-body">
            ${tabBodyHtml}
          </div>
        </aside>

        <section class="obs-graph-stage" id="obs-graph-stage">
          ${renderFloatingBarHtml()}

          <svg id="obs-svg" class="obs-svg" viewBox="0 0 ${STAGE_W} ${STAGE_H}" preserveAspectRatio="xMidYMid meet">
            <g id="obs-viewport" transform="translate(${panX.toFixed(2)}, ${panY.toFixed(2)}) scale(${zoom.toFixed(4)})">
              <g id="obs-guides">${renderGuidesSvg(layoutRes.guides)}</g>
              <g id="obs-hulls">${renderHullsSvg(modelCache, currentPositions, layoutRes.clusterBoxes)}</g>
              <g id="obs-edges">${renderEdgesSvg(modelCache, currentPositions)}</g>
              <g id="obs-nodes">${renderNodesSvg(modelCache, currentPositions)}</g>
            </g>
          </svg>

          <div id="gs-inspector-slot">${renderInspectorHtml(modelCache)}</div>

          <div class="gs-bottom-stack">
            <div id="gs-pinned-slot">${renderPinnedBannerHtml(modelCache)}</div>
            ${!isPresentation ? `<div class="gs-micro-hint">Перетаскивайте узлы · Клик по узлу или бейджу связи — инспектор · 2× клик по узлу — фокус · Колёсико — масштаб</div>` : ''}
            ${renderLegendHtml(modelCache)}
          </div>
        </section>
      </div>
    `;

    hostContainer.innerHTML = workspaceHtml;
    rootEl = hostContainer.querySelector('#obs-workspace');

    const bodyEl = rootEl && rootEl.querySelector('#gs-pane-body');
    if (bodyEl && prevScroll) bodyEl.scrollTop = prevScroll;

    if (prevSearchFocused) {
      const inp = rootEl && rootEl.querySelector('#gs-search-input');
      if (inp) {
        inp.focus();
        if (typeof prevSelStart === 'number') inp.setSelectionRange(prevSelStart, prevSelStart);
      }
    }

    bindRootInteractions();
    applyFocusState();

    if (opts && opts.animateLayout) {
      animateToLayout(layoutRes, Boolean(opts.fitAfter));
    } else if (opts && opts.fitAfter) {
      fitToView(false, layoutRes.positions);
    }
  }

  // Fast partial refresh for Inspector & SVG when editing icon/color/label live
  function syncInspectorAndSvgInPlace() {
    if (!rootEl || !currentCtx) return;
    modelCache = buildStudioModel();
    const svg = rootEl.querySelector('#obs-svg');
    if (svg) {
      const hullsEl = svg.querySelector('#obs-hulls');
      const edgesEl = svg.querySelector('#obs-edges');
      const nodesEl = svg.querySelector('#obs-nodes');
      if (hullsEl) hullsEl.innerHTML = renderHullsSvg(modelCache, currentPositions, null);
      if (edgesEl) edgesEl.innerHTML = renderEdgesSvg(modelCache, currentPositions);
      if (nodesEl) nodesEl.innerHTML = renderNodesSvg(modelCache, currentPositions);
    }
    const inspSlot = rootEl.querySelector('#gs-inspector-slot');
    if (inspSlot) inspSlot.innerHTML = renderInspectorHtml(modelCache);
    const pinSlot = rootEl.querySelector('#gs-pinned-slot');
    if (pinSlot) pinSlot.innerHTML = renderPinnedBannerHtml(modelCache);
    applyFocusState();
  }

  // =========================================================================
  // 16. Actions & State Mutations
  // =========================================================================

  function switchLayout(nextLayout) {
    if (srvState.layout === nextLayout) {
      fitToView(true, currentPositions);
      return;
    }
    srvState.layout = nextLayout;
    srvState.activeTemplateId = null;
    persistState();
    renderStudioDom({ animateLayout: true, fitAfter: true });
  }

  function applyTemplateConfig(tplId, cfg, tplName) {
    srvState.layout = cfg.layout || 'web';
    srvState.showHulls = Boolean(cfg.showHulls);
    srvState.showEdgeIcons = cfg.showEdgeIcons !== false;
    srvState.showNodeIcons = cfg.showNodeIcons !== false;
    srvState.showFlow = Boolean(cfg.showFlow);
    srvState.showSubtasks = Boolean(cfg.showSubtasks);
    srvState.highlightDeps = Boolean(cfg.highlightDeps);
    srvState.hiddenGroupIds = Array.isArray(cfg.hiddenGroupIds) ? cfg.hiddenGroupIds.slice() : [];
    srvState.soloGroupId = cfg.soloGroupId || null;

    // If custom template included custom groups/styles, restore them
    if (Array.isArray(cfg.groups) && cfg.groups.length) {
      srvState.groups = cfg.groups.map((g) => ({ ...g }));
    }
    if (cfg.nodeGroupMap && typeof cfg.nodeGroupMap === 'object') {
      srvState.nodeGroupMap = { ...cfg.nodeGroupMap };
    }
    if (cfg.nodeIcons && typeof cfg.nodeIcons === 'object') {
      srvState.nodeIcons = { ...cfg.nodeIcons };
    }
    if (cfg.edgeOverrides && typeof cfg.edgeOverrides === 'object') {
      srvState.edgeOverrides = { ...cfg.edgeOverrides };
    }
    if (Array.isArray(cfg.customEdges)) {
      srvState.customEdges = cfg.customEdges.map((e) => ({ ...e }));
    }

    srvState.activeTemplateId = tplId;
    persistState();
    renderStudioDom({ animateLayout: true, fitAfter: true, ignoreManual: true, preferAiCenter: Boolean(cfg.preferAiCenter) });
    toast(`Применён шаблон «${tplName}»`, 'success');
  }

  function saveCurrentAsTemplate(name) {
    const clean = String(name || '').trim();
    if (!clean) {
      toast('Введите название шаблона', 'warning');
      return;
    }
    const id = `ctpl_${Date.now()}`;
    const tpl = {
      id,
      name: clean,
      createdAt: Date.now(),
      config: {
        layout: srvState.layout,
        showHulls: srvState.showHulls,
        showEdgeIcons: srvState.showEdgeIcons,
        showNodeIcons: srvState.showNodeIcons,
        showFlow: srvState.showFlow,
        showSubtasks: srvState.showSubtasks,
        highlightDeps: srvState.highlightDeps,
        hiddenGroupIds: srvState.hiddenGroupIds.slice(),
        soloGroupId: srvState.soloGroupId,
        groups: srvState.groups.map((g) => ({ ...g })),
        nodeGroupMap: { ...srvState.nodeGroupMap },
        nodeIcons: { ...srvState.nodeIcons },
        edgeOverrides: JSON.parse(JSON.stringify(srvState.edgeOverrides)),
        customEdges: srvState.customEdges.map((e) => ({ ...e }))
      }
    };
    customTemplates.unshift(tpl);
    srvState.activeTemplateId = id;
    showSaveTemplateForm = false;
    saveTemplateName = '';
    persistState();
    renderStudioDom();
    toast(`Шаблон «${clean}» сохранён`, 'success');
  }

  function updateEdgeOverride(edgeId, patch) {
    if (!modelCache || !modelCache.allEdgesMap[edgeId]) return;
    const edge = modelCache.allEdgesMap[edgeId];
    if (edge.isCustom) {
      const idx = srvState.customEdges.findIndex((c) => c.id === edgeId);
      if (idx !== -1) {
        const ce = srvState.customEdges[idx];
        if (patch.reversed) {
          const tmp = ce.source;
          ce.source = ce.target;
          ce.target = tmp;
        }
        if (patch.label !== undefined) ce.label = patch.label;
        if (patch.semantic !== undefined) ce.semantic = patch.semantic;
        if (patch.color !== undefined) ce.color = patch.color;
        if (patch.icon !== undefined) ce.icon = patch.icon;
        if (patch.style !== undefined) ce.style = patch.style;
      }
    } else {
      const prev = srvState.edgeOverrides[edgeId] || {};
      srvState.edgeOverrides[edgeId] = {
        ...prev,
        ...patch,
        reversed: patch.reversed ? !prev.reversed : prev.reversed
      };
    }
    persistState();
  }

  function createCustomEdge(source, target, label, semantic, icon, style) {
    if (!source || !target || source === target) {
      toast('Выберите два разных узла для создания связи', 'warning');
      return null;
    }
    const preset = SEMANTIC_PRESETS[semantic] || SEMANTIC_PRESETS.dependency;
    const id = `ce_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const edge = {
      id,
      source,
      target,
      label: String(label || '').trim() || preset.label,
      semantic: preset.id,
      color: preset.color,
      icon: icon || preset.icon,
      style: style || preset.style,
      isCustom: true
    };
    srvState.customEdges.push(edge);
    persistState();
    selectedEdgeId = id;
    selectedNodeId = null;
    inspectorOpen = true;
    showEdgeForm = false;
    showQuickConnectInInspector = false;
    renderStudioDom();
    toast(`Связь «${edge.label}» создана`, 'success');
    return edge;
  }

  // =========================================================================
  // 17. Pointer, Wheel, Drag, Click & Keyboard Event Wiring
  // =========================================================================

  function clientToSvgWorld(svg, clientX, clientY) {
    const rect = svg.getBoundingClientRect();
    const scaleX = STAGE_W / Math.max(1, rect.width);
    const scaleY = STAGE_H / Math.max(1, rect.height);
    const fitScale = Math.max(scaleX, scaleY);
    const renderedW = STAGE_W / fitScale;
    const renderedH = STAGE_H / fitScale;
    const offsetX = (rect.width - renderedW) / 2;
    const offsetY = (rect.height - renderedH) / 2;
    const viewX = (clientX - rect.left - offsetX) * fitScale;
    const viewY = (clientY - rect.top - offsetY) * fitScale;
    return {
      viewX,
      viewY,
      worldX: (viewX - panX) / zoom,
      worldY: (viewY - panY) / zoom
    };
  }

  function bindGlobalListeners() {
    const onPointerMove = (e) => {
      if (!dragState || !rootEl) return;
      const svg = rootEl.querySelector('#obs-svg');
      if (!svg) return;

      const dxScreen = e.clientX - dragState.startClientX;
      const dyScreen = e.clientY - dragState.startClientY;
      if (!dragState.moved && Math.hypot(dxScreen, dyScreen) > 4) {
        dragState.moved = true;
        suppressNextClick = true;
        svg.classList.add(dragState.type === 'node' ? 'is-dragging-node' : 'is-panning');
      }
      if (!dragState.moved) return;

      if (dragState.type === 'pan') {
        const ptNow = clientToSvgWorld(svg, e.clientX, e.clientY);
        const ptStart = clientToSvgWorld(svg, dragState.startClientX, dragState.startClientY);
        panX = dragState.origPanX + (ptNow.viewX - ptStart.viewX);
        panY = dragState.origPanY + (ptNow.viewY - ptStart.viewY);
        applyViewportTransform();
      } else if (dragState.type === 'node') {
        const pt = clientToSvgWorld(svg, e.clientX, e.clientY);
        const nx = pt.worldX - dragState.offsetX;
        const ny = pt.worldY - dragState.offsetY;
        currentPositions[dragState.nodeId] = { x: nx, y: ny };
        updateSvgGeometryInPlace(null);
      }
    };

    const onPointerUp = () => {
      if (!dragState) return;
      const finished = dragState;
      dragState = null;

      if (rootEl) {
        const svg = rootEl.querySelector('#obs-svg');
        if (svg) svg.classList.remove('is-panning', 'is-dragging-node');
      }

      if (finished.type === 'node' && finished.moved) {
        const pos = currentPositions[finished.nodeId];
        if (pos) {
          const mode = srvState.layout || 'web';
          if (!srvState.manualPositions[mode]) srvState.manualPositions[mode] = {};
          srvState.manualPositions[mode][finished.nodeId] = { x: Math.round(pos.x * 10) / 10, y: Math.round(pos.y * 10) / 10 };
          persistState();
        }
      }

      if (finished.moved) {
        setTimeout(() => {
          suppressNextClick = false;
        }, 40);
      }
    };

    const onKeyDown = (e) => {
      if (!isMounted()) return;
      if (e.key === 'Escape') {
        if (isPresentation) {
          isPresentation = false;
          renderStudioDom();
          return;
        }
        if (showGroupForm || showEdgeForm || showSaveTemplateForm || showQuickConnectInInspector) {
          showGroupForm = false;
          showEdgeForm = false;
          showSaveTemplateForm = false;
          showQuickConnectInInspector = false;
          renderStudioDom();
          return;
        }
        if (pinnedNodeId || pinnedEdgeId || selectedNodeId || selectedEdgeId) {
          pinnedNodeId = null;
          pinnedEdgeId = null;
          isolatePinned = false;
          selectedNodeId = null;
          selectedEdgeId = null;
          inspectorOpen = false;
          renderStudioDom();
        }
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    document.addEventListener('keydown', onKeyDown);

    boundCleanups.push(() => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('keydown', onKeyDown);
    });
  }

  function bindRootInteractions() {
    if (!rootEl) return;

    const svg = rootEl.querySelector('#obs-svg');

    // 1. SVG Wheel Zoom (centered around cursor)
    if (svg) {
      svg.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          const pt = clientToSvgWorld(svg, e.clientX, e.clientY);
          const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
          const nextZoom = Math.max(0.28, Math.min(2.6, zoom * factor));
          panX = pt.viewX - pt.worldX * nextZoom;
          panY = pt.viewY - pt.worldY * nextZoom;
          zoom = nextZoom;
          applyViewportTransform();
        },
        { passive: false }
      );

      // 2. SVG PointerDown (Node drag vs Background pan)
      svg.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        const nodeG = e.target.closest('.obs-node-group[data-obs-node]');
        if (nodeG) {
          const nid = nodeG.getAttribute('data-obs-node');
          const p = currentPositions[nid] || { x: STAGE_W / 2, y: STAGE_H / 2 };
          const pt = clientToSvgWorld(svg, e.clientX, e.clientY);
          dragState = {
            type: 'node',
            nodeId: nid,
            startClientX: e.clientX,
            startClientY: e.clientY,
            offsetX: pt.worldX - p.x,
            offsetY: pt.worldY - p.y,
            moved: false
          };
          return;
        }
        const edgeG = e.target.closest('.gs-edge-group[data-edge-id]');
        if (edgeG) return;

        dragState = {
          type: 'pan',
          startClientX: e.clientX,
          startClientY: e.clientY,
          origPanX: panX,
          origPanY: panY,
          moved: false
        };
      });

      // 3. SVG Hover Focus
      svg.addEventListener('pointerover', (e) => {
        if (dragState && dragState.moved) return;
        const nodeG = e.target.closest('.obs-node-group[data-obs-node]');
        if (nodeG) {
          const nid = nodeG.getAttribute('data-obs-node');
          if (hoveredNodeId !== nid) {
            hoveredNodeId = nid;
            hoveredEdgeId = null;
            applyFocusState();
          }
          return;
        }
        const edgeG = e.target.closest('.gs-edge-group[data-edge-id]');
        if (edgeG) {
          const eid = edgeG.getAttribute('data-edge-id');
          if (hoveredEdgeId !== eid) {
            hoveredEdgeId = eid;
            hoveredNodeId = null;
            applyFocusState();
          }
        }
      });

      svg.addEventListener('pointerout', (e) => {
        const related = e.relatedTarget;
        const stillNode = related && related.closest && related.closest('.obs-node-group[data-obs-node]');
        const stillEdge = related && related.closest && related.closest('.gs-edge-group[data-edge-id]');
        if (!stillNode && !stillEdge && (hoveredNodeId || hoveredEdgeId)) {
          hoveredNodeId = null;
          hoveredEdgeId = null;
          applyFocusState();
        }
      });

      // 4. SVG Double Click (Node = toggle Pin, Stage Background = Fit to View)
      svg.addEventListener('dblclick', (e) => {
        const nodeG = e.target.closest('.obs-node-group[data-obs-node]');
        if (nodeG) {
          e.stopPropagation();
          const nid = nodeG.getAttribute('data-obs-node');
          if (pinnedNodeId === nid) {
            pinnedNodeId = null;
            isolatePinned = false;
          } else {
            pinnedNodeId = nid;
            pinnedEdgeId = null;
            selectedNodeId = nid;
            selectedEdgeId = null;
          }
          renderStudioDom();
          return;
        }
        if (!e.target.closest('.gs-edge-group')) {
          fitToView(true, currentPositions);
        }
      });
    }

    // 5. Delegated Click Handler inside Studio Workspace
    rootEl.addEventListener('click', (e) => {
      if (suppressNextClick) return;
      const target = e.target;

      // Subtask checkbox (handled via change event)
      if (target.matches('input[data-gs-subtask-id]')) return;

      // Layout switcher
      const layoutBtn = target.closest('[data-gs-layout]');
      if (layoutBtn) {
        e.stopPropagation();
        switchLayout(layoutBtn.getAttribute('data-gs-layout'));
        return;
      }

      // Sidebar tab switcher
      const tabBtn = target.closest('[data-gs-tab]');
      if (tabBtn) {
        e.stopPropagation();
        srvState.activeSidebarTab = tabBtn.getAttribute('data-gs-tab');
        persistState();
        renderStudioDom();
        return;
      }

      // Theme switch
      const themeBtn = target.closest('[data-gs-theme]');
      if (themeBtn) {
        e.stopPropagation();
        const nextTheme = themeBtn.getAttribute('data-gs-theme');
        obsTheme = nextTheme === 'light' ? 'light' : 'dark';
        if (currentCtx && typeof currentCtx.onThemeChange === 'function') {
          currentCtx.onThemeChange(obsTheme);
        }
        renderStudioDom();
        return;
      }

      // Zoom controls
      const zoomBtn = target.closest('[data-gs-zoom]');
      if (zoomBtn) {
        e.stopPropagation();
        const act = zoomBtn.getAttribute('data-gs-zoom');
        if (act === 'fit') {
          fitToView(true, currentPositions);
        } else if (act === 'reset') {
          zoom = 1;
          panX = 0;
          panY = 0;
          applyViewportTransform();
        } else {
          const factor = act === 'in' ? 1.18 : 1 / 1.18;
          const nextZ = Math.max(0.28, Math.min(2.6, zoom * factor));
          const cx = STAGE_W / 2;
          const cy = STAGE_H / 2;
          panX = cx - ((cx - panX) / zoom) * nextZ;
          panY = cy - ((cy - panY) / zoom) * nextZ;
          zoom = nextZ;
          applyViewportTransform();
        }
        return;
      }

      // Toggle visual flags
      const flagBtn = target.closest('[data-gs-toggle-flag]');
      if (flagBtn) {
        e.stopPropagation();
        const key = flagBtn.getAttribute('data-gs-toggle-flag');
        srvState[key] = !srvState[key];
        srvState.activeTemplateId = null;
        persistState();
        renderStudioDom();
        return;
      }

      // Group actions: solo, eye, edit, delete, collapse
      const soloBtn = target.closest('[data-gs-solo-group]');
      if (soloBtn) {
        e.stopPropagation();
        const gid = soloBtn.getAttribute('data-gs-solo-group');
        srvState.soloGroupId = srvState.soloGroupId === gid ? null : gid;
        persistState();
        renderStudioDom({ animateLayout: true, fitAfter: true });
        return;
      }

      const eyeBtn = target.closest('[data-gs-eye-group]');
      if (eyeBtn) {
        e.stopPropagation();
        const gid = eyeBtn.getAttribute('data-gs-eye-group');
        srvState.soloGroupId = null;
        const set = new Set(srvState.hiddenGroupIds || []);
        if (set.has(gid)) set.delete(gid);
        else set.add(gid);
        srvState.hiddenGroupIds = Array.from(set);
        persistState();
        renderStudioDom({ animateLayout: true, fitAfter: true });
        return;
      }

      const editGrpBtn = target.closest('[data-gs-edit-group]');
      if (editGrpBtn) {
        e.stopPropagation();
        const gid = editGrpBtn.getAttribute('data-gs-edit-group');
        const grp = srvState.groups.find((g) => g.id === gid);
        if (grp) {
          editingGroupId = gid;
          groupFormDraft = { name: grp.name, color: grp.color, icon: grp.icon || 'cube' };
          showGroupForm = true;
          renderStudioDom();
        }
        return;
      }

      const delGrpBtn = target.closest('[data-gs-delete-group]');
      if (delGrpBtn) {
        e.stopPropagation();
        const gid = delGrpBtn.getAttribute('data-gs-delete-group');
        srvState.groups = srvState.groups.filter((g) => g.id !== gid || g.isDefault);
        for (const nid of Object.keys(srvState.nodeGroupMap)) {
          if (srvState.nodeGroupMap[nid] === gid) delete srvState.nodeGroupMap[nid];
        }
        if (srvState.soloGroupId === gid) srvState.soloGroupId = null;
        srvState.hiddenGroupIds = (srvState.hiddenGroupIds || []).filter((x) => x !== gid);
        persistState();
        renderStudioDom({ animateLayout: true, fitAfter: true });
        toast('Группа удалена, узлы возвращены по умолчанию', 'info');
        return;
      }

      const collapseHead = target.closest('[data-gs-toggle-group-collapse]');
      if (collapseHead) {
        e.stopPropagation();
        const gid = collapseHead.getAttribute('data-gs-toggle-group-collapse');
        if (collapsedGroupIds.has(gid)) collapsedGroupIds.delete(gid);
        else collapsedGroupIds.add(gid);
        renderStudioDom();
        return;
      }

      // Group form pickers
      const grpColorBtn = target.closest('[data-gs-group-color]');
      if (grpColorBtn) {
        e.stopPropagation();
        const inp = rootEl.querySelector('#gs-group-name-input');
        if (inp) groupFormDraft.name = inp.value;
        groupFormDraft.color = grpColorBtn.getAttribute('data-gs-group-color');
        renderStudioDom();
        return;
      }

      const grpIconBtn = target.closest('[data-gs-group-icon]');
      if (grpIconBtn) {
        e.stopPropagation();
        const inp = rootEl.querySelector('#gs-group-name-input');
        if (inp) groupFormDraft.name = inp.value;
        groupFormDraft.icon = grpIconBtn.getAttribute('data-gs-group-icon');
        renderStudioDom();
        return;
      }

      // Toggle task subtasks expansion in left tree
      const toggleSubsBtn = target.closest('[data-gs-toggle-subs]');
      if (toggleSubsBtn) {
        e.stopPropagation();
        const tid = toggleSubsBtn.getAttribute('data-gs-toggle-subs');
        if (expandedTaskSubIds.has(tid)) expandedTaskSubIds.delete(tid);
        else expandedTaskSubIds.add(tid);
        renderStudioDom();
        return;
      }

      // Pin node button
      const pinNodeBtn = target.closest('[data-gs-pin-node]');
      if (pinNodeBtn) {
        e.stopPropagation();
        const nid = pinNodeBtn.getAttribute('data-gs-pin-node');
        if (pinnedNodeId === nid) {
          pinnedNodeId = null;
          isolatePinned = false;
        } else {
          pinnedNodeId = nid;
          pinnedEdgeId = null;
          selectedNodeId = nid;
          selectedEdgeId = null;
        }
        renderStudioDom();
        return;
      }

      // Select node (sidebar row, inspector endpoint, or SVG node)
      const selNodeEl = target.closest('[data-gs-select-node], .obs-node-group[data-obs-node]');
      if (selNodeEl) {
        e.stopPropagation();
        const nid = selNodeEl.getAttribute('data-gs-select-node') || selNodeEl.getAttribute('data-obs-node');
        selectedNodeId = nid;
        selectedEdgeId = null;
        showQuickConnectInInspector = false;
        if (!isPresentation) inspectorOpen = true;
        renderStudioDom();
        return;
      }

      // Delete custom edge
      const delEdgeBtn = target.closest('[data-gs-delete-edge]');
      if (delEdgeBtn) {
        e.stopPropagation();
        const eid = delEdgeBtn.getAttribute('data-gs-delete-edge');
        srvState.customEdges = (srvState.customEdges || []).filter((c) => c.id !== eid);
        if (selectedEdgeId === eid) {
          selectedEdgeId = null;
          inspectorOpen = false;
        }
        if (pinnedEdgeId === eid) pinnedEdgeId = null;
        persistState();
        renderStudioDom();
        toast('Пользовательская связь удалена', 'info');
        return;
      }

      // Select edge (sidebar card, inspector link, or SVG edge line/badge)
      const selEdgeEl = target.closest('[data-gs-select-edge], .gs-edge-group[data-edge-id]');
      if (selEdgeEl) {
        e.stopPropagation();
        const eid = selEdgeEl.getAttribute('data-gs-select-edge') || selEdgeEl.getAttribute('data-edge-id');
        selectedEdgeId = eid;
        selectedNodeId = null;
        if (!isPresentation) inspectorOpen = true;
        renderStudioDom();
        return;
      }

      // Edge filter chips
      const filterChip = target.closest('[data-gs-edge-filter]');
      if (filterChip) {
        e.stopPropagation();
        edgeTypeFilter = filterChip.getAttribute('data-gs-edge-filter');
        renderStudioDom();
        return;
      }

      // New edge form pickers
      const newEdgeSem = target.closest('[data-gs-new-edge-semantic]');
      if (newEdgeSem) {
        e.stopPropagation();
        syncEdgeDraftInputs();
        const sem = newEdgeSem.getAttribute('data-gs-new-edge-semantic');
        const p = SEMANTIC_PRESETS[sem] || SEMANTIC_PRESETS.dependency;
        edgeFormDraft.semantic = sem;
        edgeFormDraft.icon = p.icon;
        edgeFormDraft.style = p.style;
        renderStudioDom();
        return;
      }
      const newEdgeStyle = target.closest('[data-gs-new-edge-style]');
      if (newEdgeStyle) {
        e.stopPropagation();
        syncEdgeDraftInputs();
        edgeFormDraft.style = newEdgeStyle.getAttribute('data-gs-new-edge-style');
        renderStudioDom();
        return;
      }
      const newEdgeIcon = target.closest('[data-gs-new-edge-icon]');
      if (newEdgeIcon) {
        e.stopPropagation();
        syncEdgeDraftInputs();
        edgeFormDraft.icon = newEdgeIcon.getAttribute('data-gs-new-edge-icon');
        renderStudioDom();
        return;
      }

      // Inspector: change selected node icon (live update!)
      const nodeIconBtn = target.closest('[data-gs-node-icon]');
      if (nodeIconBtn && selectedNodeId) {
        e.stopPropagation();
        srvState.nodeIcons[selectedNodeId] = nodeIconBtn.getAttribute('data-gs-node-icon');
        persistState();
        renderStudioDom();
        return;
      }

      // Inspector: change selected edge semantic / style / icon (live update!)
      const edgeSemBtn = target.closest('[data-gs-edge-semantic]');
      if (edgeSemBtn && selectedEdgeId) {
        e.stopPropagation();
        const sem = edgeSemBtn.getAttribute('data-gs-edge-semantic');
        const p = SEMANTIC_PRESETS[sem] || SEMANTIC_PRESETS.dependency;
        updateEdgeOverride(selectedEdgeId, { semantic: sem, color: p.color, icon: p.icon, style: p.style });
        renderStudioDom();
        return;
      }

      const edgeStyleBtn = target.closest('[data-gs-edge-style]');
      if (edgeStyleBtn && selectedEdgeId) {
        e.stopPropagation();
        updateEdgeOverride(selectedEdgeId, { style: edgeStyleBtn.getAttribute('data-gs-edge-style') });
        syncInspectorAndSvgInPlace();
        return;
      }

      const edgeIconBtn = target.closest('[data-gs-edge-icon]');
      if (edgeIconBtn && selectedEdgeId) {
        e.stopPropagation();
        updateEdgeOverride(selectedEdgeId, { icon: edgeIconBtn.getAttribute('data-gs-edge-icon') });
        renderStudioDom();
        return;
      }

      // Open CRM Task / KB Article directly
      const openKbBtn = target.closest('[data-gs-open-kb]');
      if (openKbBtn) {
        e.stopPropagation();
        if (currentCtx && typeof currentCtx.openKbArticle === 'function') {
          currentCtx.openKbArticle(openKbBtn.getAttribute('data-gs-open-kb'));
        }
        return;
      }
      const openTaskBtn = target.closest('[data-gs-open-task]');
      if (openTaskBtn) {
        e.stopPropagation();
        if (currentCtx && typeof currentCtx.openTask === 'function') {
          currentCtx.openTask(openTaskBtn.getAttribute('data-gs-open-task'));
        }
        return;
      }

      // Delete custom template
      const delTplBtn = target.closest('[data-gs-delete-custom-tpl]');
      if (delTplBtn) {
        e.stopPropagation();
        const tid = delTplBtn.getAttribute('data-gs-delete-custom-tpl');
        customTemplates = customTemplates.filter((t) => t.id !== tid);
        if (srvState.activeTemplateId === tid) srvState.activeTemplateId = null;
        persistState();
        renderStudioDom();
        toast('Пользовательский шаблон удалён', 'info');
        return;
      }

      // Apply built-in template
      const applyTplBtn = target.closest('[data-gs-apply-tpl]');
      if (applyTplBtn) {
        e.stopPropagation();
        const tid = applyTplBtn.getAttribute('data-gs-apply-tpl');
        const tpl = BUILTIN_TEMPLATES.find((t) => t.id === tid);
        if (tpl) applyTemplateConfig(tpl.id, tpl.config, tpl.name);
        return;
      }

      // Apply custom template
      const applyCustomBtn = target.closest('[data-gs-apply-custom-tpl]');
      if (applyCustomBtn) {
        e.stopPropagation();
        const tid = applyCustomBtn.getAttribute('data-gs-apply-custom-tpl');
        const tpl = customTemplates.find((t) => t.id === tid);
        if (tpl) applyTemplateConfig(tpl.id, tpl.config, tpl.name);
        return;
      }

      // Named studio actions
      const actionBtn = target.closest('[data-gs-action]');
      if (actionBtn) {
        e.stopPropagation();
        const act = actionBtn.getAttribute('data-gs-action');
        handleNamedAction(act);
        return;
      }

      // Click on empty SVG background clears selection / pin
      if (target === svg || target.id === 'obs-viewport') {
        if (selectedNodeId || selectedEdgeId || pinnedNodeId || pinnedEdgeId) {
          selectedNodeId = null;
          selectedEdgeId = null;
          pinnedNodeId = null;
          pinnedEdgeId = null;
          isolatePinned = false;
          inspectorOpen = false;
          renderStudioDom();
        }
      }
    });

    // 6. Live Input & Change Handlers (Search, Edge Label, Node Group Assign, Subtask Checkbox)
    rootEl.addEventListener('input', (e) => {
      const target = e.target;
      if (target.id === 'gs-search-input') {
        searchQuery = target.value;
        renderStudioDom();
        return;
      }
      if (target.id === 'gs-insp-edge-label' && selectedEdgeId) {
        updateEdgeOverride(selectedEdgeId, { label: target.value });
        // Update SVG edge caption live without losing input focus
        modelCache = buildStudioModel();
        const svgEl = rootEl.querySelector('#obs-svg');
        if (svgEl) {
          const edgesEl = svgEl.querySelector('#obs-edges');
          if (edgesEl) edgesEl.innerHTML = renderEdgesSvg(modelCache, currentPositions);
          applyFocusState();
        }
        return;
      }
      if (target.id === 'gs-tpl-name-input') {
        saveTemplateName = target.value;
        return;
      }
    });

    rootEl.addEventListener('change', (e) => {
      const target = e.target;

      // Reassign node to another group
      if (target.id === 'gs-insp-node-group') {
        const nid = target.getAttribute('data-gs-node-group-for');
        const nextGid = target.value;
        if (nid && nextGid) {
          srvState.nodeGroupMap[nid] = nextGid;
          persistState();
          renderStudioDom({ animateLayout: srvState.layout === 'clusters', fitAfter: false });
          toast('Узел перемещён в выбранную группу', 'success');
        }
        return;
      }

      // Subtask checkbox toggle via bridge
      if (target.matches('input[data-gs-subtask-id]')) {
        const taskId = target.getAttribute('data-gs-subtask-task');
        const subId = target.getAttribute('data-gs-subtask-id');
        if (currentCtx && typeof currentCtx.toggleSubtask === 'function') {
          currentCtx.toggleSubtask(taskId, subId);
        }
      }
    });
  }

  function syncEdgeDraftInputs() {
    if (!rootEl) return;
    const s = rootEl.querySelector('#gs-edge-src-select');
    const t = rootEl.querySelector('#gs-edge-dst-select');
    const l = rootEl.querySelector('#gs-edge-label-input');
    if (s) edgeFormDraft.source = s.value;
    if (t) edgeFormDraft.target = t.value;
    if (l) edgeFormDraft.label = l.value;
  }

  function handleNamedAction(act) {
    if (act === 'clear-search') {
      searchQuery = '';
      renderStudioDom();
      return;
    }
    if (act === 'toggle-subtasks') {
      srvState.showSubtasks = !srvState.showSubtasks;
      persistState();
      renderStudioDom({ animateLayout: true, fitAfter: false });
      return;
    }
    if (act === 'toggle-inspector') {
      inspectorOpen = !inspectorOpen;
      if (inspectorOpen && !selectedNodeId && !selectedEdgeId && modelCache && modelCache.visibleNodes[0]) {
        selectedNodeId = modelCache.visibleNodes[0].id;
      }
      renderStudioDom();
      return;
    }
    if (act === 'close-inspector') {
      inspectorOpen = false;
      renderStudioDom();
      return;
    }
    if (act === 'toggle-presentation') {
      isPresentation = !isPresentation;
      if (isPresentation) mobileTreeOpen = false;
      renderStudioDom({ fitAfter: true });
      return;
    }
    if (act === 'toggle-mobile-tree') {
      mobileTreeOpen = !mobileTreeOpen;
      renderStudioDom();
      return;
    }
    if (act === 'toggle-isolate') {
      isolatePinned = !isolatePinned;
      renderStudioDom();
      return;
    }
    if (act === 'clear-pin') {
      pinnedNodeId = null;
      pinnedEdgeId = null;
      isolatePinned = false;
      renderStudioDom();
      return;
    }
    if (act === 'open-group-form') {
      editingGroupId = null;
      groupFormDraft = { name: '', color: GROUP_SWATCHES[srvState.groups.length % GROUP_SWATCHES.length], icon: 'cube' };
      showGroupForm = true;
      renderStudioDom();
      const inp = rootEl && rootEl.querySelector('#gs-group-name-input');
      if (inp) inp.focus();
      return;
    }
    if (act === 'close-group-form') {
      showGroupForm = false;
      editingGroupId = null;
      renderStudioDom();
      return;
    }
    if (act === 'save-group-form') {
      const inp = rootEl && rootEl.querySelector('#gs-group-name-input');
      const name = String(inp ? inp.value : groupFormDraft.name).trim();
      if (!name) {
        toast('Введите название группы', 'warning');
        return;
      }
      if (editingGroupId) {
        const g = srvState.groups.find((x) => x.id === editingGroupId);
        if (g) {
          g.name = name;
          g.color = groupFormDraft.color;
          g.icon = groupFormDraft.icon;
        }
        toast(`Группа «${name}» обновлена`, 'success');
      } else {
        srvState.groups.push({
          id: `grp_${Date.now()}`,
          name,
          color: groupFormDraft.color,
          icon: groupFormDraft.icon,
          isDefault: false
        });
        toast(`Группа «${name}» создана`, 'success');
      }
      showGroupForm = false;
      editingGroupId = null;
      persistState();
      renderStudioDom();
      return;
    }
    if (act === 'open-edge-form') {
      const nodesList =
        modelCache && modelCache.visibleNodes.length >= 2
          ? modelCache.visibleNodes
          : (modelCache && modelCache.allNodes) || [];
      const srcId =
        selectedNodeId && nodesList.some((n) => n.id === selectedNodeId)
          ? selectedNodeId
          : (nodesList[0] && nodesList[0].id) || '';
      const dstNode = nodesList.find((n) => n.id !== srcId);
      edgeFormDraft = {
        source: srcId,
        target: (dstNode && dstNode.id) || '',
        label: '',
        semantic: 'dependency',
        icon: 'link',
        style: 'solid'
      };
      showEdgeForm = true;
      renderStudioDom();
      return;
    }
    if (act === 'close-edge-form') {
      showEdgeForm = false;
      renderStudioDom();
      return;
    }
    if (act === 'create-edge') {
      syncEdgeDraftInputs();
      createCustomEdge(
        edgeFormDraft.source,
        edgeFormDraft.target,
        edgeFormDraft.label,
        edgeFormDraft.semantic,
        edgeFormDraft.icon,
        edgeFormDraft.style
      );
      return;
    }
    if (act === 'open-quick-connect') {
      const others = (modelCache && modelCache.allNodes.filter((n) => n.id !== selectedNodeId)) || [];
      quickConnectDraft = {
        target: (others[0] && others[0].id) || '',
        label: '',
        semantic: 'dependency'
      };
      showQuickConnectInInspector = !showQuickConnectInInspector;
      renderStudioDom();
      return;
    }
    if (act === 'close-quick-connect') {
      showQuickConnectInInspector = false;
      renderStudioDom();
      return;
    }
    if (act === 'submit-quick-connect' && selectedNodeId) {
      const tSel = rootEl && rootEl.querySelector('#gs-qc-target');
      const sSel = rootEl && rootEl.querySelector('#gs-qc-semantic');
      const lInp = rootEl && rootEl.querySelector('#gs-qc-label');
      const sem = sSel ? sSel.value : 'dependency';
      const p = SEMANTIC_PRESETS[sem] || SEMANTIC_PRESETS.dependency;
      createCustomEdge(selectedNodeId, tSel ? tSel.value : '', lInp ? lInp.value : '', sem, p.icon, p.style);
      return;
    }
    if (act === 'reverse-edge' && selectedEdgeId) {
      updateEdgeOverride(selectedEdgeId, { reversed: true });
      renderStudioDom();
      toast('Направление связи изменено', 'info');
      return;
    }
    if (act === 'pin-edge' && selectedEdgeId) {
      if (pinnedEdgeId === selectedEdgeId) {
        pinnedEdgeId = null;
        isolatePinned = false;
      } else {
        pinnedEdgeId = selectedEdgeId;
        pinnedNodeId = null;
      }
      renderStudioDom();
      return;
    }
    if (act === 'hide-builtin-edge' && selectedEdgeId) {
      if (!srvState.hiddenEdges.includes(selectedEdgeId)) {
        srvState.hiddenEdges.push(selectedEdgeId);
      }
      selectedEdgeId = null;
      pinnedEdgeId = null;
      inspectorOpen = false;
      persistState();
      renderStudioDom();
      toast('Связь скрыта (можно вернуть через «Сбросить всё»)', 'info');
      return;
    }
    if (act === 'open-save-tpl') {
      showSaveTemplateForm = true;
      saveTemplateName = '';
      renderStudioDom();
      const inp = rootEl && rootEl.querySelector('#gs-tpl-name-input');
      if (inp) inp.focus();
      return;
    }
    if (act === 'close-save-tpl') {
      showSaveTemplateForm = false;
      renderStudioDom();
      return;
    }
    if (act === 'confirm-save-tpl') {
      const inp = rootEl && rootEl.querySelector('#gs-tpl-name-input');
      saveCurrentAsTemplate(inp ? inp.value : saveTemplateName);
      return;
    }
    if (act === 'reset-layout') {
      const mode = srvState.layout || 'web';
      if (srvState.manualPositions[mode]) delete srvState.manualPositions[mode];
      persistState();
      renderStudioDom({ animateLayout: true, fitAfter: true, ignoreManual: true });
      toast('Раскладка сброшена к автоматической', 'info');
      return;
    }
    if (act === 'reset-all') {
      srvState = createDefaultServerState();
      selectedNodeId = null;
      selectedEdgeId = null;
      pinnedNodeId = null;
      pinnedEdgeId = null;
      isolatePinned = false;
      inspectorOpen = false;
      persistState();
      renderStudioDom({ animateLayout: true, fitAfter: true, ignoreManual: true });
      toast('Настройки карты связей сброшены к стандартным', 'info');
    }
  }

  // =========================================================================
  // 18. Public Bridge API: window.LaconioGraphStudio
  // =========================================================================

  function destroy() {
    cancelAnimations();
    while (boundCleanups.length) {
      const fn = boundCleanups.pop();
      try {
        fn();
      } catch (_e) {
        // Ignore cleanup errors
      }
    }
    dragState = null;
    mounted = false;
    rootEl = null;
  }

  function isMounted() {
    return Boolean(mounted && rootEl && document.body.contains(rootEl));
  }

  function render(container, ctx) {
    if (!container || !ctx) return;

    const prevMounted = mounted;
    destroy();

    hostContainer = container;
    currentCtx = ctx;

    const serverId = (ctx.server && ctx.server.id) || 'default';
    const isNewServer = serverId !== lastServerId || !prevMounted;

    const storageRoot = loadStorageRoot();
    customTemplates = storageRoot.templates || [];

    if (isNewServer) {
      lastServerId = serverId;
      srvState = loadServerState(serverId);
      obsTheme = ctx.obsTheme || ctx.theme || 'dark';
      selectedNodeId = null;
      selectedEdgeId = null;
      pinnedNodeId = null;
      pinnedEdgeId = null;
      isolatePinned = false;
      hoveredNodeId = null;
      hoveredEdgeId = null;
      showGroupForm = false;
      showEdgeForm = false;
      showSaveTemplateForm = false;
      showQuickConnectInInspector = false;
      currentPositions = {};
    } else if (ctx.obsTheme) {
      obsTheme = ctx.obsTheme;
    } else if (ctx.theme && !obsTheme) {
      obsTheme = ctx.theme;
    }

    mounted = true;
    bindGlobalListeners();
    renderStudioDom({ fitAfter: isNewServer });
  }

  window.LaconioGraphStudio = {
    render,
    destroy,
    isMounted
  };
})();
