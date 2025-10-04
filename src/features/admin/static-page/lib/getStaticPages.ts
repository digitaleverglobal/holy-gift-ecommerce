import { cookies } from "next/headers";

export default async function getStaticPages(searchParams?: {
  page?: string;
  limit?: string;
  sort?: string;
  order?: string;
  search?: string;
  status?: string;
}) {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const url = new URL(`${process.env.NEXT_PUBLIC_API_URL}/static-pages`);

  if (searchParams) {
    Object.entries(searchParams).forEach(([key, value]) => {
      if (value && typeof value === "string") {
        url.searchParams.append(key, value);
      }
    });
  }

  const response = await fetch(url.toString(), {
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    method: "GET",
    // cache: "no-store", // Ensure fresh data
  });

  if (!response.ok) {
    throw new Error("Failed to fetch static pages data");
  }

  return response.json();
}

export async function getStaticPageById(id: string) {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/static-pages/${id}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
      cache: "no-store", // Ensure fresh data
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch static page data");
  }

  return response.json();
}
