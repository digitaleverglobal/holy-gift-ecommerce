// lib/api/server/purchase.api.ts

import { cookies } from "next/headers";
import {
  Purchase,
  PurchaseForView,
  PurchasesResponse,
  PurchaseSummaryResponse,
} from "../../types/purchase.types";

// Fetch all purchases with optional query parameters (Server-side)
export const getPurchases = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  supplier_id?: string;
  status?: string;
  start_date?: string;
  end_date?: string;
}): Promise<PurchasesResponse> => {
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
    `${process.env.NEXT_PUBLIC_API_URL}/purchase${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch purchases");
  }

  return response.json();
};

// Fetch purchase summary (Server-side)
export const getPurchasesSummary =
  async (): Promise<PurchaseSummaryResponse> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/purchase?summary=true`,
      {
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        method: "GET",
      }
    );

    if (!response.ok) {
      throw new Error("Failed to fetch purchase summary");
    }

    return response.json();
  };

// Fetch a single purchase by ID (Server-side)
export const getPurchase = async (
  id: string
): Promise<{ success: boolean; data: PurchaseForView }> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/purchase/${id}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch purchase");
  }

  return response.json();
};
