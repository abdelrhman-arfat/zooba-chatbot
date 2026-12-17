import mongoose from "mongoose";
import { connectDatabase } from "@/lib/db/client";
import { CategoryModel } from "@/lib/db/models/category.model";
import {
  ProductModel,
  type IProductVariant,
  type ProductDocument,
  type ProductStatus,
} from "@/lib/db/models/product.model";
import { clampPagination } from "@/lib/db/pagination";
import {
  enqueueProductDeleteVector,
  enqueueProductEmbed,
} from "@/lib/queue/jobs/product.jobs";
import { generateUniqueSlug } from "@/lib/services/slug";
import { searchProductIds } from "@/lib/vector/product-vectors";
import type {
  ProductInput,
  ProductPatchInput,
} from "@/types/domain/product.schema";

export interface SerializedProduct {
  id: string;
  workspaceId: string;
  name: string;
  slug: string;
  shortDescription?: string;
  description?: string;
  price: number;
  currency: string;
  sku?: string;
  categoryId?: string;
  categoryName?: string;
  status: ProductStatus;
  variants: IProductVariant[];
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

function serializeVariants(variants: IProductVariant[]): IProductVariant[] {
  return variants.map((v) => ({
    name: v.name,
    ...(v.sku ? { sku: v.sku } : {}),
    ...(v.price !== undefined ? { price: v.price } : {}),
    ...(v.attributes
      ? {
          attributes:
            v.attributes instanceof Map
              ? Object.fromEntries(v.attributes.entries())
              : { ...v.attributes },
        }
      : {}),
  }));
}

export function serializeProduct(
  doc: ProductDocument,
  categoryName?: string
): SerializedProduct {
  return {
    id: String(doc._id),
    workspaceId: String(doc.workspaceId),
    name: doc.name,
    slug: doc.slug,
    ...(doc.shortDescription ? { shortDescription: doc.shortDescription } : {}),
    ...(doc.description ? { description: doc.description } : {}),
    price: doc.price,
    currency: doc.currency,
    ...(doc.sku ? { sku: doc.sku } : {}),
    ...(doc.categoryId ? { categoryId: String(doc.categoryId) } : {}),
    ...(categoryName ? { categoryName } : {}),
    status: doc.status,
    variants: serializeVariants(doc.variants ?? []),
    ...(doc.imageUrl ? { imageUrl: doc.imageUrl } : {}),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

async function loadCategoryNameMap(
  workspaceId: string
): Promise<Map<string, string>> {
  const categories = await CategoryModel.find({ workspaceId }).select("name");
  return new Map(categories.map((cat) => [String(cat._id), cat.name]));
}

function didProductSearchFieldsChange(
  existing: ProductDocument,
  patch: ProductPatchInput
): boolean {
  if (patch.name !== undefined && patch.name !== existing.name) return true;
  if (
    patch.shortDescription !== undefined &&
    patch.shortDescription !== (existing.shortDescription ?? "")
  ) {
    return true;
  }
  if (
    patch.description !== undefined &&
    patch.description !== (existing.description ?? "")
  ) {
    return true;
  }
  if (
    patch.categoryId !== undefined &&
    (patch.categoryId || undefined) !==
      (existing.categoryId ? String(existing.categoryId) : undefined)
  ) {
    return true;
  }
  if (patch.status !== undefined && patch.status !== existing.status) {
    return true;
  }
  if (patch.variants !== undefined) {
    return (
      JSON.stringify(patch.variants) !==
      JSON.stringify(serializeVariants(existing.variants ?? []))
    );
  }
  return false;
}

/**
 * Lists paginated products for a workspace with optional search, category, and status filters.
 */
export async function listProducts(input: {
  workspaceId: string;
  search?: string;
  categoryId?: string;
  status?: ProductStatus;
  page?: number;
  limit?: number;
}): Promise<{
  items: SerializedProduct[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  await connectDatabase();

  const { page, limit, skip } = clampPagination(input.page, input.limit);
  const filter: Record<string, unknown> = { workspaceId: input.workspaceId };

  if (input.status) {
    filter.status = input.status;
  }
  if (input.categoryId && mongoose.Types.ObjectId.isValid(input.categoryId)) {
    filter.categoryId = input.categoryId;
  }
  if (input.search?.trim()) {
    const escaped = input.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { name: { $regex: escaped, $options: "i" } },
      { sku: { $regex: escaped, $options: "i" } },
      { shortDescription: { $regex: escaped, $options: "i" } },
    ];
  }

  const [docs, total, categoryMap] = await Promise.all([
    ProductModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ProductModel.countDocuments(filter),
    loadCategoryNameMap(input.workspaceId),
  ]);

  return {
    items: docs.map((doc) =>
      serializeProduct(
        doc,
        doc.categoryId ? categoryMap.get(String(doc.categoryId)) : undefined
      )
    ),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

/**
 * Returns a single product by ID.
 */
export async function getProductById(
  workspaceId: string,
  productId: string
): Promise<SerializedProduct | null> {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return null;
  }

  await connectDatabase();
  const doc = await ProductModel.findOne({ _id: productId, workspaceId });
  if (!doc) {
    return null;
  }

  const category = doc.categoryId
    ? await CategoryModel.findById(doc.categoryId).select("name")
    : null;

  return serializeProduct(doc, category?.name);
}

/**
 * Returns an active product by MongoDB ID or slug within a workspace.
 */
export async function getProductByIdOrSlug(
  workspaceId: string,
  productIdOrSlug: string
): Promise<SerializedProduct | null> {
  const key = productIdOrSlug.trim();
  if (!key) {
    return null;
  }

  await connectDatabase();
  const doc = mongoose.Types.ObjectId.isValid(key)
    ? await ProductModel.findOne({ _id: key, workspaceId, status: "ACTIVE" })
    : await ProductModel.findOne({ slug: key, workspaceId, status: "ACTIVE" });
  if (!doc) {
    return null;
  }

  const category = doc.categoryId
    ? await CategoryModel.findById(doc.categoryId).select("name")
    : null;
  return serializeProduct(doc, category?.name);
}

/**
 * Creates a product in MongoDB and enqueues `product.embed`.
 */
export async function createProduct(
  workspaceId: string,
  input: ProductInput
): Promise<SerializedProduct> {
  await connectDatabase();
  const slug = await generateUniqueSlug(ProductModel, workspaceId, input.name);

  const doc = await ProductModel.create({
    workspaceId,
    name: input.name,
    slug,
    shortDescription: input.shortDescription || undefined,
    description: input.description || undefined,
    price: input.price,
    currency: input.currency,
    sku: input.sku || undefined,
    categoryId:
      input.categoryId && mongoose.Types.ObjectId.isValid(input.categoryId)
        ? input.categoryId
        : undefined,
    status: input.status,
    variants: input.variants,
    imageUrl: input.imageUrl || undefined,
  });

  await enqueueProductEmbed({ workspaceId, productId: String(doc._id) });

  const category = doc.categoryId
    ? await CategoryModel.findById(doc.categoryId).select("name")
    : null;
  return serializeProduct(doc, category?.name);
}

/**
 * Updates a product and re-enqueues `product.embed` when searchable fields change.
 */
export async function updateProduct(
  workspaceId: string,
  productId: string,
  patch: ProductPatchInput
): Promise<SerializedProduct | null> {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return null;
  }

  await connectDatabase();
  const existing = await ProductModel.findOne({ _id: productId, workspaceId });
  if (!existing) {
    return null;
  }

  const shouldReembed = didProductSearchFieldsChange(existing, patch);

  if (patch.name !== undefined && patch.name !== existing.name) {
    existing.name = patch.name;
    existing.slug = await generateUniqueSlug(
      ProductModel,
      workspaceId,
      patch.name,
      productId
    );
  }
  if (patch.shortDescription !== undefined) {
    existing.shortDescription = patch.shortDescription || undefined;
  }
  if (patch.description !== undefined) {
    existing.description = patch.description || undefined;
  }
  if (patch.price !== undefined) existing.price = patch.price;
  if (patch.currency !== undefined) existing.currency = patch.currency;
  if (patch.sku !== undefined) existing.sku = patch.sku || undefined;
  if (patch.categoryId !== undefined) {
    existing.categoryId =
      patch.categoryId && mongoose.Types.ObjectId.isValid(patch.categoryId)
        ? new mongoose.Types.ObjectId(patch.categoryId)
        : undefined;
  }
  if (patch.status !== undefined) existing.status = patch.status;
  if (patch.variants !== undefined) existing.variants = patch.variants;
  if (patch.imageUrl !== undefined) {
    existing.imageUrl = patch.imageUrl || undefined;
  }

  await existing.save();

  if (shouldReembed) {
    await enqueueProductEmbed({ workspaceId, productId });
  }

  const category = existing.categoryId
    ? await CategoryModel.findById(existing.categoryId).select("name")
    : null;
  return serializeProduct(existing, category?.name);
}

/**
 * Deletes a product from MongoDB and enqueues `product.delete_vector`.
 */
export async function deleteProduct(
  workspaceId: string,
  productId: string
): Promise<boolean> {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return false;
  }

  await connectDatabase();
  const deleted = await ProductModel.findOneAndDelete({
    _id: productId,
    workspaceId,
  });

  if (!deleted) {
    return false;
  }

  await enqueueProductDeleteVector({ workspaceId, productId });
  return true;
}

/**
 * Semantic product search that hydrates live ACTIVE products from MongoDB in Qdrant relevance order.
 */
export async function searchProductsBySemantics(
  workspaceId: string,
  query: string,
  options: { categoryId?: string; limit?: number } = {}
): Promise<SerializedProduct[]> {
  const orderedIds = await searchProductIds(workspaceId, query, options);
  if (orderedIds.length === 0) {
    return [];
  }

  await connectDatabase();
  const [docs, categoryMap] = await Promise.all([
    ProductModel.find({
      _id: { $in: orderedIds },
      workspaceId,
      status: "ACTIVE",
    }),
    loadCategoryNameMap(workspaceId),
  ]);

  const docById = new Map(docs.map((doc) => [String(doc._id), doc]));
  return orderedIds
    .map((id) => docById.get(id))
    .filter((doc): doc is NonNullable<typeof doc> => Boolean(doc))
    .map((doc) =>
      serializeProduct(
        doc,
        doc.categoryId ? categoryMap.get(String(doc.categoryId)) : undefined
      )
    );
}
