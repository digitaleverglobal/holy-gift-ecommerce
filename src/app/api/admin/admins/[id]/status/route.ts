import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { RoleModel } from "@/features/admin/role/schema/role.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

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

    // Get status data from request body
    const { isActive } = await request.json();

    if (typeof isActive !== "boolean") {
      throw new ValidationError("isActive must be a boolean value");
    }

    // Find and update admin status
    const updatedAdmin = await AdminModel.findByIdAndUpdate(
      id,
      { isActive },
      { new: true, runValidators: true }
    )
      .select("-password")
      .populate({ path: "admin_role", model: RoleModel })
      .lean();

    if (!updatedAdmin) {
      throw new NotFoundError("Admin not found");
    }

    return createSuccessResponse({
      admin: updatedAdmin,
      message: `Admin ${isActive ? "activated" : "deactivated"} successfully`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
