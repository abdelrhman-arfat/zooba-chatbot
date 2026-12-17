import crypto from "node:crypto";

export const PUBLIC_API_KEY_PREFIX = "zb_pub_";
const KEY_RANDOM_BYTES = 32;
const KEY_DISPLAY_PREFIX_LENGTH = 12;

export interface GeneratedPublicApiKey {
  rawKey: string;
  keyHash: string;
  keyPrefix: string;
}

/**
 * Generates a new public API key (`zb_pub_<64-hex>`), its SHA-256 hash,
 * and a short display prefix (first 12 characters).
 */
export function generatePublicApiKey(): GeneratedPublicApiKey {
  const randomHex = crypto.randomBytes(KEY_RANDOM_BYTES).toString("hex");
  const rawKey = `${PUBLIC_API_KEY_PREFIX}${randomHex}`;
  return {
    rawKey,
    keyHash: hashApiKey(rawKey),
    keyPrefix: rawKey.slice(0, KEY_DISPLAY_PREFIX_LENGTH),
  };
}

/**
 * Computes the lowercase SHA-256 hex digest of a raw public API key.
 */
export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey, "utf8").digest("hex");
}

/**
 * Performs a constant-time comparison between a raw API key and a stored SHA-256 hex hash.
 */
export function isMatchingApiKeyHash(rawKey: string, storedHash: string): boolean {
  if (!rawKey || !storedHash) {
    return false;
  }

  const candidateBuf = Buffer.from(hashApiKey(rawKey), "hex");
  const storedBuf = Buffer.from(storedHash, "hex");

  if (candidateBuf.length === 0 || candidateBuf.length !== storedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(candidateBuf, storedBuf);
}
