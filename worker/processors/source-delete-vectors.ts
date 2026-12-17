import type { Job } from "bullmq";
import type { SourceDeleteVectorsJobPayload } from "@/lib/queue/jobs/source.jobs";
import { getFileStorage } from "@/lib/storage/local-storage";
import { deleteKnowledgeBySource } from "@/lib/vector/knowledge-vectors";

/**
 * Deletes Qdrant knowledge_chunks points and any locally stored file for a deleted source.
 */
export async function processSourceDeleteVectorsJob(
  job: Job<SourceDeleteVectorsJobPayload>
): Promise<{ deleted: true }> {
  const { workspaceId, sourceId, filePath } = job.data;

  await deleteKnowledgeBySource(workspaceId, sourceId);

  if (filePath) {
    await getFileStorage().delete(filePath);
  }

  return { deleted: true };
}
