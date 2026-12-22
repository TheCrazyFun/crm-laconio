/* ==========================================================================
   Hub Laconio — Creative Studio Engine (boards-studio.js)
   Paint / Freehand Drawing + Image Crop & Lasso Cutout + Photoshop Filters
   + High-DPI PNG / Vector SVG / JSON Exporter + Clipboard & Drag-Drop Files
   Classic Browser IIFE -> window.LaconioBoardsStudio
   ========================================================================== */
(function (global) {
  'use strict';

  var SWATCH_PALETTE = [
    '#1f2328', '#525a66', '#ffffff',
    '#5f55ee', '#7b68ee', '#2563eb', '#06b6d4',
    '#16a34a', '#84cc16', '#eab308', '#f59e0b',
    '#ea580c', '#dc2626', '#ec4899', '#a855f7'
  ];

  var DEFAULT_IMAGE_ADJUSTMENTS = {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    blur: 0,
    opacity: 100,
    radius: 8,
    shadow: true,
    mask: 'none',        // none | rounded | circle | diamond
    blendMode: 'normal', // normal | multiply | screen | overlay
    flipH: false,
    flipV: false,
    rotation: 0
  };

  function uid(prefix) {
    return (prefix || 'st') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function escapeXml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getThemeMode() {
    try {
      var t = document.documentElement.getAttribute('data-theme');
      return t === 'dark' ? 'dark' : 'light';
    } catch (_) {
      return 'light';
    }
  }

  function formatBytes(bytes) {
    var n = Number(bytes) || 0;
    if (n < 1024) return n + ' Б';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' КБ';
    return (n / (1024 * 1024)).toFixed(2) + ' МБ';
  }

  function getNodeRect(n) {
    return {
      x: Number(n.x) || 0,
      y: Number(n.y) || 0,
      w: Number(n.w != null ? n.w : n.width) || 200,
      h: Number(n.h != null ? n.h : n.height) || 100
    };
  }

  function buildFilterCss(adj) {
    var a = Object.assign({}, DEFAULT_IMAGE_ADJUSTMENTS, adj || {});
    var parts = [];
    if (a.brightness !== 100) parts.push('brightness(' + a.brightness + '%)');
    if (a.contrast !== 100) parts.push('contrast(' + a.contrast + '%)');
    if (a.saturation !== 100) parts.push('saturate(' + a.saturation + '%)');
    if (a.blur > 0) parts.push('blur(' + a.blur + 'px)');
    return parts.length ? parts.join(' ') : 'none';
  }

  function buildMaskClipCss(mask, radius) {
    if (mask === 'circle') return 'circle(50% at 50% 50%)';
    if (mask === 'diamond') return 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)';
    if (mask === 'rounded') return 'inset(0 round ' + Math.max(16, Number(radius) || 18) + 'px)';
    return 'none';
  }

  function distPointToSegmentSq(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return (px - x1) * (px - x1) + (py - y1) * (py - y1);
    var t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    var projX = x1 + t * dx;
    var projY = y1 + t * dy;
    return (px - projX) * (px - projX) + (py - projY) * (py - projY);
  }

  function simplifyPoints(points, tolerance) {
    if (!points || points.length <= 2) return points || [];
    var tolSq = (tolerance || 1.2) * (tolerance || 1.2);
    var out = [points[0]];
    var last = points[0];
    for (var i = 1; i < points.length - 1; i++) {
      var p = points[i];
      var dx = p.x - last.x;
      var dy = p.y - last.y;
      if (dx * dx + dy * dy >= tolSq) {
        out.push(p);
        last = p;
      }
    }
    out.push(points[points.length - 1]);
    return out;
  }

  function traceSmoothStroke(ctx, pts, smoothing) {
    if (!pts || pts.length === 0) return;
    ctx.beginPath();
    if (pts.length === 1) {
      ctx.arc(pts[0].x, pts[0].y, 0.5, 0, Math.PI * 2);
      return;
    }
    ctx.moveTo(pts[0].x, pts[0].y);
    if (!smoothing || pts.length === 2) {
      for (var i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      return;
    }
    for (var j = 1; j < pts.length - 1; j++) {
      var midX = (pts[j].x + pts[j + 1].x) * 0.5;
      var midY = (pts[j].y + pts[j + 1].y) * 0.5;
      ctx.quadraticCurveTo(pts[j].x, pts[j].y, midX, midY);
    }
    var last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
  }

  function renderSingleStroke(ctx, stroke, nowMs) {
    if (!stroke || !stroke.points || stroke.points.length === 0) return;
    var pts = stroke.points;
    var tool = stroke.tool || 'brush';
    var width = Math.max(1, Number(stroke.width) || 3);
    var baseAlpha = clamp(Number(stroke.opacity != null ? stroke.opacity : 1), 0.05, 1);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (tool === 'laser') {
      var age = nowMs - (stroke.updatedAt || stroke.createdAt || nowMs);
      var life = stroke.lifeMs || 1850;
      var fade = clamp(1 - age / life, 0, 1);
      if (fade <= 0) {
        ctx.restore();
        return;
      }
      // Outer crimson/magenta laser glow
      ctx.globalAlpha = fade * 0.35;
      ctx.strokeStyle = stroke.color || '#ef4444';
      ctx.lineWidth = width * 3.4;
      ctx.shadowColor = stroke.color || '#ef4444';
      ctx.shadowBlur = 16;
      traceSmoothStroke(ctx, pts, true);
      ctx.stroke();

      // Crisp hot core
      ctx.shadowBlur = 6;
      ctx.globalAlpha = fade * 0.95;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, width * 0.72);
      traceSmoothStroke(ctx, pts, true);
      ctx.stroke();

      // Tip dot
      var tip = pts[pts.length - 1];
      ctx.globalAlpha = fade;
      ctx.fillStyle = stroke.color || '#ef4444';
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, Math.max(4, width * 1.4), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (tool === 'highlighter') {
      ctx.globalAlpha = Math.min(0.42, baseAlpha * 0.45);
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = stroke.color || '#facc15';
      ctx.lineWidth = Math.max(10, width * 3.2);
      traceSmoothStroke(ctx, pts, stroke.smoothing !== false);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (tool === 'pencil') {
      ctx.globalAlpha = baseAlpha * 0.85;
      ctx.strokeStyle = stroke.color || '#1f2328';
      ctx.lineWidth = Math.max(1, width * 0.75);
      traceSmoothStroke(ctx, pts, false);
      ctx.stroke();

      // Subtle textured secondary pass for graphite feel
      ctx.globalAlpha = baseAlpha * 0.32;
      ctx.lineWidth = Math.max(0.8, width * 0.45);
      ctx.setLineDash([1.5, 2.2]);
      ctx.translate(0.65, 0.45);
      traceSmoothStroke(ctx, pts, false);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Default smooth brush
    ctx.globalAlpha = baseAlpha;
    ctx.strokeStyle = stroke.color || '#5f55ee';
    ctx.lineWidth = width;
    if (pts.length === 1) {
      ctx.fillStyle = stroke.color || '#5f55ee';
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, width * 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      traceSmoothStroke(ctx, pts, stroke.smoothing !== false);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ========================================================================
     1. Paint / Freehand Drawing Engine
     ======================================================================== */
  function createPaintEngine(options) {
    var opts = options || {};
    var canvas = null;
    var ctx = null;
    var getViewport = opts.getViewport || function () { return { x: 0, y: 0, zoom: 1 }; };
    var getStrokes = opts.getStrokes || function () { return []; };
    var onStrokeAdd = opts.onStrokeAdd || function () {};
    var onStrokesRemove = opts.onStrokesRemove || function () {};
    var onColorPick = opts.onColorPick || function () {};
    var onFillAt = opts.onFillAt || function () {};
    var canDrawCheck = opts.canDraw || function () { return true; };
    var canDeleteOthersCheck = opts.canDeleteOthers || function () { return true; };
    var getAuthor = opts.getAuthor || function () { return { id: 'local', name: 'Вы' }; };

    var state = {
      tool: 'brush', // brush | highlighter | pencil | laser | eraser | eyedropper | fill
      color: '#5f55ee',
      width: 4,
      opacity: 1,
      smoothing: true,
      eraserRadius: 16,
      drawing: false,
      activeStroke: null,
      laserStrokes: [],
      laserRaf: 0,
      erasedIdsBatch: []
    };

    function resize() {
      if (!canvas) return;
      var parent = canvas.parentElement;
      if (!parent) return;
      var rect = parent.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.max(1, Math.round(rect.width));
      var h = Math.max(1, Math.round(rect.height));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        canvas.style.width = w + 'px';
        canvas.style.height = h + 'px';
      }
      render();
    }

    function screenToWorld(clientX, clientY) {
      if (!canvas) return { x: 0, y: 0 };
      var rect = canvas.getBoundingClientRect();
      var vp = getViewport();
      var z = vp.zoom || 1;
      return {
        x: (clientX - rect.left - (vp.x || 0)) / z,
        y: (clientY - rect.top - (vp.y || 0)) / z
      };
    }

    function hitTestStrokes(worldPt, radiusWorld) {
      var list = getStrokes() || [];
      var r = Math.max(4, radiusWorld || state.eraserRadius);
      var hits = [];
      for (var i = 0; i < list.length; i++) {
        var s = list[i];
        if (!s || !s.points || s.points.length === 0) continue;
        var extra = (Number(s.width) || 3) * (s.tool === 'highlighter' ? 1.6 : 0.6);
        var threshSq = (r + extra) * (r + extra);
        if (s.points.length === 1) {
          var dx = worldPt.x - s.points[0].x;
          var dy = worldPt.y - s.points[0].y;
          if (dx * dx + dy * dy <= threshSq) {
            hits.push(s);
          }
          continue;
        }
        for (var j = 0; j < s.points.length - 1; j++) {
          var p1 = s.points[j];
          var p2 = s.points[j + 1];
          if (distPointToSegmentSq(worldPt.x, worldPt.y, p1.x, p1.y, p2.x, p2.y) <= threshSq) {
            hits.push(s);
            break;
          }
        }
      }
      return hits;
    }

    function ensureLaserLoop() {
      if (state.laserRaf) return;
      function tick() {
        var now = Date.now();
        state.laserStrokes = state.laserStrokes.filter(function (ls) {
          return now - (ls.updatedAt || ls.createdAt) < (ls.lifeMs || 1850);
        });
        render();
        if (state.laserStrokes.length > 0 || (state.activeStroke && state.activeStroke.tool === 'laser')) {
          state.laserRaf = window.requestAnimationFrame(tick);
        } else {
          state.laserRaf = 0;
        }
      }
      state.laserRaf = window.requestAnimationFrame(tick);
    }

    function render() {
      if (!canvas || !ctx) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var vp = getViewport();
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.scale(dpr, dpr);
      ctx.translate(vp.x || 0, vp.y || 0);
      ctx.scale(vp.zoom || 1, vp.zoom || 1);

      var now = Date.now();
      var strokes = getStrokes() || [];
      for (var i = 0; i < strokes.length; i++) {
        renderSingleStroke(ctx, strokes[i], now);
      }
      if (state.activeStroke && state.activeStroke.tool !== 'laser') {
        renderSingleStroke(ctx, state.activeStroke, now);
      }
      for (var k = 0; k < state.laserStrokes.length; k++) {
        renderSingleStroke(ctx, state.laserStrokes[k], now);
      }
      if (state.activeStroke && state.activeStroke.tool === 'laser') {
        renderSingleStroke(ctx, state.activeStroke, now);
      }
      ctx.restore();
    }

    function sampleColorAt(clientX, clientY) {
      // Try pixel on paint canvas first
      if (canvas && ctx) {
        var rect = canvas.getBoundingClientRect();
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var px = Math.floor((clientX - rect.left) * dpr);
        var py = Math.floor((clientY - rect.top) * dpr);
        if (px >= 0 && py >= 0 && px < canvas.width && py < canvas.height) {
          try {
            var data = ctx.getImageData(px, py, 1, 1).data;
            if (data[3] > 30) {
              return rgbToHex(data[0], data[1], data[2]);
            }
          } catch (_) {}
        }
      }
      // Fallback: inspect DOM element beneath pointer
      if (canvas) {
        var prevPe = canvas.style.pointerEvents;
        canvas.style.pointerEvents = 'none';
        var el = document.elementFromPoint(clientX, clientY);
        canvas.style.pointerEvents = prevPe;
        if (el) {
          var nodeEl = el.closest('[data-node-id]');
          if (nodeEl) {
            var accent = nodeEl.getAttribute('data-accent') || nodeEl.style.getPropertyValue('--bn-accent');
            if (accent && /^#[0-9a-f]{3,8}$/i.test(accent.trim())) return accent.trim();
          }
          var cs = window.getComputedStyle(el);
          var bg = cs && cs.backgroundColor;
          var parsed = parseCssRgb(bg);
          if (parsed && parsed.a > 0.1) return rgbToHex(parsed.r, parsed.g, parsed.b);
        }
      }
      return state.color;
    }

    function handlePointerDown(e) {
      if (e.button !== 0) return false;
      var world = screenToWorld(e.clientX, e.clientY);

      if (state.tool === 'eyedropper') {
        var picked = sampleColorAt(e.clientX, e.clientY);
        if (picked) {
          state.color = picked;
          onColorPick(picked);
        }
        return true;
      }

      if (state.tool === 'fill') {
        if (!canDrawCheck()) return false;
        onFillAt(world, state.color, e);
        return true;
      }

      if (!canDrawCheck()) return false;

      if (state.tool === 'eraser') {
        state.drawing = true;
        state.erasedIdsBatch = [];
        eraseAtPoint(world);
        return true;
      }

      var author = getAuthor() || { id: 'local', name: 'Вы' };
      var stroke = {
        id: uid('strk'),
        tool: state.tool,
        color: state.tool === 'laser' ? '#ef4444' : state.color,
        width: state.width,
        opacity: state.opacity,
        smoothing: state.smoothing,
        points: [{ x: world.x, y: world.y }],
        authorId: author.id || 'local',
        authorName: author.name || 'Вы',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        lifeMs: state.tool === 'laser' ? 1850 : undefined
      };
      state.drawing = true;
      state.activeStroke = stroke;
      if (state.tool === 'laser') {
        ensureLaserLoop();
      } else {
        render();
      }
      return true;
    }

    function eraseAtPoint(world) {
      var vp = getViewport();
      var hits = hitTestStrokes(world, state.eraserRadius / (vp.zoom || 1));
      if (!hits.length) return;
      var author = getAuthor() || { id: 'local' };
      var allowOthers = canDeleteOthersCheck();
      var toRemove = [];
      for (var i = 0; i < hits.length; i++) {
        var h = hits[i];
        if (!allowOthers && h.authorId && h.authorId !== author.id) continue;
        if (state.erasedIdsBatch.indexOf(h.id) === -1) {
          state.erasedIdsBatch.push(h.id);
          toRemove.push(h.id);
        }
      }
      if (toRemove.length) {
        onStrokesRemove(toRemove);
        render();
      }
    }

    function handlePointerMove(e) {
      if (!state.drawing) return false;
      var world = screenToWorld(e.clientX, e.clientY);
      if (state.tool === 'eraser') {
        eraseAtPoint(world);
        return true;
      }
      if (!state.activeStroke) return false;
      var pts = state.activeStroke.points;
      var last = pts[pts.length - 1];
      var dx = world.x - last.x;
      var dy = world.y - last.y;
      if (dx * dx + dy * dy >= 2.2) {
        pts.push({ x: world.x, y: world.y });
        state.activeStroke.updatedAt = Date.now();
        if (state.activeStroke.tool === 'laser') {
          if (pts.length > 48) pts.shift();
          ensureLaserLoop();
        } else {
          render();
        }
      }
      return true;
    }

    function handlePointerUp() {
      if (!state.drawing) return false;
      state.drawing = false;
      if (state.tool === 'eraser') {
        state.erasedIdsBatch = [];
        return true;
      }
      var finished = state.activeStroke;
      state.activeStroke = null;
      if (!finished) return true;

      if (finished.tool === 'laser') {
        finished.updatedAt = Date.now();
        state.laserStrokes.push(finished);
        ensureLaserLoop();
      } else {
        finished.points = simplifyPoints(finished.points, finished.tool === 'pencil' ? 0.9 : 1.4);
        onStrokeAdd(finished);
        render();
      }
      return true;
    }

    function attach(el) {
      canvas = el;
      ctx = canvas ? canvas.getContext('2d') : null;
      resize();
    }

    function detach() {
      if (state.laserRaf) {
        window.cancelAnimationFrame(state.laserRaf);
        state.laserRaf = 0;
      }
      state.laserStrokes = [];
      state.activeStroke = null;
      state.drawing = false;
      canvas = null;
      ctx = null;
    }

    return {
      attach: attach,
      detach: detach,
      resize: resize,
      render: render,
      pointerDown: handlePointerDown,
      pointerMove: handlePointerMove,
      pointerUp: handlePointerUp,
      setTool: function (t) { state.tool = t || 'brush'; },
      getTool: function () { return state.tool; },
      setColor: function (c) { state.color = c || '#5f55ee'; },
      getColor: function () { return state.color; },
      setWidth: function (w) { state.width = clamp(Number(w) || 4, 1, 40); },
      getWidth: function () { return state.width; },
      setOpacity: function (o) { state.opacity = clamp(Number(o) || 1, 0.1, 1); },
      getOpacity: function () { return state.opacity; },
      setSmoothing: function (b) { state.smoothing = !!b; },
      getSmoothing: function () { return state.smoothing; },
      getSettings: function () {
        return {
          tool: state.tool,
          color: state.color,
          width: state.width,
          opacity: state.opacity,
          smoothing: state.smoothing
        };
      },
      hitTestStrokes: hitTestStrokes
    };
  }

  function rgbToHex(r, g, b) {
    function h(n) {
      var s = clamp(Math.round(n), 0, 255).toString(16);
      return s.length === 1 ? '0' + s : s;
    }
    return '#' + h(r) + h(g) + h(b);
  }

  function parseCssRgb(str) {
    if (!str) return null;
    var m = str.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if (!m) return null;
    return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] != null ? Number(m[4]) : 1 };
  }

  /* ========================================================================
     2. File Drop, Upload & Clipboard Paste Engine
     ======================================================================== */
  function readFileAsDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function (err) { reject(err); };
      reader.readAsDataURL(file);
    });
  }

  function loadImageEl(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () { resolve(img); };
      img.onerror = function (err) { reject(err); };
      img.src = src;
    });
  }

  function processImageFileToNodeData(file, worldPos) {
    return readFileAsDataUrl(file).then(function (dataUrl) {
      return loadImageEl(dataUrl).then(function (img) {
        var natW = img.naturalWidth || 400;
        var natH = img.naturalHeight || 300;
        // Scale down oversized uploads cleanly for localStorage/performance
        var maxStore = 1800;
        var finalUrl = dataUrl;
        if (natW > maxStore || natH > maxStore) {
          var ratio = Math.min(maxStore / natW, maxStore / natH);
          var c = document.createElement('canvas');
          c.width = Math.round(natW * ratio);
          c.height = Math.round(natH * ratio);
          var cctx = c.getContext('2d');
          cctx.drawImage(img, 0, 0, c.width, c.height);
          try {
            finalUrl = file.type === 'image/png' ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.9);
            natW = c.width;
            natH = c.height;
          } catch (_) {}
        }
        var maxDisplay = 420;
        var dispScale = Math.min(1, maxDisplay / Math.max(natW, natH));
        var dispW = Math.max(120, Math.round(natW * dispScale));
        var dispH = Math.max(90, Math.round(natH * dispScale));
        return {
          type: 'image',
          title: file.name || 'Изображение',
          x: Math.round((worldPos ? worldPos.x : 120) - dispW / 2),
          y: Math.round((worldPos ? worldPos.y : 120) - dispH / 2),
          w: dispW,
          h: dispH,
          style: {
            borderRadius: 10,
            opacity: 1,
            shadow: true
          },
          data: {
            src: finalUrl,
            originalSrc: finalUrl,
            caption: file.name || '',
            fileName: file.name || 'image.png',
            fileSize: file.size || 0,
            mimeType: file.type || 'image/png',
            naturalWidth: natW,
            naturalHeight: natH,
            mask: 'rounded',
            blendMode: 'normal',
            flipH: false,
            flipV: false,
            filters: { brightness: 100, contrast: 100, saturate: 100, blur: 0 },
            adjustments: Object.assign({}, DEFAULT_IMAGE_ADJUSTMENTS)
          }
        };
      });
    });
  }

  function processGenericFileToNodeData(file, worldPos) {
    return new Promise(function (resolve) {
      var ext = (file.name && file.name.indexOf('.') !== -1)
        ? file.name.split('.').pop().toUpperCase().slice(0, 6)
        : 'FILE';
      var isTextLike = /text|json|csv|xml|markdown|javascript/.test(file.type || '') || /\.(txt|md|json|csv|log|yml|yaml|sql|js|ts|css|html)$/i.test(file.name || '');

      function build(dataUrl, previewText) {
        resolve({
          type: 'file',
          title: file.name || 'Документ',
          x: Math.round((worldPos ? worldPos.x : 140) - 130),
          y: Math.round((worldPos ? worldPos.y : 140) - 56),
          w: 264,
          h: previewText ? 148 : 112,
          data: {
            fileName: file.name || 'document',
            fileSize: file.size || 0,
            fileSizeLabel: formatBytes(file.size || 0),
            mimeType: file.type || 'application/octet-stream',
            ext: ext,
            dataUrl: file.size <= 3 * 1024 * 1024 ? dataUrl : '',
            previewText: previewText || ''
          }
        });
      }

      if (file.size <= 3 * 1024 * 1024) {
        readFileAsDataUrl(file).then(function (dataUrl) {
          if (isTextLike && file.size <= 256 * 1024) {
            var tr = new FileReader();
            tr.onload = function () {
              build(dataUrl, String(tr.result || '').slice(0, 220));
            };
            tr.onerror = function () { build(dataUrl, ''); };
            tr.readAsText(file);
          } else {
            build(dataUrl, '');
          }
        }).catch(function () { build('', ''); });
      } else {
        build('', '');
      }
    });
  }

  function handleFileList(files, worldPos, callbacks) {
    var cb = callbacks || {};
    var list = Array.prototype.slice.call(files || []);
    if (!list.length) return Promise.resolve([]);
    var baseX = worldPos ? worldPos.x : 200;
    var baseY = worldPos ? worldPos.y : 160;
    var jobs = list.map(function (file, idx) {
      var pos = { x: baseX + idx * 36, y: baseY + idx * 36 };
      if (/\.laconio-board\.json$/i.test(file.name || '')) {
        return new Promise(function (resolve) {
          var r = new FileReader();
          r.onload = function () {
            try {
              var parsed = JSON.parse(r.result);
              if (cb.onImportBoard) cb.onImportBoard(parsed);
            } catch (err) {
              if (cb.onError) cb.onError('Не удалось прочитать JSON доски');
            }
            resolve(null);
          };
          r.readAsText(file);
        });
      }
      if ((file.type || '').indexOf('image/') === 0 || /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(file.name || '')) {
        return processImageFileToNodeData(file, pos).then(function (nodeSpec) {
          if (cb.onCreateNode) cb.onCreateNode(nodeSpec);
          return nodeSpec;
        });
      }
      return processGenericFileToNodeData(file, pos).then(function (nodeSpec) {
        if (cb.onCreateNode) cb.onCreateNode(nodeSpec);
        return nodeSpec;
      });
    });
    return Promise.all(jobs);
  }

  function handleClipboardPaste(e, worldPos, callbacks) {
    var cb = callbacks || {};
    var cd = e && e.clipboardData;
    if (!cd) return false;

    var files = [];
    if (cd.items && cd.items.length) {
      for (var i = 0; i < cd.items.length; i++) {
        var item = cd.items[i];
        if (item.kind === 'file') {
          var f = item.getAsFile();
          if (f) files.push(f);
        }
      }
    } else if (cd.files && cd.files.length) {
      files = Array.prototype.slice.call(cd.files);
    }

    if (files.length) {
      e.preventDefault();
      handleFileList(files, worldPos, cb);
      return true;
    }

    var text = cd.getData && cd.getData('text/plain');
    if (text && text.trim()) {
      var trimmed = text.trim();
      // Check if board JSON
      if (trimmed.charAt(0) === '{' && trimmed.indexOf('"nodes"') !== -1) {
        try {
          var parsed = JSON.parse(trimmed);
          if (parsed && Array.isArray(parsed.nodes) && cb.onImportBoard) {
            e.preventDefault();
            cb.onImportBoard(parsed);
            return true;
          }
        } catch (_) {}
      }
      // Paste as sticky/text node
      e.preventDefault();
      if (cb.onCreateNode) {
        cb.onCreateNode({
          type: trimmed.length > 120 ? 'sticky' : 'text',
          title: trimmed.slice(0, 60),
          x: Math.round((worldPos ? worldPos.x : 200) - 110),
          y: Math.round((worldPos ? worldPos.y : 160) - 55),
          w: trimmed.length > 120 ? 240 : 220,
          h: trimmed.length > 120 ? 150 : 64,
          data: {
            text: trimmed,
            color: '#fef08a'
          }
        });
      }
      return true;
    }
    return false;
  }

  /* ========================================================================
     3. Interactive Image Crop, Lasso Cutout & Photoshop Studio Modal
     ======================================================================== */
  function openImageStudioModal(node, onApply) {
    if (!node || !node.data || !node.data.src) return null;

    var existing = document.getElementById('lbs-image-studio-modal');
    if (existing) existing.remove();

    var rawF = (node.data && node.data.filters) || {};
    var rawAdj = (node.data && node.data.adjustments) || {};
    var rawSt = node.style || {};
    var adj = Object.assign({}, DEFAULT_IMAGE_ADJUSTMENTS, rawAdj, {
      brightness: rawF.brightness != null ? Number(rawF.brightness) : (rawAdj.brightness != null ? Number(rawAdj.brightness) : 100),
      contrast: rawF.contrast != null ? Number(rawF.contrast) : (rawAdj.contrast != null ? Number(rawAdj.contrast) : 100),
      saturation: rawF.saturate != null ? Number(rawF.saturate) : (rawAdj.saturation != null ? Number(rawAdj.saturation) : 100),
      blur: rawF.blur != null ? Number(rawF.blur) : (rawAdj.blur != null ? Number(rawAdj.blur) : 0),
      opacity: rawSt.opacity != null ? Math.round(Number(rawSt.opacity) * 100) : (rawAdj.opacity != null ? Number(rawAdj.opacity) : 100),
      radius: rawSt.borderRadius != null ? Number(rawSt.borderRadius) : (rawAdj.radius != null ? Number(rawAdj.radius) : 10),
      shadow: rawSt.shadow !== undefined ? !!rawSt.shadow : (rawAdj.shadow !== undefined ? !!rawAdj.shadow : true),
      mask: (node.data && node.data.mask) || rawAdj.mask || 'rounded',
      blendMode: (node.data && node.data.blendMode) || rawAdj.blendMode || 'normal',
      flipH: Boolean((node.data && node.data.flipH) || rawAdj.flipH),
      flipV: Boolean((node.data && node.data.flipV) || rawAdj.flipV),
      rotation: Number(rawAdj.rotation || 0)
    });
    var srcUrl = node.data.src;
    var originalSrc = node.data.originalSrc || srcUrl;

    var studioState = {
      mode: 'adjust', // adjust | crop | lasso
      aspect: 'free', // free | 16:9 | 4:3 | 1:1
      adj: adj,
      cropRect: { x: 0.08, y: 0.08, w: 0.84, h: 0.84 }, // normalized 0..1
      lassoPoints: [], // normalized 0..1
      lassoClosed: false,
      lassoInvert: false,
      img: null,
      dragMode: null, // move | nw | ne | sw | se | new-crop | lasso
      dragStart: null,
      cropStart: null
    };

    var overlay = document.createElement('div');
    overlay.id = 'lbs-image-studio-modal';
    overlay.className = 'lbs-modal-backdrop';
    overlay.innerHTML = [
      '<div class="lbs-studio-modal" role="dialog" aria-modal="true" aria-label="Фотостудия и вырезка">',
      '  <div class="lbs-studio-header">',
      '    <div class="lbs-studio-title-group">',
      '      <span class="lbs-studio-badge">STUDIO</span>',
      '      <h3>Редактор изображения, обрезка и лассо</h3>',
      '      <span class="lbs-studio-filename">' + escapeXml(node.title || node.data.fileName || 'Изображение') + '</span>',
      '    </div>',
      '    <div class="lbs-studio-mode-tabs">',
      '      <button type="button" class="lbs-mode-tab active" data-studio-mode="adjust">Коррекция и маска</button>',
      '      <button type="button" class="lbs-mode-tab" data-studio-mode="crop">Обрезка (Crop)</button>',
      '      <button type="button" class="lbs-mode-tab" data-studio-mode="lasso">Лассо-вырезка</button>',
      '    </div>',
      '    <button type="button" class="lbs-icon-btn" data-studio-close title="Закрыть">✕</button>',
      '  </div>',
      '  <div class="lbs-studio-body">',
      '    <div class="lbs-studio-stage">',
      '      <div class="lbs-studio-canvas-wrap">',
      '        <canvas class="lbs-studio-canvas"></canvas>',
      '      </div>',
      '      <div class="lbs-studio-stage-hint" data-studio-hint>Настройте фильтры, маску и трансформации с живым предпросмотром</div>',
      '    </div>',
      '    <aside class="lbs-studio-controls">',
      '      <div class="lbs-studio-panel" data-panel="adjust">',
      '        <div class="lbs-ctrl-section-title">Цветокоррекция (Photoshop)</div>',
      sliderHtml('brightness', 'Яркость', adj.brightness, 20, 200, '%'),
      sliderHtml('contrast', 'Контраст', adj.contrast, 20, 200, '%'),
      sliderHtml('saturation', 'Насыщенность', adj.saturation, 0, 220, '%'),
      sliderHtml('blur', 'Размытие', adj.blur, 0, 20, 'px'),
      sliderHtml('opacity', 'Непрозрачность', adj.opacity, 10, 100, '%'),
      sliderHtml('radius', 'Скругление углов', adj.radius, 0, 64, 'px'),
      '        <div class="lbs-ctrl-section-title">Маска формы</div>',
      '        <div class="lbs-seg-row" data-seg="mask">',
      '          <button type="button" data-val="none" class="' + (adj.mask === 'none' ? 'active' : '') + '">Нет</button>',
      '          <button type="button" data-val="rounded" class="' + (adj.mask === 'rounded' ? 'active' : '') + '">Скругл.</button>',
      '          <button type="button" data-val="circle" class="' + (adj.mask === 'circle' ? 'active' : '') + '">Круг</button>',
      '          <button type="button" data-val="diamond" class="' + (adj.mask === 'diamond' ? 'active' : '') + '">Ромб</button>',
      '        </div>',
      '        <div class="lbs-ctrl-section-title">Наложение и трансформация</div>',
      '        <div class="lbs-ctrl-row">',
      '          <label>Blend Mode</label>',
      '          <select class="lbs-select" data-adj-select="blendMode">',
      '            <option value="normal"' + (adj.blendMode === 'normal' ? ' selected' : '') + '>Normal</option>',
      '            <option value="multiply"' + (adj.blendMode === 'multiply' ? ' selected' : '') + '>Multiply</option>',
      '            <option value="screen"' + (adj.blendMode === 'screen' ? ' selected' : '') + '>Screen</option>',
      '            <option value="overlay"' + (adj.blendMode === 'overlay' ? ' selected' : '') + '>Overlay</option>',
      '          </select>',
      '        </div>',
      '        <div class="lbs-btn-grid">',
      '          <button type="button" class="lbs-btn-sm" data-transform="flipH">⇄ Отразить H</button>',
      '          <button type="button" class="lbs-btn-sm" data-transform="flipV">⇅ Отразить V</button>',
      '          <button type="button" class="lbs-btn-sm" data-transform="rot90">↻ Повернуть 90°</button>',
      '          <button type="button" class="lbs-btn-sm" data-transform="shadow">' + (adj.shadow ? '✓ Тень вкл' : 'Тень выкл') + '</button>',
      '        </div>',
      '      </div>',
      '      <div class="lbs-studio-panel hidden" data-panel="crop">',
      '        <div class="lbs-ctrl-section-title">Пропорции обрезки</div>',
      '        <div class="lbs-seg-row" data-seg="aspect">',
      '          <button type="button" data-val="free" class="active">Свободно</button>',
      '          <button type="button" data-val="16:9">16:9</button>',
      '          <button type="button" data-val="4:3">4:3</button>',
      '          <button type="button" data-val="1:1">1:1</button>',
      '        </div>',
      '        <p class="lbs-ctrl-help">Перетащите рамку или её углы на холсте, чтобы точно выбрать область обрезки.</p>',
      '        <button type="button" class="lbs-btn-sm lbs-btn-block" data-crop-reset>Сбросить рамку на весь кадр</button>',
      '      </div>',
      '      <div class="lbs-studio-panel hidden" data-panel="lasso">',
      '        <div class="lbs-ctrl-section-title">Произвольная вырезка (Lasso PNG)</div>',
      '        <p class="lbs-ctrl-help">Зажмите ЛКМ и обведите нужный объект на изображении. При сохранении создастся слой с прозрачным фоном (PNG).</p>',
      '        <label class="lbs-check-row"><input type="checkbox" data-lasso-invert /> Инвертировать область (вырезать дыру)</label>',
      '        <div class="lbs-btn-grid">',
      '          <button type="button" class="lbs-btn-sm" data-lasso-clear>Очистить контур</button>',
      '          <button type="button" class="lbs-btn-sm" data-restore-orig>Вернуть оригинал</button>',
      '        </div>',
      '      </div>',
      '    </aside>',
      '  </div>',
      '  <div class="lbs-studio-footer">',
      '    <button type="button" class="lbs-btn" data-studio-reset>Сбросить всё</button>',
      '    <div class="lbs-studio-footer-right">',
      '      <button type="button" class="lbs-btn" data-studio-close>Отмена</button>',
      '      <button type="button" class="lbs-btn" data-studio-apply="live">Применить фильтры</button>',
      '      <button type="button" class="lbs-btn lbs-btn-primary" data-studio-apply="bake">Запечь в PNG-слой</button>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');

    document.body.appendChild(overlay);

    var canvas = overlay.querySelector('.lbs-studio-canvas');
    var cctx = canvas.getContext('2d');
    var hintEl = overlay.querySelector('[data-studio-hint]');
    var drawBox = { x: 0, y: 0, w: 1, h: 1 };

    function sliderHtml(key, label, val, min, max, unit) {
      return [
        '<div class="lbs-slider-row">',
        '  <div class="lbs-slider-head"><span>' + label + '</span><span class="lbs-mono" data-val-label="' + key + '">' + val + unit + '</span></div>',
        '  <input type="range" min="' + min + '" max="' + max + '" value="' + val + '" data-adj-slider="' + key + '" data-unit="' + unit + '" />',
        '</div>'
      ].join('');
    }

    function computeDrawBox(cw, ch, img) {
      var rot = ((studioState.adj.rotation || 0) % 360 + 360) % 360;
      var iw = (rot === 90 || rot === 270) ? img.naturalHeight : img.naturalWidth;
      var ih = (rot === 90 || rot === 270) ? img.naturalWidth : img.naturalHeight;
      var pad = 28;
      var availW = Math.max(80, cw - pad * 2);
      var availH = Math.max(80, ch - pad * 2);
      var s = Math.min(availW / iw, availH / ih, 1.5);
      var dw = Math.round(iw * s);
      var dh = Math.round(ih * s);
      return {
        x: Math.round((cw - dw) / 2),
        y: Math.round((ch - dh) / 2),
        w: dw,
        h: dh
      };
    }

    function drawCheckerboard(ctx2, x, y, w, h) {
      var sz = 10;
      var dark = getThemeMode() === 'dark';
      var c1 = dark ? '#1d2029' : '#e8ebf0';
      var c2 = dark ? '#252935' : '#f7f8fb';
      ctx2.save();
      ctx2.beginPath();
      ctx2.rect(x, y, w, h);
      ctx2.clip();
      for (var row = 0; row < h; row += sz) {
        for (var col = 0; col < w; col += sz) {
          ctx2.fillStyle = (((row / sz) + (col / sz)) % 2 === 0) ? c1 : c2;
          ctx2.fillRect(x + col, y + row, sz, sz);
        }
      }
      ctx2.restore();
    }

    function applyMaskPath(ctx2, x, y, w, h, mask, radius) {
      if (mask === 'circle') {
        ctx2.beginPath();
        ctx2.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        ctx2.clip();
      } else if (mask === 'diamond') {
        ctx2.beginPath();
        ctx2.moveTo(x + w / 2, y);
        ctx2.lineTo(x + w, y + h / 2);
        ctx2.lineTo(x + w / 2, y + h);
        ctx2.lineTo(x, y + h / 2);
        ctx2.closePath();
        ctx2.clip();
      } else if (mask === 'rounded' || radius > 0) {
        var r = mask === 'rounded' ? Math.max(20, radius) : radius;
        r = Math.min(r, w / 2, h / 2);
        roundRectPath(ctx2, x, y, w, h, r);
        ctx2.clip();
      }
    }

    function renderPreview() {
      var wrap = overlay.querySelector('.lbs-studio-canvas-wrap');
      if (!wrap || !studioState.img) return;
      var rect = wrap.getBoundingClientRect();
      var cw = Math.max(320, Math.round(rect.width));
      var ch = Math.max(280, Math.round(rect.height));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      cctx.clearRect(0, 0, cw, ch);
      drawBox = computeDrawBox(cw, ch, studioState.img);

      drawCheckerboard(cctx, drawBox.x, drawBox.y, drawBox.w, drawBox.h);

      cctx.save();
      var a = studioState.adj;
      cctx.globalAlpha = clamp((a.opacity || 100) / 100, 0.1, 1);
      if (a.shadow) {
        cctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
        cctx.shadowBlur = 18;
        cctx.shadowOffsetY = 6;
      }
      applyMaskPath(cctx, drawBox.x, drawBox.y, drawBox.w, drawBox.h, a.mask, a.radius);
      cctx.shadowColor = 'transparent';
      cctx.filter = buildFilterCss(a);

      // Transform around center of drawBox
      cctx.translate(drawBox.x + drawBox.w / 2, drawBox.y + drawBox.h / 2);
      if (a.rotation) cctx.rotate((a.rotation * Math.PI) / 180);
      cctx.scale(a.flipH ? -1 : 1, a.flipV ? -1 : 1);
      var rot = ((a.rotation || 0) % 360 + 360) % 360;
      var rw = (rot === 90 || rot === 270) ? drawBox.h : drawBox.w;
      var rh = (rot === 90 || rot === 270) ? drawBox.w : drawBox.h;
      cctx.drawImage(studioState.img, -rw / 2, -rh / 2, rw, rh);
      cctx.restore();

      // Mode Overlays
      if (studioState.mode === 'crop') {
        var cr = studioState.cropRect;
        var cx = drawBox.x + cr.x * drawBox.w;
        var cy = drawBox.y + cr.y * drawBox.h;
        var cw2 = cr.w * drawBox.w;
        var ch2 = cr.h * drawBox.h;

        // Dim outside
        cctx.save();
        cctx.fillStyle = 'rgba(10, 12, 18, 0.56)';
        cctx.beginPath();
        cctx.rect(drawBox.x, drawBox.y, drawBox.w, drawBox.h);
        cctx.rect(cx, cy, cw2, ch2);
        cctx.fill('evenodd');

        // Crisp crop frame + rule-of-thirds grid
        cctx.strokeStyle = '#ffffff';
        cctx.lineWidth = 2;
        cctx.strokeRect(cx, cy, cw2, ch2);

        cctx.strokeStyle = 'rgba(255,255,255,0.35)';
        cctx.lineWidth = 1;
        cctx.beginPath();
        cctx.moveTo(cx + cw2 / 3, cy); cctx.lineTo(cx + cw2 / 3, cy + ch2);
        cctx.moveTo(cx + (cw2 * 2) / 3, cy); cctx.lineTo(cx + (cw2 * 2) / 3, cy + ch2);
        cctx.moveTo(cx, cy + ch2 / 3); cctx.lineTo(cx + cw2, cy + ch2 / 3);
        cctx.moveTo(cx, cy + (ch2 * 2) / 3); cctx.lineTo(cx + cw2, cy + (ch2 * 2) / 3);
        cctx.stroke();

        // Corner handles
        var handles = [
          [cx, cy], [cx + cw2, cy], [cx, cy + ch2], [cx + cw2, cy + ch2]
        ];
        cctx.fillStyle = '#5f55ee';
        cctx.strokeStyle = '#ffffff';
        cctx.lineWidth = 2;
        handles.forEach(function (h) {
          cctx.beginPath();
          cctx.rect(h[0] - 5, h[1] - 5, 10, 10);
          cctx.fill();
          cctx.stroke();
        });
        cctx.restore();
      } else if (studioState.mode === 'lasso' && studioState.lassoPoints.length > 0) {
        cctx.save();
        var pts = studioState.lassoPoints;
        cctx.beginPath();
        cctx.moveTo(drawBox.x + pts[0].x * drawBox.w, drawBox.y + pts[0].y * drawBox.h);
        for (var i = 1; i < pts.length; i++) {
          cctx.lineTo(drawBox.x + pts[i].x * drawBox.w, drawBox.y + pts[i].y * drawBox.h);
        }
        if (studioState.lassoClosed) {
          cctx.closePath();
          cctx.fillStyle = 'rgba(95, 85, 238, 0.22)';
          cctx.fill();
        }
        cctx.strokeStyle = '#ffffff';
        cctx.lineWidth = 2.5;
        cctx.stroke();
        cctx.strokeStyle = '#5f55ee';
        cctx.lineWidth = 1.5;
        cctx.setLineDash([5, 4]);
        cctx.stroke();
        cctx.restore();
      }
    }

    function applyAspectToCrop(aspect) {
      if (aspect === 'free') return;
      var map = { '16:9': 16 / 9, '4:3': 4 / 3, '1:1': 1 };
      var target = map[aspect];
      if (!target || !drawBox.w || !drawBox.h) return;
      var cr = studioState.cropRect;
      var pxW = cr.w * drawBox.w;
      var pxH = pxW / target;
      if (pxH > drawBox.h * 0.9) {
        pxH = drawBox.h * 0.9;
        pxW = pxH * target;
      }
      cr.w = clamp(pxW / drawBox.w, 0.1, 1);
      cr.h = clamp(pxH / drawBox.h, 0.1, 1);
      cr.x = clamp(cr.x, 0, 1 - cr.w);
      cr.y = clamp(cr.y, 0, 1 - cr.h);
    }

    function bakeResult(bakeFilters) {
      if (!studioState.img) return null;
      var a = studioState.adj;
      var rot = ((a.rotation || 0) % 360 + 360) % 360;
      var baseW = (rot === 90 || rot === 270) ? studioState.img.naturalHeight : studioState.img.naturalWidth;
      var baseH = (rot === 90 || rot === 270) ? studioState.img.naturalWidth : studioState.img.naturalHeight;

      // Step 1: Render base rotated/flipped image onto intermediate canvas
      var baseCanvas = document.createElement('canvas');
      baseCanvas.width = baseW;
      baseCanvas.height = baseH;
      var bctx = baseCanvas.getContext('2d');
      bctx.save();
      if (bakeFilters) {
        bctx.globalAlpha = clamp((a.opacity || 100) / 100, 0.1, 1);
        bctx.filter = buildFilterCss(a);
      }
      bctx.translate(baseW / 2, baseH / 2);
      if (rot) bctx.rotate((rot * Math.PI) / 180);
      bctx.scale(a.flipH ? -1 : 1, a.flipV ? -1 : 1);
      var rw = (rot === 90 || rot === 270) ? baseH : baseW;
      var rh = (rot === 90 || rot === 270) ? baseW : baseH;
      bctx.drawImage(studioState.img, -rw / 2, -rh / 2, rw, rh);
      bctx.restore();

      var outCanvas = baseCanvas;
      var changedGeometry = false;

      // Step 2: Apply Lasso Cutout if drawn
      if (studioState.lassoClosed && studioState.lassoPoints.length >= 3) {
        changedGeometry = true;
        var pts = studioState.lassoPoints;
        var minX = 1, minY = 1, maxX = 0, maxY = 0;
        for (var i = 0; i < pts.length; i++) {
          if (pts[i].x < minX) minX = pts[i].x;
          if (pts[i].y < minY) minY = pts[i].y;
          if (pts[i].x > maxX) maxX = pts[i].x;
          if (pts[i].y > maxY) maxY = pts[i].y;
        }
        var cutCanvas = document.createElement('canvas');
        if (studioState.lassoInvert) {
          cutCanvas.width = baseW;
          cutCanvas.height = baseH;
          var ic = cutCanvas.getContext('2d');
          ic.drawImage(baseCanvas, 0, 0);
          ic.globalCompositeOperation = 'destination-out';
          ic.beginPath();
          ic.moveTo(pts[0].x * baseW, pts[0].y * baseH);
          for (var j = 1; j < pts.length; j++) ic.lineTo(pts[j].x * baseW, pts[j].y * baseH);
          ic.closePath();
          ic.fill();
        } else {
          var sx = Math.floor(minX * baseW);
          var sy = Math.floor(minY * baseH);
          var sw = Math.max(16, Math.ceil((maxX - minX) * baseW));
          var sh = Math.max(16, Math.ceil((maxY - minY) * baseH));
          cutCanvas.width = sw;
          cutCanvas.height = sh;
          var cc = cutCanvas.getContext('2d');
          cc.beginPath();
          cc.moveTo(pts[0].x * baseW - sx, pts[0].y * baseH - sy);
          for (var k = 1; k < pts.length; k++) cc.lineTo(pts[k].x * baseW - sx, pts[k].y * baseH - sy);
          cc.closePath();
          cc.clip();
          cc.drawImage(baseCanvas, -sx, -sy);
        }
        outCanvas = cutCanvas;
      } else if (studioState.mode === 'crop' || (studioState.cropRect.w < 0.999 || studioState.cropRect.h < 0.999)) {
        // Apply Crop if user interacted in crop mode or adjusted crop
        if (studioState.mode === 'crop') {
          changedGeometry = true;
          var cr = studioState.cropRect;
          var cx = Math.floor(cr.x * baseW);
          var cy = Math.floor(cr.y * baseH);
          var cw = Math.max(16, Math.round(cr.w * baseW));
          var ch = Math.max(16, Math.round(cr.h * baseH));
          var cropCanvas = document.createElement('canvas');
          cropCanvas.width = cw;
          cropCanvas.height = ch;
          cropCanvas.getContext('2d').drawImage(baseCanvas, cx, cy, cw, ch, 0, 0, cw, ch);
          outCanvas = cropCanvas;
        }
      }

      // Step 3: If baking filters and mask is active, bake mask too
      if (bakeFilters && (a.mask !== 'none' || a.radius > 0)) {
        var masked = document.createElement('canvas');
        masked.width = outCanvas.width;
        masked.height = outCanvas.height;
        var mctx = masked.getContext('2d');
        applyMaskPath(mctx, 0, 0, masked.width, masked.height, a.mask, a.radius);
        mctx.drawImage(outCanvas, 0, 0);
        outCanvas = masked;
      }

      if (bakeFilters) {
        return {
          src: outCanvas.toDataURL('image/png'),
          originalSrc: originalSrc,
          naturalWidth: outCanvas.width,
          naturalHeight: outCanvas.height,
          filters: { brightness: 100, contrast: 100, saturate: 100, blur: 0 },
          mask: 'none',
          blendMode: a.blendMode || 'normal',
          flipH: false,
          flipV: false,
          opacity: 1,
          borderRadius: 0,
          shadow: !!a.shadow,
          adjustments: Object.assign({}, DEFAULT_IMAGE_ADJUSTMENTS, { shadow: a.shadow, blendMode: a.blendMode }),
          baked: true
        };
      }

      return {
        src: changedGeometry ? outCanvas.toDataURL('image/png') : srcUrl,
        originalSrc: originalSrc,
        naturalWidth: changedGeometry ? outCanvas.width : studioState.img.naturalWidth,
        naturalHeight: changedGeometry ? outCanvas.height : studioState.img.naturalHeight,
        filters: {
          brightness: a.brightness,
          contrast: a.contrast,
          saturate: a.saturation,
          blur: a.blur
        },
        mask: a.mask || 'rounded',
        blendMode: a.blendMode || 'normal',
        flipH: !!a.flipH,
        flipV: !!a.flipV,
        opacity: clamp((a.opacity || 100) / 100, 0.1, 1),
        borderRadius: Number(a.radius) || 0,
        shadow: !!a.shadow,
        rotation: Number(a.rotation) || 0,
        adjustments: Object.assign({}, a),
        baked: false
      };
    }

    function getCanvasNormPt(e) {
      var rect = canvas.getBoundingClientRect();
      var px = e.clientX - rect.left;
      var py = e.clientY - rect.top;
      return {
        px: px,
        py: py,
        nx: clamp((px - drawBox.x) / Math.max(1, drawBox.w), 0, 1),
        ny: clamp((py - drawBox.y) / Math.max(1, drawBox.h), 0, 1)
      };
    }

    canvas.addEventListener('pointerdown', function (e) {
      var p = getCanvasNormPt(e);
      if (studioState.mode === 'lasso') {
        studioState.dragMode = 'lasso';
        studioState.lassoClosed = false;
        studioState.lassoPoints = [{ x: p.nx, y: p.ny }];
        try { if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId); } catch (_) {}
        renderPreview();
        return;
      }
      if (studioState.mode === 'crop') {
        var cr = studioState.cropRect;
        var x1 = drawBox.x + cr.x * drawBox.w;
        var y1 = drawBox.y + cr.y * drawBox.h;
        var x2 = x1 + cr.w * drawBox.w;
        var y2 = y1 + cr.h * drawBox.h;
        var tol = 14;
        var dm = 'new-crop';
        if (Math.hypot(p.px - x1, p.py - y1) < tol) dm = 'nw';
        else if (Math.hypot(p.px - x2, p.py - y1) < tol) dm = 'ne';
        else if (Math.hypot(p.px - x1, p.py - y2) < tol) dm = 'sw';
        else if (Math.hypot(p.px - x2, p.py - y2) < tol) dm = 'se';
        else if (p.px >= x1 && p.px <= x2 && p.py >= y1 && p.py <= y2) dm = 'move';

        studioState.dragMode = dm;
        studioState.dragStart = p;
        studioState.cropStart = Object.assign({}, cr);
        try { if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });

    canvas.addEventListener('pointermove', function (e) {
      if (!studioState.dragMode) return;
      var p = getCanvasNormPt(e);
      if (studioState.dragMode === 'lasso') {
        var pts = studioState.lassoPoints;
        var last = pts[pts.length - 1];
        if (!last || Math.hypot(p.nx - last.x, p.ny - last.y) > 0.008) {
          pts.push({ x: p.nx, y: p.ny });
          renderPreview();
        }
        return;
      }
      var cs = studioState.cropStart;
      var dx = p.nx - studioState.dragStart.nx;
      var dy = p.ny - studioState.dragStart.ny;
      var cr = studioState.cropRect;
      if (studioState.dragMode === 'move') {
        cr.x = clamp(cs.x + dx, 0, 1 - cs.w);
        cr.y = clamp(cs.y + dy, 0, 1 - cs.h);
      } else if (studioState.dragMode === 'new-crop') {
        cr.x = Math.min(studioState.dragStart.nx, p.nx);
        cr.y = Math.min(studioState.dragStart.ny, p.ny);
        cr.w = Math.max(0.05, Math.abs(p.nx - studioState.dragStart.nx));
        cr.h = Math.max(0.05, Math.abs(p.ny - studioState.dragStart.ny));
      } else if (studioState.dragMode === 'se') {
        cr.w = clamp(cs.w + dx, 0.06, 1 - cs.x);
        cr.h = clamp(cs.h + dy, 0.06, 1 - cs.y);
      } else if (studioState.dragMode === 'nw') {
        var nx = clamp(cs.x + dx, 0, cs.x + cs.w - 0.06);
        var ny = clamp(cs.y + dy, 0, cs.y + cs.h - 0.06);
        cr.w = cs.x + cs.w - nx;
        cr.h = cs.y + cs.h - ny;
        cr.x = nx;
        cr.y = ny;
      } else if (studioState.dragMode === 'ne') {
        var ny2 = clamp(cs.y + dy, 0, cs.y + cs.h - 0.06);
        cr.w = clamp(cs.w + dx, 0.06, 1 - cs.x);
        cr.h = cs.y + cs.h - ny2;
        cr.y = ny2;
      } else if (studioState.dragMode === 'sw') {
        var nx2 = clamp(cs.x + dx, 0, cs.x + cs.w - 0.06);
        cr.w = cs.x + cs.w - nx2;
        cr.x = nx2;
        cr.h = clamp(cs.h + dy, 0.06, 1 - cs.y);
      }
      if (studioState.aspect !== 'free' && studioState.dragMode !== 'move') {
        applyAspectToCrop(studioState.aspect);
      }
      renderPreview();
    });

    canvas.addEventListener('pointerup', function () {
      if (studioState.dragMode === 'lasso' && studioState.lassoPoints.length >= 3) {
        studioState.lassoClosed = true;
      }
      studioState.dragMode = null;
      renderPreview();
    });

    // Mode tabs
    overlay.querySelectorAll('[data-studio-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        studioState.mode = btn.getAttribute('data-studio-mode');
        overlay.querySelectorAll('[data-studio-mode]').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
        overlay.querySelectorAll('[data-panel]').forEach(function (p) {
          p.classList.toggle('hidden', p.getAttribute('data-panel') !== studioState.mode);
        });
        if (hintEl) {
          hintEl.textContent = studioState.mode === 'crop'
            ? 'Потяните углы рамки или нарисуйте новую область для обрезки'
            : studioState.mode === 'lasso'
              ? 'Обведите объект мышкой для создания прозрачного PNG-слоя'
              : 'Настройте фильтры, маску и трансформации с живым предпросмотром';
        }
        renderPreview();
      });
    });

    // Sliders
    overlay.querySelectorAll('[data-adj-slider]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var k = inp.getAttribute('data-adj-slider');
        var unit = inp.getAttribute('data-unit') || '';
        studioState.adj[k] = Number(inp.value);
        var lbl = overlay.querySelector('[data-val-label="' + k + '"]');
        if (lbl) lbl.textContent = inp.value + unit;
        renderPreview();
      });
    });

    // Segments (mask / aspect)
    overlay.querySelectorAll('[data-seg]').forEach(function (seg) {
      var type = seg.getAttribute('data-seg');
      seg.querySelectorAll('button').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var val = btn.getAttribute('data-val');
          seg.querySelectorAll('button').forEach(function (b) { b.classList.toggle('active', b === btn); });
          if (type === 'mask') studioState.adj.mask = val;
          if (type === 'aspect') {
            studioState.aspect = val;
            applyAspectToCrop(val);
          }
          renderPreview();
        });
      });
    });

    var blendSel = overlay.querySelector('[data-adj-select="blendMode"]');
    if (blendSel) {
      blendSel.addEventListener('change', function () {
        studioState.adj.blendMode = blendSel.value;
      });
    }

    overlay.querySelectorAll('[data-transform]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tr = btn.getAttribute('data-transform');
        if (tr === 'flipH') studioState.adj.flipH = !studioState.adj.flipH;
        if (tr === 'flipV') studioState.adj.flipV = !studioState.adj.flipV;
        if (tr === 'rot90') studioState.adj.rotation = ((studioState.adj.rotation || 0) + 90) % 360;
        if (tr === 'shadow') {
          studioState.adj.shadow = !studioState.adj.shadow;
          btn.textContent = studioState.adj.shadow ? '✓ Тень вкл' : 'Тень выкл';
        }
        renderPreview();
      });
    });

    var cropResetBtn = overlay.querySelector('[data-crop-reset]');
    if (cropResetBtn) {
      cropResetBtn.addEventListener('click', function () {
        studioState.cropRect = { x: 0, y: 0, w: 1, h: 1 };
        renderPreview();
      });
    }

    var lassoInv = overlay.querySelector('[data-lasso-invert]');
    if (lassoInv) {
      lassoInv.addEventListener('change', function () {
        studioState.lassoInvert = !!lassoInv.checked;
        renderPreview();
      });
    }

    var lassoClear = overlay.querySelector('[data-lasso-clear]');
    if (lassoClear) {
      lassoClear.addEventListener('click', function () {
        studioState.lassoPoints = [];
        studioState.lassoClosed = false;
        renderPreview();
      });
    }

    var restoreOrig = overlay.querySelector('[data-restore-orig]');
    if (restoreOrig) {
      restoreOrig.addEventListener('click', function () {
        srcUrl = originalSrc;
        studioState.lassoPoints = [];
        studioState.lassoClosed = false;
        loadImageEl(srcUrl).then(function (img) {
          studioState.img = img;
          renderPreview();
        });
      });
    }

    var resetAllBtn = overlay.querySelector('[data-studio-reset]');
    if (resetAllBtn) {
      resetAllBtn.addEventListener('click', function () {
        studioState.adj = Object.assign({}, DEFAULT_IMAGE_ADJUSTMENTS);
        studioState.cropRect = { x: 0.08, y: 0.08, w: 0.84, h: 0.84 };
        studioState.lassoPoints = [];
        studioState.lassoClosed = false;
        overlay.querySelectorAll('[data-adj-slider]').forEach(function (inp) {
          var k = inp.getAttribute('data-adj-slider');
          var unit = inp.getAttribute('data-unit') || '';
          inp.value = studioState.adj[k];
          var lbl = overlay.querySelector('[data-val-label="' + k + '"]');
          if (lbl) lbl.textContent = inp.value + unit;
        });
        renderPreview();
      });
    }

    function close() {
      overlay.remove();
    }

    overlay.querySelectorAll('[data-studio-close]').forEach(function (b) {
      b.addEventListener('click', close);
    });
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) close();
    });

    overlay.querySelectorAll('[data-studio-apply]').forEach(function (b) {
      b.addEventListener('click', function () {
        var mode = b.getAttribute('data-studio-apply');
        var res = bakeResult(mode === 'bake');
        if (res && typeof onApply === 'function') {
          onApply(res);
        }
        close();
      });
    });

    loadImageEl(srcUrl).then(function (img) {
      studioState.img = img;
      renderPreview();
    }).catch(function () {
      if (hintEl) hintEl.textContent = 'Не удалось загрузить изображение для редактирования';
    });

    return { close: close };
  }

  /* ========================================================================
     4. High-DPI PNG, Vector SVG & JSON Export Engine
     ======================================================================== */
  function roundRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(Number(r) || 0, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function computeExportBounds(board, opts) {
    var nodes = (board && board.nodes) || [];
    var strokes = (board && board.strokes) || [];
    var selectedIds = opts && opts.selectedIds;
    var filterSet = (opts && opts.scope === 'selection' && selectedIds && selectedIds.length)
      ? selectedIds
      : null;

    if (opts && opts.scope === 'viewport' && opts.viewport && opts.viewportSize) {
      var z = opts.viewport.zoom || 1;
      return {
        minX: -(opts.viewport.x || 0) / z,
        minY: -(opts.viewport.y || 0) / z,
        maxX: (opts.viewportSize.w - (opts.viewport.x || 0)) / z,
        maxY: (opts.viewportSize.h - (opts.viewport.y || 0)) / z
      };
    }

    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.hidden) continue;
      if (filterSet && filterSet.indexOf(n.id) === -1) continue;
      var r = getNodeRect(n);
      if (r.x < minX) minX = r.x;
      if (r.y < minY) minY = r.y;
      if (r.x + r.w > maxX) maxX = r.x + r.w;
      if (r.y + r.h > maxY) maxY = r.y + r.h;
    }
    if (!filterSet) {
      for (var j = 0; j < strokes.length; j++) {
        var pts = strokes[j].points || [];
        for (var k = 0; k < pts.length; k++) {
          if (pts[k].x < minX) minX = pts[k].x;
          if (pts[k].y < minY) minY = pts[k].y;
          if (pts[k].x > maxX) maxX = pts[k].x;
          if (pts[k].y > maxY) maxY = pts[k].y;
        }
      }
    }
    if (!isFinite(minX)) {
      return { minX: 0, minY: 0, maxX: 1200, maxY: 760 };
    }
    var pad = opts && opts.padding != null ? opts.padding : 48;
    return {
      minX: minX - pad,
      minY: minY - pad,
      maxX: maxX + pad,
      maxY: maxY + pad
    };
  }

  function preloadBoardImages(nodes) {
    var map = {};
    var tasks = [];
    (nodes || []).forEach(function (n) {
      if (n.type === 'image' && n.data && n.data.src) {
        tasks.push(
          loadImageEl(n.data.src).then(function (img) {
            map[n.id] = img;
          }).catch(function () {})
        );
      }
    });
    return Promise.all(tasks).then(function () { return map; });
  }

  function wrapCanvasText(ctx, text, x, y, maxW, lineH, maxLines) {
    var words = String(text || '').split(/\s+/);
    var line = '';
    var lines = [];
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = words[i];
        if (maxLines && lines.length >= maxLines) break;
      } else {
        line = test;
      }
    }
    if (line && (!maxLines || lines.length < maxLines)) lines.push(line);
    for (var j = 0; j < lines.length; j++) {
      ctx.fillText(lines[j], x, y + j * lineH);
    }
  }

  function drawNodeToExportCanvas(ctx, n, imgMap, dark) {
    var r = getNodeRect(n);
    var accent = (n.style && (n.style.accentColor || n.style.accent)) || (n.data && n.data.accent) || '#5f55ee';
    var cardBg = dark ? '#22242c' : '#ffffff';
    var cardBorder = dark ? '#343846' : '#dfe3ec';
    var textPrimary = dark ? '#f1f2f6' : '#1f2328';
    var textSec = dark ? '#a1a7b7' : '#525a66';

    ctx.save();
    if (n.rotation) {
      ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
      ctx.rotate((n.rotation * Math.PI) / 180);
      ctx.translate(-(r.x + r.w / 2), -(r.y + r.h / 2));
    }

    if (n.type === 'frame') {
      roundRectPath(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fillStyle = (n.style && n.style.bg) || (dark ? 'rgba(95, 85, 238, 0.06)' : 'rgba(95, 85, 238, 0.04)');
      ctx.fill();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = accent;
      ctx.font = '600 12px Inter, sans-serif';
      ctx.fillText(n.title || 'Фрейм', r.x + 12, r.y + 20);
      ctx.restore();
      return;
    }

    if (n.type === 'image') {
      var img = imgMap[n.id];
      var nf = (n.data && n.data.filters) || {};
      var adj = Object.assign({}, DEFAULT_IMAGE_ADJUSTMENTS, (n.data && n.data.adjustments) || {}, {
        brightness: nf.brightness != null ? Number(nf.brightness) : undefined,
        contrast: nf.contrast != null ? Number(nf.contrast) : undefined,
        saturation: nf.saturate != null ? Number(nf.saturate) : undefined,
        blur: nf.blur != null ? Number(nf.blur) : undefined,
        mask: (n.data && n.data.mask) || undefined,
        flipH: n.data && n.data.flipH,
        flipV: n.data && n.data.flipV,
        opacity: n.style && n.style.opacity != null ? Math.round(n.style.opacity * 100) : undefined,
        radius: n.style && n.style.borderRadius != null ? n.style.borderRadius : undefined
      });
      if (adj.brightness == null) adj.brightness = 100;
      if (adj.contrast == null) adj.contrast = 100;
      if (adj.saturation == null) adj.saturation = 100;
      if (adj.blur == null) adj.blur = 0;
      if (adj.opacity == null) adj.opacity = 100;
      if (adj.radius == null) adj.radius = 10;
      if (!adj.mask) adj.mask = 'rounded';
      ctx.globalAlpha = clamp((adj.opacity || 100) / 100, 0.1, 1);
      if (adj.shadow) {
        ctx.shadowColor = 'rgba(0,0,0,0.22)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 4;
      }
      var mask = adj.mask || 'none';
      if (mask === 'circle') {
        ctx.beginPath();
        ctx.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2, 0, 0, Math.PI * 2);
        ctx.clip();
      } else if (mask === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(r.x + r.w / 2, r.y);
        ctx.lineTo(r.x + r.w, r.y + r.h / 2);
        ctx.lineTo(r.x + r.w / 2, r.y + r.h);
        ctx.lineTo(r.x, r.y + r.h / 2);
        ctx.closePath();
        ctx.clip();
      } else {
        roundRectPath(ctx, r.x, r.y, r.w, r.h, mask === 'rounded' ? Math.max(16, adj.radius) : adj.radius);
        ctx.clip();
      }
      ctx.shadowColor = 'transparent';
      if (img) {
        ctx.filter = buildFilterCss(adj);
        ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
        if (adj.rotation) ctx.rotate((adj.rotation * Math.PI) / 180);
        ctx.scale(adj.flipH ? -1 : 1, adj.flipV ? -1 : 1);
        ctx.drawImage(img, -r.w / 2, -r.h / 2, r.w, r.h);
      } else {
        ctx.fillStyle = cardBg;
        ctx.fillRect(r.x, r.y, r.w, r.h);
      }
      ctx.restore();
      return;
    }

    if (n.type === 'sticky') {
      var stickyBg = (n.style && n.style.fill) || (n.data && n.data.color) || '#fef08a';
      ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      roundRectPath(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fillStyle = stickyBg;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(0,0,0,0.08)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#1f2328';
      ctx.font = '500 13px Inter, sans-serif';
      wrapCanvasText(ctx, (n.data && n.data.text) || n.title || '', r.x + 14, r.y + 26, r.w - 28, 19, 6);
      ctx.restore();
      return;
    }

    if (n.type === 'text') {
      ctx.fillStyle = (n.style && n.style.color) || textPrimary;
      ctx.font = ((n.style && n.style.bold) ? '700 ' : '600 ') + ((n.style && n.style.fontSize) || 16) + 'px Inter, sans-serif';
      wrapCanvasText(ctx, (n.data && n.data.text) || n.title || 'Текст', r.x + 6, r.y + 24, r.w - 12, 22, 6);
      ctx.restore();
      return;
    }

    if (n.type === 'shape') {
      var kind = (n.data && n.data.shape) || 'rounded';
      var fill = (n.style && n.style.fill) || (dark ? '#252834' : '#ffffff');
      var stroke = (n.style && n.style.stroke) || accent;
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = (n.style && n.style.strokeWidth) || 2;
      if (kind === 'circle') {
        ctx.beginPath();
        ctx.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2, 0, 0, Math.PI * 2);
      } else if (kind === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(r.x + r.w / 2, r.y);
        ctx.lineTo(r.x + r.w, r.y + r.h / 2);
        ctx.lineTo(r.x + r.w / 2, r.y + r.h);
        ctx.lineTo(r.x, r.y + r.h / 2);
        ctx.closePath();
      } else if (kind === 'pill') {
        roundRectPath(ctx, r.x, r.y, r.w, r.h, r.h / 2);
      } else if (kind === 'hexagon') {
        var dx = r.w * 0.16;
        ctx.beginPath();
        ctx.moveTo(r.x + dx, r.y);
        ctx.lineTo(r.x + r.w - dx, r.y);
        ctx.lineTo(r.x + r.w, r.y + r.h / 2);
        ctx.lineTo(r.x + r.w - dx, r.y + r.h);
        ctx.lineTo(r.x + dx, r.y + r.h);
        ctx.lineTo(r.x, r.y + r.h / 2);
        ctx.closePath();
      } else {
        roundRectPath(ctx, r.x, r.y, r.w, r.h, kind === 'rect' ? 3 : 10);
      }
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = textPrimary;
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(n.title || (n.data && n.data.text) || '', r.x + r.w / 2, r.y + r.h / 2, r.w - 20);
      ctx.restore();
      return;
    }

    // Default structured CRM card (person, report, chart, task, ticket, space, file, table, checklist)
    ctx.shadowColor = dark ? 'rgba(0,0,0,0.35)' : 'rgba(15,23,42,0.08)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    roundRectPath(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fillStyle = (n.style && n.style.fill) || cardBg;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Accent bar
    roundRectPath(ctx, r.x, r.y, r.w, 4, 2);
    ctx.fillStyle = accent;
    ctx.fill();

    // Title + subtitle
    ctx.fillStyle = textPrimary;
    ctx.font = '600 13px Inter, sans-serif';
    var titleText = n.title || (n.data && (n.data.name || n.data.label || n.data.fileName)) || n.type;
    ctx.fillText(String(titleText).slice(0, 38), r.x + 14, r.y + 26);

    ctx.fillStyle = textSec;
    ctx.font = '400 11px Inter, sans-serif';
    var subText = (n.data && (n.data.role || n.data.department || n.data.subtitle || n.data.status || n.data.fileSizeLabel)) || '';
    if (subText) {
      ctx.fillText(String(subText).slice(0, 44), r.x + 14, r.y + 44);
    }
    if (n.data && n.data.kpi) {
      ctx.fillStyle = accent;
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillText(String(n.data.kpi), r.x + 14, r.y + r.h - 14);
    }
    ctx.restore();
  }

  function exportPng(board, options) {
    var opts = options || {};
    var scale = clamp(Number(opts.scale) || 2, 1, 3);
    var theme = opts.background === 'light' ? 'light' : opts.background === 'dark' ? 'dark' : getThemeMode();
    var dark = theme === 'dark';
    var bounds = computeExportBounds(board, opts);
    var width = Math.max(200, Math.ceil(bounds.maxX - bounds.minX));
    var height = Math.max(160, Math.ceil(bounds.maxY - bounds.minY));

    // Prevent browser canvas memory limit overflow
    var maxDim = 4096;
    if (width * scale > maxDim || height * scale > maxDim) {
      scale = Math.min(scale, maxDim / Math.max(width, height));
    }

    var nodes = ((board && board.nodes) || []).filter(function (n) { return !n.hidden; });
    var edges = (board && board.edges) || [];
    var strokes = (board && board.strokes) || [];

    return preloadBoardImages(nodes).then(function (imgMap) {
      var canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      var ctx = canvas.getContext('2d');

      if (opts.background !== 'transparent') {
        ctx.fillStyle = dark ? '#181a21' : '#f7f8fc';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      ctx.save();
      ctx.scale(scale, scale);
      ctx.translate(-bounds.minX, -bounds.minY);

      // Optional subtle dot grid
      if (opts.showGrid !== false && opts.background !== 'transparent') {
        var step = 24;
        ctx.fillStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
        var gx0 = Math.floor(bounds.minX / step) * step;
        var gy0 = Math.floor(bounds.minY / step) * step;
        for (var gx = gx0; gx < bounds.maxX; gx += step) {
          for (var gy = gy0; gy < bounds.maxY; gy += step) {
            ctx.fillRect(gx, gy, 1.2, 1.2);
          }
        }
      }

      // 1. Frames first
      var frames = nodes.filter(function (n) { return n.type === 'frame'; });
      var others = nodes.filter(function (n) { return n.type !== 'frame'; });
      frames.forEach(function (n) { drawNodeToExportCanvas(ctx, n, imgMap, dark); });

      // 2. Edges
      var nodeMap = {};
      nodes.forEach(function (n) { nodeMap[n.id] = n; });
      edges.forEach(function (edge) {
        var src = nodeMap[edge.source || edge.from];
        var dst = nodeMap[edge.target || edge.to];
        if (!src || !dst) return;
        var sr = getNodeRect(src);
        var dr = getNodeRect(dst);
        var p1 = { x: sr.x + sr.w / 2, y: sr.y + sr.h / 2 };
        var p2 = { x: dr.x + dr.w / 2, y: dr.y + dr.h / 2 };
        var color = edge.color || '#5f55ee';
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = Number(edge.width || edge.strokeWidth) || 2;
        if (edge.lineStyle === 'dashed' || edge.lineStyle === 'animated') ctx.setLineDash([7, 5]);
        else if (edge.lineStyle === 'dotted') ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        var wps = edge.waypoints || [];
        if (wps.length) {
          wps.forEach(function (wp) { ctx.lineTo(wp.x, wp.y); });
          ctx.lineTo(p2.x, p2.y);
        } else {
          var cx = (p1.x + p2.x) / 2;
          ctx.bezierCurveTo(cx, p1.y, cx, p2.y, p2.x, p2.y);
        }
        ctx.stroke();

        // Arrowhead at target
        var prevPt = wps.length ? wps[wps.length - 1] : p1;
        var ang = Math.atan2(p2.y - prevPt.y, p2.x - prevPt.x);
        ctx.setLineDash([]);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(p2.x, p2.y);
        ctx.lineTo(p2.x - 10 * Math.cos(ang - 0.4), p2.y - 10 * Math.sin(ang - 0.4));
        ctx.lineTo(p2.x - 10 * Math.cos(ang + 0.4), p2.y - 10 * Math.sin(ang + 0.4));
        ctx.closePath();
        ctx.fill();

        // Edge label if visible
        if (edge.label && edge.labelMode !== 'hidden') {
          var lx = (p1.x + p2.x) / 2;
          var ly = (p1.y + p2.y) / 2;
          ctx.font = '500 11px Inter, sans-serif';
          var tw = ctx.measureText(edge.label).width + 16;
          roundRectPath(ctx, lx - tw / 2, ly - 11, tw, 22, 11);
          ctx.fillStyle = dark ? '#23252e' : '#ffffff';
          ctx.fill();
          ctx.strokeStyle = color;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = dark ? '#f1f2f6' : '#1f2328';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(edge.label, lx, ly);
        }
        ctx.restore();
      });

      // 3. Regular nodes sorted by zIndex
      others.sort(function (a, b) { return (a.zIndex || 0) - (b.zIndex || 0); });
      others.forEach(function (n) { drawNodeToExportCanvas(ctx, n, imgMap, dark); });

      // 4. Freehand strokes
      var now = Date.now();
      strokes.forEach(function (s) { renderSingleStroke(ctx, s, now); });

      ctx.restore();

      var dataUrl = canvas.toDataURL('image/png');
      return {
        dataUrl: dataUrl,
        width: canvas.width,
        height: canvas.height,
        download: function (filename) {
          triggerDownload(dataUrl, filename || ((board && board.name ? board.name : 'laconio-board') + '.png'));
        }
      };
    });
  }

  function exportSvg(board, options) {
    var opts = options || {};
    var theme = opts.background === 'light' ? 'light' : opts.background === 'dark' ? 'dark' : getThemeMode();
    var dark = theme === 'dark';
    var bounds = computeExportBounds(board, opts);
    var width = Math.max(200, Math.ceil(bounds.maxX - bounds.minX));
    var height = Math.max(160, Math.ceil(bounds.maxY - bounds.minY));
    var nodes = ((board && board.nodes) || []).filter(function (n) { return !n.hidden; });
    var edges = (board && board.edges) || [];
    var strokes = (board && board.strokes) || [];

    var parts = [];
    parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="' +
      Math.round(bounds.minX) + ' ' + Math.round(bounds.minY) + ' ' + width + ' ' + height + '">');
    parts.push('<defs><marker id="lbs-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#5f55ee" /></marker></defs>');
    if (opts.background !== 'transparent') {
      parts.push('<rect x="' + Math.round(bounds.minX) + '" y="' + Math.round(bounds.minY) + '" width="' + width + '" height="' + height + '" fill="' + (dark ? '#181a21' : '#f7f8fc') + '" />');
    }

    var nodeMap = {};
    nodes.forEach(function (n) { nodeMap[n.id] = n; });

    // Edges
    edges.forEach(function (e) {
      var s = nodeMap[e.source || e.from];
      var t = nodeMap[e.target || e.to];
      if (!s || !t) return;
      var sr = getNodeRect(s);
      var dr = getNodeRect(t);
      var x1 = sr.x + sr.w / 2, y1 = sr.y + sr.h / 2;
      var x2 = dr.x + dr.w / 2, y2 = dr.y + dr.h / 2;
      var d = 'M ' + x1 + ' ' + y1;
      var wps = e.waypoints || [];
      if (wps.length) {
        wps.forEach(function (wp) { d += ' L ' + wp.x + ' ' + wp.y; });
        d += ' L ' + x2 + ' ' + y2;
      } else {
        var cx = (x1 + x2) / 2;
        d += ' C ' + cx + ' ' + y1 + ', ' + cx + ' ' + y2 + ', ' + x2 + ' ' + y2;
      }
      var dash = e.lineStyle === 'dashed' || e.lineStyle === 'animated' ? ' stroke-dasharray="7 5"' : e.lineStyle === 'dotted' ? ' stroke-dasharray="2 4"' : '';
      parts.push('<path d="' + d + '" fill="none" stroke="' + escapeXml(e.color || '#5f55ee') + '" stroke-width="' + (e.width || 2) + '"' + dash + ' marker-end="url(#lbs-arrow)" />');
      if (e.label) {
        parts.push('<text x="' + ((x1 + x2) / 2) + '" y="' + ((y1 + y2) / 2 - 6) + '" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" fill="' + (dark ? '#f1f2f6' : '#1f2328') + '">' + escapeXml(e.label) + '</text>');
      }
    });

    // Nodes
    nodes.forEach(function (n) {
      var r = getNodeRect(n);
      var accent = (n.style && n.style.accent) || '#5f55ee';
      var fill = (n.style && n.style.fill) || (n.type === 'sticky' ? '#fef08a' : (dark ? '#22242c' : '#ffffff'));
      var stroke = n.type === 'frame' ? accent : (dark ? '#343846' : '#dfe3ec');
      var title = n.title || (n.data && (n.data.name || n.data.text || n.data.fileName)) || n.type;
      parts.push('<g>');
      parts.push('<rect x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h + '" rx="10" fill="' + escapeXml(fill) + '" stroke="' + escapeXml(stroke) + '" stroke-width="1.5" />');
      parts.push('<text x="' + (r.x + 14) + '" y="' + (r.y + 26) + '" font-family="Inter, sans-serif" font-weight="600" font-size="13" fill="' + (n.type === 'sticky' ? '#1f2328' : (dark ? '#f1f2f6' : '#1f2328')) + '">' + escapeXml(String(title).slice(0, 48)) + '</text>');
      parts.push('</g>');
    });

    // Strokes
    strokes.forEach(function (s) {
      var pts = s.points || [];
      if (pts.length < 2) return;
      var d = 'M ' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
      for (var i = 1; i < pts.length; i++) {
        d += ' L ' + pts[i].x.toFixed(1) + ' ' + pts[i].y.toFixed(1);
      }
      var op = s.tool === 'highlighter' ? Math.min(0.42, (s.opacity || 1) * 0.45) : (s.opacity || 1);
      var w = s.tool === 'highlighter' ? Math.max(10, (s.width || 4) * 3) : (s.width || 3);
      parts.push('<path d="' + d + '" fill="none" stroke="' + escapeXml(s.color || '#5f55ee') + '" stroke-width="' + w + '" stroke-opacity="' + op + '" stroke-linecap="round" stroke-linejoin="round" />');
    });

    parts.push('</svg>');
    var svgString = parts.join('\n');
    var blobUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString);
    return {
      svg: svgString,
      dataUrl: blobUrl,
      download: function (filename) {
        triggerDownload(blobUrl, filename || ((board && board.name ? board.name : 'laconio-board') + '.svg'));
      }
    };
  }

  function exportJson(board, filename) {
    var payload = JSON.stringify({
      format: 'laconio-board-v1',
      exportedAt: new Date().toISOString(),
      board: board
    }, null, 2);
    var url = 'data:application/json;charset=utf-8,' + encodeURIComponent(payload);
    triggerDownload(url, filename || ((board && board.name ? board.name : 'laconio-board') + '.laconio-board.json'));
    return payload;
  }

  function parseBoardJson(text) {
    var obj = JSON.parse(text);
    if (obj && obj.board && Array.isArray(obj.board.nodes)) return obj.board;
    if (obj && Array.isArray(obj.nodes)) return obj;
    throw new Error('Неверный формат файла .laconio-board.json');
  }

  function sendSnapshotToChat(board, opts) {
    return exportPng(board, Object.assign({ scale: 2, scope: 'all', background: 'theme' }, opts || {}))
      .then(function (res) {
        var caption = (opts && opts.caption) || ('Снимок доски «' + ((board && board.name) || 'Без названия') + '»');
        if (global.LaconioApp && typeof global.LaconioApp.postBoardSnapshotToChat === 'function') {
          global.LaconioApp.postBoardSnapshotToChat(res.dataUrl, caption);
          return { ok: true, dataUrl: res.dataUrl };
        }
        if (global.LaconioApp && typeof global.LaconioApp.showToast === 'function') {
          global.LaconioApp.showToast('Снимок подготовлен (чат временно недоступен — сохранён PNG)', 'info');
        }
        res.download();
        return { ok: false, dataUrl: res.dataUrl };
      });
  }

  function triggerDownload(url, filename) {
    var a = document.createElement('a');
    a.href = url;
    a.download = filename || 'export.png';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { a.remove(); }, 100);
  }

  global.LaconioBoardsStudio = {
    SWATCH_PALETTE: SWATCH_PALETTE,
    DEFAULT_IMAGE_ADJUSTMENTS: DEFAULT_IMAGE_ADJUSTMENTS,
    buildFilterCss: buildFilterCss,
    buildMaskClipCss: buildMaskClipCss,
    createPaintEngine: createPaintEngine,
    renderSingleStroke: renderSingleStroke,
    handleFileList: handleFileList,
    handleClipboardPaste: handleClipboardPaste,
    openImageStudioModal: openImageStudioModal,
    exportPng: exportPng,
    exportSvg: exportSvg,
    exportJson: exportJson,
    parseBoardJson: parseBoardJson,
    sendSnapshotToChat: sendSnapshotToChat,
    formatBytes: formatBytes
  };
})(window);
