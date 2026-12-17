import { isAxiosError } from "axios";
import type { ApiEnvelope, ApiResponseKey } from "@/app/@types/api/api.hook";
import { ApiRequestError } from "@/app/@types/api/api.hook";

export function isApiEnvelope<TData = unknown>(
  value: unknown,
): value is ApiEnvelope<TData> {
  return (
    typeof value === "object" &&
    value !== null &&
    "key" in value &&
    "msg" in value &&
    typeof (value as ApiEnvelope).key === "string" &&
    typeof (value as ApiEnvelope).msg === "string"
  );
}

export function toApiRequestError(
  err: unknown,
  fallbackMessage: string,
): ApiRequestError {
  if (err instanceof ApiRequestError) return err;

  if (isAxiosError(err)) {
    const body = err.response?.data;
    if (isApiEnvelope(body)) {
      return new ApiRequestError(body.msg || fallbackMessage, {
        key: body.key,
        code: body.code,
        validationErrors: body.response_status?.validation_errors,
        cause: err,
      });
    }

    return new ApiRequestError(
      (typeof body?.msg === "string" && body.msg) ||
        err.message ||
        fallbackMessage,
      { cause: err },
    );
  }

  if (err instanceof Error) {
    return new ApiRequestError(err.message || fallbackMessage, { cause: err });
  }

  return new ApiRequestError(fallbackMessage, { cause: err });
}

export function unwrapApiResult<TData>(
  result: TData | ApiEnvelope<TData>,
): { data: TData; msg: string } {
  if (!isApiEnvelope<TData>(result)) {
    return { data: result, msg: "" };
  }

  if (result.key !== "success") {
    throw new ApiRequestError(result.msg, {
      key: result.key as ApiResponseKey,
      code: result.code,
      validationErrors: result.response_status?.validation_errors,
    });
  }

  return {
    data: result.data as TData,
    msg: result.msg,
  };
}
