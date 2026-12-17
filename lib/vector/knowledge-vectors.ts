import { createHash } from "node:crypto";
import type { ChunkMetadata } from "@/lib/ingestion/types";
import { embedText } from "@/lib/vector/embeddings";
import {
  QDRANT_COLLECTIONS,
  ensureQdrantCollection,
  getQdrantClient,
} from "@/lib/vector/qdrant";

const UPSERT_BATCH_SIZE = 100;

export interface KnowledgeVectorInput {
  text: string;
  vector: number[];
  metadata: ChunkMetadata;
}

/**
 * Generates a deterministic UUIDv4-formatted string from a sourceId and chunkIndex
 * so Qdrant point upserts are idempotent.
 */
function buildChunkPointId(sourceId: string, chunkIndex: number): string {
  const hex = createHash("sha256")
    .update(`${sourceId}:${chunkIndex}`)
    .digest("hex");

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `4${hex.slice(13, 16)}`,
    `8${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join("-");
}

/**
 * Ensures the knowledge_chunks collection and payload indexes exist, then upserts chunk vectors.
 */
export async function upsertKnowledgeChunks(
  chunks: KnowledgeVectorInput[]
): Promise<void> {
  if (chunks.length === 0) {
    return;
  }

  await ensureQdrantCollection(QDRANT_COLLECTIONS.KNOWLEDGE_CHUNKS);
  const client = getQdrantClient();

  await client.createPayloadIndex(QDRANT_COLLECTIONS.KNOWLEDGE_CHUNKS, {
    field_name: "sourceId",
    field_schema: "keyword",
    wait: true,
  });

  for (let i = 0; i < chunks.length; i += UPSERT_BATCH_SIZE) {
    const batch = chunks.slice(i, i + UPSERT_BATCH_SIZE);
    await client.upsert(QDRANT_COLLECTIONS.KNOWLEDGE_CHUNKS, {
      wait: true,
      points: batch.map((chunk) => ({
        id: buildChunkPointId(chunk.metadata.sourceId, chunk.metadata.chunkIndex),
        vector: chunk.vector,
        payload: {
          text: chunk.text,
          sourceId: chunk.metadata.sourceId,
          workspaceId: chunk.metadata.workspaceId,
          sourceType: chunk.metadata.sourceType,
          fileName: chunk.metadata.fileName,
          chunkIndex: chunk.metadata.chunkIndex,
          ...(chunk.metadata.pageNumber !== undefined
            ? { pageNumber: chunk.metadata.pageNumber }
            : {}),
          ...(chunk.metadata.sectionTitle
            ? { sectionTitle: chunk.metadata.sectionTitle }
            : {}),
          ...(chunk.metadata.originalUrl
            ? { originalUrl: chunk.metadata.originalUrl }
            : {}),
        },
      })),
    });
  }
}

/**
 * Deletes all Qdrant knowledge_chunks points belonging to a workspace source.
 */
export async function deleteKnowledgeBySource(
  workspaceId: string,
  sourceId: string
): Promise<void> {
  await ensureQdrantCollection(QDRANT_COLLECTIONS.KNOWLEDGE_CHUNKS);
  const client = getQdrantClient();

  await client.delete(QDRANT_COLLECTIONS.KNOWLEDGE_CHUNKS, {
    wait: true,
    filter: {
      must: [
        { key: "workspaceId", match: { value: workspaceId } },
        { key: "sourceId", match: { value: sourceId } },
      ],
    },
  });
}

export interface KnowledgeChunkHit {
  text: string;
  sourceId: string;
  sourceName: string;
  pageNumber?: number;
  originalUrl?: string;
  sectionTitle?: string;
  score: number;
}

/**
 * Searches Qdrant `knowledge_chunks` scoped to a single workspace and returns ranked hits with citations.
 */
export async function searchKnowledgeChunks(
  workspaceId: string,
  query: string,
  limit = 5
): Promise<KnowledgeChunkHit[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return [];
  }

  await ensureQdrantCollection(QDRANT_COLLECTIONS.KNOWLEDGE_CHUNKS);
  const client = getQdrantClient();
  const vector = await embedText(trimmed);

  const { points } = await client.query(QDRANT_COLLECTIONS.KNOWLEDGE_CHUNKS, {
    query: vector,
    limit: Math.min(Math.max(1, limit), 12),
    filter: {
      must: [{ key: "workspaceId", match: { value: workspaceId } }],
    },
    with_payload: true,
  });

  return points
    .filter((hit) => typeof hit.payload?.text === "string")
    .map((hit) => ({
      text: String(hit.payload?.text ?? ""),
      sourceId: String(hit.payload?.sourceId ?? ""),
      sourceName: String(hit.payload?.fileName ?? "Knowledge Source"),
      ...(typeof hit.payload?.pageNumber === "number"
        ? { pageNumber: hit.payload.pageNumber }
        : {}),
      ...(typeof hit.payload?.originalUrl === "string"
        ? { originalUrl: hit.payload.originalUrl }
        : {}),
      ...(typeof hit.payload?.sectionTitle === "string"
        ? { sectionTitle: hit.payload.sectionTitle }
        : {}),
      score: hit.score ?? 0,
    }));
}
