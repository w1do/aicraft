export const UTM_STORAGE_KEY = 'aicraft:utm';

export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref'] as const;

export type UtmKey = (typeof UTM_KEYS)[number];

export type Utm = Partial<Record<UtmKey, string>>;

const MAX_UTM_VALUE = 200;

function store(storage?: Storage): Storage | undefined {
  if (storage) return storage;
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

export function parseUtm(search: string): Utm {
  const params = new URLSearchParams(search);
  const utm: Utm = {};
  for (const key of UTM_KEYS) {
    const value = params.get(key)?.trim();
    if (value) utm[key] = value.slice(0, MAX_UTM_VALUE);
  }
  return utm;
}

export function readUtm(storage?: Storage): Utm {
  const target = store(storage);
  if (!target) return {};
  try {
    const raw = target.getItem(UTM_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const utm: Utm = {};
    for (const key of UTM_KEYS) {
      const value = (parsed as Record<string, unknown>)[key];
      if (typeof value === 'string' && value) utm[key] = value;
    }
    return utm;
  } catch {
    return {};
  }
}

export function saveUtm(utm: Utm, storage?: Storage): void {
  if (Object.keys(utm).length === 0) return;
  const target = store(storage);
  if (!target) return;
  try {
    target.setItem(UTM_STORAGE_KEY, JSON.stringify(utm));
  } catch {
  }
}

export function initUtmCapture(win?: Window): () => void {
  const target = win ?? (typeof window === 'undefined' ? undefined : window);
  if (!target) return () => {};

  const capture = (): void => {
    const utm = parseUtm(target.location.search);
    if (Object.keys(utm).length === 0) return;
    saveUtm({ ...readUtm(target.localStorage), ...utm }, target.localStorage);
  };

  capture();
  target.addEventListener('popstate', capture);
  return () => target.removeEventListener('popstate', capture);
}
