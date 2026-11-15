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

// Site configuration schema
const siteConfigSchema = new Schema(
  {
    site_name: {
      type: String,
      trim: true,
      maxlength: [100, "Site name cannot exceed 100 characters"],
    },
    logo: {
      type: String,
      trim: true,
    },
    favicon: {
      type: String,
      trim: true,
    },
    customer_support_number: {
      type: String,
      trim: true,
      validate: {
        validator: function (v: string) {
          return !v || /^[\+]?[0-9\s\-\(\)]{7,20}$/.test(v);
        },
        message: "Please enter a valid phone number",
      },
    },
    whatsapp_number: {
      type: String,
      trim: true,
      validate: {
        validator: function (v: string) {
          return !v || /^[\+]?[0-9\s\-\(\)]{7,20}$/.test(v);
        },
        message: "Please enter a valid WhatsApp number",
      },
    },
    footer_sub_header: {
      type: String,
      trim: true,
      maxlength: [500, "Footer sub header cannot exceed 500 characters"],
    },
    office_address: {
      type: String,
      trim: true,
      maxlength: [1000, "Office address cannot exceed 1000 characters"],
    },
    // Shown to customers (order emails); each site sets its own
    support_email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: [254, "Support email cannot exceed 254 characters"],
      validate: {
        validator: function (v: string) {
          return !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
        },
        message: "Please enter a valid email address",
      },
    },
    // Color Configuration Fields
    navbar_bg_color: {
      type: String,
      trim: true,
      default: "#ffffff",
      validate: {
        validator: function (v: string) {
          return !v || /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(v);
        },
        message: "Please enter a valid hex color code",
      },
    },
    navbar_text_primary_color: {
      type: String,
      trim: true,
      default: "#000000",
      validate: {
        validator: function (v: string) {
          return !v || /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(v);
        },
        message: "Please enter a valid hex color code",
      },
    },
    navbar_text_secondary_color: {
      type: String,
      trim: true,
      default: "#6b7280",
      validate: {
        validator: function (v: string) {
          return !v || /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(v);
        },
        message: "Please enter a valid hex color code",
      },
    },
    top_navbar_bg_color: {
      type: String,
      trim: true,
      default: "#212222",
      validate: {
        validator: function (v: string) {
          return !v || /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(v);
        },
        message: "Please enter a valid hex color code",
      },
    },
    top_navbar_text_color: {
      type: String,
      trim: true,
      default: "#ffffff",
      validate: {
        validator: function (v: string) {
          return !v || /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(v);
        },
        message: "Please enter a valid hex color code",
      },
    },
    footer_bg_color: {
      type: String,
      trim: true,
      default: "#212222",
      validate: {
        validator: function (v: string) {
          return !v || /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(v);
        },
        message: "Please enter a valid hex color code",
      },
    },
    footer_text_primary_color: {
      type: String,
      trim: true,
      default: "#ffffff",
      validate: {
        validator: function (v: string) {
          return !v || /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(v);
        },
        message: "Please enter a valid hex color code",
      },
    },
    footer_text_secondary_color: {
      type: String,
      trim: true,
      default: "#9ca3af",
      validate: {
        validator: function (v: string) {
          return !v || /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(v);
        },
        message: "Please enter a valid hex color code",
      },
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
// Note: slug index is automatically created by unique: true
navbarItemSchema.index({ is_active: 1, priority: 1 });
navbarItemSchema.index({ createdAt: -1 });

// Prevent re-compilation during development
export const NavbarItemModel =
  mongoose.models.NavbarItem ||
  mongoose.model<INavbarItemDocument>("NavbarItem", navbarItemSchema);

export const SiteConfigModel =
  mongoose.models.SiteConfig || mongoose.model("SiteConfig", siteConfigSchema);
