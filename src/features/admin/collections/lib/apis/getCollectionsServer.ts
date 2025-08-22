import { cookies } from "next/headers";
import {
  CollectionResponse,
  CollectionStatsResponse,
  CollectionByIdResponse,
} from "../../types/collection.types";

export default async function getCollections(params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  status?: string;
  search?: string;
}): Promise<CollectionResponse> {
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
    `${process.env.NEXT_PUBLIC_API_URL}/collections${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch collections data");
  }

  return response.json();
}

export const getCollectionStats =
  async (): Promise<CollectionStatsResponse> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/collections?summary=true`,
      {
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        method: "GET",
      }
    );

    if (!response.ok) {
      throw new Error("Failed to fetch collection stats");
    }

    return response.json();
  };

export const getCollectionById = async (
  id: string
): Promise<CollectionByIdResponse> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/collections/${id}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch collection data");
  }

  return response.json();
};
