export type ApiResponseKey =
  | "success"
  | "fail"
  | "unauthenticated"
  | "unauthorized"
  | "needActive"
  | "blocked"
  | "exception"
  | (string & {});

export type ApiValidationErrors = Record<string, string[]>;

export interface ApiResponseStatus {
  error: boolean;
  validation_errors: ApiValidationErrors;
}

export interface ApiEnvelope<TData = unknown> {
  key: ApiResponseKey;
  msg: string;
  code: number;
  response_status: ApiResponseStatus;
  data: TData | null;
}

export class ApiRequestError extends Error {
  readonly key: ApiResponseKey;
  readonly code: number | null;
  readonly validationErrors: ApiValidationErrors;

  constructor(
    message: string,
    options?: {
      key?: ApiResponseKey;
      code?: number | null;
      validationErrors?: ApiValidationErrors;
      cause?: unknown;
    },
  ) {
    super(message, { cause: options?.cause });
    this.name = "ApiRequestError";
    this.key = options?.key ?? "exception";
    this.code = options?.code ?? null;
    this.validationErrors = options?.validationErrors ?? {};
  }
}

export type ApiToastConfig =
  | boolean
  | {
      loading?: string;
      success?: string;
      error?: string;
    };

export interface UseApiRequestOptions<TData> {
  onSuccess?: (data: TData) => void;
  onError?: (error: ApiRequestError) => void;
  /**
   * `true` (default) — toast with API `msg` when available.
   * `false` — no toasts.
   * object — override loading / success / error copy.
   */
  toast?: ApiToastConfig;
}
