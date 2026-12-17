import mammoth from "mammoth";
import { extractSectionsFromHtml } from "@/lib/ingestion/extractors/plain-extractor";
import type { ExtractionResult, FileExtractor } from "@/lib/ingestion/types";

/**
 * Extracts structured heading-grouped sections from DOCX files using mammoth + cheerio.
 */
export const docxExtractor: FileExtractor = {
  async extract(buffer: Buffer): Promise<ExtractionResult> {
    const { value: html } = await mammoth.convertToHtml({ buffer });
    if (!html.trim()) {
      return { sections: [] };
    }

    return extractSectionsFromHtml(html);
  },
};
