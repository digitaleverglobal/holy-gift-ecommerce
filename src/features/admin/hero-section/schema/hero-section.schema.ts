import mongoose, { Schema } from "mongoose";
import { IHeroSection } from "../types/hero-section.types";

const heroSectionSchema = new Schema<IHeroSection>(
  {
    banner_image: {
      type: String,
      required: [true, "Banner image is required"],
      trim: true,
    },
    feature_product_1: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: false,
    },
    feature_product_2: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: false,
    },
    feature_product_3: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: false,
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
heroSectionSchema.index({ status: 1 });
heroSectionSchema.index({ created_at: -1 });
heroSectionSchema.index({ feature_product_1: 1 });
heroSectionSchema.index({ feature_product_2: 1 });
heroSectionSchema.index({ feature_product_3: 1 });

// Prevent duplicate model compilation
export const HeroSectionModel =
  mongoose.models.HeroSection ||
  mongoose.model<IHeroSection>("HeroSection", heroSectionSchema);
