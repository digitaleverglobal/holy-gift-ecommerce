import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";

// ═══════════════════════════════════════════════════════════════
// CUSTOMER COMPLAINT HISTORY API ROUTE
// ═══════════════════════════════════════════════════════════════

/**
 * GET /api/admin/complaints/customer/[phone]
 * Get complaint history for a customer by phone number
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: { phone: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse({
        message: "System is in safe mode. Cannot fetch customer history at this time.",
        customer: null,
        tickets: [],
      });
    }

    const { phone } = params;

    if (!phone) {
      throw new NotFoundError("Phone number is required");
    }

    await connectToDatabase();

    // Find customer by phone
    let customer = await CustomerModel.findOne({ phone });

    // If customer doesn't exist in our system, fetch all tickets by phone
    const tickets = await SupportModel.find({
      customer_number: phone,
    })
      .populate("support_category", "category_name")
      .populate("complaint_team", "team_name team_code")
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
      .sort({ created_at: -1 })
      .lean();

    // Calculate statistics from tickets
    const totalTickets = tickets.length;
    const openTickets = tickets.filter(
      (t: any) => t.status === "pending" || t.status === "inprogress"
    ).length;
    const resolvedTickets = tickets.filter((t: any) => t.status === "resolved").length;
    const closedTickets = tickets.filter((t: any) => t.status === "closed").length;
    const escalatedTickets = tickets.filter((t: any) => t.escalation_level > 0).length;
    const fcrTickets = tickets.filter((t: any) => t.ticket_type === "fcr").length;
    const complaintTickets = tickets.filter((t: any) => t.ticket_type === "complaint").length;
    const slaBreached = tickets.filter((t: any) => t.sla_breach_at !== null).length;

    // Use customer data if exists, otherwise create from tickets
    let customerData: any = {
      phone,
      name: tickets.length > 0 ? tickets[0].customer_name : "Unknown",
      email: tickets.length > 0 ? tickets[0].customer_email : null,
    };

    if (customer) {
      customerData = {
        id: customer._id,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        status: customer.status,
        vip_customer: customer.vip_customer,
        risk_score: customer.risk_score,
        complaint_stats: customer.complaint_stats,
        complaint_history: customer.complaint_history,
        created_at: customer.created_at,
      };
    }

    // Group tickets by type
    const fcrTicketsList = tickets
      .filter((t: any) => t.ticket_type === "fcr")
      .map((t: any) => ({
        id: t._id,
        ...t,
        _id: undefined,
        __v: undefined,
      }));

    const complaintTicketsList = tickets
      .filter((t: any) => t.ticket_type === "complaint")
      .map((t: any) => ({
        id: t._id,
        ...t,
        _id: undefined,
        __v: undefined,
      }));

    return createSuccessResponse({
      customer: customerData,
      statistics: {
        total_tickets: totalTickets,
        open_tickets: openTickets,
        resolved_tickets: resolvedTickets,
        closed_tickets: closedTickets,
        escalated_tickets: escalatedTickets,
        fcr_tickets: fcrTickets,
        complaint_tickets: complaintTickets,
        sla_breached: slaBreached,
        resolution_rate: totalTickets > 0 ? Math.round(((resolvedTickets + closedTickets) / totalTickets) * 100) : 0,
      },
      tickets: {
        fcr: fcrTicketsList,
        complaint: complaintTicketsList,
        all: tickets.map((t: any) => ({
          id: t._id,
          ...t,
          _id: undefined,
          __v: undefined,
        })),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
