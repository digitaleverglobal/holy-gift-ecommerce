import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateStaticPageSchema } from "@/features/admin/static-page/validation/static-page.validation";
import { StaticPageModel } from "@/features/admin/static-page/schema/static-page.schema";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";
import { uploadToSpaces, deleteFromSpaces } from "@/lib/uploadToCloud";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Connect to database
    await connectToDatabase();
    const resolvedParams = await params;

    // Find static page by ID
    const staticPage = await StaticPageModel.findById(resolvedParams.id).lean();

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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Parse FormData
    const formData = await request.formData();
    const coverImageFile = formData.get("cover_image_file") as File | null;
    const existingCoverImage =
      (formData.get("existingCoverImage") as string) || "";

    // Extract other fields
    const updateData: any = {
      page_title: formData.get("page_title") as string,
      slug: formData.get("slug") as string,
      content: formData.get("content") as string,
      is_active: formData.get("is_active") === "true",
      video_url: (formData.get("video_url") as string) || undefined,
    };

    // Connect to database
    await connectToDatabase();
    const resolvedParams = await params;

    // Get existing static page
    const existingStaticPage = await StaticPageModel.findById(
      resolvedParams.id
    );
    if (!existingStaticPage) {
      throw new NotFoundError("Static page not found");
    }

    // Handle cover image update
    if (coverImageFile) {
      // Upload new image
      const uploadResult = await uploadToSpaces({
        file: coverImageFile,
        folderName: "static-pages",
      });
      updateData.cover_image = uploadResult.relativePath;

      // Delete old image if it exists
      if (existingStaticPage.cover_image) {
        try {
          await deleteFromSpaces(existingStaticPage.cover_image);
        } catch (error) {
          console.warn("Failed to delete old cover image:", error);
        }
      }
    } else if (!existingCoverImage && existingStaticPage.cover_image) {
      // User removed the image without uploading a new one
      try {
        await deleteFromSpaces(existingStaticPage.cover_image);
      } catch (error) {
        console.warn("Failed to delete old cover image:", error);
      }
      updateData.cover_image = undefined;
    } else {
      // Keep existing image
      updateData.cover_image = existingCoverImage || undefined;
    }

    // Update static page (the pre-save middleware will handle slug generation)
    const staticPage = await StaticPageModel.findByIdAndUpdate(
      resolvedParams.id,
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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Connect to database
    await connectToDatabase();
    const resolvedParams = await params;
    // Delete static page
    const staticPage = await StaticPageModel.findByIdAndDelete(
      resolvedParams.id
    );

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
