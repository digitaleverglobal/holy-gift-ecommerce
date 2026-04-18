import { POSSession } from "./posSessionService";

// =========================
// Universal fetch wrapper
// =========================
async function fetchAPI<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api/admin/${url}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  let data;

  try {
    data = await res.json();
  } catch {
    throw {
      success: false,
      message: "Invalid JSON response from server",
    };
  }

  if (!res.ok) {
    throw {
      success: false,
      message:
        data?.error?.message ||
        data?.message ||
        "Request failed. Please try again.",
    };
  }

  return data as T;
}

// =========================
// Interfaces (unchanged)
// =========================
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

// =========================
// FETCH API Functions
// =========================

// Get all POS sessions
export const getAllPOSSessions = async (
  page: number = 1,
  limit: number = 10,
  status?: "open" | "closed" | "all"
): Promise<POSSessionsListResponse> => {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (status && status !== "all") {
    params.append("status", status);
  }

  return fetchAPI(`/pos-sessions/list?${params.toString()}`);
};

// Get POS session by ID
export const getPOSSessionById = async (
  sessionId: string
): Promise<{ success: boolean; data: POSSession }> => {
  return fetchAPI(`/pos-sessions/${sessionId}/details`);
};

// Update POS session
export const updatePOSSession = async (
  sessionId: string,
  updateData: UpdatePOSSessionData
): Promise<{ success: boolean; data: POSSession }> => {
  return fetchAPI(`/pos-sessions/${sessionId}/update`, {
    method: "PUT",
    body: JSON.stringify(updateData),
  });
};

// Get POS session report
export const getPOSSessionReport = async (sessionId: string) => {
  return fetchAPI(`/pos-sessions/${sessionId}/report`);
};

// Get POS session orders
export const getPOSSessionOrders = async (
  sessionId: string,
  page: number = 1,
  limit: number = 10
) => {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  return fetchAPI(`/pos-sessions/${sessionId}/orders?${params.toString()}`);
};
