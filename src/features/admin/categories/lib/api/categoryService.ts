import api from "@/lib/api";

export interface Category {
  _id: string;
  title: string;
  slug: string;
  short_description?: string;
  parent_category?: string | null;
  description?: string;
  image_url?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CategoriesResponse {
  success: boolean;
  data: {
    categories: Category[];
  };
  timestamp: string;
}

// Category APIs
export const getCategories = async (): Promise<CategoriesResponse> => {
  const response = await api.get("/category");
  return response.data;
}; 