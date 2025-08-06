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
    photo: {
      type: String,
      trim: true,
    },
    cover_photo: {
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
campaignSchema.index({ title: 1 });
campaignSchema.index({ status: 1 });
campaignSchema.index({ created_at: -1 });
campaignSchema.index({ title: "text", description: "text" });

// Prevent duplicate model compilation
export const CampaignModel =
  mongoose.models.Campaign ||
  mongoose.model<ICampaign>("Campaign", campaignSchema);
