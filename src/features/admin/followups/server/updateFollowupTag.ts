"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { FollowUpModel } from "@/features/admin/followups/schema/followUpSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import { Types } from "mongoose";

// Input validation schema
const updateTagSchema = z.object({
  followupId: z.string().min(1, "Follow-up ID is required"),
  tagId: z.string().optional(),
});

/**
 * Update the tag assigned to a follow-up
 * Pass empty string or undefined to remove the tag
 */
export async function updateFollowupTag(formData: FormData) {
  const followupId = formData.get("followupId") as string;
  const tagId = formData.get("tagId") as string;

  // Validate input
  const validation = updateTagSchema.safeParse({
    followupId,
    tagId: tagId || undefined,
  });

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
        error: "Unauthorized: Please log in to update follow-up tags",
      };
    }

    const currentUser = session.user as any;

    // Check authorization
    if (!["superadmin", "admin", "employee"].includes(currentUser.role)) {
      return {
        success: false,
        error: "Forbidden: You don't have permission to update follow-up tags",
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

    // Update tag
    if (tagId && Types.ObjectId.isValid(tagId)) {
      followup.tag = new Types.ObjectId(tagId);
    } else {
      followup.tag = undefined;
    }

    followup.updated_at = new Date();
    await followup.save();

    // Populate tag for response
    const updatedFollowup = await FollowUpModel.findById(followupId)
      .populate("tag", "name color")
      .select("_id tag")
      .lean();

    // Revalidate the follow-ups page
    revalidatePath("/admin/followups");

    return {
      success: true,
      data: {
        followupId: updatedFollowup._id,
        tag: updatedFollowup.tag,
      },
    };
  } catch (error) {
    console.error("Error updating follow-up tag:", error);
    return {
      success: false,
      error: "Failed to update follow-up tag. Please try again.",
    };
  }
}
