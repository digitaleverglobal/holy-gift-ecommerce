export type SupportCategory = {
  _id: string;
  category_name: string;
  description: string;
  status: "active" | "inactive";
  created_at?: string;
  updated_at?: string;
};

export interface CreateSupportTicketData {
  support_category: string;
  title: string;
  customer_name: string;
  customer_number: string;
  customer_email: string;
  description: string;
  attachments?: string[];
  status: "pending" | "inprogress" | "resolved" | "closed";
  priority: "low" | "medium" | "high";
}

export interface SupportCategoriesPartialResponse {
  support_ticket_categories: SupportCategory[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    status: string | null;
  };
}
export interface SupportCategoriesResponse {
  success: boolean;
  data: {
    support_ticket_categories: SupportCategory[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      status: string | null;
    };
  };
  timestamp: string;
}

export interface SupportCategorySummaryResponse {
  success: boolean;
  data: {
    total_categories: number;
    active_categories: number;
    inactive_categories: number;
    recent_categories: number;
  };
  timestamp: string;
}

export interface CreateSupportCategoryData {
  category_name: string;
  status: "active" | "inactive";
}

export interface UpdateSupportCategoryData {
  category_name: string;
  status: "active" | "inactive";
}
