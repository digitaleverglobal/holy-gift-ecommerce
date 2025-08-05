import mongoose, { type Document, Schema } from "mongoose";
import { IExpensePurpose } from "../types/expensePurpose.types";

const expensePurposeSchema = new Schema<IExpensePurpose>(
  {
    purpose: {
      type: String,
      required: [true, "Purpose is required"],
      unique: true,
      trim: true,
      minlength: [2, "Purpose must be at least 2 characters"],
      maxlength: [200, "Purpose cannot exceed 200 characters"],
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
// expensePurposeSchema.index({ purpose: 1 });
// expensePurposeSchema.index({ created_at: -1 });

// Text index for search functionality
expensePurposeSchema.index({
  purpose: "text",
});

// Static methods
expensePurposeSchema.statics.findByPurpose = function (purpose: string) {
  return this.findOne({ purpose: purpose.trim() });
};

expensePurposeSchema.statics.searchPurposes = function (searchTerm: string) {
  return this.find({
    $text: { $search: searchTerm },
  });
};

export const ExpensePurposeModel =
  mongoose.models.ExpensePurpose ||
  mongoose.model<IExpensePurpose>("ExpensePurpose", expensePurposeSchema);
