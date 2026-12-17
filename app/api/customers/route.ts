import { NextResponse } from "next/server";
import { listCustomers } from "@/lib/services/customer.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";
import { customerListQuerySchema } from "@/types/domain/order.schema";

export const dynamic = "force-dynamic";

/**
 * GET /api/customers
 */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = customerListQuerySchema.safeParse({
      page: searchParams.get("page") || undefined,
      limit: searchParams.get("limit") || undefined,
      q: searchParams.get("q") || undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid query parameters" },
        { status: 400 }
      );
    }

    const workspace = await getOrCreateDefaultWorkspace();
    const result = await listCustomers({
      workspaceId: String(workspace._id),
      ...parsed.data,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to list customers";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
