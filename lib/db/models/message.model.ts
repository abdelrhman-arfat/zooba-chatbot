import { Schema, model, models, type Document, type Model, type Types } from "mongoose";

export type MessageRole = "user" | "assistant" | "system" | "tool";

export interface IMessageSource {
  sourceId?: string;
  sourceName: string;
  pageNumber?: number;
  originalUrl?: string;
}

export interface IMessage {
  sessionId: Types.ObjectId;
  role: MessageRole;
  content: string;
  toolCalls: Record<string, unknown>[];
  sources: IMessageSource[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MessageDocument extends IMessage, Document {}

const messageSourceSchema = new Schema<IMessageSource>(
  {
    sourceId: { type: String },
    sourceName: { type: String, required: true },
    pageNumber: { type: Number },
    originalUrl: { type: String },
  },
  { _id: false }
);

const messageSchema = new Schema<MessageDocument>(
  {
    sessionId: { type: Schema.Types.ObjectId, ref: "ChatSession", required: true },
    role: { type: String, enum: ["user", "assistant", "system", "tool"], required: true },
    content: { type: String, required: true },
    toolCalls: { type: [Object], default: [] },
    sources: { type: [messageSourceSchema], default: [] },
  },
  { timestamps: true, collection: "messages" }
);

messageSchema.index({ sessionId: 1, createdAt: 1 });

export const MessageModel: Model<MessageDocument> =
  models.Message || model<MessageDocument>("Message", messageSchema);
