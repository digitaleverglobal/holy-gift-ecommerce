import mongoose, { type Document, Model } from "mongoose";

export interface IExpense extends Document {
  _id: mongoose.Types.ObjectId;
  expense_date: Date;
  amount: number;
  purpose: mongoose.Types.ObjectId;
  expense_note?: string;
  created_at: Date;
  updated_at: Date;
}

// Static methods interface
export interface IExpenseModel extends Model<IExpense> {
  findByPurpose(purposeId: string): Promise<IExpense[]>;
  findByDateRange(startDate: Date, endDate: Date): Promise<IExpense[]>;
  getTotalAmountByPurpose(): Promise<
    Array<{
      _id: string;
      purpose: string;
      count: number;
      total_amount: number;
    }>
  >;
}

export interface ExpenseResponse {
  id: string;
  expense_date: string;
  amount: number;
  purpose: {
    id: string;
    purpose: string;
  };
  expense_note?: string;
  created_at: string;
  updated_at: string;
}

// Expense summary interface
export interface ExpenseSummary {
  total_expenses: number;
  total_amount: number;
  current_month_expenses: number;
  current_month_amount: number;
  recent_expenses: number;
  top_purposes: Array<{
    purpose: string;
    count: number;
    total_amount: number;
  }>;
}
