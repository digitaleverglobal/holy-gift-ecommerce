import { cookies } from "next/headers";

export default async function getRoles() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/roles`, {
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    method: "GET",
  });
  if (!response.ok) {
    throw new Error("Failed to fetch roles data");
  }

  return response.json();
}

export async function getRoleById(id: string) {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/roles/${id}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch role data");
  }

  return response.json();
}
