import type { Job } from "bullmq";
import type { ProductDeleteVectorJobPayload } from "@/lib/queue/jobs/product.jobs";
import { deleteProductVector } from "@/lib/vector/product-vectors";

/**
 * Removes a deleted product's vector from Qdrant `product_vectors`.
 */
export async function processProductDeleteVectorJob(
  job: Job<ProductDeleteVectorJobPayload>
): Promise<{ deleted: true }> {
  const { workspaceId, productId } = job.data;
  await deleteProductVector(workspaceId, productId);
  return { deleted: true };
}
