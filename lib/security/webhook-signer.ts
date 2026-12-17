import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const WEBHOOK_SECRET_PREFIX = "whsec_";
export const WEBHOOK_SIGNATURE_HEADER = "X-Zooba-Signature";

export interface SignedWebhookResult {
  signatureHeader: string;
  timestamp: number;
  digest: string;
}

/**
 * Generates a cryptographically random webhook signing secret.
 */
export function generateWebhookSecret(): string {
  return `${WEBHOOK_SECRET_PREFIX}${randomBytes(32).toString("hex")}`;
}

/**
 * Computes an HMAC-SHA256 signature over `${timestamp}.${rawBody}` and formats
 * the `X-Zooba-Signature` header as `t=<unix-seconds>,v1=<hex-digest>`.
 */
export function signWebhookPayload(
  secret: string,
  timestamp: number,
  rawBody: string
): SignedWebhookResult {
  const normalizedTimestamp = Math.floor(timestamp);
  const signedPayload = `${normalizedTimestamp}.${rawBody}`;
  const digest = createHmac("sha256", secret)
    .update(signedPayload, "utf8")
    .digest("hex");

  return {
    signatureHeader: `t=${normalizedTimestamp},v1=${digest}`,
    timestamp: normalizedTimestamp,
    digest,
  };
}

/**
 * Verifies an `X-Zooba-Signature` header in constant time with optional replay window check.
 */
export function verifyWebhookSignature(
  secret: string,
  signatureHeader: string,
  rawBody: string,
  options: { nowSeconds?: number; toleranceSeconds?: number } = {}
): boolean {
  if (!secret || !signatureHeader) {
    return false;
  }

  const parts = signatureHeader.split(",").reduce<Record<string, string>>((acc, part) => {
    const [key, value] = part.trim().split("=");
    if (key && value) {
      acc[key] = value;
    }
    return acc;
  }, {});

  const timestamp = Number.parseInt(parts.t ?? "", 10);
  const receivedDigest = parts.v1;

  if (!Number.isFinite(timestamp) || !receivedDigest) {
    return false;
  }

  const tolerance = options.toleranceSeconds ?? 300;
  const nowSeconds = options.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (tolerance > 0 && Math.abs(nowSeconds - timestamp) > tolerance) {
    return false;
  }

  const expected = signWebhookPayload(secret, timestamp, rawBody).digest;
  const expectedBuf = Buffer.from(expected, "hex");
  const receivedBuf = Buffer.from(receivedDigest, "hex");

  if (expectedBuf.length === 0 || expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return timingSafeEqual(expectedBuf, receivedBuf);
}

/**
 * Determines whether an HTTP response status warrants an automatic retry.
 * Retries 5xx server errors and missing statuses (network/timeout failures),
 * while treating 2xx (success) and 4xx (permanent client errors) as non-retryable.
 */
export function shouldRetryWebhookStatus(status?: number): boolean {
  if (status === undefined || status === null) {
    return true;
  }
  if (status >= 500 && status <= 599) {
    return true;
  }
  return false;
}
