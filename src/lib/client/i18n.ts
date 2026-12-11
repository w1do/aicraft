/**
 * Подписи островов на двух локалях лендинга.
 * Тексты интерфейса островов — здесь, контент страниц приходит из платформы.
 */
export type Locale = 'ru' | 'en';

export type ScenarioNodeKind = 'start' | 'reply' | 'capture' | 'operator' | 'fallback';

export interface DemoStrings {
  eyebrow: string;
  title: string;
  subtitle: string;
  paletteTitle: string;
  reset: string;
  hint: string;
  mobileHint: string;
  legendWait: string;
  legendContinue: string;
  loading: string;
  nodes: Record<ScenarioNodeKind, string>;
  nodeHints: Record<ScenarioNodeKind, string>;
}

export interface RegisterStrings {
  cta: string;
  title: string;
  description: string;
  name: string;
  email: string;
  password: string;
  passwordHint: string;
  submit: string;
  sending: string;
  cancel: string;
  close: string;
  required: string;
  emailInvalid: string;
  passwordLength: string;
  nameLength: string;
  rateLimited: (seconds: number) => string;
  rateLimitedButton: (seconds: number) => string;
  unavailable: string;
  failed: string;
}

export interface LeadStrings {
  formTitle: string;
  formDescription: string;
  waitlistTitle: string;
  waitlistDescription: string;
  popupCta: string;
  name: string;
  phone: string;
  email: string;
  telegram: string;
  message: string;
  namePlaceholder: string;
  phonePlaceholder: string;
  emailPlaceholder: string;
  telegramPlaceholder: string;
  messagePlaceholder: string;
  contactsHint: string;
  contactRequired: string;
  submit: string;
  sending: string;
  successTitle: string;
  successText: string;
  again: string;
  close: string;
  rateLimited: (seconds: number) => string;
  rateLimitedButton: (seconds: number) => string;
  unavailable: string;
  failed: string;
}

export interface IslandStrings {
  demo: DemoStrings;
  register: RegisterStrings;
  lead: LeadStrings;
}

const ru: IslandStrings = {
  demo: {
    eyebrow: 'Демо конструктора',
    title: 'Соберите сценарий бота за минуту',
    subtitle: 'Перетаскивайте блоки и соединяйте шаги. Это песочница: данные остаются в браузере.',
    paletteTitle: 'Добавить шаг',
    reset: 'Сбросить',
    hint: 'Тяните ноды мышью и соединяйте выход со входом.',
    mobileHint: 'На узких экранах схема статична — откройте демо на десктопе, чтобы собрать свой сценарий.',
    legendWait: 'ждать ответ',
    legendContinue: 'продолжить',
    loading: 'Загружаем демо…',
    nodes: {
      start: 'Старт',
      reply: 'Ответ',
      capture: 'Сбор заявки',
      operator: 'Оператор',
      fallback: 'Fallback',
    },
    nodeHints: {
      start: 'Триггер: первое сообщение в канале',
      reply: 'Отвечает и ждёт реакцию клиента',
      capture: 'Собирает имя и телефон',
      operator: 'Передаёт диалог человеку',
      fallback: 'Срабатывает, если клиент молчит',
    },
  },
  register: {
    cta: 'Создать своего бота',
    title: 'Создать своего бота',
    description: 'Аккаунт в панели assist: сценарии, каналы и заявки в одном месте.',
    name: 'Имя',
    email: 'Email',
    password: 'Пароль',
    passwordHint: 'От 8 до 128 символов',
    submit: 'Создать аккаунт',
    sending: 'Создаём аккаунт…',
    cancel: 'Отмена',
    close: 'Закрыть',
    required: 'Заполните поле',
    emailInvalid: 'Проверьте адрес почты',
    passwordLength: 'Пароль — от 8 до 128 символов',
    nameLength: 'Имя — от 1 до 255 символов',
    rateLimited: (seconds) => `Слишком много попыток. Повторить можно через ${seconds} с.`,
    rateLimitedButton: (seconds) => `Подождите ${seconds} с`,
    unavailable: 'Сервис временно недоступен, попробуйте через минуту.',
    failed: 'Не получилось создать аккаунт. Попробуйте ещё раз.',
  },
  lead: {
    formTitle: 'Оставить заявку',
    formDescription: 'Перезвоним в рабочее время и покажем, как бот закроет вашу задачу.',
    waitlistTitle: 'Сообщим о запуске канала',
    waitlistDescription: 'Оставьте контакт — напишем, когда канал станет доступен.',
    popupCta: 'Оставить заявку',
    name: 'Имя',
    phone: 'Телефон',
    email: 'Email',
    telegram: 'Telegram',
    message: 'Сообщение',
    namePlaceholder: 'Как к вам обращаться',
    phonePlaceholder: '+7 900 000-00-00',
    emailPlaceholder: 'you@example.com',
    telegramPlaceholder: '@username',
    messagePlaceholder: 'Задача, канал, сроки — в двух словах',
    contactsHint: 'Достаточно одного способа связи: телефон, email или Telegram.',
    contactRequired: 'Укажите хотя бы один контакт: телефон, email или Telegram.',
    submit: 'Отправить',
    sending: 'Отправляем…',
    successTitle: 'Заявка отправлена',
    successText: 'Спасибо! Свяжемся с вами в рабочее время.',
    again: 'Отправить ещё одну',
    close: 'Закрыть',
    rateLimited: (seconds) => `Слишком много заявок. Повторить можно через ${seconds} с.`,
    rateLimitedButton: (seconds) => `Подождите ${seconds} с`,
    unavailable: 'Сервис временно недоступен, попробуйте через минуту.',
    failed: 'Не получилось отправить заявку. Попробуйте ещё раз.',
  },
};

const en: IslandStrings = {
  demo: {
    eyebrow: 'Builder demo',
    title: 'Assemble a bot flow in a minute',
    subtitle: 'Drag blocks and connect steps. This is a sandbox: nothing leaves your browser.',
    paletteTitle: 'Add a step',
    reset: 'Reset',
    hint: 'Drag nodes and connect an output to an input.',
    mobileHint: 'On narrow screens the flow is static — open the demo on desktop to build your own scenario.',
    legendWait: 'wait for reply',
    legendContinue: 'continue',
    loading: 'Loading the demo…',
    nodes: {
      start: 'Start',
      reply: 'Reply',
      capture: 'Capture lead',
      operator: 'Operator',
      fallback: 'Fallback',
    },
    nodeHints: {
      start: 'Trigger: first message in a channel',
      reply: 'Answers and waits for the customer',
      capture: 'Collects name and phone',
      operator: 'Hands the dialog to a human',
      fallback: 'Fires when the customer goes quiet',
    },
  },
  register: {
    cta: 'Create your bot',
    title: 'Create your bot',
    description: 'An assist account: scenarios, channels and leads in one place.',
    name: 'Name',
    email: 'Email',
    password: 'Password',
    passwordHint: '8 to 128 characters',
    submit: 'Create account',
    sending: 'Creating the account…',
    cancel: 'Cancel',
    close: 'Close',
    required: 'Fill in the field',
    emailInvalid: 'Check the email address',
    passwordLength: 'Password must be 8 to 128 characters',
    nameLength: 'Name must be 1 to 255 characters',
    rateLimited: (seconds) => `Too many attempts. Try again in ${seconds}s.`,
    rateLimitedButton: (seconds) => `Wait ${seconds}s`,
    unavailable: 'The service is temporarily unavailable, try again in a minute.',
    failed: 'Could not create the account. Try again.',
  },
  lead: {
    formTitle: 'Request a call',
    formDescription: 'We call back during business hours and show how the bot handles your task.',
    waitlistTitle: 'Get notified when the channel launches',
    waitlistDescription: 'Leave a contact — we write as soon as the channel is available.',
    popupCta: 'Request a call',
    name: 'Name',
    phone: 'Phone',
    email: 'Email',
    telegram: 'Telegram',
    message: 'Message',
    namePlaceholder: 'How should we address you',
    phonePlaceholder: '+1 555 000 0000',
    emailPlaceholder: 'you@example.com',
    telegramPlaceholder: '@username',
    messagePlaceholder: 'Task, channel, timeline — in a sentence',
    contactsHint: 'One contact is enough: phone, email or Telegram.',
    contactRequired: 'Add at least one contact: phone, email or Telegram.',
    submit: 'Send',
    sending: 'Sending…',
    successTitle: 'Request sent',
    successText: 'Thank you! We get back to you during business hours.',
    again: 'Send another one',
    close: 'Close',
    rateLimited: (seconds) => `Too many requests. Try again in ${seconds}s.`,
    rateLimitedButton: (seconds) => `Wait ${seconds}s`,
    unavailable: 'The service is temporarily unavailable, try again in a minute.',
    failed: 'Could not send the request. Try again.',
  },
};

const dictionaries: Record<Locale, IslandStrings> = { ru, en };

/** Словарь островов по локали; неизвестная локаль падает на RU. */
export function strings(locale: Locale): IslandStrings {
  return dictionaries[locale] ?? ru;
}
