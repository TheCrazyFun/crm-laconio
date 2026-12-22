/* ==========================================================================
   Laconio Studio & Labs — Data Layer, Warehouse Catalog, Labs Spaces & Persistence
   Global API: window.LaconioStudioData
   Storage key: laconio_studio_v1 (Schema v2 with automatic v1 -> v2 migration)
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_KEY = 'laconio_studio_v1';
  var SCHEMA_VERSION = 2;

  /* ------------------------------------------------------------------------
     Workshop / Resource Warehouse Constants
     ------------------------------------------------------------------------ */
  var WAREHOUSE_SCOPES = [
    {
      id: 'all',
      label: 'Все ресурсы',
      shortLabel: 'Все',
      description: 'Полный склад внутренних ассетов, конфигов, плагинов и исходников команды'
    },
    {
      id: 'ready',
      label: 'Готово к работе',
      shortLabel: 'Готово',
      description: 'Проверенные материалы, готовые к прямому использованию на сервере или в проекте'
    },
    {
      id: 'with_source',
      label: 'С исходниками',
      shortLabel: 'Исходники',
      description: 'Ресурсы с приложенным кодом, конфигом, исходным файлом или локальной копией'
    },
    {
      id: 'pinned',
      label: 'Закреплённые',
      shortLabel: 'Закреплённые',
      description: 'Часто используемые и закреплённые командой базовые материалы'
    }
  ];

  var ASSET_STATUSES = [
    { id: 'ready', label: 'Готово к работе', shortLabel: 'Готово', color: '#10b981' },
    { id: 'wip', label: 'В доработке', shortLabel: 'WIP', color: '#f59e0b' },
    { id: 'draft', label: 'Черновик', shortLabel: 'Черновик', color: '#94a3b8' },
    { id: 'archive', label: 'Архив', shortLabel: 'Архив', color: '#64748b' }
  ];

  var ASSET_SORT_OPTIONS = [
    { id: 'newest', label: 'Сначала новые' },
    { id: 'pinned', label: 'Сначала закреплённые' },
    { id: 'title', label: 'По названию' },
    { id: 'type', label: 'По типу ресурса' }
  ];

  var ASSET_TYPES = [
    {
      id: 'texture',
      label: 'Текстуры',
      shortLabel: 'Текстуры',
      icon: 'layers',
      color: '#f59e0b',
      description: 'PBR-тайлсеты, HUD-фреймы, 16×16 текстуры и анимированные .mcmeta'
    },
    {
      id: 'model',
      label: '3D-модели',
      shortLabel: '3D-модели',
      icon: 'cube',
      color: '#7b68ee',
      description: 'Тотемы, NPC, постройки и объекты в .bbmodel / .gltf / .blend / .fbx'
    },
    {
      id: 'sprite',
      label: 'Спрайты / UI',
      shortLabel: 'Спрайты',
      icon: 'image',
      color: '#ec4899',
      description: 'Иконки инвентаря, бейджи ролей, глифы GUI и карточки режимов'
    },
    {
      id: 'code',
      label: 'Код и сниппеты',
      shortLabel: 'Код',
      icon: 'code',
      color: '#10b981',
      description: 'Скрипты балансировки, утилиты JS/TS/Java/Kotlin и рабочие сниппеты'
    },
    {
      id: 'plugin',
      label: 'Плагины',
      shortLabel: 'Плагины',
      icon: 'plug',
      color: '#22c55e',
      description: 'Серверные плагины Paper/Purpur/Velocity, сборки JAR и заготовки API'
    },
    {
      id: 'resourcepack',
      label: 'Ресурс-паки',
      shortLabel: 'Ресурс-паки',
      icon: 'package',
      color: '#a855f7',
      description: 'Собранные пакеты ресурсов Minecraft (pack.mcmeta, шрифты, звуки, модели)'
    },
    {
      id: 'mod',
      label: 'Моды и наработки',
      shortLabel: 'Моды',
      icon: 'blocks',
      color: '#06b6d4',
      description: 'Клиентские/серверные моды Fabric/NeoForge, сторонние Minecraft-моды и наработки (WIP)'
    },
    {
      id: 'file',
      label: 'Файлы / PNG / разное',
      shortLabel: 'Файлы',
      icon: 'file',
      color: '#64748b',
      description: 'Логотипы, исходники PNG/ICO/PSD, архивы и вспомогательные файлы'
    },
    {
      id: 'prompt',
      label: 'Промпты / ИИ-шаблоны',
      shortLabel: 'Промпты',
      icon: 'sparkles',
      color: '#8b5cf6',
      description: 'Готовые промпт-шаблоны, системные инструкции и пайплайны для ИИ'
    },
    {
      id: 'web',
      label: 'Сайты и модули',
      shortLabel: 'Web',
      icon: 'globe',
      color: '#0ea5e9',
      description: 'Веб-виджеты, компоненты сайта, мониторинг онлайна и API-интеграции'
    },
    {
      id: 'link',
      label: 'Ссылки и референсы',
      shortLabel: 'Ссылки',
      icon: 'link',
      color: '#f97316',
      description: 'Документация, вики, гайды форматов и проверенные внешние референсы'
    },
    {
      id: 'audio',
      label: 'Аудио / VFX',
      shortLabel: 'Аудио/VFX',
      icon: 'music',
      color: '#38bdf8',
      description: 'Амбиент локаций, звуковые паки OGG, партиклы и GLSL-шейдеры'
    },
    {
      id: 'config',
      label: 'Конфиги YAML/JSON',
      shortLabel: 'Конфиги',
      icon: 'sliders',
      color: '#14b8a6',
      description: 'Рецепты ItemsAdder/Oraxen, конфиги ивентов, вебхуки и серверные YAML/JSON'
    }
  ];

  var LEGACY_ASSET_TYPE_MAP = {
    '3d': 'model',
    sprites: 'sprite',
    textures: 'texture',
    audio_vfx: 'audio'
  };

  var CHANNELS = [
    {
      id: 'minecraft',
      label: 'Minecraft',
      shortLabel: 'Minecraft',
      icon: 'minecraft',
      color: '#3fb950',
      badgeText: 'Paxmain',
      description: 'Ресурс-паки, плагины, Blockbench-модели и ивенты'
    },
    {
      id: 'vscode',
      label: 'VS Code',
      shortLabel: 'VS Code',
      icon: 'vscode',
      color: '#007acc',
      badgeText: 'Code / YAML',
      description: 'Плагины, конфиги серверов, скрипты и исходники'
    },
    {
      id: 'figma',
      label: 'Figma',
      shortLabel: 'Figma',
      icon: 'figma',
      color: '#a259ff',
      badgeText: 'UI / UX',
      description: 'Макеты интерфейса, HUD, иконки и брендинг'
    },
    {
      id: 'blender',
      label: 'Blender',
      shortLabel: 'Blender',
      icon: 'blender',
      color: '#f5792a',
      badgeText: '3D & PBR',
      description: 'Скульптинг, риг и запекание PBR-карт'
    },
    {
      id: 'antigravity',
      label: 'Antigravity AI',
      shortLabel: 'Antigravity',
      icon: 'antigravity',
      color: '#7b68ee',
      badgeText: 'AI Agent',
      description: 'Промпты, балансировка и автогенерация кода'
    },
    {
      id: 'web',
      label: 'Web / Hub',
      shortLabel: 'Web',
      icon: 'web',
      color: '#ec4899',
      badgeText: 'Web / Docs',
      description: 'Веб-модули, боты, ссылки и шейдерные эффекты'
    },
    {
      id: 'unity',
      label: 'Unity',
      shortLabel: 'Unity',
      icon: 'unity',
      color: '#38bdf8',
      badgeText: '3D / Audio',
      description: 'Прототипы сцен, звук и модульные ассеты'
    }
  ];

  var EXPORT_TARGETS = [
    'Blender',
    'Blockbench',
    'VS Code',
    'Figma',
    'Minecraft Resource Pack',
    'Paper / Purpur Plugins',
    'Unity',
    '3Ds Max',
    'Cinema 4D',
    'Другое (место на диске)',
    'Другое (порт сокета)'
  ];

  /* ------------------------------------------------------------------------
     Labs Constants — Experimental Game/Project R&D, Spaces & Moderation
     ------------------------------------------------------------------------ */
  var LAB_ADMIN_ROLES = ['owner', 'admin', 'partner', 'lead_dev'];

  var LAB_TYPES = [
    {
      id: 'server',
      label: 'Экспериментальный сервер',
      shortLabel: 'Сервер',
      icon: '🖥️',
      color: '#f59e0b',
      description: 'Тестовая сборка сервера, новый режим или вайп-полигон'
    },
    {
      id: 'plugin',
      label: 'Плагин',
      shortLabel: 'Плагин',
      icon: '🔌',
      color: '#10b981',
      description: 'Экспериментальный серверный плагин Paper / Purpur / Velocity'
    },
    {
      id: 'minigame',
      label: 'Мини-игра',
      shortLabel: 'Мини-игра',
      icon: '🎮',
      color: '#ec4899',
      description: 'Прототип арены, быстрого матча или сезонного ивент-режима'
    },
    {
      id: 'resourcepack',
      label: 'Ресурс-пак',
      shortLabel: 'Ресурс-пак',
      icon: '📦',
      color: '#8b5cf6',
      description: 'Цельный игровой ресурс-пак для теста на сервере (HUD, модели, звук)'
    },
    {
      id: 'bot',
      label: 'Бот TG / Discord',
      shortLabel: 'Бот',
      icon: '🤖',
      color: '#38bdf8',
      description: 'Telegram или Discord бот, вебхук-сервис или интеграция сообщества'
    },
    {
      id: 'mechanic',
      label: 'Игровая механика',
      shortLabel: 'Механика',
      icon: '⚔️',
      color: '#f43f5e',
      description: 'Боевая система, экономическая петля, контракты или мировое событие'
    },
    {
      id: 'mod',
      label: 'Мод / сборка',
      shortLabel: 'Мод',
      icon: '🧱',
      color: '#06b6d4',
      description: 'Клиентский или серверный мод Fabric / NeoForge и тестовый модпак'
    },
    {
      id: 'other',
      label: 'Другое',
      shortLabel: 'Другое',
      icon: '🧪',
      color: '#94a3b8',
      description: 'Прочие R&D-эксперименты, прототипы и исследовательские материалы'
    }
  ];

  var LAB_STAGES = [
    { id: 'concept', label: 'Концепт', shortLabel: 'Концепт', color: '#94a3b8', order: 1 },
    { id: 'in_dev', label: 'В разработке', shortLabel: 'В разработке', color: '#38bdf8', order: 2 },
    { id: 'ready_test', label: 'Готово к тесту', shortLabel: 'К тесту', color: '#f59e0b', order: 3 },
    { id: 'beta_test', label: 'Бета-тест на сервере', shortLabel: 'Бета-тест', color: '#a855f7', order: 4 },
    { id: 'released', label: 'Релиз', shortLabel: 'Релиз', color: '#10b981', order: 5 }
  ];

  var LAB_MODERATION_STATUSES = [
    {
      id: 'pending_review',
      label: 'На модерации',
      shortLabel: 'Модерация',
      color: '#f59e0b',
      description: 'Ожидает проверки Владельцем / Admin / Lead Dev перед публикацией'
    },
    {
      id: 'approved',
      label: 'Опубликовано',
      shortLabel: 'Опубликовано',
      color: '#10b981',
      description: 'Одобрено и доступно участникам пространства'
    },
    {
      id: 'changes_requested',
      label: 'Нужны правки',
      shortLabel: 'Правки',
      color: '#fb923c',
      description: 'Модератор запросил доработку перед публикацией'
    },
    {
      id: 'rejected',
      label: 'Отклонено',
      shortLabel: 'Отклонено',
      color: '#ef4444',
      description: 'Предложение отклонено с комментарием модератора'
    }
  ];

  var LAB_ICONS = [
    { id: 'flask', emoji: '🧪', label: 'Эксперимент' },
    { id: 'server', emoji: '🖥️', label: 'Сервер' },
    { id: 'plug', emoji: '🔌', label: 'Плагин' },
    { id: 'gamepad', emoji: '🎮', label: 'Мини-игра' },
    { id: 'package', emoji: '📦', label: 'Ресурс-пак' },
    { id: 'bot', emoji: '🤖', label: 'Бот' },
    { id: 'swords', emoji: '⚔️', label: 'Бой / Механика' },
    { id: 'blocks', emoji: '🧱', label: 'Мод / Сборка' },
    { id: 'shield', emoji: '🛡️', label: 'Защита / Ивент' },
    { id: 'flame', emoji: '🔥', label: 'Хотфикс / Буря' },
    { id: 'rocket', emoji: '🚀', label: 'Запуск' },
    { id: 'sparkles', emoji: '✨', label: 'Магия / Эфир' },
    { id: 'compass', emoji: '🧭', label: 'Данж / Мир' },
    { id: 'cpu', emoji: '⚙️', label: 'Система' }
  ];

  var LAB_SPACES = [
    {
      id: 'general',
      name: 'Общее пространство Labs',
      shortName: 'Общее Labs',
      description:
        'Открытая витрина R&D-экспериментов команды Laconio: тестовые серверы, плагины, мини-игры и игровые механики. Участники отправляют предложения на модерацию, а Owner / Admin / Lead Dev публикуют напрямую и модерируют очередь.',
      icon: '🧪',
      accentColor: '#7b68ee',
      isDefault: true,
      isPublic: true,
      requireModeration: true,
      allowMemberDirectPublish: false,
      ownerId: 'u-alexey',
      ownerName: 'Алексей Волков',
      memberRoles: ['*'],
      memberIds: [],
      allowedPublishRoles: ['owner', 'admin', 'partner', 'lead_dev'],
      moderatorRoles: ['owner', 'admin', 'partner', 'lead_dev'],
      createdAt: '2026-12-01'
    },
    {
      id: 'paxmain-exp',
      name: 'Paxmain — Тестовый полигон',
      shortName: 'Paxmain Полигон',
      description:
        'Выделенное пространство разработки Paxmain: экспериментальные серверные сборки, полные ресурс-паки, боссы и боевые механики. Доступ выдаётся на всё пространство с прямой публикацией для команды.',
      icon: '⚔️',
      accentColor: '#f59e0b',
      isDefault: false,
      isPublic: false,
      requireModeration: false,
      allowMemberDirectPublish: true,
      ownerId: 'u-alexey',
      ownerName: 'Алексей Волков',
      memberRoles: ['owner', 'admin', 'partner', 'lead_dev', 'coder', 'designer'],
      memberIds: ['u-alexey', 'u-dmitry', 'u-ivan', 'u-sergey', 'u-alina'],
      allowedPublishRoles: ['owner', 'admin', 'partner', 'lead_dev', 'coder', 'designer'],
      moderatorRoles: ['owner', 'admin', 'partner', 'lead_dev'],
      createdAt: '2026-12-05'
    },
    {
      id: 'bots-rd',
      name: 'Боты и Web R&D',
      shortName: 'Боты и Web',
      description:
        'Лаборатория Telegram- и Discord-ботов, мониторинга нод, веб-интеграций и автоматизации Hub Laconio. Разработчики с доступом публикуют фичи и билды напрямую.',
      icon: '🤖',
      accentColor: '#38bdf8',
      isDefault: false,
      isPublic: false,
      requireModeration: false,
      allowMemberDirectPublish: true,
      ownerId: 'u-dmitry',
      ownerName: 'Дмитрий Соколов',
      memberRoles: ['owner', 'admin', 'partner', 'lead_dev', 'coder'],
      memberIds: ['u-alexey', 'u-dmitry', 'u-ivan', 'u-sergey'],
      allowedPublishRoles: ['owner', 'admin', 'partner', 'lead_dev', 'coder'],
      moderatorRoles: ['owner', 'admin', 'partner', 'lead_dev'],
      createdAt: '2026-12-08'
    }
  ];

  var LEGACY_HUB_FLAG_KEYS = {
    'dense-grid': true,
    'code-inspector': true,
    'config-gen': true,
    'quick-dock': true,
    'batch-export': true,
    'neon-accent': true
  };

  var LEGACY_HUB_FLAG_TITLES = {
    'компактная плотная сетка (4 кол.)': true,
    'живой просмотрщик кода и json': true,
    'генератор конфигов сервера yaml/json': true,
    'закреплённый док программ': true,
    'пакетный экспорт ассетов': true,
    'неоновые акценты steam labs': true
  };

  var STOREFRONT_BADGES = {
    'выбор редакции': true,
    'новинка': true,
    'новинки': true,
    'подборка': true,
    'хит': true,
    'топ': true,
    'рекомендуем': true,
    'популярное': true,
    'бесплатно': true,
    'бестселлер': true
  };

  var LEGACY_TIER_TO_STAGE = {
    experimental: 'concept',
    concept: 'concept',
    alpha: 'in_dev',
    beta: 'beta_test',
    rc: 'ready_test',
    stable: 'released'
  };

  /* ------------------------------------------------------------------------
     SVG Preview Generator (crisp offline data-URI covers, zero broken URLs)
     ------------------------------------------------------------------------ */
  function escapeXml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderMotifSvg(motif, c1, c2) {
    switch (motif) {
      case 'totem':
        return (
          '<g transform="translate(320,192)">' +
          '<polygon points="0,-112 52,-68 38,94 -38,94 -52,-68" fill="#131126" stroke="' + c1 + '" stroke-width="3"/>' +
          '<polygon points="0,-92 34,-58 24,74 -24,74 -34,-58" fill="url(#accent)" opacity="0.22"/>' +
          '<polygon points="0,-64 18,-36 0,-8 -18,-36" fill="' + c2 + '"/>' +
          '<rect x="-24" y="6" width="48" height="10" rx="5" fill="' + c1 + '" opacity="0.85"/>' +
          '<rect x="-16" y="28" width="32" height="8" rx="4" fill="' + c2 + '" opacity="0.7"/>' +
          '<circle cx="0" cy="-36" r="6" fill="#ffffff" opacity="0.9"/>' +
          '<path d="M-78,24 L-44,10 M78,24 L44,10 M-68,-44 L-42,-30 M68,-44 L42,-30" stroke="' + c2 + '" stroke-width="2.5" stroke-linecap="round" opacity="0.65"/>' +
          '</g>'
        );
      case 'npc':
        return (
          '<g transform="translate(320,196)">' +
          '<circle cx="0" cy="-48" r="38" fill="#1b1830" stroke="' + c1 + '" stroke-width="3"/>' +
          '<path d="M-38,-56 Q0,-98 38,-56 L46,-42 L-46,-42 Z" fill="' + c1 + '" opacity="0.85"/>' +
          '<circle cx="-13" cy="-46" r="4" fill="' + c2 + '"/>' +
          '<circle cx="13" cy="-46" r="4" fill="' + c2 + '"/>' +
          '<path d="M-64,84 C-60,24 -34,2 0,2 C34,2 60,24 64,84 Z" fill="#1b1830" stroke="' + c2 + '" stroke-width="3"/>' +
          '<polygon points="0,8 16,42 0,66 -16,42" fill="url(#accent)" opacity="0.9"/>' +
          '<circle cx="56" cy="18" r="16" fill="#1b1830" stroke="' + c1 + '" stroke-width="2.5"/>' +
          '<path d="M56,10 L56,26 M48,18 L64,18" stroke="' + c2 + '" stroke-width="2.5" stroke-linecap="round"/>' +
          '</g>'
        );
      case 'terminal':
        return (
          '<g transform="translate(320,196)">' +
          '<rect x="-118" y="-82" width="236" height="148" rx="16" fill="#0f172a" stroke="' + c1 + '" stroke-width="3"/>' +
          '<rect x="-102" y="-64" width="204" height="106" rx="10" fill="#111c33" stroke="' + c2 + '" stroke-width="1.5" opacity="0.9"/>' +
          '<rect x="-86" y="-46" width="76" height="10" rx="5" fill="' + c1 + '"/>' +
          '<rect x="-86" y="-26" width="128" height="8" rx="4" fill="' + c2 + '" opacity="0.65"/>' +
          '<rect x="-86" y="-8" width="102" height="8" rx="4" fill="#94a3b8" opacity="0.45"/>' +
          '<rect x="-86" y="12" width="64" height="18" rx="6" fill="url(#accent)" opacity="0.85"/>' +
          '<circle cx="66" cy="-14" r="24" fill="none" stroke="' + c2 + '" stroke-width="3" stroke-dasharray="10 6"/>' +
          '<path d="M-38,66 L38,66 L54,96 L-54,96 Z" fill="#1e293b" stroke="' + c1 + '" stroke-width="2.5"/>' +
          '</g>'
        );
      case 'sprites':
        return (
          '<g transform="translate(320,194)">' +
          '<rect x="-108" y="-86" width="96" height="80" rx="14" fill="#1b1429" stroke="' + c1 + '" stroke-width="2.5"/>' +
          '<rect x="12" y="-86" width="96" height="80" rx="14" fill="#1b1429" stroke="' + c2 + '" stroke-width="2.5"/>' +
          '<rect x="-108" y="10" width="96" height="80" rx="14" fill="#1b1429" stroke="' + c2 + '" stroke-width="2.5"/>' +
          '<rect x="12" y="10" width="96" height="80" rx="14" fill="#1b1429" stroke="' + c1 + '" stroke-width="2.5"/>' +
          '<path d="M-74,-30 L-46,-62 M-52,-64 L-44,-56 M-76,-38 L-68,-30" stroke="' + c2 + '" stroke-width="5" stroke-linecap="round"/>' +
          '<polygon points="60,-68 78,-46 60,-24 42,-46" fill="url(#accent)"/>' +
          '<circle cx="-60" cy="52" r="20" fill="' + c1 + '" opacity="0.85"/>' +
          '<rect x="-66" y="24" width="12" height="10" rx="3" fill="' + c2 + '"/>' +
          '<polygon points="60,28 80,68 40,68" fill="none" stroke="' + c2 + '" stroke-width="4" stroke-linejoin="round"/>' +
          '</g>'
        );
      case 'badges':
        return (
          '<g transform="translate(320,194)">' +
          '<rect x="-132" y="-66" width="122" height="44" rx="22" fill="' + c1 + '" opacity="0.22" stroke="' + c1 + '" stroke-width="2.5"/>' +
          '<circle cx="-106" cy="-44" r="11" fill="' + c1 + '"/>' +
          '<rect x="-86" y="-50" width="58" height="12" rx="6" fill="#f8fafc" opacity="0.85"/>' +
          '<rect x="10" y="-66" width="122" height="44" rx="22" fill="' + c2 + '" opacity="0.22" stroke="' + c2 + '" stroke-width="2.5"/>' +
          '<polygon points="36,-56 44,-36 28,-36" fill="' + c2 + '"/>' +
          '<rect x="54" y="-50" width="60" height="12" rx="6" fill="#f8fafc" opacity="0.85"/>' +
          '<rect x="-92" y="4" width="184" height="54" rx="27" fill="url(#accent)" opacity="0.9"/>' +
          '<circle cx="-58" cy="31" r="14" fill="#ffffff" opacity="0.95"/>' +
          '<rect x="-32" y="23" width="96" height="14" rx="7" fill="#0f172a" opacity="0.55"/>' +
          '</g>'
        );
      case 'cards':
        return (
          '<g transform="translate(320,196)">' +
          '<rect x="-148" y="-68" width="92" height="132" rx="14" transform="rotate(-8 -102 -2)" fill="#181b2e" stroke="' + c1 + '" stroke-width="2.5"/>' +
          '<rect x="56" y="-68" width="92" height="132" rx="14" transform="rotate(8 102 -2)" fill="#181b2e" stroke="' + c2 + '" stroke-width="2.5"/>' +
          '<rect x="-54" y="-82" width="108" height="156" rx="16" fill="#12172a" stroke="url(#accent)" stroke-width="3.5"/>' +
          '<polygon points="0,-54 24,-22 0,10 -24,-22" fill="url(#accent)"/>' +
          '<rect x="-34" y="26" width="68" height="10" rx="5" fill="#f8fafc" opacity="0.85"/>' +
          '<rect x="-24" y="44" width="48" height="8" rx="4" fill="' + c2 + '" opacity="0.7"/>' +
          '</g>'
        );
      case 'pbr':
        return (
          '<g transform="translate(320,194)">' +
          '<circle cx="0" cy="-4" r="82" fill="url(#accent)" opacity="0.22"/>' +
          '<circle cx="0" cy="-4" r="66" fill="#1e2230" stroke="' + c1 + '" stroke-width="3"/>' +
          '<ellipse cx="-20" cy="-24" rx="26" ry="18" fill="#ffffff" opacity="0.16" transform="rotate(-24 -20 -24)"/>' +
          '<path d="M-64,-4 Q0,26 64,-4 M-54,-34 Q0,-10 54,-34 M-54,28 Q0,52 54,28" fill="none" stroke="' + c2 + '" stroke-width="2" opacity="0.65"/>' +
          '<rect x="-112" y="72" width="66" height="14" rx="7" fill="' + c1 + '" opacity="0.8"/>' +
          '<rect x="-33" y="72" width="66" height="14" rx="7" fill="' + c2 + '" opacity="0.8"/>' +
          '<rect x="46" y="72" width="66" height="14" rx="7" fill="#94a3b8" opacity="0.5"/>' +
          '</g>'
        );
      case 'hud':
        return (
          '<g transform="translate(320,194)">' +
          '<rect x="-142" y="-76" width="284" height="32" rx="16" fill="#111827" stroke="' + c1 + '" stroke-width="2.5"/>' +
          '<rect x="-132" y="-68" width="192" height="16" rx="8" fill="url(#accent)"/>' +
          '<rect x="-142" y="-22" width="132" height="94" rx="14" fill="#111827" stroke="' + c2 + '" stroke-width="2.5"/>' +
          '<rect x="-126" y="-4" width="100" height="12" rx="6" fill="' + c2 + '" opacity="0.75"/>' +
          '<rect x="-126" y="18" width="76" height="10" rx="5" fill="#94a3b8" opacity="0.5"/>' +
          '<rect x="-126" y="38" width="88" height="10" rx="5" fill="#94a3b8" opacity="0.35"/>' +
          '<rect x="10" y="-22" width="132" height="94" rx="14" fill="#111827" stroke="' + c1 + '" stroke-width="2.5"/>' +
          '<circle cx="76" cy="25" r="28" fill="none" stroke="' + c1 + '" stroke-width="6" stroke-dasharray="120 56"/>' +
          '<circle cx="76" cy="25" r="10" fill="' + c2 + '"/>' +
          '</g>'
        );
      case 'ores':
        return (
          '<g transform="translate(320,196)">' +
          '<polygon points="0,-90 84,-42 84,48 0,96 -84,48 -84,-42" fill="#171b2c" stroke="' + c1 + '" stroke-width="3"/>' +
          '<polyline points="-84,-42 0,6 84,-42" fill="none" stroke="' + c2 + '" stroke-width="2.5" opacity="0.8"/>' +
          '<line x1="0" y1="6" x2="0" y2="96" stroke="' + c2 + '" stroke-width="2.5" opacity="0.8"/>' +
          '<polygon points="-46,-16 -24,-28 -18,-6 -38,6" fill="' + c2 + '"/>' +
          '<polygon points="24,-4 52,-18 58,10 30,22" fill="' + c1 + '"/>' +
          '<polygon points="-28,34 -8,24 -4,48 -24,58" fill="' + c1 + '" opacity="0.9"/>' +
          '<polygon points="18,42 42,30 46,52 24,62" fill="' + c2 + '" opacity="0.85"/>' +
          '</g>'
        );
      case 'code':
        return (
          '<g transform="translate(320,196)">' +
          '<rect x="-148" y="-86" width="296" height="172" rx="16" fill="#0d1322" stroke="' + c1 + '" stroke-width="2.5"/>' +
          '<circle cx="-122" cy="-64" r="5" fill="#f87171"/>' +
          '<circle cx="-104" cy="-64" r="5" fill="#fbbf24"/>' +
          '<circle cx="-86" cy="-64" r="5" fill="#34d399"/>' +
          '<line x1="-148" y1="-46" x2="148" y2="-46" stroke="' + c1 + '" stroke-width="1" opacity="0.35"/>' +
          '<rect x="-124" y="-30" width="74" height="10" rx="5" fill="' + c1 + '"/>' +
          '<rect x="-38" y="-30" width="118" height="10" rx="5" fill="' + c2 + '" opacity="0.7"/>' +
          '<rect x="-104" y="-8" width="96" height="10" rx="5" fill="#e2e8f0" opacity="0.75"/>' +
          '<rect x="4" y="-8" width="84" height="10" rx="5" fill="' + c1 + '" opacity="0.65"/>' +
          '<rect x="-104" y="14" width="64" height="10" rx="5" fill="' + c2 + '"/>' +
          '<rect x="-28" y="14" width="132" height="10" rx="5" fill="#94a3b8" opacity="0.55"/>' +
          '<rect x="-124" y="36" width="112" height="10" rx="5" fill="' + c1 + '" opacity="0.8"/>' +
          '<rect x="-124" y="58" width="80" height="10" rx="5" fill="' + c2 + '" opacity="0.5"/>' +
          '</g>'
        );
      case 'chart':
        return (
          '<g transform="translate(320,196)">' +
          '<rect x="-144" y="-82" width="288" height="164" rx="16" fill="#0e1726" stroke="' + c1 + '" stroke-width="2.5"/>' +
          '<line x1="-116" y1="54" x2="116" y2="54" stroke="#475569" stroke-width="2"/>' +
          '<rect x="-98" y="8" width="24" height="46" rx="6" fill="' + c1 + '" opacity="0.45"/>' +
          '<rect x="-56" y="-14" width="24" height="68" rx="6" fill="' + c1 + '" opacity="0.65"/>' +
          '<rect x="-14" y="2" width="24" height="52" rx="6" fill="' + c2 + '" opacity="0.65"/>' +
          '<rect x="28" y="-36" width="24" height="90" rx="6" fill="' + c2 + '" opacity="0.85"/>' +
          '<rect x="70" y="-54" width="24" height="108" rx="6" fill="url(#accent)"/>' +
          '<polyline points="-86,-2 -44,-26 -2,-10 40,-46 82,-64" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<circle cx="82" cy="-64" r="6" fill="' + c2 + '" stroke="#ffffff" stroke-width="2"/>' +
          '</g>'
        );
      case 'webhook':
        return (
          '<g transform="translate(320,194)">' +
          '<line x1="-88" y1="-26" x2="0" y2="0" stroke="' + c1 + '" stroke-width="3"/>' +
          '<line x1="88" y1="-34" x2="0" y2="0" stroke="' + c2 + '" stroke-width="3"/>' +
          '<line x1="78" y1="52" x2="0" y2="0" stroke="' + c1 + '" stroke-width="3"/>' +
          '<line x1="-74" y1="54" x2="0" y2="0" stroke="' + c2 + '" stroke-width="3"/>' +
          '<circle cx="0" cy="0" r="34" fill="url(#accent)" stroke="#ffffff" stroke-width="2.5"/>' +
          '<circle cx="-88" cy="-26" r="22" fill="#111827" stroke="' + c1 + '" stroke-width="3"/>' +
          '<circle cx="88" cy="-34" r="22" fill="#111827" stroke="' + c2 + '" stroke-width="3"/>' +
          '<circle cx="78" cy="52" r="20" fill="#111827" stroke="' + c1 + '" stroke-width="3"/>' +
          '<circle cx="-74" cy="54" r="20" fill="#111827" stroke="' + c2 + '" stroke-width="3"/>' +
          '<circle cx="-88" cy="-26" r="7" fill="' + c1 + '"/>' +
          '<circle cx="88" cy="-34" r="7" fill="' + c2 + '"/>' +
          '<circle cx="78" cy="52" r="7" fill="' + c1 + '"/>' +
          '<circle cx="-74" cy="54" r="7" fill="' + c2 + '"/>' +
          '</g>'
        );
      case 'citadel':
        return (
          '<g transform="translate(320,200)">' +
          '<path d="M-92,76 L-92,-30 L-66,-30 L-66,-56 L-44,-56 L-44,-30 L-22,-30 L-22,-84 L0,-104 L22,-84 L22,-30 L44,-30 L44,-56 L66,-56 L66,-30 L92,-30 L92,76 Z" fill="#14182b" stroke="' + c1 + '" stroke-width="3" stroke-linejoin="round"/>' +
          '<path d="M-24,76 L-24,22 A24,24 0 0,1 24,22 L24,76 Z" fill="url(#accent)" opacity="0.88"/>' +
          '<rect x="-66" y="4" width="18" height="24" rx="4" fill="' + c2 + '" opacity="0.8"/>' +
          '<rect x="48" y="4" width="18" height="24" rx="4" fill="' + c2 + '" opacity="0.8"/>' +
          '<circle cx="0" cy="-58" r="10" fill="' + c2 + '"/>' +
          '</g>'
        );
      case 'audio':
        return (
          '<g transform="translate(320,196)">' +
          '<rect x="-126" y="-14" width="14" height="28" rx="7" fill="' + c1 + '" opacity="0.55"/>' +
          '<rect x="-98" y="-42" width="14" height="84" rx="7" fill="' + c1 + '" opacity="0.8"/>' +
          '<rect x="-70" y="-26" width="14" height="52" rx="7" fill="' + c2 + '" opacity="0.75"/>' +
          '<rect x="-42" y="-68" width="14" height="136" rx="7" fill="url(#accent)"/>' +
          '<rect x="-14" y="-46" width="14" height="92" rx="7" fill="' + c2 + '"/>' +
          '<rect x="14" y="-82" width="14" height="164" rx="7" fill="url(#accent)"/>' +
          '<rect x="42" y="-52" width="14" height="104" rx="7" fill="' + c1 + '"/>' +
          '<rect x="70" y="-28" width="14" height="56" rx="7" fill="' + c2 + '" opacity="0.8"/>' +
          '<rect x="98" y="-44" width="14" height="88" rx="7" fill="' + c1 + '" opacity="0.7"/>' +
          '<rect x="126" y="-16" width="14" height="32" rx="7" fill="' + c2 + '" opacity="0.5"/>' +
          '</g>'
        );
      case 'server':
        return (
          '<g transform="translate(320,196)">' +
          '<rect x="-132" y="-82" width="264" height="46" rx="12" fill="#111827" stroke="' + c1 + '" stroke-width="2.5"/>' +
          '<circle cx="-102" cy="-59" r="7" fill="#10b981"/>' +
          '<rect x="-82" y="-65" width="122" height="12" rx="6" fill="' + c1 + '" opacity="0.75"/>' +
          '<rect x="58" y="-65" width="54" height="12" rx="6" fill="' + c2 + '" opacity="0.55"/>' +
          '<rect x="-132" y="-22" width="264" height="46" rx="12" fill="#111827" stroke="' + c2 + '" stroke-width="2.5"/>' +
          '<circle cx="-102" cy="1" r="7" fill="' + c2 + '"/>' +
          '<rect x="-82" y="-5" width="142" height="12" rx="6" fill="url(#accent)" opacity="0.85"/>' +
          '<rect x="-132" y="38" width="264" height="46" rx="12" fill="#111827" stroke="' + c1 + '" stroke-width="2.5"/>' +
          '<circle cx="-102" cy="61" r="7" fill="#f59e0b"/>' +
          '<rect x="-82" y="55" width="96" height="12" rx="6" fill="#94a3b8" opacity="0.6"/>' +
          '<rect x="30" y="55" width="82" height="12" rx="6" fill="' + c1 + '" opacity="0.7"/>' +
          '</g>'
        );
      case 'plugin':
        return (
          '<g transform="translate(320,196)">' +
          '<rect x="-84" y="-76" width="168" height="152" rx="22" fill="#101827" stroke="' + c1 + '" stroke-width="3"/>' +
          '<circle cx="0" cy="-76" r="22" fill="#101827" stroke="' + c2 + '" stroke-width="3"/>' +
          '<circle cx="84" cy="0" r="22" fill="#101827" stroke="' + c2 + '" stroke-width="3"/>' +
          '<rect x="-52" y="-36" width="104" height="72" rx="14" fill="url(#accent)" opacity="0.28"/>' +
          '<path d="M-24,0 L-6,18 L28,-18" fill="none" stroke="' + c2 + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' +
          '</g>'
        );
      case 'minigame':
        return (
          '<g transform="translate(320,196)">' +
          '<rect x="-136" y="-62" width="272" height="124" rx="52" fill="#15152b" stroke="' + c1 + '" stroke-width="3"/>' +
          '<path d="M-76,-22 L-76,22 M-98,0 L-54,0" stroke="' + c2 + '" stroke-width="10" stroke-linecap="round"/>' +
          '<circle cx="56" cy="-16" r="12" fill="' + c1 + '"/>' +
          '<circle cx="86" cy="4" r="12" fill="' + c2 + '"/>' +
          '<circle cx="56" cy="24" r="12" fill="url(#accent)"/>' +
          '<circle cx="26" cy="4" r="12" fill="#94a3b8" opacity="0.75"/>' +
          '<rect x="-16" y="-8" width="26" height="10" rx="5" fill="#e2e8f0" opacity="0.5"/>' +
          '</g>'
        );
      case 'resourcepack':
        return (
          '<g transform="translate(320,196)">' +
          '<polygon points="0,-96 92,-46 92,50 0,98 -92,50 -92,-46" fill="#16142b" stroke="' + c1 + '" stroke-width="3"/>' +
          '<polygon points="0,-96 92,-46 0,2 -92,-46" fill="url(#accent)" opacity="0.32"/>' +
          '<polyline points="-92,-46 0,2 92,-46" fill="none" stroke="' + c2 + '" stroke-width="3"/>' +
          '<line x1="0" y1="2" x2="0" y2="98" stroke="' + c2 + '" stroke-width="3"/>' +
          '<rect x="-56" y="18" width="28" height="28" rx="5" fill="' + c1 + '" opacity="0.75"/>' +
          '<rect x="28" y="18" width="28" height="28" rx="5" fill="' + c2 + '" opacity="0.85"/>' +
          '</g>'
        );
      case 'bot':
        return (
          '<g transform="translate(320,200)">' +
          '<line x1="0" y1="-98" x2="0" y2="-66" stroke="' + c2 + '" stroke-width="4" stroke-linecap="round"/>' +
          '<circle cx="0" cy="-104" r="10" fill="' + c2 + '"/>' +
          '<rect x="-106" y="-66" width="212" height="136" rx="28" fill="#101829" stroke="' + c1 + '" stroke-width="3"/>' +
          '<rect x="-78" y="-34" width="156" height="58" rx="18" fill="#0b1220" stroke="' + c2 + '" stroke-width="2"/>' +
          '<circle cx="-34" cy="-5" r="14" fill="' + c2 + '"/>' +
          '<circle cx="34" cy="-5" r="14" fill="' + c1 + '"/>' +
          '<rect x="-42" y="40" width="84" height="12" rx="6" fill="url(#accent)"/>' +
          '</g>'
        );
      case 'mechanic':
        return (
          '<g transform="translate(320,196)">' +
          '<circle cx="0" cy="0" r="82" fill="none" stroke="' + c1 + '" stroke-width="3" stroke-dasharray="14 8" opacity="0.8"/>' +
          '<path d="M-56,56 L56,-56 M36,-56 L56,-56 L56,-36" fill="none" stroke="' + c2 + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="M56,56 L-56,-56 M-36,-56 L-56,-56 L-56,-36" fill="none" stroke="' + c1 + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<circle cx="0" cy="0" r="18" fill="url(#accent)" stroke="#ffffff" stroke-width="2.5"/>' +
          '</g>'
        );
      case 'mod':
        return (
          '<g transform="translate(320,196)">' +
          '<rect x="-98" y="-74" width="86" height="68" rx="12" fill="#131c2e" stroke="' + c1 + '" stroke-width="3"/>' +
          '<rect x="12" y="-74" width="86" height="68" rx="12" fill="#131c2e" stroke="' + c2 + '" stroke-width="3"/>' +
          '<rect x="-43" y="10" width="86" height="68" rx="12" fill="url(#accent)" opacity="0.85" stroke="#ffffff" stroke-width="2"/>' +
          '<line x1="-12" y1="-40" x2="12" y2="-40" stroke="' + c2 + '" stroke-width="4"/>' +
          '<line x1="-55" y1="-6" x2="-22" y2="10" stroke="' + c1 + '" stroke-width="3"/>' +
          '<line x1="55" y1="-6" x2="22" y2="10" stroke="' + c2 + '" stroke-width="3"/>' +
          '</g>'
        );
      case 'prompt':
        return (
          '<g transform="translate(320,196)">' +
          '<rect x="-136" y="-82" width="272" height="164" rx="18" fill="#131126" stroke="' + c1 + '" stroke-width="2.5"/>' +
          '<path d="M-76,-48 L-68,-26 L-46,-18 L-68,-10 L-76,12 L-84,-10 L-106,-18 L-84,-26 Z" fill="url(#accent)"/>' +
          '<rect x="-24" y="-42" width="132" height="12" rx="6" fill="' + c2 + '" opacity="0.9"/>' +
          '<rect x="-24" y="-16" width="108" height="10" rx="5" fill="#e2e8f0" opacity="0.7"/>' +
          '<rect x="-24" y="8" width="120" height="10" rx="5" fill="' + c1 + '" opacity="0.75"/>' +
          '<rect x="-102" y="38" width="204" height="18" rx="9" fill="' + c2 + '" opacity="0.25" stroke="' + c2 + '" stroke-width="1.5"/>' +
          '</g>'
        );
      case 'web':
        return (
          '<g transform="translate(320,196)">' +
          '<rect x="-148" y="-84" width="296" height="168" rx="16" fill="#0d1526" stroke="' + c1 + '" stroke-width="2.5"/>' +
          '<rect x="-148" y="-84" width="296" height="32" rx="16" fill="#172038"/>' +
          '<circle cx="-122" cy="-68" r="5" fill="#f87171"/>' +
          '<circle cx="-104" cy="-68" r="5" fill="#fbbf24"/>' +
          '<circle cx="-86" cy="-68" r="5" fill="#34d399"/>' +
          '<rect x="-122" y="-32" width="112" height="92" rx="10" fill="url(#accent)" opacity="0.28" stroke="' + c2 + '" stroke-width="2"/>' +
          '<rect x="8" y="-32" width="114" height="40" rx="10" fill="#172038" stroke="' + c1 + '" stroke-width="2"/>' +
          '<rect x="8" y="20" width="114" height="40" rx="10" fill="#172038" stroke="' + c2 + '" stroke-width="2"/>' +
          '</g>'
        );
      case 'file':
        return (
          '<g transform="translate(320,196)">' +
          '<path d="M-76,-92 L28,-92 L76,-44 L76,92 L-76,92 Z" fill="#14192a" stroke="' + c1 + '" stroke-width="3" stroke-linejoin="round"/>' +
          '<path d="M28,-92 L28,-44 L76,-44" fill="none" stroke="' + c2 + '" stroke-width="3" stroke-linejoin="round"/>' +
          '<circle cx="-18" cy="-8" r="24" fill="url(#accent)" opacity="0.85"/>' +
          '<polygon points="-54,58 -8,14 26,44 48,26 62,58" fill="' + c2 + '" opacity="0.7"/>' +
          '</g>'
        );
      case 'portal':
      default:
        return (
          '<g transform="translate(320,196)">' +
          '<circle cx="0" cy="0" r="88" fill="none" stroke="' + c1 + '" stroke-width="3" stroke-dasharray="16 10" opacity="0.7"/>' +
          '<circle cx="0" cy="0" r="66" fill="none" stroke="' + c2 + '" stroke-width="4" stroke-dasharray="26 12" opacity="0.9"/>' +
          '<circle cx="0" cy="0" r="44" fill="url(#accent)" opacity="0.35" stroke="' + c1 + '" stroke-width="2.5"/>' +
          '<circle cx="0" cy="0" r="22" fill="url(#accent)"/>' +
          '<circle cx="0" cy="0" r="8" fill="#ffffff"/>' +
          '</g>'
        );
    }
  }

  function makePreviewSvg(opts) {
    var cfg = opts || {};
    var c1 = cfg.c1 || '#7b68ee';
    var c2 = cfg.c2 || '#38bdf8';
    var bg1 = cfg.bg1 || '#101324';
    var bg2 = cfg.bg2 || '#1a1634';
    var motif = cfg.motif || 'portal';
    var tag = escapeXml(cfg.tag || 'LACONIO STUDIO');
    var sub = escapeXml(cfg.sub || 'ASSET');

    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400">' +
      '<defs>' +
      '<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="' + bg1 + '"/>' +
      '<stop offset="100%" stop-color="' + bg2 + '"/>' +
      '</linearGradient>' +
      '<linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="' + c1 + '"/>' +
      '<stop offset="100%" stop-color="' + c2 + '"/>' +
      '</linearGradient>' +
      '<radialGradient id="glow" cx="50%" cy="48%" r="48%">' +
      '<stop offset="0%" stop-color="' + c1 + '" stop-opacity="0.32"/>' +
      '<stop offset="100%" stop-color="' + bg1 + '" stop-opacity="0"/>' +
      '</radialGradient>' +
      '<pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">' +
      '<path d="M 32 0 L 0 0 0 32" fill="none" stroke="#ffffff" stroke-opacity="0.045" stroke-width="1"/>' +
      '</pattern>' +
      '</defs>' +
      '<rect width="640" height="400" fill="url(#bg)"/>' +
      '<rect width="640" height="400" fill="url(#grid)"/>' +
      '<rect width="640" height="400" fill="url(#glow)"/>' +
      renderMotifSvg(motif, c1, c2) +
      '<rect x="24" y="24" width="204" height="30" rx="15" fill="#0b0f1e" fill-opacity="0.74" stroke="' + c1 + '" stroke-opacity="0.5"/>' +
      '<circle cx="42" cy="39" r="5" fill="' + c2 + '"/>' +
      '<text x="56" y="44" fill="#e2e8f0" font-family="Segoe UI, Inter, sans-serif" font-size="12" font-weight="600" letter-spacing="0.6">' + tag + '</text>' +
      '<text x="614" y="376" text-anchor="end" fill="#cbd5e1" fill-opacity="0.68" font-family="Consolas, monospace" font-size="12">' + sub + '</text>' +
      '</svg>';

    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  /* ------------------------------------------------------------------------
     Seed Data (Workshop Warehouse + Tools + AI Prompts + Labs Spaces & Items)
     ------------------------------------------------------------------------ */
  function createDefaultAssets() {
    return [
      /* === 3D MODELS (3) === */
      {
        id: 'ast-obsidian-totem',
        title: 'Обсидиановый тотем Цитадели',
        type: 'model',
        channel: 'minecraft',
        author: 'Kael · 3D Team',
        version: '1.4.2',
        tags: ['Paxmain', 'Цитадель', 'BBModel', 'CustomModelData'],
        format: '.bbmodel / .json',
        style: 'Тёмное фэнтези',
        status: 'ready',
        hasSource: true,
        pinned: true,
        previewUrl: makePreviewSvg({
          motif: 'totem',
          c1: '#8b5cf6',
          c2: '#38bdf8',
          bg1: '#0e1021',
          bg2: '#1f1538',
          tag: '3D · MINECRAFT',
          sub: 'CMD #4201 · 312 tris'
        }),
        description:
          'Центральный обелиск для арены ивента «Осада Цитадели» на Paxmain. Оптимизированная геометрия (312 треугольников), 3 LOD-варианта и анимированное свечение рун.',
        codeSnippet:
          '{\n' +
          '  "parent": "item/generated",\n' +
          '  "textures": { "layer0": "laconio:item/obsidian_totem" },\n' +
          '  "overrides": [\n' +
          '    { "predicate": { "custom_model_data": 4201 }, "model": "laconio:citadel/obsidian_totem" },\n' +
          '    { "predicate": { "custom_model_data": 4202 }, "model": "laconio:citadel/obsidian_totem_charged" }\n' +
          '  ]\n' +
          '}',
        externalUrl: 'https://web.blockbench.net/',
        saved: true,
        onDisk: true,
        collection: 'Paxmain Релиз',
        updatedAt: '2026-12-20',
        featured: true,
        badge: 'BBModel'
      },
      {
        id: 'ast-tavern-npc',
        title: 'НПС-торговец Таверны «Искра»',
        type: 'model',
        channel: 'blender',
        author: 'Kael · 3D Team',
        version: '1.2.0',
        tags: ['Paxmain', 'NPC', 'Риг', 'Анимация'],
        format: '.blend / .gltf',
        style: 'Стилизованный',
        status: 'ready',
        hasSource: true,
        pinned: false,
        previewUrl: makePreviewSvg({
          motif: 'npc',
          c1: '#f5792a',
          c2: '#fbbf24',
          bg1: '#18111c',
          bg2: '#2a1a16',
          tag: '3D · BLENDER',
          sub: 'GLTF 2.0 · 4 anims'
        }),
        description:
          'Модель трактирщика для стартового хаба Paxmain с настроенным скелетом и 4 циклами анимаций: ожидание, приветствие, обмен и подача зелья.',
        codeSnippet:
          'npc_tavern_keeper:\n' +
          '  model: "laconio:npc/tavern_keeper.gltf"\n' +
          '  animations:\n' +
          '    idle: "anim_idle_loop"\n' +
          '    interact: "anim_wave_trade"\n' +
          '  hitbox: { width: 0.7, height: 1.95 }',
        externalUrl: '',
        saved: false,
        onDisk: true,
        collection: 'Paxmain Релиз',
        updatedAt: '2026-12-18',
        featured: false,
        badge: 'GLTF'
      },
      {
        id: 'ast-cyber-terminal',
        title: 'Модульный кибер-терминал Хаба',
        type: 'model',
        channel: 'unity',
        author: 'Denis · Environment',
        version: '2.0.1',
        tags: ['Mini-Games', 'Лобби', 'Киберпанк', 'FBX'],
        format: '.fbx / .gltf',
        style: 'Киберпанк',
        status: 'wip',
        hasSource: false,
        pinned: false,
        previewUrl: makePreviewSvg({
          motif: 'terminal',
          c1: '#38bdf8',
          c2: '#818cf8',
          bg1: '#0b1325',
          bg2: '#15203b',
          tag: '3D · UNITY',
          sub: 'FBX · Emissive Map'
        }),
        description:
          'Интерактивная стойка выбора мини-игр и таблицы лидеров. Содержит сменные экранные модули, эмиссивную маску и чистую UV-развёртку.',
        codeSnippet: '',
        externalUrl: '',
        saved: false,
        onDisk: false,
        collection: 'Mini-Games',
        updatedAt: '2026-12-14',
        featured: false,
        badge: 'FBX'
      },

      /* === SPRITES / UI (3) === */
      {
        id: 'ast-rpg-icons-32',
        title: 'Пак иконок инвентаря RPG 32×32',
        type: 'sprite',
        channel: 'figma',
        author: 'Алина Белова · UI/UX',
        version: '3.1.0',
        tags: ['RPG', 'Иконки', 'GUI', 'Paxmain'],
        format: '.png / .svg',
        style: 'Пиксель-арт',
        status: 'ready',
        hasSource: true,
        pinned: true,
        previewUrl: makePreviewSvg({
          motif: 'sprites',
          c1: '#ec4899',
          c2: '#a855f7',
          bg1: '#170f26',
          bg2: '#281335',
          tag: 'SPRITES · FIGMA',
          sub: '64 icons · 32x32'
        }),
        description:
          'Набор из 64 ручных иконок для меню крафтов, инвентаря и аукциона: руны, свитки телепорта, эликсиры, ключи подземелий и клановые гербы.',
        codeSnippet:
          '{\n' +
          '  "providers": [\n' +
          '    { "type": "bitmap", "file": "laconio:gui/rpg_icons_32.png", "ascent": 8, "height": 16, "chars": ["\\uE101\\uE102\\uE103\\uE104"] }\n' +
          '  ]\n' +
          '}',
        externalUrl: 'https://www.figma.com/',
        saved: true,
        onDisk: true,
        collection: 'UI Kit Laconio',
        updatedAt: '2026-12-19',
        featured: true,
        badge: '64 иконки'
      },
      {
        id: 'ast-role-badges',
        title: 'Эмодзи-реакции и бейджи ролей',
        type: 'sprite',
        channel: 'figma',
        author: 'Алина Белова · UI/UX',
        version: '1.8.0',
        tags: ['Чат', 'Роли', 'Anarchy', 'Глифы'],
        format: '.svg / .png',
        style: 'Неон / UI',
        status: 'ready',
        hasSource: false,
        pinned: false,
        previewUrl: makePreviewSvg({
          motif: 'badges',
          c1: '#a259ff',
          c2: '#22d3ee',
          bg1: '#121226',
          bg2: '#1f163b',
          tag: 'SPRITES · UI KIT',
          sub: '28 badges · SVG/PNG'
        }),
        description:
          'Префиксы ролей для таба, чата и CRM: Владелец, Партнёр, Кодер, Модератор, Дизайнер, Легенда Anarchy + 16 кастомных эмодзи-реакций.',
        codeSnippet: '',
        externalUrl: 'https://www.figma.com/',
        saved: false,
        onDisk: false,
        collection: 'UI Kit Laconio',
        updatedAt: '2026-12-16',
        featured: false,
        badge: 'UI Kit'
      },
      {
        id: 'ast-minigame-cards',
        title: 'Карточки режимов Mini-Games',
        type: 'sprite',
        channel: 'web',
        author: 'Алина Белова · UI/UX',
        version: '1.1.0',
        tags: ['Mini-Games', 'Баннеры', 'Веб', 'Обложки'],
        format: '.svg / .webp',
        style: 'Стилизованный',
        status: 'ready',
        hasSource: false,
        pinned: false,
        previewUrl: makePreviewSvg({
          motif: 'cards',
          c1: '#f43f5e',
          c2: '#fb923c',
          bg1: '#1b111e',
          bg2: '#2d1624',
          tag: 'SPRITES · WEB',
          sub: '6 mode covers · WebP'
        }),
        description:
          'Готовые обложки для селектора режимов на сайте и в меню хаба: Небесный Блиц, SkyDuel, Арена Эфира, Царь горы и Спидран-паркур.',
        codeSnippet: '',
        externalUrl: '',
        saved: false,
        onDisk: false,
        collection: 'Mini-Games',
        updatedAt: '2026-12-12',
        featured: false,
        badge: 'WebP'
      },

      /* === TEXTURES (3) === */
      {
        id: 'ast-ancient-stone-pbr',
        title: 'Тайлсет древнего камня PBR',
        type: 'texture',
        channel: 'blender',
        author: 'Denis · Environment',
        version: '2.2.0',
        tags: ['PBR', '2K', 'Подземелья', 'Paxmain'],
        format: '.png (2K PBR)',
        style: 'PBR Реализм',
        status: 'ready',
        hasSource: true,
        pinned: false,
        previewUrl: makePreviewSvg({
          motif: 'pbr',
          c1: '#f59e0b',
          c2: '#d97706',
          bg1: '#171412',
          bg2: '#292018',
          tag: 'TEXTURES · 2K PBR',
          sub: 'Albedo / Normal / Rough'
        }),
        description:
          'Бесшовный набор PBR-текстур замшелого обсидианового и древнего камня: Albedo, Normal, Roughness, Height и AO. Подходит для рендеров и 3D-превью.',
        codeSnippet: '',
        externalUrl: '',
        saved: false,
        onDisk: true,
        collection: 'Paxmain Релиз',
        updatedAt: '2026-12-17',
        featured: false,
        badge: '2K PBR'
      },
      {
        id: 'ast-hud-frames',
        title: 'UI-фреймы и градиенты HUD',
        type: 'texture',
        channel: 'figma',
        author: 'Алина Белова · UI/UX',
        version: '1.5.0',
        tags: ['HUD', 'Боссбар', 'Тёмная тема', 'Ресурс-пак'],
        format: '.png / .json',
        style: 'Неон / UI',
        status: 'ready',
        hasSource: true,
        pinned: false,
        previewUrl: makePreviewSvg({
          motif: 'hud',
          c1: '#6366f1',
          c2: '#06b6d4',
          bg1: '#0e1326',
          bg2: '#14223a',
          tag: 'TEXTURES · HUD',
          sub: '9-slice · PNG + JSON'
        }),
        description:
          'Комплект текстур для кастомного HUD игрока: шкалы маны и выносливости, боссбар Осады Цитадели, рамки диалогов и всплывающие тосты.',
        codeSnippet:
          '{\n' +
          '  "hud_bossbar": {\n' +
          '    "frame": "laconio:hud/bossbar_frame.png",\n' +
          '    "fill": "laconio:hud/bossbar_fill_aether.png",\n' +
          '    "offsetY": -12\n' +
          '  }\n' +
          '}',
        externalUrl: 'https://www.figma.com/',
        saved: false,
        onDisk: false,
        collection: 'UI Kit Laconio',
        updatedAt: '2026-12-15',
        featured: false,
        badge: 'HUD'
      },
      {
        id: 'ast-anarchy-ores',
        title: 'Текстуры руд и артефактов Anarchy',
        type: 'texture',
        channel: 'minecraft',
        author: 'Kael · 3D Team',
        version: '1.3.1',
        tags: ['Anarchy', '16x16', 'Анимация', 'mcmeta'],
        format: '.png / .mcmeta',
        style: 'Пиксель-арт',
        status: 'ready',
        hasSource: true,
        pinned: false,
        previewUrl: makePreviewSvg({
          motif: 'ores',
          c1: '#10b981',
          c2: '#34d399',
          bg1: '#0c1c1a',
          bg2: '#132e29',
          tag: 'TEXTURES · 16X16',
          sub: 'Animated .mcmeta'
        }),
        description:
          'Анимированные текстуры эфирной руды, кровавого аметиста и осколков рейда для сервера Anarchy с готовыми `.mcmeta` кадрами.',
        codeSnippet:
          '{\n' +
          '  "animation": {\n' +
          '    "interpolate": true,\n' +
          '    "frametime": 4,\n' +
          '    "frames": [0, 1, 2, 3, 2, 1]\n' +
          '  }\n' +
          '}',
        externalUrl: '',
        saved: false,
        onDisk: false,
        collection: 'Anarchy PvP',
        updatedAt: '2026-12-11',
        featured: false,
        badge: '16×16'
      },

      /* === CONFIGS & CODE (4 existing remapped cleanly) === */
      {
        id: 'ast-craft-recipe-yml',
        title: 'Шаблон крафта-рецепта YAML',
        type: 'config',
        channel: 'vscode',
        author: 'Иван Морозов · Core',
        version: '2.4.0',
        tags: ['YAML', 'Крафты', 'Paxmain', 'ItemsAdder'],
        format: '.yml',
        style: 'Технический',
        status: 'ready',
        hasSource: true,
        pinned: true,
        previewUrl: makePreviewSvg({
          motif: 'code',
          c1: '#14b8a6',
          c2: '#38bdf8',
          bg1: '#0c1622',
          bg2: '#12272c',
          tag: 'CONFIG · YAML',
          sub: 'recipes/citadel_blade.yml'
        }),
        description:
          'Эталонный конфиг кастомного рецепта для Paxmain: матрица 3×3, атрибуты урона, лор с градиентом, кулдаун и проверка прав доступа.',
        codeSnippet:
          'info:\n' +
          '  namespace: laconio_paxmain\n' +
          'items:\n' +
          '  citadel_obsidian_blade:\n' +
          '    display_name: "&5Обсидиановый Клинок Цитадели"\n' +
          '    permission: laconio.craft.citadel_blade\n' +
          '    resource:\n' +
          '      material: NETHERITE_SWORD\n' +
          '      model_id: 4210\n' +
          '    attribute_modifiers:\n' +
          '      mainhand:\n' +
          '        attackDamage: 11.5\n' +
          '        attackSpeed: -2.3\n' +
          'recipes:\n' +
          '  crafting_table:\n' +
          '    citadel_blade_recipe:\n' +
          '      pattern:\n' +
          '        - " E "\n' +
          '        - " O "\n' +
          '        - " R "\n' +
          '      ingredients:\n' +
          '        E: laconio_paxmain:aether_core\n' +
          '        O: CRYING_OBSIDIAN\n' +
          '        R: BLAZE_ROD\n' +
          '      result:\n' +
          '        item: laconio_paxmain:citadel_obsidian_blade\n' +
          '        amount: 1',
        externalUrl: 'https://github.com/TheCrazyFun/crm-laconio',
        saved: true,
        onDisk: true,
        collection: 'DevOps & Код',
        updatedAt: '2026-12-21',
        featured: true,
        badge: 'YAML'
      },
      {
        id: 'ast-economy-balancer-js',
        title: 'Скрипт балансировки экономики',
        type: 'code',
        channel: 'antigravity',
        author: 'Сергей Крылов · Dev',
        version: '1.6.0',
        tags: ['JavaScript', 'Экономика', 'Anarchy', 'Формулы'],
        format: '.js',
        style: 'Технический',
        status: 'ready',
        hasSource: true,
        pinned: false,
        previewUrl: makePreviewSvg({
          motif: 'chart',
          c1: '#7b68ee',
          c2: '#10b981',
          bg1: '#0e1425',
          bg2: '#162433',
          tag: 'CODE · JS',
          sub: 'economy-balancer.js'
        }),
        description:
          'Утилита динамического ценообразования и расчёта анти-инфляционного налога аукциона для Anarchy и Paxmain с ограничением резких скачков.',
        codeSnippet:
          'export function computeMarketPrice({ basePrice, stock, targetStock, taxRate = 0.06 }) {\n' +
          '  const ratio = Math.max(0.25, Math.min(3.5, targetStock / Math.max(1, stock)));\n' +
          '  const elasticity = Math.pow(ratio, 0.42);\n' +
          '  const buyPrice = Math.round(basePrice * elasticity);\n' +
          '  const sellPrice = Math.round(buyPrice * (1 - taxRate));\n' +
          '  return {\n' +
          '    buyPrice,\n' +
          '    sellPrice,\n' +
          '    spreadPct: Number(((1 - sellPrice / buyPrice) * 100).toFixed(1)),\n' +
          '    inflationRisk: ratio > 2.2 ? "high" : ratio > 1.4 ? "medium" : "low"\n' +
          '  };\n' +
          '}',
        externalUrl: 'https://github.com/TheCrazyFun/crm-laconio',
        saved: false,
        onDisk: true,
        collection: 'DevOps & Код',
        updatedAt: '2026-12-19',
        featured: false,
        badge: 'JS'
      },
      {
        id: 'ast-webhook-notifier-json',
        title: 'Вебхук-уведомление Discord / Telegram',
        type: 'config',
        channel: 'web',
        author: 'Сергей Крылов · Dev',
        version: '1.2.4',
        tags: ['JSON', 'Webhook', 'Алерты', 'Мониторинг'],
        format: '.json',
        style: 'Технический',
        status: 'ready',
        hasSource: true,
        pinned: false,
        previewUrl: makePreviewSvg({
          motif: 'webhook',
          c1: '#0ea5e9',
          c2: '#a855f7',
          bg1: '#0d1526',
          bg2: '#1c1736',
          tag: 'CONFIG · JSON',
          sub: 'alerts/webhook-embed.json'
        }),
        description:
          'Готовый JSON-шаблон вебхука для оповещения команды о старте ивента Цитадели, рестарте ноды или падении TPS ниже 18.0.',
        codeSnippet:
          '{\n' +
          '  "username": "Laconio Watchdog",\n' +
          '  "embeds": [\n' +
          '    {\n' +
          '      "title": "Старт ивента: Осада Цитадели",\n' +
          '      "color": 8087790,\n' +
          '      "fields": [\n' +
          '        { "name": "Сервер", "value": "Paxmain-01", "inline": true },\n' +
          '        { "name": "Онлайн", "value": "148 / 200", "inline": true },\n' +
          '        { "name": "TPS", "value": "19.94", "inline": true }\n' +
          '      ],\n' +
          '      "footer": { "text": "Hub Laconio Studio" }\n' +
          '    }\n' +
          '  ]\n' +
          '}',
        externalUrl: '',
        saved: false,
        onDisk: false,
        collection: 'DevOps & Код',
        updatedAt: '2026-12-16',
        featured: false,
        badge: 'JSON'
      },
      {
        id: 'ast-citadel-event-yml',
        title: 'Конфиг ивента «Осада Цитадели»',
        type: 'config',
        channel: 'minecraft',
        author: 'Иван Морозов · Core',
        version: '1.9.0',
        tags: ['Ивент', 'Босс', 'YAML', 'Paxmain'],
        format: '.yml',
        style: 'Технический',
        status: 'ready',
        hasSource: true,
        pinned: false,
        previewUrl: makePreviewSvg({
          motif: 'citadel',
          c1: '#f43f5e',
          c2: '#8b5cf6',
          bg1: '#191021',
          bg2: '#271430',
          tag: 'CONFIG · EVENT',
          sub: 'events/citadel_siege.yml'
        }),
        description:
          'Конфигурация трёхфазного мирового ивента с расписанием волн, активацией обсидианового тотема и распределением награды по урону.',
        codeSnippet:
          'event:\n' +
          '  id: citadel_siege\n' +
          '  schedule: "0 19 * * 5,6,0"\n' +
          '  min_players: 20\n' +
          '  arena_world: paxmain_citadel\n' +
          '  phases:\n' +
          '    - id: outer_gates\n' +
          '      duration_sec: 300\n' +
          '      wave_interval_sec: 45\n' +
          '      boss_spawn: false\n' +
          '    - id: obsidian_warden\n' +
          '      duration_sec: 480\n' +
          '      boss_id: laconio_warden_mk2\n' +
          '      totem_buff_radius: 18\n' +
          '  rewards:\n' +
          '    top_damage_1: { coins: 4500, item: "aether_core:2" }\n' +
          '    participation: { coins: 650, xp: 1200 }',
        externalUrl: '',
        saved: false,
        onDisk: false,
        collection: 'Paxmain Релиз',
        updatedAt: '2026-12-15',
        featured: false,
        badge: 'Event YAML'
      },

      /* === AUDIO / VFX (2) === */
      {
        id: 'ast-tavern-ambient',
        title: 'Амбиент Таверны и треск камина',
        type: 'audio',
        channel: 'unity',
        author: 'Arsen · Sound',
        version: '1.1.0',
        tags: ['Аудио', 'OGG', 'Таверна', 'Paxmain'],
        format: '.ogg / .json',
        style: 'Тёмное фэнтези',
        status: 'ready',
        hasSource: true,
        pinned: false,
        previewUrl: makePreviewSvg({
          motif: 'audio',
          c1: '#fb923c',
          c2: '#f43f5e',
          bg1: '#1a1219',
          bg2: '#2d1822',
          tag: 'AUDIO · OGG',
          sub: '90s loop · 48kHz'
        }),
        description:
          'Бесшовный 90-секундный стерео-луп для зоны Таверны: приглушённая лютня, треск дров и мягкий гул зала. В комплекте декларация `sounds.json`.',
        codeSnippet:
          '{\n' +
          '  "laconio.ambient.tavern": {\n' +
          '    "category": "ambient",\n' +
          '    "sounds": [\n' +
          '      { "name": "laconio:ambient/tavern_fireplace_loop", "stream": true, "volume": 0.65 }\n' +
          '    ]\n' +
          '  }\n' +
          '}',
        externalUrl: '',
        saved: false,
        onDisk: true,
        collection: 'Paxmain Релиз',
        updatedAt: '2026-12-13',
        featured: false,
        badge: 'OGG'
      },
      {
        id: 'ast-aether-portal-vfx',
        title: 'Шейдер портала Эфира (GLSL)',
        type: 'audio',
        channel: 'web',
        author: 'Arsen · Sound',
        version: '1.0.5',
        tags: ['VFX', 'GLSL', 'Шейдер', 'Mini-Games'],
        format: '.fsh / .json',
        style: 'Неон / Эфир',
        status: 'ready',
        hasSource: true,
        pinned: false,
        previewUrl: makePreviewSvg({
          motif: 'portal',
          c1: '#22d3ee',
          c2: '#8b5cf6',
          bg1: '#0a1426',
          bg2: '#1a1238',
          tag: 'VFX · GLSL',
          sub: 'aether_portal.fsh'
        }),
        description:
          'Фрагментный GLSL-шейдер вихревого свечения для порталов в хабе и переходов между аренами. Работает в Core Shaders и WebGL-превью.',
        codeSnippet:
          'uniform float uTime;\n' +
          'varying vec2 vUv;\n' +
          'void main() {\n' +
          '  vec2 p = vUv * 2.0 - 1.0;\n' +
          '  float r = length(p);\n' +
          '  float angle = atan(p.y, p.x) + uTime * 1.4 - r * 4.2;\n' +
          '  float ring = smoothstep(0.88, 0.15, r) * (0.6 + 0.4 * sin(angle * 5.0));\n' +
          '  vec3 col = mix(vec3(0.48, 0.41, 0.93), vec3(0.13, 0.83, 0.93), ring);\n' +
          '  gl_FragColor = vec4(col * (1.2 - r * 0.6), ring);\n' +
          '}',
        externalUrl: '',
        saved: false,
        onDisk: false,
        collection: 'Mini-Games',
        updatedAt: '2026-12-10',
        featured: false,
        badge: 'GLSL'
      },

      /* === NEW WAREHOUSE CATEGORIES (7 -> total 22) === */
      {
        id: 'ast-paxmain-rp-bundle',
        title: 'Собранный ресурс-пак Paxmain Core (1.21.4)',
        type: 'resourcepack',
        channel: 'minecraft',
        author: 'Алина Белова · UI/UX',
        version: '3.4.0',
        tags: ['Ресурс-пак', 'Paxmain', '1.21.4', 'HUD', 'SHA-1'],
        format: '.zip / pack.mcmeta',
        style: 'Тёмное фэнтези',
        status: 'ready',
        hasSource: true,
        pinned: true,
        previewUrl: makePreviewSvg({
          motif: 'resourcepack',
          c1: '#a855f7',
          c2: '#38bdf8',
          bg1: '#121028',
          bg2: '#21153b',
          tag: 'RESOURCEPACK · 1.21.4',
          sub: 'pack_format 46 · 14.2 MB'
        }),
        description:
          'Базовый продакшен ресурс-пак Paxmain: шрифтовые глифы GUI, иконки ролей, 3D-модели Цитадели, кастомный боссбар и амбиент. Готов к подключению в server.properties.',
        codeSnippet:
          '# server.properties\n' +
          'resource-pack=https://cdn.laconio.gg/packs/paxmain-core-3.4.0.zip\n' +
          'resource-pack-sha1=9f42b7c1e8034d11a6c2f5b48e190c3d72a4180b\n' +
          'require-resource-pack=true',
        externalUrl: 'https://github.com/TheCrazyFun/crm-laconio',
        saved: true,
        onDisk: true,
        collection: 'Paxmain Релиз',
        updatedAt: '2026-12-21',
        featured: true,
        badge: 'Pack 46'
      },
      {
        id: 'ast-laconio-quests-plugin',
        title: 'Плагин LaconioQuests Core (Paper 1.21.4)',
        type: 'plugin',
        channel: 'vscode',
        author: 'Иван Морозов · Core',
        version: '2.1.3',
        tags: ['Paper', 'Kotlin', 'Плагин', 'Квесты', 'Paxmain'],
        format: '.jar / .kt',
        style: 'Технический',
        status: 'ready',
        hasSource: true,
        pinned: true,
        previewUrl: makePreviewSvg({
          motif: 'plugin',
          c1: '#22c55e',
          c2: '#14b8a6',
          bg1: '#0a1917',
          bg2: '#112a24',
          tag: 'PLUGIN · PAPER',
          sub: 'LaconioQuests-2.1.3.jar'
        }),
        description:
          'Модульный плагин ежедневных и сюжетных квестов с асинхронным хранением в PostgreSQL, трекером прогресса в ActionBar и интеграцией с экономикой Vault.',
        codeSnippet:
          'name: LaconioQuests\n' +
          'version: 2.1.3\n' +
          'main: gg.laconio.quests.LaconioQuestsPlugin\n' +
          'api-version: "1.21"\n' +
          'softdepend: [Vault, PlaceholderAPI, ItemsAdder]\n' +
          'commands:\n' +
          '  quests:\n' +
          '    description: Открыть журнал квестов\n' +
          '    aliases: [q, quest]',
        externalUrl: 'https://github.com/TheCrazyFun/crm-laconio',
        saved: true,
        onDisk: true,
        collection: 'DevOps & Код',
        updatedAt: '2026-12-21',
        featured: true,
        badge: 'Paper JAR'
      },
      {
        id: 'ast-citadel-fabric-mod',
        title: 'Наработка клиентского мода HUD-индикаторов (Fabric)',
        type: 'mod',
        channel: 'minecraft',
        author: 'Сергей Крылов · Dev',
        version: '0.4.2-dev',
        tags: ['Fabric', '1.21.4', 'Клиент-мод', 'HUD'],
        format: '.jar / .java',
        style: 'Технический',
        status: 'wip',
        hasSource: true,
        pinned: false,
        previewUrl: makePreviewSvg({
          motif: 'mod',
          c1: '#06b6d4',
          c2: '#6366f1',
          bg1: '#0b1624',
          bg2: '#132238',
          tag: 'MOD · FABRIC',
          sub: 'laconio-hud-0.4.2.jar'
        }),
        description:
          'Опциональный клиентский мод на Fabric 1.21.4 для плавного отображения кулдаунов способностей, мини-карты ивента и пинга нод без нагрузки на сервер.',
        codeSnippet:
          '{\n' +
          '  "schemaVersion": 1,\n' +
          '  "id": "laconio_hud",\n' +
          '  "version": "0.4.2-dev",\n' +
          '  "environment": "client",\n' +
          '  "depends": { "fabricloader": ">=0.16.9", "minecraft": "~1.21.4" }\n' +
          '}',
        externalUrl: '',
        saved: false,
        onDisk: true,
        collection: 'DevOps & Код',
        updatedAt: '2026-12-20',
        featured: false,
        badge: 'Fabric'
      },
      {
        id: 'ast-thirdparty-perf-mods',
        title: 'Подборка сторонних модов Fabric (Sodium / Lithium / Spark)',
        type: 'mod',
        channel: 'minecraft',
        author: 'Иван Морозов · Core',
        version: '1.21.4-r2',
        tags: ['Fabric', 'Сторонние моды', 'Оптимизация', 'Spark', 'Modrinth'],
        format: '.mrpack / .jar',
        style: 'Технический',
        status: 'ready',
        hasSource: true,
        pinned: false,
        previewUrl: makePreviewSvg({
          motif: 'mod',
          c1: '#06b6d4',
          c2: '#10b981',
          bg1: '#0a1824',
          bg2: '#112a30',
          tag: 'MODS · 3RD-PARTY',
          sub: 'Sodium · Lithium · Spark'
        }),
        description:
          'Проверенный список сторонних Minecraft-модов и профилировщиков с Modrinth, совместимых со сборкой Paxmain 1.21.4: Sodium, Lithium, FerriteCore и Spark.',
        codeSnippet:
          '# Проверенные сторонние моды (Minecraft 1.21.4 / Fabric)\n' +
          'sodium: 0.6.5+mc1.21.4        # рендер FPS\n' +
          'lithium: 0.14.7+mc1.21.4      # сервер/клиент физика и тики\n' +
          'ferritecore: 7.1.1-fabric     # оптимизация RAM\n' +
          'spark: 1.10.119-fabric        # профайлер MSPT/TPS',
        externalUrl: 'https://modrinth.com/mods',
        saved: false,
        onDisk: true,
        collection: 'Paxmain Релиз',
        updatedAt: '2026-12-20',
        featured: false,
        badge: 'Modrinth'
      },
      {
        id: 'ast-brand-logo-png',
        title: 'Логотип Laconio и server-icon (PNG 64×64 / 512×512)',
        type: 'file',
        channel: 'figma',
        author: 'Алина Белова · UI/UX',
        version: '2.0.0',
        tags: ['PNG', 'Брендинг', 'server-icon', 'Логотип'],
        format: '.png / .ico / .svg',
        style: 'Бренд / UI',
        status: 'ready',
        hasSource: true,
        pinned: false,
        previewUrl: makePreviewSvg({
          motif: 'file',
          c1: '#94a3b8',
          c2: '#7b68ee',
          bg1: '#111422',
          bg2: '#1c1d33',
          tag: 'FILES · PNG',
          sub: 'server-icon.png · 64px'
        }),
        description:
          'Готовый комплект растровых и векторных исходников логотипа Laconio: `server-icon.png` 64×64 для списка серверов Minecraft, фавиконки сайта и аватары ботов.',
        codeSnippet:
          '# Требования Minecraft к server-icon.png\n' +
          '- Размер: ровно 64x64 px\n' +
          '- Формат: PNG-24 с альфа-каналом\n' +
          '- Путь: /srv/paxmain/server-icon.png',
        externalUrl: 'https://www.figma.com/',
        saved: false,
        onDisk: true,
        collection: 'UI Kit Laconio',
        updatedAt: '2026-12-19',
        featured: false,
        badge: 'PNG / SVG'
      },
      {
        id: 'ast-prompt-dungeon-balance',
        title: 'ИИ-шаблон расчёта лута и DPS боссов',
        type: 'prompt',
        channel: 'antigravity',
        author: 'Алексей Волков · GameDir',
        version: '1.3.0',
        tags: ['Промпт', 'ИИ', 'Боссы', 'Баланс', 'Paxmain'],
        format: '.md / Prompt',
        style: 'ИИ-шаблон',
        status: 'ready',
        hasSource: true,
        pinned: false,
        previewUrl: makePreviewSvg({
          motif: 'prompt',
          c1: '#8b5cf6',
          c2: '#ec4899',
          bg1: '#151029',
          bg2: '#271436',
          tag: 'PROMPT · AI',
          sub: 'boss-dps-audit.md'
        }),
        description:
          'Проверенный системный шаблон для Antigravity AI: принимает HP босса, состав группы (3–10 игроков) и тир экипировки, выдаёт таблицу фаз, DPS-окна и шансы дропа.',
        codeSnippet:
          'Роль: Геймдизайнер PvE Laconio Paxmain.\n' +
          'Входные данные: босс {{boss_name}}, группа {{party_size}} игроков, тир брони {{gear_tier}}.\n' +
          'Задача:\n' +
          '1. Рассчитай целевой TTK (4–6 минут) и HP по фазам.\n' +
          '2. Добавь 2 телеграфируемые механики, не убивающие без предупреждения.\n' +
          '3. Составь лут-таблицу в YAML с защитой от инфляции на аукционе.',
        externalUrl: '',
        saved: true,
        onDisk: false,
        collection: 'ИИ & Промпты',
        updatedAt: '2026-12-20',
        featured: false,
        badge: 'Prompt'
      },
      {
        id: 'ast-web-status-widget',
        title: 'Веб-виджет онлайн-статуса серверов Laconio',
        type: 'web',
        channel: 'web',
        author: 'Сергей Крылов · Dev',
        version: '1.4.0',
        tags: ['Web', 'HTML/JS', 'Мониторинг', 'API'],
        format: '.html / .js',
        style: 'Веб-модуль',
        status: 'ready',
        hasSource: true,
        pinned: false,
        previewUrl: makePreviewSvg({
          motif: 'web',
          c1: '#0ea5e9',
          c2: '#10b981',
          bg1: '#0c1626',
          bg2: '#112536',
          tag: 'WEB · MODULE',
          sub: 'status-widget.js'
        }),
        description:
          'Лёгкий автономный JS-виджет для лендинга и ЛК Laconio: опрашивает эндпоинт Velocity, показывает онлайн по нодам Paxmain/Anarchy/Mini-Games и копирует IP по клику.',
        codeSnippet:
          'export async function fetchClusterStatus(endpoint = "https://api.laconio.gg/v1/status") {\n' +
          '  const res = await fetch(endpoint, { cache: "no-store" });\n' +
          '  if (!res.ok) throw new Error("Status API unavailable");\n' +
          '  return res.json(); // { totalOnline, nodes: [{ id, online, max, tps }] }\n' +
          '}',
        externalUrl: 'https://github.com/TheCrazyFun/crm-laconio',
        saved: false,
        onDisk: true,
        collection: 'DevOps & Код',
        updatedAt: '2026-12-18',
        featured: false,
        badge: 'Web JS'
      },
      {
        id: 'ast-ref-minecraft-pack-docs',
        title: 'Справочник Resource Pack & CustomModelData 1.21.4',
        type: 'link',
        channel: 'web',
        author: 'Иван Морозов · Core',
        version: '1.21.4',
        tags: ['Ссылки', 'Документация', 'Minecraft', 'Референс'],
        format: 'URL / Docs',
        style: 'Справочник',
        status: 'ready',
        hasSource: false,
        pinned: false,
        previewUrl: makePreviewSvg({
          motif: 'webhook',
          c1: '#f97316',
          c2: '#fbbf24',
          bg1: '#1a1310',
          bg2: '#2a1c14',
          tag: 'LINK · DOCS',
          sub: 'minecraft.wiki · pack 46'
        }),
        description:
          'Быстрая ссылка и шпаргалка команды по новому формату `items/*.json` и `pack_format: 46` в Minecraft 1.21.4, заменяющему старые overrides CustomModelData.',
        codeSnippet:
          'Документация: https://minecraft.wiki/w/Items_model_definition\n' +
          'Pack Format 1.21.4 = 46\n' +
          'Новый путь моделей предметов: assets/<ns>/items/<item_id>.json',
        externalUrl: 'https://minecraft.wiki/w/Resource_pack',
        saved: false,
        onDisk: false,
        collection: 'Документация',
        updatedAt: '2026-12-17',
        featured: false,
        badge: 'Docs'
      }
    ];
  }

  function createDefaultTools() {
    return [
      {
        id: 'tool-antigravity',
        name: 'Antigravity AI',
        category: 'ИИ',
        mode: 'builtin-ai',
        embedMode: 'split-ai',
        url: 'antigravity://workspace',
        embedUrl: '',
        iframeUrl: '',
        embedNote:
          'Встроенное рабочее пространство Antigravity AI: открывается на весь экран или в режиме разделённого экрана (Split Left / Split Right) поверх любого раздела Hub Laconio.',
        supportsSplitScreen: true,
        accentColor: '#7b68ee',
        iconKey: 'antigravity',
        description:
          'Встроенный ИИ-Агент Hub Laconio: генерация конфигов, промптов, ревью механик и параллельная работа в Split-Screen.',
        connected: true,
        pinned: true
      },
      {
        id: 'tool-figma',
        name: 'Figma',
        category: 'Дизайн',
        mode: 'embed',
        embedMode: 'iframe',
        url: 'https://www.figma.com/',
        embedUrl: 'https://www.figma.com/embed?embed_host=laconio&url=https://www.figma.com/community',
        iframeUrl: 'https://www.figma.com/embed?embed_host=laconio&url=https://www.figma.com/community',
        embedNote:
          'Открывается во встроенном просмотрщике Hub Laconio. Для редактирования файлов потребуется вход в аккаунт Figma; если сайт ограничит загрузку через X-Frame-Options / CSP, используйте кнопку «Открыть в новой вкладке».',
        supportsSplitScreen: true,
        accentColor: '#a259ff',
        iconKey: 'figma',
        description:
          'Макеты интерфейса Hub Laconio, HUD-фреймы, иконки инвентаря и дизайн-система.',
        connected: true,
        pinned: true
      },
      {
        id: 'tool-blockbench',
        name: 'Blockbench',
        category: '3D',
        mode: 'embed',
        embedMode: 'iframe',
        url: 'https://web.blockbench.net/',
        embedUrl: 'https://web.blockbench.net/',
        iframeUrl: 'https://web.blockbench.net/',
        embedNote:
          'Web Blockbench полноценно запускается прямо внутри Hub Laconio (поддерживает Fullscreen и Split-Screen) и позволяет редактировать .bbmodel / .json модели Minecraft.',
        supportsSplitScreen: true,
        accentColor: '#38bdf8',
        iconKey: 'blockbench',
        description:
          'Встроенный веб-редактор low-poly и Minecraft-моделей (.bbmodel / JSON) прямо в Студии.',
        connected: true,
        pinned: true
      },
      {
        id: 'tool-vscode',
        name: 'VS Code',
        category: 'Код',
        mode: 'uri',
        embedMode: 'uri',
        url: 'vscode://',
        embedUrl: '',
        iframeUrl: '',
        embedNote:
          'Открывает локально установленный VS Code через системный протокол vscode://.',
        supportsSplitScreen: false,
        accentColor: '#007acc',
        iconKey: 'vscode',
        description:
          'Локальная IDE для плагинов, скриптов балансировки и исходников Hub Laconio.',
        connected: true,
        pinned: true
      },
      {
        id: 'tool-blender',
        name: 'Blender',
        category: '3D',
        mode: 'uri',
        embedMode: 'uri',
        url: 'blender://',
        embedUrl: '',
        iframeUrl: '',
        embedNote:
          'Запускает локальный Blender через протокол blender:// или экспортирует ассеты в настроенную папку на диске.',
        supportsSplitScreen: false,
        accentColor: '#f5792a',
        iconKey: 'blender',
        description:
          '3D-моделирование, риггинг NPC, запекание 2K PBR-текстур и прямой экспорт ассетов.',
        connected: true,
        pinned: true
      },
      {
        id: 'tool-chatgpt',
        name: 'ChatGPT',
        category: 'ИИ',
        mode: 'external',
        embedMode: 'external',
        url: 'https://chatgpt.com/',
        embedUrl: '',
        iframeUrl: '',
        embedNote:
          'ChatGPT запрещает загрузку в iframe (X-Frame-Options / CSP), поэтому открывается в отдельной вкладке браузера.',
        supportsSplitScreen: false,
        accentColor: '#10a37f',
        iconKey: 'chatgpt',
        description:
          'Быстрый брейншторм механик, тексты квестов, лор предметов и прототипирование идей.',
        connected: true,
        pinned: false
      },
      {
        id: 'tool-claude',
        name: 'Claude',
        category: 'ИИ',
        mode: 'external',
        embedMode: 'external',
        url: 'https://claude.ai/',
        embedUrl: '',
        iframeUrl: '',
        embedNote:
          'Claude ограничивает встраивание в iframe через CSP; открывается в новой вкладке браузера.',
        supportsSplitScreen: false,
        accentColor: '#d97757',
        iconKey: 'claude',
        description:
          'Архитектурный ревью плагинов, оптимизация YAML-конфигов и проверка баланса экономики.',
        connected: true,
        pinned: false
      },
      {
        id: 'tool-github',
        name: 'GitHub · crm-laconio',
        category: 'Код',
        mode: 'external',
        embedMode: 'external',
        url: 'https://github.com/TheCrazyFun/crm-laconio',
        embedUrl: '',
        iframeUrl: '',
        embedNote:
          'GitHub блокирует встраивание через X-Frame-Options; открывается в новой вкладке браузера.',
        supportsSplitScreen: false,
        accentColor: '#8b949e',
        iconKey: 'github',
        description:
          'Репозиторий проекта Hub Laconio: ветка main, релизные теги и история коммитов.',
        connected: true,
        pinned: false
      }
    ];
  }

  function createDefaultLabs() {
    return [
      {
        id: 'lab-paxmain-aether-server',
        spaceId: 'paxmain-exp',
        title: 'Тестовый сервер Paxmain 1.21.4 — Эфирные Разломы',
        type: 'server',
        stage: 'beta_test',
        moderationStatus: 'approved',
        moderationNote: '',
        summary:
          'Изолированная сборка Paxmain на Paper 1.21.4 с новой генерацией Эфирных Разломов, мировым боссом и обновлённой экономикой.',
        description:
          'Экспериментальный полигон для проверки миграции Paxmain на 1.21.4 перед сезонным обновлением. Включает процедурные разломы в эндгейм-биомах, новый пул рейдовых наград, обновлённый профиль JVM Aikar+ZGC и живой сбор профилей Spark при 40+ ботах-нагрузчиках.',
        howToLaunch:
          '1. Запустите Minecraft 1.21.4 (ванильный клиент или официальная сборка Fabric).\n2. Подключитесь к test-aether.laconio.gg:25565 и примите серверный ресурс-пак.\n3. Для телепорта в зону разлома выполните /warp rift_test и /kit tester_t3.\n4. О любых просадках FPS/TPS или багах с лутом пишите прямо в комментариях ниже.',
        testServer: 'test-aether.laconio.gg:25565 · Paper 1.21.4',
        links: [
          { label: 'Spark Профиль TPS', url: 'https://spark.lucko.me/', kind: 'docs' },
          { label: 'Конфиг сборки (GitHub)', url: 'https://github.com/TheCrazyFun/crm-laconio', kind: 'repo' }
        ],
        coverUrl: makePreviewSvg({
          motif: 'server',
          c1: '#f59e0b',
          c2: '#8b5cf6',
          bg1: '#141124',
          bg2: '#271934',
          tag: 'LABS · SERVER',
          sub: 'test-aether.laconio.gg'
        }),
        icon: '🖥️',
        accentColor: '#f59e0b',
        authorId: 'u-alexey',
        authorName: 'Алексей Волков',
        authorRole: 'owner',
        createdAt: '2026-12-16T11:20:00Z',
        updatedAt: '2026-12-21T16:40:00Z',
        tags: ['Paxmain', '1.21.4', 'Разломы', 'Paper', 'Нагрузка'],
        comments: [
          {
            id: 'cmt-aether-1',
            authorId: 'u-ivan',
            authorName: 'Иван Морозов',
            authorRole: 'coder',
            text: 'Прогнал стресс-тест на 60 ботах в разломе: MSPT держится на 24ms, утечек чанков нет. Осталось подкрутить спавн партиклов при взрыве кристалла.',
            createdAt: '2026-12-19T14:15:00Z'
          },
          {
            id: 'cmt-aether-2',
            authorId: 'u-alina',
            authorName: 'Алина Белова',
            authorRole: 'designer',
            text: 'Подтверждаю по партиклам — на слабых ноутах просаживает до 45 FPS. Уменьшила плотность текстуры разлома в v3.4.',
            createdAt: '2026-12-20T10:05:00Z',
            replyToId: 'cmt-aether-1'
          },
          {
            id: 'cmt-aether-3',
            authorId: 'u-alexey',
            authorName: 'Алексей Волков',
            authorRole: 'owner',
            text: 'Отлично, зальём обновлённый пак сегодня в 18:00 и сделаем командный прогон босса.',
            createdAt: '2026-12-21T09:30:00Z',
            replyToId: 'cmt-aether-2'
          }
        ]
      },
      {
        id: 'lab-aether-combat-plugin',
        spaceId: 'general',
        title: 'Плагин LaconioCombat v2 — Парирование и боевые стойки',
        type: 'plugin',
        stage: 'ready_test',
        moderationStatus: 'approved',
        moderationNote: '',
        summary:
          'Серверный плагин переработки ближнего боя: окно идеального парирования (0.25с), рывок на Shift+ПКМ и баланс PvP без клиентских модов.',
        description:
          'Полностью серверная боевая система на базе Purpur 1.21.4 и пакетных анимаций. Добавляет три боевые стойки для клинков, звуковой и визуальный отклик идеального блока, а также анти-спам кулдауны для честных дуэлей на Paxmain и Mini-Games.',
        howToLaunch:
          '1. Зайдите на arena-dev.laconio.gg (версия 1.21.4).\n2. Возьмите тестовое оружие командой /lcombat kit.\n3. Вызовите манекен (/lcombat dummy) или второго игрока (/duel <ник>).\n4. Проверьте окно парирования с пингом 40–100ms и отметьте ощущения в треде.',
        testServer: 'arena-dev.laconio.gg · Purpur 1.21.4',
        links: [
          { label: 'Сборка JAR (v2.0-rc3)', url: 'https://github.com/TheCrazyFun/crm-laconio/releases', kind: 'download' },
          { label: 'Спецификация таймингов', url: 'https://github.com/TheCrazyFun/crm-laconio', kind: 'docs' }
        ],
        coverUrl: makePreviewSvg({
          motif: 'plugin',
          c1: '#10b981',
          c2: '#38bdf8',
          bg1: '#0a1919',
          bg2: '#112a31',
          tag: 'LABS · PLUGIN',
          sub: 'LaconioCombat v2.0-rc3'
        }),
        icon: '🔌',
        accentColor: '#10b981',
        authorId: 'u-ivan',
        authorName: 'Иван Морозов',
        authorRole: 'coder',
        createdAt: '2026-12-14T15:00:00Z',
        updatedAt: '2026-12-21T12:10:00Z',
        tags: ['Плагин', 'PvP', 'Боёвка', 'Purpur', '1.21.4'],
        comments: [
          {
            id: 'cmt-combat-1',
            authorId: 'u-dmitry',
            authorName: 'Дмитрий Соколов',
            authorRole: 'partner',
            text: 'Окно 0.25с ощущается отлично в PvE, но в PvP с пингом 90ms лучше расширить компенсацию до 0.30с.',
            createdAt: '2026-12-20T18:22:00Z'
          },
          {
            id: 'cmt-combat-2',
            authorId: 'u-ivan',
            authorName: 'Иван Морозов',
            authorRole: 'coder',
            text: 'Вынес lag-compensation в config.yml (`parry_ping_grace_ms: 60`), пересобрал rc3 на арене!',
            createdAt: '2026-12-21T12:10:00Z',
            replyToId: 'cmt-combat-1'
          }
        ]
      },
      {
        id: 'lab-sky-blitz-minigame',
        spaceId: 'general',
        title: 'Мини-игра «Небесный Блиц» (4×4 за 5 минут)',
        type: 'minigame',
        stage: 'beta_test',
        moderationStatus: 'approved',
        moderationNote: '',
        summary:
          'Динамичный режим захвата парящих маяков: короткие раунды по 5 минут, крюк-кошка, разрушаемые мосты и авто-матчмейкинг.',
        description:
          'Экспериментальная мини-игра для кластера Mini-Games, рассчитанная на быстрый вход и высокий реиграбельный темп. Две команды по 4 игрока сражаются за 3 эфирных маяка на парящих островах. Каждые 90 секунд сужается зона и спавнится элитный дроп в центре.',
        howToLaunch:
          '1. Подключитесь к mg-beta.laconio.gg (1.21.1–1.21.4).\n2. Кликните NPC «Небесный Блиц» в лобби или введите /play skyblitz.\n3. Для запуска тестового матча вдвоём используйте /sb forcestart.',
        testServer: 'mg-beta.laconio.gg · Velocity + Paper 1.21.4',
        links: [
          { label: 'Карта арены (Схема)', url: 'https://www.figma.com/', kind: 'docs' }
        ],
        coverUrl: makePreviewSvg({
          motif: 'minigame',
          c1: '#ec4899',
          c2: '#f59e0b',
          bg1: '#1a1024',
          bg2: '#2d1629',
          tag: 'LABS · MINIGAME',
          sub: '4v4 · 5 min match'
        }),
        icon: '🎮',
        accentColor: '#ec4899',
        authorId: 'u-alexey',
        authorName: 'Алексей Волков',
        authorRole: 'owner',
        createdAt: '2026-12-12T10:00:00Z',
        updatedAt: '2026-12-20T19:45:00Z',
        tags: ['Mini-Games', 'Арена', 'PvP', '4v4'],
        comments: [
          {
            id: 'cmt-sb-1',
            authorId: 'u-maksim',
            authorName: 'Максим Громов',
            authorRole: 'moderator',
            text: 'Сыграли 6 каток с модераторами — крюк-кошка огонь! Только нужно запретить залезать под нижний остров, иначе там можно тянуть время.',
            createdAt: '2026-12-20T19:45:00Z'
          }
        ]
      },
      {
        id: 'lab-citadel-rp-complete',
        spaceId: 'paxmain-exp',
        title: 'Полный игровой ресурс-пак «Цитадель v3.4-rc»',
        type: 'resourcepack',
        stage: 'ready_test',
        moderationStatus: 'approved',
        moderationNote: '',
        summary:
          'Готовый к подключению цельный игровой пак: 3D-оружие Цитадели, кастомный HUD, шрифты меню, анимированные руды и озвучка локаций.',
        description:
          'Не разрозненные PNG, а полностью собранный и провалидированный пакет для живого теста на сервере Paxmain 1.21.4 (`pack_format: 46`). Включает оптимизированные атласы, 3D-модели тотемов/оружия, звуковой банк `sounds.json` и обновлённые боссбары под обе темы HUD.',
        howToLaunch:
          '1. Скачайте ZIP по ссылке ниже или зайдите на test-aether.laconio.gg (автозагрузка).\n2. При локальной проверке положите архив в .minecraft/resourcepacks и проверьте логи клиента на отсутствие missing textures.\n3. Команда выдачи всех тестовых моделей: /lpack showcase.',
        testServer: 'test-aether.laconio.gg · pack_format 46',
        links: [
          { label: 'Скачать citadel-v3.4-rc.zip', url: 'https://github.com/TheCrazyFun/crm-laconio/releases', kind: 'download' },
          { label: 'Макет HUD в Figma', url: 'https://www.figma.com/', kind: 'docs' }
        ],
        coverUrl: makePreviewSvg({
          motif: 'resourcepack',
          c1: '#8b5cf6',
          c2: '#22d3ee',
          bg1: '#111026',
          bg2: '#1b163d',
          tag: 'LABS · PACK',
          sub: 'citadel-v3.4-rc.zip'
        }),
        icon: '📦',
        accentColor: '#8b5cf6',
        authorId: 'u-alina',
        authorName: 'Алина Белова',
        authorRole: 'designer',
        createdAt: '2026-12-17T13:10:00Z',
        updatedAt: '2026-12-21T11:00:00Z',
        tags: ['Ресурс-пак', 'Цитадель', 'HUD', '1.21.4', 'Paxmain'],
        comments: [
          {
            id: 'cmt-rp-1',
            authorId: 'u-sergey',
            authorName: 'Сергей Крылов',
            authorRole: 'coder',
            text: 'Проверил на чистом клиенте 1.21.4 — ноль ошибок в консоли, вес архива ужался с 21 MB до 13.8 MB после пережатия OGG.',
            createdAt: '2026-12-21T11:00:00Z'
          }
        ]
      },
      {
        id: 'lab-tg-alert-bot',
        spaceId: 'bots-rd',
        title: 'Telegram-бот мониторинга TPS и тикетов @LaconioOpsBot',
        type: 'bot',
        stage: 'in_dev',
        moderationStatus: 'approved',
        moderationNote: '',
        summary:
          'Бот для дежурной команды: мгновенные алерты при TPS < 18.0, просмотр онлайна по нодам и быстрый перехват критических тикетов.',
        description:
          'Экспериментальный Telegram-бот на Node.js 22 (grammY), подключённый к метрикам нод Laconio и модулю тикетов. Поддерживает inline-кнопки «Взять тикет», «Снять дамп Spark» и тихий ночной режим с эскалацией только при падении прокси.',
        howToLaunch:
          '1. Откройте в Telegram @LaconioOpsBot и отправьте /start (доступ по белому списку team ID).\n2. Для локального запуска: скопируйте .env.example -> .env и выполните `docker compose up -d ops-bot`.\n3. Проверка тестового алерта: команда /simulate_tps 16.5.',
        testServer: 'staging-bot.laconio.internal · Node 22 / Docker',
        links: [
          { label: 'Репозиторий бота', url: 'https://github.com/TheCrazyFun/crm-laconio', kind: 'repo' },
          { label: 'Открыть @LaconioOpsBot', url: 'https://t.me/', kind: 'bot' }
        ],
        coverUrl: makePreviewSvg({
          motif: 'bot',
          c1: '#38bdf8',
          c2: '#6366f1',
          bg1: '#0b1426',
          bg2: '#13223b',
          tag: 'LABS · TG BOT',
          sub: '@LaconioOpsBot · Node 22'
        }),
        icon: '🤖',
        accentColor: '#38bdf8',
        authorId: 'u-sergey',
        authorName: 'Сергей Крылов',
        authorRole: 'coder',
        createdAt: '2026-12-15T09:40:00Z',
        updatedAt: '2026-12-21T15:20:00Z',
        tags: ['Telegram', 'Бот', 'Мониторинг', 'TPS', 'DevOps'],
        comments: [
          {
            id: 'cmt-tg-1',
            authorId: 'u-dmitry',
            authorName: 'Дмитрий Соколов',
            authorRole: 'partner',
            text: 'Круто! Добавь ещё сводку по балансу казны и аномальным сделкам аукциона раз в 6 часов.',
            createdAt: '2026-12-21T15:20:00Z'
          }
        ]
      },
      {
        id: 'lab-discord-clan-bot',
        spaceId: 'bots-rd',
        title: 'Discord-бот синхронизации кланов и ролей',
        type: 'bot',
        stage: 'released',
        moderationStatus: 'approved',
        moderationNote: '',
        summary:
          'Автоматическая привязка Minecraft-аккаунтов к Discord, выдача ролей кланов, создание приватных голосовых комнат и логи осад.',
        description:
          'Завершённый R&D-проект в пространстве Боты и Web: работает в связке с Velocity-плагином через WebSocket. При вступлении игрока в клан на Paxmain бот автоматически выдаёт роль и доступ к текстовому/голосовому каналу клана.',
        howToLaunch:
          '1. На тестовом Discord-сервере Laconio выполните слэш-команду `/link <код из игры>`.\n2. В игре введите `/discord link` для получения одноразового кода.\n3. Проверьте выдачу роли и лог в канале #clan-audit.',
        testServer: 'prod-bot-01.laconio.gg · Discord.js v14',
        links: [
          { label: 'Документация команд', url: 'https://github.com/TheCrazyFun/crm-laconio', kind: 'docs' }
        ],
        coverUrl: makePreviewSvg({
          motif: 'webhook',
          c1: '#5865f2',
          c2: '#10b981',
          bg1: '#0e1326',
          bg2: '#152538',
          tag: 'LABS · DISCORD',
          sub: 'Discord.js v14 · Prod'
        }),
        icon: '🤖',
        accentColor: '#5865f2',
        authorId: 'u-ivan',
        authorName: 'Иван Морозов',
        authorRole: 'coder',
        createdAt: '2026-12-09T12:00:00Z',
        updatedAt: '2026-12-18T17:30:00Z',
        tags: ['Discord', 'Бот', 'Кланы', 'Velocity'],
        comments: []
      },
      {
        id: 'lab-anarchy-bounty-mechanic',
        spaceId: 'general',
        title: 'Механика контрактов за головами (Anarchy Bounty)',
        type: 'mechanic',
        stage: 'concept',
        moderationStatus: 'pending_review',
        moderationNote: '',
        summary:
          'Предложение: доска заказов на игроков Anarchy с комиссией 10%, компасом охотника и защитой от договорного фарма твинками.',
        description:
          'Игроки могут назначать награду за ликвидацию соперника через NPC или команду `/bounty set <ник> <сумма>`. Чтобы исключить абуз и перелив валюты, награда сгорает на 10% в комиссию сервера, а контракт не засчитывается между соклановцами и аккаунтами с общим IP/железом за последние 72 часа.',
        howToLaunch:
          'Пока на стадии концепта и расчёта экономики. После одобрения модератором соберём прототип конфига + плагин на anarchy-dev.laconio.gg.',
        testServer: 'anarchy-dev.laconio.gg (планируется)',
        links: [
          { label: 'Черновик экономики и анти-абуза', url: 'https://www.figma.com/', kind: 'docs' }
        ],
        coverUrl: makePreviewSvg({
          motif: 'mechanic',
          c1: '#f43f5e',
          c2: '#fb923c',
          bg1: '#1d1019',
          bg2: '#2e161d',
          tag: 'LABS · PROPOSAL',
          sub: 'Anarchy Bounty Concept'
        }),
        icon: '⚔️',
        accentColor: '#f43f5e',
        authorId: 'u-alina',
        authorName: 'Алина Белова',
        authorRole: 'designer',
        createdAt: '2026-12-21T14:05:00Z',
        updatedAt: '2026-12-21T14:05:00Z',
        tags: ['Anarchy', 'Экономика', 'PvP', 'Контракты'],
        comments: [
          {
            id: 'cmt-bounty-1',
            authorId: 'u-alina',
            authorName: 'Алина Белова',
            authorRole: 'designer',
            text: 'Отправила на модерацию в Общее Labs. Могу сразу отрисовать GUI доски заказов в Figma, если утвердим концепт.',
            createdAt: '2026-12-21T14:06:00Z'
          }
        ]
      },
      {
        id: 'lab-seasonal-dungeon-mod',
        spaceId: 'general',
        title: 'Клиентская сборка Fabric для ивента «Холодный Рубеж»',
        type: 'mod',
        stage: 'in_dev',
        moderationStatus: 'pending_review',
        moderationNote: '',
        summary:
          'Предложение: опциональный лёгкий модпак Fabric 1.21.4 (Sodium + Distant Horizons + кастомный звук метели) для зимнего ивента.',
        description:
          'Собранный `.mrpack` архив для игроков, которые хотят максимум атмосферы на зимнем ивенте «Холодный Рубеж». Сервер остаётся полностью доступным с ванильного клиента, а модпак даёт улучшенную дальность прорисовки, плавный туман и объёмный звук ветра.',
        howToLaunch:
          '1. Импортируйте `laconio-frost-0.2.mrpack` в Prism Launcher или Modrinth App.\n2. Зайдите на test-aether.laconio.gg и выполните /warp frost_preview.',
        testServer: 'test-aether.laconio.gg · Fabric 1.21.4',
        links: [
          { label: 'Сборка .mrpack (Draft)', url: 'https://github.com/TheCrazyFun/crm-laconio', kind: 'download' }
        ],
        coverUrl: makePreviewSvg({
          motif: 'mod',
          c1: '#06b6d4',
          c2: '#38bdf8',
          bg1: '#0b1826',
          bg2: '#13283d',
          tag: 'LABS · MODPACK',
          sub: 'Fabric 1.21.4 · .mrpack'
        }),
        icon: '🧱',
        accentColor: '#06b6d4',
        authorId: 'u-sergey',
        authorName: 'Сергей Крылов',
        authorRole: 'coder',
        createdAt: '2026-12-21T17:10:00Z',
        updatedAt: '2026-12-21T17:10:00Z',
        tags: ['Fabric', 'Модпак', 'Ивент', '1.21.4'],
        comments: []
      },
      {
        id: 'lab-dynamic-weather-mechanic',
        spaceId: 'general',
        title: 'Кислотные бури в Пустошах Anarchy',
        type: 'mechanic',
        stage: 'concept',
        moderationStatus: 'changes_requested',
        moderationNote:
          'Идея сильная, но нужно добавить защиту новичков в радиусе 500 блоков от спавна и расчёт нагрузки частиц на слабые клиенты.',
        summary:
          'Динамическое погодное событие раз в 3 часа: кислотный дождь повреждает открытую броню и открывает доступ к редким осколкам.',
        description:
          'В биомах Пустошей на Anarchy периодически начинается кислотная буря длительностью 8 минут. Игрокам приходится прятаться под крышей или использовать зелье защиты от коррозии, пока на поверхности спавнятся заряженные кристаллы.',
        howToLaunch:
          'После доработки спецификации защита спавна и лимит частиц будут вынесены в конфиг `acid_storm.yml` на anarchy-dev.laconio.gg.',
        testServer: 'anarchy-dev.laconio.gg',
        links: [],
        coverUrl: makePreviewSvg({
          motif: 'ores',
          c1: '#84cc16',
          c2: '#f59e0b',
          bg1: '#121a10',
          bg2: '#222b14',
          tag: 'LABS · MECHANIC',
          sub: 'Changes Requested'
        }),
        icon: '🔥',
        accentColor: '#84cc16',
        authorId: 'u-maksim',
        authorName: 'Максим Громов',
        authorRole: 'moderator',
        createdAt: '2026-12-18T11:30:00Z',
        updatedAt: '2026-12-20T13:15:00Z',
        tags: ['Anarchy', 'Погода', 'Механика', 'PvE'],
        comments: [
          {
            id: 'cmt-acid-1',
            authorId: 'u-alexey',
            authorName: 'Алексей Волков',
            authorRole: 'owner',
            text: 'Отправил на доработку: добавь сейф-зону 500 блоков от спавна и ограничение партиклов через пакетную дистанцию.',
            createdAt: '2026-12-20T13:15:00Z'
          }
        ]
      }
    ];
  }

  function createDefaultState() {
    return {
      version: SCHEMA_VERSION,
      assets: createDefaultAssets(),
      tools: createDefaultTools(),
      exportSettings: {
        targetApp: 'Blender',
        exportPath: 'D:/Laconio/Assets',
        socketPort: '28888',
        autoFormat: 'auto',
        includeMetaJson: true,
        copyCodeOnExport: true
      },
      agents: [
        {
          id: 'agent-architect',
          name: 'Архитектор механик',
          role: 'Геймдизайн и баланс',
          model: 'Gemini 4 Neon',
          effort: 'High',
          accentColor: '#7b68ee',
          systemHint:
            'Ты — ведущий геймдизайнер серверов Laconio (Paxmain, Anarchy, Mini-Games). Проектируй сбалансированные механики с формулами, проверкой анти-абуза и готовыми параметрами конфигов.',
          description: 'Проектирует игровые петли, крафты, прогрессию, PvP-баланс и экономические таблицы.'
        },
        {
          id: 'agent-uiux',
          name: 'UI/UX Дизайнер',
          role: 'HUD, Web и дизайн-система',
          model: 'Gemini 4 Neon',
          effort: 'Medium',
          accentColor: '#ec4899',
          systemHint:
            'Ты — UI/UX дизайнер экосистемы Hub Laconio. Предлагай чёткую визуальную иерархию, адаптацию под светлую и тёмную тему (tokens.css) и понятные пользовательские сценарии.',
          description: 'Создаёт спецификации экранов, GUI-меню Minecraft, иконографику и гайды по UX.'
        },
        {
          id: 'agent-devops',
          name: 'DevOps / TPS Профайлер',
          role: 'Производительность и серверы',
          model: 'Gemini 4 Neon',
          effort: 'High',
          accentColor: '#10b981',
          systemHint:
            'Ты — старший DevOps-инженер и специалист по оптимизации Paper/Purpur и веб-сервисов. Анализируй тики, профили нагрузки и давай точные безопасные патчи конфигов.',
          description: 'Диагностирует просадки TPS, настраивает JVM-флаги, кэширование и автоматизацию деплоя.'
        },
        {
          id: 'agent-narrative',
          name: 'Нарративный дизайнер',
          role: 'Лор, квесты и копирайтинг',
          model: 'Gemini 4 Neon',
          effort: 'Low',
          accentColor: '#f59e0b',
          systemHint:
            'Ты — нарративный дизайнер вселенной Laconio. Пиши атмосферно, лаконично и в едином стиле тёмного фэнтези без штампов, адаптируя текст под лор предметов и диалоги NPC.',
          description: 'Пишет лор Цитадели, диалоги NPC, описания артефактов и анонсы сезонных обновлений.'
        }
      ],
      prompts: [
        {
          id: 'prm-craft-balance',
          title: 'Баланс крафта и рецепта',
          category: 'Баланс',
          agentId: 'agent-architect',
          model: 'Gemini 4 Neon',
          effort: 'High',
          tags: ['Крафты', 'YAML', 'Paxmain'],
          description: 'Рассчитывает стоимость ингредиентов, характеристики предмета и формирует готовый YAML-рецепт.',
          template:
            'Сервер: {{server}}\n' +
            'Предмет: {{item_name}} (редкость: {{rarity}}, целевой тир: {{target_tier}})\n\n' +
            '1. Предложи сбалансированную сетку крафта 3×3 без экономически ломающих лазеек.\n' +
            '2. Определи характеристики, кулдаун и риски абуза на аукционе.\n' +
            '3. Выдай готовый YAML-блок рецепта для нашего ресурспака.',
          updatedAt: '2026-12-20'
        },
        {
          id: 'prm-quest-chain',
          title: 'Генерация цепочки квестов',
          category: 'Нарратив',
          agentId: 'agent-narrative',
          model: 'Gemini 4 Neon',
          effort: 'Medium',
          tags: ['Квесты', 'Лор', 'NPC'],
          description: 'Создаёт трёхэтапную сюжетную ветку с диалогами NPC, целями и наградами.',
          template:
            'Сервер: {{server}}\n' +
            'Локация: {{location}}\n' +
            'Ключевой NPC: {{npc_name}}\n' +
            'Финальная награда: {{reward}}\n\n' +
            'Составь цепочку из 3 связанных квестов: короткий диалог (до 3 реплик), цель этапа, условие завершения и атмосферное описание в журнал.',
          updatedAt: '2026-12-19'
        },
        {
          id: 'prm-plugin-refactor',
          title: 'Рефакторинг модуля плагина',
          category: 'Код',
          agentId: 'agent-devops',
          model: 'Gemini 4 Neon',
          effort: 'High',
          tags: ['Java', 'Код-ревью', 'Оптимизация'],
          description: 'Помогает безопасно ускорить узкое место кода без изменения контракта API.',
          template:
            'Модуль: {{module_name}}\n' +
            'Цель оптимизации: {{goal}}\n' +
            'Ограничения: {{constraints}}\n\n' +
            'Проанализируй приложенный сниппет кода: найди блокирующие операции в главном тике, лишние аллокации и предложи чистый рефакторинг с кратким объяснением.',
          updatedAt: '2026-12-18'
        },
        {
          id: 'prm-ui-spec',
          title: 'Дизайн-спецификация UI экрана',
          category: 'UI/UX',
          agentId: 'agent-uiux',
          model: 'Gemini 4 Neon',
          effort: 'Medium',
          tags: ['Figma', 'UI', 'Темы'],
          description: 'Описывает структуру экрана, состояния карточек, адаптив и токены для обеих тем.',
          template:
            'Экран / раздел: {{screen_name}}\n' +
            'Целевая аудитория: {{audience}}\n' +
            'Главные действия пользователя: {{key_actions}}\n\n' +
            'Подготовь компактную UI/UX спецификацию: иерархия блоков, пустое состояние, ховер-действия, адаптив под мобильные и соответствие светлой/тёмной теме Hub Laconio.',
          updatedAt: '2026-12-17'
        },
        {
          id: 'prm-tps-audit',
          title: 'Анализ логов и просадок TPS',
          category: 'DevOps',
          agentId: 'agent-devops',
          model: 'Gemini 4 Neon',
          effort: 'High',
          tags: ['TPS', 'Spark', 'Paper'],
          description: 'Формирует чеклист диагностики и точечные правки server.properties / paper-world-defaults.yml.',
          template:
            'Сервер: {{server}}\n' +
            'Пиковый онлайн: {{online_peak}}\n' +
            'Симптом: {{symptom}}\n\n' +
            'Разбери вероятные первопричины падения TPS, перечисли какие метрики Spark проверить в первую очередь и предложи безопасный патч конфигов.',
          updatedAt: '2026-12-16'
        },
        {
          id: 'prm-event-design',
          title: 'Дизайн сезонного ивента',
          category: 'Геймдизайн',
          agentId: 'agent-architect',
          model: 'Gemini 4 Neon',
          effort: 'High',
          tags: ['Ивент', 'Цитадель', 'Прогрессия'],
          description: 'Прорабатывает фазы мирового события, мотивацию соло/клановых игроков и лут-таблицу.',
          template:
            'Сервер: {{server}}\n' +
            'Название ивента: {{event_title}}\n' +
            'Длительность: {{duration}}\n' +
            'Ключевая механика: {{mechanic}}\n\n' +
            'Спроектируй структуру ивента: 3 фазы с таймингами, роли игроков, защиту от AFK-фарма и сбалансированные награды.',
          updatedAt: '2026-12-15'
        },
        {
          id: 'prm-patch-notes',
          title: 'Анонс обновления и патчноут',
          category: 'Нарратив',
          agentId: 'agent-narrative',
          model: 'Gemini 4 Neon',
          effort: 'Low',
          tags: ['Релиз', 'Discord', 'Telegram'],
          description: 'Превращает технический список правок в читаемый анонс для Discord и Telegram.',
          template:
            'Версия: {{version}}\n' +
            'Сервер: {{server}}\n' +
            'Ключевые изменения: {{highlights}}\n\n' +
            'Напиши структурированный пост для сообщества Laconio: яркий заголовок, 3–5 буллитов пользы для игрока, краткий технический блок и призыв зайти на тест.',
          updatedAt: '2026-12-14'
        },
        {
          id: 'prm-economy-audit',
          title: 'Аудит экономики и анти-абуз',
          category: 'Баланс',
          agentId: 'agent-architect',
          model: 'Gemini 4 Neon',
          effort: 'High',
          tags: ['Экономика', 'Аукцион', 'Anarchy'],
          description: 'Ищет дыры бесконечного фарма, перекосы валюты и рассчитывает вывод денег (money sinks).',
          template:
            'Сервер: {{server}}\n' +
            'Валюта: {{currency}}\n' +
            'Механика на проверке: {{mechanic}}\n\n' +
            'Проведи стресс-тест экономики: найди 3 потенциальных вектора дюпа/абуза прибыли и предложи конкретные механизмы вывода валюты.',
          updatedAt: '2026-12-12'
        }
      ],
      labSpaces: clone(LAB_SPACES),
      labs: createDefaultLabs()
    };
  }

  /* ------------------------------------------------------------------------
     Helpers: clone, ids, dates, normalization & v1 -> v2 migration
     ------------------------------------------------------------------------ */
  function clone(val) {
    if (val === null || typeof val !== 'object') return val;
    try {
      return JSON.parse(JSON.stringify(val));
    } catch (_) {
      return val;
    }
  }

  function todayIso() {
    try {
      return new Date().toISOString().slice(0, 10);
    } catch (_) {
      return '2026-12-22';
    }
  }

  function nowIso() {
    try {
      return new Date().toISOString();
    } catch (_) {
      return '2026-12-22T12:00:00Z';
    }
  }

  function makeId(prefix) {
    var rnd = Math.random().toString(36).slice(2, 7);
    return prefix + '-' + Date.now().toString(36) + '-' + rnd;
  }

  function slugifyId(input, fallbackPrefix) {
    var raw = String(input || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (raw) return raw.slice(0, 32);
    return makeId(fallbackPrefix || 'item');
  }

  function normalizeStringList(val) {
    if (Array.isArray(val)) {
      return val.map(function (x) { return String(x).trim(); }).filter(Boolean);
    }
    if (typeof val === 'string') {
      return val.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    }
    return [];
  }

  function normalizeArray(arr, fallback) {
    return Array.isArray(arr) ? arr : fallback;
  }

  function isValidInList(list, id) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return true;
    }
    return false;
  }

  function defaultMotifForAssetType(type) {
    switch (type) {
      case 'model': return 'totem';
      case 'sprite': return 'sprites';
      case 'texture': return 'pbr';
      case 'code': return 'code';
      case 'plugin': return 'plugin';
      case 'resourcepack': return 'resourcepack';
      case 'mod': return 'mod';
      case 'file': return 'file';
      case 'prompt': return 'prompt';
      case 'web': return 'web';
      case 'link': return 'webhook';
      case 'audio': return 'audio';
      case 'config': return 'code';
      default: return 'portal';
    }
  }

  function defaultColorForAssetType(type) {
    for (var i = 0; i < ASSET_TYPES.length; i++) {
      if (ASSET_TYPES[i].id === type) return ASSET_TYPES[i].color;
    }
    return '#7b68ee';
  }

  function defaultMotifForLabType(type) {
    switch (type) {
      case 'server': return 'server';
      case 'plugin': return 'plugin';
      case 'minigame': return 'minigame';
      case 'resourcepack': return 'resourcepack';
      case 'bot': return 'bot';
      case 'mechanic': return 'mechanic';
      case 'mod': return 'mod';
      default: return 'portal';
    }
  }

  function defaultMetaForLabType(type) {
    for (var i = 0; i < LAB_TYPES.length; i++) {
      if (LAB_TYPES[i].id === type) return LAB_TYPES[i];
    }
    return LAB_TYPES[LAB_TYPES.length - 1];
  }

  function defaultFormatForAssetType(type) {
    switch (type) {
      case 'texture': return '.png';
      case 'model': return '.bbmodel';
      case 'sprite': return '.png / .svg';
      case 'code': return '.js';
      case 'plugin': return '.jar';
      case 'resourcepack': return '.zip';
      case 'mod': return '.jar';
      case 'file': return '.png / .zip';
      case 'prompt': return '.md';
      case 'web': return '.html / .js';
      case 'link': return 'URL';
      case 'audio': return '.ogg';
      case 'config': return '.yml';
      default: return '.json';
    }
  }

  function mapLegacyAssetType(type, format, isLegacyMigration) {
    var raw = String(type || '').trim();
    if (LEGACY_ASSET_TYPE_MAP[raw]) return LEGACY_ASSET_TYPE_MAP[raw];
    if (raw === 'code' && isLegacyMigration) {
      var fmt = String(format || '').toLowerCase();
      if (fmt.indexOf('.yml') >= 0 || fmt.indexOf('.yaml') >= 0 || fmt.indexOf('.json') >= 0) {
        return 'config';
      }
      return 'code';
    }
    if (isValidInList(ASSET_TYPES, raw)) return raw;
    return 'file';
  }

  function isStorefrontBadge(badge) {
    var key = String(badge || '').toLowerCase().trim();
    return Boolean(key && STOREFRONT_BADGES[key]);
  }

  function normalizeAsset(a, isLegacyMigration) {
    var src = a && typeof a === 'object' ? a : {};
    var type = mapLegacyAssetType(src.type, src.format, Boolean(isLegacyMigration));
    var channel = src.channel || 'minecraft';
    var tags = normalizeStringList(src.tags);
    var status = isValidInList(ASSET_STATUSES, src.status) ? src.status : 'ready';
    var codeSnippet = typeof src.codeSnippet === 'string' ? src.codeSnippet : '';
    var onDisk = Boolean(src.onDisk);
    var hasSource = src.hasSource === undefined ? Boolean(onDisk || codeSnippet.trim()) : Boolean(src.hasSource);
    var pinned = src.pinned === undefined ? Boolean(src.featured) : Boolean(src.pinned);
    var formatStr = String(src.format || defaultFormatForAssetType(type)).trim();

    var previewUrl = typeof src.previewUrl === 'string' ? src.previewUrl.trim() : '';
    if (!previewUrl) {
      previewUrl = makePreviewSvg({
        motif: defaultMotifForAssetType(type),
        c1: defaultColorForAssetType(type),
        c2: '#38bdf8',
        tag: String(type).toUpperCase() + ' · ' + String(channel).toUpperCase(),
        sub: formatStr || 'RESOURCE'
      });
    }

    var badge = typeof src.badge === 'string' ? src.badge.trim() : '';
    if (isStorefrontBadge(badge)) {
      badge = String(formatStr || type).split('/')[0].trim();
    }

    return {
      id: src.id || makeId('ast'),
      title: String(src.title || 'Новый ресурс').trim(),
      type: type,
      channel: channel,
      author: String(src.author || 'Команда Laconio').trim(),
      version: String(src.version || '1.0.0').trim(),
      tags: tags,
      format: formatStr,
      style: String(src.style || 'Технический').trim(),
      status: status,
      hasSource: hasSource,
      pinned: pinned,
      previewUrl: previewUrl,
      description: String(src.description || '').trim(),
      codeSnippet: codeSnippet,
      externalUrl: typeof src.externalUrl === 'string' ? src.externalUrl.trim() : '',
      saved: Boolean(src.saved),
      onDisk: onDisk,
      collection: String(src.collection || 'Общая').trim(),
      updatedAt: src.updatedAt || todayIso(),
      featured: pinned,
      badge: badge
    };
  }

  function inferToolEmbedMode(src) {
    if (
      src.embedMode === 'split-ai' ||
      src.embedMode === 'iframe' ||
      src.embedMode === 'uri' ||
      src.embedMode === 'external'
    ) {
      return src.embedMode;
    }
    if (src.mode === 'builtin-ai' || src.id === 'tool-antigravity') return 'split-ai';
    if (src.mode === 'embed') return 'iframe';
    if (src.mode === 'uri') return 'uri';
    return 'external';
  }

  function modeFromEmbedMode(embedMode) {
    if (embedMode === 'split-ai') return 'builtin-ai';
    if (embedMode === 'iframe') return 'embed';
    if (embedMode === 'uri') return 'uri';
    return 'external';
  }

  function normalizeTool(t) {
    var src = t && typeof t === 'object' ? t : {};
    var embedMode = inferToolEmbedMode(src);
    var mode = modeFromEmbedMode(embedMode);
    var url = String(src.url || '').trim();
    var iframeUrl = String(src.iframeUrl || src.embedUrl || (embedMode === 'iframe' ? url : '')).trim();
    var supportsSplitScreen =
      src.supportsSplitScreen === undefined
        ? (embedMode === 'split-ai' || embedMode === 'iframe')
        : Boolean(src.supportsSplitScreen);
    var defaultNote =
      embedMode === 'split-ai'
        ? 'Открывается внутри Hub Laconio в режиме Fullscreen или Split-Screen.'
        : embedMode === 'iframe'
          ? 'Открывается внутри Hub Laconio. Если сервис ограничивает встраивание (X-Frame-Options / CSP), откройте его в новой вкладке.'
          : embedMode === 'uri'
            ? 'Запускает установленное локально приложение по URI-протоколу.'
            : 'Открывается в новой вкладке браузера.';

    return {
      id: src.id || makeId('tool'),
      name: String(src.name || 'Новая программа').trim(),
      category: String(src.category || 'Инструмент').trim(),
      mode: mode,
      embedMode: embedMode,
      url: url,
      embedUrl: iframeUrl,
      iframeUrl: iframeUrl,
      embedNote: String(src.embedNote || defaultNote).trim(),
      supportsSplitScreen: supportsSplitScreen,
      accentColor: String(src.accentColor || '#7b68ee').trim(),
      iconKey: String(src.iconKey || 'web').trim(),
      description: String(src.description || '').trim(),
      connected: src.connected === undefined ? true : Boolean(src.connected),
      pinned: Boolean(src.pinned)
    };
  }

  function normalizePrompt(p) {
    var src = p && typeof p === 'object' ? p : {};
    return {
      id: src.id || makeId('prm'),
      title: String(src.title || 'Новый промпт').trim(),
      category: String(src.category || 'Общее').trim(),
      agentId: String(src.agentId || 'agent-architect').trim(),
      model: String(src.model || 'Gemini 4 Neon').trim(),
      effort: String(src.effort || 'Medium').trim(),
      tags: normalizeStringList(src.tags),
      template: typeof src.template === 'string' ? src.template : '',
      description: String(src.description || '').trim(),
      updatedAt: src.updatedAt || todayIso()
    };
  }

  function normalizeLabSpace(sp) {
    var src = sp && typeof sp === 'object' ? sp : {};
    var id = String(src.id || slugifyId(src.name, 'space')).trim();
    var isDefault = id === 'general' || Boolean(src.isDefault);
    var memberRoles = normalizeStringList(src.memberRoles).map(function (r) { return r.toLowerCase(); });
    if (!memberRoles.length) {
      memberRoles = isDefault ? ['*'] : ['owner', 'admin', 'partner', 'lead_dev'];
    }
    var allowDirect = isDefault
      ? false
      : src.allowMemberDirectPublish === undefined
        ? !Boolean(src.requireModeration)
        : Boolean(src.allowMemberDirectPublish);
    var allowedPublishRoles = normalizeStringList(src.allowedPublishRoles).map(function (r) { return r.toLowerCase(); });
    if (isDefault || !allowDirect) {
      allowedPublishRoles = LAB_ADMIN_ROLES.slice();
    } else if (!allowedPublishRoles.length) {
      allowedPublishRoles = memberRoles.slice();
    }
    var moderatorRoles = normalizeStringList(src.moderatorRoles).map(function (r) { return r.toLowerCase(); });
    if (!moderatorRoles.length) {
      moderatorRoles = LAB_ADMIN_ROLES.slice();
    }
    return {
      id: id,
      name: String(src.name || 'Новое пространство Labs').trim(),
      shortName: String(src.shortName || src.name || id).trim(),
      description: String(src.description || '').trim(),
      icon: String(src.icon || (isDefault ? '🧪' : '🚀')).trim(),
      accentColor: String(src.accentColor || '#7b68ee').trim(),
      isDefault: isDefault,
      isPublic: isDefault ? true : Boolean(src.isPublic || memberRoles.indexOf('*') >= 0),
      requireModeration: isDefault ? true : !allowDirect,
      allowMemberDirectPublish: allowDirect,
      ownerId: String(src.ownerId || 'u-alexey').trim(),
      ownerName: String(src.ownerName || 'Команда Laconio').trim(),
      memberRoles: memberRoles,
      memberIds: normalizeStringList(src.memberIds),
      allowedPublishRoles: allowedPublishRoles,
      moderatorRoles: moderatorRoles,
      createdAt: src.createdAt || todayIso()
    };
  }

  function normalizeLabLink(link) {
    if (!link || typeof link !== 'object') return null;
    var url = String(link.url || '').trim();
    var label = String(link.label || url || 'Ссылка').trim();
    if (!url && !label) return null;
    return {
      label: label,
      url: url,
      kind: String(link.kind || 'docs').trim()
    };
  }

  function normalizeLabAttachment(att) {
    if (!att || typeof att !== 'object') return null;
    var name = String(att.name || att.filename || att.label || '').trim();
    var url = String(att.url || att.dataUrl || '').trim();
    if (!name && !url) return null;
    return {
      id: String(att.id || makeId('att')).trim(),
      name: name || 'Файл',
      url: url,
      size: typeof att.size === 'number' && Number.isFinite(att.size) ? att.size : (String(att.size || '').trim() || 0),
      mime: String(att.mime || att.type || '').trim(),
      kind: String(att.kind || 'file').trim()
    };
  }

  function normalizeCommentReactions(rawReactions) {
    if (!rawReactions || typeof rawReactions !== 'object' || Array.isArray(rawReactions)) {
      return {};
    }
    var out = {};
    var keys = Object.keys(rawReactions);
    for (var i = 0; i < keys.length; i++) {
      var emoji = String(keys[i] || '').trim();
      if (!emoji) continue;
      var users = normalizeStringList(rawReactions[keys[i]]);
      if (users.length) {
        var dedup = [];
        for (var j = 0; j < users.length; j++) {
          if (dedup.indexOf(users[j]) < 0) dedup.push(users[j]);
        }
        out[emoji] = dedup;
      }
    }
    return out;
  }

  function normalizeLabComment(c) {
    var src = c && typeof c === 'object' ? c : {};
    var text = String(src.text || '').trim();
    if (!text) return null;
    var out = {
      id: src.id || makeId('cmt'),
      authorId: String(src.authorId || 'u-unknown').trim(),
      authorName: String(src.authorName || 'Участник').trim(),
      authorRole: String(src.authorRole || 'member').toLowerCase().trim(),
      text: text,
      createdAt: src.createdAt || nowIso(),
      reactions: normalizeCommentReactions(src.reactions)
    };
    if (src.editedAt) {
      out.editedAt = String(src.editedAt).trim();
    }
    if (src.replyToId) {
      out.replyToId = String(src.replyToId).trim();
    }
    return out;
  }

  function isLegacyHubFlagItem(item) {
    if (!item || typeof item !== 'object') return false;
    var fk = String(item.flagKey || '').toLowerCase().trim();
    if (fk && LEGACY_HUB_FLAG_KEYS[fk]) return true;
    var id = String(item.id || '').toLowerCase().trim();
    if (id && (LEGACY_HUB_FLAG_KEYS[id] || LEGACY_HUB_FLAG_KEYS[id.replace(/^lab-/, '')])) return true;
    var titleKey = String(item.title || '').toLowerCase().trim();
    if (titleKey && LEGACY_HUB_FLAG_TITLES[titleKey]) return true;
    if (
      /^lab-00[1-6]$/.test(id) &&
      (!item.spaceId || !item.stage || !isValidInList(LAB_TYPES, item.type))
    ) {
      return true;
    }
    return false;
  }

  function normalizeLabItem(item) {
    var src = item && typeof item === 'object' ? item : {};
    var type = isValidInList(LAB_TYPES, src.type) ? src.type : 'other';
    var typeMeta = defaultMetaForLabType(type);
    var stage = isValidInList(LAB_STAGES, src.stage)
      ? src.stage
      : (src.tier && LEGACY_TIER_TO_STAGE[String(src.tier).toLowerCase().trim()]) || 'concept';
    var moderationStatus = isValidInList(LAB_MODERATION_STATUSES, src.moderationStatus)
      ? src.moderationStatus
      : 'approved';
    var accentColor = String(src.accentColor || src.flaskColor || typeMeta.color || '#7b68ee').trim();
    var icon = String(src.icon || typeMeta.icon || '🧪').trim();
    var links = Array.isArray(src.links)
      ? src.links.map(normalizeLabLink).filter(Boolean)
      : [];
    var attachments = Array.isArray(src.attachments)
      ? src.attachments.map(normalizeLabAttachment).filter(Boolean)
      : [];
    var comments = Array.isArray(src.comments)
      ? src.comments.map(normalizeLabComment).filter(Boolean)
      : [];
    var coverGradient = typeof src.coverGradient === 'string' ? src.coverGradient.trim() : '';
    var coverUrl = typeof src.coverUrl === 'string' ? src.coverUrl.trim() : '';
    if (!coverUrl) {
      coverUrl = makePreviewSvg({
        motif: defaultMotifForLabType(type),
        c1: accentColor,
        c2: '#38bdf8',
        tag: 'LABS · ' + String(typeMeta.shortLabel || type).toUpperCase(),
        sub: src.testServer ? String(src.testServer).split('·')[0].trim() : 'R&D'
      });
    }

    var summary = String(src.summary || '').trim();
    var rawDesc = String(src.description || '').trim();
    var rawDetails = String(src.details || '').trim();
    var description = rawDesc;
    if (!summary && rawDesc && rawDetails && rawDesc !== rawDetails) {
      // Preserve both v0.27.0 custom lab description (short) and details (long) without data loss
      summary = rawDesc;
      description = rawDetails;
    } else if (!description && rawDetails) {
      description = rawDetails;
    }
    if (!summary && description) {
      summary = description.length > 140 ? description.slice(0, 137) + '...' : description;
    }

    var out = {
      id: src.id || makeId('lab'),
      spaceId: String(src.spaceId || 'general').trim() || 'general',
      title: String(src.title || 'Новый эксперимент').trim(),
      type: type,
      stage: stage,
      moderationStatus: moderationStatus,
      moderationNote: String(src.moderationNote || '').trim(),
      summary: summary,
      description: description,
      howToLaunch: String(src.howToLaunch || '').trim(),
      testServer: String(src.testServer || '').trim(),
      links: links,
      attachments: attachments,
      coverUrl: coverUrl,
      coverGradient: coverGradient,
      icon: icon,
      accentColor: accentColor,
      authorId: String(src.authorId || 'u-alexey').trim(),
      authorName: String(src.authorName || 'Команда Laconio').trim(),
      authorRole: String(src.authorRole || 'owner').toLowerCase().trim(),
      createdAt: src.createdAt || nowIso(),
      updatedAt: src.updatedAt || nowIso(),
      tags: normalizeStringList(src.tags),
      comments: comments
    };
    if (src.moderatedBy) out.moderatedBy = String(src.moderatedBy).trim();
    if (src.moderatedAt) out.moderatedAt = String(src.moderatedAt).trim();
    return out;
  }

  function mergeSeedToolsOnMigration(rawTools, defaultTools) {
    var byId = {};
    for (var i = 0; i < defaultTools.length; i++) {
      byId[defaultTools[i].id] = defaultTools[i];
    }
    var seen = {};
    var result = [];
    var list = Array.isArray(rawTools) ? rawTools : [];
    for (var j = 0; j < list.length; j++) {
      var t = list[j];
      if (!t || typeof t !== 'object') continue;
      var def = t.id && byId[t.id] ? byId[t.id] : null;
      var merged = def
        ? Object.assign({}, def, t, {
            embedMode: def.embedMode,
            iframeUrl: t.iframeUrl || t.embedUrl || def.iframeUrl,
            embedUrl: t.iframeUrl || t.embedUrl || def.iframeUrl,
            embedNote: t.embedNote || def.embedNote,
            supportsSplitScreen: def.supportsSplitScreen
          })
        : t;
      var normalized = normalizeTool(merged);
      if (seen[normalized.id]) continue;
      seen[normalized.id] = true;
      result.push(normalized);
    }
    for (var k = 0; k < defaultTools.length; k++) {
      if (!seen[defaultTools[k].id]) {
        result.push(normalizeTool(defaultTools[k]));
      }
    }
    return result;
  }

  function mergeSeedAssetsOnMigration(rawAssets, defaultAssets) {
    var list = Array.isArray(rawAssets) ? rawAssets : [];
    var seen = {};
    var result = [];
    for (var i = 0; i < list.length; i++) {
      if (!list[i] || typeof list[i] !== 'object') continue;
      var normalized = normalizeAsset(list[i], true);
      if (seen[normalized.id]) continue;
      seen[normalized.id] = true;
      result.push(normalized);
    }
    for (var j = 0; j < defaultAssets.length; j++) {
      if (!seen[defaultAssets[j].id]) {
        result.push(normalizeAsset(defaultAssets[j], false));
      }
    }
    return result;
  }

  function mergeLabItemsDedup(primaryList, extraList) {
    var seen = {};
    var out = [];
    var lists = [primaryList || [], extraList || []];
    for (var li = 0; li < lists.length; li++) {
      var arr = lists[li];
      for (var i = 0; i < arr.length; i++) {
        var item = normalizeLabItem(arr[i]);
        if (seen[item.id]) continue;
        seen[item.id] = true;
        out.push(item);
      }
    }
    return out;
  }

  function needsStateMigrationOrRepair(raw) {
    if (!raw || typeof raw !== 'object') return true;
    if (!raw.version || Number(raw.version) < SCHEMA_VERSION) return true;
    if (!Array.isArray(raw.labSpaces) || !raw.labSpaces.length) return true;
    if (!raw.labSpaces.some(function (s) { return s && s.id === 'general'; })) return true;
    if (Array.isArray(raw.labs) && raw.labs.some(isLegacyHubFlagItem)) return true;
    if (Array.isArray(raw.assets)) {
      for (var i = 0; i < raw.assets.length; i++) {
        var a = raw.assets[i];
        if (!a || typeof a !== 'object') return true;
        if (LEGACY_ASSET_TYPE_MAP[a.type] || isStorefrontBadge(a.badge)) return true;
      }
    }
    if (Array.isArray(raw.tools)) {
      for (var j = 0; j < raw.tools.length; j++) {
        if (raw.tools[j] && !raw.tools[j].embedMode) return true;
      }
    }
    return false;
  }

  function normalizeState(raw) {
    var defaults = createDefaultState();
    if (!raw || typeof raw !== 'object') return defaults;

    var isLegacyV1 = !raw.version || Number(raw.version) < SCHEMA_VERSION;
    var hasLegacyAssets = Array.isArray(raw.assets) && raw.assets.some(function (a) {
      return a && (LEGACY_ASSET_TYPE_MAP[a.type] || isStorefrontBadge(a.badge));
    });
    var hasLegacyTools = Array.isArray(raw.tools) && raw.tools.some(function (t) {
      return t && !t.embedMode;
    });

    var assets = (isLegacyV1 || hasLegacyAssets)
      ? mergeSeedAssetsOnMigration(raw.assets, defaults.assets)
      : normalizeArray(raw.assets, defaults.assets).map(function (a) { return normalizeAsset(a, false); });

    var tools = (isLegacyV1 || hasLegacyTools)
      ? mergeSeedToolsOnMigration(raw.tools, defaults.tools)
      : normalizeArray(raw.tools, defaults.tools).map(normalizeTool);

    var incomingSpaces = Array.isArray(raw.labSpaces) && raw.labSpaces.length
      ? raw.labSpaces.map(normalizeLabSpace)
      : defaults.labSpaces.map(normalizeLabSpace);

    // Deduplicate spaces by id and ensure default "general" space always exists at index 0
    var seenSpaces = {};
    var rawSpaces = [];
    for (var si = 0; si < incomingSpaces.length; si++) {
      var sp = incomingSpaces[si];
      if (seenSpaces[sp.id]) continue;
      seenSpaces[sp.id] = true;
      rawSpaces.push(sp);
    }
    var generalIdx = -1;
    for (var gi = 0; gi < rawSpaces.length; gi++) {
      if (rawSpaces[gi].id === 'general') {
        generalIdx = gi;
        break;
      }
    }
    if (generalIdx < 0) {
      rawSpaces.unshift(normalizeLabSpace(LAB_SPACES[0]));
      seenSpaces.general = true;
    } else if (generalIdx > 0) {
      var gen = rawSpaces.splice(generalIdx, 1)[0];
      rawSpaces.unshift(gen);
    }

    var rawLabs = Array.isArray(raw.labs) ? raw.labs : [];
    var hadLegacyHubFlags = rawLabs.some(isLegacyHubFlagItem);
    var nonLegacyLabs = rawLabs.filter(function (l) { return l && typeof l === 'object' && !isLegacyHubFlagItem(l); });
    var labs;
    if (isLegacyV1 || hadLegacyHubFlags) {
      // Cleanly replace legacy Hub-UI flag seeds with R&D Labs defaults while preserving any custom user-created entries
      labs = mergeLabItemsDedup(defaults.labs, nonLegacyLabs);
    } else if (!Array.isArray(raw.labs)) {
      labs = defaults.labs.map(normalizeLabItem);
    } else {
      labs = mergeLabItemsDedup(nonLegacyLabs, []);
    }

    // Re-home any lab items referencing a non-existent space into 'general'
    for (var li = 0; li < labs.length; li++) {
      if (!seenSpaces[labs[li].spaceId]) {
        labs[li].spaceId = 'general';
      }
    }

    return {
      version: SCHEMA_VERSION,
      assets: assets,
      tools: tools,
      exportSettings: Object.assign({}, defaults.exportSettings, raw.exportSettings || {}),
      agents: normalizeArray(raw.agents, defaults.agents).map(function (ag) {
        return Object.assign(
          {
            id: makeId('agent'),
            name: 'Новый агент',
            role: 'Помощник',
            model: 'Gemini 4 Neon',
            effort: 'Medium',
            accentColor: '#7b68ee',
            systemHint: '',
            description: ''
          },
          ag || {}
        );
      }),
      prompts: normalizeArray(raw.prompts, defaults.prompts).map(normalizePrompt),
      labSpaces: rawSpaces,
      labs: labs
    };
  }

  /* ------------------------------------------------------------------------
     Storage Engine
     ------------------------------------------------------------------------ */
  var _cache = null;

  function readFromStorage() {
    try {
      if (typeof localStorage === 'undefined') return createDefaultState();
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        var seed = createDefaultState();
        writeToStorage(seed);
        return seed;
      }
      var parsed = JSON.parse(raw);
      var needsWrite = needsStateMigrationOrRepair(parsed);
      var normalized = normalizeState(parsed);
      if (needsWrite) {
        writeToStorage(normalized);
      }
      return normalized;
    } catch (_) {
      var fallback = createDefaultState();
      writeToStorage(fallback);
      return fallback;
    }
  }

  function writeToStorage(stateObj) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stateObj));
      }
    } catch (err) {
      if (typeof console !== 'undefined' && console.warn) {
        console.warn('[LaconioStudioData] localStorage write failed:', err);
      }
    }
  }

  function ensureState() {
    if (!_cache) {
      _cache = readFromStorage();
    }
    return _cache;
  }

  function dispatchLabsEvent() {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      try {
        var st = ensureState();
        window.dispatchEvent(
          new CustomEvent('laconio:studio-labs-updated', {
            detail: { flags: {}, labs: clone(st.labs), labSpaces: clone(st.labSpaces) }
          })
        );
      } catch (_) {}
    }
  }

  /* ------------------------------------------------------------------------
     Role & Space Permission Helpers (aligned with Hub Laconio data.js & auth-core.js)
     ------------------------------------------------------------------------ */
  function hasAnyRole(userRoles, allowedRoles) {
    if (!Array.isArray(allowedRoles) || !allowedRoles.length) return false;
    if (allowedRoles.indexOf('*') >= 0) return true;
    var uRoles = Array.isArray(userRoles) ? userRoles : [];
    for (var i = 0; i < uRoles.length; i++) {
      if (allowedRoles.indexOf(uRoles[i]) >= 0) return true;
    }
    return false;
  }

  function normalizeUserContext(userOrRole) {
    if (!userOrRole) {
      return { id: '', name: 'Участник', role: 'guest', roles: ['guest'], isOwner: false, perms: {} };
    }
    if (typeof userOrRole === 'string') {
      var r = userOrRole.toLowerCase().trim() || 'guest';
      return {
        id: '',
        name: r,
        role: r,
        roles: [r],
        isOwner: r === 'owner',
        perms: {}
      };
    }
    var primaryRole = String(userOrRole.roleId || userOrRole.role || 'member').toLowerCase().trim() || 'member';
    var rolesSet = [primaryRole];
    var extras = [];
    if (Array.isArray(userOrRole.extraRoleIds)) extras = extras.concat(userOrRole.extraRoleIds);
    if (Array.isArray(userOrRole.roles)) extras = extras.concat(userOrRole.roles);
    for (var i = 0; i < extras.length; i++) {
      var er = String(extras[i] || '').toLowerCase().trim();
      if (er && rolesSet.indexOf(er) < 0) rolesSet.push(er);
    }
    return {
      id: String(userOrRole.id || userOrRole.userId || userOrRole.accountId || '').trim(),
      name: String(userOrRole.name || userOrRole.displayName || userOrRole.username || 'Участник').trim(),
      role: primaryRole,
      roles: rolesSet,
      isOwner: Boolean(userOrRole.isOwner || rolesSet.indexOf('owner') >= 0),
      perms: userOrRole.perms && typeof userOrRole.perms === 'object' ? userOrRole.perms : {}
    };
  }

  function resolveSpaceObj(spaceOrId) {
    if (!spaceOrId) return null;
    if (typeof spaceOrId === 'object') return spaceOrId;
    var st = ensureState();
    for (var i = 0; i < st.labSpaces.length; i++) {
      if (st.labSpaces[i].id === spaceOrId) return st.labSpaces[i];
    }
    return null;
  }

  function isLabsAdmin(userOrRole) {
    var u = normalizeUserContext(userOrRole);
    if (u.isOwner) return true;
    if (u.perms && (u.perms.admin || (u.perms.manageServer && u.perms.manageWorkspace))) return true;
    return hasAnyRole(u.roles, LAB_ADMIN_ROLES);
  }

  function canCreateLabSpace(userOrRole) {
    return isLabsAdmin(userOrRole);
  }

  function canAccessLabSpace(spaceOrId, userOrRole) {
    var sp = resolveSpaceObj(spaceOrId);
    if (!sp) return false;
    if (sp.isDefault || sp.isPublic) return true;
    var u = normalizeUserContext(userOrRole);
    if (isLabsAdmin(u)) return true;
    if (sp.ownerId && u.id && sp.ownerId === u.id) return true;
    if (hasAnyRole(u.roles, sp.memberRoles)) return true;
    var ids = Array.isArray(sp.memberIds) ? sp.memberIds : [];
    if (u.id && ids.indexOf(u.id) >= 0) return true;
    return false;
  }

  function canModerateLabSpace(spaceOrId, userOrRole) {
    var sp = resolveSpaceObj(spaceOrId);
    if (!sp) return isLabsAdmin(userOrRole);
    var u = normalizeUserContext(userOrRole);
    if (isLabsAdmin(u)) return true;
    if (sp.ownerId && u.id && sp.ownerId === u.id) return true;
    var modRoles = Array.isArray(sp.moderatorRoles) ? sp.moderatorRoles : LAB_ADMIN_ROLES;
    return hasAnyRole(u.roles, modRoles);
  }

  function canPublishInLabSpace(spaceOrId, userOrRole) {
    var sp = resolveSpaceObj(spaceOrId);
    if (!sp) return false;
    var u = normalizeUserContext(userOrRole);
    if (canModerateLabSpace(sp, u)) return true;
    // Default / moderated space never permits direct publishing by non-moderators
    if (sp.isDefault || sp.requireModeration || !sp.allowMemberDirectPublish) {
      return false;
    }
    if (!canAccessLabSpace(sp, u)) return false;
    if (hasAnyRole(u.roles, sp.allowedPublishRoles)) return true;
    var ids = Array.isArray(sp.memberIds) ? sp.memberIds : [];
    if (u.id && ids.indexOf(u.id) >= 0) return true;
    return false;
  }

  function canEditLabItem(item, userOrRole) {
    if (!item || typeof item !== 'object') return false;
    var u = normalizeUserContext(userOrRole);
    if (canModerateLabSpace(item.spaceId || 'general', u)) return true;
    if (u.id && item.authorId && item.authorId === u.id) return true;
    return false;
  }

  function canEditLabComment(labOrId, comment, userOrRole) {
    if (!comment || typeof comment !== 'object') return false;
    var u = normalizeUserContext(userOrRole);
    if (u.id && comment.authorId && comment.authorId === u.id) return true;
    var item = typeof labOrId === 'object' ? labOrId : getLabItem(labOrId);
    if (item && canModerateLabSpace(item.spaceId || 'general', u)) return true;
    return false;
  }

  function canDeleteLabComment(labOrId, comment, userOrRole) {
    return canEditLabComment(labOrId, comment, userOrRole);
  }

  function getAccessibleLabSpaces(userOrRole) {
    var st = ensureState();
    return clone(
      st.labSpaces.filter(function (sp) {
        return canAccessLabSpace(sp, userOrRole);
      })
    );
  }

  function getPendingModerationCount(spaceId) {
    var st = ensureState();
    var count = 0;
    for (var i = 0; i < st.labs.length; i++) {
      var item = st.labs[i];
      if (item.moderationStatus !== 'pending_review') continue;
      if (spaceId && item.spaceId !== spaceId) continue;
      count += 1;
    }
    return count;
  }

  /* ------------------------------------------------------------------------
     Public CRUD API
     ------------------------------------------------------------------------ */
  function getState() {
    return clone(ensureState());
  }

  function saveState(next) {
    _cache = normalizeState(next);
    writeToStorage(_cache);
    applyLabsFlags();
    return clone(_cache);
  }

  function resetToDefaults() {
    _cache = createDefaultState();
    writeToStorage(_cache);
    applyLabsFlags();
    return clone(_cache);
  }

  /* --- Warehouse Assets --- */
  function sortAssets(list, sortBy) {
    var arr = Array.isArray(list) ? list.slice() : [];
    var mode = String(sortBy || 'newest').toLowerCase().trim();
    var typeOrder = {};
    for (var i = 0; i < ASSET_TYPES.length; i++) {
      typeOrder[ASSET_TYPES[i].id] = i;
    }
    arr.sort(function (a, b) {
      if (mode === 'title') {
        return String(a.title || '').localeCompare(String(b.title || ''), 'ru');
      }
      if (mode === 'type') {
        var ta = typeOrder[a.type] === undefined ? 99 : typeOrder[a.type];
        var tb = typeOrder[b.type] === undefined ? 99 : typeOrder[b.type];
        if (ta !== tb) return ta - tb;
        return String(a.title || '').localeCompare(String(b.title || ''), 'ru');
      }
      if (mode === 'pinned') {
        var pa = a.pinned ? 1 : 0;
        var pb = b.pinned ? 1 : 0;
        if (pa !== pb) return pb - pa;
      }
      // Default / tie-breaker: newest updatedAt descending, then title ascending
      var da = String(a.updatedAt || '');
      var db = String(b.updatedAt || '');
      if (da !== db) return db.localeCompare(da);
      return String(a.title || '').localeCompare(String(b.title || ''), 'ru');
    });
    return arr;
  }

  function getAssets(filters) {
    var st = ensureState();
    var f = filters && typeof filters === 'object' ? filters : {};
    var q = f.search ? String(f.search).toLowerCase().trim() : '';
    var scope = String(f.scope || 'all').toLowerCase().trim();
    var filtered = st.assets.filter(function (a) {
      if (scope === 'ready' && a.status !== 'ready') return false;
      if (scope === 'with_source' && !a.hasSource && !a.onDisk && !String(a.codeSnippet || '').trim()) return false;
      if (scope === 'pinned' && !a.pinned) return false;
      if (scope === 'saved' && !a.saved) return false;
      if (scope === 'disk' && !a.onDisk) return false;
      if (f.type && f.type !== 'all' && a.type !== f.type) return false;
      if (f.channel && f.channel !== 'all' && a.channel !== f.channel) return false;
      if (f.status && f.status !== 'all' && a.status !== f.status) return false;
      if (f.collection && f.collection !== 'all' && a.collection !== f.collection) return false;
      if (f.style && f.style !== 'all' && a.style !== f.style) return false;
      if (f.format && f.format !== 'all' && String(a.format || '').toLowerCase().indexOf(String(f.format).toLowerCase()) < 0) return false;
      if (q) {
        var hay = (
          a.title + ' ' +
          a.description + ' ' +
          a.author + ' ' +
          a.format + ' ' +
          a.collection + ' ' +
          a.type + ' ' +
          a.channel + ' ' +
          (a.tags || []).join(' ')
        ).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    return clone(sortAssets(filtered, f.sort || 'newest'));
  }

  function upsertAsset(asset) {
    var st = ensureState();
    var incoming = asset && typeof asset === 'object' ? asset : {};
    var idx = -1;
    if (incoming.id) {
      for (var i = 0; i < st.assets.length; i++) {
        if (st.assets[i].id === incoming.id) {
          idx = i;
          break;
        }
      }
    }
    var merged;
    if (idx >= 0) {
      merged = normalizeAsset(Object.assign({}, st.assets[idx], incoming, { updatedAt: todayIso() }), false);
      st.assets[idx] = merged;
    } else {
      merged = normalizeAsset(Object.assign({}, incoming, { updatedAt: incoming.updatedAt || todayIso() }), false);
      st.assets.unshift(merged);
    }
    writeToStorage(st);
    return clone(merged);
  }

  function deleteAsset(id) {
    var st = ensureState();
    var before = st.assets.length;
    st.assets = st.assets.filter(function (a) { return a.id !== id; });
    if (st.assets.length !== before) {
      writeToStorage(st);
      return true;
    }
    return false;
  }

  function toggleAssetSaved(id) {
    var st = ensureState();
    for (var i = 0; i < st.assets.length; i++) {
      if (st.assets[i].id === id) {
        st.assets[i].saved = !st.assets[i].saved;
        writeToStorage(st);
        return clone(st.assets[i]);
      }
    }
    return null;
  }

  function toggleAssetPinned(id) {
    var st = ensureState();
    for (var i = 0; i < st.assets.length; i++) {
      if (st.assets[i].id === id) {
        var nextVal = !st.assets[i].pinned;
        st.assets[i].pinned = nextVal;
        st.assets[i].featured = nextVal;
        writeToStorage(st);
        return clone(st.assets[i]);
      }
    }
    return null;
  }

  /* --- Tools --- */
  function upsertTool(tool) {
    var st = ensureState();
    var incoming = tool && typeof tool === 'object' ? tool : {};
    var idx = -1;
    if (incoming.id) {
      for (var i = 0; i < st.tools.length; i++) {
        if (st.tools[i].id === incoming.id) {
          idx = i;
          break;
        }
      }
    }
    var merged;
    if (idx >= 0) {
      merged = normalizeTool(Object.assign({}, st.tools[idx], incoming));
      st.tools[idx] = merged;
    } else {
      merged = normalizeTool(incoming);
      st.tools.push(merged);
    }
    writeToStorage(st);
    return clone(merged);
  }

  function deleteTool(id) {
    var st = ensureState();
    var before = st.tools.length;
    st.tools = st.tools.filter(function (t) { return t.id !== id; });
    if (st.tools.length !== before) {
      writeToStorage(st);
      return true;
    }
    return false;
  }

  /* --- Prompts --- */
  function upsertPrompt(prompt) {
    var st = ensureState();
    var incoming = prompt && typeof prompt === 'object' ? prompt : {};
    var idx = -1;
    if (incoming.id) {
      for (var i = 0; i < st.prompts.length; i++) {
        if (st.prompts[i].id === incoming.id) {
          idx = i;
          break;
        }
      }
    }
    var merged;
    if (idx >= 0) {
      merged = normalizePrompt(Object.assign({}, st.prompts[idx], incoming, { updatedAt: todayIso() }));
      st.prompts[idx] = merged;
    } else {
      merged = normalizePrompt(Object.assign({}, incoming, { updatedAt: incoming.updatedAt || todayIso() }));
      st.prompts.unshift(merged);
    }
    writeToStorage(st);
    return clone(merged);
  }

  function deletePrompt(id) {
    var st = ensureState();
    var before = st.prompts.length;
    st.prompts = st.prompts.filter(function (p) { return p.id !== id; });
    if (st.prompts.length !== before) {
      writeToStorage(st);
      return true;
    }
    return false;
  }

  /* --- Labs Spaces --- */
  function getLabSpaces() {
    return clone(ensureState().labSpaces);
  }

  function getLabSpace(spaceId) {
    var sp = resolveSpaceObj(spaceId);
    return sp ? clone(sp) : null;
  }

  function upsertLabSpace(space, actor) {
    var st = ensureState();
    var incoming = space && typeof space === 'object' ? space : {};
    var idx = -1;
    if (incoming.id) {
      for (var i = 0; i < st.labSpaces.length; i++) {
        if (st.labSpaces[i].id === incoming.id) {
          idx = i;
          break;
        }
      }
    }
    var actorCtx = actor ? normalizeUserContext(actor) : null;
    var merged;
    if (idx >= 0) {
      var prev = st.labSpaces[idx];
      var patch = Object.assign({}, prev, incoming);
      // Preserve existing space owner unless explicitly changed
      if (!incoming.ownerId) {
        patch.ownerId = prev.ownerId;
        patch.ownerName = prev.ownerName;
      }
      // If toggling direct publish ON without explicitly specifying allowedPublishRoles, sync with memberRoles
      if (incoming.allowMemberDirectPublish === true && incoming.allowedPublishRoles === undefined) {
        patch.allowedPublishRoles = normalizeStringList(patch.memberRoles);
      }
      merged = normalizeLabSpace(patch);
      st.labSpaces[idx] = merged;
    } else {
      var candidateId = incoming.id ? String(incoming.id).trim() : slugifyId(incoming.name, 'space');
      var baseId = candidateId;
      var suffix = 2;
      while (st.labSpaces.some(function (s) { return s.id === candidateId; })) {
        candidateId = baseId + '-' + suffix;
        suffix += 1;
      }
      merged = normalizeLabSpace(
        Object.assign({}, incoming, {
          id: candidateId,
          ownerId: incoming.ownerId || (actorCtx && actorCtx.id) || 'u-alexey',
          ownerName: incoming.ownerName || (actorCtx && actorCtx.name) || 'Команда Laconio',
          createdAt: incoming.createdAt || todayIso()
        })
      );
      st.labSpaces.push(merged);
    }
    writeToStorage(st);
    dispatchLabsEvent();
    return clone(merged);
  }

  function deleteLabSpace(spaceId) {
    if (!spaceId || spaceId === 'general') return false;
    var st = ensureState();
    var before = st.labSpaces.length;
    st.labSpaces = st.labSpaces.filter(function (s) { return s.id !== spaceId; });
    if (st.labSpaces.length !== before) {
      // Safely re-home items from deleted space into general
      for (var i = 0; i < st.labs.length; i++) {
        if (st.labs[i].spaceId === spaceId) {
          st.labs[i].spaceId = 'general';
        }
      }
      writeToStorage(st);
      dispatchLabsEvent();
      return true;
    }
    return false;
  }

  /* --- Labs Items (Experimental Game/Project Features) --- */
  function getLabItems(filters) {
    var st = ensureState();
    var f = filters && typeof filters === 'object' ? filters : {};
    var q = f.search ? String(f.search).toLowerCase().trim() : '';
    var list = st.labs.filter(function (item) {
      if (f.spaceId && f.spaceId !== 'all' && item.spaceId !== f.spaceId) return false;
      if (f.type && f.type !== 'all' && item.type !== f.type) return false;
      if (f.stage && f.stage !== 'all' && item.stage !== f.stage) return false;
      if (f.moderationStatus && f.moderationStatus !== 'all' && item.moderationStatus !== f.moderationStatus) return false;
      if (q) {
        var hay = (
          item.title + ' ' +
          item.summary + ' ' +
          item.description + ' ' +
          item.testServer + ' ' +
          item.authorName + ' ' +
          (item.tags || []).join(' ')
        ).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    return clone(list);
  }

  function getLabItem(labId) {
    var st = ensureState();
    for (var i = 0; i < st.labs.length; i++) {
      if (st.labs[i].id === labId) return clone(st.labs[i]);
    }
    return null;
  }

  function upsertLabItem(item, actor) {
    var st = ensureState();
    var incoming = item && typeof item === 'object' ? item : {};
    var idx = -1;
    if (incoming.id) {
      for (var i = 0; i < st.labs.length; i++) {
        if (st.labs[i].id === incoming.id) {
          idx = i;
          break;
        }
      }
    }

    var targetSpaceId = incoming.spaceId || (idx >= 0 ? st.labs[idx].spaceId : 'general') || 'general';
    if (!resolveSpaceObj(targetSpaceId)) {
      targetSpaceId = 'general';
    }
    var merged;

    if (idx >= 0) {
      var existing = st.labs[idx];
      var nextModStatus = incoming.moderationStatus !== undefined ? incoming.moderationStatus : existing.moderationStatus;
      if (actor && !canPublishInLabSpace(targetSpaceId, actor)) {
        // Non-publisher moving item to another space or trying to self-approve must go through moderation
        if (targetSpaceId !== existing.spaceId) {
          nextModStatus = 'pending_review';
        } else if (nextModStatus === 'approved' && existing.moderationStatus !== 'approved') {
          nextModStatus = 'pending_review';
        }
      }
      merged = normalizeLabItem(
        Object.assign({}, existing, incoming, {
          spaceId: targetSpaceId,
          moderationStatus: nextModStatus,
          updatedAt: nowIso()
        })
      );
      st.labs[idx] = merged;
    } else {
      var modStatus;
      if (actor) {
        if (canPublishInLabSpace(targetSpaceId, actor)) {
          modStatus = isValidInList(LAB_MODERATION_STATUSES, incoming.moderationStatus)
            ? incoming.moderationStatus
            : 'approved';
        } else {
          // Enforce moderation queue for non-publishers (e.g. regular members in General space)
          modStatus = 'pending_review';
        }
      } else if (isValidInList(LAB_MODERATION_STATUSES, incoming.moderationStatus)) {
        modStatus = incoming.moderationStatus;
      } else {
        var sp = resolveSpaceObj(targetSpaceId);
        modStatus = sp && !sp.isDefault && sp.allowMemberDirectPublish ? 'approved' : 'pending_review';
      }
      var actorCtx = actor ? normalizeUserContext(actor) : null;
      merged = normalizeLabItem(
        Object.assign({}, incoming, {
          id: incoming.id || makeId('lab'),
          spaceId: targetSpaceId,
          moderationStatus: modStatus,
          authorId: incoming.authorId || (actorCtx && actorCtx.id) || 'u-alexey',
          authorName: incoming.authorName || (actorCtx && actorCtx.name) || 'Команда Laconio',
          authorRole: incoming.authorRole || (actorCtx && actorCtx.role) || 'member',
          createdAt: incoming.createdAt || nowIso(),
          updatedAt: nowIso()
        })
      );
      st.labs.unshift(merged);
    }

    writeToStorage(st);
    dispatchLabsEvent();
    return clone(merged);
  }

  function addLabExperiment(exp, actor) {
    return upsertLabItem(exp, actor);
  }

  function deleteLabItem(labId) {
    var st = ensureState();
    var before = st.labs.length;
    st.labs = st.labs.filter(function (l) { return l.id !== labId; });
    if (st.labs.length !== before) {
      writeToStorage(st);
      dispatchLabsEvent();
      return true;
    }
    return false;
  }

  function moderateLabItem(labId, decision, note, moderator) {
    if (!isValidInList(LAB_MODERATION_STATUSES, decision)) return null;
    var st = ensureState();
    for (var i = 0; i < st.labs.length; i++) {
      if (st.labs[i].id === labId) {
        if (moderator && !canModerateLabSpace(st.labs[i].spaceId || 'general', moderator)) {
          return null;
        }
        st.labs[i].moderationStatus = decision;
        if (note !== undefined) {
          st.labs[i].moderationNote = String(note || '').trim();
        }
        st.labs[i].updatedAt = nowIso();
        if (moderator) {
          var m = normalizeUserContext(moderator);
          st.labs[i].moderatedBy = m.name;
          st.labs[i].moderatedAt = nowIso();
        }
        writeToStorage(st);
        dispatchLabsEvent();
        return clone(st.labs[i]);
      }
    }
    return null;
  }

  function setLabItemStage(labId, stage) {
    if (!isValidInList(LAB_STAGES, stage)) return null;
    var st = ensureState();
    for (var i = 0; i < st.labs.length; i++) {
      if (st.labs[i].id === labId) {
        st.labs[i].stage = stage;
        st.labs[i].updatedAt = nowIso();
        writeToStorage(st);
        dispatchLabsEvent();
        return clone(st.labs[i]);
      }
    }
    return null;
  }

  /* --- Labs Forum Comments --- */
  function addLabComment(labId, comment) {
    var st = ensureState();
    var normalized = normalizeLabComment(comment);
    if (!normalized) return null;
    for (var i = 0; i < st.labs.length; i++) {
      if (st.labs[i].id === labId) {
        if (!Array.isArray(st.labs[i].comments)) st.labs[i].comments = [];
        st.labs[i].comments.push(normalized);
        st.labs[i].updatedAt = nowIso();
        writeToStorage(st);
        dispatchLabsEvent();
        return clone(normalized);
      }
    }
    return null;
  }

  function editLabComment(labId, commentId, newText, actor) {
    var text = String(newText || '').trim();
    if (!text) return null;
    var st = ensureState();
    for (var i = 0; i < st.labs.length; i++) {
      if (st.labs[i].id === labId && Array.isArray(st.labs[i].comments)) {
        for (var j = 0; j < st.labs[i].comments.length; j++) {
          var c = st.labs[i].comments[j];
          if (c.id === commentId) {
            if (actor && !canEditLabComment(st.labs[i], c, actor)) {
              return null;
            }
            c.text = text;
            c.editedAt = nowIso();
            st.labs[i].updatedAt = nowIso();
            writeToStorage(st);
            dispatchLabsEvent();
            return clone(c);
          }
        }
      }
    }
    return null;
  }

  function toggleLabCommentReaction(labId, commentId, emoji, actor) {
    var em = String(emoji || '').trim();
    if (!em) return null;
    var u = normalizeUserContext(actor);
    var userKey = u.id || u.name || 'anon';
    var st = ensureState();
    for (var i = 0; i < st.labs.length; i++) {
      if (st.labs[i].id === labId && Array.isArray(st.labs[i].comments)) {
        for (var j = 0; j < st.labs[i].comments.length; j++) {
          var c = st.labs[i].comments[j];
          if (c.id === commentId) {
            if (!c.reactions || typeof c.reactions !== 'object') c.reactions = {};
            var list = Array.isArray(c.reactions[em]) ? c.reactions[em].slice() : [];
            var pos = list.indexOf(userKey);
            if (pos >= 0) {
              list.splice(pos, 1);
            } else {
              list.push(userKey);
            }
            if (list.length) {
              c.reactions[em] = list;
            } else {
              delete c.reactions[em];
            }
            writeToStorage(st);
            dispatchLabsEvent();
            return clone(c);
          }
        }
      }
    }
    return null;
  }

  function deleteLabComment(labId, commentId, actor) {
    var st = ensureState();
    for (var i = 0; i < st.labs.length; i++) {
      if (st.labs[i].id === labId && Array.isArray(st.labs[i].comments)) {
        var target = null;
        for (var j = 0; j < st.labs[i].comments.length; j++) {
          if (st.labs[i].comments[j].id === commentId) {
            target = st.labs[i].comments[j];
            break;
          }
        }
        if (!target) return false;
        if (actor && !canDeleteLabComment(st.labs[i], target, actor)) {
          return false;
        }
        st.labs[i].comments = st.labs[i].comments.filter(function (c) { return c.id !== commentId; });
        writeToStorage(st);
        dispatchLabsEvent();
        return true;
      }
    }
    return false;
  }

  /* --- Export Settings & Legacy Compatibility Shims --- */
  function updateExportSettings(patch) {
    var st = ensureState();
    st.exportSettings = Object.assign({}, st.exportSettings, patch || {});
    writeToStorage(st);
    return clone(st.exportSettings);
  }

  // Legacy shims kept so app.js boot hook never fails; cleans up old Hub UI flag attributes
  function toggleLab(labId) {
    return getLabItem(labId);
  }

  function isLabEnabled() {
    return false;
  }

  function applyLabsFlags() {
    var rootEl = typeof document !== 'undefined' ? document.documentElement : null;
    if (rootEl && rootEl.attributes) {
      var toRemove = [];
      for (var i = 0; i < rootEl.attributes.length; i++) {
        var attrName = rootEl.attributes[i].name;
        if (attrName && attrName.indexOf('data-studio-lab-') === 0) {
          toRemove.push(attrName);
        }
      }
      for (var j = 0; j < toRemove.length; j++) {
        rootEl.removeAttribute(toRemove[j]);
      }
    }
    dispatchLabsEvent();
    return {};
  }

  /* ------------------------------------------------------------------------
     Image Preview Compression Utility (Canvas -> WebP/JPEG data URL)
     ------------------------------------------------------------------------ */
  function compressImageFile(file, maxWidth, quality) {
    var targetWidth = typeof maxWidth === 'number' && maxWidth > 32 ? maxWidth : 640;
    var targetQuality = typeof quality === 'number' && quality > 0.1 && quality <= 1 ? quality : 0.78;

    return new Promise(function (resolve, reject) {
      if (!file) {
        reject(new Error('Файл изображения не выбран'));
        return;
      }
      if (typeof FileReader === 'undefined') {
        reject(new Error('FileReader недоступен в этой среде'));
        return;
      }

      var reader = new FileReader();
      reader.onerror = function () {
        reject(new Error('Не удалось прочитать файл'));
      };
      reader.onload = function (ev) {
        var rawDataUrl = ev && ev.target ? ev.target.result : '';
        if (typeof rawDataUrl !== 'string' || !rawDataUrl) {
          reject(new Error('Пустое содержимое файла'));
          return;
        }

        if (file.type === 'image/svg+xml' && rawDataUrl.length < 120000) {
          resolve(rawDataUrl);
          return;
        }

        if (typeof Image === 'undefined' || typeof document === 'undefined') {
          resolve(rawDataUrl);
          return;
        }

        var img = new Image();
        img.onerror = function () {
          reject(new Error('Неподдерживаемый формат изображения'));
        };
        img.onload = function () {
          try {
            var w = img.naturalWidth || img.width || targetWidth;
            var h = img.naturalHeight || img.height || Math.round(targetWidth * 0.625);
            if (w > targetWidth) {
              h = Math.max(1, Math.round((h * targetWidth) / w));
              w = targetWidth;
            }
            var canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            var ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(rawDataUrl);
              return;
            }
            ctx.drawImage(img, 0, 0, w, h);

            var out = '';
            try {
              out = canvas.toDataURL('image/webp', targetQuality);
            } catch (_) {
              out = '';
            }
            if (!out || out.indexOf('data:image/webp') !== 0) {
              out = canvas.toDataURL('image/jpeg', targetQuality);
            }
            resolve(out);
          } catch (err) {
            reject(err);
          }
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ------------------------------------------------------------------------
     Snapshot Export / Import (for Hub Laconio Workspace Backup)
     ------------------------------------------------------------------------ */
  function exportSnapshot() {
    return {
      version: SCHEMA_VERSION,
      storageKey: STORAGE_KEY,
      exportedAt: nowIso(),
      state: getState()
    };
  }

  function importSnapshot(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') {
      return getState();
    }
    var payload = snapshot.state && typeof snapshot.state === 'object' ? snapshot.state : snapshot;
    return saveState(payload);
  }

  /* ------------------------------------------------------------------------
     Expose Public API & Clean up any legacy Labs flags on load
     ------------------------------------------------------------------------ */
  var api = {
    STORAGE_KEY: STORAGE_KEY,
    SCHEMA_VERSION: SCHEMA_VERSION,

    // Warehouse & Catalog constants
    WAREHOUSE_SCOPES: WAREHOUSE_SCOPES,
    ASSET_TYPES: ASSET_TYPES,
    ASSET_STATUSES: ASSET_STATUSES,
    ASSET_SORT_OPTIONS: ASSET_SORT_OPTIONS,
    CHANNELS: CHANNELS,
    EXPORT_TARGETS: EXPORT_TARGETS,

    // Labs Spaces, Types, Stages & Moderation constants
    LAB_SPACES: LAB_SPACES,
    LAB_TYPES: LAB_TYPES,
    LAB_STAGES: LAB_STAGES,
    LAB_MODERATION_STATUSES: LAB_MODERATION_STATUSES,
    LAB_ICONS: LAB_ICONS,
    LAB_ADMIN_ROLES: LAB_ADMIN_ROLES,

    // Core state
    getState: getState,
    saveState: saveState,
    resetToDefaults: resetToDefaults,

    // Warehouse Assets CRUD & query helpers
    getAssets: getAssets,
    sortAssets: sortAssets,
    upsertAsset: upsertAsset,
    deleteAsset: deleteAsset,
    toggleAssetSaved: toggleAssetSaved,
    toggleAssetPinned: toggleAssetPinned,

    // Tools CRUD
    upsertTool: upsertTool,
    deleteTool: deleteTool,

    // Prompts CRUD
    upsertPrompt: upsertPrompt,
    deletePrompt: deletePrompt,

    // Labs Spaces CRUD
    getLabSpaces: getLabSpaces,
    getLabSpace: getLabSpace,
    upsertLabSpace: upsertLabSpace,
    deleteLabSpace: deleteLabSpace,

    // Labs Items & Moderation CRUD
    getLabItems: getLabItems,
    getLabItem: getLabItem,
    upsertLabItem: upsertLabItem,
    addLabExperiment: addLabExperiment,
    deleteLabItem: deleteLabItem,
    deleteLabExperiment: deleteLabItem,
    moderateLabItem: moderateLabItem,
    setLabItemStage: setLabItemStage,

    // Labs Forum Comments
    addLabComment: addLabComment,
    editLabComment: editLabComment,
    toggleLabCommentReaction: toggleLabCommentReaction,
    deleteLabComment: deleteLabComment,

    // Role & Space Permissions
    normalizeUserContext: normalizeUserContext,
    isLabsAdmin: isLabsAdmin,
    canCreateLabSpace: canCreateLabSpace,
    canAccessLabSpace: canAccessLabSpace,
    canPublishInLabSpace: canPublishInLabSpace,
    canModerateLabSpace: canModerateLabSpace,
    canEditLabItem: canEditLabItem,
    canEditLabComment: canEditLabComment,
    canDeleteLabComment: canDeleteLabComment,
    getAccessibleLabSpaces: getAccessibleLabSpaces,
    getPendingModerationCount: getPendingModerationCount,

    // Export settings & legacy compatibility shims
    updateExportSettings: updateExportSettings,
    toggleLab: toggleLab,
    isLabEnabled: isLabEnabled,
    applyLabsFlags: applyLabsFlags,

    // Utilities
    compressImageFile: compressImageFile,
    makePreviewSvg: makePreviewSvg,

    exportSnapshot: exportSnapshot,
    importSnapshot: importSnapshot
  };

  if (typeof window !== 'undefined') {
    window.LaconioStudioData = api;
    applyLabsFlags();
  }
})();
