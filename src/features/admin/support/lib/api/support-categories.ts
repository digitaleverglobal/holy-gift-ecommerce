import api from "@/lib/api";

export interface SupportCategory {
  _id: string;
  category_name: string;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
  __v: number;
}

export interface SupportCategoriesPartialResponse {
  support_ticket_categories: SupportCategory[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    status: string | null;
  };
}
export interface SupportCategoriesResponse {
  success: boolean;
  data: {
    support_ticket_categories: SupportCategory[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      status: string | null;
    };
  };
  timestamp: string;
}

export interface SupportCategorySummaryResponse {
  success: boolean;
  data: {
    total_categories: number;
    active_categories: number;
    inactive_categories: number;
    recent_categories: number;
  };
  timestamp: string;
}

export interface CreateSupportCategoryData {
  category_name: string;
  status: "active" | "inactive";
}

export interface UpdateSupportCategoryData {
  category_name: string;
  status: "active" | "inactive";
}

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

// // Get support categories summary
// export const getSupportCategoriesSummary =
//   async (): Promise<SupportCategorySummaryResponse> => {
//     // const response = await api.get("/support-ticket-categories?summary=true");
//     const response = await fetch(
//       `${process.env.NEXT_PUBLIC_API_URL}/support-ticket-categories?summary=true`,
//       {
//         headers: {
//           "Content-Type": "application/json",
//         },
//         method: "GET",
//       }
//     );
//     return response.json();
//   };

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
