# Карта: где что лежит

Сценарий → модуль → файлы → точка входа. Дерево папок — в `STRUCTURE.md`, устройство сервисов и
переменные — в `ARCHITECTURE.md`.

## Точки входа

| Что | Куда приходит |
| --- | --- |
| Публичные страницы | `src/pages/**` → шаблон `src/components/templates/*` → виджеты |
| Заявка | `POST /api/lead` → `src/pages/api/lead.ts` → `src/lib/server/proxy.ts` → `POST /api/v1/leads` |
| Регистрация | `POST /api/register` → `src/pages/api/register.ts` → `POST /api/v1/auth/register`, затем панель `PANEL_URL` |
| Аналитика | `POST /api/collect` → `src/pages/api/collect.ts` → `POST /api/v1/collect` |
| Ревалидация | `POST /api/revalidate` с `X-Revalidate-Secret` → `src/lib/server/revalidate.ts` → сброс кэшей и IndexNow |
| Карта сайта | `/sitemap.xml` → `src/pages/sitemap.xml.ts` → `src/shared/seo/sitemap/sitemap.ts`, подробно — `docs/sitemap.md` |
| Проверка живости | `/healthz` → `src/pages/healthz.ts` |
| Общий каркас страницы | `src/layouts/BaseLayout.astro`: head, шапка, подвал, острова страницы |

## Сценарии

| Сценарий | Модуль | Файлы | Точка входа |
| --- | --- | --- | --- |
| Заявки | `src/features/lead-form/` | `LeadForm.tsx` → `src/shared/lib/http.ts` | `POST /api/lead` → `src/pages/api/lead.ts` → `src/lib/server/proxy.ts` |
| Форма в подвале | `src/widgets/site-footer/` | `Footer.astro` → `LeadForm` (`variant="footer"`, `source="footer"`) | та же ручка `/api/lead`, `data-form="lead:footer:footer"` |
| Форма секции `#lead` | `src/widgets/lead-section/` | `LeadSection.astro` → `LeadForm` (`source="hub"`) | `POST /api/lead`, `data-form="lead:footer:hub"` |
| Попап заявки | `src/features/lead-popup/` | `LeadTrigger.astro`, `trigger.ts`, `LeadDialog.tsx` | кнопка в HTML, модалка грузится по наведению и первому клику, при отказе загрузки — к форме `#lead`; открывается кнопкой в `#cta`, из AI-ввода (`source="prompt"`) и по событию `aicraft:lead-popup` |
| Лист ожидания канала | `src/widgets/cta-section/` | `CtaSection.astro` → `LeadTrigger` (`intent="waitlist"`) | `POST /api/lead` с `source` страницы |
| Регистрация | `src/features/register-cta/` | `RegisterTrigger.astro`, `trigger.ts`, `RegisterDialog.tsx` → `src/shared/lib/panel.ts` | модалка грузится по наведению и первому клику, при отказе загрузки — переход в панель; `POST /api/register` → `src/pages/api/register.ts` |
| AI-ввод в hero | `src/features/prompt-input/` | `PromptCard.astro`, `submit.ts`, `dock.ts` → `src/shared/lib/prompt.ts` | форма внутри hero, переносит текст в `#lead`, событие `aicraft:prompt` |
| Демо-холст | `src/features/demo-canvas/` | `DemoCanvasLazy.tsx` → `DemoCanvas.tsx` → `DemoCanvasFlow.tsx` | `src/widgets/demo-section/DemoSection.astro`, `client:media="(min-width: 48rem)"` |
| Демо без JS | `src/widgets/demo-section/` | `DemoScheme.astro`, `src/features/demo-canvas/DemoCanvasStatic.tsx` | статичная схема в HTML |
| Шапка и меню | `src/widgets/site-header/` | `Header.astro` → `src/features/mobile-menu/menu.ts`, `src/features/header-scroll/scroll.ts` | `BaseLayout.astro` |
| Переключатель языка | `src/widgets/site-header/` | `Header.astro`, адреса из `src/shared/lib/links.ts` | hreflang-пара из `src/shared/seo/hreflang/hreflang.ts` |
| Мобильная панель призыва | `src/features/sticky-cta-bar/` | `StickyCtaBar.astro`, `bar.ts`, `visibility.ts` | `BaseLayout.astro`, без React |
| Возврат наверх | `src/features/back-to-top/` | `BackToTop.astro`, `button.ts`, `scroll.ts` | `BaseLayout.astro`, без React |
| Согласие на cookie | `src/features/cookie-consent/` | `CookieConsent.astro`, `consent.ts` → `src/shared/lib/analytics.ts` | `BaseLayout.astro`, без React |
| Счётчики после согласия | `src/features/consent-gate/` | `ConsentGate.astro` | `BaseLayout.astro`, конфиг из `GET /api/v1/analytics/config` |
| Цели аналитики | `src/features/analytics-goals/` | `Analytics.astro`, имена целей — `src/shared/lib/analytics.ts` | `POST /api/collect` → `src/pages/api/collect.ts` |
| Глубина прокрутки | `src/features/scroll-depth/` | `ScrollDepth.astro` | `BaseLayout.astro`, цели `scroll_depth_50` и `scroll_depth_90` |
| UTM и источник заявки | `src/features/utm-capture/` + `src/middleware.ts` | `UtmCapture.astro`, `src/shared/lib/utm.ts`, `src/lib/api/attribution.ts` | cookie `aicraft_attribution` → заголовок `X-Attribution` в заявке |
| Попап при уходе | `src/features/exit-intent/` | `ExitIntent.astro`, `intent.ts`, `trigger.ts` | `BaseLayout.astro`, только десктоп, раз за сессию |
| Табы связок | `src/features/tab-switch/` | `TabSwitch.astro`, `Tab.astro`, `hash.ts` | `src/widgets/scenarios-section/ScenariosSection.astro` |
| Ссылки с целями | `src/features/tracked-link/` | `TrackedLink.astro` | карточки секций и связанные ссылки, цель `card_click` |
| FAQ | `src/widgets/faq-section/` | `FaqSection.astro` → `src/entities/faq-item/FaqItem.astro` на `<details>` | `#section-faq` в `LandingHub.astro`, вопросы из тела страницы |
| Сравнение | `src/widgets/comparison-section/` | `ComparisonSection.astro`, `rows.ts` → `src/shared/ui/comparison-table/ComparisonTable.astro` | `#comparison` |
| Тарифы | `src/widgets/pricing-section/` | `PricingSection.astro` → `src/entities/plan-card/PlanCard.astro` | `GET /api/v1/pay/plans`; пустой список — секции нет |
| Отзывы | `src/widgets/testimonials-section/` | `TestimonialsSection.astro` → `src/shared/ui/carousel/Carousel.astro` | коллекция `testimonials`; пусто — секции нет |
| Гайды в хабе | `src/widgets/guides-section/` | `GuidesSection.astro` → `src/entities/post-card/PostCard.astro` | `loadGuides` в `src/components/templates/data.ts`, до 6 карточек |
| Блог | `src/components/templates/BlogFeed.astro` | `src/pages/blog/index.astro`, `blog/[category]/index.astro` | `GET /api/v1/content/posts` с курсором `?after=` |
| Пост | `src/components/templates/BlogPost.astro` | `src/pages/blog/[category]/[slug].astro`, `src/widgets/post-toc/`, `related-links/` | `GET /api/v1/content/posts/{slug}` |
| Канал, ниша, связка, возможность | `src/components/templates/LandingEntry.astro` | `src/pages/assistant/[slug].astro`, `assistant/[channel]/[niche].astro`, `assistant/features/[slug].astro` | `GET /api/v1/content/collections/{collection}/entries` |
| Правовые страницы | `src/widgets/legal-page/LegalPage.astro` | `src/pages/docs/[slug].astro`, `src/lib/seo/legal-head.ts` | `GET /api/v1/content/pages/` со слагом `cookies` или `cookies-en`, `noindex` |
| 404 и 503 | `src/widgets/error-page/` | `ErrorPage.astro` | `src/pages/404.astro`, `src/pages/503.astro`, `src/pages/[...path].astro`, `src/middleware.ts` |
| SEO-голова страницы | `src/components/templates/seo.ts` | `pageHead`, `staticHead`, `breadcrumbItems` → `src/shared/seo/meta/`, `src/shared/seo/seo-head/SeoHead.astro` | `src/layouts/BaseLayout.astro` |
| JSON-LD | `src/shared/seo/json-ld/` | `jsonld.ts` в сборке `pageHead` | `<script type="application/ld+json">` в head |
| Карта сайта | `src/shared/seo/sitemap/`, `src/lib/server/seo/` | `sitemap.ts`, `sources.ts` | `src/pages/sitemap.xml.ts`, `sitemap-ru.xml.ts`, `sitemap-en.xml.ts` |
| Файл ключа IndexNow | `src/pages/[indexnowkey].txt.ts` | сравнение с `INDEXNOW_KEY` | `GET /<key>.txt` |
| Ревалидация контента | `src/lib/server/revalidate.ts` | `handleRevalidate`, `revalidateDeps` | `src/pages/api/revalidate.ts` |
| Тексты интерфейса | `src/lib/dictionary/` | `hub.ru.json`, `hub.en.json`, `index.ts` (`t`, `plural`) | заголовки секций, подписи, строки островов |
| Иконки лендинга | `src/shared/ui/icon/` | `Icon.astro`, `icons.generated.ts` ← `scripts/build-icon-map.mjs` ← `public/assets/**/*.svg` | любой компонент: `<Icon name="…" />`; имена, стили и исходные ключи — `docs/landing/assets-manifest.md` |
| Фон секций | `src/shared/ui/section-decor/` | `SectionDecor.astro`, `types.ts` — шесть вариантов узора | `Section.astro` и `Panel.astro` через проп `decor`, файлы в `public/assets/decor/`, таблица — `docs/landing/assets-manifest.md` |
| Тексты страниц | CMS | `src/lib/server/cms.ts`, `src/lib/slots.ts` (`splitBody`, `pageContent`) | `GET /api/v1/content/pages/{slug}` |

## Порядок секций хаба

Реестр — `TEMPLATE_SECTIONS.hub` в `src/lib/slots.ts`, разметка — `src/components/templates/LandingHub.astro`;
совпадение проверяет `tests/templates-slots.test.ts`.

| # | Секция | Компонент | Данные | Условие вывода |
| --- | --- | --- | --- | --- |
| 1 | `hero` | `widgets/hero-section/Hero` | `title`, `body#lead`, словарь | всегда |
| 2 | `stats` | `widgets/stats-section/StatsSection` | размеры каталогов и постов | всегда |
| 3 | `problem` | `widgets/problem-section/ProblemSection` | тела ниш | всегда |
| 4 | `channels` | `widgets/channels-section/ChannelsSection` | коллекция `channels` | всегда |
| 5 | `features` | `widgets/features-section/FeaturesSection` | коллекция `features` | всегда |
| 6 | `steps` | `widgets/steps-section/StepsSection` | `body#steps` | при непустом списке шагов (сейчас есть) |
| 7 | `demo` | `widgets/demo-section/DemoSection` | сценарий из кода | всегда |
| 8 | `scenarios` | `widgets/scenarios-section/ScenariosSection` | `combos`, `niches` | всегда |
| 9 | `niches` | `widgets/niches-section/NichesSection` | коллекция `niches` | всегда |
| 10 | `testimonials` | `widgets/testimonials-section/TestimonialsSection` | коллекция `testimonials` | только при данных |
| 11 | `comparison` | `widgets/comparison-section/ComparisonSection` | строки и словарь | всегда |
| 12 | `pricing` | `widgets/pricing-section/PricingSection` | `GET /api/v1/pay/plans` | только при данных |
| 13 | `security` | `widgets/security-section/SecuritySection` | правила и словарь | всегда |
| 14 | `guides` | `widgets/guides-section/GuidesSection` | посты блога | только при постах |
| 15 | `about` | `widgets/prose-section/ProseSection` | `body` страницы | всегда |
| 16 | `faq` | `widgets/faq-section/FaqSection` | `body#faq` | только при вопросах |
| 17 | `cta` | `widgets/cta-section/CtaSection` | `body#cta_text`, словарь | всегда |
| 18 | `lead` | `widgets/lead-section/LeadSection` | словарь | всегда |

Итого 18 позиций, из них 16 безусловных; `testimonials` и `pricing` не выводятся без данных CMS.
В en-версии хаба секций 15: постов на английском нет, поэтому `guides` не рендерится.

Страницы записей собирает `LandingEntry` по `kind`: `breadcrumbs` → `hero` → `body` → сценарии или
бенефиты (`FeaturesGrid`) → `steps` → связанные ссылки → FAQ → `cta` → `lead`. Точный состав —
`TEMPLATE_SECTIONS` в `src/lib/slots.ts`.

## Данные

| Коллекция или ресурс | Ключи полей | Где используется |
| --- | --- | --- |
| `channels` | `route_slug`, `channel_status`, `icon`, `lead` | `#channels`, страницы каналов, счётчики |
| `niches` | `route_slug`, `icon`, `lead`, `scenarios`, `body` | `#niches`, `#problem`, страницы ниш |
| `combos` | `channel`, `niche`, `steps`, `lead` | `#scenarios`, страницы связок |
| `features` | `route_slug`, `icon`, `lead` | `#features`, страницы возможностей, счётчики |
| `testimonials` | `author`, `quote`, `role`, `source`, `consent` | `#testimonials`; выводятся только при `consent: true`, сейчас коллекция пуста |
| `pages` | `title`, `body`, `seo` | хаб, правовые страницы |
| `posts` | `blocks`, `cover`, `primary_category_id`, `seo` | блог, `#guides`, лента и пост |
| `categories` | `name`, `slug` | рубрики блога и адреса постов |
| `site/company` | реквизиты | JSON-LD `Organization` |
| `pay/plans` | цена в минорных единицах, период | `#pricing` |
| `analytics/config` | номера счётчиков | `consent-gate`, `analytics-goals` |

Загрузка данных шаблонов — `src/components/templates/data.ts`; разбор тела страницы на лид, прозу,
шаги и FAQ — `splitBody` и `pageContent` в `src/lib/slots.ts`; markdown, заголовки и FAQ —
`src/shared/lib/content/markdown.ts`.
