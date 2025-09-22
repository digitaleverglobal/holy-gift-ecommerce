import api from "@/lib/api";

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

export interface PreOrdersResponse {
  success: boolean;
  data: {
    preOrders: PreOrder[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  };
  message: string;
}

export interface PreOrderDetailsResponse {
  success: boolean;
  data: {
    preOrder: PreOrder;
    items: PreOrderItem[];
  };
  message: string;
}

export interface PreOrderCreateData {
  customer: {
    name: string;
    phone: string;
    alternative_phone?: string;
    address: string;
    district: string;
  };
  items: Array<{
    product_variant_id: string;
    quantity: number;
    unit_price: number;
  }>;
  followup_date?: string;
  followup_notes?: string;
  order_source?: string;
  order_tag?: string;
  paid_amount?: number;
  payment_note?: string;
}

export interface PreOrderUpdateData {
  customer?: {
    name: string;
    phone: string;
    alternative_phone?: string;
    address: string;
    district: string;
  };
  items?: Array<{
    product_variant_id: string;
    quantity: number;
    unit_price: number;
  }>;
  followup_date?: string;
  followup_notes?: string;
  followup_status?: "pending" | "contacted" | "closed" | "lost";
  is_star_lead?: boolean;
  order_status?: string;
  assigned_to?: string;
  order_source?: string;
  order_tag?: string;
  paid_amount?: number;
  payment_note?: string;
}

export interface CustomerSearchResponse {
  success: boolean;
  data: {
    customers: Array<{
      _id: string;
      name: string;
      phone: string;
      alternative_phone?: string;
      email?: string;
      address: string;
      district: string;
      total_order: number;
      total_completed_order: number;
    }>;
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
  message: string;
}

// Get pre-orders with filtering and pagination
export const getPreOrders = async (params?: {
  page?: number;
  limit?: number;
  search?: string;
  created_from?: string;
  created_to?: string;
  confirmed_from?: string;
  confirmed_to?: string;
  followup_from?: string;
  followup_to?: string;
  followup_status?: string;
  is_star_lead?: string;
  assigned_to?: string;
  order_source?: string;
  order_tag?: string;
  min_order_count?: string;
}): Promise<PreOrdersResponse> => {
  const response = await api.get("/pre-orders", { params });
  return response.data;
};

// Get pre-order by ID
export const getPreOrderById = async (
  preOrderId: string
): Promise<PreOrderDetailsResponse> => {
  const response = await api.get(`/pre-orders/${preOrderId}`);
  return response.data;
};

// Create a new pre-order
export const createPreOrder = async (
  data: PreOrderCreateData
): Promise<{
  success: boolean;
  data: { preOrder: PreOrder; items: PreOrderItem[] };
}> => {
  const response = await api.post("/pre-orders", data);
  return response.data;
};

// Update pre-order
export const updatePreOrder = async (
  preOrderId: string,
  data: PreOrderUpdateData
): Promise<{ success: boolean; data: PreOrder }> => {
  const response = await api.put(`/pre-orders/${preOrderId}`, data);
  return response.data;
};

// Delete pre-order
export const deletePreOrder = async (
  preOrderId: string
): Promise<{ success: boolean }> => {
  const response = await api.delete(`/pre-orders/${preOrderId}`);
  return response.data;
};

// Confirm pre-order (convert to regular order)
export const confirmPreOrder = async (
  preOrderId: string
): Promise<{ success: boolean; data: any }> => {
  const response = await api.post(`/pre-orders/${preOrderId}/confirm`);
  return response.data;
};

// Search customers by phone
export const searchCustomerByPhone = async (
  phone: string
): Promise<CustomerSearchResponse> => {
  const response = await api.get("/customers", {
    params: { phone, limit: 1 },
  });
  return response.data;
};
