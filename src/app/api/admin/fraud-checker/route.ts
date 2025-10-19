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

// Fetch courier history from external API
const fetchCourierHistory = async (
  mobileNumber: string
): Promise<FraudCheckResult> => {
  try {
    await new Promise((resolve) => setTimeout(resolve, 15));

    const response = await fetch(`https://ci.aisheba.com/api/${mobileNumber}`);

    if (!response.ok) {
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

    // Helper function to calculate safe percentage
    const calculatePercentage = (value: number, total: number) => {
      return total > 0 ? Math.round((value / total) * 100) : 0;
    };

    return {
      mobile_number: mobileNumber,
      total_parcels: totalParcels,
      total_delivered: totalDelivered,
      total_cancel: totalCancel,
      // Add calculated percentages for easier frontend usage
      success_rate: calculatePercentage(totalDelivered, totalParcels),
      cancel_rate: calculatePercentage(totalCancel, totalParcels),
      apis: {
        Pathao: {
          total_parcels: pathao["Total Delivery"] || 0,
          total_delivered_parcels: pathao["Successful Delivery"] || 0,
          total_cancelled_parcels: pathao["Canceled Delivery"] || 0,
          success_rate: calculatePercentage(
            pathao["Successful Delivery"] || 0,
            pathao["Total Delivery"] || 0
          ),
          cancel_rate: calculatePercentage(
            pathao["Canceled Delivery"] || 0,
            pathao["Total Delivery"] || 0
          ),
        },
        Steadfast: {
          total_parcels: steadfast["Total Parcels"] || 0,
          total_delivered_parcels: steadfast["Delivered Parcels"] || 0,
          total_cancelled_parcels: steadfast["Canceled Parcels"] || 0,
          success_rate: calculatePercentage(
            steadfast["Delivered Parcels"] || 0,
            steadfast["Total Parcels"] || 0
          ),
          cancel_rate: calculatePercentage(
            steadfast["Canceled Parcels"] || 0,
            steadfast["Total Parcels"] || 0
          ),
        },
        RedX: {
          total_parcels: redx["Total Parcels"] || 0,
          total_delivered_parcels: redx["Delivered Parcels"] || 0,
          total_cancelled_parcels: redx["Canceled Parcels"] || 0,
          success_rate: calculatePercentage(
            redx["Delivered Parcels"] || 0,
            redx["Total Parcels"] || 0
          ),
          cancel_rate: calculatePercentage(
            redx["Canceled Parcels"] || 0,
            redx["Total Parcels"] || 0
          ),
        },
        Paperfly: {
          total_parcels: paperfly["Total Parcels"] || 0,
          total_delivered_parcels: paperfly["Delivered Parcels"] || 0,
          total_cancelled_parcels: paperfly["Canceled Parcels"] || 0,
          success_rate: calculatePercentage(
            paperfly["Delivered Parcels"] || 0,
            paperfly["Total Parcels"] || 0
          ),
          cancel_rate: calculatePercentage(
            paperfly["Canceled Parcels"] || 0,
            paperfly["Total Parcels"] || 0
          ),
        },
      },
    };
  } catch (error) {
    console.error("Error fetching courier history:", error);

    // Return fallback data in case of error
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
};

export async function POST(req: NextRequest) {
  try {
    const { phone_number } = await req.json();

    console.log("Fraud checker API called with phone:", phone_number);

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
