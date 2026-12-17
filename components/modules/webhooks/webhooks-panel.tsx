"use client";

import { useState } from "react";
import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  RiAddLine,
  RiDeleteBinLine,
  RiEditLine,
  RiEyeLine,
  RiPauseCircleLine,
  RiPlayCircleLine,
  RiRefreshLine,
  RiSendPlaneLine,
  RiShieldCheckLine,
  RiWebhookLine,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { AlertDialog } from "@/components/base/modal/modal";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@/components/base/table/table";
import {
  DELIVERY_STATUS_COLOR_MAP,
  DeliveryDetailsDrawer,
} from "@/components/modules/webhooks/delivery-details-drawer";
import { WebhookFormDialog } from "@/components/modules/webhooks/webhook-form-dialog";
import type {
  SerializedWebhook,
  SerializedWebhookDeliveryDetail,
  WebhookPaginationMeta,
} from "@/lib/services/webhook.service";

interface WebhooksListResponse {
  items: SerializedWebhook[];
}

interface DeliveriesListResponse {
  items: SerializedWebhookDeliveryDetail[];
  pagination: WebhookPaginationMeta;
}

function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString();
}

/**
 * Full webhook configuration and delivery history management panel.
 */
export function WebhooksPanel() {
  const queryClient = useQueryClient();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingWebhook, setEditingWebhook] =
    useState<SerializedWebhook | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SerializedWebhook | null>(
    null
  );
  const [selectedWebhookId, setSelectedWebhookId] = useState<string | null>(
    null
  );
  const [selectedDelivery, setSelectedDelivery] =
    useState<SerializedWebhookDeliveryDetail | null>(null);

  const { data: webhooksData, isLoading: isLoadingWebhooks } = useQuery({
    queryKey: ["webhooks"],
    queryFn: async () => {
      const response = await axios.get<WebhooksListResponse>("/api/webhooks");
      return response.data;
    },
  });

  const webhooks = webhooksData?.items ?? [];
  const activeWebhookId =
    selectedWebhookId && webhooks.some((w) => w.id === selectedWebhookId)
      ? selectedWebhookId
      : (webhooks[0]?.id ?? null);

  const activeWebhook =
    webhooks.find((w) => w.id === activeWebhookId) ?? null;

  const {
    data: deliveriesData,
    isLoading: isLoadingDeliveries,
    refetch: refetchDeliveries,
  } = useQuery({
    queryKey: ["webhook-deliveries", activeWebhookId],
    enabled: Boolean(activeWebhookId),
    queryFn: async () => {
      const response = await axios.get<DeliveriesListResponse>(
        `/api/webhooks/${activeWebhookId}/deliveries?limit=25`
      );
      return response.data;
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async (webhook: SerializedWebhook) => {
      const nextStatus = webhook.status === "ENABLED" ? "DISABLED" : "ENABLED";
      const response = await axios.patch<{ webhook: SerializedWebhook }>(
        `/api/webhooks/${webhook.id}`,
        { status: nextStatus }
      );
      return response.data.webhook;
    },
    onSuccess: (updated) => {
      toast.success(
        `Webhook "${updated.name}" ${updated.status === "ENABLED" ? "enabled" : "disabled"}`
      );
      void queryClient.invalidateQueries({ queryKey: ["webhooks"] });
    },
    onError: (error) => {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error ??
          error.message
        : "Failed to update webhook status";
      toast.error(message);
    },
  });

  const testMutation = useMutation({
    mutationFn: async (webhook: SerializedWebhook) => {
      const response = await axios.post<{
        delivery: SerializedWebhookDeliveryDetail;
      }>(`/api/webhooks/${webhook.id}/test`);
      return response.data.delivery;
    },
    onSuccess: (_delivery, webhook) => {
      toast.success(`Test event queued for "${webhook.name}"`);
      setSelectedWebhookId(webhook.id);
      void queryClient.invalidateQueries({ queryKey: ["webhooks"] });
      void queryClient.invalidateQueries({
        queryKey: ["webhook-deliveries", webhook.id],
      });
    },
    onError: (error) => {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error ??
          error.message
        : "Failed to queue test webhook";
      toast.error(message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (webhookId: string) => {
      await axios.delete(`/api/webhooks/${webhookId}`);
    },
    onSuccess: () => {
      toast.success("Webhook deleted");
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["webhooks"] });
    },
    onError: (error) => {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error ??
          error.message
        : "Failed to delete webhook";
      toast.error(message);
    },
  });

  const deliveries = deliveriesData?.items ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-title-3-semibold text-text-primary">
            Webhook Endpoints
          </h2>
          <p className="text-body-regular text-text-secondary">
            Receive signed HMAC-SHA256 notifications when orders or support tickets change.
          </p>
        </div>

        <Button
          variant="primary"
          leadingIcon={RiAddLine}
          onClick={() => {
            setEditingWebhook(null);
            setIsFormOpen(true);
          }}
        >
          Add Webhook
        </Button>
      </div>

      {isLoadingWebhooks ? (
        <div className="flex flex-col gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-4">
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
        </div>
      ) : webhooks.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-border-button-default bg-background-primary-default px-6 py-14 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl border border-border-button-default bg-background-secondary-default text-foreground-icon-secondary">
            <RiWebhookLine className="size-6" />
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="text-headline-medium text-text-primary">
              No webhooks configured
            </h3>
            <p className="max-w-md text-body-regular text-text-secondary">
              Add a webhook endpoint to stream order.created, order.paid, and support events to your backend.
            </p>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default">
          <Table aria-label="Configured webhooks">
            <TableHeader>
              <TableColumn isRowHeader>Endpoint</TableColumn>
              <TableColumn>Events</TableColumn>
              <TableColumn>Status & Secret</TableColumn>
              <TableColumn>Last Delivery</TableColumn>
              <TableColumn>Counts</TableColumn>
              <TableColumn className="text-end">Actions</TableColumn>
            </TableHeader>
            <TableBody items={webhooks}>
              {(webhook) => (
                <TableRow id={webhook.id}>
                  <TableCell>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-body-medium text-text-primary">
                        {webhook.name}
                      </span>
                      <span
                        className="max-w-xs truncate font-mono text-caption-1-regular text-text-secondary"
                        dir="ltr"
                      >
                        {webhook.url}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {webhook.events.map((evt) => (
                        <Chip key={evt} variant="caption" color="neutral">
                          {evt}
                        </Chip>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <Chip
                        variant="caption"
                        color={webhook.status === "ENABLED" ? "lime" : "neutral"}
                      >
                        {webhook.status}
                      </Chip>
                      <span className="inline-flex items-center gap-1 text-caption-1-regular text-text-secondary">
                        <RiShieldCheckLine className="size-3.5" aria-hidden="true" />
                        {webhook.secretConfigured
                          ? `••••${webhook.secretLast4}`
                          : "Unset"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {webhook.lastDeliveryAt ? (
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5">
                          {webhook.lastDeliveryStatus && (
                            <Chip
                              variant="caption"
                              color={
                                DELIVERY_STATUS_COLOR_MAP[
                                  webhook.lastDeliveryStatus
                                ]
                              }
                            >
                              {webhook.lastDeliveryStatus}
                            </Chip>
                          )}
                          {webhook.lastResponseStatus && (
                            <span className="font-mono text-caption-1-regular text-text-secondary">
                              {webhook.lastResponseStatus}
                            </span>
                          )}
                        </div>
                        <span className="text-caption-1-regular text-text-secondary">
                          {formatDateTime(webhook.lastDeliveryAt)}
                        </span>
                      </div>
                    ) : (
                      <span className="text-caption-1-regular text-text-secondary">
                        Never
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-0.5 text-caption-1-regular text-text-secondary">
                      <span className="text-text-primary">
                        {webhook.successCount} ok / {webhook.failureCount} fail
                      </span>
                      <span>{webhook.retryCount} retries</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        size="small"
                        variant="secondary"
                        leadingIcon={RiSendPlaneLine}
                        isDisabled={
                          testMutation.isPending &&
                          testMutation.variables?.id === webhook.id
                        }
                        onClick={() => testMutation.mutate(webhook)}
                      >
                        Test
                      </Button>
                      <Button
                        size="small"
                        variant="secondary"
                        leadingIcon={RiEyeLine}
                        onClick={() => setSelectedWebhookId(webhook.id)}
                      >
                        Logs
                      </Button>
                      <Button
                        size="small"
                        variant="secondary"
                        leadingIcon={
                          webhook.status === "ENABLED"
                            ? RiPauseCircleLine
                            : RiPlayCircleLine
                        }
                        isDisabled={
                          toggleStatusMutation.isPending &&
                          toggleStatusMutation.variables?.id === webhook.id
                        }
                        onClick={() => toggleStatusMutation.mutate(webhook)}
                      >
                        {webhook.status === "ENABLED" ? "Disable" : "Enable"}
                      </Button>
                      <Button
                        size="small"
                        variant="secondary"
                        iconOnly
                        leadingIcon={RiEditLine}
                        aria-label={`Edit ${webhook.name}`}
                        onClick={() => {
                          setEditingWebhook(webhook);
                          setIsFormOpen(true);
                        }}
                      />
                      <Button
                        size="small"
                        variant="secondary"
                        iconOnly
                        leadingIcon={RiDeleteBinLine}
                        aria-label={`Delete ${webhook.name}`}
                        onClick={() => setDeleteTarget(webhook)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {activeWebhook && (
        <section className="flex flex-col gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <h3 className="text-headline-medium text-text-primary">
                Delivery History — {activeWebhook.name}
              </h3>
              <p className="text-caption-1-regular text-text-secondary">
                Inspect signed payloads, response previews, and retry failed deliveries.
              </p>
            </div>
            <Button
              size="small"
              variant="secondary"
              leadingIcon={RiRefreshLine}
              onClick={() => void refetchDeliveries()}
            >
              Refresh
            </Button>
          </div>

          {isLoadingDeliveries ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          ) : deliveries.length === 0 ? (
            <p className="py-6 text-center text-body-regular text-text-secondary">
              No delivery attempts recorded for this webhook yet. Click Test to send a sample event.
            </p>
          ) : (
            <Table aria-label="Webhook delivery history">
              <TableHeader>
                <TableColumn isRowHeader>Event</TableColumn>
                <TableColumn>Event ID</TableColumn>
                <TableColumn>Status</TableColumn>
                <TableColumn>HTTP</TableColumn>
                <TableColumn>Attempt</TableColumn>
                <TableColumn>Timestamp</TableColumn>
                <TableColumn className="text-end">Details</TableColumn>
              </TableHeader>
              <TableBody items={deliveries}>
                {(delivery) => (
                  <TableRow id={delivery.id}>
                    <TableCell>
                      <span className="font-mono text-caption-1-medium text-text-primary">
                        {delivery.eventType}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-caption-1-regular text-text-secondary">
                        {delivery.eventId}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Chip
                        variant="caption"
                        color={DELIVERY_STATUS_COLOR_MAP[delivery.status]}
                      >
                        {delivery.status}
                      </Chip>
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-caption-1-regular text-text-primary">
                        {delivery.responseStatus ?? "—"}
                      </span>
                    </TableCell>
                    <TableCell>#{delivery.attempt}</TableCell>
                    <TableCell className="text-caption-1-regular text-text-secondary">
                      {formatDateTime(delivery.createdAt)}
                    </TableCell>
                    <TableCell className="text-end">
                      <Button
                        size="small"
                        variant="secondary"
                        leadingIcon={RiEyeLine}
                        onClick={() => setSelectedDelivery(delivery)}
                      >
                        Inspect
                      </Button>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </section>
      )}

      <WebhookFormDialog
        isOpen={isFormOpen}
        editingWebhook={editingWebhook}
        onOpenChange={setIsFormOpen}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: ["webhooks"] });
        }}
      />

      <DeliveryDetailsDrawer
        delivery={selectedDelivery}
        onClose={() => setSelectedDelivery(null)}
        onRetried={(updated) => {
          setSelectedDelivery(updated);
          void queryClient.invalidateQueries({ queryKey: ["webhooks"] });
          void queryClient.invalidateQueries({
            queryKey: ["webhook-deliveries", updated.webhookId],
          });
        }}
      />

      <AlertDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete webhook?"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}" and its delivery history? This cannot be undone.`
            : undefined
        }
        confirmLabel={deleteMutation.isPending ? "Deleting..." : "Delete"}
        variant="danger"
        onConfirm={() => {
          if (deleteTarget) {
            deleteMutation.mutate(deleteTarget.id);
          }
        }}
      />
    </div>
  );
}
