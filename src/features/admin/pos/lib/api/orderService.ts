import api from "@/lib/api";
import { IOrder, IOrderItem } from "@/features/admin/orders/types/orderType";

export interface POSOrderData {
  pos_session_id: string;
  customer: {
    name: string;
    phone: string;
    district: string;
    address: string;
    notes?: string;
  };
  items: {
    product_variant_id: string;
    quantity: number;
    unit_price: number;
    discount_percentage: number;
  }[];
  payment: {
    method: string;
    amount_paid: number;
    total_discount: number;
  };
  staff_note?: string;
}

export interface ReturnOrderData {
  order_id: string;
  items: {
    order_item_id: string;
    return_quantity: number;
    return_reason?: string;
  }[];
  note?: string;
}

export interface OrderResponse {
  success: boolean;
  data: {
    order: IOrder;
    customer: any;
    message: string;
  };
}

export interface OrderDetailsResponse {
  success: boolean;
  data: {
    order: IOrder & {
      items: (IOrderItem & {
        product_variant_id: {
          _id: string;
          SKU: string;
          product_id: {
            title: string;
          };
        };
      })[];
    };
  };
}

export interface ReturnResponse {
  success: boolean;
  data: {
    message: string;
    order_id: string;
    returned_items: number;
  };
}

// Create POS order
export const createPOSOrder = async (
  orderData: POSOrderData
): Promise<OrderResponse> => {
  try {
    const { data } = await api.post<OrderResponse>("/pos-orders", orderData);
    return data;
  } catch (error: any) {
    throw {
      success: false,
      message: error.response?.data?.error?.message || "Failed to create order",
    };
  }
};

// Get order details by ID
export const getOrderById = async (
  orderId: string
): Promise<OrderDetailsResponse> => {
  try {
    const { data } = await api.get<OrderDetailsResponse>(
      `/pos-orders/${orderId}`
    );
    return data;
  } catch (error: any) {
    throw {
      success: false,
      message:
        error.response?.data?.error?.message || "Failed to get order details",
    };
  }
};

// Process return
export const processReturn = async (
  returnData: ReturnOrderData
): Promise<ReturnResponse> => {
  try {
    const { data } = await api.post<ReturnResponse>(
      "/pos-orders/return",
      returnData
    );
    return data;
  } catch (error: any) {
    throw {
      success: false,
      message:
        error.response?.data?.error?.message || "Failed to process return",
    };
  }
};
