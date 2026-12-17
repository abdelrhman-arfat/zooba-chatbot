import { createHash } from "node:crypto";
import type { OrderDraftState, OrderItemKind } from "@/types/domain/order.schema";

export type { OrderDraftState, OrderItemKind };

export interface OrderDraftItem {
  itemType?: OrderItemKind;
  productId?: string;
  serviceId?: string;
  variantName?: string;
  quantity: number;
}

export interface OrderDraft {
  state?: OrderDraftState | string;
  orderNumber?: string;
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  notes?: string;
  items?: OrderDraftItem[];
}

export type OrderDraftAction = "edit" | "cancel" | "review" | "created";

export interface OrderFlowEvaluation {
  state: OrderDraftState;
  missingFields: string[];
}

function hasValidItems(items?: OrderDraftItem[]): boolean {
  return Array.isArray(items) && items.length > 0;
}

function hasCustomerData(draft: OrderDraft): boolean {
  return Boolean(draft.name?.trim() && draft.phone?.trim());
}

function hasAddressData(draft: OrderDraft): boolean {
  return Boolean(draft.address?.trim() && draft.city?.trim());
}

/**
 * Computes the deterministic state and remaining missing fields for an order draft.
 */
export function computeOrderFlowState(draft: OrderDraft): OrderFlowEvaluation {
  if (draft.state === "CREATED") {
    return { state: "CREATED", missingFields: [] };
  }
  if (draft.state === "CANCELLED") {
    return { state: "CANCELLED", missingFields: [] };
  }

  const missingFields: string[] = [];
  if (!hasValidItems(draft.items)) missingFields.push("items");
  if (!draft.name?.trim()) missingFields.push("name");
  if (!draft.phone?.trim()) missingFields.push("phone");
  if (!draft.address?.trim()) missingFields.push("address");
  if (!draft.city?.trim()) missingFields.push("city");

  if (!hasValidItems(draft.items)) {
    const hasAnyField = Boolean(
      draft.name || draft.phone || draft.email || draft.address || draft.city || draft.notes
    );
    return {
      state: hasAnyField ? "COLLECTING_ITEMS" : "NO_ORDER",
      missingFields,
    };
  }

  if (!hasCustomerData(draft)) {
    return { state: "COLLECTING_CUSTOMER_DATA", missingFields };
  }

  if (!hasAddressData(draft)) {
    return { state: "COLLECTING_ADDRESS", missingFields };
  }

  return { state: "WAITING_CONFIRMATION", missingFields: [] };
}

/**
 * Applies a partial update or explicit lifecycle action to an order draft.
 */
export function transitionOrderDraft(
  current: OrderDraft,
  patch: Partial<OrderDraft>,
  action?: OrderDraftAction
): { orderDraft: OrderDraft; missingFields: string[] } {
  if (action === "cancel") {
    const cancelled: OrderDraft = {
      ...current,
      state: "CANCELLED",
    };
    return { orderDraft: cancelled, missingFields: [] };
  }

  const merged: OrderDraft = {
    ...current,
    ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
    ...(patch.phone !== undefined ? { phone: patch.phone.trim() } : {}),
    ...(patch.email !== undefined ? { email: patch.email.trim() } : {}),
    ...(patch.address !== undefined ? { address: patch.address.trim() } : {}),
    ...(patch.city !== undefined ? { city: patch.city.trim() } : {}),
    ...(patch.notes !== undefined ? { notes: patch.notes.trim() } : {}),
    ...(patch.items !== undefined ? { items: patch.items } : {}),
    ...(patch.orderNumber !== undefined ? { orderNumber: patch.orderNumber } : {}),
  };

  if (action === "created") {
    merged.state = "CREATED";
    return { orderDraft: merged, missingFields: [] };
  }

  if (action === "edit") {
    merged.state = "COLLECTING_ITEMS";
    const evalResult = computeOrderFlowState({ ...merged, state: undefined });
    return {
      orderDraft: { ...merged, state: "COLLECTING_ITEMS" },
      missingFields: evalResult.missingFields,
    };
  }

  // Clear terminal state if customer starts adding/updating fields again
  if (merged.state === "CANCELLED" || merged.state === "CREATED") {
    merged.state = undefined;
  }

  const evaluated = computeOrderFlowState(merged);
  const nextState: OrderDraftState =
    action === "review" && evaluated.missingFields.length === 0
      ? "REVIEWING_ORDER"
      : evaluated.state;

  merged.state = nextState;
  return { orderDraft: merged, missingFields: evaluated.missingFields };
}

/**
 * Computes a deterministic idempotency key from sessionId and normalized draft contents.
 */
export function computeOrderIdempotencyKey(
  sessionId: string,
  draft: OrderDraft
): string {
  const canonical = {
    sessionId,
    name: draft.name?.trim() ?? "",
    phone: draft.phone?.trim() ?? "",
    address: draft.address?.trim() ?? "",
    city: draft.city?.trim() ?? "",
    items: (draft.items ?? []).map((item) => ({
      itemType: item.itemType ?? "PRODUCT",
      id: item.serviceId ?? item.productId ?? "",
      variantName: item.variantName ?? "",
      quantity: item.quantity,
    })),
  };
  const digest = createHash("sha256")
    .update(JSON.stringify(canonical))
    .digest("hex")
    .slice(0, 24);
  return `ord_${sessionId}_${digest}`;
}

/**
 * Formats a human-readable order summary for confirmation before creation.
 */
export function formatOrderSummary(
  draft: OrderDraft,
  items: Array<{ name: string; variantName?: string; quantity: number; lineTotal: number }>,
  currency: string,
  deliveryFee = 0
): string {
  const lines = items.map((item) => {
    const variant = item.variantName ? ` (${item.variantName})` : "";
    return `- ${item.name}${variant} x${item.quantity}: ${item.lineTotal.toFixed(2)} ${currency}`;
  });
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const total = subtotal + deliveryFee;

  return [
    "Order Summary:",
    ...lines,
    `Subtotal: ${subtotal.toFixed(2)} ${currency}`,
    ...(deliveryFee > 0 ? [`Delivery Fee: ${deliveryFee.toFixed(2)} ${currency}`] : []),
    `Total: ${total.toFixed(2)} ${currency}`,
    `Customer: ${draft.name ?? ""} (${draft.phone ?? ""})`,
    `Delivery Address: ${draft.address ?? ""}, ${draft.city ?? ""}`,
  ].join("\n");
}
