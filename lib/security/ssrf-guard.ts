import { lookup } from "node:dns/promises";
import net from "node:net";

const MAX_DEFAULT_REDIRECTS = 3;
const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export class SsrfValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SsrfValidationError";
  }
}

function ipv4ToInt(ip: string): number {
  const parts = ip.split(".").map((part) => Number.parseInt(part, 10));
  return (((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0);
}

function isPrivateOrReservedIpv4(ip: string): boolean {
  const addr = ipv4ToInt(ip);
  const ranges: Array<[number, number]> = [
    [0x00000000, 0x00ffffff], // 0.0.0.0/8
    [0x0a000000, 0x0affffff], // 10.0.0.0/8
    [0x64400000, 0x647fffff], // 100.64.0.0/10 (CGNAT)
    [0x7f000000, 0x7fffffff], // 127.0.0.0/8 (loopback)
    [0xa9fe0000, 0xa9feffff], // 169.254.0.0/16 (link-local / cloud metadata)
    [0xac100000, 0xac1fffff], // 172.16.0.0/12
    [0xc0000000, 0xc00000ff], // 192.0.0.0/24
    [0xc0a80000, 0xc0a8ffff], // 192.168.0.0/16
    [0xc6120000, 0xc613ffff], // 198.18.0.0/15
    [0xe0000000, 0xffffffff], // multicast & reserved
  ];

  return ranges.some(([start, end]) => addr >= start && addr <= end);
}

function isPrivateOrReservedIpv6(rawIp: string): boolean {
  const ip = rawIp.toLowerCase().split("%")[0];

  if (ip === "::" || ip === "::1") {
    return true;
  }

  // Handle IPv4-mapped IPv6 addresses such as ::ffff:127.0.0.1
  if (ip.startsWith("::ffff:")) {
    const mapped = ip.slice("::ffff:".length);
    if (net.isIPv4(mapped)) {
      return isPrivateOrReservedIpv4(mapped);
    }
  }

  const firstHextet = ip.split(":")[0];
  if (!firstHextet) {
    return false;
  }

  const value = Number.parseInt(firstHextet, 16);
  if (Number.isNaN(value)) {
    return true;
  }

  // fc00::/7 (Unique local addresses: fc00..fdff)
  if (value >= 0xfc00 && value <= 0xfdff) {
    return true;
  }

  // fe80::/10 (Link-local: fe80..febf)
  if (value >= 0xfe80 && value <= 0xfebf) {
    return true;
  }

  // ff00::/8 (Multicast)
  if (value >= 0xff00) {
    return true;
  }

  return false;
}

/**
 * Returns true when an IPv4 or IPv6 address belongs to a private, loopback, or link-local range.
 */
export function isPrivateOrReservedIp(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) {
    return isPrivateOrReservedIpv4(ip);
  }
  if (family === 6) {
    return isPrivateOrReservedIpv6(ip);
  }
  return true;
}

export interface ValidateExternalUrlOptions {
  enforcePrivateIpBlock?: boolean;
}

/**
 * Validates that a URL is HTTP/HTTPS and does not target private/loopback/link-local networks.
 */
export async function validateExternalUrl(
  rawUrl: string,
  options: ValidateExternalUrlOptions = {}
): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new SsrfValidationError("Invalid URL format.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new SsrfValidationError("Only HTTP and HTTPS URLs are allowed.");
  }

  if (parsed.username || parsed.password) {
    throw new SsrfValidationError("URLs with embedded credentials are not allowed.");
  }

  if (!parsed.hostname) {
    throw new SsrfValidationError("URL hostname is required.");
  }

  const enforcePrivateIpBlock =
    options.enforcePrivateIpBlock ?? process.env.NODE_ENV === "production";

  if (!enforcePrivateIpBlock) {
    return parsed;
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, "");
  if (hostname.toLowerCase() === "localhost" || hostname.toLowerCase().endsWith(".local")) {
    throw new SsrfValidationError("Local and internal hostnames are not allowed.");
  }

  if (net.isIP(hostname) !== 0) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new SsrfValidationError("Private or loopback IP addresses are not allowed.");
    }
    return parsed;
  }

  let resolvedAddresses: Array<{ address: string }>;
  try {
    resolvedAddresses = await lookup(hostname, { all: true });
  } catch {
    throw new SsrfValidationError(`Could not resolve hostname "${hostname}".`);
  }

  if (resolvedAddresses.length === 0) {
    throw new SsrfValidationError(`No DNS records found for "${hostname}".`);
  }

  for (const record of resolvedAddresses) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new SsrfValidationError("Target URL resolves to a blocked private network.");
    }
  }

  return parsed;
}

export interface SafeFetchOptions {
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  enforcePrivateIpBlock?: boolean;
}

export interface SafeFetchResult {
  finalUrl: string;
  contentType: string;
  html: string;
}

/**
 * Fetches a single external HTML page with SSRF validation on every redirect hop, timeout, and size cap.
 */
export async function safeFetchExternalHtml(
  rawUrl: string,
  options: SafeFetchOptions = {}
): Promise<SafeFetchResult> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const maxRedirects = options.maxRedirects ?? MAX_DEFAULT_REDIRECTS;

  let currentUrl = await validateExternalUrl(rawUrl, {
    enforcePrivateIpBlock: options.enforcePrivateIpBlock,
  });

  for (let redirectCount = 0; redirectCount <= maxRedirects; redirectCount++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response: Response;
    try {
      response = await fetch(currentUrl.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "ZoobaKnowledgeBot/1.0 (+https://zooba.ai)",
          Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8",
        },
      });
    } catch (error) {
      clearTimeout(timer);
      if (error instanceof Error && error.name === "AbortError") {
        throw new Error(`Request timed out after ${timeoutMs}ms.`);
      }
      throw new Error(
        error instanceof Error ? `Failed to fetch URL: ${error.message}` : "Failed to fetch URL."
      );
    }

    if (response.status >= 300 && response.status < 400) {
      clearTimeout(timer);
      const location = response.headers.get("location");
      if (!location) {
        throw new Error(`Redirect response (${response.status}) missing Location header.`);
      }
      if (redirectCount === maxRedirects) {
        throw new Error(`Exceeded maximum redirects (${maxRedirects}).`);
      }
      const nextUrl = new URL(location, currentUrl).toString();
      currentUrl = await validateExternalUrl(nextUrl, {
        enforcePrivateIpBlock: options.enforcePrivateIpBlock,
      });
      continue;
    }

    if (!response.ok) {
      clearTimeout(timer);
      throw new Error(`Remote server returned HTTP ${response.status}.`);
    }

    const contentLengthHeader = response.headers.get("content-length");
    if (contentLengthHeader) {
      const declaredBytes = Number.parseInt(contentLengthHeader, 10);
      if (Number.isFinite(declaredBytes) && declaredBytes > maxBytes) {
        clearTimeout(timer);
        throw new Error(`Response size exceeds maximum allowed ${Math.round(maxBytes / (1024 * 1024))} MB.`);
      }
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (
      contentType &&
      !contentType.includes("text/html") &&
      !contentType.includes("application/xhtml+xml") &&
      !contentType.includes("text/plain")
    ) {
      clearTimeout(timer);
      throw new Error(`Unsupported remote content type: ${contentType}`);
    }

    try {
      const reader = response.body?.getReader();
      if (!reader) {
        const text = await response.text();
        if (Buffer.byteLength(text, "utf8") > maxBytes) {
          throw new Error(`Response size exceeds maximum allowed ${Math.round(maxBytes / (1024 * 1024))} MB.`);
        }
        return { finalUrl: currentUrl.toString(), contentType, html: text };
      }

      const chunks: Uint8Array[] = [];
      let totalBytes = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          totalBytes += value.byteLength;
          if (totalBytes > maxBytes) {
            await reader.cancel();
            throw new Error(`Response size exceeds maximum allowed ${Math.round(maxBytes / (1024 * 1024))} MB.`);
          }
          chunks.push(value);
        }
      }

      const html = Buffer.concat(chunks).toString("utf8");
      return { finalUrl: currentUrl.toString(), contentType, html };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error(`Exceeded maximum redirects (${maxRedirects}).`);
}
