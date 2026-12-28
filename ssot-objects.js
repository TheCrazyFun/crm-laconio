/* ==========================================================================
   Hub Laconio — SSOT Object Registry UI (ssot-objects.js)
   Exposes: window.LaconioSSOT = { render, destroy, getPendingReviewCount, openObject }
   Tabs: Объект | Очередь ревью | YAML и конфиги | Журнал и откат | Контекст ИИ (BFS)
   ========================================================================== */
(function () {
  'use strict';

  var ui = {
    container: null,
    ctx: null,
    activeTab: 'object', // 'object' | 'reviews' | 'yaml' | 'changelog' | 'bfs'
    activeObjectId: null,
    searchQuery: '',
    categoryFilter: 'all',
    reviewFilter: 'pending',
    activeYamlFile: null,
    yamlViewMode: 'yaml', // 'yaml' | 'diff'
    bfsQuery: '',
    bfsSeedId: '',
    bfsDepth: 2,
    bfsJsonOpen: false,
    draftEdits: {}, // { [fieldKey]: rawVal }
    draftFormulas: {}, // { [fieldKey]: rawFormula }
    draftReason: '',
    draftVaultBackup: false,
    addFieldOpen: false,
    addRelOpen: false,
    createModalOpen: false,
    createTemplate: 'item',
    confirmRollbackId: null,
    confirmDeleteObjId: null,
    lastResultMsg: null
  };

  var ICONS = {
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    sword: '<polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" y1="19" x2="19" y2="13"/><line x1="16" y1="16" x2="20" y2="20"/><line x1="19" y1="21" x2="21" y2="19"/>',
    hammer: '<path d="M15 12l-8.5 8.5a2.12 2.12 0 0 1-3-3L12 9"/><path d="M17.64 15L22 10.64"/><path d="M20.91 11.7l-1.25-1.25c-.6-.6-.93-1.4-.93-2.25V7.86c0-.55-.45-1-1-1H14.5c-.85 0-1.65-.33-2.25-.93L11 4.71a2.12 2.12 0 0 0-3 0l-1.5 1.5"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    plug: '<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
    coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    network: '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><line x1="10.7" y1="7.2" x2="6.3" y2="15.8"/><line x1="13.3" y1="7.2" x2="17.7" y2="15.8"/><line x1="7.5" y1="18" x2="16.5" y2="18"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>'
  };

  function icon(name, size) {
    var s = size || 14;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || ICONS.layers) + '</svg>';
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function core() {
    return window.LaconioSSOTCore || null;
  }

  function getServer() {
    return (ui.ctx && ui.ctx.currentServer) || null;
  }

  function getActorName() {
    var u = ui.ctx && ui.ctx.currentUser;
    return (u && u.name) ? u.name : 'Владелец';
  }

  function toast(msg, type) {
    if (ui.ctx && typeof ui.ctx.showToast === 'function') {
      ui.ctx.showToast(msg, type || 'info');
    }
  }

  function persistAndRefreshBadges() {
    if (ui.ctx && typeof ui.ctx.persist === 'function') {
      try { ui.ctx.persist(); } catch (_) {}
    }
    if (ui.ctx && typeof ui.ctx.refreshBadges === 'function') {
      try { ui.ctx.refreshBadges(); } catch (_) {}
    }
  }

  function copyText(text, okMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          toast(okMsg || ('Скопировано: ' + text), 'success');
        }).catch(function () {
          fallbackCopy(text, okMsg);
        });
        return;
      }
    } catch (_) {}
    fallbackCopy(text, okMsg);
  }

  function fallbackCopy(text, okMsg) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      toast(okMsg || ('Скопировано: ' + text), 'success');
    } catch (_) {
      toast('Не удалось скопировать', 'error');
    }
  }

  function hasDraftChanges() {
    return Object.keys(ui.draftEdits).length > 0 || Object.keys(ui.draftFormulas).length > 0;
  }

  function clearDrafts() {
    ui.draftEdits = {};
    ui.draftFormulas = {};
    ui.draftReason = '';
  }

  function getActiveObject(reg) {
    if (!reg || !reg.objects.length) return null;
    var found = reg.objects.find(function (o) { return o.id === ui.activeObjectId; });
    if (found) return found;
    var preferred = reg.objects.find(function (o) { return o.key === 'crossbow'; }) || reg.objects[0];
    ui.activeObjectId = preferred.id;
    return preferred;
  }

  function resolveInlineTokensForPreview(srv, rawText) {
    var c = core();
    var escaped = esc(rawText || '');
    if (!c) return escaped;
    return escaped.replace(/\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\.([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g, function (m, oKey, fKey) {
      var res = c.resolveToken(srv, oKey, fKey);
      if (!res.found) return '<span class="ssot-inline-token" style="color:var(--cu-red-text)">' + esc(m) + '</span>';
      return '<span class="ssot-inline-token" title="' + esc(oKey + '.' + fKey) + '">' + esc(res.formatted) + '</span>';
    });
  }

  // =========================================================================
  // Render Helpers
  // =========================================================================

  function renderSidebar(srv, reg) {
    var c = core();
    var q = ui.searchQuery.trim().toLowerCase();
    var pendingCount = c.getPendingReviewCount(srv);
    var pendingByObj = {};
    (reg.reviewQueue || []).forEach(function (r) {
      if (r && r.status === 'pending') pendingByObj[r.sourceObjectId] = (pendingByObj[r.sourceObjectId] || 0) + 1;
    });

    var filtered = reg.objects.filter(function (o) {
      if (ui.categoryFilter !== 'all' && o.category !== ui.categoryFilter) return false;
      if (!q) return true;
      var hay = (o.name + ' ' + o.key + ' ' + (o.description || '') + ' ' + (o.tags || []).join(' ') + ' ' + (o.fields || []).map(function (f) { return f.key + ' ' + (f.label || ''); }).join(' ')).toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    var pillsHtml = [{ id: 'all', label: 'Все' }]
      .concat(c.CATEGORIES.map(function (cat) { return { id: cat.id, label: cat.short }; }))
      .map(function (p) {
        return '<button type="button" class="ssot-pill ' + (ui.categoryFilter === p.id ? 'is-active' : '') + '" data-ssot-cat="' + esc(p.id) + '">' + esc(p.label) + '</button>';
      }).join('');

    var listHtml = filtered.length
      ? filtered.map(function (o) {
          var catMeta = c.getCategoryMeta(o.category);
          var isActive = o.id === ui.activeObjectId && ui.activeTab === 'object';
          var hasPend = pendingByObj[o.id] > 0;
          return (
            '<button type="button" class="ssot-obj-item ' + (isActive ? 'is-active' : '') + '" data-ssot-select-obj="' + esc(o.id) + '">' +
              '<span class="ssot-obj-ico">' + icon(catMeta.icon, 14) + '</span>' +
              '<span class="ssot-obj-meta">' +
                '<span class="ssot-obj-name">' + esc(o.name) + '</span>' +
                '<span class="ssot-obj-key">{{' + esc(o.key) + '}}</span>' +
              '</span>' +
              '<span class="ssot-obj-right">' +
                '<span class="ssot-ver-badge">v' + (o.version || 1) + '</span>' +
                (hasPend ? '<span class="ssot-amber-dot" title="Есть ожидающие ревью"></span>' : '') +
              '</span>' +
            '</button>'
          );
        }).join('')
      : '<div class="ssot-empty-hint" style="padding:14px 8px;text-align:center">Объекты не найдены</div>';

    return (
      '<aside class="ssot-sidebar">' +
        '<div class="ssot-sidebar-head">' +
          '<div class="ssot-sidebar-title-row">' +
            '<span class="ssot-sidebar-title">' + icon('layers', 15) + ' Реестр SSOT</span>' +
            '<button type="button" class="ssot-btn is-primary is-sm" data-ssot-action="open-create">' + icon('plus', 12) + ' Объект</button>' +
          '</div>' +
          '<div class="ssot-search-wrap">' +
            '<span class="ssot-search-ico">' + icon('search', 13) + '</span>' +
            '<input type="search" class="ssot-search-input" data-ssot-search="1" value="' + esc(ui.searchQuery) + '" placeholder="Поиск по имени, ключу, полю..." autocomplete="off" />' +
          '</div>' +
          '<div class="ssot-cat-pills">' + pillsHtml + '</div>' +
        '</div>' +
        '<div class="ssot-summary-strip">' +
          '<div class="ssot-stat-mini"><div class="ssot-stat-mini-val">' + reg.objects.length + '</div><div class="ssot-stat-mini-lbl">Объектов</div></div>' +
          '<div class="ssot-stat-mini"><div class="ssot-stat-mini-val ' + (pendingCount > 0 ? 'is-amber' : '') + '">' + pendingCount + '</div><div class="ssot-stat-mini-lbl">На ревью</div></div>' +
          '<div class="ssot-stat-mini"><div class="ssot-stat-mini-val">' + (reg.changeSets || []).length + '</div><div class="ssot-stat-mini-lbl">Правок</div></div>' +
        '</div>' +
        '<div class="ssot-object-list">' + listHtml + '</div>' +
      '</aside>'
    );
  }

  function renderModeBar(srv, reg) {
    var c = core();
    var pendingCount = c.getPendingReviewCount(srv);
    var dirtyFiles = c.listConfigFiles(srv).filter(function (f) { return f.isDirty; }).length;
    var tabs = [
      { id: 'object', label: 'Объект' },
      { id: 'reviews', label: 'Очередь ревью', badge: pendingCount > 0 ? pendingCount : null },
      { id: 'yaml', label: 'YAML и конфиги', badge: dirtyFiles > 0 ? dirtyFiles : null, blue: true },
      { id: 'changelog', label: 'Журнал и откат' },
      { id: 'bfs', label: 'Контекст ИИ (BFS)' }
    ];
    return (
      '<div class="ssot-modebar">' +
        '<div class="ssot-tabs" role="tablist">' +
          tabs.map(function (t) {
            return (
              '<button type="button" class="ssot-tab ' + (ui.activeTab === t.id ? 'is-active' : '') + '" data-ssot-tab="' + t.id + '">' +
                esc(t.label) +
                (t.badge != null ? '<span class="ssot-tab-badge ' + (t.blue ? 'is-blue' : '') + '">' + t.badge + '</span>' : '') +
              '</button>'
            );
          }).join('') +
        '</div>' +
        '<div style="display:flex;gap:6px;align-items:center;flex-shrink:0">' +
          '<button type="button" class="ssot-btn is-sm" data-ssot-action="open-graph">' + icon('network', 12) + ' Граф связей</button>' +
        '</div>' +
      '</div>'
    );
  }

  function renderImpactPreviewHtml(srv, obj) {
    if (!hasDraftChanges()) return '';
    var c = core();
    var dry = c.applyMutation(srv, {
      objectId: obj.id,
      fieldUpdates: ui.draftEdits,
      formulaUpdates: ui.draftFormulas,
      dryRun: true
    });
    var pv = (dry && dry.preview) || { directChanges: [], computedUpdates: [], kbDirectRefsUpdated: [], semanticImpacts: [], yamlDiffs: [] };
    if (!pv.directChanges.length && !pv.computedUpdates.length) return '';

    var directHtml = pv.directChanges.map(function (d) {
      return '<div class="ssot-impact-item">' + esc(d.fieldKey) + ': ' + esc(d.before) + ' → <strong>' + esc(d.after) + '</strong></div>';
    }).join('');
    var compHtml = pv.computedUpdates.length
      ? pv.computedUpdates.map(function (cu) {
          return '<div class="ssot-impact-item">' + esc(cu.objectKey + '.' + cu.fieldKey) + ': ' + esc(cu.before) + ' → <strong>' + esc(cu.after) + '</strong></div>';
        }).join('')
      : '<div class="ssot-empty-hint">Нет затронутых формул</div>';
    var kbHtml = pv.kbDirectRefsUpdated.length
      ? pv.kbDirectRefsUpdated.map(function (k) {
          return '<div class="ssot-impact-item">' + esc(k.articleTitle) + ' (' + k.count + ')</div>';
        }).join('')
      : '<div class="ssot-empty-hint">Нет прямых ссылок в БЗ</div>';
    var semHtml = pv.semanticImpacts.length
      ? pv.semanticImpacts.map(function (s) {
          return '<div class="ssot-impact-item">⚠ ' + esc(s.targetTitle) + '</div>';
        }).join('')
      : '<div class="ssot-empty-hint">Не требуется</div>';

    return (
      '<section class="ssot-impact-banner">' +
        '<div class="ssot-impact-head">' +
          '<span class="ssot-impact-title">⚡ Предпросмотр влияния (3-уровневый каскад)</span>' +
          '<span class="ssot-badge is-blue">YAML-файлов затронуто: ' + pv.yamlDiffs.length + '</span>' +
        '</div>' +
        '<div class="ssot-impact-grid">' +
          '<div class="ssot-impact-box"><span class="ssot-impact-box-lbl">Прямые правки</span>' + directHtml + '</div>' +
          '<div class="ssot-impact-box"><span class="ssot-impact-box-lbl">Формулы (пересчёт)</span>' + compHtml + '</div>' +
          '<div class="ssot-impact-box"><span class="ssot-impact-box-lbl">Ссылки {{...}} в БЗ</span>' + kbHtml + '</div>' +
          '<div class="ssot-impact-box"><span class="ssot-impact-box-lbl">В очередь ревью (смысл.)</span>' + semHtml + '</div>' +
        '</div>' +
        '<div class="ssot-impact-actions">' +
          '<input type="text" class="ssot-input" data-ssot-draft-reason="1" value="' + esc(ui.draftReason) + '" placeholder="Причина изменения (для журнала ChangeSet)..." />' +
          '<label class="ssot-check-lbl"><input type="checkbox" data-ssot-draft-vault="1" ' + (ui.draftVaultBackup ? 'checked' : '') + ' /> Точка в Server Vault</label>' +
          '<button type="button" class="ssot-btn" data-ssot-action="cancel-draft">Отмена</button>' +
          '<button type="button" class="ssot-btn is-primary" data-ssot-action="apply-draft">' + icon('check', 13) + ' Применить изменения</button>' +
        '</div>' +
      '</section>'
    );
  }

  function renderObjectTab(srv, reg) {
    var c = core();
    var obj = getActiveObject(reg);
    if (!obj) {
      return '<div class="ssot-card"><p class="ssot-empty-hint">Реестр пуст. Создайте первый объект SSOT.</p><button type="button" class="ssot-btn is-primary" data-ssot-action="open-create">+ Создать объект</button></div>';
    }

    var catMeta = c.getCategoryMeta(obj.category);
    var deps = c.getObjectDependencies(srv, obj.id);
    var isConfirmDel = ui.confirmDeleteObjId === obj.id;

    var fieldsRows = (obj.fields || []).map(function (f) {
      var isFormula = f.type === 'formula';
      var isDirty = ui.draftEdits.hasOwnProperty(f.key) || ui.draftFormulas.hasOwnProperty(f.key);
      var displayEditVal = isFormula
        ? (ui.draftFormulas.hasOwnProperty(f.key) ? ui.draftFormulas[f.key] : (f.formula || ''))
        : (ui.draftEdits.hasOwnProperty(f.key) ? ui.draftEdits[f.key] : (f.value != null ? f.value : ''));

      var valCell = isFormula
        ? '<div style="display:flex;flex-direction:column;gap:4px">' +
            '<input type="text" class="ssot-cell-input" data-ssot-formula-input="' + esc(f.key) + '" value="' + esc(displayEditVal) + '" placeholder="например: crossbow.damage * 2" />' +
            '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
              '<span class="ssot-formula-val">= ' + esc(c.formatFieldValue(f)) + '</span>' +
              (f._formulaError ? '<span class="ssot-formula-err">' + esc(f._formulaError) + '</span>' : '') +
            '</div>' +
          '</div>'
        : '<input type="' + (f.type === 'number' ? 'text' : 'text') + '" class="ssot-cell-input" data-ssot-field-input="' + esc(f.key) + '" value="' + esc(displayEditVal) + '" />';

      return (
        '<tr class="' + (isDirty ? 'is-dirty' : '') + '">' +
          '<td class="ssot-mono" style="font-weight:500;white-space:nowrap">' + esc(f.key) + '</td>' +
          '<td>' + esc(f.label || f.key) + '</td>' +
          '<td><span class="ssot-badge ' + (isFormula ? 'is-blue' : '') + '">' + (isFormula ? 'формула' : esc(f.type || 'string')) + '</span></td>' +
          '<td style="min-width:155px">' + valCell + '</td>' +
          '<td style="color:var(--text-secondary);white-space:nowrap">' + esc(f.unit || '—') + '</td>' +
          '<td class="ssot-mono" style="color:var(--text-muted);font-size:12px;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + esc(f.yamlKey || f.key) + '">' + esc(f.yamlKey || f.key) + '</td>' +
          '<td style="white-space:nowrap;text-align:right">' +
            '<button type="button" class="ssot-btn is-sm is-ghost" data-ssot-copy="{{' + esc(obj.key + '.' + f.key) + '}}" title="Скопировать токен {{' + esc(obj.key + '.' + f.key) + '}}">' + icon('copy', 12) + '</button>' +
            '<button type="button" class="ssot-btn is-sm is-ghost is-danger" data-ssot-del-field="' + esc(f.key) + '" title="Удалить параметр">×</button>' +
          '</td>' +
        '</tr>'
      );
    }).join('');

    var addFieldForm = ui.addFieldOpen
      ? '<form class="ssot-inline-form" data-ssot-form="add-field">' +
          '<input class="ssot-input ssot-mono" name="key" placeholder="ключ (напр. crit_chance)" required />' +
          '<input class="ssot-input" name="label" placeholder="Название параметра" required />' +
          '<select class="ssot-select" name="type"><option value="number">number</option><option value="string">string</option><option value="text">text</option><option value="formula">formula</option><option value="boolean">boolean</option></select>' +
          '<input class="ssot-input ssot-mono" name="value" placeholder="Значение или формула" />' +
          '<input class="ssot-input" name="unit" placeholder="Ед. (ед., монет)" />' +
          '<input class="ssot-input ssot-mono" name="yamlKey" placeholder="YAML путь (опц.)" />' +
          '<div style="display:flex;gap:6px">' +
            '<button type="submit" class="ssot-btn is-primary is-sm">Добавить</button>' +
            '<button type="button" class="ssot-btn is-sm" data-ssot-action="toggle-add-field">Отмена</button>' +
          '</div>' +
        '</form>'
      : '';

    var kbArticles = (srv.knowledgeBase && Array.isArray(srv.knowledgeBase.articles)) ? srv.knowledgeBase.articles : [];
    var devTasks = Array.isArray(srv.devTasks) ? srv.devTasks : [];

    var addRelForm = ui.addRelOpen
      ? '<form class="ssot-inline-form" data-ssot-form="add-rel">' +
          '<select class="ssot-select" name="targetType" data-ssot-rel-type="1">' +
            '<option value="kb">Статья БЗ</option>' +
            '<option value="object">Другой объект SSOT</option>' +
            '<option value="task">Задача</option>' +
          '</select>' +
          '<select class="ssot-select" name="targetId">' +
            kbArticles.map(function (a) { return '<option value="' + esc(a.id) + '">БЗ: ' + esc(a.title) + '</option>'; }).join('') +
            reg.objects.filter(function (o) { return o.id !== obj.id; }).map(function (o) { return '<option value="' + esc(o.id) + '">SSOT: ' + esc(o.name) + '</option>'; }).join('') +
            devTasks.slice(0, 20).map(function (t) { return '<option value="' + esc(t.id) + '">Задача: ' + esc((t.code || '') + ' ' + t.title) + '</option>'; }).join('') +
          '</select>' +
          '<input class="ssot-input" name="label" placeholder="Смысл связи (напр. баланс экономики)" />' +
          '<div style="display:flex;gap:6px">' +
            '<button type="submit" class="ssot-btn is-primary is-sm">Связать</button>' +
            '<button type="button" class="ssot-btn is-sm" data-ssot-action="toggle-add-rel">Отмена</button>' +
          '</div>' +
        '</form>'
      : '';

    var directDepHtml = deps.directKb.length
      ? deps.directKb.map(function (k) {
          return (
            '<div class="ssot-dep-row">' +
              '<div class="ssot-dep-row-main">' +
                '<div class="ssot-dep-row-title">' + esc(k.articleTitle) + '</div>' +
                '<div class="ssot-dep-row-sub">' + esc(k.tokens.join(', ')) + '</div>' +
              '</div>' +
              '<button type="button" class="ssot-btn is-sm" data-ssot-open-kb="' + esc(k.articleId) + '">Открыть</button>' +
            '</div>'
          );
        }).join('')
      : '<div class="ssot-empty-hint">Нет статей БЗ со ссылками {{' + esc(obj.key) + '.*}}.</div>';

    var computedDepHtml = deps.formulaDependents.length
      ? deps.formulaDependents.map(function (fd) {
          return (
            '<div class="ssot-dep-row">' +
              '<div class="ssot-dep-row-main">' +
                '<div class="ssot-dep-row-title">' + esc(fd.objectName + '.' + fd.fieldKey) + ' = ' + esc(fd.formatted) + '</div>' +
                '<div class="ssot-dep-row-sub">' + esc(fd.formula) + '</div>' +
              '</div>' +
              (fd.isSelf ? '<span class="ssot-badge is-blue">внутри</span>' : '<button type="button" class="ssot-btn is-sm" data-ssot-select-obj="' + esc(fd.objectId) + '">Открыть</button>') +
            '</div>'
          );
        }).join('')
      : '<div class="ssot-empty-hint">Нет зависимых формул.</div>';

    var semanticRows = deps.semanticRels.map(function (rel) {
      var openBtn = rel.targetType === 'kb'
        ? '<button type="button" class="ssot-btn is-sm" data-ssot-open-kb="' + esc(rel.targetId) + '">БЗ</button>'
        : rel.targetType === 'object'
        ? '<button type="button" class="ssot-btn is-sm" data-ssot-select-obj="' + esc(rel.targetId) + '">Объект</button>'
        : '';
      return (
        '<div class="ssot-dep-row">' +
          '<div class="ssot-dep-row-main">' +
            '<div class="ssot-dep-row-title">' + esc(rel.targetLabel) + '</div>' +
            '<div class="ssot-dep-row-sub">' + esc(rel.label) + '</div>' +
          '</div>' +
          '<div style="display:flex;gap:4px">' +
            openBtn +
            '<button type="button" class="ssot-btn is-sm is-ghost is-danger" data-ssot-del-rel="' + esc(rel.id) + '" title="Удалить связь">×</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');
    var semanticDepHtml = semanticRows || '<div class="ssot-empty-hint">Нет смысловых зависимостей.</div>';

    return (
      '<div class="ssot-inner">' +
        '<header class="ssot-obj-header">' +
          '<div class="ssot-obj-header-top">' +
            '<div class="ssot-title-group">' +
              '<input type="text" class="ssot-obj-title-input" data-ssot-meta-name="1" value="' + esc(obj.name) + '" />' +
              '<div class="ssot-meta-row">' +
                '<button type="button" class="ssot-token-chip" data-ssot-copy="{{' + esc(obj.key) + '}}" title="Скопировать ключ объекта">{{' + esc(obj.key) + '}} ' + icon('copy', 11) + '</button>' +
                '<span class="ssot-badge">' + icon(catMeta.icon, 11) + ' ' + esc(catMeta.label) + '</span>' +
                '<select class="ssot-select" style="height:24px;font-size:12px;padding:0 6px" data-ssot-meta-status="1">' +
                  c.OBJECT_STATUSES.map(function (st) {
                    return '<option value="' + esc(st.id) + '" ' + (obj.status === st.id ? 'selected' : '') + '>' + esc(st.label) + '</option>';
                  }).join('') +
                '</select>' +
                '<span class="ssot-ver-badge">v' + (obj.version || 1) + '</span>' +
                '<span style="font-size:12px;color:var(--text-muted)">Обновлён: ' + esc(obj.updatedAt || '—') + ' · ' + esc(obj.updatedBy || 'Команда') + '</span>' +
              '</div>' +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
              '<button type="button" class="ssot-btn is-sm" data-ssot-action="test-bfs-obj">Тест BFS</button>' +
              '<button type="button" class="ssot-btn is-sm" data-ssot-action="ai-analyze-obj">✦ Спросить ИИ</button>' +
              (isConfirmDel
                ? '<button type="button" class="ssot-btn is-sm is-danger" data-ssot-action="confirm-delete-obj">Точно удалить</button><button type="button" class="ssot-btn is-sm" data-ssot-action="cancel-delete-obj">Отмена</button>'
                : '<button type="button" class="ssot-btn is-sm is-ghost is-danger" data-ssot-action="ask-delete-obj" title="Удалить объект">' + icon('trash', 13) + '</button>') +
            '</div>' +
          '</div>' +
          (obj.configTarget
            ? '<div style="font-size:12px;color:var(--text-muted);font-family:var(--font-mono)">YAML цель: ' + esc(obj.configTarget.file) + ' → ' + esc(obj.configTarget.section) + '</div>'
            : '') +
        '</header>' +

        renderImpactPreviewHtml(srv, obj) +

        '<section class="ssot-card">' +
          '<div class="ssot-card-head">' +
            '<h3 class="ssot-card-title">Параметры и вычисляемые формулы</h3>' +
            '<button type="button" class="ssot-btn is-sm" data-ssot-action="toggle-add-field">' + icon('plus', 12) + ' Добавить параметр</button>' +
          '</div>' +
          addFieldForm +
          '<div class="ssot-table-wrap">' +
            '<table class="ssot-table">' +
              '<thead><tr><th>Ключ</th><th>Название</th><th>Тип</th><th>Значение / Формула</th><th>Ед.</th><th>YAML путь</th><th></th></tr></thead>' +
              '<tbody>' + fieldsRows + '</tbody>' +
            '</table>' +
          '</div>' +
        '</section>' +

        '<section class="ssot-card">' +
          '<div class="ssot-card-head"><h3 class="ssot-card-title">Описание объекта (поддерживает {{object.field}})</h3></div>' +
          '<textarea class="ssot-textarea" data-ssot-meta-desc="1" placeholder="Опишите роль объекта в игре или механике...">' + esc(obj.description || '') + '</textarea>' +
          '<div class="ssot-desc-preview">' + resolveInlineTokensForPreview(srv, obj.description || 'Описание не заполнено.') + '</div>' +
        '</section>' +

        '<section class="ssot-card">' +
          '<div class="ssot-card-head">' +
            '<h3 class="ssot-card-title">Граф зависимостей (3 уровня)</h3>' +
            '<button type="button" class="ssot-btn is-sm" data-ssot-action="toggle-add-rel">' + icon('plus', 12) + ' Добавить связь</button>' +
          '</div>' +
          addRelForm +
          '<div class="ssot-deps-grid">' +
            '<div class="ssot-dep-col">' +
              '<div class="ssot-dep-col-head"><span class="ssot-dot" style="background:var(--cu-green)"></span> Прямые ссылки {{...}} (' + deps.directKb.length + ')</div>' +
              directDepHtml +
            '</div>' +
            '<div class="ssot-dep-col">' +
              '<div class="ssot-dep-col-head"><span class="ssot-dot" style="background:var(--cu-blue)"></span> Зависимые формулы (' + deps.formulaDependents.length + ')</div>' +
              computedDepHtml +
            '</div>' +
            '<div class="ssot-dep-col">' +
              '<div class="ssot-dep-col-head"><span class="ssot-dot" style="background:var(--cu-amber)"></span> Смысловые связи (' + deps.semanticRels.length + ')</div>' +
              semanticDepHtml +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div>'
    );
  }

  function renderReviewsTab(srv, reg) {
    var items = (reg.reviewQueue || []).filter(function (r) {
      if (ui.reviewFilter === 'all') return true;
      return r.status === ui.reviewFilter;
    });

    var filters = [
      { id: 'pending', label: 'Ожидают' },
      { id: 'resolved', label: 'Принятые' },
      { id: 'dismissed', label: 'Пропущенные' },
      { id: 'all', label: 'Все' }
    ].map(function (f) {
      return '<button type="button" class="ssot-pill ' + (ui.reviewFilter === f.id ? 'is-active' : '') + '" data-ssot-rev-filter="' + f.id + '">' + esc(f.label) + '</button>';
    }).join('');

    var cards = items.length
      ? items.map(function (r) {
          var cls = r.status === 'resolved' ? 'is-resolved' : r.status === 'dismissed' ? 'is-dismissed' : '';
          var openTarget = r.targetType === 'kb'
            ? '<button type="button" class="ssot-btn is-sm" data-ssot-open-kb="' + esc(r.targetId) + '">Открыть в БЗ</button>'
            : r.targetType === 'object'
            ? '<button type="button" class="ssot-btn is-sm" data-ssot-select-obj="' + esc(r.targetId) + '">Открыть объект</button>'
            : '';
          return (
            '<div class="ssot-review-card ' + cls + '">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">' +
                '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
                  '<span class="ssot-badge ' + (r.status === 'pending' ? 'is-amber' : r.status === 'resolved' ? 'is-green' : '') + '">' + (r.status === 'pending' ? 'Требует ревью' : r.status === 'resolved' ? 'Актуально' : 'Пропущено') + '</span>' +
                  '<strong>' + esc(r.targetTitle) + '</strong>' +
                '</div>' +
                '<span style="font-size:12px;color:var(--text-muted)">' + esc(r.createdAt || '') + ' · ' + esc(r.createdBy || '') + '</span>' +
              '</div>' +
              '<div style="font-size:12.5px;color:var(--text-secondary)">Источник: <span class="ssot-mono">' + esc(r.sourceObjectName) + ' ({{' + esc(r.sourceObjectKey) + '}})</span> → ' + esc(r.relationLabel) + '</div>' +
              '<div class="ssot-mono" style="font-size:12px;padding:7px 9px;background:var(--bg-subtle);border-radius:var(--r-xs)">' + esc(r.summary || '') + (r.reason ? ' · ' + esc(r.reason) : '') + '</div>' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
                openTarget +
                '<button type="button" class="ssot-btn is-sm is-primary" data-ssot-ai-review="' + esc(r.id) + '">✦ Обновить через ИИ</button>' +
                (r.status === 'pending'
                  ? '<button type="button" class="ssot-btn is-sm" data-ssot-resolve-rev="' + esc(r.id) + ':resolved">✓ Актуально</button>' +
                    '<button type="button" class="ssot-btn is-sm is-ghost" data-ssot-resolve-rev="' + esc(r.id) + ':dismissed">Пропустить</button>'
                  : '') +
              '</div>' +
            '</div>'
          );
        }).join('')
      : '<div class="ssot-card"><div class="ssot-empty-hint" style="text-align:center;padding:18px">В этой категории нет элементов ревью. Измените параметр объекта (например, урон Самострела), чтобы увидеть автоматическое создание задач на проверку.</div></div>';

    return (
      '<div class="ssot-inner">' +
        '<div class="ssot-card-head">' +
          '<h3 class="ssot-card-title">Очередь смыслового ревью</h3>' +
          '<div class="ssot-cat-pills">' + filters + '</div>' +
        '</div>' +
        cards +
      '</div>'
    );
  }

  function renderYamlTab(srv) {
    var c = core();
    var files = c.listConfigFiles(srv);
    if (!files.length) {
      return '<div class="ssot-inner"><div class="ssot-card"><div class="ssot-empty-hint">Нет объектов с привязанной YAML-целью.</div></div></div>';
    }
    var active = files.find(function (f) { return f.filePath === ui.activeYamlFile; }) || files[0];
    ui.activeYamlFile = active.filePath;

    var fileListHtml = files.map(function (f) {
      var fpParts = f.filePath.split('/');
      var fileName = fpParts.pop() || f.filePath;
      var dirPath = fpParts.join('/');
      return (
        '<button type="button" class="ssot-file-btn ' + (f.filePath === active.filePath ? 'is-active' : '') + '" data-ssot-yaml-file="' + esc(f.filePath) + '" title="' + esc(f.filePath) + '">' +
          '<span class="ssot-mono" style="font-size:12.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(fileName) + '</span>' +
          '<span class="ssot-mono" style="font-size:12px;color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(dirPath || '/') + '</span>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:2px">' +
            '<span style="font-size:12px;color:var(--text-muted)">' + f.objects.length + ' объ.</span>' +
            '<span class="ssot-badge ' + (f.isDirty ? 'is-amber' : 'is-green') + '">' + (f.isDirty ? 'Есть изменения' : 'Актуально') + '</span>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    var codeHtml = '';
    if (ui.yamlViewMode === 'diff' && active.isDirty) {
      codeHtml = active.diff.map(function (line) {
        var prefix = line.type === 'add' ? '+ ' : line.type === 'del' ? '- ' : '  ';
        var cls = line.type === 'add' ? 'is-add' : line.type === 'del' ? 'is-del' : '';
        return '<span class="ssot-diff-line ' + cls + '">' + esc(prefix + line.text) + '</span>';
      }).join('\n');
    } else if (ui.yamlViewMode === 'diff') {
      codeHtml = esc('# Изменений относительно последней синхронизации нет.');
    } else {
      codeHtml = esc(active.currentYaml);
    }

    return (
      '<div class="ssot-inner">' +
        '<div class="ssot-yaml-layout">' +
          '<div class="ssot-file-list">' + fileListHtml + '</div>' +
          '<section class="ssot-card">' +
            '<div class="ssot-card-head">' +
              '<div style="display:flex;flex-direction:column;gap:2px;min-width:0">' +
                '<span class="ssot-mono" style="font-weight:600;font-size:12.5px;word-break:break-all">' + esc(active.filePath) + '</span>' +
                '<span style="font-size:12px;color:var(--text-muted)">Объекты: ' + esc(active.objects.map(function (o) { return o.key; }).join(', ')) + '</span>' +
              '</div>' +
              '<div class="ssot-cat-pills">' +
                '<button type="button" class="ssot-pill ' + (ui.yamlViewMode === 'yaml' ? 'is-active' : '') + '" data-ssot-yaml-mode="yaml">YAML</button>' +
                '<button type="button" class="ssot-pill ' + (ui.yamlViewMode === 'diff' ? 'is-active' : '') + '" data-ssot-yaml-mode="diff">Diff</button>' +
              '</div>' +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
              '<button type="button" class="ssot-btn is-sm" data-ssot-action="copy-yaml">' + icon('copy', 12) + ' Копировать</button>' +
              '<button type="button" class="ssot-btn is-sm" data-ssot-action="download-yaml">' + icon('download', 12) + ' Скачать .yml</button>' +
              '<button type="button" class="ssot-btn is-sm" data-ssot-action="mark-yaml-synced" ' + (active.isDirty ? '' : 'disabled') + '>' + icon('check', 12) + ' Отметить синхр.</button>' +
              '<button type="button" class="ssot-btn is-sm is-primary" data-ssot-action="sync-yaml-backend">Синхр. в файлы (Backend)</button>' +
            '</div>' +
            '<pre class="ssot-code-pre">' + codeHtml + '</pre>' +
          '</section>' +
        '</div>' +
      '</div>'
    );
  }

  function renderChangelogTab(srv, reg) {
    var list = reg.changeSets || [];
    var cards = list.length
      ? list.map(function (cs) {
          var isConfirm = ui.confirmRollbackId === cs.id;
          var chips = [];
          (cs.directChanges || []).forEach(function (d) {
            chips.push('<span class="ssot-cs-chip">' + esc(d.fieldKey + ': ' + d.before + ' → ' + d.after) + '</span>');
          });
          (cs.computedUpdates || []).forEach(function (cu) {
            chips.push('<span class="ssot-cs-chip is-computed">ƒ ' + esc(cu.objectKey + '.' + cu.fieldKey + ': ' + cu.before + ' → ' + cu.after) + '</span>');
          });
          (cs.semanticTargets || []).forEach(function (st) {
            chips.push('<span class="ssot-cs-chip is-semantic">⚠ ревью: ' + esc(st) + '</span>');
          });

          return (
            '<div class="ssot-cs-card ' + (cs.rolledBack ? 'is-rolled-back' : '') + '">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">' +
                '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
                  '<span class="ssot-badge ' + (cs.actorType === 'ai' ? 'is-blue' : '') + '">' + (cs.actorType === 'ai' ? '✦ Antigravity AI' : esc(cs.actor || 'Команда')) + '</span>' +
                  '<strong>' + esc(cs.objectName) + '</strong>' +
                  '<span class="ssot-mono" style="font-size:12px;color:var(--text-muted)">#' + esc(cs.id.slice(-7)) + '</span>' +
                  (cs.rolledBack ? '<span class="ssot-badge is-red">Откачено</span>' : '') +
                '</div>' +
                '<div style="display:flex;align-items:center;gap:6px">' +
                  '<span style="font-size:12px;color:var(--text-muted)">' + esc(cs.timestamp) + '</span>' +
                  (!cs.rolledBack
                    ? (isConfirm
                        ? '<button type="button" class="ssot-btn is-sm is-danger" data-ssot-rollback-confirm="' + esc(cs.id) + '">Подтвердить откат</button><button type="button" class="ssot-btn is-sm" data-ssot-action="cancel-rollback">Отмена</button>'
                        : '<button type="button" class="ssot-btn is-sm" data-ssot-rollback-ask="' + esc(cs.id) + '">' + icon('undo', 12) + ' Откатить</button>')
                    : '') +
                '</div>' +
              '</div>' +
              '<div style="font-size:13px;color:var(--text-secondary)">' + esc(cs.reason) + '</div>' +
              '<div class="ssot-cs-diff-list">' + chips.join('') + '</div>' +
            '</div>'
          );
        }).join('')
      : '<div class="ssot-card"><div class="ssot-empty-hint" style="text-align:center;padding:18px">Журнал транзакций пока пуст. Любое изменение объекта SSOT сохраняет полный снимок для отката в 1 клик.</div></div>';

    var hasVault = window.LaconioServerVault && typeof window.LaconioServerVault.createBackup === 'function';

    return (
      '<div class="ssot-inner">' +
        '<div class="ssot-card-head">' +
          '<h3 class="ssot-card-title">Транзакционный журнал (ChangeSets)</h3>' +
          (hasVault ? '<button type="button" class="ssot-btn is-sm" data-ssot-action="vault-snapshot">Снимок в Server Vault</button>' : '') +
        '</div>' +
        cards +
      '</div>'
    );
  }

  function renderBfsTab(srv, reg) {
    var c = core();
    var res = c.buildSmartAiContext(srv, {
      query: ui.bfsQuery,
      objectId: ui.bfsSeedId || undefined,
      depth: ui.bfsDepth
    });
    var tm = res.tokenMetrics;
    var ctxData = res.context;

    return (
      '<div class="ssot-inner">' +
        '<section class="ssot-card">' +
          '<div class="ssot-card-head"><h3 class="ssot-card-title">Умный граф-контекст ИИ (BFS)</h3></div>' +
          '<div class="ssot-bfs-controls">' +
            '<input type="text" class="ssot-input" data-ssot-bfs-query="1" value="' + esc(ui.bfsQuery) + '" placeholder="Запрос (например: урон самострела, заводы, сталь)..." />' +
            '<select class="ssot-select" data-ssot-bfs-seed="1">' +
              '<option value="">Авто (по запросу)</option>' +
              reg.objects.map(function (o) {
                return '<option value="' + esc(o.id) + '" ' + (ui.bfsSeedId === o.id ? 'selected' : '') + '>' + esc(o.name + ' ({{' + o.key + '}})') + '</option>';
              }).join('') +
            '</select>' +
            '<select class="ssot-select" data-ssot-bfs-depth="1">' +
              '<option value="1" ' + (ui.bfsDepth === 1 ? 'selected' : '') + '>1 шаг</option>' +
              '<option value="2" ' + (ui.bfsDepth === 2 ? 'selected' : '') + '>2 шага</option>' +
              '<option value="3" ' + (ui.bfsDepth === 3 ? 'selected' : '') + '>3 шага</option>' +
            '</select>' +
            '<button type="button" class="ssot-btn is-primary" data-ssot-action="run-ai-with-bfs">✦ Запустить ИИ</button>' +
          '</div>' +
        '</section>' +

        '<section class="ssot-card">' +
          '<div class="ssot-metrics-row">' +
            '<div class="ssot-metric-box"><div class="ssot-metric-val is-green">' + tm.savedPercent + '%</div><div class="ssot-metric-lbl">Экономия токенов</div></div>' +
            '<div class="ssot-metric-box"><div class="ssot-metric-val">' + tm.smartEstTokens + ' / ' + tm.fullEstTokens + '</div><div class="ssot-metric-lbl">Токенов (BFS / весь проект)</div></div>' +
            '<div class="ssot-metric-box"><div class="ssot-metric-val">' + tm.includedObjects + ' / ' + tm.totalObjects + '</div><div class="ssot-metric-lbl">Объектов в контексте</div></div>' +
            '<div class="ssot-metric-box"><div class="ssot-metric-val">' + tm.includedArticles + ' / ' + tm.totalArticles + '</div><div class="ssot-metric-lbl">Статей БЗ (скрыто deny: ' + tm.excludedByPolicy + ')</div></div>' +
          '</div>' +
          '<div class="ssot-token-bar-wrap">' +
            '<div class="ssot-token-bar"><div class="ssot-token-bar-fill" style="width:' + Math.max(4, tm.savedPercent) + '%"></div></div>' +
            '<div style="font-size:12px;color:var(--text-muted)">Сэкономлено примерно ' + tm.savedTokens + ' токенов на одном запросе ИИ-агента.</div>' +
          '</div>' +
        '</section>' +

        '<div class="ssot-deps-grid">' +
          '<section class="ssot-card">' +
            '<h3 class="ssot-card-title">Объекты (' + ctxData.objects.length + ')</h3>' +
            ctxData.objects.map(function (o) {
              return (
                '<div class="ssot-dep-row">' +
                  '<div class="ssot-dep-row-main"><div class="ssot-dep-row-title">' + esc(o.name) + '</div><div class="ssot-dep-row-sub">{{' + esc(o.key) + '}} · шаг ' + o.distance + '</div></div>' +
                  '<button type="button" class="ssot-btn is-sm" data-ssot-select-obj="' + esc(o.id) + '">Открыть</button>' +
                '</div>'
              );
            }).join('') +
          '</section>' +
          '<section class="ssot-card">' +
            '<h3 class="ssot-card-title">Статьи БЗ (' + ctxData.articles.length + ')</h3>' +
            (ctxData.articles.length
              ? ctxData.articles.map(function (a) {
                  return (
                    '<div class="ssot-dep-row">' +
                      '<div class="ssot-dep-row-main"><div class="ssot-dep-row-title">' + esc(a.title) + '</div><div class="ssot-dep-row-sub">' + esc(a.aiPolicy) + ' · ' + esc(a.linkKind) + '</div></div>' +
                      '<button type="button" class="ssot-btn is-sm" data-ssot-open-kb="' + esc(a.id) + '">Открыть</button>' +
                    '</div>'
                  );
                }).join('')
              : '<div class="ssot-empty-hint">Связанных статей нет.</div>') +
          '</section>' +
        '</div>' +

        '<section class="ssot-card">' +
          '<div class="ssot-card-head">' +
            '<h3 class="ssot-card-title">Компактный JSON-снимок для ИИ</h3>' +
            '<button type="button" class="ssot-btn is-sm" data-ssot-action="toggle-bfs-json">' + (ui.bfsJsonOpen ? 'Скрыть' : 'Показать JSON') + '</button>' +
          '</div>' +
          (ui.bfsJsonOpen ? '<pre class="ssot-code-pre">' + esc(JSON.stringify(ctxData, null, 2)) + '</pre>' : '') +
        '</section>' +
      '</div>'
    );
  }

  function renderCreateModal() {
    if (!ui.createModalOpen) return '';
    return (
      '<div class="ssot-modal-backdrop" data-ssot-modal-bg="1">' +
        '<form class="ssot-modal" data-ssot-form="create-obj">' +
          '<h3 class="ssot-modal-title">Новый объект SSOT</h3>' +
          '<label class="ssot-field-lbl">Название<input class="ssot-input" name="name" placeholder="Например: Огненный меч" required /></label>' +
          '<label class="ssot-field-lbl">Ключ переменной (латиница)<input class="ssot-input ssot-mono" name="key" placeholder="fire_sword" /></label>' +
          '<label class="ssot-field-lbl">Категория<select class="ssot-select" name="category">' +
            '<option value="item">Предмет / Оружие</option>' +
            '<option value="craft">Крафт / Компонент</option>' +
            '<option value="mechanic">Механика / Концепция</option>' +
            '<option value="plugin">Плагин / Конфиг</option>' +
            '<option value="economy">Экономика</option>' +
          '</select></label>' +
          '<label class="ssot-field-lbl">YAML файл (опционально)<input class="ssot-input ssot-mono" name="configFile" placeholder="plugins/LaconioWeapons/items/fire_sword.yml" /></label>' +
          '<label class="ssot-field-lbl">Описание<textarea class="ssot-textarea" name="description" placeholder="Назначение и роль объекта..."></textarea></label>' +
          '<div style="display:flex;justify-content:flex-end;gap:8px">' +
            '<button type="button" class="ssot-btn" data-ssot-action="close-create">Отмена</button>' +
            '<button type="submit" class="ssot-btn is-primary">Создать объект</button>' +
          '</div>' +
        '</form>' +
      '</div>'
    );
  }

  // =========================================================================
  // Main Render & Event Delegation
  // =========================================================================

  function renderDom() {
    if (!ui.container || !ui.ctx) return;
    var c = core();
    var srv = getServer();
    if (!c || !srv) {
      ui.container.innerHTML = '<div style="padding:24px;color:var(--text-muted)">Модуль SSOT Core не загружен.</div>';
      return;
    }
    var reg = c.ensureRegistry(srv);
    var bodyHtml = '';
    if (ui.activeTab === 'reviews') bodyHtml = renderReviewsTab(srv, reg);
    else if (ui.activeTab === 'yaml') bodyHtml = renderYamlTab(srv, reg);
    else if (ui.activeTab === 'changelog') bodyHtml = renderChangelogTab(srv, reg);
    else if (ui.activeTab === 'bfs') bodyHtml = renderBfsTab(srv, reg);
    else bodyHtml = renderObjectTab(srv, reg);

    ui.container.innerHTML =
      '<div class="ssot-shell">' +
        renderSidebar(srv, reg) +
        '<div class="ssot-main">' +
          renderModeBar(srv, reg) +
          '<div class="ssot-scroll">' + bodyHtml + '</div>' +
        '</div>' +
        renderCreateModal() +
      '</div>';
  }

  function refreshImpactBannerOnly() {
    if (!ui.container) return;
    var srv = getServer();
    var c = core();
    if (!srv || !c) return;
    var reg = c.ensureRegistry(srv);
    var obj = getActiveObject(reg);
    if (!obj) return;
    var existing = ui.container.querySelector('.ssot-impact-banner');
    var html = renderImpactPreviewHtml(srv, obj);
    if (existing) {
      if (html) {
        existing.outerHTML = html;
      } else {
        existing.remove();
      }
    } else if (html) {
      var header = ui.container.querySelector('.ssot-obj-header');
      if (header) header.insertAdjacentHTML('afterend', html);
    }
  }

  function bindEvents(container) {
    if (container._ssotBound) return;
    container._ssotBound = true;

    container.addEventListener('click', function (e) {
      var c = core();
      var srv = getServer();
      if (!c || !srv) return;
      var reg = c.ensureRegistry(srv);

      if (e.target.closest('[data-ssot-modal-bg]') && e.target.hasAttribute('data-ssot-modal-bg')) {
        ui.createModalOpen = false;
        renderDom();
        return;
      }

      var copyEl = e.target.closest('[data-ssot-copy]');
      if (copyEl) {
        copyText(copyEl.getAttribute('data-ssot-copy'));
        return;
      }

      var catBtn = e.target.closest('[data-ssot-cat]');
      if (catBtn) {
        ui.categoryFilter = catBtn.getAttribute('data-ssot-cat');
        renderDom();
        return;
      }

      var tabBtn = e.target.closest('[data-ssot-tab]');
      if (tabBtn) {
        ui.activeTab = tabBtn.getAttribute('data-ssot-tab');
        renderDom();
        return;
      }

      var selObjBtn = e.target.closest('[data-ssot-select-obj]');
      if (selObjBtn) {
        ui.activeObjectId = selObjBtn.getAttribute('data-ssot-select-obj');
        ui.activeTab = 'object';
        clearDrafts();
        ui.confirmDeleteObjId = null;
        renderDom();
        return;
      }

      var openKbBtn = e.target.closest('[data-ssot-open-kb]');
      if (openKbBtn) {
        var kbId = openKbBtn.getAttribute('data-ssot-open-kb');
        if (ui.ctx && typeof ui.ctx.openKbArticle === 'function') ui.ctx.openKbArticle(kbId);
        return;
      }

      var delFieldBtn = e.target.closest('[data-ssot-del-field]');
      if (delFieldBtn) {
        var fKey = delFieldBtn.getAttribute('data-ssot-del-field');
        var res = c.deleteField(srv, ui.activeObjectId, fKey, getActorName());
        if (res.ok) {
          delete ui.draftEdits[fKey];
          delete ui.draftFormulas[fKey];
          persistAndRefreshBadges();
          toast('Параметр ' + fKey + ' удалён', 'info');
          renderDom();
        }
        return;
      }

      var delRelBtn = e.target.closest('[data-ssot-del-rel]');
      if (delRelBtn) {
        c.deleteRelation(srv, delRelBtn.getAttribute('data-ssot-del-rel'));
        persistAndRefreshBadges();
        renderDom();
        return;
      }

      var revFilterBtn = e.target.closest('[data-ssot-rev-filter]');
      if (revFilterBtn) {
        ui.reviewFilter = revFilterBtn.getAttribute('data-ssot-rev-filter');
        renderDom();
        return;
      }

      var resolveRevBtn = e.target.closest('[data-ssot-resolve-rev]');
      if (resolveRevBtn) {
        var parts = resolveRevBtn.getAttribute('data-ssot-resolve-rev').split(':');
        c.resolveReview(srv, parts[0], parts[1], getActorName());
        persistAndRefreshBadges();
        toast(parts[1] === 'resolved' ? 'Ревью отмечено актуальным' : 'Ревью пропущено', 'success');
        renderDom();
        return;
      }

      var aiRevBtn = e.target.closest('[data-ssot-ai-review]');
      if (aiRevBtn) {
        var revId = aiRevBtn.getAttribute('data-ssot-ai-review');
        var rev = (reg.reviewQueue || []).find(function (r) { return r && r.id === revId; });
        if (rev && ui.ctx && typeof ui.ctx.openRightAiPanel === 'function') {
          var prompt = 'Используй get_ssot_smart_context для объекта ' + rev.sourceObjectKey +
            '. Изменились параметры: ' + rev.summary +
            '. Проверь статью/объект «' + rev.targetTitle + '» (' + rev.targetId + ') и предложи конкретные смысловые правки для актуализации.';
          ui.ctx.openRightAiPanel(prompt, true);
        }
        return;
      }

      var yamlFileBtn = e.target.closest('[data-ssot-yaml-file]');
      if (yamlFileBtn) {
        ui.activeYamlFile = yamlFileBtn.getAttribute('data-ssot-yaml-file');
        renderDom();
        return;
      }

      var yamlModeBtn = e.target.closest('[data-ssot-yaml-mode]');
      if (yamlModeBtn) {
        ui.yamlViewMode = yamlModeBtn.getAttribute('data-ssot-yaml-mode');
        renderDom();
        return;
      }

      var rbAskBtn = e.target.closest('[data-ssot-rollback-ask]');
      if (rbAskBtn) {
        ui.confirmRollbackId = rbAskBtn.getAttribute('data-ssot-rollback-ask');
        renderDom();
        return;
      }

      var rbConfirmBtn = e.target.closest('[data-ssot-rollback-confirm]');
      if (rbConfirmBtn) {
        var csId = rbConfirmBtn.getAttribute('data-ssot-rollback-confirm');
        var rbRes = c.rollbackChangeSet(srv, csId, getActorName());
        ui.confirmRollbackId = null;
        if (rbRes.ok) {
          persistAndRefreshBadges();
          toast('Откат выполнен: восстановлено объектов ' + rbRes.restoredObjectsCount + ', снято ревью ' + rbRes.clearedReviewsCount, 'success');
        } else {
          toast(rbRes.error || 'Ошибка отката', 'error');
        }
        renderDom();
        return;
      }

      var actBtn = e.target.closest('[data-ssot-action]');
      if (!actBtn) return;
      var act = actBtn.getAttribute('data-ssot-action');

      if (act === 'open-create') { ui.createModalOpen = true; renderDom(); }
      else if (act === 'close-create') { ui.createModalOpen = false; renderDom(); }
      else if (act === 'toggle-add-field') { ui.addFieldOpen = !ui.addFieldOpen; renderDom(); }
      else if (act === 'toggle-add-rel') { ui.addRelOpen = !ui.addRelOpen; renderDom(); }
      else if (act === 'cancel-draft') { clearDrafts(); renderDom(); }
      else if (act === 'cancel-rollback') { ui.confirmRollbackId = null; renderDom(); }
      else if (act === 'ask-delete-obj') { ui.confirmDeleteObjId = ui.activeObjectId; renderDom(); }
      else if (act === 'cancel-delete-obj') { ui.confirmDeleteObjId = null; renderDom(); }
      else if (act === 'confirm-delete-obj') {
        var delRes = c.deleteObject(srv, ui.activeObjectId);
        ui.confirmDeleteObjId = null;
        clearDrafts();
        if (delRes.ok) {
          ui.activeObjectId = reg.objects[0] ? reg.objects[0].id : null;
          persistAndRefreshBadges();
          toast('Объект удалён', 'info');
        }
        renderDom();
      } else if (act === 'apply-draft') {
        var obj = getActiveObject(reg);
        if (!obj) return;
        var mRes = c.applyMutation(srv, {
          objectId: obj.id,
          fieldUpdates: ui.draftEdits,
          formulaUpdates: ui.draftFormulas,
          reason: ui.draftReason || ('Обновление параметров ' + obj.name),
          actor: getActorName(),
          actorType: 'human',
          createVaultBackup: ui.draftVaultBackup
        });
        if (mRes.ok) {
          clearDrafts();
          persistAndRefreshBadges();
          var imp = mRes.impact || {};
          toast(
            'Сохранено! Формул: ' + (imp.computedUpdates || []).length +
            ', прямых БЗ: ' + (imp.kbDirectRefsUpdated || []).length +
            ', в ревью: ' + (imp.semanticImpacts || []).length,
            'success'
          );
          renderDom();
        } else {
          toast(mRes.error || 'Не удалось применить изменения', 'error');
        }
      } else if (act === 'open-graph') {
        if (ui.ctx && typeof ui.ctx.openSpecialView === 'function') ui.ctx.openSpecialView('obsidian-graph');
      } else if (act === 'test-bfs-obj') {
        ui.bfsSeedId = ui.activeObjectId || '';
        ui.activeTab = 'bfs';
        renderDom();
      } else if (act === 'ai-analyze-obj') {
        var curObj = getActiveObject(reg);
        if (curObj && ui.ctx && typeof ui.ctx.openRightAiPanel === 'function') {
          ui.ctx.openRightAiPanel('Вызови get_ssot_smart_context для объекта ' + curObj.key + ' и кратко покажи его связи, формулы и какие статьи БЗ зависят от его параметров.', true);
        }
      } else if (act === 'toggle-bfs-json') {
        ui.bfsJsonOpen = !ui.bfsJsonOpen;
        renderDom();
      } else if (act === 'run-ai-with-bfs') {
        if (ui.ctx && typeof ui.ctx.openRightAiPanel === 'function') {
          var qText = ui.bfsQuery.trim() || (getActiveObject(reg) ? getActiveObject(reg).key : 'crossbow');
          ui.ctx.openRightAiPanel('Вызови get_ssot_smart_context (query="' + qText + '", depth=' + ui.bfsDepth + ') и проанализируй текущий баланс и зависимости.', true);
        }
      } else if (act === 'copy-yaml') {
        if (ui.activeYamlFile) copyText(c.generateYamlForFile(reg, ui.activeYamlFile), 'YAML скопирован в буфер');
      } else if (act === 'download-yaml') {
        if (ui.activeYamlFile) {
          var yamlStr = c.generateYamlForFile(reg, ui.activeYamlFile);
          var blob = new Blob([yamlStr], { type: 'text/yaml;charset=utf-8' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = ui.activeYamlFile.split('/').pop() || 'config.yml';
          a.click();
          setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
          toast('Файл .yml скачан', 'success');
        }
      } else if (act === 'mark-yaml-synced') {
        if (ui.activeYamlFile) {
          c.markConfigSynced(srv, ui.activeYamlFile);
          persistAndRefreshBadges();
          toast('YAML отмечен как синхронизированный', 'success');
          renderDom();
        }
      } else if (act === 'sync-yaml-backend') {
        syncYamlToBackend(srv, reg);
      } else if (act === 'vault-snapshot') {
        try {
          if (window.LaconioServerVault && typeof window.LaconioServerVault.createBackup === 'function') {
            window.LaconioServerVault.createBackup(srv, { kind: 'manual', label: 'SSOT ручной снимок' });
            toast('Снимок сохранён в Server Vault', 'success');
          }
        } catch (err) {
          toast('Ошибка Server Vault', 'error');
        }
      }
    });

    container.addEventListener('input', function (e) {
      var c = core();
      var srv = getServer();
      if (!c || !srv) return;
      var reg = c.ensureRegistry(srv);
      var t = e.target;

      if (t.matches('[data-ssot-search]')) {
        ui.searchQuery = t.value;
        var pos = t.selectionStart;
        renderDom();
        var nextInput = container.querySelector('[data-ssot-search]');
        if (nextInput) { nextInput.focus(); try { nextInput.setSelectionRange(pos, pos); } catch (_) {} }
      } else if (t.matches('[data-ssot-field-input]')) {
        var fKey = t.getAttribute('data-ssot-field-input');
        var obj = getActiveObject(reg);
        var fld = obj && obj.fields.find(function (f) { return f.key === fKey; });
        if (fld && String(fld.value) === String(t.value)) delete ui.draftEdits[fKey];
        else ui.draftEdits[fKey] = t.value;
        var tr = t.closest('tr');
        if (tr) tr.classList.toggle('is-dirty', ui.draftEdits.hasOwnProperty(fKey));
        refreshImpactBannerOnly();
      } else if (t.matches('[data-ssot-formula-input]')) {
        var fmKey = t.getAttribute('data-ssot-formula-input');
        var fObj = getActiveObject(reg);
        var fmFld = fObj && fObj.fields.find(function (f) { return f.key === fmKey; });
        if (fmFld && String(fmFld.formula || '') === String(t.value).trim()) delete ui.draftFormulas[fmKey];
        else ui.draftFormulas[fmKey] = t.value;
        var fTr = t.closest('tr');
        if (fTr) fTr.classList.toggle('is-dirty', ui.draftFormulas.hasOwnProperty(fmKey));
        refreshImpactBannerOnly();
      } else if (t.matches('[data-ssot-draft-reason]')) {
        ui.draftReason = t.value;
      } else if (t.matches('[data-ssot-bfs-query]')) {
        ui.bfsQuery = t.value;
      }
    });

    container.addEventListener('change', function (e) {
      var c = core();
      var srv = getServer();
      if (!c || !srv) return;
      var reg = c.ensureRegistry(srv);
      var t = e.target;

      if (t.matches('[data-ssot-draft-vault]')) {
        ui.draftVaultBackup = Boolean(t.checked);
      } else if (t.matches('[data-ssot-meta-name]')) {
        var o1 = getActiveObject(reg);
        if (o1 && t.value.trim() && t.value.trim() !== o1.name) {
          c.applyMutation(srv, { objectId: o1.id, metaUpdates: { name: t.value.trim() }, reason: 'Переименование объекта', actor: getActorName() });
          persistAndRefreshBadges();
          renderDom();
        }
      } else if (t.matches('[data-ssot-meta-status]')) {
        var o2 = getActiveObject(reg);
        if (o2 && t.value !== o2.status) {
          c.applyMutation(srv, { objectId: o2.id, metaUpdates: { status: t.value }, reason: 'Смена статуса', actor: getActorName() });
          persistAndRefreshBadges();
          renderDom();
        }
      } else if (t.matches('[data-ssot-meta-desc]')) {
        var o3 = getActiveObject(reg);
        if (o3 && t.value !== o3.description) {
          c.applyMutation(srv, { objectId: o3.id, metaUpdates: { description: t.value }, reason: 'Обновление описания', actor: getActorName() });
          persistAndRefreshBadges();
          renderDom();
        }
      } else if (t.matches('[data-ssot-bfs-seed]')) {
        ui.bfsSeedId = t.value;
        renderDom();
      } else if (t.matches('[data-ssot-bfs-depth]')) {
        ui.bfsDepth = Number(t.value) || 2;
        renderDom();
      } else if (t.matches('[data-ssot-bfs-query]')) {
        ui.bfsQuery = t.value;
        renderDom();
      }
    });

    container.addEventListener('submit', function (e) {
      var form = e.target.closest('[data-ssot-form]');
      if (!form) return;
      e.preventDefault();
      var c = core();
      var srv = getServer();
      if (!c || !srv) return;
      var fType = form.getAttribute('data-ssot-form');
      var fd = new FormData(form);

      if (fType === 'add-field') {
        var valRaw = String(fd.get('value') || '').trim();
        var type = String(fd.get('type') || 'number');
        var res = c.addField(srv, ui.activeObjectId, {
          key: fd.get('key'),
          label: fd.get('label'),
          type: type,
          value: type === 'formula' ? 0 : valRaw,
          formula: type === 'formula' ? valRaw : undefined,
          unit: fd.get('unit'),
          yamlKey: fd.get('yamlKey')
        }, getActorName());
        if (res.ok) {
          ui.addFieldOpen = false;
          persistAndRefreshBadges();
          toast('Параметр добавлен', 'success');
          renderDom();
        } else {
          toast(res.error || 'Ошибка', 'error');
        }
      } else if (fType === 'add-rel') {
        var rRes = c.addRelation(srv, {
          sourceId: ui.activeObjectId,
          targetType: fd.get('targetType'),
          targetId: fd.get('targetId'),
          kind: 'semantic',
          label: fd.get('label') || 'Смысловая зависимость'
        });
        if (rRes.ok) {
          ui.addRelOpen = false;
          persistAndRefreshBadges();
          toast('Смысловая связь добавлена', 'success');
          renderDom();
        } else {
          toast(rRes.error || 'Ошибка', 'error');
        }
      } else if (fType === 'create-obj') {
        var cRes = c.createObject(srv, {
          name: fd.get('name'),
          key: fd.get('key'),
          category: fd.get('category'),
          configFile: fd.get('configFile'),
          description: fd.get('description')
        }, getActorName());
        if (cRes.ok) {
          ui.createModalOpen = false;
          ui.activeObjectId = cRes.object.id;
          ui.activeTab = 'object';
          persistAndRefreshBadges();
          toast('Создан объект ' + cRes.object.name, 'success');
          renderDom();
        } else {
          toast(cRes.error || 'Ошибка', 'error');
        }
      }
    });
  }

  function syncYamlToBackend(srv, reg) {
    var c = core();
    if (!ui.activeYamlFile) return;
    var yamlStr = c.generateYamlForFile(reg, ui.activeYamlFile);
    var baseUrl = '';
    try {
      if (window.LaconioAIEngine && typeof window.LaconioAIEngine.getSettings === 'function') {
        var st = window.LaconioAIEngine.getSettings() || {};
        if (st.mode === 'sdk-local' && st.localBackendUrl) baseUrl = st.localBackendUrl.replace(/\/+$/, '');
        else if (st.mode === 'sdk-server' && st.serverBackendUrl) baseUrl = st.serverBackendUrl.replace(/\/api\/ai\/?$/, '').replace(/\/+$/, '');
      }
    } catch (_) {}
    var endpoint = (baseUrl || '') + '/api/ssot/sync-yaml';

    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        file_path: ui.activeYamlFile,
        yaml_content: yamlStr,
        server_id: srv.id
      })
    }).then(function (resp) {
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      return resp.json();
    }).then(function (data) {
      c.markConfigSynced(srv, ui.activeYamlFile);
      persistAndRefreshBadges();
      toast('Записано в backend: ' + (data.written_path || ui.activeYamlFile), 'success');
      renderDom();
    }).catch(function () {
      toast('Agent Backend недоступен — используйте «Скачать .yml» или запустите start-agent-backend.ps1', 'info');
    });
  }

  // =========================================================================
  // Public API
  // =========================================================================

  function render(container, ctx) {
    if (!container || !ctx) return;
    ui.container = container;
    ui.ctx = ctx;
    if (ctx.initialSsotObjectId) {
      ui.activeObjectId = ctx.initialSsotObjectId;
      ui.activeTab = 'object';
    }
    bindEvents(container);
    renderDom();
  }

  function destroy() {
    ui.container = null;
    ui.createModalOpen = false;
  }

  function getPendingReviewCount(ctx) {
    var c = core();
    var srv = (ctx && ctx.currentServer) || getServer();
    if (!c || !srv) return 0;
    return c.getPendingReviewCount(srv);
  }

  function openObject(objectId) {
    ui.activeObjectId = objectId;
    ui.activeTab = 'object';
    clearDrafts();
    if (ui.container && ui.ctx) renderDom();
  }

  window.LaconioSSOT = {
    render: render,
    destroy: destroy,
    getPendingReviewCount: getPendingReviewCount,
    openObject: openObject
  };
})();
