import { tool } from "@langchain/core/tools";
import { z } from "zod";
import type { ToolContext } from "@/lib/ai/tools/context";
import { enqueueOrderWebhookDispatch } from "@/lib/services/order.service";

export function createSendOrderWebhookTool(ctx: ToolContext) {
  return tool(
    async ({ orderId }) => {
      const result = await enqueueOrderWebhookDispatch(ctx.workspaceId, orderId);
      return JSON.stringify(result);
    },
    {
      name: "sendOrderWebhook",
      description: "Enqueue an order.webhook delivery job for a workspace order.",
      schema: z.object({
        orderId: z.string().min(1),
      }),
    }
  );
}
