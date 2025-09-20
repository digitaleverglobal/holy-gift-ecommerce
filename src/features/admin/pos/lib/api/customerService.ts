import api from "@/lib/api";
import { ICustomerDoc } from "@/features/admin/customer/types/customerType";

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

// Search customer by phone number
export const searchCustomerByPhone = async (
  phone: string
): Promise<CustomerSearchResponse> => {
  try {
    const { data } = await api.get<CustomerSearchResponse>(
      `/customers?phone=${phone}`
    );
    return data;
  } catch (error: any) {
    throw {
      success: false,
      message:
        error.response?.data?.error?.message || "Failed to search customer",
    };
  }
};

// Create new customer
export const createCustomer = async (
  customerData: CreateCustomerData
): Promise<CreateCustomerResponse> => {
  try {
    const { data } = await api.post<CreateCustomerResponse>(
      "/customers",
      customerData
    );
    return data;
  } catch (error: any) {
    throw {
      success: false,
      message:
        error.response?.data?.error?.message || "Failed to create customer",
    };
  }
};

// /api/admin/pos-sessions/${activeSession._id}/report
export const getCurrentSessionReport = async (sessionId: string) => {
  try {
    const response = await api.get(`/pos-sessions/${sessionId}/report`);

    return response.data;
  } catch (error: any) {
    throw {
      success: false,
      message:
        error.response?.data?.error?.message ||
        "Failed to fetch session report",
    };
  }
};
