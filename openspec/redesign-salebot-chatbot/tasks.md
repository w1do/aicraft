# Tasks

Все пути — от корня репозитория. Сборки и браузерные прогоны — последовательно под
`flock /tmp/aicraft-e2e.lock` (общий `dist`). Каждая задача закрывается измеримым результатом.
Состав секций, кластеры и компоненты — в `design.md`.

## 0. База принята (#60)

- [x] 0.1 Визуальный этап #60 (`5f64d24..d76112b`) принят: токены `src/styles/global.css` (page
      #F1F5F9, панели radius 60, primary #1A53C6, night #010412, warm #FDB954), типографика 40→64/32→44,
      шапка 80/60, hero с inline-мокапом и AI-вводом, секции `#channels`/`#niches`/`#demo`/`#steps`/
      `#section-faq`/`#cta`/`#lead`, подвал в 4 колонки, модалка radius 16, 404/503 в общей теме.
- [x] 0.2 Проверки на последнем коммите этапа: `pnpm typecheck` 0 ошибок, `pnpm test` 192 теста,
      `pnpm build && pnpm check:islands` 14 чанков / 18.4 КБ gzip, `pnpm test:e2e` 17 сценариев,
      `pnpm test:visual` 12 эталонов, Lighthouse 1.0/1.0/1.0, CLS 0.
- [x] 0.3 Долги этапа, которые эта работа закрывает: кикер `--warm` в `#cta` (5.7), пустота шапки
      > 120px (3.1), мобильный FAQ 20/500 (11.2), отсутствие эталонного кадра `#demo` (11.1).
- [x] 0.4 Открытые вопросы этапа зафиксированы: форма подвала остаётся (контракт `leads.spec.ts:18`),
      подпись React Flow остаётся, кейсы/отзывы/тарифы не строятся до появления данных.

> Дальше — работа этой итерации. Визуальные токены, типографика и спеки компонентов не меняются:
> правки в `src/styles/global.css` допускаются только как добавление новых токенов.

## 1. Семантика и бриф

- [x] 1.1 Свести кластеры из кэша прогонов research-panel: `180` («ии агенты»), `189` («чат-бот ии»),
      `186` («ии ассистент»), `187` («заказать разработку ии агента»), `191` («ии бот авито»),
      `192` («rag поиск по документам»); для кластеров без данных по разрешению владельца добавлены
      `507`–`510` (SerpAPI `auth_failed`, прогоны `partial`, ключи из Keys.so и SemRush). Результат:
      таблица «секция → кластер → главный ключ → 3–8 ключей» на 16 секций в
      `docs/seo/landing-keymap-assistant.md`, 63 ключа, девять расхождений с `design.md` записаны.
- [x] 1.2 Собрать бриф `page_type=landing` по главному запросу и зафиксировать объём: целевой объём
      текста ≥ медианы топ-10 из `serp_patterns`, распределение по 16 секциям (правило 0ecb178d).
      Результат: `docs/seo/briefs/assistant-landing.md` — 2400 слов на 16 секций (160/70/160/160/190/
      200/80/170/160/150/120/110/170/380/60/60) и по 1–2 вопроса-возражения; медиану топ-10
      посчитать нельзя — в `serp_patterns` нет объёма текста, ориентир 1800 слов из брифа `28` и
      2000–3000 из рекомендации прогона 180.
- [x] 1.3 Дописать FAQ до 8–12 вопросов из related и хвостов кластеров; ответы — из тела страницы,
      без новых обещаний (efca73c1). Результат: 12 пар в брифе, каждая ответом из тела `assistant`
      (`pages_show(28)`) и `uiText`; к 7 существующим добавляются 5, цифр и сроков нет.
- [x] 1.4 Завести карту ключей `docs/seo/landing-keymap-assistant.md`: ключ → секция → элемент
      (H2, H3, абзац, alt, вопрос FAQ), с `run_id` прогона (e87e5824). Результат: 63 ключа с секцией,
      элементом и `run_id`, висячих 0; каннибализация сверена с `posts_list` (6 постов) и
      `pages_list` (2 страницы), закрытые постами ключи в H2 не стоят.
- [x] 1.5 Отметить кластеры, которых нет в данных: нишевые (`ии-ассистент для <ниша>`), «безопасность
      и персональные данные», «чат-бот для бизнеса», «интеграции». Результат: нишевые (прогон `508`)
      и «безопасность и персональные данные» (`509`) получили пометку «кластер уточнить прогоном
      после замены ключа SerpAPI»; «чат-бот для бизнеса» закрыт прогоном `507` (4 ключа),
      «интеграции ии» — прогон `510` дал `partial` без ключей по теме, ключи вне карты до появления фактов.

Проверки: `pnpm exec vitest run tests/seo-hub.test.ts`; сверка таблиц `design.md` и
`docs/seo/landing-keymap-assistant.md` глазами.

## 2. FSD-миграция без визуальных изменений

- [x] 2.1 Завести слои `src/shared/{ui,lib,seo}`, `src/entities`, `src/features`, `src/widgets`.
      Перенести `src/components/ui/*` → `src/shared/ui/<component>/`, `src/components/seo/SeoHead.astro`
      → `src/shared/seo/`, клиентские утилиты `src/lib/client/*` → `src/shared/lib/`, `src/lib/seo/*`
      → `src/shared/seo/`. Результат: 17 папок в `src/shared/ui`, по модулю на папку в `src/shared/seo`
      (10) и `src/shared/lib` (6); перенос через `git mv` — 62 файла сохранили историю; `src/components/ui`,
      `src/components/seo`, `src/lib/client` и `src/lib/seo` удалены, в `src/components` остались
      только `templates`.
- [x] 2.2 Разложить блоки: карточки и их данные — в `src/entities/<сущность>`, действия (формы,
      попап, регистрация, AI-ввод, демо) — в `src/features/<действие>`, секции страниц —
      в `src/widgets/<секция>`. Результат: `src/entities/demo-node` (сценарий холста), шесть папок
      в `src/features` (`lead-form`, `lead-popup`, `register-cta`, `prompt-input`, `demo-canvas`,
      `analytics-goals`), 17 секций в `src/widgets` (включая `error-page`, `post-list`, `post-toc`,
      `related-links` и условные `pricing-section`, `testimonials-section`); `grep -rn "widgets/"
      src/widgets` пуст — виджет импортирует только свои файлы.
- [x] 2.3 Обновить импорты в `src/components/templates/*`, `src/layouts/BaseLayout.astro`,
      `src/pages/**`; `LandingHub.astro` импортирует только виджеты секций. Результат: 208
      относительных импортов переписаны в `src` и `tests`, `src/lib/slots.ts` указывает на новые
      пути секций, `LandingHub.astro` тянет девять виджетов и `shared/ui/prose`; в диффе миграции
      нет ни строки разметки и классов. Поиск `components/blocks`, `components/ui`, `components/seo`,
      `components/islands`, `lib/client` и `lib/seo` в `src`, `tests` и `scripts` пуст.
- [x] 2.4 Проверить, что миграция не изменила вид: `flock /tmp/aicraft-e2e.lock pnpm build`,
      `pnpm test:visual`. Результат: 12 эталонов зелёные без обновления, данные сборки совпадают
      с `b4c87ff` до миграции (14 чанков / 18.5 КБ gzip, хеши те же); `pnpm typecheck` 0 ошибок;
      `pnpm test` 192 теста; `pnpm test:e2e` 17 сценариев.
- [x] 2.5 Убрать комментарии в перенесённых файлах, которые и так тронуты миграцией (d80d605a,
      64eef12c). Результат: 61 файл, −740 строк; `grep -rn "^\s*//\|^\s*/\*\|<!--" src/shared
      src/entities src/features src/widgets` пуст, машинных директив в этих файлах не было; в
      `src/styles/global.css` обновлены только четыре комментария с путями компонентов.

Проверки: `pnpm typecheck`, `pnpm test`, `flock /tmp/aicraft-e2e.lock pnpm build`,
`flock /tmp/aicraft-e2e.lock pnpm test:visual`.

## 3. `shared/ui`

- [x] 3.1 Новые примитивы: `section-heading` (кикер + H2 + нота), `eyebrow`, `divider`,
      `comparison-table`, `anchor-nav`. Результат: у заголовка секции один компонент, кикер берётся
      из словаря, H2 не дублирует текст кикера.
      Итог: пять примитивов в `src/shared/ui`: `section-heading`, `eyebrow`, `divider`,
      `comparison-table`, `anchor-nav`; кикер из пропса и не дублирует заголовок;
      у таблицы `th scope`, горизонтальная прокрутка внутри блока.
- [x] 3.2 Медиа: `image` (srcset, width/height, `loading`, `decoding`), `mock-frame`, `video-facade`
      (рендерится только при наличии источника). Результат: `grep -rn "<img" src` пуст, у всех
      изображений есть размеры и `alt`.
      Итог: `image` — обязательные `src`/`alt`/`width`/`height`, `srcset`/`sizes`, `loading=lazy`
      по умолчанию, `decoding=async`; `mock-frame` — `aspect-ratio`; `video-facade` — постер и
      кнопка, iframe по клику с `loading=lazy`, без источника не рендерится; прямые `<img`
      в Hero, PostList, Steps, BlogPost заменены на `Image`; `grep -rn "<img" src` пуст.
- [x] 3.3 Списки и счётчики: `stat-counter` (анимация числа при появлении, число в HTML), `accordion`
      (нативный `<details>`). Результат: `curl` без JS отдаёт числа и текст ответов.
      Итог: `stat-counter` — финальное число в серверном HTML, анимация через `[data-count]`
      в `src/shared/lib/motion.ts`, при `prefers-reduced-motion` не запускается; `accordion` —
      нативный `<details>`, ответ в HTML. Проверка `curl` без JS переносится на стадию 8:
      примитивы подключаются к виджетам там.
- [x] 3.4 Состояния: `skeleton`, `toast`, `empty-state`. Результат: демо держит высоту скелетоном,
      CLS = 0; пустое состояние не рисует пустую панель.
      Итог: `skeleton` — высота из пропса; `toast` — остров, `role=status`/`alert`;
      `empty-state` без контента не рисуется; `pnpm test:visual` 12/12 без смены эталонов.
- [x] 3.5 Убрать из `shared/ui` всё, что не используется: `Pricing.astro`, `Testimonials.astro`
      переезжают в `widgets` как условные, `Carousel` остаётся под отзывы и гайды. Результат:
      `grep -rn "Pricing\|Testimonials" src/shared` пуст.
      Итог: `Pricing.astro` и `Testimonials.astro` уже в `src/widgets` (перенесены на стадии 2),
      `Carousel` остался в `shared/ui`; `grep -rn "Pricing\|Testimonials" src/shared` пуст.
      Долг стадии 2 закрыт: `components/templates/links.ts` → `src/shared/lib/links.ts`,
      обновлено 24 импорта; `pnpm typecheck` 0 ошибок, `pnpm test` 192 теста, build ок,
      `check:islands` 14 чанков / 18.5 KB gzip, `test:visual` 12 passed; коммиты `84a29d1`,
      `e0114b7`, `4b6e037`.

Проверки: `pnpm typecheck`, `pnpm test`, точечный `test:visual` по 390 и 1440.

## 4. `entities`

- [x] 4.1 Перенести карточки каналов, ниш, возможностей, постов; данные — только из пропсов,
      без запросов. Результат: у каждой карточки есть иконка или мокап (8919407c), голых карточек нет.
      Итог: `channel`, `niche`, `feature`, `post-card` — Component + `types.ts`, данные только
      из пропсов, запросов внутри нет; у каналов монограммы и мокапы chat/group/api, у остальных
      иконка или обложка, `plan-card` и `faq-item` по замыслу текстовые. Всего 11 карточек:
      877 строк в компонентах, отдельный `types.ts` есть у семи.
- [x] 4.2 Новые сущности: `combo-card` (связка канал × ниша), `plan-card` (условная), `faq-item`,
      `step-item`, `security-item`, `stat`, `comparison-row`. Результат: карточка не знает про
      страницу и аналитику.
      Итог: `data-cta` и `data-goal` в `src/entities` не встречаются — их передают снаружи
      через `linkAttrs` и rest-пропсы; импортов `features/`, `widgets/`, `lib/server`, `lib/api`
      нет. `types.ts` есть у семи: `combo` держит контракт в `ComboCard.astro`, у `comparison-row`,
      `security-item` и `stat` — нет. `related-links` не заводили, остался виджетом до стадии 8;
      проп `icon` у `step-item` есть, виджеты его не передают — иначе плывут 3 эталона.
- [x] 4.3 Проверить переиспользование: `channel-card` и `niche-card` используются на главной и на
      страницах шаблонов. Результат: `grep -rn "entities/" src/widgets src/pages` показывает
      повторное использование минимум в двух местах у 5 сущностей.
      Итог: 7 сущностей из 11 подключены, каждая в одном виджете — `channel`, `niche`, `feature`,
      `post-card`, `plan-card`, `faq-item`, `step-item`: channels-section, niches-section,
      features-section, post-list, pricing-section, faq-section, steps-section. `combo`,
      `comparison-row`, `security-item`, `stat` не подключены; переиспользования между секциями
      нет — стадия 8, «≥2 мест» закрыт частично. Проверки: typecheck 0 ошибок,
      `pnpm test` 23 файла / 192 теста, build 14 чанков / 18.5 KB gzip, `test:visual` 12/12,
      `test:e2e` 17/17.

Проверки: `pnpm typecheck`, `pnpm test`, `flock /tmp/aicraft-e2e.lock pnpm build`.

## 5. `features`

- [x] 5.1 `lead-form`, `lead-popup`, `register-cta` переносятся без правок контрактов: `id`/`name`
      полей, honeypot `website`, `/api/lead`, `/api/register`, `data-form="lead:${variant}:${source}"`,
      `data-cta`. Результат: `leads.spec.ts` зелёный без правки ожиданий.
      Итог: контракты целы — `id`/`name` полей, honeypot `website`, `/api/lead`, `/api/register`,
      `data-form`, `data-cta` не менялись. `git log 5f64d24..HEAD` по `src/features/lead-form`
      и `src/features/lead-popup` — три коммита: два переноса по слоям (`e7c09bd`, `eadcade`)
      и `508fce1`, который добавил в тело заявки `readUtm()` и событие `LEAD_SENT_EVENT` после
      успешной отправки; `src/features/register-cta` — только два переноса. Ожидания
      `tests/e2e/leads.spec.ts` не правились, сценарии зелёные.
- [x] 5.2 `cookie-consent`: плашка внизу, «Принять» и «Настроить», ссылка на политику cookie, не
      перекрывает CTA и sticky-бар, выбор запоминается (76ebe58e). Результат: до согласия счётчики
      не грузятся, после — грузятся один раз.
      Итог: `cookie-consent/CookieConsent.tsx` (141 строка) и `consent-gate/ConsentGate.tsx`,
      подключены в `BaseLayout.astro` с `client:idle`. Плашка `fixed bottom-0 z-40`, высота уходит
      в `--cookie-banner-height` — панель CTA и кнопка «наверх» встают выше неё. Выбор пишется
      в cookie и `localStorage` под ключом `aicraft_consent`, событие `aicraft:consent`;
      «Настроить» открывает чекбокс аналитики и «Сохранить». Открыто: ссылку на политику
      компонент умеет (`policyHref`/`policyLabel`), но `BaseLayout` их не передаёт — ссылки нет.
      Проверки: `tests/islands-cookie-consent.test.tsx`, e2e «до согласия счётчиков нет, после
      «Принять» — по одному разу».
- [x] 5.3 `sticky-cta-bar`: мобильный бар после первого экрана, скрыт на десктопе и при открытой
      модалке. Результат: на 390 цель ≥ 44px, контент не перекрыт в конце страницы.
      Итог: `sticky-cta-bar/StickyCtaBar.tsx` (117 строк) и `visibility.ts`: виден при
      `scrollY > viewport`, скрыт на `(min-width: 64rem)` и при открытом оверлее (`hasOpenOverlay`).
      Подпись из `slots.ts` (`stickyCta.label` — «Оставить заявку», en «Request a call»), кнопка
      помечена `data-cta="lead:bar:sticky"`, клик открывает общий попап событием
      `CustomEvent('aicraft:lead-popup')`. Чанк 1,1 КБ gzip. e2e `bars.spec.ts`: появление после
      первого экрана, скрытие при открытом меню, подвал в конце страницы не перекрыт.
- [x] 5.4 `exit-intent`: только десктоп, не чаще раза за сессию, тот же попап, что и по клику
      (89d813fa, 605eba69). Результат: на мобильных не срабатывает, второй раз за сессию не показывается.
      Итог: `exit-intent/ExitIntent.tsx` и `trigger.ts`; условие — `(pointer: fine)` и
      `(min-width: 64rem)`, не раньше 4 с от начала навигации (`EXIT_INTENT_DELAY = 4000`),
      флаг `sessionStorage['aicraft:exit-intent']` ставится до показа, повторно не открывается.
      Попап тот же: `LeadPopup` в `BaseLayout.astro` с `openOnEvent={LEAD_POPUP_EVENT}`.
      Чанк 0,6 КБ gzip. e2e: на мобильном не срабатывает, на десктопе открывает попап один раз.
- [x] 5.5 `mobile-menu` и `header-scroll` выносятся из `Header.astro` в острова с прежним
      поведением: focus-trap, Esc, `inert`, scroll lock, `aria-expanded`, возврат фокуса.
      Результат: e2e клавиатурного меню зелёный, чанк ≤ 15 КБ gzip.
      Итог: `mobile-menu/MobileMenu.tsx` (163 строки) и `header-scroll/HeaderScroll.tsx` (26);
      `Header.astro` похудел на 158 строк. Поведение прежнее: focus-trap по Tab, Esc, `inert` на
      панели, scroll lock через `overflow: hidden` на `html` с компенсацией ширины скролла,
      `aria-expanded` на кнопке, возврат фокуса. Чанки 1,2 и 0,3 КБ gzip при лимите 15 КБ.
      e2e `menu.spec.ts` — 3 сценария (клавиатурное меню, `is-scrolled`, меню в серверном HTML).
- [x] 5.6 `prompt-input` и отправка AI-ввода сохраняют контракт: `data-prompt-card`, `textarea`,
      кнопка «Собрать ассистента», `sessionStorage['aicraft:prompt']`, `CustomEvent('aicraft:prompt')`,
      переход к `#lead` без JS. Результат: оба сценария `prompt.spec.ts` зелёные.
      Итог: `prompt-input/submit.ts` (37 строк) и `dock.ts` (28), общий `shared/lib/prompt.ts`
      удалён (−65 строк). Отклонение: `submit` — модуль рядом с `PromptCard.astro`, а не папка.
      Контракт цел: `data-prompt-card`, `textarea`, ключ `aicraft:prompt`, событие
      `aicraft:prompt`; если событие не перехвачено, ставится `location.hash = '#lead'`.
      `tests/prompt.test.ts` переведён на новый импорт; оба сценария `prompt.spec.ts` зелёные.
- [x] 5.7 `tab-switch`: нативные radio с CSS `:checked`, стрелки клавиатуры, состояние в URL-хэше
      секции. Результат: табы связок работают без JS, `aria-selected` не подменяется ролью кнопки.
      Итог: `tab-switch/TabSwitch.astro` (126 строк) и `hash.ts` (38). Отклонение: остаётся
      `.astro` со скриптом, а не остров. Разметка на `<input type="radio">` с общим `name`,
      id таба — `${name}-${tab.id}`; потребитель передаёт тот же `name`, что попадает в адрес.
      Состояние пишется в hash через `history.replaceState` и читается на `hashchange`.
      `tests/tab-switch.test.ts` (88 строк) зелёный. Потребителей в `src` нет — переключение
      табов связок появится на стадии 8.
- [x] 5.8 `carousel`: свайп, стрелки, пауза при hover, `aria-roledescription="carousel"`, скрыт при
      reduce. Результат: карусель отзывов и гайдов на 390 без горизонтального скролла.
      Итог: `carousel/Carousel.astro` (+147 строк) и `carousel/carousel.ts`: свайп тягой мыши
      (`pointerdown`/`pointermove`, порог 40 px), стрелки и ArrowLeft/ArrowRight, автопрокрутка
      раз в 6 с с паузой на hover, на фокусе внутри и на скрытой вкладке; при
      `prefers-reduced-motion` автопрокрутки нет и прокрутка без плавности — карусель не
      скрывается. Остаётся `.astro` со скриптом.
      `tests/carousel.test.ts` (43 строки) зелёный. Потребителей в `src` нет — карусели отзывов
      и гайдов на стадии 8; размер чанка не измерен, в `dist` его нет.
- [x] 5.9 `video-facade`: превью с кнопкой, iframe по клику, `loading="lazy"` внутри. Результат:
      компонент не рендерится, пока в CMS нет источника; при появлении — не грузит iframe заранее.
      Итог: `src/shared/ui/video-facade/VideoFacade.astro`. Без `src` разметка не рендерится
      вовсе: `figure` с `data-video` стоит под условием `src && (…)`. iframe создаётся только
      по клику (`document.createElement('iframe')`, `loading = 'lazy'`, `allowFullscreen`),
      фокус переходит в него. `preload`/`preconnect` к видеохостингам нет ни в файле, ни в
      `BaseLayout.astro` — там `preload` только у шрифта.
- [x] 5.10 `analytics-goals`, `consent-gate`, `scroll-depth`, `utm-capture`, `tracked-link` — по
      таблице целей из `design.md`. Результат: каждая цель отправляется один раз, UTM доходят до
      заявки, без согласия счётчики не ставятся.
      Итог: `analytics-goals/Analytics.tsx`, `consent-gate`, `scroll-depth`, `utm-capture` и
      `tracked-link/TrackedLink.astro` подключены в `BaseLayout.astro` с `client:idle`.
      В `shared/lib/analytics.ts` 20 целей (`page_view` … `cookie_settings`). UTM читает
      `shared/lib/utm.ts`, `LeadForm` добавляет их в тело заявки; `initConsentGate` до согласия
      счётчики не ставит, после — один раз. `tests/islands-analytics.test.ts` (180 строк),
      `tests/islands-cookie-consent.test.tsx`, e2e `analytics.spec.ts` — 3 сценария зелёные.
- [x] 5.11 `back-to-top`: появляется после 2 экранов, цель 44×44, скрыт при reduce-анимации.
      Результат: на 390 и 1440 не перекрывает CTA и cookie-баннер.
      Итог: `back-to-top/BackToTop.tsx` (80 строк) и `scroll.ts`: видна при
      `scrollY > viewport * 2`, кнопка 44×44 (`h-11 w-11`), после клика фокус уходит на `#content`
      (у `main` добавлен `tabindex="-1"`). При reduce убирается анимация появления и прокрутка
      становится мгновенной — сама кнопка не скрывается, это расходится с формулировкой пункта.
      Чанк 0,8 КБ gzip. e2e: поднимает наверх, не пересекается с панелью CTA и плашкой cookie.
      Проверки стадии: typecheck 0 ошибок, `pnpm test` 29 файлов / 228 тестов, e2e 31, visual 12,
      `check:islands` — 27 чанков / 27,0 КБ gzip при лимите острова 15 КБ.

Проверки: `pnpm typecheck`, `pnpm test`, `flock /tmp/aicraft-e2e.lock pnpm test:e2e`,
`flock /tmp/aicraft-e2e.lock pnpm check:islands`.

## 6. Структура CMS (после «да» владельца)

- [x] 6.1 Показать владельцу план структуры: список ключей словаря `hub.*` по секциям, используемые
      коллекции `features`/`channels`/`niches`/`combos`, необходимость новых полей (если есть).
      Результат: письменное «да», список ключей зафиксирован в задаче трекера.
      Итог: план показан, ответ «Да, весь план»; план зафиксирован в задаче трекера `#61`
      (сообщение `#861`), изменяющих вызовов — 121.
- [x] 6.2 Создать ключи словаря через `translations_upsert` по одному вызову: `hub.nav.*`,
      `hub.hero.*`, `hub.stats.*`, `hub.problem.*`, `hub.channels.*`, `hub.features.*`, `hub.steps.*`,
      `hub.demo.*`, `hub.scenarios.*`, `hub.niches.*`, `hub.comparison.*`, `hub.security.*`,
      `hub.guides.*`, `hub.prose.*`, `hub.faq.*`, `hub.cta.*`, `hub.lead.*`, `hub.cookie.*`,
      `hub.footer.*`, `hub.errors.*`. Результат: `translations_list(locale="ru")` отдаёт ключи,
      значения — русский текст из согласованного брифа.
      Итог: 77 ключей `hub.*` в `ru` и `en`, наборы совпадают, пустых значений нет: nav 10,
      hero 3, stats 7, problem 2, channels 3, features 2, steps 2, demo 4, scenarios 2, niches 3,
      comparison 3, security 3, guides 2, prose 1, faq 2, cta 4, lead 5, cookie 6, footer 5,
      errors 8. `hub.errors.rateLimited` содержит плейсхолдер `{seconds}` — число подставляет код.
- [x] 6.3 Завести отсутствующие поля коллекций только при необходимости (например `accent` у
      `features`) через `fields_create`, с hint. Результат: `collections_show` показывает поля,
      существующие записи не сломаны.
      Итог: в `niches` добавлено поле `icon`; заведены пустые коллекции условных секций —
      `testimonials` (6 полей), `cases` (5), `clients` (4), `press` (4), `awards` (4), `team` (5),
      `integrations` (5), записей 0. Конфликты имён: у `cases`, `press` и `awards` поле `title`
      не заводилось (есть платформенное), `integrations.status` — как `integration_status`
      (select `available|planned`, по аналогии с `channel_status`). Существующие записи целы:
      `features` 12, `channels` 6, `niches` 16, `combos` 16; всего 11 коллекций.
- [x] 6.4 Проверить дубли: `pages_list`, `posts_list`, `categories_list` — новых страниц под главную
      не заводим, каннибализации с постами нет (4a144284). Результат: у каждого кластера один адрес.
      Итог: дублей нет — `pages_list` 2 страницы (28 `assistant` с canonical `/assistant`,
      29 `assistant-en`), новых под главную не заводили; `categories_list` 3 рубрики (guides,
      niches, news); постов 6, каннибализации с главной нет. Повторные `translations_list`,
      `collections_list` и `pages_list` расхождений не дали.

Проверки: повторный `translations_list`, `collections_list`, `pages_list`; расхождений нет.

## 7. Наполнение CMS

- [x] 7.1 Наполнить ключи словаря по секциям: заголовки, кикеры, подписи кнопок, подсказки форм,
      тексты cookie и подвала. Одна запись на вызов, черновик, публикация отдельно (88648362).
      Результат: на странице нет ни одной строки секции из кода.
      Итог: 36 новых ключей (id 78–113) в `ru` и `en`, всего 113, пустых 0.
      Новые группы: `hub.hero.prompt.*` (channel, niche, goal, goals, placeholder, submit),
      `hub.demo.*` (subtitle, palette, mobile_hint, legend.wait, legend.continue, loading,
      node.*, node_hint.*), `hub.benefits.title`, `hub.lead.*` (form_title, form_text,
      waitlist_title, waitlist_text, popup_cta, contacts_hint, sending, again),
      `hub.register.*` (title, description, submit, sending, password_hint).
      Без ключей оставлены служебные строки интерфейса: переключатель языка,
      крошки, стрелки карусели, `blog.*`, ошибки `passwordLength`, `nameLength`,
      `rateLimitedButton`, `register.failed`. Переход кода на ключи — пункт 7.5.
- [x] 7.2 Расширить тело страницы `assistant`: раздел «Как работает» — 5 шагов, FAQ — 8–12 пар,
      «Что мы не обещаем» — без изменений по смыслу. Результат: `pages_show(28)` отдаёт новые
      разделы, существующие тексты не переписаны.
      Итог: страницы 28 и 29: «Как работает» — 5 шагов (было и осталось);
      FAQ дописан до 12 пар на каждой, ответы только из тела страницы;
      объём 28: 597 → 730 слов, 29: 764 → 931. Статус `published`, `is_index` сохранён.
- [x] 7.3 Проверить коллекции под секции: `features` (6), `channels` (3, `channel_status`),
      `niches` (8, `scenarios`), `combos` (8, `channel`/`niche`). Результат: у каждой карточки есть
      иконка или обложка, пустых `lead` нет.
      Итог: `features` 12 записей (icon 10, cover 12, lead 12), `channels` 6
      (icon 6, cover 6, lead 6), `niches` 16 (icon 0, cover 16, lead 16),
      `combos` 16 (поля icon нет, cover 16, lead 16): у каждой записи есть
      иконка или обложка и непустой lead. Открыто: `niches.icon` не заполнен —
      склад media-assets недоступен (`Session not found`); значения ключей
      задаются вместе с набором иконок виджета ниш на стадии 8.
- [x] 7.4 SEO страницы `assistant`: `seo_show` → `seo_update` со всеми полями (title 50–60,
      description 140–160, og_image 1200×630, twitter card, canonical, robots) → `sitemap_rebuild`.
      Результат: ответ `seo_update` содержит все поля, `sitemap-ru.xml` отдаёт `/assistant`.
      Итог: SEO 28: title 56 знаков, description 154, canonical
      `https://aicraft.agency/assistant`; 29: title 59, description 157,
      canonical `https://aicraft.agency/en/assistant`; robots `index,follow`,
      `summary_large_image`, keywords из карты ключей. `sitemap_rebuild` — задача
      983 succeeded; `/assistant` и `/en/assistant` по одному разу в `sitemap-ru.xml`
      и `sitemap-en.xml`. Открыто: og-картинка 1200×630 отсутствует (сейчас
      фото 4000×3114, 7,3 МБ) — переносится на стадию 9.

- [x] 7.5 Переключить код на ключи: `hub.<секция>.<поле>` вместо строк, `uiText` сокращается до
      навигации, подписей полей и ошибок, `CTA_FALLBACK` уходит в `hub.cta.button`. Результат:
      `grep -n "Возможности\|Частые вопросы\|Создать своего бота" src/lib/slots.ts` пуст, страница
      рендерит те же тексты из CMS.
      Итог: коммиты 2a65109 (`feat(i18n): тексты хаба из словаря CMS hub.*`, 44 файла, +416/−216)
      и d7ed83a (`fix(i18n): подпись ссылки cookie из CMS, без комментариев в коде`).
      Источник словаря по решению владельца — снимок в репозитории: `src/lib/dictionary/hub.ru.json`
      и `hub.en.json`, 113 ключей `hub.*`, выгружены из CMS через MCP `translations_list`. Публичного
      эндпоинта словаря у платформы нет (`/api/admin/v1/…/content/translations` только для
      администратора, ключ `pk_` получает 401), события ревалидации для словаря тоже нет. Правки
      текстов в CMS попадут на сайт после пересинхронизации снимка и деплоя. Источник меняется в одной
      функции `dictionary()` в `src/lib/dictionary/index.ts`; рядом `t(locale, key, params)` с
      подстановкой `{name}`, тип `HubKey` — литеральный union.
      `CTA_FALLBACK` удалён, вместо него `hub.cta.button`. В `uiText` остались только подписи без
      ключа в словаре: переключатель локали, крошки, карусель, настройки cookie, «Наверх», sticky-note.
      Результат: `grep -n "Возможности\|Частые вопросы\|Создать своего бота" src/lib/slots.ts` пуст.
      Тексты, которые поменялись из-за расхождения кода и CMS (побеждает CMS): H2 каналов «Каналы» →
      «Каналы, где работает ИИ-бот»; ниш «Ниши» → «ИИ для бизнеса: ниши и готовые сценарии»; демо
      «Конструктор сценариев» → «Соберите сценарий бота онлайн за минуту»; шагов «Как запустить» →
      «Как создать свой ИИ-ассистент: пять шагов»; FAQ «Частые вопросы» → «Частые вопросы: что такое
      AI-ассистент»; заголовки CTA- и лид-блоков; текст cookie-баннера. EN зеркально. В CMS запись
      `hub.cookie.policy` (id 64) исправлена на «Политика cookie» / «Cookie policy», чтобы подпись
      ссылки совпадала с H1 `/docs/cookies`.
      Без потребителя остаются 74 ключа из 113: строки островов `demo.*` (19), `lead.*` (10),
      `register.*` (5), `errors.*` (8) — пока живут в `src/shared/lib/i18n.ts`, подключаются на
      стадии 8; `stats.*`, `comparison.*`, `security.*`, `scenarios.*`, `guides.*`, `problem.*`,
      `hero.cta/eyebrow/subtitle`, `prose.title`, подсказки `*.hint`, `footer.nav/contacts/panel`,
      `cookie.reject`, `nav.localeSwitch` — стадия 8.
      Проверки: typecheck 229 файлов, 0 ошибок; unit 31 файл / 247 тестов; сборка — острова 27 чанков,
      27,0 KB gzip, в браузер всего 232,5 KB, словарь в острова не попал; e2e 35 passed; visual
      12 passed, 12 эталонов обновлены только из-за смены текста; на 360 px горизонтального скролла
      нет.

Проверки: `flock /tmp/aicraft-e2e.lock pnpm build`, `pnpm test` (мок отдаёт ключи),
`curl -s localhost:4321/assistant | grep -c "Возможности"`.

## 8. Виджеты секций, партиями по 3–4

- [x] 8.1 Партия 1: `hero-section` (кикер из словаря, акцентные слова, мокап), `stats-section`
      (счётчики из размеров каталогов), `problem-section` (первые H2 и абзацы ниш). Результат:
      на 1440 первый экран без пустоты > 120px, счётчики совпадают с числом записей CMS.
      Итог: коммиты 71894b0 (`feat(hub): счётчики каталога, секция проблем и мокап hero на HTML`),
      5d028d1 (`fix(hub): текст hero из ключа hub.hero.note, мокап без наложений`) и 67aaa0b
      (`fix(hub): формы числа в счётчиках и диалог в мокапе hero`).
      Счётчики — длины каталогов CMS и `listPosts(locale)`: `loadCatalogSizes` берёт каталог
      своей локали (`catalogs[locale]`) в `src/components/templates/data.ts`. Всего в CMS 12
      возможностей, 6 каналов, 16 ниш, 16 связок по обеим локалям, а опубликовано на локаль
      6/3/8/8 и 6 статей: хаб показывает 6/3/8/8/6, как в `design.md` «Карта секций». Подписи
      склоняет `plural()` в `src/lib/dictionary/index.ts` через `Intl.PluralRules`, ключи
      `hub.stats.*` в CMS хранят формы через `|` (ru one|few|many, en one|other).
      Словарь: 116 ключей `hub.*`; новые `hub.hero.note` (CMS id 114), `hub.hero.chat.client`
      (115), `hub.hero.chat.bot` (116).
      Гейты: typecheck 0 ошибок; unit 32 файла / 255 тестов; e2e 37 passed; visual 12 passed;
      острова 27 чанков / 27,0 KB gzip; перекрытий AI-ввода с узлами и пузырями мокапа нет на
      360/390/768/1024/1440; зазор между блоками первого экрана на 1440×900 — максимум 89 px.
      Отклонения: счётчик статей через `listPosts`, а не `getEntries*`; вторая кнопка hero и
      `data-cta="hero-secondary"` убраны, событий с неё больше нет; hero от 64rem в две колонки
      и с пропом `fill` — только хаб, страницы каналов и ниш без изменений; общий мокап поменял
      и эталоны `/assistant/telegram`; фоны: stats — night-900, problem — paper; новых твинов
      нет, числа анимирует существующий `motion.ts`.
- [x] 8.2 Партия 2: `channels-section` (bento, `channel_status` = «Скоро»), `features-section`
      (6 карточек с иконками), `steps-section` (5 шагов из тела, кадр 16:9 при наличии). Результат:
      ссылки карточек ведут на существующие страницы, `data-cta` сохранены.
      Итог: коммиты d25542f (`feat(hub): секции каналов, возможностей и шагов`) и 973e492
      (`fix(hub): шаги без пустой ячейки, свои иконки возможностей`).
      Порядок хаба в `TEMPLATE_SECTIONS.hub` (`src/lib/slots.ts`): hero → stats → problem →
      channels → features → steps → demo → проза → niches → faq → cta → lead.
      `channels-section`: bento, первая плитка широкая, работающие каналы первыми, бейджи
      «Работает»/«Скоро» из `hub.channels.live`/`hub.channels.soon`, фон page.
      `features-section`: 6 карточек по `position` (в CMS ровно 6 на локаль), иконка — по слагу
      записи с запасным ключом CMS, в `src/shared/ui/icon` два новых глифа `funnel` и `handover`;
      клик — `card_click` через префикс `feature-card-` в `CARD_CTAS`, ссылка — `featurePath`.
      `steps-section`: 5 шагов из тела страницы CMS, H3 — первое предложение шага; раскладка
      1 колонка / 2+2+1 / 3+2 с центрированным вторым рядом от 64rem; кадр 16:9 — необязательный
      `cover` в `StepCard`, медиа у шагов в CMS нет, кадров на странице 0.
      `splitBody` теперь вынимает нумерованный список в начале раздела: в «Как работает» после
      списка идёт абзац, из-за него шаги раньше не рендерились.
      `#demo` переведена на Panel paper ради чередования фонов, кадр внутри — tint, у hero
      появился `id="hero"`. `.marquee { max-width: 100% }` в `src/styles/global.css` снял
      горизонтальный скролл хаба, e2e на 390 и 1024 проверяют `scrollWidth === clientWidth`.
      Новых ключей словаря нет.
      Гейты: typecheck 241 файл, 0 ошибок, 0 предупреждений, 0 подсказок; unit 33 файла /
      265 тестов; e2e 40 passed; visual 12 passed; острова 27 чанков / 27,0 KB gzip.
      Отклонения: лимит 6 карточек и 5 шагов зашит в коде, а не в CMS; старый `Steps.astro`
      остался у страниц каналов и ниш, `ChannelCards.astro` удалён; эталоны визуальной
      регрессии обновились только у `/assistant`, остальные страницы не изменились.
- [x] 8.3 Партия 3: `demo-section` (плеер сценария, статичная схема на мобиле), `scenarios-section`
      (8 связок, табы), `niches-section` (8 ниш, лента названий). Результат: у `#demo` снят
      эталонный кадр, табы работают без JS, на 390 одна колонка.
      Итог: коммиты f0aff68 (`feat(hub): демо, сценарии-связки и ниши`) и 0624314
      (`fix(hub): сценарии и ниши без пустот`).
      Порядок хаба в `TEMPLATE_SECTIONS.hub` (`src/lib/slots.ts`): hero → stats → problem →
      channels → features → steps → demo → scenarios → niches → проза → faq → cta → lead;
      выводится 13 секций из 16 по плану, `comparison`, `security` и `guides` идут в 8.4.
      `#demo`: схема сценария из узлов `entities/demo-node` в `DemoScheme.astro`, остров на
      `client:media="(min-width: 48rem)"` — ниже 48rem не грузится; 4 кадра `#demo` на
      390/768/1024/1440 в `tests/visual/sections.spec.ts`.
      `#scenarios`: табы `features/tab-switch` — `TabSwitch.astro` (группа и скрипт), `Tab.astro`
      (разметка одной вкладки, без JS работает CSS `:checked`); активная панель — карточка связки
      `entities/combo` слева и нумерованные шаги из поля `steps` записи CMS `combos` справа
      (на ≥64rem шаги 2×2, на мобиле одна колонка); чипы табов на ≥48rem по ширине текста.
      `#niches`: 8 карточек `entities/niche`, сетка 1 → 2 (≥48rem) → 4 (≥75rem) колонки без
      пустых ячеек; строка лида 43ch на 1024 и 28ch на 1440; бегущая строка ниш статична при
      `prefers-reduced-motion`. Новых ключей словаря нет.
      Гейты на 0624314: typecheck 0 ошибок / 0 предупреждений / 0 подсказок; unit 33 файла /
      274 теста; e2e 44 passed; visual 16 snapshots passed (12 страниц + 4 кадра `#demo`);
      острова 27 чанков / 27,1 KB gzip, в браузер всего 232,5 KB.
      Отклонения: неактивные панели табов скрыты `display: none`, их текст остаётся в HTML;
      ключ `hub.demo.hint` пока не используется — закрыть в 8.7.
- [x] 8.4 Партия 4: `comparison-section` (три колонки: свой бот на коде, живой оператор, конструктор
      без ИИ; на мобиле карточки), `security-section` (4 правила из тела и постов), `guides-section`
      (6 статей с обложками 16:9). Результат: в сравнении нет цифр без источника, каждая колонка
      подтверждена текстом CMS или опубликованного поста.
      Итог: коммиты 03314ac (`feat(hub): сравнение, безопасность и гайды`) и a4357ea
      (`fix(hub): заголовки сравнения и безопасности, переносы ИИ-`).
      Компоненты: `shared/ui/comparison-table`, `entities/comparison-row`, `entities/security-item`,
      виджеты `comparison-section`, `security-section`, `guides-section`; `PostCard` получил проп
      `heading` и alt обложки из `cover.alt`; `shared/lib/typography.ts` — `keepHyphenCompounds`
      держит «ИИ-ассистент», «ИИ-ботов» в одной строке (span `whitespace-nowrap`), тест
      `tests/typography.test.ts`.
      `#comparison`: колонки ассистент / бот по кнопкам / автоответчик / живой оператор; три строки —
      откуда ответ, вопрос не по сценарию, что нужно для ответа. Каждая ячейка взята из страницы
      `assistant` (стр. 28), поста 127 и записей 516, 520. Отброшены строки «Стоимость» (нет цены
      оператора, цифры без источника запрещены), «Свободная формулировка», «Ночью и в выходные»,
      «Обновление ответов»; колонка «свой бот на коде» заменена «автоответчиком» — для неё не
      нашлось источника.
      `#security`: четыре правила — проверка в тест-чате до запуска, проверка формулировок, без
      архива документов, спорное — человеку; источники: страница 28, пост 127, записи 503, 508, 515,
      516, 520. Про 152-ФЗ, шифрование, сроки хранения и аудит ничего не пишем — в CMS и репозитории
      фактов нет.
      `#guides`: 6 опубликованных ru-постов из CMS, новые первыми; на en постов нет, поэтому
      `#guides` на `/en/assistant` не рендерится, ссылка из сравнения на статью там скрыта.
      Заголовки после a4357ea: ru `hub.comparison.title` «Разработка ИИ-ботов: ассистент против
      кнопок, автоответчика и оператора», ru `hub.security.title` «Как внедрить чат-бота в свой
      бизнес: четыре правила безопасности».
      Объём текста (слов): `#comparison` ru 114 / en 144 при бюджете 150; `#security` ru 104 / en 117
      при 120; `#guides` ru 24 / en 29 при 110.
      Гейты на a4357ea: typecheck 258 файлов, 0 ошибок; unit 34 файла / 284 теста; e2e 47 passed;
      visual 20 снимков (12 страниц + 4 `#demo` + 4 `#comparison`); острова 27 чанков / 27,1 KB gzip,
      всего в браузер 232,5 KB gzip.
      Отклонения: 3 строки сравнения вместо 4–6 — правило источников важнее; в e2e-мок добавлена
      en-страница хаба; эталоны блога на 390/768 сменились из-за длинного блока «По теме» в моке;
      подпись колонки в мобильной карточке сравнения идёт через `attr(data-label)` и не защищена от
      переноса — на 360–390 помещается.
- [x] 8.5 Партия 5: `prose-section` (тело по H2, колонка ≤ 68ch), `faq-section` (две колонки на
      десктопе, `id="section-faq"`, FAQPage), `cta-section` (кикер `--warm`, dark-панель),
      `lead-section` (форма). Результат: FAQ в две колонки на 1440, вопрос 20/500 и на мобиле,
      кикер `--warm` виден, `#cta` и `#lead` на месте.
      Итог: коммит e86cb8b (`feat(hub): проза, FAQ, CTA и заявка`).
      Компоненты: новый `widgets/prose-section/ProseSection.astro` — `Section id="about"` с `Prose`
      (колонка ≤ 68ch, без текста не рендерится); `faq-section/Faq.astro` → `FaqSection.astro`
      (H2 `hub.faq.title`, подзаголовок `hub.faq.hint`, две независимые колонки с 64rem, первая
      половина пар в левой, `id="section-faq"`); `cta-section/CtaStrip.astro` → `CtaSection.astro`
      (кикер `Eyebrow` из `hub.cta.kicker`, на `.panel--night` цвет `--warm`);
      `lead-section/LeadSection.astro` без изменений: 5 видимых полей name / phone / email /
      telegram / message плюс honeypot. `shared/ui/prose/Prose.astro` стал колонкой без своего
      `<section>`; в `Accordion` вопрос 20px/500 на всех ширинах.
      Реестр: в `src/lib/slots.ts` секция `body` стала `about`, компоненты обновлены во всех
      шаблонах; `hubTailTones({guides, about})` выбирает фоны хвоста. Тоны ru: comparison page ·
      security panel · guides page · about panel · section-faq page · cta night · lead panel;
      en (гайдов нет): comparison page · security panel · about page · section-faq panel ·
      cta night · lead panel.
      Словарь: добавлен `hub.cta.kicker` (ru «Оплата за успешные ответы», en «Pay per successful
      answer»), подключён `hub.faq.hint`; удалены 7 ключей-дублей строк острова и холста:
      `hub.prose.title`, `hub.lead.form_title`, `hub.lead.form_text`, `hub.lead.submit`,
      `hub.lead.contacts_hint`, `hub.lead.success.title`, `hub.demo.hint`.
      Объём текста (слов) на реальном CMS: `#about` ru 336 / en 416 при бюджете 170;
      `#section-faq` 286 / 366 при 380; `#cta` 29 / 36 при 60; `#lead` 35 / 40 при 60.
      Гейты на e86cb8b: typecheck 259 файлов 0/0/0; unit 34 файла / 286 тестов; острова 27 чанков /
      27,1 KB gzip, всего в браузер 232,5 KB gzip; e2e 51 passed; visual 20 passed. Пересняты
      эталоны `assistant`, `assistant-telegram`, `blog-kak-zapustit-bota-v-telegram` на 390 /
      768 / 1024 / 1440.
      Отклонения: `#about` вдвое больше бюджета — тело страницы 28 в CMS содержит четыре
      прозаических H2 («Что это», «Каналы», «Ниши», «Что мы не обещаем») вместо двух по
      `design.md:228`; правка — контент CMS, не код. `Faq.astro` → `FaqSection.astro` git записал
      как delete + create (сходство 33%). Тоны хвоста считаются только на хабе. Моковый CMS даёт
      2 пары FAQ, реальные 12 пар проверены отдельными снимками. Ключи `hub.lead.again`,
      `hub.lead.sending`, `hub.register.*`, `hub.errors.*` пока не используются — отдельная
      партия.
- [x] 8.6 Условные секции: `pricing-section`, `testimonials-section` рендерятся только при непустых
      данных, иначе отсутствуют в HTML без пустых обёрток. Результат: `grep -c "section-pricing"`
      на текущих данных = 0.
      Итог: коммиты 56e690b (`feat(hub): условные секции тарифов и отзывов`) и 77b7af4
      (`fix(hub): призыв в карточке тарифа и отступ отзывов`).
      Данные: `src/lib/api` — тип `Plan` и `plans()` → `GET /api/v1/pay/plans` (ответ без `meta`
      принимается); `src/lib/server/cms.ts` — `getPlans()` с тегом кэша `list:plans`;
      `src/lib/content/plans.ts` (`price_minor` → `priceMinor`, `interval` → `period`),
      `src/lib/content/testimonials.ts` (только `published`, своя локаль, `consent === true`,
      непустые `author`/`quote`), `src/lib/content/optional.ts` (`ApiError` → пустой список,
      прочие ошибки пробрасываются); `src/components/templates/data.ts` — `loadPlans()`
      (ссылка на панель), `loadTestimonials(locale)`.
      Компоненты: `widgets/pricing-section/Pricing.astro` → `PricingSection.astro`,
      `widgets/testimonials-section/Testimonials.astro` → `TestimonialsSection.astro`; обе секции
      `Section tone="night"`, поэтому цепочка светлых фонов не меняется; без данных секции нет
      в HTML. `entities/plan-card/PlanCard.astro` — пропы `priceLabel`, `periodLabel`, обязательный
      `ctaLabel`, `href`, `linkAttrs` (аналитика `data-cta="pricing-<code>"` снаружи сущности),
      цвет текста `--ink` на тёмной секции. Отзывы — `figure` с `blockquote`, автор, роль, ссылка
      на источник `rel="nofollow noopener"`, внутри `Carousel`. `src/shared/lib/money.ts` —
      `formatMoney(minor, currency, locale)`: целые без копеек, дробные с двумя знаками.
      Реестр: `SectionSpec.conditional` в `src/lib/slots.ts`; `testimonials` после `niches`,
      `pricing` после `comparison`; видимость через `hasData`/`visibleSections`.
      Словарь: `hub.pricing.{title,hint,cta}`, `hub.testimonials.{title,hint,carousel,source}`
      в ru и en (cta: ru «Подключить», en «Get started»).
      Тесты: `tests/money.test.ts`, `tests/hub-offers.test.ts`,
      `tests/e2e/conditional-sections.spec.ts` (6 сценариев: пусто ru/en, порядок с фикстурами,
      формат цены и один отзыв на en, `card_click` по тарифу, без горизонтальной прокрутки
      на 390); мок `tests/e2e/mock-api.mjs` — коллекция `testimonials` (пустая по умолчанию),
      фикстуры 2 тарифа + 4 отзыва через `POST /__fixtures`.
      Живые данные: `pay/plans` → `{"data":[]}`, коллекция `testimonials` (id 34) — 0 записей;
      на собранном сервере `section-pricing` = 0, `section-testimonials` = 0.
      Гейты на 77b7af4: typecheck 266 файлов 0/0/0; unit 36 файлов / 303 теста; острова 27 чанков /
      27,1 KB gzip, всего 232,5 KB; e2e 57 passed; visual 20 passed, эталоны не переснимались.
      Отклонения и открытое: (1) тег коллекции не сбрасывает HTML хаба — когда появятся тарифы
      или отзывы, хаб обновится только после ревалидации путей (`paths` в вебхуке CMS или ручной
      сброс), решение не принято; (2) примечание сравнения `hub.comparison.note` («Отзывов и
      кейсов с цифрами мы не публикуем, пока их нет…») противоречит секции отзывов, когда она
      появится, — скрывать примечание при непустых отзывах отдельной правкой; (3) в `design.md`
      нет строки инвентаря для карточки отзыва — разметка отзыва живёт внутри виджета.
- [x] 8.7 Порядок и реестр: `TEMPLATE_SECTIONS.hub` и `LandingHub.astro` совпадают по составу и
      порядку, тест `tests/templates-slots.test.ts` обновлён на 16 секций. Результат: порядок из
      `design.md` «Карта секций» воспроизводится в HTML.
      Итог: коммит bd50b5f (`test(hub): реестр и разметка хаба совпадают`).
      Тест: `tests/templates-slots.test.ts` (+59) — состав и порядок `TEMPLATE_SECTIONS.hub`
      сверяются с разметкой `LandingHub.astro`.
      Порядок хаба: hero → stats → problem → channels → features → steps → demo → scenarios →
      niches → [testimonials] → comparison → [pricing] → security → guides → about → section-faq →
      cta → lead; ru 16 безусловных, en 15 (без `guides`), плюс до двух условных.

Проверки: `pnpm test`, `flock /tmp/aicraft-e2e.lock pnpm test:e2e`,
`flock /tmp/aicraft-e2e.lock pnpm build`; на каждой партии — `test:visual` по 390 и 1440.

## 9. SEO

- [x] 9.1 Проверить head: `title` 50–60, `description` 140–160, один H1 с главным ключом, H2/H3 без
      пропусков, canonical, `robots index, follow`, OG 1200×630, `twitter:card`, hreflang ru/en/
      x-default. Результат: длины в пределах, H1 ровно один, пропусков уровней нет.
      Итог: коммиты 2677f9a (`feat(seo): размеры OG, пороги длин и хаб без хлебных крошек`) и
      4629764 (`fix(seo): таймаут и кэш промаха при чтении размера OG`).
      `src/lib/server/og-image.ts`: размеры OG-картинки читаются сервером по первым 4 КБ через
      `Range` (`OG_IMAGE_HEAD_BYTES = 4096`), `og:image:width/height/type` печатаются только при
      известном размере; `OG_IMAGE_TIMEOUT_MS = 1500`, промах кешируется на час.
      `src/shared/seo/validate/validate.ts`: пороги title 50–60, description 140–160, предупреждение,
      если OG не 1200×630.
      CMS: медиа 212 (OG 1200×630 JPEG 48 672 Б) в `og_image` страниц 28/29; заголовки 28/29
      «ИИ-агенты для бизнеса» / «AI agents for business»; title 56 / 59 знаков, description 154 / 157.
      Отклонение: `og:image:alt` не выводится — в CMS нет поля.
- [x] 9.2 JSON-LD: `Organization` (без пустых полей), `WebSite`, `SoftwareApplication`, `FAQPage`;
      `BreadcrumbList` только на вложенных страницах; `Offer`/`Review`/`AggregateRating` не выводятся.
      Результат: Rich Results Test и валидатор Яндекса без ошибок.
      Итог: валидатор schema.org — 0 ошибок / 0 предупреждений; состав JSON-LD собирают
      `src/components/templates/seo.ts` и `src/shared/seo/json-ld/jsonld.ts`. Хаб остался без
      `BreadcrumbList`: одноэлементных хлебных крошек в разметке нет (2677f9a).
- [x] 9.3 Проверить исходник без JS: `curl -s $SITE_URL/assistant` содержит H1, текст всех секций,
      FAQ, ссылки навигации и JSON-LD (3a148809). Результат: `grep -c "FAQPage"` = 1, тексты ответов
      в HTML, острова не дорисовывают контент.
      Итог: коммит c9b777d (`test(seo): сырой HTML хаба и карта сайта`) — `tests/e2e/seo.spec.ts`
      проверяет сырой HTML, JSON-LD, мета-теги и sitemap.
      Отклонения: подзаголовок хаба берётся из словаря `hub.hero.subtitle`
      (`src/components/templates/LandingHub.astro`), а не из первой строки тела страницы CMS;
      проверка на живом API — вручную, e2e только на моке.
- [x] 9.4 `sitemap-rebuild` после наполнения, хаб в `sitemap-ru.xml` и `sitemap-en.xml`, `robots.txt`
      ссылается на карту. Результат: `curl -s $SITE_URL/sitemap-ru.xml | grep assistant` находит адрес.
      Итог: `sitemap_rebuild` — succeeded; карту покрывает `tests/e2e/seo.spec.ts` (c9b777d).

Проверки: `pnpm test`, `pnpm exec vitest run tests/seo-hub.test.ts`, `curl` по собранному серверу.

## 10. Аналитика и согласие

- [x] 10.1 Заменить три события (`page.view`, `cta.click`, `form.start`) на цели из таблицы
      «Аналитика»: `cta_click_hero|header|section|cta`, `form_submit_contact`, `popup_open`,
      `prompt_submit`, `demo_start`, `faq_open`, `tel_click`, `mailto_click`, `messenger_click`,
      `scroll_depth_50|90`, `cookie_accept|settings`. Результат: в Метрике в режиме отладки видны
      цели с одинаковыми именами на всех точках входа.
      Итог: коммиты 246e0df (`feat(analytics): попап из prompt, карточки постов и Secure у cookie`)
      и b84fdad (`test(analytics): цели, согласие и отказ сбора`).
      `popup_open` уходит с `intent: 'prompt'` и регионом, когда попап открыт из поля ввода;
      `post-`/`related-` → `card_click` с `section` и `slug`; `max.ru` добавлен в `MESSENGER_HOSTS`
      (`src/shared/lib/analytics.ts`). Имена целей закреплены юнит-тестами (b84fdad).
      Отклонения: `tel_click`/`mailto_click`/`messenger_click` покрыты только тестами — контактов
      на сайте нет, карточка компании в CMS пустая; ручная проверка Метрики в режиме отладки
      невозможна — нет ID счётчика.
- [x] 10.2 Счётчики Метрики и GA ставятся только после согласия на cookie, платформа отдаёт ID через
      `analytics/config`; до согласия запросов к `mc.yandex.ru` и `googletagmanager.com` нет
      (a5fcaec7). Результат: Network до согласия чист, после — счётчик один.
      Итог: коммиты b84fdad (два острова согласия дают по одному скрипту Метрики и GA) и aea8aed
      (`test(e2e): счётчики по вьюпортам и метка перехода в заявку`).
      e2e на 390 и 1440: до «Принять» запросов счётчиков ноль, после — по одному, с `async`.
- [x] 10.3 UTM: cookie `aicraft_attribution` → заголовок `X-Attribution` → заявка. Результат:
      тестовая заявка с `?utm_source=test` приходит с меткой.
      Итог: коммиты 246e0df (`Secure` у cookie на https), aea8aed (`?utm_source=test` →
      `X-Attribution` в заявке) и 82f41a6 (`fix(analytics): Secure у метки перехода за прокси`) —
      `secureCookie()` в `src/middleware.ts`: https в `context.url`, первый `X-Forwarded-Proto=https`
      или https `SITE` при нелокальном `Host` (loopback остаётся без `Secure`).
- [x] 10.4 Проверить, что аналитика не блокирует рендер: скрипты `async`, события не влияют на
      отправку формы при сетевой ошибке. Результат: отказ `/api/collect` не ломает форму и навигацию.
      Итог: коммиты b84fdad (`/api/collect`: нечитаемое тело, мусор и сбой бэкенда → 202) и aea8aed
      (abort `/api/collect` не ломает форму и навигацию).
      Гейты после стадии: typecheck 270 файлов 0 ошибок; unit 38 файлов / 333 теста; e2e 68 passed;
      острова 27 чанков / 27,3 KB gzip.

Проверки: `pnpm test` (юнит на цели), ручная проверка Метрики в режиме отладки, Network на 390 и 1440.

## 11. Пороги Lighthouse и бюджеты

- [x] 11.1 `scripts/lighthouse.mjs`: категории `performance`, `accessibility`, `best-practices`, `seo`;
      пороги performance ≥ 0.9, accessibility ≥ 0.95, best-practices ≥ 0.95, seo = 1, LCP ≤ 2.5 с,
      CLS ≤ 0.1, TBT ≤ 200 мс; три прогона на URL, mobile-профиль (91fed30b). Результат: скрипт
      падает на искусственно заниженном пороге, вывод печатает все семь значений.
      Итог: коммит 50b2448 (`feat(perf): явный mobile-профиль Lighthouse и имена чанков при
      превышении бюджета`). Профиль передаётся явно (`scripts/lighthouse.mjs:27-32`):
      `formFactor: 'mobile'`, `screenEmulation` из `screenEmulationMetrics.mobile`,
      `throttlingMethod: 'simulate'`, `throttling.mobileSlow4G`; последние три — из
      `lighthouse/core/config/constants.js` (импорт там же, `:5`). Профиль печатается из
      `result.lhr.configSettings` (`:109-115,157`). Пороги — `THRESHOLDS` (`:14-22`) через env
      `LH_MIN_PERFORMANCE` 0.9, `LH_MIN_ACCESSIBILITY` 0.95, `LH_MIN_BEST_PRACTICES` 0.95,
      `LH_MIN_SEO` 1, `LH_MAX_LCP` 2.5, `LH_MAX_CLS` 0.1, `LH_MAX_TBT` 200; `LH_RUNS` по умолчанию 3
      (`:11`), в зачёт идёт медиана трёх (`:63-67,162-171`).
      Негативная проверка: `LH_MIN_PERFORMANCE=1.01` — код выхода 1, все семь значений в выводе.
      Отклонения: `pnpm lhci` — собственный скрипт на пакете `lighthouse` 13.8.0, а не `@lhci/cli`
      (в зависимостях его нет): медианная агрегация повторяет Lighthouse CI, конфига assertions и
      выгрузки отчётов нет. Глубокий импорт `lighthouse/core/config/constants.js` работает, потому
      что у пакета нет `exports`-map (`node_modules/lighthouse/package.json`), — при мажорном
      обновлении lighthouse он сломается первым.
- [x] 11.2 Бюджеты веса: JS первого экрана ≤ 70 КБ gzip, CSS ≤ 50 КБ, первый экран ≤ 500 КБ,
      шрифтов ≤ 2; проверка добавляется в `scripts/check-islands.mjs` или отдельным скриптом с
      выводом чисел (fc54bcad). Результат: превышение валит проверку с указанием чанка.
      Итог: гейт переписан на браузерный замер (5faeb16): профили 390×844 (mobile, DSF 3) и 1440×900
      (`scripts/check-budget.mjs:22-25`), ожидание `load` плюс 3 с тишины сети (`BUDGET_SETTLE_MS`
      3000, `:12-13`), gzip level 9 (`:42`), в JS — все ответы `script` и инлайн кроме
      `application/ld+json` (`:71-75`, `:165-180`), в зачёт худший профиль (`:215`); лимиты — env с
      умолчаниями (`:6-10`): JS 70 КБ, CSS 50 КБ, экран 500 КБ, шрифтов 2, страница `/assistant`;
      чанк 15 КБ gzip — константа (`:11`) для групп «острова» и «прочее» (`:279-283`), `demo`,
      `motion`, `runtime` исключены (`:27-31`); превышение валит прогон с именем файла и топ-5
      тяжёлых чанков (`:16`, `:190-202`).
      Прежний гейт считал только острова — 27,3 КБ (`tasks.md:626`): весь JS первого экрана был
      94,4 / 95,3 КБ на 390 и 1440 при бюджете 70 (рантайм React около 64 КБ, gsap). После 1538d91
      (gsap убран, появление и счётчики на IntersectionObserver и CSS, lenis по первому
      взаимодействию) — 91,5 / 92,4 КБ; после островов без React (29ff316, 0de6797, 129ff71 —
      модалки по первому клику, 0cefe2b, e6519e4) и фолбэка с прогревом модалок (8a51502,
      c88ae38) — 16,0 / 16,0 КБ.
      `pnpm check:budget`: JS 16,0 / 70, CSS 16,6 / 50, экран 115,7 / 500, шрифтов 2 на 390 и 1440 —
      восемь строк pass, код выхода 0 (группы: прочее 11,7, инлайн 4,3, остальные 0,0).
      `pnpm check:islands`: 27 чанков, 25,5 КБ gzip, максимум 3,2 КБ, всего 186,3 КБ, код выхода 0.
      Отклонения: замер PageSpeed Insights mobile по опубликованному URL и скрин в `docs/` не
      сделаны — ветка не выкачена, замер локальный (lighthouse mobile slow 4G и браузерный гейт);
      PSI после выката; React по клику на CTA (около 65 КБ) — вне первого экрана; мобильный
      демо-холст не гидрируется намеренно — плеер скрыт ниже 48rem (`DemoSection.astro:30,67-83`).
- [x] 11.3 Прогнать `flock /tmp/aicraft-e2e.lock pnpm lhci` по `/assistant`, `/assistant/telegram`,
      посту; записать значения в задачу. Результат: все пороги пройдены, отклонения — с причиной.
      Итог: последний прогон, отчёты `.lighthouse/*-{1,2,3}.json`; ниже медиана трёх замеров на URL,
      в каждом файле `configSettings.formFactor` = mobile, ширина эмуляции 412 px,
      `throttlingMethod` = simulate.
      `/assistant` — performance 1,00, accessibility 1,00, best-practices 1,00, seo 1,00, LCP 0,80 с,
      CLS 0,002, TBT 0 мс. `/assistant/telegram` — 1,00 / 1,00 / 1,00 / 1,00, LCP 0,79 с, CLS 0,002,
      TBT 0 мс. Пост гайда — performance 0,99, accessibility 1,00, best-practices 1,00, seo 1,00,
      LCP 1,95 с, CLS 0,000, TBT 0 мс. Семь порогов пройдены на всех трёх URL.
      Отклонение: у поста один замер из трёх дал performance 0,97 и LCP 2,55 с — порог не нарушен,
      потому что за порог берётся медиана, а не отдельный прогон.
- [x] 11.4 Проверить CLS от новых секций и островов (счётчики, sticky-бар, cookie-баннер).
      Результат: CLS ≤ 0.1 на 390 и 1440 в трёх прогонах.
      Итог: `flock /tmp/aicraft-e2e.lock pnpm check:cls` (скрипт сам собирает приложение) — 390×844
      прогоны 0,000 / 0,000 / 0,000, худший 0,000, pass; 1440×900 — 0,000 / 0,000 / 0,000, худший
      0,000, pass. Сценарий (`scripts/check-cls.mjs:41-58`): холодный заход, прокрутка на 1400 px,
      прокрутка до конца, «Принять» в cookie-плашке, возврат наверх; наблюдатель `layout-shift`
      пропускает `hadRecentInput` (`:19-28`). В прогоне плашка cookie показана, счётчики после
      согласия подняты (`:60`), sticky-бар есть на 390 и отсутствует на 1440 (`:49,88`).
      Отклонения: меряется только `/assistant` (`CLS_PATH`, `:5`) — пост и `/assistant/telegram`
      этой проверкой не покрыты; ширин две (390×844 и 1440×900, `:11-14`); порог сравнивается
      с худшим из трёх прогонов, а не с медианой (`:79-80`).

Проверки: `flock /tmp/aicraft-e2e.lock pnpm lhci`, `flock /tmp/aicraft-e2e.lock pnpm build &&
pnpm check:islands`.

## 12. e2e и визуальные эталоны

- [x] 12.1 Обновить контракты тестов под 16 секций: `tests/templates-slots.test.ts:212-235` —
      порядок реестра; `:237` — 16 безусловных секций; `:262-292` — условные на своих местах и
      разметка хаба; `tests/e2e/funnel.spec.ts:20,23-25` — H1 и переход в канал;
      `tests/e2e/prompt.spec.ts:44-52` — AI-ввод без JS ведёт к `#lead`. Результат: 21 юнит и
      4 e2e зелёные, реестр хаба даёт 18 секций, из них 16 безусловных.
      Итог: коммит bd50b5f сверяет порядок реестра с разметкой `LandingHub.astro` и считает 16/18;
      prompt card и отправка без JS — fd00b49. Отклонение: строки `:185-197` и `:16-24` устарели.
- [x] 12.2 Формы: `tests/e2e/leads.spec.ts:18-30` (отправка из подвала), `:33-48` (попап «В лист
      ожидания» в `#cta`), `:51-63` (honeypot), `:66-78` (429 и Retry-After) — зелёные без изменения
      ожиданий. Результат: 4 e2e зелёные, `git diff main -- tests/e2e/leads.spec.ts` пуст.
      Итог: `lead:footer:hub` — `data-form` формы `#lead` хаба (`src/features/lead-form/LeadForm.tsx:174`),
      его проверяет юнит `tests/islands-lead-form.test.tsx:56`, а e2e на `:30` ждёт тело
      `{ phone, source: 'footer' }`. Отклонение: `:18-19` — место проверки юнита, не e2e;
      `data-cta` попап не использует, кнопка ищется по имени внутри `#cta`.
- [x] 12.3 Reveal и edge-cases: `tests/e2e/reveal.spec.ts:37-58,60-74,76-84` (видимость после
      прокрутки, упавший чанк gsap, SSR без JS), `tests/e2e/edge-cases.spec.ts:45-49,69-83`
      (EN-редирект, reduce без чанков) — зелёные. Результат: 9 e2e зелёные.
      Итог: reveal закрыт e50ea41; edge-cases — b029d62 заменил `glass-panel` на `card-light` (`:23`),
      03314ac убрал проверки 301 для `/en/assistant` (`main:50-53`): в мок добавили `assistant-en`.
      Отклонение: reduce в edge-cases, не в reveal; строки `:37-46,66-81` и `:45-53,74-89` устарели.
- [x] 12.4 Визуальная регрессия: `tests/visual/pages.spec.ts` и эталоны
      `tests/visual/__screenshots__/{390,768,1024,1440}/`; кадр `#demo` и кадр секции `#comparison`
      добавлены в `tests/visual/sections.spec.ts`. Результат: `pnpm test:visual` — 20 снимков зелёные
      два прогона подряд.
      Итог: 20 PNG — 5 кадров (assistant, assistant-telegram, blog-kak-zapustit-bota-v-telegram,
      `#demo`, `#comparison`) × 4 ширины 390/768/1024/1440 (`playwright.visual.config.ts:30-33`).
      Пересъёмка после правок: 7cad6a0 — 12 PNG после целей нажатия, 33852d7 — 12 PNG после правки
      текстов, 7af1c44 — 7 PNG после ключа «бот онлайн».
      Отклонение: в плане 14 снимков, фактически 20 — кадры секций снимаются на каждой ширине;
      эталоны обновлялись тремя коммитами по мере правок, а не одним после приёмки.
- [x] 12.5 Проверить горизонтальный скролл и цели нажатия на 360/390/768/1024/1440 для `/assistant`.
      Результат: `scrollWidth === innerWidth`, целей < 44×44 нет.
      Итог: `tests/e2e/layout.spec.ts:330-334` — пять ширин, цели меряются вверху и после прокрутки.
      До правки 2 нарушения на каждой ширине (`a.feature__link` 131×28 и `a.comparison__link` 285×26
      на 1440), после 7587fb6 — 0: `min-height: 2.75rem` в `src/entities/feature/FeatureCard.astro`
      и `src/widgets/comparison-section/ComparisonSection.astro`.
      Отклонение: inline-ссылки в абзацах (`p a`, `li p a`) из проверки исключены — 44×44 для них
      ломает набор строки.

Проверки: `flock /tmp/aicraft-e2e.lock pnpm test:e2e`,
`flock /tmp/aicraft-e2e.lock pnpm test:visual:update`, затем `pnpm test:visual`.

## 13. Приёмка

- [x] 13.1 Функциональная проверка: все ссылки, якоря и соцсети отвечают 200; тестовая заявка из
      каждой формы доходит до платформы; в консоли браузера нет ошибок (8f5c2686). Результат:
      отчёт со списком проверенных адресов и статусов.
      Итог: e50e756 — `scripts/check-links.mjs` и `pnpm check:links`: внутренних 22, внешних 4,
      не-2xx 0; `tests/e2e/links.spec.ts` — якоря и внутренние адреса отвечают 200, консоль без
      ошибок и `pageerror` на 390 и 1440; `tests/e2e/leads.spec.ts` — заявка из формы `#lead`
      (`source: 'hub'`, honeypot `website`).
      Исключение: `https://assist.w1do.ru` в `OFFLINE_HOSTS` (`scripts/check-links.mjs:12-14`) —
      панель не развёрнута на хосте (самоподписанный сертификат Traefik, по HTTP 404), причина
      печатается в отчёте. Решение владельца: развернуть панель или сменить `PANEL_URL` по
      умолчанию (`astro.config.mjs:38`).
- [x] 13.2 Доступность: axe по `/assistant` на 390 и 1440, клавиатурный обход, focus-visible на
      светлом и тёмном, модалка и меню, `<details>` FAQ. Результат: 0 нарушений `color-contrast`,
      `aria-*`, `focus-order`.
      Итог: 1e03063 — `@axe-core/playwright` и `tests/e2e/a11y.spec.ts`: axe на `/assistant` и
      `/en/assistant` на 390 и 1440 (теги wcag2a/wcag2aa/wcag21aa/best-practice, нарушения == []),
      обход Tab на 1440, Esc и возврат фокуса в попапе заявки (`/assistant/max`, 390), FAQ
      `<details>` по Enter и Space на 1440; меню — `tests/e2e/menu.spec.ts`.
      База: 1 правило / 1 узел во всех четырёх прогонах — `empty-table-header`
      (`.comparison-table__corner`); исправлено в 9845e48 sr-only подписью угловой ячейки
      («Критерий»/«Criterion», `hub.comparison.corner`) — 0. Палитру и токены не меняли, правила
      контраста не отключали.
      Ограничение: axe проверяет страницу в покое, без открытых модалок и меню; их закрывают
      отдельные проверки клавиатуры.
- [x] 13.3 Проверить, что в текстах нет выдуманных отзывов, клиентов, цифр, наград и прессы
      (820f7d9c), нет штампов и канцелярита (27c8c499), нет переспама ключами (d58d8fdd).
      Результат: чек-лист по каждой секции, найденные места исправлены в CMS, а не в коде.
      Итог: в CMS 16 правок записей коллекций, пост 126 и тела страниц 28 `assistant` / 29
      `assistant-en`, снимки до/после сохранены. Убраны обещания модерации и проверки ответов —
      вместо них ответ по базе знаний и запасной ответ. Пустые коллекции (testimonials, cases,
      clients, team, awards, press) не наполнялись, планов 0.
      Репозиторий: b87c0d6 — правки 11–12 ключей словаря на локаль (`hub.ru.json`, `hub.en.json`)
      и 7 строк островов (`src/shared/lib/i18n.ts`), карточки `#security` перестроены вокруг базы
      знаний и запасного ответа; 9daa252 — ключ «бот онлайн» в H2 `#demo` по
      `docs/seo/landing-keymap-assistant.md:60` с e2e-проверкой, снята непроверяемая гарантия
      «своих советов ассистент не даёт»; 1bfa283 — лид карточки гайда режется по границе слова
      (`CARD_LEAD_LIMIT = 240`, `src/lib/slots.ts:743`); эталоны 33852d7 и 7af1c44.
      Отклонение: «исправлены в CMS, а не в коде» выполнено частично — заголовки секций, подписи и
      строки островов по design.md принадлежат репозиторию, поэтому правились в словаре; h1, лид,
      проза, FAQ и карточки — в CMS.

Гейты после правок 12.4–13.3: typecheck 276 файлов, 0 ошибок; unit 38 файлов / 335 тестов;
build + `pnpm check:islands` 27 чанков / 27,3 KB gzip; `pnpm test:e2e` 88 passed;
`pnpm test:visual` 20 passed дважды; `check:budget` JS 27,3 / 70, CSS 16,6 / 50, первый экран
235,6 / 500, шрифтов 2; `check:cls` 390 и 1440 — 0,000; `pnpm lhci` `/assistant` 1,00 по
четырём категориям, LCP 0,80 с, CLS 0,002.

- [x] 13.4 Самопроверка дифа: `git diff --cached -U0 | grep '^+'` — без комментариев, эмодзи,
      подавлений `@ts-ignore`, служебных файлов; сообщение коммита без трейлеров (958b8a05).
      Результат: grep пуст, `git log -1 --format=%B` чистый.
      Итог: проверено по `527c5d4..HEAD` четырьмя выборками. Добавленные строки кода
      (`*.ts`, `*.tsx`, `*.astro`, `*.mjs`, `*.js`, `*.css`) на `^\+\s*(//|/\*|\*|<!--)` дают пять
      строк `// @vitest-environment jsdom` — это функциональные директивы тестов, других нет;
      `/// <reference types="astro/client" />` и `#!/usr/bin/env node` в диффе не появились.
      `@ts-(ignore|expect-error|nocheck)` и `eslint-disable` по всем файлам — одна строка, и это
      текст самой задачи 13.4 в `tasks.md`, в коде пусто.
      `git log 527c5d4..HEAD --format=%B | grep -niE 'co-authored|generated with|claude|anthropic'` —
      пусто. `git ls-files | grep -ciE 'memory|handoff'` — 0: правила `.memory/*` и
      `!.memory/annotations.json` сняты из `.gitignore`, `.memory/` и `.memoryignore` ушли в
      `.git/info/exclude` (42fe797) и на диске без индекса.
- [x] 13.5 Отчёт владельцу: изменённые файлы, число секций и компонентов по слоям, пройденные
      проверки, открытые вопросы (реквизиты, условные секции, кластеры). Результат: отчёт в задаче
      трекера, решение по каждой открытой позиции зафиксировано.
      Итог: отчёт отправлен сообщением #892 в задачу трекера #61 (проект 16), статус задачи не
      менялся — остаётся в inbox. Вошло: 143 коммита `main..4fa7ea1` (после маркера 13.3
      `a4e92bd` — 27), `git diff --stat main...HEAD` — 502 файла, +24 971 / −4 077; по каталогам
      src 255, openspec 102, tests 79, public 36, scripts 9, docs 4, корень 16, .github 1.
      Состав по слоям: 86 папок-компонентов (shared/ui 31, shared/seo 1 компонент, entities 12,
      features 17, widgets 25); секций хаба 18 — 16 безусловных и 2 условных (`testimonials`,
      `pricing`), `src/lib/slots.ts:533–570`. Проверки сняты на 54fa49d: typecheck 304 файла,
      unit 42 файла / 373 теста, build + `check:islands` 27 чанков / 25,9 KB gzip, e2e 92 passed,
      visual 20 passed, `check:budget` JS 16,0 / 70, первый экран 123,6 / 500, `check:cls` 0,000.
      Решения владельца: фон секций и иконки карточек из `landing-decor`/`backup-landing-decor`
      не переносить; иконка тест-чата — галочка вместо щита (54fa49d); push, PR и выкат пока не
      делать. По FSD-миграции с удалением `src/components/templates`, условным секциям и
      коллекциям CMS, реквизитам, ключу SerpAPI и сверке 9 групп каталога зафиксировано умолчание
      спеки, ожидается ответ владельца в задаче #61.
- [x] 13.6 Отдельным коммитом после приёмки: обновление `ARCHITECTURE.md` (FSD-слои, состав секций)
      и `README.md` (команды проверок, пороги). Результат: документы описывают фактическое состояние.
      Итог: коммит e9c2f71 — пять файлов, +790/−212. `README.md`: стек, быстрый старт, таблица
      14 команд, пороги скриптов (performance ≥ 0,9, accessibility и best-practices ≥ 0,95, seo = 1,
      LCP ≤ 2,5 с, CLS ≤ 0,1, TBT ≤ 200 мс, бюджеты веса, чанк острова ≤ 15 КБ), деплой.
      `ARCHITECTURE.md`: окружение, сервисы compose, образ и сборка, потоки данных, внешние API,
      переменные окружения, оформление, тесты, производительность с текущим замером островов,
      выкат, маркеры после выката. `STRUCTURE.md` — дерево с назначением: корень, `src` по слоям
      (`shared/ui` 29 папок, `widgets` 25, `features` 17, `entities` 12, `components/templates`,
      `lib`, `pages`, `layouts`, `middleware.ts`, `styles`), `scripts`, `tests`, `docs`.
      `MAP.md` — точки входа, сценарии, порядок 18 секций хаба из 16 безусловных, данные;
      `docs/sitemap.md` — основные и динамические разделы, сборка `sitemap.xml`, `robots.txt`.
      Отклонение: состав и порядок секций хаба описаны в новом `MAP.md`, в `ARCHITECTURE.md` этого
      раздела нет; mobile-профиль `pnpm lhci` в документах не назван — профиль появился в
      `scripts/lighthouse.mjs` позже (50b2448), README фиксирует число прогонов и пороги.
