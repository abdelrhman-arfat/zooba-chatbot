import { Schema, model, models, type Document, type Model, type Types } from "mongoose";

export type ChatSessionStatus = "ACTIVE" | "DISABLED" | "ARCHIVED";

export interface IChatSession {
  workspaceId: Types.ObjectId;
  apiKeyId?: Types.ObjectId;
  customerId?: Types.ObjectId;
  status: ChatSessionStatus;
  rejectionCount: number;
  orderDraft?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatSessionDocument extends IChatSession, Document {}

const chatSessionSchema = new Schema<ChatSessionDocument>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    apiKeyId: { type: Schema.Types.ObjectId, ref: "ApiKey" },
    customerId: { type: Schema.Types.ObjectId, ref: "Customer" },
    status: { type: String, enum: ["ACTIVE", "DISABLED", "ARCHIVED"], default: "ACTIVE", required: true },
    rejectionCount: { type: Number, default: 0, min: 0 },
    orderDraft: { type: Schema.Types.Mixed },
  },
  { timestamps: true, collection: "chat_sessions" }
);

chatSessionSchema.index({ workspaceId: 1, createdAt: -1 });

export const ChatSessionModel: Model<ChatSessionDocument> =
  models.ChatSession || model<ChatSessionDocument>("ChatSession", chatSessionSchema);
