import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { embed, embedMany } from "ai";
import { getServerEnv } from "@/lib/config/env";

const EMBEDDING_MODEL_ID = "gemini-embedding-001";
const EMBEDDING_DIMENSIONS = 768;
const EMBEDDING_BATCH_SIZE = 50;

function getEmbeddingModel() {
  const { GEMINI_API_KEY } = getServerEnv();
  const google = createGoogleGenerativeAI({ apiKey: GEMINI_API_KEY });
  return google.embeddingModel(EMBEDDING_MODEL_ID);
}

/**
 * Generates a 768-dimensional Gemini embedding for a single text string.
 */
export async function embedText(text: string): Promise<number[]> {
  const { embedding } = await embed({
    model: getEmbeddingModel(),
    value: text,
    providerOptions: {
      google: {
        outputDimensionality: EMBEDDING_DIMENSIONS,
      },
    },
  });

  return embedding;
}

/**
 * Generates 768-dimensional Gemini embeddings for a list of texts in safe batches.
 */
export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) {
    return [];
  }

  const model = getEmbeddingModel();
  const allEmbeddings: number[][] = [];

  for (let i = 0; i < texts.length; i += EMBEDDING_BATCH_SIZE) {
    const batch = texts.slice(i, i + EMBEDDING_BATCH_SIZE);
    const { embeddings } = await embedMany({
      model,
      values: batch,
      providerOptions: {
        google: {
          outputDimensionality: EMBEDDING_DIMENSIONS,
        },
      },
    });
    allEmbeddings.push(...embeddings);
  }

  return allEmbeddings;
}
