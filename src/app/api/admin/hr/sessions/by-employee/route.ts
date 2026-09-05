import type { NextRequest } from "next/server";
import { z } from "zod";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  requireAnyEmployeePermission,
  requireEmployeePermission,
} from "@/features/admin/hr/lib/authorization";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { EmployeeSessionModel } from "@/features/admin/hr/schema/employeeSession.schema";
import { calculateSessionTotals } from "@/features/admin/hr/schema/employeeSession.schema";
const querySchema = z.object({
  admin_id: z.string().regex(/^[a-f\d]{24}$/i),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export async function GET(request: NextRequest) {
  try {
    const auth = await getServerAuthSession();
    const id = auth?.user?._id?.toString();
    if (!id) throw new AuthorizationError("Unauthorized");
    const query = querySchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (query.admin_id === id)
      await requireAnyEmployeePermission(id, [
        PERMISSIONS.HR.OWN_SESSION,
        PERMISSIONS.HR.ATTENDANCE,
      ]);
    else await requireEmployeePermission(id, PERMISSIONS.HR.ATTENDANCE);
    await connectToDatabase();
    const records = await EmployeeSessionModel.find({
      admin_id: query.admin_id,
      day_key: { $gte: query.start_date, $lte: query.end_date },
    })
      .sort({ login_time: 1 })
      .lean();
    const sessions = records.map((session) => {
      const totals = calculateSessionTotals(session as any);
      return {
        ...session,
        total_work_duration: totals.workMinutes,
        total_break_duration: totals.breakMinutes,
        total_idle_duration: totals.idleMinutes,
      };
    });
    return createSuccessResponse({ sessions });
  } catch (error) {
    return handleApiError(error);
  }
}
