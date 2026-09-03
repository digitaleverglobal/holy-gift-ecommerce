export interface WooSystemStatus {
  environment?: {
    home_url?: string;
    site_url?: string;
    version?: string;
    wp_version?: string;
    default_timezone?: string;
  };
  settings?: {
    api_enabled?: boolean;
    currency?: string;
  };
  security?: {
    secure_connection?: boolean;
  };
}

export interface WooProduct {
  id: number;
  name: string;
  slug?: string;
  type?: string;
  status?: string;
  sku?: string;
  permalink?: string;
  images?: unknown[];
  categories?: unknown[];
  regular_price?: string;
  sale_price?: string;
  price?: string;
  manage_stock?: boolean;
  stock_quantity?: number | null;
  stock_status?: string;
  date_modified_gmt?: string;
  variations?: number[];
}

export interface WooVariation {
  id: number;
  sku?: string;
  global_unique_id?: string;
  attributes?: unknown[];
  image?: unknown;
  gallery_image_ids?: number[];
  regular_price?: string;
  sale_price?: string;
  price?: string;
  manage_stock?: boolean;
  stock_quantity?: number | null;
  stock_status?: string;
  status?: string;
  date_modified_gmt?: string;
}

export interface WooOrderLineItem {
  id: number;
  name?: string;
  product_id?: number;
  variation_id?: number;
  quantity?: number;
  price?: number | string;
  subtotal?: string;
  subtotal_tax?: string;
  total?: string;
  total_tax?: string;
  sku?: string;
  meta_data?: unknown[];
  image?: { src?: string };
}

export interface WooOrder {
  id: number;
  number?: string;
  status?: string;
  currency?: string;
  date_created_gmt?: string;
  date_modified_gmt?: string;
  date_paid_gmt?: string | null;
  discount_total?: string;
  shipping_total?: string;
  shipping_tax?: string;
  cart_tax?: string;
  total?: string;
  total_tax?: string;
  customer_id?: number;
  billing?: Record<string, unknown>;
  shipping?: Record<string, unknown>;
  payment_method?: string;
  payment_method_title?: string;
  transaction_id?: string;
  customer_note?: string;
  line_items?: WooOrderLineItem[];
  fee_lines?: Array<{ total?: string; total_tax?: string }>;
  refunds?: Array<{ id?: number; total?: string }>;
}

