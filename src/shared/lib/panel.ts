export function panelRedirectUrl(panelUrl: string, token: string): string {
  const base = panelUrl.replace(/#.*$/, '').replace(/\s+$/, '');
  return `${base}#token=${token}`;
}

export const DEFAULT_PANEL_URL = 'https://assist.w1do.ru';
