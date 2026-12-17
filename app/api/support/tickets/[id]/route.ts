import { NextResponse } from "next/server";
import {
  getSupportTicketDetails,
  updateSupportTicket,
} from "@/lib/services/support.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";
import { updateTicketSchema } from "@/types/domain/support.schema";

export const dynamic = "force-dynamic";

/**
 * GET /api/support/tickets/:id
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const workspace = await getOrCreateDefaultWorkspace();
    const ticket = await getSupportTicketDetails(String(workspace._id), id);

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    return NextResponse.json({ ticket });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load support ticket";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * PATCH /api/support/tickets/:id
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = updateTicketSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload" },
        { status: 400 }
      );
    }

    const workspace = await getOrCreateDefaultWorkspace();
    const ticket = await updateSupportTicket(
      String(workspace._id),
      id,
      parsed.data
    );

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    return NextResponse.json({ ticket });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update support ticket";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
