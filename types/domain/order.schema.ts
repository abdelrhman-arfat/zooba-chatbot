import { z } from "zod";

export const orderStatusSchema = z.enum([
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
]);
export type OrderStatusInput = z.infer<typeof orderStatusSchema>;

export const paymentStatusSchema = z.enum([
  "UNPAID",
  "PENDING",
  "PAID",
  "FAILED",
]);
export type PaymentStatusInput = z.infer<typeof paymentStatusSchema>;

export const orderItemKindSchema = z.enum(["PRODUCT", "SERVICE"]);
export type OrderItemKind = z.infer<typeof orderItemKindSchema>;

export const orderDraftStateSchema = z.enum([
  "NO_ORDER",
  "COLLECTING_ITEMS",
  "COLLECTING_CUSTOMER_DATA",
  "COLLECTING_ADDRESS",
  "REVIEWING_ORDER",
  "WAITING_CONFIRMATION",
  "CREATED",
  "CANCELLED",
]);
export type OrderDraftState = z.infer<typeof orderDraftStateSchema>;

export const orderDraftItemSchema = z
  .object({
    itemType: orderItemKindSchema.default("PRODUCT"),
    productId: z.string().trim().min(1).optional(),
    serviceId: z.string().trim().min(1).optional(),
    variantName: z.string().trim().min(1).optional(),
    quantity: z.number().int().min(1).max(999).default(1),
  })
  .refine(
    (item) =>
      (item.itemType === "PRODUCT" && Boolean(item.productId)) ||
      (item.itemType === "SERVICE" && Boolean(item.serviceId)),
    {
      message: "Either productId (for PRODUCT) or serviceId (for SERVICE) is required",
    }
  );
export type OrderDraftItemInput = z.infer<typeof orderDraftItemSchema>;

export const customerInputSchema = z.object({
  name: z.string().trim().min(1, "Customer name is required"),
  phone: z.string().trim().min(3, "Customer phone is required"),
  email: z.string().trim().email().optional(),
  address: z.string().trim().min(1).optional(),
  city: z.string().trim().min(1).optional(),
});
export type CustomerInput = z.infer<typeof customerInputSchema>;

export const orderListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  status: orderStatusSchema.optional(),
  paymentStatus: paymentStatusSchema.optional(),
  q: z.string().trim().optional(),
  from: z.string().trim().optional(),
  to: z.string().trim().optional(),
});
export type OrderListQuery = z.infer<typeof orderListQuerySchema>;

export const orderStatusPatchSchema = z.object({
  status: orderStatusSchema,
});

export const customerListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  q: z.string().trim().optional(),
});
export type CustomerListQuery = z.infer<typeof customerListQuerySchema>;

export const paymentCallbackSchema = z.object({
  orderIdOrNumber: z.string().trim().min(1),
  token: z.string().trim().min(1).optional(),
  status: z.enum(["PAID", "FAILED"]).default("PAID"),
});
export type PaymentCallbackInput = z.infer<typeof paymentCallbackSchema>;
