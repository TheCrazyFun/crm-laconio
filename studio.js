/* ==========================================================================
   Laconio Hub — Studio & Labs Workspace Module (v0.27.0)
   Exposes window.LaconioStudio = {
     render(container, ctx), destroy(), openTab(tabId),
     openExportModal(), exportSnapshot(), importSnapshot(snapshot)
   }
   Consumes window.LaconioStudioData + ctx from app.js
   ========================================================================== */

(function () {
  'use strict';

  const FALLBACK_ASSET_TYPES = [
    { id: '3d', label: '3D-модели', short: '3D', color: '#7b68ee' },
    { id: 'sprites', label: 'Спрайты', short: 'Спрайты', color: '#3b82f6' },
    { id: 'textures', label: 'Текстуры', short: 'Текстуры', color: '#10b981' },
    { id: 'code', label: 'Код и заготовки', short: 'Код', color: '#f59e0b' },
    { id: 'audio_vfx', label: 'Аудио / VFX', short: 'Аудио/VFX', color: '#ec4899' }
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

  const MODELS_LIST = [
    'Gemini 4 Neon',
    'Gemini 3.5 Pro',
    'Claude Sonnet 4',
    'GPT-4o'
  ];

  const EFFORTS_LIST = ['Low', 'Medium', 'High'];

  const TABS = [
    { id: 'catalog', label: 'Каталог', icon: 'grid' },
    { id: 'library', label: 'Библиотека', icon: 'bookmark' },
    { id: 'tools', label: 'Инструменты', icon: 'wrench' },
    { id: 'prompts', label: 'Промпты/ИИ', icon: 'sparkles' },
    { id: 'kb', label: 'База знаний', icon: 'book' },
    { id: 'labs', label: 'Labs', icon: 'flask' }
  ];

  /* ------------------------------------------------------------------------
     Module runtime state
     ------------------------------------------------------------------------ */
  let rootContainer = null;
  let currentCtx = {};
  let boundHandlers = [];

  const ui = {
    activeTab: 'catalog',
    search: '',
    megaOpen: false,
    mobileSidebarOpen: false,

    // Catalog filters
    catPreset: 'all', // 'all' | 'featured' | 'code' | 'saved'
    catChannel: 'all',
    catType: 'all',
    selectedAssetIds: new Set(),
    showCatalogConfigGen: false,

    // Library filters
    libScope: 'all', // 'all' | 'disk'
    libCollection: 'all',
    libType: 'all',
    libStyle: 'all',
    libFormat: 'all',
    libChannel: 'all',
    libSort: 'newest', // 'newest' | 'title' | 'type'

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

    // Labs Config Generator
    cfgPreset: 'recipe', // 'recipe' | 'item' | 'event' | 'drop'
    cfgFormat: 'yaml', // 'yaml' | 'json'
    cfgId: 'laconio_obsidian_totem',
    cfgName: 'Обсидиановый тотем цитадели',
    cfgStation: 'Сборочный станок Т3',
    cfgIngredients: 'Титановая пластина x4, Редстоуновый сердечник x2, Усиленная сталь x6',
    cfgTime: '45s',
    cfgRarity: 'epic',

    // Active modal
    modal: null, // null | { type, id?, tab?, draftPreview? }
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
      labs: []
    };
  }

  function normalizeList(raw, fallback) {
    if (!raw) return fallback;
    if (Array.isArray(raw)) {
      return raw.map((item) => {
        if (typeof item === 'string') return { id: item, label: item, color: '#7b68ee' };
        return {
          id: item.id || item.key || item.value || item.name || item.label,
          label: item.label || item.name || item.title || item.id,
          short: item.shortLabel || item.short || item.label || item.name || item.id,
          color: item.color || item.accentColor || '#7b68ee',
          icon: item.icon || item.iconKey || ''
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
          short: v.short || v.label || v.name || k,
          color: v.color || v.accentColor || '#7b68ee',
          icon: v.icon || v.iconKey || ''
        };
      });
    }
    return fallback;
  }

  function getAssetTypes() {
    const api = getDataApi();
    return normalizeList(api && api.ASSET_TYPES, FALLBACK_ASSET_TYPES);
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

  function findTypeMeta(typeId) {
    return getAssetTypes().find((t) => t.id === typeId) || { id: typeId || 'other', label: typeId || 'Ресурс', short: typeId || 'Ресурс', color: '#7b68ee' };
  }

  function findChannelMeta(chId) {
    return getChannels().find((c) => c.id === chId) || { id: chId || 'web', label: chId || 'Web', color: '#64748b' };
  }

  function isLabOn(flagKey) {
    const api = getDataApi();
    if (api && typeof api.isLabEnabled === 'function') {
      return !!api.isLabEnabled(flagKey);
    }
    const st = getStateSafe();
    const found = st.labs.find((l) => l.flagKey === flagKey || l.id === flagKey);
    return !!(found && found.enabled);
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

  function highlightCode(rawCode) {
    const code = String(rawCode || '');
    if (!code) return '';
    const escaped = esc(code);
    return escaped
      .split('\n')
      .map((line) => {
        // Comments (# or //)
        if (/^\s*(#|\/\/)/.test(line)) {
          return `<span class="st-tok-com">${line}</span>`;
        }
        let out = line;
        // Strings
        out = out.replace(/(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;)/g, '<span class="st-tok-str">$1</span>');
        // YAML / JSON keys at start of line
        out = out.replace(/^(\s*)([a-zA-Z0-9_\-.]+)(\s*:)/, '$1<span class="st-tok-key">$2</span>$3');
        // JS keywords
        out = out.replace(/\b(const|let|var|function|return|async|await|export|import|if|else|for|true|false|null)\b/g, '<span class="st-tok-kw">$1</span>');
        // Numbers
        out = out.replace(/(:\s*|\s)(-?\d+(?:\.\d+)?)\b/g, '$1<span class="st-tok-num">$2</span>');
        return out;
      })
      .join('\n');
  }

  /* ------------------------------------------------------------------------
     Crisp inline SVG icon library
     ------------------------------------------------------------------------ */
  function icon(name, size) {
    const s = size || 16;
    const p = `width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"`;
    switch (name) {
      case 'grid':
        return `<svg ${p}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`;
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
      default:
        return `<svg ${p}><circle cx="12" cy="12" r="9"/></svg>`;
    }
  }

  function typeIconName(typeId) {
    switch (typeId) {
      case '3d': return 'cube';
      case 'sprites': return 'image';
      case 'textures': return 'layers';
      case 'code': return 'code';
      case 'audio_vfx': return 'music';
      default: return 'layers';
    }
  }

  function fallbackPreviewSvg(title, color) {
    const c = color || '#7b68ee';
    const label = esc((title || 'Laconio Asset').slice(0, 22));
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#181b26"/><stop offset="100%" stop-color="${c}"/></linearGradient></defs><rect width="640" height="400" fill="url(#g)"/><circle cx="520" cy="90" r="110" fill="#ffffff" fill-opacity="0.08"/><rect x="44" y="290" width="220" height="36" rx="10" fill="#000000" fill-opacity="0.35"/><text x="60" y="314" fill="#ffffff" font-family="system-ui,sans-serif" font-size="16" font-weight="600">${label}</text></svg>`
    )}`;
  }

  function emptyGlassCubeSvg() {
    return `<svg class="st-empty-art" width="132" height="120" viewBox="0 0 132 120" fill="none" xmlns="http://www.w3.org/2000/svg">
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
     Filtering & Computation
     ------------------------------------------------------------------------ */
  function matchesSearch(haystack, query) {
    if (!query) return true;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return String(haystack || '').toLowerCase().includes(q);
  }

  function filterCatalogAssets(assets) {
    const q = ui.search.trim().toLowerCase();
    return assets.filter((a) => {
      if (ui.catPreset === 'featured' && !a.featured) return false;
      if (ui.catPreset === 'code' && !(a.codeSnippet && String(a.codeSnippet).trim())) return false;
      if (ui.catPreset === 'saved' && !a.saved) return false;
      if (ui.catChannel !== 'all' && a.channel !== ui.catChannel) return false;
      if (ui.catType !== 'all' && a.type !== ui.catType) return false;
      if (q) {
        const hay = [a.title, a.description, a.author, a.format, a.style, a.channel, a.type, (a.tags || []).join(' ')].join(' ');
        if (!matchesSearch(hay, q)) return false;
      }
      return true;
    });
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
    if (ui.libSort === 'title') {
      list.sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'ru'));
    } else if (ui.libSort === 'type') {
      list.sort((a, b) => String(a.type || '').localeCompare(String(b.type || ''), 'ru'));
    } else {
      list.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
    }
    return list;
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
        lines.push(`--- Прикреплённый сниппет из Студии: ${asset.title} (${asset.format || 'code'}) ---`);
        lines.push('```');
        lines.push(asset.codeSnippet);
        lines.push('```');
      }
    }
    return lines.join('\n');
  }

  function generateServerConfigText() {
    const ingredientsArr = String(ui.cfgIngredients || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const obj = {
      id: ui.cfgId || 'laconio_custom_entry',
      name: ui.cfgName || 'Новый конфиг',
      kind: ui.cfgPreset,
      server: (currentCtx && currentCtx.currentServer && currentCtx.currentServer.shortName) || 'Paxmain',
      station: ui.cfgStation || 'Сборочный станок Т3',
      rarity: ui.cfgRarity || 'epic',
      duration: ui.cfgTime || '45s',
      ingredients: ingredientsArr.length ? ingredientsArr : ['Усиленная сталь x4'],
      enabled: true
    };

    if (ui.cfgFormat === 'json') {
      return JSON.stringify(obj, null, 2);
    }
    const yamlLines = [
      `# Laconio Studio Config Generator (${obj.kind})`,
      `id: "${obj.id}"`,
      `name: "${obj.name}"`,
      `server: "${obj.server}"`,
      `station: "${obj.station}"`,
      `rarity: "${obj.rarity}"`,
      `duration: "${obj.duration}"`,
      `enabled: true`,
      `ingredients:`
    ];
    obj.ingredients.forEach((ing) => {
      yamlLines.push(`  - "${ing}"`);
    });
    return yamlLines.join('\n');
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
    const savedCount = state.assets.filter((a) => a.saved).length;
    const activeLabsCount = state.labs.filter((l) => l.enabled).length;

    const tabsHtml = TABS.map((tab) => {
      const isActive = ui.activeTab === tab.id;
      const isLabs = tab.id === 'labs';
      let badgeHtml = '';
      if (isLabs && activeLabsCount > 0) {
        badgeHtml = `<span class="st-tab-badge">${activeLabsCount}</span>`;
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

    const ctaLabel =
      ui.activeTab === 'tools' ? 'Подключить' :
      ui.activeTab === 'prompts' ? 'Новый промпт' :
      ui.activeTab === 'labs' ? 'Идея Labs' :
      'Добавить';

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
            <input type="text" class="st-search-input" data-st-search placeholder="Поиск по Студии, коду, промптам..." value="${esc(ui.search)}" autocomplete="off" />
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
          <span class="st-mega-item-icon" style="color:${esc(t.color)}">${icon(typeIconName(t.id), 15)}</span>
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
      <div class="st-mega-popover" role="dialog" aria-label="Типы и каналы">
        <div class="st-mega-grid">
          <div class="st-mega-col">
            <div class="st-mega-heading">Типы продуктов</div>
            <div class="st-mega-list">${typesHtml}</div>
          </div>
          <div class="st-mega-col">
            <div class="st-mega-heading">Каналы и программы</div>
            <div class="st-mega-list">${channelsHtml}</div>
          </div>
        </div>
        <div class="st-mega-footer">
          <span style="font-size:12px;color:var(--text-muted)">Всего в каталоге: ${assets.length} ресурсов</span>
          <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-action="reset-catalog-filters">Сбросить фильтры</button>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Renderers: Asset Card (shared between Catalog & Library)
     ------------------------------------------------------------------------ */
  function renderAssetCard(asset, opts) {
    const typeMeta = findTypeMeta(asset.type);
    const chMeta = findChannelMeta(asset.channel);
    const batchOn = isLabOn('batch-export');
    const codeInspectorOn = isLabOn('code-inspector');
    const isSelected = ui.selectedAssetIds.has(asset.id);
    const hasCode = !!(asset.codeSnippet && String(asset.codeSnippet).trim());
    const imgSrc = safeUrl(asset.previewUrl) || fallbackPreviewSvg(asset.title, typeMeta.color);

    const codePreviewHtml = codeInspectorOn && hasCode
      ? `<pre class="st-card-code-preview"><code>${highlightCode(String(asset.codeSnippet).split('\n').slice(0, 5).join('\n'))}</code></pre>`
      : '';

    return `
      <article class="st-card ${isSelected ? 'is-selected' : ''} ${asset.saved ? 'is-saved' : ''}" data-st-open-asset="${esc(asset.id)}">
        <div class="st-card-media">
          <img class="st-card-img" src="${esc(imgSrc)}" alt="${esc(asset.title)}" loading="lazy" />
          ${asset.badge ? `<span class="st-card-badge">${esc(asset.badge)}</span>` : `<span class="st-card-badge">${esc(typeMeta.short)}</span>`}
          ${batchOn ? `
            <label class="st-card-check" title="Выбрать для пакетного экспорта" data-st-stop>
              <input type="checkbox" data-st-batch-check="${esc(asset.id)}" ${isSelected ? 'checked' : ''} />
            </label>
          ` : ''}
          <div class="st-card-hover-actions" data-st-stop>
            <button type="button" class="st-btn st-btn-icon st-btn-sm ${asset.saved ? 'st-btn-primary' : 'st-btn-ghost'}" data-st-toggle-save="${esc(asset.id)}" title="${asset.saved ? 'Убрать из библиотеки' : 'Сохранить в библиотеку'}">
              ${icon(asset.saved ? 'bookmark-fill' : 'bookmark', 14)}
            </button>
            ${hasCode
              ? `<button type="button" class="st-btn st-btn-icon st-btn-sm st-btn-ghost" data-st-copy-asset-code="${esc(asset.id)}" title="Копировать код">${icon('copy', 14)}</button>`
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
          ${codePreviewHtml}
          <div class="st-card-tags">
            ${(asset.tags || []).slice(0, 3).map((tag) => `<span class="st-tag">#${esc(tag)}</span>`).join('')}
          </div>
          <div class="st-card-footer">
            <span class="st-card-author">${esc(asset.author || 'Laconio Team')} · v${esc(asset.version || '1.0')}</span>
            <div class="st-card-actions" data-st-stop>
              <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-open-asset="${esc(asset.id)}">Открыть</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  /* ------------------------------------------------------------------------
     Tab 1: Catalog (Fab Reference)
     ------------------------------------------------------------------------ */
  function renderCatalogTab(state) {
    const assets = state.assets;
    const types = getAssetTypes();
    const channels = getChannels();
    const filtered = filterCatalogAssets(assets);
    const featuredAssets = assets.filter((a) => a.featured);
    const heroAsset = featuredAssets[0] || assets[0] || null;
    const miniAssets = (featuredAssets.length >= 5 ? featuredAssets.slice(1, 5) : assets.filter((a) => !heroAsset || a.id !== heroAsset.id).slice(0, 4));

    const presets = [
      { id: 'all', label: 'Все ресурсы', count: assets.length },
      { id: 'featured', label: 'Новинки и подборка', count: featuredAssets.length },
      { id: 'code', label: 'С исходным кодом', count: assets.filter((a) => a.codeSnippet && String(a.codeSnippet).trim()).length },
      { id: 'saved', label: 'В моей библиотеке', count: assets.filter((a) => a.saved).length }
    ];

    const hasActiveFilters = ui.catPreset !== 'all' || ui.catChannel !== 'all' || ui.catType !== 'all' || !!ui.search.trim();
    const configGenOn = isLabOn('config-gen');
    const batchOn = isLabOn('batch-export');

    const sidebarHtml = `
      <aside class="st-sidebar ${ui.mobileSidebarOpen ? 'is-open' : ''}">
        <div class="st-sidebar-section">
          <div class="st-sidebar-title">Подборки</div>
          <div class="st-filter-list">
            ${presets.map((p) => `
              <button type="button" class="st-filter-item ${ui.catPreset === p.id ? 'is-active' : ''}" data-st-cat-preset="${p.id}">
                <span class="st-filter-label">${esc(p.label)}</span>
                <span class="st-filter-count">${p.count}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="st-sidebar-divider"></div>

        <div class="st-sidebar-section">
          <div class="st-sidebar-title">Каналы</div>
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

        <div class="st-sidebar-divider"></div>

        <div class="st-sidebar-section">
          <div class="st-sidebar-title">Типы продуктов</div>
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
      </aside>
    `;

    const heroHtml = !hasActiveFilters && heroAsset ? `
      <section class="st-hero">
        <div class="st-hero-banner" style="background-image: linear-gradient(120deg, rgba(16,18,28,0.92) 0%, rgba(16,18,28,0.68) 55%, rgba(123,104,238,0.34) 100%), url('${esc(safeUrl(heroAsset.previewUrl) || fallbackPreviewSvg(heroAsset.title, '#7b68ee'))}')">
          <div class="st-hero-kicker">Подборка Студии Laconio · ${esc((currentCtx.currentServer && currentCtx.currentServer.shortName) || 'Paxmain')}</div>
          <h2 class="st-hero-title">${esc(heroAsset.title)}</h2>
          <p class="st-hero-desc">${esc(heroAsset.description || 'Готовые 3D-ассеты, спрайты, текстуры, рабочие заготовки кода и конфиги для серверов Laconio.')}</p>
          <div class="st-hero-actions">
            <button type="button" class="st-btn st-btn-primary" data-st-open-asset="${esc(heroAsset.id)}">Открыть ресурс</button>
            <button type="button" class="st-btn st-btn-outline" data-st-action="open-add-asset">${icon('plus', 14)} Добавить ресурс</button>
            ${configGenOn ? `<button type="button" class="st-btn st-btn-outline" data-st-action="toggle-catalog-cfggen">${icon('zap', 14)} Генератор конфигов</button>` : ''}
          </div>
          <div class="st-hero-meta">
            <span>Формат: ${esc(heroAsset.format || 'Bundle')}</span>
            <span>·</span>
            <span>Версия: v${esc(heroAsset.version || '1.0')}</span>
            <span>·</span>
            <span>Экспорт: ${esc(state.exportSettings.targetApp)}</span>
          </div>
        </div>
        <div class="st-hero-minis">
          ${miniAssets.map((m) => {
            const tm = findTypeMeta(m.type);
            const thumb = safeUrl(m.previewUrl) || fallbackPreviewSvg(m.title, tm.color);
            return `
              <button type="button" class="st-mini-card" data-st-open-asset="${esc(m.id)}">
                <img class="st-mini-thumb" src="${esc(thumb)}" alt="${esc(m.title)}" />
                <div class="st-mini-info">
                  <span class="st-mini-badge">${esc(tm.short)}</span>
                  <div class="st-mini-title">${esc(m.title)}</div>
                  <div class="st-mini-sub">${esc(findChannelMeta(m.channel).label)} · ${esc(m.format || 'Asset')}</div>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </section>
    ` : '';

    const channelsStripHtml = `
      <section class="st-section">
        <div class="st-section-head">
          <div>
            <h3 class="st-section-title">Каналы</h3>
            <p class="st-section-sub">Быстрая фильтрация по программам и пайплайну разработки</p>
          </div>
          ${configGenOn && hasActiveFilters ? `<button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-action="toggle-catalog-cfggen">${icon('zap', 14)} Генератор конфигов</button>` : ''}
        </div>
        <div class="st-channels-strip">
          ${channels.map((ch) => {
            const cnt = assets.filter((a) => a.channel === ch.id).length;
            return `
              <button type="button" class="st-channel-chip ${ui.catChannel === ch.id ? 'is-active' : ''}" data-st-cat-channel="${esc(ui.catChannel === ch.id ? 'all' : ch.id)}">
                <span class="st-channel-dot" style="background:${esc(ch.color)}"></span>
                <span class="st-channel-name">${esc(ch.label)}</span>
                <span class="st-channel-count">${cnt}</span>
              </button>
            `;
          }).join('')}
        </div>
      </section>
    `;

    const categoriesStripHtml = `
      <section class="st-section">
        <div class="st-section-head">
          <h3 class="st-section-title">Популярные категории</h3>
        </div>
        <div class="st-categories-strip">
          ${types.map((tp) => {
            const cnt = assets.filter((a) => a.type === tp.id).length;
            return `
              <button type="button" class="st-cat-tile ${ui.catType === tp.id ? 'is-active' : ''}" data-st-cat-type="${esc(ui.catType === tp.id ? 'all' : tp.id)}">
                <span class="st-cat-icon" style="color:${esc(tp.color)}">${icon(typeIconName(tp.id), 20)}</span>
                <span class="st-cat-name">${esc(tp.label)}</span>
                <span class="st-cat-count">${cnt} поз.</span>
              </button>
            `;
          }).join('')}
        </div>
      </section>
    `;

    const activeFilterChips = [];
    if (ui.catPreset !== 'all') {
      const p = presets.find((x) => x.id === ui.catPreset);
      activeFilterChips.push(`<span class="st-active-chip">Подборка: ${esc(p ? p.label : ui.catPreset)} <button type="button" data-st-cat-preset="all">×</button></span>`);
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
          <h3 class="st-empty-title">Ресурсы не найдены</h3>
          <p class="st-empty-desc">Попробуйте ослабить фильтры или добавьте собственный ресурс, модель или сниппет кода в каталог Студии.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
            <button type="button" class="st-btn st-btn-outline" data-st-action="reset-catalog-filters">Сбросить фильтры</button>
            <button type="button" class="st-btn st-btn-primary" data-st-action="open-add-asset">${icon('plus', 14)} Добавить ресурс</button>
          </div>
        </div>
      `;

    const batchBarHtml = batchOn && ui.selectedAssetIds.size > 0 ? `
      <div class="st-batch-bar">
        <div class="st-batch-info">
          <strong>Выбрано ассетов: ${ui.selectedAssetIds.size}</strong>
          <span>Цель: ${esc(state.exportSettings.targetApp)}</span>
        </div>
        <div class="st-batch-actions">
          <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-action="batch-select-all">Выбрать все (${filtered.length})</button>
          <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-action="batch-save">В библиотеку</button>
          <button type="button" class="st-btn st-btn-primary st-btn-sm" data-st-action="batch-export">${icon('download', 14)} Экспорт JSON-бандла</button>
          <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-action="batch-clear">Снять</button>
        </div>
      </div>
    ` : '';

    return `
      <div class="st-split">
        ${sidebarHtml}
        <div class="st-main">
          <div class="st-mobile-filter-bar">
            <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-action="toggle-mobile-sidebar">
              ${icon('sliders', 14)} Фильтры (${filtered.length})
            </button>
          </div>
          ${heroHtml}
          ${configGenOn && ui.showCatalogConfigGen ? renderConfigGeneratorWidget(true) : ''}
          ${channelsStripHtml}
          ${categoriesStripHtml}
          <section class="st-section">
            <div class="st-section-head">
              <div>
                <h3 class="st-section-title">Каталог ресурсов <span style="color:var(--text-muted);font-weight:500">(${filtered.length})</span></h3>
                ${isLabOn('code-inspector') ? '<p class="st-section-sub">Labs: Живой просмотрщик кода активен на карточках</p>' : ''}
              </div>
              <div class="st-section-actions">
                ${batchOn ? `<button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-action="batch-select-all">Выбрать видимые</button>` : ''}
                <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-action="open-add-asset">${icon('plus', 14)} Добавить ресурс</button>
              </div>
            </div>
            ${activeBarHtml}
            ${gridHtml}
          </section>
          ${batchBarHtml}
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Tab 2: Library (Fab «Моя библиотека» Reference)
     ------------------------------------------------------------------------ */
  function renderLibraryTab(state) {
    const savedAll = state.assets.filter((a) => a.saved);
    const onDiskCount = savedAll.filter((a) => a.onDisk).length;
    const types = getAssetTypes();
    const channels = getChannels();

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
              <span class="st-filter-label">Все ресурсы</span>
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
          <option value="newest" ${ui.libSort === 'newest' ? 'selected' : ''}>Сортировка: Сначала новое</option>
          <option value="title" ${ui.libSort === 'title' ? 'selected' : ''}>Сортировка: По названию</option>
          <option value="type" ${ui.libSort === 'type' ? 'selected' : ''}>Сортировка: По типу</option>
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
            ? 'Сохраняйте 3D-модели, текстуры, спрайты и рабочие заготовки кода из Каталога, чтобы быстро экспортировать их в проекты Laconio.'
            : 'Сбросьте фильтры библиотеки или переключитесь на «Все ресурсы».'}</p>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
            ${savedAll.length > 0 ? `<button type="button" class="st-btn st-btn-outline" data-st-action="reset-lib-filters">Сбросить фильтры</button>` : ''}
            <button type="button" class="st-btn st-btn-primary" data-st-tab="catalog">Перейти в каталог</button>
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
              <p class="st-section-sub">Сохранённые ассеты, готовые к экспорту в ${esc(state.exportSettings.targetApp)}</p>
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
     Tab 3: Tools (Hybrid Integrations + Embedded Workspace)
     ------------------------------------------------------------------------ */
  function renderToolsTab(state) {
    const q = ui.search.trim().toLowerCase();
    const tools = state.tools.filter((t) => {
      if (ui.toolFilter === 'embed' && t.mode !== 'embed') return false;
      if (ui.toolFilter === 'uri' && t.mode !== 'uri') return false;
      if (ui.toolFilter === 'ai' && !(t.mode === 'builtin-ai' || /ии|ai/i.test(String(t.category || '') + ' ' + String(t.name || '')))) return false;
      if (ui.toolFilter === 'external' && t.mode !== 'external') return false;
      if (q && !matchesSearch([t.name, t.category, t.description, t.url].join(' '), q)) return false;
      return true;
    });

    const activeEmbedTool = ui.activeEmbedToolId
      ? state.tools.find((t) => t.id === ui.activeEmbedToolId && t.mode === 'embed')
      : null;

    const filterButtons = [
      { id: 'all', label: 'Все' },
      { id: 'embed', label: 'Встроенные' },
      { id: 'uri', label: 'Десктоп / URI' },
      { id: 'ai', label: 'ИИ' }
    ];

    const workspaceHtml = activeEmbedTool ? (() => {
      const embedSrc = safeUrl(activeEmbedTool.embedUrl || activeEmbedTool.url);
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
              <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-action="refresh-embed" title="Обновить фрейм">${icon('refresh', 14)} Обновить</button>
              ${extUrl ? `<a class="st-btn st-btn-outline st-btn-sm" href="${esc(extUrl)}" target="_blank" rel="noopener noreferrer">${icon('external', 14)} В новой вкладке</a>` : ''}
              <button type="button" class="st-btn st-btn-ghost st-btn-icon st-btn-sm" data-st-action="close-embed" title="Закрыть workspace">${icon('close', 15)}</button>
            </div>
          </div>
          ${!ui.embedNoticeDismissed ? `
            <div class="st-workspace-notice">
              <span>Если внешний сайт блокирует встраивание (<code>X-Frame-Options</code> / <code>CSP</code>), используйте кнопку «В новой вкладке» справа.</span>
              <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-st-action="dismiss-embed-notice">Скрыть</button>
            </div>
          ` : ''}
          <iframe class="st-workspace-frame" src="${esc(frameUrl)}" title="${esc(activeEmbedTool.name)}" allow="clipboard-read; clipboard-write; fullscreen"></iframe>
        </section>
      `;
    })() : '';

    const modeBadgeLabel = (mode) => {
      if (mode === 'embed') return 'Встроенный';
      if (mode === 'builtin-ai') return 'Встроенный ИИ';
      if (mode === 'uri') return 'Десктоп / URI';
      return 'Веб-сервис';
    };

    const actionLabel = (mode) => {
      if (mode === 'embed') return 'Открыть внутри';
      if (mode === 'builtin-ai') return 'Открыть панель ИИ';
      if (mode === 'uri') return 'Запустить';
      return 'Открыть сайт';
    };

    const cardsHtml = tools.length ? `
      <div class="st-tools-grid">
        ${tools.map((tool) => {
          const isEmbedActive = activeEmbedTool && activeEmbedTool.id === tool.id;
          return `
            <article class="st-tool-card ${tool.connected ? 'is-connected' : ''} ${tool.pinned ? 'is-pinned' : ''} ${isEmbedActive ? 'is-active-embed' : ''}">
              <div class="st-tool-head">
                <div class="st-tool-icon" style="background:${esc(tool.accentColor || '#7b68ee')}22;color:${esc(tool.accentColor || '#7b68ee')}">
                  ${icon(tool.mode === 'builtin-ai' ? 'sparkles' : tool.mode === 'embed' ? 'layers' : tool.mode === 'uri' ? 'terminal' : 'external', 18)}
                </div>
                <div class="st-tool-titles">
                  <div class="st-tool-name">${esc(tool.name)}</div>
                  <div class="st-tool-cat">${esc(tool.category || 'Инструмент')}</div>
                </div>
                <span class="st-tool-mode-badge">${esc(modeBadgeLabel(tool.mode))}</span>
              </div>
              <p class="st-tool-desc">${esc(tool.description || '')}</p>
              <div class="st-tool-meta">
                <span>${esc(tool.url || (tool.mode === 'builtin-ai' ? 'Laconio Hub → Правая панель' : 'Локальная интеграция'))}</span>
              </div>
              <div class="st-tool-actions">
                <button type="button" class="st-btn st-btn-primary st-btn-sm" data-st-launch-tool="${esc(tool.id)}">
                  ${esc(isEmbedActive ? 'Активно в окне' : actionLabel(tool.mode))}
                </button>
                <div style="display:flex;gap:4px">
                  <button type="button" class="st-btn st-btn-ghost st-btn-icon st-btn-sm ${tool.pinned ? 'is-active' : ''}" data-st-pin-tool="${esc(tool.id)}" title="${tool.pinned ? 'Открепить из Quick Dock' : 'Закрепить в Quick Dock'}">
                    ${icon('pin', 14)}
                  </button>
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
        <p class="st-empty-desc">Подключите нужный веб-сервис, локальную панель или десктопную программу по URI.</p>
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
          ${workspaceHtml}
          ${cardsHtml}
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Tab 4: Prompts & AI Constructor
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
                  <label class="st-label">Прикрепить код из Студии</label>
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
     Tab 5: Live Knowledge Base Mirror + Studio Code Snippets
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
      const snippets = state.assets.filter((a) => (a.codeSnippet && String(a.codeSnippet).trim()) || a.type === 'code');
      const filteredSnips = snippets.filter((s) => !q || matchesSearch([s.title, s.description, s.format, (s.tags || []).join(' ')].join(' '), q));
      const activeSnip = snippets.find((s) => s.id === ui.selectedSnippetId) || filteredSnips[0] || snippets[0] || null;
      if (activeSnip) ui.selectedSnippetId = activeSnip.id;

      return `
        <div class="st-kb-layout">
          <aside class="st-kb-sidebar">
            ${modeSwitchHtml}
            <div class="st-kb-server-badge">${icon('code', 14)} Заготовки кода Студии (${snippets.length})</div>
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
     Tab 6: Labs (ClickUp Labs + Steam Labs Reference) & Config Generator
     ------------------------------------------------------------------------ */
  function renderConfigGeneratorWidget(inCatalog) {
    const output = generateServerConfigText();
    return `
      <section class="st-config-gen">
        <div class="st-config-gen-head">
          <div style="display:flex;align-items:center;gap:8px">
            <span class="st-lab-flask" style="background:#f59e0b22;color:#f59e0b;width:30px;height:30px">${icon('zap', 15)}</span>
            <div>
              <h3 class="st-section-title" style="margin:0">Генератор конфигов сервера (YAML / JSON)</h3>
              <p class="st-section-sub" style="margin:0">Эксперимент Labs 003 — быстрая сборка рецептов и предметов для Laconio</p>
            </div>
          </div>
          <div style="display:flex;gap:6px;align-items:center">
            <div class="st-seg-tabs">
              <button type="button" class="st-seg-tab ${ui.cfgFormat === 'yaml' ? 'is-active' : ''}" data-st-cfg-fmt="yaml">YAML</button>
              <button type="button" class="st-seg-tab ${ui.cfgFormat === 'json' ? 'is-active' : ''}" data-st-cfg-fmt="json">JSON</button>
            </div>
            ${inCatalog ? `<button type="button" class="st-btn st-btn-ghost st-btn-icon st-btn-sm" data-st-action="toggle-catalog-cfggen" title="Свернуть">${icon('close', 14)}</button>` : ''}
          </div>
        </div>
        <div class="st-config-gen-grid">
          <div class="st-config-gen-form">
            <div class="st-form-grid">
              <div class="st-field">
                <label class="st-label">Тип конфига</label>
                <select class="st-select" data-st-cfg-field="cfgPreset">
                  <option value="recipe" ${ui.cfgPreset === 'recipe' ? 'selected' : ''}>Рецепт крафта</option>
                  <option value="item" ${ui.cfgPreset === 'item' ? 'selected' : ''}>Кастомный предмет</option>
                  <option value="event" ${ui.cfgPreset === 'event' ? 'selected' : ''}>Конфиг ивента</option>
                  <option value="drop" ${ui.cfgPreset === 'drop' ? 'selected' : ''}>Таблица дропа</option>
                </select>
              </div>
              <div class="st-field">
                <label class="st-label">Редкость / Тир</label>
                <select class="st-select" data-st-cfg-field="cfgRarity">
                  <option value="common" ${ui.cfgRarity === 'common' ? 'selected' : ''}>Common (T1)</option>
                  <option value="rare" ${ui.cfgRarity === 'rare' ? 'selected' : ''}>Rare (T2)</option>
                  <option value="epic" ${ui.cfgRarity === 'epic' ? 'selected' : ''}>Epic (T3)</option>
                  <option value="legendary" ${ui.cfgRarity === 'legendary' ? 'selected' : ''}>Legendary</option>
                </select>
              </div>
              <div class="st-field">
                <label class="st-label">ID ключа</label>
                <input type="text" class="st-input" data-st-cfg-field="cfgId" value="${esc(ui.cfgId)}" />
              </div>
              <div class="st-field">
                <label class="st-label">Название</label>
                <input type="text" class="st-input" data-st-cfg-field="cfgName" value="${esc(ui.cfgName)}" />
              </div>
              <div class="st-field">
                <label class="st-label">Станция / Плагин</label>
                <input type="text" class="st-input" data-st-cfg-field="cfgStation" value="${esc(ui.cfgStation)}" />
              </div>
              <div class="st-field">
                <label class="st-label">Длительность / КД</label>
                <input type="text" class="st-input" data-st-cfg-field="cfgTime" value="${esc(ui.cfgTime)}" />
              </div>
              <div class="st-field is-full">
                <label class="st-label">Ингредиенты / Параметры (через запятую)</label>
                <input type="text" class="st-input" data-st-cfg-field="cfgIngredients" value="${esc(ui.cfgIngredients)}" />
              </div>
            </div>
            <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
              <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-action="copy-cfg-gen">${icon('copy', 14)} Копировать ${ui.cfgFormat.toUpperCase()}</button>
              <button type="button" class="st-btn st-btn-primary st-btn-sm" data-st-action="save-cfg-gen-asset">${icon('plus', 14)} Сохранить в Каталог</button>
            </div>
          </div>
          <div class="st-config-gen-output">
            <pre class="st-code-block" data-st-cfg-preview><code>${highlightCode(output)}</code></pre>
          </div>
        </div>
      </section>
    `;
  }

  function renderLabsTab(state) {
    const q = ui.search.trim().toLowerCase();
    const labs = state.labs.filter((l) => !q || matchesSearch([l.title, l.number, l.description, l.details, l.flagKey, l.tier].join(' '), q));

    const groups = [
      { tier: 'beta', title: 'Beta — стабильные эксперименты', badgeClass: 'is-beta', badgeText: 'BETA', items: labs.filter((l) => l.tier === 'beta') },
      { tier: 'alpha', title: 'Alpha — ранние прототипы', badgeClass: 'is-alpha', badgeText: 'ALPHA', items: labs.filter((l) => l.tier === 'alpha') },
      { tier: 'idea', title: 'Идеи команды', badgeClass: 'is-idea', badgeText: 'ИДЕЯ', items: labs.filter((l) => l.tier === 'idea') }
    ];

    const howTiles = [
      { ic: 'flask', title: 'Ранний доступ', desc: 'Тестируйте новые фичи Студии до официального релиза.' },
      { ic: 'zap', title: 'Мгновенный эффект', desc: 'Переключатели сразу активируют интерфейс без перезапуска.' },
      { ic: 'sliders', title: 'Безопасно и обратимо', desc: 'Любой эксперимент можно выключить в один клик.' },
      { ic: 'sparkles', title: 'Ваши идеи в Labs', desc: 'Добавляйте собственные гипотезы и фиче-флаги команды.' }
    ];

    const renderLabCard = (lab) => {
      const color = lab.flaskColor || '#7b68ee';
      const isCustom = lab.tier === 'idea' || parseInt(lab.number, 10) > 6;
      return `
        <article class="st-lab-card ${lab.enabled ? 'is-enabled' : ''}">
          <div class="st-lab-card-head">
            <span class="st-lab-num">${esc(lab.number || '000')}</span>
            <span class="st-lab-flask" style="background:${esc(color)}22;color:${esc(color)}">${icon('flask', 17)}</span>
            <div class="st-lab-titles">
              <div class="st-lab-title">${esc(lab.title)}</div>
              <div class="st-lab-meta">
                <span>${esc((lab.tier || 'beta').toUpperCase())}</span>
                <span>·</span>
                <span>Обновлено: ${esc(lab.updatedAt || 'Недавно')}</span>
              </div>
            </div>
            <button type="button" role="switch" aria-checked="${lab.enabled ? 'true' : 'false'}" class="st-toggle ${lab.enabled ? 'is-on' : ''}" data-st-toggle-lab="${esc(lab.id)}" title="${lab.enabled ? 'Выключить эксперимент' : 'Включить эксперимент'}"></button>
          </div>
          <p class="st-lab-desc">${esc(lab.description || '')}</p>
          ${lab.details ? `<div class="st-lab-details">${esc(lab.details)}</div>` : ''}
          <div class="st-lab-footer">
            <span class="st-lab-flag-pill">flag: ${esc(lab.flagKey || lab.id)}</span>
            ${isCustom ? `<button type="button" class="st-btn st-btn-ghost st-btn-icon st-btn-sm" data-st-delete-lab="${esc(lab.id)}" title="Удалить эксперимент">${icon('trash', 13)}</button>` : ''}
          </div>
        </article>
      `;
    };

    const enabledCount = state.labs.filter((l) => l.enabled).length;

    return `
      <div class="st-main">
        <div class="st-labs-wrap">
          <section class="st-labs-hero">
            <div class="st-labs-hero-top">
              <div>
                <div class="st-labs-kicker">${icon('flask', 14)} Laconio Labs · Активно ${enabledCount} из ${state.labs.length}</div>
                <h2 class="st-labs-title">Попробуй завтрашний Laconio сегодня</h2>
                <p class="st-labs-sub">Включайте экспериментальные модули Студии, проверяйте новые рабочие процессы и предлагайте собственные идеи для команды.</p>
              </div>
              <button type="button" class="st-btn st-btn-primary" data-st-action="open-add-lab">
                ${icon('plus', 15)} Добавить идею / эксперимент
              </button>
            </div>
            <div class="st-labs-how-grid">
              ${howTiles.map((ht) => `
                <div class="st-labs-how-tile">
                  <div class="st-labs-how-icon">${icon(ht.ic, 16)}</div>
                  <div class="st-labs-how-title">${esc(ht.title)}</div>
                  <div class="st-labs-how-desc">${esc(ht.desc)}</div>
                </div>
              `).join('')}
            </div>
          </section>

          ${isLabOn('config-gen') ? renderConfigGeneratorWidget(false) : ''}

          ${groups.map((grp) => {
            if (grp.tier === 'idea' && grp.items.length === 0) {
              return `
                <section class="st-labs-section">
                  <div class="st-labs-section-head">
                    <span class="st-labs-tier-badge ${grp.badgeClass}">${grp.badgeText}</span>
                    <h3 class="st-labs-section-title">${esc(grp.title)}</h3>
                    <span class="st-labs-section-count">0</span>
                  </div>
                  <div class="st-empty" style="padding:26px">
                    <p class="st-empty-desc" style="margin:0 0 12px">Пока нет пользовательских идей. Добавьте свой эксперимент с описанием и флагом.</p>
                    <button type="button" class="st-btn st-btn-outline st-btn-sm" data-st-action="open-add-lab">${icon('plus', 14)} Предложить эксперимент</button>
                  </div>
                </section>
              `;
            }
            if (grp.items.length === 0) return '';
            return `
              <section class="st-labs-section">
                <div class="st-labs-section-head">
                  <span class="st-labs-tier-badge ${grp.badgeClass}">${grp.badgeText}</span>
                  <h3 class="st-labs-section-title">${esc(grp.title)}</h3>
                  <span class="st-labs-section-count">${grp.items.length}</span>
                </div>
                <div class="st-labs-grid">
                  ${grp.items.map(renderLabCard).join('')}
                </div>
              </section>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Floating Quick Dock (`quick-dock` Lab)
     ------------------------------------------------------------------------ */
  function renderQuickDock(state) {
    if (!isLabOn('quick-dock')) return '';
    const pinned = state.tools.filter((t) => t.pinned);
    const list = pinned.length ? pinned : state.tools.slice(0, 4);
    if (!list.length) return '';

    return `
      <div class="st-quick-dock" role="toolbar" aria-label="Быстрый док программ">
        <span class="st-dock-label">${icon('zap', 13)} Док</span>
        <span class="st-dock-divider"></span>
        ${list.map((tool) => `
          <button type="button" class="st-dock-item" data-st-launch-tool="${esc(tool.id)}" title="${esc(tool.name)}">
            <span class="st-filter-dot" style="background:${esc(tool.accentColor || '#7b68ee')}"></span>
            <span>${esc(tool.name)}</span>
          </button>
        `).join('')}
        <span class="st-dock-divider"></span>
        <button type="button" class="st-dock-item" data-st-tab="labs" title="Настройки Labs">
          ${icon('flask', 13)}
        </button>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Modals
     ------------------------------------------------------------------------ */
  function renderModal(state) {
    if (!ui.modal) return '';
    const m = ui.modal;

    if (m.type === 'asset-detail') {
      const asset = state.assets.find((a) => a.id === m.id);
      if (!asset) return '';
      const tm = findTypeMeta(asset.type);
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
                  <div class="st-detail-meta-row"><span>Тип продукта</span><strong>${esc(tm.label)}</strong></div>
                  <div class="st-detail-meta-row"><span>Канал</span><strong>${esc(cm.label)}</strong></div>
                  <div class="st-detail-meta-row"><span>Формат</span><strong>${esc(asset.format || '—')}</strong></div>
                  <div class="st-detail-meta-row"><span>Стиль</span><strong>${esc(asset.style || '—')}</strong></div>
                  <div class="st-detail-meta-row"><span>Версия</span><strong>v${esc(asset.version || '1.0')}</strong></div>
                  <div class="st-detail-meta-row"><span>Автор</span><strong>${esc(asset.author || 'Laconio Team')}</strong></div>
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

    if (m.type === 'asset-form') {
      const existing = m.id ? state.assets.find((a) => a.id === m.id) : null;
      const types = getAssetTypes();
      const channels = getChannels();
      const previewUrl = m.draftPreview !== undefined ? m.draftPreview : (existing ? existing.previewUrl : '');
      return `
        <div class="st-modal-backdrop" data-st-close-backdrop>
          <div class="st-modal st-modal-lg" role="dialog" aria-modal="true">
            <div class="st-modal-head">
              <h3 class="st-modal-title">${existing ? 'Редактировать ресурс' : 'Добавить ресурс в Студию'}</h3>
              <button type="button" class="st-modal-close" data-st-action="close-modal">${icon('close', 18)}</button>
            </div>
            <form data-st-form="asset">
              <input type="hidden" name="id" value="${esc(existing ? existing.id : '')}" />
              <div class="st-modal-body">
                <div class="st-form-grid">
                  <div class="st-field is-full">
                    <label class="st-label">Название ресурса *</label>
                    <input type="text" class="st-input" name="title" required value="${esc(existing ? existing.title : '')}" placeholder="Например: Обсидиановый тотем цитадели" />
                  </div>
                  <div class="st-field">
                    <label class="st-label">Тип продукта</label>
                    <select class="st-select" name="type">
                      ${types.map((t) => `<option value="${esc(t.id)}" ${existing && existing.type === t.id ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="st-field">
                    <label class="st-label">Канал / Программа</label>
                    <select class="st-select" name="channel">
                      ${channels.map((c) => `<option value="${esc(c.id)}" ${existing && existing.channel === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="st-field">
                    <label class="st-label">Формат</label>
                    <input type="text" class="st-input" name="format" value="${esc(existing ? existing.format : 'GLB / YAML')}" placeholder="FBX, PNG, YAML, JS..." />
                  </div>
                  <div class="st-field">
                    <label class="st-label">Стиль</label>
                    <input type="text" class="st-input" name="style" value="${esc(existing ? existing.style : 'Стилизованный')}" placeholder="Стилизованный, PBR, Pixel..." />
                  </div>
                  <div class="st-field">
                    <label class="st-label">Версия</label>
                    <input type="text" class="st-input" name="version" value="${esc(existing ? existing.version : '1.0.0')}" />
                  </div>
                  <div class="st-field">
                    <label class="st-label">Автор</label>
                    <input type="text" class="st-input" name="author" value="${esc(existing ? existing.author : ((currentCtx.currentUser && currentCtx.currentUser.name) || 'Laconio Team'))}" />
                  </div>
                  <div class="st-field">
                    <label class="st-label">Коллекция</label>
                    <input type="text" class="st-input" name="collection" value="${esc(existing ? existing.collection : 'Paxmain Core')}" />
                  </div>
                  <div class="st-field">
                    <label class="st-label">Теги (через запятую)</label>
                    <input type="text" class="st-input" name="tags" value="${esc(existing ? (existing.tags || []).join(', ') : '')}" placeholder="paxmain, craft, 3d" />
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Превью-изображение (автосжатие &lt;640px)</label>
                    <div class="st-upload-box">
                      ${previewUrl ? `<img class="st-upload-preview" src="${esc(previewUrl)}" alt="Превью" />` : `<div class="st-upload-preview" style="display:flex;align-items:center;justify-content:center;color:var(--text-muted)">${icon('image', 22)}</div>`}
                      <div style="display:flex;flex-direction:column;gap:6px;flex:1">
                        <input type="file" accept="image/*" data-st-upload-preview />
                        <input type="text" class="st-input" name="previewUrl" value="${esc(previewUrl)}" placeholder="Или вставьте URL / data:image..." />
                      </div>
                    </div>
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Внешняя ссылка (необязательно)</label>
                    <input type="url" class="st-input" name="externalUrl" value="${esc(existing ? existing.externalUrl : '')}" placeholder="https://..." />
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Описание</label>
                    <textarea class="st-textarea" name="description" rows="3" placeholder="Краткое описание ресурса и назначения...">${esc(existing ? existing.description : '')}</textarea>
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Исходный код / YAML / JSON заготовка (необязательно)</label>
                    <textarea class="st-textarea" name="codeSnippet" rows="5" style="font-family:var(--font-mono)" placeholder="# Вставьте конфиг или фрагмент кода...">${esc(existing ? existing.codeSnippet : '')}</textarea>
                  </div>
                  <div class="st-field is-full" style="display:flex;gap:18px;flex-wrap:wrap">
                    <label class="st-checkbox-row"><input type="checkbox" name="saved" ${!existing || existing.saved ? 'checked' : ''} /> Сохранить в «Мою библиотеку»</label>
                    <label class="st-checkbox-row"><input type="checkbox" name="onDisk" ${existing && existing.onDisk ? 'checked' : ''} /> Отметить как «На диске»</label>
                    <label class="st-checkbox-row"><input type="checkbox" name="featured" ${existing && existing.featured ? 'checked' : ''} /> Показать в подборке</label>
                  </div>
                </div>
              </div>
              <div class="st-modal-footer">
                <button type="button" class="st-btn st-btn-ghost" data-st-action="close-modal">Отмена</button>
                <button type="submit" class="st-btn st-btn-primary">${existing ? 'Сохранить изменения' : 'Добавить ресурс'}</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    if (m.type === 'tool-form') {
      const existing = m.id ? state.tools.find((t) => t.id === m.id) : null;
      return `
        <div class="st-modal-backdrop" data-st-close-backdrop>
          <div class="st-modal" role="dialog" aria-modal="true">
            <div class="st-modal-head">
              <h3 class="st-modal-title">${existing ? 'Настроить программу' : 'Подключить программу или сервис'}</h3>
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
                      <option value="embed" ${existing && existing.mode === 'embed' ? 'selected' : ''}>Встроенный Workspace (iframe)</option>
                      <option value="external" ${!existing || existing.mode === 'external' ? 'selected' : ''}>Внешний сайт (новая вкладка)</option>
                      <option value="uri" ${existing && existing.mode === 'uri' ? 'selected' : ''}>Десктопный URI (vscode://, blender://)</option>
                      <option value="builtin-ai" ${existing && existing.mode === 'builtin-ai' ? 'selected' : ''}>Встроенный ИИ-Агент Laconio</option>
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
                    <label class="st-label">Embed URL (для iframe, если отличается)</label>
                    <input type="text" class="st-input" name="embedUrl" value="${esc(existing ? existing.embedUrl : '')}" placeholder="https://www.figma.com/embed?..." />
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Описание</label>
                    <textarea class="st-textarea" name="description" rows="2">${esc(existing ? existing.description : '')}</textarea>
                  </div>
                  <div class="st-field is-full" style="display:flex;gap:16px">
                    <label class="st-checkbox-row"><input type="checkbox" name="connected" ${!existing || existing.connected ? 'checked' : ''} /> Подключено</label>
                    <label class="st-checkbox-row"><input type="checkbox" name="pinned" ${existing && existing.pinned ? 'checked' : ''} /> Закрепить в Quick Dock</label>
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

    if (m.type === 'lab-form') {
      return `
        <div class="st-modal-backdrop" data-st-close-backdrop>
          <div class="st-modal" role="dialog" aria-modal="true">
            <div class="st-modal-head">
              <h3 class="st-modal-title">Добавить идею / эксперимент Labs</h3>
              <button type="button" class="st-modal-close" data-st-action="close-modal">${icon('close', 18)}</button>
            </div>
            <form data-st-form="lab">
              <div class="st-modal-body">
                <div class="st-form-grid">
                  <div class="st-field is-full">
                    <label class="st-label">Название эксперимента *</label>
                    <input type="text" class="st-input" name="title" required placeholder="Например: Авто-генератор лут-таблиц" />
                  </div>
                  <div class="st-field">
                    <label class="st-label">Этап</label>
                    <select class="st-select" name="tier">
                      <option value="idea" selected>Идея</option>
                      <option value="alpha">Alpha</option>
                      <option value="beta">Beta</option>
                    </select>
                  </div>
                  <div class="st-field">
                    <label class="st-label">Цвет колбы</label>
                    <input type="color" class="st-input" name="flaskColor" value="#22c55e" style="height:36px;padding:4px" />
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Ключ флага (латиница, без пробелов)</label>
                    <input type="text" class="st-input" name="flagKey" placeholder="auto-loot-gen (оставьте пустым для авто)" />
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Описание *</label>
                    <textarea class="st-textarea" name="description" rows="3" required placeholder="Что меняет этот эксперимент и какую пользу даёт команде?"></textarea>
                  </div>
                  <div class="st-field is-full">
                    <label class="st-label">Технические заметки (необязательно)</label>
                    <input type="text" class="st-input" name="details" placeholder="Модули, зависимости или план релиза..." />
                  </div>
                </div>
              </div>
              <div class="st-modal-footer">
                <button type="button" class="st-btn st-btn-ghost" data-st-action="close-modal">Отмена</button>
                <button type="submit" class="st-btn st-btn-primary">Создать эксперимент</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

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
                      <p style="margin:0 0 12px;font-size:13px;color:var(--text-secondary)">Экспортируйте все пользовательские ресурсы, подключённые программы, промпты и флаги Labs в один JSON-файл или восстановите из бэкапа.</p>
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
                      <p style="margin:0 0 10px;font-size:13px;color:var(--text-secondary)">Вернёт стартовый каталог Laconio, 8 программ, шаблоны промптов и 6 экспериментов Labs.</p>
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

  function renderAll() {
    if (!rootContainer) return;
    const state = getStateSafe();
    const rootHtml = `
      <div class="st-root" data-st-active-tab="${esc(ui.activeTab)}">
        ${renderTopbar(state)}
        <div class="st-body" data-st-body>
          ${renderActiveTabBody(state)}
        </div>
        ${renderQuickDock(state)}
        ${renderModal(state)}
      </div>
    `;
    rootContainer.innerHTML = rootHtml;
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
      `Помоги по ресурсу из Студии Laconio: «${asset.title}» (${findTypeMeta(asset.type).label}, ${findChannelMeta(asset.channel).label}, формат ${asset.format || '—'}).`,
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

  function launchTool(toolId) {
    const state = getStateSafe();
    const tool = state.tools.find((t) => t.id === toolId);
    if (!tool) return;

    if (tool.mode === 'builtin-ai') {
      if (currentCtx && typeof currentCtx.openRightAiPanel === 'function') {
        currentCtx.openRightAiPanel('', false);
        notify(`Открыт ${tool.name} в правой панели`, 'success');
      } else {
        notify('Правая панель ИИ-Агента не подключена', 'warning');
      }
      return;
    }

    if (tool.mode === 'embed') {
      ui.activeTab = 'tools';
      ui.activeEmbedToolId = tool.id;
      ui.embedNoticeDismissed = false;
      renderAll();
      notify(`Открыт встроенный workspace: ${tool.name}`, 'info');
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

  /* ------------------------------------------------------------------------
     Event Delegation Handlers
     ------------------------------------------------------------------------ */
  function handleClick(e) {
    const target = e.target;
    if (!target) return;

    // Close modal when clicking backdrop directly
    if (target.hasAttribute('data-st-close-backdrop')) {
      ui.modal = null;
      renderAll();
      return;
    }

    // Stop propagation zone inside clickable cards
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
      const act = actionBtn.getAttribute('data-st-action');
      handleNamedAction(act);
      return;
    }

    // Catalog filters
    const catPreset = target.closest('[data-st-cat-preset]');
    if (catPreset) {
      ui.catPreset = catPreset.getAttribute('data-st-cat-preset');
      ui.mobileSidebarOpen = false;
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
        ui.selectedAssetIds.delete(id);
        ui.modal = null;
        notify('Ресурс удалён из Студии', 'info');
        renderAll();
      }
      return;
    }

    // Tools actions
    const toolFilterBtn = target.closest('[data-st-tool-filter]');
    if (toolFilterBtn) {
      ui.toolFilter = toolFilterBtn.getAttribute('data-st-tool-filter');
      renderAll();
      return;
    }
    const launchToolBtn = target.closest('[data-st-launch-tool]');
    if (launchToolBtn) {
      launchTool(launchToolBtn.getAttribute('data-st-launch-tool'));
      return;
    }
    const pinToolBtn = target.closest('[data-st-pin-tool]');
    if (pinToolBtn) {
      const id = pinToolBtn.getAttribute('data-st-pin-tool');
      const api = getDataApi();
      const tool = getStateSafe().tools.find((t) => t.id === id);
      if (api && tool && typeof api.upsertTool === 'function') {
        api.upsertTool(Object.assign({}, tool, { pinned: !tool.pinned }));
        notify(!tool.pinned ? `«${tool.name}» закреплён в Quick Dock` : `«${tool.name}» откреплён`, 'info');
        renderAll();
      }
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

    // Labs
    const toggleLabBtn = target.closest('[data-st-toggle-lab]');
    if (toggleLabBtn) {
      const id = toggleLabBtn.getAttribute('data-st-toggle-lab');
      const api = getDataApi();
      if (api && typeof api.toggleLab === 'function') {
        const updated = api.toggleLab(id);
        const isNowOn = typeof updated === 'boolean' ? updated : !!(updated && updated.enabled);
        const title = (updated && updated.title) || (getStateSafe().labs.find((l) => l.id === id) || {}).title || 'Эксперимент';
        notify(`${title}: ${isNowOn ? 'включён' : 'выключен'}`, 'success');
        renderAll();
      }
      return;
    }
    const deleteLabBtn = target.closest('[data-st-delete-lab]');
    if (deleteLabBtn) {
      const id = deleteLabBtn.getAttribute('data-st-delete-lab');
      const api = getDataApi();
      if (api && typeof api.deleteLabExperiment === 'function') {
        api.deleteLabExperiment(id);
        if (typeof api.applyLabsFlags === 'function') api.applyLabsFlags();
        notify('Эксперимент удалён', 'info');
        renderAll();
      }
      return;
    }
    const cfgFmtBtn = target.closest('[data-st-cfg-fmt]');
    if (cfgFmtBtn) {
      ui.cfgFormat = cfgFmtBtn.getAttribute('data-st-cfg-fmt');
      renderAll();
      return;
    }

    // Export modal tab
    const exportTabBtn = target.closest('[data-st-export-tab]');
    if (exportTabBtn) {
      ui.exportTab = exportTabBtn.getAttribute('data-st-export-tab');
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

  function handleNamedAction(act) {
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
        else if (ui.activeTab === 'labs') ui.modal = { type: 'lab-form' };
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
        ui.modal = { type: 'lab-form' };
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
        renderAll();
        break;
      case 'reset-catalog-filters':
        ui.catPreset = 'all';
        ui.catChannel = 'all';
        ui.catType = 'all';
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
      case 'toggle-mobile-sidebar':
        ui.mobileSidebarOpen = !ui.mobileSidebarOpen;
        renderAll();
        break;
      case 'toggle-catalog-cfggen':
        ui.showCatalogConfigGen = !ui.showCatalogConfigGen;
        renderAll();
        break;
      case 'batch-select-all': {
        const visible = filterCatalogAssets(state.assets);
        visible.forEach((a) => ui.selectedAssetIds.add(a.id));
        renderAll();
        break;
      }
      case 'batch-clear':
        ui.selectedAssetIds.clear();
        renderAll();
        break;
      case 'batch-save':
        if (api && typeof api.upsertAsset === 'function') {
          let count = 0;
          state.assets.forEach((a) => {
            if (ui.selectedAssetIds.has(a.id) && !a.saved) {
              api.upsertAsset(Object.assign({}, a, { saved: true }));
              count++;
            }
          });
          notify(`Сохранено в библиотеку: ${count} ресурсов`, 'success');
          renderAll();
        }
        break;
      case 'batch-export': {
        const picked = state.assets.filter((a) => ui.selectedAssetIds.has(a.id));
        if (!picked.length) return;
        downloadJsonFile(`laconio-studio-bundle-${picked.length}.json`, {
          exportedAt: new Date().toISOString(),
          targetApp: state.exportSettings.targetApp,
          count: picked.length,
          assets: picked
        });
        notify(`Экспортирован пакет из ${picked.length} ассетов`, 'success');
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
      case 'copy-cfg-gen':
        copyToClipboard(generateServerConfigText(), `Конфиг (${ui.cfgFormat.toUpperCase()}) скопирован`);
        break;
      case 'save-cfg-gen-asset':
        if (api && typeof api.upsertAsset === 'function') {
          const code = generateServerConfigText();
          api.upsertAsset({
            title: ui.cfgName || 'Сгенерированный конфиг',
            type: 'code',
            channel: 'minecraft',
            format: ui.cfgFormat.toUpperCase(),
            style: 'Config',
            version: '1.0.0',
            author: (currentCtx.currentUser && currentCtx.currentUser.name) || 'Laconio Labs',
            collection: 'Labs Configs',
            tags: ['labs', ui.cfgPreset, ui.cfgFormat],
            description: `Сгенерировано в Labs Config Generator (${ui.cfgStation})`,
            codeSnippet: code,
            saved: true,
            onDisk: false,
            featured: false,
            badge: 'Labs Config'
          });
          notify('Конфиг сохранён как ресурс в Каталог и Библиотеку', 'success');
          renderAll();
        }
        break;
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
          ui.selectedAssetIds.clear();
          ui.modal = null;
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

    // Prompt variable live update (in-place preview update, preserves focus)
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

    // Labs Config Generator live update (in-place preview update, preserves focus)
    if (target.hasAttribute('data-st-cfg-field')) {
      const field = target.getAttribute('data-st-cfg-field');
      ui[field] = target.value;
      const pre = rootContainer && rootContainer.querySelector('[data-st-cfg-preview] code');
      if (pre) pre.innerHTML = highlightCode(generateServerConfigText());
      return;
    }
  }

  function handleChange(e) {
    const target = e.target;
    if (!target) return;

    // Batch export checkbox
    if (target.hasAttribute('data-st-batch-check')) {
      const id = target.getAttribute('data-st-batch-check');
      if (target.checked) ui.selectedAssetIds.add(id);
      else ui.selectedAssetIds.delete(id);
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

    // Config generator selects
    if (target.hasAttribute('data-st-cfg-field')) {
      const field = target.getAttribute('data-st-cfg-field');
      ui[field] = target.value;
      const pre = rootContainer && rootContainer.querySelector('[data-st-cfg-preview] code');
      if (pre) pre.innerHTML = highlightCode(generateServerConfigText());
      return;
    }

    // Export target dropdown change (switch between path & socket port input)
    if (target.hasAttribute('data-st-export-target-select')) {
      const api = getDataApi();
      if (api && typeof api.updateExportSettings === 'function') {
        api.updateExportSettings({ targetApp: target.value });
        renderAll();
      }
      return;
    }

    // Image preview file upload using compressImageFile()
    if (target.hasAttribute('data-st-upload-preview')) {
      const file = target.files && target.files[0];
      if (!file) return;
      const api = getDataApi();
      const applyDataUrl = (dataUrl) => {
        if (ui.modal && ui.modal.type === 'asset-form') {
          ui.modal.draftPreview = dataUrl;
        }
        const form = target.closest('form');
        if (form) {
          const urlInput = form.querySelector('input[name="previewUrl"]');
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
        notify('Превью сжато и загружено', 'success');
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

    if (kind === 'asset' && api && typeof api.upsertAsset === 'function') {
      const id = String(fd.get('id') || '').trim();
      const title = String(fd.get('title') || '').trim();
      if (!title) return;
      const tags = String(fd.get('tags') || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      api.upsertAsset({
        id: id || undefined,
        title,
        type: String(fd.get('type') || '3d'),
        channel: String(fd.get('channel') || 'blender'),
        format: String(fd.get('format') || 'Asset').trim(),
        style: String(fd.get('style') || 'Стилизованный').trim(),
        version: String(fd.get('version') || '1.0.0').trim(),
        author: String(fd.get('author') || 'Laconio Team').trim(),
        collection: String(fd.get('collection') || 'Общая').trim(),
        tags,
        previewUrl: String(fd.get('previewUrl') || '').trim(),
        externalUrl: String(fd.get('externalUrl') || '').trim(),
        description: String(fd.get('description') || '').trim(),
        codeSnippet: String(fd.get('codeSnippet') || ''),
        saved: fd.get('saved') === 'on',
        onDisk: fd.get('onDisk') === 'on',
        featured: fd.get('featured') === 'on'
      });
      ui.modal = null;
      notify(id ? 'Ресурс обновлён' : 'Ресурс добавлен в каталог', 'success');
      renderAll();
      return;
    }

    if (kind === 'tool' && api && typeof api.upsertTool === 'function') {
      const id = String(fd.get('id') || '').trim();
      const name = String(fd.get('name') || '').trim();
      if (!name) return;
      api.upsertTool({
        id: id || undefined,
        name,
        category: String(fd.get('category') || 'Инструмент').trim(),
        mode: String(fd.get('mode') || 'external'),
        accentColor: String(fd.get('accentColor') || '#7b68ee'),
        url: String(fd.get('url') || '').trim(),
        embedUrl: String(fd.get('embedUrl') || '').trim(),
        description: String(fd.get('description') || '').trim(),
        connected: fd.get('connected') === 'on',
        pinned: fd.get('pinned') === 'on'
      });
      ui.modal = null;
      notify(id ? 'Настройки программы обновлены' : `Программа «${name}» подключена`, 'success');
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

    if (kind === 'lab' && api && typeof api.addLabExperiment === 'function') {
      const title = String(fd.get('title') || '').trim();
      const description = String(fd.get('description') || '').trim();
      if (!title || !description) return;
      const rawFlag = String(fd.get('flagKey') || '').trim().toLowerCase().replace(/[^a-z0-9-_]+/g, '-');
      api.addLabExperiment({
        title,
        tier: String(fd.get('tier') || 'idea'),
        flaskColor: String(fd.get('flaskColor') || '#22c55e'),
        flagKey: rawFlag || `idea-${Date.now().toString(36)}`,
        description,
        details: String(fd.get('details') || '').trim(),
        enabled: false
      });
      if (typeof api.applyLabsFlags === 'function') api.applyLabsFlags();
      ui.modal = null;
      notify(`Идея «${title}» добавлена в Labs`, 'success');
      renderAll();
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

  function handleDocKeydown(e) {
    if (e.key === 'Escape') {
      if (ui.modal) {
        ui.modal = null;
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

  function handleLabsExternalUpdate() {
    if (rootContainer) renderAll();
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
    bindListener(document, 'keydown', handleDocKeydown);
    bindListener(document, 'click', handleDocClick);
    bindListener(window, 'laconio:studio-labs-updated', handleLabsExternalUpdate);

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
