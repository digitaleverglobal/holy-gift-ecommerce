"use server";
import { cookies } from "next/headers";

export const getSMSConfig = async () => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/sms-config`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
    }
  );

  console.log(response);

  if (!response.ok) {
    throw new Error("Failed to fetch SMS config");
  }

  return response.json();
};
