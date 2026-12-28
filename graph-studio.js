/* ==========================================================================
   Hub Laconio — Graph & Connections Studio (v0.39.0)
   Figma UI3 × Notion Monochrome × Obsidian Graph Engine
   Bridge: window.LaconioGraphStudio = { render(container, ctx), destroy(), isMounted() }
   Zero-dependency SVG Engine · 5 Layouts · Nodes & Cards · 3 Edge Routes
   Canvas Tools (V/H/C/N/F) · Undo/Redo · Local Graph · BFS Path · Minimap · Slides · Export
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'crm_laconio_graph_studio_v1';
  const STAGE_W = 1200;
  const STAGE_H = 800;
  const CARD_BASE_W = 196;
  const CARD_BASE_H = 50;
  const MAX_UNDO = 30;
  const MINIMAP_W = 176;
  const MINIMAP_H = 116;

  // =========================================================================
  // 1. Crisp 24-Icon Vector SVG Library + Figma UI3 Utility Icons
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
    chevUp: '<path d="M6 15l6-6 6 6"/>',
    chevRight: '<path d="M9 6l6 6-6 6"/>',
    chevLeft: '<path d="M15 6l-6 6 6 6"/>',
    focus: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    external: '<path d="M14 4h6v6"/><path d="M10 14L20 4"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    save: '<path d="M5 4h11l3 3v13H5V4z"/><path d="M8 4v5h7V4"/><path d="M8 20v-6h8v6"/>',
    panelLeft: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    panelRight: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
    download: '<path d="M12 4v11"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M4 19h16"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 15l-5-5L5 20"/>',
    code: '<path d="M8 9l-4 3 4 3"/><path d="M16 9l4 3-4 3"/><path d="M13 6l-2 12"/>',
    cursor: '<path d="M5 3l14 9-6.5 1.5L9.5 20 5 3z"/>',
    hand: '<path d="M18 11V6a1.5 1.5 0 0 0-3 0v4"/><path d="M15 9V4.5a1.5 1.5 0 0 0-3 0V10"/><path d="M12 9V5.5a1.5 1.5 0 0 0-3 0V11"/><path d="M9 11V8a1.5 1.5 0 0 0-3 0v6a6 6 0 0 0 12 0v-3a1.5 1.5 0 0 0-3 0"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    minimap: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="11" y="10" width="7" height="6" rx="1"/>',
    play: '<polygon points="6 4 20 12 6 20 6 4"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    laser: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    notes: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    route: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M6 15.5V11a3 3 0 0 1 3-3h6a3 3 0 0 0 3-3"/>',
    frame: '<path d="M7 3v18M17 3v18M3 7h18M3 17h18"/>',
    addNode: '<circle cx="11" cy="11" r="6"/><path d="M11 8.5v5M8.5 11h5"/><path d="M17 17l3 3"/>'
  };

  function htmlIcon(name, size, strokeWidth) {
    const s = size || 14;
    const sw = strokeWidth || 1.9;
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
    if (!hex || typeof hex !== 'string') return `rgba(99, 102, 241, ${alpha})`;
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
    return `rgba(99, 102, 241, ${alpha})`;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function trunc(str, maxLen) {
    const s = String(str || '');
    return s.length > maxLen ? `${s.slice(0, maxLen - 1)}…` : s;
  }

  function truncByWidth(str, maxPx, isBold) {
    const s = String(str || '');
    const mul = isBold ? 1.07 : 1;
    let w = 0;
    const widths = [];
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      let cw = 6.9;
      if (/[ilI1.,:;|!'"`\s]/.test(ch)) cw = 3.8;
      else if (/[ШЩЖМЮФWMWmwшщжмюф]/.test(ch)) cw = 9.4;
      else if (/[A-ZА-ЯЁ]/.test(ch)) cw = 8.1;
      cw *= mul;
      widths.push(cw);
      w += cw;
    }
    if (w <= maxPx) return s;
    const ellW = 8.5 * mul;
    let acc = 0;
    let cut = 0;
    for (let i = 0; i < s.length; i++) {
      if (acc + widths[i] + ellW > maxPx) break;
      acc += widths[i];
      cut = i + 1;
    }
    return `${s.slice(0, Math.max(1, cut)).trimEnd()}…`;
  }

  // =========================================================================
  // 2. Semantic Presets, Default Groups & Built-in Templates
  // =========================================================================

  const GROUP_SWATCHES = [
    '#10b981', '#f59e0b', '#6366f1', '#0ea5e9',
    '#ec4899', '#ef4444', '#8b5cf6', '#14b8a6',
    '#f97316', '#22c55e', '#3b82f6', '#64748b'
  ];

  const SEMANTIC_PRESETS = {
    dependency: { id: 'dependency', label: 'Зависимость', color: '#6366f1', icon: 'link', style: 'solid' },
    blocker:    { id: 'blocker',    label: 'Блокирует',    color: '#ef4444', icon: 'lock', style: 'solid' },
    trigger:    { id: 'trigger',    label: 'Триггер',      color: '#f59e0b', icon: 'bolt', style: 'flow' },
    dataflow:   { id: 'dataflow',   label: 'Поток данных', color: '#06b6d4', icon: 'sync', style: 'flow' },
    ai:         { id: 'ai',         label: 'ИИ-связь',     color: '#0ea5e9', icon: 'bot',  style: 'flow' },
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
    { id: 'grp-dev',      name: 'Разработка',            color: '#6366f1', icon: 'target',  isDefault: true },
    { id: 'grp-ai',       name: 'ИИ и автоматизация',    color: '#0ea5e9', icon: 'bot',     isDefault: true },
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
        nodeStyle: 'nodes',
        edgeRoute: 'curve',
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
      id: 'tpl-figma-board',
      name: 'Карточки Figma (90°)',
      layout: 'hierarchy',
      icon: 'layers',
      desc: 'Структурная диаграмма из карточек Figma с ортогональными коннекторами 90°.',
      config: {
        layout: 'hierarchy',
        nodeStyle: 'cards',
        edgeRoute: 'ortho',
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
        nodeStyle: 'cards',
        edgeRoute: 'curve',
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
        nodeStyle: 'nodes',
        edgeRoute: 'curve',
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
        nodeStyle: 'nodes',
        edgeRoute: 'ortho',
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
        nodeStyle: 'nodes',
        edgeRoute: 'curve',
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
    if (node.type === 'ssot-obj') return 'cube';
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
    if (/формула|ссылка \{\{ssot\}\}|ssot|синк|синхр|поток|данн|обновл|sync|api/.test(l)) return 'dataflow';
    if (/триггер|влияет|вызыва|запуск|событ|trigger/.test(l)) return 'trigger';
    if (/смыслов|баланс|эконом|цен|дроп|scale/.test(l)) return 'balance';
    if (/идея|концепт|план|будущ|гипотез/.test(l) || (srcNode && srcNode.type === 'concept') || (dstNode && dstNode.type === 'concept')) return 'idea';
    return 'dependency';
  }

  function defaultGroupIdForNode(node) {
    if (node.type === 'ssot-obj') return 'grp-mech';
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
      nodeNotes: {},
      nodeLabelOverrides: {},
      nodeColorOverrides: {},
      customNodes: [],
      edgeOverrides: {},
      customEdges: [],
      hiddenEdges: [],
      nodeStyle: 'nodes',        // 'nodes' | 'cards'
      edgeRoute: 'curve',        // 'curve' | 'straight' | 'ortho'
      nodeScale: 1,              // 0.75 - 1.45
      edgeWidth: 1.75,           // 1 - 3
      layoutSpread: 1,           // 0.8 - 1.5
      labelMode: 'always',       // 'always' | 'zoom' | 'focus'
      showHulls: false,
      showEdgeIcons: true,
      showNodeIcons: true,
      showFlow: false,
      showSubtasks: false,
      showGrid: true,
      showMinimap: true,
      highlightDeps: false,
      hiddenGroupIds: [],
      soloGroupId: null,
      activeTemplateId: 'tpl-full-arch',
      activeSidebarTab: 'layers', // 'layers' | 'edges' | 'slides' | 'templates'
      leftPaneOpen: true,
      inspectorOpen: true,
      slides: [],
      manualPositions: {}
    };
  }

  function loadServerState(serverId) {
    const root = loadStorageRoot();
    const saved = root.servers[serverId];
    const base = createDefaultServerState();
    if (!saved || typeof saved !== 'object') return base;

    let tab = saved.activeSidebarTab || 'layers';
    if (tab === 'groups') tab = 'layers';
    if (!['layers', 'edges', 'slides', 'templates'].includes(tab)) tab = 'layers';

    return {
      ...base,
      ...saved,
      activeSidebarTab: tab,
      nodeStyle: saved.nodeStyle === 'cards' ? 'cards' : 'nodes',
      edgeRoute: ['curve', 'straight', 'ortho'].includes(saved.edgeRoute) ? saved.edgeRoute : 'curve',
      nodeScale: typeof saved.nodeScale === 'number' ? clamp(saved.nodeScale, 0.75, 1.45) : 1,
      edgeWidth: typeof saved.edgeWidth === 'number' ? clamp(saved.edgeWidth, 1, 3) : 1.75,
      layoutSpread: typeof saved.layoutSpread === 'number' ? clamp(saved.layoutSpread, 0.8, 1.5) : 1,
      labelMode: ['always', 'zoom', 'focus'].includes(saved.labelMode) ? saved.labelMode : 'always',
      showGrid: saved.showGrid !== false,
      showMinimap: saved.showMinimap !== false,
      leftPaneOpen: saved.leftPaneOpen !== false,
      inspectorOpen: saved.inspectorOpen !== false,
      groups: Array.isArray(saved.groups) && saved.groups.length ? saved.groups.map((g) => ({ ...g })) : base.groups,
      nodeGroupMap: (saved.nodeGroupMap && typeof saved.nodeGroupMap === 'object') ? { ...saved.nodeGroupMap } : {},
      nodeIcons: (saved.nodeIcons && typeof saved.nodeIcons === 'object') ? { ...saved.nodeIcons } : {},
      nodeNotes: (saved.nodeNotes && typeof saved.nodeNotes === 'object') ? { ...saved.nodeNotes } : {},
      nodeLabelOverrides: (saved.nodeLabelOverrides && typeof saved.nodeLabelOverrides === 'object') ? { ...saved.nodeLabelOverrides } : {},
      nodeColorOverrides: (saved.nodeColorOverrides && typeof saved.nodeColorOverrides === 'object') ? { ...saved.nodeColorOverrides } : {},
      customNodes: Array.isArray(saved.customNodes) ? saved.customNodes.map((n) => ({ ...n })) : [],
      edgeOverrides: (saved.edgeOverrides && typeof saved.edgeOverrides === 'object') ? JSON.parse(JSON.stringify(saved.edgeOverrides)) : {},
      customEdges: Array.isArray(saved.customEdges) ? saved.customEdges.map((e) => ({ ...e })) : [],
      hiddenEdges: Array.isArray(saved.hiddenEdges) ? saved.hiddenEdges.slice() : [],
      hiddenGroupIds: Array.isArray(saved.hiddenGroupIds) ? saved.hiddenGroupIds.slice() : [],
      slides: Array.isArray(saved.slides) ? saved.slides.map((s) => ({ ...s })) : [],
      manualPositions: (saved.manualPositions && typeof saved.manualPositions === 'object') ? JSON.parse(JSON.stringify(saved.manualPositions)) : {}
    };
  }

  // =========================================================================
  // 5. Studio Instance State, History & Runtime Variables
  // =========================================================================

  let mounted = false;
  let hostContainer = null;
  let rootEl = null;
  let currentCtx = null;
  let lastServerId = null;

  let srvState = createDefaultServerState();
  let customTemplates = [];

  // Runtime transient state
  let obsTheme = 'dark';
  let userToggledTheme = false;
  let searchQuery = '';
  let edgeTypeFilter = 'all';
  let selectedNodeId = null;
  let selectedEdgeId = null;
  let selectedSlideId = null;
  let pinnedNodeId = null;
  let pinnedEdgeId = null;
  let isolatePinned = false;
  let hoveredNodeId = null;
  let hoveredEdgeId = null;

  // Obsidian Local Graph & BFS Shortest Path state
  let localGraphNodeId = null;
  let localGraphDepth = 1; // 1 | 2 | 3 | 'all'
  let pathFinderTargetId = '';
  let pathFinderResult = null; // { sourceId, targetId, nodeIds: [...], edgeIds: [...], found: bool }

  // Figma Tools & Popovers
  let activeTool = 'select'; // 'select' | 'hand' | 'connect' | 'node'
  let spacePanActive = false;
  let connectSourceId = null;
  let connectPointerWorld = null;
  let connectStartedThisPress = false;
  let exportMenuOpen = false;

  // Presentation & Slides state
  let isPresentation = false;
  let activeSlideIdx = 0;
  let presAutoplayTimer = null;
  let presShowNotes = true;
  let laserActive = false;

  // Mobile drawer state (<= 900px)
  let mobileTreeOpen = false;
  let mobileInspectorOpen = false;

  // Sidebar UI inline form states
  let collapsedGroupIds = new Set();
  let expandedTaskSubIds = new Set();
  let showGroupForm = false;
  let editingGroupId = null;
  let groupFormDraft = { name: '', color: '#6366f1', icon: 'cube' };

  let showEdgeForm = false;
  let edgeFormDraft = { source: '', target: '', label: '', semantic: 'dependency', icon: 'link', style: 'solid' };

  let showSaveTemplateForm = false;
  let saveTemplateName = '';

  // Undo / Redo Stacks
  let undoStack = [];
  let redoStack = [];

  // Viewport & animation state
  let panX = 0;
  let panY = 0;
  let zoom = 1;
  let currentPositions = {};
  let lastClusterBoxes = null;
  let layoutRafId = null;
  let cameraRafId = null;

  // Live rendered graph model cache
  let modelCache = null;

  // Drag / pan / minimap gesture state
  let dragState = null;
  let suppressNextClick = false;
  let minimapBounds = { minX: 0, minY: 0, w: STAGE_W, h: STAGE_H, scale: 1, offX: 0, offY: 0 };

  // Window/document listener cleanup list
  let boundCleanups = [];

  function isMobileViewport() {
    return typeof window !== 'undefined' && window.innerWidth <= 900;
  }

  function persistState() {
    if (!currentCtx || !currentCtx.server) return;
    const sid = currentCtx.server.id || 'default';
    const root = loadStorageRoot();
    root.servers[sid] = {
      layout: srvState.layout,
      groups: srvState.groups,
      nodeGroupMap: srvState.nodeGroupMap,
      nodeIcons: srvState.nodeIcons,
      nodeNotes: srvState.nodeNotes,
      nodeLabelOverrides: srvState.nodeLabelOverrides,
      nodeColorOverrides: srvState.nodeColorOverrides,
      customNodes: srvState.customNodes,
      edgeOverrides: srvState.edgeOverrides,
      customEdges: srvState.customEdges,
      hiddenEdges: srvState.hiddenEdges,
      nodeStyle: srvState.nodeStyle,
      edgeRoute: srvState.edgeRoute,
      nodeScale: srvState.nodeScale,
      edgeWidth: srvState.edgeWidth,
      layoutSpread: srvState.layoutSpread,
      labelMode: srvState.labelMode,
      showHulls: srvState.showHulls,
      showEdgeIcons: srvState.showEdgeIcons,
      showNodeIcons: srvState.showNodeIcons,
      showFlow: srvState.showFlow,
      showSubtasks: srvState.showSubtasks,
      showGrid: srvState.showGrid,
      showMinimap: srvState.showMinimap,
      highlightDeps: srvState.highlightDeps,
      hiddenGroupIds: srvState.hiddenGroupIds,
      soloGroupId: srvState.soloGroupId,
      activeTemplateId: srvState.activeTemplateId,
      activeSidebarTab: srvState.activeSidebarTab,
      leftPaneOpen: srvState.leftPaneOpen,
      inspectorOpen: srvState.inspectorOpen,
      slides: srvState.slides,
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

  // Undo / Redo Snapshot Helpers
  function captureHistorySnapshot() {
    return JSON.stringify({
      groups: srvState.groups,
      nodeGroupMap: srvState.nodeGroupMap,
      nodeIcons: srvState.nodeIcons,
      nodeNotes: srvState.nodeNotes,
      nodeLabelOverrides: srvState.nodeLabelOverrides,
      nodeColorOverrides: srvState.nodeColorOverrides,
      customNodes: srvState.customNodes,
      edgeOverrides: srvState.edgeOverrides,
      customEdges: srvState.customEdges,
      hiddenEdges: srvState.hiddenEdges,
      slides: srvState.slides,
      manualPositions: srvState.manualPositions
    });
  }

  function pushUndoSnapshot(preSerialized) {
    const snap = preSerialized || captureHistorySnapshot();
    if (undoStack.length && undoStack[undoStack.length - 1] === snap) return;
    undoStack.push(snap);
    if (undoStack.length > MAX_UNDO) undoStack.shift();
    redoStack = [];
  }

  function restoreHistorySnapshot(serialized) {
    try {
      const data = JSON.parse(serialized);
      srvState.groups = Array.isArray(data.groups) && data.groups.length ? data.groups : DEFAULT_GROUPS.map((g) => ({ ...g }));
      srvState.nodeGroupMap = data.nodeGroupMap || {};
      srvState.nodeIcons = data.nodeIcons || {};
      srvState.nodeNotes = data.nodeNotes || {};
      srvState.nodeLabelOverrides = data.nodeLabelOverrides || {};
      srvState.nodeColorOverrides = data.nodeColorOverrides || {};
      srvState.customNodes = Array.isArray(data.customNodes) ? data.customNodes : [];
      srvState.edgeOverrides = data.edgeOverrides || {};
      srvState.customEdges = Array.isArray(data.customEdges) ? data.customEdges : [];
      srvState.hiddenEdges = Array.isArray(data.hiddenEdges) ? data.hiddenEdges : [];
      srvState.slides = Array.isArray(data.slides) ? data.slides : [];
      srvState.manualPositions = data.manualPositions || {};
      persistState();
    } catch (_e) {
      // Ignore malformed snapshot
    }
  }

  function performUndo() {
    if (!undoStack.length) return;
    const currentSnap = captureHistorySnapshot();
    redoStack.push(currentSnap);
    if (redoStack.length > MAX_UNDO) redoStack.shift();
    const prevSnap = undoStack.pop();
    restoreHistorySnapshot(prevSnap);
    renderStudioDom();
    toast('Действие отменено', 'info');
  }

  function performRedo() {
    if (!redoStack.length) return;
    const currentSnap = captureHistorySnapshot();
    undoStack.push(currentSnap);
    if (undoStack.length > MAX_UNDO) undoStack.shift();
    const nextSnap = redoStack.pop();
    restoreHistorySnapshot(nextSnap);
    renderStudioDom();
    toast('Действие возвращено', 'info');
  }

  // =========================================================================
  // 6. Graph Data Compilation (Merging ctx.graph + Custom Nodes + Groups + Edges)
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

    const combinedRawNodes = [
      ...rawNodes.map((n) => ({ ...n, isCustom: false })),
      ...(srvState.customNodes || []).map((cn) => ({
        id: cn.id,
        label: cn.label || 'Новый узел',
        fullTitle: cn.fullTitle || cn.label || 'Новый узел',
        type: cn.type || 'concept',
        badge: cn.badge || 'Свой узел',
        summary: cn.summary || '',
        isCustom: true
      }))
    ];

    // Build enriched nodes
    const allNodes = [];
    const allNodesMap = {};
    for (const n of combinedRawNodes) {
      let gid = srvState.nodeGroupMap[n.id];
      if (!gid || !groupById[gid]) {
        gid = defaultGroupIdForNode(n);
        if (!groupById[gid] && srvState.groups[0]) gid = srvState.groups[0].id;
      }
      const grp = groupById[gid] || srvState.groups[0] || DEFAULT_GROUPS[0];
      const icon = srvState.nodeIcons[n.id] || inferDefaultNodeIcon(n);
      const overrideLabel = srvState.nodeLabelOverrides && srvState.nodeLabelOverrides[n.id];
      const effLabel = overrideLabel != null && String(overrideLabel).trim() ? String(overrideLabel).trim() : (n.label || n.fullTitle || n.id);
      const effColor = (srvState.nodeColorOverrides && srvState.nodeColorOverrides[n.id]) || grp.color;
      const note = (srvState.nodeNotes && srvState.nodeNotes[n.id]) || '';
      const enriched = {
        ...n,
        label: effLabel,
        fullTitle: overrideLabel != null && String(overrideLabel).trim() ? String(overrideLabel).trim() : (n.fullTitle || effLabel),
        groupId: grp.id,
        groupColor: effColor,
        baseGroupColor: grp.color,
        groupName: grp.name,
        icon,
        note
      };
      allNodes.push(enriched);
      allNodesMap[enriched.id] = enriched;
    }

    // Build enriched edges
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

    // Filter visible nodes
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
        const hay = `${n.fullTitle || ''} ${n.label || ''} ${n.summary || ''} ${n.note || ''} ${n.groupName || ''} ${n.badge || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const visibleNodeSet = new Set(visibleNodes.map((n) => n.id));
    const visibleEdges = allEdges.filter((e) => visibleNodeSet.has(e.source) && visibleNodeSet.has(e.target));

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
          const hay = `${n.fullTitle || ''} ${n.label || ''} ${n.summary || ''} ${n.note || ''} ${n.groupName || ''} ${n.badge || ''}`.toLowerCase();
          if (hay.includes(q)) groupActiveMembers[n.groupId].push(n);
        }
      }
    }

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
    const scale = srvState.nodeScale || 1;
    if (node.type === 'subtask') return 11 * scale;
    const deg = (degreeMap && degreeMap[node.id]) || 0;
    return Math.min(23, 15 + Math.sqrt(deg) * 2.4) * scale;
  }

  function getCardDims() {
    const scale = srvState.nodeScale || 1;
    return {
      w: CARD_BASE_W * scale,
      h: CARD_BASE_H * scale
    };
  }

  // =========================================================================
  // 7. Graph Algorithms: BFS Shortest Path & Local Graph Neighborhood
  // =========================================================================

  function computeShortestPath(model, startId, endId) {
    if (!model || !startId || !endId || startId === endId) return null;
    const adj = {};
    for (const n of model.visibleNodes) adj[n.id] = [];
    for (const e of model.visibleEdges) {
      if (adj[e.source]) adj[e.source].push({ to: e.target, edgeId: e.id });
      if (adj[e.target]) adj[e.target].push({ to: e.source, edgeId: e.id });
    }
    const visited = new Set([startId]);
    const parent = {};
    const queue = [startId];
    let found = false;

    while (queue.length) {
      const cur = queue.shift();
      if (cur === endId) {
        found = true;
        break;
      }
      for (const step of adj[cur] || []) {
        if (!visited.has(step.to)) {
          visited.add(step.to);
          parent[step.to] = { prev: cur, edgeId: step.edgeId };
          queue.push(step.to);
        }
      }
    }

    if (!found) {
      return { sourceId: startId, targetId: endId, nodeIds: [startId, endId], edgeIds: [], found: false };
    }

    const nodeIds = [];
    const edgeIds = [];
    let cur = endId;
    while (cur) {
      nodeIds.unshift(cur);
      const p = parent[cur];
      if (!p) break;
      edgeIds.unshift(p.edgeId);
      cur = p.prev;
    }

    return { sourceId: startId, targetId: endId, nodeIds, edgeIds, found: true };
  }

  function computeLocalNeighborhood(model, rootId, depth) {
    const nodeSet = new Set([rootId]);
    const edgeSet = new Set();
    if (!model || !rootId) return { nodeSet, edgeSet };

    if (depth === 'all') {
      for (const n of model.visibleNodes) nodeSet.add(n.id);
      for (const e of model.visibleEdges) edgeSet.add(e.id);
      return { nodeSet, edgeSet };
    }

    const maxHops = Number(depth) || 1;
    const adj = {};
    for (const n of model.visibleNodes) adj[n.id] = [];
    for (const e of model.visibleEdges) {
      if (adj[e.source]) adj[e.source].push({ to: e.target, edgeId: e.id });
      if (adj[e.target]) adj[e.target].push({ to: e.source, edgeId: e.id });
    }

    const dist = { [rootId]: 0 };
    const queue = [rootId];
    while (queue.length) {
      const cur = queue.shift();
      const d = dist[cur];
      if (d >= maxHops) continue;
      for (const step of adj[cur] || []) {
        if (dist[step.to] == null) {
          dist[step.to] = d + 1;
          nodeSet.add(step.to);
          queue.push(step.to);
        }
      }
    }

    for (const e of model.visibleEdges) {
      if (nodeSet.has(e.source) && nodeSet.has(e.target)) {
        edgeSet.add(e.id);
      }
    }
    return { nodeSet, edgeSet };
  }

  // =========================================================================
  // 8. Five Interactive Layout Engines (web, hierarchy, mindmap, clusters, radial)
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
    const isCard = srvState.nodeStyle === 'cards';
    const card = getCardDims();
    const scale = srvState.nodeScale || 1;
    const boxFor = (n) => {
      if (isCard) {
        return { w: card.w + 26, h: card.h + 24 };
      }
      const isLeaf = n.type === 'subtask';
      const txt = n.label || '';
      return {
        w: Math.max(isLeaf ? 86 : 130, txt.length * 7.1 + 36) * Math.max(0.92, scale),
        h: (isLeaf ? 50 : 66) * Math.max(0.92, scale)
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
    const spread = srvState.layoutSpread || 1;
    const cardMul = srvState.nodeStyle === 'cards' ? 1.2 : 1;

    if (!nodes.length) return { positions: pos, guides: [], clusterBoxes: null };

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
      const rad = activeGroups.length === 1 ? 0 : 215 * spread * cardMul;
      groupAnchor[gid] = { x: cx + Math.cos(ang) * rad * 1.18, y: cy + Math.sin(ang) * rad * 0.88 };
    });

    nodes.forEach((n, idx) => {
      const anc = groupAnchor[n.groupId] || { x: cx, y: cy };
      const a = hashSeed(n.id + 'a') * Math.PI * 2 + idx * 0.37;
      const r = (45 + hashSeed(n.id + 'r') * 85) * spread;
      pos[n.id] = { x: anc.x + Math.cos(a) * r, y: anc.y + Math.sin(a) * r };
    });

    const disp = {};
    for (const n of nodes) disp[n.id] = { x: 0, y: 0 };

    const kRepel = 15200 * spread * spread * cardMul;
    const kSpring = 0.032;
    const idealLen = 158 * spread * cardMul;
    const kCluster = 0.022;
    const kGravity = 0.008;

    const boundMarginX = 95 - (spread - 1) * 320;
    const boundMarginY = 88 - (spread - 1) * 220;
    const minX = Math.min(80, boundMarginX);
    const maxX = Math.max(STAGE_W - 80, STAGE_W - boundMarginX);
    const minY = Math.min(80, boundMarginY);
    const maxY = Math.max(STAGE_H - 80, STAGE_H - boundMarginY);

    for (let iter = 0; iter < 85; iter++) {
      const temp = Math.max(3, 38 * (1 - iter / 85));
      for (const n of nodes) {
        disp[n.id].x = 0;
        disp[n.id].y = 0;
      }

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

      for (const e of edges) {
        const ps = pos[e.source];
        const pt = pos[e.target];
        if (!ps || !pt) continue;
        const dx = pt.x - ps.x;
        const dy = pt.y - ps.y;
        const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
        const f = (dist - idealLen) * kSpring;
        const fx = (dx / dist) * f;
        const fy = (dy / dist) * f;
        disp[e.source].x += fx;
        disp[e.source].y += fy;
        disp[e.target].x -= fx;
        disp[e.target].y -= fy;
      }

      for (const n of nodes) {
        const p = pos[n.id];
        const anc = groupAnchor[n.groupId] || { x: cx, y: cy };
        disp[n.id].x += (anc.x - p.x) * kCluster + (cx - p.x) * kGravity;
        disp[n.id].y += (anc.y - p.y) * kCluster + (cy - p.y) * kGravity;

        const dMag = Math.max(0.01, Math.sqrt(disp[n.id].x ** 2 + disp[n.id].y ** 2));
        const step = Math.min(temp, dMag);
        p.x = clamp(p.x + (disp[n.id].x / dMag) * step, minX, maxX);
        p.y = clamp(p.y + (disp[n.id].y / dMag) * step, minY, maxY);
      }
    }

    resolveLabelOverlaps(nodes, pos, minX - 180, maxX + 180, minY - 140, maxY + 140, 42);
    return { positions: pos, guides: [], clusterBoxes: null };
  }

  function computeHierarchyLayout(model) {
    const nodes = model.visibleNodes;
    const edges = model.visibleEdges;
    const pos = {};
    if (!nodes.length) return { positions: pos, guides: [], clusterBoxes: null };

    const spread = srvState.layoutSpread || 1;
    const isCard = srvState.nodeStyle === 'cards';
    const tierLabels = ['Ядро механик', 'Ивенты и База знаний', 'Задачи разработки', 'ИИ · Концепты · Подзадачи'];
    const tiers = [[], [], [], []];

    for (const n of nodes) {
      if (n.type === 'kb-mech') tiers[0].push(n);
      else if (n.type === 'kb-doc') tiers[1].push(n);
      else if (n.type === 'task') tiers[2].push(n);
      else tiers[3].push(n);
    }

    const adj = {};
    for (const n of nodes) adj[n.id] = [];
    for (const e of edges) {
      if (adj[e.source]) adj[e.source].push(e.target);
      if (adj[e.target]) adj[e.target].push(e.source);
    }

    const nonEmptyTiers = tiers
      .map((list, idx) => ({ list, label: tierLabels[idx], idx }))
      .filter((t) => t.list.length > 0);

    const topPad = 136;
    const tierStepY = nonEmptyTiers.length > 1
      ? Math.max(198, Math.min(240, (STAGE_H - 180) / (nonEmptyTiers.length - 1))) * spread * (isCard ? 1.08 : 1)
      : 0;

    let globalMinX = 44;
    let globalMaxX = STAGE_W - 44;

    function assignTierX(tierObj, tierRowIdx) {
      const list = tierObj.list;
      const baseY = nonEmptyTiers.length === 1 ? STAGE_H / 2 : topPad + tierRowIdx * tierStepY;
      const maxLblLen = list.reduce((mx, n) => Math.max(mx, (n.label || '').length), 12);
      const baseSpacing = isCard ? Math.max(216, getCardDims().w + 38) : Math.max(188, Math.min(234, Math.round(maxLblLen * 7.4 + 46)));
      const minSpacing = baseSpacing * spread;
      const totalW = Math.max((STAGE_W - 180) * spread, (list.length - 1) * minSpacing);
      const stepX = list.length > 1 ? totalW / (list.length - 1) : 0;
      const startX = STAGE_W / 2 - ((list.length - 1) * stepX) / 2;
      const stagger = !isCard && list.length >= 6 ? 16 : 0;
      list.forEach((n, i) => {
        const x = startX + i * stepX;
        const y = baseY + (stagger ? (i % 2 === 0 ? -stagger : stagger) : 0);
        pos[n.id] = { x, y };
        globalMinX = Math.min(globalMinX, x - 110);
        globalMaxX = Math.max(globalMaxX, x + 110);
      });
    }

    nonEmptyTiers.forEach((t, rowIdx) => {
      t.list.sort((a, b) => (model.degree[b.id] || 0) - (model.degree[a.id] || 0));
      assignTierX(t, rowIdx);
    });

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

    const guides = nonEmptyTiers.map((t, rowIdx) => {
      const baseY = nonEmptyTiers.length === 1 ? STAGE_H / 2 : topPad + rowIdx * tierStepY;
      const guideY = baseY - (isCard ? 54 : t.list.length >= 6 ? 62 : 48);
      return { type: 'tier', y: guideY, x1: globalMinX, x2: globalMaxX, label: t.label };
    });

    return { positions: pos, guides, clusterBoxes: null };
  }

  function computeMindmapLayout(model) {
    const nodes = model.visibleNodes;
    const edges = model.visibleEdges;
    const pos = {};
    if (!nodes.length) return { positions: pos, guides: [], clusterBoxes: null };

    const spread = srvState.layoutSpread || 1;
    const isCard = srvState.nodeStyle === 'cards';

    const adj = {};
    for (const n of nodes) adj[n.id] = [];
    for (const e of edges) {
      if (adj[e.source] && adj[e.target]) {
        adj[e.source].push(e.target);
        adj[e.target].push(e.source);
      }
    }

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

    const xStep = (isCard ? 248 : 220) * spread;
    const yStep = (isCard ? 80 : 74) * spread;

    function layoutWing(wingKids, dir) {
      const totalLeaves = wingKids.reduce((s, id) => s + leafSpan[id], 0);
      let cursorY = cy - ((totalLeaves - 1) * yStep) / 2;

      function placeSubtree(id, depth) {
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

    const spread = srvState.layoutSpread || 1;
    const isCard = srvState.nodeStyle === 'cards';

    const groupsWithNodes = srvState.groups
      .map((g) => ({
        group: g,
        members: nodes.filter((n) => n.groupId === g.id)
      }))
      .filter((item) => item.members.length > 0);

    const cellH = (isCard ? 86 : 94) * spread;
    const padX = 44;
    const headerH = 54;
    const padBottom = 34;

    const measured = groupsWithNodes.map((item) => {
      const count = item.members.length;
      const maxLbl = item.members.reduce((mx, n) => Math.max(mx, (n.label || '').length), 12);
      const baseCellW = isCard ? Math.max(212, getCardDims().w + 34) : Math.max(190, Math.min(234, Math.round(maxLbl * 7.4 + 46)));
      const cellW = baseCellW * spread;
      const cols = count <= 2 ? count : Math.min(3, Math.ceil(Math.sqrt(count)));
      const rows = Math.ceil(count / Math.max(1, cols));
      const width = Math.max(260, cols * cellW + padX * 2);
      const height = headerH + rows * cellH + padBottom;
      return { ...item, cellW, cols, rows, width, height };
    });

    const maxCols = measured.length <= 2 ? measured.length : measured.length <= 4 ? 2 : 3;
    const rowsArr = [];
    for (let i = 0; i < measured.length; i += maxCols) {
      rowsArr.push(measured.slice(i, i + maxCols));
    }

    const gapX = 56 * spread;
    const gapY = 52 * spread;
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

        const innerW = box.width - padX * 2;
        box.members.forEach((n, idx) => {
          const r = Math.floor(idx / box.cols);
          const c = idx % box.cols;
          const itemsInRow = r === box.rows - 1 ? box.members.length - r * box.cols : box.cols;
          const rowSpanW = itemsInRow * box.cellW;
          const rowStartX = bx + padX + (innerW - rowSpanW) / 2 + box.cellW / 2;
          const ny = by + headerH + r * cellH + cellH * 0.46;
          pos[n.id] = { x: rowStartX + c * box.cellW, y: ny };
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

    const spread = srvState.layoutSpread || 1;
    const cardMul = srvState.nodeStyle === 'cards' ? 1.24 : 1;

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
    const ringRadii = [0, 190 * spread * cardMul, 355 * spread * cardMul, 505 * spread * cardMul];
    const guides = [];

    for (let rIdx = 1; rIdx <= 3; rIdx++) {
      const list = rings[rIdx];
      if (!list.length) continue;
      list.sort((a, b) => a.groupId.localeCompare(b.groupId) || (model.degree[b.id] || 0) - (model.degree[a.id] || 0));
      const baseR = Math.max(ringRadii[rIdx], (list.length * (srvState.nodeStyle === 'cards' ? 155 : 114)) / (Math.PI * 2));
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

    if (!opts || !opts.ignoreManual) {
      const savedMap = (srvState.manualPositions && srvState.manualPositions[mode]) || {};
      for (const n of model.visibleNodes) {
        if (savedMap[n.id] && typeof savedMap[n.id].x === 'number' && typeof savedMap[n.id].y === 'number') {
          result.positions[n.id] = { x: savedMap[n.id].x, y: savedMap[n.id].y };
        }
      }
    }

    lastClusterBoxes = result.clusterBoxes || null;
    return result;
  }

  // =========================================================================
  // 9. SVG Geometry: 3 Edge Routes (curve, straight, ortho), Cards Clipping & Hulls
  // =========================================================================

  function clipRectEndpoint(cx, cy, targetX, targetY, halfW, halfH, extraPad) {
    const dx = targetX - cx;
    const dy = targetY - cy;
    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return { x: cx, y: cy };
    const hw = halfW + (extraPad || 0);
    const hh = halfH + (extraPad || 0);
    const tx = Math.abs(dx) > 0.001 ? hw / Math.abs(dx) : Infinity;
    const ty = Math.abs(dy) > 0.001 ? hh / Math.abs(dy) : Infinity;
    const t = Math.min(tx, ty, 0.45);
    return { x: cx + dx * t, y: cy + dy * t };
  }

  function buildOrthoPath(sx, sy, tx, ty) {
    const dx = tx - sx;
    const dy = ty - sy;
    const horizontal = Math.abs(dx) >= Math.abs(dy);

    if (Math.abs(dx) < 8 || Math.abs(dy) < 8) {
      return {
        pathD: `M${sx.toFixed(1)},${sy.toFixed(1)} L${tx.toFixed(1)},${ty.toFixed(1)}`,
        mx: (sx + tx) / 2,
        my: (sy + ty) / 2,
        endAngle: Math.atan2(dy, dx)
      };
    }

    if (horizontal) {
      const midX = (sx + tx) / 2;
      const r = Math.min(12, Math.abs(midX - sx) * 0.5, Math.abs(dy) * 0.5);
      const sxDir = dx > 0 ? 1 : -1;
      const syDir = dy > 0 ? 1 : -1;
      const d = [
        `M${sx.toFixed(1)},${sy.toFixed(1)}`,
        `L${(midX - sxDir * r).toFixed(1)},${sy.toFixed(1)}`,
        `Q${midX.toFixed(1)},${sy.toFixed(1)} ${midX.toFixed(1)},${(sy + syDir * r).toFixed(1)}`,
        `L${midX.toFixed(1)},${(ty - syDir * r).toFixed(1)}`,
        `Q${midX.toFixed(1)},${ty.toFixed(1)} ${(midX + sxDir * r).toFixed(1)},${ty.toFixed(1)}`,
        `L${tx.toFixed(1)},${ty.toFixed(1)}`
      ].join(' ');
      return {
        pathD: d,
        mx: midX,
        my: (sy + ty) / 2,
        endAngle: dx >= 0 ? 0 : Math.PI
      };
    } else {
      const midY = (sy + ty) / 2;
      const r = Math.min(12, Math.abs(midY - sy) * 0.5, Math.abs(dx) * 0.5);
      const sxDir = dx > 0 ? 1 : -1;
      const syDir = dy > 0 ? 1 : -1;
      const d = [
        `M${sx.toFixed(1)},${sy.toFixed(1)}`,
        `L${sx.toFixed(1)},${(midY - syDir * r).toFixed(1)}`,
        `Q${sx.toFixed(1)},${midY.toFixed(1)} ${(sx + sxDir * r).toFixed(1)},${midY.toFixed(1)}`,
        `L${(tx - sxDir * r).toFixed(1)},${midY.toFixed(1)}`,
        `Q${tx.toFixed(1)},${midY.toFixed(1)} ${tx.toFixed(1)},${(midY + syDir * r).toFixed(1)}`,
        `L${tx.toFixed(1)},${ty.toFixed(1)}`
      ].join(' ');
      return {
        pathD: d,
        mx: (sx + tx) / 2,
        my: midY,
        endAngle: dy >= 0 ? Math.PI / 2 : -Math.PI / 2
      };
    }
  }

  function computeEdgeGeometry(edge, posMap, degreeMap, allNodesMap, layoutMode) {
    const p1 = posMap[edge.source];
    const p2 = posMap[edge.target];
    if (!p1 || !p2) return null;

    const srcNode = allNodesMap[edge.source];
    const dstNode = allNodesMap[edge.target];
    const isCard = srvState.nodeStyle === 'cards';
    const route = srvState.edgeRoute || 'curve';

    let sx, sy, tx, ty;
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    const ux = dx / dist;
    const uy = dy / dist;

    if (isCard) {
      const card = getCardDims();
      const hw = card.w / 2;
      const hh = card.h / 2;
      const sp = clipRectEndpoint(p1.x, p1.y, p2.x, p2.y, hw, hh, 3);
      const tp = clipRectEndpoint(p2.x, p2.y, p1.x, p1.y, hw, hh, 8);
      sx = sp.x;
      sy = sp.y;
      tx = tp.x;
      ty = tp.y;
    } else {
      const r1 = srcNode ? getNodeRadius(srcNode, degreeMap) : 16;
      const r2 = dstNode ? getNodeRadius(dstNode, degreeMap) : 16;
      const startPad = r1 + 3;
      const endPad = r2 + 8;
      sx = p1.x + ux * Math.min(startPad, dist * 0.35);
      sy = p1.y + uy * Math.min(startPad, dist * 0.35);
      tx = p2.x - ux * Math.min(endPad, dist * 0.35);
      ty = p2.y - uy * Math.min(endPad, dist * 0.35);
    }

    let pathD = '';
    let mx = (sx + tx) / 2;
    let my = (sy + ty) / 2;
    let endAngle = Math.atan2(ty - sy, tx - sx);

    if (route === 'straight') {
      pathD = `M${sx.toFixed(1)},${sy.toFixed(1)} L${tx.toFixed(1)},${ty.toFixed(1)}`;
      mx = (sx + tx) / 2;
      my = (sy + ty) / 2;
      endAngle = Math.atan2(ty - sy, tx - sx);
    } else if (route === 'ortho') {
      const ortho = buildOrthoPath(sx, sy, tx, ty);
      pathD = ortho.pathD;
      mx = ortho.mx;
      my = ortho.my;
      endAngle = ortho.endAngle;
    } else if (layoutMode === 'hierarchy') {
      const midY = (sy + ty) / 2;
      pathD = `M${sx.toFixed(1)},${sy.toFixed(1)} C${sx.toFixed(1)},${midY.toFixed(1)} ${tx.toFixed(1)},${midY.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)}`;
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
      const crossGroup = srcNode && dstNode && srcNode.groupId !== dstNode.groupId;
      const bow = layoutMode === 'clusters' && crossGroup ? Math.min(48, dist * 0.16) : Math.min(28, dist * 0.11);
      const nx = -uy;
      const ny = ux;
      const cpx = (sx + tx) / 2 + nx * bow;
      const cpy = (sy + ty) / 2 + ny * bow;
      pathD = `M${sx.toFixed(1)},${sy.toFixed(1)} Q${cpx.toFixed(1)},${cpy.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)}`;
      mx = 0.25 * sx + 0.5 * cpx + 0.25 * tx;
      my = 0.25 * sy + 0.5 * cpy + 0.25 * ty;
      endAngle = Math.atan2(ty - cpy, tx - cpx);
    }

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

    const isCard = srvState.nodeStyle === 'cards';
    const card = getCardDims();

    for (const g of srvState.groups) {
      const members = model.visibleNodes.filter((n) => n.groupId === g.id && posMap[n.id]);
      if (!members.length) continue;

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const n of members) {
        const p = posMap[n.id];
        if (isCard) {
          minX = Math.min(minX, p.x - card.w / 2 - 12);
          maxX = Math.max(maxX, p.x + card.w / 2 + 12);
          minY = Math.min(minY, p.y - card.h / 2 - 12);
          maxY = Math.max(maxY, p.y + card.h / 2 + 12);
        } else {
          const r = getNodeRadius(n, model.degree);
          const labelHalfW = Math.min(76, Math.max(38, (n.label || '').length * 3.6));
          minX = Math.min(minX, p.x - Math.max(r + 14, labelHalfW));
          maxX = Math.max(maxX, p.x + Math.max(r + 14, labelHalfW));
          minY = Math.min(minY, p.y - r - 12);
          maxY = Math.max(maxY, p.y + r + 28);
        }
      }

      const padX = 26;
      const headerH = 42;
      const padBottom = 20;
      let x = minX - padX;
      let y = minY - headerH;
      let w = Math.max(180, maxX - minX + padX * 2);
      let h = Math.max(108, maxY - minY + headerH + padBottom);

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
  // 10. Camera Engine, Smooth Fly-To, Minimap Sync & Layout Animation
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
    stopPresAutoplay();
  }

  function stopPresAutoplay() {
    if (presAutoplayTimer) {
      clearInterval(presAutoplayTimer);
      presAutoplayTimer = null;
    }
  }

  function updateLabelVisibility() {
    if (!rootEl || !modelCache || srvState.nodeStyle === 'cards') return;
    const svg = rootEl.querySelector('#obs-svg');
    if (!svg) return;
    const mode = srvState.labelMode || 'always';

    const activeIds = new Set();
    if (selectedNodeId) activeIds.add(selectedNodeId);
    if (pinnedNodeId) activeIds.add(pinnedNodeId);
    if (hoveredNodeId) activeIds.add(hoveredNodeId);
    if (localGraphNodeId) activeIds.add(localGraphNodeId);
    if (pathFinderResult && pathFinderResult.nodeIds) {
      for (const id of pathFinderResult.nodeIds) activeIds.add(id);
    }
    const focusRoot = hoveredNodeId || pinnedNodeId || selectedNodeId;
    if (focusRoot) {
      for (const e of modelCache.visibleEdges) {
        if (e.source === focusRoot) activeIds.add(e.target);
        if (e.target === focusRoot) activeIds.add(e.source);
      }
    }

    svg.querySelectorAll('.obs-node-group[data-obs-node]').forEach((g) => {
      const nid = g.getAttribute('data-obs-node');
      const lbl = g.querySelector('.gs-node-label');
      if (!lbl) return;
      let visible = true;
      if (mode === 'zoom') {
        visible = zoom >= 0.72 || activeIds.has(nid);
      } else if (mode === 'focus') {
        visible = activeIds.size === 0 ? zoom >= 1.15 : activeIds.has(nid);
      }
      lbl.style.opacity = visible ? '' : '0';
    });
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
    updateLabelVisibility();
    updateMinimapViewportRect();
  }

  function animateCameraTo(targetPanX, targetPanY, targetZoom, durMs) {
    if (cameraRafId) cancelAnimationFrame(cameraRafId);
    const sPanX = panX;
    const sPanY = panY;
    const sZoom = zoom;
    const start = performance.now();
    const dur = durMs || 380;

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

  function flyToWorldPoint(wx, wy, targetZoom) {
    const z = clamp(targetZoom || Math.max(zoom, 1.05), 0.45, 2.2);
    const tPanX = STAGE_W / 2 - wx * z;
    const tPanY = STAGE_H / 2 - wy * z;
    animateCameraTo(tPanX, tPanY, z, 360);
  }

  function flyToNode(nodeId, preferredZoom) {
    const p = currentPositions[nodeId];
    if (!p) return;
    flyToWorldPoint(p.x, p.y, preferredZoom || Math.max(zoom, 1.08));
  }

  function flyToEdge(edgeId) {
    if (!modelCache || !modelCache.allEdgesMap[edgeId]) return;
    const e = modelCache.allEdgesMap[edgeId];
    const p1 = currentPositions[e.source];
    const p2 = currentPositions[e.target];
    if (!p1 || !p2) return;
    flyToWorldPoint((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, Math.max(zoom, 1.0));
  }

  function computeFitCamera(nodesList, posSource) {
    const list = nodesList && nodesList.length ? nodesList : (modelCache ? modelCache.visibleNodes : []);
    if (!list.length) return null;
    const map = posSource || currentPositions;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    const padX = srvState.nodeStyle === 'cards' ? 128 : 110;
    const padY = srvState.nodeStyle === 'cards' ? 76 : 84;

    for (const n of list) {
      const p = map[n.id];
      if (!p) continue;
      minX = Math.min(minX, p.x - padX);
      maxX = Math.max(maxX, p.x + padX);
      minY = Math.min(minY, p.y - padY);
      maxY = Math.max(maxY, p.y + padY);
    }
    if (!isFinite(minX)) return null;

    const bw = Math.max(260, maxX - minX);
    const bh = Math.max(220, maxY - minY);
    const padRatio = isPresentation ? 0.88 : 0.84;
    const targetZoom = clamp(Math.min((STAGE_W * padRatio) / bw, (STAGE_H * padRatio) / bh), 0.34, 1.45);
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    return {
      zoom: targetZoom,
      panX: STAGE_W / 2 - midX * targetZoom,
      panY: STAGE_H / 2 - midY * targetZoom + 10
    };
  }

  function fitToView(animate, targetPositions, subsetNodes) {
    const cam = computeFitCamera(subsetNodes, targetPositions);
    if (!cam) return;
    if (!animate) {
      panX = cam.panX;
      panY = cam.panY;
      zoom = cam.zoom;
      applyViewportTransform();
      return;
    }
    animateCameraTo(cam.panX, cam.panY, cam.zoom, 360);
  }

  function updateSvgGeometryInPlace(clusterBoxes) {
    if (!rootEl || !modelCache) return;
    const svg = rootEl.querySelector('#obs-svg');
    if (!svg) return;

    svg.querySelectorAll('.obs-node-group[data-obs-node]').forEach((g) => {
      const id = g.getAttribute('data-obs-node');
      const p = currentPositions[id];
      if (p) g.setAttribute('transform', `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})`);
    });

    svg.querySelectorAll('.gs-edge-group[data-edge-id]').forEach((eg) => {
      const eid = eg.getAttribute('data-edge-id');
      const edge = modelCache.allEdgesMap[eid];
      if (!edge) return;
      const geom = computeEdgeGeometry(edge, currentPositions, modelCache.degree, modelCache.allNodesMap, srvState.layout);
      if (!geom) return;
      const hit = eg.querySelector('.gs-edge-hit');
      const line = eg.querySelector('.gs-edge-path');
      const arrow = eg.querySelector('.gs-edge-arrow');
      const badge = eg.querySelector('.gs-edge-badge-g');
      if (hit) hit.setAttribute('d', geom.pathD);
      if (line) line.setAttribute('d', geom.pathD);
      if (arrow) arrow.setAttribute('points', geom.arrowPoints);
      if (badge) badge.setAttribute('transform', `translate(${geom.mx.toFixed(1)}, ${geom.my.toFixed(1)})`);
    });

    const hullsLayer = svg.querySelector('#obs-hulls');
    if (hullsLayer) {
      hullsLayer.innerHTML = renderHullsSvg(modelCache, currentPositions, clusterBoxes);
    }

    // Update live coordinates in inspector if dragging selected node
    if (selectedNodeId && currentPositions[selectedNodeId]) {
      const xInp = rootEl.querySelector('#gs-insp-coord-x');
      const yInp = rootEl.querySelector('#gs-insp-coord-y');
      if (xInp && document.activeElement !== xInp) xInp.value = Math.round(currentPositions[selectedNodeId].x);
      if (yInp && document.activeElement !== yInp) yInp.value = Math.round(currentPositions[selectedNodeId].y);
    }

    renderMinimapInPlace();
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

    if (rootEl) {
      const guidesEl = rootEl.querySelector('#obs-guides');
      if (guidesEl) guidesEl.innerHTML = renderGuidesSvg(targetLayoutResult.guides);
    }

    if (shouldFit) {
      fitToView(true, toPos);
    }

    const start = performance.now();
    const duration = 440;

    function step(now) {
      const raw = Math.min(1, (now - start) / duration);
      const t = 1 - Math.pow(1 - raw, 3);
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
  // 11. Interactive Minimap Renderer & Coordinate Mapping
  // =========================================================================

  function computeMinimapMetrics(model, posMap) {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const n of (model && model.visibleNodes) || []) {
      const p = posMap[n.id];
      if (!p) continue;
      minX = Math.min(minX, p.x - 100);
      maxX = Math.max(maxX, p.x + 100);
      minY = Math.min(minY, p.y - 80);
      maxY = Math.max(maxY, p.y + 80);
    }
    // Include current viewport world rect so viewport always stays visible in minimap
    const vx1 = -panX / zoom;
    const vy1 = -panY / zoom;
    const vx2 = (STAGE_W - panX) / zoom;
    const vy2 = (STAGE_H - panY) / zoom;

    if (!isFinite(minX)) {
      minX = 0; maxX = STAGE_W; minY = 0; maxY = STAGE_H;
    } else {
      minX = Math.min(minX, vx1);
      maxX = Math.max(maxX, vx2);
      minY = Math.min(minY, vy1);
      maxY = Math.max(maxY, vy2);
    }

    const pad = 60;
    minX -= pad; maxX += pad; minY -= pad; maxY += pad;
    const w = Math.max(400, maxX - minX);
    const h = Math.max(300, maxY - minY);
    const innerW = MINIMAP_W - 12;
    const innerH = MINIMAP_H - 12;
    const scale = Math.min(innerW / w, innerH / h);
    const offX = (MINIMAP_W - w * scale) / 2;
    const offY = (MINIMAP_H - h * scale) / 2;

    minimapBounds = { minX, minY, w, h, scale, offX, offY };
    return minimapBounds;
  }

  function renderMinimapInnerSvg(model, posMap) {
    if (!model) return '';
    const m = computeMinimapMetrics(model, posMap);
    const toMX = (wx) => m.offX + (wx - m.minX) * m.scale;
    const toMY = (wy) => m.offY + (wy - m.minY) * m.scale;

    const edgesHtml = model.visibleEdges
      .map((e) => {
        const p1 = posMap[e.source];
        const p2 = posMap[e.target];
        if (!p1 || !p2) return '';
        return `<line x1="${toMX(p1.x).toFixed(1)}" y1="${toMY(p1.y).toFixed(1)}" x2="${toMX(p2.x).toFixed(1)}" y2="${toMY(p2.y).toFixed(1)}" stroke="currentColor" stroke-opacity="0.22" stroke-width="1" />`;
      })
      .join('');

    const nodesHtml = model.visibleNodes
      .map((n) => {
        const p = posMap[n.id];
        if (!p) return '';
        const mx = toMX(p.x);
        const my = toMY(p.y);
        const isSel = selectedNodeId === n.id;
        return `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="${isSel ? 3.4 : 2.3}" fill="${n.groupColor}" />`;
      })
      .join('');

    const vx1 = toMX(-panX / zoom);
    const vy1 = toMY(-panY / zoom);
    const vw = (STAGE_W / zoom) * m.scale;
    const vh = (STAGE_H / zoom) * m.scale;

    return `
      ${edgesHtml}
      ${nodesHtml}
      <rect class="gs-minimap-viewport" x="${vx1.toFixed(1)}" y="${vy1.toFixed(1)}" width="${Math.max(10, vw).toFixed(1)}" height="${Math.max(8, vh).toFixed(1)}" rx="3" />
    `;
  }

  function renderMinimapInPlace() {
    if (!rootEl || !srvState.showMinimap || isPresentation) return;
    const mmSvg = rootEl.querySelector('.gs-minimap-svg');
    if (mmSvg && modelCache) {
      mmSvg.innerHTML = renderMinimapInnerSvg(modelCache, currentPositions);
    }
  }

  function updateMinimapViewportRect() {
    if (!rootEl || !srvState.showMinimap || isPresentation) return;
    const mmSvg = rootEl.querySelector('.gs-minimap-svg');
    if (!mmSvg || !modelCache) return;
    const rect = mmSvg.querySelector('.gs-minimap-viewport');
    if (!rect) return;
    const m = minimapBounds;
    const vx1 = m.offX + (-panX / zoom - m.minX) * m.scale;
    const vy1 = m.offY + (-panY / zoom - m.minY) * m.scale;
    const vw = (STAGE_W / zoom) * m.scale;
    const vh = (STAGE_H / zoom) * m.scale;
    rect.setAttribute('x', vx1.toFixed(1));
    rect.setAttribute('y', vy1.toFixed(1));
    rect.setAttribute('width', Math.max(10, vw).toFixed(1));
    rect.setAttribute('height', Math.max(8, vh).toFixed(1));
  }

  function panCameraFromMinimapEvent(e) {
    if (!rootEl) return;
    const mmSvg = rootEl.querySelector('.gs-minimap-svg');
    if (!mmSvg) return;
    const r = mmSvg.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / Math.max(1, r.width)) * MINIMAP_W;
    const my = ((e.clientY - r.top) / Math.max(1, r.height)) * MINIMAP_H;
    const m = minimapBounds;
    const wx = m.minX + (mx - m.offX) / Math.max(0.0001, m.scale);
    const wy = m.minY + (my - m.offY) / Math.max(0.0001, m.scale);
    panX = STAGE_W / 2 - wx * zoom;
    panY = STAGE_H / 2 - wy * zoom;
    applyViewportTransform();
  }

  // =========================================================================
  // 12. SVG Layer Renderers (Guides, Hulls, Edges, Draft Edge, Nodes/Cards)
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
        const fillOp = isLight ? 0.065 : 0.095;
        const strokeOp = isLight ? 0.30 : 0.34;
        const headFill = hexToRgba(h.group.color, isLight ? 0.12 : 0.20);
        const titleColor = isLight ? '#1c1d21' : '#eceef2';
        return `
          <g class="gs-hull-group" data-hull-group="${esc(h.group.id)}">
            <rect class="gs-hull-rect" x="${h.x.toFixed(1)}" y="${h.y.toFixed(1)}" width="${h.w.toFixed(1)}" height="${h.h.toFixed(1)}" rx="14"
              fill="${hexToRgba(h.group.color, fillOp)}" stroke="${hexToRgba(h.group.color, strokeOp)}" stroke-width="1.4" stroke-dasharray="${srvState.layout === 'clusters' ? 'none' : '6 4'}" />
            <rect class="gs-hull-header-bg" x="${(h.x + 10).toFixed(1)}" y="${(h.y + 8).toFixed(1)}" width="${Math.min(h.w - 20, Math.max(128, h.group.name.length * 7.5 + 56)).toFixed(1)}" height="24" rx="7" fill="${headFill}" />
            <g transform="translate(${(h.x + 23).toFixed(1)}, ${(h.y + 20).toFixed(1)})">${svgIconPaths(h.group.icon || 'cube', 13, h.group.color, 2.2)}</g>
            <text class="gs-hull-title" x="${(h.x + 35).toFixed(1)}" y="${(h.y + 24).toFixed(1)}" font-size="12" fill="${titleColor}">${esc(h.group.name)}</text>
            <text class="gs-hull-count" x="${(h.x + h.w - 14).toFixed(1)}" y="${(h.y + 24).toFixed(1)}" text-anchor="end" font-size="12" fill="${h.group.color}">${h.count}</text>
          </g>
        `;
      })
      .join('');
  }

  function renderDraftEdgeSvg() {
    if (!connectSourceId || !connectPointerWorld || !currentPositions[connectSourceId]) return '';
    const p1 = currentPositions[connectSourceId];
    const p2 = connectPointerWorld;
    return `
      <line x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}"
        stroke="#6366f1" stroke-width="2" stroke-dasharray="6 5" stroke-linecap="round" pointer-events="none" />
      <circle cx="${p2.x.toFixed(1)}" cy="${p2.y.toFixed(1)}" r="5" fill="#6366f1" fill-opacity="0.3" stroke="#6366f1" stroke-width="1.5" pointer-events="none" />
    `;
  }

  function updateDraftEdgeInPlace() {
    if (!rootEl) return;
    const el = rootEl.querySelector('#obs-draft-edge');
    if (el) el.innerHTML = renderDraftEdgeSvg();
  }

  function renderEdgesSvg(model, posMap) {
    const isLight = obsTheme === 'light';
    const baseW = srvState.edgeWidth || 1.75;
    const pathEdgeSet = new Set((pathFinderResult && pathFinderResult.edgeIds) || []);

    return model.visibleEdges
      .map((e) => {
        const geom = computeEdgeGeometry(e, posMap, model.degree, model.allNodesMap, srvState.layout);
        if (!geom) return '';
        const isSel = selectedEdgeId === e.id;
        const isPath = pathEdgeSet.has(e.id);
        const isDepPriority = srvState.highlightDeps && (e.semantic === 'dependency' || e.semantic === 'blocker');
        const effectiveFlow = e.style === 'flow' || (srvState.showFlow && e.style !== 'dashed') || isPath;
        const lineClass = effectiveFlow ? 'is-flow' : e.style === 'dashed' ? 'is-dashed' : '';
        const strokeWidth = isSel || isPath ? Math.max(baseW + 1.2, 2.8) : isDepPriority ? baseW + 0.6 : baseW;
        const strokeOp = isSel || isPath || isDepPriority ? 0.96 : (isLight ? 0.66 : 0.62);
        const showCaption = isSel || isDepPriority || isPath;
        const captionText = trunc(e.label, 20);
        const captionW = Math.max(60, captionText.length * 6.5 + 16);

        const badgeHtml = srvState.showEdgeIcons
          ? `
            <g class="gs-edge-badge-g" transform="translate(${geom.mx.toFixed(1)}, ${geom.my.toFixed(1)})">
              <title>${esc(e.label)} (${esc((SEMANTIC_PRESETS[e.semantic] || {}).label || 'Связь')}) — клик для редактирования</title>
              <circle class="gs-edge-badge-circle" r="${isSel || isPath ? 12.5 : 10.5}" stroke="${e.color}" />
              ${svgIconPaths(e.icon || 'link', 11.5, e.color, 2.1)}
              <g class="gs-edge-caption" style="opacity:${showCaption ? 1 : 0};pointer-events:none" transform="translate(0, 20)">
                <rect class="gs-edge-caption-bg" x="${(-captionW / 2).toFixed(1)}" y="-9" width="${captionW.toFixed(1)}" height="18" rx="5" stroke="${hexToRgba(e.color, 0.45)}" />
                <text class="gs-edge-caption-text" x="0" y="3.8" text-anchor="middle">${esc(captionText)}</text>
              </g>
            </g>
          `
          : `
            <g class="gs-edge-badge-g" transform="translate(${geom.mx.toFixed(1)}, ${geom.my.toFixed(1)})">
              <g class="gs-edge-caption" style="opacity:${showCaption ? 1 : 0};pointer-events:none">
                <rect class="gs-edge-caption-bg" x="${(-captionW / 2).toFixed(1)}" y="-9" width="${captionW.toFixed(1)}" height="18" rx="5" stroke="${hexToRgba(e.color, 0.45)}" />
                <text class="gs-edge-caption-text" x="0" y="3.8" text-anchor="middle">${esc(captionText)}</text>
              </g>
            </g>
          `;

        return `
          <g class="obs-edge-group gs-edge-group ${isSel ? 'is-selected' : ''} ${isPath ? 'is-path-edge' : ''}" data-edge-id="${esc(e.id)}" data-edge-src="${esc(e.source)}" data-edge-dst="${esc(e.target)}">
            <path class="gs-edge-hit" d="${geom.pathD}" />
            <path class="gs-edge-path gs-edge-line ${lineClass}" d="${geom.pathD}" stroke="${e.color}" stroke-width="${strokeWidth.toFixed(2)}" stroke-opacity="${strokeOp}" />
            <polygon class="gs-edge-arrow" points="${geom.arrowPoints}" fill="${e.color}" fill-opacity="${Math.min(1, strokeOp + 0.16)}" />
            ${badgeHtml}
          </g>
        `;
      })
      .join('');
  }

  function renderNodesSvg(model, posMap) {
    const isCard = srvState.nodeStyle === 'cards';
    const scale = srvState.nodeScale || 1;
    const pathNodeSet = new Set((pathFinderResult && pathFinderResult.nodeIds) || []);

    return model.visibleNodes
      .map((n) => {
        const p = posMap[n.id];
        if (!p) return '';
        const col = n.groupColor || '#6366f1';
        const isSel = selectedNodeId === n.id;
        const isPinned = pinnedNodeId === n.id;
        const isPath = pathNodeSet.has(n.id);
        const isConnectSrc = connectSourceId === n.id;
        const deg = model.degree[n.id] || 0;
        const cls = [
          'obs-node-group',
          isCard ? 'is-card' : '',
          isSel ? 'is-selected' : '',
          isPinned ? 'is-pinned' : '',
          isPath ? 'is-path-node' : '',
          isConnectSrc ? 'is-connect-src' : ''
        ].filter(Boolean).join(' ');

        if (isCard) {
          const halfW = CARD_BASE_W / 2;
          const halfH = CARD_BASE_H / 2;
          const cardTitle = truncByWidth(n.label, 102, true);
          const cardMeta = truncByWidth(n.badge || n.groupName, 106, false);
          const scaleWrapStart = Math.abs(scale - 1) > 0.01 ? `<g transform="scale(${scale.toFixed(3)})">` : '';
          const scaleWrapEnd = Math.abs(scale - 1) > 0.01 ? `</g>` : '';

          return `
            <g class="${cls}" data-obs-node="${esc(n.id)}" transform="translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})">
              <title>${esc(n.fullTitle)} · ${esc(n.groupName)} (${deg} связей · 2× клик — фокус)</title>
              ${scaleWrapStart}
                <rect class="gs-card-bg" x="${-halfW}" y="${-halfH}" width="${CARD_BASE_W}" height="${CARD_BASE_H}" rx="10" />
                <rect class="gs-card-stripe" x="${(-halfW + 3).toFixed(1)}" y="${(-halfH + 7).toFixed(1)}" width="3.5" height="${(CARD_BASE_H - 14).toFixed(1)}" rx="1.75" fill="${col}" />
                <rect class="gs-card-icon-bg" x="${(-halfW + 13).toFixed(1)}" y="-14" width="28" height="28" rx="7" fill="${hexToRgba(col, 0.16)}" />
                ${srvState.showNodeIcons ? `<g transform="translate(${(-halfW + 27).toFixed(1)}, 0)">${svgIconPaths(n.icon, 14, col, 2.1)}</g>` : `<circle cx="${(-halfW + 27).toFixed(1)}" cy="0" r="5" fill="${col}" />`}
                <g clip-path="url(#gs-card-text-clip)">
                  <text class="gs-card-title" x="${(-halfW + 48).toFixed(1)}" y="-3" font-size="12">${esc(cardTitle)}</text>
                  <text class="gs-card-meta" x="${(-halfW + 48).toFixed(1)}" y="13" font-size="12">${esc(cardMeta)}</text>
                </g>
                <rect x="${(halfW - 29).toFixed(1)}" y="-10" width="22" height="20" rx="6" fill="var(--gs-panel-hover)" />
                <text class="gs-card-badge" x="${(halfW - 18).toFixed(1)}" y="4" text-anchor="middle" font-size="12">${deg}</text>
              ${scaleWrapEnd}
            </g>
          `;
        }

        const r = getNodeRadius(n, model.degree);
        const iconSize = Math.max(10, Math.round(r * 1.04));

        return `
          <g class="${cls}" data-obs-node="${esc(n.id)}" transform="translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})">
            <title>${esc(n.fullTitle)} · ${esc(n.groupName)} (${deg} связей · 2× клик — фокус)</title>
            <circle class="gs-node-pin-ring" r="${(r + 10).toFixed(1)}" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="4 3" />
            <circle class="gs-node-halo" r="${(r + 7).toFixed(1)}" fill="${col}" />
            <circle class="gs-node-core" r="${r.toFixed(1)}" fill="${col}" />
            ${srvState.showNodeIcons ? svgIconPaths(n.icon, iconSize, '#ffffff', 2.2) : ''}
            <text class="gs-node-label" y="${(r + 17).toFixed(1)}" text-anchor="middle" font-size="12">${esc(n.label)}</text>
          </g>
        `;
      })
      .join('');
  }

  // =========================================================================
  // 13. Focus, Local Graph, Path Finder & Hover Dimming
  // =========================================================================

  function applyFocusState() {
    if (!rootEl || !modelCache) return;
    const svg = rootEl.querySelector('#obs-svg');
    if (!svg) return;

    const clearAllDim = () => {
      svg.querySelectorAll('.obs-node-group, .gs-edge-group').forEach((el) => {
        el.classList.remove('is-dimmed', 'gs-dimmed', 'gs-deep-dimmed', 'gs-hidden-el');
      });
    };

    // Priority 1: Shortest Path highlight
    if (pathFinderResult && pathFinderResult.nodeIds && pathFinderResult.nodeIds.length) {
      const pNodes = new Set(pathFinderResult.nodeIds);
      const pEdges = new Set(pathFinderResult.edgeIds || []);
      svg.querySelectorAll('.obs-node-group').forEach((g) => {
        const nid = g.getAttribute('data-obs-node');
        const keep = pNodes.has(nid);
        g.classList.toggle('is-dimmed', !keep);
        g.classList.toggle('gs-dimmed', !keep);
        g.classList.remove('gs-deep-dimmed', 'gs-hidden-el');
      });
      svg.querySelectorAll('.gs-edge-group').forEach((g) => {
        const eid = g.getAttribute('data-edge-id');
        const keep = pEdges.has(eid);
        g.classList.toggle('is-dimmed', !keep);
        g.classList.toggle('gs-dimmed', !keep);
        g.classList.remove('gs-deep-dimmed', 'gs-hidden-el');
        const cap = g.querySelector('.gs-edge-caption');
        if (cap) cap.style.opacity = keep ? '1' : '0';
      });
      updateLabelVisibility();
      return;
    }

    // Priority 2: Obsidian Local Graph neighborhood (1/2/3/all hops)
    if (localGraphNodeId && modelCache.allNodesMap[localGraphNodeId]) {
      const nb = computeLocalNeighborhood(modelCache, localGraphNodeId, localGraphDepth);
      svg.querySelectorAll('.obs-node-group').forEach((g) => {
        const nid = g.getAttribute('data-obs-node');
        const keep = nb.nodeSet.has(nid);
        g.classList.toggle('is-dimmed', !keep);
        g.classList.toggle('gs-dimmed', !keep);
        g.classList.remove('gs-deep-dimmed', 'gs-hidden-el');
      });
      svg.querySelectorAll('.gs-edge-group').forEach((g) => {
        const eid = g.getAttribute('data-edge-id');
        const keep = nb.edgeSet.has(eid);
        g.classList.toggle('is-dimmed', !keep);
        g.classList.toggle('gs-dimmed', !keep);
        g.classList.remove('gs-deep-dimmed', 'gs-hidden-el');
        const cap = g.querySelector('.gs-edge-caption');
        if (cap) cap.style.opacity = keep && eid === selectedEdgeId ? '1' : '0';
      });
      updateLabelVisibility();
      return;
    }

    // Priority 3: Pinned or Hovered Edge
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
        g.classList.toggle('is-dimmed', !keep && !isPin);
        g.classList.toggle('gs-dimmed', !keep && !isPin);
      });
      svg.querySelectorAll('.gs-edge-group').forEach((g) => {
        const eid = g.getAttribute('data-edge-id');
        const match = eid === activeEdgeId;
        g.classList.toggle('gs-hidden-el', !match && isPin && isolatePinned);
        g.classList.toggle('gs-deep-dimmed', !match && isPin && !isolatePinned);
        g.classList.toggle('is-dimmed', !match && !isPin);
        g.classList.toggle('gs-dimmed', !match && !isPin);
        const cap = g.querySelector('.gs-edge-caption');
        if (cap) cap.style.opacity = match ? '1' : '0';
      });
      updateLabelVisibility();
      return;
    }

    // Priority 4: Pinned or Hovered Node
    const focusNodeId = pinnedNodeId || hoveredNodeId;
    const isPin = Boolean(pinnedNodeId && focusNodeId === pinnedNodeId);

    if (!focusNodeId) {
      clearAllDim();
      svg.querySelectorAll('.gs-edge-group').forEach((g) => {
        const eid = g.getAttribute('data-edge-id');
        const e = modelCache.allEdgesMap[eid];
        const keepCap = eid === selectedEdgeId || (srvState.highlightDeps && e && (e.semantic === 'dependency' || e.semantic === 'blocker'));
        const cap = g.querySelector('.gs-edge-caption');
        if (cap) cap.style.opacity = keepCap ? '1' : '0';
      });
      updateLabelVisibility();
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
      g.classList.toggle('is-dimmed', !rel && !isPin);
      g.classList.toggle('gs-dimmed', !rel && !isPin);
    });

    svg.querySelectorAll('.gs-edge-group').forEach((g) => {
      const s = g.getAttribute('data-edge-src');
      const d = g.getAttribute('data-edge-dst');
      const rel = s === focusNodeId || d === focusNodeId;
      g.classList.toggle('gs-hidden-el', !rel && isPin && isolatePinned);
      g.classList.toggle('gs-deep-dimmed', !rel && isPin && !isolatePinned);
      g.classList.toggle('is-dimmed', !rel && !isPin);
      g.classList.toggle('gs-dimmed', !rel && !isPin);
      const cap = g.querySelector('.gs-edge-caption');
      if (cap) cap.style.opacity = rel ? '1' : '0';
    });
    updateLabelVisibility();
  }

  // =========================================================================
  // 14. Left Docked Pane HTML Builders (Слои | Связи | Слайды | Шаблоны)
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

  function renderLayersTabHtml(model) {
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
          <button type="button" class="gs-btn primary full" data-gs-action="save-group-form">
            ${editingGroupId ? 'Сохранить' : 'Создать группу'}
          </button>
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
                            <div class="gs-tree-node-row gs-node-row ${isSel ? 'active' : ''} ${isPin ? 'is-pinned' : ''}" data-gs-fly-node="${esc(n.id)}" title="${esc(n.fullTitle)}">
                              ${
                                subs.length
                                  ? `<button type="button" class="gs-icon-btn" data-gs-toggle-subs="${esc(n.id)}" title="Подзадачи">${htmlIcon(subsOpen ? 'chevDown' : 'chevRight', 12)}</button>`
                                  : ''
                              }
                              <span class="gs-node-ico-dot" style="background:${n.groupColor}">${htmlIcon(n.icon, 11)}</span>
                              <span class="gs-node-row-label">${esc(n.label)}</span>
                              <span class="gs-node-deg gs-tnum">${deg}</span>
                              <button type="button" class="gs-icon-btn ${isPin ? 'active' : ''}" data-gs-pin-node="${esc(n.id)}" title="${isPin ? 'Открепить' : 'Закрепить связи'}">
                                ${htmlIcon('pin', 12)}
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
                  : `<div class="gs-empty-state">Нет узлов в группе</div>`
              }
            </div>
          `;

        return `
          <div class="gs-group-card ${isHidden ? 'is-hidden-group' : ''} ${isSolo ? 'is-solo' : ''}">
            <div class="gs-group-head" data-gs-toggle-group-collapse="${esc(g.id)}">
              <span class="gs-group-chev">${htmlIcon(isCollapsed ? 'chevRight' : 'chevDown', 12)}</span>
              <span class="gs-group-badge" style="background:${g.color}">${htmlIcon(g.icon || 'cube', 12)}</span>
              <span class="gs-group-name" title="${esc(g.name)}">${esc(g.name)}</span>
              <span class="gs-group-count gs-tnum">${filteredMembers.length}</span>
              <div class="gs-group-actions">
                <button type="button" class="gs-icon-btn ${isSolo ? 'active' : ''}" data-gs-solo-group="${esc(g.id)}" title="${isSolo ? 'Показать все группы' : 'Только эта группа (Соло)'}">${htmlIcon('focus', 12)}</button>
                <button type="button" class="gs-icon-btn" data-gs-eye-group="${esc(g.id)}" title="${hiddenSet.has(g.id) ? 'Показать группу' : 'Скрыть группу'}">${htmlIcon(hiddenSet.has(g.id) ? 'eyeOff' : 'eye', 12)}</button>
                <button type="button" class="gs-icon-btn" data-gs-edit-group="${esc(g.id)}" title="Настроить группу">${htmlIcon('edit', 12)}</button>
                ${
                  !g.isDefault
                    ? `<button type="button" class="gs-icon-btn danger" data-gs-delete-group="${esc(g.id)}" title="Удалить группу">${htmlIcon('trash', 12)}</button>`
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
        <button type="button" class="gs-btn sm" data-gs-action="add-node-center" title="Добавить новый узел на холст (N)">${htmlIcon('addNode', 12)} Узел</button>
        <button type="button" class="gs-btn sm ${srvState.showSubtasks ? 'active' : ''}" data-gs-action="toggle-subtasks" title="Показать/скрыть подзадачи">Подзадачи</button>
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
                    style="${act ? `background:${hexToRgba(p.color, 0.16)};border-color:${p.color};color:var(--gs-text)` : ''}"
                    data-gs-new-edge-semantic="${key}">
                    <span class="gs-chip-dot" style="background:${p.color}"></span>${esc(p.label)}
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
              ].map((st) => `
                <button type="button" class="gs-style-btn ${edgeFormDraft.style === st.id ? 'active' : ''}" data-gs-new-edge-style="${st.id}">${st.label}</button>
              `).join('')}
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
              <div class="gs-edge-card ${isSel ? 'active' : ''}" data-gs-fly-edge="${esc(e.id)}">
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
      : `<div class="gs-empty-state">Связей по этому фильтру нет.<br/>Используйте инструмент «C» или «+ Новая связь».</div>`;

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

  function renderSlidesTabHtml() {
    const layoutNameById = {};
    for (const m of LAYOUT_MODES) layoutNameById[m.id] = m.label;
    const q = searchQuery.trim().toLowerCase();

    const slides = (srvState.slides || []).filter((s) => {
      if (!q) return true;
      return `${s.title || ''} ${s.notes || ''}`.toLowerCase().includes(q);
    });

    const slidesHtml = slides.length
      ? slides
          .map((s) => {
            const realIdx = srvState.slides.findIndex((x) => x.id === s.id);
            const active = selectedSlideId === s.id || (isPresentation && activeSlideIdx === realIdx);
            const num = String(realIdx + 1).padStart(2, '0');
            return `
              <div class="gs-slide-card ${active ? 'active' : ''}" data-gs-activate-slide="${esc(s.id)}">
                <div class="gs-slide-card-top">
                  <span class="gs-slide-num gs-mono">${num}</span>
                  <span class="gs-slide-title" title="${esc(s.title)}">${esc(s.title)}</span>
                  <span class="gs-tpl-pill">${esc(layoutNameById[s.layout] || s.layout || 'Паутина')}</span>
                </div>
                ${s.notes ? `<div class="gs-slide-notes">${esc(trunc(s.notes, 72))}</div>` : ''}
                <div class="gs-slide-meta">
                  <span class="gs-mono">${Math.round((s.zoom || 1) * 100)}%</span>
                  <div class="gs-slide-actions">
                    <button type="button" class="gs-icon-btn" data-gs-slide-up="${esc(s.id)}" ${realIdx === 0 ? 'disabled' : ''} title="Выше">${htmlIcon('chevUp', 12)}</button>
                    <button type="button" class="gs-icon-btn" data-gs-slide-down="${esc(s.id)}" ${realIdx === srvState.slides.length - 1 ? 'disabled' : ''} title="Ниже">${htmlIcon('chevDown', 12)}</button>
                    <button type="button" class="gs-icon-btn danger" data-gs-slide-delete="${esc(s.id)}" title="Удалить слайд">${htmlIcon('trash', 12)}</button>
                  </div>
                </div>
              </div>
            `;
          })
          .join('')
      : `<div class="gs-empty-state">Слайдов пока нет.<br/>Нажмите «+ Из вида» (F) или «Авто-тур», чтобы собрать презентацию по группам.</div>`;

    return `
      <div class="gs-section-actions">
        <button type="button" class="gs-btn primary sm" style="flex:1" data-gs-action="capture-slide" title="Сохранить текущую камеру как слайд (F)">${htmlIcon('plus', 12)} Из вида</button>
        <button type="button" class="gs-btn sm" data-gs-action="generate-auto-slides" title="Создать 4 стартовых слайда по группам">${htmlIcon('sparkle', 12)} Авто-тур</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">${slidesHtml}</div>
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
            <input type="text" class="gs-input" id="gs-tpl-name-input" placeholder="Например: Спринт · Релиз 0.39" value="${esc(saveTemplateName)}" />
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
                  <div class="gs-group-actions">
                    <span class="gs-tpl-pill">${esc(layoutNameById[tpl.config.layout] || tpl.config.layout)}</span>
                    <button type="button" class="gs-icon-btn danger" data-gs-delete-custom-tpl="${esc(tpl.id)}" title="Удалить шаблон">${htmlIcon('trash', 12)}</button>
                  </div>
                </div>
                <div class="gs-tpl-desc">Сохранён пользователем · ${(tpl.config.groups || []).length} групп</div>
              </div>
            `;
          })
          .join('')
      : `<div class="gs-empty-state">Пока нет пользовательских шаблонов</div>`;

    return `
      ${saveFormHtml}
      <div class="gs-subhead"><span>Встроенные шаблоны</span><span class="gs-tnum">${BUILTIN_TEMPLATES.length}</span></div>
      <div style="display:flex;flex-direction:column;gap:6px">${builtInHtml}</div>
      <div class="gs-subhead"><span>Мои шаблоны</span><span class="gs-tnum">${customTemplates.length}</span></div>
      <div style="display:flex;flex-direction:column;gap:6px">${customHtml}</div>
      <div class="gs-insp-actions-row">
        <button type="button" class="gs-btn sm" data-gs-action="reset-layout">${htmlIcon('rotate', 12)} Сброс раскладки</button>
        <button type="button" class="gs-btn sm danger" data-gs-action="reset-all">Сбросить всё</button>
      </div>
    `;
  }

  // =========================================================================
  // 15. Right Docked Inspector (<aside class="gs-right-pane" id="gs-inspector-slot">)
  //     4 Modes: Slide | Edge | Node (Figma + Backlinks) | Canvas Properties
  // =========================================================================

  function renderInspectorInnerHtml(model) {
    if (!model) return '';

    // Mode 1: Slide Selected
    const activeSlide = selectedSlideId ? (srvState.slides || []).find((s) => s.id === selectedSlideId) : null;
    if (activeSlide) {
      const idx = srvState.slides.findIndex((s) => s.id === activeSlide.id);
      const layoutName = (LAYOUT_MODES.find((m) => m.id === activeSlide.layout) || {}).label || activeSlide.layout || 'Паутина';
      return `
        <div class="gs-insp-header">
          <span class="gs-insp-title" style="display:inline-flex;align-items:center;gap:6px">${htmlIcon('presentation', 14)} Слайд ${idx + 1}/${srvState.slides.length}</span>
          <div class="gs-group-actions">
            <button type="button" class="gs-icon-btn" data-gs-action="clear-selection" title="К свойствам холста">${htmlIcon('close', 14)}</button>
          </div>
        </div>
        <div class="gs-insp-body">
          <div class="gs-insp-section">
            <div class="gs-field">
              <label class="gs-field-label" for="gs-slide-title-input">Название слайда</label>
              <input type="text" class="gs-input" id="gs-slide-title-input" value="${esc(activeSlide.title)}" placeholder="Название слайда..." />
            </div>
            <div class="gs-field">
              <label class="gs-field-label" for="gs-slide-notes-input">Заметки докладчика</label>
              <textarea class="gs-textarea" id="gs-slide-notes-input" rows="5" placeholder="Ключевые тезисы для показа на созвоне...">${esc(activeSlide.notes || '')}</textarea>
            </div>
          </div>

          <div class="gs-insp-section">
            <div class="gs-insp-section-title"><span>Параметры вида</span></div>
            <div class="gs-insp-row"><span>Раскладка</span><span class="gs-mono">${esc(layoutName)}</span></div>
            <div class="gs-insp-row"><span>Масштаб</span><span class="gs-mono">${Math.round((activeSlide.zoom || 1) * 100)}%</span></div>
            <div class="gs-insp-row"><span>Узлы</span><span>${activeSlide.nodeStyle === 'cards' ? 'Карточки' : 'Узлы'}</span></div>
          </div>

          <div class="gs-insp-section">
            <button type="button" class="gs-btn primary sm full" data-gs-action="apply-selected-slide">${htmlIcon('play', 12)} Показать слайд</button>
            <button type="button" class="gs-btn sm full" data-gs-action="update-slide-camera">${htmlIcon('fit', 12)} Обновить камеру слайда</button>
            <button type="button" class="gs-btn sm danger full" data-gs-slide-delete="${esc(activeSlide.id)}">${htmlIcon('trash', 12)} Удалить слайд</button>
          </div>
        </div>
      `;
    }

    // Mode 2: Edge Selected
    if (selectedEdgeId && model.allEdgesMap[selectedEdgeId]) {
      const edge = model.allEdgesMap[selectedEdgeId];
      const srcNode = model.allNodesMap[edge.source];
      const dstNode = model.allNodesMap[edge.target];
      const isPin = pinnedEdgeId === edge.id;

      return `
        <div class="gs-insp-header">
          <span class="gs-insp-type-pill" style="background:${hexToRgba(edge.color, 0.16)};color:${edge.color};border:1px solid ${hexToRgba(edge.color, 0.36)}">
            ${htmlIcon(edge.icon, 12)} ${esc((SEMANTIC_PRESETS[edge.semantic] || {}).label || 'Связь')}
          </span>
          <button type="button" class="gs-icon-btn" data-gs-action="clear-selection" title="К свойствам холста">${htmlIcon('close', 14)}</button>
        </div>
        <div class="gs-insp-body">
          <div class="gs-edge-endpoints">
            <button type="button" class="gs-endpoint-btn" data-gs-fly-node="${esc(edge.source)}" title="${esc(srcNode ? srcNode.fullTitle : '')}">
              ${esc(srcNode ? srcNode.label : edge.source)}
            </button>
            <span style="color:${edge.color};font-weight:700">→</span>
            <button type="button" class="gs-endpoint-btn" data-gs-fly-node="${esc(edge.target)}" title="${esc(dstNode ? dstNode.fullTitle : '')}">
              ${esc(dstNode ? dstNode.label : edge.target)}
            </button>
          </div>

          <div class="gs-insp-section">
            <div class="gs-field">
              <label class="gs-field-label" for="gs-insp-edge-label">Подпись связи</label>
              <input type="text" class="gs-input" id="gs-insp-edge-label" value="${esc(edge.label)}" placeholder="Название связи..." />
            </div>
          </div>

          <div class="gs-insp-section">
            <div class="gs-insp-section-title"><span>Семантика</span></div>
            <div class="gs-semantic-grid">
              ${SEMANTIC_ORDER.map((key) => {
                const p = SEMANTIC_PRESETS[key];
                const act = edge.semantic === key;
                return `
                  <button type="button" class="gs-semantic-pill ${act ? 'active' : ''}"
                    style="${act ? `background:${hexToRgba(p.color, 0.16)};border-color:${p.color};color:var(--gs-text)` : ''}"
                    data-gs-edge-semantic="${key}">
                    <span class="gs-chip-dot" style="background:${p.color}"></span>${esc(p.label)}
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
              ].map((st) => `
                <button type="button" class="gs-style-btn ${edge.style === st.id ? 'active' : ''}" data-gs-edge-style="${st.id}">${st.label}</button>
              `).join('')}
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
        </div>
      `;
    }

    // Mode 3: Node Selected (Figma Properties + Obsidian Backlinks/Outlinks)
    if (selectedNodeId && model.allNodesMap[selectedNodeId]) {
      const node = model.allNodesMap[selectedNodeId];
      const pos = currentPositions[node.id] || { x: STAGE_W / 2, y: STAGE_H / 2 };
      const incoming = model.allEdges.filter((e) => e.target === node.id);
      const outgoing = model.allEdges.filter((e) => e.source === node.id);
      const isPin = pinnedNodeId === node.id;
      const isLocal = localGraphNodeId === node.id;
      const taskObj =
        node.refType === 'task'
          ? model.taskMap[node.refId]
          : node.refType === 'subtask'
          ? model.taskMap[node.parentTaskId]
          : null;

      const openEntityBtn =
        node.refType === 'ssot'
          ? `<button type="button" class="gs-btn primary sm full" data-gs-open-ssot="${esc(node.refId)}">${htmlIcon('external', 12)} Открыть объект SSOT</button>`
          : node.refType === 'kb'
          ? `<button type="button" class="gs-btn primary sm full" data-gs-open-kb="${esc(node.refId)}">${htmlIcon('external', 12)} Открыть в Базе знаний</button>`
          : taskObj
          ? `<button type="button" class="gs-btn primary sm full" data-gs-open-task="${esc(taskObj.id)}">${htmlIcon('external', 12)} Открыть задачу ${esc(taskObj.code || '')}</button>`
          : '';

      const otherNodes = model.visibleNodes.filter((x) => x.id !== node.id);
      const curTarget = otherNodes.some((x) => x.id === pathFinderTargetId)
        ? pathFinderTargetId
        : (otherNodes[0] && otherNodes[0].id) || '';

      return `
        <div class="gs-insp-header">
          <span class="gs-insp-type-pill" style="background:${hexToRgba(node.groupColor, 0.16)};color:${node.groupColor};border:1px solid ${hexToRgba(node.groupColor, 0.36)}">
            ${htmlIcon(node.icon, 12)} ${esc(node.badge || node.groupName)}
          </span>
          <button type="button" class="gs-icon-btn" data-gs-action="clear-selection" title="К свойствам холста">${htmlIcon('close', 14)}</button>
        </div>
        <div class="gs-insp-body">
          <div class="gs-insp-section">
            <div class="gs-field">
              <label class="gs-field-label" for="gs-insp-node-label">Название узла</label>
              <input type="text" class="gs-input" id="gs-insp-node-label" value="${esc(node.label)}" placeholder="Название узла..." />
            </div>
            ${node.summary ? `<p class="gs-insp-desc">${esc(node.summary)}</p>` : ''}
            <div class="gs-field">
              <label class="gs-field-label" for="gs-insp-node-note">Заметка к узлу</label>
              <textarea class="gs-textarea" id="gs-insp-node-note" rows="2" placeholder="Личная заметка / контекст...">${esc(node.note || '')}</textarea>
            </div>
          </div>

          <div class="gs-insp-section">
            <div class="gs-insp-section-title"><span>Позиция на холсте</span></div>
            <div class="gs-coord-grid">
              <label class="gs-coord-box">
                <span class="gs-coord-axis">X</span>
                <input type="number" class="gs-mono" id="gs-insp-coord-x" value="${Math.round(pos.x)}" style="width:62px;border:none;background:transparent;color:inherit;text-align:right;font:inherit;outline:none" />
              </label>
              <label class="gs-coord-box">
                <span class="gs-coord-axis">Y</span>
                <input type="number" class="gs-mono" id="gs-insp-coord-y" value="${Math.round(pos.y)}" style="width:62px;border:none;background:transparent;color:inherit;text-align:right;font:inherit;outline:none" />
              </label>
            </div>
          </div>

          <div class="gs-insp-section">
            <div class="gs-insp-actions-row">
              <button type="button" class="gs-btn sm ${isLocal ? 'active' : ''}" data-gs-action="toggle-local-graph" title="Показать локальный граф (1-3 хопа)">${htmlIcon('focus', 12)} Локальный граф</button>
              <button type="button" class="gs-btn sm" data-gs-action="start-connect-from-selected" title="Протянуть связь от этого узла (C)">${htmlIcon('link', 12)} Связать отсюда</button>
            </div>
            <div class="gs-insp-actions-row">
              <button type="button" class="gs-btn sm ${isPin ? 'active' : ''}" data-gs-pin-node="${esc(node.id)}">${htmlIcon('pin', 12)} ${isPin ? 'Открепить' : 'Закрепить'}</button>
              ${node.isCustom ? `<button type="button" class="gs-btn sm danger" data-gs-delete-node="${esc(node.id)}">${htmlIcon('trash', 12)} Удалить</button>` : `<button type="button" class="gs-btn sm" data-gs-fly-node="${esc(node.id)}">${htmlIcon('fit', 12)} В центр</button>`}
            </div>
            ${openEntityBtn}
          </div>

          <div class="gs-insp-section">
            <div class="gs-insp-section-title"><span>${htmlIcon('route', 12)} Найти путь до…</span></div>
            <div class="gs-path-picker">
              <select class="gs-select" id="gs-path-target-select">
                ${otherNodes.map((x) => `<option value="${esc(x.id)}" ${curTarget === x.id ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}
              </select>
              <button type="button" class="gs-btn sm primary" data-gs-action="find-path" ${!otherNodes.length ? 'disabled' : ''}>Путь</button>
            </div>
          </div>

          <div class="gs-insp-section">
            <div class="gs-insp-section-title"><span>Группа и цвет</span></div>
            <select class="gs-select" id="gs-insp-node-group" data-gs-node-group-for="${esc(node.id)}">
              ${srvState.groups.map((g) => `<option value="${esc(g.id)}" ${node.groupId === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}
            </select>
            <div class="gs-swatch-row">
              ${GROUP_SWATCHES.map((c) => `
                <button type="button" class="gs-swatch ${node.groupColor === c ? 'active' : ''}"
                  style="background:${c}" data-gs-node-color="${c}" title="${c}"></button>
              `).join('')}
            </div>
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
                    ${taskObj.subtasks.map((st) => `
                      <label class="gs-subtask-item ${st.done ? 'is-done' : ''}">
                        <input type="checkbox" ${st.done ? 'checked' : ''} data-gs-subtask-task="${esc(taskObj.id)}" data-gs-subtask-id="${esc(st.id)}" />
                        <span class="gs-node-row-label">${esc(st.code)} ${esc(st.title)}</span>
                      </label>
                    `).join('')}
                  </div>
                </div>
              `
              : ''
          }

          <div class="gs-insp-section">
            <div class="gs-insp-section-title"><span>Входящие (Backlinks)</span><span class="gs-mono">${incoming.length}</span></div>
            ${
              incoming.length
                ? `<div style="display:flex;flex-direction:column;gap:4px">
                    ${incoming.map((e) => {
                      const nb = model.allNodesMap[e.source];
                      return `
                        <div class="gs-backlink-item" data-gs-fly-node="${esc(e.source)}">
                          <span class="gs-backlink-main">
                            <span class="gs-chip-dot" style="background:${nb ? nb.groupColor : e.color}"></span>
                            <span>← ${esc(nb ? nb.label : e.source)}</span>
                          </span>
                          <span class="gs-backlink-meta">${esc(trunc(e.label, 14))}</span>
                          <button type="button" class="gs-icon-btn" data-gs-select-edge="${esc(e.id)}" title="Редактировать связь">${htmlIcon('edit', 12)}</button>
                        </div>
                      `;
                    }).join('')}
                  </div>`
                : `<div class="gs-insp-desc">Нет входящих ссылок</div>`
            }
          </div>

          <div class="gs-insp-section">
            <div class="gs-insp-section-title"><span>Исходящие (Outlinks)</span><span class="gs-mono">${outgoing.length}</span></div>
            ${
              outgoing.length
                ? `<div style="display:flex;flex-direction:column;gap:4px">
                    ${outgoing.map((e) => {
                      const nb = model.allNodesMap[e.target];
                      return `
                        <div class="gs-backlink-item" data-gs-fly-node="${esc(e.target)}">
                          <span class="gs-backlink-main">
                            <span class="gs-chip-dot" style="background:${nb ? nb.groupColor : e.color}"></span>
                            <span>→ ${esc(nb ? nb.label : e.target)}</span>
                          </span>
                          <span class="gs-backlink-meta">${esc(trunc(e.label, 14))}</span>
                          <button type="button" class="gs-icon-btn" data-gs-select-edge="${esc(e.id)}" title="Редактировать связь">${htmlIcon('edit', 12)}</button>
                        </div>
                      `;
                    }).join('')}
                  </div>`
                : `<div class="gs-insp-desc">Нет исходящих ссылок</div>`
            }
          </div>
        </div>
      `;
    }

    // Mode 4: Nothing Selected → Canvas Properties (Obsidian × Figma)
    const hiddenSet = new Set(srvState.hiddenGroupIds || []);
    const toggles = [
      { key: 'showHulls', label: 'Контуры групп' },
      { key: 'showNodeIcons', label: 'Иконки узлов' },
      { key: 'showEdgeIcons', label: 'Иконки связей' },
      { key: 'showFlow', label: 'Анимация потока' },
      { key: 'showSubtasks', label: 'Подзадачи' },
      { key: 'showGrid', label: 'Точечная сетка' },
      { key: 'showMinimap', label: 'Миникарта' }
    ];

    return `
      <div class="gs-insp-header">
        <span class="gs-insp-title" style="display:inline-flex;align-items:center;gap:6px">${htmlIcon('sliders', 14)} Свойства холста</span>
        <button type="button" class="gs-icon-btn gs-mobile-only" data-gs-action="toggle-inspector" title="Закрыть">${htmlIcon('close', 14)}</button>
      </div>
      <div class="gs-insp-body">
        <div class="gs-insp-section">
          <div class="gs-insp-section-title"><span>Отображение узлов</span></div>
          <div class="gs-style-seg cols-2">
            <button type="button" class="gs-style-btn ${srvState.nodeStyle === 'nodes' ? 'active' : ''}" data-gs-node-mode="nodes">Узлы</button>
            <button type="button" class="gs-style-btn ${srvState.nodeStyle === 'cards' ? 'active' : ''}" data-gs-node-mode="cards">Карточки</button>
          </div>
        </div>

        <div class="gs-insp-section">
          <div class="gs-insp-section-title"><span>Маршрут связей</span></div>
          <div class="gs-style-seg">
            <button type="button" class="gs-style-btn ${srvState.edgeRoute === 'curve' ? 'active' : ''}" data-gs-edge-route="curve">Кривые</button>
            <button type="button" class="gs-style-btn ${srvState.edgeRoute === 'straight' ? 'active' : ''}" data-gs-edge-route="straight">Прямые</button>
            <button type="button" class="gs-style-btn ${srvState.edgeRoute === 'ortho' ? 'active' : ''}" data-gs-edge-route="ortho">90°</button>
          </div>
        </div>

        <div class="gs-insp-section">
          <div class="gs-insp-section-title"><span>Геометрия и масштаб</span></div>
          <div class="gs-range-wrap">
            <div class="gs-insp-row">
              <span class="gs-insp-row-label">Размер узлов</span>
              <span class="gs-insp-row-val" id="gs-val-nodeScale">${Math.round((srvState.nodeScale || 1) * 100)}%</span>
            </div>
            <input type="range" class="gs-range" id="gs-range-nodeScale" min="0.75" max="1.45" step="0.05" value="${srvState.nodeScale || 1}" />
          </div>
          <div class="gs-range-wrap">
            <div class="gs-insp-row">
              <span class="gs-insp-row-label">Толщина связей</span>
              <span class="gs-insp-row-val" id="gs-val-edgeWidth">${Number(srvState.edgeWidth || 1.75).toFixed(2)}px</span>
            </div>
            <input type="range" class="gs-range" id="gs-range-edgeWidth" min="1" max="3" step="0.25" value="${srvState.edgeWidth || 1.75}" />
          </div>
          <div class="gs-range-wrap">
            <div class="gs-insp-row">
              <span class="gs-insp-row-label">Разреженность</span>
              <span class="gs-insp-row-val" id="gs-val-layoutSpread">${Math.round((srvState.layoutSpread || 1) * 100)}%</span>
            </div>
            <input type="range" class="gs-range" id="gs-range-layoutSpread" min="0.8" max="1.5" step="0.05" value="${srvState.layoutSpread || 1}" />
          </div>
        </div>

        <div class="gs-insp-section">
          <div class="gs-insp-section-title"><span>Подписи узлов</span></div>
          <div class="gs-style-seg">
            <button type="button" class="gs-style-btn ${srvState.labelMode === 'always' ? 'active' : ''}" data-gs-label-mode="always">Всегда</button>
            <button type="button" class="gs-style-btn ${srvState.labelMode === 'zoom' ? 'active' : ''}" data-gs-label-mode="zoom">При зуме</button>
            <button type="button" class="gs-style-btn ${srvState.labelMode === 'focus' ? 'active' : ''}" data-gs-label-mode="focus">Фокус</button>
          </div>
        </div>

        <div class="gs-insp-section">
          <div class="gs-insp-section-title"><span>Слои и эффекты</span></div>
          <div class="gs-toggle-list">
            ${toggles.map((tg) => `
              <div class="gs-toggle-row" data-gs-toggle-flag="${tg.key}">
                <span>${tg.label}</span>
                <span class="gs-switch ${srvState[tg.key] ? 'on' : ''}"></span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="gs-insp-section">
          <div class="gs-insp-section-title">
            <span>Легенда групп</span>
            <span>2× клик — соло</span>
          </div>
          <div class="gs-legend-grid">
            ${srvState.groups.map((g) => {
              const cnt = (model.groupActiveMembers[g.id] || []).length;
              const isHidden = hiddenSet.has(g.id) || (srvState.soloGroupId && srvState.soloGroupId !== g.id);
              const isSolo = srvState.soloGroupId === g.id;
              return `
                <button type="button" class="gs-legend-item ${isHidden ? 'is-hidden' : ''} ${isSolo ? 'is-solo' : ''}"
                  data-gs-legend-group="${esc(g.id)}" title="Клик — скрыть/показать · 2× клик — соло">
                  <span class="gs-legend-dot" style="background:${g.color}"></span>
                  <span>${esc(g.name)}</span>
                  <span class="gs-mono">${cnt}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // 16. Topbar, Floating Tool Dock, Focus Pill, Minimap & Presentation Deck
  // =========================================================================

  function renderTopbarHtml() {
    const leftActive = isMobileViewport() ? mobileTreeOpen : srvState.leftPaneOpen;
    const inspActive = isMobileViewport() ? mobileInspectorOpen : srvState.inspectorOpen;

    return `
      <header class="gs-figma-topbar">
        <div class="gs-top-left">
          <button type="button" class="gs-top-icon-btn ${leftActive ? 'active' : ''}" data-gs-action="toggle-left-pane" title="Левая панель (Слои / Связи / Слайды)">
            ${htmlIcon('panelLeft', 15)}
          </button>

          <div class="gs-layout-segmented" role="group" aria-label="Раскладка графа">
            ${LAYOUT_MODES.map((m) => `
              <button type="button" class="gs-seg-btn ${srvState.layout === m.id ? 'active' : ''}" data-gs-layout="${m.id}" title="${esc(m.hint)}">${esc(m.label)}</button>
            `).join('')}
          </div>

          <div class="gs-mode-segmented" role="group" aria-label="Режим узлов">
            <button type="button" class="gs-seg-btn ${srvState.nodeStyle === 'nodes' ? 'active' : ''}" data-gs-node-mode="nodes" title="Узлы Obsidian">Узлы</button>
            <button type="button" class="gs-seg-btn ${srvState.nodeStyle === 'cards' ? 'active' : ''}" data-gs-node-mode="cards" title="Карточки Figma">Карточки</button>
          </div>
        </div>

        <div class="gs-top-right">
          <div class="gs-zoom-pill">
            <button type="button" class="gs-top-icon-btn" data-gs-zoom="out" title="Отдалить (−)">−</button>
            <button type="button" class="gs-zoom-readout gs-mono" id="gs-zoom-readout" data-gs-zoom="reset" title="Сбросить масштаб к 100%">${Math.round(zoom * 100)}%</button>
            <button type="button" class="gs-top-icon-btn" data-gs-zoom="in" title="Приблизить (+)">+</button>
          </div>

          <button type="button" class="gs-top-btn" data-gs-zoom="fit" title="Вписать граф в экран">
            ${htmlIcon('fit', 13)}<span class="gs-hide-md">По размеру</span>
          </button>

          <button type="button" class="gs-top-icon-btn" data-gs-theme="toggle" title="${obsTheme === 'light' ? 'Тёмная сцена' : 'Светлая сцена'}">
            ${htmlIcon(obsTheme === 'light' ? 'moon' : 'sun', 14)}
          </button>

          <div class="gs-export-wrap ${exportMenuOpen ? 'open' : ''}">
            <button type="button" class="gs-top-icon-btn ${exportMenuOpen ? 'active' : ''}" data-gs-action="toggle-export-menu" title="Экспорт PNG / SVG / JSON">
              ${htmlIcon('download', 14)}
            </button>
            ${
              exportMenuOpen
                ? `<div class="gs-export-menu" role="menu">
                    <button type="button" class="gs-export-item" data-gs-export="png">${htmlIcon('image', 13)} PNG 2× (Retina)</button>
                    <button type="button" class="gs-export-item" data-gs-export="svg">${htmlIcon('code', 13)} SVG (Вектор)</button>
                    <button type="button" class="gs-export-item" data-gs-export="json">${htmlIcon('doc', 13)} JSON (Снимок)</button>
                  </div>`
                : ''
            }
          </div>

          <button type="button" class="gs-present-btn ${isPresentation ? 'active' : ''}" data-gs-action="toggle-presentation" title="Режим презентации (P)">
            ${htmlIcon('presentation', 13)}<span>${isPresentation ? 'Выход' : 'Презентация'}</span>
          </button>

          <button type="button" class="gs-top-icon-btn ${inspActive ? 'active' : ''}" data-gs-action="toggle-inspector" title="Правый инспектор">
            ${htmlIcon('panelRight', 15)}
          </button>
        </div>
      </header>
    `;
  }

  function renderFocusPillHtml(model) {
    if (!model) return '';

    // 1. Shortest Path result
    if (pathFinderResult) {
      const sNode = model.allNodesMap[pathFinderResult.sourceId];
      const tNode = model.allNodesMap[pathFinderResult.targetId];
      if (!pathFinderResult.found) {
        return `
          <div class="gs-focus-pill">
            <span class="gs-focus-label">${htmlIcon('route', 13)} Путь не найден</span>
            <span class="gs-path-summary">${esc(sNode ? sNode.label : '')} ↛ ${esc(tNode ? tNode.label : '')}</span>
            <button type="button" class="gs-focus-chip" data-gs-action="clear-path">Сброс</button>
          </div>
        `;
      }
      const names = pathFinderResult.nodeIds.map((id) => (model.allNodesMap[id] ? model.allNodesMap[id].label : id));
      const summary = names.length <= 4 ? names.join(' → ') : `${names[0]} → … → ${names[names.length - 1]}`;
      const steps = Math.max(0, pathFinderResult.nodeIds.length - 1);
      return `
        <div class="gs-focus-pill">
          <span class="gs-path-dot"></span>
          <span class="gs-focus-label">Путь:</span>
          <span class="gs-path-summary" title="${esc(names.join(' → '))}">${esc(summary)} <span class="gs-mono">(${steps} шагов)</span></span>
          <button type="button" class="gs-focus-chip" data-gs-action="clear-path">Сброс</button>
        </div>
      `;
    }

    // 2. Local Graph depth pill
    if (localGraphNodeId && model.allNodesMap[localGraphNodeId]) {
      const n = model.allNodesMap[localGraphNodeId];
      return `
        <div class="gs-focus-pill">
          <span class="gs-focus-label">${htmlIcon('focus', 13)} «${esc(trunc(n.label, 22))}»</span>
          <button type="button" class="gs-depth-btn ${localGraphDepth === 1 ? 'active' : ''}" data-gs-local-depth="1">1 хоп</button>
          <button type="button" class="gs-depth-btn ${localGraphDepth === 2 ? 'active' : ''}" data-gs-local-depth="2">2 хопа</button>
          <button type="button" class="gs-depth-btn ${localGraphDepth === 3 ? 'active' : ''}" data-gs-local-depth="3">3 хопа</button>
          <button type="button" class="gs-depth-btn ${localGraphDepth === 'all' ? 'active' : ''}" data-gs-local-depth="all">Все</button>
          <button type="button" class="gs-focus-chip" data-gs-action="clear-local-graph">Сброс</button>
        </div>
      `;
    }

    // 3. Connect tool active banner
    if (activeTool === 'connect') {
      const src = connectSourceId && model.allNodesMap[connectSourceId];
      return `
        <div class="gs-focus-pill">
          <span class="gs-focus-label">${htmlIcon('link', 13)} Связывание</span>
          <span class="gs-path-summary">${src ? `От «${esc(trunc(src.label, 22))}» → кликните целевой узел` : 'Кликните или протяните линию от узла А к узлу Б'}</span>
          <button type="button" class="gs-focus-chip" data-gs-action="cancel-connect">Отмена</button>
        </div>
      `;
    }

    // 4. Node creation tool active banner
    if (activeTool === 'node') {
      return `
        <div class="gs-focus-pill">
          <span class="gs-focus-label">${htmlIcon('addNode', 13)} Новый узел</span>
          <span class="gs-path-summary">Кликните в любое место холста, чтобы создать узел</span>
          <button type="button" class="gs-focus-chip" data-gs-tool="select">Готово</button>
        </div>
      `;
    }

    // 5. Pinned Edge
    if (pinnedEdgeId && model.allEdgesMap[pinnedEdgeId]) {
      const e = model.allEdgesMap[pinnedEdgeId];
      const s = model.allNodesMap[e.source];
      const t = model.allNodesMap[e.target];
      return `
        <div class="gs-focus-pill">
          <span class="gs-focus-label">${htmlIcon('pin', 13)} Связь</span>
          <span class="gs-path-summary">${esc(s ? s.label : e.source)} → ${esc(t ? t.label : e.target)}</span>
          <button type="button" class="gs-focus-chip ${isolatePinned ? 'active' : ''}" data-gs-action="toggle-isolate">Изолировать</button>
          <button type="button" class="gs-focus-chip" data-gs-action="clear-pin">Сброс</button>
        </div>
      `;
    }

    // 6. Pinned Node
    if (pinnedNodeId && model.allNodesMap[pinnedNodeId]) {
      const n = model.allNodesMap[pinnedNodeId];
      return `
        <div class="gs-focus-pill">
          <span class="gs-focus-label">${htmlIcon('pin', 13)} Фокус: «${esc(trunc(n.label, 22))}»</span>
          <span class="gs-path-summary gs-mono">· ${model.degree[n.id] || 0}</span>
          <button type="button" class="gs-focus-chip ${isolatePinned ? 'active' : ''}" data-gs-action="toggle-isolate">Изолировать</button>
          <button type="button" class="gs-focus-chip" data-gs-action="clear-pin">Сброс</button>
        </div>
      `;
    }

    return '';
  }

  function renderToolDockHtml() {
    if (isPresentation) return '';
    return `
      <div class="gs-tool-dock" role="toolbar" aria-label="Инструменты холста">
        <button type="button" class="gs-tool-btn ${activeTool === 'select' && !spacePanActive ? 'active' : ''}" data-gs-tool="select" title="Выбор и перетаскивание (V)">
          ${htmlIcon('cursor', 14)}<span>Выбор</span><kbd class="gs-tool-kbd">V</kbd>
        </button>
        <button type="button" class="gs-tool-btn ${activeTool === 'hand' || spacePanActive ? 'active' : ''}" data-gs-tool="hand" title="Перемещение холста (H или Пробел)">
          ${htmlIcon('hand', 14)}<span>Рука</span><kbd class="gs-tool-kbd">H</kbd>
        </button>
        <button type="button" class="gs-tool-btn ${activeTool === 'connect' ? 'active' : ''}" data-gs-tool="connect" title="Связать два узла (C)">
          ${htmlIcon('link', 14)}<span>Связать</span><kbd class="gs-tool-kbd">C</kbd>
        </button>
        <button type="button" class="gs-tool-btn ${activeTool === 'node' ? 'active' : ''}" data-gs-tool="node" title="Создать новый узел кликом по холсту (N)">
          ${htmlIcon('addNode', 14)}<span>Узел</span><kbd class="gs-tool-kbd">N</kbd>
        </button>
        <button type="button" class="gs-tool-btn" data-gs-action="capture-slide" title="Сохранить текущий вид как слайд (F)">
          ${htmlIcon('frame', 14)}<span>Слайд</span><kbd class="gs-tool-kbd">F</kbd>
        </button>
        <span class="gs-dock-sep"></span>
        <button type="button" class="gs-tool-btn icon-only" data-gs-action="undo" ${!undoStack.length ? 'disabled' : ''} title="Отменить (Ctrl+Z)">
          ${htmlIcon('undo', 14)}
        </button>
        <button type="button" class="gs-tool-btn icon-only" data-gs-action="redo" ${!redoStack.length ? 'disabled' : ''} title="Повторить (Ctrl+Shift+Z)">
          ${htmlIcon('redo', 14)}
        </button>
        <button type="button" class="gs-tool-btn icon-only ${srvState.showMinimap ? 'active' : ''}" data-gs-action="toggle-minimap" title="Показать/скрыть миникарту">
          ${htmlIcon('minimap', 14)}
        </button>
      </div>
    `;
  }

  function renderPresentationHtml() {
    if (!isPresentation) return '';
    const slides = srvState.slides || [];
    const safeIdx = clamp(activeSlideIdx, 0, Math.max(0, slides.length - 1));
    const cur = slides[safeIdx] || { title: 'Обзор графа', notes: '' };
    const autoplayOn = Boolean(presAutoplayTimer);

    return `
      ${
        presShowNotes && cur.notes
          ? `<div class="gs-pres-notes">
              <div class="gs-pres-notes-title" style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                <span style="display:inline-flex;align-items:center;gap:5px">${htmlIcon('notes', 13)} ${esc(cur.title)}</span>
                <button type="button" class="gs-icon-btn" data-gs-action="pres-toggle-notes" title="Скрыть заметки">${htmlIcon('close', 13)}</button>
              </div>
              <div>${esc(cur.notes)}</div>
            </div>`
          : ''
      }
      <div class="gs-pres-deck" role="toolbar" aria-label="Управление презентацией">
        <button type="button" class="gs-pres-btn" data-gs-action="pres-prev" ${slides.length <= 1 ? 'disabled' : ''} title="Предыдущий слайд (←)">
          ${htmlIcon('chevLeft', 14)}
        </button>
        <span class="gs-pres-counter">${slides.length ? `${safeIdx + 1}/${slides.length}` : '1/1'}</span>
        <span class="gs-pres-title">${esc(trunc(cur.title, 28))}</span>
        <button type="button" class="gs-pres-btn" data-gs-action="pres-next" ${slides.length <= 1 ? 'disabled' : ''} title="Следующий слайд (→)">
          ${htmlIcon('chevRight', 14)}
        </button>
        <span class="gs-dock-sep"></span>
        <button type="button" class="gs-pres-btn ${autoplayOn ? 'active' : ''}" data-gs-action="pres-autoplay" title="Автопереключение слайдов">
          ${htmlIcon(autoplayOn ? 'pause' : 'play', 13)}<span>Автопоказ</span>
        </button>
        <button type="button" class="gs-pres-btn ${laserActive ? 'active' : ''}" data-gs-action="pres-laser" title="Лазерная указка">
          ${htmlIcon('laser', 13)}<span>Лазер</span>
        </button>
        <button type="button" class="gs-pres-btn ${presShowNotes ? 'active' : ''}" data-gs-action="pres-toggle-notes" title="Заметки докладчика">
          ${htmlIcon('notes', 13)}<span>Заметки</span>
        </button>
        <span class="gs-dock-sep"></span>
        <button type="button" class="gs-pres-btn" data-gs-action="toggle-presentation" title="Выйти из презентации (Esc)">
          ${htmlIcon('close', 13)}<span>Выход (Esc)</span>
        </button>
      </div>
      <div class="gs-laser-dot" id="gs-laser-dot" aria-hidden="true"></div>
    `;
  }

  // =========================================================================
  // 17. Full Studio DOM Assembly & Partial Updates
  // =========================================================================

  function buildRootClasses() {
    return [
      'obs-workspace',
      'gs-studio',
      obsTheme === 'light' ? 'obs-light' : '',
      !srvState.leftPaneOpen ? 'is-left-collapsed' : '',
      !srvState.inspectorOpen ? 'is-inspector-collapsed' : '',
      isPresentation ? 'is-presentation' : '',
      mobileTreeOpen ? 'mobile-obs-tree-open' : '',
      mobileInspectorOpen ? 'mobile-inspector-open' : '',
      activeTool === 'hand' || spacePanActive ? 'is-tool-hand' : '',
      activeTool === 'connect' ? 'is-tool-connect' : '',
      activeTool === 'node' ? 'is-tool-node' : '',
      isPresentation && laserActive ? 'is-laser-active' : '',
      !srvState.showGrid ? 'hide-dot-grid' : ''
    ].filter(Boolean).join(' ');
  }

  function buildStageClasses() {
    return [
      'obs-graph-stage',
      activeTool === 'hand' || spacePanActive ? 'is-tool-hand' : '',
      activeTool === 'connect' ? 'is-tool-connect' : '',
      activeTool === 'node' ? 'is-tool-node' : '',
      isPresentation && laserActive ? 'is-laser-active' : '',
      !srvState.showGrid ? 'hide-dot-grid' : ''
    ].filter(Boolean).join(' ');
  }

  function renderStudioDom(opts) {
    if (!hostContainer || !currentCtx) return;

    const prevLeftScroll = rootEl && rootEl.querySelector('#gs-pane-body') ? rootEl.querySelector('#gs-pane-body').scrollTop : 0;
    const prevRightScroll = rootEl && rootEl.querySelector('.gs-insp-body') ? rootEl.querySelector('.gs-insp-body').scrollTop : 0;
    const activeElId = document.activeElement ? document.activeElement.id : null;
    const prevSelStart = activeElId && typeof document.activeElement.selectionStart === 'number' ? document.activeElement.selectionStart : null;

    modelCache = buildStudioModel();
    const layoutRes = computeLayout(modelCache, opts);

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

    const activeTab = srvState.activeSidebarTab || 'layers';
    let tabBodyHtml = '';
    if (activeTab === 'edges') tabBodyHtml = renderEdgesTabHtml(modelCache);
    else if (activeTab === 'slides') tabBodyHtml = renderSlidesTabHtml();
    else if (activeTab === 'templates') tabBodyHtml = renderTemplatesTabHtml();
    else tabBodyHtml = renderLayersTabHtml(modelCache);

    const searchPlaceholder =
      activeTab === 'edges'
        ? 'Поиск связей...'
        : activeTab === 'slides'
        ? 'Поиск слайдов...'
        : 'Поиск узлов и групп...';

    const workspaceHtml = `
      <div id="obs-workspace" class="${buildRootClasses()}">
        <aside class="obs-tree-pane gs-left-pane">
          <div class="gs-pane-header">
            <div class="gs-pane-title-row">
              <div class="gs-pane-brand">
                <span class="gs-pane-brand-dot">${htmlIcon('globe', 13)}</span>
                <span>Студия связей</span>
              </div>
              <span class="gs-pane-stats gs-mono">${modelCache.visibleNodes.length} узл · ${modelCache.visibleEdges.length} св</span>
              <button type="button" class="gs-icon-btn gs-mobile-only" data-gs-action="toggle-left-pane" title="Закрыть панель">${htmlIcon('close', 14)}</button>
            </div>

            <div class="gs-search-row">
              <div class="gs-search-wrap">
                <span class="gs-search-ico">${htmlIcon('search', 12)}</span>
                <input id="gs-search-input" class="gs-search-input" type="text" placeholder="${searchPlaceholder}" value="${esc(searchQuery)}" />
                ${searchQuery ? `<button type="button" class="gs-search-clear" data-gs-action="clear-search" title="Очистить">${htmlIcon('close', 12)}</button>` : ''}
              </div>
            </div>

            <div class="gs-tabs" role="tablist">
              <button type="button" class="gs-tab-btn ${activeTab === 'layers' ? 'active' : ''}" data-gs-tab="layers" role="tab">Слои</button>
              <button type="button" class="gs-tab-btn ${activeTab === 'edges' ? 'active' : ''}" data-gs-tab="edges" role="tab">Связи</button>
              <button type="button" class="gs-tab-btn ${activeTab === 'slides' ? 'active' : ''}" data-gs-tab="slides" role="tab">Слайды</button>
              <button type="button" class="gs-tab-btn ${activeTab === 'templates' ? 'active' : ''}" data-gs-tab="templates" role="tab">Шаблоны</button>
            </div>
          </div>

          <div class="gs-pane-body" id="gs-pane-body">
            ${tabBodyHtml}
          </div>
        </aside>

        <section class="${buildStageClasses()}" id="obs-graph-stage">
          ${renderTopbarHtml()}

          <div id="gs-focus-pill-slot">${renderFocusPillHtml(modelCache)}</div>

          <svg id="obs-svg" class="obs-svg" viewBox="0 0 ${STAGE_W} ${STAGE_H}" preserveAspectRatio="xMidYMid meet">
            <defs>
              <clipPath id="gs-card-text-clip">
                <rect x="${(-CARD_BASE_W / 2 + 46).toFixed(1)}" y="${(-CARD_BASE_H / 2).toFixed(1)}" width="${(CARD_BASE_W - 80).toFixed(1)}" height="${CARD_BASE_H}" />
              </clipPath>
            </defs>
            <g id="obs-viewport" transform="translate(${panX.toFixed(2)}, ${panY.toFixed(2)}) scale(${zoom.toFixed(4)})">
              <g id="obs-guides">${renderGuidesSvg(layoutRes.guides)}</g>
              <g id="obs-hulls">${renderHullsSvg(modelCache, currentPositions, layoutRes.clusterBoxes)}</g>
              <g id="obs-edges">${renderEdgesSvg(modelCache, currentPositions)}</g>
              <g id="obs-draft-edge">${renderDraftEdgeSvg()}</g>
              <g id="obs-nodes">${renderNodesSvg(modelCache, currentPositions)}</g>
            </g>
          </svg>

          ${renderToolDockHtml()}

          ${
            srvState.showMinimap && !isPresentation
              ? `<div class="gs-minimap" id="gs-minimap" title="Миникарта (клик и перетаскивание для навигации)">
                  <svg class="gs-minimap-svg" viewBox="0 0 ${MINIMAP_W} ${MINIMAP_H}" preserveAspectRatio="none">
                    ${renderMinimapInnerSvg(modelCache, currentPositions)}
                  </svg>
                </div>`
              : ''
          }

          ${renderPresentationHtml()}
        </section>

        <aside class="gs-right-pane" id="gs-inspector-slot">
          ${renderInspectorInnerHtml(modelCache)}
        </aside>
      </div>
    `;

    hostContainer.innerHTML = workspaceHtml;
    rootEl = hostContainer.querySelector('#obs-workspace');

    const bodyEl = rootEl && rootEl.querySelector('#gs-pane-body');
    if (bodyEl && prevLeftScroll) bodyEl.scrollTop = prevLeftScroll;
    const rightEl = rootEl && rootEl.querySelector('.gs-insp-body');
    if (rightEl && prevRightScroll) rightEl.scrollTop = prevRightScroll;

    if (activeElId && ['gs-search-input', 'gs-insp-node-label', 'gs-insp-node-note', 'gs-insp-edge-label', 'gs-slide-title-input', 'gs-slide-notes-input'].includes(activeElId)) {
      const inp = rootEl && rootEl.querySelector(`#${activeElId}`);
      if (inp) {
        inp.focus();
        if (typeof prevSelStart === 'number' && typeof inp.setSelectionRange === 'function') {
          try { inp.setSelectionRange(prevSelStart, prevSelStart); } catch (_e) {}
        }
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

  function syncSvgAndInspectorInPlace() {
    if (!rootEl || !currentCtx) return;
    modelCache = buildStudioModel();
    const svg = rootEl.querySelector('#obs-svg');
    if (svg) {
      const hullsEl = svg.querySelector('#obs-hulls');
      const edgesEl = svg.querySelector('#obs-edges');
      const nodesEl = svg.querySelector('#obs-nodes');
      if (hullsEl) hullsEl.innerHTML = renderHullsSvg(modelCache, currentPositions, lastClusterBoxes);
      if (edgesEl) edgesEl.innerHTML = renderEdgesSvg(modelCache, currentPositions);
      if (nodesEl) nodesEl.innerHTML = renderNodesSvg(modelCache, currentPositions);
    }
    const inspSlot = rootEl.querySelector('#gs-inspector-slot');
    if (inspSlot) inspSlot.innerHTML = renderInspectorInnerHtml(modelCache);
    const pillSlot = rootEl.querySelector('#gs-focus-pill-slot');
    if (pillSlot) pillSlot.innerHTML = renderFocusPillHtml(modelCache);
    renderMinimapInPlace();
    applyFocusState();
  }

  function syncSvgOnlyInPlace() {
    if (!rootEl || !currentCtx) return;
    modelCache = buildStudioModel();
    const svg = rootEl.querySelector('#obs-svg');
    if (svg) {
      const hullsEl = svg.querySelector('#obs-hulls');
      const edgesEl = svg.querySelector('#obs-edges');
      const nodesEl = svg.querySelector('#obs-nodes');
      if (hullsEl) hullsEl.innerHTML = renderHullsSvg(modelCache, currentPositions, lastClusterBoxes);
      if (edgesEl) edgesEl.innerHTML = renderEdgesSvg(modelCache, currentPositions);
      if (nodesEl) nodesEl.innerHTML = renderNodesSvg(modelCache, currentPositions);
    }
    renderMinimapInPlace();
    applyFocusState();
  }

  // =========================================================================
  // 18. Slides Engine & Smart Auto-Tour
  // =========================================================================

  function captureCurrentSlide(customTitle) {
    pushUndoSnapshot();
    const idx = (srvState.slides || []).length + 1;
    const focusNode = selectedNodeId && modelCache && modelCache.allNodesMap[selectedNodeId];
    const title = customTitle || (focusNode ? `Фокус: ${trunc(focusNode.label, 24)}` : `Слайд ${idx}`);
    const slide = {
      id: `sl_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      title,
      notes: focusNode && (focusNode.note || focusNode.summary) ? (focusNode.note || focusNode.summary) : '',
      layout: srvState.layout,
      nodeStyle: srvState.nodeStyle,
      edgeRoute: srvState.edgeRoute,
      panX: Math.round(panX * 10) / 10,
      panY: Math.round(panY * 10) / 10,
      zoom: Math.round(zoom * 1000) / 1000,
      soloGroupId: srvState.soloGroupId || null,
      localGraphNodeId: localGraphNodeId || null,
      localGraphDepth: localGraphDepth || 1,
      pinnedNodeId: pinnedNodeId || null
    };
    srvState.slides.push(slide);
    selectedSlideId = slide.id;
    selectedNodeId = null;
    selectedEdgeId = null;
    activeSlideIdx = srvState.slides.length - 1;
    srvState.activeSidebarTab = 'slides';
    if (!isMobileViewport()) srvState.inspectorOpen = true;
    persistState();
    renderStudioDom();
    toast(`Слайд «${slide.title}» сохранён`, 'success');
    return slide;
  }

  function generateStarterSlides(model, silent) {
    if (!model) return;
    pushUndoSnapshot();
    const slides = [];

    // Slide 1: Full Overview
    const fullCam = computeFitCamera(model.visibleNodes, currentPositions) || { panX: 0, panY: 0, zoom: 1 };
    slides.push({
      id: `sl_auto_1_${Date.now()}`,
      title: 'Обзор архитектуры',
      notes: `Общая карта связей проекта: ${model.visibleNodes.length} узлов и ${model.visibleEdges.length} связей.`,
      layout: srvState.layout || 'web',
      nodeStyle: srvState.nodeStyle || 'nodes',
      edgeRoute: srvState.edgeRoute || 'curve',
      panX: fullCam.panX,
      panY: fullCam.panY,
      zoom: fullCam.zoom,
      soloGroupId: null,
      localGraphNodeId: null,
      localGraphDepth: 1,
      pinnedNodeId: null
    });

    // Slides 2-4: Up to 3 populated groups
    const populatedGroups = srvState.groups
      .map((g) => ({ g, members: model.visibleNodes.filter((n) => n.groupId === g.id) }))
      .filter((x) => x.members.length > 0)
      .slice(0, 3);

    populatedGroups.forEach((item, idx) => {
      const cam = computeFitCamera(item.members, currentPositions) || fullCam;
      const topHub = item.members.slice().sort((a, b) => (model.degree[b.id] || 0) - (model.degree[a.id] || 0))[0];
      slides.push({
        id: `sl_auto_${idx + 2}_${Date.now()}`,
        title: item.g.name,
        notes: `Фокус на группе «${item.g.name}» (${item.members.length} узл.). Ключевой узел: ${topHub ? topHub.fullTitle : '—'}.`,
        layout: srvState.layout || 'web',
        nodeStyle: srvState.nodeStyle || 'nodes',
        edgeRoute: srvState.edgeRoute || 'curve',
        panX: cam.panX,
        panY: cam.panY,
        zoom: clamp(cam.zoom * 0.92, 0.45, 1.45),
        soloGroupId: null,
        localGraphNodeId: topHub ? topHub.id : null,
        localGraphDepth: 2,
        pinnedNodeId: null
      });
    });

    srvState.slides = slides;
    activeSlideIdx = 0;
    persistState();
    if (!silent) {
      selectedSlideId = slides[0] ? slides[0].id : null;
      selectedNodeId = null;
      selectedEdgeId = null;
      renderStudioDom();
      toast(`Создан авто-тур из ${slides.length} слайдов`, 'success');
    }
  }

  function applySlide(slide, idx) {
    if (!slide) return;
    if (typeof idx === 'number') activeSlideIdx = idx;
    const layoutChanged = slide.layout && slide.layout !== srvState.layout;
    const styleChanged = slide.nodeStyle && slide.nodeStyle !== srvState.nodeStyle;
    const routeChanged = slide.edgeRoute && slide.edgeRoute !== srvState.edgeRoute;

    if (slide.layout) srvState.layout = slide.layout;
    if (slide.nodeStyle) srvState.nodeStyle = slide.nodeStyle;
    if (slide.edgeRoute) srvState.edgeRoute = slide.edgeRoute;
    srvState.soloGroupId = slide.soloGroupId || null;
    localGraphNodeId = slide.localGraphNodeId || null;
    localGraphDepth = slide.localGraphDepth || 1;
    pinnedNodeId = slide.pinnedNodeId || null;
    pinnedEdgeId = null;
    pathFinderResult = null;

    if (!isPresentation) {
      selectedSlideId = slide.id;
      selectedNodeId = null;
      selectedEdgeId = null;
    }

    renderStudioDom({ animateLayout: layoutChanged || styleChanged || routeChanged, fitAfter: false });

    if (typeof slide.panX === 'number' && typeof slide.panY === 'number' && typeof slide.zoom === 'number') {
      animateCameraTo(slide.panX, slide.panY, slide.zoom, 420);
    } else {
      fitToView(true, currentPositions);
    }
  }

  function stepPresentationSlide(delta) {
    const slides = srvState.slides || [];
    if (!slides.length) return;
    activeSlideIdx = (activeSlideIdx + delta + slides.length) % slides.length;
    applySlide(slides[activeSlideIdx], activeSlideIdx);
  }

  // =========================================================================
  // 19. Export Engine (SVG Self-Contained, PNG 2× Retina, JSON Snapshot)
  // =========================================================================

  function buildStandaloneSvgMarkup() {
    if (!modelCache) return '';
    const isLight = obsTheme === 'light';
    const bg = isLight ? '#fbfbfa' : '#16171b';
    const cardBg = isLight ? '#ffffff' : '#1c1e24';
    const cardStroke = isLight ? 'rgba(15,23,42,0.14)' : 'rgba(255,255,255,0.14)';
    const textCol = isLight ? '#1c1d21' : '#eceef2';
    const secCol = isLight ? '#5c606c' : '#9ca2b0';
    const haloCol = isLight ? '#fbfbfa' : '#16171b';
    const badgeBg = isLight ? '#ffffff' : '#1c1e24';
    const guideCol = isLight ? 'rgba(92,96,108,0.18)' : 'rgba(156,162,176,0.16)';

    // Compute tight bounding box across all visible nodes
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const n of modelCache.visibleNodes) {
      const p = currentPositions[n.id];
      if (!p) continue;
      minX = Math.min(minX, p.x - 140);
      maxX = Math.max(maxX, p.x + 140);
      minY = Math.min(minY, p.y - 100);
      maxY = Math.max(maxY, p.y + 100);
    }
    if (!isFinite(minX)) {
      minX = 0; maxX = STAGE_W; minY = 0; maxY = STAGE_H;
    }
    const vbW = Math.max(600, maxX - minX);
    const vbH = Math.max(400, maxY - minY);

    const guidesSvg = rootEl && rootEl.querySelector('#obs-guides') ? rootEl.querySelector('#obs-guides').innerHTML : '';
    const hullsSvg = renderHullsSvg(modelCache, currentPositions, lastClusterBoxes);
    const edgesSvg = renderEdgesSvg(modelCache, currentPositions);
    const nodesSvg = renderNodesSvg(modelCache, currentPositions);

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX.toFixed(1)} ${minY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}" width="${Math.round(vbW * 2)}" height="${Math.round(vbH * 2)}">
  <style>
    text { font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    .gs-stage-guide { fill: none; stroke: ${guideCol}; stroke-width: 1; stroke-dasharray: 4 4; }
    .gs-stage-guide-label { fill: ${secCol}; font-size: 12px; font-weight: 600; }
    .gs-edge-hit { fill: none; stroke: transparent; }
    .gs-edge-path { fill: none; stroke-linecap: round; stroke-linejoin: round; }
    .gs-edge-path.is-dashed { stroke-dasharray: 6 5; }
    .gs-edge-path.is-flow { stroke-dasharray: 7 5; }
    .gs-edge-badge-circle { fill: ${badgeBg}; stroke-width: 1.5; }
    .gs-edge-caption-bg { fill: ${badgeBg}; stroke-width: 1; }
    .gs-edge-caption-text { fill: ${textCol}; font-size: 12px; font-weight: 500; }
    .gs-node-pin-ring { display: none; }
    .gs-node-halo { opacity: 0.14; }
    .gs-node-core { stroke: ${bg}; stroke-width: 2.2; }
    .gs-node-label { fill: ${textCol}; font-weight: 500; paint-order: stroke; stroke: ${haloCol}; stroke-width: 4px; stroke-linejoin: round; }
    .gs-card-bg { fill: ${cardBg}; stroke: ${cardStroke}; stroke-width: 1.2; }
    .gs-card-title { fill: ${textCol}; font-weight: 600; }
    .gs-card-meta { fill: ${secCol}; font-weight: 500; }
    .gs-card-badge-bg { fill: ${isLight ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.08)'}; }
    .gs-card-badge-text { fill: ${secCol}; font-weight: 600; }
    .gs-hull-title { font-weight: 600; }
    .gs-hull-count { font-weight: 600; }
  </style>
  <defs>
    <clipPath id="gs-card-text-clip">
      <rect x="${(-CARD_BASE_W / 2 + 46).toFixed(1)}" y="${(-CARD_BASE_H / 2).toFixed(1)}" width="${(CARD_BASE_W - 80).toFixed(1)}" height="${CARD_BASE_H}" />
    </clipPath>
  </defs>
  <rect x="${minX.toFixed(1)}" y="${minY.toFixed(1)}" width="${vbW.toFixed(1)}" height="${vbH.toFixed(1)}" fill="${bg}" />
  <g>${guidesSvg}</g>
  <g>${hullsSvg}</g>
  <g>${edgesSvg}</g>
  <g>${nodesSvg}</g>
</svg>`;
  }

  function triggerDownload(url, filename) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function exportStudio(format) {
    exportMenuOpen = false;
    const sid = (currentCtx && currentCtx.server && currentCtx.server.id) || 'laconio';

    if (format === 'json') {
      const payload = {
        version: '0.39.0',
        exportedAt: new Date().toISOString(),
        serverId: sid,
        serverName: (currentCtx && currentCtx.server && currentCtx.server.name) || sid,
        state: srvState,
        visibleNodes: modelCache ? modelCache.visibleNodes.map((n) => ({ id: n.id, label: n.label, groupId: n.groupId, pos: currentPositions[n.id] })) : [],
        visibleEdges: modelCache ? modelCache.visibleEdges : []
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      triggerDownload(url, `laconio-graph-${sid}.json`);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      renderStudioDom();
      toast('Экспорт JSON выполнен', 'success');
      return;
    }

    const svgStr = buildStandaloneSvgMarkup();
    if (!svgStr) return;

    if (format === 'svg') {
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      triggerDownload(url, `laconio-graph-${sid}.svg`);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      renderStudioDom();
      toast('Экспорт SVG выполнен', 'success');
      return;
    }

    if (format === 'png') {
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const w = Math.min(3600, Math.max(1600, img.naturalWidth || 2400));
          const h = Math.min(2600, Math.max(1000, img.naturalHeight || 1600));
          canvas.width = w;
          canvas.height = h;
          const ctx2d = canvas.getContext('2d');
          ctx2d.fillStyle = obsTheme === 'light' ? '#fbfbfa' : '#16171b';
          ctx2d.fillRect(0, 0, w, h);
          ctx2d.drawImage(img, 0, 0, w, h);
          const pngUrl = canvas.toDataURL('image/png');
          triggerDownload(pngUrl, `laconio-graph-${sid}@2x.png`);
          toast('Экспорт PNG 2× выполнен', 'success');
        } catch (_err) {
          toast('Не удалось сформировать PNG в этом окружении', 'warning');
        } finally {
          URL.revokeObjectURL(url);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        toast('Ошибка рендера PNG — попробуйте экспорт SVG', 'warning');
      };
      img.src = url;
      renderStudioDom();
    }
  }

  // =========================================================================
  // 20. Actions & State Mutations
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

  function setNodeStyle(nextMode) {
    const mode = nextMode === 'cards' ? 'cards' : 'nodes';
    if (srvState.nodeStyle === mode) return;
    srvState.nodeStyle = mode;
    srvState.activeTemplateId = null;
    persistState();
    renderStudioDom({ animateLayout: true, fitAfter: true });
  }

  function setActiveTool(tool) {
    activeTool = tool;
    if (tool !== 'connect') {
      connectSourceId = null;
      connectPointerWorld = null;
      connectStartedThisPress = false;
    }
    renderStudioDom();
  }

  function createCustomNodeAt(wx, wy) {
    pushUndoSnapshot();
    const idx = (srvState.customNodes || []).length + 1;
    const id = `cn_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const activeGrp =
      (srvState.soloGroupId && srvState.groups.find((g) => g.id === srvState.soloGroupId)) ||
      srvState.groups.find((g) => !(srvState.hiddenGroupIds || []).includes(g.id)) ||
      srvState.groups[0] ||
      DEFAULT_GROUPS[0];

    const newNode = {
      id,
      label: `Новый узел ${idx}`,
      fullTitle: `Новый узел ${idx}`,
      type: 'concept',
      badge: 'Свой узел',
      summary: ''
    };
    srvState.customNodes.push(newNode);
    srvState.nodeGroupMap[id] = activeGrp.id;
    const mode = srvState.layout || 'web';
    if (!srvState.manualPositions[mode]) srvState.manualPositions[mode] = {};
    const rx = Math.round(wx * 10) / 10;
    const ry = Math.round(wy * 10) / 10;
    srvState.manualPositions[mode][id] = { x: rx, y: ry };
    currentPositions[id] = { x: rx, y: ry };

    selectedNodeId = id;
    selectedEdgeId = null;
    selectedSlideId = null;
    activeTool = 'select';
    if (!isMobileViewport()) srvState.inspectorOpen = true;
    persistState();
    renderStudioDom();
    const inp = rootEl && rootEl.querySelector('#gs-insp-node-label');
    if (inp) {
      inp.focus();
      inp.select();
    }
    toast(`Создан узел «${newNode.label}»`, 'success');
  }

  function deleteCustomNode(nodeId) {
    pushUndoSnapshot();
    srvState.customNodes = (srvState.customNodes || []).filter((n) => n.id !== nodeId);
    srvState.customEdges = (srvState.customEdges || []).filter((e) => e.source !== nodeId && e.target !== nodeId);
    delete srvState.nodeGroupMap[nodeId];
    delete srvState.nodeIcons[nodeId];
    delete srvState.nodeNotes[nodeId];
    delete srvState.nodeLabelOverrides[nodeId];
    delete srvState.nodeColorOverrides[nodeId];
    for (const mode of Object.keys(srvState.manualPositions || {})) {
      if (srvState.manualPositions[mode]) delete srvState.manualPositions[mode][nodeId];
    }
    if (selectedNodeId === nodeId) selectedNodeId = null;
    if (pinnedNodeId === nodeId) pinnedNodeId = null;
    if (localGraphNodeId === nodeId) localGraphNodeId = null;
    persistState();
    renderStudioDom();
    toast('Пользовательский узел удалён', 'info');
  }

  function applyTemplateConfig(tplId, cfg, tplName) {
    pushUndoSnapshot();
    srvState.layout = cfg.layout || 'web';
    if (cfg.nodeStyle) srvState.nodeStyle = cfg.nodeStyle;
    if (cfg.edgeRoute) srvState.edgeRoute = cfg.edgeRoute;
    srvState.showHulls = Boolean(cfg.showHulls);
    srvState.showEdgeIcons = cfg.showEdgeIcons !== false;
    srvState.showNodeIcons = cfg.showNodeIcons !== false;
    srvState.showFlow = Boolean(cfg.showFlow);
    srvState.showSubtasks = Boolean(cfg.showSubtasks);
    srvState.highlightDeps = Boolean(cfg.highlightDeps);
    srvState.hiddenGroupIds = Array.isArray(cfg.hiddenGroupIds) ? cfg.hiddenGroupIds.slice() : [];
    srvState.soloGroupId = cfg.soloGroupId || null;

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
      srvState.edgeOverrides = JSON.parse(JSON.stringify(cfg.edgeOverrides));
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
        nodeStyle: srvState.nodeStyle,
        edgeRoute: srvState.edgeRoute,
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

  function updateEdgeOverride(edgeId, patch, skipUndo) {
    if (!modelCache || !modelCache.allEdgesMap[edgeId]) return;
    if (!skipUndo) pushUndoSnapshot();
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
    pushUndoSnapshot();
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
    selectedSlideId = null;
    showEdgeForm = false;
    if (!isMobileViewport()) srvState.inspectorOpen = true;
    renderStudioDom();
    toast(`Связь «${edge.label}» создана`, 'success');
    return edge;
  }

  // =========================================================================
  // 21. Pointer, Wheel, Drag, Connect, Minimap, Laser & Keyboard Wiring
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

  function isEditableTarget(el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  function hasBlockingGlobalModal() {
    return Boolean(document.querySelector('#modal-root:not(.hidden), #laconio-auth-gate:not(.hidden), #module-window-root:not(.hidden)'));
  }

  function bindGlobalListeners() {
    const onPointerMove = (e) => {
      if (!rootEl) return;

      // Laser pointer tracking in Presentation mode
      if (isPresentation && laserActive) {
        const stage = rootEl.querySelector('#obs-graph-stage');
        const dot = rootEl.querySelector('#gs-laser-dot');
        if (stage && dot) {
          const r = stage.getBoundingClientRect();
          const lx = e.clientX - r.left;
          const ly = e.clientY - r.top;
          const inside = lx >= 0 && ly >= 0 && lx <= r.width && ly <= r.height;
          dot.classList.toggle('is-visible', inside);
          if (inside) {
            dot.style.left = `${lx.toFixed(1)}px`;
            dot.style.top = `${ly.toFixed(1)}px`;
          }
        }
      }

      // Live draft edge tracking in Connect mode
      if (activeTool === 'connect' && connectSourceId) {
        const svg = rootEl.querySelector('#obs-svg');
        if (svg) {
          const pt = clientToSvgWorld(svg, e.clientX, e.clientY);
          connectPointerWorld = { x: pt.worldX, y: pt.worldY };
          updateDraftEdgeInPlace();
        }
      }

      if (!dragState) return;

      if (dragState.type === 'minimap') {
        panCameraFromMinimapEvent(e);
        return;
      }

      const svg = rootEl.querySelector('#obs-svg');
      if (!svg) return;

      const dxScreen = e.clientX - dragState.startClientX;
      const dyScreen = e.clientY - dragState.startClientY;
      if (!dragState.moved && Math.hypot(dxScreen, dyScreen) > 4) {
        dragState.moved = true;
        suppressNextClick = true;
        if (dragState.type === 'pan') {
          rootEl.classList.add('is-panning');
          svg.classList.add('is-panning');
        } else if (dragState.type === 'node') {
          svg.classList.add('is-dragging-node');
        }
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
      } else if (dragState.type === 'connect-drag') {
        const pt = clientToSvgWorld(svg, e.clientX, e.clientY);
        connectPointerWorld = { x: pt.worldX, y: pt.worldY };
        updateDraftEdgeInPlace();
      }
    };

    const onPointerUp = (e) => {
      if (!dragState) return;
      const finished = dragState;
      dragState = null;

      if (rootEl) {
        rootEl.classList.remove('is-panning');
        const svg = rootEl.querySelector('#obs-svg');
        if (svg) svg.classList.remove('is-panning', 'is-dragging-node');
      }

      if (finished.type === 'connect-drag' && finished.moved && e) {
        connectStartedThisPress = false;
        const elAtPoint = document.elementFromPoint(e.clientX, e.clientY);
        const targetNodeG = elAtPoint && elAtPoint.closest && elAtPoint.closest('.obs-node-group[data-obs-node]');
        if (targetNodeG) {
          const targetId = targetNodeG.getAttribute('data-obs-node');
          if (targetId && targetId !== finished.sourceId) {
            connectSourceId = null;
            connectPointerWorld = null;
            createCustomEdge(finished.sourceId, targetId, '', 'dependency', 'link', 'solid');
            setTimeout(() => { suppressNextClick = false; }, 40);
            return;
          }
        }
      }

      if (finished.type === 'node' && finished.moved) {
        const pos = currentPositions[finished.nodeId];
        if (pos) {
          if (finished.preSnapshot) pushUndoSnapshot(finished.preSnapshot);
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
      if (!isMounted() || hasBlockingGlobalModal()) return;

      // Undo / Redo (allow even when focused inside canvas)
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !isEditableTarget(e.target)) {
        const code = e.code;
        if (code === 'KeyZ' && !e.shiftKey) {
          e.preventDefault();
          performUndo();
          return;
        }
        if ((code === 'KeyZ' && e.shiftKey) || code === 'KeyY') {
          e.preventDefault();
          performRedo();
          return;
        }
      }

      if (e.key === 'Escape') {
        if (exportMenuOpen) {
          exportMenuOpen = false;
          renderStudioDom();
          return;
        }
        if (isPresentation) {
          stopPresAutoplay();
          isPresentation = false;
          laserActive = false;
          renderStudioDom({ fitAfter: true });
          return;
        }
        if (connectSourceId || activeTool !== 'select') {
          connectSourceId = null;
          connectPointerWorld = null;
          connectStartedThisPress = false;
          activeTool = 'select';
          renderStudioDom();
          return;
        }
        if (showGroupForm || showEdgeForm || showSaveTemplateForm) {
          showGroupForm = false;
          showEdgeForm = false;
          showSaveTemplateForm = false;
          renderStudioDom();
          return;
        }
        if (pathFinderResult || localGraphNodeId || pinnedNodeId || pinnedEdgeId || selectedNodeId || selectedEdgeId || selectedSlideId) {
          pathFinderResult = null;
          localGraphNodeId = null;
          pinnedNodeId = null;
          pinnedEdgeId = null;
          isolatePinned = false;
          selectedNodeId = null;
          selectedEdgeId = null;
          selectedSlideId = null;
          renderStudioDom();
        }
        return;
      }

      if (isEditableTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (!spacePanActive) {
          spacePanActive = true;
          if (rootEl) {
            rootEl.classList.add('is-tool-hand');
            const st = rootEl.querySelector('#obs-graph-stage');
            if (st) st.classList.add('is-tool-hand');
          }
        }
        return;
      }

      if (isPresentation) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepPresentationSlide(1);
          return;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepPresentationSlide(-1);
          return;
        }
      }

      if (e.code === 'KeyV') { setActiveTool('select'); return; }
      if (e.code === 'KeyH') { setActiveTool('hand'); return; }
      if (e.code === 'KeyC') { setActiveTool('connect'); return; }
      if (e.code === 'KeyN') { setActiveTool('node'); return; }
      if (e.code === 'KeyF') { captureCurrentSlide(); return; }
      if (e.code === 'KeyP') { handleNamedAction('toggle-presentation'); }
    };

    const onKeyUp = (e) => {
      if (e.code === 'Space' && spacePanActive) {
        spacePanActive = false;
        if (rootEl && activeTool !== 'hand') {
          rootEl.classList.remove('is-tool-hand');
          const st = rootEl.querySelector('#obs-graph-stage');
          if (st) st.classList.remove('is-tool-hand');
        }
      }
    };

    const onDocClick = (e) => {
      if (exportMenuOpen && rootEl && !e.target.closest('.gs-export-wrap')) {
        exportMenuOpen = false;
        renderStudioDom();
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    document.addEventListener('click', onDocClick);

    boundCleanups.push(() => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('click', onDocClick);
    });
  }

  function bindRootInteractions() {
    if (!rootEl) return;

    const svg = rootEl.querySelector('#obs-svg');
    const minimapEl = rootEl.querySelector('#gs-minimap');

    if (minimapEl) {
      minimapEl.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        dragState = { type: 'minimap', startClientX: e.clientX, startClientY: e.clientY, moved: true };
        panCameraFromMinimapEvent(e);
      });
    }

    if (svg) {
      // 1. SVG Wheel Zoom (centered around cursor)
      svg.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          const pt = clientToSvgWorld(svg, e.clientX, e.clientY);
          const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
          const nextZoom = clamp(zoom * factor, 0.28, 2.6);
          panX = pt.viewX - pt.worldX * nextZoom;
          panY = pt.viewY - pt.worldY * nextZoom;
          zoom = nextZoom;
          applyViewportTransform();
        },
        { passive: false }
      );

      // 2. SVG PointerDown (Tool-aware: Hand, Node, Connect, Select/Drag)
      svg.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;

        // Hand mode or Spacebar held -> always pan
        if (activeTool === 'hand' || spacePanActive) {
          dragState = {
            type: 'pan',
            startClientX: e.clientX,
            startClientY: e.clientY,
            origPanX: panX,
            origPanY: panY,
            moved: false
          };
          return;
        }

        // Node creation mode -> click creates node (handled cleanly in click)
        if (activeTool === 'node') {
          return;
        }

        const nodeG = e.target.closest('.obs-node-group[data-obs-node]');

        // Connect mode -> drag from source node to target node (or click-click)
        if (activeTool === 'connect') {
          if (nodeG) {
            const nid = nodeG.getAttribute('data-obs-node');
            if (!connectSourceId) {
              connectSourceId = nid;
              connectStartedThisPress = true;
              nodeG.classList.add('is-connect-src');
              const pt = clientToSvgWorld(svg, e.clientX, e.clientY);
              connectPointerWorld = { x: pt.worldX, y: pt.worldY };
              dragState = {
                type: 'connect-drag',
                sourceId: nid,
                startClientX: e.clientX,
                startClientY: e.clientY,
                moved: false
              };
              updateDraftEdgeInPlace();
              const pillSlot = rootEl.querySelector('#gs-focus-pill-slot');
              if (pillSlot) pillSlot.innerHTML = renderFocusPillHtml(modelCache);
            }
          }
          return;
        }

        // Standard Select mode: drag node or pan background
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
            preSnapshot: captureHistorySnapshot(),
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
        if (activeTool === 'node' || activeTool === 'connect') return;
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
            localGraphNodeId = null;
            pathFinderResult = null;
            selectedNodeId = nid;
            selectedEdgeId = null;
            selectedSlideId = null;
          }
          renderStudioDom();
          return;
        }
        if (!e.target.closest('.gs-edge-group')) {
          fitToView(true, currentPositions);
        }
      });
    }

    // 5. Double-click legend chip to Solo group
    rootEl.addEventListener('dblclick', (e) => {
      const legBtn = e.target.closest('[data-gs-legend-group]');
      if (legBtn) {
        e.stopPropagation();
        const gid = legBtn.getAttribute('data-gs-legend-group');
        srvState.soloGroupId = srvState.soloGroupId === gid ? null : gid;
        persistState();
        renderStudioDom({ animateLayout: true, fitAfter: true });
      }
    });

    // 6. Delegated Click Handler inside Studio Workspace
    rootEl.addEventListener('click', (e) => {
      if (suppressNextClick) return;
      const target = e.target;

      if (target.matches('input[data-gs-subtask-id]')) return;

      // Tool dock switcher
      const toolBtn = target.closest('[data-gs-tool]');
      if (toolBtn) {
        e.stopPropagation();
        setActiveTool(toolBtn.getAttribute('data-gs-tool'));
        return;
      }

      // Export item
      const exportBtn = target.closest('[data-gs-export]');
      if (exportBtn) {
        e.stopPropagation();
        exportStudio(exportBtn.getAttribute('data-gs-export'));
        return;
      }

      // Layout switcher
      const layoutBtn = target.closest('[data-gs-layout]');
      if (layoutBtn) {
        e.stopPropagation();
        switchLayout(layoutBtn.getAttribute('data-gs-layout'));
        return;
      }

      // Node mode switcher (Nodes / Cards)
      const modeBtn = target.closest('[data-gs-node-mode]');
      if (modeBtn) {
        e.stopPropagation();
        setNodeStyle(modeBtn.getAttribute('data-gs-node-mode'));
        return;
      }

      // Edge route switcher (curve / straight / ortho)
      const routeBtn = target.closest('[data-gs-edge-route]');
      if (routeBtn) {
        e.stopPropagation();
        srvState.edgeRoute = routeBtn.getAttribute('data-gs-edge-route');
        srvState.activeTemplateId = null;
        persistState();
        syncSvgAndInspectorInPlace();
        return;
      }

      // Label threshold mode switcher
      const labelModeBtn = target.closest('[data-gs-label-mode]');
      if (labelModeBtn) {
        e.stopPropagation();
        srvState.labelMode = labelModeBtn.getAttribute('data-gs-label-mode');
        persistState();
        syncSvgAndInspectorInPlace();
        return;
      }

      // Local Graph depth chip
      const depthBtn = target.closest('[data-gs-local-depth]');
      if (depthBtn) {
        e.stopPropagation();
        const raw = depthBtn.getAttribute('data-gs-local-depth');
        localGraphDepth = raw === 'all' ? 'all' : Number(raw) || 1;
        syncSvgAndInspectorInPlace();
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

      // Theme toggle (sun/moon)
      const themeBtn = target.closest('[data-gs-theme]');
      if (themeBtn) {
        e.stopPropagation();
        const attr = themeBtn.getAttribute('data-gs-theme');
        obsTheme = attr === 'toggle' ? (obsTheme === 'light' ? 'dark' : 'light') : (attr === 'light' ? 'light' : 'dark');
        userToggledTheme = true;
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
          animateCameraTo(0, 0, 1, 260);
        } else {
          const factor = act === 'in' ? 1.18 : 1 / 1.18;
          const nextZ = clamp(zoom * factor, 0.28, 2.6);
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
        renderStudioDom({ animateLayout: key === 'showSubtasks', fitAfter: false });
        return;
      }

      // Legend group click (toggle visibility)
      const legBtn = target.closest('[data-gs-legend-group]');
      if (legBtn) {
        e.stopPropagation();
        const gid = legBtn.getAttribute('data-gs-legend-group');
        srvState.soloGroupId = null;
        const set = new Set(srvState.hiddenGroupIds || []);
        if (set.has(gid)) set.delete(gid);
        else set.add(gid);
        srvState.hiddenGroupIds = Array.from(set);
        persistState();
        renderStudioDom({ animateLayout: true, fitAfter: true });
        return;
      }

      // Group actions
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
        pushUndoSnapshot();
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

      // Slide actions (reorder, delete, activate)
      const slideUpBtn = target.closest('[data-gs-slide-up]');
      if (slideUpBtn) {
        e.stopPropagation();
        const sid = slideUpBtn.getAttribute('data-gs-slide-up');
        const idx = srvState.slides.findIndex((s) => s.id === sid);
        if (idx > 0) {
          pushUndoSnapshot();
          const tmp = srvState.slides[idx - 1];
          srvState.slides[idx - 1] = srvState.slides[idx];
          srvState.slides[idx] = tmp;
          persistState();
          renderStudioDom();
        }
        return;
      }

      const slideDownBtn = target.closest('[data-gs-slide-down]');
      if (slideDownBtn) {
        e.stopPropagation();
        const sid = slideDownBtn.getAttribute('data-gs-slide-down');
        const idx = srvState.slides.findIndex((s) => s.id === sid);
        if (idx >= 0 && idx < srvState.slides.length - 1) {
          pushUndoSnapshot();
          const tmp = srvState.slides[idx + 1];
          srvState.slides[idx + 1] = srvState.slides[idx];
          srvState.slides[idx] = tmp;
          persistState();
          renderStudioDom();
        }
        return;
      }

      const slideDelBtn = target.closest('[data-gs-slide-delete]');
      if (slideDelBtn) {
        e.stopPropagation();
        pushUndoSnapshot();
        const sid = slideDelBtn.getAttribute('data-gs-slide-delete');
        srvState.slides = srvState.slides.filter((s) => s.id !== sid);
        if (selectedSlideId === sid) selectedSlideId = null;
        if (activeSlideIdx >= srvState.slides.length) activeSlideIdx = Math.max(0, srvState.slides.length - 1);
        persistState();
        renderStudioDom();
        toast('Слайд удалён', 'info');
        return;
      }

      const actSlideBtn = target.closest('[data-gs-activate-slide]');
      if (actSlideBtn) {
        e.stopPropagation();
        const sid = actSlideBtn.getAttribute('data-gs-activate-slide');
        const idx = srvState.slides.findIndex((s) => s.id === sid);
        if (idx !== -1) {
          if (isMobileViewport()) mobileTreeOpen = false;
          applySlide(srvState.slides[idx], idx);
        }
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
          localGraphNodeId = null;
          pathFinderResult = null;
          selectedNodeId = nid;
          selectedEdgeId = null;
          selectedSlideId = null;
        }
        renderStudioDom();
        return;
      }

      // Delete custom node
      const delNodeBtn = target.closest('[data-gs-delete-node]');
      if (delNodeBtn) {
        e.stopPropagation();
        deleteCustomNode(delNodeBtn.getAttribute('data-gs-delete-node'));
        return;
      }

      // Delete custom edge
      const delEdgeBtn = target.closest('[data-gs-delete-edge]');
      if (delEdgeBtn) {
        e.stopPropagation();
        pushUndoSnapshot();
        const eid = delEdgeBtn.getAttribute('data-gs-delete-edge');
        srvState.customEdges = (srvState.customEdges || []).filter((ce) => ce.id !== eid);
        if (selectedEdgeId === eid) selectedEdgeId = null;
        if (pinnedEdgeId === eid) pinnedEdgeId = null;
        persistState();
        renderStudioDom();
        toast('Пользовательская связь удалена', 'info');
        return;
      }

      // Select edge directly (from backlinks edit icon or SVG edge)
      const selEdgeBtn = target.closest('[data-gs-select-edge]');
      if (selEdgeBtn) {
        e.stopPropagation();
        const eid = selEdgeBtn.getAttribute('data-gs-select-edge');
        selectedEdgeId = eid;
        selectedNodeId = null;
        selectedSlideId = null;
        if (!isPresentation && !isMobileViewport()) srvState.inspectorOpen = true;
        renderStudioDom();
        return;
      }

      // Fly-to & select node (Layers tree, Backlinks, Outlinks, Edge endpoints)
      const flyNodeEl = target.closest('[data-gs-fly-node]');
      if (flyNodeEl) {
        e.stopPropagation();
        const nid = flyNodeEl.getAttribute('data-gs-fly-node');
        selectedNodeId = nid;
        selectedEdgeId = null;
        selectedSlideId = null;
        if (isMobileViewport()) mobileTreeOpen = false;
        else if (!isPresentation) srvState.inspectorOpen = true;
        renderStudioDom();
        flyToNode(nid);
        return;
      }

      // Fly-to & select edge (Edges tab list)
      const flyEdgeEl = target.closest('[data-gs-fly-edge]');
      if (flyEdgeEl) {
        e.stopPropagation();
        const eid = flyEdgeEl.getAttribute('data-gs-fly-edge');
        selectedEdgeId = eid;
        selectedNodeId = null;
        selectedSlideId = null;
        if (isMobileViewport()) mobileTreeOpen = false;
        else if (!isPresentation) srvState.inspectorOpen = true;
        renderStudioDom();
        flyToEdge(eid);
        return;
      }

      // SVG Node click (Tool-aware: Connect vs Select)
      const svgNodeEl = target.closest('.obs-node-group[data-obs-node]');
      if (svgNodeEl) {
        e.stopPropagation();
        const nid = svgNodeEl.getAttribute('data-obs-node');
        if (activeTool === 'connect') {
          if (connectStartedThisPress && connectSourceId === nid) {
            connectStartedThisPress = false;
            return;
          }
          connectStartedThisPress = false;
          if (!connectSourceId) {
            connectSourceId = nid;
            renderStudioDom();
          } else if (connectSourceId !== nid) {
            const src = connectSourceId;
            connectSourceId = null;
            connectPointerWorld = null;
            createCustomEdge(src, nid, '', 'dependency', 'link', 'solid');
          } else {
            connectSourceId = null;
            connectPointerWorld = null;
            renderStudioDom();
          }
          return;
        }
        selectedNodeId = nid;
        selectedEdgeId = null;
        selectedSlideId = null;
        if (!isPresentation && !isMobileViewport()) srvState.inspectorOpen = true;
        renderStudioDom();
        return;
      }

      // SVG Edge click
      const svgEdgeEl = target.closest('.gs-edge-group[data-edge-id]');
      if (svgEdgeEl) {
        e.stopPropagation();
        const eid = svgEdgeEl.getAttribute('data-edge-id');
        selectedEdgeId = eid;
        selectedNodeId = null;
        selectedSlideId = null;
        if (!isPresentation && !isMobileViewport()) srvState.inspectorOpen = true;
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

      // Inspector: node color override
      const nodeColorBtn = target.closest('[data-gs-node-color]');
      if (nodeColorBtn && selectedNodeId) {
        e.stopPropagation();
        pushUndoSnapshot();
        srvState.nodeColorOverrides[selectedNodeId] = nodeColorBtn.getAttribute('data-gs-node-color');
        persistState();
        renderStudioDom();
        return;
      }

      // Inspector: node icon
      const nodeIconBtn = target.closest('[data-gs-node-icon]');
      if (nodeIconBtn && selectedNodeId) {
        e.stopPropagation();
        pushUndoSnapshot();
        srvState.nodeIcons[selectedNodeId] = nodeIconBtn.getAttribute('data-gs-node-icon');
        persistState();
        renderStudioDom();
        return;
      }

      // Inspector: edge semantic / style / icon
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
        syncSvgAndInspectorInPlace();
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
      const openSsotBtn = target.closest('[data-gs-open-ssot]');
      if (openSsotBtn) {
        e.stopPropagation();
        if (currentCtx && typeof currentCtx.openSsotObject === 'function') {
          currentCtx.openSsotObject(openSsotBtn.getAttribute('data-gs-open-ssot'));
        }
        return;
      }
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

      // Templates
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

      const applyTplBtn = target.closest('[data-gs-apply-tpl]');
      if (applyTplBtn) {
        e.stopPropagation();
        const tid = applyTplBtn.getAttribute('data-gs-apply-tpl');
        const tpl = BUILTIN_TEMPLATES.find((t) => t.id === tid);
        if (tpl) applyTemplateConfig(tpl.id, tpl.config, tpl.name);
        return;
      }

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
        handleNamedAction(actionBtn.getAttribute('data-gs-action'));
        return;
      }

      // Click on empty SVG background
      if (target === svg || target.id === 'obs-viewport' || target.closest('#obs-hulls')) {
        if (activeTool === 'node' && svg) {
          const pt = clientToSvgWorld(svg, e.clientX, e.clientY);
          createCustomNodeAt(pt.worldX, pt.worldY);
          return;
        }
        if (activeTool === 'connect' && connectSourceId) {
          connectSourceId = null;
          connectPointerWorld = null;
          connectStartedThisPress = false;
          renderStudioDom();
          return;
        }
        if (selectedNodeId || selectedEdgeId || selectedSlideId || pinnedNodeId || pinnedEdgeId) {
          selectedNodeId = null;
          selectedEdgeId = null;
          selectedSlideId = null;
          pinnedNodeId = null;
          pinnedEdgeId = null;
          isolatePinned = false;
          renderStudioDom();
        }
      }
    });

    // 7. Live Input Handlers (Search, Node/Edge/Slide Inputs, Sliders, Coords)
    rootEl.addEventListener('input', (e) => {
      const target = e.target;

      if (target.id === 'gs-search-input') {
        searchQuery = target.value;
        renderStudioDom();
        return;
      }

      if (target.id === 'gs-insp-node-label' && selectedNodeId) {
        const val = target.value;
        const customNode = (srvState.customNodes || []).find((n) => n.id === selectedNodeId);
        if (customNode) {
          customNode.label = val || 'Узел';
          customNode.fullTitle = val || 'Узел';
        }
        srvState.nodeLabelOverrides[selectedNodeId] = val;
        persistState();
        syncSvgOnlyInPlace();
        return;
      }

      if (target.id === 'gs-insp-node-note' && selectedNodeId) {
        srvState.nodeNotes[selectedNodeId] = target.value;
        persistState();
        return;
      }

      if ((target.id === 'gs-insp-coord-x' || target.id === 'gs-insp-coord-y') && selectedNodeId) {
        const xEl = rootEl.querySelector('#gs-insp-coord-x');
        const yEl = rootEl.querySelector('#gs-insp-coord-y');
        const nx = Number(xEl ? xEl.value : 0);
        const ny = Number(yEl ? yEl.value : 0);
        if (isFinite(nx) && isFinite(ny)) {
          currentPositions[selectedNodeId] = { x: nx, y: ny };
          const mode = srvState.layout || 'web';
          if (!srvState.manualPositions[mode]) srvState.manualPositions[mode] = {};
          srvState.manualPositions[mode][selectedNodeId] = { x: nx, y: ny };
          persistState();
          updateSvgGeometryInPlace(null);
        }
        return;
      }

      if (target.id === 'gs-insp-edge-label' && selectedEdgeId) {
        updateEdgeOverride(selectedEdgeId, { label: target.value }, true);
        syncSvgOnlyInPlace();
        return;
      }

      if (target.id === 'gs-slide-title-input' && selectedSlideId) {
        const sl = srvState.slides.find((s) => s.id === selectedSlideId);
        if (sl) {
          sl.title = target.value || 'Слайд';
          persistState();
          const card = rootEl.querySelector(`[data-gs-activate-slide="${CSS.escape(selectedSlideId)}"] .gs-slide-title`);
          if (card) card.textContent = sl.title;
        }
        return;
      }

      if (target.id === 'gs-slide-notes-input' && selectedSlideId) {
        const sl = srvState.slides.find((s) => s.id === selectedSlideId);
        if (sl) {
          sl.notes = target.value;
          persistState();
        }
        return;
      }

      if (target.id === 'gs-tpl-name-input') {
        saveTemplateName = target.value;
        return;
      }

      // Canvas Properties Sliders
      if (target.id === 'gs-range-nodeScale') {
        srvState.nodeScale = clamp(parseFloat(target.value) || 1, 0.75, 1.45);
        const lbl = rootEl.querySelector('#gs-val-nodeScale');
        if (lbl) lbl.textContent = `${Math.round(srvState.nodeScale * 100)}%`;
        persistState();
        syncSvgOnlyInPlace();
        return;
      }

      if (target.id === 'gs-range-edgeWidth') {
        srvState.edgeWidth = clamp(parseFloat(target.value) || 1.75, 1, 3);
        const lbl = rootEl.querySelector('#gs-val-edgeWidth');
        if (lbl) lbl.textContent = `${srvState.edgeWidth.toFixed(2)}px`;
        persistState();
        syncSvgOnlyInPlace();
        return;
      }

      if (target.id === 'gs-range-layoutSpread') {
        srvState.layoutSpread = clamp(parseFloat(target.value) || 1, 0.8, 1.5);
        const lbl = rootEl.querySelector('#gs-val-layoutSpread');
        if (lbl) lbl.textContent = `${Math.round(srvState.layoutSpread * 100)}%`;
        persistState();
        if (modelCache) {
          const layoutRes = computeLayout(modelCache, { ignoreManual: false });
          for (const n of modelCache.visibleNodes) {
            currentPositions[n.id] = { ...layoutRes.positions[n.id] };
          }
          const guidesEl = rootEl.querySelector('#obs-guides');
          if (guidesEl) guidesEl.innerHTML = renderGuidesSvg(layoutRes.guides);
          updateSvgGeometryInPlace(layoutRes.clusterBoxes);
        }
      }
    });

    // 8. Change Handlers (Node Group Select, Path Target Select, Subtask Checkbox)
    rootEl.addEventListener('change', (e) => {
      const target = e.target;

      if (target.id === 'gs-path-target-select') {
        pathFinderTargetId = target.value;
        return;
      }

      if (target.id === 'gs-insp-node-group') {
        const nid = target.getAttribute('data-gs-node-group-for');
        const nextGid = target.value;
        if (nid && nextGid) {
          pushUndoSnapshot();
          srvState.nodeGroupMap[nid] = nextGid;
          delete srvState.nodeColorOverrides[nid];
          persistState();
          renderStudioDom({ animateLayout: srvState.layout === 'clusters', fitAfter: false });
          toast('Узел перемещён в выбранную группу', 'success');
        }
        return;
      }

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
    if (act === 'clear-selection') {
      selectedNodeId = null;
      selectedEdgeId = null;
      selectedSlideId = null;
      renderStudioDom();
      return;
    }
    if (act === 'toggle-left-pane') {
      if (isMobileViewport()) {
        mobileTreeOpen = !mobileTreeOpen;
        if (mobileTreeOpen) mobileInspectorOpen = false;
      } else {
        srvState.leftPaneOpen = !srvState.leftPaneOpen;
        persistState();
      }
      renderStudioDom();
      return;
    }
    if (act === 'toggle-inspector') {
      if (isMobileViewport()) {
        mobileInspectorOpen = !mobileInspectorOpen;
        if (mobileInspectorOpen) mobileTreeOpen = false;
      } else {
        srvState.inspectorOpen = !srvState.inspectorOpen;
        persistState();
      }
      renderStudioDom();
      return;
    }
    if (act === 'toggle-export-menu') {
      exportMenuOpen = !exportMenuOpen;
      renderStudioDom();
      return;
    }
    if (act === 'toggle-minimap') {
      srvState.showMinimap = !srvState.showMinimap;
      persistState();
      renderStudioDom();
      return;
    }
    if (act === 'undo') {
      performUndo();
      return;
    }
    if (act === 'redo') {
      performRedo();
      return;
    }
    if (act === 'add-node-center') {
      const wx = (STAGE_W / 2 - panX) / zoom + (Math.random() - 0.5) * 60;
      const wy = (STAGE_H / 2 - panY) / zoom + (Math.random() - 0.5) * 60;
      createCustomNodeAt(wx, wy);
      return;
    }
    if (act === 'start-connect-from-selected' && selectedNodeId) {
      activeTool = 'connect';
      connectSourceId = selectedNodeId;
      connectPointerWorld = currentPositions[selectedNodeId] ? { ...currentPositions[selectedNodeId] } : null;
      renderStudioDom();
      toast('Кликните по целевому узлу для создания связи', 'info');
      return;
    }
    if (act === 'cancel-connect') {
      connectSourceId = null;
      connectPointerWorld = null;
      connectStartedThisPress = false;
      activeTool = 'select';
      renderStudioDom();
      return;
    }
    if (act === 'toggle-local-graph' && selectedNodeId) {
      if (localGraphNodeId === selectedNodeId) {
        localGraphNodeId = null;
      } else {
        localGraphNodeId = selectedNodeId;
        localGraphDepth = 1;
        pathFinderResult = null;
        pinnedNodeId = null;
        pinnedEdgeId = null;
      }
      syncSvgAndInspectorInPlace();
      return;
    }
    if (act === 'clear-local-graph') {
      localGraphNodeId = null;
      syncSvgAndInspectorInPlace();
      return;
    }
    if (act === 'find-path' && selectedNodeId) {
      const sel = rootEl && rootEl.querySelector('#gs-path-target-select');
      const targetId = (sel && sel.value) || pathFinderTargetId;
      if (!targetId || targetId === selectedNodeId) {
        toast('Выберите целевой узел для поиска пути', 'warning');
        return;
      }
      pathFinderTargetId = targetId;
      localGraphNodeId = null;
      pinnedNodeId = null;
      pinnedEdgeId = null;
      pathFinderResult = computeShortestPath(modelCache, selectedNodeId, targetId);
      syncSvgAndInspectorInPlace();
      if (pathFinderResult && pathFinderResult.found) {
        const pathNodes = pathFinderResult.nodeIds.map((id) => modelCache.allNodesMap[id]).filter(Boolean);
        fitToView(true, currentPositions, pathNodes);
      } else {
        toast('Путь между выбранными узлами не найден', 'warning');
      }
      return;
    }
    if (act === 'clear-path') {
      pathFinderResult = null;
      syncSvgAndInspectorInPlace();
      return;
    }
    if (act === 'capture-slide') {
      captureCurrentSlide();
      return;
    }
    if (act === 'generate-auto-slides') {
      generateStarterSlides(modelCache, false);
      return;
    }
    if (act === 'apply-selected-slide' && selectedSlideId) {
      const idx = srvState.slides.findIndex((s) => s.id === selectedSlideId);
      if (idx !== -1) applySlide(srvState.slides[idx], idx);
      return;
    }
    if (act === 'update-slide-camera' && selectedSlideId) {
      const sl = srvState.slides.find((s) => s.id === selectedSlideId);
      if (sl) {
        pushUndoSnapshot();
        sl.layout = srvState.layout;
        sl.nodeStyle = srvState.nodeStyle;
        sl.edgeRoute = srvState.edgeRoute;
        sl.panX = Math.round(panX * 10) / 10;
        sl.panY = Math.round(panY * 10) / 10;
        sl.zoom = Math.round(zoom * 1000) / 1000;
        sl.soloGroupId = srvState.soloGroupId || null;
        sl.localGraphNodeId = localGraphNodeId || null;
        sl.localGraphDepth = localGraphDepth || 1;
        sl.pinnedNodeId = pinnedNodeId || null;
        persistState();
        renderStudioDom();
        toast('Камера слайда обновлена', 'success');
      }
      return;
    }
    if (act === 'toggle-presentation') {
      isPresentation = !isPresentation;
      exportMenuOpen = false;
      if (isPresentation) {
        mobileTreeOpen = false;
        mobileInspectorOpen = false;
        activeTool = 'select';
        connectSourceId = null;
        if (!srvState.slides || !srvState.slides.length) {
          generateStarterSlides(modelCache, true);
        }
        activeSlideIdx = 0;
        if (srvState.slides && srvState.slides[0]) {
          applySlide(srvState.slides[0], 0);
        } else {
          renderStudioDom({ fitAfter: true });
        }
      } else {
        stopPresAutoplay();
        laserActive = false;
        renderStudioDom({ fitAfter: true });
      }
      return;
    }
    if (act === 'pres-prev') {
      stepPresentationSlide(-1);
      return;
    }
    if (act === 'pres-next') {
      stepPresentationSlide(1);
      return;
    }
    if (act === 'pres-autoplay') {
      if (presAutoplayTimer) {
        stopPresAutoplay();
      } else if ((srvState.slides || []).length > 1) {
        presAutoplayTimer = setInterval(() => {
          if (!isPresentation || !isMounted()) {
            stopPresAutoplay();
            return;
          }
          stepPresentationSlide(1);
        }, 4500);
      }
      renderStudioDom();
      return;
    }
    if (act === 'pres-laser') {
      laserActive = !laserActive;
      renderStudioDom();
      return;
    }
    if (act === 'pres-toggle-notes') {
      presShowNotes = !presShowNotes;
      renderStudioDom();
      return;
    }
    if (act === 'toggle-subtasks') {
      srvState.showSubtasks = !srvState.showSubtasks;
      persistState();
      renderStudioDom({ animateLayout: true, fitAfter: false });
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
      pushUndoSnapshot();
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
        localGraphNodeId = null;
        pathFinderResult = null;
      }
      renderStudioDom();
      return;
    }
    if (act === 'hide-builtin-edge' && selectedEdgeId) {
      pushUndoSnapshot();
      if (!srvState.hiddenEdges.includes(selectedEdgeId)) {
        srvState.hiddenEdges.push(selectedEdgeId);
      }
      selectedEdgeId = null;
      pinnedEdgeId = null;
      persistState();
      renderStudioDom();
      toast('Связь скрыта (можно вернуть через Undo или «Сбросить всё»)', 'info');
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
      pushUndoSnapshot();
      const mode = srvState.layout || 'web';
      if (srvState.manualPositions[mode]) delete srvState.manualPositions[mode];
      srvState.layoutSpread = 1;
      persistState();
      renderStudioDom({ animateLayout: true, fitAfter: true, ignoreManual: true });
      toast('Раскладка сброшена к автоматической', 'info');
      return;
    }
    if (act === 'reset-all') {
      pushUndoSnapshot();
      srvState = createDefaultServerState();
      selectedNodeId = null;
      selectedEdgeId = null;
      selectedSlideId = null;
      pinnedNodeId = null;
      pinnedEdgeId = null;
      localGraphNodeId = null;
      pathFinderResult = null;
      isolatePinned = false;
      persistState();
      renderStudioDom({ animateLayout: true, fitAfter: true, ignoreManual: true });
      toast('Настройки студии связей сброшены к стандартным', 'info');
    }
  }

  // =========================================================================
  // 22. Public Bridge API: window.LaconioGraphStudio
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
    spacePanActive = false;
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
      userToggledTheme = Boolean(ctx.obsTheme);
      selectedNodeId = null;
      selectedEdgeId = null;
      selectedSlideId = null;
      pinnedNodeId = null;
      pinnedEdgeId = null;
      localGraphNodeId = null;
      pathFinderResult = null;
      isolatePinned = false;
      hoveredNodeId = null;
      hoveredEdgeId = null;
      activeTool = 'select';
      connectSourceId = null;
      connectPointerWorld = null;
      exportMenuOpen = false;
      showGroupForm = false;
      showEdgeForm = false;
      showSaveTemplateForm = false;
      undoStack = [];
      redoStack = [];
      currentPositions = {};
    } else if (ctx.obsTheme) {
      obsTheme = ctx.obsTheme;
      userToggledTheme = true;
    } else if (!userToggledTheme && ctx.theme) {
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
