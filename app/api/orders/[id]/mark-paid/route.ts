import { NextResponse } from "next/server";
import { markOrderAsPaid } from "@/lib/services/payment.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

/**
 * POST /api/orders/:id/mark-paid
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const workspace = await getOrCreateDefaultWorkspace();
    const result = await markOrderAsPaid({
      workspaceId: String(workspace._id),
      orderIdOrNumber: id,
      actor: "operator",
    });

    if (!result.found) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to mark order as paid";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
