import mongoose, { type Document, Schema } from "mongoose";
import { IIncome, IIncomeModel } from "../types/income.types";

const incomeSchema = new Schema<IIncome>(
  {
    income_date: {
      type: Date,
      required: [true, "Income date is required"],
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [1, "Amount must be greater than 0"],
    },
    purpose: {
      type: Schema.Types.ObjectId,
      ref: "IncomePurpose",
      required: [true, "Purpose is required"],
    },
    income_note: {
      type: String,
      trim: true,
      maxlength: [500, "Income note cannot exceed 500 characters"],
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
// incomeSchema.index({ income_date: -1 });
// incomeSchema.index({ amount: 1 });
// incomeSchema.index({ purpose: 1 });
// incomeSchema.index({ created_at: -1 });
// incomeSchema.index({ income_date: -1, purpose: 1 });

// Text index for search functionality
incomeSchema.index({
  income_note: "text",
});

// Static methods
incomeSchema.statics.findByPurpose = function (purposeId: string) {
  return this.find({ purpose: purposeId }).populate("purpose");
};

incomeSchema.statics.findByDateRange = function (
  startDate: Date,
  endDate: Date
) {
  return this.find({
    income_date: { $gte: startDate, $lte: endDate },
  }).populate("purpose");
};

incomeSchema.statics.getTotalAmountByPurpose = function () {
  return this.aggregate([
    {
      $lookup: {
        from: "incomepurposes",
        localField: "purpose",
        foreignField: "_id",
        as: "purposeInfo",
      },
    },
    {
      $group: {
        _id: "$purpose",
        purpose: { $first: { $arrayElemAt: ["$purposeInfo.purpose", 0] } },
        count: { $sum: 1 },
        total_amount: { $sum: "$amount" },
      },
    },
    { $sort: { total_amount: -1 } },
  ]);
};

export const IncomeModel = (mongoose.models.Income ||
  mongoose.model<IIncome, IIncomeModel>(
    "Income",
    incomeSchema
  )) as IIncomeModel;
