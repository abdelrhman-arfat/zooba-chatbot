import { tool } from "@langchain/core/tools";
import { z } from "zod";
import type { ToolContext } from "@/lib/ai/tools/context";
import { getOrderByIdOrNumber } from "@/lib/services/order.service";

export function createGetOrderByIdTool(ctx: ToolContext) {
  return tool(
    async ({ orderIdOrNumber }) => {
      const order = await getOrderByIdOrNumber(ctx.workspaceId, orderIdOrNumber);
      if (!order) {
        return JSON.stringify({ found: false });
      }
      const paidNotice =
        order.paymentStatus === "PAID"
          ? `Order #${order.orderNumber} is PAID (paid on ${order.paidAt ?? "recorded date"})`
          : undefined;
      return JSON.stringify({ found: true, order, ...(paidNotice ? { paidNotice } : {}) });
    },
    {
      name: "getOrderById",
      description:
        "Look up a specific order by MongoDB ID or orderNumber within the workspace, returning status, paymentStatus, paidAt, items, total, and paymentUrl.",
      schema: z.object({
        orderIdOrNumber: z.string().min(1),
      }),
    }
  );
}
