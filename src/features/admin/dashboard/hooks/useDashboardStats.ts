import { useState, useEffect } from "react";
import { DashboardStats } from "../types/dashboard.types";
import { DashboardService } from "../services/dashboardService";

export const useDashboardStats = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchStats = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await DashboardService.fetchDashboardStats();

      if (response.success) {
        setStats(response.data);
        setLastUpdated(new Date());
      } else {
        setError("Failed to fetch dashboard statistics");
      }
    } catch (err: any) {
      setError(err.message || "An error occurred while fetching data");
    } finally {
      setIsLoading(false);
    }
  };

  const refetch = () => {
    fetchStats();
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return {
    stats,
    isLoading,
    error,
    lastUpdated,
    refetch,
  };
};
