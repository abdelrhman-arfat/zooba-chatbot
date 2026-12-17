"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import type {
  ApiEnvelope,
  ApiToastConfig,
  UseApiRequestOptions,
} from "@/app/@types/api/api.hook";
import { toApiRequestError, unwrapApiResult } from "@/app/lib/api/unwrap";

function resolveToastConfig(config: ApiToastConfig | undefined) {
  if (config === false) return null;
  if (config === true || config === undefined) {
    return { loading: undefined, success: undefined, error: undefined };
  }
  return config;
}

/**
 * Thin helper for API calls used with TanStack Query.
 * Handles envelope unwrapping + Sonner toasts only — no local request state.
 */
export function useApiRequest() {
  const t = useTranslations("common");

  const run = useCallback(
    async <TData>(
      asyncFn: () => Promise<TData | ApiEnvelope<TData>>,
      options?: UseApiRequestOptions<TData>,
    ): Promise<TData> => {
      const toastConfig = resolveToastConfig(options?.toast);
      const promise = (async () => unwrapApiResult(await asyncFn()))();

      if (toastConfig) {
        toast.promise(promise, {
          loading: toastConfig.loading ?? t("loading"),
          success: ({ msg }) => msg || toastConfig.success || t("success"),
          error: (err: unknown) => {
            const apiError = toApiRequestError(err, t("error"));
            return apiError.message || toastConfig.error || t("error");
          },
        });
      }

      try {
        const { data } = await promise;
        options?.onSuccess?.(data);
        return data;
      } catch (err) {
        const apiError = toApiRequestError(err, t("error"));
        options?.onError?.(apiError);
        throw apiError;
      }
    },
    [t],
  );

  return { run };
}
