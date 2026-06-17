import api from "@/lib/api";
import { SupportTicket, SupportTicketsResponse } from "../../types/supportType";
import { CreateSupportTicketData } from "../../types/supportCategoryTypes";
import { AdminsResponse } from "@/features/admin/employees/types/employee";

export interface UpdateSupportTicketData {
  priority?: "low" | "medium" | "high";
  title?: string;
  description?: string;
  status?: "pending" | "inprogress" | "resolved" | "closed";
  attachments?: string[];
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

// Unassign support ticket
export const unassignSupportTicket = async (
  id: string
): Promise<{ success: boolean; data: SupportTicket }> => {
  const response = await api.put(`/supports/${id}/unassign`);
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

export const getAdminsForAssignTicket = async (): Promise<AdminsResponse> => {
  const response = await api.get("/admins?all=true&exclude_superadmin=true");
  return response.data;
};
