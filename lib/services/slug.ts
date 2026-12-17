import { randomBytes } from "node:crypto";
import type { Model } from "mongoose";

/**
 * Converts a display name into a URL-safe slug, with fallback for non-Latin names.
 */
export function slugifyName(name: string): string {
  const ascii = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return ascii || `item-${randomBytes(3).toString("hex")}`;
}

/**
 * Generates a workspace-unique slug for a Mongoose model.
 */
export async function generateUniqueSlug(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  model: Model<any>,
  workspaceId: string,
  name: string,
  excludeId?: string
): Promise<string> {
  const base = slugifyName(name);
  let candidate = base;

  for (let attempt = 0; attempt < 5; attempt++) {
    const query: Record<string, unknown> = { workspaceId, slug: candidate };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }
    const exists = await model.exists(query);
    if (!exists) {
      return candidate;
    }
    candidate = `${base}-${randomBytes(2).toString("hex")}`;
  }

  return `${base}-${Date.now().toString(36)}`;
}
