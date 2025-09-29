export interface OrderDetailsData {
  // Basic order information
  id: string;
  invoiceId: string;
  status: OrderStatus;
  source: string;
  sourceWebsite: string;
  createdAt: string;
  updatedAt: string;

  // Customer and shipping information
  customer: {
    name: string;
    phone: string;
    alternativePhone?: string;
    email?: string;
  };

  shippingAddress: {
    address: string;
    district: string;
  };

  // Products in the order
  products: OrderProduct[];

  // Financial information
  pricing: {
    subtotal: number;
    discount: number;
    discountPercentage?: number;
    shippingCharge: number;
    grandTotal: number;
    paidAmount: number;
    dueAmount: number;
  };

  // Courier and delivery information
  courier?: {
    name: string;
    trackingCode?: string;
    submittedAt?: string;
    chargedToCustomer: boolean;
  };

  // Success rates for different couriers
  courierSuccessRates: CourierSuccessRate[];

  // Order tags and source information
  tags: {
    orderTag?: string;
    customerTag?: string;
  };

  // Notes and activity
  notes: OrderNote[];
  packingNotes: OrderNote[];
  staffNotes: OrderNote[];
  customerFeedback: CustomerFeedback[];
  payments: OrderPayment[];
  employeeActivity: EmployeeActivity[];
  statusTracking: StatusTracking[];

  // Assignment
  assignedTo?: {
    id: string;
    name: string;
  };
}

export interface OrderProduct {
  id: string;
  name: string;
  image: string;
  variant: string;
  unitPrice: number;
  quantity: number;
  discount: number;
  discountPercentage: number;
  subtotal: number;
}

export interface CourierSuccessRate {
  courierName: string;
  total: number;
  success: number;
  failed: number;
  successRate: number; // percentage
  color: string; // for the progress ring
}

export interface OrderNote {
  id: string;
  note: string;
  addedBy: {
    id: string;
    name: string;
  };
  createdAt: string;
}

export interface CustomerFeedback {
  id: string;
  rating: number;
  comment: string;
  addedBy: {
    id: string;
    name: string;
  };
  createdAt: string;
}

export interface OrderPayment {
  id: string;
  date: string;
  amount: number;
  addedBy: {
    id: string;
    name: string;
  };
  paymentMethod?: string;
}

export interface EmployeeActivity {
  id: string;
  date: string;
  employee: {
    id: string;
    name: string;
  };
  action: string;
  oldValue?: string;
  newValue?: string;
  updatedDate: string;
}

export interface StatusTracking {
  id: string;
  date: string;
  from: string;
  to: string;
  addedBy: {
    id: string;
    name: string;
  };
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
  | "hold"
  | "failed";

// Dropdown data interfaces
export interface IOrderSource {
  _id: string;
  name: string;
  is_active: boolean;
}

export interface ICustomerTag {
  _id: string;
  name: string;
  is_active: boolean;
}

export interface IOrderTag {
  _id: string;
  name: string;
  is_active: boolean;
}

export interface DropdownData {
  orderSources: IOrderSource[];
  customerTags: ICustomerTag[];
  orderTags: IOrderTag[];
}

export interface OrderDetailsProps {
  orderId: string;
  dropdownData: DropdownData;
  initialOrderData?: import("./api-types").IOrderDetailsResponse;
}

// API Response type
export interface OrderDetailsApiResponse {
  success: boolean;
  data: OrderDetailsData;
  message: string;
}

// Form types for updating order
export interface UpdateOrderStatusForm {
  status: OrderStatus;
  note?: string;
}

export interface AddOrderNoteForm {
  note: string;
}

export interface AddPaymentForm {
  amount: number;
  paymentMethod?: string;
  date: string;
}

export interface UpdateOrderProductForm {
  productId: string;
  quantity: number;
  unitPrice: number;
  discount: number;
}
