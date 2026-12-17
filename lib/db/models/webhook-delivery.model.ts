import { Schema, model, models, type Document, type Model, type Types } from "mongoose";

export type WebhookDeliveryStatus =
  | "PENDING"
  | "SENDING"
  | "DELIVERED"
  | "RETRYING"
  | "FAILED"
  | "DISABLED";

export interface IWebhookDelivery {
  workspaceId: Types.ObjectId;
  webhookId: Types.ObjectId;
  eventId: string;
  eventType: string;
  requestUrl: string;
  requestHeadersSummary?: Record<string, string>;
  requestPayload: Record<string, unknown>;
  responseStatus?: number;
  responseBodyPreview?: string;
  status: WebhookDeliveryStatus;
  attempt: number;
  startedAt?: Date;
  completedAt?: Date;
  nextRetryAt?: Date;
  error?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface WebhookDeliveryDocument extends IWebhookDelivery, Document {}

const webhookDeliverySchema = new Schema<WebhookDeliveryDocument>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    webhookId: { type: Schema.Types.ObjectId, ref: "Webhook", required: true },
    eventId: { type: String, required: true, trim: true },
    eventType: { type: String, required: true, trim: true },
    requestUrl: { type: String, required: true, trim: true },
    requestHeadersSummary: { type: Map, of: String },
    requestPayload: { type: Schema.Types.Mixed, required: true },
    responseStatus: { type: Number },
    responseBodyPreview: { type: String },
    status: {
      type: String,
      enum: ["PENDING", "SENDING", "DELIVERED", "RETRYING", "FAILED", "DISABLED"],
      default: "PENDING",
      required: true,
    },
    attempt: { type: Number, default: 1, min: 1 },
    startedAt: { type: Date },
    completedAt: { type: Date },
    nextRetryAt: { type: Date },
    error: { type: String },
  },
  { timestamps: true, collection: "webhook_deliveries" }
);

webhookDeliverySchema.index({ workspaceId: 1, webhookId: 1, createdAt: -1 });
webhookDeliverySchema.index({ webhookId: 1, status: 1, createdAt: -1 });
webhookDeliverySchema.index({ eventId: 1 });

export const WebhookDeliveryModel: Model<WebhookDeliveryDocument> =
  models.WebhookDelivery || model<WebhookDeliveryDocument>("WebhookDelivery", webhookDeliverySchema);
