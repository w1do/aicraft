# Design

## Context
Лендинг — Astro 6 SSR с React-островами и Tailwind v4 CSS-first: все токены и утилиты живут в одном
файле `src/styles/global.css` (312 строк), `tailwind.config.*` отсутствует, шрифты — системный стек.
Секции собраны из `src/components/blocks/*.astro`, каркас страниц — `src/components/templates/*.astro`
(`LandingHub`, `LandingEntry`, `BlogFeed`, `BlogPost`), шапка и подвал — в `src/layouts/BaseLayout.astro`.
Данные приходят только из CMS API (`src/lib/slots.ts`, `src/components/templates/data.ts`); тексты
служебных подписей — из `uiText` в `src/lib/slots.ts`.

Текущая тема тёмная: `--background: oklch(0.16 0.022 268)`, неоновый `--primary: oklch(0.72 0.16 288)`,
фон body — четыре радиальных градиента, стеклянные панели, `color-scheme: dark`, `theme-color #0b0b13`.
Мобильное меню — второй ряд пилюль с горизонтальным скроллом; в `public/` нет `favicon.svg`, хотя
`BaseLayout.astro` и `ErrorPage.astro` на него ссылаются (404).

Референс — один шот Dribbble из двух экранов на лавандовой подложке #E5E7F4: белая страница
(шапка, hero с пейзажем и doodle-стикерами, prompt card, «Trusted by», какао-секция ниш) и её
продолжение (шаги с фото-карточкой, карусель фич, какао-секция шаблонов). Измеренные цвета:
#E5E7F4, #FFFFFF, #381410, #3D0005…#44020F, #F3F3F3, #D5863E, #E3B38D. Условия: 1024×768 сам шот;
целевые макеты — 1440×900, 1024×768, 768×1024, 390×844.

## Goals / Non-Goals
**Goals:**
- Перенести дизайн-язык референса: структура секций и порядок, сетка, палитра, формы, радиусы,
  типографический ритм, doodle-приёмы — и сделать исполнение лучше (кегль, контраст, состояния, a11y).
- Сохранить все инварианты: id секций, `data-cta`/`data-reveal`/`data-count`, JSON-LD, SEO-head,
  hreflang, один h1, бюджеты островов 15 КБ gzip, 12 e2e, Lighthouse performance ≥ 0.85 и seo ≥ 0.95.
- Достичь a11y ≥ 0.95 и CLS ≤ 0.05 (сейчас 0), не снижая существующие пороги.
- Оставить контент, медиа, маршруты, SEO и аналитику без изменений.

**Non-Goals:**
- Тёмная тема, переключатель тем, `prefers-color-scheme: dark`-вариант.
- Смена маршрутов и URL, редиректов, hreflang-пар, sitemap/RSS/IndexNow.
- Смена контракта CMS API, новые поля коллекций и новые эндпоинты (включая заявки и регистрацию).
- Новые страницы и новые секции, для которых нет данных и слотов.
- Правка контентных текстов из CMS; меняются только служебные подписи `uiText`.
- Реструктуризация каталогов под FSD: новые компоненты кладутся в `src/components/ui/`, существующие
  блоки остаются на месте и переиспользуются.
- Новые npm-зависимости (шрифт — ассет, не пакет), печатные стили, смена аналитики и её событий.

## Decisions

### D1. Единый источник токенов
Токены объявляются в `src/styles/global.css`: `:root` — значения, `@theme inline` — маппинг в утилиты
Tailwind v4. `tailwind.config.*` не заводится. **Имена семантических токенов сохраняются**
(`--background`, `--foreground`, `--card`, `--muted-foreground`, `--primary`, `--border`, `--input`,
`--ring`, `--radius`), чтобы острова и блоки не переписывать из-за переименований; меняются значения,
добавляются брендовые шкалы (`--cocoa-*`, `--terracotta*`, `--sand`, `--sticker-*`, `--line*`, `--shadow-*`).

| Группа | Правило |
| --- | --- |
| Цвета | только в `:root`; в компонентах и островах — `var(--…)` или утилиты Tailwind, без hex/oklch |
| Радиусы | шкала 8/12/16/20/28/999px, семантические `--radius-sm…--radius-pill` |
| Тени | три уровня + отдельная тень для какао, цвет — тёплый `rgba(56,20,16,…)` |
| Типографика | размеры и интерлиньяж — переменные `--text-*`, шрифт — `--font-sans` |
| Ритм | `--container-max`, `--gutter`, `--section-py`, `--grid-gap` |
| Утилиты | `.glass-*`, `.aurora-grid`, `.text-gradient` удаляются; вместо них `.surface`, `.card-light`, `.card-cocoa`, `.section-cocoa`, `.prose-landing` |

### D2. Палитра
Значения сняты с референса или подобраны как производные от них; в скобках — измеренный прообраз.
Тёмные значения `oklch` и градиентный фон body удаляются полностью.

| Токен | Значение | Где использовать |
| --- | --- | --- |
| `--frame` | `#E5E7F4` | лавандовая подложка вокруг «листа», фоновые полосы и hero-подложка |
| `--paper` | `#FFFFFF` | body, карточки на светлом, инпуты на какао |
| `--paper-soft` | `#FAF7F3` | тёплый off-white: чередующиеся секции, вложенные панели |
| `--paper-warm` | `#F2E7DC` | плейсхолдеры медиа, «песочные» плашки, hover карточек |
| `--line` | `#EEE9E4` | граница 1px карточек и разделителей (прообраз #F3F3F3, теплее) |
| `--line-strong` | `#DED5CC` | границы инпутов, активные разделители |
| `--ink` | `#171210` | основной текст и заголовки |
| `--ink-muted` | `#6E625B` | лиды, описания, вторичный текст |
| `--cocoa-950` | `#2A0A0C` | hover primary, максимально тёмный текст на светлом |
| `--cocoa-900` | `#381410` | какао-секции, подвал (измерено) |
| `--cocoa-800` | `#4A1D16` | вложенные панели на какао, hover какао-карточек |
| `--primary` | `#3D0005` | primary-пилюли: Sign Up, Generate, CTA (измерено) |
| `--primary-hover` | `#44020F` | hover/active primary (измерено) |
| `--primary-foreground` | `#FFFFFF` | текст на primary |
| `--terracotta` | `#D5863E` | декор: пейзаж, иконки, маркеры выделения (измерено) |
| `--terracotta-ink` | `#8C4A1B` | акцентный текст и ссылки, focus-ring на светлом |
| `--sand` | `#E3B38D` | пейзаж, подписи и focus-ring на какао (измерено) |
| `--sticker-red` | `#D9534A` | кружок «светофора» |
| `--sticker-yellow` | `#F2C14E` | кружок «светофора», маркер выделения |
| `--sticker-green` | `#4FA36A` | кружок «светофора» |
| `--sticker-orange` | `#E98A3C` | кружок «светофора» |
| `--success` | `#2F7D4F` | бейдж «Работает», успешная отправка |
| `--warning` | `#8A5A16` | предупреждения текстом |
| `--destructive` | `#B3362C` | ошибки полей, 5xx |
| `--ring` | `#8C4A1B` | focus-visible на светлом |
| `--ring-on-cocoa` | `#E3B38D` | focus-visible на какао |

Семантический маппинг (значения `@theme inline`): `--background` → `--paper`; `--foreground` → `--ink`;
`--card` → `--paper`; `--popover` → `--paper`; `--primary` → `#3D0005`; `--secondary` → `--paper-soft`;
`--muted` → `--paper-warm`; `--muted-foreground` → `--ink-muted`; `--accent` → `--terracotta-ink`;
`--border` → `--line`; `--input` → `--line-strong`; `--ring` → `#8C4A1B`; `--radius` → `1rem`.
Токены `--glass-highlight` и `--glass-base` удаляются.

Контраст (WCAG 2.1, посчитан по sRGB; требование AA ≥ 4.5:1 для текста):

| Пара | Отношение | Вывод |
| --- | --- | --- |
| `--ink` на `--paper` | 18.58:1 | AAA |
| `--ink-muted` на `--paper` | 5.90:1 | AA |
| `--ink-muted` на `--paper-soft` | 5.52:1 | AA |
| `--ink-muted` на `--frame` | 4.79:1 | AA (минимум, не темнее) |
| белый на `--cocoa-900` | 16.46:1 | AAA |
| белый на `--primary` | 17.49:1 | AAA |
| `--sand` на `--cocoa-900` | 8.70:1 | AAA, вторичный текст на какао |
| `--terracotta-ink` на `--paper` | 6.75:1 | AA, ссылки |
| `--terracotta` на `--paper` | 2.87:1 | только декор, текстом не используется |
| белый на `--success` | 5.04:1 | AA |
| белый на `--destructive` | 6.03:1 | AA |
| `--warning` на `--paper` | 5.91:1 | AA |

Серый текст референса (≈10–11px, бледный) не воспроизводится: минимальный кегль 16px, вторичный
текст — `--ink-muted` с запасом AA, на какао — `--sand` или белый.

### D3. Типографика и шрифты
Шрифт — **Onest Variable** (SIL OFL 1.1): нейтральный гротеск с закрытыми апертурами и крупным
x-height, близкий к Inter/Geist из референса, с полноценной кириллицей и вариативной осью веса.
Один шрифт на заголовки и текст (дуэт не нужен: в референсе одна гарнитура), моно — системный.

| Вариант | Почему не выбран |
| --- | --- |
| Manrope | геометричнее и круглее референса, шире в кириллице заголовков |
| Golos Text | «русский» рисунок и широкая строка, дальше от нейтрального гротеска референса |
| Inter | нет вариативной кириллицы в одном файле без внешнего хостинга; лицензия ок, но метрики не ближе Onest |

Файлы: `public/fonts/onest-cyrillic.woff2`, `public/fonts/onest-latin.woff2` (два сабсета variable
wght 400–700, `unicode-range`), `public/fonts/OFL.txt`. `@font-face` — в `global.css`,
`font-display: swap`. В `<head>` (`BaseLayout.astro`) — один preload на сабсет текущей локали:
`<link rel="preload" href="/fonts/onest-cyrillic.woff2" as="font" type="font/woff2" crossorigin>`
(для `en` — latin). Второй сабсет грузится по `unicode-range` без preload.

CLS от подмены шрифта гасится fallback-`@font-face` с `size-adjust`/`ascent-override`/
`descent-override` поверх `local('Arial')`; конкретные проценты подбираются замером (LayoutShift
в PerformanceObserver + сверка высоты строки), стартовое значение 100%, приёмка — CLS ≤ 0.05
(цель 0) на троттлинге Slow 4G.

| Роль | Размер | Прочее |
| --- | --- | --- |
| H1/display | `clamp(2.25rem, 1.35rem + 3.8vw, 4.5rem)` = 36→72px | weight 600, `line-height: 1.05`, `letter-spacing: -0.03em`, `text-wrap: balance`, ≤ 2 строки на 1440 |
| H2 | `clamp(1.75rem, 1.25rem + 2.2vw, 3rem)` = 28→48px | weight 600, `-0.02em`, `1.08` |
| H3 | `clamp(1.125rem, 1rem + 0.6vw, 1.375rem)` = 18→22px | weight 600 |
| Lead | `clamp(1.0625rem, 1rem + 0.35vw, 1.25rem)` = 17→20px | `1.55`, ≤ 60ch, `--ink-muted` |
| Body | `1rem` (16px, минимум) | `1.6` |
| Small | `0.875rem` (14px, минимум) | `1.5`, только служебное |
| Цифры счётчиков | как body | `font-variant-numeric: tabular-nums` |

### D4. Радиусы, тени, ритм, сетка

| Токен | Значение | Применение |
| --- | --- | --- |
| `--radius-sm` | 12px | инпуты, чипсы, малые карточки |
| `--radius-md` | 16px | карточки, prompt card, какао-секции (как в референсе) |
| `--radius-lg` | 20px | крупные карточки, какао-CTA |
| `--radius-xl` | 28px | модалки, баннеры |
| `--radius-pill` | 999px | кнопки, бейджи, переключатель языка |
| `--shadow-1` | `0 1px 2px rgba(56,20,16,.06)` | карточки на светлом |
| `--shadow-2` | `0 8px 24px -12px rgba(56,20,16,.18)` | hover, всплывающие панели |
| `--shadow-3` | `0 24px 60px -32px rgba(56,20,16,.25)` | модалки, prompt card |
| `--shadow-cocoa` | `0 20px 60px -40px rgba(0,0,0,.55)` | белые карточки на какао |
| `--container-max` | 1200px (`75rem`) | общий контейнер, 12 колонок |
| `--gutter` | `clamp(1rem, 4vw, 2rem)` | боковые отступы |
| `--grid-gap` | 24px (`1.5rem`) | сетки карточек |
| `--section-py` | `clamp(3.5rem, 7vw, 7rem)` | вертикальный ритм секций |
| переходы | 160ms (состояния) / 240ms (тени, трансформ) | `ease-out` |

Тени почти не видны на референсе, поэтому база — граница 1px `--line` + `--shadow-1`; тени 2–3
уровня только для приподнятых элементов. Тёплый оттенок тени обязателен (не чистый чёрный).

### D5. Сопоставление «референс → секции AiCraft»

| Блок референса | Блок/файл AiCraft | Что меняется | Данные |
| --- | --- | --- | --- |
| Header: логотип, навигация по центру, Log In, пилюля Sign Up | `src/components/blocks/Header.astro`, навигация из `BaseLayout.astro` | светлая sticky-шапка с blur, логотип-«искра», навигация по центру, «Войти» текстом (существующий `PANEL_URL`, без нового маршрута), primary-пилюля CTA, бургер < 768px | `nav` (из шаблона), `uiText.nav`, `content.ctaText`/`uiText.cta`, `PANEL_URL` |
| Hero: H1 по центру, лид, doodle-стикеры, пейзаж с растворением в белый | `src/components/blocks/Hero.astro` | центрированная колонка вместо сплита с обложкой; H1 без градиента; пейзаж-SVG снизу; 3–5 doodle-элементов | `content.h1`, `content.lead`, `content.cover` (только если нет шагов), подписи `uiText` |
| Prompt card: поле, 3 чипса, пилюля Generate | новый `src/components/blocks/PromptCard.astro` внутри Hero | белая карточка 16px поверх пейзажа, отражение гор (CSS), поле «Опишите ваш бизнес…», три чипса-селекта, primary-пилюля «Собрать ассистента» | чипсы: каналы и ниши из CMS (`channels`, `niches` шаблона), третий — `uiText.prompt.goal`; поле — свободный ввод |
| «Trusted by 10,000+»: сетка 4×2 | `src/components/blocks/ChannelCards.astro` (`#channels`) | сетка 4×2 ≥1024 / 2×4 ниже / 1 колонка <640; белые карточки с `--line`; **никаких чужих логотипов и цифры 10 000+** — на карточках каналы платформы с нашими иконками; при < 8 элементов сетка `auto-fit` | `channels` из CMS, заголовок `uiText.sections.channels`, бейджи `uiText.channelLive/Soon` |
| Какао-секция «Built for Every Idea»: H2 + текст + белая пилюля + 4 белые карточки с пиктограммами | `src/components/blocks/NicheCards.astro` (`#niches`) | секция на `--cocoa-900`, radius 20, левый H2, правый мелкий текст и белая пилюля; карточки белые с чёрными пиктограммами; 4 в ряд ≥1024, 2×2 ≥640, 1 <640 | `niches` из CMS, `content.ctaText`, пиктограммы — `ui/Figure.astro` |
| Шаги: фото-карточка с «стеклянным» оверлеем и инпутами, справа таймлайн 3 шагов | `src/components/blocks/Steps.astro` (`#steps`) | фото `content.cover` (CMS) с детерминированным fallback, оверлей с подписью; таймлайн — точки + вертикальная линия, номера из данных | `content.steps` (текст шагов), `content.cover`; подписи `uiText.steps` |
| Карусель Features: 3 карточки (photo / cocoa / light), стрелки-круги | `src/components/blocks/FeaturesGrid.astro` (на `LandingEntry`: `scenarios` и `benefits`) | горизонтальный scroll-snap вместо сетки; prev/next с aria; типы карточек чередуются по индексу; фото — из CMS, иначе fallback; на хабе секция не рендерится, если нет данных | `content.benefits`, `scenarios`; медиа — поле записи |
| Какао-секция Templates с белыми рамками и стрелками | `src/components/blocks/DemoSection.astro` (`#demo`) | какао-фон, белая рамка вокруг холста конструктора, стрелки декоративно не нужны; React Flow темизируется под светлую рамку | `uiText.sections.demo`, остров без вызовов API |
| FAQ-аккордеон | `src/components/blocks/Faq.astro` (`#section-faq`) | светлый список на `<details>`, одна колонка, линия `--line`, плюс-индикатор; клавиатура и 44px строка | `content.faq` |
| CTA-полоса | `src/components/blocks/CtaStrip.astro` (`#cta`) | какао-баннер radius 20, белая пилюля, без aurora | `content.ctaText`, `uiText.lead.*` |
| Форма заявки | `src/components/blocks/LeadSection.astro` (`#lead`) | светлая карточка с тёплой тенью, поля на `--paper-soft`, focus-ring `--ring` | `uiText.lead.*`, остров `LeadForm` |
| Подвал | `src/components/blocks/Footer.astro` | какао-подвал `#381410`, белый текст, колонки на `--sand` для вторичного | `nav`, `uiText.footer.*` |
| Блог и крошки | `src/components/blocks/PostList.astro`, `PostToc.astro`, `RelatedLinks.astro`, `Breadcrumbs.astro`, `Prose.astro`, шаблоны `BlogFeed.astro`, `BlogPost.astro` | светлая типографика `prose-landing`, карточки постов с `--line`, обложки с `aspect-ratio` | `posts`, `categories`, `content.faq`, `crumbs` |
| Ошибки 404/503 | `src/components/ErrorPage.astro` | светлый центр, какао-пилюля, `theme-color` обновлён; JSON-LD/robots не меняются | код и тексты из страниц `404.astro`/`503.astro` |
| Модалки и формы | `src/components/islands/Modal.tsx`, `Field.tsx`, `LeadForm.tsx`, `LeadPopup.tsx`, `RegisterCta.tsx` | светлые поверхности, поля 44px, focus-ring, ошибки на `--destructive`, кнопки-пилюли | пропсы островов без изменения контракта |
| Демо-холст | `src/components/islands/DemoCanvas*.tsx`, `DemoSkeleton.tsx` | убрать тёмные fallback-цвета в `var(--…)`, светлая сетка, `--paper` рамка, высота 440px сохраняется | локальное состояние, без API |

Порядок секций хаба (`LandingHub.astro`) приводится к референсу: Hero (+PromptCard) → ChannelCards
`#channels` → NicheCards `#niches` (какао) → DemoSection `#demo` (какао) → Prose → Steps `#steps` →
Faq `#section-faq` → CtaStrip `#cta` → LeadSection `#lead`. Секция без данных не рендерится (правило
существующих шаблонов), id и их наличие на страницах сохраняются.

### D6. Hero и Prompt card
Структура hero: центрированная колонка (H1, лид ≤ 2 строки, две кнопки), под ней prompt card,
по краям — doodle-стикеры, под всем — пейзаж-SVG, растворяющийся в `--paper`. Обложка `content.cover`
в hero больше не выводится справа (в референсе её нет) и переносится в фото-карточку шагов; если
шагов у страницы нет — обложка остаётся в hero как единственная иллюстрация, чтобы медиа CMS не
терялось.

Поведение prompt card:
- Поле «Опишите ваш бизнес…» (`uiText.prompt.placeholder`), многострочное, автоувеличение высоты.
- Три чипса-нативных `<select>` в пилюльной обёртке: канал (значения из `channels` CMS), ниша
  (значения из `niches` CMS), «Что нужно» (`uiText.prompt.goal`, 3 варианта служебных подписей).
- Кнопка `primary` «Собрать ассистента» (`uiText.prompt.submit`), 44px, пилюля.
- Submit без новых эндпоинтов: описание и выбранные чипсы складываются в `sessionStorage`
  (ключ `aicraft:prompt`) и публикуется `CustomEvent('aicraft:prompt')`; остров `LeadPopup`
  монтируется в hero (`client:visible`, `source="prompt"`) с аддитивными пропсами
  `openOnEvent="aicraft:prompt"` и скрытым собственным триггером, открывает существующую форму
  заявки с предзаполненным `message`. Штатная кнопка на месте: `PromptCard` — единственный триггер.
  Если слушателя нет (остров не загрузился), выполняется переход к `#lead` и предзаполнение
  `LeadForm` из того же `sessionStorage`.
- Форма заявки уже передаёт `message` и `payload` (`src/lib/server/proxy.ts`, `pickLead`), а
  `LeadInput` (`src/lib/api/types.ts`) содержит `message?: string | null` — новых полей и ручек не нужно.
- Реализация — Astro + микро-скрипт `src/lib/client/prompt.ts` (≤ 1.5 КБ gzip), без нового React-острова;
  чипсы без JS (нативный `select`), клавиатура и скринридер работают из коробки.

### D7. Doodle-система
Оригинальные SVG в `src/components/ui/`, единый стиль: чёрные (`currentColor`) силуэты и штрихи
толщиной 2px, скругления, без градиентов и текстур; пейзаж — исключение (слои с тёплыми заливками).

| Компонент | Назначение |
| --- | --- |
| `Sticker.astro` | обёртка: позиция, поворот (−8…8°), размер, z-index, «парение» |
| `SelectionFrame.astro` | рамка выделения с 4 угловыми ручками и маркерами highlight |
| `TrafficPill.astro` | цветная пилюля-«светофор» с 4 кружками и тегом |
| `HandwrittenTag.astro` | рукописная подпись в рамке (шрифт-скоропись не нужен: SVG-путь или `font-style: italic` крупным кеглем) |
| `Figure.astro` | пиктограммы-человечки: указание, падение/прыжок, идея, витрина; одинаковая толщина |
| `SparkLogo.astro` | логотип-«искра»/астериск (оригинальный, не копия референса) |
| `Landscape.astro` | пейзаж: слои холмов, зёрна, листья; один inline-SVG |

Пиктограммы — контурные fill-пути, визуальная толщина линии ≈2px.

Правила: все декоративные SVG — `aria-hidden="true"` и `focusable="false"`, без `<title>`; текст
внутри стикеров — только служебный и на `--ink` (на цветной заливке), не участвует в SEO и не
влияет на LCP; суммарный вес декора hero — **≤ 40 КБ** исходного SVG (≤ 12 КБ gzip), пейзаж —
один файл/инлайн-слои без растровых картинок; «парение» — CSS `transform` с разными задержками,
отключается при `prefers-reduced-motion` и на `< 768px` (кроме одного стикера). Стикеры не
перекрывают H1, кнопки и prompt card (проверка на 1440/1024/768/390).

### D8. Что делается лучше референса
1. Настоящий variable-шрифт Onest и fluid-шкала весов одной гарнитуры (в референсе один гротеск;
   «шрифтовой дуэт» заменяется вариативной осью веса, моно — системный); ни одного кегля меньше
   14px, body 16px.
2. Контраст AA ≥ 4.5:1 у всего текста, включая вторичный; серый референса не воспроизводится.
3. Полные состояния hover/active/focus-visible на светлом и на какао (два ring-токена).
4. Мобильное меню: бургер + drawer с focus-trap, Esc, возвратом фокуса, цели ≥ 44px вместо
   горизонтального ряда пилюль.
5. Карусели на CSS scroll-snap: клавиатура, `aria-roledescription="carousel"`, prev/next
   с `aria-label` и `disabled` на краях, свайп, без библиотек.
6. Фото: `aspect-ratio` + детерминированный SVG/градиентный fallback, skeleton только для островов —
   CLS не растёт.
7. Тонкий параллакс пейзажа (≤ 12px по Y) через уже подключённый GSAP ScrollTrigger, только ≥1024px
   и без reduce; никаких новых зависимостей.
8. Тёплые токены теней и границ вместо неоновых свечений; три уровня тени.
9. Сетка 12 колонок, контейнер 1200px, единый вертикальный ритм секций.
10. Микро-анимации reveal остаются на `data-reveal` (API не меняется), добавляется «парение» стикеров.
11. Favicon: исправлен 404 (`public/favicon.svg`), добавлен `apple-touch-icon`, `theme-color` и
    акцент OG приведены к новой палитре.
12. Новый оригинальный знак-«искра» (астериск) и согласованный с ним favicon/manifest-иконки.
13. Таймлайн шагов и аккордеон FAQ анимируются на CSS (grid-rows/rotate), без JS и без layout shift.
14. Типографические детали: `text-wrap: balance/pretty`, `tabular-nums` для счётчиков, переносы
    без «висячих» предлогов в лидах.
15. Прозрачный «лист» референса: лавандовая `--frame` видна по краям контента на ≥1280px, на мобильном
    уходит — визуальный приём сохраняется без потери места.

### D9. Движение и производительность
- Новых зависимостей нет: GSAP/Lenis остаются динамическими чанками (`src/lib/client/motion.ts`),
  reveal — по `[data-reveal]`, счётчики — по `[data-count]`; `prefers-reduced-motion` учитывается
  в `motion.ts` и `@media` в `global.css`. Скрывающий класс `motion-ok` ставится только после
  успешной загрузки gsap; при ошибке импорта скрытия нет, а страховка (таймер/скролл) и
  `ScrollTrigger.refresh()` после `load`, `fonts.ready` и изменения высоты не дают контенту остаться скрытым.
- Параллакс пейзажа — `transform: translate3d` в ScrollTrigger, ≤ 12px, отключается на <1024px и при reduce.
- LCP — текст H1 и пейзаж-SVG; обложка шагов ниже сгиба: `loading="lazy"`, `decoding="async"`,
  `width`/`height` из CMS-контракта (1200×630) и `aspect-ratio`.
- Шрифт: preload одного сабсета, `swap`, fallback-метрики; критический CSS — обычный Astro-бандл
  без блокирующих сторонних запросов.
- Мобильные отключения: параллакс, «парение», Lenis-эффекты; backdrop-blur только в шапке и модалках.
- DemoSkeleton сохраняет `min-h-[440px]`, чтобы остров не двигал контент.

### D10. Адаптив
Брейкпоинты Tailwind v4: sm 40rem, md 48rem, lg 64rem, xl 80rem. Целевые макеты: 1440×900, 1024×768,
768×1024, 390×844. Горизонтального переполнения на 390px нет (проверка `document.scrollWidth`).

| Секция | 1440 | 1024 | 768 | 390 |
| --- | --- | --- | --- | --- |
| Header | полная навигация, CTA-пилюля | полная | бургер + drawer, CTA остаётся | бургер + drawer, CTA иконкой/пилюлей |
| Hero | H1 ≤ 2 строки, 3–5 стикеров | 3 стикера | 1 стикер | стикеры скрыты, H1 36–40px |
| Prompt card | поле + 3 чипса в ряд | 3 чипса | чипсы 3 в ряд, уже | чипсы 1 в колонку, кнопка на всю ширину |
| Channels | 4×2 | 2×4 | 2×4 | 1 колонка |
| Niches (какао) | 4 в ряд | 4 | 2×2 | 1 колонка |
| Steps | фото слева, таймлайн справа | фото сверху | фото сверху | таймлайн, фото `aspect-ratio` 4:3 |
| Features | 3 карточки + обрезок 4-й | 3 | 2 + обрезок | 1.15 карточки, свайп |
| Demo | холст 3:2 | 3:2 | static-версия | static-версия, 440px |
| FAQ | 1 колонка | 1 | 1 | 1, строка ≥ 44px |
| CTA | какао-баннер | баннер | баннер | баннер, паддинги 24px |
| Footer | 3 колонки | 3 | 2 | 1 |

На ≤ 47.99rem doodle-декор hero скрыт, остаётся H1/лид/prompt card; над H1 видна только «искра».

### D11. Медиа из CMS и fallback
Фотографии и скриншоты — только из CMS (`media-assets`): обложка записи, обложки карточек, фото
шагов. Декоративные SVG (пейзаж, стикеры, пиктограммы, логотип) — часть вёрстки и живут в репозитории.
При отсутствии медиа компонент показывает детерминированный fallback: `--paper-warm` градиент +
`Figure`-пиктограмма, `aspect-ratio` сохранён, `alt` — из CMS или пустой декоративный. Пустой
рамки или битой картинки быть не может. Ассеты референса (иллюстрации автора, фото, логотипы
Attentive/Clearbit/freshworks/Pipedrive/Asana/Atlassian/databricks/monday) не копируются; при
нехватке своей графики допускается библиотека media-assets MCP — только с проверенной лицензией
и фиксацией источника в коммите.

### D12. Приёмка и визуальная регрессия
Гейты этапа: `pnpm typecheck`, `pnpm test`, `pnpm build && pnpm check:islands` (≤ 15 КБ gzip на чанк),
`pnpm test:e2e` (12 сценариев), `pnpm lhci` — performance ≥ 0.85, seo ≥ 0.95, **a11y ≥ 0.95**,
**CLS ≤ 0.05** (пороги не снижаются), axe-проверка контраста на светлом и на какао, ручная
side-by-side сверка с референсом по чек-листу из `tasks.md`.

Скриншоты: отдельный `playwright.visual.config.ts` (testDir `tests/visual`, project `chromium`,
матрица вьюпортов 1440×900, 1024×768, 768×1024, 390×844), страницы `/assistant`,
`/assistant/telegram`, `/blog/guides/kak-zapustit-bota-v-telegram`; `toHaveScreenshot` с
`maxDiffPixelRatio: 0.02`, анимации отключены (`animations: 'disabled'`, `prefers-reduced-motion`),
ожидание `document.fonts.ready`, маска для `[data-count]`; baseline коммитятся в
`tests/visual/__screenshots__/`. Визуальные тесты не входят в `pnpm test:e2e` и его ~6 c.

## Risks / Trade-offs
- **Бюджет JS**: drawer, prompt-glue и carousel-клавиатура добавляют код. Митигация: карусели без JS,
  prompt — Astro + скрипт ≤ 1.5 КБ, drawer — CSS + один микро-скрипт; при выходе за 15 КБ чанк
  переписывается на CSS-only, а не бюджет повышается.
- **Lighthouse performance**: шрифты и декоративный SVG давят на LCP. Митигация: preload одного
  сабсета, SVG вместо растра, параллакс только transform, никаких сторонних скриптов; при регрессе
  ниже 0.85 пейзаж упрощается до CSS-градиентов.
- **CLS**: подмена шрифта и фото шагов. Митигация: fallback-метрики, `aspect-ratio`, контейнеры
  фиксированной высоты; приёмка CLS ≤ 0.05.
- **a11y 0.95**: контраст на какао и в состояниях. Митигация: два ring-токена, текстовые пары
  из таблицы контраста, axe в приёмке.
- **CI 10 минут**: визуальная регрессия добавляет время. Митигация: отдельный конфиг и проект,
  baseline в git, запуск отдельным job'ом с кешем; 12 e2e-сценариев не трогаются.
- **Сломанные e2e-селекторы**: переверстка шапки и мобильного меню. Митигация: тексты ссылок,
  href, `data-cta` и `id` сохраняются; тесты править только под структурные изменения.
- **Потеря CMS-медиа**: обложка уходит из hero в шаги. Митигация: при отсутствии шагов обложка
  остаётся в hero.
- **Лицензии**: шрифт и иллюстрации. Митигация: OFL-файл рядом, оригинальные SVG, сторонние
  библиотеки — только с проверенной лицензией.

## Migration Plan
- Слой 1: токены, шрифты, favicon (`global.css`, `public/fonts`, `BaseLayout.astro`).
- Слой 2: UI-примитивы `src/components/ui/*` (Button/PillButton, Chip, Card, Section, Sticker,
  SelectionFrame, TrafficPill, HandwrittenTag, Figure, Carousel, IconButton, Badge).
- Слой 3: шапка/подвал/мобильный drawer (`Header.astro`, `Footer.astro`, `BaseLayout.astro`).
- Слой 4: hero, prompt card, пейзаж, стикеры (`Hero.astro`, `PromptCard.astro`, `ui/*`).
- Слой 5: секции хаба в порядке референса (`LandingHub.astro` и блоки).
- Слой 6: `LandingEntry`, `BlogFeed`, `BlogPost`, `Prose/Breadcrumbs/PostToc/RelatedLinks`.
- Слой 7: острова, `ErrorPage`, демо-холст.
- Слой 8: motion (parallax, «парение», mobile-отключения, reduced-motion).
- Слой 9: визуальная регрессия, axe, Lighthouse, `ARCHITECTURE.md`.
- Слой 10: выкат в staging маркерами, затем прод по `ARCHITECTURE.md`.
Каждый слой — отдельный PR/коммит с зелёными проверками; откат — revert коммита слоя, без
feature-flag: тёмная тема восстанавливается возвратом `global.css` и блоков.

## Open Questions
- Принимает и сохраняет ли платформа поле `message` заявки для источника prompt card: прокси
  передаёт `message` (`src/lib/server/proxy.ts`), тип `LeadInput` его содержит, но фактическое
  сохранение на стороне CMS не проверено. Если не сохраняет — описание переносится в `payload.prompt`.
- Есть ли в CMS медиа-поле для фото-карточки шагов и для фото-карточек Features: сейчас доступна
  только `content.cover`. До появления поля используется `content.cover` и fallback.
- Нужны ли отдельные подписи prompt card в EN (`uiText`): перевод служебных строк добавляется в
  `src/lib/slots.ts`; кто утверждает формулировки.
- Согласован ли ребрендинг знака (искра/астериск) с владельцем бренда — словоформа «AiCraft/Assist»
  не меняется, меняется только знак и favicon.
- Допустимо ли использовать media-assets MCP для декора при наличии лицензии, или весь декор
  рисуется внутри репозитория (по умолчанию — внутри).
- Где хранить baseline скриншотов (git LFS или обычные PNG) и кто обновляет их при намеренных
  визуальных правках — по умолчанию обычные PNG в `tests/visual/__screenshots__/`.
- Кто утверждает финальную side-by-side сверку с референсом и допускает отличия (например,
  отсутствие чужих логотипов и цифры 10 000+ — отличие обязательное).
