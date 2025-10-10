import axios from "axios";
import {
  BlockedEntryFilters,
  BlockedEntryResponse,
} from "../types/blockedEntryTypes";
import { env } from "@/config";
import { cookies } from "next/headers";

/**
 * Get all blocked entries with optional filtering
 */
export async function getAllBlockedEntries(
  filters: BlockedEntryFilters = {}
): Promise<BlockedEntryResponse> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const searchParams = new URLSearchParams();

  // Add filters to search params
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.append(key, String(value));
    }
  });

  const queryString = searchParams.toString();
  const url = `${env.NEXT_PUBLIC_API_URL}/ip-mobile-blocked${
    queryString ? `?${queryString}` : ""
  }`;

  const response = await axios.get(url, {
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
  });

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
}

/**
 * Get a single blocked entry by ID
 */
export async function getBlockedEntryById(
  id: string
): Promise<BlockedEntryResponse> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const response = await axios.get(
    `${env.NEXT_PUBLIC_API_URL}/ip-mobile-blocked/${id}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
    }
  );
  return response.data;
}
