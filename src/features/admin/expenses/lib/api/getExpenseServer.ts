import { cookies } from "next/headers";
import {
  ExpensePurposesResponse,
  ExpensesResponse,
  ExpenseSummaryResponse,
} from "../../expense/types/expense.types";

export const getExpensePurposes = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
}): Promise<ExpensePurposesResponse> => {
  //   const response = await api.get("/expenses/expense-purposes", { params });
  //   return response.data;
  const queryString = params
    ? "?" +
      Object.entries(params)
        .filter(([_, v]) => v !== undefined && v !== null && v !== "")
        .map(
          ([k, v]) =>
            `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`
        )
        .join("&")
    : "";
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/expenses/expense-purposes${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );
  return response.json();
};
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
  //   const response = await api.get("/expenses", { params });
  //   return response.data;
  const queryString = params
    ? "?" +
      Object.entries(params)
        .filter(([_, v]) => v !== undefined && v !== null && v !== "")
        .map(
          ([k, v]) =>
            `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`
        )
        .join("&")
    : "";
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/expenses${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );
  return response.json();
};

export const getExpensesSummary = async (params?: {
  start_date?: string;
  end_date?: string;
}): Promise<ExpenseSummaryResponse> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const queryString = params
    ? "?" +
      Object.entries({ summary: "true", ...params })
        .filter(([_, v]) => v !== undefined && v !== null && v !== "")
        .map(
          ([k, v]) =>
            `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`
        )
        .join("&")
    : "?summary=true";

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/expenses${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );
  return response.json();
};
