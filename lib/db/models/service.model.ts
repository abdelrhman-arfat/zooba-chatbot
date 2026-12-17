import { Schema, model, models, type Document, type Model, type Types } from "mongoose";

export type ServicePricingType = "FIXED" | "STARTING_FROM" | "CUSTOM_QUOTE";
export type ServiceStatus = "ACTIVE" | "INACTIVE";

export interface IService {
  workspaceId: Types.ObjectId;
  name: string;
  slug: string;
  description?: string;
  shortDescription?: string;
  pricingType: ServicePricingType;
  basePrice?: number;
  currency: string;
  durationEstimate?: string;
  categoryId?: Types.ObjectId;
  status: ServiceStatus;
  deliverables: string[];
  requirements: string[];
  imageUrl?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface ServiceDocument extends IService, Document {}

const serviceSchema = new Schema<ServiceDocument>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true },
    description: { type: String },
    shortDescription: { type: String },
    pricingType: {
      type: String,
      enum: ["FIXED", "STARTING_FROM", "CUSTOM_QUOTE"],
      default: "FIXED",
      required: true,
    },
    basePrice: { type: Number, min: 0 },
    currency: { type: String, default: "USD", required: true, trim: true },
    durationEstimate: { type: String, trim: true },
    categoryId: { type: Schema.Types.ObjectId, ref: "Category" },
    status: { type: String, enum: ["ACTIVE", "INACTIVE"], default: "ACTIVE", required: true },
    deliverables: { type: [String], default: [] },
    requirements: { type: [String], default: [] },
    imageUrl: { type: String, trim: true },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true, collection: "services" }
);

serviceSchema.index({ workspaceId: 1, status: 1 });
serviceSchema.index({ workspaceId: 1, slug: 1 }, { unique: true });

export const ServiceModel: Model<ServiceDocument> =
  models.Service || model<ServiceDocument>("Service", serviceSchema);
