import mongoose, { Schema } from "mongoose";
import { ISocialLinkDocument } from "../types/social-links.types";

const socialLinkSchema = new Schema<ISocialLinkDocument>(
  {
    platform: {
      type: String,
      required: [true, "Platform is required"],
      enum: [
        "facebook",
        "twitter",
        "instagram",
        "youtube",
        "linkedin",
        "tiktok",
        "pinterest",
        "whatsapp",
        "telegram",
        "discord",
      ],
      trim: true,
    },
    url: {
      type: String,
      required: [true, "URL is required"],
      trim: true,
      validate: {
        validator: function (v: string) {
          // Basic URL validation
          const urlPattern =
            /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/;
          return urlPattern.test(v);
        },
        message: "Please enter a valid URL",
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    priority: {
      type: Number,
      default: 0,
      min: [0, "Priority must be at least 0"],
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: function (doc: any, ret: any) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Create indexes for better performance
socialLinkSchema.index({ platform: 1 });
socialLinkSchema.index({ isActive: 1 });
socialLinkSchema.index({ priority: 1 });

// Ensure unique platform per active social link
socialLinkSchema.index(
  { platform: 1, isActive: 1 },
  {
    unique: true,
    partialFilterExpression: { isActive: true },
  }
);

const SocialLinkModel =
  mongoose.models.SocialLink ||
  mongoose.model<ISocialLinkDocument>("SocialLink", socialLinkSchema);

export { SocialLinkModel };
