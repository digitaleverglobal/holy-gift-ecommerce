"use server";
import { cookies } from "next/headers";
import {
  HighlightProductType,
  HighlightProduct,
  HighlightProductTypesResponse,
  HighlightProductsResponse,
  HighlightProductTypeSummaryResponse,
  HighlightProductSummaryResponse,
} from "../../types";

// Fetch all highlight product types with optional query parameters
export const getHighlightProductTypes = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  status?: string;
  include_products?: boolean;
}): Promise<HighlightProductTypesResponse> => {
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
    `${process.env.NEXT_PUBLIC_API_URL}/api/admin/highlight-product-types${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch highlight product types");
  }

  return response.json();
};

// Fetch highlight product types summary
export const getHighlightProductTypesSummary =
  async (): Promise<HighlightProductTypeSummaryResponse> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/admin/highlight-product-types?summary=true`,
      {
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        method: "GET",
      }
    );

    if (!response.ok) {
      throw new Error("Failed to fetch highlight product types summary");
    }

    return response.json();
  };

// Fetch a single highlight product type by ID
export const getHighlightProductType = async (
  id: string
): Promise<{ success: boolean; data: HighlightProductType }> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/admin/highlight-product-types/${id}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch highlight product type");
  }

  return response.json();
};

// Fetch all highlight products with optional query parameters
export const getHighlightProducts = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  status?: string;
  highlight_type_id?: string;
  populate?: boolean;
}): Promise<HighlightProductsResponse> => {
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
    `${process.env.NEXT_PUBLIC_API_URL}/api/admin/highlight-products${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch highlight products");
  }

  return response.json();
};

// Fetch highlight products summary
export const getHighlightProductsSummary =
  async (): Promise<HighlightProductSummaryResponse> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/admin/highlight-products?summary=true`,
      {
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        method: "GET",
      }
    );

    if (!response.ok) {
      throw new Error("Failed to fetch highlight products summary");
    }

    return response.json();
  };

// Fetch a single highlight product by ID
export const getHighlightProduct = async (
  id: string
): Promise<{ success: boolean; data: HighlightProduct }> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/admin/highlight-products/${id}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch highlight product");
  }

  return response.json();
};
