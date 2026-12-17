import {
  ChatGoogleGenerativeAI,
  GoogleGenerativeAIEmbeddings,
} from "@langchain/google-genai";
import { getServerEnv } from "@/lib/config/env";

const CHAT_MODEL_ID = "gemini-2.5-flash";
const EMBEDDING_MODEL_ID = "gemini-embedding-001";

/**
 * Returns a fixed-Gemini LangChain chat model instance configured from server env.
 */
export function getChatModel(): ChatGoogleGenerativeAI {
  const { GEMINI_API_KEY } = getServerEnv();
  return new ChatGoogleGenerativeAI({
    apiKey: GEMINI_API_KEY,
    model: CHAT_MODEL_ID,
    temperature: 0.2,
    maxRetries: 1,
  });
}

/**
 * Returns a fixed-Gemini LangChain embedding model instance configured from server env.
 */
export function getEmbeddingModel(): GoogleGenerativeAIEmbeddings {
  const { GEMINI_API_KEY } = getServerEnv();
  return new GoogleGenerativeAIEmbeddings({
    apiKey: GEMINI_API_KEY,
    model: EMBEDDING_MODEL_ID,
  });
}
