/**
 * ═══════════════════════════════════════════════════════════════
 * COMPLAINT SYSTEM FRONTEND TYPES
 * ═══════════════════════════════════════════════════════════════
 */

import type {
  SupportStatus,
  SupportPriority,
  TicketType,
  SLAPriority,
  ReassignmentHistory,
  SupportCommunication,
} from "../../support/types/support.types";
export type {
  SupportStatus,
  SupportPriority,
  TicketType,
  SLAPriority,
} from "../../support/types/support.types";

// ============================================================================
// COMPLAINT TYPES
// ============================================================================

export interface Complaint {
  _id: string;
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
  order_id?: string;
  order_invoice_id?: string;
  description: string;
  attachments: string[];
  status: SupportStatus;
  priority: SupportPriority;
  ticket_type: TicketType;

  // Complaint-specific fields
  complaint_team?: {
    _id: string;
    team_name: string;
    team_code: string;
  };
  sla_deadline?: string;
  sla_priority?: SLAPriority;
  escalation_level?: number;
  reassignment_history?: ReassignmentHistory[];
  assign_to?: {
    _id: string;
    name: string;
    email: string;
  };
  assign_by?: {
    _id: string;
    name: string;
    email: string;
  };

  // SLA tracking
  sla_response_deadline?: string;
  sla_breach_at?: string;
  sla_warning_sent?: boolean;
  sla_warning_first_sent?: boolean;
  sla_warning_second_sent?: boolean;
  sla_warning_critical_sent?: boolean;
  sla_breach_notified?: boolean;
  sla_warning_level?: number;

  // Resolution tracking
  first_response_at?: string;
  resolution_started_at?: string;
  resolved_at?: string;
  resolved_by?: {
    _id: string;
    name: string;
  };
  resolution_notes?: string;
  closed_at?: string;
  closed_by?: {
    _id: string;
    name: string;
  };
  close_reason?: string;

  // Customer satisfaction
  customer_satisfied?: boolean;
  customer_feedback?: string;

  // Communication thread
  communications?: SupportCommunication[];

  created_at: string;
  updated_at: string;
}

// ============================================================================
// FILTER & LIST TYPES
// ============================================================================

export interface ComplaintFilters {
  search?: string;
  status?: SupportStatus;
  priority?: SupportPriority;
  sla_priority?: SLAPriority;
  ticket_type?: TicketType;
  team?: string;
  escalation_level?: number;
  sla_breached?: boolean;
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
}

export interface ComplaintListResponse {
  data:
    | Complaint[]
    | {
        complaints: Complaint[];
        pagination: ComplaintListResponse["pagination"];
        summary?: ComplaintSummaryStats;
      };
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ComplaintSummaryStats {
  total_complaints: number;
  open_complaints: number;
  inprogress_complaints: number;
  resolved_complaints: number;
  closed_complaints: number;
  escalated_complaints: number;
  sla_breached: number;
  sla_warnings: number;
  fcr_converted_to_complaint: number;
}

// ============================================================================
// COMPLAINT TEAM TYPES
// ============================================================================

export interface ComplaintTeam {
  _id: string;
  team_name: string;
  name?: string;
  team_code: string;
  team_description?: string;
  team_specialization?: string;
  team_leader: {
    _id: string;
    name: string;
    email: string;
  };
  team_members?: Array<{
    _id: string;
    name: string;
    email: string;
  }>;
  sla_config?: {
    critical_hours: number;
    urgent_hours: number;
    normal_hours: number;
  };
  escalation_config?: {
    level_1_hours: number;
    level_2_hours: number;
    level_3_hours: number;
    auto_escalate: boolean;
  };
  escalation_chain?: string;
  escalationConfigured?: boolean;
  status?: string;
  created_at: string;
  updated_at: string;
  id?: string; // For compatibility with API responses
  active_members_count?: number;
  active_complaints?: number;
}

export interface ComplaintTeamSummary {
  total_teams: number;
  active_teams: number;
  total_members: number;
  teams_by_specialization: Array<{
    specialization: string;
    count: number;
  }>;
}

// ============================================================================
// DASHBOARD TYPES
// ============================================================================

export interface DashboardOverview {
  summary: {
    total_complaints: number;
    open_complaints: number;
    inprogress_complaints: number;
    resolved_complaints: number;
    closed_complaints: number;
    escalated_complaints: number;
    sla_breached: number;
    sla_warnings: number;
    fcr_converted_to_complaint: number;
  };
  trends: {
    vs_previous_period: {
      total_change: number;
      total_percent: number;
      resolved_change: number;
      resolved_percent: number;
      sla_breach_change: number;
      sla_breach_percent: number;
      escalation_change: number;
      escalation_percent: number;
      fcr_rate_change: number;
      fcr_rate_percent: number;
    };
    daily_data: Array<{
      date: string;
      total: number;
      resolved: number;
      sla_breached: number;
      escalated: number;
    }>;
  };
  priority_breakdown: Array<{
    priority: SLAPriority;
    count: number;
    percentage: number;
  }>;
  top_escalation_reasons: Array<{
    reason: string;
    count: number;
  }>;
  recent_activities: Array<{
    ticket_number: string;
    title: string;
    action: string;
    at: string;
  }>;
}

export interface TeamPerformanceMetrics {
  team_id: string;
  team_name: string;
  team_code: string;
  period: {
    start: string;
    end: string;
  };
  ticket_stats: {
    total: number;
    open: number;
    inprogress: number;
    resolved: number;
    closed: number;
    escalated: number;
  };
  sla_metrics: {
    total_tickets: number;
    breaches: number;
    warnings: number;
    compliance_rate: number;
    avg_resolution_time_hours: number;
    avg_response_time_hours: number;
  };
  fcr_metrics: {
    total_fcr: number;
    fcr_resolved: number;
    fcr_rate: number;
    converted_to_complaint: number;
    avg_fcr_time_minutes: number;
  };
  workload_metrics: {
    current_active_tickets: number;
    avg_tickets_per_agent: number;
    total_agents: number;
    busiest_agent?: {
      name: string;
      ticket_count: number;
    };
  };
  trends_vs_previous: {
    total_change: number;
    total_percent: number;
    resolution_rate_change: number;
    sla_compliance_change: number;
  };
}

export interface SLAReport {
  period: {
    start: string;
    end: string;
  };
  overall: {
    total_tickets: number;
    tickets_with_sla: number;
    compliant: number;
    breaches: number;
    warnings: number;
    compliance_rate: number;
  };
  by_priority: Array<{
    priority: SLAPriority;
    total: number;
    compliant: number;
    breaches: number;
    warnings: number;
    compliance_rate: number;
  }>;
  by_category: Array<{
    category: string;
    total: number;
    compliant: number;
    breaches: number;
    warnings: number;
    compliance_rate: number;
  }>;
  by_team: Array<{
    team: string;
    total: number;
    compliant: number;
    breaches: number;
    warnings: number;
    compliance_rate: number;
  }>;
  breaches_detail: Array<{
    ticket_number: string;
    title: string;
    team: string;
    priority: SLAPriority;
    deadline: string;
    breached_at: string;
    delay_hours: number;
  }>;
  warnings_summary: Array<{
    ticket_number: string;
    title: string;
    team: string;
    deadline: string;
    warning_level: number;
  }>;
}

export interface EscalationReport {
  period: {
    start: string;
    end: string;
  };
  overall: {
    total_tickets: number;
    escalated_tickets: number;
    escalation_rate: number;
    by_level: {
      level_1: number;
      level_2: number;
      level_3: number;
    };
  };
  by_level: Array<{
    level: number;
    count: number;
    percentage: number;
    avg_time_to_escalate_hours: number;
  }>;
  by_team: Array<{
    team: string;
    total_tickets: number;
    escalated: number;
    escalation_rate: number;
  }>;
  by_category: Array<{
    category: string;
    total_tickets: number;
    escalated: number;
    escalation_rate: number;
  }>;
  by_priority: Array<{
    priority: SLAPriority;
    total_tickets: number;
    escalated: number;
    escalation_rate: number;
  }>;
  escalation_timeline: Array<{
    date: string;
    escalated: number;
    resolved: number;
  }>;
  top_escalation_reasons: Array<{
    reason: string;
    count: number;
    percentage: number;
  }>;
  currently_escalated: Array<{
    ticket_number: string;
    title: string;
    team: string;
    level: number;
    escalated_at: string;
  }>;
}

// ============================================================================
// FCR TYPES
// ============================================================================

export interface FCRTicket extends Complaint {
  ticket_type: "fcr";
  fcr_resolved_at?: string;
  fcr_resolved_by?: {
    _id: string;
    name: string;
  };
  fcr_resolution_notes?: string;
  resolution_time_minutes?: number;
  notes?: string;
}

export interface FCRStatistics {
  period: {
    start: string;
    end: string;
  };
  summary: {
    total_fcr_tickets: number;
    resolved_fcr: number;
    fcr_rate: number;
    converted_to_complaint: number;
    pending_fcr: number;
    avg_resolution_time_minutes: number;
    customer_satisfaction_rate: number;
  };
  by_date: Array<{
    date: string;
    total: number;
    resolved: number;
    converted: number;
    fcr_rate: number;
  }>;
  by_day_of_week: Array<{
    day: string;
    total: number;
    resolved: number;
    fcr_rate: number;
  }>;
  by_hour: Array<{
    hour: number;
    total: number;
    resolved: number;
    fcr_rate: number;
  }>;
  by_agent: Array<{
    agent_id: string;
    agent_name: string;
    total_fcr: number;
    resolved_fcr: number;
    fcr_rate: number;
    avg_time_minutes: number;
    customer_satisfaction: number;
  }>;
}

export interface FCRPerformance {
  period: {
    start: string;
    end: string;
  };
  time_based: {
    by_hour_of_day: Array<{
      hour: number;
      total: number;
      resolved: number;
      fcr_rate: number;
      avg_time_minutes: number;
    }>;
    by_day_of_week: Array<{
      day: string;
      total: number;
      resolved: number;
      fcr_rate: number;
      avg_time_minutes: number;
    }>;
    peak_hours: {
      highest_volume_hour: number;
      highest_fcr_hour: number;
      fastest_resolution_hour: number;
    };
  };
  trends: {
    daily_fcr_rate: Array<{
      date: string;
      fcr_rate: number;
      volume: number;
    }>;
    weekly_comparison: {
      this_week: number;
      previous_week: number;
      change: number;
      change_percent: number;
    };
  };
  customer_satisfaction: {
    avg_satisfaction_score: number;
    satisfied_count: number;
    unsatisfied_count: number;
    feedback_summary: Array<{
      feedback: string;
      count: number;
    }>;
  };
}

// ============================================================================
// ESCALATION CHAIN TYPES
// ============================================================================

export interface EscalationChainResponse {
  id: string;
  name: string;
  description?: string;
  team:
    | {
        id: string;
        team_name: string;
        team_code: string;
      }
    | string;
  levels: Array<{
    level: number;
    name: string;
    assigned_to: {
      id: string;
      name: string;
      email: string;
      role: string;
    };
    email: string;
    auto_notify_hours: number;
    sla_response_hours: number;
  }>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateEscalationChainForm {
  name: string;
  description?: string;
  team: string;
  levels: Array<{
    level: number;
    name: string;
    assigned_to: string;
    email: string;
    auto_notify_hours: number;
    sla_response_hours: number;
  }>;
  is_active?: boolean;
}

export interface UpdateEscalationChainForm {
  name?: string;
  description?: string;
  levels?: Array<{
    level: number;
    name: string;
    assigned_to: string;
    email: string;
    auto_notify_hours: number;
    sla_response_hours: number;
  }>;
  is_active?: boolean;
}

// ============================================================================
// FORM TYPES
// ============================================================================

export interface CreateComplaintForm {
  customer_name: string;
  customer_number: string;
  customer_email?: string;
  order_invoice_id?: string;
  title: string;
  description: string;
  support_category: string;
  priority: SupportPriority;
  sla_priority?: SLAPriority;
  complaint_team?: string;
  attachments?: File[];
}

export interface UpdateComplaintForm {
  customer_name?: string;
  customer_number?: string;
  customer_email?: string;
  /** "" unlinks the order */
  order_invoice_id?: string;
  title?: string;
  description?: string;
  support_category?: string;
  status?: SupportStatus;
  priority?: SupportPriority;
  sla_priority?: SLAPriority;
  complaint_team?: string;
}

export interface ResolveComplaintForm {
  resolution_notes: string;
  customer_satisfied?: boolean;
  customer_feedback?: string;
}

export interface CloseComplaintForm {
  closing_notes: string;
  customer_satisfied?: boolean;
}

export interface AssignComplaintForm {
  assign_to_agent?: string;
  assign_to_team?: string;
  reassignment_reason?: string;
}

export interface EscalateComplaintForm {
  escalation_level: number;
  escalation_reason: string;
  escalate_to?: string;
}

export interface CommunicateForm {
  message: string;
  is_internal?: boolean;
  attachments?: File[];
}

export interface FCRResolveForm {
  resolution_notes: string;
  customer_satisfied: boolean;
  customer_feedback?: string;
}

// ============================================================================
// CUSTOMER HISTORY TYPES
// ============================================================================

/**
 * A single ticket as returned by `GET /api/admin/complaints/customer/[phone]`.
 * The route returns lean support documents with `_id` remapped to `id`, so only
 * the fields that actually exist on the support schema are listed here.
 */
export interface CustomerHistoryTicket {
  id: string;
  ticket_number: string;
  ticket_type: TicketType;
  title: string;
  description?: string;
  status: SupportStatus;
  priority: SupportPriority;
  sla_priority?: SLAPriority;
  support_category?: {
    _id: string;
    category_name: string;
  };
  complaint_team?: {
    _id: string;
    team_name: string;
    team_code?: string;
  };
  order_id?: string;
  order_invoice_id?: string;
  escalation_level?: number;
  assign_to?: {
    _id: string;
    name: string;
    email?: string;
  };
  /** Set when a ticket is resolved or closed (see the resolve/close routes). */
  completed_by?: {
    _id: string;
    name: string;
    email?: string;
  };
  fcr_resolved_at?: string;
  fcr_resolution_notes?: string;
  sla_deadline?: string;
  sla_breach_at?: string;
  created_at: string;
  updated_at: string;
}

export interface CustomerComplaintHistoryStats {
  total_tickets: number;
  open_tickets: number;
  resolved_tickets: number;
  closed_tickets: number;
  escalated_tickets: number;
  fcr_tickets: number;
  complaint_tickets: number;
  sla_breached: number;
  resolution_rate: number;
}

export interface CustomerComplaintHistory {
  /** Null when the phone number has no matching customer record. */
  customer: {
    id?: string;
    name: string;
    phone: string;
    email?: string | null;
    status?: string;
    complaint_stats?: Record<string, number>;
    risk_score?: number;
    vip_customer?: boolean;
  } | null;
  statistics: CustomerComplaintHistoryStats;
  tickets: {
    fcr: CustomerHistoryTicket[];
    complaint: CustomerHistoryTicket[];
    all: CustomerHistoryTicket[];
  };
}
