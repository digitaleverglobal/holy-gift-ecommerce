// lib/api/server/product-variants.api.ts

import { ProductVariantsResponse } from "@/features/admin/products/types/products.types";
import { cookies } from "next/headers";
import { ProductVariant } from "../../types/purchase.types";

// Fetch all variants for a specific product with optional query parameters (Server-side)
export const getProductVariants = async (
  productId: string,
  params?: {
    page?: number;
    limit?: number;
    sort?: string;
    order?: "asc" | "desc";
    variant_type?: string;
    min_price?: number;
    max_price?: number;
    min_stock?: number;
    max_stock?: number;
    has_sale?: boolean;
  }
): Promise<ProductVariantsResponse> => {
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
    `${process.env.NEXT_PUBLIC_API_URL}/products/${productId}/variants${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch product variants");
  }

  return response.json();
};

// Fetch a single product variant by ID (Server-side)
export const getProductVariant = async (
  variantId: string
): Promise<{ success: boolean; data: ProductVariant }> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/products/variants/${variantId}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch product variant");
  }

  return response.json();
};
