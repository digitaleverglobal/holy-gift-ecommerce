export interface ProductVariant {
  _id: string;
  product_id: string;
  SKU: string;
  regular_price: number;
  special_price: number;
  stock: number;
  variant_type: string;
  created_at: string;
  updated_at: string;
}

export interface Supplier {
  _id: string;
  name: string;
  email?: string;
  address: string;
  phone: string;
  previous_due: number;
  created_at: string;
  updated_at: string;
}

export interface Purchase {
  _id: string;
  product_variant_id: ProductVariant;
  supplier_id: Supplier;
  purchase_date: string;
  invoice_no: string;
  product_total: number;
  discount_amount: number;
  supplier_payable_amount: number;
  supplier_paid_amount: number;
  supplier_due_now: number;
  supplier_total_due: number;
  other_cost: number;
  grand_total: number;
  purchase_note: string;
  created_at: string;
  updated_at: string;
}

export interface CreatePurchaseData {
  supplier_id: string;
  purchase_date: string;
  invoice_no: string;
  product_total: number;
  discount_amount: number;
  supplier_payable_amount: number;
  supplier_paid_amount: number;
  supplier_due_now: number;
  supplier_total_due: number;
  other_cost: number;
  grand_total: number;
  purchase_note: string;
  items: {
    product_variant_id: string;
    unit_cost: number;
    purchase_unit: number;
    subtotal: number;
  }[];
}

export interface UpdatePurchaseData extends CreatePurchaseData {}

export interface PurchasesResponse {
  success: boolean;
  data: {
    purchases: Purchase[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
  timestamp: string;
}
export interface PurchasesPartialResponse {
  purchases: Purchase[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters?: {
    search?: string;
    supplier_id?: string;
    payment_status?: string;
    status?: string;
    has_due?: string;
    start_date?: string | null;
    end_date?: string | null;
  };
}

export interface PurchaseSummaryResponse {
  success: boolean;
  data: {
    total_purchases: number;
    completed_purchases: number;
    pending_purchases: number;
    total_amount: number;
    paid_amount: number;
    due_amount: number;
  };
  timestamp: string;
}

export interface ProductWithVariant {
  _id: string;
  product_id: {
    _id: string;
    title: string;
    category_id: string;
    brand: string;
    SKU: string;
    images: string[];
  };
  SKU: string;
  regular_price: number;
  special_price: number;
  unit_price?: number;
  stock: number;
  variant_type: string;
  variant_attributes?: string[];
  image_url: string[];
  product_unit: string;
  created_at: string;
  updated_at: string;
}

export type PurchaseItem = {
  _id: string;
  purchase_id: string;
  product_variant_id: ProductWithVariant;
  unit_cost: number;
  purchase_unit: number;
  subtotal: number;
  created_at: string;
  updated_at: string;
};

export type PurchaseForView = {
  _id: string;
  supplier_id: Supplier;
  purchase_date: string;
  invoice_no: string;
  product_total: number;
  discount_amount: number;
  supplier_payable_amount: number;
  supplier_paid_amount: number;
  supplier_due_now: number;
  supplier_total_due: number;
  other_cost: number;
  grand_total: number;
  purchase_note: string;
  created_at: string;
  updated_at: string;
  items: PurchaseItem[];
};
