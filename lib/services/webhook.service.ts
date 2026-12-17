import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { connectDatabase } from "@/lib/db/client";
import {
  WebhookDeliveryModel,
  type WebhookDeliveryDocument,
  type WebhookDeliveryStatus,
} from "@/lib/db/models/webhook-delivery.model";
import {
  WebhookModel,
  type WebhookDocument,
  type WebhookStatus,
} from "@/lib/db/models/webhook.model";
import { clampPagination } from "@/lib/db/pagination";
import { getQueue, QUEUE_NAMES } from "@/lib/queue/queues";
import { redactPayloadSecrets } from "@/lib/security/redact";
import { validateExternalUrl } from "@/lib/security/ssrf-guard";
import { generateWebhookSecret } from "@/lib/security/webhook-signer";

export interface WebhookPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const WEBHOOK_EVENTS = [
  "order.created",
  "order.paid",
  "order.status_changed",
  "support.ticket.created",
  "support.ticket.status_changed",
] as const;

export type WebhookEventType = (typeof WEBHOOK_EVENTS)[number];

export interface SerializedWebhook {
  id: string;
  workspaceId: string;
  name: string;
  url: string;
  events: string[];
  status: WebhookStatus;
  secretConfigured: boolean;
  secretLast4: string;
  lastDeliveryAt?: string;
  lastDeliveryStatus?: WebhookDeliveryStatus;
  lastResponseStatus?: number;
  successCount: number;
  failureCount: number;
  retryCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SerializedWebhookDeliveryDetail {
  id: string;
  workspaceId: string;
  webhookId: string;
  eventId: string;
  eventType: string;
  requestUrl: string;
  requestHeadersSummary: Record<string, string>;
  requestPayload: Record<string, unknown>;
  responseStatus?: number;
  responseBodyPreview?: string;
  status: WebhookDeliveryStatus;
  attempt: number;
  startedAt?: string;
  completedAt?: string;
  nextRetryAt?: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WebhookOrderJobPayload {
  kind: "event" | "deliver";
  eventType: string;
  workspaceId: string;
  orderId?: string;
  orderNumber?: string;
  ticketId?: string;
  ticketNumber?: string;
  paidAt?: string;
  deliveryId?: string;
}

export interface CreateWebhookInput {
  workspaceId: string;
  name: string;
  url: string;
  events: string[];
  secret?: string;
}

export interface UpdateWebhookInput {
  name?: string;
  url?: string;
  events?: string[];
  status?: WebhookStatus;
  rotateSecret?: boolean;
}

export class WebhookNotFoundError extends Error {
  constructor(message = "Webhook not found") {
    super(message);
    this.name = "WebhookNotFoundError";
  }
}

export class WebhookDeliveryNotFoundError extends Error {
  constructor(message = "Webhook delivery not found") {
    super(message);
    this.name = "WebhookDeliveryNotFoundError";
  }
}

export class WebhookRetryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WebhookRetryError";
  }
}

function serializeHeadersSummary(
  raw: WebhookDeliveryDocument["requestHeadersSummary"]
): Record<string, string> {
  if (!raw) {
    return {};
  }
  if (raw instanceof Map) {
    return Object.fromEntries(raw.entries());
  }
  return { ...raw };
}

export function serializeWebhookDelivery(
  doc: WebhookDeliveryDocument
): SerializedWebhookDeliveryDetail {
  return {
    id: String(doc._id),
    workspaceId: String(doc.workspaceId),
    webhookId: String(doc.webhookId),
    eventId: doc.eventId,
    eventType: doc.eventType,
    requestUrl: doc.requestUrl,
    requestHeadersSummary: serializeHeadersSummary(doc.requestHeadersSummary),
    requestPayload:
      (doc.requestPayload as Record<string, unknown> | undefined) ?? {},
    responseStatus: doc.responseStatus,
    responseBodyPreview: doc.responseBodyPreview,
    status: doc.status,
    attempt: doc.attempt,
    startedAt: doc.startedAt?.toISOString(),
    completedAt: doc.completedAt?.toISOString(),
    nextRetryAt: doc.nextRetryAt?.toISOString(),
    error: doc.error,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function serializeWebhook(
  doc: WebhookDocument,
  stats?: {
    lastDeliveryAt?: Date;
    lastDeliveryStatus?: WebhookDeliveryStatus;
    lastResponseStatus?: number;
    successCount: number;
    failureCount: number;
    retryCount: number;
  }
): SerializedWebhook {
  return {
    id: String(doc._id),
    workspaceId: String(doc.workspaceId),
    name: doc.name,
    url: doc.url,
    events: doc.events,
    status: doc.status,
    secretConfigured: Boolean(doc.secret),
    secretLast4: doc.secret ? doc.secret.slice(-4) : "",
    lastDeliveryAt: stats?.lastDeliveryAt?.toISOString(),
    lastDeliveryStatus: stats?.lastDeliveryStatus,
    lastResponseStatus: stats?.lastResponseStatus,
    successCount: stats?.successCount ?? 0,
    failureCount: stats?.failureCount ?? 0,
    retryCount: stats?.retryCount ?? 0,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

/**
 * Lists all webhooks for a workspace along with aggregated delivery statistics.
 */
export async function listWebhooks(
  workspaceId: string
): Promise<SerializedWebhook[]> {
  await connectDatabase();

  const webhooks = await WebhookModel.find({ workspaceId }).sort({
    createdAt: -1,
  });
  if (webhooks.length === 0) {
    return [];
  }

  const webhookIds = webhooks.map((w) => w._id);
  const aggregated = await WebhookDeliveryModel.aggregate<{
    _id: mongoose.Types.ObjectId;
    successCount: number;
    failureCount: number;
    retryCount: number;
    lastDeliveryAt?: Date;
    lastDeliveryStatus?: WebhookDeliveryStatus;
    lastResponseStatus?: number;
  }>([
    { $match: { webhookId: { $in: webhookIds } } },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: "$webhookId",
        successCount: {
          $sum: { $cond: [{ $eq: ["$status", "DELIVERED"] }, 1, 0] },
        },
        failureCount: {
          $sum: { $cond: [{ $eq: ["$status", "FAILED"] }, 1, 0] },
        },
        retryCount: {
          $sum: { $max: [{ $subtract: ["$attempt", 1] }, 0] },
        },
        lastDeliveryAt: { $first: "$createdAt" },
        lastDeliveryStatus: { $first: "$status" },
        lastResponseStatus: { $first: "$responseStatus" },
      },
    },
  ]);

  const statsMap = new Map(aggregated.map((row) => [String(row._id), row]));

  return webhooks.map((doc) =>
    serializeWebhook(doc, statsMap.get(String(doc._id)))
  );
}

/**
 * Creates a new webhook after validating its target URL against SSRF rules.
 * Returns the raw signing secret once on creation.
 */
export async function createWebhook(
  input: CreateWebhookInput
): Promise<{ webhook: SerializedWebhook; secret: string }> {
  const parsedUrl = await validateExternalUrl(input.url);
  await connectDatabase();

  const rawSecret = input.secret?.trim() || generateWebhookSecret();
  const doc = await WebhookModel.create({
    workspaceId: input.workspaceId,
    name: input.name.trim(),
    url: parsedUrl.toString(),
    events: Array.from(new Set(input.events)),
    secret: rawSecret,
    status: "ENABLED",
  });

  return {
    webhook: serializeWebhook(doc),
    secret: rawSecret,
  };
}

/**
 * Updates a webhook's configuration or toggles its enabled/disabled state.
 */
export async function updateWebhook(
  workspaceId: string,
  webhookId: string,
  input: UpdateWebhookInput
): Promise<{ webhook: SerializedWebhook; secret?: string }> {
  if (!mongoose.Types.ObjectId.isValid(webhookId)) {
    throw new WebhookNotFoundError();
  }

  let validatedUrl: string | undefined;
  if (input.url !== undefined) {
    const parsed = await validateExternalUrl(input.url);
    validatedUrl = parsed.toString();
  }

  await connectDatabase();

  const updates: Record<string, unknown> = {};
  if (input.name !== undefined) updates.name = input.name.trim();
  if (validatedUrl !== undefined) updates.url = validatedUrl;
  if (input.events !== undefined)
    updates.events = Array.from(new Set(input.events));
  if (input.status !== undefined) updates.status = input.status;

  let rotatedSecret: string | undefined;
  if (input.rotateSecret) {
    rotatedSecret = generateWebhookSecret();
    updates.secret = rotatedSecret;
  }

  const doc = await WebhookModel.findOneAndUpdate(
    { _id: webhookId, workspaceId },
    { $set: updates },
    { new: true }
  );

  if (!doc) {
    throw new WebhookNotFoundError();
  }

  return {
    webhook: serializeWebhook(doc),
    ...(rotatedSecret ? { secret: rotatedSecret } : {}),
  };
}

/**
 * Deletes a webhook and its associated delivery logs for the workspace.
 */
export async function deleteWebhook(
  workspaceId: string,
  webhookId: string
): Promise<void> {
  if (!mongoose.Types.ObjectId.isValid(webhookId)) {
    throw new WebhookNotFoundError();
  }

  await connectDatabase();
  const deleted = await WebhookModel.findOneAndDelete({
    _id: webhookId,
    workspaceId,
  });

  if (!deleted) {
    throw new WebhookNotFoundError();
  }

  await WebhookDeliveryModel.deleteMany({ workspaceId, webhookId });
}

/**
 * Lists paginated delivery attempts for a specific webhook.
 */
export async function listWebhookDeliveries(
  workspaceId: string,
  webhookId: string,
  paginationInput: { page?: number; limit?: number } = {}
): Promise<{
  items: SerializedWebhookDeliveryDetail[];
  pagination: WebhookPaginationMeta;
}> {
  if (!mongoose.Types.ObjectId.isValid(webhookId)) {
    throw new WebhookNotFoundError();
  }

  await connectDatabase();
  const exists = await WebhookModel.exists({ _id: webhookId, workspaceId });
  if (!exists) {
    throw new WebhookNotFoundError();
  }

  const { page, limit, skip } = clampPagination(
    paginationInput.page,
    paginationInput.limit
  );

  const [docs, total] = await Promise.all([
    WebhookDeliveryModel.find({ workspaceId, webhookId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    WebhookDeliveryModel.countDocuments({ workspaceId, webhookId }),
  ]);

  return {
    items: docs.map(serializeWebhookDelivery),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

/**
 * Fetches a single webhook delivery record scoped to the workspace.
 */
export async function getWebhookDeliveryById(
  workspaceId: string,
  deliveryId: string
): Promise<SerializedWebhookDeliveryDetail> {
  if (!mongoose.Types.ObjectId.isValid(deliveryId)) {
    throw new WebhookDeliveryNotFoundError();
  }

  await connectDatabase();
  const doc = await WebhookDeliveryModel.findOne({
    _id: deliveryId,
    workspaceId,
  });
  if (!doc) {
    throw new WebhookDeliveryNotFoundError();
  }

  return serializeWebhookDelivery(doc);
}

/**
 * Creates a synthetic test delivery record and enqueues it for asynchronous execution.
 */
export async function testWebhook(
  workspaceId: string,
  webhookId: string
): Promise<SerializedWebhookDeliveryDetail> {
  if (!mongoose.Types.ObjectId.isValid(webhookId)) {
    throw new WebhookNotFoundError();
  }

  await connectDatabase();
  const webhook = await WebhookModel.findOne({ _id: webhookId, workspaceId });
  if (!webhook) {
    throw new WebhookNotFoundError();
  }

  await validateExternalUrl(webhook.url);

  const eventId = `evt_test_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const nowIso = new Date().toISOString();
  const payload = redactPayloadSecrets({
    event: "order.created",
    eventId,
    createdAt: nowIso,
    workspaceId,
    test: true,
    order: {
      id: "order_test_sample",
      orderNumber: "ORD-TEST-0001",
      status: "CONFIRMED",
      paymentStatus: "UNPAID",
      total: 50,
      currency: "USD",
      items: [
        {
          title: "Sample Product",
          quantity: 1,
          unitPrice: 50,
          lineTotal: 50,
        },
      ],
      customer: {
        name: "Test Customer",
        phone: "+15550000000",
      },
      shippingAddress: {
        street: "123 Test St",
        city: "Sample City",
      },
    },
  });

  const delivery = await WebhookDeliveryModel.create({
    workspaceId,
    webhookId: webhook._id,
    eventId,
    eventType: "order.created",
    requestUrl: webhook.url,
    requestHeadersSummary: {},
    requestPayload: payload,
    status: "PENDING",
    attempt: 1,
  });

  const queue = getQueue<WebhookOrderJobPayload>(QUEUE_NAMES.ORDER_WEBHOOK);
  await queue.add("deliver", {
    kind: "deliver",
    eventType: "order.created",
    workspaceId,
    deliveryId: String(delivery._id),
  });

  return serializeWebhookDelivery(delivery);
}

/**
 * Re-queues a failed, retrying, or previously disabled delivery for a manual retry.
 */
export async function retryWebhookDelivery(
  workspaceId: string,
  deliveryId: string
): Promise<SerializedWebhookDeliveryDetail> {
  if (!mongoose.Types.ObjectId.isValid(deliveryId)) {
    throw new WebhookDeliveryNotFoundError();
  }

  await connectDatabase();
  const delivery = await WebhookDeliveryModel.findOne({
    _id: deliveryId,
    workspaceId,
  });
  if (!delivery) {
    throw new WebhookDeliveryNotFoundError();
  }

  if (delivery.status === "SENDING" || delivery.status === "PENDING") {
    throw new WebhookRetryError(
      "Delivery is already pending or in progress."
    );
  }

  const webhook = await WebhookModel.findOne({
    _id: delivery.webhookId,
    workspaceId,
  });
  if (!webhook) {
    throw new WebhookNotFoundError("Parent webhook no longer exists.");
  }
  if (webhook.status === "DISABLED") {
    throw new WebhookRetryError(
      "Enable the webhook before retrying this delivery."
    );
  }

  await validateExternalUrl(webhook.url);

  delivery.status = "PENDING";
  delivery.requestUrl = webhook.url;
  delivery.attempt = (delivery.attempt ?? 1) + 1;
  delivery.error = undefined;
  delivery.completedAt = undefined;
  delivery.nextRetryAt = undefined;
  await delivery.save();

  const queue = getQueue<WebhookOrderJobPayload>(QUEUE_NAMES.ORDER_WEBHOOK);
  await queue.add("deliver", {
    kind: "deliver",
    eventType: delivery.eventType,
    workspaceId,
    deliveryId: String(delivery._id),
  });

  return serializeWebhookDelivery(delivery);
}

/**
 * Enqueues a domain event onto the `order.webhook` queue without throwing on queue errors.
 */
export async function enqueueWebhookEvent(input: {
  eventType: WebhookEventType;
  workspaceId: string;
  orderId?: string;
  orderNumber?: string;
  ticketId?: string;
  ticketNumber?: string;
  paidAt?: string;
}): Promise<void> {
  try {
    const queue = getQueue<WebhookOrderJobPayload>(QUEUE_NAMES.ORDER_WEBHOOK);
    await queue.add(input.eventType, {
      kind: "event",
      ...input,
    });
  } catch (err) {
    console.warn(`[webhook] Failed to enqueue ${input.eventType}:`, err);
  }
}
