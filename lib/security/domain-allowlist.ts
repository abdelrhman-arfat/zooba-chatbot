const LOCALHOST_HOSTS = new Set(["localhost", "127.0.0.1"]);

// Validates a hostname with optional :port (no wildcards, no spaces, no trailing dot)
const HOSTNAME_LABEL_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export class InvalidDomainError extends Error {
  constructor(domain: string) {
    super(`Invalid domain: "${domain}"`);
    this.name = "InvalidDomainError";
  }
}

function isValidNormalizedHost(hostWithOptionalPort: string): boolean {
  if (!hostWithOptionalPort || hostWithOptionalPort.length > 253) {
    return false;
  }

  const colonIndex = hostWithOptionalPort.indexOf(":");
  const hostname =
    colonIndex === -1
      ? hostWithOptionalPort
      : hostWithOptionalPort.slice(0, colonIndex);
  const portStr =
    colonIndex === -1 ? "" : hostWithOptionalPort.slice(colonIndex + 1);

  if (colonIndex !== -1) {
    if (!/^\d{1,5}$/.test(portStr)) {
      return false;
    }
    const port = Number(portStr);
    if (port < 1 || port > 65535) {
      return false;
    }
  }

  if (!hostname) {
    return false;
  }

  if (LOCALHOST_HOSTS.has(hostname)) {
    return true;
  }

  const labels = hostname.split(".");
  if (labels.length < 2) {
    return false;
  }

  // Reject all-numeric TLDs or invalid labels
  const tld = labels[labels.length - 1];
  if (!tld || /^\d+$/.test(tld)) {
    return false;
  }

  return labels.every((label) => HOSTNAME_LABEL_REGEX.test(label));
}

/**
 * Normalizes a user-entered domain by stripping protocol, path/query/hash,
 * and lowercasing. Rejects malformed hostnames with InvalidDomainError.
 */
export function normalizeDomain(input: string): string {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed || /\s/.test(trimmed)) {
    throw new InvalidDomainError(input);
  }

  const withoutProtocol = trimmed.replace(/^https?:\/\//, "");
  // Reject non-HTTP protocols like ftp:// or javascript:
  if (withoutProtocol.includes("://")) {
    throw new InvalidDomainError(input);
  }

  const hostPart = withoutProtocol.split(/[/?#]/)[0]?.replace(/\.+$/, "") ?? "";
  if (hostPart.includes("@") || hostPart.includes("*")) {
    throw new InvalidDomainError(input);
  }

  if (!isValidNormalizedHost(hostPart)) {
    throw new InvalidDomainError(input);
  }

  return hostPart;
}

/**
 * Normalizes and deduplicates a list of user-entered domains.
 */
export function normalizeAllowedDomains(domains: string[]): string[] {
  const seen = new Set<string>();
  for (const raw of domains) {
    const normalized = normalizeDomain(raw);
    seen.add(normalized);
  }
  return Array.from(seen);
}

export interface OriginCheckOptions {
  allowLocalhostInDev?: boolean;
}

/**
 * Validates an HTTP Origin or Referer header against an API key's allowed domains.
 * Uses exact-host matching (distinguishing `www.example.com` from `example.com`).
 * Allows `localhost` and `127.0.0.1` in non-production environments by default.
 */
export function isOriginAllowed(
  originOrReferer: string | null | undefined,
  allowedDomains: string[],
  options: OriginCheckOptions = {}
): boolean {
  if (!originOrReferer || originOrReferer.trim() === "" || originOrReferer === "null") {
    return false;
  }

  let parsed: URL;
  try {
    parsed = new URL(originOrReferer);
  } catch {
    return false;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return false;
  }

  const hostname = parsed.hostname.toLowerCase();
  const host = parsed.host.toLowerCase();

  const allowLocalhostInDev =
    options.allowLocalhostInDev ?? process.env.NODE_ENV !== "production";

  if (allowLocalhostInDev && LOCALHOST_HOSTS.has(hostname)) {
    return true;
  }

  return allowedDomains.some((allowed) => {
    const target = allowed.toLowerCase();
    // Exact host match (supports both `example.com` and `localhost:3000`)
    if (target.includes(":")) {
      return host === target;
    }
    return hostname === target;
  });
}
