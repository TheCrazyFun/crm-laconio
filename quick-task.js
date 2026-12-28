/* ==========================================================================
   Hub Laconio — ClickUp-style Quick Task Creator Modal
   Exposes window.LaconioQuickTask = { open(opts), close(), isOpen() }
   ========================================================================== */

(function () {
  'use strict';

  const ROOT_ID = 'laconio-quick-task-root';
  const SUGGESTED_TAGS = ['ui', 'backend', 'urgent', 'bug', 'feature'];

  const I18N = {
    ru: {
      modalTitle: 'Новая задача',
      modalSub: 'Быстрое создание в любое пространство',
      closeLabel: 'Закрыть (Esc)',
      whereLabel: 'Куда:',
      serverLabel: 'Сервер / Проект',
      spaceLabel: 'Пространство',
      listLabel: 'Список / Доска',
      mcpAutoBadge: 'MCP-входящие',
      titlePlaceholder: 'Название задачи…',
      titleRequired: 'Введите название задачи',
      noTargetError: 'Не найдено подходящей доски для создания задачи',
      createFailed: 'Не удалось создать задачу. Попробуйте ещё раз.',
      descPlaceholder: 'Описание, контекст, ссылки или критерии готовности (необязательно)…',
      statusLabel: 'Статус',
      priorityLabel: 'Приоритет',
      assigneeLabel: 'Исполнитель',
      unassigned: 'Не назначен',
      assignMe: 'Назначить меня',
      assignedToMe: 'На мне',
      dueLabel: 'Срок',
      today: 'Сегодня',
      tomorrow: 'Завтра',
      plus7d: '+7 дней',
      clear: 'Очистить',
      sourceHuman: 'Команда',
      sourceMcp: 'ИИ / MCP',
      kbNone: 'База знаний: нет',
      tagsPlaceholder: 'Добавить метку (Enter или ,)…',
      tagsQuick: 'Быстрые:',
      openAfter: 'Открыть задачу после создания',
      shortcutHint: 'создать',
      cancel: 'Отмена',
      submit: 'Создать задачу',
      toastCreated: 'Задача {code} создана в «{list}»',
      toastOpenAction: 'Открыть →',
      statuses: {
        backlog: 'Бэклог',
        in_progress: 'В работе',
        ai_review: 'На проверке (ИИ)',
        done: 'Готово'
      },
      priorities: {
        critical: 'Критично',
        high: 'Высокий',
        medium: 'Средний',
        low: 'Низкий'
      }
    },
    uk: {
      modalTitle: 'Нове завдання',
      modalSub: 'Швидке створення у будь-який простір',
      closeLabel: 'Закрити (Esc)',
      whereLabel: 'Куди:',
      serverLabel: 'Сервер / Проєкт',
      spaceLabel: 'Простір',
      listLabel: 'Список / Дошка',
      mcpAutoBadge: 'MCP-вхідні',
      titlePlaceholder: 'Назва завдання…',
      titleRequired: 'Введіть назву завдання',
      noTargetError: 'Не знайдено відповідної дошки для створення завдання',
      createFailed: 'Не вдалося створити завдання. Спробуйте ще раз.',
      descPlaceholder: 'Опис, контекст, посилання або критерії готовності (необовʼязково)…',
      statusLabel: 'Статус',
      priorityLabel: 'Пріоритет',
      assigneeLabel: 'Виконавець',
      unassigned: 'Не призначено',
      assignMe: 'Призначити мені',
      assignedToMe: 'На мені',
      dueLabel: 'Термін',
      today: 'Сьогодні',
      tomorrow: 'Завтра',
      plus7d: '+7 днів',
      clear: 'Очистити',
      sourceHuman: 'Команда',
      sourceMcp: 'ШІ / MCP',
      kbNone: 'База знань: немає',
      tagsPlaceholder: 'Додати мітку (Enter або ,)…',
      tagsQuick: 'Швидкі:',
      openAfter: 'Відкрити завдання після створення',
      shortcutHint: 'створити',
      cancel: 'Скасувати',
      submit: 'Створити завдання',
      toastCreated: 'Завдання {code} створено у «{list}»',
      toastOpenAction: 'Відкрити →',
      statuses: {
        backlog: 'Беклог',
        in_progress: 'В роботі',
        ai_review: 'На перевірці (ШІ)',
        done: 'Готово'
      },
      priorities: {
        critical: 'Критично',
        high: 'Високий',
        medium: 'Середній',
        low: 'Низький'
      }
    },
    en: {
      modalTitle: 'New Task',
      modalSub: 'Quick create in any workspace list',
      closeLabel: 'Close (Esc)',
      whereLabel: 'In:',
      serverLabel: 'Server / Project',
      spaceLabel: 'Space',
      listLabel: 'List / Board',
      mcpAutoBadge: 'MCP Inbox',
      titlePlaceholder: 'Task name…',
      titleRequired: 'Please enter a task title',
      noTargetError: 'No task board available for creation',
      createFailed: 'Could not create task. Please try again.',
      descPlaceholder: 'Description, context, links, or acceptance criteria (optional)…',
      statusLabel: 'Status',
      priorityLabel: 'Priority',
      assigneeLabel: 'Assignee',
      unassigned: 'Unassigned',
      assignMe: 'Assign me',
      assignedToMe: 'Assigned to me',
      dueLabel: 'Due date',
      today: 'Today',
      tomorrow: 'Tomorrow',
      plus7d: '+7 days',
      clear: 'Clear',
      sourceHuman: 'Team',
      sourceMcp: 'AI / MCP',
      kbNone: 'Knowledge Base: none',
      tagsPlaceholder: 'Add tag (Enter or ,)…',
      tagsQuick: 'Quick:',
      openAfter: 'Open task after creation',
      shortcutHint: 'to create',
      cancel: 'Cancel',
      submit: 'Create Task',
      toastCreated: 'Task {code} created in "{list}"',
      toastOpenAction: 'Open →',
      statuses: {
        backlog: 'Backlog',
        in_progress: 'In Progress',
        ai_review: 'AI Review',
        done: 'Done'
      },
      priorities: {
        critical: 'Critical',
        high: 'High',
        medium: 'Medium',
        low: 'Low'
      }
    }
  };

  const DEFAULT_STATUS_LIST = [
    { id: 'backlog', color: '#87909e' },
    { id: 'in_progress', color: '#3b82f6' },
    { id: 'ai_review', color: '#f59e0b' },
    { id: 'done', color: '#22c55e' }
  ];

  const PRIORITY_ORDER = ['critical', 'high', 'medium', 'low'];

  const modalState = {
    open: false,
    submitting: false,
    lastOpenTs: 0,
    prevFocusEl: null,
    mouseDownOnBackdrop: false,
    lang: 'ru',
    ctx: null,
    tree: [],
    selectedServerId: '',
    selectedSpaceId: '',
    selectedBranchId: '',
    status: 'backlog',
    priority: 'medium',
    assigneeId: '',
    dueDate: '',
    source: 'human',
    sourceAutoSwitched: false,
    linkedKbId: '',
    tags: [],
    openAfterCreate: false
  };

  // =========================================================================
  // Utilities
  // =========================================================================

  function getLang() {
    const docLang = document.documentElement && document.documentElement.getAttribute('lang');
    if (docLang === 'ru' || docLang === 'uk' || docLang === 'en') return docLang;
    if (window.CRM_LOCALE && typeof window.CRM_LOCALE.resolveLanguage === 'function') {
      return window.CRM_LOCALE.resolveLanguage('system');
    }
    return 'ru';
  }

  function L() {
    return I18N[modalState.lang] || I18N.ru;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isMacPlatform() {
    try {
      const p = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
      return /mac|iphone|ipad/i.test(p);
    } catch (_) {
      return false;
    }
  }

  function formatLocalIsoDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getRelativeIsoDate(offsetDays) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + offsetDays);
    return formatLocalIsoDate(d);
  }

  function getInitials(name) {
    const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function getAppBridge() {
    return window.LaconioApp || null;
  }

  function readAppContext() {
    const app = getAppBridge();
    if (app && typeof app.getContext === 'function') {
      try {
        return app.getContext() || {};
      } catch (_) {
        return {};
      }
    }
    return {};
  }

  // =========================================================================
  // Target Hierarchy Builder (Servers -> Spaces -> Dev-Board Lists/Branches)
  // =========================================================================

  function collectDirectLists(space) {
    const out = [];
    const seen = new Set();
    const sources = [space && space.lists, space && space.directLists];
    for (let i = 0; i < sources.length; i++) {
      const arr = sources[i];
      if (!Array.isArray(arr)) continue;
      for (let j = 0; j < arr.length; j++) {
        const item = arr[j];
        if (!item || !item.id || seen.has(item.id)) continue;
        seen.add(item.id);
        out.push(item);
      }
    }
    return out;
  }

  function collectFolderLists(folder) {
    const out = [];
    const seen = new Set();
    const sources = [folder && folder.lists, folder && folder.branches];
    for (let i = 0; i < sources.length; i++) {
      const arr = sources[i];
      if (!Array.isArray(arr)) continue;
      for (let j = 0; j < arr.length; j++) {
        const item = arr[j];
        if (!item || !item.id || seen.has(item.id)) continue;
        seen.add(item.id);
        out.push(item);
      }
    }
    return out;
  }

  function buildTargetTree(servers) {
    const result = [];
    const list = Array.isArray(servers) ? servers : [];

    for (let si = 0; si < list.length; si++) {
      const srv = list[si];
      if (!srv || !srv.id) continue;

      const spacesOut = [];
      const rawSpaces = Array.isArray(srv.spaces) ? srv.spaces : [];

      for (let spi = 0; spi < rawSpaces.length; spi++) {
        const space = rawSpaces[spi];
        if (!space || !space.id) continue;

        const targets = [];
        const seenBranchIds = new Set();

        // 1. Direct folderless lists under Space
        const directLists = collectDirectLists(space);
        for (let di = 0; di < directLists.length; di++) {
          const br = directLists[di];
          if (br.type !== 'dev-board' || seenBranchIds.has(br.id)) continue;
          seenBranchIds.add(br.id);
          targets.push({
            serverId: srv.id,
            spaceId: space.id,
            folderId: null,
            folderName: '',
            branchId: br.id,
            branchName: br.name || br.id,
            displayLabel: br.name || br.id,
            isDirect: true,
            effectiveSpaceId: br.spaceFilter || space.id,
            filterTag: br.filterTag || null
          });
        }

        // 2. Folder lists under Space
        const folders = Array.isArray(space.folders) ? space.folders : [];
        for (let fi = 0; fi < folders.length; fi++) {
          const folder = folders[fi];
          if (!folder) continue;
          const folderLists = collectFolderLists(folder);
          for (let bi = 0; bi < folderLists.length; bi++) {
            const br = folderLists[bi];
            if (br.type !== 'dev-board' || seenBranchIds.has(br.id)) continue;
            seenBranchIds.add(br.id);
            const fName = folder.name ? String(folder.name).trim() : '';
            const bName = br.name || br.id;
            targets.push({
              serverId: srv.id,
              spaceId: space.id,
              folderId: folder.id || null,
              folderName: fName,
              branchId: br.id,
              branchName: bName,
              displayLabel: fName ? `${bName} (${fName})` : bName,
              isDirect: false,
              effectiveSpaceId: br.spaceFilter || space.id,
              filterTag: br.filterTag || null
            });
          }
        }

        if (targets.length > 0) {
          spacesOut.push({
            id: space.id,
            name: space.name || space.id,
            color: space.color || 'var(--cu-purple, #5f55ee)',
            targets: targets
          });
        }
      }

      if (spacesOut.length > 0) {
        const kbArticles = (srv.knowledgeBase && Array.isArray(srv.knowledgeBase.articles))
          ? srv.knowledgeBase.articles
          : [];
        result.push({
          id: srv.id,
          name: srv.shortName || srv.name || srv.id,
          fullName: srv.name || srv.shortName || srv.id,
          color: srv.color || 'var(--cu-purple, #5f55ee)',
          spaces: spacesOut,
          kbArticles: kbArticles
        });
      }
    }

    return result;
  }

  function findServerNode(serverId) {
    return modalState.tree.find((s) => s.id === serverId) || modalState.tree[0] || null;
  }

  function findSpaceNode(serverNode, spaceId) {
    if (!serverNode || !serverNode.spaces.length) return null;
    return serverNode.spaces.find((sp) => sp.id === spaceId) || serverNode.spaces[0] || null;
  }

  function findBranchTarget(spaceNode, branchId) {
    if (!spaceNode || !spaceNode.targets.length) return null;
    return spaceNode.targets.find((t) => t.branchId === branchId) || spaceNode.targets[0] || null;
  }

  function findTargetInServerByBranchId(serverNode, branchId) {
    if (!serverNode || !branchId) return null;
    for (let i = 0; i < serverNode.spaces.length; i++) {
      const sp = serverNode.spaces[i];
      const match = sp.targets.find((t) => t.branchId === branchId);
      if (match) return { server: serverNode, space: sp, target: match };
    }
    return null;
  }

  function resolveInitialTarget(ctx, opts) {
    const o = opts || {};
    if (!modalState.tree.length) return null;

    // 1. If explicit branchId passed, try matching in requested server or across all servers
    if (o.branchId) {
      if (o.serverId) {
        const srv = findServerNode(o.serverId);
        const exact = findTargetInServerByBranchId(srv, o.branchId);
        if (exact) return exact;
      }
      for (let i = 0; i < modalState.tree.length; i++) {
        const exact = findTargetInServerByBranchId(modalState.tree[i], o.branchId);
        if (exact) return exact;
      }
    }

    // 2. Choose server: explicit opts.serverId -> activeServerId -> first server
    const targetServer = findServerNode(o.serverId || ctx.activeServerId);
    if (!targetServer) return null;

    // 3. Explicit opts.spaceId
    if (o.spaceId) {
      const sp = targetServer.spaces.find((s) => s.id === o.spaceId);
      if (sp && sp.targets[0]) {
        return { server: targetServer, space: sp, target: sp.targets[0] };
      }
    }

    // 4. Smart auto-default: if user is currently on a dev-board branch (and not in a special view like Home/Chat/Server Status)
    const isInSpecialView = Boolean(ctx.specialView);
    if (!isInSpecialView && ctx.activeBranchId && targetServer.id === ctx.activeServerId) {
      const currentMatch = findTargetInServerByBranchId(targetServer, ctx.activeBranchId);
      if (currentMatch) return currentMatch;
    }

    // 5. Fallback: active server's first available dev-board Space & List
    const firstSpace = targetServer.spaces[0];
    const firstTarget = firstSpace ? firstSpace.targets[0] : null;
    return firstSpace && firstTarget
      ? { server: targetServer, space: firstSpace, target: firstTarget }
      : null;
  }

  function getSelectedTarget() {
    const srv = findServerNode(modalState.selectedServerId);
    const sp = findSpaceNode(srv, modalState.selectedSpaceId);
    const tgt = findBranchTarget(sp, modalState.selectedBranchId);
    return { server: srv, space: sp, target: tgt };
  }

  // =========================================================================
  // SVG Icons (inline, crisp, zero dependency)
  // =========================================================================

  function svgIcon(name, size) {
    const s = size || 14;
    const attrs = `width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
    switch (name) {
      case 'plus':
        return `<svg ${attrs}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;
      case 'close':
        return `<svg ${attrs}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
      case 'chevron-down':
        return `<svg ${attrs}><polyline points="6 9 12 15 18 9"/></svg>`;
      case 'chevron-right':
        return `<svg ${attrs}><polyline points="9 18 15 12 9 6"/></svg>`;
      case 'layers':
        return `<svg ${attrs}><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`;
      case 'list':
        return `<svg ${attrs}><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>`;
      case 'flag':
        return `<svg ${attrs}><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>`;
      case 'calendar':
        return `<svg ${attrs}><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
      case 'tag':
        return `<svg ${attrs}><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>`;
      case 'user':
        return `<svg ${attrs}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
      case 'sparkles':
        return `<svg ${attrs}><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z"/></svg>`;
      case 'book':
        return `<svg ${attrs}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`;
      case 'check':
        return `<svg ${attrs} stroke-width="2.8"><polyline points="20 6 9 17 4 12"/></svg>`;
      case 'alert':
        return `<svg ${attrs}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
      case 'zap':
        return `<svg ${attrs}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;
      case 'square-check':
        return `<svg ${attrs}><rect x="3" y="3" width="18" height="18" rx="3"/><path d="m9 12 2 2 4-4"/></svg>`;
      default:
        return '';
    }
  }

  // =========================================================================
  // Root Mounting & Rendering
  // =========================================================================

  function ensureRoot() {
    let root = document.getElementById(ROOT_ID);
    if (!root) {
      root = document.createElement('div');
      root.id = ROOT_ID;
      root.className = 'qt-overlay is-hidden';
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'true');
      root.setAttribute('aria-labelledby', 'qt-modal-heading');
      document.body.appendChild(root);
      bindRootEvents(root);
    }
    return root;
  }

  function getStatusOptions() {
    const dict = L();
    const ctxCols = modalState.ctx && Array.isArray(modalState.ctx.statusColumns)
      ? modalState.ctx.statusColumns
      : DEFAULT_STATUS_LIST;

    return ctxCols.map((c) => {
      const id = c.id;
      const localized = (dict.statuses && dict.statuses[id]) || c.title || id;
      return {
        id: id,
        title: localized,
        color: c.color || '#87909e'
      };
    });
  }

  function getHumanUsers() {
    const raw = (modalState.ctx && Array.isArray(modalState.ctx.users)) ? modalState.ctx.users : [];
    return raw.filter((u) => u && !u.isAI);
  }

  function formatUserName(user, allUsers) {
    if (!user) return '';
    const sameName = allUsers.filter((x) => x.name === user.name).length;
    if (sameName > 1 && user.username) {
      return `${user.name} · @${user.username}`;
    }
    return user.name || user.username || user.id;
  }

  function renderAssigneeAvatarHtml(user) {
    if (!user) {
      return `<span class="qt-user-avatar is-empty">${svgIcon('user', 11)}</span>`;
    }
    if (user.avatarUrl) {
      return `<span class="qt-user-avatar" style="background:${esc(user.color || 'var(--cu-purple, #5f55ee)')}"><img src="${esc(user.avatarUrl)}" alt="" /></span>`;
    }
    return `<span class="qt-user-avatar" style="background:${esc(user.color || 'var(--cu-purple, #5f55ee)')}">${esc(getInitials(user.name))}</span>`;
  }

  function renderModal() {
    const root = ensureRoot();
    const dict = L();
    const sel = getSelectedTarget();
    const srv = sel.server;
    const sp = sel.space;
    const tgt = sel.target;

    const statusOptions = getStatusOptions();
    const activeStatus = statusOptions.find((s) => s.id === modalState.status) || statusOptions[0];
    const humanUsers = getHumanUsers();
    const currentUser = (modalState.ctx && modalState.ctx.currentUser) || null;
    const activeUser = humanUsers.find((u) => u.id === modalState.assigneeId) || null;
    const isAssignedToMe = Boolean(currentUser && modalState.assigneeId === currentUser.id);

    const todayIso = getRelativeIsoDate(0);
    const tomorrowIso = getRelativeIsoDate(1);
    const plus7Iso = getRelativeIsoDate(7);

    const kbArticles = srv && Array.isArray(srv.kbArticles) ? srv.kbArticles : [];
    const modKey = isMacPlatform() ? '⌘' : 'Ctrl';

    const serverOptionsHtml = modalState.tree.map((s) => (
      `<option value="${esc(s.id)}" ${srv && s.id === srv.id ? 'selected' : ''}>${esc(s.name)}</option>`
    )).join('');

    const spaceOptionsHtml = srv ? srv.spaces.map((item) => (
      `<option value="${esc(item.id)}" ${sp && item.id === sp.id ? 'selected' : ''}>${esc(item.name)}</option>`
    )).join('') : '';

    const listOptionsHtml = sp ? sp.targets.map((item) => (
      `<option value="${esc(item.branchId)}" ${tgt && item.branchId === tgt.branchId ? 'selected' : ''}>${esc(item.displayLabel)}</option>`
    )).join('') : '';

    const statusOptionsHtml = statusOptions.map((st) => (
      `<option value="${esc(st.id)}" ${st.id === modalState.status ? 'selected' : ''}>${esc(st.title)}</option>`
    )).join('');

    const priorityOptionsHtml = PRIORITY_ORDER.map((pr) => (
      `<option value="${esc(pr)}" ${pr === modalState.priority ? 'selected' : ''}>${esc(dict.priorities[pr] || pr)}</option>`
    )).join('');

    const userOptionsHtml = [
      `<option value="" ${!modalState.assigneeId ? 'selected' : ''}>${esc(dict.unassigned)}</option>`
    ].concat(
      humanUsers.map((u) => (
        `<option value="${esc(u.id)}" ${u.id === modalState.assigneeId ? 'selected' : ''}>${esc(formatUserName(u, humanUsers))}</option>`
      ))
    ).join('');

    const kbPillHtml = `
      <div id="qt-kb-pill" class="qt-pill" title="${esc(dict.kbNone)}" style="${kbArticles.length > 0 ? '' : 'display:none'}">
        <span class="qt-crumb-icon">${svgIcon('book', 13)}</span>
        <select id="qt-kb-select" class="qt-pill-select" aria-label="${esc(dict.kbNone)}">
          <option value="" ${!modalState.linkedKbId ? 'selected' : ''}>${esc(dict.kbNone)}</option>
          ${kbArticles.map((a) => `<option value="${esc(a.id)}" ${a.id === modalState.linkedKbId ? 'selected' : ''}>${esc(a.title || a.id)}</option>`).join('')}
        </select>
        <span class="qt-pill-caret">${svgIcon('chevron-down', 12)}</span>
      </div>
    `;

    root.innerHTML = `
      <div class="qt-modal">
        <form id="qt-form" class="qt-form" novalidate>
          <!-- Header -->
          <div class="qt-header">
            <div class="qt-header-left">
              <span class="qt-header-badge">${svgIcon('square-check', 15)}</span>
              <h2 id="qt-modal-heading" class="qt-header-title">${esc(dict.modalTitle)}</h2>
              <span class="qt-header-sub">${esc(dict.modalSub)}</span>
            </div>
            <button type="button" class="qt-close-btn" data-qt-close="1" aria-label="${esc(dict.closeLabel)}" title="${esc(dict.closeLabel)}">
              ${svgIcon('close', 16)}
            </button>
          </div>

          <!-- Top Cascading Location Breadcrumb Bar -->
          <div class="qt-location-bar">
            <span class="qt-location-prefix">
              ${svgIcon('layers', 13)}
              <span>${esc(dict.whereLabel)}</span>
            </span>

            <label class="qt-crumb-pill" title="${esc(dict.serverLabel)}">
              <span id="qt-server-dot" class="qt-crumb-dot" style="background:${esc(srv ? srv.color : 'var(--cu-purple, #5f55ee)')}"></span>
              <select id="qt-server-select" class="qt-crumb-select" aria-label="${esc(dict.serverLabel)}">
                ${serverOptionsHtml}
              </select>
              <span class="qt-crumb-caret">${svgIcon('chevron-down', 11)}</span>
            </label>

            <span class="qt-crumb-sep">${svgIcon('chevron-right', 13)}</span>

            <label class="qt-crumb-pill" title="${esc(dict.spaceLabel)}">
              <span id="qt-space-dot" class="qt-crumb-dot" style="background:${esc(sp ? sp.color : 'var(--cu-purple, #5f55ee)')}"></span>
              <select id="qt-space-select" class="qt-crumb-select" aria-label="${esc(dict.spaceLabel)}">
                ${spaceOptionsHtml}
              </select>
              <span class="qt-crumb-caret">${svgIcon('chevron-down', 11)}</span>
            </label>

            <span class="qt-crumb-sep">${svgIcon('chevron-right', 13)}</span>

            <label class="qt-crumb-pill" title="${esc(dict.listLabel)}">
              <span class="qt-crumb-icon">${svgIcon('list', 12)}</span>
              <select id="qt-list-select" class="qt-crumb-select" aria-label="${esc(dict.listLabel)}">
                ${listOptionsHtml}
              </select>
              <span class="qt-crumb-caret">${svgIcon('chevron-down', 11)}</span>
            </label>

            <span id="qt-mcp-hint" class="qt-mcp-hint-badge" style="${tgt && tgt.filterTag === 'mcp' ? '' : 'display:none'}">
              ${svgIcon('sparkles', 11)}
              <span>${esc(dict.mcpAutoBadge)}</span>
            </span>
          </div>

          <!-- Body -->
          <div class="qt-body">
            <!-- Title -->
            <div class="qt-title-wrap">
              <input
                id="qt-title"
                class="qt-title-input"
                type="text"
                maxlength="240"
                autocomplete="off"
                placeholder="${esc(dict.titlePlaceholder)}"
                aria-label="${esc(dict.titlePlaceholder)}"
                required
              />
              <div id="qt-error" class="qt-error-msg" role="alert">
                ${svgIcon('alert', 13)}
                <span id="qt-error-text"></span>
              </div>
            </div>

            <!-- Description -->
            <div class="qt-desc-wrap">
              <textarea
                id="qt-description"
                class="qt-desc-textarea"
                rows="3"
                placeholder="${esc(dict.descPlaceholder)}"
                aria-label="${esc(dict.descPlaceholder)}"
              ></textarea>
            </div>

            <!-- ClickUp-style Action Pills Bar -->
            <div class="qt-section-block">
              <div class="qt-pills-bar">
                <!-- Status -->
                <label class="qt-pill" title="${esc(dict.statusLabel)}">
                  <span id="qt-status-dot" class="qt-status-dot" style="background:${esc(activeStatus ? activeStatus.color : '#87909e')}"></span>
                  <select id="qt-status-select" class="qt-pill-select" aria-label="${esc(dict.statusLabel)}">
                    ${statusOptionsHtml}
                  </select>
                  <span class="qt-pill-caret">${svgIcon('chevron-down', 12)}</span>
                </label>

                <!-- Priority -->
                <label id="qt-priority-pill" class="qt-pill is-priority-${esc(modalState.priority)}" title="${esc(dict.priorityLabel)}">
                  <span class="qt-priority-icon">${svgIcon('flag', 13)}</span>
                  <select id="qt-priority-select" class="qt-pill-select" aria-label="${esc(dict.priorityLabel)}">
                    ${priorityOptionsHtml}
                  </select>
                  <span class="qt-pill-caret">${svgIcon('chevron-down', 12)}</span>
                </label>

                <!-- Assignee + Quick Assign Me -->
                <div class="qt-assignee-group">
                  <label class="qt-pill" title="${esc(dict.assigneeLabel)}">
                    <span id="qt-assignee-avatar-slot">${renderAssigneeAvatarHtml(activeUser)}</span>
                    <select id="qt-assignee-select" class="qt-pill-select" aria-label="${esc(dict.assigneeLabel)}">
                      ${userOptionsHtml}
                    </select>
                    <span class="qt-pill-caret">${svgIcon('chevron-down', 12)}</span>
                  </label>
                  ${currentUser ? `
                    <button
                      type="button"
                      id="qt-assign-me-btn"
                      class="qt-assign-me-btn ${isAssignedToMe ? 'is-active' : ''}"
                      data-qt-assign-me="1"
                      title="${esc(dict.assignMe)}"
                    >${esc(isAssignedToMe ? dict.assignedToMe : dict.assignMe)}</button>
                  ` : ''}
                </div>

                <!-- Source Segmented Toggle -->
                <div class="qt-source-toggle" role="group" aria-label="${esc(dict.sourceHuman)} / ${esc(dict.sourceMcp)}">
                  <button
                    type="button"
                    class="qt-source-opt ${modalState.source === 'human' ? 'is-active' : ''}"
                    data-source="human"
                    aria-pressed="${modalState.source === 'human' ? 'true' : 'false'}"
                  >
                    ${svgIcon('user', 12)}
                    <span>${esc(dict.sourceHuman)}</span>
                  </button>
                  <button
                    type="button"
                    class="qt-source-opt ${modalState.source === 'mcp' ? 'is-active' : ''}"
                    data-source="mcp"
                    aria-pressed="${modalState.source === 'mcp' ? 'true' : 'false'}"
                  >
                    ${svgIcon('sparkles', 12)}
                    <span>${esc(dict.sourceMcp)}</span>
                  </button>
                </div>

                ${kbPillHtml}
              </div>

              <!-- Due Date Pill + Quick Date Chips -->
              <div class="qt-due-row">
                <label id="qt-date-pill" class="qt-pill qt-pill-date ${modalState.dueDate ? 'has-value' : ''}" title="${esc(dict.dueLabel)}">
                  <span class="qt-date-icon">${svgIcon('calendar', 13)}</span>
                  <span class="qt-pill-label">${esc(dict.dueLabel)}:</span>
                  <input
                    id="qt-due-date"
                    class="qt-date-input"
                    type="date"
                    value="${esc(modalState.dueDate)}"
                    aria-label="${esc(dict.dueLabel)}"
                  />
                </label>

                <div class="qt-quick-chips">
                  <button type="button" class="qt-chip-btn ${modalState.dueDate === todayIso ? 'is-active' : ''}" data-qt-date-offset="0">${esc(dict.today)}</button>
                  <button type="button" class="qt-chip-btn ${modalState.dueDate === tomorrowIso ? 'is-active' : ''}" data-qt-date-offset="1">${esc(dict.tomorrow)}</button>
                  <button type="button" class="qt-chip-btn ${modalState.dueDate === plus7Iso ? 'is-active' : ''}" data-qt-date-offset="7">${esc(dict.plus7d)}</button>
                  <button type="button" id="qt-clear-date-btn" class="qt-chip-btn is-clear" data-qt-date-clear="1" style="${modalState.dueDate ? '' : 'display:none'}">${esc(dict.clear)}</button>
                </div>
              </div>
            </div>

            <!-- Tags / Labels Interactive Chip Input -->
            <div class="qt-tags-box">
              <div id="qt-tags-wrap" class="qt-tags-input-wrap">
                <span class="qt-tags-leading-icon">${svgIcon('tag', 13)}</span>
                <span id="qt-tags-pills" style="display:contents"></span>
                <input
                  id="qt-tag-input"
                  class="qt-tag-text-input"
                  type="text"
                  maxlength="40"
                  autocomplete="off"
                  placeholder="${esc(dict.tagsPlaceholder)}"
                  aria-label="${esc(dict.tagsPlaceholder)}"
                />
              </div>
              <div id="qt-tag-suggestions" class="qt-tag-suggestions"></div>
            </div>
          </div>

          <!-- Footer Bar -->
          <div class="qt-footer">
            <div class="qt-footer-left">
              <label class="qt-checkbox-label">
                <input id="qt-open-after" class="qt-checkbox-native" type="checkbox" ${modalState.openAfterCreate ? 'checked' : ''} />
                <span class="qt-checkbox-box">${svgIcon('check', 11)}</span>
                <span>${esc(dict.openAfter)}</span>
              </label>
              <span class="qt-kbd-hint">
                <kbd>${esc(modKey)}</kbd>+<kbd>Enter</kbd> — ${esc(dict.shortcutHint)}
              </span>
            </div>

            <div class="qt-footer-actions">
              <button type="button" class="qt-btn qt-btn-ghost" data-qt-close="1">${esc(dict.cancel)}</button>
              <button type="submit" id="qt-submit-btn" class="qt-btn qt-btn-primary">
                ${svgIcon('plus', 14)}
                <span>${esc(dict.submit)}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    `;

    renderTagsUI();
  }

  // =========================================================================
  // Partial Reactive Updates (keeps input focus & text intact)
  // =========================================================================

  function refreshLocationDropdowns(changedLevel) {
    const root = document.getElementById(ROOT_ID);
    if (!root) return;

    const srv = findServerNode(modalState.selectedServerId);
    if (!srv) return;
    modalState.selectedServerId = srv.id;

    let sp = findSpaceNode(srv, modalState.selectedSpaceId);
    if (changedLevel === 'server' || !sp) {
      sp = srv.spaces[0] || null;
      modalState.selectedSpaceId = sp ? sp.id : '';
    }

    let tgt = findBranchTarget(sp, modalState.selectedBranchId);
    if (changedLevel === 'server' || changedLevel === 'space' || !tgt) {
      tgt = sp && sp.targets[0] ? sp.targets[0] : null;
      modalState.selectedBranchId = tgt ? tgt.branchId : '';
    }

    const serverDot = root.querySelector('#qt-server-dot');
    const spaceDot = root.querySelector('#qt-space-dot');
    const spaceSel = root.querySelector('#qt-space-select');
    const listSel = root.querySelector('#qt-list-select');
    const mcpHint = root.querySelector('#qt-mcp-hint');

    if (serverDot) serverDot.style.background = srv.color || 'var(--cu-purple, #5f55ee)';
    if (spaceDot) spaceDot.style.background = (sp && sp.color) || 'var(--cu-purple, #5f55ee)';

    if (changedLevel === 'server' && spaceSel) {
      spaceSel.innerHTML = srv.spaces.map((item) => (
        `<option value="${esc(item.id)}" ${sp && item.id === sp.id ? 'selected' : ''}>${esc(item.name)}</option>`
      )).join('');
    }

    if ((changedLevel === 'server' || changedLevel === 'space') && listSel) {
      listSel.innerHTML = sp ? sp.targets.map((item) => (
        `<option value="${esc(item.branchId)}" ${tgt && item.branchId === tgt.branchId ? 'selected' : ''}>${esc(item.displayLabel)}</option>`
      )).join('') : '';
    }

    // Refresh optional KB dropdown when server changes
    if (changedLevel === 'server') {
      const kbPill = root.querySelector('#qt-kb-pill');
      const kbSel = root.querySelector('#qt-kb-select');
      const kbArticles = Array.isArray(srv.kbArticles) ? srv.kbArticles : [];
      modalState.linkedKbId = '';
      if (kbPill) {
        kbPill.style.display = kbArticles.length > 0 ? '' : 'none';
      }
      if (kbSel) {
        const dict = L();
        kbSel.innerHTML = `<option value="" selected>${esc(dict.kbNone)}</option>` +
          kbArticles.map((a) => `<option value="${esc(a.id)}">${esc(a.title || a.id)}</option>`).join('');
      }
    }

    // Sync MCP target hint & smart source auto-toggle
    const isMcpTarget = Boolean(tgt && tgt.filterTag === 'mcp');
    if (mcpHint) {
      mcpHint.style.display = isMcpTarget ? '' : 'none';
    }
    if (isMcpTarget && modalState.source !== 'mcp') {
      modalState.source = 'mcp';
      modalState.sourceAutoSwitched = true;
      syncSourceToggleUI();
    } else if (!isMcpTarget && modalState.sourceAutoSwitched) {
      modalState.source = 'human';
      modalState.sourceAutoSwitched = false;
      syncSourceToggleUI();
    }
  }

  function syncStatusUI() {
    const root = document.getElementById(ROOT_ID);
    if (!root) return;
    const dot = root.querySelector('#qt-status-dot');
    const st = getStatusOptions().find((s) => s.id === modalState.status);
    if (dot && st) dot.style.background = st.color;
  }

  function syncPriorityUI() {
    const root = document.getElementById(ROOT_ID);
    if (!root) return;
    const pill = root.querySelector('#qt-priority-pill');
    if (!pill) return;
    PRIORITY_ORDER.forEach((p) => pill.classList.remove(`is-priority-${p}`));
    pill.classList.add(`is-priority-${modalState.priority}`);
  }

  function syncAssigneeUI() {
    const root = document.getElementById(ROOT_ID);
    if (!root) return;
    const dict = L();
    const humanUsers = getHumanUsers();
    const activeUser = humanUsers.find((u) => u.id === modalState.assigneeId) || null;
    const currentUser = (modalState.ctx && modalState.ctx.currentUser) || null;
    const isMe = Boolean(currentUser && modalState.assigneeId === currentUser.id);

    const avatarSlot = root.querySelector('#qt-assignee-avatar-slot');
    if (avatarSlot) avatarSlot.innerHTML = renderAssigneeAvatarHtml(activeUser);

    const sel = root.querySelector('#qt-assignee-select');
    if (sel && sel.value !== modalState.assigneeId) sel.value = modalState.assigneeId;

    const btn = root.querySelector('#qt-assign-me-btn');
    if (btn) {
      btn.classList.toggle('is-active', isMe);
      btn.textContent = isMe ? dict.assignedToMe : dict.assignMe;
    }
  }

  function syncSourceToggleUI() {
    const root = document.getElementById(ROOT_ID);
    if (!root) return;
    root.querySelectorAll('.qt-source-opt').forEach((btn) => {
      const active = btn.getAttribute('data-source') === modalState.source;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function syncDueDateUI() {
    const root = document.getElementById(ROOT_ID);
    if (!root) return;
    const input = root.querySelector('#qt-due-date');
    const pill = root.querySelector('#qt-date-pill');
    const clearBtn = root.querySelector('#qt-clear-date-btn');

    if (input && input.value !== modalState.dueDate) {
      input.value = modalState.dueDate;
    }
    if (pill) pill.classList.toggle('has-value', Boolean(modalState.dueDate));
    if (clearBtn) clearBtn.style.display = modalState.dueDate ? '' : 'none';

    const todayIso = getRelativeIsoDate(0);
    const tomorrowIso = getRelativeIsoDate(1);
    const plus7Iso = getRelativeIsoDate(7);
    const map = { '0': todayIso, '1': tomorrowIso, '7': plus7Iso };

    root.querySelectorAll('[data-qt-date-offset]').forEach((chip) => {
      const off = chip.getAttribute('data-qt-date-offset');
      chip.classList.toggle('is-active', Boolean(modalState.dueDate) && modalState.dueDate === map[off]);
    });
  }

  function normalizeTag(raw) {
    return String(raw || '')
      .trim()
      .replace(/^#+/, '')
      .replace(/,/g, '')
      .replace(/\s+/g, '-')
      .slice(0, 32);
  }

  function addTag(raw) {
    const clean = normalizeTag(raw);
    if (!clean) return false;
    const lower = clean.toLowerCase();
    if (modalState.tags.some((t) => t.toLowerCase() === lower)) return false;
    if (modalState.tags.length >= 12) return false;
    modalState.tags.push(clean);
    renderTagsUI();
    return true;
  }

  function removeTag(tagText) {
    const lower = String(tagText || '').toLowerCase();
    const next = modalState.tags.filter((t) => t.toLowerCase() !== lower);
    if (next.length !== modalState.tags.length) {
      modalState.tags = next;
      renderTagsUI();
    }
  }

  function toggleSuggestedTag(tag) {
    const lower = String(tag).toLowerCase();
    if (modalState.tags.some((t) => t.toLowerCase() === lower)) {
      removeTag(tag);
    } else {
      addTag(tag);
    }
  }

  function renderTagsUI() {
    const root = document.getElementById(ROOT_ID);
    if (!root) return;
    const dict = L();
    const pillsSlot = root.querySelector('#qt-tags-pills');
    const suggSlot = root.querySelector('#qt-tag-suggestions');

    if (pillsSlot) {
      pillsSlot.innerHTML = modalState.tags.map((tag) => `
        <span class="qt-tag-pill">
          <span class="qt-tag-pill-text">#${esc(tag)}</span>
          <button type="button" class="qt-tag-remove" data-qt-remove-tag="${esc(tag)}" aria-label="${esc(tag)}">
            ${svgIcon('close', 10)}
          </button>
        </span>
      `).join('');
    }

    if (suggSlot) {
      const chipsHtml = SUGGESTED_TAGS.map((tag) => {
        const selected = modalState.tags.some((t) => t.toLowerCase() === tag.toLowerCase());
        return `
          <button type="button" class="qt-tag-sugg-chip ${selected ? 'is-selected' : ''}" data-qt-suggest-tag="${esc(tag)}">
            #${esc(tag)}
          </button>
        `;
      }).join('');
      suggSlot.innerHTML = `<span class="qt-tag-sugg-label">${esc(dict.tagsQuick)}</span>${chipsHtml}`;
    }
  }

  function showInlineError(msg) {
    const root = document.getElementById(ROOT_ID);
    if (!root) return;
    const errBox = root.querySelector('#qt-error');
    const errText = root.querySelector('#qt-error-text');
    const titleInput = root.querySelector('#qt-title');
    if (errText) errText.textContent = msg;
    if (errBox) errBox.classList.add('is-visible');
    if (titleInput) {
      titleInput.classList.remove('is-invalid');
      // Force reflow so shake animation replays on repeated invalid submits
      void titleInput.offsetWidth;
      titleInput.classList.add('is-invalid');
      titleInput.focus();
    }
  }

  function clearInlineError() {
    const root = document.getElementById(ROOT_ID);
    if (!root) return;
    const errBox = root.querySelector('#qt-error');
    const titleInput = root.querySelector('#qt-title');
    if (errBox) errBox.classList.remove('is-visible');
    if (titleInput) titleInput.classList.remove('is-invalid');
  }

  function autoResizeTextarea(el) {
    if (!el) return;
    el.style.height = 'auto';
    const next = Math.min(220, Math.max(82, el.scrollHeight));
    el.style.height = next + 'px';
  }

  // =========================================================================
  // Submit Flow
  // =========================================================================

  function handleSubmit() {
    if (!modalState.open || modalState.submitting) return;
    const root = document.getElementById(ROOT_ID);
    if (!root) return;

    const dict = L();
    const titleEl = root.querySelector('#qt-title');
    const descEl = root.querySelector('#qt-description');
    const tagInput = root.querySelector('#qt-tag-input');

    // Commit any typed but unsubmitted tag text cleanly
    if (tagInput && tagInput.value.trim()) {
      tagInput.value.split(',').forEach((part) => addTag(part));
      tagInput.value = '';
    }

    const title = titleEl ? titleEl.value.trim() : '';
    if (!title) {
      showInlineError(dict.titleRequired);
      return;
    }

    const sel = getSelectedTarget();
    if (!sel.server || !sel.target) {
      showInlineError(dict.noTargetError);
      return;
    }

    const app = getAppBridge();
    if (!app || typeof app.createQuickTask !== 'function') {
      showInlineError(dict.createFailed);
      return;
    }

    const description = descEl ? descEl.value.trim() : '';
    const payload = {
      serverId: sel.server.id,
      spaceId: sel.target.effectiveSpaceId,
      branchId: sel.target.branchId,
      listId: sel.target.branchId,
      title: title,
      description: description,
      status: modalState.status,
      priority: modalState.priority,
      assigneeId: modalState.assigneeId || '',
      dueDate: modalState.dueDate || '',
      tags: modalState.tags.slice(),
      source: modalState.source,
      linkedKbId: modalState.linkedKbId || ''
    };

    modalState.submitting = true;
    const submitBtn = root.querySelector('#qt-submit-btn');
    if (submitBtn) submitBtn.disabled = true;

    let res = null;
    try {
      res = app.createQuickTask(payload);
    } catch (err) {
      console.error('[LaconioQuickTask] createQuickTask failed:', err);
      modalState.submitting = false;
      if (submitBtn) submitBtn.disabled = false;
      showInlineError(dict.createFailed);
      return;
    }

    modalState.submitting = false;
    if (!res || !res.ok || !res.task) {
      if (submitBtn) submitBtn.disabled = false;
      showInlineError((res && res.error) || dict.createFailed);
      return;
    }

    const createdServerId = res.serverId || payload.serverId;
    const createdTask = res.task;
    const listLabel = sel.target.branchName || sel.target.displayLabel || '';
    const shouldOpenAfter = Boolean(modalState.openAfterCreate);
    const toastMsg = dict.toastCreated
      .replace('{code}', createdTask.code || createdTask.id || '')
      .replace('{list}', listLabel);

    close({ restoreFocus: !shouldOpenAfter });

    if (shouldOpenAfter && typeof app.navigateToTask === 'function') {
      app.navigateToTask(createdServerId, createdTask.id);
      if (typeof app.showToast === 'function') {
        app.showToast(toastMsg, 'success');
      }
    } else if (typeof app.showToast === 'function') {
      app.showToast(
        toastMsg,
        'success',
        dict.toastOpenAction,
        function () {
          if (typeof app.navigateToTask === 'function') {
            app.navigateToTask(createdServerId, createdTask.id);
          }
        }
      );
    }
  }

  // =========================================================================
  // Event Binding
  // =========================================================================

  function bindRootEvents(root) {
    // Backdrop click-outside close (using mousedown + click to avoid drag-out misfires)
    root.addEventListener('mousedown', function (e) {
      modalState.mouseDownOnBackdrop = (e.target === root);
    });

    root.addEventListener('click', function (e) {
      if (e.target === root && modalState.mouseDownOnBackdrop) {
        modalState.mouseDownOnBackdrop = false;
        close();
        return;
      }
      modalState.mouseDownOnBackdrop = false;

      const closeBtn = e.target.closest('[data-qt-close]');
      if (closeBtn) {
        e.preventDefault();
        close();
        return;
      }

      const assignMeBtn = e.target.closest('[data-qt-assign-me]');
      if (assignMeBtn) {
        e.preventDefault();
        const currentUser = modalState.ctx && modalState.ctx.currentUser;
        if (currentUser && currentUser.id) {
          modalState.assigneeId = modalState.assigneeId === currentUser.id ? '' : currentUser.id;
          syncAssigneeUI();
        }
        return;
      }

      const sourceBtn = e.target.closest('.qt-source-opt[data-source]');
      if (sourceBtn) {
        e.preventDefault();
        modalState.source = sourceBtn.getAttribute('data-source') === 'mcp' ? 'mcp' : 'human';
        modalState.sourceAutoSwitched = false;
        syncSourceToggleUI();
        return;
      }

      const dateChip = e.target.closest('[data-qt-date-offset]');
      if (dateChip) {
        e.preventDefault();
        const offset = parseInt(dateChip.getAttribute('data-qt-date-offset'), 10);
        if (!Number.isNaN(offset)) {
          modalState.dueDate = getRelativeIsoDate(offset);
          syncDueDateUI();
        }
        return;
      }

      const clearDateBtn = e.target.closest('[data-qt-date-clear]');
      if (clearDateBtn) {
        e.preventDefault();
        modalState.dueDate = '';
        syncDueDateUI();
        return;
      }

      const removeTagBtn = e.target.closest('[data-qt-remove-tag]');
      if (removeTagBtn) {
        e.preventDefault();
        removeTag(removeTagBtn.getAttribute('data-qt-remove-tag'));
        const tagInput = root.querySelector('#qt-tag-input');
        if (tagInput) tagInput.focus();
        return;
      }

      const suggTagBtn = e.target.closest('[data-qt-suggest-tag]');
      if (suggTagBtn) {
        e.preventDefault();
        toggleSuggestedTag(suggTagBtn.getAttribute('data-qt-suggest-tag'));
        return;
      }

      // Clicking inside tag container focuses the tag input
      if (e.target.closest('#qt-tags-wrap') && !e.target.closest('button')) {
        const tagInput = root.querySelector('#qt-tag-input');
        if (tagInput) tagInput.focus();
      }
    });

    root.addEventListener('change', function (e) {
      const id = e.target && e.target.id;
      if (id === 'qt-server-select') {
        modalState.selectedServerId = e.target.value;
        refreshLocationDropdowns('server');
      } else if (id === 'qt-space-select') {
        modalState.selectedSpaceId = e.target.value;
        refreshLocationDropdowns('space');
      } else if (id === 'qt-list-select') {
        modalState.selectedBranchId = e.target.value;
        refreshLocationDropdowns('list');
      } else if (id === 'qt-status-select') {
        modalState.status = e.target.value;
        syncStatusUI();
      } else if (id === 'qt-priority-select') {
        modalState.priority = e.target.value;
        syncPriorityUI();
      } else if (id === 'qt-assignee-select') {
        modalState.assigneeId = e.target.value;
        syncAssigneeUI();
      } else if (id === 'qt-due-date') {
        modalState.dueDate = e.target.value || '';
        syncDueDateUI();
      } else if (id === 'qt-kb-select') {
        modalState.linkedKbId = e.target.value || '';
      } else if (id === 'qt-open-after') {
        modalState.openAfterCreate = Boolean(e.target.checked);
      }
    });

    root.addEventListener('input', function (e) {
      const id = e.target && e.target.id;
      if (id === 'qt-title') {
        clearInlineError();
      } else if (id === 'qt-description') {
        autoResizeTextarea(e.target);
      } else if (id === 'qt-tag-input') {
        // Support pasting or typing comma-separated tags seamlessly
        const val = e.target.value;
        if (val.indexOf(',') !== -1) {
          const parts = val.split(',');
          const remainder = parts.pop();
          parts.forEach((p) => addTag(p));
          e.target.value = remainder || '';
        }
      }
    });

    root.addEventListener('keydown', function (e) {
      // Ctrl+Enter or Cmd+Enter submits from anywhere in modal
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        handleSubmit();
        return;
      }

      // Tag input Enter / Backspace handling
      if (e.target && e.target.id === 'qt-tag-input') {
        if (e.key === 'Enter' || e.key === ',') {
          e.preventDefault();
          const raw = e.target.value;
          if (raw.trim()) {
            raw.split(',').forEach((p) => addTag(p));
            e.target.value = '';
          }
          return;
        }
        if (e.key === 'Backspace' && !e.target.value && modalState.tags.length) {
          modalState.tags.pop();
          renderTagsUI();
        }
      }
    });

    root.addEventListener('submit', function (e) {
      if (e.target && e.target.id === 'qt-form') {
        e.preventDefault();
        handleSubmit();
      }
    });
  }

  // Global keyboard handler (Escape to close)
  document.addEventListener('keydown', function (e) {
    if (!modalState.open) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  }, true);

  // Belt-and-suspenders delegated trigger for #new-task-top-btn (guards against double-open)
  document.addEventListener('click', function (e) {
    const trigger = e.target && e.target.closest && e.target.closest('#new-task-top-btn');
    if (!trigger) return;
    if (isOpen()) return;
    if (Date.now() - modalState.lastOpenTs < 180) return;
    e.preventDefault();
    open();
  });

  // =========================================================================
  // Public API: window.LaconioQuickTask = { open(opts), close(), isOpen() }
  // =========================================================================

  function open(opts) {
    const now = Date.now();
    // Guard against double-open from overlapping click handlers
    if (modalState.open && now - modalState.lastOpenTs < 250) return;
    if (modalState.open) {
      const existingTitle = document.getElementById('qt-title');
      if (existingTitle) existingTitle.focus();
      return;
    }

    const o = opts || {};
    modalState.lastOpenTs = now;
    modalState.prevFocusEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    modalState.lang = getLang();
    modalState.ctx = readAppContext();
    modalState.tree = buildTargetTree(modalState.ctx.servers);

    const initial = resolveInitialTarget(modalState.ctx, o);
    modalState.selectedServerId = initial && initial.server ? initial.server.id : '';
    modalState.selectedSpaceId = initial && initial.space ? initial.space.id : '';
    modalState.selectedBranchId = initial && initial.target ? initial.target.branchId : '';

    const validStatuses = ['backlog', 'in_progress', 'ai_review', 'done'];
    modalState.status = validStatuses.includes(o.defaultStatus) ? o.defaultStatus : 'backlog';
    modalState.priority = PRIORITY_ORDER.includes(o.defaultPriority) ? o.defaultPriority : 'medium';
    modalState.assigneeId = o.assigneeId || '';
    modalState.dueDate = o.dueDate || '';
    modalState.linkedKbId = o.linkedKbId || '';
    modalState.tags = Array.isArray(o.tags) ? o.tags.map(normalizeTag).filter(Boolean) : [];
    modalState.openAfterCreate = false;
    modalState.submitting = false;

    const isMcpInitial = Boolean(initial && initial.target && initial.target.filterTag === 'mcp');
    modalState.source = o.source === 'mcp' || isMcpInitial ? 'mcp' : 'human';
    modalState.sourceAutoSwitched = Boolean(!o.source && isMcpInitial);

    const root = ensureRoot();
    renderModal();

    modalState.open = true;
    root.classList.remove('is-hidden');
    // Trigger smooth CSS entrance on next animation frame
    window.requestAnimationFrame(function () {
      root.classList.add('is-open');
      const titleInput = root.querySelector('#qt-title');
      if (titleInput) {
        titleInput.focus();
      }
    });
  }

  function close(opts) {
    if (!modalState.open) return;
    const o = opts || {};
    modalState.open = false;
    modalState.submitting = false;

    const root = document.getElementById(ROOT_ID);
    if (root) {
      root.classList.remove('is-open');
      window.setTimeout(function () {
        if (!modalState.open && root) {
          root.classList.add('is-hidden');
          root.innerHTML = '';
        }
      }, 170);
    }

    if (o.restoreFocus !== false && modalState.prevFocusEl && typeof modalState.prevFocusEl.focus === 'function') {
      try {
        modalState.prevFocusEl.focus();
      } catch (_) {}
    }
    modalState.prevFocusEl = null;
  }

  function isOpen() {
    return Boolean(modalState.open);
  }

  window.LaconioQuickTask = {
    open: open,
    close: close,
    isOpen: isOpen
  };
})();
