"use client";

import { useState } from "react";
import {
  Search,
  Package,
  CheckCircle,
  XCircle,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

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
    [key: string]: CourierData;
  };
}

const courierConfig = {
  Pathao: {
    logo: "🏍️",
    color: "from-red-500 to-red-600",
    bgColor: "bg-red-50",
    textColor: "text-red-700",
  },
  Steadfast: {
    logo: "⚡",
    color: "from-blue-500 to-blue-600",
    bgColor: "bg-blue-50",
    textColor: "text-blue-700",
  },
  RedX: {
    logo: "🚚",
    color: "from-red-600 to-red-700",
    bgColor: "bg-red-50",
    textColor: "text-red-700",
  },
  Paperfly: {
    logo: "📦",
    color: "from-green-500 to-green-600",
    bgColor: "bg-green-50",
    textColor: "text-green-700",
  },
};

// Mock API call function
const fetchCourierHistory = async (
  mobileNumber: string
): Promise<FraudCheckResult> => {
  await new Promise((resolve) => setTimeout(resolve, 1500));

  return {
    mobile_number: mobileNumber,
    total_parcels: 47,
    total_delivered: 38,
    total_cancel: 9,
    apis: {
      Pathao: {
        total_parcels: 15,
        total_delivered_parcels: 12,
        total_cancelled_parcels: 3,
      },
      Steadfast: {
        total_parcels: 12,
        total_delivered_parcels: 10,
        total_cancelled_parcels: 2,
      },
      RedX: {
        total_parcels: 10,
        total_delivered_parcels: 8,
        total_cancelled_parcels: 2,
      },
      Paperfly: {
        total_parcels: 10,
        total_delivered_parcels: 8,
        total_cancelled_parcels: 2,
      },
    },
  };
};

// const fetchCourierHistory = async (mobileNumber: string) => {
//   const res = await fetch("/api/admin/fraud-checker", {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify({ phone_number: mobileNumber }),
//   });
//   const data = await res.json();
//   console.log("fraud data", data);
//   return data;
// };

export default function FraudCheckerPage() {
  const [mobileNumber, setMobileNumber] = useState("");
  const [searchResult, setSearchResult] = useState<FraudCheckResult | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async () => {
    if (!mobileNumber.trim()) {
      setError("Please enter a mobile number");
      return;
    }

    // Basic mobile number validation
    if (!/^(?:\+88)?01[3-9]\d{8}$/.test(mobileNumber.replace(/\s/g, ""))) {
      setError("Please enter a valid Bangladeshi mobile number");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await fetchCourierHistory(mobileNumber);
      setSearchResult(result);
    } catch (err) {
      setError("Failed to fetch courier history. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getSuccessRate = (delivered: number, total: number) => {
    return total > 0 ? Math.round((delivered / total) * 100) : 0;
  };

  const getRiskLevel = (cancelRate: number) => {
    if (cancelRate >= 30)
      return {
        level: "High Risk",
        color: "bg-red-500",
        textColor: "text-red-600",
      };
    if (cancelRate >= 15)
      return {
        level: "Medium Risk",
        color: "bg-yellow-500",
        textColor: "text-yellow-600",
      };
    return {
      level: "Low Risk",
      color: "bg-green-500",
      textColor: "text-green-600",
    };
  };

  return (
    <div className="min-h-screen">
      <div className="w-full">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            Fraud Detection Center
          </h1>
          <p className="text-lg text-gray-600">
            Search mobile numbers to analyze courier delivery patterns and
            identify potential fraud risks
          </p>
        </div>

        {/* Search Section */}
        <Card className="mb-8 shadow-lg border-0 bg-white/70 backdrop-blur-sm">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-2xl">
              <Search className="h-6 w-6 text-indigo-600" />
              Mobile Number Search
            </CardTitle>
            <CardDescription>
              Enter a mobile number to check courier delivery history across all
              platforms
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <div className="flex-1">
                <Input
                  type="text"
                  placeholder="Enter mobile number (e.g., 017XXXXXXXX)"
                  value={mobileNumber}
                  onChange={(e) => {
                    setMobileNumber(e.target.value);
                    setError("");
                  }}
                  className="h-12 text-lg"
                  disabled={loading}
                />
                {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
              </div>
              <Button
                onClick={handleSearch}
                disabled={loading}
                className="h-12 px-8 text-lg bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
              >
                {loading ? "Searching..." : "Search"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results Section */}
        {searchResult && (
          <div className="space-y-8">
            {/* Overview Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card className="shadow-lg border-0 bg-gradient-to-br from-blue-500 to-blue-600 text-white">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-blue-100 text-sm font-medium">
                        Total Parcels
                      </p>
                      <p className="text-3xl font-bold">
                        {searchResult.total_parcels}
                      </p>
                    </div>
                    <Package className="h-8 w-8 text-blue-200" />
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-lg border-0 bg-gradient-to-br from-green-500 to-green-600 text-white">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-green-100 text-sm font-medium">
                        Delivered
                      </p>
                      <p className="text-3xl font-bold">
                        {searchResult.total_delivered}
                      </p>
                    </div>
                    <CheckCircle className="h-8 w-8 text-green-200" />
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-lg border-0 bg-gradient-to-br from-red-500 to-red-600 text-white">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-red-100 text-sm font-medium">
                        Cancelled
                      </p>
                      <p className="text-3xl font-bold">
                        {searchResult.total_cancel}
                      </p>
                    </div>
                    <XCircle className="h-8 w-8 text-red-200" />
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-lg border-0 bg-gradient-to-br from-purple-500 to-purple-600 text-white">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-purple-100 text-sm font-medium">
                        Success Rate
                      </p>
                      <p className="text-3xl font-bold">
                        {getSuccessRate(
                          searchResult.total_delivered,
                          searchResult.total_parcels
                        )}
                        %
                      </p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-purple-200" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Risk Assessment */}
            <Card className="shadow-lg border-0 bg-white/70 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-2xl">Risk Assessment</CardTitle>
                <CardDescription>
                  Based on historical courier data analysis
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between p-6 rounded-lg bg-gradient-to-r from-gray-50 to-gray-100">
                  <div>
                    <p className="text-lg font-semibold text-gray-800">
                      Mobile Number: {searchResult.mobile_number}
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      Cancel Rate:{" "}
                      {Math.round(
                        (searchResult.total_cancel /
                          searchResult.total_parcels) *
                          100
                      )}
                      %
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge
                      variant="secondary"
                      className={`text-lg px-4 py-2 ${
                        getRiskLevel(
                          Math.round(
                            (searchResult.total_cancel /
                              searchResult.total_parcels) *
                              100
                          )
                        ).textColor
                      }`}
                    >
                      {
                        getRiskLevel(
                          Math.round(
                            (searchResult.total_cancel /
                              searchResult.total_parcels) *
                              100
                          )
                        ).level
                      }
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Courier Breakdown */}
            <Card className="shadow-lg border-0 bg-white/70 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-2xl">
                  Courier Service Breakdown
                </CardTitle>
                <CardDescription>
                  Detailed performance analysis by courier service
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {Object.entries(searchResult.apis).map(
                    ([courierName, data]) => {
                      const config =
                        courierConfig[
                          courierName as keyof typeof courierConfig
                        ];
                      const successRate = getSuccessRate(
                        data.total_delivered_parcels,
                        data.total_parcels
                      );
                      const cancelRate = Math.round(
                        (data.total_cancelled_parcels / data.total_parcels) *
                          100
                      );

                      return (
                        <Card
                          key={courierName}
                          className="relative overflow-hidden border-0 shadow-md hover:shadow-lg transition-all duration-300 transform hover:scale-105"
                        >
                          <div
                            className={`absolute inset-0 bg-gradient-to-r ${config.color} opacity-5`}
                          />
                          <CardHeader className="relative">
                            <div className="flex items-center gap-3 mb-2">
                              <div className="text-4xl">{config.logo}</div>
                              <div>
                                <CardTitle className="text-xl">
                                  {courierName}
                                </CardTitle>
                                <CardDescription>
                                  Courier Service
                                </CardDescription>
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent className="relative space-y-4">
                            <div className="grid grid-cols-3 gap-4 text-center">
                              <div className="space-y-1">
                                <p className="text-2xl font-bold text-gray-800">
                                  {data.total_parcels}
                                </p>
                                <p className="text-xs text-gray-500 font-medium">
                                  Total Parcels
                                </p>
                              </div>
                              <div className="space-y-1">
                                <p className="text-2xl font-bold text-green-600">
                                  {data.total_delivered_parcels}
                                </p>
                                <p className="text-xs text-gray-500 font-medium">
                                  Delivered
                                </p>
                              </div>
                              <div className="space-y-1">
                                <p className="text-2xl font-bold text-red-600">
                                  {data.total_cancelled_parcels}
                                </p>
                                <p className="text-xs text-gray-500 font-medium">
                                  Cancelled
                                </p>
                              </div>
                            </div>

                            <div className="space-y-3">
                              <div className="flex justify-between items-center">
                                <span className="text-sm font-medium text-gray-600">
                                  Success Rate
                                </span>
                                <span className="text-sm font-bold text-gray-800">
                                  {successRate}%
                                </span>
                              </div>
                              <Progress value={successRate} className="h-2" />

                              <div className="flex justify-between items-center pt-2">
                                <span className="text-sm font-medium text-gray-600">
                                  Cancel Rate
                                </span>
                                <Badge
                                  variant={
                                    cancelRate >= 20
                                      ? "destructive"
                                      : cancelRate >= 10
                                      ? "secondary"
                                      : "default"
                                  }
                                  className="text-xs"
                                >
                                  {cancelRate}%
                                </Badge>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    }
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Detailed Analysis */}
            <Card className="shadow-lg border-0 bg-white/70 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-2xl">Performance Analysis</CardTitle>
                <CardDescription>
                  Comparative performance metrics across all courier services
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {Object.entries(searchResult.apis)
                    .sort(
                      (a, b) =>
                        getSuccessRate(
                          b[1].total_delivered_parcels,
                          b[1].total_parcels
                        ) -
                        getSuccessRate(
                          a[1].total_delivered_parcels,
                          a[1].total_parcels
                        )
                    )
                    .map(([courierName, data], index) => {
                      const config =
                        courierConfig[
                          courierName as keyof typeof courierConfig
                        ];
                      const successRate = getSuccessRate(
                        data.total_delivered_parcels,
                        data.total_parcels
                      );

                      return (
                        <div
                          key={courierName}
                          className="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-gray-50 to-gray-100 hover:from-gray-100 hover:to-gray-200 transition-all duration-200"
                        >
                          <div className="flex items-center gap-4">
                            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-white shadow-md">
                              <span className="text-2xl">{config.logo}</span>
                            </div>
                            <div>
                              <h3 className="font-semibold text-lg text-gray-800">
                                {courierName}
                              </h3>
                              <p className="text-sm text-gray-600">
                                {data.total_parcels} total parcels
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-6">
                            <div className="text-right">
                              <p className="text-2xl font-bold text-gray-800">
                                {successRate}%
                              </p>
                              <p className="text-xs text-gray-500">
                                Success Rate
                              </p>
                            </div>

                            {index === 0 && (
                              <Badge className="bg-gradient-to-r from-yellow-400 to-yellow-500 text-yellow-900 font-semibold">
                                Best Performer
                              </Badge>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* No Results State */}
        {!searchResult && !loading && (
          <div className="text-center py-16">
            <div className="mx-auto w-24 h-24 bg-gradient-to-r from-indigo-100 to-purple-100 rounded-full flex items-center justify-center mb-6">
              <Search className="h-12 w-12 text-indigo-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">
              Ready to Search
            </h3>
            <p className="text-gray-600">
              Enter a mobile number above to check courier delivery history
            </p>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="text-center py-16">
            <div className="mx-auto w-24 h-24 bg-gradient-to-r from-indigo-100 to-purple-100 rounded-full flex items-center justify-center mb-6 animate-pulse">
              <Search className="h-12 w-12 text-indigo-600 animate-spin" />
            </div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">
              Analyzing Courier History
            </h3>
            <p className="text-gray-600">
              Fetching data from all courier services...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
