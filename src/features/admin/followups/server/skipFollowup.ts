"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { FollowUpModel } from "@/features/admin/followups/schema/followUpSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import { Types } from "mongoose";

// Input validation schema
const skipFollowupSchema = z.object({
  followupId: z.string().min(1, "Follow-up ID is required"),
  reason: z.string().optional(),
});

const unskipFollowupSchema = z.object({
  followupId: z.string().min(1, "Follow-up ID is required"),
});

/**
 * Skip a follow-up with an optional reason
 */
export async function skipFollowup(formData: FormData) {
  const followupId = formData.get("followupId") as string;
  const reason = formData.get("reason") as string;

  // Validate input
  const validation = skipFollowupSchema.safeParse({ followupId, reason });
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.errors[0].message,
    };
  }

  try {
    // Get the current user session
    const session = await getServerAuthSession();

    if (!session || !session.user) {
      return {
        success: false,
        error: "Unauthorized: Please log in to skip follow-ups",
      };
    }

    const currentUser = session.user as any;

    // Check authorization
    if (!["superadmin", "admin", "employee"].includes(currentUser.role)) {
      return {
        success: false,
        error: "Forbidden: You don't have permission to skip follow-ups",
      };
    }

    // Validate follow-up ID
    if (!Types.ObjectId.isValid(followupId)) {
      return {
        success: false,
        error: "Invalid follow-up ID",
      };
    }

    await connectToDatabase();

    // Find the follow-up
    const followup = await FollowUpModel.findById(followupId);

    if (!followup) {
      return {
        success: false,
        error: "Follow-up not found",
      };
    }

    // Update skip status
    followup.skip_followup = true;
    followup.skip_reason = reason || undefined;
    followup.skip_date = new Date();
    followup.skip_created_by = new Types.ObjectId(currentUser.id);
    followup.updated_at = new Date();

    await followup.save();

    // Revalidate the follow-ups page
    revalidatePath("/admin/followups");

    return {
      success: true,
      data: {
        followupId: followup._id,
        skip_followup: true,
        skip_reason: followup.skip_reason,
        skip_date: followup.skip_date,
      },
    };
  } catch (error) {
    console.error("Error skipping follow-up:", error);
    return {
      success: false,
      error: "Failed to skip follow-up. Please try again.",
    };
  }
}

/**
 * Restore a skipped follow-up (unskip)
 */
export async function unskipFollowup(formData: FormData) {
  const followupId = formData.get("followupId") as string;

  // Validate input
  const validation = unskipFollowupSchema.safeParse({ followupId });
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.errors[0].message,
    };
  }

  try {
    // Get the current user session
    const session = await getServerAuthSession();

    if (!session || !session.user) {
      return {
        success: false,
        error: "Unauthorized: Please log in to restore follow-ups",
      };
    }

    const currentUser = session.user as any;

    // Check authorization
    if (!["superadmin", "admin", "employee"].includes(currentUser.role)) {
      return {
        success: false,
        error: "Forbidden: You don't have permission to restore follow-ups",
      };
    }

    // Validate follow-up ID
    if (!Types.ObjectId.isValid(followupId)) {
      return {
        success: false,
        error: "Invalid follow-up ID",
      };
    }

    await connectToDatabase();

    // Find the follow-up
    const followup = await FollowUpModel.findById(followupId);

    if (!followup) {
      return {
        success: false,
        error: "Follow-up not found",
      };
    }

    // Remove skip status
    followup.skip_followup = false;
    followup.skip_reason = undefined;
    followup.skip_date = undefined;
    followup.skip_created_by = undefined;
    followup.updated_at = new Date();

    await followup.save();

    // Revalidate the follow-ups page
    revalidatePath("/admin/followups");

    return {
      success: true,
      data: {
        followupId: followup._id,
        skip_followup: false,
      },
    };
  } catch (error) {
    console.error("Error restoring follow-up:", error);
    return {
      success: false,
      error: "Failed to restore follow-up. Please try again.",
    };
  }
}
