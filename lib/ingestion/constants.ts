import type {
  ChunkingOptions,
  SupportedMimeType,
  SupportedSourceExtension,
} from "@/lib/ingestion/types";

export const MAX_UPLOAD_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_FILE_EXTENSIONS: SupportedSourceExtension[] = [
  ".pdf",
  ".docx",
  ".txt",
  ".md",
  ".html",
];

export const EXTENSION_TO_MIME: Record<SupportedSourceExtension, SupportedMimeType> = {
  ".pdf": "application/pdf",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".txt": "text/plain",
  ".md": "text/markdown",
  ".html": "text/html",
};

export const ALLOWED_MIME_TYPES = new Set<string>(Object.values(EXTENSION_TO_MIME));

export const DEFAULT_CHUNKING_CONFIG: ChunkingOptions = {
  targetTokens: 600,
  overlapTokens: 80,
  minTokens: 400,
  maxTokens: 800,
};
