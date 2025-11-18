import api from "@/lib/api";

export interface POSSession {
  _id: string;
  opened_by: {
    _id: string;
    name: string;
    email: string;
  };
  closed_by?: {
    _id: string;
    name: string;
    email: string;
  };
  opening_cash: number;
  closing_cash?: number;
  expected_closing_cash?: number;
  start_time: string;
  end_time?: string;
  status: "open" | "closed";
  notes?: string;
  total_sales?: number;
  total_orders?: number;
  total_returns?: number;
  cash_payments?: number;
  card_payments?: number;
  order_count?: number; // Added for session list view
}

export interface POSSessionResponse {
  success: boolean;
  data: {
    activeSession: POSSession | null;
    hasActiveSession: boolean;
  };
}

export interface CreatePOSSessionData {
  opening_cash: number;
  notes?: string;
}

export interface ClosePOSSessionData {
  closing_cash: number;
  notes?: string;
}

// Get current active POS session
export const getCurrentPOSSession = async (): Promise<POSSessionResponse> => {
  try {
    const { data } = await api.get<POSSessionResponse>("/pos-sessions");
    return data;
  } catch (error: any) {
    throw {
      success: false,
      message:
        error.response?.data?.error?.message || "Failed to get POS session",
    };
  }
};

// Start new POS session
export const startPOSSession = async (
  sessionData: CreatePOSSessionData
): Promise<{ success: boolean; data: POSSession }> => {
  try {
    const { data } = await api.post("/pos-sessions", sessionData);
    return data;
  } catch (error: any) {
    throw {
      success: false,
      message:
        error.response?.data?.error?.message || "Failed to start POS session",
    };
  }
};

// Close POS session
export const closePOSSession = async (
  sessionId: string,
  sessionData: ClosePOSSessionData
): Promise<{ success: boolean; data: POSSession }> => {
  try {
    const { data } = await api.put(`/pos-sessions/${sessionId}`, sessionData);
    return data;
  } catch (error: any) {
    throw {
      success: false,
      message:
        error.response?.data?.error?.message || "Failed to close POS session",
    };
  }
};
