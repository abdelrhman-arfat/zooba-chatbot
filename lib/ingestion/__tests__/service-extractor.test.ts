import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { extractServicesFromCsv } from "../service-extractor";

describe("dynamic service extractor", () => {
  it("extracts standard CSV with pricingType, deliverables, and requirements", () => {
    const csv = [
      "Service,Pricing Type,Base Price,Currency,Duration,Deliverables,Requirements,Category",
      '"DTF Shirt Printing",STARTING_FROM,120,USD,"3-5 days","Print proof|Bulk run","Vector logo|Size list",Printing',
      '"Custom Contracting",CUSTOM_QUOTE,,USD,"2 weeks","Site survey","Blueprint",Contracting',
    ].join("\n");

    const res = extractServicesFromCsv(Buffer.from(csv, "utf8"));
    assert.equal(res.services.length, 2);
    assert.equal(res.services[0].name, "DTF Shirt Printing");
    assert.equal(res.services[0].pricingType, "STARTING_FROM");
    assert.equal(res.services[0].basePrice, 120);
    assert.deepEqual(res.services[0].deliverables, ["Print proof", "Bulk run"]);
    assert.deepEqual(res.services[0].requirements, ["Vector logo", "Size list"]);
    assert.equal(res.services[1].pricingType, "CUSTOM_QUOTE");
    assert.equal(res.services[1].basePrice, undefined);
  });

  it("supports Arabic semicolon CSV and custom column mapping overrides", () => {
    const csv = [
      "\uFEFFcol_name;col_cost;col_days",
      "صيانة شاملة;450 EGP;يومين",
    ].join("\n");

    const res = extractServicesFromCsv(Buffer.from(csv, "utf8"), {
      col_name: "name",
      col_cost: "basePrice",
      col_days: "durationEstimate",
    });
    assert.equal(res.services.length, 1);
    assert.equal(res.services[0].name, "صيانة شاملة");
    assert.equal(res.services[0].pricingType, "FIXED");
    assert.equal(res.services[0].basePrice, 450);
    assert.equal(res.services[0].currency, "EGP");
    assert.equal(res.services[0].durationEstimate, "يومين");
  });
});
