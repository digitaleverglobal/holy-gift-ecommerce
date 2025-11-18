"use server";

import { cookies } from "next/headers";
import { POSSessionsListResponse } from "./posSessionsListService";

export default async function getPOSSessions(params?: {
  page?: number;
  limit?: number;
  status?: string;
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
    `${process.env.NEXT_PUBLIC_API_URL}/pos-sessions/list${queryString}`,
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
    throw new Error("Failed to fetch POS sessions");
  }

  return response.json();
}

export const getAllPOSSessionsServer = async (
  page: number = 1,
  limit: number = 10,
  status?: "open" | "closed" | "all"
): Promise<POSSessionsListResponse> => {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });

    if (status && status !== "all") {
      params.append("status", status);
    }

    const response = await fetch(
      `${
        process.env.NEXT_PUBLIC_BASE_URL
      }/api/admin/pos-sessions/list?${params.toString()}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      throw new Error("Failed to fetch POS sessions");
    }

    return response.json();
  } catch (error: any) {
    throw {
      success: false,
      message: error.message || "Failed to get POS sessions",
    };
  }
};
