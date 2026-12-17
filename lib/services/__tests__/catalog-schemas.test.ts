import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  categoryInputSchema,
  productInputSchema,
} from "../../../types/domain/product.schema";
import { serviceInputSchema } from "../../../types/domain/service.schema";

describe("catalog Zod schemas", () => {
  it("validates category input and rejects blank names", () => {
    assert.equal(categoryInputSchema.safeParse({ name: "Electronics" }).success, true);
    assert.equal(categoryInputSchema.safeParse({ name: "   " }).success, false);
  });

  it("validates product input with variants and rejects negative prices", () => {
    const valid = productInputSchema.safeParse({
      name: "Mechanical Keyboard",
      price: 129.5,
      currency: "USD",
      variants: [{ name: "Brown Switch", sku: "KB-BRN", price: 135 }],
    });
    assert.equal(valid.success, true);

    const invalid = productInputSchema.safeParse({
      name: "Mechanical Keyboard",
      price: -10,
    });
    assert.equal(invalid.success, false);
  });

  it("requires basePrice for FIXED/STARTING_FROM services but allows omitting it for CUSTOM_QUOTE", () => {
    const fixedMissingPrice = serviceInputSchema.safeParse({
      name: "Logo Design",
      pricingType: "FIXED",
    });
    assert.equal(fixedMissingPrice.success, false);

    const customQuote = serviceInputSchema.safeParse({
      name: "Full Store Fit-Out",
      pricingType: "CUSTOM_QUOTE",
      deliverables: ["3D Render", "Construction"],
    });
    assert.equal(customQuote.success, true);
  });
});
