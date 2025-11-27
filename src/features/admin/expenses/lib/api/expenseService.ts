// ------------------------
// Generic Fetch Helper
// ------------------------
const BASE_URL = "/api/admin"; // keep empty to use same-origin backend

async function fetchAPI<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE_URL}${url}`, {
    headers: {
      "Content-Type": "application/json",
    },
    ...options,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `API Error (${response.status}): ${errorText || response.statusText}`
    );
  }

  return response.json();
}

// ------------------------
// IMPORT TYPES
// ------------------------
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

// ------------------------
// Expense Purpose APIs
// ------------------------
export const getExpensePurposes = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
}): Promise<ExpensePurposesResponse> => {
  const query = new URLSearchParams();

  if (params?.page) query.append("page", params.page.toString());
  if (params?.limit) query.append("limit", params.limit.toString());
  if (params?.sort) query.append("sort", params.sort);
  if (params?.order) query.append("order", params.order);
  if (params?.search) query.append("search", params.search);

  return fetchAPI(`/expenses/expense-purposes?${query.toString()}`);
};

export const getExpensePurpose = async (
  id: string
): Promise<{ success: boolean; data: ExpensePurpose }> => {
  return fetchAPI(`/expenses/expense-purposes/${id}`);
};

export const createExpensePurpose = async (
  data: CreateExpensePurposeData
): Promise<{ success: boolean; data: ExpensePurpose }> => {
  return fetchAPI(`/expenses/expense-purposes`, {
    method: "POST",
    body: JSON.stringify(data),
  });
};

export const updateExpensePurpose = async (
  id: string,
  data: CreateExpensePurposeData
): Promise<{ success: boolean; data: ExpensePurpose }> => {
  return fetchAPI(`/expenses/expense-purposes/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
};

export const deleteExpensePurpose = async (
  id: string
): Promise<{ success: boolean }> => {
  return fetchAPI(`/expenses/expense-purposes/${id}`, {
    method: "DELETE",
  });
};

// ------------------------
// Expense APIs
// ------------------------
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
  const query = new URLSearchParams();

  if (params?.page) query.append("page", params.page.toString());
  if (params?.limit) query.append("limit", params.limit.toString());
  if (params?.sort) query.append("sort", params.sort);
  if (params?.order) query.append("order", params.order);
  if (params?.search) query.append("search", params.search);
  if (params?.purpose) query.append("purpose", params.purpose);
  if (params?.start_date) query.append("start_date", params.start_date);
  if (params?.end_date) query.append("end_date", params.end_date);
  if (params?.min_amount)
    query.append("min_amount", params.min_amount.toString());
  if (params?.max_amount)
    query.append("max_amount", params.max_amount.toString());

  return fetchAPI(`/expenses?${query.toString()}`);
};

export const getExpensesSummary = async (): Promise<ExpenseSummaryResponse> => {
  return fetchAPI(`/expenses?summary=true`);
};

export const getExpense = async (
  id: string
): Promise<{ success: boolean; data: Expense }> => {
  return fetchAPI(`/expenses/${id}`);
};

export const createExpense = async (
  data: CreateExpenseData
): Promise<{ success: boolean; data: Expense }> => {
  return fetchAPI(`/expenses`, {
    method: "POST",
    body: JSON.stringify(data),
  });
};

export const updateExpense = async (
  id: string,
  data: UpdateExpenseData
): Promise<{ success: boolean; data: Expense }> => {
  return fetchAPI(`/expenses/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
};

export const deleteExpense = async (
  id: string
): Promise<{ success: boolean }> => {
  return fetchAPI(`/expenses/${id}`, {
    method: "DELETE",
  });
};
