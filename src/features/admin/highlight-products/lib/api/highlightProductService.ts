// ---------------------------------------
// Generic Fetch Helper
// ---------------------------------------
const BASE_URL = "/api/admin"; // same-origin backend (no NEXT_PUBLIC_API_URL)

async function fetchAPI<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE_URL}${url}`, {
    headers: {
      "Content-Type": "application/json",
    },
    ...options,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `API Error (${response.status}): ${errorText || response.statusText}`
    );
  }

  return response.json();
}

// ---------------------------------------
// Imports
// ---------------------------------------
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

// ---------------------------------------
// Highlight Product Types APIs
// ---------------------------------------
export const getHighlightProductTypes = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  status?: string;
  include_products?: boolean;
}): Promise<HighlightProductTypesResponse> => {
  const query = new URLSearchParams();

  if (params?.page) query.append("page", params.page.toString());
  if (params?.limit) query.append("limit", params.limit.toString());
  if (params?.sort) query.append("sort", params.sort);
  if (params?.order) query.append("order", params.order);
  if (params?.search) query.append("search", params.search);
  if (params?.status) query.append("status", params.status);
  if (params?.include_products)
    query.append("include_products", params.include_products.toString());

  return fetchAPI(`/highlight-product-types?${query.toString()}`);
};

export const getHighlightProductType = async (
  id: string
): Promise<{ success: boolean; data: HighlightProductType }> => {
  return fetchAPI(`/highlight-product-types/${id}`);
};

export const createHighlightProductType = async (
  data: CreateHighlightProductTypeRequest
): Promise<{ success: boolean; data: HighlightProductType }> => {
  return fetchAPI(`/highlight-product-types`, {
    method: "POST",
    body: JSON.stringify(data),
  });
};

export const updateHighlightProductType = async (
  id: string,
  data: UpdateHighlightProductTypeRequest
): Promise<{ success: boolean; data: HighlightProductType }> => {
  return fetchAPI(`/highlight-product-types/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
};

export const deleteHighlightProductType = async (
  id: string
): Promise<{ success: boolean; message: string; deletedProducts?: number }> => {
  return fetchAPI(`/highlight-product-types/${id}`, {
    method: "DELETE",
  });
};

export const getHighlightProductTypesSummary =
  async (): Promise<HighlightProductTypeSummaryResponse> => {
    return fetchAPI(`/highlight-product-types?summary=true`);
  };

// ---------------------------------------
// Highlight Product APIs
// ---------------------------------------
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
  const query = new URLSearchParams();

  if (params?.page) query.append("page", params.page.toString());
  if (params?.limit) query.append("limit", params.limit.toString());
  if (params?.sort) query.append("sort", params.sort);
  if (params?.order) query.append("order", params.order);
  if (params?.search) query.append("search", params.search);
  if (params?.status) query.append("status", params.status);
  if (params?.highlight_type_id)
    query.append("highlight_type_id", params.highlight_type_id);
  if (params?.populate) query.append("populate", params.populate.toString());

  return fetchAPI(`/highlight-products?${query.toString()}`);
};

export const getHighlightProduct = async (
  id: string
): Promise<{ success: boolean; data: HighlightProduct }> => {
  return fetchAPI(`/highlight-products/${id}`);
};

export const createHighlightProduct = async (
  data: CreateHighlightProductRequest
): Promise<{ success: boolean; data: HighlightProduct }> => {
  return fetchAPI(`/highlight-products`, {
    method: "POST",
    body: JSON.stringify(data),
  });
};

export const updateHighlightProduct = async (
  id: string,
  data: UpdateHighlightProductRequest
): Promise<{ success: boolean; data: HighlightProduct }> => {
  return fetchAPI(`/highlight-products/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
};

export const deleteHighlightProduct = async (
  id: string
): Promise<{ success: boolean; message: string }> => {
  return fetchAPI(`/highlight-products/${id}`, {
    method: "DELETE",
  });
};

export const getHighlightProductsSummary =
  async (): Promise<HighlightProductSummaryResponse> => {
    return fetchAPI(`/highlight-products?summary=true`);
  };
