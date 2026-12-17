import { NextResponse } from "next/server";
import { z } from "zod";
import { listSources } from "@/lib/services/source.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

const listQuerySchema = z.object({
  search: z.string().optional(),
  type: z.enum(["file", "url"]).optional(),
  status: z
    .enum(["PENDING", "QUEUED", "PROCESSING", "READY", "FAILED", "DELETED"])
    .optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

/**
 * GET /api/sources
 * Lists paginated knowledge base sources for the active workspace.
 */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = listQuerySchema.safeParse({
      search: searchParams.get("search") || undefined,
      type: searchParams.get("type") || undefined,
      status: searchParams.get("status") || undefined,
      page: searchParams.get("page") || undefined,
      limit: searchParams.get("limit") || undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid query parameters" },
        { status: 400 }
      );
    }

    const workspace = await getOrCreateDefaultWorkspace();
    const result = await listSources({
      workspaceId: String(workspace._id),
      ...parsed.data,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to list sources";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
