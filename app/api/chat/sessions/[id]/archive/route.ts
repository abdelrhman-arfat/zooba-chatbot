import { NextResponse } from "next/server";
import { z } from "zod";
import { archiveChatSession } from "@/lib/services/chat.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

const archiveBodySchema = z
  .object({
    archived: z.boolean().optional(),
  })
  .optional();

/**
 * POST /api/chat/sessions/:id/archive
 * Archives (or unarchives) a chat session for the active workspace.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const rawBody = await request.text();
    const parsed = rawBody
      ? archiveBodySchema.safeParse(JSON.parse(rawBody))
      : { success: true as const, data: { archived: true } };

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid archive payload" },
        { status: 400 }
      );
    }

    const archived = parsed.data?.archived ?? true;
    const workspace = await getOrCreateDefaultWorkspace();
    const session = await archiveChatSession(
      String(workspace._id),
      id,
      archived
    );

    if (!session) {
      return NextResponse.json(
        { error: "Chat session not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ session });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to archive chat session";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
