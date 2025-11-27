import {
  Collection,
  CollectionFilters,
  CollectionResponse,
  CollectionStatsResponse,
} from "../../types/collection.types";

const BASE_URL = ""; // keep empty to use relative API routes (same domain)

async function fetchAPI<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE_URL}${url}`, {
    headers: {
      "Content-Type": "application/json",
    },
    ...options,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `API Error (${response.status}): ${errorText || response.statusText}`
    );
  }

  return response.json();
}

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

    return fetchAPI(`/collections?${params.toString()}`);
  },

  // Get collection statistics
  getStats: async (): Promise<CollectionStatsResponse> => {
    return fetchAPI("/collections?summary=true");
  },

  // Get collection by ID
  getById: async (
    id: string
  ): Promise<{ success: boolean; data: Collection; timestamp: string }> => {
    return fetchAPI(`/collections/${id}`);
  },

  // Create new collection
  create: async (
    data: Partial<Collection>
  ): Promise<{ success: boolean; data: Collection; timestamp: string }> => {
    return fetchAPI(`/collections`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  // Update collection
  update: async (
    id: string,
    data: Partial<Collection>
  ): Promise<{ success: boolean; data: Collection; timestamp: string }> => {
    return fetchAPI(`/collections/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  // Delete collection
  delete: async (
    id: string
  ): Promise<{ success: boolean; message: string; timestamp: string }> => {
    return fetchAPI(`/collections/${id}`, {
      method: "DELETE",
    });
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
