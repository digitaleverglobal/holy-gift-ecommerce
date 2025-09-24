import { ApiResponse, ICustomerTag } from "./types";
import { getBaseUrl } from "./fetchOrderSources";
import { cookies } from "next/headers";

/**
 * Fetches customer tags from the API
 * @returns Promise<ICustomerTag[]> - Array of customer tags
 */
export async function fetchCustomerTags(): Promise<ICustomerTag[]> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  try {
    const baseUrl = getBaseUrl();
    const response = await fetch(`${baseUrl}/api/admin/customer-tag`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch customer tags: ${response.status}`);
    }

    const data = (await response.json()) as ApiResponse<ICustomerTag[]>;
    return data.success ? data.data || [] : [];
  } catch (error) {
    console.error("Error fetching customer tags:", error);
    return [];
  }
}
