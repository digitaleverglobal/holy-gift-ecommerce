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
