import { NextRequest, NextResponse } from "next/server";

// Types for fraud check result
interface FraudCheckResult {
  mobile_number: string;
  total_parcels: number;
  total_delivered: number;
  total_cancel: number;
  success_rate?: number;
  cancel_rate?: number;
  apis: {
    Pathao: {
      total_parcels: number;
      total_delivered_parcels: number;
      total_cancelled_parcels: number;
      success_rate?: number;
      cancel_rate?: number;
    };
    Steadfast: {
      total_parcels: number;
      total_delivered_parcels: number;
      total_cancelled_parcels: number;
      success_rate?: number;
      cancel_rate?: number;
    };
    RedX: {
      total_parcels: number;
      total_delivered_parcels: number;
      total_cancelled_parcels: number;
      success_rate?: number;
      cancel_rate?: number;
    };
    Paperfly: {
      total_parcels: number;
      total_delivered_parcels: number;
      total_cancelled_parcels: number;
      success_rate?: number;
      cancel_rate?: number;
    };
  };
}

// Fetch courier history from proxy API (avoid direct third-party calls)
const fetchCourierHistory = async (
  mobileNumber: string
): Promise<FraudCheckResult> => {
  try {
    // Use the centralized proxy API instead of direct third-party call
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
    const response = await fetch(
      `${baseUrl}/api/courier-history?phone=${encodeURIComponent(mobileNumber)}`
    );

    if (!response.ok) {
      throw new Error(`API request failed with status ${response.status}`);
    }

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || "Failed to fetch courier history");
    }

    return result.data;
  } catch (error) {
    console.error("Error fetching courier history:", error);

    // Return fallback data
    return getEmptyCourierHistory(mobileNumber);
  }
};

// Helper function to return empty courier history
function getEmptyCourierHistory(mobileNumber: string): FraudCheckResult {
  return {
    mobile_number: mobileNumber,
    total_parcels: 0,
    total_delivered: 0,
    total_cancel: 0,
    success_rate: 0,
    cancel_rate: 0,
    apis: {
      Pathao: {
        total_parcels: 0,
        total_delivered_parcels: 0,
        total_cancelled_parcels: 0,
        success_rate: 0,
        cancel_rate: 0,
      },
      Steadfast: {
        total_parcels: 0,
        total_delivered_parcels: 0,
        total_cancelled_parcels: 0,
        success_rate: 0,
        cancel_rate: 0,
      },
      RedX: {
        total_parcels: 0,
        total_delivered_parcels: 0,
        total_cancelled_parcels: 0,
        success_rate: 0,
        cancel_rate: 0,
      },
      Paperfly: {
        total_parcels: 0,
        total_delivered_parcels: 0,
        total_cancelled_parcels: 0,
        success_rate: 0,
        cancel_rate: 0,
      },
    },
  };
}

export async function POST(req: NextRequest) {
  try {
    const { phone_number } = await req.json();

    if (!phone_number) {
      return NextResponse.json(
        { error: "Phone number is required" },
        { status: 400 }
      );
    }

    const courierHistory = await fetchCourierHistory(phone_number);

    return NextResponse.json({
      success: true,
      data: courierHistory,
      message: "Courier history retrieved successfully",
    });
  } catch (error: any) {
    console.error("Error in fraud checker API:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}
