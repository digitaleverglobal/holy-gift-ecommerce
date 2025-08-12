import api from "@/lib/api";
import { Admin, PartialAdmin } from "../types/employee";
import Cookies from "js-cookie";

export const getAllAdmins = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  status?: string;
}): Promise<PartialAdmin> => {
  const token = Cookies.get("token");
  console.log("token", token);
  const res = await api.get("/admins", { params });
  return res.data;
};

// export async function createAdmin(formData: PartialAdmin) {
//   console.log("data", formData);

//   const res = await fetch(api + "/admins", {
//     method: "POST",
//     credentials: "include",
//     body: JSON.stringify(formData),
//   });

//   console.log("create admin response", res);
// }
