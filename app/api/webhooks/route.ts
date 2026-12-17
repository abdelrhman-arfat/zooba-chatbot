import { NextResponse } from "next/server";
import { z } from "zod";
import { SsrfValidationError } from "@/lib/security/ssrf-guard";
import {
  WEBHOOK_EVENTS,
  createWebhook,
  listWebhooks,
} from "@/lib/services/webhook.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

const createWebhookSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Webhook name is required")
    .max(80, "Webhook name must be 80 characters or less"),
  url: z.string().trim().min(1, "Webhook URL is required"),
  events: z
    .array(z.enum(WEBHOOK_EVENTS))
    .min(1, "Select at least one subscribed event"),
  secret: z
    .string()
    .trim()
    .min(16, "Secret must be at least 16 characters")
    .max(256)
    .optional()
    .or(z.literal("")),
});

/**
 * GET /api/webhooks
 * Lists all webhooks for the active workspace with delivery summary stats.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const workspace = await getOrCreateDefaultWorkspace();
    const items = await listWebhooks(String(workspace._id));
    return NextResponse.json({ items });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to list webhooks";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * POST /api/webhooks
 * Creates a new webhook endpoint after SSRF URL validation and returns the secret once.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = createWebhookSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid webhook payload" },
        { status: 400 }
      );
    }

    const workspace = await getOrCreateDefaultWorkspace();
    const result = await createWebhook({
      workspaceId: String(workspace._id),
      name: parsed.data.name,
      url: parsed.data.url,
      events: parsed.data.events,
      secret: parsed.data.secret || undefined,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof SsrfValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    const message =
      error instanceof Error ? error.message : "Failed to create webhook";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
