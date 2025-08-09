import mongoose, { type Document, Schema } from "mongoose";

export interface IVariantAttribute extends Document {
  _id: mongoose.Types.ObjectId;
  variant_id: mongoose.Types.ObjectId;
  attribute_name: mongoose.Types.ObjectId;
  attribute_value: mongoose.Types.ObjectId;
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
    attribute_name: {
      type: Schema.Types.ObjectId,
      ref: "Attribute",
      required: [true, "Attribute name is required"],
    },
    attribute_value: {
      type: Schema.Types.ObjectId,
      ref: "AttributeItem",
      required: [true, "Attribute value is required"],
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
variantAttributeSchema.index({ attribute_name: 1 });
variantAttributeSchema.index({ attribute_value: 1 });
variantAttributeSchema.index(
  { variant_id: 1, attribute_name: 1 },
  { unique: true }
);
variantAttributeSchema.index({ created_at: -1 });

// Prevent duplicate model compilation
export const VariantAttributeModel =
  mongoose.models.VariantAttribute ||
  mongoose.model<IVariantAttribute>("VariantAttribute", variantAttributeSchema);
