/* ==========================================================================
   Hub Laconio v0.34.0 — GitHub Hub UI Module (window.LaconioGitHub)
   Adapted 1:1 to Hub Laconio Calm Linear / Notion Monochrome Design System
   Consumes: window.LaconioGitHubCore
   Exports:  window.LaconioGitHub = {
     render, destroy, getAlertCount, getSummary,
     openTab, openRepo, aiBridge, exportSnapshot, importSnapshot
   }
   ========================================================================== */
(function (global) {
  'use strict';

  const FALLBACK_ROLES = [
    { id: 'owner', name: 'Владелец' },
    { id: 'partner', name: 'Партнёр' },
    { id: 'coder', name: 'Кодер' },
    { id: 'designer', name: 'Дизайнер' },
    { id: 'moderator', name: 'Модератор' }
  ];

  const ICONS = {
    github: '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    pr: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><line x1="6" y1="9" x2="6" y2="21"/>',
    issue: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="2"/>',
    branch: '<line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
    commit: '<circle cx="12" cy="12" r="3"/><line x1="3" y1="12" x2="9" y2="12"/><line x1="15" y1="12" x2="21" y2="12"/>',
    play: '<polygon points="5 3 19 12 5 21 5 3"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 3l.8 2.2L22 6l-2.2.8L19 9l-.8-2.2L16 6l2.2-.8L19 3z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
    folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    server: '<rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><line x1="6" y1="6.5" x2="6.01" y2="6.5"/><line x1="6" y1="17.5" x2="6.01" y2="17.5"/>',
    plug: '<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v4a6 6 0 0 1-12 0V8z"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    chevronDown: '<polyline points="6 9 12 15 18 9"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    ext: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>'
  };

  function ico(name, size) {
    const s = size || 14;
    const body = ICONS[name] || ICONS.github;
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRelTime(isoStr) {
    if (!isoStr) return '—';
    const ts = new Date(isoStr).getTime();
    if (isNaN(ts)) return '—';
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 45) return 'только что';
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return mins + ' мин назад';
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + ' ч назад';
    const days = Math.floor(hrs / 24);
    return days + ' д назад';
  }

  function formatSize(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function initials(str) {
    const clean = String(str || 'GH').replace(/^@/, '').trim();
    const parts = clean.split(/[\s._-]+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase();
  }

  function getCore() {
    return global.LaconioGitHubCore || null;
  }

  // =========================================================================
  // Runtime UI State
  // =========================================================================

  let _container = null;
  let _ctx = {};
  let _unsub = null;
  let _docClickHandler = null;
  let _keyHandler = null;

  const ui = {
    tab: 'monitor',             // 'monitor' | 'repos' | 'prs' | 'actions' | 'accounts'
    serverScope: 'all',         // 'all' | 'current'
    accountMenuOpen: false,

    // Tab 1: Monitoring
    feedFilter: 'all',          // 'all' | 'commits' | 'prs' | 'ci' | 'releases'

    // Tab 2: Repos & Code
    repoCategory: 'all',
    repoSearch: '',
    repoSubTab: 'code',         // 'code' | 'commits' | 'access'
    editMode: false,
    draftContent: '',
    originalContent: '',
    commitMessage: '',
    commitAsPr: false,
    commitNewBranch: '',
    fileLoading: false,
    fileError: '',
    expandedCommitSha: null,

    // Tab 3: PRs & Issues
    prsSubTab: 'pr',            // 'pr' | 'issue'
    prsRepoFilter: 'all',
    selectedPrKey: null,        // `${repoId}::${number}`
    selectedIssueKey: null,     // `${repoId}::${number}`
    commentDraft: '',

    // Tab 4: Actions, Releases & Plugins
    actionsRepoFilter: 'all',
    expandedRunIds: {},         // { [runId]: true }
    pluginTargetServer: {},     // { [repoId]: serverId }

    // Tab 5 & Modals
    modal: null,                // null | { kind: 'add-account'|'edit-account'|'add-repo'|'create-branch'|'create-issue'|'create-pr'|'create-release'|'export-config', ... }
    busyAction: ''
  };

  function toast(msg, type) {
    if (_ctx && typeof _ctx.showToast === 'function') {
      try {
        _ctx.showToast(msg, type || 'info');
        return;
      } catch (_) {}
    }
  }

  function getRolesList(ctx) {
    const c = ctx || _ctx || {};
    if (Array.isArray(c.roles) && c.roles.length > 0) return c.roles;
    return FALLBACK_ROLES;
  }

  function getRoleLabel(roleId, ctx) {
    const roles = getRolesList(ctx);
    const found = roles.find(function (r) { return r && r.id === roleId; });
    return (found && found.name) || roleId || 'Участник';
  }

  function getServersList(ctx) {
    const c = ctx || _ctx || {};
    return Array.isArray(c.servers) ? c.servers : [];
  }

  function getServerLabel(serverId, ctx) {
    if (!serverId || serverId === '*' || serverId === 'all') return 'Все серверы';
    const found = getServersList(ctx).find(function (s) { return s && s.id === serverId; });
    return (found && (found.shortName || found.name)) || serverId;
  }

  function formatServerBindings(serverIds, ctx) {
    if (!Array.isArray(serverIds) || serverIds.length === 0 || serverIds.includes('*') || serverIds.includes('all')) {
      return 'Все серверы';
    }
    return serverIds.map(function (id) { return getServerLabel(id, ctx); }).join(', ');
  }

  function getScopeServerId() {
    if (ui.serverScope === 'current' && _ctx && _ctx.activeServerId) {
      return _ctx.activeServerId;
    }
    return 'all';
  }

  function getScopedRepos(core, extraOpts) {
    const st = core.getState();
    const opts = Object.assign({
      serverId: getScopeServerId(),
      accountId: st.activeAccountId && st.activeAccountId !== 'all' ? st.activeAccountId : 'all'
    }, extraOpts || {});
    return core.getVisibleRepos(_ctx, opts);
  }

  function renderDiffLinesHtml(diffText) {
    const lines = String(diffText || '').split('\n');
    if (!lines.length || (lines.length === 1 && !lines[0])) {
      return '<div class="lgh-diff-line is-ctx">(нет изменений для предпросмотра)</div>';
    }
    return lines.map(function (line) {
      let cls = 'is-ctx';
      if (line.startsWith('+++') || line.startsWith('---') || line.startsWith('@@')) cls = 'is-hunk';
      else if (line.startsWith('+')) cls = 'is-add';
      else if (line.startsWith('-')) cls = 'is-del';
      return `<div class="lgh-diff-line ${cls}">${esc(line)}</div>`;
    }).join('');
  }

  function ciDotClass(status) {
    if (status === 'success') return 'is-ok';
    if (status === 'failure' || status === 'error') return 'is-err';
    if (status === 'in_progress' || status === 'pending' || status === 'queued') return 'is-warn';
    return '';
  }

  function ciPillHtml(status) {
    if (status === 'success') return '<span class="lgh-pill lgh-pill-ok"><span class="lgh-dot is-ok"></span>CI пройден</span>';
    if (status === 'failure' || status === 'error') return '<span class="lgh-pill lgh-pill-err"><span class="lgh-dot is-err"></span>CI сбой</span>';
    if (status === 'in_progress' || status === 'pending' || status === 'queued') return '<span class="lgh-pill lgh-pill-warn"><span class="lgh-dot is-warn"></span>CI в процессе</span>';
    return '<span class="lgh-pill">CI нет данных</span>';
  }

  function buildContextPrompt(core) {
    const st = core.getState();
    const repo = core.getVisibleRepos(_ctx).find(function (r) { return r.id === st.selectedRepoId; }) || null;
    if (ui.tab === 'repos' && repo) {
      const file = st.selectedFilePath ? (' (файл `' + st.selectedFilePath + '`)') : '';
      return 'Проверь репозиторий GitHub ' + repo.fullName + file + ': статус ветки ' + (repo.activeBranch || repo.defaultBranch) + ', последние коммиты и возможные улучшения.';
    }
    if (ui.tab === 'prs') {
      return 'Сделай ревью открытых Pull Requests и Issues в GitHub Hub и подскажи приоритеты.';
    }
    if (ui.tab === 'actions') {
      return 'Проанализируй статус GitHub Actions, упавшие CI-сборки и готовность серверных плагинов к деплою.';
    }
    return 'Дай сводку мониторинга GitHub Hub: упавшие CI-сборки, открытые PR и статус плагинов.';
  }

  function openAiWithPrompt(promptText, autoRun) {
    const core = getCore();
    const perms = core ? core.getPermissions(_ctx) : { canUseAiBridge: false };
    if (!perms.canUseAiBridge) {
      toast('У текущей роли нет права «Доступ ИИ-агентов к GitHub» (githubAiBridge).', 'warn');
      return;
    }
    if (_ctx && typeof _ctx.openRightAiPanel === 'function') {
      _ctx.openRightAiPanel(promptText, Boolean(autoRun));
    } else {
      toast('Панель Antigravity AI недоступна в этом режиме.', 'warn');
    }
  }

  // =========================================================================
  // Render Helpers: RBAC Gate & Top Header
  // =========================================================================

  function renderRbacLockGate(perms) {
    const roleName = getRoleLabel(perms.roleId, _ctx);
    const canOpenSettings = Boolean(_ctx && typeof _ctx.openRolesSettings === 'function');
    return `
      <div class="lgh-app">
        <div class="lgh-lock-wrap">
          <div class="lgh-lock-card">
            <div class="lgh-lock-icon">${ico('lock', 20)}</div>
            <h3>Доступ к GitHub Hub ограничен RBAC</h3>
            <p>
              Для роли <strong>«${esc(roleName)}»</strong> отключено право
              <span class="lgh-mono">githubAccess</span> («Доступ к GitHub Hub и мониторингу»).
              Просмотр репозиториев, кода, CI/CD, токенов и AI-моста скрыт политикой безопасности Hub Laconio.
            </p>
            <div class="lgh-lock-meta">
              <span class="lgh-pill">${ico('shield', 12)} Роль: ${esc(roleName)}</span>
              <span class="lgh-pill lgh-pill-warn">Требуется: githubAccess</span>
            </div>
            <div class="lgh-lock-actions">
              ${canOpenSettings ? `<button type="button" class="lgh-btn lgh-btn-primary" data-lgh-action="open-roles-settings">${ico('shield', 13)} Настройки ролей Hub Laconio</button>` : ''}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderTopHeader(core, st, perms, visibleAccounts, summary) {
    const activeAcc = st.activeAccountId && st.activeAccountId !== 'all'
      ? visibleAccounts.find(function (a) { return a.id === st.activeAccountId; }) || null
      : null;

    const accTitle = activeAcc ? ('@' + activeAcc.handle) : ('Все аккаунты (' + visibleAccounts.length + ')');
    const accModePill = activeAcc
      ? (activeAcc.mode === 'live'
          ? '<span class="lgh-pill lgh-pill-ok">Live API</span>'
          : '<span class="lgh-pill">Demo</span>')
      : '<span class="lgh-pill">Мульти</span>';
    const accServerText = activeAcc ? formatServerBindings(activeAcc.serverIds, _ctx) : 'Все серверы';

    const tabs = [
      { id: 'monitor', label: 'Мониторинг', icon: 'activity', badge: summary.alertCount > 0 ? summary.alertCount : 0 },
      { id: 'repos', label: 'Репозитории и код', icon: 'code' },
      { id: 'prs', label: 'PR и Issues', icon: 'pr', count: summary.openPrs + summary.openIssues },
      { id: 'actions', label: 'Actions и Плагины', icon: 'play' },
      { id: 'accounts', label: 'Аккаунты и Доступ', icon: 'key', locked: !perms.canManageAccounts }
    ];

    const activeSrvLabel = _ctx && _ctx.activeServerId ? getServerLabel(_ctx.activeServerId, _ctx) : 'Текущий сервер';

    return `
      <header class="lgh-topbar">
        <div class="lgh-topbar-left">
          <div class="lgh-brand">
            <div class="lgh-brand-ico">${ico('github', 16)}</div>
            <div class="lgh-brand-text">
              <span class="lgh-brand-title">GitHub Hub</span>
              <span class="lgh-brand-sub">${esc(accServerText)}</span>
            </div>
          </div>

          <div class="lgh-acc-dropdown" data-lgh-acc-dropdown>
            <button type="button" class="lgh-acc-trigger" data-lgh-action="toggle-acc-menu" aria-expanded="${ui.accountMenuOpen ? 'true' : 'false'}">
              <span class="lgh-mono" style="font-weight:600">${esc(accTitle)}</span>
              ${accModePill}
              ${ico('chevronDown', 12)}
            </button>
            ${ui.accountMenuOpen ? `
              <div class="lgh-acc-menu" role="menu">
                <div class="lgh-acc-menu-head">Аккаунты GitHub (${visibleAccounts.length})</div>
                <button type="button" class="lgh-acc-menu-item ${!activeAcc ? 'is-active' : ''}" data-lgh-action="select-account" data-account-id="all">
                  <span class="lgh-acc-menu-main">
                    <span class="lgh-acc-menu-handle">Все доступные аккаунты</span>
                    <span class="lgh-acc-menu-label">Общий обзор Hub, серверов и плагинов</span>
                  </span>
                  <span class="lgh-pill">${visibleAccounts.length}</span>
                </button>
                ${visibleAccounts.map(function (a) {
                  const isAct = activeAcc && activeAcc.id === a.id;
                  return `
                    <button type="button" class="lgh-acc-menu-item ${isAct ? 'is-active' : ''}" data-lgh-action="select-account" data-account-id="${esc(a.id)}">
                      <span class="lgh-acc-menu-main">
                        <span class="lgh-acc-menu-handle lgh-mono">@${esc(a.handle)}</span>
                        <span class="lgh-acc-menu-label">${esc(a.label || formatServerBindings(a.serverIds, _ctx))}</span>
                      </span>
                      <span class="lgh-pill ${a.mode === 'live' ? 'lgh-pill-ok' : ''}">${a.mode === 'live' ? 'Live' : 'Demo'}</span>
                    </button>
                  `;
                }).join('')}
                ${perms.canManageAccounts ? `
                  <div class="lgh-acc-menu-foot">
                    <button type="button" class="lgh-btn lgh-btn-subtle lgh-btn-sm" style="width:100%" data-lgh-action="open-modal" data-modal="add-account">
                      ${ico('plus', 13)} Подключить аккаунт
                    </button>
                  </div>
                ` : ''}
              </div>
            ` : ''}
          </div>

          <select class="lgh-compact-select" data-lgh-change="server-scope" title="Фильтр по серверу Hub Laconio">
            <option value="all" ${ui.serverScope === 'all' ? 'selected' : ''}>Все серверы</option>
            <option value="current" ${ui.serverScope === 'current' ? 'selected' : ''}>${esc(activeSrvLabel)}</option>
          </select>
        </div>

        <nav class="lgh-seg-nav" aria-label="Разделы GitHub Hub">
          ${tabs.map(function (tb) {
            return `
              <button type="button" class="lgh-nav-btn ${ui.tab === tb.id ? 'is-active' : ''}" data-lgh-tab="${tb.id}">
                ${ico(tb.icon, 13)}
                <span>${esc(tb.label)}</span>
                ${tb.badge ? `<span class="lgh-tab-badge">${tb.badge}</span>` : ''}
                ${tb.locked ? `<span title="Только чтение (нет права githubManageAccounts)" style="opacity:.7;display:inline-flex">${ico('lock', 11)}</span>` : ''}
              </button>
            `;
          }).join('')}
        </nav>

        <div class="lgh-topbar-right">
          <div class="lgh-sync-pill" title="Живой мониторинг репозиториев">
            <button type="button" class="lgh-btn lgh-btn-ghost lgh-btn-sm" data-lgh-action="sync-now" ${st.monitoringSyncing ? 'disabled' : ''}>
              ${ico('refresh', 13)}
              <span>${st.monitoringSyncing ? 'Синхр...' : 'Синхр.'}</span>
            </button>
            <span class="lgh-sync-time">${esc(formatRelTime(st.lastMonitoringSyncAt))}</span>
            <select class="lgh-compact-select" style="border:none;background:transparent;height:24px" data-lgh-change="polling-interval" title="Интервал автообновления">
              <option value="0" ${st.pollingIntervalSec === 0 ? 'selected' : ''}>Выкл</option>
              <option value="15" ${st.pollingIntervalSec === 15 ? 'selected' : ''}>15с</option>
              <option value="30" ${st.pollingIntervalSec === 30 ? 'selected' : ''}>30с</option>
              <option value="60" ${st.pollingIntervalSec === 60 ? 'selected' : ''}>60с</option>
              <option value="300" ${st.pollingIntervalSec === 300 ? 'selected' : ''}>5м</option>
            </select>
          </div>

          <button type="button" class="lgh-btn lgh-btn-ai lgh-btn-sm" data-lgh-action="ask-antigravity" ${!perms.canUseAiBridge ? 'disabled title="Нет права githubAiBridge"' : ''}>
            ${ico('sparkles', 13)} Спросить Antigravity
          </button>
        </div>
      </header>
    `;
  }

  // =========================================================================
  // Tab 1: Monitoring (KPIs, Repo Health Grid, Live Activity Feed)
  // =========================================================================

  function renderRepoHealthCard(core, repo, accountsMap) {
    const acc = accountsMap[repo.accountId];
    const lastCommit = Array.isArray(repo.commits) && repo.commits[0] ? repo.commits[0] : null;
    const canDeploy = core.canAccessRepo(repo, _ctx, 'deploy');
    const isPlugin = repo.category === 'plugin' || Boolean(repo.pluginJar);

    return `
      <div class="lgh-repo-card">
        <div class="lgh-repo-card-head">
          <div style="min-width:0">
            <div class="lgh-repo-name">${esc(repo.name)}</div>
            <div class="lgh-repo-owner lgh-mono">${esc(repo.fullName)}</div>
          </div>
          <span class="lgh-dot ${ciDotClass(repo.ciStatus)}" title="CI статус: ${esc(repo.ciStatus)}"></span>
        </div>

        <div class="lgh-repo-meta">
          <span class="lgh-pill lgh-mono">${ico('branch', 11)} ${esc(repo.activeBranch || repo.defaultBranch)}</span>
          ${repo.currentTag ? `<span class="lgh-pill lgh-mono">${ico('tag', 11)} ${esc(repo.currentTag)}</span>` : ''}
          <span class="lgh-pill">${ico('server', 11)} ${esc(formatServerBindings(repo.serverIds, _ctx))}</span>
          ${acc ? `<span class="lgh-pill lgh-mono">@${esc(acc.handle)}</span>` : ''}
        </div>

        ${lastCommit ? `
          <div class="lgh-repo-commit" title="${esc(lastCommit.message)}">
            <span class="lgh-repo-commit-msg">
              <span class="lgh-mono" style="color:var(--text-primary);font-weight:600">${esc(lastCommit.sha)}</span>
              ${esc(lastCommit.message)}
            </span>
            <span style="flex-shrink:0;color:var(--text-muted)">${esc(formatRelTime(lastCommit.timestamp))}</span>
          </div>
        ` : ''}

        <div class="lgh-repo-actions">
          <button type="button" class="lgh-btn lgh-btn-sm" data-lgh-action="open-repo" data-repo-id="${esc(repo.id)}" data-target-tab="repos">
            ${ico('code', 12)} Открыть код
          </button>
          ${isPlugin ? `
            <button type="button" class="lgh-btn lgh-btn-subtle lgh-btn-sm" data-lgh-action="sync-plugin" data-repo-id="${esc(repo.id)}" ${!canDeploy ? 'disabled title="Требуется право githubDeploy"' : ''}>
              ${ico('plug', 12)} Синхр. плагин
            </button>
          ` : `
            <button type="button" class="lgh-btn lgh-btn-ghost lgh-btn-sm" data-lgh-action="open-repo" data-repo-id="${esc(repo.id)}" data-target-tab="prs">
              ${ico('pr', 12)} PR (${repo.openPrsCount || 0})
            </button>
          `}
        </div>
      </div>
    `;
  }

  function renderMonitorTab(core, st, perms, visibleAccounts, scopedRepos) {
    const accountsMap = {};
    visibleAccounts.forEach(function (a) { accountsMap[a.id] = a; });

    let openPrs = 0;
    let openIssues = 0;
    let passingCi = 0;
    let failedCi = 0;
    let pluginsCount = 0;
    let releasesCount = 0;

    scopedRepos.forEach(function (r) {
      openPrs += (r.pullRequests || []).filter(function (p) { return p.state === 'open'; }).length;
      openIssues += (r.issues || []).filter(function (i) { return i.state === 'open'; }).length;
      if (r.ciStatus === 'failure') failedCi++;
      else if (r.ciStatus === 'success') passingCi++;
      if (r.category === 'plugin') pluginsCount++;
      releasesCount += (r.releases || []).length;
    });

    const hubRepos = scopedRepos.filter(function (r) { return r.category === 'hub'; });
    const serverRepos = scopedRepos.filter(function (r) { return r.category === 'server' || r.category === 'bot' || r.category === 'other'; });
    const pluginRepos = scopedRepos.filter(function (r) { return r.category === 'plugin'; });

    const feed = core.getFeed(_ctx, {
      serverId: getScopeServerId(),
      accountId: st.activeAccountId && st.activeAccountId !== 'all' ? st.activeAccountId : undefined,
      filter: ui.feedFilter
    });
    const unreadCount = feed.filter(function (f) { return f.unread; }).length;

    const feedFilters = [
      { id: 'all', label: 'Все' },
      { id: 'commits', label: 'Коммиты' },
      { id: 'prs', label: 'PR и Issues' },
      { id: 'ci', label: 'CI и Ошибки' },
      { id: 'releases', label: 'Релизы и Плагины' }
    ];

    return `
      <div class="lgh-page lgh-scroll">
        <div class="lgh-kpi-grid">
          <div class="lgh-kpi-card">
            <div class="lgh-kpi-top">
              <span class="lgh-kpi-label">Подключённые репозитории</span>
              ${ico('github', 14)}
            </div>
            <div class="lgh-kpi-val lgh-num">${scopedRepos.length}</div>
            <div class="lgh-kpi-sub">
              <span>Аккаунтов: ${visibleAccounts.length}</span>
              <span>·</span>
              <span>Хаб: ${hubRepos.length}</span>
            </div>
          </div>

          <div class="lgh-kpi-card">
            <div class="lgh-kpi-top">
              <span class="lgh-kpi-label">Открытые PR / Issues</span>
              ${ico('pr', 14)}
            </div>
            <div class="lgh-kpi-val lgh-num">${openPrs} / ${openIssues}</div>
            <div class="lgh-kpi-sub">
              <span>Pull Requests: ${openPrs}</span>
              <span>·</span>
              <span>Issues: ${openIssues}</span>
            </div>
          </div>

          <div class="lgh-kpi-card">
            <div class="lgh-kpi-top">
              <span class="lgh-kpi-label">CI/CD Actions статус</span>
              <span class="lgh-dot ${failedCi > 0 ? 'is-err' : 'is-ok'}"></span>
            </div>
            <div class="lgh-kpi-val lgh-num">${failedCi > 0 ? (failedCi + ' сбой') : 'Всё ок'}</div>
            <div class="lgh-kpi-sub">
              <span style="color:var(--cu-green-text)">Успешно: ${passingCi}</span>
              ${failedCi > 0 ? `<span style="color:var(--cu-red-text)">Сбои: ${failedCi}</span>` : ''}
            </div>
          </div>

          <div class="lgh-kpi-card">
            <div class="lgh-kpi-top">
              <span class="lgh-kpi-label">Плагины / Релизы</span>
              ${ico('plug', 14)}
            </div>
            <div class="lgh-kpi-val lgh-num">${pluginsCount} / ${releasesCount}</div>
            <div class="lgh-kpi-sub">
              <span>Плагин-репо: ${pluginsCount}</span>
              <span>·</span>
              <span>Теги: ${releasesCount}</span>
            </div>
          </div>
        </div>

        <div class="lgh-monitor-grid">
          <div class="lgh-health-groups">
            ${hubRepos.length ? `
              <section>
                <div class="lgh-section-label">Hub Laconio (crm-laconio)</div>
                <div class="lgh-repo-grid">
                  ${hubRepos.map(function (r) { return renderRepoHealthCard(core, r, accountsMap); }).join('')}
                </div>
              </section>
            ` : ''}

            ${serverRepos.length ? `
              <section>
                <div class="lgh-section-label">Сервер и инфраструктура</div>
                <div class="lgh-repo-grid">
                  ${serverRepos.map(function (r) { return renderRepoHealthCard(core, r, accountsMap); }).join('')}
                </div>
              </section>
            ` : ''}

            ${pluginRepos.length ? `
              <section>
                <div class="lgh-section-label">Серверные плагины</div>
                <div class="lgh-repo-grid">
                  ${pluginRepos.map(function (r) { return renderRepoHealthCard(core, r, accountsMap); }).join('')}
                </div>
              </section>
            ` : ''}

            ${scopedRepos.length === 0 ? `
              <div class="lgh-card">
                <div class="lgh-empty">
                  <div>Нет доступных репозиториев для выбранного фильтра сервера или аккаунта.</div>
                  <button type="button" class="lgh-btn lgh-btn-sm" data-lgh-action="reset-filters">Показать все</button>
                </div>
              </div>
            ` : ''}
          </div>

          <div class="lgh-card">
            <div class="lgh-card-head">
              <div class="lgh-card-title">
                ${ico('activity', 14)}
                <span>Живая лента и алерты</span>
                ${unreadCount > 0 ? `<span class="lgh-pill lgh-pill-err">${unreadCount} новых</span>` : ''}
              </div>
              <button type="button" class="lgh-btn lgh-btn-ghost lgh-btn-sm" data-lgh-action="mark-alerts-read" ${unreadCount === 0 ? 'disabled' : ''}>
                ${ico('check', 12)} Прочитано
              </button>
            </div>

            <div class="lgh-feed-filters">
              ${feedFilters.map(function (f) {
                return `<button type="button" class="lgh-filter-chip ${ui.feedFilter === f.id ? 'is-active' : ''}" data-lgh-feed-filter="${f.id}">${esc(f.label)}</button>`;
              }).join('')}
            </div>

            <div class="lgh-feed-list lgh-scroll">
              ${feed.length === 0 ? `
                <div class="lgh-empty">Событий по выбранному фильтру пока нет.</div>
              ` : feed.slice(0, 35).map(function (ev) {
                const isErr = ev.severity === 'error';
                const isOk = ev.severity === 'success';
                const evIcon = ev.kind === 'ci' ? (isErr ? 'alert' : 'play')
                  : ev.kind === 'pr' ? 'pr'
                  : ev.kind === 'issue' ? 'issue'
                  : ev.kind === 'release' ? 'tag'
                  : ev.kind === 'plugin_sync' ? 'plug'
                  : 'commit';
                return `
                  <div class="lgh-feed-item ${ev.unread ? 'is-unread' : ''} ${isErr ? 'is-error' : ''}">
                    <div class="lgh-feed-ico ${isErr ? 'is-err' : (isOk ? 'is-ok' : '')}">${ico(evIcon, 13)}</div>
                    <div class="lgh-feed-content">
                      <div class="lgh-feed-title">${esc(ev.title)}</div>
                      ${ev.detail ? `<div style="font-size:12px;color:var(--text-secondary)">${esc(ev.detail)}</div>` : ''}
                      <div class="lgh-feed-meta">
                        ${ev.repoFullName ? `<span class="lgh-mono">${esc(ev.repoFullName)}</span>` : ''}
                        ${ev.actor ? `<span>· ${esc(ev.actor)}</span>` : ''}
                        <span>· ${esc(formatRelTime(ev.timestamp))}</span>
                      </div>
                      ${(isErr || ev.repoId) ? `
                        <div class="lgh-feed-actions">
                          ${ev.repoId ? `
                            <button type="button" class="lgh-btn lgh-btn-subtle lgh-btn-sm" data-lgh-action="open-repo" data-repo-id="${esc(ev.repoId)}" data-target-tab="${ev.kind === 'ci' ? 'actions' : (ev.kind === 'pr' || ev.kind === 'issue' ? 'prs' : 'repos')}">
                              Открыть
                            </button>
                          ` : ''}
                          ${isErr && perms.canUseAiBridge ? `
                            <button type="button" class="lgh-btn lgh-btn-ai lgh-btn-sm" data-lgh-action="ai-diagnose-feed" data-feed-title="${esc(ev.title)}" data-feed-repo="${esc(ev.repoFullName || '')}" data-feed-detail="${esc(ev.detail || '')}">
                              ${ico('sparkles', 12)} Разобрать с ИИ
                            </button>
                          ` : ''}
                        </div>
                      ` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // Tab 2: Repositories & Code Viewer / In-App Editor
  // =========================================================================

  function renderCodeViewerTable(content) {
    const lines = String(content == null ? '' : content).split('\n');
    return `
      <div class="lgh-code-viewer lgh-scroll">
        <table class="lgh-code-table">
          <tbody>
            ${lines.map(function (ln, idx) {
              return `<tr><td class="lgh-code-ln">${idx + 1}</td><td class="lgh-code-line">${esc(ln)}</td></tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderReposTab(core, st, perms, visibleAccounts, scopedRepos) {
    const categories = [
      { id: 'all', label: 'Все' },
      { id: 'hub', label: 'Хаб' },
      { id: 'server', label: 'Сервер' },
      { id: 'plugin', label: 'Плагины' },
      { id: 'bot', label: 'Боты' }
    ];

    const filteredRepos = scopedRepos.filter(function (r) {
      if (ui.repoCategory !== 'all' && r.category !== ui.repoCategory) return false;
      if (ui.repoSearch) {
        const hay = (r.fullName + ' ' + (r.description || '') + ' ' + (r.language || '')).toLowerCase();
        if (!hay.includes(ui.repoSearch.toLowerCase())) return false;
      }
      return true;
    });

    const activeRepo = filteredRepos.find(function (r) { return r.id === st.selectedRepoId; })
      || scopedRepos.find(function (r) { return r.id === st.selectedRepoId; })
      || filteredRepos[0]
      || scopedRepos[0]
      || null;

    const canWriteRepo = activeRepo ? core.canAccessRepo(activeRepo, _ctx, 'write') : false;
    const canManage = perms.canManageAccounts;
    const tree = (activeRepo && Array.isArray(activeRepo.tree)) ? activeRepo.tree : [];
    let selectedPath = st.selectedFilePath || (tree[0] ? tree[0].path : '');
    if (activeRepo && selectedPath && (!activeRepo.files || !Object.prototype.hasOwnProperty.call(activeRepo.files, selectedPath))) {
      const firstFile = tree.find(function (t) { return t.type !== 'dir'; });
      if (firstFile && activeRepo.files && Object.prototype.hasOwnProperty.call(activeRepo.files, firstFile.path)) {
        selectedPath = firstFile.path;
      }
    }

    const fileContent = activeRepo && activeRepo.files && Object.prototype.hasOwnProperty.call(activeRepo.files, selectedPath)
      ? activeRepo.files[selectedPath]
      : '';

    const diffObj = ui.editMode
      ? core.computeSimpleDiff(ui.originalContent, ui.draftContent, selectedPath)
      : null;

    const branches = (activeRepo && Array.isArray(activeRepo.branches) && activeRepo.branches.length)
      ? activeRepo.branches
      : [(activeRepo && activeRepo.defaultBranch) || 'main'];

    return `
      <div class="lgh-split-workspace">
        <aside class="lgh-sidebar">
          <div class="lgh-sidebar-head">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
              <span style="font-size:12px;font-weight:600;color:var(--text-secondary)">Репозитории (${filteredRepos.length})</span>
              ${(perms.canManageAccounts || perms.canWrite) ? `
                <button type="button" class="lgh-btn lgh-btn-subtle lgh-btn-sm" data-lgh-action="open-modal" data-modal="add-repo">
                  ${ico('plus', 12)} Репо
                </button>
              ` : ''}
            </div>
            <input type="text" class="lgh-input" style="height:28px;font-size:12px" placeholder="Поиск репозитория..." value="${esc(ui.repoSearch)}" data-lgh-input="repo-search" />
            <div class="lgh-cat-pills">
              ${categories.map(function (c) {
                return `<button type="button" class="lgh-filter-chip ${ui.repoCategory === c.id ? 'is-active' : ''}" data-lgh-repo-cat="${c.id}">${esc(c.label)}</button>`;
              }).join('')}
            </div>
          </div>

          <div class="lgh-repo-list lgh-scroll">
            ${filteredRepos.length === 0 ? `
              <div class="lgh-empty" style="padding:14px">Репозитории не найдены</div>
            ` : filteredRepos.map(function (r) {
              const isSel = activeRepo && activeRepo.id === r.id;
              return `
                <button type="button" class="lgh-repo-row ${isSel ? 'is-active' : ''}" data-lgh-action="select-repo" data-repo-id="${esc(r.id)}">
                  <span class="lgh-repo-row-main">
                    <span class="lgh-repo-row-title">${esc(r.name)}</span>
                    <span class="lgh-repo-row-sub lgh-mono">${esc(r.owner)} · ${esc(r.language || r.category)}</span>
                  </span>
                  <span class="lgh-dot ${ciDotClass(r.ciStatus)}"></span>
                </button>
              `;
            }).join('')}
          </div>

          ${activeRepo ? `
            <div class="lgh-branch-bar">
              ${ico('branch', 13)}
              <select class="lgh-compact-select" style="flex:1;min-width:0" data-lgh-change="select-branch" data-repo-id="${esc(activeRepo.id)}">
                ${branches.map(function (b) {
                  return `<option value="${esc(b)}" ${(activeRepo.activeBranch || activeRepo.defaultBranch) === b ? 'selected' : ''}>${esc(b)}</option>`;
                }).join('')}
              </select>
              <button type="button" class="lgh-btn lgh-btn-subtle lgh-btn-sm" data-lgh-action="open-modal" data-modal="create-branch" data-repo-id="${esc(activeRepo.id)}" ${!canWriteRepo ? 'disabled title="Требуется право githubWrite"' : ''}>
                ${ico('plus', 12)} Ветка
              </button>
            </div>

            <div class="lgh-tree-wrap lgh-scroll">
              <div style="padding:2px 6px 5px;font-size:12px;font-weight:600;color:var(--text-muted)">Файлы (${tree.length})</div>
              ${tree.length === 0 ? `
                <div class="lgh-empty" style="padding:12px">Дерево файлов пусто</div>
              ` : tree.map(function (node) {
                const isSel = node.path === selectedPath;
                return `
                  <button type="button" class="lgh-tree-item ${isSel ? 'is-active' : ''}" data-lgh-action="select-file" data-repo-id="${esc(activeRepo.id)}" data-file-path="${esc(node.path)}">
                    ${ico(node.type === 'dir' ? 'folder' : 'file', 13)}
                    <span class="lgh-tree-path lgh-mono" title="${esc(node.path)}">${esc(node.path)}</span>
                    <span style="color:var(--text-muted);font-size:11px;flex-shrink:0">${node.type === 'dir' ? '' : formatSize(node.size)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          ` : ''}
        </aside>

        <section class="lgh-main-pane">
          ${!activeRepo ? `
            <div class="lgh-empty" style="margin:auto">Выберите репозиторий слева для просмотра кода, коммитов и прав доступа.</div>
          ` : `
            <div class="lgh-pane-header">
              <div class="lgh-pane-title-wrap">
                <span class="lgh-pane-title lgh-mono">${esc(activeRepo.fullName)}</span>
                <span class="lgh-pill lgh-mono">${ico('branch', 11)} ${esc(activeRepo.activeBranch || activeRepo.defaultBranch)}</span>
                ${activeRepo.currentTag ? `<span class="lgh-pill lgh-mono">${ico('tag', 11)} ${esc(activeRepo.currentTag)}</span>` : ''}
                ${ciPillHtml(activeRepo.ciStatus)}
              </div>

              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <div class="lgh-seg-nav">
                  <button type="button" class="lgh-nav-btn ${ui.repoSubTab === 'code' ? 'is-active' : ''}" data-lgh-repo-sub="code">${ico('code', 12)} Код</button>
                  <button type="button" class="lgh-nav-btn ${ui.repoSubTab === 'commits' ? 'is-active' : ''}" data-lgh-repo-sub="commits">${ico('commit', 12)} Коммиты (${(activeRepo.commits || []).length})</button>
                  <button type="button" class="lgh-nav-btn ${ui.repoSubTab === 'access' ? 'is-active' : ''}" data-lgh-repo-sub="access">${ico('shield', 12)} Доступ</button>
                </div>
                <button type="button" class="lgh-btn lgh-btn-subtle lgh-btn-sm" data-lgh-action="refresh-repo" data-repo-id="${esc(activeRepo.id)}">
                  ${ico('refresh', 12)} Обновить
                </button>
              </div>
            </div>

            <div class="lgh-pane-content lgh-scroll">
              ${ui.repoSubTab === 'code' ? `
                ${activeRepo.description ? `<div style="font-size:13px;color:var(--text-secondary)">${esc(activeRepo.description)}</div>` : ''}
                <div class="lgh-code-card">
                  <div class="lgh-code-toolbar">
                    <div style="display:flex;align-items:center;gap:8px;min-width:0">
                      ${ico('file', 13)}
                      <span class="lgh-mono" style="font-size:12px;font-weight:600;color:var(--text-primary)">${esc(selectedPath || 'Файл не выбран')}</span>
                      ${ui.fileLoading ? '<span class="lgh-pill">Загрузка...</span>' : ''}
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                      ${selectedPath && perms.canUseAiBridge ? `
                        <button type="button" class="lgh-btn lgh-btn-ghost lgh-btn-sm" data-lgh-action="ai-review-file" data-repo-id="${esc(activeRepo.id)}" data-file-path="${esc(selectedPath)}">
                          ${ico('sparkles', 12)} Ревью файла ИИ
                        </button>
                      ` : ''}
                      ${selectedPath ? `
                        <button type="button" class="lgh-btn ${ui.editMode ? 'lgh-btn-primary' : 'lgh-btn-subtle'} lgh-btn-sm" data-lgh-action="toggle-edit-file" data-repo-id="${esc(activeRepo.id)}" data-file-path="${esc(selectedPath)}" ${!canWriteRepo ? 'disabled title="Требуется право githubWrite"' : ''}>
                          ${ico('edit', 12)} ${ui.editMode ? 'Отменить правку' : 'Редактировать'}
                        </button>
                      ` : ''}
                    </div>
                  </div>

                  ${ui.fileError ? `
                    <div class="lgh-banner is-warn" style="margin:10px">${esc(ui.fileError)}</div>
                  ` : ui.editMode ? `
                    <textarea class="lgh-code-editor lgh-scroll" data-lgh-input="code-draft" spellcheck="false">${esc(ui.draftContent)}</textarea>
                  ` : renderCodeViewerTable(fileContent)}
                </div>

                ${ui.editMode ? `
                  <div class="lgh-diff-box" data-lgh-live-diff>
                    <div class="lgh-diff-head">
                      <span>Предпросмотр изменений (Unified Diff)</span>
                      <span class="lgh-mono">
                        <span style="color:var(--cu-green-text)">+${diffObj ? diffObj.additions : 0}</span>
                        /
                        <span style="color:var(--cu-red-text)">-${diffObj ? diffObj.deletions : 0}</span>
                      </span>
                    </div>
                    <div class="lgh-diff-pre lgh-scroll">${renderDiffLinesHtml(diffObj ? diffObj.text : '')}</div>
                  </div>

                  <div class="lgh-commit-bar">
                    <div style="font-size:12px;font-weight:600;color:var(--text-primary)">Коммит изменений в ${esc(activeRepo.fullName)}</div>
                    <input type="text" class="lgh-input" placeholder="Сообщение коммита (например: fix: обновить конфиг лимитов)" value="${esc(ui.commitMessage)}" data-lgh-input="commit-message" />
                    <div class="lgh-commit-row">
                      <label class="lgh-check-label">
                        <input type="checkbox" data-lgh-toggle="commit-as-pr" ${ui.commitAsPr ? 'checked' : ''} />
                        <span>Создать новую ветку и открыть Pull Request</span>
                      </label>
                      ${ui.commitAsPr ? `
                        <input type="text" class="lgh-input lgh-mono" style="max-width:240px;height:28px;font-size:12px" placeholder="feat/my-patch" value="${esc(ui.commitNewBranch)}" data-lgh-input="commit-branch" />
                      ` : `<span class="lgh-pill lgh-mono">Прямой коммит в ${esc(activeRepo.activeBranch || activeRepo.defaultBranch)}</span>`}
                      <button type="button" class="lgh-btn lgh-btn-primary lgh-btn-sm" style="margin-left:auto" data-lgh-action="submit-commit" data-repo-id="${esc(activeRepo.id)}" data-file-path="${esc(selectedPath)}">
                        ${ico('check', 13)} ${ui.commitAsPr ? 'Закоммитить и создать PR' : 'Закоммитить изменения'}
                      </button>
                    </div>
                  </div>
                ` : ''}
              ` : ui.repoSubTab === 'commits' ? `
                <div class="lgh-card">
                  <div class="lgh-card-head">
                    <span class="lgh-card-title">${ico('commit', 14)} Последние коммиты (${(activeRepo.commits || []).length})</span>
                    <span class="lgh-pill lgh-mono">${esc(activeRepo.activeBranch || activeRepo.defaultBranch)}</span>
                  </div>
                  ${(activeRepo.commits || []).length === 0 ? `
                    <div class="lgh-empty">История коммитов пуста.</div>
                  ` : (activeRepo.commits || []).map(function (cm) {
                    const isExp = ui.expandedCommitSha === cm.sha;
                    return `
                      <div class="lgh-commit-item" style="flex-direction:column;align-items:stretch;gap:8px">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
                          <div style="min-width:0;flex:1">
                            <div style="font-size:13px;font-weight:500;color:var(--text-primary)">${esc(cm.message)}</div>
                            <div style="font-size:12px;color:var(--text-muted);margin-top:2px">
                              ${esc(cm.author)} · ветка <span class="lgh-mono">${esc(cm.branch || activeRepo.defaultBranch)}</span> · ${esc(formatRelTime(cm.timestamp))}
                              ${(cm.additions || cm.deletions) ? ` · <span class="lgh-mono" style="color:var(--cu-green-text)">+${cm.additions || 0}</span>/<span class="lgh-mono" style="color:var(--cu-red-text)">-${cm.deletions || 0}</span>` : ''}
                            </div>
                          </div>
                          <div style="display:flex;align-items:center;gap:6px">
                            <span class="lgh-sha-badge">${esc(cm.sha)}</span>
                            ${cm.diff ? `<button type="button" class="lgh-btn lgh-btn-subtle lgh-btn-sm" data-lgh-action="toggle-commit-diff" data-sha="${esc(cm.sha)}">${isExp ? 'Скрыть diff' : 'Diff'}</button>` : ''}
                          </div>
                        </div>
                        ${isExp && cm.diff ? `
                          <div class="lgh-diff-box">
                            <div class="lgh-diff-pre">${renderDiffLinesHtml(cm.diff)}</div>
                          </div>
                        ` : ''}
                      </div>
                    `;
                  }).join('')}
                </div>
              ` : `
                <div class="lgh-card">
                  <div class="lgh-card-head">
                    <span class="lgh-card-title">${ico('shield', 14)} Политика доступа и ИИ для ${esc(activeRepo.fullName)}</span>
                    <button type="button" class="lgh-btn lgh-btn-subtle lgh-btn-sm" data-lgh-tab="accounts">Открыть полную матрицу</button>
                  </div>
                  <div class="lgh-card-body" style="display:flex;flex-direction:column;gap:12px">
                    <div class="lgh-repo-meta">
                      <span class="lgh-pill">Серверы: ${esc(formatServerBindings(activeRepo.serverIds, _ctx))}</span>
                      <span class="lgh-pill">AI-политика: ${esc(core.getEffectiveAiPolicy(activeRepo))}</span>
                      <span class="lgh-pill">Право записи: ${canWriteRepo ? 'Разрешено' : 'Только чтение'}</span>
                    </div>
                    <div>
                      <div class="lgh-field-label" style="margin-bottom:6px">Разрешённые роли Hub Laconio</div>
                      <div class="lgh-check-group">
                        ${getRolesList(_ctx).map(function (role) {
                          const parentAcc = core.getAccountById(activeRepo.accountId);
                          const effectiveRoles = Array.isArray(activeRepo.allowedRoles)
                            ? activeRepo.allowedRoles
                            : ((parentAcc && parentAcc.allowedRoles) || ['owner', 'coder']);
                          const checked = role.id === 'owner' || effectiveRoles.includes(role.id);
                          return `
                            <label class="lgh-check-label">
                              <input type="checkbox" ${checked ? 'checked' : ''} ${(!canManage || role.id === 'owner') ? 'disabled' : ''} data-lgh-matrix-role="repo" data-entity-id="${esc(activeRepo.id)}" data-role-id="${esc(role.id)}" />
                              <span>${esc(role.name)}</span>
                            </label>
                          `;
                        }).join('')}
                      </div>
                    </div>
                    ${!canManage ? '<div class="lgh-field-hint">Изменение матрицы доступа и AI-политик доступно ролям с правом githubManageAccounts.</div>' : ''}
                  </div>
                </div>
              `}
            </div>
          `}
        </section>
      </div>
    `;
  }

  // =========================================================================
  // Tab 3: Pull Requests & Issues
  // =========================================================================

  function renderPrsTab(core, st, perms, scopedRepos) {
    const repoFilter = ui.prsRepoFilter;
    const reposForList = repoFilter === 'all'
      ? scopedRepos
      : scopedRepos.filter(function (r) { return r.id === repoFilter; });

    const allPrs = [];
    const allIssues = [];
    reposForList.forEach(function (r) {
      (r.pullRequests || []).forEach(function (pr) {
        allPrs.push({ repo: r, item: pr, key: r.id + '::' + pr.number });
      });
      (r.issues || []).forEach(function (iss) {
        allIssues.push({ repo: r, item: iss, key: r.id + '::' + iss.number });
      });
    });

    const isPrView = ui.prsSubTab === 'pr';
    const list = isPrView ? allPrs : allIssues;
    const selectedKey = isPrView ? ui.selectedPrKey : ui.selectedIssueKey;
    const activeEntry = list.find(function (x) { return x.key === selectedKey; }) || list[0] || null;
    if (activeEntry) {
      if (isPrView) ui.selectedPrKey = activeEntry.key;
      else ui.selectedIssueKey = activeEntry.key;
    }

    const canWriteActive = activeEntry ? core.canAccessRepo(activeEntry.repo, _ctx, 'write') : false;

    return `
      <div class="lgh-prs-workspace">
        <aside class="lgh-list-pane">
          <div class="lgh-list-controls">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
              <div class="lgh-seg-nav">
                <button type="button" class="lgh-nav-btn ${isPrView ? 'is-active' : ''}" data-lgh-prs-sub="pr">
                  ${ico('pr', 12)} PR (${allPrs.length})
                </button>
                <button type="button" class="lgh-nav-btn ${!isPrView ? 'is-active' : ''}" data-lgh-prs-sub="issue">
                  ${ico('issue', 12)} Issues (${allIssues.length})
                </button>
              </div>
              <button type="button" class="lgh-btn lgh-btn-primary lgh-btn-sm" data-lgh-action="open-modal" data-modal="${isPrView ? 'create-pr' : 'create-issue'}" ${!perms.canWrite ? 'disabled title="Требуется право githubWrite"' : ''}>
                ${ico('plus', 12)} ${isPrView ? 'PR' : 'Issue'}
              </button>
            </div>

            <select class="lgh-compact-select" data-lgh-change="prs-repo-filter">
              <option value="all" ${repoFilter === 'all' ? 'selected' : ''}>Все репозитории (${scopedRepos.length})</option>
              ${scopedRepos.map(function (r) {
                return `<option value="${esc(r.id)}" ${repoFilter === r.id ? 'selected' : ''}>${esc(r.fullName)}</option>`;
              }).join('')}
            </select>
          </div>

          <div class="lgh-list-items lgh-scroll">
            ${list.length === 0 ? `
              <div class="lgh-empty">${isPrView ? 'Нет Pull Requests.' : 'Нет Issues.'}</div>
            ` : list.map(function (entry) {
              const it = entry.item;
              const isSel = activeEntry && activeEntry.key === entry.key;
              const stateCls = it.state === 'merged' ? 'lgh-pill-accent'
                : (it.state === 'open' ? 'lgh-pill-ok' : 'lgh-pill');
              const stateLabel = it.state === 'merged' ? 'Merged'
                : (it.draft ? 'Draft' : (it.state === 'open' ? 'Open' : 'Closed'));
              return `
                <button type="button" class="lgh-pr-item ${isSel ? 'is-active' : ''}" data-lgh-action="select-pr-item" data-item-key="${esc(entry.key)}">
                  <div class="lgh-pr-item-title">
                    <span class="lgh-mono" style="color:var(--text-muted)">#${esc(it.number)}</span>
                    ${esc(it.title)}
                  </div>
                  <div class="lgh-pr-item-meta">
                    <span class="lgh-pill ${stateCls}">${stateLabel}</span>
                    <span class="lgh-mono">${esc(entry.repo.name)}</span>
                    <span>· ${esc(it.author)}</span>
                    ${isPrView && it.ciStatus ? `<span class="lgh-dot ${ciDotClass(it.ciStatus)}"></span>` : ''}
                    ${!isPrView && it.linkedTaskCode ? `<span class="lgh-pill lgh-pill-info lgh-mono">${esc(it.linkedTaskCode)}</span>` : ''}
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        </aside>

        <section class="lgh-main-pane">
          ${!activeEntry ? `
            <div class="lgh-empty" style="margin:auto">Выберите ${isPrView ? 'Pull Request' : 'Issue'} из списка слева.</div>
          ` : (function () {
            const it = activeEntry.item;
            const repo = activeEntry.repo;
            const comments = Array.isArray(it.comments) ? it.comments : [];
            return `
              <div class="lgh-pane-header">
                <div class="lgh-pane-title-wrap">
                  <span class="lgh-pill ${it.state === 'merged' ? 'lgh-pill-accent' : (it.state === 'open' ? 'lgh-pill-ok' : '')}">
                    ${it.state === 'merged' ? 'Merged' : (it.draft ? 'Draft' : (it.state === 'open' ? 'Open' : 'Closed'))}
                  </span>
                  <span class="lgh-pane-title">#${esc(it.number)} ${esc(it.title)}</span>
                </div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  ${perms.canUseAiBridge ? `
                    <button type="button" class="lgh-btn lgh-btn-ai lgh-btn-sm" data-lgh-action="ai-review-pr" data-repo-id="${esc(repo.id)}" data-item-number="${esc(it.number)}" data-item-kind="${isPrView ? 'pr' : 'issue'}">
                      ${ico('sparkles', 12)} ${isPrView ? 'Ревью от ИИ' : 'Разобрать с ИИ'}
                    </button>
                  ` : ''}
                  ${isPrView && it.state === 'open' ? `
                    <button type="button" class="lgh-btn lgh-btn-success lgh-btn-sm" data-lgh-action="merge-pr" data-repo-id="${esc(repo.id)}" data-pr-number="${esc(it.number)}" ${!canWriteActive ? 'disabled title="Требуется право githubWrite"' : ''}>
                      ${ico('check', 13)} Merge PR
                    </button>
                  ` : ''}
                </div>
              </div>

              <div class="lgh-pane-content lgh-scroll">
                <div class="lgh-repo-meta">
                  <span class="lgh-pill lgh-mono">${esc(repo.fullName)}</span>
                  ${isPrView ? `<span class="lgh-pill lgh-mono">${esc(it.head)} → ${esc(it.base)}</span>` : ''}
                  ${isPrView ? `<span class="lgh-pill lgh-mono"><span style="color:var(--cu-green-text)">+${it.additions || 0}</span> / <span style="color:var(--cu-red-text)">-${it.deletions || 0}</span></span>` : ''}
                  ${isPrView && it.ciStatus ? ciPillHtml(it.ciStatus) : ''}
                  ${!isPrView && it.linkedTaskCode ? `<span class="lgh-pill lgh-pill-info">Задача Hub Laconio: <strong class="lgh-mono">${esc(it.linkedTaskCode)}</strong></span>` : ''}
                  ${!isPrView && Array.isArray(it.labels) ? it.labels.map(function (lb) { return `<span class="lgh-pill">${esc(lb)}</span>`; }).join('') : ''}
                  <span style="color:var(--text-muted)">Автор: ${esc(it.author)} · ${esc(formatRelTime(it.updatedAt || it.createdAt))}</span>
                </div>

                ${it.body ? `
                  <div class="lgh-card">
                    <div class="lgh-card-body" style="white-space:pre-wrap;font-size:13px">${esc(it.body)}</div>
                  </div>
                ` : ''}

                ${isPrView && it.diff ? `
                  <div class="lgh-diff-box">
                    <div class="lgh-diff-head">
                      <span>Diff изменений (${it.changedFiles || 1} файлов)</span>
                      <span class="lgh-mono">+${it.additions || 0} / -${it.deletions || 0}</span>
                    </div>
                    <div class="lgh-diff-pre lgh-scroll">${renderDiffLinesHtml(it.diff)}</div>
                  </div>
                ` : ''}

                <div>
                  <div class="lgh-section-label">Комментарии (${comments.length})</div>
                  <div class="lgh-comment-list">
                    ${comments.length === 0 ? '<div class="lgh-field-hint">Комментариев пока нет.</div>' : comments.map(function (cm) {
                      return `
                        <div class="lgh-comment-card">
                          <div class="lgh-comment-head">
                            <span><span class="lgh-comment-author">${esc(cm.author)}</span> ${cm.role ? `· ${esc(cm.role)}` : ''}</span>
                            <span>${esc(formatRelTime(cm.createdAt))}</span>
                          </div>
                          <div class="lgh-comment-body">${esc(cm.body)}</div>
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>

                <div class="lgh-card">
                  <div class="lgh-card-body" style="display:flex;flex-direction:column;gap:8px">
                    <textarea class="lgh-textarea" placeholder="Написать комментарий к #${esc(it.number)}..." data-lgh-input="comment-draft" ${!canWriteActive ? 'disabled' : ''}>${esc(ui.commentDraft)}</textarea>
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                      <span class="lgh-field-hint">${canWriteActive ? 'Комментарий отправится в GitHub и запишется в аудит.' : 'Только чтение (нет права githubWrite).'}</span>
                      <button type="button" class="lgh-btn lgh-btn-primary lgh-btn-sm" data-lgh-action="submit-comment" data-repo-id="${esc(repo.id)}" data-item-number="${esc(it.number)}" ${!canWriteActive ? 'disabled' : ''}>
                        Отправить комментарий
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            `;
          })()}
        </section>
      </div>
    `;
  }

  // =========================================================================
  // Tab 4: Actions CI/CD, Releases & Server Plugins Sync
  // =========================================================================

  function renderActionsTab(core, st, perms, scopedRepos) {
    const repoFilter = ui.actionsRepoFilter;
    const targetRepos = repoFilter === 'all'
      ? scopedRepos
      : scopedRepos.filter(function (r) { return r.id === repoFilter; });

    const allRuns = [];
    const allReleases = [];
    const pluginRepos = [];

    targetRepos.forEach(function (r) {
      (r.workflows || []).forEach(function (w) {
        allRuns.push({ repo: r, run: w });
      });
      (r.releases || []).forEach(function (rel) {
        allReleases.push({ repo: r, release: rel });
      });
      if (r.category === 'plugin' || r.pluginJar) {
        pluginRepos.push(r);
      }
    });

    allRuns.sort(function (a, b) {
      return new Date(b.run.updatedAt || 0).getTime() - new Date(a.run.updatedAt || 0).getTime();
    });
    allReleases.sort(function (a, b) {
      return new Date(b.release.publishedAt || 0).getTime() - new Date(a.release.publishedAt || 0).getTime();
    });

    const servers = getServersList(_ctx);

    return `
      <div class="lgh-page lgh-scroll">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <select class="lgh-compact-select" data-lgh-change="actions-repo-filter">
              <option value="all" ${repoFilter === 'all' ? 'selected' : ''}>Все репозитории (${scopedRepos.length})</option>
              ${scopedRepos.map(function (r) {
                return `<option value="${esc(r.id)}" ${repoFilter === r.id ? 'selected' : ''}>${esc(r.fullName)}</option>`;
              }).join('')}
            </select>
            <span class="lgh-pill">Запусков CI: ${allRuns.length}</span>
            <span class="lgh-pill">Плагинов: ${pluginRepos.length}</span>
          </div>
          <button type="button" class="lgh-btn lgh-btn-primary lgh-btn-sm" data-lgh-action="open-modal" data-modal="create-release" ${!perms.canDeploy ? 'disabled title="Требуется право githubDeploy"' : ''}>
            ${ico('tag', 13)} + Новый релиз / тег
          </button>
        </div>

        <div class="lgh-actions-layout">
          <div class="lgh-card">
            <div class="lgh-card-head">
              <span class="lgh-card-title">${ico('play', 14)} GitHub Actions CI/CD Workflows</span>
              <span class="lgh-pill">${allRuns.filter(function (x) { return x.run.conclusion === 'failure'; }).length} сбоев</span>
            </div>

            ${allRuns.length === 0 ? `
              <div class="lgh-empty">Нет запусков GitHub Actions.</div>
            ` : allRuns.map(function (entry) {
              const r = entry.repo;
              const w = entry.run;
              const isFail = w.conclusion === 'failure';
              const isExp = Boolean(ui.expandedRunIds[w.id]);
              const canDeploy = core.canAccessRepo(r, _ctx, 'deploy');
              return `
                <div class="lgh-run-item">
                  <div class="lgh-run-head">
                    <div style="min-width:0;flex:1">
                      <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
                        <span class="lgh-dot ${ciDotClass(w.conclusion || w.status)}"></span>
                        <span style="font-size:13px;font-weight:600;color:var(--text-primary)">${esc(w.name)}</span>
                        <span class="lgh-mono" style="font-size:12px;color:var(--text-muted)">#${esc(w.id)}</span>
                        ${ciPillHtml(w.conclusion || w.status)}
                      </div>
                      <div style="font-size:12px;color:var(--text-muted);margin-top:4px;display:flex;gap:8px;flex-wrap:wrap">
                        <span class="lgh-mono">${esc(r.fullName)}</span>
                        <span class="lgh-mono">${ico('branch', 11)} ${esc(w.branch)}</span>
                        <span class="lgh-mono">${esc(w.commitSha || '')}</span>
                        <span>${esc(w.actor || '')} · ${w.durationSec ? (w.durationSec + 'с') : '—'} · ${esc(formatRelTime(w.updatedAt))}</span>
                      </div>
                    </div>

                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                      <button type="button" class="lgh-btn lgh-btn-subtle lgh-btn-sm" data-lgh-action="toggle-run-logs" data-run-id="${esc(w.id)}">
                        ${ico('terminal', 12)} ${isExp ? 'Скрыть логи' : 'Логи'}
                      </button>
                      <button type="button" class="lgh-btn lgh-btn-sm" data-lgh-action="rerun-workflow" data-repo-id="${esc(r.id)}" data-run-id="${esc(w.id)}" ${!canDeploy ? 'disabled title="Требуется право githubDeploy"' : ''}>
                        ${ico('refresh', 12)} Перезапустить
                      </button>
                      ${isFail && perms.canUseAiBridge ? `
                        <button type="button" class="lgh-btn lgh-btn-ai lgh-btn-sm" data-lgh-action="ai-diagnose-run" data-repo-id="${esc(r.id)}" data-run-id="${esc(w.id)}">
                          ${ico('sparkles', 12)} Диагностика ИИ
                        </button>
                      ` : ''}
                    </div>
                  </div>
                  ${isExp ? `
                    <div class="lgh-run-logs">${esc((w.logs && w.logs.length) ? w.logs.join('\n') : 'Логи шагов недоступны.')}</div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>

          <div style="display:flex;flex-direction:column;gap:14px;min-width:0">
            <div class="lgh-card">
              <div class="lgh-card-head">
                <span class="lgh-card-title">${ico('plug', 14)} Синхронизация плагинов на серверы</span>
              </div>
              ${pluginRepos.length === 0 ? `
                <div class="lgh-empty">Нет репозиториев плагинов в текущем фильтре.</div>
              ` : pluginRepos.map(function (r) {
                const canDeploy = core.canAccessRepo(r, _ctx, 'deploy');
                const defaultSrv = ui.pluginTargetServer[r.id]
                  || (Array.isArray(r.serverIds) && r.serverIds.find(function (s) { return s !== '*' && s !== 'all'; }))
                  || (_ctx && _ctx.activeServerId)
                  || (servers[0] && servers[0].id)
                  || 'srv-laconio-rpg';
                return `
                  <div class="lgh-plugin-row">
                    <div style="min-width:0;flex:1">
                      <div style="font-size:13px;font-weight:600;color:var(--text-primary)">${esc(r.name)}</div>
                      <div class="lgh-mono" style="font-size:12px;color:var(--text-secondary)">${esc(r.pluginJar || (r.name + '.jar'))}</div>
                      <div style="font-size:12px;color:var(--text-muted);margin-top:2px">
                        Путь: <span class="lgh-mono">${esc(r.targetServerPath || 'plugins/')}</span>
                        ${r.lastPluginSyncAt ? ` · Синк: ${esc(formatRelTime(r.lastPluginSyncAt))}` : ''}
                      </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                      ${servers.length > 0 ? `
                        <select class="lgh-compact-select" data-lgh-change="plugin-server" data-repo-id="${esc(r.id)}">
                          ${servers.map(function (s) {
                            return `<option value="${esc(s.id)}" ${s.id === defaultSrv ? 'selected' : ''}>${esc(s.shortName || s.name)}</option>`;
                          }).join('')}
                        </select>
                      ` : ''}
                      <button type="button" class="lgh-btn lgh-btn-primary lgh-btn-sm" data-lgh-action="sync-plugin" data-repo-id="${esc(r.id)}" ${!canDeploy ? 'disabled title="Требуется право githubDeploy"' : ''}>
                        ${ico('server', 12)} Синхронизировать на сервер
                      </button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

            <div class="lgh-card">
              <div class="lgh-card-head">
                <span class="lgh-card-title">${ico('tag', 14)} Релизы и теги (${allReleases.length})</span>
              </div>
              ${allReleases.length === 0 ? `
                <div class="lgh-empty">Релизов пока нет.</div>
              ` : allReleases.slice(0, 10).map(function (entry) {
                const rel = entry.release;
                return `
                  <div class="lgh-release-row">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                        <span class="lgh-pill lgh-pill-accent lgh-mono">${esc(rel.tagName)}</span>
                        <span style="font-size:13px;font-weight:600;color:var(--text-primary)">${esc(rel.name)}</span>
                        ${rel.prerelease ? '<span class="lgh-pill lgh-pill-warn">Pre-release</span>' : ''}
                        ${rel.draft ? '<span class="lgh-pill">Draft</span>' : ''}
                      </div>
                      <span style="font-size:12px;color:var(--text-muted)">${esc(formatRelTime(rel.publishedAt))}</span>
                    </div>
                    <div style="font-size:12px;color:var(--text-secondary)">
                      <span class="lgh-mono">${esc(entry.repo.fullName)}</span>${rel.body ? (' — ' + esc(rel.body)) : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // Tab 5: Accounts, Access Control Matrix & Antigravity AI Bridge
  // =========================================================================

  function renderAccountsTab(core, st, perms, visibleAccounts) {
    const canManage = perms.canManageAccounts;
    const allVisibleRepos = core.getVisibleRepos(_ctx);
    const roles = getRolesList(_ctx);
    const members = Array.isArray(_ctx && _ctx.members) ? _ctx.members : [];
    const servers = getServersList(_ctx);
    const auditLog = core.getAuditLog(_ctx, 25);
    const aiPolicies = core.AI_POLICIES || [
      { id: 'off', label: 'Отключён' },
      { id: 'read', label: 'Только чтение' },
      { id: 'pr_approval', label: 'PR с одобрением' },
      { id: 'full', label: 'Полный доступ' }
    ];

    return `
      <div class="lgh-page lgh-scroll">
        ${!canManage ? `
          <div class="lgh-banner is-warn">
            <div style="display:flex;align-items:center;gap:8px">
              ${ico('lock', 14)}
              <span>Режим только чтения: управление GitHub-аккаунтами, токенами и матрицей прав требует права <strong class="lgh-mono">githubManageAccounts</strong>.</span>
            </div>
            ${(_ctx && typeof _ctx.openRolesSettings === 'function') ? `
              <button type="button" class="lgh-btn lgh-btn-sm" data-lgh-action="open-roles-settings">Настройки ролей Hub Laconio</button>
            ` : ''}
          </div>
        ` : ''}

        <!-- Multi-Account Manager -->
        <section>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;flex-wrap:wrap">
            <div>
              <div class="lgh-section-label" style="margin:0">Подключённые GitHub-аккаунты (${visibleAccounts.length})</div>
              <div style="font-size:12px;color:var(--text-muted)">Поддерживается неограниченное количество аккаунтов: Live REST API v3 (PAT / Fine-Grained) и Demo-песочница.</div>
            </div>
            <button type="button" class="lgh-btn lgh-btn-primary lgh-btn-sm" data-lgh-action="open-modal" data-modal="add-account" ${!canManage ? 'disabled title="Требуется право githubManageAccounts"' : ''}>
              ${ico('plus', 13)} Подключить аккаунт
            </button>
          </div>

          <div class="lgh-accounts-grid">
            ${visibleAccounts.map(function (acc) {
              const isAct = st.activeAccountId === acc.id;
              const repoCount = allVisibleRepos.filter(function (r) { return r.accountId === acc.id; }).length;
              return `
                <div class="lgh-account-card ${isAct ? 'is-active' : ''}">
                  <div class="lgh-account-head">
                    <div style="display:flex;align-items:center;gap:10px;min-width:0">
                      <div class="lgh-avatar-circle">
                        ${acc.avatarUrl ? `<img src="${esc(acc.avatarUrl)}" alt="" />` : esc(initials(acc.handle))}
                      </div>
                      <div style="min-width:0">
                        <div class="lgh-mono" style="font-size:13px;font-weight:700;color:var(--text-primary)">@${esc(acc.handle)}</div>
                        <div style="font-size:12px;color:var(--text-secondary)">${esc(acc.label || acc.displayName)}</div>
                      </div>
                    </div>
                    <span class="lgh-pill ${acc.mode === 'live' ? (acc.status === 'error' ? 'lgh-pill-err' : 'lgh-pill-ok') : ''}">
                      ${acc.mode === 'live' ? (acc.status === 'error' ? 'Ошибка API' : 'Live API') : 'Demo'}
                    </span>
                  </div>

                  <div class="lgh-repo-meta">
                    <span class="lgh-pill lgh-mono">${ico('key', 11)} ${acc.hasToken ? esc(acc.tokenMasked) : 'Без PAT-токена'}</span>
                    <span class="lgh-pill">${ico('server', 11)} ${esc(formatServerBindings(acc.serverIds, _ctx))}</span>
                    <span class="lgh-pill">Репо: ${repoCount}</span>
                    ${acc.rateLimitRemaining != null ? `<span class="lgh-pill lgh-mono">API: ${acc.rateLimitRemaining}/${acc.rateLimitTotal || 5000}</span>` : ''}
                  </div>

                  ${acc.lastError ? `<div class="lgh-banner is-warn" style="padding:6px 9px">${esc(acc.lastError)}</div>` : ''}

                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:auto">
                    <button type="button" class="lgh-btn lgh-btn-subtle lgh-btn-sm" data-lgh-action="test-account" data-account-id="${esc(acc.id)}">
                      ${ico('check', 12)} Проверить токен
                    </button>
                    <button type="button" class="lgh-btn lgh-btn-subtle lgh-btn-sm" data-lgh-action="sync-account-repos" data-account-id="${esc(acc.id)}">
                      ${ico('refresh', 12)} Синхр. репо
                    </button>
                    ${canManage ? `
                      <button type="button" class="lgh-btn lgh-btn-ghost lgh-btn-sm" data-lgh-action="open-modal" data-modal="edit-account" data-account-id="${esc(acc.id)}">
                        ${ico('edit', 12)} Изменить
                      </button>
                      <button type="button" class="lgh-btn lgh-btn-danger lgh-btn-sm" style="margin-left:auto" data-lgh-action="remove-account" data-account-id="${esc(acc.id)}" title="Удалить аккаунт">
                        ${ico('trash', 12)}
                      </button>
                    ` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <!-- Per-Account & Per-Repo Access Control Matrix -->
        <div class="lgh-card">
          <div class="lgh-card-head">
            <span class="lgh-card-title">${ico('shield', 14)} Матрица прав доступа (Роли, Участники и Серверы)</span>
            ${(_ctx && typeof _ctx.openRolesSettings === 'function') ? `
              <button type="button" class="lgh-btn lgh-btn-subtle lgh-btn-sm" data-lgh-action="open-roles-settings">
                ${ico('shield', 12)} Настройки ролей Hub Laconio
              </button>
            ` : ''}
          </div>
          <div class="lgh-table-wrap">
            <table class="lgh-table">
              <thead>
                <tr>
                  <th>Аккаунт / Репозиторий</th>
                  <th>Сервер</th>
                  ${roles.map(function (r) { return `<th>${esc(r.name)}</th>`; }).join('')}
                  <th>Исключения (участник)</th>
                  <th>Политика ИИ</th>
                </tr>
              </thead>
              <tbody>
                ${visibleAccounts.map(function (acc) {
                  const allowed = Array.isArray(acc.allowedRoles) ? acc.allowedRoles : ['owner', 'coder'];
                  const primarySrv = (Array.isArray(acc.serverIds) && acc.serverIds[0]) || '*';
                  return `
                    <tr>
                      <td>
                        <div class="lgh-mono" style="font-weight:600">@${esc(acc.handle)}</div>
                        <div style="color:var(--text-muted)">Аккаунт</div>
                      </td>
                      <td>
                        <select class="lgh-compact-select" ${!canManage ? 'disabled' : ''} data-lgh-matrix-server="account" data-entity-id="${esc(acc.id)}">
                          <option value="*" ${primarySrv === '*' ? 'selected' : ''}>Все серверы</option>
                          ${servers.map(function (s) {
                            return `<option value="${esc(s.id)}" ${primarySrv === s.id ? 'selected' : ''}>${esc(s.shortName || s.name)}</option>`;
                          }).join('')}
                        </select>
                      </td>
                      ${roles.map(function (role) {
                        const checked = role.id === 'owner' || allowed.includes(role.id);
                        return `
                          <td>
                            <input type="checkbox" style="accent-color:var(--accent-primary)" ${checked ? 'checked' : ''} ${(!canManage || role.id === 'owner') ? 'disabled' : ''} data-lgh-matrix-role="account" data-entity-id="${esc(acc.id)}" data-role-id="${esc(role.id)}" />
                          </td>
                        `;
                      }).join('')}
                      <td>
                        <select class="lgh-compact-select" ${!canManage ? 'disabled' : ''} data-lgh-matrix-member="account" data-entity-id="${esc(acc.id)}">
                          <option value="">По роли (${(acc.allowedUserIds || []).length})</option>
                          ${members.map(function (m) {
                            const has = (acc.allowedUserIds || []).includes(m.id);
                            return `<option value="${esc(m.id)}">${has ? '✓ ' : '+ '}${esc(m.name)}</option>`;
                          }).join('')}
                        </select>
                      </td>
                      <td>
                        <select class="lgh-compact-select" ${!canManage ? 'disabled' : ''} data-lgh-matrix-ai="account" data-entity-id="${esc(acc.id)}">
                          ${aiPolicies.map(function (pol) {
                            return `<option value="${esc(pol.id)}" ${acc.aiPolicy === pol.id ? 'selected' : ''}>${esc(pol.label)}</option>`;
                          }).join('')}
                        </select>
                      </td>
                    </tr>
                  `;
                }).join('')}

                ${allVisibleRepos.map(function (repo) {
                  const parentAcc = core.getAccountById(repo.accountId);
                  const allowed = Array.isArray(repo.allowedRoles)
                    ? repo.allowedRoles
                    : ((parentAcc && parentAcc.allowedRoles) || ['owner', 'coder']);
                  const primarySrv = (Array.isArray(repo.serverIds) && repo.serverIds[0]) || '*';
                  const effAi = core.getEffectiveAiPolicy(repo);
                  return `
                    <tr>
                      <td>
                        <div class="lgh-mono" style="font-weight:500">${esc(repo.fullName)}</div>
                        <div style="color:var(--text-muted)">Репозиторий · ${esc(repo.category)}</div>
                      </td>
                      <td>
                        <select class="lgh-compact-select" ${!canManage ? 'disabled' : ''} data-lgh-matrix-server="repo" data-entity-id="${esc(repo.id)}">
                          <option value="*" ${primarySrv === '*' ? 'selected' : ''}>Все серверы</option>
                          ${servers.map(function (s) {
                            return `<option value="${esc(s.id)}" ${primarySrv === s.id ? 'selected' : ''}>${esc(s.shortName || s.name)}</option>`;
                          }).join('')}
                        </select>
                      </td>
                      ${roles.map(function (role) {
                        const checked = role.id === 'owner' || allowed.includes(role.id);
                        return `
                          <td>
                            <input type="checkbox" style="accent-color:var(--accent-primary)" ${checked ? 'checked' : ''} ${(!canManage || role.id === 'owner') ? 'disabled' : ''} data-lgh-matrix-role="repo" data-entity-id="${esc(repo.id)}" data-role-id="${esc(role.id)}" />
                          </td>
                        `;
                      }).join('')}
                      <td>
                        <select class="lgh-compact-select" ${!canManage ? 'disabled' : ''} data-lgh-matrix-member="repo" data-entity-id="${esc(repo.id)}">
                          <option value="">По роли (${(repo.allowedUserIds || []).length})</option>
                          ${members.map(function (m) {
                            const has = (repo.allowedUserIds || []).includes(m.id);
                            return `<option value="${esc(m.id)}">${has ? '✓ ' : '+ '}${esc(m.name)}</option>`;
                          }).join('')}
                        </select>
                      </td>
                      <td>
                        <select class="lgh-compact-select" ${!canManage ? 'disabled' : ''} data-lgh-matrix-ai="repo" data-entity-id="${esc(repo.id)}">
                          ${aiPolicies.map(function (pol) {
                            return `<option value="${esc(pol.id)}" ${effAi === pol.id ? 'selected' : ''}>${esc(pol.label)}</option>`;
                          }).join('')}
                        </select>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Antigravity AI & Neural Agents Bridge -->
        <div class="lgh-card">
          <div class="lgh-card-head">
            <span class="lgh-card-title">${ico('sparkles', 14)} Antigravity AI и Нейронки Bridge</span>
            <button type="button" class="lgh-btn lgh-btn-subtle lgh-btn-sm" data-lgh-action="copy-ai-config">
              ${ico('copy', 12)} Скопировать конфиг для Antigravity (без токенов)
            </button>
          </div>
          <div class="lgh-card-body" style="display:flex;flex-direction:column;gap:12px">
            <div style="font-size:13px;color:var(--text-secondary)">
              Встроенные нейросети и Antigravity видят только аккаунты и репозитории, разрешённые вашей ролью (<span class="lgh-mono">githubAiBridge</span>) и политикой ИИ выше. PAT-токены строго исключены из контекста ИИ и экспорта.
            </div>
            <div class="lgh-ai-scenarios">
              <button type="button" class="lgh-btn lgh-btn-ai lgh-btn-sm" data-lgh-action="ai-scenario" data-prompt="Проверь статус GitHub и упавшие CI-сборки" ${!perms.canUseAiBridge ? 'disabled' : ''}>
                ✦ Статус GitHub и упавшие CI
              </button>
              <button type="button" class="lgh-btn lgh-btn-subtle lgh-btn-sm" data-lgh-action="ai-scenario" data-prompt="Сделай ревью открытых Pull Requests в GitHub" ${!perms.canUseAiBridge ? 'disabled' : ''}>
                ✦ Ревью открытых PR
              </button>
              <button type="button" class="lgh-btn lgh-btn-subtle lgh-btn-sm" data-lgh-action="ai-scenario" data-prompt="Проверь плагины и готовность к синхронизации на сервер" ${!perms.canUseAiBridge ? 'disabled' : ''}>
                ✦ Плагины и деплой на сервер
              </button>
              <button type="button" class="lgh-btn lgh-btn-subtle lgh-btn-sm" data-lgh-action="ai-scenario" data-prompt="Покажи релизы и подготовь черновик нового релиза" ${!perms.canUseAiBridge ? 'disabled' : ''}>
                ✦ Подготовить релиз
              </button>
            </div>
          </div>
        </div>

        <!-- Audit Log -->
        <div class="lgh-card">
          <div class="lgh-card-head">
            <span class="lgh-card-title">${ico('terminal', 14)} Журнал аудита GitHub (${auditLog.length})</span>
          </div>
          <div class="lgh-table-wrap">
            <table class="lgh-table">
              <thead>
                <tr>
                  <th>Время</th>
                  <th>Актор</th>
                  <th>Роль</th>
                  <th>Действие</th>
                  <th>Цель</th>
                  <th>Статус</th>
                </tr>
              </thead>
              <tbody>
                ${auditLog.length === 0 ? `
                  <tr><td colspan="6" style="text-align:center;color:var(--text-muted)">Записей аудита пока нет.</td></tr>
                ` : auditLog.map(function (row) {
                  const stCls = row.status === 'ok' ? 'lgh-pill-ok' : (row.status === 'denied' ? 'lgh-pill-warn' : 'lgh-pill-err');
                  return `
                    <tr>
                      <td class="lgh-mono" style="color:var(--text-muted)">${esc(formatRelTime(row.timestamp))}</td>
                      <td>${esc(row.actor)}</td>
                      <td><span class="lgh-pill">${esc(getRoleLabel(row.roleId, _ctx))}</span></td>
                      <td class="lgh-mono">${esc(row.action)}</td>
                      <td class="lgh-mono">${esc(row.target)}</td>
                      <td><span class="lgh-pill ${stCls}">${esc(row.status)}</span></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // Modals (Add/Edit Account, Add Repo, Create Branch, Issue, PR, Release)
  // =========================================================================

  function renderModal(core, st, visibleAccounts, scopedRepos) {
    if (!ui.modal) return '';
    const m = ui.modal;
    const servers = getServersList(_ctx);
    const roles = getRolesList(_ctx);
    const aiPolicies = core.AI_POLICIES || [
      { id: 'off', label: 'Отключён' },
      { id: 'read', label: 'Только чтение' },
      { id: 'pr_approval', label: 'PR с одобрением' },
      { id: 'full', label: 'Полный доступ' }
    ];

    if (m.kind === 'add-account' || m.kind === 'edit-account') {
      const existing = m.kind === 'edit-account' ? core.getAccountById(m.accountId) : null;
      const selectedServers = existing && Array.isArray(existing.serverIds) ? existing.serverIds : ['*'];
      const selectedRoles = existing && Array.isArray(existing.allowedRoles) ? existing.allowedRoles : ['owner', 'coder'];
      return `
        <div class="lgh-modal-backdrop" data-lgh-backdrop>
          <form class="lgh-modal" data-lgh-form="account" data-edit-id="${existing ? esc(existing.id) : ''}">
            <div class="lgh-modal-head">
              <h3 class="lgh-modal-title">${existing ? 'Редактировать GitHub-аккаунт' : 'Подключить GitHub-аккаунт'}</h3>
              <button type="button" class="lgh-btn lgh-btn-ghost lgh-btn-sm" data-lgh-action="close-modal">${ico('x', 14)}</button>
            </div>
            <div class="lgh-modal-body lgh-scroll">
              <div class="lgh-field-grid">
                <div class="lgh-field">
                  <label class="lgh-field-label">GitHub handle *</label>
                  <input type="text" name="handle" class="lgh-input lgh-mono" required placeholder="TheCrazyFun" value="${esc(existing ? existing.handle : '')}" />
                </div>
                <div class="lgh-field">
                  <label class="lgh-field-label">Метка / описание</label>
                  <input type="text" name="label" class="lgh-input" placeholder="Серверный аккаунт · Paxmain" value="${esc(existing ? existing.label : '')}" />
                </div>
              </div>

              <div class="lgh-field-grid">
                <div class="lgh-field">
                  <label class="lgh-field-label">Режим подключения</label>
                  <select name="mode" class="lgh-select">
                    <option value="demo" ${(!existing || existing.mode === 'demo') ? 'selected' : ''}>Demo песочница (без токена)</option>
                    <option value="live" ${(existing && existing.mode === 'live') ? 'selected' : ''}>Live GitHub REST API v3</option>
                  </select>
                </div>
                <div class="lgh-field">
                  <label class="lgh-field-label">Политика Antigravity AI</label>
                  <select name="aiPolicy" class="lgh-select">
                    ${aiPolicies.map(function (p) {
                      const sel = (existing ? existing.aiPolicy : 'pr_approval') === p.id;
                      return `<option value="${esc(p.id)}" ${sel ? 'selected' : ''}>${esc(p.label)}</option>`;
                    }).join('')}
                  </select>
                </div>
              </div>

              <div class="lgh-field">
                <label class="lgh-field-label">Personal Access Token (PAT / Fine-Grained)</label>
                <input type="password" name="token" class="lgh-input lgh-mono" autocomplete="off" placeholder="${existing && existing.hasToken ? (existing.tokenMasked + ' (оставьте пустым чтобы не менять)') : 'ghp_... или github_pat_...'}" />
                <div class="lgh-field-hint">Токен хранится локально, всегда маскируется в интерфейсе и никогда не попадает в экспорт/ИИ.</div>
              </div>

              <div class="lgh-field">
                <label class="lgh-field-label">Привязка к серверам Hub Laconio</label>
                <div class="lgh-check-group">
                  <label class="lgh-check-label">
                    <input type="checkbox" name="serverIds" value="*" ${selectedServers.includes('*') ? 'checked' : ''} />
                    <span>Все серверы (*)</span>
                  </label>
                  ${servers.map(function (s) {
                    return `
                      <label class="lgh-check-label">
                        <input type="checkbox" name="serverIds" value="${esc(s.id)}" ${selectedServers.includes(s.id) ? 'checked' : ''} />
                        <span>${esc(s.shortName || s.name)}</span>
                      </label>
                    `;
                  }).join('')}
                </div>
              </div>

              <div class="lgh-field">
                <label class="lgh-field-label">Доступ по ролям Hub Laconio</label>
                <div class="lgh-check-group">
                  ${roles.map(function (r) {
                    const checked = r.id === 'owner' || selectedRoles.includes(r.id);
                    return `
                      <label class="lgh-check-label">
                        <input type="checkbox" name="allowedRoles" value="${esc(r.id)}" ${checked ? 'checked' : ''} ${r.id === 'owner' ? 'disabled' : ''} />
                        <span>${esc(r.name)}</span>
                      </label>
                    `;
                  }).join('')}
                </div>
              </div>
            </div>
            <div class="lgh-modal-foot">
              <button type="button" class="lgh-btn lgh-btn-subtle" data-lgh-action="close-modal">Отмена</button>
              <button type="submit" class="lgh-btn lgh-btn-primary">${existing ? 'Сохранить изменения' : 'Подключить аккаунт'}</button>
            </div>
          </form>
        </div>
      `;
    }

    if (m.kind === 'add-repo') {
      return `
        <div class="lgh-modal-backdrop" data-lgh-backdrop>
          <form class="lgh-modal" data-lgh-form="repo">
            <div class="lgh-modal-head">
              <h3 class="lgh-modal-title">Добавить репозиторий в GitHub Hub</h3>
              <button type="button" class="lgh-btn lgh-btn-ghost lgh-btn-sm" data-lgh-action="close-modal">${ico('x', 14)}</button>
            </div>
            <div class="lgh-modal-body">
              <div class="lgh-field">
                <label class="lgh-field-label">GitHub аккаунт</label>
                <select name="accountId" class="lgh-select">
                  ${visibleAccounts.map(function (a) {
                    return `<option value="${esc(a.id)}" ${a.id === st.activeAccountId ? 'selected' : ''}>@${esc(a.handle)} — ${esc(a.label)}</option>`;
                  }).join('')}
                </select>
              </div>
              <div class="lgh-field">
                <label class="lgh-field-label">Репозиторий (owner/repo или URL) *</label>
                <input type="text" name="fullName" class="lgh-input lgh-mono" required placeholder="laconio-ops/new-plugin" />
              </div>
              <div class="lgh-field-grid">
                <div class="lgh-field">
                  <label class="lgh-field-label">Категория</label>
                  <select name="category" class="lgh-select">
                    <option value="hub">Хаб (Hub Laconio)</option>
                    <option value="server">Сервер</option>
                    <option value="plugin" selected>Плагин</option>
                    <option value="bot">Бот</option>
                    <option value="other">Прочее</option>
                  </select>
                </div>
                <div class="lgh-field">
                  <label class="lgh-field-label">Ветка по умолчанию</label>
                  <input type="text" name="defaultBranch" class="lgh-input lgh-mono" value="main" />
                </div>
              </div>
              <div class="lgh-field">
                <label class="lgh-field-label">Описание</label>
                <input type="text" name="description" class="lgh-input" placeholder="Краткое описание назначения репозитория" />
              </div>
            </div>
            <div class="lgh-modal-foot">
              <button type="button" class="lgh-btn lgh-btn-subtle" data-lgh-action="close-modal">Отмена</button>
              <button type="submit" class="lgh-btn lgh-btn-primary">Добавить репозиторий</button>
            </div>
          </form>
        </div>
      `;
    }

    if (m.kind === 'create-branch') {
      const repo = core.getRepoById(m.repoId);
      const branches = (repo && repo.branches) || ['main'];
      return `
        <div class="lgh-modal-backdrop" data-lgh-backdrop>
          <form class="lgh-modal" data-lgh-form="branch" data-repo-id="${esc(m.repoId)}">
            <div class="lgh-modal-head">
              <h3 class="lgh-modal-title">Создать новую ветку</h3>
              <button type="button" class="lgh-btn lgh-btn-ghost lgh-btn-sm" data-lgh-action="close-modal">${ico('x', 14)}</button>
            </div>
            <div class="lgh-modal-body">
              <div class="lgh-field">
                <label class="lgh-field-label">Название новой ветки *</label>
                <input type="text" name="name" class="lgh-input lgh-mono" required placeholder="feat/new-mechanics" />
              </div>
              <div class="lgh-field">
                <label class="lgh-field-label">От какой ветки создать</label>
                <select name="fromBranch" class="lgh-select lgh-mono">
                  ${branches.map(function (b) {
                    return `<option value="${esc(b)}" ${(repo && repo.activeBranch === b) ? 'selected' : ''}>${esc(b)}</option>`;
                  }).join('')}
                </select>
              </div>
            </div>
            <div class="lgh-modal-foot">
              <button type="button" class="lgh-btn lgh-btn-subtle" data-lgh-action="close-modal">Отмена</button>
              <button type="submit" class="lgh-btn lgh-btn-primary">Создать ветку</button>
            </div>
          </form>
        </div>
      `;
    }

    if (m.kind === 'create-issue') {
      return `
        <div class="lgh-modal-backdrop" data-lgh-backdrop>
          <form class="lgh-modal" data-lgh-form="issue">
            <div class="lgh-modal-head">
              <h3 class="lgh-modal-title">Создать GitHub Issue</h3>
              <button type="button" class="lgh-btn lgh-btn-ghost lgh-btn-sm" data-lgh-action="close-modal">${ico('x', 14)}</button>
            </div>
            <div class="lgh-modal-body">
              <div class="lgh-field">
                <label class="lgh-field-label">Репозиторий</label>
                <select name="repoId" class="lgh-select">
                  ${scopedRepos.map(function (r) {
                    return `<option value="${esc(r.id)}" ${r.id === st.selectedRepoId ? 'selected' : ''}>${esc(r.fullName)}</option>`;
                  }).join('')}
                </select>
              </div>
              <div class="lgh-field">
                <label class="lgh-field-label">Заголовок *</label>
                <input type="text" name="title" class="lgh-input" required placeholder="Опишите проблему или фичу" />
              </div>
              <div class="lgh-field">
                <label class="lgh-field-label">Описание</label>
                <textarea name="body" class="lgh-textarea" placeholder="Детали воспроизведения, логи, требования..."></textarea>
              </div>
              <div class="lgh-field-grid">
                <div class="lgh-field">
                  <label class="lgh-field-label">Метки (через запятую)</label>
                  <input type="text" name="labels" class="lgh-input" placeholder="bug, paxmain" value="bug" />
                </div>
                <div class="lgh-field">
                  <label class="lgh-field-label">Приоритет задачи</label>
                  <select name="priority" class="lgh-select">
                    <option value="low">Низкий</option>
                    <option value="medium" selected>Средний</option>
                    <option value="high">Высокий</option>
                    <option value="urgent">Срочный</option>
                  </select>
                </div>
              </div>
              <label class="lgh-check-label" style="padding:8px 10px;border-radius:6px;background:var(--bg-subtle);border:1px solid var(--border-hairline)">
                <input type="checkbox" name="linkToHubTask" checked />
                <span><strong>Создать связанную задачу в Hub Laconio</strong> (добавит карточку в доску разработки сервера)</span>
              </label>
            </div>
            <div class="lgh-modal-foot">
              <button type="button" class="lgh-btn lgh-btn-subtle" data-lgh-action="close-modal">Отмена</button>
              <button type="submit" class="lgh-btn lgh-btn-primary">Создать Issue</button>
            </div>
          </form>
        </div>
      `;
    }

    if (m.kind === 'create-pr') {
      const defRepo = scopedRepos.find(function (r) { return r.id === st.selectedRepoId; }) || scopedRepos[0] || null;
      const branches = (defRepo && defRepo.branches) || ['main'];
      const headGuess = branches.find(function (b) { return b !== (defRepo && defRepo.defaultBranch); }) || branches[0];
      return `
        <div class="lgh-modal-backdrop" data-lgh-backdrop>
          <form class="lgh-modal" data-lgh-form="pr">
            <div class="lgh-modal-head">
              <h3 class="lgh-modal-title">Создать Pull Request</h3>
              <button type="button" class="lgh-btn lgh-btn-ghost lgh-btn-sm" data-lgh-action="close-modal">${ico('x', 14)}</button>
            </div>
            <div class="lgh-modal-body">
              <div class="lgh-field">
                <label class="lgh-field-label">Репозиторий</label>
                <select name="repoId" class="lgh-select">
                  ${scopedRepos.map(function (r) {
                    return `<option value="${esc(r.id)}" ${defRepo && r.id === defRepo.id ? 'selected' : ''}>${esc(r.fullName)}</option>`;
                  }).join('')}
                </select>
              </div>
              <div class="lgh-field-grid">
                <div class="lgh-field">
                  <label class="lgh-field-label">Ветка-источник (head) *</label>
                  <input type="text" name="head" class="lgh-input lgh-mono" required value="${esc(headGuess)}" placeholder="feat/my-branch" />
                </div>
                <div class="lgh-field">
                  <label class="lgh-field-label">Целевая ветка (base) *</label>
                  <input type="text" name="base" class="lgh-input lgh-mono" required value="${esc((defRepo && defRepo.defaultBranch) || 'main')}" />
                </div>
              </div>
              <div class="lgh-field">
                <label class="lgh-field-label">Заголовок Pull Request *</label>
                <input type="text" name="title" class="lgh-input" required placeholder="feat: описание изменений" />
              </div>
              <div class="lgh-field">
                <label class="lgh-field-label">Описание</label>
                <textarea name="body" class="lgh-textarea" placeholder="Что изменено и как проверено..."></textarea>
              </div>
              <label class="lgh-check-label">
                <input type="checkbox" name="draft" />
                <span>Открыть как черновик (Draft PR)</span>
              </label>
            </div>
            <div class="lgh-modal-foot">
              <button type="button" class="lgh-btn lgh-btn-subtle" data-lgh-action="close-modal">Отмена</button>
              <button type="submit" class="lgh-btn lgh-btn-primary">Открыть Pull Request</button>
            </div>
          </form>
        </div>
      `;
    }

    if (m.kind === 'create-release') {
      return `
        <div class="lgh-modal-backdrop" data-lgh-backdrop>
          <form class="lgh-modal" data-lgh-form="release">
            <div class="lgh-modal-head">
              <h3 class="lgh-modal-title">Опубликовать новый релиз / тег</h3>
              <button type="button" class="lgh-btn lgh-btn-ghost lgh-btn-sm" data-lgh-action="close-modal">${ico('x', 14)}</button>
            </div>
            <div class="lgh-modal-body">
              <div class="lgh-field">
                <label class="lgh-field-label">Репозиторий</label>
                <select name="repoId" class="lgh-select">
                  ${scopedRepos.map(function (r) {
                    return `<option value="${esc(r.id)}" ${r.id === st.selectedRepoId ? 'selected' : ''}>${esc(r.fullName)}</option>`;
                  }).join('')}
                </select>
              </div>
              <div class="lgh-field-grid">
                <div class="lgh-field">
                  <label class="lgh-field-label">Тег версии *</label>
                  <input type="text" name="tagName" class="lgh-input lgh-mono" required placeholder="v0.34.0" />
                </div>
                <div class="lgh-field">
                  <label class="lgh-field-label">Название релиза</label>
                  <input type="text" name="name" class="lgh-input" placeholder="Hub Laconio v0.34.0" />
                </div>
              </div>
              <div class="lgh-field">
                <label class="lgh-field-label">Описание изменений (Changelog)</label>
                <textarea name="body" class="lgh-textarea" placeholder="Список ключевых изменений..."></textarea>
              </div>
              <div class="lgh-check-group">
                <label class="lgh-check-label"><input type="checkbox" name="prerelease" /><span>Pre-release</span></label>
                <label class="lgh-check-label"><input type="checkbox" name="draft" /><span>Черновик (Draft)</span></label>
              </div>
            </div>
            <div class="lgh-modal-foot">
              <button type="button" class="lgh-btn lgh-btn-subtle" data-lgh-action="close-modal">Отмена</button>
              <button type="submit" class="lgh-btn lgh-btn-primary">Опубликовать релиз</button>
            </div>
          </form>
        </div>
      `;
    }

    if (m.kind === 'export-config') {
      return `
        <div class="lgh-modal-backdrop" data-lgh-backdrop>
          <div class="lgh-modal">
            <div class="lgh-modal-head">
              <h3 class="lgh-modal-title">Конфиг для Antigravity (без токенов)</h3>
              <button type="button" class="lgh-btn lgh-btn-ghost lgh-btn-sm" data-lgh-action="close-modal">${ico('x', 14)}</button>
            </div>
            <div class="lgh-modal-body">
              <div class="lgh-field-hint">PAT-токены полностью исключены. Можно безопасно передать во внешний агент или Antigravity IDE.</div>
              <textarea class="lgh-textarea lgh-mono" style="min-height:240px;font-size:12px" readonly>${esc(m.jsonText || '')}</textarea>
            </div>
            <div class="lgh-modal-foot">
              <button type="button" class="lgh-btn lgh-btn-primary" data-lgh-action="close-modal">Готово</button>
            </div>
          </div>
        </div>
      `;
    }

    return '';
  }

  // =========================================================================
  // Master Render & Live Partial Updaters
  // =========================================================================

  function renderCurrent() {
    if (!_container) return;
    const core = getCore();
    if (!core) {
      _container.innerHTML = `
        <div class="lgh-app">
          <div class="lgh-empty" style="margin:auto">Модуль ядра <span class="lgh-mono">LaconioGitHubCore</span> не загружен.</div>
        </div>
      `;
      return;
    }

    const perms = core.getPermissions(_ctx);
    if (!perms.canAccess) {
      _container.innerHTML = renderRbacLockGate(perms);
      return;
    }

    const st = core.getState();
    const visibleAccounts = core.getVisibleAccounts(_ctx);
    const scopedRepos = getScopedRepos(core);
    const summary = core.getSummary(_ctx);

    let tabHtml = '';
    if (ui.tab === 'monitor') {
      tabHtml = renderMonitorTab(core, st, perms, visibleAccounts, scopedRepos);
    } else if (ui.tab === 'repos') {
      tabHtml = renderReposTab(core, st, perms, visibleAccounts, scopedRepos);
    } else if (ui.tab === 'prs') {
      tabHtml = renderPrsTab(core, st, perms, scopedRepos);
    } else if (ui.tab === 'actions') {
      tabHtml = renderActionsTab(core, st, perms, scopedRepos);
    } else if (ui.tab === 'accounts') {
      tabHtml = renderAccountsTab(core, st, perms, visibleAccounts);
    }

    _container.innerHTML = `
      <div class="lgh-app">
        ${renderTopHeader(core, st, perms, visibleAccounts, summary)}
        <main class="lgh-body">
          ${tabHtml}
        </main>
        ${renderModal(core, st, visibleAccounts, scopedRepos)}
      </div>
    `;
  }

  function updateLiveDiffSlot() {
    if (!_container) return;
    const core = getCore();
    if (!core) return;
    const slot = _container.querySelector('[data-lgh-live-diff]');
    if (!slot) return;
    const st = core.getState();
    const diffObj = core.computeSimpleDiff(ui.originalContent, ui.draftContent, st.selectedFilePath || 'file');
    slot.innerHTML = `
      <div class="lgh-diff-head">
        <span>Предпросмотр изменений (Unified Diff)</span>
        <span class="lgh-mono">
          <span style="color:var(--cu-green-text)">+${diffObj.additions}</span>
          /
          <span style="color:var(--cu-red-text)">-${diffObj.deletions}</span>
        </span>
      </div>
      <div class="lgh-diff-pre lgh-scroll">${renderDiffLinesHtml(diffObj.text)}</div>
    `;
  }

  // =========================================================================
  // Event Delegation (Click, Change, Input, Submit)
  // =========================================================================

  async function handleClick(e) {
    if (!_container) return;
    const core = getCore();
    if (!core) return;

    // Close modal when clicking backdrop directly
    if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-lgh-backdrop')) {
      ui.modal = null;
      renderCurrent();
      return;
    }

    const tabBtn = e.target.closest('[data-lgh-tab]');
    if (tabBtn) {
      ui.tab = tabBtn.getAttribute('data-lgh-tab') || 'monitor';
      ui.accountMenuOpen = false;
      renderCurrent();
      return;
    }

    const feedFilterBtn = e.target.closest('[data-lgh-feed-filter]');
    if (feedFilterBtn) {
      ui.feedFilter = feedFilterBtn.getAttribute('data-lgh-feed-filter') || 'all';
      renderCurrent();
      return;
    }

    const catBtn = e.target.closest('[data-lgh-repo-cat]');
    if (catBtn) {
      ui.repoCategory = catBtn.getAttribute('data-lgh-repo-cat') || 'all';
      renderCurrent();
      return;
    }

    const repoSubBtn = e.target.closest('[data-lgh-repo-sub]');
    if (repoSubBtn) {
      ui.repoSubTab = repoSubBtn.getAttribute('data-lgh-repo-sub') || 'code';
      renderCurrent();
      return;
    }

    const prsSubBtn = e.target.closest('[data-lgh-prs-sub]');
    if (prsSubBtn) {
      ui.prsSubTab = prsSubBtn.getAttribute('data-lgh-prs-sub') || 'pr';
      ui.commentDraft = '';
      renderCurrent();
      return;
    }

    const actionEl = e.target.closest('[data-lgh-action]');
    if (!actionEl) return;
    const action = actionEl.getAttribute('data-lgh-action');

    if (action === 'open-roles-settings') {
      if (_ctx && typeof _ctx.openRolesSettings === 'function') {
        _ctx.openRolesSettings();
      }
      return;
    }

    if (action === 'toggle-acc-menu') {
      ui.accountMenuOpen = !ui.accountMenuOpen;
      renderCurrent();
      return;
    }

    if (action === 'select-account') {
      const accId = actionEl.getAttribute('data-account-id');
      ui.accountMenuOpen = false;
      const res = core.setActiveAccount(accId, _ctx);
      if (!res.ok) toast(res.error || 'Не удалось переключить аккаунт', 'error');
      renderCurrent();
      return;
    }

    if (action === 'sync-now') {
      const res = await core.syncMonitoringNow(_ctx);
      if (res && res.ok) {
        toast('Мониторинг GitHub обновлён (' + res.checkedRepos + ' репо).', 'success');
      } else if (res && res.error) {
        toast(res.error, 'error');
      }
      renderCurrent();
      return;
    }

    if (action === 'ask-antigravity') {
      openAiWithPrompt(buildContextPrompt(core), false);
      return;
    }

    if (action === 'reset-filters') {
      ui.serverScope = 'all';
      ui.repoCategory = 'all';
      ui.repoSearch = '';
      core.setActiveAccount('all', _ctx);
      renderCurrent();
      return;
    }

    if (action === 'mark-alerts-read') {
      core.markAlertsRead(_ctx);
      toast('Все алерты отмечены прочитанными.', 'info');
      renderCurrent();
      return;
    }

    if (action === 'open-repo') {
      const repoId = actionEl.getAttribute('data-repo-id');
      const targetTab = actionEl.getAttribute('data-target-tab') || 'repos';
      openRepo(repoId, targetTab);
      return;
    }

    if (action === 'select-repo') {
      const repoId = actionEl.getAttribute('data-repo-id');
      ui.editMode = false;
      ui.fileError = '';
      core.setSelectedRepo(repoId);
      renderCurrent();
      return;
    }

    if (action === 'select-file') {
      const repoId = actionEl.getAttribute('data-repo-id');
      const filePath = actionEl.getAttribute('data-file-path');
      ui.editMode = false;
      ui.fileError = '';
      ui.fileLoading = true;
      core.setSelectedRepo(repoId, filePath);
      renderCurrent();
      const res = await core.fetchFileContent(repoId, filePath, null, _ctx);
      ui.fileLoading = false;
      if (!res.ok) {
        ui.fileError = res.error || 'Не удалось загрузить файл.';
      }
      renderCurrent();
      return;
    }

    if (action === 'refresh-repo') {
      const repoId = actionEl.getAttribute('data-repo-id');
      const res = await core.fetchRepoDetails(repoId, _ctx);
      if (res.ok) {
        toast('Данные репозитория обновлены' + (res.warning ? ' (' + res.warning + ')' : '.'), 'success');
      } else {
        toast(res.error || 'Ошибка обновления репозитория', 'error');
      }
      renderCurrent();
      return;
    }

    if (action === 'toggle-edit-file') {
      const repoId = actionEl.getAttribute('data-repo-id');
      const filePath = actionEl.getAttribute('data-file-path');
      if (ui.editMode) {
        ui.editMode = false;
        renderCurrent();
        return;
      }
      const repo = core.getRepoById(repoId);
      const content = (repo && repo.files && repo.files[filePath]) || '';
      ui.originalContent = content;
      ui.draftContent = content;
      ui.commitMessage = 'chore: обновить ' + filePath;
      ui.commitAsPr = false;
      ui.commitNewBranch = 'patch/' + String(filePath).split('/').pop().replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase();
      ui.editMode = true;
      renderCurrent();
      return;
    }

    if (action === 'submit-commit') {
      const repoId = actionEl.getAttribute('data-repo-id');
      const filePath = actionEl.getAttribute('data-file-path');
      const repo = core.getRepoById(repoId);
      if (!repo) return;
      const res = await core.commitFileChange(repoId, {
        path: filePath,
        content: ui.draftContent,
        message: ui.commitMessage || ('chore: update ' + filePath),
        branch: repo.activeBranch || repo.defaultBranch,
        newBranchName: ui.commitAsPr ? (ui.commitNewBranch || ('patch-' + Date.now().toString(36))) : '',
        openPr: ui.commitAsPr,
        prTitle: ui.commitMessage || ('Update ' + filePath)
      }, _ctx);

      if (res.ok) {
        ui.editMode = false;
        toast(
          res.pullRequest
            ? ('Коммит ' + res.commit.sha + ' и PR #' + res.pullRequest.number + ' созданы.')
            : ('Коммит ' + res.commit.sha + ' сохранён в ' + res.branch + '.'),
          'success'
        );
      } else {
        toast(res.error || 'Ошибка коммита', 'error');
      }
      renderCurrent();
      return;
    }

    if (action === 'toggle-commit-diff') {
      const sha = actionEl.getAttribute('data-sha');
      ui.expandedCommitSha = ui.expandedCommitSha === sha ? null : sha;
      renderCurrent();
      return;
    }

    if (action === 'select-pr-item') {
      const key = actionEl.getAttribute('data-item-key');
      if (ui.prsSubTab === 'pr') ui.selectedPrKey = key;
      else ui.selectedIssueKey = key;
      ui.commentDraft = '';
      renderCurrent();
      return;
    }

    if (action === 'merge-pr') {
      const repoId = actionEl.getAttribute('data-repo-id');
      const prNum = Number(actionEl.getAttribute('data-pr-number'));
      const res = await core.mergePullRequest(repoId, prNum, {}, _ctx);
      if (res.ok) {
        toast('Pull Request #' + prNum + ' успешно смержен (' + res.sha + ').', 'success');
      } else {
        toast(res.error || 'Не удалось смержить PR', 'error');
      }
      renderCurrent();
      return;
    }

    if (action === 'submit-comment') {
      const repoId = actionEl.getAttribute('data-repo-id');
      const num = Number(actionEl.getAttribute('data-item-number'));
      const text = String(ui.commentDraft || '').trim();
      if (!text) {
        toast('Введите текст комментария.', 'warn');
        return;
      }
      const res = await core.commentOnPrOrIssue(repoId, num, text, _ctx);
      if (res.ok) {
        ui.commentDraft = '';
        toast('Комментарий добавлен к #' + num + '.', 'success');
      } else {
        toast(res.error || 'Ошибка отправки комментария', 'error');
      }
      renderCurrent();
      return;
    }

    if (action === 'toggle-run-logs') {
      const runId = actionEl.getAttribute('data-run-id');
      ui.expandedRunIds[runId] = !ui.expandedRunIds[runId];
      renderCurrent();
      return;
    }

    if (action === 'rerun-workflow') {
      const repoId = actionEl.getAttribute('data-repo-id');
      const runId = actionEl.getAttribute('data-run-id');
      const res = await core.triggerOrRerunWorkflow(repoId, { runId: runId }, _ctx);
      if (res.ok) {
        toast('Workflow #' + res.run.id + ' запущен (' + res.run.conclusion + ').', 'success');
      } else {
        toast(res.error || 'Не удалось запустить workflow', 'error');
      }
      renderCurrent();
      return;
    }

    if (action === 'sync-plugin') {
      const repoId = actionEl.getAttribute('data-repo-id');
      const targetSrv = ui.pluginTargetServer[repoId] || undefined;
      const res = core.syncPluginToServer(repoId, { serverId: targetSrv }, _ctx);
      if (res.ok) {
        toast('Плагин ' + res.artifact + ' синхронизирован на ' + res.serverName + '.', 'success');
      } else {
        toast(res.error || 'Не удалось синхронизировать плагин', 'error');
      }
      renderCurrent();
      return;
    }

    if (action === 'test-account') {
      const accId = actionEl.getAttribute('data-account-id');
      const res = await core.testAccountConnection(accId, _ctx);
      toast(res.ok ? (res.message || 'Подключение проверено.') : (res.error || 'Ошибка проверки токена'), res.ok ? 'success' : 'error');
      renderCurrent();
      return;
    }

    if (action === 'sync-account-repos') {
      const accId = actionEl.getAttribute('data-account-id');
      const res = await core.syncAccountRepos(accId, _ctx);
      toast(res.ok ? (res.message || ('Синхронизировано репозиториев: ' + (res.total || res.count || 0))) : (res.error || 'Ошибка синхронизации'), res.ok ? 'success' : 'error');
      renderCurrent();
      return;
    }

    if (action === 'remove-account') {
      const accId = actionEl.getAttribute('data-account-id');
      const acc = core.getAccountById(accId);
      const res = core.removeAccount(accId, _ctx);
      if (res.ok) {
        toast('Аккаунт @' + (acc ? acc.handle : accId) + ' удалён.', 'info');
      } else {
        toast(res.error || 'Не удалось удалить аккаунт', 'error');
      }
      renderCurrent();
      return;
    }

    if (action === 'copy-ai-config') {
      const cfg = core.exportWorkspaceConfig(_ctx);
      const jsonText = JSON.stringify(cfg, null, 2);
      let copied = false;
      if (global.navigator && global.navigator.clipboard && typeof global.navigator.clipboard.writeText === 'function') {
        try {
          await global.navigator.clipboard.writeText(jsonText);
          copied = true;
        } catch (_) {}
      }
      if (copied) {
        toast('Безопасный конфиг Antigravity (без токенов) скопирован в буфер обмена.', 'success');
      } else {
        ui.modal = { kind: 'export-config', jsonText: jsonText };
        renderCurrent();
      }
      return;
    }

    if (action === 'ai-scenario') {
      const prompt = actionEl.getAttribute('data-prompt') || 'Статус GitHub и упавшие CI';
      openAiWithPrompt(prompt, true);
      return;
    }

    if (action === 'ai-diagnose-feed') {
      const title = actionEl.getAttribute('data-feed-title') || '';
      const repoName = actionEl.getAttribute('data-feed-repo') || '';
      const detail = actionEl.getAttribute('data-feed-detail') || '';
      openAiWithPrompt('Разбери ошибку GitHub CI в ' + repoName + ': ' + title + '. Детали: ' + detail, true);
      return;
    }

    if (action === 'ai-diagnose-run') {
      const repoId = actionEl.getAttribute('data-repo-id');
      const runId = actionEl.getAttribute('data-run-id');
      const repo = core.getRepoById(repoId);
      const run = repo && (repo.workflows || []).find(function (w) { return String(w.id) === String(runId); });
      const logs = run && Array.isArray(run.logs) ? run.logs.slice(-4).join(' | ') : '';
      openAiWithPrompt('Диагностируй сбой CI ' + (run ? run.name : '') + ' #' + runId + ' в ' + (repo ? repo.fullName : '') + '. Логи: ' + logs, true);
      return;
    }

    if (action === 'ai-review-pr') {
      const repoId = actionEl.getAttribute('data-repo-id');
      const num = actionEl.getAttribute('data-item-number');
      const kind = actionEl.getAttribute('data-item-kind');
      const repo = core.getRepoById(repoId);
      const prompt = kind === 'pr'
        ? ('Сделай ревью Pull Request #' + num + ' в репозитории ' + (repo ? repo.fullName : '') + ' и оцени риски мержа.')
        : ('Разбери GitHub Issue #' + num + ' в репозитории ' + (repo ? repo.fullName : '') + ' и предложи план исправления.');
      openAiWithPrompt(prompt, true);
      return;
    }

    if (action === 'ai-review-file') {
      const repoId = actionEl.getAttribute('data-repo-id');
      const filePath = actionEl.getAttribute('data-file-path');
      const repo = core.getRepoById(repoId);
      openAiWithPrompt('Сделай краткое код-ревью файла ' + filePath + ' в репозитории ' + (repo ? repo.fullName : '') + '.', false);
      return;
    }

    if (action === 'open-modal') {
      ui.accountMenuOpen = false;
      ui.modal = {
        kind: actionEl.getAttribute('data-modal'),
        accountId: actionEl.getAttribute('data-account-id') || null,
        repoId: actionEl.getAttribute('data-repo-id') || null
      };
      renderCurrent();
      return;
    }

    if (action === 'close-modal') {
      ui.modal = null;
      renderCurrent();
      return;
    }
  }

  function handleChange(e) {
    const core = getCore();
    if (!core) return;
    const t = e.target;
    if (!t) return;

    const changeKey = t.getAttribute('data-lgh-change');
    if (changeKey === 'server-scope') {
      ui.serverScope = t.value === 'current' ? 'current' : 'all';
      renderCurrent();
      return;
    }
    if (changeKey === 'polling-interval') {
      core.setPollingInterval(Number(t.value), _ctx);
      toast(Number(t.value) > 0 ? ('Автообновление GitHub: каждые ' + t.value + 'с.') : 'Автообновление отключено.', 'info');
      renderCurrent();
      return;
    }
    if (changeKey === 'select-branch') {
      const repoId = t.getAttribute('data-repo-id');
      core.setActiveBranch(repoId, t.value);
      ui.editMode = false;
      renderCurrent();
      return;
    }
    if (changeKey === 'prs-repo-filter') {
      ui.prsRepoFilter = t.value || 'all';
      renderCurrent();
      return;
    }
    if (changeKey === 'actions-repo-filter') {
      ui.actionsRepoFilter = t.value || 'all';
      renderCurrent();
      return;
    }
    if (changeKey === 'plugin-server') {
      const repoId = t.getAttribute('data-repo-id');
      ui.pluginTargetServer[repoId] = t.value;
      return;
    }

    if (t.getAttribute('data-lgh-toggle') === 'commit-as-pr') {
      ui.commitAsPr = Boolean(t.checked);
      renderCurrent();
      return;
    }

    // Access Control Matrix checkboxes & selects
    const matrixRoleKind = t.getAttribute('data-lgh-matrix-role');
    if (matrixRoleKind) {
      const entityId = t.getAttribute('data-entity-id');
      const roleId = t.getAttribute('data-role-id');
      if (matrixRoleKind === 'account') {
        const acc = core.getAccountById(entityId);
        if (!acc) return;
        const set = new Set(Array.isArray(acc.allowedRoles) ? acc.allowedRoles : ['owner', 'coder']);
        set.add('owner');
        if (t.checked) set.add(roleId); else set.delete(roleId);
        const res = core.updateAccount(entityId, { allowedRoles: Array.from(set) }, _ctx);
        if (!res.ok) toast(res.error, 'error');
      } else {
        const repo = core.getRepoById(entityId);
        if (!repo) return;
        const parentAcc = core.getAccountById(repo.accountId);
        const base = Array.isArray(repo.allowedRoles) ? repo.allowedRoles : ((parentAcc && parentAcc.allowedRoles) || ['owner', 'coder']);
        const set = new Set(base);
        set.add('owner');
        if (t.checked) set.add(roleId); else set.delete(roleId);
        const res = core.updateRepoAccess(entityId, { allowedRoles: Array.from(set) }, _ctx);
        if (!res.ok) toast(res.error, 'error');
      }
      renderCurrent();
      return;
    }

    const matrixSrvKind = t.getAttribute('data-lgh-matrix-server');
    if (matrixSrvKind) {
      const entityId = t.getAttribute('data-entity-id');
      const val = t.value || '*';
      const res = matrixSrvKind === 'account'
        ? core.updateAccount(entityId, { serverIds: [val] }, _ctx)
        : core.updateRepoAccess(entityId, { serverIds: [val] }, _ctx);
      if (!res.ok) toast(res.error, 'error');
      renderCurrent();
      return;
    }

    const matrixMemberKind = t.getAttribute('data-lgh-matrix-member');
    if (matrixMemberKind && t.value) {
      const entityId = t.getAttribute('data-entity-id');
      const userId = t.value;
      const entity = matrixMemberKind === 'account' ? core.getAccountById(entityId) : core.getRepoById(entityId);
      if (entity) {
        const set = new Set(Array.isArray(entity.allowedUserIds) ? entity.allowedUserIds : []);
        if (set.has(userId)) set.delete(userId); else set.add(userId);
        const res = matrixMemberKind === 'account'
          ? core.updateAccount(entityId, { allowedUserIds: Array.from(set) }, _ctx)
          : core.updateRepoAccess(entityId, { allowedUserIds: Array.from(set) }, _ctx);
        if (res.ok) toast('Индивидуальный доступ участника обновлён.', 'info');
        else toast(res.error, 'error');
      }
      renderCurrent();
      return;
    }

    const matrixAiKind = t.getAttribute('data-lgh-matrix-ai');
    if (matrixAiKind) {
      const entityId = t.getAttribute('data-entity-id');
      const res = matrixAiKind === 'account'
        ? core.updateAccount(entityId, { aiPolicy: t.value }, _ctx)
        : core.updateRepoAccess(entityId, { aiPolicy: t.value }, _ctx);
      if (res.ok) toast('Политика Antigravity AI обновлена.', 'info');
      else toast(res.error, 'error');
      renderCurrent();
      return;
    }
  }

  function handleInput(e) {
    const t = e.target;
    if (!t) return;
    const key = t.getAttribute('data-lgh-input');
    if (!key) return;

    if (key === 'repo-search') {
      ui.repoSearch = t.value;
      // Update repo list without losing search focus
      const pos = t.selectionStart;
      renderCurrent();
      const nextInput = _container && _container.querySelector('[data-lgh-input="repo-search"]');
      if (nextInput) {
        nextInput.focus();
        try { nextInput.setSelectionRange(pos, pos); } catch (_) {}
      }
      return;
    }
    if (key === 'code-draft') {
      ui.draftContent = t.value;
      updateLiveDiffSlot();
      return;
    }
    if (key === 'commit-message') {
      ui.commitMessage = t.value;
      return;
    }
    if (key === 'commit-branch') {
      ui.commitNewBranch = t.value;
      return;
    }
    if (key === 'comment-draft') {
      ui.commentDraft = t.value;
      return;
    }
  }

  async function handleSubmit(e) {
    const form = e.target && e.target.closest ? e.target.closest('[data-lgh-form]') : null;
    if (!form) return;
    e.preventDefault();
    const core = getCore();
    if (!core) return;
    const kind = form.getAttribute('data-lgh-form');
    const fd = new FormData(form);

    if (kind === 'account') {
      const editId = form.getAttribute('data-edit-id');
      const serverIds = fd.getAll('serverIds').map(String).filter(Boolean);
      const allowedRoles = Array.from(new Set(['owner'].concat(fd.getAll('allowedRoles').map(String).filter(Boolean))));
      const payload = {
        handle: String(fd.get('handle') || '').trim(),
        label: String(fd.get('label') || '').trim(),
        mode: String(fd.get('mode') || 'demo'),
        aiPolicy: String(fd.get('aiPolicy') || 'pr_approval'),
        serverIds: serverIds.length ? serverIds : ['*'],
        allowedRoles: allowedRoles
      };
      const tok = String(fd.get('token') || '').trim();
      if (tok) payload.token = tok;

      const res = editId
        ? core.updateAccount(editId, payload, _ctx)
        : core.addAccount(payload, _ctx);

      if (res.ok) {
        ui.modal = null;
        toast(editId ? 'Аккаунт обновлён.' : ('Подключён аккаунт @' + res.account.handle + '.'), 'success');
      } else {
        toast(res.error || 'Ошибка сохранения аккаунта', 'error');
      }
      renderCurrent();
      return;
    }

    if (kind === 'repo') {
      const res = core.addRepo({
        accountId: String(fd.get('accountId') || ''),
        fullName: String(fd.get('fullName') || ''),
        category: String(fd.get('category') || 'plugin'),
        defaultBranch: String(fd.get('defaultBranch') || 'main'),
        description: String(fd.get('description') || '')
      }, _ctx);
      if (res.ok) {
        ui.modal = null;
        ui.tab = 'repos';
        toast('Репозиторий ' + res.repo.fullName + ' добавлен.', 'success');
      } else {
        toast(res.error || 'Ошибка добавления репозитория', 'error');
      }
      renderCurrent();
      return;
    }

    if (kind === 'branch') {
      const repoId = form.getAttribute('data-repo-id');
      const res = await core.createBranch(repoId, {
        name: String(fd.get('name') || ''),
        fromBranch: String(fd.get('fromBranch') || 'main')
      }, _ctx);
      if (res.ok) {
        ui.modal = null;
        toast('Создана ветка ' + res.branch + '.', 'success');
      } else {
        toast(res.error || 'Ошибка создания ветки', 'error');
      }
      renderCurrent();
      return;
    }

    if (kind === 'issue') {
      const repoId = String(fd.get('repoId') || '');
      const res = await core.createIssue(repoId, {
        title: String(fd.get('title') || ''),
        body: String(fd.get('body') || ''),
        labels: String(fd.get('labels') || ''),
        priority: String(fd.get('priority') || 'medium'),
        linkToHubTask: form.querySelector('[name="linkToHubTask"]') ? form.querySelector('[name="linkToHubTask"]').checked : false
      }, _ctx);
      if (res.ok) {
        ui.modal = null;
        ui.prsSubTab = 'issue';
        ui.selectedIssueKey = repoId + '::' + res.issue.number;
        toast('Создан Issue #' + res.issue.number + (res.linkedTaskCode ? (' (связано с ' + res.linkedTaskCode + ')') : '') + '.', 'success');
      } else {
        toast(res.error || 'Ошибка создания Issue', 'error');
      }
      renderCurrent();
      return;
    }

    if (kind === 'pr') {
      const repoId = String(fd.get('repoId') || '');
      const res = await core.createPullRequest(repoId, {
        head: String(fd.get('head') || ''),
        base: String(fd.get('base') || 'main'),
        title: String(fd.get('title') || ''),
        body: String(fd.get('body') || ''),
        draft: form.querySelector('[name="draft"]') ? form.querySelector('[name="draft"]').checked : false
      }, _ctx);
      if (res.ok) {
        ui.modal = null;
        ui.prsSubTab = 'pr';
        ui.selectedPrKey = repoId + '::' + res.pullRequest.number;
        toast('Открыт Pull Request #' + res.pullRequest.number + '.', 'success');
      } else {
        toast(res.error || 'Ошибка создания PR', 'error');
      }
      renderCurrent();
      return;
    }

    if (kind === 'release') {
      const repoId = String(fd.get('repoId') || '');
      const res = await core.createRelease(repoId, {
        tagName: String(fd.get('tagName') || ''),
        name: String(fd.get('name') || ''),
        body: String(fd.get('body') || ''),
        prerelease: form.querySelector('[name="prerelease"]') ? form.querySelector('[name="prerelease"]').checked : false,
        draft: form.querySelector('[name="draft"]') ? form.querySelector('[name="draft"]').checked : false
      }, _ctx);
      if (res.ok) {
        ui.modal = null;
        toast('Опубликован релиз ' + res.release.tagName + '.', 'success');
      } else {
        toast(res.error || 'Ошибка публикации релиза', 'error');
      }
      renderCurrent();
      return;
    }
  }

  // =========================================================================
  // Lifecycle & Public API
  // =========================================================================

  function bindContainerEvents(container) {
    container.addEventListener('click', handleClick);
    container.addEventListener('change', handleChange);
    container.addEventListener('input', handleInput);
    container.addEventListener('submit', handleSubmit);

    _docClickHandler = function (e) {
      if (!ui.accountMenuOpen) return;
      if (!e.target || !e.target.closest || !e.target.closest('[data-lgh-acc-dropdown]')) {
        ui.accountMenuOpen = false;
        renderCurrent();
      }
    };
    document.addEventListener('click', _docClickHandler);

    _keyHandler = function (e) {
      if (e.key === 'Escape' && (ui.modal || ui.accountMenuOpen)) {
        ui.modal = null;
        ui.accountMenuOpen = false;
        renderCurrent();
      }
    };
    document.addEventListener('keydown', _keyHandler);
  }

  function unbindContainerEvents() {
    if (_container) {
      _container.removeEventListener('click', handleClick);
      _container.removeEventListener('change', handleChange);
      _container.removeEventListener('input', handleInput);
      _container.removeEventListener('submit', handleSubmit);
    }
    if (_docClickHandler) {
      document.removeEventListener('click', _docClickHandler);
      _docClickHandler = null;
    }
    if (_keyHandler) {
      document.removeEventListener('keydown', _keyHandler);
      _keyHandler = null;
    }
  }

  function destroy() {
    unbindContainerEvents();
    if (_unsub) {
      try { _unsub(); } catch (_) {}
      _unsub = null;
    }
    _container = null;
  }

  function render(container, ctx) {
    if (!container) return;
    const isSameContainer = _container === container;
    if (!isSameContainer) {
      destroy();
      _container = container;
      bindContainerEvents(_container);
    }
    _ctx = ctx || {};

    const core = getCore();
    if (core) {
      core.init(_ctx);
      if (!_unsub) {
        _unsub = core.subscribe(function (_nextState, reason) {
          // Avoid blowing away active typing while in code editor or open modal
          if (ui.editMode && reason === 'monitoring.sync_done') return;
          if (ui.modal && (reason === 'monitoring.sync_start' || reason === 'monitoring.sync_done')) return;
          renderCurrent();
        });
      }
    }

    renderCurrent();
  }

  function openTab(tabId) {
    const valid = ['monitor', 'repos', 'prs', 'actions', 'accounts'];
    if (valid.includes(tabId)) {
      ui.tab = tabId;
      ui.accountMenuOpen = false;
      renderCurrent();
    }
  }

  function openRepo(repoId, tabId) {
    const core = getCore();
    if (core && repoId) {
      core.setSelectedRepo(repoId);
    }
    ui.editMode = false;
    ui.fileError = '';
    if (tabId) {
      ui.tab = tabId;
    } else {
      ui.tab = 'repos';
    }
    renderCurrent();
  }

  function getAlertCount(ctx) {
    const core = getCore();
    return core ? core.getAlertCount(ctx || _ctx) : 0;
  }

  function getSummary(ctx) {
    const core = getCore();
    return core ? core.getSummary(ctx || _ctx) : { canAccess: false, alertCount: 0, reposCount: 0 };
  }

  function exportSnapshot() {
    const core = getCore();
    return core ? core.exportSnapshot() : null;
  }

  function importSnapshot(snapshot) {
    const core = getCore();
    return core ? core.importSnapshot(snapshot, _ctx) : { ok: false };
  }

  const aiBridge = {
    getContext: function (ctx, opts) {
      const core = getCore();
      return core && core.aiBridge ? core.aiBridge.getContext(ctx || _ctx, opts) : { permitted: false, repos: [] };
    },
    handlePrompt: function (promptText, ctx) {
      const core = getCore();
      return core && core.aiBridge ? core.aiBridge.handlePrompt(promptText, ctx || _ctx) : { handled: false };
    },
    executeAction: function (actionId, payload, ctx) {
      const core = getCore();
      return core && core.aiBridge ? core.aiBridge.executeAction(actionId, payload, ctx || _ctx) : Promise.resolve({ ok: false });
    }
  };

  global.LaconioGitHub = {
    render: render,
    destroy: destroy,
    getAlertCount: getAlertCount,
    getSummary: getSummary,
    openTab: openTab,
    openRepo: openRepo,
    aiBridge: aiBridge,
    exportSnapshot: exportSnapshot,
    importSnapshot: importSnapshot
  };
})(typeof window !== 'undefined' ? window : globalThis);
