import { NextRequest } from "next/server";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";

interface CourierData {
  total_parcels: number;
  total_delivered_parcels: number;
  total_cancelled_parcels: number;
}

interface FraudCheckResult {
  mobile_number: string;
  total_parcels: number;
  total_delivered: number;
  total_cancel: number;
  apis: {
    Pathao: CourierData;
    Steadfast: CourierData;
    RedX: CourierData;
    Paperfly: CourierData;
  };
}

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

    // Add timeout to prevent hanging requests - increased to 10 seconds for slow third-party API
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    const response = await fetch(`https://ci.aisheba.com/api/${mobileNumber}`, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
      },
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.warn(
        `Courier API returned status ${response.status} for ${mobileNumber}`
      );
      throw new Error(`API request failed with status ${response.status}`);
    }

    const details = await response.json();
    const Summaries = details?.data?.Summaries || {};

    // Safely extract values with fallbacks
    const steadfast = Summaries.Steadfast || {};
    const redx = Summaries.RedX || {};
    const pathao = Summaries.Pathao || {};
    const paperfly = Summaries.Paperfly || {};

    // Calculate totals
    const totalParcels =
      (steadfast["Total Parcels"] || 0) +
      (redx["Total Parcels"] || 0) +
      (pathao["Total Delivery"] || 0) +
      (paperfly["Total Parcels"] || 0);

    const totalDelivered =
      (steadfast["Delivered Parcels"] || 0) +
      (redx["Delivered Parcels"] || 0) +
      (pathao["Successful Delivery"] || 0) +
      (paperfly["Delivered Parcels"] || 0);

    const totalCancel =
      (steadfast["Canceled Parcels"] || 0) +
      (redx["Canceled Parcels"] || 0) +
      (pathao["Canceled Delivery"] || 0) +
      (paperfly["Canceled Parcels"] || 0);

    const result: FraudCheckResult = {
      mobile_number: mobileNumber,
      total_parcels: totalParcels,
      total_delivered: totalDelivered,
      total_cancel: totalCancel,
      apis: {
        Pathao: {
          total_parcels: pathao["Total Delivery"] || 0,
          total_delivered_parcels: pathao["Successful Delivery"] || 0,
          total_cancelled_parcels: pathao["Canceled Delivery"] || 0,
        },
        Steadfast: {
          total_parcels: steadfast["Total Parcels"] || 0,
          total_delivered_parcels: steadfast["Delivered Parcels"] || 0,
          total_cancelled_parcels: steadfast["Canceled Parcels"] || 0,
        },
        RedX: {
          total_parcels: redx["Total Parcels"] || 0,
          total_delivered_parcels: redx["Delivered Parcels"] || 0,
          total_cancelled_parcels: redx["Canceled Parcels"] || 0,
        },
        Paperfly: {
          total_parcels: paperfly["Total Parcels"] || 0,
          total_delivered_parcels: paperfly["Delivered Parcels"] || 0,
          total_cancelled_parcels: paperfly["Canceled Parcels"] || 0,
        },
      },
    };

    return createSuccessResponse(result);
  } catch (error) {
    const mobileNumber = new URL(request.url).searchParams.get("phone") || "";

    // Log different error types differently
    if (error instanceof Error && error.name === "AbortError") {
      console.warn(
        `Courier API timeout for ${mobileNumber} - returning empty data`
      );
    } else {
      console.error(
        `Error fetching courier history for ${mobileNumber}:`,
        error
      );
    }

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
