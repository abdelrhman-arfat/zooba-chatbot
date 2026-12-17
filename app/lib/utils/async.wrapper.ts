import type { AxiosResponse } from "axios";
import { isAxiosError } from "axios";
import type { ApiEnvelope } from "@/app/@types/api/api.hook";
import { ApiRequestError } from "@/app/@types/api/api.hook";
import {
  toApiRequestError,
  unwrapApiResult,
} from "@/app/lib/api/unwrap";

const FALLBACK_MESSAGE = "An unknown error occurred";
const DEFAULT_RETRY_DELAY_MS = 300;

type AsyncInput<TData> =
  | Promise<AxiosResponse<ApiEnvelope<TData>> | ApiEnvelope<TData>>
  | (() => Promise<AxiosResponse<ApiEnvelope<TData>> | ApiEnvelope<TData>>);

export interface AsyncWrapperOptions {
  /**
   * Extra attempts after the first call.
   * Requires a factory `() => promise` (not an already-started Promise).
   * @default 0
   */
  retries?: number;
  /**
   * Base delay in ms between retries (multiplied by attempt: 1x, 2x, 3x…).
   * @default 300
   */
  retryDelay?: number;
  /** Override which errors are retried. */
  shouldRetry?: (error: unknown, attempt: number) => boolean;
}

function isAxiosResponse(value: unknown): value is AxiosResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "data" in value &&
    "status" in value &&
    "config" in value
  );
}

function extractPayload<TData>(
  result: AxiosResponse<ApiEnvelope<TData>> | ApiEnvelope<TData>,
): ApiEnvelope<TData> {
  return isAxiosResponse(result) ? result.data : result;
}

function sleep(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** Retry network blips / 5xx / 429 — never business or auth failures. */
function defaultShouldRetry(error: unknown): boolean {
  if (error instanceof ApiRequestError) {
    return error.key === "exception";
  }

  if (isAxiosError(error)) {
    if (!error.response) return true;
    const { status } = error.response;
    return status === 429 || status >= 500;
  }

  return false;
}

async function runWithRetry<TData>(
  input: AsyncInput<TData>,
  options: AsyncWrapperOptions = {},
): Promise<{ data: TData; msg: string }> {
  const retries = Math.max(0, options.retries ?? 0);
  const retryDelay = options.retryDelay ?? DEFAULT_RETRY_DELAY_MS;
  const shouldRetry = options.shouldRetry ?? defaultShouldRetry;

  if (retries > 0 && typeof input !== "function") {
    throw new TypeError(
      "asyncWrapper: pass a factory () => promise when using retries",
    );
  }

  const execute =
    typeof input === "function" ? input : () => input;

  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const result = await execute();
      return unwrapApiResult(extractPayload(result));
    } catch (error) {
      lastError = error;
      const hasAttemptsLeft = attempt < retries;

      if (!hasAttemptsLeft || !shouldRetry(error, attempt)) {
        break;
      }

      await sleep(retryDelay * (attempt + 1));
    }
  }

  throw toApiRequestError(lastError, FALLBACK_MESSAGE);
}

/**
 * Standard wrapper for API calls.
 * - Accepts an Axios promise (or lazy factory)
 * - Validates the response envelope (`key === "success"`)
 * - Returns typed `data`
 * - Throws `ApiRequestError` with server `msg` / validation errors
 * - Optional retries for transient failures
 *
 * @example
 * export const login = (body: LoginInput) =>
 *   asyncWrapper<AuthUser>(() => axiosInstance.post("/auth/login", body));
 *
 * @example
 * asyncWrapper(() => axiosInstance.get("/health"), { retries: 2 });
 */
export async function asyncWrapper<TData>(
  input: AsyncInput<TData>,
  options?: AsyncWrapperOptions,
): Promise<TData> {
  const { data } = await runWithRetry(input, options);
  return data;
}

/**
 * Same as `asyncWrapper`, but also returns the server `msg`.
 */
export async function asyncWrapperWithMsg<TData>(
  input: AsyncInput<TData>,
  options?: AsyncWrapperOptions,
): Promise<{ data: TData; msg: string }> {
  return runWithRetry(input, options);
}

export default asyncWrapper;
