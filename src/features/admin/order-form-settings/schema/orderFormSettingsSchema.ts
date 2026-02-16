import { Schema, model, models } from "mongoose";
import { IOrderFormSettings } from "../types/orderFormSettingsTypes";

const orderFormSettingsSchema = new Schema<IOrderFormSettings>(
  {
    show_district: {
      type: Boolean,
      default: true,
      required: true,
    },
    district_required: {
      type: Boolean,
      default: true,
      required: true,
    },
    show_thana: {
      type: Boolean,
      default: true,
      required: true,
    },
    thana_required: {
      type: Boolean,
      default: true,
      required: true,
    },
    show_email: {
      type: Boolean,
      default: false,
      required: true,
    },
    email_required: {
      type: Boolean,
      default: false,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

// Export the model
export const OrderFormSettingsModel =
  models.OrderFormSettings ||
  model<IOrderFormSettings>("OrderFormSettings", orderFormSettingsSchema);
