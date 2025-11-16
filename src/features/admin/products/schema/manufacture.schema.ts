import mongoose, { Schema } from "mongoose";
import { IManufacture } from "../types/manufacture.types";

const inputProductSchema = new Schema(
  {
    productVariant: {
      type: Schema.Types.ObjectId,
      ref: "ProductVariant",
      required: [true, "Product variant reference is required"],
    },
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [0.01, "Quantity must be greater than 0"],
    },
  },
  { _id: false }
);

const manufactureSchema = new Schema<IManufacture>(
  {
    inputProducts: {
      type: [inputProductSchema],
      required: [true, "At least one input product is required"],
      validate: {
        validator: function (v: any[]) {
          return v && v.length > 0;
        },
        message: "At least one input product is required",
      },
    },
    outputProductVariant: {
      type: Schema.Types.ObjectId,
      ref: "ProductVariant",
      required: [true, "Output product variant is required"],
    },
    totalOutput: {
      type: Number,
      required: [true, "Total output is required"],
      min: [0.01, "Total output must be greater than 0"],
    },
    note: {
      type: String,
      trim: true,
      maxlength: [1000, "Note cannot exceed 1000 characters"],
    },
    status: {
      type: String,
      enum: {
        values: ["completed", "pending", "cancelled"],
        message: "Status must be completed, pending, or cancelled",
      },
      default: "pending",
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: {
      virtuals: true,
    },
    toObject: {
      virtuals: true,
    },
  }
);

// Virtual to populate output product variant
manufactureSchema.virtual("inputProductVariantDetails", {
  ref: "ProductVariant",
  localField: "inputProducts.productVariant",
  foreignField: "_id",
  justOne: false,
});

manufactureSchema.virtual("outputProductVariantDetails", {
  ref: "ProductVariant",
  localField: "outputProductVariant",
  foreignField: "_id",
  justOne: true,
});

// Prevent duplicate model compilation
export const ManufactureModel =
  mongoose.models.Manufacture ||
  mongoose.model<IManufacture>("Manufacture", manufactureSchema);
