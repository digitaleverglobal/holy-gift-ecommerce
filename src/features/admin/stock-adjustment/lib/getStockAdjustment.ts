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
  console.log(response);
  if (!response.ok) {
    throw new Error("Failed to fetch stock data");
  }

  return response.json();
}
