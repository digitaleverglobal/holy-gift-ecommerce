/**
 * Return Collection Types
 */

export interface Product {
  _id: string;
  title: string;
  id: string;
}

export interface ProductVariant {
  _id: string;
  product_id: string | Product;
  SKU: string;
  regular_price: number;
  special_price: number;
  image_url: string[];
  barcode: string;
  variant_type: string;
}

export interface OrderItem {
  _id: string;
  product_variant_id: ProductVariant;
  quantity: number;
  unit_price: number;
  subtotal: number;
  grand_total: number;
}

export interface StaffNote {
  _id: string;
  order_id: string;
  note_type: string;
  content: string;
  status: string;
  created_by: string;
  createdAt: string;
  updatedAt: string;
  id: string;
}

export interface CourierInfo {
  steadfast_invoice?: string;
  steadfast_status?: string;
  pathao_invoice?: string;
  pathao_status?: string;
  redx_invoice?: string;
  redx_status?: string;
}

export interface OrderInfo {
  customerName: string;
  phone: string;
  amount: number;
  status: OrderStatus;
}

export type OrderStatus =
  | "Pending"
  | "Processing"
  | "Delivered"
  | "Returned"
  | "Confirmed"
  | "Cancelled"
  | "in_courier"
  | string;

export interface ReturnCollectionItem {
  id: string;
  orderId: string;
  invoiceId: string;
  orderItems: OrderItem[];
  dateData: {
    created_at: string;
    updated_at: string;
    last_updated_by: string;
  };
  orderInfo: OrderInfo;
  staffNotes: StaffNote[];
  courierInfo: CourierInfo;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ReturnCollectionUploadResponse {
  success: boolean;
  message: string;
  data?: {
    totalRows: number;
    successfulRows: number;
    failedRows: number;
    errors?: Array<{
      row: number;
      message: string;
    }>;
  };
}

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface ReturnCollectionListResponse {
  success: boolean;
  data: ReturnCollectionItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}
