import { tool } from "@langchain/core/tools";
import { z } from "zod";
import type { ToolContext } from "@/lib/ai/tools/context";
import { createSupportTicket } from "@/lib/services/support.service";

export function createRequestCustomProductTool(ctx: ToolContext) {
  return tool(
    async ({ description, quantity, customerName, contact }) => {
      const qtyLine = quantity ? `\nRequested Quantity: ${quantity}` : "";
      const ticket = await createSupportTicket({
        workspaceId: ctx.workspaceId,
        chatSessionId: ctx.chatSessionId,
        subject: "Custom Product Inquiry",
        description: `${description}${qtyLine}`,
        customerName,
        contact,
      });
      return JSON.stringify({ ...ticket, type: "custom_product" });
    },
    {
      name: "requestCustomProduct",
      description:
        "Log a custom or non-catalog product inquiry with specs, quantity, and customer contact for operator follow-up.",
      schema: z.object({
        description: z.string().min(3),
        quantity: z.number().int().min(1).optional(),
        customerName: z.string().optional(),
        contact: z.string().optional(),
      }),
    }
  );
}
