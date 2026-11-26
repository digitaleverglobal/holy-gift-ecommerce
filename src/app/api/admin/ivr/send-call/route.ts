import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  hasAnyPermission,
  permissionDeniedMessage,
} from "@/lib/permissions/server";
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
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthorizationError("Unauthorized");
    }
    if (!(await hasAnyPermission([PERMISSIONS.ORDER.IVR_CALL]))) {
      return NextResponse.json(
        { success: false, message: permissionDeniedMessage([PERMISSIONS.ORDER.IVR_CALL]) },
        { status: 403 },
      );
    }

    const body = await request.json();
    const validationResult = sendCallSchema.safeParse(body);

    if (!validationResult.success) {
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

    // Check if IVR is enabled
    const config = await getIVRConfig();

    if (!config.enabled) {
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

    // Fetch orders with customer details
    const orders = await OrderModel.find({ _id: { $in: order_ids } })
      .populate("customer", "name phone")
      .select("invoice_id customer order_status grand_total")
      .lean()
      .exec();

    if (orders.length === 0) {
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

    for (const order of orders as any[]) {
      const orderId = order._id.toString();
      const customer = order.customer;

      if (!customer || !customer.phone) {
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

        // Send IVR call
        const ivrResponse = await sendIVRCall({
          phone: customer.phone,
          text: text,
          language: config.default_language,
        });

        if (ivrResponse.status === "success" && ivrResponse.unique_id) {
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
          throw new Error(ivrResponse.error || "Call initiation failed");
        }
      } catch (error: any) {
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

    return NextResponse.json(response);
  } catch (error: any) {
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
