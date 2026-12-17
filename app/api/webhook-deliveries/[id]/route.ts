import { NextResponse } from "next/server";
import {
  WebhookDeliveryNotFoundError,
  getWebhookDeliveryById,
} from "@/lib/services/webhook.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

/**
 * GET /api/webhook-deliveries/:id
 * Returns full delivery attempt details with redacted request headers.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const workspace = await getOrCreateDefaultWorkspace();
    const delivery = await getWebhookDeliveryById(String(workspace._id), id);
    return NextResponse.json({ delivery });
  } catch (error) {
    if (error instanceof WebhookDeliveryNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch webhook delivery";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
