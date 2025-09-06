import { cookies } from "next/headers";

export const getEmployeeActivityLogs = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  admin_id?: string;
  start_date?: string;
  end_date?: string;
}): Promise<any> => {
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
    `${process.env.NEXT_PUBLIC_API_URL}/employee-activity-logs${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
      cache: "no-store", // disable caching for live data
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch employee activity logs");
  }

  return response.json();
};
