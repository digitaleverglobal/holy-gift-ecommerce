import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import {
  OrderModel,
  OrderItemModel,
} from "@/features/admin/orders/schema/orderSchema";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";

function paymentStatusFromNumbers(
  paid: number,
  due: number
): "full_due" | "full_paid" | "semi_paid" {
  if (paid <= 0 && due > 0) return "full_due";
  if (paid > 0 && due > 0) return "semi_paid";
  return "full_paid";
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      const url = new URL(request.url);
      const page = Math.max(1, Number(url.searchParams.get("page") || 1));
      const limit = Math.min(
        100,
        Math.max(1, Number(url.searchParams.get("limit") || 10))
      );

      return createSuccessResponse({
        orders: [],
        meta: { total: 0, page, limit },
      });
    }

    await connectToDatabase();
    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get("page") || 1));
    const limit = Math.min(
      100,
      Math.max(1, Number(url.searchParams.get("limit") || 10))
    );
    const search = (url.searchParams.get("search") || "").trim();

    const filter: any = {};
    if (search) {
      // Basic search on invoice_id or reference_no; extend as needed
      filter.$or = [
        { invoice_id: { $regex: search, $options: "i" } },
        { reference_no: { $regex: search, $options: "i" } },
      ];
    }

    const total = await OrderModel.countDocuments(filter);
    const orders = await OrderModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      // .populate("assigned_to", "name")
      // .populate("assign_by", "name")
      .populate({
        path: "customer",
        model: CustomerModel,
        select: "name phone",
      })
      .populate({
        path: "order_source",
        model: OrderSourceModel,
        select: "name",
      })
      .lean();

    // Fetch items per order for totals if not already stored; we will use stored money fields
    const shaped = orders.map((o: any) => {
      const paid = Number(o.paid_amount || 0);
      const due = Number(
        o.due_amount ||
          Math.max(
            0,
            Number(o.grand_total || 0) - Number(o.advance_payment || 0)
          )
      );
      return {
        id: String(o._id),
        invoiceId: o.invoice_id,
        status: o.order_status || "pending",
        customerName: o.customer?.name || "Unknown", // if not stored, fallback
        customerPhone: o.customer?.phone || "", // if not stored on order, may be empty
        orderSource: o.order_source?.name || "",
        createdAt: o.createdAt?.toISOString?.() || new Date().toISOString(),
        updatedAt: o.updatedAt?.toISOString?.() || new Date().toISOString(),
        submittedAt: o.courier_submitted_at?.toISOString?.(),
        statusAddedAt: undefined,
        noteAddedAt: undefined,
        assignedEmployee: o.assigned_to ? String(o.assigned_to) : "",
        updatedBy: o.assign_by ? String(o.assign_by) : "",
        courier: {
          name: o.courier || "others",
          status: o.courier_status || "",
          submittedAt: o.courier_submitted_at?.toISOString?.(),
          trackingId: o.courier_inv_id || undefined,
        },
        items: [],
        pricing: {
          total: Number(o.grand_total || 0),
          discount: Number(o.discount_amount || 0),
          paid,
          due,
        },
        paymentStatus: paymentStatusFromNumbers(paid, due),
        notes: o.order_note || "",
        tags: [],
        district: o.district || "",
        website: "website",
        isPrinted: false,
        courierCharged: Boolean(
          o.courier_charge_to_me && o.courier_charge_to_me > 0
        ),
        courierSuccessRate: 0,
      };
    });

    return createSuccessResponse({
      orders: shaped,
      meta: { total, page, limit },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
