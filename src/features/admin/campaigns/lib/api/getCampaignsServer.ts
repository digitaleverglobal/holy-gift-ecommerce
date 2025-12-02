// features/admin/campaigns/lib/api/getCampaignsServer.ts
import { cookies } from "next/headers";
import {
  CampaignByIdResponse,
  CampaignResponse,
  CampaignStatsResponse,
} from "../../types/campaign.types";

export default async function getCampaigns(params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  status?: string;
  search?: string;
}): Promise<CampaignResponse> {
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
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const apiUrl = `${process.env.NEXT_PUBLIC_API_URL}/campaigns${queryString}`;
  console.log("Fetching campaigns from URL:", apiUrl);

  const response = await fetch(apiUrl, {
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    method: "GET",
    // cache: "force-cache",
  });

  if (!response.ok) {
    console.error("Campaign fetch failed:", {
      status: response.status,
      statusText: response.statusText,
      url: apiUrl,
    });

    // Try to get the error message from the response
    try {
      const errorData = await response.text();
      console.error("Error response body:", errorData);
    } catch (e) {
      console.error("Could not read error response body");
    }

    throw new Error(
      `Failed to fetch campaigns data: ${response.status} ${response.statusText}`
    );
  }

  return response.json();
}

// Get campaign statistics
export const getCampaignStats = async (): Promise<CampaignStatsResponse> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/campaigns?summary=true`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
      cache: "force-cache",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch campaign stats");
  }

  return response.json();
};

export const getCampaignById = async (
  id: string
): Promise<CampaignByIdResponse> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/campaigns/${id}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
      cache: "force-cache",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch campaign stats");
  }

  return response.json();
};

export const getCampaignBySlug = async (
  slug: string
): Promise<CampaignByIdResponse> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/campaigns/slug/${slug}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch campaign by slug");
  }

  return response.json();
};
