"use server";

import { cookies } from "next/headers";

const API_BASE = "https://kafelamart.com/api/admin";

export async function getAllPermissions() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const res = await fetch(API_BASE + "/permissions", {
    headers: {
      Cookie: cookieHeader,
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
