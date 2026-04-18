/**
 * Order API client functions
 */

export interface CreateOrderData {
  mobile: string;
  alternativeNumber?: string;
  name: string;
  email?: string;
  address: string;
  district: string;
  orderSource?: string;
  orderTag?: string;
  customerTag?: string;
  products: Array<{
    productId: string;
    variantId: string;
    name: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    discount?: number;
    discountType?: "amount" | "percentage";
    subtotal?: number;
  }>;
  orderStatus: string;
  orderNote?: string;
  staffNote?: string;
  packingNote?: string;
  date: string;
  referenceNo?: string;
  subtotal?: number;
  discountAmount?: number;
  discountType?: "amount" | "percentage";
  shipping?: number;
  grandTotal?: number;
  advancePayment?: number;
  courierChargedToMe?: number;
  couponCode?: string;
  couponAmount?: number;
  couponType?: "amount" | "percentage";
  payments?: Array<{
    amount: number;
    payment_method: string;
    note?: string;
  }>;
}

export interface OrderResponse {
  success: boolean;
  data: any;
  message: string;
}

/**
 * Create a new order
 */
export const createOrder = async (
  orderData: CreateOrderData
): Promise<OrderResponse> => {
  try {
    const response = await fetch("/api/admin/order", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(orderData),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.message || result.error?.message || "Failed to create order"
      );
    }

    return result;
  } catch (error: any) {
    console.error("Order API Error:", error);
    throw error;
  }
};

/**
 * Get orders list with pagination and filters
 */
export const getOrders = async (params?: {
  page?: number;
  limit?: number;
  created_from?: string;
  created_to?: string;
  order_status?: string;
  [key: string]: any;
}): Promise<OrderResponse> => {
  try {
    const searchParams = new URLSearchParams();

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, String(value));
        }
      });
    }

    const response = await fetch(`/api/admin/order?${searchParams.toString()}`);
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Failed to fetch orders");
    }

    return result;
  } catch (error: any) {
    console.error("Get Orders API Error:", error);
    throw error;
  }
};
