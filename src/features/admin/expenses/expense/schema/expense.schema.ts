import mongoose, { type Document, Schema } from "mongoose";
import { IExpense, IExpenseModel } from "../types/expense.types";

const expenseSchema = new Schema<IExpense>(
  {
    expense_date: {
      type: Date,
      required: [true, "Expense date is required"],
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [1, "Amount must be greater than 0"],
    },
    purpose: {
      type: Schema.Types.ObjectId,
      ref: "ExpensePurpose",
      required: [true, "Purpose is required"],
    },
    expense_note: {
      type: String,
      trim: true,
      maxlength: [500, "Expense note cannot exceed 500 characters"],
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
// expenseSchema.index({ expense_date: -1 });
// expenseSchema.index({ amount: 1 });
// expenseSchema.index({ purpose: 1 });
// expenseSchema.index({ created_at: -1 });
// expenseSchema.index({ expense_date: -1, purpose: 1 });

// Text index for search functionality
expenseSchema.index({
  expense_note: "text",
});

// Static methods
expenseSchema.statics.findByPurpose = function (purposeId: string) {
  return this.find({ purpose: purposeId }).populate("purpose");
};

expenseSchema.statics.findByDateRange = function (
  startDate: Date,
  endDate: Date
) {
  return this.find({
    expense_date: { $gte: startDate, $lte: endDate },
  }).populate("purpose");
};

expenseSchema.statics.getTotalAmountByPurpose = function () {
  return this.aggregate([
    {
      $lookup: {
        from: "expensepurposes",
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

export const ExpenseModel = (mongoose.models.Expense ||
  mongoose.model<IExpense, IExpenseModel>(
    "Expense",
    expenseSchema
  )) as IExpenseModel;
