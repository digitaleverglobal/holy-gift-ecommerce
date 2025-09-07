export interface Product {
  _id: string;
  title: string;
  category_id: string;
  brand: string;
  SKU: string;
}

export interface ProductVariant {
  _id: string;
  product_id: Product;
  SKU: string;
  regular_price: number;
  special_price: number;
  unit_price?: number;
  stock: number | string;
  variant_type: "base" | "variant";
  variant_wise_image: string[];
  product_unit?: string;
  created_at: string;
  updated_at: string;
  __v?: number;
}

export interface CartItemType {
  id: string;
  variant: ProductVariant;
  quantity: number;
  discount: number;
  subtotal: number;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ProductVariantsResponse {
  success: boolean;
  data: {
    variants: ProductVariant[];
    pagination: PaginationInfo;
    filters: {
      product_id: string | null;
      variant_type: string | null;
      min_price: number | null;
      max_price: number | null;
      min_stock: number | null;
      max_stock: number | null;
      has_sale: boolean | null;
    };
  };
  timestamp: string;
}

export interface POSPageProps {
  variantsData: ProductVariantsResponse["data"];
}
