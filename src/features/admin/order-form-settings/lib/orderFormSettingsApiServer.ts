import axios from "axios";
import { env } from "@/config";
import { cookies } from "next/headers";
import { IOrderFormSettings } from "../types/orderFormSettingsTypes";

export async function getOrderFormSettings() {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const url = `${env.NEXT_PUBLIC_API_URL}/admin/order-form-settings`;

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
    console.error("Error in getOrderFormSettings:", error);

    // Return default settings on error
    return {
      success: false,
      data: {
        show_district: true,
        district_required: true,
        show_thana: true,
        thana_required: true,
        show_email: false,
        email_required: false,
      } as IOrderFormSettings,
      message: "Failed to fetch settings, using defaults",
    };
  }
}

export async function updateOrderFormSettings(
  settings: Partial<IOrderFormSettings>,
) {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const url = `${env.NEXT_PUBLIC_API_URL}/admin/order-form-settings`;

    const response = await axios.put(url, settings, {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
    });

    return response.data;
  } catch (error) {
    console.error("Error in updateOrderFormSettings:", error);
    throw error;
  }
}
