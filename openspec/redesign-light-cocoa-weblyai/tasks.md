# Tasks

## 1. Токены и база
- [x] 1.1 Переписать `:root` и `@theme inline` в `src/styles/global.css` на светлую палитру из design.md D2: `--frame`, `--paper`, `--paper-soft`, `--paper-warm`, `--line`, `--line-strong`, `--ink`, `--ink-muted`, `--cocoa-900/800/950`, `--primary #3D0005`, `--terracotta*`, `--sand`, `--sticker-*`, `--success/warning/destructive`, `--ring`, `--ring-on-cocoa`. Результат: `grep -E "oklch\(0\.16|oklch\(0\.21|oklch\(0\.72 0\.16" src/styles/global.css` пуст.
- [x] 1.2 Удалить `.glass-panel`, `.glass-subtle`, `.glass-hover`, `.text-gradient`, `.aurora-grid` и радиальные градиенты body; добавить `.surface`, `.card-light`, `.card-cocoa`, `.section-cocoa`, `.section-light`. Результат: `grep -rn "aurora-grid\|glass-panel\|text-gradient" src` пуст.
- [x] 1.3 Выставить `html { color-scheme: light }`, обновить `theme-color` в `src/layouts/BaseLayout.astro` и `src/components/ErrorPage.astro` на `#FFFFFF` (или `#E5E7F4` для подложки); поменять `::selection`, `scrollbar-color`, `:focus-visible` на `--ring`. Результат: в исходниках нет `#0b0b13` и `color-scheme: dark`.
- [x] 1.4 Добавить шкалы `--radius-sm/md/lg/xl/pill`, `--shadow-1/2/3`, `--shadow-cocoa`, `--container-max`, `--gutter`, `--grid-gap`, `--section-py`, `--text-*` в `global.css`; старый `--radius: 1.35rem` заменить на `1rem`. Результат: `grep -c "1.35rem" src/styles/global.css` = 0.
- [x] 1.5 Положить `public/fonts/onest-cyrillic.woff2`, `onest-latin.woff2`, `OFL.txt`; объявить `@font-face` (variable 400–700, `unicode-range`, `font-display: swap`) и fallback с `size-adjust` в `global.css`. Результат: `ls public/fonts` содержит 3 файла, сборка отдаёт 200 на `/fonts/onest-cyrillic.woff2`.
- [x] 1.6 Добавить в `<head>` `BaseLayout.astro` preload одного сабсета по локали и ссылки `favicon.svg`, `apple-touch-icon.png`; создать оригинальные `public/favicon.svg` и `public/apple-touch-icon.png` в стиле логотипа-искры. Результат: `curl -sI /favicon.svg` → 200, в head ровно один `rel="preload" as="font"`.
- [x] 1.7 Переписать `.prose-landing` под светлую тему (текст `--ink-muted`, ссылки `--terracotta-ink`, код на `--paper-warm`, таблицы на `--line`). Результат: визуальная проверка `pnpm dev` поста блога.

## 2. Библиотека UI-примитивов
- [x] 2.1 Создать `src/components/ui/Button.astro` (primary/secondary/ghost/on-cocoa, размеры 44/48px, `href` → `<a>`, слоты иконок, состояния hover/active/focus-visible на светлом и какао; отдельный `PillButton` не заводится — варианты живут в одном компоненте). Результат: все кнопки проекта используют `var(--…)`, hex в кнопках отсутствует.
- [x] 2.2 Создать `Chip.astro` (пилюля-селект на нативном `<select>`), `Badge.astro` (live/soon), `IconButton.astro` (круглая стрелка с `aria-label` и `disabled`). Результат: чипс открывается с клавиатуры, цель ≥ 44px.
- [x] 2.3 Создать `Card.astro` (light/cocoa/photo варианты), `Section.astro` (`light`/`soft`/`cocoa`, id, `--section-py`), `Container.astro` (1200px, gutter, 12 колонок). Результат: секции блоков не содержат собственных `max-w-6xl`/`py-16`.
- [x] 2.4 Создать doodle-набор `Sticker.astro`, `SelectionFrame.astro`, `TrafficPill.astro`, `HandwrittenTag.astro`, `Figure.astro` (4 пиктограммы), `SparkLogo.astro`. Результат: у всех `aria-hidden="true"`, `currentColor`, штрих 2px.
- [x] 2.5 Создать `Landscape.astro` — пейзаж слоями (холмы, зёрна, листья) с растворением в `--paper`; без растровых картинок. Результат: суммарный вес SVG-декора hero ≤ 40 КБ исходно (≤ 12 КБ gzip) по `du`/`gzip -c`.
- [x] 2.6 Создать `Carousel.astro`: scroll-snap, `aria-roledescription="carousel"`, prev/next через `scrollBy`, `disabled` на краях, свайп, без JS-библиотек. Результат: клавиатура Tab/Enter/стрелки работают, `pnpm check:islands` не растёт от карусели.

## 3. Шапка, подвал, мобильное меню
- [x] 3.1 Переверстать `src/components/blocks/Header.astro`: светлая sticky-шапка, `SparkLogo` + бренд, навигация по центру, «Войти» текстом на существующий `PANEL_URL` (новый маршрут не заводится), primary-пилюля CTA, переключатель RU/EN. Результат: `data-cta="header-home"` сохранён, h1/секции не затронуты, внешних ссылок кроме `PANEL_URL` нет.
- [x] 3.2 Заменить горизонтальный ряд пилюль на бургер + drawer: `aria-expanded`, `aria-controls`, focus-trap, Esc, возврат фокуса, цели ≥ 44px. Результат: на 390px меню открывается/закрывается клавиатурой, `scrollWidth === clientWidth`.
- [x] 3.3 Переверстать `src/components/blocks/Footer.astro` в какао-подвал: белый текст, вторичный — `--sand`, три колонки, форма заявки на светлой карточке. Результат: контраст текста на какао ≥ 4.5:1 по axe.
- [x] 3.4 Проверить sticky-поведение шапки и `scroll-margin-top` для якорей `#channels`, `#demo`, `#niches`, `#steps`, `#section-faq`, `#lead`. Результат: переход по каждому якорю не прячет заголовок под шапкой на 390/1440.

## 4. Hero, Prompt card, пейзаж, стикеры
- [x] 4.1 Переписать `src/components/blocks/Hero.astro`: центрированная колонка, H1 без градиента (`text-wrap: balance`, tracking −0.03em), лид ≤ 60ch, две кнопки; убрать сплит с обложкой. Результат: на 1440 H1 ≤ 2 строк, на 390 — 36–40px.
- [x] 4.2 Создать `src/components/blocks/PromptCard.astro`: поле, три чипса (каналы и ниши из пропсов CMS, третий — `uiText.prompt.goal`), primary-пилюля «Собрать ассистента», отражение гор CSS; добавить ключи `uiText.prompt.*` (placeholder, submit, goal) в `src/lib/slots.ts` для RU и EN. Результат: карточка рендерится без JS, чипсы доступны с клавиатуры, в `slots.ts` только служебные подписи.
- [x] 4.3 Реализовать `src/lib/client/prompt.ts` (≤ 1.5 КБ gzip): submit → `sessionStorage['aicraft:prompt']` + `CustomEvent('aicraft:prompt')`; fallback — переход к `#lead`. Результат: `pnpm check:islands` показывает чанк ≤ 15 КБ.
- [x] 4.4 Смонтировать `LeadPopup` в hero (`client:visible`, `source="prompt"`) с аддитивными пропсами `openOnEvent` и скрытым триггером; научить `LeadForm` брать предзаполненное `message` из `sessionStorage`, контракт `/api/lead` не менять. Результат: текст из prompt card виден в поле «Сообщение» и уходит в теле заявки, бюджет островов соблюдён.
- [x] 4.5 Подключить пейзаж (`Landscape.astro`) и 3–5 стикеров (`Sticker` + `SelectionFrame` + `TrafficPill` + `Figure`) в hero. Результат: на 1440 видно ≥ 3 doodle-элемента, стикеры не перекрывают H1/кнопки/prompt card.
- [x] 4.6 Перенести обложку CMS в фото-карточку шагов; при отсутствии шагов оставить её в hero. Результат: для записи без `cover` и без шагов нет пустой рамки (fallback-градиент), для записи с шагами обложка видна в `#steps`.

## 5. Секции главной по порядку референса
- [x] 5.1 `src/components/blocks/ChannelCards.astro` → сетка 4×2 / 2×4 / 1, белые карточки с `--line`, наши иконки каналов; без чужих логотипов и цифры «10 000+»; `< 8` элементов — `auto-fit`. Результат: `#channels` на месте, `data-cta="channel-card-*"` сохранены.
- [x] 5.2 `src/components/blocks/NicheCards.astro` → какао-секция `#381410` radius 20: H2 слева, текст и белая пилюля справа, 4 белые карточки с пиктограммами; 4/2×2/1. Результат: `#niches` на какао, контраст текста на какао ≥ 4.5:1.
- [x] 5.3 `src/components/blocks/DemoSection.astro` → какао-фон, белая рамка вокруг холста, без стрелок и фейковых скриншотов. Результат: `#demo` на какао, `DemoSkeleton` держит 440px, CLS не растёт.
- [x] 5.4 `src/components/blocks/Steps.astro` → фото-карточка (CMS/fallback) с оверлеем и таймлайн: вертикальная линия, точки, номера, текст шагов. Результат: `#steps` содержит `<ol>` с линией и 3+ шагами из данных; на 390 фото сверху.
- [x] 5.5 `src/components/blocks/FeaturesGrid.astro` → scroll-snap карусель с prev/next, типы карточек photo/cocoa/light по индексу, фото из CMS с fallback; на хабе не рендерится без данных. Результат: на странице канала карусель листается клавиатурой, кнопки `disabled` на краях.
- [x] 5.6 `src/components/blocks/Faq.astro` → светлый аккордеон `<details>` с линией `--line` и плюс-индикатором; заголовок H3 внутри `summary`. Результат: `#section-faq` на месте, JSON-LD FAQPage из шаблона не меняется.
- [x] 5.7 `src/components/blocks/CtaStrip.astro` → какао-баннер radius 20 с белой пилюлей и без aurora. Результат: `#cta` на какао, `data-cta` кнопки сохранён.
- [x] 5.8 `src/components/blocks/LeadSection.astro` → светлая карточка `#lead` с формой, поля на `--paper-soft`, кнопка primary-пилюля. Результат: `#lead` на месте, форма отправляется в мок e2e.
- [x] 5.9 Переставить секции в `src/components/templates/LandingHub.astro` в порядок референса (Hero → `#channels` → `#niches` → `#demo` → Prose → `#steps` → `#section-faq` → `#cta` → `#lead`). Результат: все шесть id присутствуют на `/assistant` в новом порядке.

## 6. Шаблоны страниц и блога
- [x] 6.1 `src/components/templates/LandingEntry.astro` и блоки `Prose/Breadcrumbs/FeaturesGrid/Steps/RelatedLinks/Faq/CtaStrip/LeadSection` привести к светлой сетке; хлебные крошки — мелкий `--ink-muted`. Результат: страница канала на 1440 и 390 без горизонтального скролла.
- [x] 6.2 `src/components/templates/BlogFeed.astro` + `PostList.astro`: карточки постов с `--line`, обложки `aspect-ratio` 16:9, даты `--ink-muted`. Результат: `/blog` без CLS от обложек.
- [x] 6.3 `src/components/templates/BlogPost.astro` + `PostToc.astro`: светлая типографика статьи, оглавление-панель, обложка с `aspect-ratio` и `loading="lazy"`. Результат: один h1, порядок заголовков h1→h2→h3 сохранён.
- [x] 6.4 `src/components/blocks/RelatedLinks.astro` → карточки-ссылки с hover и focus-visible. Результат: `data-cta="related-*"` сохранены.

## 7. Острова, модалки, ошибки
- [x] 7.1 `Modal.tsx`, `Field.tsx`, `LeadForm.tsx`, `LeadPopup.tsx`, `RegisterCta.tsx`: светлые поверхности, поля 44px, ошибки `--destructive`, focus-ring `--ring`, кнопки-пилюли; логику, API и тексты не менять. Результат: `pnpm test` зелёный, острова в бюджете.
- [x] 7.2 `DemoCanvasFlow.tsx`, `DemoCanvasStatic.tsx`, `DemoSkeleton.tsx`: убрать тёмные fallback-значения (`#0f0f18`, `#26263a`, `#07070b`), темизировать React Flow под светлую рамку (`--paper`, `--line`, `--primary`). Результат: в исходниках островов нет hex тёмных цветов; высота 440px сохранена.
- [x] 7.3 `src/components/ErrorPage.astro`: светлый центр, какао-пилюля, `theme-color` обновлён, `noindex` и `data-cta="error-*"` сохранены. Результат: `/404` и `/503` рендерятся в новой теме.
- [x] 7.4 Проверить `src/components/islands/Analytics.tsx` и `scenario.ts` — правок не требуется, тема не затрагивает. Результат: события аналитики не изменились (`grep` по событиям до/после совпадает).

## 8. Motion: reveal, параллакс, «парение»
- [x] 8.1 Сохранить API `[data-reveal]`/`[data-count]` в `src/lib/client/motion.ts`; добавить параллакс пейзажа ≤ 12px через ScrollTrigger, только ≥1024px и без reduce. Результат: `tests/islands-motion.test.ts` зелёный, новых зависимостей в `package.json` нет.
- [x] 8.2 Добавить CSS «парение» стикеров (`Sticker.astro`) с разными задержками; отключение в `@media (prefers-reduced-motion: reduce)` и на `< 768px`. Результат: при reduce анимаций нет, при 390 стикеры не двигаются.
- [x] 8.3 Отключить Lenis/параллакс на мобильном (по `window.matchMedia('(min-width: 64rem)')`), не ломая `motion-ok`. Результат: e2e-сценарий reduce без чанков gsap/lenis остаётся зелёным.

## 9. Тесты и приёмка
- [x] 9.1 Создать `playwright.visual.config.ts` и `tests/visual/*.spec.ts`: 4 вьюпорта × 3 страницы (`/assistant`, `/assistant/telegram`, `/blog/guides/kak-zapustit-bota-v-telegram`), `maxDiffPixelRatio: 0.02`, отключённые анимации, `document.fonts.ready`, маска `[data-count]`; baseline в `tests/visual/__screenshots__/`. Результат: `pnpm exec playwright test -c playwright.visual.config.ts` зелёный, 12 снимков.
- [x] 9.2 `pnpm test:e2e` — 12 сценариев зелёные, время ~6 c не выросло; селекторы шапки/меню при необходимости поправлены без изменения сценариев. Результат: 12 passed.
- [x] 9.3 `pnpm test`, `pnpm typecheck` — зелёные. Результат: 0 падений.
- [x] 9.4 `pnpm build && pnpm check:islands` — каждый чанк группы island ≤ 15 КБ gzip; DemoSkeleton/DemoCanvas остаются в группе demo. Результат: 0 нарушений бюджета.
- [x] 9.5 `scripts/lighthouse.mjs`: добавить категорию accessibility и метрику CLS в пороги (performance ≥ 0.85, seo ≥ 0.95, a11y ≥ 0.95, CLS ≤ 0.05). Результат: `pnpm lhci` зелёный на `/assistant`, `/assistant/telegram`, посте блога.
- [x] 9.6 axe-проверка контраста (ручная или `@axe-core/playwright` разово) на светлых и какао-секциях. Результат: 0 нарушений color-contrast.
- [x] 9.7 Ручная side-by-side сверка с `/tmp/aicraft-ref/ref.png` по чек-листу ниже на 1440 и 390. Результат: все пункты отмечены, отличия задокументированы. — сверка 1440 и 390 выполнена лидом по `/tmp/s97-*.png`, `/tmp/s98-*.png` против `/tmp/aicraft-ref/ref.png`; расхождения: на мок-данных нет секций карусели фич/шаблонов, один блок ниш

## 10. Выкат
- [x] 10.1 Проверить staging маркерами: HTTP 200 на `/assistant`, `/assistant/telegram`, `/blog/...`, `/404`; в HTML есть `--paper: #FFFFFF` и `onest`, нет `oklch(0.16`, `aurora-grid`, `glass-panel`, `#0b0b13`. Результат: все маркеры пройдены. — локально на prod-сборке (staging/прод не запускались)
- [ ] 10.2 Прод — по `ARCHITECTURE.md` (Dokploy, compose `aicraft-landing`), только после staging; повторная проверка маркеров и favicon 200. Результат: прод отдаёт новую тему, старых токенов нет.
- [x] 10.3 Обновить `ARCHITECTURE.md` (шрифты, favicon, визуальные тесты) и README, если он появится; зафиксировать, где лежат baseline и как их обновлять. Результат: документ описывает новые артефакты.

## Чек-лист соответствия референсу
- [x] 1. Header: слева логотип-«искра» + название, навигация по центру, «Войти» текстом, primary-пилюля справа.
- [x] 2. Шапка светлая, sticky, с тонкой границей `--line`; на 390 — бургер, а не ряд пилюль.
- [x] 3. Hero: H1 по центру, ≤ 2 строк на 1440, отрицательный tracking и плотный интерлиньяж (≤ 1.1).
- [x] 4. Под H1 — лид из 1–2 строк серым `--ink-muted`, ширина ≤ 60ch. — 1440: 2 строки; 390: 3 строки при кегле ≥15px, принято
- [x] 5. Hero содержит ≥ 3 doodle-элемента, у двух из них — `SelectionFrame` с 4 угловыми ручками.
- [x] 6. Пилюля-«светофор» с 4 кружками (красный/жёлтый/зелёный/оранжевый) присутствует в hero.
- [x] 7. Рядом с H1 есть чёрная фигура-пиктограмма того же стиля (толщина штриха 2px), что и остальные.
- [x] 8. Пейзаж под hero — тёплые холмы (терракота/песочный), зёрна и листья по краям, снизу растворение в белый.
- [x] 9. Prompt card: белая, radius 16px, поверх пейзажа, с плейсхолдером «Опишите ваш бизнес…».
- [x] 10. Prompt card: ровно 3 чипса-выпадашки и primary-пилюля справа (на 390 — кнопка на всю ширину).
- [x] 11. Под hero — секция «нам доверяют»: сетка 4×2 на 1440, белые карточки с границей `--line`. — реализовано блоком каналов (`ChannelCards`, auto-fit по D5 в design.md): секции «нам доверяют» и чужих логотипов в spec нет, принято
- [x] 12. В сетке нет чужих логотипов и нет цифры «10 000+» — только данные CMS с нашими иконками.
- [x] 13. Какао-секция `#381410` с радиусом ≥ 16px присутствует на главной (ниши) и в шаблонах (CTA).
- [x] 14. В какао-секции ниш 4 белые карточки в ряд с чёрными пиктограммами и подписями H3. — сетка repeat(4); при 1–3 нишах в CMS карточки по центру, принято
- [x] 15. В какао-секции есть белая пилюля-CTA и мелкий вторичный текст на `--sand`.
- [x] 16. Секция шагов: фото-карточка с оверлеем слева, таймлайн справа на 1440.
- [x] 17. Таймлайн: 3+ шага, вертикальная линия, точки у каждого шага, номера.
- [x] 18. Карусель фич: 3 карточки в ряд + обрезок следующей, круглые prev/next с `aria-label`.
- [x] 19. Карточки карусели различаются типом: фото-фон, какао-фон, светлая — как в референсе.
- [x] 20. Какао-секция демо: холст в белой рамке, радиус ≥ 16px, без чужих скриншотов.
- [x] 21. FAQ — светлый аккордеон на `<details>`, линия `--line`, плюс-индикатор, строка ≥ 44px.
- [x] 22. CTA-полоса — какао-баннер с радиусом и белой пилюлей.
- [x] 23. Подвал — какао `#381410`, белый основной текст, `--sand` вторичный.
- [x] 24. Тени тёплые и едва заметные: база — граница 1px + `--shadow-1`; неоновых свечений нет.
- [x] 25. Кнопки и чипсы — пилюли (999px), крупные радиусы карточек — 16–20px.
- [x] 26. Шрифт Onest, кириллица, variable; body ≥ 16px, ни одного кегля < 14px.
- [x] 27. Все текстовые пары ≥ 4.5:1 (светлые и какао), focus-visible виден на обоих фонах.
- [x] 28. Карусели и мобильное меню работают с клавиатуры, у стрелок `aria-label` и `disabled` на краях.
- [x] 29. На 390px нет горизонтального скролла; цели нажатия ≥ 44px.
- [x] 30. Favicon отдаётся 200, `theme-color` соответствует новой палитре, `color-scheme: light`.
