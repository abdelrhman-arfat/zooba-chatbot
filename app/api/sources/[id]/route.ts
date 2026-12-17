import { NextResponse } from "next/server";
import { deleteSource, getSourceById } from "@/lib/services/source.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/sources/:id
 * Returns source metadata and recent processing job history.
 */
export async function GET(
  _request: Request,
  context: RouteContext
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const workspace = await getOrCreateDefaultWorkspace();
    const result = await getSourceById(String(workspace._id), id);

    if (!result) {
      return NextResponse.json({ error: "Source not found" }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load source";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * DELETE /api/sources/:id
 * Soft-deletes a source and enqueues Qdrant vector & stored file cleanup.
 */
export async function DELETE(
  _request: Request,
  context: RouteContext
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const workspace = await getOrCreateDefaultWorkspace();
    const source = await deleteSource(String(workspace._id), id);

    if (!source) {
      return NextResponse.json({ error: "Source not found" }, { status: 404 });
    }

    return NextResponse.json({ source }, { status: 202 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete source";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
