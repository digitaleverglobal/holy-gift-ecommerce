import { useState, useEffect, useCallback } from "react";

export interface TopEmployee {
  employeeId: string;
  employeeName: string;
  employeeEmail: string;
  employeeRole: string;
  totalOrders: number;
  totalAmount: number;
  avgOrderValue: number;
  firstOrderDate: string;
  lastOrderDate: string;
}

export interface TopEmployeesStats {
  employees: TopEmployee[];
  totalEmployees: number;
  totalRevenue: number;
  totalOrders: number;
  period: {
    start: string;
    end: string;
  };
}

export interface TopEmployeesApiResponse {
  success: boolean;
  data: TopEmployeesStats;
  message?: string;
}

export const useTopEmployeesStats = () => {
  const [stats, setStats] = useState<TopEmployeesStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async (dateFrom?: Date, dateTo?: Date) => {
    try {
      setIsLoading(true);
      setError(null);

      // Build URL with date parameters if provided
      let url = "/api/admin/dashboard/top-employees";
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

      const data: TopEmployeesApiResponse = await response.json();

      if (data.success) {
        setStats(data.data);
      } else {
        setError("Failed to fetch top employees statistics");
      }
    } catch (err: any) {
      console.error("Top employees fetch error:", err);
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
