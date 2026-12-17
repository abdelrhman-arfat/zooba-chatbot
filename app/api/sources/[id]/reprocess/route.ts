import { NextResponse } from "next/server";
import { reprocessSource } from "@/lib/services/source.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/sources/:id/reprocess
 * Deletes old Qdrant vectors, resets chunkCount, and re-enqueues source ingestion.
 */
export async function POST(
  _request: Request,
  context: RouteContext
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const workspace = await getOrCreateDefaultWorkspace();
    const source = await reprocessSource(String(workspace._id), id);

    if (!source) {
      return NextResponse.json({ error: "Source not found" }, { status: 404 });
    }

    return NextResponse.json({ source }, { status: 202 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to reprocess source";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
