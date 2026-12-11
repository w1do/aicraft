# Proposal

## Why

Лендинг оформлен в светлой какао-теме по референсу WeblyAI (`openspec/redesign-light-cocoa-weblyai/`):
`src/styles/global.css` держит `--paper-soft #FAF7F3`, `--cocoa-900 #381410`, `--primary #3D0005`,
`--terracotta #D5863E`; в hero — пять doodle-блоков (`Sticker`, `SelectionFrame`, `TrafficPill`,
`HandwrittenTag`, `Figure`) поверх оранжево-песочного `landscape.svg`; ниши, демо, CTA и подвал —
какао-полосы. Пользователь оценил результат как «стремный»: декор читается как случайные наклейки,
пейзаж спорит с какао-палитрой, шапка пустая, у секций один и тот же ритм. Это 20 проблем,
зафиксированных в `assets/current/problems.md`, и они подтверждаются кадрами
`main-section-*.png` (13 кадров в `assets/current/`).

Целевой дизайн-язык — продуктовый лендинг `https://salebot.pro/chat_bot` (снимок:
`assets/reference/`, computed-токены: `assets/reference/tokens.json`, порядок секций:
`assets/reference/structure.md`): фон страницы #F1F5F9, белые full-bleed панели со скруглением
60px, один сильный синий акцент #1A53C6, плоские карточки с тонкой границей, крупная типографика,
тёмные панели #0E172C/#010412, жёлтый #FDB954 только как микро-акцент. Переносим дизайн-язык,
а не контент и не бренд: тексты, логотип, скриншоты продуктов Salebot не копируются.

## What Changes

- Палитра: страница #F1F5F9, белые панели #FFFFFF с радиусом 60px (24–32px на мобильном), текст
  #0E172C/#324258, единственный сильный акцент #1A53C6 (hover #123F9C, active #0E3380), тёмные
  панели #0E172C/#010412, жёлтый #FDB954 — только точки и кикеры на тёмном. Какао-токены,
  `--paper-soft`, `--paper-warm`, `--terracotta*`, `--sand`, `--sticker-*`, `--frame` удаляются.
- Типографика: остаётся self-hosted Onest Variable (кириллица уже подключена); шкала H1 40→64px/600,
  H2 32→44px/600, H3 20–22px/600, body 16px/400, small ≥14px, кикеры-eyebrow 14px/600.
- Примитивы `src/components/ui/`: `Button` (primary/outline/ghost/on-dark, 56/48/44px, radius 12),
  `Card` (light/tint/accent/dark/photo, radius 20, hover-подъём без тени), `Panel` (белая
  full-bleed панель), `Section` (tone page/panel/night), иконочный набор 24×24 вместо doodle.
- Doodle-слой удаляется: `src/components/ui/doodle/{Sticker,SelectionFrame,TrafficPill,HandwrittenTag,
  Figure,Landscape,Arrow,Underline,Cursor}` и `src/assets/doodle/*`; `SparkLogo` остаётся как знак
  бренда и перекрашивается в `--primary`. Правка теста `tests/islands-motion.test.ts` (блок
  «CSS „парение“ стикеров») входит в этап удаления.
- Шапка `src/components/blocks/Header.astro`: 80px, прозрачная над hero → белая с тенью при скролле,
  меню по центру, справа «Войти» (`PANEL_URL`) и существующий CTA; мобильная 60px +
  полноэкранное белое меню с двумя кнопками.
- Hero `Hero.astro`: центрированный H1 с синим градиентом на последних словах, лид, primary +
  outline CTA, тонкий радиальный блик и собственный продуктовый мокап AiCraft (inline SVG);
  `PromptCard.astro` перерабатывается в плавающий AI-ввод по образцу ориентира и сохраняет
  контракт `data-prompt-card`/`textarea`/«Собрать ассистента» и событие `aicraft:prompt`.
- Секции главной переверстываются по приёмам ориентира: каналы — bento из 3 плиток, ниши — белая
  панель radius 60 с декоративной лентой названий, демо — светлая панель со сценарным плеером,
  шаги — 4 нумерованные карточки, FAQ — на всю ширину, CTA — тёмная панель #010412 radius 60,
  подвал — светлый в 4 колонки с юр-строкой. Секции ориентира без данных AiCraft (табы преимуществ,
  истории, отзывы, тарифы) не добавляются.
- Формы: одна визуальная система (поля 48px, плавающие подписи, один стиль ошибок), модалка по
  образцу [`21-modal.png`](assets/reference/21-modal.png); `id`/`name` полей, honeypot `website`, тексты ошибок и API не меняются.
- 404/503 переводятся в общую систему: светлый фон #F1F5F9, знак бренда, белая карточка, primary.
- Движение: reveal fade-up 16px/420ms, hover-подъём 2px, лента 24s с паузой по hover; всё
  отключается при `prefers-reduced-motion`, CLS не растёт, без JS контент виден.
- Тесты: baseline визуальной регрессии пересоздаётся одним коммитом после приёмки; unit (23 файла),
  17 e2e, бюджеты островов 15 КБ gzip, Lighthouse — не ниже текущих 1.0/1.0/1.0.

## Capabilities

### New Capabilities

- `visual-design-system`: палитра и контраст, типографика, кнопки и карточки, панели и шапка,
  hero и AI-ввод, соответствие секций, формы и модалка, движение и a11y, бюджеты и анти-паттерны —
  при неизменных контенте, маршрутах, SEO, аналитике и контрактах API.

### Modified Capabilities

- Нет. `seo-landing-astro` (`openspec/tz-mnogostranichnyi-seo-lending-assistent-na-astro-kontent-i-58/`)
  не меняется: контент и медиа по-прежнему только из API, маршруты, hreflang, JSON-LD,
  sitemap/RSS/IndexNow, `/api/lead|register|collect` и аналитика сохраняются.

## Impact

- Файлы: `src/styles/global.css`; `src/components/blocks/*` (Header, Hero, PromptCard, ChannelCards,
  NicheCards, DemoSection, Prose, Steps, Faq, CtaStrip, LeadSection, Footer, FeaturesGrid,
  PostList, PostToc, RelatedLinks, Breadcrumbs); `src/components/ui/*` (Button, Card, Section,
  Container, Chip, Badge, IconButton, Carousel + новый Icon/Panel/Marquee); удаление
  `src/components/ui/doodle/*` и `src/assets/doodle/*`; `src/components/islands/*`
  (Modal, Field, LeadForm, LeadPopup, RegisterCta, DemoCanvas*); `src/components/ErrorPage.astro`;
  `src/components/templates/*`; `src/lib/slots.ts` (только новые подписи `uiText`);
  `src/layouts/BaseLayout.astro` (theme-color, skip-link); `ARCHITECTURE.md`, `README.md`;
  `tests/islands-motion.test.ts` (удаление блока про стикеры); `tests/visual/__screenshots__/*`
  (12 PNG одним коммитом).
- Подсистемы: серверный рендер секций, React-острова форм, CSS-слой движения, бюджеты островов,
  e2e и визуальная регрессия, Lighthouse.
- Риски: мокап в hero может утяжелить LCP (митигация — inline SVG ≤ 24 КБ, без растра);
  переверстка шапки ломает селекторы e2e (митигация — тексты, href, `data-cta` сохраняются);
  три формы нельзя убирать без правки e2e `leads.spec.ts:18` (вопрос владельцу).

## Non-goals
Новые маршруты, поля CMS и эндпоинты; тёмная тема и переключатель тем; чужие ассеты, логотип
и тексты Salebot; изменение цен и оффера; правка контентных текстов из CMS.
