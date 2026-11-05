import mongoose from "mongoose";
import {
  ICourierUnlinkHistoryDisplay,
  IOrderNoteDisplay,
} from "./order-details";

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
/**
 * 🎁 Spin & Win reward snapshot as returned by the order details API.
 * Mirrors the `spin_reward` sub-document stored on the order.
 */
export interface IOrderSpinReward {
  customer_reward_id: string;
  reward_code: string;
  campaign_id: string;
  campaign_name: string;
  reward_type: "percentage" | "fixed" | "free_product" | "free_shipping";
  reward_label: string;
  discount_amount: number;
  free_delivery: boolean;
  original_subtotal: number;
  free_product_id?: string | null;
  free_product_title?: string;
  free_product_quantity?: number;
}

export interface IOrderDetailsResponse {
  id: string;
  invoiceId: string;
  orderType: string;
  status: string;
  courier: string | null;
  courier_status: string | null;
  steadfast_tracking_code: string | null;
  steadfast_tracking_link?: string | null;
  courier_submitted_at: string | null;
  steadfast_consignment_id: number | null;
  pathao_consignment_id?: string | null;
  pathao_status?: string | null;
  pathao_delivery_fee?: number | null;
  pathao_sent_at?: string | null;
  pathao_location?: {
    city_id: number;
    city_name: string;
    zone_id: number;
    zone_name: string;
    area_id: number | null;
    area_name: string;
    environment: "live" | "sandbox";
  } | null;
  courier_unlinked?: boolean;
  courier_unlinked_at?: string | null;
  courier_unlink_history?: ICourierUnlinkHistoryDisplay[];
  createdAt: string;
  updatedAt: string;
  assignedTo: string;
  referenceNo: string;
  orderSource: any;
  orderTag: any;
  customerTag: any;
  is_printed?: boolean;
  printed_at?: string;
  printed_by?:
    | {
        _id: string;
        name: string;
        email: string;
        role: string;
      }
    | string;
  /** 🎁 True when a Spin & Win reward was applied to this order. */
  has_spin_reward?: boolean;
  spin_reward?: IOrderSpinReward | null;
  shippingAddress: {
    mobile: string;
    alternativeNumber: string;
    name: string;
    email: string;
    /** Customer date of birth as YYYY-MM-DD, or "" when unset. */
    dateOfBirth?: string;
    address: string;
    district: string;
    thana?: string;
    totalOrders: number;
    completedDelivered: number;
    /** The linked Customer document's _id, when the order has one. */
    customerId?: string | null;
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
    couponDiscount?: number; // Coupon discount amount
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

  // Facebook Ad Tracking information
  facebookTracking?: {
    ad_account_id?: string;
    campaign_id?: string;
    adset_id?: string;
    ad_id?: string;
    click_id?: string;
    captured_at?: string;
  } | null;

  // Cross-sell tracking
  has_additional_products?: boolean;
  sale_type?: "normal" | "cs_sell" | "ts_sell";
  additional_products_amount?: number;

  // Bump order tracking
  is_bump_order?: boolean;
  parent_order_id?: string | null;
  parent_order?: {
    _id: string;
    invoice_id: string;
  };

  // All notes grouped by type

  notes: {
    orderNotes: IOrderNoteDisplay[];
    packingNotes: IOrderNoteDisplay[];
    staffNotes: IOrderNoteDisplay[];
    customerNotes: IOrderNoteDisplay[];
    paymentNotes: IOrderNoteDisplay[];
    // Optional
    returnNotes: IOrderNoteDisplay[];
    courierNotes: IOrderNoteDisplay[];
    statusNotes: IOrderNoteDisplay[];
    systemNotes: IOrderNoteDisplay[];
    adminNotes: IOrderNoteDisplay[];
    followUpNotes: IOrderNoteDisplay[];
    complaintNotes: IOrderNoteDisplay[];
    deliveryNotes: IOrderNoteDisplay[];
    specialNotes: IOrderNoteDisplay[];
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
  attributes?: Array<{
    _id: string;
    attribute_name: string;
    item_name: string;
  }>;
}

export interface ICourierSuccessRate {
  total: number;
  success: number;
  failed: number;
  percentage: number;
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
