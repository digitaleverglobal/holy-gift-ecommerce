import mongoose, { Schema, Document } from "mongoose";
import { SiteSettings } from "../types/SiteSettings";

interface ISiteSettings extends Omit<SiteSettings, "_id">, Document {}

const SiteSettingsSchema = new Schema<ISiteSettings>(
  {
    googleTagManager: {
      enabled: { type: Boolean, default: false },
      containerId: { type: String, default: "" },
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
