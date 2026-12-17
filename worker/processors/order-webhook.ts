import { randomUUID } from "node:crypto";
import type { Job } from "bullmq";
import { connectDatabase } from "@/lib/db/client";
import { OrderModel } from "@/lib/db/models/order.model";
import { SupportTicketModel } from "@/lib/db/models/support-ticket.model";
import { WebhookDeliveryModel } from "@/lib/db/models/webhook-delivery.model";
import { WebhookModel } from "@/lib/db/models/webhook.model";
import { getQueue, QUEUE_NAMES } from "@/lib/queue/queues";
import {
  redactPayloadSecrets,
  redactSensitiveHeaders,
  truncatePreview,
} from "@/lib/security/redact";
import { SsrfValidationError, validateExternalUrl } from "@/lib/security/ssrf-guard";
import {
  shouldRetryWebhookStatus,
  signWebhookPayload,
  WEBHOOK_SIGNATURE_HEADER,
} from "@/lib/security/webhook-signer";
import type { WebhookOrderJobPayload } from "@/lib/services/webhook.service";

const WEBHOOK_TIMEOUT_MS = 5000;
const MAX_RESPONSE_PREVIEW_BYTES = 2048;

function computeNextRetryAt(job: Job): Date {
  const baseDelay =
    typeof job.opts.backoff === "object" && job.opts.backoff?.delay
      ? job.opts.backoff.delay
      : 2000;
  const delayMs = baseDelay * Math.pow(2, job.attemptsMade);
  return new Date(Date.now() + delayMs);
}

async function buildEventPayload(
  data: WebhookOrderJobPayload
): Promise<Record<string, unknown> | null> {
  const eventId = `evt_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const createdAt = new Date().toISOString();

  if (data.orderId) {
    const order = await OrderModel.findOne({
      _id: data.orderId,
      workspaceId: data.workspaceId,
    });
    if (!order) {
      return null;
    }

    return redactPayloadSecrets({
      event: data.eventType,
      eventId,
      createdAt,
      workspaceId: data.workspaceId,
      order: {
        id: String(order._id),
        orderNumber: order.orderNumber,
        status: order.status,
        paymentStatus: order.paymentStatus,
        total: order.total,
        currency: order.currency,
        items: order.items.map((item) => ({
          productId: item.productId ? String(item.productId) : undefined,
          serviceId: item.serviceId ? String(item.serviceId) : undefined,
          name: item.name,
          variantName: item.variantName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          lineTotal: item.lineTotal,
        })),
        customer: order.customerSnapshot,
        shippingAddress: order.shippingAddress,
        paidAt: order.paidAt?.toISOString(),
      },
    });
  }

  if (data.ticketId) {
    const ticket = await SupportTicketModel.findOne({
      _id: data.ticketId,
      workspaceId: data.workspaceId,
    });
    if (!ticket) {
      return null;
    }

    return redactPayloadSecrets({
      event: data.eventType,
      eventId,
      createdAt,
      workspaceId: data.workspaceId,
      ticket: {
        id: String(ticket._id),
        ticketNumber: ticket.ticketNumber,
        subject: ticket.subject,
        status: ticket.status,
        priority: ticket.priority,
        source: ticket.source,
      },
    });
  }

  return redactPayloadSecrets({
    event: data.eventType,
    eventId,
    createdAt,
    workspaceId: data.workspaceId,
  });
}

async function fanOutEventDeliveries(
  data: WebhookOrderJobPayload
): Promise<{ dispatched: number; skipped?: string }> {
  const webhooks = await WebhookModel.find({
    workspaceId: data.workspaceId,
    status: "ENABLED",
    events: data.eventType,
  });

  if (webhooks.length === 0) {
    return { dispatched: 0, skipped: "no-matching-webhooks" };
  }

  const payload = await buildEventPayload(data);
  if (!payload) {
    return { dispatched: 0, skipped: "source-entity-not-found" };
  }

  const eventId = String(payload.eventId);
  const queue = getQueue<WebhookOrderJobPayload>(QUEUE_NAMES.ORDER_WEBHOOK);

  let dispatched = 0;
  for (const webhook of webhooks) {
    const delivery = await WebhookDeliveryModel.create({
      workspaceId: data.workspaceId,
      webhookId: webhook._id,
      eventId,
      eventType: data.eventType,
      requestUrl: webhook.url,
      requestHeadersSummary: {},
      requestPayload: payload,
      status: "PENDING",
      attempt: 1,
    });

    await queue.add("deliver", {
      kind: "deliver",
      eventType: data.eventType,
      workspaceId: data.workspaceId,
      deliveryId: String(delivery._id),
    });
    dispatched += 1;
  }

  return { dispatched };
}

async function executeSingleDelivery(
  job: Job<WebhookOrderJobPayload>
): Promise<{ status: string; responseStatus?: number }> {
  const deliveryId = job.data.deliveryId;
  if (!deliveryId) {
    return { status: "SKIPPED" };
  }

  const delivery = await WebhookDeliveryModel.findOne({
    _id: deliveryId,
    workspaceId: job.data.workspaceId,
  });
  if (!delivery) {
    return { status: "NOT_FOUND" };
  }

  const webhook = await WebhookModel.findOne({
    _id: delivery.webhookId,
    workspaceId: job.data.workspaceId,
  });

  if (!webhook || webhook.status === "DISABLED") {
    delivery.status = "DISABLED";
    delivery.completedAt = new Date();
    delivery.nextRetryAt = undefined;
    delivery.error = webhook
      ? "Webhook was disabled before delivery."
      : "Webhook was deleted before delivery.";
    await delivery.save();
    return { status: "DISABLED" };
  }

  try {
    await validateExternalUrl(webhook.url);
  } catch (err) {
    const message =
      err instanceof SsrfValidationError
        ? err.message
        : "Invalid webhook target URL.";
    delivery.status = "FAILED";
    delivery.completedAt = new Date();
    delivery.nextRetryAt = undefined;
    delivery.error = message;
    await delivery.save();
    return { status: "FAILED" };
  }

  if (job.attemptsMade > 0) {
    delivery.attempt = (delivery.attempt ?? 1) + 1;
  }
  delivery.status = "SENDING";
  delivery.startedAt = new Date();
  delivery.requestUrl = webhook.url;
  delivery.nextRetryAt = undefined;
  delivery.error = undefined;

  const rawBody = JSON.stringify(delivery.requestPayload ?? {});
  const timestamp = Math.floor(Date.now() / 1000);
  const { signatureHeader } = signWebhookPayload(
    webhook.secret,
    timestamp,
    rawBody
  );

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "Zooba-Webhook-Worker/1.0",
    "X-Zooba-Event": delivery.eventType,
    "X-Zooba-Event-Id": delivery.eventId,
    "X-Zooba-Delivery": String(delivery._id),
    [WEBHOOK_SIGNATURE_HEADER]: signatureHeader,
  };

  delivery.requestHeadersSummary = redactSensitiveHeaders(headers);
  await delivery.save();

  const maxAttempts = job.opts.attempts ?? 3;
  const currentRun = job.attemptsMade + 1;

  try {
    const response = await fetch(webhook.url, {
      method: "POST",
      headers,
      body: rawBody,
      redirect: "error",
      signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
    });

    const responseText = await response.text().catch(() => "");
    const preview = truncatePreview(responseText, MAX_RESPONSE_PREVIEW_BYTES);

    delivery.responseStatus = response.status;
    delivery.responseBodyPreview = preview;

    if (response.ok) {
      delivery.status = "DELIVERED";
      delivery.completedAt = new Date();
      delivery.nextRetryAt = undefined;
      delivery.error = undefined;
      await delivery.save();
      return { status: "DELIVERED", responseStatus: response.status };
    }

    const errorMessage = `Webhook responded with HTTP ${response.status}`;
    if (!shouldRetryWebhookStatus(response.status)) {
      delivery.status = "FAILED";
      delivery.completedAt = new Date();
      delivery.nextRetryAt = undefined;
      delivery.error = errorMessage;
      await delivery.save();
      return { status: "FAILED", responseStatus: response.status };
    }

    if (currentRun < maxAttempts) {
      delivery.status = "RETRYING";
      delivery.nextRetryAt = computeNextRetryAt(job);
      delivery.error = errorMessage;
      await delivery.save();
      throw new Error(errorMessage);
    }

    delivery.status = "FAILED";
    delivery.completedAt = new Date();
    delivery.nextRetryAt = undefined;
    delivery.error = errorMessage;
    await delivery.save();
    throw new Error(errorMessage);
  } catch (err) {
    // Re-throw already-persisted 5xx retry/failure errors without overwriting status
    if (
      err instanceof Error &&
      err.message.startsWith("Webhook responded with HTTP ")
    ) {
      throw err;
    }

    const errorMessage =
      err instanceof Error ? err.message : "Network or timeout error";

    if (currentRun < maxAttempts) {
      delivery.status = "RETRYING";
      delivery.nextRetryAt = computeNextRetryAt(job);
      delivery.error = errorMessage;
      await delivery.save();
      throw new Error(errorMessage);
    }

    delivery.status = "FAILED";
    delivery.completedAt = new Date();
    delivery.nextRetryAt = undefined;
    delivery.error = errorMessage;
    await delivery.save();
    throw new Error(errorMessage);
  }
}

/**
 * BullMQ processor for `order.webhook`.
 * Handles both event fan-out jobs and isolated per-webhook delivery/retry jobs.
 */
export async function processOrderWebhookJob(
  job: Job<WebhookOrderJobPayload>
): Promise<unknown> {
  await connectDatabase();

  if (job.data.kind === "deliver" || job.data.deliveryId) {
    return executeSingleDelivery(job);
  }

  return fanOutEventDeliveries(job.data);
}
