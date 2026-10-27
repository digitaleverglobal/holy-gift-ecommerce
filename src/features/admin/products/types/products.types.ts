export interface Product {
  _id: string;
  title: string;
  category_id: string | { _id: string; title: string; slug: string };
  brand: string | { _id: string; title: string };
  subtitle?: string;
  short_description?: string;
  long_description?: string;
  images: string[];
  slug: string;
  SKU: string;
  regular_price: number;
  special_price?: number;
  barcode: string;
  shipping_weight?: number;
  type: "single" | "combo";
  status: "active" | "inactive";
  is_campaigned_product: boolean;
  payment_option: "partial-payment" | "full-payment" | "no-payment";
  partial_payment_amount?: number;
  is_add_to_cart: boolean;
  free_delivery_eligible: boolean;
  delivery_charge_inside_dhaka?: number | null;
  delivery_charge_outside_dhaka?: number | null;
  gift_product?: {
    product_id: string | { _id: string; title: string; images?: string[] };
    variant_ids: string[];
    price: number;
    required_quantity?: number;
    gift_quantity?: number;
  } | null;
  offer_products?: ProductOffer;
  created_at: string;
  updated_at: string;
}

export interface ProductsResponse {
  success: boolean;
  data: {
    products: Product[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      search: string | null;
      status: string | null;
      category_id: string | null;
      brand: string | null;
      type: string | null;
    };
  };
  timestamp: string;
}

export interface ProductSummaryResponse {
  success: boolean;
  data: {
    total_products: number;
    active_products: number;
    inactive_products: number;
    landing_products: number;
    combo_products: number;
    recent_products: number;
    products_on_sale: number;
  };
  timestamp: string;
}

export interface ProductOffer {
  title: string;
  description?: string;
  offer_type: "percentage" | "value" | "free_delivery";
  value?: number; // optional for free_delivery
  validity?: number; // in hours, optional
  products: string[]; // array of product IDs (base products, not variants)
  offer_image?: string; // optional offer image URL
}

export interface CreateProductData {
  title: string;
  category_id: string;
  brand?: string;
  subtitle?: string;
  short_description?: string;
  long_description?: string;
  images: string[];
  slug: string;
  // SKU?: string;
  regular_price: number;
  special_price?: number;
  barcode: string;
  shipping_weight?: number;
  type?: "single" | "combo" | "raw-material";
  status?: "active" | "inactive";
  free_delivery_eligible?: boolean;
  delivery_charge_inside_dhaka?: number | null;
  delivery_charge_outside_dhaka?: number | null;
  gift_product?: {
    product_id: string;
    variant_ids: string[];
    price: number;
    required_quantity?: number;
    gift_quantity?: number;
  } | null;
  combo_items?: { product_id: string }[];
  offer_products?: ProductOffer;
}

export interface UpdateProductData {
  title?: string;
  category_id?: string;
  brand?: string;
  subtitle?: string;
  short_description?: string;
  long_description?: string;
  images?: string[];
  slug?: string;
  SKU?: string;
  regular_price?: number;
  special_price?: number;
  barcode?: string;
  shipping_weight?: number;
  type?: "single" | "combo" | "raw-material";
  status?: "active" | "inactive";
  free_delivery_eligible?: boolean;
  delivery_charge_inside_dhaka?: number | null;
  delivery_charge_outside_dhaka?: number | null;
  gift_product?: {
    product_id: string;
    variant_ids: string[];
    price: number;
    required_quantity?: number;
    gift_quantity?: number;
  } | null;
}

export interface ProductVariant {
  _id: string;
  product_id:
    | string
    | {
        _id: string;
        title: string;
      };
  SKU: string;
  regular_price: number;
  special_price?: number;
  stock: number;
  variant_type: "base" | "variant";
  image_url: string[];
  // variant_wise_image?: string[];
  barcode?: string;
  unit_price: number;
  product_unit: string;
  shipping_weight?: number;
  is_campaigned_product: boolean;
  created_at: string;
  updated_at: string;
  __v: number;
  attributes?: Array<{
    attribute_id: {
      _id: string;
      attribute_name: string;
    };
    attribute_item_id: {
      _id: string;
      item_name: string;
    };
  }>;
}

// Alias for consistency with schema naming
export type IProductVariant = ProductVariant;

export interface ProductVariantsResponse {
  success: boolean;
  data: {
    product: {
      _id: string;
      title: string;
      SKU: string;
    };
    variants: ProductVariant[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
  timestamp: string;
}

export interface VariantAttributeData {
  _id: string;
  variant_id: string;
  attribute_id: {
    _id: string;
    attribute_name: string;
  };
  attribute_item_id: {
    _id: string;
    item_name: string;
  };
  created_at: string;
  updated_at: string;
  __v: number;
}

export interface VariantAttributesResponse {
  success: boolean;
  data: {
    variant: {
      _id: string;
      SKU: string;
      regular_price: number;
      special_price?: number;
    };
    attributes: VariantAttributeData[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
  timestamp: string;
}

export interface VariantAttribute {
  attribute_id: string;
  items: string;
}

export interface CreateVariantData {
  attributes: VariantAttribute[];
  regular_price: number;
  special_price?: number;
  stock: number;
  variant_type: "variant";
  image_url: (string | File)[];
  barcode?: string;
  unit_price: number;
  product_unit: string;
  shipping_weight?: number;
}

export interface UpdateVariantData {
  regular_price?: number;
  special_price?: number;
  stock?: number;
  unit_price?: number;
  product_unit?: string;
  barcode?: string;
  shipping_weight?: number;
  image_url?: string[];
  SKU?: string;
}

export interface CreateProductVariantsData {
  product_id: string;
  product_variants: CreateVariantData[];
}

export interface CreateVariantsResponse {
  success: boolean;
  data: {
    message: string;
    variants: ProductVariant[];
    total_variants: number;
    total_attributes: number;
  };
  timestamp: string;
}
