import { NextResponse } from "next/server";
import { z } from "zod";
import { SsrfValidationError } from "@/lib/security/ssrf-guard";
import { createUrlSource } from "@/lib/services/source.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

const createUrlSchema = z.object({
  url: z.string().trim().min(1, "URL is required"),
  name: z.string().trim().max(200).optional(),
});

/**
 * POST /api/sources/url
 * Validates an HTTP/HTTPS URL against SSRF rules and enqueues single-page ingestion.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = createUrlSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Validation failed",
        },
        { status: 400 }
      );
    }

    const workspace = await getOrCreateDefaultWorkspace();
    const source = await createUrlSource({
      workspaceId: String(workspace._id),
      url: parsed.data.url,
      name: parsed.data.name,
    });

    return NextResponse.json({ source }, { status: 202 });
  } catch (error) {
    if (error instanceof SsrfValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    const message =
      error instanceof Error ? error.message : "Failed to add URL source";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
