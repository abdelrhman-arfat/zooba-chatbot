import { tool } from "@langchain/core/tools";
import { z } from "zod";
import type { ToolContext } from "@/lib/ai/tools/context";
import { issueOrderPaymentUrl } from "@/lib/services/order.service";

export function createIssuePaymentUrlTool(ctx: ToolContext) {
  return tool(
    async ({ orderIdOrNumber }) => {
      const result = await issueOrderPaymentUrl(ctx.workspaceId, orderIdOrNumber);
      if (result.alreadyPaid) {
        return JSON.stringify({
          ...result,
          message: `Order #${result.orderNumber} is already PAID (paid on ${result.paidAt ?? "recorded date"}). No duplicate payment link issued.`,
        });
      }
      return JSON.stringify(result);
    },
    {
      name: "issuePaymentUrl",
      description:
        "Issue a payment URL for an unpaid/pending order and mark paymentStatus=PENDING. If already PAID, reports that it is already paid.",
      schema: z.object({
        orderIdOrNumber: z.string().min(1),
      }),
    }
  );
}
