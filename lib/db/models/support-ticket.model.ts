import { Schema, model, models, type Document, type Model, type Types } from "mongoose";

export type TicketPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";
export type TicketStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "WAITING_FOR_CUSTOMER"
  | "RESOLVED"
  | "CLOSED"
  | "CANCELLED";

export interface ITicketMessage {
  id: string;
  authorType: "customer" | "agent" | "operator";
  visibility: "public" | "internal";
  content: string;
  createdAt: Date;
}

export interface ISupportTicket {
  workspaceId: Types.ObjectId;
  ticketNumber: string;
  customerId?: Types.ObjectId;
  orderId?: Types.ObjectId;
  chatSessionId?: Types.ObjectId;
  subject: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  source: string;
  assignedTo?: string;
  messages: ITicketMessage[];
  closedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface SupportTicketDocument extends ISupportTicket, Document {}

const ticketMessageSchema = new Schema<ITicketMessage>(
  {
    id: { type: String, required: true },
    authorType: {
      type: String,
      enum: ["customer", "operator", "agent"],
      required: true,
    },
    visibility: {
      type: String,
      enum: ["public", "internal"],
      default: "public",
      required: true,
    },
    content: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const supportTicketSchema = new Schema<SupportTicketDocument>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    ticketNumber: { type: String, required: true, trim: true },
    customerId: { type: Schema.Types.ObjectId, ref: "Customer" },
    orderId: { type: Schema.Types.ObjectId, ref: "Order" },
    chatSessionId: { type: Schema.Types.ObjectId, ref: "ChatSession" },
    subject: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    priority: {
      type: String,
      enum: ["LOW", "NORMAL", "HIGH", "URGENT"],
      default: "NORMAL",
      required: true,
    },
    status: {
      type: String,
      enum: [
        "OPEN",
        "IN_PROGRESS",
        "WAITING_FOR_CUSTOMER",
        "RESOLVED",
        "CLOSED",
        "CANCELLED",
      ],
      default: "OPEN",
      required: true,
    },
    source: { type: String, default: "agent", required: true },
    assignedTo: { type: String, trim: true },
    messages: { type: [ticketMessageSchema], default: [] },
    closedAt: { type: Date },
  },
  { timestamps: true, collection: "support_tickets" }
);

supportTicketSchema.index({ workspaceId: 1, status: 1, createdAt: -1 });
supportTicketSchema.index({ workspaceId: 1, ticketNumber: 1 }, { unique: true });
supportTicketSchema.index({ workspaceId: 1, chatSessionId: 1, status: 1 });

export const SupportTicketModel: Model<SupportTicketDocument> =
  models.SupportTicket || model<SupportTicketDocument>("SupportTicket", supportTicketSchema);
