# Design

## Контекст

Лендинг AiCraft — Astro 6 SSR (`output: server`, `@astrojs/node` за `server.mjs`), React 19 острова,
Tailwind v4 CSS-first. Единственный источник токенов — `src/styles/global.css` (`:root` + `@theme inline`),
`tailwind.config.*` нет, shadcn/radix/CVA/eslint/prettier в проекте нет и не добавляются.

Главная — `/assistant` (RU) и `/en/assistant`; `/` отдаёт 301 на `/assistant`. Шаблон главной —
`src/components/templates/LandingHub.astro`, реестр секций — `TEMPLATE_SECTIONS.hub`
(`src/lib/slots.ts:572-583`), фильтр отрисовки — `visibleSections` (`:672-677`). Контент — из CMS
(`src/lib/server/cms.ts`), локально — мок `tests/e2e/mock-api.mjs`.

Границы: визуальная система этапа #60 принята и не меняется; меняются состав секций, структура
компонентов, источник текстов, SEO-набор, аналитика и пороги приёмки. Ориентир дизайн-языка —
`salebot.pro/chat_bot` (снимок `assets/reference/`, кадры текущего состояния `assets/current/`);
чужие тексты, логотипы и скриншоты не переносятся.

Правила владельца — снимок `git show c592878:AGENTS.md`, строки 77–200. Ниже ссылки на правила идут
по id или короткому имени, таблица «правило → где выполнено» — в конце документа.

## Визуальная система (принята)

Значения ниже действуют без изменений: это результат этапа #60, принятый владельцем.

### Токены и палитра

Все значения — в `:root` и `@theme inline` файла `src/styles/global.css`. Семантические имена
(`--background`, `--foreground`, `--card`, `--muted-foreground`, `--primary`, `--border`, `--input`,
`--ring`, `--radius`) сохраняются. Компоненты используют только `var(--…)` и утилиты Tailwind; hex
в компонентах запрещён, кроме inline-SVG-мокапов.

| Токен | Hex | Роль |
| --- | --- | --- |
| `--page` | `#F1F5F9` | фон страницы (body), поле между панелями |
| `--paper` | `#FFFFFF` | панели, карточки, поля ввода, меню |
| `--tint` | `#F1F5F9` | плитки внутри белой панели, hover ghost-кнопки |
| `--tint-2` | `#E2E8F1` | второстепенные заливки, чипсы, бейджи-номера |
| `--ink` | `#0E172C` | основной текст и заголовки |
| `--ink-soft` | `#324258` | вторичный текст, ответы FAQ, подписи карточек |
| `--ink-muted` | `#4F6076` | лиды, метаданные, плейсхолдеры |
| `--line` | `#E2E8F1` | граница 1px карточек, разделители |
| `--line-strong` | `#7E8EA5` | границы полей и чипсов, hover-граница карточки |
| `--primary` | `#1A53C6` | единственный сильный акцент: CTA, ссылки, активные состояния |
| `--primary-hover` | `#123F9C` | hover primary |
| `--primary-active` | `#0E3380` | active/pressed primary |
| `--primary-fg` | `#FFFFFF` | текст на primary |
| `--night-900` | `#0E172C` | тёмные панели |
| `--night-950` | `#010412` | финальный CTA-блок |
| `--night-800` | `#1D283D` | карточки на тёмном |
| `--warm` | `#FDB954` | микро-акцент: кикеры и точки только на тёмном, focus на тёмном |
| `--focus` | `#1A53C6` | focus-visible на светлом |
| `--focus-dark` | `#FDB954` | focus-visible на тёмном |
| `--success` | `#1F7A4D` | успешная отправка |
| `--danger` | `#B42318` | ошибки полей, 5xx |
| `--warning` | `#8A5A16` | предупреждения текстом |
| `--on-night-line` | `rgba(255,255,255,.14)` | границы и разделители на тёмном |
| `--hero-glow` | `rgba(26,83,198,.10)` | радиальный блик hero 900×900 |

Градиент акцентных слов H1: `linear-gradient(90deg, #4A7BD8 0%, #1A53C6 100%)` — только на кегле
≥ 24px. Жёлтый `--warm` как текст на светлом запрещён (1.8:1).

### Контраст (WCAG, sRGB)

| Пара | Отношение | Вывод |
| --- | --- | --- |
| `--ink` / `--paper` | 17.83:1 | AAA |
| `--ink` / `--page` | 16.28:1 | AAA |
| `--ink-soft` / `--page` | 9.32:1 | AAA |
| `--ink-muted` / `--page` | 5.87:1 | AA |
| `--ink-muted` / `--tint` | 5.87:1 | AA |
| `--primary` / `--paper` | 6.78:1 | AA (ссылки, outline-текст) |
| белый / `--primary` | 6.78:1 | AA (кнопка) |
| белый / `--primary-hover` | 9.47:1 | AAA |
| белый / `--primary-active` | 11.64:1 | AAA |
| белый / `--night-900` | 17.83:1 | AAA |
| белый / `--night-950` | 20.44:1 | AAA |
| белый / `--night-800` | 14.76:1 | AAA |
| `--warm` / `--night-900` | 10.40:1 | AAA (кикер на тёмном) |
| `--warm` / `--night-950` | 11.92:1 | AAA |
| `--line-strong` / `--paper` | 3.33:1 | UI-граница, текстом не используется |
| `--focus` / `--page` | 6.19:1 | AA (кольцо) |
| `#4A7BD8` / `--page` | 3.75:1 | AA large (только H1/H2) |
| `--danger` / `--paper` | 6.57:1 | AA |
| `--success` / `--paper` | 5.32:1 | AA |
| белый / `--success` | 5.32:1 | AA |

Правило 1cbc62fd: текст поверх градиента, фото или мокапа держит 4.5:1 (3:1 для крупного); где не
держится — затемняющий оверлей или подложка. Проверка — axe и замер `getComputedStyle` на 1440 и 390.

### Типографика

Шрифт — Onest Variable (SIL OFL 1.1), самохостинг `public/fonts/onest-{cyrillic,latin}.woff2`,
preload одного сабсета по локали, `font-display: swap`, метрический fallback `Onest Fallback`
с `size-adjust 104.3%`. Шрифтов два — предел правила fc54bcad.

| Роль | Размер | Прочее |
| --- | --- | --- |
| H1 | `clamp(2.5rem, 1.94rem + 2.29vw, 4rem)` = 40→64px | 600, `line-height 1.06`, `letter-spacing −0.02em`, `text-wrap: balance`, ≤ 2 строки на 1440 |
| H2 | `clamp(2rem, 1.72rem + 1.15vw, 2.75rem)` = 32→44px | 600, `1.1`, `−0.015em`, `balance` |
| H3 карточек | `clamp(1.25rem, 1.19rem + 0.25vw, 1.375rem)` = 20→22px | 600, `1.3` |
| Лид | `1.125rem` (18px) | 400, `1.55`, `--ink-soft`, ≤ 60ch |
| Body | `1rem` (16px) | 400, `1.6`, `--ink-soft` |
| Small | `0.875rem` (14px) | 400, `1.5`, только служебное |
| Кикер | `0.875rem` (14px) | 600, uppercase, `letter-spacing .12em`; на светлом `--primary`, на тёмном `--warm` |
| Подпись поля | `0.875rem` (14px) | 500, без uppercase, `--ink-muted` → при фокусе `--primary` |
| Бейдж шага | `1rem` (16px) | 600, `tabular-nums`, `--tint-2`, радиус 10 |
| Цена (когда появятся планы) | `2rem` (32px) | 600, `tabular-nums` |

Кегль < 14px запрещён; веса 400/500/600 (700 только для бейджей на тёмном); у заголовков секций
кикер сверху (12px до кикера, 16px до H2); `text-wrap: pretty` для лидов; акцентный градиент —
на последних 1–2 словах H1.

### Радиусы, тени, ритм, сетка

| Токен | Значение | Применение |
| --- | --- | --- |
| `--radius-panel` | 60px (≤ 48rem: 32px; ≤ 30rem: 24px) | белые и тёмные full-bleed панели |
| `--radius-card` | 20px | карточки, плитки bento, FAQ |
| `--radius-btn` | 12px | все кнопки |
| `--radius-input` | 12px | поля, чипсы |
| `--radius-modal` | 16px | модалка |
| `--radius-chip` / `--radius-pill` | 12px / 999px | чипсы / языковая пилюля, бейджи |
| `--shadow-header` | `0 12px 32px -14px rgba(16,24,40,.18)` | шапка после скролла |
| `--shadow-dropdown` | `0 14px 36px -14px rgba(16,24,40,.24)` | дропдаун, мобильное меню |
| `--shadow-modal` | `0 35px 60px -15px rgba(6,25,56,.25)` | модалка |
| `--shadow-input` | `0 24px 60px -24px rgba(14,23,44,.35)` | AI-ввод |
| `--container` | 81rem (1296px) | контейнер |
| `--gutter` | `clamp(1.25rem, 5vw, 4.5rem)` | 20→72px боковых отступов |
| `--section-py` | `clamp(3.5rem, 7vw, 6.25rem)` | 56→100px между секциями |
| `--panel-py` | `clamp(3.5rem, 8vw, 6.5rem)` | 56→104px внутри панели |
| `--grid-gap` | 12px | плитки bento и карточки |
| `--header-h` | 80px (≤ 48rem: 60px) | шапка, `scroll-margin-top` якорей |
| переходы | 160ms состояния, 240ms тени/панели | `ease-out` |

Тени ровно в четырёх местах: шапка при скролле, дропдаун/мобильное меню, модалка, AI-ввод.
Карточки плоские: заливка + 1px `--line`; hover — `translateY(-2px)` и `--line-strong`, без тени.
Брейкпоинты Tailwind v4: sm 40rem (640), md 48rem (768), lg 64rem (1024), xl 80rem (1280).
Целевые макеты: 1440×900, 1024×768, 768×1024, 390×844; `document.scrollWidth === innerWidth`.

### Визуальные спеки компонентов

| Компонент | Размеры и токены | Состояния |
| --- | --- | --- |
| `Button` | lg 56px / md 48 / sm 44; padding 32/24/16; radius 12; 16/500 (sm 14/500); gap 8 | primary #1A53C6 → hover #123F9C → active #0E3380; outline: 1px #1A53C6, текст #1A53C6, hover фон `rgba(26,83,198,.06)`; ghost: hover `--tint`; on-dark: белая → hover `--tint`; disabled opacity .45; focus 2px `--focus`/`--focus-dark`, offset 2 |
| `IconButton` | 44×44, radius 12 | hover `--tint`, focus ring |
| `Card` | radius 20, padding 28/32 (моб. 20/24) | hover `-2px`, `--line-strong`; варианты `light` #FFF, `tint` #F1F5F9, `accent` #1A53C6, `dark` #1D283D, `photo` (медиа + затемнение 0.55) |
| `Panel` | full-bleed, radius `--radius-panel`, `--panel-py`, bg `--paper` или `--night-950` | внутри `Container`, gutter не дублируется |
| `Section` | tone `page` / `panel` / `night` | старые tone `light/soft/cocoa` и флаг `frame` удалены |
| `Header` | 80px (60 моб.), контейнер 1296, меню 16/500, CTA md 48 | прозрачная → `is-scrolled`: белая, `--shadow-header`, border-bottom `--line`; ссылка hover `--primary` |
| Мобильное меню | полноэкранное белое, пункты 22/500 ×56px, две кнопки 56px | focus-trap, Esc, `inert`, scroll lock, возврат фокуса |
| `Footer` | светлый #F1F5F9, 4 колонки (бренд, навигация, форма, юр-блок), ссылки 15/400 `--ink-soft`, заголовки 18/500 | hover `--primary`; бейджи магазинов не добавляются |
| Поле формы | h 48, radius 12, border 1px `--line-strong`, padding 0 16; плавающая подпись 14/500 | focus: border `--primary` + ring; error: `--danger` и текст 14; disabled фон `--tint` |
| `Modal` | radius 16, padding 32, max-width 480, overlay `rgba(14,23,44,.55)` + blur 8, `--shadow-modal` | focus-trap, Esc, возврат фокуса; заголовок 24/600, крестик 44, кнопки на всю ширину |
| FAQ-аккордеон | карточка на всю ширину 1296, padding 28/32, вопрос 20/500, ответ 16/400; «+» 24 → 45° | `<details>`, hover `--line-strong`, строка ≥ 72px |
| `Marquee` | лента 24s linear infinite, трек ×2, маска затухания 48px | пауза при hover/focus-within; off при reduce и < 64rem |
| Bento каналов | сетка 6 колонок по 206px, gap 12; крупная плитка 2 колонки; моб. 1 колонка | hover `-2px` |
| AI-ввод | pill 660×56, radius 28 (в развёрнутом 24), border `rgba(14,23,44,.12)`, `--shadow-input` | focus → разворот чипсов; отправка 44 круглый `--primary` |
| `Icon` | 24×24, stroke 1.75, `currentColor` | один линейный набор |

### Hero, мокап и AI-ввод

Структура hero: поле (#FFFFFF → #F1F5F9, радиальный блик 900×900 `--hero-glow`), кикер, H1 по
центру (≤ 18ch, 40→64px), лид 18px (≤ 60ch), две кнопки primary lg 56 и outline lg 56. Продуктовый
мокап — один inline SVG в CSS-рамке «окно продукта» (радиус 20, border `--line`): превью чата и
мини-карточка сценария; ≤ 24 КБ исходно (≤ 8 КБ gzip), `aria-hidden`, на < 48rem упрощается до чата,
`aspect-ratio 16:10`. LCP — текст H1, не мокап.

AI-ввод: ≥ 64rem — `position: fixed`, `bottom: 24px`, ширина `min(660px, 100% − 32px)`, `z-index 60`,
виден пока hero пересекает вьюпорт; < 64rem — в потоке в конце hero, высота 48. Скрепка и микрофон —
декоративные `aria-hidden` (API загрузки и записи в продукте нет). Отправка сохраняет контракт
`data-prompt-card` → `sessionStorage['aicraft:prompt']` + `CustomEvent('aicraft:prompt')`, без острова —
переход к `#lead`.

### Движение

| Приём | Параметры | Отключение |
| --- | --- | --- |
| Reveal | `opacity 0→1`, `translateY(16px)→0`, 420ms `cubic-bezier(.22,.61,.36,1)`, stagger 60ms ≤ 6 элементов | `prefers-reduced-motion`, без JS, упавший чанк |
| Hover карточек | `translateY(-2px)` + `border-color`, 160ms | reduce |
| Hover кнопок | смена фона/границы, 160ms | reduce |
| Лента названий | 24s linear infinite, трек ×2, маска 48px | reduce, < 64rem, пауза при hover/focus |
| Аккордеон | `grid-template-rows 0fr→1fr` 220ms, «+» → 45° | reduce (мгновенно) |
| Счётчики | анимация числа 800ms при появлении в зоне видимости | reduce — число сразу |

Анимируются только `opacity` и `transform` (правило 4fa88f70), CLS = 0. `[data-reveal]`,
`[data-count]` и `src/lib/client/motion.ts` сохраняются.

### Доступность

Контраст по таблице выше; focus-visible 2px `--focus` на светлом и `--focus-dark` на тёмном, offset 2;
цели ≥ 44×44; мобильное меню и модалка — focus-trap, Esc, `aria-expanded`/`aria-controls`, `inert`,
возврат фокуса; аккордеон — нативный `<details>`; табы — нативные radio с CSS `:checked`; декоративные
SVG и лента — `aria-hidden`, без `<title>`; один `h1`, порядок h1→h2→h3 без пропусков; skip-link
«К содержимому»; `prefers-reduced-motion` гасит анимации. Требование — WCAG 2.2 AA (dfd2fa03).

### Анти-паттерны

Не воспроизводим: пустой hero без визуала; растровые скриншоты продукта и чужие ассеты; hover без
изменения цвета; объявленный, но не загруженный шрифт; `content-visibility: auto` на контейнере
страницы; бандинг градиентов; текст меньше 14px и контраст ниже AA; отсутствие фокус-колец и цели
меньше 44px; анимацию layout-свойств; автопрокрутку без паузы и без reduced-motion; текст поверх фото
без подложки; дублирующие CTA без ролей; чужие цифры и соцдоказательства; горизонтальный скролл на 390px.

## Карта секций

Состав: 16 безусловных секций и 8 условных. Порядок фиксирован реестром и `LandingHub.astro`.
Секция без данных не рендерится, пустых заголовков не остаётся. Кластеры — из прогонов research-panel
180 («ии агенты») и 189 («чат-бот ии»), проект aicraft (id 1). Новые прогоны не запускаются: ключ
SerpAPI невалиден, работаем по кэшу (88071ad6).

### Состав, семантика и данные

| # | id / якорь | Кластер (главный ключ + ключи) | H2 / H3 | Источник данных |
| --- | --- | --- | --- | --- |
| 1 | `#hero` | cluster-15 «ии агенты»: ии агенты, ии агенты для бизнеса, ai агент, создать ии агента, как создать ии агента, что такое ии агент | H1 из CMS; H2 нет | страница `assistant`: `title`, `body#lead`, `cta_text`; чипсы AI-ввода — `channels` + `niches` |
| 2 | `#stats` | cluster-1 «ии» (широкий): ии, нейросеть; ключей не таргетирует, показывает масштаб каталога | H2 `hub.stats.title`; H3 нет | счётчики из CMS: 6 возможностей, 3 канала, 8 ниш, 8 связок, 6 статей |
| 3 | `#problem` | cluster-18 «ии ассистент»: ии ассистент, ai ассистент | H2 `hub.problem.title`; H3 — первые H2 тела ниш («Почему переписка не успевает», «Регистратура не всегда успевает», «Молчание в чате — потерянный клиент») | `niches.body` первой секции: H2 + первый абзац, 3–4 карточки |
| 4 | `#channels` | cluster-16 «ии тг»: ии тг + cluster-7 «ии бот»: ии бот, чат-бот ии онлайн | H2 `hub.channels.title` (сейчас «Каналы»); H3 — названия каналов | `channels` (3 RU): `h1`, `lead`, `channel_status`, `icon`, `route_slug` |
| 5 | `#features` | cluster-15 (подкластер «что такое ии агент»): что такое ии агент, ии агенты примеры, ии агенты для бизнеса | H2 `hub.features.title`; H3 — 6 возможностей | `features`: `title`, `lead`, `icon`, `route_slug` |
| 6 | `#steps` | cluster-22 «как создать свой ии»: как создать свой ии, как сделать ии агента | H2 `hub.steps.title` («Как это работает»); H3 — шаги | страница `assistant`: `body` раздел «Как работает», 5 шагов |
| 7 | `#demo` | cluster-7 «ии бот»: ии бот, ии чат-бот майкрософт | H2 `hub.demo.title`; H3 нет | существующий интерактив `DemoCanvas*`, данные сценария — из кода, API не нужен |
| 8 | `#scenarios` | cluster-10 «бот онлайн»: бот онлайн, онлайн консультант и чат-бот для сайта | H2 `hub.scenarios.title`; H3 — связки | `combos` (8 RU): `h1`, `lead`, `channel`, `niche` |
| 9 | `#niches` | cluster-21 «ии для бизнеса» + нишевые запросы проекта (q36, q37): ии для бизнеса, ии в медицине, внедрение ии в медицине | H2 `hub.niches.title`; H3 — 8 ниш | `niches`: `title`, `lead`, `scenarios` |
| 10 | `#comparison` | cluster-11 «разработка ии ботов»: разработка ии ботов (коммерческий, page_type service) | H2 `hub.comparison.title`; H3 — три колонки сравнения | тело `assistant` раздел «Что мы не обещаем» + пост «Бот-автоответчик или ИИ-ассистент» |
| 11 | `#security` | cluster-9 «где бот»: где бот, как внедрить мессенджеры и чат-боты в свой бизнес (faq-интент) — кластер слабый, уточнить | H2 `hub.security.title`; H3 — 4 правила | `features.body` (проверка формулировок), `niches.body` (ПДн, отсутствие мед/юр советов), «Что мы не обещаем» |
| 12 | `#guides` | cluster-14 «как сделать ии»: как сделать ии, как сделать свой ии | H2 `hub.guides.title`; H3 — заголовки статей | 6 опубликованных статей (5 гайдов `/posts/guides/*` и нишевый разбор): `title`, `lead`, `cover`, `path` |
| 13 | `#about` | cluster-4 «искусственный интеллект»: искусственный интеллект | H2 из тела: «Что это», «Что мы не обещаем» | страница `assistant`: тело по этим H2, проза ≤ 68ch |
| 14 | `#section-faq` | cluster-19 «что такое ai» + cluster-14 (page_type faq): что такое ai, как создать ии агента, что такое ии агент простыми словами | H2 `hub.faq.title` («Частые вопросы»); H3 — вопросы | страница `assistant`: `body` раздел «Частые вопросы» (7 пар), расширение до 8–12 в стадии CMS |
| 15 | `#cta` | cluster-15 «ии агенты» (главный ключ страницы) | H2 `hub.cta.title`; H3 нет | словарь `hub.cta.*` + `cta_text` страницы |
| 16 | `#lead` | cluster-11 «разработка ии ботов» (коммерческий интент заявки) | H2 `hub.lead.title`; H3 нет | словарь `hub.lead.*`, форма `LeadForm` |

### Условные секции (включаются только при данных)

| id | Данные, которые включают секцию | Сейчас |
| --- | --- | --- |
| `#pricing` | `plans_list` с ценой в минорных единицах и фичами | `plans_list` пуст — секции нет |
| `#testimonials` | коллекция отзывов с именем, должностью, источником и согласием | коллекции нет |
| `#cases` | коллекция кейсов с «было/стало» и подтверждёнными цифрами | коллекции нет |
| `#clients` | логотипы клиентов с письменным разрешением | нет |
| `#press` | публикации в СМИ со ссылками | нет |
| `#awards` | сертификаты и награды с документами | нет |
| `#team` | карточки команды: фото, имя, роль | нет |
| `#integrations` | подтверждённые интеграции; в продукте их нет (CRM и аналитики диалогов нет) | нет фактов |

### Фон, виджет, аналитика, гидрация

| # | id | Фон | Виджет FSD | События | Рендер |
| --- | --- | --- | --- | --- | --- |
| 1 | `#hero` | page, белый градиент + блик | `widgets/hero-section` | `cta_click_hero`, `prompt_submit` | статика + остров AI-ввода `client:visible` |
| 2 | `#stats` | night-900 | `widgets/stats-section` | — | статика + счётчики `client:idle` |
| 3 | `#problem` | panel | `widgets/problem-section` | `card_click` | статика |
| 4 | `#channels` | page | `widgets/channels-section` | `card_click`, `cta_click_section` | статика |
| 5 | `#features` | panel | `widgets/features-section` | `card_click` | статика |
| 6 | `#steps` | page | `widgets/steps-section` | — | статика |
| 7 | `#demo` | panel | `widgets/demo-section` | `demo_start` | остров `client:visible` |
| 8 | `#scenarios` | page | `widgets/scenarios-section` | `scenario_tab_click` | статика, табы на radio |
| 9 | `#niches` | panel | `widgets/niches-section` | `card_click` | статика |
| 10 | `#comparison` | page | `widgets/comparison-section` | — | статика |
| 11 | `#security` | panel | `widgets/security-section` | — | статика |
| 12 | `#guides` | page | `widgets/guides-section` | `card_click` | статика |
| 13 | `#about` | panel | `widgets/prose-section` | — | статика |
| 14 | `#section-faq` | page | `widgets/faq-section` | `faq_open` | статика на `<details>` |
| 15 | `#cta` | night-950 | `widgets/cta-section` | `cta_click_cta`, `popup_open` | остров кнопки `client:visible` |
| 16 | `#lead` | panel | `widgets/lead-section` | `form_submit_contact` | остров формы `client:visible` |

Плюс сквозные элементы: `widgets/site-header` (страница + `features/mobile-menu`, `features/header-scroll`),
`widgets/site-footer` (форма с `data-form="lead:footer:hub"`), `features/sticky-cta-bar` (моб., после
первого экрана, `client:idle`), `features/cookie-consent` (`client:idle`), `shared/seo` разметка.
Островов на странице становится 11 вместо 8 (добавляются счётчики, sticky-бар, cookie-баннер);
каждый чанк ≤ 15 КБ gzip по `scripts/check-islands.mjs`.

Чередование фонов (правило 14161817): page → night-900 → panel → page → panel → page → panel → page →
panel → page → panel → page → panel → page → night-950 → panel. Переходы плавные: панели со скруглением
60px и зазором 12–20px поверх `--page`, без резких полос.

## Архитектура FSD

Слои и правила импортов (867aa0ff, 8b847b54). Миграция — стадия 2: перенос файлов и правка
импортов, разметка, классы и `data-*` не меняются, визуальная регрессия служит доказательством.

| Слой | Путь | Что лежит | Импортирует |
| --- | --- | --- | --- |
| `shared` | `src/shared/{ui,lib,seo}` | примитивы без данных: кнопки, карточки, иконки, панели, SEO-голова и JSON-LD, клиентские утилиты | только себя и стандартную библиотеку |
| `entities` | `src/entities/<сущность>` | карточка сущности CMS (канал, ниша, возможность, связка, пост, тариф) + её типы | `shared` |
| `features` | `src/features/<действие>` | действие пользователя: форма, попап, cookie, аналитика, sticky-бар, выход-интент, табы, AI-ввод | `entities`, `shared` |
| `widgets` | `src/widgets/<секция>` | секция страницы: собирает свои entity и feature, задаёт фон, заголовок и раскладку | `features`, `entities`, `shared` |
| `pages`/`templates` | `src/pages`, `src/components/templates` | маршрут и сборка виджетов | `widgets` |

Правила: `pages` не содержит своей разметки секций; виджет не импортирует другой виджет; `entity` не
импортирует `feature`; `shared` не знает про данные CMS; острова (`.tsx`) живут только в `features`,
`shared/ui` и `entities` — `.astro` без гидрации. `src/lib/server` и `src/lib/api` остаются серверной
частью (`shared/lib` — только клиентские утилиты), `src/layouts` и `src/middleware.ts` не двигаются.
Старый `src/components` после миграции удаляется целиком; `src/components/seo/SeoHead.astro` переезжает
в `src/shared/seo`.

## Инвентарь компонентов

84 компонента, каждый в своей папке. Группы — 9 групп каталога (правило 88281ee7): 1 каркас и
навигация, 2 hero и первый экран, 3 секции и заголовки, 4 карточки и списки, 5 медиа и иллюстрации,
6 формы и заявки, 7 оверлеи и состояния, 8 SEO и метаданные, 9 аналитика и измерения.

| Компонент | Слой и путь | Группа | Статус | Данные | Рендер |
| --- | --- | --- | --- | --- | --- |
| Container | `src/shared/ui/container` | 1 | есть → перенести (`ui/Container.astro`) | — | статика |
| Section | `src/shared/ui/section` | 1 | есть → перенести (`ui/Section.astro`) | tone | статика |
| Panel | `src/shared/ui/panel` | 1 | есть → перенести (`ui/Panel.astro`) | tone, id | статика |
| AnchorNav | `src/shared/ui/anchor-nav` | 1 | новый | `hub.nav.*` | статика |
| Breadcrumbs | `src/shared/ui/breadcrumbs` | 1 | есть → перенести (`blocks/Breadcrumbs.astro`) | крошки страницы | статика |
| IconButton | `src/shared/ui/icon-button` | 1 | есть (`ui/IconButton.astro`) | `aria-label` | статика |
| Button | `src/shared/ui/button` | 6 | есть (`ui/Button.astro`) | текст кнопки | статика |
| Card | `src/shared/ui/card` | 4 | есть (`ui/Card.astro`) | вариант, слоты | статика |
| Badge | `src/shared/ui/badge` | 4 | есть (`ui/Badge.astro`) | текст | статика |
| Chip | `src/shared/ui/chip` | 4 | есть (`ui/Chip.astro`) | текст | статика |
| Icon | `src/shared/ui/icon` | 5 | есть (`ui/Icon.astro`) | имя иконки | статика |
| SparkLogo | `src/shared/ui/spark-logo` | 5 | есть (`ui/SparkLogo.astro`) | — | статика |
| Marquee | `src/shared/ui/marquee` | 5 | есть (`ui/Marquee.astro`) | список названий | статика |
| Carousel | `src/shared/ui/carousel` | 5 | есть (`ui/Carousel.astro`) | элементы | остров `client:visible` |
| Field | `src/shared/ui/field` | 6 | есть (`ui/Field.astro`) | label, name, ошибка | статика |
| SectionHeading | `src/shared/ui/section-heading` | 3 | новый | `hub.<секция>.title/hint` | статика |
| Eyebrow | `src/shared/ui/eyebrow` | 3 | новый | `hub.<секция>.eyebrow` | статика |
| Prose | `src/shared/ui/prose` | 3 | есть → перенести (`blocks/Prose.astro`) | `body` страницы | статика |
| Divider | `src/shared/ui/divider` | 3 | новый | — | статика |
| StatCounter | `src/shared/ui/stat-counter` | 4 | новый | число из счётчиков | статика + `client:idle` |
| Accordion | `src/shared/ui/accordion` | 4 | новый (вынос из `blocks/Faq.astro`) | вопрос, ответ | статика на `<details>` |
| ComparisonTable | `src/shared/ui/comparison-table` | 3 | новый | строки сравнения | статика |
| Image | `src/shared/ui/image` | 5 | новый | src, width, height, alt | статика |
| MockFrame | `src/shared/ui/mock-frame` | 5 | новый | вложенный SVG | статика |
| VideoFacade | `src/shared/ui/video-facade` | 5 | новый, подключается при появлении видео в CMS | poster, src | остров `client:visible` |
| Skeleton | `src/shared/ui/skeleton` | 7 | есть → перенести (`islands/DemoSkeleton.tsx`) | высота | статика |
| Toast | `src/shared/ui/toast` | 7 | новый | текст статуса | остров `client:idle` |
| EmptyState | `src/shared/ui/empty-state` | 7 | новый | текст | статика |
| ChannelCard | `src/entities/channel` | 4 | есть → перенести (`blocks/ChannelCards.astro`) | `channels` | статика |
| NicheCard | `src/entities/niche` | 4 | есть → перенести (`blocks/NicheCards.astro`) | `niches` | статика |
| FeatureCard | `src/entities/feature` | 4 | есть → перенести (`blocks/FeaturesGrid.astro`) | `features` | статика |
| ComboCard | `src/entities/combo` | 4 | новый | `combos` | статика |
| PostCard | `src/entities/post-card` | 4 | есть → перенести (`blocks/PostList.astro`) | посты блога | статика |
| PlanCard | `src/entities/plan-card` | 4 | новый, условный (ждёт `plans_list`) | план подписки | статика |
| FaqItem | `src/entities/faq-item` | 4 | новый (вынос из `blocks/Faq.astro`) | вопрос, ответ | статика |
| StepItem | `src/entities/step-item` | 4 | новый (вынос из `blocks/Steps.astro`) | номер, текст | статика |
| SecurityItem | `src/entities/security-item` | 4 | новый | правило безопасности | статика |
| StatCard | `src/entities/stat` | 4 | новый | число, подпись | статика |
| ComparisonRow | `src/entities/comparison-row` | 4 | новый | критерий, значения | статика |
| DemoNode | `src/entities/demo-node` | 5 | есть → перенести (`islands/scenario.ts`) | сценарий из кода | остров `client:visible` |
| LeadForm | `src/features/lead-form` | 6 | есть (`islands/LeadForm.tsx`) | поля, `source`, honeypot | остров `client:visible` |
| LeadPopup | `src/features/lead-popup` | 6 | есть (`islands/LeadPopup.tsx`) | `intent`, `source` | остров `client:visible` |
| RegisterCta | `src/features/register-cta` | 6 | есть (`islands/RegisterCta.tsx`) | `panelUrl`, `source` | остров `client:visible` |
| CookieConsent | `src/features/cookie-consent` | 6 | новый | `hub.cookie.*` | остров `client:idle` |
| ExitIntentPopup | `src/features/exit-intent` | 6 | новый, десктоп, раз за сессию | тот же попап | остров `client:idle` |
| StickyCtaBar | `src/features/sticky-cta-bar` | 1 | новый, мобильный, после первого экрана | `hub.cta.*` | остров `client:idle` |
| MobileMenu | `src/features/mobile-menu` | 1 | есть (инлайн в `blocks/Header.astro`) → вынести | `hub.nav.*` | остров `client:idle` |
| HeaderScroll | `src/features/header-scroll` | 1 | есть (инлайн-скрипт шапки) → вынести | — | остров `client:idle` |
| PromptInput | `src/features/prompt-input` | 2 | есть (`blocks/PromptCard.astro` + `lib/client/prompt.ts`) | `channels`, `niches` | остров `client:visible` |
| AIInputSubmit | `src/features/prompt-input/submit` | 2 | есть (`lib/client/prompt.ts`) | sessionStorage + событие | статика + скрипт |
| AnalyticsGoals | `src/features/analytics-goals` | 9 | новый (заменяет три события `analytics.ts`) | цели | остров `client:idle` |
| ConsentGate | `src/features/consent-gate` | 9 | новый | решение посетителя | остров `client:idle` |
| ScrollDepth | `src/features/scroll-depth` | 9 | новый | 50 %, 90 % | остров `client:idle` |
| UtmCapture | `src/features/utm-capture` | 9 | есть частично (`lib/api/attribution.ts`) → обернуть | UTM из cookie | статика + скрипт |
| TrackedLink | `src/features/tracked-link` | 9 | новый | `data-goal` | статика |
| TabSwitch | `src/features/tab-switch` | 4 | новый | каналы, ниши | статика на radio |
| DemoCanvas | `src/features/demo-canvas` | 5 | есть (`islands/DemoCanvas*.tsx`) | сценарий | остров `client:visible` |
| BackToTop | `src/features/back-to-top` | 1 | новый | — | остров `client:idle` |
| SiteHeader | `src/widgets/site-header` | 1 | есть → перенести (`blocks/Header.astro`) | `hub.nav.*`, `PANEL_URL` | статика + 2 острова |
| SiteFooter | `src/widgets/site-footer` | 1 | есть → перенести (`blocks/Footer.astro`) | `hub.footer.*`, форма | статика + остров формы |
| HeroSection | `src/widgets/hero-section` | 2 | есть → перенести (`blocks/Hero.astro` + `HeroMock.astro`) | страница `assistant` | статика + AI-ввод |
| StatsSection | `src/widgets/stats-section` | 3 | новый | счётчики CMS | статика + счётчики |
| ProblemSection | `src/widgets/problem-section` | 3 | новый | `niches.body` | статика |
| ChannelsSection | `src/widgets/channels-section` | 3 | есть → перенести (`blocks/ChannelCards.astro`) | `channels` | статика |
| FeaturesSection | `src/widgets/features-section` | 3 | новый для главной | `features` | статика |
| StepsSection | `src/widgets/steps-section` | 3 | есть → перенести (`blocks/Steps.astro`) | `body#steps` | статика |
| DemoSection | `src/widgets/demo-section` | 3 | есть → перенести (`blocks/DemoSection.astro`) | сценарий | остров холста |
| ScenariosSection | `src/widgets/scenarios-section` | 3 | новый | `combos` | статика + табы |
| NichesSection | `src/widgets/niches-section` | 3 | есть → перенести (`blocks/NicheCards.astro`) | `niches` | статика |
| ComparisonSection | `src/widgets/comparison-section` | 3 | новый | «Что мы не обещаем», пост-сравнение | статика |
| SecuritySection | `src/widgets/security-section` | 3 | новый | `features.body`, `niches.body` | статика |
| GuidesSection | `src/widgets/guides-section` | 3 | новый | посты блога | статика |
| ProseSection | `src/widgets/prose-section` | 3 | новый (заменяет голый `Prose` на главной) | `body` по H2 | статика |
| FaqSection | `src/widgets/faq-section` | 3 | есть → перенести (`blocks/Faq.astro`) | `body#faq` | статика |
| CtaSection | `src/widgets/cta-section` | 3 | есть → перенести (`blocks/CtaStrip.astro`) | `hub.cta.*` | остров кнопки |
| LeadSection | `src/widgets/lead-section` | 3 | есть → перенести (`blocks/LeadSection.astro`) | `hub.lead.*` | остров формы |
| PricingSection | `src/widgets/pricing-section` | 3 | новый, условный | `plans_list` | статика |
| TestimonialsSection | `src/widgets/testimonials-section` | 3 | новый, условный | коллекция отзывов | остров карусели |
| SeoHead | `src/shared/seo/seo-head` | 8 | есть (`components/seo/SeoHead.astro`) → перенести | SEO записи | статика |
| JsonLd | `src/shared/seo/json-ld` | 8 | есть (`lib/seo/jsonld.ts`) → перенести | Organization, WebSite, SoftwareApplication | статика |
| FaqJsonLd | `src/shared/seo/faq-json-ld` | 8 | есть (`lib/seo/jsonld.ts`) → выделить | `body#faq` | статика |
| BreadcrumbJsonLd | `src/shared/seo/breadcrumb-json-ld` | 8 | есть → выделить | крошки | статика |
| OgImage | `src/shared/seo/og-image` | 8 | есть частично: `og:image` из CMS → проверка 1200×630 | `seo.og_image` | статика |
| Hreflang | `src/shared/seo/hreflang` | 8 | есть (`lib/seo/*`) → перенести | пара RU/EN | статика |

## Сознательно нет

Каждый непокрытый пункт каталога получает строку с причиной; выкинуть молча нельзя (88281ee7).

| Пункт каталога | Почему нет |
| --- | --- |
| Mega menu | В меню 4 пункта; заменён `MobileMenu` + `Breadcrumbs` |
| Дропдаун-подменю в шапке | Ни у одного пункта нет подменю; появится вместе с пунктом |
| Слайдер в hero | Запрещён f20526f7: оффер не меняется |
| Автоплей-видео в hero | Запрещён f20526f7; видеофайла в CMS нет, `VideoFacade` ждёт источник |
| Счётчик обратного отсчёта | Дат запуска MAX и Авито не называем |
| Прайс-карточки и таблица тарифов | `plans_list` пуст; `PlanCard` и `PricingSection` готовы, но не рендерятся |
| Переключатель месяц/год | Нет тарифов и периодов |
| Карусель отзывов | Отзывов и согласий нет |
| Логотипы клиентов | Разрешений на логотипы нет |
| Кейсы «было/стало» | Кейсов нет; вместо них `#security` и `#comparison` на проверяемых фактах |
| Блок «Пресса о нас» | Публикаций нет |
| Сертификаты и награды | Документов нет, карточка реквизитов пуста |
| Карточки команды | Данных о команде нет |
| Логотипы интеграций | В продукте нет интеграций: CRM и аналитики диалогов нет |
| Виджет чата поддержки | В продукте нет виджета; AI-ввод и форма закрывают задачу |
| Карта и адрес офиса | Адреса нет в CMS |
| Галерея с лайтбоксом | Галерей нет: у записей одна обложка |
| Пагинация на главной | Главная — одна страница; пагинация живёт в блоге |
| Прогресс-бар чтения | Не для лендинга, дублирует `ScrollDepth` |
| Табы с мокапами возможностей | Мокапов на каждую возможность нет; табы работают на `combos` |
| Тёмная тема и переключатель | Вне рамок: один визуальный язык |

## Правило → где выполнено

| Правило | Где в плане |
| --- | --- |
| 88281ee7 каталог 50 по 9 группам | «Инвентарь компонентов» (84 строки, 9 групп) + «Сознательно нет» (21 пункт) |
| 867aa0ff 50+ компонентов по FSD | «Архитектура FSD», «Инвентарь компонентов», стадии 2–6 в `tasks.md` |
| 8b847b54 FSD и конфиги в TS | «Архитектура FSD»: правила импортов, `shared/lib`, `shared/seo` |
| f8395a8e / 3bca5f74 семантика из панели | «Карта секций»: кластер на каждую секцию, прогоны 180 и 189, стадия 1 |
| 63aee3bf один кластер — один ключ | Главный ключ `ии агенты для бизнеса` в title, H1, первом абзаце, slug и alt мокапа |
| 0ecb178d объём текста ≥ медианы топ-10 | Стадия 1: объём из брифа `page_type=landing` и `serp_patterns`, распределение по секциям |
| 340ebe7d техническое SEO | Раздел «SEO»: title 50–60, description 140–160, один H1, canonical, robots, OG 1200×630, sitemap |
| b493454e JSON-LD | Раздел «SEO», таблица разметки; `AggregateRating` и `Review` не ставятся |
| 3a148809 HTML без JS | «Карта секций», колонка «Рендер»: текст, FAQ, цены и JSON-LD в HTML, острова `client:visible/idle` |
| 91fed30b / 43764456 пороги Lighthouse | Раздел «Бюджеты и приёмка», стадия 11 |
| fc54bcad бюджеты веса | Раздел «Бюджеты и приёмка»: JS 70 КБ, CSS 50 КБ, первый экран 500 КБ, 2 шрифта |
| f09faa81 производительность | Там же: LCP < 2.5 с, INP < 200 мс, CLS < 0.1, inline SVG, `font-display: swap` |
| 00c9419a mobile-first 360/768/1024/1440 | «Визуальная система (принята)», брейкпоинты; стадия 12 — визуальные эталоны |
| 14161817 чередование фонов | «Карта секций», таблица фонов и абзац про переходы |
| 1cbc62fd контраст поверх фона | «Визуальная система (принята)»: таблица контраста, оверлеи у мокапов |
| 8919407c визуальный слой у каждой единицы | Каждая секция — панель или page-поле с декором; каждая карточка — иконка или мокап |
| bebd61c9 / 25630a72 медиа только из media-assets | Стадия 5: `assets_search` под секции, локальные файлы в `public/assets/`, без npm-иконок |
| 86bac318 FAQ | `#section-faq`, `<details>`, две колонки на десктопе, FAQPage, вопросы из related |
| 76ebe58e cookie-баннер | `features/cookie-consent`, стадия 10: «Принять»/«Настроить», аналитика после согласия |
| a5fcaec7 аналитика | Раздел «Аналитика»: цели, UTM, счётчики после согласия |
| 89d813fa / 605eba69 конверсия | `LeadForm` 3–5 полей, маска, экран успеха, попап по клику, exit-intent только десктоп |
| 35fef7d4 один главный CTA | Одно действие «Создать своего бота»: шапка, hero, `#cta`, `#lead`, подвал |
| 4fa88f70 микроанимации | «Движение»: только `transform` и `opacity`, счётчики при появлении |
| 27c8c499 / 7231f522 тексты без штампов | Стадия 1 и 8: тексты из CMS, проверка на нейрослоп перед публикацией |
| 820f7d9c фейковое доверие | «Сознательно нет»: отзывы, логотипы, пресса, награды не строятся |
| 605eba69 агрессивные формы | Один попап по клику, exit-intent раз за сессию, без интерстишла на мобильных |
| d80d605a / 64eef12c / 382339f0 код без комментариев | Стадии 2–10: новый и перенесённый код без комментариев, шапки файлов не пишутся |
| ef18505e / 88648362 контент из CMS | Раздел «CMS»: словарь `hub.*`, коллекции, порядок «структура → наполнение → публикация» |
| c0703b9a полный SEO записи | Стадия 8: `seo_show` → `seo_update` со всеми полями → `sitemap_rebuild` |
| 958b8a05 самопроверка дифа | Приёмка: grep по добавленным строкам, коммит без трейлеров |

## SEO

| Поле | Требование | Источник |
| --- | --- | --- |
| `title` | 50–60 знаков, главный ключ в начале | `seo.title` страницы `assistant`, правится через `seo_update` |
| `description` | 140–160 знаков, выгода + действие | `seo.description` там же |
| H1 | один, главный ключ + выгода, ≤ 2 строк на 1440 | `title` страницы (сейчас «ИИ-ассистент для бизнеса») |
| H2/H3 | без пропусков, H3 только внутри H2 | «Карта секций» |
| canonical | `https://aicraft.agency/assistant` | `seo.canonical`, `src/lib/seo/*` |
| robots | `index, follow` | `seo.robots` |
| Open Graph | `og:title`, `og:description`, `og:image` 1200×630 | `seo.og_*`; картинка из медиатеки CMS |
| Twitter | `summary_large_image` | `seo.twitter_card` |
| hreflang | пара RU/EN + `x-default` | `src/lib/seo/*`, страницы `assistant` и `assistant-en` |
| sitemap | хаб в `sitemap-ru.xml` и `sitemap-en.xml` | `src/pages/sitemap-*.xml.ts` |
| alt | осмысленный у каждого изображения, пустой только у декоративных | `shared/ui/image` |

JSON-LD главной (файл `src/lib/seo/jsonld.ts`, вызывается `src/components/templates/seo.ts`):

| Тип | Состав | Статус |
| --- | --- | --- |
| `Organization` | `name`, `url`, `@id`; `contactPoint`, `address`, `taxID` только при заполненной карточке | есть; реквизитов нет — поля не выводятся до решения владельца |
| `WebSite` | `name`, `url`, `inLanguage`, `publisher` | есть |
| `SoftwareApplication` | `name`, `url`, `applicationCategory`, `operatingSystem`, `inLanguage`, `description` | есть |
| `FAQPage` | вопросы и ответы из `body#faq`, от двух пар | есть |
| `BreadcrumbList` | только на вложенных страницах канала, ниши, связки, возможности и в блоге | есть; на главной не ставится |
| `Offer` / `AggregateRating` / `Review` | только при реальных планах и отзывах | нет данных — не выводятся |

Rich Results Test и валидатор Яндекса — обязательная проверка стадии 8. Один H1, порядок
h1→h2→h3, отсутствие `noindex` проверяются тестом `tests/seo-hub.test.ts` и e2e.

## Аналитика

Транспорт: `/api/collect` → `POST /api/v1/collect` платформы с `X-Attribution`; UTM кладёт
`src/middleware.ts` в cookie `aicraft_attribution`, `src/lib/api/attribution.ts` нормализует их в
JSON-заголовок. Счётчики Метрики и GA (`src/lib/client/analytics.ts`) ставятся только после
согласия на cookie.

| Цель | Когда | Параметры |
| --- | --- | --- |
| `page_view` | загрузка страницы | путь, referrer, title |
| `cta_click_hero` | клик по кнопке в hero | `source=hero` |
| `cta_click_header` | клик по CTA в шапке | `source=header` |
| `cta_click_section` | клик по CTA в секциях и панелях | `section` |
| `cta_click_cta` | клик в финальном блоке | `source=cta` |
| `prompt_submit` | отправка AI-ввода | канал, ниша |
| `demo_start` | первое действие в демо | шаг сценария |
| `card_click` | переход по карточке секции | `section`, `slug` |
| `scenario_tab_click` | переключение таба связок | канал, ниша |
| `faq_open` | открытие вопроса | вопрос |
| `form_start` | первое поле формы в фокусе | `form=lead:<variant>:<source>` |
| `form_submit_contact` | успешная отправка формы | `form`, `source`, UTM |
| `popup_open` | открытие попапа | `intent`, `source` |
| `tel_click` / `mailto_click` | клик по телефону и почте | `href` |
| `messenger_click` | клик по мессенджеру | `href` |
| `scroll_depth_50` / `scroll_depth_90` | глубина скролла | процент |
| `cookie_accept` / `cookie_settings` | решение по cookie | выбор |

Правила: имена целей единообразны (`cta_click_*`, `form_submit_*`), событие шлётся один раз на
действие, при отказе от cookie грузятся только серверные события без счётчиков, в заявку уходят
`source`, `utm_*` и `page`.

## Бюджеты и приёмка

| Метрика | Порог | Замер |
| --- | --- | --- |
| performance | ≥ 0.9 | `pnpm lhci`, mobile, 3 прогона |
| accessibility | ≥ 0.95 | там же |
| best-practices | ≥ 0.95 | там же |
| seo | 1 | там же |
| LCP | ≤ 2.5 с | там же (audit `largest-contentful-paint`) |
| CLS | ≤ 0.1 | там же |
| TBT | ≤ 200 мс | там же |
| JS первого экрана | ≤ 70 КБ gzip | `pnpm build && pnpm check:islands`, сумма чанков первого экрана |
| CSS | ≤ 50 КБ gzip | размер собранного CSS |
| первый экран | ≤ 500 КБ | сумма весов запросов первого экрана |
| шрифты | ≤ 2 файла woff2 | `public/fonts`, preload по локали |
| чанк острова | ≤ 15 КБ gzip | `scripts/check-islands.mjs` |

Пороги выше сегодняшних (`scripts/lighthouse.mjs:28`: 0.85 / 0.95 / 0.95, CLS 0.05, без
best-practices, LCP и TBT; один прогон на URL) — подъём порогов входит в стадию 11.

## CMS

Порядок по правилам 88648362 и ef18505e: сначала структура с «да» владельца, потом наполнение по
одной записи, публикация — отдельным вызовом.

1. Структура словаря `hub.*`: `hub.nav.*`, `hub.hero.*`, `hub.stats.*`, `hub.problem.*`,
   `hub.channels.*`, `hub.features.*`, `hub.steps.*`, `hub.demo.*`, `hub.scenarios.*`, `hub.niches.*`,
   `hub.comparison.*`, `hub.security.*`, `hub.guides.*`, `hub.prose.*`, `hub.faq.*`, `hub.cta.*`,
   `hub.lead.*`, `hub.cookie.*`, `hub.footer.*`, `hub.errors.*`.
2. Существующие коллекции `features`, `channels`, `niches`, `combos` переиспользуются: полей хватает
   (`icon`, `channel_status`, `scenarios`, `route_slug`). Новые поля не заводятся без нужды.
3. Тексты `#comparison`, `#security` берутся из тела страницы `assistant` и постов; выдумывать
   источники нельзя — если факта нет, предложение уходит владельцу.
4. FAQ расширяется до 8–12 вопросов через тело страницы: вопросы — из related и хвостов кластеров
   (`как создать ии агента`, `что такое ии агент`, `ии агенты для бизнеса`), ответы — из разделов тела.
5. `seo_update` для страницы `assistant` со всеми полями, затем `sitemap_rebuild`.
6. Код хранит ключи: `hub.features.title` вместо строки «Возможности». `uiText` сокращается до
   навигации, подписей полей и ошибок; `CTA_FALLBACK` уходит в `hub.cta.button`.

## Риски и откат

- **FSD-миграция** ломает импорты во всех шаблонах: делается одним коммитом, без правок разметки;
  доказательство — `pnpm test:visual` на 12 эталонах до и после.
- **Вес страницы** растёт с 16 секциями: острова только `client:visible/idle`, обложки `lazy` с
  размерами, мокапы inline SVG, бюджеты проверяются на каждой партии секций.
- **Тексты в CMS** появляются позже кода: до наполнения секции рендерятся с текущими строками,
  пустых заголовков нет; переключение на ключи — отдельный коммит.
- **Слабая семантика** (`#security`, нишевые секции): кластеры уточняются прогонами в кэше, без
  новых запусков; секция без кластера не таргетирует ключ и живёт как подтверждающая.
- **Откат**: постадийные коммиты; откат — revert стадии. Визуальные эталоны обновляются одним
  коммитом после приёмки, до неё `pnpm test:visual` ожидаемо красный.

## Открытые вопросы

- Перечень 9 групп и пунктов каталога в дампе `c592878` не приведён: правило 88281ee7 называет
  группы, но не перечисляет их. Здесь группы зафиксированы явно (см. «Инвентарь компонентов»),
  чтобы чек-лист был проверяемым; если у владельца есть исходный список — сверить и переименовать.
- FSD-миграция удаляет `src/components` целиком — нужно «да», потому что это правка импортов в
  десятках файлов и в тестах.
- Реквизиты и контакты для `Organization`, `tel:` и `mailto:` — ждут заполнения карточки проекта.
- Условные секции (тарифы, отзывы, кейсы, клиенты, пресса, награды, команда) — нужны коллекции
  или решение оставить их в «Сознательно нет».
- Источник фактов для `#comparison` и `#security`: подтвердить, что можно опираться только на тело
  страницы, коллекции и опубликованный пост, без цифр.
