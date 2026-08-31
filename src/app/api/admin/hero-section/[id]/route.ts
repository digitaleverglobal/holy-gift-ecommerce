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
import { HeroSectionModel } from "@/features/admin/hero-section/schema/hero-section.schema";
import mongoose from "mongoose";
import { uploadToSpaces, deleteFromSpaces } from "@/lib/uploadToCloud";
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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid hero section ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Get existing hero section
    const existingHeroSection = await HeroSectionModel.findById(id);
    if (!existingHeroSection) {
      throw new NotFoundError("Hero section not found");
    }

    // Parse FormData
    const formData = await request.formData();

    // Extract banner image file
    const bannerImageFile = formData.get("banner_image_file") as File | null;
    const existingBannerImage =
      (formData.get("existingBannerImage") as string) || "";

    // Upload new banner image if provided
    let bannerImagePath = existingBannerImage;
    if (bannerImageFile) {
      const uploadResult = await uploadToSpaces({
        file: bannerImageFile,
        folderName: "hero-sections",
      });

      if (!uploadResult.success) {
        throw new BadRequestError("Failed to upload banner image");
      }

      bannerImagePath = uploadResult.relativePath || "";

      // Delete old banner image if it exists and is different
      if (
        existingHeroSection.banner_image &&
        existingHeroSection.banner_image !== existingBannerImage
      ) {
        await deleteFromSpaces(existingHeroSection.banner_image);
      }
    } else if (!existingBannerImage && existingHeroSection.banner_image) {
      // User removed the banner without replacing it
      await deleteFromSpaces(existingHeroSection.banner_image);
      bannerImagePath = "";
    }

    // Build update object
    const cleanedUpdateData: any = {
      banner_image: bannerImagePath,
      status: formData.get("status") || existingHeroSection.status,
    };

    // Handle featured products
    const featureProduct1 = formData.get("feature_product_1") as string | null;
    const featureProduct2 = formData.get("feature_product_2") as string | null;
    const featureProduct3 = formData.get("feature_product_3") as string | null;

    cleanedUpdateData.feature_product_1 =
      featureProduct1 && featureProduct1.trim() !== "" ? featureProduct1 : null;
    cleanedUpdateData.feature_product_2 =
      featureProduct2 && featureProduct2.trim() !== "" ? featureProduct2 : null;
    cleanedUpdateData.feature_product_3 =
      featureProduct3 && featureProduct3.trim() !== "" ? featureProduct3 : null;

    // Check if trying to set status to active when another active section exists
    if (
      cleanedUpdateData.status === "active" &&
      existingHeroSection.status !== "active"
    ) {
      const existingActiveSection = await HeroSectionModel.findOne({
        status: "active",
        _id: { $ne: id },
      });

      if (existingActiveSection) {
        throw new BadRequestError(
          "An active hero section already exists. Please set the existing one to inactive before activating this section."
        );
      }
    }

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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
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
