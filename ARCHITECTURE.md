# Архитектура

## Окружение

Прод: Dokploy `https://deploy.w1do.ru`, проект `AiCraft` → `/production` → compose `aicraft-landing`
(`./docker-compose.yml`), домены `aicraft.agency` и `www.aicraft.agency`, HTTPS Let's Encrypt через Traefik.

## Сервисы compose

| Сервис | Что делает | Порт (expose) | Сеть |
| --- | --- | --- | --- |
| `web` | Astro SSR за `server.mjs` (`node ./server.mjs`), статика и HTML-страницы, sitemap/rss/robots, `/healthz` | 4321 | `dokploy-network` |

Других сервисов нет: база, Redis и фоновые воркеры не нужны. Сборка идёт в образ (`Dockerfile`),
`SITE_URL` передаётся build-аргументом и переменной окружения `web`.

## Переменные окружения `web`

Значения живут только в Dokploy Environment и в vault (проект `CMS`, сервис `AiCraft`).

| Переменная | Назначение |
| --- | --- |
| `SITE_URL` | Публичный origin сайта без пути и слэша на конце |
| `BACKEND_API` | Адрес платформы CMS |
| `BACKEND_API_KEY` | Публичный ключ проекта платформы |
| `PANEL_URL` | Панель, куда уходит посетитель после регистрации |
| `REVALIDATE_SECRET` | Секрет вебхука ревалидации (`X-Revalidate-Secret`) |
| `INDEXNOW_KEY` | Ключ IndexNow, он же имя файла `/<key>.txt` |

## Визуальный стиль

Светлая тема с какао-секциями. Единственный источник токенов — `src/styles/global.css`
(`:root` и `@theme inline`, Tailwind v4 CSS-first; `tailwind.config.*` нет). Опорные значения:
`--paper #FFFFFF`, `--paper-soft`, `--paper-warm`, `--frame #E5E7F4`, `--cocoa-900 #381410`,
`--primary #3D0005`, `--terracotta`, `--sand`, `--line`, `--ring`. Поверхности — `.surface`,
`.card-light`, `.card-cocoa`, `.section-light`, `.section-cocoa`; радиусы, тени и сетка —
переменные `--radius-*`, `--shadow-*`, `--container-max`, `--gutter`, `--section-py`.

Примитивы — `src/components/ui/`: `Button`, `Chip`, `Badge`, `IconButton`, `Card`, `Section`,
`Container`, `Carousel` (CSS scroll-snap, без JS-библиотек). Doodle-декор —
`src/components/ui/doodle/` (`Sticker`, `SelectionFrame`, `TrafficPill`, `HandwrittenTag`,
`Figure`, `SparkLogo`, `Landscape`, `Arrow`, `Underline`, `Cursor`); SVG и таблица источников —
`src/assets/doodle/README.md`. Мобильная навигация — бургер и drawer в
`src/components/blocks/Header.astro`.

Движение — `src/lib/client/motion.ts`: `[data-reveal]`, `[data-count]`, `[data-parallax]`.
Lenis и параллакс пейзажа (≤ 12px) включаются только от `64rem` и при отсутствии
`prefers-reduced-motion`; gsap и Lenis грузятся ленивыми чанками. Скрытие reveal (`motion-ok`)
включается только после успешной инициализации gsap: при ошибке импорта контент сразу виден,
а таймер-страховка и `ScrollTrigger.refresh()` после `load`/`fonts.ready`/ресайза не дают
элементам остаться прозрачными. «Парение» стикеров — CSS
в `Sticker.astro` (от `48rem`, только `no-preference`). Палитра и обоснования —
`openspec/redesign-light-cocoa-weblyai/design.md` (D1–D12).

## Шрифты

Onest Variable (SIL OFL 1.1), два self-hosted сабсета: `public/fonts/onest-cyrillic.woff2`
и `public/fonts/onest-latin.woff2`, лицензия — `public/fonts/OFL.txt`. `@font-face` объявлены
в `src/styles/global.css`: вес 400–700, `font-display: swap`, `unicode-range`; внешних CDN нет.
`BaseLayout.astro` прелоадит один сабсет по локали (ru — cyrillic, en — latin), второй браузер
догружает по `unicode-range`.

Пока шрифт не загружен, работает метрический fallback `Onest Fallback` поверх Arial/Liberation
Sans: `size-adjust: 104.3%`, `ascent-override: 93%`, `descent-override: 29.24%`,
`line-gap-override: 0%` — высота строки не меняется, вклад подмены в CLS нулевой.

`server.mjs` отдаёт `/fonts/` (как `/_astro/` и `/assets/`) с
`Cache-Control: public, max-age=31536000, immutable`. Поэтому файл шрифта не перезаписывают:
при обновлении меняют имя файла, правят `src` в `@font-face` и preload в `BaseLayout.astro`;
иначе браузер и CDN продолжат отдавать старый immutable-ответ.

## Favicon и тема

- `public/favicon.svg` — знак-искра: скруглённый квадрат `#3D0005`, искра `#E3B38D`.
- `public/apple-touch-icon.png` — 180×180.
- `src/layouts/BaseLayout.astro` и `src/components/ErrorPage.astro` подключают `rel="icon"`
  и `rel="apple-touch-icon"`, ставят `<meta name="theme-color" content="#FFFFFF">`.
- `src/styles/global.css` задаёт `color-scheme: light`.

Новые иконки кладутся по тем же путям — разметку head и страниц ошибок менять не нужно.

## Тесты

### Визуальная регрессия

Отдельный проект `playwright.visual.config.ts` (`testDir: ./tests/visual`), в `pnpm test:e2e`
не входит. `tests/visual/pages.spec.ts` снимает 4 вьюпорта (390×844, 768×1024, 1024×768,
1440×900) × 3 страницы (`/assistant`, `/assistant/telegram`,
`/blog/guides/kak-zapustit-bota-v-telegram`) — 12 PNG. Перед снимком:
`prefers-reduced-motion: reduce` (motion не создаёт твинов), прокрутка до низа для гидрации
`client:visible`-островов, догрузка ленивого демо, `document.fonts.ready`, декодирование
картинок; запросы `/api/collect` заглушаются. Сравнение: `maxDiffPixelRatio: 0.02`,
`animations: 'disabled'`, `caret: 'hide'`, маска `[data-count]`.

Baseline — `tests/visual/__screenshots__/<ширина>/<страница>.png`, например
`tests/visual/__screenshots__/390/assistant.png`. `snapshotPathTemplate` не содержит
`{platform}`: набор один для всех машин и CI, мелкие различия рендеринга шрифтов поглощает
допуск 2%.

Порты — `E2E_VISUAL_APP_PORT` / `E2E_VISUAL_MOCK_PORT` (по умолчанию 4640/4641); мок и сервер
поднимает Playwright, сборка идёт в `scripts/e2e-app.mjs` (`E2E_SKIP_BUILD=1` переиспользует
готовый `dist`).

```bash
pnpm test:visual         # сверка с baseline
pnpm test:visual:update  # перезапись baseline
```

Порядок обновления: дизайн изменён осознанно → `pnpm test:visual:update` → просмотреть diff PNG
(Playwright кладёт их в `test-results/`) → закоммитить только изменившиеся PNG отдельным
коммитом с причиной, не отключая тест. При смене шрифта, сетки или токенов обновление
обязательно; «зелёный» прогон без пересмотра диффов приёмкой не считается.

### e2e и модульные

- `pnpm test:e2e` — 14 сценариев, только chromium, `workers: 1`; мок `tests/e2e/mock-api.mjs`
  и собранный сервер на `E2E_APP_PORT` / `E2E_MOCK_PORT` (4630/4631).
- `pnpm test` — vitest; `pnpm typecheck` — `astro check`.

## Производительность

- `astro.config.mjs`: `inlineStylesheets: 'always'` — стили в HTML, без отдельного блокирующего
  запроса.
- CSS `@xyflow/react` импортируется как `?inline` внутри ленивого
  `src/components/islands/DemoCanvasFlow.tsx`; холст грузится по IntersectionObserver,
  `DemoSkeleton` держит 440px и не двигает контент.
- Hero не скрывается reveal-гейтом: `[data-reveal]` в нём нет, а начальное скрытие в CSS
  действует только под `.motion-ok [data-reveal]`; H1 и пейзаж остаются LCP-кандидатами.
- `pnpm lhci` (`scripts/lighthouse.mjs`) проверяет `/assistant`, `/assistant/telegram` и пост
  блога: performance ≥ 0.85, accessibility ≥ 0.95, seo ≥ 0.95, CLS ≤ 0.05. Порты — `LH_PORT` /
  `LH_MOCK_PORT` (4612/4611), отчёты — `.lighthouse/<slug>.json`.
- `pnpm check:islands` после `pnpm build`: gzip-бюджет 15 КБ (`ISLANDS_BUDGET_KB`) на чанк
  острова; группы `demo`, `motion`, `runtime` исключены.

## Выкат

`POST /api/compose.deploy {"composeId": …}`; статус — `/api/deployment.allByType?type=compose&id=…`.
Источник — приватный репозиторий `w1do/aicraft`, ветка `main`, GitHub App Dokploy, `autoDeploy` включён.

## Маркеры после выката

После деплоя (сначала staging, затем прод) проверить:

- HTTP 200: `/assistant`, `/assistant/telegram`, `/blog/guides/kak-zapustit-bota-v-telegram`;
  `/404` отдаёт стилизованную страницу со статусом 404.
- В HTML есть `--paper` со светлым значением `#FFFFFF` (в исходнике — `#ffffff`, после
  минификации — возможно `#fff`) и `onest`.
- В HTML нет `oklch(0.16`, `aurora-grid`, `glass-panel`, `#0b0b13`.
- `/favicon.svg` и `/apple-touch-icon.png` — 200.

```bash
curl -sS -o /dev/null -w '%{http_code}\n' https://aicraft.agency/assistant
curl -sS https://aicraft.agency/assistant | grep -Eio -- '--paper:[^;]*|onest' | head
curl -sS https://aicraft.agency/assistant | grep -Eic -- 'oklch\(0\.16|aurora-grid|glass-panel|#0b0b13'  # ожидается 0
curl -sS -o /dev/null -w '%{http_code}\n' https://aicraft.agency/favicon.svg
```
