import { IVRCallModel } from "../schema/ivrCall.schema";
import { getIVRConfig, sendIVRCall, prepareTextTemplate } from "./ivrService";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import type mongoose from "mongoose";

/**
 * Send IVR call to customer after order placement
 * This is a non-blocking function - errors are logged but don't throw
 *
 * @param orderId - The order ID
 * @param customerId - The customer ID
 * @param customerPhone - The customer's phone number
 * @param customerName - The customer's name (optional)
 * @param invoiceId - The invoice ID (optional)
 * @param orderAmount - The order amount (optional)
 * @param orderStatus - The current order status (optional)
 */
export async function sendIVRCallAfterOrder(params: {
  orderId: string | mongoose.Types.ObjectId;
  customerId: string | mongoose.Types.ObjectId;
  customerPhone: string;
  customerName?: string;
  invoiceId?: string;
  orderAmount?: number;
  orderStatus?: string;
}): Promise<void> {
  try {
    // Get IVR configuration
    const config = await getIVRConfig();

    // Check if IVR is enabled
    if (!config.enabled) {
      console.log("IVR is disabled, skipping call for order:", params.orderId);
      return;
    }

    // Check if API key is configured
    if (!config.api_key) {
      console.warn("IVR API key not configured, skipping call for order:", params.orderId);
      return;
    }

    // Prepare the text template
    const text = prepareTextTemplate(
      config.default_language === "bn" ? config.confirm_text_bn : config.confirm_text_en,
      {
        customer_name: params.customerName || "গ্রাহক",
        invoice_id: params.invoiceId || params.orderId.toString(),
        order_amount: params.orderAmount?.toString() || "0",
      }
    );

    // Send IVR call
    const ivrResponse = await sendIVRCall({
      phone: params.customerPhone,
      text: text,
      language: config.default_language,
    });

    if (ivrResponse.status === "success" && ivrResponse.unique_id) {
      // Create IVR call log record
      await IVRCallModel.create({
        unique_id: ivrResponse.unique_id,
        order_id: params.orderId.toString(),
        customer_phone: params.customerPhone,
        customer_name: params.customerName,
        call_status: "initiated",
        text_sent: text,
        language: config.default_language,
        order_status_before: params.orderStatus,
        processed: false,
      });

      console.log("IVR call initiated for order:", params.orderId, "unique_id:", ivrResponse.unique_id);
    } else {
      console.error("Failed to initiate IVR call for order:", params.orderId, ivrResponse.error);
    }
  } catch (error) {
    // Log error but don't throw - this should not block order creation
    console.error("Error sending IVR call after order placement:", error);
  }
}
