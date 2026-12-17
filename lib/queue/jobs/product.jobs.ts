import { QUEUE_NAMES, getQueue } from "@/lib/queue/queues";

export interface ProductEmbedJobPayload {
  workspaceId: string;
  productId: string;
}

export interface ProductDeleteVectorJobPayload {
  workspaceId: string;
  productId: string;
}

/**
 * Enqueues a `product.embed` job to sync a product's vector in Qdrant.
 */
export async function enqueueProductEmbed(
  payload: ProductEmbedJobPayload
): Promise<void> {
  const queue = getQueue<ProductEmbedJobPayload>(QUEUE_NAMES.PRODUCT_EMBED);
  await queue.add("embed", payload, {
    jobId: `product-embed-${payload.productId}-${Date.now()}`,
  });
}

/**
 * Enqueues a `product.delete_vector` job to remove a product's vector from Qdrant.
 */
export async function enqueueProductDeleteVector(
  payload: ProductDeleteVectorJobPayload
): Promise<void> {
  const queue = getQueue<ProductDeleteVectorJobPayload>(
    QUEUE_NAMES.PRODUCT_DELETE_VECTOR
  );
  await queue.add("delete-vector", payload, {
    jobId: `product-delete-${payload.productId}-${Date.now()}`,
  });
}
