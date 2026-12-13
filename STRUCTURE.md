# Структура

Дерево репозитория и назначение каждой папки. Слои — FSD: `shared` → `entities` → `features` →
`widgets` → `pages`/`templates`. Правила импортов — в `ARCHITECTURE.md` и
`openspec/redesign-salebot-chatbot/design.md`.

## Корень

| Путь | Назначение |
| --- | --- |
| `package.json` | зависимости и скрипты проверок |
| `pnpm-lock.yaml`, `pnpm-workspace.yaml` | lockfile и настройки pnpm |
| `astro.config.mjs` | SSR-режим, адаптер node, схема переменных окружения, Tailwind как Vite-плагин, проверка `SITE_URL` |
| `server.mjs` | прод-сервер: статика `dist/client`, brotli/gzip, `Cache-Control`, SSR-обработчик |
| `tsconfig.json` | TypeScript strict |
| `vitest.config.ts` | юнит-прогон: node и jsdom-окружения |
| `playwright.config.ts` | e2e: `tests/e2e`, chromium, мок платформы и собранный сервер |
| `playwright.visual.config.ts` | визуальная регрессия: `tests/visual`, 4 ширины, допуск 2% |
| `Dockerfile` | четырёхстадийный образ: зависимости, сборка с `SITE_URL`, рантайм без dev-пакетов |
| `docker-compose.yml` | один сервис `web`, сеть `dokploy-network`, переменные окружения |
| `.env.example` | образец переменных для локальной работы |
| `.github/workflows/ci.yml` | CI: тип, юнит, сборка, бюджеты островов, e2e, Lighthouse, артефакты отчётов |
| `README.md` | что это, быстрый старт, команды |
| `ARCHITECTURE.md` | сервисы, потоки данных, API, переменные, тесты, деплой |
| `STRUCTURE.md` | это дерево |
| `MAP.md` | сценарий → модуль → файлы → точка входа |
| `AGENTS.md` | где лежат правила разработки проекта |
| `docs/` | карта страниц и SEO-материалы лендинга |
| `openspec/` | проектные решения по редизайну: дизайн-система, предложение, чек-листы |
| `public/` | статика вне сборщика: шрифты, фавикон, заглушка обложки для e2e, скачанные со склада иконки `assets/<секция>/` и фоны секций `assets/decor/` |
| `scripts/` | проверки бюджетов, Lighthouse, e2e-сервер, IndexNow |
| `src/` | приложение |
| `tests/` | юнит, e2e и визуальные прогоны |
| `dist/`, `test-results/`, `.lighthouse/`, `.astro/` | артефакты сборки и прогонов, в git не входят |

## `src`

```text
src/
├── components/
│   └── templates/            сборка страниц: хаб, лендинг записи, блог, пост
├── entities/                 карточки сущностей CMS: 12 папок
├── features/                 действия пользователя: 17 папок
├── widgets/                  секции страниц и каркас: 25 папок
├── shared/
│   ├── ui/                   примитивы без данных: 29 папок
│   ├── lib/                  клиентские утилиты
│   └── seo/                  SEO-голова, JSON-LD, sitemap, RSS, hreflang, валидация
├── pages/                    маршруты Astro, API-ручки, sitemap, rss, robots
├── layouts/                  BaseLayout: head, шапка, подвал, острова страницы
├── lib/                      серверная часть и данные: api, server, content, dictionary, seo
├── middleware.ts             HTML-кэш, атрибуция UTM, страница 503
└── styles/global.css         токены темы, `@font-face`, поверхности, утилиты
```

### `components/templates`

Единственное, что осталось от прежнего `src/components`: шаблоны, которые собирают виджеты.

| Файл | Назначение |
| --- | --- |
| `LandingHub.astro` | хаб `/assistant`: 18 секций в фиксированном порядке |
| `LandingEntry.astro` | лендинг канала, ниши, связки и возможности |
| `BlogFeed.astro` | список постов и карточки рубрик |
| `BlogPost.astro` | пост: обложка, содержание, блоки, FAQ, связанные ссылки |
| `data.ts` | загрузка данных шаблонов: каталоги, страницы, посты, гайды, тарифы, отзывы |
| `seo.ts` | `pageHead`, `staticHead`, хлебные крошки, hreflang, JSON-LD |

### `shared/ui` — 32 папки

Каждая папка — один примитив; `.astro` без гидрации, кроме явно React-файлов.

| Папка | Файлы | Что это |
| --- | --- | --- |
| `accordion` | `Accordion.astro` | раскрывающиеся блоки на `<details>` |
| `anchor-nav` | `AnchorNav.astro` | навигация по секциям страницы |
| `badge` | `Badge.astro` | бейдж статуса |
| `breadcrumbs` | `Breadcrumbs.astro` | хлебные крошки |
| `button` | `Button.astro` | кнопка: вид, размер, ссылка или действие |
| `card` | `Card.astro` | карточка и её варианты |
| `carousel` | `Carousel.astro`, `carousel.ts` | лента на CSS scroll-snap, без JS-библиотек |
| `chip` | `Chip.astro` | метка-таблетка |
| `comparison-table` | `ComparisonTable.astro` | таблица сравнения, на узком экране прокручивается |
| `container` | `Container.astro` | ограничение ширины и боковые отступы |
| `divider` | `Divider.astro` | разделитель |
| `empty-state` | `EmptyState.astro` | заглушка пустого списка |
| `eyebrow` | `Eyebrow.astro` | надзаголовок секции |
| `field` | `Field.astro`, `Field.tsx` | поле формы: label, ошибка, подсказка |
| `close-icon` | `CloseIcon.tsx` | крестик модалок для React-островов |
| `icon` | `Icon.astro`, `icons.generated.ts` | линейная иконка 24×24 со склада по имени: файлы в `public/assets/`, карта собирается `pnpm icons:build` |
| `icon-button` | `IconButton.astro` | кнопка-иконка с `aria-label` |
| `image` | `Image.astro` | картинка с размерами и `loading` |
| `marquee` | `Marquee.astro` | бегущая строка |
| `mock-frame` | `MockFrame.astro` | рамка для мокапа |
| `modal` | `Modal.tsx` | модалка: фокус-ловушка, Esc, возврат фокуса |
| `overlay` | `mount-overlay.tsx` | монтаж диалога в React по клику на кнопку |
| `panel` | `Panel.astro` | панель-поверхность с тоном и декоративным слоем `decor` |
| `prose` | `Prose.astro` | типографика markdown-текста |
| `section` | `Section.astro` | секция страницы с тоном фона и декоративным слоем `decor` |
| `section-decor` | `SectionDecor.astro`, `types.ts` | фоновый слой секции: узор из `public/assets/decor/`, маска и градиент |
| `section-heading` | `SectionHeading.astro` | заголовок и подпись секции |
| `skeleton` | `Skeleton.astro`, `DemoSkeleton.tsx` | плейсхолдер загрузки и скелет холста демо |
| `spark-logo` | `SparkLogo.astro` | знак бренда |
| `stat-counter` | `StatCounter.astro` | число счётчика |
| `toast` | `Toast.tsx` | всплывающее сообщение о статусе |
| `video-facade` | `VideoFacade.astro` | постер вместо плеера до клика |

### `entities` — 12 папок

Карточка сущности CMS и её типы. Импортирует только `shared`.

| Папка | Файлы | Что это |
| --- | --- | --- |
| `channel` | `ChannelCard.astro`, `types.ts` | карточка канала: Telegram, MAX, Авито, REST API |
| `niche` | `NicheCard.astro`, `types.ts` | карточка ниши |
| `feature` | `FeatureCard.astro`, `types.ts` | карточка возможности |
| `combo` | `ComboCard.astro`, `types.ts` | связка «канал × ниша» |
| `step-item` | `StepItem.astro`, `StepCard.astro`, `types.ts` | шаг сценария подключения |
| `stat` | `StatCard.astro`, `types.ts` | счётчик каталога |
| `faq-item` | `FaqItem.astro`, `types.ts` | вопрос и ответ |
| `security-item` | `SecurityItem.astro`, `types.ts` | правило безопасности |
| `comparison-row` | `ComparisonRow.astro`, `types.ts` | строка таблицы сравнения |
| `plan-card` | `PlanCard.astro`, `types.ts` | карточка тарифа; выводится при данных |
| `post-card` | `PostCard.astro`, `types.ts` | карточка поста блога |
| `demo-node` | `DemoNode.astro`, `scenario.ts`, `types.ts` | узел демо-сценария на холсте |

### `features` — 17 папок

Действие пользователя: форма, попап, согласие, аналитика, движение интерфейса.

| Папка | Файлы | Что это |
| --- | --- | --- |
| `lead-form` | `LeadForm.tsx` | форма заявки: валидация, honeypot, экран успеха |
| `lead-popup` | `LeadTrigger.astro`, `trigger.ts`, `mount.tsx`, `LeadDialog.tsx` | кнопка в HTML, модалка заявки по первому клику и по событию |
| `register-cta` | `RegisterTrigger.astro`, `trigger.ts`, `mount.tsx`, `RegisterDialog.tsx` | регистрация с переходом в панель, модалка по первому клику |
| `prompt-input` | `PromptCard.astro`, `submit.ts`, `dock.ts` | поле AI-ввода: чипы, отправка, перенос в заявку |
| `demo-canvas` | `DemoCanvas.tsx`, `DemoCanvasLazy.tsx`, `DemoCanvasFlow.tsx`, `DemoCanvasStatic.tsx` | холст сценария: ленивая загрузка, React Flow, статичная схема |
| `mobile-menu` | `MobileMenu.astro`, `menu.ts` | полноэкранное мобильное меню |
| `header-scroll` | `HeaderScroll.astro`, `scroll.ts` | сжатие шапки при прокрутке |
| `sticky-cta-bar` | `StickyCtaBar.astro`, `bar.ts`, `visibility.ts` | мобильная панель призыва после первого экрана |
| `back-to-top` | `BackToTop.astro`, `button.ts`, `scroll.ts` | возврат к началу страницы |
| `exit-intent` | `ExitIntent.astro`, `intent.ts`, `trigger.ts` | попап при уходе со страницы, только десктоп |
| `cookie-consent` | `CookieConsent.astro`, `consent.ts` | плашка согласия: принять или настроить |
| `consent-gate` | `ConsentGate.astro` | загрузка счётчиков Метрики и GA после согласия |
| `analytics-goals` | `Analytics.astro` | цели и события, отправка в `/api/collect` |
| `scroll-depth` | `ScrollDepth.astro` | цели 50 % и 90 % прокрутки |
| `utm-capture` | `UtmCapture.astro` | сохранение UTM в хранилище браузера |
| `tab-switch` | `TabSwitch.astro`, `Tab.astro`, `hash.ts` | табы на radio без JS-библиотек |
| `tracked-link` | `TrackedLink.astro` | ссылка с целью аналитики |

### `widgets` — 25 папок

Секция страницы: собирает свои entity и feature, задаёт фон, заголовок и раскладку.

| Папка | Файлы | Что это | Якорь |
| --- | --- | --- | --- |
| `hero-section` | `Hero.astro`, `HeroMock.astro` | первый экран с H1, AI-вводом и мокапом | `#hero` |
| `stats-section` | `StatsSection.astro`, `counters.ts` | счётчики каталога | `#stats` |
| `problem-section` | `ProblemSection.astro` | проблемы из тел ниш | `#problem` |
| `channels-section` | `ChannelsSection.astro`, `cards.ts` | каналы | `#channels` |
| `features-section` | `FeaturesSection.astro`, `FeaturesGrid.astro`, `icons.ts` | возможности; сетка же используется на страницах записей | `#features` |
| `steps-section` | `StepsSection.astro`, `Steps.astro`, `steps.ts` | порядок подключения | `#steps` |
| `demo-section` | `DemoSection.astro`, `DemoScheme.astro` | демо на холсте и статичная схема | `#demo` |
| `scenarios-section` | `ScenariosSection.astro`, `groups.ts` | связки по каналам и нишам | `#scenarios` |
| `niches-section` | `NichesSection.astro`, `icons.ts` | ниши | `#niches` |
| `comparison-section` | `ComparisonSection.astro`, `rows.ts` | сравнение с кнопочным ботом, автоответчиком и оператором | `#comparison` |
| `security-section` | `SecuritySection.astro`, `items.ts` | правила работы с базой знаний | `#security` |
| `guides-section` | `GuidesSection.astro` | карточки гайдов; без постов секции нет | `#guides` |
| `prose-section` | `ProseSection.astro` | проза тела страницы | `#about` |
| `faq-section` | `FaqSection.astro` | вопросы и ответы | `#section-faq` |
| `cta-section` | `CtaSection.astro` | финальный призыв и попап листа ожидания | `#cta` |
| `lead-section` | `LeadSection.astro` | форма заявки | `#lead` |
| `testimonials-section` | `TestimonialsSection.astro` | отзывы; выводятся при данных | `#testimonials` |
| `pricing-section` | `PricingSection.astro` | тарифы; выводятся при данных | `#pricing` |
| `site-header` | `Header.astro` | шапка, навигация, переключатель языка, мобильное меню | — |
| `site-footer` | `Footer.astro` | подвал и компактная форма заявки | — |
| `error-page` | `ErrorPage.astro` | 404 и 503 в общей теме | — |
| `legal-page` | `LegalPage.astro` | правовая страница из CMS | — |
| `post-list` | `PostList.astro` | лента постов с курсорной пагинацией | — |
| `post-toc` | `PostToc.astro` | содержание поста | — |
| `related-links` | `RelatedLinks.astro` | связанные страницы и связки | — |

### `shared`

| Папка | Файлы | Назначение |
| --- | --- | --- |
| `lib/` | `analytics.ts`, `http.ts`, `utm.ts`, `prompt.ts`, `panel.ts`, `overlay.ts`, `motion.ts`, `i18n.ts`, `links.ts`, `money.ts`, `typography.ts`, `routes.ts`, `types.ts` | клиентские утилиты: цели, POST-обёртка с разбором ошибок, UTM, перенос текста в заявку, ссылки панели, проверка открытых оверлеев, движение, строки островов, построение адресов, формат денег, переносы в составных словах, маршруты и типы контента |
| `lib/content/` | `entry.ts`, `markdown.ts`, `plans.ts`, `testimonials.ts` | поля записи коллекции, markdown в HTML, тарифы и отзывы в модели карточек |
| `seo/seo-head/` | `SeoHead.astro` | мета-теги, `link rel`, JSON-LD в head |
| `seo/meta/` | `meta.ts` | title, description, Open Graph, Twitter, canonical, robots |
| `seo/record/` | `record.ts` | единая модель SEO для страницы, поста и записи коллекции |
| `seo/json-ld/` | `jsonld.ts` | `Organization`, `WebSite`, `BreadcrumbList`, `FAQPage`, `Article`/`BlogPosting`, `SoftwareApplication`, `WebPage` |
| `seo/hreflang/` | `hreflang.ts` | пары локалей и `x-default` |
| `seo/sitemap/` | `sitemap.ts` | сбор `urlset`, `lastmod` и `xhtml:link`, индекс карты |
| `seo/rss/` | `rss.ts` | ленты блога |
| `seo/validate/` | `validate.ts` | длины title и description, размер OG-картинки |
| `seo/xml/` | `xml.ts` | экранирование значений для карты и лент |

### `lib`

| Папка или файл | Назначение |
| --- | --- |
| `api/client.ts` | HTTP-клиент платформы: пути, таймаут, `Retry-After`, `ApiError` |
| `api/server.ts` | серверный клиент с ключом проекта |
| `api/attribution.ts` | cookie `aicraft_attribution` и заголовок `X-Attribution` |
| `api/errors.ts`, `api/types.ts`, `api/index.ts` | ошибки, реэкспорт типов из `shared/lib/types`, точка входа пакета |
| `server/seo/sources.ts` | источники для карты сайта: хабы, коллекции, посты, рубрики |
| `server/seo/xml-response.ts` | XML-ответ, `Cache-Control` и ошибка лент с `Retry-After` |
| `server/cms.ts` | обёртки запросов страниц, постов, коллекций, компании, тарифов с тегами кэша |
| `server/cache.ts` | `apiCache`: TTL, лимит записей, склейка одновременных вызовов |
| `server/html-cache.ts` | кэш готового HTML: TTL, лимит, инвалидация по путям |
| `server/proxy.ts` | заявка и регистрация: лимит тела, honeypot, ошибки платформы |
| `server/revalidate.ts` | вебхук ревалидации: секрет, разбор `paths`/`tags`/`all` |
| `server/indexnow.ts` | отправка адресов в IndexNow |
| `server/og-image.ts` | чтение размеров OG-картинки для валидации 1200×630 |
| `content/optional.ts` | необязательные коллекции: пустой ответ вместо ошибки |
| `dictionary/hub.ru.json`, `hub.en.json`, `index.ts` | словарь интерфейса: 146 ключей на локаль, `t()` и `plural()` |
| `slots.ts` | модель контента страницы, реестр секций шаблонов, карточки и тона |
| `seo/legal-head.ts` | head правовой страницы |
| `middleware.ts` (корень `src`) | HTML-кэш, cookie атрибуции, подмена ответа на `/503` |

### `pages`

| Путь | Назначение |
| --- | --- |
| `index.astro` | 301 на `/assistant` |
| `assistant/index.astro`, `en/assistant/index.astro` | хаб ru и en |
| `assistant/[slug].astro` | канал или ниша по слагу; для en — редирект на ru, если перевода нет |
| `assistant/[channel]/[niche].astro` | связка канал × ниша |
| `assistant/features/[slug].astro` | страница возможности |
| `blog/index.astro`, `blog/[category]/index.astro`, `blog/[category]/[slug].astro` | блог, рубрика, пост |
| `docs/[slug].astro` | правовая страница: `cookies`, `cookies-en` |
| `404.astro`, `503.astro`, `[...path].astro` | страницы ошибок |
| `api/lead.ts`, `api/register.ts` | прокси заявки и регистрации |
| `api/collect.ts` | приём событий аналитики |
| `api/revalidate.ts` | вебхук ревалидации |
| `sitemap.xml.ts`, `sitemap-ru.xml.ts`, `sitemap-en.xml.ts` | карта сайта: индекс и два urlset |
| `rss.xml.ts`, `en/rss.xml.ts` | ленты блога |
| `robots.txt.ts` | правила обхода и ссылка на карту |
| `[indexnowkey].txt.ts` | файл ключа IndexNow |
| `healthz.ts` | проверка живости для Dokploy |

## `scripts`

| Файл | Назначение |
| --- | --- |
| `check-islands.mjs` | gzip-бюджет чанков островов по `dist/client/_astro` |
| `check-budget.mjs` | вес первого экрана, JS, CSS, шрифты на мобильном профиле |
| `check-cls.mjs` | CLS на 390 и 1440, три прогона |
| `check-links.mjs` | обход ссылок и якорей, статусы и внешние хосты |
| `lighthouse.mjs` | Lighthouse: три прогона на адрес, медиана, пороги, отчёты в `.lighthouse/` |
| `e2e-app.mjs` | сборка с адресом мока и запуск `server.mjs` для прогонов |
| `indexnow.mjs` | ручная отправка адресов из `sitemap.xml` в IndexNow |
| `lib/app-server.mjs` | общий запуск мока и сервера приложения, порты, ожидание `/healthz` |

## `tests`

| Путь | Назначение |
| --- | --- |
| `tests/*.test.ts`, `tests/*.test.tsx` | 38 файлов юнит-тестов: модули, острова, SEO, прокси, ревалидация, секции |
| `tests/seo-fixtures.ts` | общие фикстуры SEO-проверок |
| `tests/e2e/*.spec.ts` | 14 файлов сценариев: хаб, формы, меню, аналитика, ссылки, доступность, edge-cases |
| `tests/e2e/mock-api.mjs` | мок платформы: страницы, коллекции, посты, тарифы, режимы ошибок |
| `tests/e2e/harness.ts`, `tests/e2e/config.ts` | сброс состояния мока, порты и адреса прогонов |
| `tests/visual/pages.spec.ts`, `tests/visual/sections.spec.ts` | снимки страниц и отдельных секций |
| `tests/visual/__screenshots__/<ширина>/` | 20 эталонных PNG: 5 кадров на 390, 768, 1024 и 1440 |

## `docs`

| Путь | Назначение |
| --- | --- |
| `docs/sitemap.md` | карта страниц, генерация `sitemap.xml`, ссылка в `robots.txt` |
| `docs/seo/landing-keymap-assistant.md` | карта ключей: секция, элемент, прогон |
| `docs/seo/briefs/assistant-landing.md` | бриф: объём текста по секциям, вопросы-возражения |
