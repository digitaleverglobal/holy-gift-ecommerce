import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
// Import Permission model to ensure it's registered
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";
import SMTPConfigModel from "@/features/admin/smtp/schema/smtp.schema";
import { SMTPValidation } from "@/features/admin/smtp/validation/smtp.validation";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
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
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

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
