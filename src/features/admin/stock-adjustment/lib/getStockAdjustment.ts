import { cookies } from "next/headers";

export default async function getStock(params?: {
  page?: number;
  limit?: number;
  start_date?: string;
  end_date?: string;
  type?: string;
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
    `${process.env.NEXT_PUBLIC_API_URL}/stock-adjustment${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );
  if (!response.ok) {
    throw new Error("Failed to fetch stock data");
  }

  return response.json();
}

export async function fetchStockAdjustment(id: string) {
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/stock-adjustment/${id}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          // Add authentication headers if required
        },
      }
    );

    if (!response.ok) {
      throw new Error("Failed to fetch stock adjustment");
    }

    const result = await response.json();
    return result.data; // Return the 'data' object from the response
  } catch (error) {
    console.error("Error fetching stock adjustment:", error);
    return null;
  }
}
