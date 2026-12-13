# AiCraft

Лендинг ИИ-ассистентов для бизнеса на `aicraft.agency`: один хаб `/assistant` с секциями, страницы
каналов, ниш, связок и возможностей, блог и правовые документы. Astro 6 в режиме SSR, React 19 для
интерактивных островов, Tailwind v4. Тексты, SEO, медиа и тарифы приходят из платформы CMS — в
репозитории вёрстка, компоненты и серверный слой.

## Стек

- Astro 6, `output: 'server'`, адаптер `@astrojs/node` в режиме middleware; статику, сжатие и
  заголовки отдаёт собственный `server.mjs`.
- React 19 — только острова: формы, попапы, согласие на cookie, счётчики, холст демо. Страницы и
  секции — `.astro`, гидрация `client:visible` / `client:idle` / `client:media`.
- Tailwind v4 CSS-first: токены темы в `src/styles/global.css` (`:root` и `@theme inline`),
  `tailwind.config.*` нет.
- Светлый визуальный язык: поле `#F1F5F9`, белые панели, акцент `#1A53C6`, тёмные панели
  `#0E172C` и `#010412`.
- Шрифт Onest Variable (SIL OFL 1.1) двумя self-hosted woff2-сабсетами в `public/fonts`.
- Node.js ≥ 22.12.0, pnpm.

## Быстрый старт

```bash
pnpm install
pnpm dev          # http://localhost:4321
```

Сборка требует `SITE_URL` — публичный origin без пути и слэша на конце:

```bash
SITE_URL=https://aicraft.agency pnpm build
pnpm start        # node ./server.mjs
```

Для работы с настоящей платформой положите в `.env` адрес API и публичный ключ проекта — полный
список и значения по умолчанию в [ARCHITECTURE.md](ARCHITECTURE.md). Без `BACKEND_API_KEY` страницы
отдают стилизованную 503-заглушку, а не ошибку сервера.

## Команды

| Команда | Что делает |
| --- | --- |
| `pnpm dev` | dev-сервер Astro на 4321 |
| `pnpm build` | сборка в `dist/`; без `SITE_URL` падает с понятной ошибкой |
| `pnpm start` | прод-сервер `server.mjs`: статика из `dist/client`, brotli/gzip, SSR-обработчик |
| `pnpm preview` | предпросмотр собранного сайта силами Astro |
| `pnpm typecheck` | `astro check`: типы и разметка `.astro` |
| `pnpm test` | vitest: 38 файлов, 335 тестов |
| `pnpm test:e2e` | Playwright: 14 файлов сценариев, только chromium, `workers: 1`, мок платформы |
| `pnpm test:visual` | визуальная регрессия: 5 кадров × 4 ширины = 20 эталонов |
| `pnpm test:visual:update` | перезапись эталонов после осознанной правки дизайна |
| `pnpm check:islands` | gzip-бюджет клиентского чанка острова ≤ 15 КБ, запускать после `pnpm build` |
| `pnpm check:budget` | вес первого экрана `/assistant` на 390×844 и 1440×900, в зачёт худший профиль |
| `pnpm check:cls` | CLS на 390 и 1440, по три прогона |
| `pnpm check:links` | обход ссылок и якорей `/assistant` и `/en/assistant` |
| `pnpm lhci` | Lighthouse по `/assistant`, `/assistant/telegram` и посту гайда |

Пороги зашиты в скрипты и переопределяются переменными окружения:

- `pnpm lhci` (`scripts/lighthouse.mjs`): три прогона на адрес, в зачёт идёт медиана; performance
  ≥ 0,9, accessibility ≥ 0,95, best-practices ≥ 0,95, seo = 1, LCP ≤ 2,5 с, CLS ≤ 0,1, TBT ≤ 200 мс.
- `pnpm check:budget`: JS первого экрана ≤ 70 КБ gzip (весь скриптовый трафик замера: внешние
  чанки и инлайн-скрипты кроме `application/ld+json`), CSS ≤ 50 КБ, первый экран ≤ 500 КБ,
  шрифтов ≤ 2.
- `pnpm check:cls`: порог 0,1, ширины 390×844 и 1440×900.
- `pnpm check:islands`: чанк острова ≤ 15 КБ gzip; группы `demo`, `motion`, `runtime` исключены.

Сборка и браузерные проверки работают с общим `dist` и фиксированными портами (свой сервер и мок
платформы поднимает каждый прогон), поэтому на общей машине их запускают последовательно, через одну
блокировку:

```bash
flock /tmp/aicraft-e2e.lock pnpm build && pnpm check:islands
flock /tmp/aicraft-e2e.lock pnpm test:e2e
flock /tmp/aicraft-e2e.lock pnpm test:visual
flock /tmp/aicraft-e2e.lock pnpm lhci
```

Порты по умолчанию: e2e — 4630/4631, визуальные эталоны — 4640/4641, Lighthouse, бюджеты, CLS и
ссылки — 4612/4611. `E2E_SKIP_BUILD=1` переиспользует готовый `dist` вместо новой сборки.

Для e2e и визуальных прогонов нужен chromium: `pnpm exec playwright install chromium`.

## Документация

- [ARCHITECTURE.md](ARCHITECTURE.md) — сервисы, потоки данных, внешние API, переменные окружения,
  шрифты, тесты, бюджеты, выкат и маркеры после него.
- [STRUCTURE.md](STRUCTURE.md) — дерево папок с назначением каждой.
- [MAP.md](MAP.md) — где что лежит: сценарий → модуль → файлы → точка входа.
- [docs/sitemap.md](docs/sitemap.md) — карта страниц, генерация `sitemap.xml` и `robots.txt`.
- [docs/seo/landing-keymap-assistant.md](docs/seo/landing-keymap-assistant.md) — карта ключей по
  секциям хаба; [docs/seo/briefs/assistant-landing.md](docs/seo/briefs/assistant-landing.md) —
  бриф с объёмом текста и FAQ.
- `openspec/redesign-salebot-chatbot/` — проектные решения по редизайну: дизайн-система,
  предложение и чек-листы работ.

## Деплой

Dokploy, compose `aicraft-landing` из `docker-compose.yml`, домены `aicraft.agency` и
`www.aicraft.agency`. Источник — ветка `main`; CI — `.github/workflows/ci.yml`. Порядок выката,
переменные и проверки после него — в [ARCHITECTURE.md](ARCHITECTURE.md).
