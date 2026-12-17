import { Schema, model, models, type Document, type Model, type Types } from "mongoose";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type PaymentStatus = "UNPAID" | "PENDING" | "PAID" | "FAILED";

export type OrderItemType = "PRODUCT" | "SERVICE";

export interface IOrderItem {
  itemType?: OrderItemType;
  productId?: Types.ObjectId;
  serviceId?: Types.ObjectId;
  sku?: string;
  name: string;
  variantName?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface IOrderCustomerSnapshot {
  name: string;
  phone: string;
  email?: string;
}

export interface IOrder {
  workspaceId: Types.ObjectId;
  customerId: Types.ObjectId;
  orderNumber: string;
  idempotencyKey?: string;
  items: IOrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  currency: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentUrl?: string;
  paidAt?: Date;
  customerSnapshot: IOrderCustomerSnapshot;
  shippingAddress: Record<string, unknown>;
  source: string;
  chatSessionId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderDocument extends IOrder, Document {}

const orderItemSchema = new Schema<IOrderItem>(
  {
    itemType: { type: String, enum: ["PRODUCT", "SERVICE"], default: "PRODUCT" },
    productId: { type: Schema.Types.ObjectId, ref: "Product" },
    serviceId: { type: Schema.Types.ObjectId, ref: "Service" },
    sku: { type: String, trim: true },
    name: { type: String, required: true },
    variantName: { type: String },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new Schema<OrderDocument>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: "Customer", required: true },
    orderNumber: { type: String, required: true, trim: true },
    idempotencyKey: { type: String, trim: true },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "USD", required: true },
    status: {
      type: String,
      enum: ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"],
      default: "PENDING",
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ["UNPAID", "PENDING", "PAID", "FAILED"],
      default: "UNPAID",
      required: true,
    },
    paymentUrl: { type: String },
    paidAt: { type: Date },
    customerSnapshot: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      email: { type: String },
    },
    shippingAddress: { type: Schema.Types.Mixed, required: true },
    source: { type: String, default: "agent", required: true },
    chatSessionId: { type: Schema.Types.ObjectId, ref: "ChatSession" },
  },
  { timestamps: true, collection: "orders" }
);

orderSchema.index({ workspaceId: 1, createdAt: -1 });
orderSchema.index({ workspaceId: 1, orderNumber: 1 }, { unique: true });
orderSchema.index({ workspaceId: 1, idempotencyKey: 1 }, { unique: true, sparse: true });

export const OrderModel: Model<OrderDocument> =
  models.Order || model<OrderDocument>("Order", orderSchema);
