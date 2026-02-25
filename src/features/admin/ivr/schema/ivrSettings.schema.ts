import mongoose, { Document, Schema, Model } from "mongoose";
import type { IVRConfig } from "../types/ivr.types";

export interface IIVRSettings extends Document, Omit<IVRConfig, "_id"> {
  _id: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const IVRSettingsSchema = new Schema<IIVRSettings>(
  {
    enabled: {
      type: Boolean,
      default: false,
    },
    api_key: {
      type: String,
      default: "",
    },
    sender_number: {
      type: String,
      default: "09617615913",
    },
    default_language: {
      type: String,
      enum: ["bn", "en"],
      default: "bn",
    },
    confirm_text_bn: {
      type: String,
      default:
        "আসসালামু আলাইকুম, {customer_name} সাহেব, হলি গিফট থেকে আপনার অর্ডার {invoice_id} এর পরিমাণ {order_amount} টাকা, অর্ডার নিশ্চিত করতে ১ চাপুন, আর অর্ডার বাতিল করতে ০ চাপুন। ধন্যবাদ।",
    },
    confirm_text_en: {
      type: String,
      default:
        "Dear {customer_name}, your order {invoice_id} with amount {order_amount} has been received at Holy Gift. Please press 1 to confirm your order and press 0 to cancel your order. Thank you.",
    },
    cancel_text_bn: {
      type: String,
      default: "",
    },
    cancel_text_en: {
      type: String,
      default: "",
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index for better performance
IVRSettingsSchema.index({ createdAt: -1 });

// Virtual for updater information
IVRSettingsSchema.virtual("updater", {
  ref: "Admins",
  localField: "updatedBy",
  foreignField: "_id",
  justOne: true,
});

// Static method to get current settings
IVRSettingsSchema.statics.getCurrentSettings = async function () {
  let settings = await this.findOne().sort({ updatedAt: -1 });
  if (!settings) {
    // Create default settings if none exist
    settings = await this.create({
      enabled: false,
      api_key: "",
      sender_number: "09617615913",
      default_language: "bn",
      confirm_text_bn:
        "আসসালামু আলাইকুম, {customer_name} সাহেব, হলি গিফট থেকে আপনার অর্ডার {invoice_id} এর পরিমাণ {order_amount} টাকা, অর্ডার নিশ্চিত করতে ১ চাপুন, আর অর্ডার বাতিল করতে ০ চাপুন। ধন্যবাদ।",
      confirm_text_en:
        "Dear {customer_name}, your order {invoice_id} with amount {order_amount} has been received at Holy Gift. Please press 1 to confirm your order and press 0 to cancel your order. Thank you.",
    });
  }
  return settings;
};

export interface IIVRSettingsModel extends Model<IIVRSettings> {
  getCurrentSettings(): Promise<IIVRSettings>;
}

export const IVRSettingsModel =
  (mongoose.models.IVRSettings as IIVRSettingsModel) ||
  mongoose.model<IIVRSettings, IIVRSettingsModel>("IVRSettings", IVRSettingsSchema);
