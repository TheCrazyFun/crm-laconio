/* ==========================================================================
   Hub Laconio v0.34.0 — GitHub Hub Core Engine (window.LaconioGitHubCore)
   - Multi-account GitHub Account Manager (Live REST API v3 + Demo Sandbox)
   - Granular RBAC & Per-Account / Per-Repo Access Policy Engine
   - Live Monitoring, Polling & Alerting (Inbox + Server Console integration)
   - Antigravity AI & Neural Agents Bridge (aiBridge + safe Workspace Export)
   - Snapshot Export / Import & Reactive Subscribe Pattern
   ========================================================================== */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'laconio_github_hub_v1';
  const SCHEMA_VERSION = 1;
  const GITHUB_API_BASE = 'https://api.github.com';
  const MAX_AUDIT_ENTRIES = 200;
  const MAX_FEED_ENTRIES = 160;

  const AI_POLICIES = [
    { id: 'off', label: 'Отключён', description: 'ИИ-агенты не видят аккаунт и его репозитории.' },
    { id: 'read', label: 'Только чтение', description: 'ИИ может анализировать код, PR и логи CI, но не вносит изменения.' },
    { id: 'pr_approval', label: 'PR с одобрением', description: 'ИИ может готовить патчи, Issues и PR-черновики с подтверждением человека.' },
    { id: 'full', label: 'Полный доступ', description: 'ИИ может запускать CI, открывать PR и синхронизировать плагины без доп. подтверждения.' }
  ];

  const REPO_CATEGORIES = [
    { id: 'all', label: 'Все' },
    { id: 'hub', label: 'Хаб' },
    { id: 'server', label: 'Сервер' },
    { id: 'plugin', label: 'Плагины' },
    { id: 'bot', label: 'Боты' },
    { id: 'other', label: 'Прочее' }
  ];

  const POLLING_OPTIONS = [0, 15, 30, 60, 300];

  const DEFAULT_ROLE_PERMS = {
    owner: {
      admin: true,
      githubAccess: true,
      githubWrite: true,
      githubDeploy: true,
      githubManageAccounts: true,
      githubAiBridge: true,
      approveAiTasks: true
    },
    partner: {
      admin: false,
      githubAccess: true,
      githubWrite: false,
      githubDeploy: false,
      githubManageAccounts: false,
      githubAiBridge: true,
      approveAiTasks: true
    },
    coder: {
      admin: false,
      githubAccess: true,
      githubWrite: true,
      githubDeploy: true,
      githubManageAccounts: false,
      githubAiBridge: true,
      approveAiTasks: true
    },
    designer: {
      admin: false,
      githubAccess: false,
      githubWrite: false,
      githubDeploy: false,
      githubManageAccounts: false,
      githubAiBridge: false,
      approveAiTasks: false
    },
    moderator: {
      admin: false,
      githubAccess: false,
      githubWrite: false,
      githubDeploy: false,
      githubManageAccounts: false,
      githubAiBridge: false,
      approveAiTasks: false
    }
  };

  // =========================================================================
  // Internal Runtime State
  // =========================================================================

  let _state = null;
  let _lastCtx = null;
  let _pollTimer = null;
  let _initialized = false;
  const _listeners = new Set();

  // =========================================================================
  // Utility Helpers
  // =========================================================================

  function clone(obj) {
    if (obj === null || obj === undefined) return obj;
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch (_) {
      return obj;
    }
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function randomHex(len) {
    const chars = '0123456789abcdef';
    let out = '';
    for (let i = 0; i < (len || 7); i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function minutesAgoIso(mins) {
    return new Date(Date.now() - mins * 60 * 1000).toISOString();
  }

  function hoursAgoIso(hrs) {
    return new Date(Date.now() - hrs * 3600 * 1000).toISOString();
  }

  function maskToken(tok) {
    const raw = String(tok || '').trim();
    if (!raw) return '';
    if (raw.includes('••••')) return raw;
    if (raw.length <= 8) {
      return '••••' + raw.slice(-2);
    }
    const prefixMatch = raw.match(/^(github_pat_|ghp_|gho_|ghu_|ghs_|ghr_)/i);
    if (prefixMatch) {
      const p = prefixMatch[1];
      const tail = raw.slice(-4);
      return p + '••••' + tail;
    }
    return raw.slice(0, 4) + '••••' + raw.slice(-4);
  }

  function utf8ToBase64(str) {
    const text = String(str == null ? '' : str);
    try {
      if (typeof TextEncoder !== 'undefined' && typeof btoa === 'function') {
        const bytes = new TextEncoder().encode(text);
        let bin = '';
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
          bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
        }
        return btoa(bin);
      }
    } catch (_) {}
    try {
      if (typeof btoa === 'function') {
        return btoa(unescape(encodeURIComponent(text)));
      }
    } catch (_) {}
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(text, 'utf8').toString('base64');
    }
    return '';
  }

  function base64ToUtf8(b64) {
    const cleaned = String(b64 || '').replace(/\s+/g, '');
    if (!cleaned) return '';
    try {
      if (typeof atob === 'function' && typeof TextDecoder !== 'undefined') {
        const bin = atob(cleaned);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) {
          bytes[i] = bin.charCodeAt(i);
        }
        return new TextDecoder('utf-8').decode(bytes);
      }
    } catch (_) {}
    try {
      if (typeof atob === 'function') {
        return decodeURIComponent(escape(atob(cleaned)));
      }
    } catch (_) {}
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(cleaned, 'base64').toString('utf8');
    }
    return '';
  }

  function encodeGitHubPath(filePath) {
    return String(filePath || '')
      .replace(/^\/+/, '')
      .split('/')
      .filter(Boolean)
      .map(function (seg) { return encodeURIComponent(seg); })
      .join('/');
  }

  function computeSimpleDiff(oldText, newText, filePath) {
    const a = String(oldText == null ? '' : oldText).split('\n');
    const b = String(newText == null ? '' : newText).split('\n');
    const lines = [
      '--- a/' + (filePath || 'file'),
      '+++ b/' + (filePath || 'file')
    ];
    let added = 0;
    let removed = 0;
    const maxLen = Math.max(a.length, b.length);
    let shown = 0;
    for (let i = 0; i < maxLen; i++) {
      const oldLine = a[i];
      const newLine = b[i];
      if (oldLine === newLine) continue;
      if (shown < 40) {
        if (oldLine !== undefined) {
          lines.push('-' + oldLine);
          shown++;
        }
        if (newLine !== undefined) {
          lines.push('+' + newLine);
          shown++;
        }
      }
      if (oldLine !== undefined) removed++;
      if (newLine !== undefined) added++;
    }
    if (added === 0 && removed === 0) {
      lines.push(' (без изменений)');
    } else if (shown >= 40) {
      lines.push(' ... diff truncated (' + added + ' additions, ' + removed + ' deletions)');
    }
    return {
      text: lines.join('\n'),
      additions: added,
      deletions: removed
    };
  }

  function safeStorageGet(key) {
    try {
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(key);
      }
    } catch (_) {}
    return null;
  }

  function safeStorageSet(key, val) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, val);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function resolveCtx(ctx) {
    if (ctx && typeof ctx === 'object') {
      _lastCtx = ctx;
      return ctx;
    }
    if (typeof global !== 'undefined' && global.LaconioApp && typeof global.LaconioApp.getContext === 'function') {
      try {
        const fresh = global.LaconioApp.getContext();
        if (fresh) {
          _lastCtx = fresh;
          return fresh;
        }
      } catch (_) {}
    }
    return _lastCtx || {};
  }

  function getActorInfo(ctx) {
    const c = resolveCtx(ctx);
    const user = c.currentUser || {};
    const roleId = c.activeRoleId || c.currentRoleId || user.roleId || 'owner';
    return {
      userId: user.id || 'u-alexey',
      name: user.name || (c.userProfile && c.userProfile.name) || 'Алексей Волков',
      username: user.username || 'username1',
      roleId: roleId
    };
  }

  function resolveTargetServerId(entityServerIds, ctx, explicitServerId) {
    const c = resolveCtx(ctx);
    if (explicitServerId && explicitServerId !== '*' && explicitServerId !== 'all') {
      return explicitServerId;
    }
    if (Array.isArray(entityServerIds)) {
      const concrete = entityServerIds.find(function (id) { return id && id !== '*' && id !== 'all'; });
      if (concrete) return concrete;
    }
    if (c.activeServerId) return c.activeServerId;
    if (Array.isArray(c.servers) && c.servers[0] && c.servers[0].id) return c.servers[0].id;
    return 'srv-laconio-rpg';
  }

  function notifyHostConsole(ctx, serverId, source, level, message) {
    const c = resolveCtx(ctx);
    const sid = resolveTargetServerId(null, c, serverId);
    if (typeof c.pushGitConsoleLog === 'function') {
      try {
        c.pushGitConsoleLog(sid, source || 'GitHub', level || 'GIT', message);
      } catch (_) {}
    }
  }

  function notifyHostInbox(ctx, evt) {
    const c = resolveCtx(ctx);
    const sid = resolveTargetServerId(null, c, evt && evt.serverId);
    const payload = Object.assign({
      id: uid('gh-evt'),
      type: 'github',
      kind: 'github',
      source: 'github',
      serverId: sid,
      actorId: 'github-hub',
      timestamp: Date.now()
    }, evt || {}, { serverId: sid });
    if (typeof c.recordInboxEvent === 'function') {
      try {
        c.recordInboxEvent(payload);
      } catch (_) {}
    } else if (typeof global !== 'undefined' && global.LaconioInbox && typeof global.LaconioInbox.recordEvent === 'function') {
      try {
        global.LaconioInbox.recordEvent(payload);
      } catch (_) {}
    }
  }

  function notifyHostBadges(ctx) {
    const c = resolveCtx(ctx);
    if (typeof c.refreshBadges === 'function') {
      try { c.refreshBadges(); } catch (_) {}
    } else if (typeof global !== 'undefined' && global.LaconioApp && typeof global.LaconioApp.refreshBadges === 'function') {
      try { global.LaconioApp.refreshBadges(); } catch (_) {}
    }
  }

  function parseOwnerRepo(fullName) {
    const parts = String(fullName || '').trim().split('/').filter(Boolean);
    if (parts.length < 2) return null;
    return { owner: parts[0], repo: parts[1] };
  }

  function inferRepoCategory(name, language) {
    const n = String(name || '').toLowerCase();
    const l = String(language || '').toLowerCase();
    if (n.includes('crm-laconio') || n.includes('hub-laconio') || n.includes('laconio-hub')) return 'hub';
    if (n.includes('plugin') || n.includes('quests') || n.includes('economy') || l === 'java' || l === 'kotlin') return 'plugin';
    if (n.includes('bot') || n.includes('discord') || n.includes('telegram')) return 'bot';
    if (n.includes('server') || n.includes('core') || n.includes('paper') || n.includes('proxy') || n.includes('velocity')) return 'server';
    return 'other';
  }

  // =========================================================================
  // Seed Data Builder (Realistic Initial Workspace for Hub Laconio)
  // =========================================================================

  function createSeedState(ctx) {
    const c = resolveCtx(ctx);
    const servers = Array.isArray(c.servers) ? c.servers : [];
    const primaryServerId = (servers[0] && servers[0].id) || c.activeServerId || 'srv-laconio-rpg';
    const secondaryServerId = (servers[1] && servers[1].id) || 'srv-laconio-anarchy';

    const accounts = [
      {
        id: 'acc-main',
        handle: 'TheCrazyFun',
        displayName: 'TheCrazyFun',
        label: 'Владелец · Основной аккаунт Hub Laconio',
        mode: 'demo',
        token: '',
        avatarUrl: '',
        avatarColor: '#5f55ee',
        serverIds: ['*'],
        aiPolicy: 'pr_approval',
        allowedRoles: ['owner', 'partner', 'coder'],
        allowedUserIds: [],
        deniedUserIds: [],
        status: 'demo',
        scopes: ['repo', 'workflow', 'read:user'],
        rateLimitRemaining: 4986,
        rateLimitTotal: 5000,
        lastCheckedAt: minutesAgoIso(6),
        lastSyncedAt: minutesAgoIso(6),
        lastError: ''
      },
      {
        id: 'acc-paxmain',
        handle: 'laconio-paxmain-ops',
        displayName: 'Laconio Paxmain Ops',
        label: 'Серверный аккаунт · Paxmain',
        mode: 'demo',
        token: '',
        avatarUrl: '',
        avatarColor: '#0ea5e9',
        serverIds: [primaryServerId],
        aiPolicy: 'pr_approval',
        allowedRoles: ['owner', 'coder'],
        allowedUserIds: [],
        deniedUserIds: [],
        status: 'demo',
        scopes: ['repo', 'workflow', 'packages:read'],
        rateLimitRemaining: 4940,
        rateLimitTotal: 5000,
        lastCheckedAt: minutesAgoIso(11),
        lastSyncedAt: minutesAgoIso(11),
        lastError: ''
      },
      {
        id: 'acc-secondary',
        handle: 'laconio-rpg-studio',
        displayName: 'Laconio RPG Studio',
        label: 'Второй сервер / R&D плагины',
        mode: 'demo',
        token: '',
        avatarUrl: '',
        avatarColor: '#10b981',
        serverIds: [secondaryServerId],
        aiPolicy: 'read',
        allowedRoles: ['owner', 'coder'],
        allowedUserIds: [],
        deniedUserIds: [],
        status: 'demo',
        scopes: ['repo', 'read:user'],
        rateLimitRemaining: 4992,
        rateLimitTotal: 5000,
        lastCheckedAt: minutesAgoIso(19),
        lastSyncedAt: minutesAgoIso(19),
        lastError: ''
      }
    ];

    const repos = [
      {
        id: 'repo-crm-laconio',
        accountId: 'acc-main',
        owner: 'TheCrazyFun',
        name: 'crm-laconio',
        fullName: 'TheCrazyFun/crm-laconio',
        htmlUrl: 'https://github.com/TheCrazyFun/crm-laconio',
        description: 'Hub Laconio — единая платформа управления Minecraft-серверами, задачами, БЗ, модерацией и ИИ-агентами',
        category: 'hub',
        language: 'JavaScript',
        private: false,
        defaultBranch: 'main',
        activeBranch: 'main',
        currentTag: 'v0.33.1',
        serverIds: ['*'],
        aiPolicy: 'pr_approval',
        allowedRoles: ['owner', 'partner', 'coder'],
        allowedUserIds: [],
        deniedUserIds: [],
        pluginJar: '',
        targetServerPath: '',
        stars: 14,
        openIssuesCount: 2,
        openPrsCount: 2,
        ciStatus: 'success',
        lastPushAt: minutesAgoIso(18),
        lastSyncedAt: minutesAgoIso(5),
        branches: ['main', 'feat/github-hub-v0.34', 'fix/inbox-mentions'],
        tree: [
          { path: 'index.html', type: 'file', size: 16420, sha: 'a81f3c2' },
          { path: 'app.js', type: 'file', size: 684100, sha: 'b73d9e1' },
          { path: 'tokens.css', type: 'file', size: 14280, sha: 'c40e1a8' },
          { path: 'GEMINI.md', type: 'file', size: 3920, sha: 'd92a7f4' },
          { path: '.github/workflows/ci-lint.yml', type: 'file', size: 1120, sha: 'e14c8b2' }
        ],
        files: {
          'index.html': '<!DOCTYPE html>\n<html lang="ru" data-theme="dark">\n<head>\n  <meta charset="UTF-8" />\n  <title>Hub Laconio — Операционная панель серверов</title>\n  <link rel="stylesheet" href="./tokens.css?v=0.33.1" />\n  <link rel="stylesheet" href="./styles.css?v=0.33.1" />\n  <link rel="stylesheet" href="./github-hub.css?v=0.34.0" />\n</head>\n<body>\n  <div id="app-root"></div>\n  <script src="./data.js?v=0.34.0"></script>\n  <script src="./github-core.js?v=0.34.0"></script>\n  <script src="./github-hub.js?v=0.34.0"></script>\n  <script src="./app.js?v=0.34.0"></script>\n</body>\n</html>\n',
          'app.js': '// Hub Laconio Core Shell (excerpt)\nconst APP_VERSION = "0.33.1";\n\nfunction buildLaconioContext() {\n  return {\n    activeServerId: state.activeServerId,\n    activeRoleId: state.activeRoleId,\n    hasRolePerm: (roleId, permId) => hasRolePerm(roleId, permId),\n    openRightAiPanel: (promptText, autoRun) => openAgentDrawer(promptText, autoRun),\n    refreshBadges: () => refreshBadges()\n  };\n}\n',
          'tokens.css': ':root[data-theme="dark"] {\n  --bg-canvas: #0f1115;\n  --bg-card: #151820;\n  --bg-sidebar: #111319;\n  --border-card: rgba(255, 255, 255, 0.08);\n  --text-primary: #eceef2;\n  --accent-primary: #7b68ee;\n  --font-sans: "Inter", system-ui, sans-serif;\n  --font-mono: "JetBrains Mono", monospace;\n}\n',
          'GEMINI.md': '# Hub Laconio — Engineering Guidelines\n\n- Design System: Calm Linear/Notion Monochrome (`tokens.css`)\n- Release flow: commit -> tag `v0.x.y` -> `git push origin main --tags`\n- Current release: `v0.33.1` -> next milestone `v0.34.0` (GitHub Hub + Multi-account + RBAC + AI Bridge)\n',
          '.github/workflows/ci-lint.yml': 'name: Hub Laconio Syntax & Asset Check\non:\n  push:\n    branches: [ main ]\n  pull_request:\njobs:\n  syntax:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with:\n          node-version: 20\n      - run: node --check app.js data.js inbox.js github-core.js github-hub.js\n'
        },
        commits: [
          {
            sha: 'f3c8a19',
            message: 'release: Hub Laconio v0.33.1 — стабилизация плавающих окон и Inbox',
            author: 'TheCrazyFun',
            branch: 'main',
            timestamp: minutesAgoIso(18),
            additions: 84,
            deletions: 29
          },
          {
            sha: '9a21d04',
            message: 'feat(ai): поддержка split-панели нейросетей и быстрых сценариев',
            author: 'TheCrazyFun',
            branch: 'main',
            timestamp: hoursAgoIso(3),
            additions: 214,
            deletions: 41
          },
          {
            sha: '6c0b7e2',
            message: 'style(tokens): полировка контраста светлой темы Warm Stone',
            author: 'ivan',
            branch: 'main',
            timestamp: hoursAgoIso(9),
            additions: 52,
            deletions: 38
          },
          {
            sha: '4d19f88',
            message: 'fix(rbac): наследование новых ключей прав при загрузке снапшота',
            author: 'TheCrazyFun',
            branch: 'main',
            timestamp: hoursAgoIso(22),
            additions: 36,
            deletions: 11
          }
        ],
        pullRequests: [
          {
            number: 42,
            title: 'feat: встроенный GitHub Hub v0.34.0 (мультиаккаунт, RBAC, мониторинг)',
            body: 'Добавляет полноценный модуль GitHub Hub в дизайн-системе Hub Laconio с поддержкой Live REST API v3, редактирования кода, CI/CD Actions и моста Antigravity AI.',
            state: 'open',
            draft: false,
            author: 'TheCrazyFun',
            head: 'feat/github-hub-v0.34',
            base: 'main',
            createdAt: minutesAgoIso(42),
            updatedAt: minutesAgoIso(14),
            additions: 1420,
            deletions: 38,
            changedFiles: 8,
            ciStatus: 'success',
            diff: '--- a/index.html\n+++ b/index.html\n+  <link rel="stylesheet" href="./github-hub.css?v=0.34.0" />\n+  <script src="./github-core.js?v=0.34.0"></script>\n+  <script src="./github-hub.js?v=0.34.0"></script>',
            comments: [
              {
                id: 'c-42-1',
                author: 'ivan',
                role: 'Кодер',
                body: 'Проверил права для роли Кодер: запись и запуск Actions работают, управление токенами корректно скрыто.',
                createdAt: minutesAgoIso(25)
              }
            ]
          },
          {
            number: 39,
            title: 'fix(inbox): агрегация уведомлений GitHub и клик-переход в модуль',
            body: 'Добавляет бейдж источника GitHub в Inbox и прямой переход к вкладке мониторинга.',
            state: 'open',
            draft: false,
            author: 'sergey',
            head: 'fix/inbox-mentions',
            base: 'main',
            createdAt: hoursAgoIso(5),
            updatedAt: hoursAgoIso(2),
            additions: 96,
            deletions: 14,
            changedFiles: 2,
            ciStatus: 'success',
            diff: '--- a/inbox.js\n+++ b/inbox.js\n+  if (evt.kind === "github") return renderGitHubBadge(evt);',
            comments: []
          }
        ],
        issues: [
          {
            number: 44,
            title: 'Подключить локальный webhook-прокси для мгновенных push-событий',
            body: 'Дополнить polling-мониторинг опциональным приёмом GitHub Webhooks через локальный MCP-мост.',
            state: 'open',
            author: 'TheCrazyFun',
            labels: ['enhancement', 'github-hub'],
            createdAt: hoursAgoIso(4),
            updatedAt: hoursAgoIso(1),
            linkedTaskCode: 'DEV-105',
            comments: []
          },
          {
            number: 41,
            title: 'Экспорт безопасного workspace-конфига для Antigravity IDE',
            body: 'Убедиться, что при экспорте конфигурации никогда не попадают PAT-токены и секреты.',
            state: 'open',
            author: 'ivan',
            labels: ['security', 'ai-bridge'],
            createdAt: hoursAgoIso(12),
            updatedAt: hoursAgoIso(6),
            linkedTaskCode: null,
            comments: []
          }
        ],
        workflows: [
          {
            id: 9012,
            name: 'Hub Laconio Syntax & Asset Check',
            branch: 'main',
            event: 'push',
            status: 'completed',
            conclusion: 'success',
            commitSha: 'f3c8a19',
            actor: 'TheCrazyFun',
            durationSec: 28,
            updatedAt: minutesAgoIso(17),
            logs: [
              '[00:01] Checkout TheCrazyFun/crm-laconio@f3c8a19',
              '[00:06] Setup Node.js v20.18.0',
              '[00:11] Running: node --check app.js data.js i18n.js inbox.js',
              '[00:19] Checking CSS token variables in light & dark themes... OK',
              '[00:28] All 14 checks passed with 0 errors.'
            ]
          },
          {
            id: 9008,
            name: 'Deploy GitHub Pages Preview',
            branch: 'feat/github-hub-v0.34',
            event: 'pull_request',
            status: 'completed',
            conclusion: 'success',
            commitSha: '9a21d04',
            actor: 'TheCrazyFun',
            durationSec: 44,
            updatedAt: hoursAgoIso(2),
            logs: [
              '[00:01] Building static bundle preview for PR #42',
              '[00:24] Uploading preview artifact (2.4 MB)',
              '[00:44] Preview deployed successfully.'
            ]
          }
        ],
        releases: [
          {
            id: 501,
            tagName: 'v0.33.1',
            name: 'v0.33.1 — Стабилизация окон модулей и Inbox',
            body: 'Исправлены перекрытия модальных окон, улучшен адаптив плавающих окон модулей и синхронизация бейджей.',
            prerelease: false,
            draft: false,
            author: 'TheCrazyFun',
            publishedAt: hoursAgoIso(1),
            assets: []
          },
          {
            id: 500,
            tagName: 'v0.33.0',
            name: 'v0.33.0 — Модуль модерации, финансов и AI Split',
            body: 'Крупное обновление рабочей платформы с модулями Модерации, Финансов и разделённой панелью ИИ.',
            prerelease: false,
            draft: false,
            author: 'TheCrazyFun',
            publishedAt: hoursAgoIso(36),
            assets: []
          }
        ]
      },
      {
        id: 'repo-paxmain-core',
        accountId: 'acc-paxmain',
        owner: 'laconio-ops',
        name: 'paxmain-server-core',
        fullName: 'laconio-ops/paxmain-server-core',
        htmlUrl: 'https://github.com/laconio-ops/paxmain-server-core',
        description: 'Ядро сервера Laconio Paxmain (Paper 1.21.4): конфиги чанков, лимиты заводов и скрипты деплоя',
        category: 'server',
        language: 'YAML',
        private: true,
        defaultBranch: 'main',
        activeBranch: 'main',
        currentTag: 'v2.4.1',
        serverIds: [primaryServerId],
        aiPolicy: 'pr_approval',
        allowedRoles: ['owner', 'coder'],
        allowedUserIds: [],
        deniedUserIds: [],
        pluginJar: '',
        targetServerPath: 'C:\\Servers\\LaconioRPG\\',
        stars: 3,
        openIssuesCount: 1,
        openPrsCount: 1,
        ciStatus: 'success',
        lastPushAt: minutesAgoIso(52),
        lastSyncedAt: minutesAgoIso(10),
        branches: ['main', 'tune/chunk-tick-limits'],
        tree: [
          { path: 'server.properties', type: 'file', size: 1480, sha: '1f9a2c4' },
          { path: 'paper-world-defaults.yml', type: 'file', size: 4210, sha: '2a8b1d5' },
          { path: 'config/factories-limits.yml', type: 'file', size: 1840, sha: '3b7c0e6' },
          { path: 'scripts/hot-reload.sh', type: 'file', size: 960, sha: '4c6d9f7' }
        ],
        files: {
          'server.properties': '# Laconio Paxmain Server Properties\nmotd=Laconio Paxmain — Industrial RPG\nmax-players=150\nview-distance=10\nsimulation-distance=7\nserver-port=25565\nallow-flight=true\n',
          'paper-world-defaults.yml': 'chunks:\n  auto-save-interval: default\n  max-auto-save-chunks-per-tick: 12\nentities:\n  spawning:\n    per-player-mob-spawns: true\nhoppers:\n  cooldown-when-full: true\n  disable-move-event: false\n',
          'config/factories-limits.yml': '# Лимиты активных узлов заводов (DEV-102)\nchunk-limits:\n  max-active-nodes-per-chunk: 28\n  recommended-soft-limit: 24\n  tick-budget-ms: 8.5\n  throttle-when-mspt-above: 38.0\n  alert-mcp-webhook: true\n',
          'scripts/hot-reload.sh': '#!/usr/bin/env bash\nset -e\necho "[Paxmain] Reloading YAML configs via AntigravityMCP..."\ncurl -s -X POST http://127.0.0.1:8787/mcp/reload-configs\n'
        },
        commits: [
          {
            sha: '77a2bc0',
            message: 'chore(paper): оптимизация auto-save чанков под 150 онлайна',
            author: 'ivan',
            branch: 'main',
            timestamp: minutesAgoIso(52),
            additions: 14,
            deletions: 6
          },
          {
            sha: 'c72e41b',
            message: 'feat(mcp): включён телеметрический алерт при MSPT > 38ms',
            author: 'sergey',
            branch: 'main',
            timestamp: hoursAgoIso(6),
            additions: 22,
            deletions: 3
          }
        ],
        pullRequests: [
          {
            number: 18,
            title: 'perf(factories): снизить лимит узлов заводов на чанк с 28 до 24 (DEV-102)',
            body: 'На чанке «Железный Бастион» (-142, 88) зафиксирован пик 44.6ms MSPT. Снижение лимита до 24 узлов стабилизирует TPS на 19.9+.',
            state: 'open',
            draft: false,
            author: 'sergey',
            head: 'tune/chunk-tick-limits',
            base: 'main',
            createdAt: hoursAgoIso(2),
            updatedAt: minutesAgoIso(35),
            additions: 4,
            deletions: 2,
            changedFiles: 1,
            ciStatus: 'success',
            diff: '--- a/config/factories-limits.yml\n+++ b/config/factories-limits.yml\n-  max-active-nodes-per-chunk: 28\n+  max-active-nodes-per-chunk: 24\n-  tick-budget-ms: 8.5\n+  tick-budget-ms: 6.5',
            comments: [
              {
                id: 'c-18-1',
                author: 'TheCrazyFun',
                role: 'Владелец',
                body: 'Ок, мержим после вечернего ивента, чтобы не прерывать текущие заводы игроков.',
                createdAt: minutesAgoIso(35)
              }
            ]
          }
        ],
        issues: [
          {
            number: 21,
            title: 'Пик MSPT 44.6ms на чанке «Железный Бастион» при >40 активных заводах',
            body: 'Связано с DEV-102. Требуется троттлинг тиков конвейеров и прессов.',
            state: 'open',
            author: 'sergey',
            labels: ['performance', 'paxmain'],
            createdAt: hoursAgoIso(5),
            updatedAt: hoursAgoIso(2),
            linkedTaskCode: 'DEV-102',
            comments: []
          }
        ],
        workflows: [
          {
            id: 8104,
            name: 'YAML & Paper Config Validator',
            branch: 'main',
            event: 'push',
            status: 'completed',
            conclusion: 'success',
            commitSha: '77a2bc0',
            actor: 'ivan',
            durationSec: 16,
            updatedAt: minutesAgoIso(51),
            logs: [
              '[00:01] Validating YAML schemas in config/ and paper-world-defaults.yml',
              '[00:09] Checking port bindings and chunk limits... OK',
              '[00:16] Config validation passed.'
            ]
          }
        ],
        releases: [
          {
            id: 401,
            tagName: 'v2.4.1',
            name: 'Paxmain Core v2.4.1',
            body: 'Конфигурация сезона: Paper 1.21.4 + AntigravityMCP 0.9.4.',
            prerelease: false,
            draft: false,
            author: 'ivan',
            publishedAt: hoursAgoIso(48),
            assets: []
          }
        ]
      },
      {
        id: 'repo-paxmain-plugins',
        accountId: 'acc-paxmain',
        owner: 'laconio-ops',
        name: 'paxmain-plugins',
        fullName: 'laconio-ops/paxmain-plugins',
        htmlUrl: 'https://github.com/laconio-ops/paxmain-plugins',
        description: 'Монорепозиторий серверных плагинов Paxmain: LaconioEconomy, LaconioGuard, LaconioBosses, Factories (.jar)',
        category: 'plugin',
        language: 'Java',
        private: true,
        defaultBranch: 'main',
        activeBranch: 'main',
        currentTag: 'v2.4.2-rc1',
        serverIds: [primaryServerId],
        aiPolicy: 'pr_approval',
        allowedRoles: ['owner', 'coder'],
        allowedUserIds: [],
        deniedUserIds: [],
        pluginJar: 'LaconioPlugins-2.4.2-rc1.jar',
        targetServerPath: 'C:\\Servers\\LaconioRPG\\plugins\\',
        lastPluginSyncAt: hoursAgoIso(3),
        stars: 6,
        openIssuesCount: 2,
        openPrsCount: 1,
        ciStatus: 'failure',
        lastPushAt: minutesAgoIso(12),
        lastSyncedAt: minutesAgoIso(4),
        branches: ['main', 'fix/press-output-lock', 'feat/boss-loot-tables'],
        tree: [
          { path: 'LaconioEconomy/plugin.yml', type: 'file', size: 680, sha: 'aa12f90' },
          { path: 'LaconioGuard/Config.java', type: 'file', size: 2890, sha: 'bb34c11' },
          { path: 'LaconioBosses/BossManager.java', type: 'file', size: 4620, sha: 'cc56d22' },
          { path: 'build.gradle.kts', type: 'file', size: 1540, sha: 'dd78e33' },
          { path: 'build/libs/LaconioPlugins-2.4.2-rc1.jar', type: 'file', size: 1842900, sha: 'ee90f44' },
          { path: '.github/workflows/gradle-build.yml', type: 'file', size: 1290, sha: 'ff10a55' }
        ],
        files: {
          'LaconioEconomy/plugin.yml': 'name: LaconioEconomy\nversion: 2.4.2-rc1\nmain: ru.laconio.economy.LaconioEconomyPlugin\napi-version: "1.21"\nauthors: [TheCrazyFun, IvanMorozov]\ndepend: [Vault]\nsoftdepend: [AntigravityMCP]\ncommands:\n  balance:\n    description: Показать баланс игрока\n    aliases: [bal, money]\n  pay:\n    description: Перевести монеты другому игроку\n',
          'LaconioGuard/Config.java': 'package ru.laconio.guard;\n\nimport org.bukkit.configuration.file.FileConfiguration;\n\npublic final class Config {\n    private final int maxNodesPerChunk;\n    private final boolean preventHopperDupe;\n    private final long pressLockTimeoutMs;\n\n    public Config(FileConfiguration cfg) {\n        this.maxNodesPerChunk = cfg.getInt("guard.max-nodes-per-chunk", 24);\n        this.preventHopperDupe = cfg.getBoolean("guard.prevent-hopper-dupe", true);\n        this.pressLockTimeoutMs = cfg.getLong("guard.press-lock-timeout-ms", 150L);\n    }\n\n    public int getMaxNodesPerChunk() { return maxNodesPerChunk; }\n    public boolean isPreventHopperDupe() { return preventHopperDupe; }\n    public long getPressLockTimeoutMs() { return pressLockTimeoutMs; }\n}\n',
          'LaconioBosses/BossManager.java': 'package ru.laconio.bosses;\n\nimport java.util.Map;\nimport java.util.UUID;\nimport java.util.concurrent.ConcurrentHashMap;\n\npublic class BossManager {\n    private final Map<UUID, ActiveBoss> activeBosses = new ConcurrentHashMap<>();\n    private static final int MAX_CONCURRENT_BOSSES = 3;\n\n    public boolean spawnBoss(String bossId, String arenaName) {\n        if (activeBosses.size() >= MAX_CONCURRENT_BOSSES) {\n            return false;\n        }\n        UUID id = UUID.randomUUID();\n        activeBosses.put(id, new ActiveBoss(id, bossId, arenaName, System.currentTimeMillis()));\n        return true;\n    }\n\n    public void despawnAll() {\n        activeBosses.values().forEach(ActiveBoss::cleanupListeners);\n        activeBosses.clear();\n    }\n}\n',
          'build.gradle.kts': 'plugins {\n    java\n    id("com.gradleup.shadow") version "8.3.5"\n}\n\ngroup = "ru.laconio"\nversion = "2.4.2-rc1"\n\njava {\n    toolchain.languageVersion.set(JavaLanguageVersion.of(21))\n}\n',
          'build/libs/LaconioPlugins-2.4.2-rc1.jar': '# Binary Build Artifact Preview\n# File: build/libs/LaconioPlugins-2.4.2-rc1.jar\n# Size: 1.76 MB (1,842,900 bytes)\n# SHA-256: 9f41e8b2c7710a34d88c1e991ab24d09e65077f1\n# Contains: LaconioEconomy, LaconioGuard, LaconioBosses\n# Target Server: Laconio Paxmain (C:\\Servers\\LaconioRPG\\plugins\\)\n',
          '.github/workflows/gradle-build.yml': 'name: Gradle Build & ShadowJar\non: [push, pull_request]\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-java@v4\n        with:\n          distribution: temurin\n          java-version: 21\n      - run: ./gradlew test shadowJar\n'
        },
        commits: [
          {
            sha: 'e19f02a',
            message: 'fix(LaconioGuard): атомарная блокировка вывода Пресса Т2 против дюпа воронками',
            author: 'ivan',
            branch: 'main',
            timestamp: minutesAgoIso(12),
            additions: 48,
            deletions: 12
          },
          {
            sha: '9e1b33f',
            message: 'feat(LaconioBosses): авто-очистка слушателей арены при рестарте босса',
            author: 'sergey',
            branch: 'main',
            timestamp: hoursAgoIso(2),
            additions: 63,
            deletions: 19
          },
          {
            sha: '4c98e12',
            message: 'chore(LaconioEconomy): обновлён Vault-мост до Paper 1.21.4 API',
            author: 'ivan',
            branch: 'main',
            timestamp: hoursAgoIso(14),
            additions: 27,
            deletions: 15
          }
        ],
        pullRequests: [
          {
            number: 27,
            title: 'fix(LaconioBosses): исправить NullPointerException в BossLootTableTest',
            body: 'После добавления cleanupListeners в BossManager юнит-тест падает при пустом инвентаре арены. Добавлена null-проверка и фикстура.',
            state: 'open',
            draft: false,
            author: 'ivan',
            head: 'feat/boss-loot-tables',
            base: 'main',
            createdAt: minutesAgoIso(24),
            updatedAt: minutesAgoIso(9),
            additions: 31,
            deletions: 7,
            changedFiles: 2,
            ciStatus: 'failure',
            diff: '--- a/LaconioBosses/BossManager.java\n+++ b/LaconioBosses/BossManager.java\n-        activeBosses.values().forEach(ActiveBoss::cleanupListeners);\n+        activeBosses.values().stream().filter(Objects::nonNull).forEach(ActiveBoss::cleanupListeners);',
            comments: [
              {
                id: 'c-27-1',
                author: 'claude-agent',
                role: 'ИИ-ревьюер',
                body: 'Рекомендую также добавить тест на повторный вызов despawnAll() при конкурентном входе игрока на арену.',
                createdAt: minutesAgoIso(10)
              }
            ]
          }
        ],
        issues: [
          {
            number: 30,
            title: 'Падает Gradle тест BossLootTableTest после коммита e19f02a',
            body: 'CI workflow Gradle Build & ShadowJar #148 завершился с ошибкой в LaconioBosses.',
            state: 'open',
            author: 'ivan',
            labels: ['bug', 'ci-failure'],
            createdAt: minutesAgoIso(11),
            updatedAt: minutesAgoIso(8),
            linkedTaskCode: 'DEV-104',
            comments: []
          },
          {
            number: 28,
            title: 'Добавить кулдаун 15 сек на телепорт на арену боссов',
            body: 'Игроки успевают перезайти на арену сразу после смерти.',
            state: 'open',
            author: 'TheCrazyFun',
            labels: ['gameplay', 'LaconioBosses'],
            createdAt: hoursAgoIso(8),
            updatedAt: hoursAgoIso(4),
            linkedTaskCode: null,
            comments: []
          }
        ],
        workflows: [
          {
            id: 148,
            name: 'Gradle Build & ShadowJar',
            branch: 'main',
            event: 'push',
            status: 'completed',
            conclusion: 'failure',
            commitSha: 'e19f02a',
            actor: 'ivan',
            durationSec: 52,
            updatedAt: minutesAgoIso(11),
            logs: [
              '[00:01] Checkout laconio-ops/paxmain-plugins@e19f02a',
              '[00:12] Setup JDK 21 (Temurin)',
              '[00:29] > Task :LaconioEconomy:compileJava UP-TO-DATE',
              '[00:36] > Task :LaconioGuard:test PASSED (18 tests)',
              '[00:47] > Task :LaconioBosses:test FAILED',
              '[00:48]   BossLootTableTest > testDespawnCleanup() FAILED',
              '[00:48]     java.lang.NullPointerException: Cannot invoke "ActiveBoss.cleanupListeners()" at BossManager.java:21',
              '[00:52] BUILD FAILED in 52s (1 test failed)'
            ]
          },
          {
            id: 147,
            name: 'Gradle Build & ShadowJar',
            branch: 'main',
            event: 'push',
            status: 'completed',
            conclusion: 'success',
            commitSha: '9e1b33f',
            actor: 'sergey',
            durationSec: 61,
            updatedAt: hoursAgoIso(2),
            logs: [
              '[00:01] Checkout laconio-ops/paxmain-plugins@9e1b33f',
              '[00:44] > Task :test PASSED (42 tests)',
              '[00:58] > Task :shadowJar -> build/libs/LaconioPlugins-2.4.2-rc1.jar (1.76 MB)',
              '[01:01] BUILD SUCCESSFUL'
            ]
          }
        ],
        releases: [
          {
            id: 302,
            tagName: 'v2.4.2-rc1',
            name: 'Paxmain Plugins v2.4.2-rc1',
            body: 'Сборка плагинов с патчем Пресса Т2 и обновлением Vault Bridge.',
            prerelease: true,
            draft: false,
            author: 'ivan',
            publishedAt: hoursAgoIso(3),
            assets: [
              { name: 'LaconioPlugins-2.4.2-rc1.jar', sizeBytes: 1842900 }
            ]
          },
          {
            id: 301,
            tagName: 'v2.4.1',
            name: 'Paxmain Plugins v2.4.1 (Stable)',
            body: 'Стабильный релиз плагинов на продакшн Paxmain.',
            prerelease: false,
            draft: false,
            author: 'TheCrazyFun',
            publishedAt: hoursAgoIso(72),
            assets: [
              { name: 'LaconioPlugins-2.4.1.jar', sizeBytes: 1810420 }
            ]
          }
        ]
      },
      {
        id: 'repo-rpg-quests',
        accountId: 'acc-secondary',
        owner: 'laconio-rpg',
        name: 'rpg-quests-plugin',
        fullName: 'laconio-rpg/rpg-quests-plugin',
        htmlUrl: 'https://github.com/laconio-rpg/rpg-quests-plugin',
        description: 'Квестовый плагин и сезонные PvP-контракты для второго сервера (Kotlin + Paper API)',
        category: 'plugin',
        language: 'Kotlin',
        private: true,
        defaultBranch: 'main',
        activeBranch: 'main',
        currentTag: 'v1.3.0',
        serverIds: [secondaryServerId],
        aiPolicy: 'read',
        allowedRoles: ['owner', 'coder'],
        allowedUserIds: [],
        deniedUserIds: [],
        pluginJar: 'RpgQuests-1.3.0.jar',
        targetServerPath: 'C:\\Servers\\LaconioAnarchy\\plugins\\',
        lastPluginSyncAt: hoursAgoIso(18),
        stars: 2,
        openIssuesCount: 1,
        openPrsCount: 1,
        ciStatus: 'success',
        lastPushAt: hoursAgoIso(4),
        lastSyncedAt: minutesAgoIso(19),
        branches: ['main', 'feat/season4-contracts'],
        tree: [
          { path: 'src/main/resources/plugin.yml', type: 'file', size: 510, sha: '101ab22' },
          { path: 'src/main/kotlin/QuestEngine.kt', type: 'file', size: 3120, sha: '202cd33' },
          { path: 'quests/season4_raids.yml', type: 'file', size: 1640, sha: '303ef44' }
        ],
        files: {
          'src/main/resources/plugin.yml': 'name: RpgQuests\nversion: 1.3.0\nmain: ru.laconio.quests.RpgQuestsPlugin\napi-version: "1.21"\n',
          'src/main/kotlin/QuestEngine.kt': 'package ru.laconio.quests\n\nclass QuestEngine {\n    private val activeContracts = mutableMapOf<String, Int>()\n\n    fun registerKill(playerId: String, contractId: String): Int {\n        val next = (activeContracts["$playerId:$contractId"] ?: 0) + 1\n        activeContracts["$playerId:$contractId"] = next\n        return next\n    }\n}\n',
          'quests/season4_raids.yml': 'season: 4\ncontracts:\n  - id: raid_citadel\n    title: "Штурм Цитадели"\n    reward_coins: 2500\n    required_captures: 3\n'
        },
        commits: [
          {
            sha: '81d4e9a',
            message: 'feat(quests): добавлена шкала прогресса рейдовых контрактов 4 сезона',
            author: 'ivan',
            branch: 'main',
            timestamp: hoursAgoIso(4),
            additions: 112,
            deletions: 18
          }
        ],
        pullRequests: [
          {
            number: 11,
            title: 'feat: сезонные PvP-контракты и награды за штурм Цитадели',
            body: 'Добавляет YAML-конфигурацию контрактов и трекинг прогресса.',
            state: 'open',
            draft: true,
            author: 'ivan',
            head: 'feat/season4-contracts',
            base: 'main',
            createdAt: hoursAgoIso(7),
            updatedAt: hoursAgoIso(3),
            additions: 148,
            deletions: 12,
            changedFiles: 3,
            ciStatus: 'success',
            diff: '--- a/quests/season4_raids.yml\n+++ b/quests/season4_raids.yml\n+    bonus_xp: 1200',
            comments: []
          }
        ],
        issues: [
          {
            number: 14,
            title: 'Баланс наград за PvP-контракты для малых кланов',
            body: 'Снизить порог захвата с 3 до 2 для кланов до 5 участников.',
            state: 'open',
            author: 'dmitriy',
            labels: ['balance'],
            createdAt: hoursAgoIso(15),
            updatedAt: hoursAgoIso(10),
            linkedTaskCode: null,
            comments: []
          }
        ],
        workflows: [
          {
            id: 721,
            name: 'Kotlin Build & Test',
            branch: 'main',
            event: 'push',
            status: 'completed',
            conclusion: 'success',
            commitSha: '81d4e9a',
            actor: 'ivan',
            durationSec: 39,
            updatedAt: hoursAgoIso(4),
            logs: [
              '[00:01] Checkout laconio-rpg/rpg-quests-plugin@81d4e9a',
              '[00:31] > Task :test PASSED (14 tests)',
              '[00:39] BUILD SUCCESSFUL -> RpgQuests-1.3.0.jar'
            ]
          }
        ],
        releases: [
          {
            id: 201,
            tagName: 'v1.3.0',
            name: 'RpgQuests v1.3.0',
            body: 'Поддержка контрактов 4 сезона.',
            prerelease: false,
            draft: false,
            author: 'ivan',
            publishedAt: hoursAgoIso(30),
            assets: [{ name: 'RpgQuests-1.3.0.jar', sizeBytes: 942100 }]
          }
        ]
      },
      {
        id: 'repo-discord-bot',
        accountId: 'acc-secondary',
        owner: 'laconio-rpg',
        name: 'laconio-discord-bot',
        fullName: 'laconio-rpg/laconio-discord-bot',
        htmlUrl: 'https://github.com/laconio-rpg/laconio-discord-bot',
        description: 'Discord-бот синхронизации ролей, тикетов и мониторинга серверов Laconio',
        category: 'bot',
        language: 'TypeScript',
        private: false,
        defaultBranch: 'main',
        activeBranch: 'main',
        currentTag: 'v1.9.2',
        serverIds: ['*'],
        aiPolicy: 'read',
        allowedRoles: ['owner', 'coder'],
        allowedUserIds: [],
        deniedUserIds: [],
        pluginJar: '',
        targetServerPath: '',
        stars: 5,
        openIssuesCount: 1,
        openPrsCount: 0,
        ciStatus: 'success',
        lastPushAt: hoursAgoIso(11),
        lastSyncedAt: minutesAgoIso(19),
        branches: ['main', 'fix/webhook-retry'],
        tree: [
          { path: 'package.json', type: 'file', size: 840, sha: '404ab11' },
          { path: 'src/index.ts', type: 'file', size: 1920, sha: '505cd22' },
          { path: 'src/commands/status.ts', type: 'file', size: 1380, sha: '606ef33' }
        ],
        files: {
          'package.json': '{\n  "name": "laconio-discord-bot",\n  "version": "1.9.2",\n  "scripts": {\n    "build": "tsc",\n    "start": "node dist/index.js"\n  }\n}\n',
          'src/index.ts': 'import { Client, GatewayIntentBits } from "discord.js";\n\nconst client = new Client({ intents: [GatewayIntentBits.Guilds] });\nclient.once("ready", () => console.log("[LaconioBot] Online as", client.user?.tag));\n',
          'src/commands/status.ts': 'export async function handleStatusCommand() {\n  return "Paxmain: 78/150 (TPS 19.86) | Anarchy PvP: 124/200 (TPS 19.62)";\n}\n'
        },
        commits: [
          {
            sha: '52b09c1',
            message: 'fix(webhook): экспоненциальный retry при 429 от Discord API',
            author: 'sergey',
            branch: 'main',
            timestamp: hoursAgoIso(11),
            additions: 34,
            deletions: 9
          }
        ],
        pullRequests: [],
        issues: [
          {
            number: 19,
            title: 'Добавить команду /github-status для дежурных разработчиков',
            body: 'Показывать статус последних CI-сборок и открытых PR прямо в канале #dev-ops.',
            state: 'open',
            author: 'sergey',
            labels: ['feature', 'discord'],
            createdAt: hoursAgoIso(9),
            updatedAt: hoursAgoIso(9),
            linkedTaskCode: null,
            comments: []
          }
        ],
        workflows: [
          {
            id: 612,
            name: 'TypeScript Build & Lint',
            branch: 'main',
            event: 'push',
            status: 'completed',
            conclusion: 'success',
            commitSha: '52b09c1',
            actor: 'sergey',
            durationSec: 21,
            updatedAt: hoursAgoIso(11),
            logs: [
              '[00:01] npm ci && npm run build',
              '[00:21] Compiled with 0 errors.'
            ]
          }
        ],
        releases: [
          {
            id: 192,
            tagName: 'v1.9.2',
            name: 'Laconio Discord Bot v1.9.2',
            body: 'Улучшена устойчивость вебхуков и статус серверов.',
            prerelease: false,
            draft: false,
            author: 'sergey',
            publishedAt: hoursAgoIso(24),
            assets: []
          }
        ]
      }
    ];

    const monitoringFeed = [
      {
        id: 'feed-ci-fail-148',
        kind: 'ci',
        severity: 'error',
        unread: true,
        repoId: 'repo-paxmain-plugins',
        repoFullName: 'laconio-ops/paxmain-plugins',
        serverId: primaryServerId,
        title: 'Сбой CI: Gradle Build & ShadowJar #148',
        detail: 'BossLootTableTest > testDespawnCleanup() FAILED (NullPointerException в BossManager.java:21)',
        actor: 'ivan',
        refId: 148,
        timestamp: minutesAgoIso(11)
      },
      {
        id: 'feed-commit-e19f02a',
        kind: 'commit',
        severity: 'info',
        unread: true,
        repoId: 'repo-paxmain-plugins',
        repoFullName: 'laconio-ops/paxmain-plugins',
        serverId: primaryServerId,
        title: 'Коммит e19f02a в main',
        detail: 'fix(LaconioGuard): атомарная блокировка вывода Пресса Т2 против дюпа воронками',
        actor: 'ivan',
        refId: 'e19f02a',
        timestamp: minutesAgoIso(12)
      },
      {
        id: 'feed-pr-42',
        kind: 'pr',
        severity: 'info',
        unread: true,
        repoId: 'repo-crm-laconio',
        repoFullName: 'TheCrazyFun/crm-laconio',
        serverId: '*',
        title: 'Открыт PR #42: встроенный GitHub Hub v0.34.0',
        detail: 'feat/github-hub-v0.34 -> main (+1420 / -38, CI: passed)',
        actor: 'TheCrazyFun',
        refId: 42,
        timestamp: minutesAgoIso(14)
      },
      {
        id: 'feed-release-0331',
        kind: 'release',
        severity: 'success',
        unread: false,
        repoId: 'repo-crm-laconio',
        repoFullName: 'TheCrazyFun/crm-laconio',
        serverId: '*',
        title: 'Опубликован релиз v0.33.1',
        detail: 'Стабилизация окон модулей, бейджей и Inbox',
        actor: 'TheCrazyFun',
        refId: 'v0.33.1',
        timestamp: hoursAgoIso(1)
      },
      {
        id: 'feed-pr-18',
        kind: 'pr',
        severity: 'warn',
        unread: false,
        repoId: 'repo-paxmain-core',
        repoFullName: 'laconio-ops/paxmain-server-core',
        serverId: primaryServerId,
        title: 'PR #18 ожидает мержа: лимит узлов заводов (DEV-102)',
        detail: 'tune/chunk-tick-limits -> main (снижение лимита чанка с 28 до 24)',
        actor: 'sergey',
        refId: 18,
        timestamp: hoursAgoIso(2)
      },
      {
        id: 'feed-plugin-sync-1',
        kind: 'plugin_sync',
        severity: 'success',
        unread: false,
        repoId: 'repo-paxmain-plugins',
        repoFullName: 'laconio-ops/paxmain-plugins',
        serverId: primaryServerId,
        title: 'Плагин синхронизирован: LaconioPlugins-2.4.2-rc1.jar',
        detail: 'Доставлено на Laconio Paxmain -> C:\\Servers\\LaconioRPG\\plugins\\',
        actor: 'ivan',
        refId: 'v2.4.2-rc1',
        timestamp: hoursAgoIso(3)
      }
    ];

    const auditLog = [
      {
        id: 'aud-1',
        timestamp: minutesAgoIso(18),
        actor: 'Алексей Волков',
        roleId: 'owner',
        action: 'release.publish',
        target: 'TheCrazyFun/crm-laconio@v0.33.1',
        status: 'ok'
      },
      {
        id: 'aud-2',
        timestamp: minutesAgoIso(11),
        actor: 'Иван Морозов',
        roleId: 'coder',
        action: 'ci.run',
        target: 'laconio-ops/paxmain-plugins #148',
        status: 'failure'
      },
      {
        id: 'aud-3',
        timestamp: hoursAgoIso(3),
        actor: 'Иван Морозов',
        roleId: 'coder',
        action: 'plugin.sync',
        target: 'laconio-ops/paxmain-plugins -> ' + primaryServerId,
        status: 'ok'
      }
    ];

    return {
      schemaVersion: SCHEMA_VERSION,
      activeAccountId: 'all',
      selectedRepoId: 'repo-crm-laconio',
      selectedFilePath: 'index.html',
      pollingIntervalSec: 60,
      lastMonitoringSyncAt: minutesAgoIso(4),
      monitoringSyncing: false,
      accounts: accounts,
      repos: repos,
      monitoringFeed: monitoringFeed,
      auditLog: auditLog
    };
  }

  // =========================================================================
  // State Persistence & Subscription
  // =========================================================================

  function normalizeState(raw, ctx) {
    const seed = createSeedState(ctx);
    if (!raw || typeof raw !== 'object') return seed;

    const accounts = Array.isArray(raw.accounts) && raw.accounts.length > 0
      ? raw.accounts.map(function (a) {
          return Object.assign({
            id: uid('acc'),
            handle: 'unknown',
            displayName: a.handle || 'GitHub Account',
            label: '',
            mode: a.token ? 'live' : 'demo',
            token: '',
            avatarUrl: '',
            avatarColor: '#5f55ee',
            serverIds: ['*'],
            aiPolicy: 'read',
            allowedRoles: ['owner', 'coder'],
            allowedUserIds: [],
            deniedUserIds: [],
            status: a.token ? 'connected' : 'demo',
            scopes: [],
            rateLimitRemaining: null,
            rateLimitTotal: 5000,
            lastCheckedAt: null,
            lastSyncedAt: null,
            lastError: ''
          }, a);
        })
      : seed.accounts;

    const repos = Array.isArray(raw.repos)
      ? raw.repos.map(function (r) {
          const parsed = parseOwnerRepo(r.fullName);
          return Object.assign({
            id: uid('repo'),
            accountId: accounts[0] ? accounts[0].id : 'acc-main',
            owner: (parsed && parsed.owner) || r.owner || 'owner',
            name: (parsed && parsed.repo) || r.name || 'repo',
            fullName: r.fullName || ((r.owner || 'owner') + '/' + (r.name || 'repo')),
            htmlUrl: r.htmlUrl || ('https://github.com/' + (r.fullName || '')),
            description: '',
            category: r.category || inferRepoCategory(r.name, r.language),
            language: 'Code',
            private: false,
            defaultBranch: 'main',
            activeBranch: r.defaultBranch || 'main',
            currentTag: '',
            serverIds: ['*'],
            aiPolicy: null,
            allowedRoles: null,
            allowedUserIds: [],
            deniedUserIds: [],
            pluginJar: '',
            targetServerPath: '',
            stars: 0,
            openIssuesCount: Array.isArray(r.issues) ? r.issues.filter(function (i) { return i.state === 'open'; }).length : 0,
            openPrsCount: Array.isArray(r.pullRequests) ? r.pullRequests.filter(function (p) { return p.state === 'open'; }).length : 0,
            ciStatus: 'unknown',
            lastPushAt: nowIso(),
            lastSyncedAt: null,
            branches: ['main'],
            tree: [],
            files: {},
            commits: [],
            pullRequests: [],
            issues: [],
            workflows: [],
            releases: []
          }, r);
        })
      : seed.repos;

    const activeAccountId = raw.activeAccountId === 'all'
      ? 'all'
      : (accounts.some(function (a) { return a.id === raw.activeAccountId; })
        ? raw.activeAccountId
        : 'all');

    const selectedRepoId = repos.some(function (r) { return r.id === raw.selectedRepoId; })
      ? raw.selectedRepoId
      : (repos[0] ? repos[0].id : null);

    return {
      schemaVersion: SCHEMA_VERSION,
      activeAccountId: activeAccountId,
      selectedRepoId: selectedRepoId,
      selectedFilePath: raw.selectedFilePath || '',
      pollingIntervalSec: POLLING_OPTIONS.includes(Number(raw.pollingIntervalSec)) ? Number(raw.pollingIntervalSec) : 60,
      lastMonitoringSyncAt: raw.lastMonitoringSyncAt || nowIso(),
      monitoringSyncing: false,
      accounts: accounts,
      repos: repos,
      monitoringFeed: Array.isArray(raw.monitoringFeed) ? raw.monitoringFeed : seed.monitoringFeed,
      auditLog: Array.isArray(raw.auditLog) ? raw.auditLog : seed.auditLog
    };
  }

  function ensureState(ctx) {
    if (_state) return _state;
    const saved = safeStorageGet(STORAGE_KEY);
    if (saved) {
      try {
        _state = normalizeState(JSON.parse(saved), ctx);
      } catch (_) {
        _state = createSeedState(ctx);
      }
    } else {
      _state = createSeedState(ctx);
      saveState();
    }
    return _state;
  }

  function saveState() {
    if (!_state) return;
    try {
      safeStorageSet(STORAGE_KEY, JSON.stringify(_state));
    } catch (_) {}
  }

  function sanitizeAccount(acc) {
    if (!acc) return null;
    const copy = clone(acc);
    copy.hasToken = Boolean(acc.token && String(acc.token).trim());
    copy.tokenMasked = maskToken(acc.token);
    copy.token = ''; // Never expose raw token outside internal REST client
    return copy;
  }

  function sanitizeState(st) {
    const s = st || ensureState();
    return {
      schemaVersion: s.schemaVersion,
      activeAccountId: s.activeAccountId,
      selectedRepoId: s.selectedRepoId,
      selectedFilePath: s.selectedFilePath,
      pollingIntervalSec: s.pollingIntervalSec,
      lastMonitoringSyncAt: s.lastMonitoringSyncAt,
      monitoringSyncing: Boolean(s.monitoringSyncing),
      accounts: (s.accounts || []).map(sanitizeAccount),
      repos: clone(s.repos || []),
      monitoringFeed: clone(s.monitoringFeed || []),
      auditLog: clone(s.auditLog || [])
    };
  }

  function emitChange(reason) {
    saveState();
    const snapshot = sanitizeState(_state);
    _listeners.forEach(function (fn) {
      try {
        fn(snapshot, reason || 'update');
      } catch (_) {}
    });
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return function () {};
    _listeners.add(fn);
    return function unsubscribe() {
      _listeners.delete(fn);
    };
  }

  function appendAudit(ctx, action, target, status, actorOverride) {
    const st = ensureState(ctx);
    const actor = getActorInfo(ctx);
    st.auditLog.unshift({
      id: uid('aud'),
      timestamp: nowIso(),
      actor: actorOverride || actor.name,
      userId: actor.userId,
      roleId: actor.roleId,
      action: action,
      target: String(target || ''),
      status: status || 'ok'
    });
    if (st.auditLog.length > MAX_AUDIT_ENTRIES) {
      st.auditLog.length = MAX_AUDIT_ENTRIES;
    }
  }

  function pushFeedEvent(evt) {
    const st = ensureState();
    const item = Object.assign({
      id: uid('feed'),
      kind: 'commit',
      severity: 'info',
      unread: true,
      repoId: null,
      repoFullName: '',
      serverId: '*',
      title: '',
      detail: '',
      actor: '',
      refId: null,
      timestamp: nowIso()
    }, evt || {});
    st.monitoringFeed.unshift(item);
    if (st.monitoringFeed.length > MAX_FEED_ENTRIES) {
      st.monitoringFeed.length = MAX_FEED_ENTRIES;
    }
    return item;
  }

  function findRawAccount(accountId) {
    const st = ensureState();
    return (st.accounts || []).find(function (a) { return a.id === accountId; }) || null;
  }

  function findRawRepo(repoId) {
    const st = ensureState();
    return (st.repos || []).find(function (r) {
      return r.id === repoId || (r.fullName && r.fullName.toLowerCase() === String(repoId || '').toLowerCase());
    }) || null;
  }

  // =========================================================================
  // Granular RBAC & Access Policy Engine
  // =========================================================================

  function checkPermSafe(ctx, roleId, permId) {
    const c = resolveCtx(ctx);
    if (roleId === 'owner') return true;
    const roles = Array.isArray(c.roles) ? c.roles : [];
    const roleObj = roles.find(function (r) { return r && r.id === roleId; }) || null;
    if (roleObj && (roleObj.isOwner || (roleObj.perms && roleObj.perms.admin))) {
      return true;
    }
    if (typeof c.hasRolePerm === 'function') {
      try {
        if (c.hasRolePerm(roleId, 'admin')) return true;
        if (roleObj && roleObj.perms && Object.prototype.hasOwnProperty.call(roleObj.perms, permId)) {
          return Boolean(c.hasRolePerm(roleId, permId));
        }
        if (!roleObj) {
          return Boolean(c.hasRolePerm(roleId, permId));
        }
      } catch (_) {}
    }
    const defaults = DEFAULT_ROLE_PERMS[roleId];
    if (defaults && Object.prototype.hasOwnProperty.call(defaults, permId)) {
      return Boolean(defaults[permId]);
    }
    return false;
  }

  function getPermissions(ctx) {
    const c = resolveCtx(ctx);
    const actor = getActorInfo(c);
    const roleId = actor.roleId;
    const isOwner = roleId === 'owner';
    const isAdmin = isOwner || checkPermSafe(c, roleId, 'admin');
    const canAccess = isAdmin || checkPermSafe(c, roleId, 'githubAccess');
    const canWrite = isAdmin || (canAccess && checkPermSafe(c, roleId, 'githubWrite'));
    const canDeploy = isAdmin || (canAccess && checkPermSafe(c, roleId, 'githubDeploy'));
    const canManageAccounts = isAdmin || (canAccess && checkPermSafe(c, roleId, 'githubManageAccounts'));
    const canUseAiBridge = isAdmin || (canAccess && checkPermSafe(c, roleId, 'githubAiBridge'));
    const canApproveAi = isAdmin || checkPermSafe(c, roleId, 'approveAiTasks');

    return {
      roleId: roleId,
      userId: actor.userId,
      isOwner: isOwner,
      isAdmin: isAdmin,
      canAccess: canAccess,
      canWrite: canWrite,
      canDeploy: canDeploy,
      canManageAccounts: canManageAccounts,
      canUseAiBridge: canUseAiBridge,
      canApproveAi: canApproveAi,
      githubAccess: canAccess,
      githubWrite: canWrite,
      githubDeploy: canDeploy,
      githubManageAccounts: canManageAccounts,
      githubAiBridge: canUseAiBridge
    };
  }

  function matchesServerBinding(entityServerIds, targetServerId) {
    if (!targetServerId || targetServerId === 'all' || targetServerId === '*') return true;
    if (!Array.isArray(entityServerIds) || entityServerIds.length === 0) return true;
    if (entityServerIds.includes('*') || entityServerIds.includes('all')) return true;
    return entityServerIds.includes(targetServerId);
  }

  function checkLevelRolePerm(perms, level) {
    if (perms.isOwner || perms.isAdmin) return true;
    const lvl = level || 'read';
    if (lvl === 'read') return perms.canAccess;
    if (lvl === 'write') return perms.canAccess && perms.canWrite;
    if (lvl === 'deploy') return perms.canAccess && perms.canDeploy;
    if (lvl === 'manage') return perms.canAccess && perms.canManageAccounts;
    return perms.canAccess;
  }

  function canAccessAccount(accountOrId, ctx, level) {
    const acc = typeof accountOrId === 'string' ? findRawAccount(accountOrId) : accountOrId;
    if (!acc) return false;
    const c = resolveCtx(ctx);
    const perms = getPermissions(c);
    if (perms.isOwner || perms.isAdmin) return true;
    if (!checkLevelRolePerm(perms, level || 'read')) return false;

    const userId = perms.userId;
    if (Array.isArray(acc.deniedUserIds) && userId && acc.deniedUserIds.includes(userId)) {
      return false;
    }
    const explicitlyAllowed = Array.isArray(acc.allowedUserIds) && userId && acc.allowedUserIds.includes(userId);
    if (!explicitlyAllowed && Array.isArray(acc.allowedRoles) && acc.allowedRoles.length > 0) {
      if (!acc.allowedRoles.includes(perms.roleId)) {
        return false;
      }
    }
    if (c.enforceServerScope && c.activeServerId) {
      if (!matchesServerBinding(acc.serverIds, c.activeServerId)) return false;
    }
    return true;
  }

  function canAccessRepo(repoOrId, ctx, level) {
    const repo = typeof repoOrId === 'string' ? findRawRepo(repoOrId) : repoOrId;
    if (!repo) return false;
    const c = resolveCtx(ctx);
    const perms = getPermissions(c);
    if (perms.isOwner || perms.isAdmin) return true;
    if (!checkLevelRolePerm(perms, level || 'read')) return false;

    const userId = perms.userId;
    if (Array.isArray(repo.deniedUserIds) && userId && repo.deniedUserIds.includes(userId)) {
      return false;
    }
    const explicitlyAllowedOnRepo = Array.isArray(repo.allowedUserIds) && userId && repo.allowedUserIds.includes(userId);
    const parentAcc = findRawAccount(repo.accountId);

    if (!explicitlyAllowedOnRepo) {
      if (parentAcc && !canAccessAccount(parentAcc, c, 'read')) {
        return false;
      }
      const rolesPolicy = Array.isArray(repo.allowedRoles) && repo.allowedRoles.length > 0
        ? repo.allowedRoles
        : (parentAcc && Array.isArray(parentAcc.allowedRoles) ? parentAcc.allowedRoles : []);
      if (rolesPolicy.length > 0 && !rolesPolicy.includes(perms.roleId)) {
        return false;
      }
    }

    if (c.enforceServerScope && c.activeServerId) {
      const bindings = Array.isArray(repo.serverIds) && repo.serverIds.length > 0
        ? repo.serverIds
        : (parentAcc ? parentAcc.serverIds : ['*']);
      if (!matchesServerBinding(bindings, c.activeServerId)) return false;
    }
    return true;
  }

  function getEffectiveAiPolicy(repo, account) {
    const acc = account || (repo ? findRawAccount(repo.accountId) : null);
    if (repo && repo.aiPolicy) return repo.aiPolicy;
    if (acc && acc.aiPolicy) return acc.aiPolicy;
    return 'read';
  }

  function getVisibleAccounts(ctx, opts) {
    const st = ensureState(ctx);
    const c = resolveCtx(ctx);
    const filter = opts || {};
    return (st.accounts || [])
      .filter(function (acc) {
        if (!canAccessAccount(acc, c, 'read')) return false;
        if (filter.serverId && filter.serverId !== 'all' && filter.serverId !== '*') {
          if (!matchesServerBinding(acc.serverIds, filter.serverId)) return false;
        }
        return true;
      })
      .map(sanitizeAccount);
  }

  function getVisibleRepos(ctx, opts) {
    const st = ensureState(ctx);
    const c = resolveCtx(ctx);
    const filter = opts || {};
    const q = String(filter.search || '').trim().toLowerCase();
    return (st.repos || [])
      .filter(function (repo) {
        if (!canAccessRepo(repo, c, 'read')) return false;
        if (filter.accountId && filter.accountId !== 'all' && repo.accountId !== filter.accountId) {
          return false;
        }
        if (filter.category && filter.category !== 'all' && repo.category !== filter.category) {
          return false;
        }
        if (filter.serverId && filter.serverId !== 'all' && filter.serverId !== '*') {
          const parentAcc = findRawAccount(repo.accountId);
          const bindings = Array.isArray(repo.serverIds) && repo.serverIds.length > 0
            ? repo.serverIds
            : (parentAcc ? parentAcc.serverIds : ['*']);
          if (!matchesServerBinding(bindings, filter.serverId)) return false;
        }
        if (q) {
          const hay = (repo.fullName + ' ' + (repo.description || '') + ' ' + (repo.language || '') + ' ' + (repo.category || '')).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map(clone);
  }

  // =========================================================================
  // Real GitHub REST API v3 Client
  // =========================================================================

  function isAccountLive(acc) {
    return Boolean(acc && acc.mode === 'live' && acc.token && String(acc.token).trim().length > 0 && typeof fetch === 'function');
  }

  async function githubFetch(account, endpointPath, options) {
    const opts = options || {};
    const url = endpointPath.startsWith('http') ? endpointPath : (GITHUB_API_BASE + endpointPath);
    const headers = Object.assign({
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    }, opts.headers || {});

    if (account && account.token) {
      headers['Authorization'] = 'Bearer ' + String(account.token).trim();
    }
    if (opts.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(url, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body ? (typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body)) : undefined
    });

    const scopesHeader = res.headers.get('X-OAuth-Scopes');
    const rateRem = res.headers.get('X-RateLimit-Remaining');
    const rateLim = res.headers.get('X-RateLimit-Limit');

    if (account) {
      if (scopesHeader !== null) {
        account.scopes = scopesHeader.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      }
      if (rateRem !== null && !isNaN(Number(rateRem))) {
        account.rateLimitRemaining = Number(rateRem);
      }
      if (rateLim !== null && !isNaN(Number(rateLim))) {
        account.rateLimitTotal = Number(rateLim);
      }
    }

    let data = null;
    const text = await res.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch (_) {
        data = { raw: text };
      }
    }

    if (!res.ok) {
      const msg = (data && data.message) ? data.message : ('GitHub HTTP ' + res.status);
      const err = new Error(msg);
      err.status = res.status;
      err.data = data;
      throw err;
    }

    return {
      status: res.status,
      data: data,
      scopes: account ? account.scopes : [],
      rateLimitRemaining: account ? account.rateLimitRemaining : null,
      rateLimitTotal: account ? account.rateLimitTotal : null
    };
  }

  // =========================================================================
  // Account Management CRUD + Live Test & Repo Sync
  // =========================================================================

  function addAccount(payload, ctx) {
    const c = resolveCtx(ctx);
    const perms = getPermissions(c);
    if (!perms.canManageAccounts) {
      return { ok: false, error: 'Недостаточно прав для добавления GitHub-аккаунта (требуется githubManageAccounts).' };
    }
    const p = payload || {};
    const handle = String(p.handle || '').replace(/^@+/, '').trim();
    if (!handle) {
      return { ok: false, error: 'Укажите GitHub handle (логин или организацию).' };
    }
    const st = ensureState(c);
    const rawToken = String(p.token || '').trim();
    const mode = p.mode === 'live' && rawToken ? 'live' : (p.mode === 'demo' ? 'demo' : (rawToken ? 'live' : 'demo'));
    const acc = {
      id: uid('acc'),
      handle: handle,
      displayName: String(p.displayName || handle).trim(),
      label: String(p.label || ('Аккаунт · @' + handle)).trim(),
      mode: mode,
      token: rawToken,
      avatarUrl: String(p.avatarUrl || ''),
      avatarColor: p.avatarColor || '#6366f1',
      serverIds: Array.isArray(p.serverIds) && p.serverIds.length ? p.serverIds.slice() : ['*'],
      aiPolicy: AI_POLICIES.some(function (x) { return x.id === p.aiPolicy; }) ? p.aiPolicy : 'pr_approval',
      allowedRoles: Array.isArray(p.allowedRoles) && p.allowedRoles.length ? p.allowedRoles.slice() : ['owner', 'coder'],
      allowedUserIds: Array.isArray(p.allowedUserIds) ? p.allowedUserIds.slice() : [],
      deniedUserIds: Array.isArray(p.deniedUserIds) ? p.deniedUserIds.slice() : [],
      status: mode === 'live' ? 'connected' : 'demo',
      scopes: mode === 'live' ? [] : ['repo', 'workflow'],
      rateLimitRemaining: mode === 'live' ? null : 5000,
      rateLimitTotal: 5000,
      lastCheckedAt: nowIso(),
      lastSyncedAt: null,
      lastError: ''
    };
    st.accounts.push(acc);
    if (!st.activeAccountId) st.activeAccountId = acc.id;

    appendAudit(c, 'account.add', '@' + acc.handle + ' (' + acc.mode + ')', 'ok');
    notifyHostConsole(c, resolveTargetServerId(acc.serverIds, c), 'GitHub', 'GIT', 'Подключён GitHub-аккаунт @' + acc.handle + ' [' + acc.mode.toUpperCase() + ']');
    emitChange('account.add');
    return { ok: true, account: sanitizeAccount(acc) };
  }

  function updateAccount(accountId, patch, ctx) {
    const c = resolveCtx(ctx);
    const perms = getPermissions(c);
    if (!perms.canManageAccounts) {
      return { ok: false, error: 'Недостаточно прав для изменения GitHub-аккаунта.' };
    }
    const acc = findRawAccount(accountId);
    if (!acc) return { ok: false, error: 'Аккаунт не найден.' };
    const p = patch || {};

    if (typeof p.handle === 'string' && p.handle.trim()) {
      acc.handle = p.handle.replace(/^@+/, '').trim();
    }
    if (typeof p.displayName === 'string') acc.displayName = p.displayName.trim() || acc.handle;
    if (typeof p.label === 'string') acc.label = p.label.trim();
    if (typeof p.token === 'string') {
      const trimmed = p.token.trim();
      if (trimmed === '') {
        acc.token = '';
      } else if (!trimmed.includes('••••')) {
        acc.token = trimmed;
      }
    }
    if (p.mode === 'live' || p.mode === 'demo') {
      acc.mode = (p.mode === 'live' && acc.token) ? 'live' : 'demo';
      acc.status = acc.mode === 'live' ? 'connected' : 'demo';
    }
    if (Array.isArray(p.serverIds)) {
      acc.serverIds = p.serverIds.length ? p.serverIds.slice() : ['*'];
    }
    if (p.aiPolicy && AI_POLICIES.some(function (x) { return x.id === p.aiPolicy; })) {
      acc.aiPolicy = p.aiPolicy;
    }
    if (Array.isArray(p.allowedRoles)) acc.allowedRoles = p.allowedRoles.slice();
    if (Array.isArray(p.allowedUserIds)) acc.allowedUserIds = p.allowedUserIds.slice();
    if (Array.isArray(p.deniedUserIds)) acc.deniedUserIds = p.deniedUserIds.slice();
    if (typeof p.avatarColor === 'string') acc.avatarColor = p.avatarColor;

    appendAudit(c, 'account.update', '@' + acc.handle, 'ok');
    emitChange('account.update');
    return { ok: true, account: sanitizeAccount(acc) };
  }

  function removeAccount(accountId, ctx) {
    const c = resolveCtx(ctx);
    const perms = getPermissions(c);
    if (!perms.canManageAccounts) {
      return { ok: false, error: 'Недостаточно прав для удаления GitHub-аккаунта.' };
    }
    const st = ensureState(c);
    const idx = st.accounts.findIndex(function (a) { return a.id === accountId; });
    if (idx === -1) return { ok: false, error: 'Аккаунт не найден.' };

    const removed = st.accounts.splice(idx, 1)[0];
    const removedRepoIds = new Set(
      st.repos.filter(function (r) { return r.accountId === accountId; }).map(function (r) { return r.id; })
    );
    st.repos = st.repos.filter(function (r) { return r.accountId !== accountId; });
    st.monitoringFeed = st.monitoringFeed.filter(function (f) { return !removedRepoIds.has(f.repoId); });

    if (st.activeAccountId === accountId) {
      st.activeAccountId = st.accounts[0] ? st.accounts[0].id : null;
    }
    if (removedRepoIds.has(st.selectedRepoId)) {
      st.selectedRepoId = st.repos[0] ? st.repos[0].id : null;
    }

    appendAudit(c, 'account.remove', '@' + removed.handle, 'ok');
    notifyHostBadges(c);
    emitChange('account.remove');
    return { ok: true, removedId: accountId };
  }

  function setActiveAccount(accountId, ctx) {
    const c = resolveCtx(ctx);
    const st = ensureState(c);
    if (accountId === 'all' || accountId === null) {
      st.activeAccountId = 'all';
      emitChange('account.select');
      return { ok: true, activeAccountId: 'all' };
    }
    const acc = findRawAccount(accountId);
    if (!acc) return { ok: false, error: 'Аккаунт не найден.' };
    if (!canAccessAccount(acc, c, 'read')) {
      return { ok: false, error: 'Нет доступа к выбранному аккаунту.' };
    }
    st.activeAccountId = acc.id;
    const firstRepo = st.repos.find(function (r) { return r.accountId === acc.id && canAccessRepo(r, c, 'read'); });
    if (firstRepo) {
      st.selectedRepoId = firstRepo.id;
    }
    emitChange('account.select');
    return { ok: true, activeAccountId: acc.id, account: sanitizeAccount(acc) };
  }

  async function testAccountConnection(accountId, ctx) {
    const c = resolveCtx(ctx);
    const acc = findRawAccount(accountId);
    if (!acc) return { ok: false, error: 'Аккаунт не найден.' };
    if (!canAccessAccount(acc, c, 'read')) {
      return { ok: false, error: 'Нет доступа к аккаунту.' };
    }

    if (!isAccountLive(acc)) {
      acc.status = 'demo';
      acc.lastCheckedAt = nowIso();
      acc.lastError = '';
      appendAudit(c, 'account.test', '@' + acc.handle + ' (demo)', 'ok');
      emitChange('account.test');
      return {
        ok: true,
        mode: 'demo',
        login: acc.handle,
        scopes: acc.scopes,
        rateLimitRemaining: acc.rateLimitRemaining,
        message: 'Песочница Demo активна. Добавьте PAT-токен и выберите Live API для реального подключения.',
        account: sanitizeAccount(acc)
      };
    }

    acc.status = 'syncing';
    emitChange('account.testing');
    try {
      const resp = await githubFetch(acc, '/user');
      const user = resp.data || {};
      acc.handle = user.login || acc.handle;
      acc.displayName = user.name || user.login || acc.displayName;
      acc.avatarUrl = user.avatar_url || acc.avatarUrl;
      acc.status = 'connected';
      acc.lastCheckedAt = nowIso();
      acc.lastError = '';
      appendAudit(c, 'account.test', '@' + acc.handle + ' (live)', 'ok');
      emitChange('account.test');
      return {
        ok: true,
        mode: 'live',
        login: acc.handle,
        name: acc.displayName,
        avatarUrl: acc.avatarUrl,
        scopes: acc.scopes,
        rateLimitRemaining: acc.rateLimitRemaining,
        rateLimitTotal: acc.rateLimitTotal,
        message: 'Подключено к GitHub API (@' + acc.handle + ', лимит ' + (acc.rateLimitRemaining != null ? acc.rateLimitRemaining : '?') + '/' + (acc.rateLimitTotal || 5000) + ').',
        account: sanitizeAccount(acc)
      };
    } catch (err) {
      acc.status = 'error';
      acc.lastCheckedAt = nowIso();
      acc.lastError = err && err.message ? err.message : 'Ошибка подключения к GitHub API';
      appendAudit(c, 'account.test', '@' + acc.handle, 'error');
      emitChange('account.test');
      return {
        ok: false,
        mode: 'live',
        error: acc.lastError,
        status: err && err.status,
        account: sanitizeAccount(acc)
      };
    }
  }

  async function syncAccountRepos(accountId, ctx) {
    const c = resolveCtx(ctx);
    const acc = findRawAccount(accountId);
    if (!acc) return { ok: false, error: 'Аккаунт не найден.' };
    if (!canAccessAccount(acc, c, 'read')) {
      return { ok: false, error: 'Нет доступа к аккаунту.' };
    }
    const st = ensureState(c);

    if (!isAccountLive(acc)) {
      acc.lastSyncedAt = nowIso();
      const localRepos = st.repos.filter(function (r) { return r.accountId === acc.id; });
      appendAudit(c, 'account.sync_repos', '@' + acc.handle + ' (demo)', 'ok');
      emitChange('account.sync_repos');
      return {
        ok: true,
        mode: 'demo',
        count: localRepos.length,
        repos: clone(localRepos),
        message: 'Demo-репозитории актуальны (' + localRepos.length + ').'
      };
    }

    acc.status = 'syncing';
    emitChange('account.syncing');
    try {
      const resp = await githubFetch(acc, '/user/repos?per_page=50&sort=updated&affiliation=owner,collaborator,organization_member');
      const remoteList = Array.isArray(resp.data) ? resp.data : [];
      let addedCount = 0;
      let updatedCount = 0;

      remoteList.forEach(function (rm) {
        if (!rm || !rm.full_name) return;
        const existing = st.repos.find(function (r) {
          return r.fullName && r.fullName.toLowerCase() === rm.full_name.toLowerCase();
        });
        if (existing) {
          existing.owner = (rm.owner && rm.owner.login) || existing.owner;
          existing.name = rm.name || existing.name;
          existing.fullName = rm.full_name;
          existing.htmlUrl = rm.html_url || existing.htmlUrl;
          existing.description = rm.description || existing.description || '';
          existing.language = rm.language || existing.language || 'Code';
          existing.private = Boolean(rm.private);
          existing.defaultBranch = rm.default_branch || existing.defaultBranch || 'main';
          existing.stars = typeof rm.stargazers_count === 'number' ? rm.stargazers_count : existing.stars;
          existing.openIssuesCount = typeof rm.open_issues_count === 'number' ? rm.open_issues_count : existing.openIssuesCount;
          existing.lastPushAt = rm.pushed_at || existing.lastPushAt;
          existing.lastSyncedAt = nowIso();
          updatedCount++;
        } else {
          st.repos.push({
            id: 'repo-' + rm.id,
            accountId: acc.id,
            owner: (rm.owner && rm.owner.login) || acc.handle,
            name: rm.name,
            fullName: rm.full_name,
            htmlUrl: rm.html_url || ('https://github.com/' + rm.full_name),
            description: rm.description || '',
            category: inferRepoCategory(rm.name, rm.language),
            language: rm.language || 'Code',
            private: Boolean(rm.private),
            defaultBranch: rm.default_branch || 'main',
            activeBranch: rm.default_branch || 'main',
            currentTag: '',
            serverIds: acc.serverIds.slice(),
            aiPolicy: null,
            allowedRoles: null,
            allowedUserIds: [],
            deniedUserIds: [],
            pluginJar: '',
            targetServerPath: '',
            stars: rm.stargazers_count || 0,
            openIssuesCount: rm.open_issues_count || 0,
            openPrsCount: 0,
            ciStatus: 'unknown',
            lastPushAt: rm.pushed_at || nowIso(),
            lastSyncedAt: nowIso(),
            branches: [rm.default_branch || 'main'],
            tree: [],
            files: {},
            commits: [],
            pullRequests: [],
            issues: [],
            workflows: [],
            releases: []
          });
          addedCount++;
        }
      });

      acc.status = 'connected';
      acc.lastSyncedAt = nowIso();
      acc.lastError = '';
      appendAudit(c, 'account.sync_repos', '@' + acc.handle + ' (+' + addedCount + '/~' + updatedCount + ')', 'ok');
      notifyHostConsole(c, resolveTargetServerId(acc.serverIds, c), 'GitHub', 'GIT', 'Синхронизировано репозиториев @' + acc.handle + ': новых ' + addedCount + ', обновлено ' + updatedCount);
      emitChange('account.sync_repos');
      return {
        ok: true,
        mode: 'live',
        added: addedCount,
        updated: updatedCount,
        total: remoteList.length,
        repos: clone(st.repos.filter(function (r) { return r.accountId === acc.id; }))
      };
    } catch (err) {
      acc.status = 'error';
      acc.lastError = err && err.message ? err.message : 'Ошибка синхронизации репозиториев';
      appendAudit(c, 'account.sync_repos', '@' + acc.handle, 'error');
      emitChange('account.sync_repos');
      return {
        ok: false,
        mode: 'live',
        fallback: true,
        error: acc.lastError
      };
    }
  }

  // =========================================================================
  // Repository CRUD & Access Policy
  // =========================================================================

  function addRepo(payload, ctx) {
    const c = resolveCtx(ctx);
    const perms = getPermissions(c);
    if (!perms.canManageAccounts && !perms.canWrite) {
      return { ok: false, error: 'Недостаточно прав для добавления репозитория.' };
    }
    const st = ensureState(c);
    const p = payload || {};
    const accountId = p.accountId || (st.activeAccountId && st.activeAccountId !== 'all' ? st.activeAccountId : (st.accounts[0] && st.accounts[0].id));
    const acc = findRawAccount(accountId);
    if (!acc) return { ok: false, error: 'Не выбран GitHub-аккаунт.' };

    let fullName = String(p.fullName || '').trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/^\/+|\/+$/g, '');
    if (!fullName && p.name) {
      fullName = (p.owner || acc.handle) + '/' + p.name.trim();
    }
    const parsed = parseOwnerRepo(fullName);
    if (!parsed) {
      return { ok: false, error: 'Укажите репозиторий в формате owner/repo.' };
    }
    const duplicate = st.repos.find(function (r) { return r.fullName.toLowerCase() === (parsed.owner + '/' + parsed.repo).toLowerCase(); });
    if (duplicate) {
      return { ok: false, error: 'Репозиторий ' + duplicate.fullName + ' уже подключён.' };
    }

    const defaultBranch = String(p.defaultBranch || 'main').trim();
    const category = p.category || inferRepoCategory(parsed.repo, p.language);
    const newRepo = {
      id: uid('repo'),
      accountId: acc.id,
      owner: parsed.owner,
      name: parsed.repo,
      fullName: parsed.owner + '/' + parsed.repo,
      htmlUrl: 'https://github.com/' + parsed.owner + '/' + parsed.repo,
      description: String(p.description || '').trim(),
      category: category,
      language: String(p.language || (category === 'plugin' ? 'Java' : 'JavaScript')),
      private: Boolean(p.private),
      defaultBranch: defaultBranch,
      activeBranch: defaultBranch,
      currentTag: String(p.currentTag || 'v0.1.0'),
      serverIds: Array.isArray(p.serverIds) && p.serverIds.length ? p.serverIds.slice() : acc.serverIds.slice(),
      aiPolicy: p.aiPolicy || null,
      allowedRoles: Array.isArray(p.allowedRoles) ? p.allowedRoles.slice() : null,
      allowedUserIds: Array.isArray(p.allowedUserIds) ? p.allowedUserIds.slice() : [],
      deniedUserIds: Array.isArray(p.deniedUserIds) ? p.deniedUserIds.slice() : [],
      pluginJar: String(p.pluginJar || (category === 'plugin' ? (parsed.repo + '-1.0.0.jar') : '')),
      targetServerPath: String(p.targetServerPath || (category === 'plugin' ? 'C:\\Servers\\LaconioRPG\\plugins\\' : '')),
      stars: 0,
      openIssuesCount: 0,
      openPrsCount: 0,
      ciStatus: 'unknown',
      lastPushAt: nowIso(),
      lastSyncedAt: nowIso(),
      branches: [defaultBranch],
      tree: [
        { path: 'README.md', type: 'file', size: 128, sha: randomHex(7) }
      ],
      files: {
        'README.md': '# ' + parsed.owner + '/' + parsed.repo + '\n\nПодключено к Hub Laconio GitHub Hub.\n'
      },
      commits: [
        {
          sha: randomHex(7),
          message: 'chore: подключён репозиторий в Hub Laconio',
          author: getActorInfo(c).username,
          branch: defaultBranch,
          timestamp: nowIso(),
          additions: 3,
          deletions: 0
        }
      ],
      pullRequests: [],
      issues: [],
      workflows: [],
      releases: []
    };

    st.repos.unshift(newRepo);
    st.selectedRepoId = newRepo.id;
    appendAudit(c, 'repo.add', newRepo.fullName, 'ok');
    pushFeedEvent({
      kind: 'commit',
      severity: 'info',
      repoId: newRepo.id,
      repoFullName: newRepo.fullName,
      serverId: resolveTargetServerId(newRepo.serverIds, c),
      title: 'Подключён репозиторий ' + newRepo.fullName,
      detail: 'Категория: ' + category + ', ветка: ' + defaultBranch,
      actor: getActorInfo(c).username
    });
    notifyHostConsole(c, resolveTargetServerId(newRepo.serverIds, c), 'GitHub', 'GIT', 'Подключён репозиторий ' + newRepo.fullName);
    emitChange('repo.add');
    return { ok: true, repo: clone(newRepo) };
  }

  function updateRepoAccess(repoId, patch, ctx) {
    const c = resolveCtx(ctx);
    const perms = getPermissions(c);
    if (!perms.canManageAccounts) {
      return { ok: false, error: 'Недостаточно прав для изменения политики доступа репозитория.' };
    }
    const repo = findRawRepo(repoId);
    if (!repo) return { ok: false, error: 'Репозиторий не найден.' };
    const p = patch || {};

    if (Array.isArray(p.allowedRoles)) repo.allowedRoles = p.allowedRoles.slice();
    if (p.allowedRoles === null) repo.allowedRoles = null;
    if (Array.isArray(p.allowedUserIds)) repo.allowedUserIds = p.allowedUserIds.slice();
    if (Array.isArray(p.deniedUserIds)) repo.deniedUserIds = p.deniedUserIds.slice();
    if (Array.isArray(p.serverIds)) repo.serverIds = p.serverIds.length ? p.serverIds.slice() : ['*'];
    if (p.aiPolicy === null || AI_POLICIES.some(function (x) { return x.id === p.aiPolicy; })) {
      repo.aiPolicy = p.aiPolicy;
    }
    if (typeof p.category === 'string') repo.category = p.category;
    if (typeof p.pluginJar === 'string') repo.pluginJar = p.pluginJar;
    if (typeof p.targetServerPath === 'string') repo.targetServerPath = p.targetServerPath;
    if (typeof p.description === 'string') repo.description = p.description;

    appendAudit(c, 'repo.access_update', repo.fullName, 'ok');
    emitChange('repo.access_update');
    return { ok: true, repo: clone(repo) };
  }

  function removeRepo(repoId, ctx) {
    const c = resolveCtx(ctx);
    const perms = getPermissions(c);
    if (!perms.canManageAccounts) {
      return { ok: false, error: 'Недостаточно прав для удаления репозитория из Hub Laconio.' };
    }
    const st = ensureState(c);
    const idx = st.repos.findIndex(function (r) { return r.id === repoId; });
    if (idx === -1) return { ok: false, error: 'Репозиторий не найден.' };

    const removed = st.repos.splice(idx, 1)[0];
    st.monitoringFeed = st.monitoringFeed.filter(function (f) { return f.repoId !== repoId; });
    if (st.selectedRepoId === repoId) {
      st.selectedRepoId = st.repos[0] ? st.repos[0].id : null;
    }
    appendAudit(c, 'repo.remove', removed.fullName, 'ok');
    notifyHostBadges(c);
    emitChange('repo.remove');
    return { ok: true, removedId: repoId };
  }

  // =========================================================================
  // Repository Operations: Details, Files, Commits, Branches, PRs, Issues, CI
  // =========================================================================

  async function fetchRepoDetails(repoId, ctx) {
    const c = resolveCtx(ctx);
    const repo = findRawRepo(repoId);
    if (!repo) return { ok: false, error: 'Репозиторий не найден.' };
    if (!canAccessRepo(repo, c, 'read')) {
      return { ok: false, error: 'Нет доступа к репозиторию.' };
    }
    const acc = findRawAccount(repo.accountId);
    const st = ensureState(c);
    st.selectedRepoId = repo.id;

    if (!isAccountLive(acc)) {
      repo.lastSyncedAt = nowIso();
      emitChange('repo.details');
      return { ok: true, mode: 'demo', repo: clone(repo) };
    }

    const base = '/repos/' + encodeURIComponent(repo.owner) + '/' + encodeURIComponent(repo.name);
    const ref = encodeURIComponent(repo.activeBranch || repo.defaultBranch || 'main');
    const warnings = [];

    const results = await Promise.allSettled([
      githubFetch(acc, base + '/branches?per_page=30'),
      githubFetch(acc, base + '/contents?ref=' + ref),
      githubFetch(acc, base + '/commits?sha=' + ref + '&per_page=15'),
      githubFetch(acc, base + '/pulls?state=all&per_page=15'),
      githubFetch(acc, base + '/issues?state=all&per_page=20'),
      githubFetch(acc, base + '/actions/runs?per_page=10'),
      githubFetch(acc, base + '/releases?per_page=10')
    ]);

    let anySuccess = false;

    // 0: Branches
    if (results[0].status === 'fulfilled' && Array.isArray(results[0].value.data)) {
      anySuccess = true;
      repo.branches = results[0].value.data.map(function (b) { return b.name; });
      if (!repo.branches.includes(repo.activeBranch) && repo.branches[0]) {
        repo.activeBranch = repo.branches[0];
      }
    } else if (results[0].status === 'rejected') {
      warnings.push('branches: ' + results[0].reason.message);
    }

    // 1: Root tree
    if (results[1].status === 'fulfilled' && Array.isArray(results[1].value.data)) {
      anySuccess = true;
      repo.tree = results[1].value.data.map(function (item) {
        return {
          path: item.path,
          name: item.name,
          type: item.type === 'dir' ? 'dir' : 'file',
          size: item.size || 0,
          sha: item.sha || ''
        };
      });
    } else if (results[1].status === 'rejected') {
      warnings.push('contents: ' + results[1].reason.message);
    }

    // 2: Commits
    if (results[2].status === 'fulfilled' && Array.isArray(results[2].value.data)) {
      anySuccess = true;
      repo.commits = results[2].value.data.map(function (cm) {
        return {
          sha: String(cm.sha || '').slice(0, 7),
          fullSha: cm.sha || '',
          message: (cm.commit && cm.commit.message) ? cm.commit.message.split('\n')[0] : '',
          author: (cm.author && cm.author.login) || (cm.commit && cm.commit.author && cm.commit.author.name) || 'unknown',
          branch: repo.activeBranch || repo.defaultBranch,
          timestamp: (cm.commit && cm.commit.author && cm.commit.author.date) || nowIso(),
          htmlUrl: cm.html_url || ''
        };
      });
    } else if (results[2].status === 'rejected') {
      warnings.push('commits: ' + results[2].reason.message);
    }

    // 3: Pull requests
    if (results[3].status === 'fulfilled' && Array.isArray(results[3].value.data)) {
      anySuccess = true;
      repo.pullRequests = results[3].value.data.map(function (pr) {
        return {
          number: pr.number,
          title: pr.title || '',
          body: pr.body || '',
          state: pr.merged_at ? 'merged' : (pr.state || 'open'),
          draft: Boolean(pr.draft),
          author: (pr.user && pr.user.login) || 'unknown',
          head: (pr.head && pr.head.ref) || '',
          base: (pr.base && pr.base.ref) || repo.defaultBranch,
          createdAt: pr.created_at || nowIso(),
          updatedAt: pr.updated_at || nowIso(),
          htmlUrl: pr.html_url || '',
          additions: pr.additions || 0,
          deletions: pr.deletions || 0,
          changedFiles: pr.changed_files || 0,
          ciStatus: 'unknown',
          diff: '',
          comments: []
        };
      });
      repo.openPrsCount = repo.pullRequests.filter(function (p) { return p.state === 'open'; }).length;
    } else if (results[3].status === 'rejected') {
      warnings.push('pulls: ' + results[3].reason.message);
    }

    // 4: Issues (excluding PRs)
    if (results[4].status === 'fulfilled' && Array.isArray(results[4].value.data)) {
      anySuccess = true;
      repo.issues = results[4].value.data
        .filter(function (it) { return !it.pull_request; })
        .map(function (it) {
          return {
            number: it.number,
            title: it.title || '',
            body: it.body || '',
            state: it.state || 'open',
            author: (it.user && it.user.login) || 'unknown',
            labels: Array.isArray(it.labels) ? it.labels.map(function (l) { return typeof l === 'string' ? l : l.name; }) : [],
            createdAt: it.created_at || nowIso(),
            updatedAt: it.updated_at || nowIso(),
            htmlUrl: it.html_url || '',
            linkedTaskCode: null,
            comments: []
          };
        });
      repo.openIssuesCount = repo.issues.filter(function (i) { return i.state === 'open'; }).length;
    } else if (results[4].status === 'rejected') {
      warnings.push('issues: ' + results[4].reason.message);
    }

    // 5: Workflows / Actions runs
    if (results[5].status === 'fulfilled' && results[5].value.data && Array.isArray(results[5].value.data.workflow_runs)) {
      anySuccess = true;
      repo.workflows = results[5].value.data.workflow_runs.map(function (run) {
        return {
          id: run.id,
          name: run.name || 'Workflow',
          branch: run.head_branch || repo.defaultBranch,
          event: run.event || 'push',
          status: run.status || 'completed',
          conclusion: run.conclusion || run.status || 'neutral',
          commitSha: String(run.head_sha || '').slice(0, 7),
          actor: (run.actor && run.actor.login) || 'github',
          durationSec: 0,
          updatedAt: run.updated_at || run.created_at || nowIso(),
          htmlUrl: run.html_url || '',
          logs: ['Откройте GitHub Actions для полных логов запуска #' + run.id + (run.html_url ? ' (' + run.html_url + ')' : '')]
        };
      });
      if (repo.workflows[0]) {
        repo.ciStatus = repo.workflows[0].conclusion || repo.workflows[0].status || 'unknown';
      }
    } else if (results[5].status === 'rejected') {
      warnings.push('actions: ' + results[5].reason.message);
    }

    // 6: Releases
    if (results[6].status === 'fulfilled' && Array.isArray(results[6].value.data)) {
      anySuccess = true;
      repo.releases = results[6].value.data.map(function (rel) {
        return {
          id: rel.id,
          tagName: rel.tag_name || '',
          name: rel.name || rel.tag_name || '',
          body: rel.body || '',
          prerelease: Boolean(rel.prerelease),
          draft: Boolean(rel.draft),
          author: (rel.author && rel.author.login) || repo.owner,
          publishedAt: rel.published_at || rel.created_at || nowIso(),
          htmlUrl: rel.html_url || '',
          assets: Array.isArray(rel.assets) ? rel.assets.map(function (a) {
            return { name: a.name, sizeBytes: a.size || 0, downloadUrl: a.browser_download_url || '' };
          }) : []
        };
      });
      if (repo.releases[0] && repo.releases[0].tagName) {
        repo.currentTag = repo.releases[0].tagName;
      }
    } else if (results[6].status === 'rejected') {
      warnings.push('releases: ' + results[6].reason.message);
    }

    repo.lastSyncedAt = nowIso();
    emitChange('repo.details');

    return {
      ok: anySuccess,
      mode: 'live',
      fallback: !anySuccess,
      warnings: warnings,
      message: anySuccess
        ? (warnings.length ? ('Загружено с предупреждениями: ' + warnings.join('; ')) : 'Данные репозитория синхронизированы с GitHub.')
        : ('Не удалось загрузить live-данные (' + warnings.join('; ') + '). Показан локальный кеш.'),
      repo: clone(repo)
    };
  }

  async function fetchFileContent(repoId, filePath, branch, ctx) {
    const c = resolveCtx(ctx);
    const repo = findRawRepo(repoId);
    if (!repo) return { ok: false, error: 'Репозиторий не найден.' };
    if (!canAccessRepo(repo, c, 'read')) {
      return { ok: false, error: 'Нет доступа к файлу репозитория.' };
    }
    const cleanPath = String(filePath || '').replace(/^\/+/, '');
    if (!cleanPath) return { ok: false, error: 'Не указан путь к файлу.' };
    const targetBranch = branch || repo.activeBranch || repo.defaultBranch || 'main';
    const acc = findRawAccount(repo.accountId);
    const st = ensureState(c);
    st.selectedRepoId = repo.id;
    st.selectedFilePath = cleanPath;

    if (isAccountLive(acc)) {
      try {
        const endpoint = '/repos/' + encodeURIComponent(repo.owner) + '/' + encodeURIComponent(repo.name)
          + '/contents/' + encodeGitHubPath(cleanPath) + '?ref=' + encodeURIComponent(targetBranch);
        const resp = await githubFetch(acc, endpoint);
        const data = resp.data || {};
        if (Array.isArray(data)) {
          // Directory listing
          return {
            ok: true,
            isDir: true,
            path: cleanPath,
            branch: targetBranch,
            entries: data.map(function (it) {
              return { path: it.path, name: it.name, type: it.type === 'dir' ? 'dir' : 'file', size: it.size || 0, sha: it.sha || '' };
            }),
            source: 'live'
          };
        }
        const decoded = data.encoding === 'base64' ? base64ToUtf8(data.content || '') : String(data.content || '');
        repo.files = repo.files || {};
        repo.files[cleanPath] = decoded;
        const treeNode = (repo.tree || []).find(function (t) { return t.path === cleanPath; });
        if (treeNode) {
          treeNode.sha = data.sha || treeNode.sha;
          treeNode.size = data.size || decoded.length;
        }
        emitChange('file.fetch');
        return {
          ok: true,
          path: cleanPath,
          branch: targetBranch,
          content: decoded,
          sha: data.sha || '',
          size: data.size || decoded.length,
          source: 'live'
        };
      } catch (err) {
        if (repo.files && Object.prototype.hasOwnProperty.call(repo.files, cleanPath)) {
          return {
            ok: true,
            fallback: true,
            warning: err && err.message ? err.message : 'GitHub API недоступен',
            path: cleanPath,
            branch: targetBranch,
            content: repo.files[cleanPath],
            sha: ((repo.tree || []).find(function (t) { return t.path === cleanPath; }) || {}).sha || '',
            size: repo.files[cleanPath].length,
            source: 'cache'
          };
        }
        return { ok: false, error: err && err.message ? err.message : 'Не удалось загрузить файл.' };
      }
    }

    // Demo / local file store
    if (repo.files && Object.prototype.hasOwnProperty.call(repo.files, cleanPath)) {
      const content = repo.files[cleanPath];
      const treeNode = (repo.tree || []).find(function (t) { return t.path === cleanPath; });
      return {
        ok: true,
        path: cleanPath,
        branch: targetBranch,
        content: content,
        sha: (treeNode && treeNode.sha) || randomHex(7),
        size: content.length,
        source: 'demo'
      };
    }

    return { ok: false, error: 'Файл "' + cleanPath + '" не найден в репозитории.' };
  }

  async function createBranch(repoId, branchOrOpts, fromBranchOrCtx, maybeCtx) {
    let branchName = '';
    let fromBranch = '';
    let ctx = maybeCtx;
    if (branchOrOpts && typeof branchOrOpts === 'object') {
      branchName = String(branchOrOpts.name || branchOrOpts.branchName || '').trim();
      fromBranch = String(branchOrOpts.fromBranch || branchOrOpts.base || '').trim();
      ctx = fromBranchOrCtx;
    } else {
      branchName = String(branchOrOpts || '').trim();
      if (typeof fromBranchOrCtx === 'string') {
        fromBranch = fromBranchOrCtx.trim();
      } else {
        ctx = fromBranchOrCtx;
      }
    }

    const c = resolveCtx(ctx);
    const repo = findRawRepo(repoId);
    if (!repo) return { ok: false, error: 'Репозиторий не найден.' };
    if (!canAccessRepo(repo, c, 'write')) {
      return { ok: false, error: 'Недостаточно прав для создания ветки (требуется githubWrite).' };
    }
    if (!branchName) return { ok: false, error: 'Укажите название ветки.' };
    const cleanBranch = branchName.replace(/\s+/g, '-');
    const baseBranch = fromBranch || repo.activeBranch || repo.defaultBranch || 'main';

    if ((repo.branches || []).includes(cleanBranch)) {
      repo.activeBranch = cleanBranch;
      emitChange('branch.select');
      return { ok: true, branch: cleanBranch, existed: true };
    }

    const acc = findRawAccount(repo.accountId);
    let mode = 'demo';
    if (isAccountLive(acc)) {
      try {
        const refResp = await githubFetch(acc, '/repos/' + encodeURIComponent(repo.owner) + '/' + encodeURIComponent(repo.name) + '/git/ref/heads/' + encodeURIComponent(baseBranch));
        const baseSha = refResp.data && refResp.data.object && refResp.data.object.sha;
        if (!baseSha) throw new Error('Не найден SHA базовой ветки ' + baseBranch);
        await githubFetch(acc, '/repos/' + encodeURIComponent(repo.owner) + '/' + encodeURIComponent(repo.name) + '/git/refs', {
          method: 'POST',
          body: { ref: 'refs/heads/' + cleanBranch, sha: baseSha }
        });
        mode = 'live';
      } catch (err) {
        return { ok: false, error: 'GitHub API: ' + (err && err.message ? err.message : 'ошибка создания ветки') };
      }
    }

    repo.branches = Array.isArray(repo.branches) ? repo.branches : [baseBranch];
    repo.branches.push(cleanBranch);
    repo.activeBranch = cleanBranch;

    const actor = getActorInfo(c);
    appendAudit(c, 'branch.create', repo.fullName + ':' + cleanBranch + ' <- ' + baseBranch, 'ok');
    notifyHostConsole(c, resolveTargetServerId(repo.serverIds, c), 'GitHub', 'GIT', 'Создана ветка ' + cleanBranch + ' в ' + repo.fullName + ' (от ' + baseBranch + ')');
    emitChange('branch.create');
    return { ok: true, mode: mode, branch: cleanBranch, fromBranch: baseBranch, actor: actor.username };
  }

  async function commitFileChange(repoId, opts, ctx) {
    const c = resolveCtx(ctx);
    const repo = findRawRepo(repoId);
    if (!repo) return { ok: false, error: 'Репозиторий не найден.' };
    if (!canAccessRepo(repo, c, 'write')) {
      return { ok: false, error: 'Недостаточно прав для записи в репозиторий (требуется githubWrite).' };
    }

    const p = opts || {};
    const filePath = String(p.path || '').replace(/^\/+/, '').trim();
    if (!filePath) return { ok: false, error: 'Не указан путь к файлу.' };
    const newContent = String(p.content == null ? '' : p.content);
    const message = String(p.message || ('chore: update ' + filePath)).trim();
    const baseBranch = String(p.branch || repo.activeBranch || repo.defaultBranch || 'main').trim();
    let targetBranch = baseBranch;
    const newBranchName = String(p.newBranchName || '').trim().replace(/\s+/g, '-');

    if (newBranchName && newBranchName !== baseBranch) {
      const brRes = await createBranch(repo.id, { name: newBranchName, fromBranch: baseBranch }, c);
      if (!brRes.ok) return brRes;
      targetBranch = brRes.branch;
    }

    const oldContent = (repo.files && Object.prototype.hasOwnProperty.call(repo.files, filePath))
      ? repo.files[filePath]
      : '';
    const diff = computeSimpleDiff(oldContent, newContent, filePath);
    const acc = findRawAccount(repo.accountId);
    const actor = getActorInfo(c);
    let commitSha = randomHex(7);
    let mode = 'demo';

    if (isAccountLive(acc)) {
      try {
        const endpoint = '/repos/' + encodeURIComponent(repo.owner) + '/' + encodeURIComponent(repo.name)
          + '/contents/' + encodeGitHubPath(filePath);
        let existingSha = p.sha || '';
        if (!existingSha) {
          try {
            const probe = await githubFetch(acc, endpoint + '?ref=' + encodeURIComponent(targetBranch));
            if (probe.data && probe.data.sha) existingSha = probe.data.sha;
          } catch (_) {
            // New file — no SHA needed
          }
        }
        const putBody = {
          message: message,
          content: utf8ToBase64(newContent),
          branch: targetBranch
        };
        if (existingSha) putBody.sha = existingSha;

        const putResp = await githubFetch(acc, endpoint, { method: 'PUT', body: putBody });
        if (putResp.data && putResp.data.commit && putResp.data.commit.sha) {
          commitSha = String(putResp.data.commit.sha).slice(0, 7);
        }
        mode = 'live';
      } catch (err) {
        return { ok: false, error: 'GitHub API commit error: ' + (err && err.message ? err.message : 'failed') };
      }
    }

    // Update local state cache / sandbox
    repo.files = repo.files || {};
    repo.files[filePath] = newContent;
    repo.tree = Array.isArray(repo.tree) ? repo.tree : [];
    const existingTree = repo.tree.find(function (t) { return t.path === filePath; });
    if (existingTree) {
      existingTree.size = newContent.length;
      existingTree.sha = commitSha;
    } else {
      repo.tree.push({ path: filePath, type: 'file', size: newContent.length, sha: commitSha });
    }

    const commitObj = {
      sha: commitSha,
      message: message,
      author: actor.username || actor.name,
      branch: targetBranch,
      timestamp: nowIso(),
      additions: diff.additions,
      deletions: diff.deletions,
      filePath: filePath,
      diff: diff.text
    };
    repo.commits = Array.isArray(repo.commits) ? repo.commits : [];
    repo.commits.unshift(commitObj);
    repo.lastPushAt = nowIso();
    repo.activeBranch = targetBranch;

    const srvId = resolveTargetServerId(repo.serverIds, c);
    appendAudit(c, 'repo.commit', repo.fullName + '@' + targetBranch + ' (' + commitSha + ')', 'ok');
    pushFeedEvent({
      kind: 'commit',
      severity: 'info',
      repoId: repo.id,
      repoFullName: repo.fullName,
      serverId: srvId,
      title: 'Коммит ' + commitSha + ' в ' + targetBranch,
      detail: message + ' (' + filePath + ' +' + diff.additions + '/-' + diff.deletions + ')',
      actor: actor.username || actor.name,
      refId: commitSha
    });
    notifyHostConsole(c, srvId, 'GitHub', 'GIT', 'Коммит ' + commitSha + ' в ' + repo.fullName + ' [' + targetBranch + ']: ' + message);

    let createdPr = null;
    if (p.openPr && targetBranch !== baseBranch) {
      const prRes = await createPullRequest(repo.id, {
        title: p.prTitle || message,
        body: p.prBody || ('Изменён файл `' + filePath + '` (+' + diff.additions + ' / -' + diff.deletions + ').'),
        head: targetBranch,
        base: baseBranch,
        diff: diff.text,
        additions: diff.additions,
        deletions: diff.deletions,
        changedFiles: 1
      }, c);
      if (prRes.ok) createdPr = prRes.pullRequest;
    }

    notifyHostBadges(c);
    emitChange('repo.commit');
    return {
      ok: true,
      mode: mode,
      commit: commitObj,
      diff: diff,
      branch: targetBranch,
      pullRequest: createdPr
    };
  }

  async function createIssue(repoId, payload, ctx) {
    const c = resolveCtx(ctx);
    const repo = findRawRepo(repoId);
    if (!repo) return { ok: false, error: 'Репозиторий не найден.' };
    if (!canAccessRepo(repo, c, 'write')) {
      return { ok: false, error: 'Недостаточно прав для создания Issue (требуется githubWrite).' };
    }
    const p = payload || {};
    const title = String(p.title || '').trim();
    if (!title) return { ok: false, error: 'Укажите заголовок Issue.' };
    const body = String(p.body || '').trim();
    const labels = Array.isArray(p.labels)
      ? p.labels.filter(Boolean)
      : String(p.labels || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);

    const acc = findRawAccount(repo.accountId);
    const actor = getActorInfo(c);
    let issueNum = ((repo.issues || []).reduce(function (m, it) { return Math.max(m, it.number || 0); }, 0)) + 1;
    let htmlUrl = repo.htmlUrl + '/issues/' + issueNum;
    let mode = 'demo';

    if (isAccountLive(acc)) {
      try {
        const resp = await githubFetch(acc, '/repos/' + encodeURIComponent(repo.owner) + '/' + encodeURIComponent(repo.name) + '/issues', {
          method: 'POST',
          body: { title: title, body: body, labels: labels }
        });
        if (resp.data && resp.data.number) issueNum = resp.data.number;
        if (resp.data && resp.data.html_url) htmlUrl = resp.data.html_url;
        mode = 'live';
      } catch (err) {
        return { ok: false, error: 'GitHub API issue error: ' + (err && err.message ? err.message : 'failed') };
      }
    }

    const srvId = resolveTargetServerId(repo.serverIds, c, p.serverId);
    let linkedTaskCode = null;
    if (p.linkToHubTask && typeof c.createLinkedTask === 'function') {
      try {
        const taskRes = c.createLinkedTask({
          title: '[GH #' + issueNum + '] ' + title,
          description: (body ? body + '\n\n' : '') + 'GitHub Issue: ' + repo.fullName + '#' + issueNum,
          priority: p.priority || 'medium',
          repoFullName: repo.fullName,
          issueNumber: issueNum,
          serverId: srvId
        });
        if (taskRes && (taskRes.code || taskRes.id)) {
          linkedTaskCode = taskRes.code || taskRes.id;
        } else {
          linkedTaskCode = 'HUB-LINKED';
        }
      } catch (_) {}
    }

    const issue = {
      number: issueNum,
      title: title,
      body: body,
      state: 'open',
      author: actor.username || actor.name,
      labels: labels,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      htmlUrl: htmlUrl,
      linkedTaskCode: linkedTaskCode,
      comments: []
    };

    repo.issues = Array.isArray(repo.issues) ? repo.issues : [];
    repo.issues.unshift(issue);
    repo.openIssuesCount = repo.issues.filter(function (i) { return i.state === 'open'; }).length;

    appendAudit(c, 'issue.create', repo.fullName + '#' + issueNum, 'ok');
    pushFeedEvent({
      kind: 'issue',
      severity: 'info',
      repoId: repo.id,
      repoFullName: repo.fullName,
      serverId: srvId,
      title: 'Новый Issue #' + issueNum + ': ' + title,
      detail: linkedTaskCode ? ('Связано с задачей Hub Laconio (' + linkedTaskCode + ')') : (body.slice(0, 110) || repo.fullName),
      actor: actor.username || actor.name,
      refId: issueNum
    });
    notifyHostConsole(c, srvId, 'GitHub', 'GIT', 'Создан Issue #' + issueNum + ' в ' + repo.fullName + ': ' + title);
    notifyHostInbox(c, {
      serverId: srvId,
      repoId: repo.id,
      repoFullName: repo.fullName,
      title: 'GitHub Issue #' + issueNum,
      text: 'Создан Issue #' + issueNum + ' в ' + repo.fullName + ': ' + title,
      severity: 'info'
    });
    notifyHostBadges(c);
    emitChange('issue.create');
    return { ok: true, mode: mode, issue: clone(issue), linkedTaskCode: linkedTaskCode };
  }

  async function createPullRequest(repoId, payload, ctx) {
    const c = resolveCtx(ctx);
    const repo = findRawRepo(repoId);
    if (!repo) return { ok: false, error: 'Репозиторий не найден.' };
    if (!canAccessRepo(repo, c, 'write')) {
      return { ok: false, error: 'Недостаточно прав для создания Pull Request (требуется githubWrite).' };
    }
    const p = payload || {};
    const title = String(p.title || '').trim();
    if (!title) return { ok: false, error: 'Укажите заголовок Pull Request.' };
    const head = String(p.head || repo.activeBranch || '').trim();
    const base = String(p.base || repo.defaultBranch || 'main').trim();
    if (!head || head === base) {
      return { ok: false, error: 'Ветка-источник (head) должна отличаться от целевой ветки (' + base + ').' };
    }

    const acc = findRawAccount(repo.accountId);
    const actor = getActorInfo(c);
    let prNumber = ((repo.pullRequests || []).reduce(function (m, x) { return Math.max(m, x.number || 0); }, 0)) + 1;
    let htmlUrl = repo.htmlUrl + '/pull/' + prNumber;
    let mode = 'demo';

    if (isAccountLive(acc)) {
      try {
        const resp = await githubFetch(acc, '/repos/' + encodeURIComponent(repo.owner) + '/' + encodeURIComponent(repo.name) + '/pulls', {
          method: 'POST',
          body: {
            title: title,
            body: String(p.body || ''),
            head: head,
            base: base,
            draft: Boolean(p.draft)
          }
        });
        if (resp.data && resp.data.number) prNumber = resp.data.number;
        if (resp.data && resp.data.html_url) htmlUrl = resp.data.html_url;
        mode = 'live';
      } catch (err) {
        return { ok: false, error: 'GitHub API PR error: ' + (err && err.message ? err.message : 'failed') };
      }
    }

    const pr = {
      number: prNumber,
      title: title,
      body: String(p.body || ''),
      state: 'open',
      draft: Boolean(p.draft),
      author: actor.username || actor.name,
      head: head,
      base: base,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      htmlUrl: htmlUrl,
      additions: p.additions || 0,
      deletions: p.deletions || 0,
      changedFiles: p.changedFiles || 1,
      ciStatus: 'pending',
      diff: p.diff || '',
      comments: []
    };

    repo.pullRequests = Array.isArray(repo.pullRequests) ? repo.pullRequests : [];
    repo.pullRequests.unshift(pr);
    repo.openPrsCount = repo.pullRequests.filter(function (x) { return x.state === 'open'; }).length;

    const srvId = resolveTargetServerId(repo.serverIds, c);
    appendAudit(c, 'pr.create', repo.fullName + '#' + prNumber, 'ok');
    pushFeedEvent({
      kind: 'pr',
      severity: 'info',
      repoId: repo.id,
      repoFullName: repo.fullName,
      serverId: srvId,
      title: 'Открыт PR #' + prNumber + ': ' + title,
      detail: head + ' -> ' + base,
      actor: actor.username || actor.name,
      refId: prNumber
    });
    notifyHostConsole(c, srvId, 'GitHub', 'GIT', 'Открыт PR #' + prNumber + ' (' + head + ' -> ' + base + ') в ' + repo.fullName);
    notifyHostInbox(c, {
      serverId: srvId,
      repoId: repo.id,
      repoFullName: repo.fullName,
      title: 'Новый Pull Request #' + prNumber,
      text: 'Открыт PR #' + prNumber + ' в ' + repo.fullName + ': ' + title + ' (' + head + ' → ' + base + ')',
      severity: 'info'
    });
    notifyHostBadges(c);
    emitChange('pr.create');
    return { ok: true, mode: mode, pullRequest: clone(pr) };
  }

  async function mergePullRequest(repoId, prNumber, optsOrCtx, maybeCtx) {
    let opts = {};
    let ctx = maybeCtx;
    if (optsOrCtx && (optsOrCtx.state || optsOrCtx.hasRolePerm || optsOrCtx.activeRoleId)) {
      ctx = optsOrCtx;
    } else if (optsOrCtx && typeof optsOrCtx === 'object') {
      opts = optsOrCtx;
    }

    const c = resolveCtx(ctx);
    const repo = findRawRepo(repoId);
    if (!repo) return { ok: false, error: 'Репозиторий не найден.' };
    if (!canAccessRepo(repo, c, 'write')) {
      return { ok: false, error: 'Недостаточно прав для мержа Pull Request (требуется githubWrite).' };
    }
    const pr = (repo.pullRequests || []).find(function (x) { return Number(x.number) === Number(prNumber); });
    if (!pr) return { ok: false, error: 'PR #' + prNumber + ' не найден.' };
    if (pr.state !== 'open') return { ok: false, error: 'PR #' + prNumber + ' уже закрыт или смержен.' };

    const acc = findRawAccount(repo.accountId);
    const actor = getActorInfo(c);
    let mergeSha = randomHex(7);
    let mode = 'demo';

    if (isAccountLive(acc)) {
      try {
        const resp = await githubFetch(acc, '/repos/' + encodeURIComponent(repo.owner) + '/' + encodeURIComponent(repo.name) + '/pulls/' + Number(prNumber) + '/merge', {
          method: 'PUT',
          body: {
            merge_method: opts.mergeMethod || 'squash',
            commit_title: opts.commitTitle || (pr.title + ' (#' + pr.number + ')')
          }
        });
        if (resp.data && resp.data.sha) mergeSha = String(resp.data.sha).slice(0, 7);
        mode = 'live';
      } catch (err) {
        return { ok: false, error: 'GitHub API merge error: ' + (err && err.message ? err.message : 'failed') };
      }
    }

    pr.state = 'merged';
    pr.mergedAt = nowIso();
    pr.updatedAt = nowIso();
    repo.openPrsCount = repo.pullRequests.filter(function (x) { return x.state === 'open'; }).length;

    repo.commits = Array.isArray(repo.commits) ? repo.commits : [];
    repo.commits.unshift({
      sha: mergeSha,
      message: 'Merge PR #' + pr.number + ': ' + pr.title,
      author: actor.username || actor.name,
      branch: pr.base || repo.defaultBranch,
      timestamp: nowIso(),
      additions: pr.additions || 0,
      deletions: pr.deletions || 0
    });
    repo.lastPushAt = nowIso();

    const srvId = resolveTargetServerId(repo.serverIds, c);
    appendAudit(c, 'pr.merge', repo.fullName + '#' + pr.number, 'ok');
    pushFeedEvent({
      kind: 'pr',
      severity: 'success',
      repoId: repo.id,
      repoFullName: repo.fullName,
      serverId: srvId,
      title: 'Смержен PR #' + pr.number + ' в ' + (pr.base || repo.defaultBranch),
      detail: pr.title + ' (' + mergeSha + ')',
      actor: actor.username || actor.name,
      refId: pr.number
    });
    notifyHostConsole(c, srvId, 'GitHub', 'GIT', 'Смержен PR #' + pr.number + ' в ' + repo.fullName + ' (' + mergeSha + '): ' + pr.title);
    notifyHostBadges(c);
    emitChange('pr.merge');
    return { ok: true, mode: mode, sha: mergeSha, pullRequest: clone(pr) };
  }

  async function commentOnPrOrIssue(repoId, numberOrOpts, bodyOrCtx, maybeCtx) {
    let number = 0;
    let body = '';
    let ctx = maybeCtx;
    if (numberOrOpts && typeof numberOrOpts === 'object') {
      number = Number(numberOrOpts.number);
      body = String(numberOrOpts.body || '').trim();
      ctx = bodyOrCtx;
    } else {
      number = Number(numberOrOpts);
      body = String(bodyOrCtx || '').trim();
    }

    const c = resolveCtx(ctx);
    const repo = findRawRepo(repoId);
    if (!repo) return { ok: false, error: 'Репозиторий не найден.' };
    if (!canAccessRepo(repo, c, 'write')) {
      return { ok: false, error: 'Недостаточно прав для комментирования (требуется githubWrite).' };
    }
    if (!body) return { ok: false, error: 'Введите текст комментария.' };

    const targetPr = (repo.pullRequests || []).find(function (x) { return Number(x.number) === number; });
    const targetIssue = !targetPr ? (repo.issues || []).find(function (x) { return Number(x.number) === number; }) : null;
    const target = targetPr || targetIssue;
    if (!target) return { ok: false, error: 'Элемент #' + number + ' не найден.' };

    const acc = findRawAccount(repo.accountId);
    const actor = getActorInfo(c);
    let mode = 'demo';

    if (isAccountLive(acc)) {
      try {
        await githubFetch(acc, '/repos/' + encodeURIComponent(repo.owner) + '/' + encodeURIComponent(repo.name) + '/issues/' + number + '/comments', {
          method: 'POST',
          body: { body: body }
        });
        mode = 'live';
      } catch (err) {
        return { ok: false, error: 'GitHub API comment error: ' + (err && err.message ? err.message : 'failed') };
      }
    }

    const comment = {
      id: uid('cmt'),
      author: actor.username || actor.name,
      role: actor.roleId,
      body: body,
      createdAt: nowIso()
    };
    target.comments = Array.isArray(target.comments) ? target.comments : [];
    target.comments.push(comment);
    target.updatedAt = nowIso();

    appendAudit(c, targetPr ? 'pr.comment' : 'issue.comment', repo.fullName + '#' + number, 'ok');
    emitChange('comment.add');
    return { ok: true, mode: mode, comment: comment };
  }

  async function triggerOrRerunWorkflow(repoId, runIdOrOpts, ctx) {
    const c = resolveCtx(ctx);
    const repo = findRawRepo(repoId);
    if (!repo) return { ok: false, error: 'Репозиторий не найден.' };
    if (!canAccessRepo(repo, c, 'deploy')) {
      return { ok: false, error: 'Недостаточно прав для запуска/перезапуска Actions (требуется githubDeploy).' };
    }

    const runId = (runIdOrOpts && typeof runIdOrOpts === 'object') ? runIdOrOpts.runId : runIdOrOpts;
    const existing = (repo.workflows || []).find(function (w) { return String(w.id) === String(runId); }) || (repo.workflows && repo.workflows[0]);
    const acc = findRawAccount(repo.accountId);
    const actor = getActorInfo(c);
    let mode = 'demo';

    if (isAccountLive(acc) && existing && existing.id) {
      try {
        await githubFetch(acc, '/repos/' + encodeURIComponent(repo.owner) + '/' + encodeURIComponent(repo.name) + '/actions/runs/' + existing.id + '/rerun', {
          method: 'POST'
        });
        mode = 'live';
      } catch (err) {
        return { ok: false, error: 'GitHub Actions API error: ' + (err && err.message ? err.message : 'failed') };
      }
    }

    const newRunId = existing ? (Number(existing.id) + 1) : Math.floor(1000 + Math.random() * 9000);
    const runName = (runIdOrOpts && runIdOrOpts.name) || (existing && existing.name) || 'CI Build & Verification';
    const branch = (runIdOrOpts && runIdOrOpts.branch) || (existing && existing.branch) || repo.activeBranch || repo.defaultBranch;
    const latestSha = (repo.commits && repo.commits[0] && repo.commits[0].sha) || randomHex(7);

    const newRun = {
      id: newRunId,
      name: runName,
      branch: branch,
      event: existing ? 'rerun' : 'workflow_dispatch',
      status: mode === 'live' ? 'queued' : 'completed',
      conclusion: mode === 'live' ? 'pending' : 'success',
      commitSha: latestSha,
      actor: actor.username || actor.name,
      durationSec: mode === 'live' ? 0 : (18 + Math.floor(Math.random() * 25)),
      updatedAt: nowIso(),
      logs: mode === 'live'
        ? ['[00:01] Re-run queued on GitHub Actions by ' + (actor.username || actor.name)]
        : [
            '[00:01] Re-run triggered by ' + (actor.username || actor.name) + ' on ' + repo.fullName + '@' + latestSha,
            '[00:08] Dependencies restored from cache',
            '[00:19] Test suite executed — all checks passed',
            '[00:26] Workflow completed with status: SUCCESS'
          ]
    };

    repo.workflows = Array.isArray(repo.workflows) ? repo.workflows : [];
    repo.workflows.unshift(newRun);
    repo.ciStatus = newRun.conclusion === 'pending' ? 'in_progress' : newRun.conclusion;

    const srvId = resolveTargetServerId(repo.serverIds, c);
    appendAudit(c, 'ci.rerun', repo.fullName + ' #' + newRun.id, 'ok');
    pushFeedEvent({
      kind: 'ci',
      severity: newRun.conclusion === 'success' ? 'success' : 'info',
      repoId: repo.id,
      repoFullName: repo.fullName,
      serverId: srvId,
      title: 'Actions: ' + runName + ' #' + newRun.id + (newRun.conclusion === 'success' ? ' — успешно' : ' — запущен'),
      detail: 'Ветка ' + branch + ' (' + latestSha + ')',
      actor: actor.username || actor.name,
      refId: newRun.id
    });
    notifyHostConsole(c, srvId, 'GitHub Actions', 'GIT', 'Запуск workflow "' + runName + '" #' + newRun.id + ' в ' + repo.fullName + ' -> ' + newRun.conclusion.toUpperCase());
    notifyHostBadges(c);
    emitChange('ci.rerun');
    return { ok: true, mode: mode, run: clone(newRun) };
  }

  async function createRelease(repoId, payload, ctx) {
    const c = resolveCtx(ctx);
    const repo = findRawRepo(repoId);
    if (!repo) return { ok: false, error: 'Репозиторий не найден.' };
    if (!canAccessRepo(repo, c, 'deploy')) {
      return { ok: false, error: 'Недостаточно прав для публикации релиза (требуется githubDeploy).' };
    }
    const p = payload || {};
    const tagName = String(p.tagName || p.tag || '').trim();
    if (!tagName) return { ok: false, error: 'Укажите тег релиза (например v0.34.0).' };
    const name = String(p.name || tagName).trim();
    const body = String(p.body || '').trim();
    const targetCommitish = String(p.targetCommitish || repo.activeBranch || repo.defaultBranch || 'main');

    const acc = findRawAccount(repo.accountId);
    const actor = getActorInfo(c);
    let relId = Math.floor(1000 + Math.random() * 9000);
    let htmlUrl = repo.htmlUrl + '/releases/tag/' + encodeURIComponent(tagName);
    let mode = 'demo';

    if (isAccountLive(acc)) {
      try {
        const resp = await githubFetch(acc, '/repos/' + encodeURIComponent(repo.owner) + '/' + encodeURIComponent(repo.name) + '/releases', {
          method: 'POST',
          body: {
            tag_name: tagName,
            target_commitish: targetCommitish,
            name: name,
            body: body,
            draft: Boolean(p.draft),
            prerelease: Boolean(p.prerelease)
          }
        });
        if (resp.data && resp.data.id) relId = resp.data.id;
        if (resp.data && resp.data.html_url) htmlUrl = resp.data.html_url;
        mode = 'live';
      } catch (err) {
        return { ok: false, error: 'GitHub API release error: ' + (err && err.message ? err.message : 'failed') };
      }
    }

    const release = {
      id: relId,
      tagName: tagName,
      name: name,
      body: body,
      prerelease: Boolean(p.prerelease),
      draft: Boolean(p.draft),
      author: actor.username || actor.name,
      publishedAt: nowIso(),
      htmlUrl: htmlUrl,
      assets: repo.pluginJar ? [{ name: repo.pluginJar, sizeBytes: 1850000 }] : []
    };

    repo.releases = Array.isArray(repo.releases) ? repo.releases : [];
    repo.releases.unshift(release);
    if (!release.draft) {
      repo.currentTag = tagName;
    }

    const srvId = resolveTargetServerId(repo.serverIds, c);
    appendAudit(c, 'release.create', repo.fullName + '@' + tagName, 'ok');
    pushFeedEvent({
      kind: 'release',
      severity: 'success',
      repoId: repo.id,
      repoFullName: repo.fullName,
      serverId: srvId,
      title: 'Опубликован релиз ' + tagName + ' (' + repo.name + ')',
      detail: name,
      actor: actor.username || actor.name,
      refId: tagName
    });
    notifyHostConsole(c, srvId, 'GitHub Release', 'GIT', 'Опубликован релиз ' + tagName + ' в ' + repo.fullName);
    notifyHostInbox(c, {
      serverId: srvId,
      repoId: repo.id,
      repoFullName: repo.fullName,
      title: 'Новый релиз ' + tagName,
      text: 'Опубликован релиз ' + tagName + ' в ' + repo.fullName + ': ' + name,
      severity: 'info'
    });
    notifyHostBadges(c);
    emitChange('release.create');
    return { ok: true, mode: mode, release: clone(release) };
  }

  function syncPluginToServer(repoId, optsOrServerId, ctx) {
    const opts = typeof optsOrServerId === 'string' ? { serverId: optsOrServerId } : (optsOrServerId || {});
    const c = resolveCtx(ctx);
    const repo = findRawRepo(repoId);
    if (!repo) return { ok: false, error: 'Репозиторий не найден.' };
    if (!canAccessRepo(repo, c, 'deploy')) {
      return { ok: false, error: 'Недостаточно прав для деплоя/синхронизации плагина (требуется githubDeploy).' };
    }

    const targetServerId = resolveTargetServerId(repo.serverIds, c, opts.serverId);
    const servers = Array.isArray(c.servers) ? c.servers : [];
    const targetServer = servers.find(function (s) { return s.id === targetServerId; });
    const serverName = (targetServer && (targetServer.shortName || targetServer.name)) || targetServerId;
    const artifact = opts.pluginName || repo.pluginJar || (repo.name + '-' + (repo.currentTag || 'latest') + '.jar');
    const targetPath = repo.targetServerPath || (targetServer && targetServer.serverStatus && targetServer.serverStatus.localPath) || 'plugins/';
    const latestSha = (repo.commits && repo.commits[0] && repo.commits[0].sha) || 'HEAD';
    const actor = getActorInfo(c);

    repo.lastPluginSyncAt = nowIso();

    const logMsg = 'Синхронизация плагина ' + artifact + ' (' + repo.fullName + '@' + latestSha + ') -> ' + serverName + ' (' + targetPath + ')';
    appendAudit(c, 'plugin.sync', repo.fullName + ' -> ' + serverName, 'ok');
    pushFeedEvent({
      kind: 'plugin_sync',
      severity: 'success',
      repoId: repo.id,
      repoFullName: repo.fullName,
      serverId: targetServerId,
      title: 'Плагин синхронизирован: ' + artifact,
      detail: 'Сервер: ' + serverName + ' · Путь: ' + targetPath + ' · Коммит: ' + latestSha,
      actor: actor.username || actor.name,
      refId: latestSha
    });
    notifyHostConsole(c, targetServerId, 'GitHub PluginSync', 'GIT', logMsg);
    notifyHostInbox(c, {
      serverId: targetServerId,
      repoId: repo.id,
      repoFullName: repo.fullName,
      title: 'Деплой плагина на ' + serverName,
      text: logMsg,
      severity: 'info'
    });
    notifyHostBadges(c);
    emitChange('plugin.sync');
    return {
      ok: true,
      repoFullName: repo.fullName,
      serverId: targetServerId,
      serverName: serverName,
      artifact: artifact,
      targetPath: targetPath,
      commitSha: latestSha,
      syncedAt: repo.lastPluginSyncAt
    };
  }

  // =========================================================================
  // Live Monitoring Engine & Polling
  // =========================================================================

  function getFeed(ctx, opts) {
    const st = ensureState(ctx);
    const c = resolveCtx(ctx);
    const f = opts || {};
    const visibleRepoIds = new Set(getVisibleRepos(c, { serverId: f.serverId, accountId: f.accountId }).map(function (r) { return r.id; }));

    return (st.monitoringFeed || []).filter(function (item) {
      if (item.repoId && !visibleRepoIds.has(item.repoId)) return false;
      if (f.repoId && item.repoId !== f.repoId) return false;
      if (f.filter && f.filter !== 'all') {
        if (f.filter === 'commits' && item.kind !== 'commit') return false;
        if (f.filter === 'prs' && item.kind !== 'pr' && item.kind !== 'issue') return false;
        if (f.filter === 'ci' && item.kind !== 'ci' && item.severity !== 'error' && item.severity !== 'warn') return false;
        if (f.filter === 'releases' && item.kind !== 'release' && item.kind !== 'plugin_sync') return false;
      }
      return true;
    }).map(clone);
  }

  function getAlertCount(ctx) {
    const c = resolveCtx(ctx);
    const perms = getPermissions(c);
    if (!perms.canAccess) return 0;
    const visibleRepos = getVisibleRepos(c);
    const visibleIds = new Set(visibleRepos.map(function (r) { return r.id; }));
    const st = ensureState(c);

    const unreadAlerts = (st.monitoringFeed || []).filter(function (item) {
      if (!item.unread) return false;
      if (item.repoId && !visibleIds.has(item.repoId)) return false;
      return item.severity === 'error' || item.severity === 'warn' || item.kind === 'ci' || item.kind === 'pr';
    }).length;

    const failedCiRepos = visibleRepos.filter(function (r) { return r.ciStatus === 'failure'; }).length;
    return Math.max(unreadAlerts, failedCiRepos);
  }

  function getSummary(ctx) {
    const c = resolveCtx(ctx);
    const perms = getPermissions(c);
    if (!perms.canAccess) {
      return {
        canAccess: false,
        accountsCount: 0,
        reposCount: 0,
        openPrs: 0,
        openIssues: 0,
        failedCi: 0,
        passingCi: 0,
        pluginsCount: 0,
        releasesCount: 0,
        alertCount: 0,
        lastSyncAt: null
      };
    }
    const accounts = getVisibleAccounts(c);
    const repos = getVisibleRepos(c);
    const st = ensureState(c);
    let openPrs = 0;
    let openIssues = 0;
    let failedCi = 0;
    let passingCi = 0;
    let pluginsCount = 0;
    let releasesCount = 0;

    repos.forEach(function (r) {
      openPrs += (r.pullRequests || []).filter(function (p) { return p.state === 'open'; }).length;
      openIssues += (r.issues || []).filter(function (i) { return i.state === 'open'; }).length;
      if (r.ciStatus === 'failure') failedCi++;
      else if (r.ciStatus === 'success') passingCi++;
      if (r.category === 'plugin') pluginsCount++;
      releasesCount += (r.releases || []).length;
    });

    return {
      canAccess: true,
      accountsCount: accounts.length,
      reposCount: repos.length,
      openPrs: openPrs,
      openIssues: openIssues,
      failedCi: failedCi,
      passingCi: passingCi,
      pluginsCount: pluginsCount,
      releasesCount: releasesCount,
      alertCount: getAlertCount(c),
      lastSyncAt: st.lastMonitoringSyncAt,
      pollingIntervalSec: st.pollingIntervalSec
    };
  }

  function markAlertsRead(ctx) {
    const c = resolveCtx(ctx);
    const st = ensureState(c);
    (st.monitoringFeed || []).forEach(function (item) {
      item.unread = false;
    });
    notifyHostBadges(c);
    emitChange('alerts.read');
    return { ok: true };
  }

  async function syncMonitoringNow(ctx) {
    const c = resolveCtx(ctx);
    const perms = getPermissions(c);
    if (!perms.canAccess) return { ok: false, error: 'Нет доступа к GitHub Hub.' };

    const st = ensureState(c);
    if (st.monitoringSyncing) {
      return { ok: true, skipped: true, message: 'Синхронизация уже выполняется.' };
    }
    st.monitoringSyncing = true;
    emitChange('monitoring.sync_start');

    const visibleRepos = getVisibleRepos(c);
    let liveSynced = 0;
    let newFailures = 0;

    try {
      for (let i = 0; i < visibleRepos.length; i++) {
        const vr = visibleRepos[i];
        const rawRepo = findRawRepo(vr.id);
        if (!rawRepo) continue;
        const acc = findRawAccount(rawRepo.accountId);
        if (isAccountLive(acc)) {
          const prevFailedId = (rawRepo.workflows || []).find(function (w) { return w.conclusion === 'failure'; });
          const res = await fetchRepoDetails(rawRepo.id, c);
          if (res.ok) {
            liveSynced++;
            const currFailed = (rawRepo.workflows || []).find(function (w) { return w.conclusion === 'failure'; });
            if (currFailed && (!prevFailedId || prevFailedId.id !== currFailed.id)) {
              newFailures++;
              const srvId = resolveTargetServerId(rawRepo.serverIds, c);
              pushFeedEvent({
                kind: 'ci',
                severity: 'error',
                unread: true,
                repoId: rawRepo.id,
                repoFullName: rawRepo.fullName,
                serverId: srvId,
                title: 'Сбой CI: ' + currFailed.name + ' #' + currFailed.id,
                detail: 'Ветка ' + currFailed.branch + ' (' + currFailed.commitSha + ')',
                actor: currFailed.actor,
                refId: currFailed.id
              });
              notifyHostInbox(c, {
                serverId: srvId,
                repoId: rawRepo.id,
                repoFullName: rawRepo.fullName,
                title: 'Сбой GitHub Actions',
                text: 'Упал workflow "' + currFailed.name + '" в ' + rawRepo.fullName,
                severity: 'error'
              });
              notifyHostConsole(c, srvId, 'GitHub Actions', 'ERR', 'Сбой CI "' + currFailed.name + '" в ' + rawRepo.fullName);
            }
          }
        }
      }
      st.lastMonitoringSyncAt = nowIso();
    } finally {
      st.monitoringSyncing = false;
      notifyHostBadges(c);
      emitChange('monitoring.sync_done');
    }

    return {
      ok: true,
      syncedAt: st.lastMonitoringSyncAt,
      checkedRepos: visibleRepos.length,
      liveSynced: liveSynced,
      newFailures: newFailures
    };
  }

  function setupPollingTimer(ctx) {
    if (_pollTimer) {
      clearInterval(_pollTimer);
      _pollTimer = null;
    }
    const st = ensureState(ctx);
    const sec = Number(st.pollingIntervalSec) || 0;
    if (sec > 0 && typeof setInterval === 'function') {
      _pollTimer = setInterval(function () {
        const c = resolveCtx();
        const perms = getPermissions(c);
        if (perms.canAccess) {
          syncMonitoringNow(c).catch(function () {});
        }
      }, sec * 1000);
    }
  }

  function setPollingInterval(sec, ctx) {
    const c = resolveCtx(ctx);
    const st = ensureState(c);
    const n = Number(sec);
    st.pollingIntervalSec = POLLING_OPTIONS.includes(n) ? n : 60;
    setupPollingTimer(c);
    emitChange('monitoring.polling');
    return { ok: true, pollingIntervalSec: st.pollingIntervalSec };
  }

  // =========================================================================
  // Antigravity AI & Neural Agents Bridge (aiBridge)
  // =========================================================================

  function buildAiContext(ctx, opts) {
    const c = resolveCtx(ctx);
    const perms = getPermissions(c);
    if (!perms.canAccess || !perms.canUseAiBridge) {
      return {
        permitted: false,
        reason: 'У текущей роли (' + perms.roleId + ') нет права githubAiBridge.',
        accounts: [],
        repos: [],
        failingWorkflows: [],
        openPullRequests: [],
        openIssues: []
      };
    }

    const st = ensureState(c);
    const visibleAccounts = getVisibleAccounts(c).filter(function (a) { return a.aiPolicy !== 'off'; });
    const visibleRepos = getVisibleRepos(c, opts).filter(function (r) {
      const parentAcc = findRawAccount(r.accountId);
      return getEffectiveAiPolicy(r, parentAcc) !== 'off';
    });

    const failingWorkflows = [];
    const openPullRequests = [];
    const openIssues = [];
    const recentCommits = [];

    visibleRepos.forEach(function (r) {
      const parentAcc = findRawAccount(r.accountId);
      const policy = getEffectiveAiPolicy(r, parentAcc);
      (r.workflows || []).forEach(function (w) {
        if (w.conclusion === 'failure') {
          failingWorkflows.push({
            repoId: r.id,
            repoFullName: r.fullName,
            aiPolicy: policy,
            runId: w.id,
            name: w.name,
            branch: w.branch,
            commitSha: w.commitSha,
            updatedAt: w.updatedAt,
            logsExcerpt: (w.logs || []).slice(-4)
          });
        }
      });
      (r.pullRequests || []).forEach(function (pr) {
        if (pr.state === 'open') {
          openPullRequests.push({
            repoId: r.id,
            repoFullName: r.fullName,
            aiPolicy: policy,
            number: pr.number,
            title: pr.title,
            author: pr.author,
            head: pr.head,
            base: pr.base,
            ciStatus: pr.ciStatus,
            additions: pr.additions,
            deletions: pr.deletions
          });
        }
      });
      (r.issues || []).forEach(function (it) {
        if (it.state === 'open') {
          openIssues.push({
            repoId: r.id,
            repoFullName: r.fullName,
            aiPolicy: policy,
            number: it.number,
            title: it.title,
            labels: it.labels,
            linkedTaskCode: it.linkedTaskCode
          });
        }
      });
      (r.commits || []).slice(0, 3).forEach(function (cm) {
        recentCommits.push({
          repoId: r.id,
          repoFullName: r.fullName,
          sha: cm.sha,
          message: cm.message,
          author: cm.author,
          branch: cm.branch,
          timestamp: cm.timestamp
        });
      });
    });

    const activeRepo = visibleRepos.find(function (r) { return r.id === st.selectedRepoId; }) || visibleRepos[0] || null;
    let activeFile = null;
    if (activeRepo && st.selectedFilePath && activeRepo.files && activeRepo.files[st.selectedFilePath]) {
      activeFile = {
        path: st.selectedFilePath,
        preview: String(activeRepo.files[st.selectedFilePath]).slice(0, 3500)
      };
    }

    return {
      permitted: true,
      roleId: perms.roleId,
      canWrite: perms.canWrite,
      canDeploy: perms.canDeploy,
      canApproveAi: perms.canApproveAi,
      accounts: visibleAccounts.map(function (a) {
        return {
          id: a.id,
          handle: a.handle,
          label: a.label,
          mode: a.mode,
          aiPolicy: a.aiPolicy,
          serverIds: a.serverIds,
          status: a.status
        };
      }),
      repos: visibleRepos.map(function (r) {
        const parentAcc = findRawAccount(r.accountId);
        return {
          id: r.id,
          fullName: r.fullName,
          category: r.category,
          language: r.language,
          defaultBranch: r.defaultBranch,
          currentTag: r.currentTag,
          ciStatus: r.ciStatus,
          serverIds: r.serverIds,
          aiPolicy: getEffectiveAiPolicy(r, parentAcc),
          pluginJar: r.pluginJar || '',
          openPrs: (r.pullRequests || []).filter(function (p) { return p.state === 'open'; }).length,
          openIssues: (r.issues || []).filter(function (i) { return i.state === 'open'; }).length
        };
      }),
      activeRepo: activeRepo ? { id: activeRepo.id, fullName: activeRepo.fullName, branch: activeRepo.activeBranch } : null,
      activeFile: activeFile,
      failingWorkflows: failingWorkflows,
      openPullRequests: openPullRequests,
      openIssues: openIssues,
      recentCommits: recentCommits.slice(0, 10)
    };
  }

  function isGitHubPrompt(text) {
    const q = String(text || '').toLowerCase();
    return /\b(github|git|repo|repos|pr|prs|pull request|commit|commits|ci|cd|actions|workflow|workflows|release|releases|plugin|plugins|issue|issues|branch|merge|deploy|shadowjar|gradle|crm-laconio|paxmain-plugins|paxmain-server)\b/i.test(q)
      || /(гитхаб|гітхаб|гит|репозитор|репо\b|коммит|коміт|пулл|мерж|ишью|воркфлоу|экшен|сборк|билд|релиз|реліз|плагин|плагін|ветк|деплой|синк\s+плагин|упавш.*ci)/i.test(q);
  }

  function handleAiPrompt(promptText, ctx) {
    const raw = String(promptText || '').trim();
    if (!raw || !isGitHubPrompt(raw)) {
      return { handled: false };
    }

    const c = resolveCtx(ctx);
    const perms = getPermissions(c);
    if (!perms.canAccess || !perms.canUseAiBridge) {
      return {
        handled: true,
        blocked: true,
        title: 'Доступ ИИ к GitHub ограничен политикой RBAC',
        markdown: 'Текущей роли (**' + perms.roleId + '**) не выдано право `githubAiBridge` или `githubAccess`.\n\nПопросите владельца открыть **Настройки ролей → GitHub и репозитории** и разрешить доступ ИИ-агентов к GitHub.',
        actions: [],
        requiresApproval: false
      };
    }

    const aiCtx = buildAiContext(c);
    if (aiCtx.repos.length === 0) {
      return {
        handled: true,
        title: 'GitHub AI Bridge — нет доступных репозиториев',
        markdown: 'Для вашей роли нет репозиториев с активной политикой ИИ (проверьте `aiPolicy` в **GitHub Hub → Аккаунты и Доступ**).',
        actions: [],
        requiresApproval: false
      };
    }

    const q = raw.toLowerCase();
    const actions = [];
    let requiresApproval = false;

    const canMutateRepo = function (policy) {
      return policy === 'pr_approval' || policy === 'full';
    };

    // 1. CI / Actions / Failures intent
    if (/(ci|cd|actions|workflow|сборк|билд|упавш|ошибк|диагност|fail|error|gradle|shadowjar)/i.test(q)) {
      const fails = aiCtx.failingWorkflows;
      const lines = ['### Диагностика GitHub Actions и CI/CD'];
      if (fails.length === 0) {
        lines.push('Все последние запуски CI по доступным репозиториям (`' + aiCtx.repos.length + '`) **успешны**.');
      } else {
        lines.push('Обнаружено упавших сборок: **' + fails.length + '**');
        fails.forEach(function (fw) {
          lines.push('\n**' + fw.repoFullName + '** — `' + fw.name + ' #' + fw.runId + '` (`' + fw.branch + '` · `' + fw.commitSha + '`)');
          if (fw.logsExcerpt.length) {
            lines.push('```text\n' + fw.logsExcerpt.join('\n') + '\n```');
          }
          if (perms.canDeploy && canMutateRepo(fw.aiPolicy)) {
            if (fw.aiPolicy === 'pr_approval') requiresApproval = true;
            actions.push({
              id: 'rerun_workflow',
              label: 'Перезапустить ' + fw.name + ' #' + fw.runId,
              kind: 'deploy',
              payload: { repoId: fw.repoId, runId: fw.runId }
            });
          }
          if (perms.canWrite && canMutateRepo(fw.aiPolicy)) {
            if (fw.aiPolicy === 'pr_approval') requiresApproval = true;
            actions.push({
              id: 'create_issue',
              label: 'Создать Issue + задачу в Hub по #' + fw.runId,
              kind: 'write',
              payload: {
                repoId: fw.repoId,
                title: 'Исправить сбой CI: ' + fw.name + ' #' + fw.runId,
                body: 'Авто-диагностика Antigravity AI:\n\n' + fw.logsExcerpt.join('\n'),
                labels: ['bug', 'ci-failure'],
                linkToHubTask: true
              }
            });
          }
          actions.push({
            id: 'open_github_repo',
            label: 'Открыть ' + fw.repoFullName,
            kind: 'navigate',
            payload: { repoId: fw.repoId, tab: 'actions' }
          });
        });
      }
      return {
        handled: true,
        title: 'GitHub CI/CD Диагностика',
        markdown: lines.join('\n'),
        actions: actions,
        requiresApproval: requiresApproval
      };
    }

    // 2. Pull Requests & Code Review intent
    if (/(pr\b|prs\b|pull request|пулл|ревью|review|мерж|merge)/i.test(q)) {
      const prs = aiCtx.openPullRequests;
      const lines = ['### Ревью открытых Pull Requests (' + prs.length + ')'];
      if (prs.length === 0) {
        lines.push('Открытых Pull Requests в доступных репозиториях сейчас нет.');
      } else {
        prs.forEach(function (pr) {
          const ciLabel = pr.ciStatus === 'failure' ? 'CI: сбой' : (pr.ciStatus === 'success' ? 'CI: пройден' : 'CI: в процессе');
          lines.push('- **' + pr.repoFullName + ' #' + pr.number + '**: ' + pr.title + ' (`' + pr.head + '` → `' + pr.base + '`, +' + pr.additions + '/-' + pr.deletions + ', ' + ciLabel + ')');
          actions.push({
            id: 'open_github_pr',
            label: 'Открыть PR #' + pr.number + ' (' + pr.repoFullName.split('/')[1] + ')',
            kind: 'navigate',
            payload: { repoId: pr.repoId, prNumber: pr.number }
          });
        });
        lines.push('\n**Рекомендация ИИ:** проверьте PR с падающим CI в первую очередь и убедитесь, что правки лимитов чанков согласованы перед вечерним пиком онлайна.');
      }
      return {
        handled: true,
        title: 'Ревью Pull Requests',
        markdown: lines.join('\n'),
        actions: actions.slice(0, 4),
        requiresApproval: false
      };
    }

    // 3. Plugins & Server Sync intent
    if (/(плагин|плагін|plugin|jar|деплой|deploy|синк)/i.test(q)) {
      const pluginRepos = aiCtx.repos.filter(function (r) { return r.category === 'plugin'; });
      const lines = ['### Плагины и синхронизация на серверы (' + pluginRepos.length + ')'];
      pluginRepos.forEach(function (pr) {
        lines.push('- **' + pr.fullName + '** (`' + (pr.currentTag || 'main') + '`) — артефакт `' + (pr.pluginJar || 'build.jar') + '`, CI: `' + pr.ciStatus + '`, AI-политика: `' + pr.aiPolicy + '`');
        if (perms.canDeploy && canMutateRepo(pr.aiPolicy)) {
          if (pr.aiPolicy === 'pr_approval') requiresApproval = true;
          actions.push({
            id: 'sync_plugin',
            label: 'Синхронизировать ' + (pr.pluginJar || pr.fullName.split('/')[1]),
            kind: 'deploy',
            payload: { repoId: pr.id }
          });
        }
        actions.push({
          id: 'open_github_repo',
          label: 'Открыть код ' + pr.fullName.split('/')[1],
          kind: 'navigate',
          payload: { repoId: pr.id, tab: 'repos' }
        });
      });
      return {
        handled: true,
        title: 'Синхронизация серверных плагинов',
        markdown: lines.join('\n'),
        actions: actions.slice(0, 4),
        requiresApproval: requiresApproval
      };
    }

    // 4. Releases & Tags intent
    if (/(релиз|реліз|release|тег|tag|верси|версі)/i.test(q)) {
      const lines = ['### Релизы и теги репозиториев'];
      aiCtx.repos.forEach(function (r) {
        lines.push('- **' + r.fullName + '**: текущий тег `' + (r.currentTag || 'нет тега') + '` (ветка `' + r.defaultBranch + '`)');
      });
      const hubRepo = aiCtx.repos.find(function (r) { return r.category === 'hub'; }) || aiCtx.repos[0];
      if (hubRepo && perms.canDeploy && canMutateRepo(hubRepo.aiPolicy)) {
        if (hubRepo.aiPolicy === 'pr_approval') requiresApproval = true;
        actions.push({
          id: 'create_release_draft',
          label: 'Подготовить черновик релиза v0.34.0 (' + hubRepo.fullName.split('/')[1] + ')',
          kind: 'deploy',
          payload: {
            repoId: hubRepo.id,
            tagName: 'v0.34.0',
            name: 'Hub Laconio v0.34.0 — GitHub Hub',
            body: 'Встроенный GitHub Hub: мультиаккаунт, RBAC-матрица, мониторинг CI и мост Antigravity AI.',
            draft: true
          }
        });
      }
      return {
        handled: true,
        title: 'Релизы и теги GitHub',
        markdown: lines.join('\n'),
        actions: actions,
        requiresApproval: requiresApproval
      };
    }

    // 5. General GitHub Hub Status & Monitoring overview
    const lines = [
      '### Сводка GitHub Hub (' + aiCtx.accounts.length + ' акк. · ' + aiCtx.repos.length + ' репо)',
      '- **Открытые PR:** ' + aiCtx.openPullRequests.length + ' | **Открытые Issues:** ' + aiCtx.openIssues.length + ' | **Упавшие CI:** ' + aiCtx.failingWorkflows.length
    ];
    if (aiCtx.failingWorkflows.length > 0) {
      const fw = aiCtx.failingWorkflows[0];
      lines.push('\n**Требует внимания:** сбой CI `' + fw.name + ' #' + fw.runId + '` в **' + fw.repoFullName + '** (`' + fw.commitSha + '`).');
      if (perms.canDeploy && canMutateRepo(fw.aiPolicy)) {
        if (fw.aiPolicy === 'pr_approval') requiresApproval = true;
        actions.push({
          id: 'rerun_workflow',
          label: 'Перезапустить ' + fw.name + ' #' + fw.runId,
          kind: 'deploy',
          payload: { repoId: fw.repoId, runId: fw.runId }
        });
      }
    }
    if (aiCtx.openPullRequests.length > 0) {
      const pr = aiCtx.openPullRequests[0];
      lines.push('- Ближайший PR: **' + pr.repoFullName + ' #' + pr.number + '** — ' + pr.title);
      actions.push({
        id: 'open_github_pr',
        label: 'Открыть PR #' + pr.number,
        kind: 'navigate',
        payload: { repoId: pr.repoId, prNumber: pr.number }
      });
    }
    if (aiCtx.recentCommits.length > 0) {
      lines.push('\n**Последние коммиты:**');
      aiCtx.recentCommits.slice(0, 3).forEach(function (cm) {
        lines.push('- `' + cm.sha + '` **' + cm.repoFullName.split('/')[1] + '**: ' + cm.message + ' (' + cm.author + ')');
      });
    }
    const targetRepo = aiCtx.activeRepo || aiCtx.repos[0];
    if (targetRepo) {
      actions.push({
        id: 'open_github_repo',
        label: 'Открыть GitHub Hub',
        kind: 'navigate',
        payload: { repoId: targetRepo.id, tab: 'monitor' }
      });
    }

    return {
      handled: true,
      title: 'Мониторинг GitHub Hub',
      markdown: lines.join('\n'),
      actions: actions,
      requiresApproval: requiresApproval
    };
  }

  async function executeAiAction(actionId, payload, ctx) {
    const c = resolveCtx(ctx);
    const perms = getPermissions(c);
    if (!perms.canAccess || !perms.canUseAiBridge) {
      return { ok: false, error: 'Недостаточно прав для выполнения AI-действия в GitHub (githubAiBridge).' };
    }

    const p = payload || {};
    const repo = p.repoId ? findRawRepo(p.repoId) : null;
    const isMutating = ['rerun_workflow', 'create_issue', 'create_pr_draft', 'sync_plugin', 'create_release_draft'].includes(actionId);

    if (isMutating && repo) {
      const policy = getEffectiveAiPolicy(repo);
      if (policy === 'off' || policy === 'read') {
        appendAudit(c, 'ai.' + actionId, repo.fullName, 'denied', 'Antigravity AI');
        return { ok: false, error: 'Политика ИИ репозитория ' + repo.fullName + ' (' + policy + ') запрещает изменяющие действия.' };
      }
      if (policy === 'pr_approval' && !perms.canApproveAi && !perms.isOwner) {
        appendAudit(c, 'ai.' + actionId, repo.fullName, 'denied', 'Antigravity AI');
        return { ok: false, error: 'Требуется право approveAiTasks для подтверждения действия ИИ.' };
      }
    }

    const actor = getActorInfo(c);
    const aiActor = 'Antigravity AI (' + actor.name + ')';

    if (actionId === 'open_github_repo' || actionId === 'open_github_pr') {
      const st = ensureState(c);
      if (repo) st.selectedRepoId = repo.id;
      const targetTab = actionId === 'open_github_pr' ? 'prs' : (p.tab || 'repos');
      if (typeof global !== 'undefined' && global.LaconioGitHub && typeof global.LaconioGitHub.openRepo === 'function' && repo) {
        try { global.LaconioGitHub.openRepo(repo.id, targetTab); } catch (_) {}
      } else if (typeof global !== 'undefined' && global.LaconioGitHub && typeof global.LaconioGitHub.openTab === 'function') {
        try { global.LaconioGitHub.openTab(targetTab); } catch (_) {}
      }
      if (typeof document !== 'undefined') {
        const navBtn = document.querySelector('[data-open-special="github-hub"]');
        if (navBtn) {
          try { navBtn.click(); } catch (_) {}
        }
      }
      appendAudit(c, 'ai.' + actionId, repo ? repo.fullName : targetTab, 'ok', aiActor);
      emitChange('ai.navigate');
      return { ok: true, message: 'Открыт GitHub Hub (' + targetTab + ').' };
    }

    if (actionId === 'rerun_workflow') {
      if (!repo) return { ok: false, error: 'Не указан репозиторий для перезапуска CI.' };
      const res = await triggerOrRerunWorkflow(repo.id, { runId: p.runId }, c);
      appendAudit(c, 'ai.rerun_workflow', repo.fullName + ' #' + (p.runId || ''), res.ok ? 'ok' : 'error', aiActor);
      return res.ok
        ? { ok: true, message: 'Запущен CI workflow #' + res.run.id + ' в ' + repo.fullName + '.', result: res }
        : res;
    }

    if (actionId === 'create_issue') {
      if (!repo) return { ok: false, error: 'Не указан репозиторий для создания Issue.' };
      const res = await createIssue(repo.id, {
        title: p.title || 'Задача от Antigravity AI',
        body: p.body || 'Создано через GitHub AI Bridge.',
        labels: p.labels || ['ai-bridge'],
        linkToHubTask: p.linkToHubTask !== false
      }, c);
      appendAudit(c, 'ai.create_issue', repo.fullName + (res.issue ? '#' + res.issue.number : ''), res.ok ? 'ok' : 'error', aiActor);
      return res.ok
        ? { ok: true, message: 'Создан Issue #' + res.issue.number + ' в ' + repo.fullName + (res.linkedTaskCode ? ' (связано с ' + res.linkedTaskCode + ')' : '') + '.', result: res }
        : res;
    }

    if (actionId === 'create_pr_draft') {
      if (!repo) return { ok: false, error: 'Не указан репозиторий для создания PR.' };
      const branchName = p.head || ('ai/patch-' + randomHex(4));
      await createBranch(repo.id, { name: branchName, fromBranch: repo.defaultBranch }, c);
      const res = await createPullRequest(repo.id, {
        title: p.title || 'chore(ai): черновик патча от Antigravity',
        body: p.body || 'Подготовлено Antigravity AI для ревью команды.',
        head: branchName,
        base: p.base || repo.defaultBranch,
        draft: true
      }, c);
      appendAudit(c, 'ai.create_pr_draft', repo.fullName + (res.pullRequest ? '#' + res.pullRequest.number : ''), res.ok ? 'ok' : 'error', aiActor);
      return res.ok
        ? { ok: true, message: 'Создан черновик PR #' + res.pullRequest.number + ' в ' + repo.fullName + '.', result: res }
        : res;
    }

    if (actionId === 'sync_plugin') {
      if (!repo) return { ok: false, error: 'Не указан репозиторий плагина.' };
      const res = syncPluginToServer(repo.id, { serverId: p.serverId }, c);
      appendAudit(c, 'ai.sync_plugin', repo.fullName, res.ok ? 'ok' : 'error', aiActor);
      return res.ok
        ? { ok: true, message: 'Плагин ' + res.artifact + ' синхронизирован на ' + res.serverName + '.', result: res }
        : res;
    }

    if (actionId === 'create_release_draft') {
      if (!repo) return { ok: false, error: 'Не указан репозиторий для релиза.' };
      const res = await createRelease(repo.id, {
        tagName: p.tagName || 'v0.34.0-rc1',
        name: p.name || 'Draft Release',
        body: p.body || 'Подготовлено Antigravity AI.',
        draft: p.draft !== false,
        prerelease: Boolean(p.prerelease)
      }, c);
      appendAudit(c, 'ai.create_release_draft', repo.fullName + '@' + (p.tagName || ''), res.ok ? 'ok' : 'error', aiActor);
      return res.ok
        ? { ok: true, message: 'Создан черновик релиза ' + res.release.tagName + ' в ' + repo.fullName + '.', result: res }
        : res;
    }

    return { ok: false, error: 'Неизвестное AI-действие: ' + actionId };
  }

  function exportWorkspaceConfig(ctx) {
    const c = resolveCtx(ctx);
    const perms = getPermissions(c);
    const accounts = getVisibleAccounts(c).map(function (a) {
      return {
        id: a.id,
        handle: a.handle,
        label: a.label,
        mode: a.mode,
        tokenMasked: a.tokenMasked,
        hasToken: a.hasToken,
        serverIds: a.serverIds,
        aiPolicy: a.aiPolicy,
        allowedRoles: a.allowedRoles,
        scopes: a.scopes
      };
    });
    const repos = getVisibleRepos(c).map(function (r) {
      return {
        id: r.id,
        accountId: r.accountId,
        fullName: r.fullName,
        htmlUrl: r.htmlUrl,
        category: r.category,
        defaultBranch: r.defaultBranch,
        currentTag: r.currentTag,
        serverIds: r.serverIds,
        aiPolicy: getEffectiveAiPolicy(r),
        allowedRoles: r.allowedRoles,
        pluginJar: r.pluginJar || undefined,
        targetServerPath: r.targetServerPath || undefined
      };
    });

    return {
      generator: 'Hub Laconio GitHub Hub v0.34.0',
      exportedAt: nowIso(),
      securityNote: 'Raw Personal Access Tokens are strictly excluded from workspace exports.',
      exportedByRole: perms.roleId,
      accounts: accounts,
      repositories: repos
    };
  }

  // =========================================================================
  // Snapshot Export / Import & Initialization
  // =========================================================================

  function exportSnapshot() {
    const st = ensureState();
    const copy = sanitizeState(st);
    // Explicitly note stripped tokens so no secrets ever leave localStorage in snapshots
    copy.accounts = copy.accounts.map(function (a) {
      a.token = '';
      if (a.mode === 'live') {
        a.mode = 'demo';
        a.status = 'demo';
      }
      return a;
    });
    return copy;
  }

  function importSnapshot(snapshot, ctx) {
    if (!snapshot || typeof snapshot !== 'object') {
      return { ok: false, error: 'Некорректный формат снапшота GitHub Hub.' };
    }
    const c = resolveCtx(ctx);
    // Preserve any existing live tokens for matching account IDs when importing sanitized snapshot
    const prevTokens = {};
    if (_state && Array.isArray(_state.accounts)) {
      _state.accounts.forEach(function (a) {
        if (a.id && a.token) prevTokens[a.id] = { token: a.token, mode: a.mode };
      });
    }
    _state = normalizeState(snapshot, c);
    _state.accounts.forEach(function (a) {
      if (!a.token && prevTokens[a.id]) {
        a.token = prevTokens[a.id].token;
        a.mode = prevTokens[a.id].mode;
      }
    });
    setupPollingTimer(c);
    notifyHostBadges(c);
    emitChange('snapshot.import');
    return { ok: true };
  }

  function init(ctx) {
    const c = resolveCtx(ctx);
    ensureState(c);
    if (!_initialized) {
      _initialized = true;
      setupPollingTimer(c);
    }
    notifyHostBadges(c);
    return sanitizeState(_state);
  }

  function getState() {
    return sanitizeState(ensureState());
  }

  function getAccountById(accountId) {
    return sanitizeAccount(findRawAccount(accountId));
  }

  function getRepoById(repoId) {
    const r = findRawRepo(repoId);
    return r ? clone(r) : null;
  }

  function getAuditLog(ctx, limit) {
    const st = ensureState(ctx);
    const max = Number(limit) > 0 ? Number(limit) : 50;
    return clone((st.auditLog || []).slice(0, max));
  }

  function setSelectedRepo(repoId, filePath) {
    const st = ensureState();
    const repo = findRawRepo(repoId);
    if (!repo) return false;
    st.selectedRepoId = repo.id;
    if (typeof filePath === 'string') {
      st.selectedFilePath = filePath;
    } else if (repo.tree && repo.tree[0]) {
      st.selectedFilePath = repo.tree[0].path;
    }
    emitChange('repo.select');
    return true;
  }

  function setActiveBranch(repoId, branchName) {
    const repo = findRawRepo(repoId);
    if (!repo || !branchName) return false;
    repo.activeBranch = String(branchName);
    emitChange('branch.select');
    return true;
  }

  // =========================================================================
  // Public API Export
  // =========================================================================

  const api = {
    STORAGE_KEY: STORAGE_KEY,
    AI_POLICIES: AI_POLICIES,
    REPO_CATEGORIES: REPO_CATEGORIES,
    POLLING_OPTIONS: POLLING_OPTIONS,

    init: init,
    getState: getState,
    subscribe: subscribe,
    maskToken: maskToken,
    computeSimpleDiff: computeSimpleDiff,

    // RBAC & Access Policies
    getPermissions: getPermissions,
    canAccessAccount: canAccessAccount,
    canAccessRepo: canAccessRepo,
    getEffectiveAiPolicy: getEffectiveAiPolicy,
    getVisibleAccounts: getVisibleAccounts,
    getVisibleRepos: getVisibleRepos,

    // Accounts
    getAccountById: getAccountById,
    addAccount: addAccount,
    updateAccount: updateAccount,
    removeAccount: removeAccount,
    setActiveAccount: setActiveAccount,
    testAccountConnection: testAccountConnection,
    syncAccountRepos: syncAccountRepos,

    // Repositories & Git Operations
    getRepoById: getRepoById,
    setSelectedRepo: setSelectedRepo,
    setActiveBranch: setActiveBranch,
    addRepo: addRepo,
    updateRepoAccess: updateRepoAccess,
    removeRepo: removeRepo,
    fetchRepoDetails: fetchRepoDetails,
    fetchFileContent: fetchFileContent,
    commitFileChange: commitFileChange,
    createBranch: createBranch,
    createIssue: createIssue,
    createPullRequest: createPullRequest,
    mergePullRequest: mergePullRequest,
    commentOnPrOrIssue: commentOnPrOrIssue,
    triggerOrRerunWorkflow: triggerOrRerunWorkflow,
    createRelease: createRelease,
    syncPluginToServer: syncPluginToServer,

    // Live Monitoring & Audit
    syncMonitoringNow: syncMonitoringNow,
    setPollingInterval: setPollingInterval,
    markAlertsRead: markAlertsRead,
    getAlertCount: getAlertCount,
    getSummary: getSummary,
    getFeed: getFeed,
    getAuditLog: getAuditLog,

    // Antigravity AI & Neural Agents Bridge
    aiBridge: {
      getContext: buildAiContext,
      handlePrompt: handleAiPrompt,
      executeAction: executeAiAction
    },
    exportWorkspaceConfig: exportWorkspaceConfig,

    // Snapshots
    exportSnapshot: exportSnapshot,
    importSnapshot: importSnapshot
  };

  if (typeof global !== 'undefined') {
    global.LaconioGitHubCore = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
