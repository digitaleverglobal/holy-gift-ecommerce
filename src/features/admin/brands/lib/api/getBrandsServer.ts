"use server";
import { cookies } from "next/headers";

export interface Brand {
  _id: string;
  title: string;
  translation?: string;
  priority: number;
  description?: string;
  image?: string;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
}

export interface BrandsResponse {
  success: boolean;
  data: {
    brands: Brand[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      search: string | null;
      status: string | null;
    };
  };
  timestamp: string;
}

export interface BrandSummaryResponse {
  success: boolean;
  data: {
    total_brands: number;
    active_brands: number;
    inactive_brands: number;
    recent_brands: number;
  };
  timestamp: string;
}

// Fetch all brands with optional query parameters
export const getBrands = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  status?: string;
}): Promise<BrandsResponse> => {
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
    `${process.env.NEXT_PUBLIC_API_URL}/brands${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
      cache: "force-cache",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch brands");
  }

  return response.json();
};

// Fetch brand summary
export const getBrandsSummary = async (): Promise<BrandSummaryResponse> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/brands?summary=true`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
      cache: "force-cache",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch brand summary");
  }

  return response.json();
};

// Fetch a single brand by ID
export const getBrand = async (
  id: string
): Promise<{ success: boolean; data: Brand }> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/brands/${id}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch brand");
  }

  return response.json();
};
