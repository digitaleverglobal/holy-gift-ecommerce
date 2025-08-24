"use server";

import { cookies } from "next/headers";
import {
  GetSuppliersParams,
  Supplier,
  SuppliersResponse,
  SupplierSummaryResponse,
} from "../../types/supplier.types";

// Fetch all suppliers with optional query parameters
export const getSuppliers = async (
  params?: GetSuppliersParams
): Promise<SuppliersResponse> => {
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
    `${process.env.NEXT_PUBLIC_API_URL}/suppliers${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch suppliers");
  }

  return response.json();
};

// Fetch supplier summary
export const getSuppliersSummary =
  async (): Promise<SupplierSummaryResponse> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/suppliers?summary=true`,
      {
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        method: "GET",
      }
    );

    if (!response.ok) {
      throw new Error("Failed to fetch supplier summary");
    }

    return response.json();
  };

// Fetch a single supplier by ID
export const getSupplierById = async (
  id: string
): Promise<{ success: boolean; data: Supplier }> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/suppliers/${id}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch supplier");
  }

  return response.json();
};
