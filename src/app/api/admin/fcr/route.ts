/**
 * ═══════════════════════════════════════════════════════════════
 * FCR TICKETS API ENDPOINT
 * ═══════════════════════════════════════════════════════════════
 *
 * GET /api/admin/fcr - List FCR tickets with filters
 * POST /api/admin/fcr - Create new FCR ticket
 */

import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { SupportTicketCategoryModel } from "@/features/admin/support/supportTicketCategory/schema/supportTicketCategory.schema";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { StatusCodes } from "http-status-codes";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import {
  canManageFCR,
  canCreateFCR,
} from "@/features/admin/support/complaint/lib/permissions/complaintPermissions";
import { revalidatePath } from "next/cache";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { UAParser } from "ua-parser-js";
import { uploadMultipleToSpaces } from "@/lib/uploadToCloud";

/**
 * GET /api/admin/fcr
 * List FCR tickets with optional filters
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Permission check
    if (!(await canManageFCR())) {
      throw new AuthorizationError(
        "You don't have permission to view FCR tickets",
      );
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse({
        fcr_tickets: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
        filters: {},
      });
    }

    const searchParams = new URL(request.url).searchParams;

    // Build query filter for FCR tickets only
    const filter: any = {
      ticket_type: "fcr",
    };

    // Apply filters
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const assignTo = searchParams.get("assign_to");
    const customerNumber = searchParams.get("customer_number");
    const category = searchParams.get("category");
    const startDate = searchParams.get("start_date");
    const endDate = searchParams.get("end_date");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 100);
    const sort = searchParams.get("sort") || "created_at";
    const order = searchParams.get("order") || "desc";

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assignTo) filter.assign_to = assignTo;
    if (customerNumber) filter.customer_number = customerNumber;
    if (category) filter.support_category = category;

    // Date range filters
    if (startDate || endDate) {
      filter.created_at = {};
      if (startDate) {
        filter.created_at.$gte = new Date(startDate);
      }
      if (endDate) {
        filter.created_at.$lte = new Date(endDate);
      }
    }

    // Search filter
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { ticket_number: { $regex: search, $options: "i" } },
        { customer_name: { $regex: search, $options: "i" } },
        { customer_number: { $regex: search, $options: "i" } },
        { order_invoice_id: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    await connectToDatabase();

    const skip = (page - 1) * limit;
    const sortObj: Record<string, 1 | -1> = {
      [sort]: order === "asc" ? 1 : -1,
    };

    const [tickets, total] = await Promise.all([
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
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      SupportModel.countDocuments(filter),
    ]);

    return createSuccessResponse({
      fcr_tickets: tickets.map((c: any) => ({
        id: c._id,
        ...c,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        status,
        priority,
        assign_to: assignTo,
        customer_number: customerNumber,
        category,
        start_date: startDate,
        end_date: endDate,
        search,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/admin/fcr
 * Create a new FCR ticket
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Permission check
    if (!(await canCreateFCR())) {
      throw new AuthorizationError(
        "You don't have permission to create FCR tickets",
      );
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        {
          message:
            "System is in safe mode. Cannot create FCR tickets at this time.",
        },
        StatusCodes.SERVICE_UNAVAILABLE,
      );
    }

    const contentType = request.headers.get("content-type");
    let fcrData: any;
    let attachmentPaths: string[] = [];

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
      fcrData = Object.fromEntries(formData);

      if (files.length > 0) {
        const uploadResults = await uploadMultipleToSpaces(files, "fcr");
        const failedUploads = uploadResults.filter((result) => !result.success);
        if (failedUploads.length > 0) {
          throw new Error(
            `Failed to upload ${failedUploads.length} file(s): ${failedUploads
              .map((r) => r.error)
              .join(", ")}`,
          );
        }
        attachmentPaths = uploadResults
          .map((result) => result.relativePath)
          .filter((path): path is string => path !== undefined);
      }
    } else {
      fcrData = await request.json();
    }

    // Validate required fields
    const requiredFields = [
      "title",
      "customer_name",
      "customer_number",
      "description",
    ];
    const missingFields = requiredFields.filter((field) => !fcrData[field]);

    if (missingFields.length > 0) {
      throw new BadRequestError(
        `Missing required fields: ${missingFields.join(", ")}`,
      );
    }

    await connectToDatabase();

    const orderInvoiceId = String(fcrData.order_invoice_id || "").trim();
    const linkedOrder = orderInvoiceId
      ? await OrderModel.findOne({ invoice_id: orderInvoiceId }).select(
          "_id invoice_id",
        )
      : null;
    if (orderInvoiceId && !linkedOrder) {
      throw new BadRequestError(
        `Order with invoice ID "${orderInvoiceId}" was not found`,
      );
    }

    // Resolve category name to ID if needed (handle hardcoded category names from FCR dialog)
    let categoryId = fcrData.category_id;
    if (categoryId && !categoryId.match(/^[0-9a-fA-F]{24}$/)) {
      const category = await SupportTicketCategoryModel.findOne({
        category_name: { $regex: `^${categoryId.trim()}$`, $options: "i" },
        status: "active",
      });
      if (category) {
        categoryId = category._id.toString();
      } else {
        // If category not found, try to find a default category or throw error
        // Get all active categories for better error message
        const allCategories = await SupportTicketCategoryModel.find({
          status: "active",
        })
          .select("category_name")
          .lean();
        const availableCategories = allCategories
          .map((c: any) => c.category_name)
          .join(", ");
        throw new BadRequestError(
          `Category "${categoryId}" not found. Available categories: ${availableCategories || "None"}`,
        );
      }
    }

    // Generate ticket number
    const ticketNumber = await SupportModel.generateTicketNumber();

    // Create FCR ticket
    const ticket = new SupportModel({
      ticket_number: ticketNumber,
      ticket_type: "fcr",
      order_id: linkedOrder?._id,
      order_invoice_id: linkedOrder?.invoice_id,
      title: fcrData.title,
      customer_name: fcrData.customer_name,
      customer_number: fcrData.customer_number,
      customer_email: fcrData.customer_email || "",
      description: fcrData.description,
      support_category: categoryId,
      status: fcrData.assign_to ? "inprogress" : "pending",
      priority: fcrData.priority || "low",
      attachments: attachmentPaths.length > 0 ? attachmentPaths : undefined,
      assign_by: session.user._id,
      assign_to: fcrData.assign_to || null,
      created_at: new Date(),
      updated_at: new Date(),
    });

    await ticket.save();

    // Populate for response
    await ticket.populate([
      { path: "support_category", select: "category_name" },
      { path: "assign_to", select: "name email role", strictPopulate: false },
      { path: "assign_by", select: "name email role", strictPopulate: false },
    ]);

    // Log activity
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

    await ActivityLogModel.create({
      user_id: session.user._id,
      role: session.user.role,
      action_type: "create",
      entity_type: "fcr-ticket",
      entity_id: ticket._id.toString(),
      description: `${session.user.name} created FCR ticket ${ticketNumber} for ${fcrData.customer_name}`,
      ip_address,
      user_agent: userAgent,
      device_info,
      status: "success",
      metadata: {
        ticket_number: ticketNumber,
        ticket_type: "fcr",
        customer_name: fcrData.customer_name,
        customer_number: fcrData.customer_number,
      },
    });

    revalidatePath("/admin/fcr");
    revalidatePath("/admin/support");

    return createSuccessResponse(
      {
        message: "FCR ticket created successfully",
        ticket: ticket.toJSON(),
        ticket_number: ticketNumber,
      },
      StatusCodes.CREATED,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
