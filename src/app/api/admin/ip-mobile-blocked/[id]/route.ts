import { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { BlockedEntryModel } from "@/features/admin/ip-mobile-blocked/schema/blockedEntryModel";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { StatusCodes } from "http-status-codes";
import mongoose from "mongoose";
import { AdminModel } from "@/database/models";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    await connectToDatabase();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Invalid ID format"
      );
    }

    const entry = await BlockedEntryModel.findById(id)
      .populate({
        path: "createdBy",
        select: "name email",
        model: AdminModel,
      })
      .lean();

    if (!entry) {
      return createSuccessResponse(
        null,
        StatusCodes.NOT_FOUND,
        "Blocked entry not found"
      );
    }

    return createSuccessResponse(entry);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    await connectToDatabase();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Invalid ID format"
      );
    }

    const entry = await BlockedEntryModel.findByIdAndDelete(id);

    if (!entry) {
      return createSuccessResponse(
        null,
        StatusCodes.NOT_FOUND,
        "Blocked entry not found"
      );
    }

    return createSuccessResponse(
      { id: entry._id },
      StatusCodes.OK,
      `${
        entry.type === "ip" ? "IP address" : "Mobile number"
      } unblocked successfully`
    );
  } catch (error) {
    return handleApiError(error);
  }
}
