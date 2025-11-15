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

//Types Frontend

export interface ExpensePurpose {
  _id: string;
  purpose: string;
  created_at: string;
  updated_at: string;
}

export interface Expense {
  _id: string;
  expense_date: string;
  amount: number;
  purpose: ExpensePurpose | string;
  expense_note: string;
  created_at: string;
  updated_at: string;
}

export interface ExpensesResponse {
  success: boolean;
  data: {
    expenses: Expense[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      search: string | null;
      purpose: string | null;
      start_date: string | null;
      end_date: string | null;
      min_amount: number | null;
      max_amount: number | null;
    };
  };
  timestamp: string;
}
export interface ExpensesPartialResponse {
  expenses: Expense[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    search: string | null;
    purpose: string | null;
    start_date: string | null;
    end_date: string | null;
    min_amount: number | null;
    max_amount: number | null;
  };
}

export interface ExpenseSummaryResponse {
  success: boolean;
  data: {
    total_expenses: number;
    total_amount: number;
    current_month_expenses: number;
    current_month_amount: number;
    recent_expenses: number;
    top_purposes: Array<{
      _id: string;
      purpose: string;
      count: number;
      total_amount: number;
    }>;
    filtered_expenses: number | null;
    filtered_amount: number;
    has_date_filter: boolean;
  };
  timestamp: string;
}

export interface ExpensePurposesResponse {
  success: boolean;
  data: {
    expense_purposes: ExpensePurpose[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      search: string | null;
    };
  };
  timestamp: string;
}
export interface ExpensePurposesPartialResponse {
  expense_purposes: ExpensePurpose[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    search: string | null;
  };
}

export interface CreateExpenseData {
  expense_date: string;
  amount: number;
  purpose: string;
  expense_note?: string;
}

export interface UpdateExpenseData {
  expense_date?: string;
  amount?: number;
  purpose?: string;
  expense_note?: string;
}

export interface CreateExpensePurposeData {
  purpose: string;
}
