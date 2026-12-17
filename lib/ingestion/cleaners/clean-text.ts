import type { ExtractedSection } from "@/lib/ingestion/types";

const BOILERPLATE_LINE_PATTERNS: RegExp[] = [
  /^page\s+\d+(\s+of\s+\d+)?$/i,
  /^skip\s+to\s+(main\s+)?content$/i,
  /^(accept|reject|manage)\s+(all\s+)?cookies?$/i,
  /^cookie\s+(policy|settings|preferences)$/i,
  /^privacy\s+policy\s*\|\s*terms\s+of\s+service$/i,
  /^all\s+rights\s+reserved\.?$/i,
  /^share\s+(this\s+)?(on|via)\s+(facebook|twitter|x|linkedin|whatsapp)$/i,
];

/**
 * Pure text cleaning function that normalizes Unicode and removes boilerplate
 * while preserving headings, lists, tables, numbers, dates, prices, and Arabic/Unicode text.
 */
export function cleanText(input: string): string {
  if (!input) {
    return "";
  }

  const normalized = input
    .normalize("NFKC")
    .replace(/\r\n?/g, "\n")
    // Strip zero-width & control chars except newline and tab
    .replace(/[\u200B-\u200D\uFEFF\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");

  const cleanedLines: string[] = [];

  for (const rawLine of normalized.split("\n")) {
    const line = rawLine.replace(/[ \t]+/g, " ").trim();
    if (!line) {
      cleanedLines.push("");
      continue;
    }

    if (BOILERPLATE_LINE_PATTERNS.some((pattern) => pattern.test(line))) {
      continue;
    }

    cleanedLines.push(line);
  }

  return cleanedLines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Cleans an array of extracted sections and drops any that become empty.
 */
export function cleanSections(sections: ExtractedSection[]): ExtractedSection[] {
  return sections
    .map((section) => ({
      ...section,
      text: cleanText(section.text),
      ...(section.sectionTitle ? { sectionTitle: cleanText(section.sectionTitle) } : {}),
    }))
    .filter((section) => section.text.length > 0);
}
