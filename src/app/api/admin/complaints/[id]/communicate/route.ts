import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";
import { revalidatePath } from "next/cache";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { UAParser } from "ua-parser-js";
import axios from "axios";
import { uploadMultipleToSpaces } from "@/lib/uploadToCloud";
import { addCommunicationSchema, type AddCommunicationInput } from "@/features/admin/support/complaint/validation/complaint.validation";

// ═══════════════════════════════════════════════════════════════
// ADD COMMUNICATION TO COMPLAINT API ROUTE
// ═══════════════════════════════════════════════════════════════

/**
 * POST /api/admin/complaints/[id]/communicate
 * Add a communication message to a complaint thread
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        { communication: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot add communications at this time."
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid complaint ID format");
    }

    const contentType = request.headers.get("content-type");
    let communicationData: AddCommunicationInput;
    let attachmentPaths: string[] = [];

    // Handle multipart/form-data for file uploads
    if (contentType?.includes("multipart/form-data")) {
      const formData = await request.formData();
      const files: File[] = [];
      const fileKeys: string[] = [];

      formData.forEach((value, key) => {
        if (value instanceof File) {
          files.push(value);
          fileKeys.push(key);
        }
      });

      fileKeys.forEach((key) => formData.delete(key));

      const dataObj: any = {};
      formData.forEach((value, key) => {
        if (key === "attachments") return;
        dataObj[key] = value;
      });

      communicationData = addCommunicationSchema.parse(dataObj);

      // Upload files
      if (files.length > 0) {
        const uploadResults = await uploadMultipleToSpaces(files, "complaint-communications");
        const failedUploads = uploadResults.filter((result) => !result.success);
        if (failedUploads.length > 0) {
          throw new Error(
            `Failed to upload ${failedUploads.length} file(s): ${failedUploads
              .map((r) => r.error)
              .join(", ")}`
          );
        }
        attachmentPaths = uploadResults
          .map((result) => result.relativePath)
          .filter((path): path is string => path !== undefined);
      }
    } else {
      const body = await request.json();
      communicationData = addCommunicationSchema.parse(body);
      attachmentPaths = communicationData.attachments || [];
    }

    await connectToDatabase();

    // Find the complaint
    const complaint = await SupportModel.findOne({
      _id: id,
      ticket_type: "complaint",
    });

    if (!complaint) {
      throw new NotFoundError("Complaint not found");
    }

    // Add communication to thread
    complaint.communications = complaint.communications || [];
    (complaint.communications as any).push({
      sent_by: session.user._id,
      sender_type: "admin",
      message: communicationData.message,
      is_internal: communicationData.is_internal || false,
      attachments: attachmentPaths.length > 0 ? attachmentPaths : [],
      created_at: new Date(),
    });

    // Update status based on current state
    if (complaint.status === "pending" && complaint.assign_to) {
      complaint.status = "inprogress";
    }

    await complaint.save();

    // Populate the newly added communication
    const newCommunication = (complaint.communications as any[])[complaint.communications.length - 1];
    await complaint.populate("communications.sent_by");

    // Log activity (only for non-internal communications)
    if (!communicationData.is_internal) {
      const userAgent = request.headers.get("user-agent") || "unknown";
      const parser = new UAParser(userAgent);
      const deviceResult = parser.getDevice();
      const device_info = {
        type: deviceResult.type || "unknown",
        brand: deviceResult.vendor || undefined,
        model: deviceResult.model || undefined,
      };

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
            { timeout: 5000 }
          );
          if (response.data.status === "success") {
            location_info = {
              city: response.data.city || undefined,
              country: response.data.country || undefined,
            };
          }
        } catch (error) {
          console.error("Failed to fetch location info:", error);
        }
      }

      await ActivityLogModel.create({
        user_id: session.user._id,
        role: session.user.role,
        action_type: "create",
        entity_type: "complaint-communication",
        entity_id: complaint._id.toString(),
        description: `${session.user.name} added a communication to complaint ticket ${complaint.ticket_number}`,
        ip_address,
        user_agent: userAgent,
        device_info,
        location_info,
        status: "success",
        metadata: {
          ticket_number: complaint.ticket_number,
          ticket_type: "complaint",
          is_internal: communicationData.is_internal,
          has_attachments: attachmentPaths.length > 0,
        },
      });
    }

    revalidatePath("/admin/complaints");
    revalidatePath("/admin/support");

    return createSuccessResponse({
      message: "Communication added successfully",
      communication: newCommunication,
    }, StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
