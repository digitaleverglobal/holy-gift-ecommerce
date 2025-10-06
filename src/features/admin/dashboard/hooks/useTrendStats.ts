import { useState, useEffect, useCallback } from "react";

export interface OrderTrendDataPoint {
  date: string;
  count: number;
}

export interface SalesTrendDataPoint {
  date: string;
  amount: number;
  orderCount: number;
}

export interface OrderTrendStats {
  trendData: OrderTrendDataPoint[];
  totalOrders: number;
  period: {
    start: string;
    end: string;
  };
}

export interface SalesTrendStats {
  trendData: SalesTrendDataPoint[];
  totalSales: number;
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

export interface SalesTrendApiResponse {
  success: boolean;
  data: SalesTrendStats;
  message?: string;
}

export interface TopProduct {
  id: string;
  name: string;
  image: string;
  slug: string;
  totalUnits: number;
  totalAmount: number;
  orderCount: number;
}

export interface TopProductsStats {
  products: TopProduct[];
  totalAmount: number;
  totalUnits: number;
  period: {
    start: string;
    end: string;
  };
}

export interface TopProductsApiResponse {
  success: boolean;
  data: TopProductsStats;
  message?: string;
}

export interface OrderSourceValue {
  name: string;
  amount: number;
  orderCount: number;
}

export interface OrderSourceValueStats {
  orderSourceValueDistribution: Record<
    string,
    { amount: number; orderCount: number }
  >;
  totalAmount: number;
  totalOrders: number;
  period: {
    start: string;
    end: string;
  };
}

export interface OrderSourceValueApiResponse {
  success: boolean;
  data: OrderSourceValueStats;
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

export const useSalesTrendStats = () => {
  const [stats, setStats] = useState<SalesTrendStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async (dateFrom?: Date, dateTo?: Date) => {
    try {
      setIsLoading(true);
      setError(null);

      // Build URL with date parameters if provided
      let url = "/api/admin/dashboard/sales-trend";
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

      const data: SalesTrendApiResponse = await response.json();

      if (data.success) {
        setStats(data.data);
      } else {
        setError("Failed to fetch sales trend statistics");
      }
    } catch (err: any) {
      console.error("Sales trend fetch error:", err);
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

export const useTopProductsStats = () => {
  const [stats, setStats] = useState<TopProductsStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async (dateFrom?: Date, dateTo?: Date) => {
    try {
      setIsLoading(true);
      setError(null);

      // Build URL with date parameters if provided
      let url = "/api/admin/dashboard/top-products";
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

      const data: TopProductsApiResponse = await response.json();

      if (data.success) {
        setStats(data.data);
      } else {
        setError("Failed to fetch top products statistics");
      }
    } catch (err: any) {
      console.error("Top products fetch error:", err);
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

export const useOrderSourceValueStats = () => {
  const [stats, setStats] = useState<OrderSourceValueStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async (dateFrom?: Date, dateTo?: Date) => {
    try {
      setIsLoading(true);
      setError(null);

      // Build URL with date parameters if provided
      let url = "/api/admin/dashboard/order-source-values";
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

      const data: OrderSourceValueApiResponse = await response.json();

      if (data.success) {
        setStats(data.data);
      } else {
        setError("Failed to fetch order source value statistics");
      }
    } catch (err: any) {
      console.error("Order source value fetch error:", err);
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
