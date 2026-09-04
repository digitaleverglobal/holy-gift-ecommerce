import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import { createSuccessResponse, handleApiError } from "@/lib/errors/error-handler";
import { AuthorizationError, BadRequestError } from "@/lib/errors/custom-errors";
import { canBulkDeleteComplaints } from "@/features/admin/support/complaint/lib/permissions/complaintPermissions";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");
    if (!(await canBulkDeleteComplaints())) {
      throw new AuthorizationError("You don't have permission to bulk delete complaints");
    }
    if (await isSafeModeActive()) {
      throw new BadRequestError("System is in safe mode. Complaints cannot be deleted.");
    }

    const body = await request.json();
    const ids = Array.from(new Set(Array.isArray(body.ids) ? body.ids : []))
      .filter((id): id is string => typeof id === "string");

    if (ids.length === 0 || ids.length > 100 || ids.some((id) => !OBJECT_ID_PATTERN.test(id))) {
      throw new BadRequestError("Provide between 1 and 100 valid complaint IDs");
    }

    await connectToDatabase();
    const complaints = await SupportModel.find({
      _id: { $in: ids },
      ticket_type: "complaint",
    }).select("_id ticket_number customer_number status").lean();

    if (complaints.length !== ids.length) {
      throw new BadRequestError("One or more selected complaints no longer exist");
    }

    const blocked = complaints.filter((complaint: any) => complaint.status === "inprogress");
    if (blocked.length > 0) {
      throw new BadRequestError(
        `Cannot delete in-progress complaints: ${blocked.map((item: any) => item.ticket_number).join(", ")}`
      );
    }

    await SupportModel.deleteMany({ _id: { $in: ids }, ticket_type: "complaint" });

    await Promise.all(
      complaints.map(async (complaint: any) => {
        const customer = await CustomerModel.findOne({ phone: complaint.customer_number });
        if (!customer?.complaint_stats) return;
        customer.complaint_stats.total_complaints = Math.max(0, customer.complaint_stats.total_complaints - 1);
        if (complaint.status === "pending") {
          customer.complaint_stats.open_complaints = Math.max(0, customer.complaint_stats.open_complaints - 1);
        } else if (complaint.status === "resolved") {
          customer.complaint_stats.resolved_complaints = Math.max(0, customer.complaint_stats.resolved_complaints - 1);
        }
        customer.complaint_history = customer.complaint_history.filter(
          (entry: any) => entry.ticket_number !== complaint.ticket_number
        );
        await customer.save();
      })
    );

    return createSuccessResponse({ deleted_count: complaints.length });
  } catch (error) {
    return handleApiError(error);
  }
}
