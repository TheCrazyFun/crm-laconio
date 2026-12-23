/* ==========================================================================
   Hub Laconio — Custom Financial Folders, Notion-Style Reports & Live Charts
   Exposes window.LaconioFinanceDocs
   Persists custom folders & documents in localStorage ('laconio_finance_docs_v1')
   Zero external libraries · Light & Dark via tokens.css
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'laconio_finance_docs_v1';

  const FOLDER_EMOJIS = ['💎', '🗂️', '📊', '💰', '🧾', '🚀', '🤝', '📈', '🏦', '📌', '⚡', '🎯'];
  const PAGE_EMOJIS = ['💎', '📊', '📝', '💰', '🚀', '🤝', '📈', '🧮', '🧾', '📌', '🎯', '⚡', '🏦', '🪙', '📅', '📋'];
  const ACCENT_COLORS = ['#5f55ee', '#16a34a', '#2563eb', '#d97706', '#ec4899', '#64748b'];

  const COVERS = [
    { id: '', label: 'Без обложки' },
    { id: 'purple', label: 'Индиго' },
    { id: 'emerald', label: 'Изумруд' },
    { id: 'ocean', label: 'Океан' },
    { id: 'amber', label: 'Янтарь' },
    { id: 'sunset', label: 'Закат' },
    { id: 'slate', label: 'Графит' }
  ];

  const STATUS_OPTIONS = {
    active: { label: 'Активный', badge: 'is-green' },
    draft: { label: 'Черновик', badge: 'is-amber' },
    archived: { label: 'Архив', badge: 'is-neutral' }
  };

  const CALLOUT_TONES = [
    { id: 'purple', label: 'Фиолетовый' },
    { id: 'green', label: 'Зелёный' },
    { id: 'amber', label: 'Янтарный' },
    { id: 'red', label: 'Красный' },
    { id: 'neutral', label: 'Нейтральный' }
  ];

  const COLUMN_TYPES = [
    { id: 'text', label: 'Текст' },
    { id: 'person', label: 'Участник' },
    { id: 'money', label: 'Сумма (₽)' },
    { id: 'number', label: 'Число' },
    { id: 'date', label: 'Дата' },
    { id: 'select', label: 'Тег / Статус' },
    { id: 'checkbox', label: 'Чекбокс' }
  ];

  const SUMMARY_TYPES = [
    { id: 'sum', label: 'Сумма' },
    { id: 'avg', label: 'Среднее' },
    { id: 'count', label: 'Записей' },
    { id: 'none', label: 'Нет' }
  ];

  const CHART_PALETTE = [
    '#5f55ee', '#16a34a', '#2563eb', '#d97706', '#ec4899',
    '#0ea5e9', '#14b8a6', '#8b5cf6', '#f97316', '#ef4444'
  ];

  // =========================================================================
  // Utilities
  // =========================================================================

  function uid(prefix) {
    return `${prefix || 'id'}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function formatDateRu(iso) {
    if (!iso) return '—';
    const parts = String(iso).split('-').map(Number);
    if (parts.length < 3 || !parts[0]) return String(iso);
    const months = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
    return `${String(parts[2]).padStart(2, '0')} ${months[(parts[1] || 1) - 1]} ${parts[0]}`;
  }

  function formatDateShort(iso) {
    if (!iso) return '';
    const parts = String(iso).split('-').map(Number);
    if (parts.length < 3 || !parts[0]) return String(iso);
    return `${String(parts[2]).padStart(2, '0')}.${String(parts[1]).padStart(2, '0')}`;
  }

  function formatRelativeRu(isoStr) {
    if (!isoStr) return 'только что';
    const ts = new Date(isoStr).getTime();
    if (Number.isNaN(ts)) return String(isoStr);
    const diffSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (diffSec < 60) return 'только что';
    const diffMin = Math.round(diffSec / 60);
    if (diffMin < 60) return `${diffMin} мин назад`;
    const diffH = Math.round(diffMin / 60);
    if (diffH < 24) return `${diffH} ч назад`;
    const d = new Date(ts);
    return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
  }

  function hashColor(str) {
    let h = 0;
    const s = String(str || 'x');
    for (let i = 0; i < s.length; i++) {
      h = ((h << 5) - h) + s.charCodeAt(i);
      h |= 0;
    }
    return CHART_PALETTE[Math.abs(h) % CHART_PALETTE.length];
  }

  function initials(name) {
    const parts = String(name || '?').trim().split(/[\s_.-]+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function toNumber(v) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    if (v == null || v === '') return 0;
    const cleaned = String(v).replace(/\s+/g, '').replace(',', '.').replace(/[^\d.-]/g, '');
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : 0;
  }

  function renderMarkdownLite(text) {
    const raw = String(text || '');
    if (!raw.trim()) return '<p class="lfd-prose-empty">Пустой текстовый блок</p>';
    const lines = raw.split(/\r?\n/);
    const out = [];
    let inList = false;
    const inline = (line) => {
      let s = esc(line);
      s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
      s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      s = s.replace(/(^|\s)\*([^*]+)\*(?=\s|$|[.,!?;:])/g, '$1<em>$2</em>');
      return s;
    };
    lines.forEach((line) => {
      const t = line.trim();
      if (!t) {
        if (inList) { out.push('</ul>'); inList = false; }
        return;
      }
      if (/^[-•*]\s+/.test(t)) {
        if (!inList) { out.push('<ul>'); inList = true; }
        out.push(`<li>${inline(t.replace(/^[-•*]\s+/, ''))}</li>`);
      } else {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push(`<p>${inline(t)}</p>`);
      }
    });
    if (inList) out.push('</ul>');
    return out.join('');
  }

  function dIcon(name, size) {
    const s = size || 14;
    const a = `width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
    switch (name) {
      case 'folder': return `<svg ${a}><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`;
      case 'file': return `<svg ${a}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`;
      case 'arrow-up': return `<svg ${a}><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>`;
      case 'arrow-down': return `<svg ${a}><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>`;
      case 'copy': return `<svg ${a}><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
      case 'settings': return `<svg ${a}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
      case 'eye': return `<svg ${a}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
      case 'pencil': return `<svg ${a}><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`;
      case 'table': return `<svg ${a}><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="9" x2="9" y2="21"/></svg>`;
      case 'pie': return `<svg ${a}><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>`;
      case 'bar': return `<svg ${a}><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>`;
      case 'kpi': return `<svg ${a}><rect x="3" y="4" width="8" height="7" rx="1.5"/><rect x="13" y="4" width="8" height="7" rx="1.5"/><rect x="3" y="13" width="8" height="7" rx="1.5"/><rect x="13" y="13" width="8" height="7" rx="1.5"/></svg>`;
      case 'heading': return `<svg ${a}><path d="M6 4v16"/><path d="M18 4v16"/><path d="M6 12h12"/></svg>`;
      case 'text': return `<svg ${a}><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="14" y2="18"/></svg>`;
      case 'callout': return `<svg ${a}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
      case 'check-square': return `<svg ${a}><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`;
      case 'minus': return `<svg ${a}><line x1="5" y1="12" x2="19" y2="12"/></svg>`;
      case 'message': return `<svg ${a}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`;
      case 'columns': return `<svg ${a}><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="3" x2="12" y2="21"/></svg>`;
      case 'send': return `<svg ${a}><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`;
      case 'plus': return `<svg ${a}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;
      case 'trash': return `<svg ${a}><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`;
      case 'edit': return `<svg ${a}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
      case 'download': return `<svg ${a}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;
      case 'chevron-down': return `<svg ${a}><polyline points="6 9 12 15 18 9"/></svg>`;
      case 'chevron-right': return `<svg ${a}><polyline points="9 18 15 12 9 6"/></svg>`;
      case 'close': return `<svg ${a}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
      case 'search': return `<svg ${a}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
      case 'maximize': return `<svg ${a}><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`;
      default: return '';
    }
  }

  function triggerDownload(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function daysAgo(n) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // =========================================================================
  // Templates & Rich Seed Data
  // =========================================================================

  function buildInvestmentsBlocks() {
    const tblId = 'tbl-inv-' + Math.random().toString(36).slice(2, 6);
    return {
      tblId,
      blocks: [
        {
          id: uid('blk'),
          type: 'callout',
          icon: '📌',
          tone: 'purple',
          title: 'Условия учёта и возврата инвестиций',
          text: 'Все вложения фиксируются по дате фактической оплаты и подтверждаются чеками в канале #финансы. После выхода сервера в чистую прибыль возврат идёт пропорционально доле каждого участника.'
        },
        {
          id: uid('blk'),
          type: 'kpi',
          cards: [
            { id: uid('kpi'), title: 'Всего вложено', color: 'green', mode: 'table', tableBlockId: tblId, columnId: 'amount', agg: 'sum', goalValue: 250000, manualValue: '', subtitle: 'Подтверждённая сумма' },
            { id: uid('kpi'), title: 'Собрано к цели (250k)', color: 'purple', mode: 'table', tableBlockId: tblId, columnId: 'amount', agg: 'goalPct', goalValue: 250000, manualValue: '', subtitle: 'Цель бюджета запуска' },
            { id: uid('kpi'), title: 'Инвесторов', color: 'blue', mode: 'table', tableBlockId: tblId, columnId: 'investor', agg: 'unique', goalValue: 0, manualValue: '', subtitle: 'Участников в таблице' },
            { id: uid('kpi'), title: 'Средний взнос', color: 'amber', mode: 'table', tableBlockId: tblId, columnId: 'amount', agg: 'avg', goalValue: 0, manualValue: '', subtitle: 'На одну запись реестра' }
          ]
        },
        {
          id: uid('blk'),
          type: 'charts',
          layout: 'grid-2',
          items: [
            { id: uid('cht'), title: 'Доли вложений по участникам', subtitle: 'Кольцевая диаграмма обновляется мгновенно из таблицы', chartType: 'donut', sourceTableId: tblId, groupByColId: 'investor', valueColId: 'amount', goalAmount: 250000, cumulative: false },
            { id: uid('cht'), title: 'Вложения по категориям', subtitle: 'Сравнение затрат на запуск сервера', chartType: 'bar', sourceTableId: tblId, groupByColId: 'category', valueColId: 'amount', goalAmount: 250000, cumulative: false }
          ]
        },
        {
          id: tblId,
          type: 'table',
          title: 'Реестр вложений в запуск сервера',
          description: 'Изменяйте суммы или добавляйте новые строки — KPI и все диаграммы пересчитаются автоматически.',
          columns: [
            { id: 'date', name: 'Дата', type: 'date', summary: 'none' },
            { id: 'investor', name: 'Участник', type: 'person', summary: 'none' },
            { id: 'purpose', name: 'Назначение', type: 'text', summary: 'none' },
            {
              id: 'category',
              name: 'Категория',
              type: 'select',
              summary: 'none',
              options: [
                { label: 'Хостинг', color: '#2563eb' },
                { label: 'Разработка', color: '#5f55ee' },
                { label: 'Дизайн / 3D', color: '#ec4899' },
                { label: 'Реклама', color: '#d97706' },
                { label: 'Инфраструктура', color: '#14b8a6' }
              ]
            },
            { id: 'amount', name: 'Сумма (₽)', type: 'money', summary: 'sum' },
            {
              id: 'status',
              name: 'Статус',
              type: 'select',
              summary: 'none',
              options: [
                { label: 'Внесено', color: '#16a34a' },
                { label: 'Ожидается', color: '#d97706' },
                { label: 'Компенсировано', color: '#5f55ee' }
              ]
            },
            { id: 'comment', name: 'Комментарий', type: 'text', summary: 'count' }
          ],
          rows: [
            { id: uid('row'), cells: { date: daysAgo(34), investor: 'Алексей Волков', purpose: 'Аренда Hetzner AX102 (3 мес)', category: 'Хостинг', amount: 42000, status: 'Внесено', comment: 'Оплата с личной карты, инвойс #HZ-904' } },
            { id: uid('row'), cells: { date: daysAgo(28), investor: 'Дмитрий Соколов', purpose: 'DDoS-защита TCPShield + домены', category: 'Инфраструктура', amount: 18500, status: 'Внесено', comment: 'Прокси EU + laconio.me на 2 года' } },
            { id: uid('row'), cells: { date: daysAgo(24), investor: 'Иван Морозов', purpose: 'Плагины ядра и лицензии', category: 'Разработка', amount: 26000, status: 'Внесено', comment: 'ModelEngine, MythicMobs, сборка MCP' } },
            { id: uid('row'), cells: { date: daysAgo(19), investor: 'Алексей Волков', purpose: 'YouTube-интеграции на запуск', category: 'Реклама', amount: 35000, status: 'Внесено', comment: 'Предоплата 2 блогерам (апрельский запуск)' } },
            { id: uid('row'), cells: { date: daysAgo(14), investor: 'Сергей Крылов', purpose: '3D-модели скинов и боссов', category: 'Дизайн / 3D', amount: 21500, status: 'Внесено', comment: 'Пак «Дракон Пустоты» и броня сезона' } },
            { id: uid('row'), cells: { date: daysAgo(9), investor: 'Дмитрий Соколов', purpose: 'Билдер-студия (Спавн и лобби)', category: 'Дизайн / 3D', amount: 19500, status: 'Внесено', comment: 'Финальный расчёт за карту хаба' } },
            { id: uid('row'), cells: { date: daysAgo(5), investor: 'Иван Морозов', purpose: 'Закупка рекламы в Telegram Ads', category: 'Реклама', amount: 15000, status: 'Внесено', comment: 'Тестовая связка на привлечение кланов' } },
            { id: uid('row'), cells: { date: daysAgo(1), investor: 'Сергей Крылов', purpose: 'Резервная VPS-нода для тестов', category: 'Хостинг', amount: 15000, status: 'Ожидается', comment: 'Запланированный взнос на среду' } }
          ]
        },
        {
          id: uid('blk'),
          type: 'charts',
          layout: 'single',
          items: [
            { id: uid('cht'), title: 'Прогресс бюджета запуска (Цель: 250 000 ₽)', subtitle: 'Наглядное распределение собранных средств по участникам и остаток до цели', chartType: 'goal', sourceTableId: tblId, groupByColId: 'investor', valueColId: 'amount', goalAmount: 250000, cumulative: false }
          ]
        },
        {
          id: uid('blk'),
          type: 'heading',
          level: 2,
          text: 'Порядок возврата и договорённости'
        },
        {
          id: uid('blk'),
          type: 'text',
          text: 'Первоначально **100% чистой прибыли** (за вычетом ежемесячного хостинга и обязательных комиссий) направляется в фонд погашения личных вложений.\n- Выплаты проводятся раз в месяц — **1-го числа** после закрытия сверки в разделе «Обзор».\n- После полного возврата вложений доли распределяются согласно отдельному документу `Распределение прибыли`.\n- Все новые чеки добавляйте в таблицу выше с указанием категории и комментария.'
        },
        {
          id: uid('blk'),
          type: 'checklist',
          title: 'Чеклист запуска и сверки',
          items: [
            { id: uid('chk'), text: 'Собрать чеки за Hetzner AX102 и TCPShield', done: true },
            { id: uid('chk'), text: 'Подтвердить финальные суммы с Иваном и Сергеем', done: true },
            { id: uid('chk'), text: 'Закрыть ожидаемый взнос 15 000 ₽ на тестовую VPS-ноду', done: false },
            { id: uid('chk'), text: 'Согласовать дату первой выплаты возврата вложений', done: false }
          ]
        }
      ]
    };
  }

  function buildBudgetBlocks() {
    const tblId = 'tbl-bud-' + Math.random().toString(36).slice(2, 6);
    return [
      {
        id: uid('blk'),
        type: 'kpi',
        cards: [
          { id: uid('kpi'), title: 'Запланировано', color: 'blue', mode: 'table', tableBlockId: tblId, columnId: 'plan', agg: 'sum', goalValue: 0, manualValue: '', subtitle: 'Утверждённый бюджет' },
          { id: uid('kpi'), title: 'Фактически потрачено', color: 'amber', mode: 'table', tableBlockId: tblId, columnId: 'fact', agg: 'sum', goalValue: 0, manualValue: '', subtitle: 'Текущие затраты' },
          { id: uid('kpi'), title: 'Статей бюджета', color: 'purple', mode: 'table', tableBlockId: tblId, columnId: 'item', agg: 'count', goalValue: 0, manualValue: '', subtitle: 'Всего позиций' }
        ]
      },
      {
        id: uid('blk'),
        type: 'charts',
        layout: 'grid-2',
        items: [
          { id: uid('cht'), title: 'План по статьям', subtitle: 'Распределение лимитов', chartType: 'bar', sourceTableId: tblId, groupByColId: 'item', valueColId: 'plan', goalAmount: 150000, cumulative: false },
          { id: uid('cht'), title: 'Факт по статьям', subtitle: 'Фактические траты', chartType: 'donut', sourceTableId: tblId, groupByColId: 'item', valueColId: 'fact', goalAmount: 150000, cumulative: false }
        ]
      },
      {
        id: tblId,
        type: 'table',
        title: 'Бюджет: План / Факт',
        description: 'Сравнивайте запланированные расходы сезона с реальными оплатами.',
        columns: [
          { id: 'item', name: 'Статья расходов', type: 'text', summary: 'none' },
          { id: 'owner', name: 'Ответственный', type: 'person', summary: 'none' },
          { id: 'plan', name: 'План (₽)', type: 'money', summary: 'sum' },
          { id: 'fact', name: 'Факт (₽)', type: 'money', summary: 'sum' },
          {
            id: 'state',
            name: 'Статус',
            type: 'select',
            summary: 'none',
            options: [
              { label: 'В лимите', color: '#16a34a' },
              { label: 'Перерасход', color: '#dc2626' },
              { label: 'Запланировано', color: '#64748b' }
            ]
          },
          { id: 'paid', name: 'Оплачено', type: 'checkbox', summary: 'none' }
        ],
        rows: [
          { id: uid('row'), cells: { item: 'Хостинг и защита', owner: 'Алексей Волков', plan: 30000, fact: 26400, state: 'В лимите', paid: true } },
          { id: uid('row'), cells: { item: 'Разработка контента', owner: 'Иван Морозов', plan: 45000, fact: 48000, state: 'Перерасход', paid: true } },
          { id: uid('row'), cells: { item: 'Маркетинг и блогеры', owner: 'Дмитрий Соколов', plan: 50000, fact: 35000, state: 'В лимите', paid: true } },
          { id: uid('row'), cells: { item: 'Призовой фонд ивентов', owner: 'Алина Белова', plan: 20000, fact: 0, state: 'Запланировано', paid: false } }
        ]
      },
      {
        id: uid('blk'),
        type: 'text',
        text: 'Краткий вывод: на текущий момент бюджет сезона выполняется в рамках лимита, небольшой перерасход по разработке перекрыт экономией на хостинге.'
      }
    ];
  }

  function buildProfitSplitBlocks() {
    const tblId = 'tbl-split-' + Math.random().toString(36).slice(2, 6);
    return [
      {
        id: uid('blk'),
        type: 'callout',
        icon: '🤝',
        tone: 'green',
        title: 'Правило распределения чистой прибыли',
        text: 'Сначала формируется резервный фонд (15%), оставшиеся 85% распределяются между участниками согласно зафиксированным долям.'
      },
      {
        id: uid('blk'),
        type: 'kpi',
        cards: [
          { id: uid('kpi'), title: 'К распределению', color: 'green', mode: 'table', tableBlockId: tblId, columnId: 'payout', agg: 'sum', goalValue: 0, manualValue: '', subtitle: 'Сумма выплат' },
          { id: uid('kpi'), title: 'Сумма долей (%)', color: 'purple', mode: 'table', tableBlockId: tblId, columnId: 'share', agg: 'sum', goalValue: 100, manualValue: '', subtitle: 'Должно быть 100%' },
          { id: uid('kpi'), title: 'Участников', color: 'blue', mode: 'table', tableBlockId: tblId, columnId: 'member', agg: 'unique', goalValue: 0, manualValue: '', subtitle: 'Получатели доли' }
        ]
      },
      {
        id: uid('blk'),
        type: 'charts',
        layout: 'single',
        items: [
          { id: uid('cht'), title: 'Распределение долей команды', subtitle: 'Проценты из таблицы долей', chartType: 'donut', sourceTableId: tblId, groupByColId: 'member', valueColId: 'payout', goalAmount: 100000, cumulative: false }
        ]
      },
      {
        id: tblId,
        type: 'table',
        title: 'Таблица долей и выплат',
        description: 'Укажите процент участия и расчётную выплату за отчётный месяц.',
        columns: [
          { id: 'member', name: 'Участник', type: 'person', summary: 'none' },
          { id: 'role', name: 'Зона ответственности', type: 'text', summary: 'none' },
          { id: 'share', name: 'Доля (%)', type: 'number', summary: 'sum' },
          { id: 'payout', name: 'Выплата (₽)', type: 'money', summary: 'sum' },
          { id: 'sent', name: 'Переведено', type: 'checkbox', summary: 'none' }
        ],
        rows: [
          { id: uid('row'), cells: { member: 'Алексей Волков', role: 'Основатель, маркетинг', share: 40, payout: 40000, sent: true } },
          { id: uid('row'), cells: { member: 'Дмитрий Соколов', role: 'Экономика, финансы', share: 25, payout: 25000, sent: false } },
          { id: uid('row'), cells: { member: 'Иван Морозов', role: 'Разработка ядра', share: 20, payout: 20000, sent: false } },
          { id: uid('row'), cells: { member: 'Сергей Крылов', role: 'Дизайн и механики', share: 15, payout: 15000, sent: false } }
        ]
      }
    ];
  }

  function buildNoteBlocks() {
    return [
      { id: uid('blk'), type: 'heading', level: 2, text: 'Ключевые тезисы' },
      { id: uid('blk'), type: 'text', text: 'Опишите финансовую идею, договорённость или результаты обсуждения.\n- Используйте **жирный текст**, *курсив* и `кодовые пометки`.\n- При необходимости добавьте таблицу и диаграмму кнопками ниже.' },
      { id: uid('blk'), type: 'callout', icon: '💡', tone: 'amber', title: 'На что обратить внимание', text: 'Зафиксируйте риски, сроки и ответственных перед переходом к реализации.' },
      {
        id: uid('blk'),
        type: 'checklist',
        title: 'Следующие шаги',
        items: [
          { id: uid('chk'), text: 'Сверить цифры с текущим отчётом', done: false },
          { id: uid('chk'), text: 'Обсудить в команде и обновить статус страницы', done: false }
        ]
      }
    ];
  }

  const TEMPLATES = [
    {
      id: 'investments',
      icon: '💎',
      title: 'Вложения в сервер',
      desc: 'KPI, кольцевая + столбчатая диаграммы, таблица взносов, прогресс цели и чеклист',
      cover: 'purple',
      build: () => buildInvestmentsBlocks().blocks
    },
    {
      id: 'budget',
      icon: '📊',
      title: 'Бюджет проекта / Сезона',
      desc: 'План/Факт таблица со статусами, KPI-сводка и сравнительные диаграммы',
      cover: 'ocean',
      build: buildBudgetBlocks
    },
    {
      id: 'profit_split',
      icon: '🤝',
      title: 'Распределение прибыли',
      desc: 'Доли участников в процентах, расчёт выплат и диаграмма долей',
      cover: 'emerald',
      build: buildProfitSplitBlocks
    },
    {
      id: 'note',
      icon: '📝',
      title: 'Финансовая заметка',
      desc: 'Заголовок, форматированный текст, выноска и список задач',
      cover: 'amber',
      build: buildNoteBlocks
    },
    {
      id: 'blank',
      icon: '📄',
      title: 'Пустая страница',
      desc: 'Начните с чистого листа и соберите любые блоки сами',
      cover: '',
      build: () => [
        { id: uid('blk'), type: 'heading', level: 2, text: 'Новый раздел' },
        { id: uid('blk'), type: 'text', text: '' }
      ]
    }
  ];

  function buildSeedStore() {
    const now = new Date().toISOString();
    const inv = buildInvestmentsBlocks();
    return {
      version: 1,
      folders: [
        { id: 'f-invest', name: 'Вложения в сервер', icon: '💎', color: '#5f55ee', collapsed: false, createdAt: now },
        { id: 'f-notes', name: 'Личные заметки', icon: '🗂️', color: '#10b981', collapsed: true, createdAt: now }
      ],
      pages: [
        {
          id: 'p-investments',
          folderId: 'f-invest',
          title: 'Кто сколько вложил в сервер',
          subtitle: 'Учёт личных вложений команды в запуск, хостинг, разработку и продвижение Laconio',
          icon: '💎',
          cover: 'purple',
          status: 'active',
          wide: true,
          updatedAt: now,
          author: 'Алексей Волков',
          blocks: inv.blocks,
          comments: [
            {
              id: uid('cmt'),
              author: 'Алексей Волков',
              color: '#f59e0b',
              text: 'Добавил все оплаченные чеки за первый месяц и рекламу. Просьба сверить суммы и занести новые траты прямо в таблицу.',
              createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
            },
            {
              id: uid('cmt'),
              author: 'Дмитрий Соколов',
              color: '#a855f7',
              text: 'Сверил по выписке: TCPShield и билдер-студия сходятся до рубля. Остался только запланированный взнос Сергея на тестовую ноду.',
              createdAt: new Date(Date.now() - 3600000 * 5).toISOString()
            }
          ]
        },
        {
          id: 'p-season-budget',
          folderId: 'f-invest',
          title: 'Бюджет запуска сезона S4',
          subtitle: 'Плановые лимиты и фактическое исполнение бюджета по основным направлениям',
          icon: '📊',
          cover: 'ocean',
          status: 'draft',
          wide: true,
          updatedAt: now,
          author: 'Дмитрий Соколов',
          blocks: buildBudgetBlocks(),
          comments: []
        },
        {
          id: 'p-monetization',
          folderId: 'f-notes',
          title: 'Идеи по монетизации и тарифам',
          subtitle: 'Рабочий черновик по новым пакетам, сезонным пропускам и акциям',
          icon: '📝',
          cover: '',
          status: 'active',
          wide: false,
          updatedAt: now,
          author: 'Алексей Волков',
          blocks: [
            { id: uid('blk'), type: 'heading', level: 2, text: 'Гипотезы на следующий квартал' },
            { id: uid('blk'), type: 'text', text: '- Ввести **квартальную подписку Laconio+** со скидкой 15%.\n- Добавить косметический бандл `Крылья + Аура` на старте сезона.\n- Тестировать скидку для возвращающихся игроков спустя 45 дней неактивности.' },
            { id: uid('blk'), type: 'callout', icon: '🎯', tone: 'green', title: 'Ожидаемый эффект', text: 'Рост регулярной выручки (MRR) на 18–25% без перегрузки баланса игрового процесса.' },
            {
              id: uid('blk'),
              type: 'checklist',
              title: 'План проверки',
              items: [
                { id: uid('chk'), text: 'Рассчитать маржу нового бандла', done: true },
                { id: uid('chk'), text: 'Согласовать цены с командой', done: false }
              ]
            }
          ],
          comments: []
        }
      ]
    };
  }

  // =========================================================================
  // Persistent State & UI Runtime State
  // =========================================================================

  let store = null;

  const UI = {
    mode: 'edit', // 'edit' | 'view'
    exportMenuOpen: false,
    emojiPopover: null, // null | { target: 'page'|'callout', blockId?: string }
    coverPopoverOpen: false,
    openBlockConfig: null, // blockId whose inline KPI/chart config is open
    tableSearch: {}, // { [blockId]: query }
    tableSort: {}, // { [blockId]: { colId, dir } }
    modal: null, // null | { type: 'folder', folderId? } | { type: 'newPage', folderId?, tplId } | { type: 'columns', pageId, blockId }
    commentDraft: '',
    newFolderDraft: { name: '', icon: '📊', color: '#5f55ee' },
    newPageDraft: { title: '', folderId: '', tplId: 'investments' }
  };

  function ensureLoaded() {
    if (store && Array.isArray(store.folders) && Array.isArray(store.pages)) return store;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.folders) && Array.isArray(parsed.pages)) {
          store = parsed;
          return store;
        }
      }
    } catch (_) {}
    store = buildSeedStore();
    saveStore();
    return store;
  }

  function saveStore() {
    if (!store) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (_) {}
  }

  function getStore() {
    return ensureLoaded();
  }

  function getPageById(pageId) {
    ensureLoaded();
    if (!pageId) return null;
    return store.pages.find((p) => p.id === pageId) || null;
  }

  function getFirstPageId() {
    ensureLoaded();
    return store.pages.length ? store.pages[0].id : null;
  }

  function getFolderById(folderId) {
    ensureLoaded();
    return store.folders.find((f) => f.id === folderId) || null;
  }

  function touchPage(page) {
    if (page) page.updatedAt = new Date().toISOString();
    saveStore();
  }

  // =========================================================================
  // Data Aggregation Engine (Tables → KPIs & Live Charts)
  // =========================================================================

  function getPageTables(page) {
    if (!page || !Array.isArray(page.blocks)) return [];
    return page.blocks.filter((b) => b && b.type === 'table');
  }

  function findTableBlock(page, tableBlockId) {
    const tables = getPageTables(page);
    if (!tables.length) return null;
    if (tableBlockId) {
      const exact = tables.find((t) => t.id === tableBlockId);
      if (exact) return exact;
    }
    return tables[0];
  }

  function getDefaultMoneyCol(tbl) {
    if (!tbl || !Array.isArray(tbl.columns)) return null;
    return tbl.columns.find((c) => c.type === 'money') ||
      tbl.columns.find((c) => c.type === 'number') ||
      tbl.columns[0] || null;
  }

  function getDefaultGroupCol(tbl) {
    if (!tbl || !Array.isArray(tbl.columns)) return null;
    return tbl.columns.find((c) => c.type === 'person') ||
      tbl.columns.find((c) => c.type === 'select') ||
      tbl.columns.find((c) => c.type === 'text') ||
      tbl.columns[0] || null;
  }

  function computeColumnSummary(tbl, col) {
    if (!tbl || !col || col.summary === 'none') return '';
    const rows = Array.isArray(tbl.rows) ? tbl.rows : [];
    if (col.summary === 'count') {
      const filled = rows.filter((r) => r.cells && r.cells[col.id] !== '' && r.cells[col.id] != null && r.cells[col.id] !== false).length;
      return `${filled} шт.`;
    }
    const vals = rows.map((r) => toNumber(r.cells ? r.cells[col.id] : 0));
    const sum = vals.reduce((a, b) => a + b, 0);
    if (col.summary === 'avg') {
      const avg = vals.length ? sum / vals.length : 0;
      return { raw: avg, isMoney: col.type === 'money' };
    }
    return { raw: sum, isMoney: col.type === 'money' };
  }

  function computeKpiCard(page, card, helpers) {
    if (card.mode === 'manual') {
      return {
        value: card.manualValue || '—',
        sub: card.subtitle || ''
      };
    }
    const tbl = findTableBlock(page, card.tableBlockId);
    if (!tbl) return { value: '—', sub: 'Нет таблицы' };
    const col = tbl.columns.find((c) => c.id === card.columnId) || getDefaultMoneyCol(tbl);
    if (!col) return { value: '—', sub: 'Нет столбца' };
    const rows = Array.isArray(tbl.rows) ? tbl.rows : [];
    const moneyFmt = (v) => helpers.formatMoney(v, helpers.currency);

    if (card.agg === 'count') {
      return { value: String(rows.length), sub: card.subtitle || 'Строк в таблице' };
    }
    if (card.agg === 'unique') {
      const set = new Set();
      rows.forEach((r) => {
        const val = String((r.cells && r.cells[col.id]) || '').trim();
        if (val) set.add(val);
      });
      return { value: String(set.size), sub: card.subtitle || `Уникальных: ${col.name}` };
    }
    const nums = rows.map((r) => toNumber(r.cells ? r.cells[col.id] : 0));
    const sum = nums.reduce((a, b) => a + b, 0);
    if (card.agg === 'max') {
      const mx = nums.length ? Math.max.apply(null, nums) : 0;
      return { value: col.type === 'money' ? moneyFmt(mx) : String(Math.round(mx)), sub: card.subtitle || 'Максимум' };
    }
    if (card.agg === 'avg') {
      const avg = nums.length ? sum / nums.length : 0;
      return { value: col.type === 'money' ? moneyFmt(avg) : avg.toFixed(1), sub: card.subtitle || 'Среднее значение' };
    }
    if (card.agg === 'goalPct') {
      const goal = Math.max(1, toNumber(card.goalValue || 250000));
      const pct = (sum / goal) * 100;
      return {
        value: `${pct.toFixed(0)}%`,
        sub: card.subtitle || `${moneyFmt(sum)} из ${moneyFmt(goal)}`,
        pct: Math.min(100, Math.max(0, pct))
      };
    }
    // default 'sum'
    return {
      value: col.type === 'money' ? moneyFmt(sum) : sum.toLocaleString('ru-RU'),
      sub: card.subtitle || `Сумма: ${col.name}`
    };
  }

  function aggregateForChart(page, item) {
    const tbl = findTableBlock(page, item.sourceTableId);
    if (!tbl || !Array.isArray(tbl.rows) || !tbl.rows.length) {
      return { groups: [], total: 0, valueCol: null, groupCol: null, tbl };
    }
    const groupCol = tbl.columns.find((c) => c.id === item.groupByColId) || getDefaultGroupCol(tbl);
    const valueCol = tbl.columns.find((c) => c.id === item.valueColId) || getDefaultMoneyCol(tbl);
    if (!groupCol || !valueCol) return { groups: [], total: 0, valueCol, groupCol, tbl };

    const map = {};
    const order = [];
    tbl.rows.forEach((r) => {
      const rawKey = String((r.cells && r.cells[groupCol.id]) || '').trim();
      const val = Math.max(0, toNumber(r.cells ? r.cells[valueCol.id] : 0));
      if (!rawKey && val <= 0) return;
      const key = rawKey || 'Без категории';
      if (!Object.prototype.hasOwnProperty.call(map, key)) {
        map[key] = 0;
        order.push(key);
      }
      map[key] += val;
    });

    const isDate = groupCol.type === 'date';
    let keys = order.filter((k) => item.chartType === 'line' || map[k] > 0);
    if (isDate) keys.sort();
    else if (item.chartType !== 'line') keys.sort((a, b) => map[b] - map[a]);

    const colorFromSelect = (label) => {
      if (groupCol.type === 'select' && Array.isArray(groupCol.options)) {
        const hit = groupCol.options.find((o) => o.label === label);
        if (hit && hit.color) return hit.color;
      }
      return null;
    };

    let running = 0;
    const total = keys.reduce((acc, k) => acc + map[k], 0);
    const groups = keys.map((k, idx) => {
      const val = map[k];
      running += val;
      return {
        key: k,
        label: isDate ? formatDateRu(k) : k,
        shortLabel: isDate ? formatDateShort(k) : (k.length > 14 ? k.slice(0, 12) + '…' : k),
        value: val,
        cumulative: running,
        share: total > 0 ? (val / total) * 100 : 0,
        color: colorFromSelect(k) || CHART_PALETTE[idx % CHART_PALETTE.length]
      };
    });

    return { groups, total, valueCol, groupCol, tbl };
  }

  // =========================================================================
  // SVG Chart Renderers (Zero External Libraries, Parity with finance.css)
  // =========================================================================

  function fmtChartVal(val, valueCol, helpers, compact) {
    if (valueCol && valueCol.type === 'money') {
      return helpers.formatMoney(val, helpers.currency, compact ? { compact: true } : undefined);
    }
    if (compact && Math.abs(val) >= 1000) return `${(val / 1000).toFixed(1)}k`;
    return Math.round(val).toLocaleString('ru-RU');
  }

  function renderDonutChartHtml(agg, helpers) {
    if (!agg.groups.length || agg.total <= 0) {
      return `<div class="lfd-empty-chart">Добавьте строки со значениями в связанную таблицу</div>`;
    }
    const size = 132;
    const stroke = 15;
    const r = (size - stroke) / 2;
    const circ = 2 * Math.PI * r;
    let offset = 0;

    const segments = agg.groups.filter((g) => g.value > 0).map((g) => {
      const len = (g.value / agg.total) * circ;
      const seg = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${esc(g.color)}" stroke-width="${stroke}" stroke-dasharray="${len.toFixed(2)} ${(circ - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})" />`;
      offset += len;
      return seg;
    }).join('');

    const rows = agg.groups.map((g) => `
      <div class="lf-breakdown-row is-static">
        <div class="lf-breakdown-top">
          <span class="lf-breakdown-name">
            <span class="lf-legend-dot" style="background:${esc(g.color)}"></span>
            <span class="lf-breakdown-label-text">${esc(g.label)}</span>
          </span>
          <span class="lf-breakdown-vals">
            <span class="lf-mono">${esc(fmtChartVal(g.value, agg.valueCol, helpers, false))}</span>
            <span class="lf-mono lf-breakdown-pct">${g.share.toFixed(1)}%</span>
          </span>
        </div>
        <div class="lf-bar-track">
          <div class="lf-bar-fill" style="width:${Math.max(g.value > 0 ? 3 : 0, g.share).toFixed(1)}%;background:${esc(g.color)}"></div>
        </div>
      </div>
    `).join('');

    return `
      <div class="lf-breakdown-layout">
        <div class="lf-donut-wrap">
          <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
            <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--bg-subtle)" stroke-width="${stroke}" />
            ${segments}
          </svg>
          <div class="lf-donut-center">
            <span class="lf-donut-total">${esc(fmtChartVal(agg.total, agg.valueCol, helpers, true))}</span>
            <span class="lf-donut-label">Итого</span>
          </div>
        </div>
        <div class="lf-breakdown-list">${rows}</div>
      </div>
    `;
  }

  function renderBarChartHtml(agg, helpers) {
    if (!agg.groups.length || agg.total <= 0) {
      return `<div class="lfd-empty-chart">Нет числовых данных для построения диаграммы</div>`;
    }
    const groups = agg.groups.slice(0, 10);
    const W = 560;
    const H = 220;
    const padL = 56;
    const padR = 14;
    const padT = 18;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const rawMax = Math.max.apply(null, groups.map((g) => g.value).concat([100]));
    const stepBase = rawMax > 50000 ? 10000 : (rawMax > 5000 ? 1000 : (rawMax > 500 ? 100 : 10));
    const maxVal = Math.ceil(rawMax / stepBase) * stepBase;
    const yFor = (v) => padT + plotH - (Math.max(0, v) / maxVal) * plotH;

    const grid = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const val = maxVal * t;
      const y = yFor(val);
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" class="lf-chart-grid-line" />
        <text x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" class="lf-chart-axis-text">${esc(fmtChartVal(val, agg.valueCol, helpers, true))}</text>`;
    }).join('');

    const colW = plotW / groups.length;
    const barW = Math.min(44, Math.max(12, colW * 0.56));
    const bars = groups.map((g, idx) => {
      const cx = padL + idx * colW + colW / 2;
      const x0 = padL + idx * colW + 2;
      const h = (g.value / maxVal) * plotH;
      const y = padT + plotH - h;
      return `
        <g class="lfd-chart-hit-group"
           data-lfd-tt-title="${esc(g.label)}"
           data-lfd-tt-val="${esc(fmtChartVal(g.value, agg.valueCol, helpers, false))}"
           data-lfd-tt-sub="${g.share.toFixed(1)}% от итога">
          <rect x="${x0.toFixed(1)}" y="${padT}" width="${Math.max(8, colW - 4).toFixed(1)}" height="${plotH}" rx="4" class="lf-chart-col-bg" />
          <rect x="${(cx - barW / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, h).toFixed(1)}" rx="4" fill="${esc(g.color)}" class="lfd-bar-rect" />
          <text x="${cx.toFixed(1)}" y="${Math.max(12, y - 5).toFixed(1)}" text-anchor="middle" class="lfd-bar-val">${esc(fmtChartVal(g.value, agg.valueCol, helpers, true))}</text>
          <text x="${cx.toFixed(1)}" y="${H - 10}" text-anchor="middle" class="lf-chart-axis-text">${esc(g.shortLabel)}</text>
        </g>
      `;
    }).join('');

    return `
      <div class="lfd-chart-wrap" data-lfd-chart="bar">
        <svg class="lfd-chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
          ${grid}
          ${bars}
        </svg>
        <div class="lfd-chart-tooltip" data-lfd-tooltip="1"></div>
      </div>
    `;
  }

  function renderLineChartHtml(agg, item, helpers) {
    if (!agg.groups.length) {
      return `<div class="lfd-empty-chart">Нет данных для графика динамики</div>`;
    }
    const useCum = Boolean(item.cumulative);
    const ptsData = agg.groups.map((g) => ({
      label: g.label,
      shortLabel: g.shortLabel,
      val: useCum ? g.cumulative : g.value,
      rawVal: g.value
    }));
    const W = 560;
    const H = 220;
    const padL = 56;
    const padR = 18;
    const padT = 18;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const rawMax = Math.max.apply(null, ptsData.map((p) => p.val).concat([100]));
    const maxVal = Math.ceil(rawMax / 1000) * 1000 || rawMax;
    const yFor = (v) => padT + plotH - (Math.max(0, v) / maxVal) * plotH;
    const xFor = (idx) => ptsData.length === 1 ? padL + plotW / 2 : padL + (idx / (ptsData.length - 1)) * plotW;

    const grid = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const val = maxVal * t;
      const y = yFor(val);
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" class="lf-chart-grid-line" />
        <text x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" class="lf-chart-axis-text">${esc(fmtChartVal(val, agg.valueCol, helpers, true))}</text>`;
    }).join('');

    const coords = ptsData.map((p, i) => ({ x: xFor(i), y: yFor(p.val), p }));
    const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
    const areaPath = coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

    const hitW = ptsData.length > 1 ? Math.max(20, plotW / ptsData.length) : plotW;
    const dots = coords.map((c, i) => {
      const showLbl = ptsData.length <= 8 || i % Math.ceil(ptsData.length / 7) === 0 || i === ptsData.length - 1;
      return `
        <g class="lfd-chart-hit-group"
           data-lfd-tt-title="${esc(c.p.label)}"
           data-lfd-tt-val="${esc(fmtChartVal(c.p.val, agg.valueCol, helpers, false))}"
           data-lfd-tt-sub="${useCum ? 'Накопительно' : 'За дату / группу'}">
          <rect x="${(c.x - hitW / 2).toFixed(1)}" y="${padT}" width="${hitW.toFixed(1)}" height="${plotH}" fill="transparent" />
          <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4" class="lfd-line-dot" />
          ${showLbl ? `<text x="${c.x.toFixed(1)}" y="${H - 10}" text-anchor="middle" class="lf-chart-axis-text">${esc(c.p.shortLabel)}</text>` : ''}
        </g>
      `;
    }).join('');

    return `
      <div class="lfd-chart-wrap" data-lfd-chart="line">
        <svg class="lfd-chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
          ${grid}
          ${areaPath ? `<path d="${areaPath}" class="lfd-line-area" />` : ''}
          ${coords.length > 1 ? `<path d="${linePath}" class="lfd-line-path" />` : ''}
          ${dots}
        </svg>
        <div class="lfd-chart-tooltip" data-lfd-tooltip="1"></div>
      </div>
    `;
  }

  function renderGoalChartHtml(agg, item, helpers) {
    const goal = Math.max(1, toNumber(item.goalAmount || 250000));
    const total = agg.total;
    const pct = Math.min(100, (total / goal) * 100);
    const overPct = total > goal ? ((total - goal) / goal) * 100 : 0;
    const remain = Math.max(0, goal - total);
    const denom = Math.max(goal, total);

    const segs = agg.groups.filter((g) => g.value > 0).map((g) => {
      const w = (g.value / denom) * 100;
      return `<div class="lfd-goal-seg" style="width:${w.toFixed(2)}%;background:${esc(g.color)}" title="${esc(g.label)}: ${esc(fmtChartVal(g.value, agg.valueCol, helpers, false))} (${g.share.toFixed(1)}%)"></div>`;
    }).join('');

    const legend = agg.groups.map((g) => `
      <div class="lfd-goal-chip">
        <span class="lf-legend-dot" style="background:${esc(g.color)}"></span>
        <span class="lfd-goal-chip-name">${esc(g.label)}</span>
        <strong class="lf-mono">${esc(fmtChartVal(g.value, agg.valueCol, helpers, false))}</strong>
        <span class="lfd-goal-chip-pct lf-mono">${g.share.toFixed(1)}%</span>
      </div>
    `).join('');

    return `
      <div class="lfd-goal-wrap">
        <div class="lfd-goal-head">
          <div class="lfd-goal-main-stat">
            <span class="lf-mono lfd-goal-collected">${esc(fmtChartVal(total, agg.valueCol, helpers, false))}</span>
            <span class="lfd-goal-of">из ${esc(fmtChartVal(goal, agg.valueCol, helpers, false))}</span>
          </div>
          <div class="lfd-goal-right">
            <span class="lf-badge ${pct >= 100 ? 'is-green' : 'is-purple'} lf-mono">
              ${((total / goal) * 100).toFixed(1)}%${overPct > 0 ? ' (перевып.)' : ''}
            </span>
            <span class="lfd-goal-remain">
              ${remain > 0 ? `Осталось: <strong class="lf-mono">${esc(fmtChartVal(remain, agg.valueCol, helpers, false))}</strong>` : 'Цель достигнута 🎉'}
            </span>
          </div>
        </div>
        <div class="lfd-goal-bar">
          ${segs || '<div class="lfd-goal-empty"></div>'}
        </div>
        <div class="lfd-goal-legend">${legend}</div>
      </div>
    `;
  }

  function renderSingleChartBody(page, item, helpers) {
    const agg = aggregateForChart(page, item);
    if (item.chartType === 'bar') return renderBarChartHtml(agg, helpers);
    if (item.chartType === 'line') return renderLineChartHtml(agg, item, helpers);
    if (item.chartType === 'goal') return renderGoalChartHtml(agg, item, helpers);
    return renderDonutChartHtml(agg, helpers);
  }

  // =========================================================================
  // Live In-Place DOM Sync (NEVER destroys focused input!)
  // =========================================================================

  function syncDerivedWidgets(container, page, helpers) {
    if (!container || !page) return;

    // 1. Update live KPI blocks
    container.querySelectorAll('[data-lfd-live-kpi]').forEach((el) => {
      const blkId = el.dataset.lfdLiveKpi;
      const blk = page.blocks.find((b) => b.id === blkId);
      if (blk) el.innerHTML = renderKpiCardsInner(page, blk, helpers);
    });

    // 2. Update live chart items
    container.querySelectorAll('[data-lfd-live-chart]').forEach((el) => {
      const [blkId, chartId] = el.dataset.lfdLiveChart.split(':');
      const blk = page.blocks.find((b) => b.id === blkId);
      if (!blk || !Array.isArray(blk.items)) return;
      const item = blk.items.find((c) => c.id === chartId);
      if (item) el.innerHTML = renderSingleChartBody(page, item, helpers);
    });

    // 3. Update table footers
    container.querySelectorAll('[data-lfd-live-tfoot]').forEach((el) => {
      const blkId = el.dataset.lfdLiveTfoot;
      const blk = page.blocks.find((b) => b.id === blkId);
      if (blk) el.innerHTML = renderTableFootRow(blk, isEditable(helpers), helpers);
    });

    // 4. Update checklist progress pills
    container.querySelectorAll('[data-lfd-live-chk-meta]').forEach((el) => {
      const blkId = el.dataset.lfdLiveChkMeta;
      const blk = page.blocks.find((b) => b.id === blkId);
      if (!blk || !Array.isArray(blk.items)) return;
      const done = blk.items.filter((i) => i.done).length;
      el.textContent = `${done}/${blk.items.length}`;
    });

    // 5. Update page title in sidebar
    const sideLabel = container.querySelector(`[data-lfd-sidebar-page-title="${page.id}"]`);
    if (sideLabel) sideLabel.textContent = page.title || 'Без названия';
  }

  function isEditable(helpers) {
    return Boolean(helpers && helpers.canEdit && UI.mode === 'edit');
  }

  // =========================================================================
  // Block HTML Renderers
  // =========================================================================

  function renderBlockControls(block, idx, total, editable) {
    if (!editable) return '';
    const hasConfig = block.type === 'kpi' || block.type === 'charts' || block.type === 'table';
    return `
      <div class="lfd-block-tools" role="toolbar" aria-label="Действия блока">
        <button type="button" class="lfd-tool-btn" data-lfd-move-block="${esc(block.id)}:up" title="Переместить вверх" ${idx === 0 ? 'disabled' : ''}>${dIcon('arrow-up', 12)}</button>
        <button type="button" class="lfd-tool-btn" data-lfd-move-block="${esc(block.id)}:down" title="Переместить вниз" ${idx === total - 1 ? 'disabled' : ''}>${dIcon('arrow-down', 12)}</button>
        ${hasConfig ? `<button type="button" class="lfd-tool-btn ${UI.openBlockConfig === block.id ? 'is-active' : ''}" data-lfd-config-block="${esc(block.id)}" title="${block.type === 'table' ? 'Настроить столбцы' : 'Настройки блока'}">${dIcon(block.type === 'table' ? 'columns' : 'settings', 12)}</button>` : ''}
        <button type="button" class="lfd-tool-btn" data-lfd-dup-block="${esc(block.id)}" title="Дублировать блок">${dIcon('copy', 12)}</button>
        <button type="button" class="lfd-tool-btn is-danger" data-lfd-del-block="${esc(block.id)}" title="Удалить блок">${dIcon('trash', 12)}</button>
      </div>
    `;
  }

  function renderKpiCardsInner(page, block, helpers) {
    const cards = Array.isArray(block.cards) ? block.cards : [];
    const iconMap = {
      green: 'trending-up',
      red: 'trending-down',
      purple: 'wallet',
      blue: 'users',
      amber: 'chart'
    };
    return cards.map((c) => {
      const res = computeKpiCard(page, c, helpers);
      const colCls = `is-${c.color || 'purple'}`;
      return `
        <div class="lf-kpi-card lfd-kpi-card">
          <div class="lf-kpi-head">
            <span>${esc(c.title || 'Показатель')}</span>
            <span class="lf-kpi-icon ${colCls}">${helpers.icon(iconMap[c.color] || 'chart', 13)}</span>
          </div>
          <div class="lf-kpi-val">${esc(res.value)}</div>
          <div class="lf-kpi-foot">
            <span>${esc(res.sub || '')}</span>
          </div>
          ${typeof res.pct === 'number' ? `<div class="lfd-kpi-mini-track"><div class="lfd-kpi-mini-fill ${colCls}" style="width:${res.pct.toFixed(1)}%"></div></div>` : ''}
        </div>
      `;
    }).join('');
  }

  function renderKpiConfigPanel(page, block) {
    const tables = getPageTables(page);
    const cards = Array.isArray(block.cards) ? block.cards : [];
    return `
      <div class="lfd-config-panel">
        <div class="lfd-config-head">
          <strong>Настройка KPI-карточек</strong>
          <button type="button" class="lf-btn lf-btn-sm lf-btn-primary" data-lfd-add-kpi="${esc(block.id)}">${dIcon('plus', 12)} Карточка</button>
        </div>
        <div class="lfd-config-list">
          ${cards.map((c) => {
            const tbl = findTableBlock(page, c.tableBlockId);
            const cols = tbl ? tbl.columns : [];
            return `
              <div class="lfd-config-row">
                <input type="text" class="lf-input lfd-cfg-sm" value="${esc(c.title)}" data-lfd-kpi-field="${esc(block.id)}:${esc(c.id)}:title" placeholder="Название" />
                <select class="lf-form-select lfd-cfg-xs" data-lfd-kpi-field="${esc(block.id)}:${esc(c.id)}:mode">
                  <option value="table" ${c.mode !== 'manual' ? 'selected' : ''}>Из таблицы</option>
                  <option value="manual" ${c.mode === 'manual' ? 'selected' : ''}>Вручную</option>
                </select>
                ${c.mode === 'manual' ? `
                  <input type="text" class="lf-input lfd-cfg-sm" value="${esc(c.manualValue || '')}" data-lfd-kpi-field="${esc(block.id)}:${esc(c.id)}:manualValue" placeholder="Значение" />
                ` : `
                  <select class="lf-form-select lfd-cfg-sm" data-lfd-kpi-field="${esc(block.id)}:${esc(c.id)}:tableBlockId">
                    ${tables.length ? tables.map((t) => `<option value="${esc(t.id)}" ${t.id === c.tableBlockId ? 'selected' : ''}>${esc(t.title || 'Таблица')}</option>`).join('') : '<option value="">Нет таблиц</option>'}
                  </select>
                  <select class="lf-form-select lfd-cfg-sm" data-lfd-kpi-field="${esc(block.id)}:${esc(c.id)}:columnId">
                    ${cols.map((col) => `<option value="${esc(col.id)}" ${col.id === c.columnId ? 'selected' : ''}>${esc(col.name)}</option>`).join('')}
                  </select>
                  <select class="lf-form-select lfd-cfg-xs" data-lfd-kpi-field="${esc(block.id)}:${esc(c.id)}:agg">
                    <option value="sum" ${c.agg === 'sum' ? 'selected' : ''}>Сумма</option>
                    <option value="avg" ${c.agg === 'avg' ? 'selected' : ''}>Среднее</option>
                    <option value="count" ${c.agg === 'count' ? 'selected' : ''}>Кол-во строк</option>
                    <option value="unique" ${c.agg === 'unique' ? 'selected' : ''}>Уникальные</option>
                    <option value="max" ${c.agg === 'max' ? 'selected' : ''}>Максимум</option>
                    <option value="goalPct" ${c.agg === 'goalPct' ? 'selected' : ''}>% к цели</option>
                  </select>
                  ${c.agg === 'goalPct' ? `<input type="number" class="lf-input lfd-cfg-xs lf-mono" value="${esc(c.goalValue || 250000)}" data-lfd-kpi-field="${esc(block.id)}:${esc(c.id)}:goalValue" placeholder="Цель" />` : ''}
                `}
                <select class="lf-form-select lfd-cfg-color" data-lfd-kpi-field="${esc(block.id)}:${esc(c.id)}:color">
                  <option value="green" ${c.color === 'green' ? 'selected' : ''}>Зелёный</option>
                  <option value="purple" ${c.color === 'purple' ? 'selected' : ''}>Фиолет.</option>
                  <option value="blue" ${c.color === 'blue' ? 'selected' : ''}>Синий</option>
                  <option value="amber" ${c.color === 'amber' ? 'selected' : ''}>Янтарный</option>
                  <option value="red" ${c.color === 'red' ? 'selected' : ''}>Красный</option>
                </select>
                <button type="button" class="lfd-tool-btn is-danger" data-lfd-del-kpi="${esc(block.id)}:${esc(c.id)}" title="Удалить карточку">${dIcon('trash', 12)}</button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderChartsConfigPanel(page, block) {
    const tables = getPageTables(page);
    const items = Array.isArray(block.items) ? block.items : [];
    return `
      <div class="lfd-config-panel">
        <div class="lfd-config-head">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <strong>Настройка диаграмм</strong>
            <div class="lf-seg-group">
              <button type="button" class="lf-seg-btn ${block.layout !== 'single' ? 'is-active' : ''}" data-lfd-chart-layout="${esc(block.id)}:grid-2">2 в ряд</button>
              <button type="button" class="lf-seg-btn ${block.layout === 'single' ? 'is-active' : ''}" data-lfd-chart-layout="${esc(block.id)}:single">Во всю ширину</button>
            </div>
          </div>
          <button type="button" class="lf-btn lf-btn-sm lf-btn-primary" data-lfd-add-chart="${esc(block.id)}">${dIcon('plus', 12)} Диаграмма</button>
        </div>
        <div class="lfd-config-list">
          ${items.map((it) => {
            const tbl = findTableBlock(page, it.sourceTableId);
            const cols = tbl ? tbl.columns : [];
            return `
              <div class="lfd-config-row">
                <input type="text" class="lf-input lfd-cfg-sm" value="${esc(it.title)}" data-lfd-chart-field="${esc(block.id)}:${esc(it.id)}:title" placeholder="Заголовок диаграммы" />
                <select class="lf-form-select lfd-cfg-xs" data-lfd-chart-field="${esc(block.id)}:${esc(it.id)}:chartType">
                  <option value="donut" ${it.chartType === 'donut' ? 'selected' : ''}>Кольцевая (Donut)</option>
                  <option value="bar" ${it.chartType === 'bar' ? 'selected' : ''}>Столбчатая (Bar)</option>
                  <option value="line" ${it.chartType === 'line' ? 'selected' : ''}>Линейная (Line)</option>
                  <option value="goal" ${it.chartType === 'goal' ? 'selected' : ''}>Прогресс цели</option>
                </select>
                <select class="lf-form-select lfd-cfg-sm" data-lfd-chart-field="${esc(block.id)}:${esc(it.id)}:sourceTableId">
                  ${tables.length ? tables.map((t) => `<option value="${esc(t.id)}" ${t.id === it.sourceTableId ? 'selected' : ''}>${esc(t.title || 'Таблица')}</option>`).join('') : '<option value="">Нет таблиц</option>'}
                </select>
                <select class="lf-form-select lfd-cfg-xs" title="Группировать по столбцу" data-lfd-chart-field="${esc(block.id)}:${esc(it.id)}:groupByColId">
                  ${cols.map((col) => `<option value="${esc(col.id)}" ${col.id === it.groupByColId ? 'selected' : ''}>По: ${esc(col.name)}</option>`).join('')}
                </select>
                <select class="lf-form-select lfd-cfg-xs" title="Считать по столбцу" data-lfd-chart-field="${esc(block.id)}:${esc(it.id)}:valueColId">
                  ${cols.map((col) => `<option value="${esc(col.id)}" ${col.id === it.valueColId ? 'selected' : ''}>Σ: ${esc(col.name)}</option>`).join('')}
                </select>
                ${it.chartType === 'goal' ? `<input type="number" class="lf-input lfd-cfg-xs lf-mono" title="Целевая сумма" value="${esc(it.goalAmount || 250000)}" data-lfd-chart-field="${esc(block.id)}:${esc(it.id)}:goalAmount" placeholder="Цель" />` : ''}
                ${it.chartType === 'line' ? `
                  <label class="lfd-inline-chk">
                    <input type="checkbox" ${it.cumulative ? 'checked' : ''} data-lfd-chart-field="${esc(block.id)}:${esc(it.id)}:cumulative" />
                    <span>Накопительно</span>
                  </label>
                ` : ''}
                <button type="button" class="lfd-tool-btn is-danger" data-lfd-del-chart="${esc(block.id)}:${esc(it.id)}" title="Удалить диаграмму">${dIcon('trash', 12)}</button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderTableFootRow(block, editable, helpers) {
    const cols = Array.isArray(block.columns) ? block.columns : [];
    return `
      <tr>
        ${cols.map((col, ci) => {
          const sum = computeColumnSummary(block, col);
          if (sum === '') {
            return `<td class="lfd-tfoot-cell">${ci === 0 ? '<span class="lfd-tfoot-lbl">Итого</span>' : ''}</td>`;
          }
          if (typeof sum === 'string') {
            return `<td class="lfd-tfoot-cell lf-mono">${esc(sum)}</td>`;
          }
          const txt = sum.isMoney ? helpers.formatMoney(sum.raw, helpers.currency) : sum.raw.toLocaleString('ru-RU', { maximumFractionDigits: 1 });
          const prefix = col.summary === 'avg' ? 'ср. ' : '';
          return `<td class="lfd-tfoot-cell lf-mono is-strong ${col.type === 'money' || col.type === 'number' ? 'is-num' : ''}">${esc(prefix + txt)}</td>`;
        }).join('')}
        ${editable ? '<td class="lfd-tfoot-cell"></td>' : ''}
      </tr>
    `;
  }

  function renderTableCell(block, row, col, editable, helpers) {
    const val = row.cells ? row.cells[col.id] : '';
    const key = `${block.id}:${row.id}:${col.id}`;

    if (col.type === 'checkbox') {
      const checked = Boolean(val);
      return `<td class="lfd-td-check"><input type="checkbox" class="lfd-cell-chk" ${checked ? 'checked' : ''} ${editable ? '' : 'disabled'} data-lfd-cell="${esc(key)}" /></td>`;
    }

    if (!editable) {
      if (col.type === 'money') {
        return `<td class="lf-mono lfd-td-num">${esc(helpers.formatMoney(toNumber(val), helpers.currency))}</td>`;
      }
      if (col.type === 'number') {
        return `<td class="lf-mono lfd-td-num">${esc(toNumber(val).toLocaleString('ru-RU'))}</td>`;
      }
      if (col.type === 'date') {
        return `<td class="lf-mono lfd-td-muted">${esc(formatDateRu(val))}</td>`;
      }
      if (col.type === 'person') {
        const name = String(val || '—');
        return `<td><span class="lfd-person-pill"><span class="lfd-person-ava" style="background:${esc(hashColor(name))}">${esc(initials(name))}</span><span>${esc(name)}</span></span></td>`;
      }
      if (col.type === 'select') {
        const opt = (col.options || []).find((o) => o.label === val);
        const color = (opt && opt.color) || '#64748b';
        return `<td><span class="lfd-select-pill" style="--pill-c:${esc(color)}">${esc(val || '—')}</span></td>`;
      }
      return `<td>${esc(val || '—')}</td>`;
    }

    // Editable inline controls
    if (col.type === 'date') {
      return `<td><input type="date" class="lfd-cell-input lf-mono" value="${esc(val || '')}" data-lfd-cell="${esc(key)}" /></td>`;
    }
    if (col.type === 'money' || col.type === 'number') {
      return `<td class="lfd-td-num"><input type="number" step="any" class="lfd-cell-input lf-mono is-right" value="${val === '' || val == null ? '' : esc(val)}" placeholder="0" data-lfd-cell="${esc(key)}" /></td>`;
    }
    if (col.type === 'select') {
      const opts = Array.isArray(col.options) ? col.options : [];
      const curOpt = opts.find((o) => o.label === val);
      const c = (curOpt && curOpt.color) || '#64748b';
      return `
        <td>
          <select class="lfd-cell-select" style="--pill-c:${esc(c)}" data-lfd-cell="${esc(key)}">
            <option value="">—</option>
            ${opts.map((o) => `<option value="${esc(o.label)}" ${o.label === val ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
          </select>
        </td>
      `;
    }
    if (col.type === 'person') {
      const staff = (helpers.staff || []).map((s) => s.name);
      const listId = `lfd-people-${block.id}`;
      return `
        <td>
          <div class="lfd-person-edit">
            <span class="lfd-person-ava" style="background:${esc(hashColor(val || '?'))}">${esc(initials(val || '?'))}</span>
            <input type="text" list="${esc(listId)}" class="lfd-cell-input" value="${esc(val || '')}" placeholder="Имя…" data-lfd-cell="${esc(key)}" />
          </div>
          <datalist id="${esc(listId)}">${staff.map((n) => `<option value="${esc(n)}"></option>`).join('')}</datalist>
        </td>
      `;
    }
    return `<td><input type="text" class="lfd-cell-input" value="${esc(val || '')}" placeholder="…" data-lfd-cell="${esc(key)}" /></td>`;
  }

  function renderTableBlock(block, editable, helpers) {
    const cols = Array.isArray(block.columns) ? block.columns : [];
    const q = String(UI.tableSearch[block.id] || '').trim().toLowerCase();
    const sort = UI.tableSort[block.id] || null;

    let rows = (Array.isArray(block.rows) ? block.rows : []).slice();
    if (q) {
      rows = rows.filter((r) => cols.some((c) => String((r.cells && r.cells[c.id]) || '').toLowerCase().includes(q)));
    }
    if (sort && sort.colId) {
      const col = cols.find((c) => c.id === sort.colId);
      const mul = sort.dir === 'asc' ? 1 : -1;
      rows.sort((a, b) => {
        const av = a.cells ? a.cells[sort.colId] : '';
        const bv = b.cells ? b.cells[sort.colId] : '';
        if (col && (col.type === 'money' || col.type === 'number')) return (toNumber(av) - toNumber(bv)) * mul;
        return String(av || '').localeCompare(String(bv || ''), 'ru') * mul;
      });
    }

    return `
      <div class="lf-card lfd-table-card">
        <div class="lf-card-head lfd-table-head">
          <div class="lfd-table-title-wrap">
            ${editable
              ? `<input type="text" class="lfd-inline-card-title" value="${esc(block.title || '')}" placeholder="Название таблицы" data-lfd-block-field="${esc(block.id)}:title" />`
              : `<h3 class="lf-card-title">${dIcon('table', 14)} ${esc(block.title || 'Таблица')}</h3>`}
            ${editable
              ? `<input type="text" class="lfd-inline-card-sub" value="${esc(block.description || '')}" placeholder="Краткое описание таблицы (необязательно)" data-lfd-block-field="${esc(block.id)}:description" />`
              : (block.description ? `<div class="lf-card-sub">${esc(block.description)}</div>` : '')}
          </div>
          <div class="lfd-table-actions">
            <label class="lfd-table-search">
              ${dIcon('search', 12)}
              <input type="search" value="${esc(UI.tableSearch[block.id] || '')}" placeholder="Поиск в таблице…" data-lfd-table-search="${esc(block.id)}" data-lfd-focus-key="ts:${esc(block.id)}" />
            </label>
            ${editable ? `
              <button type="button" class="lf-btn lf-btn-sm" data-lfd-config-block="${esc(block.id)}">${dIcon('columns', 12)} Столбцы</button>
              <button type="button" class="lf-btn lf-btn-sm lf-btn-primary" data-lfd-add-row="${esc(block.id)}">${dIcon('plus', 12)} Строка</button>
            ` : ''}
          </div>
        </div>
        <div class="lfd-table-scroll">
          <table class="lfd-table">
            <thead>
              <tr>
                ${cols.map((col) => {
                  const isSorted = sort && sort.colId === col.id;
                  const cls = col.type === 'money' || col.type === 'number' ? 'is-num' : (col.type === 'checkbox' ? 'is-center' : '');
                  return `<th class="${cls}" data-lfd-sort-col="${esc(block.id)}:${esc(col.id)}" title="Сортировать по «${esc(col.name)}»">
                    <span>${esc(col.name)}</span>
                    ${isSorted ? `<span class="lfd-sort-ind">${sort.dir === 'asc' ? '↑' : '↓'}</span>` : ''}
                  </th>`;
                }).join('')}
                ${editable ? '<th class="lfd-th-act"></th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${rows.length ? rows.map((row) => `
                <tr>
                  ${cols.map((col) => renderTableCell(block, row, col, editable, helpers)).join('')}
                  ${editable ? `<td class="lfd-td-act"><button type="button" class="lfd-row-del" data-lfd-del-row="${esc(block.id)}:${esc(row.id)}" title="Удалить строку">${dIcon('trash', 12)}</button></td>` : ''}
                </tr>
              `).join('') : `
                <tr><td colspan="${cols.length + (editable ? 1 : 0)}" class="lfd-table-empty">Нет строк${q ? ' по вашему запросу' : ''}. ${editable ? 'Нажмите «+ Строка», чтобы добавить запись.' : ''}</td></tr>
              `}
            </tbody>
            <tfoot data-lfd-live-tfoot="${esc(block.id)}">
              ${renderTableFootRow(block, editable, helpers)}
            </tfoot>
          </table>
        </div>
      </div>
    `;
  }

  function renderBlockHtml(page, block, idx, total, editable, helpers) {
    const tools = renderBlockControls(block, idx, total, editable);
    let inner = '';

    switch (block.type) {
      case 'heading': {
        const lvl = block.level === 3 ? 3 : 2;
        if (editable) {
          inner = `
            <div class="lfd-heading-wrap is-h${lvl}">
              <input type="text" class="lfd-heading-input" value="${esc(block.text || '')}" placeholder="Заголовок раздела…" data-lfd-block-field="${esc(block.id)}:text" />
              <div class="lfd-heading-lvl-toggle">
                <button type="button" class="lfd-lvl-btn ${lvl === 2 ? 'is-active' : ''}" data-lfd-heading-lvl="${esc(block.id)}:2">H2</button>
                <button type="button" class="lfd-lvl-btn ${lvl === 3 ? 'is-active' : ''}" data-lfd-heading-lvl="${esc(block.id)}:3">H3</button>
              </div>
            </div>
          `;
        } else {
          inner = `<h${lvl} class="lfd-heading-read is-h${lvl}">${esc(block.text || '')}</h${lvl}>`;
        }
        break;
      }

      case 'text': {
        if (editable) {
          inner = `<textarea class="lfd-text-input" rows="3" placeholder="Напишите заметку, описание или список через «- ». Поддерживаются **жирный**, *курсив*, \`код\`…" data-lfd-block-field="${esc(block.id)}:text">${esc(block.text || '')}</textarea>`;
        } else {
          inner = `<div class="lfd-prose">${renderMarkdownLite(block.text || '')}</div>`;
        }
        break;
      }

      case 'callout': {
        const tone = block.tone || 'purple';
        inner = `
          <div class="lfd-callout is-${esc(tone)}">
            ${editable
              ? `<button type="button" class="lfd-callout-ico-btn" data-lfd-open-emoji="callout:${esc(block.id)}" title="Сменить иконку">${esc(block.icon || '📌')}</button>`
              : `<span class="lfd-callout-ico">${esc(block.icon || '📌')}</span>`}
            <div class="lfd-callout-body">
              ${editable
                ? `<input type="text" class="lfd-callout-title-in" value="${esc(block.title || '')}" placeholder="Заголовок выноски…" data-lfd-block-field="${esc(block.id)}:title" />
                   <textarea class="lfd-callout-text-in" rows="3" placeholder="Описание или важное правило…" data-lfd-block-field="${esc(block.id)}:text">${esc(block.text || '')}</textarea>
                   <div class="lfd-tone-dots">
                     ${CALLOUT_TONES.map((t) => `<button type="button" class="lfd-tone-dot is-${t.id} ${tone === t.id ? 'is-active' : ''}" data-lfd-callout-tone="${esc(block.id)}:${t.id}" title="${esc(t.label)}"></button>`).join('')}
                   </div>`
                : `${block.title ? `<div class="lfd-callout-title">${esc(block.title)}</div>` : ''}
                   <div class="lfd-callout-text">${esc(block.text || '')}</div>`}
            </div>
          </div>
        `;
        break;
      }

      case 'checklist': {
        const items = Array.isArray(block.items) ? block.items : [];
        const doneCount = items.filter((i) => i.done).length;
        inner = `
          <div class="lfd-checklist-card">
            <div class="lfd-checklist-head">
              ${editable
                ? `<input type="text" class="lfd-inline-card-title" value="${esc(block.title || '')}" placeholder="Название чеклиста" data-lfd-block-field="${esc(block.id)}:title" />`
                : `<strong class="lfd-checklist-title">${dIcon('check-square', 14)} ${esc(block.title || 'Чеклист')}</strong>`}
              <span class="lf-badge is-neutral lf-mono" data-lfd-live-chk-meta="${esc(block.id)}">${doneCount}/${items.length}</span>
            </div>
            <div class="lfd-checklist-items">
              ${items.map((it) => `
                <div class="lfd-chk-row ${it.done ? 'is-done' : ''}">
                  <input type="checkbox" class="lfd-cell-chk" ${it.done ? 'checked' : ''} ${editable ? '' : 'disabled'} data-lfd-chk-toggle="${esc(block.id)}:${esc(it.id)}" />
                  ${editable
                    ? `<input type="text" class="lfd-chk-input" value="${esc(it.text || '')}" placeholder="Пункт списка…" data-lfd-chk-text="${esc(block.id)}:${esc(it.id)}" />
                       <button type="button" class="lfd-row-del" data-lfd-del-chk="${esc(block.id)}:${esc(it.id)}" title="Удалить пункт">${dIcon('close', 12)}</button>`
                    : `<span class="lfd-chk-label">${esc(it.text || '')}</span>`}
                </div>
              `).join('')}
            </div>
            ${editable ? `<button type="button" class="lf-btn lf-btn-ghost lf-btn-sm lfd-chk-add" data-lfd-add-chk="${esc(block.id)}">${dIcon('plus', 12)} Добавить пункт</button>` : ''}
          </div>
        `;
        break;
      }

      case 'divider':
        inner = `<hr class="lfd-divider" />`;
        break;

      case 'kpi':
        inner = `
          <div class="lf-kpi-grid lfd-kpi-grid" data-lfd-live-kpi="${esc(block.id)}">
            ${renderKpiCardsInner(page, block, helpers)}
          </div>
          ${editable && UI.openBlockConfig === block.id ? renderKpiConfigPanel(page, block) : ''}
        `;
        break;

      case 'charts': {
        const items = Array.isArray(block.items) ? block.items : [];
        const isGrid2 = block.layout !== 'single' && items.length > 1;
        inner = `
          <div class="lfd-charts-wrap ${isGrid2 ? 'is-grid-2' : 'is-single'}">
            ${items.map((it) => `
              <div class="lf-card">
                <div class="lf-card-head">
                  <div>
                    <h3 class="lf-card-title">${dIcon(it.chartType === 'donut' ? 'pie' : 'bar', 14)} ${esc(it.title || 'Диаграмма')}</h3>
                    ${it.subtitle ? `<div class="lf-card-sub">${esc(it.subtitle)}</div>` : ''}
                  </div>
                  ${editable ? `<button type="button" class="lf-btn lf-btn-ghost lf-btn-sm" data-lfd-config-block="${esc(block.id)}" title="Настроить диаграмму">${dIcon('settings', 12)}</button>` : ''}
                </div>
                <div class="lf-card-body" data-lfd-live-chart="${esc(block.id)}:${esc(it.id)}">
                  ${renderSingleChartBody(page, it, helpers)}
                </div>
              </div>
            `).join('')}
          </div>
          ${editable && UI.openBlockConfig === block.id ? renderChartsConfigPanel(page, block) : ''}
        `;
        break;
      }

      case 'table':
        inner = renderTableBlock(block, editable, helpers);
        break;

      default:
        inner = '';
    }

    return `
      <div class="lfd-block lfd-block-${esc(block.type)}" data-lfd-block-id="${esc(block.id)}">
        ${tools}
        ${inner}
      </div>
    `;
  }

  // =========================================================================
  // Sidebar Section ("Мои папки и отчёты")
  // =========================================================================

  function renderSidebarSection(activeDocId, helpers) {
    ensureLoaded();
    const canEdit = Boolean(helpers && helpers.canEdit);

    const foldersHtml = store.folders.map((folder) => {
      const pages = store.pages.filter((p) => p.folderId === folder.id);
      const isCollapsed = Boolean(folder.collapsed);
      return `
        <div class="lfd-folder-group">
          <div class="lfd-folder-row">
            <button type="button" class="lfd-folder-toggle" data-lfd-toggle-folder="${esc(folder.id)}" title="${isCollapsed ? 'Развернуть папку' : 'Свернуть папку'}">
              <span class="lfd-folder-caret">${dIcon(isCollapsed ? 'chevron-right' : 'chevron-down', 12)}</span>
              <span class="lfd-folder-ico" style="--fc:${esc(folder.color || '#5f55ee')}">${esc(folder.icon || '📁')}</span>
              <span class="lfd-folder-name">${esc(folder.name)}</span>
              <span class="lf-nav-count">${pages.length}</span>
            </button>
            ${canEdit ? `
              <div class="lfd-folder-actions">
                <button type="button" class="lfd-side-act" data-lfd-open-new-page="${esc(folder.id)}" title="Новая страница в папке">${dIcon('plus', 11)}</button>
                <button type="button" class="lfd-side-act" data-lfd-edit-folder="${esc(folder.id)}" title="Настроить папку">${dIcon('edit', 11)}</button>
              </div>
            ` : ''}
          </div>
          ${!isCollapsed ? `
            <div class="lfd-folder-pages">
              ${pages.length ? pages.map((p) => `
                <button type="button" class="lfd-page-item ${activeDocId === p.id ? 'is-active' : ''}" data-lfd-open-page="${esc(p.id)}" title="${esc(p.title || 'Без названия')}">
                  <span class="lfd-page-ico">${esc(p.icon || '📄')}</span>
                  <span class="lfd-page-label" data-lfd-sidebar-page-title="${esc(p.id)}">${esc(p.title || 'Без названия')}</span>
                </button>
              `).join('') : `<div class="lfd-folder-empty">Пусто</div>`}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    return `
      <div class="lfd-sidebar-sec">
        <div class="lfd-sidebar-head">
          <span class="lf-nav-section-title" style="padding:0">Мои папки</span>
          ${canEdit ? `
            <button type="button" class="lfd-new-folder-btn" data-lfd-open-new-folder="1" title="Создать папку отчётов">
              ${dIcon('plus', 11)}
              <span>Папка</span>
            </button>
          ` : ''}
        </div>
        <div class="lfd-folder-tree">${foldersHtml}</div>
      </div>
    `;
  }

  // =========================================================================
  // Main Document Workspace
  // =========================================================================

  function renderPageWorkspace(pageId, helpers) {
    ensureLoaded();
    let page = getPageById(pageId);
    if (!page) page = store.pages[0] || null;
    if (!page) {
      return `
        <div class="lf-restricted">
          <div class="lf-restricted-icon">${dIcon('folder', 22)}</div>
          <h3>Пока нет пользовательских отчётов</h3>
          <p>Создайте первую папку или страницу в стиле Notion с таблицами, диаграммами и заметками.</p>
          ${helpers.canEdit ? `<button type="button" class="lf-btn lf-btn-primary" data-lfd-open-new-folder="1">${dIcon('plus', 13)} Создать папку</button>` : ''}
        </div>
      `;
    }

    const folder = getFolderById(page.folderId);
    const editable = isEditable(helpers);
    const statusMeta = STATUS_OPTIONS[page.status] || STATUS_OPTIONS.active;

    const addBar = editable ? `
      <div class="lfd-add-bar" role="group" aria-label="Добавить блок">
        <span class="lfd-add-label">Добавить блок:</span>
        <button type="button" class="lfd-add-chip" data-lfd-add-block="${esc(page.id)}:text">${dIcon('text', 12)} Текст</button>
        <button type="button" class="lfd-add-chip" data-lfd-add-block="${esc(page.id)}:heading">${dIcon('heading', 12)} Заголовок</button>
        <button type="button" class="lfd-add-chip" data-lfd-add-block="${esc(page.id)}:callout">${dIcon('callout', 12)} Выноска</button>
        <button type="button" class="lfd-add-chip" data-lfd-add-block="${esc(page.id)}:table">${dIcon('table', 12)} Таблица</button>
        <button type="button" class="lfd-add-chip" data-lfd-add-block="${esc(page.id)}:kpi">${dIcon('kpi', 12)} KPI</button>
        <button type="button" class="lfd-add-chip" data-lfd-add-block="${esc(page.id)}:charts">${dIcon('pie', 12)} Диаграмма</button>
        <button type="button" class="lfd-add-chip" data-lfd-add-block="${esc(page.id)}:checklist">${dIcon('check-square', 12)} Чеклист</button>
        <button type="button" class="lfd-add-chip" data-lfd-add-block="${esc(page.id)}:divider">${dIcon('minus', 12)} Линия</button>
      </div>
    ` : '';

    const comments = Array.isArray(page.comments) ? page.comments : [];
    const commentsHtml = `
      <section class="lfd-comments" aria-label="Комментарии к отчёту">
        <div class="lfd-comments-head">
          <h3 class="lf-card-title">${dIcon('message', 14)} Комментарии и заметки команды</h3>
          <span class="lf-badge is-neutral lf-mono">${comments.length}</span>
        </div>
        <div class="lfd-comments-list">
          ${comments.length ? comments.map((cm) => `
            <div class="lfd-comment-item">
              <span class="lfd-person-ava is-lg" style="background:${esc(cm.color || hashColor(cm.author))}">${esc(initials(cm.author))}</span>
              <div class="lfd-comment-body">
                <div class="lfd-comment-meta">
                  <strong>${esc(cm.author)}</strong>
                  <span class="lfd-comment-time">${esc(formatRelativeRu(cm.createdAt))}</span>
                  ${helpers.canEdit ? `<button type="button" class="lfd-comment-del" data-lfd-del-comment="${esc(page.id)}:${esc(cm.id)}" title="Удалить комментарий">${dIcon('trash', 11)}</button>` : ''}
                </div>
                <div class="lfd-comment-text">${esc(cm.text)}</div>
              </div>
            </div>
          `).join('') : `<div class="lfd-comments-empty">Комментариев пока нет. Оставьте заметку или уточнение по цифрам.</div>`}
        </div>
        <form class="lfd-comment-form" data-lfd-comment-form="${esc(page.id)}">
          <input type="text" class="lf-input" name="commentText" placeholder="Написать комментарий или уточнение к отчёту…" value="${esc(UI.commentDraft)}" data-lfd-comment-input="1" data-lfd-focus-key="cmt:${esc(page.id)}" autocomplete="off" />
          <button type="submit" class="lf-btn lf-btn-primary">${dIcon('send', 12)} Отправить</button>
        </form>
      </section>
    `;

    return `
      <div class="lfd-workspace" data-lfd-active-page="${esc(page.id)}">
        <!-- Compact Document Action Bar -->
        <div class="lfd-topbar">
          <div class="lfd-crumbs">
            <span class="lfd-crumb-folder">${esc(folder ? folder.icon : '📁')} ${esc(folder ? folder.name : 'Папка')}</span>
            <span class="lfd-crumb-sep">/</span>
            <span class="lfd-crumb-page">${esc(page.icon || '📄')} ${esc(page.title || 'Без названия')}</span>
          </div>
          <div class="lfd-topbar-actions">
            ${helpers.canEdit ? `
              <div class="lf-seg-group" role="group" aria-label="Режим страницы">
                <button type="button" class="lf-seg-btn ${UI.mode === 'edit' ? 'is-active' : ''}" data-lfd-set-mode="edit">${dIcon('pencil', 12)} Редактор</button>
                <button type="button" class="lf-seg-btn ${UI.mode === 'view' ? 'is-active' : ''}" data-lfd-set-mode="view">${dIcon('eye', 12)} Просмотр</button>
              </div>
            ` : `
              <span class="lf-badge is-neutral">${helpers.icon('lock', 11)} Только просмотр для роли</span>
            `}

            <button type="button" class="lf-btn lf-btn-sm ${page.wide ? 'is-active' : ''}" data-lfd-toggle-wide="${esc(page.id)}" title="${page.wide ? 'Сделать страницу уже (чтение)' : 'Растянуть на всю ширину'}">
              ${dIcon('maximize', 12)}
            </button>

            <div class="lfd-export-wrap">
              <button type="button" class="lf-btn lf-btn-sm" data-lfd-toggle-export="1">
                ${dIcon('download', 12)} <span>Экспорт</span> ${dIcon('chevron-down', 11)}
              </button>
              ${UI.exportMenuOpen ? `
                <div class="lf-dropdown-menu">
                  <button type="button" class="lf-dropdown-item" data-lfd-export-page="${esc(page.id)}:md">${dIcon('file', 13)} Markdown (.md)</button>
                  <button type="button" class="lf-dropdown-item" data-lfd-export-page="${esc(page.id)}:csv">${dIcon('table', 13)} CSV таблиц (.csv)</button>
                  <button type="button" class="lf-dropdown-item" data-lfd-export-page="${esc(page.id)}:json">${dIcon('download', 13)} JSON бэкап (.json)</button>
                  ${helpers.canEdit ? `
                    <div class="lf-dropdown-sep"></div>
                    <button type="button" class="lf-dropdown-item" data-lfd-dup-page="${esc(page.id)}">${dIcon('copy', 13)} Дублировать страницу</button>
                    <button type="button" class="lf-dropdown-item is-danger" data-lfd-del-page="${esc(page.id)}">${dIcon('trash', 13)} Удалить страницу</button>
                  ` : ''}
                </div>
              ` : ''}
            </div>
          </div>
        </div>

        <!-- Document Canvas -->
        <article class="lfd-doc ${page.wide ? 'is-wide' : 'is-narrow'}">
          ${page.cover ? `<div class="lfd-cover is-${esc(page.cover)}"></div>` : ''}

          <header class="lfd-doc-header ${page.cover ? 'has-cover' : ''}">
            <div class="lfd-doc-hero-row">
              <div class="lfd-emoji-anchor">
                ${editable
                  ? `<button type="button" class="lfd-doc-emoji" data-lfd-open-emoji="page:${esc(page.id)}" title="Сменить иконку">${esc(page.icon || '📄')}</button>`
                  : `<span class="lfd-doc-emoji is-static">${esc(page.icon || '📄')}</span>`}
              </div>
              ${editable ? `
                <div class="lfd-cover-anchor">
                  <button type="button" class="lf-btn lf-btn-ghost lf-btn-sm" data-lfd-toggle-cover="1">Обложка</button>
                  ${UI.coverPopoverOpen ? `
                    <div class="lfd-cover-pop">
                      ${COVERS.map((cv) => `
                        <button type="button" class="lfd-cover-swatch ${cv.id ? 'is-' + cv.id : 'is-none'} ${page.cover === cv.id ? 'is-active' : ''}" data-lfd-set-cover="${esc(page.id)}:${esc(cv.id)}" title="${esc(cv.label)}"></button>
                      `).join('')}
                    </div>
                  ` : ''}
                </div>
              ` : ''}
            </div>

            ${editable
              ? `<input type="text" class="lfd-doc-title-in" value="${esc(page.title || '')}" placeholder="Название финансового отчёта…" data-lfd-page-field="${esc(page.id)}:title" />`
              : `<h1 class="lfd-doc-title">${esc(page.title || 'Без названия')}</h1>`}

            ${editable
              ? `<input type="text" class="lfd-doc-sub-in" value="${esc(page.subtitle || '')}" placeholder="Краткое описание или цель этого отчёта…" data-lfd-page-field="${esc(page.id)}:subtitle" />`
              : (page.subtitle ? `<p class="lfd-doc-sub">${esc(page.subtitle)}</p>` : '')}

            <div class="lfd-doc-meta">
              ${editable ? `
                <select class="lfd-status-select ${statusMeta.badge}" data-lfd-page-field="${esc(page.id)}:status" aria-label="Статус страницы">
                  <option value="active" ${page.status === 'active' ? 'selected' : ''}>Активный</option>
                  <option value="draft" ${page.status === 'draft' ? 'selected' : ''}>Черновик</option>
                  <option value="archived" ${page.status === 'archived' ? 'selected' : ''}>Архив</option>
                </select>
              ` : `<span class="lf-badge ${statusMeta.badge}">${esc(statusMeta.label)}</span>`}
              <span class="lfd-meta-dot">•</span>
              <span>Обновлено: ${esc(formatRelativeRu(page.updatedAt))}</span>
              <span class="lfd-meta-dot">•</span>
              <span>Автор: ${esc(page.author || 'Команда')}</span>
              <span class="lfd-meta-dot">•</span>
              <span class="lf-mono">Валюта: ${esc(helpers.currency)}</span>
            </div>
          </header>

          <div class="lfd-blocks">
            ${(page.blocks || []).map((b, i) => renderBlockHtml(page, b, i, page.blocks.length, editable, helpers)).join('')}
          </div>

          ${addBar}
          ${commentsHtml}
        </article>
      </div>
    `;
  }

  // =========================================================================
  // Modals & Popovers
  // =========================================================================

  function renderModals(helpers) {
    ensureLoaded();
    const parts = [];

    // Emoji Picker Modal/Popover
    if (UI.emojiPopover) {
      const list = UI.emojiPopover.target === 'callout'
        ? ['📌', '💡', '⚠️', '🤝', '🎯', '🔥', '✅', '💰', '📊', '💎', '🔒', '🚀']
        : PAGE_EMOJIS;
      parts.push(`
        <div class="lf-overlay is-center" data-lfd-backdrop="emoji">
          <div class="lfd-emoji-modal" role="dialog" aria-modal="true" aria-label="Выбор иконки">
            <div class="lf-panel-head">
              <h3 class="lf-panel-title">Выберите иконку</h3>
              <button type="button" class="lf-btn lf-btn-ghost lf-btn-sm" data-lfd-close-modal="1">${dIcon('close', 14)}</button>
            </div>
            <div class="lfd-emoji-grid">
              ${list.map((em) => `<button type="button" class="lfd-emoji-opt" data-lfd-pick-emoji="${esc(em)}">${esc(em)}</button>`).join('')}
            </div>
          </div>
        </div>
      `);
    }

    if (!UI.modal) return parts.join('');

    if (UI.modal.type === 'folder') {
      const isEdit = Boolean(UI.modal.folderId);
      const existing = isEdit ? getFolderById(UI.modal.folderId) : null;
      const d = UI.newFolderDraft;
      const pageCount = existing ? store.pages.filter((p) => p.folderId === existing.id).length : 0;

      parts.push(`
        <div class="lf-overlay is-center" data-lfd-backdrop="modal">
          <div class="lf-modal lfd-modal-sm" role="dialog" aria-modal="true" aria-label="${isEdit ? 'Настроить папку' : 'Новая папка'}">
            <div class="lf-panel-head">
              <h3 class="lf-panel-title">${isEdit ? 'Настроить папку' : 'Новая папка отчётов'}</h3>
              <button type="button" class="lf-btn lf-btn-ghost lf-btn-sm" data-lfd-close-modal="1">${dIcon('close', 14)}</button>
            </div>
            <form id="lfd-folder-form">
              <div class="lf-panel-body">
                <label class="lf-field">
                  <span class="lf-field-label">Название папки</span>
                  <input type="text" class="lf-input" name="name" value="${esc(d.name)}" placeholder="Например: Инвесторы или Реклама" required autofocus />
                </label>
                <div class="lf-field">
                  <span class="lf-field-label">Иконка</span>
                  <div class="lfd-picker-row">
                    ${FOLDER_EMOJIS.map((em) => `<button type="button" class="lfd-pick-ico ${d.icon === em ? 'is-active' : ''}" data-lfd-folder-icon="${esc(em)}">${esc(em)}</button>`).join('')}
                  </div>
                </div>
                <div class="lf-field">
                  <span class="lf-field-label">Цвет акцента</span>
                  <div class="lfd-picker-row">
                    ${ACCENT_COLORS.map((c) => `<button type="button" class="lfd-pick-color ${d.color === c ? 'is-active' : ''}" style="background:${esc(c)}" data-lfd-folder-color="${esc(c)}"></button>`).join('')}
                  </div>
                </div>
              </div>
              <div class="lf-panel-foot">
                ${isEdit
                  ? `<button type="button" class="lf-btn lf-btn-danger" data-lfd-delete-folder="${esc(existing.id)}" ${store.folders.length <= 1 ? 'disabled title="Нельзя удалить единственную папку"' : ''}>${dIcon('trash', 12)} Удалить${pageCount ? ` (${pageCount} стр.)` : ''}</button>`
                  : `<button type="button" class="lf-btn" data-lfd-close-modal="1">Отмена</button>`}
                <button type="submit" class="lf-btn lf-btn-primary">${isEdit ? 'Сохранить' : 'Создать папку'}</button>
              </div>
            </form>
          </div>
        </div>
      `);
    }

    if (UI.modal.type === 'newPage') {
      const d = UI.newPageDraft;
      parts.push(`
        <div class="lf-overlay is-center" data-lfd-backdrop="modal">
          <div class="lf-modal" role="dialog" aria-modal="true" aria-label="Новая страница отчёта">
            <div class="lf-panel-head">
              <h3 class="lf-panel-title">Новая страница отчёта</h3>
              <button type="button" class="lf-btn lf-btn-ghost lf-btn-sm" data-lfd-close-modal="1">${dIcon('close', 14)}</button>
            </div>
            <form id="lfd-newpage-form">
              <div class="lf-panel-body">
                <div class="lf-form-grid">
                  <label class="lf-field">
                    <span class="lf-field-label">Название страницы</span>
                    <input type="text" class="lf-input" name="title" value="${esc(d.title)}" placeholder="Например: Вложения на сезон S5" />
                  </label>
                  <label class="lf-field">
                    <span class="lf-field-label">Папка</span>
                    <select class="lf-form-select" name="folderId">
                      ${store.folders.map((f) => `<option value="${esc(f.id)}" ${f.id === d.folderId ? 'selected' : ''}>${esc(f.icon)} ${esc(f.name)}</option>`).join('')}
                    </select>
                  </label>
                </div>
                <div class="lf-field">
                  <span class="lf-field-label">Выберите шаблон</span>
                  <div class="lfd-tpl-grid">
                    ${TEMPLATES.map((t) => `
                      <button type="button" class="lfd-tpl-card ${d.tplId === t.id ? 'is-active' : ''}" data-lfd-pick-tpl="${esc(t.id)}">
                        <span class="lfd-tpl-ico">${esc(t.icon)}</span>
                        <div class="lfd-tpl-info">
                          <strong>${esc(t.title)}</strong>
                          <span>${esc(t.desc)}</span>
                        </div>
                      </button>
                    `).join('')}
                  </div>
                </div>
              </div>
              <div class="lf-panel-foot">
                <button type="button" class="lf-btn" data-lfd-close-modal="1">Отмена</button>
                <button type="submit" class="lf-btn lf-btn-primary">${dIcon('plus', 12)} Создать страницу</button>
              </div>
            </form>
          </div>
        </div>
      `);
    }

    if (UI.modal.type === 'columns') {
      const page = getPageById(UI.modal.pageId);
      const tbl = page && page.blocks.find((b) => b.id === UI.modal.blockId && b.type === 'table');
      if (tbl) {
        parts.push(`
          <div class="lf-overlay is-center" data-lfd-backdrop="modal">
            <div class="lf-modal" role="dialog" aria-modal="true" aria-label="Столбцы таблицы">
              <div class="lf-panel-head">
                <h3 class="lf-panel-title">Столбцы: ${esc(tbl.title || 'Таблица')}</h3>
                <button type="button" class="lf-btn lf-btn-ghost lf-btn-sm" data-lfd-close-modal="1">${dIcon('close', 14)}</button>
              </div>
              <div class="lf-panel-body">
                <div class="lfd-cols-list">
                  ${tbl.columns.map((col) => `
                    <div class="lfd-col-mgr-row">
                      <input type="text" class="lf-input lfd-cfg-sm" value="${esc(col.name)}" data-lfd-col-field="${esc(tbl.id)}:${esc(col.id)}:name" placeholder="Название" />
                      <select class="lf-form-select lfd-cfg-xs" data-lfd-col-field="${esc(tbl.id)}:${esc(col.id)}:type">
                        ${COLUMN_TYPES.map((ct) => `<option value="${ct.id}" ${col.type === ct.id ? 'selected' : ''}>${ct.label}</option>`).join('')}
                      </select>
                      <select class="lf-form-select lfd-cfg-xs" title="Итог в подвале" data-lfd-col-field="${esc(tbl.id)}:${esc(col.id)}:summary">
                        ${SUMMARY_TYPES.map((st) => `<option value="${st.id}" ${(col.summary || 'none') === st.id ? 'selected' : ''}>${st.label}</option>`).join('')}
                      </select>
                      <button type="button" class="lfd-tool-btn is-danger" data-lfd-del-col="${esc(tbl.id)}:${esc(col.id)}" ${tbl.columns.length <= 1 ? 'disabled' : ''} title="Удалить столбец">${dIcon('trash', 12)}</button>
                    </div>
                    ${col.type === 'select' ? `
                      <div class="lfd-col-opts-row">
                        <span class="lf-cell-sub">Варианты (через запятую):</span>
                        <input type="text" class="lf-input" value="${esc((col.options || []).map((o) => o.label).join(', '))}" data-lfd-col-opts="${esc(tbl.id)}:${esc(col.id)}" placeholder="Внесено, Ожидается, Компенсировано" />
                      </div>
                    ` : ''}
                  `).join('')}
                </div>
                <button type="button" class="lf-btn lf-btn-sm" data-lfd-add-col="${esc(tbl.id)}" style="align-self:flex-start">${dIcon('plus', 12)} Добавить столбец</button>
              </div>
              <div class="lf-panel-foot">
                <span class="lf-cell-sub">Изменения сохраняются автоматически</span>
                <button type="button" class="lf-btn lf-btn-primary" data-lfd-close-modal="1">Готово</button>
              </div>
            </div>
          </div>
        `);
      }
    }

    return parts.join('');
  }

  // =========================================================================
  // Export Page (Markdown / CSV / JSON)
  // =========================================================================

  function exportPage(page, format, helpers) {
    if (!page) return;
    const safeName = (page.title || 'report').toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '-').replace(/^-|-$/g, '') || 'report';
    if (format === 'json') {
      triggerDownload(`laconio-${safeName}.json`, JSON.stringify(page, null, 2), 'application/json;charset=utf-8');
      helpers.toast('Страница экспортирована (JSON)', 'success');
      return;
    }
    if (format === 'csv') {
      const tables = getPageTables(page);
      if (!tables.length) {
        helpers.toast('На странице нет таблиц для экспорта CSV', 'info');
        return;
      }
      const csvCell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
      const sections = tables.map((t) => {
        const header = t.columns.map((c) => csvCell(c.name)).join(';');
        const rows = t.rows.map((r) => t.columns.map((c) => csvCell(r.cells ? r.cells[c.id] : '')).join(';'));
        return [`"${(t.title || 'Таблица').replace(/"/g, '""')}"`, header].concat(rows).join('\r\n');
      });
      triggerDownload(`laconio-${safeName}.csv`, '\uFEFF' + sections.join('\r\n\r\n'), 'text/csv;charset=utf-8');
      helpers.toast(`Экспортировано таблиц: ${tables.length} (CSV)`, 'success');
      return;
    }
    // Markdown
    const lines = [`# ${page.icon || ''} ${page.title || 'Отчёт'}`.trim()];
    if (page.subtitle) lines.push('', `> ${page.subtitle}`);
    (page.blocks || []).forEach((b) => {
      if (b.type === 'heading') lines.push('', `${'#'.repeat(b.level === 3 ? 3 : 2)} ${b.text || ''}`);
      else if (b.type === 'text') lines.push('', b.text || '');
      else if (b.type === 'callout') lines.push('', `> **${b.icon || ''} ${b.title || ''}**`.trim(), `> ${b.text || ''}`);
      else if (b.type === 'divider') lines.push('', '---');
      else if (b.type === 'checklist') {
        lines.push('', `### ${b.title || 'Чеклист'}`);
        (b.items || []).forEach((i) => lines.push(`- [${i.done ? 'x' : ' '}] ${i.text || ''}`));
      } else if (b.type === 'table') {
        lines.push('', `### ${b.title || 'Таблица'}`);
        lines.push('| ' + b.columns.map((c) => c.name).join(' | ') + ' |');
        lines.push('| ' + b.columns.map(() => '---').join(' | ') + ' |');
        (b.rows || []).forEach((r) => {
          lines.push('| ' + b.columns.map((c) => String(r.cells ? (r.cells[c.id] ?? '') : '').replace(/\|/g, '/')).join(' | ') + ' |');
        });
      }
    });
    triggerDownload(`laconio-${safeName}.md`, lines.join('\n'), 'text/markdown;charset=utf-8');
    helpers.toast('Страница экспортирована (Markdown)', 'success');
  }

  // =========================================================================
  // Block Creation Helper
  // =========================================================================

  function createNewBlock(page, type) {
    if (type === 'heading') return { id: uid('blk'), type: 'heading', level: 2, text: 'Новый раздел' };
    if (type === 'text') return { id: uid('blk'), type: 'text', text: '' };
    if (type === 'callout') return { id: uid('blk'), type: 'callout', icon: '💡', tone: 'purple', title: 'Заметка', text: 'Важное пояснение к отчёту' };
    if (type === 'divider') return { id: uid('blk'), type: 'divider' };
    if (type === 'checklist') {
      return { id: uid('blk'), type: 'checklist', title: 'Чеклист', items: [{ id: uid('chk'), text: 'Новый пункт', done: false }] };
    }
    if (type === 'table') {
      return {
        id: uid('tbl'),
        type: 'table',
        title: 'Новая таблица',
        description: '',
        columns: [
          { id: 'date', name: 'Дата', type: 'date', summary: 'none' },
          { id: 'person', name: 'Участник', type: 'person', summary: 'none' },
          { id: 'desc', name: 'Описание', type: 'text', summary: 'none' },
          { id: 'amount', name: 'Сумма (₽)', type: 'money', summary: 'sum' }
        ],
        rows: [
          { id: uid('row'), cells: { date: todayIso(), person: 'Алексей Волков', desc: 'Пример записи', amount: 5000 } }
        ]
      };
    }
    const tbl = findTableBlock(page, null);
    const valCol = tbl ? getDefaultMoneyCol(tbl) : null;
    const grpCol = tbl ? getDefaultGroupCol(tbl) : null;
    if (type === 'kpi') {
      return {
        id: uid('blk'),
        type: 'kpi',
        cards: [
          {
            id: uid('kpi'),
            title: 'Итоговая сумма',
            color: 'purple',
            mode: tbl ? 'table' : 'manual',
            tableBlockId: tbl ? tbl.id : '',
            columnId: valCol ? valCol.id : '',
            agg: 'sum',
            goalValue: 100000,
            manualValue: '0 ₽',
            subtitle: 'Из связанной таблицы'
          }
        ]
      };
    }
    if (type === 'charts') {
      return {
        id: uid('blk'),
        type: 'charts',
        layout: 'single',
        items: [
          {
            id: uid('cht'),
            title: 'Распределение по участникам',
            subtitle: 'Обновляется автоматически из таблицы',
            chartType: 'donut',
            sourceTableId: tbl ? tbl.id : '',
            groupByColId: grpCol ? grpCol.id : '',
            valueColId: valCol ? valCol.id : '',
            goalAmount: 100000,
            cumulative: false
          }
        ]
      };
    }
    return null;
  }

  // =========================================================================
  // Event Delegation Handlers (invoked by finance.js)
  // =========================================================================

  function getActivePage(container, helpers) {
    const ws = container && container.querySelector('[data-lfd-active-page]');
    if (ws && ws.dataset.lfdActivePage) return getPageById(ws.dataset.lfdActivePage);
    if (helpers && helpers.activeDocId) return getPageById(helpers.activeDocId);
    return store && store.pages[0] ? store.pages[0] : null;
  }

  function handleClick(e, container, helpers) {
    ensureLoaded();
    const target = e.target;

    // Close popovers if clicking outside
    if (UI.exportMenuOpen && !target.closest('.lfd-export-wrap')) {
      UI.exportMenuOpen = false;
      helpers.requestRender();
    }
    if (UI.coverPopoverOpen && !target.closest('.lfd-cover-anchor')) {
      UI.coverPopoverOpen = false;
      helpers.requestRender();
    }

    const bd = target.closest('[data-lfd-backdrop]');
    if (bd && target === bd) {
      UI.modal = null;
      UI.emojiPopover = null;
      helpers.requestRender();
      return true;
    }

    if (target.closest('[data-lfd-close-modal]')) {
      UI.modal = null;
      UI.emojiPopover = null;
      helpers.requestRender();
      return true;
    }

    // Sidebar folder toggle
    const togFolder = target.closest('[data-lfd-toggle-folder]');
    if (togFolder) {
      const f = getFolderById(togFolder.dataset.lfdToggleFolder);
      if (f) { f.collapsed = !f.collapsed; saveStore(); helpers.requestRender(); }
      return true;
    }

    // Sidebar open page
    const openPage = target.closest('[data-lfd-open-page]');
    if (openPage) {
      UI.exportMenuOpen = false;
      UI.coverPopoverOpen = false;
      UI.openBlockConfig = null;
      helpers.openDoc(openPage.dataset.lfdOpenPage);
      return true;
    }

    // Open New Folder modal
    if (target.closest('[data-lfd-open-new-folder]')) {
      UI.newFolderDraft = { name: '', icon: '📊', color: '#5f55ee' };
      UI.modal = { type: 'folder', folderId: null };
      helpers.requestRender();
      return true;
    }

    // Edit Folder modal
    const editFolder = target.closest('[data-lfd-edit-folder]');
    if (editFolder) {
      const f = getFolderById(editFolder.dataset.lfdEditFolder);
      if (!f) return true;
      UI.newFolderDraft = { name: f.name, icon: f.icon || '📁', color: f.color || '#5f55ee' };
      UI.modal = { type: 'folder', folderId: f.id };
      helpers.requestRender();
      return true;
    }

    const fIco = target.closest('[data-lfd-folder-icon]');
    if (fIco) {
      UI.newFolderDraft.icon = fIco.dataset.lfdFolderIcon;
      helpers.requestRender();
      return true;
    }

    const fCol = target.closest('[data-lfd-folder-color]');
    if (fCol) {
      UI.newFolderDraft.color = fCol.dataset.lfdFolderColor;
      helpers.requestRender();
      return true;
    }

    const delFolder = target.closest('[data-lfd-delete-folder]');
    if (delFolder) {
      const fid = delFolder.dataset.lfdDeleteFolder;
      if (store.folders.length <= 1) return true;
      if (!window.confirm('Удалить папку и все вложенные страницы?')) return true;
      store.folders = store.folders.filter((f) => f.id !== fid);
      store.pages = store.pages.filter((p) => p.folderId !== fid);
      saveStore();
      UI.modal = null;
      helpers.toast('Папка удалена', 'info');
      const nextId = getFirstPageId();
      if (nextId) helpers.openDoc(nextId); else helpers.closeDoc();
      return true;
    }

    // Open New Page modal
    const newPageBtn = target.closest('[data-lfd-open-new-page]');
    if (newPageBtn) {
      UI.newPageDraft = { title: '', folderId: newPageBtn.dataset.lfdOpenNewPage, tplId: 'investments' };
      UI.modal = { type: 'newPage' };
      helpers.requestRender();
      return true;
    }

    const pickTpl = target.closest('[data-lfd-pick-tpl]');
    if (pickTpl) {
      UI.newPageDraft.tplId = pickTpl.dataset.lfdPickTpl;
      helpers.requestRender();
      return true;
    }

    // Mode toggle (edit / view)
    const setMode = target.closest('[data-lfd-set-mode]');
    if (setMode) {
      UI.mode = setMode.dataset.lfdSetMode === 'view' ? 'view' : 'edit';
      UI.openBlockConfig = null;
      helpers.requestRender();
      return true;
    }

    // Toggle wide mode
    const togWide = target.closest('[data-lfd-toggle-wide]');
    if (togWide) {
      const page = getPageById(togWide.dataset.lfdToggleWide);
      if (page) { page.wide = !page.wide; saveStore(); helpers.requestRender(); }
      return true;
    }

    // Export menu toggle & actions
    if (target.closest('[data-lfd-toggle-export]')) {
      e.stopPropagation();
      UI.exportMenuOpen = !UI.exportMenuOpen;
      helpers.requestRender();
      return true;
    }

    const expPage = target.closest('[data-lfd-export-page]');
    if (expPage) {
      const [pid, fmt] = expPage.dataset.lfdExportPage.split(':');
      UI.exportMenuOpen = false;
      exportPage(getPageById(pid), fmt, helpers);
      helpers.requestRender();
      return true;
    }

    const dupPage = target.closest('[data-lfd-dup-page]');
    if (dupPage) {
      const src = getPageById(dupPage.dataset.lfdDupPage);
      if (src) {
        const copy = clone(src);
        copy.id = uid('page');
        copy.title = `${src.title} (копия)`;
        copy.updatedAt = new Date().toISOString();
        store.pages.push(copy);
        saveStore();
        UI.exportMenuOpen = false;
        helpers.toast('Страница продублирована', 'success');
        helpers.openDoc(copy.id);
      }
      return true;
    }

    const delPage = target.closest('[data-lfd-del-page]');
    if (delPage) {
      const pid = delPage.dataset.lfdDelPage;
      const p = getPageById(pid);
      if (!p) return true;
      if (!window.confirm(`Удалить страницу «${p.title}»?`)) return true;
      store.pages = store.pages.filter((x) => x.id !== pid);
      saveStore();
      UI.exportMenuOpen = false;
      helpers.toast('Страница удалена', 'info');
      const nextId = getFirstPageId();
      if (nextId) helpers.openDoc(nextId); else helpers.closeDoc();
      return true;
    }

    // Cover & Emoji pickers
    if (target.closest('[data-lfd-toggle-cover]')) {
      e.stopPropagation();
      UI.coverPopoverOpen = !UI.coverPopoverOpen;
      helpers.requestRender();
      return true;
    }

    const setCover = target.closest('[data-lfd-set-cover]');
    if (setCover) {
      const [pid, cov] = setCover.dataset.lfdSetCover.split(':');
      const page = getPageById(pid);
      if (page) { page.cover = cov || ''; touchPage(page); }
      UI.coverPopoverOpen = false;
      helpers.requestRender();
      return true;
    }

    const openEmoji = target.closest('[data-lfd-open-emoji]');
    if (openEmoji) {
      const [kind, id] = openEmoji.dataset.lfdOpenEmoji.split(':');
      UI.emojiPopover = { target: kind, id };
      helpers.requestRender();
      return true;
    }

    const pickEmoji = target.closest('[data-lfd-pick-emoji]');
    if (pickEmoji && UI.emojiPopover) {
      const em = pickEmoji.dataset.lfdPickEmoji;
      if (UI.emojiPopover.target === 'page') {
        const page = getPageById(UI.emojiPopover.id);
        if (page) { page.icon = em; touchPage(page); }
      } else if (UI.emojiPopover.target === 'callout') {
        const page = getActivePage(container, helpers);
        const blk = page && page.blocks.find((b) => b.id === UI.emojiPopover.id);
        if (blk) { blk.icon = em; touchPage(page); }
      }
      UI.emojiPopover = null;
      helpers.requestRender();
      return true;
    }

    // Block CRUD
    const addBlock = target.closest('[data-lfd-add-block]');
    if (addBlock) {
      const [pid, type] = addBlock.dataset.lfdAddBlock.split(':');
      const page = getPageById(pid);
      if (!page) return true;
      const blk = createNewBlock(page, type);
      if (blk) {
        page.blocks.push(blk);
        touchPage(page);
        if (type === 'kpi' || type === 'charts') UI.openBlockConfig = blk.id;
        helpers.requestRender();
      }
      return true;
    }

    const moveBlk = target.closest('[data-lfd-move-block]');
    if (moveBlk) {
      const [blkId, dir] = moveBlk.dataset.lfdMoveBlock.split(':');
      const page = getActivePage(container, helpers);
      if (!page) return true;
      const idx = page.blocks.findIndex((b) => b.id === blkId);
      const next = dir === 'up' ? idx - 1 : idx + 1;
      if (idx >= 0 && next >= 0 && next < page.blocks.length) {
        const tmp = page.blocks[idx];
        page.blocks[idx] = page.blocks[next];
        page.blocks[next] = tmp;
        touchPage(page);
        helpers.requestRender();
      }
      return true;
    }

    const dupBlk = target.closest('[data-lfd-dup-block]');
    if (dupBlk) {
      const blkId = dupBlk.dataset.lfdDupBlock;
      const page = getActivePage(container, helpers);
      if (!page) return true;
      const idx = page.blocks.findIndex((b) => b.id === blkId);
      if (idx >= 0) {
        const copy = clone(page.blocks[idx]);
        copy.id = uid(copy.type === 'table' ? 'tbl' : 'blk');
        if (Array.isArray(copy.rows)) copy.rows.forEach((r) => { r.id = uid('row'); });
        if (Array.isArray(copy.items)) copy.items.forEach((i) => { i.id = uid('it'); });
        if (Array.isArray(copy.cards)) copy.cards.forEach((c) => { c.id = uid('kpi'); });
        page.blocks.splice(idx + 1, 0, copy);
        touchPage(page);
        helpers.requestRender();
      }
      return true;
    }

    const delBlk = target.closest('[data-lfd-del-block]');
    if (delBlk) {
      const blkId = delBlk.dataset.lfdDelBlock;
      const page = getActivePage(container, helpers);
      if (!page) return true;
      page.blocks = page.blocks.filter((b) => b.id !== blkId);
      if (UI.openBlockConfig === blkId) UI.openBlockConfig = null;
      touchPage(page);
      helpers.requestRender();
      return true;
    }

    const cfgBlk = target.closest('[data-lfd-config-block]');
    if (cfgBlk) {
      const blkId = cfgBlk.dataset.lfdConfigBlock;
      const page = getActivePage(container, helpers);
      const blk = page && page.blocks.find((b) => b.id === blkId);
      if (blk && blk.type === 'table') {
        UI.modal = { type: 'columns', pageId: page.id, blockId: blk.id };
      } else {
        UI.openBlockConfig = UI.openBlockConfig === blkId ? null : blkId;
      }
      helpers.requestRender();
      return true;
    }

    // Heading level & Callout tone
    const hLvl = target.closest('[data-lfd-heading-lvl]');
    if (hLvl) {
      const [blkId, lvl] = hLvl.dataset.lfdHeadingLvl.split(':');
      const page = getActivePage(container, helpers);
      const blk = page && page.blocks.find((b) => b.id === blkId);
      if (blk) { blk.level = Number(lvl) || 2; touchPage(page); helpers.requestRender(); }
      return true;
    }

    const cTone = target.closest('[data-lfd-callout-tone]');
    if (cTone) {
      const [blkId, tone] = cTone.dataset.lfdCalloutTone.split(':');
      const page = getActivePage(container, helpers);
      const blk = page && page.blocks.find((b) => b.id === blkId);
      if (blk) { blk.tone = tone; touchPage(page); helpers.requestRender(); }
      return true;
    }

    // Checklist CRUD
    const addChk = target.closest('[data-lfd-add-chk]');
    if (addChk) {
      const page = getActivePage(container, helpers);
      const blk = page && page.blocks.find((b) => b.id === addChk.dataset.lfdAddChk);
      if (blk) {
        blk.items = Array.isArray(blk.items) ? blk.items : [];
        blk.items.push({ id: uid('chk'), text: '', done: false });
        touchPage(page);
        helpers.requestRender();
      }
      return true;
    }

    const delChk = target.closest('[data-lfd-del-chk]');
    if (delChk) {
      const [blkId, itemId] = delChk.dataset.lfdDelChk.split(':');
      const page = getActivePage(container, helpers);
      const blk = page && page.blocks.find((b) => b.id === blkId);
      if (blk && Array.isArray(blk.items)) {
        blk.items = blk.items.filter((i) => i.id !== itemId);
        touchPage(page);
        helpers.requestRender();
      }
      return true;
    }

    // KPI config CRUD
    const addKpi = target.closest('[data-lfd-add-kpi]');
    if (addKpi) {
      const page = getActivePage(container, helpers);
      const blk = page && page.blocks.find((b) => b.id === addKpi.dataset.lfdAddKpi);
      if (blk) {
        const tbl = findTableBlock(page, null);
        const col = tbl ? getDefaultMoneyCol(tbl) : null;
        blk.cards.push({ id: uid('kpi'), title: 'Новый KPI', color: 'purple', mode: tbl ? 'table' : 'manual', tableBlockId: tbl ? tbl.id : '', columnId: col ? col.id : '', agg: 'sum', goalValue: 100000, manualValue: '0', subtitle: '' });
        touchPage(page);
        helpers.requestRender();
      }
      return true;
    }

    const delKpi = target.closest('[data-lfd-del-kpi]');
    if (delKpi) {
      const [blkId, cid] = delKpi.dataset.lfdDelKpi.split(':');
      const page = getActivePage(container, helpers);
      const blk = page && page.blocks.find((b) => b.id === blkId);
      if (blk) { blk.cards = blk.cards.filter((c) => c.id !== cid); touchPage(page); helpers.requestRender(); }
      return true;
    }

    // Chart config CRUD
    const chLayout = target.closest('[data-lfd-chart-layout]');
    if (chLayout) {
      const [blkId, layout] = chLayout.dataset.lfdChartLayout.split(':');
      const page = getActivePage(container, helpers);
      const blk = page && page.blocks.find((b) => b.id === blkId);
      if (blk) { blk.layout = layout; touchPage(page); helpers.requestRender(); }
      return true;
    }

    const addChart = target.closest('[data-lfd-add-chart]');
    if (addChart) {
      const page = getActivePage(container, helpers);
      const blk = page && page.blocks.find((b) => b.id === addChart.dataset.lfdAddChart);
      if (blk) {
        const tbl = findTableBlock(page, null);
        blk.items.push({
          id: uid('cht'),
          title: 'Новая диаграмма',
          subtitle: '',
          chartType: 'bar',
          sourceTableId: tbl ? tbl.id : '',
          groupByColId: tbl && getDefaultGroupCol(tbl) ? getDefaultGroupCol(tbl).id : '',
          valueColId: tbl && getDefaultMoneyCol(tbl) ? getDefaultMoneyCol(tbl).id : '',
          goalAmount: 250000,
          cumulative: false
        });
        touchPage(page);
        helpers.requestRender();
      }
      return true;
    }

    const delChart = target.closest('[data-lfd-del-chart]');
    if (delChart) {
      const [blkId, cid] = delChart.dataset.lfdDelChart.split(':');
      const page = getActivePage(container, helpers);
      const blk = page && page.blocks.find((b) => b.id === blkId);
      if (blk) { blk.items = blk.items.filter((i) => i.id !== cid); touchPage(page); helpers.requestRender(); }
      return true;
    }

    // Table row CRUD & sorting
    const addRow = target.closest('[data-lfd-add-row]');
    if (addRow) {
      const page = getActivePage(container, helpers);
      const tbl = page && page.blocks.find((b) => b.id === addRow.dataset.lfdAddRow);
      if (tbl) {
        const cells = {};
        tbl.columns.forEach((c) => {
          if (c.type === 'date') cells[c.id] = todayIso();
          else if (c.type === 'money' || c.type === 'number') cells[c.id] = 0;
          else if (c.type === 'checkbox') cells[c.id] = false;
          else if (c.type === 'select' && Array.isArray(c.options) && c.options[0]) cells[c.id] = c.options[0].label;
          else cells[c.id] = '';
        });
        tbl.rows.push({ id: uid('row'), cells });
        touchPage(page);
        helpers.requestRender();
      }
      return true;
    }

    const delRow = target.closest('[data-lfd-del-row]');
    if (delRow) {
      const [blkId, rowId] = delRow.dataset.lfdDelRow.split(':');
      const page = getActivePage(container, helpers);
      const tbl = page && page.blocks.find((b) => b.id === blkId);
      if (tbl) {
        tbl.rows = tbl.rows.filter((r) => r.id !== rowId);
        touchPage(page);
        helpers.requestRender();
      }
      return true;
    }

    const sortCol = target.closest('[data-lfd-sort-col]');
    if (sortCol) {
      const [blkId, colId] = sortCol.dataset.lfdSortCol.split(':');
      const cur = UI.tableSort[blkId];
      if (cur && cur.colId === colId) UI.tableSort[blkId] = { colId, dir: cur.dir === 'asc' ? 'desc' : 'asc' };
      else UI.tableSort[blkId] = { colId, dir: 'desc' };
      helpers.requestRender();
      return true;
    }

    // Column manager modal CRUD
    const addCol = target.closest('[data-lfd-add-col]');
    if (addCol) {
      const page = getActivePage(container, helpers);
      const tbl = page && page.blocks.find((b) => b.id === addCol.dataset.lfdAddCol);
      if (tbl) {
        tbl.columns.push({ id: uid('col'), name: 'Новый столбец', type: 'text', summary: 'none' });
        touchPage(page);
        helpers.requestRender();
      }
      return true;
    }

    const delCol = target.closest('[data-lfd-del-col]');
    if (delCol) {
      const [blkId, colId] = delCol.dataset.lfdDelCol.split(':');
      const page = getActivePage(container, helpers);
      const tbl = page && page.blocks.find((b) => b.id === blkId);
      if (tbl && tbl.columns.length > 1) {
        tbl.columns = tbl.columns.filter((c) => c.id !== colId);
        touchPage(page);
        helpers.requestRender();
      }
      return true;
    }

    // Delete comment
    const delCmt = target.closest('[data-lfd-del-comment]');
    if (delCmt) {
      const [pid, cid] = delCmt.dataset.lfdDelComment.split(':');
      const page = getPageById(pid);
      if (page && Array.isArray(page.comments)) {
        page.comments = page.comments.filter((c) => c.id !== cid);
        saveStore();
        helpers.requestRender();
      }
      return true;
    }

    return false;
  }

  function handleInput(e, container, helpers) {
    ensureLoaded();
    const el = e.target;

    if (el.dataset.lfdCommentInput) {
      UI.commentDraft = el.value;
      return true;
    }

    if (el.dataset.lfdTableSearch) {
      UI.tableSearch[el.dataset.lfdTableSearch] = el.value;
      helpers.requestRender();
      return true;
    }

    const page = getActivePage(container, helpers);
    if (!page) return false;

    if (el.dataset.lfdPageField) {
      const [pid, field] = el.dataset.lfdPageField.split(':');
      const p = getPageById(pid) || page;
      p[field] = el.value;
      touchPage(p);
      if (field === 'title') {
        syncDerivedWidgets(container, p, helpers);
        const crumb = container.querySelector('.lfd-crumb-page');
        if (crumb) crumb.textContent = `${p.icon || '📄'} ${p.title || 'Без названия'}`;
      }
      return true;
    }

    if (el.dataset.lfdBlockField) {
      const [blkId, field] = el.dataset.lfdBlockField.split(':');
      const blk = page.blocks.find((b) => b.id === blkId);
      if (blk) {
        blk[field] = el.value;
        touchPage(page);
      }
      return true;
    }

    if (el.dataset.lfdChkText) {
      const [blkId, iid] = el.dataset.lfdChkText.split(':');
      const blk = page.blocks.find((b) => b.id === blkId);
      const item = blk && (blk.items || []).find((i) => i.id === iid);
      if (item) { item.text = el.value; touchPage(page); }
      return true;
    }

    if (el.dataset.lfdCell) {
      const [blkId, rowId, colId] = el.dataset.lfdCell.split(':');
      const tbl = page.blocks.find((b) => b.id === blkId);
      const row = tbl && tbl.rows.find((r) => r.id === rowId);
      const col = tbl && tbl.columns.find((c) => c.id === colId);
      if (row && col) {
        row.cells = row.cells || {};
        if (col.type === 'money' || col.type === 'number') {
          row.cells[colId] = el.value === '' ? '' : toNumber(el.value);
        } else {
          row.cells[colId] = el.value;
        }
        touchPage(page);
        syncDerivedWidgets(container, page, helpers);
      }
      return true;
    }

    if (el.dataset.lfdColField) {
      const [blkId, colId, field] = el.dataset.lfdColField.split(':');
      if (field === 'name') {
        const tbl = page.blocks.find((b) => b.id === blkId);
        const col = tbl && tbl.columns.find((c) => c.id === colId);
        if (col) { col.name = el.value; touchPage(page); }
        return true;
      }
    }

    if (el.dataset.lfdColOpts) {
      const [blkId, colId] = el.dataset.lfdColOpts.split(':');
      const tbl = page.blocks.find((b) => b.id === blkId);
      const col = tbl && tbl.columns.find((c) => c.id === colId);
      if (col) {
        const labels = el.value.split(',').map((s) => s.trim()).filter(Boolean);
        col.options = labels.map((label, i) => ({ label, color: CHART_PALETTE[i % CHART_PALETTE.length] }));
        touchPage(page);
      }
      return true;
    }

    if (el.dataset.lfdKpiField) {
      const [blkId, cid, field] = el.dataset.lfdKpiField.split(':');
      if (field === 'title' || field === 'manualValue' || field === 'goalValue') {
        const blk = page.blocks.find((b) => b.id === blkId);
        const card = blk && blk.cards.find((c) => c.id === cid);
        if (card) {
          card[field] = field === 'goalValue' ? toNumber(el.value) : el.value;
          touchPage(page);
          syncDerivedWidgets(container, page, helpers);
        }
        return true;
      }
    }

    if (el.dataset.lfdChartField) {
      const [blkId, cid, field] = el.dataset.lfdChartField.split(':');
      if (field === 'title' || field === 'goalAmount') {
        const blk = page.blocks.find((b) => b.id === blkId);
        const it = blk && blk.items.find((i) => i.id === cid);
        if (it) {
          it[field] = field === 'goalAmount' ? toNumber(el.value) : el.value;
          touchPage(page);
          syncDerivedWidgets(container, page, helpers);
        }
        return true;
      }
    }

    return false;
  }

  function handleChange(e, container, helpers) {
    ensureLoaded();
    const el = e.target;
    const page = getActivePage(container, helpers);

    if (el.dataset.lfdPageField && page) {
      const [pid, field] = el.dataset.lfdPageField.split(':');
      const p = getPageById(pid) || page;
      p[field] = el.value;
      touchPage(p);
      helpers.requestRender();
      return true;
    }

    if (el.dataset.lfdChkToggle && page) {
      const [blkId, iid] = el.dataset.lfdChkToggle.split(':');
      const blk = page.blocks.find((b) => b.id === blkId);
      const it = blk && (blk.items || []).find((i) => i.id === iid);
      if (it) {
        it.done = el.checked;
        touchPage(page);
        const row = el.closest('.lfd-chk-row');
        if (row) row.classList.toggle('is-done', it.done);
        syncDerivedWidgets(container, page, helpers);
      }
      return true;
    }

    if (el.dataset.lfdCell && page) {
      const [blkId, rowId, colId] = el.dataset.lfdCell.split(':');
      const tbl = page.blocks.find((b) => b.id === blkId);
      const row = tbl && tbl.rows.find((r) => r.id === rowId);
      const col = tbl && tbl.columns.find((c) => c.id === colId);
      if (row && col) {
        row.cells = row.cells || {};
        if (col.type === 'checkbox') row.cells[colId] = el.checked;
        else if (col.type === 'money' || col.type === 'number') row.cells[colId] = el.value === '' ? '' : toNumber(el.value);
        else row.cells[colId] = el.value;
        touchPage(page);
        if (col.type === 'select') {
          const opt = (col.options || []).find((o) => o.label === el.value);
          el.style.setProperty('--pill-c', (opt && opt.color) || '#64748b');
        }
        syncDerivedWidgets(container, page, helpers);
      }
      return true;
    }

    if (el.dataset.lfdColField && page) {
      const [blkId, colId, field] = el.dataset.lfdColField.split(':');
      const tbl = page.blocks.find((b) => b.id === blkId);
      const col = tbl && tbl.columns.find((c) => c.id === colId);
      if (col) {
        col[field] = el.value;
        if (field === 'type' && el.value === 'select' && !Array.isArray(col.options)) {
          col.options = [
            { label: 'Внесено', color: '#16a34a' },
            { label: 'Ожидается', color: '#d97706' }
          ];
        }
        touchPage(page);
        helpers.requestRender();
      }
      return true;
    }

    if (el.dataset.lfdKpiField && page) {
      const [blkId, cid, field] = el.dataset.lfdKpiField.split(':');
      const blk = page.blocks.find((b) => b.id === blkId);
      const card = blk && blk.cards.find((c) => c.id === cid);
      if (card) {
        card[field] = el.value;
        touchPage(page);
        helpers.requestRender();
      }
      return true;
    }

    if (el.dataset.lfdChartField && page) {
      const [blkId, cid, field] = el.dataset.lfdChartField.split(':');
      const blk = page.blocks.find((b) => b.id === blkId);
      const it = blk && blk.items.find((i) => i.id === cid);
      if (it) {
        it[field] = field === 'cumulative' ? el.checked : el.value;
        touchPage(page);
        helpers.requestRender();
      }
      return true;
    }

    return false;
  }

  function handleSubmit(e, container, helpers) {
    ensureLoaded();
    const form = e.target;

    if (form.id === 'lfd-folder-form') {
      e.preventDefault();
      const fd = new FormData(form);
      const name = String(fd.get('name') || '').trim();
      if (!name) return true;
      if (UI.modal && UI.modal.folderId) {
        const existing = getFolderById(UI.modal.folderId);
        if (existing) {
          existing.name = name;
          existing.icon = UI.newFolderDraft.icon;
          existing.color = UI.newFolderDraft.color;
          saveStore();
          helpers.toast('Папка обновлена', 'success');
        }
      } else {
        store.folders.push({
          id: uid('f'),
          name,
          icon: UI.newFolderDraft.icon || '📊',
          color: UI.newFolderDraft.color || '#5f55ee',
          collapsed: false,
          createdAt: new Date().toISOString()
        });
        saveStore();
        helpers.toast(`Создана папка «${name}»`, 'success');
      }
      UI.modal = null;
      helpers.requestRender();
      return true;
    }

    if (form.id === 'lfd-newpage-form') {
      e.preventDefault();
      const fd = new FormData(form);
      const folderId = String(fd.get('folderId') || (store.folders[0] && store.folders[0].id) || '');
      const tpl = TEMPLATES.find((t) => t.id === UI.newPageDraft.tplId) || TEMPLATES[0];
      const title = String(fd.get('title') || '').trim() || tpl.title;
      const folder = getFolderById(folderId);
      if (folder) folder.collapsed = false;
      const newPage = {
        id: uid('page'),
        folderId,
        title,
        subtitle: tpl.id === 'blank' ? '' : tpl.desc,
        icon: tpl.icon,
        cover: tpl.cover || '',
        status: 'active',
        wide: tpl.id !== 'note',
        updatedAt: new Date().toISOString(),
        author: (helpers.identity && helpers.identity.shortName) || 'Команда',
        blocks: tpl.build(),
        comments: []
      };
      store.pages.push(newPage);
      saveStore();
      UI.modal = null;
      UI.mode = 'edit';
      helpers.toast(`Создана страница «${title}»`, 'success');
      helpers.openDoc(newPage.id);
      return true;
    }

    if (form.dataset.lfdCommentForm) {
      e.preventDefault();
      const page = getPageById(form.dataset.lfdCommentForm);
      const fd = new FormData(form);
      const text = String(fd.get('commentText') || '').trim();
      if (!page || !text) return true;
      page.comments = Array.isArray(page.comments) ? page.comments : [];
      const idn = helpers.identity || {};
      page.comments.push({
        id: uid('cmt'),
        author: idn.shortName || idn.name || 'Участник',
        color: idn.color || '#5f55ee',
        text,
        createdAt: new Date().toISOString()
      });
      UI.commentDraft = '';
      saveStore();
      helpers.requestRender();
      return true;
    }

    return false;
  }

  function handleMouseMove(e, container) {
    const wrap = e.target.closest('.lfd-chart-wrap');
    if (!wrap) return false;
    const tip = wrap.querySelector('[data-lfd-tooltip]');
    if (!tip) return false;
    const hit = e.target.closest('.lfd-chart-hit-group');
    if (!hit) {
      tip.classList.remove('is-visible');
      return true;
    }
    tip.innerHTML = `
      <div class="lf-tt-title">${esc(hit.dataset.lfdTtTitle)}</div>
      <div class="lf-tt-row"><span class="lf-mono" style="font-weight:600">${esc(hit.dataset.lfdTtVal)}</span></div>
      <div class="lf-tt-sub">${esc(hit.dataset.lfdTtSub)}</div>
    `;
    const rect = wrap.getBoundingClientRect();
    let left = e.clientX - rect.left + 12;
    let top = e.clientY - rect.top - 10;
    if (left + 175 > rect.width) left = Math.max(8, e.clientX - rect.left - 175);
    if (top < 6) top = 6;
    if (top + 72 > rect.height) top = Math.max(6, rect.height - 76);
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
    tip.classList.add('is-visible');
    return true;
  }

  function handleEscape(helpers) {
    if (UI.modal || UI.emojiPopover || UI.exportMenuOpen || UI.coverPopoverOpen) {
      UI.modal = null;
      UI.emojiPopover = null;
      UI.exportMenuOpen = false;
      UI.coverPopoverOpen = false;
      if (helpers && helpers.requestRender) helpers.requestRender();
      return true;
    }
    return false;
  }

  function exportData() {
    ensureLoaded();
    return clone(store);
  }

  function importData(snapshot) {
    if (!snapshot || typeof snapshot !== 'object' || !Array.isArray(snapshot.folders) || !Array.isArray(snapshot.pages)) {
      return false;
    }
    store = clone(snapshot);
    saveStore();
    return true;
  }

  window.LaconioFinanceDocs = {
    getStore,
    ensureLoaded,
    getPageById,
    getFirstPageId,
    renderSidebarSection,
    renderPageWorkspace,
    renderModals,
    handleClick,
    handleInput,
    handleChange,
    handleSubmit,
    handleMouseMove,
    handleEscape,
    exportData,
    importData
  };
})();
