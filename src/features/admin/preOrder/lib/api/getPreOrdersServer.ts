"use server";
import { cookies } from "next/headers";

export interface PreOrderQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  created_from?: string;
  created_to?: string;
  confirmed_from?: string;
  confirmed_to?: string;
  followup_from?: string;
  followup_to?: string;
  followup_status?: string;
  is_star_lead?: string;
  assigned_to?: string;
  order_source?: string;
  order_tag?: string;
  min_order_count?: string;
}

export interface PreOrderResponse {
  status: boolean;
  message: string;
  data: {
    preOrders: any[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  };
}

export interface PreOrderDetailsResponse {
  success: boolean;
  message: string;
  data?: {
    preOrder: any;
    items: any[];
  };
}

export const getPreOrdersServer = async (
  params?: PreOrderQueryParams
): Promise<PreOrderResponse> => {
  const queryString = params
    ? "?" +
      Object.entries(params)
        .filter(([_, v]) => v !== undefined && v !== null && v !== "")
        .map(
          ([k, v]) =>
            `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`
        )
        .join("&")
    : "";

  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/pre-orders${queryString}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      //   cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch pre-orders: ${response.statusText}`);
  }

  return response.json();
};

export const getPreOrderDetailsServer = async (
  preOrderId: string
): Promise<PreOrderDetailsResponse> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/pre-orders/${preOrderId}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      //   cache: "no-store",
    }
  );

  if (!response.ok) {
    return {
      success: false,
      message: `Failed to fetch pre-order details: ${response.statusText}`,
    };
  }

  return response.json();
};

export const getAdminsServer = async () => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admins`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch admins: ${response.statusText}`);
  }

  return response.json();
};
