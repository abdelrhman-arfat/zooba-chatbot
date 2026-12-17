import { NextResponse } from "next/server";
import { z } from "zod";
import { InvalidDomainError } from "@/lib/security/domain-allowlist";
import {
  DuplicateApiKeyNameError,
  createApiKey,
  listApiKeys,
} from "@/lib/services/api-key.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

const createApiKeySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "API key name is required")
    .max(80, "API key name must be 80 characters or less"),
  allowedDomains: z
    .array(z.string().trim().min(1))
    .min(1, "At least one allowed domain is required")
    .max(25, "At most 25 allowed domains per key"),
});

/**
 * GET /api/integrations/api-keys
 * Lists all API keys for the active workspace without exposing raw keys or hashes.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const workspace = await getOrCreateDefaultWorkspace();
    const items = await listApiKeys(String(workspace._id));
    return NextResponse.json({ items });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to list API keys";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * POST /api/integrations/api-keys
 * Creates a new domain-restricted API key and returns the raw key once.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = createApiKeySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid API key request" },
        { status: 400 }
      );
    }

    const workspace = await getOrCreateDefaultWorkspace();
    const result = await createApiKey({
      workspaceId: String(workspace._id),
      name: parsed.data.name,
      allowedDomains: parsed.data.allowedDomains,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof DuplicateApiKeyNameError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof InvalidDomainError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    const message =
      error instanceof Error ? error.message : "Failed to create API key";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
