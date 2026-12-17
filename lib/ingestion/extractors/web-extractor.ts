import { existsSync } from "node:fs";
import * as cheerio from "cheerio";
import { extractSectionsFromHtml } from "@/lib/ingestion/extractors/plain-extractor";
import type { ExtractionResult } from "@/lib/ingestion/types";
import { safeFetchExternalHtml } from "@/lib/security/ssrf-guard";

const LOGIN_GATE_PATTERNS = [
  /sign in to continue/i,
  /log in to continue/i,
  /please log in/i,
  /authentication required/i,
  /enable javascript to run this app/i,
  /you need to enable javascript/i,
];

function resolveFetchUrlForRuntime(rawUrl: string): string {
  if (!existsSync("/.dockerenv")) {
    return rawUrl;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost") {
      parsed.hostname = "host.docker.internal";
      return parsed.toString();
    }
  } catch {
    // Fall back to original URL; safeFetchExternalHtml will validate it
  }
  return rawUrl;
}

/**
 * Fetches and extracts main content from a single public HTTP/HTTPS web page.
 */
export async function extractFromUrl(url: string): Promise<ExtractionResult> {
  const fetchUrl = resolveFetchUrlForRuntime(url);
  const { finalUrl, contentType, html } = await safeFetchExternalHtml(fetchUrl, {
    enforcePrivateIpBlock: false,
  });

  if (contentType.includes("text/plain")) {
    const text = html.trim();
    return {
      sections: text ? [{ text }] : [],
      finalUrl,
    };
  }

  const $ = cheerio.load(html);
  const bodyText = $("body").text().replace(/\s+/g, " ").trim();

  if (bodyText.length < 180 && LOGIN_GATE_PATTERNS.some((pattern) => pattern.test(html))) {
    throw new Error("Page appears to be login-gated or requires JavaScript rendering.");
  }

  const extracted = extractSectionsFromHtml(html);
  return {
    ...extracted,
    finalUrl,
  };
}
