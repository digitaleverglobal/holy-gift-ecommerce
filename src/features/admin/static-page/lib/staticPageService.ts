import api from "@/lib/api";
import {
  IStaticPage,
  ICreateStaticPage,
  IUpdateStaticPage,
  StaticPagesResponse,
  StaticPageResponse,
  DeleteStaticPageResponse,
} from "../types/static-page.types";

export const staticPageService = {
  async getAll(params?: {
    page?: number;
    limit?: number;
    sort?: string;
    order?: "asc" | "desc";
    search?: string;
    status?: "active" | "inactive" | "all";
  }): Promise<StaticPagesResponse> {
    try {
      const { data } = await api.get<StaticPagesResponse>("/static-pages", {
        params,
      });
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

  async getById(id: string): Promise<StaticPageResponse> {
    try {
      const { data } = await api.get<StaticPageResponse>(`/static-pages/${id}`);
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

  async create(payload: ICreateStaticPage): Promise<StaticPageResponse> {
    try {
      const { data } = await api.post<StaticPageResponse>(
        "/static-pages",
        payload
      );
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
    id: string,
    payload: IUpdateStaticPage
  ): Promise<StaticPageResponse> {
    try {
      const { data } = await api.put<StaticPageResponse>(
        `/static-pages/${id}`,
        payload
      );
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

  async delete(id: string): Promise<DeleteStaticPageResponse> {
    try {
      const { data } = await api.delete<DeleteStaticPageResponse>(
        `/static-pages/${id}`
      );
      return data;
    } catch (error: any) {
      if (error.response) {
        throw {
          success: false,
          status: error.response.status,
          message:
            error.response.data?.error?.message ||
            "Failed to delete static page",
        };
      }
      throw {
        success: false,
        status: 500,
        message: error.message || "Unknown error",
      };
    }
  },

  async toggleStatus(
    id: string,
    is_active: boolean
  ): Promise<StaticPageResponse> {
    try {
      const { data } = await api.put<StaticPageResponse>(
        `/static-pages/${id}`,
        { is_active }
      );
      return data;
    } catch (error: any) {
      if (error.response) {
        throw {
          success: false,
          status: error.response.status,
          message:
            error.response.data?.error?.message || "Failed to update status",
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
