import mongoose from "mongoose";

export interface IHighlightProductType {
  _id: mongoose.Types.ObjectId;
  title: string;
  title_color: string;
  display_order: number;
  status: "active" | "inactive";
  max_products: number;
  created_at: Date;
  updated_at: Date;
}

export interface IHighlightProduct {
  _id: mongoose.Types.ObjectId;
  highlight_type_id: mongoose.Types.ObjectId;
  product_id: mongoose.Types.ObjectId;
  display_order: number;
  status: "active" | "inactive";
  created_at: Date;
  updated_at: Date;
}

export interface CreateHighlightProductTypeRequest {
  title: string;
  title_color: string;
  display_order: number;
  status?: "active" | "inactive";
  max_products?: number;
}

export interface UpdateHighlightProductTypeRequest {
  title?: string;
  title_color?: string;
  display_order?: number;
  status?: "active" | "inactive";
  max_products?: number;
}

export interface CreateHighlightProductRequest {
  highlight_type_id: string;
  product_id: string;
  display_order: number;
  status?: "active" | "inactive";
}

export interface UpdateHighlightProductRequest {
  highlight_type_id?: string;
  product_id?: string;
  display_order?: number;
  status?: "active" | "inactive";
}

export interface HighlightProductTypeWithProducts
  extends IHighlightProductType {
  products: Array<{
    _id: mongoose.Types.ObjectId;
    product_id: mongoose.Types.ObjectId;
    display_order: number;
    status: "active" | "inactive";
    product: {
      _id: mongoose.Types.ObjectId;
      title: string;
      slug: string;
      images: string[];
      regular_price: number;
      special_price?: number;
      status: "active" | "inactive";
    };
  }>;
}

// Response types following the brands/hero-section pattern
export interface HighlightProductType {
  _id: string;
  title: string;
  title_color: string;
  display_order: number;
  status: "active" | "inactive";
  max_products: number;
  created_at: string;
  updated_at: string;
}

export interface HighlightProduct {
  _id: string;
  highlight_type_id: string;
  product_id: string;
  display_order: number;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
}

export interface HighlightProductTypeSummaryResponse {
  success: boolean;
  data: {
    total_highlight_product_types: number;
    active_highlight_product_types: number;
    inactive_highlight_product_types: number;
    recent_highlight_product_types: number;
  };
  timestamp: string;
}

export interface HighlightProductTypesResponse {
  success: boolean;
  data: {
    highlight_product_types: HighlightProductType[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      search: string | null;
      status: string | null;
    };
  };
  timestamp: string;
}

export interface HighlightProductSummaryResponse {
  success: boolean;
  data: {
    total_highlight_products: number;
    active_highlight_products: number;
    inactive_highlight_products: number;
    recent_highlight_products: number;
  };
  timestamp: string;
}

export interface HighlightProductsResponse {
  success: boolean;
  data: {
    highlight_products: HighlightProduct[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      search: string | null;
      status: string | null;
      highlight_type_id: string | null;
    };
  };
  timestamp: string;
}

export interface HighlightProductTypeResponse {
  success: boolean;
  data: HighlightProductType;
  timestamp: string;
}

export interface HighlightProductResponse {
  success: boolean;
  data: HighlightProduct;
  timestamp: string;
}

export interface HighlightProductDeleteResponse {
  success: boolean;
  data: {
    message: string;
  };
  timestamp: string;
}

export interface HighlightProductFilters {
  search?: string;
  status?: "active" | "inactive";
  highlight_type_id?: string;
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
}

export interface HighlightProductListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: "active" | "inactive";
  highlight_type_id?: string;
  sort?: string;
  order?: "asc" | "desc";
  summary?: "true" | "false";
  include_product?: "true" | "false";
}
