import mongoose, { Schema, Document, Model } from "mongoose";

export interface IFAQ extends Document {
  _id: string;
  question: string;
  answer: string;
  category: string;
  status: "active" | "inactive";
  order: number;
  created_at: Date;
  updated_at: Date;
}

const FAQSchema = new Schema<IFAQ>(
  {
    question: {
      type: String,
      required: [true, "Question is required"],
      trim: true,
    },
    answer: {
      type: String,
      required: [true, "Answer is required"],
      trim: true,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
      index: true,
    },
    order: {
      type: Number,
      default: 0,
      index: true,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    versionKey: false,
  }
);

// Create indexes for efficient querying
FAQSchema.index({ status: 1, order: 1 });
FAQSchema.index({ category: 1, status: 1 });

export const FAQModel: Model<IFAQ> =
  mongoose.models.FAQ || mongoose.model<IFAQ>("FAQ", FAQSchema);
