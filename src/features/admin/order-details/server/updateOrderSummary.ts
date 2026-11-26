// "use server";

// import { connectToDatabase } from "@/database/db";
// import { OrderModel } from "@/database/models";

// interface IUpdateOrderSummary {
//   discount?: number;
//   shipping?: number;
//   courier_charge_to_me?: number;
// }

// export const updateOrderSummary = async (
//   orderId: string,
//   data: IUpdateOrderSummary
// ) => {
//   try {
//     await connectToDatabase();
//     const order = await OrderModel.findById(orderId);

//     if (!order) {
//       return { success: false, message: "Order not found" };
//     }

//     if (["completed", "delivered"].includes(order.order_status)) {
//       return { success: false, message: "Cannot update a completed order" };
//     }

//     const oldDiscount = order.discount_amount || 0;
//     const oldDue = order.due_amount || 0;
//     const paid = order.paid_amount || 0;

//     // --- SHIPPING / COURIER UPDATES ---
//     if (data.shipping !== undefined) {
//       order.shipping_charge = data.shipping;
//     }
//     if (data.courier_charge_to_me !== undefined) {
//       order.courier_charge_to_me = data.courier_charge_to_me;
//     }

//     // --- DISCOUNT LOGIC ---
//     if (data.discount !== undefined) {
//       let newDiscount = data.discount;

//       // Max discount allowed = paid + due (basically grand_total)
//       const maxDiscountAllowed =
//         (order.subtotal || 0) + (order.shipping_charge || 0) - paid;

//       if (newDiscount > maxDiscountAllowed) {
//         newDiscount = maxDiscountAllowed;
//       } else {
//         // Prevent negative discounts
//         if (newDiscount < 0) newDiscount = 0;
//       }

//       order.discount_amount = newDiscount;

//       // Recalculate grand_total
//       order.grand_total =
//         (order.subtotal || 0) +
//         (order.shipping_charge || 0) -
//         (order.discount_amount || 0);

//       if (order.grand_total < 0) order.grand_total = 0;

//       // Update due carefully
//       order.due_amount = order.grand_total - paid;
//       if (order.due_amount < 0) order.due_amount = 0;
//     } else {
//       // if only shipping/courier updated, still recalc totals
//       order.grand_total =
//         (order.subtotal || 0) +
//         (order.shipping_charge || 0) -
//         (order.discount_amount || 0);

//       order.due_amount = Math.max(0, order.grand_total - paid);
//     }

//     await order.save();

//     return {
//       success: true,
//       message: "Order summary updated successfully",
//     };
//   } catch (error) {
//     console.error("Error updating order summary:", error);
//     return {
//       success: false,
//       message:
//         error instanceof Error
//           ? error.message
//           : "Failed to update order summary",
//     };
//   }
// };

"use server";

import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";
import { headers } from "next/headers";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { getServerAuthSession } from "@/lib/authOptions";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  missingPermissions,
  permissionDeniedMessage,
} from "@/lib/permissions/server";

interface IUpdateOrderSummary {
  discount?: number;
  shipping?: number;
  courier_charge_to_me?: number;
}

export const updateOrderSummary = async (
  orderId: string,
  data: IUpdateOrderSummary
) => {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }
    const missing = await missingPermissions([PERMISSIONS.ORDER.EDIT]);
    if (missing.length > 0) {
      return { success: false, error: permissionDeniedMessage(missing) };
    }

    await connectToDatabase();

    const order = await OrderModel.findById(orderId);
    if (!order) throw new Error("Order not found");

    // Prevent updates on final states
    if (["completed", "delivered"].includes(order.order_status)) {
      throw new Error("Cannot update a completed or delivered order");
    }

    // Current persisted values
    const subtotal = order.subtotal ?? 0;
    const currentShipping = order.shipping_charge ?? 0;
    const paid = order.paid_amount ?? 0;

    // If shipping is being updated in the same request, consider the new shipping for validation
    const effectiveShipping =
      typeof data.shipping === "number" ? data.shipping : currentShipping;

    // Maximum discount allowed (so that due_amount cannot go negative)
    const maxDiscountAllowed = Math.max(0, subtotal + effectiveShipping - paid);

    // Validate discount
    if (data.discount !== undefined) {
      if (typeof data.discount !== "number" || Number.isNaN(data.discount)) {
        throw new Error("Discount must be a valid number");
      }
      if (data.discount < 0) {
        throw new Error("Discount cannot be negative");
      }
      if (data.discount > maxDiscountAllowed) {
        throw new Error(
          `Requested discount (${data.discount}) is too large. ` +
            `Maximum allowed discount is ${maxDiscountAllowed} given paid amount ${paid}.`
        );
      }

      order.discount_amount = data.discount;
    }

    // Validate shipping
    if (data.shipping !== undefined) {
      if (typeof data.shipping !== "number" || Number.isNaN(data.shipping)) {
        throw new Error("Shipping must be a valid number");
      }
      if (data.shipping < 0) {
        throw new Error("Shipping cannot be negative");
      }
      order.shipping_charge = data.shipping;
    }

    // Validate courier charge
    if (data.courier_charge_to_me !== undefined) {
      if (
        typeof data.courier_charge_to_me !== "number" ||
        Number.isNaN(data.courier_charge_to_me)
      ) {
        throw new Error("courier_charge_to_me must be a valid number");
      }
      if (data.courier_charge_to_me < 0) {
        throw new Error("courier_charge_to_me cannot be negative");
      }
      order.courier_charge_to_me = data.courier_charge_to_me;
    }

    // Recalculate totals
    const finalSubtotal = order.subtotal ?? 0;
    const finalShipping = order.shipping_charge ?? 0;
    const finalDiscount = order.discount_amount ?? 0;
    const finalPaid = order.paid_amount ?? 0;

    order.grand_total = Math.max(
      0,
      finalSubtotal + finalShipping - finalDiscount
    );
    order.due_amount = Math.max(0, order.grand_total - finalPaid);

    await order.save();

    // Log user activity
    const headerList = await headers();
    const req = { headers: headerList };

    await logUserActivity(req, {
      userId: session.user._id,
      role: session.user.role,
      actionType: "update",
      entityType: "Order",
      entityId: orderId,
      description: `Updated order summary (discount/shipping/courier charge)`,
      metadata: {
        orderId,
        updatedFields: data,
        newGrandTotal: order.grand_total,
        newDueAmount: order.due_amount,
      },
    });

    return {
      success: true,
      message: "Order summary updated successfully",
    };
  } catch (error) {
    console.error("Error updating order summary:", error);
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to update order summary",
    };
  }
};
