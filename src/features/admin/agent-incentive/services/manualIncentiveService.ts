import { Types } from "mongoose";
import {
  ManualIncentiveHistoryModel,
  IManualIncentiveHistory,
  IManualIncentiveEntry,
} from "../schema/manualIncentiveHistory.schema";
import { AgentConfigModel } from "../schema/agentConfig.schema";
import { AdminModel } from "@/database/models";
import {
  calculateCSIncentive,
  calculateTSIncentive,
  calculateReturnPenalty,
  calculateReturnPercentage,
  calculateShippingDeduction,
} from "../lib/calculations";
import { IAgentConfig } from "../types/agent.types";

// ---------- Input types ----------

interface EntryInput {
  date_from: string;
  date_to: string;
  config_id: string;
  total_orders: number;
  total_sales_amount: number;
  return_count: number;
}

interface MultiConfigInput {
  admin_id: string;
  created_by: string;
  date_from: string;
  date_to: string;
  basic_salary: number;
  entries: EntryInput[];
  note?: string;
}

// ---------- Result types ----------

interface EntryCalculationResult {
  return_percentage: number;
  incentive_earned: number;
  penalty_deducted: number;
  shipping_deduction: number;
  net_incentive: number;
  breakdown: Array<{
    step: number;
    description: string;
    calculation?: string;
    result: string | number;
  }>;
}

interface MultiConfigCalculationResult {
  entries: Array<{
    date_from: string;
    date_to: string;
    config_id: string;
    config_snapshot: IAgentConfig;
    manual_data: {
      total_orders: number;
      total_sales_amount: number;
      return_count: number;
    };
    calculated_result: EntryCalculationResult;
  }>;
  summary: {
    total_incentive_earned: number;
    total_penalty: number;
    total_shipping_deduction: number;
    total_net_incentive: number;
    gross_pay: number;
  };
}

/**
 * Calculate incentive for a single config entry (no basic salary - that's at report level)
 */
export function calculateEntryIncentive(
  config: IAgentConfig,
  totalOrders: number,
  totalSalesAmount: number,
  returnCount: number,
): EntryCalculationResult {
  const returnPercentage = calculateReturnPercentage(totalOrders, returnCount);
  const incentiveValue = config.incentive.value;
  const maxReturnPercentage = config.return_limit.max_percentage;

  // Build breakdown
  const breakdown: EntryCalculationResult["breakdown"] = [];

  breakdown.push({
    step: 1,
    description: "Total Confirmed Orders",
    result: totalOrders,
  });
  breakdown.push({
    step: 2,
    description: "Total Sales Amount",
    result: `৳${totalSalesAmount.toLocaleString()}`,
  });

  if (config.agent_type === "CS") {
    // NEW CS Formula: (Total Amount × Incentive %) - (Excess Return Orders × 100)
    const netCSIncentive = calculateCSIncentive(
      config,
      totalOrders,
      totalSalesAmount,
      returnCount,
    );
    const grossIncentive = (totalSalesAmount * incentiveValue) / 100;
    const deduction = grossIncentive - netCSIncentive;

    breakdown.push({
      step: 3,
      description: `Gross Incentive (${incentiveValue}% on total sales)`,
      calculation: `৳${totalSalesAmount.toLocaleString()} × ${incentiveValue}%`,
      result: `৳${grossIncentive.toLocaleString()}`,
    });

    breakdown.push({
      step: 4,
      description: "Return Count",
      result: returnCount,
    });

    breakdown.push({
      step: 5,
      description: "Return Percentage",
      calculation: totalOrders > 0 ? `(${returnCount} / ${totalOrders}) × 100` : "N/A",
      result: `${returnPercentage.toFixed(2)}%`,
    });

    if (returnPercentage > maxReturnPercentage) {
      const excessPct = Number((returnPercentage - maxReturnPercentage).toFixed(2));
      const excessOrders = Math.ceil((excessPct / 100) * totalOrders);
      const totalDeduction = excessOrders * 100;

      breakdown.push({
        step: 6,
        description: "Return Limit",
        result: `${maxReturnPercentage}%`,
      });

      breakdown.push({
        step: 7,
        description: "Excess Return %",
        calculation: `${returnPercentage.toFixed(2)}% - ${maxReturnPercentage}%`,
        result: `${excessPct}%`,
      });

      breakdown.push({
        step: 8,
        description: "Excess Return Orders",
        calculation: `⌈(${excessPct}% / 100) × ${totalOrders}⌉`,
        result: excessOrders,
      });

      breakdown.push({
        step: 9,
        description: `Deduction (৳100 × ${excessOrders} excess)`,
        calculation: `100 × ${excessOrders}`,
        result: `-৳${totalDeduction.toLocaleString()}`,
      });
    } else {
      breakdown.push({
        step: 6,
        description: "Return Limit",
        result: `${maxReturnPercentage}%`,
      });
      breakdown.push({
        step: 7,
        description: "Excess Return",
        result: `0% (within ${maxReturnPercentage}% limit)`,
      });
      breakdown.push({
        step: 8,
        description: "Deduction",
        result: `৳0 (no excess returns)`,
      });
    }

    breakdown.push({
      step: breakdown.length + 1,
      description: "Net Incentive",
      calculation: `৳${grossIncentive.toLocaleString()} - ৳${deduction.toLocaleString()}`,
      result: `৳${netCSIncentive.toLocaleString()}`,
    });

    return {
      return_percentage: returnPercentage,
      incentive_earned: grossIncentive,
      penalty_deducted: deduction,
      shipping_deduction: 0,
      net_incentive: netCSIncentive,
      breakdown,
    };
  } else {
    // TS: Keep existing target-based logic
    const incentiveEarned = calculateTSIncentive(config, totalOrders, totalSalesAmount);

    const penaltyDeducted = calculateReturnPenalty(
      config,
      totalOrders,
      returnCount,
    );
    const shippingDeduction = calculateShippingDeduction(
      config,
      totalOrders,
      returnCount,
    );
    const netIncentive = incentiveEarned - penaltyDeducted - shippingDeduction;

    const targetOrders = config.monthly_target.confirmed_orders;
    const targetSalesAmount = config.monthly_target.sales_amount;

    if (targetOrders > 0) {
      breakdown.push({
        step: 3,
        description: "Target Orders",
        result: targetOrders,
      });
      const extraOrders = Math.max(0, totalOrders - targetOrders);
      breakdown.push({
        step: 4,
        description: "Extra Orders (above target)",
        calculation: `${totalOrders} - ${targetOrders}`,
        result: extraOrders,
      });
    } else if (targetSalesAmount > 0) {
      breakdown.push({
        step: 3,
        description: "Target Sales Amount",
        result: `৳${targetSalesAmount.toLocaleString()}`,
      });
      const extraAmount = Math.max(0, totalSalesAmount - targetSalesAmount);
      breakdown.push({
        step: 4,
        description: "Extra Sales Amount",
        calculation: `৳${totalSalesAmount.toLocaleString()} - ৳${targetSalesAmount.toLocaleString()}`,
        result: `৳${extraAmount.toLocaleString()}`,
      });
    }

    const incentiveStep = breakdown.length + 1;
    breakdown.push({
      step: incentiveStep,
      description: `Incentive (${incentiveValue}% on extra sales)`,
      calculation: `...`,
      result: `৳${incentiveEarned.toLocaleString()}`,
    });

    breakdown.push({
      step: breakdown.length + 1,
      description: "Return Count",
      result: returnCount,
    });
    breakdown.push({
      step: breakdown.length + 1,
      description: "Return Percentage",
      calculation: totalOrders > 0 ? `(${returnCount} / ${totalOrders}) × 100` : "N/A",
      result: `${returnPercentage.toFixed(2)}%`,
    });

    if (returnPercentage > config.return_limit.max_percentage) {
      const excessPct = Number((returnPercentage - config.return_limit.max_percentage).toFixed(2));
      const excessOrders = Math.ceil((excessPct / 100) * totalOrders);

      breakdown.push({
        step: breakdown.length + 1,
        description: `Excess Return % (above ${config.return_limit.max_percentage}% limit)`,
        calculation: `${returnPercentage.toFixed(2)}% - ${config.return_limit.max_percentage}%`,
        result: `${excessPct}%`,
      });
      breakdown.push({
        step: breakdown.length + 1,
        description: `Shipping Deduction (৳${config.shipping_deduction_per_order} × ${excessOrders} excess)`,
        calculation: `৳${config.shipping_deduction_per_order} × ${excessOrders}`,
        result: `-৳${shippingDeduction.toLocaleString()}`,
      });
      breakdown.push({
        step: breakdown.length + 1,
        description: `Penalty (৳${config.return_limit.penalty_per_parcel} × ${excessOrders} excess)`,
        calculation: `৳${config.return_limit.penalty_per_parcel} × ${excessOrders}`,
        result: `-৳${penaltyDeducted.toLocaleString()}`,
      });
    } else {
      breakdown.push({
        step: breakdown.length + 1,
        description: "Shipping Deduction",
        result: `৳0 (within ${config.return_limit.max_percentage}% limit)`,
      });
      breakdown.push({
        step: breakdown.length + 1,
        description: "Penalty",
        result: `৳0 (within ${config.return_limit.max_percentage}% limit)`,
      });
    }

    breakdown.push({
      step: breakdown.length + 1,
      description: "Net Incentive",
      calculation: `৳${incentiveEarned.toLocaleString()} - ৳${shippingDeduction.toLocaleString()} - ৳${penaltyDeducted.toLocaleString()}`,
      result: `৳${netIncentive.toLocaleString()}`,
    });

    return {
      return_percentage: returnPercentage,
      incentive_earned: incentiveEarned,
      penalty_deducted: penaltyDeducted,
      shipping_deduction: shippingDeduction,
      net_incentive: netIncentive,
      breakdown,
    };
  }
}

/**
 * Validate that no two entries have overlapping date ranges
 */
function validateNoOverlap(entries: EntryInput[]): void {
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = {
        from: new Date(entries[i].date_from),
        to: new Date(entries[i].date_to),
      };
      const b = {
        from: new Date(entries[j].date_from),
        to: new Date(entries[j].date_to),
      };
      if (a.from <= b.to && b.from <= a.to) {
        throw new Error(
          `Date ranges overlap between entry ${i + 1} and entry ${j + 1}`,
        );
      }
    }
  }
}

/**
 * Calculate multi-config incentive (preview)
 */
export async function calculateMultiConfigIncentive(
  entries: EntryInput[],
  basicSalary: number,
): Promise<MultiConfigCalculationResult> {
  if (entries.length === 0) throw new Error("At least one entry is required");
  validateNoOverlap(entries);

  // Fetch all configs in one query
  const configIds = [...new Set(entries.map((e) => e.config_id))];
  const configs = await AgentConfigModel.find({
    _id: { $in: configIds.map((id) => new Types.ObjectId(id)) },
  }).lean<IAgentConfig[]>();

  const configMap = new Map(configs.map((c) => [String(c._id), c]));

  const calculatedEntries: MultiConfigCalculationResult["entries"] = [];
  let totalIncentiveEarned = 0;
  let totalPenalty = 0;
  let totalShippingDeduction = 0;
  let totalNetIncentive = 0;

  for (const entry of entries) {
    const config = configMap.get(entry.config_id);
    if (!config) throw new Error(`Config not found: ${entry.config_id}`);

    const result = calculateEntryIncentive(
      config,
      entry.total_orders,
      entry.total_sales_amount,
      entry.return_count,
    );

    calculatedEntries.push({
      date_from: entry.date_from,
      date_to: entry.date_to,
      config_id: entry.config_id,
      config_snapshot: config,
      manual_data: {
        total_orders: entry.total_orders,
        total_sales_amount: entry.total_sales_amount,
        return_count: entry.return_count,
      },
      calculated_result: result,
    });

    totalIncentiveEarned += result.incentive_earned;
    totalPenalty += result.penalty_deducted;
    totalShippingDeduction += result.shipping_deduction;
    totalNetIncentive += result.net_incentive;
  }

  const grossPay = basicSalary + totalNetIncentive;

  return {
    entries: calculatedEntries,
    summary: {
      total_incentive_earned: totalIncentiveEarned,
      total_penalty: totalPenalty,
      total_shipping_deduction: totalShippingDeduction,
      total_net_incentive: totalNetIncentive,
      gross_pay: grossPay,
    },
  };
}

/**
 * Save a multi-config manual incentive report to DB
 */
export async function saveManualIncentiveHistory(
  input: MultiConfigInput,
): Promise<IManualIncentiveHistory> {
  // Validate agent exists
  const admin = await AdminModel.findById(input.admin_id).select("name email");
  if (!admin) throw new Error("Agent not found");

  // Calculate all entries
  const result = await calculateMultiConfigIncentive(
    input.entries,
    input.basic_salary,
  );

  // Build entries for DB
  const dbEntries: Partial<IManualIncentiveEntry>[] = result.entries.map(
    (e) => ({
      date_from: new Date(e.date_from),
      date_to: new Date(e.date_to),
      config_id: new Types.ObjectId(e.config_id),
      config_snapshot: {
        config_name: e.config_snapshot.config_name,
        agent_type: e.config_snapshot.agent_type,
        monthly_target: e.config_snapshot.monthly_target,
        incentive: e.config_snapshot.incentive,
        return_limit: e.config_snapshot.return_limit,
        shipping_deduction_per_order:
          e.config_snapshot.shipping_deduction_per_order,
      },
      manual_data: e.manual_data,
      calculated_result: e.calculated_result,
    }),
  );

  const history = await ManualIncentiveHistoryModel.create({
    admin_id: new Types.ObjectId(input.admin_id),
    created_by: new Types.ObjectId(input.created_by),
    date_from: new Date(input.date_from),
    date_to: new Date(input.date_to),
    basic_salary: input.basic_salary,
    entries: dbEntries,
    summary: result.summary,
    note: input.note || "",
  });

  return history;
}

/**
 * Get all manual incentive history with pagination
 */
export async function getManualIncentiveHistory(options?: {
  admin_id?: string;
  page?: number;
  limit?: number;
}): Promise<{ items: IManualIncentiveHistory[]; total: number }> {
  const page = options?.page || 1;
  const limit = options?.limit || 20;
  const query: any = {};

  if (options?.admin_id) {
    query.admin_id = new Types.ObjectId(options.admin_id);
  }

  const [items, total] = await Promise.all([
    ManualIncentiveHistoryModel.find(query)
      .populate("admin_id", "name email")
      .populate("created_by", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean<IManualIncentiveHistory[]>(),
    ManualIncentiveHistoryModel.countDocuments(query),
  ]);

  return { items, total };
}

/**
 * Get single manual incentive history by ID
 */
export async function getManualIncentiveById(
  id: string,
): Promise<IManualIncentiveHistory | null> {
  return ManualIncentiveHistoryModel.findById(id)
    .populate("admin_id", "name email")
    .populate("created_by", "name email")
    .lean<IManualIncentiveHistory>();
}

/**
 * Delete manual incentive history by ID
 */
export async function deleteManualIncentiveHistory(
  id: string,
): Promise<boolean> {
  const result = await ManualIncentiveHistoryModel.findByIdAndDelete(id);
  return result !== null;
}
