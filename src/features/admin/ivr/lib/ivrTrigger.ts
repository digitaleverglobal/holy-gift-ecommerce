import { IVRCallModel } from "../schema/ivrCall.schema";
import { getIVRConfig, sendIVRCall, prepareTextTemplate } from "./ivrService";
import { EchoReachSettingsModel } from "../schema/echoReachSettings.schema";
import { sendEchoReachIVRCallAfterOrder } from "./echoReachTrigger";
import type mongoose from "mongoose";

/**
 * Send IVR call to customer after order placement.
 * Automatically routes to the active IVR provider (EchoReach or legacy).
 * Non-blocking — errors are logged but never thrown.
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
    // Check EchoReach first — it takes priority when enabled
    const echoReachConfig = await EchoReachSettingsModel.getCurrentSettings();
    if (echoReachConfig.enabled) {
      await sendEchoReachIVRCallAfterOrder({
        orderId: params.orderId,
        customerPhone: params.customerPhone,
      });
      return;
    }

    // --- Legacy IVR ---
    const config = await getIVRConfig();

    if (!config.enabled) {
      console.log("IVR is disabled, skipping call for order:", params.orderId);
      return;
    }

    if (!config.api_key) {
      console.warn("IVR API key not configured, skipping call for order:", params.orderId);
      return;
    }

    const text = prepareTextTemplate(
      config.default_language === "bn" ? config.confirm_text_bn : config.confirm_text_en,
      {
        customer_name: params.customerName || "গ্রাহক",
        invoice_id: params.invoiceId || params.orderId.toString(),
        order_amount: params.orderAmount?.toString() || "0",
      }
    );

    const ivrResponse = await sendIVRCall({
      phone: params.customerPhone,
      text: text,
      language: config.default_language,
    });

    if (ivrResponse.status === "success" && ivrResponse.unique_id) {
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
    console.error("Error sending IVR call after order placement:", error);
  }
}
