/* ==========================================================================
   Hub Laconio — Single Source of Truth (SSOT) Core Engine (ssot-core.js)
   Exposes: window.LaconioSSOTCore
   Zero external dependencies · Pure recursive-descent formula parser (no eval)
   Features:
   - Object Registry schema & starter seeds (Items, Weapons, Crafts, Mechanics)
   - Safe topological formula evaluator with cycle detection
   - Live {{objectKey.fieldKey}} token resolution & KB reference scanner
   - YAML config generator & line-by-line diff
   - 3-tier transactional mutation engine (direct / computed / semantic)
   - ChangeSet history & 1-click full rollback (+ optional Server Vault backup)
   - Smart BFS graph context builder with AI Policy enforcement & token metrics
   ========================================================================== */
(function (globalScope) {
  'use strict';

  var TOKEN_REGEX = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\.([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;
  var REF_REGEX = /\b([a-zA-Z_][a-zA-Z0-9_]*)\.([a-zA-Z_][a-zA-Z0-9_]*)\b/g;
  var MAX_CHANGESETS = 100;
  var MAX_REVIEWS = 200;

  var CATEGORIES = [
    { id: 'item', label: 'Предметы и оружие', short: 'Предмет', icon: 'sword' },
    { id: 'craft', label: 'Крафты и ресурсы', short: 'Крафт', icon: 'hammer' },
    { id: 'mechanic', label: 'Механики и концепции', short: 'Механика', icon: 'cog' },
    { id: 'plugin', label: 'Плагины и конфиги', short: 'Плагин', icon: 'plug' },
    { id: 'economy', label: 'Экономика', short: 'Экономика', icon: 'coins' }
  ];

  var OBJECT_STATUSES = [
    { id: 'active', label: 'Актуально', color: '#16a34a' },
    { id: 'draft', label: 'Черновик', color: '#6c707c' },
    { id: 'review', label: 'На ревью', color: '#d97706' },
    { id: 'deprecated', label: 'Устарело', color: '#dc2626' }
  ];

  // =========================================================================
  // 1. Utility Helpers
  // =========================================================================

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function deepClone(val) {
    if (val === null || val === undefined) return val;
    try {
      return JSON.parse(JSON.stringify(val));
    } catch (_) {
      return val;
    }
  }

  function formatNowLabel() {
    try {
      return new Date().toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_) {
      return 'Сейчас';
    }
  }

  function formatIsoNow() {
    try {
      return new Date().toISOString();
    } catch (_) {
      return String(Date.now());
    }
  }

  function sanitizeKey(raw, fallback) {
    var s = String(raw || '')
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_')
      .replace(/^_+|_+$/g, '');
    if (!s) s = fallback || 'obj_' + Math.random().toString(36).slice(2, 6);
    if (/^[0-9]/.test(s)) s = 'o_' + s;
    return s;
  }

  function formatNumberDisplay(num) {
    if (typeof num !== 'number' || !isFinite(num)) return String(num == null ? '' : num);
    if (Math.abs(num - Math.round(num)) < 1e-9) return String(Math.round(num));
    return String(Number(num.toFixed(4)));
  }

  function formatFieldValue(field) {
    if (!field) return '';
    var v = field.value;
    if (v === null || v === undefined) return '';
    var str = typeof v === 'number' ? formatNumberDisplay(v) : String(v);
    if (field.unit) {
      return str + ' ' + field.unit;
    }
    return str;
  }

  function estimateTokens(str) {
    if (!str) return 0;
    var s = typeof str === 'string' ? str : JSON.stringify(str);
    return Math.ceil(s.length / 3.5);
  }

  function getCategoryMeta(catId) {
    for (var i = 0; i < CATEGORIES.length; i++) {
      if (CATEGORIES[i].id === catId) return CATEGORIES[i];
    }
    return CATEGORIES[0];
  }

  function getObjectStatusMeta(stId) {
    for (var i = 0; i < OBJECT_STATUSES.length; i++) {
      if (OBJECT_STATUSES[i].id === stId) return OBJECT_STATUSES[i];
    }
    return OBJECT_STATUSES[0];
  }

  function coerceFieldValue(field, rawVal) {
    if (!field) return rawVal;
    if (field.type === 'number' || field.type === 'formula') {
      if (typeof rawVal === 'number' && isFinite(rawVal)) return rawVal;
      var cleaned = String(rawVal == null ? '' : rawVal).replace(',', '.').trim();
      if (cleaned === '') return 0;
      var n = Number(cleaned);
      return isFinite(n) ? n : field.value;
    }
    if (field.type === 'boolean') {
      if (typeof rawVal === 'boolean') return rawVal;
      var ls = String(rawVal || '').toLowerCase().trim();
      return ls === 'true' || ls === '1' || ls === 'да' || ls === 'yes';
    }
    return rawVal == null ? '' : String(rawVal);
  }

  // =========================================================================
  // 2. Starter Seed Data
  // =========================================================================

  function buildStarterObjects(srvId) {
    var now = formatNowLabel();
    var isRpg = srvId === 'srv-laconio-rpg';
    if (!isRpg) {
      return [
        {
          id: 'obj-srv-core',
          key: 'server_core',
          name: 'Ядро сервера',
          category: 'plugin',
          status: 'active',
          description: 'Базовые лимиты и параметры производительности сервера.',
          tags: ['ядро', 'конфиг'],
          version: 1,
          updatedAt: now,
          updatedBy: 'Система',
          configTarget: { file: 'plugins/LaconioCore/config.yml', section: 'core' },
          fields: [
            { key: 'tps_target', label: 'Целевой TPS', type: 'number', value: 20, unit: 'TPS', yamlKey: 'limits.tps_target' },
            { key: 'max_players', label: 'Макс. игроков', type: 'number', value: 100, unit: 'игр.', yamlKey: 'limits.max_players' },
            { key: 'view_distance', label: 'Дистанция прорисовки', type: 'number', value: 8, unit: 'чанков', yamlKey: 'world.view_distance' }
          ]
        }
      ];
    }

    return [
      {
        id: 'obj-iron-ingot',
        key: 'iron_ingot',
        name: 'Железный слиток',
        category: 'craft',
        status: 'active',
        description: 'Базовый металлургический компонент для оружия, инструментов и станков.',
        tags: ['ресурс', 'металл', 'крафт'],
        version: 1,
        updatedAt: now,
        updatedBy: 'Система',
        configTarget: { file: 'plugins/LaconioCrafts/materials.yml', section: 'materials.iron_ingot' },
        fields: [
          { key: 'ore_cost', label: 'Стоимость руды', type: 'number', value: 12, unit: 'монет', yamlKey: 'economy.ore_cost' },
          { key: 'smelt_energy', label: 'Затраты на плавку', type: 'number', value: 8, unit: 'монет', yamlKey: 'economy.smelt_energy' },
          { key: 'craft_cost', label: 'Себестоимость', type: 'formula', formula: 'iron_ingot.ore_cost + iron_ingot.smelt_energy', value: 20, unit: 'монет', yamlKey: 'economy.craft_cost' }
        ]
      },
      {
        id: 'obj-steel-ingot',
        key: 'steel_ingot',
        name: 'Слиток стали',
        category: 'craft',
        status: 'active',
        description: 'Усиленный сплав из {{iron_ingot.craft_cost}} (база) и угля. Используется в шестернях и прессах.',
        tags: ['ресурс', 'сплав', 'крафт'],
        version: 1,
        updatedAt: now,
        updatedBy: 'Система',
        configTarget: { file: 'plugins/LaconioCrafts/materials.yml', section: 'materials.steel_ingot' },
        fields: [
          { key: 'coal_units', label: 'Уголь на слиток', type: 'number', value: 2, unit: 'шт.', yamlKey: 'recipe.coal_units' },
          { key: 'craft_cost', label: 'Себестоимость', type: 'formula', formula: 'iron_ingot.craft_cost * 2 + steel_ingot.coal_units * 5', value: 50, unit: 'монет', yamlKey: 'economy.craft_cost' }
        ]
      },
      {
        id: 'obj-hardened-gear',
        key: 'hardened_gear',
        name: 'Закалённая шестерня',
        category: 'craft',
        status: 'active',
        description: 'Механический узел для самострелов и заводских прессов.',
        tags: ['компонент', 'механизмы', 'заводы'],
        version: 1,
        updatedAt: now,
        updatedBy: 'Система',
        configTarget: { file: 'plugins/Factories/config.yml', section: 'components.hardened_gear' },
        fields: [
          { key: 'craft_time_sec', label: 'Время сборки', type: 'number', value: 20, unit: 'сек', yamlKey: 'recipe.craft_time_sec' },
          { key: 'craft_cost', label: 'Себестоимость', type: 'formula', formula: 'steel_ingot.craft_cost * 2 + 15', value: 115, unit: 'монет', yamlKey: 'economy.craft_cost' }
        ]
      },
      {
        id: 'obj-crossbow',
        key: 'crossbow',
        name: 'Самострел',
        category: 'item',
        status: 'active',
        description: 'Основное дальнобойное оружие среднего тира. Базовый урон {{crossbow.damage}}, эффективный DPS — {{crossbow.dps}}.',
        tags: ['оружие', 'pvp', 'баланс', 'самострел'],
        version: 1,
        updatedAt: now,
        updatedBy: 'Система',
        configTarget: { file: 'plugins/LaconioWeapons/items/crossbow.yml', section: 'items.crossbow' },
        fields: [
          { key: 'damage', label: 'Урон за выстрел', type: 'number', value: 10, unit: 'ед.', yamlKey: 'combat.damage' },
          { key: 'durability', label: 'Прочность', type: 'number', value: 250, unit: 'ед.', yamlKey: 'item.durability' },
          { key: 'reload_sec', label: 'Перезарядка', type: 'number', value: 2.5, unit: 'сек', yamlKey: 'combat.reload_sec' },
          { key: 'rarity', label: 'Редкость', type: 'string', value: 'Редкий', unit: '', yamlKey: 'item.rarity' },
          { key: 'dps', label: 'Расчётный DPS', type: 'formula', formula: 'round(crossbow.damage / crossbow.reload_sec, 2)', value: 4, unit: 'ед/с', yamlKey: 'combat.dps_cached' },
          { key: 'craft_cost', label: 'Себестоимость крафта', type: 'formula', formula: 'iron_ingot.craft_cost * 3 + hardened_gear.craft_cost', value: 175, unit: 'монет', yamlKey: 'economy.craft_cost' },
          { key: 'recommended_price', label: 'Рек. цена на рынке', type: 'formula', formula: 'round(crossbow.craft_cost * 1.45, 0)', value: 254, unit: 'монет', yamlKey: 'economy.recommended_price' }
        ]
      },
      {
        id: 'obj-crossbow-bolt',
        key: 'crossbow_bolt',
        name: 'Арбалетный болт',
        category: 'item',
        status: 'active',
        description: 'Стандартный боеприпас для самострела. Даёт пробитие брони +{{crossbow_bolt.pierce_bonus}}.',
        tags: ['оружие', 'боеприпас', 'самострел'],
        version: 1,
        updatedAt: now,
        updatedBy: 'Система',
        configTarget: { file: 'plugins/LaconioWeapons/items/crossbow.yml', section: 'items.crossbow_bolt' },
        fields: [
          { key: 'pierce_bonus', label: 'Бонус пробития', type: 'number', value: 2, unit: 'ед.', yamlKey: 'combat.pierce_bonus' },
          { key: 'stack_size', label: 'Размер стака', type: 'number', value: 32, unit: 'шт.', yamlKey: 'item.stack_size' },
          { key: 'craft_cost', label: 'Себестоимость', type: 'formula', formula: 'round(iron_ingot.craft_cost * 0.5, 1)', value: 10, unit: 'монет', yamlKey: 'economy.craft_cost' }
        ]
      },
      {
        id: 'obj-assembly-press',
        key: 'assembly_press',
        name: 'Сборочный пресс',
        category: 'craft',
        status: 'active',
        description: 'Ключевой станок линии заводов. Лимит на чанк: {{assembly_press.max_per_chunk}}.',
        tags: ['станок', 'заводы', 'крафт', 'tps'],
        version: 1,
        updatedAt: now,
        updatedBy: 'Система',
        configTarget: { file: 'plugins/Factories/config.yml', section: 'machines.assembly_press' },
        fields: [
          { key: 'max_per_chunk', label: 'Лимит на чанк', type: 'number', value: 24, unit: 'шт.', yamlKey: 'limits.max_per_chunk' },
          { key: 'tick_cost_ms', label: 'Нагрузка за тик', type: 'number', value: 0.35, unit: 'мс', yamlKey: 'performance.tick_cost_ms' },
          { key: 'craft_cost', label: 'Себестоимость', type: 'formula', formula: 'hardened_gear.craft_cost * 4 + steel_ingot.craft_cost * 6', value: 760, unit: 'монет', yamlKey: 'economy.craft_cost' }
        ]
      },
      {
        id: 'obj-factories',
        key: 'factories',
        name: 'Система заводов',
        category: 'mechanic',
        status: 'active',
        description: 'Концептуальный блок: автоматическая переработка руды и сборка компонентов. Питание: {{factories.fuel_mode}}.',
        tags: ['заводы', 'механика', 'концепция', 'экономика'],
        version: 1,
        updatedAt: now,
        updatedBy: 'Система',
        configTarget: { file: 'plugins/Factories/config.yml', section: 'core' },
        fields: [
          { key: 'fuel_mode', label: 'Тип питания', type: 'string', value: 'Электричество и шестерни', unit: '', yamlKey: 'power.fuel_mode' },
          { key: 'max_chunk_machines', label: 'Лимит станков/чанк', type: 'formula', formula: 'assembly_press.max_per_chunk', value: 24, unit: 'шт.', yamlKey: 'limits.max_chunk_machines' },
          { key: 'concept_summary', label: 'Краткая концепция', type: 'text', value: 'Система автоматической переработки руды и сборки компонентов через конвейеры, прессы и энергетические узлы.', unit: '', yamlKey: 'meta.concept_summary' }
        ]
      }
    ];
  }

  function buildStarterRelations(srv) {
    if (!srv || srv.id !== 'srv-laconio-rpg') return [];
    var kbArticles = (srv.knowledgeBase && Array.isArray(srv.knowledgeBase.articles)) ? srv.knowledgeBase.articles : [];
    var hasKb = function (id) {
      return kbArticles.some(function (a) { return a && a.id === id; });
    };
    var rels = [];
    if (hasKb('kb-weapons-crossbow')) {
      rels.push({
        id: 'rel-crossbow-kb-weapons',
        sourceId: 'obj-crossbow',
        targetType: 'kb',
        targetId: 'kb-weapons-crossbow',
        kind: 'semantic',
        label: 'Баланс и гайд вооружения'
      });
    }
    if (hasKb('kb-concept')) {
      rels.push({
        id: 'rel-crossbow-kb-concept',
        sourceId: 'obj-crossbow',
        targetType: 'kb',
        targetId: 'kb-concept',
        kind: 'semantic',
        label: 'Баланс PvP и экономики'
      });
    }
    if (hasKb('kb-factories')) {
      rels.push({
        id: 'rel-factories-kb-factories',
        sourceId: 'obj-factories',
        targetType: 'kb',
        targetId: 'kb-factories',
        kind: 'semantic',
        label: 'Документация механики заводов'
      });
    }
    if (hasKb('kb-concept')) {
      rels.push({
        id: 'rel-factories-kb-concept',
        sourceId: 'obj-factories',
        targetType: 'kb',
        targetId: 'kb-concept',
        kind: 'semantic',
        label: 'Концепция и экономика сервера'
      });
    }
    rels.push({
      id: 'rel-press-factories',
      sourceId: 'obj-assembly-press',
      targetType: 'object',
      targetId: 'obj-factories',
      kind: 'semantic',
      label: 'Ключевой станок системы заводов'
    });
    return rels;
  }

  function ensureStarterKbArticle(srv) {
    if (!srv || srv.id !== 'srv-laconio-rpg') return;
    if (!srv.knowledgeBase || !Array.isArray(srv.knowledgeBase.articles)) return;
    var exists = srv.knowledgeBase.articles.some(function (a) { return a && a.id === 'kb-weapons-crossbow'; });
    if (exists) return;

    var catId = 'mechanics';
    if (Array.isArray(srv.knowledgeBase.categories) && srv.knowledgeBase.categories.length) {
      var hasMech = srv.knowledgeBase.categories.some(function (c) { return c && c.id === 'mechanics'; });
      if (!hasMech) catId = srv.knowledgeBase.categories[0].id;
    }

    var now = formatNowLabel();
    srv.knowledgeBase.articles.push({
      id: 'kb-weapons-crossbow',
      categoryId: catId,
      parentId: null,
      order: 1,
      docType: 'mechanic',
      icon: '⚔️',
      cover: '',
      title: 'Справочник вооружения — Самострел и болты',
      subtitle: 'Живой документ, привязанный к реестру объектов SSOT',
      summary: 'Актуальные характеристики самострела и болтов, автоматически синхронизируемые из SSOT-реестра через переменные {{crossbow.*}} и {{crossbow_bolt.*}}.',
      status: 'published',
      priority: 'high',
      favorite: false,
      aiAccess: 'allow',
      aiNote: 'При правке урона или рецепта всегда менять исходный объект в реестре SSOT, а не статичный текст статьи.',
      tags: ['оружие', 'самострел', 'ssot', 'баланс'],
      repoPath: 'plugins/LaconioWeapons/items/crossbow.yml',
      autoSync: true,
      updatedAt: now,
      updatedBy: 'SSOT Registry',
      comments: [],
      aiContextLinks: [],
      autoUpdateHistory: [],
      blocks: [
        {
          id: 'blk-ssot-cb-callout',
          type: 'callout',
          tone: 'ai_rule',
          title: 'Живая привязка к SSOT',
          body: 'Все числовые значения ниже подставляются напрямую из объекта `crossbow`. Урон сейчас: **{{crossbow.damage}}**, DPS: **{{crossbow.dps}}**, прочность: **{{crossbow.durability}}**.'
        },
        {
          id: 'blk-ssot-cb-h1',
          type: 'heading',
          level: 2,
          text: 'Боевые характеристики'
        },
        {
          id: 'blk-ssot-cb-txt1',
          type: 'text',
          body: 'Самострел (**{{crossbow.rarity}}**) наносит **{{crossbow.damage}}** базового урона за выстрел. Время перезарядки составляет **{{crossbow.reload_sec}}**, что даёт расчётный урон в секунду **{{crossbow.dps}}**.\n\nПри использовании стандартного арбалетного болта цель получает штраф к броне благодаря бонусу пробития **+{{crossbow_bolt.pierce_bonus}}**.'
        },
        {
          id: 'blk-ssot-cb-tbl1',
          type: 'table',
          title: 'Сводная таблица параметров (SSOT)',
          headers: ['Параметр', 'Значение', 'Источник'],
          rows: [
            ['Урон за выстрел', '{{crossbow.damage}}', '`crossbow.damage`'],
            ['Перезарядка', '{{crossbow.reload_sec}}', '`crossbow.reload_sec`'],
            ['Расчётный DPS', '{{crossbow.dps}}', '`crossbow.dps` (формула)'],
            ['Прочность', '{{crossbow.durability}}', '`crossbow.durability`'],
            ['Бонус пробития болта', '{{crossbow_bolt.pierce_bonus}}', '`crossbow_bolt.pierce_bonus`'],
            ['Себестоимость крафта', '{{crossbow.craft_cost}}', '`crossbow.craft_cost` (формула)'],
            ['Рекомендуемая цена', '{{crossbow.recommended_price}}', '`crossbow.recommended_price` (формула)']
          ]
        },
        {
          id: 'blk-ssot-cb-h2',
          type: 'heading',
          level: 2,
          text: 'Экономика и роль в PvP'
        },
        {
          id: 'blk-ssot-cb-txt2',
          body: 'Самострел позиционируется как оружие среднего тира для осад и стычек на дистанции 15–35 блоков. Если вы меняете урон или себестоимость слитков, перепроверьте баланс PvP и стоимость ремонта.\n\nТекущая себестоимость: **{{crossbow.craft_cost}}**, рекомендуемая цена продажи у торговцев: **{{crossbow.recommended_price}}**.',
          type: 'text'
        }
      ]
    });
  }

  // =========================================================================
  // 3. Safe Recursive-Descent Formula Parser (ZERO eval / new Function)
  // =========================================================================

  function extractFormulaRefs(formulaStr) {
    var out = [];
    var seen = {};
    var str = String(formulaStr || '');
    REF_REGEX.lastIndex = 0;
    var m;
    while ((m = REF_REGEX.exec(str)) !== null) {
      var k = m[1] + '.' + m[2];
      if (!seen[k]) {
        seen[k] = true;
        out.push({ objectKey: m[1], fieldKey: m[2] });
      }
    }
    return out;
  }

  function tokenizeFormula(expr) {
    var tokens = [];
    var i = 0;
    var len = expr.length;
    while (i < len) {
      var ch = expr.charAt(i);
      if (/\s/.test(ch)) {
        i++;
        continue;
      }
      if ('+-*/(),'.indexOf(ch) !== -1) {
        tokens.push({ type: 'punct', value: ch });
        i++;
        continue;
      }
      if (/[0-9]/.test(ch) || (ch === '.' && i + 1 < len && /[0-9]/.test(expr.charAt(i + 1)))) {
        var numStart = i;
        while (i < len && /[0-9.]/.test(expr.charAt(i))) i++;
        var numStr = expr.slice(numStart, i);
        var num = Number(numStr);
        if (!isFinite(num)) throw new Error('Некорректное число: ' + numStr);
        tokens.push({ type: 'number', value: num });
        continue;
      }
      if (/[a-zA-Z_]/.test(ch)) {
        var idStart = i;
        while (i < len && /[a-zA-Z0-9_.]/.test(expr.charAt(i))) i++;
        var ident = expr.slice(idStart, i);
        tokens.push({ type: 'ident', value: ident });
        continue;
      }
      throw new Error('Недопустимый символ в формуле: ' + ch);
    }
    return tokens;
  }

  function callSafeFunc(name, args) {
    var fn = name.toLowerCase();
    if (fn === 'round') {
      var val = args.length > 0 ? args[0] : 0;
      var prec = args.length > 1 ? Math.max(0, Math.min(8, Math.round(args[1]))) : 0;
      var mul = Math.pow(10, prec);
      return Math.round(val * mul) / mul;
    }
    if (fn === 'floor') return Math.floor(args[0] || 0);
    if (fn === 'ceil') return Math.ceil(args[0] || 0);
    if (fn === 'abs') return Math.abs(args[0] || 0);
    if (fn === 'min') return args.length ? Math.min.apply(null, args) : 0;
    if (fn === 'max') return args.length ? Math.max.apply(null, args) : 0;
    throw new Error('Неизвестная функция: ' + name);
  }

  function evaluateFormula(formulaStr, lookupFn) {
    var src = String(formulaStr || '').trim();
    if (!src) throw new Error('Пустая формула');
    var tokens = tokenizeFormula(src);
    var pos = 0;

    function peek() {
      return pos < tokens.length ? tokens[pos] : null;
    }

    function consume() {
      return tokens[pos++];
    }

    function parseExpr() {
      var left = parseTerm();
      while (peek() && peek().type === 'punct' && (peek().value === '+' || peek().value === '-')) {
        var op = consume().value;
        var right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      var left = parseUnary();
      while (peek() && peek().type === 'punct' && (peek().value === '*' || peek().value === '/')) {
        var op = consume().value;
        var right = parseUnary();
        if (op === '/') {
          left = right === 0 ? 0 : left / right;
        } else {
          left = left * right;
        }
      }
      return left;
    }

    function parseUnary() {
      var tk = peek();
      if (tk && tk.type === 'punct' && tk.value === '-') {
        consume();
        return -parseUnary();
      }
      if (tk && tk.type === 'punct' && tk.value === '+') {
        consume();
        return parseUnary();
      }
      return parsePrimary();
    }

    function parsePrimary() {
      var tk = peek();
      if (!tk) throw new Error('Неожиданный конец формулы');
      if (tk.type === 'number') {
        consume();
        return tk.value;
      }
      if (tk.type === 'punct' && tk.value === '(') {
        consume();
        var inner = parseExpr();
        var close = peek();
        if (!close || close.type !== 'punct' || close.value !== ')') {
          throw new Error('Отсутствует закрывающая скобка');
        }
        consume();
        return inner;
      }
      if (tk.type === 'ident') {
        consume();
        var next = peek();
        if (next && next.type === 'punct' && next.value === '(') {
          consume();
          var args = [];
          if (!(peek() && peek().type === 'punct' && peek().value === ')')) {
            while (true) {
              args.push(parseExpr());
              if (peek() && peek().type === 'punct' && peek().value === ',') {
                consume();
              } else {
                break;
              }
            }
          }
          var closeFn = peek();
          if (!closeFn || closeFn.type !== 'punct' || closeFn.value !== ')') {
            throw new Error('Отсутствует скобка после аргументов ' + tk.value);
          }
          consume();
          return callSafeFunc(tk.value, args);
        }
        var dotIdx = tk.value.indexOf('.');
        if (dotIdx === -1) throw new Error('Неизвестный идентификатор: ' + tk.value);
        var oKey = tk.value.slice(0, dotIdx);
        var fKey = tk.value.slice(dotIdx + 1);
        var resolved = lookupFn ? lookupFn(oKey, fKey) : undefined;
        if (resolved === undefined || resolved === null) {
          throw new Error('Не найдена ссылка: ' + tk.value);
        }
        var numVal = Number(resolved);
        if (!isFinite(numVal)) throw new Error('Нечисловое значение ссылки: ' + tk.value);
        return numVal;
      }
      throw new Error('Неожиданный токен: ' + String(tk.value));
    }

    var result = parseExpr();
    if (pos < tokens.length) {
      throw new Error('Лишний фрагмент формулы: ' + String(tokens[pos].value));
    }
    if (!isFinite(result)) {
      throw new Error('Результат не является числом');
    }
    return Math.round(result * 10000) / 10000;
  }

  function buildFieldIndex(reg) {
    var objByKey = {};
    var fieldMap = {};
    var objects = (reg && Array.isArray(reg.objects)) ? reg.objects : [];
    for (var i = 0; i < objects.length; i++) {
      var o = objects[i];
      if (!o || !o.key) continue;
      objByKey[o.key] = o;
      var fields = Array.isArray(o.fields) ? o.fields : [];
      for (var j = 0; j < fields.length; j++) {
        var f = fields[j];
        if (!f || !f.key) continue;
        fieldMap[o.key + '.' + f.key] = { obj: o, field: f };
      }
    }
    return { objByKey: objByKey, fieldMap: fieldMap };
  }

  function recomputeFormulas(reg) {
    var changes = [];
    if (!reg || !Array.isArray(reg.objects)) return changes;
    var idx = buildFieldIndex(reg);
    var fieldMap = idx.fieldMap;

    // Collect formula nodes
    var formulaNodes = [];
    var formulaSet = {};
    var keys = Object.keys(fieldMap);
    for (var i = 0; i < keys.length; i++) {
      var fq = keys[i];
      var entry = fieldMap[fq];
      if (entry.field.type === 'formula' && entry.field.formula) {
        formulaNodes.push(fq);
        formulaSet[fq] = true;
      } else {
        delete entry.field._formulaError;
      }
    }

    // Build dependency map (fq -> list of formula deps it relies on)
    var depsOf = {};
    var dependentsOf = {};
    var indegree = {};
    for (var j = 0; j < formulaNodes.length; j++) {
      var node = formulaNodes[j];
      indegree[node] = 0;
      depsOf[node] = [];
      dependentsOf[node] = dependentsOf[node] || [];
    }

    for (var k = 0; k < formulaNodes.length; k++) {
      var cur = formulaNodes[k];
      var fEntry = fieldMap[cur];
      var refs = extractFormulaRefs(fEntry.field.formula);
      for (var r = 0; r < refs.length; r++) {
        var refFq = refs[r].objectKey + '.' + refs[r].fieldKey;
        if (formulaSet[refFq]) {
          depsOf[cur].push(refFq);
          dependentsOf[refFq] = dependentsOf[refFq] || [];
          dependentsOf[refFq].push(cur);
          indegree[cur] += 1;
        }
      }
    }

    // Kahn's topological sort
    var queue = [];
    for (var q = 0; q < formulaNodes.length; q++) {
      if (indegree[formulaNodes[q]] === 0) queue.push(formulaNodes[q]);
    }
    var order = [];
    var visited = {};
    while (queue.length) {
      var u = queue.shift();
      visited[u] = true;
      order.push(u);
      var outs = dependentsOf[u] || [];
      for (var oi = 0; oi < outs.length; oi++) {
        var v = outs[oi];
        indegree[v] -= 1;
        if (indegree[v] === 0) queue.push(v);
      }
    }

    // Mark cycle participants cleanly
    for (var ci = 0; ci < formulaNodes.length; ci++) {
      var fn = formulaNodes[ci];
      if (!visited[fn]) {
        fieldMap[fn].field._formulaError = 'Циклическая зависимость';
      }
    }

    // Evaluate in topological order
    var lookup = function (oKey, fKey) {
      var rec = fieldMap[oKey + '.' + fKey];
      return rec ? rec.field.value : undefined;
    };

    for (var ev = 0; ev < order.length; ev++) {
      var fqKey = order[ev];
      var target = fieldMap[fqKey];
      var before = target.field.value;
      try {
        var hasCyclicDep = (depsOf[fqKey] || []).some(function (d) {
          return fieldMap[d] && fieldMap[d].field._formulaError === 'Циклическая зависимость';
        });
        if (hasCyclicDep) {
          target.field._formulaError = 'Циклическая зависимость';
          continue;
        }
        var nextVal = evaluateFormula(target.field.formula, lookup);
        delete target.field._formulaError;
        target.field.value = nextVal;
        if (before !== nextVal && !(typeof before === 'number' && Math.abs(before - nextVal) < 1e-9)) {
          changes.push({
            objectId: target.obj.id,
            objectKey: target.obj.key,
            objectName: target.obj.name,
            fieldKey: target.field.key,
            fieldLabel: target.field.label || target.field.key,
            formula: target.field.formula,
            unit: target.field.unit || '',
            before: before,
            after: nextVal
          });
        }
      } catch (err) {
        target.field._formulaError = err && err.message ? err.message : 'Ошибка формулы';
      }
    }

    return changes;
  }

  // =========================================================================
  // 4. Schema Initialization & Registry Access
  // =========================================================================

  function ensureRegistry(srv) {
    if (!srv) {
      return { version: 1, objects: [], relations: [], reviewQueue: [], changeSets: [] };
    }
    ensureStarterKbArticle(srv);
    var needsSeed = !srv.ssotRegistry || typeof srv.ssotRegistry !== 'object' || !Array.isArray(srv.ssotRegistry.objects);
    if (needsSeed) {
      var starterObjs = buildStarterObjects(srv.id);
      srv.ssotRegistry = {
        version: 1,
        objects: starterObjs,
        relations: buildStarterRelations(srv),
        reviewQueue: [],
        changeSets: [],
        syncedYamlByFile: {}
      };
      recomputeFormulas(srv.ssotRegistry);
      // Seed initial synced YAML baseline so files start cleanly as "Актуально"
      var initFiles = collectConfigFilePaths(srv.ssotRegistry);
      for (var fi = 0; fi < initFiles.length; fi++) {
        srv.ssotRegistry.syncedYamlByFile[initFiles[fi]] = generateYamlForFile(srv.ssotRegistry, initFiles[fi]);
      }
      return srv.ssotRegistry;
    }

    var reg = srv.ssotRegistry;
    if (!reg.version) reg.version = 1;
    if (!Array.isArray(reg.objects)) reg.objects = [];
    if (!Array.isArray(reg.relations)) reg.relations = [];
    if (!Array.isArray(reg.reviewQueue)) reg.reviewQueue = [];
    if (!Array.isArray(reg.changeSets)) reg.changeSets = [];
    if (!reg.syncedYamlByFile || typeof reg.syncedYamlByFile !== 'object') reg.syncedYamlByFile = {};

    for (var i = 0; i < reg.objects.length; i++) {
      var o = reg.objects[i];
      if (!o.id) o.id = uid('obj');
      if (!o.key) o.key = sanitizeKey(o.name, 'obj_' + i);
      if (!o.category) o.category = 'item';
      if (!o.status) o.status = 'active';
      if (typeof o.version !== 'number') o.version = 1;
      if (!Array.isArray(o.tags)) o.tags = [];
      if (!Array.isArray(o.fields)) o.fields = [];
      if (typeof o.description !== 'string') o.description = '';
    }
    return reg;
  }

  function findObjectByIdOrKey(reg, idOrKey) {
    if (!reg || !idOrKey) return null;
    var objects = reg.objects || [];
    for (var i = 0; i < objects.length; i++) {
      if (objects[i].id === idOrKey || objects[i].key === idOrKey) return objects[i];
    }
    return null;
  }

  // =========================================================================
  // 5. Token Resolution & Knowledge Base Scanner
  // =========================================================================

  function resolveToken(srv, objectKey, fieldKey) {
    var reg = ensureRegistry(srv);
    var obj = null;
    for (var i = 0; i < reg.objects.length; i++) {
      if (reg.objects[i].key === objectKey) {
        obj = reg.objects[i];
        break;
      }
    }
    if (!obj) {
      return { found: false, objectKey: objectKey, fieldKey: fieldKey, raw: '{{' + objectKey + '.' + fieldKey + '}}' };
    }
    var field = null;
    var fields = obj.fields || [];
    for (var j = 0; j < fields.length; j++) {
      if (fields[j].key === fieldKey) {
        field = fields[j];
        break;
      }
    }
    if (!field) {
      return { found: false, object: obj, objectKey: objectKey, fieldKey: fieldKey, raw: '{{' + objectKey + '.' + fieldKey + '}}' };
    }
    return {
      found: true,
      object: obj,
      field: field,
      objectKey: obj.key,
      fieldKey: field.key,
      value: field.value,
      unit: field.unit || '',
      formatted: formatFieldValue(field),
      isFormula: field.type === 'formula',
      formula: field.formula || '',
      formulaError: field._formulaError || null,
      version: obj.version || 1
    };
  }

  function resolveTokensInText(srv, text) {
    if (!text) return '';
    return String(text).replace(TOKEN_REGEX, function (match, oKey, fKey) {
      var res = resolveToken(srv, oKey, fKey);
      return res.found ? res.formatted : match;
    });
  }

  function listAllVariables(srv) {
    var reg = ensureRegistry(srv);
    var out = [];
    for (var i = 0; i < reg.objects.length; i++) {
      var o = reg.objects[i];
      var fields = o.fields || [];
      for (var j = 0; j < fields.length; j++) {
        var f = fields[j];
        out.push({
          token: '{{' + o.key + '.' + f.key + '}}',
          objectId: o.id,
          objectKey: o.key,
          objectName: o.name,
          category: o.category,
          fieldKey: f.key,
          fieldLabel: f.label || f.key,
          type: f.type || 'string',
          value: f.value,
          unit: f.unit || '',
          formatted: formatFieldValue(f),
          isFormula: f.type === 'formula',
          formula: f.formula || ''
        });
      }
    }
    return out;
  }

  function collectStringsFromArticle(art) {
    var chunks = [];
    if (!art) return chunks;
    if (art.summary) chunks.push(String(art.summary));
    if (art.subtitle) chunks.push(String(art.subtitle));
    var blocks = Array.isArray(art.blocks) ? art.blocks : [];
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      if (!b) continue;
      if (b.title) chunks.push(String(b.title));
      if (b.text) chunks.push(String(b.text));
      if (b.body) chunks.push(String(b.body));
      if (b.code) chunks.push(String(b.code));
      if (b.type === 'recipes') {
        var tbl = (b.bindLiveRecipeTable && art.recipeTable) ? art.recipeTable : b;
        var rows = Array.isArray(tbl.rows) ? tbl.rows : [];
        for (var ri = 0; ri < rows.length; ri++) {
          var cells = rows[ri] && rows[ri].cells;
          if (Array.isArray(cells)) {
            for (var ci = 0; ci < cells.length; ci++) chunks.push(String(cells[ci] || ''));
          }
        }
      } else if (b.type === 'table' && Array.isArray(b.rows)) {
        for (var tr = 0; tr < b.rows.length; tr++) {
          if (Array.isArray(b.rows[tr])) {
            for (var tc = 0; tc < b.rows[tr].length; tc++) chunks.push(String(b.rows[tr][tc] || ''));
          }
        }
      } else if (b.type === 'cards_grid' && Array.isArray(b.items)) {
        for (var gi = 0; gi < b.items.length; gi++) {
          var it = b.items[gi] || {};
          chunks.push(String(it.name || ''), String(it.badge || ''), String(it.sub || ''), String(it.desc || ''));
        }
      } else if (b.type === 'timeline' && Array.isArray(b.items)) {
        for (var ti = 0; ti < b.items.length; ti++) {
          var tl = b.items[ti] || {};
          chunks.push(String(tl.day || ''), String(tl.text || ''));
        }
      } else if (b.type === 'pain_points' && Array.isArray(b.items)) {
        for (var pi = 0; pi < b.items.length; pi++) {
          var pp = b.items[pi] || {};
          chunks.push(String(pp.title || ''), String(pp.status || ''), String(pp.context || ''));
        }
      } else if (b.type === 'checklist' && Array.isArray(b.items)) {
        for (var ki = 0; ki < b.items.length; ki++) {
          chunks.push(String((b.items[ki] && b.items[ki].text) || ''));
        }
      } else if (b.type === 'event_meta' && b.data) {
        chunks.push(String(b.data.dates || ''), String(b.data.playersCount || ''), String(b.data.goal || ''), String(b.data.outcome || ''));
      }
    }
    return chunks;
  }

  function scanKbReferences(srv) {
    var byObjectKey = {};
    var byFieldKey = {};
    var byArticleId = {};
    var articles = (srv && srv.knowledgeBase && Array.isArray(srv.knowledgeBase.articles))
      ? srv.knowledgeBase.articles
      : [];

    for (var i = 0; i < articles.length; i++) {
      var art = articles[i];
      if (!art || !art.id) continue;
      var texts = collectStringsFromArticle(art);
      var artTokensMap = {};
      var objTokensInArt = {};

      for (var t = 0; t < texts.length; t++) {
        var str = texts[t];
        TOKEN_REGEX.lastIndex = 0;
        var m;
        while ((m = TOKEN_REGEX.exec(str)) !== null) {
          var oKey = m[1];
          var fKey = m[2];
          var fq = oKey + '.' + fKey;
          artTokensMap[fq] = (artTokensMap[fq] || 0) + 1;

          if (!objTokensInArt[oKey]) objTokensInArt[oKey] = {};
          objTokensInArt[oKey][fq] = (objTokensInArt[oKey][fq] || 0) + 1;
        }
      }

      var artTokens = Object.keys(artTokensMap).map(function (fq) {
        var dot = fq.indexOf('.');
        return {
          token: '{{' + fq + '}}',
          objectKey: fq.slice(0, dot),
          fieldKey: fq.slice(dot + 1),
          count: artTokensMap[fq]
        };
      });
      byArticleId[art.id] = artTokens;

      var artObjKeys = Object.keys(objTokensInArt);
      for (var oi = 0; oi < artObjKeys.length; oi++) {
        var ok = artObjKeys[oi];
        var fMap = objTokensInArt[ok];
        var fList = Object.keys(fMap);
        var totalCnt = 0;
        for (var fi = 0; fi < fList.length; fi++) {
          totalCnt += fMap[fList[fi]];
          byFieldKey[fList[fi]] = byFieldKey[fList[fi]] || [];
          byFieldKey[fList[fi]].push({
            articleId: art.id,
            articleTitle: art.title || art.id,
            tokens: [fList[fi]],
            count: fMap[fList[fi]]
          });
        }
        byObjectKey[ok] = byObjectKey[ok] || [];
        byObjectKey[ok].push({
          articleId: art.id,
          articleTitle: art.title || art.id,
          tokens: fList,
          count: totalCnt
        });
      }
    }

    return {
      byObjectKey: byObjectKey,
      byFieldKey: byFieldKey,
      byArticleId: byArticleId
    };
  }

  // =========================================================================
  // 6. YAML Generator & Line Diff
  // =========================================================================

  function setNestedPath(root, dotPath, value) {
    var parts = String(dotPath || '').split('.').filter(Boolean);
    if (!parts.length) return;
    var cur = root;
    for (var i = 0; i < parts.length - 1; i++) {
      var p = parts[i];
      if (!cur[p] || typeof cur[p] !== 'object' || Array.isArray(cur[p])) {
        cur[p] = {};
      }
      cur = cur[p];
    }
    cur[parts[parts.length - 1]] = value;
  }

  function yamlScalar(v) {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'number') return formatNumberDisplay(v);
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    var s = String(v);
    if (/^[a-zA-Z0-9_.\-]+$/.test(s) && s !== 'true' && s !== 'false' && s !== 'null') {
      return s;
    }
    return '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';
  }

  function serializeYaml(obj, indent) {
    var pad = '';
    for (var p = 0; p < indent; p++) pad += '  ';
    var lines = [];
    var keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var val = obj[k];
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        lines.push(pad + k + ':');
        lines = lines.concat(serializeYaml(val, indent + 1));
      } else {
        lines.push(pad + k + ': ' + yamlScalar(val));
      }
    }
    return lines;
  }

  function collectConfigFilePaths(reg) {
    var seen = {};
    var out = [];
    var objs = (reg && Array.isArray(reg.objects)) ? reg.objects : [];
    for (var i = 0; i < objs.length; i++) {
      var f = objs[i].configTarget && objs[i].configTarget.file;
      if (f && !seen[f]) {
        seen[f] = true;
        out.push(f);
      }
    }
    return out;
  }

  function generateYamlForFile(reg, filePath) {
    var tree = {};
    var objs = (reg && Array.isArray(reg.objects)) ? reg.objects : [];
    for (var i = 0; i < objs.length; i++) {
      var o = objs[i];
      if (!o.configTarget || o.configTarget.file !== filePath) continue;
      var section = o.configTarget.section || o.key;
      var fields = Array.isArray(o.fields) ? o.fields : [];
      for (var j = 0; j < fields.length; j++) {
        var f = fields[j];
        var yKey = f.yamlKey || f.key;
        setNestedPath(tree, section + '.' + yKey, f.value);
      }
    }
    var body = serializeYaml(tree, 0).join('\n');
    return '# Generated by Hub Laconio SSOT Registry\n# Target: ' + filePath + '\n\n' + body + '\n';
  }

  function computeSimpleDiff(beforeStr, afterStr) {
    var a = String(beforeStr || '').split(/\r?\n/);
    var b = String(afterStr || '').split(/\r?\n/);
    var m = a.length;
    var n = b.length;

    // Lightweight LCS diff capped safely for large configs
    if (m * n > 250000) {
      var fallback = [];
      var maxL = Math.max(m, n);
      for (var fi = 0; fi < maxL; fi++) {
        if (a[fi] === b[fi]) {
          fallback.push({ type: 'same', text: a[fi] });
        } else {
          if (fi < m) fallback.push({ type: 'del', text: a[fi] });
          if (fi < n) fallback.push({ type: 'add', text: b[fi] });
        }
      }
      return fallback;
    }

    var dp = [];
    for (var i = 0; i <= m; i++) {
      dp[i] = new Array(n + 1);
      for (var j = 0; j <= n; j++) dp[i][j] = 0;
    }
    for (var r = m - 1; r >= 0; r--) {
      for (var c = n - 1; c >= 0; c--) {
        if (a[r] === b[c]) dp[r][c] = dp[r + 1][c + 1] + 1;
        else dp[r][c] = dp[r + 1][c] >= dp[r][c + 1] ? dp[r + 1][c] : dp[r][c + 1];
      }
    }
    var out = [];
    var x = 0;
    var y = 0;
    while (x < m && y < n) {
      if (a[x] === b[y]) {
        out.push({ type: 'same', text: a[x] });
        x++;
        y++;
      } else if (dp[x + 1][y] >= dp[x][y + 1]) {
        out.push({ type: 'del', text: a[x] });
        x++;
      } else {
        out.push({ type: 'add', text: b[y] });
        y++;
      }
    }
    while (x < m) { out.push({ type: 'del', text: a[x++] }); }
    while (y < n) { out.push({ type: 'add', text: b[y++] }); }
    return out;
  }

  function listConfigFiles(srv) {
    var reg = ensureRegistry(srv);
    var paths = collectConfigFilePaths(reg);
    var syncedMap = reg.syncedYamlByFile || {};
    return paths.map(function (fp) {
      var currentYaml = generateYamlForFile(reg, fp);
      var syncedYaml = syncedMap[fp] != null ? syncedMap[fp] : '';
      var isDirty = currentYaml !== syncedYaml;
      var objs = reg.objects.filter(function (o) {
        return o.configTarget && o.configTarget.file === fp;
      });
      return {
        filePath: fp,
        currentYaml: currentYaml,
        syncedYaml: syncedYaml,
        isDirty: isDirty,
        diff: isDirty ? computeSimpleDiff(syncedYaml, currentYaml) : [],
        objects: objs.map(function (o) { return { id: o.id, key: o.key, name: o.name, version: o.version }; })
      };
    });
  }

  function markConfigSynced(srv, filePath) {
    var reg = ensureRegistry(srv);
    reg.syncedYamlByFile = reg.syncedYamlByFile || {};
    var yaml = generateYamlForFile(reg, filePath);
    reg.syncedYamlByFile[filePath] = yaml;
    return { ok: true, filePath: filePath, yaml: yaml };
  }

  // =========================================================================
  // 7. Dependency Inspection (3 Tiers)
  // =========================================================================

  function getObjectDependencies(srv, objectId) {
    var reg = ensureRegistry(srv);
    var obj = findObjectByIdOrKey(reg, objectId);
    if (!obj) {
      return { directKb: [], directRels: [], formulaDependents: [], formulaUpstream: [], semanticRels: [], semanticIncoming: [] };
    }
    var scan = scanKbReferences(srv);
    var directKb = (scan.byObjectKey[obj.key] || []).slice();

    // Formula downstream (other fields using obj.key.*) & upstream (fields obj.* uses)
    var formulaDependents = [];
    var formulaUpstream = [];
    var objPrefix = obj.key + '.';
    var myFormulaFields = {};
    (obj.fields || []).forEach(function (f) {
      if (f.type === 'formula' && f.formula) {
        myFormulaFields[f.key] = f;
        var refs = extractFormulaRefs(f.formula);
        refs.forEach(function (rf) {
          if (rf.objectKey !== obj.key) {
            var upObj = findObjectByIdOrKey(reg, rf.objectKey);
            formulaUpstream.push({
              myFieldKey: f.key,
              myFieldLabel: f.label || f.key,
              objectId: upObj ? upObj.id : null,
              objectKey: rf.objectKey,
              objectName: upObj ? upObj.name : rf.objectKey,
              fieldKey: rf.fieldKey
            });
          }
        });
      }
    });

    reg.objects.forEach(function (other) {
      (other.fields || []).forEach(function (f) {
        if (f.type !== 'formula' || !f.formula) return;
        var refs = extractFormulaRefs(f.formula);
        var usesMe = refs.filter(function (rf) { return rf.objectKey === obj.key; });
        if (usesMe.length) {
          formulaDependents.push({
            objectId: other.id,
            objectKey: other.key,
            objectName: other.name,
            fieldKey: f.key,
            fieldLabel: f.label || f.key,
            formula: f.formula,
            value: f.value,
            formatted: formatFieldValue(f),
            isSelf: other.id === obj.id,
            sourceFields: usesMe.map(function (u) { return u.fieldKey; })
          });
        }
      });
    });

    var kbArticles = (srv.knowledgeBase && Array.isArray(srv.knowledgeBase.articles)) ? srv.knowledgeBase.articles : [];
    var devTasks = Array.isArray(srv.devTasks) ? srv.devTasks : [];

    var resolveTargetLabel = function (rel) {
      if (rel.targetType === 'kb') {
        var art = kbArticles.find(function (a) { return a && a.id === rel.targetId; });
        return art ? art.title : rel.targetId;
      }
      if (rel.targetType === 'task') {
        var t = devTasks.find(function (x) { return x && x.id === rel.targetId; });
        return t ? ((t.code ? t.code + ': ' : '') + t.title) : rel.targetId;
      }
      var targetObj = findObjectByIdOrKey(reg, rel.targetId);
      return targetObj ? targetObj.name : rel.targetId;
    };

    var directRels = [];
    var semanticRels = [];
    var semanticIncoming = [];
    (reg.relations || []).forEach(function (rel) {
      if (rel.sourceId === obj.id) {
        var enriched = Object.assign({}, rel, { targetLabel: resolveTargetLabel(rel) });
        if (rel.kind === 'direct') directRels.push(enriched);
        else semanticRels.push(enriched);
      } else if (rel.targetType === 'object' && rel.targetId === obj.id) {
        var srcObj = findObjectByIdOrKey(reg, rel.sourceId);
        semanticIncoming.push(Object.assign({}, rel, {
          sourceLabel: srcObj ? srcObj.name : rel.sourceId,
          sourceKey: srcObj ? srcObj.key : rel.sourceId
        }));
      }
    });

    // Keep unused prefix variable clean for clarity
    void objPrefix;

    return {
      directKb: directKb,
      directRels: directRels,
      formulaDependents: formulaDependents,
      formulaUpstream: formulaUpstream,
      semanticRels: semanticRels,
      semanticIncoming: semanticIncoming
    };
  }

  // =========================================================================
  // 8. 3-Tier Transactional Mutation & 1-Click Rollback
  // =========================================================================

  function captureObjectsSnapshot(reg) {
    return deepClone((reg.objects || []).map(function (o) {
      return {
        id: o.id,
        name: o.name,
        status: o.status,
        description: o.description,
        tags: o.tags,
        version: o.version,
        updatedAt: o.updatedAt,
        updatedBy: o.updatedBy,
        configTarget: o.configTarget,
        fields: o.fields
      };
    }));
  }

  function restoreObjectsSnapshot(reg, snapshot) {
    if (!Array.isArray(snapshot)) return 0;
    var snapMap = {};
    for (var i = 0; i < snapshot.length; i++) {
      if (snapshot[i] && snapshot[i].id) snapMap[snapshot[i].id] = snapshot[i];
    }
    var restored = 0;
    for (var j = 0; j < reg.objects.length; j++) {
      var o = reg.objects[j];
      var s = snapMap[o.id];
      if (!s) continue;
      o.name = s.name;
      o.status = s.status;
      o.description = s.description;
      o.tags = deepClone(s.tags || []);
      o.version = s.version;
      o.updatedAt = s.updatedAt;
      o.updatedBy = s.updatedBy;
      o.configTarget = deepClone(s.configTarget);
      o.fields = deepClone(s.fields || []);
      restored++;
    }
    return restored;
  }

  function collectSemanticImpacts(srv, reg, changedObjectIds, maxDepth) {
    var depthLimit = Math.max(1, Math.min(3, maxDepth || 3));
    var kbArticles = (srv.knowledgeBase && Array.isArray(srv.knowledgeBase.articles)) ? srv.knowledgeBase.articles : [];
    var devTasks = Array.isArray(srv.devTasks) ? srv.devTasks : [];

    var queue = [];
    var visitedObj = {};
    changedObjectIds.forEach(function (oid) {
      if (!visitedObj[oid]) {
        visitedObj[oid] = true;
        queue.push({ objectId: oid, depth: 0 });
      }
    });

    var seenTargets = {};
    var impacts = [];

    while (queue.length) {
      var item = queue.shift();
      if (item.depth >= depthLimit) continue;
      for (var i = 0; i < reg.relations.length; i++) {
        var rel = reg.relations[i];
        if (!rel || rel.kind === 'direct') continue;
        if (rel.sourceId !== item.objectId) continue;

        if (rel.targetType === 'kb' || rel.targetType === 'task') {
          var tKey = rel.targetType + ':' + rel.targetId;
          if (!seenTargets[tKey]) {
            seenTargets[tKey] = true;
            var title = rel.targetId;
            if (rel.targetType === 'kb') {
              var art = kbArticles.find(function (a) { return a && a.id === rel.targetId; });
              title = art ? art.title : rel.targetId;
            } else {
              var tk = devTasks.find(function (x) { return x && x.id === rel.targetId; });
              title = tk ? ((tk.code ? tk.code + ': ' : '') + tk.title) : rel.targetId;
            }
            impacts.push({
              targetType: rel.targetType,
              targetId: rel.targetId,
              targetTitle: title,
              relationLabel: rel.label || 'Смысловая связь',
              viaObjectId: rel.sourceId,
              depth: item.depth + 1
            });
          }
        } else if (rel.targetType === 'object') {
          var nextObj = findObjectByIdOrKey(reg, rel.targetId);
          if (nextObj && !visitedObj[nextObj.id]) {
            visitedObj[nextObj.id] = true;
            var oKey = 'object:' + nextObj.id;
            if (!seenTargets[oKey]) {
              seenTargets[oKey] = true;
              impacts.push({
                targetType: 'object',
                targetId: nextObj.id,
                targetTitle: nextObj.name,
                relationLabel: rel.label || 'Связанный объект',
                viaObjectId: rel.sourceId,
                depth: item.depth + 1
              });
            }
            queue.push({ objectId: nextObj.id, depth: item.depth + 1 });
          }
        }
      }
    }

    return impacts;
  }

  function applyMutation(srv, opts) {
    var reg = ensureRegistry(srv);
    var options = opts || {};
    var obj = findObjectByIdOrKey(reg, options.objectId || options.objectKey);
    if (!obj) {
      return { ok: false, error: 'Объект SSOT не найден: ' + String(options.objectId || options.objectKey || '') };
    }

    var snapshotBefore = captureObjectsSnapshot(reg);
    var yamlBeforeByFile = {};
    collectConfigFilePaths(reg).forEach(function (fp) {
      yamlBeforeByFile[fp] = generateYamlForFile(reg, fp);
    });

    var directChanges = [];
    var fieldUpdates = options.fieldUpdates || {};
    var formulaUpdates = options.formulaUpdates || {};
    var metaUpdates = options.metaUpdates || {};

    // Apply meta updates
    if (metaUpdates.name != null && String(metaUpdates.name).trim() && String(metaUpdates.name).trim() !== obj.name) {
      directChanges.push({
        objectId: obj.id,
        objectKey: obj.key,
        fieldKey: '_name',
        fieldLabel: 'Название',
        before: obj.name,
        after: String(metaUpdates.name).trim()
      });
      obj.name = String(metaUpdates.name).trim();
    }
    if (metaUpdates.status != null && metaUpdates.status !== obj.status) {
      directChanges.push({
        objectId: obj.id,
        objectKey: obj.key,
        fieldKey: '_status',
        fieldLabel: 'Статус',
        before: obj.status,
        after: metaUpdates.status
      });
      obj.status = metaUpdates.status;
    }
    if (metaUpdates.description != null && String(metaUpdates.description) !== obj.description) {
      directChanges.push({
        objectId: obj.id,
        objectKey: obj.key,
        fieldKey: '_description',
        fieldLabel: 'Описание',
        before: obj.description,
        after: String(metaUpdates.description)
      });
      obj.description = String(metaUpdates.description);
    }

    // Apply formula edits first
    Object.keys(formulaUpdates).forEach(function (fKey) {
      var fld = (obj.fields || []).find(function (f) { return f.key === fKey; });
      if (!fld || fld.type !== 'formula') return;
      var nextF = String(formulaUpdates[fKey] || '').trim();
      if (nextF !== fld.formula) {
        directChanges.push({
          objectId: obj.id,
          objectKey: obj.key,
          fieldKey: fKey,
          fieldLabel: (fld.label || fKey) + ' (формула)',
          before: fld.formula,
          after: nextF
        });
        fld.formula = nextF;
      }
    });

    // Apply direct value edits
    Object.keys(fieldUpdates).forEach(function (fKey) {
      var fld = (obj.fields || []).find(function (f) { return f.key === fKey; });
      if (!fld) return;
      if (fld.type === 'formula') return; // formulas are computed
      var nextVal = coerceFieldValue(fld, fieldUpdates[fKey]);
      var prevVal = fld.value;
      var changed = (typeof prevVal === 'number' && typeof nextVal === 'number')
        ? Math.abs(prevVal - nextVal) > 1e-9
        : String(prevVal) !== String(nextVal);
      if (changed) {
        directChanges.push({
          objectId: obj.id,
          objectKey: obj.key,
          fieldKey: fKey,
          fieldLabel: fld.label || fKey,
          unit: fld.unit || '',
          before: prevVal,
          after: nextVal
        });
        fld.value = nextVal;
      }
    });

    if (!directChanges.length) {
      return {
        ok: true,
        dryRun: Boolean(options.dryRun),
        noChanges: true,
        preview: {
          directChanges: [],
          computedUpdates: [],
          kbDirectRefsUpdated: [],
          semanticImpacts: [],
          yamlDiffs: []
        }
      };
    }

    // Tier 2: Recompute formulas recursively
    var computedUpdates = recomputeFormulas(reg);

    // Collect touched object IDs/keys
    var changedObjIdSet = {};
    var changedObjKeySet = {};
    changedObjIdSet[obj.id] = true;
    changedObjKeySet[obj.key] = true;
    computedUpdates.forEach(function (cu) {
      changedObjIdSet[cu.objectId] = true;
      changedObjKeySet[cu.objectKey] = true;
    });

    // Tier 1: Direct KB {{token}} references that automatically display updated values
    var kbScan = scanKbReferences(srv);
    var kbDirectSeen = {};
    var kbDirectRefsUpdated = [];
    Object.keys(changedObjKeySet).forEach(function (oKey) {
      var hits = kbScan.byObjectKey[oKey] || [];
      hits.forEach(function (h) {
        if (!kbDirectSeen[h.articleId]) {
          kbDirectSeen[h.articleId] = {
            articleId: h.articleId,
            articleTitle: h.articleTitle,
            tokens: h.tokens.slice(),
            count: h.count
          };
          kbDirectRefsUpdated.push(kbDirectSeen[h.articleId]);
        } else {
          h.tokens.forEach(function (tk) {
            if (kbDirectSeen[h.articleId].tokens.indexOf(tk) === -1) {
              kbDirectSeen[h.articleId].tokens.push(tk);
            }
          });
          kbDirectSeen[h.articleId].count += h.count;
        }
      });
    });

    // Tier 3: Semantic impacts requiring human/AI review
    var semanticImpacts = collectSemanticImpacts(srv, reg, Object.keys(changedObjIdSet), 3);

    // YAML diffs for affected files
    var yamlDiffs = [];
    collectConfigFilePaths(reg).forEach(function (fp) {
      var beforeY = yamlBeforeByFile[fp] || '';
      var afterY = generateYamlForFile(reg, fp);
      if (beforeY !== afterY) {
        yamlDiffs.push({
          filePath: fp,
          before: beforeY,
          after: afterY,
          diff: computeSimpleDiff(beforeY, afterY)
        });
      }
    });

    if (options.dryRun) {
      restoreObjectsSnapshot(reg, snapshotBefore);
      recomputeFormulas(reg);
      return {
        ok: true,
        dryRun: true,
        preview: {
          directChanges: directChanges,
          computedUpdates: computedUpdates,
          kbDirectRefsUpdated: kbDirectRefsUpdated,
          semanticImpacts: semanticImpacts,
          yamlDiffs: yamlDiffs
        }
      };
    }

    // Commit changes
    var now = formatNowLabel();
    var actor = options.actor || 'Пользователь';
    var actorType = options.actorType === 'ai' ? 'ai' : 'human';
    var reason = String(options.reason || '').trim() || ('Обновление объекта ' + obj.name);
    var csId = uid('cs');

    Object.keys(changedObjIdSet).forEach(function (oid) {
      var targetO = findObjectByIdOrKey(reg, oid);
      if (targetO) {
        targetO.version = (targetO.version || 1) + 1;
        targetO.updatedAt = now;
        targetO.updatedBy = actor;
      }
    });

    // Queue semantic reviews (deduplicated per sourceObjectId + targetId while pending)
    var createdReviews = [];
    var primarySummary = directChanges.slice(0, 3).map(function (c) {
      return obj.key + '.' + c.fieldKey + ': ' + c.before + ' → ' + c.after;
    }).join(', ');

    semanticImpacts.forEach(function (imp) {
      var existing = null;
      for (var ri = 0; ri < reg.reviewQueue.length; ri++) {
        var rq = reg.reviewQueue[ri];
        if (rq && rq.status === 'pending' && rq.sourceObjectId === obj.id && rq.targetId === imp.targetId && rq.targetType === imp.targetType) {
          existing = rq;
          break;
        }
      }
      if (existing) {
        existing.changeSetId = csId;
        existing.summary = primarySummary;
        existing.reason = reason;
        existing.updatedAt = now;
        existing.changes = deepClone(directChanges.concat(computedUpdates.slice(0, 4)));
        createdReviews.push(existing);
      } else {
        var rev = {
          id: uid('rev'),
          changeSetId: csId,
          sourceObjectId: obj.id,
          sourceObjectKey: obj.key,
          sourceObjectName: obj.name,
          targetType: imp.targetType,
          targetId: imp.targetId,
          targetTitle: imp.targetTitle,
          relationLabel: imp.relationLabel,
          summary: primarySummary,
          reason: reason,
          changes: deepClone(directChanges.concat(computedUpdates.slice(0, 4))),
          status: 'pending',
          createdAt: now,
          createdBy: actor,
          actorType: actorType
        };
        reg.reviewQueue.unshift(rev);
        createdReviews.push(rev);
      }
    });
    if (reg.reviewQueue.length > MAX_REVIEWS) reg.reviewQueue.length = MAX_REVIEWS;

    // Append compact auto-sync history to directly referenced KB articles
    var kbArticles = (srv.knowledgeBase && Array.isArray(srv.knowledgeBase.articles)) ? srv.knowledgeBase.articles : [];
    kbDirectRefsUpdated.forEach(function (kbRef) {
      var art = kbArticles.find(function (a) { return a && a.id === kbRef.articleId; });
      if (!art) return;
      art.updatedAt = now;
      art.updatedBy = actorType === 'ai' ? 'Antigravity AI (SSOT)' : 'SSOT Registry';
      if (!Array.isArray(art.autoUpdateHistory)) art.autoUpdateHistory = [];
      art.autoUpdateHistory.unshift({
        commit: csId.slice(-7),
        agentModel: actorType === 'ai' ? 'Antigravity AI' : 'SSOT',
        summary: 'Авто-обновление ссылок ' + kbRef.tokens.join(', ') + ' (' + primarySummary + ')',
        date: now,
        _isNew: true
      });
      if (art.autoUpdateHistory.length > 25) art.autoUpdateHistory.length = 25;
    });

    // Save ChangeSet
    var changeSet = {
      id: csId,
      timestamp: now,
      isoTime: formatIsoNow(),
      actor: actor,
      actorType: actorType,
      reason: reason,
      objectId: obj.id,
      objectKey: obj.key,
      objectName: obj.name,
      directChanges: deepClone(directChanges),
      computedUpdates: deepClone(computedUpdates),
      kbDirectRefsUpdated: deepClone(kbDirectRefsUpdated),
      semanticReviewIds: createdReviews.map(function (r) { return r.id; }),
      semanticTargets: semanticImpacts.map(function (s) { return s.targetTitle; }),
      yamlDiffs: deepClone(yamlDiffs.map(function (d) { return { filePath: d.filePath, diff: d.diff }; })),
      snapshotBefore: snapshotBefore,
      rolledBack: false
    };
    reg.changeSets.unshift(changeSet);
    if (reg.changeSets.length > MAX_CHANGESETS) reg.changeSets.length = MAX_CHANGESETS;

    // Optional Server Vault snapshot hook
    if (
      options.createVaultBackup &&
      globalScope &&
      globalScope.LaconioServerVault &&
      typeof globalScope.LaconioServerVault.createBackup === 'function'
    ) {
      try {
        globalScope.LaconioServerVault.createBackup(srv, {
          kind: 'auto',
          label: 'SSOT ' + obj.key + ': ' + reason.slice(0, 48)
        });
      } catch (_) {}
    }

    return {
      ok: true,
      dryRun: false,
      changeSet: changeSet,
      impact: {
        directChanges: directChanges,
        computedUpdates: computedUpdates,
        kbDirectRefsUpdated: kbDirectRefsUpdated,
        semanticImpacts: semanticImpacts,
        yamlDiffs: yamlDiffs,
        createdReviews: createdReviews
      }
    };
  }

  function rollbackChangeSet(srv, changeSetId, actor) {
    var reg = ensureRegistry(srv);
    var cs = (reg.changeSets || []).find(function (c) { return c && c.id === changeSetId; });
    if (!cs) {
      return { ok: false, error: 'Транзакция ChangeSet не найдена: ' + String(changeSetId || '') };
    }
    if (cs.rolledBack) {
      return { ok: false, error: 'Эта транзакция уже была откачена.' };
    }
    if (!cs.snapshotBefore) {
      return { ok: false, error: 'Снимок до изменений отсутствует.' };
    }

    var restoredObjectsCount = restoreObjectsSnapshot(reg, cs.snapshotBefore);
    recomputeFormulas(reg);

    var revSet = {};
    (cs.semanticReviewIds || []).forEach(function (rid) { revSet[rid] = true; });
    var beforeRevLen = reg.reviewQueue.length;
    reg.reviewQueue = reg.reviewQueue.filter(function (rq) {
      if (!rq) return false;
      if (rq.status === 'pending' && (rq.changeSetId === cs.id || revSet[rq.id])) {
        return false;
      }
      return true;
    });
    var clearedReviewsCount = beforeRevLen - reg.reviewQueue.length;

    cs.rolledBack = true;
    cs.rolledBackAt = formatNowLabel();
    cs.rolledBackBy = actor || 'Пользователь';

    return {
      ok: true,
      changeSetId: cs.id,
      restoredObjectsCount: restoredObjectsCount,
      clearedReviewsCount: clearedReviewsCount
    };
  }

  // =========================================================================
  // 9. Smart BFS Graph Context Builder (Token Savings + AI Policy)
  // =========================================================================

  function getArticleAiPolicySafe(art, catMap) {
    var cat = catMap ? catMap[art.categoryId] : null;
    if (
      globalScope &&
      globalScope.LaconioKnowledgeBase &&
      typeof globalScope.LaconioKnowledgeBase.getAiAccessPolicy === 'function'
    ) {
      return globalScope.LaconioKnowledgeBase.getAiAccessPolicy(art, cat);
    }
    var raw = (art && art.aiAccess) || (cat && cat.defaultAiAccess) || 'allow';
    return raw === 'deny' || raw === 'summary' ? raw : 'allow';
  }

  function extractArticleTextSafe(srv, art) {
    var txt = '';
    if (
      globalScope &&
      globalScope.LaconioKnowledgeBase &&
      typeof globalScope.LaconioKnowledgeBase.extractArticlePlainText === 'function'
    ) {
      txt = globalScope.LaconioKnowledgeBase.extractArticlePlainText(art);
    } else {
      txt = collectStringsFromArticle(art).join('\n');
    }
    return resolveTokensInText(srv, txt);
  }

  function buildSmartAiContext(srv, opts) {
    var reg = ensureRegistry(srv);
    var options = opts || {};
    var depthLimit = Math.max(1, Math.min(3, Number(options.depth) || 2));
    var maxArticles = Math.max(1, Math.min(12, Number(options.maxArticles) || 6));
    var query = String(options.query || '').trim().toLowerCase();

    var kbArticles = (srv && srv.knowledgeBase && Array.isArray(srv.knowledgeBase.articles))
      ? srv.knowledgeBase.articles
      : [];
    var kbCats = (srv && srv.knowledgeBase && Array.isArray(srv.knowledgeBase.categories))
      ? srv.knowledgeBase.categories
      : [];
    var catMap = {};
    kbCats.forEach(function (c) { if (c && c.id) catMap[c.id] = c; });
    var devTasks = (srv && Array.isArray(srv.devTasks)) ? srv.devTasks : [];
    var kbScan = scanKbReferences(srv);

    // 1. Identify seed objects
    var seedIds = [];
    var seedSet = {};
    var addSeed = function (id) {
      if (id && !seedSet[id]) {
        seedSet[id] = true;
        seedIds.push(id);
      }
    };

    if (options.objectId || options.objectKey) {
      var explicit = findObjectByIdOrKey(reg, options.objectId || options.objectKey);
      if (explicit) addSeed(explicit.id);
    }

    if (!seedIds.length && query) {
      var tokens = query.split(/[\s,.;:!?/\\()\[\]]+/).filter(function (w) { return w.length >= 2; });
      var scored = reg.objects.map(function (o) {
        var score = 0;
        var hayName = (o.name || '').toLowerCase();
        var hayKey = (o.key || '').toLowerCase();
        var hayTags = (o.tags || []).join(' ').toLowerCase();
        var hayDesc = (o.description || '').toLowerCase();
        var hayFields = (o.fields || []).map(function (f) { return (f.key + ' ' + (f.label || '')).toLowerCase(); }).join(' ');

        if (hayKey && query.indexOf(hayKey) !== -1) score += 10;
        if (hayName && query.indexOf(hayName) !== -1) score += 10;
        tokens.forEach(function (tk) {
          if (hayKey.indexOf(tk) !== -1) score += 5;
          if (hayName.indexOf(tk) !== -1) score += 5;
          if (hayTags.indexOf(tk) !== -1) score += 3;
          if (hayFields.indexOf(tk) !== -1) score += 2;
          if (hayDesc.indexOf(tk) !== -1) score += 1;
        });
        return { id: o.id, score: score };
      }).filter(function (s) { return s.score > 0; })
        .sort(function (a, b) { return b.score - a.score; });

      scored.slice(0, 3).forEach(function (s) { addSeed(s.id); });
    }

    // Fallback: pick first object if nothing matched
    if (!seedIds.length && reg.objects.length) {
      addSeed(reg.objects[0].id);
    }

    // 2. Build undirected adjacency list between objects, formula links, and KB refs
    var objAdj = {};
    var traversedEdges = [];
    var edgeSeen = {};
    var pushEdge = function (from, to, kind, label) {
      var k = from + '|' + to + '|' + kind;
      if (edgeSeen[k]) return;
      edgeSeen[k] = true;
      traversedEdges.push({ from: from, to: to, kind: kind, label: label });
    };
    var addAdj = function (a, b, kind, label) {
      objAdj[a] = objAdj[a] || [];
      objAdj[a].push({ to: b, kind: kind, label: label });
    };

    // Formula edges
    reg.objects.forEach(function (o) {
      (o.fields || []).forEach(function (f) {
        if (f.type !== 'formula' || !f.formula) return;
        extractFormulaRefs(f.formula).forEach(function (rf) {
          var dep = findObjectByIdOrKey(reg, rf.objectKey);
          if (dep && dep.id !== o.id) {
            addAdj(o.id, dep.id, 'computed', o.key + '.' + f.key + ' использует ' + dep.key + '.' + rf.fieldKey);
            addAdj(dep.id, o.id, 'computed', dep.key + '.' + rf.fieldKey + ' → ' + o.key + '.' + f.key);
          }
        });
      });
    });

    // Explicit relations between objects
    (reg.relations || []).forEach(function (rel) {
      if (rel.targetType === 'object') {
        addAdj(rel.sourceId, rel.targetId, rel.kind || 'semantic', rel.label || 'связь');
        addAdj(rel.targetId, rel.sourceId, rel.kind || 'semantic', rel.label || 'связь');
      }
    });

    // 3. BFS over object graph
    var visitedObj = {};
    var queue = [];
    seedIds.forEach(function (sid) {
      visitedObj[sid] = 0;
      queue.push({ id: sid, depth: 0 });
    });

    while (queue.length) {
      var cur = queue.shift();
      if (cur.depth >= depthLimit) continue;
      var nbrs = objAdj[cur.id] || [];
      for (var ni = 0; ni < nbrs.length; ni++) {
        var nb = nbrs[ni];
        pushEdge(cur.id, nb.to, nb.kind, nb.label);
        if (visitedObj[nb.to] === undefined) {
          visitedObj[nb.to] = cur.depth + 1;
          queue.push({ id: nb.to, depth: cur.depth + 1 });
        }
      }
    }

    var includedObjects = reg.objects.filter(function (o) { return visitedObj[o.id] !== undefined; }).map(function (o) {
      return {
        id: o.id,
        key: o.key,
        name: o.name,
        category: o.category,
        version: o.version,
        distance: visitedObj[o.id],
        configTarget: o.configTarget || null,
        fields: (o.fields || []).map(function (f) {
          var row = {
            key: f.key,
            label: f.label || f.key,
            value: f.value,
            unit: f.unit || '',
            type: f.type || 'string'
          };
          if (f.type === 'formula' && f.formula) row.formula = f.formula;
          return row;
        })
      };
    });

    var includedObjIds = {};
    includedObjects.forEach(function (o) { includedObjIds[o.id] = true; });

    // 4. Collect linked/referencing KB articles & tasks (strictly enforcing AI Policy)
    var candidateArticleIds = {};
    var candidateTaskIds = {};

    includedObjects.forEach(function (o) {
      var refs = kbScan.byObjectKey[o.key] || [];
      refs.forEach(function (r) {
        candidateArticleIds[r.articleId] = candidateArticleIds[r.articleId] || 'direct';
        pushEdge(o.id, r.articleId, 'direct', 'ссылка {{' + o.key + '.*}}');
      });
    });

    (reg.relations || []).forEach(function (rel) {
      if (!includedObjIds[rel.sourceId]) return;
      if (rel.targetType === 'kb') {
        candidateArticleIds[rel.targetId] = candidateArticleIds[rel.targetId] || (rel.kind || 'semantic');
        pushEdge(rel.sourceId, rel.targetId, rel.kind || 'semantic', rel.label || 'связь с БЗ');
      } else if (rel.targetType === 'task') {
        candidateTaskIds[rel.targetId] = true;
        pushEdge(rel.sourceId, rel.targetId, rel.kind || 'semantic', rel.label || 'связанная задача');
      }
    });

    var includedArticles = [];
    var excludedByPolicy = 0;
    var artIdList = Object.keys(candidateArticleIds);
    for (var ai = 0; ai < artIdList.length; ai++) {
      var aId = artIdList[ai];
      var art = kbArticles.find(function (x) { return x && x.id === aId; });
      if (!art) continue;
      var policy = getArticleAiPolicySafe(art, catMap);
      if (policy === 'deny') {
        excludedByPolicy++;
        continue;
      }
      if (includedArticles.length >= maxArticles) continue;
      var entry = {
        id: art.id,
        title: art.title,
        status: art.status || 'published',
        aiPolicy: policy,
        linkKind: candidateArticleIds[aId],
        summary: resolveTokensInText(srv, art.summary || '')
      };
      if (policy === 'allow') {
        var plain = extractArticleTextSafe(srv, art);
        entry.excerpt = plain.length > 1200 ? (plain.slice(0, 1200) + '…') : plain;
      }
      includedArticles.push(entry);
    }

    var includedTasks = devTasks.filter(function (t) {
      if (!t) return false;
      if (candidateTaskIds[t.id]) return true;
      if (Array.isArray(t.linkedKbIds)) {
        return t.linkedKbIds.some(function (kid) { return Boolean(candidateArticleIds[kid]); });
      }
      return false;
    }).slice(0, 8).map(function (t) {
      return {
        id: t.id,
        code: t.code || t.id,
        title: t.title,
        status: t.status,
        priority: t.priority
      };
    });

    var pendingReviews = (reg.reviewQueue || []).filter(function (r) {
      return r && r.status === 'pending' && (includedObjIds[r.sourceObjectId] || candidateArticleIds[r.targetId]);
    }).map(function (r) {
      return {
        id: r.id,
        sourceObjectKey: r.sourceObjectKey,
        targetTitle: r.targetTitle,
        summary: r.summary
      };
    });

    var smartPayload = {
      seedObjectIds: seedIds,
      depth: depthLimit,
      objects: includedObjects,
      articles: includedArticles,
      tasks: includedTasks,
      pendingReviews: pendingReviews,
      edges: traversedEdges
    };

    // Full project baseline token estimate
    var fullObjectsChars = JSON.stringify(reg.objects || []).length;
    var fullKbChars = 0;
    for (var fki = 0; fki < kbArticles.length; fki++) {
      fullKbChars += (kbArticles[fki].title || '').length + extractArticleTextSafe(srv, kbArticles[fki]).length;
    }
    var fullTasksChars = JSON.stringify(devTasks.map(function (t) {
      return { code: t.code, title: t.title, desc: t.description || '', status: t.status };
    })).length;

    var fullEstTokens = Math.max(1, estimateTokens(new Array(fullObjectsChars + fullKbChars + fullTasksChars + 1).join('a')));
    var smartEstTokens = Math.max(1, estimateTokens(smartPayload));
    var savedTokens = Math.max(0, fullEstTokens - smartEstTokens);
    var savedPercent = fullEstTokens > 0 ? Math.max(0, Math.round((savedTokens / fullEstTokens) * 100)) : 0;

    return {
      ok: true,
      context: smartPayload,
      tokenMetrics: {
        fullEstTokens: fullEstTokens,
        smartEstTokens: smartEstTokens,
        savedTokens: savedTokens,
        savedPercent: savedPercent,
        includedObjects: includedObjects.length,
        totalObjects: reg.objects.length,
        includedArticles: includedArticles.length,
        totalArticles: kbArticles.length,
        excludedByPolicy: excludedByPolicy
      }
    };
  }

  // =========================================================================
  // 10. CRUD Helpers
  // =========================================================================

  function createObject(srv, payload, actor) {
    var reg = ensureRegistry(srv);
    var p = payload || {};
    var name = String(p.name || '').trim();
    if (!name) return { ok: false, error: 'Укажите название объекта.' };
    var rawKey = sanitizeKey(p.key || name);
    var key = rawKey;
    var counter = 2;
    while (reg.objects.some(function (o) { return o.key === key; })) {
      key = rawKey + '_' + counter++;
    }

    var fields = Array.isArray(p.fields) && p.fields.length
      ? p.fields.map(function (f) {
          var fType = f.type || 'number';
          var fObj = {
            key: sanitizeKey(f.key || f.label || 'param'),
            label: String(f.label || f.key || 'Параметр').trim(),
            type: fType,
            value: fType === 'number' ? Number(f.value || 0) : (f.value != null ? f.value : ''),
            unit: String(f.unit || '').trim(),
            yamlKey: String(f.yamlKey || f.key || 'param').trim()
          };
          if (fType === 'formula') {
            fObj.formula = String(f.formula || '0');
            fObj.value = 0;
          }
          return fObj;
        })
      : [{ key: 'value', label: 'Значение', type: 'number', value: 1, unit: 'ед.', yamlKey: 'value' }];

    var obj = {
      id: uid('obj'),
      key: key,
      name: name,
      category: p.category || 'item',
      status: p.status || 'active',
      description: String(p.description || '').trim(),
      tags: Array.isArray(p.tags) ? p.tags : [],
      version: 1,
      updatedAt: formatNowLabel(),
      updatedBy: actor || 'Пользователь',
      configTarget: (p.configFile || p.configSection)
        ? { file: String(p.configFile || 'plugins/LaconioCore/config.yml').trim(), section: String(p.configSection || ('objects.' + key)).trim() }
        : null,
      fields: fields
    };

    reg.objects.unshift(obj);
    recomputeFormulas(reg);
    return { ok: true, object: obj };
  }

  function deleteObject(srv, objectId) {
    var reg = ensureRegistry(srv);
    var idx = reg.objects.findIndex(function (o) { return o.id === objectId || o.key === objectId; });
    if (idx === -1) return { ok: false, error: 'Объект не найден.' };
    var removed = reg.objects.splice(idx, 1)[0];
    reg.relations = reg.relations.filter(function (r) {
      return r.sourceId !== removed.id && !(r.targetType === 'object' && r.targetId === removed.id);
    });
    reg.reviewQueue = reg.reviewQueue.filter(function (rq) {
      return rq.sourceObjectId !== removed.id;
    });
    recomputeFormulas(reg);
    return { ok: true, removed: removed };
  }

  function addField(srv, objectId, field, actor) {
    var reg = ensureRegistry(srv);
    var obj = findObjectByIdOrKey(reg, objectId);
    if (!obj) return { ok: false, error: 'Объект не найден.' };
    var fKey = sanitizeKey(field.key || field.label || 'param');
    if (obj.fields.some(function (f) { return f.key === fKey; })) {
      return { ok: false, error: 'Поле с ключом "' + fKey + '" уже существует.' };
    }
    var type = field.type || 'number';
    var nextField = {
      key: fKey,
      label: String(field.label || fKey).trim(),
      type: type,
      value: type === 'number' ? Number(field.value || 0) : (type === 'boolean' ? Boolean(field.value) : String(field.value || '')),
      unit: String(field.unit || '').trim(),
      yamlKey: String(field.yamlKey || fKey).trim()
    };
    if (type === 'formula') {
      nextField.formula = String(field.formula || '0').trim();
      nextField.value = 0;
    }
    obj.fields.push(nextField);
    obj.version = (obj.version || 1) + 1;
    obj.updatedAt = formatNowLabel();
    obj.updatedBy = actor || 'Пользователь';
    recomputeFormulas(reg);
    return { ok: true, field: nextField };
  }

  function deleteField(srv, objectId, fieldKey, actor) {
    var reg = ensureRegistry(srv);
    var obj = findObjectByIdOrKey(reg, objectId);
    if (!obj) return { ok: false, error: 'Объект не найден.' };
    var idx = obj.fields.findIndex(function (f) { return f.key === fieldKey; });
    if (idx === -1) return { ok: false, error: 'Параметр не найден.' };
    var removed = obj.fields.splice(idx, 1)[0];
    obj.version = (obj.version || 1) + 1;
    obj.updatedAt = formatNowLabel();
    obj.updatedBy = actor || 'Пользователь';
    recomputeFormulas(reg);
    return { ok: true, removed: removed };
  }

  function addRelation(srv, rel) {
    var reg = ensureRegistry(srv);
    if (!rel || !rel.sourceId || !rel.targetId) return { ok: false, error: 'Укажите источник и цель связи.' };
    var dup = reg.relations.some(function (r) {
      return r.sourceId === rel.sourceId && r.targetType === (rel.targetType || 'kb') && r.targetId === rel.targetId;
    });
    if (dup) return { ok: false, error: 'Такая связь уже существует.' };
    var created = {
      id: uid('rel'),
      sourceId: rel.sourceId,
      targetType: rel.targetType || 'kb',
      targetId: rel.targetId,
      kind: rel.kind || 'semantic',
      label: String(rel.label || (rel.kind === 'direct' ? 'Прямая ссылка' : 'Смысловая зависимость')).trim()
    };
    reg.relations.push(created);
    return { ok: true, relation: created };
  }

  function deleteRelation(srv, relId) {
    var reg = ensureRegistry(srv);
    var before = reg.relations.length;
    reg.relations = reg.relations.filter(function (r) { return r.id !== relId; });
    return { ok: reg.relations.length < before };
  }

  function resolveReview(srv, reviewId, status, actor) {
    var reg = ensureRegistry(srv);
    var rev = reg.reviewQueue.find(function (r) { return r && r.id === reviewId; });
    if (!rev) return { ok: false, error: 'Элемент ревью не найден.' };
    rev.status = status === 'dismissed' ? 'dismissed' : status === 'pending' ? 'pending' : 'resolved';
    rev.resolvedAt = formatNowLabel();
    rev.resolvedBy = actor || 'Пользователь';
    return { ok: true, review: rev };
  }

  function getPendingReviewsForArticle(srv, articleId) {
    var reg = ensureRegistry(srv);
    return (reg.reviewQueue || []).filter(function (r) {
      return r && r.status === 'pending' && r.targetType === 'kb' && r.targetId === articleId;
    });
  }

  function getPendingReviewCount(srv) {
    var reg = ensureRegistry(srv);
    var count = 0;
    for (var i = 0; i < reg.reviewQueue.length; i++) {
      if (reg.reviewQueue[i] && reg.reviewQueue[i].status === 'pending') count++;
    }
    return count;
  }

  // =========================================================================
  // 11. Public Export
  // =========================================================================

  var api = {
    TOKEN_REGEX: TOKEN_REGEX,
    CATEGORIES: CATEGORIES,
    OBJECT_STATUSES: OBJECT_STATUSES,
    ensureRegistry: ensureRegistry,
    findObjectByIdOrKey: findObjectByIdOrKey,
    getCategoryMeta: getCategoryMeta,
    getObjectStatusMeta: getObjectStatusMeta,
    formatFieldValue: formatFieldValue,
    formatNumberDisplay: formatNumberDisplay,
    sanitizeKey: sanitizeKey,
    extractFormulaRefs: extractFormulaRefs,
    evaluateFormula: evaluateFormula,
    recomputeFormulas: recomputeFormulas,
    resolveToken: resolveToken,
    resolveTokensInText: resolveTokensInText,
    listAllVariables: listAllVariables,
    scanKbReferences: scanKbReferences,
    generateYamlForFile: generateYamlForFile,
    computeSimpleDiff: computeSimpleDiff,
    listConfigFiles: listConfigFiles,
    markConfigSynced: markConfigSynced,
    getObjectDependencies: getObjectDependencies,
    applyMutation: applyMutation,
    rollbackChangeSet: rollbackChangeSet,
    buildSmartAiContext: buildSmartAiContext,
    createObject: createObject,
    deleteObject: deleteObject,
    addField: addField,
    deleteField: deleteField,
    addRelation: addRelation,
    deleteRelation: deleteRelation,
    resolveReview: resolveReview,
    getPendingReviewsForArticle: getPendingReviewsForArticle,
    getPendingReviewCount: getPendingReviewCount
  };

  if (globalScope) {
    globalScope.LaconioSSOTCore = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
