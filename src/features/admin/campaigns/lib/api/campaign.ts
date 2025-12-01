import {
  Campaign,
  CampaignFilters,
  CampaignResponse,
  CampaignStatsResponse,
} from "../../types/campaign.types";

export const campaignsApi = {
  // Get all campaigns with filters
  getAll: async (filters: CampaignFilters = {}): Promise<CampaignResponse> => {
    const params = new URLSearchParams();

    if (filters.page) params.append("page", filters.page.toString());
    if (filters.limit) params.append("limit", filters.limit.toString());
    if (filters.sort) params.append("sort", filters.sort);
    if (filters.order) params.append("order", filters.order);
    if (filters.search) params.append("search", filters.search);
    if (filters.status) params.append("status", filters.status);
    if (filters.summary) params.append("summary", "true");

    const res = await fetch(`/api/admin/campaigns?${params.toString()}`, {
      credentials: "include",
    });

    const json = await res.json();
    if (!res.ok) {
      const msg =
        json?.error?.message || json?.message || "Failed to fetch campaigns";
      throw new Error(msg);
    }

    return json;
  },

  // Get campaign statistics
  getStats: async (): Promise<CampaignStatsResponse> => {
    const res = await fetch(`/api/admin/campaigns?summary=true`, {
      credentials: "include",
    });
    const json = await res.json();
    if (!res.ok) {
      const msg =
        json?.error?.message ||
        json?.message ||
        "Failed to fetch campaign stats";
      throw new Error(msg);
    }
    return json;
  },

  // Get campaign by ID
  getById: async (
    id: string
  ): Promise<{ success: boolean; data: Campaign; timestamp: string }> => {
    const res = await fetch(`/api/admin/campaigns/${id}`, {
      credentials: "include",
    });
    const json = await res.json();
    if (!res.ok) {
      const msg =
        json?.error?.message || json?.message || "Failed to fetch campaign";
      throw new Error(msg);
    }
    return json;
  },

  // Create new campaign
  create: async (
    data: Partial<Campaign> | FormData
  ): Promise<{ success: boolean; data: Campaign; timestamp: string }> => {
    const isFormData = data instanceof FormData;
    const res = await fetch(`/api/admin/campaigns`, {
      method: "POST",
      headers: isFormData ? {} : { "Content-Type": "application/json" },
      credentials: "include",
      body: isFormData ? data : JSON.stringify(data),
    });

    const json = await res.json();

    if (!res.ok) {
      const msg =
        json?.error?.message || json?.message || "Failed to create campaign";
      throw new Error(msg);
    }

    return json;
  },

  // Update campaign
  update: async (
    id: string,
    data: Partial<Campaign> | FormData
  ): Promise<{ success: boolean; data: Campaign; timestamp: string }> => {
    const isFormData = data instanceof FormData;
    const res = await fetch(`/api/admin/campaigns/${id}`, {
      method: "PUT",
      headers: isFormData ? {} : { "Content-Type": "application/json" },
      credentials: "include",
      body: isFormData ? data : JSON.stringify(data),
    });

    const json = await res.json();

    if (!res.ok) {
      const msg =
        json?.error?.message || json?.message || "Failed to update campaign";
      throw new Error(msg);
    }

    return json;
  },

  // Delete campaign
  delete: async (
    id: string
  ): Promise<{ success: boolean; message: string; timestamp: string }> => {
    const res = await fetch(`/api/admin/campaigns/${id}`, {
      method: "DELETE",
      credentials: "include",
    });

    const json = await res.json();

    if (!res.ok) {
      const msg =
        json?.error?.message || json?.message || "Failed to delete campaign";
      throw new Error(msg);
    }

    return json;
  },

  // Toggle campaign status
  toggleStatus: async (
    id: string
  ): Promise<{ success: boolean; data: Campaign; timestamp: string }> => {
    const campaign = await campaignsApi.getById(id);
    const newStatus = campaign.data.status === "active" ? "inactive" : "active";
    return campaignsApi.update(id, { status: newStatus });
  },

  // Search campaigns
  search: async (
    query: string,
    filters: Omit<CampaignFilters, "search"> = {}
  ): Promise<CampaignResponse> => {
    return campaignsApi.getAll({ ...filters, search: query });
  },

  // Get campaigns by status
  getByStatus: async (
    status: "active" | "inactive",
    filters: Omit<CampaignFilters, "status"> = {}
  ): Promise<CampaignResponse> => {
    return campaignsApi.getAll({ ...filters, status });
  },
};
