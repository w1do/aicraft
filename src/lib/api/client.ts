import { ATTRIBUTION_HEADER, normalizeAttribution } from './attribution';
import { ApiError } from './errors';
import type {
  AnalyticsConfig,
  AuthSession,
  Category,
  CollectionEntry,
  Company,
  ContentPage,
  Envelope,
  LeadCreated,
  LeadInput,
  Post,
  Plan,
  RegisterInput,
} from './types';

export const DEFAULT_TIMEOUT_MS = 8_000;

/** per_page у коллекций платформа принимает не больше 48. */
export const ENTRIES_MAX_PER_PAGE = 48;

const MAX_WALK_PAGES = 50;

export type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryValue>;

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiClientOptions {
  /** Адрес платформы без слэша на конце, например https://backend.w1do.ru. */
  baseUrl: string;
  /** Публичный ключ проекта: уходит в X-Api-Key. */
  apiKey?: string | null;
  /** Строка UTM посетителя: уходит в X-Attribution. */
  attribution?: string | null;
  /** Токен посетителя: уходит в Authorization: Bearer. */
  token?: string | null;
  timeoutMs?: number;
  fetch?: typeof globalThis.fetch;
  logger?: Pick<Console, 'error'>;
}

export interface RequestOptions {
  method?: HttpMethod;
  query?: QueryParams;
  body?: unknown;
  token?: string | null;
  attribution?: string | null;
  timeoutMs?: number;
  headers?: Record<string, string>;
}

export interface PostsQuery {
  locale?: string;
  category?: number;
  tag?: string;
  cursor?: string | null;
}

export interface EntriesQuery {
  filter?: Record<string, QueryValue>;
  sort?: string;
  direction?: 'asc' | 'desc';
  per_page?: number;
  page?: number;
}

/** Секунды из Retry-After: число секунд либо HTTP-дата; null — заголовка нет. */
export function parseRetryAfter(value: string | null | undefined): number | undefined {
  const raw = value?.trim();
  if (!raw) return undefined;
  if (/^\d+$/.test(raw)) return Number(raw);
  const date = Date.parse(raw);
  if (Number.isNaN(date)) return undefined;
  return Math.max(0, Math.ceil((date - Date.now()) / 1000));
}

function asObject(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * Клиент публичного API платформы.
 * Один экземпляр — один набор заголовков: withToken/withAttribution возвращают копию,
 * чтобы посетительские токен и метка не протекали между запросами разных людей.
 */
export class ApiClient {
  readonly baseUrl: string;
  readonly apiKey: string | null;
  readonly attribution: string | null;
  readonly token: string | null;
  readonly timeoutMs: number;

  private readonly fetchImpl: typeof globalThis.fetch;
  private readonly logger: Pick<Console, 'error'>;

  constructor(options: ApiClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.apiKey = options.apiKey ?? null;
    this.attribution = options.attribution ?? null;
    this.token = options.token ?? null;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.fetchImpl = options.fetch ?? globalThis.fetch;
    this.logger = options.logger ?? console;
  }

  withToken(token: string | null): ApiClient {
    return new ApiClient({
      baseUrl: this.baseUrl,
      apiKey: this.apiKey,
      attribution: this.attribution,
      token,
      timeoutMs: this.timeoutMs,
      fetch: this.fetchImpl,
      logger: this.logger,
    });
  }

  withAttribution(attribution: string | null): ApiClient {
    return new ApiClient({
      baseUrl: this.baseUrl,
      apiKey: this.apiKey,
      attribution,
      token: this.token,
      timeoutMs: this.timeoutMs,
      fetch: this.fetchImpl,
      logger: this.logger,
    });
  }

  /** Абсолютный адрес запроса. Он же — ключ кеша «метод+URL». */
  url(path: string, query?: QueryParams): string {
    const absolute = /^https?:\/\//i.test(path);
    const target = absolute ? new URL(path) : new URL(`${this.baseUrl}${path.startsWith('/') ? '' : '/'}${path}`);
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value === undefined || value === null || value === '') continue;
      target.searchParams.set(key, String(value));
    }
    return target.toString();
  }

  async request<T>(path: string, options: RequestOptions = {}): Promise<Envelope<T>> {
    const method = options.method ?? 'GET';
    const url = this.url(path, options.query);
    const headers = new Headers({ Accept: 'application/json', ...options.headers });
    if (this.apiKey) headers.set('X-Api-Key', this.apiKey);
    const token = options.token ?? this.token;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const attribution = normalizeAttribution(options.attribution ?? this.attribution);
    if (attribution) headers.set(ATTRIBUTION_HEADER, attribution);

    let body: string | undefined;
    if (options.body !== undefined) {
      headers.set('Content-Type', 'application/json');
      body = JSON.stringify(options.body);
    }

    const timeoutMs = options.timeoutMs ?? this.timeoutMs;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response: Response;
    let text: string;
    try {
      response = await this.fetchImpl(url, { method, headers, body, signal: controller.signal });
      text = await response.text();
    } catch {
      const timedOut = controller.signal.aborted;
      const failure = new ApiError({
        status: 503,
        code: timedOut ? 'request_timeout' : 'network_error',
        message: timedOut ? `Запрос ${method} ${url} не уложился в ${timeoutMs} мс` : `Платформа недоступна: ${method} ${url}`,
        retryAfter: timedOut ? undefined : 30,
      });
      this.logFailure(method, url, failure);
      throw failure;
    } finally {
      clearTimeout(timer);
    }

    const retryAfter = parseRetryAfter(response.headers.get('retry-after'));
    const traceHeader = response.headers.get('x-trace-id') ?? undefined;

    if (!response.ok) {
      const payload = asObject(parseJson(text)) ?? {};
      // Конверт ошибки — {error:{…}}; если тело не по конверту, читаем его как сам объект ошибки.
      const errorPayload: Record<string, unknown> = asObject(payload.error) ?? payload;
      const code = typeof errorPayload.code === 'string' ? errorPayload.code : `http_${response.status}`;
      const message = typeof errorPayload.message === 'string' && errorPayload.message.trim()
        ? errorPayload.message
        : `Платформа ответила ${response.status}`;
      const failure = new ApiError({
        status: response.status,
        code,
        message,
        details: errorPayload.details,
        traceId: typeof errorPayload.trace_id === 'string' && errorPayload.trace_id ? errorPayload.trace_id : traceHeader,
        retryAfter,
      });
      this.logFailure(method, url, failure);
      throw failure;
    }

    if (text.trim() === '') return { data: undefined as T };

    const payload = asObject(parseJson(text));
    if (!payload || !('data' in payload)) {
      const failure = new ApiError({
        status: 502,
        code: 'invalid_response',
        message: `Ответ ${method} ${url} не в конверте {data}`,
        traceId: traceHeader,
      });
      this.logFailure(method, url, failure);
      throw failure;
    }

    return payload as unknown as Envelope<T>;
  }

  /** trace_id остаётся в серверном логе и наружу не отдаётся. */
  private logFailure(method: HttpMethod, url: string, error: ApiError): void {
    const trace = error.traceId ? ` trace_id=${error.traceId}` : '';
    this.logger.error(`[api] ${method} ${url} → ${error.status} ${error.code}${trace}: ${error.message}`);
  }

  // ── Контент ───────────────────────────────────────────────────────────────

  async page(slug: string): Promise<ContentPage> {
    const result = await this.request<ContentPage>(`/api/v1/content/pages/${encodeURIComponent(slug)}`);
    return result.data;
  }

  posts(query: PostsQuery = {}): Promise<Envelope<Post[]>> {
    return this.request<Post[]>('/api/v1/content/posts', {
      query: {
        locale: query.locale,
        category: query.category,
        tag: query.tag,
        cursor: query.cursor ?? undefined,
      },
    });
  }

  /** Весь список постов: идёт по meta.next_cursor, пока курсор не кончится. */
  async allPosts(query: PostsQuery = {}): Promise<Post[]> {
    const collected: Post[] = [];
    const seen = new Set<string>();
    let cursor: string | null | undefined = query.cursor;
    for (let step = 0; step < MAX_WALK_PAGES; step += 1) {
      const result = await this.posts({ ...query, cursor });
      collected.push(...result.data);
      const next = result.meta?.next_cursor ?? null;
      if (!next || seen.has(next)) break;
      seen.add(next);
      cursor = next;
    }
    return collected;
  }

  async post(slug: string, locale?: string): Promise<Post> {
    const result = await this.request<Post>(`/api/v1/content/posts/${encodeURIComponent(slug)}`, {
      query: { locale },
    });
    return result.data;
  }

  async categories(): Promise<Category[]> {
    const result = await this.request<Category[]>('/api/v1/content/categories');
    return result.data;
  }

  entries(collection: string, query: EntriesQuery = {}): Promise<Envelope<CollectionEntry[]>> {
    const params: QueryParams = { sort: query.sort, direction: query.direction, page: query.page };
    for (const [field, value] of Object.entries(query.filter ?? {})) {
      if (value === undefined || value === null) continue;
      params[`filter[${field}]`] = value;
    }
    if (query.per_page !== undefined) {
      params.per_page = Math.min(Math.max(1, Math.trunc(query.per_page)), ENTRIES_MAX_PER_PAGE);
    }
    return this.request<CollectionEntry[]>(`/api/v1/content/collections/${encodeURIComponent(collection)}/entries`, {
      query: params,
    });
  }

  /** Все записи коллекции: страницы по meta.last_page, размер страницы — не больше 48. */
  async allEntries(collection: string, query: EntriesQuery = {}): Promise<CollectionEntry[]> {
    const perPage = Math.min(Math.max(1, Math.trunc(query.per_page ?? ENTRIES_MAX_PER_PAGE)), ENTRIES_MAX_PER_PAGE);
    const collected: CollectionEntry[] = [];
    let page = Math.max(1, Math.trunc(query.page ?? 1));
    for (let step = 0; step < MAX_WALK_PAGES; step += 1) {
      const result = await this.entries(collection, { ...query, per_page: perPage, page });
      collected.push(...result.data);
      const lastPage = result.meta?.last_page ?? page;
      if (result.data.length === 0 || page >= lastPage) break;
      page += 1;
    }
    return collected;
  }

  async entry(collection: string, slug: string): Promise<CollectionEntry> {
    const result = await this.request<CollectionEntry>(
      `/api/v1/content/collections/${encodeURIComponent(collection)}/entries/${encodeURIComponent(slug)}`,
    );
    return result.data;
  }

  async company(): Promise<Company> {
    const result = await this.request<Company>('/api/v1/site/company');
    return result.data;
  }

  async analyticsConfig(): Promise<AnalyticsConfig> {
    const result = await this.request<AnalyticsConfig>('/api/v1/analytics/config');
    return result.data;
  }

  async plans(): Promise<Plan[]> {
    const result = await this.request<Plan[]>('/api/v1/pay/plans');
    return result.data;
  }

  // ── Конверсия ─────────────────────────────────────────────────────────────

  async createLead(input: LeadInput): Promise<LeadCreated> {
    const result = await this.request<LeadCreated>('/api/v1/leads', { method: 'POST', body: input });
    return result.data;
  }

  async register(input: RegisterInput): Promise<AuthSession> {
    const result = await this.request<AuthSession>('/api/v1/auth/register', { method: 'POST', body: input });
    return result.data;
  }

}

export function createApiClient(options: ApiClientOptions): ApiClient {
  return new ApiClient(options);
}
