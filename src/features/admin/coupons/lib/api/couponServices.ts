import api from "@/lib/api";

export interface Coupon {
  _id: string;
  coupon_code: string;
  description: string;
  maximum_use: number;
  discount_type: "percentage" | "amount";
  coupon_amount: number;
  expiry_date: string;
  used_count: number;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
}

export interface CouponsResponse {
  success: boolean;
  data: {
    coupons: Coupon[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters?: {
      search: string | null;
      status: string | null;
    };
  };
  timestamp: string;
}

export interface CouponSummaryResponse {
  success: boolean;
  data: {
    total_coupons: number;
    active_coupons: number;
    expired_coupons: number;
    exhausted_coupons: number;
  };
  timestamp: string;
}

export interface CreateCouponData {
  coupon_code: string;
  description: string;
  maximum_use: number;
  discount_type: "percentage" | "amount";
  coupon_amount: number;
  expiry_date: string;
}

export interface UpdateCouponData {
  coupon_code?: string;
  description?: string;
  maximum_use?: number;
  discount_type?: "percentage" | "amount";
  coupon_amount?: number;
  expiry_date?: string;
}

// Coupon APIs
export const getCoupons = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  status?: string;
}): Promise<CouponsResponse> => {
  const response = await api.get("/coupons", { params });
  return response.data;
};

export const getCouponsSummary = async (): Promise<CouponSummaryResponse> => {
  const response = await api.get("/coupons?summary=true");
  return response.data;
};

export const getCoupon = async (
  id: string
): Promise<{ success: boolean; data: Coupon }> => {
  const response = await api.get(`/coupons/${id}`);
  return response.data;
};

export const createCoupon = async (
  data: CreateCouponData
): Promise<{ success: boolean; data: Coupon }> => {
  const response = await api.post("/coupons", data);
  return response.data;
};

export const updateCoupon = async (
  id: string,
  data: UpdateCouponData
): Promise<{ success: boolean; data: Coupon }> => {
  const response = await api.put(`/coupons/${id}`, data);
  return response.data;
};

export const deleteCoupon = async (
  id: string
): Promise<{ success: boolean }> => {
  const response = await api.delete(`/coupons/${id}`);
  return response.data;
};
