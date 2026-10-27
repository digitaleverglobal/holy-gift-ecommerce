import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  AlreadyExistsError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { validateRequestBody } from "@/utils/validation";
import { AdminValidation } from "@/features/admin/admins/validation/admin.validation";
import bcrypt from "bcryptjs";
import { RoleModel } from "@/features/admin/role/schema/role.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse(null);
    }

    await connectToDatabase();

    const adminId = (await params).id;

    const admin = await AdminModel.findById(adminId)
      .select("-password")
      .populate({ path: "admin_role", model: RoleModel });

    if (!admin) {
      throw new NotFoundError("Admin not found");
    }

    return createSuccessResponse(admin.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Validate request body (must include adminId and fields to update)
    const adminData = await validateRequestBody(
      request,
      AdminValidation.updateAdminSchema
    );

    await connectToDatabase();

    // Authenticate and authorize
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse(null);
    }

    const adminId = (await params).id;

    // Check if the admin exists
    const existingAdmin = await AdminModel.findById(adminId).select(
      "+password"
    );
    if (!existingAdmin) {
      throw new NotFoundError("Admin not found");
    }

    // If updating email, check for uniqueness
    if (adminData.email && adminData.email !== existingAdmin.email) {
      const emailExists = await AdminModel.findOne({ email: adminData.email });
      if (emailExists) {
        throw new AlreadyExistsError("Email already in use");
      }
    }

    // Employee ID must stay unique (excluding this admin itself)
    if (
      adminData.employee_id &&
      adminData.employee_id !== existingAdmin.employee_id
    ) {
      const idExists = await AdminModel.findOne({
        employee_id: adminData.employee_id,
        _id: { $ne: adminId },
      });
      if (idExists) {
        throw new AlreadyExistsError(
          `Employee ID "${adminData.employee_id}" already exists`
        );
      }
    }

    // If password is being updated, hash it
    if (adminData.password) {
      // const salt = await bcrypt.genSalt(12);
      // adminData.password = await bcrypt.hash(adminData.password, salt);
      adminData.password = adminData.password;
    }

    // Update fields
    Object.assign(existingAdmin, adminData);
    await existingAdmin.save();

    return createSuccessResponse(existingAdmin.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase();

    // Authenticate and authorize
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse(null);
    }

    // Check if admin exists
    const existingAdmin = await AdminModel.findById(params.id);
    if (!existingAdmin) {
      throw new NotFoundError("Admin not found");
    }

    // Optional: prevent deleting self
    if (existingAdmin.email === session.user.email) {
      throw new ValidationError("You cannot delete your own account");
    }

    // Delete admin
    await AdminModel.findByIdAndDelete(params.id);

    return createSuccessResponse(
      { message: "Admin deleted successfully", id: params.id },
      200
    );
  } catch (error) {
    return handleApiError(error);
  }
}
