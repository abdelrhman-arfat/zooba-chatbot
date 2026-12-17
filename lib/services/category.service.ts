import mongoose from "mongoose";
import { connectDatabase } from "@/lib/db/client";
import {
  CategoryModel,
  type CategoryDocument,
} from "@/lib/db/models/category.model";
import { ProductModel } from "@/lib/db/models/product.model";
import { ServiceModel } from "@/lib/db/models/service.model";
import { generateUniqueSlug } from "@/lib/services/slug";
import type { CategoryInput } from "@/types/domain/product.schema";

export interface SerializedCategory {
  id: string;
  workspaceId: string;
  name: string;
  slug: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export function serializeCategory(doc: CategoryDocument): SerializedCategory {
  return {
    id: String(doc._id),
    workspaceId: String(doc.workspaceId),
    name: doc.name,
    slug: doc.slug,
    ...(doc.description ? { description: doc.description } : {}),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

/**
 * Lists all flat categories for a workspace sorted alphabetically.
 */
export async function listCategories(
  workspaceId: string
): Promise<SerializedCategory[]> {
  await connectDatabase();
  const docs = await CategoryModel.find({ workspaceId }).sort({ name: 1 });
  return docs.map(serializeCategory);
}

/**
 * Creates a new workspace category with a unique slug.
 */
export async function createCategory(
  workspaceId: string,
  input: CategoryInput
): Promise<SerializedCategory> {
  await connectDatabase();
  const slug = await generateUniqueSlug(CategoryModel, workspaceId, input.name);
  const doc = await CategoryModel.create({
    workspaceId,
    name: input.name,
    slug,
    ...(input.description ? { description: input.description } : {}),
  });
  return serializeCategory(doc);
}

/**
 * Updates an existing category's name/description and regenerates slug if name changed.
 */
export async function updateCategory(
  workspaceId: string,
  categoryId: string,
  input: Partial<CategoryInput>
): Promise<SerializedCategory | null> {
  if (!mongoose.Types.ObjectId.isValid(categoryId)) {
    return null;
  }

  await connectDatabase();
  const existing = await CategoryModel.findOne({ _id: categoryId, workspaceId });
  if (!existing) {
    return null;
  }

  if (input.name && input.name !== existing.name) {
    existing.name = input.name;
    existing.slug = await generateUniqueSlug(
      CategoryModel,
      workspaceId,
      input.name,
      categoryId
    );
  }

  if (input.description !== undefined) {
    existing.description = input.description || undefined;
  }

  await existing.save();
  return serializeCategory(existing);
}

/**
 * Deletes a category and unlinks its categoryId from any products or services.
 */
export async function deleteCategory(
  workspaceId: string,
  categoryId: string
): Promise<boolean> {
  if (!mongoose.Types.ObjectId.isValid(categoryId)) {
    return false;
  }

  await connectDatabase();
  const deleted = await CategoryModel.findOneAndDelete({
    _id: categoryId,
    workspaceId,
  });

  if (!deleted) {
    return false;
  }

  await Promise.all([
    ProductModel.updateMany(
      { workspaceId, categoryId },
      { $unset: { categoryId: 1 } }
    ),
    ServiceModel.updateMany(
      { workspaceId, categoryId },
      { $unset: { categoryId: 1 } }
    ),
  ]);

  return true;
}
