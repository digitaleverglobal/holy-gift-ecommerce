import api from "@/lib/api";

export interface Product {
  _id: string;
  title: string;
  category_id: string | { _id: string; title: string };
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

// Product APIs
export const getProducts = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  status?: string;
  category_id?: string;
  brand?: string;
  type?: string;
}): Promise<ProductsResponse> => {
  const response = await api.get("/products", { params });
  return response.data;
};

export const getProductsSummary = async (): Promise<ProductSummaryResponse> => {
  const response = await api.get("/products?summary=true");
  return response.data;
};

export const getProduct = async (
  id: string
): Promise<{ success: boolean; data: Product }> => {
  const response = await api.get(`/products/${id}`);
  return response.data;
};

export const createProduct = async (
  data: CreateProductData
): Promise<{ success: boolean; data: Product }> => {
  const response = await api.post("/products", data);
  return response.data;
};

export const updateProduct = async (
  id: string,
  data: UpdateProductData
): Promise<{ success: boolean; data: Product }> => {
  const response = await api.put(`/products/${id}`, data);
  return response.data;
};

export const deleteProduct = async (
  id: string
): Promise<{ success: boolean }> => {
  const response = await api.delete(`/products/${id}`);
  return response.data;
};

export const toggleProductStatus = async (
  id: string,
  status: "active" | "inactive"
): Promise<{ success: boolean; data: Product }> => {
  const response = await api.patch(`/products/${id}/status`, { status });
  return response.data;
}; 