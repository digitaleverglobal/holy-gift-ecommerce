import mongoose, { type Document, Schema } from "mongoose";
import { ICoupon } from "../types/coupon.types";

const couponSchema = new Schema<ICoupon>(
  {
    coupon_code: {
      type: String,
      required: [true, "Coupon code is required"],
      unique: true,
      trim: true,
      uppercase: true,
      minlength: [2, "Coupon code must be at least 2 characters"],
      maxlength: [50, "Coupon code cannot exceed 50 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    maximum_use: {
      type: Number,
      required: [true, "Maximum use is required"],
      min: [1, "Maximum use must be at least 1"],
      default: 1,
    },
    discount_type: {
      type: String,
      enum: {
        values: ["percentage", "amount"],
        message: "Discount type must be either 'percentage' or 'amount'",
      },
      required: [true, "Discount type is required"],
    },
    coupon_amount: {
      type: Number,
      required: [true, "Coupon amount is required"],
      min: [0.01, "Coupon amount must be greater than 0"],
    },
    expiry_date: {
      type: Date,
      required: [true, "Expiry date is required"],
      validate: {
        validator: function (value: Date) {
          return value > new Date();
        },
        message: "Expiry date must be in the future",
      },
    },
    used_count: {
      type: Number,
      default: 0,
      min: [0, "Used count cannot be negative"],
    },
    status: {
      type: String,
      enum: {
        values: ["active", "inactive", "expired"],
        message: "Status must be either 'active', 'inactive', or 'expired'",
      },
      default: "active",
    },
    // Coupon applicability fields
    applicable_type: {
      type: String,
      enum: {
        values: ["all", "products", "categories"],
        message: "Applicable type must be either 'all', 'products', or 'categories'",
      },
      default: "all",
    },
    applicable_products: [{
      type: Schema.Types.ObjectId,
      ref: "Product",
    }],
    applicable_categories: [{
      type: Schema.Types.ObjectId,
      ref: "Category",
    }],
    // Exclusion fields - coupon will NOT apply to these categories/brands
    excluded_categories: [{
      type: Schema.Types.ObjectId,
      ref: "Category",
    }],
    excluded_brands: [{
      type: Schema.Types.ObjectId,
      ref: "Brand",
    }],
    minimum_purchase: {
      type: Number,
      min: [0, "Minimum purchase cannot be negative"],
      default: 0,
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

// Pre-save middleware to check expiry and update status
couponSchema.pre("save", async function (next) {
  if (this.expiry_date && this.expiry_date < new Date()) {
    this.status = "expired";
  }
  if (this.used_count >= this.maximum_use) {
    this.status = "inactive";
  }
  next();
});

// Static methods
couponSchema.statics.findByCouponCode = function (couponCode: string) {
  return this.findOne({ coupon_code: couponCode.toUpperCase() });
};

couponSchema.statics.findActiveCoupons = function () {
  return this.find({
    status: "active",
    expiry_date: { $gt: new Date() },
    $expr: { $lt: ["$used_count", "$maximum_use"] },
  });
};

couponSchema.statics.findExpiredCoupons = function () {
  return this.find({ expiry_date: { $lt: new Date() } });
};

export const CouponModel =
  mongoose.models.Coupon || mongoose.model<ICoupon>("Coupon", couponSchema);
