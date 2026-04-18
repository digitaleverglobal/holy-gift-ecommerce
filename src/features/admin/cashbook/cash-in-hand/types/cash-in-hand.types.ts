import { Document, Model } from "mongoose";

// Base interface for cash in hand
export interface ICashInHand extends Document {
  cash_date: Date;
  amount: number;
  note?: string;
  created_at: Date;
  updated_at: Date;
}

// Model interface with static methods
export interface ICashInHandModel extends Model<ICashInHand> {
  findByDateRange(startDate: Date, endDate: Date): Promise<ICashInHand[]>;
  getTotalAmount(): Promise<
    Array<{ _id: null; total_amount: number; count: number }>
  >;
}

// Client-side types
export interface CashInHand {
  id: string;
  cash_date: string;
  amount: number;
  note?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateCashInHandData {
  cash_date: string;
  amount: number;
  note?: string;
}

export interface UpdateCashInHandData {
  cash_date?: string;
  amount?: number;
  note?: string;
}

// API Response types
export interface CashInHandResponse {
  success: boolean;
  data: {
    cash_in_hand: CashInHand[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      search?: string | null;
      start_date?: string | null;
      end_date?: string | null;
      min_amount?: number | null;
      max_amount?: number | null;
    };
  };
}

export interface CashInHandPartialResponse {
  cash_in_hand: CashInHand[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    search?: string | null;
    start_date?: string | null;
    end_date?: string | null;
    min_amount?: number | null;
    max_amount?: number | null;
  };
}

export interface CashInHandSummaryData {
  total_cash_in_hand: number;
  total_amount: number;
  current_month_cash_in_hand: number;
  current_month_amount: number;
  recent_cash_in_hand: number;
  calculated_balance: number; // previous cash + incomes - expenses
  filtered_cash_in_hand: number | null;
  filtered_amount: number;
  filtered_calculated_balance: number | null;
  has_date_filter: boolean;
}

export interface CashInHandSummaryResponse {
  success: boolean;
  data: CashInHandSummaryData;
}
