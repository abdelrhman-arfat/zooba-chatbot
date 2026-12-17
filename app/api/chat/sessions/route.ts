import { NextResponse } from "next/server";
import {
  createChatSession,
  listChatSessions,
} from "@/lib/services/chat.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

/**
 * GET /api/chat/sessions
 * Lists recent chat sessions for the active workspace.
 */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const includeArchived = searchParams.get("includeArchived") === "true";
    const workspace = await getOrCreateDefaultWorkspace();
    const items = await listChatSessions(String(workspace._id), 30, includeArchived);
    return NextResponse.json({ items });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to list chat sessions";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * POST /api/chat/sessions
 * Creates a new ACTIVE chat session for the active workspace.
 */
export async function POST(): Promise<NextResponse> {
  try {
    const workspace = await getOrCreateDefaultWorkspace();
    const session = await createChatSession(String(workspace._id));
    return NextResponse.json({ session }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create chat session";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
