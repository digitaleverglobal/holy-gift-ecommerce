import mongoose, { Document, Schema, Model } from "mongoose";
import type { ISystemSettingsModel } from "../types/systemSettingsTypes";

// Role-specific mobile login setting interface - now accepts any role identifier
export interface RoleMobileLoginSetting {
  role_id?: mongoose.Types.ObjectId; // Reference to Role model (for custom roles)
  role?: "admin" | "superadmin"; // Legacy role field for backwards compatibility
  enabled: boolean;
}

export interface ISystemSettings extends Document {
  _id: mongoose.Types.ObjectId;
  mobile_login_enabled: boolean;
  // Role-specific mobile login settings
  role_mobile_login_settings: RoleMobileLoginSetting[];
  // Whether to apply role-based restrictions (if false, uses global mobile_login_enabled only)
  use_role_based_mobile_login: boolean;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const RoleMobileLoginSettingSchema = new Schema<RoleMobileLoginSetting>(
  {
    role_id: {
      type: Schema.Types.ObjectId,
      ref: "Role",
      required: false,
    },
    role: {
      type: String,
      enum: ["admin", "superadmin"],
      required: false,
    },
    enabled: {
      type: Boolean,
      default: true,
    },
  },
  { _id: false }
);

const SystemSettingsSchema = new Schema<ISystemSettings>(
  {
    mobile_login_enabled: {
      type: Boolean,
      default: true,
    },
    use_role_based_mobile_login: {
      type: Boolean,
      default: false,
    },
    role_mobile_login_settings: {
      type: [RoleMobileLoginSettingSchema],
      default: [],
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index for better performance
SystemSettingsSchema.index({ createdAt: -1 });

// Virtual for updater information
SystemSettingsSchema.virtual("updater", {
  ref: "Admin",
  localField: "updatedBy",
  foreignField: "_id",
  justOne: true,
});

// Static method to get current settings
SystemSettingsSchema.statics.getCurrentSettings = async function () {
  let settings = await this.findOne().sort({ createdAt: -1 });
  if (!settings) {
    // Create default settings if none exist - empty array for dynamic roles
    settings = await this.create({
      mobile_login_enabled: true,
      use_role_based_mobile_login: false,
      role_mobile_login_settings: [],
    });
  }
  return settings;
};

export const SystemSettingsModel =
  (mongoose.models.SystemSettings as ISystemSettingsModel) ||
  mongoose.model<ISystemSettings, ISystemSettingsModel>("SystemSettings", SystemSettingsSchema);
