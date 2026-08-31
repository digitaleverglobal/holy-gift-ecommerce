/**
 * ═══════════════════════════════════════════════════════════════
 * ESCALATION CHAIN TYPES
 * ═══════════════════════════════════════════════════════════════
 */

import mongoose, { type Document, Model } from "mongoose";

// ============================================================================
// ESCALATION LEVEL TYPES
// ============================================================================

/**
 * Single escalation level within a chain
 */
export interface IEscalationLevel {
  level: number; // 1, 2, or 3
  name: string; // Display name (e.g., "Team Lead", "Manager")
  assigned_to: mongoose.Types.ObjectId; // Reference to Admins
  email: string; // Email for notifications
  auto_notify_hours: number; // Hours before SLA to auto-notify
  sla_response_hours: number; // Expected response time
}

/**
 * Escalation level in response format (populated)
 */
export interface EscalationLevelResponse {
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
}

// ============================================================================
// ESCALATION CHAIN TYPES
// ============================================================================

/**
 * Main Escalation Chain interface
 */
export interface IEscalationChain extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  description?: string;
  team: mongoose.Types.ObjectId; // Ref: ComplaintTeam
  levels: IEscalationLevel[];
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

/**
 * Escalation Chain response format (with populated fields)
 */
export interface EscalationChainResponse {
  id: string;
  name: string;
  description?: string;
  team: {
    id: string;
    team_name: string;
    team_code: string;
  } | string;
  levels: EscalationLevelResponse[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Escalation target for a specific level (returned by getEscalationTarget)
 */
export interface EscalationTarget {
  level: number;
  name: string;
  assigned_to: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
  email: string;
  auto_notify_hours: number;
  sla_response_hours: number;
}

// ============================================================================
// MODEL INTERFACE
// ============================================================================

export interface IEscalationChainModel extends Model<IEscalationChain> {
  findByTeam(teamId: string): Promise<IEscalationChain | null>;
  findAllWithFilters(filters: {
    team_id?: string;
    is_active?: boolean;
  }): Promise<IEscalationChain[]>;
  getEscalationTarget(
    teamId: string,
    targetLevel: number
  ): Promise<EscalationTarget | null>;
}

// ============================================================================
// FORM TYPES
// ============================================================================

/**
 * Form data for creating an escalation chain
 */
export interface CreateEscalationChainForm {
  name: string;
  description?: string;
  team: string;
  levels: {
    level: number;
    name: string;
    assigned_to: string;
    email: string;
    auto_notify_hours: number;
    sla_response_hours: number;
  }[];
  is_active?: boolean;
}

/**
 * Form data for updating an escalation chain
 */
export interface UpdateEscalationChainForm {
  name?: string;
  description?: string;
  levels?: {
    level: number;
    name: string;
    assigned_to: string;
    email: string;
    auto_notify_hours: number;
    sla_response_hours: number;
  }[];
  is_active?: boolean;
}
