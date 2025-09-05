import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import mongoose from "mongoose";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { getServerAuthSession } from "@/lib/authOptions";
import { SupportTicketCategoryModel } from "@/features/admin/support/supportTicketCategory/schema/supportTicketCategory.schema";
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

    // Parse and validate request body manually
    const body = await request.json();

    // Validate status field
    if (!body.status || typeof body.status !== "string") {
      throw new BadRequestError("Status is required and must be a string");
    }

    if (!["resolved", "closed"].includes(body.status)) {
      throw new BadRequestError("Status must be either 'resolved' or 'closed'");
    }

    const completeData = { status: body.status };

    // Connect to database
    await connectToDatabase();

    // Check if the support ticket exists
    const existingTicket = await SupportModel.findById(id);
    if (!existingTicket) {
      throw new NotFoundError("Support ticket not found");
    }

    // Check if ticket is already in the requested status
    if (existingTicket.status === completeData.status) {
      throw new BadRequestError(
        `Support ticket is already ${completeData.status}`
      );
    }

    // Complete the ticket
    const support = await SupportModel.findByIdAndUpdate(
      id,
      {
        status: completeData.status,
        completed_by: session.user._id, // Automatically set to authenticated user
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
      })
      .populate({
        path: "completed_by",
        select: "name email role",
        model: AdminModel,
      });
    if (!support) {
      throw new NotFoundError("Support ticket not found after update");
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
        old_status: existingTicket.status,
        new_status: completeData.status,
      },
    });

    return createSuccessResponse({
      message: `Support ticket marked as ${completeData.status} successfully`,
      support: support,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
