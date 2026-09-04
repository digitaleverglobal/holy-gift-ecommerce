import { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { BlockedEntryModel } from "@/features/admin/ip-mobile-blocked/schema/blockedEntryModel";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { StatusCodes } from "http-status-codes";
import mongoose from "mongoose";
import { AdminModel } from "@/database/models";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { UAParser } from "ua-parser-js";
import axios from "axios";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    await connectToDatabase();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Invalid ID format"
      );
    }

    const entry = await BlockedEntryModel.findById(id)
      .populate({
        path: "createdBy",
        select: "name email",
        model: AdminModel,
      })
      .lean();

    if (!entry) {
      return createSuccessResponse(
        null,
        StatusCodes.NOT_FOUND,
        "Blocked entry not found"
      );
    }

    return createSuccessResponse(entry);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    await connectToDatabase();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Invalid ID format"
      );
    }

    const entry = await BlockedEntryModel.findByIdAndDelete(id);

    if (!entry) {
      return createSuccessResponse(
        null,
        StatusCodes.NOT_FOUND,
        "Blocked entry not found"
      );
    }

    // Log activity for deleting blocked entry
    try {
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
        request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
        "unknown";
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
        user_id: session.user.id,
        role: session.user.role,
        action_type: "delete",
        entity_type: "ip-mobile-blocked",
        entity_id: entry._id.toString(),
        description: `${session.user.name} unblocked ${entry.type}: ${entry.value}`,
        ip_address,
        user_agent: userAgent,
        device_info,
        location_info,
        status: "success",
        metadata: {
          type: entry.type,
          value: entry.value,
          note: entry.note,
        },
      });
    } catch (logError) {
      console.error("Failed to log activity:", logError);
      // Don't fail the main request if logging fails
    }

    return createSuccessResponse(
      { id: entry._id },
      StatusCodes.OK,
      `${
        entry.type === "ip" ? "IP address" : "Mobile number"
      } unblocked successfully`
    );
  } catch (error) {
    return handleApiError(error);
  }
}
