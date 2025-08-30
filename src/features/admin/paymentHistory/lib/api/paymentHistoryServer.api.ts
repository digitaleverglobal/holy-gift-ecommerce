// lib/api/server/paymentHistory.api.ts
"use server";
import { cookies } from "next/headers";
import {
  PaymentHistory,
  PaymentHistoryResponse,
  PaymentHistorySummaryResponse,
} from "../../types/paymentHistoryTypes";

// Fetch all payment history with optional query parameters (Server-side)
export const getPaymentHistory = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  supplier_id?: string;
  start_date?: string;
  end_date?: string;
}): Promise<PaymentHistoryResponse> => {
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
    `${process.env.NEXT_PUBLIC_API_URL}/payment-history${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch payment history");
  }

  return response.json();
};

// Fetch payment history summary (Server-side)
export const getPaymentHistorySummary =
  async (): Promise<PaymentHistorySummaryResponse> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/payment-history?summary=true`,
      {
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        method: "GET",
      }
    );

    if (!response.ok) {
      throw new Error("Failed to fetch payment history summary");
    }

    return response.json();
  };

// Fetch a single payment history record by ID (Server-side)
export const getPaymentHistoryById = async (
  id: string
): Promise<{ success: boolean; data: PaymentHistory }> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/payment-history/${id}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch payment history record");
  }

  return response.json();
};
