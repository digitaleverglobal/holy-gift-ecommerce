import { useState, useEffect, useCallback } from "react";
import {
  fetchCourierHistory,
  fetchBatchCourierHistory,
  FraudCheckResult,
} from "@/lib/api/courier-history";

/**
 * Hook to fetch courier history for a single phone number
 */
export const useCourierHistory = (phoneNumber: string | null | undefined) => {
  const [data, setData] = useState<FraudCheckResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchHistory = useCallback(async () => {
    if (!phoneNumber) {
      setData(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await fetchCourierHistory(phoneNumber);
      setData(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err
          : new Error("Failed to fetch courier history")
      );
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [phoneNumber]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return { data, loading, error, refetch: fetchHistory };
};

/**
 * Hook to fetch courier history for multiple phone numbers
 * Returns a map of phone numbers to their courier history
 */
export const useBatchCourierHistory = (
  phoneNumbers: string[],
  options: { enabled?: boolean; batchSize?: number } = {}
) => {
  const { enabled = true, batchSize = 10 } = options;
  const [dataMap, setDataMap] = useState<Map<string, FraudCheckResult>>(
    new Map()
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchHistories = useCallback(async () => {
    if (!enabled || phoneNumbers.length === 0) {
      setDataMap(new Map());
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await fetchBatchCourierHistory(phoneNumbers, batchSize);
      setDataMap(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err
          : new Error("Failed to fetch courier histories")
      );
      setDataMap(new Map());
    } finally {
      setLoading(false);
    }
  }, [phoneNumbers, enabled, batchSize]);

  useEffect(() => {
    fetchHistories();
  }, [fetchHistories]);

  return { dataMap, loading, error, refetch: fetchHistories };
};

/**
 * Hook to lazy load courier history on demand
 * Useful for rendering rows where courier history is only fetched when needed
 */
export const useLazyCourierHistory = () => {
  const [dataCache, setDataCache] = useState<Map<string, FraudCheckResult>>(
    new Map()
  );
  const [loadingMap, setLoadingMap] = useState<Map<string, boolean>>(new Map());

  const fetchHistory = useCallback(
    async (phoneNumber: string) => {
      // Return cached data if available
      if (dataCache.has(phoneNumber)) {
        return dataCache.get(phoneNumber)!;
      }

      // Check if already loading
      if (loadingMap.get(phoneNumber)) {
        return null;
      }

      // Mark as loading
      setLoadingMap((prev) => new Map(prev).set(phoneNumber, true));

      try {
        const result = await fetchCourierHistory(phoneNumber);

        // Cache the result
        setDataCache((prev) => new Map(prev).set(phoneNumber, result));

        return result;
      } catch (error) {
        console.error("Failed to fetch courier history:", error);
        return null;
      } finally {
        // Mark as not loading
        setLoadingMap((prev) => {
          const newMap = new Map(prev);
          newMap.delete(phoneNumber);
          return newMap;
        });
      }
    },
    [dataCache, loadingMap]
  );

  const getCachedHistory = useCallback(
    (phoneNumber: string) => {
      return dataCache.get(phoneNumber) || null;
    },
    [dataCache]
  );

  const isLoading = useCallback(
    (phoneNumber: string) => {
      return loadingMap.get(phoneNumber) || false;
    },
    [loadingMap]
  );

  return {
    fetchHistory,
    getCachedHistory,
    isLoading,
    clearCache: () => setDataCache(new Map()),
  };
};
