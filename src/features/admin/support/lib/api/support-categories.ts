import api from "@/lib/api";
import {
  CreateSupportCategoryData,
  SupportCategoriesResponse,
  SupportCategory,
  UpdateSupportCategoryData,
} from "../../types/supportCategoryTypes";

// // Get all support categories
export const getSupportCategories = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  status?: "active" | "inactive";
}): Promise<SupportCategoriesResponse> => {
  // const response = await api.get("/support-ticket-categories", { params });
  const queryString = params
    ? "?" +
      Object.entries(params)
        .filter(([_, v]) => v !== undefined && v !== null && v !== "")
        .map(
          ([k, v]) =>
            `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`
        )
        .join("&")
    : "";
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/support-ticket-categories${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
      },
      method: "GET",
    }
  );
  return response.json();
};

// Get single support category
export const getSupportCategory = async (
  id: string
): Promise<{ success: boolean; data: SupportCategory }> => {
  const response = await api.get(`/support-ticket-categories/${id}`);
  return response.data;
};

// Create support category
export const createSupportCategory = async (
  data: CreateSupportCategoryData
): Promise<{ success: boolean; data: SupportCategory }> => {
  const response = await api.post("/support-ticket-categories", data);
  return response.data;
};

// Update support category
export const updateSupportCategory = async (
  id: string,
  data: UpdateSupportCategoryData
): Promise<{ success: boolean; data: SupportCategory }> => {
  const response = await api.put(`/support-ticket-categories/${id}`, data);
  return response.data;
};

// Delete support category
export const deleteSupportCategory = async (
  id: string
): Promise<{ success: boolean }> => {
  const response = await api.delete(`/support-ticket-categories/${id}`);
  return response.data;
};
