import mongoose, { Schema } from "mongoose";

interface ISecuritySettings {
  safeMode: boolean;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const SecuritySettingsSchema = new Schema<ISecuritySettings>(
  {
    safeMode: {
      type: Boolean,
      default: false,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admins",
      required: false,
    },
  },
  {
    timestamps: true,
    collection: "securitysettings",
  }
);

// Singleton pattern - only one document exists
SecuritySettingsSchema.index({}, { unique: true });

export const SecuritySettingsModel =
  mongoose.models.SecuritySettings ||
  mongoose.model<ISecuritySettings>("SecuritySettings", SecuritySettingsSchema);
