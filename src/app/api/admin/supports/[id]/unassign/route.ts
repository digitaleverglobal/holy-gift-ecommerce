import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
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
    // Authenticate user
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

    // Connect to database
    await connectToDatabase();

    // Check if the support ticket exists
    const existingTicket = await SupportModel.findById(id);
    if (!existingTicket) {
      throw new NotFoundError("Support ticket not found");
    }

    // Check if ticket is assigned
    if (!existingTicket.assign_to) {
      throw new BadRequestError("Ticket is not assigned to anyone");
    }

    // Check if ticket is already resolved or closed
    if (["resolved", "closed"].includes(existingTicket.status)) {
      throw new BadRequestError(
        "Cannot unassign a ticket that is already resolved or closed"
      );
    }

    // Prepare update data
    const updateData: any = {
      assign_to: null,
      assign_by: null,
    };

    // If status is inprogress, reset to pending
    if (existingTicket.status === "inprogress") {
      updateData.status = "pending";
    }

    // Unassign the ticket
    const support = await SupportModel.findByIdAndUpdate(
      { _id: id },
      updateData,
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

    const response = support?.toJSON();

    if (!support) {
      throw new NotFoundError("Support ticket not found after update");
    }

    // Parse device info from user-agent
    const userAgent = request.headers.get("user-agent") || "unknown";
    const parser = new UAParser(userAgent);
    const deviceResult = parser.getDevice();
    const device_info = {
      type: deviceResult.type || "unknown",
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
      }
    }

    await ActivityLogModel.create({
      user_id: session.user._id,
      role: session.user.role,
      action_type: "update",
      entity_type: "support-ticket",
      entity_id: support._id.toString(),
      description: `${session.user.name} unassigned support ticket ${support.ticket_number}`,
      ip_address,
      user_agent: userAgent,
      device_info,
      location_info,
      status: "success",
      metadata: {
        unassigned_from: {
          name: existingTicket.assign_to?.name || "Unknown",
          email: existingTicket.assign_to?.email || "Unknown",
        },
        previous_status: existingTicket.status,
        new_status: support.status,
      },
    });

    return createSuccessResponse({
      message: "Support ticket unassigned successfully",
      support: response,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
