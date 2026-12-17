const SENSITIVE_KEY_PATTERN =
  /^(apiKey|keyHash|secret|token|password|authorization|paymentProviderSecret|webhookSecret)$/i;

/**
 * Recursively strips sensitive credential/secret keys from exported records.
 */
export function stripSensitiveFields<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripSensitiveFields(item)) as T;
  }
  if (value !== null && typeof value === "object" && !(value instanceof Date)) {
    const cleaned: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        continue;
      }
      cleaned[key] = stripSensitiveFields(val);
    }
    return cleaned as T;
  }
  return value;
}

/**
 * Formats records into a safe JSON export payload with metadata and secret stripping.
 */
export function toSafeJsonExport<T>(items: T[]): {
  exportedAt: string;
  count: number;
  items: T[];
} {
  const sanitized = stripSensitiveFields(items);
  return {
    exportedAt: new Date().toISOString(),
    count: sanitized.length,
    items: sanitized,
  };
}
