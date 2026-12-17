const SENSITIVE_HEADER_KEYS = new Set([
  "authorization",
  "proxy-authorization",
  "x-zooba-signature",
  "x-api-key",
  "x-webhook-secret",
  "cookie",
  "set-cookie",
]);

const SENSITIVE_PAYLOAD_KEYS = new Set([
  "secret",
  "password",
  "token",
  "accessToken",
  "refreshToken",
  "apiKey",
  "authorization",
]);

const REDACTED_VALUE = "[REDACTED]";

/**
 * Returns a copy of request headers with sensitive authorization and signing
 * headers replaced by `[REDACTED]` for safe persistence in delivery logs.
 */
export function redactSensitiveHeaders(
  headers: Record<string, string>
): Record<string, string> {
  const sanitized: Record<string, string> = {};

  for (const [key, value] of Object.entries(headers)) {
    const normalized = key.trim().toLowerCase();
    sanitized[key] = SENSITIVE_HEADER_KEYS.has(normalized)
      ? REDACTED_VALUE
      : value;
  }

  return sanitized;
}

/**
 * Truncates a response body preview to `maxBytes` UTF-8 bytes so large
 * downstream responses cannot bloat the delivery log collection.
 */
export function truncatePreview(body: string, maxBytes = 2048): string {
  if (!body) {
    return "";
  }

  const limit = Math.max(0, maxBytes);
  const buffer = Buffer.from(body, "utf8");
  if (buffer.byteLength <= limit) {
    return body;
  }

  const suffix = "... [truncated]";
  const suffixBytes = Buffer.byteLength(suffix, "utf8");
  const sliceLimit = Math.max(0, limit - suffixBytes);

  return `${buffer.subarray(0, sliceLimit).toString("utf8")}${suffix}`;
}

/**
 * Recursively redacts any sensitive credential keys from a webhook payload object.
 */
export function redactPayloadSecrets<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => redactPayloadSecrets(item)) as unknown as T;
  }

  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_PAYLOAD_KEYS.has(key)) {
        result[key] = REDACTED_VALUE;
      } else {
        result[key] = redactPayloadSecrets(entry);
      }
    }
    return result as T;
  }

  return value;
}
