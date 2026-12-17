import { Schema, model, models, type Document, type Model, type Types } from "mongoose";

export type ProductStatus = "ACTIVE" | "INACTIVE";

export interface IProductVariant {
  name: string;
  sku?: string;
  price?: number;
  attributes?: Record<string, string>;
}

export interface IProduct {
  workspaceId: Types.ObjectId;
  name: string;
  slug: string;
  description?: string;
  shortDescription?: string;
  price: number;
  currency: string;
  sku?: string;
  categoryId?: Types.ObjectId;
  status: ProductStatus;
  variants: IProductVariant[];
  imageUrl?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductDocument extends IProduct, Document {}

const productVariantSchema = new Schema<IProductVariant>(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, trim: true },
    price: { type: Number, min: 0 },
    attributes: { type: Map, of: String },
  },
  { _id: false }
);

const productSchema = new Schema<ProductDocument>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true },
    description: { type: String },
    shortDescription: { type: String },
    price: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "USD", required: true, trim: true },
    sku: { type: String, trim: true },
    categoryId: { type: Schema.Types.ObjectId, ref: "Category" },
    status: { type: String, enum: ["ACTIVE", "INACTIVE"], default: "ACTIVE", required: true },
    variants: { type: [productVariantSchema], default: [] },
    imageUrl: { type: String, trim: true },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true, collection: "products" }
);

productSchema.index({ workspaceId: 1, status: 1 });
productSchema.index({ workspaceId: 1, slug: 1 }, { unique: true });

export const ProductModel: Model<ProductDocument> =
  models.Product || model<ProductDocument>("Product", productSchema);
