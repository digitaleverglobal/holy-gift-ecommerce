import mongoose, { type Document } from "mongoose";

export interface IExpensePurpose extends Document {
  _id: mongoose.Types.ObjectId;
  purpose: string;
  created_at: Date;
  updated_at: Date;
}

export interface ExpensePurposeResponse {
  id: string;
  purpose: string;
  created_at: string;
  updated_at: string;
}

// Expense purpose summary interface
export interface ExpensePurposeSummary {
  total_purposes: number;
  recent_purposes: number;
}
