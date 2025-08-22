export interface IncomePurpose {
  _id: string;
  purpose: string;
  created_at: string;
  updated_at: string;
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

export interface IncomePurposesPartialResponse {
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
}
