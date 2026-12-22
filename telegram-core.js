/* ==========================================================================
   Hub Laconio — Classic Telegram Desktop (2017-2018) Core Engine
   Exposes: window.LaconioTelegramCore
   Chat types: 'saved' (Избранное), 'private' (Личные), 'group' (Группы)
   Zero external dependencies; compatible with file:// and HTTP.
   ========================================================================== */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'crm_laconio_telegram_v1';
  const SNAPSHOT_VERSION = 1;
  const MAX_PINNED_CHATS = 5;

  const DEFAULT_SETTINGS = {
    sendByEnter: true,
    wallpaper: 'classic', // 'classic' | 'doodle' | 'minimal' | 'night'
    textSize: 'md',       // 'sm' | 'md' | 'lg'
    soundEnabled: true,
    autoReplyDemo: true
  };

  // Classic Telegram Desktop 2017-2018 group author palette
  const TG_AUTHOR_COLORS = [
    '#e17076', // red
    '#faa774', // orange
    '#a695e7', // violet
    '#7bc862', // green
    '#6ec9cb', // cyan
    '#65aadd', // blue
    '#ee7aae'  // pink
  ];

  // Deterministic realistic last-seen offsets (minutes ago) for offline/busy/idle demo users
  const DEMO_LAST_SEEN_MIN = {
    'u-sergey': 12,
    'u-elena': 960, // yesterday evening
    'u-dmitry': 3,
    'u-maksim': 5
  };

  const FEMALE_USER_IDS = new Set(['u-alina', 'u-elena']);

  /* ------------------------------------------------------------------------
     Demo SVG Assets (Crisp inline vector images & files for seed messages)
     ------------------------------------------------------------------------ */
  function svgToDataUrl(svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.trim());
  }

  const DEMO_PHOTO_PROFILER = svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#17212b"/>
          <stop offset="100%" stop-color="#0e1621"/>
        </linearGradient>
        <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#40a7e3" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#40a7e3" stop-opacity="0.02"/>
        </linearGradient>
      </defs>
      <rect width="640" height="400" fill="url(#bg)"/>
      <rect x="24" y="22" width="592" height="44" rx="8" fill="#202b36"/>
      <text x="42" y="49" fill="#f5f5f5" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="600">Laconio Paxmain • Profiler MSPT (DEV-102)</text>
      <rect x="466" y="32" width="134" height="24" rx="12" fill="#1b4332"/>
      <text x="533" y="48" text-anchor="middle" fill="#6ee7b7" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="600">TPS 19.94 • OK</text>
      <g stroke="#293846" stroke-width="1">
        <line x1="44" y1="110" x2="596" y2="110"/>
        <line x1="44" y1="170" x2="596" y2="170"/>
        <line x1="44" y1="230" x2="596" y2="230"/>
        <line x1="44" y1="290" x2="596" y2="290"/>
      </g>
      <text x="36" y="114" text-anchor="end" fill="#708499" font-family="Segoe UI, Arial" font-size="11">45ms</text>
      <text x="36" y="174" text-anchor="end" fill="#708499" font-family="Segoe UI, Arial" font-size="11">30ms</text>
      <text x="36" y="234" text-anchor="end" fill="#708499" font-family="Segoe UI, Arial" font-size="11">18ms</text>
      <text x="36" y="294" text-anchor="end" fill="#708499" font-family="Segoe UI, Arial" font-size="11">5ms</text>
      <path d="M44,120 L110,115 L176,128 L242,112 L308,140 L374,218 L440,226 L506,232 L596,228 L596,310 L44,310 Z" fill="url(#area)"/>
      <polyline points="44,120 110,115 176,128 242,112 308,140 374,218 440,226 506,232 596,228" fill="none" stroke="#40a7e3" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="336" y1="88" x2="336" y2="310" stroke="#f59e0b" stroke-width="2" stroke-dasharray="5,4"/>
      <rect x="266" y="76" width="142" height="22" rx="6" fill="#f59e0b"/>
      <text x="337" y="91" text-anchor="middle" fill="#111827" font-family="Segoe UI, Arial" font-size="11" font-weight="700">Патч Factories 2.4.1</text>
      <circle cx="596" cy="228" r="5" fill="#6ee7b7" stroke="#0e1621" stroke-width="2"/>
      <rect x="24" y="330" width="184" height="48" rx="8" fill="#1d2834"/>
      <text x="38" y="350" fill="#8b9eb0" font-family="Segoe UI, Arial" font-size="11">До патча (пик)</text>
      <text x="38" y="370" fill="#f87171" font-family="Segoe UI, Arial" font-size="16" font-weight="700">44.6 ms</text>
      <rect x="228" y="330" width="184" height="48" rx="8" fill="#1d2834"/>
      <text x="242" y="350" fill="#8b9eb0" font-family="Segoe UI, Arial" font-size="11">После патча</text>
      <text x="242" y="370" fill="#6ee7b7" font-family="Segoe UI, Arial" font-size="16" font-weight="700">18.4 ms</text>
      <rect x="432" y="330" width="184" height="48" rx="8" fill="#1d2834"/>
      <text x="446" y="350" fill="#8b9eb0" font-family="Segoe UI, Arial" font-size="11">Чанк (-142, 88)</text>
      <text x="446" y="370" fill="#60a5fa" font-family="Segoe UI, Arial" font-size="16" font-weight="700">24 узла (норма)</text>
    </svg>
  `);

  const DEMO_PHOTO_ARENA = svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#312e81"/>
          <stop offset="55%" stop-color="#7c3aed"/>
          <stop offset="100%" stop-color="#f97316"/>
        </linearGradient>
      </defs>
      <rect width="640" height="400" fill="url(#sky)"/>
      <circle cx="510" cy="112" r="46" fill="#fde68a" opacity="0.92"/>
      <path d="M0,260 L90,210 L185,248 L295,180 L410,242 L530,196 L640,250 L640,400 L0,400 Z" fill="#1e1b4b" opacity="0.88"/>
      <rect x="262" y="138" width="116" height="128" fill="#0f172a"/>
      <polygon points="252,138 320,86 388,138" fill="#1e293b"/>
      <rect x="298" y="198" width="44" height="68" rx="22" fill="#f59e0b" opacity="0.9"/>
      <rect x="218" y="176" width="38" height="90" fill="#0f172a"/>
      <rect x="384" y="176" width="38" height="90" fill="#0f172a"/>
      <rect x="24" y="24" width="270" height="58" rx="10" fill="rgba(15,23,42,0.72)"/>
      <text x="40" y="49" fill="#fff" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="700">Цитадель Заката • Концепт</text>
      <text x="40" y="69" fill="#cbd5e1" font-family="Segoe UI, Arial, sans-serif" font-size="12">Осадный ивент • Сектор A-4 (Алина)</text>
    </svg>
  `);

  const DEMO_FILE_YML =
    'data:text/plain;charset=utf-8,' +
    encodeURIComponent(
      '# Laconio Factories 2.4.1-SNAPSHOT\n' +
      'press_t2:\n' +
      '  atomic_output_lock: true\n' +
      '  max_nodes_per_chunk: 24\n' +
      '  tick_budget_ms: 12.0\n' +
      '  sync_kb: kb-factories\n'
    );

  const DEMO_FILE_SPRINT =
    'data:text/plain;charset=utf-8,' +
    encodeURIComponent(
      'Спринт Laconio v0.25.0\n' +
      '=====================\n' +
      '1. Завершить патч Factories DEV-102 (@ivan)\n' +
      '2. Финализировать арену «Цитадель Заката» (@username5)\n' +
      '3. Обновить таблицу экономики Q4 (@dmitriy)\n' +
      '4. Проверить тикеты модераторов (@maksim)\n'
    );

  /* ------------------------------------------------------------------------
     Classic Telegram Sticker Packs Catalog (3 packs, crisp inline SVGs)
     ------------------------------------------------------------------------ */
  function makeBadgeSticker(bg1, bg2, accent, title, subSvg) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
      <defs>
        <linearGradient id="g_${bg1.slice(1)}_${bg2.slice(1)}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </linearGradient>
      </defs>
      <circle cx="64" cy="58" r="46" fill="url(#g_${bg1.slice(1)}_${bg2.slice(1)})" stroke="#ffffff" stroke-width="4"/>
      ${subSvg}
      <rect x="14" y="92" width="100" height="24" rx="12" fill="${accent}" stroke="#ffffff" stroke-width="2.5"/>
      <text x="64" y="108" text-anchor="middle" fill="#ffffff" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="700">${title}</text>
    </svg>`;
  }

  function makeFaceSticker(bg1, bg2, faceSvg, badgeText, badgeColor) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
      <defs>
        <radialGradient id="f_${bg1.slice(1)}_${bg2.slice(1)}" cx="38%" cy="32%" r="68%">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </radialGradient>
      </defs>
      <circle cx="64" cy="58" r="45" fill="url(#f_${bg1.slice(1)}_${bg2.slice(1)})" stroke="#ffffff" stroke-width="4"/>
      ${faceSvg}
      ${badgeText ? `<rect x="18" y="94" width="92" height="22" rx="11" fill="${badgeColor || '#40a7e3'}" stroke="#ffffff" stroke-width="2.5"/>
      <text x="64" y="109" text-anchor="middle" fill="#ffffff" font-family="Segoe UI, Arial, sans-serif" font-size="11.5" font-weight="700">${badgeText}</text>` : ''}
    </svg>`;
  }

  const STICKER_PACKS = [
    {
      id: 'classic',
      title: 'Классика',
      icon: '😊',
      stickers: [
        {
          packId: 'classic',
          id: 'cl-hi',
          stickerId: 'cl-hi',
          emoji: '👋',
          label: 'Привет!',
          svg: makeFaceSticker('#ffe066', '#f59f00',
            '<circle cx="48" cy="50" r="5" fill="#3b2f2f"/><circle cx="80" cy="50" r="5" fill="#3b2f2f"/><circle cx="38" cy="61" r="6" fill="#ff8787" opacity="0.55"/><circle cx="90" cy="61" r="6" fill="#ff8787" opacity="0.55"/><path d="M46,66 Q64,82 82,66" fill="none" stroke="#3b2f2f" stroke-width="4.5" stroke-linecap="round"/>',
            'ПРИВЕТ!', '#40a7e3')
        },
        {
          packId: 'classic',
          id: 'cl-cool',
          stickerId: 'cl-cool',
          emoji: '😎',
          label: 'Отлично!',
          svg: makeFaceSticker('#ffd43b', '#f08c00',
            '<rect x="33" y="42" width="26" height="16" rx="5" fill="#1e293b"/><rect x="69" y="42" width="26" height="16" rx="5" fill="#1e293b"/><line x1="59" y1="49" x2="69" y2="49" stroke="#1e293b" stroke-width="4"/><path d="M48,70 Q64,80 80,67" fill="none" stroke="#3b2f2f" stroke-width="4.5" stroke-linecap="round"/>',
            'ОТЛИЧНО', '#2b8a3e')
        },
        {
          packId: 'classic',
          id: 'cl-laugh',
          stickerId: 'cl-laugh',
          emoji: '😂',
          label: 'Смех',
          svg: makeFaceSticker('#ffe066', '#fab005',
            '<path d="M39,49 Q48,40 56,49" fill="none" stroke="#3b2f2f" stroke-width="4" stroke-linecap="round"/><path d="M72,49 Q80,40 89,49" fill="none" stroke="#3b2f2f" stroke-width="4" stroke-linecap="round"/><path d="M43,62 Q64,86 85,62 Z" fill="#c92a2a" stroke="#3b2f2f" stroke-width="3"/><ellipse cx="30" cy="58" rx="5" ry="8" fill="#4dabf7"/><ellipse cx="98" cy="58" rx="5" ry="8" fill="#4dabf7"/>',
            'ХА-ХА!', '#1c7ed6')
        },
        {
          packId: 'classic',
          id: 'cl-love',
          stickerId: 'cl-love',
          emoji: '😍',
          label: 'Супер!',
          svg: makeFaceSticker('#ffd8a8', '#ff922b',
            '<path d="M47,55 C40,45 34,47 38,55 L47,63 L56,55 C60,47 54,45 47,55 Z" fill="#e03131"/><path d="M81,55 C74,45 68,47 72,55 L81,63 L90,55 C94,47 88,45 81,55 Z" fill="#e03131"/><path d="M48,72 Q64,84 80,72" fill="none" stroke="#5c2b29" stroke-width="4" stroke-linecap="round"/>',
            'КРАСОТА', '#e64980')
        },
        {
          packId: 'classic',
          id: 'cl-think',
          stickerId: 'cl-think',
          emoji: '🤔',
          label: 'Думаю...',
          svg: makeFaceSticker('#ffe066', '#e67700',
            '<path d="M40,42 L56,46" stroke="#3b2f2f" stroke-width="3.5" stroke-linecap="round"/><circle cx="48" cy="53" r="4.5" fill="#3b2f2f"/><circle cx="80" cy="50" r="4.5" fill="#3b2f2f"/><path d="M52,72 Q64,68 74,73" fill="none" stroke="#3b2f2f" stroke-width="4" stroke-linecap="round"/>',
            'ХММ...', '#7048e8')
        },
        {
          packId: 'classic',
          id: 'cl-wow',
          stickerId: 'cl-wow',
          emoji: '😮',
          label: 'Ого!',
          svg: makeFaceSticker('#ffec99', '#f59f00',
            '<circle cx="48" cy="48" r="5.5" fill="#3b2f2f"/><circle cx="80" cy="48" r="5.5" fill="#3b2f2f"/><ellipse cx="64" cy="71" rx="10" ry="12" fill="#3b2f2f"/>',
            'ОГО!', '#f76707')
        },
        {
          packId: 'classic',
          id: 'cl-ok',
          stickerId: 'cl-ok',
          emoji: '👌',
          label: 'Договорились',
          svg: makeBadgeSticker('#51cf66', '#2b8a3e', '#2b8a3e', 'ПРИНЯТО',
            '<path d="M44,58 L58,72 L86,42" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>')
        },
        {
          packId: 'classic',
          id: 'cl-sleep',
          stickerId: 'cl-sleep',
          emoji: '🌙',
          label: 'Спокойной ночи',
          svg: makeBadgeSticker('#4c6ef5', '#364fc7', '#364fc7', 'ДО ЗАВТРА',
            '<path d="M74,34 A24,24 0 1,0 86,74 A18,18 0 1,1 74,34 Z" fill="#ffe066"/><text x="78" y="48" fill="#ffffff" font-family="Segoe UI, Arial" font-size="14" font-weight="700">Zzz</text>')
        }
      ]
    },
    {
      id: 'office',
      title: 'Офис и CRM',
      icon: '💻',
      stickers: [
        {
          packId: 'office',
          id: 'of-deploy',
          stickerId: 'of-deploy',
          emoji: '🚀',
          label: 'В прод!',
          svg: makeBadgeSticker('#339af0', '#1864ab', '#1864ab', 'В ПРОД!',
            '<path d="M64,26 C78,38 82,56 76,72 L52,72 C46,56 50,38 64,26 Z" fill="#ffffff"/><circle cx="64" cy="52" r="7" fill="#339af0"/><path d="M56,74 L64,86 L72,74 Z" fill="#ffd43b"/>')
        },
        {
          packId: 'office',
          id: 'of-bug',
          stickerId: 'of-bug',
          emoji: '🐛',
          label: 'Фиксим баг',
          svg: makeBadgeSticker('#ff6b6b', '#c92a2a', '#c92a2a', 'ФИКСИМ!',
            '<ellipse cx="64" cy="60" rx="16" ry="20" fill="#212529"/><circle cx="64" cy="38" r="9" fill="#212529"/><line x1="42" y1="50" x2="86" y2="50" stroke="#ffffff" stroke-width="3"/><line x1="40" y1="62" x2="88" y2="62" stroke="#ffffff" stroke-width="3"/><line x1="44" y1="73" x2="84" y2="73" stroke="#ffffff" stroke-width="3"/>')
        },
        {
          packId: 'office',
          id: 'of-coffee',
          stickerId: 'of-coffee',
          emoji: '☕',
          label: 'Кофе-брейк',
          svg: makeBadgeSticker('#d08770', '#8d5524', '#7f4f24', 'КОФЕ-БРЕЙК',
            '<rect x="42" y="44" width="38" height="32" rx="6" fill="#ffffff"/><path d="M80,50 C92,50 92,68 80,68" fill="none" stroke="#ffffff" stroke-width="5"/><path d="M53,34 Q56,28 53,24 M65,34 Q68,28 65,24" fill="none" stroke="#ffe066" stroke-width="3" stroke-linecap="round"/>')
        },
        {
          packId: 'office',
          id: 'of-approve',
          stickerId: 'of-approve',
          emoji: '✅',
          label: 'Аппрув!',
          svg: makeBadgeSticker('#20c997', '#087f5b', '#087f5b', 'АППРУВ ✓',
            '<circle cx="64" cy="56" r="24" fill="rgba(255,255,255,0.22)"/><path d="M51,57 L60,66 L79,46" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>')
        },
        {
          packId: 'office',
          id: 'of-call',
          stickerId: 'of-call',
          emoji: '📞',
          label: 'Го созвон',
          svg: makeBadgeSticker('#40a7e3', '#1971c2', '#1971c2', 'СОЗВОН?',
            '<path d="M48,38 C43,43 44,58 55,69 C66,80 81,81 86,76 L78,66 C75,68 70,67 64,61 C58,55 57,50 59,47 Z" fill="#ffffff"/>')
        },
        {
          packId: 'office',
          id: 'of-work',
          stickerId: 'of-work',
          emoji: '⚙️',
          label: 'В работе',
          svg: makeBadgeSticker('#845ef7', '#5f3dc4', '#5f3dc4', 'В РАБОТЕ',
            '<circle cx="64" cy="56" r="16" fill="none" stroke="#ffffff" stroke-width="8" stroke-dasharray="10,6"/><circle cx="64" cy="56" r="7" fill="#ffffff"/>')
        },
        {
          packId: 'office',
          id: 'of-deadline',
          stickerId: 'of-deadline',
          emoji: '⏰',
          label: 'Дедлайн!',
          svg: makeBadgeSticker('#ff922b', '#d9480f', '#d9480f', 'ДЕДЛАЙН',
            '<circle cx="64" cy="58" r="22" fill="#ffffff"/><circle cx="64" cy="58" r="17" fill="#fff4e6"/><line x1="64" y1="58" x2="64" y2="45" stroke="#d9480f" stroke-width="4" stroke-linecap="round"/><line x1="64" y1="58" x2="74" y2="62" stroke="#d9480f" stroke-width="4" stroke-linecap="round"/>')
        },
        {
          packId: 'office',
          id: 'of-tps',
          stickerId: 'of-tps',
          emoji: '📈',
          label: 'TPS 20.0!',
          svg: makeBadgeSticker('#12b886', '#0b7285', '#0b7285', 'TPS 20.0',
            '<polyline points="38,72 52,58 64,64 86,40" fill="none" stroke="#ffffff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/><polyline points="74,40 86,40 86,52" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>')
        }
      ]
    },
    {
      id: 'reactions',
      title: 'Реакции',
      icon: '🔥',
      stickers: [
        {
          packId: 'reactions',
          id: 'rx-fire',
          stickerId: 'rx-fire',
          emoji: '🔥',
          label: 'Огонь!',
          svg: makeBadgeSticker('#ff922b', '#e03131', '#c92a2a', 'ОГОНЬ!',
            '<path d="M66,24 C78,40 86,52 80,68 C76,78 68,82 64,82 C52,82 44,72 46,58 C47,48 54,44 56,36 C58,44 62,46 64,42 C66,36 64,30 66,24 Z" fill="#ffe066"/>')
        },
        {
          packId: 'reactions',
          id: 'rx-like',
          stickerId: 'rx-like',
          emoji: '👍',
          label: 'Класс!',
          svg: makeBadgeSticker('#4dabf7', '#1c7ed6', '#1864ab', 'КЛАСС!',
            '<rect x="42" y="54" width="12" height="26" rx="3" fill="#ffffff"/><path d="M56,54 L65,36 C68,32 74,34 73,41 L71,50 L84,50 C89,50 90,56 88,61 L83,76 C81,79 78,80 74,80 L56,80 Z" fill="#ffffff"/>')
        },
        {
          packId: 'reactions',
          id: 'rx-heart',
          stickerId: 'rx-heart',
          emoji: '❤️',
          label: 'Спасибо!',
          svg: makeBadgeSticker('#ff8787', '#e03131', '#c92a2a', 'СПАСИБО',
            '<path d="M64,78 L42,58 C34,50 38,36 49,36 C56,36 61,41 64,46 C67,41 72,36 79,36 C90,36 94,50 86,58 Z" fill="#ffffff"/>')
        },
        {
          packId: 'reactions',
          id: 'rx-100',
          stickerId: 'rx-100',
          emoji: '💯',
          label: 'В точку!',
          svg: makeBadgeSticker('#f06595', '#a61e4d', '#a61e4d', '100%',
            '<text x="64" y="68" text-anchor="middle" fill="#ffffff" font-family="Segoe UI, Arial, sans-serif" font-size="34" font-weight="900">100</text>')
        },
        {
          packId: 'reactions',
          id: 'rx-star',
          stickerId: 'rx-star',
          emoji: '⭐',
          label: 'Топ!',
          svg: makeBadgeSticker('#ffd43b', '#e67700', '#d9480f', 'ТОП!',
            '<polygon points="64,28 73,48 94,50 78,64 82,84 64,74 46,84 50,64 34,50 55,48" fill="#ffffff"/>')
        },
        {
          packId: 'reactions',
          id: 'rx-party',
          stickerId: 'rx-party',
          emoji: '🎉',
          label: 'Ура!',
          svg: makeBadgeSticker('#cc5de8', '#7950f2', '#6741d9', 'УРА!',
            '<polygon points="44,80 58,42 84,68" fill="#ffe066"/><circle cx="78" cy="38" r="5" fill="#ffffff"/><circle cx="46" cy="40" r="4" fill="#63e6be"/><circle cx="88" cy="54" r="4" fill="#ff8787"/>')
        },
        {
          packId: 'reactions',
          id: 'rx-clap',
          stickerId: 'rx-clap',
          emoji: '👏',
          label: 'Браво!',
          svg: makeBadgeSticker('#38d9a9', '#0ca678', '#099268', 'БРАВО!',
            '<text x="64" y="68" text-anchor="middle" fill="#ffffff" font-family="Segoe UI, Arial" font-size="36" font-weight="800">GG!</text>')
        },
        {
          packId: 'reactions',
          id: 'rx-eyes',
          stickerId: 'rx-eyes',
          emoji: '👀',
          label: 'Смотрю',
          svg: makeBadgeSticker('#74c0fc', '#3b5bdb', '#364fc7', 'СМОТРЮ',
            '<ellipse cx="51" cy="56" rx="11" ry="15" fill="#ffffff"/><ellipse cx="77" cy="56" rx="11" ry="15" fill="#ffffff"/><circle cx="55" cy="57" r="5.5" fill="#1e293b"/><circle cx="81" cy="57" r="5.5" fill="#1e293b"/>')
        }
      ]
    }
  ];

  // Auto-reply tasteful colleague phrases for demo feel
  const AUTO_REPLIES_BY_USER = {
    'u-ivan': [
      'Принял, сейчас гляну в репозитории и отпишусь 👍',
      'Ок, закину коммит в ветку `fix/press-output-lock` через пару минут.',
      'Проверил локально — тик-тайм стабильный, 18.2ms.'
    ],
    'u-alina': [
      'Супер, поправлю макет арены и пришлю обновлённый скрин!',
      'Отличная идея ✨ Записала себе в заметки по ивенту.',
      'Давай так и сделаем, по стилю отлично ложится.'
    ],
    'u-dmitry': [
      'Хорошо, посмотрю цифры в таблице экономики и вернусь с апдейтом.',
      'Согласен, по балансу это сейчас самый здравый вариант.',
      'Принято! Обсудим детали на общем созвоне.'
    ],
    'u-sergey': [
      'Гляну логи MCP-моста, как освобожусь с текущей задачей.',
      'Понял, спасибо за апдейт!'
    ],
    'u-maksim': [
      'Принял, уже проверяю тикеты игроков по этому поводу.',
      'Отлично, передам модераторам в смену!'
    ],
    'u-elena': [
      'Спасибо! Отметила в расписании ивентов.',
      'Поняла, проверю чуть позже.'
    ]
  };

  const GENERIC_AUTO_REPLIES = [
    'Принял, спасибо! 👍',
    'Отлично, беру в работу.',
    'Понял, скоро отвечу подробнее.'
  ];

  /* ------------------------------------------------------------------------
     Internal Runtime State
     ------------------------------------------------------------------------ */
  let bridge = null;
  let initialized = false;
  let state = {
    version: SNAPSHOT_VERSION,
    chats: [],
    settings: Object.assign({}, DEFAULT_SETTINGS),
    calls: [],
    activeChatId: null
  };

  const listeners = new Set();
  const typingState = Object.create(null); // chatId -> Map(userId -> timeoutId)
  const pendingTimers = new Set();
  const lastAutoReplyAt = Object.create(null); // chatId -> ms timestamp
  let audioCtx = null;

  /* ------------------------------------------------------------------------
     Utility Helpers
     ------------------------------------------------------------------------ */
  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function safeClone(obj) {
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch (_) {
      return obj;
    }
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function scheduleTimer(fn, ms) {
    const id = setTimeout(function () {
      pendingTimers.delete(id);
      try {
        fn();
      } catch (_) {}
    }, ms);
    pendingTimers.add(id);
    return id;
  }

  function clearAllTimers() {
    pendingTimers.forEach(function (id) { clearTimeout(id); });
    pendingTimers.clear();
    Object.keys(typingState).forEach(function (cid) {
      const m = typingState[cid];
      if (m && typeof m.forEach === 'function') {
        m.forEach(function (tid) { clearTimeout(tid); });
      }
      delete typingState[cid];
    });
  }

  function emit(type, detail) {
    const evt = Object.assign({ type: type }, detail || {});
    listeners.forEach(function (fn) {
      try {
        fn(evt);
      } catch (_) {}
    });
  }

  let isInitializing = false;
  let isNotifyingUnread = false;

  function notifyBridgeUnread() {
    if (isInitializing || isNotifyingUnread) return;
    if (bridge && typeof bridge.notifyUnreadChanged === 'function') {
      isNotifyingUnread = true;
      try {
        bridge.notifyUnreadChanged();
      } catch (_) {} finally {
        isNotifyingUnread = false;
      }
    }
  }

  let persistWorkspaceTimer = null;
  function persistState(opts) {
    const snapshot = exportSnapshot();
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      }
    } catch (_) {}

    if ((!opts || !opts.skipWorkspace) && bridge && typeof bridge.persistWorkspace === 'function') {
      if (persistWorkspaceTimer) clearTimeout(persistWorkspaceTimer);
      persistWorkspaceTimer = setTimeout(function () {
        persistWorkspaceTimer = null;
        try {
          bridge.persistWorkspace();
        } catch (_) {}
      }, 350);
    }
  }

  function loadPersistedState() {
    try {
      if (typeof localStorage === 'undefined') return null;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.chats)) {
        return parsed;
      }
    } catch (_) {}
    return null;
  }

  /* ------------------------------------------------------------------------
     CRM Users & Roles Helpers (via bridge or LACONIO_DATA fallback)
     ------------------------------------------------------------------------ */
  function getRawAllUsers() {
    if (bridge && typeof bridge.getUsers === 'function') {
      const list = bridge.getUsers();
      if (Array.isArray(list) && list.length) return list;
    }
    const fallbackData = global.ORGANIZER_DATA || global.LACONIO_DATA;
    if (fallbackData && Array.isArray(fallbackData.users)) {
      return fallbackData.users;
    }
    return [
      {
        id: 'u-alexey',
        name: 'Алексей Волков',
        username: 'username1',
        initials: 'АВ',
        roleId: 'owner',
        status: 'online',
        title: 'Основатель и геймдиректор',
        isAI: false,
        avatarColor: '#f59e0b'
      }
    ];
  }

  function getCurrentUser() {
    if (bridge && typeof bridge.getCurrentUser === 'function') {
      const cur = bridge.getCurrentUser();
      if (cur && cur.id) return cur;
    }
    const all = getRawAllUsers();
    return all.find(function (u) { return u && !u.isAI; }) || all[0];
  }

  function getUsers(opts) {
    const includeAI = !!(opts && opts.includeAI);
    return getRawAllUsers().filter(function (u) {
      return u && (includeAI || !u.isAI);
    });
  }

  function getContacts() {
    const cur = getCurrentUser();
    const curId = cur ? cur.id : null;
    const statusWeight = { online: 0, busy: 1, idle: 2, offline: 3 };
    return getUsers({ includeAI: false })
      .filter(function (u) { return u.id !== curId; })
      .sort(function (a, b) {
        const wa = statusWeight[a.status] != null ? statusWeight[a.status] : 3;
        const wb = statusWeight[b.status] != null ? statusWeight[b.status] : 3;
        if (wa !== wb) return wa - wb;
        return String(a.name || '').localeCompare(String(b.name || ''), 'ru');
      });
  }

  function getUser(userId) {
    if (!userId) return null;
    if (bridge && typeof bridge.getUser === 'function') {
      const found = bridge.getUser(userId);
      if (found && found.id) return found;
    }
    const all = getRawAllUsers();
    return all.find(function (u) { return u && u.id === userId; }) || null;
  }

  function getRole(roleId) {
    if (!roleId) return null;
    if (bridge && typeof bridge.getRole === 'function') {
      const r = bridge.getRole(roleId);
      if (r) return r;
    }
    const fallbackData = global.ORGANIZER_DATA || global.LACONIO_DATA;
    if (fallbackData && Array.isArray(fallbackData.roles)) {
      return fallbackData.roles.find(function (r) { return r && r.id === roleId; }) || null;
    }
    return null;
  }

  function getAuthorColor(userId) {
    if (!userId) return TG_AUTHOR_COLORS[0];
    let hash = 0;
    const str = String(userId);
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return TG_AUTHOR_COLORS[Math.abs(hash) % TG_AUTHOR_COLORS.length];
  }

  /* ------------------------------------------------------------------------
     Formatting Helpers (Russian Telegram 2017-2018 conventions)
     ------------------------------------------------------------------------ */
  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatTime(ts) {
    const d = new Date(Number(ts) || Date.now());
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function isSameDay(tsA, tsB) {
    const a = new Date(tsA);
    const b = new Date(tsB);
    return a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();
  }

  function formatChatListTime(ts) {
    if (!ts) return '';
    const now = Date.now();
    const d = new Date(ts);
    if (isSameDay(ts, now)) {
      return formatTime(ts);
    }
    const yesterday = new Date(now - 86400000);
    if (isSameDay(ts, yesterday.getTime())) {
      return 'Вчера';
    }
    const diffDays = Math.floor((now - ts) / 86400000);
    if (diffDays >= 0 && diffDays < 7) {
      const days = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
      return days[d.getDay()];
    }
    return pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + '.' + String(d.getFullYear()).slice(-2);
  }

  function formatDateDivider(ts) {
    const now = Date.now();
    if (isSameDay(ts, now)) return 'Сегодня';
    if (isSameDay(ts, now - 86400000)) return 'Вчера';
    const d = new Date(ts);
    const months = [
      'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
      'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
    ];
    const nowYear = new Date(now).getFullYear();
    const base = d.getDate() + ' ' + months[d.getMonth()];
    return d.getFullYear() === nowYear ? base : base + ' ' + d.getFullYear();
  }

  function formatFileSize(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return b + ' Б';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1).replace(/\.0$/, '') + ' КБ';
    return (b / (1024 * 1024)).toFixed(1).replace(/\.0$/, '') + ' МБ';
  }

  function formatDuration(sec) {
    const total = Math.max(0, Math.round(Number(sec) || 0));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return m + ':' + pad2(s);
  }

  function pluralRu(n, one, few, many) {
    const mod10 = Math.abs(n) % 10;
    const mod100 = Math.abs(n) % 100;
    if (mod100 >= 11 && mod100 <= 14) return many;
    if (mod10 === 1) return one;
    if (mod10 >= 2 && mod10 <= 4) return few;
    return many;
  }

  function formatLastSeen(userOrId) {
    const user = typeof userOrId === 'string' ? getUser(userOrId) : userOrId;
    if (!user) return { text: 'был(а) недавно', isOnline: false };
    if (user.status === 'online') {
      return { text: 'в сети', isOnline: true };
    }
    const verb = FEMALE_USER_IDS.has(user.id) ? 'была' : 'был';
    const mins = DEMO_LAST_SEEN_MIN[user.id];
    if (user.status === 'busy' && !mins) {
      return { text: verb + ' только что', isOnline: false };
    }
    if (typeof mins === 'number') {
      if (mins <= 1) return { text: verb + ' только что', isOnline: false };
      if (mins < 60) return { text: verb + ' ' + mins + ' мин назад', isOnline: false };
      if (mins >= 720) return { text: verb + ' вчера в 19:40', isOnline: false };
      const hrs = Math.round(mins / 60);
      return { text: verb + ' ' + hrs + ' ч назад', isOnline: false };
    }
    return { text: verb + ' недавно', isOnline: false };
  }

  function getTypingUsers(chatId) {
    const m = typingState[chatId];
    if (!m || !m.size) return [];
    const list = [];
    m.forEach(function (_, userId) {
      const u = getUser(userId);
      if (u) list.push(u);
    });
    return list;
  }

  function formatChatSubtitle(chatOrId) {
    const chat = typeof chatOrId === 'string' ? getChat(chatOrId) : chatOrId;
    if (!chat) return { text: '', isOnline: false, isTyping: false };

    const typers = getTypingUsers(chat.id);
    if (typers.length) {
      if (chat.type === 'group') {
        const names = typers.slice(0, 2).map(function (u) {
          return String(u.name || '').split(' ')[0] || u.name;
        });
        return {
          text: names.join(', ') + (typers.length > 1 ? ' печатают...' : ' печатает...'),
          isOnline: true,
          isTyping: true
        };
      }
      return { text: 'печатает...', isOnline: true, isTyping: true };
    }

    if (chat.type === 'saved') {
      return { text: 'облачное хранилище', isOnline: false, isTyping: false };
    }

    if (chat.type === 'private') {
      const ls = formatLastSeen(chat.peerUserId);
      return { text: ls.text, isOnline: ls.isOnline, isTyping: false };
    }

    if (chat.type === 'group') {
      const members = Array.isArray(chat.memberIds) ? chat.memberIds : [];
      const total = members.length;
      let onlineCnt = 0;
      members.forEach(function (uidVal) {
        const u = getUser(uidVal);
        if (u && u.status === 'online') onlineCnt += 1;
      });
      const membersLabel = total + ' ' + pluralRu(total, 'участник', 'участника', 'участников');
      const onlineLabel = onlineCnt > 0 ? ', ' + onlineCnt + ' в сети' : '';
      return { text: membersLabel + onlineLabel, isOnline: false, isTyping: false };
    }

    return { text: '', isOnline: false, isTyping: false };
  }

  /* ------------------------------------------------------------------------
     Message Text Parser & Safe HTML Formatter
     Supports: ```pre```, `code`, **bold**, __italic__, ~~strike~~,
     URLs, @mentions, #hashtags, optional search query highlight.
     ------------------------------------------------------------------------ */
  function extractLinks(text) {
    if (!text) return [];
    const matches = String(text).match(/https?:\/\/[^\s<>"')]+/gi);
    return matches ? matches.slice() : [];
  }

  function parseMessageText(text) {
    const src = String(text == null ? '' : text);
    const tokens = [];
    // Split fenced code blocks first
    const fenceRe = /```([\s\S]*?)```/g;
    let lastIdx = 0;
    let m;
    while ((m = fenceRe.exec(src)) !== null) {
      if (m.index > lastIdx) {
        tokens.push({ type: 'inline', value: src.slice(lastIdx, m.index) });
      }
      const rawBlock = m[1].replace(/^[a-zA-Z0-9_+-]{1,16}\r?\n/, '').replace(/^\r?\n|\r?\n$/g, '');
      tokens.push({ type: 'pre', value: rawBlock });
      lastIdx = fenceRe.lastIndex;
    }
    if (lastIdx < src.length) {
      tokens.push({ type: 'inline', value: src.slice(lastIdx) });
    }
    return tokens;
  }

  function highlightPlainHtml(escapedStr, query) {
    if (!query) return escapedStr;
    const q = String(query).trim();
    if (!q) return escapedStr;
    const escQ = escapeHtml(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    try {
      const re = new RegExp('(' + escQ + ')', 'gi');
      return escapedStr.replace(re, '<mark class="tgm-search-hl">$1</mark>');
    } catch (_) {
      return escapedStr;
    }
  }

  function formatInlineSegment(raw, highlightQuery) {
    // Protect inline `code` segments first
    const placeholders = [];
    const withCode = raw.replace(/`([^`\n]+)`/g, function (_, code) {
      const idx = placeholders.length;
      placeholders.push('<code class="tgm-code">' + highlightPlainHtml(escapeHtml(code), highlightQuery) + '</code>');
      return '\u0000PH' + idx + '\u0000';
    });

    // Escape remaining HTML
    let out = escapeHtml(withCode);

    // Protect URLs so formatting markers inside URLs don't get touched
    out = out.replace(/https?:\/\/[^\s<]+/gi, function (url) {
      const idx = placeholders.length;
      const cleanUrl = url.replace(/[.,!?;:]+$/, '');
      const trail = url.slice(cleanUrl.length);
      placeholders.push(
        '<a class="tgm-link" href="' + cleanUrl + '" target="_blank" rel="noopener noreferrer">' +
        highlightPlainHtml(cleanUrl, highlightQuery) +
        '</a>'
      );
      return '\u0000PH' + idx + '\u0000' + trail;
    });

    // Bold **text**
    out = out.replace(/\*\*([^*\n]+)\*\*/g, function (_, inner) {
      return '<strong>' + inner + '</strong>';
    });

    // Italic __text__
    out = out.replace(/__([^_\n]+)__/g, function (_, inner) {
      return '<em>' + inner + '</em>';
    });

    // Strikethrough ~~text~~
    out = out.replace(/~~([^~\n]+)~~/g, function (_, inner) {
      return '<del>' + inner + '</del>';
    });

    // Mentions @username
    out = out.replace(/(^|[\s(])(@[a-zA-Z0-9_.-]{2,32})/g, function (_, pre, handle) {
      const idx = placeholders.length;
      placeholders.push(
        '<span class="tgm-mention" data-mention="' + handle.slice(1) + '">' +
        highlightPlainHtml(handle, highlightQuery) +
        '</span>'
      );
      return pre + '\u0000PH' + idx + '\u0000';
    });

    // Hashtags #tag
    out = out.replace(/(^|[\s(])(#[a-zA-Zа-яА-ЯёЁ0-9_]{2,32})/g, function (_, pre, tag) {
      const idx = placeholders.length;
      placeholders.push(
        '<span class="tgm-hashtag" data-hashtag="' + tag.slice(1) + '">' +
        highlightPlainHtml(tag, highlightQuery) +
        '</span>'
      );
      return pre + '\u0000PH' + idx + '\u0000';
    });

    // Highlight query on remaining non-tag text segments
    if (highlightQuery) {
      out = out.replace(/(<[^>]+>)|([^<]+)/g, function (_, tag, textChunk) {
        if (tag) return tag;
        return highlightPlainHtml(textChunk, highlightQuery);
      });
    }

    // Restore placeholders
    out = out.replace(/\u0000PH(\d+)\u0000/g, function (_, idx) {
      return placeholders[Number(idx)] || '';
    });

    // Line breaks
    out = out.replace(/\r?\n/g, '<br>');
    return out;
  }

  function formatMessageHtml(text, opts) {
    const highlightQuery = opts && opts.highlightQuery ? String(opts.highlightQuery).trim() : '';
    const tokens = parseMessageText(text);
    return tokens.map(function (tok) {
      if (tok.type === 'pre') {
        return '<pre class="tgm-pre"><code>' + highlightPlainHtml(escapeHtml(tok.value), highlightQuery) + '</code></pre>';
      }
      return formatInlineSegment(tok.value, highlightQuery);
    }).join('');
  }

  function getMessagePreviewText(msg) {
    if (!msg) return '';
    if (msg.type === 'service') return msg.text || '';
    if (msg.type === 'photo') {
      const cap = (msg.photo && msg.photo.caption) || msg.text || '';
      return cap ? '🖼 ' + cap : 'Фотография';
    }
    if (msg.type === 'file') {
      const fname = (msg.file && msg.file.name) || 'Файл';
      return '📎 ' + fname;
    }
    if (msg.type === 'voice') {
      const dur = formatDuration(msg.voice ? msg.voice.durationSec : 0);
      return '🎤 Голосовое сообщение (' + dur + ')';
    }
    if (msg.type === 'sticker') {
      const em = (msg.sticker && msg.sticker.emoji) || '🙂';
      return em + ' Стикер';
    }
    if (msg.type === 'invite') {
      return '📨 ' + (msg.text || 'Приглашение');
    }
    return String(msg.text || '').replace(/\s+/g, ' ').trim();
  }

  /* ------------------------------------------------------------------------
     WebAudio Gentle Sound Effects (Zero external audio files)
     ------------------------------------------------------------------------ */
  function playSound(kind) {
    if (!state.settings || !state.settings.soundEnabled) return;
    try {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(function () {});
      }
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';

      if (kind === 'send') {
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.065);
        gain.gain.setValueAtTime(0.035, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      } else {
        // incoming notification blip
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.setValueAtTime(880, now + 0.06);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      }

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    } catch (_) {}
  }

  /* ------------------------------------------------------------------------
     Seed Data Builder (Authentic, immediately alive Telegram 2017-2018 feel)
     ------------------------------------------------------------------------ */
  function makeWaveform(seed, count) {
    const len = count || 28;
    const arr = [];
    let s = seed || 17;
    for (let i = 0; i < len; i++) {
      s = (s * 16807) % 2147483647;
      const val = 18 + (s % 82);
      arr.push(val);
    }
    return arr;
  }

  function buildSeedState() {
    const curUser = getCurrentUser();
    const myId = curUser ? curUser.id : 'u-alexey';
    const now = Date.now();
    const min = 60 * 1000;
    const hr = 60 * min;
    const day = 24 * hr;

    const stickerFire = getSticker('reactions', 'rx-fire');
    const stickerDeploy = getSticker('office', 'of-deploy');

    const ivanPhotoMsgId = 'seed-ivan-photo';

    // 1. Saved Messages ("Избранное")
    const savedChat = {
      id: 'saved',
      type: 'saved',
      peerUserId: null,
      title: 'Избранное',
      description: 'Ваши облачные заметки, ссылки и пересланные сообщения из рабочих чатов.',
      avatarColor: '#40a7e3',
      avatarEmoji: '',
      photoDataUrl: '',
      memberIds: [myId],
      adminIds: [myId],
      creatorId: myId,
      pinned: false,
      pinOrder: 0,
      muted: false,
      unreadCount: 0,
      markedUnread: false,
      pinnedMessageId: null,
      draft: '',
      createdAt: now - 5 * day,
      updatedAt: now - 38 * min,
      messages: [
        {
          id: 'seed-saved-1',
          chatId: 'saved',
          authorId: myId,
          type: 'text',
          text: '**Чек-лист релиза Laconio Paxmain v2.4**\n1. Проверить тик-тайм чанка (-142, 88) в `Factories`\n2. Согласовать с @dmitriy экономику крафта\n3. Залить конфиг и проверить телеметрию #релиз #paxmain',
          createdAt: now - 2 * day + 2 * hr,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        },
        {
          id: 'seed-saved-2',
          chatId: 'saved',
          authorId: myId,
          type: 'photo',
          text: 'Скрин профайлера после патча DEV-102 — пик упал с 44.6ms до 18.4ms 🔥',
          photo: {
            dataUrl: DEMO_PHOTO_PROFILER,
            width: 640,
            height: 400,
            caption: 'Скрин профайлера после патча DEV-102 — пик упал с 44.6ms до 18.4ms 🔥'
          },
          createdAt: now - 3 * hr,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: {
            name: 'Иван Морозов',
            userId: 'u-ivan',
            sourceChatId: 'dm-u-ivan',
            sourceMsgId: ivanPhotoMsgId
          }
        },
        {
          id: 'seed-saved-3',
          chatId: 'saved',
          authorId: myId,
          type: 'text',
          text: 'Документация по станциям и API ферментации: https://laconio.gg/docs/factories-t2\nОчень удобно держать под рукой на созвонах #бз #mcp',
          createdAt: now - 38 * min,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        }
      ]
    };

    // 2. Private DM: Иван Морозов (Pinned #1, unread 2, photo, file, voice, reply)
    const ivanChat = {
      id: 'dm-u-ivan',
      type: 'private',
      peerUserId: 'u-ivan',
      title: 'Иван Морозов',
      description: 'Ведущий Kotlin/Java-разработчик',
      avatarColor: '#38bdf8',
      avatarEmoji: '',
      photoDataUrl: '',
      memberIds: [myId, 'u-ivan'],
      adminIds: [],
      creatorId: null,
      pinned: true,
      pinOrder: 1,
      muted: false,
      unreadCount: 2,
      markedUnread: false,
      pinnedMessageId: null,
      draft: '',
      createdAt: now - 4 * day,
      updatedAt: now - 4 * min,
      messages: [
        {
          id: 'seed-ivan-1',
          chatId: 'dm-u-ivan',
          authorId: 'u-ivan',
          type: 'text',
          text: 'Привет! Посмотрел алерт профайлера по чанку «Железный Бастион» (-142, 88). Там 43 активных пресса крутились одновременно.',
          createdAt: now - day + 3 * hr,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        },
        {
          id: 'seed-ivan-2',
          chatId: 'dm-u-ivan',
          authorId: myId,
          type: 'text',
          text: 'Отлично, что быстро поймал! Получится закрыть в рамках `DEV-102` до вечернего онлайна?',
          createdAt: now - day + 3 * hr + 6 * min,
          editedAt: null,
          status: 'read',
          replyToId: 'seed-ivan-1',
          forwardedFrom: null
        },
        {
          id: ivanPhotoMsgId,
          chatId: 'dm-u-ivan',
          authorId: 'u-ivan',
          type: 'photo',
          text: 'Скрин профайлера после патча DEV-102 — пик упал с 44.6ms до 18.4ms 🔥',
          photo: {
            dataUrl: DEMO_PHOTO_PROFILER,
            width: 640,
            height: 400,
            caption: 'Скрин профайлера после патча DEV-102 — пик упал с 44.6ms до 18.4ms 🔥'
          },
          createdAt: now - 3 * hr - 15 * min,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        },
        {
          id: 'seed-ivan-voice',
          chatId: 'dm-u-ivan',
          authorId: 'u-ivan',
          type: 'voice',
          text: '',
          voice: {
            durationSec: 14,
            waveform: makeWaveform(42, 30),
            audioDataUrl: null,
            synthSeed: 42
          },
          createdAt: now - 2 * hr,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        },
        {
          id: 'seed-ivan-file',
          chatId: 'dm-u-ivan',
          authorId: 'u-ivan',
          type: 'file',
          text: '',
          file: {
            name: 'factories-patch-2.4.1.yml',
            size: 4820,
            mime: 'text/yaml',
            dataUrl: DEMO_FILE_YML
          },
          createdAt: now - 55 * min,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        },
        {
          id: 'seed-ivan-reply-my',
          chatId: 'dm-u-ivan',
          authorId: myId,
          type: 'text',
          text: 'Красавчик! Забрал конфиг и закинул скрин в Избранное. Вечером выкатываем на **Laconio Paxmain**.',
          createdAt: now - 32 * min,
          editedAt: now - 30 * min,
          status: 'read',
          replyToId: 'seed-ivan-file',
          forwardedFrom: null
        },
        {
          id: 'seed-ivan-unread-1',
          chatId: 'dm-u-ivan',
          authorId: 'u-ivan',
          type: 'text',
          text: 'Кстати, `CulinaryCore` тоже готов к аппруву — слот ферментации уже синхронизирован с БЗ.',
          createdAt: now - 6 * min,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        },
        {
          id: 'seed-ivan-unread-2',
          chatId: 'dm-u-ivan',
          authorId: 'u-ivan',
          type: 'text',
          text: 'Напиши, когда будешь готов к короткому тесту на стейдже 👇',
          createdAt: now - 4 * min,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        }
      ]
    };

    // 3. Group Chat: Команда Laconio (Pinned #2, unread 3, pinned msg, service msg, voice, file)
    const teamGroup = {
      id: 'grp-laconio-team',
      type: 'group',
      peerUserId: null,
      title: 'Команда Laconio',
      description: 'Общий рабочий чат команды Laconio: релизы, ивенты, экономика и оперативные вопросы.',
      avatarColor: '#40a7e3',
      avatarEmoji: '🚀',
      photoDataUrl: '',
      memberIds: ['u-alexey', 'u-dmitry', 'u-ivan', 'u-sergey', 'u-alina', 'u-maksim', 'u-elena'],
      adminIds: ['u-alexey', 'u-dmitry'],
      creatorId: myId,
      pinned: true,
      pinOrder: 2,
      muted: false,
      unreadCount: 3,
      markedUnread: false,
      pinnedMessageId: 'seed-team-pin',
      draft: '',
      createdAt: now - 6 * day,
      updatedAt: now - 9 * min,
      messages: [
        {
          id: 'seed-team-svc-1',
          chatId: 'grp-laconio-team',
          authorId: 'system',
          type: 'service',
          text: 'Вы создали группу «Команда Laconio»',
          service: { kind: 'group_created', actorId: myId },
          createdAt: now - 6 * day,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        },
        {
          id: 'seed-team-pin',
          chatId: 'grp-laconio-team',
          authorId: myId,
          type: 'text',
          text: '**Релиз патча 2.4 сегодня в 20:00 МСК!**\nПросьба до 19:00 проверить свои ветки и обновить статусы задач #релиз',
          createdAt: now - day + 5 * hr,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        },
        {
          id: 'seed-team-svc-pin',
          chatId: 'grp-laconio-team',
          authorId: 'system',
          type: 'service',
          text: 'Алексей Волков закрепил сообщение «Релиз патча 2.4 сегодня в 20:00 МСК!...»',
          service: { kind: 'pinned', actorId: myId, messageId: 'seed-team-pin' },
          createdAt: now - day + 5 * hr + 1000,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        },
        {
          id: 'seed-team-file',
          chatId: 'grp-laconio-team',
          authorId: 'u-dmitry',
          type: 'file',
          text: '',
          file: {
            name: 'sprint-plan-v025.txt',
            size: 1640,
            mime: 'text/plain',
            dataUrl: DEMO_FILE_SPRINT
          },
          createdAt: now - 4 * hr,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        },
        {
          id: 'seed-team-voice',
          chatId: 'grp-laconio-team',
          authorId: 'u-alina',
          type: 'voice',
          text: '',
          voice: {
            durationSec: 21,
            waveform: makeWaveform(73, 32),
            audioDataUrl: null,
            synthSeed: 73
          },
          createdAt: now - 28 * min,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        },
        {
          id: 'seed-team-3',
          chatId: 'grp-laconio-team',
          authorId: 'u-ivan',
          type: 'text',
          text: 'Билд `Factories 2.4.1` собран, нагрузочный тест прошёл без просадок TPS!',
          createdAt: now - 16 * min,
          editedAt: null,
          status: 'read',
          replyToId: 'seed-team-pin',
          forwardedFrom: null
        },
        {
          id: 'seed-team-4',
          chatId: 'grp-laconio-team',
          authorId: 'u-maksim',
          type: 'text',
          text: 'Со стороны комьюнити всё спокойно, анонс техработ в 19:50 уже подготовлен 👍',
          createdAt: now - 12 * min,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        },
        {
          id: 'seed-team-5',
          chatId: 'grp-laconio-team',
          authorId: 'u-dmitry',
          type: 'sticker',
          text: '',
          sticker: stickerDeploy,
          createdAt: now - 9 * min,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        }
      ]
    };

    // 4. Private DM: Алина Белова (Photo, Sticker, Pinned message)
    const alinaChat = {
      id: 'dm-u-alina',
      type: 'private',
      peerUserId: 'u-alina',
      title: 'Алина Белова',
      description: 'Левел-дизайнер и автор ивентов',
      avatarColor: '#ec4899',
      avatarEmoji: '',
      photoDataUrl: '',
      memberIds: [myId, 'u-alina'],
      adminIds: [],
      creatorId: null,
      pinned: false,
      pinOrder: 0,
      muted: false,
      unreadCount: 0,
      markedUnread: false,
      pinnedMessageId: 'seed-alina-photo',
      draft: '',
      createdAt: now - 3 * day,
      updatedAt: now - 47 * min,
      messages: [
        {
          id: 'seed-alina-photo',
          chatId: 'dm-u-alina',
          authorId: 'u-alina',
          type: 'photo',
          text: 'Вот концепт осадной арены «Цитадель Заката» для субботнего ивента! Как тебе свет?',
          photo: {
            dataUrl: DEMO_PHOTO_ARENA,
            width: 640,
            height: 400,
            caption: 'Вот концепт осадной арены «Цитадель Заката» для субботнего ивента! Как тебе свет?'
          },
          createdAt: now - 2 * hr - 10 * min,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        },
        {
          id: 'seed-alina-2',
          chatId: 'dm-u-alina',
          authorId: myId,
          type: 'text',
          text: 'Выглядит потрясающе! Особенно контраст заката с башнями. Давай добавим чуть шире ворота по центру, чтобы кланы не застревали.',
          createdAt: now - 1 * hr - 20 * min,
          editedAt: null,
          status: 'read',
          replyToId: 'seed-alina-photo',
          forwardedFrom: null
        },
        {
          id: 'seed-alina-3',
          chatId: 'dm-u-alina',
          authorId: 'u-alina',
          type: 'sticker',
          text: '',
          sticker: stickerFire,
          createdAt: now - 47 * min,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        }
      ]
    };

    // 5. Private DM: Дмитрий Соколов (unread 1, link + CRM invite card)
    const dmitryChat = {
      id: 'dm-u-dmitry',
      type: 'private',
      peerUserId: 'u-dmitry',
      title: 'Дмитрий Соколов',
      description: 'Сооснователь и куратор экономики',
      avatarColor: '#a855f7',
      avatarEmoji: '',
      photoDataUrl: '',
      memberIds: [myId, 'u-dmitry'],
      adminIds: [],
      creatorId: null,
      pinned: false,
      pinOrder: 0,
      muted: false,
      unreadCount: 1,
      markedUnread: false,
      pinnedMessageId: null,
      draft: '',
      createdAt: now - 4 * day,
      updatedAt: now - 1 * hr - 12 * min,
      messages: [
        {
          id: 'seed-dmitry-1',
          chatId: 'dm-u-dmitry',
          authorId: 'u-dmitry',
          type: 'text',
          text: 'Обновил сводку по инфляции золота и рецепту стального каркаса: https://laconio.gg/economy/q4-report',
          createdAt: now - 3 * hr,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        },
        {
          id: 'seed-dmitry-2',
          chatId: 'dm-u-dmitry',
          authorId: myId,
          type: 'invite',
          text: 'Приглашение в **Спринт и релизы** (Laconio Paxmain · Разработка и сервер)',
          invite: {
            kind: 'list',
            serverId: 'srv-laconio-rpg',
            serverName: 'Laconio Paxmain',
            spaceId: 'dev',
            spaceName: 'Разработка и сервер',
            targetId: 'list-rpg-sprint',
            targetName: 'Спринт и релизы',
            targetType: 'dev-board',
            color: '#7b68ee'
          },
          createdAt: now - 2 * hr - 20 * min,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        },
        {
          id: 'seed-dmitry-3',
          chatId: 'dm-u-dmitry',
          authorId: 'u-dmitry',
          type: 'text',
          text: 'Зашёл на доску, оставил коммент в `DEV-101`. Глянешь перед созвоном?',
          createdAt: now - 1 * hr - 12 * min,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        }
      ]
    };

    // 6. Group Chat: Dev & Ops (code blocks, voice, link)
    const devOpsGroup = {
      id: 'grp-dev-ops',
      type: 'group',
      peerUserId: null,
      title: 'Dev & Ops',
      description: 'Инженерный чат: серверное ядро Paper, плагины Factories/CulinaryCore и MCP-мост.',
      avatarColor: '#0ea5e9',
      avatarEmoji: '⚙️',
      photoDataUrl: '',
      memberIds: ['u-alexey', 'u-ivan', 'u-sergey'],
      adminIds: ['u-alexey', 'u-ivan'],
      creatorId: myId,
      pinned: false,
      pinOrder: 0,
      muted: false,
      unreadCount: 0,
      markedUnread: false,
      pinnedMessageId: null,
      draft: '',
      createdAt: now - 5 * day,
      updatedAt: now - 3 * hr - 5 * min,
      messages: [
        {
          id: 'seed-devops-svc-1',
          chatId: 'grp-dev-ops',
          authorId: 'system',
          type: 'service',
          text: 'Вы создали группу «Dev & Ops»',
          service: { kind: 'group_created', actorId: myId },
          createdAt: now - 5 * day,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        },
        {
          id: 'seed-devops-1',
          chatId: 'grp-dev-ops',
          authorId: 'u-sergey',
          type: 'text',
          text: 'Включил атомарную блокировку вывода на Прессе Т2:\n```java\nsynchronized (press.outputLock()) {\n  if (hopper.canAccept(item)) press.flush();\n}\n```\nЛог ошибок чистый, дубликаты исчезли.',
          createdAt: now - 5 * hr,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        },
        {
          id: 'seed-devops-2',
          chatId: 'grp-dev-ops',
          authorId: 'u-ivan',
          type: 'text',
          text: 'Проверил PR https://github.com/laconio/factories/pull/48 — мержим в `main`!',
          createdAt: now - 3 * hr - 20 * min,
          editedAt: null,
          status: 'read',
          replyToId: 'seed-devops-1',
          forwardedFrom: null
        },
        {
          id: 'seed-devops-3',
          chatId: 'grp-dev-ops',
          authorId: myId,
          type: 'text',
          text: 'Отличная работа, парни. Как только задеплоим, соберём метрики за 24 часа.',
          createdAt: now - 3 * hr - 5 * min,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        }
      ]
    };

    // 7. Private DM: Максим Громов (Muted, with persisted draft preview!)
    const maksimChat = {
      id: 'dm-u-maksim',
      type: 'private',
      peerUserId: 'u-maksim',
      title: 'Максим Громов',
      description: 'Старший модератор комьюнити',
      avatarColor: '#10b981',
      avatarEmoji: '',
      photoDataUrl: '',
      memberIds: [myId, 'u-maksim'],
      adminIds: [],
      creatorId: null,
      pinned: false,
      pinOrder: 0,
      muted: true,
      unreadCount: 0,
      markedUnread: false,
      pinnedMessageId: null,
      draft: 'Максим, скинь сводку по тикетам к 18:00',
      createdAt: now - 3 * day,
      updatedAt: now - day + 2 * hr,
      messages: [
        {
          id: 'seed-maksim-1',
          chatId: 'dm-u-maksim',
          authorId: 'u-maksim',
          type: 'text',
          text: 'Привет! По жалобе на рецепт стального каркаса собрали 14 тикетов, всё уже привязано к `DEV-101`.',
          createdAt: now - day + 1 * hr,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        },
        {
          id: 'seed-maksim-2',
          chatId: 'dm-u-maksim',
          authorId: myId,
          type: 'text',
          text: 'Спасибо, Максим! Держи в курсе, если будут новые репорты.',
          createdAt: now - day + 2 * hr,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        }
      ]
    };

    // Seeded Call History
    const calls = [
      {
        id: 'call-seed-1',
        chatId: 'dm-u-ivan',
        peerUserId: 'u-ivan',
        title: 'Иван Морозов',
        kind: 'voice',
        direction: 'outgoing',
        durationSec: 412,
        createdAt: now - 3 * hr - 30 * min
      },
      {
        id: 'call-seed-2',
        chatId: 'dm-u-dmitry',
        peerUserId: 'u-dmitry',
        title: 'Дмитрий Соколов',
        kind: 'video',
        direction: 'incoming',
        durationSec: 1185,
        createdAt: now - day + 4 * hr
      },
      {
        id: 'call-seed-3',
        chatId: 'dm-u-alina',
        peerUserId: 'u-alina',
        title: 'Алина Белова',
        kind: 'voice',
        direction: 'missed',
        durationSec: 0,
        createdAt: now - 2 * day + 6 * hr
      }
    ];

    return {
      version: SNAPSHOT_VERSION,
      chats: [ivanChat, teamGroup, savedChat, alinaChat, dmitryChat, devOpsGroup, maksimChat],
      settings: Object.assign({}, DEFAULT_SETTINGS),
      calls: calls,
      activeChatId: null
    };
  }

  /* ------------------------------------------------------------------------
     Normalization & Legacy dmThreads Migration
     ------------------------------------------------------------------------ */
  function ensureSavedChatExists() {
    const hasSaved = state.chats.some(function (c) { return c && c.id === 'saved'; });
    if (!hasSaved) {
      const curUser = getCurrentUser();
      const myId = curUser ? curUser.id : 'u-alexey';
      state.chats.push({
        id: 'saved',
        type: 'saved',
        peerUserId: null,
        title: 'Избранное',
        description: 'Ваши облачные заметки, ссылки и пересланные сообщения.',
        avatarColor: '#40a7e3',
        avatarEmoji: '',
        photoDataUrl: '',
        memberIds: [myId],
        adminIds: [myId],
        creatorId: myId,
        pinned: false,
        pinOrder: 0,
        muted: false,
        unreadCount: 0,
        markedUnread: false,
        pinnedMessageId: null,
        draft: '',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: []
      });
    }
  }

  function normalizeChat(c) {
    if (!c || typeof c !== 'object') return null;
    // Enforce strict 3 chat types: saved, private, group (no channels/bots)
    if (c.type !== 'saved' && c.type !== 'private' && c.type !== 'group') return null;
    const chat = Object.assign({
      id: c.id || uid('chat'),
      type: c.type,
      peerUserId: c.peerUserId || null,
      title: c.title || (c.type === 'saved' ? 'Избранное' : 'Чат'),
      description: c.description || '',
      avatarColor: c.avatarColor || '#40a7e3',
      avatarEmoji: c.avatarEmoji || '',
      photoDataUrl: c.photoDataUrl || '',
      memberIds: Array.isArray(c.memberIds) ? c.memberIds.slice() : [],
      adminIds: Array.isArray(c.adminIds) ? c.adminIds.slice() : [],
      creatorId: c.creatorId || null,
      pinned: !!c.pinned,
      pinOrder: Number(c.pinOrder) || 0,
      muted: !!c.muted,
      unreadCount: Math.max(0, Number(c.unreadCount) || 0),
      markedUnread: !!c.markedUnread,
      pinnedMessageId: c.pinnedMessageId || null,
      draft: typeof c.draft === 'string' ? c.draft : '',
      createdAt: Number(c.createdAt) || Date.now(),
      updatedAt: Number(c.updatedAt) || Date.now(),
      messages: Array.isArray(c.messages) ? c.messages.slice() : []
    }, c);

    // Sync private chat title & avatar from live CRM user
    if (chat.type === 'private' && chat.peerUserId) {
      const peer = getUser(chat.peerUserId);
      if (peer) {
        chat.title = peer.name || chat.title;
        chat.avatarColor = peer.avatarColor || chat.avatarColor;
        chat.description = peer.title || chat.description;
      }
    }
    return chat;
  }

  function syncLegacyDmThreads(legacyThreads) {
    if (!legacyThreads || typeof legacyThreads !== 'object') return false;
    const curUser = getCurrentUser();
    const myId = curUser ? curUser.id : 'u-alexey';
    let changed = false;

    Object.keys(legacyThreads).forEach(function (peerId) {
      const th = legacyThreads[peerId];
      if (!th || !peerId || peerId === myId) return;
      const peer = getUser(peerId);
      if (peer && peer.isAI) return; // no bots

      const msgs = Array.isArray(th.messages) ? th.messages : [];
      if (!msgs.length && !th.hasUnread) return;

      const chatId = openOrCreateDmByUserId(peerId, { silent: true });
      const chat = getChat(chatId);
      if (!chat) return;

      const existingIds = new Set(chat.messages.map(function (m) { return m.id; }));
      let addedCount = 0;

      msgs.forEach(function (lm) {
        if (!lm || !lm.id || existingIds.has(lm.id)) return;
        const ts = lm.isoTimestamp ? Date.parse(lm.isoTimestamp) : (Number(th.updatedAt) || Date.now());
        const normalizedMsg = {
          id: lm.id,
          chatId: chat.id,
          authorId: lm.authorId || peerId,
          type: lm.invite ? 'invite' : 'text',
          text: String(lm.text || ''),
          invite: lm.invite ? safeClone(lm.invite) : null,
          createdAt: Number.isFinite(ts) ? ts : Date.now(),
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        };
        chat.messages.push(normalizedMsg);
        existingIds.add(lm.id);
        addedCount += 1;
        if (normalizedMsg.createdAt > chat.updatedAt) {
          chat.updatedAt = normalizedMsg.createdAt;
        }
      });

      if (addedCount > 0) {
        chat.messages.sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
        if (th.hasUnread && chat.unreadCount === 0) {
          chat.unreadCount = 1;
        }
        changed = true;
      }
    });

    if (changed) {
      persistState({ skipWorkspace: true });
      notifyBridgeUnread();
      emit('chat:updated', {});
    }
    return changed;
  }

  /* ------------------------------------------------------------------------
     Initialization & Snapshots
     ------------------------------------------------------------------------ */
  function init(bridgeObj) {
    if (bridgeObj && typeof bridgeObj === 'object') {
      bridge = bridgeObj;
    }

    if (isInitializing) {
      return exportSnapshot();
    }

    const wasInitialized = initialized;
    isInitializing = true;
    try {
      if (!initialized) {
        const persisted = loadPersistedState();
        if (persisted) {
          state = {
            version: SNAPSHOT_VERSION,
            chats: (persisted.chats || []).map(normalizeChat).filter(Boolean),
            settings: Object.assign({}, DEFAULT_SETTINGS, persisted.settings || {}),
            calls: Array.isArray(persisted.calls) ? persisted.calls.slice() : [],
            activeChatId: persisted.activeChatId || null
          };
        } else {
          state = buildSeedState();
        }
        ensureSavedChatExists();
        initialized = true;
      } else {
        // Refresh private chat user metadata on re-init
        state.chats = state.chats.map(normalizeChat).filter(Boolean);
        ensureSavedChatExists();
      }

      if (bridge && typeof bridge.getLegacyDmThreads === 'function') {
        try {
          syncLegacyDmThreads(bridge.getLegacyDmThreads());
        } catch (_) {}
      }

      persistState({ skipWorkspace: true });
      emit('init', { chatsCount: state.chats.length });
    } finally {
      isInitializing = false;
    }

    if (!wasInitialized) {
      scheduleTimer(function () {
        notifyBridgeUnread();
      }, 0);
    }

    return exportSnapshot();
  }

  function isInitialized() {
    return initialized;
  }

  function getBridge() {
    return bridge;
  }

  function exportSnapshot() {
    return safeClone({
      version: SNAPSHOT_VERSION,
      updatedAt: Date.now(),
      activeChatId: state.activeChatId || null,
      settings: Object.assign({}, DEFAULT_SETTINGS, state.settings || {}),
      chats: state.chats || [],
      calls: state.calls || []
    });
  }

  function importSnapshot(snap) {
    if (!snap || typeof snap !== 'object' || !Array.isArray(snap.chats)) {
      return false;
    }
    clearAllTimers();
    state = {
      version: SNAPSHOT_VERSION,
      chats: snap.chats.map(normalizeChat).filter(Boolean),
      settings: Object.assign({}, DEFAULT_SETTINGS, snap.settings || {}),
      calls: Array.isArray(snap.calls) ? safeClone(snap.calls) : [],
      activeChatId: snap.activeChatId || null
    };
    ensureSavedChatExists();
    initialized = true;
    persistState({ skipWorkspace: true });
    notifyBridgeUnread();
    emit('snapshot_imported', {});
    return true;
  }

  function resetToSeed() {
    clearAllTimers();
    state = buildSeedState();
    ensureSavedChatExists();
    initialized = true;
    persistState();
    notifyBridgeUnread();
    emit('snapshot_imported', {});
    return true;
  }

  /* ------------------------------------------------------------------------
     Chat Queries & Sorting
     ------------------------------------------------------------------------ */
  function getChat(chatId) {
    if (!chatId) return null;
    const chat = state.chats.find(function (c) { return c && c.id === chatId; }) || null;
    if (chat && chat.type === 'private' && chat.peerUserId) {
      const peer = getUser(chat.peerUserId);
      if (peer) {
        chat.title = peer.name || chat.title;
        chat.avatarColor = peer.avatarColor || chat.avatarColor;
        chat.description = peer.title || chat.description;
      }
    }
    return chat;
  }

  function getSavedChat() {
    ensureSavedChatExists();
    return getChat('saved');
  }

  function getChats() {
    ensureSavedChatExists();
    return state.chats.slice().sort(function (a, b) {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      if (a.pinned && b.pinned) {
        const poDiff = (a.pinOrder || 0) - (b.pinOrder || 0);
        if (poDiff !== 0) return poDiff;
      }
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
  }

  function openOrCreateDmByUserId(peerUserId, opts) {
    if (!peerUserId) return null;
    const curUser = getCurrentUser();
    if (curUser && peerUserId === curUser.id) {
      return getSavedChat().id;
    }
    const peer = getUser(peerUserId);
    if (peer && peer.isAI) return null; // strictly no bots

    const chatId = 'dm-' + peerUserId;
    let chat = getChat(chatId);
    if (!chat) {
      chat = {
        id: chatId,
        type: 'private',
        peerUserId: peerUserId,
        title: peer ? peer.name : peerUserId,
        description: peer ? (peer.title || '') : '',
        avatarColor: peer ? (peer.avatarColor || '#40a7e3') : '#40a7e3',
        avatarEmoji: '',
        photoDataUrl: '',
        memberIds: [curUser ? curUser.id : 'u-alexey', peerUserId],
        adminIds: [],
        creatorId: null,
        pinned: false,
        pinOrder: 0,
        muted: false,
        unreadCount: 0,
        markedUnread: false,
        pinnedMessageId: null,
        draft: '',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: []
      };
      state.chats.push(chat);
      if (!opts || !opts.silent) {
        persistState();
        emit('chat:created', { chatId: chat.id });
      }
    }
    return chat.id;
  }

  function openDm(peerUserId) {
    const chatId = openOrCreateDmByUserId(peerUserId);
    if (!chatId) return null;
    state.activeChatId = chatId;
    markAsRead(chatId);
    emit('open_chat', { chatId: chatId, peerUserId: peerUserId });
    return getChat(chatId);
  }

  /* ------------------------------------------------------------------------
     Group CRUD
     ------------------------------------------------------------------------ */
  function createGroup(opts) {
    const params = opts || {};
    const curUser = getCurrentUser();
    const myId = curUser ? curUser.id : 'u-alexey';
    const title = String(params.title || '').trim() || 'Новая группа';

    const memberSet = new Set([myId]);
    if (Array.isArray(params.memberIds)) {
      params.memberIds.forEach(function (id) {
        const u = getUser(id);
        if (id && (!u || !u.isAI)) memberSet.add(id);
      });
    }

    const now = Date.now();
    const chatId = uid('grp');
    const chat = {
      id: chatId,
      type: 'group',
      peerUserId: null,
      title: title,
      description: String(params.description || '').trim(),
      avatarColor: params.avatarColor || TG_AUTHOR_COLORS[Math.floor(Math.random() * TG_AUTHOR_COLORS.length)],
      avatarEmoji: params.avatarEmoji || '',
      photoDataUrl: params.photoDataUrl || '',
      memberIds: Array.from(memberSet),
      adminIds: [myId],
      creatorId: myId,
      pinned: false,
      pinOrder: 0,
      muted: false,
      unreadCount: 0,
      markedUnread: false,
      pinnedMessageId: null,
      draft: '',
      createdAt: now,
      updatedAt: now,
      messages: [
        {
          id: uid('msg'),
          chatId: chatId,
          authorId: 'system',
          type: 'service',
          text: 'Вы создали группу «' + title + '»',
          service: { kind: 'group_created', actorId: myId },
          createdAt: now,
          editedAt: null,
          status: 'read',
          replyToId: null,
          forwardedFrom: null
        }
      ]
    };

    state.chats.unshift(chat);
    state.activeChatId = chatId;
    persistState();
    emit('chat:created', { chatId: chatId });
    return chat;
  }

  function appendServiceMessage(chat, text, serviceMeta) {
    const now = Date.now();
    const msg = {
      id: uid('msg'),
      chatId: chat.id,
      authorId: 'system',
      type: 'service',
      text: text,
      service: serviceMeta || { kind: 'info' },
      createdAt: now,
      editedAt: null,
      status: 'read',
      replyToId: null,
      forwardedFrom: null
    };
    chat.messages.push(msg);
    chat.updatedAt = now;
    return msg;
  }

  function updateGroupInfo(chatId, patch) {
    const chat = getChat(chatId);
    if (!chat || chat.type !== 'group' || !patch) return null;
    const prevTitle = chat.title;
    if (typeof patch.title === 'string' && patch.title.trim()) {
      chat.title = patch.title.trim();
    }
    if (typeof patch.description === 'string') {
      chat.description = patch.description.trim();
    }
    if (typeof patch.avatarColor === 'string' && patch.avatarColor) {
      chat.avatarColor = patch.avatarColor;
    }
    if (typeof patch.avatarEmoji === 'string') {
      chat.avatarEmoji = patch.avatarEmoji;
    }
    if (typeof patch.photoDataUrl === 'string') {
      chat.photoDataUrl = patch.photoDataUrl;
    }

    if (chat.title !== prevTitle) {
      const cur = getCurrentUser();
      appendServiceMessage(chat, 'Название группы изменено на «' + chat.title + '»', {
        kind: 'group_renamed',
        actorId: cur ? cur.id : null
      });
    }
    persistState();
    emit('chat:updated', { chatId: chat.id });
    return chat;
  }

  function addGroupMembers(chatId, userIds) {
    const chat = getChat(chatId);
    if (!chat || chat.type !== 'group') return null;
    const list = Array.isArray(userIds) ? userIds : [userIds];
    const addedNames = [];
    const addedIds = [];

    list.forEach(function (id) {
      if (!id || chat.memberIds.includes(id)) return;
      const u = getUser(id);
      if (u && u.isAI) return;
      chat.memberIds.push(id);
      addedIds.push(id);
      addedNames.push(u ? u.name : id);
    });

    if (addedIds.length) {
      const cur = getCurrentUser();
      appendServiceMessage(
        chat,
        'Вы добавили ' + addedNames.join(', '),
        { kind: 'member_added', actorId: cur ? cur.id : null, targetIds: addedIds }
      );
      persistState();
      emit('chat:updated', { chatId: chat.id });
    }
    return chat;
  }

  function removeGroupMember(chatId, userId) {
    const chat = getChat(chatId);
    if (!chat || chat.type !== 'group' || !userId) return null;
    const idx = chat.memberIds.indexOf(userId);
    if (idx === -1) return chat;
    chat.memberIds.splice(idx, 1);
    chat.adminIds = (chat.adminIds || []).filter(function (id) { return id !== userId; });

    const u = getUser(userId);
    const cur = getCurrentUser();
    appendServiceMessage(
      chat,
      (u ? u.name : userId) + ' удалён(а) из группы',
      { kind: 'member_removed', actorId: cur ? cur.id : null, targetIds: [userId] }
    );
    persistState();
    emit('chat:updated', { chatId: chat.id });
    return chat;
  }

  function toggleGroupAdmin(chatId, userId) {
    const chat = getChat(chatId);
    if (!chat || chat.type !== 'group' || !userId) return null;
    if (!chat.memberIds.includes(userId)) return chat;
    chat.adminIds = Array.isArray(chat.adminIds) ? chat.adminIds : [];
    const idx = chat.adminIds.indexOf(userId);
    if (idx === -1) {
      chat.adminIds.push(userId);
    } else if (userId !== chat.creatorId) {
      chat.adminIds.splice(idx, 1);
    }
    persistState();
    emit('chat:updated', { chatId: chat.id });
    return chat;
  }

  function leaveGroup(chatId) {
    const chat = getChat(chatId);
    if (!chat || chat.type !== 'group') return false;
    return deleteChat(chatId);
  }

  /* ------------------------------------------------------------------------
     Chat List Actions: Pin, Mute, Unread, Draft, Clear, Delete
     ------------------------------------------------------------------------ */
  function togglePinChat(chatId) {
    const chat = getChat(chatId);
    if (!chat) return { ok: false, pinned: false, error: 'Чат не найден' };
    if (chat.pinned) {
      chat.pinned = false;
      chat.pinOrder = 0;
    } else {
      const pinnedChats = state.chats.filter(function (c) { return c && c.pinned; });
      if (pinnedChats.length >= MAX_PINNED_CHATS) {
        return {
          ok: false,
          pinned: false,
          error: 'Можно закрепить максимум ' + MAX_PINNED_CHATS + ' чатов'
        };
      }
      const maxOrder = pinnedChats.reduce(function (mx, c) {
        return Math.max(mx, Number(c.pinOrder) || 0);
      }, 0);
      chat.pinned = true;
      chat.pinOrder = maxOrder + 1;
    }
    persistState();
    emit('chat:updated', { chatId: chat.id });
    return { ok: true, pinned: chat.pinned };
  }

  function setMuteChat(chatId, muted) {
    const chat = getChat(chatId);
    if (!chat) return false;
    chat.muted = !!muted;
    persistState();
    notifyBridgeUnread();
    emit('chat:updated', { chatId: chat.id });
    return chat.muted;
  }

  function toggleMuteChat(chatId) {
    const chat = getChat(chatId);
    if (!chat) return false;
    return setMuteChat(chatId, !chat.muted);
  }

  function markAsRead(chatId) {
    const chat = getChat(chatId);
    if (!chat) return false;
    const hadUnread = chat.unreadCount > 0 || chat.markedUnread;
    chat.unreadCount = 0;
    chat.markedUnread = false;
    if (hadUnread) {
      persistState();
      notifyBridgeUnread();
      emit('read', { chatId: chat.id });
    }
    return true;
  }

  function markAsUnread(chatId) {
    const chat = getChat(chatId);
    if (!chat) return false;
    chat.markedUnread = true;
    if (chat.unreadCount < 1) chat.unreadCount = 1;
    persistState();
    notifyBridgeUnread();
    emit('chat:updated', { chatId: chat.id });
    return true;
  }

  function getUnreadStats() {
    let total = 0;
    let unmuted = 0;
    let chatsWithUnread = 0;
    let unmutedChatsWithUnread = 0;

    (state.chats || []).forEach(function (c) {
      if (!c) return;
      const cnt = Math.max(0, Number(c.unreadCount) || 0) || (c.markedUnread ? 1 : 0);
      if (cnt > 0) {
        total += cnt;
        chatsWithUnread += 1;
        if (!c.muted) {
          unmuted += cnt;
          unmutedChatsWithUnread += 1;
        }
      }
    });

    return {
      total: total,
      unmuted: unmuted,
      chatsWithUnread: chatsWithUnread,
      unmutedChatsWithUnread: unmutedChatsWithUnread
    };
  }

  function getTotalUnreadCount() {
    // Classic Telegram badge counts unmuted unread messages
    return getUnreadStats().unmuted;
  }

  function setDraft(chatId, text) {
    const chat = getChat(chatId);
    if (!chat) return;
    const next = String(text == null ? '' : text);
    if (chat.draft === next) return;
    chat.draft = next;
    persistState({ skipWorkspace: true });
    emit('draft', { chatId: chat.id, draft: next });
  }

  function getDraft(chatId) {
    const chat = getChat(chatId);
    return chat ? (chat.draft || '') : '';
  }

  function clearChatHistory(chatId) {
    const chat = getChat(chatId);
    if (!chat) return false;
    chat.messages = [];
    chat.pinnedMessageId = null;
    chat.unreadCount = 0;
    chat.markedUnread = false;
    persistState();
    notifyBridgeUnread();
    emit('chat:updated', { chatId: chat.id });
    return true;
  }

  function deleteChat(chatId) {
    const idx = state.chats.findIndex(function (c) { return c && c.id === chatId; });
    if (idx === -1) return false;
    if (chatId === 'saved') {
      // Saved Messages stays available; clearing its history instead
      return clearChatHistory('saved');
    }
    state.chats.splice(idx, 1);
    if (state.activeChatId === chatId) {
      state.activeChatId = null;
    }
    persistState();
    notifyBridgeUnread();
    emit('chat:deleted', { chatId: chatId });
    return true;
  }

  /* ------------------------------------------------------------------------
     Messages: Send, Read Receipts, Typing, Auto-Reply, Edit, Delete, Forward, Pin
     ------------------------------------------------------------------------ */
  function getMessages(chatId) {
    const chat = getChat(chatId);
    return chat ? chat.messages.slice() : [];
  }

  function getMessage(chatId, messageId) {
    const chat = getChat(chatId);
    if (!chat || !messageId) return null;
    return chat.messages.find(function (m) { return m && m.id === messageId; }) || null;
  }

  function setPeerTyping(chatId, userId, durationMs) {
    if (!chatId || !userId) return;
    if (!typingState[chatId]) typingState[chatId] = new Map();
    const prev = typingState[chatId].get(userId);
    if (prev) clearTimeout(prev);
    const tid = scheduleTimer(function () {
      if (typingState[chatId]) {
        typingState[chatId].delete(userId);
        emit('typing', { chatId: chatId, userIds: Array.from(typingState[chatId].keys()) });
      }
    }, durationMs || 2000);
    typingState[chatId].set(userId, tid);
    emit('typing', { chatId: chatId, userIds: Array.from(typingState[chatId].keys()) });
  }

  function clearPeerTyping(chatId, userId) {
    const m = typingState[chatId];
    if (!m) return;
    const tid = m.get(userId);
    if (tid) clearTimeout(tid);
    m.delete(userId);
    emit('typing', { chatId: chatId, userIds: Array.from(m.keys()) });
  }

  function scheduleDeliveryAndDemoReply(chat, msg) {
    // 1. sending -> sent (180ms)
    scheduleTimer(function () {
      const liveMsg = getMessage(chat.id, msg.id);
      if (!liveMsg) return;
      liveMsg.status = 'sent';
      persistState({ skipWorkspace: true });
      emit('message:updated', { chatId: chat.id, messageId: liveMsg.id });
    }, 180);

    // 2. sent -> read
    let shouldMarkRead = chat.type === 'saved';
    let onlinePeerId = null;
    const cur = getCurrentUser();
    const myId = cur ? cur.id : 'u-alexey';

    if (chat.type === 'private') {
      const peer = getUser(chat.peerUserId);
      if (peer && peer.status === 'online') {
        shouldMarkRead = true;
        onlinePeerId = peer.id;
      }
    } else if (chat.type === 'group') {
      const onlineMembers = (chat.memberIds || []).filter(function (id) {
        if (id === myId) return false;
        const u = getUser(id);
        return u && u.status === 'online';
      });
      if (onlineMembers.length) {
        shouldMarkRead = true;
        onlinePeerId = onlineMembers[Math.floor(Math.random() * onlineMembers.length)];
      }
    }

    if (shouldMarkRead) {
      const readDelay = chat.type === 'saved' ? 320 : (850 + Math.floor(Math.random() * 550));
      scheduleTimer(function () {
        const liveMsg = getMessage(chat.id, msg.id);
        if (!liveMsg) return;
        liveMsg.status = 'read';
        persistState({ skipWorkspace: true });
        emit('message:updated', { chatId: chat.id, messageId: liveMsg.id });
      }, readDelay);
    }

    // 3. Optional tasteful demo colleague reply (private DMs, throttled >= 10s)
    if (
      state.settings &&
      state.settings.autoReplyDemo &&
      chat.type === 'private' &&
      onlinePeerId &&
      msg.type !== 'service'
    ) {
      const now = Date.now();
      const lastAt = lastAutoReplyAt[chat.id] || 0;
      if (now - lastAt < 10000) return;
      lastAutoReplyAt[chat.id] = now;

      const typingStart = 1200 + Math.floor(Math.random() * 450);
      const typingDur = 1400 + Math.floor(Math.random() * 600);

      scheduleTimer(function () {
        const liveChat = getChat(chat.id);
        if (!liveChat) return;
        setPeerTyping(chat.id, onlinePeerId, typingDur + 200);

        scheduleTimer(function () {
          const targetChat = getChat(chat.id);
          if (!targetChat) return;
          clearPeerTyping(chat.id, onlinePeerId);

          const pool = AUTO_REPLIES_BY_USER[onlinePeerId] || GENERIC_AUTO_REPLIES;
          const replyText = pool[Math.floor(Math.random() * pool.length)];
          const replyMsg = {
            id: uid('msg'),
            chatId: targetChat.id,
            authorId: onlinePeerId,
            type: 'text',
            text: replyText,
            createdAt: Date.now(),
            editedAt: null,
            status: 'read',
            replyToId: null,
            forwardedFrom: null
          };
          targetChat.messages.push(replyMsg);
          targetChat.updatedAt = replyMsg.createdAt;
          if (state.activeChatId && state.activeChatId !== targetChat.id) {
            targetChat.unreadCount = (targetChat.unreadCount || 0) + 1;
            notifyBridgeUnread();
          }
          playSound('incoming');
          persistState();
          emit('message:added', { chatId: targetChat.id, messageId: replyMsg.id, message: replyMsg });
        }, typingDur);
      }, typingStart);
    }
  }

  function sendMessage(chatId, payload) {
    const chat = getChat(chatId);
    if (!chat) return null;

    const p = typeof payload === 'string' ? { type: 'text', text: payload } : (payload || {});
    const type = p.type || 'text';
    const curUser = getCurrentUser();
    const myId = curUser ? curUser.id : 'u-alexey';

    if (type === 'text') {
      const trimmed = String(p.text || '').trim();
      if (!trimmed) return null;
      p.text = trimmed;
    }

    const now = Date.now();
    const msg = {
      id: uid('msg'),
      chatId: chat.id,
      authorId: p.authorId || myId,
      type: type,
      text: String(p.text || ''),
      createdAt: now,
      editedAt: null,
      status: type === 'service' ? 'read' : 'sending',
      replyToId: p.replyToId || null,
      forwardedFrom: p.forwardedFrom ? safeClone(p.forwardedFrom) : null,
      photo: p.photo ? safeClone(p.photo) : null,
      file: p.file ? safeClone(p.file) : null,
      voice: p.voice ? safeClone(p.voice) : null,
      sticker: p.sticker ? safeClone(p.sticker) : null,
      service: p.service ? safeClone(p.service) : null,
      invite: p.invite ? safeClone(p.invite) : null
    };

    chat.messages.push(msg);
    chat.updatedAt = now;
    if (type !== 'service') {
      chat.draft = '';
      chat.unreadCount = 0;
      chat.markedUnread = false;
    }

    playSound('send');
    persistState();
    notifyBridgeUnread();
    emit('message:added', { chatId: chat.id, messageId: msg.id, message: msg });

    if (type !== 'service' && msg.authorId === myId) {
      scheduleDeliveryAndDemoReply(chat, msg);
    }
    return msg;
  }

  function sendText(chatId, text, opts) {
    return sendMessage(chatId, {
      type: 'text',
      text: text,
      replyToId: opts && opts.replyToId ? opts.replyToId : null
    });
  }

  function sendPhoto(chatId, opts) {
    const p = opts || {};
    if (!p.dataUrl) return null;
    const caption = String(p.caption || '').trim();
    return sendMessage(chatId, {
      type: 'photo',
      text: caption,
      replyToId: p.replyToId || null,
      photo: {
        dataUrl: p.dataUrl,
        width: Number(p.width) || 640,
        height: Number(p.height) || 400,
        caption: caption
      }
    });
  }

  function sendFile(chatId, opts) {
    const p = opts || {};
    if (!p.name) return null;
    return sendMessage(chatId, {
      type: 'file',
      text: String(p.caption || '').trim(),
      replyToId: p.replyToId || null,
      file: {
        name: String(p.name),
        size: Number(p.size) || 0,
        mime: String(p.mime || 'application/octet-stream'),
        dataUrl: p.dataUrl || ''
      }
    });
  }

  function sendVoice(chatId, opts) {
    const p = opts || {};
    const dur = Math.max(1, Math.round(Number(p.durationSec) || 1));
    const wave = Array.isArray(p.waveform) && p.waveform.length
      ? p.waveform.slice()
      : makeWaveform(Date.now() % 997, 30);
    return sendMessage(chatId, {
      type: 'voice',
      text: '',
      replyToId: p.replyToId || null,
      voice: {
        durationSec: dur,
        waveform: wave,
        audioDataUrl: p.audioDataUrl || null,
        synthSeed: (Date.now() % 97) + 11
      }
    });
  }

  function sendSticker(chatId, packId, stickerId, opts) {
    const st = getSticker(packId, stickerId);
    if (!st) return null;
    return sendMessage(chatId, {
      type: 'sticker',
      text: '',
      replyToId: opts && opts.replyToId ? opts.replyToId : null,
      sticker: safeClone(st)
    });
  }

  function addInviteMessage(peerUserId, invitePayload, text) {
    if (!peerUserId || !invitePayload) return null;
    const chatId = openOrCreateDmByUserId(peerUserId);
    if (!chatId) return null;
    return sendMessage(chatId, {
      type: 'invite',
      text: text || ('Приглашение в **' + (invitePayload.targetName || 'CRM') + '**'),
      invite: safeClone(invitePayload)
    });
  }

  function editMessage(chatId, messageId, newText) {
    const chat = getChat(chatId);
    if (!chat) return null;
    const msg = getMessage(chatId, messageId);
    if (!msg) return null;
    const cur = getCurrentUser();
    const myId = cur ? cur.id : 'u-alexey';
    if (msg.authorId !== myId) return null;
    if (msg.type !== 'text' && msg.type !== 'photo') return null;

    const trimmed = String(newText || '').trim();
    if (msg.type === 'text' && !trimmed) return null;

    msg.text = trimmed;
    if (msg.type === 'photo' && msg.photo) {
      msg.photo.caption = trimmed;
    }
    msg.editedAt = Date.now();

    persistState();
    emit('message:updated', { chatId: chat.id, messageId: msg.id });
    return msg;
  }

  function deleteMessages(chatId, messageIds) {
    const chat = getChat(chatId);
    if (!chat) return 0;
    const ids = new Set(Array.isArray(messageIds) ? messageIds : [messageIds]);
    if (!ids.size) return 0;

    const before = chat.messages.length;
    chat.messages = chat.messages.filter(function (m) {
      return !ids.has(m.id);
    });
    const removed = before - chat.messages.length;

    if (chat.pinnedMessageId && ids.has(chat.pinnedMessageId)) {
      chat.pinnedMessageId = null;
    }

    if (removed > 0) {
      const last = chat.messages[chat.messages.length - 1];
      if (last && last.createdAt) {
        chat.updatedAt = last.createdAt;
      }
      persistState();
      emit('message:deleted', { chatId: chat.id, messageIds: Array.from(ids) });
    }
    return removed;
  }

  function forwardMessages(fromChatId, messageIds, toChatId) {
    const srcChat = getChat(fromChatId);
    const dstChat = getChat(toChatId);
    if (!srcChat || !dstChat) return [];

    const idList = Array.isArray(messageIds) ? messageIds : [messageIds];
    const idSet = new Set(idList);
    const ordered = srcChat.messages.filter(function (m) {
      return m && idSet.has(m.id) && m.type !== 'service';
    });
    if (!ordered.length) return [];

    const cur = getCurrentUser();
    const myId = cur ? cur.id : 'u-alexey';
    const created = [];

    ordered.forEach(function (orig) {
      const origAuthor = getUser(orig.authorId);
      const fwdName = orig.forwardedFrom
        ? orig.forwardedFrom.name
        : (origAuthor ? origAuthor.name : 'Пользователь');
      const fwdUserId = orig.forwardedFrom
        ? orig.forwardedFrom.userId
        : orig.authorId;

      const fwdMsg = sendMessage(dstChat.id, {
        authorId: myId,
        type: orig.type,
        text: orig.text,
        photo: orig.photo,
        file: orig.file,
        voice: orig.voice,
        sticker: orig.sticker,
        invite: orig.invite,
        forwardedFrom: {
          name: fwdName,
          userId: fwdUserId || null,
          sourceChatId: fromChatId,
          sourceMsgId: orig.id
        }
      });
      if (fwdMsg) created.push(fwdMsg);
    });

    return created;
  }

  function pinMessage(chatId, messageId) {
    const chat = getChat(chatId);
    const msg = getMessage(chatId, messageId);
    if (!chat || !msg || msg.type === 'service') return false;
    chat.pinnedMessageId = msg.id;

    const preview = getMessagePreviewText(msg);
    const shortPreview = preview.length > 48 ? preview.slice(0, 48) + '...' : preview;
    const cur = getCurrentUser();
    appendServiceMessage(
      chat,
      'Вы закрепили сообщение «' + shortPreview + '»',
      { kind: 'pinned', actorId: cur ? cur.id : null, messageId: msg.id }
    );
    persistState();
    emit('chat:updated', { chatId: chat.id, messageId: msg.id });
    return true;
  }

  function unpinMessage(chatId) {
    const chat = getChat(chatId);
    if (!chat || !chat.pinnedMessageId) return false;
    chat.pinnedMessageId = null;
    persistState();
    emit('chat:updated', { chatId: chat.id });
    return true;
  }

  function getPinnedMessage(chatId) {
    const chat = getChat(chatId);
    if (!chat || !chat.pinnedMessageId) return null;
    return getMessage(chatId, chat.pinnedMessageId);
  }

  function getReplyPreview(chatId, replyToId) {
    if (!replyToId) return null;
    const msg = getMessage(chatId, replyToId);
    if (!msg) return null;
    const author = getUser(msg.authorId);
    return {
      id: msg.id,
      authorId: msg.authorId,
      authorName: author ? author.name : 'Пользователь',
      snippet: getMessagePreviewText(msg),
      type: msg.type
    };
  }

  /* ------------------------------------------------------------------------
     Global & In-Chat Search + Shared Media Extractor
     ------------------------------------------------------------------------ */
  function searchChatsAndMessages(query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) {
      return { chats: getChats(), contacts: [], messages: [] };
    }

    const allChats = getChats();
    const activePeerIds = new Set();
    const matchedChats = [];
    const matchedMessages = [];

    allChats.forEach(function (chat) {
      if (chat.type === 'private' && chat.peerUserId) {
        activePeerIds.add(chat.peerUserId);
      }
      const peer = chat.type === 'private' ? getUser(chat.peerUserId) : null;
      const hay = [
        chat.title,
        chat.description,
        peer ? peer.username : '',
        peer ? peer.title : ''
      ].join(' ').toLowerCase();

      if (hay.includes(q)) {
        matchedChats.push(chat);
      }

      // Search messages inside chat (newest first for global search)
      for (let i = chat.messages.length - 1; i >= 0; i--) {
        const m = chat.messages[i];
        if (!m || m.type === 'service') continue;
        const mText = [
          m.text || '',
          m.file ? m.file.name : '',
          m.photo ? m.photo.caption : '',
          m.sticker ? m.sticker.label : ''
        ].join(' ').toLowerCase();

        if (mText.includes(q)) {
          matchedMessages.push({
            chatId: chat.id,
            chat: chat,
            message: m,
            snippet: getMessagePreviewText(m)
          });
          if (matchedMessages.length >= 40) break;
        }
      }
    });

    // Contacts (CRM users without active 1-to-1 chat yet)
    const matchedContacts = getContacts().filter(function (u) {
      if (activePeerIds.has(u.id)) return false;
      const hay = [u.name, u.username, u.title].join(' ').toLowerCase();
      return hay.includes(q);
    });

    return {
      chats: matchedChats,
      contacts: matchedContacts,
      messages: matchedMessages
    };
  }

  function searchInChat(chatId, query) {
    const chat = getChat(chatId);
    const q = String(query || '').trim().toLowerCase();
    if (!chat || !q) return [];
    const hits = [];
    chat.messages.forEach(function (m) {
      if (!m || m.type === 'service') return;
      const hay = [
        m.text || '',
        m.file ? m.file.name : '',
        m.photo ? m.photo.caption : ''
      ].join(' ').toLowerCase();
      if (hay.includes(q)) hits.push(m.id);
    });
    return hits;
  }

  function getSharedMedia(chatId) {
    const chat = getChat(chatId);
    const result = { photos: [], files: [], links: [], voice: [] };
    if (!chat) return result;

    // Return newest first for Info Panel media tabs
    for (let i = chat.messages.length - 1; i >= 0; i--) {
      const m = chat.messages[i];
      if (!m) continue;
      if (m.type === 'photo' && m.photo && m.photo.dataUrl) {
        result.photos.push(m);
      } else if (m.type === 'file' && m.file) {
        result.files.push(m);
      } else if (m.type === 'voice' && m.voice) {
        result.voice.push(m);
      }
      if (m.text) {
        const urls = extractLinks(m.text);
        urls.forEach(function (url) {
          result.links.push({
            messageId: m.id,
            url: url,
            text: m.text,
            createdAt: m.createdAt,
            authorId: m.authorId
          });
        });
      }
    }
    return result;
  }

  /* ------------------------------------------------------------------------
     Calls Log Tracker
     ------------------------------------------------------------------------ */
  function getCalls() {
    return (state.calls || []).slice().sort(function (a, b) {
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }

  function logCall(peerOrChatId, kind, durationSec) {
    const chat = getChat(peerOrChatId);
    let peerUserId = null;
    let chatId = null;
    let title = 'Звонок';

    if (chat) {
      chatId = chat.id;
      peerUserId = chat.peerUserId || null;
      title = chat.title;
    } else {
      const u = getUser(peerOrChatId);
      peerUserId = u ? u.id : peerOrChatId;
      chatId = peerUserId ? ('dm-' + peerUserId) : null;
      title = u ? u.name : String(peerOrChatId || 'Звонок');
    }

    const entry = {
      id: uid('call'),
      chatId: chatId,
      peerUserId: peerUserId,
      title: title,
      kind: kind === 'video' ? 'video' : 'voice',
      direction: 'outgoing',
      durationSec: Math.max(0, Math.round(Number(durationSec) || 0)),
      createdAt: Date.now()
    };

    state.calls = Array.isArray(state.calls) ? state.calls : [];
    state.calls.unshift(entry);
    if (state.calls.length > 50) state.calls.length = 50;

    if (chat && chat.type !== 'saved') {
      const kindLabel = entry.kind === 'video' ? 'Видеозвонок' : 'Голосовой звонок';
      appendServiceMessage(chat, kindLabel + ' • ' + formatTime(entry.createdAt), {
        kind: 'call',
        callKind: entry.kind,
        durationSec: entry.durationSec
      });
    }

    persistState();
    emit('calls', { call: entry, chatId: chatId });
    return entry;
  }

  function clearCalls() {
    state.calls = [];
    persistState();
    emit('calls', { cleared: true });
  }

  /* ------------------------------------------------------------------------
     Stickers Catalog API
     ------------------------------------------------------------------------ */
  function getStickerPacks() {
    return STICKER_PACKS;
  }

  function getSticker(packId, stickerId) {
    for (let i = 0; i < STICKER_PACKS.length; i++) {
      const pack = STICKER_PACKS[i];
      if (packId && pack.id !== packId) continue;
      const hit = pack.stickers.find(function (s) {
        return s.id === stickerId || s.stickerId === stickerId;
      });
      if (hit) return hit;
    }
    return null;
  }

  /* ------------------------------------------------------------------------
     Messenger Settings & Active Chat Tracking
     ------------------------------------------------------------------------ */
  function getSettings() {
    return Object.assign({}, DEFAULT_SETTINGS, state.settings || {});
  }

  function updateSettings(patch) {
    if (!patch || typeof patch !== 'object') return getSettings();
    const next = Object.assign({}, DEFAULT_SETTINGS, state.settings || {});
    if (typeof patch.sendByEnter === 'boolean') next.sendByEnter = patch.sendByEnter;
    if (['classic', 'doodle', 'minimal', 'night'].includes(patch.wallpaper)) next.wallpaper = patch.wallpaper;
    if (['sm', 'md', 'lg'].includes(patch.textSize)) next.textSize = patch.textSize;
    if (typeof patch.soundEnabled === 'boolean') next.soundEnabled = patch.soundEnabled;
    if (typeof patch.autoReplyDemo === 'boolean') next.autoReplyDemo = patch.autoReplyDemo;
    state.settings = next;
    persistState();
    emit('settings', { settings: getSettings() });
    return getSettings();
  }

  function setActiveChatId(chatId) {
    state.activeChatId = chatId || null;
    if (chatId) markAsRead(chatId);
    persistState({ skipWorkspace: true });
  }

  function getActiveChatId() {
    return state.activeChatId || null;
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return function () {};
    listeners.add(fn);
    return function unsubscribe() {
      listeners.delete(fn);
    };
  }

  /* ------------------------------------------------------------------------
     Public Export
     ------------------------------------------------------------------------ */
  global.LaconioTelegramCore = {
    STORAGE_KEY: STORAGE_KEY,
    MAX_PINNED_CHATS: MAX_PINNED_CHATS,

    // Init & Bridge
    init: init,
    isInitialized: isInitialized,
    getBridge: getBridge,
    getCurrentUser: getCurrentUser,
    getUsers: getUsers,
    getContacts: getContacts,
    getUser: getUser,
    getRole: getRole,

    // Subscriptions
    subscribe: subscribe,

    // Chats & Groups
    getChats: getChats,
    getChat: getChat,
    getSavedChat: getSavedChat,
    getActiveChatId: getActiveChatId,
    setActiveChatId: setActiveChatId,
    openOrCreateDmByUserId: openOrCreateDmByUserId,
    openDm: openDm,
    createGroup: createGroup,
    updateGroupInfo: updateGroupInfo,
    addGroupMembers: addGroupMembers,
    removeGroupMember: removeGroupMember,
    toggleGroupAdmin: toggleGroupAdmin,
    leaveGroup: leaveGroup,
    togglePinChat: togglePinChat,
    toggleMuteChat: toggleMuteChat,
    setMuteChat: setMuteChat,
    markAsRead: markAsRead,
    markAsUnread: markAsUnread,
    getTotalUnreadCount: getTotalUnreadCount,
    getUnreadStats: getUnreadStats,
    setDraft: setDraft,
    getDraft: getDraft,
    clearChatHistory: clearChatHistory,
    deleteChat: deleteChat,

    // Messages
    getMessages: getMessages,
    getMessage: getMessage,
    sendMessage: sendMessage,
    sendText: sendText,
    sendPhoto: sendPhoto,
    sendFile: sendFile,
    sendVoice: sendVoice,
    sendSticker: sendSticker,
    addInviteMessage: addInviteMessage,
    editMessage: editMessage,
    deleteMessages: deleteMessages,
    forwardMessages: forwardMessages,
    pinMessage: pinMessage,
    unpinMessage: unpinMessage,
    getPinnedMessage: getPinnedMessage,
    getReplyPreview: getReplyPreview,
    getTypingUsers: getTypingUsers,

    // Search & Shared Media
    searchChatsAndMessages: searchChatsAndMessages,
    searchInChat: searchInChat,
    getSharedMedia: getSharedMedia,

    // Calls
    getCalls: getCalls,
    logCall: logCall,
    clearCalls: clearCalls,

    // Stickers
    getStickerPacks: getStickerPacks,
    getSticker: getSticker,

    // Settings & Persistence
    getSettings: getSettings,
    updateSettings: updateSettings,
    syncLegacyDmThreads: syncLegacyDmThreads,
    exportSnapshot: exportSnapshot,
    importSnapshot: importSnapshot,
    resetToSeed: resetToSeed,

    // Formatting & Helpers
    parseMessageText: parseMessageText,
    formatMessageHtml: formatMessageHtml,
    extractLinks: extractLinks,
    getMessagePreviewText: getMessagePreviewText,
    formatLastSeen: formatLastSeen,
    formatChatSubtitle: formatChatSubtitle,
    formatTime: formatTime,
    formatChatListTime: formatChatListTime,
    formatDateDivider: formatDateDivider,
    formatFileSize: formatFileSize,
    formatDuration: formatDuration,
    getAuthorColor: getAuthorColor,
    playSound: playSound
  };
})(typeof window !== 'undefined' ? window : globalThis);
