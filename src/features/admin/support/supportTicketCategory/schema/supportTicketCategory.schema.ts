import mongoose, { type Document, Schema } from "mongoose";
import {
  ISupportTicketCategory,
  ISupportTicketCategoryModel,
} from "../types/supportTicketCategory.types";

const supportTicketCategorySchema = new Schema<ISupportTicketCategory>(
  {
    category_name: {
      type: String,
      required: [true, "Category name is required"],
      unique: true,
      trim: true,
      minlength: [2, "Category name must be at least 2 characters"],
      maxlength: [100, "Category name cannot exceed 100 characters"],
    },
    status: {
      type: String,
      required: [true, "Status is required"],
      enum: {
        values: ["active", "inactive"],
        message: "Status must be active or inactive",
      },
      default: "active",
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
supportTicketCategorySchema.index({ category_name: 1 });
supportTicketCategorySchema.index({ status: 1 });
supportTicketCategorySchema.index({ created_at: -1 });

// Static methods
supportTicketCategorySchema.statics.findActive = function () {
  return this.find({ status: "active" });
};

supportTicketCategorySchema.statics.findByName = function (name: string) {
  return this.findOne({ category_name: name.trim() });
};

export const SupportTicketCategoryModel = (mongoose.models
  .SupportTicketCategory ||
  mongoose.model<ISupportTicketCategory, ISupportTicketCategoryModel>(
    "SupportTicketCategory",
    supportTicketCategorySchema
  )) as ISupportTicketCategoryModel;
