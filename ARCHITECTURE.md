# Архитектура

## Окружение

Прод: Dokploy `https://deploy.w1do.ru`, проект `AiCraft` → `/production` → compose `aicraft-landing`
(`./docker-compose.yml`), домены `aicraft.agency` и `www.aicraft.agency`, HTTPS Let's Encrypt через
Traefik. Источник — приватный репозиторий `w1do/aicraft`, ветка `main`, GitHub App Dokploy,
`autoDeploy` включён.

## Сервисы compose

| Сервис | Что делает | Порт (expose) | Сеть |
| --- | --- | --- | --- |
| `web` | Astro SSR за `server.mjs` (`node ./server.mjs`): страницы, sitemap и фиды, `/healthz`, статика из `dist/client` | 4321 | `dokploy-network` |

Других сервисов нет: база, Redis и фоновые воркеры не нужны. Кэши живут в памяти процесса
(`src/lib/server/cache.ts`, `src/lib/server/html-cache.ts`), поэтому редеплой их просто сбрасывает.

## Образ и сборка

`Dockerfile` — четыре стадии: `base` (node:22-alpine + pnpm 12), `prod-deps` (`pnpm install --prod`),
`build-deps` → `build` (`ARG SITE_URL`, `pnpm run build`), `runtime` (только `node_modules`, `dist` и
`server.mjs`, пользователь `node`). `SITE_URL` передаётся build-аргументом и переменной окружения
`web`; `HOST=0.0.0.0` и `PORT=4321` заданы в образе.

`server.mjs`:

- отдаёт файлы `dist/client` (ETag, `Last-Modified`, `Range`), остальное передаёт в
  `dist/server/entry.mjs`;
- сжимает ответы 2xx с текстовым `Content-Type`: brotli, если клиент его предпочёл, иначе gzip;
  `Vary: Accept-Encoding` ставится всегда;
- `Cache-Control`: `/_astro/`, `/assets/`, `/fonts/` — `public, max-age=31536000, immutable`;
  прочие файлы — `public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800`.

## Потоки данных

### Запрос страницы

`server.mjs` → `dist/server/entry.mjs` → `src/middleware.ts` → маршрут из `src/pages/**` → шаблон из
`src/components/templates` (`LandingHub`, `LandingEntry`, `BlogFeed`, `BlogPost`) → сборщик данных
`src/components/templates/data.ts` → `src/lib/server/cms.ts` → `src/lib/api/client.ts` →
`BACKEND_API`.

- `src/middleware.ts` кэширует готовый HTML в памяти (200 записей, TTL 1 час) только для `GET`
  2xx `text/html` без `Location` и без `no-store`; из кэша отдаёт с `Cache-Control:
  public, max-age=60, s-maxage=3600`.
- `src/lib/server/cms.ts` оборачивает запросы в `apiCache` (TTL 1 час, 500 записей, теги вида
  `page:<slug>`, `collection:<slug>`, `list:posts:<locale>`, `list:categories`, `company`,
  `list:plans`) и склеивает одинаковые одновременные вызовы.
- Ответ платформы 503, `network_error` или `request_timeout` middleware превращает в страницу
  `/503` со статусом 503, `Retry-After` и `X-Robots-Tag: noindex`.
- Атрибуция: UTM и `ref` из адреса middleware кладёт в cookie `aicraft_attribution`
  (`HttpOnly`, `SameSite=Lax`, 30 дней, `Secure` на https — в том числе за прокси по
  `X-Forwarded-Proto`).

### Кэши и ревалидация

`POST /api/revalidate` (`src/pages/api/revalidate.ts` → `src/lib/server/revalidate.ts`) с заголовком
`X-Revalidate-Secret` (сравнение `timingSafeEqual`) принимает `paths`, `tags` и `all` (до 100
элементов в каждом списке). `tags` сбрасывают записи `apiCache`, `paths` — готовый HTML, `all` —
и то и другое; адреса из `paths` дополнительно уходят в IndexNow, сбой отправки ответ не меняет.
Пустой запрос без `paths`, `tags` и `all` — 400 `validation_failed`, без секрета — 401, другой
метод — 405.

Сервисный ключ IndexNow отдаётся файлом `/<INDEXNOW_KEY>.txt` (`src/pages/[indexnowkey].txt.ts`);
при незаданном ключе адрес отвечает 404.

### Заявка и регистрация

Форма заявки `src/features/lead-form/LeadForm.tsx` → `src/shared/lib/http.ts` (`postJson`) →
`POST /api/lead` → `src/pages/api/lead.ts` → `src/lib/server/proxy.ts` → `POST /api/v1/leads`.

- Тело — JSON, не больше 64 КБ; пустое или нечитаемое даёт 400, больше лимита — 413.
- Honeypot `website`: заполненное поле получает 200 `{ id: null }` и на платформу не уходит.
- Ошибки платформы отдаются как `{ error: { code, message, details } }`; 503, `network_error` и
  `request_timeout` превращаются в 503 с `Retry-After`.
- В заявку уходят `source`, `utm_*` и `page`; `X-Attribution` собирается из cookie.

`src/features/register-cta/RegisterDialog.tsx` → `POST /api/register` → `POST /api/v1/auth/register`,
после успеха кнопка ведёт в панель `PANEL_URL` (`src/shared/lib/panel.ts`).

### Аналитика

`src/features/analytics-goals/Analytics.astro` шлёт события `POST /api/collect` (`src/pages/api/collect.ts`,
до 100 событий за запрос) → `POST /api/v1/collect` платформы. Ответ всегда 202: нечитаемое тело и
сбой бэкенда аналитику не ломают и заявку не блокируют.

Цели объявлены в `src/shared/lib/analytics.ts` (`ANALYTICS_GOALS`): `page_view`, `cta_click_hero`,
`cta_click_header`, `cta_click_section`, `cta_click_cta`, `prompt_submit`, `demo_start`, `card_click`,
`scenario_tab_click`, `faq_open`, `form_start`, `form_submit_contact`, `popup_open`, `tel_click`,
`mailto_click`, `messenger_click`, `scroll_depth_50`, `scroll_depth_90`, `cookie_accept`,
`cookie_settings`. Счётчики Метрики и GA4 грузятся только после согласия: ID приходят из
`GET /api/v1/analytics/config`, плашку и настройки показывают `src/features/cookie-consent/` и
`src/features/consent-gate/`.

### Служебные адреса

| Адрес | Файл | Ответ |
| --- | --- | --- |
| `/healthz` | `src/pages/healthz.ts` | `ok`, `no-store` |
| `/robots.txt` | `src/pages/robots.txt.ts` | `Allow: /`, `Disallow: /api/`, ссылка на `sitemap.xml` |
| `/sitemap.xml` | `src/pages/sitemap.xml.ts` | индекс на `sitemap-ru.xml` и `sitemap-en.xml` |
| `/sitemap-ru.xml`, `/sitemap-en.xml` | `src/pages/sitemap-*.xml.ts` | urlset с `lastmod` и `xhtml:link` |
| `/rss.xml`, `/en/rss.xml` | `src/pages/rss.xml.ts`, `src/pages/en/rss.xml.ts` | RSS блога |
| `/<INDEXNOW_KEY>.txt` | `src/pages/[indexnowkey].txt.ts` | ключ IndexNow |
| `/api/lead`, `/api/register`, `/api/collect`, `/api/revalidate` | `src/pages/api/*` | прокси и вебхук |
| `/404`, `/503` | `src/pages/404.astro`, `src/pages/503.astro` | страницы ошибок в общей теме |
| любой неизвестный адрес | `src/pages/[...path].astro` | 404 со стилизованной страницей |

## Внешние API

Платформа CMS (`BACKEND_API`, по умолчанию `https://backend.w1do.ru`), один публичный ключ проекта:

| Метод | Путь | Назначение |
| --- | --- | --- |
| GET | `/api/v1/content/pages/{slug}` | страница: `assistant`, `assistant-en`, `cookies`, `cookies-en` |
| GET | `/api/v1/content/posts`, `/api/v1/content/posts/{slug}` | блог, курсорная пагинация |
| GET | `/api/v1/content/categories` | рубрики блога |
| GET | `/api/v1/content/collections/{collection}/entries` | коллекции: `channels`, `niches`, `combos`, `features`, `testimonials` и др. |
| GET | `/api/v1/site/company` | карточка реквизитов для JSON-LD `Organization` |
| GET | `/api/v1/analytics/config` | номера счётчиков Метрики и GA4 |
| GET | `/api/v1/pay/plans` | тарифы; пустой список скрывает секцию цен |
| POST | `/api/v1/leads` | заявка |
| POST | `/api/v1/auth/register` | регистрация перед панелью |
| POST | `/api/v1/collect` | события аналитики |

Клиент — `src/lib/api/client.ts` (`ApiClient`): таймаут, разбор `Retry-After`, ошибки в
`ApiError` с кодом и `details`. Серверный вход — `src/lib/api/server.ts`, который без
`BACKEND_API_KEY` сразу отвечает 503 `api_key_missing`.

Внешние сервисы помимо платформы: IndexNow (`https://api.indexnow.org/indexnow`), после согласия —
Яндекс Метрика и Google Analytics. Панель ассистента (`PANEL_URL`, по умолчанию
`https://assist.w1do.ru`) — отдельное приложение, лендинг только ссылается на неё.

## Переменные окружения

Схема объявлена в `astro.config.mjs` (`env.schema`), значения задаются в Dokploy Environment.
Доступ `server` — переменные не попадают в клиентский бандл.

| Переменная | Доступ | Обязательна | По умолчанию | Назначение |
| --- | --- | --- | --- | --- |
| `SITE_URL` | public | да, для сборки | — | публичный origin без пути и слэша; проверяется в `astro.config.mjs` |
| `BACKEND_API` | public | нет | `https://backend.w1do.ru` | адрес платформы |
| `BACKEND_API_KEY` | secret | да, для работы | — | публичный ключ проекта (`pk_…`); без него 503 |
| `PANEL_URL` | public | нет | `https://assist.w1do.ru` | панель после регистрации |
| `REVALIDATE_SECRET` | secret | да, для вебхука | — | секрет `X-Revalidate-Secret` |
| `INDEXNOW_KEY` | secret | нет | — | ключ IndexNow и имя файла `/<key>.txt` |
| `SITE_NOINDEX` | secret | нет | — | закрывает стенд от индексации: `1` или `true` |

Сервер (`server.mjs`): `PORT` (4321), `HOST` (`0.0.0.0`). Скрипты проверок читают свои переменные:
`LH_PORT`, `LH_MOCK_PORT`, `LH_RUNS`, `LH_URLS`, `LH_MAX_WAIT_MS` и пороги `LH_MIN_PERFORMANCE`,
`LH_MIN_ACCESSIBILITY`, `LH_MIN_BEST_PRACTICES`, `LH_MIN_SEO`, `LH_MAX_LCP`, `LH_MAX_CLS`,
`LH_MAX_TBT`; `BUDGET_PATH`, `BUDGET_JS_KB`, `BUDGET_CSS_KB`, `BUDGET_SCREEN_KB`, `BUDGET_FONTS`,
`BUDGET_SETTLE_MS`, `BUDGET_PORT`, `BUDGET_MOCK_PORT`; `CLS_PATH`, `CLS_RUNS`, `CLS_LIMIT`,
`CLS_PORT`, `CLS_MOCK_PORT`; `LINKS_PAGES`, `LINKS_PORT`, `LINKS_MOCK_PORT`, `LINKS_TIMEOUT_MS`;
`ISLANDS_BUDGET_KB`; `E2E_SKIP_BUILD`. Образец — `.env.example`.

## Оформление

Единственный источник токенов — `src/styles/global.css` (`:root` и `@theme inline`).

- Палитра: `--page`/`--tint` `#F1F5F9`, `--paper` `#FFFFFF`, `--tint-2`/`--line` `#E2E8F1`,
  `--ink` `#0E172C`, `--ink-soft` `#324258`, `--ink-muted` `#4F6076`, `--line-strong` `#7E8EA5`;
  акцент `--primary` `#1A53C6` (hover `#123F9C`, active `#0E3380`, текст белый); тёмные панели
  `--night-900` `#0E172C`, `--night-950` `#010412`, `--night-800` `#1D283D`.
- `--warm` `#FDB954` — микро-акцент только на тёмном и кольцо фокуса там же (`--focus-dark`); на
  светлом фокус `--focus` `#1A53C6`.
- Поверхности: `.panel`/`.panel--night`, `.card` и варианты, `.section--page/--panel/--night`,
  `.eyebrow`, `.prose-landing`; ритм задают `--container`, `--gutter`, `--section-py`, `--panel-py`,
  `--header-h`.
- Движение — `src/shared/lib/motion.ts`: `[data-reveal]` на IntersectionObserver и CSS-переходах
  из `global.css` (класс `motion-ok`, атрибут `data-revealed`), `[data-count]` на `requestAnimationFrame`;
  Lenis грузится ленивым чанком по первому взаимодействию и только на широком экране,
  при `prefers-reduced-motion` анимации не включаются, без IntersectionObserver контент сразу виден.

Дизайн-решения и обоснования — `openspec/redesign-salebot-chatbot/design.md`.

## Шрифты и иконки

Onest Variable (SIL OFL 1.1), два self-hosted сабсета: `public/fonts/onest-cyrillic.woff2` и
`public/fonts/onest-latin.woff2`, лицензия — `public/fonts/OFL.txt`. `@font-face` объявлены в
`src/styles/global.css`: вес 400–700, `font-display: swap`, `unicode-range`. `BaseLayout.astro`
прелоадит один сабсет по локали (ru — cyrillic, en — latin), второй браузер догружает по
`unicode-range`.

Пока шрифт не загружен, работает метрический fallback `Onest Fallback` поверх Arial:
`size-adjust: 104.3%`, `ascent-override: 93%`, `descent-override: 29.24%`, `line-gap-override: 0%` —
высота строки не меняется. Файлы `/fonts/` отдаются как `immutable`, поэтому шрифт обновляют
переименованием: новый файл, правка `src` в `@font-face` и preload в `BaseLayout.astro`.

Иконки — инлайновый линейный набор `src/shared/ui/icon/Icon.astro` по именам, знак бренда —
`src/shared/ui/spark-logo/SparkLogo.astro`. Фавикон — `public/favicon.svg` (знак-искра на
`#3D0005`), `public/apple-touch-icon.png` 180×180; `theme-color` — `#F1F5F9`, `color-scheme: light`.

## Тесты

| Прогон | Состав | Что проверяет |
| --- | --- | --- |
| `pnpm test` | 38 файлов / 335 тестов, vitest + jsdom | модули, острова через `@testing-library/react`, SEO-модули, прокси, ревалидация, порядок секций хаба |
| `pnpm test:e2e` | 14 файлов, chromium, `workers: 1` | хаб, формы и заявки, попапы и меню, аналитика и согласие, ссылки, доступность (axe), edge-cases |
| `pnpm test:visual` | 5 кадров × 4 ширины | `/assistant`, `/assistant/telegram`, пост гайда, секции `#demo` и `#comparison` |
| `pnpm lhci` | `/assistant`, `/assistant/telegram`, пост гайда | пороги Lighthouse |

- Мок платформы — `tests/e2e/mock-api.mjs`; сборка для прогонов — `scripts/e2e-app.mjs` (собирает с
  `BACKEND_API` мока, `E2E_SKIP_BUILD=1` переиспользует `dist`), затем `node server.mjs` на
  `E2E_APP_PORT`/`E2E_MOCK_PORT` (4630/4631).
- Эталоны лежат в `tests/visual/__screenshots__/<ширина>/`, допуск `maxDiffPixelRatio: 0.02`,
  `snapshotPathTemplate` без `{platform}` — набор один для всех машин. Снимок приводится в покой:
  `reducedMotion: 'reduce'`, прокрутка до низа для гидрации `client:visible`, догрузка холста демо,
  `document.fonts.ready`, маска `[data-count]`, `animations: 'disabled'`.
- Доступность проверяется в `tests/e2e/a11y.spec.ts` (`@axe-core/playwright`, теги wcag2a, wcag2aa,
  wcag21aa, best-practice), клавиатурный обход, попап заявки и FAQ на `<details>` — отдельными
  сценариями.
- Порты фиксированы, поэтому e2e, визуальные прогоны, Lighthouse, бюджеты и `pnpm build` не
  запускаются параллельно. В памяти ревалидация и HTML-кэш живут на процесс, между прогонами мок
  сбрасывает состояние через хелперы `tests/e2e/harness.ts`.

## Производительность

- `astro.config.mjs`: `inlineStylesheets: 'always'` — стили в HTML, отдельного блокирующего запроса
  нет; ассеты в `/_astro`.
- Холст демо — ленивый остров: `src/features/demo-canvas/DemoCanvasLazy.tsx` гидрируется по
  `client:media="(min-width: 48rem)"`, внутри `React.lazy` грузит `DemoCanvas` по
  `IntersectionObserver`, скелет `DemoSkeleton` держит высоту. Стили `@xyflow/react` подключаются
  как `?inline` внутри этого ленивого чанка.
- Hero не скрывается reveal-гейтом: `[data-reveal]` в `Hero.astro` нет, мокап — инлайновый SVG
  (`src/widgets/hero-section/HeroMock.astro`), растра в первом экране не требуется.
- Бюджеты: JS первого экрана ≤ 70 КБ gzip, CSS ≤ 50 КБ, первый экран ≤ 500 КБ, шрифтов ≤ 2
  (`pnpm check:budget` — браузерный замер `/assistant` на 390×844 и 1440×900, в зачёт худший
  профиль; JS — весь скриптовый трафик первого экрана: внешние чанки и инлайн-скрипты кроме
  `application/ld+json`); чанк острова ≤ 15 КБ gzip (`pnpm check:islands` — размеры клиентских
  чанков, группы `demo`, `motion`, `runtime` исключены). Текущий замер островов: 27 чанков,
  27,2 КБ gzip.
- Лид hero ограничен `45rem` (`src/widgets/hero-section/Hero.astro`), проза — `60ch` и `68ch` в
  `src/styles/global.css`.

## Выкат

`POST /api/compose.deploy {"composeId": …}`; статус — `/api/deployment.allByType?type=compose&id=…`.
Локальные браузерные прогоны перед выкатом — под общей блокировкой:

```bash
flock /tmp/aicraft-e2e.lock pnpm build && pnpm check:islands
flock /tmp/aicraft-e2e.lock pnpm test:e2e
flock /tmp/aicraft-e2e.lock pnpm test:visual
flock /tmp/aicraft-e2e.lock pnpm lhci
```

## Маркеры после выката

Сначала staging, затем прод:

- HTTP 200: `/assistant`, `/en/assistant`, `/assistant/telegram`, `/blog/guides/kak-zapustit-bota-v-telegram`,
  `/sitemap.xml`, `/sitemap-ru.xml`, `/sitemap-en.xml`, `/robots.txt`, `/healthz`.
- `/404` и неизвестный адрес отдают стилизованную страницу со статусом 404.
- В HTML есть `--page` `#f1f5f9`, `--primary` `#1a53c6` и `onest` (в собранных стилях значения
  записаны строчными).
- В HTML нет `oklch(0.16`, `aurora-grid`, `glass-panel`, `#0b0b13`, `cocoa-900`, `landscape`.
- `/favicon.svg` и `/apple-touch-icon.png` — 200.

```bash
curl -sS -o /dev/null -w '%{http_code}\n' https://aicraft.agency/assistant
curl -sS https://aicraft.agency/assistant | grep -Eio -- '--page:[^;]*|--primary:[^;]*|onest' | head
curl -sS https://aicraft.agency/assistant | grep -Eic -- 'oklch\(0\.16|aurora-grid|glass-panel|#0b0b13|cocoa-900|landscape'  # ожидается 0
curl -sS -o /dev/null -w '%{http_code}\n' https://aicraft.agency/favicon.svg
```
