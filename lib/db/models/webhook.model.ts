import { Schema, model, models, type Document, type Model, type Types } from "mongoose";

export type WebhookStatus = "ENABLED" | "DISABLED";

export interface IWebhook {
  workspaceId: Types.ObjectId;
  name: string;
  url: string;
  events: string[];
  secret: string;
  status: WebhookStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface WebhookDocument extends IWebhook, Document {}

const webhookSchema = new Schema<WebhookDocument>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    name: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    events: { type: [String], default: [] },
    secret: { type: String, required: true },
    status: { type: String, enum: ["ENABLED", "DISABLED"], default: "ENABLED", required: true },
  },
  { timestamps: true, collection: "webhooks" }
);

webhookSchema.index({ workspaceId: 1, status: 1 });

export const WebhookModel: Model<WebhookDocument> =
  models.Webhook || model<WebhookDocument>("Webhook", webhookSchema);
