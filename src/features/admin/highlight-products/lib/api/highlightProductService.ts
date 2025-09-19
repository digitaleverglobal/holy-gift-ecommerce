import api from "@/lib/api";
import {
  HighlightProductType,
  HighlightProduct,
  HighlightProductTypesResponse,
  HighlightProductsResponse,
  HighlightProductTypeSummaryResponse,
  HighlightProductSummaryResponse,
  CreateHighlightProductTypeRequest,
  UpdateHighlightProductTypeRequest,
  CreateHighlightProductRequest,
  UpdateHighlightProductRequest,
} from "../../types";

// Highlight Product Type APIs
export const getHighlightProductTypes = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  status?: string;
  include_products?: boolean;
}): Promise<HighlightProductTypesResponse> => {
  const response = await api.get("/highlight-product-types", { params });
  return response.data;
};

export const getHighlightProductType = async (
  id: string
): Promise<{ success: boolean; data: HighlightProductType }> => {
  const response = await api.get(`/highlight-product-types/${id}`);
  return response.data;
};

export const createHighlightProductType = async (
  data: CreateHighlightProductTypeRequest
): Promise<{ success: boolean; data: HighlightProductType }> => {
  const response = await api.post("/highlight-product-types", data);
  return response.data;
};

export const updateHighlightProductType = async (
  id: string,
  data: UpdateHighlightProductTypeRequest
): Promise<{ success: boolean; data: HighlightProductType }> => {
  const response = await api.put(`/highlight-product-types/${id}`, data);
  return response.data;
};

export const deleteHighlightProductType = async (
  id: string
): Promise<{ success: boolean; message: string; deletedProducts?: number }> => {
  const response = await api.delete(`/highlight-product-types/${id}`);
  return response.data;
};

export const getHighlightProductTypesSummary =
  async (): Promise<HighlightProductTypeSummaryResponse> => {
    const response = await api.get("/highlight-product-types?summary=true");
    return response.data;
  };

// Highlight Product APIs
export const getHighlightProducts = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  status?: string;
  highlight_type_id?: string;
  populate?: boolean;
}): Promise<HighlightProductsResponse> => {
  const response = await api.get("/highlight-products", { params });
  return response.data;
};

export const getHighlightProduct = async (
  id: string
): Promise<{ success: boolean; data: HighlightProduct }> => {
  const response = await api.get(`/highlight-products/${id}`);
  return response.data;
};

export const createHighlightProduct = async (
  data: CreateHighlightProductRequest
): Promise<{ success: boolean; data: HighlightProduct }> => {
  const response = await api.post("/highlight-products", data);
  return response.data;
};

export const updateHighlightProduct = async (
  id: string,
  data: UpdateHighlightProductRequest
): Promise<{ success: boolean; data: HighlightProduct }> => {
  const response = await api.put(`/highlight-products/${id}`, data);
  return response.data;
};

export const deleteHighlightProduct = async (
  id: string
): Promise<{ success: boolean; message: string }> => {
  const response = await api.delete(`/highlight-products/${id}`);
  return response.data;
};

export const getHighlightProductsSummary =
  async (): Promise<HighlightProductSummaryResponse> => {
    const response = await api.get("/highlight-products?summary=true");
    return response.data;
  };
