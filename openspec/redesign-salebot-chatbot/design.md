# Design

## Context

Лендинг AiCraft — Astro 6 SSR (`output: server`, `@astrojs/node` за `server.mjs`), React 19 острова,
Tailwind v4 CSS-first. Единственный источник токенов — `src/styles/global.css` (`:root` + `@theme inline`),
`tailwind.config.*` нет. Секции — `src/components/blocks/*.astro`, каркас страниц —
`src/components/templates/{LandingHub,LandingEntry,BlogFeed,BlogPost}.astro`, шапка и подвал —
`src/layouts/BaseLayout.astro`. Контент и SEO приходят только из API платформы (`src/lib/slots.ts`,
`src/components/templates/data.ts`), локально — мок `tests/e2e/mock-api.mjs`. Шрифт Onest Variable
самохостится (`public/fonts/onest-{cyrillic,latin}.woff2`, `font-display: swap`, метрический fallback).

Текущий визуал — светлая какао-тема из `openspec/redesign-light-cocoa-weblyai/` (статус: **заменяется**
этим change): `--primary #3D0005`, `--cocoa-900 #381410`, `--terracotta #D5863E`, `--frame #E5E7F4`,
doodle-слой `src/components/ui/doodle/*` и `src/assets/doodle/*`. Проблемы — `assets/current/problems.md`
(20 пунктов) и кадры `main-section-*.png` (13 кадров в `assets/current/`). `openspec/tz-mnogostranichnyi-seo-lending-
assistent-na-astro-kontent-i-58/` не затрагивается: SEO-контракт остаётся в силе.

Ориентир — `https://salebot.pro/chat_bot`, снят Playwright/Chromium 2026-12-11: 1440×900, высота
страницы 10681 px; мобильный 390×844, высота 13475 px. Значения — из computed styles, см.
`assets/reference/tokens.json` и `assets/reference/structure.md`. Из ориентира берём только
дизайн-язык: сетку, пропорции, палитру, радиусы, типографический ритм и приёмы. Тексты, логотип,
скриншоты продукта и цифры Salebot не копируются; продуктовые мокапы рисуем свои (HTML/CSS/SVG).

## Снимок ориентира: что на кадре и что берём

| Кадр (`assets/reference/`) | Что на нём | Что берём |
| --- | --- | --- |
| [`01-desktop-hero.png`](assets/reference/01-desktop-hero.png) | пустое световое поле, H1 40/600 с синим градиентом на части слов, лид 18/500, одна синяя CTA 239×56, радиальный блик, AI-ввод 660×56 внизу | поле hero, акцентные слова, AI-ввод; пустоту — нет |
| [`10-section-capabilities.png`](assets/reference/10-section-capabilities.png) | белая панель radius 60 на #F1F5F9, кикер, H2 32/500, 7 плиток (2 крупные + 3 + 2), 2 цветные (#1A53C6, #0E172C), внутри — скриншоты продукта | bento-приём, радиус 60, чередование цветных плиток; скриншоты — свои |
| [`10-section-features.png`](assets/reference/10-section-features.png) | список-табы слева (активный пункт — белая карточка), крупный мокап справа | паттерн табов зарезервирован: данных нет, не строим |
| [`10-section-why.png`](assets/reference/10-section-why.png) | акцентная синяя карточка с сеткой иконок + 4 белые 2×2 с иконкой в светлом квадрате | приём для `FeaturesGrid` на страницах ассистентов |
| [`10-section-audience.png`](assets/reference/10-section-audience.png) | белая панель radius 60, H2 с серой второй строкой, синяя CTA, вертикальная лента чипов 10s с затуханием | панель, кикер, лента (декоративная) |
| [`10-section-steps.png`](assets/reference/10-section-steps.png) | 4 белые карточки 315px, бейдж «#1…#4», тень 0 10 30 /6% | нумерованные карточки, бейдж |
| [`10-section-stories.png`](assets/reference/10-section-stories.png) | тёмная панель #0E172C radius 24, жёлтый кикер, карточки #1D283D | приём тёмной панели; контента нет — не строим |
| [`10-section-clients.png`](assets/reference/10-section-clients.png) | карусель отзывов 424px, аватары 60×60, рейтинг | данных нет — не строим |
| [`10-section-pricing.png`](assets/reference/10-section-pricing.png) | 3 тарифа 424px, тёмная карточка #020617, тумблер, 6 аддонов 206px | данных нет — не строим |
| [`10-section-demo.png`](assets/reference/10-section-demo.png) | тёмная панель #010412 radius 60, padding 120, жёлтый кикер, белая кнопка, иллюстрация | финальный CTA |
| [`10-section-faq.png`](assets/reference/10-section-faq.png) | 12 белых аккордеонов на всю ширину 1296, вопрос 20/400, «+», radius 20 | полноширинный аккордеон |
| [`10-section-footer.png`](assets/reference/10-section-footer.png) | светлый подвал: 4 колонки (соцсети, продукт, право, бейджи), разделитель, юр-строка | колонки и юр-строка; бейджи магазинов — нет |
| [`10-section-header.png`](assets/reference/10-section-header.png), [`14-header-sticky.png`](assets/reference/14-header-sticky.png) | 80px, прозрачная поверх hero, меню по центру, «Войти» + «Регистрация»; при скролле белая с тенью 0 12px 32px −13.76px | высота, состав, смена состояния |
| [`20-header-menu-open.png`](assets/reference/20-header-menu-open.png) | дропдаун «Полезное»: панель radius 24, пункты 16/400 | дропдаун-панель (если появится пункт с подменю) |
| [`21-modal.png`](assets/reference/21-modal.png) | модалка 1000×700, radius 16, shadow 0 35px 60px −15px, overlay 70% | геометрия и тень модалки |
| [`22-mobile-menu-open.png`](assets/reference/22-mobile-menu-open.png) | полноэкранное белое меню: логотип, X, крупные пункты, две кнопки на всю ширину | мобильное меню |
| [`11-desktop-btn-hover.png`](assets/reference/11-desktop-btn-hover.png), [`12-desktop-nav-hover.png`](assets/reference/12-desktop-nav-hover.png) | hover не меняет computed-фон и цвет | анти-паттерн: у нас hover меняет цвет |
| [`13-ai-chat-widget.png`](assets/reference/13-ai-chat-widget.png) | AI-ввод: pill, скрепка, микрофон, синяя круглая отправка | форма и состав AI-ввода |

## Сравнение с текущим (`assets/current/problems.md`)

| Проблема | Следствие | Решение в этом change |
| --- | --- | --- |
| 1–3. Hero: случайные стикеры, оранжевый пейзаж, «недорисованная» prompt card | первый экран не объясняет продукт | свой продуктовый мокап (D6), doodle и пейзаж удалены, prompt card → AI-ввод |
| 4. Пустая шапка: меню 14px серым, сотни пикселей пустоты | нет ощущения продукта | 80px, меню по центру 16/500, «Войти» + CTA, прозрачная → белая (D5) |
| 5. Карточки каналов — буквенные аватары на почти невидимой границе | секция пустая | bento из 3 плиток с мокапами каналов (D7) |
| 6. Ниши: одна карточка по центру какао-панели, 200px пустоты | дисбаланс | белая панель radius 60, сетка `auto-fit`, декоративная лента (D7) |
| 7. Проза — мёртвая полоса 350px | пустота | типографская колонка ≤ 68ch без секционной обёртки (D7) |
| 8. Steps без обложки читается как баг | недоверие | 4 нумерованные карточки; `cover` — широкий кадр 16:9 над ними (D7) |
| 9–10. Демо: служебный хром React Flow, на мобиле кнопки поверх нод | выглядит как отладка | светлая панель, сценарный плеер с подписями, статичная схема без наложений (D7) |
| 11. FAQ в узкой колонке 730px | воздух справа | на всю ширину 1296, белые карточки (D5) |
| 12–16. Дубли подсказок, три формы, повтор CTA, перегруженный подвал, «белый лист» модалки | шум | единая система форм и модалки (D5, D8) |
| 17. Монотонный ритм секций | страница читается как лента | чередование page/panel/night, разные паддинги 80/100/120 (D4, D7) |
| 18. Ошибки на лавандовой подложке без шапки | чужой бренд | общая система: #F1F5F9, знак, белая карточка (D8) |
| 19. Нет иерархии по весу, мелкие подписи 14px uppercase | пёстро | шкала D3, кикеры 14/600, body 16, подписи полей 14/500 без uppercase |
| 20. Блог: пустая колонка, «голый» текст | слабая читаемость | карточки radius 20, обложка 16:9, колонка 68ch (D8) |

## Goals / Non-Goals

**Goals:** перенести дизайн-язык ориентира (палитра, панели, сетка, типографика, состояния) и
исполнить его точнее: контраст AA, видимые hover/active/focus, фокус-кольца, цели ≥ 44px,
адаптив 390/768/1024/1440 без горизонтального скролла. Сохранить все инварианты: `id` секций,
`data-cta`, `data-reveal`, JSON-LD, hreflang, ровно один h1, бюджеты островов 15 КБ gzip,
17 e2e-сценариев, пороги Lighthouse. Довести a11y до 1.0 и CLS ≤ 0.02.

**Non-Goals:** новые маршруты и секции без данных; новые поля CMS и эндпоинты; тёмная тема;
копирование текстов, логотипа и скриншотов Salebot; правка контентных текстов (только служебные
подписи `uiText`); новые npm-зависимости; смена аналитики и конверсионных путей.

## D1. Токены: один источник, прежние имена

Все значения — в `:root` и `@theme inline` файла `src/styles/global.css`. Семантические имена
(`--background`, `--foreground`, `--card`, `--muted-foreground`, `--primary`, `--border`, `--input`,
`--ring`, `--radius`) сохраняются, чтобы острова и блоки не переписывать из-за переименований;
меняются значения, добавляются брендовые шкалы. Компоненты используют только `var(--…)` и утилиты
Tailwind, hex в компонентах запрещён (кроме inline-SVG-мокапов). `tailwind.config.*` не заводится.

| Группа | Правило |
| --- | --- |
| Цвета | `:root`; семантика `--background → --page`, `--card → --paper`, `--border → --line` |
| Радиусы | шкала 12/16/20/24/32/60/999px, семантические `--radius-*` |
| Тени | ровно четыре: шапка, дропдаун, модалка, AI-ввод (D4) |
| Типографика | `--text-*` с line-height/weight/letter-spacing, шрифт `--font-sans` |
| Ритм | `--container`, `--gutter`, `--section-py`, `--grid-gap`, `--header-h` |
| Утилиты | `.surface`, `.card-*`, `.section-*`, `.panel`, `.prose-landing`; какао-утилиты удаляются |

## D2. Палитра

| Токен | Hex | Роль |
| --- | --- | --- |
| `--page` | `#F1F5F9` | фон страницы (body), поле между панелями |
| `--paper` | `#FFFFFF` | панели, карточки, поля ввода, меню |
| `--tint` | `#F1F5F9` | плитки внутри белой панели, hover ghost-кнопки |
| `--tint-2` | `#E2E8F1` | второстепенные заливки, чипсы, бейджи-номера |
| `--ink` | `#0E172C` | основной текст и заголовки |
| `--ink-soft` | `#324258` | вторичный текст, ответы FAQ, подписи карточек |
| `--ink-muted` | `#4F6076` | лиды, метаданные, плейсхолдеры (темнее ориентира: #61748E на #F1F5F9 даёт 4.36:1) |
| `--line` | `#E2E8F1` | граница 1px карточек, разделители |
| `--line-strong` | `#7E8EA5` | границы полей и чипсов, hover-граница карточки (3.33:1 — порог UI) |
| `--primary` | `#1A53C6` | единственный сильный акцент: CTA, ссылки, активные состояния |
| `--primary-hover` | `#123F9C` | hover primary (заметно темнее — у ориентира hover не работает) |
| `--primary-active` | `#0E3380` | active/pressed primary |
| `--primary-fg` | `#FFFFFF` | текст на primary |
| `--night-900` | `#0E172C` | тёмные панели (CTA, «истории», если появятся) |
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

Градиент акцентных слов H1: `linear-gradient(90deg, #4A7BD8 0%, #1A53C6 100%)`; допускается только
на кегле ≥ 24px (H1/H2), потому что светлый стоп даёт 3.75:1 на `--page` — это AA для крупного
текста и не проходит для body. Жёлтый `--warm` как текст на светлом запрещён (1.8:1).

Контраст (WCAG 2.1, sRGB):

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

## D3. Типографика

Шрифт остаётся **Onest Variable** (SIL OFL 1.1): кириллица и латиница уже самохостятся, preload
одного сабсета по локали, `font-display: swap`, метрический fallback `Onest Fallback` с
`size-adjust 104.3%`. Ориентир объявляет Stolzl, но фактически рендерится системным стеком
(`document.fonts`: все три woff2 в статусе unloaded) — этот баг не повторяем: шрифт грузится
локально, подмена не видна (`CLS = 0`, визуальные тесты ждут `document.fonts.ready`).

| Роль | Размер | Прочее |
| --- | --- | --- |
| H1 | `clamp(2.5rem, 1.94rem + 2.29vw, 4rem)` = 40→64px | 600, `line-height 1.06`, `letter-spacing −0.02em`, `text-wrap: balance`, ≤ 2 строки на 1440 |
| H2 | `clamp(2rem, 1.72rem + 1.15vw, 2.75rem)` = 32→44px | 600, `1.1`, `−0.015em`, `balance` |
| H3 карточек | `clamp(1.25rem, 1.19rem + 0.25vw, 1.375rem)` = 20→22px | 600, `1.3` |
| Lead | `1.125rem` (18px) | 400, `1.55`, `--ink-soft`, ≤ 60ch |
| Body | `1rem` (16px) | 400, `1.6`, `--ink-soft` |
| Small | `0.875rem` (14px) | 400, `1.5`, только служебное |
| Кикер (eyebrow) | `0.875rem` (14px) | 600, uppercase, `letter-spacing .12em`; на светлом `--primary`, на тёмном `--warm` |
| Подпись поля | `0.875rem` (14px) | 500, без uppercase, `--ink-muted` → при фокусе `--primary` |
| Бейдж шага | `1rem` (16px) | 600, `tabular-nums`, `--tint-2`, радиус 10 |
| Цена (если появится) | `2rem` (32px) | 600, `tabular-nums` |

Правила: ни одного кегля < 14px; веса 400/500/600 (700 только для бейджей на тёмном); заголовки
секций — с кикером сверху (отступ 12px, затем 16px до H2); `text-wrap: pretty` для лидов; переносы
без «висячих» предлогов; акцентный градиент — только на последних 1–2 словах H1 (см. D6).

## D4. Радиусы, тени, ритм, сетка, брейкпоинты

| Токен | Значение | Применение |
| --- | --- | --- |
| `--radius-panel` | 60px (≤ 48rem: 32px; ≤ 30rem: 24px) | белые и тёмные full-bleed панели |
| `--radius-card` | 20px | карточки, плитки bento, FAQ |
| `--radius-btn` | 12px | все кнопки |
| `--radius-input` | 12px | поля, чипсы |
| `--radius-modal` | 16px | модалка (как в [`21-modal.png`](assets/reference/21-modal.png)) |
| `--radius-chip` / `--radius-pill` | 12px / 999px | чипсы / языковая пилюля, бейджи |
| `--shadow-header` | `0 12px 32px -14px rgba(16,24,40,.18)` | шапка после скролла |
| `--shadow-dropdown` | `0 14px 36px -14px rgba(16,24,40,.24)` | дропдаун, мобильное меню |
| `--shadow-modal` | `0 35px 60px -15px rgba(6,25,56,.25)` | модалка |
| `--shadow-input` | `0 24px 60px -24px rgba(14,23,44,.35)` | AI-ввод |
| `--container` | 81rem (1296px) | контейнер, как у ориентира |
| `--gutter` | `clamp(1.25rem, 5vw, 4.5rem)` | 20→72px боковых отступов |
| `--section-py` | `clamp(3.5rem, 7vw, 6.25rem)` | 56→100px между секциями |
| `--panel-py` | `clamp(3.5rem, 8vw, 6.5rem)` | 56→104px внутри панели |
| `--grid-gap` | 12px | плитки bento и карточки, как в ориентире |
| `--header-h` | 80px (≤ 48rem: 60px) | шапка, `scroll-margin-top` якорей |
| переходы | 160ms состояния, 240ms тени/панели | `ease-out` |

Тени ровно в четырёх местах: шапка при скролле, дропдаун/мобильное меню, модалка, AI-ввод.
Карточки плоские: заливка + 1px `--line`; hover — `translateY(-2px)` и `--line-strong`, без тени.
Брейкпоинты Tailwind v4: sm 40rem (640), md 48rem (768), lg 64rem (1024), xl 80rem (1280).
Целевые макеты: 1440×900, 1024×768, 768×1024, 390×844; `document.scrollWidth === innerWidth`.

## D5. Компоненты

| Компонент | Файл | Размеры и токены | Состояния | Примечания |
| --- | --- | --- | --- | --- |
| `Button` | `src/components/ui/Button.astro` | lg 56px / md 48 / sm 44; padding 32/24/16; radius 12; 16/500 (sm 14/500); gap 8 | primary #1A53C6 → hover #123F9C → active #0E3380; outline: 1px #1A53C6, текст #1A53C6, hover фон `rgba(26,83,198,.06)`; ghost: hover `--tint`; on-dark: белая → hover `--tint`; disabled opacity .45; focus 2px `--focus`/`--focus-dark`, offset 2 | текущие варианты `secondary/on-cocoa` переименовываются в `outline/on-dark`, слоты start/end и `href` → `<a>` сохраняются |
| `IconButton` | `src/components/ui/IconButton.astro` | 44×44, radius 12 | hover `--tint`, focus ring | круглые стрелки карусели и закрытие меню |
| `Card` | `src/components/ui/Card.astro` | radius 20, padding 28/32 (моб. 20/24) | hover: `-2px`, `--line-strong` | варианты: `light` #FFF, `tint` #F1F5F9, `accent` #1A53C6, `dark` #1D283D, `photo` (медиа + затемнение 0.55) |
| `Panel` | новый `src/components/ui/Panel.astro` | full-bleed, radius `--radius-panel`, `--panel-py`, bg `--paper` или `--night-950` | — | обёртка для панелей; внутри `Container`, gutter не дублируется |
| `Section` | `src/components/ui/Section.astro` | tone `page` / `panel` / `night` | — | старые tone `light/soft/cocoa` и флаг `frame` удаляются |
| `Header` | `src/components/blocks/Header.astro` | 80px (60 моб.), контейнер 1296, меню 16/500, CTA md 48 | прозрачная → `is-scrolled`: белая, `--shadow-header`, border-bottom `--line`; ссылка hover `--primary` | «Войти» на `PANEL_URL`, RU/EN-пилюля, бургер < 64rem |
| Мобильное меню | `Header.astro` (инлайн-скрипт) | полноэкранное белое, пункты 22/500 ×56px, две кнопки 56px | focus-trap, Esc, `inert`, scroll lock, возврат фокуса | разметка и поведение текущего drawer'а переиспользуются |
| Дропдаун | `Header.astro` | панель radius 24, padding 8, пункт 40px, 16/400 | hover `--tint`, `aria-expanded` | появляется только если у пункта есть подменю |
| `Footer` | `src/components/blocks/Footer.astro` | светлый #F1F5F9, 4 колонки (бренд, навигация, форма, юр-блок), ссылки 15/400 `--ink-soft`, заголовки 18/500 | hover `--primary` | форма-остров остаётся (e2e); бейджи магазинов не добавляются |
| Поле формы | `src/components/islands/Field.tsx` + `src/components/ui/Field.astro` | h 48, radius 12, border 1px `--line-strong`, padding 0 16; плавающая подпись 14/500 | focus: border `--primary` + ring; error: `--danger` + текст 14; disabled фон `--tint` | `id`, `name`, `aria-describedby`, тексты ошибок не меняются |
| `Modal` | `src/components/islands/Modal.tsx` | радиус 16, padding 32, max-width 480, overlay `rgba(14,23,44,.55)` + blur 8, `--shadow-modal` | focus-trap, Esc, возврат фокуса | заголовок 24/600, крестик 44 в правом верхнем углу, кнопки на всю ширину |
| FAQ-аккордеон | `src/components/blocks/Faq.astro` | карточка на всю ширину 1296, padding 28/32, вопрос 20/500, ответ 16/400; «+» 24 → 45° при открытии | `<details>`, hover `--line-strong`, строка ≥ 72px | JSON-LD FAQPage не меняется |
| `Marquee` | новый `src/components/ui/Marquee.astro` | лента 24s linear infinite, трек ×2, маска затухания 48px | пауза при `:hover`/`:focus-within`; off при reduce и < 64rem | только декоративные `<span>` с `aria-hidden`, без ссылок |
| Табы | зарезервировано | нативные radio + CSS `:checked`, без JS | стрелки клавиатуры работают | данных нет — компонент не строится до появления контента |
| Bento | `src/components/blocks/ChannelCards.astro` | сетка 6 колонок по 206px, gap 12; крупная плитка 2 колонки; моб. 1 колонка | hover `-2px` | 3 канала = 2 + 1 плитка |
| Hero prompt (AI-ввод) | `src/components/blocks/PromptCard.astro` | pill 660×56, radius 28 (в раскрытом — 24), border `rgba(14,23,44,.12)`, `--shadow-input` | focus → раскрытие чипсов; submit 44 круглый `--primary`, hover `--primary-hover` | контракт `data-prompt-card`, `textarea`, «Собрать ассистента», событие `aicraft:prompt` сохраняются |
| Иконки | новый `src/components/ui/Icon.astro` | 24×24, stroke 1.75, `currentColor` | — | линейный набор: канал, шаг, плюс, стрелка, скрепка, микрофон, отправка |

## D6. Hero, продуктовый мокап и AI-ввод

Структура (сверху вниз): поле hero (#FFFFFF → #F1F5F9, радиальный блик 900×900 `--hero-glow`
по центру), кикер (14/600 `--primary`, uppercase), H1 по центру (≤ 18ch, 40→64px), лид 18px
(≤ 60ch, `--ink-soft`), две кнопки: primary lg 56 «Собрать ассистента»/существующий CTA и outline
lg 56 (вторая ссылка страницы). Отступы: сверху 48px от шапки, снизу 120px до конца первого экрана.

Акцентные слова H1: последние 1–2 слова по `content.h1` оборачиваются в `<span class="hero__accent">`
с градиентом; текст не меняется (`textContent` тот же, e2e `h1` проходит), при H1 из одного слова
градиент не применяется.

Продуктовый мокап: один inline SVG внутри CSS-рамки «окно продукта» (radius 20, border `--line`,
фон #FFFFFF): слева — превью чата AiCraft (сообщения клиента/ассистента, быстрые ответы), справа —
мини-карточка сценария (нода «Ответ» → «Сбор заявки»). Требования: суммарно ≤ 24 КБ исходного SVG
(≤ 8 КБ gzip), `aria-hidden="true"`, `focusable="false"`, без растра и без текстов Salebot;
на < 48rem мокап упрощается (только чат), ширина 100%, `aspect-ratio` 16:10 — CLS = 0.
Мокап не участвует в LCP: LCP — текст H1.

AI-ввод (переработанный `PromptCard`, не дубль):
- Позиция: ≥ 64rem — `position: fixed`, `bottom: 24px`, по центру, ширина `min(660px, 100% − 32px)`,
  `z-index: 60`; виден только пока секция hero пересекает вьюпорт (IntersectionObserver),
  иначе скрыт (`opacity/visibility`, без layout shift). < 64rem — в потоке в конце hero
  (иначе перекрывает CTA), ширина 100%, высота 48.
- Состав: поле (textarea 1 строка, `aria-label` из `uiText.prompt.placeholder`), скрепка и микрофон —
  декоративные `aria-hidden`-иконки без кнопок (API загрузки и записи в продукте нет; интерактивный
  обман запрещён), круглая кнопка отправки 44×44 `--primary` с иконкой стрелки и
  `aria-label` из `uiText.prompt.submit`.
- Раскрытие: по фокусу/вводу — вторая строка с тремя чипсами (канал, ниша, «Что нужно»),
  как сейчас; `Escape` сворачивает; высота анимируется только `transform/opacity` контейнера.
- Отправка: контракт не меняется — `src/lib/client/prompt.ts` кладёт описание и чипсы в
  `sessionStorage['aicraft:prompt']` и публикует `CustomEvent('aicraft:prompt')`, открывается
  существующая форма (`LeadPopup`, `source="prompt"`); без острова — переход к `#lead`
  (нативный submit, e2e `prompt card без JS`). Запросов к новым эндпоинтам нет.

## D7. Соответствие секций: ориентир → AiCraft

| Секция ориентира | Секция AiCraft (файл, id) | Что именно меняется | Данные / статус |
| --- | --- | --- | --- |
| Hero ([`01-desktop-hero.png`](assets/reference/01-desktop-hero.png)) | `blocks/Hero.astro` | градиентное поле, H1 с акцентными словами, продуктовый мокап, AI-ввод вместо prompt card | `content.h1/lead/ctaText`, `channels/niches`; doodle и пейзаж удалены |
| Capabilities ([`10-section-capabilities.png`](assets/reference/10-section-capabilities.png)) | `#channels`, `blocks/ChannelCards.astro` | белая панель radius 60, кикер, 3 плитки bento: акцентная #1A53C6 (Telegram), светлая #F1F5F9 (MAX, бейдж «Скоро»), тёмная #0E172C (REST API); у каждой — мини-мокап канала | `channels` из CMS (в моке 3) |
| Features/табы ([`10-section-features.png`](assets/reference/10-section-features.png)) | — | не добавляем: данных для табов с мокапами нет; паттерн зарезервирован в D5 | нет данных |
| Why ([`10-section-why.png`](assets/reference/10-section-why.png)) | `blocks/FeaturesGrid.astro` на `/assistant/[slug]`, `/assistant/features/[slug]` | акцентная синяя плитка + белые карточки 2×2 с иконками 48×48 в `--tint-2` | проп `scenarios` и `content.benefits` (если пусто — блок не рендерится); `media`-обложка из `FeaturesGrid` убирается |
| Audience ([`10-section-audience.png`](assets/reference/10-section-audience.png)) | `#niches`, `blocks/NicheCards.astro` | белая панель radius 60: H2 слева, нота и CTA справа; сетка карточек `auto-fit` (4/2/1), при ≥ 4 нишах — декоративная лента названий справа | `niches` из CMS (в моке 1); лента — только `<span aria-hidden>` |
| Steps ([`10-section-steps.png`](assets/reference/10-section-steps.png)) | `#steps`, `blocks/Steps.astro` | 4 карточки с бейджем «#1…#4» в ряд / 2 / 1; над сеткой — широкий кадр `content.cover` 16:9, если обложка есть (обложка живёт только здесь) | `content.steps` (в моке 4) |
| Stories ([`10-section-stories.png`](assets/reference/10-section-stories.png)) | — | не добавляем: кейсов в API нет; приём тёмной панели переносится в CTA | нет данных |
| Clients ([`10-section-clients.png`](assets/reference/10-section-clients.png)) | — | не добавляем: `blocks/Testimonials.astro` не подключён, `items` пусты | нет данных |
| Pricing ([`10-section-pricing.png`](assets/reference/10-section-pricing.png)) | — | не добавляем: `blocks/Pricing.astro` не подключён, планы на лендинг не грузятся; вместо тарифов остаются каналы и ниши | нет данных |
| Demo ([`10-section-demo.png`](assets/reference/10-section-demo.png)) | `#cta`, `blocks/CtaStrip.astro` | тёмная панель #010412 radius 60, padding 120, кикер `--warm`, H2 34/600 белым, кнопка on-dark 56 | `content.ctaText`, `uiText.lead` |
| FAQ ([`10-section-faq.png`](assets/reference/10-section-faq.png)) | `#section-faq`, `blocks/Faq.astro` | на всю ширину, белые карточки radius 20, «+»/45° | `content.faq` (в моке 2) |
| Footer ([`10-section-footer.png`](assets/reference/10-section-footer.png)) | `blocks/Footer.astro` | светлый #F1F5F9: бренд+описание, навигация, компактная форма, юр-строка `©` | `nav`, `uiText.footer`, форма-остров |
| — (функциональный конструктор) | `#demo`, `blocks/DemoSection.astro` | светлая панель, белая рамка холста, низ — «плеер сценария» с подписями вместо отладочных кнопок; на мобиле статичная схема без наложений | остров `DemoCanvas*`, API не нужен |
| — (markdown из CMS) | `blocks/Prose.astro` | типографская колонка ≤ 68ch, без отдельной секционной обёртки | `content.body` |
| — (форма) | `#lead`, `blocks/LeadSection.astro` | белая панель, форма в единой системе (D5/D8) | `uiText.lead`, остров `LeadForm` |

Порядок страницы-хаба сохраняется (`LandingHub.astro`): Hero → `#channels` → `#niches` →
`#demo` → Prose → `#steps` → `#section-faq` → `#cta` → `#lead` → Footer. Секция без данных
не рендерится, `id` и `data-cta` сохраняются.

## D8. Страницы шаблонов, блог, ошибки

- `LandingEntry.astro` (канал, ниша, комбо, возможность): hero с тем же мокапом (вариант канала),
  крошки 14/400 `--ink-muted`, `FeaturesGrid` по приёму «Why», `Steps`, `RelatedLinks` карточками,
  `Faq`, `CtaStrip`, `LeadSection`. Сетка одна, секции чередуют page/panel.
- Блог (`BlogFeed`, `BlogPost`, `PostList`, `PostToc`, `RelatedLinks`): карточки radius 20 с обложкой
  16:9 (`aspect-ratio`), дата 14/400, заголовок 20/600; в посте — колонка 68ch, `prose-landing`
  на новых токенах, TOC — панель `--tint`, ссылки `--primary`.
- 404/503 (`src/components/ErrorPage.astro`, `src/pages/404.astro`, `503.astro`): светлый #F1F5F9,
  знак бренда сверху, белая карточка radius 20 с кодом 24/600 `--primary`, H1 32/600, кнопка
  primary lg; `noindex`, `data-cta="error-*"`, `theme-color #F1F5F9` сохраняются.
- Формы (`Field.tsx`, `LeadForm.tsx`, `LeadPopup.tsx`, `RegisterCta.tsx`): одна визуальная система;
  три точки входа остаются (шапка/CTA, `#lead`, подвал), дубли текста вроде «Достаточно одного
  способа связи» удаляются до одного вхождения; `id`/`name`/honeypot `website`/тексты ошибок
  и `/api/lead|register` не меняются.

## D9. Движение

| Приём | Параметры | Отключение |
| --- | --- | --- |
| Reveal | `opacity 0→1`, `translateY(16px)→0`, 420ms `cubic-bezier(.22,.61,.36,1)`, stagger 60ms ≤ 6 элементов | `prefers-reduced-motion`, без JS, упавший чанк: контент виден сразу |
| Hover карточек | `translateY(-2px)` + `border-color`, 160ms | reduce |
| Hover кнопок | смена фона/границы, 160ms | reduce |
| Лента названий ниш | 24s linear infinite, трек ×2, маска 48px | reduce, < 64rem, пауза при hover/focus |
| Шапка | фон/тень 200ms | reduce |
| Аккордеон | `grid-template-rows 0fr→1fr` 220ms, «+» → 45° | reduce (мгновенно) |
| Параллакс | удаляется (пейзажа нет); `[data-parallax]` в разметке не остаётся | — |

API `[data-reveal]`/`[data-count]` и `src/lib/client/motion.ts` сохраняются; класс `motion-ok`
ставится только после загрузки gsap, страховка и `ScrollTrigger.refresh()` остаются. Анимируются
только `opacity` и `transform` — CLS = 0. Lenis остаётся как есть (не часть визуального change).

## D10. Доступность

Контраст — по таблице D2 (текст ≥ 4.5:1, крупный ≥ 3:1, UI-границы ≥ 3:1). Focus-visible — 2px
`--focus` на светлом и `--focus-dark` на тёмном, offset 2; кольцо есть у ссылок, кнопок, полей,
чипсов, аккордеона, языковой пилюли, крестика меню и модалки. Цели нажатия ≥ 44×44 (кнопки 56/48,
пункты меню 56, иконки 44). Мобильное меню — focus-trap, Esc, `aria-expanded`/`aria-controls`,
`inert`, блокировка скролла, возврат фокуса (существующая логика). Модалка — `role="dialog"`,
`aria-modal`, `aria-labelledby`, focus-trap, Esc, возврат фокуса. Аккордеон — нативный `<details>`.
Декоративные SVG и лента — `aria-hidden="true"`, `focusable="false"`, без `<title>`. На странице
один `h1`, порядок h1→h2→h3 сохраняется, у секций есть `aria-labelledby`/заголовок.

## D11. Производительность

- Новых зависимостей нет; новых островов нет: AI-ввод — Astro + существующий `prompt.ts`
  (≤ 1.5 КБ gzip), скролл-состояние шапки — инлайновый скрипт ≤ 600 байт, меню — существующий.
- Бюджет чанка острова — 15 КБ gzip (`scripts/check-islands.mjs`), группы demo/motion/runtime
  по-прежнему исключены.
- Hero: без растра, SVG-мокап ≤ 24 КБ исходно (≤ 8 КБ gzip), `aria-hidden`; LCP — текст H1.
- CLS ≤ 0.02 (сейчас 0–0.005): мокап и кадры с `aspect-ratio`, шрифт с fallback-метриками,
  reveal только `opacity/transform`, AI-ввод fixed без влияния на поток.
- Lighthouse (`scripts/lighthouse.mjs`, пороги не снижаются: perf ≥ 0.85, a11y ≥ 0.95, seo ≥ 0.95,
  CLS ≤ 0.05). Текущие значения `.lighthouse/*.json`: perf 1.0, a11y 1.0, seo 1.0, CLS 0.005/0/0,
  LCP 0.8–1.0 s, TBT 0 ms — цель после change: не хуже perf 0.95, a11y 1.0, seo 1.0, CLS ≤ 0.02.

## D12. Анти-паттерны (чего не повторяем)

1. Пустой hero без визуала (у ориентира иллюстрация имеет бокс 0×0 и lazy) — у нас мокап всегда.
2. Растровые скриншоты продукта и чужие ассеты — только свои SVG/HTML-мокапы.
3. Hover без изменения цвета (у ориентира `:hover` для CTA не применяется) — у нас меняются фон,
   граница или цвет, иначе hover не считается реализованным.
4. Шрифт объявлен, но не загружен (Stolzl `unloaded` → системный стек) — Onest preload + swap.
5. `content-visibility: auto` на контейнере страницы (из-за неё полный скриншот ориентира пустой) —
   не используем; если понадобится, только на секциях с `contain-intrinsic-size` и никогда на root.
6. Бандинг градиентов — короткие градиенты и радиальный блик, без многоступенчатых растяжек.
7. Текст меньше 14px и вторичный текст ниже 4.5:1 (в ориентире #61748E на #F1F5F9 = 4.36:1).
8. Отсутствие фокус-колец и целей < 44px.
9. Анимация layout-свойств (height/width/margin) — только `opacity`/`transform`.
10. Автопрокрутка без паузы и без reduced-motion — лента останавливается на hover/focus.
11. Текст поверх фото без подложки — у мокапов непрозрачные фоны.
12. Дубли CTA и форм без ролей — одна primary-кнопка на экран, вторичные — outline/ghost.
13. Чужие цифры и соцдоказательства («15 000+ компаний») — только данные платформы.
14. Горизонтальный скролл на 390px — проверка `scrollWidth`.

## D13. Решения с альтернативами

| Вопрос | Выбрано | Почему не альтернатива |
| --- | --- | --- |
| Палитра | светлая #F1F5F9 + белые панели + синий #1A53C6 | тёмный продуктовый лендинг — смена бренда; какао — отклонено пользователем |
| Шрифт | Onest Variable (уже self-hosted) | Stolzl — лицензии нет; Inter — нет вариативной кириллицы одним файлом; системный — баг ориентира |
| Мокап hero | один inline SVG в CSS-рамке | растр — вес и «чужой продукт»; div-мокап — десятки DOM-узлов и риск LCP |
| AI-ввод | переработка `PromptCard` + fixed-позиция | новый виджет — дубль и второй контракт; без fixed — теряется приём ориентира |
| Шапка | всегда `fixed`, прозрачная → белая | `absolute` → `fixed` (как у ориентира) даёт скачок и подмену позиции; визуально то же без CLS |
| Лента ниш | декоративные `<span aria-hidden>` | лента из ссылок дублирует навигацию в DOM и SEO |
| Табы преимуществ | зарезервированы, не строятся | данных с мокапами нет — выдумывать контент нельзя |
| Формы | три точки входа, одна визуальная система | убрать форму из подвала — ломает e2e `leads.spec.ts:18` (вопрос владельцу) |
| Обложка шагов | широкий кадр 16:9 над карточками | убрать — потеряется медиа CMS; вернуть в hero — конфликт с мокапом |
| Тени | 4 места | тени у карточек — против ориентира и брифa |
| Doodle | удалить полностью, оставить `SparkLogo` | оставить часть — «наклейки» и есть главная претензия |

## D14. Риски и откат

- **LCP от мокапа**: SVG ≤ 24 КБ, `aria-hidden`, без растра; при регрессе упрощаем до одной карточки чата.
- **Селекторы e2e**: сохраняются тексты, `href`, `data-cta`, `id` секций, `footer form`,
  `[data-prompt-card]`, `#cta astro-island`; правки тестов — только под структурные изменения
  (блок «парение стикеров» удаляется вместе с `Sticker.astro`).
- **Три формы**: удаление подвальной формы требует правки e2e — вынесено в Open Questions.
- **Вариативность CMS**: 1–N ниш, 0–N шагов, длинный H1; сетки `auto-fit`, H1 `balance`,
  секции без данных не рендерятся; при 1 нише карточка не растягивается на всю ширину.
- **Откат**: послойные коммиты (Migration Plan), откат — revert слоя; feature-flag нет,
  тёмная/какао-тема возвращается возвратом `global.css` и блоков. Baseline визуальных тестов
  обновляется одним коммитом после приёмки, до неё `pnpm test:visual` ожидаемо красный.

## Migration Plan

1. Слой 0: фиксация текущего состояния (`pnpm test`, `pnpm test:e2e`, `pnpm lhci`), проверка ассетов
   `assets/reference`, `assets/current`, `openspec validate` при доступном root.
2. Слой 1: токены, `global.css`, шрифт (без изменений файлов), `theme-color`, `.prose-landing`.
3. Слой 2: примитивы `ui/*` (Button, Card, Panel, Section, Icon, Marquee, Field.astro).
4. Слой 3: шапка, мобильное меню, подвал.
5. Слой 4: hero, мокап, AI-ввод (`Hero.astro`, `PromptCard.astro`, `prompt.ts` без правок контракта).
6. Слой 5: секции хаба по D7 (`LandingHub.astro` и блоки).
7. Слой 6: `LandingEntry`, `FeaturesGrid`, `Prose`, `RelatedLinks`, `Breadcrumbs`.
8. Слой 7: блог (`BlogFeed`, `BlogPost`, `PostList`, `PostToc`).
9. Слой 8: острова форм, `Modal`, `DemoCanvas*`, `ErrorPage`.
10. Слой 9: движение и reduced-motion (проверка reveal-фикса из `git log` e50ea41).
11. Слой 10: тесты, baseline одним коммитом, бюджеты, Lighthouse, a11y.
12. Слой 11: приёмка side-by-side, удаление doodle-слоя, обновление `ARCHITECTURE.md`/`README.md`.

## Open Questions

- Убирать ли форму из подвала (проблема 13): требуется правка `tests/e2e/leads.spec.ts:18`
  и решение владельца; по умолчанию — оставить, но сжать до компактного вида.
  **Решено:** форма в подвале остаётся, компактная; контракт `leads.spec.ts:18` не меняется.
- Скрывать ли подпись «React Flow» в холсте: зависит от условий лицензии `@xyflow/react`;
  по умолчанию — оставить, оформив как часть нижней панели рамки.
  **Решено:** подпись остаётся, оформлена частью нижней панели рамки (этап 5).
- Появятся ли в API кейсы/отзывы/планы (паттерны stories/clients/pricing зарезервированы) —
  если да, добавим отдельным change.
  **Решено:** кейсы, отзывы и тарифы в этом change не строим; паттерны остаются
  зарезервированными до появления данных.
- Нужны ли рабочие вложения и голос в AI-вводе: эндпоинтов нет, сейчас иконки декоративные.
  **Решено:** иконки вложений и голоса в AI-вводе декоративные (`aria-hidden`), без кнопок
  и без запросов к API.
- Согласован ли ребрендинг акцента: синий #1A53C6 вместо какао #3D0005 (знак и словоформа не меняются).
  **Решено:** акцент #1A53C6 принят, hover #123F9C, active #0E3380; знак и словоформа не меняются.
- Кто утверждает side-by-side и допускает отличия (нет чужих логотипов, бейджей магазинов и цифры
  «15 000+» — отличия обязательные).
  **Решено:** side-by-side утверждает владелец по таблице кадров этапа 11; отличия
  (нет чужих логотипов, бейджей магазинов и цифры «15 000+») обязательны.
