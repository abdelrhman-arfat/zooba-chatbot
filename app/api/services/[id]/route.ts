import { NextResponse } from "next/server";
import {
  deleteService,
  getServiceById,
  updateService,
} from "@/lib/services/service-catalog.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";
import { servicePatchSchema } from "@/types/domain/service.schema";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/services/:id
 */
export async function GET(
  _request: Request,
  context: RouteContext
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const workspace = await getOrCreateDefaultWorkspace();
    const service = await getServiceById(String(workspace._id), id);

    if (!service) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    return NextResponse.json({ service });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load service";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * PATCH /api/services/:id
 */
export async function PATCH(
  request: Request,
  context: RouteContext
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = servicePatchSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Validation failed" },
        { status: 400 }
      );
    }

    const workspace = await getOrCreateDefaultWorkspace();
    const service = await updateService(
      String(workspace._id),
      id,
      parsed.data
    );

    if (!service) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    return NextResponse.json({ service });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update service";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * DELETE /api/services/:id
 */
export async function DELETE(
  _request: Request,
  context: RouteContext
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const workspace = await getOrCreateDefaultWorkspace();
    const deleted = await deleteService(String(workspace._id), id);

    if (!deleted) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete service";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
