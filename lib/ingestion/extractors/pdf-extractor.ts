import type { ExtractedSection, ExtractionResult, FileExtractor } from "@/lib/ingestion/types";

function ensurePdfGlobals(): void {
  if (typeof globalThis.DOMMatrix === "undefined") {
    // Minimal DOMMatrix shim required by pdfjs-dist when evaluated in Node.js server runtimes.
    (globalThis as unknown as { DOMMatrix: unknown }).DOMMatrix = class DOMMatrix {
      a = 1;
      b = 0;
      c = 0;
      d = 1;
      e = 0;
      f = 0;
    };
  }
}

/**
 * Extracts text per page from PDF buffers using pdf-parse v2.
 */
export const pdfExtractor: FileExtractor = {
  async extract(buffer: Buffer): Promise<ExtractionResult> {
    ensurePdfGlobals();
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      const sections: ExtractedSection[] = result.pages
        .map((page) => ({
          text: page.text.trim(),
          pageNumber: page.num,
        }))
        .filter((section) => section.text.length > 0);

      if (sections.length === 0 && result.text.trim().length > 0) {
        sections.push({ text: result.text.trim(), pageNumber: 1 });
      }

      return { sections };
    } finally {
      await parser.destroy();
    }
  },
};
