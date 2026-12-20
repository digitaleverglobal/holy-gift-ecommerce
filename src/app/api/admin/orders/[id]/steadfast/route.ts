import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel, ProductVariantModel } from "@/database/models";
import SteadfastService from "@/lib/delivery/steadfast";
import { warnIfTrackingLinkMissing } from "@/lib/delivery/steadfastTracking";
import { sendResponse } from "@/utils/sendResponse";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import { headers } from "next/headers";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { getServerAuthSession } from "@/lib/authOptions";
import { OrderItemModel } from "@/features/admin/orders/schema/orderSchema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { updateOrderItemsStock } from "@/features/admin/orders/services/orderStockService";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { getCodIntegrityError } from "@/lib/orders/codIntegrity";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  hasAnyPermission,
  permissionDeniedMessage,
} from "@/lib/permissions/server";

// Single send from order details, or the bulk sender on the order list.
const COURIER_SEND_PERMISSIONS = [
  PERMISSIONS.ORDER.SEND_TO_COURIER,
  PERMISSIONS.ORDER.BULK_COURIER_SUBMISSION,
];

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    // Check authentication
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized"), {
        status: 401,
      });
    }
    if (!(await hasAnyPermission(COURIER_SEND_PERMISSIONS))) {
      return NextResponse.json(
        sendResponse(
          false,
          permissionDeniedMessage([PERMISSIONS.ORDER.SEND_TO_COURIER]),
        ),
        { status: 403 },
      );
    }

    await connectToDatabase();

    const orderId = (await params).id;

    // Parse request body to get optional account_id
    const body = await request.json().catch(() => ({}));
    console.log("🔍 [API ROUTE] Received body:", JSON.stringify(body, null, 2));
    const {
      account_id,
      note,
      alternative_phone,
      recipient_email,
      delivery_type,
    } = body as {
      account_id?: string;
      note?: string;
      alternative_phone?: string;
      recipient_email?: string;
      delivery_type?: 0 | 1;
    };
    console.log(
      "🔍 [API ROUTE] Extracted account_id:",
      account_id,
      "Type:",
      typeof account_id,
    );

    // Find the order with populated data
    const order = await OrderModel.findById(orderId)
      .populate({
        path: "customer",
        model: CustomerModel,
      })
      .populate({
        path: "items",
        model: ProductVariantModel,
      })
      .populate({
        path: "order_source",
        model: OrderSourceModel,
      });

    if (!order) {
      return NextResponse.json(sendResponse(false, "Order not found"), {
        status: 404,
      });
    }

    // COD = due_amount; refuse when paid + due doesn't equal grand_total
    const codError = getCodIntegrityError(order);
    if (codError) {
      return NextResponse.json(sendResponse(false, codError), { status: 400 });
    }

    // Check if order status is confirmed
    if (order.order_status !== "confirmed") {
      return NextResponse.json(
        sendResponse(
          false,
          "Order must be confirmed before sending to Steadfast",
        ),
        { status: 400 },
      );
    }

    // Check if already sent to Steadfast
    if (order.steadfast_consignment_id) {
      return NextResponse.json(
        sendResponse(false, "Order has already been sent to Steadfast", {
          consignment_id: order.steadfast_consignment_id,
          tracking_code: order.steadfast_tracking_code,
        }),
        { status: 400 },
      );
    }

    // Build order request for Steadfast - need to handle that shipping_address is a string
    // Fetch order items with proper population for product names
    const orderItems = await OrderItemModel.find({
      order_id: orderId,
    }).populate({
      path: "product_variant_id",
      model: ProductVariantModel,
      populate: {
        path: "product_id",
        model: ProductModel,
      },
    });

    const products = orderItems.map((item: any) => ({
      name:
        item.product_variant_id?.product_id?.name ||
        item.product_title_snapshot ||
        "Product",
      quantity: item.quantity,
    }));

    const steadfastOrderData = SteadfastService.buildOrderRequest({
      id: order._id.toString(),
      invoiceId: order.invoice_id,
      shippingAddress: {
        // Since shipping_address is a string in the schema, we need to get customer data
        name:
          (order.customer as any)?.name ||
          order.customer_snapshot?.name ||
          "Customer Name",
        mobile:
          (order.customer as any)?.phone || order.customer_snapshot?.phone || "",
        alternativeNumber:
          alternative_phone ||
          (order.customer as any)?.alternative_phone ||
          undefined,
        email:
          recipient_email ||
          (order.customer as any)?.email ||
          order.customer_snapshot?.email ||
          undefined,
        address: order.shipping_address,
        district: order.district,
      },
      customer: {
        name: (order.customer as any)?.name || order.customer_snapshot?.name,
        phone: (order.customer as any)?.phone || order.customer_snapshot?.phone,
        email: (order.customer as any)?.email || order.customer_snapshot?.email,
      },
      orderSummary: {
        grandTotal: order.grand_total,
        dueAmount: order.due_amount, // Amount to collect on delivery
        orderNote: note,
      },
      products,
    });

    // Allow explicit delivery_type override from the request body
    if (delivery_type === 0 || delivery_type === 1) {
      steadfastOrderData.delivery_type = delivery_type;
    }

    console.log("steadfastOrderData", steadfastOrderData);
    // Create Steadfast service instance and send order
    // Use account_id if provided, otherwise use the first active account
    const steadfastService = await SteadfastService.getInstance(account_id);

    console.log(
      `Sending order ${orderId} to Steadfast using account: ${JSON.stringify(steadfastService)}`,
    );
    const response = await steadfastService.createOrder(steadfastOrderData);

    console.log("Received response from Steadfast for order", response);

    console.log("Steadfast API response for order", orderId, ":", {
      status: response.status,
      hasConsignment: !!response.consignment,
      consignmentId: response.consignment?.consignment_id,
      message: response.message,
      usedAccountId: account_id || "default",
    });

    // Handle Steadfast response - ONLY update order if we have valid consignment data
    if (
      response.status === 200 &&
      response.consignment &&
      response.consignment.consignment_id
    ) {
      // Reduce stock for order items (combo products handled automatically)
      const headerList = await headers();
      const req = { headers: headerList };
      await updateOrderItemsStock(
        req,
        session,
        orderId,
        "reduce",
        "Order sent to Steadfast - reducing stock (negative stock allowed)",
      );

      warnIfTrackingLinkMissing("single send", {
        orderId,
        consignmentId: response.consignment.consignment_id,
        trackingCode: response.consignment.tracking_code,
        trackingLink: response.consignment.tracking_link,
      });

      // Update order with Steadfast consignment details
      await OrderModel.findByIdAndUpdate(orderId, {
        steadfast_consignment_id: response.consignment.consignment_id,
        steadfast_invoice_id: steadfastOrderData.invoice, // The generated invoice Steadfast echoes in webhooks
        steadfast_tracking_code: response.consignment.tracking_code,
        steadfast_tracking_link: response.consignment.tracking_link || undefined,
        steadfast_status: response.consignment.status,
        steadfast_sent_at: new Date(),
        steadfast_account_id: await SteadfastService.resolveAccountId(account_id), // Store which account was used
        courier: "steadfast", // Update courier field to steadfast
        courier_inv_id: response.consignment.tracking_code, // Store tracking code as courier invoice ID
        courier_status: response.consignment.status, // Store Steadfast status as courier status
        order_status: "in_courier", // Update order status to in_courier when consignment is created
        courier_submitted_at: new Date(), // Set the time when order was submitted to courier
      });

      // Log user activity for successful Steadfast order submission
      const headerList2 = await headers();
      const req2 = { headers: headerList2 };
      await logUserActivity(req2, {
        userId: session.user._id,
        role: session.user.role,
        actionType: "update",
        entityType: "Order",
        entityId: orderId,
        description: `Sent order to Steadfast courier service${account_id ? ` using account ${account_id}` : ""}`,
        metadata: {
          orderId,
          consignment_id: response.consignment.consignment_id,
          tracking_code: response.consignment.tracking_code,
          steadfast_status: response.consignment.status,
          order_status: "in_courier",
          account_id: account_id || null,
        },
      });

      return NextResponse.json(
        sendResponse(true, "Order successfully sent to Steadfast", {
          consignment_id: response.consignment.consignment_id,
          tracking_code: response.consignment.tracking_code,
          status: response.consignment.status,
          account_id: account_id || null,
          steadfast_response: response,
        }),
      );
    } else {
      // Handle Steadfast API errors
      console.error("Steadfast API failed for order", orderId, ":", {
        status: response.status,
        message: response.message,
        errors: response.errors,
        hasConsignment: !!response.consignment,
      });

      const errorMessage =
        response.message || "Failed to create Steadfast consignment";
      const errors = response.errors;

      let detailedError = errorMessage;
      if (errors) {
        const errorDetails = Object.entries(errors)
          .map(
            ([field, messages]) =>
              `${field}: ${
                Array.isArray(messages) ? messages.join(", ") : messages
              }`,
          )
          .join("; ");
        detailedError = `${errorMessage}. Details: ${errorDetails}`;
      }

      // Log failed attempt to send to Steadfast
      const headerList = await headers();
      const req = { headers: headerList };
      await logUserActivity(req, {
        userId: session.user._id,
        role: session.user.role,
        actionType: "update",
        entityType: "Order",
        entityId: orderId,
        description: `Failed to send order to Steadfast courier service`,
        metadata: {
          orderId,
          error: detailedError,
          steadfast_response: response,
          account_id: account_id || null,
        },
      });

      return NextResponse.json(
        sendResponse(false, detailedError, {
          steadfast_response: response,
          order_data: steadfastOrderData,
        }),
        { status: response.status || 400 },
      );
    }
  } catch (error: any) {
    const orderId = (await params).id;

    console.error("Error sending order to Steadfast:", {
      orderId,
      error: error.message,
      code: error.code,
      isTimeout:
        error.code === "ECONNABORTED" || error.message?.includes("timeout"),
      stack: error.stack,
    });

    // Provide specific error message for timeouts
    const errorMessage =
      error.code === "ECONNABORTED" || error.message?.includes("timeout")
        ? "Steadfast API request timed out. Please try again or contact support if the issue persists."
        : error.message || "Internal server error";

    return NextResponse.json(sendResponse(false, errorMessage), {
      status: error.code === "ECONNABORTED" ? 504 : 500,
    });
  }
}

// GET endpoint to check Steadfast status of an order
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    // Check authentication
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized"), {
        status: 401,
      });
    }

    // Safe mode check - return not found if active
    if (await isSafeModeActive()) {
      return NextResponse.json(sendResponse(false, "Order not found"), {
        status: 404,
      });
    }

    await connectToDatabase();

    const orderId = (await params).id;
    const order = await OrderModel.findById(orderId).select(
      "steadfast_consignment_id steadfast_tracking_code steadfast_tracking_link steadfast_status steadfast_sent_at order_status",
    );

    if (!order) {
      return NextResponse.json(sendResponse(false, "Order not found"), {
        status: 404,
      });
    }

    const steadfastData = {
      is_sent_to_steadfast: !!order.steadfast_consignment_id,
      consignment_id: order.steadfast_consignment_id || null,
      tracking_code: order.steadfast_tracking_code || null,
      tracking_link: order.steadfast_tracking_link || null,
      steadfast_status: order.steadfast_status || null,
      sent_at: order.steadfast_sent_at || null,
      order_status: order.order_status,
      can_send_to_steadfast:
        order.order_status === "confirmed" && !order.steadfast_consignment_id,
    };

    return NextResponse.json(
      sendResponse(
        true,
        "Steadfast status retrieved successfully",
        steadfastData,
      ),
    );
  } catch (error: any) {
    console.error("Error getting Steadfast status:", error);
    return NextResponse.json(
      sendResponse(false, error.message || "Internal server error"),
      { status: 500 },
    );
  }
}
