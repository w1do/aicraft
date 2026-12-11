# Архитектура

## Окружение

Прод: Dokploy `https://deploy.w1do.ru`, проект `AiCraft` → `/production` → compose `aicraft-landing`
(`./docker-compose.yml`), домены `aicraft.agency` и `www.aicraft.agency`, HTTPS Let's Encrypt через Traefik.

## Сервисы compose

| Сервис | Что делает | Порт (expose) | Сеть |
| --- | --- | --- | --- |
| `web` | Astro SSR за `server.mjs` (`node ./server.mjs`), статика и HTML-страницы, sitemap/rss/robots, `/healthz` | 4321 | `dokploy-network` |

Других сервисов нет: база, Redis и фоновые воркеры не нужны. Сборка идёт в образ (`Dockerfile`),
`SITE_URL` передаётся build-аргументом и переменной окружения `web`.

## Переменные окружения `web`

Значения живут только в Dokploy Environment и в vault (проект `CMS`, сервис `AiCraft`).

| Переменная | Назначение |
| --- | --- |
| `SITE_URL` | Публичный origin сайта без пути и слэша на конце |
| `BACKEND_API` | Адрес платформы CMS |
| `BACKEND_API_KEY` | Публичный ключ проекта платформы |
| `PANEL_URL` | Панель, куда уходит посетитель после регистрации |
| `REVALIDATE_SECRET` | Секрет вебхука ревалидации (`X-Revalidate-Secret`) |
| `INDEXNOW_KEY` | Ключ IndexNow, он же имя файла `/<key>.txt` |

## Выкат

`POST /api/compose.deploy {"composeId": …}`; статус — `/api/deployment.allByType?type=compose&id=…`.
Источник — приватный репозиторий `w1do/aicraft`, ветка `main`, GitHub App Dokploy, `autoDeploy` включён.
