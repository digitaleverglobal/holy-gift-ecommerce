import type { NextRequest } from "next/server";
import { Types } from "mongoose";
import z from "zod";
import { connectToDatabase } from "@/database/db";
import { AdminModel, OrderModel } from "@/database/models";
import { RoleModel } from "@/features/admin/role/schema/role.schema";
import { OrderAutoAssignModel } from "@/features/admin/order-auto-assign/schema/orderAutoAssignSchema";
import { IN_PROGRESS_ORDER_STATUSES } from "@/features/admin/order-auto-assign/server/autoAssignOrder";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { checkUserPermission } from "@/lib/permissions/checkPermission";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { validateRequestBody } from "@/utils/validation";

async function requireAutoAssignPermission() {
  const session = await getServerAuthSession();
  if (!session?.user) {
    throw new AuthorizationError("Unauthorized");
  }
  const userId = String((session.user as any)._id || session.user.id);
  const { hasPermission } = await checkUserPermission(
    userId,
    PERMISSIONS.SETTINGS.ORDER_AUTO_ASSIGN,
  );
  if (!hasPermission) {
    throw new AuthorizationError(
      "You do not have permission to manage order auto-assign",
    );
  }
  return userId;
}

// GET - every employee with their auto-assign state and current workload
export async function GET() {
  try {
    await requireAutoAssignPermission();

    if (await isSafeModeActive()) {
      return createSuccessResponse({ employees: [], statuses: [] });
    }

    await connectToDatabase();

    const [admins, settings, workload, todayAssigned] = await Promise.all([
      AdminModel.find({ role: { $ne: "masteradmin" } })
        .select("name email phone image role admin_role isActive")
        .populate({ path: "admin_role", model: RoleModel, select: "role_name" })
        .sort({ name: 1 })
        .lean(),
      OrderAutoAssignModel.find().lean(),
      OrderModel.aggregate<{
        _id: Types.ObjectId;
        total: number;
        statuses: { k: string; v: number }[];
      }>([
        {
          $match: {
            assigned_to: { $ne: null },
            order_status: { $in: IN_PROGRESS_ORDER_STATUSES },
          },
        },
        {
          $group: {
            _id: { admin: "$assigned_to", status: "$order_status" },
            count: { $sum: 1 },
          },
        },
        {
          $group: {
            _id: "$_id.admin",
            total: { $sum: "$count" },
            statuses: { $push: { k: "$_id.status", v: "$count" } },
          },
        },
      ]),
      OrderModel.aggregate<{ _id: Types.ObjectId; count: number }>([
        {
          $match: {
            assigned_to: { $ne: null },
            assigned_at: {
              $gte: new Date(new Date().setHours(0, 0, 0, 0)),
            },
          },
        },
        { $group: { _id: "$assigned_to", count: { $sum: 1 } } },
      ]),
    ]);

    const settingsByAdmin = new Map(
      settings.map((s) => [String(s.admin), s]),
    );
    const workloadByAdmin = new Map(workload.map((w) => [String(w._id), w]));
    const todayByAdmin = new Map(
      todayAssigned.map((t) => [String(t._id), t.count]),
    );

    const employees = admins.map((admin: any) => {
      const id = String(admin._id);
      const setting = settingsByAdmin.get(id);
      const load = workloadByAdmin.get(id);
      const statusCounts = Object.fromEntries(
        IN_PROGRESS_ORDER_STATUSES.map((status) => [
          status,
          load?.statuses.find((s) => s.k === status)?.v || 0,
        ]),
      );

      return {
        _id: id,
        name: admin.name || "",
        email: admin.email,
        phone: admin.phone || "",
        image: admin.image || "",
        role: admin.role,
        role_name: admin.admin_role?.role_name || "",
        is_active: admin.isActive !== false,
        auto_assign_enabled: Boolean(setting?.enabled),
        last_auto_assigned_at: setting?.last_assigned_at || null,
        total_auto_assigned: setting?.total_auto_assigned || 0,
        assigned_today: todayByAdmin.get(id) || 0,
        in_progress_orders: load?.total || 0,
        in_progress_by_status: statusCounts,
      };
    });

    return createSuccessResponse({
      employees,
      statuses: IN_PROGRESS_ORDER_STATUSES,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

const toggleSchema = z.object({
  adminIds: z.array(z.string().min(1)).min(1, "Select at least one employee"),
  enabled: z.boolean(),
});

// PATCH - enable / disable auto-assign for one or more employees
export async function PATCH(request: NextRequest) {
  try {
    const userId = await requireAutoAssignPermission();
    await connectToDatabase();

    const { adminIds, enabled } = await validateRequestBody(
      request,
      toggleSchema,
    );

    const validIds = adminIds.filter((id) => Types.ObjectId.isValid(id));
    const admins = await AdminModel.find({
      _id: { $in: validIds },
      role: { $ne: "masteradmin" },
    })
      .select("_id isActive")
      .lean();

    if (admins.length !== adminIds.length) {
      throw new Error("One or more employees do not exist");
    }
    if (enabled && admins.some((a: any) => a.isActive === false)) {
      throw new Error("Inactive employees cannot be enabled for auto-assign");
    }

    await OrderAutoAssignModel.bulkWrite(
      admins.map((admin: any) => ({
        updateOne: {
          filter: { admin: admin._id },
          update: {
            $set: {
              enabled,
              updated_by: new Types.ObjectId(userId),
            },
          },
          upsert: true,
        },
      })),
    );

    return createSuccessResponse(
      { adminIds, enabled },
      200,
      enabled ? "Auto-assign enabled" : "Auto-assign disabled",
    );
  } catch (error) {
    return handleApiError(error);
  }
}
