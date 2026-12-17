import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { EnvValidationError, getServerEnv, resetServerEnvCache } from "../env";

const ORIGINAL_ENV = { ...process.env };

function setValidEnv(): void {
  process.env.GEMINI_API_KEY = "test-gemini-key";
  process.env.MONGODB_URI = "mongodb://localhost:27017/test-db";
  process.env.REDIS_URL = "redis://localhost:6379";
  process.env.QDRANT_URL = "http://localhost:6333";
}

describe("getServerEnv", () => {
  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    resetServerEnvCache();
  });

  it("parses valid server environment and applies defaults", () => {
    setValidEnv();
    const env = getServerEnv();
    assert.equal(env.GEMINI_API_KEY, "test-gemini-key");
    assert.equal(env.STORAGE_BUCKET, "zooba-uploads");
    assert.equal(env.PUBLIC_APP_URL, "http://localhost:3000");
  });

  it("caches parsed env on subsequent calls", () => {
    setValidEnv();
    const first = getServerEnv();
    process.env.GEMINI_API_KEY = "mutated-key";
    const second = getServerEnv();
    assert.equal(second.GEMINI_API_KEY, first.GEMINI_API_KEY);
  });

  it("throws EnvValidationError with field issues when required vars are missing", () => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.MONGODB_URI;
    assert.throws(
      () => getServerEnv(),
      (err: unknown) => err instanceof EnvValidationError && err.issues.length >= 2
    );
  });
});
