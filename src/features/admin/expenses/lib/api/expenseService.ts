import api from "@/lib/api";
import {
  CreateExpenseData,
  CreateExpensePurposeData,
  Expense,
  ExpensePurpose,
  ExpensePurposesResponse,
  ExpensesResponse,
  ExpenseSummaryResponse,
  UpdateExpenseData,
} from "../../expense/types/expense.types";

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
