import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import { ComplaintTeamModel } from "@/features/admin/support/complaintTeam/schema/complaintTeam.schema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { SupportTicketCategoryModel } from "@/features/admin/support/supportTicketCategory/schema/supportTicketCategory.schema";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  AuthorizationError,
  NotFoundError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { revalidatePath } from "next/cache";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { UAParser } from "ua-parser-js";
import axios from "axios";
import { uploadMultipleToSpaces } from "@/lib/uploadToCloud";
import {
  createComplaintSchema,
  type CreateComplaintInput,
} from "@/features/admin/support/complaint/validation/complaint.validation";
import { autoAssignComplaint } from "@/features/admin/support/complaint/services/assignmentService";
import {
  requireCreateComplaint,
  requireViewComplaints,
  canViewAllComplaints,
} from "@/features/admin/support/complaint/lib/permissions/complaintPermissions";
import { createNotification } from "@/features/admin/notifications/server/notification-service";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getTeamRecipients } from "@/features/admin/support/complaint/services/notificationService";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";

// ═══════════════════════════════════════════════════════════════
// 🆕 COMPLAINT SYSTEM API ROUTE
// ═══════════════════════════════════════════════════════════════

/**
 * POST /api/admin/complaints
 * Create a new complaint ticket
 *
 * This endpoint creates a complaint ticket with:
 * - ticket_type set to "complaint"
 * - SLA deadline calculation based on priority
 * - Team assignment
 * - Customer history tracking
 */
export async function POST(request: NextRequest) {
  try {
    // ═══════════════════════════════════════════════════════════════
    // STEP 1: Authentication & Authorization
    // ═══════════════════════════════════════════════════════════════

    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Permission check
    await requireCreateComplaint();

    // Safe mode check
    if (await isSafeModeActive()) {
      return createSuccessResponse(
        {
          message:
            "System is in safe mode. Cannot create complaints at this time.",
        },
        StatusCodes.SERVICE_UNAVAILABLE,
      );
    }

    // ═══════════════════════════════════════════════════════════════
    // STEP 2: Parse Request Data
    // ═══════════════════════════════════════════════════════════════

    const contentType = request.headers.get("content-type");
    let complaintData: CreateComplaintInput;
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
      const dataObj: any = {};
      formData.forEach((value, key) => {
        if (key === "attachments") return;
        dataObj[key] = value;
      });

      complaintData = createComplaintSchema.parse(dataObj);

      if (files.length > 0) {
        let uploadResults;
        try {
          uploadResults = await uploadMultipleToSpaces(files, "complaints");
        } catch (uploadError) {
          console.error("Upload service error:", uploadError);
          throw new Error(
            `File upload failed: ${uploadError instanceof Error ? uploadError.message : "Unknown error"}`,
          );
        }
        if (!uploadResults || !Array.isArray(uploadResults)) {
          console.error("Upload results invalid:", uploadResults);
          throw new Error(
            "File upload failed - no response from upload service",
          );
        }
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
      const body = await request.json();
      complaintData = createComplaintSchema.parse(body);
    }

    // ═══════════════════════════════════════════════════════════════
    // STEP 3: Connect to Database
    // ═══════════════════════════════════════════════════════════════

    await connectToDatabase();

    const orderInvoiceId = complaintData.order_invoice_id?.trim();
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

    // ═══════════════════════════════════════════════════════════════
    // STEP 3.5: Resolve Category Name to ID if needed
    // ═══════════════════════════════════════════════════════════════

    // If support_category is not a valid ObjectId, try to find category by name
    if (
      complaintData.support_category &&
      !complaintData.support_category.match(/^[0-9a-fA-F]{24}$/)
    ) {
      const category = await SupportTicketCategoryModel.findOne({
        category_name: {
          $regex: `^${complaintData.support_category.trim()}$`,
          $options: "i",
        },
        status: "active",
      });
      if (category) {
        (complaintData as any).support_category = category._id.toString();
      } else {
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
          `Category "${complaintData.support_category}" not found. Available categories: ${availableCategories || "None"}`,
        );
      }
    }

    // ═══════════════════════════════════════════════════════════════
    // STEP 4: Team & Agent Assignment (Auto or Manual)
    // ═══════════════════════════════════════════════════════════════

    let team = await ComplaintTeamModel.findOne({
      _id: complaintData.complaint_team,
      status: "active",
    });

    // If no team specified, use auto-assignment
    if (!team && !complaintData.complaint_team) {
      const autoAssignResult = await autoAssignComplaint(null, {
        priority: complaintData.sla_priority,
        category_id: complaintData.support_category,
        preferred_agent_id: complaintData.assign_to || undefined,
        skip_workload_balance: false,
      });

      if (!autoAssignResult.success || !autoAssignResult.team_id) {
        throw new NotFoundError(
          autoAssignResult.reason ||
            "No suitable team found for this complaint",
        );
      }

      // Load the assigned team
      team = await ComplaintTeamModel.findById(autoAssignResult.team_id);

      // Update complaint data with assigned values
      (complaintData as any).complaint_team = autoAssignResult.team_id;
      (complaintData as any).assign_to = autoAssignResult.assigned_agent_id;
    } else if (!team) {
      throw new NotFoundError("Complaint team not found or inactive");
    }

    // ═══════════════════════════════════════════════════════════════
    // STEP 5: Calculate SLA Deadline
    // ═══════════════════════════════════════════════════════════════

    const slaHours =
      team.sla_config[
        `${complaintData.sla_priority}_hours` as keyof typeof team.sla_config
      ] || 72;
    const slaDeadline = new Date(Date.now() + slaHours * 60 * 60 * 1000);

    // ═══════════════════════════════════════════════════════════════
    // STEP 6: Generate Ticket Number
    // ═══════════════════════════════════════════════════════════════

    const ticketNumber = await SupportModel.generateTicketNumber();

    // ═══════════════════════════════════════════════════════════════
    // STEP 7: Create Complaint Ticket
    // ═══════════════════════════════════════════════════════════════

    const complaint = new SupportModel({
      ...complaintData,
      ticket_number: ticketNumber,
      ticket_type: "complaint",
      order_id: linkedOrder?._id,
      order_invoice_id: linkedOrder?.invoice_id,
      sla_deadline: slaDeadline,
      escalation_level: 0,
      assign_by: session.user._id,
      status: complaintData.assign_to ? "inprogress" : "pending",
      priority: complaintData.priority || "medium",
      attachments: attachmentPaths.length > 0 ? attachmentPaths : undefined,
      reassignment_history: [],
      communications: [],
      sla_warning_sent: false,
      sla_warning_level: 0,
    });

    await complaint.save();

    // ═══════════════════════════════════════════════════════════════
    // STEP 8: Update Customer Complaint History
    // ═══════════════════════════════════════════════════════════════

    let customer = await CustomerModel.findOne({
      phone: complaintData.customer_number,
    });

    if (customer) {
      const stats = customer.complaint_stats || {
        total_complaints: 0,
        open_complaints: 0,
        resolved_complaints: 0,
        escalated_complaints: 0,
        fcr_count: 0,
        sla_breach_count: 0,
      };

      stats.total_complaints += 1;
      stats.open_complaints += 1;

      const history = customer.complaint_history || [];
      history.unshift({
        ticket_number: ticketNumber,
        ticket_type: "complaint",
        status: "pending",
        created_at: new Date(),
      });

      const escalationRate =
        stats.total_complaints > 0
          ? (stats.escalated_complaints / stats.total_complaints) * 100
          : 0;
      const breachRate =
        stats.total_complaints > 0
          ? (stats.sla_breach_count / stats.total_complaints) * 100
          : 0;
      const repeatFactor = Math.min(stats.total_complaints * 5, 50);

      const riskScore = Math.min(
        Math.round(
          (escalationRate * 0.4 + breachRate * 0.3 + repeatFactor) / 0.8,
        ),
        100,
      );

      await CustomerModel.updateOne(
        { _id: customer._id },
        {
          $set: {
            complaint_stats: stats,
            complaint_history: history,
            risk_score: riskScore,
          },
          $setOnInsert: {
            name: complaintData.customer_name,
            email: complaintData.customer_email,
            phone: complaintData.customer_number,
            status: "active",
          },
        },
      );
    } else {
      await CustomerModel.create({
        name: complaintData.customer_name,
        phone: complaintData.customer_number,
        email: complaintData.customer_email,
        status: "active",
        complaint_stats: {
          total_complaints: 1,
          open_complaints: 1,
          resolved_complaints: 0,
          escalated_complaints: 0,
          fcr_count: 0,
          sla_breach_count: 0,
        },
        complaint_history: [
          {
            ticket_number: ticketNumber,
            ticket_type: "complaint",
            status: "pending",
            created_at: new Date(),
          },
        ],
        risk_score: 10,
        vip_customer: false,
      });
    }

    // ═══════════════════════════════════════════════════════════════
    // STEP 9: Populate Related Fields
    // ═══════════════════════════════════════════════════════════════

    await complaint.populate([
      { path: "support_category", select: "category_name" },
      { path: "complaint_team", select: "_id team_name team_code" },
      { path: "assign_to", select: "name email role", strictPopulate: false },
      { path: "assign_by", select: "name email role", strictPopulate: false },
    ]);

    // ═══════════════════════════════════════════════════════════════
    // STEP 10: Log Activity
    // ═══════════════════════════════════════════════════════════════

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
    let location_info: { city?: string; country?: string } = {};

    if (
      ip_address !== "unknown" &&
      ip_address !== "::1" &&
      ip_address !== "127.0.0.1"
    ) {
      try {
        const response = await axios.get(
          `http://ip-api.com/json/${ip_address}`,
          { timeout: 5000 },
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
      action_type: "create",
      entity_type: "support-ticket",
      entity_id: complaint._id.toString(),
      description: `${session.user.name} created complaint ticket ${ticketNumber} for ${complaintData.customer_name}`,
      ip_address,
      user_agent: userAgent,
      device_info,
      location_info,
      status: "success",
      metadata: {
        ticket_number: ticketNumber,
        ticket_type: "complaint",
        customer_name: complaintData.customer_name,
        customer_number: complaintData.customer_number,
        complaint_team: team.team_name,
        sla_priority: complaintData.sla_priority,
        sla_deadline: slaDeadline.toISOString(),
        assigned_to: complaintData.assign_to,
      },
    });

    const teamRecipients = complaintData.assign_to
      ? []
      : await getTeamRecipients(team._id.toString());
    const recipientUserIds = complaintData.assign_to
      ? [complaintData.assign_to]
      : [...new Set(teamRecipients.map((recipient) => recipient.user_id))];

    // Notification delivery is best-effort; complaint creation must still succeed.
    await createNotification({
      type: "complaint.created",
      title: `New complaint: ${ticketNumber}`,
      message: `${complaintData.customer_name} submitted a ${complaintData.priority || "medium"} priority complaint.`,
      link: `/admin/complaints?search=${encodeURIComponent(ticketNumber)}`,
      requiredPermission: recipientUserIds.length
        ? undefined
        : PERMISSIONS.COMPLAINT.VIEW_ALL,
      recipientUserIds: recipientUserIds.length ? recipientUserIds : undefined,
      entityType: "complaint",
      entityId: complaint._id,
      metadata: {
        ticket_number: ticketNumber,
        event: "created",
        priority: complaintData.priority || "medium",
      },
    }).catch((error) =>
      console.error("Failed to create complaint notification:", error),
    );

    // ═══════════════════════════════════════════════════════════════
    // STEP 11: Return Response
    // ═══════════════════════════════════════════════════════════════

    revalidatePath("/admin/complaints");
    revalidatePath("/admin/support");

    return createSuccessResponse(
      {
        message: "Complaint ticket created successfully",
        complaint: complaint.toJSON(),
        sla_deadline: slaDeadline.toISOString(),
        ticket_number: ticketNumber,
      },
      StatusCodes.CREATED,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * GET /api/admin/complaints
 * List all complaints with filtering and pagination
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Permission check
    await requireViewComplaints();

    if (await isSafeModeActive()) {
      return createSuccessResponse({
        complaints: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
        filters: {},
      });
    }

    const searchParams = new URL(request.url).searchParams;
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const ticketType = searchParams.get("ticket_type") || "complaint";
    const slaPriority = searchParams.get("sla_priority");
    const complaintTeam = searchParams.get("complaint_team");
    const escalationLevel = searchParams.get("escalation_level");
    const slaBreached = searchParams.get("sla_breached");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 100);
    const sort = searchParams.get("sort") || "created_at";
    const order = searchParams.get("order") || "desc";

    const filter: any = {
      ticket_type: ticketType,
    };

    const isPrivilegedAdmin =
      session.user.role === "superadmin" || session.user.role === "masteradmin";
    const canViewAll = isPrivilegedAdmin || (await canViewAllComplaints());

    if (!canViewAll) {
      const memberTeamIds = await ComplaintTeamModel.find({
        status: "active",
        $or: [
          { team_leader: session.user._id },
          {
            team_members: {
              $elemMatch: {
                agent: session.user._id,
                active: true,
              },
            },
          },
        ],
      }).distinct("_id");

      filter.$and = [
        {
          $or: [
            { assign_to: session.user._id },
            { complaint_team: { $in: memberTeamIds } },
          ],
        },
      ];
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (slaPriority) filter.sla_priority = slaPriority;
    if (complaintTeam) filter.complaint_team = complaintTeam;
    if (escalationLevel) filter.escalation_level = parseInt(escalationLevel);

    if (slaBreached === "true") {
      filter.sla_deadline = { $lt: new Date() };
      filter.status = { $in: ["pending", "inprogress"] };
    } else if (slaBreached === "false") {
      filter.$or = [
        { sla_deadline: { $gte: new Date() } },
        { sla_deadline: { $exists: false } },
        { sla_deadline: null },
        { status: { $in: ["resolved", "closed"] } },
      ];
    }

    if (search) {
      const searchFilter = [
        { title: { $regex: search, $options: "i" } },
        { ticket_number: { $regex: search, $options: "i" } },
        { customer_name: { $regex: search, $options: "i" } },
        { customer_number: { $regex: search, $options: "i" } },
        { order_invoice_id: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchFilter }];
        delete filter.$or;
      } else {
        filter.$or = searchFilter;
      }
    }

    await connectToDatabase();

    const skip = (page - 1) * limit;
    const sortObj: Record<string, 1 | -1> = {
      [sort]: order === "asc" ? 1 : -1,
    };

    const activeFilter = {
      ...filter,
      status: { $in: ["pending", "inprogress"] },
    };
    const [
      complaints,
      total,
      pending,
      inprogress,
      resolved,
      closed,
      escalated,
      breached,
      warnings,
    ] = await Promise.all([
      SupportModel.find(filter)
        .populate("support_category", "category_name")
        .populate("complaint_team", "_id team_name team_code")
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
      SupportModel.countDocuments({ ...filter, status: "pending" }),
      SupportModel.countDocuments({ ...filter, status: "inprogress" }),
      SupportModel.countDocuments({ ...filter, status: "resolved" }),
      SupportModel.countDocuments({ ...filter, status: "closed" }),
      SupportModel.countDocuments({ ...filter, escalation_level: { $gt: 0 } }),
      SupportModel.countDocuments({
        ...activeFilter,
        sla_deadline: { $lt: new Date() },
      }),
      SupportModel.countDocuments({
        ...activeFilter,
        sla_warning_level: { $gt: 0 },
        sla_deadline: { $gte: new Date() },
      }),
    ]);

    return createSuccessResponse({
      complaints: complaints.map((c: any) => ({
        id: c._id,
        ...c,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      summary: {
        total_complaints: total,
        open_complaints: pending,
        inprogress_complaints: inprogress,
        resolved_complaints: resolved,
        closed_complaints: closed,
        escalated_complaints: escalated,
        sla_breached: breached,
        sla_warnings: warnings,
        fcr_converted_to_complaint: 0,
      },
      filters: {
        status,
        priority,
        ticket_type: ticketType,
        sla_priority: slaPriority,
        complaint_team: complaintTeam,
        escalation_level: escalationLevel,
        sla_breached: slaBreached,
        search,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
