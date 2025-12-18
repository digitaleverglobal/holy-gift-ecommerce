import { NextRequest } from "next/server";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { fetchCourierHistoryFromAPI } from "@/lib/courier-history/fetchCourierHistory";

/**
 * Proxy API endpoint for fetching courier history
 * This avoids CORS issues by making the request from the server
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const mobileNumber = searchParams.get("phone");

    if (!mobileNumber) {
      return new Response(
        JSON.stringify({ error: "Phone number is required" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    // Use shared courier history fetching function
    const result = await fetchCourierHistoryFromAPI(mobileNumber);

    return createSuccessResponse(result);
  } catch (error) {
    const mobileNumber = new URL(request.url).searchParams.get("phone") || "";
    console.error(`Error in courier history proxy for ${mobileNumber}:`, error);

    // Return fallback data in case of error (don't fail the request)
    return createSuccessResponse({
      mobile_number: mobileNumber,
      total_parcels: 0,
      total_delivered: 0,
      total_cancel: 0,
      apis: {
        Pathao: {
          total_parcels: 0,
          total_delivered_parcels: 0,
          total_cancelled_parcels: 0,
        },
        Steadfast: {
          total_parcels: 0,
          total_delivered_parcels: 0,
          total_cancelled_parcels: 0,
        },
        RedX: {
          total_parcels: 0,
          total_delivered_parcels: 0,
          total_cancelled_parcels: 0,
        },
        Paperfly: {
          total_parcels: 0,
          total_delivered_parcels: 0,
          total_cancelled_parcels: 0,
        },
      },
    });
  }
}
