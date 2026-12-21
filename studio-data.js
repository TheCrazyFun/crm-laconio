/* ==========================================================================
   Laconio Studio & Labs — Data Layer, Seed Catalog & Persistence
   Global API: window.LaconioStudioData
   Storage key: laconio_studio_v1
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_KEY = 'laconio_studio_v1';

  var ASSET_TYPES = [
    {
      id: '3d',
      label: '3D-модели',
      shortLabel: '3D',
      icon: 'cube',
      color: '#7b68ee',
      description: 'Тотемы, NPC, постройки и объекты в .bbmodel / .gltf / .blend'
    },
    {
      id: 'sprites',
      label: 'Спрайты',
      shortLabel: 'Спрайты',
      icon: 'image',
      color: '#ec4899',
      description: 'Иконки инвентаря, бейджи ролей, глифы и карточки режимов'
    },
    {
      id: 'textures',
      label: 'Текстуры',
      shortLabel: 'Текстуры',
      icon: 'layers',
      color: '#f59e0b',
      description: 'PBR-тайлсеты, HUD-фреймы и анимированные текстуры руд'
    },
    {
      id: 'code',
      label: 'Код и заготовки',
      shortLabel: 'Код',
      icon: 'code',
      color: '#10b981',
      description: 'Конфиги YAML/JSON, скрипты экономики, вебхуки и ивенты'
    },
    {
      id: 'audio_vfx',
      label: 'Аудио / VFX',
      shortLabel: 'Аудио/VFX',
      icon: 'sparkles',
      color: '#38bdf8',
      description: 'Амбиент локаций, звуковые паки и GLSL-шейдеры порталов'
    }
  ];

  var CHANNELS = [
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
      id: 'figma',
      label: 'Figma',
      shortLabel: 'Figma',
      icon: 'figma',
      color: '#a259ff',
      badgeText: 'UI / UX',
      description: 'Макеты интерфейса, HUD и иконографика'
    },
    {
      id: 'vscode',
      label: 'VS Code',
      shortLabel: 'VS Code',
      icon: 'vscode',
      color: '#007acc',
      badgeText: 'YAML / JS',
      description: 'Конфиги серверов, скрипты и плагины'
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
      id: 'minecraft',
      label: 'Minecraft',
      shortLabel: 'Minecraft',
      icon: 'minecraft',
      color: '#3fb950',
      badgeText: 'Paxmain',
      description: 'Ресурспаки, Blockbench-модели и ивенты'
    },
    {
      id: 'unity',
      label: 'Unity',
      shortLabel: 'Unity',
      icon: 'unity',
      color: '#38bdf8',
      badgeText: '3D / Audio',
      description: 'Прототипы сцен, звук и модульные ассеты'
    },
    {
      id: 'web',
      label: 'Web / Hub',
      shortLabel: 'Web',
      icon: 'web',
      color: '#ec4899',
      badgeText: 'Web / GLSL',
      description: 'Веб-модули, вебхуки и шейдерные эффекты'
    }
  ];

  var EXPORT_TARGETS = [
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
      '<rect x="24" y="24" width="168" height="30" rx="15" fill="#0b0f1e" fill-opacity="0.72" stroke="' + c1 + '" stroke-opacity="0.5"/>' +
      '<circle cx="42" cy="39" r="5" fill="' + c2 + '"/>' +
      '<text x="56" y="44" fill="#e2e8f0" font-family="Segoe UI, Inter, sans-serif" font-size="12" font-weight="600" letter-spacing="0.6">' + tag + '</text>' +
      '<text x="614" y="376" text-anchor="end" fill="#cbd5e1" fill-opacity="0.68" font-family="Consolas, monospace" font-size="12">' + sub + '</text>' +
      '</svg>';

    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  /* ------------------------------------------------------------------------
     Seed Data (Russian, tailored for Laconio Hub: Paxmain / Anarchy / Mini-Games)
     ------------------------------------------------------------------------ */
  function createDefaultState() {
    return {
      version: 1,
      assets: [
        /* === 3D MODELS (3) === */
        {
          id: 'ast-obsidian-totem',
          title: 'Обсидиановый тотем Цитадели',
          type: '3d',
          channel: 'minecraft',
          author: 'Kael · 3D Team',
          version: '1.4.2',
          tags: ['Paxmain', 'Цитадель', 'BBModel', 'CustomModelData'],
          format: '.bbmodel / .json',
          style: 'Тёмное фэнтези',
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
          badge: 'Выбор редакции'
        },
        {
          id: 'ast-tavern-npc',
          title: 'НПС-торговец Таверны «Искра»',
          type: '3d',
          channel: 'blender',
          author: 'Kael · 3D Team',
          version: '1.2.0',
          tags: ['Paxmain', 'NPC', 'Риг', 'Анимация'],
          format: '.blend / .gltf',
          style: 'Стилизованный',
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
          featured: true,
          badge: 'Новинка'
        },
        {
          id: 'ast-cyber-terminal',
          title: 'Модульный кибер-терминал Хаба',
          type: '3d',
          channel: 'unity',
          author: 'Denis · Environment',
          version: '2.0.1',
          tags: ['Mini-Games', 'Лобби', 'Киберпанк', 'FBX'],
          format: '.fbx / .gltf',
          style: 'Киберпанк',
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
          badge: '3D'
        },

        /* === SPRITES (3) === */
        {
          id: 'ast-rpg-icons-32',
          title: 'Пак иконок инвентаря RPG 32×32',
          type: 'sprites',
          channel: 'figma',
          author: 'Mila · UI/UX',
          version: '3.1.0',
          tags: ['RPG', 'Иконки', 'GUI', 'Paxmain'],
          format: '.png / .svg',
          style: 'Пиксель-арт',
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
          type: 'sprites',
          channel: 'figma',
          author: 'Mila · UI/UX',
          version: '1.8.0',
          tags: ['Чат', 'Роли', 'Anarchy', 'Глифы'],
          format: '.svg / .png',
          style: 'Неон / UI',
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
            'Префиксы ролей для таба, чата и CRM: Владелец, Архитектор, Модератор, Спонсор, Легенда Anarchy + 16 кастомных эмодзи-реакций.',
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
          type: 'sprites',
          channel: 'web',
          author: 'Mila · UI/UX',
          version: '1.1.0',
          tags: ['Mini-Games', 'Баннеры', 'Веб', 'Обложки'],
          format: '.svg / .webp',
          style: 'Стилизованный',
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
            'Готовые обложки для селектора режимов на сайте и в меню хаба: BedWars, SkyDuel, Арена Эфира, Царь горы и Спидран-паркур.',
          codeSnippet: '',
          externalUrl: '',
          saved: false,
          onDisk: false,
          collection: 'Mini-Games',
          updatedAt: '2026-12-12',
          featured: false,
          badge: 'Режимы'
        },

        /* === TEXTURES (3) === */
        {
          id: 'ast-ancient-stone-pbr',
          title: 'Тайлсет древнего камня PBR',
          type: 'textures',
          channel: 'blender',
          author: 'Denis · Environment',
          version: '2.2.0',
          tags: ['PBR', '2K', 'Подземелья', 'Paxmain'],
          format: '.png (2K PBR)',
          style: 'PBR Реализм',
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
          featured: true,
          badge: '2K PBR'
        },
        {
          id: 'ast-hud-frames',
          title: 'UI-фреймы и градиенты HUD',
          type: 'textures',
          channel: 'figma',
          author: 'Mila · UI/UX',
          version: '1.5.0',
          tags: ['HUD', 'Боссбар', 'Тёмная тема', 'Ресурспак'],
          format: '.png / .json',
          style: 'Неон / UI',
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
          type: 'textures',
          channel: 'minecraft',
          author: 'Kael · 3D Team',
          version: '1.3.1',
          tags: ['Anarchy', '16x16', 'Анимация', 'mcmeta'],
          format: '.png / .mcmeta',
          style: 'Пиксель-арт',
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
          badge: 'Анимация'
        },

        /* === CODE & TEMPLATES (4) === */
        {
          id: 'ast-craft-recipe-yml',
          title: 'Шаблон крафта-рецепта YAML',
          type: 'code',
          channel: 'vscode',
          author: 'Laconio Core',
          version: '2.4.0',
          tags: ['YAML', 'Крафты', 'Paxmain', 'ItemsAdder'],
          format: '.yml',
          style: 'Технический',
          previewUrl: makePreviewSvg({
            motif: 'code',
            c1: '#10b981',
            c2: '#38bdf8',
            bg1: '#0c1622',
            bg2: '#12272c',
            tag: 'CODE · YAML',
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
          author: 'Vex · DevOps',
          version: '1.6.0',
          tags: ['JavaScript', 'Экономика', 'Anarchy', 'Формулы'],
          format: '.js',
          style: 'Технический',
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
          type: 'code',
          channel: 'web',
          author: 'Vex · DevOps',
          version: '1.2.4',
          tags: ['JSON', 'Webhook', 'Алерты', 'Мониторинг'],
          format: '.json',
          style: 'Технический',
          previewUrl: makePreviewSvg({
            motif: 'webhook',
            c1: '#0ea5e9',
            c2: '#a855f7',
            bg1: '#0d1526',
            bg2: '#1c1736',
            tag: 'CODE · JSON',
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
            '      "footer": { "text": "Laconio Hub Studio · v0.27.0" }\n' +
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
          title: 'Модуль ивента «Осада Цитадели»',
          type: 'code',
          channel: 'minecraft',
          author: 'Laconio Core',
          version: '1.9.0',
          tags: ['Ивент', 'Босс', 'YAML', 'Paxmain'],
          format: '.yml',
          style: 'Технический',
          previewUrl: makePreviewSvg({
            motif: 'citadel',
            c1: '#f43f5e',
            c2: '#8b5cf6',
            bg1: '#191021',
            bg2: '#271430',
            tag: 'CODE · EVENT',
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
          badge: 'Ивент'
        },

        /* === AUDIO / VFX (2 -> total 15) === */
        {
          id: 'ast-tavern-ambient',
          title: 'Амбиент Таверны и треск камина',
          type: 'audio_vfx',
          channel: 'unity',
          author: 'Arsen · Sound',
          version: '1.1.0',
          tags: ['Аудио', 'OGG', 'Таверна', 'Paxmain'],
          format: '.ogg / .json',
          style: 'Тёмное фэнтези',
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
          badge: 'Звук'
        },
        {
          id: 'ast-aether-portal-vfx',
          title: 'Шейдер портала Эфира (GLSL)',
          type: 'audio_vfx',
          channel: 'web',
          author: 'Arsen · Sound',
          version: '1.0.5',
          tags: ['VFX', 'GLSL', 'Шейдер', 'Mini-Games'],
          format: '.fsh / .json',
          style: 'Неон / Эфир',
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
          badge: 'VFX'
        }
      ],

      tools: [
        {
          id: 'tool-figma',
          name: 'Figma',
          category: 'Дизайн',
          mode: 'embed',
          url: 'https://www.figma.com/',
          embedUrl: 'https://www.figma.com/embed?embed_host=laconio&url=https://www.figma.com/community',
          accentColor: '#a259ff',
          iconKey: 'figma',
          description: 'Макеты интерфейса Laconio Hub, HUD-фреймы, иконки инвентаря и дизайн-система.',
          connected: true,
          pinned: true
        },
        {
          id: 'tool-antigravity',
          name: 'Antigravity AI',
          category: 'ИИ',
          mode: 'builtin-ai',
          url: 'antigravity://workspace',
          embedUrl: '',
          accentColor: '#7b68ee',
          iconKey: 'antigravity',
          description: 'Встроенный ИИ-Агент Laconio Hub: генерация конфигов, промптов и разбор задач в правой панели.',
          connected: true,
          pinned: true
        },
        {
          id: 'tool-chatgpt',
          name: 'ChatGPT',
          category: 'ИИ',
          mode: 'external',
          url: 'https://chatgpt.com/',
          embedUrl: '',
          accentColor: '#10a37f',
          iconKey: 'chatgpt',
          description: 'Быстрый брейншторм механик, тексты квестов, лор предметов и прототипирование идей.',
          connected: true,
          pinned: false
        },
        {
          id: 'tool-claude',
          name: 'Claude',
          category: 'ИИ',
          mode: 'external',
          url: 'https://claude.ai/',
          embedUrl: '',
          accentColor: '#d97757',
          iconKey: 'claude',
          description: 'Архитектурный ревью плагинов, оптимизация YAML-конфигов и проверка баланса экономики.',
          connected: true,
          pinned: false
        },
        {
          id: 'tool-vscode',
          name: 'VS Code',
          category: 'Код',
          mode: 'uri',
          url: 'vscode://',
          embedUrl: '',
          accentColor: '#007acc',
          iconKey: 'vscode',
          description: 'Локальная IDE для плагинов, скриптов балансировки и исходников CRM Laconio.',
          connected: true,
          pinned: true
        },
        {
          id: 'tool-blender',
          name: 'Blender',
          category: '3D',
          mode: 'uri',
          url: 'blender://',
          embedUrl: '',
          accentColor: '#f5792a',
          iconKey: 'blender',
          description: '3D-моделирование, риггинг NPC, запекание 2K PBR-текстур и прямой экспорт ассетов.',
          connected: true,
          pinned: true
        },
        {
          id: 'tool-blockbench',
          name: 'Blockbench',
          category: '3D',
          mode: 'embed',
          url: 'https://web.blockbench.net/',
          embedUrl: 'https://web.blockbench.net/',
          accentColor: '#38bdf8',
          iconKey: 'blockbench',
          description: 'Встроенный веб-редактор low-poly и Minecraft-моделей (.bbmodel / JSON) прямо в Студии.',
          connected: true,
          pinned: true
        },
        {
          id: 'tool-github',
          name: 'GitHub · crm-laconio',
          category: 'Код',
          mode: 'external',
          url: 'https://github.com/TheCrazyFun/crm-laconio',
          embedUrl: '',
          accentColor: '#8b949e',
          iconKey: 'github',
          description: 'Репозиторий проекта CRM Laconio: ветка main, релизные теги и история коммитов.',
          connected: true,
          pinned: false
        }
      ],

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
            'Ты — UI/UX дизайнер экосистемы Laconio Hub. Предлагай чёткую визуальную иерархию, адаптацию под светлую и тёмную тему (tokens.css) и понятные пользовательские сценарии.',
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
            'Подготовь компактную UI/UX спецификацию: иерархия блоков, пустое состояние, ховер-действия, адаптив под мобильные и соответствие светлой/тёмной теме Laconio Hub.',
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

      labs: [
        {
          id: 'lab-001',
          number: '001',
          title: 'Компактная плотная сетка (4 кол.)',
          tier: 'beta',
          flagKey: 'dense-grid',
          flaskColor: '#7b68ee',
          description: 'Переключает каталог Студии из 3-колоночной витрины в плотную 4-колоночную сетку для быстрого обзора больших библиотек.',
          details: 'Уменьшает высоту превью и отступы карточек, позволяя видеть больше ассетов на одном экране без скролла.',
          updatedAt: '2026-12-20',
          enabled: false
        },
        {
          id: 'lab-002',
          number: '002',
          title: 'Живой просмотрщик кода и JSON',
          tier: 'beta',
          flagKey: 'code-inspector',
          flaskColor: '#38bdf8',
          description: 'Показывает компактный предпросмотр YAML/JSON/JS-сниппетов прямо на карточках каталога без открытия модального окна.',
          details: 'Ускоряет поиск нужного конфига или шейдера и позволяет копировать фрагмент кода в один клик.',
          updatedAt: '2026-12-20',
          enabled: true
        },
        {
          id: 'lab-003',
          number: '003',
          title: 'Генератор конфигов сервера YAML/JSON',
          tier: 'beta',
          flagKey: 'config-gen',
          flaskColor: '#10b981',
          description: 'Активирует встроенную мини-утилиту генерации валидных YAML/JSON конфигов предметов, крафтов и ивентов прямо в Студии.',
          details: 'Позволяет заполнить поля предмета, мгновенно получить готовый сниппет и сохранить его новым ассетом в каталог.',
          updatedAt: '2026-12-19',
          enabled: false
        },
        {
          id: 'lab-004',
          number: '004',
          title: 'Закреплённый док программ',
          tier: 'beta',
          flagKey: 'quick-dock',
          flaskColor: '#f59e0b',
          description: 'Добавляет плавающую нижнюю панель быстрого запуска закреплённых инструментов (Figma, VS Code, Blender, Blockbench, AI).',
          details: 'Док доступен на любой вкладке Студии и запускает встроенный workspace или URI-протокол в один клик.',
          updatedAt: '2026-12-18',
          enabled: false
        },
        {
          id: 'lab-005',
          number: '005',
          title: 'Пакетный экспорт ассетов',
          tier: 'alpha',
          flagKey: 'batch-export',
          flaskColor: '#ec4899',
          description: 'Включает чекбоксы множественного выбора на карточках каталога и панель массового экспорта выбранных ресурсов в JSON-бандл.',
          details: 'Удобно при сборке релизного пакета ассетов для Paxmain или переносе подборки между участниками команды.',
          updatedAt: '2026-12-17',
          enabled: false
        },
        {
          id: 'lab-006',
          number: '006',
          title: 'Неоновые акценты Steam Labs',
          tier: 'alpha',
          flagKey: 'neon-accent',
          flaskColor: '#22d3ee',
          description: 'Экспериментальная визуальная тема с мягким неоновым свечением активных вкладок, hero-блока и колб экспериментов.',
          details: 'Применяется через CSS-хук html[data-studio-lab-neon-accent="1"] и бережно адаптируется под светлую и тёмную тему.',
          updatedAt: '2026-12-16',
          enabled: false
        }
      ]
    };
  }

  /* ------------------------------------------------------------------------
     Helpers: clone, ids, dates, normalization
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
      return '2026-12-21';
    }
  }

  function makeId(prefix) {
    var rnd = Math.random().toString(36).slice(2, 7);
    return prefix + '-' + Date.now().toString(36) + '-' + rnd;
  }

  function slugifyFlagKey(input, fallbackNum) {
    var raw = String(input || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (raw) return raw.slice(0, 32);
    return 'custom-' + String(fallbackNum || Date.now().toString(36));
  }

  function normalizeArray(arr, fallback) {
    return Array.isArray(arr) ? arr : fallback;
  }

  function normalizeState(raw) {
    var defaults = createDefaultState();
    if (!raw || typeof raw !== 'object') return defaults;

    var next = {
      version: 1,
      assets: normalizeArray(raw.assets, defaults.assets).map(function (a) {
        return normalizeAsset(a);
      }),
      tools: normalizeArray(raw.tools, defaults.tools).map(function (t) {
        return normalizeTool(t);
      }),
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
      prompts: normalizeArray(raw.prompts, defaults.prompts).map(function (p) {
        return normalizePrompt(p);
      }),
      labs: normalizeArray(raw.labs, defaults.labs).map(function (l, idx) {
        return normalizeLab(l, idx + 1);
      })
    };

    return next;
  }

  function defaultMotifForType(type) {
    switch (type) {
      case '3d': return 'totem';
      case 'sprites': return 'sprites';
      case 'textures': return 'pbr';
      case 'code': return 'code';
      case 'audio_vfx': return 'audio';
      default: return 'portal';
    }
  }

  function defaultColorForType(type) {
    for (var i = 0; i < ASSET_TYPES.length; i++) {
      if (ASSET_TYPES[i].id === type) return ASSET_TYPES[i].color;
    }
    return '#7b68ee';
  }

  function normalizeAsset(a) {
    var src = a && typeof a === 'object' ? a : {};
    var type = src.type || '3d';
    var channel = src.channel || 'minecraft';
    var tags = Array.isArray(src.tags)
      ? src.tags.map(function (x) { return String(x).trim(); }).filter(Boolean)
      : typeof src.tags === 'string'
        ? src.tags.split(',').map(function (x) { return x.trim(); }).filter(Boolean)
        : [];
    var previewUrl = typeof src.previewUrl === 'string' ? src.previewUrl.trim() : '';
    if (!previewUrl) {
      previewUrl = makePreviewSvg({
        motif: defaultMotifForType(type),
        c1: defaultColorForType(type),
        c2: '#38bdf8',
        tag: String(type).toUpperCase() + ' · ' + String(channel).toUpperCase(),
        sub: src.format || 'ASSET'
      });
    }
    return {
      id: src.id || makeId('ast'),
      title: String(src.title || 'Новый ресурс').trim(),
      type: type,
      channel: channel,
      author: String(src.author || 'Команда Laconio').trim(),
      version: String(src.version || '1.0.0').trim(),
      tags: tags,
      format: String(src.format || '.json').trim(),
      style: String(src.style || 'Стилизованный').trim(),
      previewUrl: previewUrl,
      description: String(src.description || '').trim(),
      codeSnippet: typeof src.codeSnippet === 'string' ? src.codeSnippet : '',
      externalUrl: typeof src.externalUrl === 'string' ? src.externalUrl.trim() : '',
      saved: Boolean(src.saved),
      onDisk: Boolean(src.onDisk),
      collection: String(src.collection || 'Общая').trim(),
      updatedAt: src.updatedAt || todayIso(),
      featured: Boolean(src.featured),
      badge: typeof src.badge === 'string' ? src.badge.trim() : ''
    };
  }

  function normalizeTool(t) {
    var src = t && typeof t === 'object' ? t : {};
    var mode = src.mode || 'external';
    if (mode !== 'embed' && mode !== 'external' && mode !== 'uri' && mode !== 'builtin-ai') {
      mode = 'external';
    }
    return {
      id: src.id || makeId('tool'),
      name: String(src.name || 'Новая программа').trim(),
      category: String(src.category || 'Инструмент').trim(),
      mode: mode,
      url: String(src.url || '').trim(),
      embedUrl: String(src.embedUrl || (mode === 'embed' ? src.url || '' : '')).trim(),
      accentColor: String(src.accentColor || '#7b68ee').trim(),
      iconKey: String(src.iconKey || 'web').trim(),
      description: String(src.description || '').trim(),
      connected: src.connected === undefined ? true : Boolean(src.connected),
      pinned: Boolean(src.pinned)
    };
  }

  function normalizePrompt(p) {
    var src = p && typeof p === 'object' ? p : {};
    var tags = Array.isArray(src.tags)
      ? src.tags.map(function (x) { return String(x).trim(); }).filter(Boolean)
      : typeof src.tags === 'string'
        ? src.tags.split(',').map(function (x) { return x.trim(); }).filter(Boolean)
        : [];
    return {
      id: src.id || makeId('prm'),
      title: String(src.title || 'Новый промпт').trim(),
      category: String(src.category || 'Общее').trim(),
      agentId: String(src.agentId || 'agent-architect').trim(),
      model: String(src.model || 'Gemini 4 Neon').trim(),
      effort: String(src.effort || 'Medium').trim(),
      tags: tags,
      template: typeof src.template === 'string' ? src.template : '',
      description: String(src.description || '').trim(),
      updatedAt: src.updatedAt || todayIso()
    };
  }

  function formatLabNumber(n) {
    var num = parseInt(n, 10);
    if (!isFinite(num) || num < 1) num = 1;
    return String(num).padStart(3, '0');
  }

  function normalizeLab(l, fallbackIndex) {
    var src = l && typeof l === 'object' ? l : {};
    var tier = src.tier || 'idea';
    if (tier !== 'beta' && tier !== 'alpha' && tier !== 'idea') tier = 'idea';
    var numStr = src.number ? formatLabNumber(src.number) : formatLabNumber(fallbackIndex || 1);
    return {
      id: src.id || makeId('lab'),
      number: numStr,
      title: String(src.title || 'Новый эксперимент').trim(),
      tier: tier,
      flagKey: slugifyFlagKey(src.flagKey || src.title, numStr),
      flaskColor: String(src.flaskColor || '#7b68ee').trim(),
      description: String(src.description || '').trim(),
      details: String(src.details || '').trim(),
      updatedAt: src.updatedAt || todayIso(),
      enabled: Boolean(src.enabled)
    };
  }

  /* ------------------------------------------------------------------------
     Storage Engine
     ------------------------------------------------------------------------ */
  var _cache = null;
  var _appliedFlagKeys = {};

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
      return normalizeState(parsed);
    } catch (_) {
      return createDefaultState();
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

  /* ------------------------------------------------------------------------
     Public API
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
      merged = normalizeAsset(Object.assign({}, st.assets[idx], incoming, { updatedAt: todayIso() }));
      st.assets[idx] = merged;
    } else {
      merged = normalizeAsset(Object.assign({}, incoming, { updatedAt: incoming.updatedAt || todayIso() }));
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

  function toggleLab(labId) {
    var st = ensureState();
    for (var i = 0; i < st.labs.length; i++) {
      if (st.labs[i].id === labId || st.labs[i].flagKey === labId) {
        st.labs[i].enabled = !st.labs[i].enabled;
        st.labs[i].updatedAt = todayIso();
        writeToStorage(st);
        applyLabsFlags();
        return clone(st.labs[i]);
      }
    }
    return null;
  }

  function addLabExperiment(exp) {
    var st = ensureState();
    var incoming = exp && typeof exp === 'object' ? exp : {};
    var maxNum = 0;
    for (var i = 0; i < st.labs.length; i++) {
      var parsed = parseInt(st.labs[i].number, 10);
      if (isFinite(parsed) && parsed > maxNum) maxNum = parsed;
    }
    var nextNum = formatLabNumber(maxNum + 1);
    var created = normalizeLab(
      Object.assign({}, incoming, {
        id: incoming.id || ('lab-' + nextNum + '-' + Math.random().toString(36).slice(2, 5)),
        number: incoming.number || nextNum,
        tier: incoming.tier || 'idea',
        updatedAt: todayIso()
      }),
      maxNum + 1
    );

    // Ensure unique flagKey
    var baseKey = created.flagKey;
    var suffix = 2;
    while (st.labs.some(function (item) { return item.flagKey === created.flagKey; })) {
      created.flagKey = baseKey + '-' + suffix;
      suffix += 1;
    }

    st.labs.push(created);
    writeToStorage(st);
    applyLabsFlags();
    return clone(created);
  }

  function deleteLabExperiment(labId) {
    var st = ensureState();
    var before = st.labs.length;
    st.labs = st.labs.filter(function (l) { return l.id !== labId && l.flagKey !== labId; });
    if (st.labs.length !== before) {
      writeToStorage(st);
      applyLabsFlags();
      return true;
    }
    return false;
  }

  function updateExportSettings(patch) {
    var st = ensureState();
    st.exportSettings = Object.assign({}, st.exportSettings, patch || {});
    writeToStorage(st);
    return clone(st.exportSettings);
  }

  function isLabEnabled(flagKey) {
    var st = ensureState();
    for (var i = 0; i < st.labs.length; i++) {
      if (st.labs[i].flagKey === flagKey || st.labs[i].id === flagKey) {
        return Boolean(st.labs[i].enabled);
      }
    }
    return false;
  }

  function applyLabsFlags() {
    var st = ensureState();
    var flagsMap = {};
    var currentKeys = {};
    var rootEl = typeof document !== 'undefined' ? document.documentElement : null;

    for (var i = 0; i < st.labs.length; i++) {
      var lab = st.labs[i];
      var key = slugifyFlagKey(lab.flagKey, lab.number);
      var enabled = Boolean(lab.enabled);
      flagsMap[key] = enabled;
      currentKeys[key] = true;
      if (rootEl) {
        rootEl.setAttribute('data-studio-lab-' + key, enabled ? '1' : '0');
      }
    }

    if (rootEl) {
      var prevKeys = Object.keys(_appliedFlagKeys);
      for (var j = 0; j < prevKeys.length; j++) {
        if (!currentKeys[prevKeys[j]]) {
          rootEl.removeAttribute('data-studio-lab-' + prevKeys[j]);
        }
      }
    }
    _appliedFlagKeys = currentKeys;

    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      try {
        window.dispatchEvent(
          new CustomEvent('laconio:studio-labs-updated', {
            detail: { flags: flagsMap, labs: clone(st.labs) }
          })
        );
      } catch (_) {}
    }

    return flagsMap;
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

        // Preserve compact inline SVGs directly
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
     Snapshot Export / Import (for Laconio Hub Workspace Backup)
     ------------------------------------------------------------------------ */
  function exportSnapshot() {
    return {
      version: 1,
      storageKey: STORAGE_KEY,
      exportedAt: new Date().toISOString(),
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
     Expose Public API & Auto-apply persisted Labs flags on load
     ------------------------------------------------------------------------ */
  var api = {
    STORAGE_KEY: STORAGE_KEY,
    ASSET_TYPES: ASSET_TYPES,
    CHANNELS: CHANNELS,
    EXPORT_TARGETS: EXPORT_TARGETS,

    getState: getState,
    saveState: saveState,
    resetToDefaults: resetToDefaults,

    upsertAsset: upsertAsset,
    deleteAsset: deleteAsset,
    toggleAssetSaved: toggleAssetSaved,

    upsertTool: upsertTool,
    deleteTool: deleteTool,

    upsertPrompt: upsertPrompt,
    deletePrompt: deletePrompt,

    toggleLab: toggleLab,
    addLabExperiment: addLabExperiment,
    deleteLabExperiment: deleteLabExperiment,

    updateExportSettings: updateExportSettings,
    isLabEnabled: isLabEnabled,
    applyLabsFlags: applyLabsFlags,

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
