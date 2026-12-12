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

Светлый корпоративно-продуктовый язык по ориентиру `salebot.pro/chat_bot`: поле страницы
`--page #F1F5F9`, белые панели, единственный сильный акцент `--primary #1a53c6`. Прежняя
какао-тема и doodle-слой сняты; палитра, контраст и обоснования —
`openspec/redesign-salebot-chatbot/design.md` (D1–D14). Единственный источник токенов —
`src/styles/global.css` (`:root` и `@theme inline`, Tailwind v4 CSS-first; `tailwind.config.*`
нет). Семантические имена (`--background`, `--card`, `--border`, `--input`, `--ring`)
сохранены, значения перевязаны на новую палитру.

- Палитра: `--page`/`--tint` `#F1F5F9`, `--paper #FFFFFF`, `--tint-2`/`--line` `#E2E8F1`,
  `--ink #0E172C`, `--ink-soft #324258`, `--ink-muted #4F6076`, `--line-strong #7E8EA5`;
  акцент `--primary #1a53c6` (hover `#123F9C`, active `#0E3380`, текст на нём — белый);
  тёмные панели — `--night-900 #0E172C`, `--night-950 #010412`, `--night-800 #1D283D`.
- `--warm #fdb954` — только микро-акцент на тёмном и кольцо фокуса там же (`--focus-dark`);
  на светлом фокус — `--focus #1a53c6`. Жёлтый текстом на светлом запрещён (1.8:1).
- Градиент акцентных слов H1 — `--accent-from #4A7BD8 → #1A53C6`, только на кегле ≥ 24px
  (светлый стоп даёт на `--page` 3.75:1 — AA для крупного текста).
- Радиусы: панель 60 (32 на ≤ 48rem, 24 на ≤ 30rem), карточка 20, кнопки и поля 12, модалка 16;
  кнопки 56/48/44 по высоте.
- Ритм: `--container 81rem`, `--gutter clamp(1.25rem,5vw,4.5rem)`, `--section-py`, `--panel-py`,
  `--grid-gap 12px`, `--header-h 80px` (60 на ≤ 48rem). Тени ровно в четырёх местах
  (`--shadow-header/dropdown/modal/input`); у карточек тени нет, hover — `translateY(-2px)`
  и `--line-strong`.

Поверхности — `.panel`/`.panel--night`, `.card`/`.card--tint/--accent/--dark`,
`.section--page/--panel/--night`, `.eyebrow`, `.prose-landing`. Примитивы — `src/components/ui/`:
`Button`, `Chip`, `Badge`, `IconButton`, `Card`, `Panel`, `Section`, `Container`, `Carousel`
(CSS scroll-snap, без JS-библиотек), `Icon` (линейный набор 24×24), `Marquee`, `Field`. От
doodle-слоя остался только знак бренда `src/components/ui/SparkLogo.astro` (`currentColor`);
пейзаж, стикеры, рамки, «парение» и `src/assets/doodle/*` удалены. Мобильная
навигация — бургер и полноэкранная панель в `src/components/blocks/Header.astro`.

Hero: поле `--page` с радиальным бликом `--hero-glow` 900×900, H1 40→64px (`--text-h1`),
продуктовый мокап `src/components/blocks/HeroMock.astro` — inline SVG в CSS-рамке, `aria-hidden`,
`aspect-ratio 16:10`, без растра. AI-ввод (`src/components/blocks/PromptCard.astro`): от `64rem` —
`position: fixed`, `bottom: 24px`, `z-index 60`, виден, пока hero в вьюпорте (атрибут
`data-prompt-out`); на узком экране — в потоке в конце hero, высота 48px. Скрытый `LeadPopup`
в hero гидратируется `client:idle` (см. «Тесты»).

Движение — `src/lib/client/motion.ts`: `[data-reveal]` (420ms, `translateY(16px)`, stagger 60ms),
`[data-count]`; селектор `[data-parallax]` в модуле остался, но в разметке не используется —
параллакса пейзажа нет. Lenis включается только от `64rem` и при отсутствии
`prefers-reduced-motion`; gsap и Lenis грузятся ленивыми чанками. Скрытие reveal (`motion-ok`)
включается только после успешной инициализации gsap: при ошибке импорта контент сразу виден,
а таймер-страховка и `ScrollTrigger.refresh()` после `load`/`fonts.ready`/ресайза не дают
элементам остаться прозрачными.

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
  и `rel="apple-touch-icon"`, ставят `<meta name="theme-color" content="#F1F5F9">` — цвет поля
  страницы.
- `src/styles/global.css` задаёт `color-scheme: light`.

Новые иконки кладутся по тем же путям — разметку head и страниц ошибок менять не нужно.

## Тесты

### Визуальная регрессия

Отдельный проект `playwright.visual.config.ts` (`testDir: ./tests/visual`), в `pnpm test:e2e`
не входит. `tests/visual/pages.spec.ts` снимает 4 вьюпорта (390×844, 768×1024, 1024×768,
1440×900) × 3 страницы (`/assistant`, `/assistant/telegram`,
`/blog/guides/kak-zapustit-bota-v-telegram`), `fullPage: true` — 12 PNG. Снимок приводится
в состояние покоя: `reducedMotion: 'reduce'` в конфиге (motion не создаёт твинов), прокрутка
до низа для гидрации `client:visible`-островов, догрузка ленивого демо-холста,
`document.fonts.ready`, декодирование картинок, заглушка на `/api/collect`; в кадре маска
`[data-count]`, `animations: 'disabled'`, `caret: 'hide'`. Сравнение: `maxDiffPixelRatio: 0.02` —
допуск на сглаживание шрифтов и субпиксельные сдвиги.

Скрытый `LeadPopup` в hero гидратируется `client:idle`, а не `client:visible`: у невидимого
острова видимая геометрия — полоска 1px, и таргет пересечения пропускался при прокрутке шагом
в высоту экрана, снимок ждал форму до таймаута. Обработчику события видимость не нужна.

Baseline — `tests/visual/__screenshots__/<ширина>/<страница>.png`, например
`tests/visual/__screenshots__/390/assistant.png`. `snapshotPathTemplate` не содержит
`{platform}`: набор один для всех машин и CI, мелкие различия рендеринга шрифтов поглощает
допуск 2%. Текущие 12 PNG сняты после редизайна и закоммичены одним коммитом (`ba4afda`).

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

- `pnpm test:e2e` — 17 сценариев, только chromium, `workers: 1`; мок `tests/e2e/mock-api.mjs`
  и собранный сервер на `E2E_APP_PORT` / `E2E_MOCK_PORT` (4630/4631).
- `pnpm test` — vitest, 23 файла / 192 теста; `pnpm typecheck` — `astro check` (161 файл,
  0 ошибок).
- Доступность — отдельный axe-прогон без скрипта в репозитории: 0 нарушений (`color-contrast`,
  порядок фокуса, `aria-*`) на `/assistant`, `/assistant/telegram`, посте и `/404` на 390 и 1440,
  также в модалке регистрации и мобильном меню; целей касания < 44×44 нет.
- Порты фиксированы: `pnpm test:e2e`, `pnpm test:visual` и `pnpm build` не запускать параллельно.

## Производительность

- `astro.config.mjs`: `inlineStylesheets: 'always'` — стили в HTML, без отдельного блокирующего
  запроса.
- CSS `@xyflow/react` импортируется как `?inline` внутри ленивого
  `src/components/islands/DemoCanvasFlow.tsx`; холст грузится по IntersectionObserver,
  `DemoSkeleton` держит 440px и не двигает контент.
- Hero не скрывается reveal-гейтом: `[data-reveal]` в нём нет, а начальное скрытие в CSS
  действует только под `.motion-ok [data-reveal]`. LCP — текст H1; мокап hero — inline SVG
  без растра. AI-ввод на ≥ 64rem `fixed` и в поток не входит, на узком экране стоит в потоке
  hero и геометрию соседей не сдвигает.
- `pnpm lhci` (`scripts/lighthouse.mjs`) проверяет `/assistant`, `/assistant/telegram` и пост
  блога: performance ≥ 0.85, accessibility ≥ 0.95, seo ≥ 0.95, CLS ≤ 0.05 (пороги не менялись).
  Порты — `LH_PORT` / `LH_MOCK_PORT` (4612/4611), отчёты — `.lighthouse/<slug>.json`.
  Фактические значения: `/assistant` и `/assistant/telegram` — 1.00/1.00/1.00, пост —
  0.99/1.00/1.00, CLS 0.000 на всех трёх.
- CLS холодного кэша (новый профиль, максимум из пяти прогонов) — 0.0049 на `/assistant`
  и `/assistant/telegram` при 1440, ≤ 0.0006 при 390. Остаток даёт ширина H1 при подмене
  шрифта. Ширины колонок задаются в `rem`, не в `ch`: `1ch` у Onest — 12px против 9px
  у `Onest Fallback`, и лимит `60ch` прыгал 720 ↔ 540px, сдвигая строки лида (CLS 0.0372
  до правки); лид hero ограничен `45rem` = 720px.
- `pnpm check:islands` после `pnpm build`: gzip-бюджет 15 КБ (`ISLANDS_BUDGET_KB`) на чанк
  острова; группы `demo`, `motion`, `runtime` исключены. Текущий прогон — 14 чанков, 18.4 КБ
  gzip суммарно, крупнейший island-чанк 3.0 КБ, нарушений 0.

## Выкат

`POST /api/compose.deploy {"composeId": …}`; статус — `/api/deployment.allByType?type=compose&id=…`.
Источник — приватный репозиторий `w1do/aicraft`, ветка `main`, GitHub App Dokploy, `autoDeploy` включён.

## Маркеры после выката

После деплоя (сначала staging, затем прод) проверить:

- HTTP 200: `/assistant`, `/assistant/telegram`, `/blog/guides/kak-zapustit-bota-v-telegram`;
  `/404` отдаёт стилизованную страницу со статусом 404.
- В HTML есть `--page` `#f1f5f9`, `--primary` `#1a53c6` и `onest` (в исходнике значения
  записаны строчными).
- В HTML нет `oklch(0.16`, `aurora-grid`, `glass-panel`, `#0b0b13`, `cocoa-900`, `landscape`.
- `/favicon.svg` и `/apple-touch-icon.png` — 200.

```bash
curl -sS -o /dev/null -w '%{http_code}\n' https://aicraft.agency/assistant
curl -sS https://aicraft.agency/assistant | grep -Eio -- '--page:[^;]*|--primary:[^;]*|onest' | head
curl -sS https://aicraft.agency/assistant | grep -Eic -- 'oklch\(0\.16|aurora-grid|glass-panel|#0b0b13|cocoa-900|landscape'  # ожидается 0
curl -sS -o /dev/null -w '%{http_code}\n' https://aicraft.agency/favicon.svg
```
