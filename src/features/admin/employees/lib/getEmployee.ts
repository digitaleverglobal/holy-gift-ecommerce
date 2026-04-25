import { cookies } from "next/headers";

interface AdminQueryParams {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  role?: string;
  status?: string;
}

export default async function getAdmins(params?: AdminQueryParams) {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const queryString = params
    ? "?" +
      Object.entries(params)
        .filter(([_, v]) => v !== undefined && v !== null && v !== "")
        .map(
          ([k, v]) =>
            `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`,
        )
        .join("&")
    : "";

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/admins${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
      cache: "no-store",
    },
  );


  if (!response.ok) {
    throw new Error("Failed to fetch admin data");
  }

  return response.json();
}

export async function getSingleAdmin(id: string) {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/admins/${id}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    },
  );
  if (!response.ok) {
    throw new Error("Failed to fetch admin data");
  }

  return response.json();
}
