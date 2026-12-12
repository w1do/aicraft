# AiCraft

SEO-лендинг ассистентов на Astro 6: SSR через `server.mjs`, React-острова, Tailwind v4.
Контент и SEO приходят из CMS-платформы; сайт публикуется на `aicraft.agency`.

## Стек

- Astro 6 (`output: 'server'`, `@astrojs/node` в режиме middleware) — статику и кэш отдаёт
  собственный `server.mjs`.
- React 19 для островов, Tailwind CSS v4; токены темы — `src/styles/global.css`
  (`:root` и `@theme inline`, без `tailwind.config.*`).
- Светлая корпоративно-продуктовая тема: поле `#F1F5F9`, белые панели радиусом 60, акцент
  `#1A53C6`; продуктовый мокап hero — inline SVG, doodle-слой удалён (остался знак `SparkLogo`).
- Self-hosted Onest Variable, контент и медиа — из API платформы.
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
| `pnpm test` | модульные тесты (vitest): 23 файла, 192 теста |
| `pnpm typecheck` | типы и разметка Astro (`astro check`) |
| `pnpm test:e2e` | 17 e2e-сценариев Playwright на chromium с мок-платформой |
| `pnpm test:visual` | визуальная регрессия: 4 вьюпорта × 3 страницы = 12 снимков, сверка с baseline |
| `pnpm test:visual:update` | перезапись baseline после осознанной правки дизайна |
| `pnpm check:islands` | gzip-бюджет клиентских чанков (15 КБ), запускать после `pnpm build` |
| `pnpm lhci` | Lighthouse: performance ≥ 0.85, accessibility ≥ 0.95, seo ≥ 0.95, CLS ≤ 0.05 |

Для e2e и визуальных тестов нужен chromium: `pnpm exec playwright install chromium`.
Порты у прогонов фиксированы, поэтому `pnpm test:e2e`, `pnpm test:visual` и `pnpm build`
не запускаются параллельно.

Baseline визуальных тестов лежит в `tests/visual/__screenshots__/<ширина>/` (12 PNG, сняты
после редизайна). Процедура обновления и порты описаны в `ARCHITECTURE.md`, раздел «Тесты».

## Шрифты и иконки

Шрифт — Onest Variable (SIL OFL 1.1), два woff2-сабсета в `public/fonts/`; один preload по
локали, `font-display: swap` и метрический fallback. Файлы шрифтов отдаются с
`Cache-Control: immutable`, поэтому обновляются переименованием (см. `ARCHITECTURE.md`,
раздел «Шрифты»). Иконки — линейный набор `src/components/ui/Icon.astro`, знак бренда
`src/components/ui/SparkLogo.astro`, фавикон — `public/favicon.svg` и
`public/apple-touch-icon.png`.

## Документация

- [ARCHITECTURE.md](ARCHITECTURE.md) — окружение, переменные, визуальный стиль, шрифты,
  тесты, производительность, выкат и маркеры после него.
- [openspec/redesign-salebot-chatbot/design.md](openspec/redesign-salebot-chatbot/design.md) —
  дизайн-решения D1–D14 (палитра, типографика, сетка, движение, приёмка); сменил тему
  `openspec/redesign-light-cocoa-weblyai/`.
- [openspec/redesign-salebot-chatbot/proposal.md](openspec/redesign-salebot-chatbot/proposal.md)
  и [tasks.md](openspec/redesign-salebot-chatbot/tasks.md) — объём работ и чек-листы.

## Деплой

Dokploy, compose `aicraft-landing`; порядок выката и проверки — в `ARCHITECTURE.md`
(разделы «Выкат» и «Маркеры после выката»).
