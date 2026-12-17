"use client";

import axios from "axios";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { RiRefreshLine, RiWebhookLine } from "@remixicon/react";
import { Chip, type ChipColor } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import {
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
} from "@/components/base/drawer/drawer";
import type { WebhookDeliveryStatus } from "@/lib/db/models/webhook-delivery.model";
import type { SerializedWebhookDeliveryDetail } from "@/lib/services/webhook.service";

export const DELIVERY_STATUS_COLOR_MAP: Record<
  WebhookDeliveryStatus,
  ChipColor
> = {
  PENDING: "neutral",
  SENDING: "blue",
  DELIVERED: "lime",
  RETRYING: "yellow",
  FAILED: "rose",
  DISABLED: "neutral",
};

export interface DeliveryDetailsDrawerProps {
  delivery: SerializedWebhookDeliveryDetail | null;
  onClose: () => void;
  onRetried: (updated: SerializedWebhookDeliveryDetail) => void;
}

/**
 * Slide-over drawer showing full webhook delivery attempt details, redacted
 * request headers, JSON payload, response preview, and manual retry action.
 */
export function DeliveryDetailsDrawer({
  delivery,
  onClose,
  onRetried,
}: DeliveryDetailsDrawerProps) {
  const retryMutation = useMutation({
    mutationFn: async (deliveryId: string) => {
      const response = await axios.post<{
        delivery: SerializedWebhookDeliveryDetail;
      }>(`/api/webhook-deliveries/${deliveryId}/retry`);
      return response.data.delivery;
    },
    onSuccess: (updated) => {
      toast.success("Delivery queued for retry");
      onRetried(updated);
    },
    onError: (error) => {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error ??
          error.message
        : "Failed to retry delivery";
      toast.error(message);
    },
  });

  const canRetry =
    delivery &&
    (delivery.status === "FAILED" ||
      delivery.status === "RETRYING" ||
      delivery.status === "DISABLED");

  return (
    <Drawer
      isOpen={Boolean(delivery)}
      onOpenChange={(open) => !open && onClose()}
      placement="end"
      size="lg"
    >
      {delivery ? (
        <>
          <DrawerHeader
            title={`Delivery ${delivery.eventType}`}
            description={`Event ID: ${delivery.eventId}`}
            icon={RiWebhookLine}
          />
          <DrawerBody className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-border-button-default bg-background-secondary-default p-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1">
                <span className="text-caption-1-regular text-text-secondary">
                  Status
                </span>
                <div>
                  <Chip
                    variant="caption"
                    color={DELIVERY_STATUS_COLOR_MAP[delivery.status]}
                  >
                    {delivery.status}
                  </Chip>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-caption-1-regular text-text-secondary">
                  HTTP Status
                </span>
                <span className="font-mono text-body-medium text-text-primary">
                  {delivery.responseStatus ?? "—"}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-caption-1-regular text-text-secondary">
                  Attempt
                </span>
                <span className="text-body-medium text-text-primary">
                  #{delivery.attempt}
                </span>
              </div>
              <div className="col-span-2 flex flex-col gap-1 sm:col-span-3">
                <span className="text-caption-1-regular text-text-secondary">
                  Target URL
                </span>
                <span className="break-all font-mono text-caption-1-regular text-text-primary" dir="ltr">
                  {delivery.requestUrl}
                </span>
              </div>
              {delivery.nextRetryAt && (
                <div className="col-span-2 flex flex-col gap-1 sm:col-span-3">
                  <span className="text-caption-1-regular text-text-secondary">
                    Next Retry At
                  </span>
                  <span className="text-caption-1-regular text-text-primary">
                    {new Date(delivery.nextRetryAt).toLocaleString()}
                  </span>
                </div>
              )}
              {delivery.error && (
                <div className="col-span-2 flex flex-col gap-1 sm:col-span-3">
                  <span className="text-caption-1-regular text-text-error-primary">
                    Error
                  </span>
                  <span className="text-caption-1-regular text-text-error-primary">
                    {delivery.error}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="text-body-2-semibold text-text-primary">
                Request Headers (Redacted)
              </h3>
              <pre
                dir="ltr"
                className="max-h-40 overflow-auto rounded-2xl border border-border-button-default bg-background-secondary-default p-3 font-mono text-caption-1-regular text-text-primary"
              >
                {JSON.stringify(delivery.requestHeadersSummary ?? {}, null, 2)}
              </pre>
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="text-body-2-semibold text-text-primary">
                Request Payload
              </h3>
              <pre
                dir="ltr"
                className="max-h-60 overflow-auto rounded-2xl border border-border-button-default bg-background-secondary-default p-3 font-mono text-caption-1-regular text-text-primary"
              >
                {JSON.stringify(delivery.requestPayload ?? {}, null, 2)}
              </pre>
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="text-body-2-semibold text-text-primary">
                Response Body Preview (max 2 KB)
              </h3>
              <pre
                dir="ltr"
                className="max-h-48 overflow-auto rounded-2xl border border-border-button-default bg-background-secondary-default p-3 font-mono text-caption-1-regular text-text-secondary whitespace-pre-wrap break-words"
              >
                {delivery.responseBodyPreview || "No response body captured."}
              </pre>
            </div>
          </DrawerBody>

          <DrawerFooter>
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
            {canRetry && (
              <Button
                variant="primary"
                leadingIcon={RiRefreshLine}
                isDisabled={retryMutation.isPending}
                onClick={() => retryMutation.mutate(delivery.id)}
              >
                {retryMutation.isPending ? "Queueing..." : "Retry Delivery"}
              </Button>
            )}
          </DrawerFooter>
        </>
      ) : null}
    </Drawer>
  );
}
