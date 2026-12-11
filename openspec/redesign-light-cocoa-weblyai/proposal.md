# Proposal

## Why
Лендинг живёт на тёмной теме с неоновыми градиентами, стеклянными панелями и системным шрифтом:
`src/styles/global.css` содержит только тёмные токены (фон ≈ #090d17, primary ≈ #a192ff), фон body —
четыре радиальных градиента, шрифтовых файлов нет, мобильное меню — горизонтально скроллящийся ряд
пилюль. Визуал не совпадает с референсом WeblyAI, который задан как целевой дизайн-язык, а слабые
места (кегли, контраст, мобильная навигация, карусели) видны на 390px. Нужен полный перенос
дизайн-языка референса — светлая основа, какао-секции, doodle-стикеры, пилюли, карточки и
типографический ритм — с более качественным исполнением и без изменения контента, маршрутов,
SEO и аналитики.

## What Changes
- Светлая основная тема: paper #FFFFFF + какао-секции #381410, лавандовая подложка #E5E7F4,
  тёплые акценты из пейзажа (#D5863E, #E3B38D), тонкие границы #EEE9E4 вместо тёмных стеклянных панелей.
- Токены переписываются в `:root` и `@theme inline` файла `src/styles/global.css` (Tailwind v4
  CSS-first); `tailwind.config.*` не заводится. Тёмные значения `oklch` и утилиты
  `.glass-panel/.glass-subtle/.glass-hover/.text-gradient/.aurora-grid` уходят.
- Self-hosted variable-шрифт с кириллицей (Onest, OFL), два woff2-сабсета, preload, `font-display: swap`,
  подогнанный fallback; fluid-шкала на `clamp`, минимальный текст 16px, small ≥ 14px.
- Новый слой UI-примитивов `src/components/ui/`: пилюли, чипсы, карточки, светлые и какао-секции,
  doodle-набор (Sticker, SelectionFrame, TrafficPill, HandwrittenTag, Figure), карусель, IconButton.
- Переверстка всех блоков `src/components/blocks/*.astro` по структуре референса: header с бургером,
  hero с пейзажем и стикерами, prompt card, сетка «нам доверяют» из данных CMS, какао-секции ниш,
  шаги с фото-карточкой и таймлайном, карусель Features, какао-рамка демо-холста, светлый FAQ,
  какао-CTA и какао-подвал.
- Острова `src/components/islands/*` и `src/components/ErrorPage.astro` переводятся на светлые
  токены: поля, модалки, кнопки, focus-visible на светлом и на какао; DemoCanvas темизируется под
  светлую рамку, DemoSkeleton сохраняет высоту 440px.
- Мобильное меню заменяется на бургер + drawer с focus-trap и Esc; карусели — CSS scroll-snap
  с клавиатурой и aria.
- Новые ассеты в репозитории: оригинальные SVG (логотип-искра, стикеры, пиктограммы, слои пейзажа),
  шрифты в `public/fonts`, `public/favicon.svg` (сейчас ссылка есть, файла нет — 404).
- Тесты: добавляется отдельный проект визуальной регрессии (4 вьюпорта × 3 страницы), пороги
  Lighthouse расширяются до a11y ≥ 0.95 и CLS ≤ 0.05; 12 существующих e2e-сценариев остаются зелёными.

## Capabilities
### New Capabilities
- `visual-design-system`: светлая тема и токены, типографика и шрифты, doodle-система, hero и prompt
  card, раскладка секций по референсу, адаптивность и мобильное меню, доступность, медиа-фолбэки,
  визуальная регрессия — при неизменности SEO-инвариантов.

### Modified Capabilities
- Нет: `seo-landing-astro` не меняется. Контент и медиа по-прежнему только из API, маршруты, hreflang,
  JSON-LD, sitemap/RSS/IndexNow, конверсионные эндпоинты и аналитика сохраняются; меняется
  представление, а не контракт.

## Impact
- Файлы: `src/styles/global.css`; `src/layouts/BaseLayout.astro`; `src/components/blocks/*` (18 файлов,
  из них 16 подключены в шаблонах, `Pricing`/`Testimonials` — нет); `src/components/templates/*`
  (4 шаблона и 3 модуля данных); `src/components/islands/*` (11 компонентов и `scenario.ts`);
  `src/components/ErrorPage.astro`; новые `src/components/ui/*`, `src/lib/client/prompt.ts`,
  `public/fonts/*`, `public/favicon.svg`, `public/apple-touch-icon.png`; `scripts/lighthouse.mjs`
  (пороги и категория a11y); `playwright.visual.config.ts` + `tests/visual/*`; `src/lib/slots.ts`
  (только служебные подписи `uiText`); `ARCHITECTURE.md` при появлении новых артефактов.
- Подсистемы: серверный рендер секций (Astro), React-острова (модалки, формы, демо-холст), клиентский
  motion-слой (GSAP/Lenis), бюджеты островов, e2e и Lighthouse, визуальные baseline-снимки.
- Риски по бюджету JS: мобильный drawer и prompt-glue добавляют клиентский код; лимит 15 КБ gzip на
  чанк (кроме групп demo/motion/runtime) проверяется `pnpm check:islands`. Карусели делаются без JS
  (scroll-snap + aria), prompt card — Astro + микро-скрипт.
- Риски по Lighthouse: новые шрифты и декоративный SVG влияют на LCP; митигация — preload одного
  сабсета, SVG вместо растра, отсутствие сторонних скриптов, параллакс только через transform.
- Риски по CI: визуальная регрессия добавляет время; она выносится отдельным конфигом и не входит
  в 12 сценариев `pnpm test:e2e` (~6 c), жёсткий лимит CI 10 минут сохраняется.
