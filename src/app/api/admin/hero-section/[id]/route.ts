import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateHeroSectionSchema } from "@/features/admin/hero-section/validation/hero-section.validation";
import { HeroSectionModel } from "@/features/admin/hero-section/schema/hero-section.schema";
import mongoose from "mongoose";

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

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid hero section ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find hero section by ID
    const heroSection = await HeroSectionModel.findById(id).lean();

    if (!heroSection) {
      throw new NotFoundError("Hero section not found");
    }

    return createSuccessResponse(heroSection);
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

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid hero section ID format");
    }

    // Validate request body
    const updateData = await validateRequestBody(
      request,
      updateHeroSectionSchema
    );

    // Build update object - explicitly handle removal of featured products
    const cleanedUpdateData: any = {};

    if (updateData.banner_image !== undefined) {
      cleanedUpdateData.banner_image = updateData.banner_image;
    }
    if (updateData.status !== undefined) {
      cleanedUpdateData.status = updateData.status;
    }

    // Handle featured products - if undefined, remove them (set to null)
    if (updateData.feature_product_1 !== undefined) {
      cleanedUpdateData.feature_product_1 =
        updateData.feature_product_1 || null;
    }
    if (updateData.feature_product_2 !== undefined) {
      cleanedUpdateData.feature_product_2 =
        updateData.feature_product_2 || null;
    }
    if (updateData.feature_product_3 !== undefined) {
      cleanedUpdateData.feature_product_3 =
        updateData.feature_product_3 || null;
    }

    // Connect to database
    await connectToDatabase();

    // Update hero section
    const heroSection = await HeroSectionModel.findByIdAndUpdate(
      id,
      cleanedUpdateData,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!heroSection) {
      throw new NotFoundError("Hero section not found");
    }

    return createSuccessResponse(heroSection.toJSON());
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

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid hero section ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Delete hero section
    const heroSection = await HeroSectionModel.findByIdAndDelete(id);

    if (!heroSection) {
      throw new NotFoundError("Hero section not found");
    }

    return createSuccessResponse({
      message: "Hero section deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
