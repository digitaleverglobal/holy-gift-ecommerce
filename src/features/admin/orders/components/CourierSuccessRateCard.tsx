"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchCourierHistory } from "@/lib/api/courier-history";

interface CircularProgressProps {
  percentage: number;
  color: string;
  size?: number;
  strokeWidth?: number;
}

function CircularProgress({
  percentage,
  color,
  size = 80,
  strokeWidth = 6,
}: CircularProgressProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  const getColorClasses = (color: string) => {
    switch (color) {
      case "red":
        return "stroke-red-500";
      case "yellow":
        return "stroke-yellow-500";
      case "green":
        return "stroke-green-500";
      case "blue":
        return "stroke-blue-500";
      case "gray":
        return "stroke-gray-400";
      default:
        return "stroke-gray-400";
    }
  };

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="transform -rotate-90">
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="none"
          className="text-gray-200"
        />
        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={getColorClasses(color)}
          style={{
            transition: "stroke-dashoffset 0.5s ease-in-out",
          }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-lg font-semibold text-gray-900">
          {percentage}%
        </span>
      </div>
    </div>
  );
}

interface CourierSuccessCardProps {
  courierData: {
    courierName: string;
    total: number;
    success: number;
    failed: number;
    successRate: number;
    color: string;
  };
}

function CourierSuccessCard({ courierData }: CourierSuccessCardProps) {
  // Get descriptive labels based on courier type
  const getLabels = (courierName: string) => {
    if (courierName === "HolyGift") {
      return {
        total: "Total ",
        success: "Completed",
        failed: "Cancelled",
      };
    } else if (courierName === "All Couriers") {
      return {
        total: "Total ",
        success: "Delivered",
        failed: "Cancelled",
      };
    } else {
      return {
        total: "Total",
        success: "Success",
        failed: "Failed",
      };
    }
  };

  const labels = getLabels(courierData.courierName);

  return (
    <div className="text-center space-y-2">
      <CircularProgress
        percentage={courierData.successRate}
        color={courierData.color}
      />
      <div>
        <h3 className="font-semibold text-gray-900">
          {courierData.courierName}
        </h3>
        <p className="text-sm text-gray-600">
          {labels.total}: {courierData.total}
        </p>
        <p className="text-sm text-green-600">
          {labels.success}: {courierData.success}
        </p>
        <p className="text-sm text-red-600">
          {labels.failed}: {courierData.failed}
        </p>
      </div>
    </div>
  );
}

interface CourierSuccessRateCardProps {
  mobileNumber: string;
}

export function CourierSuccessRateCard({
  mobileNumber,
}: CourierSuccessRateCardProps) {
  const [courierData, setCourierData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  console.log(
    "🔍 CourierSuccessRateCard rendered with mobileNumber:",
    mobileNumber
  );

  // Helper function to format phone number
  const formatPhoneNumber = (phone: string): string => {
    // Remove any spaces, dashes, or other non-numeric characters except +
    let cleanPhone = phone.replace(/[^\d+]/g, "");

    // If it already starts with +88, use as is
    if (cleanPhone.startsWith("+88")) {
      return cleanPhone;
    }

    // If it starts with 88, add +
    if (cleanPhone.startsWith("88")) {
      return "+" + cleanPhone;
    }

    // If it starts with 01 or 1 (local format), add +88
    if (cleanPhone.startsWith("01")) {
      return "+88" + cleanPhone;
    }

    if (cleanPhone.startsWith("1") && cleanPhone.length === 10) {
      return "+880" + cleanPhone;
    }

    // Default: add +88 prefix
    return "+88" + cleanPhone;
  };

  useEffect(() => {
    const fetchCourierData = async () => {
      console.log(
        "📱 useEffect triggered with mobileNumber:",
        mobileNumber,
        "length:",
        mobileNumber?.length
      );

      if (!mobileNumber || mobileNumber.length < 10) {
        console.log("❌ Mobile number too short or empty, clearing data");
        setCourierData(null);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const formattedPhone = formatPhoneNumber(mobileNumber);
        console.log("📞 Fetching courier data for:", formattedPhone);

        // Fetch courier history and customer stats in parallel using the utility
        const [courierHistory, customerRes] = await Promise.all([
          fetchCourierHistory(formattedPhone),
          fetch(`/api/admin/customer/stats?phone=${formattedPhone}`),
        ]);

        if (!customerRes.ok) {
          throw new Error("Failed to fetch customer stats");
        }

        const customerData = await customerRes.json();

        console.log("✅ Courier data received:", {
          courierHistory,
          customer: customerData,
        });

        // Calculate success rates - same as order details API
        const calculateSuccessRate = (delivered: number, total: number) => {
          return total > 0 ? Math.round((delivered / total) * 100) : 0;
        };

        // Build data structure matching order details API exactly
        const courierSuccessRates = {
          pathao: {
            total: courierHistory.apis.Pathao.total_parcels,
            success: courierHistory.apis.Pathao.total_delivered_parcels,
            failed: courierHistory.apis.Pathao.total_cancelled_parcels,
            percentage: calculateSuccessRate(
              courierHistory.apis.Pathao.total_delivered_parcels,
              courierHistory.apis.Pathao.total_parcels
            ),
          },
          steadfast: {
            total: courierHistory.apis.Steadfast.total_parcels,
            success: courierHistory.apis.Steadfast.total_delivered_parcels,
            failed: courierHistory.apis.Steadfast.total_cancelled_parcels,
            percentage: calculateSuccessRate(
              courierHistory.apis.Steadfast.total_delivered_parcels,
              courierHistory.apis.Steadfast.total_parcels
            ),
          },
          redx: {
            total: courierHistory.apis.RedX.total_parcels,
            success: courierHistory.apis.RedX.total_delivered_parcels,
            failed: courierHistory.apis.RedX.total_cancelled_parcels,
            percentage: calculateSuccessRate(
              courierHistory.apis.RedX.total_delivered_parcels,
              courierHistory.apis.RedX.total_parcels
            ),
          },
          paperfly: {
            total: courierHistory.apis.Paperfly.total_parcels,
            success: courierHistory.apis.Paperfly.total_delivered_parcels,
            failed: courierHistory.apis.Paperfly.total_cancelled_parcels,
            percentage: calculateSuccessRate(
              courierHistory.apis.Paperfly.total_delivered_parcels,
              courierHistory.apis.Paperfly.total_parcels
            ),
          },
          all: {
            total: courierHistory.total_parcels,
            success: courierHistory.total_delivered,
            failed: courierHistory.total_cancel,
            percentage: calculateSuccessRate(
              courierHistory.total_delivered,
              courierHistory.total_parcels
            ),
          },
          customer: {
            total: customerData.data.total_orders,
            success: customerData.data.completed_orders,
            failed: customerData.data.cancelled_orders,
            percentage: customerData.data.success_rate,
          },
        };

        setCourierData(courierSuccessRates);
      } catch (err: any) {
        console.error("Error fetching courier data:", err);
        setError(err.message || "Failed to fetch courier data");
        setCourierData(null);
      } finally {
        setLoading(false);
      }
    };

    // Debounce the API call
    const timeoutId = setTimeout(fetchCourierData, 500);
    return () => clearTimeout(timeoutId);
  }, [mobileNumber]);

  if (!courierData && !loading && !error) {
    console.log("⚠️ Not rendering: no data, not loading, no error");
    return null;
  }

  console.log("✅ Rendering component with state:", {
    hasCourierData: !!courierData,
    loading,
    error,
    dataKeys: courierData ? Object.keys(courierData) : [],
  });
  if (!courierData && !loading && !error) {
    return null;
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900">
            Courier Success Rate
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-sm text-gray-500">Loading courier data...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900">
            Courier Success Rate
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-sm text-red-500">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!courierData) {
    return null;
  }

  // Transform data from object to array exactly like OrderDetailsPage
  const courierSuccessRatesArray = Object.entries(courierData)
    .filter(([k]) =>
      ["pathao", "steadfast", "redx", "paperfly", "all", "customer"].includes(k)
    )
    .map(([k, v]: any) => {
      // Handle special display names - EXACT SAME LOGIC AS ORDER DETAILS
      let courierName = k.charAt(0).toUpperCase() + k.slice(1);
      let color =
        v.percentage > 80 ? "green" : v.percentage > 50 ? "yellow" : "red";

      if (k === "all") {
        courierName = "All Couriers";
        color = "blue"; // Different color for overall stats
      } else if (k === "customer") {
        courierName = "HolyGift";
        color = "gray"; // Different color for customer stats
      }

      return {
        courierName,
        total: v.total,
        success: v.success,
        failed: v.failed,
        successRate: v.percentage,
        color,
      };
    });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900">
          Courier Success Rate
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
          {courierSuccessRatesArray.map((courier, index) => (
            <CourierSuccessCard key={index} courierData={courier} />
          ))}
        </div>

        {/* Additional info text */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            এই গ্রাহকের জন্য বিভিন্ন কুরিয়ার এর সফল ডেলিভারি রেট এবং অর্ডার
            ইতিহাস
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Customer's courier success rates and order history statistics
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
