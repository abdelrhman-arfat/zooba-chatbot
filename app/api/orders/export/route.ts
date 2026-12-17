import { NextResponse } from "next/server";
import { toUtf8CsvBuffer } from "@/lib/export/csv";
import { toSafeJsonExport } from "@/lib/export/json";
import { exportOrders } from "@/lib/services/order.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";
import { orderListQuerySchema } from "@/types/domain/order.schema";

export const dynamic = "force-dynamic";

const ORDERS_CSV_HEADERS = [
  "Order ID",
  "Order Number",
  "Creation Date",
  "Status",
  "Payment Status",
  "Paid At",
  "Customer ID",
  "Customer Name",
  "Phone",
  "Delivery Address",
  "Product Names",
  "SKUs",
  "Variants",
  "Quantities",
  "Subtotal",
  "Delivery Fee",
  "Total",
  "Currency",
  "Source",
];

function formatShippingAddress(address: Record<string, unknown>): string {
  const street = typeof address.street === "string" ? address.street : "";
  const city = typeof address.city === "string" ? address.city : "";
  return [street, city].filter(Boolean).join(", ");
}

/**
 * GET /api/orders/export?format=csv|json
 */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const format = (searchParams.get("format") || "csv").toLowerCase();
    if (format !== "csv" && format !== "json") {
      return NextResponse.json(
        { error: "format must be 'csv' or 'json'" },
        { status: 400 }
      );
    }

    const parsed = orderListQuerySchema.safeParse({
      status: searchParams.get("status") || undefined,
      paymentStatus: searchParams.get("paymentStatus") || undefined,
      q: searchParams.get("q") || undefined,
      from: searchParams.get("from") || undefined,
      to: searchParams.get("to") || undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid query parameters" },
        { status: 400 }
      );
    }

    const workspace = await getOrCreateDefaultWorkspace();
    const orders = await exportOrders({
      workspaceId: String(workspace._id),
      ...parsed.data,
    });

    if (format === "json") {
      const payload = toSafeJsonExport(orders);
      return new NextResponse(JSON.stringify(payload, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": 'attachment; filename="orders-export.json"',
        },
      });
    }

    const rows = orders.map((order) => [
      order.orderId,
      order.orderNumber,
      order.createdAt,
      order.status,
      order.paymentStatus,
      order.paidAt ?? "",
      order.customerId,
      order.customerSnapshot.name,
      order.customerSnapshot.phone,
      formatShippingAddress(order.shippingAddress),
      order.items.map((item) => item.name).join(" | "),
      order.items.map((item) => item.sku ?? "").join(" | "),
      order.items.map((item) => item.variantName ?? "").join(" | "),
      order.items.map((item) => String(item.quantity)).join(" | "),
      order.subtotal,
      order.deliveryFee,
      order.total,
      order.currency,
      order.source,
    ]);

    const csvBuffer = toUtf8CsvBuffer(ORDERS_CSV_HEADERS, rows);
    return new NextResponse(new Uint8Array(csvBuffer), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="orders-export.csv"',
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to export orders";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
