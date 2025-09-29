import mongoose from "mongoose";

// Base interfaces matching your database schemas
export interface ICustomer {
  _id: mongoose.Types.ObjectId;
  name: string;
  phone: string;
  alternative_phone?: string;
  email?: string;
  address: string;
  district: string;
  joined: Date;
  status: "active" | "inactive" | "blocked" | "blacklisted";
  customer_tag?: mongoose.Types.ObjectId;
  notes?: string;
  total_order: number;
  total_completed_order: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IProduct {
  _id: mongoose.Types.ObjectId;
  name: string;
  description?: string;
  category_id?: mongoose.Types.ObjectId;
  brand_id?: mongoose.Types.ObjectId;
  status: string;
  product_type: "simple" | "variable" | "combo";
  createdAt: Date;
  updatedAt: Date;
}

export interface IProductVariant {
  _id: mongoose.Types.ObjectId;
  product_id: mongoose.Types.ObjectId;
  SKU: string;
  regular_price: number;
  special_price?: number;
  stock: number;
  image_url?: string[];
  barcode?: string;
  varient_type: "base" | "variant";
  created_at: Date;
  updated_at: Date;
}

export interface IOrderItem {
  _id: mongoose.Types.ObjectId;
  order_id: mongoose.Types.ObjectId;
  product_variant_id: mongoose.Types.ObjectId;
  quantity: number;
  unit_price: number;
  subtotal: number;
  discount_type: string;
  discount_amount: number;
  grand_total: number;
  return_quantity: number;
  return_reason?: string;
  return_date?: Date;
  return_status: "none" | "requested" | "approved" | "rejected" | "completed";
  createdAt: Date;
  updatedAt: Date;
}

export interface IOrder {
  _id: mongoose.Types.ObjectId;
  invoice_id: string;
  customer_id: mongoose.Types.ObjectId;
  status:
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
  source?: string;
  source_website?: string;
  subtotal: number;
  discount_amount: number;
  shipping_charge: number;
  grand_total: number;
  paid_amount: number;
  due_amount: number;
  courier_name?: string;
  courier_tracking_code?: string;
  courier_submitted_at?: Date;
  courier_charged_to_customer: boolean;
  order_tag?: mongoose.Types.ObjectId;
  assigned_to?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITrackingHistory {
  _id: mongoose.Types.ObjectId;
  order_id: mongoose.Types.ObjectId;
  consignment_id?: number;
  notification_type: "delivery_status" | "tracking_update";
  status?: string;
  tracking_message: string;
  updated_at: Date;
  webhook_received_at: Date;
  raw_payload?: any;
  createdAt: Date;
  updatedAt: Date;
}

// API Response interfaces
export interface IOrderDetailsResponse {
  id: string;
  invoiceId: string;
  orderType: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  assignedTo: string;
  referenceNo: string;
  orderSource: any;
  orderTag: any;
  customerTag: any;
  shippingAddress: {
    mobile: string;
    alternativeNumber: string;
    name: string;
    email: string;
    address: string;
    district: string;
    totalOrders: number;
    completedDelivered: number;
    orderSource?: string;
    orderTag?: string;
    customerTag?: string;
  };

  products: IOrderProductItem[];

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
    pathao: ICourierSuccessRate;
    steadfast: ICourierSuccessRate;
    redx: ICourierSuccessRate;
    paperfly: ICourierSuccessRate;
    bizmation: ICourierSuccessRate;
    total: ICourierSuccessRate;
  };

  staffNotes: IOrderNote[];
  customerNotes: IOrderNote[];

  // All notes grouped by type
  notes: {
    orderNotes: IOrderNote[];
    staffNotes: IOrderNote[];
    packingNotes: IOrderNote[];
    customerNotes: IOrderNote[];
    returnNotes: IOrderNote[];
    paymentNotes: IOrderNote[];
    courierNotes: IOrderNote[];
    statusNotes: IOrderNote[];
    systemNotes: IOrderNote[];
    adminNotes: IOrderNote[];
    followUpNotes: IOrderNote[];
    complaintNotes: IOrderNote[];
    deliveryNotes: IOrderNote[];
    specialNotes: IOrderNote[];
  };

  payments: IOrderPayment[];
  statusTracking: IStatusTracking[];
}

export interface IOrderProductItem {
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
}

export interface ICourierSuccessRate {
  total: number;
  success: number;
  failed: number;
  percentage: number;
}

export interface IOrderNote {
  id: string;
  note: string;
  addedBy: {
    id: string;
    name: string;
  };
  createdAt: string;
}

export interface ICustomerFeedback {
  id: string;
  rating: number;
  comment: string;
  addedBy: {
    id: string;
    name: string;
  };
  createdAt: string;
}

export interface IOrderPayment {
  id: string;
  date: string;
  amount: number;
  addedBy: {
    id: string;
    name: string;
  };
  paymentMethod?: string;
}

export interface IEmployeeActivity {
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

export interface IStatusTracking {
  id: string;
  date: string;
  from: string;
  to: string;
  addedBy: {
    id: string;
    name: string;
  };
}

export type IOrderStatus =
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

export interface IOrderDetailsProps {
  orderId: string;
}
