import { Schema, model, models, type Document, type Model, type Types } from "mongoose";

export type ApiKeyStatus = "ACTIVE" | "REVOKED";

export interface IApiKey {
  workspaceId: Types.ObjectId;
  name: string;
  keyHash: string;
  keyPrefix: string;
  allowedDomains: string[];
  status: ApiKeyStatus;
  lastUsedAt?: Date;
  revokedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ApiKeyDocument extends IApiKey, Document {}

const apiKeySchema = new Schema<ApiKeyDocument>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    name: { type: String, required: true, trim: true },
    keyHash: { type: String, required: true },
    keyPrefix: { type: String, required: true, trim: true },
    allowedDomains: { type: [String], default: [] },
    status: { type: String, enum: ["ACTIVE", "REVOKED"], default: "ACTIVE", required: true },
    lastUsedAt: { type: Date },
    revokedAt: { type: Date },
  },
  { timestamps: true, collection: "api_keys" }
);

apiKeySchema.index({ keyHash: 1 }, { unique: true });
apiKeySchema.index({ workspaceId: 1, status: 1 });

export const ApiKeyModel: Model<ApiKeyDocument> =
  models.ApiKey || model<ApiKeyDocument>("ApiKey", apiKeySchema);
