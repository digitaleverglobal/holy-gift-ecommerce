import { EmployeeRequestValidation } from "../validation/employee-request.validation";

export interface EmployeeRequest {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: Date;
  nationalId?: string;
  address: string;
  positionApplied: string;
  department: string;
  expectedJoiningDate?: Date;
  username?: string;
  image?: string;
  cvUrl: string;
  status: "pending" | "approved" | "rejected";
  assignedRole?: string;
  basicSalary?: number;
  approvedBy?: string;
  approvedAt?: Date;
  rejectionReason?: string;
  createdAdminId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface EmployeeRequestsResponse {
  success: boolean;
  data: {
    requests: EmployeeRequest[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  };
  timestamp: string;
}

export interface CreateRequestData {
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  nationalId?: string;
  address: string;
  positionApplied: string;
  department: string;
  expectedJoiningDate?: string;
  username?: string;
  password: string;
  confirmPassword: string;
  image?: string;
  cvUrl?: string;
}

export interface ApproveRequestData {
  assignedRole?: string;
  basicSalary?: number;
  employee_id?: string;
  status: "approved" | "rejected";
  rejectionReason?: string;
}

export const employeeRequestService = {
  // Public: Create new employee request
  async createRequest(
    data: CreateRequestData
  ): Promise<{ success: boolean; data?: any; message?: string }> {
    try {
      const res = await fetch("/api/employee-registration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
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
        data?: any;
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

  // Admin: Get all employee requests
  async getAll(params?: {
    page?: number;
    limit?: number;
    sort?: string;
    order?: "asc" | "desc";
    search?: string;
    status?: string;
  }): Promise<EmployeeRequestsResponse> {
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

      const res = await fetch(
        `/api/admin/employee-requests?${query.toString()}`,
        {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        }
      );

      const json = await res.json();

      if (!res.ok) {
        throw {
          success: false,
          status: res.status,
          message: json?.error?.message || json?.message || "Request failed",
        };
      }

      return json as EmployeeRequestsResponse;
    } catch (error: any) {
      if (error && error.status) throw error;
      throw {
        success: false,
        status: 500,
        message: error?.message || "Unknown error",
      };
    }
  },

  // Admin: Get single employee request
  async getById(
    id: string
  ): Promise<{ success: boolean; data?: EmployeeRequest; message?: string }> {
    try {
      const res = await fetch(`/api/admin/employee-requests/${id}`, {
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

      return json as {
        success: boolean;
        data?: EmployeeRequest;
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

  // Admin: Approve or reject request
  async approveRequest(
    id: string,
    data: ApproveRequestData
  ): Promise<{ success: boolean; data?: any; message?: string }> {
    try {
      const res = await fetch(`/api/admin/employee-requests/${id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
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
        data?: any;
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
};
