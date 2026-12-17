import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  SsrfValidationError,
  isPrivateOrReservedIp,
  validateExternalUrl,
} from "../ssrf-guard";

describe("isPrivateOrReservedIp", () => {
  it("flags IPv4 loopback, private, and link-local ranges", () => {
    assert.equal(isPrivateOrReservedIp("127.0.0.1"), true);
    assert.equal(isPrivateOrReservedIp("10.0.0.5"), true);
    assert.equal(isPrivateOrReservedIp("172.16.0.1"), true);
    assert.equal(isPrivateOrReservedIp("192.168.1.10"), true);
    assert.equal(isPrivateOrReservedIp("169.254.169.254"), true);
  });

  it("flags IPv6 loopback, link-local, unique-local, and IPv4-mapped private IPs", () => {
    assert.equal(isPrivateOrReservedIp("::1"), true);
    assert.equal(isPrivateOrReservedIp("fe80::1"), true);
    assert.equal(isPrivateOrReservedIp("fc00::1"), true);
    assert.equal(isPrivateOrReservedIp("fd12:3456::1"), true);
    assert.equal(isPrivateOrReservedIp("::ffff:127.0.0.1"), true);
  });

  it("allows public IPv4 and IPv6 addresses", () => {
    assert.equal(isPrivateOrReservedIp("8.8.8.8"), false);
    assert.equal(isPrivateOrReservedIp("1.1.1.1"), false);
    assert.equal(isPrivateOrReservedIp("2606:4700:4700::1111"), false);
  });
});

describe("validateExternalUrl", () => {
  it("rejects non-HTTP/HTTPS protocols", async () => {
    await assert.rejects(
      () => validateExternalUrl("file:///etc/passwd"),
      SsrfValidationError
    );
    await assert.rejects(
      () => validateExternalUrl("ftp://example.com/file.txt"),
      SsrfValidationError
    );
  });

  it("rejects URLs with embedded credentials", async () => {
    await assert.rejects(
      () => validateExternalUrl("https://user:pass@example.com/docs"),
      SsrfValidationError
    );
  });

  it("blocks private IPs and localhost when private IP blocking is enforced", async () => {
    await assert.rejects(
      () =>
        validateExternalUrl("http://127.0.0.1:8080/admin", {
          enforcePrivateIpBlock: true,
        }),
      SsrfValidationError
    );
    await assert.rejects(
      () =>
        validateExternalUrl("http://169.254.169.254/latest/meta-data", {
          enforcePrivateIpBlock: true,
        }),
      SsrfValidationError
    );
    await assert.rejects(
      () =>
        validateExternalUrl("http://localhost:3000/api/health", {
          enforcePrivateIpBlock: true,
        }),
      SsrfValidationError
    );
  });

  it("accepts valid public HTTP/HTTPS URLs", async () => {
    const url = await validateExternalUrl("https://8.8.8.8/docs", {
      enforcePrivateIpBlock: true,
    });
    assert.equal(url.hostname, "8.8.8.8");
    assert.equal(url.protocol, "https:");
  });
});
