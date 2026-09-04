import mongoose, { type Document, Model } from "mongoose";

// Priority levels for SLA
export type SLAPriorityLevel = "critical" | "urgent" | "normal";

// SLA rule configuration
export interface ISLARule {
  complaint_category: mongoose.Types.ObjectId; // Reference to SupportTicketCategory
  priority: SLAPriorityLevel;
  response_time_hours: number; // Time to first respond
  resolution_time_hours: number; // Time to fully resolve
  working_hours_only: boolean; // Count only business hours
  description?: string;
}

// Escalation rule configuration
export interface IEscalationRule {
  condition: string; // "overdue", "customer_escalation", "high_priority"
  escalate_to: string; // "team_lead", "manager", "director"
  auto_escalate: boolean; // Automatically escalate or manual
  notify_recipients: string[]; // Emails/IDs to notify
  description?: string;
}

// Main SLA Configuration interface
export interface ISLAConfiguration extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  description?: string;
  is_default: boolean;
  is_active: boolean;

  // SLA Rules
  sla_rules: ISLARule[];

  // Escalation Rules
  escalation_rules: IEscalationRule[];

  // Global Settings
  working_hours: {
    start: string; // HH:mm format, e.g., "09:00"
    end: string; // HH:mm format, e.g., "18:00"
    working_days: number[]; // 0-6, where 0 = Sunday, 6 = Saturday
    timezone: string; // IANA timezone, e.g., "Asia/Dhaka"
  };

  // Warning thresholds (percentage of SLA time)
  warning_thresholds: {
    first_warning: number; // Default: 50%
    second_warning: number; // Default: 75%
    critical_warning: number; // Default: 90%
  };

  // Metadata
  created_by: mongoose.Types.ObjectId; // Admin who created
  updated_by: mongoose.Types.ObjectId; // Admin who last updated
  created_at: Date;
  updated_at: Date;
}

// Model interface with static methods
export interface ISLAConfigurationModel extends Model<ISLAConfiguration> {
  findDefault(): Promise<ISLAConfiguration | null>;
  findActive(): Promise<ISLAConfiguration[]>;
  findByCategory(categoryId: string, priority: SLAPriorityLevel): Promise<ISLAConfiguration | null>;
  calculateDeadline(categoryId: string, priority: SLAPriorityLevel, startDate?: Date): Date;
}

// Response interface for API
export interface SLAConfigurationResponse {
  id: string;
  name: string;
  description?: string;
  is_default: boolean;
  is_active: boolean;
  sla_rules: Array<{
    complaint_category: {
      id: string;
      category_name: string;
    };
    priority: SLAPriorityLevel;
    response_time_hours: number;
    resolution_time_hours: number;
    working_hours_only: boolean;
    description?: string;
  }>;
  escalation_rules: IEscalationRule[];
  working_hours: {
    start: string;
    end: string;
    working_days: number[];
    timezone: string;
  };
  warning_thresholds: {
    first_warning: number;
    second_warning: number;
    critical_warning: number;
  };
  created_at: string;
  updated_at: string;
}
