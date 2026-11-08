/**
 * ═══════════════════════════════════════════════════════════════
 * COMPLAINT SYSTEM CLIENT API FUNCTIONS
 * ═══════════════════════════════════════════════════════════════
 */

import type {
  Complaint,
  ComplaintFilters,
  ComplaintListResponse,
  CreateComplaintForm,
  UpdateComplaintForm,
  ResolveComplaintForm,
  CloseComplaintForm,
  AssignComplaintForm,
  EscalateComplaintForm,
  CommunicateForm,
  FCRResolveForm,
  ComplaintTeam,
  DashboardOverview,
  TeamPerformanceMetrics,
  SLAReport,
  EscalationReport,
  CustomerComplaintHistory,
  CustomerComplaintHistoryStats,
  FCRStatistics,
  FCRPerformance,
  FCRTicket,
  ComplaintTeamSummary,
  EscalationChainResponse,
  CreateEscalationChainForm,
  UpdateEscalationChainForm,
} from "../../types/complaint.types";

const API_BASE = "/api/admin";

// ============================================================================
// COMPLAINT CRUD API
// ============================================================================

export async function getComplaints(
  filters: ComplaintFilters = {}
): Promise<ComplaintListResponse> {
  const params = new URLSearchParams();

  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);
  if (filters.priority) params.set("priority", filters.priority);
  if (filters.sla_priority) params.set("sla_priority", filters.sla_priority);
  if (filters.ticket_type) params.set("ticket_type", filters.ticket_type);
  if (filters.team) params.set("complaint_team", filters.team);
  if (filters.escalation_level !== undefined)
    params.set("escalation_level", filters.escalation_level.toString());
  if (filters.sla_breached !== undefined)
    params.set("sla_breached", filters.sla_breached.toString());
  if (filters.page) params.set("page", filters.page.toString());
  if (filters.limit) params.set("limit", filters.limit.toString());
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.order) params.set("order", filters.order);

  const response = await fetch(`${API_BASE}/complaints?${params.toString()}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch complaints");
  }
  return response.json();
}

export async function getComplaint(id: string): Promise<Complaint> {
  const response = await fetch(`${API_BASE}/complaints/${id}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch complaint");
  }

  const result = await response.json();
  return result.data;
}

export async function createComplaint(
  data: CreateComplaintForm
): Promise<Complaint> {
  const formData = new FormData();

  Object.entries(data).forEach(([key, value]) => {
    if (key === "attachments" && Array.isArray(value)) {
      value.forEach((file) => formData.append("attachments", file));
    } else if (value !== undefined && value !== null) {
      formData.append(key, value.toString());
    }
  });

  const response = await fetch(`${API_BASE}/complaints`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to create complaint");
  }

  const result = await response.json();
  return result.data;
}

export async function createFCR(
  data: CreateComplaintForm
): Promise<Complaint> {
  const formData = new FormData();

  Object.entries(data).forEach(([key, value]) => {
    if (key === "attachments" && Array.isArray(value)) {
      value.forEach((file) => formData.append("attachments", file));
    } else if (value !== undefined && value !== null) {
      // Map support_category to category_id for FCR API
      if (key === "support_category") {
        formData.append("category_id", value.toString());
      } else {
        formData.append(key, value.toString());
      }
    }
  });

  const response = await fetch(`${API_BASE}/fcr`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to create FCR ticket");
  }

  const result = await response.json();
  return result.data;
}

export async function updateComplaint(
  id: string,
  data: UpdateComplaintForm
): Promise<Complaint> {
  const response = await fetch(`${API_BASE}/complaints/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    // handleApiError puts the reason under error.message
    throw new Error(
      body?.error?.message || body?.message || "Failed to update complaint"
    );
  }

  const result = await response.json();
  return result.data;
}

export async function deleteComplaint(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/complaints/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to delete complaint");
  }
}

export async function bulkDeleteComplaints(ids: string[]): Promise<number> {
  const response = await fetch(`${API_BASE}/complaints/bulk-delete`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error?.message || result.message || "Failed to delete complaints");
  }
  return result.data?.deleted_count || 0;
}

// ============================================================================
// COMPLAINT ACTIONS API
// ============================================================================

export async function resolveComplaint(
  id: string,
  data: ResolveComplaintForm
): Promise<{ ticket: Complaint; resolution_time_hours: number }> {
  const response = await fetch(`${API_BASE}/complaints/${id}/resolve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to resolve complaint");
  }

  return response.json();
}

export async function closeComplaint(
  id: string,
  data: CloseComplaintForm
): Promise<Complaint> {
  const response = await fetch(`${API_BASE}/complaints/${id}/close`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to close complaint");
  }

  const result = await response.json();
  return result.data;
}

export async function assignComplaint(
  id: string,
  data: AssignComplaintForm
): Promise<{ complaint: Complaint; message: string }> {
  const response = await fetch(`${API_BASE}/complaints/${id}/assign`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to assign complaint");
  }

  return response.json();
}

// ============================================================================
// GET ALL ADMINS (AGENTS) API
// ============================================================================

export async function getAllAdmins(): Promise<Array<{ _id: string; name: string; email: string; role: string }>> {
  const response = await fetch(`${API_BASE}/complaints/agents`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || error.message || "Failed to fetch admins");
  }

  const result = await response.json() as any;
  const agents = result?.data?.data?.agents || result?.data?.agents || result?.agents || [];
  return Array.isArray(agents) ? agents : [];
}

export async function escalateComplaint(
  id: string,
  data: EscalateComplaintForm
): Promise<{ ticket: Complaint; escalation: any }> {
  const response = await fetch(`${API_BASE}/complaints/${id}/escalate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to escalate complaint");
  }

  return response.json();
}

export async function communicateWithCustomer(
  id: string,
  data: CommunicateForm
): Promise<Complaint> {
  const formData = new FormData();

  Object.entries(data).forEach(([key, value]) => {
    if (key === "attachments" && Array.isArray(value)) {
      value.forEach((file) => formData.append("attachments", file));
    } else if (value !== undefined && value !== null) {
      formData.append(key, value.toString());
    }
  });

  const response = await fetch(`${API_BASE}/complaints/${id}/communicate`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to send communication");
  }

  const result = await response.json();
  return result.data;
}

export async function getCommunications(id: string): Promise<any[]> {
  const response = await fetch(`${API_BASE}/complaints/${id}/communications`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch communications");
  }

  const result = await response.json();
  return result.data;
}

// ============================================================================
// FCR API
// ============================================================================

export async function fcrQuickResolve(
  id: string,
  data: FCRResolveForm
): Promise<{ ticket: Complaint; resolution_time_minutes: number }> {
  const response = await fetch(`${API_BASE}/complaints/${id}/fcr-resolve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to quick-resolve FCR");
  }

  return response.json();
}

export async function convertToComplaint(
  id: string,
  reason: string,
  team_id?: string,
  sla_priority?: "critical" | "urgent" | "normal"
): Promise<{ fcr_ticket: Complaint; complaint_ticket: Complaint }> {
  const response = await fetch(
    `${API_BASE}/complaints/${id}/convert-to-complaint`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason, team_id, sla_priority }),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to convert to complaint");
  }

  return response.json();
}

export async function getFCRTickets(
  filters: ComplaintFilters = {}
): Promise<ComplaintListResponse> {
  const params = new URLSearchParams();

  // Always filter for FCR tickets
  params.set("ticket_type", "fcr");

  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);
  if (filters.priority) params.set("priority", filters.priority);
  if (filters.page) params.set("page", filters.page.toString());
  if (filters.limit) params.set("limit", filters.limit.toString());
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.order) params.set("order", filters.order);

  const response = await fetch(`${API_BASE}/fcr?${params.toString()}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch FCR tickets");
  }

  return response.json();
}

export async function getFCRStatistics(
  period?: string
): Promise<FCRStatistics> {
  const params = period ? `?period=${period}` : "";
  const response = await fetch(`${API_BASE}/fcr/statistics${params}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch FCR statistics");
  }

  const result = await response.json();
  return result.data?.statistics || result.statistics || result.data || result;
}

export async function getFCRPerformance(
  period?: string
): Promise<FCRPerformance> {
  const params = period ? `?period=${period}` : "";
  const response = await fetch(`${API_BASE}/fcr/performance${params}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch FCR performance");
  }

  return response.json();
}

export async function deleteFCRTicket(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/fcr/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to delete FCR ticket");
  }
}

export async function getFCRTicket(id: string): Promise<FCRTicket> {
  const response = await fetch(`${API_BASE}/fcr/${id}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch FCR ticket");
  }

  const result = await response.json();
  return result.data.ticket;
}

// ============================================================================
// TEAM MANAGEMENT API
// ============================================================================

export async function getComplaintTeams(): Promise<ComplaintTeam[]> {
  try {
    const response = await fetch(`${API_BASE}/complaint-teams`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Failed to fetch complaint teams");
    }

    const result = await response.json() as any;
    // Handle nested response structure: { success: true, data: { teams: [...] } }
    const teams = result?.data?.teams || result?.teams || result?.data || [];
    const teamsArray = Array.isArray(teams) ? teams : [];

    // Map to ensure consistent structure - API returns 'id' but we need '_id' for some components
    return teamsArray.map((team: any) => ({
      _id: team.id || team._id,
      team_name: team.team_name,
      team_code: team.team_code,
      team_description: team.team_description,
      team_specialization: team.team_specialization,
      team_leader: team.team_leader,
      team_members: team.team_members,
      sla_config: team.sla_config,
      escalation_config: team.escalation_config,
      escalation_chain: team.escalation_chain,
      status: team.status,
      created_at: team.created_at,
      updated_at: team.updated_at,
    }));
  } catch (error) {
    console.error("getComplaintTeams error:", error);
    return [];
  }
}

export async function getComplaintTeam(id: string): Promise<ComplaintTeam> {
  const response = await fetch(`${API_BASE}/complaint-teams/${id}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch complaint team");
  }

  const result = await response.json();
  return result.data;
}

export async function createComplaintTeam(
  data: any
): Promise<{ team: ComplaintTeam; restored: boolean; message: string }> {
  const response = await fetch(`${API_BASE}/complaint-teams`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to create complaint team");
  }

  const result = await response.json();
  return {
    team: result.data?.team || result.data,
    restored: Boolean(result.data?.restored),
    message: result.data?.message || "Complaint team created successfully",
  };
}

export async function updateComplaintTeam(
  id: string,
  data: any
): Promise<ComplaintTeam> {
  const response = await fetch(`${API_BASE}/complaint-teams/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to update complaint team");
  }

  const result = await response.json();
  return result.data;
}

export async function deleteComplaintTeam(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/complaint-teams/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to delete complaint team");
  }
}

export async function getTeamMembers(id: string): Promise<any[]> {
  const response = await fetch(`${API_BASE}/complaint-teams/${id}/members`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch team members");
  }

  const result = await response.json();
  // API returns { members: [...], total_members: N, ... }
  return result.members || result.data?.members || [];
}

export async function addTeamMember(
  teamId: string,
  userId: string
): Promise<ComplaintTeam> {
  const response = await fetch(
    `${API_BASE}/complaint-teams/${teamId}/members`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agent_id: userId }),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to add team member");
  }

  const result = await response.json();
  return result.data;
}

export async function removeTeamMember(
  teamId: string,
  userId: string
): Promise<ComplaintTeam> {
  const response = await fetch(
    `${API_BASE}/complaint-teams/${teamId}/members?agent_id=${encodeURIComponent(userId)}`,
    { method: "DELETE" }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to remove team member");
  }

  const result = await response.json();
  return result.data;
}

export async function getAvailableAgents(teamId?: string): Promise<any[]> {
  const params = teamId ? `?team_id=${teamId}` : "";
  const response = await fetch(`${API_BASE}/complaints/available-agents${params}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch available agents");
  }

  const result = await response.json() as any;
  // Handle nested response structure: { data: { data: { agents: [...] } } }
  const agents = result?.data?.data?.agents || result?.data?.agents || result?.agents || result?.data || result || [];
  const agentsArray = Array.isArray(agents) ? agents : [];

  // Map agent properties to match UI expectations
  // Service returns: agent_id, agent_name, agent_email
  // UI expects: _id, name, email
  return agentsArray.map((agent: any) => ({
    _id: agent.agent_id || agent._id,
    name: agent.agent_name || agent.name,
    email: agent.agent_email || agent.email,
    role: agent.role_in_team || agent.role,
  }));
}

export async function getTeamPerformance(
  teamId: string,
  period?: string
): Promise<TeamPerformanceMetrics> {
  const params = period ? `?period=${period}` : "";
  const response = await fetch(
    `${API_BASE}/complaint-teams/${teamId}/performance${params}`
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch team performance");
  }

  return response.json();
}

// ============================================================================
// CUSTOMER HISTORY API
// ============================================================================

const EMPTY_CUSTOMER_HISTORY_STATS: CustomerComplaintHistoryStats = {
  total_tickets: 0,
  open_tickets: 0,
  resolved_tickets: 0,
  closed_tickets: 0,
  escalated_tickets: 0,
  fcr_tickets: 0,
  complaint_tickets: 0,
  sla_breached: 0,
  resolution_rate: 0,
};

export async function getCustomerComplaintHistory(
  phone: string
): Promise<CustomerComplaintHistory> {
  const response = await fetch(
    `${API_BASE}/complaints/customer/${encodeURIComponent(phone)}`
  );

  const result = (await response.json().catch(() => null)) as any;

  if (!response.ok) {
    throw new Error(
      result?.error?.message ||
        result?.message ||
        "Failed to fetch customer history"
    );
  }

  // The route wraps payloads in { success, data }. Its safe-mode branch returns
  // `tickets` as a plain empty array instead of the grouped object, so both
  // shapes are normalised here.
  const payload = result?.data ?? result ?? {};
  const tickets = payload.tickets;
  const isGrouped = Boolean(tickets) && !Array.isArray(tickets);

  return {
    customer: payload.customer ?? null,
    statistics: { ...EMPTY_CUSTOMER_HISTORY_STATS, ...(payload.statistics ?? {}) },
    tickets: {
      fcr: isGrouped ? (tickets.fcr ?? []) : [],
      complaint: isGrouped ? (tickets.complaint ?? []) : [],
      all: isGrouped ? (tickets.all ?? []) : (tickets ?? []),
    },
  };
}

// ============================================================================
// DASHBOARD API
// ============================================================================

export async function getDashboardOverview(
  dateRange?: string,
  startDate?: string,
  endDate?: string
): Promise<DashboardOverview> {
  const params = new URLSearchParams();

  if (dateRange) params.set("date_range", dateRange);
  if (startDate) params.set("start_date", startDate);
  if (endDate) params.set("end_date", endDate);

  const response = await fetch(
    `${API_BASE}/complaints/dashboard?${params.toString()}`
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch dashboard overview");
  }

  const result = await response.json() as any;
  // Handle response structure: { success: true, data: dashboard }
  return result.data || result;
}

export async function getTeamPerformanceReports(
  dateRange?: string,
  startDate?: string,
  endDate?: string
): Promise<TeamPerformanceMetrics[]> {
  const params = new URLSearchParams();

  if (dateRange) params.set("date_range", dateRange);
  if (startDate) params.set("start_date", startDate);
  if (endDate) params.set("end_date", endDate);

  const response = await fetch(
    `${API_BASE}/complaints/performance/teams?${params.toString()}`
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch team performance");
  }

  const result = await response.json() as any;
  return result.data || result;
}

export async function getAgentPerformanceReports(
  dateRange?: string,
  startDate?: string,
  endDate?: string
): Promise<TeamPerformanceMetrics[]> {
  const params = new URLSearchParams();

  if (dateRange) params.set("date_range", dateRange);
  if (startDate) params.set("start_date", startDate);
  if (endDate) params.set("end_date", endDate);

  const response = await fetch(
    `${API_BASE}/complaints/performance/agents?${params.toString()}`
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch agent performance");
  }

  const result = await response.json() as any;
  return result.data || result;
}

export async function getSLAReports(
  dateRange?: string,
  startDate?: string,
  endDate?: string
): Promise<SLAReport> {
  const params = new URLSearchParams();

  if (dateRange) params.set("date_range", dateRange);
  if (startDate) params.set("start_date", startDate);
  if (endDate) params.set("end_date", endDate);

  const response = await fetch(
    `${API_BASE}/complaints/reports/sla?${params.toString()}`
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch SLA reports");
  }

  const result = await response.json() as any;
  return result.data || result;
}

export async function getEscalationReports(
  dateRange?: string,
  startDate?: string,
  endDate?: string
): Promise<EscalationReport> {
  const params = new URLSearchParams();

  if (dateRange) params.set("date_range", dateRange);
  if (startDate) params.set("start_date", startDate);
  if (endDate) params.set("end_date", endDate);

  const response = await fetch(
    `${API_BASE}/complaints/reports/escalations?${params.toString()}`
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch escalation reports");
  }

  const result = await response.json() as any;
  return result.data || result;
}

// ============================================================================
// SLA CONFIGURATION API
// ============================================================================

export async function getSLAConfigs(): Promise<any[]> {
  const response = await fetch(`${API_BASE}/sla-configs`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch SLA configurations");
  }

  const result = await response.json();
  return result.data;
}

export async function createSLAConfig(data: any): Promise<any> {
  const response = await fetch(`${API_BASE}/sla-configs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to create SLA configuration");
  }

  const result = await response.json();
  return result.data;
}

export async function updateSLAConfig(id: string, data: any): Promise<any> {
  const response = await fetch(`${API_BASE}/sla-configs/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to update SLA configuration");
  }

  const result = await response.json();
  return result.data;
}

export async function deleteSLAConfig(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/sla-configs/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to delete SLA configuration");
  }
}

// ============================================================================
// ESCALATION CHAIN API
// ============================================================================

export async function getEscalationChains(filters?: {
  team_id?: string;
  is_active?: boolean;
}): Promise<{ chains: EscalationChainResponse[]; pagination: any }> {
  const params = new URLSearchParams();

  if (filters?.team_id) params.set("team_id", filters.team_id);
  if (filters?.is_active !== undefined) params.set("is_active", filters.is_active.toString());

  const response = await fetch(`${API_BASE}/escalation-chains?${params.toString()}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch escalation chains");
  }

  const result = await response.json();
  return result.data;
}

export async function getEscalationChain(id: string): Promise<EscalationChainResponse> {
  const response = await fetch(`${API_BASE}/escalation-chains/${id}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch escalation chain");
  }

  const result = await response.json();
  return result.data.chain;
}

export async function createEscalationChain(
  data: CreateEscalationChainForm
): Promise<EscalationChainResponse> {
  const response = await fetch(`${API_BASE}/escalation-chains`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to create escalation chain");
  }

  const result = await response.json();
  return result.data.chain;
}

export async function updateEscalationChain(
  id: string,
  data: UpdateEscalationChainForm
): Promise<EscalationChainResponse> {
  const response = await fetch(`${API_BASE}/escalation-chains/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to update escalation chain");
  }

  const result = await response.json();
  return result.data.chain;
}

export async function deleteEscalationChain(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/escalation-chains/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to delete escalation chain");
  }
}
