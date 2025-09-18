import mongoose, { type Document, Schema } from "mongoose";
import {
  IDeliveryPartner,
  IDeliveryPartnerModel,
} from "../types/deliveryPartners.types";

const deliveryPartnerSchema = new Schema<IDeliveryPartner>(
  {
    name: {
      type: String,
      required: [true, "Delivery partner name is required"],
      enum: {
        values: ["Steadfast Delivery", "Redx", "Pathao"],
        message: "Invalid delivery partner name",
      },
      unique: true,
    },
    partner_code: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
      enum: ["STEADFAST", "REDX", "PATHAO"],
      required: [true, "Partner code is required"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
    },
    icon: {
      type: String,
      validate: {
        validator: function (value: string) {
          if (!value) return true; // Optional field
          return /^https?:\/\/.+/.test(value);
        },
        message: "Icon must be a valid URL",
      },
    },
    is_active: {
      type: Boolean,
      default: false,
    },

    // Steadfast fields
    api_key: {
      type: String,
      required: function (this: IDeliveryPartner) {
        return this.name === "Steadfast Delivery";
      },
    },
    secret_key: {
      type: String,
      required: function (this: IDeliveryPartner) {
        return this.name === "Steadfast Delivery";
      },
    },

    // Redx fields
    sandbox: {
      type: Boolean,
      default: function (this: IDeliveryPartner) {
        return this.name === "Redx" ? false : undefined;
      },
    },
    access_token: {
      type: String,
      required: function (this: IDeliveryPartner) {
        return this.name === "Redx";
      },
    },

    // Pathao fields
    test_store_id: {
      type: String,
    },
    store_id: {
      type: String,
      required: function (this: IDeliveryPartner) {
        return this.name === "Pathao";
      },
    },
    client_id: {
      type: String,
      required: function (this: IDeliveryPartner) {
        return this.name === "Pathao";
      },
    },
    client_secret: {
      type: String,
      required: function (this: IDeliveryPartner) {
        return this.name === "Pathao";
      },
    },
    username: {
      type: String,
      required: function (this: IDeliveryPartner) {
        return this.name === "Pathao";
      },
    },
    password: {
      type: String,
      required: function (this: IDeliveryPartner) {
        return this.name === "Pathao";
      },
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

// Indexes for better performance
// deliveryPartnerSchema.index({ name: 1 });
// deliveryPartnerSchema.index({ is_active: 1 });
// deliveryPartnerSchema.index({ created_at: -1 });

// Static methods
deliveryPartnerSchema.statics.findByName = function (name: string) {
  return this.findOne({ name });
};

deliveryPartnerSchema.statics.findActive = function () {
  return this.find({ is_active: true });
};

deliveryPartnerSchema.statics.getPartnerStats = function () {
  return this.aggregate([
    {
      $group: {
        _id: "$name",
        count: { $sum: 1 },
        active_count: {
          $sum: { $cond: [{ $eq: ["$is_active", true] }, 1, 0] },
        },
      },
    },
    {
      $project: {
        name: "$_id",
        count: 1,
        active_count: 1,
        _id: 0,
      },
    },
  ]);
};

export const DeliveryPartnerModel = (mongoose.models.DeliveryPartner ||
  mongoose.model<IDeliveryPartner, IDeliveryPartnerModel>(
    "DeliveryPartner",
    deliveryPartnerSchema
  )) as IDeliveryPartnerModel;
