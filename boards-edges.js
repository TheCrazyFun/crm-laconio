/* ==========================================================================
   Hub Laconio — Unified Boards & Relations Engine (Flexible Edges, Magnetic Ports & Hover-Reveal Labels)
   File: boards-edges.js (Classic Browser IIFE — no ES module import/export)

   Attaches window.LaconioBoardsCore.Edges:
   - PORTS, ROUTING_MODES, LINE_STYLES, MARKERS, LABEL_MODES, RELATION_PRESETS
   - createEdge(fromId, toId, overrides)
   - applyRelationPreset(edge, presetId)
   - getPortPoint(node, port)
   - getAllPorts(node)
   - resolvePorts(fromNode, toNode, fromPort, toPort, waypoints)
   - computeEdgeGeometry(edge, fromNode, toNode)
   - insertWaypoint(edge, index, pt)
   - moveWaypoint(edge, index, pt)
   - deleteWaypoint(edge, index)
   - resetWaypoints(edge)
   - getSegmentMidpoints(edge, fromNode, toNode)
   - getMarkerId(markerType, color, isStart, prefix)
   - renderSvgDefs(edges, prefix)
   - renderEdgeSvgGroup(edge, fromNode, toNode, opts)
   - buildEdgeLabelDescriptor(edge, geom, opts)
   - renderEdgeLabelHtml(edge, geom, opts)
   - hitTestEdge(worldPt, edge, fromNode, toNode, tolerance)
   ========================================================================== */

(function (global) {
  'use strict';

  var Core = (global.LaconioBoardsCore = global.LaconioBoardsCore || {});
  var U = Core.Utils || {
    uid: function (p) { return (p || 'edge') + '_' + Math.random().toString(36).slice(2, 9); },
    escHtml: function (s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    },
    clamp: function (v, lo, hi) { return Math.min(hi, Math.max(lo, Number(v) || 0)); }
  };

  // =========================================================================
  // 1. Constants & 7 Relation Presets
  // =========================================================================

  var PORTS = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

  var ROUTING_MODES = [
    { id: 'straight', label: 'Прямая' },
    { id: 'bezier',   label: 'Безье' },
    { id: 'elbow',    label: 'Ортогональная' },
    { id: 'hybrid',   label: 'Гибридная' }
  ];

  var LINE_STYLES = [
    { id: 'solid',    label: 'Сплошная' },
    { id: 'dashed',   label: 'Пунктир' },
    { id: 'dotted',   label: 'Точки' },
    { id: 'double',   label: 'Двойная (Гибрид)' },
    { id: 'animated', label: 'Анимация потока' }
  ];

  var MARKERS = [
    { id: 'none',     label: 'Нет' },
    { id: 'arrow',    label: 'Стрелка' },
    { id: 'triangle', label: 'Треугольник' },
    { id: 'diamond',  label: 'Ромб' },
    { id: 'circle',   label: 'Точка' },
    { id: 'bar',      label: 'Засечка' },
    { id: 'crow',     label: 'ER Многие' }
  ];

  var LABEL_MODES = [
    { id: 'hover',    label: 'Скрывать до наведения' },
    { id: 'always',   label: 'Всегда показывать' },
    { id: 'selected', label: 'При выделении' },
    { id: 'hidden',   label: 'Скрыть' }
  ];

  var RELATION_PRESETS = {
    hierarchy: {
      id: 'hierarchy',
      label: 'Иерархия',
      badge: 'Иерархия',
      routing: 'elbow',
      lineStyle: 'solid',
      startMarker: 'circle',
      endMarker: 'arrow',
      color: '#7b68ee',
      secondaryColor: '#a78bfa',
      strokeWidth: 2
    },
    dependency: {
      id: 'dependency',
      label: 'Зависимость',
      badge: 'Зависимость',
      routing: 'bezier',
      lineStyle: 'dashed',
      startMarker: 'none',
      endMarker: 'triangle',
      color: '#f59e0b',
      secondaryColor: '#fbbf24',
      strokeWidth: 2
    },
    dataflow: {
      id: 'dataflow',
      label: 'Поток данных',
      badge: 'Поток данных',
      routing: 'bezier',
      lineStyle: 'animated',
      startMarker: 'circle',
      endMarker: 'arrow',
      color: '#3b82f6',
      secondaryColor: '#60a5fa',
      strokeWidth: 2.2
    },
    bidirectional: {
      id: 'bidirectional',
      label: 'Двусторонняя',
      badge: 'Двусторонняя',
      routing: 'bezier',
      lineStyle: 'solid',
      startMarker: 'arrow',
      endMarker: 'arrow',
      color: '#10b981',
      secondaryColor: '#34d399',
      strokeWidth: 2
    },
    approval: {
      id: 'approval',
      label: 'Согласование',
      badge: 'Согласование',
      routing: 'elbow',
      lineStyle: 'solid',
      startMarker: 'diamond',
      endMarker: 'triangle',
      color: '#ec4899',
      secondaryColor: '#f472b6',
      strokeWidth: 2
    },
    hybrid: {
      id: 'hybrid',
      label: 'Гибридная двойная',
      badge: 'Гибрид',
      routing: 'hybrid',
      lineStyle: 'double',
      startMarker: 'circle',
      endMarker: 'arrow',
      color: '#8b5cf6',
      secondaryColor: '#38bdf8',
      strokeWidth: 2
    },
    association: {
      id: 'association',
      label: 'Ассоциация',
      badge: 'Связь',
      routing: 'straight',
      lineStyle: 'dotted',
      startMarker: 'none',
      endMarker: 'bar',
      color: '#64748b',
      secondaryColor: '#94a3b8',
      strokeWidth: 1.8
    }
  };

  // =========================================================================
  // 2. Edge Factory & Waypoint Helpers
  // =========================================================================

  function createEdge(fromId, toId, overrides) {
    var o = overrides || {};
    var presetId = o.preset && RELATION_PRESETS[o.preset] ? o.preset : 'hierarchy';
    var p = RELATION_PRESETS[presetId];
    return {
      id: o.id || U.uid('edge'),
      from: fromId,
      to: toId,
      fromPort: o.fromPort || 'auto',
      toPort: o.toPort || 'auto',
      preset: presetId,
      routing: o.routing || p.routing,
      lineStyle: o.lineStyle || p.lineStyle,
      startMarker: o.startMarker != null ? o.startMarker : p.startMarker,
      endMarker: o.endMarker != null ? o.endMarker : p.endMarker,
      color: o.color || p.color,
      secondaryColor: o.secondaryColor || p.secondaryColor || '#38bdf8',
      strokeWidth: o.strokeWidth != null ? Number(o.strokeWidth) : p.strokeWidth,
      label: o.label != null ? String(o.label) : '',
      badge: o.badge != null ? String(o.badge) : p.badge,
      note: o.note != null ? String(o.note) : '',
      labelMode: o.labelMode || 'hover',
      labelPos: U.clamp(o.labelPos != null ? o.labelPos : 0.5, 0.15, 0.85),
      waypoints: Array.isArray(o.waypoints)
        ? o.waypoints.map(function (pt) { return { x: Number(pt.x) || 0, y: Number(pt.y) || 0 }; })
        : []
    };
  }

  function applyRelationPreset(edge, presetId) {
    if (!edge || !RELATION_PRESETS[presetId]) return edge;
    var p = RELATION_PRESETS[presetId];
    edge.preset = presetId;
    edge.routing = p.routing;
    edge.lineStyle = p.lineStyle;
    edge.startMarker = p.startMarker;
    edge.endMarker = p.endMarker;
    edge.color = p.color;
    edge.secondaryColor = p.secondaryColor || '#38bdf8';
    edge.strokeWidth = p.strokeWidth;
    edge.badge = p.badge;
    return edge;
  }

  function insertWaypoint(edge, index, pt) {
    if (!edge || !pt) return edge;
    if (!Array.isArray(edge.waypoints)) edge.waypoints = [];
    var clean = { x: Math.round(Number(pt.x) || 0), y: Math.round(Number(pt.y) || 0) };
    if (index == null || index < 0 || index >= edge.waypoints.length) {
      edge.waypoints.push(clean);
    } else {
      edge.waypoints.splice(index, 0, clean);
    }
    if (edge.routing === 'straight' || edge.routing === 'bezier') {
      // keep user's routing, bezier & hybrid both smoothly route through waypoints
    }
    return edge;
  }

  function moveWaypoint(edge, index, pt) {
    if (!edge || !Array.isArray(edge.waypoints) || !edge.waypoints[index] || !pt) return edge;
    edge.waypoints[index].x = Math.round(Number(pt.x) || 0);
    edge.waypoints[index].y = Math.round(Number(pt.y) || 0);
    return edge;
  }

  function deleteWaypoint(edge, index) {
    if (!edge || !Array.isArray(edge.waypoints)) return edge;
    if (index >= 0 && index < edge.waypoints.length) {
      edge.waypoints.splice(index, 1);
    }
    return edge;
  }

  function resetWaypoints(edge) {
    if (!edge) return edge;
    edge.waypoints = [];
    return edge;
  }

  // =========================================================================
  // 3. 8 Magnetic Ports & Smart Auto-Port Resolution
  // =========================================================================

  var INV_SQRT2 = 0.70710678;

  function rotatePointAround(px, py, cx, cy, deg) {
    if (!deg) return { x: px, y: py };
    var rad = (deg * Math.PI) / 180;
    var c = Math.cos(rad);
    var s = Math.sin(rad);
    var dx = px - cx;
    var dy = py - cy;
    return {
      x: cx + dx * c - dy * s,
      y: cy + dx * s + dy * c
    };
  }

  function getPortPoint(node, port) {
    var x = Number(node && node.x) || 0;
    var y = Number(node && node.y) || 0;
    var w = Math.max(16, Number(node && node.w) || 180);
    var h = Math.max(16, Number(node && node.h) || 80);
    var cx = x + w / 2;
    var cy = y + h / 2;
    var px = cx, py = cy, nx = 0, ny = 0;

    switch (port) {
      case 'n':  px = cx;     py = y;     nx = 0;          ny = -1;         break;
      case 's':  px = cx;     py = y + h; nx = 0;          ny = 1;          break;
      case 'e':  px = x + w;  py = cy;    nx = 1;          ny = 0;          break;
      case 'w':  px = x;      py = cy;    nx = -1;         ny = 0;          break;
      case 'ne': px = x + w;  py = y;     nx = INV_SQRT2;  ny = -INV_SQRT2; break;
      case 'nw': px = x;      py = y;     nx = -INV_SQRT2; ny = -INV_SQRT2; break;
      case 'se': px = x + w;  py = y + h; nx = INV_SQRT2;  ny = INV_SQRT2;  break;
      case 'sw': px = x;      py = y + h; nx = -INV_SQRT2; ny = INV_SQRT2;  break;
      default:   px = cx;     py = cy;    nx = 1;          ny = 0;          break;
    }

    var rot = Number(node && node.rotation) || 0;
    if (rot) {
      var rp = rotatePointAround(px, py, cx, cy, rot);
      var rn = rotatePointAround(nx, ny, 0, 0, rot);
      return { x: rp.x, y: rp.y, nx: rn.x, ny: rn.y, port: port };
    }
    return { x: px, y: py, nx: nx, ny: ny, port: port };
  }

  function getAllPorts(node) {
    return PORTS.map(function (p) { return getPortPoint(node, p); });
  }

  function pickNearestPortToPoint(node, targetPt, preferCardinals) {
    var candidates = preferCardinals ? ['n', 's', 'e', 'w'] : PORTS;
    var best = null;
    var bestScore = Infinity;
    candidates.forEach(function (p) {
      var pt = getPortPoint(node, p);
      var dx = targetPt.x - pt.x;
      var dy = targetPt.y - pt.y;
      var dist = Math.hypot(dx, dy);
      if (dist < bestScore) {
        bestScore = dist;
        best = pt;
      }
    });
    return best || getPortPoint(node, 'e');
  }

  function resolvePorts(fromNode, toNode, fromPort, toPort, waypoints) {
    var wps = Array.isArray(waypoints) ? waypoints : [];
    var fromCenter = {
      x: (Number(fromNode.x) || 0) + (Number(fromNode.w) || 180) / 2,
      y: (Number(fromNode.y) || 0) + (Number(fromNode.h) || 80) / 2
    };
    var toCenter = {
      x: (Number(toNode.x) || 0) + (Number(toNode.w) || 180) / 2,
      y: (Number(toNode.y) || 0) + (Number(toNode.h) || 80) / 2
    };

    var resolvedFrom;
    var resolvedTo;

    if (fromPort && fromPort !== 'auto' && PORTS.indexOf(fromPort) >= 0) {
      resolvedFrom = getPortPoint(fromNode, fromPort);
    } else if (wps.length) {
      resolvedFrom = pickNearestPortToPoint(fromNode, wps[0], false);
    }

    if (toPort && toPort !== 'auto' && PORTS.indexOf(toPort) >= 0) {
      resolvedTo = getPortPoint(toNode, toPort);
    } else if (wps.length) {
      resolvedTo = pickNearestPortToPoint(toNode, wps[wps.length - 1], false);
    }

    if (!resolvedFrom || !resolvedTo) {
      var fromList = resolvedFrom ? [resolvedFrom] : ['n', 's', 'e', 'w'].map(function (p) { return getPortPoint(fromNode, p); });
      var toList = resolvedTo ? [resolvedTo] : ['n', 's', 'e', 'w'].map(function (p) { return getPortPoint(toNode, p); });
      var bestPair = null;
      var bestDist = Infinity;

      fromList.forEach(function (fp) {
        toList.forEach(function (tp) {
          var dx = tp.x - fp.x;
          var dy = tp.y - fp.y;
          var d = Math.hypot(dx, dy);
          // Favor outward-facing ports
          var dotOut = (dx * fp.nx + dy * fp.ny) / (d || 1);
          var dotIn = (-dx * tp.nx - dy * tp.ny) / (d || 1);
          var penalty = (dotOut < -0.1 ? 90 : 0) + (dotIn < -0.1 ? 90 : 0);
          var score = d + penalty;
          if (score < bestDist) {
            bestDist = score;
            bestPair = { from: fp, to: tp };
          }
        });
      });

      if (bestPair) {
        resolvedFrom = bestPair.from;
        resolvedTo = bestPair.to;
      } else {
        resolvedFrom = resolvedFrom || pickNearestPortToPoint(fromNode, toCenter, true);
        resolvedTo = resolvedTo || pickNearestPortToPoint(toNode, fromCenter, true);
      }
    }

    return { from: resolvedFrom, to: resolvedTo };
  }

  // =========================================================================
  // 4. Path Routing Engines (Straight, Bezier, Elbow, Hybrid) + Dual-Rail
  // =========================================================================

  function sampleCubicBezier(p0, p1, p2, p3, steps) {
    var out = [];
    var n = steps || 28;
    for (var i = 0; i <= n; i++) {
      var t = i / n;
      var u = 1 - t;
      var tt = t * t;
      var uu = u * u;
      var uuu = uu * u;
      var ttt = tt * t;
      out.push({
        x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
        y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y
      });
    }
    return out;
  }

  function buildRoundedPolylinePath(pts, cornerRadius) {
    if (!pts || pts.length < 2) return { d: '', sampled: pts || [] };
    if (pts.length === 2 || cornerRadius <= 0) {
      var dSimple = 'M ' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
      for (var k = 1; k < pts.length; k++) {
        dSimple += ' L ' + pts[k].x.toFixed(1) + ' ' + pts[k].y.toFixed(1);
      }
      return { d: dSimple, sampled: densifyPolyline(pts, 18) };
    }

    var d = 'M ' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
    var sampled = [pts[0]];

    for (var i = 1; i < pts.length - 1; i++) {
      var prev = pts[i - 1];
      var curr = pts[i];
      var next = pts[i + 1];
      var v1x = prev.x - curr.x, v1y = prev.y - curr.y;
      var v2x = next.x - curr.x, v2y = next.y - curr.y;
      var l1 = Math.hypot(v1x, v1y);
      var l2 = Math.hypot(v2x, v2y);
      if (l1 < 1 || l2 < 1) {
        d += ' L ' + curr.x.toFixed(1) + ' ' + curr.y.toFixed(1);
        sampled.push(curr);
        continue;
      }
      var r = Math.min(cornerRadius, l1 * 0.42, l2 * 0.42);
      var pA = { x: curr.x + (v1x / l1) * r, y: curr.y + (v1y / l1) * r };
      var pB = { x: curr.x + (v2x / l2) * r, y: curr.y + (v2y / l2) * r };
      d += ' L ' + pA.x.toFixed(1) + ' ' + pA.y.toFixed(1);
      d += ' Q ' + curr.x.toFixed(1) + ' ' + curr.y.toFixed(1) + ' ' + pB.x.toFixed(1) + ' ' + pB.y.toFixed(1);
      // Sample quadratic corner for accurate arc-length & dual-rail offset
      sampled.push(pA);
      for (var q = 1; q <= 5; q++) {
        var t = q / 6;
        var u = 1 - t;
        sampled.push({
          x: u * u * pA.x + 2 * u * t * curr.x + t * t * pB.x,
          y: u * u * pA.y + 2 * u * t * curr.y + t * t * pB.y
        });
      }
      sampled.push(pB);
    }

    var last = pts[pts.length - 1];
    d += ' L ' + last.x.toFixed(1) + ' ' + last.y.toFixed(1);
    sampled.push(last);
    return { d: d, sampled: densifyPolyline(sampled, 16) };
  }

  function densifyPolyline(pts, maxSegLen) {
    if (!pts || pts.length < 2) return pts || [];
    var out = [pts[0]];
    var step = maxSegLen || 16;
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1];
      var b = pts[i];
      var dist = Math.hypot(b.x - a.x, b.y - a.y);
      if (dist <= 0.5) continue;
      var subs = Math.max(1, Math.ceil(dist / step));
      for (var s = 1; s <= subs; s++) {
        var t = s / subs;
        out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      }
    }
    return out;
  }

  function buildCatmullRomPath(pts) {
    if (pts.length < 2) return { d: '', sampled: pts };
    if (pts.length === 2) {
      return {
        d: 'M ' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1) + ' L ' + pts[1].x.toFixed(1) + ' ' + pts[1].y.toFixed(1),
        sampled: densifyPolyline(pts, 14)
      };
    }
    var d = 'M ' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
    var sampled = [pts[0]];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)];
      var p1 = pts[i];
      var p2 = pts[i + 1];
      var p3 = pts[Math.min(pts.length - 1, i + 2)];
      var cp1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
      var cp2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
      d += ' C ' + cp1.x.toFixed(1) + ' ' + cp1.y.toFixed(1) + ', ' + cp2.x.toFixed(1) + ' ' + cp2.y.toFixed(1) + ', ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1);
      var seg = sampleCubicBezier(p1, cp1, cp2, p2, 16);
      for (var j = 1; j < seg.length; j++) sampled.push(seg[j]);
    }
    return { d: d, sampled: sampled };
  }

  function buildElbowPoints(fromPt, toPt, waypoints) {
    var stub = 26;
    var pStart = { x: fromPt.x, y: fromPt.y };
    var pEnd = { x: toPt.x, y: toPt.y };
    var p1 = { x: fromPt.x + fromPt.nx * stub, y: fromPt.y + fromPt.ny * stub };
    var p2 = { x: toPt.x + toPt.nx * stub, y: toPt.y + toPt.ny * stub };

    if (waypoints && waypoints.length) {
      var chain = [pStart, p1];
      var prev = p1;
      waypoints.forEach(function (wp) {
        if (Math.abs(wp.x - prev.x) > 2 && Math.abs(wp.y - prev.y) > 2) {
          chain.push({ x: wp.x, y: prev.y });
        }
        chain.push({ x: wp.x, y: wp.y });
        prev = wp;
      });
      if (Math.abs(p2.x - prev.x) > 2 && Math.abs(p2.y - prev.y) > 2) {
        chain.push({ x: p2.x, y: prev.y });
      }
      chain.push(p2, pEnd);
      return simplifyCollinear(chain);
    }

    var pts = [pStart, p1];
    var fromHoriz = Math.abs(fromPt.nx) >= Math.abs(fromPt.ny);
    var toHoriz = Math.abs(toPt.nx) >= Math.abs(toPt.ny);

    if (fromHoriz && toHoriz) {
      var midX = (p1.x + p2.x) / 2;
      // Check if ports face away from each other horizontally
      var goingRight = fromPt.nx > 0;
      if ((goingRight && p2.x < p1.x) || (!goingRight && p2.x > p1.x)) {
        var midY = (pStart.y + pEnd.y) / 2;
        if (Math.abs(pStart.y - pEnd.y) < 60) midY = Math.min(pStart.y, pEnd.y) - 64;
        pts.push({ x: p1.x, y: midY }, { x: p2.x, y: midY });
      } else {
        pts.push({ x: midX, y: p1.y }, { x: midX, y: p2.y });
      }
    } else if (!fromHoriz && !toHoriz) {
      var midY2 = (p1.y + p2.y) / 2;
      var goingDown = fromPt.ny > 0;
      if ((goingDown && p2.y < p1.y) || (!goingDown && p2.y > p1.y)) {
        var midX2 = (pStart.x + pEnd.x) / 2;
        if (Math.abs(pStart.x - pEnd.x) < 60) midX2 = Math.max(pStart.x, pEnd.x) + 64;
        pts.push({ x: midX2, y: p1.y }, { x: midX2, y: p2.y });
      } else {
        pts.push({ x: p1.x, y: midY2 }, { x: p2.x, y: midY2 });
      }
    } else if (fromHoriz && !toHoriz) {
      pts.push({ x: p2.x, y: p1.y });
    } else {
      pts.push({ x: p1.x, y: p2.y });
    }

    pts.push(p2, pEnd);
    return simplifyCollinear(pts);
  }

  function simplifyCollinear(pts) {
    if (pts.length <= 2) return pts;
    var out = [pts[0]];
    for (var i = 1; i < pts.length; i++) {
      var prev = out[out.length - 1];
      if (Math.hypot(pts[i].x - prev.x, pts[i].y - prev.y) < 1) continue;
      out.push(pts[i]);
    }
    var cleaned = [out[0]];
    for (var j = 1; j < out.length - 1; j++) {
      var a = cleaned[cleaned.length - 1];
      var b = out[j];
      var c = out[j + 1];
      var cross = Math.abs((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x));
      if (cross > 0.5) cleaned.push(b);
    }
    if (out.length > 1) cleaned.push(out[out.length - 1]);
    return cleaned;
  }

  function buildDualRailPaths(sampledPoints, offsetPx) {
    if (!sampledPoints || sampledPoints.length < 2) return { railA: '', railB: '' };
    var off = offsetPx || 3.2;
    var ptsA = [];
    var ptsB = [];
    for (var i = 0; i < sampledPoints.length; i++) {
      var prev = sampledPoints[Math.max(0, i - 1)];
      var next = sampledPoints[Math.min(sampledPoints.length - 1, i + 1)];
      var tx = next.x - prev.x;
      var ty = next.y - prev.y;
      var len = Math.hypot(tx, ty) || 1;
      var nx = -ty / len;
      var ny = tx / len;
      var p = sampledPoints[i];
      ptsA.push({ x: p.x + nx * off, y: p.y + ny * off });
      ptsB.push({ x: p.x - nx * off, y: p.y - ny * off });
    }
    function toPath(arr) {
      var str = 'M ' + arr[0].x.toFixed(1) + ' ' + arr[0].y.toFixed(1);
      for (var k = 1; k < arr.length; k++) {
        str += ' L ' + arr[k].x.toFixed(1) + ' ' + arr[k].y.toFixed(1);
      }
      return str;
    }
    return { railA: toPath(ptsA), railB: toPath(ptsB) };
  }

  function getPointAtArcFraction(sampled, fraction) {
    if (!sampled || !sampled.length) return { x: 0, y: 0, angle: 0, totalLength: 0 };
    if (sampled.length === 1) return { x: sampled[0].x, y: sampled[0].y, angle: 0, totalLength: 0 };
    var segLens = [];
    var total = 0;
    for (var i = 1; i < sampled.length; i++) {
      var l = Math.hypot(sampled[i].x - sampled[i - 1].x, sampled[i].y - sampled[i - 1].y);
      segLens.push(l);
      total += l;
    }
    var target = U.clamp(fraction, 0.05, 0.95) * total;
    var acc = 0;
    for (var j = 0; j < segLens.length; j++) {
      var seg = segLens[j];
      if (acc + seg >= target || j === segLens.length - 1) {
        var a = sampled[j];
        var b = sampled[j + 1];
        var localT = seg > 0.001 ? (target - acc) / seg : 0.5;
        return {
          x: a.x + (b.x - a.x) * localT,
          y: a.y + (b.y - a.y) * localT,
          angle: Math.atan2(b.y - a.y, b.x - a.x) * (180 / Math.PI),
          totalLength: total
        };
      }
      acc += seg;
    }
    var mid = sampled[Math.floor(sampled.length / 2)];
    return { x: mid.x, y: mid.y, angle: 0, totalLength: total };
  }

  function computeEdgeGeometry(edge, fromNode, toNode) {
    if (!edge || !fromNode || !toNode) return null;
    var wps = Array.isArray(edge.waypoints) ? edge.waypoints : [];
    var ports = resolvePorts(fromNode, toNode, edge.fromPort, edge.toPort, wps);
    var fromPt = ports.from;
    var toPt = ports.to;
    var routing = edge.routing || 'bezier';

    var pathResult = { d: '', sampled: [] };

    if (routing === 'straight') {
      var straightPts = [{ x: fromPt.x, y: fromPt.y }].concat(wps, [{ x: toPt.x, y: toPt.y }]);
      pathResult = buildRoundedPolylinePath(straightPts, 0);
    } else if (routing === 'elbow') {
      var elbowPts = buildElbowPoints(fromPt, toPt, wps);
      pathResult = buildRoundedPolylinePath(elbowPts, 10);
    } else if (routing === 'hybrid') {
      if (wps.length === 0) {
        // Hybrid without waypoints: smooth directional S-curve
        var distH = Math.hypot(toPt.x - fromPt.x, toPt.y - fromPt.y);
        var pullH = U.clamp(distH * 0.36, 38, 150);
        var hc1 = { x: fromPt.x + fromPt.nx * pullH, y: fromPt.y + fromPt.ny * pullH };
        var hc2 = { x: toPt.x + toPt.nx * pullH, y: toPt.y + toPt.ny * pullH };
        pathResult = {
          d: 'M ' + fromPt.x.toFixed(1) + ' ' + fromPt.y.toFixed(1) + ' C ' + hc1.x.toFixed(1) + ' ' + hc1.y.toFixed(1) + ', ' + hc2.x.toFixed(1) + ' ' + hc2.y.toFixed(1) + ', ' + toPt.x.toFixed(1) + ' ' + toPt.y.toFixed(1),
          sampled: sampleCubicBezier(fromPt, hc1, hc2, toPt, 32)
        };
      } else {
        // Hybrid with user waypoints: smoothly chamfered/filleted multi-segment path!
        var hybridPts = [{ x: fromPt.x, y: fromPt.y }].concat(wps, [{ x: toPt.x, y: toPt.y }]);
        pathResult = buildRoundedPolylinePath(hybridPts, 20);
      }
    } else {
      // 'bezier'
      if (wps.length === 0) {
        var dist = Math.hypot(toPt.x - fromPt.x, toPt.y - fromPt.y);
        var pull = U.clamp(dist * 0.42, 40, 175);
        var cp1 = { x: fromPt.x + fromPt.nx * pull, y: fromPt.y + fromPt.ny * pull };
        var cp2 = { x: toPt.x + toPt.nx * pull, y: toPt.y + toPt.ny * pull };
        pathResult = {
          d: 'M ' + fromPt.x.toFixed(1) + ' ' + fromPt.y.toFixed(1) + ' C ' + cp1.x.toFixed(1) + ' ' + cp1.y.toFixed(1) + ', ' + cp2.x.toFixed(1) + ' ' + cp2.y.toFixed(1) + ', ' + toPt.x.toFixed(1) + ' ' + toPt.y.toFixed(1),
          sampled: sampleCubicBezier(fromPt, cp1, cp2, toPt, 32)
        };
      } else {
        var splinePts = [{ x: fromPt.x, y: fromPt.y }].concat(wps, [{ x: toPt.x, y: toPt.y }]);
        pathResult = buildCatmullRomPath(splinePts);
      }
    }

    var controlPoints = [{ x: fromPt.x, y: fromPt.y }].concat(wps, [{ x: toPt.x, y: toPt.y }]);
    var segmentMidpoints = [];
    for (var s = 0; s < controlPoints.length - 1; s++) {
      var a = controlPoints[s];
      var b = controlPoints[s + 1];
      if (wps.length === 0 && pathResult.sampled.length > 2) {
        var mPt = getPointAtArcFraction(pathResult.sampled, 0.5);
        segmentMidpoints.push({ x: Math.round(mPt.x), y: Math.round(mPt.y), insertIndex: 0 });
      } else {
        segmentMidpoints.push({
          x: Math.round((a.x + b.x) / 2),
          y: Math.round((a.y + b.y) / 2),
          insertIndex: s
        });
      }
    }

    var labelPos = U.clamp(edge.labelPos != null ? edge.labelPos : 0.5, 0.15, 0.85);
    var labelAnchor = getPointAtArcFraction(pathResult.sampled, labelPos);
    var dualPaths = edge.lineStyle === 'double'
      ? buildDualRailPaths(pathResult.sampled, Math.max(2.8, (Number(edge.strokeWidth) || 2) + 1.2))
      : null;

    return {
      d: pathResult.d,
      dualPaths: dualPaths,
      points: pathResult.sampled,
      controlPoints: controlPoints,
      fromPort: fromPt,
      toPort: toPt,
      labelAnchor: { x: labelAnchor.x, y: labelAnchor.y, angle: labelAnchor.angle },
      totalLength: labelAnchor.totalLength,
      segmentMidpoints: segmentMidpoints
    };
  }

  function getSegmentMidpoints(edge, fromNode, toNode) {
    var geom = computeEdgeGeometry(edge, fromNode, toNode);
    return geom ? geom.segmentMidpoints : [];
  }

  // =========================================================================
  // 5. SVG Markers (<defs>) & Edge SVG Group Renderer
  // =========================================================================

  function sanitizeColorId(color) {
    return String(color || '#7b68ee').replace(/[^a-zA-Z0-9]/g, '');
  }

  function getMarkerId(markerType, color, isStart, prefix) {
    if (!markerType || markerType === 'none') return '';
    return (prefix || 'lbm') + '_' + markerType + '_' + (isStart ? 's' : 'e') + '_' + sanitizeColorId(color);
  }

  function buildSingleMarkerDef(markerType, color, isStart, prefix) {
    var id = getMarkerId(markerType, color, isStart, prefix);
    if (!id) return '';
    var col = U.escHtml(color || '#7b68ee');
    var orient = isStart ? 'auto-start-reverse' : 'auto';

    switch (markerType) {
      case 'arrow':
        return '<marker id="' + id + '" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="8" markerHeight="8" orient="' + orient + '">' +
          '<path d="M 1.5 1.5 L 10.5 6 L 1.5 10.5" fill="none" stroke="' + col + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</marker>';
      case 'triangle':
        return '<marker id="' + id + '" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="8" markerHeight="8" orient="' + orient + '">' +
          '<path d="M 1 1.5 L 11 6 L 1 10.5 Z" fill="' + col + '"/>' +
        '</marker>';
      case 'diamond':
        return '<marker id="' + id + '" viewBox="0 0 12 12" refX="6" refY="6" markerWidth="8" markerHeight="8" orient="' + orient + '">' +
          '<path d="M 1 6 L 6 1.5 L 11 6 L 6 10.5 Z" fill="' + col + '"/>' +
        '</marker>';
      case 'circle':
        return '<marker id="' + id + '" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">' +
          '<circle cx="5" cy="5" r="3.4" fill="' + col + '"/>' +
        '</marker>';
      case 'bar':
        return '<marker id="' + id + '" viewBox="0 0 10 12" refX="5" refY="6" markerWidth="7" markerHeight="9" orient="' + orient + '">' +
          '<line x1="5" y1="1.5" x2="5" y2="10.5" stroke="' + col + '" stroke-width="2.2" stroke-linecap="round"/>' +
        '</marker>';
      case 'crow':
        return '<marker id="' + id + '" viewBox="0 0 14 14" refX="12" refY="7" markerWidth="10" markerHeight="10" orient="' + orient + '">' +
          '<path d="M 2 7 L 12 2 M 2 7 L 12 7 M 2 7 L 12 12" fill="none" stroke="' + col + '" stroke-width="1.7" stroke-linecap="round"/>' +
        '</marker>';
      default:
        return '';
    }
  }

  function renderSvgDefs(edges, prefix) {
    var pref = prefix || 'lbm';
    var seen = {};
    var defs = [];

    (edges || []).forEach(function (e) {
      if (!e) return;
      var col = e.color || '#7b68ee';
      var pairs = [
        { type: e.startMarker, start: true },
        { type: e.endMarker, start: false }
      ];
      pairs.forEach(function (p) {
        if (!p.type || p.type === 'none') return;
        var id = getMarkerId(p.type, col, p.start, pref);
        if (!seen[id]) {
          seen[id] = true;
          defs.push(buildSingleMarkerDef(p.type, col, p.start, pref));
        }
      });
    });

    // Default draft connector arrow
    var draftId = getMarkerId('arrow', '#7b68ee', false, pref);
    if (!seen[draftId]) {
      defs.push(buildSingleMarkerDef('arrow', '#7b68ee', false, pref));
    }

    return '<defs>' +
      defs.join('') +
      '<filter id="' + pref + '_glow" x="-30%" y="-30%" width="160%" height="160%">' +
        '<feGaussianBlur stdDeviation="2.5" result="blur"/>' +
        '<feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>' +
      '</filter>' +
    '</defs>';
  }

  function renderEdgeSvgGroup(edge, fromNode, toNode, opts) {
    var geom = (opts && opts.geom) || computeEdgeGeometry(edge, fromNode, toNode);
    if (!geom || !geom.d) return '';

    var o = opts || {};
    var pref = o.markerPrefix || 'lbm';
    var col = edge.color || '#7b68ee';
    var secCol = edge.secondaryColor || '#38bdf8';
    var sw = Number(edge.strokeWidth) || 2;
    var style = edge.lineStyle || 'solid';
    var isSelected = !!o.selected;
    var isHovered = !!o.hovered;

    var startMid = getMarkerId(edge.startMarker, col, true, pref);
    var endMid = getMarkerId(edge.endMarker, col, false, pref);
    var markerAttrs = (startMid ? ' marker-start="url(#' + startMid + ')"' : '') +
                      (endMid ? ' marker-end="url(#' + endMid + ')"' : '');

    var dashAttr = '';
    if (style === 'dashed') dashAttr = ' stroke-dasharray="8 6"';
    else if (style === 'dotted') dashAttr = ' stroke-dasharray="2.5 5.5"';
    else if (style === 'animated') dashAttr = ' stroke-dasharray="9 6"';

    var classes = 'lb-edge' +
      (isSelected ? ' is-selected' : '') +
      (isHovered ? ' is-hovered' : '') +
      (style === 'animated' ? ' is-animated' : '') +
      (style === 'double' ? ' is-double' : '');

    var visiblePaths = '';
    if (style === 'double' && geom.dualPaths) {
      visiblePaths =
        '<path class="lb-edge-rail-a" d="' + geom.dualPaths.railA + '" fill="none" stroke="' + U.escHtml(col) + '" stroke-width="' + Math.max(1.5, sw * 0.85) + '" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path class="lb-edge-rail-b" d="' + geom.dualPaths.railB + '" fill="none" stroke="' + U.escHtml(secCol) + '" stroke-width="' + Math.max(1.5, sw * 0.85) + '" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="6 4"/>' +
        '<path class="lb-edge-marker-carrier" d="' + geom.d + '" fill="none" stroke="transparent" stroke-width="' + sw + '"' + markerAttrs + '/>';
    } else {
      visiblePaths =
        (isSelected || isHovered
          ? '<path class="lb-edge-halo" d="' + geom.d + '" fill="none" stroke="' + U.escHtml(col) + '" stroke-opacity="0.22" stroke-width="' + (sw + 6) + '" stroke-linecap="round" stroke-linejoin="round"/>'
          : '') +
        '<path class="lb-edge-path' + (style === 'animated' ? ' lb-edge-flow' : '') + '" d="' + geom.d + '" fill="none" stroke="' + U.escHtml(col) + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round"' + dashAttr + markerAttrs + '/>';
    }

    // Moving pulse dot for animated dataflow edges
    var pulseEl = '';
    if (style === 'animated') {
      var dur = U.clamp((geom.totalLength || 260) / 140, 1.4, 4.2).toFixed(2) + 's';
      pulseEl = '<circle class="lb-edge-pulse" r="3.6" fill="' + U.escHtml(col) + '">' +
        '<animateMotion dur="' + dur + '" repeatCount="indefinite" path="' + geom.d + '"/>' +
      '</circle>';
    }

    // Waypoints & segment midpoint add-handles when selected
    var handlesHtml = '';
    if (isSelected && !o.readOnly) {
      var wps = Array.isArray(edge.waypoints) ? edge.waypoints : [];
      wps.forEach(function (wp, idx) {
        handlesHtml += '<circle class="lb-edge-wp" data-edge-id="' + U.escHtml(edge.id) + '" data-wp-index="' + idx + '" cx="' + wp.x + '" cy="' + wp.y + '" r="5.5" fill="#ffffff" stroke="' + U.escHtml(col) + '" stroke-width="2.2"><title>Перетащите точку или двойной клик чтобы удалить</title></circle>';
      });
      (geom.segmentMidpoints || []).forEach(function (mp) {
        handlesHtml += '<g class="lb-edge-add-wp" data-edge-id="' + U.escHtml(edge.id) + '" data-insert-index="' + mp.insertIndex + '" transform="translate(' + mp.x + ',' + mp.y + ')">' +
          '<circle r="6" fill="var(--bg-card, #1e2028)" stroke="' + U.escHtml(col) + '" stroke-width="1.4" opacity="0.88"/>' +
          '<path d="M -2.5 0 L 2.5 0 M 0 -2.5 L 0 2.5" stroke="' + U.escHtml(col) + '" stroke-width="1.4" stroke-linecap="round"/>' +
        '</g>';
      });
    }

    return '<g class="' + classes + '" data-edge-id="' + U.escHtml(edge.id) + '">' +
      '<path class="lb-edge-hit" data-edge-id="' + U.escHtml(edge.id) + '" d="' + geom.d + '" fill="none" stroke="transparent" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>' +
      visiblePaths +
      pulseEl +
      handlesHtml +
    '</g>';
  }

  // =========================================================================
  // 6. Hover-Reveal Edge Labels (Descriptor & Positioned HTML Overlay)
  // =========================================================================

  function buildEdgeLabelDescriptor(edge, geom, opts) {
    if (!edge || !geom || !geom.labelAnchor) return null;
    var o = opts || {};
    var mode = edge.labelMode || 'hover';
    var hasContent = Boolean((edge.label && edge.label.trim()) || (edge.note && edge.note.trim()) || (edge.badge && edge.badge.trim()));
    return {
      edgeId: edge.id,
      x: Math.round(geom.labelAnchor.x),
      y: Math.round(geom.labelAnchor.y),
      angle: geom.labelAnchor.angle || 0,
      mode: mode,
      hasContent: hasContent,
      label: edge.label || '',
      badge: edge.badge || '',
      note: edge.note || '',
      color: edge.color || '#7b68ee',
      isSelected: !!o.selected,
      isHovered: !!o.hovered,
      visibleByDefault: mode === 'always' || (mode === 'selected' && !!o.selected)
    };
  }

  function renderEdgeLabelHtml(edge, geom, opts) {
    var desc = buildEdgeLabelDescriptor(edge, geom, opts);
    if (!desc) return '';
    if (desc.mode === 'hidden' && !desc.isSelected) return '';
    if (!desc.hasContent && !desc.isSelected) return '';

    var wrapClasses = 'lb-edge-label-wrap is-mode-' + desc.mode +
      (desc.isSelected ? ' is-selected' : '') +
      (desc.isHovered ? ' is-edge-hovered' : '');

    var displayLabel = desc.label || (desc.badge ? desc.badge : 'Связь');

    return '<div class="' + wrapClasses + '" data-edge-id="' + U.escHtml(desc.edgeId) + '" data-label-mode="' + U.escHtml(desc.mode) + '" style="left:' + desc.x + 'px;top:' + desc.y + 'px;--edge-color:' + U.escHtml(desc.color) + '">' +
      '<div class="lb-edge-dot-trigger" data-edge-id="' + U.escHtml(desc.edgeId) + '" title="' + U.escHtml(displayLabel) + '">' +
        '<span class="lb-edge-dot-core"></span>' +
      '</div>' +
      '<div class="lb-edge-pill" data-edge-id="' + U.escHtml(desc.edgeId) + '">' +
        '<div class="lb-edge-pill-head">' +
          '<span class="lb-edge-pill-dot" style="background:' + U.escHtml(desc.color) + '"></span>' +
          (desc.badge ? '<span class="lb-edge-pill-badge">' + U.escHtml(desc.badge) + '</span>' : '') +
          '<span class="lb-edge-pill-text">' + U.escHtml(desc.label || 'Двойной клик для подписи') + '</span>' +
        '</div>' +
        (desc.note ? '<div class="lb-edge-pill-note">' + U.escHtml(desc.note) + '</div>' : '') +
      '</div>' +
    '</div>';
  }

  // =========================================================================
  // 7. Edge Hit Testing (Point-to-Polyline Distance)
  // =========================================================================

  function distToSegment(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    var t = U.clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function hitTestEdge(worldPt, edge, fromNode, toNode, tolerance) {
    if (!worldPt || !edge || !fromNode || !toNode) return false;
    var geom = computeEdgeGeometry(edge, fromNode, toNode);
    if (!geom || !geom.points || geom.points.length < 2) return false;
    var tol = tolerance == null ? 10 : Number(tolerance);
    for (var i = 1; i < geom.points.length; i++) {
      var a = geom.points[i - 1];
      var b = geom.points[i];
      if (distToSegment(worldPt.x, worldPt.y, a.x, a.y, b.x, b.y) <= tol) {
        return true;
      }
    }
    return false;
  }

  Core.Edges = {
    PORTS: PORTS,
    ROUTING_MODES: ROUTING_MODES,
    LINE_STYLES: LINE_STYLES,
    MARKERS: MARKERS,
    LABEL_MODES: LABEL_MODES,
    RELATION_PRESETS: RELATION_PRESETS,
    createEdge: createEdge,
    applyRelationPreset: applyRelationPreset,
    getPortPoint: getPortPoint,
    getAllPorts: getAllPorts,
    resolvePorts: resolvePorts,
    computeEdgeGeometry: computeEdgeGeometry,
    insertWaypoint: insertWaypoint,
    moveWaypoint: moveWaypoint,
    deleteWaypoint: deleteWaypoint,
    resetWaypoints: resetWaypoints,
    getSegmentMidpoints: getSegmentMidpoints,
    getMarkerId: getMarkerId,
    renderSvgDefs: renderSvgDefs,
    renderEdgeSvgGroup: renderEdgeSvgGroup,
    buildEdgeLabelDescriptor: buildEdgeLabelDescriptor,
    renderEdgeLabelHtml: renderEdgeLabelHtml,
    hitTestEdge: hitTestEdge
  };
})(typeof window !== 'undefined' ? window : globalThis);
