import mongoose, { Schema } from "mongoose";
import { IBrand } from "../types/brands.types";

const brandSchema = new Schema<IBrand>(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [2, "Title must be at least 2 characters long"],
      maxlength: [100, "Title cannot exceed 100 characters"],
    },
    slug: {
      type: String,
      required: [true, "Slug is required"],
      unique: true,
      trim: true,
      lowercase: true,
      minlength: [2, "Slug must be at least 2 characters long"],
      maxlength: [100, "Slug cannot exceed 100 characters"],
    },
    translation: {
      type: String,
      trim: true,
      maxlength: [100, "Translation cannot exceed 100 characters"],
    },
    priority: {
      type: Number,
      required: [true, "Priority is required"],
      min: [0, "Priority must be at least 0"],
      default: 0,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [5000, "Description cannot exceed 5000 characters"],
    },
    image: {
      type: String,
      trim: true,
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
brandSchema.index({ title: 1 });
brandSchema.index({ slug: 1 }, { unique: true });
brandSchema.index({ status: 1 });
brandSchema.index({ priority: -1 });
brandSchema.index({ created_at: -1 });

// Prevent duplicate model compilation
export const BrandModel =
  mongoose.models.Brand || mongoose.model<IBrand>("Brand", brandSchema);
