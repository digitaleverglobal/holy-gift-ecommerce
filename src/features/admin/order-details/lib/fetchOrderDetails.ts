import { cookies } from "next/headers";
import { getBaseUrl } from "./fetchOrderSources";

// Define the order details response interface
export interface IOrderDetailsResponse {
  success: boolean;
  data?: any;
  message?: string;
  timestamp?: string;
}

/**
 * Fetches order details from the API
 * @param orderId - The ID of the order to fetch
 * @returns Promise<any> - Order details data or null if not found
 */
export async function fetchOrderDetails(orderId: string): Promise<any | null> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  try {
    const baseUrl = getBaseUrl();
    const response = await fetch(
      `${baseUrl}/api/admin/order-management/${orderId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
      }
    );

    if (!response.ok) {
      if (response.status === 404) {
        console.warn(`Order not found: ${orderId}`);
        return null;
      }
      if (response.status === 401) {
        throw new Error("Unauthorized - Please log in");
      }
      if (response.status === 403) {
        // Handle authorization errors (permission denied)
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.error?.message ||
            "You do not have permission to view this order"
        );
      }
      throw new Error(`Failed to fetch order details: ${response.status}`);
    }

    const data = (await response.json()) as IOrderDetailsResponse;

    if (data.success && data.data) {
      return data.data;
    } else {
      console.warn(`No order data returned for ID: ${orderId}`);
      return null;
    }
  } catch (error) {
    console.error("Error fetching order details:", error);
    throw error; // Re-throw to let the caller handle the error
  }
}

/**
 * Fetches order details with error handling (returns null on error instead of throwing)
 * @param orderId - The ID of the order to fetch
 * @returns Promise<any | null> - Order details data or null if error/not found
 */
export async function fetchOrderDetailsSafe(
  orderId: string
): Promise<any | null> {
  try {
    return await fetchOrderDetails(orderId);
  } catch (error) {
    console.error("Error fetching order details (safe):", error);
    return null;
  }
}
