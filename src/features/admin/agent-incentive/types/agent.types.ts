import mongoose, { Document } from "mongoose";

// Agent Types
export type AgentType = "CS" | "TS";
export type AgentStatus = "active" | "inactive";
export type IncentiveType = "percentage" | "flat";
export type ReportStatus = "draft" | "finalized" | "paid";

// Agent Configuration Interface (Frontend - with serialized IDs)
export interface IAgentConfig {
  _id: string;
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

// Calculation Breakdown Interfaces
export interface ICalculationBreakdown {
  step: number;
  description: string;
  calculation?: string;
  result: string | number;
}

// CS Metrics Interface
export interface ICSMetrics {
  confirmed_orders: number;
  cross_sell_count: number;
  cross_sell_amount: number;
  return_count: number;
  return_percentage: number;
  shipping_deduction: number;
  incentive_earned: number;
  penalty_deducted: number;
  net_cs_incentive: number;
  breakdown?: ICalculationBreakdown[];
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
  breakdown?: ICalculationBreakdown[];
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
export interface Admin {
  _id: string;
  name: string;
  email: string;
  agent_status?: string;
  current_agent_type?: string;
  basic_salary?: number;
}

// Manual Incentive History (Frontend)
export interface ManualIncentiveEntryItem {
  date_from: string;
  date_to: string;
  config_id: string;
  config_snapshot: {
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
  };
  manual_data: {
    total_orders: number;
    total_sales_amount: number;
    return_count: number;
  };
  calculated_result: {
    return_percentage: number;
    incentive_earned: number;
    penalty_deducted: number;
    shipping_deduction: number;
    net_incentive: number;
    breakdown: ICalculationBreakdown[];
  };
}

export interface ManualIncentiveHistoryItem {
  _id: string;
  admin_id: { _id: string; name?: string; email?: string } | string;
  created_by: { _id: string; name?: string; email?: string } | string;
  date_from: string;
  date_to: string;
  basic_salary: number;
  entries: ManualIncentiveEntryItem[];
  summary: {
    total_incentive_earned: number;
    total_penalty: number;
    total_shipping_deduction: number;
    total_net_incentive: number;
    gross_pay: number;
  };
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyReport {
  _id: string;
  admin_id: { _id: string; name?: string; email?: string } | string;
  month: number;
  year: number;
  cs_metrics: {
    total_sales: number;
    total_revenue: number;
    total_returns: number;
    return_percentage: number;
    eligible_sales: number;
    shipping_deduction: number;
    incentive_amount: number;
    penalty_amount: number;
    net_incentive: number;
    breakdown?: Array<{
      step: number;
      description: string;
      calculation?: string;
      result: string | number;
    }>;
  };
  ts_metrics: {
    total_sales: number;
    total_revenue: number;
    total_returns: number;
    return_percentage: number;
    basic_salary: number;
    incentive_amount: number;
    shipping_deduction: number;
    penalty_amount: number;
    total_salary_with_incentive: number;
    breakdown?: Array<{
      step: number;
      description: string;
      calculation?: string;
      result: string | number;
    }>;
  };
  cs_days_worked: number;
  ts_days_worked: number;
  basic_salary: number;
  total_incentive: number;
  net_payable: number;
  status: string;
}
