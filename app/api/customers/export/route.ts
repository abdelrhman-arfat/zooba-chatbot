import { NextResponse } from "next/server";
import { toUtf8CsvBuffer } from "@/lib/export/csv";
import { toSafeJsonExport } from "@/lib/export/json";
import { exportCustomers } from "@/lib/services/customer.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

const CUSTOMERS_CSV_HEADERS = [
  "Customer ID",
  "Name",
  "Phone",
  "Email",
  "Address",
  "Number of Orders",
  "Last Order Date",
  "Creation Date",
];

/**
 * GET /api/customers/export?format=csv|json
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

    const q = searchParams.get("q") || undefined;
    const workspace = await getOrCreateDefaultWorkspace();
    const customers = await exportCustomers(String(workspace._id), q);

    if (format === "json") {
      const payload = toSafeJsonExport(customers);
      return new NextResponse(JSON.stringify(payload, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": 'attachment; filename="customers-export.json"',
        },
      });
    }

    const rows = customers.map((customer) => {
      const primaryAddress = customer.addresses[0]
        ? [customer.addresses[0].street, customer.addresses[0].city]
            .filter(Boolean)
            .join(", ")
        : "";
      return [
        customer.id,
        customer.name,
        customer.phone,
        customer.email ?? "",
        primaryAddress,
        customer.orderCount,
        customer.lastOrderDate ?? "",
        customer.createdAt,
      ];
    });

    const csvBuffer = toUtf8CsvBuffer(CUSTOMERS_CSV_HEADERS, rows);
    return new NextResponse(new Uint8Array(csvBuffer), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="customers-export.csv"',
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to export customers";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
