"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

const API_BASE = "http://localhost:3000/api/admin";

export async function getAllPermissions() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value; // replace "token" with your cookie name

  if (!token) {
    throw new Error("No auth token found in cookies");
  }

  const res = await fetch(API_BASE + "/permissions", {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  const data = await res.json();

  console.log("data", data);
  return data.data.permissions;
}
