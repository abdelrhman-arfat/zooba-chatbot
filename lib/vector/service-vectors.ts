import { createHash } from "node:crypto";
import type {
  ServicePricingType,
  ServiceStatus,
} from "@/lib/db/models/service.model";
import { embedText } from "@/lib/vector/embeddings";
import {
  QDRANT_COLLECTIONS,
  ensureQdrantCollection,
  getQdrantClient,
} from "@/lib/vector/qdrant";

export interface ServiceSearchTextInput {
  name: string;
  categoryName?: string;
  shortDescription?: string;
  description?: string;
  pricingType: ServicePricingType;
  basePrice?: number;
  currency?: string;
  durationEstimate?: string;
  deliverables?: string[];
  requirements?: string[];
}

function buildServicePointId(serviceId: string): string {
  const hex = createHash("sha256").update(`service:${serviceId}`).digest("hex");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `4${hex.slice(13, 16)}`,
    `8${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join("-");
}

/**
 * Pure builder that formats searchable service fields for embedding.
 */
export function buildServiceSearchText(input: ServiceSearchTextInput): string {
  const lines: string[] = [`Service: ${input.name.trim()}`];

  if (input.categoryName?.trim()) {
    lines.push(`Category: ${input.categoryName.trim()}`);
  }

  const desc = [input.shortDescription?.trim(), input.description?.trim()]
    .filter(Boolean)
    .join(" — ");
  if (desc) {
    lines.push(`Description: ${desc}`);
  }

  if (input.pricingType === "CUSTOM_QUOTE") {
    lines.push("Pricing: Custom Quote");
  } else if (input.basePrice !== undefined && Number.isFinite(input.basePrice)) {
    lines.push(
      `Pricing: ${input.pricingType} ${input.basePrice} ${input.currency?.trim() || "USD"}`
    );
  }

  if (input.durationEstimate?.trim()) {
    lines.push(`Duration: ${input.durationEstimate.trim()}`);
  }

  if (input.deliverables && input.deliverables.length > 0) {
    lines.push(`Deliverables: ${input.deliverables.join(", ")}`);
  }

  if (input.requirements && input.requirements.length > 0) {
    lines.push(`Requirements: ${input.requirements.join(", ")}`);
  }

  return lines.join("\n");
}

/**
 * Embeds searchable service text and upserts the vector into Qdrant `service_vectors`.
 */
export async function upsertServiceVector(input: {
  workspaceId: string;
  serviceId: string;
  categoryId?: string;
  status: ServiceStatus;
  searchText: string;
}): Promise<void> {
  await ensureQdrantCollection(QDRANT_COLLECTIONS.SERVICE_VECTORS);
  const client = getQdrantClient();

  await Promise.all([
    client.createPayloadIndex(QDRANT_COLLECTIONS.SERVICE_VECTORS, {
      field_name: "serviceId",
      field_schema: "keyword",
      wait: true,
    }),
    client.createPayloadIndex(QDRANT_COLLECTIONS.SERVICE_VECTORS, {
      field_name: "categoryId",
      field_schema: "keyword",
      wait: true,
    }),
    client.createPayloadIndex(QDRANT_COLLECTIONS.SERVICE_VECTORS, {
      field_name: "status",
      field_schema: "keyword",
      wait: true,
    }),
  ]);

  const vector = await embedText(input.searchText);

  await client.upsert(QDRANT_COLLECTIONS.SERVICE_VECTORS, {
    wait: true,
    points: [
      {
        id: buildServicePointId(input.serviceId),
        vector,
        payload: {
          serviceId: input.serviceId,
          workspaceId: input.workspaceId,
          status: input.status,
          ...(input.categoryId ? { categoryId: input.categoryId } : {}),
        },
      },
    ],
  });
}

/**
 * Deletes a service's vector point from Qdrant `service_vectors`.
 */
export async function deleteServiceVector(
  workspaceId: string,
  serviceId: string
): Promise<void> {
  await ensureQdrantCollection(QDRANT_COLLECTIONS.SERVICE_VECTORS);
  const client = getQdrantClient();

  await client.delete(QDRANT_COLLECTIONS.SERVICE_VECTORS, {
    wait: true,
    filter: {
      must: [
        { key: "workspaceId", match: { value: workspaceId } },
        { key: "serviceId", match: { value: serviceId } },
      ],
    },
  });
}

/**
 * Searches Qdrant `service_vectors` and returns ordered matching service IDs.
 */
export async function searchServiceIds(
  workspaceId: string,
  query: string,
  options: { categoryId?: string; limit?: number } = {}
): Promise<string[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return [];
  }

  await ensureQdrantCollection(QDRANT_COLLECTIONS.SERVICE_VECTORS);
  const client = getQdrantClient();
  const vector = await embedText(trimmed);

  const must: Array<{ key: string; match: { value: string } }> = [
    { key: "workspaceId", match: { value: workspaceId } },
    { key: "status", match: { value: "ACTIVE" } },
  ];

  if (options.categoryId) {
    must.push({ key: "categoryId", match: { value: options.categoryId } });
  }

  const { points } = await client.query(QDRANT_COLLECTIONS.SERVICE_VECTORS, {
    query: vector,
    limit: options.limit ?? 10,
    filter: { must },
    with_payload: ["serviceId"],
  });

  return points
    .map((hit) => hit.payload?.serviceId)
    .filter((id): id is string => typeof id === "string" && id.length > 0);
}
