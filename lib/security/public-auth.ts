import { NextResponse } from "next/server";
import { connectDatabase } from "@/lib/db/client";
import { ApiKeyModel, type ApiKeyDocument } from "@/lib/db/models/api-key.model";
import { PUBLIC_API_KEY_PREFIX, hashApiKey } from "@/lib/security/api-key";
import { isOriginAllowed } from "@/lib/security/domain-allowlist";

export type PublicAuthResult =
  | {
      ok: true;
      apiKey: ApiKeyDocument;
      origin: string | null;
    }
  | {
      ok: false;
      status: 401 | 403;
      error: string;
      origin: string | null;
    };

/**
 * Builds CORS headers for public embed chat endpoints.
 */
export function buildPublicCorsHeaders(origin: string | null): Record<string, string> {
  return {
    ...(origin ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : {}),
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, x-api-key",
    "Access-Control-Max-Age": "86400",
  };
}

/**
 * Handles CORS preflight OPTIONS requests for public embed endpoints.
 */
export function handlePublicPreflight(request: Request): NextResponse {
  const origin = request.headers.get("origin");
  return new NextResponse(null, {
    status: 204,
    headers: buildPublicCorsHeaders(origin),
  });
}

/**
 * Authenticates an incoming public embed request using `x-api-key` and `Origin`/`Referer`.
 * Uses flat early returns and updates `lastUsedAt` asynchronously on success.
 */
export async function authenticatePublicRequest(
  request: Request
): Promise<PublicAuthResult> {
  const originHeader = request.headers.get("origin");
  const refererHeader = request.headers.get("referer");
  const candidateOrigin = originHeader || refererHeader;

  const rawKey = request.headers.get("x-api-key")?.trim() ?? "";
  if (!rawKey || !rawKey.startsWith(PUBLIC_API_KEY_PREFIX)) {
    return {
      ok: false,
      status: 401,
      error: "Missing or invalid API key",
      origin: originHeader,
    };
  }

  await connectDatabase();
  const keyHash = hashApiKey(rawKey);
  const apiKey = await ApiKeyModel.findOne({ keyHash });

  if (!apiKey || apiKey.status !== "ACTIVE") {
    return {
      ok: false,
      status: 401,
      error: "API key is invalid or has been revoked",
      origin: originHeader,
    };
  }

  if (!isOriginAllowed(candidateOrigin, apiKey.allowedDomains)) {
    return {
      ok: false,
      status: 403,
      error: "Origin is not in the API key domain allowlist",
      origin: originHeader,
    };
  }

  // Update lastUsedAt asynchronously without blocking the chat turn
  void ApiKeyModel.updateOne(
    { _id: apiKey._id },
    { $set: { lastUsedAt: new Date() } }
  ).catch(() => {});

  return {
    ok: true,
    apiKey,
    origin: originHeader,
  };
}
