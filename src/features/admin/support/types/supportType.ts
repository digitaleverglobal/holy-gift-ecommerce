import { SupportCategory } from "./supportCategoryTypes";

export type SupportTicketsSummary = {
  total_tickets: number;
  pending_tickets: number;
  inprogress_tickets: number;
  resolved_tickets: number;
  closed_tickets: number;
  high_priority_tickets: number;
  tickets_by_category: TicketCategorySummary[];
  recent_tickets: number;
};
type TicketCategorySummary = {
  _id: string;
  category: string;
  count: number;
};

export type SupportTicketFilters = {
  status: string;
  priority: string;
  search: string;
  category: string;
  assigned_to: string;
};

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};
export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export type SupportTicket = {
  id: string;
  title: string;
  ticket_number: string;
  support_category: SupportCategory;
  subject: string;
  customer_name: string;
  customer_number: string;
  customer_email: string;
  description: string;
  attachments: string[];
  status: "pending" | "inprogress" | "resolved" | "closed";
  priority: "low" | "medium" | "high";
  created_by: string;
  assign_by: AdminUser | null;
  assign_to: AdminUser | null;
  completed_by: AdminUser | null;
  created_at: string;
  updated_at: string;
};

export interface SupportTicketsPartialResponse {
  supports: SupportTicket[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    status: string | null;
    priority: string | null;
    category: string | null;
    assigned_to: string | null;
    search: string | null;
  };
}

export interface SupportTicketsResponse {
  success: boolean;
  data: {
    supports: SupportTicket[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      status: string | null;
      priority: string | null;
      category: string | null;
      assigned_to: string | null;
      search: string | null;
    };
  };
  timestamp: string;
}

export interface SupportTicketsSummaryResponse {
  success: boolean;
  data: {
    total_tickets: number;
    pending_tickets: number;
    inprogress_tickets: number;
    resolved_tickets: number;
    closed_tickets: number;
    high_priority_tickets: number;
    tickets_by_category: Array<{
      _id: string;
      category: string;
      count: number;
    }>;
    recent_tickets: number;
  };
  timestamp: string;
}
