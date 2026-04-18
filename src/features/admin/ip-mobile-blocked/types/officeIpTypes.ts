export interface OfficeIpTableData {
  _id: string;
  ip_address: string;
  description?: string;
  is_active: boolean;
  createdBy: {
    _id: string;
    name: string;
    email: string;
  };
  updatedBy?: {
    _id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface CreateOfficeIpForm {
  ip_address: string;
  description?: string;
  is_active: boolean;
}

export interface UpdateOfficeIpForm {
  ip_address?: string;
  description?: string;
  is_active?: boolean;
}

export interface OfficeIpFilters {
  page?: number;
  limit?: number;
  search?: string;
  is_active?: boolean;
  sortBy?: "createdAt" | "ip_address" | "is_active";
  sortOrder?: "asc" | "desc";
}

export interface OfficeIpApiResponse {
  success: boolean;
  data?: {
    data: OfficeIpTableData[];
    pagination: {
      currentPage: number;
      totalPages: number;
      totalDocuments: number;
      limit: number;
      hasNextPage: boolean;
      hasPrevPage: boolean;
    };
  } | null;
  message?: string;
}

export const OFFICE_IP_STATUS_OPTIONS = [
  { label: "Active", value: "true" },
  { label: "Inactive", value: "false" },
] as const;
