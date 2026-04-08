import mongoose, { Schema, Document, Model } from "mongoose";

export interface IDailyProfitLoss extends Document {
  date: Date;
  totalProducts: number;
  totalRevenue: number;
  adjustedRevenue: number;
  returnAmount: number;
  totalCost: number;
  totalProfit: number;
  profitMargin: number;
  marketingSpends: number;
  otherExpenses: number;
  returnPercentage: number;
  products: Array<{
    _id: string;
    title: string;
    SKU: string;
    special_price: number;
    costPrice: number;
    unitsSold: number;
    totalRevenue: number;
    totalCost: number;
    profit: number;
    returnAmount: number;
  }>;
  created_by: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const DailyProfitLossSchema = new Schema<IDailyProfitLoss>(
  {
    date: { type: Date, required: true, index: true },
    totalProducts: { type: Number, required: true },
    totalRevenue: { type: Number, required: true },
    adjustedRevenue: { type: Number, required: true },
    returnAmount: { type: Number, default: 0 },
    totalCost: { type: Number, required: true },
    totalProfit: { type: Number, required: true },
    profitMargin: { type: Number, required: true },
    marketingSpends: { type: Number, default: 0 },
    otherExpenses: { type: Number, default: 0 },
    returnPercentage: { type: Number, default: 0 },
    products: [
      {
        _id: { type: String, required: true },
        title: { type: String, required: true },
        SKU: { type: String, required: true },
        special_price: { type: Number, required: true },
        costPrice: { type: Number, required: true },
        unitsSold: { type: Number, required: true },
        totalRevenue: { type: Number, required: true },
        totalCost: { type: Number, required: true },
        profit: { type: Number, required: true },
        returnAmount: { type: Number, default: 0 },
      },
    ],
    created_by: { type: Schema.Types.ObjectId, ref: "Admins", required: true },
  },
  { timestamps: true }
);

// Create compound index for date to ensure one record per day (optional)
DailyProfitLossSchema.index({ date: 1 }, { unique: false });

export const DailyProfitLossModel: Model<IDailyProfitLoss> =
  mongoose.models.DailyProfitLoss ||
  mongoose.model<IDailyProfitLoss>("DailyProfitLoss", DailyProfitLossSchema);
