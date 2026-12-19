/* ==========================================================================
   CRM Laconio — Unified Spatial Boards & Creative Studio UI Shell (boards.js)
   ClickUp 3.0 / 4.0 Workspace + Embedded Collaborative Call Board
   Classic Browser IIFE -> window.LaconioBoards
   ========================================================================== */
(function (global) {
  'use strict';

  var mainWorkspaceInstance = null;
  var instanceCounter = 0;

  function getCore() {
    return global.LaconioBoardsCore || null;
  }

  function getStudio() {
    return global.LaconioBoardsStudio || null;
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function clamp(v, lo, hi) {
    var n = Number(v);
    if (!isFinite(n)) return lo;
    return Math.min(hi, Math.max(lo, n));
  }

  function showToast(msg, type) {
    if (global.LaconioApp && typeof global.LaconioApp.showToast === 'function') {
      global.LaconioApp.showToast(msg, type || 'info');
    }
  }

  function isPaintTool(tool) {
    return tool === 'brush' || tool === 'highlighter' || tool === 'pencil' ||
      tool === 'laser' || tool === 'eraser' || tool === 'eyedropper' || tool === 'fill';
  }

  function iconSvg(name, size) {
    var s = size || 15;
    var p = 'width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
    switch (name) {
      case 'select': return '<svg ' + p + '><path d="M5 3l14 9-6.5 1.8L9 20.5 5 3z"/></svg>';
      case 'hand': return '<svg ' + p + '><path d="M18 11V6a2 2 0 0 0-4 0v4"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.8-5.9-2.3L3.3 16.9a2 2 0 0 1 2.8-2.8L8 16"/></svg>';
      case 'connect': return '<svg ' + p + '><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="5" r="2.5"/><path d="M7.2 16.8L16.8 7.2"/><polyline points="12 5 19 5 19 12"/></svg>';
      case 'crm': return '<svg ' + p + '><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>';
      case 'shape': return '<svg ' + p + '><rect x="3" y="3" width="10" height="10" rx="2"/><circle cx="16.5" cy="16.5" r="4.5"/></svg>';
      case 'sticky': return '<svg ' + p + '><path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z"/><path d="M15 3v6h6"/></svg>';
      case 'text': return '<svg ' + p + '><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>';
      case 'frame': return '<svg ' + p + '><line x1="22" y1="6" x2="2" y2="6"/><line x1="22" y1="18" x2="2" y2="18"/><line x1="6" y1="2" x2="6" y2="22"/><line x1="18" y1="2" x2="18" y2="22"/></svg>';
      case 'brush': return '<svg ' + p + '><path d="m9.06 11.9 8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z"/></svg>';
      case 'highlighter': return '<svg ' + p + '><path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg>';
      case 'pencil': return '<svg ' + p + '><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>';
      case 'laser': return '<svg ' + p + '><circle cx="12" cy="12" r="3"/><path d="M12 2v3"/><path d="M12 19v3"/><path d="m4.93 4.93 2.12 2.12"/><path d="m16.95 16.95 2.12 2.12"/><path d="M2 12h3"/><path d="M19 12h3"/><path d="m4.93 19.07 2.12-2.12"/><path d="m16.95 7.05 2.12-2.12"/></svg>';
      case 'eraser': return '<svg ' + p + '><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>';
      case 'fill': return '<svg ' + p + '><path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z"/><path d="m5 2 5 5"/><path d="M2 13h15"/><path d="M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4Z"/></svg>';
      case 'eyedropper': return '<svg ' + p + '><path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/></svg>';
      case 'upload': return '<svg ' + p + '><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>';
      case 'crop': return '<svg ' + p + '><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/></svg>';
      case 'undo': return '<svg ' + p + '><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>';
      case 'redo': return '<svg ' + p + '><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7"/></svg>';
      case 'layout': return '<svg ' + p + '><rect x="3" y="3" width="18" height="5" rx="1"/><rect x="3" y="13" width="7" height="8" rx="1"/><rect x="14" y="13" width="7" height="8" rx="1"/></svg>';
      case 'grid': return '<svg ' + p + '><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg>';
      case 'save': return '<svg ' + p + '><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>';
      case 'panel': return '<svg ' + p + '><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="15" y1="3" x2="15" y2="21"/></svg>';
      case 'plus': return '<svg ' + p + '><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
      case 'chevron': return '<svg ' + p + '><polyline points="6 9 12 15 18 9"/></svg>';
      default: return '<svg ' + p + '><circle cx="12" cy="12" r="8"/></svg>';
    }
  }

  /* ========================================================================
     Isolated Board Workspace / Embedded Controller Factory
     ======================================================================== */
  function createBoardInstance(container, config) {
    var Core = getCore();
    var Studio = getStudio();
    if (!container || !Core || !Core.Store || !Core.Nodes || !Core.Edges) {
      if (container) {
        container.innerHTML = '<div style="padding:24px;color:var(--text-secondary)">Ядро досок (LaconioBoardsCore) не загружено.</div>';
      }
      return null;
    }

    var cfg = config || {};
    var isEmbedded = !!cfg.embedded;
    var instanceId = 'lbinst_' + (++instanceCounter);
    var markerPrefix = 'lbm_' + instanceCounter;
    var ctx = cfg.ctx || (global.LaconioApp && global.LaconioApp.getContext ? global.LaconioApp.getContext() : {});

    // Ensure persistent store initialized
    Core.Store.init(ctx);

    // Permissions (full by default in workspace mode)
    var perms = Object.assign({
      canDraw: true,
      canEditNodes: true,
      canUploadFiles: true,
      canDeleteOthers: true,
      canExport: true,
      lockBackground: false
    }, cfg.permissions || {});
    if (cfg.readOnly) {
      perms.canDraw = false;
      perms.canEditNodes = false;
      perms.canUploadFiles = false;
    }

    var author = {
      id: cfg.authorId || (ctx.currentUser && ctx.currentUser.id) || 'local',
      name: cfg.authorName || (ctx.currentUser && ctx.currentUser.name) || 'Вы',
      color: cfg.authorColor || '#5f55ee'
    };

    // Active board state
    var board = null;
    var localHistory = { undo: [], redo: [] };
    if (isEmbedded) {
      if (cfg.boardData && (Array.isArray(cfg.boardData.nodes) || Array.isArray(cfg.boardData.strokes))) {
        board = Core.Utils.normalizeBoard(Core.Utils.deepClone(cfg.boardData));
      } else {
        board = Core.Templates.build('blank', ctx, 'Общая доска звонка');
        board.nodes.push(Core.Nodes.createNode('sticky', {
          x: 160, y: 120, w: 260, h: 144,
          data: { title: 'Совместная доска звонка', text: 'Рисуйте поверх, перетаскивайте файлы, добавляйте карточки сотрудников и графики CRM справа!', tag: 'LIVE' }
        }, ctx));
      }
    } else {
      board = Core.Store.getBoard(cfg.boardId || Core.Store.getActiveBoardId());
      if (!board) {
        board = Core.Store.createBoard({ templateId: 'org-hierarchy', name: 'Иерархия команды CRM' }, ctx);
      }
    }

    // Hydrate IndexedDB media asynchronously
    if (Core.MediaDB && typeof Core.MediaDB.hydrateBoardMedia === 'function') {
      Core.MediaDB.hydrateBoardMedia(board).then(function () {
        if (!state.destroyed) renderNodes();
      }).catch(function () {});
    }

    // Sync live CRM charts on mount
    try { Core.Nodes.syncBoardLiveNodes(board, ctx); } catch (_) {}

    var initialCompact = !!cfg.compactMode || (isEmbedded && container.clientWidth > 0 && container.clientWidth < 900);

    var state = {
      destroyed: false,
      tool: cfg.initialTool || (perms.canEditNodes ? 'select' : (perms.canDraw ? 'brush' : 'hand')),
      selectedNodeIds: [],
      selectedEdgeId: null,
      hoveredEdgeId: null,
      inspectorOpen: !initialCompact,
      inspectorTab: 'props', // props | layers | crm
      crmQuery: '',
      openMenu: null,        // boards | layout | save | shapes | null
      gridMode: (board.settings && board.settings.gridVisible === false) ? 'none' : 'dots',
      snapToGrid: board.settings ? board.settings.snapToGrid !== false : true,
      gridSize: (board.settings && board.settings.gridSize) || 20,
      spacePressed: false,
      remoteCursors: Array.isArray(cfg.remoteCursors) ? cfg.remoteCursors.slice() : [],
      // Interaction state
      drag: null,
      connectDraft: null,
      marquee: null,
      inlineEditing: false
    };

    // Build Shell DOM
    var shell = document.createElement('div');
    shell.className = 'lb-shell' + (isEmbedded ? ' is-embedded' : '') + (initialCompact ? ' is-compact' : '');
    shell.setAttribute('data-lb-instance', instanceId);
    shell.setAttribute('tabindex', '0');

    shell.innerHTML = [
      '<header class="lb-topbar">',
      '  <div class="lb-topbar-left">',
      '    <div class="lb-board-switcher lb-menu-anchor">',
      '      <button type="button" class="lb-board-title-btn" data-lb-menu="boards" title="Переключить доску">',
      '        <span class="lb-board-title-text" data-lb-board-name></span>',
      '        ' + iconSvg('chevron', 12),
      '      </button>',
      '      <div class="lb-dropdown lb-hidden" data-lb-dropdown="boards"></div>',
      '    </div>',
      isEmbedded ? '' : '    <button type="button" class="lb-btn" data-lb-act="new-board" title="Создать новую доску">' + iconSvg('plus', 13) + '<span>Новая</span></button>',
      isEmbedded ? '' : '    <button type="button" class="lb-btn" data-lb-act="templates" title="Шаблоны схем и аналитики"><span>Шаблоны</span></button>',
      '    <div class="lb-sep"></div>',
      '    <button type="button" class="lb-btn lb-icon-only" data-lb-act="undo" title="Отменить (Ctrl+Z)">' + iconSvg('undo', 14) + '</button>',
      '    <button type="button" class="lb-btn lb-icon-only" data-lb-act="redo" title="Повторить (Ctrl+Y)">' + iconSvg('redo', 14) + '</button>',
      '    <div class="lb-sep"></div>',
      '    <div class="lb-menu-anchor">',
      '      <button type="button" class="lb-btn" data-lb-menu="layout" title="Авто-раскладка схемы">' + iconSvg('layout', 13) + '<span>Раскладка</span></button>',
      '      <div class="lb-dropdown lb-hidden" data-lb-dropdown="layout">',
      '        <div class="lb-dropdown-head">Авто-раскладка узлов</div>',
      '        <button type="button" class="lb-dropdown-item" data-lb-layout="tree-down"><span class="lb-dropdown-item-main">↓ Дерево сверху вниз</span><span class="lb-dropdown-item-meta">Иерархия</span></button>',
      '        <button type="button" class="lb-dropdown-item" data-lb-layout="tree-right"><span class="lb-dropdown-item-main">→ Горизонтальный поток</span><span class="lb-dropdown-item-meta">Процесс</span></button>',
      '        <button type="button" class="lb-dropdown-item" data-lb-layout="radial"><span class="lb-dropdown-item-main">◎ Радиальная карта</span><span class="lb-dropdown-item-meta">Mindmap</span></button>',
      '        <button type="button" class="lb-dropdown-item" data-lb-layout="grid"><span class="lb-dropdown-item-main">⊞ Ровная сетка</span><span class="lb-dropdown-item-meta">Каталог</span></button>',
      '      </div>',
      '    </div>',
      '    <button type="button" class="lb-btn lb-icon-only" data-lb-act="toggle-grid" title="Сетка: Точки / Линии / Выкл">' + iconSvg('grid', 14) + '</button>',
      '    <button type="button" class="lb-btn" data-lb-act="toggle-snap" title="Привязка к сетке">Магнит</button>',
      '  </div>',
      '  <div class="lb-topbar-right">',
      '    <span class="lb-perm-pill lb-hidden" data-lb-perm-badge></span>',
      isEmbedded ? '    <button type="button" class="lb-btn lb-btn-primary" data-lb-act="save-to-workspace">' + iconSvg('save', 13) + '<span>В Доски</span></button>' : '',
      '    <div class="lb-menu-anchor">',
      '      <button type="button" class="lb-btn' + (isEmbedded ? '' : ' lb-btn-primary') + '" data-lb-menu="save">' + iconSvg('save', 13) + '<span>Экспорт / Версии</span></button>',
      '      <div class="lb-dropdown align-right lb-hidden" data-lb-dropdown="save">',
      '        <div class="lb-dropdown-head">Версии и резервные копии</div>',
      isEmbedded ? '' : '        <button type="button" class="lb-dropdown-item" data-lb-export="snapshot-save"><span class="lb-dropdown-item-main">Сохранить снимок версии</span></button>',
      isEmbedded ? '' : '        <button type="button" class="lb-dropdown-item" data-lb-export="snapshot-list"><span class="lb-dropdown-item-main">История версий...</span></button>',
      isEmbedded ? '' : '        <div class="lb-dropdown-sep"></div>',
      '        <div class="lb-dropdown-head">Экспорт изображения и данных</div>',
      '        <button type="button" class="lb-dropdown-item" data-lb-export="png-2x"><span class="lb-dropdown-item-main">Экспорт PNG (2x HD)</span><span class="lb-dropdown-item-meta">.png</span></button>',
      '        <button type="button" class="lb-dropdown-item" data-lb-export="png-transparent"><span class="lb-dropdown-item-main">Экспорт PNG (прозрачный фон)</span><span class="lb-dropdown-item-meta">.png</span></button>',
      '        <button type="button" class="lb-dropdown-item" data-lb-export="svg"><span class="lb-dropdown-item-main">Векторный SVG</span><span class="lb-dropdown-item-meta">.svg</span></button>',
      '        <button type="button" class="lb-dropdown-item" data-lb-export="json"><span class="lb-dropdown-item-main">Резервная копия JSON</span><span class="lb-dropdown-item-meta">.json</span></button>',
      '        <div class="lb-dropdown-sep"></div>',
      '        <button type="button" class="lb-dropdown-item" data-lb-export="send-chat"><span class="lb-dropdown-item-main">Отправить снимок в чат CRM</span></button>',
      '        <button type="button" class="lb-dropdown-item" data-lb-export="import-json"><span class="lb-dropdown-item-main">Импортировать .json доску...</span></button>',
      '      </div>',
      '    </div>',
      '    <button type="button" class="lb-btn lb-icon-only" data-lb-act="toggle-inspector" title="Свойства, Слои и CRM">' + iconSvg('panel', 14) + '</button>',
      '  </div>',
      '</header>',
      '<div class="lb-body">',
      '  <div class="lb-stage-wrap grid-dots" data-lb-stage>',
      '    <div class="lb-world" data-lb-world>',
      '      <svg class="lb-edges-svg" data-lb-edges-svg viewBox="-5000 -5000 10000 10000"></svg>',
      '      <div class="lb-nodes-layer" data-lb-nodes></div>',
      '      <div class="lb-edge-labels-layer" data-lb-edge-labels></div>',
      '      <div class="lb-guides-layer" data-lb-guides></div>',
      '      <div class="lb-cursors-layer" data-lb-cursors></div>',
      '    </div>',
      '    <canvas class="lb-paint-canvas" data-lb-paint></canvas>',
      '    <div class="lb-marquee lb-hidden" data-lb-marquee></div>',
      '    <aside class="lb-dock" data-lb-dock aria-label="Инструменты доски">',
      dockBtn('select', 'select', 'Выбор (V)', 'V'),
      dockBtn('hand', 'hand', 'Рука / Панорама (H)', 'H'),
      dockBtn('connect', 'connect', 'Создать связь (C)', 'C'),
      '      <div class="lb-dock-sep"></div>',
      dockBtn('crm-drawer', 'crm', 'Добавить CRM-элемент (Сотрудник, График, Задача)', ''),
      dockBtn('shape-add', 'shape', 'Добавить фигуру', 'R'),
      dockBtn('sticky-add', 'sticky', 'Добавить стикер (N)', 'N'),
      dockBtn('text-add', 'text', 'Добавить текст (T)', 'T'),
      dockBtn('frame-add', 'frame', 'Добавить фрейм / секцию (F)', 'F'),
      '      <div class="lb-dock-sep"></div>',
      dockBtn('brush', 'brush', 'Кисть (B)', 'B'),
      dockBtn('highlighter', 'highlighter', 'Маркер (M)', 'M'),
      dockBtn('pencil', 'pencil', 'Карандаш (P)', 'P'),
      dockBtn('laser', 'laser', 'Лазерная указка (L)', 'L'),
      dockBtn('eraser', 'eraser', 'Ластик (E)', 'E'),
      dockBtn('fill', 'fill', 'Заливка фигуры / узла (G)', 'G'),
      dockBtn('eyedropper', 'eyedropper', 'Пипетка (I)', 'I'),
      '      <div class="lb-dock-sep"></div>',
      dockBtn('upload-file', 'upload', 'Загрузить файл / картинку', ''),
      dockBtn('crop-image', 'crop', 'Фотостудия: Обрезка и Лассо-вырезка', ''),
      '    </aside>',
      '    <div class="lb-paint-bar lb-hidden" data-lb-paint-bar></div>',
      '    <div class="lb-shortcut-hint">Колесо — зум • Пробел+драг — панорама • Двойной клик — правка • Ctrl+V — вставка файлов</div>',
      '    <div class="lb-bottom-right">',
      '      <div class="lb-minimap" data-lb-minimap title="Нажмите для перехода"><canvas width="176" height="112"></canvas></div>',
      '      <div class="lb-zoombar">',
      '        <button type="button" class="lb-zoom-btn" data-lb-zoom="fit" title="Вместить всю схему">Fit</button>',
      '        <button type="button" class="lb-zoom-btn" data-lb-zoom="50">50%</button>',
      '        <button type="button" class="lb-zoom-btn" data-lb-zoom="100">100%</button>',
      '        <button type="button" class="lb-zoom-btn" data-lb-zoom="out" title="Отдалить">−</button>',
      '        <span class="lb-mono" style="padding:0 5px;font-size:11px;min-width:42px;text-align:center" data-lb-zoom-val>100%</span>',
      '        <button type="button" class="lb-zoom-btn" data-lb-zoom="in" title="Приблизить">+</button>',
      '      </div>',
      '    </div>',
      '  </div>',
      '  <aside class="lb-inspector' + (state.inspectorOpen ? '' : ' is-collapsed') + '" data-lb-inspector>',
      '    <div class="lb-inspector-tabs">',
      '      <button type="button" class="lb-insp-tab active" data-lb-itab="props">Свойства</button>',
      '      <button type="button" class="lb-insp-tab" data-lb-itab="layers">Слои</button>',
      '      <button type="button" class="lb-insp-tab" data-lb-itab="crm">CRM-элементы</button>',
      '    </div>',
      '    <div class="lb-inspector-body" data-lb-inspector-body></div>',
      '  </aside>',
      '</div>',
      '<input type="file" multiple class="lb-hidden" data-lb-file-input />',
      '<input type="file" accept=".json,application/json" class="lb-hidden" data-lb-json-input />'
    ].join('\n');

    container.innerHTML = '';
    container.appendChild(shell);

    function dockBtn(id, icon, title, kbd) {
      return '<button type="button" class="lb-tool-btn" data-lb-tool="' + id + '" title="' + esc(title) + '">' +
        iconSvg(icon, 15) + (kbd ? '<span class="lb-tool-kbd">' + kbd + '</span>' : '') +
      '</button>';
    }

    // Element refs
    var stageEl = shell.querySelector('[data-lb-stage]');
    var worldEl = shell.querySelector('[data-lb-world]');
    var edgesSvg = shell.querySelector('[data-lb-edges-svg]');
    var nodesLayer = shell.querySelector('[data-lb-nodes]');
    var edgeLabelsLayer = shell.querySelector('[data-lb-edge-labels]');
    var guidesLayer = shell.querySelector('[data-lb-guides]');
    var cursorsLayer = shell.querySelector('[data-lb-cursors]');
    var paintCanvas = shell.querySelector('[data-lb-paint]');
    var paintBarEl = shell.querySelector('[data-lb-paint-bar]');
    var marqueeEl = shell.querySelector('[data-lb-marquee]');
    var minimapEl = shell.querySelector('[data-lb-minimap]');
    var minimapCanvas = minimapEl.querySelector('canvas');
    var zoomValEl = shell.querySelector('[data-lb-zoom-val]');
    var boardNameEl = shell.querySelector('[data-lb-board-name]');
    var inspectorEl = shell.querySelector('[data-lb-inspector]');
    var inspectorBodyEl = shell.querySelector('[data-lb-inspector-body]');
    var fileInputEl = shell.querySelector('[data-lb-file-input]');
    var jsonInputEl = shell.querySelector('[data-lb-json-input]');
    var permBadgeEl = shell.querySelector('[data-lb-perm-badge]');

    // ======================================================================
    // Persistence & History Helpers
    // ======================================================================
    var persistTimer = 0;

    function pushUndo(label) {
      if (isEmbedded) {
        localHistory.undo.push({
          label: label || '',
          nodes: Core.Utils.deepClone(board.nodes || []),
          edges: Core.Utils.deepClone(board.edges || []),
          strokes: Core.Utils.deepClone(board.strokes || [])
        });
        if (localHistory.undo.length > 60) localHistory.undo.shift();
        localHistory.redo = [];
      } else {
        Core.Store.pushHistory(board, label || '');
      }
      updateTopbarControls();
    }

    function performUndo() {
      if (!perms.canEditNodes && !perms.canDraw) return;
      if (isEmbedded) {
        if (!localHistory.undo.length) return;
        localHistory.redo.push({
          nodes: Core.Utils.deepClone(board.nodes || []),
          edges: Core.Utils.deepClone(board.edges || []),
          strokes: Core.Utils.deepClone(board.strokes || [])
        });
        var prev = localHistory.undo.pop();
        board.nodes = prev.nodes;
        board.edges = prev.edges;
        board.strokes = prev.strokes;
      } else {
        var res = Core.Store.undo(board.id);
        if (!res) return;
        board = res;
      }
      state.selectedNodeIds = [];
      state.selectedEdgeId = null;
      notifyBoardChange();
      renderAll();
    }

    function performRedo() {
      if (!perms.canEditNodes && !perms.canDraw) return;
      if (isEmbedded) {
        if (!localHistory.redo.length) return;
        localHistory.undo.push({
          nodes: Core.Utils.deepClone(board.nodes || []),
          edges: Core.Utils.deepClone(board.edges || []),
          strokes: Core.Utils.deepClone(board.strokes || [])
        });
        var next = localHistory.redo.pop();
        board.nodes = next.nodes;
        board.edges = next.edges;
        board.strokes = next.strokes;
      } else {
        var res = Core.Store.redo(board.id);
        if (!res) return;
        board = res;
      }
      notifyBoardChange();
      renderAll();
    }

    function schedulePersist() {
      if (persistTimer) clearTimeout(persistTimer);
      persistTimer = setTimeout(function () {
        persistTimer = 0;
        if (state.destroyed) return;
        board.updatedAt = new Date().toISOString();
        if (!isEmbedded) {
          Core.Store.saveBoard(board);
        }
        if (typeof cfg.onBoardChange === 'function') {
          try { cfg.onBoardChange(Core.Utils.deepClone(board)); } catch (_) {}
        }
      }, 160);
    }

    function notifyBoardChange() {
      schedulePersist();
    }

    // ======================================================================
    // Paint Engine Setup (boards-studio.js)
    // ======================================================================
    var paintEngine = Studio ? Studio.createPaintEngine({
      getViewport: function () { return board.viewport || { x: 0, y: 0, zoom: 1 }; },
      getStrokes: function () { return board.strokes || []; },
      canDraw: function () { return !!perms.canDraw; },
      canDeleteOthers: function () { return !!perms.canDeleteOthers; },
      getAuthor: function () { return author; },
      onStrokeAdd: function (stroke) {
        pushUndo('Рисование');
        if (!Array.isArray(board.strokes)) board.strokes = [];
        board.strokes.push(stroke);
        notifyBoardChange();
        renderMinimap();
      },
      onStrokesRemove: function (ids) {
        if (!ids || !ids.length) return;
        pushUndo('Стирание штрихов');
        board.strokes = (board.strokes || []).filter(function (s) {
          return ids.indexOf(s.id) === -1;
        });
        notifyBoardChange();
        renderMinimap();
      },
      onColorPick: function (hex) {
        showToast('Цвет выбран: ' + hex, 'info');
        renderPaintBar();
      },
      onFillAt: function (worldPt, color) {
        if (!perms.canEditNodes) {
          showToast('Нет прав на изменение объектов схемы', 'warning');
          return;
        }
        var hit = findTopNodeAtWorld(worldPt.x, worldPt.y);
        if (!hit || hit.locked) return;
        pushUndo('Заливка');
        hit.style = hit.style || {};
        if (hit.type === 'shape' || hit.type === 'sticky') {
          hit.style.fill = color;
        } else {
          hit.style.accentColor = color;
          if (hit.type === 'frame') hit.style.fill = hexToSoftRgba(color, 0.08);
        }
        notifyBoardChange();
        renderNodes();
        renderInspector();
        renderMinimap();
      }
    }) : null;

    if (paintEngine) paintEngine.attach(paintCanvas);

    function hexToSoftRgba(hex, alpha) {
      var m = String(hex || '').replace('#', '');
      if (m.length === 3) m = m[0] + m[0] + m[1] + m[1] + m[2] + m[2];
      var num = parseInt(m, 16);
      if (isNaN(num)) return 'rgba(95,85,238,' + alpha + ')';
      return 'rgba(' + ((num >> 16) & 255) + ',' + ((num >> 8) & 255) + ',' + (num & 255) + ',' + alpha + ')';
    }

    // ======================================================================
    // Viewport & Coordinate Helpers
    // ======================================================================
    function getStageRect() {
      return stageEl.getBoundingClientRect();
    }

    function clientToWorld(clientX, clientY) {
      var rect = getStageRect();
      var vp = board.viewport || { x: 0, y: 0, zoom: 1 };
      var z = vp.zoom || 1;
      return {
        x: (clientX - rect.left - vp.x) / z,
        y: (clientY - rect.top - vp.y) / z
      };
    }

    function getViewportCenterWorld() {
      var rect = getStageRect();
      return clientToWorld(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }

    function applyViewportTransform() {
      var vp = board.viewport || { x: 80, y: 60, zoom: 1 };
      worldEl.style.transform = 'translate(' + vp.x.toFixed(1) + 'px, ' + vp.y.toFixed(1) + 'px) scale(' + vp.zoom + ')';
      var gs = Math.max(8, Math.round(state.gridSize * vp.zoom));
      stageEl.style.backgroundSize = gs + 'px ' + gs + 'px';
      stageEl.style.backgroundPosition = (vp.x % gs).toFixed(1) + 'px ' + (vp.y % gs).toFixed(1) + 'px';
      if (zoomValEl) zoomValEl.textContent = Math.round(vp.zoom * 100) + '%';
      if (paintEngine) paintEngine.render();
      renderMinimap();
    }

    function setZoom(nextZoom, pivotClientX, pivotClientY) {
      var vp = board.viewport || (board.viewport = { x: 80, y: 60, zoom: 1 });
      var oldZ = vp.zoom || 1;
      var newZ = clamp(nextZoom, 0.18, 3.2);
      var rect = getStageRect();
      var px = pivotClientX != null ? (pivotClientX - rect.left) : rect.width / 2;
      var py = pivotClientY != null ? (pivotClientY - rect.top) : rect.height / 2;
      var wx = (px - vp.x) / oldZ;
      var wy = (py - vp.y) / oldZ;
      vp.zoom = newZ;
      vp.x = px - wx * newZ;
      vp.y = py - wy * newZ;
      applyViewportTransform();
      schedulePersist();
    }

    function fitToContent() {
      var rect = getStageRect();
      if (!rect.width || !rect.height) return;
      var visible = (board.nodes || []).filter(function (n) { return !n.hidden; });
      if (!visible.length) {
        board.viewport = { x: 80, y: 60, zoom: 1 };
      } else {
        board.viewport = Core.Geometry.fitViewportToNodes(visible, rect.width, rect.height, 70, 1.15);
      }
      applyViewportTransform();
      schedulePersist();
    }

    function findNode(id) {
      return (board.nodes || []).find(function (n) { return n.id === id; }) || null;
    }

    function findEdge(id) {
      return (board.edges || []).find(function (e) { return e.id === id; }) || null;
    }

    function findTopNodeAtWorld(wx, wy) {
      var sorted = (board.nodes || []).filter(function (n) { return !n.hidden; }).slice().sort(function (a, b) {
        return (b.zIndex || 0) - (a.zIndex || 0);
      });
      for (var i = 0; i < sorted.length; i++) {
        var r = Core.Geometry.getNodeRect(sorted[i]);
        if (wx >= r.x && wx <= r.x + r.w && wy >= r.y && wy <= r.y + r.h) {
          return sorted[i];
        }
      }
      return null;
    }

    function getMaxZIndex() {
      var maxZ = 1;
      (board.nodes || []).forEach(function (n) {
        if (n.type !== 'frame' && (n.zIndex || 0) > maxZ) maxZ = n.zIndex || 0;
      });
      return maxZ;
    }

    // ======================================================================
    // Rendering: Nodes, Edges, Labels, Cursors, Minimap, Paint Bar, Inspector
    // ======================================================================
    function updateTopbarControls() {
      if (boardNameEl) boardNameEl.textContent = board.name || 'Без названия';
      var undoBtn = shell.querySelector('[data-lb-act="undo"]');
      var redoBtn = shell.querySelector('[data-lb-act="redo"]');
      var canU = isEmbedded ? localHistory.undo.length > 0 : Core.Store.canUndo(board.id);
      var canR = isEmbedded ? localHistory.redo.length > 0 : Core.Store.canRedo(board.id);
      if (undoBtn) undoBtn.disabled = !canU || (!perms.canEditNodes && !perms.canDraw);
      if (redoBtn) redoBtn.disabled = !canR || (!perms.canEditNodes && !perms.canDraw);

      var snapBtn = shell.querySelector('[data-lb-act="toggle-snap"]');
      if (snapBtn) snapBtn.classList.toggle('active', !!state.snapToGrid);

      var gridBtn = shell.querySelector('[data-lb-act="toggle-grid"]');
      if (gridBtn) gridBtn.classList.toggle('active', state.gridMode !== 'none');

      stageEl.classList.toggle('grid-dots', state.gridMode === 'dots');
      stageEl.classList.toggle('grid-lines', state.gridMode === 'lines');

      // Permissions badge
      if (permBadgeEl) {
        if (!perms.canDraw && !perms.canEditNodes) {
          permBadgeEl.textContent = 'Только просмотр';
          permBadgeEl.className = 'lb-perm-pill is-readonly';
        } else if (perms.canDraw && (!perms.canEditNodes || perms.lockBackground)) {
          permBadgeEl.textContent = 'Только рисование';
          permBadgeEl.className = 'lb-perm-pill';
        } else {
          permBadgeEl.className = 'lb-perm-pill lb-hidden';
        }
      }

      // Dock tool active + disabled states
      shell.querySelectorAll('[data-lb-tool]').forEach(function (btn) {
        var t = btn.getAttribute('data-lb-tool');
        btn.classList.toggle('active', t === state.tool);
        if (t === 'brush' || t === 'highlighter' || t === 'pencil' || t === 'laser' || t === 'eraser') {
          btn.disabled = !perms.canDraw;
        } else if (t === 'upload-file') {
          btn.disabled = !perms.canUploadFiles || !perms.canEditNodes;
        } else if (t === 'connect' || t === 'shape-add' || t === 'sticky-add' || t === 'text-add' || t === 'frame-add' || t === 'crm-drawer' || t === 'fill' || t === 'crop-image') {
          btn.disabled = !perms.canEditNodes || !!perms.lockBackground;
        }
      });

      var isPaint = isPaintTool(state.tool);
      paintCanvas.classList.toggle('is-active', isPaint && !state.spacePressed);
      stageEl.classList.toggle('tool-hand', state.tool === 'hand' || state.spacePressed);
      stageEl.classList.toggle('tool-paint', isPaint && !state.spacePressed);
      stageEl.classList.toggle('tool-connect', state.tool === 'connect' && !state.spacePressed);
      renderPaintBar();
    }

    function renderPaintBar() {
      if (!paintBarEl || !paintEngine) return;
      var active = isPaintTool(state.tool);
      paintBarEl.classList.toggle('lb-hidden', !active);
      if (!active) return;
      var s = paintEngine.getSettings();
      var palette = (Studio && Studio.SWATCH_PALETTE) || ['#1f2328', '#5f55ee', '#2563eb', '#16a34a', '#f59e0b', '#dc2626', '#ec4899'];
      paintBarEl.innerHTML = [
        '<div class="lb-swatch-strip">',
        palette.slice(0, 10).map(function (c) {
          return '<button type="button" class="lb-swatch' + (s.color.toLowerCase() === c.toLowerCase() ? ' active' : '') + '" data-paint-color="' + c + '" style="background:' + c + '" title="' + c + '"></button>';
        }).join(''),
        '  <input type="color" class="lb-color-input" data-paint-custom-color value="' + esc(s.color) + '" title="Свой цвет" />',
        '</div>',
        '<div class="lb-sep"></div>',
        '<label class="lb-paint-slider-wrap">Толщина <input type="range" min="1" max="40" value="' + s.width + '" data-paint-width /><span class="lb-mono">' + s.width + 'px</span></label>',
        '<label class="lb-paint-slider-wrap">Прозр. <input type="range" min="10" max="100" value="' + Math.round(s.opacity * 100) + '" data-paint-opacity /><span class="lb-mono">' + Math.round(s.opacity * 100) + '%</span></label>',
        '<label class="lb-check-item" style="font-size:11px"><input type="checkbox" data-paint-smooth' + (s.smoothing ? ' checked' : '') + ' /> Сглаж.</label>',
        '<button type="button" class="lb-btn" data-paint-clear-own title="Очистить штрихи">Очистить</button>'
      ].join('');
    }

    function renderNodes() {
      var list = (board.nodes || []).slice().sort(function (a, b) {
        var za = a.type === 'frame' ? -1000 + (a.zIndex || 0) : (a.zIndex || 0);
        var zb = b.type === 'frame' ? -1000 + (b.zIndex || 0) : (b.zIndex || 0);
        return za - zb;
      });
      var html = [];
      var canEdit = perms.canEditNodes && !perms.lockBackground;
      for (var i = 0; i < list.length; i++) {
        var n = list[i];
        if (!n || n.hidden) continue;
        var isSel = state.selectedNodeIds.indexOf(n.id) !== -1;
        var isLocked = !!n.locked || !canEdit;
        var r = Core.Geometry.getNodeRect(n);
        var rot = Number(n.rotation) || 0;
        var op = n.style && n.style.opacity != null ? clamp(n.style.opacity, 0.1, 1) : 1;
        var accent = (n.style && n.style.accentColor) || '#5f55ee';
        var cls = 'lb-node' +
          (n.type === 'frame' ? ' is-frame' : '') +
          (isSel ? ' is-selected' : '') +
          (isLocked ? ' is-locked' : '');

        var portsHtml = canEdit ? (
          '<span class="lb-port" data-port="n"></span>' +
          '<span class="lb-port" data-port="s"></span>' +
          '<span class="lb-port" data-port="e"></span>' +
          '<span class="lb-port" data-port="w"></span>' +
          '<span class="lb-port" data-port="ne"></span>' +
          '<span class="lb-port" data-port="nw"></span>' +
          '<span class="lb-port" data-port="se"></span>' +
          '<span class="lb-port" data-port="sw"></span>'
        ) : '';

        var handlesHtml = (!isLocked && isSel) ? (
          '<span class="lb-handle" data-h="nw"></span>' +
          '<span class="lb-handle" data-h="n"></span>' +
          '<span class="lb-handle" data-h="ne"></span>' +
          '<span class="lb-handle" data-h="e"></span>' +
          '<span class="lb-handle" data-h="se"></span>' +
          '<span class="lb-handle" data-h="s"></span>' +
          '<span class="lb-handle" data-h="sw"></span>' +
          '<span class="lb-handle" data-h="w"></span>' +
          '<span class="lb-rotate-handle" data-rotate-handle title="Повернуть">↻</span>'
        ) : '';

        html.push(
          '<div class="' + cls + '" data-node-id="' + esc(n.id) + '" data-node-type="' + esc(n.type) + '" data-accent="' + esc(accent) + '" ' +
            'style="width:' + r.w + 'px;height:' + r.h + 'px;opacity:' + op + ';z-index:' + (n.type === 'frame' ? 1 : (n.zIndex || 2) + 2) + ';transform:translate(' + r.x + 'px,' + r.y + 'px)' + (rot ? ' rotate(' + rot + 'deg)' : '') + ';">' +
            '<div class="lb-node-inner">' + Core.Nodes.renderNodeInnerHtml(n, ctx) + '</div>' +
            portsHtml +
            handlesHtml +
          '</div>'
        );
      }
      nodesLayer.innerHTML = html.join('');
    }

    function renderEdges() {
      var edges = board.edges || [];
      var nodeMap = {};
      (board.nodes || []).forEach(function (n) {
        if (n && !n.hidden) nodeMap[n.id] = n;
      });
      var defs = Core.Edges.renderSvgDefs(edges, markerPrefix);
      var svgGroups = [];
      var labelsHtml = [];
      var readOnlyEdges = !perms.canEditNodes || !!perms.lockBackground;

      for (var i = 0; i < edges.length; i++) {
        var e = edges[i];
        if (!e) continue;
        var fromNode = nodeMap[e.from];
        var toNode = nodeMap[e.to];
        if (!fromNode || !toNode) continue;
        var isSel = state.selectedEdgeId === e.id;
        var isHov = state.hoveredEdgeId === e.id;
        var geom = Core.Edges.computeEdgeGeometry(e, fromNode, toNode);
        if (!geom) continue;
        svgGroups.push(Core.Edges.renderEdgeSvgGroup(e, fromNode, toNode, {
          geom: geom,
          selected: isSel,
          hovered: isHov,
          readOnly: readOnlyEdges,
          markerPrefix: markerPrefix
        }));
        var lbl = Core.Edges.renderEdgeLabelHtml(e, geom, {
          selected: isSel,
          hovered: isHov
        });
        if (lbl) labelsHtml.push(lbl);
      }

      // Live connection draft arrow
      if (state.connectDraft) {
        var cd = state.connectDraft;
        var draftMarker = Core.Edges.getMarkerId('arrow', '#7b68ee', false, markerPrefix);
        svgGroups.push(
          '<path d="M ' + cd.x1 + ' ' + cd.y1 + ' L ' + cd.x2 + ' ' + cd.y2 + '" fill="none" stroke="#7b68ee" stroke-width="2.2" stroke-dasharray="6 4"' +
          (draftMarker ? ' marker-end="url(#' + draftMarker + ')"' : '') + ' />'
        );
      }

      edgesSvg.innerHTML = defs + svgGroups.join('');
      edgeLabelsLayer.innerHTML = labelsHtml.join('');
    }

    function renderGuides(guides) {
      if (!guides || !guides.length) {
        guidesLayer.innerHTML = '';
        return;
      }
      guidesLayer.innerHTML = guides.map(function (g) {
        if (g.type === 'v') {
          return '<div class="lb-guide-line is-v" style="left:' + g.x + 'px;top:' + g.y1 + 'px;height:' + Math.max(20, g.y2 - g.y1) + 'px"></div>';
        }
        return '<div class="lb-guide-line is-h" style="top:' + g.y + 'px;left:' + g.x1 + 'px;width:' + Math.max(20, g.x2 - g.x1) + 'px"></div>';
      }).join('');
    }

    function renderRemoteCursors() {
      if (!state.remoteCursors || !state.remoteCursors.length) {
        cursorsLayer.innerHTML = '';
        return;
      }
      cursorsLayer.innerHTML = state.remoteCursors.map(function (c) {
        var col = c.color || '#7b68ee';
        var x = Number(c.x) || 0;
        var y = Number(c.y) || 0;
        return '<div class="lb-remote-cursor" style="transform:translate(' + x + 'px,' + y + 'px)">' +
          '<svg width="16" height="16" viewBox="0 0 18 18" fill="' + esc(col) + '" stroke="#ffffff" stroke-width="1.4"><path d="M2 2l13 5-5.5 2L7.5 14.5 2 2z"/></svg>' +
          '<div class="lb-remote-cursor-tag" style="background:' + esc(col) + '">' + esc(c.name || 'Участник') + '</div>' +
        '</div>';
      }).join('');
    }

    function renderMinimap() {
      if (!minimapCanvas) return;
      var mctx = minimapCanvas.getContext('2d');
      var mw = minimapCanvas.width;
      var mh = minimapCanvas.height;
      mctx.clearRect(0, 0, mw, mh);

      var visible = (board.nodes || []).filter(function (n) { return !n.hidden; });
      var bounds = visible.length
        ? Core.Geometry.getBounds(visible, 120)
        : { minX: 0, minY: 0, maxX: 1200, maxY: 760, width: 1200, height: 760 };
      var bw = Math.max(400, bounds.width || (bounds.maxX - bounds.minX));
      var bh = Math.max(300, bounds.height || (bounds.maxY - bounds.minY));
      var sc = Math.min((mw - 12) / bw, (mh - 12) / bh);
      var ox = (mw - bw * sc) / 2 - bounds.minX * sc;
      var oy = (mh - bh * sc) / 2 - bounds.minY * sc;

      // Save transform for click navigation
      minimapCanvas._mapTransform = { sc: sc, ox: ox, oy: oy };

      // Nodes
      visible.forEach(function (n) {
        var r = Core.Geometry.getNodeRect(n);
        mctx.fillStyle = n.type === 'frame'
          ? 'rgba(123, 104, 238, 0.16)'
          : ((n.style && n.style.accentColor) || '#5f55ee');
        mctx.fillRect(ox + r.x * sc, oy + r.y * sc, Math.max(3, r.w * sc), Math.max(2.5, r.h * sc));
      });

      // Current viewport box
      var rect = getStageRect();
      var vp = board.viewport || { x: 0, y: 0, zoom: 1 };
      var vx = -vp.x / vp.zoom;
      var vy = -vp.y / vp.zoom;
      var vw = rect.width / vp.zoom;
      var vh = rect.height / vp.zoom;
      mctx.strokeStyle = '#5f55ee';
      mctx.fillStyle = 'rgba(95, 85, 238, 0.12)';
      mctx.lineWidth = 1.5;
      mctx.fillRect(ox + vx * sc, oy + vy * sc, vw * sc, vh * sc);
      mctx.strokeRect(ox + vx * sc, oy + vy * sc, vw * sc, vh * sc);
    }

    function renderInspector() {
      shell.querySelectorAll('[data-lb-itab]').forEach(function (t) {
        t.classList.toggle('active', t.getAttribute('data-lb-itab') === state.inspectorTab);
      });
      inspectorEl.classList.toggle('is-collapsed', !state.inspectorOpen);
      if (!state.inspectorOpen) return;

      if (state.inspectorTab === 'layers') {
        renderInspectorLayers();
      } else if (state.inspectorTab === 'crm') {
        renderInspectorCrmCatalog();
      } else {
        renderInspectorProps();
      }
    }

    function renderInspectorProps() {
      var canEdit = perms.canEditNodes && !perms.lockBackground;

      // 1. Edge selected
      if (state.selectedEdgeId) {
        var edge = findEdge(state.selectedEdgeId);
        if (edge) {
          var presets = Object.keys(Core.Edges.RELATION_PRESETS).map(function (k) {
            return Core.Edges.RELATION_PRESETS[k];
          });
          inspectorBodyEl.innerHTML = [
            '<div class="lb-prop-section">',
            '  <div class="lb-prop-title"><span>Связь / Пресет</span><button type="button" class="lb-mini-btn" data-insp-del-edge style="color:var(--cu-red)">Удалить</button></div>',
            '  <div class="lb-seg-grid">',
            presets.map(function (pr) {
              return '<button type="button" class="lb-seg-btn' + (edge.relationPreset === pr.id ? ' active' : '') + '" data-edge-preset="' + pr.id + '">' + esc(pr.label) + '</button>';
            }).join(''),
            '  </div>',
            '</div>',
            '<div class="lb-prop-section">',
            '  <div class="lb-prop-title"><span>Подпись и режим показа</span></div>',
            '  <label class="lb-field-label">Подпись связи<input type="text" class="lb-input" data-edge-field="label" value="' + esc(edge.label || '') + '" placeholder="Например: Управляет / Поток KPI" /></label>',
            '  <label class="lb-field-label">Бейдж<input type="text" class="lb-input" data-edge-field="badge" value="' + esc(edge.badge || '') + '" placeholder="Иерархия, API..." /></label>',
            '  <label class="lb-field-label">Заметка (при наведении)<textarea class="lb-textarea" data-edge-field="note" placeholder="Дополнительные детали связи...">' + esc(edge.note || '') + '</textarea></label>',
            '  <label class="lb-field-label">Показ подписи',
            '    <select class="lb-select" data-edge-field="labelMode">',
            Core.Edges.LABEL_MODES.map(function (lm) {
              return '<option value="' + lm.id + '"' + ((edge.labelMode || 'hover') === lm.id ? ' selected' : '') + '>' + esc(lm.label) + '</option>';
            }).join(''),
            '    </select>',
            '  </label>',
            '  <label class="lb-field-label">Позиция подписи (' + Math.round((edge.labelPos != null ? edge.labelPos : 0.5) * 100) + '%)<input type="range" min="15" max="85" value="' + Math.round((edge.labelPos != null ? edge.labelPos : 0.5) * 100) + '" data-edge-range="labelPos" /></label>',
            '</div>',
            '<div class="lb-prop-section">',
            '  <div class="lb-prop-title"><span>Маршрут и стиль линии</span></div>',
            '  <div class="lb-seg-grid">',
            Core.Edges.ROUTING_MODES.map(function (rm) {
              return '<button type="button" class="lb-seg-btn' + ((edge.routing || 'bezier') === rm.id ? ' active' : '') + '" data-edge-prop="routing" data-val="' + rm.id + '">' + esc(rm.label) + '</button>';
            }).join(''),
            '  </div>',
            '  <label class="lb-field-label">Стиль линии<select class="lb-select" data-edge-field="lineStyle">' +
            Core.Edges.LINE_STYLES.map(function (ls) {
              return '<option value="' + ls.id + '"' + ((edge.lineStyle || 'solid') === ls.id ? ' selected' : '') + '>' + esc(ls.label) + '</option>';
            }).join('') + '</select></label>',
            '  <div class="lb-grid-2">',
            '    <label class="lb-field-label">Начало<select class="lb-select" data-edge-field="startMarker">' +
            Core.Edges.MARKERS.map(function (m) {
              return '<option value="' + m.id + '"' + ((edge.startMarker || 'none') === m.id ? ' selected' : '') + '>' + esc(m.label) + '</option>';
            }).join('') + '</select></label>',
            '    <label class="lb-field-label">Конец<select class="lb-select" data-edge-field="endMarker">' +
            Core.Edges.MARKERS.map(function (m) {
              return '<option value="' + m.id + '"' + ((edge.endMarker || 'arrow') === m.id ? ' selected' : '') + '>' + esc(m.label) + '</option>';
            }).join('') + '</select></label>',
            '  </div>',
            '  <div class="lb-grid-2">',
            '    <label class="lb-field-label">Цвет<input type="color" class="lb-color-input" style="width:100%;height:28px" data-edge-field="color" value="' + esc(edge.color || '#7b68ee') + '" /></label>',
            '    <label class="lb-field-label">Толщина (' + (edge.strokeWidth || 2) + 'px)<input type="range" min="1" max="8" step="0.5" value="' + (edge.strokeWidth || 2) + '" data-edge-range="strokeWidth" /></label>',
            '  </div>',
            '  <button type="button" class="lb-btn" data-edge-reset-wp style="width:100%">Сбросить ручные изгибы (' + ((edge.waypoints && edge.waypoints.length) || 0) + ')</button>',
            '</div>'
          ].join('');
          return;
        }
      }

      // 2. Multi-selection (>1 node)
      if (state.selectedNodeIds.length > 1) {
        inspectorBodyEl.innerHTML = [
          '<div class="lb-prop-section">',
          '  <div class="lb-prop-title"><span>Выбрано объектов: ' + state.selectedNodeIds.length + '</span></div>',
          '  <div class="lb-seg-grid cols-3">',
          '    <button type="button" class="lb-seg-btn" data-align="left">По левому</button>',
          '    <button type="button" class="lb-seg-btn" data-align="center">По центру</button>',
          '    <button type="button" class="lb-seg-btn" data-align="right">По правому</button>',
          '    <button type="button" class="lb-seg-btn" data-align="top">По верху</button>',
          '    <button type="button" class="lb-seg-btn" data-align="middle">По середин.</button>',
          '    <button type="button" class="lb-seg-btn" data-align="bottom">По низу</button>',
          '  </div>',
          '  <div class="lb-grid-2">',
          '    <button type="button" class="lb-btn" data-align="distribute-h">Распред. H</button>',
          '    <button type="button" class="lb-btn" data-align="distribute-v">Распред. V</button>',
          '  </div>',
          '  <button type="button" class="lb-btn" data-insp-group-frame style="width:100%">Обернуть в секцию / фрейм</button>',
          '  <button type="button" class="lb-btn" data-insp-del-nodes style="width:100%;color:var(--cu-red)">Удалить выбранные</button>',
          '</div>'
        ].join('');
        return;
      }

      // 3. Single node selected
      if (state.selectedNodeIds.length === 1) {
        var node = findNode(state.selectedNodeIds[0]);
        if (node) {
          inspectorBodyEl.innerHTML = buildSingleNodeInspectorHtml(node, canEdit);
          return;
        }
      }

      // 4. Empty selection -> Board overview
      inspectorBodyEl.innerHTML = [
        '<div class="lb-prop-section">',
        '  <div class="lb-prop-title"><span>Параметры доски</span></div>',
        '  <label class="lb-field-label">Название доски<input type="text" class="lb-input" data-board-name-input value="' + esc(board.name || '') + '"' + (canEdit ? '' : ' disabled') + ' /></label>',
        '  <div class="lb-grid-2">',
        '    <div class="lb-kpi-mini"><span class="lb-kpi-mini-lbl">Узлов</span><strong class="lb-kpi-mini-val">' + (board.nodes || []).length + '</strong></div>',
        '    <div class="lb-kpi-mini"><span class="lb-kpi-mini-lbl">Связей</span><strong class="lb-kpi-mini-val">' + (board.edges || []).length + '</strong></div>',
        '  </div>',
        '  <div class="lb-grid-2">',
        '    <div class="lb-kpi-mini"><span class="lb-kpi-mini-lbl">Штрихов</span><strong class="lb-kpi-mini-val">' + (board.strokes || []).length + '</strong></div>',
        '    <div class="lb-kpi-mini"><span class="lb-kpi-mini-lbl">Масштаб</span><strong class="lb-kpi-mini-val">' + Math.round(((board.viewport && board.viewport.zoom) || 1) * 100) + '%</strong></div>',
        '  </div>',
        '</div>',
        '<div class="lb-prop-section">',
        '  <div class="lb-prop-title"><span>Быстрые действия</span></div>',
        '  <button type="button" class="lb-btn" data-lb-act="open-crm-tab" style="width:100%">+ Добавить сотрудника / график CRM</button>',
        '  <button type="button" class="lb-btn" data-lb-act="sync-all-live" style="width:100%">↻ Обновить все live-отчёты CRM</button>',
        '  <button type="button" class="lb-btn" data-lb-zoom="fit" style="width:100%">Вместить всю доску в экран</button>',
        '</div>'
      ].join('');
    }

    function buildSingleNodeInspectorHtml(node, canEdit) {
      var d = node.data || {};
      var st = node.style || {};
      var parts = [];
      var accent = st.accentColor || '#5f55ee';
      var palette = Core.Nodes.ACCENT_PALETTE || ['#5f55ee', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#ef4444'];

      parts.push(
        '<div class="lb-prop-section">',
        '  <div class="lb-prop-title"><span>' + esc((Core.Nodes.NODE_TYPES[node.type] && Core.Nodes.NODE_TYPES[node.type].label) || node.type) + '</span>' +
          (canEdit ? '<button type="button" class="lb-mini-btn" data-insp-del-nodes style="color:var(--cu-red)">Удалить</button>' : '') + '</div>',
        '  <div class="lb-grid-2">',
        '    <label class="lb-field-label">Ширина<input type="number" class="lb-input lb-mono" data-node-geom="w" value="' + Math.round(node.w || 200) + '" /></label>',
        '    <label class="lb-field-label">Высота<input type="number" class="lb-input lb-mono" data-node-geom="h" value="' + Math.round(node.h || 100) + '" /></label>',
        '  </div>',
        '  <div class="lb-swatch-strip">' +
          palette.map(function (c) {
            return '<button type="button" class="lb-swatch' + (accent.toLowerCase() === c.toLowerCase() ? ' active' : '') + '" data-node-accent="' + c + '" style="background:' + c + '"></button>';
          }).join('') +
        '  </div>',
        '</div>'
      );

      if (node.type === 'person') {
        var users = Core.Nodes.getCrmUsers(ctx) || [];
        var vf = Object.assign({ avatar: true, role: true, status: true, department: true, kpi: false, tags: false, note: false, handle: false }, d.visibleFields || {});
        parts.push(
          '<div class="lb-prop-section">',
          '  <div class="lb-prop-title"><span>Сотрудник CRM и стиль карточки</span></div>',
          '  <label class="lb-field-label">Заменить сотрудника CRM<select class="lb-select" data-person-swap>' +
            users.map(function (u) {
              return '<option value="' + esc(u.id) + '"' + (d.userId === u.id ? ' selected' : '') + '>' + esc(u.name + ' — ' + u.roleName) + '</option>';
            }).join('') + '</select></label>',
          '  <div class="lb-seg-grid">' +
            Core.Nodes.PERSON_PRESETS.map(function (pr) {
              return '<button type="button" class="lb-seg-btn' + ((d.preset || 'standard') === pr.id ? ' active' : '') + '" data-person-preset="' + pr.id + '">' + esc(pr.label) + '</button>';
            }).join('') +
          '  </div>',
          '  <div class="lb-prop-title" style="margin-top:4px"><span>Видимые поля</span></div>',
          '  <div class="lb-check-grid">' +
            Core.Nodes.PERSON_FIELDS.map(function (f) {
              return '<label class="lb-check-item"><input type="checkbox" data-person-field="' + f.id + '"' + (vf[f.id] ? ' checked' : '') + ' />' + esc(f.label) + '</label>';
            }).join('') +
          '  </div>',
          '</div>',
          '<div class="lb-prop-section">',
          '  <div class="lb-prop-title"><span>Данные карточки</span></div>',
          '  <label class="lb-field-label">Имя<input type="text" class="lb-input" data-node-data="name" value="' + esc(d.name || '') + '" /></label>',
          '  <label class="lb-field-label">Должность<input type="text" class="lb-input" data-node-data="title" value="' + esc(d.title || '') + '" /></label>',
          '  <label class="lb-field-label">Отдел<input type="text" class="lb-input" data-node-data="department" value="' + esc(d.department || '') + '" /></label>',
          '  <label class="lb-field-label">KPI / Метрика<input type="text" class="lb-input" data-node-data="kpi" value="' + esc(d.kpi || '') + '" /></label>',
          '  <label class="lb-field-label">Теги (через запятую)<input type="text" class="lb-input" data-person-tags value="' + esc((d.tags || []).join(', ')) + '" /></label>',
          '  <label class="lb-field-label">Заметка<textarea class="lb-textarea" data-node-data="note">' + esc(d.note || '') + '</textarea></label>',
          '  <label class="lb-field-label">Рамка<select class="lb-select" data-node-style="borderStyle"><option value="solid"' + ((st.borderStyle || 'solid') === 'solid' ? ' selected' : '') + '>Сплошная</option><option value="dashed"' + (st.borderStyle === 'dashed' ? ' selected' : '') + '>Пунктир</option><option value="dotted"' + (st.borderStyle === 'dotted' ? ' selected' : '') + '>Точки</option></select></label>',
          '</div>'
        );
      } else if (node.type === 'report' || node.type === 'chart') {
        parts.push(
          '<div class="lb-prop-section">',
          '  <div class="lb-prop-title"><span>Живые данные CRM и график</span></div>',
          '  <label class="lb-field-label">Заголовок<input type="text" class="lb-input" data-node-data="title" value="' + esc(d.title || '') + '" /></label>',
          '  <label class="lb-field-label">Источник данных<select class="lb-select" data-report-source>' +
            Core.Nodes.REPORT_SOURCES.map(function (rs) {
              return '<option value="' + rs.id + '"' + ((d.source || 'finance') === rs.id ? ' selected' : '') + '>' + esc(rs.label) + '</option>';
            }).join('') + '</select></label>',
          '  <div class="lb-prop-title" style="margin-top:4px"><span>Тип визуализации</span></div>',
          '  <div class="lb-seg-grid">' +
            Core.Nodes.CHART_TYPES.map(function (ct) {
              return '<button type="button" class="lb-seg-btn' + ((d.chartType || 'bar') === ct.id ? ' active' : '') + '" data-report-chart="' + ct.id + '">' + esc(ct.label) + '</button>';
            }).join('') +
          '  </div>',
          '  <button type="button" class="lb-btn" data-report-sync style="width:100%">↻ Обновить live-данные сейчас</button>',
          '</div>'
        );
        if (d.source === 'custom') {
          var cs = Array.isArray(d.customSeries) ? d.customSeries : [
            { label: 'Q1', value: 42 }, { label: 'Q2', value: 68 }, { label: 'Q3', value: 91 }
          ];
          parts.push(
            '<div class="lb-prop-section">',
            '  <div class="lb-prop-title"><span>Свои значения (Метка:Число)</span></div>',
            '  <textarea class="lb-textarea lb-mono" data-custom-series>' + esc(cs.map(function (it) { return it.label + ':' + it.value; }).join('\n')) + '</textarea>',
            '</div>'
          );
        }
      } else if (node.type === 'image') {
        var f = d.filters || { brightness: 100, contrast: 100, saturate: 100, blur: 0 };
        var opPct = Math.round((st.opacity != null ? st.opacity : 1) * 100);
        var rad = st.borderRadius != null ? st.borderRadius : 10;
        parts.push(
          '<div class="lb-prop-section">',
          '  <div class="lb-prop-title"><span>Фотостудия (Crop & Лассо)</span></div>',
          '  <button type="button" class="lb-btn lb-btn-primary" data-img-open-studio style="width:100%">✂ Обрезка и Лассо-вырезка</button>',
          '  <label class="lb-field-label">Подпись<input type="text" class="lb-input" data-node-data="caption" value="' + esc(d.caption || '') + '" /></label>',
          '</div>',
          '<div class="lb-prop-section">',
          '  <div class="lb-prop-title"><span>Фильтры Photoshop (Live)</span></div>',
          '  <label class="lb-field-label">Яркость (' + (f.brightness != null ? f.brightness : 100) + '%)<input type="range" min="20" max="200" value="' + (f.brightness != null ? f.brightness : 100) + '" data-img-filter="brightness" /></label>',
          '  <label class="lb-field-label">Контраст (' + (f.contrast != null ? f.contrast : 100) + '%)<input type="range" min="20" max="200" value="' + (f.contrast != null ? f.contrast : 100) + '" data-img-filter="contrast" /></label>',
          '  <label class="lb-field-label">Насыщенность (' + (f.saturate != null ? f.saturate : 100) + '%)<input type="range" min="0" max="220" value="' + (f.saturate != null ? f.saturate : 100) + '" data-img-filter="saturate" /></label>',
          '  <label class="lb-field-label">Размытие (' + (f.blur || 0) + 'px)<input type="range" min="0" max="20" value="' + (f.blur || 0) + '" data-img-filter="blur" /></label>',
          '  <label class="lb-field-label">Непрозрачность (' + opPct + '%)<input type="range" min="10" max="100" value="' + opPct + '" data-img-opacity /></label>',
          '  <label class="lb-field-label">Скругление (' + rad + 'px)<input type="range" min="0" max="64" value="' + rad + '" data-img-radius /></label>',
          '  <div class="lb-seg-grid">' +
            Core.Nodes.IMAGE_MASKS.map(function (mk) {
              return '<button type="button" class="lb-seg-btn' + ((d.mask || 'rounded') === mk.id ? ' active' : '') + '" data-img-mask="' + mk.id + '">' + esc(mk.label) + '</button>';
            }).join('') +
          '  </div>',
          '  <label class="lb-field-label">Режим наложения<select class="lb-select" data-node-data="blendMode">' +
            Core.Nodes.BLEND_MODES.map(function (bm) {
              return '<option value="' + bm.id + '"' + ((d.blendMode || 'normal') === bm.id ? ' selected' : '') + '>' + esc(bm.label) + '</option>';
            }).join('') + '</select></label>',
          '  <div class="lb-grid-2">',
          '    <button type="button" class="lb-btn" data-img-flip="flipH">⇄ Отразить H</button>',
          '    <button type="button" class="lb-btn" data-img-flip="flipV">⇅ Отразить V</button>',
          '    <button type="button" class="lb-btn" data-img-rot90>↻ Повернуть 90°</button>',
          '    <button type="button" class="lb-btn" data-img-shadow>' + (st.shadow !== false ? '✓ Тень' : 'Без тени') + '</button>',
          '  </div>',
          '</div>'
        );
      } else if (node.type === 'shape') {
        parts.push(
          '<div class="lb-prop-section">',
          '  <div class="lb-prop-title"><span>Форма и текст</span></div>',
          '  <label class="lb-field-label">Текст фигуры<input type="text" class="lb-input" data-node-data="label" value="' + esc(d.label || '') + '" /></label>',
          '  <label class="lb-field-label">Подзаголовок<input type="text" class="lb-input" data-node-data="sublabel" value="' + esc(d.sublabel || '') + '" /></label>',
          '  <label class="lb-field-label">Тип фигуры<select class="lb-select" data-node-data="variant">' +
            Core.Nodes.SHAPE_VARIANTS.map(function (sv) {
              return '<option value="' + sv.id + '"' + ((d.variant || 'rounded') === sv.id ? ' selected' : '') + '>' + esc(sv.label) + '</option>';
            }).join('') + '</select></label>',
          '  <div class="lb-grid-2">',
          '    <label class="lb-field-label">Заливка<input type="color" class="lb-color-input" style="width:100%;height:28px" data-node-style="fill" value="' + esc(st.fill && st.fill.charAt(0) === '#' ? st.fill : '#ffffff') + '" /></label>',
          '    <label class="lb-field-label">Контур<input type="color" class="lb-color-input" style="width:100%;height:28px" data-node-style="stroke" value="' + esc(st.stroke || accent) + '" /></label>',
          '  </div>',
          '</div>'
        );
      } else if (node.type === 'sticky') {
        parts.push(
          '<div class="lb-prop-section">',
          '  <div class="lb-prop-title"><span>Стикер</span></div>',
          '  <label class="lb-field-label">Заголовок<input type="text" class="lb-input" data-node-data="title" value="' + esc(d.title || '') + '" /></label>',
          '  <label class="lb-field-label">Текст<textarea class="lb-textarea" data-node-data="text">' + esc(d.text || '') + '</textarea></label>',
          '  <div class="lb-swatch-strip">' +
            ['#fef9c3', '#dcfce7', '#dbeafe', '#fce7f3', '#ede9fe', '#ffedd5'].map(function (c) {
              return '<button type="button" class="lb-swatch" data-node-fill="' + c + '" style="background:' + c + '"></button>';
            }).join('') +
          '  </div>',
          '</div>'
        );
      } else if (node.type === 'text') {
        parts.push(
          '<div class="lb-prop-section">',
          '  <div class="lb-prop-title"><span>Текст</span></div>',
          '  <label class="lb-field-label">Содержимое<textarea class="lb-textarea" data-node-data="text">' + esc(d.text || '') + '</textarea></label>',
          '  <label class="lb-field-label">Размер шрифта (' + (st.fontSize || 18) + 'px)<input type="range" min="12" max="48" value="' + (st.fontSize || 18) + '" data-node-style="fontSize" /></label>',
          '</div>'
        );
      } else if (node.type === 'frame') {
        parts.push(
          '<div class="lb-prop-section">',
          '  <div class="lb-prop-title"><span>Секция / Фрейм</span></div>',
          '  <label class="lb-field-label">Название секции<input type="text" class="lb-input" data-node-data="title" value="' + esc(d.title || '') + '" /></label>',
          '  <label class="lb-field-label">Подпись<input type="text" class="lb-input" data-node-data="subtitle" value="' + esc(d.subtitle || '') + '" /></label>',
          '</div>'
        );
      } else {
        parts.push(
          '<div class="lb-prop-section">',
          '  <div class="lb-prop-title"><span>Содержимое</span></div>',
          '  <label class="lb-field-label">Название<input type="text" class="lb-input" data-node-data="title" value="' + esc(d.title || d.name || d.fileName || '') + '" /></label>',
          '</div>'
        );
      }

      parts.push(
        '<div class="lb-prop-section">',
        '  <div class="lb-grid-2">',
        '    <button type="button" class="lb-btn" data-node-toggle="locked">' + (node.locked ? '🔓 Разблок.' : '🔒 Заблок.') + '</button>',
        '    <button type="button" class="lb-btn" data-node-dup>⧉ Дублировать</button>',
        '  </div>',
        '</div>'
      );

      return parts.join('');
    }

    function renderInspectorLayers() {
      var list = (board.nodes || []).slice().sort(function (a, b) {
        return (b.zIndex || 0) - (a.zIndex || 0);
      });
      if (!list.length) {
        inspectorBodyEl.innerHTML = '<div style="color:var(--lb-text-muted);font-size:12px">На доске пока нет слоёв.</div>';
        return;
      }
      inspectorBodyEl.innerHTML = [
        '<div class="lb-prop-title"><span>Слои (' + list.length + ')</span><button type="button" class="lb-mini-btn" data-insp-group-frame>+ Фрейм</button></div>',
        list.map(function (n) {
          var isSel = state.selectedNodeIds.indexOf(n.id) !== -1;
          var label = (n.data && (n.data.name || n.data.title || n.data.label || n.data.fileName || n.data.text)) || n.type;
          return '<div class="lb-layer-row' + (isSel ? ' active' : '') + (n.hidden ? ' is-hidden-node' : '') + '" data-layer-id="' + esc(n.id) + '">' +
            '<span class="lb-layer-name" title="' + esc(label) + '">' + esc(String(label).slice(0, 28)) + '</span>' +
            '<div class="lb-layer-actions">' +
              '<button type="button" class="lb-layer-icon-btn" data-layer-act="up" data-id="' + esc(n.id) + '" title="Выше">↑</button>' +
              '<button type="button" class="lb-layer-icon-btn" data-layer-act="down" data-id="' + esc(n.id) + '" title="Ниже">↓</button>' +
              '<button type="button" class="lb-layer-icon-btn" data-layer-act="hide" data-id="' + esc(n.id) + '" title="Скрыть/показать">' + (n.hidden ? '🚫' : '👁') + '</button>' +
              '<button type="button" class="lb-layer-icon-btn" data-layer-act="lock" data-id="' + esc(n.id) + '" title="Блокировка">' + (n.locked ? '🔒' : '🔓') + '</button>' +
              '<button type="button" class="lb-layer-icon-btn" data-layer-act="del" data-id="' + esc(n.id) + '" title="Удалить">✕</button>' +
            '</div>' +
          '</div>';
        }).join('')
      ].join('');
    }

    function renderInspectorCrmCatalog() {
      var cat = Core.Nodes.getCrmCatalog(ctx, state.crmQuery) || { people: [], reports: [], tasks: [], tickets: [], spaces: [] };
      inspectorBodyEl.innerHTML = [
        '<input type="search" class="lb-input" data-crm-search placeholder="Поиск сотрудников, графиков, задач..." value="' + esc(state.crmQuery) + '" />',
        '<div class="lb-prop-section">',
        '  <div class="lb-prop-title"><span>Сотрудники CRM (' + cat.people.length + ')</span></div>',
        cat.people.slice(0, 8).map(function (u) {
          return '<div class="lb-crm-item" data-crm-add="person" data-crm-id="' + esc(u.id) + '">' +
            '<div class="lb-crm-item-meta"><div class="lb-crm-item-title">' + esc(u.name) + '</div><div class="lb-crm-item-sub">' + esc(u.roleName + (u.title ? ' • ' + u.title : '')) + '</div></div>' +
            '<span class="lb-mini-btn">+</span>' +
          '</div>';
        }).join(''),
        '</div>',
        '<div class="lb-prop-section">',
        '  <div class="lb-prop-title"><span>Отчёты и графики LIVE (' + cat.reports.length + ')</span></div>',
        cat.reports.map(function (r) {
          return '<div class="lb-crm-item" data-crm-add="report" data-crm-source="' + esc(r.source) + '" data-crm-chart="' + esc(r.chartType) + '" data-crm-title="' + esc(r.title) + '">' +
            '<div class="lb-crm-item-meta"><div class="lb-crm-item-title">' + esc(r.title) + '</div><div class="lb-crm-item-sub">' + esc(r.desc) + '</div></div>' +
            '<span class="lb-mini-btn">+</span>' +
          '</div>';
        }).join(''),
        '</div>',
        '<div class="lb-prop-section">',
        '  <div class="lb-prop-title"><span>Задачи и Тикеты</span></div>',
        cat.tasks.slice(0, 4).map(function (t) {
          return '<div class="lb-crm-item" data-crm-add="task" data-crm-id="' + esc(t.id) + '">' +
            '<div class="lb-crm-item-meta"><div class="lb-crm-item-title">' + esc((t.code ? t.code + ' ' : '') + t.title) + '</div><div class="lb-crm-item-sub">Задача CRM</div></div>' +
            '<span class="lb-mini-btn">+</span>' +
          '</div>';
        }).join(''),
        cat.tickets.slice(0, 4).map(function (tk) {
          return '<div class="lb-crm-item" data-crm-add="ticket" data-crm-id="' + esc(tk.id) + '">' +
            '<div class="lb-crm-item-meta"><div class="lb-crm-item-title">' + esc(tk.title || tk.id) + '</div><div class="lb-crm-item-sub">Тикет • ' + esc(tk.platform || 'web') + '</div></div>' +
            '<span class="lb-mini-btn">+</span>' +
          '</div>';
        }).join(''),
        cat.spaces.slice(0, 4).map(function (sp) {
          return '<div class="lb-crm-item" data-crm-add="space" data-crm-id="' + esc(sp.id) + '">' +
            '<div class="lb-crm-item-meta"><div class="lb-crm-item-title">' + esc(sp.name) + '</div><div class="lb-crm-item-sub">Пространство CRM</div></div>' +
            '<span class="lb-mini-btn">+</span>' +
          '</div>';
        }).join(''),
        '</div>',
        '<div class="lb-prop-section">',
        '  <div class="lb-prop-title"><span>Виджеты</span></div>',
        '  <div class="lb-grid-2">',
        '    <button type="button" class="lb-btn" data-crm-add="table">+ Таблица</button>',
        '    <button type="button" class="lb-btn" data-crm-add="checklist">+ Чек-лист</button>',
        '  </div>',
        '</div>'
      ].join('');
    }

    function renderBoardsDropdown() {
      var dd = shell.querySelector('[data-lb-dropdown="boards"]');
      if (!dd) return;
      if (isEmbedded) {
        dd.innerHTML = [
          '<div class="lb-dropdown-head">Совместная доска звонка</div>',
          '<button type="button" class="lb-dropdown-item" data-lb-act="save-to-workspace"><span class="lb-dropdown-item-main">Сохранить в «Связи и Доски»</span></button>',
          '<button type="button" class="lb-dropdown-item" data-lb-act="templates"><span class="lb-dropdown-item-main">Загрузить шаблон...</span></button>'
        ].join('');
        return;
      }
      var list = Core.Store.listBoards() || [];
      dd.innerHTML = [
        '<div class="lb-dropdown-head">Все доски (' + list.length + ')</div>',
        list.map(function (b) {
          var isCur = b.id === board.id;
          return '<button type="button" class="lb-dropdown-item' + (isCur ? ' active' : '') + '" data-switch-board="' + esc(b.id) + '">' +
            '<span class="lb-dropdown-item-main">' + esc(b.name) + '</span>' +
            '<span class="lb-dropdown-item-meta">' + (b.nodeCount || 0) + ' узл.</span>' +
          '</button>';
        }).join(''),
        '<div class="lb-dropdown-sep"></div>',
        '<button type="button" class="lb-dropdown-item" data-lb-act="new-board"><span class="lb-dropdown-item-main">+ Новая пустая доска</span></button>',
        '<button type="button" class="lb-dropdown-item" data-lb-act="templates"><span class="lb-dropdown-item-main">Создать из шаблона...</span></button>',
        '<button type="button" class="lb-dropdown-item" data-lb-act="dup-board"><span class="lb-dropdown-item-main">Дублировать текущую</span></button>',
        list.length > 1 ? '<button type="button" class="lb-dropdown-item is-danger" data-lb-act="del-board"><span class="lb-dropdown-item-main">Удалить текущую доску</span></button>' : ''
      ].join('');
    }

    function closeMenus() {
      state.openMenu = null;
      shell.querySelectorAll('[data-lb-dropdown]').forEach(function (d) {
        d.classList.add('lb-hidden');
      });
    }

    function toggleMenu(name) {
      if (state.openMenu === name) {
        closeMenus();
        return;
      }
      closeMenus();
      state.openMenu = name;
      if (name === 'boards') renderBoardsDropdown();
      var dd = shell.querySelector('[data-lb-dropdown="' + name + '"]');
      if (dd) dd.classList.remove('lb-hidden');
    }

    function renderAll() {
      updateTopbarControls();
      applyViewportTransform();
      renderNodes();
      renderEdges();
      renderRemoteCursors();
      renderInspector();
    }

    // ======================================================================
    // Node / Edge Creation & Mutation Helpers
    // ======================================================================
    function addNodeAtCenter(type, overrides) {
      if (!perms.canEditNodes || perms.lockBackground) {
        showToast('Редактирование схемы ограничено правами доступа', 'warning');
        return null;
      }
      var c = getViewportCenterWorld();
      var def = Core.Nodes.NODE_TYPES[type] || { w: 220, h: 120 };
      var w = (overrides && overrides.w) || def.w;
      var h = (overrides && overrides.h) || def.h;
      var jitter = (Math.random() - 0.5) * 32;
      var node = Core.Nodes.createNode(type, Object.assign({
        x: Math.round(c.x - w / 2 + jitter),
        y: Math.round(c.y - h / 2 + jitter),
        zIndex: type === 'frame' ? 0 : getMaxZIndex() + 1
      }, overrides || {}), ctx);
      pushUndo('Добавить узел');
      board.nodes.push(node);
      state.selectedNodeIds = [node.id];
      state.selectedEdgeId = null;
      setTool('select');
      notifyBoardChange();
      renderNodes();
      renderEdges();
      renderInspector();
      renderMinimap();
      return node;
    }

    function addImageFromDataUrl(dataUrl, meta) {
      if (!dataUrl) return null;
      var m = meta || {};
      var c = getViewportCenterWorld();
      var w = Number(m.w || m.width) || 380;
      var h = Number(m.h || m.height) || 240;
      // Scale cleanly if oversized
      var maxSide = 480;
      if (w > maxSide || h > maxSide) {
        var r = maxSide / Math.max(w, h);
        w = Math.round(w * r);
        h = Math.round(h * r);
      }
      var node = Core.Nodes.createNode('image', {
        x: Math.round((m.x != null ? m.x : c.x - w / 2)),
        y: Math.round((m.y != null ? m.y : c.y - h / 2)),
        w: w,
        h: h,
        zIndex: getMaxZIndex() + 1,
        style: { borderRadius: 10, opacity: 1, shadow: true },
        data: {
          src: dataUrl,
          originalSrc: dataUrl,
          caption: m.caption || m.title || 'Снимок экрана',
          fileName: m.fileName || 'capture.png',
          mask: 'rounded',
          blendMode: 'normal',
          flipH: false,
          flipV: false,
          filters: { brightness: 100, contrast: 100, saturate: 100, blur: 0 }
        }
      }, ctx);
      pushUndo('Добавить изображение');
      board.nodes.push(node);
      state.selectedNodeIds = [node.id];
      state.selectedEdgeId = null;
      notifyBoardChange();
      renderNodes();
      renderEdges();
      renderInspector();
      renderMinimap();
      return node;
    }

    function deleteSelection() {
      if (!perms.canEditNodes || perms.lockBackground) return;
      if (state.selectedEdgeId) {
        pushUndo('Удалить связь');
        board.edges = (board.edges || []).filter(function (e) { return e.id !== state.selectedEdgeId; });
        state.selectedEdgeId = null;
        notifyBoardChange();
        renderEdges();
        renderInspector();
        return;
      }
      if (!state.selectedNodeIds.length) return;
      var toDel = state.selectedNodeIds.filter(function (id) {
        var n = findNode(id);
        return n && !n.locked;
      });
      if (!toDel.length) return;
      pushUndo('Удалить узлы');
      board.nodes = (board.nodes || []).filter(function (n) { return toDel.indexOf(n.id) === -1; });
      board.edges = (board.edges || []).filter(function (e) {
        return toDel.indexOf(e.from) === -1 && toDel.indexOf(e.to) === -1;
      });
      state.selectedNodeIds = [];
      notifyBoardChange();
      renderNodes();
      renderEdges();
      renderInspector();
      renderMinimap();
    }

    function duplicateSelection() {
      if (!perms.canEditNodes || perms.lockBackground || !state.selectedNodeIds.length) return;
      pushUndo('Дублировать');
      var nextIds = [];
      state.selectedNodeIds.forEach(function (id) {
        var orig = findNode(id);
        if (!orig) return;
        var copy = Core.Utils.deepClone(orig);
        copy.id = Core.Utils.uid('n');
        copy.x = (copy.x || 0) + 28;
        copy.y = (copy.y || 0) + 28;
        copy.zIndex = getMaxZIndex() + 1;
        board.nodes.push(copy);
        nextIds.push(copy.id);
      });
      state.selectedNodeIds = nextIds;
      notifyBoardChange();
      renderNodes();
      renderInspector();
      renderMinimap();
    }

    function groupSelectedIntoFrame() {
      if (!perms.canEditNodes || perms.lockBackground) return;
      var targets = state.selectedNodeIds.length
        ? state.selectedNodeIds.map(findNode).filter(Boolean)
        : [];
      if (!targets.length) {
        addNodeAtCenter('frame', { data: { title: 'Новая секция' } });
        return;
      }
      var b = Core.Geometry.getBounds(targets, 36);
      pushUndo('Группировка в фрейм');
      var frame = Core.Nodes.createNode('frame', {
        x: Math.round(b.minX),
        y: Math.round(b.minY - 16),
        w: Math.max(240, Math.round(b.width)),
        h: Math.max(160, Math.round(b.height + 16)),
        zIndex: 0,
        data: { title: 'Группа (' + targets.length + ')' }
      }, ctx);
      board.nodes.unshift(frame);
      state.selectedNodeIds = [frame.id];
      notifyBoardChange();
      renderNodes();
      renderInspector();
      renderMinimap();
    }

    function openImageStudioForSelected() {
      if (!Studio || !Studio.openImageStudioModal) return;
      var node = state.selectedNodeIds.length === 1 ? findNode(state.selectedNodeIds[0]) : null;
      if (!node || node.type !== 'image') {
        showToast('Выберите изображение на доске (или загрузите файл) для обрезки и лассо', 'info');
        return;
      }
      Studio.openImageStudioModal(node, function (res) {
        if (!res) return;
        pushUndo('Редактирование изображения');
        node.data = node.data || {};
        node.style = node.style || {};
        node.data.src = res.src;
        if (res.originalSrc) node.data.originalSrc = res.originalSrc;
        if (res.filters) node.data.filters = res.filters;
        if (res.mask) node.data.mask = res.mask;
        if (res.blendMode) node.data.blendMode = res.blendMode;
        node.data.flipH = !!res.flipH;
        node.data.flipV = !!res.flipV;
        if (res.opacity != null) node.style.opacity = res.opacity;
        if (res.borderRadius != null) node.style.borderRadius = res.borderRadius;
        node.style.shadow = res.shadow !== false;
        if (res.naturalWidth && res.naturalHeight && res.baked) {
          var ratio = res.naturalWidth / Math.max(1, res.naturalHeight);
          node.h = Math.max(70, Math.round((node.w || 300) / ratio));
        }
        notifyBoardChange();
        renderNodes();
        renderInspector();
      });
    }

    function setTool(tool) {
      if (tool === 'crm-drawer') {
        state.inspectorOpen = true;
        state.inspectorTab = 'crm';
        renderInspector();
        return;
      }
      if (tool === 'upload-file') {
        if (perms.canUploadFiles && perms.canEditNodes) fileInputEl.click();
        return;
      }
      if (tool === 'crop-image') {
        openImageStudioForSelected();
        return;
      }
      if (tool === 'shape-add') {
        addNodeAtCenter('shape', { data: { variant: 'rounded', label: 'Этап процесса' } });
        return;
      }
      if (tool === 'sticky-add') {
        addNodeAtCenter('sticky', { data: { title: 'Заметка', text: 'Двойной клик для редактирования...' } });
        return;
      }
      if (tool === 'text-add') {
        addNodeAtCenter('text', { data: { text: 'Заголовок блока' } });
        return;
      }
      if (tool === 'frame-add') {
        addNodeAtCenter('frame', { data: { title: 'Секция схемы' } });
        return;
      }

      state.tool = tool || 'select';
      if (paintEngine && isPaintTool(state.tool)) {
        paintEngine.setTool(state.tool);
      }
      updateTopbarControls();
    }

    // ======================================================================
    // Modals: Templates & Version Snapshots
    // ======================================================================
    function openTemplatesModal() {
      var prev = document.getElementById('lb-templates-modal');
      if (prev) prev.remove();
      var overlay = document.createElement('div');
      overlay.id = 'lb-templates-modal';
      overlay.className = 'lbs-modal-backdrop';
      overlay.innerHTML = [
        '<div class="lb-modal-card" role="dialog" aria-modal="true" aria-label="Шаблоны досок">',
        '  <div class="lbs-studio-header">',
        '    <div class="lbs-studio-title-group"><span class="lbs-studio-badge">TEMPLATES</span><h3>Шаблоны схем и CRM-досок</h3></div>',
        '    <button type="button" class="lbs-icon-btn" data-close>✕</button>',
        '  </div>',
        '  <div class="lb-templates-grid">',
        (Core.Templates.LIST || []).map(function (t) {
          return '<button type="button" class="lb-tpl-card" data-tpl-pick="' + esc(t.id) + '">' +
            '<span class="lb-tpl-badge">' + esc(t.category || 'Шаблон') + '</span>' +
            '<div class="lb-tpl-title">' + esc(t.name) + '</div>' +
            '<div class="lb-tpl-desc">' + esc(t.description || '') + '</div>' +
          '</button>';
        }).join(''),
        '  </div>',
        '</div>'
      ].join('');
      document.body.appendChild(overlay);

      overlay.addEventListener('click', function (e) {
        if (e.target === overlay || e.target.closest('[data-close]')) {
          overlay.remove();
          return;
        }
        var btn = e.target.closest('[data-tpl-pick]');
        if (!btn) return;
        var tplId = btn.getAttribute('data-tpl-pick');
        if (isEmbedded) {
          pushUndo('Шаблон');
          var built = Core.Templates.build(tplId, ctx, board.name);
          board.nodes = built.nodes;
          board.edges = built.edges;
          board.strokes = built.strokes || [];
          notifyBoardChange();
        } else {
          board = Core.Store.createBoard({ templateId: tplId }, ctx);
        }
        state.selectedNodeIds = [];
        state.selectedEdgeId = null;
        overlay.remove();
        renderAll();
        setTimeout(fitToContent, 30);
        showToast('Шаблон применён: ' + board.name, 'success');
      });
    }

    function openSnapshotsModal() {
      var prev = document.getElementById('lb-snapshots-modal');
      if (prev) prev.remove();
      var snaps = Core.Store.listSnapshots(board.id) || [];
      var overlay = document.createElement('div');
      overlay.id = 'lb-snapshots-modal';
      overlay.className = 'lbs-modal-backdrop';
      overlay.innerHTML = [
        '<div class="lb-modal-card" role="dialog" aria-modal="true" aria-label="История версий">',
        '  <div class="lbs-studio-header">',
        '    <div class="lbs-studio-title-group"><span class="lbs-studio-badge">VERSIONS</span><h3>История версий доски</h3></div>',
        '    <button type="button" class="lbs-icon-btn" data-close>✕</button>',
        '  </div>',
        '  <div class="lb-snapshots-body">',
        '    <div style="display:flex;gap:8px">',
        '      <input type="text" class="lb-input" data-snap-name placeholder="Название новой версии (напр. Финал Q4)..." />',
        '      <button type="button" class="lb-btn lb-btn-primary" data-snap-create>Сохранить</button>',
        '    </div>',
        snaps.length ? snaps.map(function (s) {
          var dt = new Date(s.createdAt).toLocaleString('ru-RU');
          return '<div class="lb-snap-row">' +
            '<div><div style="font-weight:600;font-size:12.5px">' + esc(s.label) + '</div>' +
            '<div style="font-size:11px;color:var(--text-muted)">' + esc(dt) + ' • ' + s.nodeCount + ' узл., ' + s.edgeCount + ' связей</div></div>' +
            '<div style="display:flex;gap:6px">' +
              '<button type="button" class="lb-btn" data-snap-restore="' + esc(s.id) + '">Восстановить</button>' +
              '<button type="button" class="lb-btn" data-snap-del="' + esc(s.id) + '" style="color:var(--cu-red)">✕</button>' +
            '</div>' +
          '</div>';
        }).join('') : '<div style="color:var(--text-muted);font-size:12px;padding:10px 0">Сохранённых снимков версий пока нет.</div>',
        '  </div>',
        '</div>'
      ].join('');
      document.body.appendChild(overlay);

      overlay.addEventListener('click', function (e) {
        if (e.target === overlay || e.target.closest('[data-close]')) {
          overlay.remove();
          return;
        }
        if (e.target.closest('[data-snap-create]')) {
          var inp = overlay.querySelector('[data-snap-name]');
          Core.Store.saveSnapshot(board.id, inp && inp.value, author.name);
          showToast('Версия сохранена', 'success');
          overlay.remove();
          openSnapshotsModal();
          return;
        }
        var rest = e.target.closest('[data-snap-restore]');
        if (rest) {
          var restored = Core.Store.restoreSnapshot(board.id, rest.getAttribute('data-snap-restore'));
          if (restored) {
            board = restored;
            state.selectedNodeIds = [];
            state.selectedEdgeId = null;
            renderAll();
            showToast('Версия восстановлена', 'success');
          }
          overlay.remove();
          return;
        }
        var del = e.target.closest('[data-snap-del]');
        if (del) {
          Core.Store.deleteSnapshot(board.id, del.getAttribute('data-snap-del'));
          overlay.remove();
          openSnapshotsModal();
        }
      });
    }

    // ======================================================================
    // Inline Text Editing (Double-Click on Edge Label or Node Field)
    // ======================================================================
    function startInlineEdgeLabelEdit(edgeId) {
      if (!perms.canEditNodes || perms.lockBackground) return;
      var edge = findEdge(edgeId);
      if (!edge) return;
      var wrap = edgeLabelsLayer.querySelector('.lb-edge-label-wrap[data-edge-id="' + edgeId + '"]');
      if (!wrap) return;
      state.inlineEditing = true;
      var inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'lb-edge-inline-input';
      inp.value = edge.label || '';
      inp.placeholder = 'Подпись связи...';
      wrap.innerHTML = '';
      wrap.classList.add('is-selected');
      wrap.appendChild(inp);
      inp.focus();
      inp.select();

      function commit(save) {
        if (!state.inlineEditing) return;
        state.inlineEditing = false;
        if (save) {
          pushUndo('Подпись связи');
          edge.label = inp.value.trim();
          notifyBoardChange();
        }
        renderEdges();
        renderInspector();
      }
      inp.addEventListener('blur', function () { commit(true); });
      inp.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { ev.preventDefault(); commit(true); }
        if (ev.key === 'Escape') { ev.preventDefault(); commit(false); }
      });
    }

    function startInlineNodeFieldEdit(nodeId, fieldName, targetEl) {
      if (!perms.canEditNodes || perms.lockBackground) return;
      var node = findNode(nodeId);
      if (!node || node.locked) return;
      state.inlineEditing = true;
      var curVal = (node.data && node.data[fieldName]) || '';
      var isMulti = fieldName === 'text' || fieldName === 'note';
      var editor = document.createElement(isMulti ? 'textarea' : 'input');
      editor.className = isMulti ? 'lb-textarea' : 'lb-input';
      editor.value = curVal;
      editor.style.width = '100%';
      targetEl.innerHTML = '';
      targetEl.appendChild(editor);
      editor.focus();
      editor.select && editor.select();

      function commit(save) {
        if (!state.inlineEditing) return;
        state.inlineEditing = false;
        if (save) {
          pushUndo('Редактирование текста');
          node.data = node.data || {};
          node.data[fieldName] = editor.value;
          notifyBoardChange();
        }
        renderNodes();
        renderInspector();
      }
      editor.addEventListener('blur', function () { commit(true); });
      editor.addEventListener('keydown', function (ev) {
        if (!isMulti && ev.key === 'Enter') { ev.preventDefault(); commit(true); }
        if (ev.key === 'Escape') { ev.preventDefault(); commit(false); }
      });
    }

    // ======================================================================
    // Canvas Pointer & Wheel Events (Pan, Zoom, Drag, Resize, Rotate, Connect, Waypoints, Paint)
    // ======================================================================
    function onStagePointerDown(e) {
      closeMenus();
      if (state.inlineEditing) return;
      if (e.target.closest('.lb-dock, .lb-paint-bar, .lb-bottom-right, .lb-shortcut-hint')) return;

      // Middle click or Space+click or Hand tool -> Pan
      if (e.button === 1 || state.spacePressed || state.tool === 'hand') {
        e.preventDefault();
        var vp0 = board.viewport || { x: 0, y: 0, zoom: 1 };
        state.drag = { type: 'pan', startX: e.clientX, startY: e.clientY, vpX: vp0.x, vpY: vp0.y };
        stageEl.classList.add('is-panning');
        return;
      }

      if (e.button !== 0) return;

      // Paint tool active -> forward to paintEngine
      if (isPaintTool(state.tool) && paintEngine) {
        paintEngine.pointerDown(e);
        return;
      }

      var canEdit = perms.canEditNodes && !perms.lockBackground;

      // 1. Check edge waypoint drag
      var wpEl = e.target.closest('.lb-edge-wp');
      if (wpEl && canEdit) {
        e.stopPropagation();
        var eid = wpEl.getAttribute('data-edge-id');
        var idx = Number(wpEl.getAttribute('data-wp-index'));
        pushUndo('Изгиб связи');
        state.drag = { type: 'waypoint', edgeId: eid, wpIndex: idx };
        return;
      }

      // 2. Check edge add-waypoint midpoint click
      var addWpEl = e.target.closest('.lb-edge-add-wp');
      if (addWpEl && canEdit) {
        e.stopPropagation();
        var eid2 = addWpEl.getAttribute('data-edge-id');
        var insIdx = Number(addWpEl.getAttribute('data-insert-index'));
        var edgeObj = findEdge(eid2);
        if (edgeObj) {
          var wpt = clientToWorld(e.clientX, e.clientY);
          pushUndo('Добавить точку изгиба');
          Core.Edges.insertWaypoint(edgeObj, insIdx, { x: Math.round(wpt.x), y: Math.round(wpt.y) });
          state.drag = { type: 'waypoint', edgeId: eid2, wpIndex: insIdx };
          notifyBoardChange();
          renderEdges();
        }
        return;
      }

      // 3. Check port drag -> start magnetic edge connection
      var portEl = e.target.closest('.lb-port');
      if (portEl && canEdit) {
        e.stopPropagation();
        var srcNodeEl = portEl.closest('[data-node-id]');
        var srcNode = srcNodeEl && findNode(srcNodeEl.getAttribute('data-node-id'));
        if (srcNode) {
          var pName = portEl.getAttribute('data-port') || 'auto';
          var pPt = Core.Edges.getPortPoint(srcNode, pName);
          state.connectDraft = {
            fromId: srcNode.id,
            fromPort: pName,
            x1: pPt.x,
            y1: pPt.y,
            x2: pPt.x,
            y2: pPt.y
          };
          stageEl.classList.add('is-connecting');
          renderEdges();
        }
        return;
      }

      // 4. Check resize handle
      var handleEl = e.target.closest('.lb-handle');
      if (handleEl && canEdit) {
        e.stopPropagation();
        var rnEl = handleEl.closest('[data-node-id]');
        var rn = rnEl && findNode(rnEl.getAttribute('data-node-id'));
        if (rn && !rn.locked) {
          pushUndo('Изменение размера');
          state.drag = {
            type: 'resize',
            nodeId: rn.id,
            handle: handleEl.getAttribute('data-h'),
            startWorld: clientToWorld(e.clientX, e.clientY),
            orig: Core.Geometry.getNodeRect(rn)
          };
        }
        return;
      }

      // 5. Check rotate handle
      var rotEl = e.target.closest('[data-rotate-handle]');
      if (rotEl && canEdit) {
        e.stopPropagation();
        var roEl = rotEl.closest('[data-node-id]');
        var roNode = roEl && findNode(roEl.getAttribute('data-node-id'));
        if (roNode && !roNode.locked) {
          pushUndo('Поворот');
          var rRect = Core.Geometry.getNodeRect(roNode);
          state.drag = {
            type: 'rotate',
            nodeId: roNode.id,
            cx: rRect.x + rRect.w / 2,
            cy: rRect.y + rRect.h / 2
          };
        }
        return;
      }

      // 6. Check node quick action buttons / checkboxes (let them click cleanly)
      var actEl = e.target.closest('[data-node-action]');
      if (actEl) {
        e.stopPropagation();
        var anEl = actEl.closest('[data-node-id]');
        var an = anEl && findNode(anEl.getAttribute('data-node-id'));
        if (an) {
          var actName = actEl.getAttribute('data-node-action');
          var chkIdx = actEl.getAttribute('data-check-index');
          var handled = Core.Nodes.handleNodeAction(actName, an, ctx, { index: chkIdx != null ? Number(chkIdx) : undefined });
          if (handled && (actName === 'sync-node' || actName === 'toggle-check')) {
            notifyBoardChange();
            renderNodes();
            renderInspector();
          }
        }
        return;
      }

      // 7. Check edge hit or edge label click
      var edgeHit = e.target.closest('.lb-edge-hit, .lb-edge-label-wrap');
      if (edgeHit) {
        e.stopPropagation();
        var clickedEdgeId = edgeHit.getAttribute('data-edge-id');
        state.selectedEdgeId = clickedEdgeId;
        state.selectedNodeIds = [];
        renderNodes();
        renderEdges();
        renderInspector();
        return;
      }

      // 8. Check node click / drag (or connect tool)
      var nodeEl = e.target.closest('[data-node-id]');
      if (nodeEl) {
        var nid = nodeEl.getAttribute('data-node-id');
        var nObj = findNode(nid);
        if (!nObj) return;

        if (state.tool === 'connect' && canEdit) {
          var nr = Core.Geometry.getNodeRect(nObj);
          state.connectDraft = {
            fromId: nObj.id,
            fromPort: 'auto',
            x1: nr.x + nr.w / 2,
            y1: nr.y + nr.h / 2,
            x2: nr.x + nr.w / 2,
            y2: nr.y + nr.h / 2
          };
          stageEl.classList.add('is-connecting');
          renderEdges();
          return;
        }

        state.selectedEdgeId = null;
        if (e.shiftKey) {
          var pos = state.selectedNodeIds.indexOf(nid);
          if (pos === -1) state.selectedNodeIds.push(nid);
          else state.selectedNodeIds.splice(pos, 1);
        } else if (state.selectedNodeIds.indexOf(nid) === -1) {
          state.selectedNodeIds = [nid];
        }

        renderNodes();
        renderEdges();
        renderInspector();

        if (canEdit && !nObj.locked) {
          var movingIds = state.selectedNodeIds.filter(function (id) {
            var nd = findNode(id);
            return nd && !nd.locked;
          });
          var startPositions = {};
          movingIds.forEach(function (id) {
            var nd = findNode(id);
            startPositions[id] = { x: nd.x || 0, y: nd.y || 0 };
          });
          state.drag = {
            type: 'move-nodes',
            ids: movingIds,
            primaryId: nid,
            startWorld: clientToWorld(e.clientX, e.clientY),
            startPositions: startPositions,
            moved: false
          };
        }
        return;
      }

      // 9. Empty canvas -> start marquee selection
      state.selectedNodeIds = [];
      state.selectedEdgeId = null;
      renderNodes();
      renderEdges();
      renderInspector();

      var rect = getStageRect();
      state.marquee = {
        sx: e.clientX - rect.left,
        sy: e.clientY - rect.top,
        cx: e.clientX - rect.left,
        cy: e.clientY - rect.top,
        startWorld: clientToWorld(e.clientX, e.clientY)
      };
    }

    function onWindowPointerMove(e) {
      if (state.destroyed) return;

      if (isPaintTool(state.tool) && paintEngine && paintEngine.pointerMove(e)) {
        return;
      }

      if (state.connectDraft) {
        var wp = clientToWorld(e.clientX, e.clientY);
        state.connectDraft.x2 = wp.x;
        state.connectDraft.y2 = wp.y;
        renderEdges();
        return;
      }

      if (state.marquee) {
        var rect = getStageRect();
        state.marquee.cx = e.clientX - rect.left;
        state.marquee.cy = e.clientY - rect.top;
        var x = Math.min(state.marquee.sx, state.marquee.cx);
        var y = Math.min(state.marquee.sy, state.marquee.cy);
        var w = Math.abs(state.marquee.cx - state.marquee.sx);
        var h = Math.abs(state.marquee.cy - state.marquee.sy);
        marqueeEl.classList.remove('lb-hidden');
        marqueeEl.style.left = x + 'px';
        marqueeEl.style.top = y + 'px';
        marqueeEl.style.width = w + 'px';
        marqueeEl.style.height = h + 'px';
        return;
      }

      if (!state.drag) return;

      if (state.drag.type === 'pan') {
        board.viewport.x = state.drag.vpX + (e.clientX - state.drag.startX);
        board.viewport.y = state.drag.vpY + (e.clientY - state.drag.startY);
        applyViewportTransform();
        return;
      }

      var curW = clientToWorld(e.clientX, e.clientY);

      if (state.drag.type === 'waypoint') {
        var ed = findEdge(state.drag.edgeId);
        if (ed) {
          var nx = state.snapToGrid ? Core.Geometry.snapToGrid(curW.x, state.gridSize) : curW.x;
          var ny = state.snapToGrid ? Core.Geometry.snapToGrid(curW.y, state.gridSize) : curW.y;
          Core.Edges.moveWaypoint(ed, state.drag.wpIndex, { x: Math.round(nx), y: Math.round(ny) });
          renderEdges();
        }
        return;
      }

      if (state.drag.type === 'move-nodes') {
        var dx = curW.x - state.drag.startWorld.x;
        var dy = curW.y - state.drag.startWorld.y;
        if (!state.drag.moved && Math.hypot(dx, dy) > 2) {
          pushUndo('Перемещение');
          state.drag.moved = true;
        }
        if (!state.drag.moved) return;

        // Smart alignment guides for single node
        var snapDx = dx;
        var snapDy = dy;
        var guides = [];
        if (state.drag.ids.length === 1) {
          var pn = findNode(state.drag.primaryId);
          var sp = state.drag.startPositions[state.drag.primaryId];
          var testRect = { x: sp.x + dx, y: sp.y + dy, w: pn.w || 200, h: pn.h || 100 };
          if (state.snapToGrid) {
            testRect.x = Core.Geometry.snapToGrid(testRect.x, state.gridSize);
            testRect.y = Core.Geometry.snapToGrid(testRect.y, state.gridSize);
          }
          var others = (board.nodes || []).filter(function (o) {
            return !o.hidden && o.id !== pn.id && o.type !== 'frame';
          });
          var align = Core.Geometry.computeSmartAlignmentGuides(testRect, others, 7);
          snapDx = (testRect.x + align.dx) - sp.x;
          snapDy = (testRect.y + align.dy) - sp.y;
          guides = align.guides || [];
        } else if (state.snapToGrid) {
          snapDx = Core.Geometry.snapToGrid(dx, state.gridSize);
          snapDy = Core.Geometry.snapToGrid(dy, state.gridSize);
        }

        state.drag.ids.forEach(function (id) {
          var nd = findNode(id);
          var sp0 = state.drag.startPositions[id];
          if (!nd || !sp0) return;
          nd.x = Math.round(sp0.x + snapDx);
          nd.y = Math.round(sp0.y + snapDy);
          var dom = nodesLayer.querySelector('[data-node-id="' + id + '"]');
          if (dom) {
            dom.style.transform = 'translate(' + nd.x + 'px,' + nd.y + 'px)' + (nd.rotation ? ' rotate(' + nd.rotation + 'deg)' : '');
          }
        });
        renderGuides(guides);
        renderEdges();
        renderMinimap();
        return;
      }

      if (state.drag.type === 'resize') {
        var rNode = findNode(state.drag.nodeId);
        if (!rNode) return;
        var o = state.drag.orig;
        var ddx = curW.x - state.drag.startWorld.x;
        var ddy = curW.y - state.drag.startWorld.y;
        var h = state.drag.handle;
        var meta = Core.Nodes.NODE_TYPES[rNode.type] || { minW: 80, minH: 48 };
        var nx2 = o.x, ny2 = o.y, nw = o.w, nh = o.h;
        if (h.indexOf('e') !== -1) nw = Math.max(meta.minW, o.w + ddx);
        if (h.indexOf('s') !== -1) nh = Math.max(meta.minH, o.h + ddy);
        if (h.indexOf('w') !== -1) {
          nw = Math.max(meta.minW, o.w - ddx);
          nx2 = o.x + (o.w - nw);
        }
        if (h.indexOf('n') !== -1) {
          nh = Math.max(meta.minH, o.h - ddy);
          ny2 = o.y + (o.h - nh);
        }
        rNode.x = Math.round(nx2);
        rNode.y = Math.round(ny2);
        rNode.w = Math.round(nw);
        rNode.h = Math.round(nh);
        renderNodes();
        renderEdges();
        renderMinimap();
        return;
      }

      if (state.drag.type === 'rotate') {
        var rotNode = findNode(state.drag.nodeId);
        if (!rotNode) return;
        var ang = Math.atan2(curW.y - state.drag.cy, curW.x - state.drag.cx) * 180 / Math.PI + 90;
        if (e.shiftKey) ang = Math.round(ang / 15) * 15;
        rotNode.rotation = Math.round(ang);
        renderNodes();
      }
    }

    function onWindowPointerUp(e) {
      if (state.destroyed) return;

      if (isPaintTool(state.tool) && paintEngine) {
        paintEngine.pointerUp(e);
      }

      if (state.connectDraft) {
        var cd = state.connectDraft;
        state.connectDraft = null;
        stageEl.classList.remove('is-connecting');
        var wp = clientToWorld(e.clientX, e.clientY);
        var targetPortEl = e.target && e.target.closest ? e.target.closest('.lb-port') : null;
        var targetNodeEl = e.target && e.target.closest ? e.target.closest('[data-node-id]') : null;
        var targetNode = targetNodeEl ? findNode(targetNodeEl.getAttribute('data-node-id')) : findTopNodeAtWorld(wp.x, wp.y);
        if (targetNode && targetNode.id !== cd.fromId) {
          pushUndo('Создать связь');
          var newEdge = Core.Edges.createEdge(cd.fromId, targetNode.id, {
            fromPort: cd.fromPort || 'auto',
            toPort: targetPortEl ? targetPortEl.getAttribute('data-port') : 'auto',
            label: 'Связь',
            labelMode: 'hover'
          });
          board.edges.push(newEdge);
          state.selectedEdgeId = newEdge.id;
          state.selectedNodeIds = [];
          notifyBoardChange();
          renderInspector();
        }
        renderEdges();
        return;
      }

      if (state.marquee) {
        var endW = clientToWorld(e.clientX, e.clientY);
        var sw = state.marquee.startWorld;
        var mRect = {
          x: Math.min(sw.x, endW.x),
          y: Math.min(sw.y, endW.y),
          w: Math.abs(endW.x - sw.x),
          h: Math.abs(endW.y - sw.y)
        };
        state.marquee = null;
        marqueeEl.classList.add('lb-hidden');
        if (mRect.w > 6 || mRect.h > 6) {
          state.selectedNodeIds = (board.nodes || []).filter(function (n) {
            if (n.hidden || n.type === 'frame') return false;
            return Core.Geometry.rectsIntersect(mRect, Core.Geometry.getNodeRect(n));
          }).map(function (n) { return n.id; });
          renderNodes();
          renderInspector();
        }
        return;
      }

      if (state.drag) {
        var wasPan = state.drag.type === 'pan';
        var changed = state.drag.type !== 'pan' && (state.drag.type !== 'move-nodes' || state.drag.moved);
        state.drag = null;
        stageEl.classList.remove('is-panning');
        renderGuides([]);
        if (wasPan || changed) {
          notifyBoardChange();
          if (changed) renderInspector();
        }
      }
    }

    function onStageDoubleClick(e) {
      // Double-click waypoint -> delete waypoint
      var wpEl = e.target.closest('.lb-edge-wp');
      if (wpEl && perms.canEditNodes && !perms.lockBackground) {
        var ed = findEdge(wpEl.getAttribute('data-edge-id'));
        if (ed) {
          pushUndo('Удалить изгиб');
          Core.Edges.deleteWaypoint(ed, Number(wpEl.getAttribute('data-wp-index')));
          notifyBoardChange();
          renderEdges();
          renderInspector();
        }
        return;
      }

      // Double-click edge hit or edge label -> inline edit edge label
      var edgeEl = e.target.closest('.lb-edge-hit, .lb-edge-label-wrap');
      if (edgeEl) {
        startInlineEdgeLabelEdit(edgeEl.getAttribute('data-edge-id'));
        return;
      }

      // Double-click inline editable field inside a node
      var inlineEl = e.target.closest('[data-inline-field]');
      if (inlineEl) {
        var nodeWrap = inlineEl.closest('[data-node-id]');
        if (nodeWrap) {
          startInlineNodeFieldEdit(nodeWrap.getAttribute('data-node-id'), inlineEl.getAttribute('data-inline-field'), inlineEl);
          return;
        }
      }

      // Double-click image -> open Image Studio
      var imgNodeEl = e.target.closest('[data-node-type="image"]');
      if (imgNodeEl) {
        state.selectedNodeIds = [imgNodeEl.getAttribute('data-node-id')];
        openImageStudioForSelected();
      }
    }

    function onStageWheel(e) {
      e.preventDefault();
      var delta = -e.deltaY;
      var factor = delta > 0 ? 1.09 : 0.915;
      setZoom((board.viewport.zoom || 1) * factor, e.clientX, e.clientY);
    }

    // Hover edge path -> smoothly expand its hover-reveal label!
    function onEdgesMouseOver(e) {
      var hit = e.target.closest('.lb-edge-hit');
      if (!hit) return;
      var eid = hit.getAttribute('data-edge-id');
      if (state.hoveredEdgeId === eid) return;
      state.hoveredEdgeId = eid;
      var wrap = edgeLabelsLayer.querySelector('.lb-edge-label-wrap[data-edge-id="' + eid + '"]');
      if (wrap) wrap.classList.add('is-edge-hovered');
    }

    function onEdgesMouseOut(e) {
      var hit = e.target.closest('.lb-edge-hit');
      if (!hit) return;
      var eid = hit.getAttribute('data-edge-id');
      if (state.hoveredEdgeId === eid) {
        state.hoveredEdgeId = null;
        var wrap = edgeLabelsLayer.querySelector('.lb-edge-label-wrap[data-edge-id="' + eid + '"]');
        if (wrap) wrap.classList.remove('is-edge-hovered');
      }
    }

    // ======================================================================
    // Drag & Drop Files + Clipboard Paste
    // ======================================================================
    function handleIncomingFiles(files, clientX, clientY) {
      if (!perms.canUploadFiles || !perms.canEditNodes) {
        showToast('Загрузка файлов на эту доску запрещена правами доступа', 'warning');
        return;
      }
      if (!Studio || !Studio.handleFileList) return;
      var wp = (clientX != null && clientY != null) ? clientToWorld(clientX, clientY) : getViewportCenterWorld();
      Studio.handleFileList(files, wp, {
        onCreateNode: function (spec) {
          pushUndo('Добавить файл');
          var node = Core.Nodes.createNode(spec.type, spec, ctx);
          node.zIndex = getMaxZIndex() + 1;
          board.nodes.push(node);
          state.selectedNodeIds = [node.id];
          notifyBoardChange();
          renderNodes();
          renderInspector();
          renderMinimap();
          showToast('Добавлено на доску: ' + (spec.title || 'файл'), 'success');
        },
        onImportBoard: function (parsed) {
          try {
            var imported = Core.Store.importBoardJson(parsed);
            if (!isEmbedded) {
              board = imported;
              renderAll();
              fitToContent();
              showToast('Доска импортирована: ' + imported.name, 'success');
            }
          } catch (err) {
            showToast(err.message || 'Ошибка импорта JSON', 'warning');
          }
        },
        onError: function (msg) { showToast(msg, 'warning'); }
      });
    }

    function onPaste(e) {
      if (state.destroyed || state.inlineEditing) return;
      var active = document.activeElement;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)) return;
      if (!shell.contains(active) && active !== document.body) return;
      if (!Studio || !Studio.handleClipboardPaste) return;
      if (!perms.canEditNodes || perms.lockBackground) return;
      Studio.handleClipboardPaste(e, getViewportCenterWorld(), {
        onCreateNode: function (spec) {
          pushUndo('Вставка из буфера');
          var node = Core.Nodes.createNode(spec.type, spec, ctx);
          node.zIndex = getMaxZIndex() + 1;
          board.nodes.push(node);
          state.selectedNodeIds = [node.id];
          notifyBoardChange();
          renderNodes();
          renderInspector();
          renderMinimap();
        },
        onImportBoard: function (parsed) {
          var imported = Core.Store.importBoardJson(parsed);
          if (!isEmbedded) {
            board = imported;
            renderAll();
            fitToContent();
          }
        }
      });
    }

    // ======================================================================
    // Keyboard Shortcuts
    // ======================================================================
    function onKeyDown(e) {
      if (state.destroyed || state.inlineEditing) return;
      var active = document.activeElement;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT' || active.isContentEditable)) {
        return;
      }
      if (!shell.contains(active) && active !== document.body && !shell.matches(':hover')) return;

      if (e.code === 'Space' && !state.spacePressed) {
        state.spacePressed = true;
        updateTopbarControls();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) performRedo();
        else performUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        performRedo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        duplicateSelection();
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (state.selectedNodeIds.length || state.selectedEdgeId) {
          e.preventDefault();
          deleteSelection();
        }
        return;
      }
      if (e.key === 'Escape') {
        closeMenus();
        state.selectedNodeIds = [];
        state.selectedEdgeId = null;
        setTool('select');
        renderNodes();
        renderEdges();
        renderInspector();
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var k = e.key.toLowerCase();
      var map = {
        v: 'select', h: 'hand', c: 'connect',
        b: 'brush', m: 'highlighter', p: 'pencil',
        l: 'laser', e: 'eraser', g: 'fill', i: 'eyedropper',
        n: 'sticky-add', t: 'text-add', f: 'frame-add', r: 'shape-add'
      };
      if (map[k]) {
        e.preventDefault();
        setTool(map[k]);
      }
    }

    function onKeyUp(e) {
      if (e.code === 'Space' && state.spacePressed) {
        state.spacePressed = false;
        updateTopbarControls();
      }
    }

    // ======================================================================
    // Delegated UI Event Listeners (Topbar, Dock, Paint Bar, Inspector, Minimap)
    // ======================================================================
    shell.addEventListener('click', function (e) {
      // Dropdown menu triggers
      var menuBtn = e.target.closest('[data-lb-menu]');
      if (menuBtn) {
        e.stopPropagation();
        toggleMenu(menuBtn.getAttribute('data-lb-menu'));
        return;
      }

      // Switch board
      var swBtn = e.target.closest('[data-switch-board]');
      if (swBtn) {
        var bid = swBtn.getAttribute('data-switch-board');
        closeMenus();
        switchBoardById(bid);
        return;
      }

      // Auto-layout
      var layBtn = e.target.closest('[data-lb-layout]');
      if (layBtn) {
        closeMenus();
        if (!perms.canEditNodes || perms.lockBackground) return;
        pushUndo('Авто-раскладка');
        Core.Nodes.applyAutoLayout(board.nodes, board.edges, layBtn.getAttribute('data-lb-layout'));
        notifyBoardChange();
        renderNodes();
        renderEdges();
        fitToContent();
        return;
      }

      // Export & Version actions
      var expBtn = e.target.closest('[data-lb-export]');
      if (expBtn) {
        var act = expBtn.getAttribute('data-lb-export');
        closeMenus();
        handleExportAction(act);
        return;
      }

      // Topbar actions
      var actBtn = e.target.closest('[data-lb-act]');
      if (actBtn) {
        var a = actBtn.getAttribute('data-lb-act');
        closeMenus();
        if (a === 'undo') performUndo();
        else if (a === 'redo') performRedo();
        else if (a === 'templates') openTemplatesModal();
        else if (a === 'new-board') {
          board = Core.Store.createBoard({ templateId: 'blank', name: 'Новая доска ' + (Core.Store.listBoards().length + 1) }, ctx);
          state.selectedNodeIds = [];
          state.selectedEdgeId = null;
          renderAll();
        } else if (a === 'dup-board') {
          var dup = Core.Store.duplicateBoard(board.id);
          if (dup) { board = dup; renderAll(); showToast('Доска продублирована', 'success'); }
        } else if (a === 'del-board') {
          board = Core.Store.deleteBoard(board.id);
          state.selectedNodeIds = [];
          state.selectedEdgeId = null;
          renderAll();
          showToast('Доска удалена', 'info');
        } else if (a === 'toggle-grid') {
          state.gridMode = state.gridMode === 'dots' ? 'lines' : (state.gridMode === 'lines' ? 'none' : 'dots');
          board.settings = board.settings || {};
          board.settings.gridVisible = state.gridMode !== 'none';
          updateTopbarControls();
          schedulePersist();
        } else if (a === 'toggle-snap') {
          state.snapToGrid = !state.snapToGrid;
          board.settings = board.settings || {};
          board.settings.snapToGrid = state.snapToGrid;
          updateTopbarControls();
          schedulePersist();
        } else if (a === 'toggle-inspector') {
          state.inspectorOpen = !state.inspectorOpen;
          renderInspector();
          if (paintEngine) setTimeout(function () { paintEngine.resize(); }, 220);
        } else if (a === 'open-crm-tab') {
          state.inspectorOpen = true;
          state.inspectorTab = 'crm';
          renderInspector();
        } else if (a === 'sync-all-live') {
          Core.Nodes.syncBoardLiveNodes(board, ctx);
          renderNodes();
          showToast('Все живые отчёты CRM обновлены', 'success');
        } else if (a === 'save-to-workspace') {
          if (typeof cfg.onSaveToWorkspace === 'function') {
            cfg.onSaveToWorkspace(Core.Utils.deepClone(board));
          } else {
            var sid = saveExternalBoard(board, { name: board.name });
            showToast('Сохранено в «Связи и Доски» (' + sid + ')', 'success');
          }
        }
        return;
      }

      // Dock tool buttons
      var toolBtn = e.target.closest('[data-lb-tool]');
      if (toolBtn && !toolBtn.disabled) {
        setTool(toolBtn.getAttribute('data-lb-tool'));
        return;
      }

      // Zoom controls
      var zoomBtn = e.target.closest('[data-lb-zoom]');
      if (zoomBtn) {
        var zact = zoomBtn.getAttribute('data-lb-zoom');
        if (zact === 'fit') fitToContent();
        else if (zact === '50') setZoom(0.5);
        else if (zact === '100') setZoom(1);
        else if (zact === 'in') setZoom((board.viewport.zoom || 1) * 1.18);
        else if (zact === 'out') setZoom((board.viewport.zoom || 1) / 1.18);
        return;
      }

      // Inspector tabs
      var itab = e.target.closest('[data-lb-itab]');
      if (itab) {
        state.inspectorTab = itab.getAttribute('data-lb-itab');
        renderInspector();
        return;
      }

      // Paint bar clicks
      var pCol = e.target.closest('[data-paint-color]');
      if (pCol && paintEngine) {
        paintEngine.setColor(pCol.getAttribute('data-paint-color'));
        renderPaintBar();
        return;
      }
      if (e.target.closest('[data-paint-clear-own]')) {
        pushUndo('Очистить штрихи');
        if (perms.canDeleteOthers) {
          board.strokes = [];
        } else {
          board.strokes = (board.strokes || []).filter(function (s) { return s.authorId !== author.id; });
        }
        if (paintEngine) paintEngine.render();
        notifyBoardChange();
        renderMinimap();
        return;
      }

      // Inspector button clicks
      handleInspectorClick(e);
    });

    shell.addEventListener('input', function (e) {
      var t = e.target;
      if (paintEngine) {
        if (t.hasAttribute('data-paint-custom-color')) {
          paintEngine.setColor(t.value);
          renderPaintBar();
          return;
        }
        if (t.hasAttribute('data-paint-width')) {
          paintEngine.setWidth(Number(t.value));
          var lblW = t.nextElementSibling;
          if (lblW) lblW.textContent = t.value + 'px';
          return;
        }
        if (t.hasAttribute('data-paint-opacity')) {
          paintEngine.setOpacity(Number(t.value) / 100);
          var lblO = t.nextElementSibling;
          if (lblO) lblO.textContent = t.value + '%';
          return;
        }
        if (t.hasAttribute('data-paint-smooth')) {
          paintEngine.setSmoothing(t.checked);
          return;
        }
      }
      handleInspectorInput(e);
    });

    shell.addEventListener('change', function (e) {
      handleInspectorChange(e);
    });

    function handleInspectorClick(e) {
      var target = e.target;
      var canEdit = perms.canEditNodes && !perms.lockBackground;

      // CRM Palette add
      var crmAdd = target.closest('[data-crm-add]');
      if (crmAdd) {
        if (!canEdit) return;
        var kind = crmAdd.getAttribute('data-crm-add');
        var id = crmAdd.getAttribute('data-crm-id');
        var c = getViewportCenterWorld();
        var pos = { x: Math.round(c.x - 140 + (Math.random() - 0.5) * 40), y: Math.round(c.y - 80 + (Math.random() - 0.5) * 40), zIndex: getMaxZIndex() + 1 };
        var created = null;
        if (kind === 'person') created = Core.Nodes.createPersonNode(id, pos, ctx);
        else if (kind === 'report') {
          created = Core.Nodes.createReportNode(
            crmAdd.getAttribute('data-crm-source'),
            crmAdd.getAttribute('data-crm-chart'),
            Object.assign({}, pos, { data: { title: crmAdd.getAttribute('data-crm-title') } }),
            ctx
          );
        } else if (kind === 'task') created = Core.Nodes.createTaskNode(id, pos, ctx);
        else if (kind === 'ticket') created = Core.Nodes.createTicketNode(id, pos, ctx);
        else if (kind === 'space') created = Core.Nodes.createSpaceNode(id, pos, ctx);
        else if (kind === 'table' || kind === 'checklist') created = Core.Nodes.createNode(kind, pos, ctx);
        if (created) {
          pushUndo('Добавить CRM-элемент');
          board.nodes.push(created);
          state.selectedNodeIds = [created.id];
          state.selectedEdgeId = null;
          notifyBoardChange();
          renderNodes();
          renderMinimap();
          showToast('Добавлено на доску', 'success');
        }
        return;
      }

      // Layer list actions
      var layerAct = target.closest('[data-layer-act]');
      if (layerAct) {
        e.stopPropagation();
        var lid = layerAct.getAttribute('data-id');
        var act = layerAct.getAttribute('data-layer-act');
        var ln = findNode(lid);
        if (!ln) return;
        pushUndo('Слой');
        if (act === 'up') ln.zIndex = (ln.zIndex || 1) + 2;
        else if (act === 'down') ln.zIndex = Math.max(0, (ln.zIndex || 1) - 2);
        else if (act === 'hide') ln.hidden = !ln.hidden;
        else if (act === 'lock') ln.locked = !ln.locked;
        else if (act === 'del' && canEdit) {
          board.nodes = board.nodes.filter(function (n) { return n.id !== lid; });
          board.edges = board.edges.filter(function (ed) { return ed.from !== lid && ed.to !== lid; });
          state.selectedNodeIds = state.selectedNodeIds.filter(function (x) { return x !== lid; });
        }
        notifyBoardChange();
        renderNodes();
        renderEdges();
        renderInspector();
        renderMinimap();
        return;
      }

      var layerRow = target.closest('[data-layer-id]');
      if (layerRow) {
        state.selectedNodeIds = [layerRow.getAttribute('data-layer-id')];
        state.selectedEdgeId = null;
        renderNodes();
        renderEdges();
        renderInspector();
        return;
      }

      if (!canEdit) return;

      // Multi-align
      var alignBtn = target.closest('[data-align]');
      if (alignBtn) {
        pushUndo('Выравнивание');
        Core.Nodes.alignNodes(board.nodes, state.selectedNodeIds, alignBtn.getAttribute('data-align'));
        notifyBoardChange();
        renderNodes();
        renderEdges();
        return;
      }

      if (target.closest('[data-insp-group-frame]')) { groupSelectedIntoFrame(); return; }
      if (target.closest('[data-insp-del-nodes]') || target.closest('[data-insp-del-edge]')) { deleteSelection(); return; }
      if (target.closest('[data-node-dup]')) { duplicateSelection(); return; }

      // Edge buttons
      if (state.selectedEdgeId) {
        var ed = findEdge(state.selectedEdgeId);
        if (!ed) return;
        var prBtn = target.closest('[data-edge-preset]');
        if (prBtn) {
          pushUndo('Пресет связи');
          Core.Edges.applyRelationPreset(ed, prBtn.getAttribute('data-edge-preset'));
          notifyBoardChange();
          renderEdges();
          renderInspector();
          return;
        }
        var epBtn = target.closest('[data-edge-prop]');
        if (epBtn) {
          pushUndo('Стиль связи');
          ed[epBtn.getAttribute('data-edge-prop')] = epBtn.getAttribute('data-val');
          notifyBoardChange();
          renderEdges();
          renderInspector();
          return;
        }
        if (target.closest('[data-edge-reset-wp]')) {
          pushUndo('Сброс изгибов');
          Core.Edges.resetWaypoints(ed);
          notifyBoardChange();
          renderEdges();
          renderInspector();
          return;
        }
      }

      // Single node inspector buttons
      var node = state.selectedNodeIds.length === 1 ? findNode(state.selectedNodeIds[0]) : null;
      if (!node) return;

      var accBtn = target.closest('[data-node-accent]');
      if (accBtn) {
        pushUndo('Цвет акцента');
        node.style = node.style || {};
        node.style.accentColor = accBtn.getAttribute('data-node-accent');
        notifyBoardChange();
        renderNodes();
        renderInspector();
        return;
      }
      var fillBtn = target.closest('[data-node-fill]');
      if (fillBtn) {
        pushUndo('Цвет заливки');
        node.style = node.style || {};
        node.style.fill = fillBtn.getAttribute('data-node-fill');
        notifyBoardChange();
        renderNodes();
        return;
      }
      var pPreset = target.closest('[data-person-preset]');
      if (pPreset) {
        pushUndo('Стиль карточки');
        var prId = pPreset.getAttribute('data-person-preset');
        node.data.preset = prId;
        var meta = Core.Nodes.PERSON_PRESETS.find(function (p) { return p.id === prId; });
        if (meta) { node.w = meta.w; node.h = meta.h; }
        notifyBoardChange();
        renderNodes();
        renderEdges();
        renderInspector();
        return;
      }
      var rChart = target.closest('[data-report-chart]');
      if (rChart) {
        pushUndo('Тип графика');
        node.data.chartType = rChart.getAttribute('data-report-chart');
        notifyBoardChange();
        renderNodes();
        renderInspector();
        return;
      }
      if (target.closest('[data-report-sync]')) {
        Core.Nodes.syncNodeLiveData(node, ctx);
        notifyBoardChange();
        renderNodes();
        showToast('Данные отчёта синхронизированы', 'success');
        return;
      }
      if (target.closest('[data-img-open-studio]')) {
        openImageStudioForSelected();
        return;
      }
      var mkBtn = target.closest('[data-img-mask]');
      if (mkBtn) {
        pushUndo('Маска изображения');
        node.data.mask = mkBtn.getAttribute('data-img-mask');
        notifyBoardChange();
        renderNodes();
        renderInspector();
        return;
      }
      var flBtn = target.closest('[data-img-flip]');
      if (flBtn) {
        pushUndo('Отражение');
        var fk = flBtn.getAttribute('data-img-flip');
        node.data[fk] = !node.data[fk];
        notifyBoardChange();
        renderNodes();
        return;
      }
      if (target.closest('[data-img-rot90]')) {
        pushUndo('Поворот 90°');
        node.rotation = ((Number(node.rotation) || 0) + 90) % 360;
        notifyBoardChange();
        renderNodes();
        return;
      }
      if (target.closest('[data-img-shadow]')) {
        pushUndo('Тень');
        node.style = node.style || {};
        node.style.shadow = node.style.shadow === false;
        notifyBoardChange();
        renderNodes();
        renderInspector();
        return;
      }
      if (target.closest('[data-node-toggle="locked"]')) {
        node.locked = !node.locked;
        notifyBoardChange();
        renderNodes();
        renderInspector();
      }
    }

    function handleInspectorInput(e) {
      var t = e.target;
      if (t.hasAttribute('data-crm-search')) {
        state.crmQuery = t.value;
        renderInspectorCrmCatalog();
        var inp = inspectorBodyEl.querySelector('[data-crm-search]');
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
        return;
      }
      if (t.hasAttribute('data-board-name-input')) {
        board.name = t.value;
        if (boardNameEl) boardNameEl.textContent = board.name || 'Без названия';
        schedulePersist();
        return;
      }
      if (!perms.canEditNodes || perms.lockBackground) return;

      if (state.selectedEdgeId) {
        var ed = findEdge(state.selectedEdgeId);
        if (!ed) return;
        if (t.hasAttribute('data-edge-field')) {
          ed[t.getAttribute('data-edge-field')] = t.value;
          notifyBoardChange();
          renderEdges();
          return;
        }
        if (t.hasAttribute('data-edge-range')) {
          var rk = t.getAttribute('data-edge-range');
          ed[rk] = rk === 'labelPos' ? Number(t.value) / 100 : Number(t.value);
          notifyBoardChange();
          renderEdges();
          return;
        }
      }

      var node = state.selectedNodeIds.length === 1 ? findNode(state.selectedNodeIds[0]) : null;
      if (!node) return;
      node.data = node.data || {};
      node.style = node.style || {};

      if (t.hasAttribute('data-node-geom')) {
        var gk = t.getAttribute('data-node-geom');
        node[gk] = Math.max(48, Number(t.value) || 100);
        notifyBoardChange();
        renderNodes();
        renderEdges();
      } else if (t.hasAttribute('data-node-data')) {
        node.data[t.getAttribute('data-node-data')] = t.value;
        notifyBoardChange();
        renderNodes();
      } else if (t.hasAttribute('data-person-tags')) {
        node.data.tags = t.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
        notifyBoardChange();
        renderNodes();
      } else if (t.hasAttribute('data-node-style')) {
        var sk = t.getAttribute('data-node-style');
        node.style[sk] = sk === 'fontSize' ? Number(t.value) : t.value;
        notifyBoardChange();
        renderNodes();
      } else if (t.hasAttribute('data-img-filter')) {
        node.data.filters = Object.assign({ brightness: 100, contrast: 100, saturate: 100, blur: 0 }, node.data.filters || {});
        node.data.filters[t.getAttribute('data-img-filter')] = Number(t.value);
        notifyBoardChange();
        renderNodes();
      } else if (t.hasAttribute('data-img-opacity')) {
        node.style.opacity = clamp(Number(t.value) / 100, 0.1, 1);
        notifyBoardChange();
        renderNodes();
      } else if (t.hasAttribute('data-img-radius')) {
        node.style.borderRadius = Number(t.value) || 0;
        notifyBoardChange();
        renderNodes();
      } else if (t.hasAttribute('data-custom-series')) {
        node.data.customSeries = t.value.split('\n').map(function (line) {
          var idx = line.indexOf(':');
          if (idx === -1) return null;
          return { label: line.slice(0, idx).trim() || 'Item', value: Number(line.slice(idx + 1).trim()) || 0 };
        }).filter(Boolean);
        notifyBoardChange();
        renderNodes();
      }
    }

    function handleInspectorChange(e) {
      var t = e.target;
      if (!perms.canEditNodes || perms.lockBackground) return;
      var node = state.selectedNodeIds.length === 1 ? findNode(state.selectedNodeIds[0]) : null;
      if (!node) return;
      if (t.hasAttribute('data-person-swap')) {
        pushUndo('Замена сотрудника');
        Core.Nodes.reassignPersonNode(node, t.value, ctx);
        notifyBoardChange();
        renderNodes();
        renderInspector();
      } else if (t.hasAttribute('data-person-field')) {
        pushUndo('Поля карточки');
        node.data.visibleFields = Object.assign({ avatar: true, role: true, status: true, department: true, kpi: false, tags: false, note: false, handle: false }, node.data.visibleFields || {});
        node.data.visibleFields[t.getAttribute('data-person-field')] = !!t.checked;
        notifyBoardChange();
        renderNodes();
      } else if (t.hasAttribute('data-report-source')) {
        pushUndo('Источник отчёта');
        node.data.source = t.value;
        if (t.value !== 'custom') Core.Nodes.syncNodeLiveData(node, ctx);
        notifyBoardChange();
        renderNodes();
        renderInspector();
      }
    }

    function handleExportAction(act) {
      if (!perms.canExport && act !== 'snapshot-save' && act !== 'snapshot-list') {
        showToast('Экспорт ограничен настройками доступа', 'warning');
        return;
      }
      if (act === 'snapshot-save') {
        Core.Store.saveSnapshot(board.id, '', author.name);
        showToast('Снимок версии сохранён', 'success');
        return;
      }
      if (act === 'snapshot-list') {
        openSnapshotsModal();
        return;
      }
      if (act === 'import-json') {
        jsonInputEl.click();
        return;
      }
      if (!Studio) return;
      if (act === 'png-2x') {
        Studio.exportPng(board, { scale: 2, background: 'theme' }).then(function (res) {
          res.download();
          showToast('PNG (2x HD) сохранён', 'success');
        });
      } else if (act === 'png-transparent') {
        Studio.exportPng(board, { scale: 2, background: 'transparent' }).then(function (res) {
          res.download((board.name || 'laconio-board') + '-transparent.png');
          showToast('PNG с прозрачным фоном сохранён', 'success');
        });
      } else if (act === 'svg') {
        var sv = Studio.exportSvg(board, { background: 'theme' });
        sv.download();
        showToast('Векторный SVG сохранён', 'success');
      } else if (act === 'json') {
        Studio.exportJson(board);
        showToast('Резервная копия JSON сохранена', 'success');
      } else if (act === 'send-chat') {
        if (typeof cfg.onSendToChat === 'function') {
          Studio.exportPng(board, { scale: 2, background: 'theme' }).then(function (res) {
            cfg.onSendToChat(res.dataUrl, 'Снимок доски «' + (board.name || 'Доска') + '»');
          });
        } else {
          Studio.sendSnapshotToChat(board);
        }
      }
    }

    function switchBoardById(id) {
      if (isEmbedded) return false;
      var target = Core.Store.getBoard(id);
      if (!target) return false;
      Core.Store.setActiveBoardId(target.id);
      board = target;
      try { Core.Nodes.syncBoardLiveNodes(board, ctx); } catch (_) {}
      state.selectedNodeIds = [];
      state.selectedEdgeId = null;
      renderAll();
      if (Core.MediaDB) {
        Core.MediaDB.hydrateBoardMedia(board).then(function () {
          if (!state.destroyed) renderNodes();
        }).catch(function () {});
      }
      return true;
    }

    // File & JSON input handlers
    fileInputEl.addEventListener('change', function () {
      if (fileInputEl.files && fileInputEl.files.length) {
        handleIncomingFiles(fileInputEl.files);
        fileInputEl.value = '';
      }
    });

    jsonInputEl.addEventListener('change', function () {
      var f = jsonInputEl.files && jsonInputEl.files[0];
      if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        try {
          var imported = Core.Store.importBoardJson(r.result);
          if (isEmbedded) {
            pushUndo('Импорт JSON');
            board.nodes = imported.nodes;
            board.edges = imported.edges;
            board.strokes = imported.strokes;
          } else {
            board = imported;
          }
          renderAll();
          fitToContent();
          showToast('Доска импортирована: ' + imported.name, 'success');
        } catch (err) {
          showToast(err.message || 'Ошибка чтения JSON', 'warning');
        }
        jsonInputEl.value = '';
      };
      r.readAsText(f);
    });

    // Drag & Drop onto canvas
    stageEl.addEventListener('dragover', function (e) {
      e.preventDefault();
      stageEl.classList.add('is-dragover');
    });
    stageEl.addEventListener('dragleave', function (e) {
      if (e.target === stageEl) stageEl.classList.remove('is-dragover');
    });
    stageEl.addEventListener('drop', function (e) {
      e.preventDefault();
      stageEl.classList.remove('is-dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        handleIncomingFiles(e.dataTransfer.files, e.clientX, e.clientY);
      }
    });

    // Minimap click to jump viewport
    minimapEl.addEventListener('pointerdown', function (e) {
      var mt = minimapCanvas._mapTransform;
      if (!mt) return;
      var mr = minimapCanvas.getBoundingClientRect();
      var wx = ((e.clientX - mr.left) - mt.ox) / mt.sc;
      var wy = ((e.clientY - mr.top) - mt.oy) / mt.sc;
      var sr = getStageRect();
      var z = board.viewport.zoom || 1;
      board.viewport.x = sr.width / 2 - wx * z;
      board.viewport.y = sr.height / 2 - wy * z;
      applyViewportTransform();
    });

    // Attach core listeners
    stageEl.addEventListener('pointerdown', onStagePointerDown);
    stageEl.addEventListener('dblclick', onStageDoubleClick);
    stageEl.addEventListener('wheel', onStageWheel, { passive: false });
    edgesSvg.addEventListener('mouseover', onEdgesMouseOver);
    edgesSvg.addEventListener('mouseout', onEdgesMouseOut);

    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('paste', onPaste);

    var ro = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(function () {
        if (state.destroyed) return;
        if (isEmbedded) {
          var narrow = shell.clientWidth > 0 && shell.clientWidth < 860;
          shell.classList.toggle('is-compact', narrow || !!cfg.compactMode);
        }
        if (paintEngine) paintEngine.resize();
        renderMinimap();
      });
      ro.observe(stageEl);
    }

    // Initial render
    renderAll();

    // Public controller for this instance
    return {
      destroy: function () {
        if (state.destroyed) return;
        state.destroyed = true;
        if (persistTimer) clearTimeout(persistTimer);
        if (ro) try { ro.disconnect(); } catch (_) {}
        if (paintEngine) paintEngine.detach();
        window.removeEventListener('pointermove', onWindowPointerMove);
        window.removeEventListener('pointerup', onWindowPointerUp);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('paste', onPaste);
        ['lb-templates-modal', 'lb-snapshots-modal', 'lbs-image-studio-modal'].forEach(function (mid) {
          var m = document.getElementById(mid);
          if (m) m.remove();
        });
        if (shell.parentNode) shell.parentNode.removeChild(shell);
      },
      openBoardById: switchBoardById,
      addImageLayer: function (dataUrl, meta) {
        return addImageFromDataUrl(dataUrl, meta);
      },
      addScreenCapture: function (dataUrl, meta) {
        return addImageFromDataUrl(dataUrl, Object.assign({ caption: 'Кадр экрана' }, meta || {}));
      },
      setPermissions: function (nextPerms) {
        perms = Object.assign({}, perms, nextPerms || {});
        if (!perms.canDraw && isPaintTool(state.tool)) {
          state.tool = perms.canEditNodes ? 'select' : 'hand';
        }
        if (!perms.canEditNodes && perms.canDraw && state.tool === 'select') {
          state.tool = 'brush';
          if (paintEngine) paintEngine.setTool('brush');
        }
        updateTopbarControls();
        renderNodes();
        renderEdges();
        renderInspector();
      },
      setRemoteCursors: function (cursors) {
        state.remoteCursors = Array.isArray(cursors) ? cursors : [];
        renderRemoteCursors();
      },
      clearStrokesByOthers: function (hostId) {
        var keepId = hostId || author.id;
        pushUndo('Очистить чужие штрихи');
        board.strokes = (board.strokes || []).filter(function (s) {
          return s.authorId === keepId;
        });
        if (paintEngine) paintEngine.render();
        notifyBoardChange();
        renderMinimap();
      },
      getBoardData: function () {
        return Core.Utils.deepClone(board);
      },
      exportPng: function (opts) {
        return Studio ? Studio.exportPng(board, opts) : Promise.resolve(null);
      },
      setTool: function (tool) {
        setTool(tool);
      }
    };
  }

  /* ========================================================================
     Public Module API -> window.LaconioBoards
     ======================================================================== */
  function saveExternalBoard(boardData, opts) {
    var Core = getCore();
    if (!Core || !Core.Store) return null;
    Core.Store.init();
    var res = Core.Store.saveExternalBoard(boardData, opts || {});
    return res && res.id ? res.id : null;
  }

  function getBoardsList() {
    var Core = getCore();
    if (!Core || !Core.Store) return [];
    Core.Store.init();
    return Core.Store.listBoards();
  }

  function openBoardById(id) {
    var Core = getCore();
    if (Core && Core.Store && id) {
      Core.Store.init();
      Core.Store.setActiveBoardId(id);
    }
    if (mainWorkspaceInstance && typeof mainWorkspaceInstance.openBoardById === 'function') {
      return mainWorkspaceInstance.openBoardById(id);
    }
    return false;
  }

  global.LaconioBoards = {
    render: function (container, ctx) {
      if (mainWorkspaceInstance) {
        try { mainWorkspaceInstance.destroy(); } catch (_) {}
        mainWorkspaceInstance = null;
      }
      mainWorkspaceInstance = createBoardInstance(container, {
        embedded: false,
        ctx: ctx
      });
      return mainWorkspaceInstance;
    },
    destroy: function () {
      if (mainWorkspaceInstance) {
        try { mainWorkspaceInstance.destroy(); } catch (_) {}
        mainWorkspaceInstance = null;
      }
    },
    mountEmbedded: function (container, opts) {
      return createBoardInstance(container, Object.assign({}, opts || {}, { embedded: true }));
    },
    saveExternalBoard: saveExternalBoard,
    getBoardsList: getBoardsList,
    openBoardById: openBoardById
  };
})(window);
