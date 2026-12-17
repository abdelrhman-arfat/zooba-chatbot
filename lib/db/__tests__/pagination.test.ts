import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clampPagination } from "../pagination";

describe("clampPagination", () => {
  it("uses defaults when arguments are omitted", () => {
    assert.deepEqual(clampPagination(), { page: 1, limit: 20, skip: 0 });
  });

  it("clamps negative or zero page to 1", () => {
    assert.deepEqual(clampPagination(0, 10), { page: 1, limit: 10, skip: 0 });
    assert.deepEqual(clampPagination(-5, 10), { page: 1, limit: 10, skip: 0 });
  });

  it("clamps limit to max 100 and floors fractional values", () => {
    assert.deepEqual(clampPagination(2.9, 500), { page: 2, limit: 100, skip: 100 });
  });

  it("computes skip accurately for valid page and limit", () => {
    assert.deepEqual(clampPagination(3, 15), { page: 3, limit: 15, skip: 30 });
  });
});
