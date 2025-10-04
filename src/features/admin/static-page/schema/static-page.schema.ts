import mongoose, { type Document, Schema } from "mongoose";
import { IStaticPage } from "../types/static-page.types";

const staticPageSchema = new Schema<IStaticPage>(
  {
    page_title: {
      type: String,
      required: [true, "Page title is required"],
      trim: true,
      minlength: [2, "Page title must be at least 2 characters"],
      maxlength: [200, "Page title cannot exceed 200 characters"],
    },
    slug: {
      type: String,
      required: [true, "Slug is required"],
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^[a-z0-9-]+$/,
        "Slug must contain only lowercase letters, numbers, and hyphens",
      ],
      minlength: [2, "Slug must be at least 2 characters"],
      maxlength: [100, "Slug cannot exceed 100 characters"],
    },
    content: {
      type: String,
      required: [true, "Content is required"],
      minlength: [10, "Content must be at least 10 characters"],
    },
    cover_image: {
      type: String,
      trim: true,
      validate: {
        validator: function (v: string) {
          if (!v) return true; // Optional field
          // Basic URL validation for image
          return /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/.test(
            v
          );
        },
        message: "Please provide a valid image URL",
      },
    },
    video_url: {
      type: String,
      trim: true,
      validate: {
        validator: function (v: string) {
          if (!v) return true; // Optional field
          // Basic URL validation for video (YouTube, Vimeo, etc.)
          return /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/.test(
            v
          );
        },
        message: "Please provide a valid video URL",
      },
    },
    is_active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: {
      transform: function (doc, ret: any) {
        ret.id = ret._id;
        delete ret._id;
        if (ret.__v !== undefined) {
          delete ret.__v;
        }
        return ret;
      },
    },
  }
);

// Pre-save middleware to auto-generate slug from page_title if not provided
staticPageSchema.pre("save", async function (next) {
  if (this.isModified("page_title") || (this.isNew && !this.slug)) {
    let baseSlug = this.page_title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "") // Remove special characters
      .replace(/\s+/g, "-") // Replace spaces with hyphens
      .replace(/-+/g, "-") // Replace multiple hyphens with single hyphen
      .replace(/^-+|-+$/g, ""); // Remove leading/trailing hyphens

    // Ensure uniqueness
    let slugCounter = 0;
    let finalSlug = baseSlug;

    while (
      await (this.constructor as any).findOne({
        slug: finalSlug,
        _id: { $ne: this._id },
      })
    ) {
      slugCounter++;
      finalSlug = `${baseSlug}-${slugCounter}`;
    }

    this.slug = finalSlug;
  }
  next();
});

// Indexes for better performance
staticPageSchema.index({ slug: 1 });
staticPageSchema.index({ page_title: 1 });
staticPageSchema.index({ is_active: 1 });
staticPageSchema.index({ created_at: -1 });

// Static methods
staticPageSchema.statics.findBySlug = function (slug: string) {
  return this.findOne({ slug: slug.toLowerCase(), is_active: true });
};

staticPageSchema.statics.findActivePages = function () {
  return this.find({ is_active: true }).sort({ created_at: -1 });
};

staticPageSchema.statics.findByTitle = function (title: string) {
  return this.findOne({
    page_title: { $regex: new RegExp(title, "i") },
    is_active: true,
  });
};

export const StaticPageModel =
  mongoose.models.StaticPage ||
  mongoose.model<IStaticPage>("StaticPage", staticPageSchema);
