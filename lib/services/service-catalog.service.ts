import mongoose from "mongoose";
import { connectDatabase } from "@/lib/db/client";
import { CategoryModel } from "@/lib/db/models/category.model";
import {
  ServiceModel,
  type ServiceDocument,
  type ServicePricingType,
  type ServiceStatus,
} from "@/lib/db/models/service.model";
import { clampPagination } from "@/lib/db/pagination";
import {
  enqueueServiceDeleteVector,
  enqueueServiceEmbed,
} from "@/lib/queue/jobs/service.jobs";
import { generateUniqueSlug } from "@/lib/services/slug";
import { searchServiceIds } from "@/lib/vector/service-vectors";
import type {
  ServiceInput,
  ServicePatchInput,
} from "@/types/domain/service.schema";

export interface SerializedService {
  id: string;
  workspaceId: string;
  name: string;
  slug: string;
  shortDescription?: string;
  description?: string;
  pricingType: ServicePricingType;
  basePrice?: number;
  currency: string;
  durationEstimate?: string;
  categoryId?: string;
  categoryName?: string;
  status: ServiceStatus;
  deliverables: string[];
  requirements: string[];
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export function serializeService(
  doc: ServiceDocument,
  categoryName?: string
): SerializedService {
  return {
    id: String(doc._id),
    workspaceId: String(doc.workspaceId),
    name: doc.name,
    slug: doc.slug,
    ...(doc.shortDescription ? { shortDescription: doc.shortDescription } : {}),
    ...(doc.description ? { description: doc.description } : {}),
    pricingType: doc.pricingType,
    ...(doc.basePrice !== undefined ? { basePrice: doc.basePrice } : {}),
    currency: doc.currency,
    ...(doc.durationEstimate ? { durationEstimate: doc.durationEstimate } : {}),
    ...(doc.categoryId ? { categoryId: String(doc.categoryId) } : {}),
    ...(categoryName ? { categoryName } : {}),
    status: doc.status,
    deliverables: doc.deliverables ?? [],
    requirements: doc.requirements ?? [],
    ...(doc.imageUrl ? { imageUrl: doc.imageUrl } : {}),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

async function loadCategoryNameMap(
  workspaceId: string
): Promise<Map<string, string>> {
  const categories = await CategoryModel.find({ workspaceId }).select("name");
  return new Map(categories.map((cat) => [String(cat._id), cat.name]));
}

function didServiceSearchFieldsChange(
  existing: ServiceDocument,
  patch: ServicePatchInput
): boolean {
  if (patch.name !== undefined && patch.name !== existing.name) return true;
  if (
    patch.shortDescription !== undefined &&
    patch.shortDescription !== (existing.shortDescription ?? "")
  ) {
    return true;
  }
  if (
    patch.description !== undefined &&
    patch.description !== (existing.description ?? "")
  ) {
    return true;
  }
  if (
    patch.categoryId !== undefined &&
    (patch.categoryId || undefined) !==
      (existing.categoryId ? String(existing.categoryId) : undefined)
  ) {
    return true;
  }
  if (patch.pricingType !== undefined && patch.pricingType !== existing.pricingType) {
    return true;
  }
  if (patch.status !== undefined && patch.status !== existing.status) {
    return true;
  }
  if (
    patch.deliverables !== undefined &&
    JSON.stringify(patch.deliverables) !== JSON.stringify(existing.deliverables ?? [])
  ) {
    return true;
  }
  if (
    patch.requirements !== undefined &&
    JSON.stringify(patch.requirements) !== JSON.stringify(existing.requirements ?? [])
  ) {
    return true;
  }
  return false;
}

/**
 * Lists paginated services for a workspace with optional search, category, pricingType, and status filters.
 */
export async function listServices(input: {
  workspaceId: string;
  search?: string;
  categoryId?: string;
  pricingType?: ServicePricingType;
  status?: ServiceStatus;
  page?: number;
  limit?: number;
}): Promise<{
  items: SerializedService[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  await connectDatabase();

  const { page, limit, skip } = clampPagination(input.page, input.limit);
  const filter: Record<string, unknown> = { workspaceId: input.workspaceId };

  if (input.status) filter.status = input.status;
  if (input.pricingType) filter.pricingType = input.pricingType;
  if (input.categoryId && mongoose.Types.ObjectId.isValid(input.categoryId)) {
    filter.categoryId = input.categoryId;
  }
  if (input.search?.trim()) {
    const escaped = input.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { name: { $regex: escaped, $options: "i" } },
      { shortDescription: { $regex: escaped, $options: "i" } },
    ];
  }

  const [docs, total, categoryMap] = await Promise.all([
    ServiceModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ServiceModel.countDocuments(filter),
    loadCategoryNameMap(input.workspaceId),
  ]);

  return {
    items: docs.map((doc) =>
      serializeService(
        doc,
        doc.categoryId ? categoryMap.get(String(doc.categoryId)) : undefined
      )
    ),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

/**
 * Returns a single service by ID.
 */
export async function getServiceById(
  workspaceId: string,
  serviceId: string
): Promise<SerializedService | null> {
  if (!mongoose.Types.ObjectId.isValid(serviceId)) {
    return null;
  }

  await connectDatabase();
  const doc = await ServiceModel.findOne({ _id: serviceId, workspaceId });
  if (!doc) {
    return null;
  }

  const category = doc.categoryId
    ? await CategoryModel.findById(doc.categoryId).select("name")
    : null;
  return serializeService(doc, category?.name);
}

/**
 * Returns an active service by MongoDB ID or slug within a workspace.
 */
export async function getServiceByIdOrSlug(
  workspaceId: string,
  serviceIdOrSlug: string
): Promise<SerializedService | null> {
  const key = serviceIdOrSlug.trim();
  if (!key) {
    return null;
  }

  await connectDatabase();
  const doc = mongoose.Types.ObjectId.isValid(key)
    ? await ServiceModel.findOne({ _id: key, workspaceId, status: "ACTIVE" })
    : await ServiceModel.findOne({ slug: key, workspaceId, status: "ACTIVE" });
  if (!doc) {
    return null;
  }

  const category = doc.categoryId
    ? await CategoryModel.findById(doc.categoryId).select("name")
    : null;
  return serializeService(doc, category?.name);
}

/**
 * Creates a service in MongoDB and enqueues `service.embed`.
 */
export async function createService(
  workspaceId: string,
  input: ServiceInput
): Promise<SerializedService> {
  await connectDatabase();
  const slug = await generateUniqueSlug(ServiceModel, workspaceId, input.name);

  const doc = await ServiceModel.create({
    workspaceId,
    name: input.name,
    slug,
    shortDescription: input.shortDescription || undefined,
    description: input.description || undefined,
    pricingType: input.pricingType,
    basePrice:
      input.pricingType === "CUSTOM_QUOTE" ? undefined : input.basePrice,
    currency: input.currency,
    durationEstimate: input.durationEstimate || undefined,
    categoryId:
      input.categoryId && mongoose.Types.ObjectId.isValid(input.categoryId)
        ? input.categoryId
        : undefined,
    status: input.status,
    deliverables: input.deliverables,
    requirements: input.requirements,
    imageUrl: input.imageUrl || undefined,
  });

  await enqueueServiceEmbed({ workspaceId, serviceId: String(doc._id) });

  const category = doc.categoryId
    ? await CategoryModel.findById(doc.categoryId).select("name")
    : null;
  return serializeService(doc, category?.name);
}

/**
 * Updates a service and re-enqueues `service.embed` when searchable fields change.
 */
export async function updateService(
  workspaceId: string,
  serviceId: string,
  patch: ServicePatchInput
): Promise<SerializedService | null> {
  if (!mongoose.Types.ObjectId.isValid(serviceId)) {
    return null;
  }

  await connectDatabase();
  const existing = await ServiceModel.findOne({ _id: serviceId, workspaceId });
  if (!existing) {
    return null;
  }

  const shouldReembed = didServiceSearchFieldsChange(existing, patch);

  if (patch.name !== undefined && patch.name !== existing.name) {
    existing.name = patch.name;
    existing.slug = await generateUniqueSlug(
      ServiceModel,
      workspaceId,
      patch.name,
      serviceId
    );
  }
  if (patch.shortDescription !== undefined) {
    existing.shortDescription = patch.shortDescription || undefined;
  }
  if (patch.description !== undefined) {
    existing.description = patch.description || undefined;
  }
  if (patch.pricingType !== undefined) {
    existing.pricingType = patch.pricingType;
    if (patch.pricingType === "CUSTOM_QUOTE") {
      existing.basePrice = undefined;
    }
  }
  if (patch.basePrice !== undefined && existing.pricingType !== "CUSTOM_QUOTE") {
    existing.basePrice = patch.basePrice;
  }
  if (patch.currency !== undefined) existing.currency = patch.currency;
  if (patch.durationEstimate !== undefined) {
    existing.durationEstimate = patch.durationEstimate || undefined;
  }
  if (patch.categoryId !== undefined) {
    existing.categoryId =
      patch.categoryId && mongoose.Types.ObjectId.isValid(patch.categoryId)
        ? new mongoose.Types.ObjectId(patch.categoryId)
        : undefined;
  }
  if (patch.status !== undefined) existing.status = patch.status;
  if (patch.deliverables !== undefined) existing.deliverables = patch.deliverables;
  if (patch.requirements !== undefined) existing.requirements = patch.requirements;
  if (patch.imageUrl !== undefined) {
    existing.imageUrl = patch.imageUrl || undefined;
  }

  await existing.save();

  if (shouldReembed) {
    await enqueueServiceEmbed({ workspaceId, serviceId });
  }

  const category = existing.categoryId
    ? await CategoryModel.findById(existing.categoryId).select("name")
    : null;
  return serializeService(existing, category?.name);
}

/**
 * Deletes a service from MongoDB and enqueues `service.delete_vector`.
 */
export async function deleteService(
  workspaceId: string,
  serviceId: string
): Promise<boolean> {
  if (!mongoose.Types.ObjectId.isValid(serviceId)) {
    return false;
  }

  await connectDatabase();
  const deleted = await ServiceModel.findOneAndDelete({
    _id: serviceId,
    workspaceId,
  });

  if (!deleted) {
    return false;
  }

  await enqueueServiceDeleteVector({ workspaceId, serviceId });
  return true;
}

/**
 * Semantic service search that hydrates live ACTIVE services from MongoDB in Qdrant relevance order.
 */
export async function searchServicesBySemantics(
  workspaceId: string,
  query: string,
  options: { categoryId?: string; limit?: number } = {}
): Promise<SerializedService[]> {
  const orderedIds = await searchServiceIds(workspaceId, query, options);
  if (orderedIds.length === 0) {
    return [];
  }

  await connectDatabase();
  const [docs, categoryMap] = await Promise.all([
    ServiceModel.find({
      _id: { $in: orderedIds },
      workspaceId,
      status: "ACTIVE",
    }),
    loadCategoryNameMap(workspaceId),
  ]);

  const docById = new Map(docs.map((doc) => [String(doc._id), doc]));
  return orderedIds
    .map((id) => docById.get(id))
    .filter((doc): doc is NonNullable<typeof doc> => Boolean(doc))
    .map((doc) =>
      serializeService(
        doc,
        doc.categoryId ? categoryMap.get(String(doc.categoryId)) : undefined
      )
    );
}
