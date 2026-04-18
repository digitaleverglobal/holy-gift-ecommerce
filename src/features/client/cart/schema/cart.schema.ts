import mongoose, { type Document, Schema } from "mongoose";

export interface ICartItem {
  product_variant_id: mongoose.Types.ObjectId;
  product_id: mongoose.Types.ObjectId;
  quantity: number;
  selected_attributes?: {
    attribute_id: mongoose.Types.ObjectId;
    attribute_item_id: mongoose.Types.ObjectId;
  }[];
}

export interface ICart extends Document {
  _id: mongoose.Types.ObjectId;
  customer_id?: mongoose.Types.ObjectId; // Optional for logged-in users
  session_id?: string; // For non-logged-in users
  items: ICartItem[];
  created_at: Date;
  updated_at: Date;
}

const cartItemSchema = new Schema<ICartItem>({
  product_variant_id: {
    type: Schema.Types.ObjectId,
    ref: "ProductVariant",
    required: true,
  },
  product_id: {
    type: Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    default: 1,
  },
  selected_attributes: [
    {
      attribute_id: {
        type: Schema.Types.ObjectId,
        ref: "Attribute",
      },
      attribute_item_id: {
        type: Schema.Types.ObjectId,
        ref: "AttributeItem",
      },
    },
  ],
});

const cartSchema = new Schema<ICart>(
  {
    customer_id: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: false,
    },
    session_id: {
      type: String,
      required: false,
    },
    items: {
      type: [cartItemSchema],
      default: [],
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  },
);

// Indexes
cartSchema.index({ customer_id: 1 });
cartSchema.index({ session_id: 1 });
cartSchema.index({ updated_at: -1 });

// Prevent duplicate model compilation
export const CartModel =
  mongoose.models.Cart || mongoose.model<ICart>("Cart", cartSchema);
