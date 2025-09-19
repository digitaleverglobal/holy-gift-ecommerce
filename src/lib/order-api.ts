import api from "@/lib/api";

export interface OrderDetails {
  id: string;
  invoiceId: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  assignedTo: string;
  referenceNo: string;
  shippingAddress: {
    mobile: string;
    alternativeNumber: string;
    name: string;
    email: string;
    address: string;
    district: string;
    totalOrders: number;
    completedDelivered: number;
    orderSource: string;
    orderTag: string;
    customerTag: string;
  };
  products: {
    id: string;
    name: string;
    image: string;
    variant: string;
    unitPrice: number;
    quantity: number;
    availableQuantity: number;
    discount: number;
    subTotal: number;
    followUpDate: string;
    followUpNote: string;
  }[];
  orderSummary: {
    subTotal: number;
    discountAmount: number;
    discountType: string;
    afterDiscount: number;
    shippingCharge: number;
    grandTotal: number;
    paidAmount: number;
    dueAmount: number;
    courierChargedToMe: number;
    couponApply: number;
    paymentMethod: string;
    orderNote: string;
    deliveryNote: string;
    packingNote: string;
    salesNote: string;
  };
  courierSuccessRates: {
    pathao: {
      total: number;
      success: number;
      failed: number;
      percentage: number;
    };
    steadfast: {
      total: number;
      success: number;
      failed: number;
      percentage: number;
    };
    redx: {
      total: number;
      success: number;
      failed: number;
      percentage: number;
    };
    paperfly: {
      total: number;
      success: number;
      failed: number;
      percentage: number;
    };
    bizmation: {
      total: number;
      success: number;
      failed: number;
      percentage: number;
    };
    total: {
      total: number;
      success: number;
      failed: number;
      percentage: number;
    };
  };
  staffNotes: any[];
  customerNotes: any[];
  payments: any[];
  statusTracking: any[];
}

export interface UpdateOrderData {
  order_tag?: string;
  customer_tag?: string;
  order_status?: string;
  reference_no?: string;
  shipping_address?: string;
  district?: string;
  order_note?: string;
  staff_note?: string;
  packaging_note?: string;
  customer_note?: string;
  shipping_charge?: number;
  discount_amount?: number;
  courier_charge_to_me?: number;
  coupon_amount?: number;
}

export interface UpdateOrderItemData {
  quantity?: number;
  unit_price?: number;
  discount_amount?: number;
}

// Update order details
export const updateOrder = async (orderId: string, data: UpdateOrderData) => {
  return await api.patch(`/api/admin/orders/${orderId}`, data);
};

// Update order item quantity/price
export const updateOrderItem = async (
  orderId: string,
  itemId: string,
  data: UpdateOrderItemData
) => {
  return await api.patch(`/api/admin/orders/${orderId}/items/${itemId}`, data);
};

// Delete order item
export const deleteOrderItem = async (orderId: string, itemId: string) => {
  return await api.delete(`/api/admin/orders/${orderId}/items/${itemId}`);
};

// Add new order item (if needed later)
export const addOrderItem = async (orderId: string, data: any) => {
  return await api.post(`/api/admin/orders/${orderId}/items`, data);
};

// Update order status
export const updateOrderStatus = async (orderId: string, status: string) => {
  return await updateOrder(orderId, { order_status: status });
};

// Update order tags
export const updateOrderTags = async (
  orderId: string,
  orderTag?: string,
  customerTag?: string
) => {
  return await updateOrder(orderId, {
    order_tag: orderTag,
    customer_tag: customerTag,
  });
};

// Update order notes
export const updateOrderNotes = async (
  orderId: string,
  notes: {
    order_note?: string;
    staff_note?: string;
    packaging_note?: string;
    customer_note?: string;
  }
) => {
  return await updateOrder(orderId, notes);
};

// Update order pricing
export const updateOrderPricing = async (
  orderId: string,
  pricing: {
    shipping_charge?: number;
    discount_amount?: number;
    courier_charge_to_me?: number;
    coupon_amount?: number;
  }
) => {
  return await updateOrder(orderId, pricing);
};

// Update shipping address
export const updateShippingAddress = async (
  orderId: string,
  address: string,
  district?: string
) => {
  return await updateOrder(orderId, {
    shipping_address: address,
    district: district,
  });
};
