import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildProductSearchText } from "../product-vectors";
import { buildServiceSearchText } from "../service-vectors";

describe("buildProductSearchText", () => {
  it("formats product fields including category, variants, and price", () => {
    const text = buildProductSearchText({
      name: "Classic Hoodie",
      categoryName: "Apparel",
      shortDescription: "Heavyweight fleece",
      description: "100% organic cotton",
      variants: [
        {
          name: "Black / L",
          attributes: { color: "Black", size: "L" },
        },
      ],
      price: 49.99,
      currency: "USD",
    });

    assert.match(text, /Product: Classic Hoodie/);
    assert.match(text, /Category: Apparel/);
    assert.match(text, /Description: Heavyweight fleece — 100% organic cotton/);
    assert.match(text, /Variants: Black \/ L \(color: Black, size: L\)/);
    assert.match(text, /Price: 49\.99 USD/);
  });

  it("skips missing optional fields cleanly and supports Arabic text", () => {
    const text = buildProductSearchText({
      name: "تيشيرت قطني",
    });

    assert.equal(text, "Product: تيشيرت قطني");
  });
});

describe("buildServiceSearchText", () => {
  it("formats service pricing, duration, deliverables, and requirements", () => {
    const text = buildServiceSearchText({
      name: "Custom Apparel Printing",
      categoryName: "Printing Services",
      shortDescription: "Screen printing for teams",
      pricingType: "STARTING_FROM",
      basePrice: 120,
      currency: "SAR",
      durationEstimate: "3-5 business days",
      deliverables: ["Digital proof", "Printed batch"],
      requirements: ["Vector logo (SVG/AI)"],
    });

    assert.match(text, /Service: Custom Apparel Printing/);
    assert.match(text, /Category: Printing Services/);
    assert.match(text, /Pricing: STARTING_FROM 120 SAR/);
    assert.match(text, /Duration: 3-5 business days/);
    assert.match(text, /Deliverables: Digital proof, Printed batch/);
    assert.match(text, /Requirements: Vector logo \(SVG\/AI\)/);
  });

  it("formats CUSTOM_QUOTE pricing without basePrice", () => {
    const text = buildServiceSearchText({
      name: "Enterprise Renovation",
      pricingType: "CUSTOM_QUOTE",
    });

    assert.match(text, /Pricing: Custom Quote/);
  });
});
