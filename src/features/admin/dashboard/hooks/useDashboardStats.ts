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
      console.log("Starting to fetch dashboard stats...");
      setIsLoading(true);
      setError(null);

      const response = await DashboardService.fetchDashboardStats();
      console.log("Dashboard API response:", response);

      if (response.success) {
        console.log("Setting stats data:", response.data);
        setStats(response.data);
        setLastUpdated(new Date());
      } else {
        console.log("API returned success: false");
        setError("Failed to fetch dashboard statistics");
      }
    } catch (err: any) {
      console.error("Dashboard fetch error:", err);
      setError(err.message || "An error occurred while fetching data");
    } finally {
      setIsLoading(false);
      console.log("Dashboard fetch completed");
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
