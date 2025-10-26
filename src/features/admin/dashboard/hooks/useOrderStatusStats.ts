import { useState, useEffect, useCallback } from "react";

export interface OrderStatusStats {
  statusDistribution: Record<string, number>;
  districtDistribution?: Array<{
    district: string;
    count: number;
    totalAmount: number;
  }>;
  totalOrders: number;
  period: {
    start: string;
    end: string;
  };
}

export interface OrderStatusApiResponse {
  success: boolean;
  data: OrderStatusStats;
  message?: string;
}

export const useOrderStatusStats = () => {
  const [stats, setStats] = useState<OrderStatusStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async (dateFrom?: Date, dateTo?: Date) => {
    try {
      console.log("Order status stats API call:", { dateFrom, dateTo });
      setIsLoading(true);
      setError(null);

      // Build URL with date parameters if provided
      let url = "/api/admin/dashboard/stats";
      const searchParams = new URLSearchParams();

      if (dateFrom) {
        searchParams.append("dateFrom", dateFrom.toISOString());
      }
      if (dateTo) {
        searchParams.append("dateTo", dateTo.toISOString());
      }

      if (searchParams.toString()) {
        url += `?${searchParams.toString()}`;
      }

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const apiResponse = await response.json();

      if (apiResponse.success) {
        // Transform the dashboard stats to match our interface
        const transformedData: OrderStatusStats = {
          statusDistribution: apiResponse.data.statusDistribution,
          districtDistribution: apiResponse.data.districtDistribution,
          totalOrders:
            typeof apiResponse.data.totalOrders === "object"
              ? apiResponse.data.totalOrders.current
              : apiResponse.data.totalOrders,
          period: apiResponse.data.period?.current || {
            start: new Date().toISOString(),
            end: new Date().toISOString(),
          },
        };
        setStats(transformedData);
      } else {
        setError("Failed to fetch order status statistics");
      }
    } catch (err: any) {
      console.error("Order status fetch error:", err);
      setError(err.message || "An error occurred while fetching data");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, []); // Empty dependency array to prevent infinite loop

  return {
    stats,
    isLoading,
    error,
    refetch: fetchStats,
  };
};
