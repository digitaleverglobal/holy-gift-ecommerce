import api from "@/lib/api";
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

    const response = await api.get(`/campaigns?${params.toString()}`);
    return response.data;
  },

  // Get campaign statistics
  getStats: async (): Promise<CampaignStatsResponse> => {
    const response = await api.get("/campaigns?summary=true");
    return response.data;
  },

  // Get campaign by ID
  getById: async (
    id: string
  ): Promise<{ success: boolean; data: Campaign; timestamp: string }> => {
    const response = await api.get(`/campaigns/${id}`);
    return response.data;
  },

  // Create new campaign
  create: async (
    data: Partial<Campaign>
  ): Promise<{ success: boolean; data: Campaign; timestamp: string }> => {
    const response = await api.post("/campaigns", data);
    return response.data;
  },

  // Update campaign
  update: async (
    id: string,
    data: Partial<Campaign>
  ): Promise<{ success: boolean; data: Campaign; timestamp: string }> => {
    const response = await api.put(`/campaigns/${id}`, data);
    return response.data;
  },

  // Delete campaign
  delete: async (
    id: string
  ): Promise<{ success: boolean; message: string; timestamp: string }> => {
    const response = await api.delete(`/campaigns/${id}`);
    return response.data;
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
