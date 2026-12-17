import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cleanSections, cleanText } from "../cleaners/clean-text";

describe("cleanText", () => {
  it("returns empty string for empty or whitespace-only input", () => {
    assert.equal(cleanText(""), "");
    assert.equal(cleanText("   \n\n\t  "), "");
  });

  it("removes boilerplate lines and excessive blank lines", () => {
    const raw = [
      "Skip to main content",
      "Accept all cookies",
      "",
      "",
      "",
      "Return Policy",
      "Items can be returned within 14 days for a 100% refund.",
      "Page 1 of 4",
    ].join("\n");

    const cleaned = cleanText(raw);
    assert.equal(
      cleaned,
      "Return Policy\nItems can be returned within 14 days for a 100% refund."
    );
  });

  it("preserves prices, percentages, legal clause numbers, version numbers, and Arabic text", () => {
    const raw =
      "Clause 4.2 (v2.1.0): Discount 15% applies on orders above 250 SAR.\n\nسياسة الاسترجاع: يحق للعميل استرجاع المنتج خلال 14 يوماً بنسبة 100%.";
    const cleaned = cleanText(raw);

    assert.match(cleaned, /Clause 4\.2 \(v2\.1\.0\)/);
    assert.match(cleaned, /15%/);
    assert.match(cleaned, /250 SAR/);
    assert.match(cleaned, /سياسة الاسترجاع/);
    assert.match(cleaned, /14 يوماً/);
  });
});

describe("cleanSections", () => {
  it("drops sections that become empty after cleaning", () => {
    const sections = cleanSections([
      { text: "Page 1 of 2", sectionTitle: "Header" },
      { text: "Valid warranty terms apply for 24 months.", sectionTitle: "Warranty" },
    ]);

    assert.equal(sections.length, 1);
    assert.equal(sections[0].sectionTitle, "Warranty");
  });
});
