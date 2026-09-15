import mongoose, { type Document, Model } from "mongoose";

export type SupportStatus = "pending" | "inprogress" | "resolved" | "closed";
export type SupportPriority = "low" | "medium" | "high";

// 🆕 NEW: Ticket type distinguishes FCR from Complaint
export type TicketType = "fcr" | "complaint";

// 🆕 NEW: SLA priority for complaints
export type SLAPriority = "critical" | "urgent" | "normal";

// 🆕 NEW: Communication entry interface
export interface SupportCommunication {
  sent_by: mongoose.Types.ObjectId; // Admin or Customer
  sender_type: "admin" | "customer";
  message: string;
  attachments: string[];
  is_internal: boolean; // Internal notes vs customer-visible
  created_at: Date;
}

// 🆕 NEW: Reassignment history entry
export interface ReassignmentHistory {
  from: mongoose.Types.ObjectId;
  to: mongoose.Types.ObjectId;
  reassigned_by: mongoose.Types.ObjectId;
  reassigned_at: Date;
  reason: string;
}

// 🆕 NEW: Escalation history entry
export interface EscalationHistory {
  escalated_at: Date;
  from_level: number;
  to_level: number;
  escalated_by: mongoose.Types.ObjectId;
  escalated_to: mongoose.Types.ObjectId;
  escalated_to_name: string;
  escalation_chain?: mongoose.Types.ObjectId;
  reason: string;
  notified: boolean;
  sla_hours_remaining?: number;
}

export interface ISupport extends Document {
  _id: mongoose.Types.ObjectId;
  ticket_number: string;
  support_category: mongoose.Types.ObjectId;
  title: string;
  customer_name: string;
  customer_number: string;
  customer_email: string;
  order_id?: mongoose.Types.ObjectId;
  order_invoice_id?: string;
  description: string;
  attachments: string[];
  status: SupportStatus;
  priority: SupportPriority;
  assign_by?: mongoose.Types.ObjectId;
  assign_to?: mongoose.Types.ObjectId;
  completed_by?: mongoose.Types.ObjectId;

  // 🆕 NEW: Ticket type (FCR vs Complaint)
  ticket_type: TicketType;

  // 🆕 NEW: FCR-specific fields
  fcr_resolved_at?: Date;
  fcr_resolved_by?: mongoose.Types.ObjectId;
  fcr_resolution_notes?: string;

  // 🆕 NEW: Complaint-specific fields
  complaint_team?: mongoose.Types.ObjectId; // Ref: ComplaintTeam
  sla_deadline?: Date;
  sla_priority?: SLAPriority;
  escalation_level?: number; // 0 = none, 1 = team lead, 2 = manager, 3 = director

  // 🆕 NEW: Reassignment tracking
  reassignment_history?: ReassignmentHistory[];

  // 🆕 NEW: Escalation history tracking
  escalation_history?: EscalationHistory[];

  // 🆕 NEW: SLA tracking
  sla_response_deadline?: Date;
  sla_breach_at?: Date;
  sla_warning_sent?: boolean;
  sla_warning_first_sent?: boolean;
  sla_warning_second_sent?: boolean;
  sla_warning_critical_sent?: boolean;
  sla_breach_notified?: boolean;
  sla_warning_level?: number; // 1 = 50%, 2 = 75%, 3 = 90%

  // 🆕 NEW: Resolution tracking
  first_response_at?: Date;
  resolution_started_at?: Date;
  customer_satisfied?: boolean;
  customer_feedback?: string;

  // 🆕 NEW: Communication thread
  communications?: SupportCommunication[];

  created_at: Date;
  updated_at: Date;
}

export interface ISupportModel extends Model<ISupport> {
  findByStatus(status: SupportStatus): Promise<ISupport[]>;
  findByPriority(priority: SupportPriority): Promise<ISupport[]>;
  findByCategory(categoryId: string): Promise<ISupport[]>;
  findAssignedTo(userId: string): Promise<ISupport[]>;
  generateTicketNumber(): Promise<string>;

  // 🆕 NEW: Additional query methods for complaints
  findByTicketType(ticketType: TicketType): Promise<ISupport[]>;
  findByComplaintTeam(teamId: string): Promise<ISupport[]>;
  findSLABreached(): Promise<ISupport[]>;
  findSLAWarning(): Promise<ISupport[]>;
  findByCustomerNumber(phone: string): Promise<ISupport[]>;
  findEscalated(): Promise<ISupport[]>;
}

export interface SupportResponse {
  id: string;
  ticket_number: string;
  support_category: {
    id: string;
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
  assign_by?: string;
  assign_to?: string;
  completed_by?: string;

  // 🆕 NEW: Ticket type and complaint fields
  ticket_type: TicketType;
  fcr_resolved_at?: string;
  fcr_resolved_by?: string;
  fcr_resolution_notes?: string;
  complaint_team?: string;
  sla_deadline?: string;
  sla_priority?: SLAPriority;
  escalation_level?: number;
  reassignment_history?: ReassignmentHistory[];
  sla_breach_at?: string;
  sla_warning_sent?: boolean;
  sla_warning_level?: number;
  first_response_at?: string;
  resolution_started_at?: string;
  customer_satisfied?: boolean;
  customer_feedback?: string;
  communications?: SupportCommunication[];

  created_at: string;
  updated_at: string;
}

export interface SupportSummary {
  total_tickets: number;
  fcr_tickets: number; // 🆕 NEW
  complaint_tickets: number; // 🆕 NEW
  pending_tickets: number;
  inprogress_tickets: number;
  resolved_tickets: number;
  closed_tickets: number;
  high_priority_tickets: number;
  escalated_tickets: number; // 🆕 NEW
  sla_breached_tickets: number; // 🆕 NEW
  tickets_by_category: Array<{
    category: string;
    count: number;
  }>;
  tickets_by_team: Array<{
    // 🆕 NEW
    team: string;
    count: number;
  }>;
  recent_tickets: number;
}
