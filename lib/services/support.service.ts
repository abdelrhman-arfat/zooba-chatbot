import { randomBytes, randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { connectDatabase } from "@/lib/db/client";
import { CustomerModel } from "@/lib/db/models/customer.model";
import { OrderModel } from "@/lib/db/models/order.model";
import {
  SupportTicketModel,
  type ITicketMessage,
  type SupportTicketDocument,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/db/models/support-ticket.model";
import { clampPagination } from "@/lib/db/pagination";
import { getQueue, QUEUE_NAMES } from "@/lib/queue/queues";
import { enqueueWebhookEvent } from "@/lib/services/webhook.service";
import type {
  TicketAuthorType,
  TicketVisibility,
} from "@/types/domain/support.schema";

export class TicketClosedError extends Error {
  constructor(ticketNumber: string) {
    super(`Support ticket ${ticketNumber} is closed`);
    this.name = "TicketClosedError";
  }
}

export interface CreateSupportTicketInput {
  workspaceId: string;
  subject: string;
  description: string;
  customerName?: string;
  contact?: string;
  orderId?: string;
  chatSessionId?: string;
  priority?: TicketPriority;
  source?: string;
}

export interface CreateSupportTicketResult {
  ticketId: string;
  ticketNumber: string;
  status: TicketStatus;
  deduplicated?: boolean;
  orderWarning?: string;
}

export interface SerializedTicketMessage {
  id: string;
  authorType: TicketAuthorType;
  visibility: TicketVisibility;
  content: string;
  createdAt: string;
}

export interface SerializedPublicTicketMessage {
  authorType: TicketAuthorType;
  content: string;
  createdAt: string;
}

export interface PublicTicketStatus {
  ticketNumber: string;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  updatedAt: string;
  publicMessages: SerializedPublicTicketMessage[];
}

export interface SerializedSupportTicketSummary {
  id: string;
  ticketNumber: string;
  subject: string;
  priority: TicketPriority;
  status: TicketStatus;
  source: string;
  assignedTo?: string;
  customerId?: string;
  orderId?: string;
  chatSessionId?: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
}

export interface SerializedSupportTicketDetails
  extends SerializedSupportTicketSummary {
  description: string;
  messages: SerializedTicketMessage[];
  customer?: {
    id: string;
    name: string;
    phone?: string;
    email?: string;
  };
  order?: {
    id: string;
    orderNumber: string;
    status: string;
    total: number;
    currency: string;
  };
}

export interface ListSupportTicketsInput {
  workspaceId: string;
  page?: number;
  limit?: number;
  status?: TicketStatus;
  priority?: TicketPriority;
  q?: string;
  from?: string;
  to?: string;
}

export interface ListSupportTicketsResult {
  items: SerializedSupportTicketSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface UpdateSupportTicketInput {
  status?: TicketStatus;
  priority?: TicketPriority;
  assignedTo?: string | null;
}

export interface AddTicketMessageServiceInput {
  content: string;
  visibility?: TicketVisibility;
  authorType?: TicketAuthorType;
}

export interface SupportNotificationJobPayload {
  workspaceId: string;
  ticketId: string;
  ticketNumber: string;
  subject: string;
  priority: TicketPriority;
  source: string;
}

/**
 * Normalizes legacy "MEDIUM" priority values to "NORMAL".
 */
export function normalizeTicketPriority(priority: string): TicketPriority {
  if (priority === "MEDIUM") {
    return "NORMAL";
  }
  if (
    priority === "LOW" ||
    priority === "NORMAL" ||
    priority === "HIGH" ||
    priority === "URGENT"
  ) {
    return priority;
  }
  return "NORMAL";
}

/**
 * Normalizes a ticket subject for duplicate-ticket comparison within a session.
 */
export function normalizeSubjectKey(subject: string): string {
  return subject.trim().toLowerCase().replace(/\s+/g, " ");
}

type RawTicketMessage = Partial<ITicketMessage> & {
  sender?: "customer" | "operator" | "agent";
  content: string;
  createdAt: Date | string;
};

function serializeMessage(msg: RawTicketMessage, index: number): SerializedTicketMessage {
  const authorType: TicketAuthorType =
    msg.authorType ?? msg.sender ?? "operator";
  const visibility: TicketVisibility =
    msg.visibility ?? (authorType === "operator" ? "internal" : "public");

  return {
    id: msg.id ?? `legacy-${index}`,
    authorType,
    visibility,
    content: msg.content,
    createdAt: new Date(msg.createdAt).toISOString(),
  };
}

/**
 * Filters raw ticket messages to strictly customer-visible public updates.
 * Internal operator notes are never included.
 */
export function filterPublicTicketMessages(
  messages: RawTicketMessage[]
): SerializedPublicTicketMessage[] {
  return messages
    .map((msg, idx) => serializeMessage(msg, idx))
    .filter((msg) => msg.visibility === "public")
    .map(({ authorType, content, createdAt }) => ({
      authorType,
      content,
      createdAt,
    }));
}

function generateTicketNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = randomBytes(2).toString("hex").toUpperCase();
  return `TKT-${datePart}-${suffix}`;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildTicketLookupQuery(workspaceId: string, idOrNumber: string) {
  const trimmed = idOrNumber.trim();
  if (mongoose.Types.ObjectId.isValid(trimmed)) {
    return { workspaceId, _id: trimmed };
  }
  return { workspaceId, ticketNumber: trimmed.toUpperCase() };
}

function serializeTicketSummary(
  ticket: SupportTicketDocument | Record<string, unknown>
): SerializedSupportTicketSummary {
  const doc = ticket as unknown as SupportTicketDocument;
  return {
    id: String(doc._id),
    ticketNumber: doc.ticketNumber,
    subject: doc.subject,
    priority: normalizeTicketPriority(String(doc.priority)),
    status: doc.status,
    source: doc.source,
    assignedTo: doc.assignedTo,
    customerId: doc.customerId ? String(doc.customerId) : undefined,
    orderId: doc.orderId ? String(doc.orderId) : undefined,
    chatSessionId: doc.chatSessionId ? String(doc.chatSessionId) : undefined,
    messageCount: Array.isArray(doc.messages) ? doc.messages.length : 0,
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
    closedAt: doc.closedAt ? new Date(doc.closedAt).toISOString() : undefined,
  };
}

async function resolveOptionalCustomerId(
  workspaceId: string,
  name?: string,
  contact?: string
): Promise<mongoose.Types.ObjectId | undefined> {
  const trimmedContact = contact?.trim();
  if (!trimmedContact) {
    return undefined;
  }

  const isEmail = trimmedContact.includes("@");
  const filter = isEmail
    ? { workspaceId, email: trimmedContact.toLowerCase() }
    : { workspaceId, phone: trimmedContact };

  const customer = await CustomerModel.findOneAndUpdate(
    filter,
    { $setOnInsert: { name: name?.trim() || "Customer" } },
    { upsert: true, new: true }
  );
  return customer._id;
}

async function validateWorkspaceOrderId(
  workspaceId: string,
  orderId?: string
): Promise<{ validOrderId?: string; warning?: string }> {
  const trimmed = orderId?.trim();
  if (!trimmed) {
    return {};
  }

  if (mongoose.Types.ObjectId.isValid(trimmed)) {
    const order = await OrderModel.findOne({ _id: trimmed, workspaceId })
      .select("_id")
      .lean();
    if (order) {
      return { validOrderId: String(order._id) };
    }
  } else {
    const byNumber = await OrderModel.findOne({
      workspaceId,
      orderNumber: trimmed.toUpperCase(),
    })
      .select("_id")
      .lean();
    if (byNumber) {
      return { validOrderId: String(byNumber._id) };
    }
  }

  return {
    warning: `Provided order reference "${trimmed}" was not found in this workspace and was not linked.`,
  };
}

async function enqueueSupportNotificationNonBlocking(
  payload: SupportNotificationJobPayload
): Promise<void> {
  try {
    const queue = getQueue<SupportNotificationJobPayload>(
      QUEUE_NAMES.SUPPORT_NOTIFICATION
    );
    await queue.add("support.notification", payload);
  } catch (error) {
    console.warn(
      `[support] Failed to enqueue support.notification for ${payload.ticketNumber}:`,
      error instanceof Error ? error.message : String(error)
    );
  }
}

/**
 * Creates a workspace-scoped support ticket with duplicate-ticket prevention,
 * workspace order validation, and non-blocking notification dispatch.
 */
export async function createSupportTicket(
  input: CreateSupportTicketInput
): Promise<CreateSupportTicketResult> {
  await connectDatabase();

  const normalizedSubject = normalizeSubjectKey(input.subject);
  if (input.chatSessionId && mongoose.Types.ObjectId.isValid(input.chatSessionId)) {
    const openTickets = await SupportTicketModel.find({
      workspaceId: input.workspaceId,
      chatSessionId: input.chatSessionId,
      status: "OPEN",
    })
      .select("_id ticketNumber subject status")
      .lean();

    const existing = openTickets.find(
      (t) => normalizeSubjectKey(t.subject) === normalizedSubject
    );
    if (existing) {
      return {
        ticketId: String(existing._id),
        ticketNumber: existing.ticketNumber,
        status: existing.status,
        deduplicated: true,
      };
    }
  }

  const [customerId, orderCheck] = await Promise.all([
    resolveOptionalCustomerId(input.workspaceId, input.customerName, input.contact),
    validateWorkspaceOrderId(input.workspaceId, input.orderId),
  ]);

  const descriptionWithContact = input.contact
    ? `${input.description.trim()}\n\nContact: ${input.customerName ?? "Customer"} (${input.contact})`
    : input.description.trim();

  const initialMessages: ITicketMessage[] = orderCheck.warning
    ? [
        {
          id: randomUUID(),
          authorType: "agent",
          visibility: "internal",
          content: orderCheck.warning,
          createdAt: new Date(),
        },
      ]
    : [];

  const ticket = await SupportTicketModel.create({
    workspaceId: input.workspaceId,
    ticketNumber: generateTicketNumber(),
    ...(customerId ? { customerId } : {}),
    ...(orderCheck.validOrderId ? { orderId: orderCheck.validOrderId } : {}),
    ...(input.chatSessionId && mongoose.Types.ObjectId.isValid(input.chatSessionId)
      ? { chatSessionId: input.chatSessionId }
      : {}),
    subject: input.subject.trim(),
    description: descriptionWithContact,
    priority: input.priority ?? "NORMAL",
    status: "OPEN",
    source: input.source ?? "agent",
    messages: initialMessages,
  });

  await Promise.allSettled([
    enqueueSupportNotificationNonBlocking({
      workspaceId: input.workspaceId,
      ticketId: String(ticket._id),
      ticketNumber: ticket.ticketNumber,
      subject: ticket.subject,
      priority: ticket.priority,
      source: ticket.source,
    }),
    enqueueWebhookEvent({
      eventType: "support.ticket.created",
      workspaceId: input.workspaceId,
      ticketId: String(ticket._id),
      ticketNumber: ticket.ticketNumber,
    }),
  ]);

  return {
    ticketId: String(ticket._id),
    ticketNumber: ticket.ticketNumber,
    status: ticket.status,
    ...(orderCheck.warning ? { orderWarning: orderCheck.warning } : {}),
  };
}

/**
 * Lists workspace support tickets with search, status/priority/date filters, and pagination.
 */
export async function listSupportTickets(
  filters: ListSupportTicketsInput
): Promise<ListSupportTicketsResult> {
  await connectDatabase();

  const { page, limit, skip } = clampPagination(filters.page, filters.limit);
  const query: Record<string, unknown> = { workspaceId: filters.workspaceId };

  if (filters.status) {
    query.status = filters.status;
  }
  if (filters.priority) {
    query.priority =
      filters.priority === "NORMAL"
        ? { $in: ["NORMAL", "MEDIUM"] }
        : filters.priority;
  }
  if (filters.q?.trim()) {
    const pattern = new RegExp(escapeRegex(filters.q.trim()), "i");
    query.$or = [
      { ticketNumber: pattern },
      { subject: pattern },
      { description: pattern },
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
        toDate.setHours(23, 59, 59, 999);
        createdAt.$lte = toDate;
      }
    }
    if (Object.keys(createdAt).length > 0) {
      query.createdAt = createdAt;
    }
  }

  const [docs, total] = await Promise.all([
    SupportTicketModel.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    SupportTicketModel.countDocuments(query),
  ]);

  return {
    items: docs.map(serializeTicketSummary),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

/**
 * Retrieves full support ticket details including all messages (public + internal)
 * and linked customer/order summaries.
 */
export async function getSupportTicketDetails(
  workspaceId: string,
  idOrNumber: string
): Promise<SerializedSupportTicketDetails | null> {
  await connectDatabase();

  const ticket = await SupportTicketModel.findOne(
    buildTicketLookupQuery(workspaceId, idOrNumber)
  ).lean();
  if (!ticket) {
    return null;
  }

  const [customerDoc, orderDoc] = await Promise.all([
    ticket.customerId
      ? CustomerModel.findOne({ _id: ticket.customerId, workspaceId })
          .select("_id name phone email")
          .lean()
      : Promise.resolve(null),
    ticket.orderId
      ? OrderModel.findOne({ _id: ticket.orderId, workspaceId })
          .select("_id orderNumber status total currency")
          .lean()
      : Promise.resolve(null),
  ]);

  const rawMessages = (ticket.messages ?? []) as RawTicketMessage[];

  return {
    ...serializeTicketSummary(ticket),
    description: ticket.description,
    messages: rawMessages.map(serializeMessage),
    ...(customerDoc
      ? {
          customer: {
            id: String(customerDoc._id),
            name: customerDoc.name,
            phone: customerDoc.phone,
            email: customerDoc.email,
          },
        }
      : {}),
    ...(orderDoc
      ? {
          order: {
            id: String(orderDoc._id),
            orderNumber: orderDoc.orderNumber,
            status: orderDoc.status,
            total: orderDoc.total,
            currency: orderDoc.currency,
          },
        }
      : {}),
  };
}

/**
 * Updates ticket status, priority, or assignee and emits status-change webhooks.
 */
export async function updateSupportTicket(
  workspaceId: string,
  idOrNumber: string,
  patch: UpdateSupportTicketInput
): Promise<SerializedSupportTicketSummary | null> {
  await connectDatabase();

  const ticket = await SupportTicketModel.findOne(
    buildTicketLookupQuery(workspaceId, idOrNumber)
  );
  if (!ticket) {
    return null;
  }

  const previousStatus = ticket.status;
  if (patch.status !== undefined) {
    ticket.status = patch.status;
    if (patch.status === "CLOSED" || patch.status === "CANCELLED") {
      ticket.closedAt = ticket.closedAt ?? new Date();
    } else {
      ticket.closedAt = undefined;
    }
  }
  if (patch.priority !== undefined) {
    ticket.priority = patch.priority;
  }
  if (patch.assignedTo !== undefined) {
    ticket.assignedTo = patch.assignedTo ?? undefined;
  }

  await ticket.save();

  if (patch.status !== undefined && patch.status !== previousStatus) {
    await enqueueWebhookEvent({
      eventType: "support.ticket.status_changed",
      workspaceId,
      ticketId: String(ticket._id),
      ticketNumber: ticket.ticketNumber,
    });
  }

  return serializeTicketSummary(ticket);
}

/**
 * Appends a public reply or internal operator note to a ticket.
 */
export async function addSupportTicketMessage(
  workspaceId: string,
  idOrNumber: string,
  input: AddTicketMessageServiceInput
): Promise<SerializedTicketMessage | null> {
  await connectDatabase();

  const ticket = await SupportTicketModel.findOne(
    buildTicketLookupQuery(workspaceId, idOrNumber)
  );
  if (!ticket) {
    return null;
  }

  const authorType = input.authorType ?? "operator";
  const visibility = input.visibility ?? "public";

  if (ticket.status === "CLOSED" && authorType === "customer") {
    throw new TicketClosedError(ticket.ticketNumber);
  }

  const message: ITicketMessage = {
    id: randomUUID(),
    authorType,
    visibility,
    content: input.content.trim(),
    createdAt: new Date(),
  };

  ticket.messages.push(message);
  await ticket.save();

  return serializeMessage(message, ticket.messages.length - 1);
}

/**
 * Closes a support ticket with an optional closing note and emits a status-change webhook.
 */
export async function closeSupportTicket(
  workspaceId: string,
  idOrNumber: string,
  resolutionNote?: string,
  visibility: TicketVisibility = "public"
): Promise<SerializedSupportTicketSummary | null> {
  await connectDatabase();

  const ticket = await SupportTicketModel.findOne(
    buildTicketLookupQuery(workspaceId, idOrNumber)
  );
  if (!ticket) {
    return null;
  }

  const previousStatus = ticket.status;
  ticket.status = "CLOSED";
  ticket.closedAt = ticket.closedAt ?? new Date();

  if (resolutionNote?.trim()) {
    ticket.messages.push({
      id: randomUUID(),
      authorType: "operator",
      visibility,
      content: resolutionNote.trim(),
      createdAt: new Date(),
    });
  }

  await ticket.save();

  if (previousStatus !== "CLOSED") {
    await enqueueWebhookEvent({
      eventType: "support.ticket.status_changed",
      workspaceId,
      ticketId: String(ticket._id),
      ticketNumber: ticket.ticketNumber,
    });
  }

  return serializeTicketSummary(ticket);
}

/**
 * Looks up a ticket's public status and customer-visible messages (excludes internal notes).
 * Supports lookup by ticketNumber or by customer contact (phone/email).
 */
export async function getPublicSupportTicketStatus(
  workspaceId: string,
  ticketNumber?: string,
  contact?: string
): Promise<{
  ticket: PublicTicketStatus | null;
  recentTickets?: PublicTicketStatus[];
}> {
  await connectDatabase();

  const key = ticketNumber?.trim().toUpperCase();
  if (key) {
    const ticket = await SupportTicketModel.findOne({
      workspaceId,
      ticketNumber: key,
    }).lean();

    if (!ticket) {
      return { ticket: null };
    }

    return {
      ticket: {
        ticketNumber: ticket.ticketNumber,
        subject: ticket.subject,
        status: ticket.status,
        priority: normalizeTicketPriority(String(ticket.priority)),
        updatedAt: new Date(ticket.updatedAt).toISOString(),
        publicMessages: filterPublicTicketMessages(
          (ticket.messages ?? []) as RawTicketMessage[]
        ),
      },
    };
  }

  const trimmedContact = contact?.trim();
  if (!trimmedContact) {
    return { ticket: null };
  }

  const isEmail = trimmedContact.includes("@");
  const customer = await CustomerModel.findOne(
    isEmail
      ? { workspaceId, email: trimmedContact.toLowerCase() }
      : { workspaceId, phone: trimmedContact }
  )
    .select("_id")
    .lean();

  if (!customer) {
    return { ticket: null, recentTickets: [] };
  }

  const tickets = await SupportTicketModel.find({
    workspaceId,
    customerId: customer._id,
  })
    .sort({ updatedAt: -1 })
    .limit(5)
    .lean();

  const recentTickets: PublicTicketStatus[] = tickets.map((t) => ({
    ticketNumber: t.ticketNumber,
    subject: t.subject,
    status: t.status,
    priority: normalizeTicketPriority(String(t.priority)),
    updatedAt: new Date(t.updatedAt).toISOString(),
    publicMessages: filterPublicTicketMessages(
      (t.messages ?? []) as RawTicketMessage[]
    ),
  }));

  return {
    ticket: recentTickets[0] ?? null,
    recentTickets,
  };
}
