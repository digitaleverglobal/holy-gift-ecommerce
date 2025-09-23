import { cookies } from "next/headers";

export const getProfileServer = async () => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/profile`, {
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    method: "GET",
  });
  if (!response.ok) {
    throw new Error("Failed to fetch user profile");
  }
  return response.json();
};
