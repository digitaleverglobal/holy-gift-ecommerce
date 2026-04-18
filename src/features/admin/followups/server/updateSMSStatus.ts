"use server";

import { connectToDatabase } from "@/database/db";
import { FollowUpModel } from "../schema/followUpSchema";
import mongoose from "mongoose";

interface IUpdateSMSStatusParams {
  followupIds: string[];
  smsStatus: "sent" | "pending" | "failed";
  smsMessage?: string;
}

interface IUpdateSMSStatusResponse {
  success: boolean;
  data?: {
    updatedCount: number;
    followupIds: string[];
  };
  error?: string;
}

/**
 * Update SMS status for multiple follow-ups after sending SMS
 * @param params - Follow-up IDs and SMS status
 * @returns Update result with count of updated records
 */
export async function updateSMSStatus(
  params: IUpdateSMSStatusParams
): Promise<IUpdateSMSStatusResponse> {
  try {
    const { followupIds, smsStatus } = params;

    // Validate input
    if (!followupIds || followupIds.length === 0) {
      return {
        success: false,
        error: "No follow-up IDs provided",
      };
    }

    if (!smsStatus || !["sent", "pending", "failed"].includes(smsStatus)) {
      return {
        success: false,
        error: "Invalid SMS status",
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
    const updateData: any = {
      sms_status: smsStatus,
    };

    // Set sms_sent_at only when status is "sent"
    if (smsStatus === "sent") {
      updateData.sms_sent_at = new Date();
    }

    // Update multiple follow-ups
    const result = await FollowUpModel.updateMany(
      { _id: { $in: objectIds } },
      { $set: updateData }
    );

    return {
      success: true,
      data: {
        updatedCount: result.modifiedCount,
        followupIds: followupIds,
      },
    };
  } catch (error) {
    console.error("Error updating SMS status:", error);
    return {
      success: false,
      error: (error as any)?.message || "Failed to update SMS status",
    };
  }
}
