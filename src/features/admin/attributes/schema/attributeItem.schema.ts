import mongoose, { Schema } from "mongoose";
import { IAttributeItem } from "../types/attributeItem.types";

const attributeItemSchema = new Schema<IAttributeItem>(
  {
    item_name: {
      type: String,
      required: [true, "Attribute item is required"],
      unique: true,
      trim: true,
    },
    attribute_id: {
      type: Schema.Types.ObjectId, // <-- use Schema.Types.ObjectId
      required: [true, "Attribute ID is required"],
      ref: "Attribute",
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        delete (ret as any).__v;
        return ret;
      },
    },
  }
);

// Indexes
// attributeItemSchema.index({ item_name: 1 });

// Prevent duplicate model compilation
export const AttributeItemModel =
  mongoose.models.AttributeItem ||
  mongoose.model<IAttributeItem>("AttributeItem", attributeItemSchema);
