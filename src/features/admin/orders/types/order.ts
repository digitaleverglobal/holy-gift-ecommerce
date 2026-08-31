export interface Order {
  id: string;
  invoiceId: string;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  orderSource: string;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  statusAddedAt?: string;
  noteAddedAt?: string;
  assignedEmployee: string;
  updatedBy: string;
  courier: {
    name: string;
    status: string;
    submittedAt?: string;
    trackingId?: string;
  };
  items: OrderItem[];
  pricing: {
    total: number;
    discount: number;
    paid: number;
    due: number;
  };
  paymentStatus: "full_due" | "full_paid" | "semi_paid";
  notes: string;
  tags: string[];
  website: string;
  isPrinted: boolean;
  courierCharged: boolean;
  courierSuccessRate: number;
  has_additional_products?: boolean;
  sale_type?: "normal" | "cs_sell" | "ts_sell";
  additional_products_amount?: number;
}

export interface OrderItem {
  id: string;
  productName: string;
  quantity: number;
  availableQuantity: number;
  price: number;
  discount: number;
  afterDiscount: number;
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "in_courier"
  | "delivered"
  | "completed"
  | "cancelled"
  | "returned"
  | "pending_return"
  | "damage"
  | "hand_delivery_completed"
  | "hold";

export interface OrderFilters {
  orderCreatedAt: string;
  courierSubmittedAt: string;
  statusAddedAt: string;
  noteAddedAt: string;
  employee: string;
  status: string;
  employeeAction: string;
  orderSource: string;
  orderTag: string;
  courier: string;
  courierStatus: string;
  courierSuccessRate: string;
  courierCharged: string;
  productList: string;
  paymentStatus: string;
  website: string;
  printStatus: string;
  search: string;
  district: string;
  orderCreatedDateRange?: { from: Date; to?: Date };
  courierSubmittedDateRange?: { from: Date; to?: Date };
  statusAddedDateRange?: { from: Date; to?: Date };
  noteAddedDateRange?: { from: Date; to?: Date };
}

export interface OrderStats {
  [key: string]: {
    count: number;
    percentage: number;
  };
}

export interface QuickActionData {
  orderItems: OrderItem[];
  orderSources: { [key: string]: number };
  duplicateOrders: DuplicateOrder[];
  employeeOrders: { [key: string]: number };
  locationOrders: { [key: string]: number };
  courierStatus: { [key: string]: number };
}

export interface DuplicateOrder {
  id: string;
  name: string;
  mobile: string;
  totalOrders: number;
  cancelledOrders: number;
  courierSuccessRate: {
    total: number;
    success: number;
    failed: number;
  };
}
