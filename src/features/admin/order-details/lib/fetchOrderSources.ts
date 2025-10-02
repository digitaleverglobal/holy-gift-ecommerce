import { cookies } from "next/headers";
import { ApiResponse, IOrderSource } from "./types";
import { env } from "@/config";

/**
 * Get the base URL for API calls
 * @returns string - The base URL for the application
 */
export function getBaseUrl(): string {
  return env.NEXT_PUBLIC_BASE_URL;
}

/**
 * Fetches order sources from the API
 * @returns Promise<IOrderSource[]> - Array of order sources
 */
export async function fetchOrderSources(): Promise<IOrderSource[]> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  try {
    const baseUrl = getBaseUrl();
    const response = await fetch(`${baseUrl}/api/admin/order-source`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch order sources: ${response.status}`);
    }

    const data = (await response.json()) as ApiResponse<IOrderSource[]>;
    return data.success ? data.data || [] : [];
  } catch (error) {
    console.error("Error fetching order sources:", error);
    return [];
  }
}
