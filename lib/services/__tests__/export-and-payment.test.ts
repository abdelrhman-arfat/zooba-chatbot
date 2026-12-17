import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clampPagination } from "../../db/pagination";
import { escapeCsvCell, toUtf8CsvBuffer } from "../../export/csv";
import { toSafeJsonExport } from "../../export/json";
import { signPaymentToken, verifyPaymentToken } from "../payment.service";

describe("CSV & JSON exports", () => {
  it("escapes commas, quotes, newlines, and preserves Arabic with UTF-8 BOM", () => {
    assert.equal(escapeCsvCell("plain"), "plain");
    assert.equal(escapeCsvCell('a, "b"'), '"a, ""b"""');
    assert.equal(escapeCsvCell("line1\nline2"), '"line1\nline2"');
    assert.equal(escapeCsvCell(null), "");

    const buf = toUtf8CsvBuffer(
      ["Name", "Notes"],
      [["أحمد علي", 'قهوة "عربية", الرياض']]
    );
    const text = buf.toString("utf8");
    assert.equal(text.startsWith("\uFEFF"), true);
    assert.match(text, /أحمد علي,"قهوة ""عربية"", الرياض"/);
  });

  it("strips sensitive secret keys in JSON exports", () => {
    const exported = toSafeJsonExport([
      {
        orderNumber: "ORD-1",
        apiKey: "secret-key",
        nested: { token: "tok-123", safe: "ok" },
      },
    ]);
    assert.equal(exported.count, 1);
    const first = exported.items[0] as Record<string, unknown>;
    assert.equal("apiKey" in first, false);
    assert.deepEqual(first.nested, { safe: "ok" });
  });
});

describe("payment token signing & pagination bounds", () => {
  it("signs and verifies HMAC payment tokens", () => {
    const secret = "test-payment-secret";
    const token = signPaymentToken("ws-1", "ORD-20261217-ABCD", secret);
    assert.equal(
      verifyPaymentToken("ws-1", "ORD-20261217-ABCD", token, secret),
      true
    );
    assert.equal(
      verifyPaymentToken("ws-1", "ORD-20261217-OTHER", token, secret),
      false
    );
    assert.equal(
      verifyPaymentToken("ws-1", "ORD-20261217-ABCD", "tampered", secret),
      false
    );
  });

  it("clamps pagination to safe bounds", () => {
    assert.deepEqual(clampPagination(0, 500), { page: 1, limit: 100, skip: 0 });
    assert.deepEqual(clampPagination(3, 20), { page: 3, limit: 20, skip: 40 });
  });
});
