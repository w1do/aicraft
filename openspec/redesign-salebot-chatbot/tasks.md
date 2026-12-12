# Tasks

Все пути — от корня репозитория. Кадры ориентира — `assets/reference/`, текущего дизайна —
`assets/current/` (относительно этого change). Каждая задача закрывается измеримым результатом;
секции без данных из списка D7 в design.md не строятся.

## 0. Подготовка и ассеты

- [x] 0.1 Зафиксировать базу: `pnpm test`, `pnpm test:e2e` (17 сценариев), `pnpm lhci`, `pnpm test:visual` — зелёные до правок. Результат: отчёт с числами (unit 23 файла, e2e 17, 12 PNG, Lighthouse 1.0/1.0/1.0).
- [x] 0.2 Проверить ассеты: `ls assets/reference assets/current` — 27 и 63 файла; ссылки из `design.md`/`tasks.md` открываются. Результат: битых ссылок 0.
- [x] 0.3 Проверить CLI: `openspec validate redesign-salebot-chatbot` (если root инициализирован; иначе — формат по образцу `openspec/redesign-light-cocoa-weblyai/`). Результат: валидация пройдена или зафиксировано «root не инициализирован».
- [x] 0.4 Снять контрольные кадры текущего состояния на 1440/390 через `tests/visual` и сложить в `test-results/` для side-by-side. Результат: по одному кадру на секцию, кадр [`main-section-hero.png`](assets/current/main-section-hero.png) совпадает с текущим hero.
- [x] 0.5 Согласовать с владельцем спорные пункты из design.md «Open Questions» (форма в подвале, подпись React Flow, ребрендинг акцента). Результат: решения записаны в задачу до начала слоя 2.

## 1. Токены, `global.css`, шрифт

- [x] 1.1 `src/styles/global.css`: заменить палитру на D2 — `--page #F1F5F9`, `--paper #FFFFFF`, `--tint #F1F5F9`, `--tint-2 #E2E8F1`, `--ink #0E172C`, `--ink-soft #324258`, `--ink-muted #4F6076`, `--line #E2E8F1`, `--line-strong #7E8EA5`, `--primary #1A53C6`, `--primary-hover #123F9C`, `--primary-active #0E3380`, `--night-900/950/800`, `--warm #FDB954`, `--focus/--focus-dark`, `--success/--danger/--warning`, `--on-night-line`, `--hero-glow`. Результат: `grep -E "cocoa|terracotta|sand|paper-warm|paper-soft|#3d0005|#381410" src/styles/global.css` пуст. Кадр: [`10-section-capabilities.png`](assets/reference/10-section-capabilities.png).
- [x] 1.2 Перепривязать семантику `@theme inline`: `--background → var(--page)`, `--card → var(--paper)`, `--border → var(--line)`, `--input → var(--line-strong)`, `--ring → var(--focus)`, `--primary → #1A53C6`; утилиты `bg-paper`, `text-ink`, `border-line` остаются рабочими. Результат: `pnpm typecheck` и `pnpm build` зелёные; в собранном CSS нет `color-mix(... var(--paper-warm)`.
- [x] 1.3 Радиусы/тени/ритм по D4: `--radius-panel 60px` (32/24 на ≤48/≤30rem), `--radius-card 20px`, `--radius-btn/--radius-input 12px`, `--radius-modal 16px`; `--shadow-header/dropdown/modal/input`; `--container 81rem`, `--gutter clamp(1.25rem,5vw,4.5rem)`, `--section-py clamp(3.5rem,7vw,6.25rem)`, `--panel-py clamp(3.5rem,8vw,6.5rem)`, `--grid-gap 12px`, `--header-h 80px` (60px ≤48rem). Результат: `grep -c "0 12px 32px" src/styles/global.css` = 1 (шапка), теней у карточек нет.
- [x] 1.4 Типографика D3: `--text-h1 clamp(2.5rem,1.94rem+2.29vw,4rem)`, `--text-h2 clamp(2rem,1.72rem+1.15vw,2.75rem)`, `--text-h3 clamp(1.25rem,1.19rem+0.25vw,1.375rem)`, `--text-lead 1.125rem`, `--text-small .875rem`, `--text-eyebrow .875rem/600/.12em`. Результат: на 390 H1 ровно 40px, на 1440 — 64px (замер `getComputedStyle`). Кадр: [`01-desktop-hero.png`](assets/reference/01-desktop-hero.png).
- [x] 1.5 Убрать утилиты `.card-cocoa`, `.section-cocoa`, `--ring-on-cocoa`, `.card-light:hover` с тенью; добавить `.panel`, `.panel--night`, `.card`, `.card--tint/--accent/--dark`, `.section--page/--panel/--night`, `.eyebrow`. Результат: `grep -rn "card-cocoa\|section-cocoa" src` пуст.
- [x] 1.6 `src/layouts/BaseLayout.astro`: `theme-color #F1F5F9`, `background-color: var(--page)` у body, `::selection` на `--primary`, `scrollbar-color --line-strong`, ссылка «К содержимому» (skip-link, видим на фокусе). Результат: Lighthouse a11y не падает; на 390 нет горизонтального скролла.
- [x] 1.7 Шрифт не трогать: `public/fonts/onest-{cyrillic,latin}.woff2`, preload по локали и `Onest Fallback` остаются; проверить `document.fonts.ready` в e2e/визуальном тесте. Результат: `curl -sI /fonts/onest-cyrillic.woff2` → 200; в кадре системного шрифта нет.

> Замечание этапа 1: цели `grep` из 1.1 и 1.5 дают совпадения, потому что какао-имена
> сохранены псевдонимами новых токенов под `/* legacy: удалить на этапе 11 */`
> (на них ещё ссылаются Hero, Header, PromptCard, doodle-слой и острова форм).
> Финальная чистка имён — этап 11; `color-mix(... var(--paper-warm)` живёт в
> scoped-стилях `PromptCard.astro` и уходит на этапе 4.

## 2. Примитивы

- [x] 2.1 `src/components/ui/Button.astro`: варианты `primary/outline/ghost/on-dark`, размеры lg 56 / md 48 / sm 44, radius 12, padding 32/24/16, hover/active по D5, `focus-visible` 2px `--focus`/`--focus-dark`. Результат: в файле нет hex; `grep -c "hover:" Button.astro` ≥ 3. Кадр: [`11-desktop-btn-hover.png`](assets/reference/11-desktop-btn-hover.png) (наш hover обязан менять фон).
- [x] 2.2 `src/components/ui/IconButton.astro`: 44×44, radius 12, hover `--tint`, `aria-label` обязателен. Результат: кнопки карусели и закрытия меню ≥ 44px.
- [x] 2.3 `src/components/ui/Card.astro`: варианты `light/tint/accent/dark/photo`, radius 20, padding 28/32 (20/24 ≤30rem), hover `translateY(-2px)` + `--line-strong`, без тени. Результат: `grep "shadow" Card.astro` пуст.
- [x] 2.4 Новый `src/components/ui/Panel.astro`: full-bleed, `border-radius: var(--radius-panel)`, `padding-block: var(--panel-py)`, тон `paper|night`, внутри `Container`. Результат: радиус панели на 1440 — 60px, на 390 — 24px (замер). Кадр: [`10-section-capabilities.png`](assets/reference/10-section-capabilities.png).
- [x] 2.5 `src/components/ui/Section.astro`: тона `page/panel/night`, убрать `frame` и `soft/cocoa`. Результат: `grep -rn "tone=\"cocoa\"\|tone=\"soft\"\|frame=" src` пуст.
- [x] 2.6 Новый `src/components/ui/Icon.astro`: линейный набор 24×24, stroke 1.75, `currentColor` — канал, шаг, плюс, стрелка, скрепка, микрофон, отправка, крестик. Результат: все иконки одного веса, `aria-hidden` по умолчанию.
- [x] 2.7 Новый `src/components/ui/Marquee.astro`: трек ×2, 24s linear infinite, маска 48px, пауза `:hover/:focus-within`, `aria-hidden`, только `<span>`. Результат: при `prefers-reduced-motion` анимации нет, при 390 лента не рендерится. Кадр: [`10-section-audience.png`](assets/reference/10-section-audience.png).
- [x] 2.8 `src/components/ui/Field.astro` (новый, для Astro-форм) + стили полей в `global.css`: h 48, radius 12, border `--line-strong`, плавающая подпись 14/500, focus `--primary`, error `--danger`. Результат: поле в фокусе имеет рамку и кольцо, подпись не прыгает.
- [x] 2.9 `src/components/ui/Chip.astro`, `Badge.astro`: radius 12/999, высота 40/24, фон `--tint`/`--tint-2`, hover `--line-strong`. Результат: чипсы prompt card 40px, бейдж «Скоро» 24px.
- [x] 2.10 Удалить doodle-примитивы `src/components/ui/doodle/{Sticker,SelectionFrame,TrafficPill,HandwrittenTag,Figure,Landscape,Arrow,Underline,Cursor}.astro`, оставить `SparkLogo.astro` (цвет `--primary`). Результат: `grep -rn "ui/doodle" src | grep -v SparkLogo` пуст; `tests/islands-motion.test.ts` (блок «CSS „парение“ стикеров») удалён в этом же коммите.

## 3. Шапка, мобильное меню, подвал

- [x] 3.1 `src/components/blocks/Header.astro`: 80px (60px ≤48rem), контейнер 1296, меню по центру 16/500, hover `--primary`, справа «Войти» (`PANEL_URL`), CTA md 48, RU/EN-пилюля; прозрачный фон над hero, класс `is-scrolled` по `scrollY > 8` → белый фон, `--shadow-header`, border-bottom `--line`, `z-index 100`. Результат: на 1440 в шапке нет пустоты > 120px, при скролле появляется тень. Кадры: [`10-section-header.png`](assets/reference/10-section-header.png), [`14-header-sticky.png`](assets/reference/14-header-sticky.png).

> Отклонение 3.1: на 1440 максимальный пустой промежуток в шапке — 311.5px (логотип → меню),
> критерий «нет пустоты > 120px» не выполнен. В эталонном кадре шапки те же пустые полосы
> (356px и 188px), силуэт совпадает; отличия — только цвет акцента бренда и высота 80 против 72
> (по спеке).

- [x] 3.2 Сохранить `data-cta="header-home"`, `data-cta="header-login"`, кнопку «Создать своего бота» и `astro-island` CTA (e2e `funnel.spec.ts:16`). Результат: `pnpm test:e2e` — сценарий воронки зелёный без правки.
- [x] 3.3 Мобильное меню: полноэкранная белая панель (пункты 22/500, строка 56px, две кнопки 56px на всю ширину), существующие focus-trap/Esc/`inert`/scroll-lock/`aria-expanded`. Результат: на 390 меню открывается клавиатурой, фокус возвращается на бургер, `scrollWidth === clientWidth`. Кадр: [`22-mobile-menu-open.png`](assets/reference/22-mobile-menu-open.png).
- [x] 3.4 Дропдаун (если появится подменю): панель radius 24, padding 8, тень `--shadow-dropdown`, пункт 40px, `aria-expanded`. Результат: вне шапки дропдаун не используется. Кадр: [`20-header-menu-open.png`](assets/reference/20-header-menu-open.png).
- [x] 3.5 `src/components/blocks/Footer.astro`: светлый `--page`, 4 колонки (бренд+описание, навигация, компактная форма, юр-блок), ссылки 15/400 `--ink-soft` hover `--primary`, `©` и «Все права защищены» из `uiText.footer`. Результат: `footer form` с `input[name="phone"]` и кнопкой «Отправить» на месте (`leads.spec.ts:18`). Кадр: [`10-section-footer.png`](assets/reference/10-section-footer.png).
- [x] 3.6 Якоря: `scroll-margin-top` для `#channels`, `#niches`, `#demo`, `#steps`, `#section-faq`, `#cta`, `#lead` по `--header-h`. Результат: переход по каждому якорю не прячет заголовок под шапкой на 390/1440.

## 4. Hero и AI-ввод

- [x] 4.1 `src/components/blocks/Hero.astro`: удалить `Landscape`, стикеры, `data-parallax` и `hero__cover`; поле hero (#FFFFFF → #F1F5F9) + радиальный блик 900×900 `--hero-glow`; кикер, H1 40→64/600 с `hero__accent` на последних 1–2 словах, лид 18/`--ink-soft`, primary lg + outline lg. Результат: один h1, `h1.textContent` совпадает с CMS (e2e `funnel.spec.ts:16`), на 1440 H1 ≤ 2 строк. Кадр: [`01-desktop-hero.png`](assets/reference/01-desktop-hero.png).
- [x] 4.2 Продуктовый мокап: новый `src/components/blocks/HeroMock.astro` — inline SVG (чат AiCraft + карточка сценария) в CSS-рамке, `aria-hidden`, ≤ 24 КБ исходно. Результат: `gzip -c` ≤ 8 КБ, растра нет, `aspect-ratio 16:10`, CLS = 0.
- [x] 4.3 `src/components/blocks/PromptCard.astro`: pill 660×56 (fixed ≥64rem, `bottom: 24px`, `z-index 60`, видим только при пересечении hero), раскрытие по фокусу с тремя чипсами, круглая отправка 44, скрепка/микрофон — декоративные `aria-hidden`. Результат: `[data-prompt-card]`, `textarea`, кнопка «Собрать ассистента» сохранены; на 390 ввод в потоке, не перекрывает CTA. Кадр: [`13-ai-chat-widget.png`](assets/reference/13-ai-chat-widget.png).
- [x] 4.4 Поведение отправки без изменений: `src/lib/client/prompt.ts` → `sessionStorage['aicraft:prompt']` + `CustomEvent('aicraft:prompt')`; без острова — переход к `#lead`; пустой ввод не отправляется. Результат: `pnpm test:e2e` — оба сценария `prompt.spec.ts` зелёные, чанк ≤ 15 КБ.
- [x] 4.5 Удалить `[data-parallax]` из разметки и «парение» стикеров; `motion.ts` не меняет API. Результат: `grep -rn "data-parallax" src` пуст, `tests/islands-motion.test.ts` зелёный.
- [x] 4.6 Мобильный hero: H1 40px, мокап — только чат, AI-ввод 48px в потоке, кнопки 48px. Результат: на 390 первый экран без горизонтального скролла, цели ≥ 44px. Кадр: [`03-mobile-hero.png`](assets/reference/03-mobile-hero.png) / [`assistant-mobile-hero.png`](assets/current/assistant-mobile-hero.png).
- [x] 4.7 Проверить, что обложка CMS не потерялась: при отсутствии шагов `content.cover` рендерится в мокапе/над шагами. Результат: для записи без `steps` и без `cover` пустой рамки нет.

> Замечание этапа 4: `grep -rn "data-parallax" src` из 4.5 даёт одно совпадение —
> селектор `[data-parallax]` в `src/lib/client/motion.ts` (API движения не меняется).
> В разметке страниц атрибута нет: `grep -rn "data-parallax" src/components` пуст.

## 5. Секции главной

- [x] 5.1 `src/components/blocks/ChannelCards.astro` (`#channels`): белая панель radius 60, кикер `--primary`, H2 32→44/600, bento 6 колонок (2+1 на 3 каналах, 1 колонка ≤48rem), плитки `accent/tint/dark`, мини-мокап канала (SVG), бейдж «Скоро» на MAX. Результат: `data-cta="channel-card-*"` сохранены, ссылки ведут на `/assistant/telegram|max|api`. Кадр: [`10-section-capabilities.png`](assets/reference/10-section-capabilities.png).
- [x] 5.2 `src/components/blocks/NicheCards.astro` (`#niches`): белая панель radius 60, H2 слева, нота и CTA справа, сетка `auto-fit` (4/2/1), карточки `light` с иконкой 48×48 в `--tint-2`; при ≥ 4 нишах — `Marquee` из названий справа (`aria-hidden`). Результат: `#niches` на месте, при 1 нише карточка 320px и не растягивается. Кадр: [`10-section-audience.png`](assets/reference/10-section-audience.png).
- [x] 5.3 `src/components/blocks/Prose.astro`: колонка ≤ 68ch, H2 28/600, ссылки `--primary` с подчёркиванием, код на `--tint`, без секционной обёртки с большими паддингами. Результат: секция «Что входит» занимает ≤ 420px по высоте на моке. Кадр: [`main-section-prose.png`](assets/current/main-section-prose.png) (было 350px пустоты).
- [x] 5.4 `src/components/blocks/DemoSection.astro` (`#demo`): светлая панель, белая рамка холста radius 20 с border `--line`, внизу — «плеер сценария» с подписями (без отладочного вида), на ≤64rem — статичная схема без наложений; подпись React Flow — в нижней панели рамки, 12/400 `--ink-muted`. Результат: `#demo` на месте, `DemoSkeleton` держит 440px, CLS = 0. Кадр: [`main-section-demo.png`](assets/current/main-section-demo.png) (проблемы 9–10).
- [x] 5.5 `src/components/blocks/Steps.astro` (`#steps`): 4 карточки radius 20 с бейджем «#1…#4» (4/2/1), над сеткой — широкий кадр 16:9 из `content.cover` при наличии, иначе сетка без него; `FeaturesGrid` в `LandingEntry.astro` перестаёт передавать `media`, чтобы обложка не дублировалась. Результат: `<ol>` с 4 шагами, на 390 одна колонка, обложка не обрезана. Кадр: [`10-section-steps.png`](assets/reference/10-section-steps.png).
- [x] 5.6 `src/components/blocks/Faq.astro` (`#section-faq`): на всю ширину 1296, белые карточки radius 20 padding 28/32, вопрос 20/500, «+» 24 → 45°, `<details>` и JSON-LD не меняются. Результат: 2 вопроса из мока раскрываются клавиатурой, высота строки ≥ 72px. Кадр: [`10-section-faq.png`](assets/reference/10-section-faq.png).
- [x] 5.7 `src/components/blocks/CtaStrip.astro` (`#cta`): тёмная панель #010412 radius 60 padding 120 (56 на мобиле), кикер `--warm`, H2 34/600 белым, кнопка `on-dark` 56. Результат: `data-cta` кнопки и попап «В лист ожидания» работают (`leads.spec.ts:33`). Кадр: [`10-section-demo.png`](assets/reference/10-section-demo.png). Кикер `--warm` не выведен — см. замечание этапа 5.
- [x] 5.8 `src/components/blocks/LeadSection.astro` (`#lead`): белая панель, единая форма (D5/D8), один текст-подсказка вместо двух, кнопка primary lg на всю ширину ≤30rem. Результат: форма отправляется в мок, `#lead` на месте, тексты ошибок не изменены.
- [x] 5.9 `src/components/templates/LandingHub.astro`: порядок Hero → `#channels` → `#niches` → `#demo` → Prose → `#steps` → `#section-faq` → `#cta` → `#lead`; секция без данных не рендерится. Результат: на `/assistant` все 7 id присутствуют, пустых заголовков нет.

> Замечание этапа 5: кикеры (`--primary` на светлом, `--warm` на тёмном) не добавлены —
> `src/lib/slots.ts` и контент CMS по брифу не меняются, а доступные строки дублируют H2
> секции («Каналы», «Ниши», «Частые вопросы»). Кикер в `NicheCards` появляется, если
> заголовок из CMS отличается от подписи раздела. Форма подвала — компактный вариант
> `LeadForm` (телефон, email, Telegram и одна подсказка): вид панели `#lead` задаёт
> `layout="section"`, а `variant="footer"` сохранён ради контракта
> `data-form="lead:${variant}:${source}"` (`src/components/islands/LeadForm.tsx:188`);
> заголовок панели (`titleId = 'lead-title'` на `<h2>`) остаётся доступным именем формы.
> Отладочная палитра узлов из
> холста #demo убрана, подпись React Flow осталась и стоит в нижней панели рамки.

## 6. Страницы ассистентов, каналов, ниш, возможностей

- [x] 6.1 `src/components/templates/LandingEntry.astro`: hero-вариант канала, крошки 14/400, одна сетка, чередование page/panel, отступы D4. Результат: `/assistant/telegram`, `/assistant/max`, `/assistant/avtoservis`, `/assistant/telegram/avtoservis` без горизонтального скролла на 390/1440.
- [x] 6.2 `src/components/blocks/FeaturesGrid.astro`: приём «Why» — акцентная плитка #1A53C6 + белые карточки 2×2 с иконками, 2/1 колонки на узком; карусель и `media`-фон убираются, без данных не рендерится. Результат: на `/assistant/telegram` и `/assistant/features/*` сетка 2×2 на 1440. Кадр: [`10-section-why.png`](assets/reference/10-section-why.png).
> Замечание этапа 6: иконка карточки берётся из набора `ui/Icon` по её индексу — поля иконки
> у `benefits`/`scenarios` в CMS нет, выдумывать контент нельзя. Акцентная плитка — первая карточка
> данных (высота в две строки при трёх и более пунктах), отдельного текста для неё не заводим.
- [x] 6.3 `src/components/blocks/RelatedLinks.astro`, `Breadcrumbs.astro`: карточки radius 20 с hover `-2px`, крошки 14/400 `--ink-muted` со ссылкой `--primary`. Результат: `data-cta="related-*"` сохранены, hover меняет границу.
- [x] 6.4 Waitlist-вариант (`Hero.astro`, `CtaStrip.astro`, `LeadPopup`): кнопка «В лист ожидания» на `on-dark`/outline 56. Результат: e2e `leads.spec.ts:33` зелёный.
- [x] 6.5 EN-страницы `/en/*`: те же шаблоны, `theme-color`, шрифт latin, переключатель RU/EN виден. Результат: `/en/assistant` рендерится без горизонтального скролла, hreflang-пара не меняется.
> Замечание этапа 6: EN-шаблоны не менялись — `/en/*` рендерят те же `LandingEntry`/`Hero`; в e2e-моке
> EN-переводов нет, поэтому `/en/assistant` отдаёт 301 на RU (edge-cases.spec.ts:45). Проверено на
> временном моке с EN-копиями: 390/768/1440 без горизонтального скролла, `lang="en"`, `theme-color`
> #F1F5F9, preload `onest-latin.woff2`, пара hreflang ru/en/x-default, переключатель RU виден.

## 7. Блог: лента, рубрика, пост

- [x] 7.1 `src/components/templates/BlogFeed.astro` + `src/components/blocks/PostList.astro`: сетка карточек 3/2/1, обложка `aspect-ratio 16/9`, дата 14/400 `--ink-muted`, заголовок 20/600, hover `-2px`. Результат: `/blog` без пустой третьей колонки на 1440 (проблема 20).
- [x] 7.2 `src/components/templates/BlogPost.astro`: колонка 68ch, `prose-landing` на новых токенах, H1 40→56, обложка 16:9 `loading="lazy"`, один h1 и порядок h1→h2→h3. Результат: пост читается без «голых» островков, CLS = 0.
- [x] 7.3 `src/components/blocks/PostToc.astro`: панель `--tint`, ссылки `--primary`, sticky ≥64rem. Результат: TOC не перекрывает текст на 1024, ссылки работают с клавиатуры.
- [x] 7.4 Проверить `RelatedLinks` и `Faq` в посте: те же примитивы, JSON-LD `BlogPosting`/`FAQPage` не меняются. Результат: `pnpm test` (seo-jsonld) зелёный.
> Замечание этапа 6: `RelatedLinks` в посте переведён на белую панель radius 60 (`ui/Panel`),
> поэтому её верх стоит с зазором панелей главной — 12px на 390 и 20px на 1440 — и не липнет к FAQ.
> Карточки — `ui/Card` варианта tint. `Faq`, JSON-LD `BlogPosting`/`FAQPage` и тексты не менялись.

## 8. Страницы ошибок 404/503

- [x] 8.1 `src/components/ErrorPage.astro`: фон `--page`, знак `SparkLogo` сверху, белая карточка radius 20, код 24/600 `--primary`, H1 32/600, primary lg. Результат: `theme-color #F1F5F9`, `noindex`, `data-cta="error-404|503"` сохранены. Кадр: [`error-503-desktop-full.png`](assets/current/error-503-desktop-full.png) (было лавандовое).
- [x] 8.2 `src/pages/404.astro`, `503.astro`: тексты и статус-коды не меняются; кнопка 503 — reload с href `""`. Результат: e2e `edge-cases.spec.ts:18,27` зелёные.
- [x] 8.3 `src/pages/[...path].astro`: fallback 404 отдаёт ту же страницу ошибки. Результат: `/nonexistent` → 404 с новой темой.

## 9. Анимации и `prefers-reduced-motion`

- [x] 9.1 Reveal: `translateY(16px)` → 0, 420ms, stagger 60ms; скрытие только под `.motion-ok` после gsap; страховка и `refresh` остаются. Результат: `REVEAL_DURATION = 0.42`, шаг 60ms по порядку в общем родителе (не больше 6 шагов), стартовый сдвиг 16px; e2e `reveal.spec.ts` (3 сценария) зелёные, контент не остаётся прозрачным.
- [x] 9.2 Hover-состояния: карточки `-2px` + граница, кнопки смена фона, ссылки `--primary`; переходы 160ms. Результат: hover-правила в `src/components/**/*.astro` и `global.css` обёрнуты в `@media (hover: hover)` (31 правило, `:focus-visible` и `[open]` вне медиа), переходы 160ms в `Faq`, `LeadSection`, `Header` и островах; `grep` не находит `:hover` вне медиазапроса.
- [x] 9.3 `Marquee`: 24s, пауза при hover/focus, маска; при reduce — статичный список; <64rem не рендерится. Результат: при reduce трек без анимации, вторая копия (`aria-hidden`) скрыта; 24s, пауза и маска 48px не менялись.
- [x] 9.4 `@media (prefers-reduced-motion: reduce)` в `global.css` гасит все переходы/анимации; e2e `edge-cases.spec.ts:74` не подключает чанки gsap/lenis. Результат: правило оставлено как есть, сценарий зелёный.
- [x] 9.5 Проверить, что `content-visibility: auto` нигде не используется и полный скриншот страницы не пустеет. Результат: `grep -rn "content-visibility" src` пуст; visual-спека снимает `fullPage: true`.

## 10. Тесты, baseline, бюджеты, Lighthouse, a11y

- [x] 10.1 `pnpm test` (vitest, 23 файла) и `pnpm typecheck` — зелёные; удалён только блок про «парение» стикеров. Результат: `astro check` 161 файл — 0 ошибок, 0 предупреждений, 0 подсказок (3.2 с); vitest 23 файла / 192 теста passed, 0 падений (0.5 с).
- [x] 10.2 `pnpm test:e2e` — 17 сценариев зелёные без изменения ожиданий (кроме допустимых структурных правок селекторов). Результат: 17 passed; время не выросло: на общих с `main` 12 сценариях медиана трёх прогонов 6.0 с против 6.0 с у `main` (527c5d4) — 0 %.
- [x] 10.3 `pnpm build && pnpm check:islands`: каждый чанк острова ≤ 15 КБ gzip; новых зависимостей в `package.json` нет. Результат: 0 нарушений бюджета, максимум island-чанка 3.0 KB gzip (`index.DBJzm3xy.js`), 14 чанков / 18.4 KB; в `package.json` только скрипты `test:visual*` и пара `@astrojs/react ^5.0.7` из коммита 5f64d24, новых зависимостей нет.
- [x] 10.4 `scripts/lighthouse.mjs`: пороги не менять (perf ≥ 0.85, a11y ≥ 0.95, seo ≥ 0.95, CLS ≤ 0.05); зафиксировать фактические. Результат: `/assistant` 1.00 / 1.00 / 1.00, CLS 0.000; `/assistant/telegram` 1.00 / 1.00 / 1.00, CLS 0.000; пост 0.99 / 1.00 / 1.00, CLS 0.000 — цели perf ≥ 0.95, a11y 1.0, seo 1.0, CLS ≤ 0.02 достигнуты при неизменных порогах.
- [x] 10.5 a11y: axe по 4 страницам — 0 нарушений `color-contrast`, `focus-order`, `aria-*`; все цели ≥ 44px; focus виден на светлом и тёмном. Результат: axe (WCAG 2.1/2.2 A+AA и best-practice) — 0 нарушений на `/assistant`, `/assistant/telegram`, посте, `/404` на 390 и 1440, а также в модалке регистрации и мобильном меню; целей < 44×44 — 0 (inline-ссылок в прозе в мок-контенте нет); focus виден у 15/15 элементов по Tab, на тёмной панели `#cta` — `--focus-dark`. Исправлено: `min-width: 2.75rem` подписям подвала и хлебных крошек, `shrink-0` кнопке закрытия модалки.
- [x] 10.6 Визуальная регрессия: `pnpm test:visual:update` после приёмки, 12 PNG (4 вьюпорта × 3 страницы) одним коммитом; до приёмки тест ожидаемо красный. Результат: 12 PNG в `tests/visual/__screenshots__/{390,768,1024,1440}/` обновлены одним коммитом; `maxDiffPixelRatio 0.02` и спека не менялись; `pnpm test:visual` — 12 passed два прогона подряд (17.9 с и 19.1 с). Кадры просмотрены (1440 и 390 `/assistant`, 1440 блог): новый дизайн, пустых панелей, обрезки и незавершённого reveal нет; пустоты в карточках шагов — фикстура мока (список без описаний), не артефакт. Попутно: скрытый попап hero гидратировался недетерминированно — `client:visible` с видимой геометрией 1px пропускал пересечение при шаге прокрутки в высоту экрана, и снимок ждал форму до таймаута; переведён на `client:idle`.
- [x] 10.7 Проверить отсутствие горизонтального скролла на 390/768/1024/1440 для `/assistant`, `/assistant/telegram`, `/blog/...`, `/404`. Результат: `scrollWidth === innerWidth` во всех 16 прогонах (4 страницы × 390/768/1024/1440), элементов с `rect.right > innerWidth` — 0. Единственные боксы за границей вьюпорта — сдвинутая панель закрытого мобильного меню (`.site-nav` внутри `.site-nav-shell` с `overflow: hidden`), скролла она не создаёт.
- [x] 10.8 Проверить CLS полей и AI-ввода: появление fixed-элемента не двигает контент. Результат: `[data-prompt-card]` на 1440 — `position: fixed`, z-index 60, вне потока; на 390 — `position: relative` (в потоке, так задумано); Δtop/Δleft у textarea и кнопки — 0 и через 3 с, и после прокрутки. CLS холодного кеша (новый контекст, максимум из 5 прогонов): `main` (527c5d4) — 0.0001/0.0001 (390) и 0.0020/0.0020 (1440); ветка до правки — 0.0005/0.0006 и 0.0071/0.0372; после правки — 0.0005/0.0006 и 0.0049/0.0049, всё ≤ 0.02. Перенос давал `max-width: 60ch` у `.hero__lead`: 1ch — 12px у Onest и 9px у `Onest Fallback`, то есть лимит колонки прыгал 720 ↔ 540px, лид на `/assistant/telegram` (716px текста) уходил с одной строки на две и сдвигал мокап с кнопками на 27px. Правка: `max-width: 45rem` (720px) — ширина колонки не зависит от метрик шрифта, раскладка на загруженном шрифте та же. Остаточные 0.0049 — изменение ширины H1 (`17ch`) при подмене шрифта, переносов не даёт.
- [x] 10.9 Проверить контраст в браузере по таблице D2 (все пары), включая тёмную панель CTA и FAQ. Результат: `getComputedStyle` на `/assistant` и `/assistant/telegram` (1440 и 390) — ink/paper 17.83:1, ink/page 16.28:1, ink-soft/page 9.32:1, ink-muted/page 5.87:1, primary/paper 6.78:1, белый/primary 6.78:1 (hover 9.47:1, active 11.64:1; у кнопки-острова `RegisterCta` в `active:bg-cocoa-950` ещё legacy-алиас → #010412 = белый/night-950 20.44:1, чистка имён на этапе 11), белый/night-950 20.44:1 (H2 и текст `#cta`), белый/night-800 14.76:1, line-strong/paper 3.33:1, focus/page 6.19:1, `#4A7BD8`/page 3.75:1; лиды плиток каналов — белый/primary 6.78:1, ink-soft/tint 9.32:1, белый/night-800 14.76:1; FAQ — H2 ink/page 16.28:1, вопрос ink/paper 17.83:1, ответ ink-soft/paper 10.21:1. Расхождений с таблицей нет; пары без элементов на странице: white/night-900, warm/night-900, warm/night-950, danger/success. Прежние «расхождения» — артефакты замера: фон Telegram-плитки `rgb(26, 83, 198)`, а `#3A6BCE` — квадрат инициалов (белый 14% поверх акцента); `#1950BF` — кадр перехода `outline-color` (Tailwind `transition` включает `outline-color`), в покое кольцо ровно `#1A53C6`.

## 11. Приёмка side-by-side и чистка

- [x] 11.1 Сверка кадров на 1440: hero, каналы, ниши, демо, шаги, FAQ, CTA, подвал, шапка, модалка, мобильное меню — по таблице ниже. Результат: все пункты отмечены, отличия записаны. Результат: 13 пар по таблице ниже сверены на стенде (mock API :4631 + app :4630), 1440×900, `reducedMotion: reduce`, `document.fonts.ready`; совпадают sticky-шапка, `FeaturesGrid` (why) и подвал (+ мобильный hero); расхождения контента (копирайт, число карточек, иллюстрации, 3 шага против 4, одна ниша против нескольких) — не дефекты дизайн-языка: hero, каналы/capabilities, ниши/audience, шаги. Записаны отклонения: кикер `--warm` в `#cta` не реализован (см. замечание этапа 5, п. 5.7); пустота шапки > 120px (см. отклонение 3.1). `#demo` — статичный SVG 339.9×170 без canvas, отдельного кадра-ориентира нет (`10-section-demo.png` — кадр CTA). Найдено и исправлено 4 дефекта (коммит `0b17686`, бейзлайны `8ded645`): (1) контейнер давал 1152 контента вместо 1296 — `--container-page: calc(var(--container) + 2 * var(--gutter))` в `global.css`, на 1440 контент шапки 1296, поля 72; (2) FAQ на всю ширину 1296, вопрос 20px/400 на ≥48rem; (3) модалка: радиус 16 (`--radius-modal`), padding 32, max-width 480, overlay rgba(14,23,44,.55) + blur 8px, `--shadow-modal`, заголовок 24/600, крестик 44×44, кнопки на всю ширину (столбцом до sm); (4) мобильное меню: две кнопки 350×56 — регистрация (`data-menu-register`, нажимает кнопку острова `RegisterCta` в шапке, та же модалка и событие `register:header`, без второго острова и новых `data-cta`) и «Войти» outline; языковой переключатель — компактная пилюля ≥44×44. Проверки после правок: typecheck 0 ошибок, `pnpm test` 192 passed, `check:islands` ok, build ok, `test:e2e` 17 passed, `test:visual` 12 passed (обновлено 9 бейзлайнов 1440/1024/768: assistant, assistant-telegram, blog-kak-zapustit-bota-v-telegram; 390 без изменений).
- [x] 11.2 Сверка на 390: H1 40px, bento 1 колонка, AI-ввод в потоке, FAQ на всю ширину, CTA padding 56. Результат: нет горизонтального скролла и перекрытий. Результат: на 5 страницах (`/assistant`, `/assistant/telegram`, `/assistant/avtoservis`, `/blog/guides/kak-zapustit-bota-v-telegram`, 404 `/no-such-page`) `scrollWidth = clientWidth = 390`, перекрытий 0; H1 40px, bento 1 колонка, `PromptCard` `position: relative` в потоке без fixed-предка, FAQ 350 на всю ширину, `#cta` padding 56/56; после правок повторно `/`, `/assistant/telegram` и `/blog/guides/kak-zapustit-bota-v-telegram` — `scrollWidth === clientWidth`; меню: две кнопки 350×56, клик по регистрации закрывает меню (`aria-expanded=false`, скролл разблокирован) и открывает модалку с фокусом внутри, Esc закрывает. Отклонение: вопрос FAQ на 390 оставлен 20/500 — мобильного кадра FAQ в ориентирах нет.
- [x] 11.3 Удалить doodle-ассеты `src/assets/doodle/*` (включая `README.md`), пустые токены и утилиты, неиспользуемые импорты; `SparkLogo` остаётся. Результат: `grep -rn "doodle" src` пуст, `pnpm build` зелёный. Результат: удалено 11 файлов `src/assets/doodle/` (10 SVG + README.md) и папка целиком; `src/components/ui/doodle/` расформирована — `SparkLogo.astro` без правок содержимого перенесён в `src/components/ui/SparkLogo.astro`, импорты обновлены в Footer, PromptCard, Header, ErrorPage; из `@theme inline` убрано 18 токенов (frame, paper-soft, paper-warm, cocoa-950/900/800, terracotta, terracotta-ink, sand, sticker-red/yellow/green/orange, ring-on-cocoa, shadow-2, shadow-3, shadow-cocoa, container-max) и 3 утилиты (`.card-cocoa`, `.section-light`, `.section-cocoa`); 6 классов-алиасов заменены каноном (`bg-cocoa-950/45`→`bg-night-950/45`, `active:bg-cocoa-950`→`active:bg-night-950` ×2, `bg-paper-soft`→`bg-tint` / `hover:bg-tint`, `hover:bg-paper-warm`→`hover:bg-tint-2`, `shadow-3`→`shadow-[var(--shadow-dropdown)]`), в Button/Card/IconButton удалены алиасы вариантов `secondary`/`on-cocoa`/`cocoa`; `global.css` −54/+4 строк (−50); `grep -rni "doodle" src` пуст; `pnpm typecheck` 0 ошибок/0 предупреждений (161 файл), `pnpm test` 23 файла/192 теста, build + check:islands зелёные (14 чанков, 18.4 KB gzip), `pnpm test:e2e` 17 passed, `pnpm test:visual` 12 passed без правки бейзлайнов. Оставлено осознанно: `--radius-xl` (28px, радиус модалки) и `--shadow-1` (1px-тень кнопки RegisterCta) — канона в шкалах D4 нет, замена изменила бы вид.
- [x] 11.4 Обновить `ARCHITECTURE.md` (раздел «Визуальный стиль», «Тесты», «Производительность») и `README.md`: новая палитра, удаление doodle, AI-ввод, baseline. Результат: документы описывают фактическое состояние. Результат по факту: коммит `e20cb5a` — `ARCHITECTURE.md` переписан в разделах «Визуальный стиль», «Тесты», «Производительность» и «Маркеры после выката» (строки 30, 106, 154, 184); в `README.md` тема сайта отражена в «Стек» (Astro 6, Tailwind v4, `#1A53C6`, doodle-слой удалён, остался `SparkLogo`), в «Проверки» стоят счётчики 23 файла/192 теста, 17 e2e и 12 снимков, добавлены ссылки на `src/components/ui/Icon.astro` и `src/components/ui/SparkLogo.astro`, раздел «Документация» ведёт в `openspec/redesign-salebot-chatbot/`. `git show --stat e20cb5a`: `ARCHITECTURE.md` — 118 изменённых строк, `README.md` — 30 (99 insertions, 49 deletions).
- [x] 11.5 Проверить, что `openspec/redesign-light-cocoa-weblyai/` и `openspec/tz-.../` не изменены. Результат: `git status` по этим путям пуст. Результат по факту: с начала change (`5f64d24`) по HEAD у путей `openspec/redesign-light-cocoa-weblyai` и `openspec/tz-mnogostranichnyi-seo-lending-assistent-na-astro-kontent-i-58` нет ни коммитов, ни диффа — `git log --oneline 5f64d24^..HEAD` даёт 0, `git diff --stat 5f64d24^..HEAD` — 0 строк, `git status --short` по этим путям пуст. 10 коммитов light-cocoa в `527c5d4..HEAD` унаследованы от базы ветки (все до `5f64d24`) и в этот change не входят.
- [ ] 11.6 Отчёт: изменённые файлы, проверки, остаточные риски; ссылка на этот change. Результат: отчёт в задаче трекера.

| Кадр ориентира | Кадр AiCraft (после change) | Что сверяем |
| --- | --- | --- |
| [`01-desktop-hero.png`](assets/reference/01-desktop-hero.png) | `/assistant` 1440, первый экран | поле hero, H1 с акцентом, CTA 56, мокап, AI-ввод |
| [`03-mobile-hero.png`](assets/reference/03-mobile-hero.png) | `/assistant` 390 | H1 40px, кнопки 48, ввод в потоке |
| [`10-section-header.png`](assets/reference/10-section-header.png) | шапка 1440 | 80px, меню по центру, «Войти» + CTA |
| [`14-header-sticky.png`](assets/reference/14-header-sticky.png) | шапка после скролла | белый фон, тень, border |
| [`10-section-capabilities.png`](assets/reference/10-section-capabilities.png) | `#channels` | панель 60, bento 2+1, цветные плитки |
| [`10-section-why.png`](assets/reference/10-section-why.png) | `FeaturesGrid` на `/assistant/telegram` | акцентная плитка + 2×2 |
| [`10-section-audience.png`](assets/reference/10-section-audience.png) | `#niches` | панель 60, лента, сетка карточек |
| [`10-section-steps.png`](assets/reference/10-section-steps.png) | `#steps` | 4 карточки, бейджи #1–#4 |
| [`10-section-faq.png`](assets/reference/10-section-faq.png) | `#section-faq` | ширина 1296, «+», радиус 20 |
| [`10-section-demo.png`](assets/reference/10-section-demo.png) | `#cta` | тёмная панель #010412, кикер `--warm` |
| [`10-section-footer.png`](assets/reference/10-section-footer.png) | подвал | 4 колонки, юр-строка, светлый фон |
| [`21-modal.png`](assets/reference/21-modal.png) | модалка регистрации | радиус 16, overlay, закрытие 44 |
| [`22-mobile-menu-open.png`](assets/reference/22-mobile-menu-open.png) | меню 390 | полноэкранное, две кнопки |
