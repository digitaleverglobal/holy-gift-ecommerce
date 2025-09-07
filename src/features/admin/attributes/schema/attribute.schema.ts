import mongoose, { type Document, Schema } from "mongoose";
import { IAttribute } from "../types/attribute.types";

const attributeSchema = new Schema<IAttribute>(
  {
    attribute_name: {
      type: String,
      required: [true, "Attribute name is required"],
      unique: true,
      trim: true,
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
// attributeSchema.index({ name: 1 });

// Prevent duplicate model compilation
export const AttributeModel =
  mongoose.models.Attribute ||
  mongoose.model<IAttribute>("Attribute", attributeSchema);
