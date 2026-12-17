import * as cheerio from "cheerio";
import type { ExtractedSection, ExtractionResult, FileExtractor } from "@/lib/ingestion/types";

const BOILERPLATE_SELECTORS = [
  "script",
  "style",
  "noscript",
  "svg",
  "iframe",
  "nav",
  "header",
  "footer",
  "aside",
  "[role='banner']",
  "[role='navigation']",
  "[role='contentinfo']",
  ".cookie-banner",
  "#cookie-banner",
  ".cookie-consent",
  ".advertisement",
  ".ads",
  ".social-share",
].join(", ");

const HEADING_TAGS = new Set(["h1", "h2", "h3", "h4", "h5", "h6"]);

/**
 * Extracts heading-grouped sections from an HTML string, stripping boilerplate elements.
 */
export function extractSectionsFromHtml(html: string): ExtractionResult {
  const $ = cheerio.load(html);
  const title = $("title").first().text().trim() || undefined;

  $(BOILERPLATE_SELECTORS).remove();

  const root = $("main").first().length
    ? $("main").first()
    : $("article").first().length
      ? $("article").first()
      : $("body").first();

  const sections: ExtractedSection[] = [];
  let currentTitle: string | undefined;
  let bufferLines: string[] = [];

  const flushSection = () => {
    const text = bufferLines.join("\n\n").trim();
    if (text.length > 0) {
      sections.push({
        text,
        ...(currentTitle ? { sectionTitle: currentTitle } : {}),
      });
    }
    bufferLines = [];
  };

  const blocks = root.find("h1, h2, h3, h4, h5, h6, p, li, pre, blockquote, table");

  if (blocks.length === 0) {
    const fallbackText = root.text().trim();
    if (fallbackText) {
      sections.push({ text: fallbackText, ...(title ? { sectionTitle: title } : {}) });
    }
    return { sections, title };
  }

  blocks.each((_, element) => {
    const tagName = element.tagName?.toLowerCase() ?? "";
    const el = $(element);

    // Skip nested blocks inside already-processed table/blockquote/li to avoid duplication
    if (tagName !== "table" && el.parents("table").length > 0) {
      return;
    }

    if (HEADING_TAGS.has(tagName)) {
      flushSection();
      const headingText = el.text().replace(/\s+/g, " ").trim();
      if (headingText) {
        currentTitle = headingText;
      }
      return;
    }

    if (tagName === "table") {
      const rows: string[] = [];
      el.find("tr").each((__, tr) => {
        const cells = $(tr)
          .find("th, td")
          .map((___, cell) => $(cell).text().replace(/\s+/g, " ").trim())
          .get()
          .filter(Boolean);
        if (cells.length > 0) {
          rows.push(cells.join(" | "));
        }
      });
      if (rows.length > 0) {
        bufferLines.push(rows.join("\n"));
      }
      return;
    }

    const text = el.text().replace(/\s+/g, " ").trim();
    if (text) {
      bufferLines.push(tagName === "li" ? `- ${text}` : text);
    }
  });

  flushSection();

  return { sections, title };
}

/**
 * Splits plain text or Markdown into sections by Markdown headings (# .. ######).
 */
export function extractSectionsFromMarkdownOrText(rawText: string): ExtractionResult {
  const lines = rawText.replace(/\r\n?/g, "\n").split("\n");
  const sections: ExtractedSection[] = [];
  let currentTitle: string | undefined;
  let bufferLines: string[] = [];

  const flushSection = () => {
    const text = bufferLines.join("\n").trim();
    if (text.length > 0) {
      sections.push({
        text,
        ...(currentTitle ? { sectionTitle: currentTitle } : {}),
      });
    }
    bufferLines = [];
  };

  for (const line of lines) {
    const headingMatch = line.match(/^#{1,6}\s+(.+)$/);
    if (headingMatch) {
      flushSection();
      currentTitle = headingMatch[1].trim();
    } else {
      bufferLines.push(line);
    }
  }

  flushSection();
  return { sections };
}

export const plainTextExtractor: FileExtractor = {
  async extract(buffer: Buffer): Promise<ExtractionResult> {
    return extractSectionsFromMarkdownOrText(buffer.toString("utf8"));
  },
};

export const htmlExtractor: FileExtractor = {
  async extract(buffer: Buffer): Promise<ExtractionResult> {
    return extractSectionsFromHtml(buffer.toString("utf8"));
  },
};
