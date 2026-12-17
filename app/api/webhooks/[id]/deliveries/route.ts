import { NextResponse } from "next/server";
import {
  WebhookNotFoundError,
  listWebhookDeliveries,
} from "@/lib/services/webhook.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

/**
 * GET /api/webhooks/:id/deliveries
 * Lists paginated delivery attempts for a specific webhook.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const page = Number(searchParams.get("page") ?? "1");
    const limit = Number(searchParams.get("limit") ?? "20");

    const workspace = await getOrCreateDefaultWorkspace();
    const result = await listWebhookDeliveries(String(workspace._id), id, {
      page,
      limit,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof WebhookNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    const message =
      error instanceof Error
        ? error.message
        : "Failed to list webhook deliveries";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
