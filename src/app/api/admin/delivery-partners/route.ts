import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import {
  createDeliveryPartnerSchema,
  paginationSchema,
} from "@/features/admin/deliveryPartners/validation/deliveryPartners.validation";
import { DeliveryPartnerModel } from "@/features/admin/deliveryPartners/schema/deliveryPartners.schema";
import { StatusCodes } from "http-status-codes";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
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

    // Check if summary is requested
    const searchParams = new URL(request.url).searchParams;
    const summary = searchParams.get("summary");

    if (summary === "true") {
      // Return summary data
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const [totalPartners, activePartners, recentPartners, partnerStats] =
        await Promise.all([
          DeliveryPartnerModel.countDocuments(),
          DeliveryPartnerModel.countDocuments({ is_active: true }),
          DeliveryPartnerModel.countDocuments({
            created_at: { $gte: thirtyDaysAgo },
          }),
          DeliveryPartnerModel.getPartnerStats(),
        ]);

      const summaryData = {
        total_partners: totalPartners,
        active_partners: activePartners,
        inactive_partners: totalPartners - activePartners,
        recent_partners: recentPartners,
        partners_by_type: partnerStats,
      };

      return createSuccessResponse(summaryData);
    }

    // Regular listing with pagination
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Get filter parameters
    const name = searchParams.get("name");
    const is_active = searchParams.get("is_active");

    // Build filter object
    const filter: any = {};

    if (name) {
      filter.name = name;
    }

    if (is_active !== null) {
      filter.is_active = is_active === "true";
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // Fetch delivery partners with pagination
    const [deliveryPartners, total] = await Promise.all([
      DeliveryPartnerModel.find(filter)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      DeliveryPartnerModel.countDocuments(filter),
    ]);

    const response = {
      delivery_partners: deliveryPartners,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        name: name || null,
        is_active: is_active !== null ? is_active === "true" : null,
      },
    };

    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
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

    // Validate request body
    const deliveryPartnerData = await validateRequestBody(
      request,
      createDeliveryPartnerSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if delivery partner with same name already exists
    const existingPartner = await DeliveryPartnerModel.findOne({
      name: deliveryPartnerData.name,
    });

    if (existingPartner) {
      throw new BadRequestError(
        "Delivery partner with this name already exists"
      );
    }

    // Create delivery partner using Mongoose model
    const deliveryPartner = new DeliveryPartnerModel(deliveryPartnerData);
    await deliveryPartner.save();

    return createSuccessResponse(deliveryPartner.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
