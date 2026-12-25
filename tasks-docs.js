/* ==========================================================================
   Hub Laconio — Tasks Rich List Enrichment, Docs, Data Sheets & Hub Space
   Companion module to tasks-clickup.js (v0.35.0)
   Exposes window.LaconioTasksDocs
   ========================================================================== */
(function () {
  'use strict';

  const DOC_STATUSES = [
    { id: 'draft', label: 'Черновик', color: '#64748b' },
    { id: 'active', label: 'Актуально', color: '#10b981' },
    { id: 'review', label: 'На проверке', color: '#f59e0b' },
    { id: 'archived', label: 'Архив', color: '#94a3b8' }
  ];

  const LIST_STATUSES = [
    { id: 'planning', label: 'Планирование', color: '#64748b' },
    { id: 'active', label: 'В работе', color: '#5f55ee' },
    { id: 'review', label: 'На ревью', color: '#f59e0b' },
    { id: 'done', label: 'Завершён', color: '#10b981' }
  ];

  const LIST_PRIORITIES = [
    { id: 'none', label: 'Обычный', color: '#94a3b8' },
    { id: 'low', label: 'Низкий', color: '#64748b' },
    { id: 'medium', label: 'Средний', color: '#3b82f6' },
    { id: 'high', label: 'Высокий', color: '#f59e0b' },
    { id: 'critical', label: 'Критичный', color: '#ef4444' }
  ];

  const COVER_PRESETS = [
    { id: '', label: 'Без обложки', css: 'none' },
    { id: 'linear-gradient(135deg, #5f55ee 0%, #8b5cf6 50%, #ec4899 100%)', label: 'Индиго' },
    { id: 'linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)', label: 'Океан' },
    { id: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', label: 'Изумруд' },
    { id: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)', label: 'Закат' },
    { id: 'linear-gradient(135deg, #334155 0%, #0f172a 100%)', label: 'Графит' }
  ];

  const ICON_PRESETS = ['📄', '📋', '📘', '📊', '⚡', '🎯', '🚀', '🧩', '🛡️', '💡', '🔧', '📌'];

  const CALLOUT_TONES = [
    { id: 'info', label: 'Инфо', icon: 'ℹ️' },
    { id: 'tip', label: 'Успех', icon: '✅' },
    { id: 'warning', label: 'Важно', icon: '⚠️' },
    { id: 'danger', label: 'Риск', icon: '🚨' },
    { id: 'purple', label: 'Фокус', icon: '✨' }
  ];

  const BLOCK_CATALOG = [
    { type: 'heading', label: 'Заголовок', short: 'H2' },
    { type: 'text', label: 'Текст / MD', short: '¶' },
    { type: 'callout', label: 'Выноска', short: '!' },
    { type: 'checklist', label: 'Чек-лист', short: '☑' },
    { type: 'table', label: 'Таблица', short: '⊞' },
    { type: 'metrics', label: 'KPI-метрики', short: '▤' },
    { type: 'code', label: 'Код / команда', short: '</>' },
    { type: 'links', label: 'Ссылки', short: '↗' },
    { type: 'files', label: 'Файлы / фото', short: '📎' },
    { type: 'tasks_ref', label: 'Ссылки на задачи', short: '#' },
    { type: 'quote', label: 'Цитата', short: '“”' },
    { type: 'divider', label: 'Разделитель', short: '—' }
  ];

  const SHEET_COL_TYPES = [
    { id: 'text', label: 'Текст' },
    { id: 'number', label: 'Число' },
    { id: 'select', label: 'Список' },
    { id: 'date', label: 'Дата' },
    { id: 'checkbox', label: 'Чекбокс' },
    { id: 'url', label: 'Ссылка' },
    { id: 'tag', label: 'Тег' }
  ];

  const TEMPLATES = [
    {
      id: 'sprint_brief',
      label: 'Бриф и цели спринта',
      desc: 'Выноска, KPI-метрики, чек-лист DoD и ссылки',
      build: () => [
        makeBlock('callout', { tone: 'purple', icon: '🎯', title: 'Цель спринта / листа', body: 'Кратко зафиксируйте главный результат, ограничения и критерии успеха.' }),
        makeBlock('metrics', {
          items: [
            { label: 'Срок', value: '14 дней', delta: 'Спринт', color: '#5f55ee' },
            { label: 'Целевой KPI', value: '100%', delta: 'DoD', color: '#10b981' },
            { label: 'Приоритет', value: 'Высокий', delta: 'Фокус', color: '#f59e0b' }
          ]
        }),
        makeBlock('checklist', {
          title: 'Definition of Done (DoD)',
          items: [
            { id: uid('ci'), text: 'Все задачи переведены в «Готово»', done: false },
            { id: uid('ci'), text: 'Проведено ревью и тестирование', done: false },
            { id: uid('ci'), text: 'Обновлена документация в Hub', done: false }
          ]
        }),
        makeBlock('links', { items: [{ title: 'Репозиторий проекта', url: 'https://github.com/TheCrazyFun/crm-laconio', badge: 'Git' }] })
      ]
    },
    {
      id: 'tech_spec',
      label: 'Техническая спецификация (ТЗ)',
      desc: 'Заголовок, описание, таблица требований, код и задачи',
      build: () => [
        makeBlock('heading', { level: 2, text: '1. Контекст и постановка задачи' }),
        makeBlock('text', { body: 'Опишите проблему, **ключевые требования** и ожидаемое поведение системы.' }),
        makeBlock('heading', { level: 2, text: '2. Таблица требований' }),
        makeBlock('table', {
          columns: ['Компонент', 'Требование', 'Приоритет', 'Оценка (ч)'],
          rows: [
            ['Backend / API', 'Сохранение и валидация данных', 'Высокий', '4'],
            ['Frontend / UI', 'Редактирование без перезагрузки', 'Средний', '6']
          ],
          showTotals: true
        }),
        makeBlock('code', { lang: 'json', code: '{\n  "status": "draft",\n  "version": "1.0"\n}' }),
        makeBlock('tasks_ref', { title: 'Связанные задачи', taskIds: [] })
      ]
    },
    {
      id: 'metrics_sheet',
      label: 'Таблица метрик и расчётов',
      desc: 'KPI-карточки, расчётная таблица и пояснение',
      build: () => [
        makeBlock('metrics', {
          items: [
            { label: 'Бюджет', value: '—', delta: 'План', color: '#3b82f6' },
            { label: 'Факт', value: '—', delta: 'Текущий', color: '#10b981' },
            { label: 'Отклонение', value: '0%', delta: 'Норма', color: '#64748b' }
          ]
        }),
        makeBlock('table', {
          columns: ['Показатель', 'План', 'Факт', 'Комментарий'],
          rows: [
            ['Задач в релизе', '12', '9', 'В графике'],
            ['Часы разработки', '40', '28', 'Осталось 12 ч']
          ],
          showTotals: true
        }),
        makeBlock('callout', { tone: 'info', icon: '📊', title: 'Методика подсчёта', body: 'Числовые колонки автоматически суммируются в нижней строке таблицы.' })
      ]
    },
    {
      id: 'release_checklist',
      label: 'Релиз-чеклист и артефакты',
      desc: 'Чек-лист выкладки, команды, вложения и ссылки',
      build: () => [
        makeBlock('checklist', {
          title: 'Чек-лист перед релизом',
          items: [
            { id: uid('ci'), text: 'Проверка синтаксиса и линтера', done: false },
            { id: uid('ci'), text: 'Бэкап конфигурации перед деплоем', done: false },
            { id: uid('ci'), text: 'Smoke-тест на проде', done: false }
          ]
        }),
        makeBlock('code', { lang: 'bash', code: 'git status\ngit commit -m "release"\ngit push origin main --tags' }),
        makeBlock('files', { title: 'Скриншоты и артефакты релиза', items: [] }),
        makeBlock('links', { items: [{ title: 'Чейнджлог', url: 'https://github.com/TheCrazyFun/crm-laconio/releases', badge: 'Release' }] })
      ]
    }
  ];

  // Ephemeral UI state (not persisted)
  const ui = {
    paletteOpen: null, // 'list:<listId>' | 'doc:<docId>' | null
    templateMenuOpen: null, // 'list:<listId>' | 'doc:<docId>' | null
    textPreviewIds: new Set(),
    outlineCollapsed: false,
    docReadMode: false,
    editingColId: null, // sheet column config popover
    hubCreateOpen: false,
    hubCreateKind: 'doc', // 'doc' | 'sheet'
    taskPickerBlockId: null,
    fileUrlFormBlockId: null,
    tagInputOpen: null, // 'list:<id>' | 'doc:<id>' | 'sheet:<id>'
    lastSavedBanner: ''
  };

  // =========================================================================
  // Helpers
  // =========================================================================

  function uid(prefix) {
    return `${prefix || 'id'}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeUrl(raw) {
    const u = String(raw || '').trim();
    if (!u) return '';
    if (/^(https?:\/\/|mailto:|data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);base64,|\.\/|\/)/i.test(u)) return u;
    if (/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}(\/|$)/i.test(u)) return `https://${u}`;
    return '';
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    const now = new Date();
    const diffMs = now - d;
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin >= 0 && diffMin < 1) return 'только что';
    if (diffMin > 0 && diffMin < 60) return `${diffMin} мин назад`;
    const isToday = d.toDateString() === now.toDateString();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    if (isToday) return `сегодня, ${hh}:${mm}`;
    const months = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  function svg(name, size) {
    const s = size || 14;
    const p = {
      'file-text': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><line x1="10" y1="9" x2="8" y2="9"></line>',
      'spreadsheet': '<rect x="3" y="3" width="18" height="18" rx="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="3" y1="15" x2="21" y2="15"></line><line x1="9" y1="3" x2="9" y2="21"></line><line x1="15" y1="9" x2="15" y2="21"></line>',
      'plus': '<line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line>',
      'close': '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>',
      'chevron-down': '<polyline points="6 9 12 15 18 9"></polyline>',
      'chevron-right': '<polyline points="9 18 15 12 9 6"></polyline>',
      'arrow-up': '<line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline>',
      'arrow-down': '<line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline>',
      'arrow-left': '<line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline>',
      'copy': '<rect x="9" y="9" width="13" height="13" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>',
      'trash': '<polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path>',
      'star': '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>',
      'star-fill': '<polygon fill="currentColor" points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>',
      'search': '<circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>',
      'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line>',
      'upload': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line>',
      'external': '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line>',
      'folder': '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>',
      'grid': '<rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect>',
      'list': '<line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line>',
      'maximize': '<polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line>',
      'minimize': '<polyline points="4 14 10 14 10 20"></polyline><polyline points="20 10 14 10 14 4"></polyline><line x1="14" y1="10" x2="21" y2="3"></line><line x1="3" y1="21" x2="10" y2="14"></line>',
      'edit': '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>',
      'eye': '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>',
      'layers': '<polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline>',
      'sparkles': '<path d="M12 3l1.9 5.8L20 10.7l-5.8 1.9L12 18.5l-1.9-5.9L4 10.7l6.1-1.9L12 3z"></path>',
      'settings': '<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>',
      'sidebar': '<rect x="3" y="3" width="18" height="18" rx="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line>'
    };
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p[name] || p['file-text']}</svg>`;
  }

  function renderMarkdownInline(text) {
    const safe = esc(text || '');
    const lines = safe.split('\n');
    let inList = false;
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];
      // inline formatting
      line = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      line = line.replace(/\*(.+?)\*/g, '<em>$1</em>');
      line = line.replace(/`([^`]+)`/g, '<code class="ctd-inline-code">$1</code>');
      line = line.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, lbl, rawUrl) => {
        const clean = sanitizeUrl(rawUrl.replace(/&amp;/g, '&'));
        if (!clean) return lbl;
        return `<a href="${esc(clean)}" target="_blank" rel="noopener noreferrer">${lbl}</a>`;
      });
      const liMatch = line.match(/^\s*[-*]\s+(.*)$/);
      if (liMatch) {
        if (!inList) { out.push('<ul>'); inList = true; }
        out.push(`<li>${liMatch[1]}</li>`);
      } else {
        if (inList) { out.push('</ul>'); inList = false; }
        if (/^\s*###\s+(.*)$/.test(line)) out.push(`<h4>${line.replace(/^\s*###\s+/, '')}</h4>`);
        else if (/^\s*##\s+(.*)$/.test(line)) out.push(`<h3>${line.replace(/^\s*##\s+/, '')}</h3>`);
        else if (/^\s*#\s+(.*)$/.test(line)) out.push(`<h2>${line.replace(/^\s*#\s+/, '')}</h2>`);
        else if (line.trim() === '') out.push('<div class="ctd-md-spacer"></div>');
        else out.push(`<p>${line}</p>`);
      }
    }
    if (inList) out.push('</ul>');
    return out.join('');
  }

  function makeBlock(type, overrides) {
    const base = { id: uid('blk'), type };
    if (type === 'heading') Object.assign(base, { level: 2, text: 'Новый раздел' });
    else if (type === 'text') Object.assign(base, { body: '' });
    else if (type === 'callout') Object.assign(base, { tone: 'info', icon: 'ℹ️', title: 'Заметка', body: '' });
    else if (type === 'checklist') Object.assign(base, { title: 'Чек-лист', items: [{ id: uid('ci'), text: 'Первый пункт', done: false }] });
    else if (type === 'table') Object.assign(base, { title: '', columns: ['Название', 'Статус', 'Значение'], rows: [['Пункт 1', 'В работе', '10']], showTotals: false });
    else if (type === 'metrics') Object.assign(base, { items: [{ label: 'Метрика 1', value: '0', delta: '', color: '#5f55ee' }, { label: 'Метрика 2', value: '0', delta: '', color: '#10b981' }] });
    else if (type === 'code') Object.assign(base, { lang: 'bash', code: '' });
    else if (type === 'links') Object.assign(base, { title: 'Ссылки и ресурсы', items: [] });
    else if (type === 'files') Object.assign(base, { title: 'Файлы и изображения', items: [] });
    else if (type === 'tasks_ref') Object.assign(base, { title: 'Связанные задачи', taskIds: [] });
    else if (type === 'quote') Object.assign(base, { text: '', author: '' });
    else if (type === 'divider') Object.assign(base, {});
    return Object.assign(base, overrides || {});
  }

  function makeDefaultDoc(opts) {
    const now = nowIso();
    const firstPage = {
      id: uid('pg'),
      title: 'Главная страница',
      icon: '📄',
      blocks: Array.isArray(opts && opts.blocks) ? opts.blocks : [
        makeBlock('callout', { tone: 'info', icon: '📝', title: 'Начните заполнять документ', body: 'Добавляйте любые блоки ниже: текст, таблицы, KPI-метрики, чек-листы, код, файлы и ссылки на задачи.' }),
        makeBlock('text', { body: '' })
      ]
    };
    return {
      id: uid('doc'),
      title: (opts && opts.title) || 'Новый документ',
      icon: (opts && opts.icon) || '📄',
      cover: (opts && opts.cover) || '',
      status: (opts && opts.status) || 'active',
      tags: Array.isArray(opts && opts.tags) ? opts.tags.slice() : [],
      docFolderId: (opts && opts.docFolderId) || '',
      scopeKey: (opts && opts.scopeKey) || '',
      spaceId: (opts && opts.spaceId) || null,
      folderIdRef: (opts && opts.folderIdRef) || null,
      listId: (opts && opts.listId) || null,
      viewId: (opts && opts.viewId) || null,
      authorId: (opts && opts.authorId) || '',
      createdAt: now,
      updatedAt: now,
      starred: Boolean(opts && opts.starred),
      wide: Boolean(opts && opts.wide),
      activePageId: firstPage.id,
      pages: (opts && Array.isArray(opts.pages) && opts.pages.length) ? opts.pages : [firstPage]
    };
  }

  function makeDefaultSheet(opts) {
    const now = nowIso();
    const c1 = uid('col');
    const c2 = uid('col');
    const c3 = uid('col');
    const c4 = uid('col');
    const c5 = uid('col');
    const cols = (opts && Array.isArray(opts.columns) && opts.columns.length) ? opts.columns : [
      { id: c1, name: 'Название', type: 'text' },
      { id: c2, name: 'Статус', type: 'select', options: ['План', 'В работе', 'Готово', 'Пауза'] },
      { id: c3, name: 'Оценка (ч)', type: 'number' },
      { id: c4, name: 'Срок', type: 'date' },
      { id: c5, name: 'Готово', type: 'checkbox' }
    ];
    const rows = (opts && Array.isArray(opts.rows)) ? opts.rows : [
      { id: uid('row'), cells: { [c1]: 'Первая запись', [c2]: 'План', [c3]: '2', [c4]: '', [c5]: false } }
    ];
    return {
      id: uid('sht'),
      title: (opts && opts.title) || 'Новая таблица',
      icon: (opts && opts.icon) || '📊',
      status: (opts && opts.status) || 'active',
      tags: Array.isArray(opts && opts.tags) ? opts.tags.slice() : [],
      docFolderId: (opts && opts.docFolderId) || '',
      scopeKey: (opts && opts.scopeKey) || '',
      spaceId: (opts && opts.spaceId) || null,
      folderIdRef: (opts && opts.folderIdRef) || null,
      listId: (opts && opts.listId) || null,
      viewId: (opts && opts.viewId) || null,
      authorId: (opts && opts.authorId) || '',
      createdAt: now,
      updatedAt: now,
      starred: Boolean(opts && opts.starred),
      sortColId: '',
      sortDir: 'asc',
      searchQuery: '',
      showSummary: true,
      columns: cols,
      rows
    };
  }

  function makeDefaultListEnrichment() {
    return {
      collapsed: true,
      expandedFull: false,
      status: 'active',
      ownerId: '',
      dueDate: '',
      priority: 'none',
      tags: [],
      bannerColor: '#5f55ee',
      summary: '',
      updatedAt: nowIso(),
      blocks: []
    };
  }

  function getDocStatusMeta(id) {
    return DOC_STATUSES.find((s) => s.id === id) || DOC_STATUSES[0];
  }

  function getListStatusMeta(id) {
    return LIST_STATUSES.find((s) => s.id === id) || LIST_STATUSES[1];
  }

  function getListPriorityMeta(id) {
    return LIST_PRIORITIES.find((s) => s.id === id) || LIST_PRIORITIES[0];
  }

  // =========================================================================
  // Config Initialization & Seeding
  // =========================================================================

  function ensureConfig(cfg, srv, currentUser) {
    if (!cfg || typeof cfg !== 'object') return;
    if (!cfg.listEnrichmentByListId || typeof cfg.listEnrichmentByListId !== 'object') cfg.listEnrichmentByListId = {};
    if (!Array.isArray(cfg.docs)) cfg.docs = [];
    if (!Array.isArray(cfg.sheets)) cfg.sheets = [];
    if (!Array.isArray(cfg.docFolders)) cfg.docFolders = [];
    if (!cfg.docsHubState || typeof cfg.docsHubState !== 'object') {
      cfg.docsHubState = {
        tab: 'all',
        folderId: 'all',
        spaceId: 'all',
        status: 'all',
        tag: '',
        onlyMine: false,
        search: '',
        sortBy: 'updatedAt',
        sortDir: 'desc',
        groupBy: 'none',
        layout: 'table',
        activeItem: null
      };
    }

    if (!cfg._docsSeeded) {
      const meId = (currentUser && currentUser.id) || '';
      const fSpecs = { id: 'df_specs', name: 'Спецификации и ТЗ', color: '#5f55ee' };
      const fTables = { id: 'df_tables', name: 'Таблицы и расчёты', color: '#10b981' };
      const fGuides = { id: 'df_guides', name: 'Гайды команды', color: '#3b82f6' };
      if (!cfg.docFolders.length) cfg.docFolders.push(fSpecs, fTables, fGuides);

      // Locate first task list
      let firstSp = null;
      let firstFl = null;
      let firstList = null;
      for (const sp of (srv && srv.spaces) || []) {
        for (const dl of sp.lists || []) {
          if (!firstList && (dl.type === 'dev-board' || !dl.type)) { firstSp = sp; firstFl = null; firstList = dl; }
        }
        for (const fl of sp.folders || []) {
          const lists = Array.isArray(fl.lists) ? fl.lists : (Array.isArray(fl.branches) ? fl.branches : []);
          for (const br of lists) {
            if (!firstList && (br.type === 'dev-board' || !br.type)) { firstSp = sp; firstFl = fl; firstList = br; }
          }
        }
      }

      if (firstList && !cfg.listEnrichmentByListId[firstList.id]) {
        cfg.listEnrichmentByListId[firstList.id] = {
          collapsed: true,
          expandedFull: false,
          status: 'active',
          ownerId: meId,
          dueDate: '',
          priority: 'high',
          tags: ['спринт', 'документация'],
          bannerColor: (firstSp && firstSp.color) || '#5f55ee',
          summary: 'Ключевые цели, метрики, чек-лист DoD и ссылки по текущему листу.',
          updatedAt: nowIso(),
          blocks: [
            makeBlock('callout', {
              tone: 'purple',
              icon: '✨',
              title: 'Контекст листа',
              body: 'Здесь можно дополнять лист любыми материалами: таблицами, KPI, кодом, чек-листами, файлами, скриншотами и ссылками на задачи.'
            }),
            makeBlock('metrics', {
              items: [
                { label: 'Статус релиза', value: 'v0.35', delta: 'В работе', color: '#5f55ee' },
                { label: 'Готовность DoD', value: '66%', delta: '2 из 3', color: '#10b981' },
                { label: 'Фокус', value: 'High', delta: 'Спринт', color: '#f59e0b' }
              ]
            }),
            makeBlock('checklist', {
              title: 'Критерии готовности (DoD)',
              items: [
                { id: uid('ci'), text: 'Все ключевые задачи описаны и оценены', done: true },
                { id: uid('ci'), text: 'Связаны спецификации и таблицы расчётов', done: true },
                { id: uid('ci'), text: 'Проведено финальное ревью команды', done: false }
              ]
            }),
            makeBlock('links', {
              title: 'Быстрые ссылки',
              items: [
                { title: 'Репозиторий CRM Laconio', url: 'https://github.com/TheCrazyFun/crm-laconio', badge: 'GitHub' }
              ]
            })
          ]
        };
      }

      if (!cfg.docs.length) {
        const listDoc = makeDefaultDoc({
          title: 'Спецификация листа',
          icon: '📘',
          cover: COVER_PRESETS[1].id,
          status: 'active',
          tags: ['тз', 'архитектура'],
          docFolderId: fSpecs.id,
          scopeKey: firstList ? `list:${firstList.id}` : '',
          spaceId: firstSp ? firstSp.id : null,
          folderIdRef: firstFl ? firstFl.id : null,
          listId: firstList ? firstList.id : null,
          authorId: meId,
          starred: true,
          pages: [
            {
              id: uid('pg'),
              title: 'Обзор и цели',
              icon: '📘',
              blocks: [
                makeBlock('heading', { level: 2, text: 'Описание и задачи модуля' }),
                makeBlock('text', { body: 'Документ привязан к листу и доступен одновременно в **перечне видов листа** и в общем пространстве **«Документы и таблицы»**.' }),
                makeBlock('table', {
                  title: 'План этапов',
                  columns: ['Этап', 'Ответственный', 'Оценка (ч)', 'Статус'],
                  rows: [
                    ['Проектирование модели', 'Команда', '4', 'Готово'],
                    ['Редактор блоков и таблиц', 'Команда', '8', 'В работе'],
                    ['Тестирование и релиз', 'QA', '3', 'План']
                  ],
                  showTotals: true
                }),
                makeBlock('code', { lang: 'js', code: '// Пример структуры данных документа\n{\n  title: "Спецификация",\n  pages: [{ title: "Обзор", blocks: [...] }]\n}' })
              ]
            }
          ]
        });
        cfg.docs.push(listDoc);

        // Register view tab on the first list so user immediately sees Doc view in the List's Views Bar
        if (firstList) {
          if (!cfg.viewsByScope || typeof cfg.viewsByScope !== 'object') cfg.viewsByScope = {};
          const sk = `list:${firstList.id}`;
          if (Array.isArray(cfg.viewsByScope[sk]) && !cfg.viewsByScope[sk].some((v) => v.docId === listDoc.id)) {
            const vid = `v-doc-${Math.random().toString(36).slice(2, 7)}`;
            listDoc.viewId = vid;
            cfg.viewsByScope[sk].push({ id: vid, type: 'doc', name: listDoc.title, docId: listDoc.id, pinned: false, filters: { statuses: [], priorities: [], assignees: [], tags: [], source: 'all', dueFilter: 'all', hasSubtasks: false }, cardFields: {} });
          }
        }

        const standaloneDoc = makeDefaultDoc({
          title: 'Регламент работы с задачами и БЗ',
          icon: '📋',
          cover: COVER_PRESETS[2].id,
          status: 'active',
          tags: ['гайд', 'команда'],
          docFolderId: fGuides.id,
          authorId: meId,
          pages: [
            {
              id: uid('pg'),
              title: 'Основные правила',
              icon: '📋',
              blocks: [
                makeBlock('heading', { level: 2, text: 'Как вести листы и документы' }),
                makeBlock('text', { body: '- Используйте панель **«Материалы и инфо листа»** для краткого брифа, KPI и чек-листов.\n- Создавайте отдельные **Документы** и **Таблицы данных** через кнопку **«+ Вид»**.\n- Все файлы централизованно доступны и сортируются в разделе **«Документы и таблицы»**.' }),
                makeBlock('callout', { tone: 'tip', icon: '✅', title: 'Двусторонняя синхронизация', body: 'Любой документ, созданный в общем пространстве с привязкой к Листу, сразу появляется вкладкой в перечне видов этого Листа.' })
              ]
            },
            {
              id: uid('pg'),
              title: 'Шаблон оценки',
              icon: '⏱️',
              blocks: [
                makeBlock('heading', { level: 2, text: 'Критерии приоритета' }),
                makeBlock('quote', { text: 'Хорошо описанный лист экономит команде часы на уточнениях.', author: 'Hub Laconio' })
              ]
            }
          ]
        });
        cfg.docs.push(standaloneDoc);
      }

      if (!cfg.sheets.length) {
        const cName = uid('col');
        const cMod = uid('col');
        const cStat = uid('col');
        const cHrs = uid('col');
        const cDone = uid('col');
        const cUrl = uid('col');
        cfg.sheets.push(makeDefaultSheet({
          title: 'Реестр фич и оценок',
          icon: '📊',
          status: 'active',
          tags: ['оценки', 'план'],
          docFolderId: fTables.id,
          scopeKey: firstList ? `list:${firstList.id}` : '',
          spaceId: firstSp ? firstSp.id : null,
          folderIdRef: firstFl ? firstFl.id : null,
          listId: firstList ? firstList.id : null,
          authorId: meId,
          starred: true,
          columns: [
            { id: cName, name: 'Название', type: 'text' },
            { id: cMod, name: 'Модуль', type: 'tag' },
            { id: cStat, name: 'Статус', type: 'select', options: ['План', 'В работе', 'Ревью', 'Готово'] },
            { id: cHrs, name: 'Оценка (ч)', type: 'number' },
            { id: cDone, name: 'Готово', type: 'checkbox' },
            { id: cUrl, name: 'Ссылка', type: 'url' }
          ],
          rows: [
            { id: uid('row'), cells: { [cName]: 'Расширенная инфо-панель листа', [cMod]: 'tasks', [cStat]: 'Готово', [cHrs]: '6', [cDone]: true, [cUrl]: '' } },
            { id: uid('row'), cells: { [cName]: 'Документы в перечне видов', [cMod]: 'docs', [cStat]: 'В работе', [cHrs]: '8', [cDone]: false, [cUrl]: '' } },
            { id: uid('row'), cells: { [cName]: 'Каталог и сортировка документов', [cMod]: 'hub', [cStat]: 'План', [cHrs]: '5', [cDone]: false, [cUrl]: '' } }
          ]
        }));
      }

      cfg._docsSeeded = true;
    }
  }

  function getListEnrichment(cfg, listId) {
    if (!cfg.listEnrichmentByListId) cfg.listEnrichmentByListId = {};
    if (!cfg.listEnrichmentByListId[listId]) {
      cfg.listEnrichmentByListId[listId] = makeDefaultListEnrichment();
    }
    const en = cfg.listEnrichmentByListId[listId];
    if (!Array.isArray(en.blocks)) en.blocks = [];
    if (!Array.isArray(en.tags)) en.tags = [];
    return en;
  }

  function getBlocksTarget(targetType, targetId, pageId, cfg) {
    if (targetType === 'list') {
      const en = getListEnrichment(cfg, targetId);
      return { owner: en, blocks: en.blocks, isList: true };
    }
    if (targetType === 'doc') {
      const doc = (cfg.docs || []).find((d) => d.id === targetId);
      if (!doc) return null;
      if (!Array.isArray(doc.pages) || !doc.pages.length) {
        doc.pages = [{ id: uid('pg'), title: 'Главная страница', icon: '📄', blocks: [] }];
      }
      const pg = doc.pages.find((p) => p.id === (pageId || doc.activePageId)) || doc.pages[0];
      if (!Array.isArray(pg.blocks)) pg.blocks = [];
      return { owner: doc, page: pg, blocks: pg.blocks, isList: false };
    }
    return null;
  }

  function findDoc(cfg, docId) {
    return (cfg.docs || []).find((d) => d.id === docId) || null;
  }

  function findSheet(cfg, sheetId) {
    return (cfg.sheets || []).find((s) => s.id === sheetId) || null;
  }

  function getAllTaskTableViews(cfg, srv) {
    const out = [];
    const viewsByScope = (cfg && cfg.viewsByScope) || {};
    Object.keys(viewsByScope).forEach((sk) => {
      const arr = viewsByScope[sk];
      if (!Array.isArray(arr)) return;
      arr.forEach((vw) => {
        if (vw.type !== 'table') return;
        let locLabel = 'Все задачи';
        let spaceId = null;
        let folderId = null;
        let listId = null;
        if (sk.startsWith('space:')) {
          spaceId = sk.slice(6);
          const sp = ((srv && srv.spaces) || []).find((x) => x.id === spaceId);
          if (!sp) return;
          locLabel = sp.name;
        } else if (sk.startsWith('folder:')) {
          const parts = sk.split(':');
          spaceId = parts[1]; folderId = parts[2];
          const sp = ((srv && srv.spaces) || []).find((x) => x.id === spaceId);
          const fl = sp && (sp.folders || []).find((x) => x.id === folderId);
          if (!sp || !fl) return;
          locLabel = `${sp.name} / ${fl.name}`;
        } else if (sk.startsWith('list:')) {
          listId = sk.slice(5);
          let found = null;
          for (const sp of (srv && srv.spaces) || []) {
            for (const dl of sp.lists || []) if (dl.id === listId) found = { sp, fl: null, l: dl };
            for (const fl of sp.folders || []) {
              const ls = Array.isArray(fl.lists) ? fl.lists : (Array.isArray(fl.branches) ? fl.branches : []);
              for (const br of ls) if (br.id === listId) found = { sp, fl, l: br };
            }
          }
          if (!found) return;
          spaceId = found.sp.id;
          folderId = found.fl ? found.fl.id : null;
          locLabel = `${found.sp.name}${found.fl ? ' / ' + found.fl.name : ''} / ${found.l.name}`;
        }
        out.push({
          uid: `tt:${sk}:${vw.id}`,
          kind: 'task_table',
          viewId: vw.id,
          scopeKey: sk,
          spaceId,
          folderIdRef: folderId,
          listId,
          title: vw.name || 'Таблица задач',
          icon: '▦',
          location: locLabel,
          docFolderId: '',
          status: 'active',
          authorId: '',
          tags: ['таблица задач'],
          starred: false,
          createdAt: '',
          updatedAt: '',
          sizeValue: (srv.devTasks || []).length,
          sizeLabel: `${(srv.devTasks || []).length} задач`,
          snippet: 'Встроенная таблица задач со всеми полями и CSV-экспортом'
        });
      });
    });
    return out;
  }

  function getHubBadgeCount(api) {
    const cfg = api.getConfig();
    if (!cfg) return 0;
    const docsN = (cfg.docs || []).length;
    const sheetsN = (cfg.sheets || []).length;
    const enN = Object.values(cfg.listEnrichmentByListId || {}).filter((e) => e && ((e.blocks && e.blocks.length) || e.summary)).length;
    return docsN + sheetsN + enN;
  }

  function findScopeLabel(api, spaceId, listId) {
    const srv = api.getSrv();
    if (!srv) return 'Самостоятельный';
    if (listId) {
      const info = api.findListInfo(listId);
      if (info) return `${info.space.name}${info.folder ? ' / ' + info.folder.name : ''} / ${info.list.name}`;
    }
    if (spaceId) {
      const sp = (srv.spaces || []).find((s) => s.id === spaceId);
      if (sp) return sp.name;
    }
    return 'Самостоятельный';
  }

  function syncLinkedViewName(cfg, item, newName) {
    if (!item || !item.viewId || !item.scopeKey) return;
    const views = cfg.viewsByScope && cfg.viewsByScope[item.scopeKey];
    if (!Array.isArray(views)) return;
    const vw = views.find((v) => v.id === item.viewId);
    if (vw) vw.name = newName;
  }

  function bindItemToList(cfg, kind, itemId, targetListId, api) {
    const arr = kind === 'doc' ? cfg.docs : cfg.sheets;
    const item = arr.find((x) => x.id === itemId);
    if (!item) return;

    // Remove previous linked view tab if changing
    if (item.scopeKey && item.viewId && cfg.viewsByScope && Array.isArray(cfg.viewsByScope[item.scopeKey])) {
      cfg.viewsByScope[item.scopeKey] = cfg.viewsByScope[item.scopeKey].filter((v) => v.id !== item.viewId);
      if (cfg.activeViewByScope && cfg.activeViewByScope[item.scopeKey] === item.viewId) {
        const fallback = cfg.viewsByScope[item.scopeKey][0];
        if (fallback) cfg.activeViewByScope[item.scopeKey] = fallback.id;
      }
    }

    if (!targetListId) {
      item.scopeKey = '';
      item.spaceId = null;
      item.folderIdRef = null;
      item.listId = null;
      item.viewId = null;
      item.updatedAt = nowIso();
      return;
    }

    const info = api.findListInfo(targetListId);
    if (!info) return;
    const sk = `list:${info.list.id}`;
    item.scopeKey = sk;
    item.spaceId = info.space.id;
    item.folderIdRef = info.folder ? info.folder.id : null;
    item.listId = info.list.id;
    item.updatedAt = nowIso();

    if (!cfg.viewsByScope) cfg.viewsByScope = {};
    if (!Array.isArray(cfg.viewsByScope[sk])) cfg.viewsByScope[sk] = [];
    const vid = `v-${kind}-${Math.random().toString(36).slice(2, 7)}`;
    item.viewId = vid;
    cfg.viewsByScope[sk].push({
      id: vid,
      type: kind,
      name: item.title,
      docId: kind === 'doc' ? item.id : undefined,
      sheetId: kind === 'sheet' ? item.id : undefined,
      pinned: false,
      filters: { statuses: [], priorities: [], assignees: [], tags: [], source: 'all', dueFilter: 'all', hasSubtasks: false },
      cardFields: {}
    });
  }

  // =========================================================================
  // Block Rendering Engine (shared: List Enrichment & Document View)
  // =========================================================================

  function renderBlockControls(targetType, targetId, pageId, block, idx, total) {
    return `
      <div class="ctd-block-controls" data-ctd-stop="1">
        <span class="ctd-block-kind">${esc((BLOCK_CATALOG.find((b) => b.type === block.type) || {}).label || block.type)}</span>
        <button type="button" class="ctd-icon-btn" title="Поднять выше" ${idx === 0 ? 'disabled' : ''} data-ctd-act="blk-up" data-ctd-tt="${targetType}" data-ctd-tid="${esc(targetId)}" data-ctd-pid="${esc(pageId || '')}" data-ctd-bid="${esc(block.id)}">${svg('arrow-up', 12)}</button>
        <button type="button" class="ctd-icon-btn" title="Опустить ниже" ${idx === total - 1 ? 'disabled' : ''} data-ctd-act="blk-down" data-ctd-tt="${targetType}" data-ctd-tid="${esc(targetId)}" data-ctd-pid="${esc(pageId || '')}" data-ctd-bid="${esc(block.id)}">${svg('arrow-down', 12)}</button>
        <button type="button" class="ctd-icon-btn" title="Дублировать" data-ctd-act="blk-dup" data-ctd-tt="${targetType}" data-ctd-tid="${esc(targetId)}" data-ctd-pid="${esc(pageId || '')}" data-ctd-bid="${esc(block.id)}">${svg('copy', 12)}</button>
        <button type="button" class="ctd-icon-btn is-danger" title="Удалить блок" data-ctd-act="blk-del" data-ctd-tt="${targetType}" data-ctd-tid="${esc(targetId)}" data-ctd-pid="${esc(pageId || '')}" data-ctd-bid="${esc(block.id)}">${svg('trash', 12)}</button>
      </div>`;
  }

  function renderSingleBlock(block, idx, total, ctxMeta, api) {
    const { targetType, targetId, pageId, readOnly } = ctxMeta;
    const baseAttrs = `data-ctd-tt="${targetType}" data-ctd-tid="${esc(targetId)}" data-ctd-pid="${esc(pageId || '')}" data-ctd-bid="${esc(block.id)}"`;
    const controls = readOnly ? '' : renderBlockControls(targetType, targetId, pageId, block, idx, total);
    let inner = '';

    if (block.type === 'heading') {
      const lvl = Number(block.level) || 2;
      if (readOnly) {
        inner = `<h${lvl} class="ctd-h ctd-h-${lvl}">${esc(block.text || 'Без заголовка')}</h${lvl}>`;
      } else {
        inner = `
          <div class="ctd-heading-row">
            <select class="ctd-mini-select" data-ctd-fld="blk-hlevel" ${baseAttrs}>
              <option value="1" ${lvl === 1 ? 'selected' : ''}>H1</option>
              <option value="2" ${lvl === 2 ? 'selected' : ''}>H2</option>
              <option value="3" ${lvl === 3 ? 'selected' : ''}>H3</option>
            </select>
            <input type="text" class="ctd-heading-input ctd-h-${lvl}" value="${esc(block.text || '')}" placeholder="Заголовок раздела..." data-ctd-inp="blk-htext" ${baseAttrs} />
          </div>`;
      }
    } else if (block.type === 'text') {
      const isPreview = readOnly || ui.textPreviewIds.has(block.id);
      inner = isPreview
        ? `<div class="ctd-md-view" ${readOnly ? '' : `data-ctd-act="blk-text-edit" ${baseAttrs} title="Нажмите, чтобы редактировать"`}>${block.body ? renderMarkdownInline(block.body) : `<span class="ctd-muted">Пустой текстовый блок — нажмите для ввода</span>`}</div>`
        : `<div class="ctd-text-editor-wrap">
             <textarea class="ctd-textarea" rows="3" placeholder="Текст с поддержкой **жирного**, *курсива*, \`кода\`, [ссылок](https://...) и списков (- пункт)..." data-ctd-inp="blk-text" ${baseAttrs}>${esc(block.body || '')}</textarea>
             <div class="ctd-text-bar">
               <span class="ctd-muted">Markdown: **жирный** · *курсив* · \`код\` · [текст](url) · - список</span>
               <button type="button" class="ctd-chip-btn" data-ctd-act="blk-text-preview" ${baseAttrs}>${svg('eye', 12)} Просмотр</button>
             </div>
           </div>`;
    } else if (block.type === 'callout') {
      const tone = block.tone || 'info';
      const toneMeta = CALLOUT_TONES.find((t) => t.id === tone) || CALLOUT_TONES[0];
      if (readOnly) {
        inner = `
          <div class="ctd-callout is-${esc(tone)}">
            <div class="ctd-callout-icon">${esc(block.icon || toneMeta.icon)}</div>
            <div class="ctd-callout-content">
              ${block.title ? `<div class="ctd-callout-title">${esc(block.title)}</div>` : ''}
              <div class="ctd-callout-body">${renderMarkdownInline(block.body || '')}</div>
            </div>
          </div>`;
      } else {
        inner = `
          <div class="ctd-callout is-${esc(tone)}">
            <div class="ctd-callout-icon">${esc(block.icon || toneMeta.icon)}</div>
            <div class="ctd-callout-content">
              <div class="ctd-callout-head">
                <input type="text" class="ctd-callout-title-inp" value="${esc(block.title || '')}" placeholder="Заголовок выноски..." data-ctd-inp="blk-callout-title" ${baseAttrs} />
                <select class="ctd-mini-select" data-ctd-fld="blk-callout-tone" ${baseAttrs}>
                  ${CALLOUT_TONES.map((t) => `<option value="${t.id}" ${tone === t.id ? 'selected' : ''}>${t.icon} ${t.label}</option>`).join('')}
                </select>
              </div>
              <textarea class="ctd-callout-body-inp" rows="2" placeholder="Текст заметки, предупреждения или контекста..." data-ctd-inp="blk-callout-body" ${baseAttrs}>${esc(block.body || '')}</textarea>
            </div>
          </div>`;
      }
    } else if (block.type === 'checklist') {
      const items = Array.isArray(block.items) ? block.items : [];
      const doneCnt = items.filter((i) => i.done).length;
      const pct = items.length ? Math.round((doneCnt / items.length) * 100) : 0;
      inner = `
        <div class="ctd-checklist">
          <div class="ctd-cl-head">
            ${readOnly
              ? `<strong>${esc(block.title || 'Чек-лист')}</strong>`
              : `<input type="text" class="ctd-subhead-inp" value="${esc(block.title || '')}" placeholder="Название чек-листа..." data-ctd-inp="blk-cl-title" ${baseAttrs} />`}
            <span class="ctd-cl-stat">${doneCnt}/${items.length} · ${pct}%</span>
          </div>
          <div class="ctd-cl-progress"><span style="width:${pct}%"></span></div>
          <div class="ctd-cl-items">
            ${items.map((it) => `
              <div class="ctd-cl-item ${it.done ? 'is-done' : ''}">
                <input type="checkbox" ${it.done ? 'checked' : ''} ${readOnly ? 'disabled' : ''} data-ctd-chk="blk-cl-toggle" data-ctd-item="${esc(it.id)}" ${baseAttrs} />
                ${readOnly
                  ? `<span>${esc(it.text)}</span>`
                  : `<input type="text" class="ctd-cl-text-inp" value="${esc(it.text || '')}" placeholder="Пункт чек-листа..." data-ctd-inp="blk-cl-text" data-ctd-item="${esc(it.id)}" ${baseAttrs} />
                     <button type="button" class="ctd-icon-btn is-danger" data-ctd-act="blk-cl-del" data-ctd-item="${esc(it.id)}" ${baseAttrs} title="Удалить пункт">${svg('close', 11)}</button>`}
              </div>`).join('')}
          </div>
          ${readOnly ? '' : `
            <form class="ctd-inline-add" data-ctd-form="blk-cl-add" ${baseAttrs}>
              <input type="text" placeholder="+ Добавить пункт и нажать Enter..." />
              <button type="submit" class="ctd-chip-btn">Добавить</button>
            </form>`}
        </div>`;
    } else if (block.type === 'table') {
      const cols = Array.isArray(block.columns) ? block.columns : ['Колонка 1', 'Колонка 2'];
      const rows = Array.isArray(block.rows) ? block.rows : [];
      const colSums = cols.map((_, ci) => {
        let hasNum = false;
        let sum = 0;
        rows.forEach((r) => {
          const raw = String((r && r[ci]) || '').replace(',', '.').trim();
          if (raw !== '' && !isNaN(Number(raw))) { hasNum = true; sum += Number(raw); }
        });
        return hasNum ? (Math.round(sum * 100) / 100) : null;
      });
      inner = `
        <div class="ctd-mini-table-wrap">
          <div class="ctd-mini-table-bar">
            ${readOnly
              ? `<strong>${esc(block.title || 'Таблица')}</strong>`
              : `<input type="text" class="ctd-subhead-inp" value="${esc(block.title || '')}" placeholder="Название таблицы (необязательно)..." data-ctd-inp="blk-tbl-title" ${baseAttrs} />`}
            ${readOnly ? '' : `
              <div class="ctd-row-actions">
                <label class="ctd-tiny-chk"><input type="checkbox" ${block.showTotals ? 'checked' : ''} data-ctd-chk="blk-tbl-totals" ${baseAttrs} /> Итоги</label>
                <button type="button" class="ctd-chip-btn" data-ctd-act="blk-tbl-add-col" ${baseAttrs}>+ Колонка</button>
                <button type="button" class="ctd-chip-btn" data-ctd-act="blk-tbl-add-row" ${baseAttrs}>+ Строка</button>
              </div>`}
          </div>
          <div class="ctd-table-scroll">
            <table class="ctd-mini-table">
              <thead>
                <tr>
                  ${cols.map((cn, ci) => `
                    <th>
                      ${readOnly
                        ? esc(cn)
                        : `<div class="ctd-th-edit">
                             <input type="text" value="${esc(cn)}" data-ctd-inp="blk-tbl-col" data-ctd-ci="${ci}" ${baseAttrs} />
                             ${cols.length > 1 ? `<button type="button" class="ctd-th-del" title="Удалить колонку" data-ctd-act="blk-tbl-del-col" data-ctd-ci="${ci}" ${baseAttrs}>×</button>` : ''}
                           </div>`}
                    </th>`).join('')}
                  ${readOnly ? '' : `<th class="ctd-th-act"></th>`}
                </tr>
              </thead>
              <tbody>
                ${rows.map((r, ri) => `
                  <tr>
                    ${cols.map((_, ci) => `
                      <td>
                        ${readOnly
                          ? esc((r && r[ci]) || '')
                          : `<input type="text" class="ctd-cell-inp" value="${esc((r && r[ci]) || '')}" data-ctd-inp="blk-tbl-cell" data-ctd-ri="${ri}" data-ctd-ci="${ci}" ${baseAttrs} />`}
                      </td>`).join('')}
                    ${readOnly ? '' : `<td class="ctd-td-act"><button type="button" class="ctd-icon-btn is-danger" data-ctd-act="blk-tbl-del-row" data-ctd-ri="${ri}" ${baseAttrs} title="Удалить строку">${svg('close', 11)}</button></td>`}
                  </tr>`).join('')}
              </tbody>
              ${block.showTotals ? `
                <tfoot>
                  <tr>
                    ${cols.map((_, ci) => `<td>${ci === 0 && colSums[ci] === null ? '<strong>Итого</strong>' : (colSums[ci] !== null ? `<strong>${colSums[ci]}</strong>` : '—')}</td>`).join('')}
                    ${readOnly ? '' : '<td></td>'}
                  </tr>
                </tfoot>` : ''}
            </table>
          </div>
        </div>`;
    } else if (block.type === 'metrics') {
      const items = Array.isArray(block.items) ? block.items : [];
      inner = `
        <div class="ctd-kpi-grid">
          ${items.map((m, mi) => `
            <div class="ctd-kpi-card" style="--kpi-color:${esc(m.color || '#5f55ee')}">
              ${readOnly
                ? `<div class="ctd-kpi-label">${esc(m.label)}</div><div class="ctd-kpi-val">${esc(m.value)}</div><div class="ctd-kpi-delta">${esc(m.delta || '')}</div>`
                : `<div class="ctd-kpi-top">
                     <input type="text" class="ctd-kpi-label-inp" value="${esc(m.label || '')}" placeholder="Метрика..." data-ctd-inp="blk-kpi-f" data-ctd-mi="${mi}" data-ctd-mf="label" ${baseAttrs} />
                     <button type="button" class="ctd-icon-btn is-danger" data-ctd-act="blk-kpi-del" data-ctd-mi="${mi}" ${baseAttrs} title="Удалить">${svg('close', 11)}</button>
                   </div>
                   <input type="text" class="ctd-kpi-val-inp" value="${esc(m.value || '')}" placeholder="0" data-ctd-inp="blk-kpi-f" data-ctd-mi="${mi}" data-ctd-mf="value" ${baseAttrs} />
                   <input type="text" class="ctd-kpi-delta-inp" value="${esc(m.delta || '')}" placeholder="Пояснение / +12%" data-ctd-inp="blk-kpi-f" data-ctd-mi="${mi}" data-ctd-mf="delta" ${baseAttrs} />`}
            </div>`).join('')}
          ${readOnly ? '' : `<button type="button" class="ctd-kpi-add" data-ctd-act="blk-kpi-add" ${baseAttrs}>${svg('plus', 14)} Метрика</button>`}
        </div>`;
    } else if (block.type === 'code') {
      const langs = ['bash', 'js', 'ts', 'json', 'sql', 'yaml', 'css', 'html', 'text'];
      inner = `
        <div class="ctd-code-block">
          <div class="ctd-code-head">
            ${readOnly
              ? `<span class="ctd-code-lang">${esc(block.lang || 'text')}</span>`
              : `<select class="ctd-mini-select" data-ctd-fld="blk-code-lang" ${baseAttrs}>
                   ${langs.map((l) => `<option value="${l}" ${(block.lang || 'text') === l ? 'selected' : ''}>${l}</option>`).join('')}
                 </select>`}
            <button type="button" class="ctd-chip-btn" data-ctd-act="blk-code-copy" ${baseAttrs}>${svg('copy', 12)} Копировать</button>
          </div>
          ${readOnly
            ? `<pre class="ctd-code-pre"><code>${esc(block.code || '')}</code></pre>`
            : `<textarea class="ctd-code-ta" rows="4" spellcheck="false" placeholder="Вставьте код, JSON, SQL или команду..." data-ctd-inp="blk-code-body" ${baseAttrs}>${esc(block.code || '')}</textarea>`}
        </div>`;
    } else if (block.type === 'links') {
      const items = Array.isArray(block.items) ? block.items : [];
      inner = `
        <div class="ctd-links-wrap">
          <div class="ctd-cl-head">
            ${readOnly
              ? `<strong>${esc(block.title || 'Ссылки')}</strong>`
              : `<input type="text" class="ctd-subhead-inp" value="${esc(block.title || '')}" placeholder="Заголовок блока ссылок..." data-ctd-inp="blk-links-title" ${baseAttrs} />`}
          </div>
          <div class="ctd-links-grid">
            ${items.map((lk, li) => {
              const safeHref = sanitizeUrl(lk.url);
              return `
                <div class="ctd-link-card">
                  <div class="ctd-link-info">
                    ${safeHref
                      ? `<a href="${esc(safeHref)}" target="_blank" rel="noopener noreferrer" class="ctd-link-title">${esc(lk.title || lk.url)} ${svg('external', 11)}</a>`
                      : `<span class="ctd-link-title">${esc(lk.title || lk.url)}</span>`}
                    <span class="ctd-link-url">${esc(lk.url)}</span>
                  </div>
                  ${lk.badge ? `<span class="ctd-badge">${esc(lk.badge)}</span>` : ''}
                  ${readOnly ? '' : `<button type="button" class="ctd-icon-btn is-danger" data-ctd-act="blk-link-del" data-ctd-li="${li}" ${baseAttrs}>${svg('close', 11)}</button>`}
                </div>`;
            }).join('') || `<span class="ctd-muted">Ссылки пока не добавлены</span>`}
          </div>
          ${readOnly ? '' : `
            <form class="ctd-inline-add is-multi" data-ctd-form="blk-link-add" ${baseAttrs}>
              <input type="text" name="title" placeholder="Название" />
              <input type="text" name="url" placeholder="https://..." required />
              <input type="text" name="badge" placeholder="Тег" style="max-width:90px" />
              <button type="submit" class="ctd-chip-btn">+ Ссылка</button>
            </form>`}
        </div>`;
    } else if (block.type === 'files') {
      const items = Array.isArray(block.items) ? block.items : [];
      const showUrlForm = ui.fileUrlFormBlockId === block.id;
      inner = `
        <div class="ctd-files-wrap">
          <div class="ctd-cl-head">
            ${readOnly
              ? `<strong>${esc(block.title || 'Файлы и изображения')}</strong>`
              : `<input type="text" class="ctd-subhead-inp" value="${esc(block.title || '')}" placeholder="Заголовок вложений..." data-ctd-inp="blk-files-title" ${baseAttrs} />`}
            ${readOnly ? '' : `
              <div class="ctd-row-actions">
                <label class="ctd-chip-btn ctd-upload-lbl">${svg('upload', 12)} Загрузить файл<input type="file" hidden data-ctd-file="blk-file-upload" ${baseAttrs} /></label>
                <button type="button" class="ctd-chip-btn" data-ctd-act="blk-file-url-toggle" ${baseAttrs}>+ По URL</button>
              </div>`}
          </div>
          ${showUrlForm && !readOnly ? `
            <form class="ctd-inline-add is-multi" data-ctd-form="blk-file-url-add" ${baseAttrs}>
              <input type="text" name="name" placeholder="Название файла или фото" required />
              <input type="text" name="url" placeholder="https://..." required />
              <select name="kind" class="ctd-mini-select"><option value="image">Изображение</option><option value="file">Файл</option></select>
              <button type="submit" class="ctd-chip-btn">Добавить</button>
            </form>` : ''}
          <div class="ctd-files-grid">
            ${items.map((fi, i) => {
              const safeSrc = sanitizeUrl(fi.url);
              if (fi.kind === 'image' && safeSrc) {
                return `
                  <div class="ctd-file-card is-image">
                    <img src="${esc(safeSrc)}" alt="${esc(fi.name)}" loading="lazy" />
                    <div class="ctd-file-cap">
                      <span title="${esc(fi.name)}">${esc(fi.name)}</span>
                      ${readOnly ? '' : `<button type="button" class="ctd-icon-btn is-danger" data-ctd-act="blk-file-del" data-ctd-fi="${i}" ${baseAttrs}>${svg('close', 11)}</button>`}
                    </div>
                  </div>`;
              }
              return `
                <div class="ctd-file-card">
                  <span class="ctd-file-ic">${svg('file-text', 16)}</span>
                  <div class="ctd-file-meta">
                    ${safeSrc
                      ? `<a href="${esc(safeSrc)}" download="${esc(fi.name)}" target="_blank" rel="noopener noreferrer">${esc(fi.name)}</a>`
                      : `<span>${esc(fi.name)}</span>`}
                    <small>${esc(fi.sizeLabel || 'Файл')}</small>
                  </div>
                  ${readOnly ? '' : `<button type="button" class="ctd-icon-btn is-danger" data-ctd-act="blk-file-del" data-ctd-fi="${i}" ${baseAttrs}>${svg('close', 11)}</button>`}
                </div>`;
            }).join('') || `<span class="ctd-muted">Перетащите или загрузите файл/скриншот (до 1.5 МБ) либо добавьте ссылку</span>`}
          </div>
        </div>`;
    } else if (block.type === 'tasks_ref') {
      const srv = api.getSrv();
      const allTasks = (srv && srv.devTasks) || [];
      const linkedIds = Array.isArray(block.taskIds) ? block.taskIds : [];
      const pickerOpen = ui.taskPickerBlockId === block.id;
      inner = `
        <div class="ctd-tasks-ref">
          <div class="ctd-cl-head">
            ${readOnly
              ? `<strong>${esc(block.title || 'Связанные задачи')}</strong>`
              : `<input type="text" class="ctd-subhead-inp" value="${esc(block.title || '')}" placeholder="Связанные задачи..." data-ctd-inp="blk-tref-title" ${baseAttrs} />`}
            ${readOnly ? '' : `<button type="button" class="ctd-chip-btn" data-ctd-act="blk-tref-picker" ${baseAttrs}>${pickerOpen ? 'Скрыть список' : '+ Привязать задачу'}</button>`}
          </div>
          <div class="ctd-tref-list">
            ${linkedIds.map((tid) => {
              const tk = allTasks.find((x) => x.id === tid);
              if (!tk) return '';
              const st = api.getStatusMeta(tk.status);
              const u = api.getUser(tk.assigneeId);
              return `
                <div class="ctd-tref-row">
                  <span class="ctd-dot" style="background:${esc(st.color)}" title="${esc(st.title)}"></span>
                  <span class="ctd-tref-code">${esc(tk.code || '')}</span>
                  <button type="button" class="ctd-tref-link" data-ctd-act="open-task" data-ctd-task-id="${esc(tk.id)}">${esc(tk.title)}</button>
                  <span class="ctd-tref-status" style="color:${esc(st.color)}">${esc(st.title)}</span>
                  ${tk.assigneeId ? api.avatarHtml(u, true) : ''}
                  ${readOnly ? '' : `<button type="button" class="ctd-icon-btn is-danger" data-ctd-act="blk-tref-rm" data-ctd-task-id="${esc(tk.id)}" ${baseAttrs}>${svg('close', 11)}</button>`}
                </div>`;
            }).join('') || `<span class="ctd-muted">Нет привязанных задач</span>`}
          </div>
          ${pickerOpen && !readOnly ? `
            <div class="ctd-tref-picker">
              ${allTasks.slice(0, 24).map((tk) => {
                const active = linkedIds.includes(tk.id);
                const st = api.getStatusMeta(tk.status);
                return `<button type="button" class="ctd-tref-opt ${active ? 'is-active' : ''}" data-ctd-act="blk-tref-toggle" data-ctd-task-id="${esc(tk.id)}" ${baseAttrs}>
                  <span class="ctd-dot" style="background:${esc(st.color)}"></span>
                  <span class="ctd-tref-code">${esc(tk.code || '')}</span>
                  <span class="ctd-tref-opt-title">${esc(tk.title)}</span>
                  ${active ? '<span>✓</span>' : ''}
                </button>`;
              }).join('')}
            </div>` : ''}
        </div>`;
    } else if (block.type === 'quote') {
      inner = readOnly
        ? `<blockquote class="ctd-quote"><p>${esc(block.text || '')}</p>${block.author ? `<cite>— ${esc(block.author)}</cite>` : ''}</blockquote>`
        : `<blockquote class="ctd-quote is-edit">
             <textarea class="ctd-quote-inp" rows="2" placeholder="Цитата или ключевая мысль..." data-ctd-inp="blk-quote-text" ${baseAttrs}>${esc(block.text || '')}</textarea>
             <input type="text" class="ctd-quote-author" value="${esc(block.author || '')}" placeholder="Автор / источник (необязательно)" data-ctd-inp="blk-quote-author" ${baseAttrs} />
           </blockquote>`;
    } else if (block.type === 'divider') {
      inner = `<hr class="ctd-divider" />`;
    }

    return `
      <div class="ctd-block is-${esc(block.type)}" id="ctd-blk-${esc(block.id)}">
        ${controls}
        <div class="ctd-block-body">${inner}</div>
      </div>`;
  }

  function renderPaletteAndTemplates(targetType, targetId, pageId) {
    const key = `${targetType}:${targetId}`;
    const palOpen = ui.paletteOpen === key;
    const tplOpen = ui.templateMenuOpen === key;
    return `
      <div class="ctd-add-bar">
        <button type="button" class="ctd-chip-btn is-primary" data-ctd-act="toggle-palette" data-ctd-tt="${targetType}" data-ctd-tid="${esc(targetId)}" data-ctd-pid="${esc(pageId || '')}">
          ${svg('plus', 12)} Добавить блок
        </button>
        <button type="button" class="ctd-chip-btn" data-ctd-act="toggle-tpl" data-ctd-tt="${targetType}" data-ctd-tid="${esc(targetId)}" data-ctd-pid="${esc(pageId || '')}">
          ${svg('sparkles', 12)} Шаблон
        </button>
      </div>
      ${palOpen ? `
        <div class="ctd-palette">
          ${BLOCK_CATALOG.map((b) => `
            <button type="button" class="ctd-palette-item" data-ctd-act="blk-add" data-ctd-btype="${b.type}" data-ctd-tt="${targetType}" data-ctd-tid="${esc(targetId)}" data-ctd-pid="${esc(pageId || '')}">
              <span class="ctd-palette-ic">${b.short}</span>
              <span>${esc(b.label)}</span>
            </button>`).join('')}
        </div>` : ''}
      ${tplOpen ? `
        <div class="ctd-tpl-grid">
          ${TEMPLATES.map((tp) => `
            <button type="button" class="ctd-tpl-card" data-ctd-act="apply-tpl" data-ctd-tpl="${tp.id}" data-ctd-tt="${targetType}" data-ctd-tid="${esc(targetId)}" data-ctd-pid="${esc(pageId || '')}">
              <strong>${esc(tp.label)}</strong>
              <span>${esc(tp.desc)}</span>
            </button>`).join('')}
        </div>` : ''}`;
  }

  // =========================================================================
  // 1) List Enrichment Panel (shown above Tasks on any List scope)
  // =========================================================================

  function renderListEnrichmentHtml(listInfo, api) {
    if (!listInfo || !listInfo.list) return '';
    const cfg = api.getConfig();
    const en = getListEnrichment(cfg, listInfo.list.id);
    const stMeta = getListStatusMeta(en.status);
    const prMeta = getListPriorityMeta(en.priority);
    const owner = en.ownerId ? api.getUser(en.ownerId) : null;
    const users = api.getHumanUsers ? api.getHumanUsers() : [];
    const blockCount = (en.blocks || []).length;
    const tagKey = `list:${listInfo.list.id}`;

    const summarySnippet = en.summary
      ? `<span class="ctd-list-summary-preview">${esc(en.summary)}</span>`
      : '';

    return `
      <section class="ctd-list-panel ${en.collapsed ? 'is-collapsed' : ''} ${en.expandedFull ? 'is-full' : ''}" style="--ctd-accent:${esc(en.bannerColor || '#5f55ee')}">
        <div class="ctd-list-bar">
          <button type="button" class="ctd-list-toggle" data-ctd-act="list-toggle" data-ctd-lid="${esc(listInfo.list.id)}">
            <span class="ctd-chev ${en.collapsed ? 'is-closed' : ''}">${svg('chevron-down', 13)}</span>
            <span class="ctd-list-bar-title">Материалы и инфо листа</span>
            <span class="ctd-count-pill">${blockCount}</span>
            <span class="ctd-status-pill" style="--st-color:${esc(stMeta.color)}">${esc(stMeta.label)}</span>
            ${owner ? `<span class="ctd-bar-owner" title="Ответственный: ${esc(owner.name)}">${api.avatarHtml(owner, true)}</span>` : ''}
            ${en.tags.slice(0, 3).map((tg) => `<span class="ctd-tag-chip">#${esc(tg)}</span>`).join('')}
            ${en.collapsed ? summarySnippet : ''}
          </button>
          <div class="ctd-list-bar-actions">
            <button type="button" class="ctd-chip-btn" data-ctd-act="list-quick-block" data-ctd-lid="${esc(listInfo.list.id)}" title="Добавить информационный блок">${svg('plus', 11)} <span>Блок</span></button>
            <button type="button" class="ctd-chip-btn" data-ctd-act="list-new-doc" data-ctd-lid="${esc(listInfo.list.id)}" title="Создать документ в видах этого листа">${svg('file-text', 11)} <span>Документ</span></button>
            <button type="button" class="ctd-chip-btn" data-ctd-act="list-new-sheet" data-ctd-lid="${esc(listInfo.list.id)}" title="Создать таблицу данных в видах этого листа">${svg('spreadsheet', 11)} <span>Таблица</span></button>
            ${!en.collapsed ? `
              <button type="button" class="ctd-icon-btn" data-ctd-act="list-full-toggle" data-ctd-lid="${esc(listInfo.list.id)}" title="${en.expandedFull ? 'Компактная высота' : 'Развернуть полностью'}">
                ${svg(en.expandedFull ? 'minimize' : 'maximize', 13)}
              </button>` : ''}
          </div>
        </div>
        ${en.collapsed ? '' : `
          <div class="ctd-list-body">
            <div class="ctd-list-meta">
              <div class="ctd-meta-field">
                <label>Статус листа</label>
                <select class="ctd-mini-select" data-ctd-fld="list-status" data-ctd-lid="${esc(listInfo.list.id)}">
                  ${LIST_STATUSES.map((s) => `<option value="${s.id}" ${en.status === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
                </select>
              </div>
              <div class="ctd-meta-field">
                <label>Ответственный</label>
                <select class="ctd-mini-select" data-ctd-fld="list-owner" data-ctd-lid="${esc(listInfo.list.id)}">
                  <option value="">Не назначен</option>
                  ${users.map((u) => `<option value="${esc(u.id)}" ${en.ownerId === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}
                </select>
              </div>
              <div class="ctd-meta-field">
                <label>Дедлайн</label>
                <input type="date" class="ctd-mini-input" value="${esc(en.dueDate || '')}" data-ctd-fld="list-due" data-ctd-lid="${esc(listInfo.list.id)}" />
              </div>
              <div class="ctd-meta-field">
                <label>Приоритет</label>
                <select class="ctd-mini-select" style="color:${esc(prMeta.color)}" data-ctd-fld="list-priority" data-ctd-lid="${esc(listInfo.list.id)}">
                  ${LIST_PRIORITIES.map((p) => `<option value="${p.id}" ${en.priority === p.id ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}
                </select>
              </div>
              <div class="ctd-meta-field is-color">
                <label>Акцент</label>
                <input type="color" class="ctd-color-inp" value="${esc(en.bannerColor || '#5f55ee')}" data-ctd-fld="list-color" data-ctd-lid="${esc(listInfo.list.id)}" />
              </div>
            </div>
            <div class="ctd-list-summary-row">
              <input type="text" class="ctd-summary-inp" value="${esc(en.summary || '')}" placeholder="Краткое резюме / цель листа..." data-ctd-inp="list-summary" data-ctd-lid="${esc(listInfo.list.id)}" />
              <div class="ctd-tags-editor">
                ${en.tags.map((tg) => `<span class="ctd-tag-chip is-rm">#${esc(tg)} <button type="button" data-ctd-act="list-tag-rm" data-ctd-lid="${esc(listInfo.list.id)}" data-ctd-tag="${esc(tg)}">×</button></span>`).join('')}
                ${ui.tagInputOpen === tagKey
                  ? `<form class="ctd-tag-form" data-ctd-form="list-tag-add" data-ctd-lid="${esc(listInfo.list.id)}"><input type="text" placeholder="тег + Enter" autoFocus /></form>`
                  : `<button type="button" class="ctd-chip-btn" data-ctd-act="tag-input-open" data-ctd-key="${esc(tagKey)}">+ Тег</button>`}
              </div>
            </div>
            <div class="ctd-blocks-stack">
              ${(en.blocks || []).map((b, i, arr) => renderSingleBlock(b, i, arr.length, { targetType: 'list', targetId: listInfo.list.id, pageId: '', readOnly: false }, api)).join('') ||
                `<div class="ctd-empty-hint">Пока нет блоков. Добавьте текст, таблицу, чек-лист, KPI, код, ссылки, файлы или примените готовый шаблон.</div>`}
            </div>
            ${renderPaletteAndTemplates('list', listInfo.list.id, '')}
          </div>`}
      </section>`;
  }

  // =========================================================================
  // 2) Document View Editor (used as a View Tab OR inside Docs Hub)
  // =========================================================================

  function renderDocViewHtml(viewOrDocId, scope, api, opts) {
    const cfg = api.getConfig();
    const docId = typeof viewOrDocId === 'string' ? viewOrDocId : (viewOrDocId && viewOrDocId.docId);
    let doc = findDoc(cfg, docId);
    if (!doc) {
      doc = makeDefaultDoc({
        title: (viewOrDocId && viewOrDocId.name) || 'Новый документ',
        scopeKey: api.scopeKey(scope),
        spaceId: scope && scope.spaceId,
        folderIdRef: scope && scope.folderId,
        listId: scope && scope.listId,
        viewId: typeof viewOrDocId === 'object' ? viewOrDocId.id : null,
        authorId: (api.getCurrentUser() || {}).id || ''
      });
      cfg.docs.push(doc);
      if (typeof viewOrDocId === 'object' && viewOrDocId) viewOrDocId.docId = doc.id;
      api.saveAll(true);
    }

    if (!Array.isArray(doc.pages) || !doc.pages.length) {
      doc.pages = [{ id: uid('pg'), title: 'Главная страница', icon: '📄', blocks: [makeBlock('text', { body: '' })] }];
    }
    const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];
    doc.activePageId = activePage.id;
    const headings = (activePage.blocks || []).filter((b) => b.type === 'heading' && b.text);
    const folders = cfg.docFolders || [];
    const tagKey = `doc:${doc.id}`;
    const inHub = Boolean(opts && opts.inHub);
    const locLabel = doc.listId ? findScopeLabel(api, doc.spaceId, doc.listId) : '';

    return `
      <div class="ctd-doc-shell">
        <div class="ctd-doc-topbar">
          <div class="ctd-doc-topbar-left">
            ${inHub
              ? `<button type="button" class="ctd-chip-btn" data-ctd-act="hub-back">${svg('arrow-left', 13)} Все документы</button>`
              : `<button type="button" class="ctd-chip-btn" data-ctd-act="goto-hub" title="Открыть пространство «Документы и таблицы»">${svg('layers', 12)} В пространство</button>`}
            <button type="button" class="ctd-icon-btn" data-ctd-act="doc-toggle-outline" title="Показать/скрыть оглавление и страницы">${svg('sidebar', 14)}</button>
            <button type="button" class="ctd-icon-btn ${doc.starred ? 'is-fav' : ''}" data-ctd-act="doc-star" data-ctd-doc="${esc(doc.id)}" title="В избранное">${svg(doc.starred ? 'star-fill' : 'star', 14)}</button>
            <select class="ctd-mini-select" data-ctd-fld="doc-status" data-ctd-doc="${esc(doc.id)}">
              ${DOC_STATUSES.map((s) => `<option value="${s.id}" ${doc.status === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
            </select>
            <select class="ctd-mini-select" data-ctd-fld="doc-folder" data-ctd-doc="${esc(doc.id)}" title="Папка в пространстве документов">
              <option value="">Без папки</option>
              ${folders.map((f) => `<option value="${esc(f.id)}" ${doc.docFolderId === f.id ? 'selected' : ''}>📁 ${esc(f.name)}</option>`).join('')}
            </select>
            ${inHub && doc.listId ? `<button type="button" class="ctd-chip-btn" data-ctd-act="open-linked-list" data-ctd-list="${esc(doc.listId)}" data-ctd-view="${esc(doc.viewId || '')}" title="Открыть в листе">${svg('external', 12)} ${esc(locLabel)}</button>` : ''}
          </div>
          <div class="ctd-doc-topbar-right">
            <button type="button" class="ctd-chip-btn ${ui.docReadMode ? 'is-active' : ''}" data-ctd-act="doc-read-mode">${svg('eye', 12)} ${ui.docReadMode ? 'Чтение' : 'Редактор'}</button>
            <button type="button" class="ctd-chip-btn" data-ctd-act="doc-wide" data-ctd-doc="${esc(doc.id)}">${doc.wide ? 'Широкий' : 'Узкий'}</button>
            <button type="button" class="ctd-chip-btn" data-ctd-act="doc-export-md" data-ctd-doc="${esc(doc.id)}">${svg('download', 12)} .md</button>
          </div>
        </div>
        <div class="ctd-doc-main">
          ${ui.outlineCollapsed ? '' : `
            <aside class="ctd-doc-outline">
              <div class="ctd-outline-sec">
                <div class="ctd-outline-head">
                  <span>Страницы</span>
                  <button type="button" class="ctd-icon-btn" data-ctd-act="doc-add-page" data-ctd-doc="${esc(doc.id)}" title="Новая страница">${svg('plus', 12)}</button>
                </div>
                ${doc.pages.map((pg) => `
                  <div class="ctd-outline-item ${pg.id === activePage.id ? 'is-active' : ''}">
                    <button type="button" class="ctd-outline-btn" data-ctd-act="doc-select-page" data-ctd-doc="${esc(doc.id)}" data-ctd-pid="${esc(pg.id)}">
                      <span>${esc(pg.icon || '📄')}</span>
                      <span class="ctd-ellip">${esc(pg.title || 'Без названия')}</span>
                    </button>
                    ${doc.pages.length > 1 ? `<button type="button" class="ctd-icon-btn is-danger" data-ctd-act="doc-del-page" data-ctd-doc="${esc(doc.id)}" data-ctd-pid="${esc(pg.id)}" title="Удалить страницу">${svg('close', 10)}</button>` : ''}
                  </div>`).join('')}
              </div>
              ${headings.length ? `
                <div class="ctd-outline-sec">
                  <div class="ctd-outline-head"><span>Оглавление</span></div>
                  ${headings.map((h) => `<button type="button" class="ctd-toc-link is-l${h.level || 2}" data-ctd-act="scroll-blk" data-ctd-bid="${esc(h.id)}">${esc(h.text)}</button>`).join('')}
                </div>` : ''}
            </aside>`}
          <div class="ctd-doc-scroller">
            <article class="ctd-doc-paper ${doc.wide ? 'is-wide' : ''}">
              ${doc.cover ? `<div class="ctd-doc-cover" style="background:${esc(doc.cover)}"></div>` : ''}
              <div class="ctd-doc-style-row">
                <div class="ctd-emoji-strip">
                  ${ICON_PRESETS.slice(0, 8).map((ic) => `<button type="button" class="ctd-emoji-btn ${doc.icon === ic ? 'is-active' : ''}" data-ctd-act="doc-icon" data-ctd-doc="${esc(doc.id)}" data-ctd-val="${ic}">${ic}</button>`).join('')}
                </div>
                <div class="ctd-cover-strip">
                  ${COVER_PRESETS.map((cp) => `<button type="button" class="ctd-cover-dot ${doc.cover === cp.id ? 'is-active' : ''}" style="background:${cp.id || 'var(--bg-subtle)'}" title="${esc(cp.label)}" data-ctd-act="doc-cover" data-ctd-doc="${esc(doc.id)}" data-ctd-val="${esc(cp.id)}"></button>`).join('')}
                </div>
              </div>
              <div class="ctd-doc-title-row">
                <span class="ctd-doc-big-ic">${esc(doc.icon || '📄')}</span>
                <input type="text" class="ctd-doc-title-inp" value="${esc(doc.title || '')}" placeholder="Название документа..." data-ctd-inp="doc-title" data-ctd-doc="${esc(doc.id)}" ${ui.docReadMode ? 'readonly' : ''} />
              </div>
              <div class="ctd-doc-meta-strip">
                <span class="ctd-muted">Обновлён: ${esc(formatDateTime(doc.updatedAt))}</span>
                <div class="ctd-tags-editor">
                  ${(doc.tags || []).map((tg) => `<span class="ctd-tag-chip is-rm">#${esc(tg)} ${ui.docReadMode ? '' : `<button type="button" data-ctd-act="doc-tag-rm" data-ctd-doc="${esc(doc.id)}" data-ctd-tag="${esc(tg)}">×</button>`}</span>`).join('')}
                  ${!ui.docReadMode ? (ui.tagInputOpen === tagKey
                    ? `<form class="ctd-tag-form" data-ctd-form="doc-tag-add" data-ctd-doc="${esc(doc.id)}"><input type="text" placeholder="тег + Enter" autoFocus /></form>`
                    : `<button type="button" class="ctd-chip-btn" data-ctd-act="tag-input-open" data-ctd-key="${esc(tagKey)}">+ Тег</button>`) : ''}
                </div>
              </div>
              ${doc.pages.length > 1 ? `
                <div class="ctd-page-title-row">
                  <span class="ctd-muted">Страница:</span>
                  <input type="text" class="ctd-page-title-inp" value="${esc(activePage.title || '')}" data-ctd-inp="doc-page-title" data-ctd-doc="${esc(doc.id)}" data-ctd-pid="${esc(activePage.id)}" ${ui.docReadMode ? 'readonly' : ''} />
                </div>` : ''}
              <div class="ctd-blocks-stack">
                ${(activePage.blocks || []).map((b, i, arr) => renderSingleBlock(b, i, arr.length, { targetType: 'doc', targetId: doc.id, pageId: activePage.id, readOnly: ui.docReadMode }, api)).join('')}
              </div>
              ${ui.docReadMode ? '' : renderPaletteAndTemplates('doc', doc.id, activePage.id)}
            </article>
          </div>
        </div>
      </div>`;
  }

  // =========================================================================
  // 3) Data Sheet View Editor (typed columns, sorting, search, totals, CSV)
  // =========================================================================

  function renderSheetViewHtml(viewOrSheetId, scope, api, opts) {
    const cfg = api.getConfig();
    const sheetId = typeof viewOrSheetId === 'string' ? viewOrSheetId : (viewOrSheetId && viewOrSheetId.sheetId);
    let sheet = findSheet(cfg, sheetId);
    if (!sheet) {
      sheet = makeDefaultSheet({
        title: (viewOrSheetId && viewOrSheetId.name) || 'Новая таблица',
        scopeKey: api.scopeKey(scope),
        spaceId: scope && scope.spaceId,
        folderIdRef: scope && scope.folderId,
        listId: scope && scope.listId,
        viewId: typeof viewOrSheetId === 'object' ? viewOrSheetId.id : null,
        authorId: (api.getCurrentUser() || {}).id || ''
      });
      cfg.sheets.push(sheet);
      if (typeof viewOrSheetId === 'object' && viewOrSheetId) viewOrSheetId.sheetId = sheet.id;
      api.saveAll(true);
    }

    const cols = sheet.columns || [];
    const q = (sheet.searchQuery || '').trim().toLowerCase();
    let rows = (sheet.rows || []).slice();
    if (q) {
      rows = rows.filter((r) => cols.some((c) => String((r.cells && r.cells[c.id]) || '').toLowerCase().includes(q)));
    }
    if (sheet.sortColId) {
      const sortCol = cols.find((c) => c.id === sheet.sortColId);
      const dir = sheet.sortDir === 'desc' ? -1 : 1;
      rows.sort((a, b) => {
        const va = a.cells ? a.cells[sheet.sortColId] : '';
        const vb = b.cells ? b.cells[sheet.sortColId] : '';
        if (sortCol && sortCol.type === 'number') return ((Number(va) || 0) - (Number(vb) || 0)) * dir;
        if (sortCol && sortCol.type === 'checkbox') return ((va ? 1 : 0) - (vb ? 1 : 0)) * dir;
        return String(va || '').localeCompare(String(vb || ''), 'ru') * dir;
      });
    }

    const folders = cfg.docFolders || [];
    const inHub = Boolean(opts && opts.inHub);
    const locLabel = sheet.listId ? findScopeLabel(api, sheet.spaceId, sheet.listId) : '';

    return `
      <div class="ctd-sheet-shell">
        <div class="ctd-doc-topbar">
          <div class="ctd-doc-topbar-left">
            ${inHub
              ? `<button type="button" class="ctd-chip-btn" data-ctd-act="hub-back">${svg('arrow-left', 13)} Все документы</button>`
              : `<button type="button" class="ctd-chip-btn" data-ctd-act="goto-hub">${svg('layers', 12)} В пространство</button>`}
            <button type="button" class="ctd-icon-btn ${sheet.starred ? 'is-fav' : ''}" data-ctd-act="sheet-star" data-ctd-sheet="${esc(sheet.id)}" title="В избранное">${svg(sheet.starred ? 'star-fill' : 'star', 14)}</button>
            <input type="text" class="ctd-sheet-title-inp" value="${esc(sheet.title || '')}" placeholder="Название таблицы..." data-ctd-inp="sheet-title" data-ctd-sheet="${esc(sheet.id)}" />
            <select class="ctd-mini-select" data-ctd-fld="sheet-status" data-ctd-sheet="${esc(sheet.id)}">
              ${DOC_STATUSES.map((s) => `<option value="${s.id}" ${sheet.status === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
            </select>
            <select class="ctd-mini-select" data-ctd-fld="sheet-folder" data-ctd-sheet="${esc(sheet.id)}">
              <option value="">Без папки</option>
              ${folders.map((f) => `<option value="${esc(f.id)}" ${sheet.docFolderId === f.id ? 'selected' : ''}>📁 ${esc(f.name)}</option>`).join('')}
            </select>
            ${inHub && sheet.listId ? `<button type="button" class="ctd-chip-btn" data-ctd-act="open-linked-list" data-ctd-list="${esc(sheet.listId)}" data-ctd-view="${esc(sheet.viewId || '')}">${svg('external', 12)} ${esc(locLabel)}</button>` : ''}
          </div>
          <div class="ctd-doc-topbar-right">
            <div class="ctd-search-box">
              ${svg('search', 12)}
              <input type="text" id="ctd-sheet-search" value="${esc(sheet.searchQuery || '')}" placeholder="Поиск по таблице..." data-ctd-inp="sheet-search" data-ctd-sheet="${esc(sheet.id)}" />
            </div>
            <label class="ctd-tiny-chk"><input type="checkbox" ${sheet.showSummary ? 'checked' : ''} data-ctd-chk="sheet-summary" data-ctd-sheet="${esc(sheet.id)}" /> Итоги</label>
            <button type="button" class="ctd-chip-btn" data-ctd-act="sheet-add-col" data-ctd-sheet="${esc(sheet.id)}">${svg('plus', 12)} Колонка</button>
            <button type="button" class="ctd-chip-btn is-primary" data-ctd-act="sheet-add-row" data-ctd-sheet="${esc(sheet.id)}">${svg('plus', 12)} Строка</button>
            <button type="button" class="ctd-chip-btn" data-ctd-act="sheet-export-csv" data-ctd-sheet="${esc(sheet.id)}">${svg('download', 12)} CSV</button>
          </div>
        </div>
        <div class="ctd-sheet-scroll">
          <table class="ctd-sheet-table">
            <thead>
              <tr>
                <th class="ctd-sh-num">#</th>
                ${cols.map((c) => {
                  const sorted = sheet.sortColId === c.id;
                  const cfgOpen = ui.editingColId === `${sheet.id}:${c.id}`;
                  return `
                    <th>
                      <div class="ctd-sh-th">
                        <button type="button" class="ctd-sh-sort-btn" data-ctd-act="sheet-sort" data-ctd-sheet="${esc(sheet.id)}" data-ctd-col="${esc(c.id)}">
                          <span>${esc(c.name)}</span>
                          <span class="ctd-sort-ind">${sorted ? (sheet.sortDir === 'asc' ? '↑' : '↓') : ''}</span>
                        </button>
                        <button type="button" class="ctd-icon-btn" data-ctd-act="sheet-col-cfg" data-ctd-sheet="${esc(sheet.id)}" data-ctd-col="${esc(c.id)}" title="Настроить колонку">${svg('settings', 11)}</button>
                      </div>
                      ${cfgOpen ? `
                        <div class="ctd-col-cfg">
                          <input type="text" value="${esc(c.name)}" data-ctd-inp="sheet-col-name" data-ctd-sheet="${esc(sheet.id)}" data-ctd-col="${esc(c.id)}" placeholder="Название" />
                          <select data-ctd-fld="sheet-col-type" data-ctd-sheet="${esc(sheet.id)}" data-ctd-col="${esc(c.id)}">
                            ${SHEET_COL_TYPES.map((tp) => `<option value="${tp.id}" ${c.type === tp.id ? 'selected' : ''}>${tp.label}</option>`).join('')}
                          </select>
                          ${c.type === 'select' ? `<input type="text" value="${esc((c.options || []).join(', '))}" placeholder="Варианты через запятую" data-ctd-fld="sheet-col-opts" data-ctd-sheet="${esc(sheet.id)}" data-ctd-col="${esc(c.id)}" />` : ''}
                          <div class="ctd-col-cfg-foot">
                            <button type="button" class="ctd-chip-btn" data-ctd-act="sheet-col-cfg" data-ctd-sheet="${esc(sheet.id)}" data-ctd-col="${esc(c.id)}">Готово</button>
                            ${cols.length > 1 ? `<button type="button" class="ctd-chip-btn is-danger" data-ctd-act="sheet-del-col" data-ctd-sheet="${esc(sheet.id)}" data-ctd-col="${esc(c.id)}">Удалить</button>` : ''}
                          </div>
                        </div>` : ''}
                    </th>`;
                }).join('')}
                <th class="ctd-sh-act"></th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r, ri) => `
                <tr>
                  <td class="ctd-sh-num">${ri + 1}</td>
                  ${cols.map((c) => {
                    const val = r.cells ? r.cells[c.id] : '';
                    const attrs = `data-ctd-sheet="${esc(sheet.id)}" data-ctd-row="${esc(r.id)}" data-ctd-col="${esc(c.id)}"`;
                    if (c.type === 'checkbox') {
                      return `<td class="ctd-sh-center"><input type="checkbox" ${val ? 'checked' : ''} data-ctd-chk="sheet-cell" ${attrs} /></td>`;
                    }
                    if (c.type === 'select') {
                      const optsList = Array.isArray(c.options) && c.options.length ? c.options : ['План', 'В работе', 'Готово'];
                      return `<td><select class="ctd-sh-cell-sel" data-ctd-fld="sheet-cell" ${attrs}><option value="">—</option>${optsList.map((o) => `<option value="${esc(o)}" ${val === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></td>`;
                    }
                    if (c.type === 'date') {
                      return `<td><input type="date" class="ctd-sh-cell-inp" value="${esc(val || '')}" data-ctd-fld="sheet-cell" ${attrs} /></td>`;
                    }
                    if (c.type === 'number') {
                      return `<td><input type="number" step="any" class="ctd-sh-cell-inp is-num" value="${esc(val == null ? '' : val)}" data-ctd-inp="sheet-cell" ${attrs} /></td>`;
                    }
                    if (c.type === 'url') {
                      const href = sanitizeUrl(val);
                      return `<td class="ctd-sh-url-td"><input type="text" class="ctd-sh-cell-inp" value="${esc(val || '')}" placeholder="https://..." data-ctd-inp="sheet-cell" ${attrs} />${href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" title="Открыть">${svg('external', 11)}</a>` : ''}</td>`;
                    }
                    return `<td><input type="text" class="ctd-sh-cell-inp ${c.type === 'tag' ? 'is-tag' : ''}" value="${esc(val || '')}" data-ctd-inp="sheet-cell" ${attrs} /></td>`;
                  }).join('')}
                  <td class="ctd-sh-act">
                    <button type="button" class="ctd-icon-btn" data-ctd-act="sheet-dup-row" data-ctd-sheet="${esc(sheet.id)}" data-ctd-row="${esc(r.id)}" title="Дублировать">${svg('copy', 11)}</button>
                    <button type="button" class="ctd-icon-btn is-danger" data-ctd-act="sheet-del-row" data-ctd-sheet="${esc(sheet.id)}" data-ctd-row="${esc(r.id)}" title="Удалить">${svg('trash', 11)}</button>
                  </td>
                </tr>`).join('') || `<tr><td colspan="${cols.length + 2}" class="ctd-empty-td">Строк пока нет — нажмите «+ Строка».</td></tr>`}
            </tbody>
            ${sheet.showSummary ? `
              <tfoot>
                <tr>
                  <td class="ctd-sh-num">Σ</td>
                  ${cols.map((c) => {
                    if (c.type === 'number') {
                      const valid = rows.filter((r) => r.cells && String(r.cells[c.id] || '').trim() !== '' && !isNaN(Number(r.cells[c.id]))).map((r) => Number(r.cells[c.id]));
                      const sum = valid.reduce((a, b) => a + b, 0);
                      const avg = valid.length ? Math.round((sum / valid.length) * 100) / 100 : 0;
                      return `<td class="ctd-sh-sum">Σ ${Math.round(sum * 100) / 100} <span class="ctd-muted">(ср. ${avg})</span></td>`;
                    }
                    if (c.type === 'checkbox') {
                      const cnt = rows.filter((r) => r.cells && r.cells[c.id]).length;
                      return `<td class="ctd-sh-sum">${cnt} / ${rows.length}</td>`;
                    }
                    const filled = rows.filter((r) => r.cells && String(r.cells[c.id] || '').trim() !== '').length;
                    return `<td class="ctd-sh-sum ctd-muted">${filled} зап.</td>`;
                  }).join('')}
                  <td></td>
                </tr>
              </tfoot>` : ''}
          </table>
        </div>
      </div>`;
  }

  // =========================================================================
  // 4) Dedicated Space: «Документы и таблицы» (Hub with Sorting & Grouping)
  // =========================================================================

  function collectHubItems(cfg, api) {
    const srv = api.getSrv();
    const items = [];

    (cfg.docs || []).forEach((d) => {
      const pgBlocks = (d.pages || []).reduce((acc, p) => acc + ((p.blocks || []).length), 0);
      const firstText = (d.pages || []).flatMap((p) => p.blocks || []).find((b) => b.body || b.text || b.title);
      items.push({
        uid: `doc:${d.id}`,
        id: d.id,
        kind: 'doc',
        kindLabel: 'Документ',
        title: d.title || 'Без названия',
        icon: d.icon || '📄',
        cover: d.cover || '',
        status: d.status || 'active',
        docFolderId: d.docFolderId || '',
        spaceId: d.spaceId || null,
        listId: d.listId || null,
        viewId: d.viewId || null,
        location: d.listId ? findScopeLabel(api, d.spaceId, d.listId) : 'Самостоятельный',
        authorId: d.authorId || '',
        tags: d.tags || [],
        starred: Boolean(d.starred),
        createdAt: d.createdAt || '',
        updatedAt: d.updatedAt || '',
        sizeValue: pgBlocks,
        sizeLabel: `${(d.pages || []).length} стр. · ${pgBlocks} бл.`,
        snippet: firstText ? String(firstText.body || firstText.text || firstText.title || '').slice(0, 120) : 'Пустой документ'
      });
    });

    (cfg.sheets || []).forEach((s) => {
      const rLen = (s.rows || []).length;
      const cLen = (s.columns || []).length;
      items.push({
        uid: `sheet:${s.id}`,
        id: s.id,
        kind: 'sheet',
        kindLabel: 'Таблица',
        title: s.title || 'Без названия',
        icon: s.icon || '📊',
        cover: '',
        status: s.status || 'active',
        docFolderId: s.docFolderId || '',
        spaceId: s.spaceId || null,
        listId: s.listId || null,
        viewId: s.viewId || null,
        location: s.listId ? findScopeLabel(api, s.spaceId, s.listId) : 'Самостоятельный',
        authorId: s.authorId || '',
        tags: s.tags || [],
        starred: Boolean(s.starred),
        createdAt: s.createdAt || '',
        updatedAt: s.updatedAt || '',
        sizeValue: rLen,
        sizeLabel: `${rLen} стр. × ${cLen} кол.`,
        snippet: `Колонки: ${(s.columns || []).slice(0, 4).map((c) => c.name).join(', ')}`
      });
    });

    // Task table views across scopes
    getAllTaskTableViews(cfg, srv).forEach((tt) => {
      items.push(Object.assign(tt, { kindLabel: 'Таблица задач' }));
    });

    // Enriched lists
    const enMap = cfg.listEnrichmentByListId || {};
    Object.keys(enMap).forEach((lid) => {
      const en = enMap[lid];
      if (!en || (!((en.blocks || []).length) && !en.summary)) return;
      const info = api.findListInfo(lid);
      if (!info) return;
      items.push({
        uid: `list_info:${lid}`,
        id: lid,
        kind: 'list_info',
        kindLabel: 'Инфо листа',
        title: info.list.name,
        icon: '📋',
        cover: '',
        status: en.status === 'done' ? 'active' : (en.status === 'planning' ? 'draft' : en.status || 'active'),
        docFolderId: '',
        spaceId: info.space.id,
        listId: info.list.id,
        viewId: null,
        location: `${info.space.name}${info.folder ? ' / ' + info.folder.name : ''}`,
        authorId: en.ownerId || '',
        tags: en.tags || [],
        starred: false,
        createdAt: en.updatedAt || '',
        updatedAt: en.updatedAt || '',
        sizeValue: (en.blocks || []).length,
        sizeLabel: `${(en.blocks || []).length} блоков`,
        snippet: en.summary || 'Материалы и дополнительные блоки листа'
      });
    });

    return items;
  }

  function renderDocsHubHtml(api) {
    const cfg = api.getConfig();
    const hs = cfg.docsHubState;
    const srv = api.getSrv();
    const me = api.getCurrentUser();

    // If user opened a doc or sheet inline inside the hub
    if (hs.activeItem) {
      if (hs.activeItem.kind === 'doc' && findDoc(cfg, hs.activeItem.id)) {
        return renderDocViewHtml(hs.activeItem.id, null, api, { inHub: true });
      }
      if (hs.activeItem.kind === 'sheet' && findSheet(cfg, hs.activeItem.id)) {
        return renderSheetViewHtml(hs.activeItem.id, null, api, { inHub: true });
      }
      hs.activeItem = null;
    }

    const allItems = collectHubItems(cfg, api);
    const docsCnt = allItems.filter((x) => x.kind === 'doc').length;
    const sheetsCnt = allItems.filter((x) => x.kind === 'sheet' || x.kind === 'task_table').length;
    const listInfoCnt = allItems.filter((x) => x.kind === 'list_info').length;
    const starredCnt = allItems.filter((x) => x.starred).length;

    let filtered = allItems.slice();
    if (hs.tab === 'doc') filtered = filtered.filter((x) => x.kind === 'doc');
    else if (hs.tab === 'sheet') filtered = filtered.filter((x) => x.kind === 'sheet' || x.kind === 'task_table');
    else if (hs.tab === 'list_info') filtered = filtered.filter((x) => x.kind === 'list_info');
    else if (hs.tab === 'starred') filtered = filtered.filter((x) => x.starred);

    if (hs.folderId && hs.folderId !== 'all') {
      if (hs.folderId === '__none') filtered = filtered.filter((x) => !x.docFolderId);
      else filtered = filtered.filter((x) => x.docFolderId === hs.folderId);
    }
    if (hs.spaceId && hs.spaceId !== 'all') {
      if (hs.spaceId === '__standalone') filtered = filtered.filter((x) => !x.spaceId && !x.listId);
      else filtered = filtered.filter((x) => x.spaceId === hs.spaceId);
    }
    if (hs.status && hs.status !== 'all') {
      filtered = filtered.filter((x) => x.status === hs.status);
    }
    if (hs.onlyMine && me && me.id) {
      filtered = filtered.filter((x) => x.authorId === me.id);
    }
    const q = (hs.search || '').trim().toLowerCase();
    if (q) {
      filtered = filtered.filter((x) =>
        x.title.toLowerCase().includes(q) ||
        x.location.toLowerCase().includes(q) ||
        x.snippet.toLowerCase().includes(q) ||
        (x.tags || []).some((tg) => tg.toLowerCase().includes(q))
      );
    }

    // Sorting
    const dir = hs.sortDir === 'asc' ? 1 : -1;
    filtered.sort((a, b) => {
      if (hs.sortBy === 'title') return a.title.localeCompare(b.title, 'ru') * dir;
      if (hs.sortBy === 'kind') return a.kindLabel.localeCompare(b.kindLabel, 'ru') * dir;
      if (hs.sortBy === 'location') return a.location.localeCompare(b.location, 'ru') * dir;
      if (hs.sortBy === 'status') return a.status.localeCompare(b.status, 'ru') * dir;
      if (hs.sortBy === 'author') return api.getUser(a.authorId).name.localeCompare(api.getUser(b.authorId).name, 'ru') * dir;
      if (hs.sortBy === 'size') return ((a.sizeValue || 0) - (b.sizeValue || 0)) * dir;
      if (hs.sortBy === 'createdAt') return String(a.createdAt || '').localeCompare(String(b.createdAt || '')) * dir;
      return String(a.updatedAt || '').localeCompare(String(b.updatedAt || '')) * dir;
    });

    // Grouping
    const groups = [];
    if (!hs.groupBy || hs.groupBy === 'none') {
      groups.push({ key: 'all', label: '', items: filtered });
    } else {
      const map = new Map();
      filtered.forEach((it) => {
        let gk = 'other';
        let gl = 'Прочее';
        if (hs.groupBy === 'kind') { gk = it.kind; gl = it.kindLabel; }
        else if (hs.groupBy === 'space') {
          gk = it.spaceId || '__standalone';
          const sp = ((srv && srv.spaces) || []).find((s) => s.id === it.spaceId);
          gl = sp ? sp.name : 'Самостоятельные';
        } else if (hs.groupBy === 'folder') {
          gk = it.docFolderId || '__none';
          const df = (cfg.docFolders || []).find((f) => f.id === it.docFolderId);
          gl = df ? df.name : 'Без папки';
        } else if (hs.groupBy === 'status') {
          gk = it.status;
          gl = getDocStatusMeta(it.status).label;
        }
        if (!map.has(gk)) map.set(gk, { key: gk, label: gl, items: [] });
        map.get(gk).items.push(it);
      });
      map.forEach((g) => groups.push(g));
    }

    const folders = cfg.docFolders || [];
    const taskLists = api.getAllTaskLists ? api.getAllTaskLists() : [];
    const sortArrow = (col) => (hs.sortBy === col ? (hs.sortDir === 'asc' ? ' ↑' : ' ↓') : '');

    const renderRow = (it) => {
      const st = getDocStatusMeta(it.status);
      const author = it.authorId ? api.getUser(it.authorId) : null;
      const df = folders.find((f) => f.id === it.docFolderId);
      const canMutate = it.kind === 'doc' || it.kind === 'sheet';
      return `
        <tr class="ctd-hub-tr" data-ctd-act="hub-open" data-ctd-kind="${it.kind}" data-ctd-id="${esc(it.id)}" data-ctd-list="${esc(it.listId || '')}" data-ctd-view="${esc(it.viewId || '')}" data-ctd-sk="${esc(it.scopeKey || '')}">
          <td class="ctd-col-star" data-ctd-stop="1">
            ${canMutate ? `<button type="button" class="ctd-icon-btn ${it.starred ? 'is-fav' : ''}" data-ctd-act="hub-star" data-ctd-kind="${it.kind}" data-ctd-id="${esc(it.id)}">${svg(it.starred ? 'star-fill' : 'star', 13)}</button>` : ''}
          </td>
          <td class="ctd-col-title">
            <span class="ctd-hub-item-ic">${esc(it.icon)}</span>
            <div class="ctd-hub-title-cell">
              <strong>${esc(it.title)}</strong>
              <span class="ctd-hub-snip">${esc(it.snippet)}</span>
            </div>
          </td>
          <td><span class="ctd-kind-badge is-${it.kind}">${esc(it.kindLabel)}</span></td>
          <td class="ctd-muted">${esc(it.location)}</td>
          <td data-ctd-stop="1">
            ${canMutate ? `
              <select class="ctd-cell-sel" data-ctd-fld="hub-item-folder" data-ctd-kind="${it.kind}" data-ctd-id="${esc(it.id)}">
                <option value="">Без папки</option>
                ${folders.map((f) => `<option value="${esc(f.id)}" ${it.docFolderId === f.id ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}
              </select>` : `<span class="ctd-muted">${df ? esc(df.name) : '—'}</span>`}
          </td>
          <td><span class="ctd-status-pill" style="--st-color:${esc(st.color)}">${esc(st.label)}</span></td>
          <td>${author ? `<span class="ctd-author-cell">${api.avatarHtml(author, true)} <span>${esc(author.name.split(' ')[0])}</span></span>` : '<span class="ctd-muted">—</span>'}</td>
          <td class="ctd-muted">${esc(it.sizeLabel)}</td>
          <td class="ctd-muted">${it.updatedAt ? esc(formatDateTime(it.updatedAt)) : '—'}</td>
          <td class="ctd-col-acts" data-ctd-stop="1">
            ${it.listId ? `<button type="button" class="ctd-icon-btn" title="Открыть в листе" data-ctd-act="open-linked-list" data-ctd-list="${esc(it.listId)}" data-ctd-view="${esc(it.viewId || '')}">${svg('external', 12)}</button>` : ''}
            ${canMutate ? `<button type="button" class="ctd-icon-btn" title="Дублировать" data-ctd-act="hub-dup" data-ctd-kind="${it.kind}" data-ctd-id="${esc(it.id)}">${svg('copy', 12)}</button>` : ''}
            ${canMutate ? `<button type="button" class="ctd-icon-btn is-danger" title="Удалить" data-ctd-act="hub-del" data-ctd-kind="${it.kind}" data-ctd-id="${esc(it.id)}">${svg('trash', 12)}</button>` : ''}
          </td>
        </tr>`;
    };

    const renderCard = (it) => {
      const st = getDocStatusMeta(it.status);
      const author = it.authorId ? api.getUser(it.authorId) : null;
      const canMutate = it.kind === 'doc' || it.kind === 'sheet';
      return `
        <article class="ctd-hub-card" data-ctd-act="hub-open" data-ctd-kind="${it.kind}" data-ctd-id="${esc(it.id)}" data-ctd-list="${esc(it.listId || '')}" data-ctd-view="${esc(it.viewId || '')}" data-ctd-sk="${esc(it.scopeKey || '')}">
          <div class="ctd-card-accent" style="background:${it.cover || (it.kind === 'sheet' ? '#10b981' : it.kind === 'list_info' ? '#f59e0b' : it.kind === 'task_table' ? '#3b82f6' : '#5f55ee')}"></div>
          <div class="ctd-card-body">
            <div class="ctd-card-head">
              <span class="ctd-hub-item-ic is-lg">${esc(it.icon)}</span>
              <span class="ctd-kind-badge is-${it.kind}">${esc(it.kindLabel)}</span>
              <span class="ctd-card-spacer"></span>
              ${canMutate ? `<button type="button" class="ctd-icon-btn ${it.starred ? 'is-fav' : ''}" data-ctd-stop="1" data-ctd-act="hub-star" data-ctd-kind="${it.kind}" data-ctd-id="${esc(it.id)}">${svg(it.starred ? 'star-fill' : 'star', 13)}</button>` : ''}
            </div>
            <h4 class="ctd-card-title">${esc(it.title)}</h4>
            <p class="ctd-card-snip">${esc(it.snippet)}</p>
            <div class="ctd-card-tags">
              <span class="ctd-status-pill" style="--st-color:${esc(st.color)}">${esc(st.label)}</span>
              ${(it.tags || []).slice(0, 2).map((tg) => `<span class="ctd-tag-chip">#${esc(tg)}</span>`).join('')}
            </div>
            <div class="ctd-card-foot">
              <span class="ctd-muted ctd-ellip">${esc(it.location)}</span>
              <span class="ctd-muted">${esc(it.sizeLabel)}</span>
            </div>
            <div class="ctd-card-foot">
              ${author ? `<span class="ctd-author-cell">${api.avatarHtml(author, true)} <span>${esc(author.name.split(' ')[0])}</span></span>` : '<span class="ctd-muted">Система</span>'}
              <span class="ctd-muted">${it.updatedAt ? esc(formatDateTime(it.updatedAt)) : '—'}</span>
            </div>
          </div>
        </article>`;
    };

    return `
      <div class="ctd-hub-shell">
        <div class="ctd-hub-header">
          <div>
            <h2 class="ctd-hub-title">Документы и таблицы</h2>
            <p class="ctd-hub-sub">Документов: <strong>${docsCnt}</strong> · Таблиц: <strong>${sheetsCnt}</strong> · Материалов листов: <strong>${listInfoCnt}</strong> · Сквозная сортировка и привязка к листам</p>
          </div>
          <div class="ctd-hub-actions">
            <button type="button" class="btn btn-sm btn-ghost" data-ctd-act="hub-new-folder">${svg('folder', 13)} Папка</button>
            <button type="button" class="btn btn-sm btn-ghost" data-ctd-act="hub-open-create" data-ctd-kind="sheet">${svg('spreadsheet', 13)} Новая таблица</button>
            <button type="button" class="btn btn-sm btn-primary" data-ctd-act="hub-open-create" data-ctd-kind="doc">${svg('plus', 13)} Новый документ</button>
          </div>
        </div>

        ${ui.hubCreateOpen ? `
          <form class="ctd-create-panel" data-ctd-form="hub-create">
            <div class="ctd-create-head">
              <strong>${ui.hubCreateKind === 'sheet' ? 'Создать таблицу данных' : 'Создать документ'}</strong>
              <button type="button" class="ctd-icon-btn" data-ctd-act="hub-close-create">${svg('close', 14)}</button>
            </div>
            <div class="ctd-create-grid">
              <div class="ctd-meta-field">
                <label>Тип</label>
                <select name="kind" class="ctd-mini-select" data-ctd-fld="hub-create-kind">
                  <option value="doc" ${ui.hubCreateKind === 'doc' ? 'selected' : ''}>📄 Документ</option>
                  <option value="sheet" ${ui.hubCreateKind === 'sheet' ? 'selected' : ''}>📊 Таблица данных</option>
                </select>
              </div>
              <div class="ctd-meta-field">
                <label>Название</label>
                <input type="text" name="title" class="ctd-mini-input" required placeholder="${ui.hubCreateKind === 'sheet' ? 'Например: План бюджета v1' : 'Например: ТЗ нового раздела'}" />
              </div>
              <div class="ctd-meta-field">
                <label>Папка</label>
                <select name="folderId" class="ctd-mini-select">
                  <option value="">Без папки</option>
                  ${folders.map((f) => `<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')}
                </select>
              </div>
              <div class="ctd-meta-field">
                <label>Привязать к Листу (появится в видах)</label>
                <select name="listId" class="ctd-mini-select">
                  <option value="">Самостоятельный (только здесь)</option>
                  ${taskLists.map((it) => `<option value="${esc(it.list.id)}">${esc(it.space.name)}${it.folder ? ' / ' + esc(it.folder.name) : ''} / ${esc(it.list.name)}</option>`).join('')}
                </select>
              </div>
              ${ui.hubCreateKind === 'doc' ? `
                <div class="ctd-meta-field">
                  <label>Шаблон</label>
                  <select name="template" class="ctd-mini-select">
                    <option value="">Пустой документ</option>
                    ${TEMPLATES.map((tp) => `<option value="${tp.id}">${esc(tp.label)}</option>`).join('')}
                  </select>
                </div>` : ''}
            </div>
            <div class="ctd-create-foot">
              <button type="button" class="btn btn-sm btn-ghost" data-ctd-act="hub-close-create">Отмена</button>
              <button type="submit" class="btn btn-sm btn-primary">Создать и открыть</button>
            </div>
          </form>` : ''}

        <div class="ctd-hub-tabs">
          ${[
            ['all', `Все (${allItems.length})`],
            ['doc', `Документы (${docsCnt})`],
            ['sheet', `Таблицы (${sheetsCnt})`],
            ['list_info', `Материалы листов (${listInfoCnt})`],
            ['starred', `Избранное (${starredCnt})`]
          ].map(([id, lbl]) => `<button type="button" class="ctd-hub-tab ${hs.tab === id ? 'is-active' : ''}" data-ctd-act="hub-tab" data-ctd-val="${id}">${lbl}</button>`).join('')}
        </div>

        <div class="ctd-folders-strip">
          <button type="button" class="ctd-folder-chip ${hs.folderId === 'all' ? 'is-active' : ''}" data-ctd-act="hub-folder" data-ctd-val="all">Все папки</button>
          <button type="button" class="ctd-folder-chip ${hs.folderId === '__none' ? 'is-active' : ''}" data-ctd-act="hub-folder" data-ctd-val="__none">Без папки</button>
          ${folders.map((f) => `
            <span class="ctd-folder-chip-wrap">
              <button type="button" class="ctd-folder-chip ${hs.folderId === f.id ? 'is-active' : ''}" data-ctd-act="hub-folder" data-ctd-val="${esc(f.id)}">
                <span class="ctd-dot" style="background:${esc(f.color || '#5f55ee')}"></span>${esc(f.name)}
              </button>
              <button type="button" class="ctd-folder-del" title="Удалить папку" data-ctd-act="hub-del-folder" data-ctd-val="${esc(f.id)}">×</button>
            </span>`).join('')}
        </div>

        <div class="ctd-hub-toolbar">
          <div class="ctd-search-box is-grow">
            ${svg('search', 13)}
            <input type="text" id="ctd-hub-search" value="${esc(hs.search || '')}" placeholder="Поиск по названию, содержимому, листу или #тегу..." data-ctd-inp="hub-search" />
            ${hs.search ? `<button type="button" class="ctd-icon-btn" data-ctd-act="hub-clear-search">${svg('close', 11)}</button>` : ''}
          </div>
          <select class="ctd-mini-select" data-ctd-fld="hub-sort" title="Сортировка">
            <option value="updatedAt" ${hs.sortBy === 'updatedAt' ? 'selected' : ''}>Сорт: По обновлению</option>
            <option value="createdAt" ${hs.sortBy === 'createdAt' ? 'selected' : ''}>Сорт: По созданию</option>
            <option value="title" ${hs.sortBy === 'title' ? 'selected' : ''}>Сорт: По названию</option>
            <option value="kind" ${hs.sortBy === 'kind' ? 'selected' : ''}>Сорт: По типу</option>
            <option value="location" ${hs.sortBy === 'location' ? 'selected' : ''}>Сорт: По пространству</option>
            <option value="status" ${hs.sortBy === 'status' ? 'selected' : ''}>Сорт: По статусу</option>
            <option value="author" ${hs.sortBy === 'author' ? 'selected' : ''}>Сорт: По автору</option>
            <option value="size" ${hs.sortBy === 'size' ? 'selected' : ''}>Сорт: По размеру</option>
          </select>
          <button type="button" class="ctd-chip-btn" data-ctd-act="hub-sort-dir" title="Направление сортировки">${hs.sortDir === 'asc' ? '↑ Возр.' : '↓ Убыв.'}</button>
          <select class="ctd-mini-select" data-ctd-fld="hub-group" title="Группировка">
            <option value="none" ${hs.groupBy === 'none' ? 'selected' : ''}>Группа: Нет</option>
            <option value="kind" ${hs.groupBy === 'kind' ? 'selected' : ''}>Группа: По типу</option>
            <option value="space" ${hs.groupBy === 'space' ? 'selected' : ''}>Группа: По пространству</option>
            <option value="folder" ${hs.groupBy === 'folder' ? 'selected' : ''}>Группа: По папке</option>
            <option value="status" ${hs.groupBy === 'status' ? 'selected' : ''}>Группа: По статусу</option>
          </select>
          <select class="ctd-mini-select" data-ctd-fld="hub-space" title="Фильтр по пространству">
            <option value="all" ${hs.spaceId === 'all' ? 'selected' : ''}>Все пространства</option>
            <option value="__standalone" ${hs.spaceId === '__standalone' ? 'selected' : ''}>Самостоятельные</option>
            ${((srv && srv.spaces) || []).map((sp) => `<option value="${esc(sp.id)}" ${hs.spaceId === sp.id ? 'selected' : ''}>${esc(sp.name)}</option>`).join('')}
          </select>
          <select class="ctd-mini-select" data-ctd-fld="hub-status" title="Статус">
            <option value="all" ${hs.status === 'all' ? 'selected' : ''}>Все статусы</option>
            ${DOC_STATUSES.map((s) => `<option value="${s.id}" ${hs.status === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
          </select>
          <button type="button" class="ctd-chip-btn ${hs.onlyMine ? 'is-active' : ''}" data-ctd-act="hub-only-mine">Мои</button>
          <div class="ctd-layout-sw">
            <button type="button" class="${hs.layout === 'table' ? 'is-active' : ''}" data-ctd-act="hub-layout" data-ctd-val="table" title="Таблица">${svg('list', 13)}</button>
            <button type="button" class="${hs.layout === 'grid' ? 'is-active' : ''}" data-ctd-act="hub-layout" data-ctd-val="grid" title="Карточки">${svg('grid', 13)}</button>
          </div>
        </div>

        <div class="ctd-hub-content">
          ${!filtered.length
            ? `<div class="ctd-empty-hint is-big">По выбранным фильтрам ничего не найдено. Создайте новый документ, таблицу или сбросьте фильтры.</div>`
            : groups.map((gr) => `
              <div class="ctd-hub-group">
                ${gr.label ? `<div class="ctd-hub-group-head"><span>${esc(gr.label)}</span><span class="ctd-count-pill">${gr.items.length}</span></div>` : ''}
                ${hs.layout === 'grid'
                  ? `<div class="ctd-hub-grid">${gr.items.map(renderCard).join('')}</div>`
                  : `<div class="ctd-hub-table-wrap">
                       <table class="ctd-hub-table">
                         <thead>
                           <tr>
                             <th class="ctd-col-star"></th>
                             <th><button type="button" data-ctd-act="hub-sort-col" data-ctd-val="title">Название${sortArrow('title')}</button></th>
                             <th><button type="button" data-ctd-act="hub-sort-col" data-ctd-val="kind">Тип${sortArrow('kind')}</button></th>
                             <th><button type="button" data-ctd-act="hub-sort-col" data-ctd-val="location">Пространство / Лист${sortArrow('location')}</button></th>
                             <th>Папка</th>
                             <th><button type="button" data-ctd-act="hub-sort-col" data-ctd-val="status">Статус${sortArrow('status')}</button></th>
                             <th><button type="button" data-ctd-act="hub-sort-col" data-ctd-val="author">Автор${sortArrow('author')}</button></th>
                             <th><button type="button" data-ctd-act="hub-sort-col" data-ctd-val="size">Размер${sortArrow('size')}</button></th>
                             <th><button type="button" data-ctd-act="hub-sort-col" data-ctd-val="updatedAt">Обновлено${sortArrow('updatedAt')}</button></th>
                             <th class="ctd-col-acts"></th>
                           </tr>
                         </thead>
                         <tbody>${gr.items.map(renderRow).join('')}</tbody>
                       </table>
                     </div>`}
              </div>`).join('')}
        </div>
      </div>`;
  }

  // =========================================================================
  // Sync Helpers for tasks-clickup.js View Bar
  // =========================================================================

  function createLinkedItemForView(type, scope, api) {
    const cfg = api.getConfig();
    const me = api.getCurrentUser();
    const sk = api.scopeKey(scope);
    if (type === 'doc') {
      const doc = makeDefaultDoc({
        title: `Документ ${cfg.docs.length + 1}`,
        scopeKey: sk,
        spaceId: scope && scope.spaceId,
        folderIdRef: scope && scope.folderId,
        listId: scope && scope.listId,
        authorId: me ? me.id : ''
      });
      cfg.docs.push(doc);
      return { name: doc.title, docId: doc.id, item: doc };
    }
    if (type === 'sheet') {
      const sheet = makeDefaultSheet({
        title: `Таблица ${cfg.sheets.length + 1}`,
        scopeKey: sk,
        spaceId: scope && scope.spaceId,
        folderIdRef: scope && scope.folderId,
        listId: scope && scope.listId,
        authorId: me ? me.id : ''
      });
      cfg.sheets.push(sheet);
      return { name: sheet.title, sheetId: sheet.id, item: sheet };
    }
    return null;
  }

  function attachViewIdToItem(kind, itemId, viewId, api) {
    const cfg = api.getConfig();
    const item = kind === 'doc' ? findDoc(cfg, itemId) : findSheet(cfg, itemId);
    if (item) item.viewId = viewId;
  }

  function syncViewRename(view, newName, api) {
    const cfg = api.getConfig();
    if (view.type === 'doc' && view.docId) {
      const d = findDoc(cfg, view.docId);
      if (d) { d.title = newName; d.updatedAt = nowIso(); }
    } else if (view.type === 'sheet' && view.sheetId) {
      const s = findSheet(cfg, view.sheetId);
      if (s) { s.title = newName; s.updatedAt = nowIso(); }
    }
  }

  function syncViewDuplicate(origView, copyView, api) {
    const cfg = api.getConfig();
    if (origView.type === 'doc' && origView.docId) {
      const orig = findDoc(cfg, origView.docId);
      if (orig) {
        const clone = JSON.parse(JSON.stringify(orig));
        clone.id = uid('doc');
        clone.title = copyView.name;
        clone.viewId = copyView.id;
        clone.createdAt = nowIso();
        clone.updatedAt = nowIso();
        cfg.docs.push(clone);
        copyView.docId = clone.id;
      }
    } else if (origView.type === 'sheet' && origView.sheetId) {
      const orig = findSheet(cfg, origView.sheetId);
      if (orig) {
        const clone = JSON.parse(JSON.stringify(orig));
        clone.id = uid('sht');
        clone.title = copyView.name;
        clone.viewId = copyView.id;
        clone.createdAt = nowIso();
        clone.updatedAt = nowIso();
        cfg.sheets.push(clone);
        copyView.sheetId = clone.id;
      }
    }
  }

  function syncViewDelete(view, api) {
    const cfg = api.getConfig();
    // Keep doc/sheet in the Hub as standalone so data is never accidentally lost
    if (view.type === 'doc' && view.docId) {
      const d = findDoc(cfg, view.docId);
      if (d) { d.viewId = null; d.scopeKey = ''; d.listId = null; }
    } else if (view.type === 'sheet' && view.sheetId) {
      const s = findSheet(cfg, view.sheetId);
      if (s) { s.viewId = null; s.scopeKey = ''; s.listId = null; }
    }
  }

  // =========================================================================
  // Export Helpers (Markdown & CSV)
  // =========================================================================

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  function exportDocMarkdown(doc) {
    const lines = [`# ${doc.title}`, ''];
    (doc.pages || []).forEach((pg) => {
      if ((doc.pages || []).length > 1) lines.push(`## ${pg.title}`, '');
      (pg.blocks || []).forEach((b) => {
        if (b.type === 'heading') lines.push(`${'#'.repeat(Math.min(6, Number(b.level) || 2))} ${b.text || ''}`, '');
        else if (b.type === 'text') lines.push(b.body || '', '');
        else if (b.type === 'callout') lines.push(`> **${b.title || ''}**`, `> ${b.body || ''}`, '');
        else if (b.type === 'quote') lines.push(`> ${b.text || ''}${b.author ? `\n> — *${b.author}*` : ''}`, '');
        else if (b.type === 'code') lines.push('```' + (b.lang || ''), b.code || '', '```', '');
        else if (b.type === 'divider') lines.push('---', '');
        else if (b.type === 'checklist') {
          if (b.title) lines.push(`**${b.title}**`);
          (b.items || []).forEach((i) => lines.push(`- [${i.done ? 'x' : ' '}] ${i.text}`));
          lines.push('');
        } else if (b.type === 'table') {
          const cols = b.columns || [];
          lines.push(`| ${cols.join(' | ')} |`, `| ${cols.map(() => '---').join(' | ')} |`);
          (b.rows || []).forEach((r) => lines.push(`| ${cols.map((_, ci) => String((r && r[ci]) || '')).join(' | ')} |`));
          lines.push('');
        } else if (b.type === 'links') {
          (b.items || []).forEach((l) => lines.push(`- [${l.title || l.url}](${l.url})`));
          lines.push('');
        } else if (b.type === 'metrics') {
          (b.items || []).forEach((m) => lines.push(`- **${m.label}**: ${m.value}${m.delta ? ' (' + m.delta + ')' : ''}`));
          lines.push('');
        }
      });
    });
    const safeName = (doc.title || 'document').replace(/[^\wа-яА-Я0-9-_ ]+/g, '').trim() || 'document';
    downloadFile(`${safeName}.md`, lines.join('\n'), 'text/markdown;charset=utf-8;');
  }

  function exportSheetCsv(sheet) {
    const cols = sheet.columns || [];
    const escCsv = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const rows = [cols.map((c) => escCsv(c.name)).join(';')];
    (sheet.rows || []).forEach((r) => {
      rows.push(cols.map((c) => escCsv(r.cells ? r.cells[c.id] : '')).join(';'));
    });
    const safeName = (sheet.title || 'sheet').replace(/[^\wа-яА-Я0-9-_ ]+/g, '').trim() || 'sheet';
    downloadFile(`${safeName}.csv`, '\uFEFF' + rows.join('\n'), 'text/csv;charset=utf-8;');
  }

  // =========================================================================
  // Event Delegation Handlers (return true if handled)
  // =========================================================================

  function handleClick(e, api) {
    const t = e.target;
    const cfg = api.getConfig();
    if (!cfg) return false;

    const actEl = t.closest('[data-ctd-act]');
    if (!actEl) return false;

    const act = actEl.dataset.ctdAct;
    const d = actEl.dataset;

    if (act === 'open-task') {
      e.stopPropagation();
      api.openTaskModal(d.ctdTaskId);
      return true;
    }

    if (act === 'goto-hub') {
      cfg.docsHubState.activeItem = null;
      api.navigateToScope({ kind: 'docs_hub' });
      return true;
    }
    if (act === 'hub-back') {
      cfg.docsHubState.activeItem = null;
      api.saveAll(true);
      api.renderWorkspace();
      return true;
    }
    if (act === 'open-linked-list') {
      e.stopPropagation();
      const info = api.findListInfo(d.ctdList);
      if (info) {
        if (d.ctdView) {
          if (!cfg.activeViewByScope) cfg.activeViewByScope = {};
          cfg.activeViewByScope[`list:${info.list.id}`] = d.ctdView;
        }
        api.navigateToScope({ kind: 'list', spaceId: info.space.id, folderId: info.folder ? info.folder.id : null, listId: info.list.id });
      }
      return true;
    }

    // List enrichment panel actions
    if (act === 'list-toggle') {
      const en = getListEnrichment(cfg, d.ctdLid);
      en.collapsed = !en.collapsed;
      api.saveAll(true);
      api.renderWorkspace();
      return true;
    }
    if (act === 'list-full-toggle') {
      const en = getListEnrichment(cfg, d.ctdLid);
      en.expandedFull = !en.expandedFull;
      api.saveAll(true);
      api.renderWorkspace();
      return true;
    }
    if (act === 'list-quick-block') {
      const en = getListEnrichment(cfg, d.ctdLid);
      en.collapsed = false;
      ui.paletteOpen = `list:${d.ctdLid}`;
      ui.templateMenuOpen = null;
      api.saveAll(true);
      api.renderWorkspace();
      return true;
    }
    if (act === 'list-new-doc' || act === 'list-new-sheet') {
      const kind = act === 'list-new-doc' ? 'doc' : 'sheet';
      api.createViewOfType(kind);
      return true;
    }
    if (act === 'list-tag-rm') {
      const en = getListEnrichment(cfg, d.ctdLid);
      en.tags = (en.tags || []).filter((tg) => tg !== d.ctdTag);
      en.updatedAt = nowIso();
      api.saveAll(true);
      api.renderWorkspace();
      return true;
    }
    if (act === 'tag-input-open') {
      ui.tagInputOpen = ui.tagInputOpen === d.ctdKey ? null : d.ctdKey;
      api.renderWorkspace();
      return true;
    }

    // Block palette & templates
    if (act === 'toggle-palette') {
      const key = `${d.ctdTt}:${d.ctdTid}`;
      ui.paletteOpen = ui.paletteOpen === key ? null : key;
      ui.templateMenuOpen = null;
      api.renderWorkspace();
      return true;
    }
    if (act === 'toggle-tpl') {
      const key = `${d.ctdTt}:${d.ctdTid}`;
      ui.templateMenuOpen = ui.templateMenuOpen === key ? null : key;
      ui.paletteOpen = null;
      api.renderWorkspace();
      return true;
    }
    if (act === 'blk-add') {
      const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
      if (tgt) {
        tgt.blocks.push(makeBlock(d.ctdBtype));
        tgt.owner.updatedAt = nowIso();
        ui.paletteOpen = null;
        api.saveAll(true);
        api.renderWorkspace();
      }
      return true;
    }
    if (act === 'apply-tpl') {
      const tpl = TEMPLATES.find((x) => x.id === d.ctdTpl);
      const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
      if (tpl && tgt) {
        tpl.build().forEach((b) => tgt.blocks.push(b));
        tgt.owner.updatedAt = nowIso();
        ui.templateMenuOpen = null;
        api.saveAll(true);
        api.renderWorkspace();
        api.toast(`Добавлен шаблон «${tpl.label}»`, 'success');
      }
      return true;
    }

    // Block reorder / dup / del
    if (act === 'blk-up' || act === 'blk-down' || act === 'blk-dup' || act === 'blk-del') {
      const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
      if (tgt) {
        const idx = tgt.blocks.findIndex((b) => b.id === d.ctdBid);
        if (idx >= 0) {
          if (act === 'blk-up' && idx > 0) {
            const [m] = tgt.blocks.splice(idx, 1);
            tgt.blocks.splice(idx - 1, 0, m);
          } else if (act === 'blk-down' && idx < tgt.blocks.length - 1) {
            const [m] = tgt.blocks.splice(idx, 1);
            tgt.blocks.splice(idx + 1, 0, m);
          } else if (act === 'blk-dup') {
            const copy = JSON.parse(JSON.stringify(tgt.blocks[idx]));
            copy.id = uid('blk');
            tgt.blocks.splice(idx + 1, 0, copy);
          } else if (act === 'blk-del') {
            tgt.blocks.splice(idx, 1);
          }
          tgt.owner.updatedAt = nowIso();
          api.saveAll(true);
          api.renderWorkspace();
        }
      }
      return true;
    }

    // Block inner actions
    if (act === 'blk-text-preview') { ui.textPreviewIds.add(d.ctdBid); api.renderWorkspace(); return true; }
    if (act === 'blk-text-edit') { ui.textPreviewIds.delete(d.ctdBid); api.renderWorkspace(); return true; }
    if (act === 'blk-cl-del') {
      const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
      const blk = tgt && tgt.blocks.find((b) => b.id === d.ctdBid);
      if (blk) {
        blk.items = (blk.items || []).filter((i) => i.id !== d.ctdItem);
        tgt.owner.updatedAt = nowIso();
        api.saveAll(true);
        api.renderWorkspace();
      }
      return true;
    }
    if (act === 'blk-tbl-add-row' || act === 'blk-tbl-del-row' || act === 'blk-tbl-add-col' || act === 'blk-tbl-del-col') {
      const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
      const blk = tgt && tgt.blocks.find((b) => b.id === d.ctdBid);
      if (blk) {
        if (act === 'blk-tbl-add-row') blk.rows.push(blk.columns.map(() => ''));
        else if (act === 'blk-tbl-del-row') blk.rows.splice(Number(d.ctdRi), 1);
        else if (act === 'blk-tbl-add-col') {
          blk.columns.push(`Колонка ${blk.columns.length + 1}`);
          blk.rows.forEach((r) => r.push(''));
        } else if (act === 'blk-tbl-del-col' && blk.columns.length > 1) {
          const ci = Number(d.ctdCi);
          blk.columns.splice(ci, 1);
          blk.rows.forEach((r) => r.splice(ci, 1));
        }
        tgt.owner.updatedAt = nowIso();
        api.saveAll(true);
        api.renderWorkspace();
      }
      return true;
    }
    if (act === 'blk-kpi-add' || act === 'blk-kpi-del') {
      const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
      const blk = tgt && tgt.blocks.find((b) => b.id === d.ctdBid);
      if (blk) {
        blk.items = blk.items || [];
        if (act === 'blk-kpi-add') blk.items.push({ label: 'Новая метрика', value: '0', delta: '', color: '#5f55ee' });
        else blk.items.splice(Number(d.ctdMi), 1);
        tgt.owner.updatedAt = nowIso();
        api.saveAll(true);
        api.renderWorkspace();
      }
      return true;
    }
    if (act === 'blk-code-copy') {
      const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
      const blk = tgt && tgt.blocks.find((b) => b.id === d.ctdBid);
      if (blk && navigator.clipboard) {
        navigator.clipboard.writeText(blk.code || '').then(() => api.toast('Код скопирован', 'success')).catch(() => {});
      }
      return true;
    }
    if (act === 'blk-link-del') {
      const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
      const blk = tgt && tgt.blocks.find((b) => b.id === d.ctdBid);
      if (blk) {
        blk.items.splice(Number(d.ctdLi), 1);
        tgt.owner.updatedAt = nowIso();
        api.saveAll(true);
        api.renderWorkspace();
      }
      return true;
    }
    if (act === 'blk-file-url-toggle') {
      ui.fileUrlFormBlockId = ui.fileUrlFormBlockId === d.ctdBid ? null : d.ctdBid;
      api.renderWorkspace();
      return true;
    }
    if (act === 'blk-file-del') {
      const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
      const blk = tgt && tgt.blocks.find((b) => b.id === d.ctdBid);
      if (blk) {
        blk.items.splice(Number(d.ctdFi), 1);
        tgt.owner.updatedAt = nowIso();
        api.saveAll(true);
        api.renderWorkspace();
      }
      return true;
    }
    if (act === 'blk-tref-picker') {
      ui.taskPickerBlockId = ui.taskPickerBlockId === d.ctdBid ? null : d.ctdBid;
      api.renderWorkspace();
      return true;
    }
    if (act === 'blk-tref-toggle' || act === 'blk-tref-rm') {
      const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
      const blk = tgt && tgt.blocks.find((b) => b.id === d.ctdBid);
      if (blk) {
        blk.taskIds = blk.taskIds || [];
        const tid = d.ctdTaskId;
        if (act === 'blk-tref-rm' || blk.taskIds.includes(tid)) blk.taskIds = blk.taskIds.filter((x) => x !== tid);
        else blk.taskIds.push(tid);
        tgt.owner.updatedAt = nowIso();
        api.saveAll(true);
        api.renderWorkspace();
      }
      return true;
    }

    // Document view actions
    if (act === 'doc-toggle-outline') { ui.outlineCollapsed = !ui.outlineCollapsed; api.renderWorkspace(); return true; }
    if (act === 'doc-read-mode') { ui.docReadMode = !ui.docReadMode; api.renderWorkspace(); return true; }
    if (act === 'doc-star') {
      const doc = findDoc(cfg, d.ctdDoc);
      if (doc) { doc.starred = !doc.starred; doc.updatedAt = nowIso(); api.saveAll(true); api.renderWorkspace(); }
      return true;
    }
    if (act === 'doc-wide') {
      const doc = findDoc(cfg, d.ctdDoc);
      if (doc) { doc.wide = !doc.wide; api.saveAll(true); api.renderWorkspace(); }
      return true;
    }
    if (act === 'doc-icon') {
      const doc = findDoc(cfg, d.ctdDoc);
      if (doc) { doc.icon = d.ctdVal; doc.updatedAt = nowIso(); api.saveAll(true); api.renderWorkspace(); }
      return true;
    }
    if (act === 'doc-cover') {
      const doc = findDoc(cfg, d.ctdDoc);
      if (doc) { doc.cover = d.ctdVal; doc.updatedAt = nowIso(); api.saveAll(true); api.renderWorkspace(); }
      return true;
    }
    if (act === 'doc-tag-rm') {
      const doc = findDoc(cfg, d.ctdDoc);
      if (doc) { doc.tags = (doc.tags || []).filter((x) => x !== d.ctdTag); doc.updatedAt = nowIso(); api.saveAll(true); api.renderWorkspace(); }
      return true;
    }
    if (act === 'doc-add-page') {
      const doc = findDoc(cfg, d.ctdDoc);
      if (doc) {
        const pg = { id: uid('pg'), title: `Страница ${doc.pages.length + 1}`, icon: '📄', blocks: [makeBlock('heading', { level: 2, text: 'Новый раздел' }), makeBlock('text', { body: '' })] };
        doc.pages.push(pg);
        doc.activePageId = pg.id;
        doc.updatedAt = nowIso();
        api.saveAll(true);
        api.renderWorkspace();
      }
      return true;
    }
    if (act === 'doc-select-page') {
      const doc = findDoc(cfg, d.ctdDoc);
      if (doc) { doc.activePageId = d.ctdPid; api.saveAll(true); api.renderWorkspace(); }
      return true;
    }
    if (act === 'doc-del-page') {
      const doc = findDoc(cfg, d.ctdDoc);
      if (doc && doc.pages.length > 1) {
        doc.pages = doc.pages.filter((p) => p.id !== d.ctdPid);
        if (doc.activePageId === d.ctdPid) doc.activePageId = doc.pages[0].id;
        doc.updatedAt = nowIso();
        api.saveAll(true);
        api.renderWorkspace();
      }
      return true;
    }
    if (act === 'scroll-blk') {
      const el = document.getElementById(`ctd-blk-${d.ctdBid}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return true;
    }
    if (act === 'doc-export-md') {
      const doc = findDoc(cfg, d.ctdDoc);
      if (doc) { exportDocMarkdown(doc); api.toast('Документ экспортирован в Markdown', 'success'); }
      return true;
    }

    // Sheet actions
    if (act === 'sheet-star') {
      const sh = findSheet(cfg, d.ctdSheet);
      if (sh) { sh.starred = !sh.starred; sh.updatedAt = nowIso(); api.saveAll(true); api.renderWorkspace(); }
      return true;
    }
    if (act === 'sheet-add-col') {
      const sh = findSheet(cfg, d.ctdSheet);
      if (sh) {
        const cid = uid('col');
        sh.columns.push({ id: cid, name: `Колонка ${sh.columns.length + 1}`, type: 'text' });
        ui.editingColId = `${sh.id}:${cid}`;
        sh.updatedAt = nowIso();
        api.saveAll(true);
        api.renderWorkspace();
      }
      return true;
    }
    if (act === 'sheet-del-col') {
      const sh = findSheet(cfg, d.ctdSheet);
      if (sh && sh.columns.length > 1) {
        sh.columns = sh.columns.filter((c) => c.id !== d.ctdCol);
        (sh.rows || []).forEach((r) => { if (r.cells) delete r.cells[d.ctdCol]; });
        ui.editingColId = null;
        sh.updatedAt = nowIso();
        api.saveAll(true);
        api.renderWorkspace();
      }
      return true;
    }
    if (act === 'sheet-col-cfg') {
      const k = `${d.ctdSheet}:${d.ctdCol}`;
      ui.editingColId = ui.editingColId === k ? null : k;
      api.renderWorkspace();
      return true;
    }
    if (act === 'sheet-add-row') {
      const sh = findSheet(cfg, d.ctdSheet);
      if (sh) {
        const cells = {};
        (sh.columns || []).forEach((c) => { cells[c.id] = c.type === 'checkbox' ? false : ''; });
        sh.rows.push({ id: uid('row'), cells });
        sh.updatedAt = nowIso();
        api.saveAll(true);
        api.renderWorkspace();
      }
      return true;
    }
    if (act === 'sheet-dup-row') {
      const sh = findSheet(cfg, d.ctdSheet);
      if (sh) {
        const idx = sh.rows.findIndex((r) => r.id === d.ctdRow);
        if (idx >= 0) {
          const copy = JSON.parse(JSON.stringify(sh.rows[idx]));
          copy.id = uid('row');
          sh.rows.splice(idx + 1, 0, copy);
          sh.updatedAt = nowIso();
          api.saveAll(true);
          api.renderWorkspace();
        }
      }
      return true;
    }
    if (act === 'sheet-del-row') {
      const sh = findSheet(cfg, d.ctdSheet);
      if (sh) {
        sh.rows = sh.rows.filter((r) => r.id !== d.ctdRow);
        sh.updatedAt = nowIso();
        api.saveAll(true);
        api.renderWorkspace();
      }
      return true;
    }
    if (act === 'sheet-sort') {
      const sh = findSheet(cfg, d.ctdSheet);
      if (sh) {
        if (sh.sortColId === d.ctdCol) sh.sortDir = sh.sortDir === 'asc' ? 'desc' : 'asc';
        else { sh.sortColId = d.ctdCol; sh.sortDir = 'asc'; }
        api.saveAll(true);
        api.renderWorkspace();
      }
      return true;
    }
    if (act === 'sheet-export-csv') {
      const sh = findSheet(cfg, d.ctdSheet);
      if (sh) { exportSheetCsv(sh); api.toast('Таблица экспортирована в CSV', 'success'); }
      return true;
    }

    // Hub actions
    if (act === 'hub-tab') { cfg.docsHubState.tab = d.ctdVal; api.saveAll(true); api.renderWorkspace(); return true; }
    if (act === 'hub-folder') { cfg.docsHubState.folderId = d.ctdVal; api.saveAll(true); api.renderWorkspace(); return true; }
    if (act === 'hub-layout') { cfg.docsHubState.layout = d.ctdVal; api.saveAll(true); api.renderWorkspace(); return true; }
    if (act === 'hub-only-mine') { cfg.docsHubState.onlyMine = !cfg.docsHubState.onlyMine; api.saveAll(true); api.renderWorkspace(); return true; }
    if (act === 'hub-clear-search') { cfg.docsHubState.search = ''; api.saveAll(true); api.renderWorkspace(); return true; }
    if (act === 'hub-sort-dir') {
      cfg.docsHubState.sortDir = cfg.docsHubState.sortDir === 'asc' ? 'desc' : 'asc';
      api.saveAll(true);
      api.renderWorkspace();
      return true;
    }
    if (act === 'hub-sort-col') {
      const hs = cfg.docsHubState;
      if (hs.sortBy === d.ctdVal) hs.sortDir = hs.sortDir === 'asc' ? 'desc' : 'asc';
      else { hs.sortBy = d.ctdVal; hs.sortDir = 'asc'; }
      api.saveAll(true);
      api.renderWorkspace();
      return true;
    }
    if (act === 'hub-open-create') {
      ui.hubCreateOpen = true;
      ui.hubCreateKind = d.ctdKind || 'doc';
      api.renderWorkspace();
      return true;
    }
    if (act === 'hub-close-create') { ui.hubCreateOpen = false; api.renderWorkspace(); return true; }
    if (act === 'hub-new-folder') {
      const name = window.prompt('Название новой папки документов:');
      if (name && name.trim()) {
        const colors = ['#5f55ee', '#10b981', '#3b82f6', '#f59e0b', '#ec4899'];
        cfg.docFolders.push({ id: uid('df'), name: name.trim(), color: colors[cfg.docFolders.length % colors.length] });
        api.saveAll(true);
        api.renderWorkspace();
      }
      return true;
    }
    if (act === 'hub-del-folder') {
      const fid = d.ctdVal;
      cfg.docFolders = (cfg.docFolders || []).filter((f) => f.id !== fid);
      (cfg.docs || []).forEach((x) => { if (x.docFolderId === fid) x.docFolderId = ''; });
      (cfg.sheets || []).forEach((x) => { if (x.docFolderId === fid) x.docFolderId = ''; });
      if (cfg.docsHubState.folderId === fid) cfg.docsHubState.folderId = 'all';
      api.saveAll(true);
      api.renderWorkspace();
      return true;
    }
    if (act === 'hub-open') {
      if (t.closest('[data-ctd-stop="1"]')) return true;
      if (d.ctdKind === 'doc' || d.ctdKind === 'sheet') {
        cfg.docsHubState.activeItem = { kind: d.ctdKind, id: d.ctdId };
        api.saveAll(true);
        api.renderWorkspace();
      } else if (d.ctdKind === 'list_info') {
        const info = api.findListInfo(d.ctdId);
        if (info) {
          getListEnrichment(cfg, d.ctdId).collapsed = false;
          api.navigateToScope({ kind: 'list', spaceId: info.space.id, folderId: info.folder ? info.folder.id : null, listId: info.list.id });
        }
      } else if (d.ctdKind === 'task_table') {
        const sk = d.ctdSk || 'all';
        if (d.ctdView) {
          if (!cfg.activeViewByScope) cfg.activeViewByScope = {};
          cfg.activeViewByScope[sk] = d.ctdView;
        }
        if (sk === 'all') api.navigateToScope({ kind: 'all' });
        else if (sk.startsWith('list:')) {
          const info = api.findListInfo(sk.slice(5));
          if (info) api.navigateToScope({ kind: 'list', spaceId: info.space.id, folderId: info.folder ? info.folder.id : null, listId: info.list.id });
        } else if (sk.startsWith('space:')) {
          api.navigateToScope({ kind: 'space', spaceId: sk.slice(6) });
        } else if (sk.startsWith('folder:')) {
          const p = sk.split(':');
          api.navigateToScope({ kind: 'folder', spaceId: p[1], folderId: p[2] });
        }
      }
      return true;
    }
    if (act === 'hub-star') {
      const item = d.ctdKind === 'doc' ? findDoc(cfg, d.ctdId) : findSheet(cfg, d.ctdId);
      if (item) { item.starred = !item.starred; item.updatedAt = nowIso(); api.saveAll(true); api.renderWorkspace(); }
      return true;
    }
    if (act === 'hub-dup') {
      if (d.ctdKind === 'doc') {
        const orig = findDoc(cfg, d.ctdId);
        if (orig) {
          const copy = JSON.parse(JSON.stringify(orig));
          copy.id = uid('doc'); copy.title = `${orig.title} (копия)`; copy.viewId = null; copy.scopeKey = ''; copy.listId = null; copy.createdAt = nowIso(); copy.updatedAt = nowIso();
          cfg.docs.push(copy);
        }
      } else if (d.ctdKind === 'sheet') {
        const orig = findSheet(cfg, d.ctdId);
        if (orig) {
          const copy = JSON.parse(JSON.stringify(orig));
          copy.id = uid('sht'); copy.title = `${orig.title} (копия)`; copy.viewId = null; copy.scopeKey = ''; copy.listId = null; copy.createdAt = nowIso(); copy.updatedAt = nowIso();
          cfg.sheets.push(copy);
        }
      }
      api.saveAll(true);
      api.renderWorkspace();
      api.toast('Копия создана', 'success');
      return true;
    }
    if (act === 'hub-del') {
      const id = d.ctdId;
      if (d.ctdKind === 'doc') {
        const doc = findDoc(cfg, id);
        if (doc && doc.viewId && doc.scopeKey && cfg.viewsByScope && Array.isArray(cfg.viewsByScope[doc.scopeKey])) {
          cfg.viewsByScope[doc.scopeKey] = cfg.viewsByScope[doc.scopeKey].filter((v) => v.id !== doc.viewId);
        }
        cfg.docs = (cfg.docs || []).filter((x) => x.id !== id);
      } else if (d.ctdKind === 'sheet') {
        const sh = findSheet(cfg, id);
        if (sh && sh.viewId && sh.scopeKey && cfg.viewsByScope && Array.isArray(cfg.viewsByScope[sh.scopeKey])) {
          cfg.viewsByScope[sh.scopeKey] = cfg.viewsByScope[sh.scopeKey].filter((v) => v.id !== sh.viewId);
        }
        cfg.sheets = (cfg.sheets || []).filter((x) => x.id !== id);
      }
      api.saveAll(true);
      api.renderWorkspace();
      api.toast('Удалено', 'warning');
      return true;
    }

    return false;
  }

  function handleChange(e, api) {
    const t = e.target;
    const cfg = api.getConfig();
    if (!cfg || !t) return false;
    const d = t.dataset;

    // File upload inside block
    if (t.matches('[data-ctd-file="blk-file-upload"]')) {
      const file = t.files && t.files[0];
      if (!file) return true;
      if (file.size > 1.5 * 1024 * 1024) {
        api.toast('Файл больше 1.5 МБ — лучше добавить ссылку по URL', 'warning');
        return true;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
        const blk = tgt && tgt.blocks.find((b) => b.id === d.ctdBid);
        if (blk) {
          blk.items = blk.items || [];
          const kb = Math.max(1, Math.round(file.size / 1024));
          blk.items.push({
            id: uid('fi'),
            name: file.name,
            kind: file.type.startsWith('image/') ? 'image' : 'file',
            url: String(reader.result || ''),
            sizeLabel: kb >= 1024 ? `${(kb / 1024).toFixed(1)} МБ` : `${kb} КБ`
          });
          tgt.owner.updatedAt = nowIso();
          api.saveAll(true);
          api.renderWorkspace();
          api.toast(`Добавлен файл «${file.name}»`, 'success');
        }
      };
      reader.readAsDataURL(file);
      return true;
    }

    // Checkboxes
    if (t.matches('[data-ctd-chk]')) {
      const k = d.ctdChk;
      if (k === 'blk-cl-toggle') {
        const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
        const blk = tgt && tgt.blocks.find((b) => b.id === d.ctdBid);
        const item = blk && (blk.items || []).find((i) => i.id === d.ctdItem);
        if (item) { item.done = t.checked; tgt.owner.updatedAt = nowIso(); api.saveAll(true); api.renderWorkspace(); }
        return true;
      }
      if (k === 'blk-tbl-totals') {
        const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
        const blk = tgt && tgt.blocks.find((b) => b.id === d.ctdBid);
        if (blk) { blk.showTotals = t.checked; tgt.owner.updatedAt = nowIso(); api.saveAll(true); api.renderWorkspace(); }
        return true;
      }
      if (k === 'sheet-summary') {
        const sh = findSheet(cfg, d.ctdSheet);
        if (sh) { sh.showSummary = t.checked; api.saveAll(true); api.renderWorkspace(); }
        return true;
      }
      if (k === 'sheet-cell') {
        const sh = findSheet(cfg, d.ctdSheet);
        const row = sh && (sh.rows || []).find((r) => r.id === d.ctdRow);
        if (row) { row.cells = row.cells || {}; row.cells[d.ctdCol] = t.checked; sh.updatedAt = nowIso(); api.saveAll(true); api.renderWorkspace(); }
        return true;
      }
    }

    // Select / change fields
    if (t.matches('[data-ctd-fld]')) {
      const k = d.ctdFld;
      if (k === 'list-status' || k === 'list-owner' || k === 'list-due' || k === 'list-priority' || k === 'list-color') {
        const en = getListEnrichment(cfg, d.ctdLid);
        if (k === 'list-status') en.status = t.value;
        else if (k === 'list-owner') en.ownerId = t.value;
        else if (k === 'list-due') en.dueDate = t.value;
        else if (k === 'list-priority') en.priority = t.value;
        else if (k === 'list-color') en.bannerColor = t.value;
        en.updatedAt = nowIso();
        api.saveAll(true);
        api.renderWorkspace();
        return true;
      }
      if (k === 'blk-hlevel') {
        const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
        const blk = tgt && tgt.blocks.find((b) => b.id === d.ctdBid);
        if (blk) { blk.level = Number(t.value) || 2; tgt.owner.updatedAt = nowIso(); api.saveAll(true); api.renderWorkspace(); }
        return true;
      }
      if (k === 'blk-callout-tone') {
        const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
        const blk = tgt && tgt.blocks.find((b) => b.id === d.ctdBid);
        if (blk) {
          blk.tone = t.value;
          blk.icon = (CALLOUT_TONES.find((x) => x.id === t.value) || CALLOUT_TONES[0]).icon;
          tgt.owner.updatedAt = nowIso();
          api.saveAll(true);
          api.renderWorkspace();
        }
        return true;
      }
      if (k === 'blk-code-lang') {
        const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
        const blk = tgt && tgt.blocks.find((b) => b.id === d.ctdBid);
        if (blk) { blk.lang = t.value; tgt.owner.updatedAt = nowIso(); api.saveAll(true); }
        return true;
      }
      if (k === 'doc-status') {
        const doc = findDoc(cfg, d.ctdDoc);
        if (doc) { doc.status = t.value; doc.updatedAt = nowIso(); api.saveAll(true); }
        return true;
      }
      if (k === 'doc-folder') {
        const doc = findDoc(cfg, d.ctdDoc);
        if (doc) { doc.docFolderId = t.value; doc.updatedAt = nowIso(); api.saveAll(true); }
        return true;
      }
      if (k === 'sheet-status') {
        const sh = findSheet(cfg, d.ctdSheet);
        if (sh) { sh.status = t.value; sh.updatedAt = nowIso(); api.saveAll(true); }
        return true;
      }
      if (k === 'sheet-folder') {
        const sh = findSheet(cfg, d.ctdSheet);
        if (sh) { sh.docFolderId = t.value; sh.updatedAt = nowIso(); api.saveAll(true); }
        return true;
      }
      if (k === 'sheet-col-type') {
        const sh = findSheet(cfg, d.ctdSheet);
        const col = sh && sh.columns.find((c) => c.id === d.ctdCol);
        if (col) {
          col.type = t.value;
          if (col.type === 'select' && !Array.isArray(col.options)) col.options = ['План', 'В работе', 'Готово'];
          sh.updatedAt = nowIso();
          api.saveAll(true);
          api.renderWorkspace();
        }
        return true;
      }
      if (k === 'sheet-col-opts') {
        const sh = findSheet(cfg, d.ctdSheet);
        const col = sh && sh.columns.find((c) => c.id === d.ctdCol);
        if (col) {
          col.options = t.value.split(',').map((s) => s.trim()).filter(Boolean);
          sh.updatedAt = nowIso();
          api.saveAll(true);
          api.renderWorkspace();
        }
        return true;
      }
      if (k === 'sheet-cell') {
        const sh = findSheet(cfg, d.ctdSheet);
        const row = sh && (sh.rows || []).find((r) => r.id === d.ctdRow);
        if (row) { row.cells = row.cells || {}; row.cells[d.ctdCol] = t.value; sh.updatedAt = nowIso(); api.saveAll(true); }
        return true;
      }
      if (k === 'hub-create-kind') { ui.hubCreateKind = t.value; api.renderWorkspace(); return true; }
      if (k === 'hub-sort') { cfg.docsHubState.sortBy = t.value; api.saveAll(true); api.renderWorkspace(); return true; }
      if (k === 'hub-group') { cfg.docsHubState.groupBy = t.value; api.saveAll(true); api.renderWorkspace(); return true; }
      if (k === 'hub-space') { cfg.docsHubState.spaceId = t.value; api.saveAll(true); api.renderWorkspace(); return true; }
      if (k === 'hub-status') { cfg.docsHubState.status = t.value; api.saveAll(true); api.renderWorkspace(); return true; }
      if (k === 'hub-item-folder') {
        const item = d.ctdKind === 'doc' ? findDoc(cfg, d.ctdId) : findSheet(cfg, d.ctdId);
        if (item) { item.docFolderId = t.value; item.updatedAt = nowIso(); api.saveAll(true); api.renderWorkspace(); }
        return true;
      }
    }

    return false;
  }

  function handleInput(e, api) {
    const t = e.target;
    const cfg = api.getConfig();
    if (!cfg || !t || !t.matches('[data-ctd-inp]')) return false;
    const d = t.dataset;
    const k = d.ctdInp;

    // Live search inputs (preserve cursor)
    if (k === 'hub-search') {
      const pos = t.selectionStart;
      cfg.docsHubState.search = t.value;
      api.saveAll(true);
      api.renderWorkspace();
      const inp = document.getElementById('ctd-hub-search');
      if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (_) {} }
      return true;
    }
    if (k === 'sheet-search') {
      const sh = findSheet(cfg, d.ctdSheet);
      if (sh) {
        const pos = t.selectionStart;
        sh.searchQuery = t.value;
        api.saveAll(true);
        api.renderWorkspace();
        const inp = document.getElementById('ctd-sheet-search');
        if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (_) {} }
      }
      return true;
    }

    // Mutate without full re-render so cursor & focus stay rock solid
    if (k === 'list-summary') {
      const en = getListEnrichment(cfg, d.ctdLid);
      en.summary = t.value; en.updatedAt = nowIso(); api.saveAll(true); return true;
    }
    if (k === 'doc-title') {
      const doc = findDoc(cfg, d.ctdDoc);
      if (doc) {
        doc.title = t.value; doc.updatedAt = nowIso();
        syncLinkedViewName(cfg, doc, t.value.trim() || 'Документ');
        api.saveAll(true);
      }
      return true;
    }
    if (k === 'doc-page-title') {
      const doc = findDoc(cfg, d.ctdDoc);
      const pg = doc && doc.pages.find((p) => p.id === d.ctdPid);
      if (pg) { pg.title = t.value; doc.updatedAt = nowIso(); api.saveAll(true); }
      return true;
    }
    if (k === 'sheet-title') {
      const sh = findSheet(cfg, d.ctdSheet);
      if (sh) {
        sh.title = t.value; sh.updatedAt = nowIso();
        syncLinkedViewName(cfg, sh, t.value.trim() || 'Таблица');
        api.saveAll(true);
      }
      return true;
    }
    if (k === 'sheet-col-name') {
      const sh = findSheet(cfg, d.ctdSheet);
      const col = sh && sh.columns.find((c) => c.id === d.ctdCol);
      if (col) { col.name = t.value; sh.updatedAt = nowIso(); api.saveAll(true); }
      return true;
    }
    if (k === 'sheet-cell') {
      const sh = findSheet(cfg, d.ctdSheet);
      const row = sh && (sh.rows || []).find((r) => r.id === d.ctdRow);
      if (row) { row.cells = row.cells || {}; row.cells[d.ctdCol] = t.value; sh.updatedAt = nowIso(); api.saveAll(true); }
      return true;
    }

    // Block inputs
    const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
    const blk = tgt && tgt.blocks.find((b) => b.id === d.ctdBid);
    if (!blk) return false;
    if (k === 'blk-htext') blk.text = t.value;
    else if (k === 'blk-text') blk.body = t.value;
    else if (k === 'blk-callout-title') blk.title = t.value;
    else if (k === 'blk-callout-body') blk.body = t.value;
    else if (k === 'blk-cl-title') blk.title = t.value;
    else if (k === 'blk-cl-text') {
      const it = (blk.items || []).find((i) => i.id === d.ctdItem);
      if (it) it.text = t.value;
    } else if (k === 'blk-tbl-title') blk.title = t.value;
    else if (k === 'blk-tbl-col') blk.columns[Number(d.ctdCi)] = t.value;
    else if (k === 'blk-tbl-cell') {
      const ri = Number(d.ctdRi);
      if (blk.rows[ri]) blk.rows[ri][Number(d.ctdCi)] = t.value;
    } else if (k === 'blk-kpi-f') {
      const mi = Number(d.ctdMi);
      if (blk.items && blk.items[mi]) blk.items[mi][d.ctdMf] = t.value;
    } else if (k === 'blk-code-body') blk.code = t.value;
    else if (k === 'blk-links-title') blk.title = t.value;
    else if (k === 'blk-files-title') blk.title = t.value;
    else if (k === 'blk-tref-title') blk.title = t.value;
    else if (k === 'blk-quote-text') blk.text = t.value;
    else if (k === 'blk-quote-author') blk.author = t.value;
    tgt.owner.updatedAt = nowIso();
    api.saveAll(true);
    return true;
  }

  function handleSubmit(e, api) {
    const form = e.target;
    const cfg = api.getConfig();
    if (!cfg || !form || !form.matches('[data-ctd-form]')) return false;
    e.preventDefault();
    const d = form.dataset;
    const k = d.ctdForm;

    if (k === 'list-tag-add') {
      const val = ((form.querySelector('input') || {}).value || '').trim().replace(/^#/, '').toLowerCase();
      if (val) {
        const en = getListEnrichment(cfg, d.ctdLid);
        if (!en.tags.includes(val)) en.tags.push(val);
        en.updatedAt = nowIso();
      }
      ui.tagInputOpen = null;
      api.saveAll(true);
      api.renderWorkspace();
      return true;
    }
    if (k === 'doc-tag-add') {
      const val = ((form.querySelector('input') || {}).value || '').trim().replace(/^#/, '').toLowerCase();
      const doc = findDoc(cfg, d.ctdDoc);
      if (val && doc) {
        doc.tags = doc.tags || [];
        if (!doc.tags.includes(val)) doc.tags.push(val);
        doc.updatedAt = nowIso();
      }
      ui.tagInputOpen = null;
      api.saveAll(true);
      api.renderWorkspace();
      return true;
    }
    if (k === 'blk-cl-add') {
      const inp = form.querySelector('input');
      const val = (inp && inp.value.trim()) || '';
      const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
      const blk = tgt && tgt.blocks.find((b) => b.id === d.ctdBid);
      if (val && blk) {
        blk.items = blk.items || [];
        blk.items.push({ id: uid('ci'), text: val, done: false });
        tgt.owner.updatedAt = nowIso();
        api.saveAll(true);
        api.renderWorkspace();
      }
      return true;
    }
    if (k === 'blk-link-add') {
      const title = (form.elements.title && form.elements.title.value.trim()) || '';
      const rawUrl = (form.elements.url && form.elements.url.value.trim()) || '';
      const badge = (form.elements.badge && form.elements.badge.value.trim()) || '';
      const safe = sanitizeUrl(rawUrl);
      if (!safe) { api.toast('Укажите корректную ссылку (https://...)', 'warning'); return true; }
      const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
      const blk = tgt && tgt.blocks.find((b) => b.id === d.ctdBid);
      if (blk) {
        blk.items = blk.items || [];
        blk.items.push({ title: title || rawUrl, url: safe, badge });
        tgt.owner.updatedAt = nowIso();
        api.saveAll(true);
        api.renderWorkspace();
      }
      return true;
    }
    if (k === 'blk-file-url-add') {
      const name = (form.elements.name && form.elements.name.value.trim()) || 'Файл';
      const safe = sanitizeUrl(form.elements.url && form.elements.url.value.trim());
      const kind = (form.elements.kind && form.elements.kind.value) || 'file';
      if (!safe) { api.toast('Некорректный URL файла', 'warning'); return true; }
      const tgt = getBlocksTarget(d.ctdTt, d.ctdTid, d.ctdPid, cfg);
      const blk = tgt && tgt.blocks.find((b) => b.id === d.ctdBid);
      if (blk) {
        blk.items = blk.items || [];
        blk.items.push({ id: uid('fi'), name, kind, url: safe, sizeLabel: 'URL' });
        ui.fileUrlFormBlockId = null;
        tgt.owner.updatedAt = nowIso();
        api.saveAll(true);
        api.renderWorkspace();
      }
      return true;
    }
    if (k === 'hub-create') {
      const kind = (form.elements.kind && form.elements.kind.value) || 'doc';
      const title = (form.elements.title && form.elements.title.value.trim()) || (kind === 'sheet' ? 'Новая таблица' : 'Новый документ');
      const folderId = (form.elements.folderId && form.elements.folderId.value) || '';
      const listId = (form.elements.listId && form.elements.listId.value) || '';
      const tplId = (form.elements.template && form.elements.template.value) || '';
      const me = api.getCurrentUser();
      let created;
      if (kind === 'doc') {
        const tpl = TEMPLATES.find((x) => x.id === tplId);
        created = makeDefaultDoc({ title, docFolderId: folderId, authorId: me ? me.id : '', blocks: tpl ? tpl.build() : undefined });
        cfg.docs.push(created);
      } else {
        created = makeDefaultSheet({ title, docFolderId: folderId, authorId: me ? me.id : '' });
        cfg.sheets.push(created);
      }
      if (listId) bindItemToList(cfg, kind, created.id, listId, api);
      ui.hubCreateOpen = false;
      cfg.docsHubState.activeItem = { kind, id: created.id };
      api.saveAll(true);
      api.renderWorkspace();
      api.toast(listId ? `Создано и добавлено в виды листа` : `Создано в пространстве документов`, 'success');
      return true;
    }
    return false;
  }

  function handleKeydown(e) {
    if (e.key === 'Escape' && (ui.paletteOpen || ui.templateMenuOpen || ui.editingColId || ui.hubCreateOpen || ui.tagInputOpen)) {
      ui.paletteOpen = null;
      ui.templateMenuOpen = null;
      ui.editingColId = null;
      ui.hubCreateOpen = false;
      ui.tagInputOpen = null;
      return true;
    }
    return false;
  }

  window.LaconioTasksDocs = {
    ensureConfig,
    getHubBadgeCount,
    renderListEnrichmentHtml,
    renderDocViewHtml,
    renderSheetViewHtml,
    renderDocsHubHtml,
    createLinkedItemForView,
    attachViewIdToItem,
    syncViewRename,
    syncViewDuplicate,
    syncViewDelete,
    handleClick,
    handleChange,
    handleInput,
    handleSubmit,
    handleKeydown
  };
})();
