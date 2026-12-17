export type SupportedSourceExtension = ".pdf" | ".docx" | ".txt" | ".md" | ".html";

export type SupportedMimeType =
  | "application/pdf"
  | "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  | "text/plain"
  | "text/markdown"
  | "text/html";

export interface ExtractedSection {
  text: string;
  pageNumber?: number;
  sectionTitle?: string;
}

export interface ExtractionResult {
  sections: ExtractedSection[];
  title?: string;
  finalUrl?: string;
}

export interface FileExtractor {
  extract(buffer: Buffer): Promise<ExtractionResult>;
}

export interface ChunkingOptions {
  targetTokens: number;
  overlapTokens: number;
  minTokens: number;
  maxTokens: number;
}

export interface ChunkMetadata {
  sourceId: string;
  workspaceId: string;
  sourceType: "file" | "url";
  fileName: string;
  pageNumber?: number;
  sectionTitle?: string;
  chunkIndex: number;
  originalUrl?: string;
}

export interface TextChunk {
  text: string;
  tokenCount: number;
  pageNumber?: number;
  sectionTitle?: string;
  chunkIndex: number;
}
