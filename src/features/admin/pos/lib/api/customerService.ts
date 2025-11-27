import { ICustomerDoc } from "@/features/admin/customer/types/customerType";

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
// Interfaces
// =========================

export interface CustomerSearchResponse {
  success: boolean;
  data: {
    customers: ICustomerDoc | null;
    found: boolean;
  };
}

export interface CreateCustomerData {
  name: string;
  phone: string;
  alternative_phone?: string;
  email?: string;
  address: string;
  district: string;
  notes?: string;
}

export interface CreateCustomerResponse {
  success: boolean;
  data: {
    customer: ICustomerDoc;
    isNew: boolean;
    message: string;
  };
}

// =========================
// API Functions (Fetch)
// =========================

// Search customer by phone number
export const searchCustomerByPhone = async (
  phone: string
): Promise<CustomerSearchResponse> => {
  return fetchAPI(`/customers?phone=${phone}`);
};

// Create new customer
export const createCustomer = async (
  customerData: CreateCustomerData
): Promise<CreateCustomerResponse> => {
  return fetchAPI(`/customers`, {
    method: "POST",
    body: JSON.stringify(customerData),
  });
};

// Get current POS session report
export const getCurrentSessionReport = async (sessionId: string) => {
  return fetchAPI(`/pos-sessions/${sessionId}/report`);
};
