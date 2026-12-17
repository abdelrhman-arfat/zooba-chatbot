import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { semanticChunk } from "../chunkers/semantic-chunker";

describe("semanticChunk", () => {
  it("returns empty array for empty sections", () => {
    assert.deepEqual(semanticChunk([]), []);
    assert.deepEqual(semanticChunk([{ text: "   \n  " }]), []);
  });

  it("preserves sectionTitle and pageNumber metadata across chunks", () => {
    const sections = [
      {
        sectionTitle: "Shipping Policy",
        pageNumber: 2,
        text: "Orders ship within 24 hours. Express delivery takes 2 business days.",
      },
      {
        sectionTitle: "سياسة الاستبدال",
        pageNumber: 3,
        text: "يمكن استبدال المنتجات غير المستخدمة خلال أربعة عشر يوماً من تاريخ الاستلام.",
      },
    ];

    const chunks = semanticChunk(sections);
    assert.equal(chunks.length, 2);
    assert.equal(chunks[0].sectionTitle, "Shipping Policy");
    assert.equal(chunks[0].pageNumber, 2);
    assert.equal(chunks[0].chunkIndex, 0);
    assert.equal(chunks[1].sectionTitle, "سياسة الاستبدال");
    assert.equal(chunks[1].pageNumber, 3);
    assert.equal(chunks[1].chunkIndex, 1);
  });

  it("splits long sections on sentence boundaries with overlap and stays within maxTokens", () => {
    const sentence =
      "Customers receive automated order confirmation emails with tracking numbers immediately after checkout.";
    const longText = Array.from({ length: 65 }, (_, i) => `${i + 1}. ${sentence}`).join(
      " "
    );

    const chunks = semanticChunk([{ sectionTitle: "FAQ", text: longText }], {
      targetTokens: 600,
      minTokens: 400,
      maxTokens: 800,
      overlapTokens: 80,
    });

    assert.ok(chunks.length >= 2, `Expected multiple chunks, got ${chunks.length}`);
    for (const chunk of chunks) {
      assert.ok(
        chunk.tokenCount <= 800,
        `Chunk ${chunk.chunkIndex} exceeded maxTokens: ${chunk.tokenCount}`
      );
      assert.ok(chunk.text.endsWith("."), "Chunk should end on a sentence boundary");
    }

    // Verify overlap between chunk 0 and chunk 1
    const lastSentenceOfFirst = chunks[0].text.split(/(?<=\.)\s+/).pop()!;
    assert.ok(
      chunks[1].text.includes(lastSentenceOfFirst),
      "Second chunk should include overlapping sentence from first chunk"
    );
  });
});
