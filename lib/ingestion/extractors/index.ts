import { docxExtractor } from "@/lib/ingestion/extractors/docx-extractor";
import { pdfExtractor } from "@/lib/ingestion/extractors/pdf-extractor";
import {
  htmlExtractor,
  plainTextExtractor,
} from "@/lib/ingestion/extractors/plain-extractor";
import { extractFromUrl } from "@/lib/ingestion/extractors/web-extractor";
import type { ExtractionResult, FileExtractor } from "@/lib/ingestion/types";

const EXTRACTOR_REGISTRY: Record<string, FileExtractor> = {
  "application/pdf": pdfExtractor,
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": docxExtractor,
  "text/plain": plainTextExtractor,
  "text/markdown": plainTextExtractor,
  "text/html": htmlExtractor,
};

/**
 * Extracts structured sections from an uploaded file buffer using its MIME type.
 */
export async function extractFileSource(
  buffer: Buffer,
  mimeType: string
): Promise<ExtractionResult> {
  const normalizedMime = mimeType.split(";")[0].trim().toLowerCase();
  const extractor = EXTRACTOR_REGISTRY[normalizedMime];
  if (!extractor) {
    throw new Error(`Unsupported file MIME type: ${mimeType}`);
  }
  return extractor.extract(buffer);
}

/**
 * Extracts structured sections from a single external HTTP/HTTPS URL.
 */
export async function extractUrlSource(url: string): Promise<ExtractionResult> {
  return extractFromUrl(url);
}
