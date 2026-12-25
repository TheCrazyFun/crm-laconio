/* ============================================================================
 * Hub Laconio — Tasks Pointer Events Drag & Drop Engine (window.LaconioTasksDnD)
 * Zero-dependency, GPU-composited, FLIP-animated DnD for Trello / ClickUp /
 * Notion / Linear level fluidity across the entire Tasks workspace & modals.
 * ============================================================================ */

(function () {
  'use strict';

  const MODAL_ROOT_ID = 'cu-tasks-modal-root';
  const DRAG_THRESHOLD_PX = 5;
  const RECENT_DRAG_WINDOW_MS = 220;
  const SUPPRESS_CLICK_WINDOW_MS = 140;
  const COLLAPSED_AUTO_EXPAND_MS = 550;

  let rootEl = null;
  let callbacks = {};
  let initialized = false;

  let lastDragEndAt = 0;
  let suppressClick = false;
  let suppressClickTimer = null;

  // Active candidate or active drag state
  let state = null;
  let rafId = 0;
  let lastRafTime = 0;

  // Per-card FLIP cleanup timers so rapid placeholder swaps stay glitch-free
  const flipTimers = new WeakMap();

  // =========================================================================
  // Utilities
  // =========================================================================

  function prefersReducedMotion() {
    return Boolean(
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function todayIso() {
    const d = new Date();
    return formatIsoDate(d);
  }

  function formatIsoDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseIsoDate(iso) {
    if (!iso || typeof iso !== 'string') return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0);
  }

  function addDaysIso(iso, deltaDays) {
    const d = parseIsoDate(iso) || parseIsoDate(todayIso());
    d.setDate(d.getDate() + Number(deltaDays || 0));
    return formatIsoDate(d);
  }

  function diffDaysIso(startIso, endIso) {
    const a = parseIsoDate(startIso);
    const b = parseIsoDate(endIso);
    if (!a || !b) return 0;
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  function parseScopeAttr(el) {
    if (!el) return {};
    const raw = el.getAttribute('data-cu-nav-scope');
    if (!raw) return {};
    try {
      return JSON.parse(raw) || {};
    } catch (_) {
      return {};
    }
  }

  function getSelectedTaskIdsArray() {
    if (!callbacks || typeof callbacks.getSelectedTaskIds !== 'function') return [];
    try {
      const res = callbacks.getSelectedTaskIds();
      if (!res) return [];
      if (Array.isArray(res)) return res.map(String);
      if (res instanceof Set) return Array.from(res).map(String);
      return [];
    } catch (_) {
      return [];
    }
  }

  function isInsideActiveRoots(target) {
    if (!target || target.nodeType !== 1) return false;
    if (rootEl && rootEl.contains(target)) return true;
    const modalRoot = document.getElementById(MODAL_ROOT_ID);
    if (modalRoot && modalRoot.contains(target)) return true;
    return false;
  }

  function isAlwaysBlockedTarget(target) {
    if (!target || target.nodeType !== 1) return true;
    if (target.closest('input, textarea, select, option, a[href], [contenteditable="true"], .cut-inline-rename-input, .cut-card-title-input')) {
      return true;
    }
    return false;
  }

  function isButtonBlocked(target, allowedButtonEl) {
    const btn = target.closest('button, [role="button"]');
    if (!btn) return false;
    if (allowedButtonEl && btn === allowedButtonEl) return false;
    return true;
  }

  function isStopBlocked(target, allowedHandleEl) {
    const stopEl = target.closest('[data-cu-stop="1"]');
    if (!stopEl) return false;
    if (allowedHandleEl && (stopEl === allowedHandleEl || allowedHandleEl.contains(stopEl) || stopEl.contains(allowedHandleEl))) {
      return false;
    }
    return true;
  }

  function stripDuplicateIds(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.id) node.removeAttribute('id');
    const withIds = node.querySelectorAll('[id]');
    for (let i = 0; i < withIds.length; i++) {
      withIds[i].removeAttribute('id');
    }
  }

  function clearTextSelection() {
    try {
      const sel = window.getSelection && window.getSelection();
      if (sel && sel.rangeCount) sel.removeAllRanges();
    } catch (_) {}
  }

  function markDragFinished() {
    lastDragEndAt = Date.now();
    suppressClick = true;
    if (suppressClickTimer) clearTimeout(suppressClickTimer);
    suppressClickTimer = setTimeout(() => {
      suppressClick = false;
      suppressClickTimer = null;
    }, SUPPRESS_CLICK_WINDOW_MS);
  }

  function safeCall(fn, arg) {
    if (typeof fn !== 'function') return;
    try {
      fn(arg);
    } catch (err) {
      if (typeof console !== 'undefined' && console.error) {
        console.error('[LaconioTasksDnD] callback error:', err);
      }
    }
  }

  // =========================================================================
  // Candidate Detection (maps pointerdown target -> drag descriptor)
  // =========================================================================

  function detectCandidate(target, pointerType) {
    if (isAlwaysBlockedTarget(target)) return null;

    const isTouch = pointerType === 'touch';

    // 1. Timeline Gantt Bar & Resize Edges
    const tlResizeL = target.closest('.cut-tl-resize-l[data-cu-tl-edge="start"]');
    const tlResizeR = target.closest('.cut-tl-resize-r[data-cu-tl-edge="end"]');
    const tlBar = target.closest('.cut-tl-task-bar[data-cu-dnd-tl-task]');
    if (tlBar) {
      if (tlResizeL && tlBar.contains(tlResizeL)) {
        return buildTimelineCandidate(tlBar, 'start');
      }
      if (tlResizeR && tlBar.contains(tlResizeR)) {
        return buildTimelineCandidate(tlBar, 'end');
      }
      if (!isStopBlocked(target, null) && !isButtonBlocked(target, null)) {
        return buildTimelineCandidate(tlBar, 'move');
      }
      return null;
    }

    // 2. Modal Subtasks
    const subRow = target.closest('.cut-tm-sub-row[data-cu-dnd-sub][data-cu-parent]');
    if (subRow) {
      const handle = target.closest('.cut-tm-drag-handle');
      if (isTouch && !handle) return null;
      if (!handle && (isButtonBlocked(target, null) || isStopBlocked(target, null))) return null;
      return {
        kind: 'modal-sub',
        sourceEl: subRow,
        fromSubId: subRow.getAttribute('data-cu-dnd-sub'),
        taskId: subRow.getAttribute('data-cu-parent') || subRow.getAttribute('data-cu-task-id') || '',
        containerEl: subRow.parentElement
      };
    }

    // 3. Modal Checklists
    const chkRow = target.closest('.cut-tm-chk-row[data-cu-dnd-chk][data-cu-task-id], .cut-tm-sub-row[data-cu-dnd-chk][data-cu-task-id]');
    if (chkRow) {
      const handle = target.closest('.cut-tm-drag-handle');
      if (isTouch && !handle) return null;
      if (!handle && (isButtonBlocked(target, null) || isStopBlocked(target, null))) return null;
      return {
        kind: 'modal-chk',
        sourceEl: chkRow,
        fromIdx: Number(chkRow.getAttribute('data-cu-dnd-chk')),
        taskId: chkRow.getAttribute('data-cu-task-id') || chkRow.getAttribute('data-cu-parent') || '',
        containerEl: chkRow.parentElement
      };
    }

    // 4. Board Card
    const cardEl = target.closest('.cut-card[data-cu-dnd-task][data-cu-dnd-enabled="1"]');
    if (cardEl) {
      if (isTouch) return null;
      if (target.closest('.cut-card-select-chk')) return null;
      if (isStopBlocked(target, null) || isButtonBlocked(target, null)) return null;
      const taskId = cardEl.getAttribute('data-cu-dnd-task') || cardEl.getAttribute('data-cu-task-id');
      if (!taskId) return null;
      const colEl = cardEl.closest('.cut-col[data-cu-col-key]');
      const colCardsEl = cardEl.closest('.cut-col-cards');
      return {
        kind: 'board-card',
        sourceEl: cardEl,
        taskId,
        sourceColKey: colEl ? colEl.getAttribute('data-cu-col-key') : (colCardsEl ? colCardsEl.getAttribute('data-cu-dropzone') : ''),
        origIndex: computeOrigCardIndex(colCardsEl, cardEl)
      };
    }

    // 5. Board Column (strictly via .cut-col-head[data-cu-dnd-col-handle])
    const colHead = target.closest('.cut-col-head[data-cu-dnd-col-handle]');
    if (colHead) {
      if (isStopBlocked(target, null) || isButtonBlocked(target, null)) return null;
      const colEl = colHead.closest('.cut-col[data-cu-col-key]');
      if (!colEl) return null;
      const fromColKey = colEl.getAttribute('data-cu-col-key') || colHead.getAttribute('data-cu-dnd-col-handle');
      if (!fromColKey) return null;
      return {
        kind: 'board-col',
        sourceEl: colEl,
        handleEl: colHead,
        fromColKey
      };
    }

    // 6. List / Table Row
    const listRow = target.closest('.cut-list-row[data-cu-dnd-row][data-cu-dnd-enabled="1"]');
    if (listRow) {
      const handle = target.closest('.cut-row-drag-handle');
      if (isTouch && !handle) return null;
      if (!handle && (isStopBlocked(target, null) || isButtonBlocked(target, null))) return null;
      const taskId = listRow.getAttribute('data-cu-dnd-row') || listRow.getAttribute('data-cu-task-id');
      if (!taskId) return null;
      const groupEl = listRow.closest('.cut-list-group[data-cu-list-drop]');
      return {
        kind: 'list-row',
        sourceEl: listRow,
        taskId,
        sourceGroupKey: groupEl ? groupEl.getAttribute('data-cu-list-drop') : '',
        origIndex: computeOrigRowIndex(groupEl, listRow)
      };
    }

    // 7. View Tabs
    const viewTabWrap = target.closest('.cut-view-tab-wrap[data-cu-dnd-view]');
    if (viewTabWrap) {
      if (isTouch) return null;
      if (target.closest('.cut-view-tab-menu')) return null;
      const tabBtn = viewTabWrap.querySelector('.cut-view-tab');
      if (isStopBlocked(target, null) || isButtonBlocked(target, tabBtn)) return null;
      const viewId = viewTabWrap.getAttribute('data-cu-dnd-view');
      if (!viewId) return null;
      return {
        kind: 'view-tab',
        sourceEl: viewTabWrap,
        viewId
      };
    }

    // 8. Calendar Pill
    const calPill = target.closest('.cut-cal-pill[data-cu-dnd-cal-task]');
    if (calPill) {
      if (isTouch) return null;
      if (isStopBlocked(target, null) || isButtonBlocked(target, null)) return null;
      const taskId = calPill.getAttribute('data-cu-dnd-cal-task') || calPill.getAttribute('data-cu-task-id');
      if (!taskId) return null;
      const dayCell = calPill.closest('[data-cu-cal-day]');
      return {
        kind: 'cal-pill',
        sourceEl: calPill,
        taskId,
        sourceDate: dayCell ? dayCell.getAttribute('data-cu-cal-day') : ''
      };
    }

    // 9. Overview Widget (via .cut-widget-head)
    const widgetHead = target.closest('.cut-widget-head');
    if (widgetHead) {
      const widgetEl = widgetHead.closest('.cut-widget[data-cu-dnd-widget]');
      if (widgetEl) {
        if (isStopBlocked(target, null) || isButtonBlocked(target, null)) return null;
        const widgetId = widgetEl.getAttribute('data-cu-dnd-widget');
        if (!widgetId) return null;
        return {
          kind: 'widget',
          sourceEl: widgetEl,
          handleEl: widgetHead,
          widgetId
        };
      }
    }

    // 10. Sidebar Hierarchy: Favorite, List, Folder, Space
    const favItem = target.closest('.cut-sb-item.is-fav[data-cu-dnd-fav]');
    if (favItem) {
      if (isTouch) return null;
      if (isStopBlocked(target, null) || isButtonBlocked(target, favItem)) return null;
      const favKey = favItem.getAttribute('data-cu-dnd-fav');
      if (!favKey) return null;
      return {
        kind: 'sb-fav',
        sourceEl: favItem,
        favKey
      };
    }

    const sbList = target.closest('.cut-sb-item.is-list[data-cu-dnd-list]');
    if (sbList) {
      if (isTouch) return null;
      if (isStopBlocked(target, null) || isButtonBlocked(target, sbList)) return null;
      const listId = sbList.getAttribute('data-cu-dnd-list') || sbList.getAttribute('data-cu-open-list');
      if (!listId) return null;
      const fromSpaceId = sbList.getAttribute('data-cu-space') || sbList.getAttribute('data-cu-space-id') || '';
      const rawFolder = sbList.getAttribute('data-cu-folder') || sbList.getAttribute('data-cu-folder-id') || '';
      return {
        kind: 'sb-list',
        sourceEl: sbList,
        listId,
        fromSpaceId,
        fromFolderId: rawFolder || null
      };
    }

    const sbFolder = target.closest('.cut-sb-item.is-folder[data-cu-dnd-folder-handle], .cut-sb-item.is-folder[data-cu-dnd-folder]');
    if (sbFolder) {
      if (isTouch) return null;
      if (isStopBlocked(target, null) || isButtonBlocked(target, sbFolder)) return null;
      const sc = parseScopeAttr(sbFolder);
      const folderId =
        sbFolder.getAttribute('data-cu-dnd-folder-handle') ||
        sbFolder.getAttribute('data-cu-dnd-folder') ||
        sbFolder.getAttribute('data-cu-drop-folder') ||
        sc.folderId ||
        '';
      const fromSpaceId =
        sbFolder.getAttribute('data-cu-space') ||
        sbFolder.getAttribute('data-cu-space-id') ||
        sc.spaceId ||
        '';
      if (!folderId) return null;
      return {
        kind: 'sb-folder',
        sourceEl: sbFolder,
        folderId,
        fromSpaceId
      };
    }

    const sbSpace = target.closest('.cut-sb-item.is-space[data-cu-dnd-space-handle], .cut-sb-item.is-space[data-cu-dnd-space]');
    if (sbSpace) {
      if (isTouch) return null;
      if (isStopBlocked(target, null) || isButtonBlocked(target, sbSpace)) return null;
      const sc = parseScopeAttr(sbSpace);
      const spaceId =
        sbSpace.getAttribute('data-cu-dnd-space-handle') ||
        sbSpace.getAttribute('data-cu-dnd-space') ||
        sbSpace.getAttribute('data-cu-drop-space') ||
        sc.spaceId ||
        '';
      if (!spaceId) return null;
      return {
        kind: 'sb-space',
        sourceEl: sbSpace,
        spaceId
      };
    }

    return null;
  }

  function buildTimelineCandidate(bar, mode) {
    const taskId = bar.getAttribute('data-cu-dnd-tl-task') || bar.getAttribute('data-cu-open-task');
    if (!taskId) return null;
    const origStart =
      bar.getAttribute('data-cu-tl-start') ||
      bar.getAttribute('data-cu-dnd-tl-start') ||
      todayIso();
    const origDue =
      bar.getAttribute('data-cu-tl-due') ||
      bar.getAttribute('data-cu-dnd-tl-due') ||
      origStart;
    const tableEl = bar.closest('.cut-tl-table');
    const cssDayW = parseFloat(getComputedStyle(tableEl || bar).getPropertyValue('--tl-day-w'));
    const dayW =
      Number(bar.getAttribute('data-cu-tl-day-w')) ||
      Number(bar.getAttribute('data-cu-dnd-tl-day-w')) ||
      (tableEl && Number(tableEl.getAttribute('data-cu-tl-day-w'))) ||
      (Number.isFinite(cssDayW) && cssDayW > 0 ? cssDayW : 42);
    const scrollEl = bar.closest('.cut-tl-scroll');

    return {
      kind: 'tl-bar',
      mode, // 'move' | 'start' | 'end'
      sourceEl: bar,
      taskId,
      origStart,
      origDue,
      dayW,
      origLeft: parseFloat(bar.style.left) || bar.offsetLeft || 0,
      origWidth: parseFloat(bar.style.width) || bar.offsetWidth || Math.max(20, dayW - 6),
      origScrollLeft: scrollEl ? scrollEl.scrollLeft : 0,
      scrollEl,
      newStart: origStart,
      newDue: origDue
    };
  }

  function computeOrigCardIndex(colCardsEl, cardEl) {
    if (!colCardsEl) return -1;
    const cards = colCardsEl.querySelectorAll('.cut-card[data-cu-dnd-task]');
    for (let i = 0; i < cards.length; i++) {
      if (cards[i] === cardEl) return i;
    }
    return -1;
  }

  function computeOrigRowIndex(groupEl, rowEl) {
    if (!groupEl) return -1;
    const rows = groupEl.querySelectorAll('.cut-list-row[data-cu-dnd-row]');
    for (let i = 0; i < rows.length; i++) {
      if (rows[i] === rowEl) return i;
    }
    return -1;
  }

  // =========================================================================
  // Ghost, Drop Line, Placeholder & Tooltip Builders
  // =========================================================================

  function createGhost(st) {
    const src = st.sourceEl;
    const rect = src.getBoundingClientRect();
    const ghost = document.createElement('div');
    ghost.className = 'cut-dnd-ghost';
    ghost.style.position = 'fixed';
    ghost.style.left = '0px';
    ghost.style.top = '0px';
    ghost.style.margin = '0';
    ghost.style.pointerEvents = 'none';
    ghost.style.zIndex = '9999';
    ghost.style.willChange = 'transform';

    let ghostW = Math.round(rect.width);
    let ghostH = Math.round(rect.height);
    let tiltDeg = 0;

    if (st.kind === 'board-card') {
      ghost.classList.add('is-card');
      ghostW = Math.max(180, Math.round(rect.width));
      ghost.style.width = `${ghostW}px`;
      const clone = src.cloneNode(true);
      stripDuplicateIds(clone);
      clone.classList.remove('cut-dnd-source');
      clone.style.margin = '0';
      clone.style.width = '100%';
      const hoverTools = clone.querySelector('.cut-card-hover-tools');
      if (hoverTools) hoverTools.remove();
      ghost.appendChild(clone);
      tiltDeg = 1.4;
    } else if (st.kind === 'board-col') {
      ghost.classList.add('is-col');
      ghostW = Math.max(200, Math.min(320, Math.round(rect.width)));
      ghost.style.width = `${ghostW}px`;
      const colColor = src.style.getPropertyValue('--col-color');
      if (colColor) ghost.style.setProperty('--col-color', colColor);
      const headClone = st.handleEl ? st.handleEl.cloneNode(true) : src.cloneNode(false);
      stripDuplicateIds(headClone);
      const actions = headClone.querySelector('.cut-col-actions');
      if (actions) actions.remove();
      ghost.appendChild(headClone);
      ghostH = Math.round((st.handleEl || src).getBoundingClientRect().height);
      tiltDeg = 0.8;
    } else if (st.kind === 'list-row') {
      ghost.classList.add('is-row');
      ghostW = Math.max(240, Math.min(460, Math.round(rect.width)));
      ghost.style.width = `${ghostW}px`;
      const dot = src.querySelector('.cut-list-status-dot');
      const code = src.querySelector('.cut-task-code');
      const title = src.querySelector('.cut-list-task-title');
      const inner = document.createElement('div');
      inner.style.display = 'flex';
      inner.style.alignItems = 'center';
      inner.style.gap = '8px';
      inner.style.padding = '8px 12px';
      inner.style.overflow = 'hidden';
      if (dot) inner.appendChild(dot.cloneNode(true));
      if (code) inner.appendChild(code.cloneNode(true));
      const span = document.createElement('span');
      span.style.overflow = 'hidden';
      span.style.textOverflow = 'ellipsis';
      span.style.whiteSpace = 'nowrap';
      span.style.fontWeight = '600';
      span.style.fontSize = '12.5px';
      span.textContent = title ? title.textContent.trim() : src.textContent.trim().slice(0, 80);
      inner.appendChild(span);
      ghost.appendChild(inner);
      ghostH = 38;
    } else if (st.kind === 'sb-list' || st.kind === 'sb-folder' || st.kind === 'sb-space' || st.kind === 'sb-fav' || st.kind === 'modal-sub' || st.kind === 'modal-chk') {
      ghost.classList.add('is-row');
      ghostW = Math.max(160, Math.min(340, Math.round(rect.width)));
      ghost.style.width = `${ghostW}px`;
      const clone = src.cloneNode(true);
      stripDuplicateIds(clone);
      clone.classList.remove('cut-dnd-source', 'is-active');
      const hover = clone.querySelector('.cut-sb-hover-actions');
      if (hover) hover.remove();
      clone.style.margin = '0';
      clone.style.width = '100%';
      ghost.appendChild(clone);
      ghostH = Math.max(28, Math.round(rect.height));
    } else if (st.kind === 'view-tab' || st.kind === 'cal-pill') {
      ghost.classList.add('is-pill');
      const clone = src.cloneNode(true);
      stripDuplicateIds(clone);
      clone.classList.remove('cut-dnd-source');
      const menuBtn = clone.querySelector('.cut-view-tab-menu');
      if (menuBtn) menuBtn.remove();
      clone.style.margin = '0';
      ghost.appendChild(clone);
      ghostW = Math.max(80, Math.round(rect.width));
      ghostH = Math.max(24, Math.round(rect.height));
    } else if (st.kind === 'widget') {
      ghost.classList.add('is-card');
      ghostW = Math.max(220, Math.min(380, Math.round(rect.width)));
      ghost.style.width = `${ghostW}px`;
      const headClone = st.handleEl ? st.handleEl.cloneNode(true) : src.cloneNode(false);
      stripDuplicateIds(headClone);
      ghost.appendChild(headClone);
      ghostH = Math.round((st.handleEl || src).getBoundingClientRect().height) + 16;
      tiltDeg = 1.0;
    }

    // Multi-task badge (+N total count)
    if (st.taskIds && st.taskIds.length > 1) {
      const badge = document.createElement('span');
      badge.className = 'cut-dnd-ghost-badge';
      badge.textContent = `+${st.taskIds.length}`;
      ghost.appendChild(badge);
    }

    document.body.appendChild(ghost);

    // Avoid double-rotation if CSS uses standalone `rotate` property
    let useInlineTilt = tiltDeg && !prefersReducedMotion();
    if (useInlineTilt) {
      try {
        const compRotate = getComputedStyle(ghost).rotate;
        if (compRotate && compRotate !== 'none' && compRotate !== '0deg') {
          useInlineTilt = false;
        }
      } catch (_) {}
    }

    const measured = ghost.getBoundingClientRect();
    const finalW = measured.width || ghostW;
    const finalH = measured.height || ghostH;

    let grabX = st.startX - rect.left;
    let grabY = st.startY - rect.top;
    if (grabX < 8 || grabX > finalW - 8) grabX = Math.min(Math.max(16, grabX), Math.max(16, finalW - 16));
    if (grabY < 6 || grabY > finalH - 6) grabY = Math.min(Math.max(14, grabY), Math.max(14, finalH - 14));

    st.ghostEl = ghost;
    st.grabOffsetX = grabX;
    st.grabOffsetY = grabY;
    st.ghostTilt = useInlineTilt ? ` rotate(${tiltDeg}deg)` : '';

    positionGhost(st, st.lastX, st.lastY);
  }

  function positionGhost(st, clientX, clientY) {
    if (!st.ghostEl) return;
    const x = Math.round(clientX - st.grabOffsetX);
    const y = Math.round(clientY - st.grabOffsetY);
    st.ghostEl.style.transform = `translate3d(${x}px, ${y}px, 0)${st.ghostTilt || ''}`;
  }

  function ensureDropLine(st, isVertical) {
    if (!st.dropLineEl) {
      const line = document.createElement('div');
      line.className = 'cut-dnd-drop-line';
      line.style.position = 'fixed';
      line.style.pointerEvents = 'none';
      line.style.zIndex = '9998';
      document.body.appendChild(line);
      st.dropLineEl = line;
    }
    st.dropLineEl.classList.toggle('is-vertical', Boolean(isVertical));
    st.dropLineEl.style.display = 'block';
    return st.dropLineEl;
  }

  function hideDropLine(st) {
    if (st && st.dropLineEl) {
      st.dropLineEl.style.display = 'none';
    }
  }

  function showHorizontalDropLine(st, left, top, width) {
    const line = ensureDropLine(st, false);
    line.style.left = `${Math.round(left)}px`;
    line.style.top = `${Math.round(top)}px`;
    line.style.width = `${Math.max(24, Math.round(width))}px`;
    line.style.height = '2px';
  }

  function showVerticalDropLine(st, left, top, height) {
    const line = ensureDropLine(st, true);
    line.style.left = `${Math.round(left)}px`;
    line.style.top = `${Math.round(top)}px`;
    line.style.width = '2px';
    line.style.height = `${Math.max(20, Math.round(height))}px`;
  }

  function ensurePlaceholder(st) {
    if (!st.placeholderEl) {
      const ph = document.createElement('div');
      ph.className = 'cut-dnd-placeholder';
      ph.setAttribute('data-cu-dnd-placeholder', '1');
      ph.style.height = `${Math.max(46, Math.round(st.sourceHeight || 68))}px`;
      ph.style.pointerEvents = 'none';
      st.placeholderEl = ph;
    }
    return st.placeholderEl;
  }

  function removePlaceholder(st) {
    if (st.hiddenEmptyEl) {
      st.hiddenEmptyEl.style.display = '';
      st.hiddenEmptyEl = null;
    }
    if (st.placeholderEl && st.placeholderEl.parentNode) {
      const oldCol = st.placeholderEl.parentNode;
      const beforeRects = captureCardTops(oldCol);
      st.placeholderEl.parentNode.removeChild(st.placeholderEl);
      animateCardFlip(oldCol, beforeRects);
    }
  }

  function ensureTimelineTooltip(st) {
    if (!st.tlTooltipEl) {
      const tip = document.createElement('div');
      tip.className = 'cut-tl-tooltip';
      tip.style.position = 'fixed';
      tip.style.pointerEvents = 'none';
      tip.style.zIndex = '9999';
      document.body.appendChild(tip);
      st.tlTooltipEl = tip;
    }
    return st.tlTooltipEl;
  }

  // =========================================================================
  // FLIP Micro-Animation for Board Cards
  // =========================================================================

  function captureCardTops(colCardsEl) {
    const map = new Map();
    if (!colCardsEl || prefersReducedMotion()) return map;
    const cards = colCardsEl.querySelectorAll('.cut-card[data-cu-dnd-task]');
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      map.set(c, c.getBoundingClientRect().top);
    }
    return map;
  }

  function animateCardFlip(colCardsEl, beforeRects) {
    if (!colCardsEl || !beforeRects || beforeRects.size === 0 || prefersReducedMotion()) return;
    const moved = [];
    beforeRects.forEach((oldTop, card) => {
      if (!card.isConnected) return;
      const newTop = card.getBoundingClientRect().top;
      const deltaY = oldTop - newTop;
      if (Math.abs(deltaY) >= 1 && Math.abs(deltaY) < 420) {
        moved.push({ card, deltaY });
      }
    });
    if (!moved.length) return;

    for (let i = 0; i < moved.length; i++) {
      const { card, deltaY } = moved[i];
      const prevTimer = flipTimers.get(card);
      if (prevTimer) clearTimeout(prevTimer);
      card.style.transition = 'none';
      card.style.transform = `translate3d(0, ${deltaY}px, 0)`;
    }

    // Single forced reflow to commit start positions
    void colCardsEl.offsetHeight;

    for (let i = 0; i < moved.length; i++) {
      const { card } = moved[i];
      card.style.transition = 'transform 165ms cubic-bezier(0.2, 0.8, 0.2, 1)';
      card.style.transform = '';
      const timer = setTimeout(() => {
        card.style.transition = '';
        card.style.transform = '';
        flipTimers.delete(card);
      }, 190);
      flipTimers.set(card, timer);
    }
  }

  // =========================================================================
  // Highlight Management
  // =========================================================================

  function clearTargetHighlights(st) {
    if (!st) return;
    if (st.highlightedEls && st.highlightedEls.length) {
      for (let i = 0; i < st.highlightedEls.length; i++) {
        const el = st.highlightedEls[i];
        if (el && el.classList) {
          el.classList.remove('is-dnd-over', 'is-dnd-over-inside', 'is-dnd-before', 'is-dnd-after');
        }
      }
      st.highlightedEls.length = 0;
    }
  }

  function addHighlight(st, el, cls) {
    if (!el || !el.classList) return;
    el.classList.add(cls);
    if (!st.highlightedEls.includes(el)) {
      st.highlightedEls.push(el);
    }
  }

  function clearCollapsedExpandTimer(st) {
    if (st && st.expandTimer) {
      clearTimeout(st.expandTimer);
      st.expandTimer = null;
      st.expandColKey = null;
    }
  }

  function applySourceDimming(st) {
    const els = [];
    if (st.sourceEl && st.sourceEl.isConnected) {
      st.sourceEl.classList.add('cut-dnd-source');
      els.push(st.sourceEl);
    }
    if (st.taskIds && st.taskIds.length > 1 && rootEl) {
      const attr = st.kind === 'list-row' ? 'data-cu-dnd-row' : 'data-cu-dnd-task';
      for (let i = 0; i < st.taskIds.length; i++) {
        const id = st.taskIds[i];
        const match = rootEl.querySelector(`[${attr}="${CSS && CSS.escape ? CSS.escape(id) : id}"]`);
        if (match && !els.includes(match)) {
          match.classList.add('cut-dnd-source');
          els.push(match);
        }
      }
    }
    st.dimmedEls = els;
  }

  function setBoardSourcesCollapsed(st, collapsed) {
    if (!st || st.kind !== 'board-card' || !st.dimmedEls) return;
    if (st.sourcesCollapsed === collapsed) return;
    st.sourcesCollapsed = collapsed;
    for (let i = 0; i < st.dimmedEls.length; i++) {
      const el = st.dimmedEls[i];
      if (el && el.style) {
        el.style.display = collapsed ? 'none' : '';
      }
    }
  }

  function clearSourceDimming(st) {
    if (!st) return;
    setBoardSourcesCollapsed(st, false);
    if (st.dimmedEls) {
      for (let i = 0; i < st.dimmedEls.length; i++) {
        if (st.dimmedEls[i] && st.dimmedEls[i].classList) {
          st.dimmedEls[i].classList.remove('cut-dnd-source');
        }
      }
      st.dimmedEls = [];
    }
  }

  // =========================================================================
  // Target Resolution per Drag Kind
  // =========================================================================

  function resolveSidebarTaskDrop(st, elUnder) {
    const sbTarget = elUnder && elUnder.closest('.cut-sb-item[data-cu-drop-list], .cut-sb-item[data-cu-drop-folder], .cut-sb-item[data-cu-drop-space]');
    if (!sbTarget) return null;

    const listId = sbTarget.getAttribute('data-cu-drop-list');
    const folderId = sbTarget.getAttribute('data-cu-drop-folder');
    const spaceId = sbTarget.getAttribute('data-cu-drop-space');
    const sc = parseScopeAttr(sbTarget);

    addHighlight(st, sbTarget, 'is-dnd-over-inside');

    if (listId) {
      return {
        type: 'sidebar',
        targetType: 'list',
        listId,
        folderId: sbTarget.getAttribute('data-cu-folder') || sbTarget.getAttribute('data-cu-folder-id') || sc.folderId || null,
        spaceId: sbTarget.getAttribute('data-cu-space') || sbTarget.getAttribute('data-cu-space-id') || sc.spaceId || null
      };
    }
    if (folderId) {
      return {
        type: 'sidebar',
        targetType: 'folder',
        listId: null,
        folderId,
        spaceId: sbTarget.getAttribute('data-cu-space') || sbTarget.getAttribute('data-cu-space-id') || sc.spaceId || null
      };
    }
    if (spaceId) {
      return {
        type: 'sidebar',
        targetType: 'space',
        listId: null,
        folderId: null,
        spaceId
      };
    }
    return null;
  }

  function updateBoardCardTarget(st, clientX, clientY, elUnder) {
    // 1. Check sidebar drop target first
    if (elUnder && elUnder.closest('.cut-sidebar')) {
      clearCollapsedExpandTimer(st);
      removePlaceholder(st);
      setBoardSourcesCollapsed(st, false);
      hideDropLine(st);
      st.dropTarget = resolveSidebarTaskDrop(st, elUnder);
      return;
    }

    // 2. Check collapsed board column
    const collapsedCol = elUnder && elUnder.closest('.cut-col.is-collapsed[data-cu-col-key][data-cu-col-droppable="1"]');
    if (collapsedCol) {
      removePlaceholder(st);
      setBoardSourcesCollapsed(st, false);
      hideDropLine(st);
      addHighlight(st, collapsedCol, 'is-dnd-over');
      const colKey = collapsedCol.getAttribute('data-cu-col-key');
      st.dropTarget = {
        type: 'board-collapsed',
        targetColKey: colKey,
        beforeTaskId: null,
        afterTaskId: null,
        index: 0
      };

      if (st.expandColKey !== colKey) {
        clearCollapsedExpandTimer(st);
        st.expandColKey = colKey;
        st.expandTimer = setTimeout(() => {
          if (!state || !state.active || state.expandColKey !== colKey) return;
          const expandingKey = colKey;
          state.expandTimer = null;
          state.expandColKey = null;
          safeCall(callbacks.onAutoExpandCollapsedCol, expandingKey);
          // Re-sync after workspace re-render on next frame
          requestAnimationFrame(() => {
            if (!state || !state.active) return;
            state.sourcesCollapsed = false;
            applySourceDimming(state);
            updateDropTarget(state.lastX, state.lastY);
          });
        }, COLLAPSED_AUTO_EXPAND_MS);
      }
      return;
    }

    clearCollapsedExpandTimer(st);

    // 3. Check open droppable board column (direct hit or horizontal column band inside .cut-board)
    let colEl = elUnder && elUnder.closest('.cut-col[data-cu-col-droppable="1"]:not(.is-collapsed)');
    if (!colEl && rootEl) {
      const boardEl = rootEl.querySelector('.cut-board');
      if (boardEl) {
        const bRect = boardEl.getBoundingClientRect();
        if (clientX >= bRect.left && clientX <= bRect.right && clientY >= bRect.top && clientY <= bRect.bottom) {
          const cols = boardEl.querySelectorAll('.cut-col[data-cu-col-droppable="1"]:not(.is-collapsed)');
          for (let i = 0; i < cols.length; i++) {
            const cr = cols[i].getBoundingClientRect();
            if (clientX >= cr.left - 8 && clientX <= cr.right + 8) {
              colEl = cols[i];
              break;
            }
          }
        }
      }
    }

    if (!colEl) {
      removePlaceholder(st);
      setBoardSourcesCollapsed(st, false);
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }

    const colCardsEl = colEl.querySelector('.cut-col-cards[data-cu-dropzone]') || colEl.querySelector('.cut-col-cards');
    const targetColKey = colEl.getAttribute('data-cu-col-key') || (colCardsEl && colCardsEl.getAttribute('data-cu-dropzone')) || '';
    if (!colCardsEl || !targetColKey) {
      removePlaceholder(st);
      setBoardSourcesCollapsed(st, false);
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }

    addHighlight(st, colEl, 'is-dnd-over');

    const draggedSet = new Set(st.taskIds || [st.taskId]);
    const allCards = Array.from(colCardsEl.querySelectorAll('.cut-card[data-cu-dnd-task]'));
    const cards = allCards.filter((c) => !draggedSet.has(c.getAttribute('data-cu-dnd-task')));

    // Determine insertion index (with anti-jitter check if pointer is inside current placeholder)
    const ph = ensurePlaceholder(st);
    const oldParent = ph.parentNode;
    const oldBeforeRects = oldParent && oldParent !== colCardsEl ? captureCardTops(oldParent) : null;
    const newBeforeRects = captureCardTops(colCardsEl);

    // Collapse dragged source card(s) from layout so placeholder replaces them 1:1
    // without inflating column height and pushing lower cards below the cursor.
    if (!st.sourcesCollapsed) {
      if (st.sourceEl && colCardsEl.contains(st.sourceEl) && ph.parentNode !== colCardsEl) {
        colCardsEl.insertBefore(ph, st.sourceEl);
      }
      setBoardSourcesCollapsed(st, true);
    }

    let index = cards.length;
    let keepCurrentPos = false;

    if (ph.parentNode === colCardsEl && st.dropTarget && st.dropTarget.type === 'board' && st.dropTarget.targetColKey === targetColKey) {
      const phRect = ph.getBoundingClientRect();
      if (clientY >= phRect.top + 2 && clientY <= phRect.bottom - 2) {
        keepCurrentPos = true;
        index = Math.min(st.dropTarget.index, cards.length);
      }
    }

    if (!keepCurrentPos) {
      for (let i = 0; i < cards.length; i++) {
        const cr = cards[i].getBoundingClientRect();
        const midY = cr.top + cr.height * 0.5;
        if (clientY < midY) {
          index = i;
          break;
        }
      }
    }

    const insertBeforeEl = index < cards.length ? cards[index] : null;
    const beforeTaskId = insertBeforeEl ? insertBeforeEl.getAttribute('data-cu-dnd-task') : null;
    const afterTaskId = index > 0 ? cards[index - 1].getAttribute('data-cu-dnd-task') : null;

    // Move placeholder cleanly with FLIP animation when position changes
    const needsMove =
      oldParent !== colCardsEl ||
      (insertBeforeEl ? ph.nextElementSibling !== insertBeforeEl : ph.nextElementSibling !== null);

    if (needsMove) {
      // Restore previously hidden empty message if switching columns
      if (st.hiddenEmptyEl && (!colCardsEl.contains(st.hiddenEmptyEl))) {
        st.hiddenEmptyEl.style.display = '';
        st.hiddenEmptyEl = null;
      }

      // Hide .cut-col-empty while placeholder occupies an empty column
      const emptyEl = colCardsEl.querySelector('.cut-col-empty');
      if (emptyEl) {
        emptyEl.style.display = 'none';
        st.hiddenEmptyEl = emptyEl;
      }

      if (insertBeforeEl) {
        colCardsEl.insertBefore(ph, insertBeforeEl);
      } else {
        colCardsEl.appendChild(ph);
      }

      if (oldBeforeRects) animateCardFlip(oldParent, oldBeforeRects);
      animateCardFlip(colCardsEl, newBeforeRects);
    }

    // Position crisp horizontal drop line at the insertion edge of placeholder
    const phRect = ph.getBoundingClientRect();
    if (phRect.width > 0) {
      showHorizontalDropLine(st, phRect.left, phRect.top - 1, phRect.width);
    } else {
      hideDropLine(st);
    }

    st.dropTarget = {
      type: 'board',
      targetColKey,
      beforeTaskId,
      afterTaskId,
      index
    };
  }

  function updateBoardColTarget(st, clientX, clientY, elUnder) {
    const boardEl = rootEl && rootEl.querySelector('.cut-board');
    if (!boardEl) {
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }

    let targetCol = elUnder && elUnder.closest('.cut-col[data-cu-col-key]');
    if (!targetCol || targetCol === st.sourceEl) {
      // Fallback: find nearest sibling column horizontally within board bounds
      const bRect = boardEl.getBoundingClientRect();
      if (clientY >= bRect.top - 40 && clientY <= bRect.bottom + 40) {
        const cols = Array.from(boardEl.querySelectorAll('.cut-col[data-cu-col-key]')).filter((c) => c !== st.sourceEl);
        let best = null;
        let bestDist = Infinity;
        for (let i = 0; i < cols.length; i++) {
          const cr = cols[i].getBoundingClientRect();
          const cx = cr.left + cr.width / 2;
          const dist = Math.abs(clientX - cx);
          if (dist < bestDist) {
            bestDist = dist;
            best = cols[i];
          }
        }
        if (best && bestDist < 220) targetCol = best;
      }
    }

    if (!targetCol || targetCol === st.sourceEl) {
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }

    const toColKey = targetCol.getAttribute('data-cu-col-key');
    if (!toColKey || toColKey === st.fromColKey) {
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }

    const rect = targetCol.getBoundingClientRect();
    const position = clientX < rect.left + rect.width / 2 ? 'before' : 'after';
    addHighlight(st, targetCol, position === 'before' ? 'is-dnd-before' : 'is-dnd-after');
    const lineX = position === 'before' ? rect.left - 5 : rect.right + 3;
    showVerticalDropLine(st, lineX, rect.top, rect.height);

    st.dropTarget = {
      type: 'board-col',
      fromColKey: st.fromColKey,
      toColKey,
      position
    };
  }

  function updateListRowTarget(st, clientX, clientY, elUnder) {
    // 1. Check sidebar drop target first
    if (elUnder && elUnder.closest('.cut-sidebar')) {
      hideDropLine(st);
      st.dropTarget = resolveSidebarTaskDrop(st, elUnder);
      return;
    }

    // 2. Find droppable list group
    const groupEl = elUnder && elUnder.closest('.cut-list-group[data-cu-list-drop][data-cu-col-droppable="1"]');
    if (!groupEl) {
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }

    const targetGroupKey = groupEl.getAttribute('data-cu-list-drop');
    addHighlight(st, groupEl, 'is-dnd-over');

    const draggedSet = new Set(st.taskIds || [st.taskId]);
    const rows = Array.from(groupEl.querySelectorAll('.cut-list-row[data-cu-dnd-row]')).filter(
      (r) => !draggedSet.has(r.getAttribute('data-cu-dnd-row'))
    );

    let index = rows.length;
    for (let i = 0; i < rows.length; i++) {
      const rr = rows[i].getBoundingClientRect();
      if (clientY < rr.top + rr.height * 0.5) {
        index = i;
        break;
      }
    }

    const beforeTaskId = index < rows.length ? rows[index].getAttribute('data-cu-dnd-row') : null;
    const afterTaskId = index > 0 ? rows[index - 1].getAttribute('data-cu-dnd-row') : null;

    // Position crisp horizontal drop line across table width
    const wrapEl = groupEl.querySelector('.cut-list-table-wrap') || groupEl;
    const wrapRect = wrapEl.getBoundingClientRect();
    let lineTop;
    if (rows.length === 0) {
      const tbody = groupEl.querySelector('tbody');
      const tbRect = (tbody || wrapEl).getBoundingClientRect();
      lineTop = tbRect.top + tbRect.height / 2;
    } else if (index < rows.length) {
      lineTop = rows[index].getBoundingClientRect().top - 1;
    } else {
      lineTop = rows[rows.length - 1].getBoundingClientRect().bottom - 1;
    }

    showHorizontalDropLine(st, wrapRect.left + 2, lineTop, wrapRect.width - 4);

    st.dropTarget = {
      type: 'list-row',
      targetGroupKey,
      beforeTaskId,
      afterTaskId,
      index
    };
  }

  function updateSidebarListTarget(st, clientX, clientY, elUnder) {
    const item = elUnder && elUnder.closest('.cut-sb-item');
    if (!item || item === st.sourceEl) {
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }

    const rect = item.getBoundingClientRect();

    // Sibling list item -> reorder before/after
    if (item.classList.contains('is-list') && item.hasAttribute('data-cu-dnd-list')) {
      const targetListId = item.getAttribute('data-cu-dnd-list') || item.getAttribute('data-cu-open-list');
      if (!targetListId || targetListId === st.listId) {
        hideDropLine(st);
        st.dropTarget = null;
        return;
      }
      const position = clientY < rect.top + rect.height / 2 ? 'before' : 'after';
      addHighlight(st, item, position === 'before' ? 'is-dnd-before' : 'is-dnd-after');
      showHorizontalDropLine(st, rect.left + 4, position === 'before' ? rect.top - 1 : rect.bottom - 1, rect.width - 8);
      const toSpaceId = item.getAttribute('data-cu-space') || item.getAttribute('data-cu-space-id') || '';
      const rawFolder = item.getAttribute('data-cu-folder') || item.getAttribute('data-cu-folder-id') || '';
      st.dropTarget = {
        type: 'sb-list',
        listId: st.listId,
        fromSpaceId: st.fromSpaceId,
        fromFolderId: st.fromFolderId,
        toSpaceId,
        toFolderId: rawFolder || null,
        targetListId,
        position
      };
      return;
    }

    // Folder item -> move inside folder
    if (item.classList.contains('is-folder')) {
      const sc = parseScopeAttr(item);
      const toFolderId =
        item.getAttribute('data-cu-drop-folder') ||
        item.getAttribute('data-cu-dnd-folder-handle') ||
        item.getAttribute('data-cu-dnd-folder') ||
        sc.folderId ||
        null;
      const toSpaceId =
        item.getAttribute('data-cu-space') ||
        item.getAttribute('data-cu-space-id') ||
        sc.spaceId ||
        '';
      if (toFolderId) {
        hideDropLine(st);
        addHighlight(st, item, 'is-dnd-over-inside');
        st.dropTarget = {
          type: 'sb-list',
          listId: st.listId,
          fromSpaceId: st.fromSpaceId,
          fromFolderId: st.fromFolderId,
          toSpaceId,
          toFolderId,
          targetListId: null,
          position: 'inside'
        };
        return;
      }
    }

    // Space item -> move inside space root
    if (item.classList.contains('is-space')) {
      const sc = parseScopeAttr(item);
      const toSpaceId =
        item.getAttribute('data-cu-drop-space') ||
        item.getAttribute('data-cu-dnd-space-handle') ||
        item.getAttribute('data-cu-dnd-space') ||
        sc.spaceId ||
        '';
      if (toSpaceId) {
        hideDropLine(st);
        addHighlight(st, item, 'is-dnd-over-inside');
        st.dropTarget = {
          type: 'sb-list',
          listId: st.listId,
          fromSpaceId: st.fromSpaceId,
          fromFolderId: st.fromFolderId,
          toSpaceId,
          toFolderId: null,
          targetListId: null,
          position: 'inside'
        };
        return;
      }
    }

    hideDropLine(st);
    st.dropTarget = null;
  }

  function updateSidebarFolderTarget(st, clientX, clientY, elUnder) {
    const item = elUnder && elUnder.closest('.cut-sb-item.is-folder, .cut-sb-item.is-space');
    if (!item || item === st.sourceEl) {
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }

    const rect = item.getBoundingClientRect();
    const sc = parseScopeAttr(item);

    if (item.classList.contains('is-folder')) {
      const targetFolderId =
        item.getAttribute('data-cu-dnd-folder-handle') ||
        item.getAttribute('data-cu-dnd-folder') ||
        item.getAttribute('data-cu-drop-folder') ||
        sc.folderId ||
        '';
      const toSpaceId =
        item.getAttribute('data-cu-space') ||
        item.getAttribute('data-cu-space-id') ||
        sc.spaceId ||
        '';
      if (!targetFolderId || targetFolderId === st.folderId) {
        hideDropLine(st);
        st.dropTarget = null;
        return;
      }
      const position = clientY < rect.top + rect.height / 2 ? 'before' : 'after';
      addHighlight(st, item, position === 'before' ? 'is-dnd-before' : 'is-dnd-after');
      showHorizontalDropLine(st, rect.left + 4, position === 'before' ? rect.top - 1 : rect.bottom - 1, rect.width - 8);
      st.dropTarget = {
        type: 'sb-folder',
        folderId: st.folderId,
        fromSpaceId: st.fromSpaceId,
        toSpaceId,
        targetFolderId,
        position
      };
      return;
    }

    if (item.classList.contains('is-space')) {
      const toSpaceId =
        item.getAttribute('data-cu-drop-space') ||
        item.getAttribute('data-cu-dnd-space-handle') ||
        item.getAttribute('data-cu-dnd-space') ||
        sc.spaceId ||
        '';
      if (toSpaceId) {
        hideDropLine(st);
        addHighlight(st, item, 'is-dnd-over-inside');
        st.dropTarget = {
          type: 'sb-folder',
          folderId: st.folderId,
          fromSpaceId: st.fromSpaceId,
          toSpaceId,
          targetFolderId: null,
          position: 'inside'
        };
        return;
      }
    }

    hideDropLine(st);
    st.dropTarget = null;
  }

  function updateSidebarSpaceTarget(st, clientX, clientY, elUnder) {
    let targetSpace = elUnder && elUnder.closest('.cut-sb-item.is-space');
    if (!targetSpace && elUnder) {
      const block = elUnder.closest('.cut-sb-space-block');
      if (block) targetSpace = block.querySelector('.cut-sb-item.is-space');
    }
    if (!targetSpace || targetSpace === st.sourceEl) {
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }

    const sc = parseScopeAttr(targetSpace);
    const targetSpaceId =
      targetSpace.getAttribute('data-cu-dnd-space-handle') ||
      targetSpace.getAttribute('data-cu-dnd-space') ||
      targetSpace.getAttribute('data-cu-drop-space') ||
      sc.spaceId ||
      '';
    if (!targetSpaceId || targetSpaceId === st.spaceId) {
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }

    const blockEl = targetSpace.closest('.cut-sb-space-block') || targetSpace;
    const rect = blockEl.getBoundingClientRect();
    const position = clientY < rect.top + rect.height / 2 ? 'before' : 'after';
    addHighlight(st, targetSpace, position === 'before' ? 'is-dnd-before' : 'is-dnd-after');
    showHorizontalDropLine(st, rect.left + 4, position === 'before' ? rect.top - 1 : rect.bottom - 1, rect.width - 8);

    st.dropTarget = {
      type: 'sb-space',
      spaceId: st.spaceId,
      targetSpaceId,
      position
    };
  }

  function updateSidebarFavTarget(st, clientX, clientY, elUnder) {
    const targetFav = elUnder && elUnder.closest('.cut-sb-item.is-fav[data-cu-dnd-fav]');
    if (!targetFav || targetFav === st.sourceEl) {
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }
    const targetFavKey = targetFav.getAttribute('data-cu-dnd-fav');
    if (!targetFavKey || targetFavKey === st.favKey) {
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }
    const rect = targetFav.getBoundingClientRect();
    const position = clientY < rect.top + rect.height / 2 ? 'before' : 'after';
    addHighlight(st, targetFav, position === 'before' ? 'is-dnd-before' : 'is-dnd-after');
    showHorizontalDropLine(st, rect.left + 4, position === 'before' ? rect.top - 1 : rect.bottom - 1, rect.width - 8);

    st.dropTarget = {
      type: 'sb-fav',
      favKey: st.favKey,
      targetFavKey,
      position
    };
  }

  function updateViewTabTarget(st, clientX, clientY, elUnder) {
    let targetTab = elUnder && elUnder.closest('.cut-view-tab-wrap[data-cu-dnd-view]');
    if (!targetTab && rootEl) {
      const bar = rootEl.querySelector('.cut-views-bar');
      if (bar) {
        const bRect = bar.getBoundingClientRect();
        if (clientY >= bRect.top - 24 && clientY <= bRect.bottom + 24) {
          const tabs = Array.from(bar.querySelectorAll('.cut-view-tab-wrap[data-cu-dnd-view]')).filter((t) => t !== st.sourceEl);
          let best = null;
          let bestDist = Infinity;
          for (let i = 0; i < tabs.length; i++) {
            const tr = tabs[i].getBoundingClientRect();
            const dist = Math.abs(clientX - (tr.left + tr.width / 2));
            if (dist < bestDist) {
              bestDist = dist;
              best = tabs[i];
            }
          }
          if (best && bestDist < 140) targetTab = best;
        }
      }
    }

    if (!targetTab || targetTab === st.sourceEl) {
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }
    const targetViewId = targetTab.getAttribute('data-cu-dnd-view');
    if (!targetViewId || targetViewId === st.viewId) {
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }

    const rect = targetTab.getBoundingClientRect();
    const position = clientX < rect.left + rect.width / 2 ? 'before' : 'after';
    addHighlight(st, targetTab, position === 'before' ? 'is-dnd-before' : 'is-dnd-after');
    showVerticalDropLine(st, position === 'before' ? rect.left - 2 : rect.right + 1, rect.top + 3, rect.height - 6);

    st.dropTarget = {
      type: 'view-tab',
      viewId: st.viewId,
      targetViewId,
      position
    };
  }

  function updateCalPillTarget(st, clientX, clientY, elUnder) {
    hideDropLine(st);
    const dayCell = elUnder && elUnder.closest('[data-cu-cal-day]');
    if (dayCell) {
      addHighlight(st, dayCell, 'is-dnd-over');
      st.dropTarget = {
        type: 'cal-pill',
        taskId: st.taskId,
        targetDate: dayCell.getAttribute('data-cu-cal-day') || ''
      };
      return;
    }
    const unsched = elUnder && elUnder.closest('[data-cu-cal-unscheduled="1"], .cut-cal-unscheduled');
    if (unsched) {
      addHighlight(st, unsched, 'is-dnd-over');
      st.dropTarget = {
        type: 'cal-pill',
        taskId: st.taskId,
        targetDate: ''
      };
      return;
    }
    st.dropTarget = null;
  }

  function updateTimelineBar(st, clientX) {
    const bar = st.sourceEl;
    if (!bar || !bar.isConnected) return;

    const scrollDelta = st.scrollEl ? st.scrollEl.scrollLeft - st.origScrollLeft : 0;
    const totalDx = (clientX - st.startX) + scrollDelta;
    const rawDeltaDays = Math.round(totalDx / st.dayW);
    const spanDays = Math.max(0, diffDaysIso(st.origStart, st.origDue));

    let newStart = st.origStart;
    let newDue = st.origDue;

    if (st.mode === 'move') {
      newStart = addDaysIso(st.origStart, rawDeltaDays);
      newDue = addDaysIso(st.origDue, rawDeltaDays);
      bar.style.left = `${Math.max(0, st.origLeft + rawDeltaDays * st.dayW)}px`;
    } else if (st.mode === 'start') {
      const clamped = Math.min(rawDeltaDays, spanDays);
      newStart = addDaysIso(st.origStart, clamped);
      newDue = st.origDue;
      bar.style.left = `${Math.max(0, st.origLeft + clamped * st.dayW)}px`;
      bar.style.width = `${Math.max(st.dayW - 6, st.origWidth - clamped * st.dayW)}px`;
    } else if (st.mode === 'end') {
      const clamped = Math.max(rawDeltaDays, -spanDays);
      newStart = st.origStart;
      newDue = addDaysIso(st.origDue, clamped);
      bar.style.width = `${Math.max(st.dayW - 6, st.origWidth + clamped * st.dayW)}px`;
    }

    st.newStart = newStart;
    st.newDue = newDue;

    const tip = ensureTimelineTooltip(st);
    tip.textContent = `${newStart} → ${newDue}`;
    const bRect = bar.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();
    const left = Math.max(8, Math.min(window.innerWidth - tipRect.width - 8, bRect.left + bRect.width / 2 - tipRect.width / 2));
    const top = Math.max(8, bRect.top - tipRect.height - 8);
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
  }

  function updateWidgetTarget(st, clientX, clientY, elUnder) {
    const targetWidget = elUnder && elUnder.closest('.cut-widget[data-cu-dnd-widget]');
    if (!targetWidget || targetWidget === st.sourceEl) {
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }

    const targetWidgetId = targetWidget.getAttribute('data-cu-dnd-widget');
    if (!targetWidgetId || targetWidgetId === st.widgetId) {
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }

    const rect = targetWidget.getBoundingClientRect();
    const relX = (clientX - (rect.left + rect.width / 2)) / Math.max(1, rect.width);
    const relY = (clientY - (rect.top + rect.height / 2)) / Math.max(1, rect.height);
    let position = relX + relY < 0 ? 'before' : 'after';

    // When dragging onto an immediate neighbor (e.g. header-to-header onto the next widget),
    // avoid resolving to a no-op position so swapping adjacent widgets feels natural.
    const grid = targetWidget.closest('.cut-widgets-grid');
    if (grid) {
      const widgets = Array.from(grid.querySelectorAll('.cut-widget[data-cu-dnd-widget]'));
      const srcIdx = widgets.indexOf(st.sourceEl);
      const tgtIdx = widgets.indexOf(targetWidget);
      if (srcIdx >= 0 && tgtIdx === srcIdx + 1 && position === 'before' && relX >= -0.25) {
        position = 'after';
      } else if (srcIdx >= 0 && tgtIdx === srcIdx - 1 && position === 'after' && relX <= 0.25) {
        position = 'before';
      }
    }

    addHighlight(st, targetWidget, position === 'before' ? 'is-dnd-before' : 'is-dnd-after');

    // Determine whether grid is side-by-side or stacked for indicator orientation
    const isSideBySide = Math.abs(relX) > Math.abs(relY) && !targetWidget.classList.contains('is-wide');
    if (isSideBySide) {
      showVerticalDropLine(st, position === 'before' ? rect.left - 5 : rect.right + 3, rect.top + 4, rect.height - 8);
    } else {
      showHorizontalDropLine(st, rect.left + 4, position === 'before' ? rect.top - 4 : rect.bottom + 2, rect.width - 8);
    }

    st.dropTarget = {
      type: 'widget',
      widgetId: st.widgetId,
      targetWidgetId,
      position
    };
  }

  function updateModalSubTarget(st, clientX, clientY, elUnder) {
    const targetRow = elUnder && elUnder.closest('.cut-tm-sub-row[data-cu-dnd-sub]');
    if (!targetRow || targetRow === st.sourceEl) {
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }
    const toSubId = targetRow.getAttribute('data-cu-dnd-sub');
    if (!toSubId || toSubId === st.fromSubId) {
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }
    const rect = targetRow.getBoundingClientRect();
    const position = clientY < rect.top + rect.height / 2 ? 'before' : 'after';
    addHighlight(st, targetRow, position === 'before' ? 'is-dnd-before' : 'is-dnd-after');
    showHorizontalDropLine(st, rect.left, position === 'before' ? rect.top - 1 : rect.bottom - 1, rect.width);

    st.dropTarget = {
      type: 'modal-sub',
      taskId: st.taskId,
      fromSubId: st.fromSubId,
      toSubId,
      position
    };
  }

  function updateModalChkTarget(st, clientX, clientY, elUnder) {
    const targetRow = elUnder && elUnder.closest('[data-cu-dnd-chk]');
    if (!targetRow || targetRow === st.sourceEl) {
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }
    const toIdx = Number(targetRow.getAttribute('data-cu-dnd-chk'));
    if (!Number.isFinite(toIdx) || toIdx === st.fromIdx) {
      hideDropLine(st);
      st.dropTarget = null;
      return;
    }
    const rect = targetRow.getBoundingClientRect();
    const position = clientY < rect.top + rect.height / 2 ? 'before' : 'after';
    addHighlight(st, targetRow, position === 'before' ? 'is-dnd-before' : 'is-dnd-after');
    showHorizontalDropLine(st, rect.left, position === 'before' ? rect.top - 1 : rect.bottom - 1, rect.width);

    st.dropTarget = {
      type: 'modal-chk',
      taskId: st.taskId,
      fromIdx: st.fromIdx,
      toIdx,
      position
    };
  }

  function updateDropTarget(clientX, clientY) {
    const st = state;
    if (!st || !st.active) return;

    if (st.kind === 'tl-bar') {
      updateTimelineBar(st, clientX);
      return;
    }

    clearTargetHighlights(st);
    const elUnder = document.elementFromPoint(clientX, clientY);

    switch (st.kind) {
      case 'board-card':
        updateBoardCardTarget(st, clientX, clientY, elUnder);
        break;
      case 'board-col':
        updateBoardColTarget(st, clientX, clientY, elUnder);
        break;
      case 'list-row':
        updateListRowTarget(st, clientX, clientY, elUnder);
        break;
      case 'sb-list':
        updateSidebarListTarget(st, clientX, clientY, elUnder);
        break;
      case 'sb-folder':
        updateSidebarFolderTarget(st, clientX, clientY, elUnder);
        break;
      case 'sb-space':
        updateSidebarSpaceTarget(st, clientX, clientY, elUnder);
        break;
      case 'sb-fav':
        updateSidebarFavTarget(st, clientX, clientY, elUnder);
        break;
      case 'view-tab':
        updateViewTabTarget(st, clientX, clientY, elUnder);
        break;
      case 'cal-pill':
        updateCalPillTarget(st, clientX, clientY, elUnder);
        break;
      case 'widget':
        updateWidgetTarget(st, clientX, clientY, elUnder);
        break;
      case 'modal-sub':
        updateModalSubTarget(st, clientX, clientY, elUnder);
        break;
      case 'modal-chk':
        updateModalChkTarget(st, clientX, clientY, elUnder);
        break;
    }
  }

  // =========================================================================
  // Smooth rAF Edge Auto-Scrolling
  // =========================================================================

  function computeEdgeVelocity(pos, start, end, edgePx, maxSpeed, dtScale) {
    if (pos < start || pos > end) return 0;
    const distStart = pos - start;
    const distEnd = end - pos;
    if (distStart < edgePx) {
      const ratio = (edgePx - distStart) / edgePx;
      return -Math.ceil(ratio * ratio * maxSpeed * dtScale);
    }
    if (distEnd < edgePx) {
      const ratio = (edgePx - distEnd) / edgePx;
      return Math.ceil(ratio * ratio * maxSpeed * dtScale);
    }
    return 0;
  }

  function stepAutoScroll(now) {
    if (!state || !state.active) {
      rafId = 0;
      return;
    }

    const dt = lastRafTime ? Math.min(48, now - lastRafTime) : 16.67;
    lastRafTime = now;
    const dtScale = dt / 16.67;

    const x = state.lastX;
    const y = state.lastY;
    let scrolled = false;

    const tryScroll = (el, doX, doY, edgePx, maxSpeed) => {
      if (!el || !el.isConnected) return;
      const r = el.getBoundingClientRect();
      if (x < r.left - 12 || x > r.right + 12 || y < r.top - 12 || y > r.bottom + 12) return;
      if (doX && el.scrollWidth > el.clientWidth + 1) {
        const vx = computeEdgeVelocity(x, r.left, r.right, edgePx, maxSpeed, dtScale);
        if (vx) {
          const prev = el.scrollLeft;
          el.scrollLeft += vx;
          if (el.scrollLeft !== prev) scrolled = true;
        }
      }
      if (doY && el.scrollHeight > el.clientHeight + 1) {
        const vy = computeEdgeVelocity(y, r.top, r.bottom, edgePx, maxSpeed, dtScale);
        if (vy) {
          const prev = el.scrollTop;
          el.scrollTop += vy;
          if (el.scrollTop !== prev) scrolled = true;
        }
      }
    };

    const kind = state.kind;

    if (kind === 'board-card' || kind === 'board-col') {
      const board = rootEl && rootEl.querySelector('.cut-board');
      tryScroll(board, true, false, 72, 18);
      if (kind === 'board-card') {
        const elUnder = document.elementFromPoint(x, y);
        const colCards = elUnder && elUnder.closest('.cut-col-cards');
        tryScroll(colCards, false, true, 56, 15);
        const sbScroll = rootEl && rootEl.querySelector('.cut-sb-scroll');
        tryScroll(sbScroll, false, true, 48, 13);
      }
    } else if (kind === 'list-row' || kind === 'cal-pill' || kind === 'widget') {
      const content = rootEl && rootEl.querySelector('.cut-content');
      tryScroll(content, true, true, 58, 16);
      if (kind === 'list-row') {
        const sbScroll = rootEl && rootEl.querySelector('.cut-sb-scroll');
        tryScroll(sbScroll, false, true, 48, 13);
      }
      if (kind === 'cal-pill') {
        const unschedList = rootEl && rootEl.querySelector('.cut-cal-unscheduled-list');
        tryScroll(unschedList, false, true, 42, 12);
      }
    } else if (kind === 'sb-list' || kind === 'sb-folder' || kind === 'sb-space' || kind === 'sb-fav') {
      const sbScroll = rootEl && rootEl.querySelector('.cut-sb-scroll');
      tryScroll(sbScroll, false, true, 48, 13);
    } else if (kind === 'tl-bar') {
      tryScroll(state.scrollEl, true, false, 68, 18);
    } else if (kind === 'modal-sub' || kind === 'modal-chk') {
      const modalRoot = document.getElementById(MODAL_ROOT_ID);
      const modalPane = modalRoot && modalRoot.querySelector('.cut-tm-left');
      tryScroll(modalPane, false, true, 48, 13);
    }

    if (scrolled) {
      updateDropTarget(x, y);
    }

    rafId = requestAnimationFrame(stepAutoScroll);
  }

  function startAutoScrollLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    lastRafTime = 0;
    rafId = requestAnimationFrame(stepAutoScroll);
  }

  function stopAutoScrollLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastRafTime = 0;
  }

  // =========================================================================
  // Lifecycle: Activate, Commit, Cancel, Cleanup
  // =========================================================================

  function activateDrag(st, clientX, clientY) {
    st.active = true;
    st.lastX = clientX;
    st.lastY = clientY;
    st.highlightedEls = [];
    st.dropTarget = null;

    clearTextSelection();
    document.body.classList.add('cut-is-dragging');

    // Resolve multi-task selection for board-card & list-row
    if (st.kind === 'board-card' || st.kind === 'list-row') {
      const selected = getSelectedTaskIdsArray();
      if (selected.length > 1 && selected.includes(st.taskId)) {
        st.taskIds = selected;
      } else {
        st.taskIds = [st.taskId];
      }
      st.sourceHeight = st.sourceEl.getBoundingClientRect().height;
    }

    if (st.kind === 'tl-bar') {
      st.sourceEl.classList.add('is-tl-dragging');
    } else {
      createGhost(st);
      applySourceDimming(st);
    }

    updateDropTarget(clientX, clientY);
    startAutoScrollLoop();
  }

  function cleanupVisuals(st, wasCancelled) {
    stopAutoScrollLoop();
    clearCollapsedExpandTimer(st);
    clearTargetHighlights(st);
    clearSourceDimming(st);
    removePlaceholder(st);

    document.body.classList.remove('cut-is-dragging');

    if (st.ghostEl && st.ghostEl.parentNode) {
      st.ghostEl.parentNode.removeChild(st.ghostEl);
    }
    if (st.dropLineEl && st.dropLineEl.parentNode) {
      st.dropLineEl.parentNode.removeChild(st.dropLineEl);
    }
    if (st.tlTooltipEl && st.tlTooltipEl.parentNode) {
      st.tlTooltipEl.parentNode.removeChild(st.tlTooltipEl);
    }
    if (st.kind === 'tl-bar' && st.sourceEl) {
      st.sourceEl.classList.remove('is-tl-dragging');
      if (wasCancelled) {
        st.sourceEl.style.left = `${st.origLeft}px`;
        st.sourceEl.style.width = `${st.origWidth}px`;
      }
    }
  }

  function commitDrop(st) {
    if (st.kind === 'tl-bar') {
      if (st.newStart !== st.origStart || st.newDue !== st.origDue) {
        safeCall(callbacks.onTimelineUpdate, {
          taskId: st.taskId,
          startDate: st.newStart,
          dueDate: st.newDue
        });
      }
      return;
    }

    const tgt = st.dropTarget;
    if (!tgt) return;

    if (tgt.type === 'sidebar') {
      safeCall(callbacks.onDropTaskOnSidebar, {
        taskIds: st.taskIds || [st.taskId],
        targetType: tgt.targetType,
        listId: tgt.listId,
        folderId: tgt.folderId,
        spaceId: tgt.spaceId
      });
      return;
    }

    if (tgt.type === 'board' || tgt.type === 'board-collapsed') {
      const ids = st.taskIds || [st.taskId];
      // Skip true no-op (single card dropped back onto its exact same index in same column)
      if (
        tgt.type === 'board' &&
        ids.length === 1 &&
        tgt.targetColKey === st.sourceColKey &&
        st.origIndex >= 0 &&
        tgt.index === st.origIndex
      ) {
        return;
      }
      safeCall(callbacks.onDropTaskInBoard, {
        taskIds: ids,
        targetColKey: tgt.targetColKey,
        beforeTaskId: tgt.beforeTaskId,
        afterTaskId: tgt.afterTaskId,
        index: tgt.index
      });
      return;
    }

    if (tgt.type === 'board-col') {
      safeCall(callbacks.onReorderBoardCol, {
        fromColKey: tgt.fromColKey,
        toColKey: tgt.toColKey,
        position: tgt.position
      });
      return;
    }

    if (tgt.type === 'list-row') {
      const ids = st.taskIds || [st.taskId];
      if (
        ids.length === 1 &&
        tgt.targetGroupKey === st.sourceGroupKey &&
        st.origIndex >= 0 &&
        tgt.index === st.origIndex
      ) {
        return;
      }
      safeCall(callbacks.onDropTaskInList, {
        taskIds: ids,
        targetGroupKey: tgt.targetGroupKey,
        beforeTaskId: tgt.beforeTaskId,
        afterTaskId: tgt.afterTaskId,
        index: tgt.index
      });
      return;
    }

    if (tgt.type === 'sb-list') {
      safeCall(callbacks.onReorderSidebarList, {
        listId: tgt.listId,
        fromSpaceId: tgt.fromSpaceId,
        fromFolderId: tgt.fromFolderId,
        toSpaceId: tgt.toSpaceId,
        toFolderId: tgt.toFolderId,
        targetListId: tgt.targetListId,
        position: tgt.position
      });
      return;
    }

    if (tgt.type === 'sb-folder') {
      safeCall(callbacks.onReorderSidebarFolder, {
        folderId: tgt.folderId,
        fromSpaceId: tgt.fromSpaceId,
        toSpaceId: tgt.toSpaceId,
        targetFolderId: tgt.targetFolderId,
        position: tgt.position
      });
      return;
    }

    if (tgt.type === 'sb-space') {
      safeCall(callbacks.onReorderSidebarSpace, {
        spaceId: tgt.spaceId,
        targetSpaceId: tgt.targetSpaceId,
        position: tgt.position
      });
      return;
    }

    if (tgt.type === 'sb-fav') {
      safeCall(callbacks.onReorderFav, {
        favKey: tgt.favKey,
        targetFavKey: tgt.targetFavKey,
        position: tgt.position
      });
      return;
    }

    if (tgt.type === 'view-tab') {
      safeCall(callbacks.onReorderViewTab, {
        viewId: tgt.viewId,
        targetViewId: tgt.targetViewId,
        position: tgt.position
      });
      return;
    }

    if (tgt.type === 'cal-pill') {
      if (tgt.targetDate === st.sourceDate) return;
      safeCall(callbacks.onDropCalendarTask, {
        taskId: tgt.taskId,
        targetDate: tgt.targetDate
      });
      return;
    }

    if (tgt.type === 'widget') {
      safeCall(callbacks.onReorderWidget, {
        widgetId: tgt.widgetId,
        targetWidgetId: tgt.targetWidgetId,
        position: tgt.position
      });
      return;
    }

    if (tgt.type === 'modal-sub') {
      safeCall(callbacks.onReorderSubtask, {
        taskId: tgt.taskId,
        fromSubId: tgt.fromSubId,
        toSubId: tgt.toSubId,
        position: tgt.position
      });
      return;
    }

    if (tgt.type === 'modal-chk') {
      safeCall(callbacks.onReorderChecklist, {
        taskId: tgt.taskId,
        fromIdx: tgt.fromIdx,
        toIdx: tgt.toIdx,
        position: tgt.position
      });
    }
  }

  function finishDrag(cancelled) {
    const st = state;
    state = null;
    unbindActiveListeners();
    if (!st) return;

    const wasActive = Boolean(st.active);
    if (wasActive) {
      cleanupVisuals(st, cancelled);
      markDragFinished();
      if (!cancelled) {
        commitDrop(st);
      }
    }
  }

  // =========================================================================
  // Event Handlers
  // =========================================================================

  function onPointerDown(e) {
    // Secondary button while already dragging cancels cleanly
    if (state && state.active && e.button !== 0) {
      e.preventDefault();
      finishDrag(true);
      return;
    }

    // A brand-new pointerdown means the user is starting a fresh deliberate interaction;
    // clear post-drag click suppression so fast clicks on tabs/buttons are never swallowed.
    if (!state || !state.active) {
      lastDragEndAt = 0;
      suppressClick = false;
      if (suppressClickTimer) {
        clearTimeout(suppressClickTimer);
        suppressClickTimer = null;
      }
    }

    if (e.button !== 0) return;
    if (state) finishDrag(true);

    const target = e.target;
    if (!isInsideActiveRoots(target)) return;

    const cand = detectCandidate(target, e.pointerType);
    if (!cand) return;

    state = Object.assign(cand, {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      active: false,
      highlightedEls: [],
      dimmedEls: [],
      dropTarget: null
    });

    bindActiveListeners();
  }

  function onPointerMove(e) {
    if (!state || e.pointerId !== state.pointerId) return;

    state.lastX = e.clientX;
    state.lastY = e.clientY;

    if (!state.active) {
      const dx = e.clientX - state.startX;
      const dy = e.clientY - state.startY;
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
      activateDrag(state, e.clientX, e.clientY);
      return;
    }

    if (e.cancelable) e.preventDefault();
    positionGhost(state, e.clientX, e.clientY);
    updateDropTarget(e.clientX, e.clientY);
  }

  function onPointerUp(e) {
    if (!state || e.pointerId !== state.pointerId) return;
    finishDrag(false);
  }

  function onPointerCancel(e) {
    if (!state) return;
    if (e && typeof e.pointerId === 'number' && e.pointerId !== state.pointerId) return;
    finishDrag(true);
  }

  function onKeyDown(e) {
    if (!state || !state.active) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      finishDrag(true);
    }
  }

  function onContextMenu(e) {
    if (!state || !state.active) return;
    e.preventDefault();
    finishDrag(true);
  }

  function onWindowBlur() {
    if (!state) return;
    finishDrag(true);
  }

  function onDocumentClickCapture(e) {
    if (!suppressClick) return;
    suppressClick = false;
    if (suppressClickTimer) {
      clearTimeout(suppressClickTimer);
      suppressClickTimer = null;
    }
    e.preventDefault();
    e.stopPropagation();
  }

  function bindActiveListeners() {
    document.addEventListener('pointermove', onPointerMove, { passive: false });
    document.addEventListener('pointerup', onPointerUp, true);
    document.addEventListener('pointercancel', onPointerCancel, true);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('contextmenu', onContextMenu, true);
    window.addEventListener('blur', onWindowBlur);
  }

  function unbindActiveListeners() {
    document.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('pointerup', onPointerUp, true);
    document.removeEventListener('pointercancel', onPointerCancel, true);
    document.removeEventListener('keydown', onKeyDown, true);
    document.removeEventListener('contextmenu', onContextMenu, true);
    window.removeEventListener('blur', onWindowBlur);
  }

  // =========================================================================
  // Public API
  // =========================================================================

  function init(containerEl, cbs) {
    if (initialized) destroy();
    rootEl = containerEl || null;
    callbacks = cbs || {};
    initialized = true;
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('click', onDocumentClickCapture, true);
  }

  function destroy() {
    if (state) finishDrag(true);
    if (suppressClickTimer) {
      clearTimeout(suppressClickTimer);
      suppressClickTimer = null;
    }
    suppressClick = false;
    if (initialized) {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('click', onDocumentClickCapture, true);
      initialized = false;
    }
    rootEl = null;
    callbacks = {};
  }

  function isDragging() {
    return Boolean(state && state.active);
  }

  function wasRecentDrag() {
    return Date.now() - lastDragEndAt < RECENT_DRAG_WINDOW_MS;
  }

  window.LaconioTasksDnD = {
    init,
    destroy,
    isDragging,
    wasRecentDrag
  };
})();
