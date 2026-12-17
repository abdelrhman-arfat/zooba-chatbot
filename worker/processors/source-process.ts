import type { Job } from "bullmq";
import { ProcessingJobModel } from "@/lib/db/models/processing-job.model";
import { SourceModel } from "@/lib/db/models/source.model";
import { semanticChunk } from "@/lib/ingestion/chunkers/semantic-chunker";
import { cleanSections } from "@/lib/ingestion/cleaners/clean-text";
import {
  extractFileSource,
  extractUrlSource,
} from "@/lib/ingestion/extractors";
import type { SourceProcessJobPayload } from "@/lib/queue/jobs/source.jobs";
import { getFileStorage } from "@/lib/storage/local-storage";
import { embedTexts } from "@/lib/vector/embeddings";
import {
  deleteKnowledgeBySource,
  upsertKnowledgeChunks,
} from "@/lib/vector/knowledge-vectors";

const CHUNK_EMBED_BATCH_SIZE = 5;

/**
 * Processes a single source ingestion job:
 * extract -> clean -> semantic chunk -> incremental (embed + upsert Qdrant + progress) -> mark READY.
 */
export async function processSourceJob(
  job: Job<SourceProcessJobPayload>
): Promise<{ chunkCount: number }> {
  const { workspaceId, sourceId, processingJobId } = job.data;
  const attemptNumber = job.attemptsMade + 1;
  const maxAttempts = job.opts.attempts ?? 3;

  const source = await SourceModel.findOne({ _id: sourceId, workspaceId });
  if (!source || source.status === "DELETED") {
    return { chunkCount: 0 };
  }

  await Promise.all([
    SourceModel.updateOne(
      { _id: sourceId, workspaceId },
      {
        $set: {
          status: "PROCESSING",
          processingStage: "EXTRACTING",
          processingError: undefined,
          totalChunks: 0,
          processedChunks: 0,
          chunkCount: 0,
        },
      }
    ),
    ProcessingJobModel.updateOne(
      { _id: processingJobId, workspaceId },
      {
        $set: {
          status: "ACTIVE",
          stage: "EXTRACTING",
          totalChunks: 0,
          processedChunks: 0,
          attempts: attemptNumber,
          startedAt: new Date(),
          error: undefined,
        },
      }
    ),
  ]);

  try {
    let extraction;
    if (source.type === "file") {
      if (!source.filePath || !source.mimeType) {
        throw new Error("Source file path or MIME type is missing.");
      }
      const buffer = await getFileStorage().read(source.filePath);
      extraction = await extractFileSource(buffer, source.mimeType);
    } else {
      if (!source.url) {
        throw new Error("Source URL is missing.");
      }
      extraction = await extractUrlSource(source.url);
    }

    await Promise.all([
      SourceModel.updateOne(
        { _id: sourceId, workspaceId },
        { $set: { processingStage: "CHUNKING" } }
      ),
      ProcessingJobModel.updateOne(
        { _id: processingJobId, workspaceId },
        { $set: { stage: "CHUNKING" } }
      ),
    ]);

    const cleanedSections = cleanSections(extraction.sections);
    const chunks = semanticChunk(cleanedSections);

    if (chunks.length === 0) {
      throw new Error("No extractable text found in source.");
    }

    const totalChunks = chunks.length;

    // Ensure idempotency on retries by clearing any partial vectors for this source first
    await deleteKnowledgeBySource(workspaceId, sourceId);

    await Promise.all([
      SourceModel.updateOne(
        { _id: sourceId, workspaceId },
        {
          $set: {
            processingStage: "EMBEDDING",
            totalChunks,
            processedChunks: 0,
            chunkCount: 0,
          },
        }
      ),
      ProcessingJobModel.updateOne(
        { _id: processingJobId, workspaceId },
        {
          $set: {
            stage: "EMBEDDING",
            totalChunks,
            processedChunks: 0,
          },
        }
      ),
    ]);
    await job.updateProgress({ stage: "EMBEDDING", processedChunks: 0, totalChunks });

    for (let i = 0; i < totalChunks; i += CHUNK_EMBED_BATCH_SIZE) {
      const latestSource = await SourceModel.findOne(
        { _id: sourceId, workspaceId },
        { status: 1 }
      ).lean();
      if (!latestSource || latestSource.status === "DELETED") {
        return { chunkCount: i };
      }

      const batch = chunks.slice(i, i + CHUNK_EMBED_BATCH_SIZE);
      const vectors = await embedTexts(batch.map((chunk) => chunk.text));

      await upsertKnowledgeChunks(
        batch.map((chunk, index) => ({
          text: chunk.text,
          vector: vectors[index],
          metadata: {
            sourceId,
            workspaceId,
            sourceType: source.type,
            fileName: source.name,
            chunkIndex: chunk.chunkIndex,
            ...(chunk.pageNumber !== undefined ? { pageNumber: chunk.pageNumber } : {}),
            ...(chunk.sectionTitle ? { sectionTitle: chunk.sectionTitle } : {}),
            ...(source.url ? { originalUrl: source.url } : {}),
          },
        }))
      );

      const processedChunks = Math.min(i + batch.length, totalChunks);
      await Promise.all([
        SourceModel.updateOne(
          { _id: sourceId, workspaceId },
          {
            $set: {
              processedChunks,
              chunkCount: processedChunks,
            },
          }
        ),
        ProcessingJobModel.updateOne(
          { _id: processingJobId, workspaceId },
          {
            $set: {
              processedChunks,
            },
          }
        ),
      ]);
      await job.updateProgress({
        stage: "EMBEDDING",
        processedChunks,
        totalChunks,
      });
    }

    await Promise.all([
      SourceModel.updateOne(
        { _id: sourceId, workspaceId },
        {
          $set: {
            status: "READY",
            processingStage: "COMPLETED",
            chunkCount: totalChunks,
            totalChunks,
            processedChunks: totalChunks,
            processingError: undefined,
          },
        }
      ),
      ProcessingJobModel.updateOne(
        { _id: processingJobId, workspaceId },
        {
          $set: {
            status: "COMPLETED",
            stage: "COMPLETED",
            totalChunks,
            processedChunks: totalChunks,
            completedAt: new Date(),
            error: undefined,
          },
        }
      ),
    ]);

    return { chunkCount: totalChunks };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unexpected ingestion error";
    const isFinalAttempt = attemptNumber >= maxAttempts;

    await ProcessingJobModel.updateOne(
      { _id: processingJobId, workspaceId },
      {
        $set: {
          attempts: attemptNumber,
          error: message,
          ...(isFinalAttempt
            ? { status: "FAILED", stage: "FAILED", completedAt: new Date() }
            : {}),
        },
      }
    );

    if (isFinalAttempt) {
      await SourceModel.updateOne(
        { _id: sourceId, workspaceId },
        {
          $set: {
            status: "FAILED",
            processingStage: "FAILED",
            processingError: message,
          },
        }
      );
    }

    throw error;
  }
}
