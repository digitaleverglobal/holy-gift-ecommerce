import { cookies } from "next/headers";

export default async function getPermissions() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/permissions`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );
  if (!response.ok) {
    throw new Error("Failed to fetch permissions data");
  }

  return response.json();
}
