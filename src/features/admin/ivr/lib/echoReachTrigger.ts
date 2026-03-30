import type mongoose from "mongoose";
import { EchoReachSettingsModel } from "../schema/echoReachSettings.schema";
import { EchoReachIVRCallModel } from "../schema/echoReachIVRCall.schema";
import { EchoReachProductVoiceModel } from "../schema/echoReachProductVoice.schema";
import { createEchoReachIvrCall, normalizePhone } from "./echoReachService";
import { OrderItemModel } from "@/features/admin/orders/schema/orderSchema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";

/**
 * Send EchoReach IVR call after order placement.
 * Non-blocking — errors are logged but never thrown.
 */
export async function sendEchoReachIVRCallAfterOrder(params: {
  orderId: string | mongoose.Types.ObjectId;
  customerPhone: string;
}): Promise<void> {
  try {
    const config = await EchoReachSettingsModel.getCurrentSettings();

    if (!config.enabled) return;
    if (!config.email || !config.password || !config.vid) {
      console.warn("EchoReach IVR: credentials not configured, skipping call for order:", params.orderId);
      return;
    }

    // Determine voice_id
    let voiceId: number | null = null;

    // Get order items to check for product-specific voice
    const orderItems = await OrderItemModel.find({ order_id: params.orderId })
      .select("product_variant_id")
      .lean();

    if (orderItems.length === 1) {
      // Single product order — check for variant-specific voice
      const variantId = orderItems[0].product_variant_id;

      // Get the product_id from the variant
      const variant = await ProductVariantModel.findById(variantId)
        .select("product_id")
        .lean();

      if (variant) {
        const productVoice = await EchoReachProductVoiceModel.findOne({
          $or: [
            { variant_id: variantId },
            { product_id: variant.product_id, variant_id: null },
          ],
        })
          .sort({ variant_id: -1 }) // prefer variant-level over product-level
          .lean();

        if (productVoice) {
          voiceId = productVoice.voice_id;
        }
      }
    }

    // Fall back to global voice
    if (!voiceId) {
      if (!config.global_voice_id) {
        console.warn("EchoReach IVR: no voice_id configured (no global & no product voice), skipping for order:", params.orderId);
        return;
      }
      voiceId = config.global_voice_id;
    }

    const msisdn = normalizePhone(params.customerPhone);
    // Use Dhaka local date (UTC+6) to avoid sending a "past" date to EchoReach
    const callDate = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" }); // YYYY-MM-DD

    const result = await createEchoReachIvrCall({
      msisdn,
      voice_id: voiceId,
      date: callDate,
      vid: config.vid,
      wait_sec: config.wait_sec,
    });

    await EchoReachIVRCallModel.create({
      order_id: params.orderId,
      client_trans_id: result.client_trans_id,
      msisdn,
      voice_id: voiceId,
      vid: config.vid,
      call_date: callDate,
      processed: false,
    });

    console.log("EchoReach IVR call created for order:", params.orderId, "client_trans_id:", result.client_trans_id);
  } catch (error) {
    console.error("Error sending EchoReach IVR call for order:", params.orderId, error);
  }
}
