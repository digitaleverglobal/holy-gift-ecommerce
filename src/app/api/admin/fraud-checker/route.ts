import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  fetchFraudCheckServer,
  type FraudCheckResult,
} from "@/lib/fraud-check/serverFetchFraudCheck";

interface CourierData {
  total_parcels: number;
  total_delivered_parcels: number;
  total_cancelled_parcels: number;
  success_rate?: number;
  cancel_rate?: number;
}

interface LegacyFraudCheckResult {
  mobile_number: string;
  total_parcels: number;
  total_delivered: number;
  total_cancel: number;
  success_rate?: number;
  cancel_rate?: number;
  apis: {
    Pathao: CourierData;
    Steadfast: CourierData;
    RedX: CourierData;
    Paperfly: CourierData;
  };
}

// Convert new API format to legacy format expected by the frontend
function toLegacyFormat(data: FraudCheckResult): LegacyFraudCheckResult {
  return {
    mobile_number: data.mobile_number,
    total_parcels: data.total_parcels,
    total_delivered: data.total_delivered,
    total_cancel: data.total_cancel,
    success_rate:
      data.total_parcels > 0
        ? (data.total_delivered / data.total_parcels) * 100
        : 0,
    cancel_rate:
      data.total_parcels > 0
        ? (data.total_cancel / data.total_parcels) * 100
        : 0,
    apis: {
      Pathao: {
        total_parcels: data.apis.Pathao.total_parcels,
        total_delivered_parcels: data.apis.Pathao.total_delivered_parcels,
        total_cancelled_parcels: data.apis.Pathao.total_cancelled_parcels,
      },
      Steadfast: {
        total_parcels: data.apis.Steadfast.total_parcels,
        total_delivered_parcels: data.apis.Steadfast.total_delivered_parcels,
        total_cancelled_parcels: data.apis.Steadfast.total_cancelled_parcels,
      },
      RedX: {
        total_parcels: data.apis.RedX.total_parcels,
        total_delivered_parcels: data.apis.RedX.total_delivered_parcels,
        total_cancelled_parcels: data.apis.RedX.total_cancelled_parcels,
      },
      Paperfly: {
        total_parcels: data.apis.Paperfly.total_parcels,
        total_delivered_parcels: data.apis.Paperfly.total_delivered_parcels,
        total_cancelled_parcels: data.apis.Paperfly.total_cancelled_parcels,
      },
    },
  };
}

// Helper function to return empty courier history
function getEmptyCourierHistory(mobileNumber: string): LegacyFraudCheckResult {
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
    const session = await getServerAuthSession();

    if (!session || !session.user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { phone_number } = await req.json();

    if (!phone_number) {
      return NextResponse.json(
        { success: false, error: "Phone number is required" },
        { status: 400 }
      );
    }

    // Use new internal fraud check system with user's credentials
    const courierHistory = await fetchFraudCheckServer(
      phone_number,
      session.user._id.toString()
    );

    return NextResponse.json({
      success: true,
      data: toLegacyFormat(courierHistory),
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
