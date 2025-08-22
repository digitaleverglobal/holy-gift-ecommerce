import api from "@/lib/api";
import {
  Collection,
  CollectionFilters,
  CollectionResponse,
  CollectionStatsResponse,
} from "../../types/collection.types";

export const collectionsApi = {
  // Get all collections with filters
  getAll: async (
    filters: CollectionFilters = {}
  ): Promise<CollectionResponse> => {
    const params = new URLSearchParams();

    if (filters.page) params.append("page", filters.page.toString());
    if (filters.limit) params.append("limit", filters.limit.toString());
    if (filters.sort) params.append("sort", filters.sort);
    if (filters.order) params.append("order", filters.order);
    if (filters.search) params.append("search", filters.search);
    if (filters.status) params.append("status", filters.status);
    if (filters.summary) params.append("summary", "true");

    const response = await api.get(`/collections?${params.toString()}`);
    return response.data;
  },

  // Get collection statistics
  getStats: async (): Promise<CollectionStatsResponse> => {
    const response = await api.get("/collections?summary=true");
    return response.data;
  },

  // Get collection by ID
  getById: async (
    id: string
  ): Promise<{ success: boolean; data: Collection; timestamp: string }> => {
    const response = await api.get(`/collections/${id}`);
    return response.data;
  },

  // Create new collection
  create: async (
    data: Partial<Collection>
  ): Promise<{ success: boolean; data: Collection; timestamp: string }> => {
    const response = await api.post("/collections", data);
    return response.data;
  },

  // Update collection
  update: async (
    id: string,
    data: Partial<Collection>
  ): Promise<{ success: boolean; data: Collection; timestamp: string }> => {
    const response = await api.put(`/collections/${id}`, data);
    return response.data;
  },

  // Delete collection
  delete: async (
    id: string
  ): Promise<{ success: boolean; message: string; timestamp: string }> => {
    const response = await api.delete(`/collections/${id}`);
    return response.data;
  },

  // Toggle collection status
  toggleStatus: async (
    id: string
  ): Promise<{ success: boolean; data: Collection; timestamp: string }> => {
    const collection = await collectionsApi.getById(id);
    const newStatus =
      collection.data.status === "active" ? "inactive" : "active";
    return collectionsApi.update(id, { status: newStatus });
  },

  // Search collections
  search: async (
    query: string,
    filters: Omit<CollectionFilters, "search"> = {}
  ): Promise<CollectionResponse> => {
    return collectionsApi.getAll({ ...filters, search: query });
  },

  // Get collections by status
  getByStatus: async (
    status: "active" | "inactive",
    filters: Omit<CollectionFilters, "status"> = {}
  ): Promise<CollectionResponse> => {
    return collectionsApi.getAll({ ...filters, status });
  },
};
