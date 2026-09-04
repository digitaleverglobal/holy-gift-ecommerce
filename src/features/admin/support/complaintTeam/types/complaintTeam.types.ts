import mongoose, { type Document, Model } from "mongoose";

// Team member role within a complaint team
export type TeamMemberRole = "agent" | "senior_agent";

// Team specialization categories
export type TeamSpecialization =
  | "general"
  | "billing"
  | "technical"
  | "shipping"
  | "product"
  | "refund"
  | "other";

// Team status
export type TeamStatus = "active" | "inactive";

// Interface for team member
export interface ITeamMember {
  agent: mongoose.Types.ObjectId; // Reference to Admins
  role_in_team: TeamMemberRole;
  joined_at: Date;
  active: boolean;
}

// Interface for SLA configuration
export interface ISLAConfig {
  critical_hours: number; // SLA for critical priority (default: 4 hours)
  urgent_hours: number; // SLA for urgent priority (default: 24 hours)
  normal_hours: number; // SLA for normal priority (default: 72 hours)
}

// Interface for escalation configuration
export interface IEscalationConfig {
  level_1_hours: number; // Hours before escalation to team lead (default: 50% of SLA)
  level_2_hours: number; // Hours before escalation to manager (default: 75% of SLA)
  level_3_hours: number; // Hours before escalation to director (default: 90% of SLA)
  auto_escalate: boolean; // Whether to automatically escalate when SLA breached
}

// Main ComplaintTeam interface
export interface IComplaintTeam extends Document {
  _id: mongoose.Types.ObjectId;
  team_name: string;
  team_code: string; // e.g., TEAM-CS, TEAM-BILLING
  team_description?: string;
  team_leader: mongoose.Types.ObjectId; // Reference to Admins
  team_members: ITeamMember[];
  team_specialization: TeamSpecialization;

  // SLA configuration for this team
  sla_config: ISLAConfig;

  // Escalation configuration
  escalation_config: IEscalationConfig;

  // 🆕 NEW: Escalation chain reference
  escalation_chain?: mongoose.Types.ObjectId;

  // Metadata
  status: TeamStatus;
  created_at: Date;
  updated_at: Date;

  // Virtuals
  active_members_count?: number;
  total_complaints?: number;
  open_complaints?: number;
}

// Model interface with static methods
export interface IComplaintTeamModel extends Model<IComplaintTeam> {
  findByTeamCode(teamCode: string): Promise<IComplaintTeam | null>;
  findActiveTeams(): Promise<IComplaintTeam[]>;
  findBySpecialization(specialization: TeamSpecialization): Promise<IComplaintTeam[]>;
  findTeamForMember(agentId: string): Promise<IComplaintTeam[]>;
  addMember(teamId: string, agentId: string, role: TeamMemberRole): Promise<IComplaintTeam | null>;
  removeMember(teamId: string, agentId: string): Promise<IComplaintTeam | null>;
  isMemberActive(teamId: string, agentId: string): Promise<boolean>;
}

// Response interface for API
export interface ComplaintTeamResponse {
  id: string;
  team_name: string;
  team_code: string;
  team_description?: string;
  team_leader: {
    id: string;
    name: string;
    email: string;
  };
  team_members: Array<{
    agent: {
      id: string;
      name: string;
      email: string;
    };
    role_in_team: TeamMemberRole;
    joined_at: string;
    active: boolean;
  }>;
  team_specialization: TeamSpecialization;
  sla_config: ISLAConfig;
  escalation_config: IEscalationConfig;
  status: TeamStatus;
  active_members_count?: number;
  created_at: string;
  updated_at: string;
}

// Team performance metrics
export interface ITeamPerformance {
  team_id: string;
  team_name: string;
  total_complaints: number;
  open_complaints: number;
  resolved_complaints: number;
  escalated_complaints: number;
  sla_breached: number;
  average_resolution_time_hours: number;
  sla_compliance_rate: number; // Percentage
  current_period: {
    start: Date;
    end: Date;
  };
}
