(function () {
  const srvLaconioRpg = {
    id: "srv-laconio-rpg",
    name: "Laconio Paxmain (Сервер 1)",
    shortName: "Laconio Paxmain",
    badge: "Основной",
    color: "#7b68ee",
    serverStatus: {
      host: "localhost:25565",
      repo: "laconio-rpg-server (main)",
      playersOnline: 78,
      maxPlayers: 150,
      tps: 19.86,
      mcpConnected: true,
      localPath: "C:\\Servers\\LaconioRPG\\plugins\\",
      syncState: "Repo Synced • MCP Active"
    },
    serverAnalytics: {
      tpsCurrent: 19.86,
      tpsTarget: 20.0,
      msptCurrent: 18.4,
      msptMax: 50.0,
      playersOnline: 78,
      playersMax: 150,
      peakToday: 94,
      newPlayersToday: 19,
      retention7d: "64%",
      ramUsedGb: 6.4,
      ramMaxGb: 12.0,
      cpuPercent: 41,
      diskUsedGb: 34.2,
      diskMaxGb: 80.0,
      uptime: "6д 14ч 22м",
      avgPingMs: 28,
      chunksLoaded: 4820,
      entitiesCount: 2914,
      activeSystemsLabel: "142 активных завода",
      history24h: [
        { time: "00:00", tps: 20.0, mspt: 11.2, online: 34 },
        { time: "02:00", tps: 20.0, mspt: 9.8, online: 22 },
        { time: "04:00", tps: 20.0, mspt: 8.9, online: 15 },
        { time: "06:00", tps: 20.0, mspt: 9.4, online: 19 },
        { time: "08:00", tps: 19.98, mspt: 12.1, online: 38 },
        { time: "10:00", tps: 19.92, mspt: 15.6, online: 56 },
        { time: "12:00", tps: 19.74, mspt: 21.8, online: 72 },
        { time: "14:00", tps: 18.35, mspt: 44.6, online: 94 },
        { time: "16:00", tps: 19.65, mspt: 24.2, online: 86 },
        { time: "18:00", tps: 19.81, mspt: 19.5, online: 82 },
        { time: "20:00", tps: 19.84, mspt: 18.9, online: 80 },
        { time: "Сейчас", tps: 19.86, mspt: 18.4, online: 78 }
      ],
      tickConsumers: [
        {
          id: "tc-factories",
          name: "Factories (Конвейеры и Прессы)",
          category: "Плагин механик",
          sharePercent: 38,
          mspt: 7.0,
          status: "warn",
          note: "Пик 48 мс на чанке «Железный Бастион» (>40 активных заводов)",
          linkedKbId: "kb-factories",
          linkedDevCode: "DEV-102"
        },
        {
          id: "tc-world",
          name: "Paper World & Chunk Ticking",
          category: "Ядро сервера",
          sharePercent: 24,
          mspt: 4.4,
          status: "ok",
          note: "4 820 активных чанков, дистанция симуляции 7",
          linkedKbId: null,
          linkedDevCode: null
        },
        {
          id: "tc-culinary",
          name: "CulinaryCore (Станции и баффы)",
          category: "Плагин механик",
          sharePercent: 14,
          mspt: 2.6,
          status: "ok",
          note: "64 активных котла и печей, таймеры ферментации в норме",
          linkedKbId: "kb-cooking",
          linkedDevCode: "DEV-107"
        },
        {
          id: "tc-clans",
          name: "LaconioClans & SiegeRegions",
          category: "Кланы и ивенты",
          sharePercent: 11,
          mspt: 2.0,
          status: "ok",
          note: "Проверка границ 28 клановых территорий",
          linkedKbId: "kb-event-citadel",
          linkedDevCode: "DEV-103"
        },
        {
          id: "tc-entities",
          name: "Entity AI & Hoppers",
          category: "Сущности",
          sharePercent: 9,
          mspt: 1.7,
          status: "ok",
          note: "2 914 сущностей, лимит мобов на чанк соблюдается",
          linkedKbId: null,
          linkedDevCode: null
        },
        {
          id: "tc-mcp",
          name: "Antigravity MCP Bridge",
          category: "Интеграция",
          sharePercent: 4,
          mspt: 0.7,
          status: "ok",
          note: "Стриминг телеметрии, hot-reload и авто-синк БЗ",
          linkedKbId: "kb-concept",
          linkedDevCode: "DEV-105"
        }
      ],
      plugins: [
        {
          name: "Factories",
          version: "2.4.1-SNAPSHOT",
          status: "warn",
          repoPath: "plugins/Factories/",
          lastCommit: "e19f02a",
          syncedWithKb: true
        },
        {
          name: "CulinaryCore",
          version: "1.8.3",
          status: "active",
          repoPath: "plugins/CulinaryCore/",
          lastCommit: "9e1b33f",
          syncedWithKb: true
        },
        {
          name: "LaconioClans",
          version: "3.1.0",
          status: "active",
          repoPath: "plugins/LaconioClans/",
          lastCommit: "77a2bc0",
          syncedWithKb: true
        },
        {
          name: "AntigravityMCP",
          version: "0.9.4",
          status: "active",
          repoPath: "plugins/AntigravityMCP/",
          lastCommit: "c72e41b",
          syncedWithKb: true
        },
        {
          name: "EconomyVaultBridge",
          version: "1.2.0",
          status: "active",
          repoPath: "plugins/EconomyVaultBridge/",
          lastCommit: "4c98e12",
          syncedWithKb: false
        }
      ],
      consoleLogs: [
        { time: "14:54:12", level: "INFO", source: "Paper", message: "Онлайн: 78/150 | TPS: 19.86 | MSPT: 18.4ms | Чанки: 4820" },
        { time: "14:48:03", level: "MCP", source: "AntigravityMCP", message: "Отправлен алерт профайлера по чанку (-142, 88) в задачу DEV-102" },
        { time: "14:42:19", level: "GIT", source: "KB-Sync", message: "Коммит 9e1b33f: синхронизирован слот ферментации в kb-cooking (DEV-107)" },
        { time: "14:31:45", level: "WARN", source: "Factories", message: "Чанк (-142, 88) «Железный Бастион»: 43 активных узла (рекомендуемый лимит 24), тик-тайм 44.6ms" },
        { time: "14:15:08", level: "INFO", source: "CulinaryCore", message: "Загружена YAML-схема stations/fermentation.yml (ожидает аппрува в DEV-107)" },
        { time: "14:02:51", level: "GIT", source: "Claude-Agent", message: "Ветка fix/press-output-lock (e19f02a): добавлена атомарная блокировка вывода Пресса Т2" },
        { time: "13:58:10", level: "ERR", source: "Factories", message: "Обнаружена попытка конкурентной выгрузки Пресса Т2 двумя воронками — заблокировано патчем DEV-104" },
        { time: "13:40:00", level: "MCP", source: "TicketBridge", message: "Агрегировано 14 жалоб игроков на рецепт «Усиленного стального каркаса» -> DEV-101" }
      ]
    },
    spaces: [
      {
        id: "dev",
        name: "Разработка и сервер",
        shortLetter: "Р",
        color: "#7b68ee",
        iconType: "icon",
        iconValue: "code",
        icon: "terminal",
        description: "Инженерный контур локального сервера, задачи людей и MCP, изолированный раздел ИИ-Агента.",
        permissions: {
          owner: "edit",
          partner: "view",
          coder: "edit",
          designer: "view",
          moderator: "none"
        },
        userOverrides: [
          { userId: "u-dmitry", access: "comment" }
        ],
        lists: [
          {
            id: "list-rpg-sprint",
            name: "Спринт и релизы",
            type: "dev-board",
            icon: "rocket",
            badge: "Спринт",
            description: "Прямой лист спринта и релизов без вложенной папки — задачи текущего патча Laconio Paxmain.",
            permissions: {
              owner: "edit",
              partner: "comment",
              coder: "edit",
              designer: "view",
              moderator: "none"
            },
            userOverrides: []
          }
        ],
        folders: [
          {
            id: "f-dev-tasks",
            name: "Задачи",
            permissions: {
              owner: "edit",
              partner: "comment",
              coder: "edit",
              designer: "view",
              moderator: "none"
            },
            userOverrides: [],
            lists: [
              {
                id: "b-dev-board",
                name: "Задачи",
                type: "dev-board",
                icon: "square-check",
                badge: "Люди + MCP",
                description: "Главная канбан-борда команды. ИИ-агенты не могут закрывать задачи без явного одобрения разработчика.",
                permissions: {
                  owner: "edit",
                  partner: "comment",
                  coder: "edit",
                  designer: "view",
                  moderator: "none"
                },
                userOverrides: []
              },
              {
                id: "b-ai-board",
                name: "ИИ-Агент",
                type: "ai-board",
                icon: "sparkles",
                badge: "Изолировано",
                description: "Отдельные тематические доски для автономных задач Gemini, Claude и GPT — не засоряют борду людей.",
                permissions: {
                  owner: "edit",
                  partner: "view",
                  coder: "edit",
                  designer: "none",
                  moderator: "none"
                },
                userOverrides: []
              },
              {
                id: "b-mcp-inbox",
                name: "MCP-входящие",
                type: "dev-board",
                icon: "plug",
                badge: "MCP",
                filterTag: "mcp",
                description: "Задачи, автоматически поступающие по MCP из профайлера сервера, IDE и тикетов игроков.",
                permissions: {
                  owner: "edit",
                  partner: "view",
                  coder: "edit",
                  designer: "none",
                  moderator: "none"
                },
                userOverrides: []
              }
            ]
          },
          {
            id: "f-dev-ops",
            name: "Операции и связь",
            permissions: {
              owner: "edit",
              partner: "edit",
              coder: "edit",
              designer: "comment",
              moderator: "none"
            },
            userOverrides: [],
            lists: [
              {
                id: "b-team-chat",
                name: "Чат команды и Antigravity",
                type: "chat",
                icon: "message",
                badge: "Live",
                description: "Рабочий канал разработчиков, геймдизайнеров и встроенного локального ИИ-агента.",
                permissions: {
                  owner: "edit",
                  partner: "edit",
                  coder: "edit",
                  designer: "comment",
                  moderator: "none"
                },
                userOverrides: [
                  { userId: "u-maksim", access: "comment" }
                ]
              }
            ]
          }
        ]
      },
      {
        id: "knowledge",
        name: "База знаний сервера",
        shortLetter: "Б",
        color: "#10b981",
        iconType: "icon",
        iconValue: "book",
        icon: "book",
        description: "Живая документация механик, ивентов и концепции с авто-синхронизацией из репозитория.",
        permissions: {
          owner: "edit",
          partner: "edit",
          coder: "edit",
          designer: "comment",
          moderator: "view"
        },
        userOverrides: [
          { userId: "u-alina", access: "edit" }
        ],
        folders: [
          {
            id: "f-kb-mechanics",
            name: "Механики и системы",
            permissions: {
              owner: "edit",
              partner: "comment",
              coder: "edit",
              designer: "comment",
              moderator: "view"
            },
            userOverrides: [],
            lists: [
              {
                id: "b-kb-factories",
                name: "Заводы крафта и рецепты",
                type: "kb",
                articleId: "kb-factories",
                kbCategory: "mechanics",
                icon: "cog",
                badge: "Авто-синк",
                description: "Полная спецификация заводов, материалов, станций и живая таблица рецептов.",
                permissions: {
                  owner: "edit",
                  partner: "comment",
                  coder: "edit",
                  designer: "comment",
                  moderator: "view"
                },
                userOverrides: []
              },
              {
                id: "b-kb-cooking",
                name: "Плагин на готовку",
                type: "kb",
                articleId: "kb-cooking",
                kbCategory: "mechanics",
                icon: "flame",
                badge: "CulinaryCore",
                description: "Механика кулинарии, ингредиентов и API-слот ферментации для будущих систем.",
                permissions: {
                  owner: "edit",
                  partner: "comment",
                  coder: "edit",
                  designer: "comment",
                  moderator: "view"
                },
                userOverrides: []
              }
            ]
          },
          {
            id: "f-kb-chronicle",
            name: "Хроника и комьюнити",
            permissions: {
              owner: "edit",
              partner: "edit",
              coder: "comment",
              designer: "edit",
              moderator: "comment"
            },
            userOverrides: [],
            lists: [
              {
                id: "b-kb-events",
                name: "Ивенты и история",
                type: "kb",
                articleId: "kb-event-citadel",
                kbCategory: "events",
                icon: "calendar",
                badge: "Хроника",
                description: "Архив серверных событий: даты, онлайн, цели, итоги и уроки для команды и ИИ.",
                permissions: {
                  owner: "edit",
                  partner: "edit",
                  coder: "view",
                  designer: "edit",
                  moderator: "comment"
                },
                userOverrides: []
              },
              {
                id: "b-kb-concept",
                name: "Концепция и боли игроков",
                type: "kb",
                articleId: "kb-concept",
                kbCategory: "concept",
                icon: "compass",
                badge: "Контекст ИИ",
                description: "Философия проекта, портрет аудитории и история прошлых проблем баланса.",
                permissions: {
                  owner: "edit",
                  partner: "edit",
                  coder: "comment",
                  designer: "comment",
                  moderator: "comment"
                },
                userOverrides: []
              }
            ]
          }
        ]
      },
      {
        id: "design",
        name: "Дизайн и ивенты",
        shortLetter: "Д",
        color: "#ec4899",
        iconType: "icon",
        iconValue: "palette",
        icon: "palette",
        description: "Карты, сценарии сезонных событий, визуальные ассеты и награды для игроков.",
        permissions: {
          owner: "edit",
          partner: "comment",
          coder: "view",
          designer: "edit",
          moderator: "comment"
        },
        userOverrides: [],
        folders: [
          {
            id: "f-design-events",
            name: "Подготовка ивентов",
            permissions: {
              owner: "edit",
              partner: "comment",
              coder: "view",
              designer: "edit",
              moderator: "comment"
            },
            userOverrides: [],
            lists: [
              {
                id: "b-design-board",
                name: "Задачи дизайна и арен",
                type: "dev-board",
                icon: "square-check",
                badge: "Дизайн",
                spaceFilter: "design",
                description: "Трекер постройки ивент-арен, текстурпаков и наград.",
                permissions: {
                  owner: "edit",
                  partner: "comment",
                  coder: "view",
                  designer: "edit",
                  moderator: "comment"
                },
                userOverrides: []
              },
              {
                id: "b-design-harvest",
                name: "Разбор «Ярмарки Урожая»",
                type: "kb",
                articleId: "kb-event-harvest",
                kbCategory: "events",
                icon: "calendar",
                badge: "Ивент",
                description: "Сценарий и статистика осеннего ивента по тестированию CulinaryCore.",
                permissions: {
                  owner: "edit",
                  partner: "comment",
                  coder: "view",
                  designer: "edit",
                  moderator: "comment"
                },
                userOverrides: []
              }
            ]
          }
        ]
      },
      {
        id: "community",
        name: "Модерация и жалобы",
        shortLetter: "М",
        color: "#3b82f6",
        iconType: "icon",
        iconValue: "shield",
        icon: "shield",
        description: "Тикеты игроков, эскалация жалоб на баланс и оперативная связь модераторов.",
        permissions: {
          owner: "edit",
          partner: "edit",
          coder: "view",
          designer: "none",
          moderator: "edit"
        },
        userOverrides: [
          { userId: "u-maksim", access: "edit" }
        ],
        folders: [
          {
            id: "f-mod-queue",
            name: "Обратная связь игроков",
            permissions: {
              owner: "edit",
              partner: "edit",
              coder: "view",
              designer: "none",
              moderator: "edit"
            },
            userOverrides: [],
            lists: [
              {
                id: "b-mod-tickets",
                name: "Жалобы и тикеты баланса",
                type: "dev-board",
                icon: "shield",
                badge: "Модерация",
                spaceFilter: "community",
                description: "Обращения комьюнити по несправедливым крафтам, экономике и нарушениям.",
                permissions: {
                  owner: "edit",
                  partner: "edit",
                  coder: "view",
                  designer: "none",
                  moderator: "edit"
                },
                userOverrides: []
              },
              {
                id: "b-mod-chat",
                name: "Канал модераторов",
                type: "chat",
                icon: "message",
                badge: "Комьюнити",
                description: "Обсуждение тикетов и передача системных проблем команде разработки.",
                permissions: {
                  owner: "edit",
                  partner: "edit",
                  coder: "view",
                  designer: "none",
                  moderator: "edit"
                },
                userOverrides: []
              }
            ]
          }
        ]
      }
    ],

    devTasks: [
      {
        id: "dev-101",
        code: "DEV-101",
        title: "Перебалансировать крафт «Усиленного стального каркаса» в Заводе",
        description: "Игроки массово жалуются в тикетах, что текущий рецепт в Гидравлическом прессе Т2 (12× Титановая пластина + 32× Коксующийся уголь) требует 4 часа фарма ради одного узла. Нужно снизить стоимость и синхронизировать таблицу в Базе знаний.",
        status: "backlog",
        priority: "critical",
        branchId: "b-dev-board",
        spaceId: "dev",
        source: "human",
        assigneeId: "u-ivan",
        aiProposal: null,
        permissions: {
          owner: "edit",
          partner: "comment",
          coder: "edit",
          designer: "view",
          moderator: "comment"
        },
        userOverrides: [],
        tags: ["баланс", "заводы", "жалобы-игроков"],
        subtasks: [
          {
            id: "st-101-1",
            code: "DEV-101.1",
            title: "Снизить расход Титана и Угля в plugins/Factories/recipes.yml",
            done: false,
            assigneeId: "u-ivan",
            linkedKbId: "kb-factories"
          },
          {
            id: "st-101-2",
            code: "DEV-101.2",
            title: "Проверить экономический эффект для малых кланов и синкнуть БЗ",
            done: false,
            assigneeId: "u-dmitry",
            linkedKbId: "kb-concept"
          }
        ],
        comments: [
          {
            authorId: "u-maksim",
            time: "Сегодня, 11:20",
            text: "За последние сутки пришло 14 тикетов от средних кланов — все упираются в титан для стального каркаса."
          },
          {
            authorId: "u-alexey",
            time: "Сегодня, 11:45",
            text: "Давайте прогоним правку через локального ИИ-агента, но закрываем только после проверки цифр Иваном."
          }
        ],
        linkedKbIds: ["kb-factories", "kb-concept"]
      },
      {
        id: "dev-102",
        code: "DEV-102",
        title: "Устранить просадку TPS при работе >40 Заводов в одном чанке",
        description: "Профайлер сервера на localhost:25565 прислал алерт через MCP: тик-тайм вырос до 48 мс на клановой базе «Железный Бастион» из-за синхронной проверки инвентарей конвейеров.",
        status: "in_progress",
        priority: "high",
        branchId: "b-mcp-inbox",
        spaceId: "dev",
        source: "mcp",
        assigneeId: "u-sergey",
        aiProposal: null,
        permissions: {
          owner: "edit",
          partner: "view",
          coder: "edit",
          designer: "none",
          moderator: "none"
        },
        userOverrides: [],
        tags: ["производительность", "tps", "mcp-alert"],
        subtasks: [
          {
            id: "st-102-1",
            code: "DEV-102.1",
            title: "Кэширование соседних воронок раз в 10 тиков",
            done: true,
            assigneeId: "u-sergey",
            linkedKbId: "kb-factories"
          },
          {
            id: "st-102-2",
            code: "DEV-102.2",
            title: "Нагрузочный тест на 50 активных заводах в одном чанке",
            done: false,
            assigneeId: "u-sergey",
            linkedKbId: "kb-factories"
          }
        ],
        comments: [
          {
            authorId: "u-sergey",
            time: "Сегодня, 13:10",
            text: "Перевожу кэширование соседних воронок на асинхронный снапшот раз в 10 тиков."
          }
        ],
        linkedKbIds: ["kb-factories"]
      },
      {
        id: "dev-103",
        code: "DEV-103",
        title: "Спроектировать механику «Пушка» на существующих сплавах Заводов",
        description: "Готовим новый клановый контент для следующего сезона. Важно не плодить отдельную ветку руд — все детали (ствол, каркас, титановый кожух) должны производиться на Сборочном станке Т3 из системы Заводов.",
        status: "in_progress",
        priority: "medium",
        branchId: "b-dev-board",
        spaceId: "dev",
        source: "human",
        assigneeId: "u-ivan",
        aiProposal: null,
        permissions: {
          owner: "edit",
          partner: "comment",
          coder: "edit",
          designer: "comment",
          moderator: "view"
        },
        userOverrides: [],
        tags: ["новая-фича", "пушка", "заводы"],
        subtasks: [
          {
            id: "st-103-1",
            code: "DEV-103.1",
            title: "Крафт ствола и затвора на Заводе",
            done: true,
            assigneeId: "u-ivan",
            linkedKbId: "kb-factories"
          },
          {
            id: "st-103-2",
            code: "DEV-103.2",
            title: "Рецепт боеприпасов из титана и серы",
            done: false,
            assigneeId: "u-sergey",
            linkedKbId: "kb-factories"
          },
          {
            id: "st-103-3",
            code: "DEV-103.3",
            title: "Баланс отдачи и пробития брони",
            done: false,
            assigneeId: "u-alina",
            linkedKbId: "kb-event-citadel"
          }
        ],
        comments: [
          {
            authorId: "u-alina",
            time: "Вчера, 19:05",
            text: "Модели 3D-пушки уже готовы, жду финальный список материалов из Заводов для подсказок в UI."
          }
        ],
        linkedKbIds: ["kb-factories", "kb-event-citadel"]
      },
      {
        id: "dev-104",
        code: "DEV-104",
        title: "Исправить дублирование стаков при авто-выгрузке из Пресса Т2",
        description: "MCP-мониторинг зафиксировал аномальное появление лишних стаков при одновременной разгрузке Гидравлического пресса Т2 двумя воронками. Claude Agent подготовил патч на локальном сервере и обновил черновик БЗ.",
        status: "ai_review",
        priority: "critical",
        branchId: "b-mcp-inbox",
        spaceId: "dev",
        source: "mcp",
        assigneeId: "u-ivan",
        aiProposal: {
          agentModel: "Claude Sonnet 5.5",
          summary: "Добавлена атомарная блокировка слота вывода в PressOutputHandler и тест на конкурентную выгрузку двумя конвейерами. Прогон на localhost:25565 прошёл без регрессий.",
          repoDiffSummary: "plugins/Factories/src/PressOutputHandler.kt (+18 / -6), PressOutputTest.kt (+34 / -0)",
          kbArticleId: "kb-factories",
          kbUpdatePreview: "В раздел «Гидравлический пресс Т2» добавлено ограничение пропускной способности буфера выгрузки (64 ед./тик) и защита от дублирования.",
          awaitingHumanApproval: true
        },
        permissions: {
          owner: "edit",
          partner: "view",
          coder: "edit",
          designer: "none",
          moderator: "none"
        },
        userOverrides: [],
        tags: ["дюп-фикс", "критично", "mcp", "ai-pr"],
        subtasks: [
          {
            id: "st-104-1",
            code: "DEV-104.1",
            title: "Атомарная блокировка буфера вывода Пресса Т2",
            done: true,
            assigneeId: "claude-agent",
            linkedKbId: "kb-factories"
          },
          {
            id: "st-104-2",
            code: "DEV-104.2",
            title: "Ревью и аппрув патча разработчиком перед мержем",
            done: false,
            assigneeId: "u-ivan",
            linkedKbId: "kb-factories"
          }
        ],
        comments: [
          {
            authorId: "claude-agent",
            time: "Сегодня, 14:02",
            text: "Патч применён в локальной ветке fix/press-output-lock, юнит-тесты зелёные. Жду одобрения разработчика для закрытия задачи."
          }
        ],
        linkedKbIds: ["kb-factories"]
      },
      {
        id: "dev-107",
        code: "DEV-107",
        title: "Добавить API-слот ферментации в CulinaryCore под будущий алкоголь",
        description: "Чтобы в будущем легко встроить напитки и таверны прямо в плагин на готовку без создания второго плагина, нужно вынести универсальный слот выдержки в CulinaryCore.",
        status: "ai_review",
        priority: "medium",
        branchId: "b-dev-board",
        spaceId: "dev",
        source: "human",
        assigneeId: "u-sergey",
        aiProposal: {
          agentModel: "Gemini 4 Neon",
          summary: "Реализован интерфейс FermentationStation и YAML-схема выдержки по таймеру внутри CulinaryCore. Существующие рецепты еды полностью обратно совместимы.",
          repoDiffSummary: "plugins/CulinaryCore/stations/fermentation.yml (+42 / -4), FermentationAPI.kt (+67 / -0)",
          kbArticleId: "kb-cooking",
          kbUpdatePreview: "В статье «Плагин на готовку (CulinaryCore)» задокументирована станция «Бочка ферментации» и связи для будущей фичи «Алкоголь».",
          awaitingHumanApproval: true
        },
        permissions: {
          owner: "edit",
          partner: "comment",
          coder: "edit",
          designer: "comment",
          moderator: "view"
        },
        userOverrides: [],
        tags: ["готовка", "архитектура", "ai-pr"],
        subtasks: [
          {
            id: "st-107-1",
            code: "DEV-107.1",
            title: "API-слот ферментации",
            done: true,
            assigneeId: "gemini-agent",
            linkedKbId: "kb-cooking"
          },
          {
            id: "st-107-2",
            code: "DEV-107.2",
            title: "Хук для будущей механики алкоголя",
            done: true,
            assigneeId: "gemini-agent",
            linkedKbId: "kb-cooking"
          }
        ],
        comments: [
          {
            authorId: "gemini-agent",
            time: "Сегодня, 14:40",
            text: "Связал новую схему с kb-cooking. Задача переведена на ревью — без аппрува человека закрывать не имею права."
          }
        ],
        linkedKbIds: ["kb-cooking"]
      },
      {
        id: "dev-105",
        code: "DEV-105",
        title: "Настроить авто-синхронизацию рецептов Factories в Базу знаний",
        description: "При любом коммите в plugins/Factories/recipes.yml локальный агент автоматически обновляет markdown-таблицу в БЗ и дописывает строку в журнал авто-обновлений.",
        status: "done",
        priority: "high",
        branchId: "list-rpg-sprint",
        listId: "list-rpg-sprint",
        spaceId: "dev",
        source: "human",
        assigneeId: "u-sergey",
        aiProposal: null,
        permissions: {
          owner: "edit",
          partner: "view",
          coder: "edit",
          designer: "view",
          moderator: "view"
        },
        userOverrides: [],
        tags: ["бз-синк", "инфраструктура"],
        subtasks: [],
        comments: [
          {
            authorId: "u-ivan",
            time: "Вчера, 17:30",
            text: "Проверил дифф и логи авто-обновлений — всё чисто, одобряю и закрываю."
          }
        ],
        linkedKbIds: ["kb-factories"]
      },
      {
        id: "dev-106",
        code: "DEV-106",
        title: "Сводка жалоб комьюнити на порог входа в Заводы Т2 (из канала тикетов)",
        description: "Автоматическая агрегация тикетов модерации через MCP: игроки-одиночки и малые группы жалуются на слишком резкий скачок стоимости между Доменной печью Т1 и Прессом Т2.",
        status: "backlog",
        priority: "high",
        branchId: "b-mod-tickets",
        spaceId: "community",
        source: "mcp",
        assigneeId: "u-maksim",
        aiProposal: null,
        permissions: {
          owner: "edit",
          partner: "edit",
          coder: "view",
          designer: "none",
          moderator: "edit"
        },
        userOverrides: [],
        tags: ["тикеты", "экономика", "mcp"],
        subtasks: [],
        comments: [
          {
            authorId: "u-elena",
            time: "Сегодня, 10:15",
            text: "Прикрепила 6 цитат из тикетов и ссылку на статью концепции, чтобы разработчики видели контекст."
          }
        ],
        linkedKbIds: ["kb-concept", "kb-factories"]
      },
      {
        id: "dev-108",
        code: "DEV-108",
        title: "Оформить локацию и награды для ивента «Ярмарка Урожая»",
        description: "Построить центральную площадь ярмарки, расставить дегустационные котлы CulinaryCore и подготовить визуальные титулы победителям.",
        status: "done",
        priority: "medium",
        branchId: "b-design-board",
        spaceId: "design",
        source: "human",
        assigneeId: "u-alina",
        aiProposal: null,
        permissions: {
          owner: "edit",
          partner: "comment",
          coder: "view",
          designer: "edit",
          moderator: "comment"
        },
        userOverrides: [],
        tags: ["ивент", "локация", "дизайн"],
        subtasks: [],
        comments: [
          {
            authorId: "u-alina",
            time: "28 окт, 21:00",
            text: "Ивент завершён, итоговая статистика и скриншоты занесены в Хронику Базы знаний."
          }
        ],
        linkedKbIds: ["kb-event-harvest", "kb-cooking"]
      },
      {
        id: "dev-110",
        code: "DEV-110",
        title: "Релиз патча v2.4.2: баланс титана и хотфикс Пресса Т2",
        description: "Сводный релизный чеклист текущего спринта: собрать утверждённые правки DEV-101 и DEV-104, прогнать смоук-тест на localhost:25565 и выкатить ченджлог.",
        status: "in_progress",
        priority: "high",
        branchId: "list-rpg-sprint",
        listId: "list-rpg-sprint",
        spaceId: "dev",
        source: "human",
        assigneeId: "u-alexey",
        aiProposal: null,
        permissions: {
          owner: "edit",
          partner: "comment",
          coder: "edit",
          designer: "view",
          moderator: "view"
        },
        userOverrides: [],
        tags: ["релиз", "спринт", "v2.4.2"],
        subtasks: [
          {
            id: "st-110-1",
            code: "DEV-110.1",
            title: "Проверить аппрув DEV-104 и DEV-101 перед сборкой",
            done: false,
            assigneeId: "u-ivan",
            linkedKbId: "kb-factories"
          },
          {
            id: "st-110-2",
            code: "DEV-110.2",
            title: "Опубликовать ченджлог патча для комьюнити",
            done: false,
            assigneeId: "u-maksim",
            linkedKbId: "kb-concept"
          }
        ],
        comments: [],
        linkedKbIds: ["kb-factories", "kb-concept"]
      }
    ],

    aiTasks: [
      {
        id: "ai-201",
        code: "AI-201",
        topic: "Баланс и крафты",
        title: "Анализ диспропорции затрат титана на узлах Т2–Т3",
        agentModel: "GPT",
        status: "completed",
        duration: "19 сек",
        repoCommit: "a4d910c",
        kbUpdatedTitle: "Заводы крафта — полная спецификация",
        summary: "Сравнил среднюю добычу титановой руды за час с рецептами Пресса Т2. Подтверждено завышение цены «Усиленного стального каркаса» в 2 раза.",
        linkedDevTaskCode: "DEV-101"
      },
      {
        id: "ai-202",
        code: "AI-202",
        topic: "Баланс и крафты",
        title: "Симуляция инфляции ресурсов после «Осады Цитадели»",
        agentModel: "GPT",
        status: "running",
        duration: "в процессе",
        repoCommit: null,
        kbUpdatedTitle: "Ивент «Осада Цитадели»",
        summary: "Прогоняет экономическую модель на 14 дней вперёд с учётом новых рецептов брони и клановых складов.",
        linkedDevTaskCode: "DEV-106"
      },
      {
        id: "ai-203",
        code: "AI-203",
        topic: "Синхронизация БЗ",
        title: "Авто-сверка YAML рецептов Factories с таблицей в БЗ",
        agentModel: "Gemini",
        status: "completed",
        duration: "8 сек",
        repoCommit: "c72e41b",
        kbUpdatedTitle: "Заводы крафта — полная спецификация",
        summary: "Проверены 18 рецептов в plugins/Factories/recipes.yml, исправлено расхождение времени крафта Медной обмотки (15с → 12с).",
        linkedDevTaskCode: "DEV-105"
      },
      {
        id: "ai-204",
        code: "AI-204",
        topic: "Синхронизация БЗ",
        title: "Индексация связей CulinaryCore для будущей системы напитков",
        agentModel: "Gemini",
        status: "completed",
        duration: "11 сек",
        repoCommit: "9e1b33f",
        kbUpdatedTitle: "Плагин на готовку (CulinaryCore)",
        summary: "Обновил карту зависимостей и добавил блок «Контекст для ИИ-агентов», чтобы агенты встраивали алкоголь в CulinaryCore.",
        linkedDevTaskCode: "DEV-107"
      },
      {
        id: "ai-205",
        code: "AI-205",
        topic: "Авто-рефакторинг и баги",
        title: "Локализация race-condition в выгрузке Пресса Т2",
        agentModel: "Claude",
        status: "completed",
        duration: "27 сек",
        repoCommit: "e19f02a",
        kbUpdatedTitle: "Заводы крафта — полная спецификация",
        summary: "Воспроизвёл дюп в тестовом мире, написал атомарный лок и передал PR на одобрение в DEV-104.",
        linkedDevTaskCode: "DEV-104"
      },
      {
        id: "ai-206",
        code: "AI-206",
        topic: "Авто-рефакторинг и баги",
        title: "Профилирование тик-лупа конвейеров на 50+ активных заводах",
        agentModel: "Claude",
        status: "running",
        duration: "в процессе",
        repoCommit: null,
        kbUpdatedTitle: null,
        summary: "Собирает сэмплы CPU на локальном стенде для помощи Сергею в оптимизации DEV-102.",
        linkedDevTaskCode: "DEV-102"
      },
      {
        id: "ai-207",
        code: "AI-207",
        topic: "Прототипы фич",
        title: "Подбор существующих сплавов Заводов под механику «Пушка»",
        agentModel: "Gemini",
        status: "queued",
        duration: "в очереди",
        repoCommit: null,
        kbUpdatedTitle: "Заводы крафта — полная спецификация",
        summary: "Подготовит матрицу деталей для огнестрельного оружия с опорой на Сборочный станок Т3.",
        linkedDevTaskCode: "DEV-103"
      },
      {
        id: "ai-208",
        code: "AI-208",
        topic: "Прототипы фич",
        title: "Черновик конфигов выдержки напитков для таверн",
        agentModel: "Claude",
        status: "queued",
        duration: "в очереди",
        repoCommit: null,
        kbUpdatedTitle: "Плагин на готовку (CulinaryCore)",
        summary: "Ожидает одобрения DEV-107, после чего сгенерирует примеры рецептов эля и медовухи в бочке ферментации.",
        linkedDevTaskCode: "DEV-107"
      }
    ],

    futureConcepts: [
      {
        id: "concept-cannon",
        title: "Пушка (Концепт)",
        category: "Будущая фича",
        summary: "Осадное огнестрельное оружие, целиком собираемое на Сборочном станке Т3 из существующих сплавов Заводов крафта без создания новой рудной ветки.",
        linkedKbIds: ["kb-factories", "kb-event-citadel"],
        linkedTaskIds: ["dev-103"]
      },
      {
        id: "concept-alcohol",
        title: "Алкоголь (Концепт)",
        category: "Будущая фича",
        summary: "Таверны и выдержанные напитки, интегрированные напрямую в API-слот «Бочка ферментации» плагина CulinaryCore.",
        linkedKbIds: ["kb-cooking", "kb-event-harvest"],
        linkedTaskIds: ["dev-107"]
      }
    ],

    obsidianLinks: [
      { source: "dev-101", target: "kb-factories", label: "меняет конфиг" },
      { source: "dev-106", target: "kb-concept", label: "жалоба из" },
      { source: "dev-106", target: "dev-101", label: "породила задачу" },
      { source: "dev-102", target: "kb-factories", label: "оптимизирует" },
      { source: "dev-104", target: "kb-factories", label: "фиксит дюп" },
      { source: "dev-103", target: "kb-factories", label: "опирается на" },
      { source: "concept-cannon", target: "kb-factories", label: "переиспользует сплавы" },
      { source: "concept-cannon", target: "dev-103", label: "реализуется в" },
      { source: "concept-cannon", target: "kb-event-citadel", label: "баланс осад" },
      { source: "dev-107", target: "kb-cooking", label: "расширяет API" },
      { source: "concept-alcohol", target: "kb-cooking", label: "интеграция в плагин" },
      { source: "concept-alcohol", target: "dev-107", label: "использует слот" },
      { source: "concept-alcohol", target: "kb-event-harvest", label: "запрос игроков" },
      { source: "kb-event-citadel", target: "kb-factories", label: "выявил дисбаланс" },
      { source: "kb-event-harvest", target: "kb-cooking", label: "тестировал плагин" }
    ],

    knowledgeBase: {
      categories: [
        { id: "mechanics", name: "Механики сервера", icon: "cog" },
        { id: "events", name: "Ивенты и хроника", icon: "calendar" },
        { id: "concept", name: "Концепция и комьюнити", icon: "compass" }
      ],
      articles: [
        {
          id: "kb-factories",
          categoryId: "mechanics",
          title: "Заводы крафта — полная спецификация",
          subtitle: "Базовая промышленная система Laconio Paxmain • Авто-синхронизация с репозиторием",
          updatedAt: "Сегодня, 14:05",
          updatedBy: "Gemini Agent (авто-синк)",
          autoSync: true,
          repoPath: "plugins/Factories/recipes.yml",
          tags: ["механика", "экономика", "крафты", "ядро-сервера"],
          summary: "Заводы крафта — главный экономический стержень сервера. Игроки строят многоблочные линии переработки руды в промышленные сплавы и узлы, которые питают клановую броню, осады и будущие технологические механики.",
          materials: [
            { name: "Титановая руда", tier: "Т2", source: "Глубокие шахты и карьеры", note: "Редкий ресурс, лимитирует скорость роста кланов." },
            { name: "Титановая пластина", tier: "Т2", source: "Гидравлический пресс Т2", note: "Ключевой лист для каркасов и стволов." },
            { name: "Коксующийся уголь", tier: "Т1", source: "Доменная печь Т1", note: "Высокотемпературное топливо для всех прессов." },
            { name: "Усиленная сталь", tier: "Т2", source: "Доменная печь Т1", note: "Базовый сплав для прочных конструкций." },
            { name: "Медная обмотка", tier: "Т1", source: "Сборочный станок Т3", note: "Используется в энергоузлах и конвейерах." },
            { name: "Редстоуновый сердечник", tier: "Т3", source: "Сборочный станок Т3", note: "Питает высокоуровневые модули и турели." }
          ],
          stations: [
            { name: "Доменная печь Т1", tier: "Tier 1", power: "Уголь / Кокс", role: "Плавка стали, обжиг коксующегося угля и первичных слитков." },
            { name: "Гидравлический пресс Т2", tier: "Tier 2", power: "Пар (120 EU/t)", role: "Штамповка пластин и сборка тяжёлых каркасов. Буфер вывода: 64 ед./тик." },
            { name: "Сборочный станок Т3", tier: "Tier 3", power: "Энергосеть (340 EU/t)", role: "Финальная сборка узлов, энергоядер и сложных компонентов (включая заготовки под оружие)." }
          ],
          recipeTable: {
            headers: ["Предмет", "Станция", "Ингредиенты", "Время", "Статус баланса"],
            rows: [
              {
                id: "recipe-steel-frame",
                flagged: true,
                updatedByAi: false,
                cells: [
                  "Усиленный стальной каркас",
                  "Гидравлический пресс Т2",
                  "12× Титановая пластина, 32× Коксующийся уголь, 4× Усиленная сталь",
                  "45 сек",
                  "Несправедливо (жалобы игроков)"
                ]
              },
              {
                id: "recipe-copper-coil",
                flagged: false,
                updatedByAi: false,
                cells: [
                  "Медная обмотка",
                  "Доменная печь Т1",
                  "4× Медный слиток, 2× Редстоун",
                  "12 сек",
                  "Сбалансировано"
                ]
              },
              {
                id: "recipe-steam-pipe",
                flagged: false,
                updatedByAi: false,
                cells: [
                  "Паровая трубка высокого давления",
                  "Гидравлический пресс Т2",
                  "3× Усиленная сталь, 2× Медная обмотка",
                  "18 сек",
                  "Сбалансировано"
                ]
              },
              {
                id: "recipe-energy-core",
                flagged: false,
                updatedByAi: false,
                cells: [
                  "Энергоядро Т2",
                  "Сборочный станок Т3",
                  "2× Усиленный стальной каркас, 4× Редстоуновый сердечник, 6× Медная обмотка",
                  "60 сек",
                  "Зависит от каркаса"
                ]
              },
              {
                id: "recipe-barrel-blank",
                flagged: false,
                updatedByAi: false,
                cells: [
                  "Композитный ствол-заготовка",
                  "Сборочный станок Т3",
                  "4× Титановая пластина, 3× Усиленная сталь, 1× Паровая трубка",
                  "35 сек",
                  "Резерв под фичу «Пушка»"
                ]
              }
            ]
          },
          sections: [
            {
              heading: "Архитектура конвейеров и лимиты",
              body: "Каждая станция поддерживает автоматическую загрузку сверху и выгрузку с боковых граней. На один клановый чанк рекомендуется не более 24 активных узлов, чтобы удерживать стабильные 19.9 TPS."
            },
            {
              heading: "Правило для команды и ИИ-агентов",
              body: "Любые правки стоимости рецептов сначала тестируются на локальном сервере в plugins/Factories/recipes.yml, автоматически отражаются в таблице выше и уходят разработчику на аппрув. Нельзя вводить новые металлы, если задачу решает существующий сплав."
            }
          ],
          aiContextLinks: [
            {
              targetArticleId: "kb-factories",
              futureFeature: "Пушка / Огнестрельное оружие",
              relation: "Переиспользование материалов Заводов крафта",
              hint: "Когда команда проектирует механику «Пушка», ИИ-агент читает эту спецификацию и берёт Титановую пластину, Усиленный стальной каркас, Композитный ствол-заготовку и Сборочный станок Т3 — без дублирования крафтовых систем."
            },
            {
              targetArticleId: "kb-event-citadel",
              futureFeature: "Баланс осад и расхода брони",
              relation: "Экономические выводы с ивента",
              hint: "Во время «Осады Цитадели» выяснилось, что дефицит каркасов тормозит участие средних кланов."
            },
            {
              targetArticleId: "kb-concept",
              futureFeature: "Снижение гринда для малых групп",
              relation: "История болей комьюнити",
              hint: "Учитывать жалобы новичков и соло-инженеров на барьер входа в Т2."
            }
          ],
          autoUpdateHistory: [
            {
              commit: "e19f02a",
              agentModel: "Claude",
              date: "Сегодня, 14:02",
              summary: "Добавлено примечание о безопасном буфере выгрузки Пресса Т2 (64 ед./тик) после фикса DEV-104.",
              filesChanged: ["plugins/Factories/src/PressOutputHandler.kt"]
            },
            {
              commit: "c72e41b",
              agentModel: "Gemini",
              date: "Вчера, 20:18",
              summary: "Авто-синк таблицы рецептов: время крафта «Медной обмотки» обновлено 15с → 12с.",
              filesChanged: ["plugins/Factories/recipes.yml"]
            },
            {
              commit: "8b04d11",
              agentModel: "Gemini",
              date: "18 нояб, 16:40",
              summary: "Добавлена позиция «Композитный ствол-заготовка» как подготовительный узел под будущие пушки.",
              filesChanged: ["plugins/Factories/recipes.yml", "kb/factories.md"]
            }
          ]
        },
        {
          id: "kb-cooking",
          categoryId: "mechanics",
          title: "Плагин на готовку (CulinaryCore)",
          subtitle: "Кулинария, баффы экспедиций и модульный слот ферментации",
          updatedAt: "Сегодня, 14:42",
          updatedBy: "Gemini Agent (авто-синк)",
          autoSync: true,
          repoPath: "plugins/CulinaryCore/config.yml",
          tags: ["готовка", "culinarycore", "баффы", "расширяемость"],
          summary: "CulinaryCore заменяет ванильное питание на осмысленную готовку блюд с длительными баффами для шахтёров, инженеров и бойцов. Плагин изначально спроектирован с расширением под напитки и выдержку.",
          materials: [
            { name: "Отборная пшеница", tier: "База", source: "Фермы и ивент-поля", note: "Основа выпечки и солода." },
            { name: "Хмель и пряные травы", tier: "Спец.", source: "Биомы лугов и теплицы", note: "Ароматика для отваров и будущих рецептов эля." },
            { name: "Выдержанный солод", tier: "Спец.", source: "Сушилка / Полевая печь", note: "Готовый ингредиент-мост для алкоголя." },
            { name: "Дикие ягоды", tier: "База", source: "Тайга и леса", note: "Используются в пирогах и настойках." },
            { name: "Родниковая вода", tier: "База", source: "Колодцы и реки", note: "Жидкая база для супов и ферментации." }
          ],
          stations: [
            { name: "Полевая печь", tier: "Tier 1", power: "Дрова / Уголь", role: "Быстрая выпечка хлеба, пирогов и обжарка солода." },
            { name: "Котёл томления", tier: "Tier 2", power: "Костёр / Пар", role: "Варка многокомпонентных супов и тонизирующих отваров." },
            { name: "Бочка ферментации [API-слот]", tier: "Tier 2+", power: "Время выдержки", role: "Готовый слот под длительное брожение (сыры, квас, будущий алкоголь и таверны)." }
          ],
          recipeTable: {
            headers: ["Блюдо / Напиток", "Станция", "Ингредиенты", "Эффект", "Статус"],
            rows: [
              {
                id: "cook-miner-stew",
                flagged: false,
                updatedByAi: false,
                cells: [
                  "Похлёбка шахтёра",
                  "Котёл томления",
                  "2× Картофель, 1× Родниковая вода, 1× Пряные травы",
                  "Спешка I на 12 мин",
                  "Активно"
                ]
              },
              {
                id: "cook-harvest-pie",
                flagged: false,
                updatedByAi: false,
                cells: [
                  "Пирог урожая",
                  "Полевая печь",
                  "3× Отборная пшеница, 2× Дикие ягоды",
                  "+20% регенерации сытости (15 мин)",
                  "Хит «Ярмарки Урожая»"
                ]
              },
              {
                id: "cook-tonic",
                flagged: false,
                updatedByAi: false,
                cells: [
                  "Тонизирующий отвар",
                  "Котёл томления",
                  "2× Хмель и пряные травы, 1× Родниковая вода",
                  "Сопротивление усталости (10 мин)",
                  "Активно"
                ]
              },
              {
                id: "cook-ferment-template",
                flagged: false,
                updatedByAi: false,
                cells: [
                  "Слот «Бочка ферментации» (API)",
                  "Бочка ферментации",
                  "Выдержанный солод + Хмель / Ягоды + выдержка",
                  "Настраиваемые баффы и дебаффы",
                  "Готов к интеграции (DEV-107)"
                ]
              }
            ]
          },
          sections: [
            {
              heading: "Почему важно не дробить кулинарию на разные плагины",
              body: "CulinaryCore уже хранит таблицу сытости, систему качества ингредиентов (Обычный / Отборный / Шедевр) и интерфейс станций. Расширение внутри этого плагина гарантирует единый баланс баффов и общую экономику фермеров."
            }
          ],
          aiContextLinks: [
            {
              targetArticleId: "kb-cooking",
              futureFeature: "Алкоголь и таверны",
              relation: "Прямая интеграция в CulinaryCore",
              hint: "Если команда решит добавить механику «Алкоголь», ИИ-агент сразу видит плагин CulinaryCore, ингредиенты (Хмель, Выдержанный солод) и «Бочку ферментации» — и встраивает алкоголь сюда, вместо создания отдельного конфликтующего плагина."
            },
            {
              targetArticleId: "kb-event-harvest",
              futureFeature: "Сезонные кулинарные ярмарки",
              relation: "Проверено на ивенте",
              hint: "«Ярмарка Урожая» подтвердила высокий интерес новичков к готовке и торговле едой."
            }
          ],
          autoUpdateHistory: [
            {
              commit: "9e1b33f",
              agentModel: "Gemini",
              date: "Сегодня, 14:40",
              summary: "Задокументирован API-слот «Бочка ферментации» и YAML-схема выдержки по задаче DEV-107.",
              filesChanged: ["plugins/CulinaryCore/stations/fermentation.yml"]
            },
            {
              commit: "5d31a0e",
              agentModel: "Claude",
              date: "29 окт, 12:15",
              summary: "Исправлено время действия «Похлёбки шахтёра» по итогам фидбека «Ярмарки Урожая».",
              filesChanged: ["plugins/CulinaryCore/recipes/soups.yml"]
            }
          ]
        },
        {
          id: "kb-event-citadel",
          categoryId: "events",
          title: "Ивент «Осада Цитадели»",
          subtitle: "Крупный клановый PvP/PvE-ивент середины сезона",
          updatedAt: "19 нояб, 18:10",
          updatedBy: "Алина Белова",
          autoSync: false,
          repoPath: "events/2026-11-citadel/report.md",
          tags: ["ивент", "кланы", "экономика", "осада"],
          meta: {
            dates: "14–17 ноября 2026",
            playersCount: "186 уникальных / пик 94",
            goal: "Слить избыток ресурсов из заводов и сплотить кланы",
            outcome: "Экономика стабилизирована на 3 недели, выявлен дисбаланс крафта брони"
          },
          summary: "Четырёхдневное сражение за промышленную крепость в центре карты. Кланы строили осадные узлы из заводских деталей и защищали энергоядра от волн рейдеров и соперников.",
          timeline: [
            { day: "День 1 (14 нояб)", text: "Открытие подступов к Цитадели, развёртывание полевых складов. Пик 82 игрока." },
            { day: "День 2 (15 нояб)", text: "Прорыв внешних ворот, активный расход стальных каркасов и ремонтных наборов." },
            { day: "День 3 (16 нояб)", text: "Финальный штурм реакторного зала — пик онлайна 94 игрока, стабильные 19.6 TPS." },
            { day: "День 4 (17 нояб)", text: "Награждение 3 победивших альянсов и публикация экономической сводки." }
          ],
          sections: [
            {
              heading: "Что сработало отлично",
              body: "С рынка было выведено более 42% накопленных слитков стали и 60% запасов коксующегося угля. Торговля между кланами-инженерами и боевыми отрядами ожила на три недели вперёд."
            },
            {
              heading: "Выявленные проблемы и уроки",
              body: "Средние кланы не успевали восстанавливать броню и каркасы между волнами из-за завышенного расхода титана в Прессе Т2. Этот вывод напрямую породил задачу DEV-101 на перебалансировку."
            }
          ],
          aiContextLinks: [
            {
              targetArticleId: "kb-factories",
              futureFeature: "Ребаланс каркасов и осадных пушек",
              relation: "Источник данных о расходе ресурсов",
              hint: "ИИ-агенты используют статистику «Осады Цитадели» при расчёте справедливой цены крафтов и боеприпасов для будущей механики «Пушка»."
            },
            {
              targetArticleId: "kb-concept",
              futureFeature: "Баланс между топ-кланами и новичками",
              relation: "Корректировка концепции",
              hint: "Не допускать, чтобы порог входа в Т2 отрезал средние кланы от участия в ивентах."
            }
          ],
          autoUpdateHistory: [
            {
              commit: "77a2bc0",
              agentModel: "GPT",
              date: "19 нояб, 18:15",
              summary: "Добавлена сводка по выводу ресурсов из экономики и связь с тикетами по титану.",
              filesChanged: ["events/2026-11-citadel/report.md"]
            }
          ]
        },
        {
          id: "kb-event-harvest",
          categoryId: "events",
          title: "Ивент «Ярмарка Урожая»",
          subtitle: "Мирный комьюнити-ивент по обкатке плагина на готовку CulinaryCore",
          updatedAt: "29 окт, 15:00",
          updatedBy: "Алина Белова",
          autoSync: false,
          repoPath: "events/2026-10-harvest/report.md",
          tags: ["ивент", "новички", "culinarycore", "retention"],
          meta: {
            dates: "24–27 октября 2026",
            playersCount: "142 уникальных / пик 71",
            goal: "Протестировать плагин на готовку CulinaryCore и удержать новичков первых 3 дней",
            outcome: "Удержание D3 выросло с 38% до 56%, найдены и закрыты 19 багов рецептов"
          },
          summary: "Осенний фестиваль кулинаров и фермеров на центральной площади. Новички объединялись с опытными игроками для приготовления редких блюд и обмена рецептами, без PvP-давления.",
          timeline: [
            { day: "День 1 (24 окт)", text: "Открытие Ярмарки, раздача стартовых полевых печей новичкам." },
            { day: "День 2 (25 окт)", text: "Конкурс на лучший «Пирог урожая» — сварено 1 240 блюд за вечер." },
            { day: "День 3 (26 окт)", text: "Дегустация баффов в шахтах и сбор фидбека от комьюнити (19 репортов)." },
            { day: "День 4 (27 окт)", text: "Закрытие площади, выдача декоративных котлов и титулов." }
          ],
          sections: [
            {
              heading: "Главный вывод по продукту",
              body: "Мирные ремесленные ивенты критически важны для притока и удержания новых игроков. Игроки сами попросили развить CulinaryCore в сторону таверн и напитков с выдержкой."
            }
          ],
          aiContextLinks: [
            {
              targetArticleId: "kb-cooking",
              futureFeature: "Таверны и алкоголь в CulinaryCore",
              relation: "Запрос игроков с ивента",
              hint: "Именно после «Ярмарки Урожая» сформировался запрос на бочки ферментации и напитки."
            },
            {
              targetArticleId: "kb-concept",
              futureFeature: "Онбординг новых игроков",
              relation: "Успешный паттерн удержания",
              hint: "Использовать похожий формат мягкого входа в начале каждого нового сезона."
            }
          ],
          autoUpdateHistory: [
            {
              commit: "4c98e12",
              agentModel: "GPT",
              date: "29 окт, 15:05",
              summary: "Прикреплены метрики удержания D3 и список закрытых баг-репортов CulinaryCore.",
              filesChanged: ["events/2026-10-harvest/report.md"]
            }
          ]
        },
        {
          id: "kb-concept",
          categoryId: "concept",
          title: "Концепция сервера, аудитория и история проблем",
          subtitle: "Живой контекст проекта — чтобы каждый участник и каждый ИИ-агент понимал душу сервера",
          updatedAt: "Сегодня, 11:50",
          updatedBy: "Алексей Волков",
          autoSync: false,
          repoPath: "docs/concept-and-pain-points.md",
          tags: ["концепция", "аудитория", "боли-игроков", "контекст-ии"],
          meta: {
            dates: "Сезон 4 (осень–зима 2026)",
            playersCount: "Ядро 180–220 активных игроков",
            goal: "Честное индустриальное выживание без pay-to-win и без разрозненных костылей",
            outcome: "Единая экосистема механик: Заводы + Кулинария + Клановые ивенты"
          },
          summary: "Laconio Paxmain создан для игроков, которые любят строить производственные цепочки, кооперироваться в кланы и видеть смысл в каждом ресурсе. Все новые фичи должны органично вплетаться в существующие механики, а не висеть отдельными мини-играми.",
          painPoints: [
            {
              id: "pp-1",
              severity: "high",
              title: "Несправедливый гринд титана в Заводах Т2",
              context: "Крафт «Усиленного стального каркаса» (12× Титан + 32× Уголь) душит малые кланы и вызвал волну жалоб после Осады Цитадели.",
              status: "В работе (DEV-101)"
            },
            {
              id: "pp-2",
              severity: "medium",
              title: "Раздутие экономики между крупными ивентами",
              context: "Без регулярных ивентов-сливов топ-кланы накапливают тысячи слитков за 3 недели.",
              status: "Решается графиком ивентов раз в месяц"
            },
            {
              id: "pp-3",
              severity: "low",
              title: "Риск дублирования плагинов при добавлении новых идей",
              context: "В прошлых сезонах отдельные плагины на еду и напитки конфликтовали друг с другом. Теперь любая фича сначала сверяется с БЗ.",
              status: "Контролируется ИИ-связями БЗ"
            }
          ],
          sections: [
            {
              heading: "Портрет нашей аудитории",
              body: "1) Инженеры-строители (45%) — обожают оптимизировать Заводы и конвейеры. 2) Клановые стратеги (35%) — живут ради осад, торговли и контроля территорий. 3) Ремесленники и ролевики (20%) — развивают кулинарию, таверны и мирные события."
            },
            {
              heading: "Золотые правила для ИИ-агентов Antigravity",
              body: "Перед любой правкой кода или проектированием фичи: (1) прочитай связанные статьи БЗ, (2) переиспользуй существующие плагины и материалы, (3) синхронизируй документацию с реальным конфигом сервера, (4) НИКОГДА не закрывай задачу разработчика самостоятельно — всегда отправляй на проверку человеку."
            }
          ],
          aiContextLinks: [
            {
              targetArticleId: "kb-factories",
              futureFeature: "Справедливая прогрессия Т1 → Т3",
              relation: "Главный приоритет баланса",
              hint: "Любые правки Заводов должны снижать бессмысленный гринд, сохраняя ценность кооперации."
            },
            {
              targetArticleId: "kb-cooking",
              futureFeature: "Развитие мирного геймплея",
              relation: "Удержание новичков и ролевиков",
              hint: "Новые социальные механики (таверны, алкоголь) встраиваются в CulinaryCore."
            }
          ],
          autoUpdateHistory: [
            {
              commit: "a4d910c",
              agentModel: "GPT",
              date: "Сегодня, 11:55",
              summary: "Добавлена статистика по 14 тикетам о несправедливом крафте стального каркаса.",
              filesChanged: ["docs/concept-and-pain-points.md"]
            }
          ]
        }
      ]
    },

    teamChat: [
      {
        id: "msg-1",
        channelId: "b-team-chat",
        authorId: "u-maksim",
        time: "11:18",
        text: "Коллеги, снова наплыв жалоб в тикетах: игроки считают крафт «Усиленного стального каркаса» в Заводе несправедливым. 12 титановых пластин и 32 угля на один блок — средние кланы просто выгорают.",
        linkedTaskCode: "DEV-101",
        linkedKbId: "kb-factories"
      },
      {
        id: "msg-2",
        channelId: "b-team-chat",
        authorId: "u-alexey",
        time: "11:26",
        text: "Поддерживаю, после «Осады Цитадели» это главная боль. Давайте прогоним ребаланс через встроенного ИИ-агента на локальном сервере, пусть сам обновит конфиг и Базу знаний, а Иван проверит на борде.",
        linkedTaskCode: "DEV-101",
        linkedKbId: "kb-event-citadel"
      },
      {
        id: "msg-3",
        channelId: "b-team-chat",
        authorId: "claude-agent",
        time: "14:03",
        modelTag: "Claude Sonnet 5.5",
        text: "По MCP-алерту DEV-104 воспроизвёл и закрыл дюп стаков при выгрузке из Пресса Т2 (ветка fix/press-output-lock). Обновил превью БЗ и отправил задачу в колонку «На проверке у разработчика» — жду аппрув человека.",
        linkedTaskCode: "DEV-104",
        linkedKbId: "kb-factories"
      },
      {
        id: "msg-4",
        channelId: "b-team-chat",
        authorId: "u-ivan",
        time: "14:15",
        text: "Отлично, гляну дифф по DEV-104 через 10 минут. И классно, что автономные логи нейросетей теперь лежат в отдельном разделе ИИ-Агента и не забивают нашу основную канбан-борду.",
        linkedTaskCode: "DEV-104",
        linkedKbId: null
      },
      {
        id: "msg-5",
        channelId: "b-team-chat",
        authorId: "gemini-agent",
        time: "14:41",
        modelTag: "Gemini 4 Neon",
        text: "Синхронизировал статью CulinaryCore: добавил API-слот «Бочка ферментации» (DEV-107). Если решим делать алкоголь и таверны, любой агент сразу увидит эту точку расширения и не будет плодить новый плагин.",
        linkedTaskCode: "DEV-107",
        linkedKbId: "kb-cooking"
      },
      {
        id: "msg-6",
        channelId: "b-team-chat",
        authorId: "u-alina",
        time: "14:52",
        text: "Супер! Тогда на следующей неделе соберём концепт «Пушки» на сплавах Заводов (DEV-103) и проверим, как это ляжет в экономику после правок титана.",
        linkedTaskCode: "DEV-103",
        linkedKbId: "kb-factories"
      }
    ],

    chatChannels: [
      {
        id: "ch-rpg-v-staff",
        name: "Штаб и планёрки",
        kind: "voice",
        category: "Голосовые каналы",
        topic: "Ежедневные синки команды Laconio Paxmain и разбор приоритетов сезона",
        isPrivate: false,
        permissions: {
          owner: "edit",
          partner: "edit",
          coder: "comment",
          designer: "comment",
          moderator: "comment"
        },
        userOverrides: [],
        activeVoiceUserIds: [],
        messages: [
          {
            id: "ch-rpg-v-staff-m1",
            authorId: "u-alexey",
            time: "14:30",
            text: "Обсуждаем в голосе ребаланс титана (DEV-101) и план на следующий ивент — подключайтесь!",
            isAI: false,
            linkedTaskCode: "DEV-101",
            linkedKbId: "kb-factories"
          },
          {
            id: "ch-rpg-v-staff-m2",
            authorId: "u-ivan",
            time: "14:34",
            text: "Скинул сюда ссылку на табличку рецептов Заводов, чтобы все видели текущие цифры.",
            isAI: false,
            linkedTaskCode: "DEV-101",
            linkedKbId: "kb-factories"
          }
        ]
      },
      {
        id: "ch-rpg-v-dev",
        name: "Разбор крафтов и кода",
        kind: "voice",
        category: "Голосовые каналы",
        topic: "Техническая комната разработки, профилирования TPS и ревью PR",
        isPrivate: true,
        permissions: {
          owner: "edit",
          partner: "comment",
          coder: "edit",
          designer: "view",
          moderator: "none"
        },
        userOverrides: [],
        activeVoiceUserIds: [],
        messages: [
          {
            id: "ch-rpg-v-dev-m1",
            authorId: "u-sergey",
            time: "14:46",
            text: "Сижу в голосе с профайлером по чанку «Железный Бастион» (DEV-102), шарю экран с flamegraph.",
            isAI: false,
            linkedTaskCode: "DEV-102",
            linkedKbId: "kb-factories"
          }
        ]
      },
      {
        id: "ch-rpg-v-events",
        name: "Ивент-комната",
        kind: "voice",
        category: "Голосовые каналы",
        topic: "Репетиция сезонных событий, координация дизайнеров и модераторов",
        isPrivate: false,
        permissions: {
          owner: "edit",
          partner: "edit",
          coder: "view",
          designer: "edit",
          moderator: "edit"
        },
        userOverrides: [],
        activeVoiceUserIds: [],
        messages: [
          {
            id: "ch-rpg-v-events-m1",
            authorId: "u-alina",
            time: "Вчера, 19:40",
            text: "Завтра в 18:00 прогоним тестовый сценарий нового зимнего ивента и проверим триггеры наград.",
            isAI: false,
            linkedTaskCode: "DEV-108",
            linkedKbId: "kb-event-harvest"
          }
        ]
      },
      {
        id: "ch-rpg-general",
        name: "общий-чат",
        kind: "text",
        category: "Текстовые каналы",
        topic: "Общение всей команды Laconio Paxmain",
        isPrivate: false,
        permissions: {
          owner: "edit",
          partner: "edit",
          coder: "edit",
          designer: "comment",
          moderator: "comment"
        },
        userOverrides: [],
        activeVoiceUserIds: [],
        messages: [
          {
            id: "msg-1",
            authorId: "u-maksim",
            time: "11:18",
            text: "Коллеги, снова наплыв жалоб в тикетах: игроки считают крафт «Усиленного стального каркаса» в Заводе несправедливым. 12 титановых пластин и 32 угля на один блок — средние кланы просто выгорают.",
            isAI: false,
            linkedTaskCode: "DEV-101",
            linkedKbId: "kb-factories"
          },
          {
            id: "msg-2",
            authorId: "u-alexey",
            time: "11:26",
            text: "Поддерживаю, после «Осады Цитадели» это главная боль. Давайте прогоним ребаланс через встроенного ИИ-агента на локальном сервере, пусть сам обновит конфиг и Базу знаний, а Иван проверит на борде.",
            isAI: false,
            linkedTaskCode: "DEV-101",
            linkedKbId: "kb-event-citadel"
          },
          {
            id: "msg-3",
            authorId: "claude-agent",
            time: "14:03",
            modelTag: "Claude Sonnet 5.5",
            text: "По MCP-алерту DEV-104 воспроизвёл и закрыл дюп стаков при выгрузке из Пресса Т2 (ветка fix/press-output-lock). Обновил превью БЗ и отправил задачу в колонку «На проверке у разработчика» — жду аппрув человека.",
            isAI: true,
            linkedTaskCode: "DEV-104",
            linkedKbId: "kb-factories"
          },
          {
            id: "msg-4",
            authorId: "u-ivan",
            time: "14:15",
            text: "Отлично, гляну дифф по DEV-104 через 10 минут. И классно, что автономные логи нейросетей теперь лежат в отдельном разделе ИИ-Агента и не забивают нашу основную канбан-борду.",
            isAI: false,
            linkedTaskCode: "DEV-104",
            linkedKbId: null
          },
          {
            id: "msg-5",
            authorId: "gemini-agent",
            time: "14:41",
            modelTag: "Gemini 4 Neon",
            text: "Синхронизировал статью CulinaryCore: добавил API-слот «Бочка ферментации» (DEV-107). Если решим делать алкоголь и таверны, любой агент сразу увидит эту точку расширения и не будет плодить новый плагин.",
            isAI: true,
            linkedTaskCode: "DEV-107",
            linkedKbId: "kb-cooking"
          },
          {
            id: "msg-6",
            authorId: "u-alina",
            time: "14:52",
            text: "Супер! Тогда на следующей неделе соберём концепт «Пушки» на сплавах Заводов (DEV-103) и проверим, как это ляжет в экономику после правок титана.",
            isAI: false,
            linkedTaskCode: "DEV-103",
            linkedKbId: "kb-factories"
          }
        ]
      },
      {
        id: "ch-rpg-dev",
        name: "разработка-и-код",
        kind: "text",
        category: "Текстовые каналы",
        topic: "Плагины, TPS-профайлер, рецепты Factories и ревью PR",
        isPrivate: true,
        permissions: {
          owner: "edit",
          partner: "view",
          coder: "edit",
          designer: "none",
          moderator: "none"
        },
        userOverrides: [],
        activeVoiceUserIds: [],
        messages: [
          {
            id: "ch-rpg-dev-m1",
            authorId: "u-sergey",
            time: "13:12",
            text: "Поймал причину просадки TPS на 43 заводах в чанке (-142, 88): конвейеры дергают InventoryHolder синхронно каждый тик. Перевожу кэш на снапшот раз в 10 тиков (DEV-102).",
            isAI: false,
            linkedTaskCode: "DEV-102",
            linkedKbId: "kb-factories"
          },
          {
            id: "ch-rpg-dev-m2",
            authorId: "u-ivan",
            time: "13:48",
            text: "Проверь заодно plugins/Factories/recipes.yml — после фикса дюпа DEV-104 сразу прогоним ребаланс титана в DEV-101.",
            isAI: false,
            linkedTaskCode: "DEV-101",
            linkedKbId: "kb-factories"
          },
          {
            id: "ch-rpg-dev-m3",
            authorId: "claude-agent",
            time: "14:04",
            modelTag: "Claude Sonnet 5.5",
            text: "Юнит-тест PressOutputTest прошёл (34/34). Дифф в PressOutputHandler.kt (+18/-6) готов к проверке в колонке «На проверке (от ИИ)».",
            isAI: true,
            linkedTaskCode: "DEV-104",
            linkedKbId: "kb-factories"
          }
        ]
      },
      {
        id: "ch-rpg-design",
        name: "дизайн-и-ивенты",
        kind: "text",
        category: "Текстовые каналы",
        topic: "Ивент-арены, 3D-модели, текстурпаки и хроника событий",
        isPrivate: true,
        permissions: {
          owner: "edit",
          partner: "edit",
          coder: "comment",
          designer: "edit",
          moderator: "comment"
        },
        userOverrides: [],
        activeVoiceUserIds: [],
        messages: [
          {
            id: "ch-rpg-design-m1",
            authorId: "u-alina",
            time: "12:05",
            text: "Загрузила 3D-модель «Осадной пушки» и иконки заготовок для Сборочного станка Т3 — как только утвердим рецепты из Заводов (DEV-103), добавлю тултипы в ресурспак.",
            isAI: false,
            linkedTaskCode: "DEV-103",
            linkedKbId: "kb-factories"
          },
          {
            id: "ch-rpg-design-m2",
            authorId: "u-dmitry",
            time: "12:30",
            text: "Круто! Главное не забыть про мирный блок ивентов вроде «Ярмарки Урожая» — они дали +18% удержания новичков.",
            isAI: false,
            linkedTaskCode: "DEV-108",
            linkedKbId: "kb-event-harvest"
          }
        ]
      },
      {
        id: "ch-rpg-mod",
        name: "жалобы-и-модерация",
        kind: "text",
        category: "Текстовые каналы",
        topic: "Тикеты игроков, эскалация жалоб на баланс и контроль нарушений",
        isPrivate: true,
        permissions: {
          owner: "edit",
          partner: "edit",
          coder: "view",
          designer: "none",
          moderator: "edit"
        },
        userOverrides: [],
        activeVoiceUserIds: [],
        messages: [
          {
            id: "ch-rpg-mod-m1",
            authorId: "u-maksim",
            time: "10:14",
            text: "Собрали 14 тикетов за сутки по Заводам Т2: игроки жалуются, что 12 титановых пластин + 32 угля на «Усиленный стальной каркас» отрезают малые кланы от прогрессии.",
            isAI: false,
            linkedTaskCode: "DEV-106",
            linkedKbId: "kb-factories"
          },
          {
            id: "ch-rpg-mod-m2",
            authorId: "u-elena",
            time: "10:22",
            text: "Прикрепила цитаты игроков в задачу DEV-106 и обновила список болей в статье «Концепция и боли игроков».",
            isAI: false,
            linkedTaskCode: "DEV-106",
            linkedKbId: "kb-concept"
          },
          {
            id: "ch-rpg-mod-m3",
            authorId: "u-alexey",
            time: "11:40",
            text: "Спасибо за быструю сводку! Поставил критический приоритет на DEV-101, сегодня выкатим справедливый рецепт.",
            isAI: false,
            linkedTaskCode: "DEV-101",
            linkedKbId: "kb-factories"
          }
        ]
      },
      {
        id: "ch-rpg-ai",
        name: "ai-и-mcp-логи",
        kind: "text",
        category: "Текстовые каналы",
        topic: "Автоматические вебхуки MCP, авто-синк БЗ и статусы ИИ-агентов",
        isPrivate: true,
        permissions: {
          owner: "edit",
          partner: "view",
          coder: "edit",
          designer: "none",
          moderator: "none"
        },
        userOverrides: [],
        activeVoiceUserIds: [],
        messages: [
          {
            id: "ch-rpg-ai-m1",
            authorId: "gemini-agent",
            time: "14:42",
            modelTag: "Gemini 4 Neon",
            text: "[MCP · KB-Sync] Коммит 9e1b33f автоматически обновил kb-cooking (API-слот «Бочка ферментации»). Перекрёстная связь «Алкоголь → CulinaryCore» активирована.",
            isAI: true,
            linkedTaskCode: "DEV-107",
            linkedKbId: "kb-cooking"
          },
          {
            id: "ch-rpg-ai-m2",
            authorId: "claude-agent",
            time: "14:48",
            modelTag: "Claude Sonnet 5.5",
            text: "[MCP · Profiler] Зафиксирован пик MSPT 44.6ms на localhost:25565 (43 завода в чанке). Данные прикреплены к DEV-102 и задаче AI-206.",
            isAI: true,
            linkedTaskCode: "DEV-102",
            linkedKbId: "kb-factories"
          }
        ]
      }
    ],

    agentDemoScenarios: [
      {
        id: "sc-rebalance-factory",
        title: "Поправить несправедливый крафт в Заводе",
        shortLabel: "Поправить крафт",
        recommendedModel: "claude-sonnet-5-5",
        prompt: "Игроки жалуются, что крафт Усиленного стального каркаса в Заводе несправедлив (слишком дорого по титану). Поправь рецепт на сервере, обнови Базу знаний и отправь задачу на проверку.",
        steps: [
          {
            title: "Чтение Базы знаний и истории жалоб",
            detail: "Читаю kb-factories (Усиленный стальной каркас: 12× Титан, 32× Уголь, 45с) и боли игроков в kb-concept.",
            target: "kb-factories"
          },
          {
            title: "Правка локального сервера (localhost:25565)",
            detail: "Обновляю plugins/Factories/recipes.yml: Титановая пластина 12 → 6, Коксующийся уголь 32 → 16, время 45с → 30с. Выполнен hot-reload конфига.",
            target: "plugins/Factories/recipes.yml"
          },
          {
            title: "Авто-обновление Базы знаний",
            detail: "Синхронизирую таблицу рецептов в статье «Заводы крафта» и добавляю запись в журнал авто-обновлений (коммит f84c21e).",
            target: "kb-factories"
          },
          {
            title: "Отправка задачи на одобрение разработчику",
            detail: "Перевожу DEV-101 в «На проверке у разработчика (от ИИ)» с диффом и превью БЗ. Автоматически закрывать задачу запрещено — жду аппрув человека.",
            target: "DEV-101"
          }
        ],
        responseSummary: "Готово! Я проверил спецификацию Заводов и тикеты игроков, снизил стоимость «Усиленного стального каркаса» вдвое по титану и углю (6× Титановая пластина, 16× Коксующийся уголь, 30 сек) в локальном конфиге `plugins/Factories/recipes.yml`, обновил таблицу в Базе знаний и перевёл задачу **DEV-101** на проверку разработчику. Она закроется только после вашего явного одобрения.",
        mutations: {
          kbUpdate: {
            articleId: "kb-factories",
            recipeRowId: "recipe-steel-frame",
            updatedCells: [
              "Усиленный стальной каркас",
              "Гидравлический пресс Т2",
              "6× Титановая пластина, 16× Коксующийся уголь, 4× Усиленная сталь",
              "30 сек",
              "Обновлено агентом (ждёт аппрува)"
            ],
            logEntry: {
              commit: "f84c21e",
              date: "Только что",
              summary: "Ребаланс «Усиленного стального каркаса»: Титановые пластины 12→6, Уголь 32→16, время 45с→30с.",
              filesChanged: ["plugins/Factories/recipes.yml", "kb/factories.md"]
            }
          },
          devTaskUpdate: {
            taskId: "dev-101",
            code: "DEV-101",
            newStatus: "ai_review",
            aiProposal: {
              summary: "Сбалансирован рецепт «Усиленного стального каркаса» на локальном сервере по жалобам игроков: Титановые пластины 12→6, Коксующийся уголь 32→16, время 45с→30с. Таблица в БЗ синхронизирована.",
              repoDiffSummary: "plugins/Factories/recipes.yml (+5 / -5) • hot-reload OK на localhost:25565",
              kbArticleId: "kb-factories",
              kbUpdatePreview: "Таблица рецептов «Заводы крафта» обновлена: 6× Титановая пластина, 16× Коксующийся уголь, 4× Усиленная сталь (30 сек).",
              awaitingHumanApproval: true
            }
          },
          newAiTask: {
            id: "ai-209",
            code: "AI-209",
            topic: "Баланс и крафты",
            title: "Ребаланс «Усиленного стального каркаса» и синк БЗ",
            status: "completed",
            duration: "14 сек",
            repoCommit: "f84c21e",
            kbUpdatedTitle: "Заводы крафта — полная спецификация",
            summary: "Снижены затраты титана и угля на 50%, обновлён recipes.yml, отправлено на ревью в DEV-101.",
            linkedDevTaskCode: "DEV-101"
          }
        }
      },
      {
        id: "sc-cannon-design",
        title: "Спроектировать механику «Пушка» на базе Заводов",
        shortLabel: "Фича «Пушка»",
        recommendedModel: "gemini-4-neon",
        prompt: "Хотим добавить на сервер механику «Пушка / Огнестрельное оружие». Проверь Базу знаний, какие материалы и станки Заводов лучше переиспользовать, и подготовь предложение.",
        steps: [
          {
            title: "Анализ БЗ «Заводы крафта» и «Осада Цитадели»",
            detail: "Нахожу существующие узлы в kb-factories: «Композитный ствол-заготовка», «Усиленный стальной каркас», «Паровая трубка» и «Сборочный станок Т3».",
            target: "kb-factories"
          },
          {
            title: "Проектирование рецепта без дублирования систем",
            detail: "Формирую цепочку сборки Осадной пушки целиком на станках Т2–Т3 и сплавах Заводов, без ввода лишних руд.",
            target: "plugins/Factories/proposals/cannon.yml"
          },
          {
            title: "Обновление связей и журнала Базы знаний",
            detail: "Фиксирую спецификацию переиспользования материалов в журнале kb-factories и создаю задачу исследования в ИИ-Агенте.",
            target: "kb-factories"
          },
          {
            title: "Передача прототипа на проверку разработчику",
            detail: "Прикрепляю предложение к DEV-103 и отправляю в «На проверке у разработчика (от ИИ)».",
            target: "DEV-103"
          }
        ],
        responseSummary: "Проанализировал «Заводы крафта»: создавать новую ветку материалов не нужно! Механика **«Пушка»** идеально собирается на **Сборочном станке Т3** из уже существующих деталей: `1× Композитный ствол-заготовка`, `1× Усиленный стальной каркас`, `2× Паровая трубка высокого давления` и `1× Редстоуновый сердечник`. Я зафиксировал черновик в ИИ-Агенте и прикрепил спецификацию к **DEV-103** на проверку разработчику.",
        mutations: {
          kbUpdate: {
            articleId: "kb-factories",
            recipeRowId: null,
            updatedCells: null,
            logEntry: {
              commit: "b39a10d",
              date: "Только что",
              summary: "Подготовлена спецификация сборки «Пушки» на Сборочном станке Т3 с переиспользованием текущих сплавов Заводов.",
              filesChanged: ["plugins/Factories/proposals/cannon.yml", "kb/factories.md"]
            }
          },
          devTaskUpdate: {
            taskId: "dev-103",
            code: "DEV-103",
            newStatus: "ai_review",
            aiProposal: {
              summary: "Спроектирована полная рецептурная цепочка «Пушки» на базе Заводов (Сборочный станок Т3: Композитный ствол + Стальной каркас + 2× Паровая трубка + Редстоуновый сердечник).",
              repoDiffSummary: "plugins/Factories/proposals/cannon.yml (+38 / -0)",
              kbArticleId: "kb-factories",
              kbUpdatePreview: "Подтверждена связь «Пушка → Заводы крафта»: переиспользуются 4 существующих узла без создания новых руд.",
              awaitingHumanApproval: true
            }
          },
          newAiTask: {
            id: "ai-210",
            code: "AI-210",
            topic: "Прототипы фич",
            title: "Спецификация «Пушки» на существующих сплавах Заводов",
            status: "completed",
            duration: "17 сек",
            repoCommit: "b39a10d",
            kbUpdatedTitle: "Заводы крафта — полная спецификация",
            summary: "Связал новую механику оружия с Заводами Т3, сэкономив разработку отдельной рудной ветки.",
            linkedDevTaskCode: "DEV-103"
          }
        }
      },
      {
        id: "sc-alcohol-cooking",
        title: "Интегрировать «Алкоголь» в плагин на готовку",
        shortLabel: "Алкоголь → Готовка",
        recommendedModel: "gpt-5-3",
        prompt: "Игроки просят добавить таверны и алкоголь. Проанализируй наш плагин на готовку и предложи интеграцию внутрь CulinaryCore, чтобы не писать отдельный плагин.",
        steps: [
          {
            title: "Чтение спецификации CulinaryCore и «Ярмарки Урожая»",
            detail: "Нахожу в kb-cooking готовый слот «Бочка ферментации» и базовые ингредиенты: Выдержанный солод, Хмель, Дикие ягоды.",
            target: "kb-cooking"
          },
          {
            title: "Генерация модуля напитков внутри CulinaryCore",
            detail: "Собираю черновик plugins/CulinaryCore/recipes/fermented_drinks.yml (Эль шахтёра, Ягодная настойка, Медовуха) с таймерами выдержки.",
            target: "plugins/CulinaryCore/recipes/fermented_drinks.yml"
          },
          {
            title: "Синхронизация Базы знаний и AI-борды",
            detail: "Добавляю запись в авто-обновления kb-cooking и фиксирую задачу прототипирования в ИИ-Агенте.",
            target: "kb-cooking"
          },
          {
            title: "Создание задачи на ревью команды",
            detail: "Создаю задачу DEV-109 в «На проверке у разработчика (от ИИ)» для согласования баффов и дебаффов.",
            target: "DEV-109"
          }
        ],
        responseSummary: "Проверил **CulinaryCore** (`kb-cooking`) — отдельный плагин точно не нужен! В системе уже есть «Бочка ферментации», Хмель и Выдержанный солод. Я подготовил конфиг `fermented_drinks.yml` с тремя стартовыми напитками (Эль шахтёра, Ягодная настойка, Тавернная медовуха), обновил журнал БЗ и отправил черновик **DEV-109** на проверку разработчику.",
        mutations: {
          kbUpdate: {
            articleId: "kb-cooking",
            recipeRowId: null,
            updatedCells: null,
            logEntry: {
              commit: "d61e88c",
              date: "Только что",
              summary: "Спроектирована интеграция напитков и алкоголя в слот «Бочка ферментации» внутри CulinaryCore.",
              filesChanged: ["plugins/CulinaryCore/recipes/fermented_drinks.yml", "kb/cooking.md"]
            }
          },
          devTaskCreate: {
            id: "dev-109",
            code: "DEV-109",
            title: "Интегрировать линейку напитков (алкоголь) в CulinaryCore",
            description: "Предложение ИИ-агента по расширению существующего плагина на готовку через слот «Бочка ферментации» (Эль шахтёра, Ягодная настойка, Медовуха) без создания отдельного плагина.",
            status: "ai_review",
            priority: "medium",
            branchId: "b-dev-board",
            spaceId: "dev",
            source: "mcp",
            assigneeId: "u-sergey",
            aiProposal: {
              summary: "Добавлены 3 рецепта ферментированных напитков на базе Хмеля, Солода и Ягод прямо в CulinaryCore. Конфликтов с системой сытости нет.",
              repoDiffSummary: "plugins/CulinaryCore/recipes/fermented_drinks.yml (+54 / -0)",
              kbArticleId: "kb-cooking",
              kbUpdatePreview: "Связано с kb-cooking: алкоголь использует «Бочку ферментации» и существующую таблицу качества ингредиентов.",
              awaitingHumanApproval: true
            },
            permissions: {
              owner: "edit",
              partner: "comment",
              coder: "edit",
              designer: "comment",
              moderator: "view"
            },
            userOverrides: [],
            tags: ["готовка", "алкоголь", "culinarycore", "ai-pr"],
            subtasks: [],
            comments: [
              {
                authorId: "gpt-agent",
                time: "Только что",
                text: "Предлагаю интегрировать в CulinaryCore вместо нового плагина. Ожидаю одобрения разработчика."
              }
            ],
            linkedKbIds: ["kb-cooking", "kb-event-harvest"]
          },
          newAiTask: {
            id: "ai-211",
            code: "AI-211",
            topic: "Прототипы фич",
            title: "Интеграция «Алкоголя» в слот ферментации CulinaryCore",
            status: "completed",
            duration: "13 сек",
            repoCommit: "d61e88c",
            kbUpdatedTitle: "Плагин на готовку (CulinaryCore)",
            summary: "Сформировал конфиг напитков внутри CulinaryCore и отправил DEV-109 на ревью.",
            linkedDevTaskCode: "DEV-109"
          }
        }
      }
    ]
  };

  const srvLaconioAnarchy = {
    id: "srv-laconio-anarchy",
    name: "Laconio Anarchy PvP (Сервер 2)",
    shortName: "Laconio PvP",
    badge: "PvP / Рейды",
    color: "#ef4444",
    serverStatus: {
      host: "localhost:25566",
      repo: "laconio-anarchy (main)",
      playersOnline: 124,
      maxPlayers: 200,
      tps: 19.62,
      mcpConnected: true,
      localPath: "C:\\Servers\\LaconioAnarchy\\plugins\\",
      syncState: "Repo Synced • MCP Active"
    },
    serverAnalytics: {
      tpsCurrent: 19.62,
      tpsTarget: 20.0,
      msptCurrent: 26.8,
      msptMax: 50.0,
      playersOnline: 124,
      playersMax: 200,
      peakToday: 158,
      newPlayersToday: 37,
      retention7d: "58%",
      ramUsedGb: 9.8,
      ramMaxGb: 16.0,
      cpuPercent: 64,
      diskUsedGb: 51.6,
      diskMaxGb: 100.0,
      uptime: "3д 08ч 11м",
      avgPingMs: 31,
      chunksLoaded: 6940,
      entitiesCount: 4380,
      activeSystemsLabel: "18 клановых щитов",
      history24h: [
        { time: "00:00", tps: 19.95, mspt: 15.0, online: 62 },
        { time: "02:00", tps: 20.0, mspt: 12.1, online: 41 },
        { time: "04:00", tps: 20.0, mspt: 10.4, online: 29 },
        { time: "06:00", tps: 19.98, mspt: 11.8, online: 33 },
        { time: "08:00", tps: 19.90, mspt: 16.2, online: 58 },
        { time: "10:00", tps: 19.82, mspt: 19.4, online: 84 },
        { time: "12:00", tps: 19.70, mspt: 23.5, online: 109 },
        { time: "14:00", tps: 19.55, mspt: 28.2, online: 132 },
        { time: "16:00", tps: 19.48, mspt: 30.1, online: 141 },
        { time: "18:00", tps: 18.12, mspt: 47.4, online: 158 },
        { time: "20:00", tps: 19.40, mspt: 31.0, online: 139 },
        { time: "Сейчас", tps: 19.62, mspt: 26.8, online: 124 }
      ],
      tickConsumers: [
        {
          id: "an-tc-tnt",
          name: "RaidExplosions (ТНТ и физика рейдов)",
          category: "Боевой плагин",
          sharePercent: 42,
          mspt: 11.3,
          status: "critical",
          note: "Просадка до 18.1 TPS во время массового рейда 40×40 (60+ зарядов ТНТ)",
          linkedKbId: "kb-an-raids",
          linkedDevCode: "PVP-203"
        },
        {
          id: "an-tc-grim",
          name: "GrimAC (Античит-проверки)",
          category: "Безопасность",
          sharePercent: 21,
          mspt: 5.6,
          status: "warn",
          note: "11 ложных киков Simulation при полёте на элитрах рядом со взрывом",
          linkedKbId: "kb-an-anticheat",
          linkedDevCode: "PVP-205"
        },
        {
          id: "an-tc-shields",
          name: "RaidShields (Купола и периметр)",
          category: "Защита баз",
          sharePercent: 16,
          mspt: 4.3,
          status: "ok",
          note: "18 активных куполов, проверка PearlGuard включена в PR PVP-202",
          linkedKbId: "kb-an-raids",
          linkedDevCode: "PVP-202"
        },
        {
          id: "an-tc-world",
          name: "Purpur World & PvP Combat",
          category: "Ядро сервера",
          sharePercent: 15,
          mspt: 4.0,
          status: "ok",
          note: "6 940 чанков, 4 380 сущностей",
          linkedKbId: null,
          linkedDevCode: null
        },
        {
          id: "an-tc-bloodmoon",
          name: "BloodMoon Event Engine",
          category: "Ивенты",
          sharePercent: 6,
          mspt: 1.6,
          status: "ok",
          note: "Ожидает пятничный запуск в 20:00 МСК",
          linkedKbId: "kb-an-bloodmoon",
          linkedDevCode: "PVP-204"
        }
      ],
      plugins: [
        {
          name: "RaidShields",
          version: "1.5.2",
          status: "active",
          repoPath: "plugins/RaidShields/",
          lastCommit: "f02a91c",
          syncedWithKb: true
        },
        {
          name: "RaidExplosions",
          version: "2.1.0",
          status: "warn",
          repoPath: "plugins/RaidExplosions/",
          lastCommit: "7c12f0a",
          syncedWithKb: true
        },
        {
          name: "GrimAC",
          version: "2.3.68-laconio",
          status: "warn",
          repoPath: "plugins/GrimAC/",
          lastCommit: "51b0e4d",
          syncedWithKb: true
        },
        {
          name: "BloodMoon",
          version: "1.3.0",
          status: "active",
          repoPath: "plugins/BloodMoon/",
          lastCommit: "6a881e2",
          syncedWithKb: true
        }
      ],
      consoleLogs: [
        { time: "15:22:04", level: "INFO", source: "Purpur", message: "Онлайн: 124/200 | TPS: 19.62 | MSPT: 26.8ms | Щитов: 18" },
        { time: "15:14:30", level: "GIT", source: "Claude-Agent", message: "Коммит f02a91c: PearlGuardListener.kt блокирует жемчуг на периметре щита (PVP-202)" },
        { time: "15:09:18", level: "WARN", source: "GrimAC", message: "Игрок Kestrel_PvP кикнут (Simulation, VL=14) во время полёта на элитрах -> PVP-205" },
        { time: "14:55:41", level: "ERR", source: "RaidExplosions", message: "Массовый взрыв (64 ТНТ) в чанке (412, -210): MSPT скачок до 47.4ms -> PVP-203" },
        { time: "14:32:00", level: "MCP", source: "AntigravityMCP", message: "Создан MCP-алерт PVP-202 по серии проникновений через угол щита" },
        { time: "14:10:12", level: "INFO", source: "BloodMoon", message: "Босс-бар обратного отсчёта синхронизирован с серверным анонсом" },
        { time: "13:50:44", level: "MCP", source: "TicketBridge", message: "9 кланов сообщили о завышенной цене подпитки Щита Т2 -> PVP-201" }
      ]
    },
    spaces: [
      {
        id: "anarchy-pvp",
        name: "PvP-баланс и плагины",
        shortLetter: "P",
        color: "#ef4444",
        iconType: "icon",
        iconValue: "flame",
        icon: "terminal",
        description: "Изолированная разработка боевого ядра, рейдов, ТНТ-механик и MCP-мониторинга Анархии.",
        permissions: {
          owner: "edit",
          partner: "view",
          coder: "edit",
          designer: "view",
          moderator: "none"
        },
        userOverrides: [],
        lists: [
          {
            id: "list-an-wipe",
            name: "Подготовка к вайпу #8",
            type: "dev-board",
            icon: "rocket",
            badge: "Вайп",
            description: "Прямой лист подготовки к новому вайпу Laconio Anarchy PvP.",
            permissions: {
              owner: "edit",
              partner: "comment",
              coder: "edit",
              designer: "view",
              moderator: "comment"
            },
            userOverrides: []
          }
        ],
        folders: [
          {
            id: "f-an-tasks",
            name: "Задачи PvP",
            permissions: {
              owner: "edit",
              partner: "comment",
              coder: "edit",
              designer: "view",
              moderator: "none"
            },
            userOverrides: [],
            lists: [
              {
                id: "b-an-dev-board",
                name: "Борда PvP-разработки",
                type: "dev-board",
                icon: "square-check",
                badge: "PvP + MCP",
                description: "Боевые механики, защита баз и хотфиксы Анархии. ИИ не закрывает задачи без аппрува.",
                permissions: {
                  owner: "edit",
                  partner: "comment",
                  coder: "edit",
                  designer: "view",
                  moderator: "none"
                },
                userOverrides: []
              },
              {
                id: "b-an-ai-board",
                name: "ИИ-Агент (Анархия)",
                type: "ai-board",
                icon: "sparkles",
                badge: "Изолировано",
                description: "Автономный анализ логов рейдов, античита и PvP-баланса.",
                permissions: {
                  owner: "edit",
                  partner: "view",
                  coder: "edit",
                  designer: "none",
                  moderator: "none"
                },
                userOverrides: []
              },
              {
                id: "b-an-mcp",
                name: "MCP-алерты рейдов",
                type: "dev-board",
                icon: "plug",
                badge: "MCP",
                filterTag: "mcp",
                description: "Автоматические алерты античита и профайлера с localhost:25566.",
                permissions: {
                  owner: "edit",
                  partner: "view",
                  coder: "edit",
                  designer: "none",
                  moderator: "none"
                },
                userOverrides: []
              }
            ]
          },
          {
            id: "f-an-ops",
            name: "Операции",
            permissions: {
              owner: "edit",
              partner: "edit",
              coder: "edit",
              designer: "comment",
              moderator: "none"
            },
            userOverrides: [],
            lists: [
              {
                id: "b-an-chat",
                name: "Штаб Laconio PvP",
                type: "chat",
                icon: "message",
                badge: "Live",
                description: "Оперативный канал по рейдам, вайпам и горячим фиксам.",
                permissions: {
                  owner: "edit",
                  partner: "edit",
                  coder: "edit",
                  designer: "comment",
                  moderator: "comment"
                },
                userOverrides: []
              }
            ]
          }
        ]
      },
      {
        id: "anarchy-kb",
        name: "База знаний Анархии",
        shortLetter: "Б",
        color: "#f97316",
        iconType: "icon",
        iconValue: "book",
        icon: "book",
        description: "Спецификация рейдов, клановых щитов, ивента «Кровавая Луна» и политики античита.",
        permissions: {
          owner: "edit",
          partner: "edit",
          coder: "edit",
          designer: "comment",
          moderator: "view"
        },
        userOverrides: [],
        folders: [
          {
            id: "f-an-kb-docs",
            name: "Механики и события",
            permissions: {
              owner: "edit",
              partner: "edit",
              coder: "edit",
              designer: "comment",
              moderator: "view"
            },
            userOverrides: [],
            lists: [
              {
                id: "b-an-kb-raids",
                name: "Механика рейдов и щитов",
                type: "kb",
                articleId: "kb-an-raids",
                kbCategory: "mechanics",
                icon: "cog",
                badge: "Авто-синк",
                description: "Параметры взрывчатки, клановых щитов и времени рейда.",
                permissions: {
                  owner: "edit",
                  partner: "comment",
                  coder: "edit",
                  designer: "comment",
                  moderator: "view"
                },
                userOverrides: []
              },
              {
                id: "b-an-kb-bloodmoon",
                name: "Ивент «Кровавая Луна»",
                type: "kb",
                articleId: "kb-an-bloodmoon",
                kbCategory: "events",
                icon: "calendar",
                badge: "Ивент",
                description: "Хроника ночного PvP-ивента с двойным дропом и элитными рейдами.",
                permissions: {
                  owner: "edit",
                  partner: "edit",
                  coder: "view",
                  designer: "edit",
                  moderator: "comment"
                },
                userOverrides: []
              },
              {
                id: "b-an-kb-anticheat",
                name: "Античит и правила PvP",
                type: "kb",
                articleId: "kb-an-anticheat",
                kbCategory: "concept",
                icon: "shield",
                badge: "Правила",
                description: "Пороги GrimAC, политика разбанов и известные боли комьюнити Анархии.",
                permissions: {
                  owner: "edit",
                  partner: "edit",
                  coder: "comment",
                  designer: "view",
                  moderator: "edit"
                },
                userOverrides: []
              }
            ]
          }
        ]
      },
      {
        id: "anarchy-mod",
        name: "Античит и модерация",
        shortLetter: "А",
        color: "#10b981",
        iconType: "icon",
        iconValue: "shield",
        icon: "shield",
        description: "Репорты на читеров, спорные рейды и калибровка GrimAC.",
        permissions: {
          owner: "edit",
          partner: "edit",
          coder: "view",
          designer: "none",
          moderator: "edit"
        },
        userOverrides: [],
        folders: [
          {
            id: "f-an-mod",
            name: "Контроль нарушений",
            permissions: {
              owner: "edit",
              partner: "edit",
              coder: "view",
              designer: "none",
              moderator: "edit"
            },
            userOverrides: [],
            lists: [
              {
                id: "b-an-mod-board",
                name: "Тикеты и античит-логи",
                type: "dev-board",
                icon: "shield",
                badge: "Модерация",
                spaceFilter: "anarchy-mod",
                description: "Ложные срабатывания античита и жалобы на эксплойты баз.",
                permissions: {
                  owner: "edit",
                  partner: "edit",
                  coder: "view",
                  designer: "none",
                  moderator: "edit"
                },
                userOverrides: []
              }
            ]
          }
        ]
      }
    ],

    devTasks: [
      {
        id: "pvp-201",
        code: "PVP-201",
        title: "Сбалансировать стоимость содержания «Кланового щита Т2»",
        description: "Малые PvP-кланы жалуются, что зарядка щита Т2 требует 24 обсидиановых ядра за 6 часов — ночной оффлайн-рейд становится неизбежным.",
        status: "backlog",
        priority: "critical",
        branchId: "b-an-dev-board",
        spaceId: "anarchy-pvp",
        source: "human",
        assigneeId: "u-ivan",
        aiProposal: null,
        permissions: {
          owner: "edit",
          partner: "comment",
          coder: "edit",
          designer: "view",
          moderator: "comment"
        },
        userOverrides: [],
        tags: ["рейды", "щит", "баланс"],
        subtasks: [
          {
            id: "st-201-1",
            code: "PVP-201.1",
            title: "Снизить tier2_cost_per_6h в RaidShields/config.yml (24 → 12)",
            done: false,
            assigneeId: "u-ivan",
            linkedKbId: "kb-an-raids"
          },
          {
            id: "st-201-2",
            code: "PVP-201.2",
            title: "Сверить баланс притока ядер с «Кровавой Луной»",
            done: false,
            assigneeId: "u-dmitry",
            linkedKbId: "kb-an-bloodmoon"
          }
        ],
        comments: [
          {
            authorId: "u-maksim",
            time: "Сегодня, 12:10",
            text: "После вчерашнего вайпа 9 кланов написали, что щит Т2 сжирает все ресурсы за одну ночь."
          }
        ],
        linkedKbIds: ["kb-an-raids", "kb-an-anticheat"]
      },
      {
        id: "pvp-202",
        code: "PVP-202",
        title: "Закрыть эксплойт прохода сквозь клановый щит на эндер-жемчуге",
        description: "MCP зафиксировал серию проникновений внутрь активного щита через бросок эндер-жемчуга в угол блока. Claude Sonnet 5.5 подготовил фикс и тест.",
        status: "ai_review",
        priority: "critical",
        branchId: "b-an-mcp",
        spaceId: "anarchy-pvp",
        source: "mcp",
        assigneeId: "u-sergey",
        aiProposal: {
          agentModel: "Claude Sonnet 5.5",
          summary: "Добавлена проверка траектории ProjectileHitEvent до телепортации и отмена жемчуга при пересечении AABB кланового щита.",
          repoDiffSummary: "plugins/RaidShields/src/PearlGuardListener.kt (+29 / -4)",
          kbArticleId: "kb-an-raids",
          kbUpdatePreview: "В статью «Механика рейдов и клановых щитов» добавлено правило блокировки телепортаций через периметр активного щита.",
          awaitingHumanApproval: true
        },
        permissions: {
          owner: "edit",
          partner: "view",
          coder: "edit",
          designer: "none",
          moderator: "view"
        },
        userOverrides: [],
        tags: ["эксплойт", "mcp", "ai-pr"],
        subtasks: [
          {
            id: "st-202-1",
            code: "PVP-202.1",
            title: "Проверка пересечения AABB купола в PearlGuardListener",
            done: true,
            assigneeId: "claude-agent",
            linkedKbId: "kb-an-raids"
          },
          {
            id: "st-202-2",
            code: "PVP-202.2",
            title: "Ручная проверка углового броска и аппрув патча",
            done: false,
            assigneeId: "u-sergey",
            linkedKbId: "kb-an-raids"
          }
        ],
        comments: [
          {
            authorId: "claude-agent",
            time: "Сегодня, 15:12",
            text: "Патч проверен на localhost:25566. Жду одобрения кодера перед мержем."
          }
        ],
        linkedKbIds: ["kb-an-raids"]
      },
      {
        id: "pvp-203",
        code: "PVP-203",
        title: "Оптимизировать расчёт взрывов ТНТ при массовых рейдах 40×40",
        description: "MCP-профайлер показал кратковременное падение до 18.1 TPS при одновременном подрыве 60+ зарядов ТНТ.",
        status: "in_progress",
        priority: "high",
        branchId: "b-an-mcp",
        spaceId: "anarchy-pvp",
        source: "mcp",
        assigneeId: "u-sergey",
        aiProposal: null,
        permissions: {
          owner: "edit",
          partner: "view",
          coder: "edit",
          designer: "none",
          moderator: "none"
        },
        userOverrides: [],
        tags: ["tps", "тнт", "mcp-alert"],
        subtasks: [
          {
            id: "st-203-1",
            code: "PVP-203.1",
            title: "Батчинг разрушаемых блоков взрыва по 128 за тик",
            done: true,
            assigneeId: "u-sergey",
            linkedKbId: "kb-an-raids"
          },
          {
            id: "st-203-2",
            code: "PVP-203.2",
            title: "Стресс-тест на 80 зарядах ТНТ на localhost:25566",
            done: false,
            assigneeId: "u-sergey",
            linkedKbId: "kb-an-raids"
          }
        ],
        comments: [],
        linkedKbIds: ["kb-an-raids"]
      },
      {
        id: "pvp-204",
        code: "PVP-204",
        title: "Добавить таймер «Кровавой Луны» в босс-бар и анонс в чат",
        description: "Игроки должны видеть обратный отсчёт за 30 минут до начала ночного PvP-ивента.",
        status: "done",
        priority: "medium",
        branchId: "b-an-dev-board",
        spaceId: "anarchy-pvp",
        source: "human",
        assigneeId: "u-alina",
        aiProposal: null,
        permissions: {
          owner: "edit",
          partner: "comment",
          coder: "edit",
          designer: "edit",
          moderator: "view"
        },
        userOverrides: [],
        tags: ["ивент", "кровавая-луна"],
        subtasks: [],
        comments: [],
        linkedKbIds: ["kb-an-bloodmoon"]
      },
      {
        id: "pvp-205",
        code: "PVP-205",
        title: "Ложные кики античита GrimAC при прыжке с элитры на рейде",
        description: "Модерация собрала 11 апелляций после последнего обновления GrimAC: игроков кикает за Simulation при взрыве рядом.",
        status: "backlog",
        priority: "high",
        branchId: "b-an-mod-board",
        spaceId: "anarchy-mod",
        source: "mcp",
        assigneeId: "u-maksim",
        aiProposal: null,
        permissions: {
          owner: "edit",
          partner: "edit",
          coder: "view",
          designer: "none",
          moderator: "edit"
        },
        userOverrides: [],
        tags: ["античит", "модерация", "mcp"],
        subtasks: [],
        comments: [],
        linkedKbIds: ["kb-an-anticheat"]
      }
    ],

    aiTasks: [
      {
        id: "ai-301",
        code: "AI-301",
        topic: "Баланс и PvP",
        title: "Анализ логов оффлайн-рейдов за 7 дней после вайпа",
        agentModel: "GPT",
        status: "completed",
        duration: "16 сек",
        repoCommit: "7c12f0a",
        kbUpdatedTitle: "Механика рейдов и клановых щитов",
        summary: "Выявлено, что 68% малых кланов теряют базу из-за слишком дорогой подпитки Щита Т2.",
        linkedDevTaskCode: "PVP-201"
      },
      {
        id: "ai-302",
        code: "AI-302",
        topic: "Античит и баги",
        title: "Патч защиты кланового щита от эндер-жемчуга",
        agentModel: "Claude",
        status: "completed",
        duration: "21 сек",
        repoCommit: "f02a91c",
        kbUpdatedTitle: "Механика рейдов и клановых щитов",
        summary: "Закрыт обход периметра через угловой бросок жемчуга, отправлен PR в PVP-202.",
        linkedDevTaskCode: "PVP-202"
      },
      {
        id: "ai-303",
        code: "AI-303",
        topic: "Синхронизация БЗ",
        title: "Синхронизация таблицы лута «Кровавой Луны» с конфигом",
        agentModel: "Gemini",
        status: "running",
        duration: "в процессе",
        repoCommit: null,
        kbUpdatedTitle: "Ивент «Кровавая Луна»",
        summary: "Сверяет шансы выпадения мифических чар в plugins/BloodMoon/loot.yml.",
        linkedDevTaskCode: "PVP-204"
      },
      {
        id: "ai-304",
        code: "AI-304",
        topic: "Античит и баги",
        title: "Разбор 11 ложных киков GrimAC на элитрах",
        agentModel: "Claude",
        status: "queued",
        duration: "в очереди",
        repoCommit: null,
        kbUpdatedTitle: "Античит и правила PvP",
        summary: "Подготовит безопасное исключение velocity-импульса от ТНТ-взрыва.",
        linkedDevTaskCode: "PVP-205"
      }
    ],

    futureConcepts: [
      {
        id: "concept-siege-ram",
        title: "Осадный таран (Концепт)",
        category: "Будущая фича",
        summary: "Контролируемый инструмент взлома клановых щитов в рейд-окно, снижающий лаг от 60+ зарядов ТНТ.",
        linkedKbIds: ["kb-an-raids", "kb-an-bloodmoon"],
        linkedTaskIds: ["pvp-203"]
      }
    ],

    obsidianLinks: [
      { source: "pvp-201", target: "kb-an-raids", label: "меняет конфиг" },
      { source: "pvp-202", target: "kb-an-raids", label: "закрывает эксплойт" },
      { source: "pvp-203", target: "kb-an-raids", label: "оптимизирует ТНТ" },
      { source: "pvp-205", target: "kb-an-anticheat", label: "калибрует GrimAC" },
      { source: "kb-an-bloodmoon", target: "kb-an-raids", label: "питает ядрами" },
      { source: "concept-siege-ram", target: "kb-an-raids", label: "заменяет спам ТНТ" },
      { source: "concept-siege-ram", target: "pvp-203", label: "снижает нагрузку" }
    ],

    knowledgeBase: {
      categories: [
        { id: "mechanics", name: "Механики PvP", icon: "cog" },
        { id: "events", name: "Ивенты Анархии", icon: "calendar" },
        { id: "concept", name: "Античит и правила", icon: "compass" }
      ],
      articles: [
        {
          id: "kb-an-raids",
          categoryId: "mechanics",
          title: "Механика рейдов и клановых щитов",
          subtitle: "Ядро Laconio Anarchy PvP • Авто-синхронизация с plugins/RaidShields/",
          updatedAt: "Сегодня, 15:14",
          updatedBy: "Claude Agent (авто-синк)",
          autoSync: true,
          repoPath: "plugins/RaidShields/config.yml",
          tags: ["рейды", "щиты", "pvp", "анархия"],
          summary: "Клановые щиты защищают базы от оффлайн-рейдов в ночное окно, но требуют регулярной подпитки обсидиановыми ядрами. В активное рейд-окно (18:00–23:00 МСК) щит ослабляется до 40% прочности.",
          materials: [
            { name: "Обсидиановое ядро", tier: "Т2", source: "Шахты Энда и дроп Кровавой Луны", note: "Топливо для зарядки клановых щитов." },
            { name: "Усиленный ТНТ", tier: "Т2", source: "Крафт из пороха и серы", note: "Пробивает укреплённый обсидиан за 3 взрыва." }
          ],
          stations: [
            { name: "Генератор щита Т1", tier: "Tier 1", power: "Обсидиановые ядра", role: "Купол радиусом 16 блоков для соло и дуо-баз." },
            { name: "Генератор щита Т2", tier: "Tier 2", power: "Обсидиановые ядра", role: "Клановый купол 48 блоков с защитой от телепортаций." }
          ],
          recipeTable: {
            headers: ["Объект", "Уровень", "Расход / Параметры", "Окно защиты", "Статус баланса"],
            rows: [
              {
                id: "recipe-clan-shield",
                flagged: true,
                updatedByAi: false,
                cells: [
                  "Клановый щит Т2 (подпитка)",
                  "Tier 2",
                  "24× Обсидиановое ядро / 6 ч",
                  "00:00–18:00 МСК",
                  "Слишком дорого (жалобы кланов)"
                ]
              },
              {
                id: "recipe-tnt-charge",
                flagged: false,
                updatedByAi: false,
                cells: [
                  "Усиленный ТНТ-заряд",
                  "Tier 2",
                  "4× Пороховой блок, 2× Сера",
                  "Рейд-окно",
                  "Сбалансировано"
                ]
              }
            ]
          },
          sections: [
            {
              heading: "Защита периметра",
              body: "Внутри активного купола запрещена телепортация эндер-жемчугом и хорусами (патч PVP-202 на ревью)."
            }
          ],
          aiContextLinks: [
            {
              targetArticleId: "kb-an-bloodmoon",
              futureFeature: "Дроп обсидиановых ядер в Кровавой Луне",
              relation: "Связь экономики рейдов с ночным ивентом",
              hint: "При правке стоимости щита учитывать приток ядер с ивента «Кровавая Луна»."
            }
          ],
          autoUpdateHistory: [
            {
              commit: "f02a91c",
              agentModel: "Claude",
              date: "Сегодня, 15:12",
              summary: "Задокументирована блокировка эндер-жемчуга по периметру купола (PVP-202).",
              filesChanged: ["plugins/RaidShields/src/PearlGuardListener.kt"]
            }
          ]
        },
        {
          id: "kb-an-bloodmoon",
          categoryId: "events",
          title: "Ивент «Кровавая Луна»",
          subtitle: "Еженедельный ночной PvP-ивент на удержание алтарей",
          updatedAt: "Вчера, 23:10",
          updatedBy: "Алина Белова",
          autoSync: false,
          repoPath: "plugins/BloodMoon/loot.yml",
          tags: ["ивент", "pvp", "дроп"],
          meta: {
            dates: "Каждую пятницу, 20:00–22:00 МСК",
            playersCount: "210 уникальных / пик 148",
            goal: "Создать точку притяжения для клановых сражений и выдавать топливо для щитов",
            outcome: "Онлайн в пятницу вырос на 44%, 14 активных клановых замесов за вечер"
          },
          summary: "На карте открываются 3 кровавых алтаря. Кланы сражаются за контроль точек, получая обсидиановые ядра, мифические книги и усиленный ТНТ.",
          timeline: [
            { day: "20:00 МСК", text: "Активация багрового неба и спавн 3 алтарей в зоне PvP." },
            { day: "21:00 МСК", text: "Выброс центрального метеорита с тройным лутом." },
            { day: "22:00 МСК", text: "Подведение итогов по убийствам и начисление клановых очков." }
          ],
          sections: [
            {
              heading: "Выводы после последнего запуска",
              body: "Крупные кланы забирают 80% метеорита — стоит добавить мини-сундуки на окраинах для групп по 2–3 игрока."
            }
          ],
          aiContextLinks: [
            {
              targetArticleId: "kb-an-raids",
              futureFeature: "Экономика обсидиановых ядер",
              relation: "Основной источник топлива щитов",
              hint: "Изменение дропа Кровавой Луны напрямую влияет на живучесть баз."
            }
          ],
          autoUpdateHistory: [
            {
              commit: "6a881e2",
              agentModel: "GPT",
              date: "Вчера, 23:15",
              summary: "Добавлена статистика по пику 148 игроков и распределению лута между кланами.",
              filesChanged: ["plugins/BloodMoon/loot.yml"]
            }
          ]
        },
        {
          id: "kb-an-anticheat",
          categoryId: "concept",
          title: "Античит и правила PvP Анархии",
          subtitle: "Конфигурация GrimAC и главные боли игроков Laconio PvP",
          updatedAt: "Сегодня, 10:40",
          updatedBy: "Максим Громов",
          autoSync: false,
          repoPath: "plugins/GrimAC/punishments.yml",
          tags: ["античит", "правила", "модерация"],
          meta: {
            dates: "Вайп #7 (ноябрь 2026)",
            playersCount: "Ядро 300+ PvP-игроков",
            goal: "Жёсткая честная Анархия без читов и без душных ложных киков",
            outcome: "96% читеров ловятся автоматически за <40 сек"
          },
          summary: "На Анархии разрешены рейды, альянсы и предательства, но действует нулевая терпимость к читам, дюпам и обходу щитов.",
          painPoints: [
            {
              id: "an-pp-1",
              severity: "high",
              title: "Высокая цена подпитки Щита Т2",
              context: "Малые команды не выдерживают ночной фарм ядер.",
              status: "В работе (PVP-201)"
            },
            {
              id: "an-pp-2",
              severity: "medium",
              title: "Ложные кики GrimAC при полёте на элитрах рядом со взрывом",
              context: "Игроки теряют инвентарь в комбат-логе из-за кика.",
              status: "В очереди (PVP-205)"
            }
          ],
          sections: [
            {
              heading: "Правило для ИИ-агентов на Сервере 2",
              body: "Никогда не ослаблять проверки Combat/KillAura без явного подтверждения старшего разработчика."
            }
          ],
          aiContextLinks: [
            {
              targetArticleId: "kb-an-raids",
              futureFeature: "Безопасные границы щитов",
              relation: "Профилактика эксплойтов",
              hint: "Любые правки щитов проверять на обход эндер-жемчугом и элитрами."
            }
          ],
          autoUpdateHistory: []
        }
      ]
    },

    teamChat: [
      {
        id: "an-msg-1",
        channelId: "b-an-chat",
        authorId: "u-maksim",
        time: "12:12",
        text: "На Laconio PvP пик 124 игрока, но малые кланы просят срочно снизить расход ядер на Клановый щит Т2 (PVP-201).",
        linkedTaskCode: "PVP-201",
        linkedKbId: "kb-an-raids"
      },
      {
        id: "an-msg-2",
        channelId: "b-an-chat",
        authorId: "claude-agent",
        time: "15:13",
        modelTag: "Claude Sonnet 5.5",
        text: "Закрыл эксплойт с эндер-жемчугом в PVP-202 на localhost:25566, обновил статью рейдов. Жду одобрения разработчика на борде.",
        linkedTaskCode: "PVP-202",
        linkedKbId: "kb-an-raids"
      },
      {
        id: "an-msg-3",
        channelId: "b-an-chat",
        authorId: "u-sergey",
        time: "15:20",
        text: "Принял, сейчас проверю PVP-202 и параллельно добью оптимизацию взрывов ТНТ.",
        linkedTaskCode: "PVP-203",
        linkedKbId: null
      }
    ],

    chatChannels: [
      {
        id: "ch-an-v-staff",
        name: "Штаб PvP",
        kind: "voice",
        category: "Голосовые каналы",
        topic: "Оперативная голосовая связь команды Laconio Anarchy PvP",
        isPrivate: false,
        permissions: {
          owner: "edit",
          partner: "edit",
          coder: "comment",
          designer: "comment",
          moderator: "comment"
        },
        userOverrides: [],
        activeVoiceUserIds: [],
        messages: [
          {
            id: "ch-an-v-staff-m1",
            authorId: "u-sergey",
            time: "15:18",
            text: "В голосе тестируем просадку ТНТ 40×40 (PVP-203) и проверяем фикс эндер-жемчуга.",
            isAI: false,
            linkedTaskCode: "PVP-203",
            linkedKbId: "kb-an-raids"
          }
        ]
      },
      {
        id: "ch-an-v-anticheat",
        name: "Античит-комната",
        kind: "voice",
        category: "Голосовые каналы",
        topic: "Закрытый разбор реплеев GrimAC и подозрительных рейдов",
        isPrivate: true,
        permissions: {
          owner: "edit",
          partner: "view",
          coder: "edit",
          designer: "none",
          moderator: "edit"
        },
        userOverrides: [],
        activeVoiceUserIds: [],
        messages: [
          {
            id: "ch-an-v-ac-m1",
            authorId: "u-maksim",
            time: "14:55",
            text: "Скинул 3 реплея с ложными киками на элитрах (PVP-205) для вечернего разбора.",
            isAI: false,
            linkedTaskCode: "PVP-205",
            linkedKbId: "kb-an-anticheat"
          }
        ]
      },
      {
        id: "ch-an-general",
        name: "общий-чат",
        kind: "text",
        category: "Текстовые каналы",
        topic: "Общий рабочий канал Laconio Anarchy PvP",
        isPrivate: false,
        permissions: {
          owner: "edit",
          partner: "edit",
          coder: "edit",
          designer: "comment",
          moderator: "comment"
        },
        userOverrides: [],
        activeVoiceUserIds: [],
        messages: [
          {
            id: "an-msg-1",
            authorId: "u-maksim",
            time: "12:12",
            text: "На Laconio PvP пик 124 игрока, но малые кланы просят срочно снизить расход ядер на Клановый щит Т2 (PVP-201).",
            isAI: false,
            linkedTaskCode: "PVP-201",
            linkedKbId: "kb-an-raids"
          },
          {
            id: "an-msg-2",
            authorId: "claude-agent",
            time: "15:13",
            modelTag: "Claude Sonnet 5.5",
            text: "Закрыл эксплойт с эндер-жемчугом в PVP-202 на localhost:25566, обновил статью рейдов. Жду одобрения разработчика на борде.",
            isAI: true,
            linkedTaskCode: "PVP-202",
            linkedKbId: "kb-an-raids"
          },
          {
            id: "an-msg-3",
            authorId: "u-sergey",
            time: "15:20",
            text: "Принял, сейчас проверю PVP-202 и параллельно добью оптимизацию взрывов ТНТ.",
            isAI: false,
            linkedTaskCode: "PVP-203",
            linkedKbId: null
          }
        ]
      },
      {
        id: "ch-an-balance",
        name: "pvp-баланс-и-рейды",
        kind: "text",
        category: "Текстовые каналы",
        topic: "Клановые щиты, ТНТ-рейды и ивент «Кровавая Луна»",
        isPrivate: true,
        permissions: {
          owner: "edit",
          partner: "edit",
          coder: "edit",
          designer: "comment",
          moderator: "view"
        },
        userOverrides: [],
        activeVoiceUserIds: [],
        messages: [
          {
            id: "ch-an-bal-m1",
            authorId: "u-dmitry",
            time: "13:05",
            text: "Если снизим подпитку Щита Т2 до 12 ядер (PVP-201), стоит добавить 4 окраинных мини-сундука в «Кровавую Луну», чтобы малые отряды тоже могли добывать топливо.",
            isAI: false,
            linkedTaskCode: "PVP-201",
            linkedKbId: "kb-an-bloodmoon"
          },
          {
            id: "ch-an-bal-m2",
            authorId: "gpt-agent",
            time: "13:10",
            modelTag: "GPT-5.3",
            text: "Подтверждаю по логам вайпа: 68% малых кланов теряют базу в первую же ночь при расходе 24 ядра/6ч. Оптимум — 12 ядер.",
            isAI: true,
            linkedTaskCode: "PVP-201",
            linkedKbId: "kb-an-raids"
          }
        ]
      },
      {
        id: "ch-an-anticheat",
        name: "античит-алерты",
        kind: "text",
        category: "Текстовые каналы",
        topic: "Срабатывания GrimAC, апелляции и защита периметра щитов",
        isPrivate: true,
        permissions: {
          owner: "edit",
          partner: "view",
          coder: "edit",
          designer: "none",
          moderator: "edit"
        },
        userOverrides: [],
        activeVoiceUserIds: [],
        messages: [
          {
            id: "ch-an-ac-m1",
            authorId: "u-maksim",
            time: "14:40",
            text: "За последний час 4 новых тикета на ложный кик GrimAC (Simulation) при прыжке с элитры во время взрыва ТНТ (PVP-205).",
            isAI: false,
            linkedTaskCode: "PVP-205",
            linkedKbId: "kb-an-anticheat"
          },
          {
            id: "ch-an-ac-m2",
            authorId: "claude-agent",
            time: "15:14",
            modelTag: "Claude Sonnet 5.5",
            text: "[MCP · RaidShields] Патч PearlGuardListener.kt (f02a91c) полностью блокирует проход через углы щита на жемчуге. Ждёт аппрув в PVP-202.",
            isAI: true,
            linkedTaskCode: "PVP-202",
            linkedKbId: "kb-an-raids"
          }
        ]
      }
    ],

    agentDemoScenarios: [
      {
        id: "sc-an-shield-balance",
        title: "Снизить стоимость Кланового щита Т2",
        shortLabel: "Баланс Щита Т2",
        recommendedModel: "claude-sonnet-5-5",
        prompt: "Кланы жалуются, что Клановый щит Т2 требует 24 обсидиановых ядра за 6 часов. Снизь расход до 12 ядер в RaidShields, обнови БЗ и отправь PVP-201 на проверку.",
        steps: [
          {
            title: "Анализ БЗ «Механика рейдов и щитов»",
            detail: "Проверяю текущий расход в kb-an-raids (24× Обсидиановое ядро / 6 ч) и статистику оффлайн-рейдов.",
            target: "kb-an-raids"
          },
          {
            title: "Правка конфига на localhost:25566",
            detail: "Обновляю plugins/RaidShields/config.yml: tier2_cost_per_6h: 24 → 12. Hot-reload выполнен.",
            target: "plugins/RaidShields/config.yml"
          },
          {
            title: "Синхронизация таблицы в Базе знаний",
            detail: "Обновляю строку Кланового щита Т2 в kb-an-raids и записываю коммит a91c40e.",
            target: "kb-an-raids"
          },
          {
            title: "Отправка PVP-201 на аппрув разработчику",
            detail: "Перевожу задачу в «На проверке у разработчика (от ИИ)».",
            target: "PVP-201"
          }
        ],
        responseSummary: "Готово! Снизил стоимость подпитки **Кланового щита Т2** вдвое (`12× Обсидиановое ядро / 6 ч`) на локальном сервере `localhost:25566`, обновил таблицу в Базе знаний Анархии и перевёл **PVP-201** на проверку разработчику.",
        mutations: {
          kbUpdate: {
            articleId: "kb-an-raids",
            recipeRowId: "recipe-clan-shield",
            updatedCells: [
              "Клановый щит Т2 (подпитка)",
              "Tier 2",
              "12× Обсидиановое ядро / 6 ч",
              "00:00–18:00 МСК",
              "Обновлено агентом (ждёт аппрува)"
            ],
            logEntry: {
              commit: "a91c40e",
              date: "Только что",
              summary: "Снижен расход подпитки Кланового щита Т2: 24 → 12 Обсидиановых ядер за 6 часов.",
              filesChanged: ["plugins/RaidShields/config.yml", "kb/anarchy-raids.md"]
            }
          },
          devTaskUpdate: {
            taskId: "pvp-201",
            code: "PVP-201",
            newStatus: "ai_review",
            aiProposal: {
              summary: "Снижена стоимость содержания Кланового щита Т2 (24→12 ядер за 6 ч) в plugins/RaidShields/config.yml. БЗ обновлена.",
              repoDiffSummary: "plugins/RaidShields/config.yml (+2 / -2) • hot-reload OK на localhost:25566",
              kbArticleId: "kb-an-raids",
              kbUpdatePreview: "Таблица щитов обновлена: Клановый щит Т2 теперь потребляет 12× Обсидиановое ядро / 6 ч.",
              awaitingHumanApproval: true
            }
          },
          newAiTask: {
            id: "ai-305",
            code: "AI-305",
            topic: "Баланс и PvP",
            title: "Ребаланс подпитки Кланового щита Т2 (PVP-201)",
            status: "completed",
            duration: "12 сек",
            repoCommit: "a91c40e",
            kbUpdatedTitle: "Механика рейдов и клановых щитов",
            summary: "Снижена цена содержания щита на 50%, отправлено на аппрув в PVP-201.",
            linkedDevTaskCode: "PVP-201"
          }
        }
      },
      {
        id: "sc-an-bloodmoon-loot",
        title: "Добавить мини-сундуки в «Кровавую Луну»",
        shortLabel: "Лут Кровавой Луны",
        recommendedModel: "gpt-5-3",
        prompt: "В ивенте Кровавая Луна топ-кланы забирают весь метеорит. Добавь 4 окраинных мини-сундука для малых групп в loot.yml и оформи задачу на проверку.",
        steps: [
          {
            title: "Чтение хроники «Кровавая Луна»",
            detail: "Проверяю выводы последнего запуска и распределение обсидиановых ядер в kb-an-bloodmoon.",
            target: "kb-an-bloodmoon"
          },
          {
            title: "Обновление таблицы лута BloodMoon",
            detail: "Добавляю 4 точки спавна окраинных мини-сундуков в plugins/BloodMoon/loot.yml.",
            target: "plugins/BloodMoon/loot.yml"
          },
          {
            title: "Обновление журнала БЗ и создание ревью",
            detail: "Записываю коммит и создаю задачу PVP-206 в колонке проверки разработчика.",
            target: "PVP-206"
          }
        ],
        responseSummary: "Подготовил конфигурацию 4 окраинных мини-сундуков для малых групп в `plugins/BloodMoon/loot.yml` (2–4 обсидиановых ядра, без мифических книг), обновил журнал БЗ и создал задачу **PVP-206** на проверку разработчику.",
        mutations: {
          kbUpdate: {
            articleId: "kb-an-bloodmoon",
            recipeRowId: null,
            updatedCells: null,
            logEntry: {
              commit: "e44b19d",
              date: "Только что",
              summary: "Добавлены 4 окраинных мини-сундука для дуо/трио-групп в ивент «Кровавая Луна».",
              filesChanged: ["plugins/BloodMoon/loot.yml"]
            }
          },
          devTaskCreate: {
            id: "pvp-206",
            code: "PVP-206",
            title: "Добавить 4 окраинных мини-сундука в ивент «Кровавая Луна»",
            description: "Расширение лут-таблицы для вовлечения малых PvP-групп без обесценивания центрального метеорита.",
            status: "ai_review",
            priority: "medium",
            branchId: "b-an-dev-board",
            spaceId: "anarchy-pvp",
            source: "mcp",
            assigneeId: "u-ivan",
            aiProposal: {
              summary: "Добавлен спавн 4 мини-сундуков на периферии карты BloodMoon с 2–4 ядрами для малых групп.",
              repoDiffSummary: "plugins/BloodMoon/loot.yml (+28 / -2)",
              kbArticleId: "kb-an-bloodmoon",
              kbUpdatePreview: "Обновлён раздел выводов и авто-журнал статьи «Кровавая Луна».",
              awaitingHumanApproval: true
            },
            permissions: {
              owner: "edit",
              partner: "comment",
              coder: "edit",
              designer: "comment",
              moderator: "view"
            },
            userOverrides: [],
            tags: ["ивент", "лут", "ai-pr"],
            subtasks: [],
            comments: [],
            linkedKbIds: ["kb-an-bloodmoon", "kb-an-raids"]
          },
          newAiTask: {
            id: "ai-306",
            code: "AI-306",
            topic: "Баланс и PvP",
            title: "Генерация мини-сундуков для малых групп в «Кровавой Луне»",
            status: "completed",
            duration: "11 сек",
            repoCommit: "e44b19d",
            kbUpdatedTitle: "Ивент «Кровавая Луна»",
            summary: "Сформировал конфиг окраинного лута и передал PVP-206 на аппрув.",
            linkedDevTaskCode: "PVP-206"
          }
        }
      }
    ]
  };

  const srvLaconioCreative = {
    id: "srv-laconio-creative",
    name: "Laconio Mini-Games (Сервер 3)",
    shortName: "Laconio Games",
    badge: "Ивенты",
    color: "#10b981",
    serverStatus: {
      host: "localhost:25567",
      repo: "laconio-minigames (main)",
      playersOnline: 41,
      maxPlayers: 120,
      tps: 20.0,
      mcpConnected: true,
      localPath: "C:\\Servers\\LaconioGames\\plugins\\",
      syncState: "Repo Synced • MCP Active"
    },
    serverAnalytics: {
      tpsCurrent: 20.0,
      tpsTarget: 20.0,
      msptCurrent: 11.2,
      msptMax: 50.0,
      playersOnline: 41,
      playersMax: 120,
      peakToday: 88,
      newPlayersToday: 26,
      retention7d: "71%",
      ramUsedGb: 4.1,
      ramMaxGb: 8.0,
      cpuPercent: 27,
      diskUsedGb: 18.4,
      diskMaxGb: 60.0,
      uptime: "11д 04ч 50м",
      avgPingMs: 22,
      chunksLoaded: 2180,
      entitiesCount: 940,
      activeSystemsLabel: "24 активных арены",
      history24h: [
        { time: "00:00", tps: 20.0, mspt: 7.4, online: 18 },
        { time: "02:00", tps: 20.0, mspt: 6.2, online: 12 },
        { time: "04:00", tps: 20.0, mspt: 5.8, online: 9 },
        { time: "06:00", tps: 20.0, mspt: 6.1, online: 11 },
        { time: "08:00", tps: 20.0, mspt: 8.0, online: 24 },
        { time: "10:00", tps: 20.0, mspt: 9.6, online: 35 },
        { time: "12:00", tps: 19.98, mspt: 12.4, online: 52 },
        { time: "14:00", tps: 19.95, mspt: 15.1, online: 64 },
        { time: "16:00", tps: 19.72, mspt: 22.8, online: 88 },
        { time: "18:00", tps: 19.94, mspt: 14.3, online: 62 },
        { time: "20:00", tps: 20.0, mspt: 12.0, online: 49 },
        { time: "Сейчас", tps: 20.0, mspt: 11.2, online: 41 }
      ],
      tickConsumers: [
        {
          id: "mg-tc-slime",
          name: "SlimeWorld Arena Reset",
          category: "Регенерация арен",
          sharePercent: 31,
          mspt: 3.5,
          status: "ok",
          note: "Средний сброс арены 1.2 сек после оптимизации MG-304",
          linkedKbId: "kb-mg-bedwars",
          linkedDevCode: "MG-304"
        },
        {
          id: "mg-tc-arena",
          name: "ArenaCore (Генераторы и магазины)",
          category: "Игровой цикл",
          sharePercent: 28,
          mspt: 3.1,
          status: "ok",
          note: "24 активных арены BedWars, 96 генераторов ресурсов",
          linkedKbId: "kb-mg-bedwars",
          linkedDevCode: "MG-301"
        },
        {
          id: "mg-tc-elo",
          name: "MatchBalancer (ELO-матчмейкинг)",
          category: "Турниры",
          sharePercent: 18,
          mspt: 2.0,
          status: "ok",
          note: "Новый жадный алгоритм ELO ожидает аппрува в MG-302",
          linkedKbId: "kb-mg-tournament",
          linkedDevCode: "MG-302"
        },
        {
          id: "mg-tc-hub",
          name: "Paper Hub & NPCs",
          category: "Ядро сервера",
          sharePercent: 16,
          mspt: 1.8,
          status: "ok",
          note: "2 180 чанков, таблица рекордов активна",
          linkedKbId: null,
          linkedDevCode: null
        },
        {
          id: "mg-tc-mcp",
          name: "Antigravity MCP Bridge",
          category: "Интеграция",
          sharePercent: 7,
          mspt: 0.8,
          status: "ok",
          note: "Сбор телеметрии винрейтов и авто-синк БЗ",
          linkedKbId: "kb-mg-bedwars",
          linkedDevCode: "MG-302"
        }
      ],
      plugins: [
        {
          name: "ArenaCore",
          version: "4.2.0",
          status: "active",
          repoPath: "plugins/ArenaCore/",
          lastCommit: "8d21b0c",
          syncedWithKb: true
        },
        {
          name: "SlimeWorldManager",
          version: "3.0.1",
          status: "active",
          repoPath: "plugins/SlimeWorld/",
          lastCommit: "1f90c3e",
          syncedWithKb: true
        },
        {
          name: "TournamentBracket",
          version: "1.4.0",
          status: "active",
          repoPath: "plugins/TournamentBracket/",
          lastCommit: "4b21d9e",
          syncedWithKb: true
        },
        {
          name: "AntigravityMCP",
          version: "0.9.4",
          status: "active",
          repoPath: "plugins/AntigravityMCP/",
          lastCommit: "c72e41b",
          syncedWithKb: true
        }
      ],
      consoleLogs: [
        { time: "15:10:00", level: "INFO", source: "Paper", message: "Онлайн: 41/120 | TPS: 20.0 | MSPT: 11.2ms | Арен: 24" },
        { time: "14:50:12", level: "INFO", source: "SlimeWorld", message: "Арена «Небесный Архипелаг #4» перезапущена за 1.18s" },
        { time: "13:21:44", level: "GIT", source: "Gemini-Agent", message: "Коммит 8d21b0c: MatchBalancer.kt (MG-302) выравнивает ELO команд до 52% винрейта" },
        { time: "13:05:19", level: "MCP", source: "ArenaAnalytics", message: "Зафиксирован перекос винрейта 74% без ELO-балансировки -> MG-302" },
        { time: "12:40:02", level: "WARN", source: "ArenaCore", message: "Низкая покупаемость «Огненного шара» (60 железа) — 3.2% матчей -> MG-301" },
        { time: "11:55:30", level: "INFO", source: "TournamentBracket", message: "Открыта регистрация на «Турнир выходного дня» (24 команды)" },
        { time: "11:12:08", level: "GIT", source: "KB-Sync", message: "Синхронизирован shop.yml с Конструктором арен BedWars" }
      ]
    },
    spaces: [
      {
        id: "mg-arenas",
        name: "Арены и мини-игры",
        shortLetter: "А",
        color: "#10b981",
        iconType: "icon",
        iconValue: "trophy",
        icon: "palette",
        description: "Изолированный проект турнирных мини-игр: BedWars, сплиф-арены и система матчмейкинга.",
        permissions: {
          owner: "edit",
          partner: "comment",
          coder: "edit",
          designer: "edit",
          moderator: "comment"
        },
        userOverrides: [],
        lists: [
          {
            id: "list-mg-cup",
            name: "Сетка кубка выходного дня",
            type: "dev-board",
            icon: "trophy",
            badge: "Кубок",
            description: "Прямой лист задач субботнего турнира BedWars.",
            permissions: {
              owner: "edit",
              partner: "comment",
              coder: "edit",
              designer: "edit",
              moderator: "comment"
            },
            userOverrides: []
          }
        ],
        folders: [
          {
            id: "f-mg-dev",
            name: "Разработка арен",
            permissions: {
              owner: "edit",
              partner: "comment",
              coder: "edit",
              designer: "edit",
              moderator: "comment"
            },
            userOverrides: [],
            lists: [
              {
                id: "b-mg-dev-board",
                name: "Борда мини-игр",
                type: "dev-board",
                icon: "square-check",
                badge: "Арены",
                description: "Задачи по картам, сбросу арен и турнирному балансу.",
                permissions: {
                  owner: "edit",
                  partner: "comment",
                  coder: "edit",
                  designer: "edit",
                  moderator: "comment"
                },
                userOverrides: []
              },
              {
                id: "b-mg-ai-board",
                name: "ИИ-Агент (Мини-игры)",
                type: "ai-board",
                icon: "sparkles",
                badge: "Изолировано",
                description: "Автоматические тесты ELO-матчмейкинга и скорости регенерации карт.",
                permissions: {
                  owner: "edit",
                  partner: "view",
                  coder: "edit",
                  designer: "none",
                  moderator: "none"
                },
                userOverrides: []
              },
              {
                id: "b-mg-chat",
                name: "Чат ивент-команды",
                type: "chat",
                icon: "message",
                badge: "Live",
                description: "Координация турниров выходного дня и билдеров арен.",
                permissions: {
                  owner: "edit",
                  partner: "edit",
                  coder: "edit",
                  designer: "edit",
                  moderator: "comment"
                },
                userOverrides: []
              }
            ]
          }
        ]
      },
      {
        id: "mg-kb",
        name: "База знаний арен",
        shortLetter: "Б",
        color: "#0ea5e9",
        iconType: "icon",
        iconValue: "map",
        icon: "book",
        description: "Документация конструктора BedWars и архив турниров выходного дня.",
        permissions: {
          owner: "edit",
          partner: "edit",
          coder: "edit",
          designer: "edit",
          moderator: "view"
        },
        userOverrides: [],
        folders: [
          {
            id: "f-mg-kb-docs",
            name: "Документация игр",
            permissions: {
              owner: "edit",
              partner: "edit",
              coder: "edit",
              designer: "edit",
              moderator: "view"
            },
            userOverrides: [],
            lists: [
              {
                id: "b-mg-kb-bedwars",
                name: "Конструктор арен BedWars",
                type: "kb",
                articleId: "kb-mg-bedwars",
                kbCategory: "mechanics",
                icon: "cog",
                badge: "Авто-синк",
                description: "Цены магазина, генераторы ресурсов и быстрый сброс чанков.",
                permissions: {
                  owner: "edit",
                  partner: "comment",
                  coder: "edit",
                  designer: "edit",
                  moderator: "view"
                },
                userOverrides: []
              },
              {
                id: "b-mg-kb-tournament",
                name: "Турнир выходного дня",
                type: "kb",
                articleId: "kb-mg-tournament",
                kbCategory: "events",
                icon: "calendar",
                badge: "Турнир",
                description: "Регламент, сетка и итоги еженедельных кубков Laconio Games.",
                permissions: {
                  owner: "edit",
                  partner: "edit",
                  coder: "view",
                  designer: "edit",
                  moderator: "comment"
                },
                userOverrides: []
              }
            ]
          }
        ]
      }
    ],

    devTasks: [
      {
        id: "mg-301",
        code: "MG-301",
        title: "Сбалансировать цену «Огненного шара» в магазине BedWars",
        description: "В последних матчах игроки жалуются, что цена 60 железа за Огненный шар убивает динамику ранних мостов — оптимально снизить до 40 железа.",
        status: "backlog",
        priority: "high",
        branchId: "b-mg-dev-board",
        spaceId: "mg-arenas",
        source: "human",
        assigneeId: "u-alina",
        aiProposal: null,
        permissions: {
          owner: "edit",
          partner: "comment",
          coder: "edit",
          designer: "edit",
          moderator: "comment"
        },
        userOverrides: [],
        tags: ["bedwars", "баланс"],
        subtasks: [
          {
            id: "st-301-1",
            code: "MG-301.1",
            title: "Обновить fireball.iron_cost: 60 → 40 в ArenaCore/shop.yml",
            done: false,
            assigneeId: "u-sergey",
            linkedKbId: "kb-mg-bedwars"
          },
          {
            id: "st-301-2",
            code: "MG-301.2",
            title: "Протестировать темп ранних мостов на тестовой арене",
            done: false,
            assigneeId: "u-alina",
            linkedKbId: "kb-mg-bedwars"
          }
        ],
        comments: [],
        linkedKbIds: ["kb-mg-bedwars"]
      },
      {
        id: "mg-302",
        code: "MG-302",
        title: "Авто-балансировка команд по ELO перед стартом матча",
        description: "MCP-аналитика показала перекос винрейта в 74% из-за случайного распределения новичков против ветеранов.",
        status: "ai_review",
        priority: "high",
        branchId: "b-mg-dev-board",
        spaceId: "mg-arenas",
        source: "mcp",
        assigneeId: "u-ivan",
        aiProposal: {
          agentModel: "Gemini 4 Neon",
          summary: "Реализован жадный алгоритм распределения команд по среднему ELO с сохранением пати до 2 игроков.",
          repoDiffSummary: "plugins/ArenaCore/src/MatchBalancer.kt (+52 / -11)",
          kbArticleId: "kb-mg-bedwars",
          kbUpdatePreview: "В статью «Конструктор арен BedWars» добавлено описание ELO-балансировщика лобби.",
          awaitingHumanApproval: true
        },
        permissions: {
          owner: "edit",
          partner: "view",
          coder: "edit",
          designer: "view",
          moderator: "view"
        },
        userOverrides: [],
        tags: ["elo", "mcp", "ai-pr"],
        subtasks: [
          {
            id: "st-302-1",
            code: "MG-302.1",
            title: "Алгоритм выравнивания ELO с сохранением дуо-пати",
            done: true,
            assigneeId: "gemini-agent",
            linkedKbId: "kb-mg-bedwars"
          },
          {
            id: "st-302-2",
            code: "MG-302.2",
            title: "Аппрув разработчика и включение на субботнем турнире",
            done: false,
            assigneeId: "u-ivan",
            linkedKbId: "kb-mg-tournament"
          }
        ],
        comments: [],
        linkedKbIds: ["kb-mg-bedwars", "kb-mg-tournament"]
      },
      {
        id: "mg-303",
        code: "MG-303",
        title: "Собрать карту «Небесный Архипелаг» для субботнего турнира",
        description: "8 симметричных островов с ускоренными генераторами золота в центре.",
        status: "in_progress",
        priority: "medium",
        branchId: "b-mg-dev-board",
        spaceId: "mg-arenas",
        source: "human",
        assigneeId: "u-alina",
        aiProposal: null,
        permissions: {
          owner: "edit",
          partner: "comment",
          coder: "view",
          designer: "edit",
          moderator: "comment"
        },
        userOverrides: [],
        tags: ["карта", "турнир"],
        subtasks: [],
        comments: [],
        linkedKbIds: ["kb-mg-tournament"]
      },
      {
        id: "mg-304",
        code: "MG-304",
        title: "Ускорить сброс блоков арены после финала (SlimeWorld)",
        description: "Время перезапуска арены сокращено с 6 сек до 1.2 сек.",
        status: "done",
        priority: "medium",
        branchId: "b-mg-dev-board",
        spaceId: "mg-arenas",
        source: "human",
        assigneeId: "u-sergey",
        aiProposal: null,
        permissions: {
          owner: "edit",
          partner: "view",
          coder: "edit",
          designer: "view",
          moderator: "view"
        },
        userOverrides: [],
        tags: ["производительность"],
        subtasks: [],
        comments: [],
        linkedKbIds: ["kb-mg-bedwars"]
      }
    ],

    aiTasks: [
      {
        id: "ai-401",
        code: "AI-401",
        topic: "Матчмейкинг и баланс",
        title: "Проектирование ELO-балансировщика с учётом пати",
        agentModel: "Gemini",
        status: "completed",
        duration: "15 сек",
        repoCommit: "8d21b0c",
        kbUpdatedTitle: "Конструктор арен BedWars",
        summary: "Выровнял средний винрейт лобби с 74% до 52%, передал MG-302 на ревью.",
        linkedDevTaskCode: "MG-302"
      },
      {
        id: "ai-402",
        code: "AI-402",
        topic: "Производительность арен",
        title: "Бенчмарк сброса чанков SlimeWorld при 12 параллельных матчах",
        agentModel: "Claude",
        status: "completed",
        duration: "22 сек",
        repoCommit: "1f90c3e",
        kbUpdatedTitle: "Конструктор арен BedWars",
        summary: "Подтверждены стабильные 20.0 TPS на localhost:25567.",
        linkedDevTaskCode: "MG-304"
      },
      {
        id: "ai-403",
        code: "AI-403",
        topic: "Синхронизация БЗ",
        title: "Авто-генерация регламента «Турнира выходного дня»",
        agentModel: "GPT",
        status: "queued",
        duration: "в очереди",
        repoCommit: null,
        kbUpdatedTitle: "Турнир выходного дня",
        summary: "Обновит призовую сетку под карту «Небесный Архипелаг».",
        linkedDevTaskCode: "MG-303"
      }
    ],

    futureConcepts: [
      {
        id: "concept-cross-ladder",
        title: "Кросс-серверный ELO-ладдер (Концепт)",
        category: "Будущая фича",
        summary: "Единый сезонный рейтинг и титулы за победы в BedWars, синхронизируемые с профилями Laconio Paxmain и PvP.",
        linkedKbIds: ["kb-mg-bedwars", "kb-mg-tournament"],
        linkedTaskIds: ["mg-302"]
      }
    ],

    obsidianLinks: [
      { source: "mg-301", target: "kb-mg-bedwars", label: "меняет цену" },
      { source: "mg-302", target: "kb-mg-bedwars", label: "обновляет ELO" },
      { source: "mg-302", target: "kb-mg-tournament", label: "посев сетки" },
      { source: "mg-303", target: "kb-mg-tournament", label: "карта кубка" },
      { source: "concept-cross-ladder", target: "mg-302", label: "опирается на ELO" },
      { source: "concept-cross-ladder", target: "kb-mg-tournament", label: "награды сезона" }
    ],

    knowledgeBase: {
      categories: [
        { id: "mechanics", name: "Конструктор арен", icon: "cog" },
        { id: "events", name: "Турниры", icon: "calendar" }
      ],
      articles: [
        {
          id: "kb-mg-bedwars",
          categoryId: "mechanics",
          title: "Конструктор арен BedWars",
          subtitle: "Ядро Laconio Mini-Games • Авто-синхронизация с plugins/ArenaCore/",
          updatedAt: "Сегодня, 13:20",
          updatedBy: "Gemini Agent (авто-синк)",
          autoSync: true,
          repoPath: "plugins/ArenaCore/shop.yml",
          tags: ["bedwars", "арены", "магазин"],
          summary: "Модульный конструктор арен на базе SlimeWorld обеспечивает мгновенный перезапуск матчей (1.2 сек) и настраиваемую экономику генераторов железа, золота и изумрудов.",
          materials: [
            { name: "Железо генератора", tier: "База", source: "Остров команды (1.5/сек)", note: "Блоки, базовые инструменты и огненные шары." },
            { name: "Золото генератора", tier: "Средн.", source: "Остров команды (0.25/сек)", note: "Броня, луки и ТНТ." }
          ],
          stations: [
            { name: "Магазин предметов", tier: "Остров", power: "Мгновенно", role: "Единый YAML-каталог с авто-синхронизацией в БЗ." }
          ],
          recipeTable: {
            headers: ["Предмет магазина", "Категория", "Цена", "Лимит", "Статус баланса"],
            rows: [
              {
                id: "bw-fireball",
                flagged: true,
                updatedByAi: false,
                cells: [
                  "Огненный шар",
                  "Утилиты",
                  "60× Железо",
                  "Без лимита",
                  "Слишком дорого (снижает темп)"
                ]
              },
              {
                id: "bw-wool",
                flagged: false,
                updatedByAi: false,
                cells: [
                  "Шерсть команды (16 шт.)",
                  "Блоки",
                  "4× Железо",
                  "Без лимита",
                  "Сбалансировано"
                ]
              },
              {
                id: "bw-tnt",
                flagged: false,
                updatedByAi: false,
                cells: [
                  "Динамит (ТНТ)",
                  "Утилиты",
                  "8× Золото",
                  "Кулдаун 5с",
                  "Сбалансировано"
                ]
              }
            ]
          },
          sections: [
            {
              heading: "Матчмейкинг ELO",
              body: "Перед стартом матча команды выравниваются по среднему рейтингу ELO (патч MG-302)."
            }
          ],
          aiContextLinks: [
            {
              targetArticleId: "kb-mg-tournament",
              futureFeature: "Турнирный пресет цен",
              relation: "Единый баланс для кубков",
              hint: "Турнирные арены наследуют базовый shop.yml и не требуют отдельной копии конфига."
            }
          ],
          autoUpdateHistory: [
            {
              commit: "8d21b0c",
              agentModel: "Gemini",
              date: "Сегодня, 13:20",
              summary: "Добавлено описание ELO-балансировщика лобби (MG-302).",
              filesChanged: ["plugins/ArenaCore/src/MatchBalancer.kt"]
            }
          ]
        },
        {
          id: "kb-mg-tournament",
          categoryId: "events",
          title: "Турнир выходного дня",
          subtitle: "Еженедельный командный кубок Laconio Mini-Games",
          updatedAt: "Вчера, 19:00",
          updatedBy: "Алина Белова",
          autoSync: false,
          repoPath: "events/weekend-cup/rules.md",
          tags: ["турнир", "мини-игры", "комьюнити"],
          meta: {
            dates: "Каждую субботу, 17:00–20:00 МСК",
            playersCount: "96 участников / 24 команды",
            goal: "Развлечь комьюнити между крупными ивентами RPG и Анархии",
            outcome: "Средняя длительность сессии 2.4 часа, 20.0 TPS весь вечер"
          },
          summary: "Динамическая турнирная сетка из 4 раундов BedWars с прямой трансляцией и призами для кросс-серверного профиля Laconio.",
          timeline: [
            { day: "17:00 МСК", text: "Регистрация команд и авто-посев по ELO." },
            { day: "18:30 МСК", text: "Полуфиналы на карте «Небесный Архипелаг»." },
            { day: "19:30 МСК", text: "Гранд-финал и выдача кросс-серверных титулов." }
          ],
          sections: [
            {
              heading: "Особенности формата",
              body: "Быстрый перезапуск арен (1.2 сек) позволяет провести весь кубок без пауз."
            }
          ],
          aiContextLinks: [
            {
              targetArticleId: "kb-mg-bedwars",
              futureFeature: "Автоматическая сетка матчей",
              relation: "Опора на ArenaCore",
              hint: "Использовать ELO-рейтинг из ArenaCore для посева турнирной сетки."
            }
          ],
          autoUpdateHistory: []
        }
      ]
    },

    teamChat: [
      {
        id: "mg-msg-1",
        channelId: "b-mg-chat",
        authorId: "u-alina",
        time: "13:05",
        text: "Карта «Небесный Архипелаг» почти готова к субботнему турниру! Только поправьте цену Огненного шара в BedWars — 60 железа реально дороговато.",
        linkedTaskCode: "MG-301",
        linkedKbId: "kb-mg-bedwars"
      },
      {
        id: "mg-msg-2",
        channelId: "b-mg-chat",
        authorId: "gemini-agent",
        time: "13:21",
        modelTag: "Gemini 4 Neon",
        text: "Запушил ELO-балансировщик в MG-302 на localhost:25567 и обновил БЗ арен. Жду одобрения разработчика.",
        linkedTaskCode: "MG-302",
        linkedKbId: "kb-mg-bedwars"
      }
    ],

    chatChannels: [
      {
        id: "ch-mg-v-events",
        name: "Комната ивентеров",
        kind: "voice",
        category: "Голосовые каналы",
        topic: "Координация субботних турниров BedWars и тестовых матчей",
        isPrivate: false,
        permissions: {
          owner: "edit",
          partner: "edit",
          coder: "comment",
          designer: "edit",
          moderator: "comment"
        },
        userOverrides: [],
        activeVoiceUserIds: [],
        messages: [
          {
            id: "ch-mg-v-m1",
            authorId: "u-alina",
            time: "13:15",
            text: "Осматриваю в голосе острова «Небесного Архипелага» — заходите проверить дистанцию мостов!",
            isAI: false,
            linkedTaskCode: "MG-303",
            linkedKbId: "kb-mg-tournament"
          }
        ]
      },
      {
        id: "ch-mg-general",
        name: "общий-чат",
        kind: "text",
        category: "Текстовые каналы",
        topic: "Общий чат команды Laconio Mini-Games",
        isPrivate: false,
        permissions: {
          owner: "edit",
          partner: "edit",
          coder: "edit",
          designer: "edit",
          moderator: "comment"
        },
        userOverrides: [],
        activeVoiceUserIds: [],
        messages: [
          {
            id: "mg-msg-1",
            authorId: "u-alina",
            time: "13:05",
            text: "Карта «Небесный Архипелаг» почти готова к субботнему турниру! Только поправьте цену Огненного шара в BedWars — 60 железа реально дороговато.",
            isAI: false,
            linkedTaskCode: "MG-301",
            linkedKbId: "kb-mg-bedwars"
          },
          {
            id: "mg-msg-2",
            authorId: "gemini-agent",
            time: "13:21",
            modelTag: "Gemini 4 Neon",
            text: "Запушил ELO-балансировщик в MG-302 на localhost:25567 и обновил БЗ арен. Жду одобрения разработчика.",
            isAI: true,
            linkedTaskCode: "MG-302",
            linkedKbId: "kb-mg-bedwars"
          }
        ]
      },
      {
        id: "ch-mg-arenas",
        name: "карты-и-арены",
        kind: "text",
        category: "Текстовые каналы",
        topic: "Конструктор BedWars, экономика магазина и скорость сброса SlimeWorld",
        isPrivate: true,
        permissions: {
          owner: "edit",
          partner: "comment",
          coder: "edit",
          designer: "edit",
          moderator: "view"
        },
        userOverrides: [],
        activeVoiceUserIds: [],
        messages: [
          {
            id: "ch-mg-ar-m1",
            authorId: "u-sergey",
            time: "12:45",
            text: "Сброс чанков через SlimeWorld стабильно держит 1.2 сек на 12 параллельных матчах при 20.0 TPS (MG-304).",
            isAI: false,
            linkedTaskCode: "MG-304",
            linkedKbId: "kb-mg-bedwars"
          },
          {
            id: "ch-mg-ar-m2",
            authorId: "u-alina",
            time: "13:00",
            text: "Отлично! Тогда перед турниром осталось только снизить цену Огненного шара до 40 железа (MG-301).",
            isAI: false,
            linkedTaskCode: "MG-301",
            linkedKbId: "kb-mg-bedwars"
          }
        ]
      }
    ],

    agentDemoScenarios: [
      {
        id: "sc-mg-fireball-price",
        title: "Снизить цену Огненного шара в BedWars",
        shortLabel: "Цена Огненного шара",
        recommendedModel: "gemini-4-carbon",
        prompt: "Снизь цену Огненного шара в магазине BedWars с 60 до 40 железа, обнови Конструктор арен в БЗ и отправь MG-301 на проверку.",
        steps: [
          {
            title: "Чтение БЗ «Конструктор арен BedWars»",
            detail: "Нахожу позицию «Огненный шар» (60× Железо) в kb-mg-bedwars.",
            target: "kb-mg-bedwars"
          },
          {
            title: "Правка магазина на localhost:25567",
            detail: "Обновляю plugins/ArenaCore/shop.yml: fireball.iron_cost: 60 → 40. Hot-reload OK.",
            target: "plugins/ArenaCore/shop.yml"
          },
          {
            title: "Обновление БЗ и отправка на аппрув",
            detail: "Обновляю таблицу магазина в kb-mg-bedwars и перевожу MG-301 на проверку разработчику.",
            target: "MG-301"
          }
        ],
        responseSummary: "Готово! Снизил цену **Огненного шара** с `60` до `40× Железо` в `plugins/ArenaCore/shop.yml` на `localhost:25567`, обновил таблицу в Базе знаний арен и перевёл **MG-301** на проверку разработчику.",
        mutations: {
          kbUpdate: {
            articleId: "kb-mg-bedwars",
            recipeRowId: "bw-fireball",
            updatedCells: [
              "Огненный шар",
              "Утилиты",
              "40× Железо",
              "Без лимита",
              "Обновлено агентом (ждёт аппрува)"
            ],
            logEntry: {
              commit: "3b71f0e",
              date: "Только что",
              summary: "Снижена цена «Огненного шара» в магазине BedWars: 60 → 40 железа.",
              filesChanged: ["plugins/ArenaCore/shop.yml", "kb/bedwars.md"]
            }
          },
          devTaskUpdate: {
            taskId: "mg-301",
            code: "MG-301",
            newStatus: "ai_review",
            aiProposal: {
              summary: "Обновлена цена Огненного шара (60 → 40 железа) в plugins/ArenaCore/shop.yml, синхронизирована таблица БЗ.",
              repoDiffSummary: "plugins/ArenaCore/shop.yml (+1 / -1) • hot-reload OK на localhost:25567",
              kbArticleId: "kb-mg-bedwars",
              kbUpdatePreview: "Огненный шар в таблице магазина BedWars теперь стоит 40× Железо.",
              awaitingHumanApproval: true
            }
          },
          newAiTask: {
            id: "ai-404",
            code: "AI-404",
            topic: "Матчмейкинг и баланс",
            title: "Снижение цены Огненного шара в BedWars (MG-301)",
            status: "completed",
            duration: "9 сек",
            repoCommit: "3b71f0e",
            kbUpdatedTitle: "Конструктор арен BedWars",
            summary: "Обновлён shop.yml и таблица БЗ, задача MG-301 ждёт одобрения.",
            linkedDevTaskCode: "MG-301"
          }
        }
      }
    ]
  };

  const aiModelsFlat = [
    {
      id: "antigravity-full",
      provider: "antigravity",
      name: "Antigravity Full Agent",
      badge: "Виджет",
      color: "#7b68ee",
      requiresGoogleAuth: true,
      efforts: ["Medium", "High"],
      defaultEffort: "High",
      features: ["Swarm", "MCP", "Локальный сервер", "Live Diff"],
      description: "Полноценный встроенный агент Antigravity прямо внутри Hub Laconio (доступ по Google-почте)."
    },
    {
      id: "gemini-4-neon",
      provider: "gemini",
      name: "Gemini 4 Neon",
      badge: null,
      color: "#3b82f6",
      requiresGoogleAuth: false,
      efforts: ["Low", "Medium", "High", "XHigh"],
      defaultEffort: "Medium",
      features: ["Глубокий код", "Агент", "1M контекст"],
      description: "Флагманская модель рассуждений для сложной архитектуры и плагинов."
    },
    {
      id: "gemini-4-carbon",
      provider: "gemini",
      name: "Gemini 4 Carbon",
      badge: null,
      color: "#0ea5e9",
      requiresGoogleAuth: false,
      efforts: ["Low", "Medium", "High"],
      defaultEffort: "Medium",
      features: ["Быстрый код", "База знаний"],
      description: "Сбалансированная модель для повседневных правок и синхронизации БЗ."
    },
    {
      id: "gemini-4-hydrogen",
      provider: "gemini",
      name: "Gemini 4 Hydrogen",
      badge: null,
      color: "#06b6d4",
      requiresGoogleAuth: false,
      efforts: ["Low", "Medium", "High", "XHigh"],
      defaultEffort: "Low",
      features: ["Мгновенный чат", "Сортировка"],
      description: "Лёгкая скоростная модель для быстрых ответов и сводок."
    },
    {
      id: "gemini-orchestrator",
      provider: "gemini",
      name: "Orchestrator (Neon)",
      badge: null,
      color: "#6366f1",
      requiresGoogleAuth: false,
      efforts: ["Auto", "Medium", "High"],
      defaultEffort: "Auto",
      features: ["План + Исполнение", "Swarm"],
      description: "Планировщик Neon + быстрый исполнитель для многошаговых задач."
    },
    {
      id: "claude-opus-5-5",
      provider: "claude",
      name: "Claude Opus 5.5",
      badge: null,
      color: "#f59e0b",
      requiresGoogleAuth: false,
      efforts: ["Low", "Medium", "High"],
      defaultEffort: "High",
      features: ["Код-ревью", "Рефакторинг"],
      description: "Глубокий анализ сложной серверной логики и поиск race-condition."
    },
    {
      id: "claude-sonnet-5-5",
      provider: "claude",
      name: "Claude Sonnet 5.5",
      badge: null,
      color: "#d97706",
      requiresGoogleAuth: false,
      efforts: ["Low", "Medium", "High"],
      defaultEffort: "Medium",
      features: ["Быстрые патчи", "MCP"],
      description: "Высокая точность при правке конфигов и плагинов."
    },
    {
      id: "gpt-5-3",
      provider: "gpt",
      name: "GPT-5.3",
      badge: null,
      color: "#10b981",
      requiresGoogleAuth: false,
      efforts: ["Low", "Medium", "High"],
      defaultEffort: "High",
      features: ["Экономика", "Веб-поиск"],
      description: "Симуляции баланса крафтов, аналитика экономики и ивентов."
    },
    {
      id: "gpt-5-mini",
      provider: "gpt",
      name: "GPT-5 Mini",
      badge: null,
      color: "#059669",
      requiresGoogleAuth: false,
      efforts: ["Low", "Medium", "High"],
      defaultEffort: "Low",
      features: ["Триаж тикетов", "Сводки"],
      description: "Экономная модель для разбора жалоб игроков."
    }
  ];

  window.ORGANIZER_DATA = {
    workspace: {
      name: "Hub Laconio",
      subtitle: "Laconio Multi-Server Ops & AI Hub",
      serverStatus: srvLaconioRpg.serverStatus
    },

    defaultServerId: "srv-laconio-rpg",

    spaceIconPresets: [
      { id: "lightbulb", name: "Лампочка" },
      { id: "code", name: "Код" },
      { id: "book", name: "Книга" },
      { id: "shield", name: "Щит" },
      { id: "palette", name: "Палитра" },
      { id: "flame", name: "Огонь" },
      { id: "cpu", name: "Процессор" },
      { id: "rocket", name: "Ракета" },
      { id: "star", name: "Звезда" },
      { id: "crown", name: "Корона" },
      { id: "bug", name: "Жук" },
      { id: "server", name: "Сервер" },
      { id: "trophy", name: "Кубок" },
      { id: "map", name: "Карта" },
      { id: "lock", name: "Замок" },
      { id: "bolt", name: "Молния" },
      { id: "compass", name: "Компас" },
      { id: "wrench", name: "Инструмент" },
      { id: "layers", name: "Слои" },
      { id: "sparkles", name: "Искра" },
      { id: "home", name: "Дом" },
      { id: "terminal", name: "Терминал" },
      { id: "database", name: "База данных" },
      { id: "globe", name: "Глобус" },
      { id: "sword", name: "Меч" },
      { id: "hammer", name: "Молот" },
      { id: "flask", name: "Колба" },
      { id: "bell", name: "Колокол" },
      { id: "megaphone", name: "Рупор" },
      { id: "headphones", name: "Наушники" },
      { id: "mic", name: "Микрофон" },
      { id: "video", name: "Видео" },
      { id: "gamepad", name: "Геймпад" },
      { id: "puzzle", name: "Пазл" },
      { id: "target", name: "Цель" },
      { id: "flag", name: "Флаг" },
      { id: "calendar", name: "Календарь" },
      { id: "clock", name: "Часы" },
      { id: "chart", name: "График" },
      { id: "coins", name: "Монеты" },
      { id: "gem", name: "Кристалл" },
      { id: "key", name: "Ключ" },
      { id: "eye", name: "Глаз" },
      { id: "heart", name: "Сердце" },
      { id: "users", name: "Команда" },
      { id: "bot", name: "Бот" },
      { id: "cloud", name: "Облако" },
      { id: "folder", name: "Папка" }
    ],

    spaceColorPresets: [
      "#7b68ee",
      "#3b82f6",
      "#0ea5e9",
      "#10b981",
      "#22c55e",
      "#f59e0b",
      "#f97316",
      "#ef4444",
      "#ec4899",
      "#8b5cf6"
    ],

    userProfile: {
      name: "Алексей Волков",
      username: "username1",
      initials: "АВ",
      title: "Основатель и геймдиректор",
      status: "online",
      avatarColor: "#f59e0b",
      email: "alexey.volkov@laconio.gg",
      googleVerified: false,
      defaultModelId: "gemini-4-neon",
      defaultEffort: "Medium",
      prefs: {
        notifyAiApproval: true,
        notifyChatSound: true,
        compactCards: false
      },
      voiceSettings: {
        inputDevice: "default-quadcast",
        outputDevice: "default-dt770",
        inputVolume: 100,
        outputVolume: 100,
        inputMode: "vad",
        pttKey: "KeyV",
        pttDelayMs: 200,
        sensitivityDb: -54,
        autoSensitivity: true,
        noiseSuppression: "krisp",
        echoCancellation: true,
        autoGainControl: true,
        bitrateKbps: 96,
        confirmDisconnect: false
      },
      chatSettings: {
        displayDensity: "cozy",
        showEmbeds: true,
        enterToSend: true,
        notifyLevel: "mentions",
        voiceSounds: true
      }
    },

    audioDevices: {
      inputs: [
        { id: "default-quadcast", label: "По умолчанию (HyperX QuadCast S)" },
        { id: "shure-mv7", label: "Shure MV7 USB Podcast Microphone" },
        { id: "rode-nt", label: "Rode NT-USB Mini" },
        { id: "system-mic", label: "Встроенный микрофон (Realtek Audio)" }
      ],
      outputs: [
        { id: "default-dt770", label: "По умолчанию (Beyerdynamic DT 770 Pro)" },
        { id: "airpods-pro", label: "AirPods Pro (Bluetooth Stereo)" },
        { id: "focusrite-2i2", label: "Focusrite Scarlett 2i2 Line Out" },
        { id: "monitor-speakers", label: "Динамики монитора (NVIDIA HD Audio)" }
      ]
    },

    discordPermissionDefs: [
      { id: "viewChannel", category: "general", label: "Просмотр канала", description: "Видеть канал и историю сообщений" },
      { id: "sendMessages", category: "text", label: "Отправка сообщений", description: "Писать сообщения в текстовый чат канала" },
      { id: "manageMessages", category: "text", label: "Управление и удаление сообщений", description: "Удалять и закреплять сообщения других участников" },
      { id: "mentionAll", category: "text", label: "Упоминания @all / @role", description: "Упоминать всех участников канала или роли" },
      { id: "manageChannel", category: "general", label: "Управление каналом и правами", description: "Редактировать название, тему и права доступа" },
      { id: "connect", category: "voice", label: "Подключение к голосу", description: "Подключаться к голосовой комнате" },
      { id: "speak", category: "voice", label: "Говорить в голосе", description: "Передавать звук с микрофона в голосовой комнате" },
      { id: "muteMembers", category: "voice", label: "Мутить участников (Server Mute)", description: "Отключать микрофон участникам ниже по рангу" },
      { id: "deafenMembers", category: "voice", label: "Глушить участников (Server Deafen)", description: "Отключать звук участникам ниже по рангу" },
      { id: "kickMembers", category: "voice", label: "Выгонять / перемещать из голоса", description: "Отключать или перемещать участников между голосовыми каналами" },
      { id: "streamScreen", category: "voice", label: "Демонстрация экрана", description: "Транслировать экран и окна игры в голосе" },
      { id: "changeNickname", category: "nicknames", group: "Никнеймы", label: "Смена своего ника в канале", description: "Изменять отображаемый никнейм внутри этого канала" },
      { id: "manageNicknames", category: "nicknames", group: "Никнеймы", label: "Управление никами других участников", description: "Менять или сбрасывать канальные ники участников ниже по рангу" }
    ],

    rolePermissionDefs: [
      { id: "admin", group: "Сервер и управление", label: "Администратор (полный доступ ко всему)", description: "Полный контроль над всеми серверами, каналами, ролями и рабочими пространствами." },
      { id: "manageServer", group: "Сервер и управление", label: "Управление настройками сервера", description: "Изменять название, иконку, системный канал и параметры AFK сервера." },
      { id: "manageRoles", group: "Сервер и управление", label: "Создание и управление ролями (ниже своей)", description: "Создавать, редактировать, переставлять и назначать роли ниже своего ранга." },
      { id: "manageChannels", group: "Сервер и управление", label: "Создание, редактирование и удаление каналов", description: "Добавлять и настраивать текстовые и голосовые каналы сервера." },
      { id: "viewAuditLog", group: "Сервер и управление", label: "Просмотр и очистка журнала действий", description: "Просматривать историю событий сервера и очищать журнал." },
      { id: "manageWorkspace", group: "Проекты и рабочие доски", label: "Управление пространствами, папками и листами", description: "Создавать и редактировать пространства, папки, листы и задачи проектов." },
      { id: "approveAiTasks", group: "Проекты и рабочие доски", label: "Одобрение и закрытие задач от ИИ", description: "Подтверждать и закрывать предложения ИИ-агентов в колонке проверки." },
      { id: "aiAgentAccess", group: "Проекты и рабочие доски", label: "Доступ к встроенному ИИ-агенту (локальный сервер)", description: "Запускать сценарии и команды встроенного ИИ-агента на локальном сервере." },
      { id: "viewChannel", group: "Текстовые каналы", label: "Просмотр каналов", description: "Видеть открытые каналы и историю сообщений." },
      { id: "sendMessages", group: "Текстовые каналы", label: "Отправка сообщений", description: "Писать и отвечать в текстовых каналах." },
      { id: "manageMessages", group: "Текстовые каналы", label: "Управление и удаление сообщений", description: "Удалять и закреплять сообщения других участников." },
      { id: "mentionAll", group: "Текстовые каналы", label: "Упоминания @all / @role", description: "Упоминать всех участников канала или отдельные роли." },
      { id: "connect", group: "Голосовые каналы и ники", label: "Подключение к голосу", description: "Входить в доступные голосовые комнаты." },
      { id: "speak", group: "Голосовые каналы и ники", label: "Говорить в голосе", description: "Передавать голос с микрофона в голосовой комнате." },
      { id: "streamScreen", group: "Голосовые каналы и ники", label: "Демонстрация экрана", description: "Транслировать экран и окна игры в голосе." },
      { id: "muteMembers", group: "Голосовые каналы и ники", label: "Мутить участников (Server Mute)", description: "Отключать микрофон участникам ниже по рангу." },
      { id: "deafenMembers", group: "Голосовые каналы и ники", label: "Глушить участников (Server Deafen)", description: "Отключать звук участникам ниже по рангу." },
      { id: "kickMembers", group: "Голосовые каналы и ники", label: "Выгонять / перемещать из голоса", description: "Отключать или перемещать участников между голосовыми каналами." },
      { id: "changeNickname", group: "Голосовые каналы и ники", label: "Смена своего ника в канале", description: "Задавать себе отображаемый никнейм внутри канала." },
      { id: "manageNicknames", group: "Голосовые каналы и ники", label: "Управление никами других участников", description: "Менять или сбрасывать канальные ники участников ниже по рангу." },
      { id: "githubAccess", group: "GitHub и репозитории", label: "Доступ к GitHub Hub и мониторингу", description: "Открывать встроенный GitHub Hub, просматривать доступные репозитории, коммиты и мониторинг." },
      { id: "githubWrite", group: "GitHub и репозитории", label: "Запись в репозитории (коммиты, ветки, PR, Issues)", description: "Редактировать код, создавать ветки, коммиты, Pull Requests и Issues." },
      { id: "githubDeploy", group: "GitHub и репозитории", label: "Запуск Actions, релизов и деплой плагинов", description: "Перезапускать CI/CD workflows, публиковать релизы и синхронизировать плагины на сервер." },
      { id: "githubManageAccounts", group: "GitHub и репозитории", label: "Управление аккаунтами GitHub, токенами и правами", description: "Подключать и удалять GitHub-аккаунты, настраивать матрицу доступа и политику ИИ." },
      { id: "githubAiBridge", group: "GitHub и репозитории", label: "Доступ ИИ-агентов (Antigravity) к GitHub по запросу", description: "Позволять встроенным нейронкам и Antigravity читать репозитории, делать ревью и предлагать патчи." },
      { id: "serverReportView", group: "Управление сервером и отчёты", label: "Просмотр системного отчёта и статуса сервера", description: "Видеть ленту системных отчётов, статус жизни сервера, бэкапы, бэклоги и сбои." },
      { id: "serverPowerControl", group: "Управление сервером и отчёты", label: "Управление питанием сервера (Старт / Рестарт / Стоп)", description: "Включать, останавливать, перезапускать сервер, снимать зависание и включать режим техработ." },
      { id: "serverConsoleCmd", group: "Управление сервером и отчёты", label: "Ввод команд в консоли сервера", description: "Выполнять команды в интерактивной консоли сервера с записью в системный отчёт." },
      { id: "serverBackupManage", group: "Управление сервером и отчёты", label: "Запуск системных бэкапов из консоли", description: "Запускать ручные бэкапы и диагностику сохранения мира прямо из панели состояния." },
      { id: "serverNotifySubscribe", group: "Управление сервером и отчёты", label: "Подписка на email-уведомления и алерты сервера", description: "Настраивать фильтры системных событий и получать отчёты на электронную почту и в Inbox." }
    ],

    roles: [
      {
        id: "owner",
        name: "Владелец",
        color: "#f59e0b",
        badge: "OWNER",
        rank: 100,
        isOwner: true,
        hoist: true,
        mentionable: true,
        defaultWorkspaceAccess: "edit",
        description: "Полный доступ ко всем пространствам, правам доступа, репозиторию сервера и одобрению задач.",
        perms: {
          admin: true,
          manageServer: true,
          manageRoles: true,
          manageChannels: true,
          viewAuditLog: true,
          manageWorkspace: true,
          approveAiTasks: true,
          aiAgentAccess: true,
          viewChannel: true,
          sendMessages: true,
          manageMessages: true,
          mentionAll: true,
          connect: true,
          speak: true,
          streamScreen: true,
          muteMembers: true,
          deafenMembers: true,
          kickMembers: true,
          changeNickname: true,
          manageNicknames: true,
          githubAccess: true,
          githubWrite: true,
          githubDeploy: true,
          githubManageAccounts: true,
          githubAiBridge: true,
          serverReportView: true,
          serverPowerControl: true,
          serverConsoleCmd: true,
          serverBackupManage: true,
          serverNotifySubscribe: true
        }
      },
      {
        id: "partner",
        name: "Партнёр",
        color: "#a855f7",
        badge: "PARTNER",
        rank: 80,
        isOwner: false,
        hoist: true,
        mentionable: true,
        defaultWorkspaceAccess: "comment",
        description: "Выборочный доступ: управление комьюнити и хроникой, комментирование разработки и экономики.",
        perms: {
          admin: false,
          manageServer: true,
          manageRoles: true,
          manageChannels: true,
          viewAuditLog: true,
          manageWorkspace: true,
          approveAiTasks: true,
          aiAgentAccess: true,
          viewChannel: true,
          sendMessages: true,
          manageMessages: true,
          mentionAll: true,
          connect: true,
          speak: true,
          streamScreen: true,
          muteMembers: true,
          deafenMembers: true,
          kickMembers: true,
          changeNickname: true,
          manageNicknames: true,
          githubAccess: true,
          githubWrite: false,
          githubDeploy: false,
          githubManageAccounts: false,
          githubAiBridge: true,
          serverReportView: true,
          serverPowerControl: false,
          serverConsoleCmd: false,
          serverBackupManage: true,
          serverNotifySubscribe: true
        }
      },
      {
        id: "coder",
        name: "Кодер",
        color: "#38bdf8",
        badge: "DEV",
        rank: 60,
        isOwner: false,
        hoist: true,
        mentionable: true,
        defaultWorkspaceAccess: "edit",
        description: "Полный доступ к разработке, локальному серверу, MCP и ИИ-агентам. Просмотр дизайна и жалоб.",
        perms: {
          admin: false,
          manageServer: false,
          manageRoles: false,
          manageChannels: true,
          viewAuditLog: true,
          manageWorkspace: true,
          approveAiTasks: true,
          aiAgentAccess: true,
          viewChannel: true,
          sendMessages: true,
          manageMessages: false,
          mentionAll: true,
          connect: true,
          speak: true,
          streamScreen: true,
          muteMembers: false,
          deafenMembers: false,
          kickMembers: false,
          changeNickname: true,
          manageNicknames: false,
          githubAccess: true,
          githubWrite: true,
          githubDeploy: true,
          githubManageAccounts: false,
          githubAiBridge: true,
          serverReportView: true,
          serverPowerControl: true,
          serverConsoleCmd: true,
          serverBackupManage: true,
          serverNotifySubscribe: true
        }
      },
      {
        id: "moderator",
        name: "Модератор",
        color: "#10b981",
        badge: "MOD",
        rank: 50,
        isOwner: false,
        hoist: false,
        mentionable: true,
        defaultWorkspaceAccess: "view",
        description: "Полный доступ к жалобам, тикетам и комьюнити, просмотр механик. Скрыты бэкенд-ветки и ИИ-борда.",
        perms: {
          admin: false,
          manageServer: false,
          manageRoles: false,
          manageChannels: false,
          viewAuditLog: true,
          manageWorkspace: false,
          approveAiTasks: false,
          aiAgentAccess: false,
          viewChannel: true,
          sendMessages: true,
          manageMessages: true,
          mentionAll: true,
          connect: true,
          speak: true,
          streamScreen: true,
          muteMembers: true,
          deafenMembers: true,
          kickMembers: true,
          changeNickname: true,
          manageNicknames: true,
          githubAccess: false,
          githubWrite: false,
          githubDeploy: false,
          githubManageAccounts: false,
          githubAiBridge: false,
          serverReportView: true,
          serverPowerControl: false,
          serverConsoleCmd: false,
          serverBackupManage: false,
          serverNotifySubscribe: true
        }
      },
      {
        id: "designer",
        name: "Дизайнер",
        color: "#ec4899",
        badge: "DESIGN",
        rank: 40,
        isOwner: false,
        hoist: false,
        mentionable: true,
        defaultWorkspaceAccess: "comment",
        description: "Полный доступ к дизайну и ивентам, комментирование механик. Нет доступа к конфигам сервера и жалобам.",
        perms: {
          admin: false,
          manageServer: false,
          manageRoles: false,
          manageChannels: false,
          viewAuditLog: false,
          manageWorkspace: false,
          approveAiTasks: false,
          aiAgentAccess: true,
          viewChannel: true,
          sendMessages: true,
          manageMessages: false,
          mentionAll: false,
          connect: true,
          speak: true,
          streamScreen: true,
          muteMembers: false,
          deafenMembers: false,
          kickMembers: false,
          changeNickname: true,
          manageNicknames: false,
          githubAccess: false,
          githubWrite: false,
          githubDeploy: false,
          githubManageAccounts: false,
          githubAiBridge: false,
          serverReportView: false,
          serverPowerControl: false,
          serverConsoleCmd: false,
          serverBackupManage: false,
          serverNotifySubscribe: false
        }
      }
    ],

    users: [
      {
        id: "u-alexey",
        name: "Алексей Волков",
        username: "username1",
        initials: "АВ",
        roleId: "owner",
        status: "online",
        title: "Основатель и геймдиректор",
        isAI: false,
        avatarColor: "#f59e0b"
      },
      {
        id: "u-dmitry",
        name: "Дмитрий Соколов",
        username: "dmitriy",
        initials: "ДС",
        roleId: "partner",
        status: "online",
        title: "Сооснователь и куратор экономики",
        isAI: false,
        avatarColor: "#a855f7"
      },
      {
        id: "u-ivan",
        name: "Иван Морозов",
        username: "ivan",
        initials: "ИМ",
        roleId: "coder",
        status: "online",
        title: "Ведущий Kotlin/Java-разработчик",
        isAI: false,
        avatarColor: "#38bdf8"
      },
      {
        id: "u-sergey",
        name: "Сергей Крылов",
        username: "username4",
        initials: "СК",
        roleId: "coder",
        status: "busy",
        title: "Разработчик механик и MCP-моста",
        isAI: false,
        avatarColor: "#0ea5e9"
      },
      {
        id: "u-alina",
        name: "Алина Белова",
        username: "username5",
        initials: "АБ",
        roleId: "designer",
        status: "online",
        title: "Левел-дизайнер и автор ивентов",
        isAI: false,
        avatarColor: "#ec4899"
      },
      {
        id: "u-maksim",
        name: "Максим Громов",
        username: "maksim",
        initials: "МГ",
        roleId: "moderator",
        status: "online",
        title: "Старший модератор комьюнити",
        isAI: false,
        avatarColor: "#10b981"
      },
      {
        id: "u-elena",
        name: "Елена Тихонова",
        username: "elena",
        initials: "ЕТ",
        roleId: "moderator",
        status: "idle",
        title: "Модератор тикетов и ивентов",
        isAI: false,
        avatarColor: "#14b8a6"
      },
      {
        id: "gemini-agent",
        name: "Gemini Agent",
        username: "gemini",
        initials: "GM",
        roleId: "coder",
        status: "online",
        title: "ИИ-архитектор и синхронизатор БЗ",
        isAI: true,
        modelId: "gemini-4-neon",
        avatarColor: "#3b82f6"
      },
      {
        id: "claude-agent",
        name: "Claude Agent",
        username: "claude",
        initials: "CL",
        roleId: "coder",
        status: "online",
        title: "ИИ-разработчик патчей и ревьюер",
        isAI: true,
        modelId: "claude-sonnet-5-5",
        avatarColor: "#f59e0b"
      },
      {
        id: "gpt-agent",
        name: "GPT Agent",
        username: "gpt",
        initials: "GP",
        roleId: "coder",
        status: "online",
        title: "ИИ-аналитик баланса и сценариев",
        isAI: true,
        modelId: "gpt-5-3",
        avatarColor: "#10b981"
      }
    ],

    servers: [
      srvLaconioRpg,
      srvLaconioAnarchy,
      srvLaconioCreative
    ],

    aiModelsFlat: aiModelsFlat,

    aiModelGroups: [
      {
        id: "antigravity",
        provider: "Antigravity",
        label: "Встроенный Antigravity (Виджет)",
        models: aiModelsFlat.filter(function (m) { return m.provider === "antigravity"; })
      },
      {
        id: "gemini",
        provider: "Google Gemini",
        label: "Google Gemini",
        models: aiModelsFlat.filter(function (m) { return m.provider === "gemini"; })
      },
      {
        id: "claude",
        provider: "Anthropic Claude",
        label: "Anthropic Claude",
        models: aiModelsFlat.filter(function (m) { return m.provider === "claude"; })
      },
      {
        id: "gpt",
        provider: "OpenAI GPT",
        label: "OpenAI GPT",
        models: aiModelsFlat.filter(function (m) { return m.provider === "gpt"; })
      }
    ],

    aiFeatureToggles: [
      { id: "kb", label: "Контекст БЗ", enabled: true },
      { id: "mcp", label: "MCP", enabled: true },
      { id: "web", label: "Веб-поиск", enabled: false },
      { id: "swarm", label: "Режим Swarm", enabled: false }
    ],

    aiModels: [
      {
        id: "gemini-4-neon",
        name: "Gemini 4 Neon",
        version: "Gemini 4 Neon",
        color: "#3b82f6",
        badge: "Флагман",
        latency: "1.1s",
        contextWindow: "1M токенов",
        roleHint: "Флагманская модель рассуждений для сложной архитектуры и плагинов."
      },
      {
        id: "claude-sonnet-5-5",
        name: "Claude Sonnet 5.5",
        version: "Claude Sonnet 5.5",
        color: "#d97706",
        badge: "Код",
        latency: "1.3s",
        contextWindow: "200K токенов",
        roleHint: "Высокая точность при правке конфигов и плагинов."
      },
      {
        id: "gpt-5-3",
        name: "GPT-5.3",
        version: "GPT-5.3",
        color: "#10b981",
        badge: "Аналитика",
        latency: "1.2s",
        contextWindow: "1M токенов",
        roleHint: "Симуляции баланса крафтов, аналитика экономики и ивентов."
      }
    ],

    // Backwards-compatible top-level references pointing to Server 1 (Laconio Paxmain)
    serverAnalytics: srvLaconioRpg.serverAnalytics,
    futureConcepts: srvLaconioRpg.futureConcepts,
    obsidianLinks: srvLaconioRpg.obsidianLinks,
    voiceModerationState: { mutedUserIds: [], deafenedUserIds: [] },
    spaces: srvLaconioRpg.spaces,
    devTasks: srvLaconioRpg.devTasks,
    aiTasks: srvLaconioRpg.aiTasks,
    knowledgeBase: srvLaconioRpg.knowledgeBase,
    teamChat: srvLaconioRpg.teamChat,
    chatChannels: srvLaconioRpg.chatChannels,
    agentDemoScenarios: srvLaconioRpg.agentDemoScenarios
  };

  // Normalize all 3 servers: 4-level hierarchy (space.lists, folder.lists, task.listId),
  // clean empty voice channels, voiceModerationState, and full Discord granular channel permissions
  function buildDiscordPermsForChannel(ch) {
    var perms = ch.permissions || {};
    var out = {};
    var roleKeys = ["owner", "partner", "coder", "designer", "moderator"];
    roleKeys.forEach(function (rid) {
      var lvl = perms[rid] || "none";
      var canView = lvl !== "none";
      var canWrite = lvl === "edit" || lvl === "comment";
      var isManage = lvl === "edit";
      if (rid === "owner") {
        out[rid] = {
          viewChannel: true,
          sendMessages: true,
          manageMessages: true,
          mentionAll: true,
          manageChannel: true,
          connect: true,
          speak: true,
          muteMembers: true,
          deafenMembers: true,
          kickMembers: true,
          streamScreen: true,
          changeNickname: true,
          manageNicknames: true
        };
      } else if (rid === "partner") {
        out[rid] = {
          viewChannel: canView,
          sendMessages: canWrite,
          manageMessages: isManage,
          mentionAll: canWrite,
          manageChannel: isManage,
          connect: canView,
          speak: canWrite,
          muteMembers: canView && (!ch.isPrivate || canWrite),
          deafenMembers: isManage,
          kickMembers: canView && (!ch.isPrivate || canWrite),
          streamScreen: canWrite,
          changeNickname: true,
          manageNicknames: true
        };
      } else if (rid === "moderator") {
        var modChannel = !ch.isPrivate || ch.id.indexOf("mod") !== -1 || ch.id.indexOf("anticheat") !== -1 || ch.id.indexOf("events") !== -1;
        out[rid] = {
          viewChannel: canView,
          sendMessages: canWrite,
          manageMessages: canView && modChannel,
          mentionAll: canWrite && modChannel,
          manageChannel: isManage,
          connect: canView,
          speak: canWrite,
          muteMembers: canView && modChannel,
          deafenMembers: canView && modChannel,
          kickMembers: canView && modChannel,
          streamScreen: canWrite,
          changeNickname: true,
          manageNicknames: true
        };
      } else if (rid === "coder") {
        out[rid] = {
          viewChannel: canView,
          sendMessages: canWrite,
          manageMessages: isManage && ch.id.indexOf("dev") !== -1,
          mentionAll: isManage,
          manageChannel: isManage && ch.id.indexOf("dev") !== -1,
          connect: canView,
          speak: canWrite,
          muteMembers: false,
          deafenMembers: false,
          kickMembers: false,
          streamScreen: canWrite,
          changeNickname: true,
          manageNicknames: false
        };
      } else {
        // designer
        out[rid] = {
          viewChannel: canView,
          sendMessages: canWrite,
          manageMessages: isManage && ch.id.indexOf("design") !== -1,
          mentionAll: isManage,
          manageChannel: isManage && ch.id.indexOf("design") !== -1,
          connect: canView,
          speak: canWrite,
          muteMembers: false,
          deafenMembers: false,
          kickMembers: false,
          streamScreen: canWrite,
          changeNickname: true,
          manageNicknames: false
        };
      }
    });
    return out;
  }

  function findChannelById(list, id) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function buildChatSpacesForServer(srv) {
    var existing = srv.chatChannels || [];
    if (srv.id === "srv-laconio-rpg") {
      var chNews = {
        id: "ch-rpg-news",
        name: "новости-и-объявления",
        kind: "text",
        category: "Текстовые каналы",
        topic: "Официальные объявления, даты патчей и итоги сезонных ивентов",
        isPrivate: false,
        permissions: { owner: "edit", partner: "edit", coder: "view", designer: "view", moderator: "view" },
        userOverrides: [],
        activeVoiceUserIds: [],
        hasUnread: true,
        messages: [
          {
            id: "ch-rpg-news-m1",
            authorId: "u-alexey",
            time: "Сегодня, 09:30",
            text: "Патч v2.4.2 запланирован на вечер: выкатим ребаланс титана в Заводах (DEV-101) и фикс выгрузки Пресса Т2 (DEV-104).",
            isAI: false,
            linkedTaskCode: "DEV-110",
            linkedKbId: "kb-factories"
          },
          {
            id: "ch-rpg-news-m2",
            authorId: "u-dmitry",
            time: "Сегодня, 11:00",
            text: "По итогам «Осады Цитадели» экономика стабилизирована; напоминаю всем проверить свои разделы в Базе знаний перед анонсом игрокам.",
            isAI: false,
            linkedTaskCode: null,
            linkedKbId: "kb-event-citadel"
          }
        ]
      };
      var chReleases = {
        id: "ch-rpg-releases",
        name: "релизы-и-фиксы",
        kind: "text",
        category: "Текстовые каналы",
        topic: "Сборки, ченджлоги и чеклисты выкатки на боевой сервер Laconio Paxmain",
        isPrivate: true,
        permissions: { owner: "edit", partner: "view", coder: "edit", designer: "none", moderator: "none" },
        userOverrides: [],
        activeVoiceUserIds: [],
        hasUnread: false,
        messages: [
          {
            id: "ch-rpg-rel-m1",
            authorId: "u-ivan",
            time: "Сегодня, 13:55",
            text: "Ветка release/v2.4.2 собрана на стенде localhost:25565. Ждём аппрува DEV-104 и правок титана из DEV-101.",
            isAI: false,
            linkedTaskCode: "DEV-110",
            linkedKbId: "kb-factories"
          },
          {
            id: "ch-rpg-rel-m2",
            authorId: "claude-agent",
            time: "Сегодня, 14:05",
            modelTag: "Claude Sonnet 5.5",
            text: "Авто-проверка совместимости плагинов Factories 2.4.1 и CulinaryCore 1.8.3 прошла без предупреждений.",
            isAI: true,
            linkedTaskCode: "DEV-104",
            linkedKbId: "kb-factories"
          }
        ]
      };
      var chVDesign = {
        id: "ch-rpg-v-design",
        name: "Планирование ивентов",
        kind: "voice",
        category: "Голосовые каналы",
        topic: "Голосовой разбор карт, текстурпаков и сценариев сезонных событий",
        isPrivate: true,
        permissions: { owner: "edit", partner: "edit", coder: "comment", designer: "edit", moderator: "comment" },
        userOverrides: [],
        activeVoiceUserIds: [],
        hasUnread: false,
        messages: [
          {
            id: "ch-rpg-vd-m1",
            authorId: "u-alina",
            time: "Вчера, 18:10",
            text: "Собираемся здесь на ревью ассетов для зимнего ивента и 3D-модели осадной пушки.",
            isAI: false,
            linkedTaskCode: "DEV-103",
            linkedKbId: "kb-factories"
          }
        ]
      };
      var chRefs = {
        id: "ch-rpg-refs",
        name: "референсы-и-арены",
        kind: "text",
        category: "Текстовые каналы",
        topic: "Скриншоты локаций, мудборды и схемы ивент-арен",
        isPrivate: true,
        permissions: { owner: "edit", partner: "edit", coder: "view", designer: "edit", moderator: "comment" },
        userOverrides: [],
        activeVoiceUserIds: [],
        hasUnread: false,
        messages: [
          {
            id: "ch-rpg-ref-m1",
            authorId: "u-alina",
            time: "Вчера, 20:15",
            text: "Загрузила финальную планировку площади «Ярмарки Урожая» в архив — пригодится как база для весеннего фестиваля.",
            isAI: false,
            linkedTaskCode: "DEV-108",
            linkedKbId: "kb-event-harvest"
          },
          {
            id: "ch-rpg-ref-m2",
            authorId: "u-dmitry",
            time: "Сегодня, 10:05",
            text: "Отличная палитра! Давайте выдержим ту же индустриальную стилистику для чертежа пушки Т3.",
            isAI: false,
            linkedTaskCode: "DEV-103",
            linkedKbId: "kb-factories"
          }
        ]
      };

      var chGeneral = findChannelById(existing, "ch-rpg-general");
      var chMod = findChannelById(existing, "ch-rpg-mod");
      var chDev = findChannelById(existing, "ch-rpg-dev");
      var chAi = findChannelById(existing, "ch-rpg-ai");
      var chDesign = findChannelById(existing, "ch-rpg-design");
      var chVStaff = findChannelById(existing, "ch-rpg-v-staff");
      var chVEvents = findChannelById(existing, "ch-rpg-v-events");
      var chVDev = findChannelById(existing, "ch-rpg-v-dev");

      if (chGeneral) chGeneral.hasUnread = false;
      if (chMod) chMod.hasUnread = true;
      if (chDev) chDev.hasUnread = true;
      if (chAi) chAi.hasUnread = false;
      if (chDesign) chDesign.hasUnread = false;
      if (chVStaff) chVStaff.hasUnread = false;
      if (chVEvents) chVEvents.hasUnread = false;
      if (chVDev) chVDev.hasUnread = false;

      function makeSystemChannel(id, spacePerms, serverName) {
        var sysPerms = {};
        ["owner", "partner", "coder", "designer", "moderator"].forEach(function (r) {
          var base = (spacePerms && spacePerms[r]) || "none";
          if (base === "none") sysPerms[r] = "none";
          else if (r === "owner" || r === "partner") sysPerms[r] = "edit";
          else sysPerms[r] = "view";
        });
        return {
          id: id,
          name: "системный",
          kind: "text",
          isSystemDefault: true,
          category: "СИСТЕМНЫЕ",
          topic: "Системные уведомления, входы участников и события сервера",
          isPrivate: sysPerms.designer === "none" || sysPerms.moderator === "none",
          permissions: sysPerms,
          userOverrides: [],
          activeVoiceUserIds: [],
          hasUnread: false,
          messages: [
            {
              id: id + "-m1",
              authorId: "gemini-agent",
              time: "08 окт, 14:22",
              modelTag: "Система",
              text: "Сервер «" + serverName + "» инициализирован. Все события состава, прав и каналов фиксируются в Журнале действий.",
              isAI: true,
              linkedTaskCode: null,
              linkedKbId: null
            }
          ]
        };
      }

      var chRpgMainSys = makeSystemChannel("ch-rpg-main-sys", { owner: "edit", partner: "edit", coder: "comment", designer: "comment", moderator: "comment" }, "Laconio · Общий штаб");
      var chRpgDevSys = makeSystemChannel("ch-rpg-dev-sys", { owner: "edit", partner: "view", coder: "edit", designer: "none", moderator: "none" }, "Сервер разработчиков");
      var chRpgDesignSys = makeSystemChannel("ch-rpg-design-sys", { owner: "edit", partner: "edit", coder: "comment", designer: "edit", moderator: "comment" }, "Дизайн и ивенты");

      return [
        {
          id: "cs-rpg-main",
          name: "Laconio · Общий штаб",
          shortLetter: "Ш",
          iconType: "icon",
          iconValue: "users",
          color: "#7b68ee",
          description: "Главный сервер всей команды Laconio Paxmain: планёрки, новости и модерация.",
          isPrivate: false,
          permissions: { owner: "edit", partner: "edit", coder: "comment", designer: "comment", moderator: "comment" },
          userOverrides: [],
          settings: {
            systemChannelId: "ch-rpg-main-sys",
            afkChannelId: "",
            afkTimeoutMin: 0,
            defaultNotify: "mentions",
            allowMemberCreateChannels: false
          },
          auditLog: [
            {
              id: "al-rpg-m1",
              date: "2026-10-08",
              time: "14:22",
              category: "system",
              actorId: "u-alexey",
              targetLabel: "Laconio · Общий штаб",
              actionTitle: "Создан сервер",
              message: "Инициализирован основной сервер команды и канал #системный."
            },
            {
              id: "al-rpg-m2",
              date: "2026-10-19",
              time: "16:05",
              category: "members",
              actorId: "u-alexey",
              targetLabel: "Елена Тихонова (@elena)",
              actionTitle: "Назначена роль «Модератор»",
              message: "Участник присоединился к серверу и получил права модерации жалоб."
            },
            {
              id: "al-rpg-m3",
              date: "2026-10-29",
              time: "19:05",
              category: "channels",
              actorId: "u-dmitry",
              targetLabel: "#жалобы-и-модерация",
              actionTitle: "Обновлены права канала",
              message: "Доступ закрыт для роли «Дизайнер»; включено чтение для «Кодер»."
            },
            {
              id: "al-rpg-m4",
              date: "2026-11-14",
              time: "11:40",
              category: "members",
              actorId: "u-ivan",
              targetLabel: "Иван Морозов (@ivan)",
              actionTitle: "Изменён ник в канале #общий-чат",
              message: "Установлен канальный ник «Инженер Заводов» (основное имя без изменений)."
            },
            {
              id: "al-rpg-m5",
              date: "2026-12-02",
              time: "18:15",
              category: "voice",
              actorId: "u-maksim",
              targetLabel: "Штаб и планёрки",
              actionTitle: "Серверный мут участника",
              message: "Выдан временный Server Mute во время записи анонса ивента, затем снят."
            },
            {
              id: "al-rpg-m6",
              date: "2026-12-16",
              time: "21:30",
              category: "channels",
              actorId: "u-alexey",
              targetLabel: "#новости-и-объявления",
              actionTitle: "Создан канал новостей",
              message: "Вынесены официальные анонсы патчей в отдельный канал только для чтения."
            },
            {
              id: "al-rpg-m7",
              date: "2026-12-17",
              time: "03:10",
              category: "system",
              actorId: "u-alexey",
              targetLabel: "Настройки AFK",
              actionTitle: "Обновлены настройки сервера",
              message: "AFK-канал отключён по умолчанию (таймаут 0 мин)."
            }
          ],
          channels: [chRpgMainSys, chVStaff, chVEvents, chGeneral, chNews, chMod].filter(Boolean)
        },
        {
          id: "cs-rpg-dev",
          name: "Сервер разработчиков",
          shortLetter: "Р",
          iconType: "icon",
          iconValue: "code",
          color: "#3b82f6",
          description: "Закрытый инженерный сервер: код плагинов, профайлер TPS, MCP-логи и релизы.",
          isPrivate: true,
          permissions: { owner: "edit", partner: "view", coder: "edit", designer: "none", moderator: "none" },
          userOverrides: [],
          settings: {
            systemChannelId: "ch-rpg-dev-sys",
            afkChannelId: "",
            afkTimeoutMin: 0,
            defaultNotify: "mentions",
            allowMemberCreateChannels: true
          },
          auditLog: [
            {
              id: "al-rpg-d1",
              date: "2026-10-12",
              time: "10:15",
              category: "system",
              actorId: "u-alexey",
              targetLabel: "Сервер разработчиков",
              actionTitle: "Приватный доступ включён",
              message: "Сервер скрыт от ролей «Дизайнер» и «Модератор»."
            },
            {
              id: "al-rpg-d2",
              date: "2026-11-05",
              time: "15:40",
              category: "channels",
              actorId: "u-ivan",
              targetLabel: "#ai-и-mcp-логи",
              actionTitle: "Создан канал MCP-логов",
              message: "Подключён поток событий авто-синхронизации БЗ и профайлера localhost:25565."
            },
            {
              id: "al-rpg-d3",
              date: "2026-11-28",
              time: "20:10",
              category: "members",
              actorId: "u-sergey",
              targetLabel: "Сергей Крылов (@username4)",
              actionTitle: "Изменён ник в канале #разработка-и-код",
              message: "Установлен канальный ник «Оптимизатор TPS»."
            },
            {
              id: "al-rpg-d4",
              date: "2026-12-10",
              time: "13:05",
              category: "channels",
              actorId: "u-alexey",
              targetLabel: "Разбор крафтов и кода",
              actionTitle: "Добавлено переопределение для @ivan",
              message: "Ивану выданы права модерации голоса и управления комнатой."
            },
            {
              id: "al-rpg-d5",
              date: "2026-12-16",
              time: "22:45",
              category: "channels",
              actorId: "u-ivan",
              targetLabel: "#релизы-и-фиксы",
              actionTitle: "Создан релизный канал",
              message: "Добавлен канал сборок и ченджлогов патча v2.4.2."
            }
          ],
          channels: [chRpgDevSys, chVDev, chDev, chAi, chReleases].filter(Boolean)
        },
        {
          id: "cs-rpg-design",
          name: "Дизайн и ивенты",
          shortLetter: "Д",
          iconType: "icon",
          iconValue: "palette",
          color: "#ec4899",
          description: "Творческий сервер: сценарии ивентов, 3D-ассеты, референсы и постройка арен.",
          isPrivate: true,
          permissions: { owner: "edit", partner: "edit", coder: "comment", designer: "edit", moderator: "comment" },
          userOverrides: [],
          settings: {
            systemChannelId: "ch-rpg-design-sys",
            afkChannelId: "",
            afkTimeoutMin: 0,
            defaultNotify: "mentions",
            allowMemberCreateChannels: true
          },
          auditLog: [
            {
              id: "al-rpg-ds1",
              date: "2026-10-20",
              time: "12:00",
              category: "system",
              actorId: "u-alina",
              targetLabel: "Дизайн и ивенты",
              actionTitle: "Создан творческий сервер",
              message: "Подготовлено рабочее пространство для «Ярмарки Урожая» и 3D-ассетов."
            },
            {
              id: "al-rpg-ds2",
              date: "2026-11-18",
              time: "17:30",
              category: "channels",
              actorId: "u-alina",
              targetLabel: "#референсы-и-арены",
              actionTitle: "Создан канал референсов",
              message: "Открыт обмен скриншотами и схемами арен для зимнего сезона."
            },
            {
              id: "al-rpg-ds3",
              date: "2026-12-14",
              time: "19:20",
              category: "members",
              actorId: "u-dmitry",
              targetLabel: "Роль «Модератор»",
              actionTitle: "Открыто комментирование ивентов",
              message: "Модераторам разрешено участвовать в обсуждении расписания событий."
            }
          ],
          channels: [chRpgDesignSys, chVDesign, chDesign, chRefs].filter(Boolean)
        }
      ];
    }

    if (srv.id === "srv-laconio-anarchy") {
      var anVStaff = findChannelById(existing, "ch-an-v-staff");
      var anVAc = findChannelById(existing, "ch-an-v-anticheat");
      var anGen = findChannelById(existing, "ch-an-general");
      var anBal = findChannelById(existing, "ch-an-balance");
      var anAc = findChannelById(existing, "ch-an-anticheat");
      if (anVStaff) anVStaff.hasUnread = false;
      if (anVAc) anVAc.hasUnread = false;
      if (anGen) anGen.hasUnread = false;
      if (anBal) anBal.hasUnread = true;
      if (anAc) anAc.hasUnread = true;

      var chAnMainSys = {
        id: "ch-an-main-sys",
        name: "системный",
        kind: "text",
        isSystemDefault: true,
        category: "СИСТЕМНЫЕ",
        topic: "Системные уведомления, входы участников и события сервера",
        isPrivate: false,
        permissions: { owner: "edit", partner: "edit", coder: "view", designer: "view", moderator: "view" },
        userOverrides: [],
        activeVoiceUserIds: [],
        hasUnread: false,
        messages: [
          {
            id: "ch-an-main-sys-m1",
            authorId: "gemini-agent",
            time: "15 окт, 11:00",
            modelTag: "Система",
            text: "Сервер «Anarchy · Общий штаб» готов к работе. Вайп #7 отслеживается в Журнале действий.",
            isAI: true,
            linkedTaskCode: null,
            linkedKbId: null
          }
        ]
      };
      var chAnSecSys = {
        id: "ch-an-sec-sys",
        name: "системный",
        kind: "text",
        isSystemDefault: true,
        category: "СИСТЕМНЫЕ",
        topic: "Системные уведомления, входы участников и события сервера",
        isPrivate: true,
        permissions: { owner: "edit", partner: "edit", coder: "view", designer: "none", moderator: "view" },
        userOverrides: [],
        activeVoiceUserIds: [],
        hasUnread: false,
        messages: [
          {
            id: "ch-an-sec-sys-m1",
            authorId: "claude-agent",
            time: "01 нояб, 09:15",
            modelTag: "Система",
            text: "Сервер «Античит и модерация» активирован. Приватные алерты GrimAC логируются автоматически.",
            isAI: true,
            linkedTaskCode: null,
            linkedKbId: "kb-an-anticheat"
          }
        ]
      };

      return [
        {
          id: "cs-an-main",
          name: "Anarchy · Общий штаб",
          shortLetter: "A",
          iconType: "icon",
          iconValue: "sword",
          color: "#ef4444",
          description: "Оперативный сервер команды Laconio Anarchy PvP.",
          isPrivate: false,
          permissions: { owner: "edit", partner: "edit", coder: "edit", designer: "comment", moderator: "comment" },
          userOverrides: [],
          settings: {
            systemChannelId: "ch-an-main-sys",
            afkChannelId: "",
            afkTimeoutMin: 0,
            defaultNotify: "mentions",
            allowMemberCreateChannels: false
          },
          auditLog: [
            {
              id: "al-an-m1",
              date: "2026-10-15",
              time: "11:00",
              category: "system",
              actorId: "u-alexey",
              targetLabel: "Anarchy · Общий штаб",
              actionTitle: "Создан сервер Anarchy PvP",
              message: "Развёрнуты каналы для координации вайпов и рейдов."
            },
            {
              id: "al-an-m2",
              date: "2026-11-22",
              time: "20:05",
              category: "channels",
              actorId: "u-dmitry",
              targetLabel: "#pvp-баланс-и-рейды",
              actionTitle: "Создан канал баланса рейдов",
              message: "Вынесены обсуждения стоимости клановых щитов и Кровавой Луны."
            },
            {
              id: "al-an-m3",
              date: "2026-12-16",
              time: "19:40",
              category: "voice",
              actorId: "u-maksim",
              targetLabel: "Штаб PvP",
              actionTitle: "Кик участника из голоса",
              message: "Отключён неактивный микрофон во время разбора ТНТ-нагрузки."
            }
          ],
          channels: [chAnMainSys, anVStaff, anGen, anBal].filter(Boolean)
        },
        {
          id: "cs-an-sec",
          name: "Античит и модерация",
          shortLetter: "А",
          iconType: "icon",
          iconValue: "shield",
          color: "#10b981",
          description: "Закрытый сервер безопасности GrimAC, апелляций и контроля рейдов.",
          isPrivate: true,
          permissions: { owner: "edit", partner: "edit", coder: "edit", designer: "none", moderator: "edit" },
          userOverrides: [],
          settings: {
            systemChannelId: "ch-an-sec-sys",
            afkChannelId: "",
            afkTimeoutMin: 0,
            defaultNotify: "all",
            allowMemberCreateChannels: false
          },
          auditLog: [
            {
              id: "al-an-s1",
              date: "2026-11-01",
              time: "09:15",
              category: "system",
              actorId: "u-alexey",
              targetLabel: "Античит и модерация",
              actionTitle: "Закрыт доступ для роли «Дизайнер»",
              message: "Доступ к реплеям GrimAC оставлен только админам, кодерам и модераторам."
            },
            {
              id: "al-an-s2",
              date: "2026-12-15",
              time: "15:14",
              category: "channels",
              actorId: "u-sergey",
              targetLabel: "#античит-алерты",
              actionTitle: "Подключён вебхук RaidShields",
              message: "Алерты обхода периметра эндер-жемчугом автоматически поступают в канал."
            }
          ],
          channels: [chAnSecSys, anVAc, anAc].filter(Boolean)
        }
      ];
    }

    // srv-laconio-creative
    var mgVEv = findChannelById(existing, "ch-mg-v-events");
    var mgGen = findChannelById(existing, "ch-mg-general");
    var mgAr = findChannelById(existing, "ch-mg-arenas");
    if (mgVEv) mgVEv.hasUnread = false;
    if (mgGen) mgGen.hasUnread = false;
    if (mgAr) mgAr.hasUnread = true;

    var chMgMainSys = {
      id: "ch-mg-main-sys",
      name: "системный",
      kind: "text",
      isSystemDefault: true,
      category: "СИСТЕМНЫЕ",
      topic: "Системные уведомления, входы участников и события сервера",
      isPrivate: false,
      permissions: { owner: "edit", partner: "edit", coder: "view", designer: "view", moderator: "view" },
      userOverrides: [],
      activeVoiceUserIds: [],
      hasUnread: false,
      messages: [
        {
          id: "ch-mg-main-sys-m1",
          authorId: "gemini-agent",
          time: "05 нояб, 13:00",
          modelTag: "Система",
          text: "Сервер «Mini-Games · Штаб» запущен. Авто-сброс арен SlimeWorld подключён.",
          isAI: true,
          linkedTaskCode: null,
          linkedKbId: "kb-mg-bedwars"
        }
      ]
    };
    var chMgTournSys = {
      id: "ch-mg-tourn-sys",
      name: "системный",
      kind: "text",
      isSystemDefault: true,
      category: "СИСТЕМНЫЕ",
      topic: "Системные уведомления, входы участников и события сервера",
      isPrivate: true,
      permissions: { owner: "edit", partner: "edit", coder: "view", designer: "view", moderator: "view" },
      userOverrides: [],
      activeVoiceUserIds: [],
      hasUnread: false,
      messages: [
        {
          id: "ch-mg-tourn-sys-m1",
          authorId: "u-alina",
          time: "12 нояб, 16:40",
          text: "Создан судейский сервер для субботних кубков BedWars.",
          isAI: false,
          linkedTaskCode: null,
          linkedKbId: "kb-mg-tournament"
        }
      ]
    };

    var chMgVRef = {
      id: "ch-mg-v-ref",
      name: "Судейская комната",
      kind: "voice",
      category: "Голосовые каналы",
      topic: "Голосовая координация судей и комментаторов «Турнира выходного дня»",
      isPrivate: true,
      permissions: { owner: "edit", partner: "edit", coder: "view", designer: "edit", moderator: "edit" },
      userOverrides: [],
      activeVoiceUserIds: [],
      hasUnread: false,
      messages: [
        {
          id: "ch-mg-vref-m1",
          authorId: "u-alina",
          time: "Вчера, 19:15",
          text: "Судейская на субботний кубок: проверяем ELO-посев за 20 минут до старта.",
          isAI: false,
          linkedTaskCode: "MG-302",
          linkedKbId: "kb-mg-tournament"
        }
      ]
    };
    var chMgBracket = {
      id: "ch-mg-bracket",
      name: "сетка-и-судейство",
      kind: "text",
      category: "Текстовые каналы",
      topic: "Регламент, результаты раундов и выдача призовых титулов",
      isPrivate: true,
      permissions: { owner: "edit", partner: "edit", coder: "view", designer: "edit", moderator: "edit" },
      userOverrides: [],
      activeVoiceUserIds: [],
      hasUnread: false,
      messages: [
        {
          id: "ch-mg-br-m1",
          authorId: "u-maksim",
          time: "Сегодня, 11:30",
          text: "Зарегистрировано 24 команды на субботний BedWars-кубок. Ждём аппрув ELO-балансировщика MG-302.",
          isAI: false,
          linkedTaskCode: "MG-302",
          linkedKbId: "kb-mg-tournament"
        }
      ]
    };

    return [
      {
        id: "cs-mg-main",
        name: "Mini-Games · Штаб",
        shortLetter: "M",
        iconType: "icon",
        iconValue: "trophy",
        color: "#10b981",
        description: "Основной сервер команды Laconio Mini-Games: арены, BedWars и ивенты.",
        isPrivate: false,
        permissions: { owner: "edit", partner: "edit", coder: "edit", designer: "edit", moderator: "comment" },
        userOverrides: [],
        settings: {
          systemChannelId: "ch-mg-main-sys",
          afkChannelId: "",
          afkTimeoutMin: 0,
          defaultNotify: "mentions",
          allowMemberCreateChannels: true
        },
        auditLog: [
          {
            id: "al-mg-m1",
            date: "2026-11-05",
            time: "13:00",
            category: "system",
            actorId: "u-alexey",
            targetLabel: "Mini-Games · Штаб",
            actionTitle: "Создан сервер Mini-Games",
            message: "Настроены каналы конструктора арен BedWars и ивент-команды."
          },
          {
            id: "al-mg-m2",
            date: "2026-12-09",
            time: "17:20",
            category: "channels",
            actorId: "u-alina",
            targetLabel: "#карты-и-арены",
            actionTitle: "Обновлена тема канала",
            message: "Добавлена ссылка на бенчмарк сброса SlimeWorld (1.2 сек)."
          }
        ],
        channels: [chMgMainSys, mgVEv, mgGen, mgAr].filter(Boolean)
      },
      {
        id: "cs-mg-tournaments",
        name: "Турниры и судьи",
        shortLetter: "Т",
        iconType: "icon",
        iconValue: "star",
        color: "#0ea5e9",
        description: "Организация субботних кубков, судейство и выдача наград.",
        isPrivate: true,
        permissions: { owner: "edit", partner: "edit", coder: "view", designer: "edit", moderator: "edit" },
        userOverrides: [],
        settings: {
          systemChannelId: "ch-mg-tourn-sys",
          afkChannelId: "",
          afkTimeoutMin: 0,
          defaultNotify: "mentions",
          allowMemberCreateChannels: false
        },
        auditLog: [
          {
            id: "al-mg-t1",
            date: "2026-11-12",
            time: "16:40",
            category: "system",
            actorId: "u-alina",
            targetLabel: "Турниры и судьи",
            actionTitle: "Создан сервер судейства",
            message: "Выделена отдельная комната для кубков выходного дня."
          },
          {
            id: "al-mg-t2",
            date: "2026-12-16",
            time: "18:05",
            category: "members",
            actorId: "u-maksim",
            targetLabel: "Елена Тихонова (@elena)",
            actionTitle: "Добавлена в судейскую",
            message: "Назначена судьёй полуфиналов на карте «Небесный Архипелаг»."
          }
        ],
        channels: [chMgTournSys, chMgVRef, chMgBracket]
      }
    ];
  }

  window.ORGANIZER_DATA.servers.forEach(function (srv) {
    srv.voiceModerationState = { mutedUserIds: [], deafenedUserIds: [] };
    (srv.spaces || []).forEach(function (sp) {
      if (!Array.isArray(sp.lists)) sp.lists = [];
      (sp.folders || []).forEach(function (f) {
        if (!Array.isArray(f.lists)) f.lists = [];
      });
    });
    (srv.devTasks || []).forEach(function (t) {
      if (!t.listId) t.listId = t.branchId;
      if (!t.branchId) t.branchId = t.listId;
    });

    srv.chatSpaces = buildChatSpacesForServer(srv);
    var flatChannels = [];
    srv.chatSpaces.forEach(function (cs) {
      (cs.channels || []).forEach(function (ch) {
        ch.chatSpaceId = cs.id;
        ch.activeVoiceUserIds = [];
        if (typeof ch.hasUnread !== "boolean") ch.hasUnread = false;
        ch.discordPerms = buildDiscordPermsForChannel(ch);
        if (!Array.isArray(ch.discordUserOverrides)) {
          ch.discordUserOverrides = [];
        }
        if (!ch.memberNicknames || typeof ch.memberNicknames !== "object") {
          ch.memberNicknames = {};
        }
        if (ch.id === "ch-rpg-general") {
          ch.memberNicknames["u-ivan"] = "Инженер Заводов";
        } else if (ch.id === "ch-rpg-dev") {
          ch.memberNicknames["u-sergey"] = "Оптимизатор TPS";
        }
        // Realistic example user overrides for Discord per-user RBAC demo
        if (ch.id === "ch-rpg-v-dev" && ch.discordUserOverrides.length === 0) {
          ch.discordUserOverrides.push({
            userId: "u-ivan",
            perms: { muteMembers: true, kickMembers: true, manageChannel: true }
          });
        } else if (ch.id === "ch-rpg-dev" && ch.discordUserOverrides.length === 0) {
          ch.discordUserOverrides.push({
            userId: "u-dmitry",
            perms: { viewChannel: true, sendMessages: true }
          });
        }
        flatChannels.push(ch);
      });
    });
    srv.chatChannels = flatChannels;
  });
  (window.ORGANIZER_DATA.users || []).forEach(function (u) {
    if (!Array.isArray(u.extraRoleIds)) u.extraRoleIds = [];
  });
  window.ORGANIZER_DATA.voiceModerationState = srvLaconioRpg.voiceModerationState;
  window.ORGANIZER_DATA.chatSpaces = srvLaconioRpg.chatSpaces;
  window.ORGANIZER_DATA.chatChannels = srvLaconioRpg.chatChannels;
})();
