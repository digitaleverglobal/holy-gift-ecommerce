"use server";

import { connectToDatabase } from "@/database/db";
import { FollowUpModel } from "@/database/models";
import { getServerAuthSession } from "@/lib/authOptions";

interface UpdateFollowupStatusParams {
  followupId: string;
  status: "negative" | "done" | "listed";
}

interface UpdateFollowupStatusResponse {
  success: boolean;
  error?: string;
}

/**
 * Update the status of a followup
 * @param params - Object containing followupId and new status
 * @returns Success/error response
 */
export async function updateFollowupStatus(
  params: UpdateFollowupStatusParams
): Promise<UpdateFollowupStatusResponse> {
  try {
    const { followupId, status } = params;

    // Validate input
    if (!followupId || !status) {
      return {
        success: false,
        error: "Followup ID and status are required",
      };
    }

    // Validate status value
    if (!["negative", "done", "listed"].includes(status)) {
      return {
        success: false,
        error: "Invalid status value",
      };
    }

    await connectToDatabase();

    // Get current session
    const session = await getServerAuthSession();

    if (!session || !session.user) {
      return {
        success: false,
        error: "Unauthorized: Please log in to continue",
      };
    }

    // Update the followup status
    const result = await FollowUpModel.findByIdAndUpdate(
      followupId,
      {
        status,
        updated_at: new Date(),
      },
      { new: true }
    );

    if (!result) {
      return {
        success: false,
        error: "Followup not found",
      };
    }

    return {
      success: true,
    };
  } catch (error) {
    console.error("Error updating followup status:", error);
    return {
      success: false,
      error: (error as any)?.message || "Failed to update followup status",
    };
  }
}
