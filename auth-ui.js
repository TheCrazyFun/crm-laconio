/* ==========================================================================
   Laconio Hub — Authentication UI, Provider Auth Sheets & Profile Controls
   Exposes window.LaconioAuthUI
   ========================================================================== */
(function () {
  'use strict';

  const GATE_ID = 'laconio-auth-gate';
  const CONFIG_MODAL_ID = 'laconio-oauth-config-modal';
  const TOAST_HOST_ID = 'laconio-auth-toast-host';
  const FOOTER_POPOUT_ID = 'laconio-footer-popout';

  const AVATAR_PALETTE = [
    '#ff9900', '#5f55ee', '#3b82f6', '#10b981', '#ec4899', '#f59e0b', '#06b6d4', '#8b5cf6'
  ];

  // Built-in fallback translations for RU / UK / EN if specific auth.* keys are absent in CRM_LOCALE
  const FALLBACK_I18N = {
    ru: {
      'auth.brandSubtitle': 'Единый вход в рабочее пространство и управление аккаунтами',
      'auth.backToCrm': 'Вернуться в Laconio Hub',
      'auth.tabLogin': 'Вход',
      'auth.tabRegister': 'Регистрация',
      'auth.savedHeading': 'Сохранённые аккаунты на устройстве',
      'auth.savedPasswordBadge': 'Сохранён пароль',
      'auth.quickSignIn': 'Войти',
      'auth.forgetAccount': 'Забыть сохранённый вход',
      'auth.identifierLabel': 'Email или @username',
      'auth.identifierPlaceholder': 'name@company.com или @username',
      'auth.passwordLabel': 'Пароль',
      'auth.passwordPlaceholder': 'Введите пароль',
      'auth.passwordAutofilled': 'Подставлен из хранилища',
      'auth.nameLabel': 'Никнейм',
      'auth.namePlaceholder': 'Введите никнейм',
      'auth.emailLabel': 'Электронная почта',
      'auth.emailPlaceholder': 'Введите ваш email',
      'auth.usernameLabel': '@username',
      'auth.usernamePlaceholder': 'Введите юзернейм',
      'auth.confirmPasswordLabel': 'Подтвердите пароль',
      'auth.confirmPasswordPlaceholder': 'Повторите пароль',
      'auth.pwMatchOk': 'Пароли совпадают',
      'auth.pwMismatch': 'Пароли не совпадают',
      'auth.emailValid': 'Email корректен',
      'auth.nicknameValid': 'Никнейм подходит',
      'auth.usernameFree': 'свободен',
      'auth.openGoogleOAuth': 'Войти через сервисы Google',
      'auth.openAppleOAuth': 'Продолжить через Apple ID',
      'auth.openTelegramBot': 'Перейти в Telegram',
      'auth.savePassword': 'Сохранить пароль на будущее (шифрованное хранилище + браузер)',
      'auth.autoLoginCheck': 'Автовход — не выходить из аккаунта',
      'auth.submitLogin': 'Войти в Laconio Hub',
      'auth.submitRegister': 'Создать аккаунт и войти',
      'auth.orContinueWith': 'или продолжить через',
      'auth.configureOAuth': 'Настроить OAuth (Google / Apple / Telegram)',
      'auth.legacyTitle': 'Найден локальный профиль Laconio Hub v0.14',
      'auth.legacyDesc': 'Импортируйте существующий профиль, аватар и настройки в новый аккаунт в 1 клик.',
      'auth.legacyBtn': 'Импортировать',
      'auth.pwWeak': 'Слабый',
      'auth.pwFair': 'Средний',
      'auth.pwGood': 'Хороший',
      'auth.pwStrong': 'Надёжный',
      'auth.pwCheckLen': '8+ символов',
      'auth.pwCheckCase': 'Aa регистр',
      'auth.pwCheckDigit': 'Цифра',
      'auth.pwCheckSymbol': 'Символ',
      'auth.errEmptyCredentials': 'Введите email/@username и пароль.',
      'auth.errEmptyName': 'Укажите отображаемое имя.',
      'auth.errInvalidEmail': 'Введите корректный адрес электронной почты.',
      'auth.errPasswordShort': 'Пароль должен содержать минимум 6 символов.',
      'auth.errPasswordMismatch': 'Пароли не совпадают.',
      'auth.providerPassword': 'Пароль',
      'auth.providerGoogle': 'Google',
      'auth.providerApple': 'Apple',
      'auth.providerTelegram': 'Telegram',
      'auth.sheetGoogleTitle': 'Вход через Google',
      'auth.sheetGoogleSub': 'Войдите через сервисы Google или по Email и паролю',
      'auth.sheetAppleTitle': 'Вход через Apple',
      'auth.sheetAppleSub': 'Войдите через Apple ID или по Email и паролю',
      'auth.sheetTelegramTitle': 'Вход через Telegram',
      'auth.sheetTelegramSub': 'Авторизация через официального Telegram-бота Laconio Hub',
      'auth.sheetLinkedHeading': 'Ранее подключённые аккаунты',
      'auth.sheetAppleHideEmail': 'Скрыть мой e-mail (Apple Private Relay)',
      'auth.sheetTelegramPhone': 'Телефон (необязательно)',
      'auth.sheetContinue': 'Продолжить',
      'auth.sheetConfigureReal': 'Настроить реальный OAuth Client ID',
      'auth.oauthModalTitle': 'Настройка OAuth-провайдеров',
      'auth.oauthModalSub': 'Укажите реальные ключи Google, Apple или Telegram Bot для продакшн-авторизации. Без ключей используется интерактивный локальный вход.',
      'auth.oauthSave': 'Сохранить ключи',
      'auth.oauthCancel': 'Отмена',
      'auth.oauthSavedToast': 'Настройки OAuth сохранены',
      'auth.profAccountsTitle': 'Сменить аккаунт и управление аккаунтами',
      'auth.profAccountsDesc': 'Переключайтесь между профилями на этом устройстве в 1 клик или добавьте новый.',
      'auth.profAddAccount': '+ Добавить аккаунт',
      'auth.profActiveBadge': 'Активен',
      'auth.profSwitchBtn': 'Переключиться',
      'auth.profRemoveTitle': 'Удалить аккаунт с устройства',
      'auth.profSessionTitle': 'Автоматический вход и сессия',
      'auth.profSessionDesc': 'Настройки автовхода, срока действия сессии и OAuth-провайдеров.',
      'auth.profAutoLoginTitle': 'Автоматический вход',
      'auth.profAutoLoginDesc': 'Не выкидывать из аккаунта при перезагрузке и повторном открытии CRM',
      'auth.profSessionModeTitle': 'Хранение сессии',
      'auth.profSessionModeDesc': 'Определяет, сохраняется ли вход после закрытия браузера',
      'auth.profModePersistent': 'Оставаться в системе всегда',
      'auth.profModeSession': 'Выходить при закрытии браузера',
      'auth.profTimeoutTitle': 'Таймаут неактивности',
      'auth.profTimeoutDesc': 'Автоматическая блокировка при отсутствии действий',
      'auth.profTimeoutNever': 'Никогда (не выходить)',
      'auth.profTimeout30': 'Через 30 минут',
      'auth.profTimeout120': 'Через 2 часа',
      'auth.profTimeout1440': 'Через 24 часа',
      'auth.profConfigureOAuth': 'Настроить Google / Apple / Telegram OAuth',
      'auth.profClearVault': 'Очистить сохранённые пароли ({count})',
      'auth.profSignOutTitle': 'Выход из аккаунта',
      'auth.profSignOutDesc': 'Текущая сессия будет завершена, локальные данные аккаунта сохранятся.',
      'auth.profSignOutBtn': 'Выйти из аккаунта',
      'auth.profSignOutAllBtn': 'Выйти из всех аккаунтов',
      'auth.popoutStatusLabel': 'Статус',
      'auth.statusOnline': 'Онлайн',
      'auth.statusDev': 'В разработке',
      'auth.statusDnd': 'Не беспокоить',
      'auth.statusInvisible': 'Невидимый',
      'auth.popoutEditProfile': 'Редактировать профиль',
      'auth.popoutSwitchAccount': 'Сменить аккаунт',
      'auth.popoutManageAccounts': 'Управление аккаунтами',
      'auth.popoutAddAccount': '+ Добавить аккаунт',
      'auth.popoutSignOut': 'Выйти из аккаунта',
      'auth.popoutActiveHint': 'Текущий',
      'auth.popoutNoAccounts': 'На устройстве пока только текущий профиль',
      'auth.toastLoggedIn': 'Вы вошли как {name}',
      'auth.toastRegistered': 'Аккаунт создан: {name}',
      'auth.toastSwitched': 'Переключено на аккаунт {name}',
      'auth.toastPolicySaved': 'Политика сессии обновлена',
      'auth.toastVaultCleared': 'Хранилище сохранённых паролей очищено',
      'auth.toastSignedOut': 'Вы вышли из аккаунта',
      'auth.toastForgotten': 'Сохранённые данные удалены',
      'auth.reasonExpired': 'Сессия истекла из-за неактивности. Войдите снова.',
      'auth.reasonAddAccount': 'Добавьте ещё один аккаунт для быстрого переключения в 1 клик.'
    },
    uk: {
      'auth.brandSubtitle': 'Єдиний вхід у робочий простір та керування акаунтами',
      'auth.backToCrm': 'Повернутися в Laconio Hub',
      'auth.tabLogin': 'Вхід',
      'auth.tabRegister': 'Реєстрація',
      'auth.savedHeading': 'Збережені акаунти на пристрої',
      'auth.savedPasswordBadge': 'Пароль збережено',
      'auth.quickSignIn': 'Увійти',
      'auth.forgetAccount': 'Забути збережений вхід',
      'auth.identifierLabel': 'Email або @username',
      'auth.identifierPlaceholder': 'name@company.com або @username',
      'auth.passwordLabel': 'Пароль',
      'auth.passwordPlaceholder': 'Введіть пароль',
      'auth.passwordAutofilled': 'Підставлено зі сховища',
      'auth.nameLabel': 'Нікнейм',
      'auth.namePlaceholder': 'Введіть нікнейм',
      'auth.emailLabel': 'Електронна пошта',
      'auth.emailPlaceholder': 'Введіть ваш email',
      'auth.usernameLabel': '@username',
      'auth.usernamePlaceholder': 'Введіть юзернейм',
      'auth.confirmPasswordLabel': 'Підтвердіть пароль',
      'auth.confirmPasswordPlaceholder': 'Повторіть пароль',
      'auth.pwMatchOk': 'Паролі збігаються',
      'auth.pwMismatch': 'Паролі не збігаються',
      'auth.emailValid': 'Email коректний',
      'auth.nicknameValid': 'Нікнейм підходить',
      'auth.usernameFree': 'вільний',
      'auth.openGoogleOAuth': 'Увійти через сервіси Google',
      'auth.openAppleOAuth': 'Продовжити через Apple ID',
      'auth.openTelegramBot': 'Перейти в Telegram',
      'auth.savePassword': 'Зберегти пароль на майбутнє (шифроване сховище + браузер)',
      'auth.autoLoginCheck': 'Автовхід — не виходити з акаунта',
      'auth.submitLogin': 'Увійти в Laconio Hub',
      'auth.submitRegister': 'Створити акаунт і увійти',
      'auth.orContinueWith': 'або продовжити через',
      'auth.configureOAuth': 'Налаштувати OAuth (Google / Apple / Telegram)',
      'auth.legacyTitle': 'Знайдено локальний профіль Laconio Hub v0.14',
      'auth.legacyDesc': 'Імпортуйте наявний профіль, аватар і налаштування в новий акаунт в 1 клік.',
      'auth.legacyBtn': 'Імпортувати',
      'auth.pwWeak': 'Слабкий',
      'auth.pwFair': 'Середній',
      'auth.pwGood': 'Добрий',
      'auth.pwStrong': 'Надійний',
      'auth.pwCheckLen': '8+ символів',
      'auth.pwCheckCase': 'Aa регістр',
      'auth.pwCheckDigit': 'Цифра',
      'auth.pwCheckSymbol': 'Символ',
      'auth.errEmptyCredentials': 'Введіть email/@username та пароль.',
      'auth.errEmptyName': "Вкажіть відображуване ім'я.",
      'auth.errInvalidEmail': 'Введіть коректну адресу електронної пошти.',
      'auth.errPasswordShort': 'Пароль має містити щонайменше 6 символів.',
      'auth.errPasswordMismatch': 'Паролі не збігаються.',
      'auth.providerPassword': 'Пароль',
      'auth.providerGoogle': 'Google',
      'auth.providerApple': 'Apple',
      'auth.providerTelegram': 'Telegram',
      'auth.sheetGoogleTitle': 'Вхід через Google',
      'auth.sheetGoogleSub': 'Увійдіть через сервіси Google або за Email та паролем',
      'auth.sheetAppleTitle': 'Вхід через Apple',
      'auth.sheetAppleSub': 'Увійдіть через Apple ID або за Email та паролем',
      'auth.sheetTelegramTitle': 'Вхід через Telegram',
      'auth.sheetTelegramSub': 'Авторизація через Telegram-бота Laconio Hub',
      'auth.sheetLinkedHeading': 'Раніше підключені акаунти',
      'auth.sheetAppleHideEmail': 'Приховати мій e-mail (Apple Private Relay)',
      'auth.sheetTelegramPhone': "Телефон (необов'язково)",
      'auth.sheetContinue': 'Продовжити',
      'auth.sheetConfigureReal': 'Налаштувати реальний OAuth Client ID',
      'auth.oauthModalTitle': 'Налаштування OAuth-провайдерів',
      'auth.oauthModalSub': 'Вкажіть реальні ключі Google, Apple або Telegram Bot для продакшн-авторизації.',
      'auth.oauthSave': 'Зберегти ключі',
      'auth.oauthCancel': 'Скасувати',
      'auth.oauthSavedToast': 'Налаштування OAuth збережено',
      'auth.profAccountsTitle': 'Змінити акаунт і керування акаунтами',
      'auth.profAccountsDesc': 'Перемикайтеся між профілями на цьому пристрої в 1 клік або додайте новий.',
      'auth.profAddAccount': '+ Додати акаунт',
      'auth.profActiveBadge': 'Активний',
      'auth.profSwitchBtn': 'Перемкнутися',
      'auth.profRemoveTitle': 'Видалити акаунт із пристрою',
      'auth.profSessionTitle': 'Автоматичний вхід і сесія',
      'auth.profSessionDesc': 'Налаштування автовходу, тривалості сесії та OAuth-провайдерів.',
      'auth.profAutoLoginTitle': 'Автоматичний вхід',
      'auth.profAutoLoginDesc': 'Не виходити з акаунта при перезавантаженні та повторному відкритті CRM',
      'auth.profSessionModeTitle': 'Зберігання сесії',
      'auth.profSessionModeDesc': 'Визначає, чи зберігається вхід після закриття браузера',
      'auth.profModePersistent': 'Залишатися в системі завжди',
      'auth.profModeSession': 'Виходити при закритті браузера',
      'auth.profTimeoutTitle': 'Таймаут неактивності',
      'auth.profTimeoutDesc': 'Автоматичне блокування за відсутності дій',
      'auth.profTimeoutNever': 'Ніколи (не виходити)',
      'auth.profTimeout30': 'Через 30 хвилин',
      'auth.profTimeout120': 'Через 2 години',
      'auth.profTimeout1440': 'Через 24 години',
      'auth.profConfigureOAuth': 'Налаштувати Google / Apple / Telegram OAuth',
      'auth.profClearVault': 'Очистити збережені паролі ({count})',
      'auth.profSignOutTitle': 'Вихід з акаунта',
      'auth.profSignOutDesc': 'Поточну сесію буде завершено, локальні дані акаунта збережуться.',
      'auth.profSignOutBtn': 'Вийти з акаунта',
      'auth.profSignOutAllBtn': 'Вийти з усіх акаунтів',
      'auth.popoutStatusLabel': 'Статус',
      'auth.statusOnline': 'Онлайн',
      'auth.statusDev': 'У розробці',
      'auth.statusDnd': 'Не турбувати',
      'auth.statusInvisible': 'Невидимий',
      'auth.popoutEditProfile': 'Редагувати профіль',
      'auth.popoutSwitchAccount': 'Змінити акаунт',
      'auth.popoutManageAccounts': 'Керування акаунтами',
      'auth.popoutAddAccount': '+ Додати акаунт',
      'auth.popoutSignOut': 'Вийти з акаунта',
      'auth.popoutActiveHint': 'Поточний',
      'auth.popoutNoAccounts': 'На пристрої поки лише поточний профіль',
      'auth.toastLoggedIn': 'Ви увійшли як {name}',
      'auth.toastRegistered': 'Акаунт створено: {name}',
      'auth.toastSwitched': 'Перемкнуто на акаунт {name}',
      'auth.toastPolicySaved': 'Політику сесії оновлено',
      'auth.toastVaultCleared': 'Сховище збережених паролів очищено',
      'auth.toastSignedOut': 'Ви вийшли з акаунта',
      'auth.toastForgotten': 'Збережені дані видалено',
      'auth.reasonExpired': 'Сесія завершилась через неактивність. Увійдіть знову.',
      'auth.reasonAddAccount': 'Додайте ще один акаунт для швидкого перемикання в 1 клік.'
    },
    en: {
      'auth.brandSubtitle': 'Single sign-in to your workspace & multi-account management',
      'auth.backToCrm': 'Back to Laconio Hub',
      'auth.tabLogin': 'Sign In',
      'auth.tabRegister': 'Create Account',
      'auth.savedHeading': 'Saved accounts on this device',
      'auth.savedPasswordBadge': 'Password saved',
      'auth.quickSignIn': 'Sign in',
      'auth.forgetAccount': 'Forget saved login',
      'auth.identifierLabel': 'Email or @username',
      'auth.identifierPlaceholder': 'name@company.com or @username',
      'auth.passwordLabel': 'Password',
      'auth.passwordPlaceholder': 'Enter your password',
      'auth.passwordAutofilled': 'Filled from vault',
      'auth.nameLabel': 'Nickname',
      'auth.namePlaceholder': 'Enter nickname',
      'auth.emailLabel': 'Email',
      'auth.emailPlaceholder': 'Enter your email',
      'auth.usernameLabel': '@username',
      'auth.usernamePlaceholder': 'Enter username',
      'auth.confirmPasswordLabel': 'Confirm password',
      'auth.confirmPasswordPlaceholder': 'Repeat password',
      'auth.pwMatchOk': 'Passwords match',
      'auth.pwMismatch': 'Passwords do not match',
      'auth.emailValid': 'Valid email',
      'auth.nicknameValid': 'Nickname looks good',
      'auth.usernameFree': 'is available',
      'auth.openGoogleOAuth': 'Sign in with Google Services',
      'auth.openAppleOAuth': 'Continue with Apple ID',
      'auth.openTelegramBot': 'Open Telegram',
      'auth.savePassword': 'Save password for future logins (encrypted vault + browser)',
      'auth.autoLoginCheck': 'Auto-login — stay signed in',
      'auth.submitLogin': 'Sign in to Laconio Hub',
      'auth.submitRegister': 'Create account & sign in',
      'auth.orContinueWith': 'or continue with',
      'auth.configureOAuth': 'Configure OAuth (Google / Apple / Telegram)',
      'auth.legacyTitle': 'Local Laconio Hub v0.14 profile found',
      'auth.legacyDesc': 'Import your existing profile, avatar and settings into a new account in 1 click.',
      'auth.legacyBtn': 'Import',
      'auth.pwWeak': 'Weak',
      'auth.pwFair': 'Fair',
      'auth.pwGood': 'Good',
      'auth.pwStrong': 'Strong',
      'auth.pwCheckLen': '8+ chars',
      'auth.pwCheckCase': 'Aa case',
      'auth.pwCheckDigit': 'Number',
      'auth.pwCheckSymbol': 'Symbol',
      'auth.errEmptyCredentials': 'Enter your email/@username and password.',
      'auth.errEmptyName': 'Please enter your display name.',
      'auth.errInvalidEmail': 'Please enter a valid email address.',
      'auth.errPasswordShort': 'Password must be at least 6 characters.',
      'auth.errPasswordMismatch': 'Passwords do not match.',
      'auth.providerPassword': 'Password',
      'auth.providerGoogle': 'Google',
      'auth.providerApple': 'Apple',
      'auth.providerTelegram': 'Telegram',
      'auth.sheetGoogleTitle': 'Sign in with Google',
      'auth.sheetGoogleSub': 'Continue with Google Services or your Google email and password',
      'auth.sheetAppleTitle': 'Sign in with Apple',
      'auth.sheetAppleSub': 'Continue with Apple ID or your Apple email and password',
      'auth.sheetTelegramTitle': 'Sign in with Telegram',
      'auth.sheetTelegramSub': 'Sign in via the Laconio Hub Telegram bot',
      'auth.sheetLinkedHeading': 'Previously linked accounts',
      'auth.sheetAppleHideEmail': 'Hide My Email (Apple Private Relay)',
      'auth.sheetTelegramPhone': 'Phone (optional)',
      'auth.sheetContinue': 'Continue',
      'auth.sheetConfigureReal': 'Configure real OAuth Client ID',
      'auth.oauthModalTitle': 'OAuth Provider Settings',
      'auth.oauthModalSub': 'Enter real Google, Apple, or Telegram Bot credentials for production OAuth. Local interactive sign-in is used when left blank.',
      'auth.oauthSave': 'Save keys',
      'auth.oauthCancel': 'Cancel',
      'auth.oauthSavedToast': 'OAuth settings saved',
      'auth.profAccountsTitle': 'Switch Account & Account Management',
      'auth.profAccountsDesc': 'Switch between profiles on this device in 1 click or add a new account.',
      'auth.profAddAccount': '+ Add account',
      'auth.profActiveBadge': 'Active',
      'auth.profSwitchBtn': 'Switch',
      'auth.profRemoveTitle': 'Remove account from this device',
      'auth.profSessionTitle': 'Auto-Login & Session',
      'auth.profSessionDesc': 'Configure auto sign-in, session persistence, and OAuth providers.',
      'auth.profAutoLoginTitle': 'Automatic sign-in',
      'auth.profAutoLoginDesc': 'Stay signed in when reopening or reloading Laconio Hub',
      'auth.profSessionModeTitle': 'Session persistence',
      'auth.profSessionModeDesc': 'Controls whether your session survives browser restart',
      'auth.profModePersistent': 'Stay signed in always',
      'auth.profModeSession': 'Sign out when browser closes',
      'auth.profTimeoutTitle': 'Inactivity timeout',
      'auth.profTimeoutDesc': 'Automatically lock session after inactivity',
      'auth.profTimeoutNever': 'Never (stay signed in)',
      'auth.profTimeout30': 'After 30 minutes',
      'auth.profTimeout120': 'After 2 hours',
      'auth.profTimeout1440': 'After 24 hours',
      'auth.profConfigureOAuth': 'Configure Google / Apple / Telegram OAuth',
      'auth.profClearVault': 'Clear saved passwords ({count})',
      'auth.profSignOutTitle': 'Sign Out',
      'auth.profSignOutDesc': 'Ends the active session while keeping local account data safe.',
      'auth.profSignOutBtn': 'Sign out',
      'auth.profSignOutAllBtn': 'Sign out of all accounts',
      'auth.popoutStatusLabel': 'Status',
      'auth.statusOnline': 'Online',
      'auth.statusDev': 'In Dev',
      'auth.statusDnd': 'Do Not Disturb',
      'auth.statusInvisible': 'Invisible',
      'auth.popoutEditProfile': 'Edit Profile',
      'auth.popoutSwitchAccount': 'Switch Accounts',
      'auth.popoutManageAccounts': 'Manage Accounts',
      'auth.popoutAddAccount': '+ Add account',
      'auth.popoutSignOut': 'Sign Out',
      'auth.popoutActiveHint': 'Active',
      'auth.popoutNoAccounts': 'Only the active profile is on this device',
      'auth.toastLoggedIn': 'Signed in as {name}',
      'auth.toastRegistered': 'Account created: {name}',
      'auth.toastSwitched': 'Switched to {name}',
      'auth.toastPolicySaved': 'Session policy updated',
      'auth.toastVaultCleared': 'Saved passwords vault cleared',
      'auth.toastSignedOut': 'Signed out',
      'auth.toastForgotten': 'Saved credentials removed',
      'auth.reasonExpired': 'Your session expired due to inactivity. Please sign in again.',
      'auth.reasonAddAccount': 'Add another account for 1-click switching.'
    }
  };

  // Module state
  let inited = false;
  let gateOpen = false;
  let gateMode = 'login'; // 'login' | 'register' | 'add-account'
  let activeTab = 'login'; // 'login' | 'register'
  let gateReason = '';
  let prefillIdentifier = '';
  let currentLang = detectInitialLang();
  let vaultEntries = [];
  let touchedFields = new Set();
  let submitting = false;
  let activeSheet = null; // { provider, privateRelay, relayEmail, awaitingBot, botUsername, botUrl, callbackUrl }
  let configModalOpen = false;
  let passwordAutofilledFromVault = false;
  let footerPopoutOpen = false;
  let footerPopoutAnchor = null;
  let footerPopoutSwitcherOpen = false;
  let footerPopoutGlobalBound = false;

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------
  function authCore() {
    return window.LaconioAuth || null;
  }

  function detectInitialLang() {
    try {
      const saved = localStorage.getItem('crm_laconio_auth_lang_v1');
      if (saved === 'ru' || saved === 'uk' || saved === 'en') return saved;
    } catch (_) {}
    try {
      const docLang = (document.documentElement.lang || '').toLowerCase();
      if (docLang.startsWith('uk')) return 'uk';
      if (docLang.startsWith('en')) return 'en';
    } catch (_) {}
    try {
      if (window.CRM_LOCALE && typeof window.CRM_LOCALE.resolveLanguage === 'function') {
        return window.CRM_LOCALE.resolveLanguage('system');
      }
    } catch (_) {}
    return 'ru';
  }

  function at(key, fallback, params) {
    try {
      if (window.CRM_LOCALE && typeof window.CRM_LOCALE.t === 'function') {
        const translated = window.CRM_LOCALE.t(key, currentLang, params);
        if (translated && translated !== key) return translated;
      }
    } catch (_) {}

    const langTable = FALLBACK_I18N[currentLang] || FALLBACK_I18N.ru;
    let str = (langTable && Object.prototype.hasOwnProperty.call(langTable, key))
      ? langTable[key]
      : (fallback !== undefined ? String(fallback) : (FALLBACK_I18N.ru[key] || String(key)));

    if (params && typeof params === 'object') {
      Object.keys(params).forEach(function (pk) {
        str = str.replace(new RegExp('\\{' + pk + '\\}', 'g'), String(params[pk]));
      });
    }
    return str;
  }

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getAccountsSafe() {
    const core = authCore();
    if (!core || typeof core.getAccounts !== 'function') return [];
    try {
      return core.getAccounts() || [];
    } catch (_) {
      return [];
    }
  }

  function getPolicySafe() {
    const core = authCore();
    const fallback = { autoLogin: true, persistenceMode: 'persistent', inactivityTimeoutMin: 0 };
    if (!core || typeof core.getSessionPolicy !== 'function') return fallback;
    try {
      return Object.assign({}, fallback, core.getSessionPolicy() || {});
    } catch (_) {
      return fallback;
    }
  }

  function getInitials(name, fallback) {
    const clean = String(name || fallback || 'U').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase() || 'U';
  }

  function pickColor(seed) {
    const str = String(seed || 'laconio');
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
    }
    return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
  }

  function generatePrivateRelayEmail() {
    const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
    let token = '';
    for (let i = 0; i < 10; i++) {
      token += chars[Math.floor(Math.random() * chars.length)];
    }
    return token + '@privaterelay.appleid.com';
  }

  function providerLabel(provider) {
    if (provider === 'google') return at('auth.providerGoogle', 'Google');
    if (provider === 'apple') return at('auth.providerApple', 'Apple');
    if (provider === 'telegram') return at('auth.providerTelegram', 'Telegram');
    return at('auth.providerPassword', 'Пароль');
  }

  function renderAvatarInner(acc, emojiSizePx) {
    const imgUrl = acc && (acc.avatarImageUrl || acc.avatarImageDataUrl || acc.avatarDataUrl || acc.avatarUrl);
    if (acc && (acc.avatarType === 'image' || (!acc.avatarType && imgUrl)) && imgUrl) {
      return '<img src="' + esc(imgUrl) + '" alt="" />';
    }
    const emojiChar = acc && (acc.avatarEmojiChar || acc.avatarEmoji);
    if (acc && acc.avatarType === 'emoji' && emojiChar) {
      const sz = Number(emojiSizePx) > 0 ? Number(emojiSizePx) : 17;
      return '<span style="font-size:' + sz + 'px;line-height:1">' + esc(emojiChar) + '</span>';
    }
    return esc((acc && acc.initials) || getInitials(acc && acc.name, acc && acc.username));
  }

  // Inline crisp SVGs
  function laconioLogoSvg(cls) {
    return (
      '<svg class="' + (cls || 'auth-brand-logo') + '" viewBox="0 0 1022 1020.33" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Laconio">' +
        '<defs>' +
          '<linearGradient id="authLcnGrad1" x1="-96.01" y1="179.23" x2="847.38" y2="1122.62" gradientUnits="userSpaceOnUse">' +
            '<stop offset="0" stop-color="#ffa800"/>' +
            '<stop offset="1" stop-color="#ff7e00"/>' +
          '</linearGradient>' +
          '<linearGradient id="authLcnGrad2" x1="180.06" y1="-96.84" x2="1123.45" y2="846.54" gradientUnits="userSpaceOnUse">' +
            '<stop offset="0" stop-color="#ffa800"/>' +
            '<stop offset="1" stop-color="#ff7e00"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<path fill="url(#authLcnGrad1)" d="M441.7,0H28.15C12.6,0,0,12.6,0,28.15v334.04c0,15.55,12.6,28.15,28.15,28.15h281.78c15.55,0,28.15-12.6,28.15-28.15v-54.36c0-15.55-12.6-28.15-28.15-28.15h-171.68c-15.55,0-28.15-12.6-28.15-28.15v-113.85c0-15.55,12.6-28.15,28.15-28.15h193.92c15.55,0,28.15,12.6,28.15,28.15v290.67c0,15.55-12.6,28.15-28.15,28.15H79.3c-15.55,0-28.15,12.6-28.15,28.15v50.46c0,15.55,12.6,28.15,28.15,28.15h252.86c15.55,0,28.15,12.6,28.15,28.15v290.67c0,15.55-12.6,28.15-28.15,28.15h-193.92c-15.55,0-28.15-12.6-28.15-28.15v-113.85c0-15.55,12.6-28.15,28.15-28.15h171.68c15.55,0,28.15-12.6,28.15-28.15v-54.36c0-15.55-12.6-28.15-28.15-28.15H28.15c-15.55,0-28.15,12.6-28.15,28.15v334.6c0,15.55,12.6,28.15,28.15,28.15h413.56c15.55,0,28.15-12.6,28.15-28.15V28.15c0-15.55-12.6-28.15-28.15-28.15Z"/>' +
        '<path fill="url(#authLcnGrad2)" d="M883.76,279.69h-171.68c-15.55,0-28.15,12.6-28.15,28.15v54.36c0,15.55,12.6,28.15,28.15,28.15h281.78c15.55,0,28.15-12.6,28.15-28.15V28.15c0-15.55-12.6-28.15-28.15-28.15h-413.56c-15.55,0-28.15,12.6-28.15,28.15v964.04c0,15.55,12.6,28.15,28.15,28.15h413.56c15.55,0,28.15-12.6,28.15-28.15v-334.6c0-15.55-12.6-28.15-28.15-28.15h-281.78c-15.55,0-28.15,12.6-28.15,28.15v54.36c0,15.55,12.6,28.15,28.15,28.15h171.68c15.55,0,28.15,12.6,28.15,28.15v113.85c0,15.55-12.6,28.15-28.15,28.15h-193.92c-15.55,0-28.15-12.6-28.15-28.15v-290.67c0-15.55,12.6-28.15,28.15-28.15h252.86c15.55,0,28.15-12.6,28.15-28.15v-50.46c0-15.55-12.6-28.15-28.15-28.15h-252.86c-15.55,0-28.15-12.6-28.15-28.15V137.69c0-15.55,12.6-28.15,28.15-28.15h193.92c15.55,0,28.15,12.6,28.15,28.15v113.85c0,15.55,12.6,28.15,28.15,28.15Z"/>' +
      '</svg>'
    );
  }

  function googleSvg() {
    return (
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        '<path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>' +
        '<path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/>' +
        '<path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/>' +
        '<path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>' +
      '</svg>'
    );
  }

  function appleSvg() {
    return (
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
        '<path d="M16.365 1.43c0 1.14-.465 2.22-1.215 3.015-.795.84-2.1 1.485-3.255 1.395-.135-1.11.42-2.28 1.14-3.045.78-.84 2.13-1.455 3.33-1.365zm4.53 16.05c-.39.885-.855 1.695-1.41 2.445-.75 1.005-1.365 1.71-1.845 2.115-.735.66-1.515 1.005-2.355 1.02-.6 0-1.32-.165-2.16-.51-.84-.345-1.605-.51-2.31-.51-.735 0-1.53.165-2.37.51-.84.345-1.53.525-2.07.54-.795.03-1.605-.315-2.43-1.05-.525-.45-1.17-1.185-1.935-2.205-.825-1.11-1.5-2.4-2.025-3.87-.555-1.59-.84-3.12-.84-4.59 0-1.695.435-3.15 1.305-4.365.87-1.215 2.025-1.845 3.465-1.89.675 0 1.485.225 2.43.66.945.435 1.545.66 1.815.66.195 0 .87-.255 2.01-.765 1.14-.51 2.085-.72 2.835-.63 2.085.165 3.66.99 4.71 2.475-1.875 1.14-2.805 2.73-2.775 4.77.03 1.59.6 2.91 1.71 3.96.51.48 1.11.855 1.8 1.125-.15.435-.315.855-.495 1.26z"/>' +
      '</svg>'
    );
  }

  function telegramSvg() {
    return (
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<path fill="#2AABEE" d="M12 24c6.627 0 12-5.373 12-12S18.627 0 12 0 0 5.373 0 12s5.373 12 12 12z"/>' +
        '<path fill="#ffffff" d="M5.491 11.74l11.57-4.461c.537-.194 1.006.131.832.943l.001-.001-1.97 9.281c-.146.658-.537.818-1.084.508l-3-2.211-1.447 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.121l-6.871 4.326-2.962-.924c-.643-.204-.657-.643.136-.953z"/>' +
      '</svg>'
    );
  }

  function eyeSvg(visible) {
    if (visible) {
      return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
    }
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  }

  function closeSvg() {
    return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  }

  function trashSvg() {
    return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';
  }

  function keySvg() {
    return '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>';
  }

  function settingsSvg() {
    return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  }

  function editProfileSvg() {
    return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>';
  }

  function switchUsersSvg() {
    return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3l4 4-4 4"/><path d="M20 7H4"/><path d="M8 21l-4-4 4-4"/><path d="M4 17h16"/></svg>';
  }

  function manageAccountsSvg() {
    return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
  }

  function plusSvg() {
    return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
  }

  function signOutSvg() {
    return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>';
  }

  function checkSvg() {
    return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  }

  function chevronRightSvg() {
    return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>';
  }

  function shieldLockSvg() {
    return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>';
  }

  function externalLinkSvg() {
    return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';
  }

  function copySvg() {
    return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  }

  function telegramPlaneSvg() {
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.93 4.66c.2-.85-.55-1.53-1.36-1.22L2.88 10.27c-.87.34-.83 1.58.05 1.86l4.46 1.4 10.35-6.52c.48-.3.92.14.55.55l-8.38 7.57-.32 4.58c.47 0 .68-.21.94-.46l2.25-2.19 4.68 3.45c.86.47 1.48.23 1.69-.8l2.77-15.05z"/></svg>';
  }

  // --------------------------------------------------------------------------
  // Dynamic Asterisk (*) Validation Engine (neutral / invalid / valid)
  // --------------------------------------------------------------------------
  const STRICT_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function reqStarHtml(inputId) {
    return '<span class="auth-req-star is-neutral" data-star-for="' + esc(inputId) + '" data-state="neutral" aria-hidden="true">*</span>';
  }

  function fieldMsgHtml(inputId, extraId) {
    const idAttr = extraId ? ' id="' + esc(extraId) + '"' : '';
    return '<div' + idAttr + ' class="auth-field-msg" data-msg-for="' + esc(inputId) + '" aria-live="polite"></div>';
  }

  function withCheckMark(text) {
    const str = String(text || '').trim();
    if (!str) return '';
    return str.indexOf('✓') !== -1 ? str : (str + ' ✓');
  }

  function setFieldState(inputId, state, message) {
    const normState = (state === 'valid' || state === 'invalid') ? state : 'neutral';
    const input = document.getElementById(inputId);
    const field = input && input.closest ? input.closest('.auth-field') : null;
    const star = document.querySelector('.auth-req-star[data-star-for="' + inputId + '"]');
    const msgEl = document.querySelector('[data-msg-for="' + inputId + '"]');

    if (star) {
      star.setAttribute('data-state', normState);
      star.classList.toggle('is-neutral', normState === 'neutral');
      star.classList.toggle('is-invalid', normState === 'invalid');
      star.classList.toggle('is-valid', normState === 'valid');
    }

    if (field) {
      field.classList.toggle('auth-field--invalid', normState === 'invalid');
      field.classList.toggle('auth-field--valid', normState === 'valid');
    }

    if (input) {
      input.setAttribute('aria-invalid', normState === 'invalid' ? 'true' : 'false');
    }

    if (msgEl) {
      const msgText = message ? String(message) : '';
      msgEl.textContent = msgText;
      msgEl.classList.toggle('is-error', normState === 'invalid' && Boolean(msgText));
      msgEl.classList.toggle('is-valid', normState === 'valid' && Boolean(msgText));
      msgEl.classList.toggle('is-ok', normState === 'valid' && Boolean(msgText));
    }
  }

  function localValidateNickname(rawName) {
    const core = authCore();
    const trimmed = String(rawName || '').trim();
    if (core && typeof core.validateNickname === 'function') {
      try {
        const res = core.validateNickname(trimmed);
        if (res && typeof res.ok === 'boolean') {
          if (!res.ok && trimmed.length < 2) {
            return { ok: false, normalized: trimmed, error: 'Минимум 2 символа', errorCode: res.errorCode || 'NICKNAME_SHORT' };
          }
          return res;
        }
      } catch (_) {}
    }
    if (trimmed.length < 2) {
      return { ok: false, normalized: trimmed, error: 'Минимум 2 символа', errorCode: 'NICKNAME_SHORT' };
    }
    if (trimmed.length > 40) {
      return { ok: false, normalized: trimmed, error: 'Максимум 40 символов', errorCode: 'NICKNAME_LONG' };
    }
    return { ok: true, normalized: trimmed };
  }

  function localValidateUsername(rawVal) {
    const clean = String(rawVal || '').trim().replace(/^@+/, '');
    if (!clean) {
      return { ok: false, normalized: '', error: 'Введите юзернейм', errorCode: 'USERNAME_EMPTY' };
    }
    const core = authCore();
    if (core && typeof core.validateUsername === 'function') {
      try {
        const res = core.validateUsername(clean);
        if (res && typeof res.ok === 'boolean') {
          return Object.assign({}, res, { normalized: String(res.normalized || clean).replace(/^@+/, '') });
        }
      } catch (_) {}
    }
    if (clean.length < 3) {
      return { ok: false, normalized: clean, error: 'Минимум 3 символа', errorCode: 'USERNAME_SHORT' };
    }
    if (clean.length > 24) {
      return { ok: false, normalized: clean, error: 'Максимум 24 символа', errorCode: 'USERNAME_LONG' };
    }
    if (!/^[a-zA-Z0-9._-]+$/.test(clean)) {
      return { ok: false, normalized: clean, error: 'Только латиница, цифры, ., _ и -', errorCode: 'USERNAME_INVALID' };
    }
    const lower = clean.toLowerCase();
    const taken = getAccountsSafe().some(function (a) {
      return a && a.username && String(a.username).trim().replace(/^@+/, '').toLowerCase() === lower;
    });
    if (taken) {
      return { ok: false, normalized: lower, error: 'Этот @username уже занят', errorCode: 'USERNAME_TAKEN' };
    }
    return { ok: true, normalized: lower };
  }

  function localValidateEmail(rawEmail, checkUnique) {
    const trimmed = String(rawEmail || '').trim().toLowerCase();
    const core = authCore();
    if (core && typeof core.validateEmail === 'function') {
      try {
        const res = core.validateEmail(trimmed, { checkUnique: Boolean(checkUnique) });
        if (res && typeof res.ok === 'boolean') {
          return res;
        }
      } catch (_) {}
    }
    if (!trimmed || !STRICT_EMAIL_RE.test(trimmed)) {
      return { ok: false, normalized: trimmed, error: 'Введите корректный email', errorCode: 'INVALID_EMAIL' };
    }
    if (checkUnique) {
      const taken = getAccountsSafe().some(function (a) {
        return a && a.email && String(a.email).trim().toLowerCase() === trimmed;
      });
      if (taken) {
        return { ok: false, normalized: trimmed, error: 'Эта почта уже зарегистрирована', errorCode: 'EMAIL_TAKEN' };
      }
    }
    return { ok: true, normalized: trimmed };
  }

  function validateRegNameField(opts) {
    const force = Boolean(opts && opts.force);
    const input = document.getElementById('auth-reg-name');
    if (!input) return false;
    const val = input.value.trim();
    if (!val && !force && !touchedFields.has('auth-reg-name')) {
      setFieldState('auth-reg-name', 'neutral', '');
      return false;
    }
    const check = localValidateNickname(val);
    if (!check.ok) {
      setFieldState('auth-reg-name', 'invalid', check.error || 'Минимум 2 символа');
      return false;
    }
    setFieldState('auth-reg-name', 'valid', withCheckMark(at('auth.nicknameValid', 'Никнейм подходит')));
    return true;
  }

  function validateRegUsernameField(opts) {
    const force = Boolean(opts && opts.force);
    const input = document.getElementById('auth-reg-username');
    if (!input) return false;
    const clean = input.value.trim().replace(/^@+/, '');
    if (!clean && !force && !touchedFields.has('auth-reg-username')) {
      setFieldState('auth-reg-username', 'neutral', '');
      return false;
    }
    const check = localValidateUsername(clean);
    if (!check.ok) {
      setFieldState('auth-reg-username', 'invalid', check.error || 'Некорректный @username');
      return false;
    }
    const handle = String(check.normalized || clean).replace(/^@+/, '');
    setFieldState('auth-reg-username', 'valid', '@' + handle + ' ' + at('auth.usernameFree', 'свободен') + ' ✓');
    return true;
  }

  function validateRegEmailField(opts) {
    const force = Boolean(opts && opts.force);
    const input = document.getElementById('auth-reg-email');
    if (!input) return false;
    const val = input.value.trim();
    if (!val && !force && !touchedFields.has('auth-reg-email')) {
      setFieldState('auth-reg-email', 'neutral', '');
      return false;
    }
    const check = localValidateEmail(val, true);
    if (!check.ok) {
      const msg = check.errorCode === 'EMAIL_TAKEN'
        ? (check.error || 'Эта почта уже зарегистрирована')
        : (check.error || 'Введите корректный email');
      setFieldState('auth-reg-email', 'invalid', msg);
      return false;
    }
    setFieldState('auth-reg-email', 'valid', withCheckMark(at('auth.emailValid', 'Email корректен')));
    return true;
  }

  function validateRegPasswordField(opts) {
    const force = Boolean(opts && opts.force);
    const input = document.getElementById('auth-reg-password');
    if (!input) return false;
    const val = input.value || '';
    updatePasswordStrengthUi(val);
    if (!val && !force && !touchedFields.has('auth-reg-password')) {
      setFieldState('auth-reg-password', 'neutral', '');
      return false;
    }
    if (val.length < 6) {
      setFieldState('auth-reg-password', 'invalid', 'Минимум 6 символов');
      return false;
    }
    setFieldState('auth-reg-password', 'valid', '');
    return true;
  }

  function validateRegPasswordConfirmField(opts) {
    const force = Boolean(opts && opts.force);
    const input = document.getElementById('auth-reg-password-confirm');
    const pwInput = document.getElementById('auth-reg-password');
    if (!input) return false;
    const val = input.value || '';
    const pw = pwInput ? (pwInput.value || '') : '';
    if (!val && !force && !touchedFields.has('auth-reg-password-confirm')) {
      setFieldState('auth-reg-password-confirm', 'neutral', '');
      return false;
    }
    if (!val || val !== pw) {
      setFieldState('auth-reg-password-confirm', 'invalid', at('auth.pwMismatch', 'Пароли не совпадают'));
      return false;
    }
    if (pw.length < 6) {
      setFieldState('auth-reg-password-confirm', 'invalid', 'Минимум 6 символов');
      return false;
    }
    setFieldState('auth-reg-password-confirm', 'valid', withCheckMark(at('auth.pwMatchOk', 'Пароли совпадают')));
    return true;
  }

  function validateLoginIdentifierField(opts) {
    const force = Boolean(opts && opts.force);
    const input = document.getElementById('auth-login-identifier');
    if (!input) return false;
    const val = input.value.trim();
    if (!val) {
      if (force) {
        setFieldState('auth-login-identifier', 'invalid', 'Введите email или @username');
      } else {
        setFieldState('auth-login-identifier', 'neutral', '');
      }
      return false;
    }
    setFieldState('auth-login-identifier', 'valid', '');
    return true;
  }

  function validateLoginPasswordField(opts) {
    const force = Boolean(opts && opts.force);
    const input = document.getElementById('auth-login-password');
    if (!input) return false;
    const val = input.value || '';
    if (!val) {
      if (force) {
        setFieldState('auth-login-password', 'invalid', 'Введите пароль');
      } else {
        setFieldState('auth-login-password', 'neutral', '');
      }
      return false;
    }
    setFieldState('auth-login-password', 'valid', '');
    return true;
  }

  function validateSheetEmailField(opts) {
    const force = Boolean(opts && opts.force);
    const input = document.getElementById('auth-sheet-email');
    if (!input) return false;
    const isAppleRelay = Boolean(activeSheet && activeSheet.provider === 'apple' && activeSheet.privateRelay);
    const val = input.value.trim();
    if (isAppleRelay && !val) {
      setFieldState('auth-sheet-email', 'valid', 'Private Relay ✓');
      return true;
    }
    if (!val && !force && !touchedFields.has('auth-sheet-email')) {
      setFieldState('auth-sheet-email', 'neutral', '');
      return false;
    }
    const check = localValidateEmail(val, false);
    if (!check.ok) {
      setFieldState('auth-sheet-email', 'invalid', check.error || 'Введите корректный email');
      return false;
    }
    setFieldState('auth-sheet-email', 'valid', withCheckMark(at('auth.emailValid', 'Email корректен')));
    return true;
  }

  function validateSheetPasswordField(opts) {
    const force = Boolean(opts && opts.force);
    const input = document.getElementById('auth-sheet-password');
    if (!input) return false;
    const val = input.value || '';
    if (!val && !force && !touchedFields.has('auth-sheet-password')) {
      setFieldState('auth-sheet-password', 'neutral', '');
      return false;
    }
    if (val.length < 6) {
      setFieldState('auth-sheet-password', 'invalid', 'Минимум 6 символов');
      return false;
    }
    setFieldState('auth-sheet-password', 'valid', '');
    return true;
  }

  function validateSheetTgUserField(opts) {
    const force = Boolean(opts && opts.force);
    const input = document.getElementById('auth-sheet-tg-user');
    if (!input) return false;
    const clean = input.value.trim().replace(/^@+/, '');
    if (!clean && !force && !touchedFields.has('auth-sheet-tg-user')) {
      setFieldState('auth-sheet-tg-user', 'neutral', '');
      return false;
    }
    if (clean.length < 2 || !/^[a-zA-Z0-9._-]+$/.test(clean)) {
      setFieldState('auth-sheet-tg-user', 'invalid', 'Введите корректный Telegram @username');
      return false;
    }
    setFieldState('auth-sheet-tg-user', 'valid', '@' + clean + ' ✓');
    return true;
  }

  // --------------------------------------------------------------------------
  // Toast Banner (z-index: 20200)
  // --------------------------------------------------------------------------
  function showToast(message, type) {
    if (!message) return;
    let host = document.getElementById(TOAST_HOST_ID);
    if (!host) {
      host = document.createElement('div');
      host.id = TOAST_HOST_ID;
      host.className = 'auth-toast-container';
      host.setAttribute('aria-live', 'polite');
      document.body.appendChild(host);
    }
    const toast = document.createElement('div');
    toast.className = 'auth-toast auth-toast--' + (type || 'info');
    toast.innerHTML = '<span class="auth-toast-dot"></span><span>' + esc(message) + '</span>';
    host.appendChild(toast);
    setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-6px)';
      toast.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 220);
    }, 3200);
  }

  // --------------------------------------------------------------------------
  // Vault cache helper
  // --------------------------------------------------------------------------
  async function refreshVaultCache() {
    const core = authCore();
    if (!core || typeof core.getSavedVaultEntries !== 'function') {
      vaultEntries = [];
      return vaultEntries;
    }
    try {
      const list = await core.getSavedVaultEntries();
      vaultEntries = Array.isArray(list) ? list : [];
    } catch (_) {
      vaultEntries = [];
    }
    return vaultEntries;
  }

  function hasVaultPasswordFor(accountId) {
    return vaultEntries.some(function (v) { return v && v.accountId === accountId; });
  }

  function evaluateStrengthLocal(pw) {
    const core = authCore();
    if (core && typeof core.evaluatePasswordStrength === 'function') {
      return core.evaluatePasswordStrength(pw);
    }
    const s = String(pw || '');
    const checks = {
      minLength: s.length >= 8,
      hasLower: /[a-zа-яё]/i.test(s) && /[a-zа-яё]/.test(s),
      hasUpper: /[A-ZА-ЯЁ]/.test(s),
      hasDigit: /\d/.test(s),
      hasSymbol: /[^a-zA-Z0-9а-яА-ЯёЁ\s]/.test(s)
    };
    let score = 0;
    if (s.length >= 6) score += 1;
    if (checks.minLength) score += 1;
    if (checks.hasLower && checks.hasUpper) score += 1;
    if (checks.hasDigit && (checks.hasSymbol || s.length >= 12)) score += 1;
    if (score > 4) score = 4;
    const levels = ['weak', 'weak', 'fair', 'good', 'strong'];
    return { score: score, level: levels[score], checks: checks };
  }

  function suggestUsernameLocal(seed) {
    const core = authCore();
    if (core && typeof core.suggestUsername === 'function') {
      return core.suggestUsername(seed);
    }
    const raw = String(seed || '').trim().toLowerCase().split('@')[0];
    return raw.replace(/[^a-z0-9._-]+/g, '_').replace(/^[_.-]+|[_.-]+$/g, '').slice(0, 20) || 'user_' + Math.floor(100 + Math.random() * 900);
  }

  // --------------------------------------------------------------------------
  // Gate Rendering
  // --------------------------------------------------------------------------
  function ensureGateElement() {
    let el = document.getElementById(GATE_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = GATE_ID;
      el.className = 'auth-gate hidden';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'Авторизация Laconio Hub');
      document.body.appendChild(el);
    }
    return el;
  }

  function buildSavedAccountsListHtml() {
    const accounts = getAccountsSafe();
    const core = authCore();
    const activeId = core && typeof core.getCurrentAccountId === 'function' ? core.getCurrentAccountId() : null;

    // Combine device accounts with any orphan vault entries
    const byId = new Map();
    accounts.forEach(function (acc) {
      if (!acc || !acc.id) return;
      if (gateMode === 'add-account' && acc.id === activeId) return;
      byId.set(acc.id, {
        accountId: acc.id,
        name: acc.name || acc.username || acc.email || 'User',
        username: acc.username || '',
        email: acc.email || '',
        provider: acc.provider || 'password',
        avatarType: acc.avatarType || 'initials',
        avatarColor: acc.avatarColor || pickColor(acc.id),
        avatarEmojiChar: acc.avatarEmojiChar || '',
        avatarImageUrl: acc.avatarImageUrl || '',
        initials: acc.initials || getInitials(acc.name, acc.username),
        hasSavedPw: hasVaultPasswordFor(acc.id),
        signedInOnDevice: Boolean(acc.signedInOnDevice)
      });
    });

    vaultEntries.forEach(function (v) {
      if (!v || !v.accountId) return;
      if (gateMode === 'add-account' && v.accountId === activeId) return;
      if (byId.has(v.accountId)) {
        byId.get(v.accountId).hasSavedPw = true;
      } else {
        byId.set(v.accountId, {
          accountId: v.accountId,
          name: v.name || v.username || v.identifier || 'User',
          username: v.username || '',
          email: v.email || v.identifier || '',
          provider: v.provider || 'password',
          avatarType: v.avatarType || 'initials',
          avatarColor: v.avatarColor || pickColor(v.accountId),
          avatarEmojiChar: '',
          avatarImageUrl: v.avatarImageUrl || '',
          initials: getInitials(v.name, v.username || v.identifier),
          hasSavedPw: true,
          signedInOnDevice: false
        });
      }
    });

    const items = Array.from(byId.values());
    if (!items.length) return '';

    return (
      '<div id="auth-saved-accounts" class="auth-saved-section">' +
        '<div class="auth-saved-heading">' +
          '<span>' + esc(at('auth.savedAccountsTitle', 'Сохранённые аккаунты')) + '</span>' +
          '<span>' + items.length + '</span>' +
        '</div>' +
        '<div class="auth-saved-list">' +
          items.map(function (item) {
            const subLine = [
              item.username ? '@' + item.username : '',
              item.email || ''
            ].filter(Boolean).join(' · ');
            return (
              '<div class="auth-saved-card">' +
                '<button type="button" class="auth-saved-main" data-auth-quick-id="' + esc(item.accountId) + '">' +
                  '<span class="auth-saved-avatar" style="background:' + esc(item.avatarColor) + '">' + renderAvatarInner(item) + '</span>' +
                  '<span class="auth-saved-info">' +
                    '<span class="auth-saved-name-row">' +
                      '<span class="auth-saved-name">' + esc(item.name) + '</span>' +
                      '<span class="auth-provider-badge auth-provider-badge--' + esc(item.provider) + '">' + esc(providerLabel(item.provider)) + '</span>' +
                    '</span>' +
                    '<span class="auth-saved-sub">' + esc(subLine || item.accountId) + '</span>' +
                    (item.hasSavedPw
                      ? '<span class="auth-saved-chips"><span class="auth-vault-chip">' + keySvg() + '<span>' + esc(at('auth.savedPasswordBadge', 'Сохранён пароль')) + '</span></span></span>'
                      : '') +
                  '</span>' +
                '</button>' +
                '<div class="auth-saved-actions">' +
                  '<button type="button" class="auth-quick-go-btn" data-auth-quick-id="' + esc(item.accountId) + '">' + esc(at('auth.quickSignIn', 'Войти')) + '</button>' +
                  '<button type="button" class="auth-forget-btn" data-auth-forget-id="' + esc(item.accountId) + '" title="' + esc(at('auth.forgetAccount', 'Забыть сохранённый вход')) + '" aria-label="' + esc(at('auth.forgetAccount', 'Забыть сохранённый вход')) + '">' + closeSvg() + '</button>' +
                '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
      '</div>'
    );
  }

  function buildProvidersRowHtml() {
    return (
      '<div class="auth-divider"><span>' + esc(at('auth.orContinueWith', 'или продолжить через')) + '</span></div>' +
      '<div class="auth-providers-grid">' +
        '<button type="button" class="auth-provider-btn auth-provider-btn--google" data-auth-provider="google">' +
          '<span class="auth-provider-icon">' + googleSvg() + '</span>' +
          '<span>Google</span>' +
        '</button>' +
        '<button type="button" class="auth-provider-btn auth-provider-btn--apple" data-auth-provider="apple">' +
          '<span class="auth-provider-icon">' + appleSvg() + '</span>' +
          '<span>Apple</span>' +
        '</button>' +
        '<button type="button" class="auth-provider-btn auth-provider-btn--telegram" data-auth-provider="telegram">' +
          '<span class="auth-provider-icon">' + telegramSvg() + '</span>' +
          '<span>Telegram</span>' +
        '</button>' +
      '</div>'
    );
  }

  function buildLoginFormHtml(policy) {
    return (
      '<form id="auth-login-form" class="auth-form" autocomplete="on" novalidate>' +
        '<div id="auth-login-error" class="auth-notice auth-notice--error" style="display:none"></div>' +
        '<div class="auth-field">' +
          '<label class="auth-label" for="auth-login-identifier">' +
            '<span class="auth-label-main"><span>' + esc(at('auth.identifierLabel', 'Email или @username')) + '</span>' + reqStarHtml('auth-login-identifier') + '</span>' +
          '</label>' +
          '<div class="auth-input-wrap">' +
            '<input id="auth-login-identifier" name="username" type="text" class="auth-input" autocomplete="username" required value="' + esc(prefillIdentifier) + '" placeholder="' + esc(at('auth.identifierPlaceholder', 'Введите email или @username')) + '" />' +
          '</div>' +
          fieldMsgHtml('auth-login-identifier') +
        '</div>' +
        '<div class="auth-field">' +
          '<label class="auth-label" for="auth-login-password">' +
            '<span class="auth-label-main"><span>' + esc(at('auth.passwordLabel', 'Пароль')) + '</span>' + reqStarHtml('auth-login-password') + '</span>' +
            '<span id="auth-login-autofill-tag" class="auth-autofill-tag" style="display:none">' + esc(at('auth.passwordAutofilled', 'Подставлен из хранилища')) + '</span>' +
          '</label>' +
          '<div class="auth-input-wrap">' +
            '<input id="auth-login-password" name="password" type="password" class="auth-input auth-input--with-toggle" autocomplete="current-password" required placeholder="' + esc(at('auth.passwordPlaceholder', 'Введите пароль')) + '" />' +
            '<button type="button" class="auth-eye-btn" data-auth-toggle-pw="auth-login-password" aria-label="Показать пароль">' + eyeSvg(false) + '</button>' +
          '</div>' +
          fieldMsgHtml('auth-login-password') +
        '</div>' +
        '<div class="auth-options-stack">' +
          '<label class="auth-checkbox-row">' +
            '<input id="auth-login-save-pw" type="checkbox" checked />' +
            '<span>' + esc(at('auth.savePassword', 'Сохранить пароль на будущее (шифрованное хранилище + браузер)')) + '</span>' +
          '</label>' +
          '<label class="auth-checkbox-row">' +
            '<input id="auth-login-autologin" type="checkbox" ' + (policy.autoLogin ? 'checked' : '') + ' />' +
            '<span>' + esc(at('auth.autoLoginLabel', 'Автовход — не выходить из аккаунта')) + '</span>' +
          '</label>' +
        '</div>' +
        '<button type="submit" id="auth-login-submit" class="auth-submit-btn">' + esc(at('auth.submitLogin', 'Войти в Laconio Hub')) + '</button>' +
      '</form>'
    );
  }

  function buildRegisterFormHtml(policy) {
    return (
      '<form id="auth-register-form" class="auth-form" autocomplete="on" novalidate>' +
        '<div id="auth-register-error" class="auth-notice auth-notice--error" style="display:none"></div>' +
        '<div class="auth-form-grid-2">' +
          '<div class="auth-field">' +
            '<label class="auth-label" for="auth-reg-name">' +
              '<span class="auth-label-main"><span>' + esc(at('auth.nameLabel', 'Никнейм')) + '</span>' + reqStarHtml('auth-reg-name') + '</span>' +
            '</label>' +
            '<div class="auth-input-wrap">' +
              '<input id="auth-reg-name" name="nickname" type="text" class="auth-input" autocomplete="nickname" required placeholder="' + esc(at('auth.namePlaceholder', 'Введите никнейм')) + '" />' +
            '</div>' +
            fieldMsgHtml('auth-reg-name') +
          '</div>' +
          '<div class="auth-field">' +
            '<label class="auth-label" for="auth-reg-username">' +
              '<span class="auth-label-main"><span>' + esc(at('auth.usernameLabel', '@username')) + '</span>' + reqStarHtml('auth-reg-username') + '</span>' +
            '</label>' +
            '<div class="auth-input-wrap">' +
              '<span class="auth-input-prefix">@</span>' +
              '<input id="auth-reg-username" name="username" type="text" class="auth-input auth-input--with-prefix" autocomplete="username" required placeholder="' + esc(at('auth.usernamePlaceholder', 'Введите юзернейм')) + '" />' +
            '</div>' +
            fieldMsgHtml('auth-reg-username', 'auth-reg-username-hint') +
          '</div>' +
        '</div>' +
        '<div class="auth-field">' +
          '<label class="auth-label" for="auth-reg-email">' +
            '<span class="auth-label-main"><span>' + esc(at('auth.emailLabel', 'Электронная почта')) + '</span>' + reqStarHtml('auth-reg-email') + '</span>' +
          '</label>' +
          '<div class="auth-input-wrap">' +
            '<input id="auth-reg-email" name="email" type="email" class="auth-input" autocomplete="email" required placeholder="' + esc(at('auth.emailPlaceholder', 'Введите ваш email')) + '" />' +
          '</div>' +
          fieldMsgHtml('auth-reg-email') +
        '</div>' +
        '<div class="auth-field">' +
          '<label class="auth-label" for="auth-reg-password">' +
            '<span class="auth-label-main"><span>' + esc(at('auth.passwordLabel', 'Пароль')) + '</span>' + reqStarHtml('auth-reg-password') + '</span>' +
          '</label>' +
          '<div class="auth-input-wrap">' +
            '<input id="auth-reg-password" name="new-password" type="password" class="auth-input auth-input--with-toggle" autocomplete="new-password" required placeholder="' + esc(at('auth.passwordPlaceholder', 'Введите пароль')) + '" />' +
            '<button type="button" class="auth-eye-btn" data-auth-toggle-pw="auth-reg-password" aria-label="Показать пароль">' + eyeSvg(false) + '</button>' +
          '</div>' +
          fieldMsgHtml('auth-reg-password') +
          '<div class="auth-pw-meter">' +
            '<div class="auth-pw-meter-top">' +
              '<div id="auth-pw-strength-bar" class="auth-pw-bar" data-level="weak">' +
                '<span class="auth-pw-seg"></span>' +
                '<span class="auth-pw-seg"></span>' +
                '<span class="auth-pw-seg"></span>' +
                '<span class="auth-pw-seg"></span>' +
              '</div>' +
              '<span id="auth-pw-strength-label" class="auth-pw-label" data-level="weak">—</span>' +
            '</div>' +
            '<div class="auth-pw-checks">' +
              '<span class="auth-pw-check-chip" data-pw-check="minLength">' + esc(at('auth.pwCheckLen', '8+ символов')) + '</span>' +
              '<span class="auth-pw-check-chip" data-pw-check="case">' + esc(at('auth.pwCheckCase', 'Aa регистр')) + '</span>' +
              '<span class="auth-pw-check-chip" data-pw-check="hasDigit">' + esc(at('auth.pwCheckDigit', 'Цифра')) + '</span>' +
              '<span class="auth-pw-check-chip" data-pw-check="hasSymbol">' + esc(at('auth.pwCheckSymbol', 'Символ')) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="auth-field">' +
          '<label class="auth-label" for="auth-reg-password-confirm">' +
            '<span class="auth-label-main"><span>' + esc(at('auth.passwordConfirmLabel', 'Подтвердите пароль')) + '</span>' + reqStarHtml('auth-reg-password-confirm') + '</span>' +
          '</label>' +
          '<div class="auth-input-wrap">' +
            '<input id="auth-reg-password-confirm" name="confirm-password" type="password" class="auth-input auth-input--with-toggle" autocomplete="new-password" required placeholder="' + esc(at('auth.confirmPasswordPlaceholder', 'Повторите пароль')) + '" />' +
            '<button type="button" class="auth-eye-btn" data-auth-toggle-pw="auth-reg-password-confirm" aria-label="Показать пароль">' + eyeSvg(false) + '</button>' +
          '</div>' +
          fieldMsgHtml('auth-reg-password-confirm') +
        '</div>' +
        '<div class="auth-options-stack">' +
          '<label class="auth-checkbox-row">' +
            '<input id="auth-reg-save-pw" type="checkbox" checked />' +
            '<span>' + esc(at('auth.savePassword', 'Сохранить пароль на будущее (шифрованное хранилище + браузер)')) + '</span>' +
          '</label>' +
          '<label class="auth-checkbox-row">' +
            '<input id="auth-reg-autologin" type="checkbox" ' + (policy.autoLogin ? 'checked' : '') + ' />' +
            '<span>' + esc(at('auth.autoLoginLabel', 'Автовход — не выходить из аккаунта')) + '</span>' +
          '</label>' +
        '</div>' +
        '<button type="submit" id="auth-reg-submit" class="auth-submit-btn">' + esc(at('auth.submitRegister', 'Создать аккаунт и войти')) + '</button>' +
      '</form>'
    );
  }

  function getTelegramBotInfoSafe(botOverride) {
    const core = authCore();
    if (core && typeof core.getTelegramBotAuthUrl === 'function') {
      try {
        const info = core.getTelegramBotAuthUrl(botOverride);
        if (info && typeof info === 'object') return info;
      } catch (_) {}
    }
    const cfg = (core && typeof core.getProviderConfig === 'function') ? core.getProviderConfig() : {};
    const cleanBot = String(botOverride !== undefined ? botOverride : (cfg.telegramBotUsername || '')).trim().replace(/^@+/, '');
    const nonce = 'lcn' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const base = window.location.protocol.startsWith('http')
      ? (window.location.origin + window.location.pathname)
      : 'https://crm.laconio.app/';
    return {
      configured: Boolean(cleanBot),
      botUsername: cleanBot,
      url: cleanBot ? ('https://t.me/' + encodeURIComponent(cleanBot) + '?start=laconio_auth_' + nonce) : 'https://t.me/',
      callbackUrl: base + '?tg_auth=1&id=<tg_id>&username=<user>&first_name=<name>'
    };
  }

  function buildProviderSheetHtml() {
    if (!activeSheet) {
      return '<div id="auth-provider-sheet" class="auth-sheet-overlay hidden" role="dialog" aria-modal="true"></div>';
    }
    const p = activeSheet.provider;
    const core = authCore();
    const cfg = (core && typeof core.getProviderConfig === 'function')
      ? core.getProviderConfig()
      : { googleClientId: '', appleClientId: '', appleRedirectUri: '', telegramBotUsername: '' };
    const accounts = getAccountsSafe().filter(function (acc) {
      return acc.provider === p || (Array.isArray(acc.linkedProviders) && acc.linkedProviders.indexOf(p) !== -1);
    });

    const isGoogle = p === 'google';
    const isApple = p === 'apple';
    const isTelegram = p === 'telegram';

    const title = isGoogle
      ? at('auth.sheetGoogleTitle', 'Вход через Google')
      : isApple
        ? at('auth.sheetAppleTitle', 'Вход через Apple')
        : at('auth.sheetTelegramTitle', 'Вход через Telegram');
    const sub = isGoogle
      ? at('auth.sheetGoogleSub', 'Войдите через сервисы Google или по Email и паролю')
      : isApple
        ? at('auth.sheetAppleSub', 'Войдите через Apple ID или по Email и паролю')
        : at('auth.sheetTelegramSub', 'Авторизация через Telegram-бота Laconio Hub');
    const iconHtml = isGoogle ? googleSvg() : isApple ? appleSvg() : telegramSvg();
    const iconBoxCls = isGoogle ? 'auth-sheet-icon-box--google' : isTelegram ? 'auth-sheet-icon-box--telegram' : 'auth-sheet-icon-box--apple';

    const linkedHtml = accounts.length
      ? (
        '<div class="auth-sheet-linked">' +
          '<div class="auth-saved-heading"><span>' + esc(at('auth.sheetLinkedHeading', 'Ранее подключённые аккаунты')) + '</span></div>' +
          accounts.map(function (acc) {
            return (
              '<button type="button" class="auth-sheet-linked-btn" data-auth-sheet-quick-id="' + esc(acc.id) + '">' +
                '<span style="display:flex;align-items:center;gap:9px;min-width:0">' +
                  '<span class="auth-saved-avatar" style="width:30px;height:30px;background:' + esc(acc.avatarColor || pickColor(acc.id)) + '">' + renderAvatarInner(acc) + '</span>' +
                  '<span style="min-width:0">' +
                    '<div style="font-size:13px;font-weight:600;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(acc.name) + '</div>' +
                    '<div style="font-size:11px;color:#9ca3af;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(acc.email || ('@' + acc.username)) + '</div>' +
                  '</span>' +
                '</span>' +
                '<span class="auth-quick-go-btn">' + esc(at('auth.quickSignIn', 'Войти')) + '</span>' +
              '</button>'
            );
          }).join('') +
        '</div>'
      )
      : '';

    let bodyHtml = '';

    if (isGoogle) {
      bodyHtml = (
        linkedHtml +
        '<div class="auth-oauth-direct-block">' +
          '<button type="button" id="auth-oauth-direct-google" class="auth-oauth-hero-btn auth-oauth-hero-btn--google" data-auth-direct-oauth="google">' +
            '<span class="auth-oauth-hero-icon">' + googleSvg() + '</span>' +
            '<span>' + esc(at('auth.openGoogleOAuth', 'Войти через сервисы Google')) + '</span>' +
          '</button>' +
          '<details id="auth-inline-oauth-setup" class="auth-inline-details">' +
            '<summary class="auth-inline-summary"><span>Подключить Google Client ID (accounts.google.com)</span></summary>' +
            '<div class="auth-inline-details-body">' +
              '<div class="auth-inline-hint" id="auth-inline-oauth-hint">Укажите Google OAuth Client ID — кнопка выше сразу откроет официальный вход Google.</div>' +
              '<div class="auth-inline-input-row">' +
                '<input id="auth-inline-google-client-id" type="text" class="auth-input auth-input--compact" value="' + esc(cfg.googleClientId || '') + '" placeholder="1234567890-xxxx.apps.googleusercontent.com" autocomplete="off" />' +
                '<button type="button" class="auth-btn-primary-sm auth-btn-compact" data-auth-save-inline-oauth="google">Войти</button>' +
              '</div>' +
            '</div>' +
          '</details>' +
        '</div>' +
        '<div class="auth-divider"><span>или вход по Google Email и паролю</span></div>' +
        '<form id="auth-provider-sheet-form" class="auth-form" novalidate>' +
          '<div id="auth-sheet-error" class="auth-notice auth-notice--error" style="display:none"></div>' +
          '<div class="auth-field">' +
            '<label class="auth-label" for="auth-sheet-email">' +
              '<span class="auth-label-main"><span>Google Email</span>' + reqStarHtml('auth-sheet-email') + '</span>' +
            '</label>' +
            '<div class="auth-input-wrap">' +
              '<input id="auth-sheet-email" type="email" class="auth-input" required placeholder="' + esc(at('auth.emailPlaceholder', 'Введите ваш email')) + '" autocomplete="email" />' +
            '</div>' +
            fieldMsgHtml('auth-sheet-email') +
          '</div>' +
          '<div class="auth-field">' +
            '<label class="auth-label" for="auth-sheet-password">' +
              '<span class="auth-label-main"><span>' + esc(at('auth.passwordLabel', 'Пароль')) + '</span>' + reqStarHtml('auth-sheet-password') + '</span>' +
            '</label>' +
            '<div class="auth-input-wrap">' +
              '<input id="auth-sheet-password" type="password" class="auth-input auth-input--with-toggle" required placeholder="' + esc(at('auth.passwordPlaceholder', 'Введите пароль')) + '" autocomplete="current-password" />' +
              '<button type="button" class="auth-eye-btn" data-auth-toggle-pw="auth-sheet-password" aria-label="Показать пароль">' + eyeSvg(false) + '</button>' +
            '</div>' +
            fieldMsgHtml('auth-sheet-password') +
          '</div>' +
          '<button type="submit" id="auth-sheet-submit" class="auth-submit-btn">' + esc(at('auth.continueGoogle', 'Продолжить с Google')) + '</button>' +
        '</form>'
      );
    } else if (isApple) {
      const relayChecked = Boolean(activeSheet.privateRelay);
      const relayAddr = activeSheet.relayEmail || generatePrivateRelayEmail();
      activeSheet.relayEmail = relayAddr;
      bodyHtml = (
        linkedHtml +
        '<div class="auth-oauth-direct-block">' +
          '<button type="button" id="auth-oauth-direct-apple" class="auth-oauth-hero-btn auth-oauth-hero-btn--apple" data-auth-direct-oauth="apple">' +
            '<span class="auth-oauth-hero-icon">' + appleSvg() + '</span>' +
            '<span>' + esc(at('auth.openAppleOAuth', 'Продолжить через Apple ID')) + '</span>' +
          '</button>' +
          '<details id="auth-inline-oauth-setup" class="auth-inline-details">' +
            '<summary class="auth-inline-summary"><span>Подключить Apple Services ID (appleid.apple.com)</span></summary>' +
            '<div class="auth-inline-details-body">' +
              '<div class="auth-inline-hint" id="auth-inline-oauth-hint">Укажите Apple Services ID — кнопка выше сразу перенаправит на официальный вход Apple ID.</div>' +
              '<div class="auth-inline-input-row">' +
                '<input id="auth-inline-apple-client-id" type="text" class="auth-input auth-input--compact" value="' + esc(cfg.appleClientId || '') + '" placeholder="com.laconio.crm.web" autocomplete="off" />' +
                '<button type="button" class="auth-btn-primary-sm auth-btn-compact" data-auth-save-inline-oauth="apple">Войти</button>' +
              '</div>' +
            '</div>' +
          '</details>' +
        '</div>' +
        '<div class="auth-divider"><span>или вход по Apple ID (Email и пароль)</span></div>' +
        '<form id="auth-provider-sheet-form" class="auth-form" novalidate>' +
          '<div id="auth-sheet-error" class="auth-notice auth-notice--error" style="display:none"></div>' +
          '<div class="auth-field">' +
            '<label class="auth-label" for="auth-sheet-email">' +
              '<span class="auth-label-main"><span>Apple ID Email</span>' + reqStarHtml('auth-sheet-email') + '</span>' +
            '</label>' +
            '<div class="auth-input-wrap">' +
              '<input id="auth-sheet-email" type="email" class="auth-input" ' + (relayChecked ? '' : 'required') + ' placeholder="' + esc(at('auth.emailPlaceholder', 'Введите ваш email')) + '" autocomplete="email" />' +
            '</div>' +
            fieldMsgHtml('auth-sheet-email') +
          '</div>' +
          '<div class="auth-field">' +
            '<label class="auth-label" for="auth-sheet-password">' +
              '<span class="auth-label-main"><span>' + esc(at('auth.passwordLabel', 'Пароль')) + '</span>' + reqStarHtml('auth-sheet-password') + '</span>' +
            '</label>' +
            '<div class="auth-input-wrap">' +
              '<input id="auth-sheet-password" type="password" class="auth-input auth-input--with-toggle" required placeholder="' + esc(at('auth.passwordPlaceholder', 'Введите пароль')) + '" autocomplete="current-password" />' +
              '<button type="button" class="auth-eye-btn" data-auth-toggle-pw="auth-sheet-password" aria-label="Показать пароль">' + eyeSvg(false) + '</button>' +
            '</div>' +
            fieldMsgHtml('auth-sheet-password') +
          '</div>' +
          '<div class="auth-relay-box">' +
            '<label class="auth-checkbox-row">' +
              '<input id="auth-apple-private-relay" type="checkbox" ' + (relayChecked ? 'checked' : '') + ' />' +
              '<span>' + esc(at('auth.sheetAppleHideEmail', 'Скрыть мой e-mail (Private Relay)')) + '</span>' +
            '</label>' +
            '<div id="auth-apple-relay-preview" class="auth-relay-preview" style="display:' + (relayChecked ? 'block' : 'none') + '">' + esc(relayAddr) + '</div>' +
          '</div>' +
          '<button type="submit" id="auth-sheet-submit" class="auth-submit-btn">' + esc(at('auth.continueApple', 'Продолжить с Apple')) + '</button>' +
        '</form>'
      );
    } else if (isTelegram) {
      const tgInfo = getTelegramBotInfoSafe();
      const cleanBot = String(activeSheet.botUsername || tgInfo.botUsername || '').replace(/^@+/, '');
      const hasBot = Boolean(cleanBot);
      const awaiting = Boolean(activeSheet.awaitingBot && hasBot);
      const callbackUrl = activeSheet.callbackUrl || tgInfo.callbackUrl || '';
      const useLiveTgWidget = Boolean(hasBot && window.location.protocol === 'https:');

      bodyHtml = (
        linkedHtml +
        '<div class="auth-tg-hero">' +
          '<div class="auth-tg-hero-badge">' + telegramSvg() + '</div>' +
          (awaiting
            ? (
              '<div class="auth-tg-hero-title">Ожидаем подтверждение в Telegram</div>' +
              '<p class="auth-tg-hero-desc">Мы открыли <strong>@' + esc(cleanBot) + '</strong> в новой вкладке. Нажмите <strong>Start</strong> в боте, чтобы завершить вход в Laconio Hub.</p>'
            )
            : (
              '<p class="auth-tg-hero-desc">Авторизация происходит через Telegram-бота Laconio Hub. Нажмите кнопку ниже, чтобы перейти в Telegram и подтвердить вход.</p>'
            )) +
        '</div>' +
        (useLiveTgWidget ? '<div id="auth-tg-widget-host" class="auth-tg-widget-host"></div>' : '') +
        '<button type="button" id="auth-tg-redirect-btn" class="auth-oauth-hero-btn auth-oauth-hero-btn--telegram" data-auth-tg-redirect="1">' +
          '<span class="auth-oauth-hero-icon">' + telegramPlaneSvg() + '</span>' +
          '<span>' + esc(awaiting ? ('Открыть @' + cleanBot + ' снова') : at('auth.openTelegramBot', 'Перейти в Telegram')) + '</span>' +
        '</button>' +
        '<div id="auth-tg-bot-box" class="auth-tg-bot-box">' +
          '<div class="auth-field">' +
            '<label class="auth-label" for="auth-tg-bot-input">' +
              '<span class="auth-label-main"><span>Telegram-бот (@username)</span></span>' +
            '</label>' +
            '<div class="auth-input-wrap">' +
              '<span class="auth-input-prefix">@</span>' +
              '<input id="auth-tg-bot-input" type="text" class="auth-input auth-input--with-prefix auth-input--compact" value="' + esc(cleanBot) + '" placeholder="LaconioAuthBot" autocomplete="off" />' +
            '</div>' +
            '<div id="auth-tg-bot-hint" class="auth-field-hint">Прикрепите @username вашего бота, чтобы кнопка вела прямо в него</div>' +
          '</div>' +
          (callbackUrl
            ? (
              '<div class="auth-callback-row">' +
                '<span class="auth-callback-label">Callback URL:</span>' +
                '<code class="auth-callback-code" title="' + esc(callbackUrl) + '">' + esc(callbackUrl) + '</code>' +
                '<button type="button" class="auth-copy-btn" data-auth-copy-callback="' + esc(callbackUrl) + '" title="Скопировать Callback URL">' + copySvg() + '</button>' +
              '</div>'
            )
            : '') +
          '<div class="auth-tg-direct-row">' +
            '<a class="auth-tg-direct-link" href="' + esc(hasBot ? (activeSheet.botUrl || tgInfo.url) : 'https://t.me/') + '" target="_blank" rel="noopener">' +
              '<span>Открыть Telegram (t.me)</span>' + externalLinkSvg() +
            '</a>' +
          '</div>' +
        '</div>' +
        '<details class="auth-inline-details auth-tg-local-details">' +
          '<summary class="auth-inline-summary"><span>Локальный тест без бота</span></summary>' +
          '<div class="auth-inline-details-body">' +
            '<form id="auth-provider-sheet-form" class="auth-form auth-form--compact" novalidate>' +
              '<div id="auth-sheet-error" class="auth-notice auth-notice--error" style="display:none"></div>' +
              '<div class="auth-field">' +
                '<label class="auth-label" for="auth-sheet-tg-user">' +
                  '<span class="auth-label-main"><span>@username</span>' + reqStarHtml('auth-sheet-tg-user') + '</span>' +
                '</label>' +
                '<div class="auth-input-wrap">' +
                  '<span class="auth-input-prefix">@</span>' +
                  '<input id="auth-sheet-tg-user" type="text" class="auth-input auth-input--with-prefix auth-input--compact" required placeholder="' + esc(at('auth.usernamePlaceholder', 'Введите юзернейм')) + '" autocomplete="username" />' +
                '</div>' +
                fieldMsgHtml('auth-sheet-tg-user') +
              '</div>' +
              '<button type="submit" id="auth-sheet-submit" class="auth-btn-primary-sm" style="width:100%">Войти для теста</button>' +
            '</form>' +
          '</div>' +
        '</details>'
      );
    }

    return (
      '<div id="auth-provider-sheet" class="auth-sheet-overlay" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
        '<div class="auth-sheet-card">' +
          '<div class="auth-sheet-header auth-sheet-header--' + esc(p) + '">' +
            '<div class="auth-sheet-brand">' +
              '<span class="auth-sheet-icon-box ' + iconBoxCls + '">' + iconHtml + '</span>' +
              '<div>' +
                '<div class="auth-sheet-title">' + esc(title) + '</div>' +
                '<div class="auth-sheet-sub">' + esc(sub) + '</div>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="auth-sheet-close" data-auth-close-sheet="1" aria-label="Закрыть">' + closeSvg() + '</button>' +
          '</div>' +
          '<div class="auth-sheet-body">' +
            bodyHtml +
            '<div class="auth-sheet-footer">' +
              '<button type="button" class="auth-config-link" data-auth-open-config="1">' + settingsSvg() + '<span>' + esc(at('auth.sheetConfigureReal', 'Настроить OAuth-ключи')) + '</span></button>' +
              '<button type="button" class="auth-btn-secondary" style="height:30px;padding:0 11px;font-size:12px" data-auth-close-sheet="1">' + esc(at('auth.oauthCancel', 'Отмена')) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function mountTelegramWidgetIfNeeded() {
    if (!activeSheet || activeSheet.provider !== 'telegram') return;
    const host = document.getElementById('auth-tg-widget-host');
    if (!host) return;
    const core = authCore();
    const tgCfg = core && typeof core.getTelegramWidgetConfig === 'function' ? core.getTelegramWidgetConfig() : null;
    if (!tgCfg || !tgCfg.configured || !tgCfg.botUsername || window.location.protocol !== 'https:') return;

    host.innerHTML = '';
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://telegram.org/js/telegram-widget.js?22';
    script.setAttribute('data-telegram-login', String(tgCfg.botUsername).replace(/^@/, ''));
    script.setAttribute('data-size', 'large');
    script.setAttribute('data-radius', '10');
    script.setAttribute('data-onauth', '__laconioTelegramCallback(user)');
    script.setAttribute('data-request-access', 'write');
    host.appendChild(script);
  }

  function renderGate() {
    if (!gateOpen) return;
    const gateEl = ensureGateElement();
    const core = authCore();
    const policy = getPolicySafe();
    const accounts = getAccountsSafe();
    const showLegacy = Boolean(core && typeof core.hasLegacyV14Profile === 'function' && core.hasLegacyV14Profile() && accounts.length === 0);

    let reasonBanner = '';
    if (gateReason === 'expired') {
      reasonBanner = '<div class="auth-notice auth-notice--warning"><span class="auth-notice-icon">⏱</span><span>' + esc(at('auth.sessionExpired', 'Сессия истекла из-за неактивности. Войдите снова.')) + '</span></div>';
    } else if (gateMode === 'add-account') {
      reasonBanner = '<div class="auth-notice auth-notice--info"><span class="auth-notice-icon">＋</span><span>' + esc(gateReason || at('auth.reasonAddAccount', 'Добавьте ещё один аккаунт для быстрого переключения в 1 клик.')) + '</span></div>';
    } else if (gateReason && gateReason !== 'signed-out' && gateReason !== 'none') {
      reasonBanner = '<div class="auth-notice auth-notice--info"><span>' + esc(gateReason) + '</span></div>';
    }

    const legacyHtml = showLegacy
      ? (
        '<div class="auth-legacy-banner">' +
          '<div class="auth-legacy-text">' +
            '<div class="auth-legacy-title">' + esc(at('auth.legacyBannerTitle', 'Найден локальный профиль Laconio Hub v0.14')) + '</div>' +
            '<div class="auth-legacy-desc">' + esc(at('auth.legacyBannerDesc', 'Импортируйте существующий профиль, аватар и настройки в новый аккаунт в 1 клик.')) + '</div>' +
          '</div>' +
          '<button type="button" class="auth-legacy-btn" data-auth-import-legacy="1">' + esc(at('auth.legacyContinue', 'Импортировать')) + '</button>' +
        '</div>'
      )
      : '';

    const backLabel = at('auth.backToCrm', '← Вернуться в Laconio Hub');
    const backBtnHtml = gateMode === 'add-account'
      ? '<button type="button" id="auth-gate-back-btn" class="auth-back-btn"><span>' + esc(backLabel.indexOf('←') === 0 ? backLabel : ('← ' + backLabel)) + '</span></button>'
      : '<span class="auth-topbar-spacer"></span>';

    const gateHeading = gateMode === 'add-account'
      ? at('auth.titleAddAccount', 'Добавить аккаунт')
      : (activeTab === 'register'
        ? at('auth.titleRegister', 'Регистрация в Laconio Hub')
        : at('auth.titleLogin', 'Вход в Laconio Hub'));

    const langBtns = ['ru', 'uk', 'en'].map(function (code) {
      return '<button type="button" class="auth-lang-btn ' + (currentLang === code ? 'active' : '') + '" data-auth-lang="' + code + '">' + code.toUpperCase() + '</button>';
    }).join('');

    gateEl.innerHTML =
      '<div class="auth-pattern-wrap" aria-hidden="true">' +
        '<div class="auth-pattern-rot">' +
          '<div class="auth-pattern-rows auth-pattern-rows-a"></div>' +
          '<div class="auth-pattern-rows auth-pattern-rows-b"></div>' +
        '</div>' +
      '</div>' +
      '<div class="auth-radial-glow" aria-hidden="true"></div>' +
      '<main class="auth-stage">' +
        '<div class="auth-topbar">' +
          backBtnHtml +
          '<div class="auth-lang-pill" role="group" aria-label="Language">' + langBtns + '</div>' +
        '</div>' +
        '<section class="auth-card">' +
          '<div class="auth-brand-header">' +
            laconioLogoSvg('auth-brand-logo') +
            '<h1 class="auth-brand-title">' + esc(gateHeading) + '</h1>' +
            '<p class="auth-brand-subtitle">' + esc(at('auth.subtitle', 'Единый вход в рабочее пространство и управление аккаунтами')) + '</p>' +
          '</div>' +
          reasonBanner +
          legacyHtml +
          buildSavedAccountsListHtml() +
          '<div class="auth-tabs" role="tablist">' +
            '<button type="button" role="tab" aria-selected="' + (activeTab === 'login' ? 'true' : 'false') + '" class="auth-tab ' + (activeTab === 'login' ? 'active' : '') + '" data-auth-tab="login">' + esc(at('auth.tabLogin', 'Вход')) + '</button>' +
            '<button type="button" role="tab" aria-selected="' + (activeTab === 'register' ? 'true' : 'false') + '" class="auth-tab ' + (activeTab === 'register' ? 'active' : '') + '" data-auth-tab="register">' + esc(at('auth.tabRegister', 'Регистрация')) + '</button>' +
          '</div>' +
          (activeTab === 'login' ? buildLoginFormHtml(policy) : buildRegisterFormHtml(policy)) +
          buildProvidersRowHtml() +
          '<div class="auth-card-footer">' +
            '<button type="button" id="auth-provider-config-btn" class="auth-config-link" data-auth-open-config="1">' + settingsSvg() + '<span>' + esc(at('auth.configureProviders', 'Настроить OAuth (Google / Apple / Telegram)')) + '</span></button>' +
            '<span class="auth-version-tag">v0.17.0</span>' +
          '</div>' +
        '</section>' +
      '</main>' +
      buildProviderSheetHtml();

    if (activeSheet && activeSheet.provider === 'telegram') {
      mountTelegramWidgetIfNeeded();
    }

    if (activeTab === 'login' && prefillIdentifier) {
      validateLoginIdentifierField({ force: false });
      maybeAutofillPasswordForIdentifier(prefillIdentifier);
    }
  }

  function updateSavedAccountsSectionInPlace() {
    if (!gateOpen) return;
    const gateEl = document.getElementById(GATE_ID);
    if (!gateEl) return;
    const existing = gateEl.querySelector('#auth-saved-accounts');
    const html = buildSavedAccountsListHtml();
    if (existing) {
      if (!html) {
        existing.remove();
      } else {
        const tmp = document.createElement('div');
        tmp.innerHTML = html;
        if (tmp.firstElementChild) existing.replaceWith(tmp.firstElementChild);
      }
    } else if (html) {
      const tabs = gateEl.querySelector('.auth-tabs');
      if (tabs) {
        tabs.insertAdjacentHTML('beforebegin', html);
      }
    }
  }

  function renderSheetInPlace() {
    const gateEl = document.getElementById(GATE_ID);
    if (!gateEl) return;
    const existing = gateEl.querySelector('#auth-provider-sheet');
    const html = buildProviderSheetHtml();
    if (existing) {
      const tmp = document.createElement('div');
      tmp.innerHTML = html;
      if (tmp.firstElementChild) existing.replaceWith(tmp.firstElementChild);
    } else {
      gateEl.insertAdjacentHTML('beforeend', html);
    }
    if (activeSheet && activeSheet.provider === 'telegram') {
      mountTelegramWidgetIfNeeded();
    }
  }

  // --------------------------------------------------------------------------
  // Autofill & Live Form Helpers
  // --------------------------------------------------------------------------
  async function maybeAutofillPasswordForIdentifier(identifierVal) {
    const core = authCore();
    if (!core || typeof core.getDecryptedPassword !== 'function') return;
    const norm = String(identifierVal || '').trim().toLowerCase().replace(/^@/, '');
    if (!norm) return;
    const match = vaultEntries.find(function (v) {
      if (!v) return false;
      const e = String(v.email || '').trim().toLowerCase();
      const u = String(v.username || '').trim().toLowerCase().replace(/^@/, '');
      const i = String(v.identifier || '').trim().toLowerCase().replace(/^@/, '');
      return norm === e || norm === u || norm === i;
    });
    if (!match) return;
    const pwInput = document.getElementById('auth-login-password');
    if (!pwInput) return;
    if (pwInput.value && !passwordAutofilledFromVault) return;
    try {
      const decrypted = await core.getDecryptedPassword(match.accountId);
      if (decrypted && document.getElementById('auth-login-password') === pwInput) {
        pwInput.value = decrypted;
        passwordAutofilledFromVault = true;
        const tag = document.getElementById('auth-login-autofill-tag');
        if (tag) tag.style.display = 'inline-block';
        validateLoginPasswordField({ force: false });
      }
    } catch (_) {}
  }

  async function runBrowserAutoFill() {
    const core = authCore();
    if (!core || typeof core.tryBrowserAutoFill !== 'function') return;
    if (!gateOpen || activeTab !== 'login') return;
    try {
      const creds = await core.tryBrowserAutoFill();
      if (!creds || !gateOpen || activeTab !== 'login') return;
      const idEl = document.getElementById('auth-login-identifier');
      const pwEl = document.getElementById('auth-login-password');
      if (idEl && !idEl.value && creds.identifier) {
        idEl.value = creds.identifier;
        validateLoginIdentifierField({ force: false });
      }
      if (pwEl && !pwEl.value && creds.password) {
        pwEl.value = creds.password;
        passwordAutofilledFromVault = true;
        const tag = document.getElementById('auth-login-autofill-tag');
        if (tag) tag.style.display = 'inline-block';
        validateLoginPasswordField({ force: false });
      }
    } catch (_) {}
  }

  function updatePasswordStrengthUi(password) {
    const bar = document.getElementById('auth-pw-strength-bar');
    const label = document.getElementById('auth-pw-strength-label');
    if (!bar || !label) return;
    const val = String(password || '');
    const res = evaluateStrengthLocal(val);
    const segs = bar.querySelectorAll('.auth-pw-seg');
    const activeCount = val.length ? Math.max(1, res.score) : 0;
    const level = res.level || 'weak';

    bar.setAttribute('data-level', level);
    label.setAttribute('data-level', level);
    segs.forEach(function (seg, idx) {
      if (idx < activeCount) seg.classList.add('active');
      else seg.classList.remove('active');
    });

    if (!val.length) {
      label.textContent = '—';
    } else if (level === 'strong') {
      label.textContent = at('auth.pwStrong', 'Надёжный');
    } else if (level === 'good') {
      label.textContent = at('auth.pwGood', 'Хороший');
    } else if (level === 'fair') {
      label.textContent = at('auth.pwFair', 'Средний');
    } else {
      label.textContent = at('auth.pwWeak', 'Слабый');
    }

    const checks = res.checks || {};
    const checkMap = {
      minLength: Boolean(checks.minLength),
      case: Boolean(checks.hasLower && checks.hasUpper),
      hasDigit: Boolean(checks.hasDigit),
      hasSymbol: Boolean(checks.hasSymbol)
    };
    const form = document.getElementById('auth-register-form');
    if (form) {
      Object.keys(checkMap).forEach(function (k) {
        const chip = form.querySelector('[data-pw-check="' + k + '"]');
        if (chip) chip.classList.toggle('met', checkMap[k]);
      });
    }
  }

  function updateUsernameValidationUi() {
    validateRegUsernameField({ force: false });
  }

  function setFormError(id, msg) {
    const box = document.getElementById(id);
    if (!box) return;
    if (!msg) {
      box.style.display = 'none';
      box.textContent = '';
    } else {
      box.style.display = 'flex';
      box.textContent = msg;
    }
  }

  function getAutoLoginFromActiveForm() {
    const cb = document.getElementById(activeTab === 'register' ? 'auth-reg-autologin' : 'auth-login-autologin');
    if (cb) return Boolean(cb.checked);
    return getPolicySafe().autoLogin;
  }

  // --------------------------------------------------------------------------
  // Auth Actions inside Gate
  // --------------------------------------------------------------------------
  async function handleLoginSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    const core = authCore();
    if (!core) return;
    const idEl = document.getElementById('auth-login-identifier');
    const pwEl = document.getElementById('auth-login-password');
    const saveEl = document.getElementById('auth-login-save-pw');
    const autoEl = document.getElementById('auth-login-autologin');
    const submitBtn = document.getElementById('auth-login-submit');

    touchedFields.add('auth-login-identifier');
    touchedFields.add('auth-login-password');

    const idOk = validateLoginIdentifierField({ force: true });
    const pwOk = validateLoginPasswordField({ force: true });

    if (!idOk || !pwOk) {
      setFormError('auth-login-error', '');
      const firstInvalid = !idOk ? idEl : pwEl;
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const identifier = idEl ? idEl.value.trim() : '';
    const password = pwEl ? pwEl.value : '';
    const savePassword = saveEl ? Boolean(saveEl.checked) : true;
    const autoLogin = autoEl ? Boolean(autoEl.checked) : true;

    setFormError('auth-login-error', '');
    submitting = true;
    if (submitBtn) submitBtn.disabled = true;

    try {
      const res = await core.loginWithPassword({ identifier, password, savePassword, autoLogin });
      if (res && res.ok) {
        await refreshVaultCache();
        const name = (res.account && res.account.name) || identifier;
        showToast(at('auth.toastLoggedIn', 'Вы вошли как {name}', { name: name }), 'success');
        closeGate();
      } else {
        const errCode = res && res.errorCode;
        if (errCode === 'ACCOUNT_NOT_FOUND' || errCode === 'EMPTY_IDENTIFIER') {
          setFieldState('auth-login-identifier', 'invalid', (res && res.error) || 'Аккаунт не найден');
          if (idEl) idEl.focus();
        } else if (errCode === 'WRONG_PASSWORD' || errCode === 'EMPTY_PASSWORD') {
          setFieldState('auth-login-password', 'invalid', (res && res.error) || 'Неверный пароль');
          if (pwEl) pwEl.focus();
        } else {
          // Fallback when errorCode is absent: inspect error text
          const errMsg = (res && res.error) || 'Неверные учётные данные.';
          if (/не найден|not found/i.test(errMsg)) {
            setFieldState('auth-login-identifier', 'invalid', errMsg);
            if (idEl) idEl.focus();
          } else if (/парол|password/i.test(errMsg)) {
            setFieldState('auth-login-password', 'invalid', errMsg);
            if (pwEl) pwEl.focus();
          } else {
            setFormError('auth-login-error', errMsg);
          }
        }
      }
    } catch (err) {
      setFormError('auth-login-error', (err && err.message) || 'Ошибка входа.');
    } finally {
      submitting = false;
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async function handleRegisterSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    const core = authCore();
    if (!core) return;

    const fieldIds = [
      'auth-reg-name',
      'auth-reg-username',
      'auth-reg-email',
      'auth-reg-password',
      'auth-reg-password-confirm'
    ];
    fieldIds.forEach(function (fid) { touchedFields.add(fid); });

    const nameOk = validateRegNameField({ force: true });
    const usernameOk = validateRegUsernameField({ force: true });
    const emailOk = validateRegEmailField({ force: true });
    const pwOk = validateRegPasswordField({ force: true });
    const confirmOk = validateRegPasswordConfirmField({ force: true });

    const firstInvalidId = !nameOk ? 'auth-reg-name'
      : !usernameOk ? 'auth-reg-username'
      : !emailOk ? 'auth-reg-email'
      : !pwOk ? 'auth-reg-password'
      : !confirmOk ? 'auth-reg-password-confirm'
      : null;

    if (firstInvalidId) {
      setFormError('auth-register-error', '');
      const firstEl = document.getElementById(firstInvalidId);
      if (firstEl) firstEl.focus();
      return;
    }

    const name = (document.getElementById('auth-reg-name')?.value || '').trim();
    const email = (document.getElementById('auth-reg-email')?.value || '').trim();
    const username = (document.getElementById('auth-reg-username')?.value || '').trim().replace(/^@+/, '');
    const password = document.getElementById('auth-reg-password')?.value || '';
    const savePassword = Boolean(document.getElementById('auth-reg-save-pw')?.checked);
    const autoLogin = Boolean(document.getElementById('auth-reg-autologin')?.checked);
    const submitBtn = document.getElementById('auth-reg-submit');

    setFormError('auth-register-error', '');
    submitting = true;
    if (submitBtn) submitBtn.disabled = true;

    try {
      const res = await core.registerWithPassword({
        name: name,
        email: email,
        username: username,
        password: password,
        savePassword: savePassword,
        autoLogin: autoLogin
      });
      if (res && res.ok) {
        await refreshVaultCache();
        const disp = (res.account && res.account.name) || name;
        showToast(at('auth.toastRegistered', 'Аккаунт создан: {name}', { name: disp }), 'success');
        closeGate();
      } else {
        const errCode = res && res.errorCode;
        const errMsg = (res && res.error) || 'Не удалось создать аккаунт.';
        if (errCode === 'EMAIL_TAKEN' || errCode === 'INVALID_EMAIL') {
          setFieldState('auth-reg-email', 'invalid', errMsg);
          document.getElementById('auth-reg-email')?.focus();
        } else if (errCode === 'USERNAME_TAKEN' || errCode === 'INVALID_USERNAME') {
          setFieldState('auth-reg-username', 'invalid', errMsg);
          document.getElementById('auth-reg-username')?.focus();
        } else if (errCode === 'NICKNAME_SHORT' || errCode === 'INVALID_NAME') {
          setFieldState('auth-reg-name', 'invalid', errMsg);
          document.getElementById('auth-reg-name')?.focus();
        } else {
          setFormError('auth-register-error', errMsg);
        }
      }
    } catch (err) {
      setFormError('auth-register-error', (err && err.message) || 'Ошибка регистрации.');
    } finally {
      submitting = false;
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async function handleQuickSignIn(accountId) {
    const core = authCore();
    if (!core || !accountId) return;
    const autoLogin = getAutoLoginFromActiveForm();

    try {
      const res = await core.loginWithSavedAccount(accountId, { autoLogin: autoLogin });
      if (res && res.ok) {
        const disp = (res.account && res.account.name) || 'User';
        showToast(at('auth.toastLoggedIn', 'Вы вошли как {name}', { name: disp }), 'success');
        closeGate();
        return;
      }
      if (res && res.requiresPassword) {
        const acc = core.getAccountById ? core.getAccountById(accountId) : null;
        activeTab = 'login';
        prefillIdentifier = (acc && (acc.email || acc.username)) || '';
        renderGate();
        setFormError('auth-login-error', res.error || 'Для входа введите пароль этого аккаунта.');
        const pwInput = document.getElementById('auth-login-password');
        if (pwInput) pwInput.focus();
        return;
      }
      showToast((res && res.error) || 'Не удалось выполнить быстрый вход', 'error');
    } catch (err) {
      showToast((err && err.message) || 'Ошибка быстрого входа', 'error');
    }
  }

  async function handleForgetSavedAccount(accountId) {
    const core = authCore();
    if (!core || !accountId) return;
    const hadVault = hasVaultPasswordFor(accountId);
    try {
      if (core.removeSavedCredential) {
        await core.removeSavedCredential(accountId);
      }
      if (!hadVault && core.removeAccount) {
        await core.removeAccount(accountId, { deleteData: false });
      }
      await refreshVaultCache();
      updateSavedAccountsSectionInPlace();
      showToast(at('auth.toastForgotten', 'Сохранённые данные удалены'), 'info');
    } catch (_) {}
  }

  async function launchRealOAuth(provider, opts) {
    const core = authCore();
    if (!core) return { ok: false, fallbackRequired: true };
    const autoLogin = getAutoLoginFromActiveForm();

    try {
      if (provider === 'google' && typeof core.startRealGoogleOAuth === 'function') {
        const res = await core.startRealGoogleOAuth(opts || {});
        if (res && res.ok) {
          if (res.redirected) return res;
          if (res.profile && typeof core.completeProviderAuth === 'function') {
            const done = await core.completeProviderAuth('google', res.profile, { autoLogin: autoLogin });
            if (done && done.ok) {
              showToast(at('auth.toastLoggedIn', 'Вы вошли как {name}', { name: done.account.name }), 'success');
              closeGate();
              return done;
            }
          } else if (res.account) {
            showToast(at('auth.toastLoggedIn', 'Вы вошли как {name}', { name: res.account.name }), 'success');
            closeGate();
            return res;
          }
        }
        return res || { ok: false, fallbackRequired: true };
      }

      if (provider === 'apple' && typeof core.startRealAppleOAuth === 'function') {
        const res = await core.startRealAppleOAuth(opts || {});
        if (res && res.ok) {
          if (res.redirected) return res;
          if (res.profile && typeof core.completeProviderAuth === 'function') {
            const done = await core.completeProviderAuth('apple', res.profile, { autoLogin: autoLogin });
            if (done && done.ok) {
              showToast(at('auth.toastLoggedIn', 'Вы вошли как {name}', { name: done.account.name }), 'success');
              closeGate();
              return done;
            }
          } else if (res.account) {
            showToast(at('auth.toastLoggedIn', 'Вы вошли как {name}', { name: res.account.name }), 'success');
            closeGate();
            return res;
          }
        }
        return res || { ok: false, fallbackRequired: true };
      }
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : 'Ошибка OAuth', fallbackRequired: false };
    }

    return { ok: false, fallbackRequired: true };
  }

  async function handleDirectOAuthLaunch(provider, saveFromInline) {
    const core = authCore();
    if (!core) return;
    const inputId = provider === 'google' ? 'auth-inline-google-client-id' : 'auth-inline-apple-client-id';
    const inlineInput = document.getElementById(inputId);
    const inlineVal = inlineInput ? inlineInput.value.trim() : '';

    if (inlineVal && typeof core.saveProviderConfig === 'function') {
      if (provider === 'google') core.saveProviderConfig({ googleClientId: inlineVal });
      if (provider === 'apple') core.saveProviderConfig({ appleClientId: inlineVal });
    }

    const configured = typeof core.isRealProviderConfigured === 'function'
      ? Boolean(core.isRealProviderConfigured(provider))
      : Boolean(inlineVal);

    if (!configured) {
      const details = document.getElementById('auth-inline-oauth-setup');
      if (details) details.open = true;
      const hint = document.getElementById('auth-inline-oauth-hint');
      if (hint) {
        hint.classList.add('is-accent');
        hint.textContent = provider === 'google'
          ? 'Вставьте Google OAuth Client ID ниже — и кнопка сразу перенаправит на accounts.google.com.'
          : 'Вставьте Apple Services ID ниже — и кнопка сразу перенаправит на appleid.apple.com.';
      }
      if (inlineInput) {
        inlineInput.focus();
      }
      if (saveFromInline) {
        showToast(provider === 'google' ? 'Укажите Google Client ID' : 'Укажите Apple Services ID', 'warning');
      }
      return;
    }

    const res = await launchRealOAuth(provider, { preferRedirect: true });
    if (res && res.ok) return;

    // Fallback direct redirect via getGoogleOAuthRedirectUrl / getAppleOAuthRedirectUrl if available
    if (provider === 'google' && typeof core.getGoogleOAuthRedirectUrl === 'function') {
      const url = core.getGoogleOAuthRedirectUrl();
      if (url && /^https:\/\//i.test(url)) {
        window.location.assign(url);
        return;
      }
    }
    if (provider === 'apple' && typeof core.getAppleOAuthRedirectUrl === 'function') {
      const url = core.getAppleOAuthRedirectUrl();
      if (url && /^https:\/\//i.test(url)) {
        window.location.assign(url);
        return;
      }
    }

    if (res && res.error) {
      showToast(res.error, 'error');
    }
  }

  function handleTelegramRedirectClick() {
    const core = authCore();
    const botInput = document.getElementById('auth-tg-bot-input');
    const rawBot = botInput ? botInput.value.trim().replace(/^@+/, '') : '';
    const existingInfo = getTelegramBotInfoSafe();
    const effectiveBot = rawBot || (existingInfo && existingInfo.botUsername) || '';

    if (effectiveBot && /^[a-zA-Z0-9_]{3,64}$/.test(effectiveBot)) {
      if (core && typeof core.saveProviderConfig === 'function' && rawBot) {
        core.saveProviderConfig({ telegramBotUsername: effectiveBot });
      }
      const tgInfo = getTelegramBotInfoSafe(effectiveBot);
      const url = tgInfo.url || ('https://t.me/' + encodeURIComponent(effectiveBot) + '?start=laconio_auth_' + Date.now().toString(36));
      try {
        window.open(url, '_blank', 'noopener');
      } catch (_) {
        window.location.assign(url);
      }
      activeSheet = {
        provider: 'telegram',
        privateRelay: false,
        relayEmail: '',
        awaitingBot: true,
        botUsername: effectiveBot,
        botUrl: url,
        callbackUrl: tgInfo.callbackUrl || ''
      };
      renderSheetInPlace();
      showToast('Открыт Telegram-бот @' + effectiveBot, 'info');
      return;
    }

    // No bot attached yet: highlight the @bot_username field cleanly
    const botBox = document.getElementById('auth-tg-bot-box');
    const hint = document.getElementById('auth-tg-bot-hint');
    if (hint) {
      hint.textContent = 'Прикрепите @username вашего бота, чтобы кнопка вела прямо в него';
      hint.className = 'auth-field-hint is-accent';
    }
    if (botBox) {
      botBox.classList.remove('auth-field--pulse');
      void botBox.offsetWidth;
      botBox.classList.add('auth-field--pulse');
    }
    if (botInput) {
      botInput.focus();
    }
  }

  function handleCopyCallbackUrl(url) {
    if (!url) return;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(url).then(function () {
        showToast('Callback URL скопирован', 'success');
      }).catch(function () {
        showToast('Скопируйте URL вручную', 'info');
      });
    } else {
      showToast('Callback URL: ' + url, 'info');
    }
  }

  async function handleProviderClick(provider) {
    const core = authCore();
    if (!core) return;

    if (provider === 'google') {
      const isConfigured = typeof core.isRealProviderConfigured === 'function'
        ? Boolean(core.isRealProviderConfigured('google'))
        : false;
      if (isConfigured) {
        const res = await launchRealOAuth('google', {});
        if (res && res.ok) return;
        if (res && !res.fallbackRequired && res.error) {
          showToast(res.error, 'error');
          return;
        }
      }
      touchedFields.delete('auth-sheet-email');
      touchedFields.delete('auth-sheet-password');
      activeSheet = { provider: 'google', privateRelay: false, relayEmail: '' };
      renderSheetInPlace();
      return;
    }

    if (provider === 'apple') {
      const isConfigured = typeof core.isRealProviderConfigured === 'function'
        ? Boolean(core.isRealProviderConfigured('apple'))
        : false;
      if (isConfigured) {
        const res = await launchRealOAuth('apple', {});
        if (res && res.ok) return;
        if (res && !res.fallbackRequired && res.error) {
          showToast(res.error, 'error');
          return;
        }
      }
      touchedFields.delete('auth-sheet-email');
      touchedFields.delete('auth-sheet-password');
      activeSheet = { provider: 'apple', privateRelay: false, relayEmail: generatePrivateRelayEmail() };
      renderSheetInPlace();
      return;
    }

    if (provider === 'telegram') {
      touchedFields.delete('auth-sheet-tg-user');
      const tgInfo = getTelegramBotInfoSafe();
      if (tgInfo && tgInfo.configured && tgInfo.botUsername) {
        const botUrl = tgInfo.url;
        try {
          window.open(botUrl, '_blank', 'noopener');
        } catch (_) {}
        activeSheet = {
          provider: 'telegram',
          privateRelay: false,
          relayEmail: '',
          awaitingBot: true,
          botUsername: tgInfo.botUsername,
          botUrl: botUrl,
          callbackUrl: tgInfo.callbackUrl || ''
        };
        renderSheetInPlace();
        return;
      }
      activeSheet = {
        provider: 'telegram',
        privateRelay: false,
        relayEmail: '',
        awaitingBot: false,
        botUsername: '',
        botUrl: tgInfo ? tgInfo.url : 'https://t.me/',
        callbackUrl: tgInfo ? tgInfo.callbackUrl : ''
      };
      renderSheetInPlace();
    }
  }

  async function handleProviderSheetSubmit(e) {
    e.preventDefault();
    if (!activeSheet || submitting) return;
    const core = authCore();
    if (!core) return;

    const p = activeSheet.provider;
    const autoLogin = getAutoLoginFromActiveForm();
    const submitBtn = document.getElementById('auth-sheet-submit');

    if (p === 'google' || p === 'apple') {
      touchedFields.add('auth-sheet-email');
      touchedFields.add('auth-sheet-password');
      const emailOk = validateSheetEmailField({ force: true });
      const pwOk = validateSheetPasswordField({ force: true });

      if (!emailOk || !pwOk) {
        setFormError('auth-sheet-error', '');
        const firstInvalid = !emailOk
          ? document.getElementById('auth-sheet-email')
          : document.getElementById('auth-sheet-password');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const rawEmail = (document.getElementById('auth-sheet-email')?.value || '').trim().toLowerCase();
      const password = document.getElementById('auth-sheet-password')?.value || '';
      const privateRelay = p === 'apple' ? Boolean(document.getElementById('auth-apple-private-relay')?.checked) : false;
      const effectiveEmail = (p === 'apple' && privateRelay && !rawEmail)
        ? (activeSheet.relayEmail || generatePrivateRelayEmail())
        : rawEmail;

      setFormError('auth-sheet-error', '');
      submitting = true;
      if (submitBtn) submitBtn.disabled = true;

      try {
        let res = null;
        if (typeof core.authProviderWithEmailPassword === 'function') {
          res = await core.authProviderWithEmailPassword(p, {
            email: effectiveEmail,
            password: password,
            privateRelay: privateRelay,
            savePassword: true,
            autoLogin: autoLogin
          });
        } else if (typeof core.completeProviderAuth === 'function') {
          const emailPrefix = effectiveEmail.split('@')[0] || (p === 'google' ? 'Google User' : 'Apple User');
          const derivedName = emailPrefix.replace(/[._-]+/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); }).trim() || emailPrefix;
          res = await core.completeProviderAuth(p, {
            providerUid: p + '_' + effectiveEmail,
            email: effectiveEmail,
            name: derivedName,
            username: suggestUsernameLocal(emailPrefix),
            avatarColor: pickColor(effectiveEmail),
            privateRelay: privateRelay
          }, { autoLogin: autoLogin });
        }

        if (res && res.ok) {
          activeSheet = null;
          await refreshVaultCache();
          showToast(at('auth.toastLoggedIn', 'Вы вошли как {name}', { name: (res.account && res.account.name) || effectiveEmail }), 'success');
          closeGate();
        } else {
          const errCode = res && res.errorCode;
          const errMsg = (res && res.error) || 'Не удалось выполнить вход через ' + providerLabel(p);
          if (errCode === 'WRONG_PASSWORD' || errCode === 'PASSWORD_SHORT') {
            setFieldState('auth-sheet-password', 'invalid', errMsg);
            document.getElementById('auth-sheet-password')?.focus();
          } else if (errCode === 'INVALID_EMAIL') {
            setFieldState('auth-sheet-email', 'invalid', errMsg);
            document.getElementById('auth-sheet-email')?.focus();
          } else {
            setFormError('auth-sheet-error', errMsg);
          }
        }
      } catch (err) {
        setFormError('auth-sheet-error', (err && err.message) || 'Ошибка авторизации');
      } finally {
        submitting = false;
        if (submitBtn) submitBtn.disabled = false;
      }
      return;
    }

    if (p === 'telegram') {
      touchedFields.add('auth-sheet-tg-user');
      if (!validateSheetTgUserField({ force: true })) {
        document.getElementById('auth-sheet-tg-user')?.focus();
        return;
      }
      if (typeof core.completeProviderAuth !== 'function') return;

      const tgUser = (document.getElementById('auth-sheet-tg-user')?.value || '').trim().replace(/^@+/, '');
      const cleanHandle = tgUser.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 24);
      const payload = {
        providerUid: 'tg_' + cleanHandle.toLowerCase(),
        email: '',
        name: '@' + cleanHandle,
        username: cleanHandle,
        avatarColor: '#2aabee'
      };

      setFormError('auth-sheet-error', '');
      submitting = true;
      if (submitBtn) submitBtn.disabled = true;
      try {
        const res = await core.completeProviderAuth('telegram', payload, { autoLogin: autoLogin });
        if (res && res.ok) {
          activeSheet = null;
          await refreshVaultCache();
          showToast(at('auth.toastLoggedIn', 'Вы вошли как {name}', { name: (res.account && res.account.name) || payload.name }), 'success');
          closeGate();
        } else {
          setFormError('auth-sheet-error', (res && res.error) || 'Не удалось выполнить вход через Telegram');
        }
      } catch (err) {
        setFormError('auth-sheet-error', (err && err.message) || 'Ошибка авторизации');
      } finally {
        submitting = false;
        if (submitBtn) submitBtn.disabled = false;
      }
    }
  }

  async function handleImportLegacy() {
    const core = authCore();
    if (!core || typeof core.importLegacyProfileAccount !== 'function') return;
    try {
      const res = await core.importLegacyProfileAccount();
      if (res && res.ok) {
        await refreshVaultCache();
        showToast(at('auth.toastLoggedIn', 'Вы вошли как {name}', { name: (res.account && res.account.name) || 'Profile' }), 'success');
        closeGate();
      } else {
        showToast((res && res.error) || 'Не удалось импортировать профиль', 'error');
      }
    } catch (err) {
      showToast((err && err.message) || 'Ошибка импорта профиля', 'error');
    }
  }

  // --------------------------------------------------------------------------
  // OAuth Config Modal (z-index: 20150) — Works over Gate OR CRM
  // --------------------------------------------------------------------------
  function closeProviderConfigModal() {
    configModalOpen = false;
    const modal = document.getElementById(CONFIG_MODAL_ID);
    if (modal) modal.remove();
  }

  function openProviderConfigModal() {
    const core = authCore();
    const cfg = (core && typeof core.getProviderConfig === 'function')
      ? core.getProviderConfig()
      : { googleClientId: '', appleClientId: '', appleRedirectUri: '', telegramBotUsername: '', oauth2ProxyDetected: false };

    let modal = document.getElementById(CONFIG_MODAL_ID);
    if (modal) modal.remove();

    modal = document.createElement('div');
    modal.id = CONFIG_MODAL_ID;
    modal.className = 'auth-config-overlay';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', at('auth.providerConfigTitle', 'Настройка OAuth-провайдеров'));

    const defaultRedirect = window.location.protocol.startsWith('http')
      ? (window.location.origin + window.location.pathname)
      : 'https://crm.laconio.app/';

    modal.innerHTML =
      '<div class="auth-config-card">' +
        '<div class="auth-config-header">' +
          '<div>' +
            '<h2 class="auth-config-title">' + esc(at('auth.providerConfigTitle', 'Настройка OAuth-провайдеров')) + '</h2>' +
            '<p class="auth-config-sub">' + esc(at('auth.oauthModalSub', 'Укажите реальные ключи Google, Apple или Telegram Bot для продакшн-авторизации. Без ключей используется интерактивный локальный вход.')) + '</p>' +
          '</div>' +
          '<button type="button" class="auth-sheet-close" data-cfg-close="1" aria-label="Закрыть">' + closeSvg() + '</button>' +
        '</div>' +
        '<form id="auth-oauth-config-form" class="auth-config-body">' +
          '<div class="auth-config-status-row">' +
            '<span class="auth-config-pill ' + (cfg.googleClientId ? 'is-live' : '') + '">Google: ' + (cfg.googleClientId ? 'Client ID' : 'Локальный') + '</span>' +
            '<span class="auth-config-pill ' + (cfg.appleClientId ? 'is-live' : '') + '">Apple: ' + (cfg.appleClientId ? 'Services ID' : 'Локальный') + '</span>' +
            '<span class="auth-config-pill ' + (cfg.telegramBotUsername ? 'is-live' : '') + '">Telegram: ' + (cfg.telegramBotUsername ? '@' + esc(cfg.telegramBotUsername) : 'Локальный') + '</span>' +
            (cfg.oauth2ProxyDetected ? '<span class="auth-config-pill is-live">oauth2-proxy активен</span>' : '') +
          '</div>' +
          '<div class="auth-field">' +
            '<label class="auth-label" for="auth-cfg-google"><span>Google OAuth Client ID (GIS)</span></label>' +
            '<input id="auth-cfg-google" type="text" class="auth-input" value="' + esc(cfg.googleClientId || '') + '" placeholder="1234567890-xxxx.apps.googleusercontent.com" />' +
          '</div>' +
          '<div class="auth-field">' +
            '<label class="auth-label" for="auth-cfg-apple"><span>Apple Services ID (Sign in with Apple)</span></label>' +
            '<input id="auth-cfg-apple" type="text" class="auth-input" value="' + esc(cfg.appleClientId || '') + '" placeholder="com.laconio.crm.web" />' +
          '</div>' +
          '<div class="auth-field">' +
            '<label class="auth-label" for="auth-cfg-apple-uri"><span>Apple Redirect URI</span></label>' +
            '<input id="auth-cfg-apple-uri" type="url" class="auth-input" value="' + esc(cfg.appleRedirectUri || '') + '" placeholder="' + esc(defaultRedirect) + '" />' +
          '</div>' +
          '<div class="auth-field">' +
            '<label class="auth-label" for="auth-cfg-telegram"><span>Telegram Bot Username (без @)</span></label>' +
            '<input id="auth-cfg-telegram" type="text" class="auth-input" value="' + esc(cfg.telegramBotUsername || '') + '" placeholder="LaconioAuthBot" />' +
          '</div>' +
          '<div class="auth-config-actions">' +
            '<button type="button" class="auth-btn-secondary" data-cfg-close="1">' + esc(at('auth.oauthCancel', 'Отмена')) + '</button>' +
            '<button type="submit" class="auth-btn-primary-sm">' + esc(at('auth.oauthSave', 'Сохранить ключи')) + '</button>' +
          '</div>' +
        '</form>' +
      '</div>';

    document.body.appendChild(modal);
    configModalOpen = true;

    modal.addEventListener('click', function (ev) {
      if (ev.target === modal || ev.target.closest('[data-cfg-close]')) {
        closeProviderConfigModal();
      }
    });

    const form = modal.querySelector('#auth-oauth-config-form');
    if (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        if (core && typeof core.saveProviderConfig === 'function') {
          core.saveProviderConfig({
            googleClientId: (modal.querySelector('#auth-cfg-google')?.value || '').trim(),
            appleClientId: (modal.querySelector('#auth-cfg-apple')?.value || '').trim(),
            appleRedirectUri: (modal.querySelector('#auth-cfg-apple-uri')?.value || '').trim(),
            telegramBotUsername: (modal.querySelector('#auth-cfg-telegram')?.value || '').trim().replace(/^@/, '')
          });
        }
        showToast(at('auth.oauthSavedToast', 'Настройки OAuth сохранены'), 'success');
        closeProviderConfigModal();
        if (activeSheet) renderSheetInPlace();
      });
    }
  }

  // --------------------------------------------------------------------------
  // Profile Settings Bottom Section (#prof-auth-account-section)
  // CRITICAL: Every <button> MUST have type="button"!
  // --------------------------------------------------------------------------
  function describePolicyStatus(policy) {
    const p = policy || getPolicySafe();
    const timeoutLabels = {
      0: 'без автоматического выхода по неактивности',
      30: 'автоблокировка через 30 мин бездействия',
      120: 'автоблокировка через 2 часа бездействия',
      1440: 'автоблокировка через 24 часа бездействия'
    };
    const tDesc = timeoutLabels[Number(p.inactivityTimeoutMin) || 0] || timeoutLabels[0];
    if (p.autoLogin && p.persistenceMode === 'persistent') {
      return {
        isSessionOnly: false,
        text: 'Автовход активен: вы остаётесь в системе после закрытия браузера (' + tDesc + ').'
      };
    }
    if (!p.autoLogin) {
      return {
        isSessionOnly: true,
        text: 'Автовход отключён: при следующем открытии браузера потребуется вход (' + tDesc + ').'
      };
    }
    return {
      isSessionOnly: true,
      text: 'Сессия вкладки: вход действует до закрытия браузера (' + tDesc + ').'
    };
  }

  function renderProfileAccountSectionHtml() {
    const core = authCore();
    const accounts = getAccountsSafe();
    const currentId = core && typeof core.getCurrentAccountId === 'function' ? core.getCurrentAccountId() : null;
    const currentAcc = core && typeof core.getCurrentAccount === 'function' ? core.getCurrentAccount() : null;
    const policy = getPolicySafe();
    const statusInfo = describePolicyStatus(policy);
    const signedInCount = accounts.filter(function (a) { return a && a.signedInOnDevice; }).length;
    const vaultCount = vaultEntries.length;

    const appCtx = (window.LaconioApp && typeof window.LaconioApp.getContext === 'function')
      ? window.LaconioApp.getContext()
      : null;
    const liveStatus = (appCtx && appCtx.userProfile && appCtx.userProfile.status)
      || (currentAcc && currentAcc.status)
      || 'online';

    const accRowsHtml = accounts.length
      ? accounts.map(function (acc) {
        const isActive = acc.id === currentId;
        const prov = acc.provider || 'password';
        const accStatus = isActive ? liveStatus : (acc.status || 'online');
        const subParts = [
          acc.username ? '@' + acc.username : '',
          acc.email || ''
        ].filter(Boolean).join(' · ');
        const hasPw = hasVaultPasswordFor(acc.id);
        return (
          '<div class="auth-acc-row ' + (isActive ? 'is-active' : '') + '">' +
            '<div class="auth-acc-left">' +
              '<span class="auth-acc-avatar-wrap">' +
                '<span class="auth-acc-avatar" style="background:' + esc(acc.avatarColor || pickColor(acc.id)) + '">' + renderAvatarInner(acc, 16) + '</span>' +
                '<span class="auth-acc-status-dot st-' + esc(accStatus) + '"></span>' +
              '</span>' +
              '<div class="auth-acc-meta">' +
                '<div class="auth-acc-name-row">' +
                  '<span class="auth-acc-name">' + esc(acc.name || acc.username || 'User') + '</span>' +
                  (isActive ? '<span class="auth-active-pill">' + checkSvg() + '<span>' + esc(at('auth.profActiveBadge', 'Активен')) + '</span></span>' : '') +
                  '<span class="auth-provider-badge auth-provider-badge--' + esc(prov) + '">' + esc(providerLabel(prov)) + '</span>' +
                '</div>' +
                '<div class="auth-acc-sub">' +
                  esc(subParts || acc.id) +
                  (hasPw ? ' · 🔑 ' + esc(at('auth.savedPasswordBadge', 'Сохранён пароль')) : '') +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="auth-acc-actions">' +
              (!isActive
                ? '<button type="button" class="btn btn-xs auth-switch-acc-btn" data-auth-switch-id="' + esc(acc.id) + '">' + esc(at('auth.profSwitchBtn', 'Переключиться')) + '</button>'
                : '') +
              '<button type="button" class="auth-btn-icon-danger" data-auth-remove-id="' + esc(acc.id) + '" title="' + esc(at('auth.profRemoveTitle', 'Удалить аккаунт с устройства')) + '" aria-label="' + esc(at('auth.profRemoveTitle', 'Удалить аккаунт с устройства')) + '">' + trashSvg() + '</button>' +
            '</div>' +
          '</div>'
        );
      }).join('')
      : '<div class="auth-acc-empty">' + esc(at('auth.popoutNoAccounts', 'Нет сохранённых аккаунтов на этом устройстве.')) + '</div>';

    const curSummary = currentAcc
      ? ('Текущий аккаунт: ' + esc(currentAcc.name) + (currentAcc.username ? ' (@' + esc(currentAcc.username) + ')' : '') + ' · ' + esc(providerLabel(currentAcc.provider || 'password')))
      : esc(at('auth.profSignOutDesc', 'Текущая сессия будет завершена, локальные данные аккаунта сохранятся.'));

    const addAccountText = at('auth.profAddAccount', '+ Добавить аккаунт');
    const clearVaultText = at('auth.clearVault', 'Очистить сохранённые пароли') + ' (' + vaultCount + ')';

    return (
      '<div id="prof-auth-account-section" class="auth-profile-section">' +
        // Block 1: Switch Account & Account Management
        '<div class="auth-profile-group auth-profile-group--accounts">' +
          '<div class="auth-profile-group-head">' +
            '<div class="auth-profile-group-head-left">' +
              '<span class="auth-profile-group-icon auth-profile-group-icon--purple">' + manageAccountsSvg() + '</span>' +
              '<div class="auth-profile-group-heading">' +
                '<div class="auth-profile-group-title-wrap">' +
                  '<span class="auth-profile-group-title">' + esc(at('auth.profAccountsTitle', 'Сменить аккаунт и управление аккаунтами')) + '</span>' +
                  '<span class="auth-profile-count-pill">' + accounts.length + '</span>' +
                '</div>' +
                '<div class="auth-profile-group-sub">' + esc(at('auth.profAccountsDesc', 'Переключайтесь между профилями на этом устройстве в 1 клик или добавьте новый.')) + '</div>' +
              '</div>' +
            '</div>' +
            '<button type="button" id="prof-add-account-btn" class="btn btn-xs btn-primary auth-add-acc-btn">' + esc(addAccountText.indexOf('+') === 0 ? addAccountText : ('+ ' + addAccountText)) + '</button>' +
          '</div>' +
          '<div class="auth-acc-list">' + accRowsHtml + '</div>' +
        '</div>' +

        // Block 2: Auto-Login & Session Security Policy
        '<div class="auth-profile-group auth-profile-group--session">' +
          '<div class="auth-profile-group-head">' +
            '<div class="auth-profile-group-head-left">' +
              '<span class="auth-profile-group-icon auth-profile-group-icon--green">' + shieldLockSvg() + '</span>' +
              '<div class="auth-profile-group-heading">' +
                '<div class="auth-profile-group-title-wrap">' +
                  '<span class="auth-profile-group-title">' + esc(at('auth.profSessionTitle', 'Автоматический вход и сессия')) + '</span>' +
                '</div>' +
                '<div class="auth-profile-group-sub">' + esc(at('auth.profSessionDesc', 'Настройки автовхода, срока действия сессии и OAuth-провайдеров.')) + '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="auth-policy-row">' +
            '<div class="auth-policy-info">' +
              '<div class="auth-policy-title">' + esc(at('auth.profAutoLoginTitle', 'Автоматический вход')) + '</div>' +
              '<div class="auth-policy-desc">' + esc(at('auth.profAutoLoginDesc', 'Не выкидывать из аккаунта при перезагрузке и повторном открытии CRM')) + '</div>' +
            '</div>' +
            '<label class="cu-switch">' +
              '<input type="checkbox" id="prof-autologin-toggle" ' + (policy.autoLogin ? 'checked' : '') + ' />' +
              '<span class="cu-switch-track"></span>' +
            '</label>' +
          '</div>' +
          '<div class="auth-policy-row">' +
            '<div class="auth-policy-info">' +
              '<div class="auth-policy-title">' + esc(at('auth.profSessionModeTitle', 'Хранение сессии')) + '</div>' +
              '<div class="auth-policy-desc">' + esc(at('auth.profSessionModeDesc', 'Определяет, сохраняется ли вход после закрытия браузера')) + '</div>' +
            '</div>' +
            '<select id="prof-session-mode-select" class="auth-policy-select">' +
              '<option value="persistent" ' + (policy.persistenceMode === 'persistent' ? 'selected' : '') + '>' + esc(at('auth.profModePersistent', 'Оставаться в системе всегда')) + '</option>' +
              '<option value="session" ' + (policy.persistenceMode === 'session' ? 'selected' : '') + '>' + esc(at('auth.profModeSession', 'Выходить при закрытии браузера')) + '</option>' +
            '</select>' +
          '</div>' +
          '<div class="auth-policy-row">' +
            '<div class="auth-policy-info">' +
              '<div class="auth-policy-title">' + esc(at('auth.profTimeoutTitle', 'Таймаут неактивности')) + '</div>' +
              '<div class="auth-policy-desc">' + esc(at('auth.profTimeoutDesc', 'Автоматическая блокировка при отсутствии действий')) + '</div>' +
            '</div>' +
            '<select id="prof-inactivity-timeout-select" class="auth-policy-select">' +
              '<option value="0" ' + (Number(policy.inactivityTimeoutMin) === 0 ? 'selected' : '') + '>' + esc(at('auth.profTimeoutNever', 'Никогда (не выходить)')) + '</option>' +
              '<option value="30" ' + (Number(policy.inactivityTimeoutMin) === 30 ? 'selected' : '') + '>' + esc(at('auth.profTimeout30', 'Через 30 минут')) + '</option>' +
              '<option value="120" ' + (Number(policy.inactivityTimeoutMin) === 120 ? 'selected' : '') + '>' + esc(at('auth.profTimeout120', 'Через 2 часа')) + '</option>' +
              '<option value="1440" ' + (Number(policy.inactivityTimeoutMin) === 1440 ? 'selected' : '') + '>' + esc(at('auth.profTimeout1440', 'Через 24 часа')) + '</option>' +
            '</select>' +
          '</div>' +
          '<div id="prof-policy-status-hint" class="auth-policy-hint ' + (statusInfo.isSessionOnly ? 'is-session' : '') + '">' +
            '<span class="auth-policy-hint-dot"></span>' +
            '<span id="prof-policy-status-text">' + esc(statusInfo.text) + '</span>' +
          '</div>' +
          '<div class="auth-policy-utils">' +
            '<button type="button" id="prof-oauth-config-btn" class="btn btn-xs">' + settingsSvg() + '<span>' + esc(at('auth.profConfigureOAuth', 'Настроить Google / Apple / Telegram OAuth')) + '</span></button>' +
            '<button type="button" id="prof-clear-vault-btn" class="btn btn-xs">' + esc(clearVaultText) + '</button>' +
          '</div>' +
        '</div>' +

        // Block 3: Prominent Sign Out Action Block
        '<div class="auth-signout-bar">' +
          '<div class="auth-signout-left">' +
            '<span class="auth-signout-icon">' + signOutSvg() + '</span>' +
            '<div class="auth-signout-info">' +
              '<div class="auth-signout-title">' + esc(at('auth.profSignOutTitle', 'Выход из аккаунта')) + '</div>' +
              '<div class="auth-signout-desc">' + curSummary + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="auth-signout-actions">' +
            (signedInCount > 1
              ? '<button type="button" id="prof-signout-all-btn" class="btn btn-xs auth-btn-danger-outline">' + esc(at('auth.profSignOutAllBtn', 'Выйти из всех аккаунтов')) + '</button>'
              : '') +
            '<button type="button" id="prof-signout-btn" class="btn btn-xs auth-btn-danger">' + signOutSvg() + '<span>' + esc(at('auth.profSignOutBtn', 'Выйти из аккаунта')) + '</span></button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function refreshProfileSectionInDom() {
    const existing = document.getElementById('prof-auth-account-section');
    if (!existing || !existing.parentNode) return;
    const parent = existing.parentNode;
    const tmp = document.createElement('div');
    tmp.innerHTML = renderProfileAccountSectionHtml();
    if (tmp.firstElementChild) {
      existing.replaceWith(tmp.firstElementChild);
      bindProfileSectionEvents(parent);
    }
  }

  function bindProfileSectionEvents(containerEl) {
    const root = containerEl || document;
    const section = root.querySelector ? root.querySelector('#prof-auth-account-section') : document.getElementById('prof-auth-account-section');
    if (!section) return;

    // Async refresh of saved passwords count label
    refreshVaultCache().then(function () {
      const clearBtn = section.querySelector('#prof-clear-vault-btn');
      if (clearBtn) {
        clearBtn.textContent = at('auth.clearVault', 'Очистить сохранённые пароли') + ' (' + vaultEntries.length + ')';
      }
    });

    if (section.dataset.authBound === '1') return;
    section.dataset.authBound = '1';

    section.addEventListener('click', async function (ev) {
      const target = ev.target;
      if (!target || !target.closest) return;
      const core = authCore();

      if (target.closest('#prof-add-account-btn')) {
        ev.preventDefault();
        openGate({ mode: 'add-account' });
        return;
      }

      const switchBtn = target.closest('[data-auth-switch-id]');
      if (switchBtn && core) {
        ev.preventDefault();
        const accId = switchBtn.getAttribute('data-auth-switch-id');
        const res = await core.switchAccount(accId);
        if (res && res.ok) {
          showToast(at('auth.toastSwitched', 'Переключено на аккаунт {name}', { name: (res.account && res.account.name) || 'Account' }), 'success');
          refreshProfileSectionInDom();
        } else if (res && res.requiresPassword) {
          const acc = core.getAccountById ? core.getAccountById(accId) : null;
          openGate({
            mode: 'login',
            prefillIdentifier: (acc && (acc.email || acc.username)) || '',
            reason: res.error || 'Введите пароль для переключения на этот аккаунт'
          });
        } else {
          showToast((res && res.error) || 'Не удалось переключить аккаунт', 'error');
        }
        return;
      }

      const removeBtn = target.closest('[data-auth-remove-id]');
      if (removeBtn && core) {
        ev.preventDefault();
        const accId = removeBtn.getAttribute('data-auth-remove-id');
        const acc = core.getAccountById ? core.getAccountById(accId) : null;
        const label = (acc && (acc.name || acc.email || acc.username)) || accId;
        if (window.confirm('Удалить аккаунт «' + label + '» с этого устройства?')) {
          const res = await core.removeAccount(accId, { deleteData: false });
          await refreshVaultCache();
          if (res && res.signedOut) {
            showToast(at('auth.toastSignedOut', 'Вы вышли из аккаунта'), 'info');
          } else {
            showToast('Аккаунт удалён с устройства', 'info');
            refreshProfileSectionInDom();
          }
        }
        return;
      }

      if (target.closest('#prof-oauth-config-btn')) {
        ev.preventDefault();
        openProviderConfigModal();
        return;
      }

      if (target.closest('#prof-clear-vault-btn') && core) {
        ev.preventDefault();
        if (!vaultEntries.length) {
          showToast('Хранилище сохранённых паролей уже пусто', 'info');
          return;
        }
        if (window.confirm('Удалить все сохранённые пароли (' + vaultEntries.length + ') с этого устройства?')) {
          if (core.clearCredentialsVault) await core.clearCredentialsVault();
          await refreshVaultCache();
          showToast(at('auth.toastVaultCleared', 'Хранилище сохранённых паролей очищено'), 'info');
          refreshProfileSectionInDom();
        }
        return;
      }

      if (target.closest('#prof-signout-btn') && core) {
        ev.preventDefault();
        await core.signOut({ reason: 'user' });
        showToast(at('auth.toastSignedOut', 'Вы вышли из аккаунта'), 'info');
        return;
      }

      if (target.closest('#prof-signout-all-btn') && core) {
        ev.preventDefault();
        await core.signOut({ allAccounts: true, reason: 'user' });
        showToast(at('auth.toastSignedOut', 'Вы вышли из аккаунта'), 'info');
      }
    });

    section.addEventListener('change', function (ev) {
      const target = ev.target;
      if (!target) return;
      const core = authCore();
      if (!core || typeof core.setSessionPolicy !== 'function') return;

      if (target.id === 'prof-autologin-toggle') {
        const enabled = Boolean(target.checked);
        const res = core.setSessionPolicy({
          autoLogin: enabled,
          persistenceMode: enabled ? 'persistent' : 'session'
        });
        const newPolicy = (res && res.policy) || getPolicySafe();
        const modeSel = section.querySelector('#prof-session-mode-select');
        if (modeSel) modeSel.value = newPolicy.persistenceMode;
        updateProfilePolicyHint(section, newPolicy);
        showToast(at('auth.toastPolicySaved', 'Политика сессии обновлена'), 'success');
        return;
      }

      if (target.id === 'prof-session-mode-select') {
        const mode = target.value === 'session' ? 'session' : 'persistent';
        const res = core.setSessionPolicy({
          persistenceMode: mode,
          autoLogin: mode === 'persistent' ? true : getPolicySafe().autoLogin
        });
        const newPolicy = (res && res.policy) || getPolicySafe();
        const autoToggle = section.querySelector('#prof-autologin-toggle');
        if (autoToggle) autoToggle.checked = Boolean(newPolicy.autoLogin);
        updateProfilePolicyHint(section, newPolicy);
        showToast(at('auth.toastPolicySaved', 'Политика сессии обновлена'), 'success');
        return;
      }

      if (target.id === 'prof-inactivity-timeout-select') {
        const minutes = Number(target.value) || 0;
        const res = core.setSessionPolicy({ inactivityTimeoutMin: minutes });
        const newPolicy = (res && res.policy) || getPolicySafe();
        updateProfilePolicyHint(section, newPolicy);
        showToast(at('auth.toastPolicySaved', 'Политика сессии обновлена'), 'success');
      }
    });
  }

  function updateProfilePolicyHint(section, policy) {
    const info = describePolicyStatus(policy);
    const hintBox = section.querySelector('#prof-policy-status-hint');
    const hintText = section.querySelector('#prof-policy-status-text');
    if (hintBox) hintBox.classList.toggle('is-session', info.isSessionOnly);
    if (hintText) hintText.textContent = info.text;
  }

  // --------------------------------------------------------------------------
  // Discord-style Floating Footer Popout (#laconio-footer-popout)
  // --------------------------------------------------------------------------
  function getPopoutStatusItems() {
    return [
      { key: 'online', label: at('auth.statusOnline', 'Онлайн'), dotClass: 'st-online' },
      { key: 'dev', label: at('auth.statusDev', 'В разработке'), dotClass: 'st-dev' },
      { key: 'dnd', label: at('auth.statusDnd', 'Не беспокоить'), dotClass: 'st-dnd' },
      { key: 'offline', label: at('auth.statusInvisible', 'Невидимый'), dotClass: 'st-offline' }
    ];
  }

  function getPopoutProfileSnapshot() {
    const core = authCore();
    const currentAcc = core && typeof core.getCurrentAccount === 'function' ? core.getCurrentAccount() : null;
    const currentId = core && typeof core.getCurrentAccountId === 'function' ? core.getCurrentAccountId() : null;
    const appCtx = (window.LaconioApp && typeof window.LaconioApp.getContext === 'function')
      ? window.LaconioApp.getContext()
      : null;
    const curUser = appCtx && appCtx.currentUser ? appCtx.currentUser : null;
    const userProf = appCtx && appCtx.userProfile ? appCtx.userProfile : null;
    const isPrimary = !curUser || curUser.id === 'u-alexey';

    const name = (curUser && curUser.name) || (userProf && userProf.name) || (currentAcc && currentAcc.name) || 'Пользователь';
    const username = (curUser && curUser.username) || (userProf && userProf.username) || (currentAcc && currentAcc.username) || '';
    const email = (currentAcc && currentAcc.email) || (userProf && userProf.email) || '';
    const title = (curUser && curUser.title) || (userProf && userProf.title) || (currentAcc && currentAcc.title) || '';
    const bio = (curUser && curUser.bio) || (userProf && userProf.bio) || (currentAcc && currentAcc.bio) || '';
    const status = (isPrimary && userProf && userProf.status)
      || (curUser && curUser.status)
      || (currentAcc && currentAcc.status)
      || 'online';
    const provider = (currentAcc && currentAcc.provider) || 'password';
    const avatarColor = (isPrimary && userProf && userProf.avatarColor)
      || (curUser && curUser.avatarColor)
      || (currentAcc && currentAcc.avatarColor)
      || pickColor(currentId || name);
    const avatarSource = Object.assign(
      {},
      currentAcc || {},
      curUser || {},
      isPrimary && userProf ? userProf : {}
    );
    avatarSource.avatarColor = avatarColor;
    avatarSource.initials = avatarSource.initials || getInitials(name, username);

    return {
      accountId: currentId,
      name: name,
      username: username,
      email: email,
      title: title,
      bio: bio,
      status: status,
      provider: provider,
      avatarColor: avatarColor,
      avatarSource: avatarSource
    };
  }

  function renderFooterPopoutHtml() {
    const snap = getPopoutProfileSnapshot();
    const accounts = getAccountsSafe();
    const statuses = getPopoutStatusItems();
    const snippet = snap.title || snap.bio || '';
    const accCount = accounts.length;

    const statusBtnsHtml = statuses.map(function (st) {
      const isCurrent = snap.status === st.key;
      return (
        '<button type="button" class="auth-popout-status-pill ' + (isCurrent ? 'is-active' : '') + '" data-popout-status="' + esc(st.key) + '" aria-pressed="' + (isCurrent ? 'true' : 'false') + '">' +
          '<span class="auth-popout-status-dot ' + esc(st.dotClass) + '"></span>' +
          '<span class="auth-popout-status-text">' + esc(st.label) + '</span>' +
        '</button>'
      );
    }).join('');

    const switcherRowsHtml = accounts.length
      ? accounts.map(function (acc) {
        const isActive = acc.id === snap.accountId;
        const prov = acc.provider || 'password';
        const subLine = [
          acc.username ? '@' + acc.username : '',
          acc.email || ''
        ].filter(Boolean).join(' · ');
        const avatarBg = acc.avatarColor || pickColor(acc.id);
        return (
          '<button type="button" class="auth-popout-acc-item ' + (isActive ? 'is-active' : '') + '" ' +
            (isActive ? 'data-popout-active-id="' + esc(acc.id) + '" aria-current="true"' : 'data-popout-switch-id="' + esc(acc.id) + '"') +
          '>' +
            '<span class="auth-popout-acc-avatar" style="background:' + esc(avatarBg) + '">' + renderAvatarInner(acc, 14) + '</span>' +
            '<span class="auth-popout-acc-info">' +
              '<span class="auth-popout-acc-top">' +
                '<span class="auth-popout-acc-name">' + esc(acc.name || acc.username || 'User') + '</span>' +
                '<span class="auth-provider-badge auth-provider-badge--' + esc(prov) + '">' + esc(providerLabel(prov)) + '</span>' +
              '</span>' +
              '<span class="auth-popout-acc-sub">' + esc(subLine || acc.id) + '</span>' +
            '</span>' +
            (isActive
              ? '<span class="auth-popout-acc-check" title="' + esc(at('auth.popoutActiveHint', 'Текущий')) + '">' + checkSvg() + '</span>'
              : '<span class="auth-popout-acc-switch-arrow">' + chevronRightSvg() + '</span>') +
          '</button>'
        );
      }).join('')
      : '<div class="auth-popout-acc-empty">' + esc(at('auth.popoutNoAccounts', 'На устройстве пока только текущий профиль')) + '</div>';

    return (
      '<div class="auth-popout-banner" style="background:linear-gradient(135deg, ' + esc(snap.avatarColor) + ' 0%, var(--cu-purple, #5f55ee) 100%)">' +
        '<span class="auth-popout-banner-sheen"></span>' +
      '</div>' +
      '<div class="auth-popout-body">' +
        '<div class="auth-popout-avatar-row">' +
          '<div class="auth-popout-avatar-wrap">' +
            '<span class="auth-popout-avatar" style="background:' + esc(snap.avatarColor) + '">' + renderAvatarInner(snap.avatarSource, 24) + '</span>' +
            '<span class="auth-popout-avatar-status st-' + esc(snap.status) + '"></span>' +
          '</div>' +
          '<span class="auth-provider-badge auth-provider-badge--' + esc(snap.provider) + ' auth-popout-provider-pill">' + esc(providerLabel(snap.provider)) + '</span>' +
        '</div>' +

        '<div class="auth-popout-identity">' +
          '<div class="auth-popout-name">' + esc(snap.name) + '</div>' +
          '<div class="auth-popout-handle-row">' +
            (snap.username ? '<span class="auth-popout-username mono">@' + esc(snap.username) + '</span>' : '') +
            (snap.username && snap.email ? '<span class="auth-popout-dot-sep">·</span>' : '') +
            (snap.email ? '<span class="auth-popout-email">' + esc(snap.email) + '</span>' : '') +
          '</div>' +
          (snippet ? '<div class="auth-popout-bio">' + esc(snippet) + '</div>' : '') +
        '</div>' +

        '<div class="auth-popout-section auth-popout-status-section">' +
          '<div class="auth-popout-section-label">' + esc(at('auth.popoutStatusLabel', 'Статус')) + '</div>' +
          '<div class="auth-popout-status-grid">' + statusBtnsHtml + '</div>' +
        '</div>' +

        '<div class="auth-popout-menu">' +
          '<button type="button" class="auth-popout-menu-item" data-popout-edit-profile="1">' +
            '<span class="auth-popout-menu-icon">' + editProfileSvg() + '</span>' +
            '<span class="auth-popout-menu-label">' + esc(at('auth.popoutEditProfile', 'Редактировать профиль')) + '</span>' +
          '</button>' +

          '<div class="auth-popout-switcher-block ' + (footerPopoutSwitcherOpen ? 'is-open' : '') + '">' +
            '<button type="button" class="auth-popout-menu-item auth-popout-switcher-trigger" data-popout-toggle-switcher="1" aria-expanded="' + (footerPopoutSwitcherOpen ? 'true' : 'false') + '">' +
              '<span class="auth-popout-menu-icon">' + switchUsersSvg() + '</span>' +
              '<span class="auth-popout-menu-label">' + esc(at('auth.popoutSwitchAccount', 'Сменить аккаунт')) + '</span>' +
              '<span class="auth-popout-menu-right">' +
                (accCount > 0 ? '<span class="auth-popout-count-badge">' + accCount + '</span>' : '') +
                '<span class="auth-popout-chevron">' + chevronRightSvg() + '</span>' +
              '</span>' +
            '</button>' +
            (footerPopoutSwitcherOpen
              ? '<div class="auth-popout-switcher-panel">' +
                  '<div class="auth-popout-acc-list">' + switcherRowsHtml + '</div>' +
                  '<button type="button" class="auth-popout-add-btn" data-popout-add-account="1">' +
                    plusSvg() +
                    '<span>' + esc(at('auth.popoutAddAccount', '+ Добавить аккаунт').replace(/^\+\s*/, '')) + '</span>' +
                  '</button>' +
                '</div>'
              : '') +
          '</div>' +

          '<button type="button" class="auth-popout-menu-item" data-popout-manage-accounts="1">' +
            '<span class="auth-popout-menu-icon">' + manageAccountsSvg() + '</span>' +
            '<span class="auth-popout-menu-label">' + esc(at('auth.popoutManageAccounts', 'Управление аккаунтами')) + '</span>' +
          '</button>' +

          '<div class="auth-popout-divider" role="separator"></div>' +

          '<button type="button" class="auth-popout-menu-item auth-popout-menu-item--danger" data-popout-signout="1">' +
            '<span class="auth-popout-menu-icon">' + signOutSvg() + '</span>' +
            '<span class="auth-popout-menu-label">' + esc(at('auth.popoutSignOut', 'Выйти из аккаунта')) + '</span>' +
          '</button>' +
        '</div>' +
      '</div>'
    );
  }

  function isVisibleAnchorRect(el) {
    if (!el || typeof el.getBoundingClientRect !== 'function') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function resolveFooterPopoutAnchor(anchorEl) {
    if (anchorEl && isVisibleAnchorRect(anchorEl)) {
      const parentFooter = anchorEl.closest ? anchorEl.closest('#sidebar-user-footer') : null;
      if (parentFooter && isVisibleAnchorRect(parentFooter) && parentFooter.getBoundingClientRect().width >= 90) {
        return parentFooter;
      }
      return anchorEl;
    }

    const sidebarFooter = document.getElementById('sidebar-user-footer');
    if (sidebarFooter && isVisibleAnchorRect(sidebarFooter)) {
      return sidebarFooter;
    }

    const railBtn = document.querySelector('#cu-global-rail [data-footer-popout-toggle]');
    if (railBtn && isVisibleAnchorRect(railBtn)) {
      return railBtn;
    }

    const anyToggle = document.querySelectorAll('[data-footer-popout-toggle]');
    for (let i = 0; i < anyToggle.length; i++) {
      if (isVisibleAnchorRect(anyToggle[i])) return anyToggle[i];
    }

    return anchorEl || sidebarFooter || railBtn || null;
  }

  function syncFooterPopoutAriaExpanded(isOpen, activeAnchor) {
    const btns = document.querySelectorAll('[data-footer-popout-toggle]');
    btns.forEach(function (btn) {
      if (!isOpen) {
        btn.setAttribute('aria-expanded', 'false');
        return;
      }
      const matches = !activeAnchor
        || btn === activeAnchor
        || (activeAnchor.contains && activeAnchor.contains(btn))
        || (btn.contains && btn.contains(activeAnchor));
      btn.setAttribute('aria-expanded', matches ? 'true' : 'false');
    });
  }

  function positionFooterPopout(popoutEl, anchorEl) {
    const el = popoutEl || document.getElementById(FOOTER_POPOUT_ID);
    if (!el || el.classList.contains('hidden')) return;
    const anchor = resolveFooterPopoutAnchor(anchorEl || footerPopoutAnchor);
    const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
    const vh = window.innerHeight || document.documentElement.clientHeight || 800;
    const margin = 8;
    const gap = 8;

    // Reset max-height before measuring so content height is accurate
    el.style.maxHeight = Math.max(220, vh - margin * 2) + 'px';

    const popRect = el.getBoundingClientRect();
    const popW = popRect.width || Math.min(304, vw - margin * 2);
    const popH = popRect.height || 360;

    let left = margin;
    let top = vh - popH - margin;
    let isRailAnchored = false;

    if (anchor && typeof anchor.getBoundingClientRect === 'function') {
      const aRect = anchor.getBoundingClientRect();
      if (aRect.width > 0 || aRect.height > 0) {
        const railEl = anchor.closest ? anchor.closest('#cu-global-rail') : null;
        const insideRail = Boolean(railEl);
        isRailAnchored = aRect.width < 90 || insideRail;

        if (isRailAnchored) {
          // Anchored to narrow ClickUp Global Nav Rail button: open cleanly outside rail border, bottom-aligned
          const railRight = railEl && typeof railEl.getBoundingClientRect === 'function'
            ? railEl.getBoundingClientRect().right
            : aRect.right;
          left = Math.max(aRect.right, railRight) + gap;
          top = aRect.bottom - popH;
        } else {
          // Anchored to wide Secondary Sidebar footer: open cleanly ABOVE it
          left = aRect.left;
          top = aRect.top - popH - gap;
        }

        // Clamp safely inside viewport margins
        if (left + popW > vw - margin) {
          left = vw - popW - margin;
        }
        if (left < margin) {
          left = margin;
        }
        if (top < margin) {
          top = margin;
        }
      }
    }

    if (top + popH > vh - margin) {
      top = Math.max(margin, vh - popH - margin);
    }

    el.classList.toggle('is-rail-anchored', isRailAnchored);
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
  }

  function renderFooterPopoutInPlace() {
    if (!footerPopoutOpen) return;
    const el = document.getElementById(FOOTER_POPOUT_ID);
    if (!el) return;
    el.innerHTML = renderFooterPopoutHtml();
    positionFooterPopout(el, footerPopoutAnchor);
  }

  function ensureFooterPopoutElement() {
    let el = document.getElementById(FOOTER_POPOUT_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = FOOTER_POPOUT_ID;
      el.className = 'auth-footer-popout hidden';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-label', 'Профиль и переключение аккаунтов');
      document.body.appendChild(el);
    }

    if (el.dataset.popoutBound !== '1') {
      el.dataset.popoutBound = '1';
      el.addEventListener('click', async function (ev) {
        const target = ev.target;
        if (!target || !target.closest) return;
        const core = authCore();

        // 1. Quick Status Selection
        const statusBtn = target.closest('[data-popout-status]');
        if (statusBtn) {
          ev.preventDefault();
          const statusKey = statusBtn.getAttribute('data-popout-status');
          if (statusKey) {
            if (window.LaconioApp && typeof window.LaconioApp.setUserStatus === 'function') {
              window.LaconioApp.setUserStatus(statusKey);
            } else if (core && typeof core.updateActiveAccountProfile === 'function') {
              core.updateActiveAccountProfile({ status: statusKey });
            }
            // Instant visual feedback inside popout
            el.querySelectorAll('[data-popout-status]').forEach(function (btn) {
              const active = btn.getAttribute('data-popout-status') === statusKey;
              btn.classList.toggle('is-active', active);
              btn.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
            const avatarDot = el.querySelector('.auth-popout-avatar-status');
            if (avatarDot) {
              avatarDot.className = 'auth-popout-avatar-status st-' + statusKey;
            }
          }
          return;
        }

        // 2. Edit Profile -> closes popout & opens Profile Settings
        if (target.closest('[data-popout-edit-profile]')) {
          ev.preventDefault();
          closeFooterPopout();
          if (window.LaconioApp && typeof window.LaconioApp.openProfileModal === 'function') {
            window.LaconioApp.openProfileModal('profile');
          }
          return;
        }

        // 3. Toggle inline Account Switcher
        if (target.closest('[data-popout-toggle-switcher]')) {
          ev.preventDefault();
          footerPopoutSwitcherOpen = !footerPopoutSwitcherOpen;
          renderFooterPopoutInPlace();
          return;
        }

        // 4. 1-click Switch Account
        const switchBtn = target.closest('[data-popout-switch-id]');
        if (switchBtn && core && typeof core.switchAccount === 'function') {
          ev.preventDefault();
          const accId = switchBtn.getAttribute('data-popout-switch-id');
          const res = await core.switchAccount(accId);
          if (res && res.ok) {
            closeFooterPopout();
            showToast(at('auth.toastSwitched', 'Переключено на аккаунт {name}', { name: (res.account && res.account.name) || 'Account' }), 'success');
            refreshProfileSectionInDom();
          } else if (res && res.requiresPassword) {
            const acc = core.getAccountById ? core.getAccountById(accId) : null;
            closeFooterPopout();
            openGate({
              mode: 'login',
              prefillIdentifier: (acc && (acc.email || acc.username)) || '',
              reason: res.error || 'Введите пароль для переключения на этот аккаунт'
            });
          } else {
            showToast((res && res.error) || 'Не удалось переключить аккаунт', 'error');
          }
          return;
        }

        // 5. Add Account -> closes popout & opens Auth Gate in add-account mode
        if (target.closest('[data-popout-add-account]')) {
          ev.preventDefault();
          closeFooterPopout();
          openGate({ mode: 'add-account' });
          return;
        }

        // 6. Manage Accounts -> closes popout & scrolls directly to #prof-auth-account-section
        if (target.closest('[data-popout-manage-accounts]')) {
          ev.preventDefault();
          closeFooterPopout();
          if (window.LaconioApp && typeof window.LaconioApp.openProfileModal === 'function') {
            window.LaconioApp.openProfileModal('profile', { scrollToAccounts: true });
          }
          return;
        }

        // 7. Sign Out -> closes popout & calls LaconioAuth.signOut()
        if (target.closest('[data-popout-signout]')) {
          ev.preventDefault();
          closeFooterPopout();
          if (core && typeof core.signOut === 'function') {
            await core.signOut({ reason: 'user' });
            showToast(at('auth.toastSignedOut', 'Вы вышли из аккаунта'), 'info');
          }
        }
      });
    }

    return el;
  }

  function bindFooterPopoutGlobalListeners() {
    if (footerPopoutGlobalBound) return;
    footerPopoutGlobalBound = true;

    document.addEventListener('mousedown', function (ev) {
      if (!footerPopoutOpen) return;
      const target = ev.target;
      if (!target || !target.closest) return;
      if (target.closest('#' + FOOTER_POPOUT_ID)) return;
      // Let toggleFooterPopout() handle clicks on the profile toggle trigger cleanly
      if (target.closest('[data-footer-popout-toggle]')) return;
      closeFooterPopout();
    });

    window.addEventListener('resize', function () {
      if (footerPopoutOpen) {
        positionFooterPopout(null, footerPopoutAnchor);
      }
    });
  }

  function openFooterPopout(anchorEl) {
    if (!inited) init();
    bindFooterPopoutGlobalListeners();

    footerPopoutAnchor = resolveFooterPopoutAnchor(anchorEl);
    footerPopoutOpen = true;
    footerPopoutSwitcherOpen = false;

    const el = ensureFooterPopoutElement();
    el.innerHTML = renderFooterPopoutHtml();
    el.classList.remove('hidden');
    el.classList.remove('is-open');

    positionFooterPopout(el, footerPopoutAnchor);

    // Trigger pop-in transition cleanly
    requestAnimationFrame(function () {
      if (footerPopoutOpen && el) {
        el.classList.add('is-open');
        positionFooterPopout(el, footerPopoutAnchor);
      }
    });

    syncFooterPopoutAriaExpanded(true, footerPopoutAnchor);
  }

  function closeFooterPopout() {
    footerPopoutOpen = false;
    footerPopoutSwitcherOpen = false;
    const el = document.getElementById(FOOTER_POPOUT_ID);
    if (el) {
      el.classList.remove('is-open');
      el.classList.remove('is-rail-anchored');
      el.classList.add('hidden');
      el.innerHTML = '';
    }
    syncFooterPopoutAriaExpanded(false, null);
  }

  function toggleFooterPopout(anchorEl) {
    const resolved = resolveFooterPopoutAnchor(anchorEl);
    if (footerPopoutOpen) {
      if (resolved && footerPopoutAnchor && resolved !== footerPopoutAnchor) {
        openFooterPopout(resolved);
        return;
      }
      closeFooterPopout();
    } else {
      openFooterPopout(resolved);
    }
  }

  // --------------------------------------------------------------------------
  // Delegated Listeners on #laconio-auth-gate & Global Esc
  // --------------------------------------------------------------------------
  function bindGateListenersOnce(gateEl) {
    if (gateEl.dataset.authUiBound === '1') return;
    gateEl.dataset.authUiBound = '1';

    gateEl.addEventListener('click', function (ev) {
      const target = ev.target;
      if (!target || !target.closest) return;

      // Close provider sheet on overlay click or close button
      const sheetOverlay = target.id === 'auth-provider-sheet' ? target : null;
      if (sheetOverlay || target.closest('[data-auth-close-sheet]')) {
        activeSheet = null;
        renderSheetInPlace();
        return;
      }

      // Back to CRM button (add-account mode)
      if (target.closest('#auth-gate-back-btn')) {
        closeGate();
        return;
      }

      // Language pill
      const langBtn = target.closest('[data-auth-lang]');
      if (langBtn) {
        const code = langBtn.getAttribute('data-auth-lang');
        if (code === 'ru' || code === 'uk' || code === 'en') {
          currentLang = code;
          try { localStorage.setItem('crm_laconio_auth_lang_v1', code); } catch (_) {}
          renderGate();
        }
        return;
      }

      // Login / Register tab switch
      const tabBtn = target.closest('[data-auth-tab]');
      if (tabBtn) {
        const tab = tabBtn.getAttribute('data-auth-tab');
        if ((tab === 'login' || tab === 'register') && tab !== activeTab) {
          activeTab = tab;
          touchedFields.clear();
          passwordAutofilledFromVault = false;
          renderGate();
        }
        return;
      }

      // Show / Hide password toggle
      const eyeBtn = target.closest('[data-auth-toggle-pw]');
      if (eyeBtn) {
        const inputId = eyeBtn.getAttribute('data-auth-toggle-pw');
        const input = document.getElementById(inputId);
        if (input) {
          const showing = input.type === 'text';
          input.type = showing ? 'password' : 'text';
          eyeBtn.innerHTML = eyeSvg(!showing);
        }
        return;
      }

      // Import legacy v0.14 profile
      if (target.closest('[data-auth-import-legacy]')) {
        handleImportLegacy();
        return;
      }

      // Forget saved account
      const forgetBtn = target.closest('[data-auth-forget-id]');
      if (forgetBtn) {
        ev.stopPropagation();
        handleForgetSavedAccount(forgetBtn.getAttribute('data-auth-forget-id'));
        return;
      }

      // 1-click quick sign-in from Saved Accounts rail
      const quickBtn = target.closest('[data-auth-quick-id]');
      if (quickBtn) {
        handleQuickSignIn(quickBtn.getAttribute('data-auth-quick-id'));
        return;
      }

      // 1-click sign-in from linked provider account inside Sheet
      const sheetQuickBtn = target.closest('[data-auth-sheet-quick-id]');
      if (sheetQuickBtn) {
        handleQuickSignIn(sheetQuickBtn.getAttribute('data-auth-sheet-quick-id'));
        return;
      }

      // Google / Apple direct OAuth button inside Sheet
      const directOAuthBtn = target.closest('[data-auth-direct-oauth]');
      if (directOAuthBtn) {
        handleDirectOAuthLaunch(directOAuthBtn.getAttribute('data-auth-direct-oauth'), false);
        return;
      }

      // Save inline Client ID & launch OAuth
      const saveInlineOAuthBtn = target.closest('[data-auth-save-inline-oauth]');
      if (saveInlineOAuthBtn) {
        handleDirectOAuthLaunch(saveInlineOAuthBtn.getAttribute('data-auth-save-inline-oauth'), true);
        return;
      }

      // Telegram Bot Redirect button inside Sheet
      if (target.closest('[data-auth-tg-redirect]')) {
        handleTelegramRedirectClick();
        return;
      }

      // Copy Telegram Callback URL
      const copyCbBtn = target.closest('[data-auth-copy-callback]');
      if (copyCbBtn) {
        handleCopyCallbackUrl(copyCbBtn.getAttribute('data-auth-copy-callback'));
        return;
      }

      // Google / Apple / Telegram buttons
      const provBtn = target.closest('[data-auth-provider]');
      if (provBtn) {
        handleProviderClick(provBtn.getAttribute('data-auth-provider'));
        return;
      }

      // Configure OAuth modal trigger
      if (target.closest('[data-auth-open-config]') || target.closest('#auth-provider-config-btn')) {
        openProviderConfigModal();
      }
    });

    gateEl.addEventListener('submit', function (ev) {
      if (ev.target && ev.target.id === 'auth-login-form') {
        handleLoginSubmit(ev);
      } else if (ev.target && ev.target.id === 'auth-register-form') {
        handleRegisterSubmit(ev);
      } else if (ev.target && ev.target.id === 'auth-provider-sheet-form') {
        handleProviderSheetSubmit(ev);
      }
    });

    gateEl.addEventListener('input', function (ev) {
      const t = ev.target;
      if (!t || !t.id) return;

      if (t.id === 'auth-login-identifier') {
        setFormError('auth-login-error', '');
        validateLoginIdentifierField({ force: false });
        maybeAutofillPasswordForIdentifier(t.value);
        return;
      }

      if (t.id === 'auth-login-password') {
        setFormError('auth-login-error', '');
        passwordAutofilledFromVault = false;
        const tag = document.getElementById('auth-login-autofill-tag');
        if (tag) tag.style.display = 'none';
        validateLoginPasswordField({ force: false });
        return;
      }

      if (t.id === 'auth-reg-name') {
        setFormError('auth-register-error', '');
        if (t.value.length > 0) touchedFields.add('auth-reg-name');
        validateRegNameField({ force: false });
        return;
      }

      if (t.id === 'auth-reg-username') {
        setFormError('auth-register-error', '');
        if (t.value.length > 0) touchedFields.add('auth-reg-username');
        validateRegUsernameField({ force: false });
        return;
      }

      if (t.id === 'auth-reg-email') {
        setFormError('auth-register-error', '');
        if (t.value.length > 0) touchedFields.add('auth-reg-email');
        validateRegEmailField({ force: false });
        return;
      }

      if (t.id === 'auth-reg-password') {
        setFormError('auth-register-error', '');
        if (t.value.length > 0) touchedFields.add('auth-reg-password');
        validateRegPasswordField({ force: false });
        const confirmEl = document.getElementById('auth-reg-password-confirm');
        if (confirmEl && (confirmEl.value.length > 0 || touchedFields.has('auth-reg-password-confirm'))) {
          validateRegPasswordConfirmField({ force: true });
        }
        return;
      }

      if (t.id === 'auth-reg-password-confirm') {
        setFormError('auth-register-error', '');
        if (t.value.length > 0) touchedFields.add('auth-reg-password-confirm');
        validateRegPasswordConfirmField({ force: false });
        return;
      }

      if (t.id === 'auth-sheet-email') {
        setFormError('auth-sheet-error', '');
        if (t.value.length > 0) touchedFields.add('auth-sheet-email');
        validateSheetEmailField({ force: false });
        return;
      }

      if (t.id === 'auth-sheet-password') {
        setFormError('auth-sheet-error', '');
        if (t.value.length > 0) touchedFields.add('auth-sheet-password');
        validateSheetPasswordField({ force: false });
        return;
      }

      if (t.id === 'auth-sheet-tg-user') {
        setFormError('auth-sheet-error', '');
        if (t.value.length > 0) touchedFields.add('auth-sheet-tg-user');
        validateSheetTgUserField({ force: false });
        return;
      }

      if (t.id === 'auth-tg-bot-input') {
        const clean = t.value.trim().replace(/^@+/, '');
        const link = gateEl.querySelector('.auth-tg-direct-link');
        if (link) {
          link.href = clean ? ('https://t.me/' + encodeURIComponent(clean)) : 'https://t.me/';
        }
      }
    });

    gateEl.addEventListener('focusout', function (ev) {
      const t = ev.target;
      if (!t || !t.id) return;

      if (t.id === 'auth-reg-name') {
        touchedFields.add('auth-reg-name');
        validateRegNameField({ force: true });
        return;
      }
      if (t.id === 'auth-reg-username') {
        touchedFields.add('auth-reg-username');
        validateRegUsernameField({ force: true });
        return;
      }
      if (t.id === 'auth-reg-email') {
        touchedFields.add('auth-reg-email');
        validateRegEmailField({ force: true });
        return;
      }
      if (t.id === 'auth-reg-password') {
        touchedFields.add('auth-reg-password');
        validateRegPasswordField({ force: true });
        const confirmEl = document.getElementById('auth-reg-password-confirm');
        if (confirmEl && (confirmEl.value.length > 0 || touchedFields.has('auth-reg-password-confirm'))) {
          validateRegPasswordConfirmField({ force: true });
        }
        return;
      }
      if (t.id === 'auth-reg-password-confirm') {
        touchedFields.add('auth-reg-password-confirm');
        validateRegPasswordConfirmField({ force: true });
        return;
      }
      if (t.id === 'auth-sheet-email') {
        touchedFields.add('auth-sheet-email');
        validateSheetEmailField({ force: true });
        return;
      }
      if (t.id === 'auth-sheet-password') {
        touchedFields.add('auth-sheet-password');
        validateSheetPasswordField({ force: true });
        return;
      }
      if (t.id === 'auth-sheet-tg-user') {
        touchedFields.add('auth-sheet-tg-user');
        validateSheetTgUserField({ force: true });
      }
    });

    gateEl.addEventListener('change', function (ev) {
      const t = ev.target;
      if (!t) return;
      if (t.id === 'auth-apple-private-relay' && activeSheet && activeSheet.provider === 'apple') {
        activeSheet.privateRelay = Boolean(t.checked);
        if (!activeSheet.relayEmail) activeSheet.relayEmail = generatePrivateRelayEmail();
        const preview = document.getElementById('auth-apple-relay-preview');
        const emailInput = document.getElementById('auth-sheet-email');
        if (preview) {
          preview.textContent = activeSheet.relayEmail;
          preview.style.display = activeSheet.privateRelay ? 'block' : 'none';
        }
        if (emailInput) {
          if (activeSheet.privateRelay) emailInput.removeAttribute('required');
          else emailInput.setAttribute('required', 'required');
        }
        validateSheetEmailField({ force: false });
      }
    });
  }

  // --------------------------------------------------------------------------
  // Public Lifecycle API
  // --------------------------------------------------------------------------
  function init() {
    if (inited) return;
    inited = true;

    const gateEl = ensureGateElement();
    bindGateListenersOnce(gateEl);

    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if (configModalOpen) {
        ev.preventDefault();
        closeProviderConfigModal();
        return;
      }
      if (activeSheet) {
        ev.preventDefault();
        activeSheet = null;
        renderSheetInPlace();
        return;
      }
      if (footerPopoutOpen) {
        ev.preventDefault();
        closeFooterPopout();
        return;
      }
      if (gateOpen && gateMode === 'add-account') {
        ev.preventDefault();
        closeGate();
      }
    });

    const core = authCore();
    if (core && typeof core.on === 'function') {
      core.on('login', function () {
        closeFooterPopout();
        refreshVaultCache().then(function () {
          if (gateOpen) closeGate();
          refreshProfileSectionInDom();
        });
      });
      core.on('switch', function () {
        closeFooterPopout();
        if (gateOpen) closeGate();
        refreshProfileSectionInDom();
      });
      core.on('logout', function () {
        closeFooterPopout();
      });
      core.on('vault-changed', function () {
        refreshVaultCache().then(function () {
          updateSavedAccountsSectionInPlace();
          refreshProfileSectionInDom();
        });
      });
      core.on('accounts-changed', function () {
        refreshVaultCache().then(function () {
          updateSavedAccountsSectionInPlace();
          refreshProfileSectionInDom();
          renderFooterPopoutInPlace();
        });
      });
      core.on('account-updated', function () {
        refreshProfileSectionInDom();
        renderFooterPopoutInPlace();
      });
      core.on('policy-changed', function () {
        refreshProfileSectionInDom();
      });
    }

    refreshVaultCache();
  }

  function openGate(opts) {
    if (!inited) init();
    closeFooterPopout();
    const o = opts || {};
    const accounts = getAccountsSafe();

    if (o.mode === 'add-account') {
      gateMode = 'add-account';
      activeTab = o.initialTab === 'register' ? 'register' : 'login';
    } else if (o.mode === 'login' || o.mode === 'register') {
      gateMode = o.mode;
      activeTab = o.mode;
    } else {
      // Smart default: register when 0 accounts exist, login when >= 1 account exists
      activeTab = accounts.length === 0 ? 'register' : 'login';
      gateMode = activeTab;
    }

    gateReason = o.reason || '';
    prefillIdentifier = o.prefillIdentifier || '';
    touchedFields.clear();
    passwordAutofilledFromVault = false;
    activeSheet = null;
    gateOpen = true;

    document.documentElement.classList.remove('auth-boot-pending');
    document.documentElement.classList.add('auth-locked');

    const appEl = document.getElementById('app');
    if (appEl) {
      appEl.inert = true;
      appEl.setAttribute('aria-hidden', 'true');
    }

    const gateEl = ensureGateElement();
    gateEl.classList.remove('hidden');
    renderGate();

    refreshVaultCache().then(function () {
      updateSavedAccountsSectionInPlace();
      if (activeTab === 'login') {
        if (prefillIdentifier) {
          maybeAutofillPasswordForIdentifier(prefillIdentifier);
        } else {
          runBrowserAutoFill();
        }
      }
    });
  }

  function closeGate() {
    gateOpen = false;
    activeSheet = null;
    const gateEl = document.getElementById(GATE_ID);
    if (gateEl) {
      gateEl.classList.add('hidden');
      gateEl.innerHTML = '';
    }
    document.documentElement.classList.remove('auth-locked');
    const appEl = document.getElementById('app');
    if (appEl) {
      appEl.inert = false;
      appEl.removeAttribute('aria-hidden');
    }
  }

  function isGateOpen() {
    return Boolean(gateOpen);
  }

  window.LaconioAuthUI = {
    init: init,
    openGate: openGate,
    closeGate: closeGate,
    isGateOpen: isGateOpen,
    renderProfileAccountSectionHtml: renderProfileAccountSectionHtml,
    bindProfileSectionEvents: bindProfileSectionEvents,
    openProviderConfigModal: openProviderConfigModal,
    toggleFooterPopout: toggleFooterPopout,
    openFooterPopout: openFooterPopout,
    closeFooterPopout: closeFooterPopout
  };
})();
