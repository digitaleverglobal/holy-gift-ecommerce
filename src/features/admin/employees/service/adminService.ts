import api from "@/lib/api";
import { AdminsResponse, PartialAdmin } from "../types/employee";

export const adminService = {
  async getAll(params?: {
    page?: number;
    limit?: number;
    sort?: string;
    order?: "asc" | "desc";
    search?: string;
    status?: string;
  }): Promise<AdminsResponse> {
    try {
      const { data } = await api.get<AdminsResponse>("/admins", { params });
      return data;
    } catch (error: any) {
      if (error.response) {
        throw {
          success: false,
          status: error.response.status,
          message: error.response.data?.error?.message || "Request failed",
        };
      }
      throw {
        success: false,
        status: 500,
        message: error.message || "Unknown error",
      };
    }
  },

  async create(
    payload: PartialAdmin
  ): Promise<{ success: boolean; data?: PartialAdmin; message?: string }> {
    try {
      const { data } = await api.post("/admins", payload);
      return data;
    } catch (error: any) {
      if (error.response) {
        throw {
          success: false,
          status: error.response.status,
          message: error.response.data?.error?.message || "Request failed",
        };
      }

      throw {
        success: false,
        status: 500,
        message: error.message || "Unknown error",
      };
    }
  },

  async update(
    adminId: string,
    payload: PartialAdmin
  ): Promise<{ success: boolean; data?: PartialAdmin; message?: string }> {
    try {
      const { data } = await api.put(`/admins/${adminId}`, payload);
      console.log("Data: ", data);
      return data;
    } catch (error: any) {
      if (error.response) {
        throw {
          success: false,
          status: error.response.status,
          message: error.response.data?.error?.message || "Request failed",
        };
      }
      throw {
        success: false,
        status: 500,
        message: error.message || "Unknown error",
      };
    }
  },

  async delete(
    adminId: string
  ): Promise<{ success: boolean; message?: string }> {
    try {
      const { data } = await api.delete(`/admins/${adminId}`);
      return data;
    } catch (error: any) {
      if (error.response) {
        throw {
          success: false,
          status: error.response.status,
          message:
            error.response.data?.error?.message || "Failed to delete admin",
        };
      }
      throw {
        success: false,
        status: 500,
        message: error.message || "Unknown error",
      };
    }
  },
};
