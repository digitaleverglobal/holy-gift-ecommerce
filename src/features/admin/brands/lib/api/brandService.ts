import api from "@/lib/api";

export interface Brand {
  _id: string;
  title: string;
  translation?: string;
  priority: number;
  description?: string;
  image?: string;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
}

export interface BrandsResponse {
  success: boolean;
  data: {
    brands: Brand[];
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

export interface BrandSummaryResponse {
  success: boolean;
  data: {
    total_brands: number;
    active_brands: number;
    inactive_brands: number;
    recent_brands: number;
  };
  timestamp: string;
}

export interface CreateBrandData {
  title: string;
  translation?: string;
  priority: number;
  description?: string;
  image?: string;
  status: "active" | "inactive";
}

export interface UpdateBrandData {
  title?: string;
  translation?: string;
  priority?: number;
  description?: string;
  image?: string;
  status?: "active" | "inactive";
}

// Brand APIs
export const getBrands = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  status?: string;
}): Promise<BrandsResponse> => {
  const response = await api.get("/brands", { params });
  return response.data;
};

export const getBrandsSummary = async (): Promise<BrandSummaryResponse> => {
  const response = await api.get("/brands?summary=true");
  return response.data;
};

export const getBrand = async (
  id: string
): Promise<{ success: boolean; data: Brand }> => {
  const response = await api.get(`/brands/${id}`);
  return response.data;
};

export const createBrand = async (
  data: CreateBrandData
): Promise<{ success: boolean; data: Brand }> => {
  const response = await api.post("/brands", data);
  return response.data;
};

export const updateBrand = async (
  id: string,
  data: UpdateBrandData
): Promise<{ success: boolean; data: Brand }> => {
  const response = await api.put(`/brands/${id}`, data);
  return response.data;
};

export const deleteBrand = async (
  id: string
): Promise<{ success: boolean }> => {
  const response = await api.delete(`/brands/${id}`);
  return response.data;
};
