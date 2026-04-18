import mongoose, { type Document, Schema } from "mongoose";
import { IIncomePurpose } from "../types/incomePurpose.types";

const incomePurposeSchema = new Schema<IIncomePurpose>(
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
// incomePurposeSchema.index({ purpose: 1 });
// incomePurposeSchema.index({ created_at: -1 });

// Text index for search functionality
// incomePurposeSchema.index({
//   purpose: "text",
// });

// Static methods
incomePurposeSchema.statics.findByPurpose = function (purpose: string) {
  return this.findOne({ purpose: purpose.trim() });
};

incomePurposeSchema.statics.searchPurposes = function (searchTerm: string) {
  return this.find({
    $text: { $search: searchTerm },
  });
};

export const IncomePurposeModel =
  mongoose.models.IncomePurpose ||
  mongoose.model<IIncomePurpose>("IncomePurpose", incomePurposeSchema);
