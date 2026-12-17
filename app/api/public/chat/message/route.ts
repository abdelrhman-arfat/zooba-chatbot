import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDatabase } from "@/lib/db/client";
import { ChatSessionModel } from "@/lib/db/models/chat-session.model";
import {
  authenticatePublicRequest,
  buildPublicCorsHeaders,
  handlePublicPreflight,
} from "@/lib/security/public-auth";
import { enforcePublicRateLimit } from "@/lib/security/rate-limit";
import { sendUserMessageAndRunAgent } from "@/lib/services/chat.service";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const publicMessageSchema = z.object({
  sessionId: z.string().trim().min(1, "sessionId is required"),
  message: z.string().trim().min(1, "Message is required").max(2000),
});

export function OPTIONS(request: Request): NextResponse {
  return handlePublicPreflight(request);
}

/**
 * POST /api/public/chat/message
 * Re-validates API key, origin, session ownership, and rate limit before running the agent.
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
    const parsed = publicMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid message payload" },
        { status: 400, headers: corsHeaders }
      );
    }

    const { sessionId, message } = parsed.data;
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      return NextResponse.json(
        { error: "Invalid sessionId" },
        { status: 400, headers: corsHeaders }
      );
    }

    await connectDatabase();
    const session = await ChatSessionModel.findOne({
      _id: sessionId,
      workspaceId: auth.apiKey.workspaceId,
    }).select("status apiKeyId");

    if (!session) {
      return NextResponse.json(
        { error: "Chat session not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    if (session.status === "DISABLED" || session.status === "ARCHIVED") {
      return NextResponse.json(
        {
          error:
            session.status === "ARCHIVED"
              ? "This chat session has been archived"
              : "This chat session has been disabled",
        },
        { status: 403, headers: corsHeaders }
      );
    }

    const rateLimit = await enforcePublicRateLimit(
      String(auth.apiKey._id),
      sessionId
    );
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please wait before sending more messages." },
        {
          status: 429,
          headers: {
            ...corsHeaders,
            "Retry-After": String(rateLimit.resetInSeconds),
          },
        }
      );
    }

    const result = await sendUserMessageAndRunAgent({
      workspaceId: String(auth.apiKey.workspaceId),
      sessionId,
      content: message,
    });

    return NextResponse.json(
      {
        sessionId: result.sessionId,
        reply: result.message.content,
        sources: result.sources,
        state: result.status,
      },
      { status: 200, headers: corsHeaders }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to process chat message";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}
