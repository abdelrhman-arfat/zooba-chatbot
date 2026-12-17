import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  InvalidDomainError,
  isOriginAllowed,
  normalizeAllowedDomains,
  normalizeDomain,
} from "../domain-allowlist";

describe("normalizeDomain", () => {
  it("strips protocol, path, query, hash, and lowercases", () => {
    assert.equal(normalizeDomain("HTTPS://Example.COM/shop?ref=1#top"), "example.com");
    assert.equal(normalizeDomain("http://www.MyStore.io/"), "www.mystore.io");
    assert.equal(normalizeDomain("  localhost:3000/test  "), "localhost:3000");
  });

  it("rejects malformed hostnames", () => {
    assert.throws(() => normalizeDomain(""), InvalidDomainError);
    assert.throws(() => normalizeDomain("not a domain"), InvalidDomainError);
    assert.throws(() => normalizeDomain("*.example.com"), InvalidDomainError);
    assert.throws(() => normalizeDomain("ftp://example.com"), InvalidDomainError);
    assert.throws(() => normalizeDomain("singlelabel"), InvalidDomainError);
    assert.throws(() => normalizeDomain("user@example.com"), InvalidDomainError);
  });

  it("deduplicates normalized domains", () => {
    assert.deepEqual(
      normalizeAllowedDomains(["https://Example.com/a", "example.com", "www.example.com"]),
      ["example.com", "www.example.com"]
    );
  });
});

describe("isOriginAllowed", () => {
  it("enforces exact host matching including www vs non-www", () => {
    const allowed = ["example.com"];
    assert.equal(
      isOriginAllowed("https://example.com", allowed, { allowLocalhostInDev: false }),
      true
    );
    assert.equal(
      isOriginAllowed("https://www.example.com", allowed, { allowLocalhostInDev: false }),
      false
    );
    assert.equal(
      isOriginAllowed("https://evil.com/page", allowed, { allowLocalhostInDev: false }),
      false
    );
  });

  it("supports Referer URLs and rejects missing or null origins", () => {
    const allowed = ["shop.example.com"];
    assert.equal(
      isOriginAllowed("https://shop.example.com/checkout/123", allowed, {
        allowLocalhostInDev: false,
      }),
      true
    );
    assert.equal(
      isOriginAllowed(null, allowed, { allowLocalhostInDev: false }),
      false
    );
    assert.equal(
      isOriginAllowed("null", allowed, { allowLocalhostInDev: false }),
      false
    );
  });

  it("allows localhost in dev mode and respects explicit localhost allowlist in prod", () => {
    assert.equal(
      isOriginAllowed("http://localhost:5173", ["example.com"], {
        allowLocalhostInDev: true,
      }),
      true
    );
    assert.equal(
      isOriginAllowed("http://localhost:5173", ["example.com"], {
        allowLocalhostInDev: false,
      }),
      false
    );
    assert.equal(
      isOriginAllowed("http://localhost:3000", ["localhost:3000"], {
        allowLocalhostInDev: false,
      }),
      true
    );
  });
});
