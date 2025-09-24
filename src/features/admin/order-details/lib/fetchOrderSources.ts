import { cookies } from "next/headers";
import { ApiResponse, IOrderSource } from "./types";

/**
 * Get the base URL for API calls
 * @returns string - The base URL for the application
 */
export function getBaseUrl(): string {
  return (
    process.env.NEXTAUTH_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000"
  );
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
