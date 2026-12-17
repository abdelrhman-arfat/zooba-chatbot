import mongoose from "mongoose";
import { MAX_REJECTIONS_BEFORE_DISABLE } from "@/lib/ai/guardrails/constants";
import { connectDatabase } from "@/lib/db/client";
import {
  ChatSessionModel,
  type ChatSessionStatus,
} from "@/lib/db/models/chat-session.model";

export interface AbuseRecordResult {
  rejectionCount: number;
  status: ChatSessionStatus;
}

/**
 * Increments a session's rejectionCount and disables the session after 5 rejections.
 */
export async function recordSessionRejection(
  sessionId: string
): Promise<AbuseRecordResult> {
  if (!mongoose.Types.ObjectId.isValid(sessionId)) {
    return { rejectionCount: 0, status: "ACTIVE" };
  }

  await connectDatabase();
  const updated = await ChatSessionModel.findByIdAndUpdate(
    sessionId,
    { $inc: { rejectionCount: 1 } },
    { new: true }
  );

  if (!updated) {
    return { rejectionCount: 0, status: "ACTIVE" };
  }

  if (
    updated.rejectionCount >= MAX_REJECTIONS_BEFORE_DISABLE &&
    updated.status !== "DISABLED"
  ) {
    updated.status = "DISABLED";
    await updated.save();
  }

  return {
    rejectionCount: updated.rejectionCount,
    status: updated.status,
  };
}
