import { NextResponse } from "next/server";
import {
  generateEmbedSnippets,
  getApiKeyById,
} from "@/lib/services/api-key.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

/**
 * GET /api/integrations/api-keys/:id/embed-code
 * Returns copy-ready JavaScript, React, Vue, and Angular embed snippets.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const workspace = await getOrCreateDefaultWorkspace();
    const apiKey = await getApiKeyById(String(workspace._id), id);

    if (!apiKey) {
      return NextResponse.json({ error: "API key not found" }, { status: 404 });
    }

    const snippets = generateEmbedSnippets({
      apiKeyPlaceholder: "YOUR_PUBLIC_API_KEY",
    });

    return NextResponse.json({
      id: apiKey.id,
      name: apiKey.name,
      keyPrefix: apiKey.keyPrefix,
      status: apiKey.status,
      snippets,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate embed code";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
