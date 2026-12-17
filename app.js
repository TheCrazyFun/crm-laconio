/* ==========================================================================
   CRM Laconio — ClickUp 3.0 + Discord RBAC + Multi-Server + Antigravity Widget
   Loads window.ORGANIZER_DATA (from ./data.js) — works on file:// & HTTP
   ========================================================================== */

(function () {
  'use strict';

  const RAW = window.ORGANIZER_DATA;
  if (!RAW) {
    document.body.innerHTML =
      '<div style="padding:32px;color:#ef4444;font-family:sans-serif">Ошибка загрузки data.js: window.ORGANIZER_DATA не найден.</div>';
    return;
  }

  // Build isolated per-server runtime containers
  const initialServers = JSON.parse(
    JSON.stringify(
      RAW.servers && RAW.servers.length
        ? RAW.servers
        : [
            {
              id: 'srv-laconio-rpg',
              name: 'Laconio RPG (Сервер 1)',
              shortName: 'Laconio RPG',
              badge: 'Основной',
              color: '#7b68ee',
              serverStatus: RAW.workspace && RAW.workspace.serverStatus,
              spaces: RAW.spaces || [],
              devTasks: RAW.devTasks || [],
              aiTasks: RAW.aiTasks || [],
              knowledgeBase: RAW.knowledgeBase || { categories: [], articles: [] },
              teamChat: RAW.teamChat || [],
              agentDemoScenarios: RAW.agentDemoScenarios || []
            }
          ]
    )
  );

  function initServerRuntime(srv) {
    srv._agentMessages = [
      {
        id: `ag-welcome-${srv.id}`,
        role: 'assistant',
        modelId: 'gemini-4-neon',
        modelName: 'Gemini 4 Neon',
        time: 'Сейчас',
        text: `Подключён к серверу **${srv.shortName}** (\`${srv.serverStatus.host}\`) и живой Базе знаний. Выберите модель, сценарий ниже или включите встроенный **Antigravity Full Agent** — изменения в сервере и Docs появятся сразу, а закрытие задач разработчиков всегда ждёт вашего одобрения.`,
        steps: null,
        actions: []
      }
    ];
    srv._executedScenarios = new Set();
    srv._activityLog = [
      {
        id: `act-${srv.id}-1`,
        time: 'Только что',
        model: 'Gemini 4 Neon',
        text: `Подключён репозиторий ${srv.serverStatus.repo} (${srv.serverStatus.host}).`
      },
      {
        id: `act-${srv.id}-2`,
        time: 'Сегодня',
        model: null,
        text: `MCP-мост активен для «${srv.shortName}» (${srv.serverStatus.playersOnline} онлайн · ${srv.serverStatus.tps} TPS).`
      }
    ];
    return srv;
  }

  initialServers.forEach(initServerRuntime);

  const state = {
    workspace: JSON.parse(JSON.stringify(RAW.workspace || { name: 'CRM Laconio' })),
    roles: JSON.parse(JSON.stringify(RAW.roles || [])),
    users: JSON.parse(JSON.stringify(RAW.users || [])),
    servers: initialServers,
    activeServerId: RAW.defaultServerId || initialServers[0].id,

    aiModelGroups: JSON.parse(JSON.stringify(RAW.aiModelGroups || [])),
    aiFeatureToggles: JSON.parse(JSON.stringify(RAW.aiFeatureToggles || [])),
    userProfile: JSON.parse(
      JSON.stringify(
        RAW.userProfile || {
          name: 'Алексей Волков',
          initials: 'АВ',
          title: 'Владелец · OWNER',
          status: 'online',
          avatarColor: '#f59e0b',
          email: 'alexey.volkov@laconio.gg',
          googleVerified: false,
          defaultModelId: 'gemini-4-neon',
          defaultEffort: 'High',
          prefs: { notifyAiApproval: true, notifyChatSound: true, compactCards: false }
        }
      )
    ),
    customLogoDataUrl: null,

    // Theme & Navigation
    theme: 'light',
    activeRoleId: 'owner',
    activeBranchId: 'b-dev-board',
    expandedSpaceId: 'dev',
    collapsedFolders: new Set(),
    collapsedListGroups: new Set(),
    showLockedItems: true,

    // Popovers
    openPopover: null, // 'server' | 'role' | 'model' | 'crumb-space' | 'crumb-folder' | 'crumb-branch' | null

    // View modes & filters
    devViewMode: 'board',
    devFilter: 'all',
    globalSearch: '',
    aiTopicFilter: 'all',
    aiModelFilter: 'all',
    kbCategoryFilter: 'all',
    activeKbArticleId: 'kb-factories',

    // Right Drawer & Active Model/Effort
    rightPanelOpen: true,
    rightTab: 'agent',
    activeModelId: (RAW.userProfile && RAW.userProfile.defaultModelId) || 'gemini-4-neon',
    activeEffort: (RAW.userProfile && RAW.userProfile.defaultEffort) || 'High',
    agentBusy: false,
    googleAuthLoading: false,

    modal: null
  };

  // =========================================================================
  // Constants & Helpers
  // =========================================================================

  const ACCESS_LABELS = {
    edit: 'Редактирование',
    comment: 'Комментарии',
    view: 'Только просмотр',
    none: 'Нет доступа'
  };

  const ACCESS_ORDER = { none: 0, view: 1, comment: 2, edit: 3 };

  const PRIORITY_LABELS = {
    critical: 'Критично',
    high: 'Высокий',
    medium: 'Средний',
    low: 'Низкий'
  };

  const USER_STATUS_META = {
    online: { label: 'Онлайн', cls: 'st-online' },
    dev: { label: 'В разработке', cls: 'st-dev' },
    dnd: { label: 'Не беспокоить', cls: 'st-dnd' },
    offline: { label: 'Офлайн', cls: 'st-offline' }
  };

  const STATUS_COLUMNS = [
    { id: 'backlog', title: 'Бэклог', color: '#87909e' },
    { id: 'in_progress', title: 'В работе', color: '#3b82f6' },
    {
      id: 'ai_review',
      title: 'На проверке (от ИИ)',
      color: '#f59e0b',
      subtitle: 'Закрывает только разработчик'
    },
    { id: 'done', title: 'Готово', color: '#22c55e' }
  ];

  const LIST_STATUS_ORDER = ['ai_review', 'in_progress', 'backlog', 'done'];

  const SWATCH_COLORS_6 = ['#f59e0b', '#7b68ee', '#3b82f6', '#10b981', '#ec4899', '#ef4444'];
  const SWATCH_COLORS_8 = ['#7b68ee', '#3b82f6', '#06b6d4', '#10b981', '#22c55e', '#f59e0b', '#ec4899', '#ef4444'];

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatInlineMd(text) {
    return esc(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong style="color:var(--text-primary)">$1</strong>')
      .replace(
        /`([^`]+)`/g,
        '<code class="mono" style="background:var(--bg-subtle);padding:1px 4px;border-radius:4px;font-size:11.5px;color:var(--cu-purple-text)">$1</code>'
      );
  }

  function computeInitials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function getActiveServer() {
    return state.servers.find((s) => s.id === state.activeServerId) || state.servers[0];
  }

  function getAllModelsFlat() {
    const out = [];
    for (const grp of state.aiModelGroups) {
      for (const m of grp.models || []) out.push(Object.assign({}, m, { groupId: grp.id, provider: grp.provider }));
    }
    return out;
  }

  function getActiveModel() {
    const all = getAllModelsFlat();
    return all.find((m) => m.id === state.activeModelId) || all[0];
  }

  function getModelClass(modelName) {
    const lower = String(modelName || '').toLowerCase();
    if (lower.includes('claude')) return 'claude';
    if (lower.includes('gpt')) return 'gpt';
    return 'gemini';
  }

  function shortModelLabel(modelName) {
    const s = String(modelName || '');
    if (s.includes('Antigravity')) return 'Antigravity';
    if (s.includes('Claude Sonnet')) return 'Sonnet 5.5';
    if (s.includes('Claude Opus')) return 'Opus 5.5';
    if (s.includes('Gemini 4 Neon')) return 'Gemini Neon';
    if (s.includes('Gemini 4 Carbon')) return 'Gemini Carbon';
    if (s.includes('Gemini 4 Hydrogen')) return 'Gemini Hydro';
    if (s.includes('Orchestrator')) return 'Orchestrator';
    return s;
  }

  function iconSvg(name, size) {
    const s = size || 14;
    const base = `width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
    const map = {
      kanban: `<svg ${base}><rect x="3" y="3" width="18" height="18" rx="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line><line x1="15" y1="3" x2="15" y2="21"></line></svg>`,
      list: `<svg ${base}><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>`,
      book: `<svg ${base}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>`,
      shield: `<svg ${base}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>`,
      sparkles: `<svg ${base}><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"></path></svg>`,
      plug: `<svg ${base}><path d="M12 22v-5"></path><path d="M9 8V2"></path><path d="M15 8V2"></path><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"></path></svg>`,
      message: `<svg ${base}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>`,
      cog: `<svg ${base}><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l-.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>`,
      flame: `<svg ${base}><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"></path></svg>`,
      calendar: `<svg ${base}><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>`,
      compass: `<svg ${base}><circle cx="12" cy="12" r="10"></circle><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon></svg>`,
      lock: `<svg ${base}><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`,
      chevron: `<svg ${base}><polyline points="6 9 12 15 18 9"></polyline></svg>`,
      folder: `<svg ${base}><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>`,
      check: `<svg ${base}><polyline points="20 6 9 17 4 12"></polyline></svg>`,
      plus: `<svg ${base}><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`,
      edit: `<svg ${base}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>`,
      flag: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><line x1="4" y1="22" x2="4" y2="15"></line></svg>`,
      close: `<svg ${base}><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`,
      google: `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.9-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24z"/><path fill="#FBBC05" d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10 0 12s.4 3.8 1.2 5.4l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.6l4 3.1c.9-2.9 3.6-4.9 6.8-4.9z"/></svg>`
    };
    return map[name] || map.folder;
  }

  function priorityFlagHtml(priority, showLabel) {
    const lbl = PRIORITY_LABELS[priority] || priority;
    return `<span class="cu-flag cu-flag-${esc(priority)}" title="Приоритет: ${esc(lbl)}">${iconSvg('flag', 12)}${showLabel ? `<span>${esc(lbl)}</span>` : ''}</span>`;
  }

  function getRole(roleId) {
    return state.roles.find((r) => r.id === roleId) || state.roles[0];
  }

  function getUser(userId) {
    if (userId === 'u-alexey') {
      return {
        id: 'u-alexey',
        name: state.userProfile.name,
        initials: state.userProfile.initials,
        roleId: 'owner',
        avatarColor: state.userProfile.avatarColor,
        isAI: false
      };
    }
    return (
      state.users.find((u) => u.id === userId) || {
        id: userId,
        name: 'Участник',
        initials: '??',
        roleId: 'coder',
        avatarColor: '#7b68ee',
        isAI: false
      }
    );
  }

  function getCurrentSimUser() {
    if (state.activeRoleId === 'owner') return getUser('u-alexey');
    return state.users.find((u) => !u.isAI && u.roleId === state.activeRoleId) || getUser('u-alexey');
  }

  function getSpaceVisual(space) {
    const fallbackColors = { dev: '#7b68ee', knowledge: '#10b981', design: '#ec4899', community: '#f59e0b' };
    return {
      letter: space.shortLetter || (space.name ? space.name.trim()[0].toUpperCase() : 'S'),
      color: space.color || fallbackColors[space.id] || '#7b68ee'
    };
  }

  function findBranchLocation(branchId) {
    const srv = getActiveServer();
    for (const space of srv.spaces || []) {
      for (const folder of space.folders || []) {
        for (const branch of folder.branches || []) {
          if (branch.id === branchId) return { space, folder, branch };
        }
      }
    }
    const sp = srv.spaces[0];
    const fl = (sp && sp.folders && sp.folders[0]) || { id: 'f-empty', name: 'Основное', branches: [] };
    const br = (fl.branches && fl.branches[0]) || { id: 'b-empty', name: 'Борда', type: 'dev-board', permissions: { owner: 'edit' } };
    return { space: sp, folder: fl, branch: br };
  }

  function findFirstBranchByType(type) {
    const srv = getActiveServer();
    for (const space of srv.spaces || []) {
      for (const folder of space.folders || []) {
        for (const branch of folder.branches || []) {
          if (branch.type === type) return { space, folder, branch };
        }
      }
    }
    return null;
  }

  function getEffectiveAccess(entity, roleId) {
    const role = getRole(roleId);
    if (role && role.isOwner) return 'edit';
    if (!entity || !entity.permissions) return 'view';
    return entity.permissions[roleId] || 'none';
  }

  function getBranchEffectiveAccess(loc, roleId) {
    const role = getRole(roleId);
    if (role && role.isOwner) return 'edit';
    if (loc.branch && loc.branch.permissions && loc.branch.permissions[roleId]) {
      return loc.branch.permissions[roleId];
    }
    if (loc.folder && loc.folder.permissions && loc.folder.permissions[roleId]) {
      return loc.folder.permissions[roleId];
    }
    return getEffectiveAccess(loc.space, roleId);
  }

  function canEdit(access) {
    return ACCESS_ORDER[access] >= ACCESS_ORDER.edit;
  }

  function canComment(access) {
    return ACCESS_ORDER[access] >= ACCESS_ORDER.comment;
  }

  function getBranchItemCount(branch, space) {
    const srv = getActiveServer();
    if (branch.type === 'ai-board') return (srv.aiTasks || []).length;
    if (branch.type === 'chat') return (srv.teamChat || []).length;
    if (branch.type === 'kb') return null;
    if (branch.filterTag === 'mcp') return (srv.devTasks || []).filter((t) => t.source === 'mcp').length;
    const spId = branch.spaceFilter || (space && space.id);
    if (spId) return (srv.devTasks || []).filter((t) => t.spaceId === spId).length;
    return null;
  }

  function showToast(message, type, actionLabel, actionCb) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    while (container.children.length >= 2) {
      container.firstElementChild.remove();
    }
    const el = document.createElement('div');
    el.className = `toast ${type || 'info'}`;
    el.innerHTML = `<span>${esc(message)}</span>`;
    if (actionLabel && typeof actionCb === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-xs btn-primary';
      btn.textContent = actionLabel;
      btn.addEventListener('click', () => {
        actionCb();
        el.remove();
      });
      el.appendChild(btn);
    }
    container.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.remove();
    }, 3000);
  }

  // =========================================================================
  // Top Bar Rendering (Laconio Placeholder + Multi-Server Switcher + Command Bar)
  // =========================================================================

  function renderTopbar() {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.body.classList.toggle('compact-cards', Boolean(state.userProfile.prefs && state.userProfile.prefs.compactCards));

    const srv = getActiveServer();
    const logoBtn = document.getElementById('laconio-logo-btn');
    const wsNameEl = document.getElementById('workspace-name');
    const srvDot = document.getElementById('server-status-dot');
    const srvLabel = document.getElementById('server-status-label');
    const srvPop = document.getElementById('server-status-popover');
    const srvBtn = document.getElementById('server-status-btn');
    const roleDot = document.getElementById('role-trigger-dot');
    const roleName = document.getElementById('role-trigger-name');
    const roleBtn = document.getElementById('role-dropdown-btn');
    const roleMenu = document.getElementById('role-dropdown-menu');
    const themeIcon = document.getElementById('theme-toggle-icon');
    const toggleRightBtn = document.getElementById('toggle-right-panel-btn');
    const rightPanel = document.getElementById('right-panel');

    if (wsNameEl) wsNameEl.textContent = state.workspace.name || 'CRM Laconio';

    if (logoBtn) {
      logoBtn.classList.toggle('has-image', Boolean(state.customLogoDataUrl));
      if (state.customLogoDataUrl) {
        logoBtn.innerHTML = `<img src="${esc(state.customLogoDataUrl)}" alt="Laconio Logo" />`;
      } else {
        logoBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>`;
      }
    }

    if (srvDot) srvDot.style.background = srv.color || '#22c55e';
    if (srvLabel) srvLabel.textContent = `${srv.shortName} • MCP`;

    const srvOpen = state.openPopover === 'server';
    if (srvBtn) srvBtn.setAttribute('aria-expanded', String(srvOpen));
    if (srvPop) {
      srvPop.classList.toggle('hidden', !srvOpen);
      const ss = srv.serverStatus || {};
      srvPop.innerHTML = `
        <div class="cu-role-menu-title">Серверы и проекты CRM Laconio</div>
        <div style="display:flex;flex-direction:column;gap:3px">
          ${state.servers
            .map((s) => {
              const active = s.id === state.activeServerId;
              return `
                <button type="button" class="cu-server-item ${active ? 'active' : ''}" data-switch-server="${esc(s.id)}">
                  <span class="cu-server-dot" style="background:${esc(s.color)}"></span>
                  <div style="flex:1;min-width:0">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                      <span style="font-size:12.5px;font-weight:650;color:var(--text-primary)">${esc(s.name)}</span>
                      ${active ? `<span style="color:var(--cu-purple-text)">${iconSvg('check', 13)}</span>` : `<span class="ag-model-tag">${esc(s.badge || 'Сервер')}</span>`}
                    </div>
                    <div class="mono" style="font-size:10.5px;color:var(--text-muted);margin-top:2px">
                      ${esc(s.serverStatus.host)} · ${esc(s.serverStatus.playersOnline)} онлайн · ${esc(s.serverStatus.repo)}
                    </div>
                  </div>
                </button>
              `;
            })
            .join('')}
        </div>

        <div class="cu-server-telemetry">
          <div class="popover-row"><span class="popover-label">Активный хост</span><span class="popover-val mono">${esc(ss.host)}</span></div>
          <div class="popover-row"><span class="popover-label">Онлайн / TPS</span><span class="popover-val">${esc(ss.playersOnline)}/${esc(ss.maxPlayers || 150)} · ${esc(ss.tps)} TPS</span></div>
          <div class="popover-row"><span class="popover-label">Репозиторий</span><span class="popover-val mono" style="font-size:10.5px">${esc(ss.repo)}</span></div>
          <div class="popover-row"><span class="popover-label">Мост MCP</span><span class="popover-val" style="color:var(--cu-green-text)">${esc(ss.syncState || 'MCP Active')}</span></div>
        </div>

        <button type="button" class="btn btn-primary btn-sm" id="open-new-server-btn" style="width:100%">
          ${iconSvg('plus', 13)} <span>Подключить новый сервер</span>
        </button>
      `;
    }

    const activeRole = getRole(state.activeRoleId);
    if (roleDot) roleDot.style.background = activeRole.color;
    if (roleName) roleName.textContent = activeRole.name;
    const roleOpen = state.openPopover === 'role';
    if (roleBtn) roleBtn.setAttribute('aria-expanded', String(roleOpen));

    if (roleMenu) {
      roleMenu.classList.toggle('hidden', !roleOpen);
      roleMenu.innerHTML = `
        <div class="cu-role-menu-title">Симулятор роли (Discord RBAC)</div>
        ${state.roles
          .map((r) => {
            const active = r.id === state.activeRoleId;
            return `
              <button type="button" class="cu-role-option ${active ? 'active' : ''}" data-sim-role="${esc(r.id)}">
                <span class="role-dot" style="background:${esc(r.color)};margin-top:5px"></span>
                <div style="flex:1;min-width:0">
                  <div class="cu-role-option-name">
                    <span>${esc(r.name)}</span>
                    ${active ? `<span style="color:var(--cu-purple-text);font-size:11px">Активна</span>` : ''}
                  </div>
                  <div class="cu-role-option-desc">${esc(r.description)}</div>
                </div>
              </button>
            `;
          })
          .join('')}
      `;
    }

    if (themeIcon) themeIcon.textContent = state.theme === 'light' ? '🌙' : '☀️';
    if (toggleRightBtn) toggleRightBtn.classList.toggle('active', state.rightPanelOpen);
    if (rightPanel) rightPanel.classList.toggle('collapsed', !state.rightPanelOpen);
  }

  // =========================================================================
  // ClickUp 3.0 Left Sidebar (Create/Edit Spaces + Clickable Profile Footer)
  // =========================================================================

  function renderSidebar() {
    const srv = getActiveServer();
    const quickEl = document.getElementById('sidebar-quick-links');
    const noticeEl = document.getElementById('sidebar-rbac-notice');
    const treeEl = document.getElementById('sidebar-spaces-tree');
    const footerEl = document.getElementById('sidebar-user-footer');

    if (quickEl) {
      const chatLoc = findFirstBranchByType('chat');
      const aiLoc = findFirstBranchByType('ai-board');
      const kbLoc = findFirstBranchByType('kb');
      const curLoc = findBranchLocation(state.activeBranchId);

      const chatLocked = chatLoc && getBranchEffectiveAccess(chatLoc, state.activeRoleId) === 'none';
      const aiLocked = aiLoc && getBranchEffectiveAccess(aiLoc, state.activeRoleId) === 'none';
      const kbLocked = kbLoc && getBranchEffectiveAccess(kbLoc, state.activeRoleId) === 'none';

      quickEl.innerHTML = `
        ${
          chatLoc
            ? `<button type="button" class="cu-nav-item ${curLoc.branch.type === 'chat' ? 'active' : ''} ${chatLocked ? 'is-locked' : ''}" data-branch-id="${esc(chatLoc.branch.id)}">
                ${chatLocked ? iconSvg('lock', 14) : iconSvg('message', 14)}
                <span class="tree-label">Чат и связь</span>
                ${chatLocked ? '' : `<span class="cu-nav-unread"></span>`}
              </button>`
            : ''
        }
        ${
          aiLoc
            ? `<button type="button" class="cu-nav-item ${curLoc.branch.type === 'ai-board' ? 'active' : ''} ${aiLocked ? 'is-locked' : ''}" data-branch-id="${esc(aiLoc.branch.id)}">
                ${aiLocked ? iconSvg('lock', 14) : `<span class="cu-sparkle-grad" style="width:14px;text-align:center">✦</span>`}
                <span class="tree-label">Уголок ИИ</span>
                <span class="cu-nav-count">${(srv.aiTasks || []).length}</span>
              </button>`
            : ''
        }
        ${
          kbLoc
            ? `<button type="button" class="cu-nav-item ${curLoc.branch.type === 'kb' ? 'active' : ''} ${kbLocked ? 'is-locked' : ''}" data-branch-id="${esc(kbLoc.branch.id)}">
                ${kbLocked ? iconSvg('lock', 14) : iconSvg('book', 14)}
                <span class="tree-label">База знаний (Docs)</span>
                <span class="cu-nav-count">${((srv.knowledgeBase && srv.knowledgeBase.articles) || []).length}</span>
              </button>`
            : ''
        }
      `;
    }

    if (treeEl) {
      let lockedBranches = 0;
      const spacesHtml = (srv.spaces || [])
        .map((space) => {
          const spVis = getSpaceVisual(space);
          const spAccess = getEffectiveAccess(space, state.activeRoleId);
          const spLocked = spAccess === 'none';
          const isExpanded = state.expandedSpaceId === space.id;

          let foldersHtml = '';
          for (const folder of space.folders || []) {
            const flCollapsed = state.collapsedFolders.has(folder.id);
            let branchesHtml = '';
            for (const branch of folder.branches || []) {
              const bAccess = getBranchEffectiveAccess({ space, folder, branch }, state.activeRoleId);
              const bLocked = bAccess === 'none';
              if (bLocked) lockedBranches += 1;
              if (bLocked && !state.showLockedItems) continue;

              const isActive = branch.id === state.activeBranchId;
              const cnt = getBranchItemCount(branch, space);
              branchesHtml += `
                <div class="cu-branch-row ${isActive ? 'active' : ''} ${bLocked ? 'is-locked' : ''}"
                     data-branch-id="${esc(branch.id)}"
                     title="${esc(branch.name)} (${ACCESS_LABELS[bAccess]})">
                  <span style="color:${bLocked ? 'var(--cu-red)' : isActive ? 'var(--cu-purple)' : 'var(--text-muted)'};display:inline-flex;flex-shrink:0">
                    ${bLocked ? iconSvg('lock', 13) : iconSvg(branch.icon, 13)}
                  </span>
                  <span class="tree-label">${esc(branch.name)}</span>
                  ${cnt !== null && !bLocked ? `<span class="cu-nav-count">${cnt}</span>` : ''}
                  <button type="button" class="perm-trigger-btn"
                          data-open-perms="branch"
                          data-space-id="${esc(space.id)}"
                          data-folder-id="${esc(folder.id)}"
                          data-branch-id="${esc(branch.id)}"
                          title="Права ветки">
                    ${iconSvg('shield', 12)}
                  </button>
                </div>
              `;
            }

            if (!branchesHtml && !state.showLockedItems) continue;

            foldersHtml += `
              <div class="cu-folder-group">
                <div class="cu-folder-row" data-toggle-folder="${esc(folder.id)}">
                  <span class="tree-chevron ${flCollapsed ? 'collapsed' : ''}">${iconSvg('chevron', 11)}</span>
                  <span style="color:var(--text-muted);display:inline-flex">${iconSvg('folder', 13)}</span>
                  <span class="tree-label">${esc(folder.name)}</span>
                  <button type="button" class="perm-trigger-btn"
                          data-open-perms="folder"
                          data-space-id="${esc(space.id)}"
                          data-folder-id="${esc(folder.id)}"
                          title="Права папки">
                    ${iconSvg('shield', 11)}
                  </button>
                </div>
                ${flCollapsed ? '' : `<div class="cu-folder-children">${branchesHtml}</div>`}
              </div>
            `;
          }

          if (spLocked && !state.showLockedItems && !foldersHtml) return '';

          return `
            <div class="cu-space-block">
              <div class="cu-space-row ${spLocked ? 'is-locked' : ''}" data-toggle-space="${esc(space.id)}">
                <span class="tree-chevron ${isExpanded ? '' : 'collapsed'}">${iconSvg('chevron', 11)}</span>
                <span class="cu-space-avatar" style="background:${esc(spVis.color)}">${esc(spVis.letter)}</span>
                <span class="tree-label">${esc(space.name)}</span>
                ${spLocked ? `<span style="color:var(--cu-red);display:inline-flex">${iconSvg('lock', 12)}</span>` : ''}
                <div class="space-row-actions">
                  <button type="button" class="space-action-btn" data-edit-space="${esc(space.id)}" title="Редактировать пространство">
                    ${iconSvg('edit', 11)}
                  </button>
                  <button type="button" class="space-action-btn" data-open-perms="space" data-space-id="${esc(space.id)}" title="Права пространства (Discord RBAC)">
                    ${iconSvg('shield', 11)}
                  </button>
                </div>
              </div>
              ${isExpanded ? `<div class="cu-space-children">${foldersHtml}</div>` : ''}
            </div>
          `;
        })
        .join('');

      treeEl.innerHTML = spacesHtml;

      if (noticeEl) {
        if (lockedBranches > 0) {
          noticeEl.classList.remove('hidden');
          noticeEl.innerHTML = `${iconSvg('lock', 12)}<span>Закрыто для «${esc(getRole(state.activeRoleId).name)}»: ${lockedBranches}</span>`;
        } else {
          noticeEl.classList.add('hidden');
        }
      }
    }

    if (footerEl) {
      const role = getRole(state.activeRoleId);
      const isOwner = state.activeRoleId === 'owner';
      const displayUser = isOwner ? state.userProfile : getCurrentSimUser();
      const statusMeta = USER_STATUS_META[state.userProfile.status] || USER_STATUS_META.online;
      const avatarBg = isOwner ? state.userProfile.avatarColor : role.color;

      footerEl.innerHTML = `
        <span class="cu-footer-avatar-wrap">
          <span class="avatar-circle" style="background:${esc(avatarBg)}">${esc(displayUser.initials)}</span>
          <span class="cu-user-status-dot ${isOwner ? statusMeta.cls : 'st-online'}"></span>
        </span>
        <div style="flex:1;min-width:0">
          <div style="font-size:12px;font-weight:600;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(displayUser.name)}</div>
          <div style="font-size:11px;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(role.name)} · ${isOwner ? esc(statusMeta.label) : esc(role.badge)}</div>
        </div>
        <span style="color:var(--text-muted);display:inline-flex">${iconSvg('cog', 14)}</span>
      `;
    }
  }

  // =========================================================================
  // ClickUp Views Header (Clickable Single-Line Breadcrumbs + View Tabs)
  // =========================================================================

  function renderMainCanvas() {
    const loc = findBranchLocation(state.activeBranchId);
    const access = getBranchEffectiveAccess(loc, state.activeRoleId);
    const spVis = getSpaceVisual(loc.space);
    const headerEl = document.getElementById('cu-views-header');
    const contentEl = document.getElementById('canvas-content');
    if (!headerEl || !contentEl) return;

    const editable = canEdit(access);
    let viewTabsHtml = '';
    let inlineToolbarHtml = '';

    if (access !== 'none') {
      if (loc.branch.type === 'dev-board') {
        viewTabsHtml = `
          <button type="button" class="cu-view-tab ${state.devViewMode === 'board' ? 'active' : ''}" data-dev-view="board">
            ${iconSvg('kanban', 13)} <span>Доска</span>
          </button>
          <button type="button" class="cu-view-tab ${state.devViewMode === 'list' ? 'active' : ''}" data-dev-view="list">
            ${iconSvg('list', 13)} <span>Список</span>
          </button>
        `;
        inlineToolbarHtml = `
          <div class="cu-filter-group">
            <button type="button" class="cu-filter-btn ${state.devFilter === 'all' ? 'active' : ''}" data-dev-filter="all">Все</button>
            <button type="button" class="cu-filter-btn ${state.devFilter === 'mcp' ? 'active' : ''}" data-dev-filter="mcp">MCP</button>
            <button type="button" class="cu-filter-btn ${state.devFilter === 'ai_review' ? 'active' : ''}" data-dev-filter="ai_review">Ждут аппрув</button>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="new-task-btn" ${editable ? '' : 'disabled title="Нет прав редактирования"'}>
            ${iconSvg('plus', 13)} <span>Добавить задачу</span>
          </button>
        `;
      } else if (loc.branch.type === 'ai-board') {
        viewTabsHtml = `
          <button type="button" class="cu-view-tab active">
            <span class="cu-sparkle-grad">✦</span> <span>AI-доски по темам</span>
          </button>
        `;
        inlineToolbarHtml = `
          <div class="cu-filter-group">
            <button type="button" class="cu-filter-btn ${state.aiModelFilter === 'all' ? 'active' : ''}" data-ai-model-filter="all">Все модели</button>
            <button type="button" class="cu-filter-btn ${state.aiModelFilter === 'Gemini' ? 'active' : ''}" data-ai-model-filter="Gemini">Gemini</button>
            <button type="button" class="cu-filter-btn ${state.aiModelFilter === 'Claude' ? 'active' : ''}" data-ai-model-filter="Claude">Claude</button>
            <button type="button" class="cu-filter-btn ${state.aiModelFilter === 'GPT' ? 'active' : ''}" data-ai-model-filter="GPT">GPT</button>
          </div>
        `;
      } else if (loc.branch.type === 'kb') {
        viewTabsHtml = `
          <button type="button" class="cu-view-tab active">
            ${iconSvg('book', 13)} <span>ClickUp Docs · Живая БЗ</span>
          </button>
        `;
      } else if (loc.branch.type === 'chat') {
        viewTabsHtml = `
          <button type="button" class="cu-view-tab active">
            ${iconSvg('message', 13)} <span>Канал и события</span>
          </button>
        `;
      }
    }

    // Build clickable Breadcrumb Dropdown Menus
    const spMenuOpen = state.openPopover === 'crumb-space';
    const flMenuOpen = state.openPopover === 'crumb-folder';
    const brMenuOpen = state.openPopover === 'crumb-branch';

    const spaceMenuHtml = spMenuOpen
      ? `
        <div class="cu-popover cu-crumb-menu">
          <div class="cu-role-menu-title">${esc(loc.space.name)}</div>
          ${(loc.space.folders || [])
            .map(
              (fl) => `
              <div style="font-size:10.5px;font-weight:650;color:var(--text-muted);padding:4px 8px 2px">${esc(fl.name)}</div>
              ${(fl.branches || [])
                .map(
                  (br) => `
                  <button type="button" class="cu-crumb-menu-item ${br.id === loc.branch.id ? 'active' : ''}" data-branch-id="${esc(br.id)}">
                    ${iconSvg(br.icon, 12)} <span class="tree-label">${esc(br.name)}</span>
                  </button>
                `
                )
                .join('')}
            `
            )
            .join('')}
          <div class="cu-crumb-menu-divider"></div>
          <button type="button" class="cu-crumb-menu-item" data-edit-space="${esc(loc.space.id)}">
            ${iconSvg('edit', 12)} <span>Редактировать пространство</span>
          </button>
          <button type="button" class="cu-crumb-menu-item" data-open-perms="space" data-space-id="${esc(loc.space.id)}">
            ${iconSvg('shield', 12)} <span>Права пространства</span>
          </button>
        </div>
      `
      : '';

    const folderMenuHtml = flMenuOpen
      ? `
        <div class="cu-popover cu-crumb-menu">
          <div class="cu-role-menu-title">Папка: ${esc(loc.folder.name)}</div>
          ${(loc.folder.branches || [])
            .map(
              (br) => `
              <button type="button" class="cu-crumb-menu-item ${br.id === loc.branch.id ? 'active' : ''}" data-branch-id="${esc(br.id)}">
                ${iconSvg(br.icon, 12)} <span class="tree-label">${esc(br.name)}</span>
              </button>
            `
            )
            .join('')}
          <div class="cu-crumb-menu-divider"></div>
          <button type="button" class="cu-crumb-menu-item" style="color:var(--cu-purple-text);font-weight:600" data-new-branch-folder="${esc(loc.folder.id)}" data-space-id="${esc(loc.space.id)}">
            ${iconSvg('plus', 12)} <span>Новая ветка</span>
          </button>
        </div>
      `
      : '';

    const branchMenuHtml = brMenuOpen
      ? `
        <div class="cu-popover cu-crumb-menu">
          <div class="cu-role-menu-title">Ветки в «${esc(loc.folder.name)}»</div>
          ${(loc.folder.branches || [])
            .map(
              (br) => `
              <button type="button" class="cu-crumb-menu-item ${br.id === loc.branch.id ? 'active' : ''}" data-branch-id="${esc(br.id)}">
                ${iconSvg(br.icon, 12)} <span class="tree-label">${esc(br.name)}</span>
                ${br.id === loc.branch.id ? `<span style="margin-left:auto">${iconSvg('check', 12)}</span>` : ''}
              </button>
            `
            )
            .join('')}
        </div>
      `
      : '';

    headerEl.innerHTML = `
      <div class="cu-breadcrumb-bar">
        <div class="cu-breadcrumbs">
          <div class="popover-anchor">
            <button type="button" class="cu-crumb-btn ${spMenuOpen ? 'open' : ''}" data-toggle-crumb="crumb-space" title="Открыть меню пространства">
              <span class="cu-space-avatar" style="background:${esc(spVis.color)};width:18px;height:18px;font-size:10px">${esc(spVis.letter)}</span>
              <span class="crumb-text">${esc(loc.space.name)}</span>
            </button>
            ${spaceMenuHtml}
          </div>
          <span class="cu-crumb-sep">/</span>
          <div class="popover-anchor">
            <button type="button" class="cu-crumb-btn ${flMenuOpen ? 'open' : ''}" data-toggle-crumb="crumb-folder" title="Открыть меню папки">
              <span class="crumb-text">${esc(loc.folder.name)}</span>
            </button>
            ${folderMenuHtml}
          </div>
          <span class="cu-crumb-sep">/</span>
          <div class="popover-anchor">
            <button type="button" class="cu-crumb-btn is-current ${brMenuOpen ? 'open' : ''}" data-toggle-crumb="crumb-branch" title="Переключить ветку">
              <span class="crumb-text">${esc(loc.branch.name)}</span>
              ${iconSvg('chevron', 11)}
            </button>
            ${branchMenuHtml}
          </div>
          ${access !== 'edit' ? `<span class="access-pill access-${access}" style="flex-shrink:0;margin-left:4px">${ACCESS_LABELS[access]}</span>` : ''}
        </div>
        <button type="button" class="btn btn-xs" id="branch-perms-btn" style="flex-shrink:0" title="Настройка прав доступа (Discord RBAC)">
          ${iconSvg('shield', 12)} <span>Поделиться и права</span>
        </button>
      </div>
      ${
        viewTabsHtml || inlineToolbarHtml
          ? `<div class="cu-views-bar">
              <div class="cu-view-tabs">${viewTabsHtml}</div>
              <div class="cu-toolbar-inline">${inlineToolbarHtml}</div>
            </div>`
          : ''
      }
    `;

    // Access Denied Gate
    if (access === 'none') {
      const role = getRole(state.activeRoleId);
      contentEl.innerHTML = `
        <div class="access-denied-card">
          <div class="access-denied-icon">${iconSvg('lock', 22)}</div>
          <h2>Нет доступа для роли «${esc(role.name)}»</h2>
          <p>
            Ветка <strong>«${esc(loc.branch.name)}»</strong> закрыта настройками прав доступа.
            Переключите роль в верхней панели или откройте «Поделиться и права».
          </p>
          <div class="access-denied-actions">
            <button type="button" class="btn btn-primary" data-open-perms="branch"
                    data-space-id="${esc(loc.space.id)}"
                    data-folder-id="${esc(loc.folder.id)}"
                    data-branch-id="${esc(loc.branch.id)}">
              ${iconSvg('shield', 13)} Настроить права
            </button>
            <button type="button" class="btn" data-sim-role="owner">Роль «Владелец»</button>
            <button type="button" class="btn btn-ghost" data-jump-accessible="1">Доступная ветка</button>
          </div>
        </div>
      `;
      return;
    }

    if (loc.branch.type === 'dev-board') renderDevTasksView(contentEl, loc, access);
    else if (loc.branch.type === 'ai-board') renderAiBoardView(contentEl);
    else if (loc.branch.type === 'kb') renderKbView(contentEl);
    else if (loc.branch.type === 'chat') renderChatView(contentEl, loc, access);
  }

  // =========================================================================
  // View A: ClickUp Board View + Grouped List View
  // =========================================================================

  function getFilteredDevTasks(loc) {
    const srv = getActiveServer();
    let tasks = (srv.devTasks || []).slice();

    if (loc.branch.filterTag === 'mcp') {
      tasks = tasks.filter((t) => t.source === 'mcp');
    } else if (loc.branch.spaceFilter) {
      tasks = tasks.filter((t) => t.spaceId === loc.branch.spaceFilter);
    } else {
      tasks = tasks.filter((t) => t.spaceId === loc.space.id);
    }

    if (state.devFilter === 'mcp') tasks = tasks.filter((t) => t.source === 'mcp');
    else if (state.devFilter === 'ai_review') tasks = tasks.filter((t) => t.status === 'ai_review');

    const q = state.globalSearch.trim().toLowerCase();
    if (q) {
      tasks = tasks.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.code.toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q)
      );
    }
    return tasks;
  }

  function renderDevTasksView(container, loc, branchAccess) {
    const editable = canEdit(branchAccess);
    const role = getRole(state.activeRoleId);
    const tasks = getFilteredDevTasks(loc);

    const readonlyStrip = !editable
      ? `
        <div class="readonly-strip">
          <span>Режим «${ACCESS_LABELS[branchAccess]}» для роли «${esc(role.name)}» — редактирование и одобрение задач отключены.</span>
          <button type="button" class="btn btn-xs" data-open-perms="branch"
                  data-space-id="${esc(loc.space.id)}"
                  data-folder-id="${esc(loc.folder.id)}"
                  data-branch-id="${esc(loc.branch.id)}">Права</button>
        </div>
      `
      : '';

    if (state.devViewMode === 'list') {
      container.innerHTML = `${readonlyStrip}${renderClickUpListHtml(tasks, branchAccess, editable)}`;
      return;
    }

    const colsHtml = STATUS_COLUMNS.map((col) => {
      const colTasks = tasks.filter((t) => t.status === col.id);
      const cardsHtml = colTasks.length
        ? colTasks.map((t) => renderBoardCardHtml(t, branchAccess)).join('')
        : `<div style="padding:18px 8px;text-align:center;font-size:11.5px;color:var(--text-muted)">Нет задач</div>`;

      return `
        <section class="cu-column" style="--col-color:${col.color}">
          <div class="cu-col-header">
            <div class="cu-col-top">
              <span class="cu-status-badge" style="background:${col.color}">${esc(col.title)}</span>
              <span class="cu-col-count">${colTasks.length}</span>
            </div>
            ${col.subtitle ? `<div class="cu-col-sub">${esc(col.subtitle)}</div>` : ''}
          </div>
          <div class="cu-cards">${cardsHtml}</div>
        </section>
      `;
    }).join('');

    container.innerHTML = `${readonlyStrip}<div class="cu-board">${colsHtml}</div>`;
  }

  function renderBoardCardHtml(task, branchAccess) {
    const srv = getActiveServer();
    const taskAccess = getEffectiveAccess(task, state.activeRoleId);
    const effectiveEdit = canEdit(branchAccess) && canEdit(taskAccess);
    const assignee = getUser(task.assigneeId);
    const isAiReview = task.status === 'ai_review' && task.aiProposal;

    const firstKbId = (task.linkedKbIds || [])[0];
    const firstKb = firstKbId
      ? ((srv.knowledgeBase && srv.knowledgeBase.articles) || []).find((a) => a.id === firstKbId)
      : null;
    const kbShort = firstKb ? firstKb.title.split('—')[0].trim() : '';

    if (isAiReview) {
      const mClass = getModelClass(task.aiProposal.agentModel);
      return `
        <article class="cu-card is-ai-review ${task._fresh ? 'highlight-fresh' : ''}" data-open-task="${esc(task.id)}">
          <div class="cu-card-top">
            <div class="cu-code-group">
              <span class="cu-task-code">${esc(task.code)}</span>
              ${task.source === 'mcp' ? `<span class="mcp-chip">MCP</span>` : ''}
            </div>
            <span class="model-badge ${mClass}" title="${esc(task.aiProposal.agentModel)}">${esc(shortModelLabel(task.aiProposal.agentModel))}</span>
          </div>

          <h3 class="cu-card-title">${esc(task.title)}</h3>
          <p class="cu-ai-summary">${esc(task.aiProposal.summary)}</p>
          <div class="cu-diff-line" title="${esc(task.aiProposal.repoDiffSummary)}">${esc(task.aiProposal.repoDiffSummary)}</div>

          <div class="cu-approval-row" data-stop-card-click="1">
            <button type="button" class="btn btn-success-soft" data-approve-task="${esc(task.id)}" ${
        effectiveEdit ? '' : 'disabled title="Нужны права редактирования"'
      }>Одобрить</button>
            <button type="button" class="btn btn-ghost" data-reject-task="${esc(task.id)}" ${
        effectiveEdit ? '' : 'disabled'
      }>Доработать</button>
          </div>
        </article>
      `;
    }

    return `
      <article class="cu-card ${task._fresh ? 'highlight-fresh' : ''}" data-open-task="${esc(task.id)}">
        <div class="cu-card-top">
          <div class="cu-code-group">
            <span class="cu-task-code">${esc(task.code)}</span>
            ${task.source === 'mcp' ? `<span class="mcp-chip">MCP</span>` : ''}
          </div>
          ${priorityFlagHtml(task.priority, false)}
        </div>

        <h3 class="cu-card-title">${esc(task.title)}</h3>

        <div class="cu-card-footer">
          ${
            firstKb
              ? `<button type="button" class="kb-link-quiet" data-open-kb="${esc(firstKb.id)}" data-stop-card-click="1" title="${esc(firstKb.title)}">${iconSvg('book', 11)} ${esc(kbShort)}</button>`
              : `<span></span>`
          }
          <div class="cu-card-meta">
            ${(task.comments || []).length ? `<span>${iconSvg('message', 11)} ${task.comments.length}</span>` : ''}
            <span class="avatar-circle sm" style="background:${esc(assignee.avatarColor)}" title="${esc(assignee.name)}">${esc(assignee.initials)}</span>
          </div>
        </div>
      </article>
    `;
  }

  function renderClickUpListHtml(tasks, branchAccess, editable) {
    const srv = getActiveServer();
    const groupsHtml = LIST_STATUS_ORDER.map((statusId) => {
      const col = STATUS_COLUMNS.find((c) => c.id === statusId);
      const groupTasks = tasks.filter((t) => t.status === statusId);
      const collapsed = state.collapsedListGroups.has(statusId);

      const rowsHtml = groupTasks.length
        ? groupTasks
            .map((t) => {
              const assignee = getUser(t.assigneeId);
              const taskAccess = getEffectiveAccess(t, state.activeRoleId);
              const effectiveEdit = canEdit(branchAccess) && canEdit(taskAccess);
              const firstKbId = (t.linkedKbIds || [])[0];
              const firstKb = firstKbId
                ? ((srv.knowledgeBase && srv.knowledgeBase.articles) || []).find((a) => a.id === firstKbId)
                : null;

              const actionsCell =
                t.status === 'ai_review'
                  ? `<div style="display:flex;gap:5px" data-stop-card-click="1">
                      <button type="button" class="btn btn-xs btn-success-soft" data-approve-task="${esc(t.id)}" ${effectiveEdit ? '' : 'disabled'}>Одобрить</button>
                      <button type="button" class="btn btn-xs btn-ghost" data-reject-task="${esc(t.id)}" ${effectiveEdit ? '' : 'disabled'}>Доработать</button>
                    </div>`
                  : `<span style="font-size:11.5px;color:var(--text-muted)">${(t.comments || []).length} комм.</span>`;

              return `
                <tr class="cu-list-row" data-open-task="${esc(t.id)}">
                  <td>
                    <div style="display:flex;align-items:center;gap:8px">
                      <span class="cu-task-code">${esc(t.code)}</span>
                      <span style="font-weight:600;color:var(--text-primary)">${esc(t.title)}</span>
                    </div>
                  </td>
                  <td>${t.source === 'mcp' ? `<span class="mcp-chip">MCP</span>` : `<span style="font-size:11.5px;color:var(--text-muted)">Человек</span>`}</td>
                  <td>
                    <div style="display:flex;align-items:center;gap:6px">
                      <span class="avatar-circle sm" style="background:${esc(assignee.avatarColor)}">${esc(assignee.initials)}</span>
                      <span style="font-size:12px;color:var(--text-secondary)">${esc(assignee.name.split(' ')[0])}</span>
                    </div>
                  </td>
                  <td>${priorityFlagHtml(t.priority, true)}</td>
                  <td data-stop-card-click="1">
                    ${
                      firstKb
                        ? `<button type="button" class="kb-link-quiet" style="max-width:140px" data-open-kb="${esc(firstKb.id)}">${iconSvg('book', 11)} ${esc(firstKb.title.split('—')[0].trim())}</button>`
                        : `<span style="color:var(--text-muted)">—</span>`
                    }
                  </td>
                  <td>${actionsCell}</td>
                </tr>
              `;
            })
            .join('')
        : `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:14px">Нет задач в этом статусе</td></tr>`;

      return `
        <section class="cu-list-group">
          <div class="cu-list-group-header" data-toggle-list-group="${esc(statusId)}">
            <div style="display:flex;align-items:center;gap:9px">
              <span class="tree-chevron ${collapsed ? 'collapsed' : ''}">${iconSvg('chevron', 12)}</span>
              <span class="cu-status-badge" style="background:${col.color}">${esc(col.title)}</span>
              <span class="cu-col-count">${groupTasks.length}</span>
              ${col.subtitle ? `<span class="cu-col-sub">· ${esc(col.subtitle)}</span>` : ''}
            </div>
          </div>
          ${
            collapsed
              ? ''
              : `
                <table class="cu-list-table">
                  <thead>
                    <tr>
                      <th style="width:38%">Задача</th>
                      <th>Источник</th>
                      <th>Ответственный</th>
                      <th>Приоритет</th>
                      <th>База знаний</th>
                      <th>Действия</th>
                    </tr>
                  </thead>
                  <tbody>${rowsHtml}</tbody>
                </table>
                <div class="cu-list-add-row">
                  <button type="button" class="btn btn-ghost btn-xs" data-inline-new-task="${esc(statusId)}" ${editable ? '' : 'disabled'}>
                    ${iconSvg('plus', 12)} Добавить задачу
                  </button>
                </div>
              `
          }
        </section>
      `;
    }).join('');

    return `<div class="cu-list-view">${groupsHtml}</div>`;
  }

  // =========================================================================
  // View B: Isolated AI Sandbox Board
  // =========================================================================

  function renderAiBoardView(container) {
    const srv = getActiveServer();
    const allAi = srv.aiTasks || [];
    const topics = Array.from(new Set(allAi.map((t) => t.topic)));
    let filtered = allAi.slice();

    if (state.aiTopicFilter !== 'all') filtered = filtered.filter((t) => t.topic === state.aiTopicFilter);
    if (state.aiModelFilter !== 'all') {
      filtered = filtered.filter((t) =>
        String(t.agentModel || '').toLowerCase().includes(state.aiModelFilter.toLowerCase())
      );
    }

    const doneCnt = allAi.filter((t) => t.status === 'completed').length;
    const runCnt = allAi.filter((t) => t.status === 'running').length;
    const queueCnt = allAi.filter((t) => t.status === 'queued').length;

    const visibleTopics =
      state.aiTopicFilter === 'all' ? topics : topics.filter((tp) => tp === state.aiTopicFilter);

    const sectionsHtml = visibleTopics
      .map((topic) => {
        const topicTasks = filtered.filter((t) => t.topic === topic);
        if (!topicTasks.length) return '';

        const cardsHtml = topicTasks
          .map((t) => {
            const mClass = getModelClass(t.agentModel);
            const statusText =
              t.status === 'completed' ? 'Выполнено' : t.status === 'running' ? 'В работе' : 'В очереди';
            const kbArt = ((srv.knowledgeBase && srv.knowledgeBase.articles) || []).find(
              (a) => a.title === t.kbUpdatedTitle
            );

            return `
              <article class="ai-task-card ${t._fresh ? 'highlight-fresh' : ''}">
                <div class="cu-card-top">
                  <div class="cu-code-group">
                    <span class="cu-task-code">${esc(t.code)}</span>
                    <span class="model-badge ${mClass}">${esc(t.agentModel)}</span>
                  </div>
                  <span class="ai-status-${esc(t.status)}" style="font-size:11px;font-weight:600">${statusText} · ${esc(t.duration)}</span>
                </div>
                <h3 class="cu-card-title">${esc(t.title)}</h3>
                <p class="cu-ai-summary">${esc(t.summary)}</p>
                <div class="cu-card-footer">
                  <div style="display:flex;align-items:center;gap:8px;min-width:0">
                    ${t.repoCommit ? `<span class="commit-pill">#${esc(t.repoCommit)}</span>` : ''}
                    ${
                      kbArt
                        ? `<button type="button" class="kb-link-quiet" style="max-width:155px" data-open-kb="${esc(kbArt.id)}">${iconSvg('book', 11)} ${esc(kbArt.title.split('—')[0].trim())}</button>`
                        : ''
                    }
                  </div>
                  ${
                    t.linkedDevTaskCode
                      ? `<button type="button" class="kb-link-quiet" style="color:var(--cu-purple-text);font-weight:600" data-jump-task-code="${esc(t.linkedDevTaskCode)}">→ ${esc(t.linkedDevTaskCode)}</button>`
                      : ''
                  }
                </div>
              </article>
            `;
          })
          .join('');

        return `
          <section class="ai-topic-section">
            <div class="ai-topic-header">
              <span>${esc(topic)}</span>
              <span style="color:var(--text-muted);font-weight:500">${topicTasks.length}</span>
            </div>
            <div class="ai-cards-grid">${cardsHtml}</div>
          </section>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="ai-inline-stats">
        <span>Изолировано для «${esc(srv.shortName)}» · <strong>${allAi.length} задач</strong> · ${doneCnt} готово · ${runCnt} в работе · ${queueCnt} в очереди</span>
        <div class="cu-filter-group">
          <button type="button" class="cu-filter-btn ${state.aiTopicFilter === 'all' ? 'active' : ''}" data-ai-topic="all">Все темы</button>
          ${topics
            .map(
              (tp) =>
                `<button type="button" class="cu-filter-btn ${state.aiTopicFilter === tp ? 'active' : ''}" data-ai-topic="${esc(tp)}">${esc(tp)}</button>`
            )
            .join('')}
        </div>
      </div>
      ${sectionsHtml || '<div style="padding:36px;text-align:center;color:var(--text-muted)">Нет AI-задач по фильтру.</div>'}
    `;
  }

  // =========================================================================
  // View C: ClickUp Docs Knowledge Base
  // =========================================================================

  function renderKbView(container) {
    const srv = getActiveServer();
    const kb = srv.knowledgeBase || { categories: [], articles: [] };
    const categories = kb.categories || [];
    const articles = kb.articles || [];
    const q = state.globalSearch.trim().toLowerCase();

    const filteredArticles = articles.filter((a) => {
      const catOk = state.kbCategoryFilter === 'all' || a.categoryId === state.kbCategoryFilter;
      if (!catOk) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        (a.summary || '').toLowerCase().includes(q) ||
        (a.tags || []).some((tg) => tg.toLowerCase().includes(q))
      );
    });

    let activeArticle =
      articles.find((a) => a.id === state.activeKbArticleId) || filteredArticles[0] || articles[0];
    if (activeArticle) state.activeKbArticleId = activeArticle.id;

    const catsHtml = `
      <button type="button" class="cu-docs-cat ${state.kbCategoryFilter === 'all' ? 'active' : ''}" data-kb-cat="all">
        <span>Все страницы</span>
        <span style="color:var(--text-muted)">${articles.length}</span>
      </button>
      ${categories
        .map((cat) => {
          const cnt = articles.filter((a) => a.categoryId === cat.id).length;
          return `
            <button type="button" class="cu-docs-cat ${state.kbCategoryFilter === cat.id ? 'active' : ''}" data-kb-cat="${esc(cat.id)}">
              <span>${esc(cat.name)}</span>
              <span style="color:var(--text-muted)">${cnt}</span>
            </button>
          `;
        })
        .join('')}
    `;

    const listHtml = filteredArticles.length
      ? filteredArticles
          .map((art) => {
            const active = activeArticle && art.id === activeArticle.id ? 'active' : '';
            return `
              <button type="button" class="cu-doc-item ${active}" data-select-kb="${esc(art.id)}">
                <div class="cu-doc-item-title">${esc(art.title)}</div>
                <div class="cu-doc-item-meta">
                  <span>${esc(art.updatedAt)}</span>
                  ${art._justUpdated ? `<span class="badge-updated-live">Обновлено</span>` : ''}
                </div>
              </button>
            `;
          })
          .join('')
      : `<div style="padding:10px 4px;font-size:12px;color:var(--text-muted)">Ничего не найдено</div>`;

    container.innerHTML = `
      <div class="cu-docs-layout">
        <aside class="cu-docs-outline">
          <div class="cu-section-label" style="padding:2px 6px">Docs · ${esc(srv.shortName)}</div>
          <div style="display:flex;flex-direction:column;gap:2px">${catsHtml}</div>
          <div class="cu-docs-list">${listHtml}</div>
        </aside>
        <article class="cu-doc-page">
          ${activeArticle ? renderKbArticleHtml(activeArticle) : '<p>Выберите страницу.</p>'}
        </article>
      </div>
    `;
  }

  function renderKbArticleHtml(art) {
    const srv = getActiveServer();
    const kb = srv.knowledgeBase || { categories: [], articles: [] };
    const cat = (kb.categories || []).find((c) => c.id === art.categoryId);

    const metaHtml = art.meta
      ? `
        <div class="event-meta-grid">
          <div><div class="event-meta-label">Срок проведения</div><div class="event-meta-value">${esc(art.meta.dates)}</div></div>
          <div><div class="event-meta-label">Количество игроков</div><div class="event-meta-value">${esc(art.meta.playersCount)}</div></div>
          <div><div class="event-meta-label">Зачем нужен был ивент</div><div class="event-meta-value">${esc(art.meta.goal)}</div></div>
          <div><div class="event-meta-label">Итоги и выводы</div><div class="event-meta-value">${esc(art.meta.outcome)}</div></div>
        </div>
      `
      : '';

    let recipeHtml = '';
    if (art.recipeTable && art.recipeTable.rows) {
      const headers = art.recipeTable.headers.map((h) => `<th>${esc(h)}</th>`).join('');
      const rows = art.recipeTable.rows
        .map((row) => {
          const rowClass = row.updatedByAi ? 'row-updated-by-ai' : row.flagged ? 'row-unfair' : '';
          const cells = row.cells
            .map((cell, idx) => {
              if (row.updatedByAi && row._previousCells && row._previousCells[idx] !== cell) {
                const badge =
                  idx === row.cells.length - 1
                    ? `<span class="badge-updated-live" style="margin-left:6px">Обновлено агентом</span>`
                    : '';
                return `<td><span class="old-val-strike">${esc(row._previousCells[idx])}</span><span class="new-val-green">${esc(cell)}</span>${badge}</td>`;
              }
              if (row.flagged && idx === row.cells.length - 1) {
                return `<td><span style="color:var(--cu-red-text);font-weight:600">${esc(cell)}</span></td>`;
              }
              return `<td>${esc(cell)}</td>`;
            })
            .join('');
          return `<tr class="${rowClass}">${cells}</tr>`;
        })
        .join('');

      const matchingScen = (srv.agentDemoScenarios || []).find(
        (s) => s.mutations && s.mutations.kbUpdate && s.mutations.kbUpdate.articleId === art.id && s.mutations.kbUpdate.recipeRowId
      );

      recipeHtml = `
        <section class="kb-section">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <h3>Таблица параметров и рецептов (живой синк)</h3>
            ${
              matchingScen && !srv._executedScenarios.has(matchingScen.id)
                ? `<button type="button" class="btn btn-xs btn-primary" data-run-scenario="${esc(matchingScen.id)}">✦ Поправить через ИИ</button>`
                : ''
            }
          </div>
          <div class="kb-table-wrap">
            <table class="kb-table">
              <thead><tr>${headers}</tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </section>
      `;
    }

    const materialsHtml =
      art.materials && art.materials.length
        ? `
          <section class="kb-section">
            <h3>Материалы и компоненты</h3>
            <div class="kb-two-col-list">
              ${art.materials
                .map(
                  (m) => `
                <div>
                  <div style="font-size:13px;font-weight:600;color:var(--text-primary)">${esc(m.name)} <span style="color:var(--text-muted);font-weight:500">· ${esc(m.tier)}</span></div>
                  <div style="font-size:12px;color:var(--text-secondary)">${esc(m.source)} — ${esc(m.note)}</div>
                </div>
              `
                )
                .join('')}
            </div>
          </section>
        `
        : '';

    const stationsHtml =
      art.stations && art.stations.length
        ? `
          <section class="kb-section">
            <h3>Станции и модули</h3>
            <div class="kb-two-col-list">
              ${art.stations
                .map(
                  (st) => `
                <div>
                  <div style="font-size:13px;font-weight:600;color:var(--text-primary)">${esc(st.name)} <span style="color:var(--text-muted);font-weight:500">· ${esc(st.power)}</span></div>
                  <div style="font-size:12px;color:var(--text-secondary)">${esc(st.role)}</div>
                </div>
              `
                )
                .join('')}
            </div>
          </section>
        `
        : '';

    const timelineHtml =
      art.timeline && art.timeline.length
        ? `
          <section class="kb-section">
            <h3>Хроника</h3>
            <div style="display:flex;flex-direction:column;gap:9px;border-left:2px solid var(--border-card);padding-left:14px">
              ${art.timeline
                .map(
                  (tl) => `
                <div>
                  <div style="font-size:12px;font-weight:650;color:var(--cu-purple-text)">${esc(tl.day)}</div>
                  <div style="font-size:13px;color:var(--text-secondary)">${esc(tl.text)}</div>
                </div>
              `
                )
                .join('')}
            </div>
          </section>
        `
        : '';

    const painPointsHtml =
      art.painPoints && art.painPoints.length
        ? `
          <section class="kb-section">
            <h3>История проблем комьюнити</h3>
            <div style="display:flex;flex-direction:column;gap:11px">
              ${art.painPoints
                .map(
                  (pp) => `
                <div style="border-left:2.5px solid ${pp.severity === 'high' ? '#ef4444' : pp.severity === 'medium' ? '#f59e0b' : '#3b82f6'};padding-left:12px">
                  <div style="font-size:13px;font-weight:600;color:var(--text-primary)">${esc(pp.title)} <span style="font-size:11.5px;color:var(--text-muted);font-weight:500">· ${esc(pp.status)}</span></div>
                  <div style="font-size:12.5px;color:var(--text-secondary)">${esc(pp.context)}</div>
                </div>
              `
                )
                .join('')}
            </div>
          </section>
        `
        : '';

    const sectionsHtml = (art.sections || [])
      .map((sec) => `<section class="kb-section"><h3>${esc(sec.heading)}</h3><p>${esc(sec.body)}</p></section>`)
      .join('');

    const aiLinksHtml =
      art.aiContextLinks && art.aiContextLinks.length
        ? `
          <section class="kb-section">
            <div class="cu-ai-callout">
              <div class="cu-ai-callout-title"><span class="cu-sparkle-grad">✦</span> Контекст и связи для ИИ-агентов</div>
              ${art.aiContextLinks
                .map((lnk) => {
                  const targetArt = (kb.articles || []).find((a) => a.id === lnk.targetArticleId);
                  const isSelf = lnk.targetArticleId === art.id;
                  const scenMatch = (srv.agentDemoScenarios || []).find((s) =>
                    lnk.futureFeature.toLowerCase().includes('пушка')
                      ? s.id === 'sc-cannon-design'
                      : lnk.futureFeature.toLowerCase().includes('алкоголь')
                      ? s.id === 'sc-alcohol-cooking'
                      : false
                  );

                  return `
                    <div class="ai-link-row">
                      <div>
                        <div style="font-size:13px;font-weight:600;color:var(--text-primary)">
                          ${esc(lnk.futureFeature)} <span style="color:var(--cu-purple-text);font-weight:550">→ ${esc(lnk.relation)}</span>
                        </div>
                        <div style="font-size:12.5px;color:var(--text-secondary)">${esc(lnk.hint)}</div>
                      </div>
                      <div style="display:flex;gap:6px;flex-shrink:0">
                        ${scenMatch ? `<button type="button" class="btn btn-xs btn-primary" data-run-scenario="${esc(scenMatch.id)}">Спросить ИИ</button>` : ''}
                        ${targetArt && !isSelf ? `<button type="button" class="btn btn-xs" data-open-kb="${esc(targetArt.id)}">Открыть</button>` : ''}
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </section>
        `
        : '';

    const historyHtml = `
      <section class="kb-section">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <h3>Авто-синхронизация из Git</h3>
          <span class="mono" style="font-size:11px;color:var(--text-muted)">${esc(art.repoPath || '')}</span>
        </div>
        <div>
          ${(art.autoUpdateHistory || [])
            .map((entry) => {
              const mClass = getModelClass(entry.agentModel);
              return `
                <div class="auto-update-entry ${entry._isNew ? 'is-new' : ''}">
                  <span class="commit-pill">#${esc(entry.commit)}</span>
                  <span class="model-badge ${mClass}">${esc(entry.agentModel)}</span>
                  <span style="flex:1;color:var(--text-secondary)">${esc(entry.summary)}</span>
                  <span style="font-size:11px;color:var(--text-muted);white-space:nowrap">${esc(entry.date)}</span>
                </div>
              `;
            })
            .join('')}
        </div>
      </section>
    `;

    return `
      <header class="cu-doc-header">
        <div class="cu-doc-cover-row">
          <span>ClickUp Docs / ${cat ? esc(cat.name) : ''}</span>
          <span>Обновлено: ${esc(art.updatedAt)} · ${esc(art.updatedBy)}</span>
        </div>
        <div class="cu-doc-icon-badge">${iconSvg(cat ? cat.icon : 'book', 17)}</div>
        <h2 class="cu-doc-title">${esc(art.title)}</h2>
        <p class="cu-doc-summary">${esc(art.summary)}</p>
      </header>

      ${metaHtml}
      ${recipeHtml}
      ${materialsHtml}
      ${stationsHtml}
      ${timelineHtml}
      ${painPointsHtml}
      ${sectionsHtml}
      ${aiLinksHtml}
      ${historyHtml}
    `;
  }

  // =========================================================================
  // View D: Team Chat & Activity
  // =========================================================================

  function renderChatMessageHtml(msg) {
    const author = getUser(msg.authorId);
    const role = getRole(author.roleId);
    return `
      <div class="chat-msg">
        <span class="avatar-circle sm ${author.isAI ? 'ai-avatar' : ''}" style="background:${esc(author.avatarColor)};margin-top:2px">${esc(author.initials)}</span>
        <div class="chat-msg-body">
          <div class="chat-msg-meta">
            <span class="chat-author">${esc(author.name)}</span>
            ${
              author.isAI
                ? `<span class="model-badge ${getModelClass(msg.modelTag || author.name)}">${esc(msg.modelTag || 'AI')}</span>`
                : `<span style="font-size:11px;color:var(--text-muted)">${esc(role.name)}</span>`
            }
            <span class="chat-time">${esc(msg.time)}</span>
          </div>
          <div class="chat-text">${formatInlineMd(msg.text)}</div>
          ${
            msg.linkedTaskCode || msg.linkedKbId
              ? `<div style="display:flex;gap:10px;margin-top:4px">
                  ${
                    msg.linkedTaskCode
                      ? `<button type="button" class="kb-link-quiet" style="color:var(--cu-purple-text);font-weight:600" data-jump-task-code="${esc(msg.linkedTaskCode)}">→ ${esc(msg.linkedTaskCode)}</button>`
                      : ''
                  }
                  ${
                    msg.linkedKbId
                      ? `<button type="button" class="kb-link-quiet" data-open-kb="${esc(msg.linkedKbId)}">${iconSvg('book', 11)} Статья БЗ</button>`
                      : ''
                  }
                </div>`
              : ''
          }
        </div>
      </div>
    `;
  }

  function renderChatView(container, loc, branchAccess) {
    const srv = getActiveServer();
    const canWrite = canComment(branchAccess);
    const messagesHtml = (srv.teamChat || []).map(renderChatMessageHtml).join('');
    const activityHtml = (srv._activityLog || [])
      .map(
        (act) => `
        <div class="activity-item">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
            ${act.model ? `<span class="model-badge ${getModelClass(act.model)}">${esc(act.model)}</span>` : `<span class="mcp-chip">MCP</span>`}
            <span style="font-size:10.5px;color:var(--text-muted)">${esc(act.time)}</span>
          </div>
          <div style="color:var(--text-secondary)">${esc(act.text)}</div>
        </div>
      `
      )
      .join('');

    container.innerHTML = `
      <div class="chat-view-grid">
        <section class="chat-main-card">
          <div class="card-pane-header">
            <span># ${esc(loc.branch.name)}</span>
            <span style="font-weight:450;color:var(--text-muted)">${esc(srv.shortName)}</span>
          </div>
          <div class="chat-messages-scroll">${messagesHtml}</div>
          <div class="cu-brain-dock">
            <form class="cu-composer-form" id="main-chat-form">
              <div class="cu-composer-wrap">
                <input id="main-chat-input" type="text" placeholder="${
                  canWrite ? 'Написать в командный чат...' : 'Только чтение для текущей роли'
                }" ${canWrite ? '' : 'disabled'} />
                <button type="submit" class="btn btn-primary btn-sm" ${canWrite ? '' : 'disabled'}>Отправить</button>
              </div>
            </form>
          </div>
        </section>

        <aside class="activity-side-card">
          <div class="card-pane-header"><span>События · ${esc(srv.shortName)}</span></div>
          <div class="activity-list">${activityHtml}</div>
        </aside>
      </div>
    `;
  }

  // =========================================================================
  // Right Drawer: Antigravity Model Dropdown + Full Embedded Antigravity Widget
  // =========================================================================

  function renderRightPanel() {
    const srv = getActiveServer();
    document.querySelectorAll('.cu-brain-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.rightTab === state.rightTab);
    });
    const agentPane = document.getElementById('right-tab-agent');
    const chatPane = document.getElementById('right-tab-chat');
    if (agentPane) agentPane.classList.toggle('active', state.rightTab === 'agent');
    if (chatPane) chatPane.classList.toggle('active', state.rightTab === 'chat');

    const chatCountEl = document.getElementById('chat-tab-count');
    if (chatCountEl) chatCountEl.textContent = String((srv.teamChat || []).length);

    // 1. Model Dropdown Trigger & Grouped Menu
    const activeModel = getActiveModel();
    const modelBtn = document.getElementById('model-dropdown-btn');
    const modelMenu = document.getElementById('model-dropdown-menu');
    const modelOpen = state.openPopover === 'model';
    const isWidgetMode = Boolean(activeModel && activeModel.requiresGoogleAuth);

    if (modelBtn && activeModel) {
      modelBtn.setAttribute('aria-expanded', String(modelOpen));
      modelBtn.innerHTML = `
        <span class="cu-model-trigger-left">
          <span class="role-dot" style="background:${esc(activeModel.color)}"></span>
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${isWidgetMode ? '🚀 ' : '✦ '}${esc(activeModel.name)}</span>
          <span class="cu-effort-badge">${esc(state.activeEffort)}</span>
        </span>
        ${iconSvg('chevron', 13)}
      `;
    }

    if (modelMenu) {
      modelMenu.classList.toggle('hidden', !modelOpen);
      modelMenu.innerHTML = state.aiModelGroups
        .map(
          (grp) => `
          <div class="ag-model-group">
            <div class="ag-model-group-label">${esc(grp.label)}</div>
            ${(grp.models || [])
              .map((m) => {
                const isSelected = m.id === state.activeModelId;
                return `
                  <div class="ag-model-row ${isSelected ? 'active' : ''}" data-pick-model="${esc(m.id)}">
                    <div class="ag-model-row-top">
                      <span class="ag-model-name-wrap">
                        <span class="role-dot" style="background:${esc(m.color)}"></span>
                        <span>${m.requiresGoogleAuth ? '🚀 ' : ''}${esc(m.name)}</span>
                      </span>
                      <span class="ag-model-tag">${esc(m.badge)}</span>
                    </div>
                    <div class="ag-effort-pills">
                      ${(m.efforts || [])
                        .map((eff) => {
                          const effActive = isSelected && state.activeEffort === eff;
                          return `<button type="button" class="ag-effort-pill ${effActive ? 'active' : ''}" data-pick-model="${esc(m.id)}" data-pick-effort="${esc(eff)}">${esc(eff)}</button>`;
                        })
                        .join('')}
                    </div>
                    <div class="ag-model-feats">
                      ${(m.features || []).map((f) => `<span>· ${esc(f)}</span>`).join('')}
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
        )
        .join('');
    }

    // 2. AI Feature Toggles Strip
    const togglesBar = document.getElementById('ai-feature-toggles-bar');
    if (togglesBar) {
      const icons = { kb: '📚', mcp: '🔌', web: '🌐', swarm: '🐝' };
      togglesBar.innerHTML = state.aiFeatureToggles
        .map(
          (ft) => `
          <button type="button" class="ai-feat-toggle ${ft.enabled ? 'active' : ''}" data-toggle-ai-feat="${esc(ft.id)}">
            ${icons[ft.id] || '•'} ${esc(ft.label)}
          </button>
        `
        )
        .join('');
    }

    // 3. Moderator RBAC lock check
    const aiLoc = findFirstBranchByType('ai-board') || findFirstBranchByType('dev-board');
    const aiLocked = aiLoc ? getBranchEffectiveAccess(aiLoc, state.activeRoleId) === 'none' : false;
    const currentRole = getRole(state.activeRoleId);

    const lockNoticeEl = document.getElementById('agent-rbac-lock');
    if (lockNoticeEl) {
      if (aiLocked) {
        lockNoticeEl.classList.remove('hidden');
        lockNoticeEl.innerHTML = `${iconSvg('lock', 13)}<span>ИИ-агент закрыт для роли «${esc(currentRole.name)}». Доступен «Чат команды».</span>`;
      } else {
        lockNoticeEl.classList.add('hidden');
      }
    }

    // 4. Full Embedded Antigravity Widget Shell (with Google Email Verification Gate!)
    const widgetShell = document.getElementById('antigravity-widget-shell');
    const agentFeedEl = document.getElementById('agent-feed');
    const bottomDock = document.getElementById('agent-bottom-dock');
    const widgetNeedsAuth = isWidgetMode && !state.userProfile.googleVerified && !aiLocked;

    if (widgetShell) {
      if (isWidgetMode && !aiLocked) {
        widgetShell.classList.remove('hidden');
        if (!state.userProfile.googleVerified) {
          widgetShell.innerHTML = `
            <div class="ag-widget-head">
              <span>🚀 ANTIGRAVITY EMBEDDED · CRM LACONIO</span>
              <span style="opacity:0.75">Google Auth</span>
            </div>
            <div class="ag-widget-body">
              <div class="ag-google-gate">
                <div style="font-size:12.5px;color:var(--text-primary);font-weight:600">
                  Доступ к встроенному Antigravity защищён
                </div>
                <div style="font-size:11.5px;color:var(--text-secondary)">
                  Подтвердите Google-почту команды, чтобы открыть встроенный виджет с прямым доступом к серверу <strong>${esc(srv.shortName)}</strong> и режиму Swarm.
                </div>
                <form id="ag-google-auth-form" style="display:flex;flex-direction:column;gap:8px">
                  <input id="ag-google-email-input" class="form-input" type="email" required value="${esc(state.userProfile.email)}" placeholder="team@laconio.gg" />
                  <button type="submit" class="ag-google-btn" ${state.googleAuthLoading ? 'disabled' : ''}>
                    ${state.googleAuthLoading ? '<span class="spinner-mini"></span><span>Проверка Google OAuth...</span>' : `${iconSvg('google', 15)}<span>Войти через Google</span>`}
                  </button>
                </form>
              </div>
            </div>
          `;
        } else {
          widgetShell.innerHTML = `
            <div class="ag-widget-head">
              <span>🚀 ANTIGRAVITY EMBEDDED · CRM LACONIO</span>
              <button type="button" id="ag-google-logout-btn" style="border:none;background:rgba(255,255,255,0.14);color:#fff;border-radius:4px;padding:2px 6px;font-size:10px;font-weight:600">Выйти</button>
            </div>
            <div class="ag-widget-body">
              <div class="ag-widget-status-strip">
                <span class="status-dot online"></span>
                <span>Подключён к ${esc(srv.serverStatus.repo)} · Swarm готов · MCP</span>
              </div>
              <div style="font-size:11px;color:var(--text-muted)">Аккаунт: <strong style="color:var(--text-primary)">${esc(state.userProfile.email)}</strong></div>
              <div class="cu-sparkle-chips">
                <button type="button" class="cu-sparkle-chip" data-widget-cmd="/swarm Проверить баланс сервера и обновить БЗ">/swarm</button>
                <button type="button" class="cu-sparkle-chip" data-widget-cmd="Правка плагина на ${esc(srv.shortName)}">Правка плагина</button>
                <button type="button" class="cu-sparkle-chip" data-widget-cmd="Синхронизировать всю Базу знаний с репозиторием">Обновить БЗ</button>
              </div>
            </div>
          `;
        }
      } else {
        widgetShell.classList.add('hidden');
      }
    }

    if (agentFeedEl) agentFeedEl.classList.toggle('hidden', widgetNeedsAuth);
    if (bottomDock) bottomDock.classList.toggle('hidden', widgetNeedsAuth);

    // 5. Quick Sparkle Scenario Chips
    const scenListEl = document.getElementById('agent-scenarios-list');
    if (scenListEl) {
      scenListEl.innerHTML = (srv.agentDemoScenarios || [])
        .map(
          (sc) => `
          <button type="button" class="cu-sparkle-chip" data-run-scenario="${esc(sc.id)}" title="${esc(sc.title)}" ${
            aiLocked || state.agentBusy ? 'disabled' : ''
          }>✦ ${esc(sc.shortLabel || sc.title)}</button>
        `
        )
        .join('');
    }

    const agentInput = document.getElementById('agent-input');
    const agentSendBtn = document.getElementById('agent-send-btn');
    if (agentInput) {
      agentInput.disabled = aiLocked || state.agentBusy;
      agentInput.placeholder = aiLocked
        ? `Недоступно для роли «${currentRole.name}»`
        : `Задача для ${srv.shortName} (${activeModel.name})...`;
    }
    if (agentSendBtn) agentSendBtn.disabled = aiLocked || state.agentBusy;

    // 6. Agent Feed
    if (agentFeedEl && !widgetNeedsAuth) {
      agentFeedEl.innerHTML = (srv._agentMessages || [])
        .map((m) => {
          if (m.role === 'user') return `<div class="agent-bubble user"><div>${esc(m.text)}</div></div>`;
          const mClass = getModelClass(m.modelName || m.modelId);
          const stepsHtml =
            m.steps && m.steps.length
              ? `
                <div class="trace-steps">
                  ${m.steps
                    .map((st) => {
                      const cls = st.state === 'done' ? 'done' : st.state === 'active' ? 'active' : '';
                      const ic =
                        st.state === 'done'
                          ? `<span style="color:var(--cu-green)">${iconSvg('check', 11)}</span>`
                          : st.state === 'active'
                          ? `<span class="spinner-mini"></span>`
                          : `<span style="width:5px;height:5px;border-radius:50%;background:var(--text-muted)"></span>`;
                      return `<div class="trace-step ${cls}"><span class="trace-icon">${ic}</span><span>${esc(st.title)}</span></div>`;
                    })
                    .join('')}
                </div>
              `
              : '';

          const actionsHtml =
            m.actions && m.actions.length
              ? `
                <div class="agent-result-actions">
                  ${m.actions
                    .map((a) => {
                      if (a.action === 'open-kb') return `<button type="button" class="btn btn-xs btn-primary" data-open-kb="${esc(a.value)}">${esc(a.label)}</button>`;
                      if (a.action === 'open-task') return `<button type="button" class="btn btn-xs btn-success-soft" data-open-task="${esc(a.value)}">${esc(a.label)}</button>`;
                      if (a.action === 'open-branch') return `<button type="button" class="btn btn-xs" data-branch-id="${esc(a.value)}">${esc(a.label)}</button>`;
                      return '';
                    })
                    .join('')}
                </div>
              `
              : '';

          return `
            <div class="agent-bubble assistant">
              <div class="agent-bubble-header">
                <span class="model-badge ${mClass}">${esc(m.modelName || 'Gemini 4 Neon')}</span>
                <span style="color:var(--text-muted)">${esc(m.time)}</span>
              </div>
              ${stepsHtml}
              ${m.text ? `<div>${formatInlineMd(m.text)}</div>` : ''}
              ${actionsHtml}
            </div>
          `;
        })
        .join('');
      agentFeedEl.scrollTop = agentFeedEl.scrollHeight;
    }

    // 7. Panel Chat Feed
    const panelChatFeed = document.getElementById('panel-chat-feed');
    if (panelChatFeed) {
      panelChatFeed.innerHTML = (srv.teamChat || []).map(renderChatMessageHtml).join('');
      panelChatFeed.scrollTop = panelChatFeed.scrollHeight;
    }

    const chatLoc = findFirstBranchByType('chat');
    const simUser = getCurrentSimUser();
    let canChatWrite = true;
    if (chatLoc) {
      const userOv = (chatLoc.branch.userOverrides || []).find((o) => o.userId === simUser.id);
      const chatAccess = userOv ? userOv.access : getBranchEffectiveAccess(chatLoc, state.activeRoleId);
      canChatWrite = canComment(chatAccess);
    }
    const panelInput = document.getElementById('panel-chat-input');
    const panelSend = document.getElementById('panel-chat-send-btn');
    if (panelInput) {
      panelInput.disabled = !canChatWrite;
      panelInput.placeholder = canChatWrite ? 'Написать команде...' : `Чат недоступен для роли «${currentRole.name}»`;
    }
    if (panelSend) panelSend.disabled = !canChatWrite;
  }

  // =========================================================================
  // Live AI Scenario Execution (Scoped to Active Server!)
  // =========================================================================

  function runAgentScenario(scenarioId) {
    if (state.agentBusy) return;
    const srv = getActiveServer();
    const aiLoc = findFirstBranchByType('ai-board') || findFirstBranchByType('dev-board');
    if (aiLoc && getBranchEffectiveAccess(aiLoc, state.activeRoleId) === 'none') {
      showToast(`ИИ-агент закрыт для роли «${getRole(state.activeRoleId).name}»`, 'warning');
      return;
    }
    const scenario = (srv.agentDemoScenarios || []).find((s) => s.id === scenarioId);
    if (!scenario) return;

    const model = getActiveModel();
    if (model.requiresGoogleAuth && !state.userProfile.googleVerified) {
      state.rightPanelOpen = true;
      state.rightTab = 'agent';
      renderAll();
      showToast('Подтвердите Google-почту во встроенном Antigravity виджете', 'warning');
      return;
    }

    state.rightPanelOpen = true;
    state.rightTab = 'agent';
    state.agentBusy = true;

    const modelDisplay = `${model.name} (${state.activeEffort})`;
    srv._agentMessages.push({
      id: `ag-u-${Date.now()}`,
      role: 'user',
      time: 'Только что',
      text: scenario.prompt
    });

    const assistantMsg = {
      id: `ag-a-${Date.now()}`,
      role: 'assistant',
      modelId: model.id,
      modelName: modelDisplay,
      time: 'Только что',
      steps: scenario.steps.map((s, idx) => ({
        title: s.title,
        state: idx === 0 ? 'active' : 'pending'
      })),
      text: '',
      actions: []
    };
    srv._agentMessages.push(assistantMsg);
    renderAll();

    let stepIdx = 0;
    const tick = () => {
      if (stepIdx < assistantMsg.steps.length) {
        assistantMsg.steps[stepIdx].state = 'done';
        stepIdx += 1;
        if (stepIdx < assistantMsg.steps.length) {
          assistantMsg.steps[stepIdx].state = 'active';
          renderRightPanel();
          setTimeout(tick, 360);
          return;
        }
      }

      const actions = applyScenarioMutations(srv, scenario, model);
      assistantMsg.text = scenario.responseSummary;
      assistantMsg.actions = actions;
      srv._executedScenarios.add(scenario.id);
      state.agentBusy = false;
      renderAll();

      const primary = actions[0];
      showToast(
        `${model.name}: ${scenario.shortLabel || scenario.title} — обновлено`,
        'success',
        primary ? primary.label : null,
        primary
          ? () => {
              if (primary.action === 'open-kb') openKbArticle(primary.value);
              else if (primary.action === 'open-task') {
                const devBr = findFirstBranchByType('dev-board');
                if (devBr) selectBranch(devBr.branch.id);
                openTaskDetailModal(primary.value);
              }
            }
          : null
      );
    };
    setTimeout(tick, 360);
  }

  function applyScenarioMutations(srv, scenario, model) {
    const mut = scenario.mutations || {};
    const actions = [];

    if (mut.kbUpdate) {
      const art = ((srv.knowledgeBase && srv.knowledgeBase.articles) || []).find(
        (a) => a.id === mut.kbUpdate.articleId
      );
      if (art) {
        if (mut.kbUpdate.recipeRowId && mut.kbUpdate.updatedCells && art.recipeTable) {
          const row = art.recipeTable.rows.find((r) => r.id === mut.kbUpdate.recipeRowId);
          if (row) {
            if (!row._previousCells) row._previousCells = row.cells.slice();
            row.cells = mut.kbUpdate.updatedCells.slice();
            row.flagged = false;
            row.updatedByAi = true;
          }
        }
        if (mut.kbUpdate.logEntry) {
          art.autoUpdateHistory = art.autoUpdateHistory || [];
          art.autoUpdateHistory.unshift({
            commit: mut.kbUpdate.logEntry.commit,
            agentModel: model.name,
            date: 'Только что',
            summary: mut.kbUpdate.logEntry.summary,
            filesChanged: mut.kbUpdate.logEntry.filesChanged || [],
            _isNew: true
          });
        }
        art.updatedAt = 'Только что';
        art.updatedBy = `${model.name}`;
        art._justUpdated = true;
        actions.push({ label: `Docs: ${art.title.split('—')[0].trim()}`, action: 'open-kb', value: art.id });
      }
    }

    if (mut.devTaskUpdate) {
      const t = (srv.devTasks || []).find((dt) => dt.id === mut.devTaskUpdate.taskId);
      if (t) {
        t.status = mut.devTaskUpdate.newStatus || 'ai_review';
        t._fresh = true;
        t.aiProposal = Object.assign({}, mut.devTaskUpdate.aiProposal, {
          agentModel: model.name,
          awaitingHumanApproval: true
        });
        t.comments = t.comments || [];
        t.comments.push({
          authorId: 'gemini-agent',
          time: 'Только что',
          text: `Правка применена (${model.name} · ${state.activeEffort}) и синхронизирована с Docs. Жду одобрения разработчика.`
        });
        actions.push({ label: `Проверить ${t.code}`, action: 'open-task', value: t.id });
      }
    }

    if (mut.devTaskCreate) {
      const existing = (srv.devTasks || []).find((dt) => dt.id === mut.devTaskCreate.id);
      if (!existing) {
        const clone = JSON.parse(JSON.stringify(mut.devTaskCreate));
        clone._fresh = true;
        if (clone.aiProposal) clone.aiProposal.agentModel = model.name;
        srv.devTasks.unshift(clone);
      }
      actions.push({ label: `Проверить ${mut.devTaskCreate.code}`, action: 'open-task', value: mut.devTaskCreate.id });
    }

    if (mut.newAiTask) {
      const existingAi = (srv.aiTasks || []).find((at) => at.id === mut.newAiTask.id);
      const aiObj = Object.assign({}, mut.newAiTask, { agentModel: model.name, _fresh: true });
      if (!existingAi) srv.aiTasks.unshift(aiObj);
      else Object.assign(existingAi, aiObj);
      const aiBr = findFirstBranchByType('ai-board');
      if (aiBr) actions.push({ label: 'Уголок ИИ', action: 'open-branch', value: aiBr.branch.id });
    }

    srv._activityLog.unshift({
      id: `act-${Date.now()}`,
      time: 'Только что',
      model: model.name,
      text: `${scenario.shortLabel || scenario.title}: обновлена БЗ и отправлено на проверку.`
    });

    return actions;
  }

  function runCustomAgentPrompt(promptText) {
    if (state.agentBusy || !promptText.trim()) return;
    const srv = getActiveServer();
    const lower = promptText.toLowerCase();
    for (const sc of srv.agentDemoScenarios || []) {
      if (
        (sc.id === 'sc-rebalance-factory' && (lower.includes('каркас') || lower.includes('титан'))) ||
        (sc.id === 'sc-cannon-design' && lower.includes('пушк')) ||
        (sc.id === 'sc-alcohol-cooking' && (lower.includes('алкогол') || lower.includes('таверн')))
      ) {
        runAgentScenario(sc.id);
        return;
      }
    }

    state.agentBusy = true;
    const model = getActiveModel();
    const swarmEnabled = state.aiFeatureToggles.some((f) => f.id === 'swarm' && f.enabled) || lower.startsWith('/swarm');

    srv._agentMessages.push({
      id: `ag-u-${Date.now()}`,
      role: 'user',
      time: 'Только что',
      text: promptText.trim()
    });

    const assistantMsg = {
      id: `ag-a-${Date.now()}`,
      role: 'assistant',
      modelId: model.id,
      modelName: `${model.name} (${state.activeEffort})`,
      time: 'Только что',
      steps: [
        { title: `Чтение Docs сервера «${srv.shortName}»`, state: 'active' },
        { title: swarmEnabled ? 'Координация Swarm-воркеров по репозиторию' : `Проверка конфигов ${srv.serverStatus.host}`, state: 'pending' },
        { title: 'Фиксация результата в Уголке ИИ', state: 'pending' }
      ],
      text: '',
      actions: []
    };
    srv._agentMessages.push(assistantMsg);
    renderRightPanel();

    let idx = 0;
    const stepFn = () => {
      assistantMsg.steps[idx].state = 'done';
      idx += 1;
      if (idx < assistantMsg.steps.length) {
        assistantMsg.steps[idx].state = 'active';
        renderRightPanel();
        setTimeout(stepFn, 340);
        return;
      }

      const nextCode = `AI-${300 + (srv.aiTasks || []).length}`;
      srv.aiTasks.unshift({
        id: `ai-custom-${Date.now()}`,
        code: nextCode,
        topic: swarmEnabled ? 'Swarm-операции' : 'Прототипы фич',
        title: promptText.trim().slice(0, 68),
        agentModel: model.name,
        status: 'completed',
        duration: '8 сек',
        repoCommit: Math.random().toString(16).slice(2, 9),
        kbUpdatedTitle: ((srv.knowledgeBase && srv.knowledgeBase.articles && srv.knowledgeBase.articles[0]) || {}).title || null,
        summary: `Выполнено через ${model.name} (${state.activeEffort}) для сервера «${srv.shortName}».`,
        linkedDevTaskCode: null,
        _fresh: true
      });

      const aiBr = findFirstBranchByType('ai-board');
      assistantMsg.text = `Готово! Запрос обработан моделью **${model.name}** (\`${state.activeEffort}\`) в контексте **${srv.shortName}** и записан в Уголок ИИ как **${nextCode}**.`;
      assistantMsg.actions = aiBr ? [{ label: 'Открыть Уголок ИИ', action: 'open-branch', value: aiBr.branch.id }] : [];
      state.agentBusy = false;
      renderAll();
    };
    setTimeout(stepFn, 340);
  }

  // =========================================================================
  // Modals: Permissions, Task Detail, New Task, Profile, Space, New Server, New Branch
  // =========================================================================

  function openModal(modalObj) {
    state.openPopover = null;
    state.modal = modalObj;
    renderTopbar();
    renderMainCanvas();
    renderRightPanel();
    renderModal();
  }

  function openPermissionsModal(targetSpec) {
    openModal({ type: 'permissions', target: targetSpec });
  }

  function openTaskDetailModal(taskId) {
    openModal({ type: 'task-detail', taskId });
  }

  function openNewTaskModal(defaultStatus) {
    openModal({ type: 'new-task', defaultStatus: defaultStatus || 'backlog' });
  }

  function openProfileModal() {
    openModal({ type: 'profile', draftColor: state.userProfile.avatarColor });
  }

  function openSpaceModal(spaceId) {
    const srv = getActiveServer();
    const existing = spaceId ? (srv.spaces || []).find((s) => s.id === spaceId) : null;
    openModal({
      type: 'space',
      spaceId: spaceId || null,
      draftColor: existing ? getSpaceVisual(existing).color : '#7b68ee',
      draftPerms: existing
        ? JSON.parse(JSON.stringify(existing.permissions))
        : { owner: 'edit', partner: 'comment', coder: 'edit', designer: 'view', moderator: 'view' }
    });
  }

  function openNewServerModal() {
    openModal({ type: 'new-server', draftColor: '#3b82f6' });
  }

  function openNewBranchModal(spaceId, folderId) {
    openModal({ type: 'new-branch', spaceId, folderId });
  }

  function closeModal() {
    state.modal = null;
    const root = document.getElementById('modal-root');
    if (root) {
      root.classList.add('hidden');
      root.innerHTML = '';
    }
  }

  function resolvePermissionTarget(target) {
    const srv = getActiveServer();
    if (target.kind === 'space') {
      const sp = (srv.spaces || []).find((s) => s.id === target.spaceId);
      return { entity: sp, label: 'Пространство', name: sp ? sp.name : '' };
    }
    if (target.kind === 'folder') {
      const sp = (srv.spaces || []).find((s) => s.id === target.spaceId);
      const fl = sp && (sp.folders || []).find((f) => f.id === target.folderId);
      return { entity: fl, label: 'Папка', name: fl ? fl.name : '' };
    }
    if (target.kind === 'branch') {
      const loc = findBranchLocation(target.branchId);
      return { entity: loc.branch, label: 'Список / Ветка', name: loc.branch.name };
    }
    if (target.kind === 'task') {
      const task = (srv.devTasks || []).find((t) => t.id === target.taskId);
      return { entity: task, label: 'Задача', name: task ? `${task.code}: ${task.title}` : '' };
    }
    return null;
  }

  function renderModal() {
    const root = document.getElementById('modal-root');
    if (!root || !state.modal) return;
    root.classList.remove('hidden');

    if (state.modal.type === 'permissions') renderPermissionsModalHtml(root, state.modal.target);
    else if (state.modal.type === 'task-detail') renderTaskDetailModalHtml(root, state.modal.taskId);
    else if (state.modal.type === 'new-task') renderNewTaskModalHtml(root, state.modal.defaultStatus);
    else if (state.modal.type === 'profile') renderProfileModalHtml(root);
    else if (state.modal.type === 'space') renderSpaceModalHtml(root);
    else if (state.modal.type === 'new-server') renderNewServerModalHtml(root);
    else if (state.modal.type === 'new-branch') renderNewBranchModalHtml(root);
  }

  function renderProfileModalHtml(root) {
    const p = state.userProfile;
    const draftColor = state.modal.draftColor || p.avatarColor;
    const allModels = getAllModelsFlat();

    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <h2 class="modal-title">${iconSvg('cog', 16)} Настройки профиля</h2>
            <p class="modal-subtitle">Аккаунт, внешний вид и предпочтения CRM Laconio</p>
          </div>
          <button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button>
        </div>

        <form id="profile-settings-form">
          <div class="modal-body">
            <div style="display:flex;align-items:center;gap:14px">
              <span class="avatar-circle" style="width:44px;height:44px;font-size:15px;background:${esc(draftColor)}">${esc(computeInitials(p.name))}</span>
              <div style="flex:1">
                <div style="font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:6px">Цвет аватара</div>
                <div class="color-swatch-row">
                  ${SWATCH_COLORS_6.map(
                    (c) => `<button type="button" class="color-swatch-btn ${draftColor === c ? 'active' : ''}" style="background:${c}" data-pick-swatch="${c}"></button>`
                  ).join('')}
                </div>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-field">
                <label for="prof-name">Имя</label>
                <input id="prof-name" class="form-input" type="text" required value="${esc(p.name)}" />
              </div>
              <div class="form-field">
                <label for="prof-status">Статус</label>
                <select id="prof-status" class="form-select">
                  ${Object.entries(USER_STATUS_META)
                    .map(([k, v]) => `<option value="${k}" ${p.status === k ? 'selected' : ''}>${v.label}</option>`)
                    .join('')}
                </select>
              </div>
            </div>

            <!-- Google Account Sync Block -->
            <div class="cu-private-toggle-bar">
              <div style="display:flex;align-items:center;gap:9px">
                ${iconSvg('google', 16)}
                <div>
                  <div style="font-weight:600;color:var(--text-primary)">Google-аккаунт (Antigravity Widget)</div>
                  <div style="font-size:11.5px;color:${p.googleVerified ? 'var(--cu-green-text)' : 'var(--text-muted)'}">
                    ${p.googleVerified ? `Подтверждён: ${esc(p.email)}` : `Не подтверждён (${esc(p.email)})`}
                  </div>
                </div>
              </div>
              <button type="button" class="btn btn-xs ${p.googleVerified ? '' : 'btn-primary'}" id="profile-toggle-google-btn">
                ${p.googleVerified ? 'Отключить' : 'Подтвердить'}
              </button>
            </div>

            <div class="form-grid-2">
              <div class="form-field">
                <label for="prof-theme">Тема интерфейса</label>
                <select id="prof-theme" class="form-select">
                  <option value="light" ${state.theme === 'light' ? 'selected' : ''}>Светлая ClickUp</option>
                  <option value="dark" ${state.theme === 'dark' ? 'selected' : ''}>Тёмная ClickUp</option>
                </select>
              </div>
              <div class="form-field">
                <label for="prof-default-model">ИИ-модель по умолчанию</label>
                <select id="prof-default-model" class="form-select">
                  ${allModels
                    .map((m) => `<option value="${esc(m.id)}" ${p.defaultModelId === m.id ? 'selected' : ''}>${esc(m.name)}</option>`)
                    .join('')}
                </select>
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:6px">
              <label class="pref-toggle-row">
                <span>Уведомления о задачах ИИ на проверке</span>
                <input id="prof-pref-ai" type="checkbox" ${p.prefs.notifyAiApproval ? 'checked' : ''} />
              </label>
              <label class="pref-toggle-row">
                <span>Звук сообщений в командном чате</span>
                <input id="prof-pref-sound" type="checkbox" ${p.prefs.notifyChatSound ? 'checked' : ''} />
              </label>
              <label class="pref-toggle-row">
                <span>Компактные карточки на доске</span>
                <input id="prof-pref-compact" type="checkbox" ${p.prefs.compactCards ? 'checked' : ''} />
              </label>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" data-close-modal="1">Отмена</button>
            <button type="submit" class="btn btn-primary">Сохранить</button>
          </div>
        </form>
      </div>
    `;
  }

  function renderSpaceModalHtml(root) {
    const srv = getActiveServer();
    const isEdit = Boolean(state.modal.spaceId);
    const existing = isEdit ? (srv.spaces || []).find((s) => s.id === state.modal.spaceId) : null;
    const draftColor = state.modal.draftColor || '#7b68ee';
    const draftPerms = state.modal.draftPerms || {};

    const levels = [
      { id: 'none', label: 'Нет' },
      { id: 'view', label: 'Просмотр' },
      { id: 'comment', label: 'Коммент.' },
      { id: 'edit', label: 'Редакт.' }
    ];

    root.innerHTML = `
      <div class="modal-card wide">
        <div class="modal-header">
          <div>
            <h2 class="modal-title">${isEdit ? 'Редактировать пространство' : 'Создать пространство'}</h2>
            <p class="modal-subtitle">Сервер: ${esc(srv.name)} · ClickUp Space + права ролей</p>
          </div>
          <button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button>
        </div>

        <form id="space-editor-form">
          <div class="modal-body">
            <div class="form-grid-2">
              <div class="form-field">
                <label for="sp-name">Название пространства</label>
                <input id="sp-name" class="form-input" type="text" required value="${esc(existing ? existing.name : '')}" placeholder="Например: Экономика и донат" />
              </div>
              <div class="form-field">
                <label for="sp-letter">Короткая буква / метка (1–2 симв.)</label>
                <input id="sp-letter" class="form-input" type="text" maxlength="2" value="${esc(existing ? getSpaceVisual(existing).letter : '')}" placeholder="Э" />
              </div>
            </div>

            <div class="form-field">
              <label>Цвет пространства</label>
              <div class="color-swatch-row">
                ${SWATCH_COLORS_8.map(
                  (c) => `<button type="button" class="color-swatch-btn ${draftColor === c ? 'active' : ''}" style="background:${c}" data-pick-swatch="${c}"></button>`
                ).join('')}
              </div>
            </div>

            <div class="form-field">
              <label for="sp-desc">Описание</label>
              <input id="sp-desc" class="form-input" type="text" value="${esc(existing ? existing.description || '' : '')}" placeholder="За что отвечает это пространство..." />
            </div>

            ${
              !isEdit
                ? `<div class="form-field">
                    <label for="sp-init-branch">Стартовая ветка (создастся в папке «Основное»)</label>
                    <input id="sp-init-branch" class="form-input" type="text" value="Борда задач" />
                  </div>`
                : ''
            }

            <div>
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
                <div class="rbac-section-title" style="margin:0">Быстрые права по ролям</div>
                ${
                  isEdit
                    ? `<button type="button" class="btn btn-xs" data-open-perms="space" data-space-id="${esc(existing.id)}">${iconSvg('shield', 12)} Полная матрица + исключения</button>`
                    : ''
                }
              </div>
              <div class="rbac-rows">
                ${state.roles
                  .map((role) => {
                    const curLvl = role.isOwner ? 'edit' : draftPerms[role.id] || 'none';
                    return `
                      <div class="rbac-row">
                        <div class="rbac-entity">
                          <span class="role-dot" style="background:${esc(role.color)}"></span>
                          <span style="font-size:12.5px;font-weight:600">${esc(role.name)}</span>
                        </div>
                        <div class="rbac-segment">
                          ${levels
                            .map(
                              (lv) => `
                              <button type="button" class="rbac-seg-btn ${curLvl === lv.id ? `active-${lv.id}` : ''}"
                                      data-draft-space-perm="${esc(role.id)}" data-perm-level="${lv.id}"
                                      ${role.isOwner ? 'disabled' : ''}>${lv.label}</button>
                            `
                            )
                            .join('')}
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" data-close-modal="1">Отмена</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Сохранить изменения' : 'Создать пространство'}</button>
          </div>
        </form>
      </div>
    `;
  }

  function renderNewServerModalHtml(root) {
    const draftColor = state.modal.draftColor || '#3b82f6';
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <h2 class="modal-title">${iconSvg('plus', 16)} Подключить новый сервер</h2>
            <p class="modal-subtitle">Создаст полностью изолированное рабочее пространство (свои борды, БЗ и чат)</p>
          </div>
          <button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button>
        </div>
        <form id="new-server-form">
          <div class="modal-body">
            <div class="form-field">
              <label for="ns-name">Название сервера</label>
              <input id="ns-name" class="form-input" type="text" required placeholder="Например: Laconio SkyBlock (Сервер 4)" />
            </div>
            <div class="form-grid-2">
              <div class="form-field">
                <label for="ns-host">Локальный хост</label>
                <input id="ns-host" class="form-input mono" type="text" value="localhost:25568" />
              </div>
              <div class="form-field">
                <label for="ns-repo">Репозиторий</label>
                <input id="ns-repo" class="form-input mono" type="text" value="laconio-skyblock (main)" />
              </div>
            </div>
            <div class="form-field">
              <label>Цвет проекта</label>
              <div class="color-swatch-row">
                ${SWATCH_COLORS_6.map(
                  (c) => `<button type="button" class="color-swatch-btn ${draftColor === c ? 'active' : ''}" style="background:${c}" data-pick-swatch="${c}"></button>`
                ).join('')}
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" data-close-modal="1">Отмена</button>
            <button type="submit" class="btn btn-primary">Подключить сервер</button>
          </div>
        </form>
      </div>
    `;
  }

  function renderNewBranchModalHtml(root) {
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <h2 class="modal-title">${iconSvg('plus', 16)} Новая ветка в папке</h2>
            <p class="modal-subtitle">Добавит новую рабочую доску, страницу Docs или чат</p>
          </div>
          <button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button>
        </div>
        <form id="new-branch-form">
          <div class="modal-body">
            <div class="form-field">
              <label for="nb-name">Название ветки</label>
              <input id="nb-name" class="form-input" type="text" required placeholder="Например: Баланс боссов" />
            </div>
            <div class="form-field">
              <label for="nb-type">Тип ветки</label>
              <select id="nb-type" class="form-select">
                <option value="dev-board">Борда задач (Доска + Список)</option>
                <option value="kb">База знаний (ClickUp Docs)</option>
                <option value="chat">Канал чата</option>
              </select>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" data-close-modal="1">Отмена</button>
            <button type="submit" class="btn btn-primary">Создать ветку</button>
          </div>
        </form>
      </div>
    `;
  }

  function renderPermissionsModalHtml(root, target) {
    const resolved = resolvePermissionTarget(target);
    if (!resolved || !resolved.entity) {
      closeModal();
      return;
    }
    const entity = resolved.entity;
    entity.permissions = entity.permissions || {
      owner: 'edit',
      partner: 'view',
      coder: 'edit',
      designer: 'view',
      moderator: 'view'
    };
    entity.userOverrides = entity.userOverrides || [];

    const isPrivate = Object.entries(entity.permissions).some(([rId, lvl]) => rId !== 'owner' && lvl === 'none');

    const levels = [
      { id: 'none', label: 'Нет' },
      { id: 'view', label: 'Просмотр' },
      { id: 'comment', label: 'Коммент.' },
      { id: 'edit', label: 'Редакт.' }
    ];

    const roleRowsHtml = state.roles
      .map((role) => {
        const currentLvl = role.isOwner ? 'edit' : entity.permissions[role.id] || 'none';
        return `
          <div class="rbac-row">
            <div class="rbac-entity">
              <span class="role-dot" style="background:${esc(role.color)};width:8px;height:8px"></span>
              <div>
                <div style="font-weight:600;font-size:13px">${esc(role.name)}</div>
                <div style="font-size:10.5px;color:var(--text-muted)">${esc(role.badge)}</div>
              </div>
            </div>
            <div class="rbac-segment">
              ${levels
                .map(
                  (lv) => `
                  <button type="button" class="rbac-seg-btn ${currentLvl === lv.id ? `active-${lv.id}` : ''}"
                          data-set-role-perm="${esc(role.id)}" data-perm-level="${lv.id}"
                          ${role.isOwner ? 'disabled title="Владелец всегда имеет полный доступ"' : ''}>${lv.label}</button>
                `
                )
                .join('')}
            </div>
          </div>
        `;
      })
      .join('');

    const humanUsers = state.users.filter((u) => !u.isAI);
    const overridesHtml = entity.userOverrides.length
      ? entity.userOverrides
          .map((ov) => {
            const u = getUser(ov.userId);
            return `
              <div class="rbac-row">
                <div class="rbac-entity">
                  <span class="avatar-circle sm" style="background:${esc(u.avatarColor)}">${esc(u.initials)}</span>
                  <div>
                    <div style="font-weight:600;font-size:12.5px">${esc(u.name)}</div>
                    <div style="font-size:10.5px;color:var(--text-muted)">${esc(getRole(u.roleId).name)}</div>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:6px">
                  <div class="rbac-segment">
                    ${levels
                      .map(
                        (lv) => `
                        <button type="button" class="rbac-seg-btn ${ov.access === lv.id ? `active-${lv.id}` : ''}"
                                data-set-user-perm="${esc(ov.userId)}" data-perm-level="${lv.id}">${lv.label}</button>
                      `
                      )
                      .join('')}
                  </div>
                  <button type="button" class="cu-icon-btn" data-remove-user-perm="${esc(ov.userId)}" title="Удалить">${iconSvg('close', 13)}</button>
                </div>
              </div>
            `;
          })
          .join('')
      : `<div style="font-size:12px;color:var(--text-muted)">Индивидуальных исключений нет — действуют права ролей.</div>`;

    const availableUsers = humanUsers.filter((u) => !entity.userOverrides.some((ov) => ov.userId === u.id));

    root.innerHTML = `
      <div class="modal-card wide">
        <div class="modal-header">
          <div>
            <h2 class="modal-title">${iconSvg('shield', 16)} Поделиться и права доступа</h2>
            <p class="modal-subtitle">${esc(resolved.label)}: <strong style="color:var(--text-primary)">${esc(resolved.name)}</strong></p>
          </div>
          <button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button>
        </div>

        <div class="modal-body">
          <div class="cu-private-toggle-bar">
            <div style="display:flex;align-items:center;gap:8px">
              ${iconSvg('lock', 14)}
              <span><strong>Приватность (Discord RBAC):</strong> ${isPrivate ? 'Ограничено для части ролей' : 'Открыто всем ролям'}</span>
            </div>
            <button type="button" class="btn btn-xs" id="toggle-private-lock-btn">${isPrivate ? 'Открыть всем' : 'Сделать приватным'}</button>
          </div>

          <div>
            <div class="rbac-section-title">Права по ролям</div>
            <div class="rbac-rows">${roleRowsHtml}</div>
          </div>

          <div>
            <div class="rbac-section-title">Индивидуальные исключения (пользователи)</div>
            <div class="rbac-rows">${overridesHtml}</div>
            ${
              availableUsers.length
                ? `
                  <div class="override-add-row">
                    <select id="override-user-select" class="form-select" style="flex:1">
                      ${availableUsers.map((u) => `<option value="${esc(u.id)}">${esc(u.name)} (${esc(getRole(u.roleId).name)})</option>`).join('')}
                    </select>
                    <select id="override-level-select" class="form-select">
                      <option value="edit">Редактирование</option>
                      <option value="comment" selected>Комментарии</option>
                      <option value="view">Только просмотр</option>
                      <option value="none">Нет доступа</option>
                    </select>
                    <button type="button" class="btn btn-primary btn-sm" id="add-override-btn">+ Добавить</button>
                  </div>
                `
                : ''
            }
          </div>
        </div>

        <div class="modal-footer">
          <span style="font-size:11.5px;color:var(--text-muted);margin-right:auto">Изменения применяются в реальном времени.</span>
          <button type="button" class="btn btn-primary" data-close-modal="1">Готово</button>
        </div>
      </div>
    `;
  }

  function renderTaskDetailModalHtml(root, taskId) {
    const srv = getActiveServer();
    const task = (srv.devTasks || []).find((t) => t.id === taskId);
    if (!task) {
      closeModal();
      return;
    }

    const loc = findBranchLocation(state.activeBranchId);
    const branchAccess = getBranchEffectiveAccess(loc, state.activeRoleId);
    const taskAccess = getEffectiveAccess(task, state.activeRoleId);
    const editable = canEdit(branchAccess) && canEdit(taskAccess);
    const commentable = canComment(branchAccess) && canComment(taskAccess);
    const assignee = getUser(task.assigneeId);

    const linkedKbHtml = (task.linkedKbIds || [])
      .map((kbId) => {
        const art = ((srv.knowledgeBase && srv.knowledgeBase.articles) || []).find((a) => a.id === kbId);
        if (!art) return '';
        return `<button type="button" class="kb-link-chip" data-open-kb="${esc(kbId)}" data-close-after="1">${iconSvg('book', 11)} ${esc(art.title)}</button>`;
      })
      .join('');

    const aiBlockHtml = task.aiProposal
      ? `
        <div class="modal-ai-proposal">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <span class="model-badge ${getModelClass(task.aiProposal.agentModel)}">Предложение от ${esc(task.aiProposal.agentModel)}</span>
            <span style="font-size:11px;font-weight:600;color:var(--cu-amber-text)">${
              task.status === 'ai_review'
                ? 'Ожидает одобрения разработчика'
                : task.aiProposal.approvedBy
                ? `Одобрено: ${esc(task.aiProposal.approvedBy)}`
                : 'На доработке'
            }</span>
          </div>
          <div style="font-size:13px;color:var(--text-primary)">${esc(task.aiProposal.summary)}</div>
          <div class="cu-diff-line" style="white-space:normal">${esc(task.aiProposal.repoDiffSummary)}</div>
          ${task.aiProposal.kbUpdatePreview ? `<div style="font-size:12px;color:var(--text-secondary)"><strong>Docs превью:</strong> ${esc(task.aiProposal.kbUpdatePreview)}</div>` : ''}
          ${
            task.status === 'ai_review'
              ? `
                <div style="display:flex;gap:8px;margin-top:4px">
                  <button type="button" class="btn btn-success" data-approve-task="${esc(task.id)}" ${editable ? '' : 'disabled'}>Одобрить и закрыть</button>
                  <button type="button" class="btn" data-reject-task="${esc(task.id)}" ${editable ? '' : 'disabled'}>Вернуть на доработку</button>
                </div>
              `
              : ''
          }
        </div>
      `
      : '';

    const commentsHtml = (task.comments || []).length
      ? task.comments
          .map((c) => {
            const author = getUser(c.authorId);
            return `
              <div class="comment-item">
                <div class="chat-msg-meta">
                  <span class="avatar-circle sm ${author.isAI ? 'ai-avatar' : ''}" style="background:${esc(author.avatarColor)}">${esc(author.initials)}</span>
                  <span class="chat-author">${esc(author.name)}</span>
                  <span class="chat-time">${esc(c.time)}</span>
                </div>
                <div class="chat-text">${esc(c.text)}</div>
              </div>
            `;
          })
          .join('')
      : `<div style="font-size:12px;color:var(--text-muted)">Комментариев пока нет.</div>`;

    root.innerHTML = `
      <div class="modal-card wide">
        <div class="modal-header">
          <div>
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:5px">
              <span class="cu-task-code">${esc(task.code)}</span>
              ${task.source === 'mcp' ? `<span class="mcp-chip">Создано через MCP</span>` : `<span style="font-size:11px;color:var(--text-muted)">Создано человеком</span>`}
              ${priorityFlagHtml(task.priority, true)}
            </div>
            <h2 class="modal-title">${esc(task.title)}</h2>
          </div>
          <div style="display:flex;gap:6px">
            <button type="button" class="btn btn-xs" data-open-perms="task" data-task-id="${esc(task.id)}">${iconSvg('shield', 12)} Права</button>
            <button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button>
          </div>
        </div>

        <div class="modal-body">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;background:var(--bg-subtle);border-radius:8px">
            <div style="display:flex;align-items:center;gap:8px">
              <span class="avatar-circle sm" style="background:${esc(assignee.avatarColor)}">${esc(assignee.initials)}</span>
              <span style="font-size:12.5px;font-weight:600">${esc(assignee.name)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              <label style="font-size:12px;color:var(--text-muted)" for="detail-status-select">Статус:</label>
              <select id="detail-status-select" class="form-select" data-task-status-change="${esc(task.id)}" ${editable ? '' : 'disabled'}>
                ${STATUS_COLUMNS.map((col) => `<option value="${col.id}" ${task.status === col.id ? 'selected' : ''}>${esc(col.title)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div style="font-size:13.5px;color:var(--text-secondary);line-height:1.6">${esc(task.description)}</div>
          ${linkedKbHtml ? `<div><div class="rbac-section-title">Связанные страницы Docs</div><div style="display:flex;flex-wrap:wrap;gap:6px">${linkedKbHtml}</div></div>` : ''}
          ${aiBlockHtml}

          <div>
            <div class="rbac-section-title">Комментарии (${(task.comments || []).length})</div>
            <div class="comments-list">${commentsHtml}</div>
            <form id="task-comment-form" data-comment-task-id="${esc(task.id)}" style="margin-top:10px;display:flex;gap:8px">
              <input id="task-comment-input" class="form-input" style="flex:1" type="text"
                     placeholder="${commentable ? 'Добавить комментарий...' : 'Комментирование недоступно для роли'}"
                     ${commentable ? '' : 'disabled'} />
              <button type="submit" class="btn btn-primary btn-sm" ${commentable ? '' : 'disabled'}>Отправить</button>
            </form>
          </div>
        </div>
      </div>
    `;
  }

  function renderNewTaskModalHtml(root, defaultStatus) {
    const srv = getActiveServer();
    const humanUsers = state.users.filter((u) => !u.isAI);
    const kbOptions = (srv.knowledgeBase && srv.knowledgeBase.articles) || [];

    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <h2 class="modal-title">${iconSvg('plus', 16)} Новая задача · ${esc(srv.shortName)}</h2>
            <p class="modal-subtitle">Создайте вручную или симулируйте входящее событие через MCP</p>
          </div>
          <button type="button" class="cu-icon-btn" data-close-modal="1">${iconSvg('close', 16)}</button>
        </div>

        <form id="create-task-form">
          <div class="modal-body">
            <div class="form-field">
              <label for="nt-source">Источник</label>
              <select id="nt-source" class="form-select">
                <option value="human">Создано человеком</option>
                <option value="mcp">Симулировать входящую через MCP</option>
              </select>
            </div>
            <div class="form-field">
              <label for="nt-title">Название задачи</label>
              <input id="nt-title" class="form-input" type="text" required placeholder="Например: Оптимизировать расход пара в Прессе Т2" />
            </div>
            <div class="form-field">
              <label for="nt-desc">Описание</label>
              <textarea id="nt-desc" class="form-textarea" rows="3" placeholder="Детали задачи или MCP-алерта..."></textarea>
            </div>
            <div class="form-grid-2">
              <div class="form-field">
                <label for="nt-priority">Приоритет</label>
                <select id="nt-priority" class="form-select">
                  <option value="critical">Критично</option>
                  <option value="high" selected>Высокий</option>
                  <option value="medium">Средний</option>
                  <option value="low">Низкий</option>
                </select>
              </div>
              <div class="form-field">
                <label for="nt-assignee">Ответственный</label>
                <select id="nt-assignee" class="form-select">
                  ${humanUsers.map((u) => `<option value="${esc(u.id)}">${esc(u.name)}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="form-grid-2">
              <div class="form-field">
                <label for="nt-status">Статус</label>
                <select id="nt-status" class="form-select">
                  ${STATUS_COLUMNS.map((c) => `<option value="${c.id}" ${defaultStatus === c.id ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}
                </select>
              </div>
              <div class="form-field">
                <label for="nt-kb">Связать с Docs</label>
                <select id="nt-kb" class="form-select">
                  <option value="">Без привязки</option>
                  ${kbOptions.map((a) => `<option value="${esc(a.id)}">${esc(a.title)}</option>`).join('')}
                </select>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" data-close-modal="1">Отмена</button>
            <button type="submit" class="btn btn-primary">Создать задачу</button>
          </div>
        </form>
      </div>
    `;
  }

  // =========================================================================
  // Navigation, Server Switch & Task Actions
  // =========================================================================

  function switchServer(serverId) {
    const srv = state.servers.find((s) => s.id === serverId);
    if (!srv) return;
    state.activeServerId = srv.id;
    state.openPopover = null;
    state.devFilter = 'all';
    state.aiTopicFilter = 'all';
    state.aiModelFilter = 'all';
    state.kbCategoryFilter = 'all';

    // Select first dev-board or first branch in this server
    const firstDev = findFirstBranchByType('dev-board');
    if (firstDev) {
      state.activeBranchId = firstDev.branch.id;
      state.expandedSpaceId = firstDev.space.id;
    } else if (srv.spaces[0]) {
      state.expandedSpaceId = srv.spaces[0].id;
      const fl = srv.spaces[0].folders && srv.spaces[0].folders[0];
      if (fl && fl.branches && fl.branches[0]) state.activeBranchId = fl.branches[0].id;
    }
    const firstKbArt = srv.knowledgeBase && srv.knowledgeBase.articles && srv.knowledgeBase.articles[0];
    if (firstKbArt) state.activeKbArticleId = firstKbArt.id;

    showToast(`Переключён проект: ${srv.name}`, 'info');
    renderAll();
  }

  function selectBranch(branchId) {
    const loc = findBranchLocation(branchId);
    state.activeBranchId = loc.branch.id;
    state.expandedSpaceId = loc.space.id;
    state.openPopover = null;
    state.collapsedFolders.delete(loc.folder.id);

    if (loc.branch.type === 'kb') {
      if (loc.branch.articleId) state.activeKbArticleId = loc.branch.articleId;
      state.kbCategoryFilter = 'all';
    }
    if (loc.branch.type === 'dev-board') state.devFilter = 'all';
    renderAll();
  }

  function openKbArticle(articleId) {
    const srv = getActiveServer();
    state.activeKbArticleId = articleId;
    state.kbCategoryFilter = 'all';
    let targetBranchId = null;
    for (const sp of srv.spaces || []) {
      for (const fl of sp.folders || []) {
        for (const br of fl.branches || []) {
          if (br.type === 'kb' && br.articleId === articleId) targetBranchId = br.id;
        }
      }
    }
    if (!targetBranchId) {
      const anyKb = findFirstBranchByType('kb');
      targetBranchId = anyKb ? anyKb.branch.id : state.activeBranchId;
    }
    selectBranch(targetBranchId);
  }

  function approveTask(taskId) {
    const srv = getActiveServer();
    const task = (srv.devTasks || []).find((t) => t.id === taskId);
    if (!task) return;
    const simUser = getCurrentSimUser();
    task.status = 'done';
    task._fresh = true;
    if (task.aiProposal) {
      task.aiProposal.awaitingHumanApproval = false;
      task.aiProposal.approvedBy = simUser.name;
    }
    task.comments = task.comments || [];
    task.comments.push({ authorId: simUser.id, time: 'Только что', text: `Одобрено и закрыто разработчиком (${simUser.name}).` });
    srv._activityLog.unshift({
      id: `act-${Date.now()}`,
      time: 'Только что',
      model: task.aiProposal ? task.aiProposal.agentModel : null,
      text: `${simUser.name} одобрил и закрыл ${task.code}.`
    });
    showToast(`Задача ${task.code} одобрена и переведена в «Готово»`, 'success');
    renderAll();
    if (state.modal && state.modal.type === 'task-detail') renderModal();
  }

  function rejectTask(taskId) {
    const srv = getActiveServer();
    const task = (srv.devTasks || []).find((t) => t.id === taskId);
    if (!task) return;
    const simUser = getCurrentSimUser();
    task.status = 'in_progress';
    task._fresh = true;
    task.comments = task.comments || [];
    task.comments.push({ authorId: simUser.id, time: 'Только что', text: `Возвращено на доработку (${simUser.name}).` });
    showToast(`Задача ${task.code} возвращена в «В работе»`, 'warning');
    renderAll();
    if (state.modal && state.modal.type === 'task-detail') renderModal();
  }

  function addTeamChatMessage(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const srv = getActiveServer();
    const simUser = getCurrentSimUser();
    srv.teamChat.push({
      id: `msg-${Date.now()}`,
      channelId: 'chat',
      authorId: simUser.id,
      time: 'Только что',
      text: trimmed,
      linkedTaskCode: null,
      linkedKbId: null
    });
    renderAll();
  }

  function renderAll() {
    renderTopbar();
    renderSidebar();
    renderMainCanvas();
    renderRightPanel();
  }

  // =========================================================================
  // Global Event Delegation
  // =========================================================================

  document.addEventListener('click', (e) => {
    const target = e.target;

    // Laconio Logo Placeholder Upload Trigger
    if (target.closest('#laconio-logo-btn')) {
      const fileInp = document.getElementById('laconio-logo-file');
      if (fileInp) fileInp.click();
      return;
    }

    // Profile Settings Modal Trigger
    if (target.closest('#sidebar-user-footer')) {
      openProfileModal();
      return;
    }

    // Create / Edit Space triggers
    if (target.closest('#create-space-btn')) {
      openSpaceModal(null);
      return;
    }
    const editSpaceBtn = target.closest('[data-edit-space]');
    if (editSpaceBtn) {
      e.stopPropagation();
      openSpaceModal(editSpaceBtn.dataset.editSpace);
      return;
    }

    // New Server Modal trigger
    if (target.closest('#open-new-server-btn')) {
      openNewServerModal();
      return;
    }

    // New Branch from Breadcrumb Folder Menu
    const newBranchBtn = target.closest('[data-new-branch-folder]');
    if (newBranchBtn) {
      openNewBranchModal(newBranchBtn.dataset.spaceId, newBranchBtn.dataset.newBranchFolder);
      return;
    }

    // Popover Toggles (Server Switcher, Role Switcher, Model Dropdown, Breadcrumbs)
    if (target.closest('#server-status-btn')) {
      state.openPopover = state.openPopover === 'server' ? null : 'server';
      renderAll();
      return;
    }
    if (target.closest('#role-dropdown-btn')) {
      state.openPopover = state.openPopover === 'role' ? null : 'role';
      renderAll();
      return;
    }
    if (target.closest('#model-dropdown-btn')) {
      state.openPopover = state.openPopover === 'model' ? null : 'model';
      renderAll();
      return;
    }
    const crumbToggle = target.closest('[data-toggle-crumb]');
    if (crumbToggle) {
      const which = crumbToggle.dataset.toggleCrumb;
      state.openPopover = state.openPopover === which ? null : which;
      renderAll();
      return;
    }

    // Switch Active Server
    const swServerBtn = target.closest('[data-switch-server]');
    if (swServerBtn) {
      switchServer(swServerBtn.dataset.switchServer);
      return;
    }

    // Model + Effort Selection inside Antigravity Model Dropdown
    const pickModelEl = target.closest('[data-pick-model]');
    if (pickModelEl) {
      const mId = pickModelEl.dataset.pickModel;
      const eff = pickModelEl.dataset.pickEffort;
      const found = getAllModelsFlat().find((m) => m.id === mId);
      if (found) {
        state.activeModelId = found.id;
        state.activeEffort = eff || (found.efforts && found.efforts.includes(state.activeEffort) ? state.activeEffort : found.defaultEffort);
        state.openPopover = null;
        showToast(`Выбрана модель: ${found.name} (${state.activeEffort})`, 'info');
        renderAll();
      }
      return;
    }

    // AI Feature Toggles
    const featToggleBtn = target.closest('[data-toggle-ai-feat]');
    if (featToggleBtn) {
      const ft = state.aiFeatureToggles.find((f) => f.id === featToggleBtn.dataset.toggleAiFeat);
      if (ft) {
        ft.enabled = !ft.enabled;
        renderRightPanel();
      }
      return;
    }

    // Embedded Antigravity Widget Logout / Quick Cmds
    if (target.closest('#ag-google-logout-btn')) {
      state.userProfile.googleVerified = false;
      showToast('Вы вышли из Google-сессии встроенного Antigravity', 'info');
      renderRightPanel();
      return;
    }
    const widgetCmdBtn = target.closest('[data-widget-cmd]');
    if (widgetCmdBtn) {
      runCustomAgentPrompt(widgetCmdBtn.dataset.widgetCmd);
      return;
    }

    // Close open popover when clicking outside popovers
    if (state.openPopover && !target.closest('.cu-popover') && !target.closest('.popover-anchor')) {
      state.openPopover = null;
      renderAll();
    }

    // Modal Backdrop / Close
    if (target.id === 'modal-root' || target.closest('[data-close-modal]')) {
      closeModal();
      return;
    }

    // Swatch Picker inside Profile / Space / New Server Modals
    const swatchBtn = target.closest('[data-pick-swatch]');
    if (swatchBtn && state.modal) {
      state.modal.draftColor = swatchBtn.dataset.pickSwatch;
      renderModal();
      return;
    }

    // Draft Space Permissions inside Create/Edit Space Modal
    const draftPermBtn = target.closest('[data-draft-space-perm]');
    if (draftPermBtn && state.modal && state.modal.type === 'space') {
      state.modal.draftPerms[draftPermBtn.dataset.draftSpacePerm] = draftPermBtn.dataset.permLevel;
      renderModal();
      return;
    }

    // Toggle Google Verified inside Profile Modal
    if (target.closest('#profile-toggle-google-btn')) {
      state.userProfile.googleVerified = !state.userProfile.googleVerified;
      showToast(
        state.userProfile.googleVerified
          ? `Google-почта ${state.userProfile.email} подтверждена`
          : 'Google-аккаунт отключён',
        state.userProfile.googleVerified ? 'success' : 'info'
      );
      renderModal();
      renderRightPanel();
      return;
    }

    // Theme Toggle
    if (target.closest('#theme-toggle-btn')) {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      renderTopbar();
      showToast(state.theme === 'dark' ? 'Включена тёмная тема ClickUp' : 'Включена светлая тема ClickUp', 'info');
      return;
    }

    // Role Switcher
    const roleBtn = target.closest('[data-sim-role]');
    if (roleBtn) {
      state.activeRoleId = roleBtn.dataset.simRole;
      state.openPopover = null;
      showToast(`Роль: «${getRole(state.activeRoleId).name}»`, 'info');
      renderAll();
      return;
    }

    // Right Drawer Toggle
    if (target.closest('#toggle-right-panel-btn')) {
      state.rightPanelOpen = !state.rightPanelOpen;
      renderTopbar();
      return;
    }
    if (target.closest('#close-right-panel-btn')) {
      state.rightPanelOpen = false;
      renderTopbar();
      return;
    }

    // Permissions Modal Triggers
    const permBtn = target.closest('[data-open-perms]');
    if (permBtn) {
      e.stopPropagation();
      openPermissionsModal({
        kind: permBtn.dataset.openPerms,
        spaceId: permBtn.dataset.spaceId,
        folderId: permBtn.dataset.folderId,
        branchId: permBtn.dataset.branchId,
        taskId: permBtn.dataset.taskId
      });
      return;
    }
    if (target.closest('#branch-perms-btn')) {
      const loc = findBranchLocation(state.activeBranchId);
      openPermissionsModal({
        kind: 'branch',
        spaceId: loc.space.id,
        folderId: loc.folder.id,
        branchId: loc.branch.id
      });
      return;
    }

    // RBAC Modal Controls
    if (target.closest('#toggle-private-lock-btn') && state.modal && state.modal.type === 'permissions') {
      const resolved = resolvePermissionTarget(state.modal.target);
      if (resolved && resolved.entity) {
        const isPrivate = Object.entries(resolved.entity.permissions).some(([rId, lvl]) => rId !== 'owner' && lvl === 'none');
        const nextLevel = isPrivate ? 'view' : 'none';
        for (const r of state.roles) {
          if (!r.isOwner && (isPrivate ? resolved.entity.permissions[r.id] === 'none' : r.id !== 'coder')) {
            resolved.entity.permissions[r.id] = nextLevel;
          }
        }
        renderModal();
        renderAll();
      }
      return;
    }

    const setRolePermBtn = target.closest('[data-set-role-perm]');
    if (setRolePermBtn && state.modal && state.modal.type === 'permissions') {
      const roleId = setRolePermBtn.dataset.setRolePerm;
      const level = setRolePermBtn.dataset.permLevel;
      const resolved = resolvePermissionTarget(state.modal.target);
      if (resolved && resolved.entity) {
        const prevLevel = resolved.entity.permissions[roleId];
        resolved.entity.permissions[roleId] = level;

        if (state.modal.target.kind === 'space') {
          for (const fl of resolved.entity.folders || []) {
            if (level === 'none' || fl.permissions[roleId] === prevLevel || fl.permissions[roleId] === 'none') fl.permissions[roleId] = level;
            for (const br of fl.branches || []) {
              if (level === 'none' || br.permissions[roleId] === prevLevel || br.permissions[roleId] === 'none') br.permissions[roleId] = level;
            }
          }
        }
        if (state.modal.target.kind === 'folder') {
          for (const br of resolved.entity.branches || []) {
            if (level === 'none' || br.permissions[roleId] === prevLevel || br.permissions[roleId] === 'none') br.permissions[roleId] = level;
          }
        }
        renderModal();
        renderAll();
        showToast(`${getRole(roleId).name}: ${ACCESS_LABELS[level]}`, 'info');
      }
      return;
    }

    const setUserPermBtn = target.closest('[data-set-user-perm]');
    if (setUserPermBtn && state.modal && state.modal.type === 'permissions') {
      const resolved = resolvePermissionTarget(state.modal.target);
      if (resolved && resolved.entity) {
        const ov = (resolved.entity.userOverrides || []).find((o) => o.userId === setUserPermBtn.dataset.setUserPerm);
        if (ov) ov.access = setUserPermBtn.dataset.permLevel;
        renderModal();
        renderAll();
      }
      return;
    }

    const remUserBtn = target.closest('[data-remove-user-perm]');
    if (remUserBtn && state.modal && state.modal.type === 'permissions') {
      const resolved = resolvePermissionTarget(state.modal.target);
      if (resolved && resolved.entity) {
        resolved.entity.userOverrides = (resolved.entity.userOverrides || []).filter((o) => o.userId !== remUserBtn.dataset.removeUserPerm);
        renderModal();
        renderAll();
      }
      return;
    }

    if (target.closest('#add-override-btn') && state.modal && state.modal.type === 'permissions') {
      const userSel = document.getElementById('override-user-select');
      const levelSel = document.getElementById('override-level-select');
      const resolved = resolvePermissionTarget(state.modal.target);
      if (resolved && resolved.entity && userSel && levelSel) {
        resolved.entity.userOverrides = resolved.entity.userOverrides || [];
        resolved.entity.userOverrides.push({ userId: userSel.value, access: levelSel.value });
        renderModal();
        renderAll();
      }
      return;
    }

    // Sidebar Accordion Space & Folder Toggles
    const spaceToggle = target.closest('[data-toggle-space]');
    if (spaceToggle && !target.closest('.space-row-actions')) {
      const spId = spaceToggle.dataset.toggleSpace;
      state.expandedSpaceId = state.expandedSpaceId === spId ? null : spId;
      renderSidebar();
      return;
    }

    const folderToggle = target.closest('[data-toggle-folder]');
    if (folderToggle && !target.closest('[data-open-perms]')) {
      const flId = folderToggle.dataset.toggleFolder;
      if (state.collapsedFolders.has(flId)) state.collapsedFolders.delete(flId);
      else state.collapsedFolders.add(flId);
      renderSidebar();
      return;
    }

    const branchEl = target.closest('[data-branch-id]');
    if (branchEl && !target.closest('[data-open-perms]')) {
      selectBranch(branchEl.dataset.branchId);
      return;
    }

    if (target.closest('[data-jump-accessible]')) {
      const srv = getActiveServer();
      for (const sp of srv.spaces || []) {
        for (const fl of sp.folders || []) {
          for (const br of fl.branches || []) {
            if (getBranchEffectiveAccess({ space: sp, folder: fl, branch: br }, state.activeRoleId) !== 'none') {
              selectBranch(br.id);
              return;
            }
          }
        }
      }
      return;
    }

    // ClickUp View Mode Switch & List Groups
    const viewModeBtn = target.closest('[data-dev-view]');
    if (viewModeBtn) {
      state.devViewMode = viewModeBtn.dataset.devView;
      renderMainCanvas();
      return;
    }

    const listGroupHdr = target.closest('[data-toggle-list-group]');
    if (listGroupHdr) {
      const sid = listGroupHdr.dataset.toggleListGroup;
      if (state.collapsedListGroups.has(sid)) state.collapsedListGroups.delete(sid);
      else state.collapsedListGroups.add(sid);
      renderMainCanvas();
      return;
    }

    const inlineAddBtn = target.closest('[data-inline-new-task]');
    if (inlineAddBtn) {
      openNewTaskModal(inlineAddBtn.dataset.inlineNewTask);
      return;
    }

    const devFilterBtn = target.closest('[data-dev-filter]');
    if (devFilterBtn) {
      state.devFilter = devFilterBtn.dataset.devFilter;
      renderMainCanvas();
      return;
    }
    if (target.closest('#new-task-btn')) {
      openNewTaskModal('backlog');
      return;
    }

    // Approve / Reject AI Task
    const approveBtn = target.closest('[data-approve-task]');
    if (approveBtn) {
      e.stopPropagation();
      approveTask(approveBtn.dataset.approveTask);
      return;
    }
    const rejectBtn = target.closest('[data-reject-task]');
    if (rejectBtn) {
      e.stopPropagation();
      rejectTask(rejectBtn.dataset.rejectTask);
      return;
    }

    // Open KB Article
    const openKbBtn = target.closest('[data-open-kb]');
    if (openKbBtn) {
      e.stopPropagation();
      if (openKbBtn.dataset.closeAfter) closeModal();
      openKbArticle(openKbBtn.dataset.openKb);
      return;
    }

    // Jump to Task by Code
    const jumpCodeBtn = target.closest('[data-jump-task-code]');
    if (jumpCodeBtn) {
      const srv = getActiveServer();
      const found = (srv.devTasks || []).find((t) => t.code === jumpCodeBtn.dataset.jumpTaskCode);
      if (found) {
        const sp = (srv.spaces || []).find((s) => s.id === found.spaceId);
        let brId = null;
        if (sp) {
          for (const fl of sp.folders || []) {
            for (const br of fl.branches || []) {
              if (br.type === 'dev-board' && !br.filterTag) { brId = br.id; break; }
            }
            if (brId) break;
          }
        }
        if (brId) selectBranch(brId);
        openTaskDetailModal(found.id);
      }
      return;
    }

    // Open Task Detail
    const openTaskEl = target.closest('[data-open-task]');
    if (openTaskEl && !target.closest('[data-stop-card-click]')) {
      openTaskDetailModal(openTaskEl.dataset.openTask);
      return;
    }

    // AI Board & KB Filters
    const aiTopicBtn = target.closest('[data-ai-topic]');
    if (aiTopicBtn) {
      state.aiTopicFilter = aiTopicBtn.dataset.aiTopic;
      renderMainCanvas();
      return;
    }
    const aiModelFilterBtn = target.closest('[data-ai-model-filter]');
    if (aiModelFilterBtn) {
      state.aiModelFilter = aiModelFilterBtn.dataset.aiModelFilter;
      renderMainCanvas();
      return;
    }
    const kbCatBtn = target.closest('[data-kb-cat]');
    if (kbCatBtn) {
      state.kbCategoryFilter = kbCatBtn.dataset.kbCat;
      renderMainCanvas();
      return;
    }
    const selKbBtn = target.closest('[data-select-kb]');
    if (selKbBtn) {
      state.activeKbArticleId = selKbBtn.dataset.selectKb;
      renderMainCanvas();
      return;
    }

    // Right Tabs & Scenarios
    const rightTabBtn = target.closest('[data-right-tab]');
    if (rightTabBtn) {
      state.rightTab = rightTabBtn.dataset.rightTab;
      renderRightPanel();
      return;
    }
    const scenBtn = target.closest('[data-run-scenario]');
    if (scenBtn) {
      runAgentScenario(scenBtn.dataset.runScenario);
      return;
    }
  });

  // Change listeners (Logo File Upload, Locked Toggle, Status Select)
  document.addEventListener('change', (e) => {
    if (e.target.id === 'laconio-logo-file') {
      const file = e.target.files && e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = () => {
          state.customLogoDataUrl = reader.result;
          renderTopbar();
          showToast('Логотип CRM Laconio обновлён', 'success');
        };
        reader.readAsDataURL(file);
      }
      return;
    }
    if (e.target.id === 'show-locked-toggle') {
      state.showLockedItems = e.target.checked;
      renderSidebar();
      return;
    }
    if (e.target.matches('[data-task-status-change]')) {
      const srv = getActiveServer();
      const task = (srv.devTasks || []).find((t) => t.id === e.target.dataset.taskStatusChange);
      if (task) {
        task.status = e.target.value;
        showToast(`Статус ${task.code} обновлён`, 'info');
        renderAll();
      }
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.id === 'global-search-input') {
      state.globalSearch = e.target.value;
      renderMainCanvas();
    }
  });

  // Form Submissions
  document.addEventListener('submit', (e) => {
    // Embedded Antigravity Google Verification Gate
    if (e.target.id === 'ag-google-auth-form') {
      e.preventDefault();
      const emailInp = document.getElementById('ag-google-email-input');
      if (emailInp && emailInp.value.trim()) {
        state.userProfile.email = emailInp.value.trim();
      }
      state.googleAuthLoading = true;
      renderRightPanel();
      setTimeout(() => {
        state.googleAuthLoading = false;
        state.userProfile.googleVerified = true;
        showToast(`Google-почта ${state.userProfile.email} подтверждена — Antigravity Widget открыт`, 'success');
        renderRightPanel();
      }, 600);
      return;
    }

    // Profile Settings Save
    if (e.target.id === 'profile-settings-form') {
      e.preventDefault();
      const nameVal = document.getElementById('prof-name').value.trim();
      const statusVal = document.getElementById('prof-status').value;
      const themeVal = document.getElementById('prof-theme').value;
      const defModelVal = document.getElementById('prof-default-model').value;

      if (nameVal) {
        state.userProfile.name = nameVal;
        state.userProfile.initials = computeInitials(nameVal);
      }
      state.userProfile.status = statusVal;
      state.userProfile.avatarColor = state.modal.draftColor || state.userProfile.avatarColor;
      state.theme = themeVal;
      state.userProfile.defaultModelId = defModelVal;
      state.activeModelId = defModelVal;
      const mObj = getAllModelsFlat().find((m) => m.id === defModelVal);
      if (mObj) state.activeEffort = mObj.defaultEffort;

      state.userProfile.prefs.notifyAiApproval = document.getElementById('prof-pref-ai').checked;
      state.userProfile.prefs.notifyChatSound = document.getElementById('prof-pref-sound').checked;
      state.userProfile.prefs.compactCards = document.getElementById('prof-pref-compact').checked;

      closeModal();
      renderAll();
      showToast('Настройки профиля сохранены', 'success');
      return;
    }

    // Create / Edit Space Form
    if (e.target.id === 'space-editor-form') {
      e.preventDefault();
      const srv = getActiveServer();
      const name = document.getElementById('sp-name').value.trim();
      const letterRaw = document.getElementById('sp-letter').value.trim();
      const desc = document.getElementById('sp-desc').value.trim();
      if (!name) return;

      const shortLetter = (letterRaw || name[0]).toUpperCase();
      const color = state.modal.draftColor || '#7b68ee';
      const perms = Object.assign({ owner: 'edit' }, state.modal.draftPerms);

      if (state.modal.spaceId) {
        const sp = (srv.spaces || []).find((s) => s.id === state.modal.spaceId);
        if (sp) {
          sp.name = name;
          sp.shortLetter = shortLetter;
          sp.color = color;
          sp.description = desc;
          sp.permissions = perms;
          for (const fl of sp.folders || []) {
            for (const r of state.roles) {
              if (!r.isOwner && perms[r.id] === 'none') {
                fl.permissions[r.id] = 'none';
                for (const br of fl.branches || []) br.permissions[r.id] = 'none';
              }
            }
          }
        }
        closeModal();
        renderAll();
        showToast(`Пространство «${name}» обновлено`, 'success');
      } else {
        const spId = `sp-${Date.now()}`;
        const flId = `fl-${Date.now()}`;
        const brId = `br-${Date.now()}`;
        const initBranchName = (document.getElementById('sp-init-branch').value || '').trim() || 'Борда задач';

        srv.spaces.push({
          id: spId,
          name,
          shortLetter,
          color,
          icon: 'folder',
          description: desc,
          permissions: perms,
          userOverrides: [],
          folders: [
            {
              id: flId,
              name: 'Основное',
              permissions: Object.assign({}, perms),
              userOverrides: [],
              branches: [
                {
                  id: brId,
                  name: initBranchName,
                  type: 'dev-board',
                  icon: 'kanban',
                  spaceFilter: spId,
                  description: desc || `Рабочая борда пространства «${name}».`,
                  permissions: Object.assign({}, perms),
                  userOverrides: []
                }
              ]
            }
          ]
        });

        closeModal();
        selectBranch(brId);
        showToast(`Пространство «${name}» создано`, 'success');
      }
      return;
    }

    // Connect New Server Form
    if (e.target.id === 'new-server-form') {
      e.preventDefault();
      const name = document.getElementById('ns-name').value.trim();
      const host = document.getElementById('ns-host').value.trim() || 'localhost:25568';
      const repo = document.getElementById('ns-repo').value.trim() || 'laconio-new (main)';
      const color = state.modal.draftColor || '#3b82f6';
      if (!name) return;

      const shortName = name.split('(')[0].trim();
      const id = `srv-${Date.now()}`;
      const spDev = `${id}-dev`;
      const spKb = `${id}-kb`;
      const brBoard = `${id}-board`;
      const brAi = `${id}-ai`;
      const brChat = `${id}-chat`;
      const brKb = `${id}-doc`;
      const artId = `${id}-art-1`;

      const newSrv = initServerRuntime({
        id,
        name,
        shortName,
        badge: 'Новый',
        color,
        serverStatus: {
          host,
          repo,
          playersOnline: 0,
          maxPlayers: 100,
          tps: 20.0,
          mcpConnected: true,
          syncState: 'Repo Synced • MCP Active'
        },
        spaces: [
          {
            id: spDev,
            name: 'Разработка сервера',
            shortLetter: shortName[0].toUpperCase(),
            color,
            icon: 'terminal',
            description: `Изолированная разработка для ${name}.`,
            permissions: { owner: 'edit', partner: 'comment', coder: 'edit', designer: 'view', moderator: 'none' },
            userOverrides: [],
            folders: [
              {
                id: `${id}-f1`,
                name: 'Задачи и ИИ',
                permissions: { owner: 'edit', partner: 'comment', coder: 'edit', designer: 'view', moderator: 'none' },
                userOverrides: [],
                branches: [
                  { id: brBoard, name: 'Борда разработчиков', type: 'dev-board', icon: 'kanban', spaceFilter: spDev, permissions: { owner: 'edit', partner: 'comment', coder: 'edit', designer: 'view', moderator: 'none' }, userOverrides: [] },
                  { id: brAi, name: 'Уголок нейросетей (AI)', type: 'ai-board', icon: 'sparkles', permissions: { owner: 'edit', partner: 'view', coder: 'edit', designer: 'none', moderator: 'none' }, userOverrides: [] },
                  { id: brChat, name: 'Чат проекта', type: 'chat', icon: 'message', permissions: { owner: 'edit', partner: 'edit', coder: 'edit', designer: 'comment', moderator: 'comment' }, userOverrides: [] }
                ]
              }
            ]
          },
          {
            id: spKb,
            name: 'База знаний проекта',
            shortLetter: 'Б',
            color: '#10b981',
            icon: 'book',
            permissions: { owner: 'edit', partner: 'edit', coder: 'edit', designer: 'comment', moderator: 'view' },
            userOverrides: [],
            folders: [
              {
                id: `${id}-f2`,
                name: 'Документация',
                permissions: { owner: 'edit', partner: 'edit', coder: 'edit', designer: 'comment', moderator: 'view' },
                userOverrides: [],
                branches: [
                  { id: brKb, name: 'Стартовая спецификация', type: 'kb', articleId: artId, icon: 'book', permissions: { owner: 'edit', partner: 'edit', coder: 'edit', designer: 'comment', moderator: 'view' }, userOverrides: [] }
                ]
              }
            ]
          }
        ],
        devTasks: [
          {
            id: `${id}-t1`,
            code: 'NEW-101',
            title: `Настроить базовый конфиг и MCP-мост для ${shortName}`,
            description: `Первичная настройка локального репозитория ${repo} на хосте ${host}.`,
            status: 'backlog',
            priority: 'high',
            branchId: brBoard,
            spaceId: spDev,
            source: 'mcp',
            assigneeId: 'u-ivan',
            aiProposal: null,
            permissions: { owner: 'edit', partner: 'comment', coder: 'edit', designer: 'view', moderator: 'none' },
            userOverrides: [],
            tags: ['старт', 'mcp'],
            comments: [],
            linkedKbIds: [artId]
          }
        ],
        aiTasks: [
          {
            id: `${id}-ai1`,
            code: 'AI-101',
            topic: 'Синхронизация БЗ',
            title: `Инициализация индекса Docs для ${shortName}`,
            agentModel: 'Gemini 4 Neon',
            status: 'completed',
            duration: '5 сек',
            repoCommit: 'init001',
            kbUpdatedTitle: `Стартовая спецификация ${shortName}`,
            summary: `Создана изолированная структура проекта без смешивания с другими серверами CRM Laconio.`,
            linkedDevTaskCode: 'NEW-101'
          }
        ],
        knowledgeBase: {
          categories: [{ id: 'mechanics', name: 'Механики сервера', icon: 'cog' }],
          articles: [
            {
              id: artId,
              categoryId: 'mechanics',
              title: `Стартовая спецификация ${shortName}`,
              updatedAt: 'Только что',
              updatedBy: state.userProfile.name,
              repoPath: `${repo}/config.yml`,
              summary: `Изолированная база знаний для сервера ${name}. Готова к авто-синхронизации с локальным репозиторием.`,
              sections: [{ heading: 'Подключение', body: `Хост: ${host}, репозиторий: ${repo}.` }],
              aiContextLinks: [],
              autoUpdateHistory: [{ commit: 'init001', agentModel: 'Gemini', date: 'Только что', summary: 'Создана стартовая страница Docs.' }]
            }
          ]
        },
        teamChat: [
          {
            id: `${id}-m1`,
            channelId: brChat,
            authorId: 'gemini-agent',
            time: 'Только что',
            modelTag: 'Gemini',
            text: `Изолированный проект **${name}** подключён к CRM Laconio (\`${host}\`). Готов к работе!`,
            linkedTaskCode: 'NEW-101',
            linkedKbId: artId
          }
        ],
        agentDemoScenarios: []
      });

      state.servers.push(newSrv);
      closeModal();
      switchServer(newSrv.id);
      return;
    }

    // New Branch inside Folder Form
    if (e.target.id === 'new-branch-form') {
      e.preventDefault();
      const srv = getActiveServer();
      const name = document.getElementById('nb-name').value.trim();
      const type = document.getElementById('nb-type').value;
      if (!name) return;

      const sp = (srv.spaces || []).find((s) => s.id === state.modal.spaceId);
      const fl = sp && (sp.folders || []).find((f) => f.id === state.modal.folderId);
      if (sp && fl) {
        const brId = `br-${Date.now()}`;
        const iconMap = { 'dev-board': 'kanban', kb: 'book', chat: 'message' };
        fl.branches.push({
          id: brId,
          name,
          type,
          icon: iconMap[type] || 'kanban',
          spaceFilter: type === 'dev-board' ? sp.id : undefined,
          permissions: Object.assign({}, fl.permissions),
          userOverrides: []
        });
        closeModal();
        selectBranch(brId);
        showToast(`Ветка «${name}» добавлена`, 'success');
      }
      return;
    }

    // Agent Composer
    if (e.target.id === 'agent-form') {
      e.preventDefault();
      const inp = document.getElementById('agent-input');
      if (inp && inp.value.trim()) {
        const val = inp.value;
        inp.value = '';
        runCustomAgentPrompt(val);
      }
      return;
    }

    // Team Chat Composers
    if (e.target.id === 'panel-chat-form' || e.target.id === 'main-chat-form') {
      e.preventDefault();
      const inp = e.target.querySelector('input');
      if (inp && inp.value.trim()) {
        addTeamChatMessage(inp.value);
        inp.value = '';
      }
      return;
    }

    // Task Comment Form
    if (e.target.id === 'task-comment-form') {
      e.preventDefault();
      const srv = getActiveServer();
      const task = (srv.devTasks || []).find((t) => t.id === e.target.dataset.commentTaskId);
      const inp = document.getElementById('task-comment-input');
      if (task && inp && inp.value.trim()) {
        const simUser = getCurrentSimUser();
        task.comments = task.comments || [];
        task.comments.push({ authorId: simUser.id, time: 'Только что', text: inp.value.trim() });
        inp.value = '';
        renderModal();
        renderMainCanvas();
      }
      return;
    }

    // Create New Task Form
    if (e.target.id === 'create-task-form') {
      e.preventDefault();
      const srv = getActiveServer();
      const loc = findBranchLocation(state.activeBranchId);
      const source = document.getElementById('nt-source').value;
      const title = document.getElementById('nt-title').value.trim();
      const desc = document.getElementById('nt-desc').value.trim();
      const priority = document.getElementById('nt-priority').value;
      const assigneeId = document.getElementById('nt-assignee').value;
      const status = document.getElementById('nt-status').value;
      const kbId = document.getElementById('nt-kb').value;

      if (!title) return;
      const nextNum = 110 + (srv.devTasks || []).length;
      const newTask = {
        id: `dev-${Date.now()}`,
        code: `DEV-${nextNum}`,
        title,
        description: desc || `Создано в CRM Laconio (${srv.shortName}).`,
        status,
        priority,
        branchId: loc.branch.id,
        spaceId: loc.branch.spaceFilter || loc.space.id,
        source,
        assigneeId,
        aiProposal:
          status === 'ai_review'
            ? {
                agentModel: getActiveModel().name,
                summary: 'Подготовлен патч через Antigravity. Требуется одобрение разработчика.',
                repoDiffSummary: 'plugins/Core/config.yml (+12 / -4)',
                kbArticleId: kbId || null,
                kbUpdatePreview: 'Обновление Docs готово к публикации.',
                awaitingHumanApproval: true
              }
            : null,
        permissions: Object.assign({}, loc.branch.permissions),
        userOverrides: [],
        tags: [source === 'mcp' ? 'mcp' : 'ручная'],
        comments: [],
        linkedKbIds: kbId ? [kbId] : [],
        _fresh: true
      };

      srv.devTasks.unshift(newTask);
      closeModal();
      renderAll();
      showToast(`Задача ${newTask.code} создана`, 'success');
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const searchEl = document.getElementById('global-search-input');
      if (searchEl) searchEl.focus();
      return;
    }
    if (e.key === 'Escape') {
      if (state.modal) closeModal();
      else if (state.openPopover) {
        state.openPopover = null;
        renderAll();
      }
    }
  });

  renderAll();
})();
