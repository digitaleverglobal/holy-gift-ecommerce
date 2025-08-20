import { cookies } from "next/headers";
import {
  SupportCategoriesResponse,
  SupportCategorySummaryResponse,
} from "./support-categories";
import { SupportTicketsSummaryResponse } from "./support-tickets";

export default async function getSupports(params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  status?: string;
  priority?: string;
  category?: string;
  assigned_to?: string;
  search?: string;
}) {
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

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/supports${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );
  if (!response.ok) {
    throw new Error("Failed to fetch support data");
  }

  return response.json();
}
// Get support tickets summary
export const getSupportTicketsSummaryV2 =
  async (): Promise<SupportTicketsSummaryResponse> => {
    // const response = await api.get("/supports?summary=true");
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/supports?summary=true`,
      {
        headers: {
          "Content-Type": "application/json",
          cookie: cookieHeader,
        },
        method: "GET",
      }
    );
    return response.json();
  };

// Get all support categories
export const getSupportCategoriesV2 = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  status?: "active" | "inactive" | "all";
  search?: string;
}): Promise<SupportCategoriesResponse> => {
  // const response = await api.get("/support-ticket-categories", { params });
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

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
        cookie: cookieHeader,
      },
      method: "GET",
    }
  );
  return response.json();
};

// Get support categories summary
export const getSupportCategoriesSummaryV2 =
  async (): Promise<SupportCategorySummaryResponse> => {
    // const response = await api.get("/support-ticket-categories?summary=true");
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/support-ticket-categories?summary=true`,
      {
        headers: {
          "Content-Type": "application/json",
          cookie: cookieHeader,
        },
        method: "GET",
      }
    );
    return response.json();
  };
