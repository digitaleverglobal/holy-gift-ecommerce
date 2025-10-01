// import mongoose, { Schema, Document, Model } from "mongoose";
// import { ICustomerDoc } from "../../customer/types/customerType";
// import { IAdmin } from "../../admins/types/admin.types";
// import { incompleteOrderStatusEnums } from "../../order-management/incomplete-order/utils/constants";

import mongoose, { Model, Schema } from "mongoose";
import { ICustomerDoc } from "../../customer/types/customerType";
import { IAdmin } from "../../admins/types/admin.types";
import { incompleteOrderStatusEnums } from "../../order-management/incomplete-order/utils/constants";
import { IProduct } from "../../products/schema/product.schema";
import { IIncompleteOrderDoc } from "./incompleteOrderInterfaces";

// // Incomplete Item Schema (embedded, lighter than OrderItem)
// export interface IIncompleteItemDoc extends Document {
//   product_variant_id: mongoose.Types.ObjectId;
//   quantity: number;
//   unit_price: number;
//   subtotal: number;
// }
// const IncompleteItemSchema = new Schema<IIncompleteItemDoc>(
//   {
//     product_variant_id: {
//       type: Schema.Types.ObjectId,
//       ref: "ProductVariant",
//       required: true,
//     },
//     quantity: { type: Number, required: true, min: 1 },
//     unit_price: { type: Number, required: true, min: 0 },
//     subtotal: { type: Number, required: true, min: 0 },
//   },
//   { _id: false } // keep it embedded
// );

// export interface IIncompleteOrderDoc extends Document {
//   _id: mongoose.Types.ObjectId;
//   customer?: mongoose.Types.ObjectId | ICustomerDoc;
//   assign_to: mongoose.Types.ObjectId | IAdmin | null;
//   phone: string;
//   items: IIncompleteItemDoc[];
//   delivery_option?: string;
//   payment_method?: string;
//   address?: string;
//   district?: string;
//   user_ip?: string;
//   notes?: string;
//   status: "pending" | "deleted" | "confirmed" | "reject" | "contacted" | "new";
//   createdAt: Date;
//   updatedAt: Date;
// }

// const IncompleteOrderSchema = new Schema<IIncompleteOrderDoc>(
//   {
//     customer: { type: Schema.Types.ObjectId, ref: "Customer" },
//     phone: { type: String, required: true, trim: true },
//     items: { type: [IncompleteItemSchema], required: true },
//     delivery_option: { type: String, trim: true },
//     payment_method: { type: String, trim: true },
//     address: { type: String, trim: true },
//     district: { type: String, trim: true },
//     user_ip: { type: String, trim: true },
//     notes: { type: String, trim: true },
//     assign_to: {
//       type: Schema.Types.ObjectId,
//       ref: "Admins",
//       required: true,
//       default: null,
//     },
//     status: {
//       type: String,
//       enum: incompleteOrderStatusEnums,
//       default: "new",
//       // index: true,
//     },
//   },
//   { timestamps: true }
// );
// // Auto-delete after 30 days
// IncompleteOrderSchema.index(
//   { createdAt: 1 }
//   // { expireAfterSeconds: 60 * 60 * 24 * 30 }
// );
// export const IncompleteOrderModel: Model<IIncompleteOrderDoc> =
//   mongoose.models.IncompleteOrder ||
//   mongoose.model<IIncompleteOrderDoc>("IncompleteOrder", IncompleteOrderSchema);

const IncompleteOrderSchema = new Schema<IIncompleteOrderDoc>(
  {
    unit_price: {
      type: Number,
      required: true,
      default: 1,
    },
    customer: { type: Schema.Types.ObjectId, ref: "Customer" },
    product_id: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    quantity: {
      type: Number,
      required: true,
      default: 1,
    },
    duplicate_phone: {
      type: Boolean,
      required: true,
      default: false,
    },
    duplicate_ip: {
      type: Boolean,
      required: true,
      default: false,
    },
    phone: { type: String, required: true, trim: true },
    address: { type: String, trim: true },
    user_ip: { type: String, trim: true },
    user_agent: { type: String, trim: true },
    notes: { type: String, trim: true },
    order_source: { default: "", type: String, trim: true },
    assign_to: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: true,
      default: null,
    },
    status: {
      type: String,
      enum: incompleteOrderStatusEnums,
      default: "new",
    },
  },
  { timestamps: true }
);
// Auto-delete after 30 days
IncompleteOrderSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 60 * 60 * 24 * 90 } // this will remove data after 90 days
);
export const IncompleteOrderModel: Model<IIncompleteOrderDoc> =
  mongoose.models.IncompleteOrder ||
  mongoose.model<IIncompleteOrderDoc>("IncompleteOrder", IncompleteOrderSchema);
