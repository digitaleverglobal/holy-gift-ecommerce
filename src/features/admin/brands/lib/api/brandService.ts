import api from "@/lib/api";
import {
  Brand,
  BrandsResponse,
  CreateBrandData,
  UpdateBrandData,
} from "../../types/brands.types";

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
