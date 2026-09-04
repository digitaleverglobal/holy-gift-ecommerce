import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return zero stats if active
    if (await isSafeModeActive()) {
      return createSuccessResponse(
        {
          total_orders: 0,
          completed_orders: 0,
          cancelled_orders: 0,
          success_rate: 0,
        },
        200,
        "Customer statistics retrieved successfully"
      );
    }

    await connectToDatabase();

    // Get phone parameter from query string
    const { searchParams } = new URL(request.url);
    const rawPhone = searchParams.get("phone");

    if (!rawPhone) {
      throw new Error("Phone number is required");
    }

    // Format phone number to ensure +88 prefix
    const formatPhoneNumber = (phone: string): string => {
      // Remove any spaces, dashes, or other non-numeric characters except +
      let cleanPhone = phone.replace(/[^\d+]/g, "");

      // If it already starts with +88, use as is
      if (cleanPhone.startsWith("+88")) {
        return cleanPhone;
      }

      // If it starts with 88, add +
      if (cleanPhone.startsWith("88")) {
        return "+" + cleanPhone;
      }

      // If it starts with 01 or 1 (local format), add +88
      if (cleanPhone.startsWith("01")) {
        return "+88" + cleanPhone;
      }

      if (cleanPhone.startsWith("1") && cleanPhone.length === 10) {
        return "+880" + cleanPhone;
      }

      // Default: add +88 prefix
      return "+88" + cleanPhone;
    };

    const phone = formatPhoneNumber(rawPhone);

    // Find customer by formatted phone number
    const customer = await CustomerModel.findOne({ phone: phone }).lean();

    if (!customer) {
      // Return zero stats if customer not found
      return createSuccessResponse(
        {
          total_orders: 0,
          completed_orders: 0,
          cancelled_orders: 0,
          success_rate: 0,
        },
        200,
        "Customer not found, returning default statistics"
      );
    }

    // Calculate customer statistics from Order table - same logic as order details API
    const customerId = (customer as any)._id;

    // Count total orders for this customer
    const customerTotalOrders = await OrderModel.countDocuments({
      customer: customerId,
    });

    // Count completed/delivered orders for this customer
    const customerCompletedOrders = await OrderModel.countDocuments({
      customer: customerId,
      order_status: { $in: ["delivered", "completed"] },
    });

    // Count cancelled orders for this customer
    const customerCancelledOrders = await OrderModel.countDocuments({
      customer: customerId,
      order_status: "cancelled",
    });

    // Use same calculation function as order details API
    const calculateSuccessRate = (delivered: number, total: number) => {
      return total > 0 ? Math.round((delivered / total) * 100) : 0;
    };

    const successRate = calculateSuccessRate(
      customerCompletedOrders,
      customerTotalOrders
    );

    const customerStats = {
      total_orders: customerTotalOrders,
      completed_orders: customerCompletedOrders,
      cancelled_orders: customerCancelledOrders,
      success_rate: successRate,
    };

    return createSuccessResponse(
      customerStats,
      200,
      "Customer statistics retrieved successfully"
    );
  } catch (error) {
    console.error("Error fetching customer statistics:", error);
    return handleApiError(error);
  }
}
