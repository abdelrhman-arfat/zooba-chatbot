import { NextResponse } from "next/server";
import { SsrfValidationError } from "@/lib/security/ssrf-guard";
import {
  WebhookDeliveryNotFoundError,
  WebhookNotFoundError,
  WebhookRetryError,
  retryWebhookDelivery,
} from "@/lib/services/webhook.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

/**
 * POST /api/webhook-deliveries/:id/retry
 * Manually re-queues a failed, retrying, or disabled delivery attempt.
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const workspace = await getOrCreateDefaultWorkspace();
    const delivery = await retryWebhookDelivery(String(workspace._id), id);
    return NextResponse.json({ delivery }, { status: 202 });
  } catch (error) {
    if (
      error instanceof WebhookDeliveryNotFoundError ||
      error instanceof WebhookNotFoundError
    ) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (
      error instanceof WebhookRetryError ||
      error instanceof SsrfValidationError
    ) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    const message =
      error instanceof Error ? error.message : "Failed to retry delivery";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
