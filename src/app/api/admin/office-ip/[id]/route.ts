import { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { OfficeIpModel } from "@/features/admin/ip-mobile-blocked/schema/officeIpModel";
import { UpdateOfficeIpSchema } from "@/features/admin/ip-mobile-blocked/validation/officeIpValidation";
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

    const entry = await OfficeIpModel.findById(id)
      .populate({
        path: "createdBy",
        select: "name email",
        model: AdminModel,
      })
      .populate({
        path: "updatedBy",
        select: "name email",
        model: AdminModel,
      })
      .lean();

    if (!entry) {
      return createSuccessResponse(
        null,
        StatusCodes.NOT_FOUND,
        "Office IP not found"
      );
    }

    return createSuccessResponse(entry);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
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

    const body = await request.json();
    const validatedData = UpdateOfficeIpSchema.parse(body);

    // Find the existing entry
    const existingEntry = await OfficeIpModel.findById(id);
    if (!existingEntry) {
      return createSuccessResponse(
        null,
        StatusCodes.NOT_FOUND,
        "Office IP not found"
      );
    }

    // Check if IP already exists (only if IP is being updated)
    if (
      validatedData.ip_address &&
      validatedData.ip_address !== existingEntry.ip_address
    ) {
      const duplicateIp = await OfficeIpModel.findOne({
        ip_address: validatedData.ip_address,
        _id: { $ne: id },
      });

      if (duplicateIp) {
        return createSuccessResponse(
          null,
          StatusCodes.CONFLICT,
          "This IP address already exists in office IP list"
        );
      }
    }

    // Store original data for logging
    const originalData = {
      ip_address: existingEntry.ip_address,
      description: existingEntry.description,
      is_active: existingEntry.is_active,
    };

    // Update the entry
    const updatedEntry = await OfficeIpModel.findByIdAndUpdate(
      id,
      {
        ...validatedData,
        updatedBy: session.user.id,
      },
      { new: true, runValidators: true }
    )
      .populate({
        path: "createdBy",
        select: "name email",
        model: AdminModel,
      })
      .populate({
        path: "updatedBy",
        select: "name email",
        model: AdminModel,
      });

    // Log activity for updating office IP
    try {
      const userAgent = request.headers.get("user-agent") || "unknown";
      const parser = new UAParser(userAgent);
      const deviceResult = parser.getDevice();
      const device_info = {
        type: deviceResult.type || "unknown",
        brand: deviceResult.vendor || undefined,
        model: deviceResult.model || undefined,
      };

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
        action_type: "update",
        entity_type: "office-ip",
        entity_id: id,
        description: `${session.user.name} updated office IP: ${originalData.ip_address}`,
        ip_address,
        user_agent: userAgent,
        device_info,
        location_info,
        status: "success",
        metadata: {
          original: originalData,
          updated: validatedData,
        },
      });
    } catch (logError) {
      console.error("Failed to log activity:", logError);
    }

    return createSuccessResponse(
      updatedEntry?.toJSON(),
      StatusCodes.OK,
      "Office IP updated successfully"
    );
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

    const entry = await OfficeIpModel.findByIdAndDelete(id);

    if (!entry) {
      return createSuccessResponse(
        null,
        StatusCodes.NOT_FOUND,
        "Office IP not found"
      );
    }

    // Log activity for deleting office IP
    try {
      const userAgent = request.headers.get("user-agent") || "unknown";
      const parser = new UAParser(userAgent);
      const deviceResult = parser.getDevice();
      const device_info = {
        type: deviceResult.type || "unknown",
        brand: deviceResult.vendor || undefined,
        model: deviceResult.model || undefined,
      };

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
        entity_type: "office-ip",
        entity_id: entry._id.toString(),
        description: `${session.user.name} removed office IP: ${entry.ip_address}`,
        ip_address,
        user_agent: userAgent,
        device_info,
        location_info,
        status: "success",
        metadata: {
          ip_address: entry.ip_address,
          description: entry.description,
          is_active: entry.is_active,
        },
      });
    } catch (logError) {
      console.error("Failed to log activity:", logError);
    }

    return createSuccessResponse(
      { id: entry._id },
      StatusCodes.OK,
      "Office IP removed successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
