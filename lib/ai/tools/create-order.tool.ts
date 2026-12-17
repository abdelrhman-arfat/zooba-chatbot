import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { computeOrderIdempotencyKey } from "@/lib/ai/agent/order-flow";
import type { ToolContext } from "@/lib/ai/tools/context";
import {
  getSessionOrderDraft,
  markSessionOrderCreated,
} from "@/lib/services/chat.service";
import { createOrderFromDraft } from "@/lib/services/order.service";

export function createCreateOrderTool(ctx: ToolContext) {
  return tool(
    async ({ idempotencyKey, confirmed }) => {
      if (!confirmed) {
        return JSON.stringify({
          created: false,
          reason: "Explicit customer confirmation (confirmed=true) is required.",
        });
      }
      const draft = await getSessionOrderDraft(ctx.workspaceId, ctx.chatSessionId);
      const resolvedKey =
        idempotencyKey?.trim() ||
        computeOrderIdempotencyKey(ctx.chatSessionId, draft);

      try {
        const order = await createOrderFromDraft({
          workspaceId: ctx.workspaceId,
          chatSessionId: ctx.chatSessionId,
          idempotencyKey: resolvedKey,
          draft,
        });

        await markSessionOrderCreated(
          ctx.workspaceId,
          ctx.chatSessionId,
          order.orderNumber
        );

        return JSON.stringify({ created: true, order });
      } catch (err) {
        return JSON.stringify({
          created: false,
          error: err instanceof Error ? err.message : "Failed to create order",
          draftState: draft.state,
          hint: "Ensure searchProducts/searchServices was called to get productId/serviceId, pass items + customer info to collectCustomerInformation until state is WAITING_CONFIRMATION, then call createOrder(confirmed=true). Do NOT open a support ticket instead of creating an order for an active catalog item.",
        });
      }
    },
    {
      name: "createOrder",
      description:
        "Create a confirmed order (for products or fixed-price services) from the session orderDraft. Only call when orderDraft.state is WAITING_CONFIRMATION and the customer explicitly confirmed.",
      schema: z.object({
        idempotencyKey: z.string().min(4).optional(),
        confirmed: z.boolean(),
      }),
    }
  );
}
