/* ==========================================================================
   Hub Laconio — Moderation Center (moderation-hub · v0.30.0)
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
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'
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
            },
            {
              id: 'm-tb-3',
              author: 'Максим Громов',
              authorHandle: 'Модератор',
              avatarColor: '#5f55ee',
              time: '06:15',
              text: 'Да, авто-фермы разрешены, если не нарушают лимит 16 поршней на чанк.',
              linkLabel: 'Бот · @LaconioModBot · Ответ #S-908',
              linkUrl: 'https://t.me/LaconioModBot?start=sess_908',
              isModReply: true,
              viaModerator: 'Максим Громов',
              viaSystem: '@LaconioModBot'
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
          text: 'DarkGriefer99 разлил лаву рядом с приватом на X:-412 Y:68 Z:1290',
          linkLabel: 'Игра · /tp DarkGriefer99',
          linkUrl: '/tp DarkGriefer99',
          linkAction: 'rcon-tp',
          avatarColor: '#ec4899'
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
          text: 'Обман при обмене элитры на ключи в игре. Есть скриншоты в боте.',
          linkLabel: 'Бот · @LaconioModBot?start=sess_914',
          linkUrl: 'https://t.me/LaconioModBot?start=sess_914',
          avatarColor: '#7c3aed'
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
          text: 'Фишинговая ссылка на бесплатный нитро и оскорбления в войс-канале.',
          linkLabel: 'Discord · #жалобы / 129844102',
          linkUrl: 'https://discord.com/channels/1094827164/1094827501/129844102',
          avatarColor: '#f97316'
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
          text: 'Реклама стороннего Minecraft-сервера в основном Telegram-чате.',
          linkLabel: 'Telegram · t.me/laconio_chat/48219',
          linkUrl: 'https://t.me/laconio_chat/48219',
          avatarColor: '#229ed9'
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
          text: 'Подозрение на KillAura на PvP-арене #2.',
          linkLabel: 'Игра · /tp ShadowBlade77',
          linkUrl: '/tp ShadowBlade77',
          linkAction: 'rcon-tp',
          avatarColor: '#f59e0b'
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
          text: 'Вопрос по лимитам авто-ферм в клан-зоне.',
          linkLabel: 'Бот · @LaconioModBot?start=sess_908',
          linkUrl: 'https://t.me/LaconioModBot?start=sess_908',
          avatarColor: '#0ea5e9'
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
        activeChannelId: 'tg-bot',
        rightChannelId: 'game-global',
        rightOpen: true,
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
    searchQuery: '',
    targetPlayer: 'ScamTrader88',
    sanctionMode: null, // null | 'ban' | 'mute' | 'kick' | 'warn'
    sanctionDuration: '1h',
    sanctionReason: '',
    showTemplates: false,
    punishFilter: 'all',
    draftCenter: '',
    draftRight: '',
    draftConsole: '',
    highlightMsgId: 'm-tb-1',
    simIndex: 0
  };

  function loadData() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.channels) && Array.isArray(parsed.calls)) {
          const seed = createSeedState();
          return Object.assign({}, seed, parsed, {
            settings: Object.assign({}, seed.settings, parsed.settings || {})
          });
        }
      }
    } catch (_) {}
    return createSeedState();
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

  function dispatchRemoteSanction({ type, target, duration, reason, channelId, crossSync }) {
    const cleanTarget = String(target || '').trim();
    if (!cleanTarget) {
      notify('Укажите ник или @username цели', 'warning');
      return;
    }
    const ch = getChannel(channelId || data.settings.activeChannelId);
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
    const logLine = `[${typeLabels[type] || type.toUpperCase()}${durNote}] Цель: ${cleanTarget} · Причина: ${rsn} · Модератор: ${modName}${syncNote}`;

    ch.messages.push({
      id: `m-act-${Date.now()}`,
      author: 'LaconioGuard',
      authorHandle: ch.bridgeName,
      avatarColor: '#5f55ee',
      time: nowTime(),
      text: `${logLine}\nКоманда: ${cmd}`,
      linkLabel: `${PLAT_LABELS[ch.platform]} · ${ch.bridgeTarget}`,
      linkUrl: ch.externalUrl || cmd,
      linkAction: ch.platform === 'game' ? 'rcon-tp' : undefined,
      isSystem: true
    });

    addModLogEntry(logLine);
    pushBridgeLog(srcKey, `OK ← ${typeLabels[type]} ${cleanTarget}`);

    ui.sanctionMode = null;
    ui.sanctionReason = '';
    saveData();
    refreshHostBadges();
    notify(`Отправлено в ${ch.bridgeName}: ${cmd}`, 'success');
    rerender(ch.id);
  }

  function handleComposerSubmit(channelId, rawText) {
    const text = String(rawText || '').trim();
    if (!text) return;
    const ch = getChannel(channelId);
    const modName = getModeratorName();

    // Parse slash moderation commands directly from composer!
    if (/^\/(ban|mute|kick|warn|unban|unmute|tp)\s+/i.test(text)) {
      const parts = text.slice(1).trim().split(/\s+/);
      const cmdName = parts[0].toLowerCase();
      const target = parts[1];
      if (cmdName === 'tp') {
        pushBridgeLog('rcon', `DISPATCH → /tp ${modName} ${target}`);
        notify(`RCON: телепорт к ${target}`, 'success');
        saveData();
        rerender();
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
        crossSync: data.settings.crossSync
      });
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

    // Move active new call in this channel to in_progress on reply
    const selCall = getCall(data.settings.selectedCallId);
    if (selCall && selCall.channelId === ch.id && selCall.status === 'new') {
      selCall.status = 'in_progress';
    }

    saveData();
    refreshHostBadges();
    notify(`Ответ отправлен через ${viaLabel}`, 'success');
    rerender(ch.id);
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
    if (data.settings.activeChannelId !== ch.id) {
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
      text: pick.text,
      linkLabel: pick.linkLabel,
      linkUrl: pick.linkUrl,
      linkAction: pick.linkAction,
      avatarColor: pick.avatarColor
    });

    pushBridgeLog(pick.platform === 'game' ? 'rcon' : pick.platform === 'discord' ? 'dc' : 'tg', `NEW CALL [${pick.command}] from ${pick.caller} → ${pick.target}`);
    saveData();
    refreshHostBadges();
    notify(`Новый вызов: ${pick.command} от ${pick.caller}`, 'info');
    rerender();
  }

  function renderTopLinkBar(item, platform) {
    const label = item.linkLabel || 'Открыть источник';
    const url = item.linkUrl || '';
    const action = item.linkAction || (platform === 'game' ? 'rcon-tp' : 'open-url');
    return `
      <div class="lm-toplink-bar plat-${esc(platform)}">
        <button type="button" class="lm-toplink-btn" data-lm-extlink="${esc(url)}" data-lm-link-action="${esc(action)}" data-lm-link-label="${esc(label)}" title="${esc(action === 'rcon-tp' ? 'Отправить телепорт в RCON: ' + url : 'Перейти по прямой ссылке: ' + url)}">
          ${ico(action === 'rcon-tp' ? 'zap' : 'ext', 11)}
          <span>${esc(label)}</span>
        </button>
        <button type="button" class="lm-toplink-copy" data-lm-copy="${esc(url)}" title="Скопировать ссылку / команду">
          ${ico('copy', 10)}
        </button>
      </div>
    `;
  }

  function renderCallsColumn() {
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
            const isActive = c.id === data.settings.selectedCallId;
            const stLabel = c.status === 'new' ? 'Новый' : c.status === 'in_progress' ? 'В работе' : 'Решён';
            const stCls = c.status === 'new' ? 'is-new' : c.status === 'in_progress' ? 'is-in-progress' : 'is-resolved';
            return `
              <article class="lm-call-card ${isActive ? 'active' : ''} is-${esc(c.priority)} ${c.status === 'resolved' ? 'is-resolved' : ''}" data-lm-select-call="${esc(c.id)}">
                ${renderTopLinkBar(c, c.platform)}
                <div class="lm-call-meta">
                  <span class="lm-call-user">
                    <span class="lm-avatar-mini" style="background:${esc(c.avatarColor || '#5f55ee')}">${esc(initials(c.caller))}</span>
                    <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.caller)}</span>
                  </span>
                  <span class="lm-call-time">${esc(c.time)}</span>
                </div>
                <div class="lm-call-snippet">${esc(c.text)}</div>
                <div class="lm-call-foot">
                  <span style="display:inline-flex;gap:4px;align-items:center;flex-wrap:wrap">
                    <span class="lm-badge is-cmd">${esc(c.command)}</span>
                    <span class="lm-badge plat-${esc(c.platform)}">${esc(PLAT_LABELS[c.platform])}</span>
                  </span>
                  <span class="lm-badge ${stCls}">${esc(stLabel)}</span>
                </div>
              </article>
            `;
          })
          .join('')
      : `<div class="lm-empty-state">${ico('check', 22)}<span>Вызовов по выбранным фильтрам нет</span></div>`;

    const openCnt = data.calls.filter((c) => c.status !== 'resolved').length;

    return `
      <aside class="lm-calls-col" aria-label="Очередь вызовов модераторов">
        <div class="lm-col-header">
          <span class="lm-col-title">${ico('alert', 13)} Вызовы и жалобы</span>
          <span class="lm-badge is-new">${openCnt} акт.</span>
        </div>
        <div class="lm-filter-stack">
          <div class="lm-chip-row">
            <button type="button" class="lm-chip ${statusFilter === 'open' ? 'active' : ''}" data-lm-call-status="open">Активные</button>
            <button type="button" class="lm-chip ${statusFilter === 'all' ? 'active' : ''}" data-lm-call-status="all">Все</button>
            <button type="button" class="lm-chip ${statusFilter === 'resolved' ? 'active' : ''}" data-lm-call-status="resolved">Решённые</button>
          </div>
          <div class="lm-chip-row">
            <button type="button" class="lm-chip ${platFilter === 'all' ? 'active' : ''}" data-lm-call-plat="all">Все</button>
            <button type="button" class="lm-chip ${platFilter === 'game' ? 'active' : ''}" data-lm-call-plat="game">Игра</button>
            <button type="button" class="lm-chip ${platFilter === 'telegram' ? 'active' : ''}" data-lm-call-plat="telegram">TG</button>
            <button type="button" class="lm-chip ${platFilter === 'tg-bot' ? 'active' : ''}" data-lm-call-plat="tg-bot">Бот</button>
            <button type="button" class="lm-chip ${platFilter === 'discord' ? 'active' : ''}" data-lm-call-plat="discord">Discord</button>
          </div>
        </div>
        <div class="lm-calls-list lm-scroll">${cardsHtml}</div>
      </aside>
    `;
  }

  function renderSanctionDrawer(ch) {
    if (!ui.sanctionMode) return '';
    const titles = {
      ban: 'Дистанционный БАН',
      mute: 'Дистанционный МУТ',
      kick: 'Дистанционный КИК',
      warn: 'Выдать ПРЕДУПРЕЖДЕНИЕ'
    };
    const showDur = ui.sanctionMode === 'ban' || ui.sanctionMode === 'mute';
    const preview = buildPlatformCommand(ui.sanctionMode, ui.targetPlayer, ui.sanctionDuration, ui.sanctionReason, ch.platform);

    return `
      <div class="lm-sanction-drawer is-${esc(ui.sanctionMode)}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <strong style="font-size:12px">${esc(titles[ui.sanctionMode])} · ${esc(ch.bridgeName)}</strong>
          <button type="button" class="lm-btn is-xs" data-lm-sanction-cancel="1">Отмена</button>
        </div>
        <div class="lm-sanction-grid">
          <label class="lm-field-label">
            <span>Цель (ник / @username)</span>
            <input type="text" class="lm-input" id="lm-sanction-target" value="${esc(ui.targetPlayer)}" placeholder="Ник или @user" />
          </label>
          <label class="lm-field-label">
            <span>Причина</span>
            <input type="text" class="lm-input" id="lm-sanction-reason" value="${esc(ui.sanctionReason)}" placeholder="Например: спам, гриферство, скам..." />
          </label>
        </div>
        ${
          showDur
            ? `<div class="lm-chip-row">
                <span style="font-size:11px;color:var(--text-muted);margin-right:2px">Срок:</span>
                ${DURATION_PRESETS.map((d) => `<button type="button" class="lm-chip ${ui.sanctionDuration === d.id ? 'active' : ''}" data-lm-dur="${esc(d.id)}">${esc(d.label)}</button>`).join('')}
              </div>`
            : ''
        }
        <div class="lm-cmd-preview">${esc(preview)}</div>
        <div class="lm-sanction-meta-row">
          <label class="lm-checkbox-label">
            <input type="checkbox" id="lm-cross-sync-cb" ${data.settings.crossSync ? 'checked' : ''} />
            <span>Синхронизировать во все мосты (Игра + Telegram + Discord)</span>
          </label>
          <button type="button" class="lm-btn ${ui.sanctionMode === 'ban' ? 'is-danger' : 'is-warn'}" data-lm-sanction-exec="1">
            ${ico('zap', 12)} Отправить команду
          </button>
        </div>
      </div>
    `;
  }

  function renderCenterChat() {
    const ch = getChannel(data.settings.activeChannelId);
    const activeCall = getCall(data.settings.selectedCallId);
    const showBanner = activeCall && activeCall.channelId === ch.id;
    const modName = getModeratorName();
    const q = ui.searchQuery.trim().toLowerCase();

    const msgs = q
      ? ch.messages.filter((m) => `${m.author} ${m.text} ${m.authorHandle || ''}`.toLowerCase().includes(q))
      : ch.messages;

    const viaPreview =
      ch.platform === 'game'
        ? `[Модератор ${modName} · RCON]`
        : ch.platform === 'discord'
        ? `[Модератор ${modName} · Discord Bot]`
        : `[Модератор ${modName} · @LaconioModBot]`;

    const msgsHtml = msgs.length
      ? msgs
          .map((m) => {
            const hl = ui.highlightMsgId && ui.highlightMsgId === m.id;
            return `
              <article class="lm-msg-card ${m.isCall ? 'is-call' : ''} ${hl ? 'is-highlighted' : ''} ${m.isModReply ? 'is-mod-reply' : ''} ${m.isSystem ? 'is-system' : ''} ${m.deleted ? 'is-deleted' : ''}" data-lm-msg-id="${esc(m.id)}">
                ${renderTopLinkBar(m, ch.platform)}
                <div class="lm-msg-head">
                  <div class="lm-msg-author-row">
                    <span class="lm-avatar-mini" style="background:${esc(m.avatarColor || '#5f55ee')}">${esc(initials(m.author))}</span>
                    <span class="lm-msg-author">${esc(m.author)}</span>
                    ${m.authorHandle ? `<span class="lm-msg-handle">${esc(m.authorHandle)}</span>` : ''}
                    ${m.callCommand ? `<span class="lm-badge is-cmd">${esc(m.callCommand)}</span>` : ''}
                  </div>
                  <span class="lm-msg-time">${esc(m.time)}</span>
                </div>
                <div class="lm-msg-text">${esc(m.deleted ? 'Сообщение удалено модератором' : m.text)}</div>
                ${
                  m.viaSystem
                    ? `<span class="lm-msg-attribution">${ico('shield', 10)} Ответ от ${esc(m.viaModerator || modName)} · через ${esc(m.viaSystem)}</span>`
                    : ''
                }
                ${
                  !m.isSystem && !m.deleted
                    ? `<div class="lm-msg-actions">
                        <button type="button" class="lm-btn is-xs" data-lm-msg-action="reply" data-lm-author="${esc(m.author)}" data-lm-ch="${esc(ch.id)}">${ico('reply', 11)} Ответить</button>
                        <button type="button" class="lm-btn is-xs is-warn" data-lm-msg-action="mute" data-lm-author="${esc(m.author)}" data-lm-ch="${esc(ch.id)}">${ico('mute', 11)} Мут</button>
                        <button type="button" class="lm-btn is-xs is-danger" data-lm-msg-action="ban" data-lm-author="${esc(m.author)}" data-lm-ch="${esc(ch.id)}">${ico('ban', 11)} Бан</button>
                        <button type="button" class="lm-btn is-xs" data-lm-msg-action="kick" data-lm-author="${esc(m.author)}" data-lm-ch="${esc(ch.id)}">${ico('kick', 11)} Кик</button>
                        <button type="button" class="lm-btn is-xs" data-lm-msg-action="warn" data-lm-author="${esc(m.author)}" data-lm-ch="${esc(ch.id)}">${ico('alert', 11)} Варн</button>
                        <button type="button" class="lm-btn is-xs" data-lm-msg-action="delete" data-lm-del-id="${esc(m.id)}" data-lm-ch="${esc(ch.id)}">${ico('trash', 11)} Удалить</button>
                      </div>`
                    : ''
                }
              </article>
            `;
          })
          .join('')
      : `<div class="lm-empty-state">${ico('hash', 22)}<span>В этом канале пока нет сообщений</span></div>`;

    return `
      <section class="lm-chat-col" aria-label="Активный чат и управление">
        <header class="lm-chat-head">
          <div class="lm-chat-head-left">
            <span class="lm-chan-ico-badge plat-${esc(ch.platform)}">${ico(ch.icon, 15)}</span>
            <div class="lm-chat-title-wrap">
              <div class="lm-chat-title">
                <span>${esc(ch.name)}</span>
                ${ch.locked ? `<span class="lm-badge is-new">${ico('lock', 9)} Закрыт</span>` : ''}
                ${ch.slowmode > 0 ? `<span class="lm-badge is-cmd">${ico('clock', 9)} ${ch.slowmode}с</span>` : ''}
              </div>
              <div class="lm-chat-endpoint lm-mono">${esc(ch.bridgeName)} · ${esc(ch.bridgeTarget)}</div>
            </div>
          </div>
          <div class="lm-chat-head-actions">
            <input type="search" class="lm-search-input" id="lm-msg-search" value="${esc(ui.searchQuery)}" placeholder="Фильтр в чате..." />
            <button type="button" class="lm-btn is-xs ${ch.slowmode > 0 ? 'active' : ''}" data-lm-toggle-slow="${esc(ch.id)}" title="Медленный режим (Slowmode 10s)">${ico('clock', 11)} Slow</button>
            <button type="button" class="lm-btn is-xs ${ch.locked ? 'is-danger' : ''}" data-lm-toggle-lock="${esc(ch.id)}" title="Заблокировать / открыть чат">${ico(ch.locked ? 'lock' : 'unlock', 11)} ${ch.locked ? 'Открыть' : 'Лок'}</button>
            <button type="button" class="lm-btn is-xs" data-lm-pin-right="${esc(ch.id)}" title="Закрепить этот чат в правой панели">${ico('pin', 11)} Справа</button>
            ${
              ch.externalUrl
                ? `<button type="button" class="lm-btn is-xs is-accent" data-lm-extlink="${esc(ch.externalUrl)}" data-lm-link-action="open-url" data-lm-link-label="${esc(ch.name)}">${ico('ext', 11)} Открыть</button>`
                : ''
            }
          </div>
        </header>

        ${
          showBanner
            ? `<div class="lm-active-call-banner">
                <div class="lm-banner-info">
                  <div class="lm-banner-head">
                    <span class="lm-badge is-cmd">${esc(activeCall.command)}</span>
                    <strong>${esc(activeCall.caller)}</strong>
                    <span style="color:var(--text-muted)">→ цель:</span>
                    <strong class="lm-mono">${esc(activeCall.target)}</strong>
                  </div>
                  <div class="lm-banner-reason">${esc(activeCall.text)}</div>
                </div>
                <div class="lm-banner-actions">
                  ${
                    activeCall.status === 'new'
                      ? `<button type="button" class="lm-btn is-xs is-primary" data-lm-call-set="in_progress" data-lm-cid="${esc(activeCall.id)}">Взять в работу</button>`
                      : ''
                  }
                  ${
                    activeCall.status !== 'resolved'
                      ? `<button type="button" class="lm-btn is-xs is-game" data-lm-call-set="resolved" data-lm-cid="${esc(activeCall.id)}">${ico('check', 11)} Решено</button>`
                      : `<button type="button" class="lm-btn is-xs" data-lm-call-set="in_progress" data-lm-cid="${esc(activeCall.id)}">Переоткрыть</button>`
                  }
                </div>
              </div>`
            : ''
        }

        <div class="lm-msg-feed lm-scroll" id="lm-center-feed">${msgsHtml}</div>

        <footer class="lm-composer-dock">
          <div class="lm-quick-actions-row">
            <span class="lm-target-pill">Цель: <strong class="lm-mono">${esc(ui.targetPlayer || 'не выбрана')}</strong></span>
            <div class="lm-sanction-btn-group">
              <button type="button" class="lm-btn is-xs is-danger ${ui.sanctionMode === 'ban' ? 'active' : ''}" data-lm-open-sanction="ban">${ico('ban', 11)} Бан</button>
              <button type="button" class="lm-btn is-xs is-warn ${ui.sanctionMode === 'mute' ? 'active' : ''}" data-lm-open-sanction="mute">${ico('mute', 11)} Мут</button>
              <button type="button" class="lm-btn is-xs ${ui.sanctionMode === 'kick' ? 'active' : ''}" data-lm-open-sanction="kick">${ico('kick', 11)} Кик</button>
              <button type="button" class="lm-btn is-xs ${ui.sanctionMode === 'warn' ? 'active' : ''}" data-lm-open-sanction="warn">${ico('alert', 11)} Варн</button>
              <button type="button" class="lm-btn is-xs ${ui.showTemplates ? 'active' : ''}" data-lm-toggle-templates="1">Шаблоны</button>
            </div>
          </div>

          ${
            ui.showTemplates
              ? `<div class="lm-templates-pop">${QUICK_TEMPLATES.map((t, i) => `<button type="button" class="lm-chip" data-lm-tpl-idx="${i}">${esc(t.label)}</button>`).join('')}</div>`
              : ''
          }

          ${renderSanctionDrawer(ch)}

          <div class="lm-attribution-bar">
            <label class="lm-checkbox-label">
              <input type="checkbox" id="lm-sig-toggle" ${data.settings.includeSignature ? 'checked' : ''} />
              <span>Приписка модератора: <strong class="lm-mono">${esc(viaPreview)}</strong></span>
            </label>
            <span class="lm-mono" style="font-size:10.5px">Команды: /ban /mute /kick /warn /tp</span>
          </div>

          <form class="lm-composer-form" id="lm-center-form">
            <textarea class="lm-composer-textarea" id="lm-center-input" rows="2" placeholder="Напишите ответ в ${esc(ch.shortLabel)} или команду (/mute nick 1h причина)...">${esc(ui.draftCenter)}</textarea>
            <button type="submit" class="lm-btn is-primary" style="height:36px;padding:0 14px">${ico('send', 13)} Отправить</button>
          </form>
        </footer>
      </section>
    `;
  }

  function renderRightLiveDock() {
    if (!data.settings.rightOpen) return '';
    const rCh = getChannel(data.settings.rightChannelId);
    const quickIds = ['game-global', 'dc-general', 'tg-main', 'dc-reports'];
    if (!quickIds.includes(rCh.id)) quickIds.unshift(rCh.id);

    const msgsHtml = rCh.messages.slice(-20).map((m) => `
      <div class="lm-right-msg ${m.isModReply ? 'is-mod-reply' : ''} ${m.deleted ? 'is-deleted' : ''}">
        ${renderTopLinkBar(m, rCh.platform)}
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
          <strong style="font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(m.author)}</strong>
          <span class="lm-msg-time">${esc(m.time)}</span>
        </div>
        <div class="lm-msg-text" style="font-size:11.5px">${esc(m.deleted ? 'Удалено модератором' : m.text)}</div>
        ${
          !m.isSystem && !m.deleted
            ? `<div style="display:flex;gap:4px;margin-top:2px">
                <button type="button" class="lm-btn is-xs is-warn" data-lm-msg-action="mute" data-lm-author="${esc(m.author)}" data-lm-ch="${esc(rCh.id)}">Мут</button>
                <button type="button" class="lm-btn is-xs is-danger" data-lm-msg-action="ban" data-lm-author="${esc(m.author)}" data-lm-ch="${esc(rCh.id)}">Бан</button>
                <button type="button" class="lm-btn is-xs" data-lm-open-channel="${esc(rCh.id)}">Открыть</button>
              </div>`
            : ''
        }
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
          <span style="display:inline-flex;align-items:center;gap:5px;font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
            <span class="lm-status-dot"></span> ${esc(rCh.name)}
          </span>
          <button type="button" class="lm-btn is-xs" data-lm-open-channel="${esc(rCh.id)}" title="Открыть в центре">→</button>
        </div>
        <div class="lm-right-feed lm-scroll" id="lm-right-feed">${msgsHtml}</div>
        <form class="lm-right-composer" id="lm-right-form">
          <input type="text" class="lm-input" id="lm-right-input" value="${esc(ui.draftRight)}" placeholder="Ответ / /mute в ${esc(rCh.shortLabel)}..." />
          <button type="submit" class="lm-btn is-primary is-icon" title="Отправить">${ico('send', 12)}</button>
        </form>
      </aside>
    `;
  }

  function renderChannelRail() {
    const gameChans = data.channels.filter((c) => c.platform === 'game');
    const tgChans = data.channels.filter((c) => c.platform === 'telegram' || c.platform === 'tg-bot');
    const dcChans = data.channels.filter((c) => c.platform === 'discord');

    const renderBtn = (c) => {
      const active = c.id === data.settings.activeChannelId && data.settings.activeView === 'workspace';
      const pinned = data.settings.rightOpen && c.id === data.settings.rightChannelId;
      const railShort =
        c.id === 'tg-main' ? 'TG' :
        c.id === 'tg-trade' ? 'Торг' :
        c.id === 'tg-bot' ? 'Бот' :
        c.id === 'game-helpop' ? 'Help' :
        c.shortLabel;
      return `
        <button type="button" class="lm-rail-ico-btn plat-${esc(c.platform)} ${active ? 'active' : ''} ${pinned ? 'is-pinned' : ''}" data-lm-open-channel="${esc(c.id)}" title="${esc(c.name)} (${esc(c.bridgeName)}) · Shift+клик — закрепить справа">
          ${ico(c.icon, 16)}
          <span class="lm-rail-lbl">${esc(railShort)}</span>
          ${c.unread > 0 ? `<span class="lm-rail-badge">${c.unread > 99 ? '99+' : c.unread}</span>` : `<span class="lm-rail-dot"></span>`}
        </button>
      `;
    };

    return `
      <nav class="lm-channel-rail" aria-label="Иконки подключённых чатов">
        <div class="lm-rail-group">
          ${gameChans.map(renderBtn).join('')}
          <div class="lm-rail-sep"></div>
          ${tgChans.map(renderBtn).join('')}
          <div class="lm-rail-sep"></div>
          ${dcChans.map(renderBtn).join('')}
        </div>
        <div class="lm-rail-group">
          <div class="lm-rail-sep"></div>
          <button type="button" class="lm-rail-ico-btn ${data.settings.rightOpen ? 'active' : ''}" data-lm-toggle-right="1" title="Показать / скрыть живой чат справа">
            ${ico('columns', 15)}
            <span class="lm-rail-lbl">Сплит</span>
          </button>
        </div>
      </nav>
    `;
  }

  function renderPunishmentsView() {
    const filter = ui.punishFilter;
    const list = data.punishments.filter((p) => {
      if (filter === 'active') return p.active;
      if (filter === 'ban') return p.type === 'ban';
      if (filter === 'mute') return p.type === 'mute';
      if (filter === 'warn') return p.type === 'warn';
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
          <div class="lm-stat-card"><span class="lm-stat-label">Предупреждений</span><span class="lm-stat-val" style="color:var(--cu-purple-text)">${activeWarns}</span></div>
          <div class="lm-stat-card"><span class="lm-stat-label">Всего записей</span><span class="lm-stat-val">${data.punishments.length}</span></div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <div class="lm-chip-row">
            <button type="button" class="lm-chip ${filter === 'all' ? 'active' : ''}" data-lm-pun-filter="all">Все</button>
            <button type="button" class="lm-chip ${filter === 'active' ? 'active' : ''}" data-lm-pun-filter="active">Только активные</button>
            <button type="button" class="lm-chip ${filter === 'ban' ? 'active' : ''}" data-lm-pun-filter="ban">Баны</button>
            <button type="button" class="lm-chip ${filter === 'mute' ? 'active' : ''}" data-lm-pun-filter="mute">Муты</button>
            <button type="button" class="lm-chip ${filter === 'warn' ? 'active' : ''}" data-lm-pun-filter="warn">Варны</button>
          </div>
          <span style="font-size:11.5px;color:var(--text-muted)">Снятие наказания автоматически отправляет /unban или /unmute в нужный мост</span>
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
                <th>Действие</th>
              </tr>
            </thead>
            <tbody>
              ${list.map((p) => `
                <tr class="${p.active ? '' : 'is-lifted'}">
                  <td><span class="lm-badge ${p.type === 'ban' ? 'is-new' : p.type === 'mute' ? 'is-in-progress' : 'is-cmd'}">${p.type.toUpperCase()}</span></td>
                  <td class="lm-mono"><strong>${esc(p.target)}</strong></td>
                  <td><span class="lm-badge plat-${esc(p.platform)}">${esc(PLAT_LABELS[p.platform])}</span></td>
                  <td>${esc(p.duration)}</td>
                  <td>${esc(p.reason)}</td>
                  <td>${esc(p.moderator)}</td>
                  <td style="color:var(--text-muted);white-space:nowrap">${esc(p.time)}</td>
                  <td>
                    ${
                      p.active && (p.type === 'ban' || p.type === 'mute')
                        ? `<button type="button" class="lm-btn is-xs is-game" data-lm-lift-pun="${esc(p.id)}">${p.type === 'ban' ? 'Разбанить' : 'Размутить'}</button>`
                        : `<span style="font-size:11px;color:var(--text-muted)">${p.active ? 'Активно' : 'Снято'}</span>`
                    }
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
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
            <div class="lm-brand">
              <span class="lm-brand-ico">${ico('shield', 16)}</span>
              <div class="lm-brand-text">
                <span class="lm-brand-title">Центр модерации</span>
                <span class="lm-brand-sub">${esc(getServerName())} · Мост активен</span>
              </div>
            </div>
            <div class="lm-bridge-pills">
              <span class="lm-bridge-pill"><span class="lm-status-dot"></span>Игра RCON</span>
              <span class="lm-bridge-pill"><span class="lm-status-dot"></span>@LaconioModBot</span>
              <span class="lm-bridge-pill"><span class="lm-status-dot"></span>Discord Guard</span>
            </div>
          </div>

          <nav class="lm-topbar-center" role="tablist">
            <button type="button" class="lm-nav-tab ${view === 'workspace' ? 'active' : ''}" data-lm-view="workspace">
              ${ico('columns', 13)} Рабочий стол
              ${pending > 0 ? `<span class="lm-tab-count">${pending}</span>` : ''}
            </button>
            <button type="button" class="lm-nav-tab ${view === 'punishments' ? 'active' : ''}" data-lm-view="punishments">
              ${ico('ban', 13)} Наказания
              <span class="lm-tab-count is-neutral">${activePun}</span>
            </button>
            <button type="button" class="lm-nav-tab ${view === 'console' ? 'active' : ''}" data-lm-view="console">
              ${ico('terminal', 13)} Консоль и Мост
            </button>
          </nav>

          <div class="lm-topbar-right">
            <button type="button" class="lm-btn is-xs" data-lm-simulate="1" title="Сгенерировать входящий вызов для проверки">
              ${ico('plus', 11)} Симулировать вызов
            </button>
            <button type="button" class="lm-btn is-xs ${data.settings.rightOpen ? 'active' : ''}" data-lm-toggle-right="1" title="Сплит-чат справа">
              ${ico('columns', 11)} Чат справа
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
                  ${renderChannelRail()}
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

  function rerender(scrollChannelId) {
    if (!mountContainer) return;
    mountContainer.innerHTML = renderHtml();
    if (scrollChannelId === data.settings.activeChannelId) {
      scrollFeedToBottom('lm-center-feed');
    }
    if (scrollChannelId === data.settings.rightChannelId) {
      scrollFeedToBottom('lm-right-feed');
    }
    if (data.settings.activeView === 'console') {
      scrollFeedToBottom('lm-console-feed');
    }
  }

  function onClick(e) {
    const t = e.target;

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

    // 6. Channel Icon Rail / Open Channel
    const chBtn = t.closest('[data-lm-open-channel]');
    if (chBtn) {
      const cid = chBtn.dataset.lmOpenChannel;
      if (e.shiftKey) {
        data.settings.rightChannelId = cid;
        data.settings.rightOpen = true;
        notify(`Закреплён справа: ${getChannel(cid).shortLabel}`, 'info');
      } else {
        data.settings.activeView = 'workspace';
        data.settings.activeChannelId = cid;
        const ch = getChannel(cid);
        if (ch) ch.unread = 0;
        ui.highlightMsgId = null;
      }
      saveData();
      rerender(cid);
      return;
    }

    // 7. Pin channel to Right Dock
    const pinBtn = t.closest('[data-lm-pin-right]');
    if (pinBtn) {
      const cid = pinBtn.dataset.lmPinRight;
      data.settings.rightChannelId = cid;
      data.settings.rightOpen = true;
      saveData();
      notify(`Чат закреплён справа: ${getChannel(cid).shortLabel}`, 'success');
      rerender();
      return;
    }

    // 8. Right Dock Tab switcher
    const rTab = t.closest('[data-lm-right-tab]');
    if (rTab) {
      data.settings.rightChannelId = rTab.dataset.lmRightTab;
      saveData();
      rerender(data.settings.rightChannelId);
      return;
    }

    // 9. Select Call from Queue
    const callCard = t.closest('[data-lm-select-call]');
    if (callCard) {
      const c = getCall(callCard.dataset.lmSelectCall);
      if (c) {
        data.settings.selectedCallId = c.id;
        data.settings.activeChannelId = c.channelId;
        const ch = getChannel(c.channelId);
        if (ch) ch.unread = 0;
        ui.highlightMsgId = c.messageId;
        ui.targetPlayer = c.target;
        saveData();
        rerender();
        const msgEl = mountContainer && mountContainer.querySelector(`[data-lm-msg-id="${c.messageId}"]`);
        if (msgEl && msgEl.scrollIntoView) msgEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
      if (action === 'delete') {
        const ch = getChannel(cid);
        const m = ch.messages.find((x) => x.id === actBtn.dataset.lmDelId);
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
      data.settings.activeChannelId = cid;
      ui.targetPlayer = author;
      if (action === 'reply') {
        ui.draftCenter = `${author}, `;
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
      dispatchRemoteSanction({
        type: ui.sanctionMode,
        target: ui.targetPlayer,
        duration: ui.sanctionDuration,
        reason: ui.sanctionReason,
        channelId: data.settings.activeChannelId,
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
        ui.draftCenter = tpl.text;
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
    if (t.id === 'lm-center-input') ui.draftCenter = t.value;
    if (t.id === 'lm-right-input') ui.draftRight = t.value;
    if (t.id === 'lm-console-input') ui.draftConsole = t.value;
    if (t.id === 'lm-sanction-target') {
      ui.targetPlayer = t.value;
      const ch = getChannel(data.settings.activeChannelId);
      const pv = mountContainer && mountContainer.querySelector('.lm-cmd-preview');
      if (pv) pv.textContent = buildPlatformCommand(ui.sanctionMode, ui.targetPlayer, ui.sanctionDuration, ui.sanctionReason, ch.platform);
    }
    if (t.id === 'lm-sanction-reason') {
      ui.sanctionReason = t.value;
      const ch = getChannel(data.settings.activeChannelId);
      const pv = mountContainer && mountContainer.querySelector('.lm-cmd-preview');
      if (pv) pv.textContent = buildPlatformCommand(ui.sanctionMode, ui.targetPlayer, ui.sanctionDuration, ui.sanctionReason, ch.platform);
    }
  }

  function onChange(e) {
    const t = e.target;
    if (t.id === 'lm-sig-toggle') {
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
      const txt = ui.draftCenter;
      ui.draftCenter = '';
      handleComposerSubmit(data.settings.activeChannelId, txt);
    } else if (form.id === 'lm-right-form') {
      e.preventDefault();
      const txt = ui.draftRight;
      ui.draftRight = '';
      handleComposerSubmit(data.settings.rightChannelId, txt);
    } else if (form.id === 'lm-console-form') {
      e.preventDefault();
      const txt = ui.draftConsole.trim();
      if (!txt) return;
      ui.draftConsole = '';
      if (/^\/(ban|mute|kick|warn|unban|unmute|tp)\s+/i.test(txt)) {
        handleComposerSubmit('game-global', txt);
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
    if (e.target && e.target.id === 'lm-center-input' && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const txt = ui.draftCenter;
      ui.draftCenter = '';
      handleComposerSubmit(data.settings.activeChannelId, txt);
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
