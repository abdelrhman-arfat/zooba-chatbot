import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  addTicketMessageSchema,
  createTicketSchema,
  ticketListQuerySchema,
  updateTicketSchema,
} from "../../../types/domain/support.schema";
import {
  filterPublicTicketMessages,
  normalizeSubjectKey,
  normalizeTicketPriority,
} from "../support.service";

describe("support service pure helpers", () => {
  it("excludes internal operator notes from customer-visible public messages", () => {
    const publicOnly = filterPublicTicketMessages([
      {
        id: "m1",
        authorType: "customer",
        visibility: "public",
        content: "My package has not arrived yet.",
        createdAt: new Date("2026-12-17T10:00:00Z"),
      },
      {
        id: "m2",
        authorType: "operator",
        visibility: "internal",
        content: "Internal note: check courier tracking #9981 before replying.",
        createdAt: new Date("2026-12-17T10:05:00Z"),
      },
      {
        id: "m3",
        authorType: "operator",
        visibility: "public",
        content: "We are checking with the carrier and will update you here.",
        createdAt: new Date("2026-12-17T10:10:00Z"),
      },
      {
        sender: "operator",
        content: "Legacy internal note without explicit visibility",
        createdAt: new Date("2026-12-17T10:12:00Z"),
      },
    ]);

    assert.equal(publicOnly.length, 2);
    assert.equal(publicOnly[0]?.content, "My package has not arrived yet.");
    assert.equal(
      publicOnly[1]?.content,
      "We are checking with the carrier and will update you here."
    );
    assert.equal(
      publicOnly.some((m) => m.content.includes("Internal note")),
      false
    );
  });

  it("normalizes subject keys for duplicate ticket detection", () => {
    assert.equal(
      normalizeSubjectKey("  Order   Missing  Items "),
      "order missing items"
    );
    assert.equal(
      normalizeSubjectKey("order missing items"),
      normalizeSubjectKey("ORDER   MISSING ITEMS")
    );
  });

  it("normalizes legacy MEDIUM priority to NORMAL", () => {
    assert.equal(normalizeTicketPriority("MEDIUM"), "NORMAL");
    assert.equal(normalizeTicketPriority("NORMAL"), "NORMAL");
    assert.equal(normalizeTicketPriority("URGENT"), "URGENT");
    assert.equal(normalizeTicketPriority("UNKNOWN"), "NORMAL");
  });
});

describe("support domain Zod schemas", () => {
  it("validates ticket creation, message visibility, and updates", () => {
    const createResult = createTicketSchema.safeParse({
      subject: "Damaged item",
      description: "The box arrived torn.",
      customerName: "Sara",
      contact: "+966500000000",
    });
    assert.equal(createResult.success, true);

    const msgResult = addTicketMessageSchema.safeParse({
      content: "Escalated to warehouse lead",
      visibility: "internal",
      authorType: "operator",
    });
    assert.equal(msgResult.success, true);

    const emptyUpdate = updateTicketSchema.safeParse({});
    assert.equal(emptyUpdate.success, false);

    const queryResult = ticketListQuerySchema.safeParse({
      page: "2",
      limit: "20",
      status: "WAITING_FOR_CUSTOMER",
      priority: "HIGH",
    });
    assert.equal(queryResult.success, true);
  });
});
