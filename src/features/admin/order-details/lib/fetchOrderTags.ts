import { ApiResponse, IOrderTag } from "./types";
import { getBaseUrl } from "./fetchOrderSources";
import { cookies } from "next/headers";

/**
 * Fetches order tags from the API
 * @returns Promise<IOrderTag[]> - Array of order tags
 */
export async function fetchOrderTags(): Promise<IOrderTag[]> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  try {
    const baseUrl = getBaseUrl();
    const response = await fetch(`${baseUrl}/api/admin/order-tag`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch order tags: ${response.status}`);
    }

    const data = (await response.json()) as ApiResponse<IOrderTag[]>;
    return data.success ? data.data || [] : [];
  } catch (error) {
    console.error("Error fetching order tags:", error);
    return [];
  }
}
