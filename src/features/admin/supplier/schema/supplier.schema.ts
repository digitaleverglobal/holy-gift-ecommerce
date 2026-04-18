import mongoose, { type Document, Schema } from "mongoose";
import { ISupplier } from "../types/supplier.types";

const supplierSchema = new Schema<ISupplier>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [100, "Name cannot exceed 100 characters"],
    },
    email: {
      type: String,
      required: false,
      unique: true,
      sparse: true, // Allow multiple documents with null/undefined email
      trim: true,
      lowercase: true,
      validate: {
        validator: function (value: string) {
          // Only validate email format if email is provided
          if (!value) return true;
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        },
        message: "Please provide a valid email address",
      },
    },
    address: {
      type: String,
      required: [true, "Address is required"],
      trim: true,
      minlength: [5, "Address must be at least 5 characters"],
      maxlength: [500, "Address cannot exceed 500 characters"],
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      validate: {
        validator: function (value: string) {
          // Should be 11 digits starting with 0
          return /^0\d{10}$/.test(value);
        },
        message: "Phone must be 11 digits starting with 0 (e.g., 01701741656)",
      },
    },
    previous_due: {
      type: Number,
      default: 0,
      validate: {
        validator: function (value: number) {
          return typeof value === "number";
        },
        message: "Previous due must be a valid number",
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
// supplierSchema.index({ name: 1 });
// supplierSchema.index({ email: 1 });
// supplierSchema.index({ phone: 1 });
// supplierSchema.index({ created_at: -1 });
// supplierSchema.index({ previous_due: 1 });

// Text index for search functionality
supplierSchema.index({
  name: "text",
  email: "text",
  address: "text",
});

// Static methods
supplierSchema.statics.findByEmail = function (email: string) {
  return this.findOne({ email: email.toLowerCase() });
};

supplierSchema.statics.findByPhone = function (phone: number) {
  return this.findOne({ phone });
};

supplierSchema.statics.findSuppliersWithDue = function () {
  return this.find({ previous_due: { $gt: 0 } });
};

supplierSchema.statics.getTotalDueAmount = function () {
  return this.aggregate([
    { $group: { _id: null, total: { $sum: "$previous_due" } } },
  ]);
};

export const SupplierModel =
  mongoose.models.Supplier ||
  mongoose.model<ISupplier>("Supplier", supplierSchema);
