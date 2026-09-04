import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateSupportSchema } from "@/features/admin/support/support/validation/support.validation";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import mongoose from "mongoose";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { UAParser } from "ua-parser-js";
import axios from "axios";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { SupportTicketCategoryModel } from "@/features/admin/support/supportTicketCategory/schema/supportTicketCategory.schema";
import { uploadMultipleToSpaces, deleteFromSpaces } from "@/lib/uploadToCloud";
import { revalidatePath } from "next/cache";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    const resolvedParams = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(resolvedParams.id)) {
      throw new BadRequestError("Invalid support ticket ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find support ticket by ID with populated fields (remove user populations)
    const support = await SupportModel.findById(resolvedParams.id)
      .populate("support_category")
      .lean();

    if (!support) {
      throw new NotFoundError("Support ticket not found");
    }

    return createSuccessResponse(support);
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

    const resolvedParams = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(resolvedParams.id)) {
      throw new BadRequestError("Invalid support ticket ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Get existing support ticket
    const existingSupport = await SupportModel.findById(resolvedParams.id);
    if (!existingSupport) {
      throw new NotFoundError("Support ticket not found");
    }

    // Parse FormData
    const formData = await request.formData();

    // Extract new files
    const files: File[] = [];
    const fileKeys: string[] = [];
    formData.forEach((value, key) => {
      if (value instanceof File && key.startsWith("file_")) {
        files.push(value);
        fileKeys.push(key);
      }
    });

    // Remove files from formData and build update data object
    fileKeys.forEach((key) => formData.delete(key));

    // Build update data from remaining form fields
    const updateData: any = {};
    formData.forEach((value, key) => {
      if (key !== "existingAttachments") {
        updateData[key] = value;
      }
    });

    // Get existing attachments that should be kept
    const existingAttachmentsStr = formData.get("existingAttachments");
    const keptAttachments: string[] = existingAttachmentsStr
      ? JSON.parse(existingAttachmentsStr as string)
      : [];

    // Find attachments to delete (those in DB but not in keptAttachments)
    const attachmentsToDelete = existingSupport.attachments.filter(
      (path: string) => !keptAttachments.includes(path)
    );

    // Delete removed attachments from DigitalOcean Spaces
    if (attachmentsToDelete.length > 0) {
      await Promise.all(
        attachmentsToDelete.map(async (path: string) => {
          try {
            await deleteFromSpaces(path);
            console.log(`✅ Deleted file from Spaces: ${path}`);
          } catch (error) {
            console.error(
              `❌ Failed to delete file from Spaces: ${path}`,
              error
            );
            // Continue even if delete fails
          }
        })
      );
    }

    // Upload new files to DigitalOcean Spaces
    let newAttachmentPaths: string[] = [];
    if (files.length > 0) {
      const uploadResults = await uploadMultipleToSpaces(files, "support");
      const failedUploads = uploadResults.filter((result) => !result.success);

      if (failedUploads.length > 0) {
        throw new BadRequestError(
          `Failed to upload ${failedUploads.length} file(s): ${failedUploads
            .map((r) => r.error)
            .join(", ")}`
        );
      }

      newAttachmentPaths = uploadResults
        .filter((result) => result.success && result.relativePath)
        .map((result) => result.relativePath!);
    }

    // Combine kept existing attachments with new uploads
    updateData.attachments = [...keptAttachments, ...newAttachmentPaths];

    // If status is being changed to resolved or closed, set completed_by
    if (
      updateData.status &&
      ["resolved", "closed"].includes(updateData.status)
    ) {
      updateData.completed_by = session.user._id;
    }

    // Update support ticket
    const support = await SupportModel.findByIdAndUpdate(
      resolvedParams.id,
      updateData,
      { new: true, runValidators: true }
    ).populate("support_category");

    if (!support) {
      throw new NotFoundError("Support ticket not found");
    }
    const supportCategory = await SupportTicketCategoryModel.findById(
      support.support_category
    );

    // Parse device info from user-agent
    const userAgent = request.headers.get("user-agent") || "unknown";
    const parser = new UAParser(userAgent);
    const deviceResult = parser.getDevice();
    const device_info = {
      type: deviceResult.type || "unknown", // mobile, tablet, desktop, or unknown
      brand: deviceResult.vendor || undefined,
      model: deviceResult.model || undefined,
    };

    // Fetch location info from IP address
    const ip_address =
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    let location_info: { city?: string; country?: string } = {};
    if (
      ip_address !== "unknown" &&
      ip_address !== "::1" &&
      ip_address !== "127.0.0.1"
    ) {
      try {
        const response = await axios.get(
          `http://ip-api.com/json/${ip_address}`,
          {
            timeout: 5000,
          }
        );
        if (response.data.status === "success") {
          location_info = {
            city: response.data.city || undefined,
            country: response.data.country || undefined,
          };
        }
      } catch (error) {
        console.error("Failed to fetch location info:", error);
        // Fallback to empty location_info
      }
    } else {
      console.log("Skipping geolocation for non-routable IP:", ip_address);
    }

    await ActivityLogModel.create({
      user_id: session.user._id,
      role: session.user.role,
      action_type: "update",
      entity_type: "support-ticket",
      entity_id: support._id.toString(),
      description: `${session.user.name} updated support ticket ${support.ticket_number} for ${support.customer_name}`,
      ip_address,
      user_agent: userAgent,
      device_info,
      location_info,
      status: "success",
      metadata: {
        old_ticket: {
          ticket_number: support.ticket_number,
          customer_email: support.customer_email,
          support_category: supportCategory?.category_name || "Unknown",
          status: support.status,
        },
        updated_fields: {
          ...updateData,
        },
        attachments_deleted: attachmentsToDelete.length,
        attachments_added: newAttachmentPaths.length,
      },
    });

    revalidatePath("/admin/support");
    return createSuccessResponse(support.toJSON());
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

    const resolvedParams = await params;
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(resolvedParams.id)) {
      throw new BadRequestError("Invalid support ticket ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Get support ticket before deleting
    const support = await SupportModel.findById(resolvedParams.id);

    if (!support) {
      throw new NotFoundError("Support ticket not found");
    }

    // Delete all attachments from DigitalOcean Spaces
    if (support.attachments && support.attachments.length > 0) {
      await Promise.all(
        support.attachments.map(async (path: string) => {
          try {
            await deleteFromSpaces(path);
            console.log(`✅ Deleted file from Spaces: ${path}`);
          } catch (error) {
            console.error(
              `❌ Failed to delete file from Spaces: ${path}`,
              error
            );
            // Continue even if delete fails
          }
        })
      );
    }

    // Delete support ticket from database
    await SupportModel.findByIdAndDelete(resolvedParams.id);
    const supportCategory = await SupportTicketCategoryModel.findById(
      support.support_category
    );

    // Parse device info from user-agent
    const userAgent = request.headers.get("user-agent") || "unknown";
    const parser = new UAParser(userAgent);
    const deviceResult = parser.getDevice();
    const device_info = {
      type: deviceResult.type || "unknown", // mobile, tablet, desktop, or unknown
      brand: deviceResult.vendor || undefined,
      model: deviceResult.model || undefined,
    };

    // Fetch location info from IP address
    const ip_address =
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    let location_info: { city?: string; country?: string } = {};
    if (
      ip_address !== "unknown" &&
      ip_address !== "::1" &&
      ip_address !== "127.0.0.1"
    ) {
      try {
        const response = await axios.get(
          `http://ip-api.com/json/${ip_address}`,
          {
            timeout: 5000,
          }
        );
        if (response.data.status === "success") {
          location_info = {
            city: response.data.city || undefined,
            country: response.data.country || undefined,
          };
        }
      } catch (error) {
        console.error("Failed to fetch location info:", error);
        // Fallback to empty location_info
      }
    } else {
      console.log("Skipping geolocation for non-routable IP:", ip_address);
    }

    await ActivityLogModel.create({
      user_id: session.user._id,
      role: session.user.role,
      action_type: "delete",
      entity_type: "support-ticket",
      entity_id: support._id.toString(),
      description: `${session.user.name} deleted support ticket ${support.ticket_number} for ${support.customer_name}`,
      ip_address,
      user_agent: userAgent,
      device_info,
      location_info,
      status: "success",
      metadata: {
        ticket_number: support.ticket_number,
        customer_email: support.customer_email,
        support_category: supportCategory?.category_name || "Unknown",
        attachments_deleted: support.attachments?.length || 0,
      },
    });

    revalidatePath("/admin/support");
    return createSuccessResponse({
      message: "Support ticket deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
