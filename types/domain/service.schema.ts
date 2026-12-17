import { z } from "zod";

export const servicePricingTypeSchema = z.enum([
  "FIXED",
  "STARTING_FROM",
  "CUSTOM_QUOTE",
]);

export const serviceStatusSchema = z.enum(["ACTIVE", "INACTIVE"]);

const serviceBaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Service name is required")
    .max(160, "Service name must be 160 characters or less"),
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
  pricingType: servicePricingTypeSchema.default("FIXED"),
  basePrice: z.number().min(0, "Base price must be 0 or greater").optional(),
  currency: z
    .string()
    .trim()
    .min(1, "Currency is required")
    .max(10)
    .default("USD"),
  durationEstimate: z.string().trim().max(120).optional(),
  categoryId: z.string().trim().optional(),
  status: serviceStatusSchema.default("ACTIVE"),
  deliverables: z.array(z.string().trim().min(1)).default([]),
  requirements: z.array(z.string().trim().min(1)).default([]),
  imageUrl: z
    .string()
    .trim()
    .url("Image URL must be a valid URL")
    .optional()
    .or(z.literal("")),
});

export const serviceInputSchema = serviceBaseSchema.superRefine((data, ctx) => {
  if (
    (data.pricingType === "FIXED" || data.pricingType === "STARTING_FROM") &&
    (data.basePrice === undefined || Number.isNaN(data.basePrice))
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["basePrice"],
      message: "Base price is required for fixed and starting-from pricing",
    });
  }
});

export type ServiceInput = z.infer<typeof serviceInputSchema>;

export const servicePatchSchema = serviceBaseSchema.partial();

export type ServicePatchInput = z.infer<typeof servicePatchSchema>;
