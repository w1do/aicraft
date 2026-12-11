/**
 * Атрибуция перехода. Платформа принимает X-Attribution как JSON-объект
 * (`{"utm_source":"…"}`), поэтому строку UTM из cookie или заголовка посетителя
 * приводим к JSON, а неразбираемое отбрасываем: лишнее платформа всё равно молча игнорирует.
 */
export const ATTRIBUTION_HEADER = 'X-Attribution';

/** Cookie, куда middleware складывает UTM из адреса страницы. */
export const ATTRIBUTION_COOKIE = 'aicraft_attribution';

const MAX_ATTRIBUTION_LENGTH = 512;

/** Достаёт cookie по имени из заголовка Cookie. */
export function readCookie(cookieHeader: string | null | undefined, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    if (part.slice(0, index).trim() !== name) continue;
    const value = part.slice(index + 1).trim();
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  return undefined;
}

/**
 * Приводит метку к тому виду, который понимает платформа:
 * готовый JSON-объект проходит как есть, строка `utm_source=site&utm_medium=cpc` — как query,
 * всё остальное (свободный текст) отбрасывается.
 */
export function normalizeAttribution(raw: string | null | undefined): string | undefined {
  const value = raw?.trim().slice(0, MAX_ATTRIBUTION_LENGTH);
  if (!value) return undefined;

  if (value.startsWith('{')) {
    try {
      const parsed: unknown = JSON.parse(value);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return JSON.stringify(parsed);
    } catch {
      return undefined;
    }
    return undefined;
  }

  if (!value.includes('=')) return undefined;
  const params = new URLSearchParams(value);
  const entries = [...params.entries()].filter(([key, item]) => key.length > 0 && item.length > 0);
  if (entries.length === 0) return undefined;
  return JSON.stringify(Object.fromEntries(entries));
}

/** Метка перехода из запроса посетителя: заголовок X-Attribution важнее cookie. */
export function attributionFromRequest(request: Request): string | undefined {
  return (
    normalizeAttribution(request.headers.get(ATTRIBUTION_HEADER)) ??
    normalizeAttribution(readCookie(request.headers.get('cookie'), ATTRIBUTION_COOKIE))
  );
}

/** UTM и ref из адреса страницы — то, что middleware сохраняет в cookie. */
export function attributionFromUrl(url: URL): string | undefined {
  const entries = [...url.searchParams.entries()].filter(
    ([key, value]) => (key.startsWith('utm_') || key === 'ref') && value.trim().length > 0,
  );
  if (entries.length === 0) return undefined;
  return JSON.stringify(Object.fromEntries(entries));
}
