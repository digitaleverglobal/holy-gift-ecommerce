import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, BadRequestError, NotFoundError } from "@/lib/errors/custom-errors";
import { requireEditComplaint, requireDeleteComplaint } from "@/features/admin/support/complaint/lib/permissions/complaintPermissions";
import { getTeamRecipients } from "@/features/admin/support/complaint/services/notificationService";
import {
  updateComplaintSchema,
  type UpdateComplaintInput,
} from "@/features/admin/support/complaint/validation/complaint.validation";
import { ComplaintTeamModel } from "@/features/admin/support/complaintTeam/schema/complaintTeam.schema";
import { SupportTicketCategoryModel } from "@/features/admin/support/supportTicketCategory/schema/supportTicketCategory.schema";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { createNotification } from "@/features/admin/notifications/server/notification-service";

// ═══════════════════════════════════════════════════════════════
// COMPLAINT DETAIL API ROUTE
// ═══════════════════════════════════════════════════════════════

/**
 * GET /api/admin/complaints/[id]
 * Get a single complaint by ID
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        { complaint: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot fetch complaints at this time."
      );
    }

    const { id } = await params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid complaint ID format");
    }

    await connectToDatabase();

    const complaint = await SupportModel.findOne({
      _id: id,
      ticket_type: "complaint",
    })
      .populate("support_category", "category_name")
      .populate("complaint_team", "_id team_name team_code specialization sla_config")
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
      .populate({
        path: "reassignment_history.from",
        select: "name email role",
        strictPopulate: false,
      })
      .populate({
        path: "reassignment_history.to",
        select: "name email role",
        strictPopulate: false,
      })
      .populate({
        path: "reassignment_history.reassigned_by",
        select: "name email role",
        strictPopulate: false,
      })
      .populate({
        path: "communications.sent_by",
        select: "name email role",
        strictPopulate: false,
      })
      .lean();

    if (!complaint) {
      throw new NotFoundError("Complaint not found");
    }

    // Check if SLA is breached
    const now = new Date();
    const isSlaBreached =
      complaint.sla_deadline &&
      new Date(complaint.sla_deadline) < now &&
      ["pending", "inprogress"].includes(complaint.status || "");

    // Calculate SLA percentage remaining
    let slaPercentageRemaining = 100;
    if (complaint.created_at && complaint.sla_deadline) {
      const createdAt = new Date(complaint.created_at);
      const slaDeadline = new Date(complaint.sla_deadline);
      const totalDuration = slaDeadline.getTime() - createdAt.getTime();
      const elapsed = now.getTime() - createdAt.getTime();
      slaPercentageRemaining = Math.max(
        0,
        Math.min(100, ((totalDuration - elapsed) / totalDuration) * 100)
      );
    }

    return createSuccessResponse({
      complaint: {
        id: complaint._id,
        ...complaint,
        _id: undefined,
        sla_breached: isSlaBreached,
        sla_percentage_remaining: Math.round(slaPercentageRemaining),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PUT /api/admin/complaints/[id]
 * Edit a complaint. Send only the fields that changed (see
 * updateComplaintSchema). Status can move between pending and inprogress
 * only; resolve, close, and escalate have their own actions.
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Permission check
    await requireEditComplaint();

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        { complaint: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot update complaints at this time."
      );
    }

    const { id } = await params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid complaint ID format");
    }

    const rawBody = await request.json().catch(() => ({}));
    if (rawBody?.escalation_level !== undefined) {
      throw new BadRequestError(
        "Use the escalation action so the reason and audit history are recorded"
      );
    }
    const body: UpdateComplaintInput = updateComplaintSchema.parse(rawBody);

    await connectToDatabase();

    const complaint = await SupportModel.findOne({
      _id: id,
      ticket_type: "complaint",
    });

    if (!complaint) {
      throw new NotFoundError("Complaint not found");
    }

    const isOpen = ["pending", "inprogress"].includes(complaint.status);
    if (body.status && body.status !== complaint.status && !isOpen) {
      throw new BadRequestError(
        `This complaint is ${complaint.status}; its status can no longer be changed here`
      );
    }

    const changed: string[] = [];
    const set = (field: string, value: unknown) => {
      const current = (complaint as any)[field];
      const same =
        current?.toString?.() === (value as any)?.toString?.() ||
        (current == null && (value === "" || value == null));
      if (same) return;
      (complaint as any)[field] = value;
      changed.push(field);
    };

    // Plain fields
    for (const field of [
      "customer_name",
      "title",
      "description",
      "priority",
      "status",
      "customer_satisfied",
      "customer_feedback",
    ] as const) {
      if (body[field] !== undefined) set(field, body[field]);
    }
    if (body.customer_email !== undefined) {
      set("customer_email", body.customer_email || undefined);
    }

    // Category must exist
    if (body.support_category !== undefined) {
      const category = await SupportTicketCategoryModel.findById(
        body.support_category
      )
        .select("_id")
        .lean();
      if (!category) throw new BadRequestError("Support category not found");
      set("support_category", body.support_category);
    }

    // Order link: resolve the invoice ID to the order, "" unlinks
    if (body.order_invoice_id !== undefined) {
      const invoiceId = body.order_invoice_id;
      if (!invoiceId) {
        set("order_invoice_id", undefined);
        set("order_id", undefined);
      } else if (invoiceId !== complaint.order_invoice_id) {
        const order = await OrderModel.findOne({ invoice_id: invoiceId })
          .select("_id invoice_id")
          .lean<{ _id: unknown; invoice_id: string }>();
        if (!order) {
          throw new BadRequestError(
            `Order with invoice ID "${invoiceId}" was not found`
          );
        }
        set("order_invoice_id", order.invoice_id);
        set("order_id", order._id);
      }
    }

    // Phone change: the customer's complaint stats are keyed by phone
    const previousNumber = complaint.customer_number;
    if (body.customer_number !== undefined) {
      set("customer_number", body.customer_number);
    }

    // Team or SLA priority change: recompute the SLA deadline
    const previousTeamId = complaint.complaint_team?.toString();
    const targetTeamId = body.complaint_team || previousTeamId;
    const teamChanged = !!body.complaint_team && body.complaint_team !== previousTeamId;
    const slaPriorityChanged =
      !!body.sla_priority && body.sla_priority !== complaint.sla_priority;

    if (teamChanged || slaPriorityChanged) {
      const team = targetTeamId
        ? await ComplaintTeamModel.findOne({ _id: targetTeamId, status: "active" })
        : null;
      if (teamChanged && !team) {
        throw new NotFoundError("Complaint team not found or inactive");
      }

      if (slaPriorityChanged) set("sla_priority", body.sla_priority);

      if (team) {
        const slaHours =
          team.sla_config?.[
            `${complaint.sla_priority}_hours` as keyof typeof team.sla_config
          ] || 72;
        // Counted from when the complaint was raised, so an edit cannot
        // restart the SLA clock
        const start = new Date(complaint.created_at ?? Date.now());
        const deadline = new Date(start.getTime() + Number(slaHours) * 3_600_000);
        complaint.sla_deadline = deadline;
        changed.push("sla_deadline");
        // Warnings were sent against the old deadline
        if (deadline > new Date()) {
          complaint.sla_warning_sent = false;
          complaint.sla_warning_first_sent = false;
          complaint.sla_warning_second_sent = false;
          complaint.sla_warning_critical_sent = false;
          complaint.sla_warning_level = 0;
          complaint.sla_breach_notified = false;
          complaint.sla_breach_at = undefined;
        }
      }

      if (teamChanged) {
        // Same as the assign action: the agent belonged to the old team
        complaint.reassignment_history = complaint.reassignment_history || [];
        (complaint.reassignment_history as any).push({
          from: complaint.assign_to,
          from_team: complaint.complaint_team,
          to_team: targetTeamId,
          reassigned_by: session.user._id,
          reassigned_at: new Date(),
          reason: "Team changed from the edit form",
        });
        (complaint as any).complaint_team = targetTeamId;
        (complaint as any).assign_to = null;
        (complaint as any).assign_by = session.user._id;
        if (isOpen) complaint.status = "pending";
        changed.push("complaint_team");
      }
    }

    if (changed.length === 0) {
      await complaint.populate(COMPLAINT_POPULATE);
      return createSuccessResponse({
        message: "Nothing to update",
        complaint: complaint.toJSON(),
      });
    }

    await complaint.save();

    if (changed.includes("customer_number")) {
      await moveCustomerComplaintStats({
        fromPhone: previousNumber,
        toPhone: complaint.customer_number,
        ticketNumber: complaint.ticket_number,
        status: complaint.status,
        customerName: complaint.customer_name,
        customerEmail: complaint.customer_email,
        createdAt: complaint.created_at,
      });
    }

    await ActivityLogModel.create({
      user_id: session.user._id,
      role: session.user.role,
      action_type: "update",
      entity_type: "complaint",
      entity_id: complaint._id.toString(),
      description: `${session.user.name} edited complaint ${complaint.ticket_number} (${changed.join(", ")})`,
      ip_address:
        request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown",
      user_agent: request.headers.get("user-agent") || "unknown",
      device_info: { type: "unknown" },
      status: "success",
      metadata: { ticket_number: complaint.ticket_number, changed },
    }).catch((error) =>
      console.error("Failed to log complaint edit:", error)
    );

    if (teamChanged && targetTeamId) {
      const recipients = await getTeamRecipients(targetTeamId).catch(() => []);
      const recipientIds = [...new Set(recipients.map((r) => r.user_id))];
      if (recipientIds.length) {
        await createNotification({
          type: "complaint.team_assigned",
          title: `Complaint assigned to your team: ${complaint.ticket_number}`,
          message: `${session.user.name} moved this ${complaint.priority || "medium"} priority complaint to your team.`,
          link: `/admin/complaints?search=${encodeURIComponent(complaint.ticket_number || id)}`,
          recipientUserIds: recipientIds,
          entityType: "complaint",
          entityId: complaint._id,
          metadata: {
            ticket_number: complaint.ticket_number,
            event: "team_assigned",
            team_id: targetTeamId,
          },
        }).catch((error) =>
          console.error("Failed to notify the new complaint team:", error)
        );
      }
    }

    await complaint.populate(COMPLAINT_POPULATE);

    return createSuccessResponse({
      message: "Complaint updated successfully",
      complaint: complaint.toJSON(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

const COMPLAINT_POPULATE = [
  { path: "support_category", select: "category_name" },
  { path: "complaint_team", select: "team_name team_code" },
  { path: "assign_to", select: "name email role", strictPopulate: false },
  { path: "assign_by", select: "name email role", strictPopulate: false },
];

/**
 * Moves one complaint between customers' complaint stats and history when its
 * phone number is edited (both are keyed by phone). Mirrors the bookkeeping in
 * the create and delete handlers.
 */
async function moveCustomerComplaintStats(args: {
  fromPhone?: string;
  toPhone: string;
  ticketNumber: string;
  status: string;
  customerName: string;
  customerEmail?: string;
  createdAt?: Date;
}) {
  const { CustomerModel } = await import(
    "@/features/admin/customer/schema/customerSchema"
  );
  const isOpen = args.status === "pending" || args.status === "inprogress";
  const isResolved = args.status === "resolved";

  try {
    if (args.fromPhone) {
      const previous = await CustomerModel.findOne({ phone: args.fromPhone });
      if (previous?.complaint_stats) {
        const stats = previous.complaint_stats;
        stats.total_complaints = Math.max(0, stats.total_complaints - 1);
        if (isOpen) stats.open_complaints = Math.max(0, stats.open_complaints - 1);
        if (isResolved) {
          stats.resolved_complaints = Math.max(0, stats.resolved_complaints - 1);
        }
        previous.complaint_history = (previous.complaint_history || []).filter(
          (h: any) => h.ticket_number !== args.ticketNumber
        );
        await previous.save();
      }
    }

    const historyEntry = {
      ticket_number: args.ticketNumber,
      ticket_type: "complaint",
      status: args.status,
      created_at: args.createdAt ?? new Date(),
    };
    const next = await CustomerModel.findOne({ phone: args.toPhone });
    if (next) {
      const stats = next.complaint_stats || {
        total_complaints: 0,
        open_complaints: 0,
        resolved_complaints: 0,
        escalated_complaints: 0,
        fcr_count: 0,
        sla_breach_count: 0,
      };
      stats.total_complaints += 1;
      if (isOpen) stats.open_complaints += 1;
      if (isResolved) stats.resolved_complaints += 1;
      next.complaint_stats = stats;
      next.complaint_history = [historyEntry, ...(next.complaint_history || [])];
      await next.save();
    } else {
      await CustomerModel.create({
        name: args.customerName,
        phone: args.toPhone,
        email: args.customerEmail,
        status: "active",
        complaint_stats: {
          total_complaints: 1,
          open_complaints: isOpen ? 1 : 0,
          resolved_complaints: isResolved ? 1 : 0,
          escalated_complaints: 0,
          fcr_count: 0,
          sla_breach_count: 0,
        },
        complaint_history: [historyEntry],
        risk_score: 10,
        vip_customer: false,
      });
    }
  } catch (error) {
    // The complaint itself is saved; stats are a derived summary
    console.error("Failed to move customer complaint stats:", error);
  }
}

/**
 * DELETE /api/admin/complaints/[id]
 * Delete a complaint (soft delete by changing status)
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Permission check
    await requireDeleteComplaint();

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        { complaint: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot delete complaints at this time."
      );
    }

    const { id } = await params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid complaint ID format");
    }

    await connectToDatabase();

    const complaint = await SupportModel.findOne({
      _id: id,
      ticket_type: "complaint",
    });

    if (!complaint) {
      throw new NotFoundError("Complaint not found");
    }

    // Only allow deletion of pending or resolved complaints
    if (complaint.status === "inprogress") {
      throw new Error("Cannot delete a complaint that is currently in progress");
    }

    // Store ticket info before deletion
    const ticketNumber = complaint.ticket_number;
    const customerNumber = complaint.customer_number;
    const complaintStatus = complaint.status; // Store status before deletion

    // Delete the complaint
    await SupportModel.deleteOne({ _id: id });

    // Update customer stats
    const { CustomerModel } = await import(
      "@/features/admin/customer/schema/customerSchema"
    );
    const customer = await CustomerModel.findOne({ phone: customerNumber });

    if (customer && customer.complaint_stats) {
      customer.complaint_stats.total_complaints = Math.max(
        0,
        customer.complaint_stats.total_complaints - 1
      );

      // Use string comparison to avoid type narrowing issues
      const statusStr = String(complaintStatus);
      if (statusStr === "pending" || statusStr === "inprogress") {
        customer.complaint_stats.open_complaints = Math.max(
          0,
          customer.complaint_stats.open_complaints - 1
        );
      } else if (statusStr === "resolved") {
        customer.complaint_stats.resolved_complaints = Math.max(
          0,
          customer.complaint_stats.resolved_complaints - 1
        );
      }

      // Remove from history
      customer.complaint_history = customer.complaint_history.filter(
        (h: any) => h.ticket_number !== ticketNumber
      );

      await customer.save();
    }

    return createSuccessResponse({
      message: "Complaint deleted successfully",
      ticket_number: ticketNumber,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
