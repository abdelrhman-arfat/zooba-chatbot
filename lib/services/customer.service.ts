import mongoose from "mongoose";
import { connectDatabase } from "@/lib/db/client";
import {
  CustomerModel,
  type CustomerDocument,
  type ICustomerAddress,
} from "@/lib/db/models/customer.model";
import { OrderModel } from "@/lib/db/models/order.model";
import { SupportTicketModel } from "@/lib/db/models/support-ticket.model";
import { clampPagination } from "@/lib/db/pagination";
import type { CustomerInput } from "@/types/domain/order.schema";

export interface SerializedCustomer {
  id: string;
  workspaceId: string;
  name: string;
  phone: string;
  email?: string;
  addresses: ICustomerAddress[];
  orderCount: number;
  lastOrderDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SerializedCustomerDetails extends SerializedCustomer {
  orders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    total: number;
    currency: string;
    createdAt: string;
  }>;
  tickets: Array<{
    id: string;
    ticketNumber: string;
    subject: string;
    status: string;
    priority: string;
    createdAt: string;
  }>;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function serializeCustomer(
  doc: CustomerDocument,
  stats?: { orderCount: number; lastOrderDate?: Date }
): SerializedCustomer {
  return {
    id: String(doc._id),
    workspaceId: String(doc.workspaceId),
    name: doc.name,
    phone: doc.phone,
    ...(doc.email ? { email: doc.email } : {}),
    addresses: doc.addresses ?? [],
    orderCount: stats?.orderCount ?? 0,
    ...(stats?.lastOrderDate
      ? { lastOrderDate: stats.lastOrderDate.toISOString() }
      : {}),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

/**
 * Upserts a customer by (workspaceId, phone) and appends any new address.
 */
export async function upsertCustomer(
  workspaceId: string,
  input: CustomerInput
): Promise<mongoose.Types.ObjectId> {
  await connectDatabase();

  const update: Record<string, unknown> = {
    $set: {
      name: input.name.trim(),
      ...(input.email ? { email: input.email.trim().toLowerCase() } : {}),
    },
  };

  if (input.address && input.city) {
    update.$addToSet = {
      addresses: {
        street: input.address.trim(),
        city: input.city.trim(),
      },
    };
  }

  const customer = await CustomerModel.findOneAndUpdate(
    { workspaceId, phone: input.phone.trim() },
    update,
    { upsert: true, new: true }
  );

  return customer._id;
}

async function getOrderStatsByCustomerIds(
  workspaceId: string,
  customerIds: mongoose.Types.ObjectId[]
): Promise<Map<string, { orderCount: number; lastOrderDate?: Date }>> {
  if (customerIds.length === 0) {
    return new Map();
  }

  const rows = await OrderModel.aggregate<{
    _id: mongoose.Types.ObjectId;
    orderCount: number;
    lastOrderDate?: Date;
  }>([
    {
      $match: {
        workspaceId: new mongoose.Types.ObjectId(workspaceId),
        customerId: { $in: customerIds },
      },
    },
    {
      $group: {
        _id: "$customerId",
        orderCount: { $sum: 1 },
        lastOrderDate: { $max: "$createdAt" },
      },
    },
  ]);

  return new Map(
    rows.map((row) => [
      String(row._id),
      { orderCount: row.orderCount, lastOrderDate: row.lastOrderDate },
    ])
  );
}

function buildCustomerSearchFilter(
  workspaceId: string,
  q?: string
): Record<string, unknown> {
  const filter: Record<string, unknown> = { workspaceId };
  const trimmed = q?.trim();
  if (trimmed) {
    const pattern = new RegExp(escapeRegex(trimmed), "i");
    filter.$or = [{ name: pattern }, { phone: pattern }, { email: pattern }];
  }
  return filter;
}

/**
 * Lists workspace customers with bounded pagination and aggregated order counts.
 */
export async function listCustomers(input: {
  workspaceId: string;
  q?: string;
  page?: number;
  limit?: number;
}): Promise<{
  items: SerializedCustomer[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  await connectDatabase();
  const { page, limit, skip } = clampPagination(input.page, input.limit);
  const filter = buildCustomerSearchFilter(input.workspaceId, input.q);

  const [docs, total] = await Promise.all([
    CustomerModel.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limit),
    CustomerModel.countDocuments(filter),
  ]);

  const statsMap = await getOrderStatsByCustomerIds(
    input.workspaceId,
    docs.map((d) => d._id)
  );

  return {
    items: docs.map((doc) => serializeCustomer(doc, statsMap.get(String(doc._id)))),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

/**
 * Fetches full customer profile, saved addresses, order history, and support tickets.
 */
export async function getCustomerDetails(
  workspaceId: string,
  customerId: string
): Promise<SerializedCustomerDetails | null> {
  if (!mongoose.Types.ObjectId.isValid(customerId)) {
    return null;
  }

  await connectDatabase();
  const customer = await CustomerModel.findOne({ _id: customerId, workspaceId });
  if (!customer) {
    return null;
  }

  const [orders, tickets] = await Promise.all([
    OrderModel.find({ workspaceId, customerId: customer._id })
      .sort({ createdAt: -1 })
      .limit(50),
    SupportTicketModel.find({ workspaceId, customerId: customer._id })
      .sort({ createdAt: -1 })
      .limit(50),
  ]);

  const base = serializeCustomer(customer, {
    orderCount: orders.length,
    lastOrderDate: orders[0]?.createdAt,
  });

  return {
    ...base,
    orders: orders.map((order) => ({
      id: String(order._id),
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      total: order.total,
      currency: order.currency,
      createdAt: order.createdAt.toISOString(),
    })),
    tickets: tickets.map((ticket) => ({
      id: String(ticket._id),
      ticketNumber: ticket.ticketNumber,
      subject: ticket.subject,
      status: ticket.status,
      priority: ticket.priority,
      createdAt: ticket.createdAt.toISOString(),
    })),
  };
}

/**
 * Returns customers matching search filters for CSV/JSON export.
 */
export async function exportCustomers(
  workspaceId: string,
  q?: string
): Promise<SerializedCustomer[]> {
  await connectDatabase();
  const filter = buildCustomerSearchFilter(workspaceId, q);
  const docs = await CustomerModel.find(filter).sort({ createdAt: -1 }).limit(5000);
  const statsMap = await getOrderStatsByCustomerIds(
    workspaceId,
    docs.map((d) => d._id)
  );
  return docs.map((doc) => serializeCustomer(doc, statsMap.get(String(doc._id))));
}
