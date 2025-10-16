import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import { NextRequest } from "next/server";
import { bkash_auth, bkash_create_payment } from "@/lib/payment/bkash";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { StatusCodes } from "http-status-codes";

const createPaymentSchema = z.object({
  amount: z.number().min(1, "Amount must be greater than 0"),
  order_id: z.string().min(1, "Order ID is required"),
  gateway: z.object({
    username: z.string(),
    password: z.string(),
    app_key: z.string(),
    app_secret: z.string(),
  }),
});

export async function POST(request: NextRequest) {
  try {
    const json = await request.json();

    const { amount, order_id, gateway } = createPaymentSchema.parse(json);

    // Get bKash authentication token
    const id_token = await bkash_auth(gateway);

    if (!id_token) {
      console.error("bKash authentication failed - no token received");
      return createSuccessResponse(
        null,
        StatusCodes.UNAUTHORIZED,
        "bKash authentication failed"
      );
    }

    // Create payment with bKash
    const paymentData = await bkash_create_payment({
      amount,
      callbackURL: `${process.env.NEXT_PUBLIC_BASE_URL}/api/payment/bkash/callback?id_token=${id_token}&order_id=${order_id}`,
      merchantInvoiceNumber: "HG-" + uuidv4().substring(0, 8).toUpperCase(),
      id_token,
      app_key: gateway?.app_key,
    });

    if (!paymentData.bkashURL) {
      console.error(
        "bKash payment creation failed - no bkashURL in response:",
        paymentData
      );
      return createSuccessResponse(
        paymentData,
        StatusCodes.BAD_REQUEST,
        `Failed to create bKash payment: ${
          paymentData.errorMessage ||
          paymentData.statusMessage ||
          "Unknown error"
        }`
      );
    }

    return createSuccessResponse({
      bkashURL: paymentData.bkashURL,
      paymentID: paymentData.paymentID,
    });
  } catch (error) {
    console.error("bKash payment creation error:", error);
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
