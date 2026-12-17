import type { Job } from "bullmq";
import type { ServiceDeleteVectorJobPayload } from "@/lib/queue/jobs/service.jobs";
import { deleteServiceVector } from "@/lib/vector/service-vectors";

/**
 * Removes a deleted service's vector from Qdrant `service_vectors`.
 */
export async function processServiceDeleteVectorJob(
  job: Job<ServiceDeleteVectorJobPayload>
): Promise<{ deleted: true }> {
  const { workspaceId, serviceId } = job.data;
  await deleteServiceVector(workspaceId, serviceId);
  return { deleted: true };
}
