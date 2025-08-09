// import { revalidatePath } from "next/cache";
// import { cookies } from "next/headers";
import { Admin, PartialAdmin } from "../types/employee";
// import Cookies from "js-cookie";
// const token = Cookies.get("token");

const API_BASE = "http://localhost:3000/api/admin";

export async function getAllAdmins() {
  // const cookieStore = await cookies();
  // const token = cookieStore.get("token")?.value;
  // replace "token" with your cookie name

  // if (!token) {
  //   throw new Error("No auth token found in cookies");
  // }

  const res = await fetch(API_BASE + "/admins", {
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  const data = await res.json();

  console.log("data", data);
  return data.data.users;
}

export async function createAdmin(formData: PartialAdmin) {
  // const cookieStore = await cookies();
  // const token = cookieStore.get("token")?.value;
  console.log("data", formData);

  const res = await fetch(API_BASE + "/admins", {
    method: "POST",
    credentials: "include",
    body: JSON.stringify(formData),
  });

  console.log("create admin response", res);
  // revalidatePath("/admins");
}
