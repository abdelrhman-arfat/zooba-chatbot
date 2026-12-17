import { QdrantClient } from "@qdrant/js-client-rest";
import { getServerEnv } from "@/lib/config/env";

export const QDRANT_COLLECTIONS = {
  KNOWLEDGE_CHUNKS: "knowledge_chunks",
  PRODUCT_VECTORS: "product_vectors",
  SERVICE_VECTORS: "service_vectors",
} as const;

export type QdrantCollectionName = (typeof QDRANT_COLLECTIONS)[keyof typeof QDRANT_COLLECTIONS];

const DEFAULT_VECTOR_SIZE = 768;

declare global {
  var __qdrantClient: QdrantClient | undefined;
}

/**
 * Returns a cached QdrantClient configured from validated server env.
 */
export function getQdrantClient(): QdrantClient {
  if (globalThis.__qdrantClient) {
    return globalThis.__qdrantClient;
  }

  const { QDRANT_URL, QDRANT_API_KEY } = getServerEnv();
  const client = new QdrantClient({
    url: QDRANT_URL,
    apiKey: QDRANT_API_KEY,
  });

  globalThis.__qdrantClient = client;
  return client;
}

/**
 * Ensures a single Qdrant collection exists with Cosine distance and workspaceId payload index.
 */
export async function ensureQdrantCollection(
  name: QdrantCollectionName,
  vectorSize = DEFAULT_VECTOR_SIZE
): Promise<void> {
  const client = getQdrantClient();
  const { collections } = await client.getCollections();
  const exists = collections.some((c) => c.name === name);

  if (!exists) {
    await client.createCollection(name, {
      vectors: { size: vectorSize, distance: "Cosine" },
    });
  }

  await client.createPayloadIndex(name, {
    field_name: "workspaceId",
    field_schema: "keyword",
    wait: true,
  });
}

/**
 * Bootstraps all required Qdrant collections for the application.
 */
export async function ensureAllQdrantCollections(
  vectorSize = DEFAULT_VECTOR_SIZE
): Promise<void> {
  await Promise.all([
    ensureQdrantCollection(QDRANT_COLLECTIONS.KNOWLEDGE_CHUNKS, vectorSize),
    ensureQdrantCollection(QDRANT_COLLECTIONS.PRODUCT_VECTORS, vectorSize),
    ensureQdrantCollection(QDRANT_COLLECTIONS.SERVICE_VECTORS, vectorSize),
  ]);
}

/**
 * Probes Qdrant connectivity with an explicit timeout.
 */
export async function pingQdrant(timeoutMs = 2000): Promise<void> {
  const client = getQdrantClient();
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Qdrant ping timed out after ${timeoutMs}ms`)), timeoutMs);
  });

  try {
    await Promise.race([client.getCollections(), timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
