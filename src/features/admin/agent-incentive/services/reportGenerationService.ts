import mongoose, { Types } from "mongoose";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import {
  MonthlyIncentiveReportModel,
  AgentRoleHistoryModel,
  AgentConfigModel,
  AdminModel,
} from "@/database/models";
import {
  calculateCSMetrics,
  calculateTSMetrics,
  countDaysInRange,
} from "../lib/calculations";
import {
  IMonthlyIncentiveReport,
  ICSMetrics,
  ITSMetrics,
  IAgentConfig,
  IAgentRoleHistory,
} from "../types/agent.types";
import {
  calculateDaysWorked,
  calculateDaysWorkedInRange,
  getRoleHistoryForPeriod,
} from "./roleHistoryService";
import { getDefaultConfigByType } from "./agentConfigService";

/**
 * Generate monthly incentive report for a specific agent
 */
export async function generateMonthlyReport(
  adminId: string,
  month: number,
  year: number,
): Promise<IMonthlyIncentiveReport> {
  try {
    const adminObjectId = new Types.ObjectId(adminId);

    // Get agent's current type and basic salary
    const admin = await AdminModel.findById(adminObjectId).select(
      "current_agent_type basic_salary",
    );
    if (!admin) {
      throw new Error("Agent not found");
    }

    // Get days worked in each role
    const { csDays, tsDays } = await calculateDaysWorked(adminId, month, year);

    // Fetch appropriate configs based on role history
    let csConfig: IAgentConfig | null = null;
    let tsConfig: IAgentConfig | null = null;

    if (csDays > 0) {
      // Get CS role history entry for this month to find assigned config
      const csRoleHistory = await AgentRoleHistoryModel.findOne({
        admin_id: adminObjectId,
        agent_type: "CS",
        start_date: { $lte: new Date(year, month, 0) }, // Before end of month
        $or: [
          { end_date: null },
          { end_date: { $gte: new Date(year, month - 1, 1) } }, // After start of month
        ],
      })
        .populate("config_id")
        .lean();

      if (csRoleHistory && (csRoleHistory as any).config_id) {
        csConfig = (csRoleHistory as any).config_id as IAgentConfig;
      } else {
        // Fallback to default config if no specific config assigned
        csConfig = await getDefaultConfigByType("CS");
      }
    }

    if (tsDays > 0) {
      // Get TS role history entry for this month to find assigned config
      const tsRoleHistory = await AgentRoleHistoryModel.findOne({
        admin_id: adminObjectId,
        agent_type: "TS",
        start_date: { $lte: new Date(year, month, 0) }, // Before end of month
        $or: [
          { end_date: null },
          { end_date: { $gte: new Date(year, month - 1, 1) } }, // After start of month
        ],
      })
        .populate("config_id")
        .lean();

      if (tsRoleHistory && (tsRoleHistory as any).config_id) {
        tsConfig = (tsRoleHistory as any).config_id as IAgentConfig;
      } else {
        // Fallback to default config if no specific config assigned
        tsConfig = await getDefaultConfigByType("TS");
      }
    }

    // Calculate date range for the month
    const startDate = new Date(year, month - 1, 1); // month is 1-indexed
    const endDate = new Date(year, month, 0, 23, 59, 59, 999); // Last day of month

    // Fetch role history for this month
    const roleHistory = await getRoleHistoryForPeriod(
      adminId,
      startDate,
      endDate,
    );

    // Get CS and TS role periods
    const csRoles = roleHistory.filter((role) => role.agent_type === "CS");
    const tsRoles = roleHistory.filter((role) => role.agent_type === "TS");

    // Fetch ALL orders for the month (we'll filter by role dates in-memory)
    // Only delivered or completed orders count for incentive calculation
    const allOrders = await OrderModel.find({
      assigned_to: adminObjectId,
      createdAt: { $gte: startDate, $lte: endDate },
      order_status: { $in: ["delivered", "completed", "returned"] }, // Only delivered/completed/returned orders
    })
      .select(
        "grand_total order_status createdAt sale_type has_additional_products additional_products_amount shipping_charge",
      )
      .lean();

    // Helper function to check if order date falls within role periods
    const isOrderInRolePeriod = (
      orderDate: Date,
      roles: IAgentRoleHistory[],
    ): boolean => {
      return roles.some((role) => {
        const roleStart = role.start_date;
        const roleEnd = role.end_date || endDate; // Use month end if role is still active
        return orderDate >= roleStart && orderDate <= roleEnd;
      });
    };

    // Filter CS sales (sale_type = "cs_sell", within CS role period, delivered/completed only)
    const csSales = allOrders.filter(
      (order: any) =>
        order.sale_type === "cs_sell" &&
        (order.order_status === "delivered" || order.order_status === "completed") &&
        isOrderInRolePeriod(new Date(order.createdAt), csRoles),
    );

    // Filter TS sales (sale_type = "ts_sell", within TS role period, delivered/completed only)
    const tsSales = allOrders.filter(
      (order: any) =>
        order.sale_type === "ts_sell" &&
        (order.order_status === "delivered" || order.order_status === "completed") &&
        isOrderInRolePeriod(new Date(order.createdAt), tsRoles),
    );

    // Count CS returns (within CS role period)
    const csReturns = allOrders.filter(
      (order: any) =>
        order.sale_type === "cs_sell" &&
        order.order_status === "returned" &&
        isOrderInRolePeriod(new Date(order.createdAt), csRoles),
    ).length;

    // Count TS returns (within TS role period)
    const tsReturns = allOrders.filter(
      (order: any) =>
        order.sale_type === "ts_sell" &&
        order.order_status === "returned" &&
        isOrderInRolePeriod(new Date(order.createdAt), tsRoles),
    ).length;

    // Calculate CS cross-sell amount (excluding shipping charge)
    // If has_additional_products = true, use additional_products_amount
    // Otherwise, use grand_total - shipping_charge (for pure CS sells)
    const csCrossSellAmount = csSales.reduce((sum, order: any) => {
      if (order.has_additional_products && order.additional_products_amount) {
        // Additional products amount already excludes shipping
        return sum + order.additional_products_amount;
      }
      // For pure CS sells, subtract shipping charge from grand_total
      const orderValue =
        (order.grand_total || 0) - (order.shipping_charge || 0);
      return sum + Math.max(0, orderValue); // Ensure non-negative
    }, 0);

    // Calculate TS sales amount (excluding shipping charge)
    // Order value = grand_total - shipping_charge
    const tsSalesAmount = tsSales.reduce((sum, order: any) => {
      const orderValue =
        (order.grand_total || 0) - (order.shipping_charge || 0);
      return sum + Math.max(0, orderValue); // Ensure non-negative
    }, 0);

    // Calculate CS metrics
    const csMetrics = csConfig
      ? calculateCSMetrics(
          csConfig,
          csSales.length,
          csSales.length,
          csCrossSellAmount,
          csReturns,
        )
      : {
          confirmed_orders: 0,
          cross_sell_count: 0,
          cross_sell_amount: 0,
          return_count: 0,
          return_percentage: 0,
          shipping_deduction: 0,
          incentive_earned: 0,
          penalty_deducted: 0,
          net_cs_incentive: 0,
          breakdown: [],
        };

    // Calculate TS metrics
    const tsMetrics = tsConfig
      ? calculateTSMetrics(
          tsConfig,
          tsSales.length,
          tsSales.length,
          tsSalesAmount, // Use calculated amount without shipping
          tsReturns,
        )
      : {
          confirmed_orders: 0,
          upsell_count: 0,
          upsell_amount: 0,
          return_count: 0,
          return_percentage: 0,
          shipping_deduction: 0,
          incentive_earned: 0,
          penalty_deducted: 0,
          net_ts_incentive: 0,
          breakdown: [],
        };

    // Create or update the monthly report
    const report = await MonthlyIncentiveReportModel.findOneAndUpdate(
      {
        admin_id: adminObjectId,
        month,
        year,
      },
      {
        admin_id: adminObjectId,
        month,
        year,
        cs_metrics: {
          // Map to frontend expected field names
          total_sales: csMetrics.confirmed_orders,
          total_revenue: csMetrics.cross_sell_amount,
          total_returns: csMetrics.return_count,
          return_percentage: csMetrics.return_percentage,
          eligible_sales: csMetrics.confirmed_orders - csMetrics.return_count,
          shipping_deduction: csMetrics.shipping_deduction,
          incentive_amount: csMetrics.incentive_earned,
          penalty_amount: csMetrics.penalty_deducted,
          net_incentive: csMetrics.net_cs_incentive,
          breakdown: csMetrics.breakdown || [],
        },
        ts_metrics: {
          // Map to frontend expected field names
          total_sales: tsMetrics.confirmed_orders,
          total_revenue: tsMetrics.upsell_amount,
          total_returns: tsMetrics.return_count,
          return_percentage: tsMetrics.return_percentage,
          basic_salary: admin.basic_salary || 0, // Full monthly salary (no pro-rate)
          incentive_amount: tsMetrics.incentive_earned,
          shipping_deduction: tsMetrics.shipping_deduction,
          penalty_amount: tsMetrics.penalty_deducted,
          total_salary_with_incentive:
            (admin.basic_salary || 0) + tsMetrics.net_ts_incentive,
          breakdown: tsMetrics.breakdown || [],
        },
        cs_days_worked: csDays,
        ts_days_worked: tsDays,
        basic_salary: admin.basic_salary || 0, // Full monthly salary (no pro-rate)
        total_incentive:
          csMetrics.net_cs_incentive + tsMetrics.net_ts_incentive,
        total_penalty: csMetrics.penalty_deducted + tsMetrics.penalty_deducted,
        total_shipping_deduction:
          csMetrics.shipping_deduction + tsMetrics.shipping_deduction,
        net_payable:
          (admin.basic_salary || 0) +
          csMetrics.net_cs_incentive +
          tsMetrics.net_ts_incentive,
        status: "finalized",
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      },
    ).lean<IMonthlyIncentiveReport>();

    if (!report) {
      throw new Error("Failed to create/update report");
    }

    return report;
  } catch (error) {
    console.error("Error generating monthly report:", error);
    throw error;
  }
}

/**
 * Generate reports for all active agents for a specific month
 */
export async function generateBulkMonthlyReports(
  month: number,
  year: number,
): Promise<IMonthlyIncentiveReport[]> {
  try {
    // Get all active agents (admins with agent_status = 'active')
    const activeAgents = await AdminModel.find({
      agent_status: "active",
    })
      .select("_id")
      .lean<Array<{ _id: any }>>();

    const reports: IMonthlyIncentiveReport[] = [];

    // Generate report for each agent
    for (const agent of activeAgents) {
      try {
        const report = await generateMonthlyReport(
          agent._id.toString(),
          month,
          year,
        );
        reports.push(report);
      } catch (error) {
        console.error(`Error generating report for agent ${agent._id}:`, error);
        // Continue with next agent
      }
    }

    return reports;
  } catch (error) {
    console.error("Error generating bulk reports:", error);
    throw error;
  }
}

/**
 * Generate date-range incentive report for a specific agent (in-memory, not persisted)
 */
export async function generateDateRangeReport(
  adminId: string,
  fromDate: Date,
  toDate: Date,
) {
  try {
    const adminObjectId = new Types.ObjectId(adminId);

    const admin = await AdminModel.findById(adminObjectId).select(
      "name email current_agent_type basic_salary",
    );
    if (!admin) {
      throw new Error("Agent not found");
    }

    const { csDays, tsDays } = await calculateDaysWorkedInRange(
      adminId,
      fromDate,
      toDate,
    );

    let csConfig: IAgentConfig | null = null;
    let tsConfig: IAgentConfig | null = null;

    if (csDays > 0) {
      const csRoleHistory = await AgentRoleHistoryModel.findOne({
        admin_id: adminObjectId,
        agent_type: "CS",
        start_date: { $lte: toDate },
        $or: [{ end_date: null }, { end_date: { $gte: fromDate } }],
      })
        .populate("config_id")
        .lean();
      if (csRoleHistory && (csRoleHistory as any).config_id) {
        csConfig = (csRoleHistory as any).config_id as IAgentConfig;
      } else {
        csConfig = await getDefaultConfigByType("CS");
      }
    }

    if (tsDays > 0) {
      const tsRoleHistory = await AgentRoleHistoryModel.findOne({
        admin_id: adminObjectId,
        agent_type: "TS",
        start_date: { $lte: toDate },
        $or: [{ end_date: null }, { end_date: { $gte: fromDate } }],
      })
        .populate("config_id")
        .lean();
      if (tsRoleHistory && (tsRoleHistory as any).config_id) {
        tsConfig = (tsRoleHistory as any).config_id as IAgentConfig;
      } else {
        tsConfig = await getDefaultConfigByType("TS");
      }
    }

    const roleHistory = await getRoleHistoryForPeriod(
      adminId,
      fromDate,
      toDate,
    );
    const csRoles = roleHistory.filter((role) => role.agent_type === "CS");
    const tsRoles = roleHistory.filter((role) => role.agent_type === "TS");

    // Only delivered or completed orders count for incentive calculation
    const allOrders = await OrderModel.find({
      assigned_to: adminObjectId,
      createdAt: { $gte: fromDate, $lte: toDate },
      order_status: { $in: ["delivered", "completed", "returned"] }, // Only delivered/completed/returned orders
    })
      .select(
        "grand_total order_status createdAt sale_type has_additional_products additional_products_amount shipping_charge",
      )
      .lean();

    const isOrderInRolePeriod = (
      orderDate: Date,
      roles: IAgentRoleHistory[],
    ): boolean => {
      return roles.some((role) => {
        const roleStart = role.start_date;
        const roleEnd = role.end_date || toDate;
        return orderDate >= roleStart && orderDate <= roleEnd;
      });
    };

    const csSales = allOrders.filter(
      (order: any) =>
        order.sale_type === "cs_sell" &&
        (order.order_status === "delivered" || order.order_status === "completed") &&
        isOrderInRolePeriod(new Date(order.createdAt), csRoles),
    );

    const tsSales = allOrders.filter(
      (order: any) =>
        order.sale_type === "ts_sell" &&
        (order.order_status === "delivered" || order.order_status === "completed") &&
        isOrderInRolePeriod(new Date(order.createdAt), tsRoles),
    );

    const csReturns = allOrders.filter(
      (order: any) =>
        order.sale_type === "cs_sell" &&
        order.order_status === "returned" &&
        isOrderInRolePeriod(new Date(order.createdAt), csRoles),
    ).length;

    const tsReturns = allOrders.filter(
      (order: any) =>
        order.sale_type === "ts_sell" &&
        order.order_status === "returned" &&
        isOrderInRolePeriod(new Date(order.createdAt), tsRoles),
    ).length;

    const csCrossSellAmount = csSales.reduce((sum, order: any) => {
      if (order.has_additional_products && order.additional_products_amount) {
        return sum + order.additional_products_amount;
      }
      const orderValue =
        (order.grand_total || 0) - (order.shipping_charge || 0);
      return sum + Math.max(0, orderValue);
    }, 0);

    const tsSalesAmount = tsSales.reduce((sum, order: any) => {
      const orderValue =
        (order.grand_total || 0) - (order.shipping_charge || 0);
      return sum + Math.max(0, orderValue);
    }, 0);

    const csMetrics = csConfig
      ? calculateCSMetrics(
          csConfig,
          csSales.length,
          csSales.length,
          csCrossSellAmount,
          csReturns,
        )
      : {
          confirmed_orders: 0,
          cross_sell_count: 0,
          cross_sell_amount: 0,
          return_count: 0,
          return_percentage: 0,
          shipping_deduction: 0,
          incentive_earned: 0,
          penalty_deducted: 0,
          net_cs_incentive: 0,
          breakdown: [],
        };

    const tsMetrics = tsConfig
      ? calculateTSMetrics(
          tsConfig,
          tsSales.length,
          tsSales.length,
          tsSalesAmount,
          tsReturns,
        )
      : {
          confirmed_orders: 0,
          upsell_count: 0,
          upsell_amount: 0,
          return_count: 0,
          return_percentage: 0,
          shipping_deduction: 0,
          incentive_earned: 0,
          penalty_deducted: 0,
          net_ts_incentive: 0,
          breakdown: [],
        };

    return {
      admin_id: {
        _id: admin._id.toString(),
        name: admin.name,
        email: admin.email,
      },
      from_date: fromDate.toISOString(),
      to_date: toDate.toISOString(),
      cs_metrics: {
        total_sales: csMetrics.confirmed_orders,
        total_revenue: csMetrics.cross_sell_amount,
        total_returns: csMetrics.return_count,
        return_percentage: csMetrics.return_percentage,
        eligible_sales: csMetrics.confirmed_orders - csMetrics.return_count,
        shipping_deduction: csMetrics.shipping_deduction,
        incentive_amount: csMetrics.incentive_earned,
        penalty_amount: csMetrics.penalty_deducted,
        net_incentive: csMetrics.net_cs_incentive,
        breakdown: csMetrics.breakdown || [],
      },
      ts_metrics: {
        total_sales: tsMetrics.confirmed_orders,
        total_revenue: tsMetrics.upsell_amount,
        total_returns: tsMetrics.return_count,
        return_percentage: tsMetrics.return_percentage,
        basic_salary: admin.basic_salary || 0,
        incentive_amount: tsMetrics.incentive_earned,
        shipping_deduction: tsMetrics.shipping_deduction,
        penalty_amount: tsMetrics.penalty_deducted,
        total_salary_with_incentive:
          (admin.basic_salary || 0) + tsMetrics.net_ts_incentive,
        breakdown: tsMetrics.breakdown || [],
      },
      cs_days_worked: csDays,
      ts_days_worked: tsDays,
      basic_salary: admin.basic_salary || 0,
      total_incentive: csMetrics.net_cs_incentive + tsMetrics.net_ts_incentive,
      total_penalty: csMetrics.penalty_deducted + tsMetrics.penalty_deducted,
      total_shipping_deduction:
        csMetrics.shipping_deduction + tsMetrics.shipping_deduction,
      net_payable:
        (admin.basic_salary || 0) +
        csMetrics.net_cs_incentive +
        tsMetrics.net_ts_incentive,
      status: "finalized",
    };
  } catch (error) {
    console.error("Error generating date range report:", error);
    throw error;
  }
}

/**
 * Generate date-range reports for all active agents
 */
export async function generateBulkDateRangeReports(
  fromDate: Date,
  toDate: Date,
) {
  try {
    const activeAgents = await AdminModel.find({
      agent_status: "active",
    })
      .select("_id")
      .lean<Array<{ _id: any }>>();

    const reports: any[] = [];

    for (const agent of activeAgents) {
      try {
        const report = await generateDateRangeReport(
          agent._id.toString(),
          fromDate,
          toDate,
        );
        reports.push(report);
      } catch (error) {
        console.error(
          `Error generating date range report for agent ${agent._id}:`,
          error,
        );
      }
    }

    return reports;
  } catch (error) {
    console.error("Error generating bulk date range reports:", error);
    throw error;
  }
}

/**
 * Get monthly report for a specific agent
 */
export async function getMonthlyReport(
  adminId: string,
  month: number,
  year: number,
): Promise<IMonthlyIncentiveReport | null> {
  try {
    const report = await MonthlyIncentiveReportModel.findOne({
      admin_id: new Types.ObjectId(adminId),
      month,
      year,
    })
      .populate("admin_id", "name email")
      .lean<IMonthlyIncentiveReport>();

    return report;
  } catch (error) {
    console.error("Error fetching monthly report:", error);
    throw error;
  }
}

/**
 * Get all reports for a specific agent across multiple months
 */
export async function getAgentReports(
  adminId: string,
  startMonth?: number,
  startYear?: number,
  endMonth?: number,
  endYear?: number,
): Promise<IMonthlyIncentiveReport[]> {
  try {
    const query: any = {
      admin_id: new Types.ObjectId(adminId),
    };

    // Add date range filters if provided
    if (startYear && startMonth) {
      query.$or = [
        { year: { $gt: startYear } },
        { year: startYear, month: { $gte: startMonth } },
      ];
    }

    if (endYear && endMonth) {
      const endFilter = [
        { year: { $lt: endYear } },
        { year: endYear, month: { $lte: endMonth } },
      ];

      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: endFilter }];
        delete query.$or;
      } else {
        query.$or = endFilter;
      }
    }

    const reports = await MonthlyIncentiveReportModel.find(query)
      .populate("admin_id", "name email")
      .sort({ year: -1, month: -1 })
      .lean<IMonthlyIncentiveReport[]>();

    return reports;
  } catch (error) {
    console.error("Error fetching agent reports:", error);
    throw error;
  }
}

/**
 * Get daily sales data for an agent (for daily reports)
 */
export async function getDailySalesReport(
  adminId: string,
  date: Date,
): Promise<{
  cs_sales: any[];
  ts_sales: any[];
  cs_total: number;
  ts_total: number;
}> {
  try {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const adminObjectId = new Types.ObjectId(adminId);

    // Fetch CS sales for the day (only delivered/completed orders count for incentive)
    const csSales = await OrderModel.find({
      assigned_to: adminObjectId,
      sale_type: "cs_sell",
      createdAt: { $gte: startOfDay, $lte: endOfDay },
      order_status: { $in: ["delivered", "completed"] }, // Only delivered/completed orders
    })
      .select(
        "order_id customer_name customer_phone grand_total order_status createdAt has_additional_products additional_products_amount",
      )
      .lean();

    // Fetch TS sales for the day (only delivered/completed orders count for incentive)
    const tsSales = await OrderModel.find({
      assigned_to: adminObjectId,
      sale_type: "ts_sell",
      createdAt: { $gte: startOfDay, $lte: endOfDay },
      order_status: { $in: ["delivered", "completed"] }, // Only delivered/completed orders
    })
      .select(
        "order_id customer_name customer_phone grand_total order_status createdAt shipping_charge",
      )
      .lean();

    const csTotal = csSales.reduce((sum, order: any) => {
      if (order.has_additional_products && order.additional_products_amount) {
        return sum + order.additional_products_amount;
      }
      return sum + (order.grand_total || 0);
    }, 0);
    const tsTotal = tsSales.reduce(
      (sum, order: any) => sum + (order.grand_total || 0),
      0,
    );

    return {
      cs_sales: csSales,
      ts_sales: tsSales,
      cs_total: csTotal,
      ts_total: tsTotal,
    };
  } catch (error) {
    console.error("Error fetching daily sales report:", error);
    throw error;
  }
}

/**
 * Get all reports for a specific month (all agents)
 */
export async function getAllReportsForMonth(
  month: number,
  year: number,
): Promise<IMonthlyIncentiveReport[]> {
  try {
    const reports = await MonthlyIncentiveReportModel.find({
      month,
      year,
    })
      .populate("admin_id", "name email current_agent_type")
      .sort({ "cs_metrics.total_sales": -1, "ts_metrics.total_sales": -1 })
      .lean<IMonthlyIncentiveReport[]>();

    return reports;
  } catch (error) {
    console.error("Error fetching all reports for month:", error);
    throw error;
  }
}

/**
 * Delete a monthly report
 */
export async function deleteMonthlyReport(
  adminId: string,
  month: number,
  year: number,
): Promise<boolean> {
  try {
    const result = await MonthlyIncentiveReportModel.deleteOne({
      admin_id: new Types.ObjectId(adminId),
      month,
      year,
    });

    return result.deletedCount > 0;
  } catch (error) {
    console.error("Error deleting monthly report:", error);
    throw error;
  }
}
