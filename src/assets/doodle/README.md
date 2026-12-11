# Doodle-ассеты

Источник SVG-декора — библиотека ассетов агентства (MCP `media-assets`, ~15 200 SVG).
Файлы скачаны по `object_key` через `https://n8n.w1do.ru/webhook/assets-file` (HTTP 200) и
оптимизированы локально; брендовые логотипы (Instagram, WhatsApp и пр.) не используются.
Лицензия: библиотека распространяет ассеты как `free_commercial` (свободно для коммерческого
использования); `object_key` сохранён ниже для проверки источника.

## Что и как правилось

Для всех файлов: `svgo` 4 (`multipass`, `floatPrecision: 0`, удалены `title`/`desc`/`metadata`/
`comments`/`editors-ns-data`/`id`/`class`/`width`/`height`), `#000000` → `currentColor`,
прозрачные заливки `rgba(0,0,0,0)` → `none`. Толщина штриха выставлена так, чтобы при размере
по умолчанию получалось ≈ 2px.

| Файл | Роль | Источник (`object_key`) | Правки |
| --- | --- | --- | --- |
| `figure-rocket.svg` | `Figure` rocket | `assets/illustrations/progress-success/SVG/Expanded/Titled/Productivity & Work/Rocket Launch.svg` | svgo: 8.3 КБ → 0.9 КБ, `fill` на корне `currentColor`, жёлтое пламя сведено в моно |
| `figure-megaphone.svg` | `Figure` megaphone | `assets/illustrations/social-media/SVG/Marketing woman megaphone.svg` | svgo: 32 КБ → 7.2 КБ |
| `figure-freelancer.svg` | `Figure` freelancer | `assets/illustrations/social-media/SVG/Copywriting online article writing blogging.svg` | svgo: 64 КБ → 11.3 КБ |
| `figure-cart.svg` | `Figure` cart | `assets/illustrations/social-media/SVG/Ecommerce shopping cart.svg` | svgo: 206 КБ → 18.8 КБ |
| `arrow-right.svg` | `Arrow` right | `assets/decor/hand-drawn/hand-drawn-13.svg` | stroke → `currentColor`, `stroke-width` 4 → 6 |
| `arrow-up-right.svg` | `Arrow` up-right | `assets/decor/hand-drawn/hand-drawn-08.svg` | stroke → `currentColor`, `stroke-width` 4 → 6 |
| `underline.svg` | `Underline` line | `assets/decor/hand-drawn/hand-drawn-22.svg` | stroke → `currentColor`, `stroke-width` 6 → 4 |
| `marker.svg` | `Underline` marker | `assets/decor/hand-drawn/hand-drawn-36.svg` | stroke → `currentColor`, `stroke-opacity` 0.42 → 0.35, `opacity` 0.7 |
| `tag-frame.svg` | `HandwrittenTag` | `assets/decor/hand-drawn/hand-drawn-30.svg` | stroke → `currentColor`, `stroke-width` 3 → 2, `preserveAspectRatio="none"` + `vector-effect="non-scaling-stroke"` (рамка тянется под текст) |
| `landscape.svg` | `Landscape` | опора — `assets/backgrounds/platform/terrain/terrain-03.svg` | перерисован: 4 гребня из точек terrain-03 сглажены кривыми Безье (Catmull-Rom), залиты токенами `--sand`/`--terracotta`, добавлены кофейные зёрна и листья (нарисованы вручную), сверху и снизу растворение в `--paper` через `linearGradient` |

Искра `SparkLogo` и курсор `Cursor` нарисованы вручную в компонентах: подходящей «искры»
в библиотеке нет (только 5-лучевая `Star`, `extrude-star`), а `Pointer Right` — контурная
иконка-указатель, не курсор-рука. Искра повторяет знак `public/favicon.svg` (этап 1).

## Вес

- `landscape.svg` — 6.0 КБ raw / 1.2 КБ gzip.
- Весь SVG-декор hero (искра, пилюля, рамка с пиктограммой, рукописная плашка, стрелка, курсор,
  пейзаж) — 14.8 КБ raw / 5.2 КБ gzip при бюджете 40 КБ / 12 КБ.

Совпадение id градиентов при двух экземплярах `Landscape` на странице исключается пропом `id`:
компонент подставляет `landscape-fade-<id>`.
