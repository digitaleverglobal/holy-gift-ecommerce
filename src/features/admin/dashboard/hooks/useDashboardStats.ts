import React, { useState, useCallback, useRef, useEffect } from "react";
import { DashboardStats } from "../types/dashboard.types";
import { DashboardService } from "../services/dashboardService";

export const useDashboardStats = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Use refs to prevent infinite calls and track call state
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const currentCallRef = useRef<string | null>(null);
  const isLoadingRef = useRef(false);
  const lastCallTimeRef = useRef<number>(0);
  const lastCallIdRef = useRef<string | null>(null);

  const fetchStats = useCallback(async (dateFrom?: Date, dateTo?: Date) => {
    // Create unique call identifier based on dates
    const callId = `${dateFrom?.getTime() || "no-from"}-${
      dateTo?.getTime() || "no-to"
    }`;
    const now = Date.now();

    // Prevent duplicate calls with the same parameters
    if (isLoadingRef.current && currentCallRef.current === callId) {
      console.log("Preventing duplicate API call (already loading):", callId);
      return;
    }

    // Prevent the same call within 2 seconds
    if (
      lastCallIdRef.current === callId &&
      now - lastCallTimeRef.current < 2000
    ) {
      console.log(
        "Preventing duplicate API call (too recent):",
        callId,
        "last call was",
        now - lastCallTimeRef.current,
        "ms ago"
      );
      return;
    }

    // Clear any existing debounce
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Update call tracking
    lastCallIdRef.current = callId;
    lastCallTimeRef.current = now;

    // Debounce the API call
    debounceRef.current = setTimeout(async () => {
      // Double-check we're not already loading this exact call
      if (isLoadingRef.current && currentCallRef.current === callId) {
        return;
      }

      try {
        console.log("Fetching dashboard stats with dates:", {
          dateFrom,
          dateTo,
          callId,
        });

        isLoadingRef.current = true;
        currentCallRef.current = callId;
        setIsLoading(true);
        setError(null);

        const response = await DashboardService.fetchDashboardStats(
          dateFrom,
          dateTo
        );

        if (response.success) {
          setStats(response.data);
          setLastUpdated(new Date());
        } else {
          setError("Failed to fetch dashboard statistics");
        }
      } catch (err: any) {
        console.error("Error fetching dashboard stats:", err);
        setError(err.message || "An error occurred while fetching data");
      } finally {
        isLoadingRef.current = false;
        currentCallRef.current = null;
        setIsLoading(false);
      }
    }, 300); // 300ms debounce
  }, []); // Empty dependency array to prevent re-creation

  const refetch = useCallback((dateFrom?: Date, dateTo?: Date) => {
    console.log("Refetch called with:", { dateFrom, dateTo });
    fetchStats(dateFrom, dateTo);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      // Reset loading state on cleanup
      isLoadingRef.current = false;
      currentCallRef.current = null;
      lastCallIdRef.current = null;
      lastCallTimeRef.current = 0;
    };
  }, []);

  return {
    stats,
    isLoading,
    error,
    lastUpdated,
    refetch,
  };
};
