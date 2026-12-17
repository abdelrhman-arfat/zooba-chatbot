import { NextResponse } from "next/server";
import { connectDatabase } from "@/lib/db/client";
import { ChatSessionModel } from "@/lib/db/models/chat-session.model";
import { WorkspaceModel } from "@/lib/db/models/workspace.model";
import {
  authenticatePublicRequest,
  buildPublicCorsHeaders,
  handlePublicPreflight,
} from "@/lib/security/public-auth";
import { enforcePublicRateLimit } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

export function OPTIONS(request: Request): NextResponse {
  return handlePublicPreflight(request);
}

/**
 * POST /api/public/chat/session
 * Authenticates the public API key + origin, enforces rate limit, and opens a chat session.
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
    const rateLimit = await enforcePublicRateLimit(String(auth.apiKey._id));
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please try again shortly." },
        {
          status: 429,
          headers: {
            ...corsHeaders,
            "Retry-After": String(rateLimit.resetInSeconds),
          },
        }
      );
    }

    await connectDatabase();
    const [session, workspace] = await Promise.all([
      ChatSessionModel.create({
        workspaceId: auth.apiKey.workspaceId,
        apiKeyId: auth.apiKey._id,
        status: "ACTIVE",
        rejectionCount: 0,
      }),
      WorkspaceModel.findById(auth.apiKey.workspaceId).select("name"),
    ]);

    const workspaceName = workspace?.name ?? "AI Assistant";
    return NextResponse.json(
      {
        sessionId: String(session._id),
        workspaceName,
        welcomeMessage: `Hi! Welcome to ${workspaceName}. How can I help you today?`,
      },
      { status: 201, headers: corsHeaders }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to initialize chat session";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}
