import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { OrderModel } from "@/database/models";
import { IVRCallModel } from "@/features/admin/ivr/schema/ivrCall.schema";
import {
  sendIVRCall,
  getIVRConfig,
  prepareTextTemplate,
} from "@/features/admin/ivr/lib/ivrService";
import { sendCallSchema } from "@/features/admin/ivr/validation/ivr.validation";
import type { IVRSendCallResponse } from "@/features/admin/ivr/types/ivr.types";

/**
 * POST /api/admin/ivr/send-call
 * Send IVR calls to customers for order confirmation
 */
export async function POST(request: NextRequest) {
  try {
    console.log("[IVR Send-Call] Starting IVR call request");

    const session = await getServerAuthSession();
    if (!session?.user) {
      console.error("[IVR Send-Call] Unauthorized access attempt");
      throw new AuthorizationError("Unauthorized");
    }
    console.log(
      "[IVR Send-Call] Authenticated user:",
      session.user.email || session.user._id,
    );

    const body = await request.json();
    console.log("[IVR Send-Call] Request body:", { order_ids: body.order_ids });

    const validationResult = sendCallSchema.safeParse(body);

    if (!validationResult.success) {
      console.error(
        "[IVR Send-Call] Validation failed:",
        validationResult.error.issues,
      );
      return NextResponse.json(
        {
          success: false,
          error: {
            message: "Invalid request",
            details: validationResult.error.issues,
          },
        },
        { status: 400 },
      );
    }

    const { order_ids } = validationResult.data;
    console.log("[IVR Send-Call] Validated order_ids:", order_ids);

    // Check if IVR is enabled
    const config = await getIVRConfig();
    console.log("[IVR Send-Call] IVR config:", {
      enabled: config.enabled,
      default_language: config.default_language,
    });

    if (!config.enabled) {
      console.error("[IVR Send-Call] IVR service is not enabled");
      return NextResponse.json(
        {
          success: false,
          error: {
            message:
              "IVR service is not enabled. Please configure IVR settings.",
          },
        },
        { status: 400 },
      );
    }

    await connectToDatabase();
    console.log("[IVR Send-Call] Connected to database");

    // Fetch orders with customer details
    const orders = await OrderModel.find({ _id: { $in: order_ids } })
      .populate("customer", "name phone")
      .select("invoice_id customer order_status grand_total")
      .lean()
      .exec();

    console.log(
      "[IVR Send-Call] Fetched orders:",
      orders.length,
      "orders found",
    );

    if (orders.length === 0) {
      console.error(
        "[IVR Send-Call] No valid orders found for IDs:",
        order_ids,
      );
      return NextResponse.json(
        {
          success: false,
          error: {
            message: "No valid orders found",
          },
        },
        { status: 404 },
      );
    }

    const results: IVRSendCallResponse["results"] = [];
    let succeeded = 0;
    let failed = 0;

    console.log("[IVR Send-Call] Processing", orders.length, "orders");

    for (const order of orders as any[]) {
      const orderId = order._id.toString();
      const customer = order.customer;

      console.log(
        "[IVR Send-Call] Processing order:",
        orderId,
        "Customer:",
        customer?.name,
        customer?.phone,
      );

      if (!customer || !customer.phone) {
        console.error(
          "[IVR Send-Call] Order",
          orderId,
          "missing customer phone",
        );
        results.push({
          order_id: orderId,
          phone: "N/A",
          success: false,
          error: "Customer phone not found",
        });
        failed++;
        continue;
      }

      try {
        // Prepare text template
        const text = prepareTextTemplate(
          config.default_language === "bn"
            ? config.confirm_text_bn
            : config.confirm_text_en,
          {
            customer_name: customer.name || "গ্রাহক",
            invoice_id: order.invoice_id || order._id.toString(),
            order_amount: order.grand_total?.toString() || "0",
          },
        );

        console.log(
          "[IVR Send-Call] Prepared text for order",
          orderId,
          ":",
          text.substring(0, 50) + "...",
        );

        // Send IVR call
        console.log("[IVR Send-Call] Sending IVR call to", customer.phone);
        const ivrResponse = await sendIVRCall({
          phone: customer.phone,
          text: text,
          language: config.default_language,
        });

        console.log(
          "[IVR Send-Call] IVR call response for order",
          orderId,
          ":",
          ivrResponse,
        );

        if (ivrResponse.status === "success" && ivrResponse.unique_id) {
          console.log(
            "[IVR Send-Call] IVR call successful for order",
            orderId,
            "unique_id:",
            ivrResponse.unique_id,
          );

          // Create IVR call log record
          await IVRCallModel.create({
            unique_id: ivrResponse.unique_id,
            order_id: orderId,
            customer_phone: customer.phone,
            customer_name: customer.name,
            call_status: "initiated",
            text_sent: text,
            language: config.default_language,
            order_status_before: order.order_status,
            processed: false,
          });

          results.push({
            order_id: orderId,
            phone: customer.phone,
            success: true,
            unique_id: ivrResponse.unique_id,
          });
          succeeded++;
        } else {
          console.error(
            "[IVR Send-Call] IVR call failed for order",
            orderId,
            ":",
            ivrResponse,
          );
          throw new Error(ivrResponse.error || "Call initiation failed");
        }
      } catch (error: any) {
        console.error(
          "[IVR Send-Call] Error processing order",
          orderId,
          ":",
          error.message,
        );
        results.push({
          order_id: orderId,
          phone: customer.phone,
          success: false,
          error: error.message || "Failed to initiate call",
        });
        failed++;
      }
    }

    const response: IVRSendCallResponse = {
      success: true,
      total: orders.length,
      succeeded,
      failed,
      results,
    };

    console.log("[IVR Send-Call] Completed:", {
      total: orders.length,
      succeeded,
      failed,
    });
    return NextResponse.json(response);
  } catch (error: any) {
    console.error("[IVR Send-Call] Fatal error:", error);
    console.error("[IVR Send-Call] Error stack:", error.stack);

    return NextResponse.json(
      {
        success: false,
        error: {
          message: error.message || "Failed to send IVR calls",
        },
      },
      { status: error instanceof AuthorizationError ? 403 : 500 },
    );
  }
}
