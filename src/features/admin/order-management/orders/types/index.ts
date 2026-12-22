export type OrderDetailsProps = {
  details_pending?: boolean;
  _id: string;
  order_status: string;
  invoice_id: string;
  source_channel?: "internal" | "woocommerce" | "shopify" | "custom" | "pos";
  source_store_name_snapshot?: string;
  external_order_number?: string;
  woo_status?: string;
  shopify_status?: string;
  shopify_financial_status?: string;
  shopify_fulfillment_status?: string;
  sync_status?: "synced" | "pending" | "needs_review" | "error";
  name?: string;
  phone?: string;
  is_duplicate: boolean;
  staff_note?: {
    content: string;
    createdAt: Date;
    created_by: boolean;
    _id: string;
  };
  staff_notes?: Array<{
    _id: string;
    content: string;
    createdAt: Date;
    created_by?: {
      _id: string;
      name: string;
      email: string;
    };
  }>;
  order_source: {
    _id: string;
    name: string;
    is_active?: boolean;
  };
  order_tag?: string | null;
  customer_tag?: string | null;
  customer: {
    _id: string;
    name: string;
    phone: string;
    alternative_phone?: string;
    email?: string;
    completed_orders?: number;
    cancelled_orders?: number;
    total_completed_order?: number;
    total_order?: number;
  };
  activity_log?: {
    _id: string;
    action_type: string;
    entity_type: string;
    entity_id: string;
    description: string;
    created_at: string;
    admin_details: {
      _id: string;
      email: string;
      role: string;
      name: string;
    };
  };
  items: {
    _id?: string;
    product_variant_id: {
      _id?: string;
      id?: string;
      name?: string;
      SKU: string;
      special_price?: number;
      regular_price?: number;
      unit_price?: number;
      stock?: number;
      image_url?: string[];
      product_id: {
        _id?: string;
        id?: string;
        title: string;
        slug?: string;
        regular_price?: number;
        special_price?: number;
        images?: string[];
      };
    };
    quantity: number;
    unit_price?: number;
    subtotal?: number;
    grand_total?: number;
  }[];
  shipping_address: string;
  district?: string;
  thana?: string;
  delivery_location?: string;
  user_ip?: string;
  order_type?: string;
  payment_method?: string;
  payment_status?: string;
  selected_delivery_option?: string | null;
  device_id?: string;
  grand_total: number;
  courier: string;
  courier_status?: string;
  courier_submitted_at?: Date;
  subtotal: number;
  paid_amount: number;
  shipping_charge: number;
  tax?: number;
  discount_type?: string;
  discount_amount: number;
  advance_payment?: number;
  courier_charge_to_me?: number;
  coupon_discount_amount?: number;
  coupon_amount?: number;
  return_amount?: number;
  cod_change?: boolean;
  cod_change_approved?: boolean;
  courier_history?: {
    mobile_number: string;
    total_parcels: number;
    total_delivered: number;
    total_cancel: number;
    apis?: {
      Pathao: {
        total_parcels: number;
        total_delivered_parcels: number;
        total_cancelled_parcels: number;
      };
      Steadfast: {
        total_parcels: number;
        total_delivered_parcels: number;
        total_cancelled_parcels: number;
      };
      RedX: {
        total_parcels: number;
        total_delivered_parcels: number;
        total_cancelled_parcels: number;
      };
      Paperfly: {
        total_parcels: number;
        total_delivered_parcels: number;
        total_cancelled_parcels: number;
      };
    };
  } | null;
  due_amount: number;
  created_by?: {
    _id: string;
    name: string;
    email: string;
    role?: string;
  };
  assigned_to?: {
    _id: string;
    name: string;
    email: string;
    role?: string;
  };
  assign_by?: {
    _id: string;
    name: string;
    email: string;
    role?: string;
  };
  assigned_at?: Date;
  order_status_added_at?: string | Date;
  confirmed_at?: string | Date;
  transaction_id?: string;
  createdAt: Date;
  updatedAt: Date;
  is_printed?: boolean;
  printed_at?: Date | string;
  printed_by?:
    | string
    | { _id: string; name: string; email: string; role?: string };
  payment_gateway?: {
    _id: string;
    title: string;
    type: string;
  };
  last_updated_by?: {
    _id: string;
    name: string;
    email: string;
    role?: string;
  };
  last_updated_at?: Date | string;
  // 🔹 Facebook Ad Tracking
  facebook_tracking?: {
    ad_account_id?: string;
    campaign_id?: string;
    adset_id?: string;
    ad_id?: string;
    click_id?: string;
    captured_at?: Date | string;
  } | null;
  // 🔹 Cross-sell tracking
  has_additional_products?: boolean;
  sale_type?: "normal" | "cs_sell" | "ts_sell";
  additional_products_amount?: number;
  // 🔹 Bump order tracking
  is_bump_order?: boolean;
  parent_order_id?: string | null;
  parent_order?: {
    _id: string;
    invoice_id: string;
  };
  // 🎁 Spin & Win reward tracking
  has_spin_reward?: boolean;
  spin_reward?: {
    reward_code: string;
    reward_type: "percentage" | "fixed" | "free_product" | "free_shipping";
    reward_label: string;
    discount_amount: number;
    campaign_name: string;
  } | null;
  __v?: number;
};

export type IOrderSelectorProps = {
  label: string;
  value: string;
  sku?: string;
  stock?: number;
  attributes?: string[];
};
export type IOrderStatusCount = {
  order_status: string;
  count: number;
};
export interface IOrderSource {
  name: string;
  description?: string;
  is_active: boolean;
  is_default: boolean;
  createdAt: Date;
  updatedAt: Date;
  count: number;
  id: string;
}
export interface IEmployeeOrderCount {
  employeeId: string;
  employeeName: string;
  employeeEmail: string;
  employeeImage?: string;
  orderCount: number;
  assignedAt?: Date;
  _id: string;
}
export interface IDistrictOrderCount {
  district: string;
  orderCount: number;
  _id: string;
  totalRevenue: number;
  averageOrderValue: number;
}

export interface ICourierStatusCount {
  status: string;
  statusLabel: string;
  orderCount: number;
  totalValue: number;
  averageOrderValue: number;
}
