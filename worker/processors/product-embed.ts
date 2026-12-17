import type { Job } from "bullmq";
import { CategoryModel } from "@/lib/db/models/category.model";
import { ProductModel } from "@/lib/db/models/product.model";
import type { ProductEmbedJobPayload } from "@/lib/queue/jobs/product.jobs";
import {
  buildProductSearchText,
  upsertProductVector,
} from "@/lib/vector/product-vectors";

/**
 * Loads a product + optional category from MongoDB, builds search text,
 * embeds it, and upserts the vector into Qdrant `product_vectors`.
 */
export async function processProductEmbedJob(
  job: Job<ProductEmbedJobPayload>
): Promise<{ embedded: boolean }> {
  const { workspaceId, productId } = job.data;

  const product = await ProductModel.findOne({ _id: productId, workspaceId });
  if (!product) {
    return { embedded: false };
  }

  const category = product.categoryId
    ? await CategoryModel.findById(product.categoryId).select("name")
    : null;

  const variants = (product.variants ?? []).map((v) => ({
    name: v.name,
    sku: v.sku,
    price: v.price,
    attributes:
      v.attributes instanceof Map
        ? Object.fromEntries(v.attributes.entries())
        : v.attributes,
  }));

  const searchText = buildProductSearchText({
    name: product.name,
    categoryName: category?.name,
    shortDescription: product.shortDescription,
    description: product.description,
    variants,
    price: product.price,
    currency: product.currency,
  });

  await upsertProductVector({
    workspaceId,
    productId,
    categoryId: product.categoryId ? String(product.categoryId) : undefined,
    status: product.status,
    searchText,
  });

  return { embedded: true };
}
