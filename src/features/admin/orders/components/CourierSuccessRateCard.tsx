"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CourierData {
  total_parcels: number;
  total_delivered_parcels: number;
  total_cancelled_parcels: number;
  success_rate: number;
  cancel_rate: number;
}

interface FraudCheckResult {
  mobile_number: string;
  total_parcels: number;
  total_delivered: number;
  total_cancel: number;
  success_rate: number;
  cancel_rate: number;
  apis: {
    Pathao: CourierData;
    Steadfast: CourierData;
    RedX: CourierData;
    Paperfly: CourierData;
  };
}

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
        <span className="text-sm font-semibold text-gray-900">
          {percentage}%
        </span>
      </div>
    </div>
  );
}

interface CourierSuccessCardProps {
  courierName: string;
  courierData: CourierData;
  color: string;
}

function CourierSuccessCard({
  courierName,
  courierData,
  color,
}: CourierSuccessCardProps) {
  return (
    <div className="text-center space-y-2">
      <CircularProgress
        percentage={courierData.success_rate}
        color={color}
        size={70}
      />
      <div>
        <h3 className="font-semibold text-gray-900 text-sm">{courierName}</h3>
        <p className="text-xs text-gray-600">
          Total: {courierData.total_parcels}
        </p>
        <p className="text-xs text-green-600">
          Success: {courierData.total_delivered_parcels}
        </p>
        <p className="text-xs text-red-600">
          Failed: {courierData.total_cancelled_parcels}
        </p>
      </div>
    </div>
  );
}

interface OverallSuccessCardProps {
  overallData: {
    total_parcels: number;
    total_delivered: number;
    total_cancel: number;
    success_rate: number;
  };
}

function OverallSuccessCard({ overallData }: OverallSuccessCardProps) {
  const getOverallColor = (successRate: number) => {
    if (successRate >= 80) return "green";
    if (successRate >= 60) return "yellow";
    return "red";
  };

  return (
    <div className="text-center space-y-2 border-l-2 border-gray-200 pl-4">
      <CircularProgress
        percentage={overallData.success_rate}
        color={getOverallColor(overallData.success_rate)}
        size={80}
      />
      <div>
        <h3 className="font-semibold text-gray-900 text-sm">Overall</h3>
        <p className="text-xs text-gray-600">
          Total: {overallData.total_parcels}
        </p>
        <p className="text-xs text-green-600">
          Success: {overallData.total_delivered}
        </p>
        <p className="text-xs text-red-600">
          Failed: {overallData.total_cancel}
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
  const [courierData, setCourierData] = useState<FraudCheckResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCourierData = async (phone: string) => {
    if (!phone || phone.length < 11) {
      setCourierData(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/admin/fraud-checker", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phone_number: phone }),
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch courier data: ${response.status}`);
      }

      const result = await response.json();

      if (result.success && result.data) {
        setCourierData(result.data);
      } else {
        throw new Error(result.error || "Failed to fetch courier data");
      }
    } catch (err) {
      console.error("Error fetching courier data:", err);
      setError(err instanceof Error ? err.message : "Unknown error occurred");
      setCourierData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (mobileNumber && mobileNumber.length >= 11) {
        fetchCourierData(mobileNumber);
      } else {
        setCourierData(null);
      }
    }, 500); // 500ms debounce

    return () => clearTimeout(timeoutId);
  }, [mobileNumber]);

  const courierColors = {
    Pathao: "red",
    Steadfast: "blue",
    RedX: "red",
    Paperfly: "green",
  };

  if (!mobileNumber || mobileNumber.length < 11) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900">
            Courier Success Rate
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-sm text-gray-500">
              Enter a mobile number to view courier success rates
            </p>
          </div>
        </CardContent>
      </Card>
    );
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
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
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
            <p className="text-sm text-red-600">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!courierData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900">
            Courier Success Rate
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-sm text-gray-500">
              No courier data available for this number
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900">
          Courier Success Rate
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {/* Individual courier cards */}
          {Object.entries(courierData.apis).map(([courierName, data]) => (
            <CourierSuccessCard
              key={courierName}
              courierName={courierName}
              courierData={data}
              color={courierColors[courierName as keyof typeof courierColors]}
            />
          ))}

          {/* Overall success card */}
          <OverallSuccessCard
            overallData={{
              total_parcels: courierData.total_parcels,
              total_delivered: courierData.total_delivered,
              total_cancel: courierData.total_cancel,
              success_rate: courierData.success_rate,
            }}
          />
        </div>

        {/* Additional info text */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            এই গ্রাহকের জন্য বিভিন্ন কুরিয়ার এর সফল ডেলিভারি রেট
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
