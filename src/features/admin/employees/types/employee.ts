export interface Admin {
  _id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: string;
  orderDistribution: number;
  followupDistribution: number;
  lastSeen: string;
  isActive: boolean;
  avatar: string;
  employee_id?: string;
  createdAt: string;
  updatedAt: string;
}

export type PartialAdmin = Partial<Admin>;

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminFilters {
  search: string | null;
  status: string | null;
}

export interface AdminsResponse {
  success: boolean;
  data: {
    users: PartialAdmin[];
    pagination: Pagination;
    filters: AdminFilters;
  };
  timestamp: string;
}
