/**
 * Переход в панель после регистрации.
 *
 * Токен посетителя передаём во фрагменте (`#token=…`), а не в query: фрагмент
 * не уходит на сервер панели, не попадает в журналы доступа, Referer и в
 * аналитику рефереров — в отличие от `?token=…`. Панель читает его из
 * `location.hash` и сразу стирает через `history.replaceState`.
 */
export function panelRedirectUrl(panelUrl: string, token: string): string {
  const base = panelUrl.replace(/#.*$/, '').replace(/\s+$/, '');
  return `${base}#token=${token}`;
}

/** Адрес панели по умолчанию: совпадает с PANEL_URL из astro.config. */
export const DEFAULT_PANEL_URL = 'https://assist.w1do.ru';
