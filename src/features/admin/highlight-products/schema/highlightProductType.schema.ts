import mongoose, { type Document, Schema } from "mongoose";

export interface IHighlightProductType extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  title_color: string;
  display_order: number;
  status: "active" | "inactive";
  max_products: number;
  created_at: Date;
  updated_at: Date;
}

const highlightProductTypeSchema = new Schema<IHighlightProductType>(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [2, "Title must be at least 2 characters long"],
      maxlength: [100, "Title cannot exceed 100 characters"],
    },
    title_color: {
      type: String,
      required: [true, "Title color is required"],
      match: [
        /^text-(red|blue|green|yellow|purple|pink|indigo|gray|black|white)-(100|200|300|400|500|600|700|800|900)$/,
        "Title color must be a valid Tailwind CSS text color class",
      ],
      default: "text-blue-600",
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
    max_products: {
      type: Number,
      required: [true, "Max products is required"],
      min: [1, "Max products must be at least 1"],
      max: [10, "Max products cannot exceed 10"],
      default: 3,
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
highlightProductTypeSchema.index({ title: 1 });
highlightProductTypeSchema.index({ display_order: 1 });
highlightProductTypeSchema.index({ status: 1 });
highlightProductTypeSchema.index({ created_at: -1 });

// Ensure unique display order for active types
highlightProductTypeSchema.index(
  { display_order: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "active" },
  }
);

// Prevent duplicate model compilation
export const HighlightProductTypeModel =
  mongoose.models.HighlightProductType ||
  mongoose.model<IHighlightProductType>(
    "HighlightProductType",
    highlightProductTypeSchema
  );
