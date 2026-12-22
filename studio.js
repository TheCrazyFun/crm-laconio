/* ==========================================================================
   Hub Laconio — Studio, Resource Warehouse, Tools & Labs Module (v0.28.0)
   Exposes window.LaconioStudio = {
     render(container, ctx), destroy(), openTab(tabId),
     openExportModal(), exportSnapshot(), importSnapshot(snapshot)
   }
   Consumes window.LaconioStudioData, window.LaconioAISplit + ctx from app.js
   ========================================================================== */

(function () {
  'use strict';

  const LABS_VIEW_STORAGE_KEY = 'laconio_studio_labs_view_v1';

  const FALLBACK_WAREHOUSE_SCOPES = [
    { id: 'all', label: 'Все ресурсы', shortLabel: 'Все' },
    { id: 'ready', label: 'Готово к работе', shortLabel: 'Готово' },
    { id: 'with_source', label: 'С исходниками', shortLabel: 'Исходники' },
    { id: 'pinned', label: 'Закреплённые', shortLabel: 'Закреплённые' }
  ];

  const FALLBACK_ASSET_TYPES = [
    { id: 'texture', label: 'Текстуры', shortLabel: 'Текстуры', icon: 'layers', color: '#f59e0b' },
    { id: 'model', label: '3D-модели', shortLabel: '3D', icon: 'cube', color: '#7b68ee' },
    { id: 'sprite', label: 'Спрайты', shortLabel: 'Спрайты', icon: 'image', color: '#ec4899' },
    { id: 'code', label: 'Код и скрипты', shortLabel: 'Код', icon: 'code', color: '#10b981' },
    { id: 'plugin', label: 'Плагины', shortLabel: 'Плагины', icon: 'plug', color: '#22c55e' },
    { id: 'resourcepack', label: 'Ресурс-паки', shortLabel: 'РП', icon: 'package', color: '#a855f7' },
    { id: 'mod', label: 'Моды', shortLabel: 'Моды', icon: 'blocks', color: '#06b6d4' },
    { id: 'file', label: 'Файлы / PNG', shortLabel: 'Файлы', icon: 'file', color: '#94a3b8' },
    { id: 'prompt', label: 'Промпты / ИИ', shortLabel: 'Промпты', icon: 'sparkles', color: '#8b5cf6' },
    { id: 'web', label: 'Сайты / Модули', shortLabel: 'Веб', icon: 'globe', color: '#0ea5e9' },
    { id: 'link', label: 'Ссылки', shortLabel: 'Ссылки', icon: 'link', color: '#f97316' },
    { id: 'audio', label: 'Аудио / VFX', shortLabel: 'Аудио/VFX', icon: 'music', color: '#fb7185' },
    { id: 'config', label: 'Конфиги', shortLabel: 'Конфиги', icon: 'sliders', color: '#14b8a6' }
  ];

  const FALLBACK_ASSET_STATUSES = [
    { id: 'ready', label: 'Готово к работе', shortLabel: 'Готово', color: '#22c55e' },
    { id: 'wip', label: 'В работе', shortLabel: 'В работе', color: '#f59e0b' },
    { id: 'draft', label: 'Черновик', shortLabel: 'Черновик', color: '#94a3b8' },
    { id: 'archive', label: 'Архив', shortLabel: 'Архив', color: '#64748b' }
  ];

  const FALLBACK_SORT_OPTIONS = [
    { id: 'newest', label: 'Сначала новые' },
    { id: 'pinned', label: 'Сначала закреплённые' },
    { id: 'title', label: 'По названию' },
    { id: 'type', label: 'По типу' }
  ];

  const FALLBACK_CHANNELS = [
    { id: 'blender', label: 'Blender', color: '#ea7600' },
    { id: 'figma', label: 'Figma', color: '#a259ff' },
    { id: 'vscode', label: 'VS Code', color: '#007acc' },
    { id: 'antigravity', label: 'Antigravity', color: '#7b68ee' },
    { id: 'minecraft', label: 'Minecraft', color: '#22c55e' },
    { id: 'unity', label: 'Unity', color: '#64748b' },
    { id: 'web', label: 'Web', color: '#06b6d4' }
  ];

  const FALLBACK_EXPORT_TARGETS = [
    'Blender',
    '3Ds Max',
    'Cinema 4D',
    'Maya',
    'Figma',
    'VS Code',
    'Blockbench',
    'Unity',
    'Другое (место на диске)',
    'Другое (порт сокета)'
  ];

  const FALLBACK_LAB_TYPES = [
    { id: 'server', label: 'Сервер', shortLabel: 'Сервер', color: '#f59e0b' },
    { id: 'plugin', label: 'Плагин', shortLabel: 'Плагин', color: '#10b981' },
    { id: 'minigame', label: 'Мини-игра', shortLabel: 'Мини-игра', color: '#ec4899' },
    { id: 'resourcepack', label: 'Ресурс-пак', shortLabel: 'РП', color: '#8b5cf6' },
    { id: 'bot', label: 'Бот', shortLabel: 'Бот', color: '#38bdf8' },
    { id: 'mechanic', label: 'Механика', shortLabel: 'Механика', color: '#f43f5e' },
    { id: 'mod', label: 'Мод', shortLabel: 'Мод', color: '#06b6d4' },
    { id: 'other', label: 'Другое', shortLabel: 'Другое', color: '#94a3b8' }
  ];

  const FALLBACK_LAB_STAGES = [
    { id: 'concept', label: 'Концепт', shortLabel: 'Концепт', color: '#94a3b8', order: 1 },
    { id: 'in_dev', label: 'В разработке', shortLabel: 'В разработке', color: '#38bdf8', order: 2 },
    { id: 'ready_test', label: 'Готово к тесту', shortLabel: 'К тесту', color: '#f59e0b', order: 3 },
    { id: 'beta_test', label: 'Бета-тест', shortLabel: 'Бета-тест', color: '#a855f7', order: 4 },
    { id: 'released', label: 'Релиз', shortLabel: 'Релиз', color: '#22c55e', order: 5 }
  ];

  const FALLBACK_LAB_MOD_STATUSES = [
    { id: 'pending_review', label: 'На модерации', shortLabel: 'На модерации', color: '#f59e0b' },
    { id: 'approved', label: 'Опубликовано', shortLabel: 'Опубликовано', color: '#22c55e' },
    { id: 'changes_requested', label: 'Требуются правки', shortLabel: 'На доработке', color: '#f97316' },
    { id: 'rejected', label: 'Отклонено', shortLabel: 'Отклонено', color: '#ef4444' }
  ];

  const FALLBACK_LAB_ICONS = [
    { id: 'server', emoji: '🖥️', label: 'Сервер' },
    { id: 'plugin', emoji: '🔌', label: 'Плагин' },
    { id: 'game', emoji: '🎮', label: 'Мини-игра' },
    { id: 'pack', emoji: '📦', label: 'Ресурс-пак' },
    { id: 'bot', emoji: '🤖', label: 'Бот' },
    { id: 'sword', emoji: '⚔️', label: 'Механика' },
    { id: 'mod', emoji: '🧱', label: 'Мод' },
    { id: 'flask', emoji: '🧪', label: 'Эксперимент' },
    { id: 'rocket', emoji: '🚀', label: 'Запуск' },
    { id: 'fire', emoji: '🔥', label: 'Ивент' },
    { id: 'gem', emoji: '💎', label: 'Артефакт' },
    { id: 'shield', emoji: '🛡️', label: 'Защита' },
    { id: 'map', emoji: '🗺️', label: 'Локация' },
    { id: 'bolt', emoji: '⚡', label: 'Производительность' }
  ];

  const FALLBACK_ROLES = [
    { id: 'owner', name: 'Владелец', color: '#f59e0b', badge: 'OWNER' },
    { id: 'partner', name: 'Партнёр', color: '#a855f7', badge: 'PARTNER' },
    { id: 'coder', name: 'Кодер', color: '#38bdf8', badge: 'DEV' },
    { id: 'designer', name: 'Дизайнер', color: '#ec4899', badge: 'DESIGN' },
    { id: 'moderator', name: 'Модератор', color: '#10b981', badge: 'MOD' }
  ];

  const LAB_ACCENT_PRESETS = ['#7b68ee', '#f59e0b', '#10b981', '#ec4899', '#38bdf8', '#f43f5e', '#8b5cf6', '#06b6d4', '#84cc16'];

  const LAB_GRID_PRESETS = [3, 4, 6, 8, 10];

  const LAB_COMMENT_REACTIONS = ['👍', '🔥', '❤️', '👀'];

  const MODELS_LIST = [
    'Gemini 4 Neon',
    'Gemini 3.5 Pro',
    'Claude Sonnet 4',
    'GPT-4o'
  ];

  const EFFORTS_LIST = ['Low', 'Medium', 'High'];

  const TABS = [
    { id: 'catalog', label: 'Склад', icon: 'warehouse' },
    { id: 'library', label: 'Библиотека', icon: 'bookmark' },
    { id: 'tools', label: 'Инструменты', icon: 'wrench' },
    { id: 'prompts', label: 'Промпты/ИИ', icon: 'sparkles' },
    { id: 'kb', label: 'База знаний', icon: 'book' },
    { id: 'labs', label: 'Labs', icon: 'flask' }
  ];

  /* ------------------------------------------------------------------------
     Persisted Labs View Preference
     ------------------------------------------------------------------------ */
  function loadLabsViewPref() {
    try {
      const raw = window.localStorage.getItem(LABS_VIEW_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const layout = parsed && ['list-1', 'list-2', 'grid'].includes(parsed.layout) ? parsed.layout : 'grid';
        const cols = parsed && Number.isFinite(Number(parsed.cols))
          ? Math.max(3, Math.min(10, Math.round(Number(parsed.cols))))
          : 3;
        return { layout, cols };
      }
    } catch (_e) { /* noop */ }
    return { layout: 'grid', cols: 3 };
  }

  function saveLabsViewPref(layout, cols) {
    try {
      window.localStorage.setItem(LABS_VIEW_STORAGE_KEY, JSON.stringify({ layout, cols }));
    } catch (_e) { /* noop */ }
  }

  /* ------------------------------------------------------------------------
     Module runtime state
     ------------------------------------------------------------------------ */
  let rootContainer = null;
  let currentCtx = {};
  let boundHandlers = [];
  const initialLabsView = loadLabsViewPref();

  const ui = {
    activeTab: 'catalog',
    search: '',
    megaOpen: false,
    mobileSidebarOpen: false,

    // Warehouse / Catalog filters
    catScope: 'all', // 'all' | 'ready' | 'with_source' | 'pinned'
    catChannel: 'all',
    catType: 'all',
    catStatus: 'all',
    catSort: 'newest', // 'newest' | 'pinned' | 'title' | 'type'

    // Library filters
    libScope: 'all', // 'all' | 'disk'
    libCollection: 'all',
    libType: 'all',
    libStyle: 'all',
    libFormat: 'all',
    libChannel: 'all',
    libSort: 'newest', // 'newest' | 'pinned' | 'title' | 'type'

    // Tools
    toolFilter: 'all', // 'all' | 'embed' | 'uri' | 'ai' | 'external'
    activeEmbedToolId: null,
    embedFrameNonce: 0,
    embedNoticeDismissed: false,

    // Prompts & AI Constructor
    promptCategory: 'all',
    selectedPromptId: null,
    selectedAgentId: null,
    builderModel: 'Gemini 4 Neon',
    builderEffort: 'High',
    builderVars: {},
    builderAttachAssetId: '',

    // KB Mirror
    kbMode: 'kb', // 'kb' | 'snippets'
    kbCategory: 'all',
    selectedKbArticleId: null,
    selectedSnippetId: null,

    // Labs (Spaces, Moderation, Flexible Views, Detail & Comments)
    labSpaceId: 'general',
    labSubTab: 'published', // 'published' | 'moderation' | 'mine'
    labModFilter: 'all', // 'all' | 'pending_review' | 'changes_requested' | 'rejected'
    labTypeFilter: 'all',
    labStageFilter: 'all',
    labLayout: initialLabsView.layout, // 'list-1' | 'list-2' | 'grid'
    labGridCols: initialLabsView.cols, // 3..10
    labReplyToId: null,
    labEditingCommentId: null,
    labCommentDraft: '',
    labModInlineId: null, // inline moderation note target in queue
    labModInlineDecision: null, // 'changes_requested' | 'rejected'

    // Active modal
    modal: null, // null | { type, id?, draftPreview?, draftIcon?, draftAccent?, draftLinks? }
    exportTab: 'export' // 'export' | 'transfer'
  };

  /* ------------------------------------------------------------------------
     Utilities & Data bridge helpers
     ------------------------------------------------------------------------ */
  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getDataApi() {
    return window.LaconioStudioData || null;
  }

  function getAISplitApi() {
    return window.LaconioAISplit || null;
  }

  function getStateSafe() {
    const api = getDataApi();
    if (api && typeof api.getState === 'function') {
      const st = api.getState() || {};
      return {
        assets: Array.isArray(st.assets) ? st.assets : [],
        tools: Array.isArray(st.tools) ? st.tools : [],
        exportSettings: st.exportSettings || {
          targetApp: 'Blender',
          exportPath: 'D:/Laconio/Assets',
          socketPort: '28888',
          autoFormat: 'auto',
          includeMetaJson: true,
          copyCodeOnExport: true
        },
        prompts: Array.isArray(st.prompts) ? st.prompts : [],
        agents: Array.isArray(st.agents) ? st.agents : [],
        labSpaces: Array.isArray(st.labSpaces) ? st.labSpaces : [],
        labs: Array.isArray(st.labs) ? st.labs : []
      };
    }
    return {
      assets: [],
      tools: [],
      exportSettings: {
        targetApp: 'Blender',
        exportPath: 'D:/Laconio/Assets',
        socketPort: '28888',
        autoFormat: 'auto',
        includeMetaJson: true,
        copyCodeOnExport: true
      },
      prompts: [],
      agents: [],
      labSpaces: [],
      labs: []
    };
  }

  function getHubRoles() {
    const raw = (currentCtx && currentCtx.state && Array.isArray(currentCtx.state.roles) && currentCtx.state.roles)
      || (currentCtx && Array.isArray(currentCtx.roles) && currentCtx.roles)
      || FALLBACK_ROLES;
    return raw.map((r) => ({
      id: r.id,
      name: r.name || r.id,
      color: r.color || '#7b68ee',
      badge: r.badge || String(r.id || '').toUpperCase(),
      perms: r.perms || {}
    }));
  }

  function getHubMembers() {
    const users = (currentCtx && currentCtx.state && Array.isArray(currentCtx.state.users) && currentCtx.state.users)
      || (currentCtx && Array.isArray(currentCtx.members) && currentCtx.members)
      || (currentCtx && Array.isArray(currentCtx.users) && currentCtx.users)
      || [];
    return users.filter((u) => u && !u.isAI);
  }

  function findRoleMeta(roleId) {
    const key = String(roleId || 'member').toLowerCase();
    const roles = getHubRoles();
    const found = roles.find((r) => String(r.id || '').toLowerCase() === key);
    if (found) return found;
    if (key === 'admin' || key === 'lead_dev') {
      return { id: key, name: key === 'admin' ? 'Админ' : 'Lead Dev', color: '#7b68ee', badge: key.toUpperCase() };
    }
    return { id: key, name: key === 'member' ? 'Участник' : key, color: '#64748b', badge: key.toUpperCase() };
  }

  function getActorContext() {
    const liveState = currentCtx && currentCtx.state ? currentCtx.state : null;
    const roleId = String(
      (liveState && liveState.activeRoleId) ||
      (currentCtx && (currentCtx.activeRoleId || currentCtx.currentRoleId)) ||
      ''
    ).trim();

    let user = null;
    const members = getHubMembers();
    if (roleId && members.length) {
      user = members.find((u) => u.roleId === roleId) || null;
    }
    if (!user && currentCtx && currentCtx.currentUser) {
      user = currentCtx.currentUser;
    }

    // Safe read-only fallback from window.LaconioAuth / LaconioAuthCore
    let authUser = null;
    try {
      const authApi = window.LaconioAuth || window.LaconioAuthCore || null;
      if (authApi && typeof authApi.getCurrentAccount === 'function') {
        authUser = authApi.getCurrentAccount();
      } else if (authApi && typeof authApi.getActiveAccount === 'function') {
        authUser = authApi.getActiveAccount();
      }
    } catch (_e) { /* noop */ }

    const effectiveRole = String(
      roleId ||
      (user && (user.roleId || user.role)) ||
      (authUser && (authUser.roleId || authUser.role)) ||
      'member'
    ).toLowerCase();

    const roleMeta = findRoleMeta(effectiveRole);
    const name =
      (user && user.name) ||
      (authUser && (authUser.displayName || authUser.name || authUser.username)) ||
      (currentCtx && currentCtx.userProfile && currentCtx.userProfile.name) ||
      roleMeta.name ||
      'Участник Laconio';
    const id = (user && user.id) || (authUser && authUser.id) || `role-${effectiveRole}`;
    const extraRoleIds = (user && Array.isArray(user.extraRoleIds)) ? user.extraRoleIds : [];

    return {
      id,
      accountId: (authUser && authUser.id) || id,
      name,
      role: effectiveRole,
      roleId: effectiveRole,
      extraRoleIds,
      roleName: roleMeta.name,
      roleColor: roleMeta.color,
      roleBadge: roleMeta.badge,
      isOwner: effectiveRole === 'owner',
      perms: roleMeta.perms || {}
    };
  }

  function normalizeList(raw, fallback) {
    if (!raw) return fallback;
    if (Array.isArray(raw)) {
      return raw.map((item) => {
        if (typeof item === 'string') return { id: item, label: item, short: item, color: '#7b68ee' };
        return {
          id: item.id || item.key || item.value || item.name || item.label,
          label: item.label || item.name || item.title || item.id,
          short: item.shortLabel || item.short || item.label || item.name || item.id,
          color: item.color || item.accentColor || '#7b68ee',
          icon: item.icon || item.iconKey || '',
          description: item.description || '',
          order: item.order || 0
        };
      });
    }
    if (typeof raw === 'object') {
      return Object.keys(raw).map((k) => {
        const v = raw[k];
        if (typeof v === 'string') return { id: k, label: v, short: v, color: '#7b68ee' };
        return {
          id: v.id || k,
          label: v.label || v.name || v.title || k,
          short: v.shortLabel || v.short || v.label || v.name || k,
          color: v.color || v.accentColor || '#7b68ee',
          icon: v.icon || v.iconKey || '',
          description: v.description || '',
          order: v.order || 0
        };
      });
    }
    return fallback;
  }

  function getWarehouseScopes() {
    const api = getDataApi();
    return normalizeList(api && api.WAREHOUSE_SCOPES, FALLBACK_WAREHOUSE_SCOPES);
  }

  function getAssetTypes() {
    const api = getDataApi();
    return normalizeList(api && api.ASSET_TYPES, FALLBACK_ASSET_TYPES);
  }

  function getAssetStatuses() {
    const api = getDataApi();
    return normalizeList(api && api.ASSET_STATUSES, FALLBACK_ASSET_STATUSES);
  }

  function getAssetSortOptions() {
    const api = getDataApi();
    return normalizeList(api && api.ASSET_SORT_OPTIONS, FALLBACK_SORT_OPTIONS);
  }

  function getChannels() {
    const api = getDataApi();
    return normalizeList(api && api.CHANNELS, FALLBACK_CHANNELS);
  }

  function getExportTargets() {
    const api = getDataApi();
    const raw = api && api.EXPORT_TARGETS;
    if (Array.isArray(raw) && raw.length) {
      return raw.map((x) => (typeof x === 'string' ? x : (x.label || x.name || x.id)));
    }
    return FALLBACK_EXPORT_TARGETS;
  }

  function getLabTypes() {
    const api = getDataApi();
    return normalizeList(api && api.LAB_TYPES, FALLBACK_LAB_TYPES);
  }

  function getLabStages() {
    const api = getDataApi();
    return normalizeList(api && api.LAB_STAGES, FALLBACK_LAB_STAGES);
  }

  function getLabModStatuses() {
    const api = getDataApi();
    return normalizeList(api && api.LAB_MODERATION_STATUSES, FALLBACK_LAB_MOD_STATUSES);
  }

  function getLabIcons() {
    const api = getDataApi();
    return (api && Array.isArray(api.LAB_ICONS) && api.LAB_ICONS.length) ? api.LAB_ICONS : FALLBACK_LAB_ICONS;
  }

  function findTypeMeta(typeId) {
    return getAssetTypes().find((t) => t.id === typeId) || { id: typeId || 'other', label: typeId || 'Ресурс', short: typeId || 'Ресурс', color: '#7b68ee' };
  }

  function findStatusMeta(statusId) {
    return getAssetStatuses().find((s) => s.id === statusId) || { id: 'ready', label: 'Готово', short: 'Готово', color: '#22c55e' };
  }

  function findChannelMeta(chId) {
    return getChannels().find((c) => c.id === chId) || { id: chId || 'web', label: chId || 'Web', color: '#64748b' };
  }

  function findLabTypeMeta(typeId) {
    return getLabTypes().find((t) => t.id === typeId) || { id: typeId || 'other', label: 'Эксперимент', short: 'Фича', color: '#7b68ee' };
  }

  function findLabStageMeta(stageId) {
    return getLabStages().find((s) => s.id === stageId) || { id: 'concept', label: 'Концепт', short: 'Концепт', color: '#94a3b8' };
  }

  function findLabModMeta(modId) {
    return getLabModStatuses().find((m) => m.id === modId) || { id: 'approved', label: 'Опубликовано', short: 'Опубликовано', color: '#22c55e' };
  }

  function notify(msg, type) {
    if (currentCtx && typeof currentCtx.showToast === 'function') {
      currentCtx.showToast(msg, type || 'info');
    } else if (typeof window.showToast === 'function') {
      window.showToast(msg, type || 'info');
    }
  }

  function copyToClipboard(text, successMsg) {
    const value = String(text || '');
    if (!value) {
      notify('Нет содержимого для копирования', 'warning');
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(
        () => notify(successMsg || 'Скопировано в буфер обмена', 'success'),
        () => fallbackCopy(value, successMsg)
      );
    } else {
      fallbackCopy(value, successMsg);
    }
  }

  function fallbackCopy(value, successMsg) {
    try {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      notify(successMsg || 'Скопировано в буфер обмена', 'success');
    } catch (_e) {
      notify('Не удалось скопировать автоматически', 'error');
    }
  }

  function downloadJsonFile(filename, dataObj) {
    try {
      const blob = new Blob([JSON.stringify(dataObj, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (_e) {
      notify('Ошибка при сохранении файла', 'error');
    }
  }

  function safeUrl(url) {
    const s = String(url || '').trim();
    if (!s) return '';
    if (/^(javascript|vbscript|file):/i.test(s)) return '';
    if (/^data:image\/(png|jpe?g|webp|gif|svg\+xml)/i.test(s)) return s;
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) return s;
    return '';
  }

  function formatDateTime(iso) {
    if (!iso) return 'Недавно';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso).slice(0, 16);
    const pad = (n) => (n < 10 ? '0' + n : '' + n);
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatShortDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
    const pad = (n) => (n < 10 ? '0' + n : '' + n);
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
  }

  function initialsOf(name) {
    const parts = String(name || 'L').trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return String(parts[0] || 'L').slice(0, 2).toUpperCase();
  }

  function highlightCode(rawCode) {
    const code = String(rawCode || '');
    if (!code) return '';
    const escaped = esc(code);
    return escaped
      .split('\n')
      .map((line) => {
        if (/^\s*(#|\/\/)/.test(line)) {
          return `<span class="st-tok-com">${line}</span>`;
        }
        let out = line;
        out = out.replace(/(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;)/g, '<span class="st-tok-str">$1</span>');
        out = out.replace(/^(\s*)([a-zA-Z0-9_\-.]+)(\s*:)/, '$1<span class="st-tok-key">$2</span>$3');
        out = out.replace(/\b(const|let|var|function|return|async|await|export|import|if|else|for|true|false|null)\b/g, '<span class="st-tok-kw">$1</span>');
        out = out.replace(/(:\s*|\s)(-?\d+(?:\.\d+)?)\b/g, '$1<span class="st-tok-num">$2</span>');
        return out;
      })
      .join('\n');
  }

  /* ------------------------------------------------------------------------
     Permission Bridge (delegates cleanly to studio-data.js)
     ------------------------------------------------------------------------ */
  function canCreateSpace(actor) {
    const api = getDataApi();
    if (api && typeof api.canCreateLabSpace === 'function') return !!api.canCreateLabSpace(actor);
    return ['owner', 'admin', 'partner', 'lead_dev'].includes(actor.role);
  }

  function canAccessSpace(space, actor) {
    const api = getDataApi();
    if (api && typeof api.canAccessLabSpace === 'function') return !!api.canAccessLabSpace(space, actor);
    return true;
  }

  function canPublishInSpace(space, actor) {
    const api = getDataApi();
    if (api && typeof api.canPublishInLabSpace === 'function') return !!api.canPublishInLabSpace(space, actor);
    return ['owner', 'admin', 'partner', 'lead_dev'].includes(actor.role);
  }

  function canModerateSpace(space, actor) {
    const api = getDataApi();
    if (api && typeof api.canModerateLabSpace === 'function') return !!api.canModerateLabSpace(space, actor);
    return ['owner', 'admin', 'partner', 'lead_dev'].includes(actor.role);
  }

  function canEditLab(item, actor) {
    const api = getDataApi();
    if (api && typeof api.canEditLabItem === 'function') return !!api.canEditLabItem(item, actor);
    return canModerateSpace(item && item.spaceId, actor) || (item && item.authorId === actor.id);
  }

  function getAccessibleSpaces(state, actor) {
    const api = getDataApi();
    if (api && typeof api.getAccessibleLabSpaces === 'function') {
      const list = api.getAccessibleLabSpaces(actor);
      if (Array.isArray(list) && list.length) return list;
    }
    return (state.labSpaces || []).filter((sp) => canAccessSpace(sp, actor));
  }

  function getPendingCount(state, spaceId) {
    const api = getDataApi();
    if (api && typeof api.getPendingModerationCount === 'function') {
      return api.getPendingModerationCount(spaceId);
    }
    return (state.labs || []).filter((l) => l.moderationStatus === 'pending_review' && (!spaceId || l.spaceId === spaceId)).length;
  }

  /* ------------------------------------------------------------------------
     Crisp inline SVG icon library
     ------------------------------------------------------------------------ */
  function icon(name, size) {
    const s = size || 16;
    const p = `width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"`;
    switch (name) {
      case 'warehouse':
        return `<svg ${p}><path d="M3 21V9l9-5 9 5v12"/><path d="M7 21v-8h10v8"/><path d="M10 13v8"/><path d="M14 13v8"/><path d="M7 17h10"/></svg>`;
      case 'grid':
        return `<svg ${p}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`;
      case 'list':
        return `<svg ${p}><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>`;
      case 'columns':
        return `<svg ${p}><rect x="3" y="4" width="8" height="16" rx="1.5"/><rect x="13" y="4" width="8" height="16" rx="1.5"/></svg>`;
      case 'split':
        return `<svg ${p}><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="3" x2="12" y2="21"/></svg>`;
      case 'maximize':
        return `<svg ${p}><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`;
      case 'bookmark':
        return `<svg ${p}><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`;
      case 'bookmark-fill':
        return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`;
      case 'wrench':
        return `<svg ${p}><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`;
      case 'sparkles':
        return `<svg ${p}><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z"/></svg>`;
      case 'book':
        return `<svg ${p}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`;
      case 'flask':
        return `<svg ${p}><path d="M9 3h6"/><path d="M10 3v6.5L4.5 19A2 2 0 0 0 6.2 22h11.6a2 2 0 0 0 1.7-3L14 9.5V3"/><path d="M7.5 15h9"/></svg>`;
      case 'search':
        return `<svg ${p}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
      case 'plus':
        return `<svg ${p}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;
      case 'settings':
        return `<svg ${p}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
      case 'chevron-down':
        return `<svg ${p}><polyline points="6 9 12 15 18 9"/></svg>`;
      case 'copy':
        return `<svg ${p}><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
      case 'external':
        return `<svg ${p}><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`;
      case 'download':
        return `<svg ${p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;
      case 'upload':
        return `<svg ${p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`;
      case 'refresh':
        return `<svg ${p}><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`;
      case 'close':
        return `<svg ${p}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
      case 'edit':
        return `<svg ${p}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
      case 'trash':
        return `<svg ${p}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`;
      case 'pin':
        return `<svg ${p}><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>`;
      case 'code':
        return `<svg ${p}><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`;
      case 'cube':
        return `<svg ${p}><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`;
      case 'image':
        return `<svg ${p}><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`;
      case 'layers':
        return `<svg ${p}><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`;
      case 'music':
        return `<svg ${p}><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;
      case 'plug':
        return `<svg ${p}><path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a6 6 0 0 1-12 0V8z"/></svg>`;
      case 'package':
        return `<svg ${p}><path d="M16.5 9.4l-9-5.19"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`;
      case 'blocks':
        return `<svg ${p}><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><path d="M14 4h6v6h-6z"/></svg>`;
      case 'file':
        return `<svg ${p}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`;
      case 'globe':
        return `<svg ${p}><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`;
      case 'link':
        return `<svg ${p}><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;
      case 'message':
        return `<svg ${p}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`;
      case 'reply':
        return `<svg ${p}><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>`;
      case 'shield':
        return `<svg ${p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`;
      case 'lock':
        return `<svg ${p}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;
      case 'server':
        return `<svg ${p}><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>`;
      case 'send':
        return `<svg ${p}><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`;
      case 'sliders':
        return `<svg ${p}><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>`;
      case 'terminal':
        return `<svg ${p}><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`;
      case 'zap':
        return `<svg ${p}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;
      case 'check':
        return `<svg ${p}><polyline points="20 6 9 17 4 12"/></svg>`;
      case 'alert':
        return `<svg ${p}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
      default:
        return `<svg ${p}><circle cx="12" cy="12" r="9"/></svg>`;
    }
  }

  function typeIconName(typeId) {
    switch (typeId) {
      case 'model':
      case '3d':
        return 'cube';
      case 'sprite':
      case 'sprites':
        return 'image';
      case 'texture':
      case 'textures':
        return 'layers';
      case 'code':
        return 'code';
      case 'plugin':
        return 'plug';
      case 'resourcepack':
        return 'package';
      case 'mod':
        return 'blocks';
      case 'file':
        return 'file';
      case 'prompt':
        return 'sparkles';
      case 'web':
        return 'globe';
      case 'link':
        return 'link';
      case 'audio':
      case 'audio_vfx':
        return 'music';
      case 'config':
        return 'sliders';
      default:
        return 'layers';
    }
  }

  function fallbackPreviewSvg(title, color) {
    const c = color || '#7b68ee';
    const label = esc((title || 'Laconio Resource').slice(0, 24));
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#181b26"/><stop offset="100%" stop-color="${c}"/></linearGradient></defs><rect width="640" height="400" fill="url(#g)"/><circle cx="520" cy="90" r="110" fill="#ffffff" fill-opacity="0.08"/><rect x="44" y="290" width="240" height="36" rx="10" fill="#000000" fill-opacity="0.35"/><text x="60" y="314" fill="#ffffff" font-family="system-ui,sans-serif" font-size="16" font-weight="600">${label}</text></svg>`
    )}`;
  }

  function emptyGlassCubeSvg() {
    return `<svg class="st-empty-art" width="120" height="108" viewBox="0 0 132 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="stGlassTop" x1="22" y1="14" x2="110" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#7b68ee" stop-opacity="0.55"/>
          <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.25"/>
        </linearGradient>
        <linearGradient id="stGlassLeft" x1="22" y1="42" x2="66" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#7b68ee" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="#4f46e5" stop-opacity="0.08"/>
        </linearGradient>
        <linearGradient id="stGlassRight" x1="110" y1="42" x2="66" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="#7b68ee" stop-opacity="0.1"/>
        </linearGradient>
      </defs>
      <ellipse cx="66" cy="108" rx="44" ry="8" fill="currentColor" fill-opacity="0.1"/>
      <polygon points="66,14 110,38 66,62 22,38" fill="url(#stGlassTop)" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.5"/>
      <polygon points="22,38 66,62 66,104 22,80" fill="url(#stGlassLeft)" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.5"/>
      <polygon points="110,38 66,62 66,104 110,80" fill="url(#stGlassRight)" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.5"/>
      <circle cx="66" cy="54" r="10" fill="#7b68ee" fill-opacity="0.45" stroke="#ffffff" stroke-opacity="0.65" stroke-width="1.5"/>
      <path d="M62 54h8M66 50v8" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`;
  }

  /* ------------------------------------------------------------------------
     Filtering & Sorting Computation
     ------------------------------------------------------------------------ */
  function matchesSearch(haystack, query) {
    if (!query) return true;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return String(haystack || '').toLowerCase().includes(q);
  }

  function hasAssetSource(a) {
    return !!(a && (a.hasSource || (a.codeSnippet && String(a.codeSnippet).trim())));
  }

  function sortAssetsList(list, sortKey) {
    const out = list.slice();
    if (sortKey === 'title') {
      out.sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'ru'));
    } else if (sortKey === 'type') {
      out.sort((a, b) => {
        const cmp = String(findTypeMeta(a.type).label).localeCompare(String(findTypeMeta(b.type).label), 'ru');
        return cmp !== 0 ? cmp : String(a.title || '').localeCompare(String(b.title || ''), 'ru');
      });
    } else if (sortKey === 'pinned') {
      out.sort((a, b) => {
        const pa = a.pinned ? 1 : 0;
        const pb = b.pinned ? 1 : 0;
        if (pb !== pa) return pb - pa;
        return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
      });
    } else {
      out.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
    }
    return out;
  }

  function filterWarehouseAssets(assets) {
    const q = ui.search.trim().toLowerCase();
    const filtered = assets.filter((a) => {
      if (ui.catScope === 'ready' && (a.status || 'ready') !== 'ready') return false;
      if (ui.catScope === 'with_source' && !hasAssetSource(a)) return false;
      if (ui.catScope === 'pinned' && !a.pinned) return false;
      if (ui.catStatus !== 'all' && (a.status || 'ready') !== ui.catStatus) return false;
      if (ui.catChannel !== 'all' && a.channel !== ui.catChannel) return false;
      if (ui.catType !== 'all' && a.type !== ui.catType) return false;
      if (q) {
        const hay = [a.title, a.description, a.author, a.format, a.style, a.channel, a.type, a.collection, (a.tags || []).join(' ')].join(' ');
        if (!matchesSearch(hay, q)) return false;
      }
      return true;
    });
    return sortAssetsList(filtered, ui.catSort);
  }

  function filterLibraryAssets(assets) {
    const q = ui.search.trim().toLowerCase();
    const list = assets.filter((a) => {
      if (!a.saved) return false;
      if (ui.libScope === 'disk' && !a.onDisk) return false;
      if (ui.libCollection !== 'all' && (a.collection || 'Общая') !== ui.libCollection) return false;
      if (ui.libType !== 'all' && a.type !== ui.libType) return false;
      if (ui.libStyle !== 'all' && (a.style || '') !== ui.libStyle) return false;
      if (ui.libFormat !== 'all' && (a.format || '') !== ui.libFormat) return false;
      if (ui.libChannel !== 'all' && a.channel !== ui.libChannel) return false;
      if (q) {
        const hay = [a.title, a.description, a.format, a.style, a.collection, (a.tags || []).join(' ')].join(' ');
        if (!matchesSearch(hay, q)) return false;
      }
      return true;
    });
    return sortAssetsList(list, ui.libSort);
  }

  function extractPromptVariables(template) {
    const vars = [];
    const seen = new Set();
    const re = /\{\{\s*([^}]+?)\s*\}\}/g;
    let m;
    while ((m = re.exec(String(template || ''))) !== null) {
      const key = m[1].trim();
      if (key && !seen.has(key)) {
        seen.add(key);
        vars.push(key);
      }
    }
    return vars;
  }

  function defaultVarValue(varKey) {
    const srv = currentCtx && currentCtx.currentServer;
    const lower = varKey.toLowerCase();
    if (lower.includes('server') || lower.includes('сервер')) {
      return (srv && (srv.name || srv.shortName)) || 'Laconio Paxmain';
    }
    if (lower.includes('mechanic') || lower.includes('механик')) return 'Заводы крафта Т2';
    if (lower.includes('target') || lower.includes('цель')) return 'Баланс экономики кланов';
    return '';
  }

  function buildCompiledPrompt(state) {
    const prompt = state.prompts.find((p) => p.id === ui.selectedPromptId) || state.prompts[0] || null;
    const agent = state.agents.find((a) => a.id === ui.selectedAgentId) || state.agents[0] || null;
    if (!prompt) return '';

    const vars = extractPromptVariables(prompt.template);
    let body = String(prompt.template || '');
    vars.forEach((v) => {
      const val = ui.builderVars[v] !== undefined && ui.builderVars[v] !== ''
        ? ui.builderVars[v]
        : (defaultVarValue(v) || `[${v}]`);
      const re = new RegExp(`\\{\\{\\s*${v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\}\\}`, 'g');
      body = body.replace(re, val);
    });

    const lines = [];
    if (agent) {
      lines.push(`[Роль агента: ${agent.name} — ${agent.role || ''}]`);
      if (agent.systemHint) lines.push(agent.systemHint);
    }
    lines.push(`[Модель: ${ui.builderModel} · Мощность: ${ui.builderEffort}]`);
    lines.push('');
    lines.push(body);

    if (ui.builderAttachAssetId) {
      const asset = state.assets.find((a) => a.id === ui.builderAttachAssetId);
      if (asset && asset.codeSnippet) {
        lines.push('');
        lines.push(`--- Прикреплённый сниппет из Склада: ${asset.title} (${asset.format || 'code'}) ---`);
        lines.push('```');
        lines.push(asset.codeSnippet);
        lines.push('```');
      }
    }
    return lines.join('\n');
  }

  function kbArticleToPlainText(art) {
    if (!art) return '';
    const srvName = (currentCtx && currentCtx.currentServer && currentCtx.currentServer.name) || 'Laconio';
    const parts = [
      `# ${art.title || 'Статья Базы знаний'} (${srvName})`,
      art.subtitle ? art.subtitle : '',
      art.repoPath ? `Репозиторий: ${art.repoPath}` : '',
      art.summary ? `\nОписание:\n${art.summary}` : ''
    ];
    if (Array.isArray(art.materials) && art.materials.length) {
      parts.push('\nМатериалы:\n' + art.materials.map((m) => `- ${m.name} (${m.tier || ''}): ${m.source || ''} — ${m.note || ''}`).join('\n'));
    }
    if (Array.isArray(art.stations) && art.stations.length) {
      parts.push('\nСтанции:\n' + art.stations.map((s) => `- ${s.name} [${s.tier || ''}, ${s.power || ''}]: ${s.role || ''}`).join('\n'));
    }
    if (art.recipeTable && Array.isArray(art.recipeTable.rows)) {
      parts.push('\nТаблица рецептов:\n' + art.recipeTable.headers.join(' | '));
      art.recipeTable.rows.forEach((r) => parts.push((r.cells || []).join(' | ')));
    }
    if (Array.isArray(art.sections) && art.sections.length) {
      art.sections.forEach((sec) => {
        parts.push(`\n## ${sec.title || ''}\n${sec.body || sec.content || ''}`);
      });
    }
    if (art.content) parts.push(`\n${art.content}`);
    return parts.filter(Boolean).join('\n');
  }

  /* ------------------------------------------------------------------------
     Renderers: Topbar & Mega Menu
     ------------------------------------------------------------------------ */
  function renderTopbar(state) {
    const actor = getActorContext();
    const savedCount = state.assets.filter((a) => a.saved).length;
    const accessibleSpaces = getAccessibleSpaces(state, actor);
    const activeSpace = accessibleSpaces.find((s) => s.id === ui.labSpaceId) || accessibleSpaces[0] || null;
    const pendingTotal = accessibleSpaces.reduce((acc, sp) => {
      return acc + (canModerateSpace(sp, actor) ? getPendingCount(state, sp.id) : 0);
    }, 0);
    const approvedLabsCount = state.labs.filter((l) => l.moderationStatus === 'approved').length;

    const tabsHtml = TABS.map((tab) => {
      const isActive = ui.activeTab === tab.id;
      const isLabs = tab.id === 'labs';
      let badgeHtml = '';
      if (isLabs) {
        if (pendingTotal > 0) {
          badgeHtml = `<span class="st-tab-badge is-warn" title="Ожидают модерации">${pendingTotal}</span>`;
        } else if (approvedLabsCount > 0) {
          badgeHtml = `<span class="st-tab-badge">${approvedLabsCount}</span>`;
        }
      } else if (tab.id === 'library' && savedCount > 0) {
        badgeHtml = `<span class="st-tab-badge">${savedCount}</span>`;
      }
      return `
        <button type="button" class="st-tab ${isActive ? 'is-active' : ''} ${isLabs ? 'st-tab-labs' : ''}" data-st-tab="${tab.id}">
          <span class="st-tab-icon">${icon(tab.icon, 15)}</span>
          <span class="st-tab-label">${esc(tab.label)}</span>
          ${badgeHtml}
        </button>
      `;
    }).join('');

    const canPubInActive = activeSpace ? canPublishInSpace(activeSpace, actor) : false;
    const ctaLabel =
      ui.activeTab === 'tools' ? 'Подключить' :
      ui.activeTab === 'prompts' ? 'Новый промпт' :
      ui.activeTab === 'labs' ? (canPubInActive ? 'Добавить фичу' : 'Предложить идею') :
      'Добавить ресурс';

    return `
      <header class="st-topbar">
        <div class="st-topbar-left">
          <nav class="st-tabs" role="tablist" aria-label="Разделы Студии">
            ${tabsHtml}
          </nav>
        </div>
        <div class="st-topbar-center">
          <div class="st-search-wrap">
            <span class="st-search-icon">${icon('search', 14)}</span>
            <input type="text" class="st-search-input" data-st-search placeholder="Поиск по складу, фичам Labs, коду, промптам..." value="${esc(ui.search)}" autocomplete="off" />
            ${ui.search ? `<button type="button" class="st-search-clear" data-st-action="clear-search" title="Очистить">${icon('close', 13)}</button>` : ''}
          </div>
          <button type="button" class="st-mega-trigger ${ui.megaOpen ? 'is-open' : ''}" data-st-action="toggle-mega" aria-expanded="${ui.megaOpen ? 'true' : 'false'}">
            <span>Типы и каналы</span>
            ${icon('chevron-down', 14)}
          </button>
        </div>
        <div class="st-topbar-right">
          <button type="button" class="st-btn st-btn-primary st-btn-sm" data-st-action="context-add">
            ${icon('plus', 14)}
            <span>${esc(ctaLabel)}</span>
          </button>
          <button type="button" class="st-btn st-btn-ghost st-btn-sm st-saved-btn" data-st-tab="library" title="Моя библиотека">
            ${icon('bookmark', 15)}
            <span class="st-count-pill">${savedCount}</span>
          </button>
          <button type="button" class="st-btn st-btn-ghost st-btn-icon st-export-btn" data-st-action="open-export" title="Настройки экспорта (${esc(state.exportSettings.targetApp)})">
            ${icon('settings', 16)}
          </button>
        </div>
      </header>
      ${ui.megaOpen ? renderMegaPopover(state) : ''}
    `;
  }

  function renderMegaPopover(state) {
    const types = getAssetTypes();
    const channels = getChannels();
    const assets = state.assets;

    const typesHtml = types.map((t) => {
      const cnt = assets.filter((a) => a.type === t.id).length;
      const active = ui.activeTab === 'catalog' && ui.catType === t.id;
      return `
        <button type="button" class="st-mega-item ${active ? 'is-active' : ''}" data-st-mega-type="${esc(t.id)}">
          <span class="st-mega-item-icon" style="color:${esc(t.color)}">${icon(typeIconName(t.id), 14)}</span>
          <span class="st-mega-item-label">${esc(t.label)}</span>
          <span class="st-mega-item-count">${cnt}</span>
        </button>
      `;
    }).join('');

    const channelsHtml = channels.map((c) => {
      const cnt = assets.filter((a) => a.channel === c.id).length;
      const active = ui.activeTab === 'catalog' && ui.catChannel === c.id;
      return `
        <button type="button" class="st-mega-item ${active ? 'is-active' : ''}" data-st-mega-channel="${esc(c.id)}">
          <span class="st-filter-dot" style="background:${esc(c.color)}"></span>
          <span class="st-mega-item-label">${esc(c.label)}</span>
          <span class="st-mega-item-count">${cnt}</span>
        </button>
      `;
    }).join('');

    return `
      <div class="st-mega-popover" role="dialog" aria-label="Типы ресурсов и каналы">
        <div class="st-mega-grid st-mega-grid-warehouse">
          <div class="st-mega-col">
            <div class="st-mega-heading">Типы ресурсов (${types.length})</div>
            <div class="st-mega-list st-mega-list-2col">${typesHtml}</div>
          </div>
          <div class="st-mega-col">
            <div class="st-mega-heading">Инструменты и каналы</div>
            <div class="st-mega-list">${channelsHtml}</div>
          </div>
        </div>
        <div class="st-mega-footer">
          <span style="font-size:12px;color:var(--text-muted)">На складе команды: ${assets.length} ресурсов</span>
          <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-action="reset-catalog-filters">Сбросить фильтры</button>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Renderers: Asset Card (shared between Warehouse & Library)
     ------------------------------------------------------------------------ */
  function renderAssetCard(asset) {
    const typeMeta = findTypeMeta(asset.type);
    const statusMeta = findStatusMeta(asset.status || 'ready');
    const chMeta = findChannelMeta(asset.channel);
    const hasCode = !!(asset.codeSnippet && String(asset.codeSnippet).trim());
    const imgSrc = safeUrl(asset.previewUrl) || fallbackPreviewSvg(asset.title, typeMeta.color);

    return `
      <article class="st-card ${asset.saved ? 'is-saved' : ''} ${asset.pinned ? 'is-pinned' : ''}" data-st-open-asset="${esc(asset.id)}">
        <div class="st-card-media">
          <img class="st-card-img" src="${esc(imgSrc)}" alt="${esc(asset.title)}" loading="lazy" />
          <div class="st-card-badges-top">
            <span class="st-card-badge" style="--st-b-color:${esc(typeMeta.color)}">${esc(asset.badge || typeMeta.short)}</span>
            ${asset.pinned ? `<span class="st-card-pin-chip" title="Закреплено на складе">${icon('pin', 11)}</span>` : ''}
          </div>
          <span class="st-card-status-chip" style="--st-s-color:${esc(statusMeta.color)}">
            <span class="st-status-dot" style="background:${esc(statusMeta.color)}"></span>
            ${esc(statusMeta.short)}
          </span>
          <div class="st-card-hover-actions" data-st-stop>
            <button type="button" class="st-btn st-btn-icon st-btn-sm ${asset.pinned ? 'st-btn-primary' : 'st-btn-ghost'}" data-st-toggle-pin="${esc(asset.id)}" title="${asset.pinned ? 'Открепить' : 'Закрепить вверху склада'}">
              ${icon('pin', 14)}
            </button>
            <button type="button" class="st-btn st-btn-icon st-btn-sm ${asset.saved ? 'st-btn-primary' : 'st-btn-ghost'}" data-st-toggle-save="${esc(asset.id)}" title="${asset.saved ? 'Убрать из библиотеки' : 'Сохранить в библиотеку'}">
              ${icon(asset.saved ? 'bookmark-fill' : 'bookmark', 14)}
            </button>
            ${hasCode
              ? `<button type="button" class="st-btn st-btn-icon st-btn-sm st-btn-ghost" data-st-copy-asset-code="${esc(asset.id)}" title="Копировать код / конфиг">${icon('copy', 14)}</button>`
              : (safeUrl(asset.externalUrl)
                ? `<a class="st-btn st-btn-icon st-btn-sm st-btn-ghost" href="${esc(safeUrl(asset.externalUrl))}" target="_blank" rel="noopener noreferrer" title="Открыть ссылку">${icon('external', 14)}</a>`
                : '')
            }
          </div>
        </div>
        <div class="st-card-body">
          <div class="st-card-top">
            <span class="st-card-channel"><span class="st-filter-dot" style="background:${esc(chMeta.color)}"></span>${esc(chMeta.label)}</span>
            <span class="st-card-format">${esc(asset.format || typeMeta.short)}</span>
          </div>
          <h4 class="st-card-title">${esc(asset.title)}</h4>
          <p class="st-card-desc">${esc(asset.description || '')}</p>
          <div class="st-card-tags">
            ${hasAssetSource(asset) ? `<span class="st-tag is-source">исходники</span>` : ''}
            ${(asset.tags || []).slice(0, 3).map((tag) => `<span class="st-tag">#${esc(tag)}</span>`).join('')}
          </div>
          <div class="st-card-footer">
            <span class="st-card-author">${esc(asset.author || 'Команда Laconio')} · v${esc(asset.version || '1.0')}</span>
            <div class="st-card-actions" data-st-stop>
              <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-open-asset="${esc(asset.id)}">Открыть</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  /* ------------------------------------------------------------------------
     Tab 1: Workshop / Resource Warehouse ("Мастерская / Склад ресурсов")
     ------------------------------------------------------------------------ */
  function renderCatalogTab(state) {
    const assets = state.assets;
    const scopes = getWarehouseScopes();
    const types = getAssetTypes();
    const statuses = getAssetStatuses();
    const sortOptions = getAssetSortOptions();
    const channels = getChannels();
    const filtered = filterWarehouseAssets(assets);
    const srvName = (currentCtx.currentServer && (currentCtx.currentServer.shortName || currentCtx.currentServer.name)) || 'Laconio';

    const scopeCounts = {
      all: assets.length,
      ready: assets.filter((a) => (a.status || 'ready') === 'ready').length,
      with_source: assets.filter((a) => hasAssetSource(a)).length,
      pinned: assets.filter((a) => a.pinned).length
    };

    const sidebarHtml = `
      <aside class="st-sidebar ${ui.mobileSidebarOpen ? 'is-open' : ''}">
        <div class="st-sidebar-section">
          <div class="st-sidebar-title">Рабочие разделы</div>
          <div class="st-filter-list">
            ${scopes.map((sc) => `
              <button type="button" class="st-filter-item ${ui.catScope === sc.id ? 'is-active' : ''}" data-st-cat-scope="${esc(sc.id)}">
                <span class="st-filter-label">${esc(sc.label)}</span>
                <span class="st-filter-count">${scopeCounts[sc.id] !== undefined ? scopeCounts[sc.id] : 0}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="st-sidebar-divider"></div>

        <div class="st-sidebar-section">
          <div class="st-sidebar-title">Типы ресурсов</div>
          <div class="st-filter-list">
            <button type="button" class="st-filter-item ${ui.catType === 'all' ? 'is-active' : ''}" data-st-cat-type="all">
              <span class="st-filter-label">Все типы</span>
              <span class="st-filter-count">${assets.length}</span>
            </button>
            ${types.map((tp) => {
              const cnt = assets.filter((a) => a.type === tp.id).length;
              return `
                <button type="button" class="st-filter-item ${ui.catType === tp.id ? 'is-active' : ''}" data-st-cat-type="${esc(tp.id)}">
                  <span class="st-filter-icon" style="color:${esc(tp.color)}">${icon(typeIconName(tp.id), 14)}</span>
                  <span class="st-filter-label">${esc(tp.label)}</span>
                  <span class="st-filter-count">${cnt}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="st-sidebar-divider"></div>

        <div class="st-sidebar-section">
          <div class="st-sidebar-title">Инструменты / Каналы</div>
          <div class="st-filter-list">
            <button type="button" class="st-filter-item ${ui.catChannel === 'all' ? 'is-active' : ''}" data-st-cat-channel="all">
              <span class="st-filter-label">Все каналы</span>
              <span class="st-filter-count">${assets.length}</span>
            </button>
            ${channels.map((ch) => {
              const cnt = assets.filter((a) => a.channel === ch.id).length;
              return `
                <button type="button" class="st-filter-item ${ui.catChannel === ch.id ? 'is-active' : ''}" data-st-cat-channel="${esc(ch.id)}">
                  <span class="st-filter-dot" style="background:${esc(ch.color)}"></span>
                  <span class="st-filter-label">${esc(ch.label)}</span>
                  <span class="st-filter-count">${cnt}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </aside>
    `;

    const warehouseHeaderHtml = `
      <section class="st-wh-header">
        <div class="st-wh-header-main">
          <div class="st-wh-title-row">
            <span class="st-wh-icon">${icon('warehouse', 18)}</span>
            <div>
              <h2 class="st-wh-title">Мастерская / Склад ресурсов</h2>
              <p class="st-wh-sub">Внутренний рабочий склад команды ${esc(srvName)}: текстуры, 3D, плагины, ресурс-паки, моды, код, промпты и конфиги</p>
            </div>
          </div>
          <div class="st-wh-actions">
            <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-action="open-export">
              ${icon('download', 14)} Экспорт: ${esc(state.exportSettings.targetApp)}
            </button>
            <button type="button" class="st-btn st-btn-primary st-btn-sm" data-st-action="open-add-asset">
              ${icon('plus', 14)} Добавить ресурс
            </button>
          </div>
        </div>
        <div class="st-wh-stats">
          <button type="button" class="st-wh-stat ${ui.catScope === 'all' ? 'is-active' : ''}" data-st-cat-scope="all">
            <span class="st-wh-stat-val">${scopeCounts.all}</span>
            <span class="st-wh-stat-label">Всего на складе</span>
          </button>
          <button type="button" class="st-wh-stat ${ui.catScope === 'ready' ? 'is-active' : ''}" data-st-cat-scope="ready">
            <span class="st-wh-stat-val" style="color:var(--cu-green)">${scopeCounts.ready}</span>
            <span class="st-wh-stat-label">Готово к работе</span>
          </button>
          <button type="button" class="st-wh-stat ${ui.catScope === 'with_source' ? 'is-active' : ''}" data-st-cat-scope="with_source">
            <span class="st-wh-stat-val" style="color:var(--cu-blue)">${scopeCounts.with_source}</span>
            <span class="st-wh-stat-label">С исходниками</span>
          </button>
          <button type="button" class="st-wh-stat ${ui.catScope === 'pinned' ? 'is-active' : ''}" data-st-cat-scope="pinned">
            <span class="st-wh-stat-val" style="color:var(--cu-purple)">${scopeCounts.pinned}</span>
            <span class="st-wh-stat-label">Закреплённые</span>
          </button>
        </div>
      </section>
    `;

    const quickTypesStripHtml = `
      <div class="st-wh-types-bar" aria-label="Быстрый фильтр по типу ресурса">
        <button type="button" class="st-wh-type-pill ${ui.catType === 'all' ? 'is-active' : ''}" data-st-cat-type="all">
          <span>Все типы</span>
          <span class="st-channel-count">${assets.length}</span>
        </button>
        ${types.map((tp) => {
          const cnt = assets.filter((a) => a.type === tp.id).length;
          return `
            <button type="button" class="st-wh-type-pill ${ui.catType === tp.id ? 'is-active' : ''}" data-st-cat-type="${esc(ui.catType === tp.id ? 'all' : tp.id)}">
              <span class="st-wh-type-ic" style="color:${esc(tp.color)}">${icon(typeIconName(tp.id), 13)}</span>
              <span>${esc(tp.label)}</span>
              <span class="st-channel-count">${cnt}</span>
            </button>
          `;
        }).join('')}
      </div>
    `;

    const toolbarHtml = `
      <div class="st-wh-toolbar">
        <div class="st-wh-toolbar-left">
          <select class="st-pill-select" data-st-wh-filter="status" aria-label="Статус ресурса">
            <option value="all" ${ui.catStatus === 'all' ? 'selected' : ''}>Статус: Все</option>
            ${statuses.map((s) => `<option value="${esc(s.id)}" ${ui.catStatus === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
          </select>
          <select class="st-pill-select" data-st-wh-filter="channel" aria-label="Канал">
            <option value="all" ${ui.catChannel === 'all' ? 'selected' : ''}>Канал: Все</option>
            ${channels.map((c) => `<option value="${esc(c.id)}" ${ui.catChannel === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
          </select>
          <select class="st-pill-select" data-st-wh-filter="sort" aria-label="Сортировка">
            ${sortOptions.map((o) => `<option value="${esc(o.id)}" ${ui.catSort === o.id ? 'selected' : ''}>Сортировка: ${esc(o.label)}</option>`).join('')}
          </select>
        </div>
        <span class="st-lib-count">Показано: ${filtered.length} из ${assets.length}</span>
      </div>
    `;

    const activeFilterChips = [];
    if (ui.catScope !== 'all') {
      const sc = scopes.find((x) => x.id === ui.catScope);
      activeFilterChips.push(`<span class="st-active-chip">Раздел: ${esc(sc ? sc.label : ui.catScope)} <button type="button" data-st-cat-scope="all">×</button></span>`);
    }
    if (ui.catStatus !== 'all') {
      activeFilterChips.push(`<span class="st-active-chip">Статус: ${esc(findStatusMeta(ui.catStatus).label)} <button type="button" data-st-cat-status="all">×</button></span>`);
    }
    if (ui.catChannel !== 'all') {
      activeFilterChips.push(`<span class="st-active-chip">Канал: ${esc(findChannelMeta(ui.catChannel).label)} <button type="button" data-st-cat-channel="all">×</button></span>`);
    }
    if (ui.catType !== 'all') {
      activeFilterChips.push(`<span class="st-active-chip">Тип: ${esc(findTypeMeta(ui.catType).label)} <button type="button" data-st-cat-type="all">×</button></span>`);
    }
    if (ui.search.trim()) {
      activeFilterChips.push(`<span class="st-active-chip">Поиск: «${esc(ui.search.trim())}» <button type="button" data-st-action="clear-search">×</button></span>`);
    }

    const activeBarHtml = activeFilterChips.length ? `
      <div class="st-active-filters">
        ${activeFilterChips.join('')}
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-action="reset-catalog-filters">Сбросить всё</button>
      </div>
    ` : '';

    const gridHtml = filtered.length
      ? `<div class="st-grid">${filtered.map((a) => renderAssetCard(a)).join('')}</div>`
      : `
        <div class="st-empty">
          ${emptyGlassCubeSvg()}
          <h3 class="st-empty-title">На складе ничего не найдено</h3>
          <p class="st-empty-desc">Измените параметры фильтрации или загрузите новый файл, текстуру, плагин, конфиг или ссылку на склад команды.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
            <button type="button" class="st-btn st-btn-outline" data-st-action="reset-catalog-filters">Сбросить фильтры</button>
            <button type="button" class="st-btn st-btn-primary" data-st-action="open-add-asset">${icon('plus', 14)} Добавить ресурс</button>
          </div>
        </div>
      `;

    return `
      <div class="st-split">
        ${sidebarHtml}
        <div class="st-main">
          <div class="st-mobile-filter-bar">
            <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-action="toggle-mobile-sidebar">
              ${icon('sliders', 14)} Фильтры склада (${filtered.length})
            </button>
          </div>
          ${warehouseHeaderHtml}
          ${quickTypesStripHtml}
          ${toolbarHtml}
          ${activeBarHtml}
          ${gridHtml}
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Tab 2: Library ("Моя библиотека")
     ------------------------------------------------------------------------ */
  function renderLibraryTab(state) {
    const savedAll = state.assets.filter((a) => a.saved);
    const onDiskCount = savedAll.filter((a) => a.onDisk).length;
    const types = getAssetTypes();
    const channels = getChannels();
    const sortOptions = getAssetSortOptions();

    const collections = Array.from(new Set(savedAll.map((a) => a.collection || 'Общая')));
    const styles = Array.from(new Set(savedAll.map((a) => a.style).filter(Boolean)));
    const formats = Array.from(new Set(savedAll.map((a) => a.format).filter(Boolean)));

    const filtered = filterLibraryAssets(state.assets);

    const sidebarHtml = `
      <aside class="st-sidebar ${ui.mobileSidebarOpen ? 'is-open' : ''}">
        <div class="st-sidebar-section">
          <div class="st-sidebar-title">Моя библиотека</div>
          <div class="st-filter-list">
            <button type="button" class="st-filter-item st-radio-item ${ui.libScope === 'all' ? 'is-active' : ''}" data-st-lib-scope="all">
              <span class="st-filter-label">Все сохранённые</span>
              <span class="st-filter-count">${savedAll.length}</span>
            </button>
            <button type="button" class="st-filter-item st-radio-item ${ui.libScope === 'disk' ? 'is-active' : ''}" data-st-lib-scope="disk">
              <span class="st-filter-label">На диске</span>
              <span class="st-filter-count">${onDiskCount}</span>
            </button>
          </div>
        </div>

        <div class="st-sidebar-divider"></div>

        <div class="st-sidebar-section">
          <div class="st-sidebar-title">Коллекции</div>
          <div class="st-filter-list">
            <button type="button" class="st-filter-item ${ui.libCollection === 'all' ? 'is-active' : ''}" data-st-lib-col="all">
              <span class="st-filter-label">Все коллекции</span>
              <span class="st-filter-count">${savedAll.length}</span>
            </button>
            ${collections.map((col) => `
              <button type="button" class="st-filter-item ${ui.libCollection === col ? 'is-active' : ''}" data-st-lib-col="${esc(col)}">
                <span class="st-filter-label">${esc(col)}</span>
                <span class="st-filter-count">${savedAll.filter((a) => (a.collection || 'Общая') === col).length}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="st-sidebar-divider"></div>

        <div class="st-sidebar-section">
          <div class="st-sidebar-title">Типы ресурсов</div>
          <div class="st-filter-list">
            <button type="button" class="st-filter-item ${ui.libType === 'all' ? 'is-active' : ''}" data-st-lib-type="all">
              <span class="st-filter-label">Все типы</span>
              <span class="st-filter-count">${savedAll.length}</span>
            </button>
            ${types.map((tp) => {
              const cnt = savedAll.filter((a) => a.type === tp.id).length;
              if (cnt === 0 && ui.libType !== tp.id) return '';
              return `
                <button type="button" class="st-filter-item ${ui.libType === tp.id ? 'is-active' : ''}" data-st-lib-type="${esc(tp.id)}">
                  <span class="st-filter-icon" style="color:${esc(tp.color)}">${icon(typeIconName(tp.id), 14)}</span>
                  <span class="st-filter-label">${esc(tp.label)}</span>
                  <span class="st-filter-count">${cnt}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </aside>
    `;

    const toolbarHtml = `
      <div class="st-lib-toolbar">
        <select class="st-pill-select" data-st-lib-filter="style" aria-label="Стиль">
          <option value="all" ${ui.libStyle === 'all' ? 'selected' : ''}>Стиль: Все</option>
          ${styles.map((s) => `<option value="${esc(s)}" ${ui.libStyle === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
        </select>
        <select class="st-pill-select" data-st-lib-filter="format" aria-label="Форматы">
          <option value="all" ${ui.libFormat === 'all' ? 'selected' : ''}>Форматы: Все</option>
          ${formats.map((f) => `<option value="${esc(f)}" ${ui.libFormat === f ? 'selected' : ''}>${esc(f)}</option>`).join('')}
        </select>
        <select class="st-pill-select" data-st-lib-filter="channel" aria-label="Канал">
          <option value="all" ${ui.libChannel === 'all' ? 'selected' : ''}>Канал: Все</option>
          ${channels.map((c) => `<option value="${esc(c.id)}" ${ui.libChannel === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
        </select>
        <select class="st-pill-select" data-st-lib-filter="sort" aria-label="Сортировка">
          ${sortOptions.map((o) => `<option value="${esc(o.id)}" ${ui.libSort === o.id ? 'selected' : ''}>Сортировка: ${esc(o.label)}</option>`).join('')}
        </select>
        <span class="st-lib-count">Показано: ${filtered.length} из ${savedAll.length}</span>
      </div>
    `;

    const bodyHtml = filtered.length
      ? `<div class="st-grid">${filtered.map((a) => renderAssetCard(a)).join('')}</div>`
      : `
        <div class="st-empty">
          ${emptyGlassCubeSvg()}
          <h3 class="st-empty-title">${savedAll.length === 0 ? 'В библиотеке пока нет сохранённых ресурсов' : 'По выбранным фильтрам ничего не найдено'}</h3>
          <p class="st-empty-desc">${savedAll.length === 0
            ? 'Сохраняйте модели, текстуры, плагины, конфиги и заготовки со Склада, чтобы быстро экспортировать их в рабочие проекты.'
            : 'Сбросьте фильтры библиотеки или переключитесь на «Все сохранённые».'}</p>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
            ${savedAll.length > 0 ? `<button type="button" class="st-btn st-btn-outline" data-st-action="reset-lib-filters">Сбросить фильтры</button>` : ''}
            <button type="button" class="st-btn st-btn-primary" data-st-tab="catalog">Перейти на Склад</button>
          </div>
        </div>
      `;

    return `
      <div class="st-split">
        ${sidebarHtml}
        <div class="st-main">
          <div class="st-mobile-filter-bar">
            <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-action="toggle-mobile-sidebar">
              ${icon('sliders', 14)} Разделы библиотеки
            </button>
          </div>
          <div class="st-section-head" style="margin-bottom:14px">
            <div>
              <h2 class="st-section-title">Моя библиотека</h2>
              <p class="st-section-sub">Избранные ресурсы команды, готовые к экспорту в ${esc(state.exportSettings.targetApp)}</p>
            </div>
            <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-action="open-export">
              ${icon('settings', 14)} Настройки экспорта
            </button>
          </div>
          ${toolbarHtml}
          ${bodyHtml}
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Tab 3: Tools (Integrated with window.LaconioAISplit Fullscreen & Split)
     ------------------------------------------------------------------------ */
  function isToolAntigravity(tool) {
    return !!(tool && (tool.embedMode === 'split-ai' || tool.mode === 'builtin-ai'));
  }

  function isToolEmbeddable(tool) {
    return !!(tool && (tool.mode === 'embed' || tool.embedMode === 'iframe'));
  }

  function renderToolsTab(state) {
    const q = ui.search.trim().toLowerCase();
    const splitApi = getAISplitApi();
    const splitState = (splitApi && typeof splitApi.getState === 'function') ? splitApi.getState() : null;

    const tools = state.tools.filter((t) => {
      if (ui.toolFilter === 'embed' && !isToolEmbeddable(t)) return false;
      if (ui.toolFilter === 'uri' && t.mode !== 'uri') return false;
      if (ui.toolFilter === 'ai' && !(isToolAntigravity(t) || /ии|ai/i.test(String(t.category || '') + ' ' + String(t.name || '')))) return false;
      if (ui.toolFilter === 'external' && t.mode !== 'external') return false;
      if (q && !matchesSearch([t.name, t.category, t.description, t.url].join(' '), q)) return false;
      return true;
    });

    const activeEmbedTool = !splitApi && ui.activeEmbedToolId
      ? state.tools.find((t) => t.id === ui.activeEmbedToolId && isToolEmbeddable(t))
      : null;

    const filterButtons = [
      { id: 'all', label: 'Все' },
      { id: 'embed', label: 'Встроенные' },
      { id: 'uri', label: 'Десктоп / URI' },
      { id: 'ai', label: 'ИИ' },
      { id: 'external', label: 'Веб-сервисы' }
    ];

    // Fallback inline iframe workspace ONLY when window.LaconioAISplit is absent
    const fallbackWorkspaceHtml = activeEmbedTool ? (() => {
      const embedSrc = safeUrl(activeEmbedTool.iframeUrl || activeEmbedTool.embedUrl || activeEmbedTool.url);
      const extUrl = safeUrl(activeEmbedTool.url || activeEmbedTool.embedUrl);
      const sep = embedSrc.includes('?') ? '&' : '?';
      const frameUrl = ui.embedFrameNonce ? `${embedSrc}${sep}_st=${ui.embedFrameNonce}` : embedSrc;
      return `
        <section class="st-workspace">
          <div class="st-workspace-bar">
            <div style="display:flex;align-items:center;gap:8px;min-width:0">
              <span class="st-filter-dot" style="background:${esc(activeEmbedTool.accentColor || '#7b68ee')}"></span>
              <strong>${esc(activeEmbedTool.name)}</strong>
              <span class="st-workspace-url" title="${esc(embedSrc)}">${esc(embedSrc)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
              <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-action="refresh-embed">${icon('refresh', 14)} Обновить</button>
              ${extUrl ? `<a class="st-btn st-btn-outline st-btn-sm" href="${esc(extUrl)}" target="_blank" rel="noopener noreferrer">${icon('external', 14)} В новой вкладке</a>` : ''}
              <button type="button" class="st-btn st-btn-ghost st-btn-icon st-btn-sm" data-st-action="close-embed">${icon('close', 15)}</button>
            </div>
          </div>
          ${!ui.embedNoticeDismissed ? `
            <div class="st-workspace-notice">
              <span>${esc(activeEmbedTool.embedNote || 'Если внешний сайт блокирует встраивание (X-Frame-Options / CSP), откройте его в новой вкладке.')}</span>
              <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-action="dismiss-embed-notice">Скрыть</button>
            </div>
          ` : ''}
          <iframe class="st-workspace-frame" src="${esc(frameUrl)}" title="${esc(activeEmbedTool.name)}" allow="clipboard-read; clipboard-write; fullscreen"></iframe>
        </section>
      `;
    })() : '';

    const modeBadgeLabel = (tool) => {
      if (isToolAntigravity(tool)) return 'Split & Fullscreen AI';
      if (isToolEmbeddable(tool)) return 'Встроенный просмотр';
      if (tool.mode === 'uri') return 'Десктоп / URI';
      return 'Веб-сервис';
    };

    const cardsHtml = tools.length ? `
      <div class="st-tools-grid">
        ${tools.map((tool) => {
          const isAI = isToolAntigravity(tool);
          const isEmbed = isToolEmbeddable(tool);
          const isOpenInSplit = !!(splitState && splitState.open && (
            (isAI && splitState.isAI) ||
            (!isAI && splitState.toolId === tool.id)
          ));

          let primaryButtonsHtml = '';
          if (isAI) {
            primaryButtonsHtml = `
              <div class="st-tool-primary-group">
                <button type="button" class="st-btn st-btn-primary st-btn-sm" data-st-launch-ai="${esc(tool.id)}" data-st-mode="fullscreen" title="Открыть Antigravity AI на весь экран">
                  ${icon('maximize', 13)} Открыть полностью
                </button>
                <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-launch-ai="${esc(tool.id)}" data-st-mode="split-right" title="Открыть Antigravity AI рядом с Hub Laconio">
                  ${icon('split', 13)} Разделить экран
                </button>
              </div>
            `;
          } else if (isEmbed) {
            primaryButtonsHtml = `
              <div class="st-tool-primary-group">
                <button type="button" class="st-btn st-btn-primary st-btn-sm" data-st-launch-embed="${esc(tool.id)}" data-st-mode="fullscreen" title="Открыть инструмент внутри Hub Laconio">
                  ${icon('maximize', 13)} Открыть внутри
                </button>
                ${tool.supportsSplitScreen !== false ? `
                  <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-launch-embed="${esc(tool.id)}" data-st-mode="split-right" title="Открыть в режиме разделённого экрана">
                    ${icon('split', 13)} Сплит
                  </button>
                ` : ''}
              </div>
            `;
          } else if (tool.mode === 'uri') {
            primaryButtonsHtml = `
              <button type="button" class="st-btn st-btn-primary st-btn-sm" data-st-launch-tool="${esc(tool.id)}">
                ${icon('terminal', 13)} Запустить
              </button>
            `;
          } else {
            primaryButtonsHtml = `
              <button type="button" class="st-btn st-btn-primary st-btn-sm" data-st-launch-tool="${esc(tool.id)}">
                ${icon('external', 13)} Открыть сайт
              </button>
            `;
          }

          return `
            <article class="st-tool-card ${tool.connected ? 'is-connected' : ''} ${tool.pinned ? 'is-pinned' : ''} ${isOpenInSplit ? 'is-active-embed' : ''}">
              <div class="st-tool-head">
                <div class="st-tool-icon" style="background:${esc(tool.accentColor || '#7b68ee')}22;color:${esc(tool.accentColor || '#7b68ee')}">
                  ${icon(isAI ? 'sparkles' : isEmbed ? 'layers' : tool.mode === 'uri' ? 'terminal' : 'external', 18)}
                </div>
                <div class="st-tool-titles">
                  <div class="st-tool-name">${esc(tool.name)}</div>
                  <div class="st-tool-cat">${esc(tool.category || 'Инструмент')}${isOpenInSplit ? ' · Открыто' : ''}</div>
                </div>
                <span class="st-tool-mode-badge">${esc(modeBadgeLabel(tool))}</span>
              </div>
              <p class="st-tool-desc">${esc(tool.description || '')}</p>
              <div class="st-tool-meta">
                <span>${esc(tool.url || (isAI ? 'Hub Laconio → AI Split Workspace' : 'Локальная интеграция'))}</span>
              </div>
              <div class="st-tool-actions">
                ${primaryButtonsHtml}
                <div style="display:flex;gap:4px">
                  <button type="button" class="st-btn st-btn-ghost st-btn-icon st-btn-sm" data-st-edit-tool="${esc(tool.id)}" title="Настроить">${icon('edit', 14)}</button>
                  <button type="button" class="st-btn st-btn-ghost st-btn-icon st-btn-sm" data-st-delete-tool="${esc(tool.id)}" title="Удалить">${icon('trash', 14)}</button>
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    ` : `
      <div class="st-empty">
        <h3 class="st-empty-title">Инструменты не найдены</h3>
        <p class="st-empty-desc">Подключите веб-редактор, локальную IDE по URI или внешний сервис.</p>
        <button type="button" class="st-btn st-btn-primary" data-st-action="open-add-tool">${icon('plus', 14)} Подключить программу</button>
      </div>
    `;

    return `
      <div class="st-main">
        <div class="st-tools-wrap">
          <div class="st-tools-header">
            <div class="st-seg-tabs">
              ${filterButtons.map((fb) => `
                <button type="button" class="st-seg-tab ${ui.toolFilter === fb.id ? 'is-active' : ''}" data-st-tool-filter="${fb.id}">${esc(fb.label)}</button>
              `).join('')}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-action="open-export">
                ${icon('settings', 14)} Экспорт: ${esc(state.exportSettings.targetApp)}
              </button>
              <button type="button" class="st-btn st-btn-primary st-btn-sm" data-st-action="open-add-tool">
                ${icon('plus', 14)} Подключить программу
              </button>
            </div>
          </div>
          ${fallbackWorkspaceHtml}
          ${cardsHtml}
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Tab 4: Prompts & AI Constructor (Preserved)
     ------------------------------------------------------------------------ */
  function renderPromptsTab(state) {
    const prompts = state.prompts;
    const agents = state.agents;
    const q = ui.search.trim().toLowerCase();

    if (!ui.selectedPromptId && prompts[0]) {
      ui.selectedPromptId = prompts[0].id;
      if (prompts[0].agentId) ui.selectedAgentId = prompts[0].agentId;
      if (prompts[0].model) ui.builderModel = prompts[0].model;
      if (prompts[0].effort) ui.builderEffort = prompts[0].effort;
    }
    if (!ui.selectedAgentId && agents[0]) {
      ui.selectedAgentId = agents[0].id;
    }

    const categories = Array.from(new Set(prompts.map((p) => p.category).filter(Boolean)));
    const filteredPrompts = prompts.filter((p) => {
      if (ui.promptCategory !== 'all' && p.category !== ui.promptCategory) return false;
      if (q && !matchesSearch([p.title, p.category, p.description, p.template, (p.tags || []).join(' ')].join(' '), q)) return false;
      return true;
    });

    const activePrompt = prompts.find((p) => p.id === ui.selectedPromptId) || filteredPrompts[0] || prompts[0] || null;
    if (activePrompt && ui.selectedPromptId !== activePrompt.id) {
      ui.selectedPromptId = activePrompt.id;
    }

    const codeAssets = state.assets.filter((a) => a.codeSnippet && String(a.codeSnippet).trim());
    const templateVars = activePrompt ? extractPromptVariables(activePrompt.template) : [];
    const compiled = buildCompiledPrompt(state);

    const agentsHtml = agents.length ? `
      <div class="st-agents-strip">
        ${agents.map((ag) => `
          <button type="button" class="st-agent-card ${ui.selectedAgentId === ag.id ? 'is-active' : ''}" data-st-select-agent="${esc(ag.id)}">
            <span class="st-agent-avatar" style="background:${esc(ag.accentColor || '#7b68ee')}22;color:${esc(ag.accentColor || '#7b68ee')}">${icon('sparkles', 14)}</span>
            <div style="min-width:0;text-align:left">
              <div class="st-agent-name">${esc(ag.name)}</div>
              <div class="st-agent-role">${esc(ag.role || '')}</div>
              <div class="st-agent-model">${esc(ag.model || 'Gemini 4 Neon')} · ${esc(ag.effort || 'High')}</div>
            </div>
          </button>
        `).join('')}
      </div>
    ` : '';

    const promptsListHtml = filteredPrompts.length ? filteredPrompts.map((p) => `
      <div class="st-prompt-card ${activePrompt && activePrompt.id === p.id ? 'is-active' : ''}" data-st-select-prompt="${esc(p.id)}">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px">
          <div>
            <div class="st-prompt-title">${esc(p.title)}</div>
            <div class="st-prompt-cat">${esc(p.category || 'Общий')} · ${esc(p.effort || 'Medium')}</div>
          </div>
          <div class="st-prompt-card-actions" data-st-stop>
            <button type="button" class="st-btn st-btn-ghost st-btn-icon st-btn-sm" data-st-edit-prompt="${esc(p.id)}" title="Редактировать">${icon('edit', 13)}</button>
            <button type="button" class="st-btn st-btn-ghost st-btn-icon st-btn-sm" data-st-delete-prompt="${esc(p.id)}" title="Удалить">${icon('trash', 13)}</button>
          </div>
        </div>
        <p class="st-prompt-desc">${esc(p.description || '')}</p>
        <div class="st-prompt-tags">
          ${(p.tags || []).slice(0, 3).map((t) => `<span class="st-tag">#${esc(t)}</span>`).join('')}
        </div>
      </div>
    `).join('') : `<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:13px">Промпты не найдены</div>`;

    const varsHtml = templateVars.length ? `
      <div class="st-builder-vars">
        ${templateVars.map((v) => {
          const curVal = ui.builderVars[v] !== undefined ? ui.builderVars[v] : defaultVarValue(v);
          return `
            <div class="st-field">
              <label class="st-label">Переменная <code>{{${esc(v)}}}</code></label>
              <input type="text" class="st-input" data-st-prompt-var="${esc(v)}" value="${esc(curVal)}" placeholder="Введите значение для ${esc(v)}..." />
            </div>
          `;
        }).join('')}
      </div>
    ` : `<p style="font-size:12px;color:var(--text-muted);margin:0">В этом шаблоне нет переменных <code>{{...}}</code> — промпт готов к запуску сразу.</p>`;

    return `
      <div class="st-prompts-layout">
        <div class="st-prompts-left">
          <div class="st-prompts-toolbar">
            <div class="st-seg-tabs" style="overflow-x:auto">
              <button type="button" class="st-seg-tab ${ui.promptCategory === 'all' ? 'is-active' : ''}" data-st-prompt-cat="all">Все</button>
              ${categories.map((c) => `
                <button type="button" class="st-seg-tab ${ui.promptCategory === c ? 'is-active' : ''}" data-st-prompt-cat="${esc(c)}">${esc(c)}</button>
              `).join('')}
            </div>
            <button type="button" class="st-btn st-btn-primary st-btn-sm" data-st-action="open-add-prompt">${icon('plus', 14)} Новый</button>
          </div>
          ${agentsHtml}
          <div class="st-prompts-list">
            ${promptsListHtml}
          </div>
        </div>

        <div class="st-prompts-right">
          ${activePrompt ? `
            <div class="st-builder-card">
              <div class="st-builder-head">
                <div>
                  <h3 class="st-section-title">${esc(activePrompt.title)}</h3>
                  <p class="st-section-sub">${esc(activePrompt.description || 'Интерактивный конструктор промпта с подстановкой переменных и кода')}</p>
                </div>
                <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-edit-prompt="${esc(activePrompt.id)}">${icon('edit', 14)} Шаблон</button>
              </div>

              <div class="st-builder-controls">
                <div class="st-field">
                  <label class="st-label">Агент / Роль</label>
                  <select class="st-select" data-st-builder-ctrl="agent">
                    ${agents.map((ag) => `<option value="${esc(ag.id)}" ${ui.selectedAgentId === ag.id ? 'selected' : ''}>${esc(ag.name)}</option>`).join('')}
                  </select>
                </div>
                <div class="st-field">
                  <label class="st-label">Модель</label>
                  <select class="st-select" data-st-builder-ctrl="model">
                    ${MODELS_LIST.map((m) => `<option value="${esc(m)}" ${ui.builderModel === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
                  </select>
                </div>
                <div class="st-field">
                  <label class="st-label">Мощность</label>
                  <select class="st-select" data-st-builder-ctrl="effort">
                    ${EFFORTS_LIST.map((ef) => `<option value="${esc(ef)}" ${ui.builderEffort === ef ? 'selected' : ''}>${esc(ef)}</option>`).join('')}
                  </select>
                </div>
                <div class="st-field">
                  <label class="st-label">Прикрепить код со Склада</label>
                  <select class="st-select" data-st-builder-ctrl="attach">
                    <option value="">— Без вложения —</option>
                    ${codeAssets.map((ca) => `<option value="${esc(ca.id)}" ${ui.builderAttachAssetId === ca.id ? 'selected' : ''}>${esc(ca.title)} (${esc(ca.format || 'code')})</option>`).join('')}
                  </select>
                </div>
              </div>

              ${varsHtml}

              <div class="st-builder-preview-wrap">
                <div class="st-builder-preview-head">
                  <span>Предпросмотр собранного промпта</span>
                  <span data-st-preview-len>${compiled.length} симв.</span>
                </div>
                <pre class="st-builder-preview" data-st-compiled-preview>${esc(compiled)}</pre>
              </div>

              <div class="st-builder-actions">
                <button type="button" class="st-btn st-btn-outline" data-st-action="copy-compiled-prompt">${icon('copy', 15)} Копировать</button>
                <button type="button" class="st-btn st-btn-primary" data-st-action="send-compiled-prompt">${icon('send', 15)} Отправить в ИИ-Агент Laconio</button>
              </div>
            </div>
          ` : `
            <div class="st-empty">
              <h3 class="st-empty-title">Выберите или создайте промпт</h3>
              <button type="button" class="st-btn st-btn-primary" data-st-action="open-add-prompt">${icon('plus', 14)} Новый промпт</button>
            </div>
          `}
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Tab 5: Live Knowledge Base Mirror + Studio Code Snippets (Preserved)
     ------------------------------------------------------------------------ */
  function renderKbFallbackHtml(art) {
    const sectionsHtml = Array.isArray(art.sections)
      ? art.sections.map((s) => `<h3>${esc(s.title || '')}</h3><p>${esc(s.body || s.content || '')}</p>`).join('')
      : '';
    const matsHtml = Array.isArray(art.materials) && art.materials.length
      ? `<h3>Материалы</h3><ul>${art.materials.map((m) => `<li><strong>${esc(m.name)}</strong> (${esc(m.tier || '')}) — ${esc(m.source || '')}. ${esc(m.note || '')}</li>`).join('')}</ul>`
      : '';
    const stationsHtml = Array.isArray(art.stations) && art.stations.length
      ? `<h3>Станции</h3><ul>${art.stations.map((s) => `<li><strong>${esc(s.name)}</strong> [${esc(s.tier || '')}, ${esc(s.power || '')}] — ${esc(s.role || '')}</li>`).join('')}</ul>`
      : '';
    return `
      <div class="st-kb-fallback">
        <h1>${esc(art.title)}</h1>
        ${art.subtitle ? `<p style="color:var(--text-secondary)">${esc(art.subtitle)}</p>` : ''}
        ${art.summary ? `<p>${esc(art.summary)}</p>` : ''}
        ${matsHtml}
        ${stationsHtml}
        ${sectionsHtml}
        ${art.content ? `<p>${esc(art.content)}</p>` : ''}
      </div>
    `;
  }

  function renderKbTab(state) {
    const srv = (currentCtx && currentCtx.currentServer) || {};
    const kb = srv.knowledgeBase || { categories: [], articles: [] };
    const categories = Array.isArray(kb.categories) ? kb.categories : [];
    const articles = Array.isArray(kb.articles) ? kb.articles : [];
    const q = ui.search.trim().toLowerCase();

    const modeSwitchHtml = `
      <div class="st-kb-mode-switch">
        <button type="button" class="st-seg-tab ${ui.kbMode === 'kb' ? 'is-active' : ''}" data-st-kb-mode="kb">База знаний</button>
        <button type="button" class="st-seg-tab ${ui.kbMode === 'snippets' ? 'is-active' : ''}" data-st-kb-mode="snippets">Заготовки кода</button>
      </div>
    `;

    if (ui.kbMode === 'snippets') {
      const snippets = state.assets.filter((a) => (a.codeSnippet && String(a.codeSnippet).trim()) || a.type === 'code' || a.type === 'config');
      const filteredSnips = snippets.filter((s) => !q || matchesSearch([s.title, s.description, s.format, (s.tags || []).join(' ')].join(' '), q));
      const activeSnip = snippets.find((s) => s.id === ui.selectedSnippetId) || filteredSnips[0] || snippets[0] || null;
      if (activeSnip) ui.selectedSnippetId = activeSnip.id;

      return `
        <div class="st-kb-layout">
          <aside class="st-kb-sidebar">
            ${modeSwitchHtml}
            <div class="st-kb-server-badge">${icon('code', 14)} Заготовки кода и конфиги (${snippets.length})</div>
            <div class="st-kb-list">
              ${filteredSnips.length ? filteredSnips.map((sn) => `
                <button type="button" class="st-kb-item ${activeSnip && activeSnip.id === sn.id ? 'is-active' : ''}" data-st-select-snippet="${esc(sn.id)}">
                  <div class="st-kb-item-title">${esc(sn.title)}</div>
                  <div class="st-kb-item-meta">${esc(sn.format || 'Code')} · ${esc(findChannelMeta(sn.channel).label)}</div>
                </button>
              `).join('') : `<div style="padding:12px;color:var(--text-muted);font-size:12px">Заготовки не найдены</div>`}
            </div>
          </aside>
          <div class="st-kb-reader">
            ${activeSnip ? `
              <div class="st-kb-reader-bar">
                <div style="min-width:0">
                  <strong>${esc(activeSnip.title)}</strong>
                  <span style="margin-left:8px;font-size:12px;color:var(--text-muted)">${esc(activeSnip.format || 'Code')} · v${esc(activeSnip.version || '1.0')}</span>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-copy-asset-code="${esc(activeSnip.id)}">${icon('copy', 14)} Копировать код</button>
                  <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-open-asset="${esc(activeSnip.id)}">Карточка ресурса</button>
                  <button type="button" class="st-btn st-btn-primary st-btn-sm" data-st-send-asset-ai="${esc(activeSnip.id)}">${icon('sparkles', 14)} В ИИ-Агент</button>
                </div>
              </div>
              <div class="st-kb-article">
                <p style="margin-top:0;color:var(--text-secondary)">${esc(activeSnip.description || '')}</p>
                <div class="st-code-wrap">
                  <div class="st-code-head">
                    <span>${esc(activeSnip.format || 'Snippet')}</span>
                    <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-copy-asset-code="${esc(activeSnip.id)}">${icon('copy', 13)} Копировать</button>
                  </div>
                  <pre class="st-code-block"><code>${highlightCode(activeSnip.codeSnippet || '// Код ещё не добавлен')}</code></pre>
                </div>
              </div>
            ` : `<div class="st-empty"><h3 class="st-empty-title">Нет заготовок кода</h3></div>`}
          </div>
        </div>
      `;
    }

    const filteredArticles = articles.filter((a) => {
      if (ui.kbCategory !== 'all' && a.categoryId !== ui.kbCategory) return false;
      if (q && !matchesSearch([a.title, a.subtitle, a.summary, (a.tags || []).join(' ')].join(' '), q)) return false;
      return true;
    });

    const activeArt = articles.find((a) => a.id === ui.selectedKbArticleId) || filteredArticles[0] || articles[0] || null;
    if (activeArt) ui.selectedKbArticleId = activeArt.id;

    const renderedArticleHtml = activeArt
      ? (currentCtx && typeof currentCtx.renderKbArticleHtml === 'function'
          ? currentCtx.renderKbArticleHtml(activeArt)
          : renderKbFallbackHtml(activeArt))
      : '<p style="color:var(--text-muted)">В Базе знаний выбранного сервера пока нет статей.</p>';

    return `
      <div class="st-kb-layout">
        <aside class="st-kb-sidebar">
          ${modeSwitchHtml}
          <div class="st-kb-server-badge">${icon('book', 14)} ${esc(srv.name || srv.shortName || 'Текущий сервер')}</div>
          <div class="st-kb-cats">
            <button type="button" class="st-filter-item ${ui.kbCategory === 'all' ? 'is-active' : ''}" data-st-kb-cat="all">
              <span class="st-filter-label">Все статьи</span>
              <span class="st-filter-count">${articles.length}</span>
            </button>
            ${categories.map((cat) => `
              <button type="button" class="st-filter-item ${ui.kbCategory === cat.id ? 'is-active' : ''}" data-st-kb-cat="${esc(cat.id)}">
                <span class="st-filter-label">${esc(cat.name)}</span>
                <span class="st-filter-count">${articles.filter((a) => a.categoryId === cat.id).length}</span>
              </button>
            `).join('')}
          </div>
          <div class="st-kb-list">
            ${filteredArticles.length ? filteredArticles.map((art) => `
              <button type="button" class="st-kb-item ${activeArt && activeArt.id === art.id ? 'is-active' : ''}" data-st-select-kb="${esc(art.id)}">
                <div class="st-kb-item-title">${esc(art.title)}</div>
                <div class="st-kb-item-meta">${esc(art.updatedAt || 'Синхронизировано')}</div>
              </button>
            `).join('') : `<div style="padding:12px;color:var(--text-muted);font-size:12px">Статьи не найдены</div>`}
          </div>
        </aside>

        <div class="st-kb-reader">
          ${activeArt ? `
            <div class="st-kb-reader-bar">
              <div style="min-width:0">
                <strong>${esc(activeArt.title)}</strong>
                ${activeArt.repoPath ? `<span class="st-tag" style="margin-left:8px">${esc(activeArt.repoPath)}</span>` : ''}
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-kb-open-main="${esc(activeArt.id)}">${icon('external', 14)} Открыть в Базе знаний</button>
                <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-kb-copy-ai="${esc(activeArt.id)}">${icon('copy', 14)} Копировать для ИИ</button>
                <button type="button" class="st-btn st-btn-primary st-btn-sm" data-st-kb-send-ai="${esc(activeArt.id)}">${icon('sparkles', 14)} Отправить в ИИ-Агент</button>
              </div>
            </div>
          ` : ''}
          <article class="st-kb-article cu-doc-page">
            ${renderedArticleHtml}
          </article>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Tab 6: Labs — Game & Project Features Laboratory
     Spaces + Role-Based Moderation + Flexible Views (1/2/3..10 cols) + Forum
     ------------------------------------------------------------------------ */
  function getLabsDensityClass() {
    if (ui.labLayout !== 'grid') return '';
    if (ui.labGridCols >= 7) return 'is-density-micro';
    if (ui.labGridCols >= 5) return 'is-density-compact';
    return 'is-density-normal';
  }

  function renderLabItemCard(item, opts) {
    const typeMeta = findLabTypeMeta(item.type);
    const stageMeta = findLabStageMeta(item.stage);
    const modMeta = findLabModMeta(item.moderationStatus);
    const commentsCount = Array.isArray(item.comments) ? item.comments.length : 0;
    const accent = item.accentColor || typeMeta.color || '#7b68ee';
    const coverSrc = safeUrl(item.coverUrl);
    const showModBadge = item.moderationStatus && item.moderationStatus !== 'approved';
    const isList = ui.labLayout === 'list-1' || ui.labLayout === 'list-2';
    const showModActions = !!(opts && opts.showModActions);
    const isInlineModOpen = ui.labModInlineId === item.id;

    if (isList && !showModActions) {
      return `
        <article class="st-lab-row" style="--st-lab-accent:${esc(accent)}" data-st-open-lab="${esc(item.id)}">
          <div class="st-lab-row-accent" style="background:${esc(accent)}"></div>
          <div class="st-lab-row-icon" style="background:${esc(accent)}1f;border-color:${esc(accent)}44">${esc(item.icon || '🧪')}</div>
          <div class="st-lab-row-main">
            <div class="st-lab-row-top">
              <h4 class="st-lab-row-title">${esc(item.title)}</h4>
              ${showModBadge ? `<span class="st-lab-mod-pill" style="--st-pill-color:${esc(modMeta.color)}">${esc(modMeta.short)}</span>` : ''}
            </div>
            ${ui.labLayout === 'list-1' && item.summary ? `<p class="st-lab-row-summary">${esc(item.summary)}</p>` : ''}
            <div class="st-lab-row-meta">
              <span class="st-lab-type-pill" style="--st-pill-color:${esc(typeMeta.color)}">${esc(typeMeta.short)}</span>
              <span class="st-lab-stage-pill" style="--st-pill-color:${esc(stageMeta.color)}"><span class="st-status-dot" style="background:${esc(stageMeta.color)}"></span>${esc(stageMeta.short)}</span>
              ${item.testServer ? `<span class="st-lab-server-chip" title="${esc(item.testServer)}">${icon('server', 11)} ${esc(item.testServer)}</span>` : ''}
            </div>
          </div>
          <div class="st-lab-row-right">
            <span class="st-lab-author-mini">${esc(item.authorName || 'Команда')}</span>
            <span class="st-lab-cmt-count" title="Комментарии">${icon('message', 13)} ${commentsCount}</span>
          </div>
        </article>
      `;
    }

    const coverStyle = coverSrc
      ? `background-image: linear-gradient(180deg, rgba(12,14,24,0.18) 0%, rgba(12,14,24,0.72) 100%), url('${esc(coverSrc)}')`
      : `background: linear-gradient(135deg, ${esc(accent)}33 0%, rgba(15,23,42,0.85) 100%)`;

    const modActionsHtml = showModActions ? `
      <div class="st-lab-mod-controls" data-st-stop>
        ${item.moderationNote ? `<div class="st-lab-mod-note-inline">${icon('alert', 13)} <span>${esc(item.moderationNote)}</span></div>` : ''}
        <div class="st-lab-mod-btn-row">
          ${item.moderationStatus !== 'approved' ? `
            <button type="button" class="st-btn st-btn-success st-btn-sm" data-st-mod-approve="${esc(item.id)}">${icon('check', 13)} Одобрить и опубликовать</button>
          ` : ''}
          <button type="button" class="st-btn st-btn-warn st-btn-sm" data-st-mod-prompt="${esc(item.id)}" data-st-mod-decision="changes_requested">На доработку</button>
          <button type="button" class="st-btn st-btn-danger st-btn-sm" data-st-mod-prompt="${esc(item.id)}" data-st-mod-decision="rejected">Отклонить</button>
          <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-open-lab="${esc(item.id)}">Подробнее</button>
        </div>
        ${isInlineModOpen ? `
          <form class="st-lab-mod-inline-form" data-st-form="lab-mod-inline">
            <input type="hidden" name="labId" value="${esc(item.id)}" />
            <input type="hidden" name="decision" value="${esc(ui.labModInlineDecision || 'changes_requested')}" />
            <input type="text" class="st-input" name="note" required placeholder="${ui.labModInlineDecision === 'rejected' ? 'Причина отклонения для автора...' : 'Что нужно доработать автору...'}" />
            <button type="submit" class="st-btn st-btn-primary st-btn-sm">Подтвердить</button>
            <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-action="cancel-inline-mod">Отмена</button>
          </form>
        ` : ''}
      </div>
    ` : '';

    return `
      <article class="st-lab-feat-card ${showModActions ? 'is-mod-card' : ''}" style="--st-lab-accent:${esc(accent)}" data-st-open-lab="${esc(item.id)}">
        <div class="st-lab-feat-cover" style="${coverStyle}">
          <div class="st-lab-feat-accent-bar" style="background:${esc(accent)}"></div>
          <span class="st-lab-feat-icon">${esc(item.icon || '🧪')}</span>
          <div class="st-lab-feat-cover-badges">
            <span class="st-lab-type-pill is-on-cover" style="--st-pill-color:${esc(typeMeta.color)}">${esc(typeMeta.short)}</span>
            ${showModBadge ? `<span class="st-lab-mod-pill is-on-cover" style="--st-pill-color:${esc(modMeta.color)}">${esc(modMeta.short)}</span>` : ''}
          </div>
        </div>
        <div class="st-lab-feat-body">
          <div class="st-lab-feat-stage-row">
            <span class="st-lab-stage-pill" style="--st-pill-color:${esc(stageMeta.color)}">
              <span class="st-status-dot" style="background:${esc(stageMeta.color)}"></span>
              <span class="st-lab-stage-text">${esc(stageMeta.label)}</span>
            </span>
            <span class="st-lab-cmt-count" title="Комментарии">${icon('message', 12)} ${commentsCount}</span>
          </div>
          <h4 class="st-lab-feat-title" title="${esc(item.title)}">${esc(item.title)}</h4>
          ${item.summary ? `<p class="st-lab-feat-summary">${esc(item.summary)}</p>` : ''}
          ${item.testServer ? `<div class="st-lab-server-chip st-lab-feat-server" title="${esc(item.testServer)}">${icon('server', 11)} <span>${esc(item.testServer)}</span></div>` : ''}
          ${!showModActions && item.moderationStatus === 'changes_requested' && item.moderationNote ? `
            <div class="st-lab-mod-note-inline">${icon('alert', 12)} <span>${esc(item.moderationNote)}</span></div>
          ` : ''}
          <div class="st-lab-feat-footer">
            <span class="st-lab-author-mini">${esc(item.authorName || 'Команда')}</span>
            <span class="st-lab-date-mini">${esc(formatShortDate(item.updatedAt || item.createdAt))}</span>
          </div>
          ${modActionsHtml}
        </div>
      </article>
    `;
  }

  function renderLabsTab(state) {
    const actor = getActorContext();
    const accessibleSpaces = getAccessibleSpaces(state, actor);
    if (!accessibleSpaces.length) {
      return `
        <div class="st-main">
          <div class="st-empty">
            <h3 class="st-empty-title">Нет доступных пространств Labs</h3>
            <p class="st-empty-desc">Обратитесь к владельцу или администратору Hub Laconio для выдачи доступа.</p>
          </div>
        </div>
      `;
    }

    let activeSpace = accessibleSpaces.find((s) => s.id === ui.labSpaceId);
    if (!activeSpace) {
      activeSpace = accessibleSpaces[0];
      ui.labSpaceId = activeSpace.id;
    }

    const isSpaceMod = canModerateSpace(activeSpace, actor);
    const canPub = canPublishInSpace(activeSpace, actor);
    const canNewSpace = canCreateSpace(actor);

    const spaceItems = state.labs.filter((l) => l.spaceId === activeSpace.id);
    const approvedItems = spaceItems.filter((l) => l.moderationStatus === 'approved');
    const pendingItems = spaceItems.filter((l) => l.moderationStatus === 'pending_review');
    const nonApprovedAll = spaceItems.filter((l) => l.moderationStatus !== 'approved');
    const myNonApproved = nonApprovedAll.filter((l) => l.authorId === actor.id || l.authorName === actor.name);

    // Ensure valid subtab for user's role
    if (ui.labSubTab === 'moderation' && !isSpaceMod) {
      ui.labSubTab = myNonApproved.length ? 'mine' : 'published';
    }
    if (ui.labSubTab === 'mine' && isSpaceMod) {
      ui.labSubTab = 'moderation';
    }

    const q = ui.search.trim().toLowerCase();
    const filterItems = (list) => list.filter((item) => {
      if (ui.labTypeFilter !== 'all' && item.type !== ui.labTypeFilter) return false;
      if (ui.labStageFilter !== 'all' && item.stage !== ui.labStageFilter) return false;
      if (q) {
        const hay = [item.title, item.summary, item.description, item.testServer, item.authorName, (item.tags || []).join(' ')].join(' ');
        if (!matchesSearch(hay, q)) return false;
      }
      return true;
    });

    const labTypes = getLabTypes();
    const labStages = getLabStages();

    const accessLevelLabel = isSpaceMod
      ? 'Модерация и публикация'
      : (canPub ? 'Прямая публикация' : 'Только предложения (модерация)');

    const accessLevelClass = isSpaceMod ? 'is-mod' : (canPub ? 'is-publish' : 'is-propose');

    const spacesBarHtml = `
      <div class="st-labs-spaces-bar">
        <div class="st-labs-spaces-list" role="tablist" aria-label="Пространства Labs">
          ${accessibleSpaces.map((sp) => {
            const spApproved = state.labs.filter((l) => l.spaceId === sp.id && l.moderationStatus === 'approved').length;
            const spPending = canModerateSpace(sp, actor) ? getPendingCount(state, sp.id) : 0;
            const active = sp.id === activeSpace.id;
            return `
              <button type="button" class="st-labs-space-pill ${active ? 'is-active' : ''}" style="--st-space-color:${esc(sp.accentColor || '#7b68ee')}" data-st-lab-space="${esc(sp.id)}">
                <span class="st-labs-space-emoji">${esc(sp.icon || '🧪')}</span>
                <span class="st-labs-space-name">${esc(sp.shortName || sp.name)}</span>
                ${!sp.isPublic ? `<span class="st-labs-space-lock" title="Приватное пространство">${icon('lock', 11)}</span>` : ''}
                <span class="st-labs-space-cnt">${spApproved}</span>
                ${spPending > 0 ? `<span class="st-labs-space-pending" title="На модерации: ${spPending}">${spPending}</span>` : ''}
              </button>
            `;
          }).join('')}
        </div>
        <div class="st-labs-spaces-right">
          <div class="st-labs-access-badge ${accessLevelClass}" title="Ваша текущая роль: ${esc(actor.roleName)} · Права в этом пространстве: ${esc(accessLevelLabel)}">
            <span class="st-status-dot" style="background:${esc(actor.roleColor)}"></span>
            <span class="st-labs-access-role">${esc(actor.roleName)}</span>
            <span class="st-labs-access-sep">·</span>
            <span>${esc(accessLevelLabel)}</span>
          </div>
          ${canNewSpace ? `
            <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-action="open-add-lab-space">
              ${icon('plus', 13)} Пространство
            </button>
          ` : ''}
        </div>
      </div>
    `;

    const spaceHeaderHtml = `
      <section class="st-labs-space-banner" style="--st-space-color:${esc(activeSpace.accentColor || '#7b68ee')}">
        <div class="st-labs-space-banner-left">
          <span class="st-labs-space-banner-icon">${esc(activeSpace.icon || '🧪')}</span>
          <div style="min-width:0">
            <div class="st-labs-space-banner-title-row">
              <h2 class="st-labs-space-banner-title">${esc(activeSpace.name)}</h2>
              <span class="st-tag">${activeSpace.requireModeration && !activeSpace.allowMemberDirectPublish ? 'Модерация заявок' : 'Прямая публикация участников'}</span>
              ${!activeSpace.isPublic ? `<span class="st-tag">${icon('lock', 11)} Доступ по ролям/участникам</span>` : ''}
            </div>
            <p class="st-labs-space-banner-desc">${esc(activeSpace.description || 'Лаборатория игровых серверов, плагинов, мини-игр, ресурс-паков, ботов и механик.')}</p>
          </div>
        </div>
        <div class="st-labs-space-banner-actions">
          ${(canNewSpace || (activeSpace.ownerId && activeSpace.ownerId === actor.id)) && !activeSpace.isDefault ? `
            <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-edit-lab-space="${esc(activeSpace.id)}" title="Настройки доступа пространства">
              ${icon('settings', 14)} Доступ
            </button>
          ` : ''}
          <button type="button" class="st-btn st-btn-primary st-btn-sm" data-st-action="open-add-lab">
            ${icon('plus', 14)} ${canPub ? 'Добавить фичу / материал' : 'Предложить фичу / идею'}
          </button>
        </div>
      </section>
    `;

    const subTabsHtml = `
      <div class="st-labs-subbar">
        <div class="st-seg-tabs">
          <button type="button" class="st-seg-tab ${ui.labSubTab === 'published' ? 'is-active' : ''}" data-st-lab-subtab="published">
            Опубликованные <span class="st-seg-count">${approvedItems.length}</span>
          </button>
          ${isSpaceMod ? `
            <button type="button" class="st-seg-tab ${ui.labSubTab === 'moderation' ? 'is-active' : ''}" data-st-lab-subtab="moderation">
              На модерации <span class="st-seg-count ${pendingItems.length > 0 ? 'is-warn' : ''}">${pendingItems.length}</span>
            </button>
          ` : (myNonApproved.length > 0 ? `
            <button type="button" class="st-seg-tab ${ui.labSubTab === 'mine' ? 'is-active' : ''}" data-st-lab-subtab="mine">
              Мои заявки <span class="st-seg-count is-warn">${myNonApproved.length}</span>
            </button>
          ` : '')}
        </div>

        <div class="st-labs-filters-and-view">
          <select class="st-pill-select" data-st-lab-filter="type" aria-label="Тип фичи">
            <option value="all" ${ui.labTypeFilter === 'all' ? 'selected' : ''}>Тип: Все</option>
            ${labTypes.map((t) => `<option value="${esc(t.id)}" ${ui.labTypeFilter === t.id ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}
          </select>
          <select class="st-pill-select" data-st-lab-filter="stage" aria-label="Стадия">
            <option value="all" ${ui.labStageFilter === 'all' ? 'selected' : ''}>Этап: Все</option>
            ${labStages.map((s) => `<option value="${esc(s.id)}" ${ui.labStageFilter === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
          </select>

          ${ui.labSubTab === 'published' ? `
            <div class="st-labs-view-switcher" role="group" aria-label="Вид отображения Labs">
              <button type="button" class="st-view-btn ${ui.labLayout === 'list-1' ? 'is-active' : ''}" data-st-lab-layout="list-1" title="Список (1 колонка)">
                ${icon('list', 14)} <span>Список</span>
              </button>
              <button type="button" class="st-view-btn ${ui.labLayout === 'list-2' ? 'is-active' : ''}" data-st-lab-layout="list-2" title="Двойной список (2 колонки)">
                ${icon('columns', 14)} <span>2 кол.</span>
              </button>
              <button type="button" class="st-view-btn ${ui.labLayout === 'grid' ? 'is-active' : ''}" data-st-lab-layout="grid" title="Сетка (3–10 колонок)">
                ${icon('grid', 14)} <span>Сетка</span>
              </button>
              ${ui.labLayout === 'grid' ? `
                <div class="st-cols-picker" title="Количество карточек в ряд (3–10)">
                  ${LAB_GRID_PRESETS.map((n) => `
                    <button type="button" class="st-col-num ${ui.labGridCols === n ? 'is-active' : ''}" data-st-lab-cols="${n}">${n}</button>
                  `).join('')}
                  <input type="range" class="st-cols-slider" min="3" max="10" step="1" value="${ui.labGridCols}" data-st-lab-cols-slider aria-label="Колонок в сетке: ${ui.labGridCols}" title="Колонок в ряд: ${ui.labGridCols}" />
                  <span class="st-cols-readout">${ui.labGridCols}</span>
                </div>
              ` : ''}
            </div>
          ` : ''}
        </div>
      </div>
    `;

    let contentHtml = '';
    if (ui.labSubTab === 'moderation' && isSpaceMod) {
      const modFiltered = filterItems(nonApprovedAll).filter((item) => {
        if (ui.labModFilter !== 'all' && item.moderationStatus !== ui.labModFilter) return false;
        return true;
      });
      // Sort pending_review first
      modFiltered.sort((a, b) => {
        const order = { pending_review: 0, changes_requested: 1, rejected: 2 };
        return (order[a.moderationStatus] ?? 9) - (order[b.moderationStatus] ?? 9);
      });

      const modFilterPills = `
        <div class="st-labs-mod-filter-bar">
          <button type="button" class="st-btn st-btn-sm ${ui.labModFilter === 'all' ? 'is-active' : 'st-btn-ghost'}" data-st-lab-mod-filter="all">Все заявки (${nonApprovedAll.length})</button>
          <button type="button" class="st-btn st-btn-sm ${ui.labModFilter === 'pending_review' ? 'is-active' : 'st-btn-ghost'}" data-st-lab-mod-filter="pending_review">Ждут решения (${pendingItems.length})</button>
          <button type="button" class="st-btn st-btn-sm ${ui.labModFilter === 'changes_requested' ? 'is-active' : 'st-btn-ghost'}" data-st-lab-mod-filter="changes_requested">На доработке (${spaceItems.filter((x) => x.moderationStatus === 'changes_requested').length})</button>
          <button type="button" class="st-btn st-btn-sm ${ui.labModFilter === 'rejected' ? 'is-active' : 'st-btn-ghost'}" data-st-lab-mod-filter="rejected">Отклонённые (${spaceItems.filter((x) => x.moderationStatus === 'rejected').length})</button>
        </div>
      `;

      contentHtml = `
        ${modFilterPills}
        ${modFiltered.length ? `
          <div class="st-labs-mod-grid">
            ${modFiltered.map((item) => renderLabItemCard(item, { showModActions: true })).join('')}
          </div>
        ` : `
          <div class="st-empty">
            <h3 class="st-empty-title">Очередь модерации пуста</h3>
            <p class="st-empty-desc">Все предложенные идеи в пространстве «${esc(activeSpace.name)}» уже рассмотрены.</p>
          </div>
        `}
      `;
    } else if (ui.labSubTab === 'mine') {
      const mineFiltered = filterItems(myNonApproved);
      contentHtml = mineFiltered.length ? `
        <div class="st-labs-mod-grid">
          ${mineFiltered.map((item) => renderLabItemCard(item, { showModActions: false })).join('')}
        </div>
      ` : `
        <div class="st-empty">
          <h3 class="st-empty-title">Нет заявок на проверке</h3>
          <p class="st-empty-desc">Вы можете предложить новую игровую фичу, плагин, бота или механику для этого пространства.</p>
        </div>
      `;
    } else {
      const visiblePublished = filterItems(approvedItems);
      if (visiblePublished.length) {
        const containerClass =
          ui.labLayout === 'list-1' ? 'st-labs-list is-cols-1' :
          ui.labLayout === 'list-2' ? 'st-labs-list is-cols-2' :
          `st-labs-cards-grid ${getLabsDensityClass()}`;
        const styleAttr = ui.labLayout === 'grid' ? ` style="--st-labs-cols:${ui.labGridCols}"` : '';
        contentHtml = `
          <div class="${containerClass}"${styleAttr}>
            ${visiblePublished.map((item) => renderLabItemCard(item, { showModActions: false })).join('')}
          </div>
        `;
      } else {
        contentHtml = `
          <div class="st-empty">
            ${emptyGlassCubeSvg()}
            <h3 class="st-empty-title">В этом пространстве пока нет подходящих фич</h3>
            <p class="st-empty-desc">Сбросьте фильтры или ${canPub ? 'добавьте первый экспериментальный сервер, плагин, мини-игру или бота' : 'предложите свою идею на модерацию'}.</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
              ${(ui.labTypeFilter !== 'all' || ui.labStageFilter !== 'all' || ui.search.trim()) ? `<button type="button" class="st-btn st-btn-outline" data-st-action="reset-lab-filters">Сбросить фильтры</button>` : ''}
              <button type="button" class="st-btn st-btn-primary" data-st-action="open-add-lab">${icon('plus', 14)} ${canPub ? 'Добавить фичу' : 'Предложить идею'}</button>
            </div>
          </div>
        `;
      }
    }

    return `
      <div class="st-main st-labs-main">
        <div class="st-labs-wrap st-labs-wrap-wide">
          ${spacesBarHtml}
          ${spaceHeaderHtml}
          ${subTabsHtml}
          ${contentHtml}
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Modals (Warehouse Asset, Tool, Prompt, Export, Lab Detail, Lab Form, Space Form)
     ------------------------------------------------------------------------ */
  function renderModal(state) {
    if (!ui.modal) return '';
    const m = ui.modal;
    const actor = getActorContext();

    /* --- 1. Warehouse Asset Detail Modal --- */
    if (m.type === 'asset-detail') {
      const asset = state.assets.find((a) => a.id === m.id);
      if (!asset) return '';
      const tm = findTypeMeta(asset.type);
      const sm = findStatusMeta(asset.status || 'ready');
      const cm = findChannelMeta(asset.channel);
      const imgSrc = safeUrl(asset.previewUrl) || fallbackPreviewSvg(asset.title, tm.color);
      const hasCode = !!(asset.codeSnippet && String(asset.codeSnippet).trim());
      return `
        <div class="st-modal-backdrop" data-st-close-backdrop>
          <div class="st-modal st-modal-lg" role="dialog" aria-modal="true">
            <div class="st-modal-head">
              <h3 class="st-modal-title">${esc(asset.title)}</h3>
              <button type="button" class="st-modal-close" data-st-action="close-modal" title="Закрыть">${icon('close', 18)}</button>
            </div>
            <div class="st-modal-body">
              <div class="st-detail-grid">
                <div>
                  <img class="st-detail-preview" src="${esc(imgSrc)}" alt="${esc(asset.title)}" />
                  <p style="margin:12px 0 0;color:var(--text-secondary);line-height:1.55">${esc(asset.description || '')}</p>
                  <div class="st-card-tags" style="margin-top:12px">
                    ${(asset.tags || []).map((t) => `<span class="st-tag">#${esc(t)}</span>`).join('')}
                  </div>
                </div>
                <div class="st-detail-meta-list">
                  <div class="st-detail-meta-row"><span>Тип ресурса</span><strong>${esc(tm.label)}</strong></div>
                  <div class="st-detail-meta-row"><span>Статус</span><strong style="color:${esc(sm.color)}">${esc(sm.label)}</strong></div>
                  <div class="st-detail-meta-row"><span>Канал</span><strong>${esc(cm.label)}</strong></div>
                  <div class="st-detail-meta-row"><span>Формат</span><strong>${esc(asset.format || '—')}</strong></div>
                  <div class="st-detail-meta-row"><span>Исходники</span><strong>${hasAssetSource(asset) ? 'Есть' : 'Нет'}</strong></div>
                  <div class="st-detail-meta-row"><span>Версия</span><strong>v${esc(asset.version || '1.0')}</strong></div>
                  <div class="st-detail-meta-row"><span>Автор</span><strong>${esc(asset.author || 'Команда Laconio')}</strong></div>
                  <div class="st-detail-meta-row"><span>Коллекция</span><strong>${esc(asset.collection || 'Общая')}</strong></div>
                  <div class="st-detail-meta-row"><span>Обновлён</span><strong>${esc(asset.updatedAt || 'Сегодня')}</strong></div>
                  ${safeUrl(asset.externalUrl) ? `<div class="st-detail-meta-row"><span>Ссылка</span><a href="${esc(safeUrl(asset.externalUrl))}" target="_blank" rel="noopener noreferrer">Открыть ↗</a></div>` : ''}
                </div>
              </div>
              ${hasCode ? `
                <div class="st-code-wrap" style="margin-top:16px">
                  <div class="st-code-head">
                    <span>Исходный код / Конфиг (${esc(asset.format || 'Code')})</span>
                    <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-copy-asset-code="${esc(asset.id)}">${icon('copy', 13)} Копировать код</button>
                  </div>
                  <pre class="st-code-block"><code>${highlightCode(asset.codeSnippet)}</code></pre>
                </div>
              ` : ''}
            </div>
            <div class="st-modal-footer">
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-edit-asset="${esc(asset.id)}">${icon('edit', 14)} Редактировать</button>
                <button type="button" class="st-btn st-btn-danger st-btn-sm" data-st-delete-asset="${esc(asset.id)}">${icon('trash', 14)} Удалить</button>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                ${safeUrl(asset.externalUrl) ? `
                  <a class="st-btn st-btn-outline st-btn-sm" href="${esc(safeUrl(asset.externalUrl))}" target="_blank" rel="noopener noreferrer">
                    ${icon('external', 14)} Открыть ссылку
                  </a>
                ` : ''}
                <button type="button" class="st-btn st-btn-outline st-btn-sm ${asset.pinned ? 'is-active' : ''}" data-st-toggle-pin="${esc(asset.id)}">
                  ${icon('pin', 14)} ${asset.pinned ? 'Закреплено' : 'Закрепить'}
                </button>
                <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-toggle-save="${esc(asset.id)}">
                  ${icon(asset.saved ? 'bookmark-fill' : 'bookmark', 14)} ${asset.saved ? 'В библиотеке' : 'Сохранить'}
                </button>
                <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-send-asset-ai="${esc(asset.id)}">
                  ${icon('sparkles', 14)} В ИИ-Агент
                </button>
                <button type="button" class="st-btn st-btn-primary st-btn-sm" data-st-export-asset="${esc(asset.id)}">
                  ${icon('download', 14)} Экспорт в ${esc(state.exportSettings.targetApp)}
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    /* --- 2. Warehouse Asset Create / Edit Form Modal --- */
    if (m.type === 'asset-form') {
      const existing = m.id ? state.assets.find((a) => a.id === m.id) : null;
      const types = getAssetTypes();
      const statuses = getAssetStatuses();
      const channels = getChannels();
      const previewUrl = m.draftPreview !== undefined ? m.draftPreview : (existing ? existing.previewUrl : '');
      return `
        <div class="st-modal-backdrop" data-st-close-backdrop>
          <div class="st-modal st-modal-lg" role="dialog" aria-modal="true">
            <div class="st-modal-head">
              <h3 class="st-modal-title">${existing ? 'Редактировать ресурс склада' : 'Добавить ресурс на склад'}</h3>
              <button type="button" class="st-modal-close" data-st-action="close-modal">${icon('close', 18)}</button>
            </div>
            <form data-st-form="asset">
              <input type="hidden" name="id" value="${esc(existing ? existing.id : '')}" />
              <div class="st-modal-body">
                <div class="st-form-grid">
                  <div class="st-field is-full">
                    <label class="st-label">Название ресурса *</label>
                    <input type="text" class="st-input" name="title" required value="${esc(existing ? existing.title : '')}" placeholder="Например: Ресурс-пак Paxmain Core или Конфиг ивента" />
                  </div>
                  <div class="st-field">
                    <label class="st-label">Тип ресурса</label>
                    <select class="st-select" name="type">
                      ${types.map((t) => `<option value="${esc(t.id)}" ${existing && existing.type === t.id ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="st-field">
                    <label class="st-label">Статус готовности</label>
                    <select class="st-select" name="status">
                      ${statuses.map((s) => `<option value="${esc(s.id)}" ${(existing ? (existing.status || 'ready') : 'ready') === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="st-field">
                    <label class="st-label">Канал / Инструмент</label>
                    <select class="st-select" name="channel">
                      ${channels.map((c) => `<option value="${esc(c.id)}" ${existing && existing.channel === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="st-field">
                    <label class="st-label">Формат</label>
                    <input type="text" class="st-input" name="format" value="${esc(existing ? existing.format : '.zip / .png')}" placeholder=".jar, .bbmodel, .png, .yml, URL..." />
                  </div>
                  <div class="st-field">
                    <label class="st-label">Стиль / Категория</label>
                    <input type="text" class="st-input" name="style" value="${esc(existing ? existing.style : 'Рабочий')}" placeholder="Пиксель-арт, Технический, PBR..." />
                  </div>
                  <div class="st-field">
                    <label class="st-label">Версия</label>
                    <input type="text" class="st-input" name="version" value="${esc(existing ? existing.version : '1.0.0')}" />
                  </div>
                  <div class="st-field">
                    <label class="st-label">Автор</label>
                    <input type="text" class="st-input" name="author" value="${esc(existing ? existing.author : actor.name)}" />
                  </div>
                  <div class="st-field">
                    <label class="st-label">Рабочий раздел / Коллекция</label>
                    <input type="text" class="st-input" name="collection" value="${esc(existing ? existing.collection : 'Paxmain Core')}" />
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Теги (через запятую)</label>
                    <input type="text" class="st-input" name="tags" value="${esc(existing ? (existing.tags || []).join(', ') : '')}" placeholder="paxmain, 1.21.4, plugin, texture" />
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Превью-изображение (автосжатие &lt;640px)</label>
                    <div class="st-upload-box">
                      ${previewUrl ? `<img class="st-upload-preview" src="${esc(previewUrl)}" alt="Превью" />` : `<div class="st-upload-preview" style="display:flex;align-items:center;justify-content:center;color:var(--text-muted)">${icon('image', 22)}</div>`}
                      <div style="display:flex;flex-direction:column;gap:6px;flex:1">
                        <input type="file" accept="image/*" data-st-upload-preview="asset" />
                        <input type="text" class="st-input" name="previewUrl" value="${esc(previewUrl)}" placeholder="Или вставьте URL / data:image..." />
                      </div>
                    </div>
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Ссылка на файл / репозиторий / макет (необязательно)</label>
                    <input type="url" class="st-input" name="externalUrl" value="${esc(existing ? existing.externalUrl : '')}" placeholder="https://..." />
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Описание</label>
                    <textarea class="st-textarea" name="description" rows="3" placeholder="Назначение, требования к версии и где применяется...">${esc(existing ? existing.description : '')}</textarea>
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Исходный код / YAML / JSON / Промпт (необязательно)</label>
                    <textarea class="st-textarea" name="codeSnippet" rows="5" style="font-family:var(--font-mono)" placeholder="# Вставьте конфиг, код или текст промпта...">${esc(existing ? existing.codeSnippet : '')}</textarea>
                  </div>
                  <div class="st-field is-full" style="display:flex;gap:16px;flex-wrap:wrap">
                    <label class="st-checkbox-row"><input type="checkbox" name="hasSource" ${!existing || existing.hasSource ? 'checked' : ''} /> Есть исходники</label>
                    <label class="st-checkbox-row"><input type="checkbox" name="pinned" ${existing && existing.pinned ? 'checked' : ''} /> Закрепить вверху склада</label>
                    <label class="st-checkbox-row"><input type="checkbox" name="saved" ${!existing || existing.saved ? 'checked' : ''} /> В «Мою библиотеку»</label>
                    <label class="st-checkbox-row"><input type="checkbox" name="onDisk" ${existing && existing.onDisk ? 'checked' : ''} /> Есть на диске</label>
                  </div>
                </div>
              </div>
              <div class="st-modal-footer">
                <button type="button" class="st-btn st-btn-ghost" data-st-action="close-modal">Отмена</button>
                <button type="submit" class="st-btn st-btn-primary">${existing ? 'Сохранить изменения' : 'Добавить на склад'}</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    /* --- 3. Tool Form Modal --- */
    if (m.type === 'tool-form') {
      const existing = m.id ? state.tools.find((t) => t.id === m.id) : null;
      return `
        <div class="st-modal-backdrop" data-st-close-backdrop>
          <div class="st-modal" role="dialog" aria-modal="true">
            <div class="st-modal-head">
              <h3 class="st-modal-title">${existing ? 'Настроить инструмент' : 'Подключить программу или сервис'}</h3>
              <button type="button" class="st-modal-close" data-st-action="close-modal">${icon('close', 18)}</button>
            </div>
            <form data-st-form="tool">
              <input type="hidden" name="id" value="${esc(existing ? existing.id : '')}" />
              <div class="st-modal-body">
                <div class="st-form-grid">
                  <div class="st-field">
                    <label class="st-label">Название *</label>
                    <input type="text" class="st-input" name="name" required value="${esc(existing ? existing.name : '')}" placeholder="Например: Blockbench Web" />
                  </div>
                  <div class="st-field">
                    <label class="st-label">Категория</label>
                    <input type="text" class="st-input" name="category" value="${esc(existing ? existing.category : '3D / Моделинг')}" />
                  </div>
                  <div class="st-field">
                    <label class="st-label">Режим запуска</label>
                    <select class="st-select" name="mode">
                      <option value="embed" ${existing && existing.mode === 'embed' ? 'selected' : ''}>Встроенный внутри Hub Laconio (iframe)</option>
                      <option value="external" ${!existing || existing.mode === 'external' ? 'selected' : ''}>Внешний сайт (новая вкладка)</option>
                      <option value="uri" ${existing && existing.mode === 'uri' ? 'selected' : ''}>Десктопный URI (vscode://, blender://)</option>
                      <option value="builtin-ai" ${existing && existing.mode === 'builtin-ai' ? 'selected' : ''}>Встроенный Antigravity AI (Split & Fullscreen)</option>
                    </select>
                  </div>
                  <div class="st-field">
                    <label class="st-label">Акцентный цвет</label>
                    <input type="color" class="st-input" name="accentColor" value="${esc(existing && existing.accentColor ? existing.accentColor : '#7b68ee')}" style="height:36px;padding:4px" />
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">URL или URI-схема</label>
                    <input type="text" class="st-input" name="url" value="${esc(existing ? existing.url : '')}" placeholder="https://... или vscode://file/..." />
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Embed / Iframe URL (если отличается от основного URL)</label>
                    <input type="text" class="st-input" name="embedUrl" value="${esc(existing ? (existing.iframeUrl || existing.embedUrl || '') : '')}" placeholder="https://www.figma.com/embed?..." />
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Подсказка для встроенного просмотра (X-Frame / вход)</label>
                    <input type="text" class="st-input" name="embedNote" value="${esc(existing ? existing.embedNote : '')}" placeholder="Например: требуется вход в аккаунт или используйте кнопку новой вкладки" />
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Описание</label>
                    <textarea class="st-textarea" name="description" rows="2">${esc(existing ? existing.description : '')}</textarea>
                  </div>
                  <div class="st-field is-full" style="display:flex;gap:16px;flex-wrap:wrap">
                    <label class="st-checkbox-row"><input type="checkbox" name="connected" ${!existing || existing.connected ? 'checked' : ''} /> Подключено</label>
                    <label class="st-checkbox-row"><input type="checkbox" name="supportsSplitScreen" ${!existing || existing.supportsSplitScreen !== false ? 'checked' : ''} /> Поддерживает Split-Screen</label>
                  </div>
                </div>
              </div>
              <div class="st-modal-footer">
                <button type="button" class="st-btn st-btn-ghost" data-st-action="close-modal">Отмена</button>
                <button type="submit" class="st-btn st-btn-primary">Сохранить</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    /* --- 4. Prompt Form Modal (Preserved) --- */
    if (m.type === 'prompt-form') {
      const existing = m.id ? state.prompts.find((p) => p.id === m.id) : null;
      return `
        <div class="st-modal-backdrop" data-st-close-backdrop>
          <div class="st-modal st-modal-lg" role="dialog" aria-modal="true">
            <div class="st-modal-head">
              <h3 class="st-modal-title">${existing ? 'Редактировать промпт' : 'Новый шаблон промпта'}</h3>
              <button type="button" class="st-modal-close" data-st-action="close-modal">${icon('close', 18)}</button>
            </div>
            <form data-st-form="prompt">
              <input type="hidden" name="id" value="${esc(existing ? existing.id : '')}" />
              <div class="st-modal-body">
                <div class="st-form-grid">
                  <div class="st-field">
                    <label class="st-label">Название *</label>
                    <input type="text" class="st-input" name="title" required value="${esc(existing ? existing.title : '')}" placeholder="Например: Баланс крафта Т3" />
                  </div>
                  <div class="st-field">
                    <label class="st-label">Категория</label>
                    <input type="text" class="st-input" name="category" value="${esc(existing ? existing.category : 'Геймдизайн')}" />
                  </div>
                  <div class="st-field">
                    <label class="st-label">Агент по умолчанию</label>
                    <select class="st-select" name="agentId">
                      ${state.agents.map((ag) => `<option value="${esc(ag.id)}" ${existing && existing.agentId === ag.id ? 'selected' : ''}>${esc(ag.name)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="st-field">
                    <label class="st-label">Мощность</label>
                    <select class="st-select" name="effort">
                      ${EFFORTS_LIST.map((ef) => `<option value="${ef}" ${(existing ? existing.effort : 'High') === ef ? 'selected' : ''}>${ef}</option>`).join('')}
                    </select>
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Теги (через запятую)</label>
                    <input type="text" class="st-input" name="tags" value="${esc(existing ? (existing.tags || []).join(', ') : '')}" placeholder="balance, yaml, server" />
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Краткое описание</label>
                    <input type="text" class="st-input" name="description" value="${esc(existing ? existing.description : '')}" />
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Текст шаблона (используйте переменные вида <code>{{server}}</code>, <code>{{mechanic}}</code>) *</label>
                    <textarea class="st-textarea" name="template" rows="6" required style="font-family:var(--font-mono)">${esc(existing ? existing.template : 'Проанализируй механику {{mechanic}} на сервере {{server}} и предложи 3 улучшения для {{target}}.')}</textarea>
                  </div>
                </div>
              </div>
              <div class="st-modal-footer">
                <button type="button" class="st-btn st-btn-ghost" data-st-action="close-modal">Отмена</button>
                <button type="submit" class="st-btn st-btn-primary">Сохранить промпт</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    /* --- 5. Rich Labs Feature Detail Modal (with Forum Comments & Moderation) --- */
    if (m.type === 'lab-detail') {
      const item = state.labs.find((l) => l.id === m.id);
      if (!item) return '';
      const space = state.labSpaces.find((s) => s.id === item.spaceId) || { name: 'Labs', icon: '🧪' };
      const typeMeta = findLabTypeMeta(item.type);
      const stageMeta = findLabStageMeta(item.stage);
      const modMeta = findLabModMeta(item.moderationStatus);
      const authorRoleMeta = findRoleMeta(item.authorRole);
      const isMod = canModerateSpace(item.spaceId, actor);
      const canEdit = canEditLab(item, actor);
      const accent = item.accentColor || typeMeta.color || '#7b68ee';
      const coverSrc = safeUrl(item.coverUrl);
      const comments = Array.isArray(item.comments) ? item.comments : [];
      const replyTarget = ui.labReplyToId ? comments.find((c) => c.id === ui.labReplyToId) : null;
      const stages = getLabStages();

      const coverStyle = coverSrc
        ? `background-image: linear-gradient(180deg, rgba(12,14,24,0.28) 0%, rgba(12,14,24,0.88) 100%), url('${esc(coverSrc)}')`
        : `background: linear-gradient(135deg, ${esc(accent)}55 0%, #141624 100%)`;

      const linkKindLabel = (kind) => {
        if (kind === 'download') return 'Скачать';
        if (kind === 'repo') return 'Репозиторий';
        if (kind === 'bot') return 'Бот';
        if (kind === 'docs') return 'Документация';
        return 'Ссылка';
      };

      return `
        <div class="st-modal-backdrop" data-st-close-backdrop>
          <div class="st-modal st-modal-xl" role="dialog" aria-modal="true">
            <div class="st-lab-detail-hero" style="${coverStyle}">
              <div class="st-lab-detail-hero-top">
                <div class="st-lab-detail-chips">
                  <span class="st-lab-detail-space-chip">${esc(space.icon || '🧪')} ${esc(space.name)}</span>
                  <span class="st-lab-type-pill is-on-cover" style="--st-pill-color:${esc(typeMeta.color)}">${esc(typeMeta.label)}</span>
                  <span class="st-lab-stage-pill is-on-cover" style="--st-pill-color:${esc(stageMeta.color)}"><span class="st-status-dot" style="background:${esc(stageMeta.color)}"></span>${esc(stageMeta.label)}</span>
                  ${item.moderationStatus !== 'approved' ? `<span class="st-lab-mod-pill is-on-cover" style="--st-pill-color:${esc(modMeta.color)}">${esc(modMeta.label)}</span>` : ''}
                </div>
                <button type="button" class="st-modal-close st-modal-close-light" data-st-action="close-modal" title="Закрыть">${icon('close', 18)}</button>
              </div>
              <div class="st-lab-detail-hero-bottom">
                <span class="st-lab-detail-emoji" style="border-color:${esc(accent)}88">${esc(item.icon || '🧪')}</span>
                <div style="min-width:0;flex:1">
                  <h2 class="st-lab-detail-title">${esc(item.title)}</h2>
                  <div class="st-lab-detail-author-line">
                    <span>Автор: <strong>${esc(item.authorName || 'Команда Laconio')}</strong></span>
                    <span class="st-role-chip" style="--st-role-color:${esc(authorRoleMeta.color)}">${esc(authorRoleMeta.name)}</span>
                    <span>·</span>
                    <span>Обновлено: ${esc(formatDateTime(item.updatedAt || item.createdAt))}</span>
                  </div>
                </div>
              </div>
            </div>

            ${(canEdit || isMod) ? `
              <div class="st-lab-detail-toolbar">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                  <label class="st-label" style="margin:0">Этап:</label>
                  <select class="st-pill-select" data-st-lab-stage-change="${esc(item.id)}" aria-label="Изменить этап фичи">
                    ${stages.map((st) => `<option value="${esc(st.id)}" ${item.stage === st.id ? 'selected' : ''}>${esc(st.label)}</option>`).join('')}
                  </select>
                </div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  ${canEdit ? `<button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-edit-lab="${esc(item.id)}">${icon('edit', 13)} Редактировать</button>` : ''}
                  ${canEdit ? `<button type="button" class="st-btn st-btn-danger st-btn-sm" data-st-delete-lab="${esc(item.id)}">${icon('trash', 13)} Удалить</button>` : ''}
                </div>
              </div>
            ` : ''}

            <div class="st-modal-body st-lab-detail-body">
              ${(item.moderationStatus !== 'approved' || item.moderationNote) ? `
                <div class="st-lab-mod-banner is-${esc(item.moderationStatus)}">
                  <div class="st-lab-mod-banner-head">
                    <strong>${esc(modMeta.label)}</strong>
                    ${item.moderatedBy ? `<span>Проверил: ${esc(item.moderatedBy)}</span>` : ''}
                  </div>
                  ${item.moderationNote ? `<p class="st-lab-mod-banner-note">${esc(item.moderationNote)}</p>` : `<p class="st-lab-mod-banner-note">${item.moderationStatus === 'pending_review' ? 'Материал ожидает проверки модератором пространства перед публикацией в общем каталоге.' : ''}</p>`}
                </div>
              ` : ''}

              ${isMod ? `
                <form class="st-lab-mod-panel" data-st-form="lab-mod-detail">
                  <input type="hidden" name="labId" value="${esc(item.id)}" />
                  <div class="st-lab-mod-panel-title">${icon('shield', 14)} Панель модерации пространства</div>
                  <div class="st-lab-mod-panel-row">
                    <input type="text" class="st-input" name="note" value="${esc(item.moderationNote || '')}" placeholder="Комментарий модератора (обязательно для возврата на доработку / отклонения)..." />
                    <div class="st-lab-mod-panel-btns">
                      <button type="submit" name="decision" value="approved" class="st-btn st-btn-success st-btn-sm">${icon('check', 13)} Одобрить</button>
                      <button type="submit" name="decision" value="changes_requested" class="st-btn st-btn-warn st-btn-sm">На доработку</button>
                      <button type="submit" name="decision" value="rejected" class="st-btn st-btn-danger st-btn-sm">Отклонить</button>
                    </div>
                  </div>
                </form>
              ` : ''}

              ${item.summary ? `<p class="st-lab-detail-lead">${esc(item.summary)}</p>` : ''}

              ${item.testServer ? `
                <div class="st-lab-test-server-box">
                  <div style="display:flex;align-items:center;gap:10px;min-width:0">
                    <span class="st-lab-ts-icon">${icon('server', 16)}</span>
                    <div style="min-width:0">
                      <div class="st-lab-ts-label">Тестовый сервер / окружение</div>
                      <code class="st-lab-ts-val">${esc(item.testServer)}</code>
                    </div>
                  </div>
                  <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-copy-text="${esc(item.testServer)}" data-st-copy-msg="Адрес тестового сервера скопирован">
                    ${icon('copy', 13)} Копировать
                  </button>
                </div>
              ` : ''}

              ${item.description ? `
                <section class="st-lab-detail-section">
                  <h4 class="st-lab-detail-sec-title">Подробное описание</h4>
                  <div class="st-lab-detail-text">${esc(item.description).replace(/\n/g, '<br/>')}</div>
                </section>
              ` : ''}

              ${item.howToLaunch ? `
                <section class="st-lab-detail-section">
                  <div class="st-lab-detail-sec-head">
                    <h4 class="st-lab-detail-sec-title">Как запустить / тестировать</h4>
                    <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-copy-text="${esc(item.howToLaunch)}" data-st-copy-msg="Инструкция запуска скопирована">
                      ${icon('copy', 13)} Копировать инструкцию
                    </button>
                  </div>
                  <div class="st-lab-launch-box">${esc(item.howToLaunch).replace(/\n/g, '<br/>')}</div>
                </section>
              ` : ''}

              ${Array.isArray(item.links) && item.links.length ? `
                <section class="st-lab-detail-section">
                  <h4 class="st-lab-detail-sec-title">Ссылки, сборки и репозитории</h4>
                  <div class="st-lab-links-list">
                    ${item.links.map((lk) => {
                      const href = safeUrl(lk.url);
                      if (!href) return '';
                      return `
                        <a class="st-lab-link-chip" href="${esc(href)}" target="_blank" rel="noopener noreferrer">
                          <span class="st-lab-link-kind">${esc(linkKindLabel(lk.kind))}</span>
                          <span class="st-lab-link-label">${esc(lk.label || href)}</span>
                          ${icon('external', 12)}
                        </a>
                      `;
                    }).join('')}
                  </div>
                </section>
              ` : ''}

              ${Array.isArray(item.attachments) && item.attachments.length ? `
                <section class="st-lab-detail-section">
                  <h4 class="st-lab-detail-sec-title">Вложения и файлы (${item.attachments.length})</h4>
                  <div class="st-lab-links-list">
                    ${item.attachments.map((att) => {
                      const href = safeUrl(att.url);
                      const sizeLabel = att.size ? ` · ${esc(att.size)}` : '';
                      if (href) {
                        return `
                          <a class="st-lab-link-chip" href="${esc(href)}" target="_blank" rel="noopener noreferrer">
                            <span class="st-lab-link-kind">${esc(att.kind || 'Файл')}</span>
                            <span class="st-lab-link-label">${esc(att.name || href)}${sizeLabel}</span>
                            ${icon('download', 12)}
                          </a>
                        `;
                      }
                      return `<span class="st-lab-link-chip"><span class="st-lab-link-kind">${esc(att.kind || 'Файл')}</span><span class="st-lab-link-label">${esc(att.name || 'Файл')}${sizeLabel}</span></span>`;
                    }).join('')}
                  </div>
                </section>
              ` : ''}

              ${Array.isArray(item.tags) && item.tags.length ? `
                <div class="st-card-tags" style="margin-bottom:18px">
                  ${item.tags.map((t) => `<span class="st-tag">#${esc(t)}</span>`).join('')}
                </div>
              ` : ''}

              <section class="st-lab-forum">
                <div class="st-lab-forum-head">
                  <h4 class="st-lab-detail-sec-title">${icon('message', 15)} Обсуждение и отзывы тестировщиков (${comments.length})</h4>
                </div>

                <div class="st-lab-comments-list">
                  ${comments.length ? comments.map((cmt) => {
                    const cRole = findRoleMeta(cmt.authorRole);
                    const quoted = cmt.replyToId ? comments.find((x) => x.id === cmt.replyToId) : null;
                    const api = getDataApi();
                    const canEditCmt = (api && typeof api.canEditLabComment === 'function')
                      ? api.canEditLabComment(item, cmt, actor)
                      : !!(cmt.authorId && cmt.authorId === actor.id);
                    const canDelCmt = (api && typeof api.canDeleteLabComment === 'function')
                      ? api.canDeleteLabComment(item, cmt, actor)
                      : (isMod || !!(cmt.authorId && cmt.authorId === actor.id));
                    const isEditingThis = ui.labEditingCommentId === cmt.id;
                    const reactions = (cmt.reactions && typeof cmt.reactions === 'object') ? cmt.reactions : {};
                    return `
                      <div class="st-lab-comment" data-st-comment-id="${esc(cmt.id)}">
                        <div class="st-lab-cmt-avatar" style="background:${esc(cRole.color)}22;color:${esc(cRole.color)};border-color:${esc(cRole.color)}44">
                          ${esc(initialsOf(cmt.authorName))}
                        </div>
                        <div class="st-lab-cmt-body">
                          <div class="st-lab-cmt-head">
                            <strong>${esc(cmt.authorName || 'Участник')}</strong>
                            <span class="st-role-chip" style="--st-role-color:${esc(cRole.color)}">${esc(cRole.name)}</span>
                            <span class="st-lab-cmt-time">${esc(formatDateTime(cmt.createdAt))}${cmt.editedAt ? ' · ред.' : ''}</span>
                            <div class="st-lab-cmt-actions">
                              <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-reply-comment="${esc(cmt.id)}" title="Ответить с цитатой">${icon('reply', 12)} Ответить</button>
                              ${canEditCmt ? `<button type="button" class="st-btn st-btn-ghost st-btn-icon st-btn-sm" data-st-edit-comment="${esc(cmt.id)}" title="Редактировать комментарий">${icon('edit', 12)}</button>` : ''}
                              ${canDelCmt ? `<button type="button" class="st-btn st-btn-ghost st-btn-icon st-btn-sm" data-st-delete-comment="${esc(cmt.id)}" data-st-lab-id="${esc(item.id)}" title="Удалить комментарий">${icon('trash', 12)}</button>` : ''}
                            </div>
                          </div>
                          ${quoted ? `
                            <div class="st-lab-cmt-quote">
                              <span class="st-lab-cmt-quote-author">${icon('reply', 11)} ${esc(quoted.authorName)}:</span>
                              <span class="st-lab-cmt-quote-text">${esc(String(quoted.text || '').slice(0, 140))}${String(quoted.text || '').length > 140 ? '…' : ''}</span>
                            </div>
                          ` : ''}
                          ${isEditingThis ? `
                            <form class="st-lab-cmt-edit-form" data-st-form="lab-comment-edit">
                              <input type="hidden" name="labId" value="${esc(item.id)}" />
                              <input type="hidden" name="commentId" value="${esc(cmt.id)}" />
                              <textarea class="st-textarea" name="text" rows="2" required>${esc(cmt.text || '')}</textarea>
                              <div style="display:flex;gap:6px;justify-content:flex-end">
                                <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-action="cancel-edit-comment">Отмена</button>
                                <button type="submit" class="st-btn st-btn-primary st-btn-sm">Сохранить</button>
                              </div>
                            </form>
                          ` : `
                            <div class="st-lab-cmt-text">${esc(cmt.text || '').replace(/\n/g, '<br/>')}</div>
                          `}
                          <div class="st-lab-cmt-reactions">
                            ${LAB_COMMENT_REACTIONS.map((emoji) => {
                              const users = Array.isArray(reactions[emoji]) ? reactions[emoji] : [];
                              const active = users.includes(actor.id) || users.includes(actor.accountId);
                              return `
                                <button type="button" class="st-react-btn ${active ? 'is-active' : ''}" data-st-react-comment="${esc(cmt.id)}" data-st-lab-id="${esc(item.id)}" data-st-emoji="${esc(emoji)}" title="Реакция ${esc(emoji)}">
                                  <span>${emoji}</span>${users.length > 0 ? `<span class="st-react-cnt">${users.length}</span>` : ''}
                                </button>
                              `;
                            }).join('')}
                          </div>
                        </div>
                      </div>
                    `;
                  }).join('') : `
                    <div class="st-lab-cmt-empty">Пока нет комментариев. Поделитесь результатами теста, идеей или отчётом о баге!</div>
                  `}
                </div>

                <form class="st-lab-cmt-composer" data-st-form="lab-comment">
                  <input type="hidden" name="labId" value="${esc(item.id)}" />
                  ${replyTarget ? `
                    <div class="st-lab-reply-banner">
                      <span>${icon('reply', 12)} Ответ для <strong>${esc(replyTarget.authorName)}</strong>: «${esc(String(replyTarget.text || '').slice(0, 80))}»</span>
                      <button type="button" class="st-btn st-btn-ghost st-btn-icon st-btn-sm" data-st-action="cancel-reply" title="Отменить ответ">${icon('close', 13)}</button>
                    </div>
                  ` : ''}
                  <textarea class="st-textarea" name="text" rows="3" required data-st-lab-comment-input placeholder="Напишите комментарий, отзыв о тесте или ответ команде... (Ctrl+Enter для отправки)">${esc(ui.labCommentDraft)}</textarea>
                  <div class="st-lab-cmt-composer-foot">
                    <span class="st-lab-cmt-as">От имени: <strong>${esc(actor.name)}</strong> (${esc(actor.roleName)})</span>
                    <button type="submit" class="st-btn st-btn-primary st-btn-sm">${icon('send', 13)} Отправить</button>
                  </div>
                </form>
              </section>
            </div>
          </div>
        </div>
      `;
    }

    /* --- 6. Labs Feature Create / Edit Modal --- */
    if (m.type === 'lab-form') {
      const existing = m.id ? state.labs.find((l) => l.id === m.id) : null;
      const accessibleSpaces = getAccessibleSpaces(state, actor);
      const selectedSpaceId = m.draftSpaceId || (existing ? existing.spaceId : ui.labSpaceId) || (accessibleSpaces[0] && accessibleSpaces[0].id) || 'general';
      const targetSpace = accessibleSpaces.find((s) => s.id === selectedSpaceId) || accessibleSpaces[0] || null;
      const willPublishDirectly = targetSpace ? canPublishInSpace(targetSpace, actor) : false;
      const labTypes = getLabTypes();
      const labStages = getLabStages();
      const labIcons = getLabIcons();
      const chosenIcon = m.draftIcon !== undefined ? m.draftIcon : (existing ? existing.icon : '🧪');
      const chosenAccent = m.draftAccent !== undefined ? m.draftAccent : (existing ? existing.accentColor : '#7b68ee');
      const coverUrl = m.draftPreview !== undefined ? m.draftPreview : (existing ? existing.coverUrl : '');
      const links = Array.isArray(m.draftLinks) ? m.draftLinks : (existing && Array.isArray(existing.links) ? existing.links : []);

      return `
        <div class="st-modal-backdrop" data-st-close-backdrop>
          <div class="st-modal st-modal-lg" role="dialog" aria-modal="true">
            <div class="st-modal-head">
              <h3 class="st-modal-title">${existing ? 'Редактировать фичу Labs' : (willPublishDirectly ? 'Новая фича / материал в Labs' : 'Предложить фичу / идею в Labs')}</h3>
              <button type="button" class="st-modal-close" data-st-action="close-modal">${icon('close', 18)}</button>
            </div>
            <form data-st-form="lab-item">
              <input type="hidden" name="id" value="${esc(existing ? existing.id : '')}" />
              <input type="hidden" name="icon" value="${esc(chosenIcon)}" />
              <div class="st-modal-body">
                ${!existing ? `
                  <div class="st-lab-publish-hint ${willPublishDirectly ? 'is-direct' : 'is-moderated'}">
                    ${willPublishDirectly
                      ? `${icon('check', 14)} <span>В пространстве «<strong>${esc(targetSpace ? targetSpace.name : '')}</strong>» материал будет опубликован сразу.</span>`
                      : `${icon('shield', 14)} <span>В пространстве «<strong>${esc(targetSpace ? targetSpace.name : '')}</strong>» заявка попадёт в очередь модерации (<code>pending_review</code>) на проверку администратором.</span>`}
                  </div>
                ` : ''}

                <div class="st-form-grid">
                  <div class="st-field is-full">
                    <label class="st-label">Название фичи / эксперимента *</label>
                    <input type="text" class="st-input" name="title" required value="${esc(existing ? existing.title : '')}" placeholder="Например: Тестовый сервер Paxmain 1.21.4 или Бот уведомлений" />
                  </div>
                  <div class="st-field">
                    <label class="st-label">Пространство Labs</label>
                    <select class="st-select" name="spaceId" data-st-lab-form-space>
                      ${accessibleSpaces.map((sp) => {
                        const direct = canPublishInSpace(sp, actor);
                        return `<option value="${esc(sp.id)}" ${selectedSpaceId === sp.id ? 'selected' : ''}>${esc(sp.icon || '🧪')} ${esc(sp.name)} (${direct ? 'публикация' : 'модерация'})</option>`;
                      }).join('')}
                    </select>
                  </div>
                  <div class="st-field">
                    <label class="st-label">Тип элемента</label>
                    <select class="st-select" name="type">
                      ${labTypes.map((t) => `<option value="${esc(t.id)}" ${(existing ? existing.type : 'plugin') === t.id ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="st-field">
                    <label class="st-label">Стадия разработки</label>
                    <select class="st-select" name="stage">
                      ${labStages.map((s) => `<option value="${esc(s.id)}" ${(existing ? existing.stage : 'concept') === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="st-field">
                    <label class="st-label">Акцентный цвет</label>
                    <div class="st-accent-picker-row">
                      <input type="color" class="st-input st-color-input" name="accentColor" value="${esc(chosenAccent)}" />
                      <div class="st-accent-swatches">
                        ${LAB_ACCENT_PRESETS.map((c) => `
                          <button type="button" class="st-swatch ${chosenAccent.toLowerCase() === c ? 'is-active' : ''}" style="background:${c}" data-st-pick-accent="${c}" title="${c}"></button>
                        `).join('')}
                      </div>
                    </div>
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Иконка карточки</label>
                    <div class="st-emoji-picker">
                      ${labIcons.map((ic) => `
                        <button type="button" class="st-emoji-btn ${chosenIcon === ic.emoji ? 'is-active' : ''}" data-st-pick-icon="${esc(ic.emoji)}" title="${esc(ic.label)}">${esc(ic.emoji)}</button>
                      `).join('')}
                    </div>
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Обложка (изображение, URL или авто-генерация)</label>
                    <div class="st-upload-box">
                      ${coverUrl ? `<img class="st-upload-preview" src="${esc(coverUrl)}" alt="Обложка" />` : `<div class="st-upload-preview" style="display:flex;align-items:center;justify-content:center;font-size:22px">${esc(chosenIcon)}</div>`}
                      <div style="display:flex;flex-direction:column;gap:6px;flex:1">
                        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                          <input type="file" accept="image/*" data-st-upload-preview="lab" />
                          <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-action="gen-lab-cover">${icon('sparkles', 13)} Сгенерировать SVG</button>
                        </div>
                        <input type="text" class="st-input" name="coverUrl" value="${esc(coverUrl)}" placeholder="Оставьте пустым для чистого градиента по акценту или вставьте URL..." />
                      </div>
                    </div>
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Краткое описание (для карточки) *</label>
                    <input type="text" class="st-input" name="summary" required value="${esc(existing ? existing.summary : '')}" placeholder="1–2 предложения: что тестируем и зачем это команде" />
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Подробное описание</label>
                    <textarea class="st-textarea" name="description" rows="4" placeholder="Архитектура, ключевые механики, риски, что именно проверить...">${esc(existing ? existing.description : '')}</textarea>
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Тестовый сервер / окружение (IP, порт, версия)</label>
                    <input type="text" class="st-input" name="testServer" value="${esc(existing ? existing.testServer : '')}" placeholder="test-aether.laconio.gg:25565 · Paper 1.21.4" />
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Как запустить / тестировать</label>
                    <textarea class="st-textarea" name="howToLaunch" rows="4" placeholder="1. Подключитесь к серверу...&#10;2. Введите команду...&#10;3. Проверьте сценарий...">${esc(existing ? existing.howToLaunch : '')}</textarea>
                  </div>
                  <div class="st-field is-full">
                    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
                      <label class="st-label" style="margin:0">Ссылки, сборки, репозитории</label>
                      <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-action="add-lab-link-row">${icon('plus', 12)} Добавить ссылку</button>
                    </div>
                    <div class="st-links-editor" data-st-links-editor>
                      ${links.length ? links.map((lk, idx) => `
                        <div class="st-link-edit-row" data-st-link-row="${idx}">
                          <input type="text" class="st-input" name="link_label[]" value="${esc(lk.label || '')}" placeholder="Подпись (например: Сборка JAR)" />
                          <input type="url" class="st-input" name="link_url[]" value="${esc(lk.url || '')}" placeholder="https://..." />
                          <select class="st-select" name="link_kind[]">
                            <option value="docs" ${lk.kind === 'docs' ? 'selected' : ''}>Доки</option>
                            <option value="download" ${lk.kind === 'download' ? 'selected' : ''}>Сборка</option>
                            <option value="repo" ${lk.kind === 'repo' ? 'selected' : ''}>Репо</option>
                            <option value="bot" ${lk.kind === 'bot' ? 'selected' : ''}>Бот</option>
                            <option value="other" ${!lk.kind || lk.kind === 'other' ? 'selected' : ''}>Другое</option>
                          </select>
                          <button type="button" class="st-btn st-btn-ghost st-btn-icon st-btn-sm" data-st-remove-link-row="${idx}" title="Удалить ссылку">${icon('trash', 13)}</button>
                        </div>
                      `).join('') : `<div class="st-links-empty-hint">Нет прикреплённых ссылок — нажмите «Добавить ссылку», чтобы прикрепить сборку, макет или репозиторий.</div>`}
                    </div>
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Теги (через запятую)</label>
                    <input type="text" class="st-input" name="tags" value="${esc(existing ? (existing.tags || []).join(', ') : '')}" placeholder="Paxmain, 1.21.4, PvP, Paper" />
                  </div>
                </div>
              </div>
              <div class="st-modal-footer">
                <button type="button" class="st-btn st-btn-ghost" data-st-action="close-modal">Отмена</button>
                <button type="submit" class="st-btn st-btn-primary">${existing ? 'Сохранить изменения' : (willPublishDirectly ? 'Опубликовать в Labs' : 'Отправить на модерацию')}</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    /* --- 7. Labs Space Create / Edit Modal (Full-Space Access Control) --- */
    if (m.type === 'lab-space-form') {
      const existing = m.id ? state.labSpaces.find((s) => s.id === m.id) : null;
      const roles = getHubRoles();
      const members = getHubMembers();
      const labIcons = getLabIcons();
      const chosenIcon = m.draftIcon !== undefined ? m.draftIcon : (existing ? existing.icon : '🚀');
      const chosenAccent = m.draftAccent !== undefined ? m.draftAccent : (existing ? existing.accentColor : '#7b68ee');
      const isPublic = m.draftIsPublic !== undefined ? m.draftIsPublic : (existing ? !!existing.isPublic : false);
      const allowDirect = m.draftAllowDirect !== undefined ? m.draftAllowDirect : (existing ? !!existing.allowMemberDirectPublish : true);
      const selectedRoles = new Set(
        Array.isArray(m.draftMemberRoles)
          ? m.draftMemberRoles
          : (existing && Array.isArray(existing.memberRoles) ? existing.memberRoles : ['owner', 'partner', 'coder'])
      );
      const selectedMembers = new Set(
        Array.isArray(m.draftMemberIds)
          ? m.draftMemberIds
          : (existing && Array.isArray(existing.memberIds) ? existing.memberIds : [])
      );
      const publishRoles = new Set(
        Array.isArray(m.draftPublishRoles)
          ? m.draftPublishRoles
          : (existing && Array.isArray(existing.allowedPublishRoles) ? existing.allowedPublishRoles : ['owner', 'partner', 'coder'])
      );

      return `
        <div class="st-modal-backdrop" data-st-close-backdrop>
          <div class="st-modal st-modal-lg" role="dialog" aria-modal="true">
            <div class="st-modal-head">
              <h3 class="st-modal-title">${existing ? `Настройки пространства «${esc(existing.name)}»` : 'Создать пространство Labs'}</h3>
              <button type="button" class="st-modal-close" data-st-action="close-modal">${icon('close', 18)}</button>
            </div>
            <form data-st-form="lab-space">
              <input type="hidden" name="id" value="${esc(existing ? existing.id : '')}" />
              <input type="hidden" name="icon" value="${esc(chosenIcon)}" />
              <div class="st-modal-body">
                <div class="st-form-grid">
                  <div class="st-field">
                    <label class="st-label">Название пространства *</label>
                    <input type="text" class="st-input" name="name" required value="${esc(existing ? existing.name : '')}" placeholder="Например: Anarchy — Полигон PvP" />
                  </div>
                  <div class="st-field">
                    <label class="st-label">Короткое имя (для вкладки)</label>
                    <input type="text" class="st-input" name="shortName" value="${esc(existing ? existing.shortName : '')}" placeholder="Например: Anarchy R&D" />
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Описание назначения</label>
                    <input type="text" class="st-input" name="description" value="${esc(existing ? existing.description : '')}" placeholder="Какие эксперименты и сборки тестируются в этом пространстве..." />
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Иконка и акцент пространства</label>
                    <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
                      <div class="st-emoji-picker">
                        ${labIcons.slice(0, 10).map((ic) => `
                          <button type="button" class="st-emoji-btn ${chosenIcon === ic.emoji ? 'is-active' : ''}" data-st-pick-icon="${esc(ic.emoji)}" title="${esc(ic.label)}">${esc(ic.emoji)}</button>
                        `).join('')}
                      </div>
                      <input type="color" class="st-input st-color-input" name="accentColor" value="${esc(chosenAccent)}" />
                    </div>
                  </div>
                </div>

                <div class="st-space-access-box">
                  <div class="st-space-access-title">${icon('shield', 15)} Доступ ко ВСЕМУ пространству</div>
                  <p class="st-space-access-sub">Настройте, кто видит это пространство и может работать с его фичами.</p>

                  <div class="st-toggle-row">
                    <div>
                      <strong>Публичное пространство (видит вся команда)</strong>
                      <p>Если выключено — пространство скрыто для всех, кроме выбранных ролей и участников ниже.</p>
                    </div>
                    <label class="st-checkbox-row"><input type="checkbox" name="isPublic" data-st-space-toggle="isPublic" ${isPublic ? 'checked' : ''} /></label>
                  </div>

                  ${!isPublic ? `
                    <div class="st-access-check-group">
                      <div class="st-label">Роли с доступом к пространству:</div>
                      <div class="st-access-checks">
                        ${roles.map((r) => `
                          <label class="st-access-chip-check">
                            <input type="checkbox" name="memberRoles" value="${esc(r.id)}" ${selectedRoles.has(r.id) || r.id === 'owner' ? 'checked' : ''} ${r.id === 'owner' ? 'disabled' : ''} />
                            <span class="st-filter-dot" style="background:${esc(r.color)}"></span>
                            <span>${esc(r.name)}</span>
                          </label>
                        `).join('')}
                      </div>
                    </div>

                    ${members.length ? `
                      <div class="st-access-check-group">
                        <div class="st-label">Дополнительные участники (персональный доступ):</div>
                        <div class="st-access-checks">
                          ${members.map((mb) => `
                            <label class="st-access-chip-check">
                              <input type="checkbox" name="memberIds" value="${esc(mb.id)}" ${selectedMembers.has(mb.id) ? 'checked' : ''} />
                              <span>${esc(mb.name)}</span>
                            </label>
                          `).join('')}
                        </div>
                      </div>
                    ` : ''}
                  ` : ''}

                  <div class="st-toggle-row" style="margin-top:12px">
                    <div>
                      <strong>Разрешить участникам создавать фичи напрямую</strong>
                      <p>Включено: допущенные роли публикуют фичи без модерации. Выключено: все заявки проходят через очередь модерации.</p>
                    </div>
                    <label class="st-checkbox-row"><input type="checkbox" name="allowMemberDirectPublish" data-st-space-toggle="allowDirect" ${allowDirect ? 'checked' : ''} /></label>
                  </div>

                  ${allowDirect ? `
                    <div class="st-access-check-group">
                      <div class="st-label">Кто может публиковать фичи напрямую:</div>
                      <div class="st-access-checks">
                        ${roles.map((r) => `
                          <label class="st-access-chip-check">
                            <input type="checkbox" name="allowedPublishRoles" value="${esc(r.id)}" ${publishRoles.has(r.id) || publishRoles.has('*') || r.id === 'owner' ? 'checked' : ''} />
                            <span class="st-filter-dot" style="background:${esc(r.color)}"></span>
                            <span>${esc(r.name)}</span>
                          </label>
                        `).join('')}
                      </div>
                    </div>
                  ` : ''}
                </div>
              </div>
              <div class="st-modal-footer">
                ${existing && !existing.isDefault ? `
                  <div>
                    <button type="button" class="st-btn st-btn-danger st-btn-sm" data-st-delete-lab-space="${esc(existing.id)}">${icon('trash', 13)} Удалить пространство</button>
                  </div>
                ` : ''}
                <button type="button" class="st-btn st-btn-ghost" data-st-action="close-modal">Отмена</button>
                <button type="submit" class="st-btn st-btn-primary">${existing ? 'Сохранить настройки' : 'Создать пространство'}</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    /* --- 8. Export Settings Modal (Preserved) --- */
    if (m.type === 'export-settings') {
      const es = state.exportSettings;
      const targets = getExportTargets();
      const isSocket = /сокет|socket/i.test(String(es.targetApp || ''));
      return `
        <div class="st-modal-backdrop" data-st-close-backdrop>
          <div class="st-modal st-modal-export" role="dialog" aria-modal="true">
            <div class="st-modal-head">
              <h3 class="st-modal-title">Настройки Студии и экспорта</h3>
              <button type="button" class="st-modal-close" data-st-action="close-modal">${icon('close', 18)}</button>
            </div>
            <div class="st-export-layout">
              <nav class="st-export-nav">
                <button type="button" class="st-export-nav-item ${ui.exportTab === 'export' ? 'is-active' : ''}" data-st-export-tab="export">
                  ${icon('download', 15)} Экспортировать
                </button>
                <button type="button" class="st-export-nav-item ${ui.exportTab === 'transfer' ? 'is-active' : ''}" data-st-export-tab="transfer">
                  ${icon('upload', 15)} Загрузить / Бэкап
                </button>
              </nav>
              <div class="st-export-pane">
                ${ui.exportTab === 'export' ? `
                  <form data-st-form="export-settings">
                    <div class="st-field" style="margin-bottom:14px">
                      <label class="st-label">Место экспорта</label>
                      <select class="st-select" name="targetApp" data-st-export-target-select>
                        ${targets.map((t) => `<option value="${esc(t)}" ${es.targetApp === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
                      </select>
                    </div>
                    <div class="st-field" style="margin-bottom:14px">
                      <label class="st-label">${isSocket ? 'Порт локального сокета' : 'Путь экспорта на диске / проекта'}</label>
                      ${isSocket
                        ? `<input type="text" class="st-input" name="socketPort" value="${esc(es.socketPort || '28888')}" placeholder="28888" />`
                        : `<input type="text" class="st-input" name="exportPath" value="${esc(es.exportPath || 'D:/Laconio/Assets')}" placeholder="D:/Laconio/Assets" />`
                      }
                    </div>
                    <div class="st-field" style="margin-bottom:16px">
                      <label class="st-label">Формат по умолчанию</label>
                      <select class="st-select" name="autoFormat">
                        <option value="auto" ${es.autoFormat === 'auto' ? 'selected' : ''}>Авто (исходный формат ресурса)</option>
                        <option value="glb" ${es.autoFormat === 'glb' ? 'selected' : ''}>GLB / glTF 2.0</option>
                        <option value="fbx" ${es.autoFormat === 'fbx' ? 'selected' : ''}>FBX</option>
                        <option value="yaml" ${es.autoFormat === 'yaml' ? 'selected' : ''}>YAML / JSON</option>
                      </select>
                    </div>
                    <div class="st-toggle-row">
                      <div>
                        <strong>Включать файл meta.json</strong>
                        <p>Добавляет описание, автора, теги и версию ресурса рядом с экспортом.</p>
                      </div>
                      <label class="st-checkbox-row"><input type="checkbox" name="includeMetaJson" ${es.includeMetaJson ? 'checked' : ''} /></label>
                    </div>
                    <div class="st-toggle-row">
                      <div>
                        <strong>Копировать код в буфер при экспорте</strong>
                        <p>Если у ресурса есть исходный код или конфиг, сразу копировать его в буфер.</p>
                      </div>
                      <label class="st-checkbox-row"><input type="checkbox" name="copyCodeOnExport" ${es.copyCodeOnExport ? 'checked' : ''} /></label>
                    </div>
                    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:18px">
                      <button type="button" class="st-btn st-btn-ghost" data-st-action="close-modal">Закрыть</button>
                      <button type="submit" class="st-btn st-btn-primary">Сохранить настройки</button>
                    </div>
                  </form>
                ` : `
                  <div style="display:flex;flex-direction:column;gap:14px">
                    <div>
                      <h4 style="margin:0 0 6px">Снимок данных Студии (.json)</h4>
                      <p style="margin:0 0 12px;font-size:13px;color:var(--text-secondary)">Экспортируйте ресурсы Склада, подключённые инструменты, промпты, пространства и фичи Labs в один JSON-файл.</p>
                      <div style="display:flex;gap:8px;flex-wrap:wrap">
                        <button type="button" class="st-btn st-btn-primary st-btn-sm" data-st-action="download-snapshot">${icon('download', 14)} Скачать JSON-снимок</button>
                        <label class="st-btn st-btn-outline st-btn-sm" style="cursor:pointer">
                          ${icon('upload', 14)} Импортировать JSON
                          <input type="file" accept=".json,application/json" data-st-import-snapshot style="display:none" />
                        </label>
                      </div>
                    </div>
                    <div class="st-sidebar-divider"></div>
                    <div>
                      <h4 style="margin:0 0 6px;color:var(--cu-red, #ef4444)">Сброс к стандартным данным</h4>
                      <p style="margin:0 0 10px;font-size:13px;color:var(--text-secondary)">Вернёт стартовый Склад ресурсов, инструменты, шаблоны промптов, пространства и фичи Labs.</p>
                      <button type="button" class="st-btn st-btn-danger st-btn-sm" data-st-action="reset-studio-defaults">Сбросить Студию</button>
                    </div>
                  </div>
                `}
              </div>
            </div>
          </div>
        </div>
      `;
    }

    return '';
  }

  /* ------------------------------------------------------------------------
     Core Render Pipeline
     ------------------------------------------------------------------------ */
  function renderActiveTabBody(state) {
    switch (ui.activeTab) {
      case 'library': return renderLibraryTab(state);
      case 'tools': return renderToolsTab(state);
      case 'prompts': return renderPromptsTab(state);
      case 'kb': return renderKbTab(state);
      case 'labs': return renderLabsTab(state);
      case 'catalog':
      default:
        return renderCatalogTab(state);
    }
  }

  function renderAll(opts) {
    if (!rootContainer) return;
    const preserveModalScroll = !!(opts && opts.preserveModalScroll);
    const scrollModalToBottom = !!(opts && opts.scrollModalToBottom);
    const prevModalBody = preserveModalScroll ? rootContainer.querySelector('.st-modal-body') : null;
    const prevScrollTop = prevModalBody ? prevModalBody.scrollTop : 0;

    const state = getStateSafe();
    const rootHtml = `
      <div class="st-root" data-st-active-tab="${esc(ui.activeTab)}">
        ${renderTopbar(state)}
        <div class="st-body" data-st-body>
          ${renderActiveTabBody(state)}
        </div>
        ${renderModal(state)}
      </div>
    `;
    rootContainer.innerHTML = rootHtml;

    if (preserveModalScroll || scrollModalToBottom) {
      const nextModalBody = rootContainer.querySelector('.st-modal-body');
      if (nextModalBody) {
        nextModalBody.scrollTop = scrollModalToBottom ? nextModalBody.scrollHeight : prevScrollTop;
      }
    }
  }

  function renderBodyOnly() {
    if (!rootContainer) return;
    const bodyEl = rootContainer.querySelector('[data-st-body]');
    if (!bodyEl) {
      renderAll();
      return;
    }
    const state = getStateSafe();
    bodyEl.innerHTML = renderActiveTabBody(state);
  }

  /* ------------------------------------------------------------------------
     Domain Actions
     ------------------------------------------------------------------------ */
  function exportSingleAsset(assetId) {
    const state = getStateSafe();
    const asset = state.assets.find((a) => a.id === assetId);
    if (!asset) return;
    const es = state.exportSettings;
    if (es.copyCodeOnExport && asset.codeSnippet) {
      copyToClipboard(asset.codeSnippet, `Экспорт в ${es.targetApp}: код скопирован в буфер`);
    }
    if (es.includeMetaJson || /диск|сокет|disk|socket/i.test(String(es.targetApp || ''))) {
      downloadJsonFile(`laconio-asset-${asset.id}.json`, {
        exportedAt: new Date().toISOString(),
        targetApp: es.targetApp,
        exportPath: es.exportPath,
        socketPort: es.socketPort,
        asset
      });
    }
    notify(`Экспортировано «${asset.title}» → ${es.targetApp}`, 'success');
  }

  function sendAssetToAi(assetId) {
    const state = getStateSafe();
    const asset = state.assets.find((a) => a.id === assetId);
    if (!asset) return;
    const parts = [
      `Помоги по ресурсу со Склада Laconio: «${asset.title}» (${findTypeMeta(asset.type).label}, ${findChannelMeta(asset.channel).label}, формат ${asset.format || '—'}).`,
      asset.description ? `Описание: ${asset.description}` : ''
    ];
    if (asset.codeSnippet) {
      parts.push('\nТекущий код / конфиг:\n```\n' + asset.codeSnippet + '\n```');
    }
    parts.push('\nПредложи улучшения, оптимизацию и проверку совместимости с сервером.');
    const promptText = parts.filter(Boolean).join('\n');
    ui.modal = null;
    renderAll();
    if (currentCtx && typeof currentCtx.openRightAiPanel === 'function') {
      currentCtx.openRightAiPanel(promptText, true);
      notify('Ресурс отправлен в ИИ-Агент Laconio', 'success');
    } else {
      copyToClipboard(promptText, 'Панель ИИ недоступна — промпт скопирован в буфер');
    }
  }

  function launchAiTool(mode) {
    const splitApi = getAISplitApi();
    if (splitApi && typeof splitApi.openAntigravity === 'function') {
      splitApi.openAntigravity(mode || 'split-right');
      return;
    }
    if (currentCtx && typeof currentCtx.openRightAiPanel === 'function') {
      currentCtx.openRightAiPanel('', false);
      notify('Открыт Antigravity AI в правой панели', 'success');
    } else {
      notify('Панель Antigravity AI не подключена', 'warning');
    }
  }

  function launchEmbedTool(toolId, mode) {
    const state = getStateSafe();
    const tool = state.tools.find((t) => t.id === toolId);
    if (!tool) return;
    const targetUrl = safeUrl(tool.iframeUrl || tool.embedUrl || tool.url);
    const splitApi = getAISplitApi();
    if (splitApi && typeof splitApi.open === 'function') {
      splitApi.open({
        toolId: tool.id,
        title: tool.name,
        url: targetUrl,
        mode: mode || 'fullscreen',
        isAI: false,
        embedNote: tool.embedNote || '',
        accentColor: tool.accentColor || '#7b68ee'
      });
      return;
    }
    ui.activeTab = 'tools';
    ui.activeEmbedToolId = tool.id;
    ui.embedNoticeDismissed = false;
    renderAll();
    notify(`Открыт встроенный workspace: ${tool.name}`, 'info');
  }

  function launchTool(toolId) {
    const state = getStateSafe();
    const tool = state.tools.find((t) => t.id === toolId);
    if (!tool) return;

    if (isToolAntigravity(tool)) {
      launchAiTool('split-right');
      return;
    }

    if (isToolEmbeddable(tool)) {
      launchEmbedTool(tool.id, 'fullscreen');
      return;
    }

    const url = safeUrl(tool.url);
    if (tool.mode === 'uri') {
      if (url) {
        try {
          window.open(url, '_blank', 'noopener,noreferrer');
        } catch (_e) { /* noop */ }
      }
      notify(`Запуск ${tool.name} (${tool.url || 'локально'}). Проверьте «Настройки экспорта» при необходимости.`, 'info');
      return;
    }

    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
      notify(`Открыт ${tool.name} в новой вкладке`, 'info');
    } else {
      notify(`У инструмента «${tool.name}» не задан URL`, 'warning');
    }
  }

  function collectLabFormDraftLinks(form) {
    if (!form) return [];
    const labels = Array.from(form.querySelectorAll('input[name="link_label[]"]'));
    const urls = Array.from(form.querySelectorAll('input[name="link_url[]"]'));
    const kinds = Array.from(form.querySelectorAll('select[name="link_kind[]"]'));
    return labels.map((el, i) => ({
      label: el.value || '',
      url: (urls[i] && urls[i].value) || '',
      kind: (kinds[i] && kinds[i].value) || 'docs'
    }));
  }

  /* ------------------------------------------------------------------------
     Event Delegation Handlers
     ------------------------------------------------------------------------ */
  function handleClick(e) {
    const target = e.target;
    if (!target) return;

    // Close modal when clicking backdrop directly
    if (target.hasAttribute('data-st-close-backdrop')) {
      ui.modal = null;
      ui.labReplyToId = null;
      ui.labCommentDraft = '';
      renderAll();
      return;
    }

    const stopZone = target.closest('[data-st-stop]');

    // Tabs
    const tabBtn = target.closest('[data-st-tab]');
    if (tabBtn) {
      const nextTab = tabBtn.getAttribute('data-st-tab');
      if (nextTab) {
        ui.activeTab = nextTab;
        ui.megaOpen = false;
        ui.mobileSidebarOpen = false;
        renderAll();
      }
      return;
    }

    // Mega menu filters
    const megaType = target.closest('[data-st-mega-type]');
    if (megaType) {
      ui.activeTab = 'catalog';
      ui.catType = megaType.getAttribute('data-st-mega-type');
      ui.megaOpen = false;
      renderAll();
      return;
    }
    const megaCh = target.closest('[data-st-mega-channel]');
    if (megaCh) {
      ui.activeTab = 'catalog';
      ui.catChannel = megaCh.getAttribute('data-st-mega-channel');
      ui.megaOpen = false;
      renderAll();
      return;
    }

    // Named actions
    const actionBtn = target.closest('[data-st-action]');
    if (actionBtn) {
      handleNamedAction(actionBtn.getAttribute('data-st-action'), actionBtn);
      return;
    }

    // Copy arbitrary text helper (e.g. test server / launch instructions)
    const copyTextBtn = target.closest('[data-st-copy-text]');
    if (copyTextBtn) {
      copyToClipboard(
        copyTextBtn.getAttribute('data-st-copy-text'),
        copyTextBtn.getAttribute('data-st-copy-msg') || 'Скопировано в буфер'
      );
      return;
    }

    // Warehouse filters
    const catScope = target.closest('[data-st-cat-scope]');
    if (catScope) {
      ui.catScope = catScope.getAttribute('data-st-cat-scope');
      ui.mobileSidebarOpen = false;
      renderAll();
      return;
    }
    const catStatus = target.closest('[data-st-cat-status]');
    if (catStatus) {
      ui.catStatus = catStatus.getAttribute('data-st-cat-status');
      renderAll();
      return;
    }
    const catChannel = target.closest('[data-st-cat-channel]');
    if (catChannel) {
      ui.catChannel = catChannel.getAttribute('data-st-cat-channel');
      ui.mobileSidebarOpen = false;
      renderAll();
      return;
    }
    const catType = target.closest('[data-st-cat-type]');
    if (catType) {
      ui.catType = catType.getAttribute('data-st-cat-type');
      ui.mobileSidebarOpen = false;
      renderAll();
      return;
    }

    // Library sidebar filters
    const libScope = target.closest('[data-st-lib-scope]');
    if (libScope) {
      ui.libScope = libScope.getAttribute('data-st-lib-scope');
      ui.mobileSidebarOpen = false;
      renderAll();
      return;
    }
    const libCol = target.closest('[data-st-lib-col]');
    if (libCol) {
      ui.libCollection = libCol.getAttribute('data-st-lib-col');
      ui.mobileSidebarOpen = false;
      renderAll();
      return;
    }
    const libType = target.closest('[data-st-lib-type]');
    if (libType) {
      ui.libType = libType.getAttribute('data-st-lib-type');
      ui.mobileSidebarOpen = false;
      renderAll();
      return;
    }

    // Asset item actions
    const pinBtn = target.closest('[data-st-toggle-pin]');
    if (pinBtn) {
      const id = pinBtn.getAttribute('data-st-toggle-pin');
      const api = getDataApi();
      if (api && typeof api.toggleAssetPinned === 'function') {
        const updated = api.toggleAssetPinned(id);
        notify(updated && updated.pinned ? 'Закреплено вверху склада' : 'Откреплено', 'info');
        renderAll();
      }
      return;
    }

    const saveBtn = target.closest('[data-st-toggle-save]');
    if (saveBtn) {
      const id = saveBtn.getAttribute('data-st-toggle-save');
      const api = getDataApi();
      if (api && typeof api.toggleAssetSaved === 'function') {
        const updated = api.toggleAssetSaved(id);
        const savedNow = typeof updated === 'boolean' ? updated : !!(updated && updated.saved);
        notify(savedNow ? 'Сохранено в «Мою библиотеку»' : 'Убрано из библиотеки', 'info');
        renderAll();
      }
      return;
    }

    const copyCodeBtn = target.closest('[data-st-copy-asset-code]');
    if (copyCodeBtn) {
      const id = copyCodeBtn.getAttribute('data-st-copy-asset-code');
      const asset = getStateSafe().assets.find((a) => a.id === id);
      if (asset && asset.codeSnippet) {
        copyToClipboard(asset.codeSnippet, `Код «${asset.title}» скопирован`);
      }
      return;
    }

    const exportAssetBtn = target.closest('[data-st-export-asset]');
    if (exportAssetBtn) {
      exportSingleAsset(exportAssetBtn.getAttribute('data-st-export-asset'));
      return;
    }

    const sendAssetAiBtn = target.closest('[data-st-send-asset-ai]');
    if (sendAssetAiBtn) {
      sendAssetToAi(sendAssetAiBtn.getAttribute('data-st-send-asset-ai'));
      return;
    }

    const editAssetBtn = target.closest('[data-st-edit-asset]');
    if (editAssetBtn) {
      ui.modal = { type: 'asset-form', id: editAssetBtn.getAttribute('data-st-edit-asset') };
      renderAll();
      return;
    }

    const deleteAssetBtn = target.closest('[data-st-delete-asset]');
    if (deleteAssetBtn) {
      const id = deleteAssetBtn.getAttribute('data-st-delete-asset');
      const api = getDataApi();
      if (api && typeof api.deleteAsset === 'function') {
        api.deleteAsset(id);
        ui.modal = null;
        notify('Ресурс удалён со склада', 'info');
        renderAll();
      }
      return;
    }

    // Tools actions (including Antigravity AI Split & Embedded Viewer)
    const toolFilterBtn = target.closest('[data-st-tool-filter]');
    if (toolFilterBtn) {
      ui.toolFilter = toolFilterBtn.getAttribute('data-st-tool-filter');
      renderAll();
      return;
    }
    const launchAiBtn = target.closest('[data-st-launch-ai]');
    if (launchAiBtn) {
      launchAiTool(launchAiBtn.getAttribute('data-st-mode') || 'split-right');
      return;
    }
    const launchEmbedBtn = target.closest('[data-st-launch-embed]');
    if (launchEmbedBtn) {
      launchEmbedTool(
        launchEmbedBtn.getAttribute('data-st-launch-embed'),
        launchEmbedBtn.getAttribute('data-st-mode') || 'fullscreen'
      );
      return;
    }
    const launchToolBtn = target.closest('[data-st-launch-tool]');
    if (launchToolBtn) {
      launchTool(launchToolBtn.getAttribute('data-st-launch-tool'));
      return;
    }
    const editToolBtn = target.closest('[data-st-edit-tool]');
    if (editToolBtn) {
      ui.modal = { type: 'tool-form', id: editToolBtn.getAttribute('data-st-edit-tool') };
      renderAll();
      return;
    }
    const deleteToolBtn = target.closest('[data-st-delete-tool]');
    if (deleteToolBtn) {
      const id = deleteToolBtn.getAttribute('data-st-delete-tool');
      const api = getDataApi();
      if (api && typeof api.deleteTool === 'function') {
        api.deleteTool(id);
        if (ui.activeEmbedToolId === id) ui.activeEmbedToolId = null;
        notify('Инструмент удалён', 'info');
        renderAll();
      }
      return;
    }

    // Prompts & Agents
    const promptCatBtn = target.closest('[data-st-prompt-cat]');
    if (promptCatBtn) {
      ui.promptCategory = promptCatBtn.getAttribute('data-st-prompt-cat');
      renderAll();
      return;
    }
    const selectAgentBtn = target.closest('[data-st-select-agent]');
    if (selectAgentBtn) {
      const id = selectAgentBtn.getAttribute('data-st-select-agent');
      const ag = getStateSafe().agents.find((a) => a.id === id);
      ui.selectedAgentId = id;
      if (ag) {
        if (ag.model) ui.builderModel = ag.model;
        if (ag.effort) ui.builderEffort = ag.effort;
      }
      renderAll();
      return;
    }
    const editPromptBtn = target.closest('[data-st-edit-prompt]');
    if (editPromptBtn) {
      ui.modal = { type: 'prompt-form', id: editPromptBtn.getAttribute('data-st-edit-prompt') };
      renderAll();
      return;
    }
    const deletePromptBtn = target.closest('[data-st-delete-prompt]');
    if (deletePromptBtn) {
      const id = deletePromptBtn.getAttribute('data-st-delete-prompt');
      const api = getDataApi();
      if (api && typeof api.deletePrompt === 'function') {
        api.deletePrompt(id);
        if (ui.selectedPromptId === id) ui.selectedPromptId = null;
        notify('Промпт удалён', 'info');
        renderAll();
      }
      return;
    }
    const selectPromptBtn = target.closest('[data-st-select-prompt]');
    if (selectPromptBtn && !stopZone) {
      const id = selectPromptBtn.getAttribute('data-st-select-prompt');
      const p = getStateSafe().prompts.find((x) => x.id === id);
      ui.selectedPromptId = id;
      ui.builderVars = {};
      if (p) {
        if (p.agentId) ui.selectedAgentId = p.agentId;
        if (p.model) ui.builderModel = p.model;
        if (p.effort) ui.builderEffort = p.effort;
      }
      renderAll();
      return;
    }

    // KB Mirror
    const kbModeBtn = target.closest('[data-st-kb-mode]');
    if (kbModeBtn) {
      ui.kbMode = kbModeBtn.getAttribute('data-st-kb-mode');
      renderAll();
      return;
    }
    const kbCatBtn = target.closest('[data-st-kb-cat]');
    if (kbCatBtn) {
      ui.kbCategory = kbCatBtn.getAttribute('data-st-kb-cat');
      renderAll();
      return;
    }
    const selectKbBtn = target.closest('[data-st-select-kb]');
    if (selectKbBtn) {
      ui.selectedKbArticleId = selectKbBtn.getAttribute('data-st-select-kb');
      renderAll();
      return;
    }
    const selectSnipBtn = target.closest('[data-st-select-snippet]');
    if (selectSnipBtn) {
      ui.selectedSnippetId = selectSnipBtn.getAttribute('data-st-select-snippet');
      renderAll();
      return;
    }
    const openMainKbBtn = target.closest('[data-st-kb-open-main]');
    if (openMainKbBtn) {
      const id = openMainKbBtn.getAttribute('data-st-kb-open-main');
      if (currentCtx && typeof currentCtx.openKbArticle === 'function') {
        currentCtx.openKbArticle(id);
      } else {
        notify('Переход в Базу знаний недоступен', 'warning');
      }
      return;
    }
    const copyKbAiBtn = target.closest('[data-st-kb-copy-ai]');
    if (copyKbAiBtn) {
      const id = copyKbAiBtn.getAttribute('data-st-kb-copy-ai');
      const articles = (currentCtx && currentCtx.currentServer && currentCtx.currentServer.knowledgeBase && currentCtx.currentServer.knowledgeBase.articles) || [];
      const art = articles.find((a) => a.id === id);
      if (art) copyToClipboard(kbArticleToPlainText(art), 'Контекст статьи скопирован для ИИ');
      return;
    }
    const sendKbAiBtn = target.closest('[data-st-kb-send-ai]');
    if (sendKbAiBtn) {
      const id = sendKbAiBtn.getAttribute('data-st-kb-send-ai');
      const articles = (currentCtx && currentCtx.currentServer && currentCtx.currentServer.knowledgeBase && currentCtx.currentServer.knowledgeBase.articles) || [];
      const art = articles.find((a) => a.id === id);
      if (art) {
        const promptText = `Изучи статью Базы знаний Laconio и предложи улучшения / проверь баланс:\n\n${kbArticleToPlainText(art)}`;
        if (currentCtx && typeof currentCtx.openRightAiPanel === 'function') {
          currentCtx.openRightAiPanel(promptText, true);
          notify('Статья отправлена в ИИ-Агент', 'success');
        } else {
          copyToClipboard(promptText, 'Контекст скопирован в буфер');
        }
      }
      return;
    }

    // Labs Spaces, Subtabs, Views & Moderation
    const labSpaceBtn = target.closest('[data-st-lab-space]');
    if (labSpaceBtn) {
      ui.labSpaceId = labSpaceBtn.getAttribute('data-st-lab-space');
      ui.labSubTab = 'published';
      ui.labModInlineId = null;
      renderAll();
      return;
    }
    const editSpaceBtn = target.closest('[data-st-edit-lab-space]');
    if (editSpaceBtn) {
      const spId = editSpaceBtn.getAttribute('data-st-edit-lab-space');
      ui.modal = { type: 'lab-space-form', id: spId };
      renderAll();
      return;
    }
    const deleteSpaceBtn = target.closest('[data-st-delete-lab-space]');
    if (deleteSpaceBtn) {
      const spId = deleteSpaceBtn.getAttribute('data-st-delete-lab-space');
      const api = getDataApi();
      if (api && typeof api.deleteLabSpace === 'function') {
        api.deleteLabSpace(spId);
        if (ui.labSpaceId === spId) ui.labSpaceId = 'general';
        ui.modal = null;
        notify('Пространство удалено (материалы перенесены в Общее Labs)', 'info');
        renderAll();
      }
      return;
    }
    const labSubTabBtn = target.closest('[data-st-lab-subtab]');
    if (labSubTabBtn) {
      ui.labSubTab = labSubTabBtn.getAttribute('data-st-lab-subtab');
      ui.labModInlineId = null;
      renderAll();
      return;
    }
    const labModFilterBtn = target.closest('[data-st-lab-mod-filter]');
    if (labModFilterBtn) {
      ui.labModFilter = labModFilterBtn.getAttribute('data-st-lab-mod-filter');
      renderAll();
      return;
    }
    const labLayoutBtn = target.closest('[data-st-lab-layout]');
    if (labLayoutBtn) {
      ui.labLayout = labLayoutBtn.getAttribute('data-st-lab-layout');
      saveLabsViewPref(ui.labLayout, ui.labGridCols);
      renderAll();
      return;
    }
    const labColsBtn = target.closest('[data-st-lab-cols]');
    if (labColsBtn) {
      const n = Math.max(3, Math.min(10, parseInt(labColsBtn.getAttribute('data-st-lab-cols'), 10) || 3));
      ui.labLayout = 'grid';
      ui.labGridCols = n;
      saveLabsViewPref(ui.labLayout, ui.labGridCols);
      renderAll();
      return;
    }

    // Inline Moderation Queue actions
    const modApproveBtn = target.closest('[data-st-mod-approve]');
    if (modApproveBtn) {
      const id = modApproveBtn.getAttribute('data-st-mod-approve');
      const api = getDataApi();
      if (api && typeof api.moderateLabItem === 'function') {
        api.moderateLabItem(id, 'approved', '', getActorContext());
        ui.labModInlineId = null;
        notify('Фича одобрена и опубликована в Labs', 'success');
        renderAll();
      }
      return;
    }
    const modPromptBtn = target.closest('[data-st-mod-prompt]');
    if (modPromptBtn) {
      ui.labModInlineId = modPromptBtn.getAttribute('data-st-mod-prompt');
      ui.labModInlineDecision = modPromptBtn.getAttribute('data-st-mod-decision') || 'changes_requested';
      renderAll();
      const inp = rootContainer && rootContainer.querySelector('.st-lab-mod-inline-form input[name="note"]');
      if (inp) inp.focus();
      return;
    }

    // Lab Detail / Edit / Delete / Comments
    const editLabBtn = target.closest('[data-st-edit-lab]');
    if (editLabBtn) {
      const id = editLabBtn.getAttribute('data-st-edit-lab');
      const existing = getStateSafe().labs.find((l) => l.id === id);
      ui.modal = {
        type: 'lab-form',
        id,
        draftLinks: existing && Array.isArray(existing.links) ? existing.links.map((x) => Object.assign({}, x)) : []
      };
      renderAll();
      return;
    }
    const deleteLabBtn = target.closest('[data-st-delete-lab]');
    if (deleteLabBtn) {
      const id = deleteLabBtn.getAttribute('data-st-delete-lab');
      const api = getDataApi();
      if (api && typeof api.deleteLabItem === 'function') {
        api.deleteLabItem(id);
        ui.modal = null;
        ui.labReplyToId = null;
        notify('Фича удалена из Labs', 'info');
        renderAll();
      }
      return;
    }
    const replyCmtBtn = target.closest('[data-st-reply-comment]');
    if (replyCmtBtn) {
      ui.labReplyToId = replyCmtBtn.getAttribute('data-st-reply-comment');
      renderAll({ scrollModalToBottom: true });
      const ta = rootContainer && rootContainer.querySelector('[data-st-lab-comment-input]');
      if (ta) ta.focus();
      return;
    }
    const editCmtBtn = target.closest('[data-st-edit-comment]');
    if (editCmtBtn) {
      ui.labEditingCommentId = editCmtBtn.getAttribute('data-st-edit-comment');
      renderAll({ preserveModalScroll: true });
      const ta = rootContainer && rootContainer.querySelector('.st-lab-cmt-edit-form textarea');
      if (ta) ta.focus();
      return;
    }
    const reactCmtBtn = target.closest('[data-st-react-comment]');
    if (reactCmtBtn) {
      const cmtId = reactCmtBtn.getAttribute('data-st-react-comment');
      const labId = reactCmtBtn.getAttribute('data-st-lab-id');
      const emoji = reactCmtBtn.getAttribute('data-st-emoji');
      const api = getDataApi();
      if (api && typeof api.toggleLabCommentReaction === 'function') {
        api.toggleLabCommentReaction(labId, cmtId, emoji, getActorContext());
        renderAll({ preserveModalScroll: true });
      }
      return;
    }
    const delCmtBtn = target.closest('[data-st-delete-comment]');
    if (delCmtBtn) {
      const cmtId = delCmtBtn.getAttribute('data-st-delete-comment');
      const labId = delCmtBtn.getAttribute('data-st-lab-id');
      const api = getDataApi();
      if (api && typeof api.deleteLabComment === 'function') {
        api.deleteLabComment(labId, cmtId, getActorContext());
        if (ui.labReplyToId === cmtId) ui.labReplyToId = null;
        if (ui.labEditingCommentId === cmtId) ui.labEditingCommentId = null;
        notify('Комментарий удалён', 'info');
        renderAll({ preserveModalScroll: true });
      }
      return;
    }

    // Lab Form & Space Form interactive pickers (in-place DOM update so form fields keep values!)
    const pickIconBtn = target.closest('[data-st-pick-icon]');
    if (pickIconBtn && ui.modal) {
      const emoji = pickIconBtn.getAttribute('data-st-pick-icon');
      ui.modal.draftIcon = emoji;
      const form = pickIconBtn.closest('form');
      if (form) {
        const hidden = form.querySelector('input[name="icon"]');
        if (hidden) hidden.value = emoji;
        form.querySelectorAll('[data-st-pick-icon]').forEach((b) => {
          b.classList.toggle('is-active', b.getAttribute('data-st-pick-icon') === emoji);
        });
      }
      return;
    }
    const pickAccentBtn = target.closest('[data-st-pick-accent]');
    if (pickAccentBtn && ui.modal) {
      const col = pickAccentBtn.getAttribute('data-st-pick-accent');
      ui.modal.draftAccent = col;
      const form = pickAccentBtn.closest('form');
      if (form) {
        const colorInput = form.querySelector('input[name="accentColor"]');
        if (colorInput) colorInput.value = col;
        form.querySelectorAll('[data-st-pick-accent]').forEach((b) => {
          b.classList.toggle('is-active', b.getAttribute('data-st-pick-accent') === col);
        });
      }
      return;
    }
    const removeLinkBtn = target.closest('[data-st-remove-link-row]');
    if (removeLinkBtn) {
      const row = removeLinkBtn.closest('[data-st-link-row]');
      if (row) row.remove();
      const editor = rootContainer && rootContainer.querySelector('[data-st-links-editor]');
      if (editor && !editor.querySelector('[data-st-link-row]')) {
        editor.innerHTML = `<div class="st-links-empty-hint">Нет прикреплённых ссылок — нажмите «Добавить ссылку», чтобы прикрепить сборку, макет или репозиторий.</div>`;
      }
      return;
    }

    // Export modal tab
    const exportTabBtn = target.closest('[data-st-export-tab]');
    if (exportTabBtn) {
      ui.exportTab = exportTabBtn.getAttribute('data-st-export-tab');
      renderAll();
      return;
    }

    // Open Lab Detail card
    const openLabEl = target.closest('[data-st-open-lab]');
    if (openLabEl && !stopZone) {
      ui.modal = { type: 'lab-detail', id: openLabEl.getAttribute('data-st-open-lab') };
      ui.labReplyToId = null;
      ui.labCommentDraft = '';
      renderAll();
      return;
    }

    // Open Asset detail card (lowest priority so inner buttons win)
    const openAssetEl = target.closest('[data-st-open-asset]');
    if (openAssetEl && !stopZone) {
      ui.modal = { type: 'asset-detail', id: openAssetEl.getAttribute('data-st-open-asset') };
      renderAll();
      return;
    }
  }

  function handleNamedAction(act, triggerEl) {
    const api = getDataApi();
    const state = getStateSafe();

    switch (act) {
      case 'toggle-mega':
        ui.megaOpen = !ui.megaOpen;
        renderAll();
        break;
      case 'clear-search':
        ui.search = '';
        renderAll();
        break;
      case 'context-add':
        if (ui.activeTab === 'tools') ui.modal = { type: 'tool-form' };
        else if (ui.activeTab === 'prompts') ui.modal = { type: 'prompt-form' };
        else if (ui.activeTab === 'labs') ui.modal = { type: 'lab-form', draftSpaceId: ui.labSpaceId, draftLinks: [] };
        else ui.modal = { type: 'asset-form' };
        ui.megaOpen = false;
        renderAll();
        break;
      case 'open-add-asset':
        ui.modal = { type: 'asset-form' };
        renderAll();
        break;
      case 'open-add-tool':
        ui.modal = { type: 'tool-form' };
        renderAll();
        break;
      case 'open-add-prompt':
        ui.modal = { type: 'prompt-form' };
        renderAll();
        break;
      case 'open-add-lab':
        ui.modal = { type: 'lab-form', draftSpaceId: ui.labSpaceId, draftLinks: [] };
        renderAll();
        break;
      case 'open-add-lab-space':
        if (!canCreateSpace(getActorContext())) {
          notify('Создание пространств Labs доступно владельцу, админу и Lead Dev', 'warning');
          return;
        }
        ui.modal = { type: 'lab-space-form' };
        renderAll();
        break;
      case 'open-export':
        ui.modal = { type: 'export-settings' };
        ui.exportTab = 'export';
        ui.megaOpen = false;
        renderAll();
        break;
      case 'close-modal':
        ui.modal = null;
        ui.labReplyToId = null;
        ui.labCommentDraft = '';
        renderAll();
        break;
      case 'cancel-reply':
        ui.labReplyToId = null;
        renderAll({ preserveModalScroll: true });
        break;
      case 'cancel-edit-comment':
        ui.labEditingCommentId = null;
        renderAll({ preserveModalScroll: true });
        break;
      case 'cancel-inline-mod':
        ui.labModInlineId = null;
        ui.labModInlineDecision = null;
        renderAll();
        break;
      case 'reset-catalog-filters':
        ui.catScope = 'all';
        ui.catStatus = 'all';
        ui.catChannel = 'all';
        ui.catType = 'all';
        ui.catSort = 'newest';
        ui.search = '';
        ui.megaOpen = false;
        renderAll();
        break;
      case 'reset-lib-filters':
        ui.libScope = 'all';
        ui.libCollection = 'all';
        ui.libType = 'all';
        ui.libStyle = 'all';
        ui.libFormat = 'all';
        ui.libChannel = 'all';
        ui.libSort = 'newest';
        ui.search = '';
        renderAll();
        break;
      case 'reset-lab-filters':
        ui.labTypeFilter = 'all';
        ui.labStageFilter = 'all';
        ui.search = '';
        renderAll();
        break;
      case 'toggle-mobile-sidebar':
        ui.mobileSidebarOpen = !ui.mobileSidebarOpen;
        renderAll();
        break;
      case 'add-lab-link-row': {
        const editor = rootContainer && rootContainer.querySelector('[data-st-links-editor]');
        if (!editor) return;
        const emptyHint = editor.querySelector('.st-links-empty-hint');
        if (emptyHint) emptyHint.remove();
        const idx = editor.querySelectorAll('[data-st-link-row]').length;
        const row = document.createElement('div');
        row.className = 'st-link-edit-row';
        row.setAttribute('data-st-link-row', String(idx));
        row.innerHTML = `
          <input type="text" class="st-input" name="link_label[]" placeholder="Подпись (например: Сборка JAR)" />
          <input type="url" class="st-input" name="link_url[]" placeholder="https://..." />
          <select class="st-select" name="link_kind[]">
            <option value="docs">Доки</option>
            <option value="download">Сборка</option>
            <option value="repo">Репо</option>
            <option value="bot">Бот</option>
            <option value="other">Другое</option>
          </select>
          <button type="button" class="st-btn st-btn-ghost st-btn-icon st-btn-sm" data-st-remove-link-row="${idx}" title="Удалить ссылку">${icon('trash', 13)}</button>
        `;
        editor.appendChild(row);
        const firstInput = row.querySelector('input');
        if (firstInput) firstInput.focus();
        break;
      }
      case 'gen-lab-cover': {
        const form = triggerEl && triggerEl.closest('form');
        if (!form || !api || typeof api.makePreviewSvg !== 'function') return;
        const typeVal = (form.querySelector('select[name="type"]') || {}).value || 'plugin';
        const accentVal = (form.querySelector('input[name="accentColor"]') || {}).value || '#7b68ee';
        const titleVal = (form.querySelector('input[name="title"]') || {}).value || 'Laconio Labs';
        const svgUrl = api.makePreviewSvg({
          motif: typeVal,
          c1: accentVal,
          c2: '#38bdf8',
          bg1: '#101324',
          bg2: '#1b1736',
          tag: `LABS · ${String(typeVal).toUpperCase()}`,
          sub: titleVal.slice(0, 22)
        });
        const urlInput = form.querySelector('input[name="coverUrl"]');
        if (urlInput) urlInput.value = svgUrl;
        const prev = form.querySelector('.st-upload-preview');
        if (prev && prev.tagName === 'IMG') {
          prev.src = svgUrl;
        } else if (prev) {
          const img = document.createElement('img');
          img.className = 'st-upload-preview';
          img.src = svgUrl;
          img.alt = 'Обложка';
          prev.replaceWith(img);
        }
        notify('SVG-обложка сгенерирована', 'success');
        break;
      }
      case 'refresh-embed':
        ui.embedFrameNonce += 1;
        renderAll();
        break;
      case 'close-embed':
        ui.activeEmbedToolId = null;
        renderAll();
        break;
      case 'dismiss-embed-notice':
        ui.embedNoticeDismissed = true;
        renderAll();
        break;
      case 'copy-compiled-prompt':
        copyToClipboard(buildCompiledPrompt(state), 'Промпт скопирован в буфер обмена');
        break;
      case 'send-compiled-prompt': {
        const compiled = buildCompiledPrompt(state);
        if (!compiled) return;
        if (currentCtx && typeof currentCtx.openRightAiPanel === 'function') {
          currentCtx.openRightAiPanel(compiled, true);
          notify('Промпт отправлен в ИИ-Агент Laconio', 'success');
        } else {
          copyToClipboard(compiled, 'ИИ-панель недоступна — промпт скопирован');
        }
        break;
      }
      case 'download-snapshot':
        if (api && typeof api.exportSnapshot === 'function') {
          downloadJsonFile('laconio-studio-snapshot.json', api.exportSnapshot());
          notify('JSON-снимок Студии скачан', 'success');
        }
        break;
      case 'reset-studio-defaults':
        if (api && typeof api.resetToDefaults === 'function') {
          api.resetToDefaults();
          if (typeof api.applyLabsFlags === 'function') api.applyLabsFlags();
          ui.modal = null;
          ui.labSpaceId = 'general';
          notify('Данные Студии сброшены к стартовым', 'info');
          renderAll();
        }
        break;
    }
  }

  function handleInput(e) {
    const target = e.target;
    if (!target) return;

    // Topbar search: re-render body only so input keeps focus cleanly!
    if (target.hasAttribute('data-st-search')) {
      ui.search = target.value;
      renderBodyOnly();
      const wrap = target.closest('.st-search-wrap');
      if (wrap) {
        const existingClear = wrap.querySelector('.st-search-clear');
        if (ui.search && !existingClear) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'st-search-clear';
          btn.setAttribute('data-st-action', 'clear-search');
          btn.title = 'Очистить';
          btn.innerHTML = icon('close', 13);
          wrap.appendChild(btn);
        } else if (!ui.search && existingClear) {
          existingClear.remove();
        }
      }
      return;
    }

    // Labs grid columns live slider (updates grid in-place for smooth 60fps feedback!)
    if (target.hasAttribute('data-st-lab-cols-slider')) {
      const n = Math.max(3, Math.min(10, parseInt(target.value, 10) || 3));
      ui.labLayout = 'grid';
      ui.labGridCols = n;
      saveLabsViewPref(ui.labLayout, ui.labGridCols);
      const grid = rootContainer && rootContainer.querySelector('.st-labs-cards-grid');
      if (grid) {
        grid.style.setProperty('--st-labs-cols', String(n));
        grid.classList.remove('is-density-normal', 'is-density-compact', 'is-density-micro');
        grid.classList.add(getLabsDensityClass());
      }
      const readout = rootContainer && rootContainer.querySelector('.st-cols-readout');
      if (readout) readout.textContent = String(n);
      if (rootContainer) {
        rootContainer.querySelectorAll('[data-st-lab-cols]').forEach((b) => {
          b.classList.toggle('is-active', parseInt(b.getAttribute('data-st-lab-cols'), 10) === n);
        });
      }
      return;
    }

    // Track comment draft live so replying/re-rendering preserves typed text
    if (target.hasAttribute('data-st-lab-comment-input')) {
      ui.labCommentDraft = target.value;
      return;
    }

    // Prompt variable live update
    if (target.hasAttribute('data-st-prompt-var')) {
      const varKey = target.getAttribute('data-st-prompt-var');
      ui.builderVars[varKey] = target.value;
      const compiled = buildCompiledPrompt(getStateSafe());
      const pre = rootContainer && rootContainer.querySelector('[data-st-compiled-preview]');
      const lenEl = rootContainer && rootContainer.querySelector('[data-st-preview-len]');
      if (pre) pre.textContent = compiled;
      if (lenEl) lenEl.textContent = `${compiled.length} симв.`;
      return;
    }
  }

  function handleChange(e) {
    const target = e.target;
    if (!target) return;

    // Warehouse toolbar selects
    if (target.hasAttribute('data-st-wh-filter')) {
      const key = target.getAttribute('data-st-wh-filter');
      if (key === 'status') ui.catStatus = target.value;
      else if (key === 'channel') ui.catChannel = target.value;
      else if (key === 'sort') ui.catSort = target.value;
      renderAll();
      return;
    }

    // Library pill selects
    if (target.hasAttribute('data-st-lib-filter')) {
      const key = target.getAttribute('data-st-lib-filter');
      if (key === 'style') ui.libStyle = target.value;
      else if (key === 'format') ui.libFormat = target.value;
      else if (key === 'channel') ui.libChannel = target.value;
      else if (key === 'sort') ui.libSort = target.value;
      renderAll();
      return;
    }

    // Labs filter selects
    if (target.hasAttribute('data-st-lab-filter')) {
      const key = target.getAttribute('data-st-lab-filter');
      if (key === 'type') ui.labTypeFilter = target.value;
      else if (key === 'stage') ui.labStageFilter = target.value;
      renderAll();
      return;
    }

    // Lab Detail stage quick switcher
    if (target.hasAttribute('data-st-lab-stage-change')) {
      const labId = target.getAttribute('data-st-lab-stage-change');
      const api = getDataApi();
      if (api && typeof api.setLabItemStage === 'function') {
        api.setLabItemStage(labId, target.value);
        notify(`Этап обновлён: ${findLabStageMeta(target.value).label}`, 'success');
        renderAll();
      }
      return;
    }

    // Lab Form space selector: update publish vs moderation hint dynamically without losing inputs
    if (target.hasAttribute('data-st-lab-form-space')) {
      const spaceId = target.value;
      const actor = getActorContext();
      const spaces = getAccessibleSpaces(getStateSafe(), actor);
      const sp = spaces.find((s) => s.id === spaceId);
      const direct = sp ? canPublishInSpace(sp, actor) : false;
      const form = target.closest('form');
      if (form) {
        const hint = form.querySelector('.st-lab-publish-hint');
        if (hint && sp) {
          hint.className = `st-lab-publish-hint ${direct ? 'is-direct' : 'is-moderated'}`;
          hint.innerHTML = direct
            ? `${icon('check', 14)} <span>В пространстве «<strong>${esc(sp.name)}</strong>» материал будет опубликован сразу.</span>`
            : `${icon('shield', 14)} <span>В пространстве «<strong>${esc(sp.name)}</strong>» заявка попадёт в очередь модерации (<code>pending_review</code>) на проверку администратором.</span>`;
        }
        const submitBtn = form.querySelector('button[type="submit"]');
        const isEdit = Boolean((form.querySelector('input[name="id"]') || {}).value);
        if (submitBtn && !isEdit) {
          submitBtn.textContent = direct ? 'Опубликовать в Labs' : 'Отправить на модерацию';
        }
      }
      return;
    }

    // Lab Space Form access toggles (re-render modal keeping entered text values & checked access lists)
    if (target.hasAttribute('data-st-space-toggle') && ui.modal && ui.modal.type === 'lab-space-form') {
      const which = target.getAttribute('data-st-space-toggle');
      const form = target.closest('form');
      if (form) {
        const fd = new FormData(form);
        if (form.querySelector('input[name="memberRoles"]')) {
          ui.modal.draftMemberRoles = Array.from(new Set(['owner', ...fd.getAll('memberRoles').map(String)]));
        }
        if (form.querySelector('input[name="memberIds"]')) {
          ui.modal.draftMemberIds = fd.getAll('memberIds').map(String);
        }
        if (form.querySelector('input[name="allowedPublishRoles"]')) {
          ui.modal.draftPublishRoles = Array.from(new Set(['owner', ...fd.getAll('allowedPublishRoles').map(String)]));
        }
      }
      if (which === 'isPublic') ui.modal.draftIsPublic = target.checked;
      if (which === 'allowDirect') ui.modal.draftAllowDirect = target.checked;
      // Preserve text fields before re-render
      const snapshotVals = form ? {
        name: (form.querySelector('input[name="name"]') || {}).value || '',
        shortName: (form.querySelector('input[name="shortName"]') || {}).value || '',
        description: (form.querySelector('input[name="description"]') || {}).value || '',
        accentColor: (form.querySelector('input[name="accentColor"]') || {}).value || '#7b68ee'
      } : null;
      if (snapshotVals) ui.modal.draftAccent = snapshotVals.accentColor;
      renderAll({ preserveModalScroll: true });
      if (snapshotVals && rootContainer) {
        const f2 = rootContainer.querySelector('[data-st-form="lab-space"]');
        if (f2) {
          if (f2.querySelector('input[name="name"]')) f2.querySelector('input[name="name"]').value = snapshotVals.name;
          if (f2.querySelector('input[name="shortName"]')) f2.querySelector('input[name="shortName"]').value = snapshotVals.shortName;
          if (f2.querySelector('input[name="description"]')) f2.querySelector('input[name="description"]').value = snapshotVals.description;
        }
      }
      return;
    }

    // Prompt constructor selects
    if (target.hasAttribute('data-st-builder-ctrl')) {
      const ctrl = target.getAttribute('data-st-builder-ctrl');
      if (ctrl === 'agent') ui.selectedAgentId = target.value;
      else if (ctrl === 'model') ui.builderModel = target.value;
      else if (ctrl === 'effort') ui.builderEffort = target.value;
      else if (ctrl === 'attach') ui.builderAttachAssetId = target.value;
      const compiled = buildCompiledPrompt(getStateSafe());
      const pre = rootContainer && rootContainer.querySelector('[data-st-compiled-preview]');
      const lenEl = rootContainer && rootContainer.querySelector('[data-st-preview-len]');
      if (pre) pre.textContent = compiled;
      if (lenEl) lenEl.textContent = `${compiled.length} симв.`;
      if (ctrl === 'agent') {
        const cards = rootContainer.querySelectorAll('[data-st-select-agent]');
        cards.forEach((el) => el.classList.toggle('is-active', el.getAttribute('data-st-select-agent') === ui.selectedAgentId));
      }
      return;
    }

    // Export target dropdown change
    if (target.hasAttribute('data-st-export-target-select')) {
      const api = getDataApi();
      if (api && typeof api.updateExportSettings === 'function') {
        api.updateExportSettings({ targetApp: target.value });
        renderAll();
      }
      return;
    }

    // Image preview file upload using compressImageFile() (shared for Asset & Lab cover)
    if (target.hasAttribute('data-st-upload-preview')) {
      const which = target.getAttribute('data-st-upload-preview');
      const file = target.files && target.files[0];
      if (!file) return;
      const api = getDataApi();
      const applyDataUrl = (dataUrl) => {
        if (ui.modal) ui.modal.draftPreview = dataUrl;
        const form = target.closest('form');
        if (form) {
          const urlName = which === 'lab' ? 'coverUrl' : 'previewUrl';
          const urlInput = form.querySelector(`input[name="${urlName}"]`);
          if (urlInput) urlInput.value = dataUrl;
          const img = form.querySelector('.st-upload-preview');
          if (img && img.tagName === 'IMG') {
            img.src = dataUrl;
          } else if (img) {
            const newImg = document.createElement('img');
            newImg.className = 'st-upload-preview';
            newImg.src = dataUrl;
            newImg.alt = 'Превью';
            img.replaceWith(newImg);
          }
        }
        notify('Изображение сжато и загружено', 'success');
      };

      if (api && typeof api.compressImageFile === 'function') {
        api.compressImageFile(file, 640, 0.78).then(applyDataUrl).catch(() => {
          notify('Не удалось обработать изображение', 'error');
        });
      } else {
        const reader = new FileReader();
        reader.onload = () => applyDataUrl(String(reader.result || ''));
        reader.readAsDataURL(file);
      }
      return;
    }

    // Import snapshot file
    if (target.hasAttribute('data-st-import-snapshot')) {
      const file = target.files && target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          const api = getDataApi();
          if (api && typeof api.importSnapshot === 'function') {
            api.importSnapshot(parsed);
            if (typeof api.applyLabsFlags === 'function') api.applyLabsFlags();
            ui.modal = null;
            notify('Снимок Студии успешно импортирован', 'success');
            renderAll();
          }
        } catch (_e) {
          notify('Некорректный JSON-файл снимка', 'error');
        }
      };
      reader.readAsText(file);
      return;
    }
  }

  function handleSubmit(e) {
    const form = e.target && e.target.closest('[data-st-form]');
    if (!form) return;
    e.preventDefault();

    const kind = form.getAttribute('data-st-form');
    const fd = new FormData(form);
    const api = getDataApi();
    const actor = getActorContext();

    if (kind === 'asset' && api && typeof api.upsertAsset === 'function') {
      const id = String(fd.get('id') || '').trim();
      const title = String(fd.get('title') || '').trim();
      if (!title) return;
      const tags = String(fd.get('tags') || '').split(',').map((t) => t.trim()).filter(Boolean);
      const pinned = fd.get('pinned') === 'on';

      api.upsertAsset({
        id: id || undefined,
        title,
        type: String(fd.get('type') || 'texture'),
        status: String(fd.get('status') || 'ready'),
        channel: String(fd.get('channel') || 'minecraft'),
        format: String(fd.get('format') || 'Asset').trim(),
        style: String(fd.get('style') || 'Рабочий').trim(),
        version: String(fd.get('version') || '1.0.0').trim(),
        author: String(fd.get('author') || actor.name).trim(),
        collection: String(fd.get('collection') || 'Общая').trim(),
        tags,
        previewUrl: String(fd.get('previewUrl') || '').trim(),
        externalUrl: String(fd.get('externalUrl') || '').trim(),
        description: String(fd.get('description') || '').trim(),
        codeSnippet: String(fd.get('codeSnippet') || ''),
        hasSource: fd.get('hasSource') === 'on',
        pinned,
        featured: pinned,
        saved: fd.get('saved') === 'on',
        onDisk: fd.get('onDisk') === 'on'
      });
      ui.modal = null;
      notify(id ? 'Ресурс склада обновлён' : 'Ресурс добавлен на склад', 'success');
      renderAll();
      return;
    }

    if (kind === 'tool' && api && typeof api.upsertTool === 'function') {
      const id = String(fd.get('id') || '').trim();
      const name = String(fd.get('name') || '').trim();
      if (!name) return;
      const mode = String(fd.get('mode') || 'external');
      const embedMode = mode === 'builtin-ai' ? 'split-ai' : (mode === 'embed' ? 'iframe' : mode);
      const embedUrl = String(fd.get('embedUrl') || '').trim();
      api.upsertTool({
        id: id || undefined,
        name,
        category: String(fd.get('category') || 'Инструмент').trim(),
        mode,
        embedMode,
        accentColor: String(fd.get('accentColor') || '#7b68ee'),
        url: String(fd.get('url') || '').trim(),
        embedUrl,
        iframeUrl: embedUrl,
        embedNote: String(fd.get('embedNote') || '').trim(),
        description: String(fd.get('description') || '').trim(),
        connected: fd.get('connected') === 'on',
        supportsSplitScreen: fd.get('supportsSplitScreen') === 'on'
      });
      ui.modal = null;
      notify(id ? 'Настройки инструмента обновлены' : `Инструмент «${name}» подключён`, 'success');
      renderAll();
      return;
    }

    if (kind === 'prompt' && api && typeof api.upsertPrompt === 'function') {
      const id = String(fd.get('id') || '').trim();
      const title = String(fd.get('title') || '').trim();
      const template = String(fd.get('template') || '').trim();
      if (!title || !template) return;
      const tags = String(fd.get('tags') || '').split(',').map((t) => t.trim()).filter(Boolean);
      const saved = api.upsertPrompt({
        id: id || undefined,
        title,
        category: String(fd.get('category') || 'Геймдизайн').trim(),
        agentId: String(fd.get('agentId') || ''),
        effort: String(fd.get('effort') || 'High'),
        model: ui.builderModel,
        tags,
        description: String(fd.get('description') || '').trim(),
        template
      });
      if (saved && saved.id) ui.selectedPromptId = saved.id;
      ui.modal = null;
      notify(id ? 'Промпт обновлён' : 'Промпт добавлен', 'success');
      renderAll();
      return;
    }

    if (kind === 'lab-item' && api && typeof api.upsertLabItem === 'function') {
      const id = String(fd.get('id') || '').trim();
      const title = String(fd.get('title') || '').trim();
      const summary = String(fd.get('summary') || '').trim();
      if (!title) return;
      const spaceId = String(fd.get('spaceId') || ui.labSpaceId || 'general');
      const tags = String(fd.get('tags') || '').split(',').map((t) => t.trim()).filter(Boolean);
      const links = collectLabFormDraftLinks(form).filter((lk) => lk.url && safeUrl(lk.url));

      const existing = id ? getStateSafe().labs.find((l) => l.id === id) : null;
      const payload = {
        id: id || undefined,
        spaceId,
        title,
        type: String(fd.get('type') || 'plugin'),
        stage: String(fd.get('stage') || 'concept'),
        icon: String(fd.get('icon') || '🧪'),
        accentColor: String(fd.get('accentColor') || '#7b68ee'),
        coverUrl: String(fd.get('coverUrl') || '').trim(),
        summary,
        description: String(fd.get('description') || '').trim(),
        testServer: String(fd.get('testServer') || '').trim(),
        howToLaunch: String(fd.get('howToLaunch') || '').trim(),
        links,
        tags
      };

      // If author re-submits an item that had changes_requested, return it to pending_review
      if (existing && existing.moderationStatus === 'changes_requested' && !canPublishInSpace(spaceId, actor)) {
        payload.moderationStatus = 'pending_review';
      }

      const saved = api.upsertLabItem(payload, actor);
      ui.labSpaceId = spaceId;
      ui.modal = saved && saved.id ? { type: 'lab-detail', id: saved.id } : null;
      if (id) {
        notify('Фича Labs обновлена', 'success');
      } else if (saved && saved.moderationStatus === 'approved') {
        notify(`«${title}» опубликовано в Labs`, 'success');
      } else {
        notify(`«${title}» отправлено на модерацию`, 'info');
      }
      renderAll();
      return;
    }

    if (kind === 'lab-space' && api && typeof api.upsertLabSpace === 'function') {
      const id = String(fd.get('id') || '').trim();
      const name = String(fd.get('name') || '').trim();
      if (!name) return;
      const isPublic = fd.get('isPublic') === 'on';
      const allowMemberDirectPublish = fd.get('allowMemberDirectPublish') === 'on';
      const memberRoles = Array.from(new Set(['owner', ...fd.getAll('memberRoles').map(String)]));
      const memberIds = fd.getAll('memberIds').map(String);
      const allowedPublishRoles = allowMemberDirectPublish
        ? Array.from(new Set(['owner', ...fd.getAll('allowedPublishRoles').map(String)]))
        : ['owner', 'partner', 'admin', 'lead_dev'];

      const savedSpace = api.upsertLabSpace({
        id: id || undefined,
        name,
        shortName: String(fd.get('shortName') || '').trim() || name.slice(0, 22),
        description: String(fd.get('description') || '').trim(),
        icon: String(fd.get('icon') || '🚀'),
        accentColor: String(fd.get('accentColor') || '#7b68ee'),
        isPublic,
        requireModeration: !allowMemberDirectPublish,
        allowMemberDirectPublish,
        ownerId: actor.id,
        ownerName: actor.name,
        memberRoles: isPublic ? ['*'] : memberRoles,
        memberIds: isPublic ? [] : memberIds,
        allowedPublishRoles,
        moderatorRoles: ['owner', 'partner', 'admin', 'lead_dev']
      });
      if (savedSpace && savedSpace.id) ui.labSpaceId = savedSpace.id;
      ui.modal = null;
      notify(id ? `Пространство «${name}» обновлено` : `Пространство «${name}» создано`, 'success');
      renderAll();
      return;
    }

    if (kind === 'lab-mod-inline' && api && typeof api.moderateLabItem === 'function') {
      const labId = String(fd.get('labId') || '');
      const decision = String(fd.get('decision') || 'changes_requested');
      const note = String(fd.get('note') || '').trim();
      api.moderateLabItem(labId, decision, note, actor);
      ui.labModInlineId = null;
      ui.labModInlineDecision = null;
      notify(decision === 'rejected' ? 'Заявка отклонена' : 'Отправлено автору на доработку', 'info');
      renderAll();
      return;
    }

    if (kind === 'lab-mod-detail' && api && typeof api.moderateLabItem === 'function') {
      const labId = String(fd.get('labId') || '');
      const submitter = e.submitter;
      const decision = (submitter && submitter.value) || 'approved';
      const note = String(fd.get('note') || '').trim();
      if ((decision === 'changes_requested' || decision === 'rejected') && !note) {
        notify('Укажите комментарий для автора перед возвратом на доработку или отклонением', 'warning');
        const noteInput = form.querySelector('input[name="note"]');
        if (noteInput) noteInput.focus();
        return;
      }
      api.moderateLabItem(labId, decision, note, actor);
      notify(
        decision === 'approved' ? 'Фича одобрена и опубликована!' :
        decision === 'changes_requested' ? 'Отправлено автору на доработку' :
        'Заявка отклонена',
        decision === 'approved' ? 'success' : 'info'
      );
      renderAll();
      return;
    }

    if (kind === 'lab-comment-edit' && api && typeof api.editLabComment === 'function') {
      const labId = String(fd.get('labId') || '');
      const commentId = String(fd.get('commentId') || '');
      const text = String(fd.get('text') || '').trim();
      if (!text) return;
      api.editLabComment(labId, commentId, text, actor);
      ui.labEditingCommentId = null;
      notify('Комментарий обновлён', 'success');
      renderAll({ preserveModalScroll: true });
      return;
    }

    if (kind === 'lab-comment' && api && typeof api.addLabComment === 'function') {
      const labId = String(fd.get('labId') || '');
      const text = String(fd.get('text') || '').trim();
      if (!text) return;
      api.addLabComment(labId, {
        authorId: actor.id,
        authorName: actor.name,
        authorRole: actor.role,
        text,
        replyToId: ui.labReplyToId || undefined
      });
      ui.labReplyToId = null;
      ui.labCommentDraft = '';
      notify('Комментарий опубликован', 'success');
      renderAll({ scrollModalToBottom: true });
      return;
    }

    if (kind === 'export-settings' && api && typeof api.updateExportSettings === 'function') {
      const patch = {
        targetApp: String(fd.get('targetApp') || 'Blender'),
        autoFormat: String(fd.get('autoFormat') || 'auto'),
        includeMetaJson: fd.get('includeMetaJson') === 'on',
        copyCodeOnExport: fd.get('copyCodeOnExport') === 'on'
      };
      if (fd.has('exportPath')) patch.exportPath = String(fd.get('exportPath') || '').trim();
      if (fd.has('socketPort')) patch.socketPort = String(fd.get('socketPort') || '').trim();
      api.updateExportSettings(patch);
      ui.modal = null;
      notify(`Настройки экспорта сохранены (${patch.targetApp})`, 'success');
      renderAll();
      return;
    }
  }

  function handleKeydown(e) {
    // Ctrl+Enter submits lab comment composer cleanly
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && e.target && e.target.hasAttribute('data-st-lab-comment-input')) {
      const form = e.target.closest('form');
      if (form) {
        e.preventDefault();
        form.requestSubmit();
      }
    }
  }

  function handleDocKeydown(e) {
    if (e.key === 'Escape') {
      if (ui.modal) {
        ui.modal = null;
        ui.labReplyToId = null;
        ui.labCommentDraft = '';
        renderAll();
      } else if (ui.megaOpen) {
        ui.megaOpen = false;
        renderAll();
      }
    }
  }

  function handleDocClick(e) {
    if (!ui.megaOpen) return;
    if (!e.target.closest('.st-mega-popover') && !e.target.closest('.st-mega-trigger')) {
      ui.megaOpen = false;
      renderAll();
    }
  }

  function handleExternalSync() {
    if (!rootContainer) return;
    // Avoid clobbering active typing in modals unless it's safe
    if (ui.modal && (ui.modal.type === 'lab-form' || ui.modal.type === 'lab-space-form' || ui.modal.type === 'asset-form')) {
      return;
    }
    if (ui.activeTab === 'tools' && !ui.modal) {
      renderBodyOnly();
    }
  }

  function bindListener(target, event, handler) {
    target.addEventListener(event, handler);
    boundHandlers.push({ target, event, handler });
  }

  function unbindAll() {
    boundHandlers.forEach(({ target, event, handler }) => {
      try {
        target.removeEventListener(event, handler);
      } catch (_e) { /* noop */ }
    });
    boundHandlers = [];
  }

  /* ------------------------------------------------------------------------
     Public Module API: window.LaconioStudio
     ------------------------------------------------------------------------ */
  function render(container, ctx) {
    destroy();
    if (!container) return;
    rootContainer = container;
    currentCtx = ctx || {};

    const api = getDataApi();
    if (api && typeof api.applyLabsFlags === 'function') {
      api.applyLabsFlags();
    }

    bindListener(rootContainer, 'click', handleClick);
    bindListener(rootContainer, 'input', handleInput);
    bindListener(rootContainer, 'change', handleChange);
    bindListener(rootContainer, 'submit', handleSubmit);
    bindListener(rootContainer, 'keydown', handleKeydown);
    bindListener(document, 'keydown', handleDocKeydown);
    bindListener(document, 'click', handleDocClick);
    bindListener(window, 'laconio:ai-split-change', handleExternalSync);

    renderAll();
  }

  function destroy() {
    unbindAll();
    if (rootContainer) {
      rootContainer.innerHTML = '';
      rootContainer = null;
    }
    ui.megaOpen = false;
    ui.modal = null;
    ui.labReplyToId = null;
    ui.labCommentDraft = '';
  }

  function openTab(tabId) {
    const valid = TABS.some((t) => t.id === tabId);
    if (!valid) return;
    ui.activeTab = tabId;
    ui.megaOpen = false;
    ui.modal = null;
    if (rootContainer) renderAll();
  }

  function openExportModal() {
    ui.modal = { type: 'export-settings' };
    ui.exportTab = 'export';
    ui.megaOpen = false;
    if (rootContainer) renderAll();
  }

  function exportSnapshot() {
    const api = getDataApi();
    return api && typeof api.exportSnapshot === 'function' ? api.exportSnapshot() : null;
  }

  function importSnapshot(snapshot) {
    const api = getDataApi();
    if (api && typeof api.importSnapshot === 'function') {
      const res = api.importSnapshot(snapshot);
      if (typeof api.applyLabsFlags === 'function') api.applyLabsFlags();
      if (rootContainer) renderAll();
      return res;
    }
    return false;
  }

  window.LaconioStudio = {
    render,
    destroy,
    openTab,
    openExportModal,
    exportSnapshot,
    importSnapshot
  };
})();
