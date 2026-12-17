import { tool } from "@langchain/core/tools";
import { z } from "zod";
import type { ToolContext } from "@/lib/ai/tools/context";
import { createSupportTicket } from "@/lib/services/support.service";

export function createRequestServiceQuoteTool(ctx: ToolContext) {
  return tool(
    async ({ serviceIdOrSlug, description, specifications, customerName, contact }) => {
      const specsText = specifications
        ? `\nSpecifications: ${JSON.stringify(specifications)}`
        : "";
      const ticket = await createSupportTicket({
        workspaceId: ctx.workspaceId,
        chatSessionId: ctx.chatSessionId,
        subject: serviceIdOrSlug
          ? `Service Quote Request (${serviceIdOrSlug})`
          : "Service Quote Request",
        description: `${description}${specsText}`,
        customerName,
        contact,
      });
      return JSON.stringify({ ...ticket, type: "service_quote" });
    },
    {
      name: "requestServiceQuote",
      description:
        "Capture service specifications and create a service quote/inquiry ticket for the operator.",
      schema: z.object({
        serviceIdOrSlug: z.string().optional(),
        description: z.string().min(3),
        specifications: z
          .array(
            z.object({
              key: z.string(),
              value: z.string(),
            })
          )
          .optional()
          .describe("Optional key-value specifications for the service quote."),
        customerName: z.string().optional(),
        contact: z.string().optional(),
      }),
    }
  );
}
