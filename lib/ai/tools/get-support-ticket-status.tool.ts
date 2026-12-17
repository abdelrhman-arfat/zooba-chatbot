import { tool } from "@langchain/core/tools";
import { z } from "zod";
import type { ToolContext } from "@/lib/ai/tools/context";
import { getPublicSupportTicketStatus } from "@/lib/services/support.service";

export function createGetSupportTicketStatusTool(ctx: ToolContext) {
  return tool(
    async ({ ticketNumber, contact }) => {
      if (!ticketNumber?.trim() && !contact?.trim()) {
        return JSON.stringify({
          found: false,
          needsIdentifier: true,
          message:
            "Please provide your ticketNumber (e.g. TKT-...) or your phone/email to look up recent tickets.",
        });
      }

      const result = await getPublicSupportTicketStatus(
        ctx.workspaceId,
        ticketNumber,
        contact
      );

      if (!result.ticket) {
        return JSON.stringify({ found: false });
      }

      return JSON.stringify({
        found: true,
        ticket: result.ticket,
        ...(result.recentTickets && result.recentTickets.length > 1
          ? { recentTickets: result.recentTickets }
          : {}),
      });
    },
    {
      name: "getSupportTicketStatus",
      description:
        "Look up a support ticket's public status and customer-visible updates by ticketNumber or customer contact (phone/email). Never returns internal operator notes.",
      schema: z.object({
        ticketNumber: z.string().min(3).optional(),
        contact: z.string().min(3).optional(),
      }),
    }
  );
}
