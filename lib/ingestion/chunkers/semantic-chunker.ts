import { DEFAULT_CHUNKING_CONFIG } from "@/lib/ingestion/constants";
import type { ChunkingOptions, ExtractedSection, TextChunk } from "@/lib/ingestion/types";

/**
 * Estimates token count for mixed Latin and Arabic/Unicode text.
 */
export function estimateTokens(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) {
    return 0;
  }

  const words = trimmed.split(/\s+/).filter(Boolean);
  const nonAsciiCount = (trimmed.match(/[^\x00-\x7F]/g) ?? []).length;
  // Blend word-based and character-based estimates so Arabic & English both scale accurately
  const wordEstimate = Math.ceil(words.length * 1.3);
  const charEstimate = Math.ceil(trimmed.length / 4 + nonAsciiCount * 0.25);

  return Math.max(1, Math.round((wordEstimate + charEstimate) / 2));
}

function splitLongSentenceByWords(sentence: string, maxTokens: number): string[] {
  const words = sentence.split(/\s+/).filter(Boolean);
  const parts: string[] = [];
  let current: string[] = [];

  for (const word of words) {
    const candidate = current.length > 0 ? `${current.join(" ")} ${word}` : word;
    if (current.length > 0 && estimateTokens(candidate) > maxTokens) {
      parts.push(current.join(" "));
      current = [word];
    } else {
      current.push(word);
    }
  }

  if (current.length > 0) {
    parts.push(current.join(" "));
  }

  return parts;
}

function splitIntoUnits(text: string, maxTokens: number): string[] {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const units: string[] = [];

  for (const paragraph of paragraphs) {
    if (estimateTokens(paragraph) <= maxTokens) {
      units.push(paragraph);
      continue;
    }

    const sentences = paragraph
      .split(/(?<=[.!?؟۔])\s+|\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const sentence of sentences) {
      if (estimateTokens(sentence) <= maxTokens) {
        units.push(sentence);
      } else {
        units.push(...splitLongSentenceByWords(sentence, maxTokens));
      }
    }
  }

  return units;
}

function takeOverlapUnits(units: string[], overlapTokens: number): string[] {
  if (overlapTokens <= 0 || units.length === 0) {
    return [];
  }

  const selected: string[] = [];
  let runningTokens = 0;

  for (let i = units.length - 1; i >= 0; i--) {
    const unit = units[i];
    const unitTokens = estimateTokens(unit);
    if (selected.length > 0 && runningTokens + unitTokens > overlapTokens) {
      break;
    }
    selected.unshift(unit);
    runningTokens += unitTokens;
    if (runningTokens >= overlapTokens) {
      break;
    }
  }

  return selected;
}

/**
 * Pure semantic chunker that splits by section headings, paragraphs, and sentences
 * while targeting 400-800 tokens with configurable overlap.
 */
export function semanticChunk(
  sections: ExtractedSection[],
  options: Partial<ChunkingOptions> = {}
): TextChunk[] {
  const config: ChunkingOptions = {
    ...DEFAULT_CHUNKING_CONFIG,
    ...options,
  };

  const chunks: TextChunk[] = [];
  let chunkIndex = 0;

  for (const section of sections) {
    const trimmedText = section.text.trim();
    if (!trimmedText) {
      continue;
    }

    const units = splitIntoUnits(trimmedText, config.maxTokens);
    if (units.length === 0) {
      continue;
    }

    let currentUnits: string[] = [];

    const flushCurrent = () => {
      const joined = currentUnits.join("\n\n").trim();
      if (!joined) {
        return;
      }
      chunks.push({
        text: joined,
        tokenCount: estimateTokens(joined),
        ...(section.pageNumber !== undefined ? { pageNumber: section.pageNumber } : {}),
        ...(section.sectionTitle ? { sectionTitle: section.sectionTitle } : {}),
        chunkIndex: chunkIndex++,
      });
    };

    for (const unit of units) {
      const candidateUnits = [...currentUnits, unit];
      const candidateText = candidateUnits.join("\n\n");
      const candidateTokens = estimateTokens(candidateText);

      if (
        currentUnits.length > 0 &&
        (candidateTokens > config.maxTokens ||
          (candidateTokens > config.targetTokens &&
            estimateTokens(currentUnits.join("\n\n")) >= config.minTokens))
      ) {
        flushCurrent();
        const overlap = takeOverlapUnits(currentUnits, config.overlapTokens);
        const withOverlap = [...overlap, unit];
        if (estimateTokens(withOverlap.join("\n\n")) <= config.maxTokens) {
          currentUnits = withOverlap;
        } else {
          currentUnits = [unit];
        }
      } else {
        currentUnits = candidateUnits;
      }
    }

    flushCurrent();
  }

  return chunks;
}
