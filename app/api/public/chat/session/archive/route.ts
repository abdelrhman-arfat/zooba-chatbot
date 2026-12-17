import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  authenticatePublicRequest,
  buildPublicCorsHeaders,
  handlePublicPreflight,
} from "@/lib/security/public-auth";
import { archiveChatSession } from "@/lib/services/chat.service";

export const dynamic = "force-dynamic";

const publicArchiveSchema = z.object({
  sessionId: z.string().min(1),
});

export function OPTIONS(request: Request): NextResponse {
  return handlePublicPreflight(request);
}

/**
 * POST /api/public/chat/session/archive
 * Archives a widget chat session scoped to the authenticated public API key's workspace.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const auth = await authenticatePublicRequest(request);
  const corsHeaders = buildPublicCorsHeaders(auth.origin);

  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status, headers: corsHeaders }
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = publicArchiveSchema.safeParse(body);
    if (!parsed.success || !mongoose.Types.ObjectId.isValid(parsed.data.sessionId)) {
      return NextResponse.json(
        { error: "Valid sessionId is required" },
        { status: 400, headers: corsHeaders }
      );
    }

    const session = await archiveChatSession(
      String(auth.apiKey.workspaceId),
      parsed.data.sessionId,
      true
    );

    if (!session) {
      return NextResponse.json(
        { error: "Chat session not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    return NextResponse.json(
      { archived: true, sessionId: session.id, status: session.status },
      { headers: corsHeaders }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to archive chat session";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}
