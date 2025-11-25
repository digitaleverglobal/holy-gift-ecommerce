"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ICourierSuccessRate } from "@/features/admin/order-details/types/order-details";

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
  courierData: ICourierSuccessRate;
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

interface CODCourierSuccessRateSectionProps {
  courierSuccessRates: ICourierSuccessRate[];
}

export function CODCourierSuccessRateSection({
  courierSuccessRates,
}: CODCourierSuccessRateSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900">
          Courier Success Rate
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
          {courierSuccessRates.map((courier, index) => (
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
