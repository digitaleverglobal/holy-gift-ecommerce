import mongoose, { type Document, Model } from "mongoose";

export interface IIncome extends Document {
  _id: mongoose.Types.ObjectId;
  income_date: Date;
  amount: number;
  purpose: mongoose.Types.ObjectId;
  income_note?: string;
  created_at: Date;
  updated_at: Date;
}

export interface IIncomeModel extends Model<IIncome> {
  findByPurpose(purposeId: string): Promise<IIncome[]>;
  findByDateRange(startDate: Date, endDate: Date): Promise<IIncome[]>;
  getTotalAmountByPurpose(): Promise<
    Array<{
      _id: string;
      purpose: string;
      count: number;
      total_amount: number;
    }>
  >;
}

export interface IncomeResponse {
  id: string;
  income_date: string;
  amount: number;
  purpose: {
    id: string;
    purpose: string;
  };
  income_note?: string;
  created_at: string;
  updated_at: string;
}

export interface IncomeSummary {
  total_incomes: number;
  total_amount: number;
  current_month_incomes: number;
  current_month_amount: number;
  recent_incomes: number;
  top_purposes: Array<{
    purpose: string;
    count: number;
    total_amount: number;
  }>;
}
