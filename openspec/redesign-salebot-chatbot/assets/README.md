# Ассеты change `redesign-salebot-chatbot`

Снимки ориентира `salebot.pro/chat_bot` (2026-12-11, Playwright/Chromium, 1440×900 и 390×844) и
текущего дизайна AiCraft. Только чтение: файлы не удаляются; в коде не используются — это
доказательная база для `design.md`, `tasks.md` и приёмки.

## `reference/` — ориентир (27 файлов)

- `01-desktop-hero.png` — первый экран: пустое поле, H1 40/600 с синим градиентом, CTA 239×56, AI-ввод.
- `03-mobile-hero.png` — тот же экран на 390×844; `02-desktop-full.png` / `04-mobile-full.png` — страница целиком (1440×10681 и 390×13475).
- `10-section-hero.png` — hero отдельным кадром: световое поле и радиальный блик.
- `10-section-capabilities.png` — «Ключевые возможности»: белая панель radius 60, 7 плиток bento.
- `10-section-features.png` — «Все для быстрого старта»: табы слева, мокап ноутбука справа.
- `10-section-why.png` — «Почему выбирают»: акцентная синяя плитка + белые карточки 2×2.
- `10-section-audience.png` — «Кому подходит»: панель radius 60, вертикальная лента чипов 10s.
- `10-section-steps.png` — «Как создать»: 4 белые карточки с бейджами «#1…#4».
- `10-section-stories.png` — «Истории роста»: тёмная панель #0E172C radius 24, 5 кейсов.
- `10-section-clients.png` — «Отзывы»: карусель 424px, аватары 60×60; `10-section-pricing.png` — тарифы 424px, 6 аддонов.
- `10-section-demo.png` — финальный CTA: тёмная панель #010412 radius 60, padding 120.
- `10-section-faq.png` — FAQ: 12 белых аккордеонов на всю ширину 1296, «+» справа.
- `10-section-footer.png` — подвал: 4 колонки, бейджи магазинов, юр-строка и реквизиты.
- `10-section-header.png` / `14-header-sticky.png` — шапка 80px и она же после скролла с тенью.
- `11-desktop-btn-hover.png` / `12-desktop-nav-hover.png` — hover без изменения стилей (анти-паттерн).
- `13-ai-chat-widget.png` — плавающий AI-ввод: pill 660×56, скрепка, микрофон, круглая отправка.
- `20-header-menu-open.png` — дропдаун «Полезное»: панель radius 24 на #F0F2F7.
- `21-modal.png` — модалка 1000×700, radius 16, overlay 70%, таблица сравнения тарифов.
- `22-mobile-menu-open.png` — полноэкранное мобильное меню: крупные пункты, две кнопки.
- `hero-bg_base-intended.webp` — hero-иллюстрация ориентира (в разметке 0×0, не видна).
- `structure.md` — порядок секций, шапка, анимации, характер; `tokens.json` — computed-токены (898 строк).

## `current/` — текущий дизайн AiCraft (63 файла)

- `design-system.md` — токены, примитивы, секции, страницы, тесты (120 строк); `problems.md` — 20 проблем со ссылками на кадры.
- `main-section-*.png` — 13 кадров главной: hero, header, channels, niches, prose, demo, steps,
  faq, cta, lead, footer, модалка регистрации (в кадре секции и во вьюпорте).
- `error-404-*.png`, `error-503-*.png` — страницы ошибок desktop/mobile (hero и full).
- `assistant-*`, `assistant-channel-*`, `assistant-niche-*`, `assistant-combo-*`,
  `assistant-feature-*`, `assistant-channel-waitlist-*` — ассистент, канал, ниша, комбо,
  возможность и лист ожидания (desktop/mobile × hero/full).
- `blog-list-*`, `blog-category-*`, `blog-post-*` — лента блога, рубрика и пост (desktop/mobile).
