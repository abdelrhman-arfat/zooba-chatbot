import { NextResponse } from "next/server";
import { connectDatabase } from "@/lib/db/client";
import { OrderModel } from "@/lib/db/models/order.model";
import {
  markOrderAsPaid,
  verifyPaymentToken,
} from "@/lib/services/payment.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";
import { paymentCallbackSchema } from "@/types/domain/order.schema";

export const dynamic = "force-dynamic";

/**
 * POST /api/public/payments/callback
 * Verifies signed payment token and marks order as PAID.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = paymentCallbackSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid callback payload" },
        { status: 400 }
      );
    }

    const token =
      parsed.data.token ||
      request.headers.get("x-payment-signature") ||
      "";

    if (!token) {
      return NextResponse.json(
        { error: "Missing payment signature token" },
        { status: 401 }
      );
    }

    await connectDatabase();
    const workspace = await getOrCreateDefaultWorkspace();
    const workspaceId = String(workspace._id);

    const order = await OrderModel.findOne({
      workspaceId,
      orderNumber: parsed.data.orderIdOrNumber.toUpperCase(),
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const valid = verifyPaymentToken(workspaceId, order.orderNumber, token);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid payment signature token" },
        { status: 403 }
      );
    }

    if (parsed.data.status === "FAILED") {
      order.paymentStatus = "FAILED";
      await order.save();
      return NextResponse.json({
        updated: true,
        orderNumber: order.orderNumber,
        paymentStatus: order.paymentStatus,
      });
    }

    const result = await markOrderAsPaid({
      workspaceId,
      orderIdOrNumber: order.orderNumber,
      actor: "payment-callback",
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Payment callback failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
