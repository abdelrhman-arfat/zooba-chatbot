import { tool } from "@langchain/core/tools";
import { z } from "zod";
import type { ToolContext } from "@/lib/ai/tools/context";
import { createSupportTicket } from "@/lib/services/support.service";

export function createSupportTicketTool(ctx: ToolContext) {
  return tool(
    async ({ subject, description, customerName, contact, orderId }) => {
      const ticket = await createSupportTicket({
        workspaceId: ctx.workspaceId,
        chatSessionId: ctx.chatSessionId,
        subject,
        description,
        customerName,
        contact,
        orderId,
      });
      return JSON.stringify(ticket);
    },
    {
      name: "createSupportTicket",
      description:
        "Create a workspace support ticket linked to this chat session and return its ticketNumber. Deduplicates identical OPEN tickets in the same session and validates optional orderId.",
      schema: z.object({
        subject: z.string().min(3),
        description: z.string().min(5),
        customerName: z.string().min(1),
        contact: z.string().min(3),
        orderId: z.string().optional(),
      }),
    }
  );
}
