export interface Supplier {
  _id: string;
  name: string;
  email?: string;
  address: string;
  phone: string;
  previous_due: number;
  created_at: string;
  updated_at: string;
}

export interface SuppliersResponse {
  success: boolean;
  data: {
    suppliers: Supplier[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      search: string | null;
      has_due: string | null;
    };
  };
  timestamp: string;
}
export interface SuppliersPartialResponse {
  suppliers: Supplier[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    search: string | null;
    has_due: string | null;
  };
}

export interface SupplierSummaryResponse {
  success: boolean;
  data: {
    total_suppliers: number;
    suppliers_with_due: number;
    total_due_amount: number;
    recent_suppliers: number;
  };
  timestamp: string;
}

export interface CreateSupplierData {
  name: string;
  email?: string;
  address: string;
  phone: string;
  previous_due: number;
}

export interface UpdateSupplierData {
  name: string;
  email?: string;
  address: string;
  phone: string;
  previous_due: number;
}

export interface GetSuppliersParams {
  page?: number;
  limit?: number;
  search?: string;
  has_due?: boolean;
  sort?: string;
  order?: "asc" | "desc";
}
