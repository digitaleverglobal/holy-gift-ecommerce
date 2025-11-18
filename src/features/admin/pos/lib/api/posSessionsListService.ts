import api from "@/lib/api";
import { POSSession } from "./posSessionService";

export interface POSSessionsListResponse {
  success: boolean;
  data: {
    sessions: POSSession[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export interface UpdatePOSSessionData {
  opening_cash?: number;
  closing_cash?: number;
  notes?: string;
}

// Get all POS sessions with pagination
export const getAllPOSSessions = async (
  page: number = 1,
  limit: number = 10,
  status?: "open" | "closed" | "all"
): Promise<POSSessionsListResponse> => {
  try {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });

    if (status && status !== "all") {
      params.append("status", status);
    }

    const { data } = await api.get<POSSessionsListResponse>(
      `/pos-sessions/list?${params.toString()}`
    );
    return data;
  } catch (error: any) {
    throw {
      success: false,
      message:
        error.response?.data?.error?.message || "Failed to fetch POS sessions",
    };
  }
};

// Get single POS session by ID
export const getPOSSessionById = async (
  sessionId: string
): Promise<{ success: boolean; data: POSSession }> => {
  try {
    const { data } = await api.get(`/pos-sessions/${sessionId}/details`);
    return data;
  } catch (error: any) {
    throw {
      success: false,
      message:
        error.response?.data?.error?.message || "Failed to fetch POS session",
    };
  }
};

// Update POS session
export const updatePOSSession = async (
  sessionId: string,
  updateData: UpdatePOSSessionData
): Promise<{ success: boolean; data: POSSession }> => {
  try {
    const { data } = await api.put(
      `/pos-sessions/${sessionId}/update`,
      updateData
    );
    return data;
  } catch (error: any) {
    throw {
      success: false,
      message:
        error.response?.data?.error?.message || "Failed to update POS session",
    };
  }
};

// Get POS session report
export const getPOSSessionReport = async (sessionId: string) => {
  try {
    const { data } = await api.get(`/pos-sessions/${sessionId}/report`);
    return data;
  } catch (error: any) {
    throw {
      success: false,
      message:
        error.response?.data?.error?.message ||
        "Failed to fetch session report",
    };
  }
};

// Get POS session orders with customer details
export const getPOSSessionOrders = async (
  sessionId: string,
  page: number = 1,
  limit: number = 10
) => {
  try {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });

    const { data } = await api.get(
      `/pos-sessions/${sessionId}/orders?${params.toString()}`
    );
    return data;
  } catch (error: any) {
    throw {
      success: false,
      message:
        error.response?.data?.error?.message ||
        "Failed to fetch session orders",
    };
  }
};
