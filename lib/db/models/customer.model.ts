import { Schema, model, models, type Document, type Model, type Types } from "mongoose";

export interface ICustomerAddress {
  label?: string;
  street: string;
  city: string;
  country?: string;
  postalCode?: string;
}

export interface ICustomer {
  workspaceId: Types.ObjectId;
  name: string;
  phone: string;
  email?: string;
  addresses: ICustomerAddress[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerDocument extends ICustomer, Document {}

const customerAddressSchema = new Schema<ICustomerAddress>(
  {
    label: { type: String, trim: true },
    street: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    country: { type: String, trim: true },
    postalCode: { type: String, trim: true },
  },
  { _id: false }
);

const customerSchema = new Schema<CustomerDocument>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    addresses: { type: [customerAddressSchema], default: [] },
  },
  { timestamps: true, collection: "customers" }
);

customerSchema.index({ workspaceId: 1, phone: 1 });

export const CustomerModel: Model<CustomerDocument> =
  models.Customer || model<CustomerDocument>("Customer", customerSchema);
