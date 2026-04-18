import mongoose, { type Document, Schema } from "mongoose";
import { ICashInHand, ICashInHandModel } from "../types/cash-in-hand.types";

const cashInHandSchema = new Schema<ICashInHand>(
  {
    cash_date: {
      type: Date,
      required: [true, "Cash date is required"],
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
    },
    note: {
      type: String,
      trim: true,
      maxlength: [500, "Note cannot exceed 500 characters"],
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
cashInHandSchema.index({ cash_date: -1 });
cashInHandSchema.index({ amount: 1 });
cashInHandSchema.index({ created_at: -1 });
cashInHandSchema.index({ cash_date: -1, amount: 1 });

// Text index for search functionality
cashInHandSchema.index({
  note: "text",
});

// Static methods
cashInHandSchema.statics.findByDateRange = function (
  startDate: Date,
  endDate: Date
) {
  return this.find({
    cash_date: { $gte: startDate, $lte: endDate },
  });
};

cashInHandSchema.statics.getTotalAmount = function () {
  return this.aggregate([
    {
      $group: {
        _id: null,
        total_amount: { $sum: "$amount" },
        count: { $sum: 1 },
      },
    },
  ]);
};

export const CashInHandModel = (mongoose.models.CashInHand ||
  mongoose.model<ICashInHand, ICashInHandModel>(
    "CashInHand",
    cashInHandSchema
  )) as ICashInHandModel;
