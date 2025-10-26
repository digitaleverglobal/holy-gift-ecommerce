export interface DashboardStats {
  totalOrders: {
    current: number;
    previous: number;
    completed: number;
    trend: number;
  };
  totalSales: {
    current: number;
    previous: number;
    trend: number;
  };
  totalRevenue: {
    current: number;
    previous: number;
    trend: number;
  };
  totalCustomers: {
    current: number;
    description: string;
  };
  averageOrderValue: {
    current: number;
    previous: number;
    trend: number;
  };
  conversionRate: {
    current: number;
    description: string;
  };
  courierOrders: {
    current: number;
    description: string;
  };
  returnRate: {
    current: number;
    previous: number;
    trend: number;
  };
  paymentBreakdown: Record<
    string,
    {
      count: number;
      totalAmount: number;
    }
  >;
  statusDistribution: Record<string, number>;
  period: {
    current: {
      start: string;
      end: string;
    };
    previous: {
      start: string;
      end: string;
    };
  };
}

export interface StatCard {
  title: string;
  value: string | number;
  description: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

export interface DashboardApiResponse {
  success: boolean;
  message: string;
  data: DashboardStats;
  timestamp?: string;
}
