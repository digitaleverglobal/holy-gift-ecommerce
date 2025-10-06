import { useState, useEffect, useCallback } from "react";

export interface TopCustomer {
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  totalOrders: number;
  totalAmount: number;
  avgOrderValue: number;
  firstOrderDate: string;
  lastOrderDate: string;
}

export interface TopCustomersStats {
  customers: TopCustomer[];
  totalCustomers: number;
  totalRevenue: number;
  totalOrders: number;
  period: {
    start: string;
    end: string;
  };
}

export interface TopCustomersApiResponse {
  success: boolean;
  data: TopCustomersStats;
  message?: string;
}

export const useTopCustomersStats = () => {
  const [stats, setStats] = useState<TopCustomersStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async (dateFrom?: Date, dateTo?: Date) => {
    try {
      setIsLoading(true);
      setError(null);

      // Build URL with date parameters if provided
      let url = "/api/admin/dashboard/top-customers";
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

      const data: TopCustomersApiResponse = await response.json();

      if (data.success) {
        setStats(data.data);
      } else {
        setError("Failed to fetch top customers statistics");
      }
    } catch (err: any) {
      console.error("Top customers fetch error:", err);
      setError(err.message || "An error occurred while fetching data");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, []);

  return {
    stats,
    isLoading,
    error,
    refetch: fetchStats,
  };
};
