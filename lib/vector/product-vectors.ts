import { createHash } from "node:crypto";
import type { IProductVariant, ProductStatus } from "@/lib/db/models/product.model";
import { embedText } from "@/lib/vector/embeddings";
import {
  QDRANT_COLLECTIONS,
  ensureQdrantCollection,
  getQdrantClient,
} from "@/lib/vector/qdrant";

export interface ProductSearchTextInput {
  name: string;
  categoryName?: string;
  shortDescription?: string;
  description?: string;
  variants?: IProductVariant[];
  price?: number;
  currency?: string;
}

function buildProductPointId(productId: string): string {
  const hex = createHash("sha256").update(`product:${productId}`).digest("hex");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `4${hex.slice(13, 16)}`,
    `8${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join("-");
}

/**
 * Pure builder that formats searchable product fields for embedding, skipping empty optional fields.
 */
export function buildProductSearchText(input: ProductSearchTextInput): string {
  const lines: string[] = [`Product: ${input.name.trim()}`];

  if (input.categoryName?.trim()) {
    lines.push(`Category: ${input.categoryName.trim()}`);
  }

  const desc = [input.shortDescription?.trim(), input.description?.trim()]
    .filter(Boolean)
    .join(" — ");
  if (desc) {
    lines.push(`Description: ${desc}`);
  }

  if (input.variants && input.variants.length > 0) {
    const formattedVariants = input.variants
      .map((variant) => {
        const attrs = variant.attributes
          ? Object.entries(variant.attributes)
              .map(([k, v]) => `${k}: ${v}`)
              .join(", ")
          : "";
        return attrs ? `${variant.name} (${attrs})` : variant.name;
      })
      .join("; ");
    lines.push(`Variants: ${formattedVariants}`);
  }

  if (input.price !== undefined && Number.isFinite(input.price)) {
    lines.push(`Price: ${input.price} ${input.currency?.trim() || "USD"}`);
  }

  return lines.join("\n");
}

/**
 * Embeds searchable product text and upserts the vector into Qdrant `product_vectors`.
 * Never stores prices or stock in Qdrant payloads — live values are hydrated from MongoDB.
 */
export async function upsertProductVector(input: {
  workspaceId: string;
  productId: string;
  categoryId?: string;
  status: ProductStatus;
  searchText: string;
}): Promise<void> {
  await ensureQdrantCollection(QDRANT_COLLECTIONS.PRODUCT_VECTORS);
  const client = getQdrantClient();

  await Promise.all([
    client.createPayloadIndex(QDRANT_COLLECTIONS.PRODUCT_VECTORS, {
      field_name: "productId",
      field_schema: "keyword",
      wait: true,
    }),
    client.createPayloadIndex(QDRANT_COLLECTIONS.PRODUCT_VECTORS, {
      field_name: "categoryId",
      field_schema: "keyword",
      wait: true,
    }),
    client.createPayloadIndex(QDRANT_COLLECTIONS.PRODUCT_VECTORS, {
      field_name: "status",
      field_schema: "keyword",
      wait: true,
    }),
  ]);

  const vector = await embedText(input.searchText);

  await client.upsert(QDRANT_COLLECTIONS.PRODUCT_VECTORS, {
    wait: true,
    points: [
      {
        id: buildProductPointId(input.productId),
        vector,
        payload: {
          productId: input.productId,
          workspaceId: input.workspaceId,
          status: input.status,
          ...(input.categoryId ? { categoryId: input.categoryId } : {}),
        },
      },
    ],
  });
}

/**
 * Deletes a product's vector point from Qdrant `product_vectors`.
 */
export async function deleteProductVector(
  workspaceId: string,
  productId: string
): Promise<void> {
  await ensureQdrantCollection(QDRANT_COLLECTIONS.PRODUCT_VECTORS);
  const client = getQdrantClient();

  await client.delete(QDRANT_COLLECTIONS.PRODUCT_VECTORS, {
    wait: true,
    filter: {
      must: [
        { key: "workspaceId", match: { value: workspaceId } },
        { key: "productId", match: { value: productId } },
      ],
    },
  });
}

/**
 * Searches Qdrant `product_vectors` and returns ordered matching product IDs.
 */
export async function searchProductIds(
  workspaceId: string,
  query: string,
  options: { categoryId?: string; limit?: number } = {}
): Promise<string[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return [];
  }

  await ensureQdrantCollection(QDRANT_COLLECTIONS.PRODUCT_VECTORS);
  const client = getQdrantClient();
  const vector = await embedText(trimmed);

  const must: Array<{ key: string; match: { value: string } }> = [
    { key: "workspaceId", match: { value: workspaceId } },
    { key: "status", match: { value: "ACTIVE" } },
  ];

  if (options.categoryId) {
    must.push({ key: "categoryId", match: { value: options.categoryId } });
  }

  const { points } = await client.query(QDRANT_COLLECTIONS.PRODUCT_VECTORS, {
    query: vector,
    limit: options.limit ?? 10,
    filter: { must },
    with_payload: ["productId"],
  });

  return points
    .map((hit) => hit.payload?.productId)
    .filter((id): id is string => typeof id === "string" && id.length > 0);
}
