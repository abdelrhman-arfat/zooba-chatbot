import { NextResponse } from "next/server";
import { updateOrderStatus } from "@/lib/services/order.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";
import { orderStatusPatchSchema } from "@/types/domain/order.schema";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/orders/:id/status
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = orderStatusPatchSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid status" },
        { status: 400 }
      );
    }

    const workspace = await getOrCreateDefaultWorkspace();
    const order = await updateOrderStatus(
      String(workspace._id),
      id,
      parsed.data.status
    );

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update order status";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
