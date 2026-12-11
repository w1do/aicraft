# AiCraft

SEO-лендинг ассистентов на Astro 6: SSR через `server.mjs`, React-острова, Tailwind v4.
Контент и SEO приходят из CMS-платформы; сайт публикуется на `aicraft.agency`.

## Стек

- Astro 6 (`output: 'server'`, `@astrojs/node` в режиме middleware) — статику и кэш отдаёт
  собственный `server.mjs`.
- React 19 для островов, Tailwind CSS v4; токены темы — `src/styles/global.css`
  (`:root` и `@theme inline`, без `tailwind.config.*`).
- Self-hosted Onest Variable, SVG-декор в репозитории, контент и медиа — из API платформы.
- Node.js ≥ 22.12.0.

## Быстрый старт

```bash
pnpm install
pnpm dev          # http://localhost:4321
```

Сборка требует `SITE_URL` — публичный origin сайта без пути и слэша на конце:

```bash
SITE_URL=https://aicraft.agency pnpm build
pnpm start        # node ./server.mjs
```

Переменные окружения, сервисы compose и деплой — в [ARCHITECTURE.md](ARCHITECTURE.md).

## Проверки

| Команда | Что проверяет |
| --- | --- |
| `pnpm test` | модульные тесты (vitest) |
| `pnpm typecheck` | типы и разметка Astro (`astro check`) |
| `pnpm test:e2e` | 14 e2e-сценариев Playwright на chromium с мок-платформой |
| `pnpm test:visual` | визуальная регрессия: 4 вьюпорта × 3 страницы, сверка с baseline |
| `pnpm test:visual:update` | перезапись baseline после осознанной правки дизайна |
| `pnpm check:islands` | gzip-бюджет клиентских чанков (15 КБ), запускать после `pnpm build` |
| `pnpm lhci` | Lighthouse: performance ≥ 0.85, accessibility ≥ 0.95, seo ≥ 0.95, CLS ≤ 0.05 |

Для e2e и визуальных тестов нужен chromium: `pnpm exec playwright install chromium`.

Baseline визуальных тестов лежит в `tests/visual/__screenshots__/<ширина>/`. Процедура
обновления и порты описаны в `ARCHITECTURE.md`, раздел «Тесты».

## Шрифты и иконки

Шрифт — Onest Variable (SIL OFL 1.1), два woff2-сабсета в `public/fonts/`; один preload по
локали, `font-display: swap` и метрический fallback. Файлы шрифтов отдаются с
`Cache-Control: immutable`, поэтому обновляются переименованием (см. `ARCHITECTURE.md`,
раздел «Шрифты»). Иконки — `public/favicon.svg` и `public/apple-touch-icon.png`; doodle-ассеты
и их источники — [src/assets/doodle/README.md](src/assets/doodle/README.md).

## Документация

- [ARCHITECTURE.md](ARCHITECTURE.md) — окружение, переменные, визуальный стиль, шрифты,
  тесты, производительность, выкат и маркеры после него.
- [openspec/redesign-light-cocoa-weblyai/design.md](openspec/redesign-light-cocoa-weblyai/design.md) —
  дизайн-решения D1–D12 (палитра, типографика, сетка, движение, приёмка).
- [openspec/redesign-light-cocoa-weblyai/proposal.md](openspec/redesign-light-cocoa-weblyai/proposal.md)
  и [tasks.md](openspec/redesign-light-cocoa-weblyai/tasks.md) — объём работ и чек-листы.

## Деплой

Dokploy, compose `aicraft-landing`; порядок выката и проверки — в `ARCHITECTURE.md`
(разделы «Выкат» и «Маркеры после выката»).
