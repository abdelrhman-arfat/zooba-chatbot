import type { Job } from "bullmq";
import { CategoryModel } from "@/lib/db/models/category.model";
import { ServiceModel } from "@/lib/db/models/service.model";
import type { ServiceEmbedJobPayload } from "@/lib/queue/jobs/service.jobs";
import {
  buildServiceSearchText,
  upsertServiceVector,
} from "@/lib/vector/service-vectors";

/**
 * Loads a service + optional category from MongoDB, builds search text,
 * embeds it, and upserts the vector into Qdrant `service_vectors`.
 */
export async function processServiceEmbedJob(
  job: Job<ServiceEmbedJobPayload>
): Promise<{ embedded: boolean }> {
  const { workspaceId, serviceId } = job.data;

  const service = await ServiceModel.findOne({ _id: serviceId, workspaceId });
  if (!service) {
    return { embedded: false };
  }

  const category = service.categoryId
    ? await CategoryModel.findById(service.categoryId).select("name")
    : null;

  const searchText = buildServiceSearchText({
    name: service.name,
    categoryName: category?.name,
    shortDescription: service.shortDescription,
    description: service.description,
    pricingType: service.pricingType,
    basePrice: service.basePrice,
    currency: service.currency,
    durationEstimate: service.durationEstimate,
    deliverables: service.deliverables,
    requirements: service.requirements,
  });

  await upsertServiceVector({
    workspaceId,
    serviceId,
    categoryId: service.categoryId ? String(service.categoryId) : undefined,
    status: service.status,
    searchText,
  });

  return { embedded: true };
}
