import { ApiError } from '../api/errors';

/**
 * Кэш данных платформы: память процесса, TTL 1 час, ключ «метод+URL».
 *
 * Устаревшее значение не отдаётся никогда: по ТЗ платформа на 503 отвечает стилизованной
 * страницей ошибки, а не просроченными данными. Поэтому истёкшая запись удаляется, а сбой
 * загрузчика (ApiError, в том числе сетевой и таймаут) уходит вызывающему коду как есть.
 */
export const CACHE_TTL_MS = 60 * 60 * 1000;

const DEFAULT_MAX_ENTRIES = 500;

interface CacheEntry {
  value: unknown;
  expiresAt: number;
  tags: string[];
}

export interface ApiCacheOptions {
  ttlMs?: number;
  maxEntries?: number;
  /** Часы: подменяются в тестах, чтобы не ждать час. */
  now?: () => number;
}

export class ApiCache {
  private readonly store = new Map<string, CacheEntry>();
  private readonly inflight = new Map<string, Promise<unknown>>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;
  private readonly now: () => number;

  constructor(options: ApiCacheOptions = {}) {
    this.ttlMs = options.ttlMs ?? CACHE_TTL_MS;
    this.maxEntries = options.maxEntries ?? DEFAULT_MAX_ENTRIES;
    this.now = options.now ?? Date.now;
  }

  get size(): number {
    return this.store.size;
  }

  /** Ключи кеша — для диагностики и тестов. */
  keys(): string[] {
    return [...this.store.keys()];
  }

  async get<T>(key: string, tags: string[], loader: () => Promise<T>): Promise<T> {
    const entry = this.store.get(key);
    if (entry) {
      if (entry.expiresAt > this.now()) {
        // Освежаем позицию: вытесняются давно не запрошенные ключи.
        this.store.delete(key);
        this.store.set(key, entry);
        return entry.value as T;
      }
      this.store.delete(key);
    }

    const running = this.inflight.get(key);
    if (running) return running as Promise<T>;

    const task = (async () => {
      try {
        const value = await loader();
        this.remember(key, { value, expiresAt: this.now() + this.ttlMs, tags });
        return value;
      } finally {
        this.inflight.delete(key);
      }
    })();

    this.inflight.set(key, task);
    return task;
  }

  /** Сбрасывает записи с любым из тегов; возвращает число сброшенных. */
  invalidateTags(tags: string[]): number {
    if (tags.length === 0) return 0;
    const targets = new Set(tags);
    let removed = 0;
    for (const [key, entry] of this.store) {
      if (entry.tags.some((tag) => targets.has(tag))) {
        this.store.delete(key);
        removed += 1;
      }
    }
    return removed;
  }

  invalidateAll(): number {
    const removed = this.store.size;
    this.store.clear();
    return removed;
  }

  private remember(key: string, entry: CacheEntry): void {
    this.store.delete(key);
    this.store.set(key, entry);
    while (this.store.size > this.maxEntries) {
      const oldest = this.store.keys().next().value;
      if (oldest === undefined) break;
      this.store.delete(oldest);
    }
  }
}

/** Общий кеш данных процесса. */
export const apiCache = new ApiCache();

export function isUnavailableError(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 503 || error.code === 'network_error' || error.code === 'request_timeout');
}
