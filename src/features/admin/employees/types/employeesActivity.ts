export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  image: string;
}

export interface AdminOrder {
  id: string;
  orderId: string;
  items: OrderItem[];
  orderDate: string;
  status:
    | "pending"
    | "processing"
    | "shipped"
    | "delivered"
    | "cancelled"
    | "refunded";
  shippingName: string;
  shippingAddress: string;
  shippingMobile: string;
  orderTotal: number;
  discount: number;
  shippingCost: number;
  paid: number;
  due: number;
  paymentStatus: "paid" | "partial" | "unpaid";
}

export interface AdminActivitySummary {
  totalOrders: number;
  totalRevenue: number;
  totalShipping: number;
  totalDiscount: number;
  grandTotal: number;
  totalPaid: number;
  totalDue: number;
  averageOrderValue: number;
}
