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

// Top Employees Types
export interface TopEmployee {
  employeeId: string;
  employeeName: string;
  employeeEmail: string;
  /** Assigned role name from the Role collection; falls back to access level */
  employeeRole: string;
  employeeRoleSlug?: string;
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
  message: string;
  data: TopEmployeesStats;
  timestamp?: string;
}
