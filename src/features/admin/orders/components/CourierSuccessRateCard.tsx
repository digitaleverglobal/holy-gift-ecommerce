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
  customer?: {
    total_orders: number;
    completed_orders: number;
    cancelled_orders: number;
    success_rate: number;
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

// Generic statistics card for different data types
interface StatisticsCardProps {
  title: string;
  total: number;
  success: number;
  failed: number;
  successRate: number;
  color: string;
  labels: {
    total: string;
    success: string;
    failed: string;
  };
  size?: number;
}

function StatisticsCard({
  title,
  total,
  success,
  failed,
  successRate,
  color,
  labels,
  size = 70,
}: StatisticsCardProps) {
  return (
    <div className="text-center space-y-2">
      <CircularProgress percentage={successRate} color={color} size={size} />
      <div>
        <h3 className="font-semibold text-gray-900 text-sm">{title}</h3>
        <p className="text-xs text-gray-600">
          {labels.total}: {total}
        </p>
        <p className="text-xs text-green-600">
          {labels.success}: {success}
        </p>
        <p className="text-xs text-red-600">
          {labels.failed}: {failed}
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
    <div className="border-l-2 border-gray-200 pl-4">
      <StatisticsCard
        title="All Couriers"
        total={overallData.total_parcels}
        success={overallData.total_delivered}
        failed={overallData.total_cancel}
        successRate={overallData.success_rate}
        color="blue"
        labels={{
          total: "Total Parcels",
          success: "Delivered",
          failed: "Cancelled",
        }}
        size={80}
      />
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
  const [customerData, setCustomerData] = useState<{
    total_orders: number;
    completed_orders: number;
    cancelled_orders: number;
    success_rate: number;
  } | null>(null);

  // Format phone number to ensure +88 prefix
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

  const fetchCourierData = async (rawPhone: string) => {
    if (!rawPhone || rawPhone.length < 10) {
      setCourierData(null);
      return;
    }

    const phone = formatPhoneNumber(rawPhone);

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

        // Fetch customer order statistics using the same logic as order details
        try {
          const customerResponse = await fetch(
            `/api/admin/customer/stats?phone=${encodeURIComponent(phone)}`
          );
          if (customerResponse.ok) {
            const customerResult = await customerResponse.json();
            if (customerResult.success && customerResult.data) {
              const customerStats = {
                total_orders: customerResult.data.total_orders || 0,
                completed_orders: customerResult.data.completed_orders || 0,
                cancelled_orders: customerResult.data.cancelled_orders || 0,
                success_rate:
                  customerResult.data.total_orders > 0
                    ? Math.round(
                        (customerResult.data.completed_orders /
                          customerResult.data.total_orders) *
                          100
                      )
                    : 0,
              };
              setCustomerData(customerStats);
            } else {
              // API returned success but no data - set zeros for new customer
              setCustomerData({
                total_orders: 0,
                completed_orders: 0,
                cancelled_orders: 0,
                success_rate: 0,
              });
            }
          } else {
            // API request failed - set zeros
            setCustomerData({
              total_orders: 0,
              completed_orders: 0,
              cancelled_orders: 0,
              success_rate: 0,
            });
          }
        } catch (customerError) {
          console.warn("Could not fetch customer statistics:", customerError);
          // Network or other error - set zeros (same as order details fallback)
          setCustomerData({
            total_orders: 0,
            completed_orders: 0,
            cancelled_orders: 0,
            success_rate: 0,
          });
        }
      } else {
        throw new Error(result.error || "Failed to fetch courier data");
      }
    } catch (err) {
      console.error("Error fetching courier data:", err);
      setError(err instanceof Error ? err.message : "Unknown error occurred");
      setCourierData(null);
      setCustomerData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (mobileNumber && mobileNumber.length >= 10) {
        fetchCourierData(mobileNumber);
      } else {
        setCourierData(null);
        setCustomerData(null);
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

  if (!mobileNumber || mobileNumber.length < 10) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900">
            🚚 Courier Success Rate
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
            🚚 Courier Success Rate
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {/* Skeleton loaders for courier cards */}
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="text-center space-y-2 animate-pulse">
                <div className="mx-auto w-[70px] h-[70px] bg-gray-200 rounded-full"></div>
                <div className="space-y-1">
                  <div className="h-4 bg-gray-200 rounded w-16 mx-auto"></div>
                  <div className="h-3 bg-gray-200 rounded w-12 mx-auto"></div>
                  <div className="h-3 bg-gray-200 rounded w-14 mx-auto"></div>
                  <div className="h-3 bg-gray-200 rounded w-12 mx-auto"></div>
                </div>
              </div>
            ))}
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
            🚚 Courier Success Rate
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
            🚚 Courier Success Rate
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
          🚚 Courier Success Rate
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {/* Individual courier cards - same order as order details */}
          {Object.entries(courierData.apis)
            .filter(([courierName]) =>
              ["Pathao", "Steadfast", "RedX", "Paperfly"].includes(courierName)
            )
            .map(([courierName, data]) => (
              <CourierSuccessCard
                key={courierName}
                courierName={courierName}
                courierData={data}
                color={courierColors[courierName as keyof typeof courierColors]}
              />
            ))}

          {/* All Couriers success card - same as order details */}
          <OverallSuccessCard
            overallData={{
              total_parcels: courierData.total_parcels,
              total_delivered: courierData.total_delivered,
              total_cancel: courierData.total_cancel,
              success_rate: courierData.success_rate,
            }}
          />

          {/* HolyGift customer history card - always show, same as order details */}
          <div className="border-l-2 border-gray-200 pl-4">
            <StatisticsCard
              title="HolyGift"
              total={customerData?.total_orders || 0}
              success={customerData?.completed_orders || 0}
              failed={customerData?.cancelled_orders || 0}
              successRate={customerData?.success_rate || 0}
              color="gray"
              labels={{
                total: "Total Orders",
                success: "Completed",
                failed: "Cancelled",
              }}
              size={80}
            />
          </div>
        </div>

        {/* Additional info text - same as order details */}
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
