// Product Report Types

export interface ProductReportItem {
  _id: string;
  product_id: string;
  product_title: string;
  SKU: string;
  product_unit: string;
  variant_type?: string;
  variant_name?: string;
  variant_attributes?: string[];
  available_stock: number;
  available_stock_value: number; // stock * unit_price
  available_stock_sale_value: number; // stock * sale_price
  total_purchased_quantity: number;
  total_purchase_amount: number;
  adjustment_quantity: number; // net adjustment (increase - decrease)
  pending_return_damage: number;
  total_sold_quantity: number;
  total_sold_amount: number;
  unit_price: number; // purchase price
  regular_price: number;
  special_price?: number;
  sale_price: number; // special_price || regular_price
}

export interface ProductReportFilters {
  search?: string;
  category?: string;
  brand?: string;
  stock_status?: "all" | "in_stock" | "low_stock" | "out_of_stock" | "negative";
  sort?: string;
  order?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export interface ProductReportResponse {
  success: boolean;
  data: {
    products: ProductReportItem[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
    summary: {
      total_products: number;
      total_stock_value: number;
      total_stock_sale_value: number;
      total_purchased_amount: number;
      total_sold_amount: number;
    };
  };
  message?: string;
}

// Product Detail Report Types
export interface ProductDetailSalesReport {
  pending: { quantity: number; amount: number };
  confirmed: { quantity: number; amount: number };
  processing: { quantity: number; amount: number };
  hold: { quantity: number; amount: number };
  in_courier: { quantity: number; amount: number };
  pending_return: { quantity: number; amount: number };
  delivered: { quantity: number; amount: number };
  completed: { quantity: number; amount: number };
  returned: { quantity: number; amount: number };
  cancelled: { quantity: number; amount: number };
  damaged: { quantity: number; amount: number };
  total: { quantity: number; amount: number };
}

export interface ProductDetailReport {
  product: {
    _id: string;
    title: string;
    SKU: string;
    product_unit: string;
    available_stock: number;
    unit_price: number;
    sale_price: number;
    available_stock_value: number;
    available_stock_sale_value: number;
  };
  purchase_report: {
    total_purchased_quantity: number;
    total_purchase_amount: number;
  };
  adjustment_report: {
    stock_added: number;
    stock_subtracted: number;
    net_adjustment: number;
  };
  sales_report: ProductDetailSalesReport;
  summary: {
    total_sold_quantity: number;
    total_sold_amount: number;
    conversion_percentage: number;
    profit_loss: number;
    pending_return_damage: number;
  };
}

export interface ProductDetailReportResponse {
  success: boolean;
  data: ProductDetailReport;
  message?: string;
}

export interface ProductDetailReportFilters {
  startDate?: string;
  endDate?: string;
}
