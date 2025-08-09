import api from "@/lib/api";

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

// Expense Purpose APIs
export const getExpensePurposes = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
}): Promise<ExpensePurposesResponse> => {
  const response = await api.get("/expenses/expense-purposes", { params });
  return response.data;
};

export const getExpensePurpose = async (
  id: string
): Promise<{ success: boolean; data: ExpensePurpose }> => {
  const response = await api.get(`/expenses/expense-purposes/${id}`);
  return response.data;
};

export const createExpensePurpose = async (
  data: CreateExpensePurposeData
): Promise<{ success: boolean; data: ExpensePurpose }> => {
  const response = await api.post("/expenses/expense-purposes", data);
  return response.data;
};

export const updateExpensePurpose = async (
  id: string,
  data: CreateExpensePurposeData
): Promise<{ success: boolean; data: ExpensePurpose }> => {
  const response = await api.put(`/expenses/expense-purposes/${id}`, data);
  return response.data;
};

export const deleteExpensePurpose = async (
  id: string
): Promise<{ success: boolean }> => {
  const response = await api.delete(`/expenses/expense-purposes/${id}`);
  return response.data;
};

// Expense APIs
export const getExpenses = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  purpose?: string;
  start_date?: string;
  end_date?: string;
  min_amount?: number;
  max_amount?: number;
}): Promise<ExpensesResponse> => {
  const response = await api.get("/expenses", { params });
  return response.data;
};

export const getExpensesSummary = async (): Promise<ExpenseSummaryResponse> => {
  const response = await api.get("/expenses?summary=true");
  return response.data;
};

export const getExpense = async (
  id: string
): Promise<{ success: boolean; data: Expense }> => {
  const response = await api.get(`/expenses/${id}`);
  return response.data;
};

export const createExpense = async (
  data: CreateExpenseData
): Promise<{ success: boolean; data: Expense }> => {
  const response = await api.post("/expenses", data);
  return response.data;
};

export const updateExpense = async (
  id: string,
  data: UpdateExpenseData
): Promise<{ success: boolean; data: Expense }> => {
  const response = await api.put(`/expenses/${id}`, data);
  return response.data;
};

export const deleteExpense = async (
  id: string
): Promise<{ success: boolean }> => {
  const response = await api.delete(`/expenses/${id}`);
  return response.data;
};
