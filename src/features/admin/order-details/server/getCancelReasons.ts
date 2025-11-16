"use server";

import { connectToDatabase } from "@/database/db";
import { CancelReasonModel } from "@/features/admin/generalSettings/cancelReason/schema/cancelReasonSchema";
import { ICancelReason } from "@/features/admin/generalSettings/cancelReason/types/cancelReasonTypes";

interface IGetCancelReasonsResponse {
  success: boolean;
  data?: ICancelReason[];
  error?: string;
}

/**
 * Fetch all active cancel reasons
 * @returns List of active cancel reasons
 */
export async function getCancelReasons(): Promise<IGetCancelReasonsResponse> {
  try {
    await connectToDatabase();

    const cancelReasons = await CancelReasonModel.find({ is_active: true })
      .select("_id name description")
      .sort({ name: 1 })
      .lean();

    return {
      success: true,
      data: JSON.parse(JSON.stringify(cancelReasons)),
    };
  } catch (error) {
    console.error("Error fetching cancel reasons:", error);
    return {
      success: false,
      error: (error as any)?.message || "Failed to fetch cancel reasons",
    };
  }
}
