import mongoose, { Schema, Document } from "mongoose";
import { SiteSettings } from "../types/SiteSettings";

interface ISiteSettings extends Omit<SiteSettings, "_id">, Document {}

const SiteSettingsSchema = new Schema<ISiteSettings>(
  {
    headerCode: {
      type: String,
      default: "",
    },
    footerCode: {
      type: String,
      default: "",
    },
    customCSS: {
      type: String,
      default: "",
    },
    customJS: {
      type: String,
      default: "",
    },
    googleAnalytics: {
      enabled: { type: Boolean, default: false },
      trackingId: { type: String, default: "" },
    },
    googleTagManager: {
      enabled: { type: Boolean, default: false },
      containerId: { type: String, default: "" },
    },
    facebookPixel: {
      enabled: { type: Boolean, default: false },
      pixelId: { type: String, default: "" },
    },
    tiktokPixel: {
      enabled: { type: Boolean, default: false },
      pixelId: { type: String, default: "" },
    },
    seo: {
      metaTitle: { type: String, default: "" },
      metaDescription: { type: String, default: "" },
      keywords: { type: String, default: "" },
      ogImage: { type: String, default: "" },
    },
  },
  {
    timestamps: true,
    collection: "sitesettings",
  }
);

// Ensure only one site settings document exists
SiteSettingsSchema.index({}, { unique: true });

export default mongoose.models.SiteSettings ||
  mongoose.model<ISiteSettings>("SiteSettings", SiteSettingsSchema);
