export const ATTRIBUTION_HEADER = 'X-Attribution';

export const ATTRIBUTION_COOKIE = 'aicraft_attribution';

const MAX_ATTRIBUTION_LENGTH = 512;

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

export function attributionFromRequest(request: Request): string | undefined {
  return (
    normalizeAttribution(request.headers.get(ATTRIBUTION_HEADER)) ??
    normalizeAttribution(readCookie(request.headers.get('cookie'), ATTRIBUTION_COOKIE))
  );
}

export function attributionFromUrl(url: URL): string | undefined {
  const entries = [...url.searchParams.entries()].filter(
    ([key, value]) => (key.startsWith('utm_') || key === 'ref') && value.trim().length > 0,
  );
  if (entries.length === 0) return undefined;
  return JSON.stringify(Object.fromEntries(entries));
}
