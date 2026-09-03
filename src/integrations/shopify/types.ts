export interface ShopifyWebhookProductVariant {
  id: number;
  product_id?: number;
  title?: string;
  price?: string;
  compare_at_price?: string | null;
  sku?: string | null;
  barcode?: string | null;
  inventory_quantity?: number;
  inventory_item_id?: number;
  option1?: string | null;
  option2?: string | null;
  option3?: string | null;
  image_id?: number | null;
  updated_at?: string;
}

export interface ShopifyWebhookProduct {
  id: number;
  admin_graphql_api_id?: string;
  title: string;
  handle?: string;
  product_type?: string;
  vendor?: string;
  status?: string;
  updated_at?: string;
  variants?: ShopifyWebhookProductVariant[];
  images?: Array<{ id?: number; src?: string; alt?: string | null }>;
  image?: { src?: string; alt?: string | null } | null;
}

export interface ShopifyOrderLineItem {
  id: number;
  product_id?: number | null;
  variant_id?: number | null;
  title?: string;
  variant_title?: string | null;
  name?: string;
  sku?: string | null;
  quantity: number;
  price: string;
  total_discount?: string;
  fulfillment_status?: string | null;
  tax_lines?: Array<{ price?: string }>;
  properties?: unknown[];
}

export interface ShopifyOrder {
  id: number;
  admin_graphql_api_id?: string;
  order_number?: number;
  name?: string;
  email?: string | null;
  phone?: string | null;
  created_at?: string;
  updated_at?: string;
  cancelled_at?: string | null;
  closed_at?: string | null;
  processed_at?: string;
  currency?: string;
  presentment_currency?: string;
  financial_status?: string;
  fulfillment_status?: string | null;
  total_price: string;
  total_outstanding?: string;
  subtotal_price?: string;
  total_discounts?: string;
  total_tax?: string;
  total_shipping_price_set?: { shop_money?: { amount?: string } };
  gateway?: string;
  payment_gateway_names?: string[];
  note?: string | null;
  customer?: {
    id?: number;
    first_name?: string;
    last_name?: string;
    email?: string;
    phone?: string;
  } | null;
  billing_address?: Record<string, unknown> | null;
  shipping_address?: Record<string, unknown> | null;
  line_items?: ShopifyOrderLineItem[];
  refunds?: Array<{
    id?: number;
    transactions?: Array<{ amount?: string; status?: string }>;
  }>;
}
