import { QUEUE_NAMES, getQueue } from "@/lib/queue/queues";

export interface SourceProcessJobPayload {
  workspaceId: string;
  sourceId: string;
  processingJobId: string;
}

export interface SourceDeleteVectorsJobPayload {
  workspaceId: string;
  sourceId: string;
  filePath?: string;
}

/**
 * Enqueues an asynchronous source ingestion job on `source.process`.
 */
export async function enqueueSourceProcess(
  payload: SourceProcessJobPayload
): Promise<void> {
  const queue = getQueue<SourceProcessJobPayload>(QUEUE_NAMES.SOURCE_PROCESS);
  await queue.add("process", payload, {
    jobId: `source-process-${payload.sourceId}-${payload.processingJobId}`,
  });
}

/**
 * Enqueues cleanup of Qdrant vectors and stored file on `source.delete_vectors`.
 */
export async function enqueueSourceDeleteVectors(
  payload: SourceDeleteVectorsJobPayload
): Promise<void> {
  const queue = getQueue<SourceDeleteVectorsJobPayload>(
    QUEUE_NAMES.SOURCE_DELETE_VECTORS
  );
  await queue.add("delete-vectors", payload, {
    jobId: `source-delete-${payload.sourceId}-${Date.now()}`,
  });
}
