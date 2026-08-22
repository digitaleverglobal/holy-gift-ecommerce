export interface OrderDetails {
  id: string;
  invoiceId: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  assignedTo: string;
  referenceNo: string;

  // Cross-sell tracking
  has_additional_products?: boolean;
  sale_type?: "normal" | "cs_sell" | "ts_sell";
  additional_products_amount?: number;

  // Shipping Address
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

  // Courier Success Rates
  courierSuccessRates: {
    pathao: CourierRate;
    steadfast: CourierRate;
    redx: CourierRate;
    paperfly: CourierRate;
    bizmation: CourierRate;
    total: CourierRate;
  };

  // Products
  products: OrderProduct[];

  // Order Summary
  orderSummary: {
    subTotal: number;
    discountAmount: number;
    discountType: "tk" | "percent";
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

  // Notes and Payments
  staffNotes: StaffNote[];
  customerNotes: CustomerNote[];
  payments: OrderPayment[];
  statusTracking: StatusTracking[];
}

export interface CourierRate {
  total: number;
  success: number;
  failed: number;
  percentage: number;
}

export interface OrderProduct {
  id: string;
  name: string;
  image: string;
  variant: string;
  unitPrice: number;
  quantity: number;
  availableQuantity: number;
  discount: number;
  subTotal: number;
  followUpDate?: string;
  followUpNote?: string;
}

export interface StaffNote {
  id: string;
  note: string;
  addedBy: string;
  createdAt: string;
}

export interface CustomerNote {
  id: string;
  note: string;
  addedBy: string;
  createdAt: string;
}

export interface OrderPayment {
  id: string;
  date: string;
  amount: number;
  addedBy: string;
  paymentMethod: string;
  note: string;
  status: string;
}

export interface StatusTracking {
  id: string;
  date: string;
  fromStatus: string;
  toStatus: string;
  addedBy: string;
}

export interface FollowUpData {
  date: string;
  note: string;
}

export interface PriceQtyData {
  unitPrice: number;
  discount: number;
  addMoreQuantity: number;
}

export interface ReturnQtyData {
  returnQuantity: number;
}

export interface PaymentData {
  amount: number;
  paymentMethod: string;
  note: string;
}

export interface NoteData {
  note: string;
}
