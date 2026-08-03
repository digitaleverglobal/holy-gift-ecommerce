import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  ValidationError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import mongoose from "mongoose";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function DELETE(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Connect to database
    await connectToDatabase();

    // Get IDs from request body
    const { ids } = await request.json();

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      throw new ValidationError("Invalid or empty IDs array");
    }

    // Validate all IDs are valid ObjectIds
    const validIds = ids.filter((id) => mongoose.Types.ObjectId.isValid(id));
    if (validIds.length !== ids.length) {
      throw new ValidationError("One or more invalid admin IDs");
    }

    // Prevent deleting self
    const currentUser = await AdminModel.findOne({ email: session.user.email });
    if (currentUser && validIds.includes(currentUser._id.toString())) {
      throw new ValidationError("You cannot delete your own account");
    }

    // Delete multiple admins
    const result = await AdminModel.deleteMany({
      _id: { $in: validIds },
    });

    return createSuccessResponse({
      message: `${result.deletedCount} admin(s) deleted successfully`,
      deletedCount: result.deletedCount,
      requestedCount: validIds.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Connect to database
    await connectToDatabase();

    // Get data from request body
    const { ids, isActive } = await request.json();

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      throw new ValidationError("Invalid or empty IDs array");
    }

    if (typeof isActive !== "boolean") {
      throw new ValidationError("isActive must be a boolean value");
    }

    // Validate all IDs are valid ObjectIds
    const validIds = ids.filter((id) => mongoose.Types.ObjectId.isValid(id));
    if (validIds.length !== ids.length) {
      throw new ValidationError("One or more invalid admin IDs");
    }

    // Update multiple admins status
    const result = await AdminModel.updateMany(
      { _id: { $in: validIds } },
      { isActive: isActive }
    );

    return createSuccessResponse({
      message: `${result.modifiedCount} admin(s) ${
        isActive ? "activated" : "deactivated"
      } successfully`,
      modifiedCount: result.modifiedCount,
      requestedCount: validIds.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
