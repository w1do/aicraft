# Текущая дизайн-система AiCraft (снимок 2026-12-11)

Стек: Astro 6 SSR (`output: server`, `@astrojs/node` middleware) за своим `server.mjs`, React 19 острова,
Tailwind v4 CSS-first. Единственный источник токенов — `src/styles/global.css` (`:root` + `@theme inline`);
`tailwind.config.*` нет. Контент и SEO — из внешнего API платформы (`BACKEND_API`), локально — мок
`tests/e2e/mock-api.mjs`.

## Палитра (`:root`, global.css)

| Токен | Hex | Роль |
| --- | --- | --- |
| `--paper` | #ffffff | body, карточки, инпуты |
| `--paper-soft` | #faf7f3 | тёплый off-white: чередующиеся секции |
| `--paper-warm` | #f2e7dc | плейсхолдеры медиа, hover, код |
| `--line` | #eee9e4 | граница 1px карточек (контраст к белому 1.21:1) |
| `--line-strong` | #ded5cc | границы инпутов, активные разделители (1.36:1) |
| `--ink` | #171210 | основной текст |
| `--ink-muted` | #6e625b | лиды, описания (5.9:1 на белом) |
| `--cocoa-950` | #2a0a0c | hover primary |
| `--cocoa-900` | #381410 | какао-секции, подвал |
| `--cocoa-800` | #4a1d16 | панели на какао |
| `--primary` | #3d0005 | CTA-пилюли (17.5:1 с белым) |
| `--primary-hover` | #44020f | hover CTA |
| `--terracotta` | #d5863e | декор: пейзаж, иконки |
| `--terracotta-ink` | #8c4a1b | акцентный текст/ссылки (6.75:1) |
| `--sand` | #e3b38d | вторичный текст на какао (8.7:1) |
| `--sticker-red/-yellow/-green/-orange` | #d9534a / #f2c14e / #4fa36a / #e98a3c | стикеры |
| `--success/-warning/-destructive` | #2f7d4f / #8a5a16 / #b3362c | статусы |
| `--ring / --ring-on-cocoa` | #8c4a1b / #e3b38d | focus-visible |

Семантические `--background/-foreground/-card/-muted-foreground/-primary/-border/-input/-ring` сохранены
для совместимости; `--frame #e5e7f4` (лаванда) — только подложка страниц ошибок.

## Типографика

- Шрифт `Onest` Variable 400–700, self-hosted `public/fonts/onest-{cyrillic,latin}.woff2`,
  `font-display: swap`; метрический fallback `Onest Fallback` поверх Arial (`size-adjust 104.3%`).
- Шкала (`@theme inline`): `--text-h1 clamp(2.25→4.5rem)/1.05, ls -0.03em, w600`; `--text-h2 1.75→3rem/1.08`;
  `--text-h3 1.125→1.375rem/1.25`; `--text-lead 1.0625→1.25rem/1.55`; `--text-body 1rem/1.6`;
  `--text-small .875rem/1.5`. Минимальный кегль 14px.
- Markdown из CMS — `.prose-landing` (global.css): h2 1.375rem, h3 1.125rem, текст `--ink-muted`, ссылки
  `--terracotta-ink` с подчёркиванием.

## Ритм, сетка, формы

- `--container-max 75rem` (1200px), `--gutter clamp(1rem,4vw,2rem)`, `--grid-gap 1.5rem`,
  `--section-py clamp(3.5rem,7vw,7rem)`, `--header-h 4.5rem`.
- Радиусы: `--radius-sm .75rem`, `-md 1rem`, `-lg 1.25rem`, `-xl 1.75rem`, `-pill 999px`, `--radius 1rem`.
- Тени тёплые: `--shadow-1 0 1px 2px rgb(56 20 16/.06)`, `--shadow-2 0 8px 20px -14px …/.12`,
  `--shadow-3 0 12px 32px -16px …/.16`, `--shadow-cocoa 0 20px 60px -40px rgb(42 10 12/.35)`.
- Переходы: `--transition-fast 160ms`, `--transition-base 240ms`, ease-out.
- Поверхности: `.surface`, `.card-light` (+hover), `.card-cocoa`, `.section-light`, `.section-cocoa`;
  `.carousel-track` — CSS scroll-snap (1.15 карточки на 390, 3 на ≥1024).

## Примитивы (`src/components/ui/`)

`Button` (primary/вторичные, размеры md и др.), `Chip`, `Badge` (вариант live), `IconButton`, `Card`
(light/cocoa/photo, hover-сдвиг 2px), `Section` (tone light/cocoa/soft, id, frame), `Container`, `Carousel`.
Декоративные: `doodle/Sticker`, `SelectionFrame`, `TrafficPill`, `HandwrittenTag`, `Figure`, `SparkLogo`,
`Landscape`, `Arrow`, `Underline`, `Cursor`.

## Секции главной (`/assistant`, шаблон `src/components/templates/LandingHub.astro`)

Порядок: Hero → `#channels` → `#niches` → `#demo` → проза → `#steps` → `#section-faq` → `#cta` → `#lead`.

| Файл | Что делает |
| --- | --- |
| `blocks/Hero.astro` | центрированный H1/лид/две кнопки, prompt card поверх пейзажа, doodle-стикеры |
| `blocks/PromptCard.astro` | чипсы «Канал / Ниша / Что нужно» + CTA, открывает модалку заявки |
| `blocks/ChannelCards.astro` | светлая секция, 3 белые карточки каналов с буквенными аватарами |
| `blocks/NicheCards.astro` | какао-панель, H2 слева, лид+CTA справа, белые карточки ниш |
| `blocks/DemoSection.astro` | какао-полоса, холст конструктора в белой рамке (React Flow) |
| `blocks/Prose.astro` | markdown-тело страницы CMS |
| `blocks/Steps.astro` | фото-карточка (или тёплый градиент) + нумерованный таймлайн |
| `blocks/Faq.astro` | аккордеон на нативном `<details>` |
| `blocks/CtaStrip.astro` | какао-баннер с H2 и белой пилюлей |
| `blocks/LeadSection.astro` | белая карточка с формой заявки на `--paper-soft` |
| `blocks/Footer.astro` | какао-подвал: бренд, навигация, третья форма заявки |
| `blocks/Header.astro` | sticky-шапка с blur, навигация, RU/EN, CTA; на <lg — бургер + drawer |
| `blocks/Breadcrumbs`, `PostList`, `PostToc`, `RelatedLinks`, `FeaturesGrid`, `Testimonials`, `Pricing` | хлебные крошки, лента блога, TOC, перелинковка, сетки преимуществ |

Страницы шаблонов: `LandingEntry.astro` (канал/ниша/комбо/возможность), `BlogFeed.astro`, `BlogPost.astro`;
ошибки — `src/components/ErrorPage.astro` (собственный документ без шапки/подвала, фон `--frame`).

## Страницы и маршруты (`src/pages/`)

- `/` → 301 на `/assistant`; хаб — `assistant/index.astro`.
- `/assistant/[slug].astro` — канал или ниша; `/assistant/[channel]/[niche].astro` — комбо;
  `/assistant/features/[slug].astro` — возможности. Слаги и построение адресов — `src/lib/routes.ts`.
- `/blog`, `/blog/[category]`, `/blog/[category]/[slug]` — лента, рубрика, пост.
- `/en/...` — те же шаблоны под префиксом локали (EN-хаб — отдельная страница CMS `assistant-en`).
- `404.astro`/`[...path].astro` (404), `503.astro`; служебные `sitemap*.xml`, `rss.xml`, `robots.txt`,
  `healthz`, `[indexnowkey].txt`; API `api/collect|lead|register|revalidate`.

## Декор, SVG, иллюстрации hero

- Компоненты: `src/components/ui/doodle/*`; сами SVG — `src/assets/doodle/*.svg`
  (`figure-*.svg` — пиктограммы, `landscape.svg` — пейзаж hero, `arrow-*.svg`, `underline.svg`, `marker.svg`,
  `tag-frame.svg`); источники и правки — `src/assets/doodle/README.md`, лицензия free_commercial.
- `SparkLogo` и `Cursor` нарисованы в компонентах; знак в `public/favicon.svg`, `apple-touch-icon.png`.
- Обложки/медиа записей — из CMS (`cover`, `banner`), в моке — единый `public/e2e/cover.svg`.

## React-острова и движение

- Острова: `Analytics` (`client:idle`), `RegisterCta`/`LeadPopup`/`LeadForm`/`Field`/`Modal`
  (`client:visible`, портал + focus trap), `DemoCanvas*` (React Flow, ленивый чанк по IntersectionObserver,
  `DemoSkeleton` держит 440px), `DemoCanvasStatic` — статичная схема для узких экранов.
- Движение — `src/lib/client/motion.ts`: `[data-reveal]` (только под `.motion-ok`, ставится после загрузки
  gsap), `[data-count]`, `[data-parallax]` (пейзаж ≤12px). Lenis и параллакс только от `64rem` и при
  `no-preference`; gsap/lenis — ленивые чанки; при reduce/ошибке контент виден сразу. «Парение» стикеров —
  CSS в `Sticker.astro` (от 48rem). `data-reveal` есть в Steps, NicheCards, FAQ, CTA, LeadSection, BlogPost.

## Визуальная регрессия

- `playwright.visual.config.ts` (testDir `tests/visual`, порты 4640/4641), `tests/visual/pages.spec.ts`:
  4 вьюпорта (390/768/1024/1440) × 3 страницы (`/assistant`, `/assistant/telegram`, пост блога) = 12 PNG.
- Baseline — `tests/visual/__screenshots__/<ширина>/<имя>.png`; `maxDiffPixelRatio 0.02`,
  `reducedMotion: 'reduce'`, `animations: 'disabled'`, маска `[data-count]`.
- Обновление: дизайн изменён осознанно → `pnpm test:visual:update` → смотреть диффы в `test-results/` →
  закоммитить только изменившиеся PNG. Проверка — `pnpm test:visual`; e2e — `pnpm test:e2e`.
