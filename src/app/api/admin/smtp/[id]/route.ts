import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { authenticateRequest, requireRole } from "@/lib/middleware/auth";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateRoleSchema } from "@/features/admin/role/validation/role.validation";
import { RoleModel } from "@/features/admin/role/schema/role.schema";
// Import Permission model to ensure it's registered
import { PermissionModel } from "@/features/admin/permission/schema/permission.schema";
import { BadRequestError, NotFoundError } from "@/lib/errors/custom-errors";
import SMTPConfigModel from "@/features/admin/smtp/schema/smtp.schema";
import { SMTPValidation } from "@/features/admin/smtp/validation/smtp.validation";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    // Connect to database
    await connectToDatabase();

    // Find role by ID with populated permissions
    const smtp = await SMTPConfigModel.findById(params.id)
      .populate("created_by")
      .lean();

    if (!smtp) {
      throw new NotFoundError("SMTP not found");
    }

    return createSuccessResponse(smtp);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    // Validate request body
    const updateData = await validateRequestBody(
      request,
      SMTPValidation.updateSMTPConfigSchema
    );

    // Connect to database
    await connectToDatabase();

    // Update role (the pre-save middleware will handle slug generation)
    const role = await SMTPConfigModel.findByIdAndUpdate(
      params.id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    ).populate("created_by");

    if (!role) {
      throw new NotFoundError("SMTP not found");
    }

    return createSuccessResponse(role.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    // Connect to database
    await connectToDatabase();

    // Check if role is being used by any users
    const smtp = await SMTPConfigModel.findById(params.id);
    if (!smtp) {
      throw new NotFoundError("SMTP not found");
    }

    // Delete role
    await SMTPConfigModel.findByIdAndDelete(params.id);

    return createSuccessResponse({ message: "SMTP deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
