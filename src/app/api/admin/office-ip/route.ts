import { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { OfficeIpModel } from "@/features/admin/ip-mobile-blocked/schema/officeIpModel";
import {
  CreateOfficeIpSchema,
  OfficeIpQuerySchema,
} from "@/features/admin/ip-mobile-blocked/validation/officeIpValidation";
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

    const { page, limit, search, is_active, sortBy, sortOrder } =
      OfficeIpQuerySchema.parse(queryParams);

    // Build query
    const query: any = {};

    if (is_active !== undefined) {
      query.is_active = is_active;
    }

    if (search) {
      query.$or = [
        { ip_address: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    // Build sort object
    const sort: any = {};
    sort[sortBy] = sortOrder === "asc" ? 1 : -1;

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Execute query with pagination
    const [entries, totalItems] = await Promise.all([
      OfficeIpModel.find(query)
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
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      OfficeIpModel.countDocuments(query),
    ]);

    const totalPages = Math.ceil(totalItems / limit);

    return createSuccessResponse(
      {
        data: entries,
        pagination: {
          currentPage: page,
          totalPages,
          totalDocuments: totalItems,
          limit,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      },
      StatusCodes.OK,
      "Office IP addresses retrieved successfully"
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
    const validatedData = CreateOfficeIpSchema.parse(body);

    // Check if IP already exists
    const existingIp = await OfficeIpModel.findOne({
      ip_address: validatedData.ip_address,
    });

    if (existingIp) {
      // Log activity for attempted duplicate IP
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
          entity_type: "office-ip",
          entity_id: existingIp._id.toString(),
          description: `${session.user.name} attempted to add office IP: ${validatedData.ip_address} (already exists)`,
          ip_address,
          user_agent: userAgent,
          device_info,
          location_info: {},
          status: "warning",
          metadata: {
            ip_address: validatedData.ip_address,
            description: validatedData.description,
            reason: "duplicate_ip",
          },
        });
      } catch (logError) {
        console.error("Failed to log activity:", logError);
      }

      return createSuccessResponse(
        null,
        StatusCodes.CONFLICT,
        "This IP address already exists in office IP list"
      );
    }

    // Create new office IP
    const officeIp = new OfficeIpModel({
      ...validatedData,
      createdBy: session.user.id,
    });

    await officeIp.save();

    // Populate createdBy field for response
    await officeIp.populate({
      path: "createdBy",
      select: "name email",
      model: AdminModel,
    });

    // Log activity for creating office IP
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
        action_type: "create",
        entity_type: "office-ip",
        entity_id: officeIp._id.toString(),
        description: `${session.user.name} added office IP: ${validatedData.ip_address}`,
        ip_address,
        user_agent: userAgent,
        device_info,
        location_info,
        status: "success",
        metadata: {
          ip_address: validatedData.ip_address,
          description: validatedData.description,
          is_active: validatedData.is_active,
        },
      });
    } catch (logError) {
      console.error("Failed to log activity:", logError);
    }

    return createSuccessResponse(
      officeIp.toJSON(),
      StatusCodes.CREATED,
      "Office IP added successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
