import { NextResponse } from "next/server";
import {
  addSupportTicketMessage,
  TicketClosedError,
} from "@/lib/services/support.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";
import { addTicketMessageSchema } from "@/types/domain/support.schema";

export const dynamic = "force-dynamic";

/**
 * POST /api/support/tickets/:id/messages
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = addTicketMessageSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid message payload" },
        { status: 400 }
      );
    }

    const workspace = await getOrCreateDefaultWorkspace();
    const message = await addSupportTicketMessage(
      String(workspace._id),
      id,
      parsed.data
    );

    if (!message) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    if (error instanceof TicketClosedError) {
      return NextResponse.json(
        { error: error.message, closed: true },
        { status: 409 }
      );
    }
    const message =
      error instanceof Error ? error.message : "Failed to add ticket message";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
