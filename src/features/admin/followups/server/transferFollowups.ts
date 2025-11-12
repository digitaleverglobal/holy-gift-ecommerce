"use server";

import { connectToDatabase } from "@/database/db";
import { FollowUpModel } from "../schema/followUpSchema";
import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

interface ITransferFollowupsParams {
  followupIds: string[];
  employeeId: string;
}

interface ITransferFollowupsResponse {
  success: boolean;
  data?: {
    transferredCount: number;
    followupIds: string[];
    employeeId: string;
  };
  error?: string;
}

/**
 * Transfer/Assign multiple follow-ups to an employee
 * @param params - Follow-up IDs and employee ID to assign to
 * @returns Transfer result with count of transferred records
 */
export async function transferFollowups(
  params: ITransferFollowupsParams
): Promise<ITransferFollowupsResponse> {
  try {
    const { followupIds, employeeId } = params;

    // Validate input
    if (!followupIds || followupIds.length === 0) {
      return {
        success: false,
        error: "No follow-up IDs provided",
      };
    }

    if (!employeeId) {
      return {
        success: false,
        error: "No employee ID provided",
      };
    }

    // Validate employee ID format
    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
      return {
        success: false,
        error: "Invalid employee ID format",
      };
    }

    // Get current user session for activity logging
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return {
        success: false,
        error: "Unauthorized - Please login",
      };
    }

    await connectToDatabase();

    // Convert string IDs to ObjectIds
    const objectIds = followupIds
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    if (objectIds.length === 0) {
      return {
        success: false,
        error: "No valid follow-up IDs provided",
      };
    }

    // Prepare update data
    const updateData = {
      assigned_to: new mongoose.Types.ObjectId(employeeId),
      assigned_at: new Date(),
    };

    // Update multiple follow-ups
    const result = await FollowUpModel.updateMany(
      { _id: { $in: objectIds } },
      { $set: updateData }
    );

    // TODO: Add activity log entry for the transfer
    // This can be implemented later to track who transferred which follow-ups to whom

    return {
      success: true,
      data: {
        transferredCount: result.modifiedCount,
        followupIds: followupIds,
        employeeId: employeeId,
      },
    };
  } catch (error) {
    console.error("Error transferring follow-ups:", error);
    return {
      success: false,
      error: (error as any)?.message || "Failed to transfer follow-ups",
    };
  }
}
