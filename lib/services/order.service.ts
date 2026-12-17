import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import type { OrderDraft, OrderDraftItem } from "@/lib/ai/agent/order-flow";
import { connectDatabase } from "@/lib/db/client";
import {
  OrderModel,
  type IOrderCustomerSnapshot,
  type IOrderItem,
  type OrderDocument,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/db/models/order.model";
import { ProductModel } from "@/lib/db/models/product.model";
import { ServiceModel } from "@/lib/db/models/service.model";
import { WebhookDeliveryModel } from "@/lib/db/models/webhook-delivery.model";
import { clampPagination } from "@/lib/db/pagination";
import { getQueue, QUEUE_NAMES } from "@/lib/queue/queues";
import { upsertCustomer } from "@/lib/services/customer.service";

export type { OrderDraft, OrderDraftItem };
export { issueOrderPaymentUrl } from "@/lib/services/payment.service";

export interface SerializedOrderItem {
  itemType: "PRODUCT" | "SERVICE";
  productId?: string;
  serviceId?: string;
  sku?: string;
  name: string;
  variantName?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface SerializedOrderSummary {
  orderId: string;
  orderNumber: string;
  customerId: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paidAt?: string;
  paymentUrl?: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  currency: string;
  customerSnapshot: IOrderCustomerSnapshot;
  shippingAddress: Record<string, unknown>;
  source: string;
  chatSessionId?: string;
  items: SerializedOrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface SerializedWebhookDelivery {
  id: string;
  eventId: string;
  eventType: string;
  requestUrl: string;
  status: string;
  attempt: number;
  responseStatus?: number;
  error?: string;
  completedAt?: string;
  createdAt: string;
}

export interface SerializedOrderDetails extends SerializedOrderSummary {
  webhookDeliveries: SerializedWebhookDelivery[];
}

export interface ListOrdersFilters {
  workspaceId: string;
  page?: number;
  limit?: number;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  q?: string;
  from?: string;
  to?: string;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function serializeOrder(doc: OrderDocument): SerializedOrderSummary {
  return {
    orderId: String(doc._id),
    orderNumber: doc.orderNumber,
    customerId: String(doc.customerId),
    status: doc.status,
    paymentStatus: doc.paymentStatus,
    ...(doc.paidAt ? { paidAt: doc.paidAt.toISOString() } : {}),
    ...(doc.paymentStatus !== "PAID" && doc.paymentUrl
      ? { paymentUrl: doc.paymentUrl }
      : {}),
    subtotal: doc.subtotal,
    deliveryFee: doc.deliveryFee,
    total: doc.total,
    currency: doc.currency,
    customerSnapshot: doc.customerSnapshot,
    shippingAddress: doc.shippingAddress,
    source: doc.source,
    ...(doc.chatSessionId ? { chatSessionId: String(doc.chatSessionId) } : {}),
    items: doc.items.map((item) => ({
      itemType: item.itemType ?? (item.serviceId ? "SERVICE" : "PRODUCT"),
      ...(item.productId ? { productId: String(item.productId) } : {}),
      ...(item.serviceId ? { serviceId: String(item.serviceId) } : {}),
      ...(item.sku ? { sku: item.sku } : {}),
      name: item.name,
      ...(item.variantName ? { variantName: item.variantName } : {}),
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
    })),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = randomBytes(2).toString("hex").toUpperCase();
  return `ORD-${datePart}-${suffix}`;
}

async function resolveHydratedItems(
  workspaceId: string,
  draftItems: OrderDraftItem[]
): Promise<{ items: IOrderItem[]; subtotal: number; currency: string }> {
  const items: IOrderItem[] = [];
  let subtotal = 0;
  let currency = "USD";

  for (const draftItem of draftItems) {
    const kind = draftItem.itemType ?? (draftItem.serviceId ? "SERVICE" : "PRODUCT");

    if (kind === "SERVICE") {
      const serviceKey = draftItem.serviceId ?? draftItem.productId ?? "";
      if (!mongoose.Types.ObjectId.isValid(serviceKey)) {
        throw new Error(`Invalid service ID: ${serviceKey}`);
      }
      const service = await ServiceModel.findOne({
        _id: serviceKey,
        workspaceId,
        status: "ACTIVE",
      });
      if (!service) {
        throw new Error(`Active service not found: ${serviceKey}`);
      }
      if (service.pricingType === "CUSTOM_QUOTE" || service.basePrice === undefined) {
        throw new Error(
          `Service "${service.name}" requires a custom quote; use requestServiceQuote instead.`
        );
      }

      const unitPrice = service.basePrice;
      const lineTotal = Number((unitPrice * draftItem.quantity).toFixed(2));
      subtotal = Number((subtotal + lineTotal).toFixed(2));
      currency = service.currency || currency;

      items.push({
        itemType: "SERVICE",
        serviceId: service._id,
        name: service.name,
        ...(draftItem.variantName ? { variantName: draftItem.variantName } : {}),
        quantity: draftItem.quantity,
        unitPrice,
        lineTotal,
      });
      continue;
    }

    const productKey = draftItem.productId ?? "";
    if (!mongoose.Types.ObjectId.isValid(productKey)) {
      throw new Error(`Invalid product ID: ${productKey}`);
    }
    const product = await ProductModel.findOne({
      _id: productKey,
      workspaceId,
      status: "ACTIVE",
    });
    if (!product) {
      throw new Error(`Active product not found: ${productKey}`);
    }

    const variant = draftItem.variantName
      ? product.variants.find((v) => v.name === draftItem.variantName)
      : undefined;
    const unitPrice = variant?.price ?? product.price;
    const sku = variant?.sku ?? product.sku;
    const lineTotal = Number((unitPrice * draftItem.quantity).toFixed(2));
    subtotal = Number((subtotal + lineTotal).toFixed(2));
    currency = product.currency || currency;

    items.push({
      itemType: "PRODUCT",
      productId: product._id,
      ...(sku ? { sku } : {}),
      name: product.name,
      ...(variant ? { variantName: variant.name } : {}),
      quantity: draftItem.quantity,
      unitPrice,
      lineTotal,
    });
  }

  return { items, subtotal, currency };
}

function buildOrdersFilter(filters: Omit<ListOrdersFilters, "page" | "limit">): Record<string, unknown> {
  const query: Record<string, unknown> = { workspaceId: filters.workspaceId };

  if (filters.status) {
    query.status = filters.status;
  }
  if (filters.paymentStatus) {
    query.paymentStatus = filters.paymentStatus;
  }
  if (filters.q?.trim()) {
    const pattern = new RegExp(escapeRegex(filters.q.trim()), "i");
    query.$or = [
      { orderNumber: pattern },
      { "customerSnapshot.name": pattern },
      { "customerSnapshot.phone": pattern },
    ];
  }
  if (filters.from || filters.to) {
    const createdAt: Record<string, Date> = {};
    if (filters.from) {
      const fromDate = new Date(filters.from);
      if (!Number.isNaN(fromDate.getTime())) {
        createdAt.$gte = fromDate;
      }
    }
    if (filters.to) {
      const toDate = new Date(filters.to);
      if (!Number.isNaN(toDate.getTime())) {
        // Include full end day when ISO date-only string is passed
        if (/^\d{4}-\d{2}-\d{2}$/.test(filters.to)) {
          toDate.setUTCHours(23, 59, 59, 999);
        }
        createdAt.$lte = toDate;
      }
    }
    if (Object.keys(createdAt).length > 0) {
      query.createdAt = createdAt;
    }
  }

  return query;
}

/**
 * Creates a workspace-scoped order from a confirmed chat session draft with idempotency.
 */
export async function createOrderFromDraft(input: {
  workspaceId: string;
  chatSessionId: string;
  idempotencyKey: string;
  draft: OrderDraft;
}): Promise<SerializedOrderSummary> {
  await connectDatabase();

  const existing = await OrderModel.findOne({
    workspaceId: input.workspaceId,
    idempotencyKey: input.idempotencyKey,
  });
  if (existing) {
    return serializeOrder(existing);
  }

  const { draft } = input;
  if (
    draft.state !== "WAITING_CONFIRMATION" &&
    draft.state !== "REVIEWING_ORDER"
  ) {
    throw new Error("Order draft is not in WAITING_CONFIRMATION state");
  }
  if (!draft.name || !draft.phone || !draft.address || !draft.city) {
    throw new Error("Customer name, phone, address, and city are required");
  }
  if (!draft.items || draft.items.length === 0) {
    throw new Error("At least one active product or service item is required");
  }

  const { items, subtotal, currency } = await resolveHydratedItems(
    input.workspaceId,
    draft.items
  );
  const customerId = await upsertCustomer(input.workspaceId, {
    name: draft.name,
    phone: draft.phone,
    address: draft.address,
    city: draft.city,
    email: draft.email,
  });

  const order = await OrderModel.create({
    workspaceId: input.workspaceId,
    customerId,
    orderNumber: generateOrderNumber(),
    idempotencyKey: input.idempotencyKey,
    items,
    subtotal,
    deliveryFee: 0,
    total: subtotal,
    currency,
    status: "PENDING",
    paymentStatus: "UNPAID",
    customerSnapshot: {
      name: draft.name.trim(),
      phone: draft.phone.trim(),
      ...(draft.email ? { email: draft.email.trim() } : {}),
    },
    shippingAddress: {
      street: draft.address.trim(),
      city: draft.city.trim(),
      ...(draft.notes ? { notes: draft.notes.trim() } : {}),
    },
    source: "agent",
    chatSessionId: input.chatSessionId,
  });

  try {
    await enqueueOrderWebhookDispatch(
      input.workspaceId,
      String(order._id),
      "order.created"
    );
  } catch (err) {
    console.warn("[order] Failed to enqueue order.created webhook:", err);
  }

  return serializeOrder(order);
}

/**
 * Alias for creating a confirmed order from draft.
 */
export const createConfirmedOrder = createOrderFromDraft;

/**
 * Fetches a single order by MongoDB ID or orderNumber scoped to workspaceId.
 */
export async function getOrderByIdOrNumber(
  workspaceId: string,
  orderIdOrNumber: string
): Promise<SerializedOrderSummary | null> {
  const key = orderIdOrNumber.trim();
  if (!key) {
    return null;
  }

  await connectDatabase();
  const filter = mongoose.Types.ObjectId.isValid(key)
    ? { _id: key, workspaceId }
    : { orderNumber: key.toUpperCase(), workspaceId };

  const doc = await OrderModel.findOne(filter);
  return doc ? serializeOrder(doc) : null;
}

/**
 * Fetches full order details including linked webhook delivery logs.
 */
export async function getOrderDetails(
  workspaceId: string,
  orderIdOrNumber: string
): Promise<SerializedOrderDetails | null> {
  const summary = await getOrderByIdOrNumber(workspaceId, orderIdOrNumber);
  if (!summary) {
    return null;
  }

  const deliveries = await WebhookDeliveryModel.find({
    workspaceId,
    $or: [
      { "requestPayload.orderId": summary.orderId },
      { "requestPayload.orderNumber": summary.orderNumber },
    ],
  })
    .sort({ createdAt: -1 })
    .limit(20);

  return {
    ...summary,
    webhookDeliveries: deliveries.map((d) => ({
      id: String(d._id),
      eventId: d.eventId,
      eventType: d.eventType,
      requestUrl: d.requestUrl,
      status: d.status,
      attempt: d.attempt,
      ...(d.responseStatus !== undefined ? { responseStatus: d.responseStatus } : {}),
      ...(d.error ? { error: d.error } : {}),
      ...(d.completedAt ? { completedAt: d.completedAt.toISOString() } : {}),
      createdAt: d.createdAt.toISOString(),
    })),
  };
}

/**
 * Lists workspace orders with bounded pagination and filters.
 */
export async function listOrders(filters: ListOrdersFilters): Promise<{
  items: SerializedOrderSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  await connectDatabase();
  const { page, limit, skip } = clampPagination(filters.page, filters.limit);
  const query = buildOrdersFilter(filters);

  const [docs, total] = await Promise.all([
    OrderModel.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    OrderModel.countDocuments(query),
  ]);

  return {
    items: docs.map(serializeOrder),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

/**
 * Updates an order's fulfillment status and enqueues an order.status_updated webhook.
 */
export async function updateOrderStatus(
  workspaceId: string,
  orderIdOrNumber: string,
  status: OrderStatus
): Promise<SerializedOrderSummary | null> {
  const key = orderIdOrNumber.trim();
  if (!key) {
    return null;
  }

  await connectDatabase();
  const filter = mongoose.Types.ObjectId.isValid(key)
    ? { _id: key, workspaceId }
    : { orderNumber: key.toUpperCase(), workspaceId };

  const order = await OrderModel.findOneAndUpdate(
    filter,
    { $set: { status } },
    { new: true }
  );

  if (!order) {
    return null;
  }

  try {
    await enqueueOrderWebhookDispatch(
      workspaceId,
      String(order._id),
      "order.status_changed"
    );
  } catch (err) {
    console.warn("[order] Failed to enqueue order.status_changed webhook:", err);
  }

  return serializeOrder(order);
}

/**
 * Returns filtered orders for CSV/JSON export.
 */
export async function exportOrders(
  filters: Omit<ListOrdersFilters, "page" | "limit">
): Promise<SerializedOrderSummary[]> {
  await connectDatabase();
  const query = buildOrdersFilter(filters);
  const docs = await OrderModel.find(query).sort({ createdAt: -1 }).limit(5000);
  return docs.map(serializeOrder);
}

/**
 * Lists recent orders for a customer by phone number or customer ID within workspaceId.
 */
export async function listOrdersByCustomer(
  workspaceId: string,
  phoneOrCustomerId: string
): Promise<SerializedOrderSummary[]> {
  const key = phoneOrCustomerId.trim();
  if (!key) {
    return [];
  }

  await connectDatabase();
  const filter = mongoose.Types.ObjectId.isValid(key)
    ? { workspaceId, customerId: key }
    : { workspaceId, "customerSnapshot.phone": key };

  const docs = await OrderModel.find(filter).sort({ createdAt: -1 }).limit(10);
  return docs.map(serializeOrder);
}

/**
 * Enqueues an `order.webhook` dispatch job for an order in the workspace.
 */
export async function enqueueOrderWebhookDispatch(
  workspaceId: string,
  orderId: string,
  eventType = "order.created"
): Promise<{ queued: boolean; orderNumber?: string }> {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    return { queued: false };
  }

  await connectDatabase();
  const order = await OrderModel.findOne({ _id: orderId, workspaceId });
  if (!order) {
    return { queued: false };
  }

  const queue = getQueue(QUEUE_NAMES.ORDER_WEBHOOK);
  await queue.add(eventType, {
    eventType,
    workspaceId,
    orderId: String(order._id),
    orderNumber: order.orderNumber,
  });

  return { queued: true, orderNumber: order.orderNumber };
}
