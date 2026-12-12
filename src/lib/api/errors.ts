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

export type ClientErrorCode = 'network_error' | 'request_timeout' | 'invalid_response' | 'api_key_missing';

export type ApiErrorCode = PlatformErrorCode | ClientErrorCode | (string & {});

export interface ApiErrorInit {
  status: number;
  code: ApiErrorCode;
  message: string;
  details?: unknown;
  traceId?: string | undefined;
  retryAfter?: number | undefined;
}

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

  get isUnavailable(): boolean {
    return this.status === 503 || this.status === 429;
  }
}
