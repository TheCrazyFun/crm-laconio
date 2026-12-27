/* ==========================================================================
   Hub Laconio — Antigravity AI Full-Screen & Split-Screen Workspace
   + Embedded In-App Tool Viewer Modal/Pane (Figma, Blockbench, Web Tools)
   Exposes global API: window.LaconioAISplit
   Dispatches CustomEvent: 'laconio:ai-split-change' on window
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    lastMode: 'laconio_ai_split_last_mode_v1',
    splitWidthVw: 'laconio_ai_split_width_vw_v1',
    aiViewMode: 'laconio_ai_split_ai_view_v1',
    customAIUrl: 'laconio_ai_split_custom_url_v1',
    fallbackHistory: 'laconio_ai_split_fallback_history_v1',
  };

  const VALID_OPEN_MODES = ['fullscreen', 'split-left', 'split-right'];
  const VALID_MODES = ['closed', 'fullscreen', 'split-left', 'split-right'];
  const MIN_SPLIT_VW = 26;
  const MAX_SPLIT_VW = 72;
  const DEFAULT_SPLIT_VW = 44;

  const DEFAULT_EMBED_NOTE =
    'Если внешний сервис (например, Figma) ограничивает встраивание через X-Frame-Options / CSP, вы можете войти внутри окна (если разрешено) или открыть инструмент в новой вкладке.';

  // --------------------------------------------------------------------------
  // Safe Storage & URL Helpers
  // --------------------------------------------------------------------------

  function lsGet(key, fallback) {
    try {
      const val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function lsSet(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch (_) {
      // Ignore storage quota or private mode errors
    }
  }

  function safeHttpUrl(raw) {
    const str = String(raw || '').trim();
    if (!str) return '';
    try {
      const parsed = new URL(str, window.location.origin);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
      return '';
    } catch (_) {
      return '';
    }
  }

  function extractHostLabel(url) {
    if (!url) return '';
    try {
      const u = new URL(url);
      return u.host + (u.pathname && u.pathname !== '/' ? u.pathname : '');
    } catch (_) {
      return url;
    }
  }

  function clampSplitVw(vw) {
    const num = Number(vw);
    if (!Number.isFinite(num)) return DEFAULT_SPLIT_VW;
    return Math.min(MAX_SPLIT_VW, Math.max(MIN_SPLIT_VW, Math.round(num * 10) / 10));
  }

  function normalizeOpenMode(mode, fallback) {
    if (VALID_OPEN_MODES.includes(mode)) return mode;
    if (VALID_OPEN_MODES.includes(fallback)) return fallback;
    return 'split-right';
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadFallbackHistory() {
    try {
      const raw = lsGet(STORAGE_KEYS.fallbackHistory, '');
      const parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed) && parsed.length) return parsed.slice(-30);
    } catch (_) {
      // ignore
    }
    return [
      {
        role: 'assistant',
        text: 'Antigravity AI готов к работе в расширенном режиме. Задайте задачу по серверу, плагинам, Базе знаний или переключитесь на Веб / Локальный URL выше.',
        time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
      },
    ];
  }

  function saveFallbackHistory(list) {
    try {
      lsSet(STORAGE_KEYS.fallbackHistory, JSON.stringify((list || []).slice(-30)));
    } catch (_) {
      // ignore
    }
  }

  // --------------------------------------------------------------------------
  // Internal State
  // --------------------------------------------------------------------------

  const savedLastMode = normalizeOpenMode(lsGet(STORAGE_KEYS.lastMode, 'split-right'), 'split-right');
  const savedSplitVw = clampSplitVw(lsGet(STORAGE_KEYS.splitWidthVw, DEFAULT_SPLIT_VW));
  const savedAiView = lsGet(STORAGE_KEYS.aiViewMode, 'native') === 'url' ? 'url' : 'native';
  const savedCustomUrl = safeHttpUrl(lsGet(STORAGE_KEYS.customAIUrl, ''));

  const state = {
    open: false,
    mode: 'closed', // 'closed' | 'fullscreen' | 'split-left' | 'split-right'
    lastMode: savedLastMode,
    splitWidthVw: savedSplitVw,
    toolId: 'antigravity',
    title: 'Antigravity AI',
    url: '',
    isAI: true,
    aiViewMode: savedAiView, // 'native' | 'url'
    customAIUrl: savedCustomUrl,
    embedNote: '',
    accentColor: '#7b68ee',
    infoDismissedForKey: '',
    frameNonce: 0,
    lastLoadedFrameUrl: '',
    fallbackHistory: loadFallbackHistory(),
  };

  // DOM References
  const dom = {
    mounted: false,
    launcher: null,
    workspace: null,
    splitter: null,
    dragShield: null,
    accentBar: null,
    titleIcon: null,
    title: null,
    modePill: null,
    subtitle: null,
    modeBtns: {},
    reloadBtn: null,
    extLinkBtn: null,
    closeBtn: null,
    aiBar: null,
    aiTabNative: null,
    aiTabUrl: null,
    aiUrlForm: null,
    aiUrlInput: null,
    aiUrlResetBtn: null,
    aiStatusPill: null,
    aiStatusDot: null,
    aiStatusLabel: null,
    infoBar: null,
    infoText: null,
    infoExtBtn: null,
    infoDismissBtn: null,
    nativeHost: null,
    fallbackAI: null,
    fallbackFeed: null,
    fallbackForm: null,
    fallbackInput: null,
    iframeWrap: null,
    iframeLoading: null,
    iframe: null,
    emptyUrlBox: null,
    // Reparenting anchor for existing #right-tab-agent
    agentOriginParent: null,
    agentOriginNextSibling: null,
    dockedPlaceholder: null,
    agentHosted: false,
    drawerExpandBtn: null,
  };

  // --------------------------------------------------------------------------
  // SVG Icons
  // --------------------------------------------------------------------------

  const ICONS = {
    splitLeft:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"></rect><line x1="11" y1="4" x2="11" y2="20"></line><rect x="5" y="6" width="4" height="12" rx="1" fill="currentColor" stroke="none" opacity="0.35"></rect></svg>',
    splitRight:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"></rect><line x1="13" y1="4" x2="13" y2="20"></line><rect x="15" y="6" width="4" height="12" rx="1" fill="currentColor" stroke="none" opacity="0.35"></rect></svg>',
    fullscreen:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>',
    reload:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>',
    external:
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>',
    close:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>',
    info:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>',
    globe:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>',
    layers:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>',
  };

  // --------------------------------------------------------------------------
  // Native #right-tab-agent Hosting & Clean Restoration
  // --------------------------------------------------------------------------

  function hostNativeAgentPane() {
    if (dom.agentHosted) return true;
    const agentPane = document.getElementById('right-tab-agent');
    if (!agentPane || !dom.nativeHost) return false;

    const parent = agentPane.parentNode;
    if (!parent) return false;

    dom.agentOriginParent = parent;
    dom.agentOriginNextSibling = agentPane.nextSibling;

    // Create a clean placeholder in #right-panel so Team Chat remains usable
    // and the AI tab explains where Antigravity AI currently lives
    if (!dom.dockedPlaceholder) {
      const ph = document.createElement('div');
      ph.id = 'aisw-right-panel-placeholder';
      ph.className = 'cu-brain-pane active aisw-docked-placeholder';
      ph.innerHTML = `
        <div class="aisw-docked-placeholder-badge">✦</div>
        <div class="aisw-docked-placeholder-title">Antigravity AI открыт в расширенной панели</div>
        <div class="aisw-docked-placeholder-desc">Вы можете продолжать работу в режиме Split-Screen / Full-Screen или вернуть панель обратно сюда.</div>
        <button type="button" class="aisw-btn aisw-btn-outline" data-aisw-return-native>Вернуть в боковую панель</button>
      `;
      ph.addEventListener('click', (e) => {
        if (e.target.closest('[data-aisw-return-native]')) {
          close();
        }
      });
      dom.dockedPlaceholder = ph;
    }

    parent.insertBefore(dom.dockedPlaceholder, agentPane);
    dom.nativeHost.appendChild(agentPane);
    dom.agentHosted = true;

    // Auto-collapse #right-panel when it is currently showing the AI tab
    // so Split-Screen gives the main Hub canvas full width without a redundant drawer.
    const rightPanel = document.getElementById('right-panel');
    const chatPane = document.getElementById('right-tab-chat');
    const closeRightBtn = document.getElementById('close-right-panel-btn');
    if (
      rightPanel &&
      !rightPanel.classList.contains('collapsed') &&
      (!chatPane || !chatPane.classList.contains('active')) &&
      closeRightBtn
    ) {
      closeRightBtn.click();
    }

    return true;
  }

  function restoreNativeAgentPane() {
    if (!dom.agentHosted) return;
    const agentPane = document.getElementById('right-tab-agent');
    if (agentPane && dom.agentOriginParent) {
      if (dom.dockedPlaceholder && dom.dockedPlaceholder.parentNode === dom.agentOriginParent) {
        dom.agentOriginParent.insertBefore(agentPane, dom.dockedPlaceholder);
        dom.dockedPlaceholder.remove();
      } else if (dom.agentOriginNextSibling && dom.agentOriginNextSibling.parentNode === dom.agentOriginParent) {
        dom.agentOriginParent.insertBefore(agentPane, dom.agentOriginNextSibling);
      } else {
        dom.agentOriginParent.appendChild(agentPane);
      }
    } else if (dom.dockedPlaceholder && dom.dockedPlaceholder.parentNode) {
      dom.dockedPlaceholder.remove();
    }
    dom.agentHosted = false;
  }

  // --------------------------------------------------------------------------
  // DOM Mounting
  // --------------------------------------------------------------------------

  function mountDom() {
    if (dom.mounted) return;
    if (!document.body) return;

    // 1. Drag Shield (prevents iframes from capturing pointer events while resizing)
    const dragShield = document.createElement('div');
    dragShield.id = 'ai-split-drag-shield';
    dragShield.className = 'aisw-drag-shield';
    dragShield.setAttribute('aria-hidden', 'true');

    // 3. Main Workspace Container
    const workspace = document.createElement('section');
    workspace.id = 'ai-split-workspace';
    workspace.className = 'aisw-workspace hidden is-ai-mode';
    workspace.setAttribute('role', 'region');
    workspace.setAttribute('aria-label', 'Рабочее пространство Antigravity AI и встроенных инструментов');
    workspace.innerHTML = `
      <div class="aisw-splitter" id="aisw-splitter" role="separator" aria-orientation="vertical" aria-label="Изменить ширину панели" title="Потяните, чтобы изменить ширину"></div>
      <div class="aisw-accent-bar" id="aisw-accent-bar"></div>

      <header class="aisw-header">
        <div class="aisw-header-left">
          <span class="aisw-title-icon" id="aisw-title-icon" aria-hidden="true">✦</span>
          <div class="aisw-title-meta">
            <div class="aisw-title-row">
              <span class="aisw-title" id="aisw-title">Antigravity AI</span>
              <span class="aisw-mode-pill" id="aisw-mode-pill">Split Right</span>
            </div>
            <span class="aisw-subtitle" id="aisw-subtitle">Встроенный ИИ-ассистент Hub Laconio</span>
          </div>
        </div>

        <div class="aisw-header-right">
          <div class="aisw-mode-group" role="group" aria-label="Режим расположения">
            <button type="button" class="aisw-btn aisw-mode-btn" data-aisw-mode="split-left" title="Разделить экран: панель слева">
              ${ICONS.splitLeft}<span>Слева</span>
            </button>
            <button type="button" class="aisw-btn aisw-mode-btn" data-aisw-mode="split-right" title="Разделить экран: панель справа">
              ${ICONS.splitRight}<span>Справа</span>
            </button>
            <button type="button" class="aisw-btn aisw-mode-btn" data-aisw-mode="fullscreen" title="На весь экран внутри Hub Laconio">
              ${ICONS.fullscreen}<span>Полный</span>
            </button>
          </div>

          <span class="aisw-divider" aria-hidden="true"></span>

          <button type="button" class="aisw-btn is-icon-only" id="aisw-reload-btn" title="Обновить рабочее пространство" aria-label="Обновить">
            ${ICONS.reload}
          </button>

          <a class="aisw-btn aisw-btn-outline hidden" id="aisw-external-link" href="#" target="_blank" rel="noopener noreferrer" title="Открыть в новой вкладке">
            ${ICONS.external}<span class="aisw-btn-label-desktop">В новой вкладке</span>
          </a>

          <button type="button" class="aisw-btn is-icon-only aisw-btn-close" id="aisw-close-btn" title="Закрыть панель (Esc)" aria-label="Закрыть">
            ${ICONS.close}
          </button>
        </div>
      </header>

      <div class="aisw-ai-bar" id="aisw-ai-bar">
        <div class="aisw-ai-tabs" role="tablist" aria-label="Источник Antigravity AI">
          <button type="button" class="aisw-ai-tab is-active" id="aisw-ai-tab-native" role="tab" aria-selected="true">
            <span>✦</span><span>Встроенный Hub AI</span>
          </button>
          <button type="button" class="aisw-ai-tab" id="aisw-ai-tab-url" role="tab" aria-selected="false">
            ${ICONS.globe}<span>Веб / Локальный URL</span>
          </button>
        </div>

        <button type="button" class="aisw-ai-status-pill" id="aisw-ai-status-pill" title="Настройки Antigravity AI (Gemini API / SDK)">
          <span class="aisw-status-dot is-offline" id="aisw-ai-status-dot" aria-hidden="true"></span>
          <span class="aisw-ai-status-label" id="aisw-ai-status-label">Синхронизировано с Hub Laconio</span>
        </button>

        <form class="aisw-ai-url-form hidden" id="aisw-ai-url-form">
          <input type="text" inputmode="url" class="aisw-url-input" id="aisw-ai-url-input" placeholder="https://... или http://localhost:3000" autocomplete="off" />
          <button type="submit" class="aisw-btn aisw-btn-primary">Подключить</button>
          <button type="button" class="aisw-btn aisw-btn-outline" id="aisw-ai-url-reset" title="Очистить сохранённый URL">Сброс</button>
        </form>
      </div>

      <div class="aisw-info-bar hidden" id="aisw-info-bar" role="status">
        <div class="aisw-info-content">
          <span class="aisw-info-icon">${ICONS.info}</span>
          <span class="aisw-info-text" id="aisw-info-text"></span>
        </div>
        <div class="aisw-info-actions">
          <a class="aisw-btn aisw-btn-outline" id="aisw-info-ext-btn" href="#" target="_blank" rel="noopener noreferrer">
            ${ICONS.external}<span>Открыть в новой вкладке</span>
          </a>
          <button type="button" class="aisw-btn is-icon-only" id="aisw-info-dismiss-btn" title="Скрыть подсказку" aria-label="Скрыть подсказку">
            ${ICONS.close}
          </button>
        </div>
      </div>

      <div class="aisw-body">
        <div class="aisw-native-host" id="aisw-native-host"></div>

        <div class="aisw-fallback-ai hidden" id="aisw-fallback-ai">
          <div class="aisw-fallback-feed" id="aisw-fallback-feed"></div>
          <div class="aisw-fallback-dock">
            <div class="aisw-fallback-chips">
              <button type="button" class="aisw-chip" data-aisw-prompt="/swarm Проверить задачи текущего спринта и статус серверов"><img src="./swarm-bee.svg?v=0.38.2" class="cu-swarm-bee-ico" width="14" height="14" alt="" aria-hidden="true" /> <span>/swarm аудит</span></button>
              <button type="button" class="aisw-chip" data-aisw-prompt="Сформировать план разработки новой механики для Labs">✦ План для Labs</button>
              <button type="button" class="aisw-chip" data-aisw-prompt="Проверить конфиги плагинов и баланс экономики">✦ Проверка конфигов</button>
            </div>
            <form class="aisw-fallback-form" id="aisw-fallback-form">
              <textarea class="aisw-fallback-input" id="aisw-fallback-input" rows="2" placeholder="Напишите запрос для Antigravity AI..."></textarea>
              <button type="submit" class="aisw-btn aisw-btn-primary">Отправить</button>
            </form>
          </div>
        </div>

        <div class="aisw-iframe-wrap hidden" id="aisw-iframe-wrap">
          <div class="aisw-iframe-loading hidden" id="aisw-iframe-loading"></div>
          <iframe
            id="aisw-iframe"
            class="aisw-iframe"
            title="Встроенное рабочее пространство"
            allow="clipboard-read; clipboard-write; fullscreen; microphone; camera"
            referrerpolicy="no-referrer-when-downgrade"
          ></iframe>
          <div class="aisw-empty-url hidden" id="aisw-empty-url">
            <div class="aisw-empty-url-icon">${ICONS.globe}</div>
            <div class="aisw-empty-url-title">Подключите веб-адрес Antigravity или инструмента</div>
            <div class="aisw-empty-url-desc">
              Укажите URL вашего локального или облачного рабочего пространства в поле выше (например, <code>http://localhost:3000</code>), и Hub Laconio сохранит его для быстрого запуска.
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(dragShield);
    document.body.appendChild(workspace);

    // Cache references
    dom.mounted = true;
    dom.launcher = null;
    dom.workspace = workspace;
    dom.dragShield = dragShield;
    dom.splitter = workspace.querySelector('#aisw-splitter');
    dom.accentBar = workspace.querySelector('#aisw-accent-bar');
    dom.titleIcon = workspace.querySelector('#aisw-title-icon');
    dom.title = workspace.querySelector('#aisw-title');
    dom.modePill = workspace.querySelector('#aisw-mode-pill');
    dom.subtitle = workspace.querySelector('#aisw-subtitle');
    dom.reloadBtn = workspace.querySelector('#aisw-reload-btn');
    dom.extLinkBtn = workspace.querySelector('#aisw-external-link');
    dom.closeBtn = workspace.querySelector('#aisw-close-btn');
    dom.aiBar = workspace.querySelector('#aisw-ai-bar');
    dom.aiTabNative = workspace.querySelector('#aisw-ai-tab-native');
    dom.aiTabUrl = workspace.querySelector('#aisw-ai-tab-url');
    dom.aiUrlForm = workspace.querySelector('#aisw-ai-url-form');
    dom.aiUrlInput = workspace.querySelector('#aisw-ai-url-input');
    dom.aiUrlResetBtn = workspace.querySelector('#aisw-ai-url-reset');
    dom.aiStatusPill = workspace.querySelector('#aisw-ai-status-pill');
    dom.aiStatusDot = workspace.querySelector('#aisw-ai-status-dot');
    dom.aiStatusLabel = workspace.querySelector('#aisw-ai-status-label');
    dom.infoBar = workspace.querySelector('#aisw-info-bar');
    dom.infoText = workspace.querySelector('#aisw-info-text');
    dom.infoExtBtn = workspace.querySelector('#aisw-info-ext-btn');
    dom.infoDismissBtn = workspace.querySelector('#aisw-info-dismiss-btn');
    dom.nativeHost = workspace.querySelector('#aisw-native-host');
    dom.fallbackAI = workspace.querySelector('#aisw-fallback-ai');
    dom.fallbackFeed = workspace.querySelector('#aisw-fallback-feed');
    dom.fallbackForm = workspace.querySelector('#aisw-fallback-form');
    dom.fallbackInput = workspace.querySelector('#aisw-fallback-input');
    dom.iframeWrap = workspace.querySelector('#aisw-iframe-wrap');
    dom.iframeLoading = workspace.querySelector('#aisw-iframe-loading');
    dom.iframe = workspace.querySelector('#aisw-iframe');
    dom.emptyUrlBox = workspace.querySelector('#aisw-empty-url');

    workspace.querySelectorAll('[data-aisw-mode]').forEach((btn) => {
      const m = btn.getAttribute('data-aisw-mode');
      dom.modeBtns[m] = btn;
      btn.addEventListener('click', () => {
        setMode(m);
      });
    });

    dom.closeBtn.addEventListener('click', () => close());

    dom.reloadBtn.addEventListener('click', () => reloadWorkspace());

    if (dom.aiStatusPill) {
      dom.aiStatusPill.addEventListener('click', () => {
        if (window.LaconioAIUI && typeof window.LaconioAIUI.openSettingsModal === 'function') {
          window.LaconioAIUI.openSettingsModal();
        }
      });
    }

    window.addEventListener('laconio:ai-status-change', () => {
      syncAiStatusPill();
    });

    dom.aiTabNative.addEventListener('click', () => {
      state.aiViewMode = 'native';
      lsSet(STORAGE_KEYS.aiViewMode, 'native');
      render();
      emitChange();
    });

    dom.aiTabUrl.addEventListener('click', () => {
      state.aiViewMode = 'url';
      lsSet(STORAGE_KEYS.aiViewMode, 'url');
      render();
      if (dom.aiUrlInput && !state.customAIUrl) {
        dom.aiUrlInput.focus();
      }
      emitChange();
    });

    dom.aiUrlForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = dom.aiUrlInput.value.trim();
      if (!raw) {
        state.customAIUrl = '';
        lsSet(STORAGE_KEYS.customAIUrl, '');
        state.lastLoadedFrameUrl = '';
        render();
        emitChange();
        return;
      }
      const isLocal = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::\d+)?(\/|$)/i.test(raw);
      const normalized = /^https?:\/\//i.test(raw) ? raw : `${isLocal ? 'http://' : 'https://'}${raw}`;
      const valid = safeHttpUrl(normalized);
      if (!valid) {
        dom.aiUrlInput.setCustomValidity('Введите корректный http:// или https:// URL');
        dom.aiUrlInput.reportValidity();
        return;
      }
      dom.aiUrlInput.setCustomValidity('');
      state.customAIUrl = valid;
      lsSet(STORAGE_KEYS.customAIUrl, valid);
      state.frameNonce += 1;
      state.infoDismissedForKey = '';
      render();
      emitChange();
    });

    dom.aiUrlInput.addEventListener('input', () => {
      dom.aiUrlInput.setCustomValidity('');
    });

    dom.aiUrlResetBtn.addEventListener('click', () => {
      state.customAIUrl = '';
      lsSet(STORAGE_KEYS.customAIUrl, '');
      dom.aiUrlInput.value = '';
      state.lastLoadedFrameUrl = '';
      render();
      emitChange();
    });

    dom.infoDismissBtn.addEventListener('click', () => {
      state.infoDismissedForKey = getCurrentInfoKey();
      render();
    });

    dom.iframe.addEventListener('load', () => {
      if (dom.iframeLoading) dom.iframeLoading.classList.add('hidden');
    });

    // Fallback AI composer & quick chips
    dom.fallbackAI.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-aisw-prompt]');
      if (!chip) return;
      const prompt = chip.getAttribute('data-aisw-prompt') || '';
      if (dom.fallbackInput) {
        dom.fallbackInput.value = prompt;
        dom.fallbackInput.focus();
      }
    });

    dom.fallbackForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = (dom.fallbackInput.value || '').trim();
      if (!text) return;
      const now = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
      state.fallbackHistory.push({ role: 'user', text, time: now });
      state.fallbackHistory.push({
        role: 'assistant',
        text: `Запрос принят: «${text}». Для полного выполнения подключите локальный/веб URL Antigravity AI во вкладке выше или откройте панель ИИ в основном интерфейсе Hub Laconio.`,
        time: now,
      });
      saveFallbackHistory(state.fallbackHistory);
      dom.fallbackInput.value = '';
      renderFallbackFeed();
    });

    dom.fallbackInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        dom.fallbackForm.requestSubmit();
      }
    });

    // Resizable drag splitter
    bindSplitterEvents();

    // Watch auth gate visibility so floating launcher stays hidden during login
    observeAuthGate();

    // Add a compact Split/Full-Screen expand trigger to the standard #right-panel header
    injectRightDrawerExpandBtn();

    // Escape key closes fullscreen workspace (when not typing inside an input/textarea)
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !state.open || state.mode !== 'fullscreen') return;
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (document.activeElement && document.activeElement.isContentEditable)) {
        return;
      }
      // Do not close if a Hub modal or AI Studio settings/lightbox overlay above is open
      const modalRoot = document.getElementById('modal-root');
      if (modalRoot && !modalRoot.classList.contains('hidden')) return;
      const aiSettings = document.getElementById('laconio-ai-settings-root');
      if (aiSettings && !aiSettings.classList.contains('hidden')) return;
      const aiLightbox = document.getElementById('laconio-ai-lightbox-root');
      if (aiLightbox && !aiLightbox.classList.contains('hidden')) return;
      close();
    });

    applySplitWidthVar();
    render();
    emitChange();
  }

  function injectRightDrawerExpandBtn() {
    if (dom.drawerExpandBtn) return;
    const closeBtn = document.getElementById('close-right-panel-btn');
    if (!closeBtn || !closeBtn.parentNode) return;

    const btn = document.createElement('button');
    btn.id = 'aisw-drawer-expand-btn';
    btn.type = 'button';
    btn.className = 'cu-icon-btn aisw-drawer-expand-btn';
    btn.title = 'Развернуть Antigravity AI (Split-Screen / Full-Screen)';
    btn.setAttribute('aria-label', 'Развернуть Antigravity AI');
    btn.innerHTML = ICONS.fullscreen;
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openAntigravity(state.lastMode || 'split-right');
    });
    closeBtn.parentNode.insertBefore(btn, closeBtn);
    dom.drawerExpandBtn = btn;
  }

  function observeAuthGate() {
    const authGate = document.getElementById('laconio-auth-gate');
    if (!authGate || typeof MutationObserver === 'undefined') return;
    const sync = () => {
      const visible = !authGate.classList.contains('hidden');
      document.body.classList.toggle('aisw-auth-open', visible);
    };
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(authGate, { attributes: true, attributeFilter: ['class'] });
  }

  // --------------------------------------------------------------------------
  // Splitter Drag Resizing
  // --------------------------------------------------------------------------

  function applySplitWidthVar() {
    document.documentElement.style.setProperty('--aisw-pane-w', `${state.splitWidthVw}vw`);
  }

  function bindSplitterEvents() {
    if (!dom.splitter) return;

    let dragging = false;

    function onPointerMove(e) {
      if (!dragging) return;
      const vwWidth = window.innerWidth || 1280;
      if (vwWidth <= 900) return;

      let nextPx;
      if (state.mode === 'split-right') {
        nextPx = vwWidth - e.clientX;
      } else if (state.mode === 'split-left') {
        nextPx = e.clientX;
      } else {
        return;
      }

      const nextVw = clampSplitVw((nextPx / vwWidth) * 100);
      if (nextVw !== state.splitWidthVw) {
        state.splitWidthVw = nextVw;
        applySplitWidthVar();
      }
    }

    function stopDragging() {
      if (!dragging) return;
      dragging = false;
      document.documentElement.classList.remove('ai-split-resizing');
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', stopDragging);
      window.removeEventListener('pointercancel', stopDragging);
      lsSet(STORAGE_KEYS.splitWidthVw, state.splitWidthVw);
      emitChange();
    }

    dom.splitter.addEventListener('pointerdown', (e) => {
      if (window.innerWidth <= 900) return;
      if (state.mode !== 'split-left' && state.mode !== 'split-right') return;
      e.preventDefault();
      dragging = true;
      document.documentElement.classList.add('ai-split-resizing');
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', stopDragging);
      window.addEventListener('pointercancel', stopDragging);
    });

    // Double-click splitter resets to default balanced width (44vw)
    dom.splitter.addEventListener('dblclick', () => {
      state.splitWidthVw = DEFAULT_SPLIT_VW;
      applySplitWidthVar();
      lsSet(STORAGE_KEYS.splitWidthVw, state.splitWidthVw);
      emitChange();
    });
  }

  // --------------------------------------------------------------------------
  // Rendering & State Synchronization
  // --------------------------------------------------------------------------

  function getActiveEmbedUrl() {
    if (state.isAI) {
      return state.aiViewMode === 'url' ? safeHttpUrl(state.customAIUrl || state.url) : '';
    }
    return safeHttpUrl(state.url);
  }

  function getCurrentInfoKey() {
    return `${state.toolId || 'tool'}|${getActiveEmbedUrl()}|${state.embedNote || ''}`;
  }

  function modeLabelRu(mode) {
    if (mode === 'split-left') return 'Split Left';
    if (mode === 'split-right') return 'Split Right';
    if (mode === 'fullscreen') return 'Full-Screen';
    return 'Закрыто';
  }

  function getAiStatusSummary() {
    if (window.LaconioAIUI && typeof window.LaconioAIUI.getStatusSummary === 'function') {
      try {
        const summary = window.LaconioAIUI.getStatusSummary();
        if (summary && typeof summary === 'object') return summary;
      } catch (_) {}
    }
    if (window.LaconioAIEngine && typeof window.LaconioAIEngine.getConnectionStatus === 'function') {
      try {
        const st = window.LaconioAIEngine.getConnectionStatus();
        if (st && typeof st === 'object') {
          return {
            label: st.label || 'Antigravity AI',
            tone: st.tone || (st.connected ? 'ok' : 'offline'),
            mode: st.mode || 'gemini-direct',
            detail: st.detail || '',
          };
        }
      } catch (_) {}
    }
    return {
      label: 'Синхронизировано с Hub Laconio',
      tone: 'ok',
      mode: 'demo',
      detail: 'MCP & Swarm',
    };
  }

  function syncAiStatusPill() {
    if (!dom.mounted) return;
    const summary = getAiStatusSummary();
    const tone = summary.tone === 'ok' || summary.tone === 'warn' || summary.tone === 'busy' || summary.tone === 'offline'
      ? summary.tone
      : 'offline';

    if (dom.aiStatusDot) {
      dom.aiStatusDot.className = `aisw-status-dot is-${tone}`;
    }
    if (dom.aiStatusLabel) {
      dom.aiStatusLabel.textContent = summary.label || 'Antigravity AI';
    }
    if (dom.aiStatusPill) {
      const tipParts = [summary.label || 'Antigravity AI'];
      if (summary.detail) tipParts.push(summary.detail);
      tipParts.push('Нажмите для настроек');
      dom.aiStatusPill.title = tipParts.join(' · ');
      dom.aiStatusPill.setAttribute('data-tone', tone);
    }

    if (state.open && state.isAI && state.aiViewMode === 'native' && dom.subtitle) {
      const modeText = summary.detail
        ? `Antigravity AI Studio · ${summary.label} · ${summary.detail}`
        : `Antigravity AI Studio · ${summary.label}`;
      dom.subtitle.textContent = modeText;
    }
  }

  function renderFallbackFeed() {
    if (!dom.fallbackFeed) return;
    dom.fallbackFeed.innerHTML = state.fallbackHistory
      .map(
        (m) => `
          <div class="aisw-fallback-msg ${m.role === 'user' ? 'is-user' : ''}">
            <div class="aisw-fallback-msg-meta">${m.role === 'user' ? 'Вы' : 'Antigravity AI'} · ${escapeHtml(m.time || '')}</div>
            <div>${escapeHtml(m.text)}</div>
          </div>
        `
      )
      .join('');
    dom.fallbackFeed.scrollTop = dom.fallbackFeed.scrollHeight;
  }

  function syncRootClasses() {
    const html = document.documentElement;
    const body = document.body;
    const classes = ['ai-split-active', 'ai-split-fullscreen', 'ai-split-left', 'ai-split-right'];

    classes.forEach((cls) => {
      html.classList.remove(cls);
      if (body) body.classList.remove(cls);
    });

    if (state.open && VALID_OPEN_MODES.includes(state.mode)) {
      const modeCls =
        state.mode === 'fullscreen'
          ? 'ai-split-fullscreen'
          : state.mode === 'split-left'
          ? 'ai-split-left'
          : 'ai-split-right';
      html.classList.add('ai-split-active', modeCls);
      if (body) body.classList.add('ai-split-active', modeCls);
    }
  }

  function render() {
    if (!dom.mounted) return;

    syncRootClasses();
    applySplitWidthVar();

    // Workspace visibility & mode classes
    dom.workspace.classList.toggle('hidden', !state.open);
    dom.workspace.classList.toggle('is-ai-mode', state.isAI);
    dom.workspace.classList.toggle('is-tool-mode', !state.isAI);
    dom.workspace.classList.remove('is-mode-fullscreen', 'is-mode-split-left', 'is-mode-split-right');
    if (state.open && VALID_OPEN_MODES.includes(state.mode)) {
      dom.workspace.classList.add(`is-mode-${state.mode}`);
    }

    // Accent color
    dom.workspace.style.setProperty('--aisw-accent', state.accentColor || '#7b68ee');

    // Mode buttons active state
    VALID_OPEN_MODES.forEach((m) => {
      const btn = dom.modeBtns[m];
      if (!btn) return;
      const active = state.open && state.mode === m;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (!state.open) {
      restoreNativeAgentPane();
      return;
    }

    // Header Title, Icon, Subtitle
    dom.title.textContent = state.title || (state.isAI ? 'Antigravity AI' : 'Инструмент');
    dom.modePill.textContent = modeLabelRu(state.mode);
    if (state.isAI) {
      dom.titleIcon.innerHTML = '✦';
      dom.titleIcon.style.background = '';
      dom.titleIcon.style.color = '';
    } else {
      dom.titleIcon.innerHTML = ICONS.layers;
      dom.titleIcon.style.background = `${state.accentColor || '#7b68ee'}22`;
      dom.titleIcon.style.color = state.accentColor || '#7b68ee';
    }

    const activeUrl = getActiveEmbedUrl();
    if (state.isAI) {
      if (state.aiViewMode === 'url') {
        dom.subtitle.textContent = activeUrl
          ? extractHostLabel(activeUrl)
          : 'Подключите веб / локальный URL Antigravity';
      } else {
        const aiSummary = getAiStatusSummary();
        dom.subtitle.textContent = aiSummary.detail
          ? `Antigravity AI Studio · ${aiSummary.label} · ${aiSummary.detail}`
          : `Antigravity AI Studio · ${aiSummary.label}`;
      }
    } else {
      dom.subtitle.textContent = activeUrl ? extractHostLabel(activeUrl) : 'Встроенный инструмент Hub Laconio';
    }

    // External "Open in new tab" button
    if (activeUrl) {
      dom.extLinkBtn.href = activeUrl;
      dom.extLinkBtn.classList.remove('hidden');
    } else {
      dom.extLinkBtn.href = '#';
      dom.extLinkBtn.classList.add('hidden');
    }

    // AI Sub-Toolbar (only visible when isAI is true)
    dom.aiBar.classList.toggle('hidden', !state.isAI);
    if (state.isAI) {
      const isUrlMode = state.aiViewMode === 'url';
      dom.aiTabNative.classList.toggle('is-active', !isUrlMode);
      dom.aiTabNative.setAttribute('aria-selected', String(!isUrlMode));
      dom.aiTabUrl.classList.toggle('is-active', isUrlMode);
      dom.aiTabUrl.setAttribute('aria-selected', String(isUrlMode));
      dom.aiUrlForm.classList.toggle('hidden', !isUrlMode);
      dom.aiStatusPill.classList.toggle('hidden', isUrlMode);
      if (!isUrlMode) {
        syncAiStatusPill();
      }
      if (isUrlMode && document.activeElement !== dom.aiUrlInput) {
        dom.aiUrlInput.value = state.customAIUrl || '';
      }
    }

    // Inline Info / X-Frame-Options Bar
    const shouldShowInfo =
      Boolean(activeUrl) && state.infoDismissedForKey !== getCurrentInfoKey();
    dom.infoBar.classList.toggle('hidden', !shouldShowInfo);
    if (shouldShowInfo) {
      dom.infoText.textContent = state.embedNote || DEFAULT_EMBED_NOTE;
      dom.infoExtBtn.href = activeUrl;
    }

    // Body Content Mode: Native AI Host vs Fallback AI vs Iframe Embed
    const wantNativeAI = state.isAI && state.aiViewMode === 'native';

    if (wantNativeAI) {
      const hosted = hostNativeAgentPane();
      dom.nativeHost.classList.toggle('hidden', !hosted);
      dom.fallbackAI.classList.toggle('hidden', hosted);
      dom.iframeWrap.classList.add('hidden');
      if (!hosted) {
        renderFallbackFeed();
      }
    } else {
      restoreNativeAgentPane();
      dom.nativeHost.classList.add('hidden');
      dom.fallbackAI.classList.add('hidden');
      dom.iframeWrap.classList.remove('hidden');

      if (activeUrl) {
        dom.emptyUrlBox.classList.add('hidden');
        dom.iframe.classList.remove('hidden');
        dom.iframe.title = state.title || 'Встроенный инструмент';
        const frameKey = `${activeUrl}#nonce=${state.frameNonce}`;
        if (state.lastLoadedFrameUrl !== frameKey) {
          state.lastLoadedFrameUrl = frameKey;
          dom.iframeLoading.classList.remove('hidden');
          const sep = activeUrl.includes('?') ? '&' : '?';
          dom.iframe.src = state.frameNonce ? `${activeUrl}${sep}_aisw=${state.frameNonce}` : activeUrl;
        }
      } else {
        dom.emptyUrlBox.classList.remove('hidden');
        dom.iframe.classList.add('hidden');
        dom.iframeLoading.classList.add('hidden');
        if (state.lastLoadedFrameUrl) {
          state.lastLoadedFrameUrl = '';
          dom.iframe.removeAttribute('src');
        }
      }
    }
  }

  function reloadWorkspace() {
    if (!state.open) return;
    const activeUrl = getActiveEmbedUrl();
    if (activeUrl) {
      state.frameNonce += 1;
      state.lastLoadedFrameUrl = '';
      render();
      return;
    }
    // For native AI Studio workspace, refresh status pill & focus composer without clearing input/attachments
    syncAiStatusPill();
    if (window.LaconioAIUI && typeof window.LaconioAIUI.isMounted === 'function' && window.LaconioAIUI.isMounted() && typeof window.LaconioAIUI.render === 'function') {
      try {
        window.LaconioAIUI.render({});
      } catch (_) {}
    }
    const agentInput = document.getElementById('agent-input') || dom.fallbackInput;
    if (agentInput && !agentInput.disabled && typeof agentInput.focus === 'function') {
      agentInput.focus();
    }
  }

  // --------------------------------------------------------------------------
  // Event Dispatch & Public API
  // --------------------------------------------------------------------------

  function getState() {
    return {
      open: state.open,
      mode: state.mode,
      lastMode: state.lastMode,
      splitWidthVw: state.splitWidthVw,
      toolId: state.toolId,
      title: state.title,
      url: getActiveEmbedUrl() || state.url || '',
      isAI: state.isAI,
      aiViewMode: state.aiViewMode,
      customAIUrl: state.customAIUrl,
      embedNote: state.embedNote,
      accentColor: state.accentColor,
    };
  }

  function emitChange() {
    try {
      window.dispatchEvent(
        new CustomEvent('laconio:ai-split-change', {
          detail: getState(),
        })
      );
    } catch (_) {
      // ignore
    }
  }

  function open(options) {
    mountDom();
    const opts = options && typeof options === 'object' ? options : {};
    const inferredAI =
      typeof opts.isAI === 'boolean'
        ? opts.isAI
        : opts.toolId === 'antigravity' || (!opts.url && !opts.toolId);

    const safeUrl = safeHttpUrl(opts.url);
    const defaultModeForCall = inferredAI ? state.lastMode : 'fullscreen';
    const nextMode = normalizeOpenMode(opts.mode, defaultModeForCall);

    state.open = true;
    state.mode = nextMode;
    state.lastMode = nextMode;
    lsSet(STORAGE_KEYS.lastMode, nextMode);

    state.isAI = inferredAI;
    state.toolId = opts.toolId || (inferredAI ? 'antigravity' : 'embed-tool');
    state.title = opts.title || (inferredAI ? 'Antigravity AI' : 'Инструмент');
    state.url = safeUrl;
    state.embedNote = typeof opts.embedNote === 'string' ? opts.embedNote.trim() : '';
    state.accentColor = opts.accentColor || (inferredAI ? '#7b68ee' : '#5f55ee');

    if (inferredAI && safeUrl) {
      state.customAIUrl = safeUrl;
      state.aiViewMode = 'url';
      lsSet(STORAGE_KEYS.customAIUrl, safeUrl);
      lsSet(STORAGE_KEYS.aiViewMode, 'url');
    }

    render();
    emitChange();
    return getState();
  }

  function openAntigravity(mode) {
    return open({
      toolId: 'antigravity',
      title: 'Antigravity AI',
      url: '',
      mode: normalizeOpenMode(mode, state.lastMode),
      isAI: true,
      accentColor: '#7b68ee',
    });
  }

  function setMode(mode) {
    mountDom();
    if (!VALID_MODES.includes(mode)) return getState();
    if (mode === 'closed') {
      return close();
    }
    if (!state.open) {
      state.open = true;
    }
    state.mode = mode;
    state.lastMode = mode;
    lsSet(STORAGE_KEYS.lastMode, mode);
    render();
    emitChange();
    return getState();
  }

  function close() {
    mountDom();
    if (!state.open && state.mode === 'closed') return getState();
    state.open = false;
    state.mode = 'closed';
    render();
    emitChange();
    return getState();
  }

  function toggle(mode) {
    mountDom();
    if (state.open) {
      return close();
    }
    return openAntigravity(mode || state.lastMode);
  }

  // Expose Public API immediately
  window.LaconioAISplit = {
    open,
    openAntigravity,
    setMode,
    close,
    toggle,
    getState,
  };

  // Mount DOM once document is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountDom, { once: true });
  } else {
    mountDom();
  }
})();
