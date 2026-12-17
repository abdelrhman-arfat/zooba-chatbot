import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  PUBLIC_API_KEY_PREFIX,
  generatePublicApiKey,
  hashApiKey,
  isMatchingApiKeyHash,
} from "../api-key";

describe("api-key helpers", () => {
  it("generates a zb_pub_ key with 64 hex chars, SHA-256 hash, and 12-char prefix", () => {
    const generated = generatePublicApiKey();
    assert.ok(generated.rawKey.startsWith(PUBLIC_API_KEY_PREFIX));
    assert.equal(generated.rawKey.length, PUBLIC_API_KEY_PREFIX.length + 64);
    assert.equal(generated.keyPrefix, generated.rawKey.slice(0, 12));
    assert.equal(generated.keyHash, hashApiKey(generated.rawKey));
    assert.equal(generated.keyHash.length, 64);
  });

  it("verifies matching and non-matching API key hashes in constant time", () => {
    const generated = generatePublicApiKey();
    assert.equal(isMatchingApiKeyHash(generated.rawKey, generated.keyHash), true);
    const mutatedLastChar = generated.rawKey.endsWith("0") ? "1" : "0";
    assert.equal(
      isMatchingApiKeyHash(`${generated.rawKey.slice(0, -1)}${mutatedLastChar}`, generated.keyHash),
      false
    );
    assert.equal(isMatchingApiKeyHash("", generated.keyHash), false);
    assert.equal(isMatchingApiKeyHash(generated.rawKey, "short"), false);
  });
});
