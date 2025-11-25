import { cookies } from "next/headers";
import {
  ProductReportFilters,
  ProductReportResponse,
  ProductDetailReportResponse,
  ProductDetailReportFilters,
} from "../../types/products-report.types";

export async function getProductsReportServer(
  params?: ProductReportFilters
): Promise<ProductReportResponse> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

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

  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/reports/products${queryString}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      throw new Error(
        `Failed to fetch products report: ${response.statusText}`
      );
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching products report:", error);
    throw error;
  }
}

export async function getProductDetailReportServer(
  variantId: string,
  params?: ProductDetailReportFilters
): Promise<ProductDetailReportResponse> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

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

  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/reports/products/${variantId}${queryString}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      throw new Error(
        `Failed to fetch product detail report: ${response.statusText}`
      );
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching product detail report:", error);
    throw error;
  }
}
