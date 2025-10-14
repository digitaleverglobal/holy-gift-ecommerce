import { z } from "zod";
import { NextRequest } from "next/server";
import { bkash_execute_payment } from "@/lib/payment/bkash";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { StatusCodes } from "http-status-codes";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { connectToDatabase } from "@/database/db";

const callbackSchema = z.object({
  paymentID: z.string().min(1, "Payment ID is required"),
  id_token: z.string().min(1, "Token is required"),
});

export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    const json = await request.json();
    const { paymentID, id_token } = callbackSchema.parse(json);

    // Get gateway information for app_key
    const gateway = await PaymentGatewayModel.findOne({
      type: "bkash",
      status: "active",
    }).lean();

    if (!gateway || !gateway.app_key) {
      return createSuccessResponse(
        {
          success: false,
          message: "bKash gateway configuration not found",
        },
        StatusCodes.BAD_REQUEST
      );
    }

    // Execute payment with bKash
    const paymentResult = await bkash_execute_payment({
      paymentID,
      id_token,
      app_key: gateway.app_key,
    });

    if (paymentResult && paymentResult.statusCode === "0000") {
      // Payment successful - update order status
      const { searchParams } = new URL(request.url);
      const order_id = searchParams.get("order_id");

      if (order_id) {
        // Get current order to calculate due amount
        const currentOrder = await OrderModel.findById(order_id).lean();
        const paidAmount = parseFloat(paymentResult.amount);
        const newDueAmount = Math.max(
          0,
          (currentOrder?.grand_total || 0) - paidAmount
        );

        await OrderModel.findByIdAndUpdate(
          order_id,
          {
            $set: {
              payment_status: newDueAmount > 0 ? "partial" : "paid",
              order_status: "pending",
              transaction_id: paymentResult.trxID,
              paid_amount: paidAmount,
              due_amount: newDueAmount,
              payment_details: {
                gateway: "bkash",
                transaction_id: paymentResult.trxID,
                payment_id: paymentID,
                amount: paymentResult.amount,
                currency: paymentResult.currency,
                payment_time: new Date(),
                raw_response: paymentResult,
              },
            },
          },
          { new: true }
        );
      }

      return createSuccessResponse({
        success: true,
        transaction_id: paymentResult.trxID,
        amount: paymentResult.amount,
      });
    } else {
      return createSuccessResponse(
        {
          success: false,
          message: "Payment execution failed",
          details: paymentResult,
        },
        StatusCodes.BAD_REQUEST
      );
    }
  } catch (error) {
    console.error("bKash callback error:", error);
    if (error instanceof z.ZodError) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        error.issues[0].message
      );
    }
    return handleApiError(error);
  }
}

// Handle GET requests for bKash callback redirects
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const paymentID = searchParams.get("paymentID");
    const status = searchParams.get("status");
    const id_token = searchParams.get("id_token");
    const order_id = searchParams.get("order_id");

    // Handle different callback statuses
    if (status === "cancel" || status === "failure") {
      // Redirect to failure page with order info
      return Response.redirect(
        `${process.env.NEXT_PUBLIC_BASE_URL}/payment/failed?order_id=${order_id}&reason=${status}`
      );
    }

    if (status === "success" && paymentID && id_token) {
      // Get gateway information for app_key
      await connectToDatabase();
      const gateway = await PaymentGatewayModel.findOne({
        type: "bkash",
        status: "active",
      }).lean();

      if (!gateway || !gateway.app_key) {
        return Response.redirect(
          `${process.env.NEXT_PUBLIC_BASE_URL}/payment/failed?order_id=${order_id}&reason=gateway_config_error`
        );
      }

      // Execute the payment
      const paymentResult = await bkash_execute_payment({
        paymentID,
        id_token,
        app_key: gateway.app_key,
      });

      if (paymentResult && paymentResult.statusCode === "0000") {
        // Update order status
        if (order_id) {
          await connectToDatabase();
          // Get current order to calculate due amount
          const currentOrder = await OrderModel.findById(order_id).lean();
          const paidAmount = parseFloat(paymentResult.amount);
          const newDueAmount = Math.max(
            0,
            (currentOrder?.grand_total || 0) - paidAmount
          );

          await OrderModel.findByIdAndUpdate(order_id, {
            $set: {
              payment_status: newDueAmount > 0 ? "partial" : "paid",
              order_status: "pending",
              transaction_id: paymentResult.trxID,
              paid_amount: paidAmount,
              due_amount: newDueAmount,
              payment_details: {
                gateway: "bkash",
                transaction_id: paymentResult.trxID,
                payment_id: paymentID,
                amount: paymentResult.amount,
                currency: paymentResult.currency,
                payment_time: new Date(),
                raw_response: paymentResult,
              },
            },
          });
        }

        // Redirect to order success page (same as COD)
        return Response.redirect(
          `${process.env.NEXT_PUBLIC_BASE_URL}/payment/success?order_id=${order_id}&transaction_id=${paymentResult.trxID}`
        );
      } else {
        // Payment execution failed
        return Response.redirect(
          `${process.env.NEXT_PUBLIC_BASE_URL}/payment/failed?order_id=${order_id}&reason=execution_failed`
        );
      }
    }

    // Invalid callback
    return Response.redirect(
      `${process.env.NEXT_PUBLIC_BASE_URL}/payment/failed?reason=invalid_callback`
    );
  } catch (error) {
    console.error("bKash GET callback error:", error);
    return Response.redirect(
      `${process.env.NEXT_PUBLIC_BASE_URL}/payment/failed?reason=server_error`
    );
  }
}
