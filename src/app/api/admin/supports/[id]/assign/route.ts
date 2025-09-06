import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { assignSupportSchema } from "@/features/admin/support/support/validation/support.validation";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import mongoose from "mongoose";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { UAParser } from "ua-parser-js";
import axios from "axios";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";

interface RouteParams {
  params: { id: string };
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
      throw new BadRequestError("Invalid support ticket ID format");
    }

    // Validate request body
    const assignData = await validateRequestBody(request, assignSupportSchema);

    // Connect to database
    await connectToDatabase();

    // Check if the support ticket exists
    const existingTicket = await SupportModel.findById(id);
    if (!existingTicket) {
      throw new NotFoundError("Support ticket not found");
    }

    // Check if ticket is already resolved or closed
    if (["resolved", "closed"].includes(existingTicket.status)) {
      throw new BadRequestError(
        "Cannot assign a ticket that is already resolved or closed"
      );
    }

    // Assign the ticket
    const support = await SupportModel.findByIdAndUpdate(
      { _id: id },
      {
        assign_to: assignData.assign_to,
        assign_by: session.user._id, // Use user.id instead of user.userId
        status: "inprogress", // Auto change status to inprogress when assigned
      },
      { new: true, runValidators: true }
    )
      .populate({
        path: "assign_to",
        select: "name email role",
        model: AdminModel,
      })
      .populate({
        path: "assign_by",
        select: "name email role",
        model: AdminModel,
      });

    // Ensure all user fields are properly included in the response
    const response = support?.toJSON();

    if (!support) {
      throw new NotFoundError("Support ticket not found after update");
    }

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
      description: `${session.user.name} assigned support ticket ${
        support.ticket_number
      } to ${
        typeof support.assign_to === "object" && "name" in support.assign_to
          ? (support.assign_to as any).name
          : "Unknown"
      }`,
      ip_address,
      user_agent: userAgent,
      device_info,
      location_info,
      status: "success",
      metadata: {
        assigned_to: {
          id: support.assign_to,
          name:
            typeof support.assign_to === "object" && "name" in support.assign_to
              ? (support.assign_to as any).name
              : "Unknown",
          email:
            typeof support.assign_to === "object" &&
            "email" in support.assign_to
              ? (support.assign_to as any).email
              : "Unknown",
          role:
            typeof support.assign_to === "object" && "role" in support.assign_to
              ? (support.assign_to as any).role
              : "Unknown",
        },
      },
    });

    return createSuccessResponse({
      message: "Support ticket assigned successfully",
      support: response,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
