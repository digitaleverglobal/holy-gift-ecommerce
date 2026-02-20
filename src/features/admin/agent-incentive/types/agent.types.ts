import mongoose, { Document } from "mongoose";

// Agent Types
export type AgentType = "CS" | "TS";
export type AgentStatus = "active" | "inactive";
export type IncentiveType = "percentage" | "flat";
export type ReportStatus = "draft" | "finalized" | "paid";

// Agent Configuration Interface
export interface IAgentConfig extends Document {
  _id: mongoose.Types.ObjectId;
  config_name: string;
  agent_type: AgentType;
  monthly_target: {
    confirmed_orders: number;
    sales_amount: number;
  };
  incentive: {
    type: IncentiveType;
    value: number;
  };
  return_limit: {
    max_percentage: number;
    penalty_per_parcel: number;
  };
  shipping_deduction_per_order: number;
  status: AgentStatus;
  createdAt: Date;
  updatedAt: Date;
}

// Agent Role History Interface
export interface IAgentRoleHistory extends Document {
  _id: mongoose.Types.ObjectId;
  admin_id: mongoose.Types.ObjectId;
  agent_type: AgentType;
  config_id?: mongoose.Types.ObjectId; // Reference to selected configuration
  start_date: Date;
  end_date: Date | null;
  changed_by: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// CS Metrics Interface
export interface ICSMetrics {
  confirmed_orders: number;
  cross_sell_count: number;
  cross_sell_amount: number;
  return_count: number;
  return_percentage: number;
  incentive_earned: number;
  penalty_deducted: number;
  net_cs_incentive: number;
}

// TS Metrics Interface
export interface ITSMetrics {
  confirmed_orders: number;
  upsell_count: number;
  upsell_amount: number;
  return_count: number;
  return_percentage: number;
  shipping_deduction: number;
  incentive_earned: number;
  penalty_deducted: number;
  net_ts_incentive: number;
}

// Monthly Incentive Report Interface
export interface IMonthlyIncentiveReport extends Document {
  _id: mongoose.Types.ObjectId;
  admin_id: mongoose.Types.ObjectId;
  month: number;
  year: number;
  cs_days_worked: number;
  ts_days_worked: number;
  cs_metrics: ICSMetrics;
  ts_metrics: ITSMetrics;
  basic_salary: number;
  total_incentive: number;
  total_penalty: number;
  total_shipping_deduction: number;
  net_payable: number;
  status: ReportStatus;
  finalized_at?: Date;
  finalized_by?: mongoose.Types.ObjectId;
  paid_at?: Date;
  paid_by?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// API Response Types
export interface AgentConfigResponse {
  success: boolean;
  data: {
    config: IAgentConfig;
  };
  message?: string;
}

export interface AgentConfigListResponse {
  success: boolean;
  data: {
    configs: IAgentConfig[];
    total: number;
  };
  message?: string;
}

export interface RoleHistoryResponse {
  success: boolean;
  data: {
    history: IAgentRoleHistory[];
  };
  message?: string;
}

export interface MonthlyReportResponse {
  success: boolean;
  data: {
    report: IMonthlyIncentiveReport;
  };
  message?: string;
}
