// Use native fetch for same-origin admin API calls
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
  const query = new URLSearchParams();
  if (params) {
    if (params.page) query.append("page", params.page.toString());
    if (params.limit) query.append("limit", params.limit.toString());
    if (params.search) query.append("search", params.search);
    if (params.status) query.append("status", params.status);
    if (params.sort) query.append("sort", params.sort);
    if (params.order) query.append("order", params.order);
  }

  const res = await fetch(`/api/admin/hero-section?${query.toString()}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });
  const json = await res.json();
  if (!res.ok)
    throw new Error(
      json?.error?.message || json?.message || "Failed to fetch hero sections"
    );
  return json as HeroSectionsResponse;
};

export const getHeroSectionById = async (
  id: string
): Promise<{ success: boolean; data: HeroSection }> => {
  const res = await fetch(`/api/admin/hero-section/${id}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });
  const json = await res.json();
  if (!res.ok)
    throw new Error(
      json?.error?.message || json?.message || "Failed to fetch hero section"
    );
  return json as { success: boolean; data: HeroSection };
};

export const createHeroSection = async (
  data: CreateHeroSectionRequest
): Promise<{ success: boolean; data: HeroSection }> => {
  const res = await fetch(`/api/admin/hero-section`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok)
    throw new Error(
      json?.error?.message || json?.message || "Failed to create hero section"
    );
  return json as { success: boolean; data: HeroSection };
};

export const updateHeroSection = async (
  id: string,
  data: UpdateHeroSectionRequest
): Promise<{ success: boolean; data: HeroSection }> => {
  const res = await fetch(`/api/admin/hero-section/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok)
    throw new Error(
      json?.error?.message || json?.message || "Failed to update hero section"
    );
  return json as { success: boolean; data: HeroSection };
};

export const deleteHeroSection = async (
  id: string
): Promise<HeroSectionDeleteResponse> => {
  const res = await fetch(`/api/admin/hero-section/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  const json = await res.json();
  if (!res.ok)
    throw new Error(
      json?.error?.message || json?.message || "Failed to delete hero section"
    );
  return json as HeroSectionDeleteResponse;
};
