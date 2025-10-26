import mongoose, { Schema } from "mongoose";
import { INavbarItemDocument } from "../types/navbar.types";

const navbarItemSchema = new Schema<INavbarItemDocument>(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [100, "Title cannot exceed 100 characters"],
    },
    slug: {
      type: String,
      required: [true, "Slug is required"],
      trim: true,
      unique: true,
      validate: {
        validator: function (v: string) {
          // Allow relative paths starting with / and external URLs
          return /^(\/[\w\-\/]*|https?:\/\/.+)$/.test(v);
        },
        message: "Slug must be a valid path (starting with /) or URL",
      },
    },
    is_active: {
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
navbarItemSchema.index({ slug: 1 });
navbarItemSchema.index({ is_active: 1, priority: 1 });
navbarItemSchema.index({ createdAt: -1 });

// Prevent re-compilation during development
export const NavbarItemModel =
  mongoose.models.NavbarItem ||
  mongoose.model<INavbarItemDocument>("NavbarItem", navbarItemSchema);
