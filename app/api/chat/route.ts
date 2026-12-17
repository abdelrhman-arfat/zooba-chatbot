import { NextResponse } from "next/server";
import { z } from "zod";
import { sendUserMessageAndRunAgent } from "@/lib/services/chat.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const chatRequestSchema = z.object({
  sessionId: z.string().optional(),
  message: z.string().trim().min(1, "Message is required").max(2000),
});

/**
 * POST /api/chat
 * Executes the guarded LangGraph Gemini agent for the active workspace and persists the turn.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = chatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid chat request" },
        { status: 400 }
      );
    }

    const workspace = await getOrCreateDefaultWorkspace();
    const result = await sendUserMessageAndRunAgent({
      workspaceId: String(workspace._id),
      sessionId: parsed.data.sessionId,
      content: parsed.data.message,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to process chat message";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
