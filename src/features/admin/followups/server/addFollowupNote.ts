"use server";

import { connectToDatabase } from "@/database/db";
import { FollowUpModel } from "../schema/followUpSchema";
import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

interface IAddNoteParams {
  followupId: string;
  noteText: string;
}

interface IAddNoteResponse {
  success: boolean;
  data?: {
    followupId: string;
    note: {
      text: string;
      added_by: string;
      added_at: string;
    };
  };
  error?: string;
}

/**
 * Add a note to a follow-up
 * @param params - Follow-up ID and note text
 * @returns Result with added note details
 */
export async function addFollowupNote(
  params: IAddNoteParams
): Promise<IAddNoteResponse> {
  try {
    const { followupId, noteText } = params;

    // Validate input
    if (!followupId) {
      return {
        success: false,
        error: "No follow-up ID provided",
      };
    }

    if (!noteText || !noteText.trim()) {
      return {
        success: false,
        error: "Note text is required",
      };
    }

    // Validate follow-up ID format
    if (!mongoose.Types.ObjectId.isValid(followupId)) {
      return {
        success: false,
        error: "Invalid follow-up ID format",
      };
    }

    // Get current user session
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return {
        success: false,
        error: "Unauthorized - Please login",
      };
    }

    await connectToDatabase();

    const now = new Date();
    const newNote = {
      text: noteText.trim(),
      added_by: new mongoose.Types.ObjectId(session.user.id),
      added_at: now,
    };

    // Add note to the follow-up
    const result = await FollowUpModel.findByIdAndUpdate(
      followupId,
      {
        $push: {
          notes: newNote,
        },
      },
      { new: true }
    );

    if (!result) {
      return {
        success: false,
        error: "Follow-up not found",
      };
    }

    return {
      success: true,
      data: {
        followupId: followupId,
        note: {
          text: newNote.text,
          added_by: session.user.id,
          added_at: now.toISOString(),
        },
      },
    };
  } catch (error) {
    console.error("Error adding note to follow-up:", error);
    return {
      success: false,
      error: (error as any)?.message || "Failed to add note",
    };
  }
}
