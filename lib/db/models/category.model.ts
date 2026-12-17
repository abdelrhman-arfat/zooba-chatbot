import { Schema, model, models, type Document, type Model, type Types } from "mongoose";

export interface ICategory {
  workspaceId: Types.ObjectId;
  name: string;
  slug: string;
  description?: string;
  parentId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface CategoryDocument extends ICategory, Document {}

const categorySchema = new Schema<CategoryDocument>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true },
    description: { type: String },
    parentId: { type: Schema.Types.ObjectId, ref: "Category" },
  },
  { timestamps: true, collection: "categories" }
);

categorySchema.index({ workspaceId: 1, slug: 1 }, { unique: true });

export const CategoryModel: Model<CategoryDocument> =
  models.Category || model<CategoryDocument>("Category", categorySchema);
