# Ассеты лендинга

Медиа лендинга `/assistant` берутся только со склада media-assets (MCP `assets_search`). Каждый файл
скачан в `public/assets/<секция>/` и лежит в репозитории; хотлинков на склад и на чужие CDN нет.

## Как устроены иконки

- Скачанные SVG — источник правды: `public/assets/**/*.svg`.
- `pnpm icons:build` (`scripts/build-icon-map.mjs`) читает их и собирает
  `src/shared/ui/icon/icons.generated.ts`: имя иконки → `viewBox` и внутренняя разметка. Скрипт
  снимает `width`/`height`, меняет жёсткий чёрный на `currentColor`, проверяет, что внутри нет
  `defs`, `style`, `use` и своих цветов, и падает, если имя встречается дважды.
- `src/shared/ui/icon/Icon.astro` рендерит разметку инлайном: без `<img>`, без CSS-маски, без
  клиентского JS. Геометрия путей совпадает с файлом склада байт в байт, меняется только цвет.
- Размеры проставляет компонент (`width`/`height` = `size`, по умолчанию 24), поэтому сдвига
  макета нет. Иконки декоративные: `aria-hidden="true"` и `focusable="false"`, подпись — только
  через проп `label`.
- Имя иконки — это имя файла без расширения. Публичный API компонента (`name`, `size`, `label`,
  `class`) не менялся.

## Набор

Основной набор — `universal-line` (`style: line-black`, 24×24, контур одной линией, один цвет).
Он покрывает интерфейсные и предметные иконки страницы. Чего в нём нет, берётся из
`smoothproject-medium` (`style: stroke-medium`, тот же контур в 24×24) — это единственный контурный
набор склада с автомобилем, домом, стрелками-шевронами и схемой сценария.

Исключения из основного набора:

| Иконка | Почему не universal-line | Взято из |
| --- | --- | --- |
| `car` | в universal-line автомобиля нет, ближайшее — грузовик доставки | smoothproject-medium, `Vehicle and Transportation/sm-car-sedan-v2.svg` |
| `house` | в universal-line дома нет | smoothproject-medium, `Map and Landmark/sm-home.svg` |
| `contract` | в universal-line нет ни весов, ни договора; для юридической ниши взят подписанный документ | smoothproject-medium, `Folder and Document/sm-document-check.svg` |
| `chevron-left`, `chevron-right`, `chevron-down` | в universal-line шевроны только в квадратной рамке (`Chevron Right sq-fr`), для карусели и селекта нужен голый | smoothproject-medium, `Arrow/sm-chevron-small-*.svg` |
| `scenario` | в universal-line нет схемы сценария | smoothproject-medium, `Generic Icon/sm-timeline-vertical-v1.svg` |
| `handover` | в universal-line есть только одиночный пользователь без передачи | smoothproject-medium, `User and Security/sm-user-circle-arrow-right.svg` |
| `tag` | в universal-line тега нет, а цена тарифа и отрасли в счётчиках — это именно метка | smoothproject-medium, `Generic Icon/sm-label-tag-v1.svg` |

## Иконки

| object_key | исходный url | локальный путь | секция | alt | набор · стиль | преобразование |
| --- | --- | --- | --- | --- | --- | --- |
| `assets/icons/universal/SVG/Line/User Interface/Menu.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FUser%20Interface%2FMenu.svg) | `public/assets/common/menu.svg` | common | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/User Interface/Close.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FUser%20Interface%2FClose.svg) | `public/assets/common/close.svg` | common | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/User Interface/Plus.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FUser%20Interface%2FPlus.svg) | `public/assets/common/plus.svg` | common | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/Arrows/Right Arrow.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FArrows%2FRight%20Arrow.svg) | `public/assets/common/arrow.svg` | common | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/Arrows/Up Arrow.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FArrows%2FUp%20Arrow.svg) | `public/assets/common/arrow-up.svg` | common | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/smoothproject/SVG/Medium Stroke/Arrow/sm-chevron-small-left.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Fsmoothproject%2FSVG%2FMedium%20Stroke%2FArrow%2Fsm-chevron-small-left.svg) | `public/assets/common/chevron-left.svg` | common | декоративная | smoothproject-medium · stroke-medium | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/smoothproject/SVG/Medium Stroke/Arrow/sm-chevron-small-right.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Fsmoothproject%2FSVG%2FMedium%20Stroke%2FArrow%2Fsm-chevron-small-right.svg) | `public/assets/common/chevron-right.svg` | common | декоративная | smoothproject-medium · stroke-medium | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/smoothproject/SVG/Medium Stroke/Arrow/sm-chevron-small-down.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Fsmoothproject%2FSVG%2FMedium%20Stroke%2FArrow%2Fsm-chevron-small-down.svg) | `public/assets/common/chevron-down.svg` | common | декоративная | smoothproject-medium · stroke-medium | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/Media/Play.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FMedia%2FPlay.svg) | `public/assets/common/play.svg` | common | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/User Interface/Attach File.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FUser%20Interface%2FAttach%20File.svg) | `public/assets/common/attach.svg` | common | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/Media/Microphone.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FMedia%2FMicrophone.svg) | `public/assets/common/mic.svg` | common | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/User Interface/Send.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FUser%20Interface%2FSend.svg) | `public/assets/common/send.svg` | common | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/Communication/Chat Text.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FCommunication%2FChat%20Text.svg) | `public/assets/common/channel.svg` | common | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/Navigation and Travel/Flag.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FNavigation%20and%20Travel%2FFlag.svg) | `public/assets/common/step.svg` | common | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/smoothproject/SVG/Medium Stroke/Generic Icon/sm-timeline-vertical-v1.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Fsmoothproject%2FSVG%2FMedium%20Stroke%2FGeneric%20Icon%2Fsm-timeline-vertical-v1.svg) | `public/assets/common/scenario.svg` | common | декоративная | smoothproject-medium · stroke-medium | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/smoothproject/SVG/Medium Stroke/User and Security/sm-user-circle-arrow-right.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Fsmoothproject%2FSVG%2FMedium%20Stroke%2FUser%20and%20Security%2Fsm-user-circle-arrow-right.svg) | `public/assets/common/handover.svg` | common | декоративная | smoothproject-medium · stroke-medium | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/Formatting/List Boxes.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FFormatting%2FList%20Boxes.svg) | `public/assets/common/checklist.svg` | common | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/User Interface/Warning.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FUser%20Interface%2FWarning.svg) | `public/assets/common/warning.svg` | common | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/User Interface/Star.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FUser%20Interface%2FStar.svg) | `public/assets/common/star.svg` | common | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/smoothproject/SVG/Medium Stroke/Generic Icon/sm-label-tag-v1.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Fsmoothproject%2FSVG%2FMedium%20Stroke%2FGeneric%20Icon%2Fsm-label-tag-v1.svg) | `public/assets/common/tag.svg` | common | декоративная | smoothproject-medium · stroke-medium | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/Date and Time/Clock 03.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FDate%20and%20Time%2FClock%2003.svg) | `public/assets/features/clock.svg` | features | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/User Interface/File.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FUser%20Interface%2FFile.svg) | `public/assets/features/document.svg` | features | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/Shopping and Ecommerce/Filter.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FShopping%20and%20Ecommerce%2FFilter.svg) | `public/assets/features/funnel.svg` | features | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/Formatting/List Boxes.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FFormatting%2FList%20Boxes.svg) | `public/assets/features/lead.svg` | features | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/Communication/Chat Dots.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FCommunication%2FChat%20Dots.svg) | `public/assets/security/answer.svg` | security | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/User Interface/Check sq-fr.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FUser%20Interface%2FCheck%20sq-fr.svg) | `public/assets/security/check.svg` | security | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/User Interface/File Upload in-lc.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FUser%20Interface%2FFile%20Upload%20in-lc.svg) | `public/assets/security/upload.svg` | security | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/smoothproject/SVG/Medium Stroke/Vehicle and Transportation/sm-car-sedan-v2.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Fsmoothproject%2FSVG%2FMedium%20Stroke%2FVehicle%20and%20Transportation%2Fsm-car-sedan-v2.svg) | `public/assets/niches/car.svg` | niches | декоративная | smoothproject-medium · stroke-medium | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/Personal Care/Scissors.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FPersonal%20Care%2FScissors.svg) | `public/assets/niches/scissors.svg` | niches | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/Medicine and Health/Stethoscope.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FMedicine%20and%20Health%2FStethoscope.svg) | `public/assets/niches/stethoscope.svg` | niches | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/smoothproject/SVG/Medium Stroke/Map and Landmark/sm-home.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Fsmoothproject%2FSVG%2FMedium%20Stroke%2FMap%20and%20Landmark%2Fsm-home.svg) | `public/assets/niches/house.svg` | niches | декоративная | smoothproject-medium · stroke-medium | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/Design/Pencil.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FDesign%2FPencil.svg) | `public/assets/niches/pencil.svg` | niches | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/Food and Drinks/Fork and Knife.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FFood%20and%20Drinks%2FFork%20and%20Knife.svg) | `public/assets/niches/cutlery.svg` | niches | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/universal/SVG/Line/Sport and Fitness/Dumbbell.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Funiversal%2FSVG%2FLine%2FSport%20and%20Fitness%2FDumbbell.svg) | `public/assets/niches/dumbbell.svg` | niches | декоративная | universal-line · line-black | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |
| `assets/icons/smoothproject/SVG/Medium Stroke/Folder and Document/sm-document-check.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Ficons%2Fsmoothproject%2FSVG%2FMedium%20Stroke%2FFolder%20and%20Document%2Fsm-document-check.svg) | `public/assets/niches/contract.svg` | niches | декоративная | smoothproject-medium · stroke-medium | сняты `width`/`height`, `fill="black"` → `fill="currentColor"` |

## Не со склада

| Объект | Где | Почему |
| --- | --- | --- |
| `SparkLogo.astro`, `public/favicon.svg` | шапка, подвал, вкладка браузера | бренд, не со склада: знак заказчика |
| `src/shared/ui/close-icon/CloseIcon.tsx` | `LeadDialog.tsx`, `RegisterDialog.tsx` | крестик модалок живёт в React-острове: разметка со склада (`common/close.svg`, тот же путь) вложена в JSX, потому что Astro-компонент в остров не попадает, а тянуть весь сгенерированный набор в бандл нельзя. Дает +0.2 КБ gzip на чанк |

## Иллюстрация карточки канала

`src/entities/channel/ChannelCard.astro` раньше рисовала мокап чата инлайновым SVG. Теперь это
HTML/CSS-мокап (как `src/widgets/hero-section/HeroMock.astro`): рамка, шапка, баблы и аватар на
`span`, координаты в процентах от `aspect-ratio: 320 / 132`. Медиа здесь нет, поэтому в таблице
его нет; высота карточки не меняется.

## Карточки без иконок

Остались только карточки с собственной меткой, иконка им не нужна:

| Карточка | Метка вместо иконки |
| --- | --- |
| `entities/channel/ChannelCard.astro` | монограмма канала (`TG`, `MAX`, `AV`, `API`) и мокап переписки |
| `entities/step-item/StepCard.astro` | номер шага в круглом бейдже — он и есть смысл карточки |
| `entities/post-card/PostCard.astro` | обложка, рубрика и дата публикации |
| `entities/faq-item/FaqItem.astro` | `plus` в `details`: раскрытие вопроса |

## Задел на будущее

Основной набор universal-line, стиль `line-black`:

| Нужно | Есть | object_key |
| --- | --- | --- |
| график, рост | да | `assets/icons/universal/SVG/Line/Charts and Graphs/Stacked Column 01 Up.svg` |
| часы, время | да | `assets/icons/universal/SVG/Line/Date and Time/Clock 03.svg` |
| конверт, форма | да | `assets/icons/universal/SVG/Line/Communication/Mail.svg` |
| флаг | да | `assets/icons/universal/SVG/Line/Navigation and Travel/Flag.svg` |
| пропущенная заявка | да, но в smoothproject | `assets/icons/smoothproject/SVG/Medium Stroke/Chat and Communication/sm-phonecall-missed.svg` |
| ракета, запуск | нет в контурных наборах | не решено: `letras/SVG/Rocket.svg` другого стиля |

## Фоны секций

Декоративный слой секции — `src/shared/ui/section-decor/SectionDecor.astro`: `span` с
`aria-hidden`, `position: absolute`, `z-index: -1` и `pointer-events: none`, поэтому макет и
чтение с экрана не меняются. Цвет узора даёт CSS-маска (`background-color` + `mask-image`), файл
служит только фигурой: `mask-composite: intersect` сводит узор с градиентной маской, и рисунок
проявляется в одном углу секции, а не поверх текста. Файлы лежат в `public/assets/decor/` и в
`pnpm icons:build` не попадают. Верхний предел — 6 КБ на файл и 60 КБ на весь набор, за этим
следит `tests/hub-decor.test.ts`.

| object_key | исходный url | локальный путь | секции | байт |
| --- | --- | --- | --- | --- |
| `assets/backgrounds/patternfills/dots.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Fbackgrounds%2Fpatternfills%2Fdots.svg) | `public/assets/decor/dots.svg` | demo, security | 168 |
| `assets/backgrounds/hero-patterns/polka-dots.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Fbackgrounds%2Fhero-patterns%2Fpolka-dots.svg) | `public/assets/decor/polka-dots.svg` | problem, niches, about | 493 |
| `assets/backgrounds/hero-patterns/hexagons.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Fbackgrounds%2Fhero-patterns%2Fhexagons.svg) | `public/assets/decor/hexagons.svg` | features, comparison, cta | 461 |
| `assets/backgrounds/hero-patterns/circuit-board.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Fbackgrounds%2Fhero-patterns%2Fcircuit-board.svg) | `public/assets/decor/circuit.svg` | channels, testimonials, faq | 5273 |
| `assets/backgrounds/grids/grid-dots/grid-dots-01.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Fbackgrounds%2Fgrids%2Fgrid-dots%2Fgrid-dots-01.svg) | `public/assets/decor/grid-dots.svg` | steps, pricing, lead | 5321 |
| `assets/backgrounds/platform/arcs/arcs-04.svg` | [svg](https://n8n.w1do.ru/webhook/assets-file?object_key=assets%2Fbackgrounds%2Fplatform%2Farcs%2Farcs-04.svg) | `public/assets/decor/arcs.svg` | stats, scenarios, guides | 1373 |

Итого 13,1 КБ. Соседние секции узор не повторяют — это тоже проверяет `tests/hub-decor.test.ts`.

## Как обновить

```
curl -sS -G https://n8n.w1do.ru/webhook/assets-file \
  --data-urlencode 'object_key=assets/icons/universal/SVG/Line/User Interface/Plus.svg' \
  -o public/assets/common/plus.svg
pnpm icons:build
```

Новая иконка = файл в `public/assets/<секция>/<имя>.svg` плюс строка в таблице выше. Новый фон =
файл в `public/assets/decor/`, вариант в `SectionDecor.astro` и `decor=` у секции в виджете.
