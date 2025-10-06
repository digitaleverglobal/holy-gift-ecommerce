import { useState, useEffect, useCallback } from "react";

export interface OrderTrendDataPoint {
  date: string;
  count: number;
}

export interface OrderTrendStats {
  trendData: OrderTrendDataPoint[];
  totalOrders: number;
  period: {
    start: string;
    end: string;
  };
}

export interface OrderTrendApiResponse {
  success: boolean;
  data: OrderTrendStats;
  message?: string;
}

export const useOrderTrendStats = () => {
  const [stats, setStats] = useState<OrderTrendStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async (dateFrom?: Date, dateTo?: Date) => {
    try {
      setIsLoading(true);
      setError(null);

      // Build URL with date parameters if provided
      let url = "/api/admin/dashboard/order-trend";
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

      const data: OrderTrendApiResponse = await response.json();

      if (data.success) {
        setStats(data.data);
      } else {
        setError("Failed to fetch order trend statistics");
      }
    } catch (err: any) {
      console.error("Order trend fetch error:", err);
      setError(err.message || "An error occurred while fetching data");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, []); // Remove fetchStats dependency to prevent loop

  return {
    stats,
    isLoading,
    error,
    refetch: fetchStats,
  };
};
