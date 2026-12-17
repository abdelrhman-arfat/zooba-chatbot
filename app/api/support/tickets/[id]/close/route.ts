import { NextResponse } from "next/server";
import { closeSupportTicket } from "@/lib/services/support.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";
import { closeTicketSchema } from "@/types/domain/support.schema";

export const dynamic = "force-dynamic";

/**
 * POST /api/support/tickets/:id/close
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const parsed = closeTicketSchema.safeParse(body ?? {});

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid close payload" },
        { status: 400 }
      );
    }

    const workspace = await getOrCreateDefaultWorkspace();
    const ticket = await closeSupportTicket(
      String(workspace._id),
      id,
      parsed.data.resolutionNote,
      parsed.data.visibility
    );

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    return NextResponse.json({ ticket });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to close support ticket";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
