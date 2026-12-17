import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  redactPayloadSecrets,
  redactSensitiveHeaders,
  truncatePreview,
} from "../redact";
import {
  generateWebhookSecret,
  shouldRetryWebhookStatus,
  signWebhookPayload,
  verifyWebhookSignature,
} from "../webhook-signer";

describe("webhook-signer", () => {
  it("generates a whsec_ prefixed secret and signs/verifies payloads", () => {
    const secret = generateWebhookSecret();
    assert.ok(secret.startsWith("whsec_"));
    assert.equal(secret.length, "whsec_".length + 64);

    const body = JSON.stringify({ event: "order.created", eventId: "evt_1" });
    const ts = 1765944000;
    const signed = signWebhookPayload(secret, ts, body);

    assert.equal(signed.timestamp, ts);
    assert.ok(signed.signatureHeader.startsWith(`t=${ts},v1=`));

    assert.equal(
      verifyWebhookSignature(secret, signed.signatureHeader, body, {
        nowSeconds: ts + 10,
      }),
      true
    );
    assert.equal(
      verifyWebhookSignature(secret, signed.signatureHeader, `${body} `, {
        nowSeconds: ts + 10,
      }),
      false
    );
    assert.equal(
      verifyWebhookSignature(secret, signed.signatureHeader, body, {
        nowSeconds: ts + 1000,
        toleranceSeconds: 300,
      }),
      false
    );
  });

  it("retries only 5xx and network/timeout errors, never 4xx or 2xx", () => {
    assert.equal(shouldRetryWebhookStatus(200), false);
    assert.equal(shouldRetryWebhookStatus(204), false);
    assert.equal(shouldRetryWebhookStatus(400), false);
    assert.equal(shouldRetryWebhookStatus(401), false);
    assert.equal(shouldRetryWebhookStatus(404), false);
    assert.equal(shouldRetryWebhookStatus(422), false);
    assert.equal(shouldRetryWebhookStatus(500), true);
    assert.equal(shouldRetryWebhookStatus(502), true);
    assert.equal(shouldRetryWebhookStatus(503), true);
    assert.equal(shouldRetryWebhookStatus(undefined), true);
  });
});

describe("redact helpers", () => {
  it("redacts sensitive headers while preserving diagnostic headers", () => {
    const redacted = redactSensitiveHeaders({
      "Content-Type": "application/json",
      Authorization: "Bearer super-secret",
      "X-Zooba-Signature": "t=123,v1=abc",
      "X-API-Key": "zb_pub_123",
      "X-Zooba-Event": "order.created",
      "X-Zooba-Event-Id": "evt_123",
    });

    assert.equal(redacted["Content-Type"], "application/json");
    assert.equal(redacted["X-Zooba-Event"], "order.created");
    assert.equal(redacted["X-Zooba-Event-Id"], "evt_123");
    assert.equal(redacted.Authorization, "[REDACTED]");
    assert.equal(redacted["X-Zooba-Signature"], "[REDACTED]");
    assert.equal(redacted["X-API-Key"], "[REDACTED]");
  });

  it("truncates response previews to 2048 bytes", () => {
    const short = "ok";
    assert.equal(truncatePreview(short, 2048), "ok");

    const large = "a".repeat(3000);
    const preview = truncatePreview(large, 2048);
    assert.ok(Buffer.byteLength(preview, "utf8") <= 2048);
    assert.ok(preview.endsWith("... [truncated]"));
  });

  it("redacts sensitive keys inside nested payload objects", () => {
    const sanitized = redactPayloadSecrets({
      orderId: "ord_1",
      secret: "raw_secret",
      nested: { apiKey: "key_123", safe: "value" },
    });

    assert.equal(sanitized.orderId, "ord_1");
    assert.equal(sanitized.secret, "[REDACTED]");
    assert.equal(sanitized.nested.apiKey, "[REDACTED]");
    assert.equal(sanitized.nested.safe, "value");
  });
});
