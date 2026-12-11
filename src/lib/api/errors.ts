/** Коды, которые платформа отдаёт в конверте ошибки (LLM.txt, таблица кодов). */
export type PlatformErrorCode =
  | 'unauthenticated'
  | 'plan_feature_required'
  | 'forbidden'
  | 'not_found'
  | 'validation_failed'
  | 'too_many_attempts'
  | 'too_many_leads'
  | 'service_unavailable'
  | 'site_disabled';

/** Коды, которые добавляет сам клиент: сбой сети, таймаут, нечитаемый ответ. */
export type ClientErrorCode = 'network_error' | 'request_timeout' | 'invalid_response' | 'api_key_missing';

export type ApiErrorCode = PlatformErrorCode | ClientErrorCode | (string & {});

export interface ApiErrorInit {
  /** HTTP-статус ответа; 503 у сетевых сбоев и таймаута. */
  status: number;
  code: ApiErrorCode;
  message: string;
  details?: unknown;
  /** X-Trace-Id или error.trace_id: пишется в лог, посетителю не отдаётся. */
  traceId?: string | undefined;
  /** Секунды из Retry-After (429/503), если заголовок был. */
  retryAfter?: number | undefined;
}

/**
 * Единственный вид отказа клиента платформы.
 * Поля кода, деталей и trace_id нужны обработчикам: 422 раскладывают details по полям формы,
 * 429 и 503 — ждут retryAfter, trace_id уходит в серверный лог.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details: unknown;
  readonly traceId: string | undefined;
  readonly retryAfter: number | undefined;

  constructor(init: ApiErrorInit) {
    super(init.message);
    this.name = 'ApiError';
    this.status = init.status;
    this.code = init.code;
    this.details = init.details;
    this.traceId = init.traceId;
    this.retryAfter = init.retryAfter;
  }

  static isApiError(value: unknown): value is ApiError {
    return value instanceof ApiError;
  }

  /** Отказ платформы или сети, после которого имеет смысл повторить запрос. */
  get isUnavailable(): boolean {
    return this.status === 503 || this.status === 429;
  }
}
