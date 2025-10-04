import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateStaticPageSchema } from "@/features/admin/static-page/validation/static-page.validation";
import { StaticPageModel } from "@/features/admin/static-page/schema/static-page.schema";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";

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

    // Connect to database
    await connectToDatabase();

    // Find static page by ID
    const staticPage = await StaticPageModel.findById(params.id).lean();

    if (!staticPage) {
      throw new NotFoundError("Static page not found");
    }

    return createSuccessResponse(staticPage);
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

    // Validate request body
    const updateData = await validateRequestBody(
      request,
      updateStaticPageSchema
    );

    // Connect to database
    await connectToDatabase();

    // Update static page (the pre-save middleware will handle slug generation)
    const staticPage = await StaticPageModel.findByIdAndUpdate(
      params.id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!staticPage) {
      throw new NotFoundError("Static page not found");
    }

    return createSuccessResponse(
      staticPage.toJSON(),
      200,
      "Static page updated successfully"
    );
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

    // Connect to database
    await connectToDatabase();

    // Delete static page
    const staticPage = await StaticPageModel.findByIdAndDelete(params.id);

    if (!staticPage) {
      throw new NotFoundError("Static page not found");
    }

    return createSuccessResponse(
      { message: "Static page deleted successfully" },
      200,
      "Static page deleted successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
