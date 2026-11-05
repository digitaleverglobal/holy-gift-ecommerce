import { IInvoiceSettings } from "../../invoice/types/invoice.types";
import { IOrderDetailsResponse } from "./api-types";
import { IActivity } from "./employeeActivityType";
import { ICancelReason } from "@/features/admin/generalSettings/cancelReason/types/cancelReasonTypes";

export interface IOrderDetailsData {
  // Basic order information
  id: string;
  invoiceId: string;
  status: IOrderStatus;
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
    thana?: string;
  };

  // Products in the order
  products: IOrderProduct[];

  // Financial information
  pricing: {
    subtotal: number;
    discount: number;
    discountPercentage?: number;
    couponDiscount?: number; // Coupon discount amount
    shippingCharge: number;
    grandTotal: number;
    paidAmount: number;
    dueAmount: number;
  };

  // Success rates for different couriers
  courierSuccessRates: ICourierSuccessRate[];

  // Order tags and source information
  tags: {
    orderTag?: string;
    customerTag?: string;
  };

  // Notes and activity

  orderNotes: IOrderNoteDisplay[];
  packingNotes: IOrderNoteDisplay[];
  staffNotes: IOrderNoteDisplay[];

  customerFeedback: ICustomerFeedback[];
  employeeActivity: IEmployeeActivity[];
  statusTracking: IStatusTracking[];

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
}

//   // Assignment
//   assignedTo?: {
//     id: string;
//     name: string;
//   };
// }

export interface IOrderProduct {
  id: string;
  name: string;
  image: string;
  variant: string;
  unitPrice: number;
  quantity: number;
  discount: number;
  discountPercentage: number;
  subtotal: number;
  // Return-related fields (matching schema)
  returnQuantity?: number;
  returnStatus?: "none" | "requested" | "approved" | "rejected" | "completed";
  returnReason?: string;
  returnDate?: string;
  // Attribute-related fields (flat structure matching modal)
  attributes?: Array<{
    _id: string;
    attribute_name: string;
    item_name: string;
  }>;
}

// Extended interface for internal state management
export interface IOrderProductUpdate extends Partial<IOrderProduct> {
  productVariantId?: string;
  isNewProduct?: boolean;
  isRemoved?: boolean;
}

/** One "Unlink from Courier" event, already flattened for display */
export interface ICourierUnlinkHistoryDisplay {
  id: string;
  unlinked_at: string;
  unlinked_by: string | null;
  previous_status: string;
  new_status: string;
  previous_courier: string | null;
  previous_courier_inv_id?: string | null;
  previous_consignment_id?: number | null;
  previous_tracking_code?: string | null;
  reason: string | null;
}

export interface ICourierSuccessRate {
  courierName: string;
  total: number;
  success: number;
  failed: number;
  successRate: number; // percentage
  color: string; // for the progress ring
}

export interface IOrderNoteDisplay {
  id: string;
  content: string;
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
  note: string;
  created_by: {
    id: string;
    name: string;
  };
  payment_method?: string;
  createdAt: string;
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

export interface IDropdownData {
  orderSources: IOrderSource[];
  customerTags: ICustomerTag[];
  orderTags: IOrderTag[];
}

export interface IOrderDetailsProps {
  orderId: string;
  dropdownData: IDropdownData;
  orderData?: IOrderDetailsResponse;
  paymentHistory: {
    success: boolean;
    data: IOrderPayment[];
    message?: string;
  };
  employeeActivity: {
    success: boolean;
    data: IActivity[];
    message?: string;
  };
  invoiceSettings: IInvoiceSettings;
  cancelReasons: ICancelReason[];
}

// API Response type
export interface IOrderDetailsApiResponse {
  success: boolean;
  data: IOrderDetailsData;
  message: string;
}

// Form types for updating order
export interface IUpdateOrderStatusForm {
  status: IOrderStatus;
  note?: string;
}

export interface IAddOrderNoteForm {
  note: string;
}

export interface IAddPaymentForm {
  amount: number;
  paymentMethod?: string;
  date: string;
}

export interface IUpdateOrderProductForm {
  productId: string;
  quantity: number;
  unitPrice: number;
  discount: number;
}
