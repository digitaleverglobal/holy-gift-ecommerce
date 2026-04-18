// ------------------------
// Generic Fetch Helper
// ------------------------
import type { ApplicableType } from "../../types/coupon.types";

const BASE_URL = "/api/admin"; // keep empty to use same-domain API routes

async function fetchAPI<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE_URL}${url}`, {
    headers: {
      "Content-Type": "application/json",
    },
    ...options,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `API Error (${response.status}): ${errorText || response.statusText}`
    );
  }

  return response.json();
}

// ------------------------
// Interfaces
// ------------------------
export interface CouponProduct {
  _id: string;
  title: string;
}

export interface CouponCategory {
  _id: string;
  title: string;
}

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
  applicable_type: ApplicableType;
  applicable_products: CouponProduct[] | string[];
  applicable_categories: CouponCategory[] | string[];
  excluded_categories?: CouponCategory[] | string[];
  excluded_brands?: CouponBrand[] | string[];
  minimum_purchase?: number;
}

export interface CouponBrand {
  _id: string;
  title: string;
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
  applicable_type?: ApplicableType;
  applicable_products?: string[];
  applicable_categories?: string[];
  excluded_categories?: string[];
  excluded_brands?: string[];
  minimum_purchase?: number;
}

export interface UpdateCouponData {
  coupon_code?: string;
  description?: string;
  maximum_use?: number;
  discount_type?: "percentage" | "amount";
  coupon_amount?: number;
  expiry_date?: string;
  applicable_type?: ApplicableType;
  applicable_products?: string[];
  applicable_categories?: string[];
  excluded_categories?: string[];
  excluded_brands?: string[];
  minimum_purchase?: number;
}

// ------------------------
// Coupon APIs (Fetch)
// ------------------------
export const getCoupons = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  status?: string;
}): Promise<CouponsResponse> => {
  const query = new URLSearchParams();

  if (params?.page) query.append("page", params.page.toString());
  if (params?.limit) query.append("limit", params.limit.toString());
  if (params?.sort) query.append("sort", params.sort);
  if (params?.order) query.append("order", params.order);
  if (params?.search) query.append("search", params.search);
  if (params?.status) query.append("status", params.status);

  return fetchAPI(`/coupons?${query.toString()}`);
};

export const getCouponsSummary = async (): Promise<CouponsResponse> => {
  return fetchAPI(`/coupons?summary=true`);
};

export const getCoupon = async (
  id: string
): Promise<{ success: boolean; data: Coupon }> => {
  return fetchAPI(`/coupons/${id}`);
};

export const createCoupon = async (
  data: CreateCouponData
): Promise<{ success: boolean; data: Coupon }> => {
  return fetchAPI(`/coupons`, {
    method: "POST",
    body: JSON.stringify(data),
  });
};

export const updateCoupon = async (
  id: string,
  data: UpdateCouponData
): Promise<{ success: boolean; data: Coupon }> => {
  return fetchAPI(`/coupons/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
};

export const deleteCoupon = async (
  id: string
): Promise<{ success: boolean }> => {
  return fetchAPI(`/coupons/${id}`, {
    method: "DELETE",
  });
};
