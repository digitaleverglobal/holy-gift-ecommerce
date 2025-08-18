import api from "@/lib/api";
import { Admin, PartialAdmin } from "../types/employee";
import Cookies from "js-cookie";

export interface AdminsResponse {
  success: boolean;
  data: {
    users: PartialAdmin[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      search: string | null;
      status: string | null;
    };
  };
  timestamp: string;
}
export const getAllAdmins = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  status?: string;
}): Promise<AdminsResponse> => {
  const token = Cookies.get("token");
  console.log("token", token);
  const res = await api.get("/admins", { params });
  return res.data;
};

export const createAdmin = async (
  data: any
): Promise<{ success: boolean; data: any }> => {
  const response = await api.post("/admins", data);
  return response.data;
};
