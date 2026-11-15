import mongoose, { type Document, Schema } from "mongoose";
import {
  IDeliveryPartner,
  IDeliveryPartnerModel,
  IDeliveryPartnerAccount,
} from "../types/deliveryPartners.types";

// Embedded schema for delivery partner accounts
const deliveryPartnerAccountSchema = new Schema<IDeliveryPartnerAccount>(
  {
    account_name: {
      type: String,
      required: [true, "Account name is required"],
      trim: true,
    },
    account_label: {
      type: String,
      trim: true,
    },
    is_active: {
      type: Boolean,
      default: true,
    },

    // Steadfast fields
    api_key: {
      type: String,
      required: function (this: IDeliveryPartnerAccount) {
        return this.partner_type === "STEADFAST";
      },
    },
    secret_key: {
      type: String,
      required: function (this: IDeliveryPartnerAccount) {
        return this.partner_type === "STEADFAST";
      },
    },
    // Webhook auth token, checked against Authorization: Bearer <token>
    auth_token: {
      type: String,
      trim: true,
    },

    // Redx fields
    sandbox: {
      type: Boolean,
      default: false,
    },
    access_token: {
      type: String,
      required: function (this: IDeliveryPartnerAccount) {
        return this.partner_type === "REDX";
      },
    },

    // Pathao fields
    test_store_id: {
      type: String,
    },
    store_id: {
      type: String,
      required: function (this: IDeliveryPartnerAccount) {
        return this.partner_type === "PATHAO";
      },
    },
    client_id: {
      type: String,
      required: function (this: IDeliveryPartnerAccount) {
        return this.partner_type === "PATHAO";
      },
    },
    client_secret: {
      type: String,
      required: function (this: IDeliveryPartnerAccount) {
        return this.partner_type === "PATHAO";
      },
    },
    username: {
      type: String,
      required: function (this: IDeliveryPartnerAccount) {
        return this.partner_type === "PATHAO";
      },
    },
    password: {
      type: String,
      required: function (this: IDeliveryPartnerAccount) {
        return this.partner_type === "PATHAO";
      },
    },
    webhook_secret: {
      type: String,
    },
    webhook_integration_secret: {
      type: String,
      trim: true,
    },
    oauth_access_token: {
      type: String,
    },
    oauth_refresh_token: {
      type: String,
    },
    oauth_token_expires_at: {
      type: Date,
    },
  },
  {
    _id: true,
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: {
      transform: function (doc, ret: any) {
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
  }
);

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
    accounts: {
      type: [deliveryPartnerAccountSchema],
      default: [],
    },

    // Legacy fields - kept for backward compatibility
    api_key: {
      type: String,
    },
    secret_key: {
      type: String,
    },
    sandbox: {
      type: Boolean,
    },
    access_token: {
      type: String,
    },
    test_store_id: {
      type: String,
    },
    store_id: {
      type: String,
    },
    client_id: {
      type: String,
    },
    client_secret: {
      type: String,
    },
    username: {
      type: String,
    },
    password: {
      type: String,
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
deliveryPartnerSchema.index({ name: 1 });
deliveryPartnerSchema.index({ is_active: 1 });
deliveryPartnerSchema.index({ "accounts.is_active": 1 });
deliveryPartnerSchema.index({ created_at: -1 });

// Static methods
deliveryPartnerSchema.statics.findByName = function (name: string) {
  return this.findOne({ name });
};

deliveryPartnerSchema.statics.findActive = function () {
  return this.find({ is_active: true });
};

deliveryPartnerSchema.statics.getActiveAccountsByPartnerCode = function (
  partnerCode: string
) {
  return this.findOne({
    partner_code: partnerCode,
    is_active: true,
  }).select("accounts");
};

deliveryPartnerSchema.statics.getAccountById = function (
  partnerCode: string,
  accountId: string
) {
  return this.findOne(
    {
      partner_code: partnerCode,
      "accounts._id": accountId,
    },
    { "accounts.$": 1 }
  );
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
        total_accounts: { $sum: { $size: "$accounts" } },
        active_accounts: {
          $sum: {
            $size: {
              $filter: {
                input: "$accounts",
                cond: { $eq: ["$$this.is_active", true] },
              },
            },
          },
        },
      },
    },
    {
      $project: {
        name: "$_id",
        count: 1,
        active_count: 1,
        total_accounts: 1,
        active_accounts: 1,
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
