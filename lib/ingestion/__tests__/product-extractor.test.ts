import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  extractProductsFromCsv,
  parseProductsFromPlainText,
} from "../product-extractor";

describe("dynamic product extractor", () => {
  it("extracts standard comma-separated CSV with variants and currency", () => {
    const csv = [
      "Product Name,Price,Currency,SKU,Category,Variants",
      '"Classic Hoodie","$49.50",USD,HD-01,Apparel,"Small:49.5|Large:52"',
      '"Cotton Tee",25,USD,CT-02,Apparel,"M, L"',
    ].join("\n");

    const res = extractProductsFromCsv(Buffer.from(csv, "utf8"));
    assert.equal(res.products.length, 2);
    assert.equal(res.products[0].name, "Classic Hoodie");
    assert.equal(res.products[0].price, 49.5);
    assert.equal(res.products[0].variants.length, 2);
    assert.equal(res.products[0].variants[1].price, 52);
    assert.equal(res.products[1].categoryName, "Apparel");
  });

  it("handles semicolon-delimited European CSV with Arabic headers and comma decimals", () => {
    const csv = [
      "\uFEFFاسم المنتج;السعر;العملة;الكود;التصنيف",
      "تيشيرت قطن;199,50;EGP;TS-100;ملابس",
    ].join("\n");

    const res = extractProductsFromCsv(Buffer.from(csv, "utf8"));
    assert.equal(res.products.length, 1);
    assert.equal(res.products[0].name, "تيشيرت قطن");
    assert.equal(res.products[0].price, 199.5);
    assert.equal(res.products[0].currency, "EGP");
    assert.equal(res.products[0].sku, "TS-100");
    assert.equal(res.products[0].categoryName, "ملابس");
  });

  it("supports dynamic column mapping overrides for custom CSV designs", () => {
    const csv = [
      "col_a|col_b|col_c",
      "Widget Pro|120 EGP|W-9",
    ].join("\n");

    const res = extractProductsFromCsv(Buffer.from(csv, "utf8"), {
      col_a: "name",
      col_b: "price",
      col_c: "sku",
    });
    assert.equal(res.products.length, 1);
    assert.equal(res.products[0].name, "Widget Pro");
    assert.equal(res.products[0].price, 120);
    assert.equal(res.products[0].currency, "EGP");
    assert.equal(res.products[0].sku, "W-9");
  });

  it("parses price-list style PDF plain text lines deterministically", () => {
    const text = [
      "Catalog 2026",
      "SKU-10 | Heavy Jacket | $89.00",
      "Canvas Tote - 15.50 USD",
    ].join("\n");

    const items = parseProductsFromPlainText(text);
    assert.equal(items.length, 2);
    assert.equal(items[0].sku, "SKU-10");
    assert.equal(items[0].name, "Heavy Jacket");
    assert.equal(items[0].price, 89);
    assert.equal(items[1].name, "Canvas Tote");
    assert.equal(items[1].currency, "USD");
  });
});
