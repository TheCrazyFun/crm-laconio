/* ==========================================================================
   CRM Laconio — Unified Boards & Relations Engine (Core: Store, MediaDB, Geometry, Templates)
   File: boards-core.js (Classic Browser IIFE — no ES module import/export)

   Exposes window.LaconioBoardsCore:
   ├── Utils
   │   ├── uid(prefix)
   │   ├── deepClone(obj)
   │   ├── escHtml(str)
   │   ├── clamp(val, min, max)
   │   ├── formatNum(n), formatMoney(n, currency)
   │   ├── getTheme(ctx)
   │   └── normalizeBoard(board)
   ├── MediaDB (IndexedDB 'LaconioBoardsMediaDB' with in-memory fallback)
   │   ├── put(id, data, meta) -> Promise<string>
   │   ├── get(id) -> Promise<{ id, data, meta, savedAt } | null>
   │   ├── remove(id) -> Promise<boolean>
   │   ├── listIds() -> Promise<string[]>
   │   ├── hydrateBoardMedia(board) -> Promise<board>
   │   └── dehydrateBoardForStorage(board) -> { boardForStorage, pendingPuts }
   ├── Geometry
   │   ├── screenToWorld(sx, sy, viewport, containerRect)
   │   ├── worldToScreen(wx, wy, viewport, containerRect)
   │   ├── snapToGrid(value, gridSize)
   │   ├── snapPoint(pt, gridSize)
   │   ├── getNodeRect(node)
   │   ├── getBounds(nodes, padding)
   │   ├── fitViewportToNodes(nodes, viewW, viewH, padding, maxZoom)
   │   ├── rectsIntersect(a, b)
   │   ├── pointInRect(px, py, rect)
   │   └── computeSmartAlignmentGuides(movingRect, otherNodes, threshold)
   ├── Templates
   │   ├── LIST (6 localized Russian templates)
   │   └── build(templateId, ctx, customName)
   ├── Store (localStorage 'crm_laconio_boards_v1' + Undo/Redo 60 steps + Snapshots)
   │   ├── init(ctx)
   │   ├── listBoards()
   │   ├── getActiveBoardId(), setActiveBoardId(id)
   │   ├── getBoard(id)
   │   ├── createBoard(opts, ctx)
   │   ├── saveBoard(board, opts)
   │   ├── saveExternalBoard(boardData, opts)
   │   ├── duplicateBoard(id, newName)
   │   ├── deleteBoard(id)
   │   ├── renameBoard(id, name)
   │   ├── pushHistory(boardIdOrBoard, boardSnapshotOrLabel, label)
   │   ├── undo(boardId), redo(boardId), canUndo(boardId), canRedo(boardId), clearHistory(boardId)
   │   ├── saveSnapshot(boardId, label, authorName)
   │   ├── listSnapshots(boardId)
   │   ├── restoreSnapshot(boardId, snapshotId)
   │   ├── deleteSnapshot(boardId, snapshotId)
   │   ├── exportBoardJson(boardId)
   │   ├── importBoardJson(jsonOrObj, opts)
   │   └── subscribe(listener)
   ├── Nodes (attached by boards-nodes.js)
   └── Edges (attached by boards-edges.js)
   ========================================================================== */

(function (global) {
  'use strict';

  var Core = (global.LaconioBoardsCore = global.LaconioBoardsCore || {});

  var STORAGE_KEY = 'crm_laconio_boards_v1';
  var MEDIA_DB_NAME = 'LaconioBoardsMediaDB';
  var MEDIA_DB_VERSION = 1;
  var MEDIA_STORE_NAME = 'blobs';
  var MAX_HISTORY = 60;
  var MAX_SNAPSHOTS = 30;
  var INLINE_DATAURL_THRESHOLD = 95000; // ~95 KB stays inline; larger offloaded to IndexedDB

  // =========================================================================
  // 1. Utilities
  // =========================================================================

  var uidCounter = 0;

  function uid(prefix) {
    uidCounter = (uidCounter + 1) % 100000;
    var rnd = Math.random().toString(36).slice(2, 7);
    var ts = Date.now().toString(36).slice(-5);
    return (prefix || 'id') + '_' + ts + '_' + rnd + uidCounter.toString(36);
  }

  function deepClone(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch (_) {
      if (Array.isArray(obj)) return obj.map(deepClone);
      var out = {};
      Object.keys(obj).forEach(function (k) {
        out[k] = deepClone(obj[k]);
      });
      return out;
    }
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function clamp(val, min, max) {
    var n = Number(val);
    if (!isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  function formatNum(n) {
    var num = Number(n);
    if (!isFinite(num)) return '0';
    return Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function formatMoney(n, currency) {
    var sym = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : '₽';
    var num = Number(n) || 0;
    var sign = num < 0 ? '−' : '';
    var abs = Math.abs(num);
    if (currency === 'USD' || currency === 'EUR') {
      return sign + sym + formatNum(abs);
    }
    return sign + formatNum(abs) + ' ' + sym;
  }

  function getTheme(ctx) {
    if (ctx && (ctx.theme === 'light' || ctx.theme === 'dark')) return ctx.theme;
    try {
      var attr = global.document && global.document.documentElement
        ? global.document.documentElement.getAttribute('data-theme')
        : null;
      if (attr === 'light' || attr === 'dark') return attr;
    } catch (_) {}
    return 'dark';
  }

  function defaultBoardSettings() {
    return {
      gridEnabled: true,
      gridSize: 20,
      snapToGrid: true,
      showSmartGuides: true,
      showMinimap: true,
      background: 'dots' // 'dots' | 'grid' | 'solid'
    };
  }

  function normalizeBoard(raw) {
    var b = raw && typeof raw === 'object' ? raw : {};
    var now = new Date().toISOString();
    var vp = b.viewport && typeof b.viewport === 'object' ? b.viewport : {};
    var st = Object.assign(defaultBoardSettings(), b.settings || {});
    return {
      id: b.id || uid('board'),
      name: b.name || 'Новая доска',
      description: b.description || '',
      templateId: b.templateId || 'blank',
      folder: b.folder || 'Общие',
      tags: Array.isArray(b.tags) ? b.tags.slice() : [],
      sourceChannelName: b.sourceChannelName || null,
      createdAt: b.createdAt || now,
      updatedAt: b.updatedAt || now,
      viewport: {
        x: isFinite(Number(vp.x)) ? Number(vp.x) : 80,
        y: isFinite(Number(vp.y)) ? Number(vp.y) : 60,
        zoom: clamp(vp.zoom == null ? 0.92 : vp.zoom, 0.12, 4)
      },
      settings: st,
      nodes: Array.isArray(b.nodes) ? b.nodes : [],
      edges: Array.isArray(b.edges) ? b.edges : [],
      strokes: Array.isArray(b.strokes) ? b.strokes : [],
      snapshots: Array.isArray(b.snapshots) ? b.snapshots : []
    };
  }

  Core.Utils = {
    uid: uid,
    deepClone: deepClone,
    escHtml: escHtml,
    clamp: clamp,
    formatNum: formatNum,
    formatMoney: formatMoney,
    getTheme: getTheme,
    normalizeBoard: normalizeBoard
  };

  // =========================================================================
  // 2. IndexedDB Media Store ('LaconioBoardsMediaDB')
  // =========================================================================

  var mediaMemoryCache = {};
  var mediaDbPromise = null;

  function openMediaDB() {
    if (mediaDbPromise) return mediaDbPromise;
    mediaDbPromise = new Promise(function (resolve) {
      try {
        var idb = global.indexedDB;
        if (!idb) return resolve(null);
        var req = idb.open(MEDIA_DB_NAME, MEDIA_DB_VERSION);
        req.onupgradeneeded = function (e) {
          var db = e.target.result;
          if (!db.objectStoreNames.contains(MEDIA_STORE_NAME)) {
            db.createObjectStore(MEDIA_STORE_NAME, { keyPath: 'id' });
          }
        };
        req.onsuccess = function (e) {
          resolve(e.target.result);
        };
        req.onerror = function () {
          resolve(null);
        };
      } catch (_) {
        resolve(null);
      }
    });
    return mediaDbPromise;
  }

  function mediaPut(id, data, meta) {
    var mediaId = id || uid('media');
    var record = {
      id: mediaId,
      data: data,
      meta: meta || {},
      savedAt: new Date().toISOString()
    };
    mediaMemoryCache[mediaId] = record;
    return openMediaDB().then(function (db) {
      if (!db) return mediaId;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(MEDIA_STORE_NAME, 'readwrite');
          tx.objectStore(MEDIA_STORE_NAME).put(record);
          tx.oncomplete = function () { resolve(mediaId); };
          tx.onerror = function () { resolve(mediaId); };
        } catch (_) {
          resolve(mediaId);
        }
      });
    });
  }

  function mediaGet(id) {
    if (!id) return Promise.resolve(null);
    if (mediaMemoryCache[id]) {
      return Promise.resolve(mediaMemoryCache[id]);
    }
    return openMediaDB().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(MEDIA_STORE_NAME, 'readonly');
          var req = tx.objectStore(MEDIA_STORE_NAME).get(id);
          req.onsuccess = function () {
            var res = req.result || null;
            if (res) mediaMemoryCache[id] = res;
            resolve(res);
          };
          req.onerror = function () { resolve(null); };
        } catch (_) {
          resolve(null);
        }
      });
    });
  }

  function mediaRemove(id) {
    if (!id) return Promise.resolve(false);
    delete mediaMemoryCache[id];
    return openMediaDB().then(function (db) {
      if (!db) return true;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(MEDIA_STORE_NAME, 'readwrite');
          tx.objectStore(MEDIA_STORE_NAME).delete(id);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (_) {
          resolve(false);
        }
      });
    });
  }

  function mediaListIds() {
    return openMediaDB().then(function (db) {
      if (!db) return Object.keys(mediaMemoryCache);
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(MEDIA_STORE_NAME, 'readonly');
          var req = tx.objectStore(MEDIA_STORE_NAME).getAllKeys();
          req.onsuccess = function () {
            resolve(Array.isArray(req.result) ? req.result : Object.keys(mediaMemoryCache));
          };
          req.onerror = function () { resolve(Object.keys(mediaMemoryCache)); };
        } catch (_) {
          resolve(Object.keys(mediaMemoryCache));
        }
      });
    });
  }

  function dehydrateBoardForStorage(board, forceAll) {
    var clone = deepClone(board);
    var pendingPuts = [];
    var threshold = forceAll ? 8000 : INLINE_DATAURL_THRESHOLD;

    function processNodeList(list) {
      if (!Array.isArray(list)) return;
      list.forEach(function (node) {
        if (!node || !node.data) return;
        var fields = ['src', 'originalSrc', 'dataUrl'];
        fields.forEach(function (field) {
          var val = node.data[field];
          if (typeof val === 'string' && val.length > threshold && val.indexOf('data:') === 0) {
            var keyField = field + 'MediaId';
            var mediaId = node.data[keyField] || uid('media');
            node.data[keyField] = mediaId;
            pendingPuts.push({ id: mediaId, data: val, meta: { nodeId: node.id, field: field } });
            node.data[field] = '__idb__:' + mediaId;
          }
        });
      });
    }

    processNodeList(clone.nodes);
    if (Array.isArray(clone.snapshots)) {
      clone.snapshots.forEach(function (snap) {
        if (snap && snap.data && Array.isArray(snap.data.nodes)) {
          processNodeList(snap.data.nodes);
        }
      });
    }
    return { boardForStorage: clone, pendingPuts: pendingPuts };
  }

  function hydrateBoardMedia(board) {
    if (!board || !Array.isArray(board.nodes)) return Promise.resolve(board);
    var tasks = [];
    function hydrateNodes(list) {
      if (!Array.isArray(list)) return;
      list.forEach(function (node) {
        if (!node || !node.data) return;
        ['src', 'originalSrc', 'dataUrl'].forEach(function (field) {
          var val = node.data[field];
          var mediaId = null;
          if (typeof val === 'string' && val.indexOf('__idb__:') === 0) {
            mediaId = val.slice(8);
          } else if (!val && node.data[field + 'MediaId']) {
            mediaId = node.data[field + 'MediaId'];
          }
          if (mediaId) {
            tasks.push(
              mediaGet(mediaId).then(function (rec) {
                if (rec && rec.data) {
                  node.data[field] = rec.data;
                }
              })
            );
          }
        });
      });
    }
    hydrateNodes(board.nodes);
    if (Array.isArray(board.snapshots)) {
      board.snapshots.forEach(function (snap) {
        if (snap && snap.data) hydrateNodes(snap.data.nodes);
      });
    }
    return Promise.all(tasks).then(function () { return board; });
  }

  Core.MediaDB = {
    put: mediaPut,
    get: mediaGet,
    remove: mediaRemove,
    listIds: mediaListIds,
    hydrateBoardMedia: hydrateBoardMedia,
    dehydrateBoardForStorage: dehydrateBoardForStorage
  };

  // =========================================================================
  // 3. Viewport & Spatial Geometry Helpers
  // =========================================================================

  function screenToWorld(sx, sy, viewport, containerRect) {
    var vp = viewport || { x: 0, y: 0, zoom: 1 };
    var left = containerRect ? containerRect.left : 0;
    var top = containerRect ? containerRect.top : 0;
    var z = vp.zoom || 1;
    return {
      x: (sx - left - vp.x) / z,
      y: (sy - top - vp.y) / z
    };
  }

  function worldToScreen(wx, wy, viewport, containerRect) {
    var vp = viewport || { x: 0, y: 0, zoom: 1 };
    var left = containerRect ? containerRect.left : 0;
    var top = containerRect ? containerRect.top : 0;
    var z = vp.zoom || 1;
    return {
      x: wx * z + vp.x + left,
      y: wy * z + vp.y + top
    };
  }

  function snapToGrid(value, gridSize) {
    var g = Number(gridSize) || 20;
    if (g <= 1) return Math.round(value);
    return Math.round(value / g) * g;
  }

  function snapPoint(pt, gridSize) {
    return {
      x: snapToGrid(pt.x, gridSize),
      y: snapToGrid(pt.y, gridSize)
    };
  }

  function getNodeRect(node) {
    var x = Number(node && node.x) || 0;
    var y = Number(node && node.y) || 0;
    var w = Math.max(16, Number(node && node.w) || 180);
    var h = Math.max(16, Number(node && node.h) || 80);
    return {
      x: x,
      y: y,
      w: w,
      h: h,
      cx: x + w / 2,
      cy: y + h / 2,
      right: x + w,
      bottom: y + h
    };
  }

  function getBounds(nodes, padding) {
    var pad = Number(padding) || 0;
    var list = (nodes || []).filter(function (n) { return n && !n.hidden; });
    if (!list.length) {
      return { minX: 0, minY: 0, maxX: 800, maxY: 500, width: 800, height: 500, cx: 400, cy: 250 };
    }
    var minX = Infinity;
    var minY = Infinity;
    var maxX = -Infinity;
    var maxY = -Infinity;
    list.forEach(function (n) {
      var r = getNodeRect(n);
      if (r.x < minX) minX = r.x;
      if (r.y < minY) minY = r.y;
      if (r.right > maxX) maxX = r.right;
      if (r.bottom > maxY) maxY = r.bottom;
    });
    minX -= pad;
    minY -= pad;
    maxX += pad;
    maxY += pad;
    return {
      minX: minX,
      minY: minY,
      maxX: maxX,
      maxY: maxY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY),
      cx: (minX + maxX) / 2,
      cy: (minY + maxY) / 2
    };
  }

  function fitViewportToNodes(nodes, viewW, viewH, padding, maxZoom) {
    var vw = Math.max(200, Number(viewW) || 1000);
    var vh = Math.max(200, Number(viewH) || 640);
    var pad = padding == null ? 72 : Number(padding);
    var maxZ = maxZoom == null ? 1.15 : Number(maxZoom);
    var visible = (nodes || []).filter(function (n) { return n && !n.hidden; });
    if (!visible.length) {
      return { x: Math.round(vw * 0.1), y: Math.round(vh * 0.1), zoom: 1 };
    }
    var b = getBounds(visible, 0);
    var availW = Math.max(120, vw - pad * 2);
    var availH = Math.max(120, vh - pad * 2);
    var zoom = clamp(Math.min(availW / b.width, availH / b.height), 0.2, maxZ);
    var x = Math.round(vw / 2 - b.cx * zoom);
    var y = Math.round(vh / 2 - b.cy * zoom);
    return { x: x, y: y, zoom: Number(zoom.toFixed(3)) };
  }

  function rectsIntersect(a, b) {
    if (!a || !b) return false;
    var ax2 = a.right != null ? a.right : a.x + a.w;
    var ay2 = a.bottom != null ? a.bottom : a.y + a.h;
    var bx2 = b.right != null ? b.right : b.x + b.w;
    var by2 = b.bottom != null ? b.bottom : b.y + b.h;
    return !(a.x > bx2 || ax2 < b.x || a.y > by2 || ay2 < b.y);
  }

  function pointInRect(px, py, rect) {
    if (!rect) return false;
    var rx2 = rect.right != null ? rect.right : rect.x + rect.w;
    var ry2 = rect.bottom != null ? rect.bottom : rect.y + rect.h;
    return px >= rect.x && px <= rx2 && py >= rect.y && py <= ry2;
  }

  function computeSmartAlignmentGuides(movingRect, otherNodes, threshold) {
    var th = threshold == null ? 7 : Number(threshold);
    var m = {
      x: movingRect.x,
      y: movingRect.y,
      w: movingRect.w,
      h: movingRect.h,
      cx: movingRect.x + movingRect.w / 2,
      cy: movingRect.y + movingRect.h / 2,
      right: movingRect.x + movingRect.w,
      bottom: movingRect.y + movingRect.h
    };

    var bestDx = null;
    var bestDxDist = th + 0.001;
    var bestDy = null;
    var bestDyDist = th + 0.001;
    var vCandidates = [];
    var hCandidates = [];

    var mXPoints = [
      { key: 'left', val: m.x, type: 'edge' },
      { key: 'cx', val: m.cx, type: 'center' },
      { key: 'right', val: m.right, type: 'edge' }
    ];
    var mYPoints = [
      { key: 'top', val: m.y, type: 'edge' },
      { key: 'cy', val: m.cy, type: 'center' },
      { key: 'bottom', val: m.bottom, type: 'edge' }
    ];

    (otherNodes || []).forEach(function (n) {
      if (!n || n.hidden) return;
      var o = getNodeRect(n);
      var oXPoints = [
        { val: o.x, type: 'edge' },
        { val: o.cx, type: 'center' },
        { val: o.right, type: 'edge' }
      ];
      var oYPoints = [
        { val: o.y, type: 'edge' },
        { val: o.cy, type: 'center' },
        { val: o.bottom, type: 'edge' }
      ];

      mXPoints.forEach(function (mp) {
        oXPoints.forEach(function (op) {
          var diff = op.val - mp.val;
          var dist = Math.abs(diff);
          if (dist <= th) {
            if (dist < bestDxDist) {
              bestDxDist = dist;
              bestDx = diff;
            }
            vCandidates.push({
              diff: diff,
              pos: op.val,
              from: Math.min(m.y, o.y) - 24,
              to: Math.max(m.bottom, o.bottom) + 24,
              type: mp.type === 'center' && op.type === 'center' ? 'center' : 'edge'
            });
          }
        });
      });

      mYPoints.forEach(function (mp) {
        oYPoints.forEach(function (op) {
          var diff = op.val - mp.val;
          var dist = Math.abs(diff);
          if (dist <= th) {
            if (dist < bestDyDist) {
              bestDyDist = dist;
              bestDy = diff;
            }
            hCandidates.push({
              diff: diff,
              pos: op.val,
              from: Math.min(m.x, o.x) - 24,
              to: Math.max(m.right, o.right) + 24,
              type: mp.type === 'center' && op.type === 'center' ? 'center' : 'edge'
            });
          }
        });
      });
    });

    var dx = bestDx != null ? bestDx : 0;
    var dy = bestDy != null ? bestDy : 0;
    var guides = [];

    if (bestDx != null) {
      var seenV = {};
      vCandidates.forEach(function (c) {
        if (Math.abs(c.diff - bestDx) <= 1) {
          var key = Math.round(c.pos);
          if (!seenV[key]) {
            seenV[key] = true;
            guides.push({ orientation: 'v', pos: c.pos, from: c.from + dy, to: c.to + dy, type: c.type });
          }
        }
      });
    }

    if (bestDy != null) {
      var seenH = {};
      hCandidates.forEach(function (c) {
        if (Math.abs(c.diff - bestDy) <= 1) {
          var key = Math.round(c.pos);
          if (!seenH[key]) {
            seenH[key] = true;
            guides.push({ orientation: 'h', pos: c.pos, from: c.from + dx, to: c.to + dx, type: c.type });
          }
        }
      });
    }

    return {
      dx: dx,
      dy: dy,
      snappedX: m.x + dx,
      snappedY: m.y + dy,
      guides: guides
    };
  }

  Core.Geometry = {
    screenToWorld: screenToWorld,
    worldToScreen: worldToScreen,
    snapToGrid: snapToGrid,
    snapPoint: snapPoint,
    getNodeRect: getNodeRect,
    getBounds: getBounds,
    fitViewportToNodes: fitViewportToNodes,
    rectsIntersect: rectsIntersect,
    pointInRect: pointInRect,
    computeSmartAlignmentGuides: computeSmartAlignmentGuides
  };

  // =========================================================================
  // 4. Built-in Templates (6 Rich Russian Templates Pulling Live CRM Data)
  // =========================================================================

  var TEMPLATE_LIST = [
    {
      id: 'org-hierarchy',
      name: 'Иерархия и роли команды CRM',
      shortName: 'Оргструктура CRM',
      category: 'Команда',
      icon: 'users',
      accent: '#7b68ee',
      description: 'Отделы в секциях-фреймах, кастомизированные карточки сотрудников CRM, иерархические связи со скрытыми до наведения подписями.'
    },
    {
      id: 'workflow-jira',
      name: 'Бизнес-процесс / Jira Workflow',
      shortName: 'Jira Workflow',
      category: 'Процессы',
      icon: 'git-branch',
      accent: '#3b82f6',
      description: 'Дорожки-этапы, ромбы решений, реальные задачи спринта CRM и гибридные условные переходы.'
    },
    {
      id: 'crm-analytics',
      name: 'Дашборд связей CRM и Финансов',
      shortName: 'CRM и Финансы',
      category: 'Аналитика',
      icon: 'bar-chart',
      accent: '#10b981',
      description: 'Живые KPI и график Cashflow из Финансов, сводка Тикетов, ответственные сотрудники и анимированные потоки данных.'
    },
    {
      id: 'server-arch',
      name: 'Архитектура сервера Laconio',
      shortName: 'Архитектура сервера',
      category: 'Инфраструктура',
      icon: 'server',
      accent: '#f59e0b',
      description: 'Пространства сервера, плагины, базы данных, MCP-мост и гибридные двойные каналы синхронизации.'
    },
    {
      id: 'mindmap',
      name: 'Гибкая карта идей / Mindmap',
      shortName: 'Карта идей',
      category: 'Идеи',
      icon: 'sparkles',
      accent: '#ec4899',
      description: 'Радиальная карта планирования сезона Laconio с ветками по направлениям, стикерами и чек-листом запуска.'
    },
    {
      id: 'blank',
      name: 'Чистый холст',
      shortName: 'Чистый холст',
      category: 'Базовый',
      icon: 'square',
      accent: '#64748b',
      description: 'Свободное бесконечное пространство для схем, рисования, скриншотов и любых элементов CRM.'
    }
  ];

  function resolveCrmUsersFallback(ctx) {
    var srcUsers = (ctx && Array.isArray(ctx.users) && ctx.users.length)
      ? ctx.users
      : (global.ORGANIZER_DATA && Array.isArray(global.ORGANIZER_DATA.users) ? global.ORGANIZER_DATA.users : null);

    var srcRoles = (ctx && Array.isArray(ctx.roles) && ctx.roles.length)
      ? ctx.roles
      : (global.ORGANIZER_DATA && Array.isArray(global.ORGANIZER_DATA.roles) ? global.ORGANIZER_DATA.roles : []);

    var roleMap = {};
    srcRoles.forEach(function (r) { roleMap[r.id] = r; });

    if (srcUsers && srcUsers.length) {
      return srcUsers.map(function (u) {
        var r = roleMap[u.roleId] || {};
        return {
          id: u.id,
          name: u.name,
          username: u.username || u.id,
          initials: u.initials || (u.name || '??').slice(0, 2).toUpperCase(),
          roleId: u.roleId || 'member',
          roleName: r.name || u.roleId || 'Участник',
          roleBadge: r.badge || (u.isAI ? 'AI' : 'TEAM'),
          roleColor: r.color || u.avatarColor || '#7b68ee',
          status: u.status || 'online',
          title: u.title || r.name || 'Сотрудник CRM',
          isAI: !!u.isAI,
          avatarColor: u.avatarColor || r.color || '#7b68ee'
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
      { id: 'u-elena', name: 'Елена Тихонова', username: 'elena', initials: 'ЕТ', roleId: 'moderator', roleName: 'Модератор', roleBadge: 'MOD', roleColor: '#14b8a6', status: 'idle', title: 'Модератор тикетов и ивентов', isAI: false, avatarColor: '#14b8a6' },
      { id: 'gemini-agent', name: 'Gemini Agent', username: 'gemini', initials: 'GM', roleId: 'coder', roleName: 'Кодер', roleBadge: 'AI', roleColor: '#3b82f6', status: 'online', title: 'ИИ-архитектор и синхронизатор БЗ', isAI: true, avatarColor: '#3b82f6' }
    ];
  }

  function findUser(users, preferredId, fallbackIdx) {
    for (var i = 0; i < users.length; i++) {
      if (users[i].id === preferredId) return users[i];
    }
    return users[fallbackIdx % users.length] || users[0];
  }

  function resolveTasksFallback(ctx) {
    var srv = (ctx && ctx.currentServer)
      || (ctx && ctx.state && Array.isArray(ctx.state.servers) && ctx.state.servers[0])
      || (global.ORGANIZER_DATA && Array.isArray(global.ORGANIZER_DATA.servers) && global.ORGANIZER_DATA.servers[0]);
    if (srv && Array.isArray(srv.devTasks) && srv.devTasks.length) {
      return srv.devTasks;
    }
    return [
      { id: 'dev-101', code: 'DEV-101', title: 'Перебалансировать крафт «Усиленного стального каркаса»', status: 'backlog', priority: 'critical', assigneeId: 'u-ivan', tags: ['баланс', 'заводы'] },
      { id: 'dev-102', code: 'DEV-102', title: 'Устранить просадку TPS при >40 Заводах в чанке', status: 'in_progress', priority: 'high', assigneeId: 'u-sergey', tags: ['tps', 'mcp-alert'] },
      { id: 'dev-104', code: 'DEV-104', title: 'Исправить дублирование стаков в Прессе Т2', status: 'ai_review', priority: 'critical', assigneeId: 'u-ivan', tags: ['дюп-фикс', 'ai-pr'] }
    ];
  }

  function makePersonCard(id, user, opts) {
    var o = opts || {};
    var preset = o.preset || 'standard';
    var defaultSizes = {
      compact: { w: 224, h: 74 },
      standard: { w: 272, h: 152 },
      dossier: { w: 304, h: 214 },
      org: { w: 276, h: 162 },
      glass: { w: 280, h: 164 }
    };
    var sz = defaultSizes[preset] || defaultSizes.standard;
    return {
      id: id,
      type: 'person',
      x: o.x || 0,
      y: o.y || 0,
      w: o.w || sz.w,
      h: o.h || sz.h,
      rotation: 0,
      zIndex: o.zIndex != null ? o.zIndex : 10,
      opacity: 1,
      locked: false,
      hidden: false,
      style: {
        accentColor: o.accentColor || user.avatarColor || '#7b68ee',
        borderStyle: o.borderStyle || 'solid'
      },
      data: {
        userId: user.id,
        name: user.name,
        username: user.username,
        initials: user.initials,
        roleId: user.roleId,
        roleName: user.roleName,
        roleBadge: user.roleBadge,
        roleColor: user.roleColor,
        status: user.status,
        isAI: !!user.isAI,
        title: o.title || user.title,
        department: o.department || 'Команда Laconio',
        kpi: o.kpi || '',
        tags: o.tags || [],
        note: o.note || '',
        preset: preset,
        visibleFields: Object.assign({
          avatar: true,
          role: true,
          status: true,
          department: true,
          kpi: Boolean(o.kpi),
          tags: Array.isArray(o.tags) && o.tags.length > 0,
          note: Boolean(o.note),
          handle: preset === 'dossier' || preset === 'glass'
        }, o.visibleFields || {})
      }
    };
  }

  function makeEdgeRaw(id, from, to, preset, opts) {
    var o = opts || {};
    var defaultsByPreset = {
      hierarchy: { routing: 'elbow', lineStyle: 'solid', startMarker: 'circle', endMarker: 'arrow', color: '#7b68ee', strokeWidth: 2, badge: 'Иерархия' },
      dependency: { routing: 'bezier', lineStyle: 'dashed', startMarker: 'none', endMarker: 'triangle', color: '#f59e0b', strokeWidth: 2, badge: 'Зависимость' },
      dataflow: { routing: 'bezier', lineStyle: 'animated', startMarker: 'circle', endMarker: 'arrow', color: '#3b82f6', strokeWidth: 2.2, badge: 'Поток данных' },
      bidirectional: { routing: 'bezier', lineStyle: 'solid', startMarker: 'arrow', endMarker: 'arrow', color: '#10b981', strokeWidth: 2, badge: 'Двусторонняя' },
      approval: { routing: 'elbow', lineStyle: 'solid', startMarker: 'diamond', endMarker: 'triangle', color: '#ec4899', strokeWidth: 2, badge: 'Согласование' },
      hybrid: { routing: 'hybrid', lineStyle: 'double', startMarker: 'circle', endMarker: 'arrow', color: '#8b5cf6', secondaryColor: '#38bdf8', strokeWidth: 2, badge: 'Гибрид' },
      association: { routing: 'straight', lineStyle: 'dotted', startMarker: 'none', endMarker: 'bar', color: '#64748b', strokeWidth: 1.8, badge: 'Связь' }
    };
    var base = defaultsByPreset[preset] || defaultsByPreset.hierarchy;
    return {
      id: id,
      from: from,
      to: to,
      fromPort: o.fromPort || 'auto',
      toPort: o.toPort || 'auto',
      preset: preset || 'hierarchy',
      routing: o.routing || base.routing,
      lineStyle: o.lineStyle || base.lineStyle,
      startMarker: o.startMarker != null ? o.startMarker : base.startMarker,
      endMarker: o.endMarker != null ? o.endMarker : base.endMarker,
      color: o.color || base.color,
      secondaryColor: o.secondaryColor || base.secondaryColor || '#38bdf8',
      strokeWidth: o.strokeWidth || base.strokeWidth,
      label: o.label || '',
      badge: o.badge != null ? o.badge : base.badge,
      note: o.note || '',
      labelMode: o.labelMode || 'hover',
      labelPos: o.labelPos != null ? o.labelPos : 0.5,
      waypoints: Array.isArray(o.waypoints) ? o.waypoints : []
    };
  }

  function buildOrgHierarchyTemplate(ctx, customName) {
    var users = resolveCrmUsersFallback(ctx);
    var alexey = findUser(users, 'u-alexey', 0);
    var dmitry = findUser(users, 'u-dmitry', 1);
    var ivan = findUser(users, 'u-ivan', 2);
    var sergey = findUser(users, 'u-sergey', 3);
    var alina = findUser(users, 'u-alina', 4);
    var maksim = findUser(users, 'u-maksim', 5);
    var elena = findUser(users, 'u-elena', 6);
    var gemini = findUser(users, 'gemini-agent', 7);

    var nodes = [
      // Frames (background zIndex: 1)
      {
        id: 'fr-exec', type: 'frame', x: 390, y: 30, w: 660, h: 255, rotation: 0, zIndex: 1, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#f59e0b', fill: 'rgba(245,158,11,0.05)', borderStyle: 'dashed' },
        data: { title: 'Управление и стратегия', subtitle: 'Руководство проектом Laconio CRM' }
      },
      {
        id: 'fr-dev', type: 'frame', x: 30, y: 345, w: 630, h: 430, rotation: 0, zIndex: 1, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#3b82f6', fill: 'rgba(59,130,246,0.05)', borderStyle: 'dashed' },
        data: { title: 'Разработка, MCP и ИИ-агенты', subtitle: 'Ядро сервера, плагины и авто-синк БЗ' }
      },
      {
        id: 'fr-design', type: 'frame', x: 700, y: 345, w: 340, h: 230, rotation: 0, zIndex: 1, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#ec4899', fill: 'rgba(236,72,153,0.05)', borderStyle: 'dashed' },
        data: { title: 'Дизайн и ивенты', subtitle: 'Карты, 3D-ассеты и сезоны' }
      },
      {
        id: 'fr-mod', type: 'frame', x: 700, y: 605, w: 650, h: 215, rotation: 0, zIndex: 1, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#10b981', fill: 'rgba(16,185,129,0.05)', borderStyle: 'dashed' },
        data: { title: 'Комьюнити и тикеты', subtitle: 'Модерация, SLA и обратная связь' }
      },

      // People cards
      makePersonCard('p-alexey', alexey, {
        x: 420, y: 88, preset: 'org', department: 'Руководство',
        kpi: 'Релиз S4 • 98% SLA', tags: ['Стратегия', 'Аппрув'],
        note: 'Финальное утверждение релизов и экономики сервера.'
      }),
      makePersonCard('p-dmitry', dmitry, {
        x: 740, y: 88, preset: 'glass', department: 'Экономика и партнёрство',
        kpi: 'Выручка +18% м/м', tags: ['Финансы', 'Баланс'],
        note: 'Курирует монетизацию, SKU и KPI комьюнити.'
      }),
      makePersonCard('p-ivan', ivan, {
        x: 58, y: 404, preset: 'dossier', department: 'Backend & Плагины',
        kpi: '14 PR / спринт', tags: ['Kotlin', 'Factories', 'Lead'],
        note: 'Отвечает за архитектуру Заводов и ревью ИИ-патчей.'
      }),
      makePersonCard('p-sergey', sergey, {
        x: 376, y: 404, preset: 'standard', department: 'Механики и MCP',
        kpi: 'TPS 19.86', tags: ['MCP', 'CulinaryCore']
      }),
      makePersonCard('p-gemini', gemini, {
        x: 190, y: 650, preset: 'glass', w: 300, h: 104, department: 'Автономный ИИ-контур',
        kpi: 'Авто-синк БЗ • 24/7', tags: ['Gemini 4 Neon', 'MCP'],
        visibleFields: { avatar: true, role: true, status: true, department: true, kpi: true, tags: false, note: false, handle: false }
      }),
      makePersonCard('p-alina', alina, {
        x: 730, y: 404, preset: 'org', department: 'Дизайн и ивенты',
        kpi: '3 арены готовы', tags: ['3D', 'UI', 'Ивенты']
      }),
      makePersonCard('p-maksim', maksim, {
        x: 726, y: 660, preset: 'standard', department: 'Модерация',
        kpi: 'Ответ 6 мин', tags: ['Тикеты', 'Discord']
      }),
      makePersonCard('p-elena', elena, {
        x: 1034, y: 660, preset: 'standard', department: 'Поддержка игроков',
        kpi: '42 тикета / нед', tags: ['Telegram', 'Ивенты']
      }),

      // Helpful sticky tip
      {
        id: 'st-tip-hover', type: 'sticky', x: 1080, y: 360, w: 265, h: 160, rotation: 0, zIndex: 12, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#7b68ee', fill: '#fef9c3' },
        data: {
          title: 'Подсказка по связям',
          text: 'Наведите курсор на светящуюся точку на любой линии связи — подпись и заметка плавно раскроются. Двойной клик по линии редактирует текст.',
          tag: 'Hover-метки'
        }
      }
    ];

    var edges = [
      makeEdgeRaw('e-exec-sync', 'p-alexey', 'p-dmitry', 'bidirectional', {
        fromPort: 'e', toPort: 'w',
        label: 'Совет основателей',
        note: 'Еженедельное согласование roadmap, бюджета и сезонных ивентов',
        labelMode: 'hover'
      }),
      makeEdgeRaw('e-al-iv', 'p-alexey', 'p-ivan', 'hierarchy', {
        fromPort: 's', toPort: 'n',
        label: 'Прямое подчинение (Tech Lead)',
        note: 'Постановка технических целей спринта и контроль релизов',
        labelMode: 'hover'
      }),
      makeEdgeRaw('e-al-al', 'p-alexey', 'p-alina', 'hierarchy', {
        fromPort: 's', toPort: 'n',
        label: 'Арт-дирекшн и ивенты',
        note: 'Утверждение концептов арен и сезонных наград',
        labelMode: 'hover'
      }),
      makeEdgeRaw('e-dm-mk', 'p-dmitry', 'p-maksim', 'hierarchy', {
        fromPort: 'e', toPort: 'n',
        label: 'Контур комьюнити и SLA',
        note: 'Эскалация жалоб игроков по балансу и донату',
        labelMode: 'hover'
      }),
      makeEdgeRaw('e-iv-sg', 'p-ivan', 'p-sergey', 'hybrid', {
        fromPort: 'e', toPort: 'w',
        label: 'Код-ревью + MCP синхронизация',
        note: 'Гибридная двойная связь: ревью PR и обмен телеметрией профайлера',
        labelMode: 'hover'
      }),
      makeEdgeRaw('e-iv-gm', 'p-ivan', 'p-gemini', 'dataflow', {
        fromPort: 's', toPort: 'nw',
        label: 'Контекст БЗ и diff-патчи',
        note: 'ИИ готовит черновики патчей, закрытие только после аппрува Ивана',
        labelMode: 'hover'
      }),
      makeEdgeRaw('e-sg-gm', 'p-sergey', 'p-gemini', 'dataflow', {
        fromPort: 's', toPort: 'ne',
        label: 'Телеметрия TPS / MSPT',
        note: 'Поток алертов локального сервера localhost:25565',
        labelMode: 'hover'
      }),
      makeEdgeRaw('e-mk-el', 'p-maksim', 'p-elena', 'hierarchy', {
        fromPort: 'e', toPort: 'w',
        label: 'Смена тикетов и дежурства',
        note: 'Распределение обращений Discord / Telegram',
        labelMode: 'hover'
      }),
      makeEdgeRaw('e-mk-iv', 'p-maksim', 'p-ivan', 'approval', {
        fromPort: 'w', toPort: 's',
        label: 'Эскалация багов в DEV',
        note: 'Агрегация массовых жалоб игроков в задачи спринта (DEV-101)',
        labelMode: 'hover'
      })
    ];

    return normalizeBoard({
      id: uid('board'),
      name: customName || 'Иерархия и роли команды CRM',
      description: 'Структура команды Laconio: отделы, ответственные роли, ИИ-контур и каналы эскалации.',
      templateId: 'org-hierarchy',
      folder: 'Команда',
      tags: ['Оргструктура', 'CRM', 'Роли'],
      viewport: { x: 40, y: 24, zoom: 0.82 },
      nodes: nodes,
      edges: edges,
      strokes: []
    });
  }

  function buildCrmAnalyticsTemplate(ctx, customName) {
    var users = resolveCrmUsersFallback(ctx);
    var dmitry = findUser(users, 'u-dmitry', 1);
    var maksim = findUser(users, 'u-maksim', 5);
    var ivan = findUser(users, 'u-ivan', 2);
    var tasks = resolveTasksFallback(ctx);
    var t0 = tasks[0] || { id: 'dev-101', code: 'DEV-101', title: 'Перебалансировать крафт', status: 'backlog', priority: 'critical', assigneeId: 'u-ivan' };

    var nodes = [
      {
        id: 'fr-fin', type: 'frame', x: 30, y: 30, w: 720, h: 350, rotation: 0, zIndex: 1, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#10b981', fill: 'rgba(16,185,129,0.045)', borderStyle: 'solid' },
        data: { title: 'Финансы CRM (Live)', subtitle: 'Автосинхронизация с модулем Финансы' }
      },
      {
        id: 'fr-ops', type: 'frame', x: 790, y: 30, w: 460, h: 350, rotation: 0, zIndex: 1, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#7b68ee', fill: 'rgba(123,104,238,0.045)', borderStyle: 'solid' },
        data: { title: 'Тикеты и операционный контур', subtitle: 'Обращения игроков и SLA' }
      },
      {
        id: 'rep-fin-kpi', type: 'report', x: 56, y: 92, w: 300, h: 258, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#10b981' },
        data: {
          title: 'Финансовый KPI',
          source: 'finance',
          chartType: 'kpi',
          autoSync: true,
          subtitle: 'Выручка, расходы и чистая прибыль'
        }
      },
      {
        id: 'ch-cashflow', type: 'chart', x: 382, y: 92, w: 344, h: 258, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#5f55ee' },
        data: {
          title: 'Cashflow по месяцам',
          source: 'finance',
          chartType: 'line',
          autoSync: true,
          subtitle: 'Динамика поступлений и выплат'
        }
      },
      {
        id: 'ch-tickets', type: 'chart', x: 816, y: 92, w: 408, h: 258, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#f59e0b' },
        data: {
          title: 'Сводка тикетов по каналам',
          source: 'tickets',
          chartType: 'donut',
          autoSync: true,
          subtitle: 'Discord, Telegram и Web-портал'
        }
      },
      {
        id: 'ch-tasks-prog', type: 'chart', x: 382, y: 430, w: 344, h: 224, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#3b82f6' },
        data: {
          title: 'Статусы задач спринта',
          source: 'tasks',
          chartType: 'progress',
          autoSync: true,
          subtitle: 'Живой срез борды разработчиков'
        }
      },
      makePersonCard('p-owner-fin', dmitry, {
        x: 56, y: 454, preset: 'glass', department: 'Куратор финансов',
        kpi: 'Контроль маржи', tags: ['Финансы', 'SKU']
      }),
      makePersonCard('p-owner-tkt', maksim, {
        x: 940, y: 454, preset: 'org', department: 'Руководитель поддержки',
        kpi: 'SLA 96.4%', tags: ['Тикеты', 'Баланс']
      }),
      {
        id: 'tsk-focus', type: 'task', x: 760, y: 446, w: 280, h: 158, rotation: 0, zIndex: 11, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#ef4444' },
        data: {
          taskId: t0.id,
          code: t0.code || 'DEV-101',
          title: t0.title,
          status: t0.status || 'backlog',
          priority: t0.priority || 'critical',
          assigneeId: t0.assigneeId || ivan.id,
          assigneeName: ivan.name,
          tags: t0.tags || ['баланс'],
          subtasksDone: 1,
          subtasksTotal: 2,
          autoSync: true
        }
      }
    ];

    // Adjust x to avoid overlap between tsk-focus and p-owner-tkt
    nodes[7].x = 1070;

    var edges = [
      makeEdgeRaw('e-kpi-cf', 'rep-fin-kpi', 'ch-cashflow', 'dataflow', {
        fromPort: 'e', toPort: 'w',
        label: 'Транзакции в график',
        note: 'Агрегация проведённых операций по месяцам',
        labelMode: 'hover'
      }),
      makeEdgeRaw('e-fin-dm', 'p-owner-fin', 'rep-fin-kpi', 'approval', {
        fromPort: 'n', toPort: 's',
        label: 'Аудит и сверка SKU',
        note: 'Ответственный за финансовый отчёт и выплаты команде',
        labelMode: 'hover'
      }),
      makeEdgeRaw('e-cf-tsk', 'ch-cashflow', 'ch-tasks-prog', 'hybrid', {
        fromPort: 's', toPort: 'n',
        label: 'Влияние релизов на выручку',
        note: 'Корреляция закрытых фич спринта и покупок Season Pass',
        labelMode: 'hover'
      }),
      makeEdgeRaw('e-tkt-tsk', 'ch-tickets', 'tsk-focus', 'dataflow', {
        fromPort: 's', toPort: 'n',
        label: '14 жалоб → задача DEV',
        note: 'Автоматическая агрегация тикетов игроков в приоритетную задачу',
        labelMode: 'hover'
      }),
      makeEdgeRaw('e-mk-tkt', 'p-owner-tkt', 'ch-tickets', 'hierarchy', {
        fromPort: 'n', toPort: 'e',
        label: 'Контроль очереди тикетов',
        note: 'Дежурство модераторов и эскалация критичных обращений',
        labelMode: 'hover'
      }),
      makeEdgeRaw('e-tsk-prog', 'tsk-focus', 'ch-tasks-prog', 'dependency', {
        fromPort: 'w', toPort: 'e',
        label: 'Влияет на статус спринта',
        note: 'Критичный блокер релиза S4',
        labelMode: 'hover'
      })
    ];

    return normalizeBoard({
      id: uid('board'),
      name: customName || 'Дашборд связей CRM и Финансов',
      description: 'Живая визуальная карта финансовых KPI, тикетов комьюнити, задач разработки и ответственных.',
      templateId: 'crm-analytics',
      folder: 'Аналитика',
      tags: ['Финансы', 'Тикеты', 'Live KPI'],
      viewport: { x: 32, y: 24, zoom: 0.8 },
      nodes: nodes,
      edges: edges,
      strokes: []
    });
  }

  function buildWorkflowJiraTemplate(ctx, customName) {
    var tasks = resolveTasksFallback(ctx);
    var t0 = tasks[0] || { id: 'dev-101', code: 'DEV-101', title: 'Перебалансировать крафт', status: 'backlog', priority: 'critical', assigneeId: 'u-ivan' };
    var t1 = tasks[1] || { id: 'dev-102', code: 'DEV-102', title: 'Устранить просадку TPS', status: 'in_progress', priority: 'high', assigneeId: 'u-sergey' };
    var t2 = tasks[2] || { id: 'dev-104', code: 'DEV-104', title: 'Фикс дублирования Пресса Т2', status: 'ai_review', priority: 'critical', assigneeId: 'u-ivan' };

    var nodes = [
      {
        id: 'fr-lane-1', type: 'frame', x: 30, y: 30, w: 320, h: 480, rotation: 0, zIndex: 1, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#64748b', fill: 'rgba(100,116,139,0.05)', borderStyle: 'dashed' },
        data: { title: '1. Входящие и Бэклог', subtitle: 'Тикеты, идеи, MCP-алерты' }
      },
      {
        id: 'fr-lane-2', type: 'frame', x: 380, y: 30, w: 330, h: 480, rotation: 0, zIndex: 1, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#3b82f6', fill: 'rgba(59,130,246,0.05)', borderStyle: 'dashed' },
        data: { title: '2. В разработке', subtitle: 'Код, плагины и авто-тесты' }
      },
      {
        id: 'fr-lane-3', type: 'frame', x: 740, y: 30, w: 330, h: 480, rotation: 0, zIndex: 1, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#7b68ee', fill: 'rgba(123,104,238,0.05)', borderStyle: 'dashed' },
        data: { title: '3. AI Review & Гейт', subtitle: 'Проверка патча человеком' }
      },
      {
        id: 'fr-lane-4', type: 'frame', x: 1100, y: 30, w: 280, h: 480, rotation: 0, zIndex: 1, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#10b981', fill: 'rgba(16,185,129,0.05)', borderStyle: 'dashed' },
        data: { title: '4. Релиз и БЗ', subtitle: 'Деплой + синхронизация' }
      },
      {
        id: 'sh-start', type: 'shape', x: 100, y: 95, w: 180, h: 58, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#5f55ee', fill: 'rgba(95,85,238,0.14)', stroke: '#5f55ee', strokeWidth: 2 },
        data: { variant: 'pill', label: 'Старт спринта', sublabel: 'Триаж задач' }
      },
      {
        id: 'wf-t1', type: 'task', x: 56, y: 205, w: 268, h: 150, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#ef4444' },
        data: { taskId: t0.id, code: t0.code, title: t0.title, status: 'backlog', priority: t0.priority || 'critical', assigneeId: t0.assigneeId, tags: t0.tags || ['баланс'], autoSync: true }
      },
      {
        id: 'wf-t2', type: 'task', x: 412, y: 120, w: 268, h: 156, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#3b82f6' },
        data: { taskId: t1.id, code: t1.code, title: t1.title, status: 'in_progress', priority: t1.priority || 'high', assigneeId: t1.assigneeId, tags: t1.tags || ['tps'], autoSync: true }
      },
      {
        id: 'wf-t3', type: 'task', x: 772, y: 95, w: 268, h: 152, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#7b68ee' },
        data: { taskId: t2.id, code: t2.code, title: t2.title, status: 'ai_review', priority: t2.priority || 'critical', assigneeId: t2.assigneeId, tags: t2.tags || ['ai-pr'], autoSync: true }
      },
      {
        id: 'sh-decision', type: 'shape', x: 822, y: 300, w: 168, h: 120, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#f59e0b', fill: 'rgba(245,158,11,0.14)', stroke: '#f59e0b', strokeWidth: 2 },
        data: { variant: 'diamond', label: 'Тесты и PR\nодобрены?' }
      },
      {
        id: 'sh-release', type: 'shape', x: 1142, y: 165, w: 196, h: 90, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#10b981', fill: 'rgba(16,185,129,0.14)', stroke: '#10b981', strokeWidth: 2 },
        data: { variant: 'rounded', label: 'Прод-релиз + БЗ', sublabel: 'Hot-reload & Git tag' }
      },
      {
        id: 'chk-dod', type: 'checklist', x: 1126, y: 295, w: 230, h: 185, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#10b981' },
        data: {
          title: 'Definition of Done',
          items: [
            { text: 'Юнит-тесты зелёные', done: true },
            { text: 'TPS > 19.5 под нагрузкой', done: true },
            { text: 'Синхронизирована БЗ', done: false },
            { text: 'Пост в #новости', done: false }
          ]
        }
      }
    ];

    var edges = [
      makeEdgeRaw('we-1', 'sh-start', 'wf-t1', 'hierarchy', { fromPort: 's', toPort: 'n', label: 'Приоритезация', labelMode: 'hover' }),
      makeEdgeRaw('we-2', 'wf-t1', 'wf-t2', 'dataflow', { fromPort: 'e', toPort: 'w', label: 'Взято в спринт', labelMode: 'hover' }),
      makeEdgeRaw('we-3', 'wf-t2', 'wf-t3', 'hybrid', { fromPort: 'e', toPort: 'w', label: 'Pull Request + AI проверка', labelMode: 'hover' }),
      makeEdgeRaw('we-4', 'wf-t3', 'sh-decision', 'approval', { fromPort: 's', toPort: 'n', label: 'Ревью разработчиком', labelMode: 'hover' }),
      makeEdgeRaw('we-5', 'sh-decision', 'sh-release', 'bidirectional', { fromPort: 'e', toPort: 'w', label: 'Да → Мерж и релиз', note: 'Автоматический hot-reload на сервере', labelMode: 'hover' }),
      makeEdgeRaw('we-6', 'sh-decision', 'wf-t2', 'dependency', {
        fromPort: 'w', toPort: 's',
        label: 'Нет → На доработку',
        note: 'Возврат в разработку с комментариями ревьюера',
        routing: 'hybrid',
        waypoints: [{ x: 546, y: 360 }],
        labelMode: 'hover'
      }),
      makeEdgeRaw('we-7', 'sh-release', 'chk-dod', 'association', { fromPort: 's', toPort: 'n', label: 'Чек-лист релиза', labelMode: 'hover' })
    ];

    return normalizeBoard({
      id: uid('board'),
      name: customName || 'Бизнес-процесс / Jira Workflow',
      description: 'Цикл прохождения задачи CRM от бэклога до AI-ревью, решения и деплоя.',
      templateId: 'workflow-jira',
      folder: 'Процессы',
      tags: ['Workflow', 'Jira', 'Спринт'],
      viewport: { x: 30, y: 32, zoom: 0.84 },
      nodes: nodes,
      edges: edges,
      strokes: []
    });
  }

  function buildServerArchTemplate(ctx, customName) {
    var nodes = [
      {
        id: 'sa-fr-core', type: 'frame', x: 40, y: 40, w: 620, h: 420, rotation: 0, zIndex: 1, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#7b68ee', fill: 'rgba(123,104,238,0.05)', borderStyle: 'solid' },
        data: { title: 'Кластер Laconio Paxmain', subtitle: 'Paper 1.21 • localhost:25565 • TPS 19.86' }
      },
      {
        id: 'sa-proxy', type: 'shape', x: 80, y: 110, w: 210, h: 78, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#3b82f6', fill: 'rgba(59,130,246,0.14)', stroke: '#3b82f6', strokeWidth: 2 },
        data: { variant: 'hexagon', label: 'Velocity Proxy', sublabel: 'Анти-DDoS & Балансир' }
      },
      {
        id: 'sa-sp-dev', type: 'space', x: 350, y: 98, w: 270, h: 112, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#7b68ee' },
        data: { spaceId: 'dev', name: 'Разработка и сервер', shortLetter: 'Р', color: '#7b68ee', description: 'Factories, CulinaryCore, LaconioClans', listsCount: 5 }
      },
      {
        id: 'sa-db', type: 'shape', x: 96, y: 290, w: 180, h: 108, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#10b981', fill: 'rgba(16,185,129,0.14)', stroke: '#10b981', strokeWidth: 2 },
        data: { variant: 'database', label: 'PostgreSQL + Redis', sublabel: 'Инвентари и кланы' }
      },
      {
        id: 'sa-mcp', type: 'shape', x: 374, y: 300, w: 224, h: 92, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#f59e0b', fill: 'rgba(245,158,11,0.14)', stroke: '#f59e0b', strokeWidth: 2 },
        data: { variant: 'parallelogram', label: 'Antigravity MCP', sublabel: 'Телеметрия & Hot-Reload' }
      },
      {
        id: 'sa-crm-kb', type: 'space', x: 740, y: 110, w: 280, h: 116, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#10b981' },
        data: { spaceId: 'knowledge', name: 'База знаний сервера', shortLetter: 'Б', color: '#10b981', description: 'Авто-синк рецептов, механик и хроники', listsCount: 4 }
      },
      {
        id: 'sa-telemetry', type: 'chart', x: 740, y: 270, w: 320, h: 215, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#f59e0b' },
        data: { title: 'Нагрузка тиков (MSPT)', source: 'server', chartType: 'bar', autoSync: true, subtitle: 'Профайлер плагинов Paxmain' }
      }
    ];

    var edges = [
      makeEdgeRaw('sae-1', 'sa-proxy', 'sa-sp-dev', 'dataflow', { fromPort: 'e', toPort: 'w', label: 'Трафик игроков (78/150)', labelMode: 'hover' }),
      makeEdgeRaw('sae-2', 'sa-sp-dev', 'sa-db', 'hybrid', { fromPort: 's', toPort: 'e', label: 'SQL + Redis кэш', note: 'Гибридный двойной канал чтения/записи', labelMode: 'hover' }),
      makeEdgeRaw('sae-3', 'sa-sp-dev', 'sa-mcp', 'bidirectional', { fromPort: 's', toPort: 'n', label: 'События и команды', labelMode: 'hover' }),
      makeEdgeRaw('sae-4', 'sa-mcp', 'sa-crm-kb', 'hybrid', { fromPort: 'e', toPort: 'w', label: 'Git → Авто-синк БЗ', note: 'При коммите обновляет таблицы рецептов в CRM', labelMode: 'hover' }),
      makeEdgeRaw('sae-5', 'sa-mcp', 'sa-telemetry', 'dataflow', { fromPort: 'e', toPort: 'w', label: 'Live-метрики TPS/MSPT', labelMode: 'hover' })
    ];

    return normalizeBoard({
      id: uid('board'),
      name: customName || 'Архитектура сервера Laconio',
      description: 'Топология игрового сервера, баз данных, MCP-моста и автосинхронизации с CRM.',
      templateId: 'server-arch',
      folder: 'Инфраструктура',
      tags: ['Сервер', 'MCP', 'Архитектура'],
      viewport: { x: 40, y: 36, zoom: 0.88 },
      nodes: nodes,
      edges: edges,
      strokes: []
    });
  }

  function buildMindmapTemplate(ctx, customName) {
    var nodes = [
      {
        id: 'mm-root', type: 'shape', x: 480, y: 250, w: 230, h: 92, rotation: 0, zIndex: 12, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#7b68ee', fill: 'rgba(123,104,238,0.18)', stroke: '#7b68ee', strokeWidth: 2.5 },
        data: { variant: 'pill', label: 'Сезон 4: Laconio', sublabel: 'Карта обновлений' }
      },
      {
        id: 'mm-b1', type: 'shape', x: 140, y: 80, w: 200, h: 68, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#3b82f6', fill: 'rgba(59,130,246,0.14)', stroke: '#3b82f6', strokeWidth: 2 },
        data: { variant: 'rounded', label: 'Заводы и Пушки Т3' }
      },
      {
        id: 'mm-b2', type: 'shape', x: 840, y: 80, w: 200, h: 68, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#10b981', fill: 'rgba(16,185,129,0.14)', stroke: '#10b981', strokeWidth: 2 },
        data: { variant: 'rounded', label: 'Экономика и SKU' }
      },
      {
        id: 'mm-b3', type: 'shape', x: 140, y: 420, w: 200, h: 68, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#ec4899', fill: 'rgba(236,72,153,0.14)', stroke: '#ec4899', strokeWidth: 2 },
        data: { variant: 'rounded', label: 'Ивенты и Арены' }
      },
      {
        id: 'mm-b4', type: 'shape', x: 840, y: 420, w: 200, h: 68, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#f59e0b', fill: 'rgba(245,158,11,0.14)', stroke: '#f59e0b', strokeWidth: 2 },
        data: { variant: 'rounded', label: 'ИИ и Автоматизация' }
      },
      {
        id: 'mm-st1', type: 'sticky', x: 40, y: 210, w: 220, h: 120, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#3b82f6', fill: '#dbeafe' },
        data: { title: 'Идея баланса', text: 'Снизить титан в рецепте Пресса Т2 на 35% для малых кланов.', tag: 'Геймдизайн' }
      },
      {
        id: 'mm-chk', type: 'checklist', x: 840, y: 215, w: 240, h: 155, rotation: 0, zIndex: 10, opacity: 1, locked: false, hidden: false,
        style: { accentColor: '#10b981' },
        data: {
          title: 'План запуска S4',
          items: [
            { text: 'Трейлер сезона', done: true },
            { text: 'Тест осады кланов', done: false },
            { text: 'Season Pass в магазине', done: false }
          ]
        }
      }
    ];

    var edges = [
      makeEdgeRaw('mme-1', 'mm-root', 'mm-b1', 'bezier', { color: '#3b82f6', lineStyle: 'solid', startMarker: 'circle', endMarker: 'arrow', label: 'Контент', labelMode: 'hover' }),
      makeEdgeRaw('mme-2', 'mm-root', 'mm-b2', 'bezier', { color: '#10b981', lineStyle: 'solid', startMarker: 'circle', endMarker: 'arrow', label: 'Монетизация', labelMode: 'hover' }),
      makeEdgeRaw('mme-3', 'mm-root', 'mm-b3', 'bezier', { color: '#ec4899', lineStyle: 'solid', startMarker: 'circle', endMarker: 'arrow', label: 'Комьюнити', labelMode: 'hover' }),
      makeEdgeRaw('mme-4', 'mm-root', 'mm-b4', 'bezier', { color: '#f59e0b', lineStyle: 'animated', startMarker: 'circle', endMarker: 'arrow', label: 'MCP + Агенты', labelMode: 'hover' }),
      makeEdgeRaw('mme-5', 'mm-b1', 'mm-st1', 'association', { label: 'Заметка по фидбеку', labelMode: 'hover' }),
      makeEdgeRaw('mme-6', 'mm-b2', 'mm-chk', 'dependency', { label: 'Чек-лист релиза', labelMode: 'hover' })
    ];

    return normalizeBoard({
      id: uid('board'),
      name: customName || 'Гибкая карта идей / Mindmap',
      description: 'Радиальная структура планирования идей и фич сезона.',
      templateId: 'mindmap',
      folder: 'Идеи',
      tags: ['Mindmap', 'Сезон 4'],
      viewport: { x: 40, y: 30, zoom: 0.9 },
      nodes: nodes,
      edges: edges,
      strokes: []
    });
  }

  function buildBlankTemplate(ctx, customName) {
    return normalizeBoard({
      id: uid('board'),
      name: customName || 'Новая доска',
      description: 'Чистый холст для схем, CRM-карточек, рисования и файлов.',
      templateId: 'blank',
      folder: 'Общие',
      tags: [],
      viewport: { x: 80, y: 60, zoom: 1 },
      nodes: [],
      edges: [],
      strokes: []
    });
  }

  function buildTemplate(templateId, ctx, customName) {
    switch (templateId) {
      case 'org-hierarchy': return buildOrgHierarchyTemplate(ctx, customName);
      case 'workflow-jira': return buildWorkflowJiraTemplate(ctx, customName);
      case 'crm-analytics': return buildCrmAnalyticsTemplate(ctx, customName);
      case 'server-arch': return buildServerArchTemplate(ctx, customName);
      case 'mindmap': return buildMindmapTemplate(ctx, customName);
      case 'blank':
      default:
        return buildBlankTemplate(ctx, customName);
    }
  }

  Core.Templates = {
    LIST: TEMPLATE_LIST,
    build: buildTemplate
  };

  // =========================================================================
  // 5. Persistent Multi-Board Store + Undo/Redo (60 steps) + Snapshots
  // =========================================================================

  var storeState = {
    initialized: false,
    activeBoardId: null,
    boards: []
  };

  var historyByBoard = {}; // { [boardId]: { undo: [], redo: [] } }
  var subscribers = [];

  function notify(eventType, payload) {
    subscribers.slice().forEach(function (fn) {
      try { fn(eventType, payload); } catch (_) {}
    });
  }

  function persistStore() {
    var allPendingPuts = [];
    var strippedBoards = storeState.boards.map(function (b) {
      var res = dehydrateBoardForStorage(b, false);
      if (res.pendingPuts.length) {
        allPendingPuts = allPendingPuts.concat(res.pendingPuts);
      }
      return res.boardForStorage;
    });

    allPendingPuts.forEach(function (item) {
      mediaPut(item.id, item.data, item.meta);
    });

    var envelope = {
      version: 1,
      activeBoardId: storeState.activeBoardId,
      boards: strippedBoards
    };

    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
      }
    } catch (_) {
      // QuotaExceeded fallback: aggressively offload smaller blobs to IndexedDB
      try {
        var compactBoards = storeState.boards.map(function (b) {
          var res = dehydrateBoardForStorage(b, true);
          res.pendingPuts.forEach(function (item) { mediaPut(item.id, item.data, item.meta); });
          return res.boardForStorage;
        });
        envelope.boards = compactBoards;
        if (global.localStorage) {
          global.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
        }
      } catch (_e2) {}
    }
  }

  function ensureHistory(boardId) {
    if (!historyByBoard[boardId]) {
      historyByBoard[boardId] = { undo: [], redo: [] };
    }
    return historyByBoard[boardId];
  }

  function extractBoardStateSlice(board) {
    return deepClone({
      nodes: board.nodes || [],
      edges: board.edges || [],
      strokes: board.strokes || []
    });
  }

  function initStore(ctx) {
    if (storeState.initialized && storeState.boards.length) {
      return getBoard(storeState.activeBoardId);
    }
    var loaded = null;
    try {
      var raw = global.localStorage ? global.localStorage.getItem(STORAGE_KEY) : null;
      if (raw) loaded = JSON.parse(raw);
    } catch (_) {
      loaded = null;
    }

    if (loaded && Array.isArray(loaded.boards) && loaded.boards.length) {
      storeState.boards = loaded.boards.map(normalizeBoard);
      storeState.activeBoardId = loaded.activeBoardId || storeState.boards[0].id;
      if (!storeState.boards.some(function (b) { return b.id === storeState.activeBoardId; })) {
        storeState.activeBoardId = storeState.boards[0].id;
      }
      storeState.initialized = true;
      // Async hydrate any IndexedDB blobs in background
      storeState.boards.forEach(function (b) {
        hydrateBoardMedia(b).then(function () {
          notify('media-hydrated', { boardId: b.id });
        });
      });
      return getBoard(storeState.activeBoardId);
    }

    // First launch: auto-seed 2 rich sample boards so workspace immediately looks alive!
    var seedOrg = buildTemplate('org-hierarchy', ctx);
    var seedAnalytics = buildTemplate('crm-analytics', ctx);
    storeState.boards = [seedOrg, seedAnalytics];
    storeState.activeBoardId = seedOrg.id;
    storeState.initialized = true;
    persistStore();
    return seedOrg;
  }

  function listBoards() {
    if (!storeState.initialized) initStore();
    return storeState.boards.map(function (b) {
      return {
        id: b.id,
        name: b.name,
        description: b.description,
        templateId: b.templateId,
        folder: b.folder,
        tags: b.tags || [],
        sourceChannelName: b.sourceChannelName || null,
        createdAt: b.createdAt,
        updatedAt: b.updatedAt,
        nodeCount: (b.nodes || []).length,
        edgeCount: (b.edges || []).length,
        strokeCount: (b.strokes || []).length,
        snapshotCount: (b.snapshots || []).length
      };
    });
  }

  function getActiveBoardId() {
    if (!storeState.initialized) initStore();
    return storeState.activeBoardId;
  }

  function setActiveBoardId(id) {
    if (!storeState.initialized) initStore();
    var found = storeState.boards.find(function (b) { return b.id === id; });
    if (!found) return null;
    storeState.activeBoardId = found.id;
    persistStore();
    notify('active-changed', { boardId: found.id });
    return found;
  }

  function getBoard(id) {
    if (!storeState.initialized) initStore();
    var targetId = id || storeState.activeBoardId;
    var found = storeState.boards.find(function (b) { return b.id === targetId; });
    return found || storeState.boards[0] || null;
  }

  function createBoard(opts, ctx) {
    if (!storeState.initialized) initStore(ctx);
    var o = opts || {};
    var board = buildTemplate(o.templateId || 'blank', ctx, o.name);
    if (o.description) board.description = o.description;
    if (o.folder) board.folder = o.folder;
    if (Array.isArray(o.tags)) board.tags = o.tags.slice();
    if (o.sourceChannelName) board.sourceChannelName = o.sourceChannelName;
    storeState.boards.unshift(board);
    storeState.activeBoardId = board.id;
    persistStore();
    notify('board-created', { board: board });
    return board;
  }

  function saveBoard(board, opts) {
    if (!storeState.initialized) initStore();
    if (!board) return null;
    var normalized = normalizeBoard(board);
    normalized.updatedAt = new Date().toISOString();
    var idx = storeState.boards.findIndex(function (b) { return b.id === normalized.id; });
    if (idx >= 0) {
      storeState.boards[idx] = normalized;
    } else {
      storeState.boards.unshift(normalized);
    }
    if (opts && opts.setActive) {
      storeState.activeBoardId = normalized.id;
    }
    persistStore();
    if (!(opts && opts.silent)) {
      notify('board-saved', { boardId: normalized.id });
    }
    return normalized;
  }

  function saveExternalBoard(boardData, opts) {
    if (!storeState.initialized) initStore();
    var o = opts || {};
    var cloned = deepClone(boardData || {});
    var existing = o.overwriteId
      ? storeState.boards.find(function (b) { return b.id === o.overwriteId; })
      : null;

    var tags = Array.isArray(o.tags) ? o.tags.slice() : (Array.isArray(cloned.tags) ? cloned.tags.slice() : []);
    if (o.tag && tags.indexOf(o.tag) === -1) tags.push(o.tag);
    if (tags.indexOf('Из звонка') === -1) tags.push('Из звонка');

    if (existing) {
      existing.nodes = Array.isArray(cloned.nodes) ? cloned.nodes : existing.nodes;
      existing.edges = Array.isArray(cloned.edges) ? cloned.edges : existing.edges;
      existing.strokes = Array.isArray(cloned.strokes) ? cloned.strokes : existing.strokes;
      if (cloned.viewport) existing.viewport = cloned.viewport;
      if (o.name) existing.name = o.name;
      if (o.folder) existing.folder = o.folder;
      if (o.sourceChannelName) existing.sourceChannelName = o.sourceChannelName;
      existing.tags = tags;
      existing.updatedAt = new Date().toISOString();
      persistStore();
      notify('board-saved', { boardId: existing.id, external: true });
      return { id: existing.id, board: existing, created: false };
    }

    var newBoard = normalizeBoard(Object.assign({}, cloned, {
      id: uid('board'),
      name: o.name || cloned.name || ('Доска звонка ' + new Date().toLocaleDateString('ru-RU')),
      description: o.description || (o.sourceChannelName ? ('Сохранено из голосового канала «' + o.sourceChannelName + '»') : 'Сохранено из совместного звонка'),
      folder: o.folder || 'Звонки',
      tags: tags,
      sourceChannelName: o.sourceChannelName || cloned.sourceChannelName || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }));
    storeState.boards.unshift(newBoard);
    if (o.setActive) storeState.activeBoardId = newBoard.id;
    persistStore();
    notify('board-created', { board: newBoard, external: true });
    return { id: newBoard.id, board: newBoard, created: true };
  }

  function duplicateBoard(id, newName) {
    if (!storeState.initialized) initStore();
    var src = getBoard(id);
    if (!src) return null;
    var copy = normalizeBoard(deepClone(src));
    copy.id = uid('board');
    copy.name = newName || (src.name + ' (копия)');
    copy.createdAt = new Date().toISOString();
    copy.updatedAt = copy.createdAt;
    copy.snapshots = [];
    storeState.boards.unshift(copy);
    storeState.activeBoardId = copy.id;
    persistStore();
    notify('board-created', { board: copy });
    return copy;
  }

  function deleteBoard(id) {
    if (!storeState.initialized) initStore();
    var idx = storeState.boards.findIndex(function (b) { return b.id === id; });
    if (idx === -1) return getBoard();
    storeState.boards.splice(idx, 1);
    delete historyByBoard[id];
    if (!storeState.boards.length) {
      var fresh = buildBlankTemplate(null, 'Новая доска');
      storeState.boards.push(fresh);
    }
    if (storeState.activeBoardId === id) {
      storeState.activeBoardId = storeState.boards[0].id;
    }
    persistStore();
    notify('board-deleted', { deletedId: id, activeBoardId: storeState.activeBoardId });
    return getBoard(storeState.activeBoardId);
  }

  function renameBoard(id, name) {
    var b = getBoard(id);
    if (!b || !name) return null;
    b.name = String(name).trim() || b.name;
    b.updatedAt = new Date().toISOString();
    persistStore();
    notify('board-saved', { boardId: b.id });
    return b;
  }

  // Undo / Redo (up to 60 steps)
  function pushHistory(boardIdOrBoard, boardSnapshotOrLabel, label) {
    var boardId = null;
    var boardObj = null;
    var lbl = label || '';
    if (typeof boardIdOrBoard === 'string') {
      boardId = boardIdOrBoard;
      boardObj = (boardSnapshotOrLabel && typeof boardSnapshotOrLabel === 'object')
        ? boardSnapshotOrLabel
        : getBoard(boardId);
      if (typeof boardSnapshotOrLabel === 'string') lbl = boardSnapshotOrLabel;
    } else if (boardIdOrBoard && typeof boardIdOrBoard === 'object') {
      boardObj = boardIdOrBoard;
      boardId = boardObj.id || storeState.activeBoardId;
      lbl = typeof boardSnapshotOrLabel === 'string' ? boardSnapshotOrLabel : '';
    }
    if (!boardId || !boardObj) return;
    var h = ensureHistory(boardId);
    h.undo.push({
      label: lbl,
      time: Date.now(),
      slice: extractBoardStateSlice(boardObj)
    });
    if (h.undo.length > MAX_HISTORY) {
      h.undo.shift();
    }
    h.redo = [];
  }

  function undo(boardId) {
    var b = getBoard(boardId);
    if (!b) return null;
    var h = ensureHistory(b.id);
    if (!h.undo.length) return null;
    h.redo.push({
      label: 'redo',
      time: Date.now(),
      slice: extractBoardStateSlice(b)
    });
    var prev = h.undo.pop();
    b.nodes = deepClone(prev.slice.nodes);
    b.edges = deepClone(prev.slice.edges);
    b.strokes = deepClone(prev.slice.strokes);
    b.updatedAt = new Date().toISOString();
    persistStore();
    notify('history-undo', { boardId: b.id });
    return b;
  }

  function redo(boardId) {
    var b = getBoard(boardId);
    if (!b) return null;
    var h = ensureHistory(b.id);
    if (!h.redo.length) return null;
    h.undo.push({
      label: 'undo',
      time: Date.now(),
      slice: extractBoardStateSlice(b)
    });
    var next = h.redo.pop();
    b.nodes = deepClone(next.slice.nodes);
    b.edges = deepClone(next.slice.edges);
    b.strokes = deepClone(next.slice.strokes);
    b.updatedAt = new Date().toISOString();
    persistStore();
    notify('history-redo', { boardId: b.id });
    return b;
  }

  function canUndo(boardId) {
    var b = getBoard(boardId);
    return Boolean(b && historyByBoard[b.id] && historyByBoard[b.id].undo.length > 0);
  }

  function canRedo(boardId) {
    var b = getBoard(boardId);
    return Boolean(b && historyByBoard[b.id] && historyByBoard[b.id].redo.length > 0);
  }

  function clearHistory(boardId) {
    var id = boardId || storeState.activeBoardId;
    if (id) historyByBoard[id] = { undo: [], redo: [] };
  }

  // Named Version Snapshots
  function saveSnapshot(boardId, label, authorName) {
    var b = getBoard(boardId);
    if (!b) return null;
    if (!Array.isArray(b.snapshots)) b.snapshots = [];
    var snap = {
      id: uid('snap'),
      label: (label && String(label).trim()) || ('Версия от ' + new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })),
      authorName: authorName || 'Пользователь',
      createdAt: new Date().toISOString(),
      nodeCount: (b.nodes || []).length,
      edgeCount: (b.edges || []).length,
      strokeCount: (b.strokes || []).length,
      data: {
        nodes: deepClone(b.nodes || []),
        edges: deepClone(b.edges || []),
        strokes: deepClone(b.strokes || []),
        viewport: deepClone(b.viewport || { x: 80, y: 60, zoom: 1 })
      }
    };
    b.snapshots.unshift(snap);
    if (b.snapshots.length > MAX_SNAPSHOTS) {
      b.snapshots = b.snapshots.slice(0, MAX_SNAPSHOTS);
    }
    persistStore();
    notify('snapshot-saved', { boardId: b.id, snapshotId: snap.id });
    return snap;
  }

  function listSnapshots(boardId) {
    var b = getBoard(boardId);
    if (!b || !Array.isArray(b.snapshots)) return [];
    return b.snapshots.map(function (s) {
      return {
        id: s.id,
        label: s.label,
        authorName: s.authorName || 'Пользователь',
        createdAt: s.createdAt,
        nodeCount: s.nodeCount != null ? s.nodeCount : (s.data && s.data.nodes ? s.data.nodes.length : 0),
        edgeCount: s.edgeCount != null ? s.edgeCount : (s.data && s.data.edges ? s.data.edges.length : 0),
        strokeCount: s.strokeCount != null ? s.strokeCount : (s.data && s.data.strokes ? s.data.strokes.length : 0)
      };
    });
  }

  function restoreSnapshot(boardId, snapshotId) {
    var b = getBoard(boardId);
    if (!b || !Array.isArray(b.snapshots)) return null;
    var snap = b.snapshots.find(function (s) { return s.id === snapshotId; });
    if (!snap || !snap.data) return null;
    pushHistory(b, 'Перед восстановлением версии');
    b.nodes = deepClone(snap.data.nodes || []);
    b.edges = deepClone(snap.data.edges || []);
    b.strokes = deepClone(snap.data.strokes || []);
    if (snap.data.viewport) b.viewport = deepClone(snap.data.viewport);
    b.updatedAt = new Date().toISOString();
    persistStore();
    notify('snapshot-restored', { boardId: b.id, snapshotId: snap.id });
    return b;
  }

  function deleteSnapshot(boardId, snapshotId) {
    var b = getBoard(boardId);
    if (!b || !Array.isArray(b.snapshots)) return false;
    var before = b.snapshots.length;
    b.snapshots = b.snapshots.filter(function (s) { return s.id !== snapshotId; });
    if (b.snapshots.length !== before) {
      persistStore();
      notify('snapshot-deleted', { boardId: b.id, snapshotId: snapshotId });
      return true;
    }
    return false;
  }

  // Export / Import JSON
  function exportBoardJson(boardId) {
    var b = getBoard(boardId);
    if (!b) return '{}';
    var payload = {
      schema: 'laconio-board/v1',
      exportedAt: new Date().toISOString(),
      board: deepClone(b)
    };
    return JSON.stringify(payload, null, 2);
  }

  function importBoardJson(jsonOrObj, opts) {
    if (!storeState.initialized) initStore();
    var o = opts || {};
    var parsed = typeof jsonOrObj === 'string' ? JSON.parse(jsonOrObj) : jsonOrObj;
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Некорректный JSON доски');
    }
    var rawBoard = parsed.board && typeof parsed.board === 'object' ? parsed.board : parsed;
    if (!Array.isArray(rawBoard.nodes) && !Array.isArray(rawBoard.strokes)) {
      throw new Error('Файл не содержит данных доски Laconio');
    }
    var imported = normalizeBoard(deepClone(rawBoard));
    if (o.overwriteId) {
      imported.id = o.overwriteId;
    } else {
      imported.id = uid('board');
      if (o.name) imported.name = o.name;
    }
    imported.updatedAt = new Date().toISOString();
    saveBoard(imported, { setActive: o.setActive !== false });
    return imported;
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') return function () {};
    subscribers.push(listener);
    return function () {
      var i = subscribers.indexOf(listener);
      if (i >= 0) subscribers.splice(i, 1);
    };
  }

  Core.Store = {
    STORAGE_KEY: STORAGE_KEY,
    init: initStore,
    listBoards: listBoards,
    getActiveBoardId: getActiveBoardId,
    setActiveBoardId: setActiveBoardId,
    getBoard: getBoard,
    createBoard: createBoard,
    saveBoard: saveBoard,
    saveExternalBoard: saveExternalBoard,
    duplicateBoard: duplicateBoard,
    deleteBoard: deleteBoard,
    renameBoard: renameBoard,
    pushHistory: pushHistory,
    undo: undo,
    redo: redo,
    canUndo: canUndo,
    canRedo: canRedo,
    clearHistory: clearHistory,
    saveSnapshot: saveSnapshot,
    listSnapshots: listSnapshots,
    restoreSnapshot: restoreSnapshot,
    deleteSnapshot: deleteSnapshot,
    exportBoardJson: exportBoardJson,
    importBoardJson: importBoardJson,
    subscribe: subscribe
  };
})(typeof window !== 'undefined' ? window : globalThis);
