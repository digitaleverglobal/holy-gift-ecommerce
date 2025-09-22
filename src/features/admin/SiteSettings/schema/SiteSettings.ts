import mongoose, { Schema, Document } from "mongoose";
import { SiteConfig } from "../types/SiteSettings";

interface ISiteConfig extends Omit<SiteConfig, "_id">, Document {}

const SiteConfigSchema = new Schema<ISiteConfig>(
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
    collection: "siteconfigs",
  }
);

// Ensure only one site config document exists
SiteConfigSchema.index({}, { unique: true });

export default mongoose.models.SiteConfig ||
  mongoose.model<ISiteConfig>("SiteConfig", SiteConfigSchema);
