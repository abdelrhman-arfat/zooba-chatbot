import { NextResponse } from "next/server";
import {
  createSupportTicket,
  listSupportTickets,
} from "@/lib/services/support.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";
import {
  createTicketSchema,
  ticketListQuerySchema,
} from "@/types/domain/support.schema";

export const dynamic = "force-dynamic";

/**
 * GET /api/support/tickets
 */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = ticketListQuerySchema.safeParse({
      page: searchParams.get("page") || undefined,
      limit: searchParams.get("limit") || undefined,
      status: searchParams.get("status") || undefined,
      priority: searchParams.get("priority") || undefined,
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
    const result = await listSupportTickets({
      workspaceId: String(workspace._id),
      ...parsed.data,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to list support tickets";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * POST /api/support/tickets
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createTicketSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid ticket payload" },
        { status: 400 }
      );
    }

    const workspace = await getOrCreateDefaultWorkspace();
    const result = await createSupportTicket({
      workspaceId: String(workspace._id),
      ...parsed.data,
      source: parsed.data.source ?? "operator",
    });

    return NextResponse.json(result, { status: result.deduplicated ? 200 : 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create support ticket";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
