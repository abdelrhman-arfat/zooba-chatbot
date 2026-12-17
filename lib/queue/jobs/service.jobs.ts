import { QUEUE_NAMES, getQueue } from "@/lib/queue/queues";

export interface ServiceEmbedJobPayload {
  workspaceId: string;
  serviceId: string;
}

export interface ServiceDeleteVectorJobPayload {
  workspaceId: string;
  serviceId: string;
}

/**
 * Enqueues a `service.embed` job to sync a service's vector in Qdrant.
 */
export async function enqueueServiceEmbed(
  payload: ServiceEmbedJobPayload
): Promise<void> {
  const queue = getQueue<ServiceEmbedJobPayload>(QUEUE_NAMES.SERVICE_EMBED);
  await queue.add("embed", payload, {
    jobId: `service-embed-${payload.serviceId}-${Date.now()}`,
  });
}

/**
 * Enqueues a `service.delete_vector` job to remove a service's vector from Qdrant.
 */
export async function enqueueServiceDeleteVector(
  payload: ServiceDeleteVectorJobPayload
): Promise<void> {
  const queue = getQueue<ServiceDeleteVectorJobPayload>(
    QUEUE_NAMES.SERVICE_DELETE_VECTOR
  );
  await queue.add("delete-vector", payload, {
    jobId: `service-delete-${payload.serviceId}-${Date.now()}`,
  });
}
