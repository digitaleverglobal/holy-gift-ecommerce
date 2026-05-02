"use client";
import { useState } from "react";
import {
  Search,
  Package,
  CheckCircle,
  XCircle,
  TrendingUp,
  Loader2,
} from "lucide-react";
import OrderHistoryTable from "./OrderHistoryTable";

interface CourierData {
  total_parcels: number;
  total_delivered_parcels: number;
  total_cancelled_parcels: number;
  success_rate?: number;
  cancel_rate?: number;
}

export interface FraudCheckResult {
  mobile_number: string;
  total_parcels: number;
  total_delivered: number;
  total_cancel: number;
  success_rate?: number;
  cancel_rate?: number;
  apis: {
    [key: string]: CourierData;
  };
}

const courierConfig = {
  Pathao: {
    logo: "🏍️",
    color: "border-red-200 bg-gradient-to-br from-red-50 to-rose-100",
    textColor: "text-red-600",
  },
  Steadfast: {
    logo: "⚡",
    color: "border-blue-200 bg-gradient-to-br from-blue-50 to-cyan-100",
    textColor: "text-blue-600",
  },
  RedX: {
    logo: "🚚",
    color: "border-red-200 bg-gradient-to-br from-red-50 to-orange-100",
    textColor: "text-red-600",
  },
  Paperfly: {
    logo: "📦",
    color: "border-green-200 bg-gradient-to-br from-green-50 to-emerald-100",
    textColor: "text-green-600",
  },
};

const fetchCourierHistory = async (
  mobileNumber: string,
): Promise<FraudCheckResult> => {
  try {
    // Use the new fraud check API
    const response = await fetch(
      `/api/fraud-check?phone=${encodeURIComponent(mobileNumber)}`,
    );

    if (!response.ok) {
      throw new Error(`API request failed with status ${response.status}`);
    }

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || "Failed to fetch courier history");
    }

    // Transform the new API response to match the expected format
    const data = result.data;
    const apis: { [key: string]: CourierData } = {};
    let totalParcels = 0;
    let totalDelivered = 0;
    let totalCancel = 0;

    for (const item of data.results || []) {
      if (item.error || item.total === null) continue;

      // Map source to correct courier name
      let courierName =
        item.source.charAt(0).toUpperCase() + item.source.slice(1);
      // Fix Redx -> RedX
      if (courierName === "Redx") {
        courierName = "RedX";
      }

      apis[courierName] = {
        total_parcels: item.total || 0,
        total_delivered_parcels: item.success || 0,
        total_cancelled_parcels: item.failed || 0,
      };

      totalParcels += item.total || 0;
      totalDelivered += item.success || 0;
      totalCancel += item.failed || 0;
    }

    // Ensure all couriers exist in response
    const allCouriers = ["Pathao", "Steadfast", "RedX", "Paperfly"];
    for (const courier of allCouriers) {
      if (!apis[courier]) {
        apis[courier] = {
          total_parcels: 0,
          total_delivered_parcels: 0,
          total_cancelled_parcels: 0,
        };
      }
    }

    return {
      mobile_number: data.phone || mobileNumber,
      total_parcels: totalParcels,
      total_delivered: totalDelivered,
      total_cancel: totalCancel,
      success_rate: totalParcels > 0 ? Math.round((totalDelivered / totalParcels) * 100) : 0,
      cancel_rate: totalParcels > 0 ? Math.round((totalCancel / totalParcels) * 100) : 0,
      apis,
    };
  } catch (error) {
    console.error("Error fetching courier history:", error);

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

export default function FraudChecker() {
  const [mobileNumber, setMobileNumber] = useState("");
  const [searchResult, setSearchResult] = useState<FraudCheckResult | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async () => {
    if (!mobileNumber.trim()) {
      setError("Please enter a mobile number");
      return;
    }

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

  const getCancelRate = (cancelled: number, total: number) => {
    return total > 0 ? Math.round((cancelled / total) * 100) : 0;
  };

  const getRiskLevel = (cancelRate: number) => {
    if (cancelRate >= 30)
      return {
        level: "High Risk",
        color:
          "border-rose-300 bg-gradient-to-r from-red-100 to-rose-200 text-rose-700",
      };
    if (cancelRate >= 15)
      return {
        level: "Medium Risk",
        color:
          "border-amber-300 bg-gradient-to-r from-yellow-100 to-amber-200 text-amber-700",
      };
    return {
      level: "Low Risk",
      color:
        "border-emerald-300 bg-gradient-to-r from-green-100 to-emerald-200 text-emerald-700",
    };
  };

  return (
    <div className="min-h-screen ">
      <div className="">
        <div className="mb-4">
          <h1 className="text-2xl font-semibold text-gray-900">
            Fraud Detection Center
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Advanced courier analytics and risk assessment
          </p>
        </div>

        <div className="bg-gradient-to-t from-indigo-50 to-white border border-gray-200 rounded-lg p-6 mb-6">
          <div className="mb-4">
            <h2 className="text-base font-medium text-gray-900 mb-1">
              Mobile Number Search
            </h2>
            <p className="text-sm text-gray-600">
              Enter a mobile number to check courier delivery history across all
              platforms
            </p>
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Enter mobile number (e.g., 017XXXXXXXX)"
                value={mobileNumber}
                onChange={(e) => {
                  setMobileNumber(e.target.value);
                  setError("");
                }}
                className="w-full h-10 px-3 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-400 focus:border-indigo-400"
                disabled={loading}
              />
              {error && <p className="text-rose-600 text-xs mt-1.5">{error}</p>}
            </div>
            <button
              onClick={handleSearch}
              disabled={loading}
              className="h-10 cursor-pointer px-6 text-sm font-medium bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Searching...
                </div>
              ) : (
                "Search"
              )}
            </button>
          </div>
        </div>

        {searchResult && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-gray-50 to-blue-50 border border-gray-200 rounded-lg p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-600 uppercase tracking-wider mb-2">
                      Total Parcels
                    </p>
                    <p className="text-2xl font-semibold text-gray-900">
                      {searchResult.total_parcels}
                    </p>
                  </div>
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                    <Package className="h-5 w-5 text-gray-600" />
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-green-100 to-teal-100 border border-green-200 rounded-lg p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-600 uppercase tracking-wider mb-2">
                      Delivered
                    </p>
                    <p className="text-2xl font-semibold text-gray-900">
                      {searchResult.total_delivered}
                    </p>
                  </div>
                  <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center border border-green-200">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-red-100 to-pink-100 border border-red-200 rounded-lg p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-600 uppercase tracking-wider mb-2">
                      Cancelled
                    </p>
                    <p className="text-2xl font-semibold text-gray-900">
                      {searchResult.total_cancel}
                    </p>
                  </div>
                  <div className="w-10 h-10 bg-red-50 rounded-lg flex items-center justify-center border border-red-200">
                    <XCircle className="h-5 w-5 text-red-600" />
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-blue-100 to-indigo-100 border border-blue-200 rounded-lg p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-600 uppercase tracking-wider mb-2">
                      Success Rate
                    </p>
                    <p className="text-2xl font-semibold text-gray-900">
                      {searchResult.success_rate ??
                        getSuccessRate(
                          searchResult.total_delivered,
                          searchResult.total_parcels,
                        )}
                      %
                    </p>
                  </div>
                  <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center border border-blue-200">
                    <TrendingUp className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-gray-50 to-indigo-50 border border-gray-200 rounded-lg p-6">
              <div className="mb-4">
                <h2 className="text-base font-medium text-gray-900 mb-1">
                  Risk Assessment
                </h2>
                <p className="text-sm text-gray-600">
                  Based on historical courier data analysis
                </p>
              </div>
              <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg bg-gradient-to-r from-gray-50 to-blue-50">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Mobile Number:{" "}
                    <span className="text-gray-600">
                      {searchResult.mobile_number}
                    </span>
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    Cancel Rate:{" "}
                    {searchResult.cancel_rate ??
                      getCancelRate(
                        searchResult.total_cancel,
                        searchResult.total_parcels,
                      )}
                    %
                  </p>
                </div>
                <div>
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-md text-xs font-medium border ${
                      getRiskLevel(
                        searchResult.cancel_rate ??
                          getCancelRate(
                            searchResult.total_cancel,
                            searchResult.total_parcels,
                          ),
                      ).color
                    }`}
                  >
                    {
                      getRiskLevel(
                        searchResult.cancel_rate ??
                          getCancelRate(
                            searchResult.total_cancel,
                            searchResult.total_parcels,
                          ),
                      ).level
                    }
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-gray-50 to-indigo-50 border border-gray-200 rounded-lg p-6">
              <div className="mb-4">
                <h2 className="text-base font-medium text-gray-900 mb-1">
                  Courier Service Breakdown
                </h2>
                <p className="text-sm text-gray-600">
                  Detailed performance analysis by courier service
                </p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {Object.entries(searchResult.apis).map(
                  ([courierName, data]) => {
                    const config =
                      courierConfig[courierName as keyof typeof courierConfig];
                    const successRate =
                      data.success_rate ??
                      getSuccessRate(
                        data.total_delivered_parcels,
                        data.total_parcels,
                      );
                    const cancelRate =
                      data.cancel_rate ??
                      getCancelRate(
                        data.total_cancelled_parcels,
                        data.total_parcels,
                      );

                    return (
                      <div
                        key={courierName}
                        className={`bg-gradient-to-br from-white to-gray-50 border border-gray-200 rounded-lg p-5 hover:border-gray-300 transition-colors ${config.color}`}
                      >
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-10 h-10 bg-white border border-gray-200 rounded-lg flex items-center justify-center text-lg">
                            {config.logo}
                          </div>
                          <div>
                            <h3 className="text-sm font-medium text-gray-900">
                              {courierName}
                            </h3>
                            <p className="text-xs text-gray-500">
                              Courier Service
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-3 mb-4">
                          <div className="text-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                            <p className="text-lg font-semibold text-gray-900">
                              {data.total_parcels}
                            </p>
                            <p className="text-xs text-gray-600 mt-0.5">
                              Total
                            </p>
                          </div>
                          <div className="text-center p-3 bg-gradient-to-br from-green-50 to-teal-50 rounded-lg border border-green-200">
                            <p className="text-lg font-semibold text-green-600">
                              {data.total_delivered_parcels}
                            </p>
                            <p className="text-xs text-gray-600 mt-0.5">
                              Delivered
                            </p>
                          </div>
                          <div className="text-center p-3 bg-gradient-to-br from-red-50 to-pink-50 rounded-lg border border-red-200">
                            <p className="text-lg font-semibold text-red-600">
                              {data.total_cancelled_parcels}
                            </p>
                            <p className="text-xs text-gray-600 mt-0.5">
                              Cancelled
                            </p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <div className="flex justify-between items-center mb-1.5">
                              <span className="text-xs font-medium text-gray-600">
                                Success Rate
                              </span>
                              <span className="text-xs font-semibold text-gray-900">
                                {successRate}%
                              </span>
                            </div>
                            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-green-400 to-teal-500 transition-all"
                                style={{ width: `${successRate}%` }}
                              ></div>
                            </div>
                          </div>

                          <div className="flex justify-between items-center pt-1">
                            <span className="text-xs font-medium text-gray-600">
                              Cancel Rate
                            </span>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${
                                cancelRate >= 20
                                  ? "border-rose-300 bg-gradient-to-r from-red-50 to-rose-50 text-rose-600"
                                  : cancelRate >= 10
                                    ? "border-amber-300 bg-gradient-to-r from-yellow-50 to-amber-50 text-amber-600"
                                    : "border-emerald-300 bg-gradient-to-r from-green-50 to-emerald-50 text-emerald-600"
                              }`}
                            >
                              {cancelRate}%
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  },
                )}
              </div>
            </div>

            <div className="bg-gradient-to-br from-gray-50 to-indigo-50 border border-gray-200 rounded-lg p-6">
              <div className="mb-4">
                <h2 className="text-base font-medium text-gray-900 mb-1">
                  Performance Analysis
                </h2>
                <p className="text-sm text-gray-600">
                  Comparative performance metrics across all courier services
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {Object.entries(searchResult.apis)
                  .sort(
                    (a, b) =>
                      getSuccessRate(
                        b[1].total_delivered_parcels,
                        b[1].total_parcels,
                      ) -
                      getSuccessRate(
                        a[1].total_delivered_parcels,
                        a[1].total_parcels,
                      ),
                  )
                  .map(([courierName, data], index) => {
                    const config =
                      courierConfig[courierName as keyof typeof courierConfig];
                    const successRate = getSuccessRate(
                      data.total_delivered_parcels,
                      data.total_parcels,
                    );

                    return (
                      <div
                        key={courierName}
                        className="bg-gradient-to-r from-white to-blue-50 flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 border border-gray-200 rounded-lg flex items-center justify-center text-lg bg-white">
                            {config.logo}
                          </div>
                          <div>
                            <h3 className="text-sm font-medium text-gray-900">
                              {courierName}
                            </h3>
                            <p className="text-xs text-gray-500">
                              {data.total_parcels} total parcels
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-lg font-semibold text-gray-900">
                              {successRate}%
                            </p>
                            <p className="text-xs text-gray-500 uppercase tracking-wide">
                              Success Rate
                            </p>
                          </div>
                          {index === 0 && (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium border border-amber-300 bg-gradient-to-r from-amber-50 to-yellow-50 text-amber-600">
                              Best
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

        {searchResult && (
          <div className="mt-6">
            <OrderHistoryTable phone={mobileNumber} />
          </div>
        )}

        {!searchResult && !loading && (
          <div className="bg-gradient-to-br from-white to-blue-50 border border-gray-200 rounded-lg p-12 text-center">
            <div className="mx-auto w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mb-4">
              <Search className="h-6 w-6 text-gray-600" />
            </div>
            <h3 className="text-base font-medium text-gray-900 mb-1">
              Ready to Search
            </h3>
            <p className="text-sm text-gray-600">
              Enter a mobile number above to check courier delivery history
            </p>
            <div className="mt-4">
              <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-gray-50 to-blue-50 border border-gray-200 rounded-md text-xs text-gray-600">
                <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                Supports all major courier services
              </span>
            </div>
          </div>
        )}

        {loading && (
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-gray-50 to-slate-100 border border-gray-200 rounded-lg p-8">
              <div className="text-center">
                <div className="mx-auto w-16 h-16 bg-gradient-to-br from-gray-100 to-blue-100 rounded-xl flex items-center justify-center mb-4 border border-gray-200">
                  <Loader2 className="w-7 h-7 text-gray-600 animate-spin" />
                </div>
                <h3 className="text-base font-medium text-gray-900 mb-2">
                  Analyzing Courier History
                </h3>
                <p className="text-sm text-gray-600">
                  Fetching data from all courier services...
                </p>
                <div className="mt-4 flex items-center justify-center gap-1.5">
                  <div
                    className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                    style={{ animationDelay: "0ms" }}
                  ></div>
                  <div
                    className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                    style={{ animationDelay: "150ms" }}
                  ></div>
                  <div
                    className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                    style={{ animationDelay: "300ms" }}
                  ></div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="bg-gradient-to-br from-gray-50 to-blue-50 border border-gray-200 rounded-lg p-5"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="h-3 bg-gray-200 rounded animate-pulse mb-2 w-20"></div>
                      <div className="h-6 bg-gray-200 rounded animate-pulse w-12"></div>
                    </div>
                    <div className="w-10 h-10 bg-gray-200 rounded-lg animate-pulse"></div>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-gradient-to-br from-gray-50 to-indigo-50 border border-gray-200 rounded-lg p-6">
              <div className="h-4 bg-gray-200 rounded animate-pulse w-32 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded animate-pulse w-48 mb-4"></div>
              <div className="p-4 border border-gray-200 rounded-lg bg-gradient-to-r from-gray-50 to-blue-50">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="h-3 bg-gray-200 rounded animate-pulse w-48 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded animate-pulse w-24"></div>
                  </div>
                  <div className="h-6 bg-gray-200 rounded animate-pulse w-20"></div>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-gray-50 to-indigo-50 border border-gray-200 rounded-lg p-6">
              <div className="h-4 bg-gray-200 rounded animate-pulse w-40 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded animate-pulse w-56 mb-4"></div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="bg-gradient-to-br from-white to-gray-50 border border-gray-200 rounded-lg p-5"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-gray-200 rounded-lg animate-pulse"></div>
                      <div className="flex-1">
                        <div className="h-3 bg-gray-200 rounded animate-pulse w-20 mb-1"></div>
                        <div className="h-3 bg-gray-200 rounded animate-pulse w-24"></div>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3 mb-4">
                      {[1, 2, 3].map((j) => (
                        <div
                          key={j}
                          className="p-3 bg-gray-50 rounded-lg border border-gray-100"
                        >
                          <div className="h-5 bg-gray-200 rounded animate-pulse mb-1"></div>
                          <div className="h-2 bg-gray-200 rounded animate-pulse"></div>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between mb-1.5">
                          <div className="h-3 bg-gray-200 rounded animate-pulse w-16"></div>
                          <div className="h-3 bg-gray-200 rounded animate-pulse w-8"></div>
                        </div>
                        <div className="h-2 bg-gray-200 rounded animate-pulse"></div>
                      </div>
                      <div className="flex justify-between pt-1">
                        <div className="h-3 bg-gray-200 rounded animate-pulse w-16"></div>
                        <div className="h-5 bg-gray-200 rounded animate-pulse w-10"></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
