import mongoose, { type Document, Schema } from "mongoose";

export interface IHighlightProduct extends Document {
  _id: mongoose.Types.ObjectId;
  highlight_type_id: mongoose.Types.ObjectId;
  product_id: mongoose.Types.ObjectId;
  display_order: number;
  status: "active" | "inactive";
  created_at: Date;
  updated_at: Date;
}

const highlightProductSchema = new Schema<IHighlightProduct>(
  {
    highlight_type_id: {
      type: Schema.Types.ObjectId,
      ref: "HighlightProductType",
      required: [true, "Highlight type is required"],
    },
    product_id: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product is required"],
    },
    display_order: {
      type: Number,
      required: [true, "Display order is required"],
      min: [1, "Display order must be at least 1"],
    },
    status: {
      type: String,
      enum: {
        values: ["active", "inactive"],
        message: "Status must be either active or inactive",
      },
      default: "active",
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
highlightProductSchema.index({ highlight_type_id: 1 });
highlightProductSchema.index({ product_id: 1 });
highlightProductSchema.index({ display_order: 1 });
highlightProductSchema.index({ status: 1 });
highlightProductSchema.index({ created_at: -1 });

// Ensure unique combination of highlight_type_id and product_id
highlightProductSchema.index(
  { highlight_type_id: 1, product_id: 1 },
  { unique: true }
);

// Ensure unique display order within each highlight type
highlightProductSchema.index(
  { highlight_type_id: 1, display_order: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "active" },
  }
);

// Prevent duplicate model compilation
export const HighlightProductModel =
  mongoose.models.HighlightProduct ||
  mongoose.model<IHighlightProduct>("HighlightProduct", highlightProductSchema);
