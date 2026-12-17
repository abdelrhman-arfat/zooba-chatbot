import { z } from "zod";

export const TICKET_STATUSES = [
  "OPEN",
  "IN_PROGRESS",
  "WAITING_FOR_CUSTOMER",
  "RESOLVED",
  "CLOSED",
  "CANCELLED",
] as const;

export const ticketStatusSchema = z.enum(TICKET_STATUSES);
export type TicketStatusInput = z.infer<typeof ticketStatusSchema>;

export const TICKET_PRIORITIES = [
  "LOW",
  "NORMAL",
  "HIGH",
  "URGENT",
] as const;

export const ticketPrioritySchema = z.enum(TICKET_PRIORITIES);
export type TicketPriorityInput = z.infer<typeof ticketPrioritySchema>;

export const ticketAuthorTypeSchema = z.enum([
  "customer",
  "agent",
  "operator",
]);
export type TicketAuthorType = z.infer<typeof ticketAuthorTypeSchema>;

export const ticketVisibilitySchema = z.enum(["public", "internal"]);
export type TicketVisibility = z.infer<typeof ticketVisibilitySchema>;

export const createTicketSchema = z.object({
  subject: z.string().trim().min(3, "Subject must be at least 3 characters").max(200),
  description: z
    .string()
    .trim()
    .min(5, "Description must be at least 5 characters")
    .max(4000),
  customerName: z.string().trim().min(1).max(120).optional(),
  contact: z.string().trim().min(3).max(160).optional(),
  orderId: z.string().trim().min(1).optional(),
  chatSessionId: z.string().trim().min(1).optional(),
  priority: ticketPrioritySchema.optional(),
  source: z.string().trim().min(1).max(60).optional(),
});
export type CreateTicketInput = z.infer<typeof createTicketSchema>;

export const ticketListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  status: ticketStatusSchema.optional(),
  priority: ticketPrioritySchema.optional(),
  q: z.string().trim().optional(),
  from: z.string().trim().optional(),
  to: z.string().trim().optional(),
});
export type TicketListQuery = z.infer<typeof ticketListQuerySchema>;

export const updateTicketSchema = z
  .object({
    status: ticketStatusSchema.optional(),
    priority: ticketPrioritySchema.optional(),
    assignedTo: z.string().trim().max(120).nullable().optional(),
  })
  .refine(
    (val) =>
      val.status !== undefined ||
      val.priority !== undefined ||
      val.assignedTo !== undefined,
    { message: "At least one field (status, priority, or assignedTo) is required" }
  );
export type UpdateTicketInput = z.infer<typeof updateTicketSchema>;

export const addTicketMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Message content is required")
    .max(4000),
  visibility: ticketVisibilitySchema.default("public"),
  authorType: ticketAuthorTypeSchema.default("operator"),
});
export type AddTicketMessageInput = z.infer<typeof addTicketMessageSchema>;

export const closeTicketSchema = z.object({
  resolutionNote: z.string().trim().max(2000).optional(),
  visibility: ticketVisibilitySchema.default("public"),
});
export type CloseTicketInput = z.infer<typeof closeTicketSchema>;
