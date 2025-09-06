import { ProductVariantsResponse } from "@/features/admin/products/types/products.types";
import { cookies } from "next/headers";

// Fetch all product variants with optional query parameters (Server-side)
export const getProductVariants = async (
  page: number = 1,
  limit: number = 50,
  sort: string = "created_at",
  order: "asc" | "desc" = "desc",
  productId?: string,
  search?: string
): Promise<ProductVariantsResponse> => {
  const params = {
    page,
    limit,
    sort,
    order,
    product_id: productId,
    search,
  };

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
    `${process.env.NEXT_PUBLIC_API_URL}/products/variants${queryString}`,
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
