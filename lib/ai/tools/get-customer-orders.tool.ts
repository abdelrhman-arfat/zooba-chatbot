import { tool } from "@langchain/core/tools";
import { z } from "zod";
import type { ToolContext } from "@/lib/ai/tools/context";
import { listOrdersByCustomer } from "@/lib/services/order.service";

export function createGetCustomerOrdersTool(ctx: ToolContext) {
  return tool(
    async ({ phoneOrCustomerId }) => {
      const orders = await listOrdersByCustomer(ctx.workspaceId, phoneOrCustomerId);
      return JSON.stringify({ orders });
    },
    {
      name: "getCustomerOrders",
      description:
        "List recent orders for a customer in the workspace by phone number or customer ID.",
      schema: z.object({
        phoneOrCustomerId: z.string().min(1),
      }),
    }
  );
}
