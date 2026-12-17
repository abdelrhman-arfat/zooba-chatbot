import { createHmac, timingSafeEqual } from "node:crypto";
import mongoose from "mongoose";
import { getServerEnv } from "@/lib/config/env";
import { connectDatabase } from "@/lib/db/client";
import { MessageModel } from "@/lib/db/models/message.model";
import { OrderModel, type OrderDocument } from "@/lib/db/models/order.model";
import { getQueue, QUEUE_NAMES } from "@/lib/queue/queues";

export interface IssuePaymentUrlResult {
  found: boolean;
  alreadyPaid?: boolean;
  orderNumber?: string;
  paidAt?: string;
  paymentUrl?: string;
  total?: number;
  currency?: string;
}

export interface MarkOrderPaidResult {
  found: boolean;
  alreadyPaid: boolean;
  orderId?: string;
  orderNumber?: string;
  paymentStatus?: string;
  status?: string;
  paidAt?: string;
}

function resolveSigningSecret(explicitSecret?: string): string {
  if (explicitSecret) {
    return explicitSecret;
  }
  const env = getServerEnv();
  return env.PAYMENT_PROVIDER_SECRET || env.GEMINI_API_KEY;
}

/**
 * Generates an HMAC-SHA256 payment token bound to workspaceId and orderNumber.
 */
export function signPaymentToken(
  workspaceId: string,
  orderNumber: string,
  secret?: string
): string {
  const key = resolveSigningSecret(secret);
  return createHmac("sha256", key)
    .update(`${workspaceId}:${orderNumber.toUpperCase()}`)
    .digest("hex");
}

/**
 * Verifies an HMAC-SHA256 payment token using timing-safe comparison.
 */
export function verifyPaymentToken(
  workspaceId: string,
  orderNumber: string,
  token: string,
  secret?: string
): boolean {
  const expected = signPaymentToken(workspaceId, orderNumber, secret);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(token.trim(), "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

async function findOrderByIdOrNumber(
  workspaceId: string,
  orderIdOrNumber: string
): Promise<OrderDocument | null> {
  const key = orderIdOrNumber.trim();
  if (!key) {
    return null;
  }
  const filter = mongoose.Types.ObjectId.isValid(key)
    ? { _id: key, workspaceId }
    : { orderNumber: key.toUpperCase(), workspaceId };
  return OrderModel.findOne(filter);
}

/**
 * Issues a signed payment URL for an unpaid/pending order, or reports if already PAID.
 */
export async function issueOrderPaymentUrl(
  workspaceId: string,
  orderIdOrNumber: string
): Promise<IssuePaymentUrlResult> {
  await connectDatabase();
  const order = await findOrderByIdOrNumber(workspaceId, orderIdOrNumber);
  if (!order) {
    return { found: false };
  }

  if (order.paymentStatus === "PAID") {
    return {
      found: true,
      alreadyPaid: true,
      orderNumber: order.orderNumber,
      paidAt: order.paidAt?.toISOString(),
      total: order.total,
      currency: order.currency,
    };
  }

  const { PUBLIC_APP_URL } = getServerEnv();
  const baseUrl = PUBLIC_APP_URL.replace(/\/$/, "");
  const token = signPaymentToken(workspaceId, order.orderNumber);
  const paymentUrl =
    order.paymentUrl ||
    `${baseUrl}/pay/${order.orderNumber}?token=${encodeURIComponent(token)}`;

  order.paymentUrl = paymentUrl;
  order.paymentStatus = "PENDING";
  await order.save();

  return {
    found: true,
    alreadyPaid: false,
    orderNumber: order.orderNumber,
    paymentUrl,
    total: order.total,
    currency: order.currency,
  };
}

/**
 * Marks an order as PAID, records paidAt, logs a chat note if linked, and enqueues order.paid webhook.
 */
export async function markOrderAsPaid(input: {
  workspaceId: string;
  orderIdOrNumber: string;
  actor?: string;
}): Promise<MarkOrderPaidResult> {
  await connectDatabase();
  const order = await findOrderByIdOrNumber(
    input.workspaceId,
    input.orderIdOrNumber
  );
  if (!order) {
    return { found: false, alreadyPaid: false };
  }

  if (order.paymentStatus === "PAID") {
    return {
      found: true,
      alreadyPaid: true,
      orderId: String(order._id),
      orderNumber: order.orderNumber,
      paymentStatus: order.paymentStatus,
      status: order.status,
      paidAt: order.paidAt?.toISOString(),
    };
  }

  const now = new Date();
  order.paymentStatus = "PAID";
  order.paidAt = now;
  if (order.status === "PENDING") {
    order.status = "CONFIRMED";
  }
  await order.save();

  if (order.chatSessionId) {
    await MessageModel.create({
      sessionId: order.chatSessionId,
      role: "assistant",
      content: `Payment confirmed for Order #${order.orderNumber}. Status is now PAID (${now.toISOString()}).`,
    });
  }

  try {
    const queue = getQueue(QUEUE_NAMES.ORDER_WEBHOOK);
    await queue.add("order.paid", {
      eventType: "order.paid",
      workspaceId: String(order.workspaceId),
      orderId: String(order._id),
      orderNumber: order.orderNumber,
      paidAt: now.toISOString(),
    });
  } catch (err) {
    console.warn("[payment] Failed to enqueue order.paid webhook:", err);
  }

  return {
    found: true,
    alreadyPaid: false,
    orderId: String(order._id),
    orderNumber: order.orderNumber,
    paymentStatus: order.paymentStatus,
    status: order.status,
    paidAt: now.toISOString(),
  };
}
