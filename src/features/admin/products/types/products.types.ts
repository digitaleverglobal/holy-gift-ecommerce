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
  barcode?: number;
  shipping_weight?: number;
  type: "single" | "combo";
  status: "active" | "inactive";
  is_landing: boolean;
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

export interface CreateProductData {
  title: string;
  category_id: string;
  brand?: string;
  subtitle?: string;
  short_description?: string;
  long_description?: string;
  images: string[];
  slug: string;
  SKU?: string;
  regular_price: number;
  special_price?: number;
  barcode?: number;
  shipping_weight?: number;
  type?: "single" | "combo";
  status?: "active" | "inactive";
  is_landing?: boolean;
  combo_items?: { product_id: string }[];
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
  barcode?: number;
  shipping_weight?: number;
  type?: "single" | "combo";
  status?: "active" | "inactive";
  is_landing?: boolean;
}

export interface ProductVariant {
  _id: string;
  product_id: string;
  SKU: string;
  regular_price: number;
  special_price?: number;
  stock: string;
  variant_type: "base" | "variant";
  image_url: string[];
  variant_wise_image?: string[];
  barcode?: string;
  unit_price: number;
  product_unit: string;
  shipping_weight?: number;
  created_at: string;
  updated_at: string;
  __v: number;
}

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
    name: string;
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
  stock: string;
  variant_type: "variant";
  image_url?: string[];
  variant_wise_image?: string[];
  barcode?: string;
  unit_price: number;
  product_unit: string;
  shipping_weight?: number;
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
