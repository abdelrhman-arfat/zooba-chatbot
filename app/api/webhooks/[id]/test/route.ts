import { NextResponse } from "next/server";
import { SsrfValidationError } from "@/lib/security/ssrf-guard";
import {
  WebhookNotFoundError,
  testWebhook,
} from "@/lib/services/webhook.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

/**
 * POST /api/webhooks/:id/test
 * Enqueues a synthetic test webhook delivery for debugging endpoint connectivity.
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const workspace = await getOrCreateDefaultWorkspace();
    const delivery = await testWebhook(String(workspace._id), id);
    return NextResponse.json({ delivery }, { status: 202 });
  } catch (error) {
    if (error instanceof WebhookNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof SsrfValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    const message =
      error instanceof Error ? error.message : "Failed to enqueue test webhook";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
