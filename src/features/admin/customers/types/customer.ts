// import { DateRange } from "react-day-picker";

// export interface Customer {
//   id: string;
//   name: string;
//   phone: string;
//   email: string;
//   joinDate: string;
//   totalOrders: number;
//   deliveredOrders: number;
//   completedOrders: number;
//   successRate: number;
//   orderedProducts: string[];
//   tags: string[];
//   notes: string;
//   address: string;
//   district: string;
//   lastOrderDate: string;
//   customerType: "new" | "repeated";
// }

// export interface FilterOptions {
//   customerCreateTime: string;
//   lastOrderRange: string;
//   orderCountRange: string;
//   minimumOrders: string;
//   orderStatus: string;
//   productList: string;
//   courierSuccessRate: string;
//   customerType: string;
//   tag: string;
//   district: string;
//   orderAmountMin: string;
//   orderRelation: string;
//   customerCreateDateRange?: DateRange;
//   lastOrderDateRange?: DateRange;
//   orderCountDateRange?: DateRange;
// }
// Customer Types
export interface OrderedProduct {
  product_variant_id: string;
  product_name: string;
  sku: string;
  quantity: number;
  unit_price: number;
  order_date: string;
  order_status: string;
  formatted_date: string;
}

export interface Customer {
  customer_id: string;
  customer_info: {
    name: string;
    phone: string;
    alternative_phone?: string | null;
    email?: string | null;
    address?: string | null;
    district?: string | null;
  };
  orders: {
    total: number;
    completed: number;
    cancelled: number;
    returned?: number;
    courier_total?: number;
    successful_deliveries?: number;
    failed_deliveries?: number;
    success_rate: string;
    success_rate_text: string;
  };
  ordered_products: OrderedProduct[];
  tags: CustomerTag[];
  notes?: string | null;
  status: string;
  joined: string;
  last_order_date?: string | null;
  first_order_date?: string | null;
  total_order_amount: number;
  average_order_value?: number;
  status_counts?: Record<string, number>;
  created_at: string;
  updated_at: string;
}

export interface CustomerTag {
  _id: string;
  name: string;
}

export interface CustomerPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface CustomerFilters {
  search?: string | null;
  phone?: string | null;
  created_date_range: {
    start?: string | null;
    end?: string | null;
  };
  last_order_date_range: {
    start?: string | null;
    end?: string | null;
  };
  order_count_range: {
    min?: number | null;
    max?: number | null;
  };
  order_statuses?: string[] | null;
  product?: string | null;
  courier_success_rate: string;
  customer_type: string;
  tag?: string | null;
  district?: string | null;
  order_amount_range: {
    min?: number | null;
    max?: number | null;
  };
}

export interface CustomerResponse {
  success: boolean;
  data: {
    customers: Customer[];
    pagination: CustomerPagination;
    filters: CustomerFilters;
  };
  timestamp: string;
}

export interface CustomerSummary {
  total_customers: number;
  active_customers: number;
  repeat_customers: number;
  current_month_customers: number;
  recent_customers: number;
  top_districts: Array<{
    _id: string;
    count: number;
  }>;
  customers_by_status: Array<{
    _id: string;
    count: number;
  }>;
}

export interface CustomerSummaryResponse {
  success: boolean;
  data: CustomerSummary;
  timestamp: string;
}

export interface CustomerQueryParams {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  phone?: string;
  created_start_date?: string;
  created_end_date?: string;
  last_order_start_date?: string;
  last_order_end_date?: string;
  min_orders?: number;
  max_orders?: number;
  order_statuses?: string;
  product?: string;
  courier_success_rate?: string;
  customer_type?: string;
  tag?: string;
  level?: string;
  district?: string;
  min_order_amount?: number;
  max_order_amount?: number;
  status_counts?: string;
  product_ids?: string;
  product_match?: "any" | "all" | "none";
  min_courier_orders?: number;
  max_courier_orders?: number;
  min_success_rate?: number;
  max_success_rate?: number;
  min_average_order_value?: number;
  max_average_order_value?: number;
  first_order_start_date?: string;
  first_order_end_date?: string;
  order_start_date?: string;
  order_end_date?: string;
  segment?: string;
  min_delivered_orders?: number;
  max_delivered_orders?: number;
  min_order_quantity?: number;
  max_order_quantity?: number;
  min_delivered_quantity?: number;
  max_delivered_quantity?: number;
  min_notes?: number;
  max_notes?: number;
  min_item_amount?: number;
  max_item_amount?: number;
  min_product_quantity?: number;
  order_status_filter?: string;
  order_status_exclude?: boolean;
  order_source_filter?: string;
  order_source_exclude?: boolean;
  previous_order_status?: string;
  employee_id?: string;
  order_district?: string;
  area?: string;
  product_category_id?: string;
}
