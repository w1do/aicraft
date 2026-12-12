#!/usr/bin/env node
import http from 'node:http';
import zlib from 'node:zlib';

const PORT = Number(process.env.PORT || process.env.E2E_MOCK_PORT || 4631);
const HOST = process.env.HOST || '127.0.0.1';
const API_KEY = process.env.E2E_API_KEY || 'pk_e2e_mock';
const RETRY_AFTER_UNAVAILABLE = 17;
const RETRY_AFTER_RATE_LIMIT = 5;

const SITE = 'https://aicraft.agency';
const COVER = `${SITE}/e2e/cover.svg`;
const OG_IMAGE = `http://${HOST}:${PORT}/e2e/og.png`;
const HUB_SEO = {
  ru: {
    title: 'ИИ-агенты для бизнеса: конструктор ассистента в Telegram',
    description:
      'Конструктор ИИ-агентов: база знаний из PDF, DOCX и CSV, сценарий на холсте, тест-чат, заявки карточкой в Telegram. Работают Telegram и публичный REST API.',
  },
  en: {
    title: 'AI agents for business: an AI assistant builder in Telegram',
    description:
      'Build an AI assistant in the panel: knowledge base from PDF and DOCX, scenario on the canvas, test chat and request cards in Telegram. Telegram and REST API.',
  },
};

const OG_PNG = ogPng(1200, 630);

function ogPng(width, height) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(body));
    return Buffer.concat([length, body, crc]);
  };

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8);
  ihdr.writeUInt8(2, 9);

  const pixels = Buffer.alloc((width * 3 + 1) * height);
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(pixels)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
const DESCRIPTION =
  'Конструктор ботов с готовыми сценариями: подключите канал, опишите задачу и запустите автоматизацию.';

const state = {
  mode: 'ok',
  requests: 0,
  contentRequests: 0,
  unauthorized: 0,
  leads: [],
  registers: [],
  leadAttribution: null,
  collects: 0,
  events: [],
  fixtures: { plans: false, testimonials: false },
};

function seoFor(title, description, ogImage) {
  return {
    title,
    description,
    keywords: null,
    canonical: null,
    robots: 'index, follow',
    og_title: null,
    og_description: null,
    og_image: ogImage,
    twitter_card: null,
    json_ld: null,
  };
}

function entry(collection, slug, values, extra = {}) {
  return {
    id: extra.id ?? slug.length + 100,
    collection,
    title: extra.title ?? slug,
    slug,
    status: 'published',
    published_at: '2026-02-01T10:00:00+00:00',
    position: extra.position ?? 0,
    values: {
      locale: 'ru',
      route_slug: slug,
      translation_group: slug,
      ...values,
    },
    values_raw: {},
    path: null,
    url: null,
    seo_title: extra.seoTitle ?? null,
    seo_description: extra.seoDescription ?? null,
  };
}

const CHANNELS = [
  entry(
    'channels',
    'telegram',
    {
      h1: 'ИИ-ассистент в Telegram',
      lead: 'Отвечает клиентам в вашем боте и передаёт заявки администратору в тот же чат.',
      body: '## Что делает ассистент\n\nОтвечает на вопросы по документам проекта и собирает карточку клиента, когда тот готов к разговору.\n\n## Чем помогает\n\nРазгружает поддержку и сохраняет историю обращений.',
      benefits:
        '- **Запуск за вечер** — бот подключается по токену @BotFather.\n- **Заявки в чат** — карточка клиента приходит администратору.\n- **Ответы по документам** — база знаний из PDF и DOCX.',
      steps: '1. Подключите бота к каналу\n2. Загрузите документы\n3. Соберите сценарий\n4. Отправьте бота клиентам',
      faq: '### Сколько стоит?\n\nПервый бот бесплатно, дальше — по тарифу.\n\n### Нужен ли программист?\n\nНет: сценарий собирается в конструкторе.',
      cover: { id: 11, url: '/e2e/cover.svg', alt: 'ИИ-ассистент в Telegram' },
      cta_text: 'Создать своего бота',
      channel_status: 'live',
      icon: 'telegram',
    },
    { id: 1, title: 'Telegram', seoTitle: 'ИИ-ассистент в Telegram — AiCRAFT', seoDescription: DESCRIPTION },
  ),
  entry(
    'channels',
    'max',
    {
      h1: 'ИИ-ассистент в MAX',
      lead: 'Канал MAX в разработке: оставьте контакт, и мы сообщим о запуске.',
      body: '## Что готовим\n\nСценарии для MAX повторяют возможности Telegram: ответы по документам и сбор заявок.',
      benefits:
        '- **Тот же конструктор** — сценарий переносится без переделок.\n- **Ранний доступ** — участники листа ожидания подключатся первыми.',
      steps: '1. Оставьте контакт\n2. Дождитесь письма о запуске\n3. Подключите канал',
      faq: '### Когда запустится?\n\nВ закрытом бета-тесте канал уже работает.\n\n### Чем MAX отличается от Telegram?\n\nТолько способом доставки сообщений.',
      cover: { id: 12, url: '/e2e/cover.svg', alt: 'ИИ-ассистент в MAX' },
      cta_text: 'В лист ожидания',
      channel_status: 'soon',
      icon: 'max',
    },
    { id: 2, title: 'MAX', seoTitle: 'ИИ-ассистент в MAX — AiCRAFT', seoDescription: DESCRIPTION },
  ),
  entry(
    'channels',
    'api',
    {
      h1: 'ИИ-ассистент через REST API',
      lead: 'Подключение по HTTP: тот же сценарий, но из вашей CRM.',
      body: '## Что даёт API\n\nОтправка сообщений и приём заявок из внешних систем.',
      benefits: '- **Любой язык** — обычный JSON по HTTP.\n- **Тот же сценарий** — один бот на все каналы.',
      steps: '1. Получите токен\n2. Отправьте первое сообщение',
      faq: '### Нужен ли SDK?\n\nНет, достаточно HTTP-клиента.\n\n### Есть ли лимиты?\n\nЛимиты задаются тарифом.',
      cta_text: 'Создать своего бота',
      channel_status: 'live',
      icon: 'api',
    },
    { id: 3, title: 'REST API' },
  ),
];

const NICHES = [
  entry(
    'niches',
    'avtoservis',
    {
      h1: 'Ассистент для автосервиса',
      lead: 'Записывает на диагностику, отвечает по прайсу и напоминает о техобслуживании.',
      body: '## Задачи автосервиса\n\nКлиенты спрашивают про цены и свободные окна — ассистент отвечает сам и записывает на визит.',
      benefits: '- **Меньше звонков** — типовые вопросы закрывает бот.\n- **Записи без ошибок** — заявка сразу попадает администратору.',
      steps: '1. Загрузите прайс\n2. Опишите свободные окна\n3. Подключите канал',
      faq: '### Работает с моим прайсом?\n\nДа, прайс загружается из таблицы.\n\n### Можно перевести на человека?\n\nДа, в любой момент диалога.',
      scenarios: '- Запись на диагностику\n- Ответ по прайсу\n- Напоминание о ТО',
      cover: { id: 21, url: '/e2e/cover.svg', alt: 'Ассистент для автосервиса' },
      cta_text: 'Создать своего бота',
    },
    {
      id: 21,
      title: 'Автосервис',
      seoTitle: 'ИИ-ассистент для автосервиса — AiCRAFT',
      seoDescription: DESCRIPTION,
    },
  ),
  entry(
    'niches',
    'klinika',
    {
      h1: 'Ассистент для клиники',
      lead: 'Отвечает на частые вопросы пациентов и собирает запись на приём.',
      body: '## Регистратура не всегда успевает\n\nПока администратор на телефоне, пациент закрывает карточку и уходит к другому.',
      benefits: '- **Ответы без ожидания** — типовые вопросы закрывает бот.\n- **Запись на приём** — заявка сразу попадает администратору.',
      steps: '1. Загрузите расписание\n2. Опишите правила записи\n3. Подключите канал',
      faq: '### Заменяет ли бот администратора?\n\nНет, сложные вопросы уходят человеку.\n\n### Что с персональными данными?\n\nДанные остаются в вашем проекте.',
      scenarios: '- Ответы на частые вопросы\n- Запись на приём\n- Напоминание о визите',
      cover: { id: 22, url: '/e2e/cover.svg', alt: 'Ассистент для клиники' },
      cta_text: 'Создать своего бота',
    },
    {
      id: 22,
      title: 'Клиника',
      seoTitle: 'ИИ-ассистент для клиники — AiCRAFT',
      seoDescription: DESCRIPTION,
    },
  ),
  entry(
    'niches',
    'salon',
    {
      h1: 'Ассистент для салона красоты',
      lead: 'Подсказывает услуги и свободное время, напоминает о записи.',
      body: '## Молчание в чате — потерянный клиент\n\nВопрос про цену остаётся без ответа до вечера, и клиент записывается туда, где ответили сразу.',
      benefits: '- **Быстрый ответ** — стоимость и свободные окна приходят в чат.\n- **Меньше неявок** — напоминание о визите приходит заранее.',
      steps: '1. Загрузите прайс услуг\n2. Опишите свободные окна\n3. Включите напоминания',
      faq: '### Работает с моим прайсом?\n\nДа, прайс загружается из таблицы.\n\n### Можно перевести на человека?\n\nДа, в любой момент диалога.',
      scenarios: '- Ответ по прайсу\n- Запись на услугу\n- Напоминание о визите',
      cover: { id: 23, url: '/e2e/cover.svg', alt: 'Ассистент для салона красоты' },
      cta_text: 'Создать своего бота',
    },
    {
      id: 23,
      title: 'Салон красоты',
      seoTitle: 'ИИ-ассистент для салона красоты — AiCRAFT',
      seoDescription: DESCRIPTION,
    },
  ),
];

const COMBOS = [
  entry(
    'combos',
    'telegram-avtoservis',
    {
      channel: 'telegram',
      niche: 'avtoservis',
      h1: 'Ассистент для автосервиса в Telegram',
      lead: 'Запись на диагностику и ответы по прайсу — прямо в боте Telegram.',
      body: '## Как это работает\n\nКлиент пишет в бота, ассистент подбирает услугу по прайсу и предлагает свободное окно.',
      benefits: '- **Без сайта** — запись идёт в чате.\n- **Прайс под рукой** — ответ со стоимостью услуги.',
      steps: '1. Подключите Telegram\n2. Загрузите прайс\n3. Включите запись',
      faq: '### Нужен ли отдельный номер?\n\nНет, хватает бота в Telegram.\n\n### Куда приходят записи?\n\nАдминистратору в чат.',
      cover: { id: 31, url: '/e2e/cover.svg', alt: 'Ассистент для автосервиса в Telegram' },
      cta_text: 'Создать своего бота',
    },
    { id: 31, title: 'Автосервис в Telegram', seoTitle: 'Ассистент автосервиса в Telegram — AiCRAFT', seoDescription: DESCRIPTION },
  ),
  entry(
    'combos',
    'telegram-klinika',
    {
      channel: 'telegram',
      niche: 'klinika',
      h1: 'Ассистент для клиники в Telegram',
      lead: 'Отвечает про услуги и подготовку к приёму, записывает на свободное время.',
      body: '## Что берёт на себя\n\nПациент спрашивает про подготовку к анализам и график врачей — ассистент отвечает по документам клиники и передаёт запись администратору.',
      benefits: '- **Типовые вопросы** — услуги, цены и подготовка по документам.\n- **Запись со слотами** — заявка приходит администратору карточкой.',
      steps: '1. Загрузите прайс и правила подготовки\n2. Соберите сценарий записи\n3. Подключите бота к Telegram',
      faq: '### Даёт ли ассистент медицинские советы?\n\nНет, такие вопросы уходят администратору.\n\n### Как записаться?\n\nЧерез модуль «Записи» прямо в диалоге.',
      cover: { id: 32, url: '/e2e/cover.svg', alt: 'Ассистент для клиники в Telegram' },
      cta_text: 'Создать своего бота',
    },
    {
      id: 32,
      title: 'Клиника в Telegram',
      position: 1,
      seoTitle: 'Ассистент клиники в Telegram — AiCRAFT',
      seoDescription: DESCRIPTION,
    },
  ),
  entry(
    'combos',
    'telegram-salon',
    {
      channel: 'telegram',
      niche: 'salon',
      h1: 'Ассистент для салона красоты в Telegram',
      lead: 'Подсказывает услуги и свободное время, напоминает о записи.',
      body: '## Диалог без администратора\n\nКлиент пишет поздно вечером, ассистент отвечает по прайсу и показывает свободные окна — салон не теряет запись.',
      benefits: '- **Ответ в любое время** — прайс и окна приходят сразу.\n- **Меньше неявок** — напоминание о визите.',
      steps: '1. Загрузите прайс услуг\n2. Опишите свободные окна\n3. Включите напоминания',
      faq: '### Работает с моим прайсом?\n\nДа, прайс загружается из таблицы.\n\n### Можно перевести на человека?\n\nДа, в любой момент диалога.',
      cover: { id: 33, url: '/e2e/cover.svg', alt: 'Ассистент для салона красоты в Telegram' },
      cta_text: 'Создать своего бота',
    },
    {
      id: 33,
      title: 'Салон красоты в Telegram',
      position: 2,
      seoTitle: 'Ассистент салона красоты в Telegram — AiCRAFT',
      seoDescription: DESCRIPTION,
    },
  ),
];

const FEATURES = [
  entry(
    'features',
    'baza-znaniy',
    {
      h1: 'База знаний из документов',
      lead: 'Загрузите PDF, DOCX или таблицу — ассистент ответит по вашим правилам.',
      body: '## Документы вместо промптов\n\nОтветы строятся по загруженным файлам, поэтому бот не выдумывает факты.',
      benefits: '- **PDF и DOCX** — загрузка в один шаг.\n- **Обновление без кода** — документ меняется, ответы тоже.',
      steps: '1. Загрузите документы\n2. Проверьте ответы на тестовых вопросах\n3. Опубликуйте сценарий',
      faq: '### Сколько документов можно загрузить?\n\nДо 200 файлов на проект.\n\n### Что с персональными данными?\n\nДокументы хранятся только в вашем проекте.',
      cover: { id: 41, url: '/e2e/cover.svg', alt: 'База знаний из документов' },
      cta_text: 'Создать своего бота',
      icon: 'knowledge-base',
    },
    { id: 41, title: 'База знаний', seoTitle: 'База знаний из документов — AiCRAFT', seoDescription: DESCRIPTION },
  ),
];

const TESTIMONIALS = [
  entry(
    'testimonials',
    'anna-salon',
    {
      locale: 'ru',
      author: 'Анна Ковалёва',
      role: 'Владелец салона красоты',
      quote:
        'Ассистент отвечает по прайсу и свободным окнам, а вечерние сообщения больше не теряются. Администратор разбирает только те диалоги, где нужен человек.',
      source: 'https://example.com/otzyv/salon',
      consent: true,
    },
    { id: 341, title: 'Анна Ковалёва' },
  ),
  entry(
    'testimonials',
    'ivan-autoservice',
    {
      locale: 'ru',
      author: 'Иван Мельник',
      role: 'Руководитель автосервиса',
      quote:
        'Первую неделю сравнивали ответы бота с работой мастера приёмки: расхождений по регламенту не было. Записали на диагностику 34 клиента за месяц без единого звонка.',
      source: 'https://example.com/otzyv/avtoservis',
      consent: true,
    },
    { id: 342, title: 'Иван Мельник' },
  ),
  entry(
    'testimonials',
    'petr-without-consent',
    {
      locale: 'ru',
      author: 'Пётр Соколов',
      role: 'Владелец клиники',
      quote:
        'Диалоги стали ровнее и быстрее, но публиковать этот отзыв в открытом виде мы пока не готовы: согласование с юристом ещё идёт.',
      source: null,
      consent: false,
    },
    { id: 343, title: 'Пётр Соколов' },
  ),
  entry(
    'testimonials',
    'mary-clinic',
    {
      locale: 'en',
      author: 'Mary Whitfield',
      role: 'Clinic manager',
      quote:
        'The assistant answers appointment questions from our own documents and hands urgent cases to the front desk. The first month brought 28 booked visits without extra staff.',
      source: 'https://example.com/review/clinic',
      consent: true,
    },
    { id: 344, title: 'Mary Whitfield' },
  ),
];

const PLANS = [
  {
    code: 'month',
    name: 'Месяц',
    price_minor: 199000,
    currency: 'RUB',
    interval: 'month',
    features: ['Ответы по документам', 'Заявки в Telegram'],
  },
  {
    code: 'year',
    name: 'Год',
    price_minor: 1990050,
    currency: 'RUB',
    interval: 'year',
    features: ['Всё из месячного тарифа', 'Поддержка при запуске'],
  },
];

const COLLECTIONS = {
  channels: CHANNELS,
  niches: NICHES,
  combos: COMBOS,
  features: FEATURES,
  testimonials: [],
};

const HUB_PAGE = {
  id: 100,
  title: 'ИИ-ассистент для бизнеса',
  slug: 'assistant',
  body: [
    'ИИ-агенты для бизнеса: ассистент отвечает клиентам в мессенджере по вашей базе знаний, ведёт диалог по визуальному сценарию и собирает заявки. Настраивается в панели без программиста: загрузили документы, собрали ветки, проверили в тест-чате — запустили.',
    '## Что это',
    'ИИ-агенты — это ассистенты, которые сами отвечают клиентам по вашим документам и сценарию. Продукт — конструктор для их сборки: вы описываете, что бот должен сказать, и на каких условиях передать диалог человеку. Дальше ассистент работает сам: отвечает на типовые вопросы, уточняет детали, забирает контакт и заявку.',
    'Основа — два слоя. Первый: база знаний. Загружаются PDF, DOCX, TXT, MD, CSV и HTML — прайс, условия, регламенты, ответы на частые вопросы. Второй: сценарий на холсте. Там ноды ответа, стартовая нода и запасной ответ на случай, когда ассистент не понял запрос. Ноды соединяются двумя связями: «ждать ответ» и «продолжить».',
    'У ноды есть действия: передать оператору, собрать контакт, собрать заявку. Этого хватает, чтобы довести диалог от вопроса до записи.',
    '## Каналы',
    'Работает Telegram — ассистент подключается к вашему боту, так что чат-боты в Telegram для бизнеса отвечают клиентам прямо в переписке. Заявки приходят карточкой администраторам в Telegram: контакт, суть запроса, выбранное время. Есть публичный REST API: ассистент встраивается в ваш сайт или интерфейс, и ИИ-агент для сайта работает на той же логике и базе знаний.',
    'MAX и Авито в разработке. Мы не называем дат: каналы откроются, когда будут готовы. До этого момента на их страницах можно оставить заявку в лист ожидания — напишем, когда включим.',
    '## Ниши',
    'Ассистент не привязан к отрасли, но в типовых нишах сценарии похожи. Автосервис: уточнить марку и жалобу, назвать вилку по прайсу, записать на диагностику. Салоны красоты: цена и длительность процедуры, свободное окно, предоплата. Клиники: услуги, подготовка к приёму, запись — без медицинских советов, вопросы про симптомы уходят врачу.',
    'Общее у всех одно: ассистент отвечает по документам, а не по памяти. Искусственный интеллект здесь опирается на загруженные документы: если ответа в базе знаний нет, срабатывает запасной ответ сценария — ассистент задаёт уточняющий вопрос или передаёт диалог оператору. Примеры ИИ-агентов по нишам — в разделе „ИИ для бизнеса: ниши и готовые сценарии“.',
    '## Как работает',
    '1. Регистрация. Кнопка «Создать своего бота» открывает панель assist.w1do.ru.',
    '2. База знаний. Загружаете документы: прайс, условия, ответы на частые вопросы. Чем точнее документы, тем точнее ответы.',
    '3. Сценарий. Собираете ветки на холсте — вручную, по шаблону или генерируете черновик по описанию и правите его. Версии сценария сохраняются, к предыдущей можно откатиться.',
    '4. Проверка. Тест-чат прогоняет диалог и показывает, где ассистент отвечает не так, как задумано.',
    '5. Запуск. Подключаете бота к Telegram, и на этом создание чат-бота для бизнеса заканчивается. Заявки начинают приходить администраторам карточками.',
    'Дальше — работа с клиентами: рассылки по базе, автоматические теги пользователей, модуль «Записи» со слотами и предоплатой. В одном аккаунте можно вести несколько ассистентов, у каждого своя база знаний и свой сценарий. Ассистент отвечает по загруженной базе знаний — PDF, DOCX, TXT, MD, CSV и HTML. Если ответа в базе нет, срабатывает запасной ответ сценария: ассистент просит контакт или передаёт вопрос менеджеру.',
    '## Что мы не обещаем',
    'Интеграций с CRM нет. Аналитики диалогов нет. Отзывов и кейсов с цифрами мы не публикуем, пока их нет — вместо этого показываем, как устроен продукт. Оплата идёт за успешные ответы ассистента с баланса; конкретные суммы смотрите в панели.',
    '## Частые вопросы',
    '### Нужен ли программист?',
    'Нет. База знаний загружается файлами, сценарий собирается на холсте, тексты ответов пишете вы сами или берёте из шаблона.',
    '### Что будет, если ассистент не знает ответа?',
    'Сработает запасной ответ: ассистент задаст уточняющий вопрос или предложит передать диалог оператору. Логику вы задаёте сами.',
    '### Куда приходят заявки?',
    'Карточкой администраторам в Telegram. Контакт и заявку ассистент собирает прямо в диалоге.',
    '### Можно ли проверить сценарий до запуска?',
    'Да, в тест-чате. Он прогоняет диалог по вашему сценарию и показывает, где ответ расходится с задумкой.',
    '### Какие каналы работают?',
    'Telegram и публичный REST API. MAX и Авито в разработке — о запуске сообщим отдельно.',
    '### Сколько ассистентов можно вести?',
    'Несколько в одном аккаунте. У каждого своя база знаний и свой сценарий — например, отдельно для продаж и отдельно для поддержки.',
    '### Как оплачивается?',
    'Списание с баланса за успешные ответы ассистента. Тарифы и суммы — в панели assist.w1do.ru.',
    '### Что такое ИИ-агент простыми словами?',
    'ИИ-агент — ассистент, который сам ведёт переписку: отвечает клиенту по вашей базе знаний и сценарию, уточняет детали, забирает контакт и заявку. Собирается в конструкторе, без программиста: документы загружаются файлами, ветки диалога рисуются на холсте. До запуска его прогоняют в тест-чате.',
    '### Какие документы можно загрузить?',
    'PDF, DOCX, TXT, MD, CSV и HTML: прайс, условия, регламенты, ответы на частые вопросы. Чем точнее документы, тем точнее ответы.',
    '### Можно ли передать диалог оператору?',
    'Да. У ноды сценария есть действие «передать оператору» — по этой ветке диалог уходит оператору, а не боту.',
    '### Можно ли встроить ассистента в свой интерфейс?',
    'Да, через публичный REST API. Логика и база знаний остаются те же, что в Telegram.',
    '### Работает ли ассистент с CRM и считает аналитику диалогов?',
    'Нет. Интеграций с CRM нет, аналитики диалогов тоже. Отзывов и кейсов с цифрами мы не публикуем, пока их нет.',
  ].join('\n\n'),
  locale: 'ru',
  status: 'published',
  published_at: '2026-01-20T10:00:00+00:00',
  is_index: true,
  path: '/pages/assistant',
  url: null,
  seo: seoFor(HUB_SEO.ru.title, HUB_SEO.ru.description, OG_IMAGE),
};

const HUB_PAGE_EN = {
  id: 132,
  title: 'AI assistant for business',
  slug: 'assistant-en',
  body: [
    'An assistant that answers customers from your knowledge base and collects leads without a developer.',
    '## What is inside',
    'The assistant answers from your documents, captures requests and hands difficult dialogues to an operator.',
    '## Frequently asked questions',
    '### Do I need a developer?',
    'No, the scenario is assembled in the panel.',
    '### Is there a test chat?',
    'Yes, the scenario is replayed in the test chat before launch.',
  ].join('\n\n'),
  locale: 'en',
  status: 'published',
  published_at: '2026-01-21T10:00:00+00:00',
  is_index: true,
  path: '/pages/assistant-en',
  url: null,
  seo: seoFor(HUB_SEO.en.title, HUB_SEO.en.description, OG_IMAGE),
};

const COOKIE_PAGE = {
  id: 130,
  title: 'Политика cookie',
  slug: 'cookies',
  body: [
    'Здесь описано, какие cookie и записи в браузере оставляет сайт aicraft.agency и зачем они нужны.',
    '## Что работает без согласия',
    [
      '| Название | Где хранится | Зачем | Срок |',
      '| --- | --- | --- | --- |',
      '| aicraft_consent | cookie и localStorage | помнит, что вы выбрали в плашке cookie | 1 год |',
      '| aicraft_attribution | cookie | хранит метки ссылки, по которой вы пришли | 30 дней |',
    ].join('\n'),
    '## Что включается только после согласия',
    'Если вы нажали «Принять» или включили аналитику в настройках плашки, подключаются Яндекс Метрика и Google Analytics 4.',
    'Пока согласия нет, ни один из счётчиков не загружается.',
    '## Вопросы',
    'Пишите через форму на [странице ассистента](/assistant#lead), ответим в рабочее время.',
  ].join('\n\n'),
  locale: 'ru',
  status: 'published',
  published_at: '2026-12-12T10:51:58+00:00',
  is_index: false,
  path: '/docs/cookies',
  url: `${SITE}/docs/cookies`,
  seo: null,
};

const COOKIE_PAGE_EN = {
  id: 131,
  title: 'Cookie policy',
  slug: 'cookies-en',
  body: [
    'This page lists the cookies and browser storage entries that aicraft.agency uses and why.',
    '## What works without consent',
    [
      '| Name | Stored in | Purpose | Lifetime |',
      '| --- | --- | --- | --- |',
      '| aicraft_consent | cookie and localStorage | remembers your choice in the cookie banner | 1 year |',
      '| aicraft_attribution | cookie | keeps the tags of the link you came from | 30 days |',
    ].join('\n'),
    '## What turns on only after consent',
    'If you press «Accept» or enable analytics in the banner settings, Yandex Metrica and Google Analytics 4 are loaded.',
    '## Questions',
    'Use the form on the [assistant page](/en/assistant#lead), we reply during business hours.',
  ].join('\n\n'),
  locale: 'en',
  status: 'published',
  published_at: '2026-12-12T10:51:58+00:00',
  is_index: false,
  path: '/docs/cookies-en',
  url: `${SITE}/docs/cookies-en`,
  seo: null,
};

const PAGES = {
  [HUB_PAGE.slug]: HUB_PAGE,
  [HUB_PAGE_EN.slug]: HUB_PAGE_EN,
  [COOKIE_PAGE.slug]: COOKIE_PAGE,
  [COOKIE_PAGE_EN.slug]: COOKIE_PAGE_EN,
};

const CATEGORIES = [
  {
    id: 26,
    name: 'Гайды',
    name_translations: { ru: 'Гайды', en: 'Guides' },
    slug: 'guides',
    full_path: 'guides',
    description: null,
    parent_id: null,
    position: 0,
    is_index: true,
    path: null,
    url: null,
    seo: null,
    children: [],
  },
  {
    id: 27,
    name: 'Ниши',
    name_translations: { ru: 'Ниши', en: 'Niches' },
    slug: 'niches',
    full_path: 'niches',
    description: null,
    parent_id: null,
    position: 1,
    is_index: true,
    path: null,
    url: null,
    seo: null,
    children: [],
  },
];

function makePost({ id, slug, title, blocks, publishedAt, category = { id: 26, slug: 'guides' } }) {
  return {
    id,
    title,
    slug,
    body: null,
    locale: 'ru',
    translation_group: null,
    status: 'published',
    scheduled_at: null,
    published_at: publishedAt,
    is_index: true,
    is_featured: false,
    primary_category_id: category.id,
    path: `/posts/${category.slug}/${slug}`,
    url: null,
    blocks,
    categories: [category.id],
    tags: ['telegram'],
    seo: seoFor(`${title} — AiCRAFT`, DESCRIPTION, COVER),
    cover: { id: id + 500, url: '/e2e/cover.svg', alt: title },
    banner: null,
  };
}

const POSTS = [
  makePost({
    id: 501,
    slug: 'kak-zapustit-bota-v-telegram',
    title: 'Как запустить бота в Telegram',
    publishedAt: '2026-02-05T10:00:00+00:00',
    blocks: [
      {
        id: 'section-podgotovka',
        title: 'Подготовка',
        markdown: 'Понадобится бот от @BotFather и список типовых вопросов клиентов.',
      },
      {
        id: 'section-zapusk',
        title: 'Запуск',
        markdown: 'Загрузите документы, соберите сценарий и отправьте бота первым клиентам.',
      },
      {
        id: 'section-faq',
        title: 'Частые вопросы',
        markdown:
          '### Сколько времени занимает запуск?\n\nОдин вечер.\n\n### Можно ли вернуться к оператору?\n\nДа, в любой момент диалога.',
      },
    ],
  }),
  makePost({
    id: 502,
    slug: 'avtomatizaciya-zayavok',
    title: 'Автоматизация заявок без программиста',
    publishedAt: '2026-02-06T10:00:00+00:00',
    blocks: [
      {
        id: 'section-zayavki',
        title: 'Как собираются заявки',
        markdown: 'Ассистент задаёт три вопроса и отправляет карточку администратору в чат.',
      },
      {
        id: 'section-voprosy',
        title: 'Частые вопросы',
        markdown: '### Нужна ли CRM?\n\nНет, заявки приходят в чат.\n\n### Что с потерянными заявками?\n\nКарточка сохраняется в проекте.',
      },
    ],
  }),
  makePost({
    id: 503,
    slug: 'baza-znaniy-ii-assistenta',
    title: 'База знаний ИИ-ассистента',
    publishedAt: '2026-02-07T10:00:00+00:00',
    blocks: [
      {
        id: 'section-dokumenty',
        title: 'Какие файлы подойдут',
        markdown: 'PDF, DOCX, TXT, MD, CSV и HTML: прайс, регламент, условия работы.',
      },
      {
        id: 'section-faq',
        title: 'Частые вопросы',
        markdown: '### Что если ответа нет в документах?\n\nСработает fallback.',
      },
    ],
  }),
  makePost({
    id: 504,
    slug: 'skolko-stoit-ii-assistent',
    title: 'Сколько стоит ИИ-ассистент',
    publishedAt: '2026-02-08T10:00:00+00:00',
    blocks: [
      {
        id: 'section-oplata',
        title: 'Из чего складывается оплата',
        markdown: 'Подготовка документов, запуск и списание за успешные ответы.',
      },
      {
        id: 'section-faq',
        title: 'Частые вопросы',
        markdown: '### Есть ли подписка?\n\nОплата привязана к ответам.',
      },
    ],
  }),
  makePost({
    id: 505,
    slug: 'bot-avtootvetchik-ili-ii-assistent',
    title: 'Бот-автоответчик или ИИ-ассистент',
    publishedAt: '2026-02-09T10:00:00+00:00',
    blocks: [
      {
        id: 'section-tri-raznye-veshchi',
        title: 'Три разные вещи',
        markdown: 'Бот по кнопкам идёт по веткам, автоответчик отвечает одной фразой, ассистент читает документы.',
      },
      {
        id: 'section-faq',
        title: 'Частые вопросы',
        markdown: '### Нужен ли программист?\n\nНет.',
      },
    ],
  }),
  makePost({
    id: 506,
    slug: 'ii-assistent-na-resepshene-kliniki',
    title: 'ИИ-ассистент на ресепшене клиники',
    publishedAt: '2026-02-10T10:00:00+00:00',
    category: { id: 27, slug: 'niches' },
    blocks: [
      {
        id: 'section-zapis',
        title: 'Запись и подготовка',
        markdown: 'Ассистент отвечает про услуги и подготовку к приёму, записывает на свободное время.',
      },
      {
        id: 'section-faq',
        title: 'Частые вопросы',
        markdown: '### Даёт ли бот медицинские советы?\n\nНет, такие вопросы уходят врачу.',
      },
    ],
  }),
];

const COMPANY = {
  legal_form: 'ooo',
  full_name: 'ООО «Айкрафт»',
  short_name: 'AiCRAFT',
  inn: '7700000000',
  kpp: '770001001',
  ogrn: '1234567890123',
  legal_address: 'Москва, ул. Примерная, 1',
  postal_address: null,
  email: 'hello@aicraft.agency',
  phone: '+7 495 000-00-00',
  bank: null,
  tax_system: 'usn_income',
  vat: 'none',
  documents_date: null,
  updated_at: '2026-01-10T10:00:00+00:00',
};

function send(res, status, body, headers = {}) {
  const isText = typeof body === 'string';
  const payload = isText ? body : JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': isText ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(payload);
}

function sendBinary(res, body, type) {
  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function envelope(data, meta) {
  return meta ? { data, meta } : { data };
}

function failure(res, status, code, message, details, headers = {}) {
  send(res, status, { error: { code, message, details, trace_id: `mock-${Date.now().toString(36)}` } }, headers);
}

function entriesMeta(total) {
  return { per_page: 48, current_page: 1, last_page: 1, total };
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 256 * 1024) req.destroy();
    });
    req.on('end', () => {
      try {
        resolve(raw.trim() ? JSON.parse(raw) : {});
      } catch {
        resolve(null);
      }
    });
  });
}

function contentRoute(res, url, rest) {
  const kind = rest[0];
  if (kind === 'pages') {
    const slug = rest[1];
    const page = PAGES[slug];
    if (!page) return failure(res, 404, 'not_found', `Страницы ${slug} нет`);
    return send(res, 200, envelope(page));
  }
  if (kind === 'posts') {
    const slug = rest[1];
    if (slug) {
      const post = POSTS.find((item) => item.slug === slug);
      if (!post) return failure(res, 404, 'not_found', `Поста ${slug} нет`);
      return send(res, 200, envelope(post));
    }
    const locale = url.searchParams.get('locale') ?? 'ru';
    const posts = POSTS.filter((post) => post.locale === locale);
    return send(res, 200, envelope(posts, { next_cursor: null, prev_cursor: null }));
  }
  if (kind === 'categories') return send(res, 200, envelope(CATEGORIES));
  if (kind === 'collections') {
    const collection = rest[1];
    const entries = collection === 'testimonials' && state.fixtures.testimonials ? TESTIMONIALS : COLLECTIONS[collection];
    if (!entries) return failure(res, 404, 'not_found', `Коллекции ${collection} нет`);
    const slug = rest[3];
    if (slug) {
      const found = entries.find((item) => item.slug === slug);
      if (!found) return failure(res, 404, 'not_found', `Записи ${slug} нет`);
      return send(res, 200, envelope(found));
    }
    return send(res, 200, envelope(entries, entriesMeta(entries.length)));
  }
  return failure(res, 404, 'not_found', `Неизвестный контентный путь ${url.pathname}`);
}

async function route(req, res, url) {
  const path = url.pathname;

  if (path === '/healthz') return send(res, 200, 'ok');
  if (path === '/e2e/og.png') return sendBinary(res, OG_PNG, 'image/png');
  if (path === '/__state') {
    return send(res, 200, {
      mode: state.mode,
      requests: state.requests,
      contentRequests: state.contentRequests,
      unauthorized: state.unauthorized,
      leads: state.leads,
      registers: state.registers,
      leadAttribution: state.leadAttribution,
      collects: state.collects,
      events: state.events,
      fixtures: state.fixtures,
    });
  }
  if (path === '/__mode') {
    const body = await readBody(req);
    if (!body || !['ok', 'unavailable', 'rate_limited'].includes(body.mode)) {
      return failure(res, 422, 'validation_failed', 'Неизвестный режим мока', {
        mode: ['ok|unavailable|rate_limited'],
      });
    }
    state.mode = body.mode;
    return send(res, 200, { mode: state.mode });
  }
  if (path === '/__fixtures') {
    const body = await readBody(req);
    if (!body || typeof body !== 'object') {
      return failure(res, 422, 'validation_failed', 'Ожидался объект фикстур', {
        fixtures: ['plans', 'testimonials'],
      });
    }
    state.fixtures = { plans: body.plans === true, testimonials: body.testimonials === true };
    return send(res, 200, { fixtures: state.fixtures });
  }
  if (path === '/__reset') {
    state.mode = 'ok';
    state.requests = 0;
    state.contentRequests = 0;
    state.unauthorized = 0;
    state.leads = [];
    state.registers = [];
    state.leadAttribution = null;
    state.collects = 0;
    state.events = [];
    state.fixtures = { plans: false, testimonials: false };
    return send(res, 200, { mode: state.mode, fixtures: state.fixtures });
  }

  if (!path.startsWith('/api/v1/')) return failure(res, 404, 'not_found', `Мок не знает ${path}`);

  state.requests += 1;
  if (req.headers['x-api-key'] !== API_KEY) {
    state.unauthorized += 1;
    return failure(res, 401, 'unauthorized', 'Ключ проекта не передан');
  }

  const rateLimited = req.method === 'POST' && (path === '/api/v1/leads' || path === '/api/v1/auth/register');
  if (rateLimited && state.mode === 'rate_limited') {
    return failure(res, 429, 'too_many_requests', 'Слишком много попыток', undefined, {
      'Retry-After': String(RETRY_AFTER_RATE_LIMIT),
    });
  }

  if (req.method === 'GET') {
    state.contentRequests += 1;
    if (state.mode === 'unavailable') {
      return failure(res, 503, 'service_unavailable', 'Платформа недоступна', undefined, {
        'Retry-After': String(RETRY_AFTER_UNAVAILABLE),
      });
    }
  }

  const segments = path.split('/').filter(Boolean);
  const group = segments[2];
  const rest = segments.slice(3);

  if (group === 'content' && req.method === 'GET') return contentRoute(res, url, rest);

  if (group === 'site' && rest[0] === 'company' && req.method === 'GET') return send(res, 200, envelope(COMPANY));
  if (group === 'pay' && rest[0] === 'plans' && req.method === 'GET') {
    return send(res, 200, envelope(state.fixtures.plans ? PLANS : []));
  }
  if (group === 'analytics' && rest[0] === 'config' && req.method === 'GET') {
    return send(
      res,
      200,
      envelope({ yandex: { enabled: true, id: '10000000' }, google: { enabled: true, id: 'G-E2E00000' } }),
    );
  }

  if (group === 'leads' && req.method === 'POST') {
    const body = (await readBody(req)) ?? {};
    state.leads.push(body);
    state.leadAttribution = req.headers['x-attribution'] ?? null;
    return send(res, 201, envelope({ id: `lead-${state.leads.length}`, status: 'new' }));
  }

  if (group === 'auth' && rest[0] === 'register' && req.method === 'POST') {
    const body = (await readBody(req)) ?? {};
    state.registers.push(body);
    return send(
      res,
      201,
      envelope({
        token: 'tok_e2e',
        user: {
          id: 7,
          name: String(body.name ?? ''),
          email: String(body.email ?? ''),
          project_id: 'mock',
          blocked: false,
        },
      }),
    );
  }

  if (group === 'collect' && req.method === 'POST') {
    const body = await readBody(req);
    const events = Array.isArray(body?.events) ? body.events : [];
    state.collects += events.length;
    state.events.push(...events.map((event) => ({ name: event?.name ?? null, props: event?.props ?? null })));
    return send(res, 202, envelope({ accepted: true }));
  }

  return failure(res, 405, 'method_not_allowed', `${req.method} ${path} мок не поддерживает`);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? `${HOST}:${PORT}`}`);
  route(req, res, url).catch(() => {
    if (!res.headersSent) failure(res, 500, 'internal', 'Мок упал на обработке запроса');
  });
});

server.listen(PORT, HOST, () => {
  console.log(`[mock-api] http://${HOST}:${PORT} готов`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
