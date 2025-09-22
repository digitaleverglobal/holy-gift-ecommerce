import api from "@/lib/api";
import {
  HeroSection,
  HeroSectionsResponse,
  HeroSectionResponse,
  HeroSectionDeleteResponse,
  CreateHeroSectionRequest,
  UpdateHeroSectionRequest,
  HeroSectionListParams,
} from "../../types/hero-section.types";

// Hero Section APIs
export const getHeroSections = async (params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: "active" | "inactive";
  sort?: string;
  order?: "asc" | "desc";
}): Promise<HeroSectionsResponse> => {
  const response = await api.get("/hero-section", { params });
  return response.data;
};

export const getHeroSectionById = async (
  id: string
): Promise<{ success: boolean; data: HeroSection }> => {
  const response = await api.get(`/hero-section/${id}`);
  return response.data;
};

export const createHeroSection = async (
  data: CreateHeroSectionRequest
): Promise<{ success: boolean; data: HeroSection }> => {
  const response = await api.post("/hero-section", data);
  return response.data;
};

export const updateHeroSection = async (
  id: string,
  data: UpdateHeroSectionRequest
): Promise<{ success: boolean; data: HeroSection }> => {
  const response = await api.put(`/hero-section/${id}`, data);
  return response.data;
};

export const deleteHeroSection = async (
  id: string
): Promise<HeroSectionDeleteResponse> => {
  const response = await api.delete(`/hero-section/${id}`);
  return response.data;
};
