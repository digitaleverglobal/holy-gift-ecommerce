import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import {
  createSupportSchema,
  paginationSchema,
} from "@/features/admin/support/support/validation/support.validation";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import { SupportTicketCategoryModel } from "@/features/admin/support/supportTicketCategory/schema/supportTicketCategory.schema";
import { StatusCodes } from "http-status-codes";
import { authOptions, getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { UAParser } from "ua-parser-js";
import axios from "axios";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    // const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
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

      const [
        totalTickets,
        pendingTickets,
        inprogressTickets,
        resolvedTickets,
        closedTickets,
        highPriorityTickets,
        recentTickets,
        ticketsByCategory,
      ] = await Promise.all([
        SupportModel.countDocuments(),
        SupportModel.countDocuments({ status: "pending" }),
        SupportModel.countDocuments({ status: "inprogress" }),
        SupportModel.countDocuments({ status: "resolved" }),
        SupportModel.countDocuments({ status: "closed" }),
        SupportModel.countDocuments({ priority: "high" }),
        SupportModel.countDocuments({ created_at: { $gte: thirtyDaysAgo } }),
        SupportModel.aggregate([
          {
            $lookup: {
              from: "supportticketcategories",
              localField: "support_category",
              foreignField: "_id",
              as: "categoryInfo",
            },
          },
          {
            $group: {
              _id: "$support_category",
              category: {
                $first: { $arrayElemAt: ["$categoryInfo.category_name", 0] },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { count: -1 } },
        ]),
      ]);

      const summaryData = {
        total_tickets: totalTickets,
        pending_tickets: pendingTickets,
        inprogress_tickets: inprogressTickets,
        resolved_tickets: resolvedTickets,
        closed_tickets: closedTickets,
        high_priority_tickets: highPriorityTickets,
        tickets_by_category: ticketsByCategory.slice(0, 5),
        recent_tickets: recentTickets,
      };

      return createSuccessResponse(summaryData);
    }

    // Regular listing with pagination
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Get filter parameters
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const category = searchParams.get("category");
    const assigned_to = searchParams.get("assigned_to");
    const search = searchParams.get("search");

    // Build filter object
    const filter: any = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.support_category = category;
    if (assigned_to) filter.assign_to = assigned_to;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { ticket_number: { $regex: search, $options: "i" } },
        { customer_name: { $regex: search, $options: "i" } },
        { customer_email: { $regex: search, $options: "i" } },
      ];
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // Fetch supports with pagination and population
    const [supports, total] = await Promise.all([
      SupportModel.find(filter)
        .populate("support_category", "category_name")
        .populate({
          path: "assign_to",
          select: "name email role",
          strictPopulate: false,
        })
        .populate({
          path: "assign_by",
          select: "name email role",
          strictPopulate: false,
        })
        .populate({
          path: "completed_by",
          select: "name email role",
          strictPopulate: false,
        })
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      SupportModel.countDocuments(filter),
    ]);

    // Transform the response to ensure user fields are properly formatted
    const transformedSupports = supports.map((support: any) => {
      // Remove MongoDB internal fields
      const { _id, __v, ...cleanSupport } = support;

      return {
        id: _id,
        ...cleanSupport,
        // Ensure populated fields are properly formatted
        assign_by: support.assign_by
          ? {
              id: support.assign_by._id || support.assign_by,
              name: support.assign_by.name || "Unknown",
              email: support.assign_by.email || "No email",
              role: support.assign_by.role || "admin",
            }
          : null,
        assign_to: support.assign_to
          ? {
              id: support.assign_to._id || support.assign_to,
              name: support.assign_to.name || "Unknown",
              email: support.assign_to.email || "No email",
              role: support.assign_to.role || "admin",
            }
          : null,
        completed_by: support.completed_by
          ? {
              id: support.completed_by._id || support.completed_by,
              name: support.completed_by.name || "Unknown",
              email: support.completed_by.email || "No email",
              role: support.completed_by.role || "admin",
            }
          : null,
      };
    });

    const response = {
      supports: transformedSupports,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        status: status || null,
        priority: priority || null,
        category: category || null,
        assigned_to: assigned_to || null,
        search: search || null,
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

    // Validate request body
    const supportData = await validateRequestBody(request, createSupportSchema);

    // Connect to database
    await connectToDatabase();

    // Verify that the category exists
    const categoryExists = await SupportTicketCategoryModel.findById(
      supportData.support_category
    );
    if (!categoryExists) {
      return createSuccessResponse(
        { message: "Invalid support category" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Generate unique ticket number
    const ticketNumber = await SupportModel.generateTicketNumber();

    // Create support ticket
    const support = new SupportModel({
      ...supportData,
      ticket_number: ticketNumber,
      assign_by: session.user._id, // Use user.id instead of user.userId
    });
    await support.save();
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
      action_type: "create",
      entity_type: "support-ticket",
      entity_id: support._id.toString(),
      description: `${session.user.name} created support ticket ${ticketNumber} for ${supportData.customer_name}`,
      ip_address,
      user_agent: userAgent,
      device_info,
      location_info,
      status: "success",
      metadata: {
        ticket_number: ticketNumber,
        customer_email: supportData.customer_email,
        support_category: categoryExists.category_name,
      },
    });
    // Populate related fields before returning
    await support.populate([
      { path: "support_category", select: "category_name" },
      { path: "assign_to", select: "name email role", strictPopulate: false },
      { path: "assign_by", select: "name email role", strictPopulate: false },
      {
        path: "completed_by",
        select: "name email role",
        strictPopulate: false,
      },
    ]);
    revalidatePath("/admin/support");
    return createSuccessResponse(support.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
