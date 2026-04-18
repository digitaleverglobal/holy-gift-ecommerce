export interface PreOrder {
  _id: string;
  invoice_id: string;
  reference_no: string;
  customer: {
    _id: string;
    name: string;
    phone: string;
    alternative_phone?: string;
    email?: string;
    address: string;
    district: string;
    total_order: number;
    total_completed_order: number;
  };
  assigned_to?: {
    _id: string;
    name: string;
    email: string;
  };
  order_source?: {
    _id: string;
    name: string;
  };
  order_tag?: {
    _id: string;
    name: string;
  };
  order_status: string;
  payment_status: string;
  subtotal: number;
  grand_total: number;
  paid_amount: number;
  due_amount: number;
  followup_date?: Date;
  followup_notes?: string;
  followup_status: "pending" | "contacted" | "closed" | "lost";
  is_star_lead: boolean;
  payment_note?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PreOrderItem {
  _id: string;
  order_id: string;
  product_variant_id: {
    _id: string;
    SKU: string;
    regular_price: number;
    special_price: number;
    stock: number;
    image_url?: string;
    product_id: {
      _id: string;
      title: string;
      images: string[];
    };
  };
  quantity: number;
  unit_price: number;
  subtotal: number;
  grand_total: number;
}

export interface PreOrderFilters {
  search: string;
  created_from: string;
  created_to: string;
  confirmed_from: string;
  confirmed_to: string;
  followup_from: string;
  followup_to: string;
  followup_status: string;
  is_star_lead: string;
  assigned_to: string;
  order_source: string;
  order_tag: string;
  min_order_count: string;
}

export interface PreOrderPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PreOrderTableData {
  preOrders: PreOrder[];
  pagination: PreOrderPagination;
}
