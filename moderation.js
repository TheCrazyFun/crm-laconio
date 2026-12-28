/* ==========================================================================
   Hub Laconio — Moderation Center (moderation-hub · v0.35.0)
   Exposes: window.LaconioModeration = { render, destroy, getPendingCount, getSummary }
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'laconio_moderation_v1';

  const ICONS = {
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    gamepad: '<line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/><rect x="2" y="6" width="20" height="12" rx="4"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    bot: '<rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8.01" y2="16"/><line x1="16" y1="16" x2="16.01" y2="16"/>',
    discord: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    hash: '<line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    ext: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
    ban: '<circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>',
    mute: '<path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
    kick: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    unlock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    columns: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="3" x2="12" y2="21"/>',
    pin: '<line x1="12" y1="17" x2="12" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    reply: '<polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    arrowLeft: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    moreHorizontal: '<circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/><circle cx="5" cy="12" r="1.5"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    chevronDown: '<polyline points="6 9 12 15 18 9"/>'
  };

  function ico(name, size) {
    const s = size || 14;
    const body = ICONS[name] || ICONS.shield;
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function nowTime() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function nowFull() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
  }

  function initials(name) {
    const cleaned = String(name || 'U').replace(/\([^)]*\)/g, '').replace(/[^a-zA-Zа-яА-ЯёЁіІїЇєЄ0-9\s_-]/g, '').trim();
    const parts = cleaned.split(/[\s_-]+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return (cleaned || 'U').slice(0, 2).toUpperCase();
  }

  const PLAT_LABELS = {
    game: 'Игра',
    telegram: 'Telegram',
    'tg-bot': 'TG-Бот',
    discord: 'Discord'
  };

  const DURATION_PRESETS = [
    { id: '15m', label: '15 мин' },
    { id: '1h', label: '1 час' },
    { id: '6h', label: '6 часов' },
    { id: '24h', label: '1 день' },
    { id: '7d', label: '7 дней' },
    { id: 'perm', label: 'Навсегда' }
  ];

  const QUICK_TEMPLATES = [
    { label: 'Принято в работу', text: 'Здравствуйте! Получили ваше обращение, модератор уже проверяет ситуацию.' },
    { label: 'Предупреждение о спаме', text: 'Пожалуйста, прекратите спам и рекламу. При повторении будет выдан мут.' },
    { label: 'Запрос скриншотов', text: 'Пришлите, пожалуйста, скриншот/видео нарушения и точный ник игрока.' },
    { label: 'Меры приняты', text: 'Проверили логи и приняли меры к нарушителю. Спасибо за сигнал!' }
  ];

  function createSeedState() {
    return {
      channels: [
        {
          id: 'game-global',
          platform: 'game',
          shortLabel: 'Игра',
          name: 'Игровой чат · Global',
          icon: 'gamepad',
          bridgeName: 'RCON Bridge',
          bridgeTarget: 'paxmain.laconio.me:25575',
          externalUrl: '',
          slowmode: 0,
          locked: false,
          unread: 1,
          messages: [
            {
              id: 'm-gg-1',
              author: 'NordKnight',
              authorHandle: 'NordKnight',
              avatarColor: '#16a34a',
              time: '06:51',
              text: 'Кто продаёт зачарованный кирка на эффективность 5? Пишите в /pm',
              linkLabel: 'Игра · Paxmain · X:142 Y:64 Z:-218',
              linkUrl: '/tp NordKnight',
              linkAction: 'rcon-tp'
            },
            {
              id: 'm-gg-2',
              author: 'DarkGriefer99',
              authorHandle: 'DarkGriefer99',
              avatarColor: '#dc2626',
              time: '06:54',
              text: 'Ахаха лавой весь дом залил на X:-412 Z:1290, заходите смотреть!',
              linkLabel: 'Игра · Paxmain · X:-412 Y:68 Z:1290',
              linkUrl: '/tp DarkGriefer99',
              linkAction: 'rcon-tp',
              isCall: true,
              callCommand: 'авто-фильтр',
              callId: 'call-1'
            },
            {
              id: 'm-gg-3',
              author: 'LaconioGuard',
              authorHandle: 'RCON Console',
              avatarColor: '#5f55ee',
              time: '06:55',
              text: 'Авто-система зафиксировала триггер [гриферство / лава] в регионе spawn_west.',
              linkLabel: 'Игра · RCON · event #88412',
              linkUrl: '/tp -412 68 1290',
              linkAction: 'rcon-tp',
              isSystem: true
            }
          ]
        },
        {
          id: 'game-helpop',
          platform: 'game',
          shortLabel: '/helpop',
          name: 'Игровые вызовы · /helpop & /report',
          icon: 'alert',
          bridgeName: 'RCON Live',
          bridgeTarget: 'paxmain.laconio.me:25575',
          externalUrl: '',
          slowmode: 0,
          locked: false,
          unread: 2,
          messages: [
            {
              id: 'm-gh-1',
              author: 'AlinaBuilder',
              authorHandle: 'AlinaBuilder',
              avatarColor: '#ec4899',
              time: '06:55',
              text: '/helpop СРОЧНО! DarkGriefer99 разлил лаву рядом с моим приватом на X:-412 Y:68 Z:1290',
              linkLabel: 'Игра · /tp DarkGriefer99 · X:-412 Y:68 Z:1290',
              linkUrl: '/tp DarkGriefer99',
              linkAction: 'rcon-tp',
              isCall: true,
              callCommand: '/helpop',
              callId: 'call-1'
            },
            {
              id: 'm-gh-2',
              author: 'KiraPvP',
              authorHandle: 'KiraPvP',
              avatarColor: '#f59e0b',
              time: '06:48',
              text: '/report ShadowBlade77 подозреваю KillAura на PvP-арене #2, бьёт спиной.',
              linkLabel: 'Игра · PvP-арена #2 · /tp ShadowBlade77',
              linkUrl: '/tp ShadowBlade77',
              linkAction: 'rcon-tp',
              isCall: true,
              callCommand: '/report',
              callId: 'call-5'
            }
          ]
        },
        {
          id: 'tg-main',
          platform: 'telegram',
          shortLabel: 'TG Чат',
          name: 'Telegram Чат · @laconio_chat',
          icon: 'send',
          bridgeName: 'Telegram Bot API',
          bridgeTarget: '@LaconioModBot → @laconio_chat',
          externalUrl: 'https://t.me/laconio_chat',
          slowmode: 0,
          locked: false,
          unread: 1,
          messages: [
            {
              id: 'm-tg-1',
              author: 'spam_craft_ru',
              authorHandle: '@spam_craft_ru',
              avatarColor: '#ef4444',
              time: '06:52',
              text: 'Залетайте на бесплатный анархо-сервер bestcraft.ru/free — донат всем новичкам!',
              linkLabel: 'Telegram · t.me/laconio_chat/48218',
              linkUrl: 'https://t.me/laconio_chat/48218'
            },
            {
              id: 'm-tg-2',
              author: 'Илья Соколов',
              authorHandle: '@ilya_sokolov',
              avatarColor: '#229ed9',
              time: '06:53',
              text: '@модератор тут спамят рекламой чужого сервера в чате, уберите пожалуйста.',
              linkLabel: 'Telegram · t.me/laconio_chat/48219',
              linkUrl: 'https://t.me/laconio_chat/48219',
              isCall: true,
              callCommand: '@модератор',
              callId: 'call-4'
            }
          ]
        },
        {
          id: 'tg-bot',
          platform: 'tg-bot',
          shortLabel: 'TG-Бот',
          name: 'Telegram-бот · Сессии @LaconioModBot',
          icon: 'bot',
          bridgeName: 'Bot Session Link',
          bridgeTarget: 't.me/LaconioModBot',
          externalUrl: 'https://t.me/LaconioModBot',
          slowmode: 0,
          locked: false,
          unread: 2,
          messages: [
            {
              id: 'm-tb-1',
              author: 'ValkyrieMC',
              authorHandle: '@valkyrie_mc',
              avatarColor: '#7c3aed',
              time: '06:56',
              text: 'Сессия #S-914: Игрок ScamTrader88 обманул при обмене элитры на ключи. У меня есть скриншот чека и переписки!',
              linkLabel: 'Бот · @LaconioModBot · Сессия #S-914',
              linkUrl: 'https://t.me/LaconioModBot?start=sess_914',
              isCall: true,
              callCommand: 'Сессия бота',
              callId: 'call-2'
            },
            {
              id: 'm-tb-2',
              author: 'FrostFox',
              authorHandle: '@frost_fox_ua',
              avatarColor: '#0ea5e9',
              time: '06:12',
              text: 'Сессия #S-908: Подскажите, разрешено ли ставить авто-фермы в клан-зоне?',
              linkLabel: 'Бот · @LaconioModBot · Сессия #S-908',
              linkUrl: 'https://t.me/LaconioModBot?start=sess_908',
              isCall: true,
              callCommand: 'Сессия бота',
              callId: 'call-6'
            }
          ]
        },
        {
          id: 'dc-general',
          platform: 'discord',
          shortLabel: '#общее',
          name: 'Discord · #общее',
          icon: 'discord',
          bridgeName: 'Discord Bot',
          bridgeTarget: 'LaconioGuard#0001 · #общее',
          externalUrl: 'https://discord.com/channels/1094827164/1094827169',
          slowmode: 0,
          locked: false,
          unread: 0,
          messages: [
            {
              id: 'm-dg-1',
              author: 'EgorBuilder',
              authorHandle: 'egor_builder',
              avatarColor: '#5865f2',
              time: '06:44',
              text: 'Во сколько сегодня ивент на спавне? Видел анонс в новостях.',
              linkLabel: 'Discord · #общее / msg 129843910',
              linkUrl: 'https://discord.com/channels/1094827164/1094827169/129843910'
            },
            {
              id: 'm-dg-2',
              author: 'Nika_Laconio',
              authorHandle: 'nika_lc',
              avatarColor: '#14b8a6',
              time: '06:47',
              text: 'В 19:00 МСК, будет мини-турнир по паркуру и раздача кейсов.',
              linkLabel: 'Discord · #общее / msg 129843955',
              linkUrl: 'https://discord.com/channels/1094827164/1094827169/129843955'
            }
          ]
        },
        {
          id: 'dc-reports',
          platform: 'discord',
          shortLabel: '#жалобы',
          name: 'Discord · #жалобы-игроков',
          icon: 'hash',
          bridgeName: 'Discord Bot',
          bridgeTarget: 'LaconioGuard#0001 · #жалобы',
          externalUrl: 'https://discord.com/channels/1094827164/1094827501',
          slowmode: 10,
          locked: false,
          unread: 1,
          messages: [
            {
              id: 'm-dr-1',
              author: 'Deniska_Pro',
              authorHandle: 'deniska_pro',
              avatarColor: '#f97316',
              time: '06:53',
              text: '!mod Пользователь ToxicWave#4410 кидает фишинговую ссылку на «бесплатный нитро» и оскорбляет всех в войсе.',
              linkLabel: 'Discord · #жалобы / msg 129844102',
              linkUrl: 'https://discord.com/channels/1094827164/1094827501/129844102',
              isCall: true,
              callCommand: '!mod',
              callId: 'call-3'
            }
          ]
        },
        {
          id: 'dc-modlog',
          platform: 'discord',
          shortLabel: '#лог',
          name: 'Discord · #мод-лог (авто-аудит)',
          icon: 'file',
          bridgeName: 'Audit Mirror',
          bridgeTarget: 'LaconioGuard#0001 · #мод-лог',
          externalUrl: 'https://discord.com/channels/1094827164/1094827999',
          slowmode: 0,
          locked: true,
          unread: 0,
          messages: [
            {
              id: 'm-dl-1',
              author: 'LaconioGuard',
              authorHandle: 'Аудит-лог',
              avatarColor: '#5f55ee',
              time: '06:30',
              text: '[MUTE · 6h] Игрок @caps_master в Telegram (@laconio_chat). Причина: флуд и капс. Модератор: Максим Громов.',
              linkLabel: 'Discord · #мод-лог / msg 129843201',
              linkUrl: 'https://discord.com/channels/1094827164/1094827999/129843201',
              isSystem: true
            }
          ]
        },
        {
          id: 'tg-trade',
          platform: 'telegram',
          shortLabel: 'TG Торг',
          name: 'Telegram Торговля · @laconio_trade',
          icon: 'tag',
          bridgeName: 'Telegram Bot API',
          bridgeTarget: '@LaconioModBot → @laconio_trade',
          externalUrl: 'https://t.me/laconio_trade',
          slowmode: 30,
          locked: false,
          unread: 0,
          messages: [
            {
              id: 'm-tt-1',
              author: 'OreTrader',
              authorHandle: '@ore_trader',
              avatarColor: '#0284c7',
              time: '06:40',
              text: 'Продам 2 стака незеритового лома через гаранта @LaconioModBot.',
              linkLabel: 'Telegram · t.me/laconio_trade/19402',
              linkUrl: 'https://t.me/laconio_trade/19402'
            }
          ]
        }
      ],
      calls: [
        {
          id: 'call-1',
          platform: 'game',
          channelId: 'game-helpop',
          messageId: 'm-gh-1',
          caller: 'AlinaBuilder',
          target: 'DarkGriefer99',
          command: '/helpop',
          priority: 'urgent',
          status: 'new',
          time: '06:55',
          unread: 1,
          text: 'DarkGriefer99 разлил лаву рядом с приватом на X:-412 Y:68 Z:1290',
          linkLabel: 'Игра · /tp DarkGriefer99',
          linkUrl: '/tp DarkGriefer99',
          linkAction: 'rcon-tp',
          avatarColor: '#ec4899',
          messages: [
            {
              id: 'cm-call-1-1',
              sourceMsgId: 'm-gh-1',
              author: 'AlinaBuilder',
              authorHandle: 'AlinaBuilder',
              avatarColor: '#ec4899',
              time: '06:55',
              text: '/helpop СРОЧНО! DarkGriefer99 разлил лаву рядом с моим приватом на X:-412 Y:68 Z:1290',
              linkLabel: 'Игра · /tp DarkGriefer99 · X:-412 Y:68 Z:1290',
              linkUrl: '/tp DarkGriefer99',
              linkAction: 'rcon-tp',
              isCall: true,
              callCommand: '/helpop',
              callId: 'call-1'
            },
            {
              id: 'cm-call-1-2',
              author: 'LaconioGuard',
              authorHandle: 'RCON Console',
              avatarColor: '#5f55ee',
              time: '06:55',
              text: 'Авто-система зафиксировала триггер [гриферство / лава] в регионе spawn_west (X:-412 Y:68 Z:1290).',
              linkLabel: 'Игра · RCON · event #88412',
              linkUrl: '/tp -412 68 1290',
              linkAction: 'rcon-tp',
              isSystem: true,
              callId: 'call-1'
            }
          ]
        },
        {
          id: 'call-2',
          platform: 'tg-bot',
          channelId: 'tg-bot',
          messageId: 'm-tb-1',
          caller: 'ValkyrieMC (@valkyrie_mc)',
          target: 'ScamTrader88',
          command: 'Сессия #S-914',
          priority: 'urgent',
          status: 'new',
          time: '06:56',
          unread: 0,
          text: 'Обман при обмене элитры на ключи в игре. Есть скриншоты в боте.',
          linkLabel: 'Бот · @LaconioModBot?start=sess_914',
          linkUrl: 'https://t.me/LaconioModBot?start=sess_914',
          avatarColor: '#7c3aed',
          messages: [
            {
              id: 'cm-call-2-1',
              sourceMsgId: 'm-tb-1',
              author: 'ValkyrieMC',
              authorHandle: '@valkyrie_mc',
              avatarColor: '#7c3aed',
              time: '06:56',
              text: 'Сессия #S-914: Игрок ScamTrader88 обманул при обмене элитры на ключи. У меня есть скриншот чека и переписки!',
              linkLabel: 'Бот · @LaconioModBot · Сессия #S-914',
              linkUrl: 'https://t.me/LaconioModBot?start=sess_914',
              isCall: true,
              callCommand: 'Сессия #S-914',
              callId: 'call-2'
            },
            {
              id: 'cm-call-2-2',
              author: 'ValkyrieMC',
              authorHandle: '@valkyrie_mc',
              avatarColor: '#7c3aed',
              time: '06:57',
              text: 'Прикрепила скриншот сделки и переписки в боте — игрок сразу вышел после передачи элитры.',
              linkLabel: 'Бот · @LaconioModBot · Сессия #S-914',
              linkUrl: 'https://t.me/LaconioModBot?start=sess_914',
              callId: 'call-2'
            }
          ]
        },
        {
          id: 'call-3',
          platform: 'discord',
          channelId: 'dc-reports',
          messageId: 'm-dr-1',
          caller: 'Deniska_Pro',
          target: 'ToxicWave#4410',
          command: '!mod',
          priority: 'high',
          status: 'new',
          time: '06:53',
          unread: 1,
          text: 'Фишинговая ссылка на бесплатный нитро и оскорбления в войс-канале.',
          linkLabel: 'Discord · #жалобы / 129844102',
          linkUrl: 'https://discord.com/channels/1094827164/1094827501/129844102',
          avatarColor: '#f97316',
          messages: [
            {
              id: 'cm-call-3-1',
              sourceMsgId: 'm-dr-1',
              author: 'Deniska_Pro',
              authorHandle: 'deniska_pro',
              avatarColor: '#f97316',
              time: '06:53',
              text: '!mod Пользователь ToxicWave#4410 кидает фишинговую ссылку на «бесплатный нитро» и оскорбляет всех в войсе.',
              linkLabel: 'Discord · #жалобы / msg 129844102',
              linkUrl: 'https://discord.com/channels/1094827164/1094827501/129844102',
              isCall: true,
              callCommand: '!mod',
              callId: 'call-3'
            }
          ]
        },
        {
          id: 'call-4',
          platform: 'telegram',
          channelId: 'tg-main',
          messageId: 'm-tg-2',
          caller: 'Илья Соколов',
          target: '@spam_craft_ru',
          command: '@модератор',
          priority: 'high',
          status: 'new',
          time: '06:53',
          unread: 1,
          text: 'Реклама стороннего Minecraft-сервера в основном Telegram-чате.',
          linkLabel: 'Telegram · t.me/laconio_chat/48219',
          linkUrl: 'https://t.me/laconio_chat/48219',
          avatarColor: '#229ed9',
          messages: [
            {
              id: 'cm-call-4-1',
              sourceMsgId: 'm-tg-1',
              author: 'spam_craft_ru',
              authorHandle: '@spam_craft_ru',
              avatarColor: '#ef4444',
              time: '06:52',
              text: 'Залетайте на бесплатный анархо-сервер bestcraft.ru/free — донат всем новичкам!',
              linkLabel: 'Telegram · t.me/laconio_chat/48218',
              linkUrl: 'https://t.me/laconio_chat/48218',
              isContextQuote: true,
              callId: 'call-4'
            },
            {
              id: 'cm-call-4-2',
              sourceMsgId: 'm-tg-2',
              author: 'Илья Соколов',
              authorHandle: '@ilya_sokolov',
              avatarColor: '#229ed9',
              time: '06:53',
              text: '@модератор тут спамят рекламой чужого сервера в чате, уберите пожалуйста.',
              linkLabel: 'Telegram · t.me/laconio_chat/48219',
              linkUrl: 'https://t.me/laconio_chat/48219',
              isCall: true,
              callCommand: '@модератор',
              callId: 'call-4'
            }
          ]
        },
        {
          id: 'call-5',
          platform: 'game',
          channelId: 'game-helpop',
          messageId: 'm-gh-2',
          caller: 'KiraPvP',
          target: 'ShadowBlade77',
          command: '/report',
          priority: 'medium',
          status: 'in_progress',
          time: '06:48',
          unread: 0,
          text: 'Подозрение на KillAura на PvP-арене #2.',
          linkLabel: 'Игра · /tp ShadowBlade77',
          linkUrl: '/tp ShadowBlade77',
          linkAction: 'rcon-tp',
          avatarColor: '#f59e0b',
          messages: [
            {
              id: 'cm-call-5-1',
              sourceMsgId: 'm-gh-2',
              author: 'KiraPvP',
              authorHandle: 'KiraPvP',
              avatarColor: '#f59e0b',
              time: '06:48',
              text: '/report ShadowBlade77 подозреваю KillAura на PvP-арене #2, бьёт спиной.',
              linkLabel: 'Игра · PvP-арена #2 · /tp ShadowBlade77',
              linkUrl: '/tp ShadowBlade77',
              linkAction: 'rcon-tp',
              isCall: true,
              callCommand: '/report',
              callId: 'call-5'
            },
            {
              id: 'cm-call-5-2',
              author: 'Максим Громов',
              authorHandle: 'Модератор',
              avatarColor: '#5f55ee',
              time: '06:49',
              text: 'Взял жалобу в работу, перехожу в режим наблюдения за PvP-ареной #2.',
              linkLabel: 'Игра · ЛС /msg KiraPvP',
              linkUrl: '/msg KiraPvP',
              isModReply: true,
              viaModerator: 'Максим Громов',
              viaSystem: 'RCON /msg KiraPvP',
              callId: 'call-5'
            }
          ]
        },
        {
          id: 'call-6',
          platform: 'tg-bot',
          channelId: 'tg-bot',
          messageId: 'm-tb-2',
          caller: 'FrostFox (@frost_fox_ua)',
          target: 'FrostFox',
          command: 'Сессия #S-908',
          priority: 'low',
          status: 'resolved',
          time: '06:12',
          unread: 0,
          text: 'Вопрос по лимитам авто-ферм в клан-зоне.',
          linkLabel: 'Бот · @LaconioModBot?start=sess_908',
          linkUrl: 'https://t.me/LaconioModBot?start=sess_908',
          avatarColor: '#0ea5e9',
          messages: [
            {
              id: 'cm-call-6-1',
              sourceMsgId: 'm-tb-2',
              author: 'FrostFox',
              authorHandle: '@frost_fox_ua',
              avatarColor: '#0ea5e9',
              time: '06:12',
              text: 'Сессия #S-908: Подскажите, разрешено ли ставить авто-фермы в клан-зоне?',
              linkLabel: 'Бот · @LaconioModBot · Сессия #S-908',
              linkUrl: 'https://t.me/LaconioModBot?start=sess_908',
              isCall: true,
              callCommand: 'Сессия #S-908',
              callId: 'call-6'
            },
            {
              id: 'cm-call-6-2',
              author: 'Максим Громов',
              authorHandle: 'Модератор',
              avatarColor: '#5f55ee',
              time: '06:15',
              text: 'Да, авто-фермы разрешены, если не нарушают лимит 16 поршней на чанк.',
              linkLabel: 'Бот · @LaconioModBot · Ответ #S-908',
              linkUrl: 'https://t.me/LaconioModBot?start=sess_908',
              isModReply: true,
              viaModerator: 'Максим Громов',
              viaSystem: '@LaconioModBot · Сессия #S-908',
              callId: 'call-6'
            },
            {
              id: 'cm-call-6-3',
              author: 'FrostFox',
              authorHandle: '@frost_fox_ua',
              avatarColor: '#0ea5e9',
              time: '06:16',
              text: 'Спасибо, всё понятно! Вопрос решён.',
              linkLabel: 'Бот · @LaconioModBot · Сессия #S-908',
              linkUrl: 'https://t.me/LaconioModBot?start=sess_908',
              callId: 'call-6'
            }
          ]
        }
      ],
      punishments: [
        {
          id: 'pun-1',
          type: 'ban',
          target: 'CheatXRay_01',
          platform: 'game',
          duration: '7d',
          reason: 'X-Ray и читы в шахте (логи античита)',
          moderator: 'Максим Громов',
          time: 'Сегодня, 05:18',
          command: '/ban CheatXRay_01 7d X-Ray и читы в шахте',
          active: true
        },
        {
          id: 'pun-2',
          type: 'mute',
          target: '@caps_master',
          platform: 'telegram',
          duration: '6h',
          reason: 'Флуд и капс в @laconio_chat',
          moderator: 'Максим Громов',
          time: 'Сегодня, 06:30',
          command: '/restrictChatMember @caps_master 6h Флуд и капс',
          active: true
        },
        {
          id: 'pun-3',
          type: 'mute',
          target: 'SpamBot_99#1021',
          platform: 'discord',
          duration: '24h',
          reason: 'Массовые упоминания @everyone',
          moderator: 'Елена Тихонова',
          time: 'Вчера, 23:10',
          command: 'DISCORD TIMEOUT SpamBot_99#1021 24h',
          active: true
        },
        {
          id: 'pun-4',
          type: 'warn',
          target: 'FastMiner42',
          platform: 'game',
          duration: '—',
          reason: 'Торговля не по правилам (первое предупреждение)',
          moderator: 'Алексей Волков',
          time: 'Вчера, 19:45',
          command: '/warn FastMiner42 Торговля не по правилам',
          active: true
        }
      ],
      bridgeLogs: [
        { ts: '06:51:04', src: 'rcon', text: 'Connected to paxmain.laconio.me:25575 (latency 18ms)' },
        { ts: '06:52:19', src: 'tg', text: 'Webhook active: @LaconioModBot · 2 linked chats (@laconio_chat, @laconio_trade)' },
        { ts: '06:53:02', src: 'dc', text: 'Gateway ready: LaconioGuard#0001 · guild=1094827164' },
        { ts: '06:55:11', src: 'sys', text: 'Call queued: [call-1] /helpop from AlinaBuilder → DarkGriefer99' },
        { ts: '06:56:08', src: 'tg', text: 'Bot session opened: #S-914 (@valkyrie_mc) → linked deep-link ready' }
      ],
      settings: {
        activeView: 'workspace', // 'workspace' | 'punishments' | 'console'
        centerMode: 'call', // 'call' | 'channel'
        activeChannelId: 'tg-bot',
        rightChannelId: 'game-global',
        rightOpen: false,
        selectedCallId: 'call-2',
        callStatusFilter: 'open', // 'open' | 'all' | 'resolved'
        callPlatformFilter: 'all', // 'all' | 'game' | 'telegram' | 'tg-bot' | 'discord'
        includeSignature: true,
        crossSync: false
      }
    };
  }

  let data = loadData();
  let mountContainer = null;
  let hostCtx = null;
  let ui = {
    sidebarTab: 'calls', // 'calls' | 'channels'
    showSearch: false,
    showMoreMenu: false,
    searchQuery: '',
    punishSearch: '',
    targetPlayer: 'ScamTrader88',
    sanctionMode: null, // null | 'ban' | 'mute' | 'kick' | 'warn'
    sanctionDuration: '1h',
    sanctionReason: '',
    showTemplates: false,
    punishFilter: 'all',
    draftsByKey: {},
    draftRight: '',
    draftConsole: '',
    highlightMsgId: null,
    simIndex: 0,
    simReplyIndex: 0
  };

  if (data.settings.centerMode === 'call' && data.settings.selectedCallId) {
    const initCall = data.calls.find((c) => c.id === data.settings.selectedCallId);
    if (initCall && initCall.target) {
      ui.targetPlayer = initCall.target;
    }
  }

  function cloneDeep(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function migrateState(state, seed) {
    const seedCallsById = {};
    (seed.calls || []).forEach((sc) => { seedCallsById[sc.id] = sc; });

    state.calls.forEach((c) => {
      if (!Array.isArray(c.messages) || c.messages.length === 0) {
        const sc = seedCallsById[c.id];
        if (sc && Array.isArray(sc.messages)) {
          c.messages = cloneDeep(sc.messages);
        } else {
          c.messages = [{
            id: `cm-${c.id}-1`,
            sourceMsgId: c.messageId || null,
            author: c.caller,
            authorHandle: c.command || '',
            avatarColor: c.avatarColor || '#5f55ee',
            time: c.time || nowTime(),
            text: c.text || '',
            linkLabel: c.linkLabel || 'Открыть источник',
            linkUrl: c.linkUrl || '',
            linkAction: c.linkAction,
            isCall: true,
            callCommand: c.command,
            callId: c.id
          }];
        }
      }
      if (typeof c.unread !== 'number') {
        c.unread = 0;
      }
    });

    // Remove legacy mixed-in moderator reply from shared tg-bot channel
    const tgBot = state.channels.find((ch) => ch.id === 'tg-bot');
    if (tgBot && Array.isArray(tgBot.messages)) {
      tgBot.messages = tgBot.messages.filter((m) => m.id !== 'm-tb-3');
    }

    if (state.settings.centerMode !== 'call' && state.settings.centerMode !== 'channel') {
      state.settings.centerMode = 'call';
    }
    if (state.settings.centerMode === 'call' && !state.calls.some((c) => c.id === state.settings.selectedCallId)) {
      const firstOpen = state.calls.find((c) => c.status !== 'resolved') || state.calls[0];
      state.settings.selectedCallId = firstOpen ? firstOpen.id : null;
    }

    return state;
  }

  function loadData() {
    const seed = createSeedState();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.channels) && Array.isArray(parsed.calls)) {
          const merged = Object.assign({}, seed, parsed, {
            settings: Object.assign({}, seed.settings, parsed.settings || {})
          });
          return migrateState(merged, seed);
        }
      }
    } catch (_) {}
    return seed;
  }

  function saveData() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  function getModeratorName() {
    if (hostCtx && hostCtx.currentUser && hostCtx.currentUser.name) return hostCtx.currentUser.name;
    if (hostCtx && hostCtx.userProfile && hostCtx.userProfile.name) return hostCtx.userProfile.name;
    return 'Алексей Волков';
  }

  function getServerName() {
    if (hostCtx && hostCtx.currentServer && hostCtx.currentServer.shortName) return hostCtx.currentServer.shortName;
    return 'Laconio Paxmain';
  }

  function notify(msg, type) {
    if (hostCtx && typeof hostCtx.showToast === 'function') {
      hostCtx.showToast(msg, type || 'info');
    } else if (window.LaconioApp && typeof window.LaconioApp.showToast === 'function') {
      window.LaconioApp.showToast(msg, type || 'info');
    }
  }

  function refreshHostBadges() {
    if (window.LaconioApp && typeof window.LaconioApp.refreshBadges === 'function') {
      try { window.LaconioApp.refreshBadges(); } catch (_) {}
    }
  }

  function getChannel(id) {
    return data.channels.find((c) => c.id === id) || data.channels[0];
  }

  function getCall(id) {
    return data.calls.find((c) => c.id === id) || null;
  }

  function getActiveCenterTarget() {
    if (data.settings.centerMode === 'call') {
      const call = getCall(data.settings.selectedCallId);
      if (call) {
        return { mode: 'call', call, sourceCh: getChannel(call.channelId) };
      }
    }
    return { mode: 'channel', channel: getChannel(data.settings.activeChannelId) };
  }

  function getCenterDraftKey() {
    const t = getActiveCenterTarget();
    return t.mode === 'call' ? `call:${t.call.id}` : `ch:${t.channel.id}`;
  }

  function getCenterDraft(explicitKey) {
    const k = explicitKey || getCenterDraftKey();
    return ui.draftsByKey[k] || '';
  }

  function setCenterDraft(val, explicitKey) {
    const k = explicitKey || getCenterDraftKey();
    ui.draftsByKey[k] = val;
  }

  function getCallRoutingMeta(call, sourceCh) {
    const ch = sourceCh || getChannel(call.channelId);
    if (call.platform === 'game') {
      return {
        viaLabel: `RCON /msg ${call.caller}`,
        linkLabel: `Игра · ЛС /msg ${call.caller}`,
        routeHint: `Личный ответ ${call.caller} (/msg) · изолирован от общего чата`,
        bridgeSrc: 'rcon'
      };
    }
    if (call.platform === 'tg-bot') {
      return {
        viaLabel: `@LaconioModBot · ${call.command}`,
        linkLabel: `Бот · ${call.command} · ответ`,
        routeHint: `Только ${call.command} (${call.caller}) · другие сессии не увидят`,
        bridgeSrc: 'tg'
      };
    }
    if (call.platform === 'discord') {
      return {
        viaLabel: `Discord Thread · ${call.command}`,
        linkLabel: `Discord · ветка ${call.caller}`,
        routeHint: `Отдельная ветка жалобы ${call.caller} в Discord (${ch.shortLabel})`,
        bridgeSrc: 'dc'
      };
    }
    return {
      viaLabel: `@LaconioModBot · ЛС ${call.caller}`,
      linkLabel: `Telegram · диалог ${call.caller}`,
      routeHint: `Отдельный диалог с ${call.caller} · без смешивания с общим чатом`,
      bridgeSrc: 'tg'
    };
  }

  function getPendingCount() {
    return data.calls.filter((c) => c.status === 'new' || c.status === 'in_progress').length;
  }

  function getSummary() {
    return {
      pendingCalls: getPendingCount(),
      newCalls: data.calls.filter((c) => c.status === 'new').length,
      activePunishments: data.punishments.filter((p) => p.active).length,
      channelsCount: data.channels.length
    };
  }

  function pushBridgeLog(src, text) {
    data.bridgeLogs.push({ ts: nowFull(), src, text });
    if (data.bridgeLogs.length > 150) {
      data.bridgeLogs = data.bridgeLogs.slice(-150);
    }
  }

  function addModLogEntry(text) {
    const modlog = data.channels.find((c) => c.id === 'dc-modlog');
    if (!modlog) return;
    modlog.messages.push({
      id: `m-log-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      author: 'LaconioGuard',
      authorHandle: 'Аудит-лог',
      avatarColor: '#5f55ee',
      time: nowTime(),
      text,
      linkLabel: `Discord · #мод-лог / msg ${129844200 + Math.floor(Math.random() * 900)}`,
      linkUrl: 'https://discord.com/channels/1094827164/1094827999',
      isSystem: true
    });
  }

  function buildPlatformCommand(type, target, duration, reason, platform) {
    const safeTarget = String(target || '').trim() || 'player';
    const safeDur = duration && duration !== 'perm' ? duration : 'perm';
    const safeReason = String(reason || '').trim() || 'Нарушение правил сервера';
    if (platform === 'telegram' || platform === 'tg-bot') {
      if (type === 'ban') return `/banChatMember ${safeTarget} (${safeDur}) — ${safeReason}`;
      if (type === 'mute') return `/restrictChatMember ${safeTarget} for=${safeDur} — ${safeReason}`;
      if (type === 'kick') return `/kickChatMember ${safeTarget} — ${safeReason}`;
      if (type === 'warn') return `/warn_tg ${safeTarget} — ${safeReason}`;
      if (type === 'unban') return `/unbanChatMember ${safeTarget}`;
      if (type === 'unmute') return `/unrestrictChatMember ${safeTarget}`;
    }
    if (platform === 'discord') {
      if (type === 'ban') return `DISCORD BAN ${safeTarget} dur=${safeDur} reason="${safeReason}"`;
      if (type === 'mute') return `DISCORD TIMEOUT ${safeTarget} dur=${safeDur} reason="${safeReason}"`;
      if (type === 'kick') return `DISCORD KICK ${safeTarget} reason="${safeReason}"`;
      if (type === 'warn') return `DISCORD WARN ${safeTarget} reason="${safeReason}"`;
      if (type === 'unban') return `DISCORD UNBAN ${safeTarget}`;
      if (type === 'unmute') return `DISCORD CLEAR_TIMEOUT ${safeTarget}`;
    }
    if (type === 'ban') return safeDur === 'perm' ? `/ban ${safeTarget} ${safeReason}` : `/tempban ${safeTarget} ${safeDur} ${safeReason}`;
    if (type === 'mute') return safeDur === 'perm' ? `/mute ${safeTarget} ${safeReason}` : `/tempmute ${safeTarget} ${safeDur} ${safeReason}`;
    if (type === 'kick') return `/kick ${safeTarget} ${safeReason}`;
    if (type === 'warn') return `/warn ${safeTarget} ${safeReason}`;
    if (type === 'unban') return `/unban ${safeTarget}`;
    if (type === 'unmute') return `/unmute ${safeTarget}`;
    return `/${type} ${safeTarget} ${safeReason}`;
  }

  function dispatchRemoteSanction({ type, target, duration, reason, channelId, callId, crossSync }) {
    const cleanTarget = String(target || '').trim();
    if (!cleanTarget) {
      notify('Укажите ник или @username цели', 'warning');
      return;
    }
    const call = callId ? getCall(callId) : null;
    const ch = call ? getChannel(call.channelId) : getChannel(channelId || data.settings.activeChannelId);
    const modName = getModeratorName();
    const dur = duration || '1h';
    const rsn = String(reason || '').trim() || 'Нарушение правил сервера';
    const cmd = buildPlatformCommand(type, cleanTarget, dur, rsn, ch.platform);
    const srcKey = ch.platform === 'game' ? 'rcon' : ch.platform === 'discord' ? 'dc' : 'tg';

    const typeLabels = {
      ban: 'БАН',
      mute: 'МУТ',
      kick: 'КИК',
      warn: 'ВАРН',
      unban: 'РАЗБАН',
      unmute: 'РАЗМУТ'
    };

    const syncPlatforms = crossSync ? ['game', 'telegram', 'discord'] : [ch.platform];
    syncPlatforms.forEach((plat) => {
      const pCmd = buildPlatformCommand(type, cleanTarget, dur, rsn, plat);
      const pSrc = plat === 'game' ? 'rcon' : plat === 'discord' ? 'dc' : 'tg';
      pushBridgeLog(pSrc, `DISPATCH → ${pCmd} (by ${modName})`);
    });

    if (type === 'ban' || type === 'mute' || type === 'warn') {
      data.punishments.unshift({
        id: `pun-${Date.now()}`,
        type,
        target: cleanTarget,
        platform: ch.platform,
        duration: type === 'warn' ? '—' : dur === 'perm' ? 'Навсегда' : dur,
        reason: rsn,
        moderator: modName,
        time: `Сегодня, ${nowTime()}`,
        command: cmd,
        active: true
      });
    } else if (type === 'unban' || type === 'unmute') {
      const matchType = type === 'unban' ? 'ban' : 'mute';
      data.punishments.forEach((p) => {
        if (p.active && p.type === matchType && p.target.toLowerCase() === cleanTarget.toLowerCase()) {
          p.active = false;
        }
      });
    }

    const syncNote = crossSync ? ' [СИНХР: Игра + TG + Discord]' : '';
    const durNote = (type === 'ban' || type === 'mute') ? ` (${dur === 'perm' ? 'навсегда' : dur})` : '';
    const scopeNote = call ? ` · Диалог: ${call.command}` : '';
    const logLine = `[${typeLabels[type] || type.toUpperCase()}${durNote}] Цель: ${cleanTarget} · Причина: ${rsn} · Модератор: ${modName}${scopeNote}${syncNote}`;

    const sysMsg = {
      id: `m-act-${Date.now()}`,
      author: 'LaconioGuard',
      authorHandle: ch.bridgeName,
      avatarColor: '#5f55ee',
      time: nowTime(),
      text: `${logLine}\nКоманда: ${cmd}`,
      linkLabel: call ? `${PLAT_LABELS[ch.platform]} · ${call.command} · ${ch.bridgeName}` : `${PLAT_LABELS[ch.platform]} · ${ch.bridgeTarget}`,
      linkUrl: (call && call.linkUrl) || ch.externalUrl || cmd,
      linkAction: ch.platform === 'game' ? 'rcon-tp' : undefined,
      isSystem: true,
      callId: call ? call.id : undefined
    };

    if (call) {
      if (!Array.isArray(call.messages)) call.messages = [];
      call.messages.push(sysMsg);
    } else {
      ch.messages.push(sysMsg);
    }

    addModLogEntry(logLine);
    pushBridgeLog(srcKey, `OK ← ${typeLabels[type]} ${cleanTarget}${call ? ` (call=${call.id})` : ''}`);

    ui.sanctionMode = null;
    ui.sanctionReason = '';
    saveData();
    refreshHostBadges();
    notify(`Отправлено в ${ch.bridgeName}: ${cmd}`, 'success');
    rerender(call ? `call:${call.id}` : `ch:${ch.id}`);
  }

  function handleComposerSubmit(targetSpec, rawText) {
    const text = String(rawText || '').trim();
    if (!text) return;
    const modName = getModeratorName();

    let mode = 'channel';
    let call = null;
    let ch = null;
    if (typeof targetSpec === 'string') {
      mode = 'channel';
      ch = getChannel(targetSpec);
    } else if (targetSpec && targetSpec.mode === 'call') {
      call = getCall(targetSpec.callId || (targetSpec.call && targetSpec.call.id));
      if (call) {
        mode = 'call';
        ch = getChannel(call.channelId);
      } else {
        ch = getChannel(data.settings.activeChannelId);
      }
    } else if (targetSpec && targetSpec.mode === 'channel') {
      mode = 'channel';
      ch = getChannel(targetSpec.channelId || (targetSpec.channel && targetSpec.channel.id));
    } else {
      ch = getChannel(data.settings.activeChannelId);
    }

    // Parse slash moderation commands directly from composer!
    if (/^\/(ban|mute|kick|warn|unban|unmute|tp)\s+/i.test(text)) {
      const parts = text.slice(1).trim().split(/\s+/);
      const cmdName = parts[0].toLowerCase();
      const target = parts[1];
      if (cmdName === 'tp') {
        pushBridgeLog('rcon', `DISPATCH → /tp ${modName} ${target}${call ? ` (call=${call.id})` : ''}`);
        if (call) {
          if (!Array.isArray(call.messages)) call.messages = [];
          call.messages.push({
            id: `m-tp-${Date.now()}`,
            author: 'LaconioGuard',
            authorHandle: 'RCON',
            avatarColor: '#5f55ee',
            time: nowTime(),
            text: `Выполнен телепорт модератора ${modName} к ${target}.`,
            linkLabel: `Игра · /tp ${target}`,
            linkUrl: `/tp ${target}`,
            linkAction: 'rcon-tp',
            isSystem: true,
            callId: call.id
          });
        }
        notify(`RCON: телепорт к ${target}`, 'success');
        saveData();
        rerender(call ? `call:${call.id}` : `ch:${ch.id}`);
        return;
      }
      let duration = '1h';
      let reasonStart = 2;
      if ((cmdName === 'ban' || cmdName === 'mute') && parts[2] && /^(perm|\d+[mhdw])$/i.test(parts[2])) {
        duration = parts[2].toLowerCase();
        reasonStart = 3;
      }
      const reason = parts.slice(reasonStart).join(' ') || 'Выдано командой из Hub Laconio';
      dispatchRemoteSanction({
        type: cmdName,
        target,
        duration,
        reason,
        channelId: ch.id,
        callId: mode === 'call' && call ? call.id : null,
        crossSync: data.settings.crossSync
      });
      return;
    }

    if (mode === 'call' && call) {
      const route = getCallRoutingMeta(call, ch);
      if (!Array.isArray(call.messages)) call.messages = [];
      call.messages.push({
        id: `m-rep-${Date.now()}`,
        author: modName,
        authorHandle: 'Модератор',
        avatarColor: '#5f55ee',
        time: nowTime(),
        text,
        linkLabel: route.linkLabel,
        linkUrl: call.linkUrl || ch.externalUrl || `/msg ${call.caller} ${text}`,
        linkAction: call.platform === 'game' ? 'rcon-tp' : undefined,
        isModReply: true,
        viaModerator: data.settings.includeSignature ? modName : null,
        viaSystem: data.settings.includeSignature ? route.viaLabel : null,
        callId: call.id
      });
      const sigPrefix = data.settings.includeSignature ? `[Мод ${modName} · Hub Laconio] ` : '';
      pushBridgeLog(route.bridgeSrc, `SEND [Диалог ${call.id} · ${call.command} → ${call.caller}] → ${sigPrefix}${text}`);
      if (call.status === 'new') {
        call.status = 'in_progress';
      }
      saveData();
      refreshHostBadges();
      notify(`Ответ отправлен в диалог: ${route.viaLabel}`, 'success');
      rerender(`call:${call.id}`);
      return;
    }

    const viaLabel =
      ch.platform === 'game'
        ? 'RCON Console'
        : ch.platform === 'discord'
        ? 'Discord LaconioGuard'
        : '@LaconioModBot';

    const newMsg = {
      id: `m-rep-${Date.now()}`,
      author: modName,
      authorHandle: 'Модератор',
      avatarColor: '#5f55ee',
      time: nowTime(),
      text,
      linkLabel: ch.platform === 'game'
        ? `Игра · RCON · /say`
        : ch.platform === 'discord'
        ? `Discord · ${ch.shortLabel} / ответ`
        : ch.platform === 'tg-bot'
        ? `Бот · @LaconioModBot · ответ`
        : `Telegram · ${ch.shortLabel} / ответ`,
      linkUrl: ch.externalUrl || `/say ${text}`,
      isModReply: true,
      viaModerator: data.settings.includeSignature ? modName : null,
      viaSystem: data.settings.includeSignature ? viaLabel : null
    };

    ch.messages.push(newMsg);
    const srcKey = ch.platform === 'game' ? 'rcon' : ch.platform === 'discord' ? 'dc' : 'tg';
    const sigPrefix = data.settings.includeSignature ? `[Мод ${modName} · Hub Laconio] ` : '';
    pushBridgeLog(srcKey, `SEND (${ch.shortLabel}) → ${sigPrefix}${text}`);

    saveData();
    refreshHostBadges();
    notify(`Ответ отправлен через ${viaLabel}`, 'success');
    rerender(`ch:${ch.id}`);
  }

  function simulateIncomingCall() {
    const scenarios = [
      {
        platform: 'tg-bot',
        channelId: 'tg-bot',
        caller: 'SkyMiner (@sky_miner)',
        target: 'BadDupes99',
        command: `Сессия #S-${915 + ui.simIndex}`,
        priority: 'urgent',
        avatarColor: '#7c3aed',
        text: 'Срочно! Игрок BadDupes99 продаёт дюпнутые ключи у спавна. Скрины уже загрузил в бота.',
        linkLabel: `Бот · @LaconioModBot · Сессия #S-${915 + ui.simIndex}`,
        linkUrl: `https://t.me/LaconioModBot?start=sess_${915 + ui.simIndex}`
      },
      {
        platform: 'game',
        channelId: 'game-helpop',
        caller: 'WolfCraft',
        target: 'NoobKiller7',
        command: '/helpop',
        priority: 'high',
        avatarColor: '#16a34a',
        text: '/helpop Игрок NoobKiller7 спавн-киллит новичков у восточных ворот X:210 Z:-84',
        linkLabel: 'Игра · /tp NoobKiller7 · X:210 Y:64 Z:-84',
        linkUrl: '/tp NoobKiller7',
        linkAction: 'rcon-tp'
      },
      {
        platform: 'discord',
        channelId: 'dc-reports',
        caller: 'Ksenia_Art',
        target: 'CryptoSpam#9012',
        command: '!mod',
        priority: 'high',
        avatarColor: '#5865f2',
        text: '!mod CryptoSpam#9012 рассылает скам-ссылки в #жалобы и в ЛС участникам.',
        linkLabel: `Discord · #жалобы / msg ${129845000 + ui.simIndex}`,
        linkUrl: `https://discord.com/channels/1094827164/1094827501/${129845000 + ui.simIndex}`
      },
      {
        platform: 'telegram',
        channelId: 'tg-main',
        caller: 'Дмитрий К.',
        target: '@free_nitro_scam',
        command: '@модератор',
        priority: 'high',
        avatarColor: '#229ed9',
        text: '@модератор бот @free_nitro_scam спамит фишингом каждые 5 секунд!',
        linkLabel: `Telegram · t.me/laconio_chat/${48225 + ui.simIndex}`,
        linkUrl: `https://t.me/laconio_chat/${48225 + ui.simIndex}`
      }
    ];
    const pick = scenarios[ui.simIndex % scenarios.length];
    ui.simIndex += 1;

    const callId = `call-sim-${Date.now()}`;
    const msgId = `m-sim-${Date.now()}`;
    const ch = getChannel(pick.channelId);

    ch.messages.push({
      id: msgId,
      author: pick.caller,
      authorHandle: pick.command,
      avatarColor: pick.avatarColor,
      time: nowTime(),
      text: pick.text,
      linkLabel: pick.linkLabel,
      linkUrl: pick.linkUrl,
      linkAction: pick.linkAction,
      isCall: true,
      callCommand: pick.command,
      callId
    });
    if (data.settings.activeView !== 'workspace' || data.settings.centerMode !== 'channel' || data.settings.activeChannelId !== ch.id) {
      ch.unread = (ch.unread || 0) + 1;
    }

    data.calls.unshift({
      id: callId,
      platform: pick.platform,
      channelId: pick.channelId,
      messageId: msgId,
      caller: pick.caller,
      target: pick.target,
      command: pick.command,
      priority: pick.priority,
      status: 'new',
      time: nowTime(),
      unread: 1,
      text: pick.text,
      linkLabel: pick.linkLabel,
      linkUrl: pick.linkUrl,
      linkAction: pick.linkAction,
      avatarColor: pick.avatarColor,
      messages: [
        {
          id: `cm-${callId}-1`,
          sourceMsgId: msgId,
          author: pick.caller,
          authorHandle: pick.command,
          avatarColor: pick.avatarColor,
          time: nowTime(),
          text: pick.text,
          linkLabel: pick.linkLabel,
          linkUrl: pick.linkUrl,
          linkAction: pick.linkAction,
          isCall: true,
          callCommand: pick.command,
          callId
        }
      ]
    });

    pushBridgeLog(pick.platform === 'game' ? 'rcon' : pick.platform === 'discord' ? 'dc' : 'tg', `NEW CALL [${pick.command}] from ${pick.caller} → ${pick.target}`);
    saveData();
    refreshHostBadges();
    notify(`Новый вызов: ${pick.command} от ${pick.caller}`, 'info');
    rerender();
  }

  function simulateCallFollowUp(callId) {
    const call = getCall(callId);
    if (!call) return;
    const replies = [
      'Добавлю детали: это произошло буквально пару минут назад, могу скинуть ещё доказательства.',
      'Он только что снова написал в чат и продолжил нарушать правила!',
      'Подскажите, пожалуйста, какие меры будут приняты и нужно ли мне оставаться на месте?',
      'Сохранил логи и скрин — жду ответа модератора прямо в этом диалоге.'
    ];
    const text = replies[ui.simReplyIndex % replies.length];
    ui.simReplyIndex += 1;

    if (!Array.isArray(call.messages)) call.messages = [];
    call.messages.push({
      id: `cm-fu-${Date.now()}`,
      author: call.caller,
      authorHandle: call.command,
      avatarColor: call.avatarColor || '#5f55ee',
      time: nowTime(),
      text,
      linkLabel: call.linkLabel,
      linkUrl: call.linkUrl,
      linkAction: call.linkAction,
      callId: call.id
    });
    const isViewing =
      data.settings.activeView === 'workspace' &&
      data.settings.centerMode === 'call' &&
      data.settings.selectedCallId === call.id;
    if (!isViewing) {
      call.unread = (call.unread || 0) + 1;
    }
    const srcKey = call.platform === 'game' ? 'rcon' : call.platform === 'discord' ? 'dc' : 'tg';
    pushBridgeLog(srcKey, `REPLY IN [Диалог ${call.id} · ${call.command}] ← ${call.caller}: ${text}`);
    saveData();
    notify(`Новое сообщение в диалоге от ${call.caller}`, 'info');
    rerender(`call:${call.id}`);
  }

  function renderTopLinkBar(item, platform) {
    const label = item.linkLabel || 'Открыть источник';
    const url = item.linkUrl || '';
    const action = item.linkAction || (platform === 'game' ? 'rcon-tp' : 'open-url');
    return `
      <span class="lm-inline-link plat-${esc(platform)}">
        <button type="button" class="lm-inline-link-btn" data-lm-extlink="${esc(url)}" data-lm-link-action="${esc(action)}" data-lm-link-label="${esc(label)}" title="${esc(action === 'rcon-tp' ? 'Отправить телепорт в RCON: ' + url : 'Перейти по ссылке: ' + url)}">
          ${ico(action === 'rcon-tp' ? 'zap' : 'ext', 11)}
          <span>${esc(label)}</span>
        </button>
        <button type="button" class="lm-inline-link-copy" data-lm-copy="${esc(url)}" title="Скопировать ссылку / команду">
          ${ico('copy', 10)}
        </button>
      </span>
    `;
  }

  function renderSidebarCallsContent() {
    const statusFilter = data.settings.callStatusFilter;
    const platFilter = data.settings.callPlatformFilter;

    const filtered = data.calls.filter((c) => {
      if (statusFilter === 'open' && c.status === 'resolved') return false;
      if (statusFilter === 'resolved' && c.status !== 'resolved') return false;
      if (platFilter !== 'all' && c.platform !== platFilter) return false;
      return true;
    });

    const cardsHtml = filtered.length
      ? filtered
          .map((c) => {
            const isActive = data.settings.centerMode === 'call' && c.id === data.settings.selectedCallId;
            const stLabel = c.status === 'new' ? 'Новый' : c.status === 'in_progress' ? 'В работе' : 'Решён';
            const stCls = c.status === 'new' ? 'is-new' : c.status === 'in_progress' ? 'is-in-progress' : 'is-resolved';
            const threadCount = Array.isArray(c.messages) ? c.messages.length : 0;
            const prioCls = c.priority === 'urgent' ? 'prio-urgent' : c.priority === 'high' ? 'prio-high' : 'prio-normal';
            return `
              <article class="lm-call-card ${isActive ? 'active' : ''} ${c.status === 'resolved' ? 'is-resolved' : ''}" data-lm-select-call="${esc(c.id)}" role="button" tabindex="0">
                <div class="lm-call-row-top">
                  <span class="lm-call-title-wrap">
                    <span class="lm-prio-dot ${prioCls}" title="Приоритет: ${esc(c.priority)}"></span>
                    <span class="lm-call-author">${esc(c.caller)}</span>
                  </span>
                  <span class="lm-call-top-right">
                    ${c.unread > 0 ? `<span class="lm-unread-dot">+${c.unread}</span>` : ''}
                    <span class="lm-call-time">${esc(c.time)}</span>
                  </span>
                </div>
                <div class="lm-call-snippet">${esc(c.text)}</div>
                <div class="lm-call-meta-row">
                  <span class="lm-call-meta-left">
                    <span class="lm-plat-tag plat-${esc(c.platform)}">${esc(PLAT_LABELS[c.platform])}</span>
                    <span class="lm-cmd-tag">${esc(c.command)}</span>
                    ${threadCount > 1 ? `<span class="lm-msg-cnt">${ico('chat', 10)} ${threadCount}</span>` : ''}
                  </span>
                  <span class="lm-state-pill ${stCls}">${esc(stLabel)}</span>
                </div>
              </article>
            `;
          })
          .join('')
      : `<div class="lm-empty-state">${ico('check', 20)}<span>Вызовов по фильтру нет</span></div>`;

    return `
      <div class="lm-sidebar-filters">
        <div class="lm-seg-mini" role="tablist" aria-label="Статус вызовов">
          <button type="button" class="lm-seg-mini-btn ${statusFilter === 'open' ? 'active' : ''}" data-lm-call-status="open">Активные</button>
          <button type="button" class="lm-seg-mini-btn ${statusFilter === 'all' ? 'active' : ''}" data-lm-call-status="all">Все</button>
          <button type="button" class="lm-seg-mini-btn ${statusFilter === 'resolved' ? 'active' : ''}" data-lm-call-status="resolved">Решённые</button>
        </div>
        <select class="lm-plat-select" id="lm-plat-select" aria-label="Фильтр по платформе">
          <option value="all" ${platFilter === 'all' ? 'selected' : ''}>Все</option>
          <option value="game" ${platFilter === 'game' ? 'selected' : ''}>Игра</option>
          <option value="telegram" ${platFilter === 'telegram' ? 'selected' : ''}>TG</option>
          <option value="tg-bot" ${platFilter === 'tg-bot' ? 'selected' : ''}>Бот</option>
          <option value="discord" ${platFilter === 'discord' ? 'selected' : ''}>Discord</option>
        </select>
      </div>
      <div class="lm-sidebar-list lm-scroll">${cardsHtml}</div>
    `;
  }

  function renderSidebarChannelsContent() {
    const groups = [
      { title: 'Игра · RCON', chans: data.channels.filter((c) => c.platform === 'game') },
      { title: 'Telegram', chans: data.channels.filter((c) => c.platform === 'telegram' || c.platform === 'tg-bot') },
      { title: 'Discord', chans: data.channels.filter((c) => c.platform === 'discord') }
    ];
    const selectedCall = getCall(data.settings.selectedCallId);

    const groupsHtml = groups
      .map((g) => `
        <div class="lm-ch-group">
          <div class="lm-ch-group-title">${esc(g.title)}</div>
          ${g.chans
            .map((c) => {
              const active = data.settings.centerMode === 'channel' && c.id === data.settings.activeChannelId;
              const pinned = data.settings.rightOpen && c.id === data.settings.rightChannelId;
              return `
                <div class="lm-ch-row ${active ? 'active' : ''} ${pinned ? 'is-pinned' : ''}" data-lm-open-channel="${esc(c.id)}" title="${esc(c.name)} · Shift+клик — закрепить справа">
                  <span class="lm-ch-ico plat-${esc(c.platform)}">${ico(c.icon, 14)}</span>
                  <span class="lm-ch-info">
                    <span class="lm-ch-name">${esc(c.shortLabel)}</span>
                    <span class="lm-ch-sub">${esc(c.bridgeName)}</span>
                  </span>
                  <span class="lm-ch-right">
                    ${c.locked ? `<span class="lm-ch-flag" title="Закрыт">${ico('lock', 11)}</span>` : ''}
                    ${c.slowmode > 0 ? `<span class="lm-ch-flag" title="Slowmode ${c.slowmode}с">${c.slowmode}с</span>` : ''}
                    ${c.unread > 0 ? `<span class="lm-unread-dot">${c.unread > 99 ? '99+' : c.unread}</span>` : ''}
                    <button type="button" class="lm-ch-pin-btn ${pinned ? 'active' : ''}" data-lm-pin-right="${esc(c.id)}" title="Закрепить справа в сплит-чате">${ico('pin', 12)}</button>
                  </span>
                </div>
              `;
            })
            .join('')}
        </div>
      `)
      .join('');

    return `
      ${
        selectedCall && data.settings.centerMode === 'channel'
          ? `<div class="lm-sidebar-return">
              <button type="button" class="lm-btn is-xs" style="width:100%;justify-content:center" data-lm-focus-call="1">
                ${ico('arrowLeft', 12)} Вернуться к диалогу: ${esc(selectedCall.caller)}
              </button>
            </div>`
          : ''
      }
      <div class="lm-sidebar-list lm-scroll">${groupsHtml}</div>
    `;
  }

  function renderCallsColumn() {
    const openCnt = data.calls.filter((c) => c.status !== 'resolved').length;
    const chUnread = data.channels.reduce((sum, c) => sum + (c.unread || 0), 0);
    const tab = ui.sidebarTab === 'channels' ? 'channels' : 'calls';

    return `
      <aside class="lm-sidebar" aria-label="Навигация модерации">
        <div class="lm-sidebar-tabs" role="tablist">
          <button type="button" class="lm-sidebar-tab ${tab === 'calls' ? 'active' : ''}" data-lm-sidebar-tab="calls" role="tab" aria-selected="${tab === 'calls'}">
            <span>Вызовы</span>
            ${openCnt > 0 ? `<span class="lm-mini-badge is-accent">${openCnt}</span>` : ''}
          </button>
          <button type="button" class="lm-sidebar-tab ${tab === 'channels' ? 'active' : ''}" data-lm-sidebar-tab="channels" role="tab" aria-selected="${tab === 'channels'}">
            <span>Каналы</span>
            ${chUnread > 0 ? `<span class="lm-mini-badge">${chUnread > 99 ? '99+' : chUnread}</span>` : ''}
          </button>
        </div>
        ${tab === 'calls' ? renderSidebarCallsContent() : renderSidebarChannelsContent()}
      </aside>
    `;
  }

  function renderSanctionDrawer(ch, call) {
    if (!ui.sanctionMode) return '';
    const titles = {
      ban: 'Блокировка (Бан)',
      mute: 'Заглушение (Мут)',
      kick: 'Исключение (Кик)',
      warn: 'Предупреждение (Варн)'
    };
    const showDur = ui.sanctionMode === 'ban' || ui.sanctionMode === 'mute';
    const preview = buildPlatformCommand(ui.sanctionMode, ui.targetPlayer, ui.sanctionDuration, ui.sanctionReason, ch.platform);
    const scopeSuffix = call ? ` · ${call.command}` : '';

    return `
      <div class="lm-sanction-drawer is-${esc(ui.sanctionMode)}">
        <div class="lm-sanction-head">
          <strong>${esc(titles[ui.sanctionMode])} · ${esc(ch.bridgeName)}${esc(scopeSuffix)}</strong>
          <button type="button" class="lm-icon-btn" data-lm-sanction-cancel="1" title="Закрыть">${ico('x', 13)}</button>
        </div>
        <div class="lm-sanction-grid">
          <label class="lm-field-label">
            <span>Цель</span>
            <input type="text" class="lm-input" id="lm-sanction-target" value="${esc(ui.targetPlayer)}" placeholder="Ник или @user" />
          </label>
          <label class="lm-field-label">
            <span>Причина</span>
            <input type="text" class="lm-input" id="lm-sanction-reason" value="${esc(ui.sanctionReason)}" placeholder="Спам, гриферство, скам..." />
          </label>
        </div>
        ${
          showDur
            ? `<div class="lm-chip-row">
                <span class="lm-dur-label">Срок:</span>
                ${DURATION_PRESETS.map((d) => `<button type="button" class="lm-chip ${ui.sanctionDuration === d.id ? 'active' : ''}" data-lm-dur="${esc(d.id)}">${esc(d.label)}</button>`).join('')}
              </div>`
            : ''
        }
        <div class="lm-cmd-preview">${esc(preview)}</div>
        <div class="lm-sanction-meta-row">
          <label class="lm-checkbox-label">
            <input type="checkbox" id="lm-cross-sync-cb" ${data.settings.crossSync ? 'checked' : ''} />
            <span>Во все мосты (Игра + TG + Discord)</span>
          </label>
          <div style="display:inline-flex;gap:6px">
            <button type="button" class="lm-btn is-xs" data-lm-sanction-cancel="1">Отмена</button>
            <button type="button" class="lm-btn is-xs ${ui.sanctionMode === 'ban' ? 'is-danger' : 'is-warn'}" data-lm-sanction-exec="1">
              ${ico('zap', 12)} Применить
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderMessageCard(m, platform, sourceChId, callCtxId, modName) {
    const hl = ui.highlightMsgId && ui.highlightMsgId === m.id;
    const linkedCall = !callCtxId && m.callId ? getCall(m.callId) : null;
    const callAttr = callCtxId ? ` data-lm-call-id="${esc(callCtxId)}"` : '';
    return `
      <article class="lm-msg-card ${m.isCall ? 'is-call' : ''} ${m.isContextQuote ? 'is-context-quote' : ''} ${hl ? 'is-highlighted' : ''} ${m.isModReply ? 'is-mod-reply' : ''} ${m.isSystem ? 'is-system' : ''} ${m.deleted ? 'is-deleted' : ''}" data-lm-msg-id="${esc(m.id)}">
        ${
          !m.isSystem && !m.deleted
            ? `<div class="lm-msg-hover-bar" role="toolbar" aria-label="Действия с сообщением">
                <button type="button" class="lm-hb-btn" data-lm-msg-action="reply" data-lm-author="${esc(m.author)}" data-lm-ch="${esc(sourceChId)}"${callAttr} title="Ответить" aria-label="Ответить">${ico('reply', 12)}</button>
                <button type="button" class="lm-hb-btn is-warn" data-lm-msg-action="mute" data-lm-author="${esc(m.author)}" data-lm-ch="${esc(sourceChId)}"${callAttr} title="Мут">Мут</button>
                <button type="button" class="lm-hb-btn is-danger" data-lm-msg-action="ban" data-lm-author="${esc(m.author)}" data-lm-ch="${esc(sourceChId)}"${callAttr} title="Бан">Бан</button>
                <button type="button" class="lm-hb-btn" data-lm-msg-action="kick" data-lm-author="${esc(m.author)}" data-lm-ch="${esc(sourceChId)}"${callAttr} title="Кик" aria-label="Кик">${ico('kick', 12)}</button>
                <button type="button" class="lm-hb-btn" data-lm-msg-action="warn" data-lm-author="${esc(m.author)}" data-lm-ch="${esc(sourceChId)}"${callAttr} title="Варн" aria-label="Варн">${ico('alert', 12)}</button>
                <button type="button" class="lm-hb-btn is-danger" data-lm-msg-action="delete" data-lm-del-id="${esc(m.id)}" data-lm-ch="${esc(sourceChId)}"${callAttr} title="Удалить" aria-label="Удалить">${ico('trash', 12)}</button>
              </div>`
            : ''
        }
        <div class="lm-msg-head">
          <div class="lm-msg-author-row">
            <span class="lm-avatar-sm" style="background:${esc(m.avatarColor || '#5f55ee')}">${esc(initials(m.author))}</span>
            <span class="lm-msg-author">${esc(m.author)}</span>
            ${m.authorHandle && m.authorHandle !== m.author ? `<span class="lm-msg-handle">${esc(m.authorHandle)}</span>` : ''}
            ${m.isContextQuote ? `<span class="lm-cmd-tag">Контекст</span>` : ''}
            ${m.callCommand ? `<span class="lm-cmd-tag">${esc(m.callCommand)}</span>` : ''}
            <span class="lm-msg-time">${esc(m.time)}</span>
          </div>
          ${renderTopLinkBar(m, platform)}
        </div>
        <div class="lm-msg-text">${esc(m.deleted ? 'Сообщение удалено модератором' : m.text)}</div>
        ${
          m.viaSystem || linkedCall
            ? `<div class="lm-msg-foot">
                ${m.viaSystem ? `<span class="lm-msg-attribution">${ico('shield', 11)} ${esc(m.viaModerator || modName)} · ${esc(m.viaSystem)}</span>` : ''}
                ${linkedCall ? `<button type="button" class="lm-btn is-xs" data-lm-select-call="${esc(m.callId)}">${ico('chat', 11)} Открыть диалог жалобы (${(linkedCall.messages || []).length})</button>` : ''}
              </div>`
            : ''
        }
      </article>
    `;
  }

  function renderComposerDock(ch, call, modName, viaLabel, routeHint) {
    const draftKey = call ? `call:${call.id}` : `ch:${ch.id}`;
    const placeholder = call
      ? `Ответить ${call.caller} (${call.command}) или /mute ${call.target} 1h причина...`
      : `Написать в ${ch.shortLabel} или /mute nick 1h причина...`;

    return `
      <footer class="lm-composer-dock">
        ${
          ui.showTemplates
            ? `<div class="lm-templates-pop">
                <span class="lm-dur-label">Шаблоны:</span>
                ${QUICK_TEMPLATES.map((t, i) => `<button type="button" class="lm-chip" data-lm-tpl-idx="${i}">${esc(t.label)}</button>`).join('')}
              </div>`
            : ''
        }

        ${renderSanctionDrawer(ch, call)}

        <form class="lm-composer-box" id="lm-center-form">
          <textarea class="lm-composer-textarea" id="lm-center-input" rows="2" placeholder="${esc(placeholder)}">${esc(getCenterDraft(draftKey))}</textarea>
          <div class="lm-composer-toolbar">
            <div class="lm-composer-tools-left">
              <span class="lm-target-pill" title="Текущая цель санкции">Цель: <strong class="lm-mono">${esc(ui.targetPlayer || '—')}</strong></span>
              <button type="button" class="lm-tool-btn is-danger ${ui.sanctionMode === 'ban' ? 'active' : ''}" data-lm-open-sanction="ban">${ico('ban', 12)} Бан</button>
              <button type="button" class="lm-tool-btn is-warn ${ui.sanctionMode === 'mute' ? 'active' : ''}" data-lm-open-sanction="mute">${ico('mute', 12)} Мут</button>
              <button type="button" class="lm-tool-btn ${ui.sanctionMode === 'kick' ? 'active' : ''}" data-lm-open-sanction="kick">Кик</button>
              <button type="button" class="lm-tool-btn ${ui.sanctionMode === 'warn' ? 'active' : ''}" data-lm-open-sanction="warn">Варн</button>
              <button type="button" class="lm-tool-btn ${ui.showTemplates ? 'active' : ''}" data-lm-toggle-templates="1">Шаблоны</button>
            </div>
            <div class="lm-composer-tools-right">
              <label class="lm-sig-toggle" title="Подпись: [Модератор ${esc(modName)} · ${esc(viaLabel)}]">
                <input type="checkbox" id="lm-sig-toggle" ${data.settings.includeSignature ? 'checked' : ''} />
                <span>Подпись</span>
              </label>
              <button type="submit" class="lm-btn is-primary" style="height:30px;padding:0 13px">${ico('send', 12)} Отправить</button>
            </div>
          </div>
        </form>
        <div class="lm-composer-hint">
          <span>${ico('shield', 11)} ${esc(routeHint)}</span>
          <span class="lm-mono">Enter — отправить · /ban /mute /kick /warn /tp</span>
        </div>
      </footer>
    `;
  }

  function renderCenterCallDialog(call, sourceCh) {
    const modName = getModeratorName();
    const route = getCallRoutingMeta(call, sourceCh);
    const q = ui.searchQuery.trim().toLowerCase();
    const allMsgs = Array.isArray(call.messages) ? call.messages : [];
    const msgs = q
      ? allMsgs.filter((m) => `${m.author} ${m.text} ${m.authorHandle || ''}`.toLowerCase().includes(q))
      : allMsgs;

    const stLabel = call.status === 'new' ? 'Новый' : call.status === 'in_progress' ? 'В работе' : 'Решён';
    const stCls = call.status === 'new' ? 'is-new' : call.status === 'in_progress' ? 'is-in-progress' : 'is-resolved';

    const msgsHtml = msgs.length
      ? msgs.map((m) => renderMessageCard(m, call.platform, sourceCh.id, call.id, modName)).join('')
      : `<div class="lm-empty-state">${ico('chat', 20)}<span>Сообщений по запросу нет</span></div>`;

    return `
      <section class="lm-chat-col" aria-label="Отдельный чат жалобы">
        <header class="lm-chat-head">
          <div class="lm-chat-head-top">
            <div class="lm-chat-head-left">
              <span class="lm-chan-ico-badge plat-${esc(call.platform)}">${ico(sourceCh.icon, 15)}</span>
              <div class="lm-chat-title-wrap">
                <div class="lm-chat-title">
                  <span>${esc(call.caller)}</span>
                  <span class="lm-state-pill ${stCls}">${esc(stLabel)}</span>
                </div>
              </div>
            </div>
            <div class="lm-chat-head-actions">
              ${
                call.status === 'new'
                  ? `<button type="button" class="lm-btn is-xs is-primary" data-lm-call-set="in_progress" data-lm-cid="${esc(call.id)}">В работу</button>`
                  : ''
              }
              ${
                call.status !== 'resolved'
                  ? `<button type="button" class="lm-btn is-xs is-game" data-lm-call-set="resolved" data-lm-cid="${esc(call.id)}">${ico('check', 12)} Решено</button>`
                  : `<button type="button" class="lm-btn is-xs" data-lm-call-set="in_progress" data-lm-cid="${esc(call.id)}">Переоткрыть</button>`
              }
              <div class="lm-mode-switch" role="group" aria-label="Диалог или канал">
                <button type="button" class="lm-mode-btn active" data-lm-focus-call="1">Диалог (${allMsgs.length})</button>
                <button type="button" class="lm-mode-btn" data-lm-open-channel="${esc(sourceCh.id)}">${esc(sourceCh.shortLabel)}</button>
              </div>
              <button type="button" class="lm-icon-btn ${ui.showSearch || ui.searchQuery ? 'active' : ''}" data-lm-toggle-search="1" title="Поиск в диалоге">${ico('search', 14)}</button>
              <div class="lm-more-anchor">
                <button type="button" class="lm-icon-btn ${ui.showMoreMenu ? 'active' : ''}" data-lm-toggle-more="1" title="Ещё действия">${ico('moreHorizontal', 15)}</button>
                ${
                  ui.showMoreMenu
                    ? `<div class="lm-more-menu" role="menu">
                        <button type="button" class="lm-more-item" data-lm-pin-right="${esc(sourceCh.id)}">${ico('pin', 13)} Открыть канал справа</button>
                        <button type="button" class="lm-more-item" data-lm-sim-call-reply="${esc(call.id)}">${ico('plus', 13)} Симулировать ответ автора</button>
                      </div>`
                    : ''
                }
              </div>
            </div>
          </div>
          <div class="lm-context-strip">
            <span class="lm-context-meta">
              <span class="lm-cmd-tag">${esc(call.command)}</span>
              <span>Цель: <strong class="lm-mono">${esc(call.target)}</strong></span>
              <span class="lm-sep-dot">·</span>
              <span class="lm-context-summary" title="${esc(call.text)}">${esc(call.text)}</span>
            </span>
            ${renderTopLinkBar(call, call.platform)}
          </div>
          ${
            ui.showSearch || ui.searchQuery
              ? `<div class="lm-search-bar">
                  ${ico('search', 13)}
                  <input type="search" class="lm-search-bar-input" id="lm-msg-search" value="${esc(ui.searchQuery)}" placeholder="Поиск по сообщениям диалога..." />
                  ${ui.searchQuery ? `<button type="button" class="lm-icon-btn" data-lm-clear-search="1" title="Очистить">${ico('x', 12)}</button>` : ''}
                </div>`
              : ''
          }
        </header>

        <div class="lm-msg-feed lm-scroll" id="lm-center-feed">${msgsHtml}</div>

        ${renderComposerDock(sourceCh, call, modName, route.viaLabel, route.routeHint)}
      </section>
    `;
  }

  function renderCenterChannel(ch) {
    const selectedCall = getCall(data.settings.selectedCallId);
    const modName = getModeratorName();
    const q = ui.searchQuery.trim().toLowerCase();
    const isTriggerChannel = ch.id === 'game-helpop' || ch.id === 'tg-bot' || ch.id === 'dc-reports';

    const msgs = q
      ? ch.messages.filter((m) => `${m.author} ${m.text} ${m.authorHandle || ''}`.toLowerCase().includes(q))
      : ch.messages;

    const viaLabel =
      ch.platform === 'game' ? 'RCON' : ch.platform === 'discord' ? 'Discord Bot' : '@LaconioModBot';

    const msgsHtml = msgs.length
      ? msgs.map((m) => renderMessageCard(m, ch.platform, ch.id, null, modName)).join('')
      : `<div class="lm-empty-state">${ico('hash', 20)}<span>В этом канале пока нет сообщений</span></div>`;

    return `
      <section class="lm-chat-col" aria-label="Общий канал">
        <header class="lm-chat-head">
          <div class="lm-chat-head-top">
            <div class="lm-chat-head-left">
              <span class="lm-chan-ico-badge plat-${esc(ch.platform)}">${ico(ch.icon, 15)}</span>
              <div class="lm-chat-title-wrap">
                <div class="lm-chat-title">
                  <span>${esc(ch.name)}</span>
                  ${ch.locked ? `<span class="lm-state-pill is-new">${ico('lock', 10)} Закрыт</span>` : ''}
                  ${ch.slowmode > 0 ? `<span class="lm-cmd-tag">${ico('clock', 10)} ${ch.slowmode}с</span>` : ''}
                </div>
                <div class="lm-chat-endpoint lm-mono">${esc(ch.bridgeName)} · ${esc(ch.bridgeTarget)}</div>
              </div>
            </div>
            <div class="lm-chat-head-actions">
              ${
                selectedCall
                  ? `<button type="button" class="lm-btn is-xs" data-lm-focus-call="1" title="Вернуться к диалогу жалобы">${ico('arrowLeft', 12)} К жалобе</button>`
                  : ''
              }
              <button type="button" class="lm-icon-btn ${ui.showSearch || ui.searchQuery ? 'active' : ''}" data-lm-toggle-search="1" title="Поиск в канале">${ico('search', 14)}</button>
              <button type="button" class="lm-icon-btn ${ch.slowmode > 0 ? 'active' : ''}" data-lm-toggle-slow="${esc(ch.id)}" title="Slowmode (10с)">${ico('clock', 14)}</button>
              <button type="button" class="lm-icon-btn ${ch.locked ? 'is-danger-ico' : ''}" data-lm-toggle-lock="${esc(ch.id)}" title="${ch.locked ? 'Открыть канал' : 'Заблокировать канал'}">${ico(ch.locked ? 'lock' : 'unlock', 14)}</button>
              <button type="button" class="lm-icon-btn" data-lm-pin-right="${esc(ch.id)}" title="Закрепить справа в сплит-чате">${ico('pin', 14)}</button>
              ${
                ch.externalUrl
                  ? `<button type="button" class="lm-icon-btn" data-lm-extlink="${esc(ch.externalUrl)}" data-lm-link-action="open-url" data-lm-link-label="${esc(ch.name)}" title="Открыть внешнюю ссылку">${ico('ext', 14)}</button>`
                  : ''
              }
            </div>
          </div>
          ${
            ui.showSearch || ui.searchQuery
              ? `<div class="lm-search-bar">
                  ${ico('search', 13)}
                  <input type="search" class="lm-search-bar-input" id="lm-msg-search" value="${esc(ui.searchQuery)}" placeholder="Поиск в канале ${esc(ch.shortLabel)}..." />
                  ${ui.searchQuery ? `<button type="button" class="lm-icon-btn" data-lm-clear-search="1" title="Очистить">${ico('x', 12)}</button>` : ''}
                </div>`
              : ''
          }
          ${
            isTriggerChannel
              ? `<div class="lm-channel-notice">
                  ${ico('chat', 12)}
                  <span>Общий поток входящих триггеров. Ответы модераторов ведутся в отдельном диалоге каждой жалобы.</span>
                </div>`
              : ''
          }
        </header>

        <div class="lm-msg-feed lm-scroll" id="lm-center-feed">${msgsHtml}</div>

        ${renderComposerDock(ch, null, modName, viaLabel, `Публикация в ${ch.shortLabel} через ${ch.bridgeName}`)}
      </section>
    `;
  }

  function renderCenterChat() {
    const target = getActiveCenterTarget();
    if (target.mode === 'call') {
      return renderCenterCallDialog(target.call, target.sourceCh);
    }
    return renderCenterChannel(target.channel);
  }

  function renderRightLiveDock() {
    if (!data.settings.rightOpen) return '';
    const rCh = getChannel(data.settings.rightChannelId);
    const quickIds = ['game-global', 'dc-general', 'tg-main', 'dc-reports'];
    if (!quickIds.includes(rCh.id)) quickIds.unshift(rCh.id);

    const msgsHtml = rCh.messages.slice(-20).map((m) => `
      <div class="lm-right-msg ${m.isModReply ? 'is-mod-reply' : ''} ${m.deleted ? 'is-deleted' : ''}">
        <div class="lm-right-msg-head">
          <strong class="lm-right-msg-author">${esc(m.author)}</strong>
          <span class="lm-msg-time">${esc(m.time)}</span>
        </div>
        <div class="lm-right-msg-text">${esc(m.deleted ? 'Удалено модератором' : m.text)}</div>
        <div class="lm-right-msg-foot">
          ${renderTopLinkBar(m, rCh.platform)}
          ${
            !m.isSystem && !m.deleted
              ? `<span class="lm-right-msg-actions">
                  <button type="button" class="lm-hb-btn is-warn" data-lm-msg-action="mute" data-lm-author="${esc(m.author)}" data-lm-ch="${esc(rCh.id)}">Мут</button>
                  <button type="button" class="lm-hb-btn is-danger" data-lm-msg-action="ban" data-lm-author="${esc(m.author)}" data-lm-ch="${esc(rCh.id)}">Бан</button>
                </span>`
              : ''
          }
        </div>
      </div>
    `).join('');

    return `
      <aside class="lm-right-dock" aria-label="Живой чат справа">
        <div class="lm-right-tabs">
          ${quickIds.slice(0, 4).map((cid) => {
            const c = getChannel(cid);
            const tabLbl =
              c.id === 'game-global' ? 'Игра' :
              c.id === 'tg-main' ? 'TG' :
              c.id === 'dc-general' ? '#общее' :
              c.id === 'dc-reports' ? '#жалобы' :
              c.shortLabel;
            return `<button type="button" class="lm-right-tab ${c.id === rCh.id ? 'active' : ''}" data-lm-right-tab="${esc(c.id)}" title="${esc(c.name)}">${esc(tabLbl)}</button>`;
          }).join('')}
        </div>
        <div class="lm-right-head">
          <span class="lm-right-head-title">
            <span class="lm-status-dot"></span> ${esc(rCh.name)}
          </span>
          <span style="display:inline-flex;align-items:center;gap:2px;flex-shrink:0">
            <button type="button" class="lm-icon-btn" data-lm-open-channel="${esc(rCh.id)}" title="Открыть в центре">${ico('arrowLeft', 13)}</button>
            <button type="button" class="lm-icon-btn" data-lm-toggle-right="1" title="Закрыть сплит-чат">${ico('x', 13)}</button>
          </span>
        </div>
        <div class="lm-right-feed lm-scroll" id="lm-right-feed">${msgsHtml}</div>
        <form class="lm-right-composer" id="lm-right-form">
          <input type="text" class="lm-input" id="lm-right-input" value="${esc(ui.draftRight)}" placeholder="Ответ / /mute в ${esc(rCh.shortLabel)}..." />
          <button type="submit" class="lm-btn is-primary is-icon" title="Отправить">${ico('send', 12)}</button>
        </form>
      </aside>
    `;
  }

  function renderPunishmentsView() {
    const filter = ui.punishFilter;
    const q = ui.punishSearch.trim().toLowerCase();
    const list = data.punishments.filter((p) => {
      if (filter === 'active' && !p.active) return false;
      if (filter === 'ban' && p.type !== 'ban') return false;
      if (filter === 'mute' && p.type !== 'mute') return false;
      if (filter === 'warn' && p.type !== 'warn') return false;
      if (q && !`${p.target} ${p.reason} ${p.moderator} ${p.platform}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const activeBans = data.punishments.filter((p) => p.active && p.type === 'ban').length;
    const activeMutes = data.punishments.filter((p) => p.active && p.type === 'mute').length;
    const activeWarns = data.punishments.filter((p) => p.active && p.type === 'warn').length;

    return `
      <div class="lm-subview lm-scroll">
        <div class="lm-stats-row">
          <div class="lm-stat-card"><span class="lm-stat-label">Активных банов</span><span class="lm-stat-val" style="color:var(--lm-danger-text)">${activeBans}</span></div>
          <div class="lm-stat-card"><span class="lm-stat-label">Активных мутов</span><span class="lm-stat-val" style="color:var(--lm-warn-text)">${activeMutes}</span></div>
          <div class="lm-stat-card"><span class="lm-stat-label">Предупреждений</span><span class="lm-stat-val">${activeWarns}</span></div>
          <div class="lm-stat-card"><span class="lm-stat-label">Всего записей</span><span class="lm-stat-val">${data.punishments.length}</span></div>
        </div>
        <div class="lm-subview-toolbar">
          <div class="lm-chip-row">
            <button type="button" class="lm-chip ${filter === 'all' ? 'active' : ''}" data-lm-pun-filter="all">Все</button>
            <button type="button" class="lm-chip ${filter === 'active' ? 'active' : ''}" data-lm-pun-filter="active">Активные</button>
            <button type="button" class="lm-chip ${filter === 'ban' ? 'active' : ''}" data-lm-pun-filter="ban">Баны</button>
            <button type="button" class="lm-chip ${filter === 'mute' ? 'active' : ''}" data-lm-pun-filter="mute">Муты</button>
            <button type="button" class="lm-chip ${filter === 'warn' ? 'active' : ''}" data-lm-pun-filter="warn">Варны</button>
          </div>
          <div class="lm-pun-search-wrap">
            ${ico('search', 13)}
            <input type="search" id="lm-pun-search" class="lm-pun-search" value="${esc(ui.punishSearch)}" placeholder="Поиск по нику, причине, модератору..." />
          </div>
        </div>
        <div class="lm-table-wrap">
          <table class="lm-table">
            <thead>
              <tr>
                <th>Тип</th>
                <th>Цель</th>
                <th>Платформа</th>
                <th>Срок</th>
                <th>Причина</th>
                <th>Модератор</th>
                <th>Когда</th>
                <th style="text-align:right">Действие</th>
              </tr>
            </thead>
            <tbody>
              ${
                list.length
                  ? list.map((p) => `
                    <tr class="${p.active ? '' : 'is-lifted'}">
                      <td><span class="lm-state-pill ${p.type === 'ban' ? 'is-new' : p.type === 'mute' ? 'is-in-progress' : 'is-neutral'}">${p.type.toUpperCase()}</span></td>
                      <td class="lm-mono"><strong>${esc(p.target)}</strong></td>
                      <td><span class="lm-plat-tag plat-${esc(p.platform)}">${esc(PLAT_LABELS[p.platform])}</span></td>
                      <td>${esc(p.duration)}</td>
                      <td>${esc(p.reason)}</td>
                      <td style="color:var(--text-secondary)">${esc(p.moderator)}</td>
                      <td style="color:var(--text-muted);white-space:nowrap">${esc(p.time)}</td>
                      <td style="text-align:right">
                        ${
                          p.active && (p.type === 'ban' || p.type === 'mute')
                            ? `<button type="button" class="lm-btn is-xs is-game" data-lm-lift-pun="${esc(p.id)}">${p.type === 'ban' ? 'Разбанить' : 'Размутить'}</button>`
                            : `<span style="font-size:12px;color:var(--text-muted)">${p.active ? 'Активно' : 'Снято'}</span>`
                        }
                      </td>
                    </tr>
                  `).join('')
                  : `<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:28px">Записей по выбранному фильтру нет</td></tr>`
              }
            </tbody>
          </table>
        </div>
        <div style="font-size:12px;color:var(--text-muted)">Снятие наказания автоматически отправляет /unban или /unmute в нужный мост.</div>
      </div>
    `;
  }

  function renderConsoleView() {
    const logsHtml = data.bridgeLogs
      .slice(-80)
      .map((l) => `<div class="lm-log-line"><span class="lm-log-ts">[${esc(l.ts)}]</span><span class="lm-log-src src-${esc(l.src)}">[${esc(l.src.toUpperCase())}]</span><span class="lm-log-cmd">${esc(l.text)}</span></div>`)
      .join('');

    return `
      <div class="lm-subview lm-scroll">
        <div class="lm-bridges-grid">
          <div class="lm-bridge-card">
            <div class="lm-bridge-card-head">
              <strong style="display:inline-flex;align-items:center;gap:6px">${ico('gamepad', 14)} Minecraft RCON</strong>
              <span class="lm-badge is-resolved">Online · 18ms</span>
            </div>
            <span class="lm-mono" style="font-size:11px;color:var(--text-muted)">paxmain.laconio.me:25575</span>
            <span style="font-size:11.5px;color:var(--text-secondary)">Передаёт /ban, /tempmute, /kick, /warn, /tp, /say и поток /helpop</span>
          </div>
          <div class="lm-bridge-card">
            <div class="lm-bridge-card-head">
              <strong style="display:inline-flex;align-items:center;gap:6px">${ico('bot', 14)} Telegram Bot API</strong>
              <span class="lm-badge is-resolved">Webhook · OK</span>
            </div>
            <span class="lm-mono" style="font-size:11px;color:var(--text-muted)">@LaconioModBot</span>
            <span style="font-size:11.5px;color:var(--text-secondary)">Чаты @laconio_chat, @laconio_trade и прямые сессии игроков</span>
          </div>
          <div class="lm-bridge-card">
            <div class="lm-bridge-card-head">
              <strong style="display:inline-flex;align-items:center;gap:6px">${ico('discord', 14)} Discord Gateway</strong>
              <span class="lm-badge is-resolved">Connected</span>
            </div>
            <span class="lm-mono" style="font-size:11px;color:var(--text-muted)">LaconioGuard#0001</span>
            <span style="font-size:11.5px;color:var(--text-secondary)">Каналы #общее, #жалобы и авто-аудит #мод-лог</span>
          </div>
        </div>
        <div class="lm-terminal">
          <div class="lm-terminal-head">
            <span>Единая консоль модератора (RCON + Telegram Bot + Discord API)</span>
            <button type="button" class="lm-btn is-xs" data-lm-clear-logs="1" style="background:#232735;border-color:#343a4f;color:#d6dced">Очистить лог</button>
          </div>
          <div class="lm-terminal-feed lm-scroll" id="lm-console-feed">${logsHtml}</div>
          <form class="lm-terminal-form" id="lm-console-form">
            <span class="lm-mono" style="color:#4ade80;font-size:12px">&gt;</span>
            <input type="text" class="lm-terminal-input" id="lm-console-input" value="${esc(ui.draftConsole)}" placeholder="Введите команду: /ban Player 1d Причина · /mute @user 30m Спам · /say Привет всем" />
            <button type="submit" class="lm-btn is-primary">Выполнить</button>
          </form>
        </div>
      </div>
    `;
  }

  function renderHtml() {
    const view = data.settings.activeView;
    const pending = getPendingCount();
    const activePun = data.punishments.filter((p) => p.active).length;

    return `
      <div class="lm-app" id="lm-root">
        <header class="lm-topbar">
          <div class="lm-topbar-left">
            <span class="lm-brand-ico">${ico('shield', 15)}</span>
            <span class="lm-brand-title">Модерация</span>
            <button type="button" class="lm-bridge-pill" data-lm-view="console" title="Активны мосты: Игра RCON · @LaconioModBot · Discord Guard (${esc(getServerName())})">
              <span class="lm-status-dot"></span> 3 моста
            </button>
          </div>

          <nav class="lm-topbar-center" role="tablist">
            <button type="button" class="lm-nav-tab ${view === 'workspace' ? 'active' : ''}" data-lm-view="workspace">
              Рабочий стол
              ${pending > 0 ? `<span class="lm-tab-count">${pending}</span>` : ''}
            </button>
            <button type="button" class="lm-nav-tab ${view === 'punishments' ? 'active' : ''}" data-lm-view="punishments">
              Наказания
              <span class="lm-tab-count is-neutral">${activePun}</span>
            </button>
            <button type="button" class="lm-nav-tab ${view === 'console' ? 'active' : ''}" data-lm-view="console">
              Консоль и Мост
            </button>
          </nav>

          <div class="lm-topbar-right">
            <button type="button" class="lm-btn is-xs ${data.settings.rightOpen ? 'active' : ''}" data-lm-toggle-right="1" title="Показать / скрыть сплит-чат справа">
              ${ico('columns', 12)} Сплит
            </button>
            <button type="button" class="lm-btn is-xs" data-lm-simulate="1" title="Сгенерировать тестовый входящий вызов">
              ${ico('plus', 12)} Тест-вызов
            </button>
          </div>
        </header>

        <div class="lm-body">
          ${
            view === 'workspace'
              ? `<div class="lm-workspace">
                  ${renderCallsColumn()}
                  ${renderCenterChat()}
                  ${renderRightLiveDock()}
                </div>`
              : view === 'punishments'
              ? renderPunishmentsView()
              : renderConsoleView()
          }
        </div>
      </div>
    `;
  }

  function scrollFeedToBottom(id) {
    const el = mountContainer && mountContainer.querySelector(`#${id}`);
    if (el) el.scrollTop = el.scrollHeight;
  }

  function rerender(scrollKey) {
    if (!mountContainer) return;
    mountContainer.innerHTML = renderHtml();
    if (scrollKey && scrollKey === getCenterDraftKey()) {
      scrollFeedToBottom('lm-center-feed');
    }
    if (scrollKey && scrollKey === `ch:${data.settings.rightChannelId}`) {
      scrollFeedToBottom('lm-right-feed');
    }
    if (data.settings.activeView === 'console') {
      scrollFeedToBottom('lm-console-feed');
    }
  }

  function onClick(e) {
    const t = e.target;

    // Close overflow menu on any click outside it
    if (ui.showMoreMenu && !t.closest('.lm-more-anchor')) {
      ui.showMoreMenu = false;
      rerender();
    }

    // 0. Sidebar tab switcher (Calls / Channels)
    const sbTab = t.closest('[data-lm-sidebar-tab]');
    if (sbTab) {
      ui.sidebarTab = sbTab.dataset.lmSidebarTab === 'channels' ? 'channels' : 'calls';
      rerender();
      return;
    }

    // 0b. Toggle search bar in center header
    if (t.closest('[data-lm-toggle-search]')) {
      ui.showSearch = !ui.showSearch;
      if (!ui.showSearch) ui.searchQuery = '';
      rerender();
      if (ui.showSearch) {
        const sInp = mountContainer && mountContainer.querySelector('#lm-msg-search');
        if (sInp) sInp.focus();
      }
      return;
    }
    if (t.closest('[data-lm-clear-search]')) {
      ui.searchQuery = '';
      rerender();
      const sInp = mountContainer && mountContainer.querySelector('#lm-msg-search');
      if (sInp) sInp.focus();
      return;
    }

    // 0c. Toggle overflow menu in call header
    if (t.closest('[data-lm-toggle-more]')) {
      ui.showMoreMenu = !ui.showMoreMenu;
      rerender();
      return;
    }

    // 1. Direct external top link (above message / call)
    const extBtn = t.closest('[data-lm-extlink]');
    if (extBtn) {
      e.stopPropagation();
      const url = extBtn.dataset.lmExtlink || '';
      const action = extBtn.dataset.lmLinkAction || 'open-url';
      const label = extBtn.dataset.lmLinkLabel || 'Источник';
      if (action === 'rcon-tp') {
        pushBridgeLog('rcon', `DISPATCH → ${url} (by ${getModeratorName()})`);
        saveData();
        notify(`RCON команда отправлена: ${url}`, 'success');
      } else if (/^https?:\/\//i.test(url)) {
        try { window.open(url, '_blank', 'noopener,noreferrer'); } catch (_) {}
        notify(`Переход: ${label}`, 'info');
      }
      return;
    }

    // 2. Copy link / command
    const copyBtn = t.closest('[data-lm-copy]');
    if (copyBtn) {
      e.stopPropagation();
      const val = copyBtn.dataset.lmCopy || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).catch(() => {});
      }
      notify(`Скопировано: ${val}`, 'success');
      return;
    }

    // 3. Topbar subview tabs
    const viewBtn = t.closest('[data-lm-view]');
    if (viewBtn) {
      data.settings.activeView = viewBtn.dataset.lmView;
      saveData();
      rerender();
      return;
    }

    // 4. Simulate incoming call
    if (t.closest('[data-lm-simulate]')) {
      simulateIncomingCall();
      return;
    }

    // 5. Toggle Right Split Chat
    if (t.closest('[data-lm-toggle-right]')) {
      data.settings.rightOpen = !data.settings.rightOpen;
      saveData();
      rerender();
      return;
    }

    // 5b. Focus active call dialog
    if (t.closest('[data-lm-focus-call]')) {
      data.settings.activeView = 'workspace';
      data.settings.centerMode = 'call';
      let c = getCall(data.settings.selectedCallId);
      if (!c) {
        c = data.calls.find((x) => x.status !== 'resolved') || data.calls[0] || null;
        data.settings.selectedCallId = c ? c.id : null;
      }
      if (c) {
        c.unread = 0;
        ui.targetPlayer = c.target;
      }
      ui.highlightMsgId = null;
      saveData();
      rerender(c ? `call:${c.id}` : undefined);
      return;
    }

    // 5c. Simulate incoming reply inside complaint dialog
    const simReplyBtn = t.closest('[data-lm-sim-call-reply]');
    if (simReplyBtn) {
      ui.showMoreMenu = false;
      simulateCallFollowUp(simReplyBtn.dataset.lmSimCallReply);
      return;
    }

    // 7. Pin channel to Right Dock (check BEFORE [data-lm-open-channel] because pin btn lives inside row)
    const pinBtn = t.closest('[data-lm-pin-right]');
    if (pinBtn) {
      e.stopPropagation();
      const cid = pinBtn.dataset.lmPinRight;
      ui.showMoreMenu = false;
      data.settings.rightChannelId = cid;
      data.settings.rightOpen = true;
      saveData();
      notify(`Чат закреплён справа: ${getChannel(cid).shortLabel}`, 'success');
      rerender(`ch:${cid}`);
      return;
    }

    // 6. Channel Row / Open Channel
    const chBtn = t.closest('[data-lm-open-channel]');
    if (chBtn) {
      const cid = chBtn.dataset.lmOpenChannel;
      if (e.shiftKey) {
        data.settings.rightChannelId = cid;
        data.settings.rightOpen = true;
        notify(`Закреплён справа: ${getChannel(cid).shortLabel}`, 'info');
        saveData();
        rerender(`ch:${cid}`);
      } else {
        data.settings.activeView = 'workspace';
        data.settings.centerMode = 'channel';
        data.settings.activeChannelId = cid;
        const ch = getChannel(cid);
        if (ch) ch.unread = 0;
        ui.highlightMsgId = null;
        ui.showMoreMenu = false;
        saveData();
        rerender(`ch:${cid}`);
      }
      return;
    }

    // 8. Right Dock Tab switcher
    const rTab = t.closest('[data-lm-right-tab]');
    if (rTab) {
      data.settings.rightChannelId = rTab.dataset.lmRightTab;
      saveData();
      rerender(`ch:${data.settings.rightChannelId}`);
      return;
    }

    // 9. Select Call from Queue (opens isolated complaint dialog)
    const callCard = t.closest('[data-lm-select-call]');
    if (callCard) {
      const c = getCall(callCard.dataset.lmSelectCall);
      if (c) {
        data.settings.activeView = 'workspace';
        data.settings.centerMode = 'call';
        data.settings.selectedCallId = c.id;
        c.unread = 0;
        ui.highlightMsgId = null;
        ui.targetPlayer = c.target;
        ui.sanctionMode = null;
        saveData();
        rerender(`call:${c.id}`);
      }
      return;
    }

    // 10. Call filters
    const stBtn = t.closest('[data-lm-call-status]');
    if (stBtn) {
      data.settings.callStatusFilter = stBtn.dataset.lmCallStatus;
      saveData();
      rerender();
      return;
    }
    const platBtn = t.closest('[data-lm-call-plat]');
    if (platBtn) {
      data.settings.callPlatformFilter = platBtn.dataset.lmCallPlat;
      saveData();
      rerender();
      return;
    }

    // 11. Call Status Update
    const callSet = t.closest('[data-lm-call-set]');
    if (callSet) {
      const c = getCall(callSet.dataset.lmCid);
      if (c) {
        c.status = callSet.dataset.lmCallSet;
        pushBridgeLog('sys', `Call ${c.id} status → ${c.status} (by ${getModeratorName()})`);
        saveData();
        refreshHostBadges();
        notify(c.status === 'resolved' ? 'Вызов отмечен как решённый' : 'Вызов взят в работу', 'success');
        rerender();
      }
      return;
    }

    // 12. Channel controls: slowmode & lock
    const slowBtn = t.closest('[data-lm-toggle-slow]');
    if (slowBtn) {
      const ch = getChannel(slowBtn.dataset.lmToggleSlow);
      ch.slowmode = ch.slowmode > 0 ? 0 : 10;
      pushBridgeLog(ch.platform === 'game' ? 'rcon' : ch.platform === 'discord' ? 'dc' : 'tg', `CHANNEL ${ch.shortLabel} slowmode=${ch.slowmode}s`);
      saveData();
      notify(ch.slowmode > 0 ? `Slowmode включён: ${ch.slowmode}с` : 'Slowmode выключен', 'info');
      rerender();
      return;
    }
    const lockBtn = t.closest('[data-lm-toggle-lock]');
    if (lockBtn) {
      const ch = getChannel(lockBtn.dataset.lmToggleLock);
      ch.locked = !ch.locked;
      pushBridgeLog(ch.platform === 'game' ? 'rcon' : ch.platform === 'discord' ? 'dc' : 'tg', `CHANNEL ${ch.shortLabel} locked=${ch.locked}`);
      saveData();
      notify(ch.locked ? `Чат ${ch.shortLabel} заблокирован` : `Чат ${ch.shortLabel} открыт`, 'warning');
      rerender();
      return;
    }

    // 13. Inline Message Actions
    const actBtn = t.closest('[data-lm-msg-action]');
    if (actBtn) {
      const action = actBtn.dataset.lmMsgAction;
      const author = actBtn.dataset.lmAuthor || '';
      const cid = actBtn.dataset.lmCh || data.settings.activeChannelId;
      const callId = actBtn.dataset.lmCallId || '';
      const call = callId ? getCall(callId) : null;

      if (action === 'delete') {
        const delId = actBtn.dataset.lmDelId;
        if (call) {
          const m = (call.messages || []).find((x) => x.id === delId);
          if (m) {
            m.deleted = true;
            const srcCh = getChannel(call.channelId);
            if (m.sourceMsgId && srcCh) {
              const srcMsg = srcCh.messages.find((x) => x.id === m.sourceMsgId);
              if (srcMsg) srcMsg.deleted = true;
            }
            pushBridgeLog(srcCh.platform === 'game' ? 'rcon' : srcCh.platform === 'discord' ? 'dc' : 'tg', `DELETE msg=${m.id} in call=${call.id}`);
            addModLogEntry(`[DELETE] Удалено сообщение от ${m.author} в диалоге ${call.command} (${call.caller}). Модератор: ${getModeratorName()}.`);
            saveData();
            notify('Сообщение удалено в диалоге и через мост', 'info');
            rerender();
          }
          return;
        }
        const ch = getChannel(cid);
        const m = ch.messages.find((x) => x.id === delId);
        if (m) {
          m.deleted = true;
          pushBridgeLog(ch.platform === 'game' ? 'rcon' : ch.platform === 'discord' ? 'dc' : 'tg', `DELETE msg=${m.id} in ${ch.shortLabel}`);
          addModLogEntry(`[DELETE] Удалено сообщение от ${m.author} в ${ch.name}. Модератор: ${getModeratorName()}.`);
          saveData();
          notify('Сообщение удалено через мост', 'info');
          rerender();
        }
        return;
      }

      if (call) {
        data.settings.centerMode = 'call';
        data.settings.selectedCallId = call.id;
      } else {
        data.settings.centerMode = 'channel';
        data.settings.activeChannelId = cid;
      }
      ui.targetPlayer = author;
      if (action === 'reply') {
        const key = call ? `call:${call.id}` : `ch:${cid}`;
        setCenterDraft(`${author}, `, key);
        rerender();
        const inp = mountContainer && mountContainer.querySelector('#lm-center-input');
        if (inp) inp.focus();
      } else {
        ui.sanctionMode = action;
        rerender();
        const rInp = mountContainer && mountContainer.querySelector('#lm-sanction-reason');
        if (rInp) rInp.focus();
      }
      return;
    }

    // 14. Sanction Drawer Controls
    const openSanction = t.closest('[data-lm-open-sanction]');
    if (openSanction) {
      const m = openSanction.dataset.lmOpenSanction;
      ui.sanctionMode = ui.sanctionMode === m ? null : m;
      rerender();
      const drawer = mountContainer && mountContainer.querySelector('.lm-sanction-drawer');
      if (drawer && drawer.scrollIntoView) drawer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    if (t.closest('[data-lm-sanction-cancel]')) {
      ui.sanctionMode = null;
      rerender();
      return;
    }
    const durBtn = t.closest('[data-lm-dur]');
    if (durBtn) {
      ui.sanctionDuration = durBtn.dataset.lmDur;
      rerender();
      return;
    }
    if (t.closest('[data-lm-sanction-exec]')) {
      const target = getActiveCenterTarget();
      dispatchRemoteSanction({
        type: ui.sanctionMode,
        target: ui.targetPlayer,
        duration: ui.sanctionDuration,
        reason: ui.sanctionReason,
        channelId: target.mode === 'call' ? target.sourceCh.id : target.channel.id,
        callId: target.mode === 'call' ? target.call.id : null,
        crossSync: data.settings.crossSync
      });
      return;
    }

    // 15. Templates
    if (t.closest('[data-lm-toggle-templates]')) {
      ui.showTemplates = !ui.showTemplates;
      rerender();
      return;
    }
    const tplBtn = t.closest('[data-lm-tpl-idx]');
    if (tplBtn) {
      const tpl = QUICK_TEMPLATES[Number(tplBtn.dataset.lmTplIdx)];
      if (tpl) {
        setCenterDraft(tpl.text);
        ui.showTemplates = false;
        rerender();
        const inp = mountContainer && mountContainer.querySelector('#lm-center-input');
        if (inp) inp.focus();
      }
      return;
    }

    // 16. Punishments Subview
    const punFilter = t.closest('[data-lm-pun-filter]');
    if (punFilter) {
      ui.punishFilter = punFilter.dataset.lmPunFilter;
      rerender();
      return;
    }
    const liftBtn = t.closest('[data-lm-lift-pun]');
    if (liftBtn) {
      const p = data.punishments.find((x) => x.id === liftBtn.dataset.lmLiftPun);
      if (p) {
        p.active = false;
        const ch = data.channels.find((c) => c.platform === p.platform) || data.channels[0];
        const cmd = buildPlatformCommand(p.type === 'ban' ? 'unban' : 'unmute', p.target, '', 'Снято модератором', p.platform);
        pushBridgeLog(p.platform === 'game' ? 'rcon' : p.platform === 'discord' ? 'dc' : 'tg', `DISPATCH → ${cmd}`);
        addModLogEntry(`[СНЯТО] ${p.type.toUpperCase()} с ${p.target} снят модератором ${getModeratorName()}.`);
        saveData();
        notify(`Отправлено: ${cmd}`, 'success');
        rerender();
      }
      return;
    }

    // 17. Console clear
    if (t.closest('[data-lm-clear-logs]')) {
      data.bridgeLogs = [{ ts: nowFull(), src: 'sys', text: 'Лог консоли очищен' }];
      saveData();
      rerender();
    }
  }

  function onInput(e) {
    const t = e.target;
    if (t.id === 'lm-msg-search') {
      ui.searchQuery = t.value;
      const pos = t.selectionStart;
      rerender();
      const el = mountContainer && mountContainer.querySelector('#lm-msg-search');
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      return;
    }
    if (t.id === 'lm-pun-search') {
      ui.punishSearch = t.value;
      const pos = t.selectionStart;
      rerender();
      const el = mountContainer && mountContainer.querySelector('#lm-pun-search');
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      return;
    }
    if (t.id === 'lm-center-input') setCenterDraft(t.value);
    if (t.id === 'lm-right-input') ui.draftRight = t.value;
    if (t.id === 'lm-console-input') ui.draftConsole = t.value;
    if (t.id === 'lm-sanction-target') {
      ui.targetPlayer = t.value;
      const target = getActiveCenterTarget();
      const ch = target.mode === 'call' ? target.sourceCh : target.channel;
      const pv = mountContainer && mountContainer.querySelector('.lm-cmd-preview');
      if (pv) pv.textContent = buildPlatformCommand(ui.sanctionMode, ui.targetPlayer, ui.sanctionDuration, ui.sanctionReason, ch.platform);
    }
    if (t.id === 'lm-sanction-reason') {
      ui.sanctionReason = t.value;
      const target = getActiveCenterTarget();
      const ch = target.mode === 'call' ? target.sourceCh : target.channel;
      const pv = mountContainer && mountContainer.querySelector('.lm-cmd-preview');
      if (pv) pv.textContent = buildPlatformCommand(ui.sanctionMode, ui.targetPlayer, ui.sanctionDuration, ui.sanctionReason, ch.platform);
    }
  }

  function onChange(e) {
    const t = e.target;
    if (t.id === 'lm-plat-select') {
      data.settings.callPlatformFilter = t.value;
      saveData();
      rerender();
    } else if (t.id === 'lm-sig-toggle') {
      data.settings.includeSignature = t.checked;
      saveData();
    } else if (t.id === 'lm-cross-sync-cb') {
      data.settings.crossSync = t.checked;
      saveData();
    }
  }

  function onSubmit(e) {
    const form = e.target;
    if (form.id === 'lm-center-form') {
      e.preventDefault();
      const target = getActiveCenterTarget();
      const key = getCenterDraftKey();
      const txt = getCenterDraft(key);
      setCenterDraft('', key);
      handleComposerSubmit(target, txt);
    } else if (form.id === 'lm-right-form') {
      e.preventDefault();
      const txt = ui.draftRight;
      ui.draftRight = '';
      handleComposerSubmit({ mode: 'channel', channelId: data.settings.rightChannelId }, txt);
    } else if (form.id === 'lm-console-form') {
      e.preventDefault();
      const txt = ui.draftConsole.trim();
      if (!txt) return;
      ui.draftConsole = '';
      if (/^\/(ban|mute|kick|warn|unban|unmute|tp)\s+/i.test(txt)) {
        handleComposerSubmit({ mode: 'channel', channelId: 'game-global' }, txt);
      } else {
        pushBridgeLog('rcon', `EXEC → ${txt}`);
        pushBridgeLog('rcon', `RESP ← OK (${txt})`);
        saveData();
        notify(`Команда выполнена: ${txt}`, 'success');
        rerender();
      }
    }
  }

  function onKeydown(e) {
    if (e.key === 'Escape') {
      if (ui.showMoreMenu || ui.sanctionMode || ui.showTemplates) {
        ui.showMoreMenu = false;
        ui.sanctionMode = null;
        ui.showTemplates = false;
        rerender();
        return;
      }
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.matches && e.target.matches('[data-lm-select-call]')) {
      e.preventDefault();
      e.target.click();
      return;
    }
    if (e.target && e.target.id === 'lm-center-input' && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const target = getActiveCenterTarget();
      const key = getCenterDraftKey();
      const txt = getCenterDraft(key);
      setCenterDraft('', key);
      handleComposerSubmit(target, txt);
    }
  }

  function destroy() {
    if (mountContainer) {
      mountContainer.removeEventListener('click', onClick);
      mountContainer.removeEventListener('input', onInput);
      mountContainer.removeEventListener('change', onChange);
      mountContainer.removeEventListener('submit', onSubmit);
      mountContainer.removeEventListener('keydown', onKeydown);
      mountContainer = null;
    }
  }

  function render(container, ctx) {
    if (!container) return;
    if (mountContainer && mountContainer !== container) destroy();
    hostCtx = ctx || null;
    if (mountContainer !== container) {
      mountContainer = container;
      mountContainer.addEventListener('click', onClick);
      mountContainer.addEventListener('input', onInput);
      mountContainer.addEventListener('change', onChange);
      mountContainer.addEventListener('submit', onSubmit);
      mountContainer.addEventListener('keydown', onKeydown);
    }
    rerender();
  }

  window.LaconioModeration = {
    render,
    destroy,
    getPendingCount,
    getSummary
  };
})();
