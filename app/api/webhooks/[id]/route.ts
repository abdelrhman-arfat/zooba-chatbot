import { NextResponse } from "next/server";
import { z } from "zod";
import { SsrfValidationError } from "@/lib/security/ssrf-guard";
import {
  WEBHOOK_EVENTS,
  WebhookNotFoundError,
  deleteWebhook,
  updateWebhook,
} from "@/lib/services/webhook.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

const updateWebhookSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Webhook name is required")
    .max(80, "Webhook name must be 80 characters or less")
    .optional(),
  url: z.string().trim().min(1, "Webhook URL is required").optional(),
  events: z
    .array(z.enum(WEBHOOK_EVENTS))
    .min(1, "Select at least one subscribed event")
    .optional(),
  status: z.enum(["ENABLED", "DISABLED"]).optional(),
  rotateSecret: z.boolean().optional(),
});

/**
 * PATCH /api/webhooks/:id
 * Updates webhook configuration, status, or rotates its signing secret.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = updateWebhookSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid webhook update" },
        { status: 400 }
      );
    }

    const workspace = await getOrCreateDefaultWorkspace();
    const result = await updateWebhook(String(workspace._id), id, parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof WebhookNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof SsrfValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    const message =
      error instanceof Error ? error.message : "Failed to update webhook";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * DELETE /api/webhooks/:id
 * Deletes a webhook and its delivery history.
 */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const workspace = await getOrCreateDefaultWorkspace();
    await deleteWebhook(String(workspace._id), id);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    if (error instanceof WebhookNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    const message =
      error instanceof Error ? error.message : "Failed to delete webhook";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
