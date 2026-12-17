import { tool } from "@langchain/core/tools";
import { z } from "zod";
import type { ToolContext } from "@/lib/ai/tools/context";
import { updateSessionOrderDraft } from "@/lib/services/chat.service";

export function createCollectCustomerInfoTool(ctx: ToolContext) {
  return tool(
    async ({ action, ...patch }) => {
      const result = await updateSessionOrderDraft(
        ctx.workspaceId,
        ctx.chatSessionId,
        patch,
        action
      );
      return JSON.stringify(result);
    },
    {
      name: "collectCustomerInformation",
      description:
        "Save or update customer details (name, phone, email, address, city, notes, items for products or fixed-price services) on the session orderDraft, or apply an action ('edit', 'cancel', 'review'), and return the updated state and any remaining missing fields.",
      schema: z.object({
        action: z.enum(["edit", "cancel", "review"]).optional(),
        name: z.string().optional(),
        phone: z.string().optional(),
        email: z.string().optional(),
        address: z.string().optional(),
        city: z.string().optional(),
        notes: z.string().optional(),
        items: z
          .array(
            z.object({
              itemType: z.enum(["PRODUCT", "SERVICE"]).default("PRODUCT"),
              productId: z.string().min(1).optional(),
              serviceId: z.string().min(1).optional(),
              variantName: z.string().optional(),
              quantity: z.number().int().min(1),
            })
          )
          .optional(),
      }),
    }
  );
}
