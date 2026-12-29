/* ==========================================================================
   Hub Laconio — AI CRM Tools Bridge & Gemini Function Declarations
   Exposes global API: window.LaconioAICrmTools
   Connects Gemini Direct / Antigravity SDK tool calls to live CRM state.
   ========================================================================== */

(function () {
  'use strict';

  var TICKETS_STORAGE_KEY = 'laconio_tickets_v1';

  var VALID_TASK_STATUSES = ['backlog', 'in_progress', 'ai_review', 'done'];
  var VALID_TASK_PRIORITIES = ['critical', 'high', 'medium', 'low'];
  var VALID_TICKET_STATUSES = ['open', 'in_progress', 'waiting', 'closed'];
  var VALID_TICKET_PRIORITIES = ['low', 'medium', 'high', 'urgent'];

  var SPECIAL_VIEWS = [
    'home',
    'discord-hub',
    'dms-hub',
    'chat-hub',
    'obsidian-graph',
    'boards-hub',
    'studio-hub',
    'server-analytics',
    'tickets-hub',
    'finance-hub',
    'moderation-hub',
    'github-hub',
    'ssot-hub'
  ];

  var SPECIAL_VIEW_LABELS = {
    'home': 'Главная',
    'discord-hub': 'Каналы команды',
    'dms-hub': 'Личные сообщения',
    'chat-hub': 'Чат-хаб',
    'obsidian-graph': 'Граф связей (Obsidian)',
    'boards-hub': 'Доски (Boards)',
    'studio-hub': 'Студия (Studio)',
    'server-analytics': 'Аналитика сервера',
    'tickets-hub': 'Тикеты игроков',
    'finance-hub': 'Финансы',
    'moderation-hub': 'Модерация',
    'github-hub': 'GitHub Hub',
    'ssot-hub': 'Объекты (SSOT)'
  };

  var TASK_STATUS_LABELS = {
    backlog: 'Бэклог',
    in_progress: 'В работе',
    ai_review: 'На проверке у разработчика',
    done: 'Готово'
  };

  var bridge = {
    getActiveServer: null,
    getState: null,
    getUsers: null,
    getRoles: null,
    renderAll: null,
    persistState: null,
    showToast: null,
    openBranch: null,
    openTask: null,
    openKbArticle: null,
    openSsotObject: null,
    openSpecialView: null
  };

  // --------------------------------------------------------------------------
  // Bridge Connection & Safe Accessors
  // --------------------------------------------------------------------------

  function connectBridge(nextBridge) {
    if (!nextBridge || typeof nextBridge !== 'object') return bridge;
    var keys = Object.keys(bridge);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (typeof nextBridge[k] === 'function') {
        bridge[k] = nextBridge[k];
      }
    }
    return bridge;
  }

  function getBridge() {
    return bridge;
  }

  function getStateSafe() {
    try {
      if (typeof bridge.getState === 'function') {
        var st = bridge.getState();
        if (st && typeof st === 'object') return st;
      }
    } catch (_) {}
    return {};
  }

  function getActiveServerSafe() {
    try {
      if (typeof bridge.getActiveServer === 'function') {
        var srv = bridge.getActiveServer();
        if (srv && typeof srv === 'object') return srv;
      }
    } catch (_) {}
    var raw = window.ORGANIZER_DATA;
    if (raw && Array.isArray(raw.servers) && raw.servers.length) {
      return raw.servers[0];
    }
    return null;
  }

  function getUsersSafe() {
    try {
      if (typeof bridge.getUsers === 'function') {
        var u = bridge.getUsers();
        if (Array.isArray(u)) return u;
      }
    } catch (_) {}
    var st = getStateSafe();
    if (Array.isArray(st.users)) return st.users;
    if (window.ORGANIZER_DATA && Array.isArray(window.ORGANIZER_DATA.users)) {
      return window.ORGANIZER_DATA.users;
    }
    return [];
  }

  function getRolesSafe() {
    try {
      if (typeof bridge.getRoles === 'function') {
        var r = bridge.getRoles();
        if (Array.isArray(r)) return r;
      }
    } catch (_) {}
    var st = getStateSafe();
    if (Array.isArray(st.roles)) return st.roles;
    if (window.ORGANIZER_DATA && Array.isArray(window.ORGANIZER_DATA.roles)) {
      return window.ORGANIZER_DATA.roles;
    }
    return [];
  }

  function persistAndRender(toastMessage, toastType) {
    try {
      if (typeof bridge.persistState === 'function') {
        bridge.persistState();
      }
    } catch (_) {}
    try {
      if (typeof bridge.renderAll === 'function') {
        bridge.renderAll();
      }
    } catch (_) {}
    if (toastMessage) {
      try {
        if (typeof bridge.showToast === 'function') {
          bridge.showToast(toastMessage, toastType || 'success');
        }
      } catch (_) {}
    }
  }

  function formatNowTime() {
    try {
      return new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    } catch (_) {
      return 'Сейчас';
    }
  }

  function logServerActivity(srv, text) {
    if (!srv) return;
    if (!Array.isArray(srv._activityLog)) srv._activityLog = [];
    srv._activityLog.unshift({
      id: 'act-ai-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      time: 'Только что',
      model: 'Antigravity AI',
      text: String(text || '')
    });
    if (srv._activityLog.length > 60) {
      srv._activityLog.length = 60;
    }
  }

  function collectBranches(srv) {
    var result = [];
    if (!srv || !Array.isArray(srv.spaces)) return result;
    for (var i = 0; i < srv.spaces.length; i++) {
      var sp = srv.spaces[i];
      if (!sp) continue;
      var directLists = Array.isArray(sp.lists) ? sp.lists : [];
      for (var d = 0; d < directLists.length; d++) {
        if (directLists[d]) {
          result.push({ space: sp, folder: null, branch: directLists[d] });
        }
      }
      var folders = Array.isArray(sp.folders) ? sp.folders : [];
      for (var f = 0; f < folders.length; f++) {
        var fl = folders[f];
        if (!fl) continue;
        var lists = Array.isArray(fl.lists) ? fl.lists : Array.isArray(fl.branches) ? fl.branches : [];
        for (var l = 0; l < lists.length; l++) {
          if (lists[l]) {
            result.push({ space: sp, folder: fl, branch: lists[l] });
          }
        }
      }
    }
    return result;
  }

  function findFirstBranchByType(srv, type) {
    var all = collectBranches(srv);
    for (var i = 0; i < all.length; i++) {
      if (all[i].branch.type === type && !all[i].branch.filterTag) return all[i];
    }
    for (var j = 0; j < all.length; j++) {
      if (all[j].branch.type === type) return all[j];
    }
    return null;
  }

  function collectChannels(srv) {
    var out = [];
    var seen = {};
    if (!srv) return out;
    if (Array.isArray(srv.chatSpaces)) {
      for (var i = 0; i < srv.chatSpaces.length; i++) {
        var cs = srv.chatSpaces[i];
        if (!cs || !Array.isArray(cs.channels)) continue;
        for (var j = 0; j < cs.channels.length; j++) {
          var ch = cs.channels[j];
          if (ch && ch.id && !seen[ch.id]) {
            seen[ch.id] = true;
            out.push(ch);
          }
        }
      }
    }
    if (Array.isArray(srv.chatChannels)) {
      for (var k = 0; k < srv.chatChannels.length; k++) {
        var ch2 = srv.chatChannels[k];
        if (ch2 && ch2.id && !seen[ch2.id]) {
          seen[ch2.id] = true;
          out.push(ch2);
        }
      }
    }
    return out;
  }

  function resolveUserByHint(hint) {
    if (!hint) return null;
    var q = String(hint).trim().toLowerCase();
    if (!q) return null;
    var users = getUsersSafe();
    for (var i = 0; i < users.length; i++) {
      var u = users[i];
      if (!u) continue;
      if (
        String(u.id || '').toLowerCase() === q ||
        String(u.name || '').toLowerCase() === q ||
        String(u.username || '').toLowerCase() === q ||
        String(u.handle || '').toLowerCase() === q
      ) {
        return u;
      }
    }
    for (var j = 0; j < users.length; j++) {
      var u2 = users[j];
      if (!u2) continue;
      if (String(u2.name || '').toLowerCase().indexOf(q) !== -1) {
        return u2;
      }
    }
    return null;
  }

  // --------------------------------------------------------------------------
  // Tickets Storage Bridge (compatible with tickets.js -> laconio_tickets_v1)
  // --------------------------------------------------------------------------

  function loadTicketsStore() {
    try {
      var raw = window.localStorage.getItem(TICKETS_STORAGE_KEY);
      if (!raw && window.LaconioTickets && typeof window.LaconioTickets.getSummary === 'function') {
        // Trigger tickets.js to initialize seed store cleanly
        window.LaconioTickets.getSummary();
        raw = window.localStorage.getItem(TICKETS_STORAGE_KEY);
      }
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.tickets)) {
          if (!Number.isFinite(Number(parsed.nextSeq))) {
            parsed.nextSeq = 1049;
          }
          return parsed;
        }
      }
    } catch (_) {}
    return {
      version: 1,
      nextSeq: 1049,
      tickets: [],
      botConfig: { discord: {}, telegram: {} }
    };
  }

  function saveTicketsStore(storeObj) {
    try {
      window.localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(storeObj));
      window.dispatchEvent(new CustomEvent('laconio:tickets-updated'));
      return true;
    } catch (_) {
      return false;
    }
  }

  // --------------------------------------------------------------------------
  // Gemini v1beta Tool Declarations (uppercase JSON Schema types)
  // --------------------------------------------------------------------------

  function getGeminiToolDeclarations() {
    return [
      {
        name: 'get_crm_overview',
        description: 'Получить сводку по активному серверу Hub Laconio: онлайн, TPS/MSPT, плагины, счётчики задач, Базы знаний, тикетов и каналов.',
        parameters: {
          type: 'OBJECT',
          properties: {
            include_logs: {
              type: 'BOOLEAN',
              description: 'Включить последние строки консольного лога сервера (по умолчанию false).'
            }
          }
        }
      },
      {
        name: 'list_tasks',
        description: 'Получить список задач разработки (и при необходимости автономных задач ИИ) на активном сервере с фильтрацией по статусу, приоритету или тексту.',
        parameters: {
          type: 'OBJECT',
          properties: {
            status: {
              type: 'STRING',
              description: 'Фильтр статуса: backlog, in_progress, ai_review, done.'
            },
            priority: {
              type: 'STRING',
              description: 'Фильтр приоритета: critical, high, medium, low.'
            },
            query: {
              type: 'STRING',
              description: 'Поисковая подстрока по коду, заголовку, описанию или тегам.'
            },
            limit: {
              type: 'INTEGER',
              description: 'Максимум возвращаемых задач (1–50, по умолчанию 20).'
            },
            include_ai_tasks: {
              type: 'BOOLEAN',
              description: 'Включить также список задач из раздела ИИ-Агент (aiTasks).'
            }
          }
        }
      },
      {
        name: 'create_task',
        description: 'Создать новую задачу разработки на активном сервере CRM Hub Laconio.',
        parameters: {
          type: 'OBJECT',
          properties: {
            title: {
              type: 'STRING',
              description: 'Краткий понятный заголовок задачи.'
            },
            description: {
              type: 'STRING',
              description: 'Подробное описание, контекст, критерии приёмки.'
            },
            priority: {
              type: 'STRING',
              description: 'Приоритет задачи: critical, high, medium, low (по умолчанию medium).'
            },
            status: {
              type: 'STRING',
              description: 'Начальный статус: backlog, in_progress, ai_review (по умолчанию backlog).'
            },
            tags: {
              type: 'ARRAY',
              description: 'Список тегов задачи (например: ["баланс", "плагин"]).',
              items: { type: 'STRING' }
            },
            assignee: {
              type: 'STRING',
              description: 'ID или имя ответственного сотрудника (например u-ivan или Иван Морозов).'
            },
            branch_id: {
              type: 'STRING',
              description: 'ID доски/ветки (опционально, по умолчанию главная доска задач сервера).'
            },
            linked_kb_id: {
              type: 'STRING',
              description: 'ID связанной статьи Базы знаний (опционально).'
            }
          },
          required: ['title']
        }
      },
      {
        name: 'update_task',
        description: 'Обновить существующую задачу разработки по её ID (dev-101) или коду (DEV-101): сменить статус, приоритет, заголовок, описание, исполнителя или добавить комментарий.',
        parameters: {
          type: 'OBJECT',
          properties: {
            task_id: {
              type: 'STRING',
              description: 'ID задачи (например dev-101) или код задачи (например DEV-101).'
            },
            status: {
              type: 'STRING',
              description: 'Новый статус: backlog, in_progress, ai_review, done.'
            },
            priority: {
              type: 'STRING',
              description: 'Новый приоритет: critical, high, medium, low.'
            },
            title: {
              type: 'STRING',
              description: 'Новый заголовок задачи.'
            },
            description: {
              type: 'STRING',
              description: 'Новое описание задачи.'
            },
            assignee: {
              type: 'STRING',
              description: 'Новый исполнитель (ID или имя сотрудника).'
            },
            comment: {
              type: 'STRING',
              description: 'Текст комментария от ИИ-агента, который будет добавлен к задаче.'
            }
          },
          required: ['task_id']
        }
      },
      {
        name: 'list_kb_articles',
        description: 'Получить список статей Базы знаний активного сервера с возможностью поиска и чтения содержимого.',
        parameters: {
          type: 'OBJECT',
          properties: {
            query: {
              type: 'STRING',
              description: 'Поиск по заголовку, описанию, тегам или тексту разделов.'
            },
            category: {
              type: 'STRING',
              description: 'ID или название категории (например mechanics, events, concept).'
            },
            include_content: {
              type: 'BOOLEAN',
              description: 'Если true, возвращает полные разделы и таблицы рецептов (для 1–3 статей).'
            }
          }
        }
      },
      {
        name: 'create_kb_article',
        description: 'Создать новую статью в Базе знаний активного сервера Hub Laconio.',
        parameters: {
          type: 'OBJECT',
          properties: {
            title: {
              type: 'STRING',
              description: 'Заголовок статьи Базы знаний.'
            },
            summary: {
              type: 'STRING',
              description: 'Краткое резюме статьи (1–3 предложения).'
            },
            subtitle: {
              type: 'STRING',
              description: 'Подзаголовок статьи (опционально).'
            },
            category: {
              type: 'STRING',
              description: 'ID категории (mechanics, events, concept или иная категория сервера).'
            },
            tags: {
              type: 'ARRAY',
              description: 'Список тегов статьи.',
              items: { type: 'STRING' }
            },
            sections: {
              type: 'ARRAY',
              description: 'Разделы статьи с заголовком heading и текстом body.',
              items: {
                type: 'OBJECT',
                properties: {
                  heading: { type: 'STRING' },
                  body: { type: 'STRING' }
                },
                required: ['heading', 'body']
              }
            },
            content: {
              type: 'STRING',
              description: 'Альтернативный сплошной текст/Markdown, если не переданы структурированные sections.'
            },
            repo_path: {
              type: 'STRING',
              description: 'Путь к связанному файлу/конфигу в репозитории (опционально).'
            }
          },
          required: ['title', 'summary']
        }
      },
      {
        name: 'list_tickets',
        description: 'Получить список тикетов поддержки игроков из Discord и Telegram.',
        parameters: {
          type: 'OBJECT',
          properties: {
            status: {
              type: 'STRING',
              description: 'Фильтр статуса: open, in_progress, waiting, closed.'
            },
            priority: {
              type: 'STRING',
              description: 'Фильтр приоритета: low, medium, high, urgent.'
            },
            server_id: {
              type: 'STRING',
              description: 'ID сервера (или "all" для всех серверов; по умолчанию активный сервер).'
            },
            query: {
              type: 'STRING',
              description: 'Поиск по теме, нику игрока или тексту сообщений.'
            },
            limit: {
              type: 'INTEGER',
              description: 'Максимум тикетов (1–40, по умолчанию 15).'
            }
          }
        }
      },
      {
        name: 'create_ticket',
        description: 'Создать новый тикет игрока в центре тикетов Hub Laconio.',
        parameters: {
          type: 'OBJECT',
          properties: {
            subject: {
              type: 'STRING',
              description: 'Тема обращения/тикета.'
            },
            message: {
              type: 'STRING',
              description: 'Текст первого сообщения тикета.'
            },
            player_nick: {
              type: 'STRING',
              description: 'Игровой ник автора обращения (по умолчанию Player).'
            },
            category: {
              type: 'STRING',
              description: 'Категория: Донат и оплата, Техподдержка, Жалоба, Баг-репорт, Обратная связь.'
            },
            priority: {
              type: 'STRING',
              description: 'Приоритет: low, medium, high, urgent (по умолчанию medium).'
            },
            source: {
              type: 'STRING',
              description: 'Источник: discord или telegram (по умолчанию discord).'
            },
            tags: {
              type: 'ARRAY',
              description: 'Теги тикета.',
              items: { type: 'STRING' }
            }
          },
          required: ['subject', 'message']
        }
      },
      {
        name: 'post_channel_message',
        description: 'Отправить сообщение от имени ИИ-ассистента в текстовый канал команды активного сервера.',
        parameters: {
          type: 'OBJECT',
          properties: {
            text: {
              type: 'STRING',
              description: 'Текст сообщения для публикации в канал.'
            },
            channel: {
              type: 'STRING',
              description: 'ID или название текстового канала (если не указан — выбирается основной текстовый канал сервера).'
            },
            linked_task_code: {
              type: 'STRING',
              description: 'Код связанной задачи, например DEV-101 (опционально).'
            },
            linked_kb_id: {
              type: 'STRING',
              description: 'ID связанной статьи Базы знаний (опционально).'
            }
          },
          required: ['text']
        }
      },
      {
        name: 'navigate_crm',
        description: 'Перейти в нужный раздел Hub Laconio, открыть задачу, статью Базы знаний или доску.',
        parameters: {
          type: 'OBJECT',
          properties: {
            target: {
              type: 'STRING',
              description: 'Куда перейти: special view (home, discord-hub, dms-hub, obsidian-graph, boards-hub, studio-hub, server-analytics, tickets-hub, finance-hub, moderation-hub, github-hub) ИЛИ тип сущности: task, kb, branch.'
            },
            value: {
              type: 'STRING',
              description: 'ID или код сущности (для target=task/kb/branch, например DEV-101, kb-factories, b-dev-board).'
            }
          },
          required: ['target']
        }
      },
      {
        name: 'generate_image',
        description: 'Сгенерировать изображение (концепт-арт, баннер, иконку, схему, промо-постер для сервера) с помощью модели генерации изображений Gemini.',
        parameters: {
          type: 'OBJECT',
          properties: {
            prompt: {
              type: 'STRING',
              description: 'Детальное описание желаемого изображения (стиль, композиция, цвета, детали).'
            },
            aspect_ratio: {
              type: 'STRING',
              description: 'Соотношение сторон: 1:1, 16:9, 9:16, 4:3, 3:4 (по умолчанию 1:1).'
            }
          },
          required: ['prompt']
        }
      },
      {
        name: 'list_ssot_objects',
        description: 'Показать список объектов из единого реестра SSOT (предметы, оружие, крафты, механики, плагины, экономика) с их ключами и версиями.',
        parameters: {
          type: 'OBJECT',
          properties: {
            category: { type: 'STRING', description: 'Фильтр по категории: item, craft, mechanic, plugin, economy.' },
            query: { type: 'STRING', description: 'Поиск по названию, ключу или тегам.' }
          }
        }
      },
      {
        name: 'get_ssot_smart_context',
        description: 'Получить компактный умный граф-контекст (BFS 1–2 шага) по объекту или запросу для экономии токенов. Включает только целевой объект, связанные объекты, статьи БЗ (уважая политику ИИ allow/summary/deny), задачи и статистику экономии токенов.',
        parameters: {
          type: 'OBJECT',
          properties: {
            query: { type: 'STRING', description: 'Поисковый запрос на русском или латинице (например: урон самострела, заводы).' },
            objectKey: { type: 'STRING', description: 'Ключ целевого объекта SSOT (например: crossbow, factories).' },
            objectId: { type: 'STRING', description: 'ID объекта SSOT (например: obj-crossbow).' },
            depth: { type: 'INTEGER', description: 'Глубина обхода графа BFS (1–3, по умолчанию 2).' }
          }
        }
      },
      {
        name: 'preview_ssot_impact',
        description: 'Предпросмотр влияния изменения параметров объекта SSOT (dry-run без изменения данных): какие формулы пересчитаются, какие статьи БЗ со ссылками обновятся, какие смысловые документы попадут в очередь ревью и какой YAML-дифф получится.',
        parameters: {
          type: 'OBJECT',
          properties: {
            objectKey: { type: 'STRING', description: 'Ключ или ID объекта SSOT (например: crossbow).' },
            fieldUpdates: { type: 'OBJECT', description: 'Объект с новыми значениями полей (например: {"damage": 12}).' },
            reason: { type: 'STRING', description: 'Краткая причина планируемого изменения.' }
          },
          required: ['objectKey', 'fieldUpdates']
        }
      },
      {
        name: 'update_ssot_object',
        description: 'Изменить параметры объекта SSOT с 3-уровневым каскадом: прямые ссылки обновятся сразу, формулы пересчитаются рекурсивно, смысловые документы попадут в очередь ревью, и создастся транзакционный ChangeSet с откатом в 1 клик.',
        parameters: {
          type: 'OBJECT',
          properties: {
            objectKey: { type: 'STRING', description: 'Ключ или ID объекта SSOT (например: crossbow).' },
            fieldUpdates: { type: 'OBJECT', description: 'Словарь обновляемых полей (например: {"damage": 12}).' },
            reason: { type: 'STRING', description: 'Причина изменения для журнала ChangeSet.' },
            createVaultBackup: { type: 'BOOLEAN', description: 'Создать дополнительную точку восстановления в Server Vault.' }
          },
          required: ['objectKey', 'fieldUpdates']
        }
      },
      {
        name: 'create_ssot_object',
        description: 'Создать новый объект в едином реестре SSOT.',
        parameters: {
          type: 'OBJECT',
          properties: {
            key: { type: 'STRING', description: 'Уникальный ключ (латиница, snake_case).' },
            name: { type: 'STRING', description: 'Название объекта.' },
            category: { type: 'STRING', description: 'item | craft | mechanic | plugin | economy' },
            description: { type: 'STRING', description: 'Краткое описание (поддерживает {{obj.field}}).' },
            configFile: { type: 'STRING', description: 'Путь к YAML-файлу сервера (опционально).' },
            configSection: { type: 'STRING', description: 'Секция внутри YAML-файла (опционально).' },
            fields: {
              type: 'ARRAY',
              description: 'Массив полей объекта { key, label, type, value, unit, formula, yamlKey }.',
              items: { type: 'OBJECT' }
            }
          },
          required: ['key', 'name']
        }
      },
      {
        name: 'list_ssot_reviews',
        description: 'Получить очередь смыслового ревью SSOT (документы и объекты, требующие проверки после изменений).',
        parameters: {
          type: 'OBJECT',
          properties: {
            status: { type: 'STRING', description: 'pending | resolved | dismissed | all' }
          }
        }
      },
      {
        name: 'resolve_ssot_review',
        description: 'Отметить элемент очереди ревью SSOT как актуальный (resolved) или пропущенный (dismissed).',
        parameters: {
          type: 'OBJECT',
          properties: {
            reviewId: { type: 'STRING', description: 'ID элемента ревью.' },
            status: { type: 'STRING', description: 'resolved или dismissed.' }
          },
          required: ['reviewId', 'status']
        }
      },
      {
        name: 'rollback_ssot_changeset',
        description: 'Откатить транзакционное изменение SSOT (ChangeSet) в 1 клик, восстановив значения объектов, формул и очистив созданные им pending-ревью.',
        parameters: {
          type: 'OBJECT',
          properties: {
            changeSetId: { type: 'STRING', description: 'ID транзакции ChangeSet (например: cs-...).' }
          },
          required: ['changeSetId']
        }
      }
    ];
  }

  // --------------------------------------------------------------------------
  // Tool Name Normalization (handles both direct names and crm_* SDK aliases)
  // --------------------------------------------------------------------------

  var TOOL_ALIASES = {
    get_crm_overview: 'get_crm_overview',
    crm_get_overview: 'get_crm_overview',
    crm_overview: 'get_crm_overview',
    overview: 'get_crm_overview',

    list_tasks: 'list_tasks',
    crm_list_tasks: 'list_tasks',
    get_tasks: 'list_tasks',

    create_task: 'create_task',
    crm_create_task: 'create_task',
    add_task: 'create_task',

    update_task: 'update_task',
    crm_update_task: 'update_task',
    edit_task: 'update_task',

    list_kb_articles: 'list_kb_articles',
    crm_list_kb_articles: 'list_kb_articles',
    list_kb: 'list_kb_articles',
    search_kb: 'list_kb_articles',

    create_kb_article: 'create_kb_article',
    crm_create_kb_article: 'create_kb_article',
    add_kb_article: 'create_kb_article',

    list_tickets: 'list_tickets',
    crm_list_tickets: 'list_tickets',
    get_tickets: 'list_tickets',

    create_ticket: 'create_ticket',
    crm_create_ticket: 'create_ticket',
    add_ticket: 'create_ticket',

    post_channel_message: 'post_channel_message',
    crm_post_channel_message: 'post_channel_message',
    post_message: 'post_channel_message',
    send_channel_message: 'post_channel_message',

    navigate_crm: 'navigate_crm',
    crm_navigate: 'navigate_crm',
    navigate: 'navigate_crm',
    open_view: 'navigate_crm',

    generate_image: 'generate_image',
    crm_generate_image: 'generate_image'
  };

  function normalizeToolName(name) {
    var key = String(name || '').trim().toLowerCase();
    return TOOL_ALIASES[key] || key;
  }

  // --------------------------------------------------------------------------
  // Individual Tool Implementations
  // --------------------------------------------------------------------------

  function toolGetCrmOverview(args) {
    var srv = getActiveServerSafe();
    if (!srv) {
      return { ok: false, summary: 'Активный сервер не найден.', data: null, actions: [] };
    }
    var devTasks = Array.isArray(srv.devTasks) ? srv.devTasks : [];
    var aiTasks = Array.isArray(srv.aiTasks) ? srv.aiTasks : [];
    var kbArticles = (srv.knowledgeBase && Array.isArray(srv.knowledgeBase.articles))
      ? srv.knowledgeBase.articles
      : [];
    var channels = collectChannels(srv);
    var tStore = loadTicketsStore();
    var srvTickets = (tStore.tickets || []).filter(function (t) {
      return t && (!t.serverId || t.serverId === srv.id);
    });
    var openTickets = srvTickets.filter(function (t) {
      return t.status !== 'closed';
    });

    var statusCounts = { backlog: 0, in_progress: 0, ai_review: 0, done: 0 };
    for (var i = 0; i < devTasks.length; i++) {
      var st = devTasks[i] && devTasks[i].status;
      if (statusCounts.hasOwnProperty(st)) statusCounts[st] += 1;
    }

    var analytics = srv.serverAnalytics || {};
    var status = srv.serverStatus || {};
    var overview = {
      server: {
        id: srv.id,
        name: srv.name,
        shortName: srv.shortName,
        host: status.host || '',
        repo: status.repo || '',
        playersOnline: status.playersOnline != null ? status.playersOnline : analytics.playersOnline || 0,
        maxPlayers: status.maxPlayers != null ? status.maxPlayers : analytics.playersMax || 0,
        tps: status.tps != null ? status.tps : analytics.tpsCurrent || 20,
        mspt: analytics.msptCurrent != null ? analytics.msptCurrent : null,
        ramUsedGb: analytics.ramUsedGb != null ? analytics.ramUsedGb : null,
        ramMaxGb: analytics.ramMaxGb != null ? analytics.ramMaxGb : null,
        cpuPercent: analytics.cpuPercent != null ? analytics.cpuPercent : null,
        mcpConnected: Boolean(status.mcpConnected),
        syncState: status.syncState || ''
      },
      tasks: {
        total: devTasks.length,
        byStatus: statusCounts,
        aiTasksTotal: aiTasks.length
      },
      knowledgeBase: {
        articlesCount: kbArticles.length
      },
      tickets: {
        total: srvTickets.length,
        open: openTickets.length
      },
      channelsCount: channels.length,
      plugins: (analytics.plugins || []).map(function (p) {
        return { name: p.name, version: p.version, status: p.status, syncedWithKb: Boolean(p.syncedWithKb) };
      })
    };

    if (args && args.include_logs && Array.isArray(analytics.consoleLogs)) {
      overview.consoleLogs = analytics.consoleLogs.slice(0, 10);
    }

    return {
      ok: true,
      summary: 'Сводка по «' + (srv.shortName || srv.name) + '»: ' +
        overview.server.playersOnline + '/' + overview.server.maxPlayers + ' онлайн, TPS ' + overview.server.tps +
        ', задач: ' + devTasks.length + ', БЗ: ' + kbArticles.length + ', открытых тикетов: ' + openTickets.length + '.',
      data: overview,
      actions: [
        { label: 'Аналитика сервера', action: 'open-special', value: 'server-analytics' }
      ]
    };
  }

  function toolListTasks(args) {
    var srv = getActiveServerSafe();
    if (!srv) return { ok: false, summary: 'Активный сервер не найден.', data: [], actions: [] };

    var statusFilter = args && args.status ? String(args.status).trim().toLowerCase() : '';
    var prioFilter = args && args.priority ? String(args.priority).trim().toLowerCase() : '';
    var query = args && args.query ? String(args.query).trim().toLowerCase() : '';
    var limit = Number(args && args.limit);
    if (!Number.isFinite(limit) || limit < 1) limit = 20;
    if (limit > 50) limit = 50;

    var users = getUsersSafe();
    var userMap = {};
    for (var u = 0; u < users.length; u++) {
      if (users[u] && users[u].id) userMap[users[u].id] = users[u].name || users[u].id;
    }

    var list = (Array.isArray(srv.devTasks) ? srv.devTasks : []).filter(function (t) {
      if (!t) return false;
      if (statusFilter && String(t.status || '').toLowerCase() !== statusFilter) return false;
      if (prioFilter && String(t.priority || '').toLowerCase() !== prioFilter) return false;
      if (query) {
        var hay = [
          t.id, t.code, t.title, t.description,
          Array.isArray(t.tags) ? t.tags.join(' ') : ''
        ].join(' ').toLowerCase();
        if (hay.indexOf(query) === -1) return false;
      }
      return true;
    });

    var mapped = list.slice(0, limit).map(function (t) {
      return {
        id: t.id,
        code: t.code || t.id,
        title: t.title,
        status: t.status,
        priority: t.priority,
        assigneeId: t.assigneeId || null,
        assigneeName: t.assigneeId ? (userMap[t.assigneeId] || t.assigneeId) : null,
        tags: Array.isArray(t.tags) ? t.tags : [],
        branchId: t.branchId || t.listId || null,
        linkedKbIds: Array.isArray(t.linkedKbIds) ? t.linkedKbIds : [],
        subtasksDone: Array.isArray(t.subtasks) ? t.subtasks.filter(function (s) { return s && s.done; }).length : 0,
        subtasksTotal: Array.isArray(t.subtasks) ? t.subtasks.length : 0,
        description: String(t.description || '').slice(0, 260)
      };
    });

    var resultData = { totalMatched: list.length, tasks: mapped };
    if (args && args.include_ai_tasks) {
      resultData.aiTasks = (Array.isArray(srv.aiTasks) ? srv.aiTasks : []).slice(0, limit).map(function (at) {
        return {
          id: at.id,
          code: at.code,
          topic: at.topic,
          title: at.title,
          status: at.status,
          agentModel: at.agentModel,
          linkedDevTaskCode: at.linkedDevTaskCode || null,
          summary: at.summary || ''
        };
      });
    }

    var actions = [];
    if (mapped.length > 0) {
      actions.push({ label: 'Открыть ' + mapped[0].code, action: 'open-task', value: mapped[0].id });
    }
    var devBr = findFirstBranchByType(srv, 'dev-board');
    if (devBr) {
      actions.push({ label: 'Доска задач', action: 'open-branch', value: devBr.branch.id });
    }

    return {
      ok: true,
      summary: 'Найдено задач: ' + list.length + (list.length > mapped.length ? ' (показаны первые ' + mapped.length + ')' : '') + '.',
      data: resultData,
      actions: actions
    };
  }

  function nextDevTaskNumber(srv) {
    var tasks = Array.isArray(srv.devTasks) ? srv.devTasks : [];
    var maxNum = 100;
    for (var i = 0; i < tasks.length; i++) {
      var code = String((tasks[i] && (tasks[i].code || tasks[i].id)) || '');
      var m = code.match(/(\d+)/);
      if (m) {
        var n = parseInt(m[1], 10);
        if (Number.isFinite(n) && n > maxNum) maxNum = n;
      }
    }
    return maxNum + 1;
  }

  function toolCreateTask(args) {
    var srv = getActiveServerSafe();
    if (!srv) return { ok: false, summary: 'Активный сервер не найден.', data: null, actions: [] };

    var title = String((args && args.title) || '').trim();
    if (!title) {
      return { ok: false, summary: 'Не указан заголовок задачи (title).', data: null, actions: [] };
    }

    if (!Array.isArray(srv.devTasks)) srv.devTasks = [];

    var priority = String((args && args.priority) || 'medium').trim().toLowerCase();
    if (VALID_TASK_PRIORITIES.indexOf(priority) === -1) priority = 'medium';

    var status = String((args && args.status) || 'backlog').trim().toLowerCase();
    if (VALID_TASK_STATUSES.indexOf(status) === -1) status = 'backlog';

    var devBr = findFirstBranchByType(srv, 'dev-board');
    var branchId = String((args && args.branch_id) || (devBr ? devBr.branch.id : 'b-dev-board')).trim();
    var spaceId = devBr && devBr.space ? devBr.space.id : 'dev';

    var assigneeUser = resolveUserByHint(args && args.assignee);
    var num = nextDevTaskNumber(srv);
    var id = 'dev-' + num;
    var code = 'DEV-' + num;

    var tags = [];
    if (args && Array.isArray(args.tags)) {
      tags = args.tags.map(function (x) { return String(x || '').trim(); }).filter(Boolean);
    } else if (args && typeof args.tags === 'string' && args.tags.trim()) {
      tags = args.tags.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    }
    if (tags.indexOf('ai-created') === -1) tags.push('ai-created');

    var linkedKbIds = [];
    if (args && args.linked_kb_id) {
      linkedKbIds.push(String(args.linked_kb_id).trim());
    }

    var newTask = {
      id: id,
      code: code,
      title: title,
      description: String((args && args.description) || '').trim() || 'Задача создана через Antigravity AI.',
      status: status,
      priority: priority,
      branchId: branchId,
      listId: branchId,
      spaceId: spaceId,
      source: 'mcp',
      assigneeId: assigneeUser ? assigneeUser.id : 'u-ivan',
      aiProposal: status === 'ai_review'
        ? { agentModel: 'Antigravity AI', awaitingHumanApproval: true, summary: 'Создано ИИ-ассистентом на проверку.' }
        : null,
      permissions: {
        owner: 'edit',
        partner: 'comment',
        coder: 'edit',
        designer: 'view',
        moderator: 'comment'
      },
      userOverrides: [],
      tags: tags,
      subtasks: [],
      comments: [
        {
          authorId: 'gemini-agent',
          time: 'Только что',
          text: 'Задача создана через Antigravity AI.'
        }
      ],
      linkedKbIds: linkedKbIds,
      _fresh: true
    };

    srv.devTasks.unshift(newTask);
    logServerActivity(srv, 'Создана задача ' + code + ': «' + title + '»');
    persistAndRender('Создана задача ' + code + ': ' + title, 'success');

    return {
      ok: true,
      summary: 'Создана задача ' + code + ' («' + title + '», статус: ' + (TASK_STATUS_LABELS[status] || status) + ', приоритет: ' + priority + ').',
      data: {
        id: newTask.id,
        code: newTask.code,
        title: newTask.title,
        status: newTask.status,
        priority: newTask.priority,
        branchId: newTask.branchId,
        assigneeId: newTask.assigneeId
      },
      actions: [
        { label: 'Открыть ' + code, action: 'open-task', value: newTask.id },
        { label: 'Доска задач', action: 'open-branch', value: branchId }
      ]
    };
  }

  function findTaskByIdOrCode(srv, taskKey) {
    if (!srv || !Array.isArray(srv.devTasks) || !taskKey) return null;
    var q = String(taskKey).trim().toLowerCase();
    for (var i = 0; i < srv.devTasks.length; i++) {
      var t = srv.devTasks[i];
      if (!t) continue;
      if (
        String(t.id || '').toLowerCase() === q ||
        String(t.code || '').toLowerCase() === q
      ) {
        return t;
      }
    }
    return null;
  }

  function toolUpdateTask(args) {
    var srv = getActiveServerSafe();
    if (!srv) return { ok: false, summary: 'Активный сервер не найден.', data: null, actions: [] };

    var taskKey = String((args && (args.task_id || args.id || args.code)) || '').trim();
    if (!taskKey) {
      return { ok: false, summary: 'Не указан идентификатор задачи (task_id).', data: null, actions: [] };
    }

    var task = findTaskByIdOrCode(srv, taskKey);
    if (!task) {
      return { ok: false, summary: 'Задача «' + taskKey + '» не найдена на сервере ' + (srv.shortName || srv.name) + '.', data: null, actions: [] };
    }

    var changes = [];

    if (args.status) {
      var nextStatus = String(args.status).trim().toLowerCase();
      if (VALID_TASK_STATUSES.indexOf(nextStatus) !== -1 && task.status !== nextStatus) {
        task.status = nextStatus;
        changes.push('статус → ' + (TASK_STATUS_LABELS[nextStatus] || nextStatus));
        if (nextStatus === 'ai_review') {
          task.aiProposal = Object.assign({}, task.aiProposal || {}, {
            agentModel: 'Antigravity AI',
            awaitingHumanApproval: true
          });
        }
      }
    }

    if (args.priority) {
      var nextPrio = String(args.priority).trim().toLowerCase();
      if (VALID_TASK_PRIORITIES.indexOf(nextPrio) !== -1 && task.priority !== nextPrio) {
        task.priority = nextPrio;
        changes.push('приоритет → ' + nextPrio);
      }
    }

    if (args.title && String(args.title).trim()) {
      task.title = String(args.title).trim();
      changes.push('обновлён заголовок');
    }

    if (typeof args.description === 'string' && args.description.trim()) {
      task.description = args.description.trim();
      changes.push('обновлено описание');
    }

    if (args.assignee) {
      var u = resolveUserByHint(args.assignee);
      if (u) {
        task.assigneeId = u.id;
        changes.push('исполнитель → ' + u.name);
      }
    }

    if (args.comment && String(args.comment).trim()) {
      if (!Array.isArray(task.comments)) task.comments = [];
      task.comments.push({
        authorId: 'gemini-agent',
        time: 'Только что',
        text: String(args.comment).trim()
      });
      changes.push('добавлен комментарий');
    }

    task._fresh = true;
    var summary = 'Обновлена задача ' + (task.code || task.id) + (changes.length ? ' (' + changes.join(', ') + ')' : '') + '.';
    logServerActivity(srv, summary);
    persistAndRender(summary, 'success');

    return {
      ok: true,
      summary: summary,
      data: {
        id: task.id,
        code: task.code,
        title: task.title,
        status: task.status,
        priority: task.priority,
        assigneeId: task.assigneeId
      },
      actions: [
        { label: 'Открыть ' + (task.code || task.id), action: 'open-task', value: task.id }
      ]
    };
  }

  function toolListKbArticles(args) {
    var srv = getActiveServerSafe();
    if (!srv) return { ok: false, summary: 'Активный сервер не найден.', data: [], actions: [] };

    var kb = srv.knowledgeBase || { categories: [], articles: [] };
    var categories = Array.isArray(kb.categories) ? kb.categories : [];
    var catById = {};
    for (var ci = 0; ci < categories.length; ci++) {
      if (categories[ci] && categories[ci].id) catById[categories[ci].id] = categories[ci];
    }
    var articles = Array.isArray(kb.articles) ? kb.articles : [];
    var query = args && args.query ? String(args.query).trim().toLowerCase() : '';
    var catFilter = args && args.category ? String(args.category).trim().toLowerCase() : '';
    var includeContent = Boolean(args && args.include_content);

    var getPolicy = function (a) {
      if (window.LaconioKnowledgeBase && typeof window.LaconioKnowledgeBase.getAiAccessPolicy === 'function') {
        return window.LaconioKnowledgeBase.getAiAccessPolicy(a, catById[a.categoryId]);
      }
      var cat = catById[a.categoryId];
      var val = (a && a.aiAccess) || (cat && cat.defaultAiAccess) || 'allow';
      return val === 'deny' || val === 'summary' ? val : 'allow';
    };

    var restrictedCount = 0;
    var filtered = articles.filter(function (a) {
      if (!a) return false;
      var policy = getPolicy(a);
      if (policy === 'deny') {
        restrictedCount += 1;
        return false;
      }
      if (catFilter && catFilter !== 'all') {
        var catId = String(a.categoryId || '').toLowerCase();
        if (catId !== catFilter && catId.indexOf(catFilter) === -1) return false;
      }
      if (query) {
        var secText = '';
        if (policy !== 'summary') {
          if (window.LaconioKnowledgeBase && typeof window.LaconioKnowledgeBase.extractArticlePlainText === 'function') {
            secText = window.LaconioKnowledgeBase.extractArticlePlainText(a);
          } else {
            secText = Array.isArray(a.sections)
              ? a.sections.map(function (s) { return (s.heading || '') + ' ' + (s.body || ''); }).join(' ')
              : '';
          }
        }
        var hay = [
          a.id, a.title, a.subtitle, a.summary,
          Array.isArray(a.tags) ? a.tags.join(' ') : '',
          secText
        ].join(' ').toLowerCase();
        if (hay.indexOf(query) === -1) return false;
      }
      return true;
    });

    var mapped = filtered.map(function (a, idx) {
      var policy = getPolicy(a);
      var item = {
        id: a.id,
        categoryId: a.categoryId || 'mechanics',
        docType: a.docType || 'note',
        status: a.status || 'published',
        priority: a.priority || 'medium',
        aiAccess: policy,
        aiNote: a.aiNote || '',
        title: a.title,
        subtitle: a.subtitle || '',
        updatedAt: a.updatedAt || '',
        updatedBy: a.updatedBy || '',
        repoPath: a.repoPath || '',
        tags: Array.isArray(a.tags) ? a.tags : [],
        summary: a.summary || ''
      };
      if (policy === 'summary') {
        item.aiRestriction = 'summary_only';
      } else if (includeContent && idx < 4) {
        item.sections = Array.isArray(a.sections) ? a.sections : [];
        if (a.recipeTable) item.recipeTable = a.recipeTable;
        if (Array.isArray(a.materials)) item.materials = a.materials;
        if (Array.isArray(a.stations)) item.stations = a.stations;
        if (window.LaconioKnowledgeBase && typeof window.LaconioKnowledgeBase.extractArticlePlainText === 'function') {
          item.contentText = window.LaconioKnowledgeBase.extractArticlePlainText(a);
        }
      }
      return item;
    });

    var actions = mapped.slice(0, 2).map(function (a) {
      return {
        label: 'БЗ: ' + String(a.title || a.id).split('—')[0].trim().slice(0, 28),
        action: 'open-kb',
        value: a.id
      };
    });

    return {
      ok: true,
      summary: 'Найдено статей Базы знаний: ' + mapped.length + (restrictedCount ? ' (скрыто политикой ИИ: ' + restrictedCount + ').' : '.'),
      data: {
        categories: categories,
        articles: mapped,
        restrictedCount: restrictedCount
      },
      actions: actions
    };
  }

  function parseSectionsFromContent(content) {
    var text = String(content || '').trim();
    if (!text) return [];
    var lines = text.split(/\r?\n/);
    var sections = [];
    var currentHeading = 'Описание';
    var buf = [];
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var m = line.match(/^#{1,3}\s+(.+)$/);
      if (m) {
        if (buf.join('\n').trim()) {
          sections.push({ heading: currentHeading, body: buf.join('\n').trim() });
        }
        currentHeading = m[1].trim();
        buf = [];
      } else {
        buf.push(line);
      }
    }
    if (buf.join('\n').trim()) {
      sections.push({ heading: currentHeading, body: buf.join('\n').trim() });
    }
    return sections;
  }

  function toolCreateKbArticle(args) {
    var srv = getActiveServerSafe();
    if (!srv) return { ok: false, summary: 'Активный сервер не найден.', data: null, actions: [] };

    var title = String((args && args.title) || '').trim();
    var summary = String((args && args.summary) || '').trim();
    if (!title) {
      return { ok: false, summary: 'Не указан заголовок статьи (title).', data: null, actions: [] };
    }
    if (!summary) {
      summary = 'Спецификация, подготовленная Antigravity AI.';
    }

    if (!srv.knowledgeBase) {
      srv.knowledgeBase = {
        categories: [
          { id: 'mechanics', name: 'Механики сервера', icon: 'cog' },
          { id: 'events', name: 'Ивенты и хроника', icon: 'calendar' },
          { id: 'concept', name: 'Концепция и комьюнити', icon: 'compass' }
        ],
        articles: []
      };
    }
    if (!Array.isArray(srv.knowledgeBase.articles)) srv.knowledgeBase.articles = [];

    var cats = Array.isArray(srv.knowledgeBase.categories) ? srv.knowledgeBase.categories : [];
    var reqCat = String((args && args.category) || '').trim().toLowerCase();
    var categoryId = cats.length ? cats[0].id : 'mechanics';
    for (var i = 0; i < cats.length; i++) {
      if (
        String(cats[i].id || '').toLowerCase() === reqCat ||
        String(cats[i].name || '').toLowerCase().indexOf(reqCat) !== -1
      ) {
        if (reqCat) {
          categoryId = cats[i].id;
          break;
        }
      }
    }

    var sections = [];
    if (args && Array.isArray(args.sections) && args.sections.length) {
      sections = args.sections
        .filter(function (s) { return s && (s.heading || s.body); })
        .map(function (s) {
          return {
            heading: String(s.heading || 'Раздел').trim(),
            body: String(s.body || '').trim()
          };
        });
    } else if (args && args.content) {
      sections = parseSectionsFromContent(args.content);
    }

    var tags = [];
    if (args && Array.isArray(args.tags)) {
      tags = args.tags.map(function (x) { return String(x || '').trim(); }).filter(Boolean);
    }
    if (tags.indexOf('ai-doc') === -1) tags.push('ai-doc');

    var slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 24);
    var id = 'kb-' + (slug || 'doc') + '-' + String(Date.now()).slice(-4);

    var blocks = [];
    for (var si = 0; si < sections.length; si++) {
      if (sections[si].heading) {
        blocks.push({ id: 'blk-h-' + id + '-' + si, type: 'heading', level: 2, text: sections[si].heading });
      }
      if (sections[si].body) {
        blocks.push({ id: 'blk-t-' + id + '-' + si, type: 'text', body: sections[si].body });
      }
    }
    if (!blocks.length) {
      blocks.push({ id: 'blk-t-' + id + '-0', type: 'text', body: summary });
    }

    var article = {
      id: id,
      categoryId: categoryId,
      parentId: null,
      docType: 'note',
      status: 'draft',
      priority: (args && args.priority) || 'medium',
      favorite: false,
      aiAccess: 'allow',
      aiNote: '',
      title: title,
      subtitle: String((args && args.subtitle) || ('Создано Antigravity AI • ' + (srv.shortName || srv.name))).trim(),
      updatedAt: 'Только что',
      updatedBy: 'Antigravity AI',
      autoSync: false,
      repoPath: String((args && args.repo_path) || '').trim(),
      tags: tags,
      summary: summary,
      sections: sections,
      blocks: blocks,
      comments: [],
      autoUpdateHistory: [
        {
          commit: 'ai-doc',
          agentModel: 'Antigravity AI',
          date: 'Только что',
          summary: 'Создана новая статья в Базе знаний через ИИ-ассистента.',
          filesChanged: args && args.repo_path ? [String(args.repo_path)] : [],
          _isNew: true
        }
      ],
      _justUpdated: true
    };

    srv.knowledgeBase.articles.unshift(article);
    logServerActivity(srv, 'Создана статья БЗ: «' + title + '»');
    persistAndRender('Создана статья Базы знаний: ' + title, 'success');

    return {
      ok: true,
      summary: 'Статья Базы знаний «' + title + '» создана (ID: ' + id + ').',
      data: {
        id: article.id,
        title: article.title,
        categoryId: article.categoryId,
        sectionsCount: sections.length
      },
      actions: [
        { label: 'Открыть статью БЗ', action: 'open-kb', value: article.id }
      ]
    };
  }

  function toolListTickets(args) {
    var srv = getActiveServerSafe();
    var store = loadTicketsStore();
    var tickets = Array.isArray(store.tickets) ? store.tickets : [];

    var statusFilter = args && args.status ? String(args.status).trim().toLowerCase() : '';
    var prioFilter = args && args.priority ? String(args.priority).trim().toLowerCase() : '';
    var serverFilter = args && args.server_id ? String(args.server_id).trim() : (srv ? srv.id : 'all');
    var query = args && args.query ? String(args.query).trim().toLowerCase() : '';
    var limit = Number(args && args.limit);
    if (!Number.isFinite(limit) || limit < 1) limit = 15;
    if (limit > 40) limit = 40;

    var filtered = tickets.filter(function (t) {
      if (!t) return false;
      if (serverFilter && serverFilter !== 'all' && t.serverId && t.serverId !== serverFilter) return false;
      if (statusFilter && String(t.status || '').toLowerCase() !== statusFilter) return false;
      if (prioFilter && String(t.priority || '').toLowerCase() !== prioFilter) return false;
      if (query) {
        var msgText = Array.isArray(t.messages)
          ? t.messages.map(function (m) { return m && m.text ? m.text : ''; }).join(' ')
          : '';
        var hay = [
          t.id, t.subject, t.category,
          t.requester ? t.requester.playerNick : '',
          Array.isArray(t.tags) ? t.tags.join(' ') : '',
          msgText
        ].join(' ').toLowerCase();
        if (hay.indexOf(query) === -1) return false;
      }
      return true;
    });

    var mapped = filtered.slice(0, limit).map(function (t) {
      var lastMsg = Array.isArray(t.messages) && t.messages.length
        ? t.messages[t.messages.length - 1]
        : null;
      return {
        id: t.id,
        subject: t.subject,
        status: t.status,
        priority: t.priority,
        category: t.category,
        source: t.source,
        serverId: t.serverId,
        playerNick: t.requester ? t.requester.playerNick : '',
        unread: Boolean(t.unread),
        tags: Array.isArray(t.tags) ? t.tags : [],
        lastMessage: lastMsg ? String(lastMsg.text || '').slice(0, 200) : ''
      };
    });

    return {
      ok: true,
      summary: 'Найдено тикетов: ' + filtered.length + (filtered.length > mapped.length ? ' (показаны первые ' + mapped.length + ')' : '') + '.',
      data: { totalMatched: filtered.length, tickets: mapped },
      actions: [
        { label: 'Открыть Тикеты', action: 'open-special', value: 'tickets-hub' }
      ]
    };
  }

  function toolCreateTicket(args) {
    var srv = getActiveServerSafe();
    var subject = String((args && args.subject) || '').trim();
    var message = String((args && args.message) || '').trim();
    if (!subject) {
      return { ok: false, summary: 'Не указана тема тикета (subject).', data: null, actions: [] };
    }
    if (!message) {
      message = subject;
    }

    var store = loadTicketsStore();
    if (!Array.isArray(store.tickets)) store.tickets = [];

    var seq = Number(store.nextSeq) || 1049;
    store.nextSeq = seq + 1;
    var ticketId = 'TK-' + seq;

    var source = String((args && args.source) || 'discord').trim().toLowerCase();
    if (source !== 'discord' && source !== 'telegram') source = 'discord';

    var priority = String((args && args.priority) || 'medium').trim().toLowerCase();
    if (VALID_TICKET_PRIORITIES.indexOf(priority) === -1) priority = 'medium';

    var playerNick = String((args && args.player_nick) || 'Player').trim() || 'Player';
    var category = String((args && args.category) || 'Техподдержка').trim() || 'Техподдержка';
    var tags = args && Array.isArray(args.tags)
      ? args.tags.map(function (x) { return String(x || '').trim(); }).filter(Boolean)
      : ['ai-ticket'];

    var nowIso = new Date().toISOString();
    var ticket = {
      id: ticketId,
      source: source,
      channelLabel: source === 'telegram' ? ('@' + playerNick.toLowerCase()) : ('#ticket-' + seq),
      serverId: srv ? srv.id : 'srv-laconio-rpg',
      subject: subject,
      status: 'open',
      priority: priority,
      category: category,
      assigneeId: '',
      tags: tags,
      unread: true,
      createdAt: nowIso,
      updatedAt: nowIso,
      requester: {
        playerNick: playerNick,
        discordTag: source === 'discord' ? playerNick.toLowerCase() : '',
        telegramHandle: source === 'telegram' ? ('@' + playerNick.toLowerCase()) : '',
        chatId: '',
        avatarColor: '#7b68ee',
        baseTicketCount: 1
      },
      messages: [
        {
          id: 'm-' + seq + '-1',
          kind: 'incoming',
          author: playerNick,
          authorColor: '#7b68ee',
          source: source,
          text: message,
          createdAt: nowIso,
          attachments: []
        }
      ]
    };

    store.tickets.unshift(ticket);
    saveTicketsStore(store);

    if (srv) logServerActivity(srv, 'Создан тикет ' + ticketId + ': «' + subject + '»');
    persistAndRender('Создан тикет ' + ticketId + ': ' + subject, 'success');

    return {
      ok: true,
      summary: 'Создан тикет ' + ticketId + ' («' + subject + '», приоритет: ' + priority + ').',
      data: {
        id: ticket.id,
        subject: ticket.subject,
        status: ticket.status,
        priority: ticket.priority,
        category: ticket.category,
        playerNick: playerNick
      },
      actions: [
        { label: 'Открыть Тикеты (' + ticketId + ')', action: 'open-special', value: 'tickets-hub' }
      ]
    };
  }

  function toolPostChannelMessage(args) {
    var srv = getActiveServerSafe();
    if (!srv) return { ok: false, summary: 'Активный сервер не найден.', data: null, actions: [] };

    var text = String((args && args.text) || '').trim();
    if (!text) {
      return { ok: false, summary: 'Пустой текст сообщения (text).', data: null, actions: [] };
    }

    var channels = collectChannels(srv);
    var textChannels = channels.filter(function (c) { return c && c.kind !== 'voice'; });
    var channelHint = String((args && args.channel) || '').trim().toLowerCase();

    var targetChannel = null;
    if (channelHint) {
      for (var i = 0; i < channels.length; i++) {
        var c = channels[i];
        if (
          String(c.id || '').toLowerCase() === channelHint ||
          String(c.name || '').toLowerCase() === channelHint ||
          String(c.name || '').toLowerCase().indexOf(channelHint) !== -1
        ) {
          targetChannel = c;
          break;
        }
      }
    }
    if (!targetChannel) {
      targetChannel = textChannels[0] || channels[0] || null;
    }

    var msgObj = {
      id: 'ai-ch-msg-' + Date.now(),
      authorId: 'gemini-agent',
      time: formatNowTime(),
      modelTag: 'Antigravity AI',
      text: text,
      isAI: true,
      linkedTaskCode: args && args.linked_task_code ? String(args.linked_task_code).trim() : null,
      linkedKbId: args && args.linked_kb_id ? String(args.linked_kb_id).trim() : null
    };

    var channelName = 'Чат команды';
    if (targetChannel) {
      if (!Array.isArray(targetChannel.messages)) targetChannel.messages = [];
      targetChannel.messages.push(msgObj);
      targetChannel.hasUnread = true;
      channelName = '#' + (targetChannel.name || targetChannel.id);
    }

    // Mirror into legacy srv.teamChat if no discord channel matched or if requested team chat
    if (!targetChannel || channelHint === 'b-team-chat') {
      if (!Array.isArray(srv.teamChat)) srv.teamChat = [];
      srv.teamChat.push(Object.assign({ channelId: 'b-team-chat' }, msgObj));
    }

    logServerActivity(srv, 'Отправлено сообщение в ' + channelName);
    persistAndRender('Сообщение отправлено в ' + channelName, 'success');

    return {
      ok: true,
      summary: 'Сообщение опубликовано в канал ' + channelName + '.',
      data: {
        channelId: targetChannel ? targetChannel.id : 'b-team-chat',
        channelName: channelName,
        messageId: msgObj.id
      },
      actions: [
        { label: 'Открыть ' + channelName, action: 'open-special', value: 'discord-hub' }
      ]
    };
  }

  function toolNavigateCrm(args) {
    var srv = getActiveServerSafe();
    var targetRaw = String((args && args.target) || '').trim();
    var target = targetRaw.toLowerCase();
    var value = String((args && args.value) || '').trim();

    if (!target) {
      return { ok: false, summary: 'Не указан раздел навигации (target).', data: null, actions: [] };
    }

    if (SPECIAL_VIEWS.indexOf(target) !== -1) {
      if (typeof bridge.openSpecialView === 'function') {
        bridge.openSpecialView(target);
      }
      var label = SPECIAL_VIEW_LABELS[target] || target;
      return {
        ok: true,
        summary: 'Открыт раздел «' + label + '».',
        data: { target: target, label: label },
        actions: [{ label: label, action: 'open-special', value: target }]
      };
    }

    if (target === 'task') {
      var task = findTaskByIdOrCode(srv, value);
      var taskId = task ? task.id : value;
      if (!taskId) {
        return { ok: false, summary: 'Не указан ID или код задачи для открытия.', data: null, actions: [] };
      }
      if (typeof bridge.openTask === 'function') {
        bridge.openTask(taskId);
      }
      var taskLabel = task ? (task.code || task.title) : taskId;
      return {
        ok: true,
        summary: 'Открыта задача ' + taskLabel + '.',
        data: { target: 'task', id: taskId },
        actions: [{ label: 'Открыть ' + taskLabel, action: 'open-task', value: taskId }]
      };
    }

    if (target === 'ssot' || target === 'ssot_object' || target === 'object') {
      var cSsot = window.LaconioSSOTCore;
      var foundObj = null;
      if (cSsot && srv) {
        var sReg = cSsot.ensureRegistry(srv);
        foundObj = cSsot.findObjectByIdOrKey(sReg, value);
        if (!foundObj && value) {
          var vLow = value.toLowerCase();
          foundObj = (sReg.objects || []).find(function (o) {
            return o && (String(o.name).toLowerCase().indexOf(vLow) !== -1 || String(o.key).toLowerCase().indexOf(vLow) !== -1);
          }) || null;
        }
      }
      var objId = foundObj ? foundObj.id : value;
      if (typeof bridge.openSsotObject === 'function') {
        bridge.openSsotObject(objId || null);
      } else if (typeof bridge.openSpecialView === 'function') {
        bridge.openSpecialView('ssot-hub');
      }
      return {
        ok: true,
        summary: 'Открыт объект SSOT «' + (foundObj ? foundObj.name : (objId || 'Реестр')) + '».',
        data: { target: 'ssot', id: objId || null },
        actions: [{ label: 'SSOT: ' + (foundObj ? foundObj.name : 'Реестр'), action: 'open-ssot', value: objId || '' }]
      };
    }

    if (target === 'kb' || target === 'article' || target === 'kb_article') {
      var articles = (srv && srv.knowledgeBase && Array.isArray(srv.knowledgeBase.articles))
        ? srv.knowledgeBase.articles
        : [];
      var art = articles.find(function (a) {
        return a && (String(a.id).toLowerCase() === value.toLowerCase() || String(a.title).toLowerCase().indexOf(value.toLowerCase()) !== -1);
      });
      var artId = art ? art.id : value || (articles[0] ? articles[0].id : '');
      if (!artId) {
        return { ok: false, summary: 'Статья Базы знаний не найдена.', data: null, actions: [] };
      }
      if (typeof bridge.openKbArticle === 'function') {
        bridge.openKbArticle(artId);
      }
      return {
        ok: true,
        summary: 'Открыта статья БЗ «' + (art ? art.title : artId) + '».',
        data: { target: 'kb', id: artId },
        actions: [{ label: 'БЗ: ' + (art ? art.title.split('—')[0].trim() : artId), action: 'open-kb', value: artId }]
      };
    }

    if (target === 'branch' || target === 'board' || target === 'list') {
      var branches = collectBranches(srv);
      var found = branches.find(function (b) {
        return String(b.branch.id).toLowerCase() === value.toLowerCase() ||
          String(b.branch.name).toLowerCase().indexOf(value.toLowerCase()) !== -1;
      });
      var branchId = found ? found.branch.id : value;
      if (!branchId) {
        return { ok: false, summary: 'Ветка/доска не найдена.', data: null, actions: [] };
      }
      if (typeof bridge.openBranch === 'function') {
        bridge.openBranch(branchId);
      }
      return {
        ok: true,
        summary: 'Открыта доска «' + (found ? found.branch.name : branchId) + '».',
        data: { target: 'branch', id: branchId },
        actions: [{ label: found ? found.branch.name : branchId, action: 'open-branch', value: branchId }]
      };
    }

    return {
      ok: false,
      summary: 'Неизвестная цель навигации: «' + targetRaw + '».',
      data: { supportedViews: SPECIAL_VIEWS },
      actions: []
    };
  }

  function toolGenerateImagePlaceholder(args) {
    var prompt = String((args && args.prompt) || '').trim();
    if (!prompt) {
      return { ok: false, summary: 'Не указан промпт для генерации изображения.', data: null, actions: [] };
    }
    return {
      ok: true,
      summary: 'Запрос генерации изображения подготовлен: «' + prompt.slice(0, 80) + '».',
      data: {
        prompt: prompt,
        aspect_ratio: (args && args.aspect_ratio) || '1:1',
        pending_async: true
      },
      actions: []
    };
  }

  // --------------------------------------------------------------------------
  // Unified Tool Executor (defensive, never throws)
  // --------------------------------------------------------------------------

  function toolListSsotObjects(args) {
    var c = window.LaconioSSOTCore;
    var srv = getActiveServerSafe();
    if (!c || !srv) return { ok: false, summary: 'SSOT Core недоступен.', data: null, actions: [] };
    var reg = c.ensureRegistry(srv);
    var cat = args.category ? String(args.category).trim().toLowerCase() : '';
    var q = args.query ? String(args.query).trim().toLowerCase() : '';
    var rows = reg.objects.filter(function (o) {
      if (cat && o.category !== cat) return false;
      if (q) {
        var hay = (o.name + ' ' + o.key + ' ' + (o.description || '') + ' ' + (o.tags || []).join(' ')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).map(function (o) {
      return {
        id: o.id,
        key: o.key,
        name: o.name,
        category: o.category,
        version: o.version,
        fieldsCount: (o.fields || []).length,
        configTarget: o.configTarget || null
      };
    });
    return {
      ok: true,
      summary: 'Найдено объектов SSOT: ' + rows.length,
      data: { objects: rows },
      actions: []
    };
  }

  function toolGetSsotSmartContext(args) {
    var c = window.LaconioSSOTCore;
    var srv = getActiveServerSafe();
    if (!c || !srv) return { ok: false, summary: 'SSOT Core недоступен.', data: null, actions: [] };
    var res = c.buildSmartAiContext(srv, {
      query: args.query,
      objectKey: args.objectKey,
      objectId: args.objectId,
      depth: args.depth
    });
    var tm = res.tokenMetrics || {};
    return {
      ok: true,
      summary: 'Умный граф-контекст BFS готов: объектов ' + (tm.includedObjects || 0) + '/' + (tm.totalObjects || 0) + ', статей БЗ ' + (tm.includedArticles || 0) + ', экономия токенов ~' + (tm.savedPercent || 0) + '%.',
      data: res,
      actions: []
    };
  }

  function toolPreviewSsotImpact(args) {
    var c = window.LaconioSSOTCore;
    var srv = getActiveServerSafe();
    if (!c || !srv) return { ok: false, summary: 'SSOT Core недоступен.', data: null, actions: [] };
    var res = c.applyMutation(srv, {
      objectKey: args.objectKey || args.objectId,
      fieldUpdates: args.fieldUpdates || {},
      reason: args.reason || 'AI Impact Preview',
      dryRun: true
    });
    if (!res.ok) return { ok: false, summary: res.error || 'Ошибка предпросмотра.', data: null, actions: [] };
    var pv = res.preview || {};
    return {
      ok: true,
      summary: 'Предпросмотр влияния: прямых ' + (pv.directChanges || []).length + ', формул ' + (pv.computedUpdates || []).length + ', прямых БЗ ' + (pv.kbDirectRefsUpdated || []).length + ', смысловых ревью ' + (pv.semanticImpacts || []).length + '.',
      data: pv,
      actions: []
    };
  }

  function parseJsonObjectSafe(raw) {
    if (!raw) return {};
    if (typeof raw === 'object' && !Array.isArray(raw)) return raw;
    if (typeof raw === 'string') {
      try {
        var parsed = JSON.parse(raw);
        return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
      } catch (_) {
        return {};
      }
    }
    return {};
  }

  function parseJsonArraySafe(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (typeof raw === 'string') {
      try {
        var parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch (_) {
        return [];
      }
    }
    return [];
  }

  function toolUpdateSsotObject(args) {
    var c = window.LaconioSSOTCore;
    var srv = getActiveServerSafe();
    if (!c || !srv) return { ok: false, summary: 'SSOT Core недоступен.', data: null, actions: [] };
    var updates = parseJsonObjectSafe(args.fieldUpdates != null ? args.fieldUpdates : args.field_updates_json);
    var res = c.applyMutation(srv, {
      objectKey: args.objectKey || args.object_key || args.objectId || args.object_id,
      fieldUpdates: updates,
      reason: args.reason || 'Обновление через Antigravity AI',
      actor: 'Antigravity AI',
      actorType: 'ai',
      createVaultBackup: Boolean(args.createVaultBackup != null ? args.createVaultBackup : args.create_vault_backup)
    });
    if (!res.ok) return { ok: false, summary: res.error || 'Ошибка обновления объекта.', data: null, actions: [] };
    if (res.noChanges) return { ok: true, summary: 'Значения не изменились.', data: res, actions: [] };
    var cs = res.changeSet;
    var imp = res.impact || {};
    persistAndRender('SSOT обновлён (' + cs.objectName + '): формул ' + (imp.computedUpdates || []).length + ', ревью ' + (imp.semanticImpacts || []).length, 'success');
    return {
      ok: true,
      summary: 'Объект ' + cs.objectName + ' обновлён (ChangeSet ' + cs.id + '). Пересчитано формул: ' + (imp.computedUpdates || []).length + ', прямых БЗ: ' + (imp.kbDirectRefsUpdated || []).length + ', добавлено в ревью: ' + (imp.semanticImpacts || []).length + '.',
      data: { changeSetId: cs.id, impact: imp },
      actions: [{ label: 'Открыть ' + cs.objectName, action: 'open-ssot', value: cs.objectId }]
    };
  }

  function toolCreateSsotObject(args) {
    var c = window.LaconioSSOTCore;
    var srv = getActiveServerSafe();
    if (!c || !srv) return { ok: false, summary: 'SSOT Core недоступен.', data: null, actions: [] };
    var payload = Object.assign({}, args || {}, {
      configFile: args.configFile || args.config_file || '',
      configSection: args.configSection || args.config_section || '',
      fields: parseJsonArraySafe(args.fields != null ? args.fields : args.fields_json)
    });
    var res = c.createObject(srv, payload, 'Antigravity AI');
    if (!res.ok) return { ok: false, summary: res.error || 'Ошибка создания объекта.', data: null, actions: [] };
    persistAndRender('Создан объект SSOT: ' + res.object.name, 'success');
    return {
      ok: true,
      summary: 'Создан объект SSOT «' + res.object.name + '» ({{' + res.object.key + '}}).',
      data: res.object,
      actions: [{ label: 'Открыть ' + res.object.name, action: 'open-ssot', value: res.object.id }]
    };
  }

  function toolListSsotReviews(args) {
    var c = window.LaconioSSOTCore;
    var srv = getActiveServerSafe();
    if (!c || !srv) return { ok: false, summary: 'SSOT Core недоступен.', data: null, actions: [] };
    var reg = c.ensureRegistry(srv);
    var st = args.status || 'pending';
    var items = (reg.reviewQueue || []).filter(function (r) {
      return st === 'all' ? true : r.status === st;
    }).slice(0, 20);
    return {
      ok: true,
      summary: 'Найдено элементов ревью (' + st + '): ' + items.length,
      data: { reviews: items },
      actions: []
    };
  }

  function toolResolveSsotReview(args) {
    var c = window.LaconioSSOTCore;
    var srv = getActiveServerSafe();
    if (!c || !srv) return { ok: false, summary: 'SSOT Core недоступен.', data: null, actions: [] };
    var res = c.resolveReview(srv, args.reviewId, args.status || 'resolved', 'Antigravity AI');
    if (!res.ok) return { ok: false, summary: res.error || 'Ревью не найдено.', data: null, actions: [] };
    persistAndRender('Статус ревью обновлён', 'success');
    return {
      ok: true,
      summary: 'Ревью ' + res.review.id + ' отмечено как ' + res.review.status + '.',
      data: res.review,
      actions: []
    };
  }

  function toolRollbackSsotChangeSet(args) {
    var c = window.LaconioSSOTCore;
    var srv = getActiveServerSafe();
    if (!c || !srv) return { ok: false, summary: 'SSOT Core недоступен.', data: null, actions: [] };
    var res = c.rollbackChangeSet(srv, args.changeSetId, 'Antigravity AI');
    if (!res.ok) return { ok: false, summary: res.error || 'Ошибка отката.', data: null, actions: [] };
    persistAndRender('Откат ChangeSet выполнен', 'success');
    return {
      ok: true,
      summary: 'Откачена транзакция ' + res.changeSetId + ': восстановлено объектов ' + res.restoredObjectsCount + ', очищено ревью ' + res.clearedReviewsCount + '.',
      data: res,
      actions: []
    };
  }

  function executeTool(name, rawArgs) {
    try {
      var toolName = normalizeToolName(name);
      var args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {};
      if (typeof rawArgs === 'string') {
        try { args = JSON.parse(rawArgs); } catch (_) { args = {}; }
      }

      switch (toolName) {
        case 'get_crm_overview':
          return toolGetCrmOverview(args);
        case 'list_tasks':
          return toolListTasks(args);
        case 'create_task':
          return toolCreateTask(args);
        case 'update_task':
          return toolUpdateTask(args);
        case 'list_kb_articles':
          return toolListKbArticles(args);
        case 'create_kb_article':
          return toolCreateKbArticle(args);
        case 'list_tickets':
          return toolListTickets(args);
        case 'create_ticket':
          return toolCreateTicket(args);
        case 'post_channel_message':
          return toolPostChannelMessage(args);
        case 'navigate_crm':
          return toolNavigateCrm(args);
        case 'generate_image':
          return toolGenerateImagePlaceholder(args);
        case 'list_ssot_objects':
          return toolListSsotObjects(args);
        case 'get_ssot_smart_context':
          return toolGetSsotSmartContext(args);
        case 'preview_ssot_impact':
          return toolPreviewSsotImpact(args);
        case 'update_ssot_object':
          return toolUpdateSsotObject(args);
        case 'create_ssot_object':
          return toolCreateSsotObject(args);
        case 'list_ssot_reviews':
          return toolListSsotReviews(args);
        case 'resolve_ssot_review':
          return toolResolveSsotReview(args);
        case 'rollback_ssot_changeset':
          return toolRollbackSsotChangeSet(args);
        default:
          return {
            ok: false,
            summary: 'Неизвестный инструмент CRM: ' + String(name || '(пусто)'),
            data: null,
            actions: []
          };
      }
    } catch (err) {
      return {
        ok: false,
        summary: 'Ошибка выполнения инструмента ' + String(name || '') + ': ' + (err && err.message ? err.message : String(err)),
        data: null,
        actions: []
      };
    }
  }

  // --------------------------------------------------------------------------
  // Compact CRM Context Snapshot (for system prompt / SDK backend)
  // --------------------------------------------------------------------------

  function buildCrmContextSnapshot() {
    try {
      var srv = getActiveServerSafe();
      var st = getStateSafe();
      var roles = getRolesSafe();
      var activeRoleObj = roles.find(function (r) { return r && r.id === st.activeRoleId; }) || null;

      if (!srv) {
        return {
          server: null,
          tasks: { total: 0, byStatus: {}, recent: [] },
          knowledgeBase: { total: 0, titles: [] },
          tickets: { total: 0, open: 0 },
          channels: []
        };
      }

      var devTasks = Array.isArray(srv.devTasks) ? srv.devTasks : [];
      var aiTasks = Array.isArray(srv.aiTasks) ? srv.aiTasks : [];
      var byStatus = { backlog: 0, in_progress: 0, ai_review: 0, done: 0 };
      for (var i = 0; i < devTasks.length; i++) {
        var s = devTasks[i] && devTasks[i].status;
        if (byStatus.hasOwnProperty(s)) byStatus[s] += 1;
      }

      var kbArticles = (srv.knowledgeBase && Array.isArray(srv.knowledgeBase.articles))
        ? srv.knowledgeBase.articles
        : [];
      var channels = collectChannels(srv);
      var branches = collectBranches(srv);
      var tStore = loadTicketsStore();
      var srvTickets = (tStore.tickets || []).filter(function (t) {
        return t && (!t.serverId || t.serverId === srv.id);
      });
      var openTickets = srvTickets.filter(function (t) { return t.status !== 'closed'; });

      var status = srv.serverStatus || {};
      var analytics = srv.serverAnalytics || {};

      return {
        server: {
          id: srv.id,
          name: srv.name,
          shortName: srv.shortName,
          host: status.host || '',
          repo: status.repo || '',
          playersOnline: status.playersOnline != null ? status.playersOnline : 0,
          maxPlayers: status.maxPlayers != null ? status.maxPlayers : 0,
          tps: status.tps != null ? status.tps : analytics.tpsCurrent || 20,
          mspt: analytics.msptCurrent != null ? analytics.msptCurrent : null,
          mcpConnected: Boolean(status.mcpConnected)
        },
        activeRole: activeRoleObj ? activeRoleObj.name : (st.activeRoleId || null),
        activeView: st.specialView || st.activeBranchId || null,
        tasks: {
          total: devTasks.length,
          aiTasksTotal: aiTasks.length,
          byStatus: byStatus,
          recent: devTasks.slice(0, 8).map(function (t) {
            return {
              id: t.id,
              code: t.code || t.id,
              title: t.title,
              status: t.status,
              priority: t.priority
            };
          })
        },
        knowledgeBase: (function () {
          var kbCats = (srv.knowledgeBase && Array.isArray(srv.knowledgeBase.categories)) ? srv.knowledgeBase.categories : [];
          var catMap = {};
          for (var ci = 0; ci < kbCats.length; ci++) {
            if (kbCats[ci] && kbCats[ci].id) catMap[kbCats[ci].id] = kbCats[ci];
          }
          var aiVisible = kbArticles.filter(function (a) {
            if (!a) return false;
            var pol = window.LaconioKnowledgeBase && typeof window.LaconioKnowledgeBase.getAiAccessPolicy === 'function'
              ? window.LaconioKnowledgeBase.getAiAccessPolicy(a, catMap[a.categoryId])
              : (a.aiAccess || (catMap[a.categoryId] && catMap[a.categoryId].defaultAiAccess) || 'allow');
            return pol !== 'deny';
          });
          return {
            total: kbArticles.length,
            aiAccessible: aiVisible.length,
            aiRestricted: kbArticles.length - aiVisible.length,
            titles: aiVisible.slice(0, 12).map(function (a) {
              return {
                id: a.id,
                title: a.title,
                categoryId: a.categoryId || 'mechanics',
                status: a.status || 'published',
                priority: a.priority || 'medium',
                aiAccess: a.aiAccess || 'allow'
              };
            })
          };
        })(),
        tickets: {
          total: srvTickets.length,
          open: openTickets.length,
          urgent: openTickets.filter(function (t) { return t.priority === 'urgent'; }).length,
          recent: openTickets.slice(0, 5).map(function (t) {
            return { id: t.id, subject: t.subject, priority: t.priority, status: t.status };
          })
        },
        channels: channels.slice(0, 12).map(function (c) {
          return { id: c.id, name: c.name, kind: c.kind || 'text' };
        }),
        branches: branches.slice(0, 12).map(function (b) {
          return { id: b.branch.id, name: b.branch.name, type: b.branch.type };
        }),
        ssot: (function () {
          var c = window.LaconioSSOTCore;
          if (!c) return null;
          var reg = c.ensureRegistry(srv);
          return {
            totalObjects: reg.objects.length,
            pendingReviews: c.getPendingReviewCount(srv),
            recentChangeSets: (reg.changeSets || []).length,
            objectKeys: reg.objects.slice(0, 20).map(function (o) { return o.key; }),
            hint: 'Для точечного контекста и экономии токенов вызывай get_ssot_smart_context.'
          };
        })()
      };
    } catch (_) {
      return {
        server: null,
        tasks: { total: 0, byStatus: {}, recent: [] },
        knowledgeBase: { total: 0, titles: [] },
        tickets: { total: 0, open: 0 },
        channels: []
      };
    }
  }

  function buildBackendSsotPayload() {
    try {
      var c = window.LaconioSSOTCore;
      var srv = getActiveServerSafe();
      if (!c || !srv) return null;
      var reg = c.ensureRegistry(srv);
      var kbScan = c.scanKbReferences(srv);
      var kbCats = (srv.knowledgeBase && Array.isArray(srv.knowledgeBase.categories)) ? srv.knowledgeBase.categories : [];
      var catMap = {};
      for (var ci = 0; ci < kbCats.length; ci++) {
        if (kbCats[ci] && kbCats[ci].id) catMap[kbCats[ci].id] = kbCats[ci];
      }
      var kbRaw = (srv.knowledgeBase && Array.isArray(srv.knowledgeBase.articles)) ? srv.knowledgeBase.articles : [];
      var kbArticles = [];
      for (var ai = 0; ai < kbRaw.length; ai++) {
        var art = kbRaw[ai];
        if (!art || !art.id) continue;
        var pol = (window.LaconioKnowledgeBase && typeof window.LaconioKnowledgeBase.getAiAccessPolicy === 'function')
          ? window.LaconioKnowledgeBase.getAiAccessPolicy(art, catMap[art.categoryId])
          : (art.aiAccess || (catMap[art.categoryId] && catMap[art.categoryId].defaultAiAccess) || 'allow');
        if (pol === 'deny') {
          kbArticles.push({ id: art.id, title: '', status: art.status || 'published', aiAccess: 'deny' });
          continue;
        }
        var item = {
          id: art.id,
          title: art.title || '',
          status: art.status || 'published',
          aiAccess: pol,
          summary: c.resolveTokensInText(srv, art.summary || '')
        };
        if (pol === 'allow') {
          var plain = (window.LaconioKnowledgeBase && typeof window.LaconioKnowledgeBase.extractArticlePlainText === 'function')
            ? window.LaconioKnowledgeBase.extractArticlePlainText(art)
            : (art.summary || '');
          plain = c.resolveTokensInText(srv, plain || '');
          item.excerpt = plain.length > 1200 ? (plain.slice(0, 1200) + '…') : plain;
        }
        kbArticles.push(item);
      }

      return {
        objects: (reg.objects || []).map(function (o) {
          return {
            id: o.id,
            key: o.key,
            name: o.name,
            category: o.category,
            status: o.status,
            version: o.version || 1,
            description: o.description || '',
            tags: Array.isArray(o.tags) ? o.tags : [],
            configTarget: o.configTarget || null,
            fields: (o.fields || []).map(function (f) {
              return {
                key: f.key,
                label: f.label || f.key,
                type: f.type || 'string',
                value: f.value,
                unit: f.unit || '',
                formula: f.formula || '',
                yamlKey: f.yamlKey || f.key
              };
            })
          };
        }),
        relations: Array.isArray(reg.relations) ? reg.relations : [],
        reviewQueue: (reg.reviewQueue || []).slice(0, 50),
        changeSets: (reg.changeSets || []).slice(0, 20).map(function (cs) {
          return {
            id: cs.id,
            timestamp: cs.timestamp,
            actor: cs.actor,
            actorType: cs.actorType,
            reason: cs.reason,
            objectId: cs.objectId,
            objectKey: cs.objectKey,
            objectName: cs.objectName,
            rolledBack: Boolean(cs.rolledBack),
            directChanges: cs.directChanges || [],
            computedUpdates: cs.computedUpdates || [],
            semanticTargets: cs.semanticTargets || []
          };
        }),
        kbArticles: kbArticles,
        kbRefsByObjectKey: kbScan.byObjectKey || {}
      };
    } catch (_) {
      return null;
    }
  }

  // --------------------------------------------------------------------------
  // Public Global Export
  // --------------------------------------------------------------------------

  window.LaconioAICrmTools = {
    connectBridge: connectBridge,
    getBridge: getBridge,
    getGeminiToolDeclarations: getGeminiToolDeclarations,
    executeTool: executeTool,
    buildCrmContextSnapshot: buildCrmContextSnapshot,
    buildBackendSsotPayload: buildBackendSsotPayload,
    normalizeToolName: normalizeToolName
  };
})();
