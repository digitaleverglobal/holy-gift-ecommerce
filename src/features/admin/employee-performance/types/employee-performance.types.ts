// Employee Performance Types
export interface EmployeePerformance {
  _id: string;
  employee: {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    image?: string;
    role: string;
  };
  totalAssigned: number;
  totalAssignedAmount: number;
  completedOrders: number;
  completedAmount: number;
  deliveredOrders: number;
  deliveredAmount: number;
  cancelledOrders: number;
  cancelledAmount: number;
  pendingOrders: number;
  pendingAmount: number;
  processingOrders: number;
  inCourierOrders: number;
  returnedOrders: number;
  otherStatusOrders: number;
  performancePercentage: number;
  totalOrderAmount: number;
  avgCompletionTime?: number; // in hours
  lastActiveDate?: string;
  /** Every order status, keyed by slug */
  statusCounts?: Record<string, { count: number; amount: number }>;
  /** Completed + delivered + hand-delivery completed (and customs acting as them) */
  successOrders?: number;
  /** Returned + partially returned + pending return */
  returnOrders?: number;
  /** Returns ÷ (successful + returns) */
  returnPercentage?: number;
}

/** A status column of the report, in registry order. */
export interface ReportStatusColumn {
  slug: string;
  label: string;
  bgColor: string;
  textColor: string;
}

export interface EmployeePerformanceFilterParams {
  startDate?: string;
  endDate?: string;
  employeeId?: string;
  employeeIds?: string;
  excludeEmployeeIds?: string;
  performanceRange?: string;
  /** Comma-separated order status slugs */
  orderStatus?: string;
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
}

export interface EmployeePerformanceResponse {
  success: boolean;
  data: {
    employees: EmployeePerformance[];
    statuses?: ReportStatusColumn[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  };
  message?: string;
}

// Individual Employee Performance Detail
export interface EmployeePerformanceDetail extends EmployeePerformance {
  recentOrders: Array<{
    _id: string;
    reference_no?: string;
    order_status: string;
    grand_total: number;
    createdAt: string;
    customer: {
      name: string;
      phone: string;
    };
  }>;
  performanceHistory: Array<{
    date: string;
    assigned: number;
    completed: number;
    performancePercentage: number;
  }>;
  statusBreakdown: {
    pending: number;
    processing: number;
    completed: number;
    delivered: number;
    cancelled: number;
    returned: number;
    in_courier: number;
    others: number;
  };
}

export interface EmployeePerformanceDetailResponse {
  success: boolean;
  data: EmployeePerformanceDetail;
  message?: string;
}
