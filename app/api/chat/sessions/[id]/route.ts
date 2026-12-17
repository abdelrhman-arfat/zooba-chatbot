import { NextResponse } from "next/server";
import { getChatSessionWithMessages } from "@/lib/services/chat.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

/**
 * GET /api/chat/sessions/:id
 * Returns a single chat session and its ordered message history.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const workspace = await getOrCreateDefaultWorkspace();
    const data = await getChatSessionWithMessages(String(workspace._id), id);

    if (!data) {
      return NextResponse.json(
        { error: "Chat session not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load chat session";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
