import mongoose, { Schema } from "mongoose";
import { ICampaign } from "../types/campaign.types";

const campaignSchema = new Schema<ICampaign>(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [2, "Title must be at least 2 characters long"],
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: function (images: string[]) {
          return images.length >= 1;
        },
        message: "At least one image is required",
      },
    },
    is_show_home_page: {
      type: Boolean,
      default: false,
    },
    ending_date: {
      type: Date,
      required: [true, "Campaign ending date is required"],
      validate: {
        validator: function (date: Date) {
          return date > new Date();
        },
        message: "Campaign ending date must be in the future",
      },
    },
    product_variants: {
      type: [Schema.Types.ObjectId],
      ref: "ProductVariant",
      default: [],
      validate: {
        validator: function (variants: mongoose.Types.ObjectId[]) {
          return variants.length >= 1;
        },
        message: "At least one product variant is required",
      },
    },
    status: {
      type: String,
      enum: {
        values: ["active", "inactive", "expired"],
        message: "Status must be either active, inactive, or expired",
      },
      default: "active",
    },
    // Tracking fields
    views: {
      type: Number,
      default: 0,
      min: [0, "Views cannot be negative"],
    },
    clicks: {
      type: Number,
      default: 0,
      min: [0, "Clicks cannot be negative"],
    },
    conversion_count: {
      type: Number,
      default: 0,
      min: [0, "Conversion count cannot be negative"],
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
campaignSchema.index({ title: 1 });
campaignSchema.index({ status: 1 });
campaignSchema.index({ created_at: -1 });
campaignSchema.index({ ending_date: 1 });
campaignSchema.index({ is_show_home_page: 1 });
campaignSchema.index({ product_variants: 1 });
campaignSchema.index({ title: "text", description: "text" });

// Prevent duplicate model compilation
export const CampaignModel =
  mongoose.models.Campaign ||
  mongoose.model<ICampaign>("Campaign", campaignSchema);
