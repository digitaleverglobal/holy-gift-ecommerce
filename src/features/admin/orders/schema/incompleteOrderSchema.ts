// models/IncompleteOrder.ts
import mongoose, { Model, Schema, Document, Types } from "mongoose";
import { incompleteOrderStatusEnums } from "../../order-management/incomplete-order/utils/constants";
import { IIncompleteOrderDoc } from "./incompleteOrderInterfaces";

const IncompleteOrderSchema = new Schema<IIncompleteOrderDoc>(
  {
    unit_price: {
      type: Number,
      required: true,
      default: 1,
    },
    customer: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
    },
    product_variant_id: {
      type: Schema.Types.ObjectId,
      ref: "ProductVariant",
      required: true,
    },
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
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      trim: true,
    },
    thana: {
      type: String,
      trim: true,
    },
    user_ip: {
      type: String,
      trim: true,
    },
    user_agent: {
      type: String,
      trim: true,
    },
    order_source: {
      type: Schema.Types.ObjectId,
      ref: "OrderSource",
    },
    assign_to: {
      type: Schema.Types.ObjectId,
      ref: "Admins", // Changed to "Admin" for consistency
      default: null,
    },
    status: {
      type: String,
      enum: incompleteOrderStatusEnums,
      default: "new",
    },
  },
  {
    timestamps: true,
  }
);

// Virtual for notes
IncompleteOrderSchema.virtual("notes", {
  ref: "IncompleteOrderNote",
  localField: "_id",
  foreignField: "incomplete_order",
});

// Enable virtuals
IncompleteOrderSchema.set("toJSON", { virtuals: true });
IncompleteOrderSchema.set("toObject", { virtuals: true });

// TTL index
IncompleteOrderSchema.index(
  { createdAt: 1 },
  {
    expireAfterSeconds: 60 * 60 * 24 * 90,
  }
);

// Incomplete Orders have no invoice/order-number field - phone is the
// closest thing to an identifier, and it's what the navbar quick-search
// fallback (and the incomplete-orders list search) filters on.
IncompleteOrderSchema.index({ phone: 1 });

export const IncompleteOrderModel: Model<IIncompleteOrderDoc> =
  mongoose.models.IncompleteOrder ||
  mongoose.model<IIncompleteOrderDoc>("IncompleteOrder", IncompleteOrderSchema);
