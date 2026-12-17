import { NextResponse } from "next/server";
import { issueOrderPaymentUrl } from "@/lib/services/payment.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

/**
 * POST /api/orders/:id/payment-link
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const workspace = await getOrCreateDefaultWorkspace();
    const result = await issueOrderPaymentUrl(String(workspace._id), id);

    if (!result.found) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (result.alreadyPaid) {
      return NextResponse.json(
        {
          alreadyPaid: true,
          orderNumber: result.orderNumber,
          paidAt: result.paidAt,
          message: `Order #${result.orderNumber} is already PAID.`,
        },
        { status: 409 }
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to issue payment link";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
