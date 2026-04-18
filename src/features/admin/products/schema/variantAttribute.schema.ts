import mongoose, { type Document, Schema } from "mongoose";

export interface IVariantAttribute extends Document {
  _id: mongoose.Types.ObjectId;
  variant_id: mongoose.Types.ObjectId;
  attribute_id: mongoose.Types.ObjectId;
  attribute_item_id: mongoose.Types.ObjectId;
  created_at: Date;
  updated_at: Date;
}

const variantAttributeSchema = new Schema<IVariantAttribute>(
  {
    variant_id: {
      type: Schema.Types.ObjectId,
      ref: "ProductVariant",
      required: [true, "Variant ID is required"],
    },
    attribute_id: {
      type: Schema.Types.ObjectId,
      ref: "Attribute",
      required: [true, "Attribute ID is required"],
    },
    attribute_item_id: {
      type: Schema.Types.ObjectId,
      ref: "AttributeItem",
      required: [true, "Attribute item ID is required"],
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: {
      virtuals: true,
    },
  }
);

// Indexes
variantAttributeSchema.index({ variant_id: 1 });
variantAttributeSchema.index({ attribute_id: 1 });
variantAttributeSchema.index({ attribute_item_id: 1 });
// Remove the unique constraint that prevents multiple attributes per variant
// variantAttributeSchema.index(
//   { variant_id: 1, attribute_id: 1 },
//   { unique: true }
// );
// Instead, add a compound unique constraint to prevent duplicate attribute assignments
variantAttributeSchema.index(
  { variant_id: 1, attribute_id: 1, attribute_item_id: 1 },
  { unique: true }
);
variantAttributeSchema.index({ created_at: -1 });

// Prevent duplicate model compilation
export const VariantAttributeModel =
  mongoose.models.VariantAttribute ||
  mongoose.model<IVariantAttribute>("VariantAttribute", variantAttributeSchema);
