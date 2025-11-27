// Using native fetch for same-origin admin API calls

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
  const res = await fetch(`/api/admin/category`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message || json?.message || "Failed to fetch categories");
  return json as CategoriesResponse;
}; 