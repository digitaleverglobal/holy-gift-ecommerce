import { cookies } from "next/headers";

export default async function getAdmins() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admins`, {
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    method: "GET",
  });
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
    }
  );
  if (!response.ok) {
    throw new Error("Failed to fetch admin data");
  }

  return response.json();
}
