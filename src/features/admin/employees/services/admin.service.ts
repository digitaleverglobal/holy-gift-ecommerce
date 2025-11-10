import api from "@/lib/api";

export interface AdminResponse {
  success: boolean;
  data?: any;
  message?: string;
}

class AdminService {
  private baseUrl = "/admins";

  async delete(id: string): Promise<AdminResponse> {
    try {
      const response = await api.delete(`${this.baseUrl}/${id}`);
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to delete admin"
      );
    }
  }

  async updateStatus(id: string, isActive: boolean): Promise<AdminResponse> {
    try {
      const response = await api.patch(`${this.baseUrl}/${id}/status`, {
        isActive,
      });
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to update admin status"
      );
    }
  }

  async bulkDelete(ids: string[]): Promise<AdminResponse> {
    try {
      const response = await api.delete(`${this.baseUrl}/bulk`, {
        data: { ids },
      });
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to delete admins"
      );
    }
  }

  async bulkUpdateStatus(
    ids: string[],
    isActive: boolean
  ): Promise<AdminResponse> {
    try {
      const response = await api.patch(`${this.baseUrl}/bulk/status`, {
        ids,
        isActive,
      });
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to update admin status"
      );
    }
  }

  async create(adminData: any): Promise<AdminResponse> {
    try {
      const response = await api.post(this.baseUrl, adminData);
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to create admin"
      );
    }
  }

  async update(id: string, adminData: any): Promise<AdminResponse> {
    try {
      const response = await api.patch(`${this.baseUrl}/${id}`, adminData);
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to update admin"
      );
    }
  }

  async getById(id: string): Promise<AdminResponse> {
    try {
      const response = await api.get(`${this.baseUrl}/${id}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || "Failed to fetch admin");
    }
  }
}

export const adminService = new AdminService();
