import { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { BlockedEntryModel } from "@/features/admin/ip-mobile-blocked/schema/blockedEntryModel";
import {
  CreateBlockedEntrySchema,
  BlockedEntryQuerySchema,
} from "@/features/admin/ip-mobile-blocked/validation/blockedEntryValidation";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { StatusCodes } from "http-status-codes";
import { AdminModel } from "@/database/models";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { UAParser } from "ua-parser-js";
import axios from "axios";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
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

    // Parse query parameters
    const url = new URL(request.url);
    const queryParams = Object.fromEntries(url.searchParams.entries());

    const { page, limit, search, type, sortBy, sortOrder } =
      BlockedEntryQuerySchema.parse(queryParams);

    // Build query
    const query: any = {};

    if (type) {
      query.type = type;
    }

    if (search) {
      query.$or = [
        { value: { $regex: search, $options: "i" } },
        { note: { $regex: search, $options: "i" } },
      ];
    }

    // Build sort object
    const sort: any = {};
    sort[sortBy] = sortOrder === "asc" ? 1 : -1;

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Execute query with pagination
    const [entries, totalItems] = await Promise.all([
      BlockedEntryModel.find(query)
        .populate({
          path: "createdBy",
          select: "name email",
          model: AdminModel,
        })
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      BlockedEntryModel.countDocuments(query),
    ]);

    const totalPages = Math.ceil(totalItems / limit);

    return createSuccessResponse(
      {
        entries,
        pagination: {
          currentPage: page,
          totalPages,
          totalItems,
          limit,
        },
      },
      StatusCodes.OK,
      "Blocked entries retrieved successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const validatedData = CreateBlockedEntrySchema.parse(body);

    // Check if entry already exists
    const existingEntry = await BlockedEntryModel.findOne({
      type: validatedData.type,
      value: validatedData.value,
    });

    if (existingEntry) {
      // Log activity for attempted duplicate block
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

        await ActivityLogModel.create({
          user_id: session.user.id,
          role: session.user.role,
          action_type: "create",
          entity_type: "ip-mobile-blocked",
          entity_id: existingEntry._id.toString(),
          description: `${session.user.name} attempted to block ${validatedData.type}: ${validatedData.value} (already blocked)`,
          ip_address,
          user_agent: userAgent,
          device_info,
          location_info: {},
          status: "warning",
          metadata: {
            type: validatedData.type,
            value: validatedData.value,
            note: validatedData.note,
            reason: "duplicate_entry",
          },
        });
      } catch (logError) {
        console.error("Failed to log activity:", logError);
      }

      return createSuccessResponse(
        null,
        StatusCodes.CONFLICT,
        `This ${validatedData.type} is already blocked`
      );
    }

    // Create new blocked entry
    const blockedEntry = new BlockedEntryModel({
      ...validatedData,
      createdBy: session.user.id,
    });

    await blockedEntry.save();

    // Populate createdBy field for response
    await blockedEntry.populate({
      path: "createdBy",
      select: "name email",
      model: AdminModel,
    });

    // Log activity for creating blocked entry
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
        action_type: "create",
        entity_type: "ip-mobile-blocked",
        entity_id: blockedEntry._id.toString(),
        description: `${session.user.name} blocked ${validatedData.type}: ${validatedData.value}`,
        ip_address,
        user_agent: userAgent,
        device_info,
        location_info,
        status: "success",
        metadata: {
          type: validatedData.type,
          value: validatedData.value,
          note: validatedData.note,
        },
      });
    } catch (logError) {
      console.error("Failed to log activity:", logError);
      // Don't fail the main request if logging fails
    }

    return createSuccessResponse(
      blockedEntry.toJSON(),
      StatusCodes.CREATED,
      "Entry blocked successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
