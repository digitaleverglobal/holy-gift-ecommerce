import api from "@/lib/api";

export interface SupportTicket {
  id: string;
  ticket_number: string;
  support_category: {
    _id: string;
    category_name: string;
  };
  title: string;
  customer_name: string;
  customer_number: string;
  customer_email: string;
  description: string;
  attachments: string[];
  status: "pending" | "inprogress" | "resolved" | "closed";
  priority: "low" | "medium" | "high";
  assign_by?: string;
  assign_to?: string;
  completed_by?: string;
  created_at: string;
  updated_at: string;
}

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

export interface UpdateSupportTicketData {
  priority?: "low" | "medium" | "high";
  title?: string;
  description?: string;
  status?: "pending" | "inprogress" | "resolved" | "closed";
}

export interface AssignTicketData {
  assign_to: string;
}

export interface CompleteTicketData {
  status: "resolved" | "closed";
}

// Mock users data for assignment
export const mockUsers = [
  {
    _id: "688f838ba4108141b622261d",
    name: "John Admin",
    email: "john.admin@company.com",
    role: "admin",
  },
  {
    _id: "689115d9e94ac8bec24459d6",
    name: "Sarah Support",
    email: "sarah.support@company.com",
    role: "support",
  },
  {
    _id: "689115d9e94ac8bec24459d7",
    name: "Mike Manager",
    email: "mike.manager@company.com",
    role: "manager",
  },
  {
    _id: "689115d9e94ac8bec24459d8",
    name: "Lisa Lead",
    email: "lisa.lead@company.com",
    role: "lead",
  },
  {
    _id: "689115d9e94ac8bec24459d9",
    name: "Tom Tech",
    email: "tom.tech@company.com",
    role: "technical",
  },
];

// Get all support tickets
export const getSupportTickets = async (params?: {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  status?: string;
  priority?: string;
  category?: string;
  assigned_to?: string;
  search?: string;
}): Promise<SupportTicketsResponse> => {
  const response = await api.get("/supports", { params });
  return response.data;
};

// Get support tickets summary
// export const getSupportTicketsSummary =
//   async (): Promise<SupportTicketsSummaryResponse> => {
//     // const response = await api.get("/supports?summary=true");
//     const response = await fetch(
//       `${process.env.NEXT_PUBLIC_API_URL}/supports?summary=true`,
//       {
//         headers: {
//           "Content-Type": "application/json",
//         },
//         method: "GET",
//       }
//     );
//     return response.json();
//   };

// Get single support ticket
export const getSupportTicket = async (
  id: string
): Promise<{ success: boolean; data: SupportTicket }> => {
  const response = await api.get(`/supports/${id}`);
  return response.data;
};

// Create support ticket
export const createSupportTicket = async (
  data: CreateSupportTicketData
): Promise<{ success: boolean; data: SupportTicket }> => {
  const response = await api.post("/supports", data);
  return response.data;
};

// Update support ticket
export const updateSupportTicket = async (
  id: string,
  data: UpdateSupportTicketData
): Promise<{ success: boolean; data: SupportTicket }> => {
  const response = await api.put(`/supports/${id}`, data);
  return response.data;
};

// Assign support ticket
export const assignSupportTicket = async (
  id: string,
  data: AssignTicketData
): Promise<{ success: boolean; data: SupportTicket }> => {
  const response = await api.put(`/supports/${id}/assign`, data);
  return response.data;
};

// Complete support ticket
export const completeSupportTicket = async (
  id: string,
  data: CompleteTicketData
): Promise<{ success: boolean; data: SupportTicket }> => {
  const response = await api.put(`/supports/${id}/complete`, data);
  return response.data;
};

// Delete support ticket
export const deleteSupportTicket = async (
  id: string
): Promise<{ success: boolean }> => {
  const response = await api.delete(`/supports/${id}`);
  return response.data;
};

// Search users for assignment (mock function)
export const searchUsers = async (query: string) => {
  // Simulate API call delay
  await new Promise((resolve) => setTimeout(resolve, 300));

  return mockUsers.filter(
    (user) =>
      user.name.toLowerCase().includes(query.toLowerCase()) ||
      user.email.toLowerCase().includes(query.toLowerCase())
  );
};
