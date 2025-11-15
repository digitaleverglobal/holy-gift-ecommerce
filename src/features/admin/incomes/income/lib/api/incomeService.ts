import api from "@/lib/api";

export interface IncomePurpose {
  _id: string;
  purpose: string;
  created_at: string;
  updated_at: string;
}

export interface Income {
  _id: string;
  income_date: string;
  amount: number;
  purpose: IncomePurpose | string;
  income_note: string;
  created_at: string;
  updated_at: string;
}

export interface IncomesResponse {
  success: boolean;
  data: {
    incomes: Income[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      search: string | null;
      purpose: string | null;
      start_date: string | null;
      end_date: string | null;
      min_amount: number | null;
      max_amount: number | null;
    };
  };
  timestamp: string;
}

export interface IncomeSummaryResponse {
  success: boolean;
  data: {
    total_incomes: number;
    total_amount: number;
    current_month_incomes: number;
    current_month_amount: number;
    recent_incomes: number;
    top_purposes: Array<{
      _id: string;
      purpose: string;
      count: number;
      total_amount: number;
    }>;
    filtered_incomes: number | null;
    filtered_amount: number;
    has_date_filter: boolean;
  };
  timestamp: string;
}

export interface IncomePurposesResponse {
  success: boolean;
  data: {
    income_purposes: IncomePurpose[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      search: string | null;
    };
  };
  timestamp: string;
}

export interface CreateIncomeData {
  income_date: string;
  amount: number;
  purpose: string;
  income_note?: string;
}

export interface UpdateIncomeData {
  income_date?: string;
  amount?: number;
  purpose?: string;
  income_note?: string;
}

export interface CreateIncomePurposeData {
  purpose: string;
}

// Income Purpose APIs
export const getIncomePurposes = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
}): Promise<IncomePurposesResponse> => {
  const response = await api.get("/incomes/income-purposes", { params });
  return response.data;
};

export const getIncomePurpose = async (
  id: string
): Promise<{ success: boolean; data: IncomePurpose }> => {
  const response = await api.get(`/incomes/income-purposes/${id}`);
  return response.data;
};

export const createIncomePurpose = async (
  data: CreateIncomePurposeData
): Promise<{ success: boolean; data: IncomePurpose }> => {
  const response = await api.post("/incomes/income-purposes", data);
  return response.data;
};

export const updateIncomePurpose = async (
  id: string,
  data: CreateIncomePurposeData
): Promise<{ success: boolean; data: IncomePurpose }> => {
  const response = await api.put(`/incomes/income-purposes/${id}`, data);
  return response.data;
};

export const deleteIncomePurpose = async (
  id: string
): Promise<{ success: boolean }> => {
  const response = await api.delete(`/incomes/income-purposes/${id}`);
  return response.data;
};

// Income APIs
export const getIncomes = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  purpose?: string;
  start_date?: string;
  end_date?: string;
  min_amount?: number;
  max_amount?: number;
}): Promise<IncomesResponse> => {
  const response = await api.get("/incomes", { params });
  return response.data;
};

export const getIncomesSummary = async (): Promise<IncomeSummaryResponse> => {
  const response = await api.get("/incomes?summary=true");
  return response.data;
};

export const getIncome = async (
  id: string
): Promise<{ success: boolean; data: Income }> => {
  const response = await api.get(`/incomes/${id}`);
  return response.data;
};

export const createIncome = async (
  data: CreateIncomeData
): Promise<{ success: boolean; data: Income }> => {
  const response = await api.post("/incomes", data);
  return response.data;
};

export const updateIncome = async (
  id: string,
  data: UpdateIncomeData
): Promise<{ success: boolean; data: Income }> => {
  const response = await api.put(`/incomes/${id}`, data);
  return response.data;
};

export const deleteIncome = async (
  id: string
): Promise<{ success: boolean }> => {
  const response = await api.delete(`/incomes/${id}`);
  return response.data;
};
