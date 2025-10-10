import { env } from "@/config";
import axios from "axios";
import {
  BlockedEntryResponse,
  BlockedEntryFilters,
  CreateBlockedEntryFormData,
} from "../types/blockedEntryTypes";

/**
 * Create a new blocked entry
 */
export async function createBlockedEntry(
  data: CreateBlockedEntryFormData
): Promise<BlockedEntryResponse> {
  const response = await axios.post(
    `${env.NEXT_PUBLIC_API_URL}/ip-mobile-blocked`,
    data
  );
  return response.data;
}

/**
 * Delete a blocked entry
 */
export async function deleteBlockedEntry(
  id: string
): Promise<BlockedEntryResponse> {
  const response = await axios.delete(
    `${env.NEXT_PUBLIC_API_URL}/ip-mobile-blocked/${id}`
  );
  return response.data;
}

// Client-side API functions (for use in components)
export const blockedEntryApi = {
  /**
   * Get all blocked entries (client-side)
   */
  getAll: async (
    filters: BlockedEntryFilters = {}
  ): Promise<BlockedEntryResponse> => {
    const searchParams = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        searchParams.append(key, String(value));
      }
    });

    const queryString = searchParams.toString();
    const url = `/api/admin/ip-mobile-blocked${
      queryString ? `?${queryString}` : ""
    }`;

    const response = await axios.get(url);

    // Handle the new response structure
    if (response.data.success && response.data.data) {
      return {
        success: true,
        data: response.data.data.entries,
        pagination: response.data.data.pagination,
        message: response.data.message,
      };
    }

    return response.data;
  },

  /**
   * Get single blocked entry (client-side)
   */
  getById: async (id: string): Promise<BlockedEntryResponse> => {
    const response = await axios.get(`/api/admin/ip-mobile-blocked/${id}`);
    return response.data;
  },

  /**
   * Create blocked entry (client-side)
   */
  create: async (
    data: CreateBlockedEntryFormData
  ): Promise<BlockedEntryResponse> => {
    const response = await axios.post("/api/admin/ip-mobile-blocked", data);
    return response.data;
  },

  /**
   * Delete blocked entry (client-side)
   */
  delete: async (id: string): Promise<BlockedEntryResponse> => {
    const response = await axios.delete(`/api/admin/ip-mobile-blocked/${id}`);
    return response.data;
  },
};
