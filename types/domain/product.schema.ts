import { z } from "zod";

export const categoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Category name is required")
    .max(100, "Category name must be 100 characters or less"),
  description: z
    .string()
    .trim()
    .max(500, "Description must be 500 characters or less")
    .optional(),
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;

export const productVariantSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Variant name is required")
    .max(120, "Variant name must be 120 characters or less"),
  sku: z.string().trim().max(80).optional(),
  price: z.number().min(0, "Variant price must be 0 or greater").optional(),
  attributes: z.record(z.string().trim().min(1), z.string().trim()).optional(),
});

export type ProductVariantInput = z.infer<typeof productVariantSchema>;

export const productStatusSchema = z.enum(["ACTIVE", "INACTIVE"]);

export const productInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Product name is required")
    .max(160, "Product name must be 160 characters or less"),
  shortDescription: z
    .string()
    .trim()
    .max(300, "Short description must be 300 characters or less")
    .optional(),
  description: z
    .string()
    .trim()
    .max(5000, "Description must be 5000 characters or less")
    .optional(),
  price: z.number().min(0, "Price must be 0 or greater"),
  currency: z
    .string()
    .trim()
    .min(1, "Currency is required")
    .max(10)
    .default("USD"),
  sku: z.string().trim().max(80).optional(),
  categoryId: z.string().trim().optional(),
  status: productStatusSchema.default("ACTIVE"),
  variants: z.array(productVariantSchema).default([]),
  imageUrl: z
    .string()
    .trim()
    .url("Image URL must be a valid URL")
    .optional()
    .or(z.literal("")),
});

export type ProductInput = z.infer<typeof productInputSchema>;

export const productPatchSchema = productInputSchema.partial();

export type ProductPatchInput = z.infer<typeof productPatchSchema>;
