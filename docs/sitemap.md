# Карта страниц и sitemap

Адреса, заголовки и кластеры ключей сайта `aicraft.agency`. Title и H1 хаба и правовых страниц
берутся из CMS, у записей коллекций и постов — из самой записи; заголовки и подписи рубрик блога —
из `uiText` в `src/lib/slots.ts`, тексты секций и островов — из словаря `src/lib/dictionary`.
Кластеры — из [landing-keymap-assistant.md](seo/landing-keymap-assistant.md).

## Основные страницы

| URL | Title | H1 | Кластер ключей | Тип | Статус |
| --- | --- | --- | --- | --- | --- |
| `/assistant` | ИИ-агенты для бизнеса: конструктор ассистента в Telegram | ИИ-агенты для бизнеса | ии агенты для бизнеса | хаб-лендинг, 16 безусловных секций | опубликована, `index, follow`, в `sitemap-ru.xml` |
| `/en/assistant` | AI agents for business: an AI assistant builder in Telegram | AI agents for business | ai agents for business | хаб-лендинг, 15 секций (нет гайдов) | опубликована, `index, follow`, в `sitemap-en.xml` |
| `/` | — | — | — | редирект 301 на `/assistant` | `src/pages/index.astro` |
| `/blog` | Блог | Блог | служебная, ключей не таргетирует | лента постов с курсором `?after=` | `index, follow`; в карте, пока есть посты |
| `/en/blog` | Blog | Blog | — | лента постов | 301 на `/blog`, если английских постов нет |
| `/docs/cookies` | Политика cookie | Политика cookie | — | правовая страница из CMS | `noindex, follow`, в карте нет |
| `/en/docs/cookies-en` | Cookie policy | Cookie policy | — | правовая страница из CMS | `noindex, follow`, в карте нет |

Колонка Title — базовый заголовок (`seo.title`, у служебных страниц — словарь). К нему добавляется
«— AiCRAFT», если итог не длиннее 60 знаков (`composeTitle` в `src/shared/seo/meta/meta.ts`);
длинные заголовки хаба выводятся без бренда.

Правовые страницы живут по адресу `/docs/<slug>`: русская — `/docs/cookies`, английская —
`/en/docs/cookies-en`. Другие комбинации локали и слага отдают 404.

## Динамические разделы

Строка-шаблон: подставляется `route_slug` записи или слаг поста.

| URL | Title | H1 | Кластер ключей | Тип | Статус |
| --- | --- | --- | --- | --- | --- |
| `/assistant/<channel>` | `seo_title` записи канала: «ИИ-ассистент в Telegram для бизнеса» | `h1` записи: «ИИ-ассистент в Telegram: отвечает клиентам и собирает заявки» | кластер `#channels` (ии бот, ии тг, ии макс) | лендинг канала: 6 записей, по три адреса `telegram`, `max`, `avito` на локаль | опубликованы, `index, follow`, в карте |
| `/assistant/<niche>` | `seo_title` записи ниши | `h1` записи | ниши из карты `#niches` (ии для бизнеса) | лендинг ниши: 16 записей в коллекции | опубликованы, `index, follow`, в карте |
| `/assistant/features/<feature>` | `seo_title` записи возможности | `h1` записи | возможности из карты `#features` | страница возможности: 12 записей в коллекции | опубликованы, `index, follow`, в карте |
| `/assistant/<channel>/<niche>` | `seo_title` записи связки | `h1` записи | связки из карты `#scenarios` | страница связки «канал × ниша»: 16 записей в коллекции | опубликованы, `index, follow`, в карте |
| `/blog/<category>` | `<название рубрики> — Блог` | название рубрики | служебная | рубрика: `guides`, `niches`, `news` | в карте, пока в рубрике есть посты |
| `/blog/<category>/<slug>` | `seo.title` поста | `title` поста | кластер поста (в карте секций не участвует) | пост блога: 6 опубликованных записей | опубликованы, `index, follow`, в карте |
| `/en/assistant/<channel>`, `/en/assistant/<niche>`, `/en/assistant/features/<feature>`, `/en/assistant/<channel>/<niche>`, `/en/blog/<category>[/<slug>]` | те же правила для английских записей | `h1` записи | — | англоязычные аналоги | только при наличии перевода, иначе 301 на русский адрес |

Записи без перевода ведут себя предсказуемо: `/en/assistant/<slug>` и английские страницы связок и
возможностей отдают 301 на русский адрес (`resolveLandingScope` в
`src/components/templates/data.ts`), а неизвестный слаг — 404 со стилизованной страницей. Сейчас
английских постов нет, поэтому `/en/blog` уводит на `/blog`.

## Служебные адреса

| URL | Назначение | Индексация |
| --- | --- | --- |
| `/sitemap.xml` | индекс карты сайта | не индексируется, ссылка из `robots.txt` |
| `/sitemap-ru.xml`, `/sitemap-en.xml` | карты русских и английских адресов | то же |
| `/robots.txt` | правила обхода | — |
| `/rss.xml`, `/en/rss.xml` | ленты блога | не в карте |
| `/<INDEXNOW_KEY>.txt` | подтверждение ключа IndexNow | не в карте |
| `/healthz` | проверка живости, `ok` | `no-store` |
| `/404`, `/503`, любой неизвестный путь | страницы ошибок в общей теме | `noindex`, `no-store` |
| `/api/lead`, `/api/register`, `/api/collect`, `/api/revalidate` | прокси и вебхук | закрыты `Disallow: /api/` |

## Как собирается `sitemap.xml`

1. `GET /sitemap.xml` — `src/pages/sitemap.xml.ts` отдаёт индекс (`buildSitemapIndex`) с двумя
   адресами: `/sitemap-ru.xml` и `/sitemap-en.xml`, оба абсолютные от `SITE_URL`.
2. `GET /sitemap-ru.xml` и `/sitemap-en.xml` — `src/pages/sitemap-*.xml.ts` вызывают
   `collectSitemap(cmsSitemapSources(), SITE_URL)` из `src/shared/seo/sitemap/sitemap.ts` и
   сериализуют `urlset` через `buildUrlset`.
3. Источники (`src/shared/seo/sources/sources.ts`): коллекции `channels`, `niches`, `combos`,
   `features`, посты блога, рубрики и обе страницы хаба.
4. Что попадает в карту:
   - лендинги хаба — если страница опубликована и `is_index`;
   - записи коллекций — если `status: published`, локаль записи совпадает с картой и у записи есть
     `route_slug` (у связок — `channel` и `niche`);
   - посты — если опубликованы и у поста разрешается рубрика;
   - `/blog` и страницы рубрик — только когда в локали есть хотя бы один пост.
5. Фильтр `recordPasses`: запись проходит, если `validateSeo` не нашёл ошибок и `is_index` истинно.
   Ошибка — это пустой title, пустое description или отсутствие OG-картинки (у записи это `cover`,
   у поста — `seo.og_image` или обложка). Запись без обложки в карту не попадёт, даже если страница
   открывается. Длины title 50–60 и description 140–160 знаков — предупреждения, они в лог, но
   адрес из карты не убирают.
6. Каждый `<url>` получает `loc`, при наличии `lastmod` (дата публикации) и `xhtml:link
   rel="alternate"` для пар локалей; `x-default` указывает на русский адрес. Пары находятся по
   `translation_group`; если перевода нет, альтернатив у адреса не будет.
7. Русская карта — адреса на `SITE_URL` без префикса `/en/`, английская — только с ним.
8. Не попадают в карту: правовые страницы, страницы ошибок, API, RSS, сам sitemap.
9. Если платформа недоступна, карта отвечает 503 с `Retry-After` и `X-Robots-Tag: noindex` вместо
   неполного списка. Успешный ответ кэшируется на час (`Cache-Control: public, max-age=3600`).

После правок контента карту пересобирать не нужно: она строится на каждый запрос из CMS. После
публикации новых адресов отправьте их в IndexNow — это делает вебхук ревалидации
(`POST /api/revalidate`) или вручную `node scripts/indexnow.mjs`.

## `robots.txt`

Файла в `public/` нет — правила отдаёт маршрут `src/pages/robots.txt.ts`:

```text
User-agent: *
Allow: /
Disallow: /api/

Sitemap: https://aicraft.agency/sitemap.xml
```

Адрес карты собирается из `SITE_URL`, ответ кэшируется на час. Отдельных правил для
`Yandex`/`Googlebot` и запретов на служебные страницы нет: закрыт только `/api/`, остальное
регулируется мета-тегом `robots` и `X-Robots-Tag` на страницах ошибок.
