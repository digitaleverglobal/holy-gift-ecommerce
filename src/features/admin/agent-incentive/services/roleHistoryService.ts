import mongoose from "mongoose";
import { AgentRoleHistoryModel } from "../schema/agentRoleHistory.schema";
import { AdminModel } from "@/database/models";
import { IAgentRoleHistory, AgentType } from "../types/agent.types";

/**
 * Assign agent role
 */
export async function assignAgentRole(
  admin_id: mongoose.Types.ObjectId | string,
  agent_type: AgentType,
  changed_by: mongoose.Types.ObjectId | string,
  config_id?: mongoose.Types.ObjectId | string,
): Promise<IAgentRoleHistory> {
  try {
    // End current active role if exists
    await AgentRoleHistoryModel.updateMany(
      { admin_id, end_date: null },
      { end_date: new Date() },
    );

    // Create new role history entry
    const roleData: any = {
      admin_id,
      agent_type,
      start_date: new Date(),
      end_date: null,
      changed_by,
    };

    // Add config_id if provided
    if (config_id) {
      roleData.config_id = config_id;
    }

    const newRole = await AgentRoleHistoryModel.create(roleData);

    // Update admin's current_agent_type
    await AdminModel.findByIdAndUpdate(admin_id, {
      current_agent_type: agent_type,
      agent_status: "active",
    });

    return newRole;
  } catch (error) {
    throw new Error(`Failed to assign agent role: ${error}`);
  }
}

/**
 * Get current agent role
 */
export async function getCurrentAgentRole(
  admin_id: mongoose.Types.ObjectId | string,
): Promise<IAgentRoleHistory | null> {
  try {
    const currentRole = await AgentRoleHistoryModel.findOne({
      admin_id,
      end_date: null,
    })
      .populate("admin_id", "name email")
      .populate("changed_by", "name email")
      .populate("config_id", "config_name agent_type")
      .sort({ start_date: -1 });

    return currentRole;
  } catch (error) {
    throw new Error(`Failed to fetch current agent role: ${error}`);
  }
}

/**
 * Get agent role history
 */
export async function getAgentRoleHistory(
  admin_id: mongoose.Types.ObjectId | string,
  limit?: number,
): Promise<IAgentRoleHistory[]> {
  try {
    const query = AgentRoleHistoryModel.find({ admin_id })
      .populate("changed_by", "name email")
      .sort({ start_date: -1 });

    if (limit) {
      query.limit(limit);
    }

    const history = await query.exec();
    return history;
  } catch (error) {
    throw new Error(`Failed to fetch agent role history: ${error}`);
  }
}

/**
 * Get role history for a specific period
 */
export async function getRoleHistoryForPeriod(
  admin_id: mongoose.Types.ObjectId | string,
  startDate: Date,
  endDate: Date,
): Promise<IAgentRoleHistory[]> {
  try {
    const history = await AgentRoleHistoryModel.find({
      admin_id,
      $or: [
        {
          start_date: { $lte: endDate },
          end_date: { $gte: startDate },
        },
        {
          start_date: { $lte: endDate },
          end_date: null,
        },
      ],
    }).sort({ start_date: 1 });

    return history;
  } catch (error) {
    throw new Error(`Failed to fetch role history for period: ${error}`);
  }
}

/**
 * Calculate days worked as CS and TS in a month
 */
export async function calculateDaysWorked(
  admin_id: mongoose.Types.ObjectId | string,
  month: number,
  year: number,
): Promise<{ csDays: number; tsDays: number }> {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59, 999);
  return calculateDaysWorkedInRange(admin_id, startDate, endDate);
}

/**
 * Calculate days worked as CS and TS in a custom date range
 */
export async function calculateDaysWorkedInRange(
  admin_id: mongoose.Types.ObjectId | string,
  startDate: Date,
  endDate: Date,
): Promise<{ csDays: number; tsDays: number }> {
  try {
    const roleHistory = await getRoleHistoryForPeriod(
      admin_id,
      startDate,
      endDate,
    );

    let csDays = 0;
    let tsDays = 0;

    for (const role of roleHistory) {
      const roleStart =
        role.start_date > startDate ? role.start_date : startDate;
      const roleEnd =
        role.end_date && role.end_date < endDate ? role.end_date : endDate;

      const diffTime = Math.abs(roleEnd.getTime() - roleStart.getTime());
      const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

      if (role.agent_type === "CS") {
        csDays += days;
      } else if (role.agent_type === "TS") {
        tsDays += days;
      }
    }

    return { csDays, tsDays };
  } catch (error) {
    throw new Error(`Failed to calculate days worked: ${error}`);
  }
}

/**
 * Deactivate agent role
 */
export async function deactivateAgentRole(
  admin_id: mongoose.Types.ObjectId | string,
): Promise<boolean> {
  try {
    // End current active role
    await AgentRoleHistoryModel.updateMany(
      { admin_id, end_date: null },
      { end_date: new Date() },
    );

    // Update admin's current_agent_type and status
    await AdminModel.findByIdAndUpdate(admin_id, {
      current_agent_type: null,
      agent_status: "inactive",
    });

    return true;
  } catch (error) {
    throw new Error(`Failed to deactivate agent role: ${error}`);
  }
}
