// Use native fetch for same-origin admin API calls (include credentials)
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
      const query = new URLSearchParams();
      if (params) {
        if (params.page) query.append("page", params.page.toString());
        if (params.limit) query.append("limit", params.limit.toString());
        if (params.sort) query.append("sort", params.sort);
        if (params.order) query.append("order", params.order);
        if (params.search) query.append("search", params.search);
        if (params.status) query.append("status", params.status);
      }

      const res = await fetch(`/api/admin/admins?${query.toString()}`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });

      const json = await res.json();
      if (!res.ok) {
        throw {
          success: false,
          status: res.status,
          message: json?.error?.message || json?.message || "Request failed",
        };
      }

      return json as AdminsResponse;
    } catch (error: any) {
      if (error && error.status) throw error;
      throw {
        success: false,
        status: 500,
        message: error?.message || "Unknown error",
      };
    }
  },

  async create(
    payload: PartialAdmin
  ): Promise<{ success: boolean; data?: PartialAdmin; message?: string }> {
    try {
      const res = await fetch(`/api/admin/admins`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        throw {
          success: false,
          status: res.status,
          message: json?.error?.message || json?.message || "Request failed",
        };
      }
      return json as {
        success: boolean;
        data?: PartialAdmin;
        message?: string;
      };
    } catch (error: any) {
      if (error && error.status) throw error;
      throw {
        success: false,
        status: 500,
        message: error?.message || "Unknown error",
      };
    }
  },

  async update(
    adminId: string,
    payload: PartialAdmin
  ): Promise<{ success: boolean; data?: PartialAdmin; message?: string }> {
    try {
      const res = await fetch(`/api/admin/admins/${adminId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        throw {
          success: false,
          status: res.status,
          message: json?.error?.message || json?.message || "Request failed",
        };
      }
      return json as {
        success: boolean;
        data?: PartialAdmin;
        message?: string;
      };
    } catch (error: any) {
      if (error && error.status) throw error;
      throw {
        success: false,
        status: 500,
        message: error?.message || "Unknown error",
      };
    }
  },

  async delete(
    adminId: string
  ): Promise<{ success: boolean; message?: string }> {
    try {
      const res = await fetch(`/api/admin/admins/${adminId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const json = await res.json();
      if (!res.ok) {
        throw {
          success: false,
          status: res.status,
          message:
            json?.error?.message || json?.message || "Failed to delete admin",
        };
      }
      return json as { success: boolean; message?: string };
    } catch (error: any) {
      if (error && error.status) throw error;
      throw {
        success: false,
        status: 500,
        message: error?.message || "Unknown error",
      };
    }
  },
};
