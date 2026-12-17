import { NextResponse } from "next/server";
import { revokeApiKey } from "@/lib/services/api-key.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

/**
 * POST /api/integrations/api-keys/:id/revoke
 * Revokes a public API key so subsequent embed requests fail with 401.
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const workspace = await getOrCreateDefaultWorkspace();
    const apiKey = await revokeApiKey(String(workspace._id), id);

    if (!apiKey) {
      return NextResponse.json({ error: "API key not found" }, { status: 404 });
    }

    return NextResponse.json({ apiKey });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to revoke API key";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
