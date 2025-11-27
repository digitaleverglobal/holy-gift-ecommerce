// =========================
// Utility Fetch Wrapper
// =========================

async function fetchAPI<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api/admin/${url}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(err || "API Error");
  }

  return res.json() as Promise<T>;
}

// =========================
// Interfaces (unchanged)
// =========================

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

// =========================
// Income Purpose APIs (FETCH)
// =========================

// GET LIST
export const getIncomePurposes = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
}): Promise<IncomePurposesResponse> => {
  const query = params ? "?" + new URLSearchParams(params as any) : "";
  return fetchAPI(`/incomes/income-purposes${query}`);
};

// GET SINGLE
export const getIncomePurpose = async (
  id: string
): Promise<{ success: boolean; data: IncomePurpose }> => {
  return fetchAPI(`/incomes/income-purposes/${id}`);
};

// CREATE
export const createIncomePurpose = async (
  data: CreateIncomePurposeData
): Promise<{ success: boolean; data: IncomePurpose }> => {
  return fetchAPI(`/incomes/income-purposes`, {
    method: "POST",
    body: JSON.stringify(data),
  });
};

// UPDATE
export const updateIncomePurpose = async (
  id: string,
  data: CreateIncomePurposeData
): Promise<{ success: boolean; data: IncomePurpose }> => {
  return fetchAPI(`/incomes/income-purposes/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
};

// DELETE
export const deleteIncomePurpose = async (
  id: string
): Promise<{ success: boolean }> => {
  return fetchAPI(`/incomes/income-purposes/${id}`, {
    method: "DELETE",
  });
};

// =========================
// Income APIs (FETCH)
// =========================

// GET LIST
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
  const query = params ? "?" + new URLSearchParams(params as any) : "";
  return fetchAPI(`/incomes${query}`);
};

// SUMMARY
export const getIncomesSummary = async (): Promise<IncomeSummaryResponse> => {
  return fetchAPI(`/incomes?summary=true`);
};

// GET SINGLE
export const getIncome = async (
  id: string
): Promise<{ success: boolean; data: Income }> => {
  return fetchAPI(`/incomes/${id}`);
};

// CREATE
export const createIncome = async (
  data: CreateIncomeData
): Promise<{ success: boolean; data: Income }> => {
  return fetchAPI(`/incomes`, {
    method: "POST",
    body: JSON.stringify(data),
  });
};

// UPDATE
export const updateIncome = async (
  id: string,
  data: UpdateIncomeData
): Promise<{ success: boolean; data: Income }> => {
  return fetchAPI(`/incomes/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
};

// DELETE
export const deleteIncome = async (
  id: string
): Promise<{ success: boolean }> => {
  return fetchAPI(`/incomes/${id}`, {
    method: "DELETE",
  });
};
