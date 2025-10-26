import axios from "axios";
import { IOrderLimiterSettings } from "../types/orderLimitTypes";
import { env } from "@/config";
import { cookies } from "next/headers";

export interface OrderLimiterServerResponse {
  success: boolean;
  data?: IOrderLimiterSettings;
  message?: string;
}

/**
 * Get order limiter settings on server-side
 */
export async function getOrderLimiterSettings(): Promise<OrderLimiterServerResponse> {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const url = `${env.NEXT_PUBLIC_API_URL}/order-limiter`;

    const response = await axios.get(url, {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
    });

    // Handle the response structure
    if (response.data.success && response.data.data) {
      return {
        success: true,
        data: response.data.data,
        message: response.data.message,
      };
    }

    return response.data;
  } catch (error) {
    console.error("Error fetching order limiter settings on server:", error);

    // Return default settings on error
    return {
      success: false,
      data: {
        enable_order_limiter: false,
        time_limit_minutes: 60,
        maximum_orders: 1,
        check_by_device_id: true,
        check_by_ip_address: false,
        check_by_phone_number: false,
        enable_success_rate_blocking: false,
        minimum_success_rate: 50,
        success_rate_failure_message:
          "Your order cannot be processed due to security concerns. Please contact customer support.",
        custom_message:
          "You are allowed to place maximum {max_orders} order(s) within {block_time} hours. Please try again later.",
      } as IOrderLimiterSettings,
      message: "Failed to fetch settings, using defaults",
    };
  }
}

/**
 * Update order limiter settings on server-side (if needed for server actions)
 */
export async function updateOrderLimiterSettings(
  settings: Partial<IOrderLimiterSettings>
): Promise<OrderLimiterServerResponse> {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const url = `${env.NEXT_PUBLIC_API_URL}/order-limiter`;

    const response = await axios.put(url, settings, {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
    });

    return response.data;
  } catch (error) {
    console.error("Error updating order limiter settings on server:", error);

    if (axios.isAxiosError(error) && error.response) {
      return {
        success: false,
        message: error.response.data.message || "Failed to update settings",
      };
    }

    return {
      success: false,
      message: "Failed to update order limiter settings",
    };
  }
}
