import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeOrderFlowState,
  computeOrderIdempotencyKey,
  formatOrderSummary,
  transitionOrderDraft,
} from "../agent/order-flow";

describe("guided order flow state machine", () => {
  it("starts at NO_ORDER and transitions through collection states to WAITING_CONFIRMATION", () => {
    assert.equal(computeOrderFlowState({}).state, "NO_ORDER");

    const step1 = transitionOrderDraft(
      {},
      { items: [{ itemType: "PRODUCT", productId: "prod-1", quantity: 2 }] }
    );
    assert.equal(step1.orderDraft.state, "COLLECTING_CUSTOMER_DATA");
    assert.deepEqual(step1.missingFields, ["name", "phone", "address", "city"]);

    const step2 = transitionOrderDraft(step1.orderDraft, {
      name: "Ahmed Ali",
      phone: "+966500000001",
    });
    assert.equal(step2.orderDraft.state, "COLLECTING_ADDRESS");
    assert.deepEqual(step2.missingFields, ["address", "city"]);

    const step3 = transitionOrderDraft(step2.orderDraft, {
      address: "King Fahd Rd 12",
      city: "Riyadh",
    });
    assert.equal(step3.orderDraft.state, "WAITING_CONFIRMATION");
    assert.deepEqual(step3.missingFields, []);
  });

  it("supports editing items from WAITING_CONFIRMATION and cancelling", () => {
    const ready = {
      state: "WAITING_CONFIRMATION",
      items: [{ itemType: "SERVICE" as const, serviceId: "srv-1", quantity: 1 }],
      name: "Sara",
      phone: "0551234567",
      address: "Olaya St",
      city: "Riyadh",
    };

    const edited = transitionOrderDraft(ready, { items: [] }, "edit");
    assert.equal(edited.orderDraft.state, "COLLECTING_ITEMS");

    const cancelled = transitionOrderDraft(ready, {}, "cancel");
    assert.equal(cancelled.orderDraft.state, "CANCELLED");
  });

  it("computes deterministic idempotency keys and formats summaries", () => {
    const draft = {
      items: [{ itemType: "PRODUCT" as const, productId: "p1", quantity: 2 }],
      name: "Omar",
      phone: "0501112233",
      address: "Street 1",
      city: "Jeddah",
    };

    const keyA = computeOrderIdempotencyKey("sess-1", draft);
    const keyB = computeOrderIdempotencyKey("sess-1", { ...draft, name: " Omar " });
    assert.equal(keyA, keyB);

    const summary = formatOrderSummary(
      draft,
      [{ name: "T-Shirt", variantName: "Large", quantity: 2, lineTotal: 100 }],
      "SAR"
    );
    assert.match(summary, /T-Shirt \(Large\) x2: 100\.00 SAR/);
    assert.match(summary, /Total: 100\.00 SAR/);
  });
});
