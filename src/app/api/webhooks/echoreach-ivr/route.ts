import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { EchoReachIVRCallModel } from "@/features/admin/ivr/schema/echoReachIVRCall.schema";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { OrderNoteModel } from "@/features/admin/orders/schema/noteSchema";
import { CustomerModel } from "@/database/models";
import { sendSMS } from "@/features/admin/sms/utils/smsService";
import { formatPhoneNumber } from "@/features/admin/sms/utils/phoneNumberUtils";
import { getEffectiveTransitions } from "@/features/admin/generalSettings/orderStatus/lib/orderStatusRegistry";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import "@/database/models"; // ensure all models registered

/**
 * POST /api/webhooks/echoreach-ivr
 *
 * Receives webhook from EchoReach after an IVR call.
 * Payload: { vid, trans_id, msisdn, call_received, duration, response_code,
 *            voice_duration, call_from, billing_status, status }
 *
 * response_code "1" → confirm order
 * response_code "0" → cancel order
 * response_code null/missing → add staff note "IVR Agent -> Call Not received"
 */
export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    const body = await request.json();
    console.log("[EchoReach Webhook] Received payload:", JSON.stringify(body));

    const {
      trans_id,
      msisdn,
      call_received,
      duration,
      response_code,
      voice_duration,
      call_from,
      billing_status,
      status,
    } = body;

    if (!trans_id) {
      return Response.json(
        { success: false, error: "trans_id is required" },
        { status: 400 },
      );
    }

    const transIdNum = parseInt(String(trans_id), 10);
    console.log(
      `[EchoReach Webhook] response_code → type: ${typeof response_code}, value: ${JSON.stringify(response_code)}, as string: "${String(response_code)}"`,
    );
    console.log(
      `[EchoReach Webhook] Looking up IVR call: trans_id=${transIdNum}, response_code=${response_code}`,
    );

    const ivrCall = await EchoReachIVRCallModel.findOne({
      client_trans_id: transIdNum,
      processed: false,
    });

    if (!ivrCall) {
      console.log(
        `[EchoReach Webhook] trans_id=${transIdNum} — already processed or not found, skipping.`,
      );
      // Already processed or not found — respond 200 to prevent EchoReach retries
      return Response.json({
        success: true,
        message: "Already processed or not found",
      });
    }

    console.log(
      `[EchoReach Webhook] Found IVR call: order_id=${ivrCall.order_id}, msisdn=${ivrCall.msisdn}`,
    );

    // Update IVR call record with webhook data
    ivrCall.status = status ?? null;
    ivrCall.call_received = call_received ?? null;
    ivrCall.response_code = response_code ?? null;
    ivrCall.duration = duration ?? null;
    ivrCall.voice_duration = voice_duration ?? null;
    ivrCall.billing_status = billing_status ?? null;
    ivrCall.call_from = call_from ?? null;

    const order = await OrderModel.findById(ivrCall.order_id).populate({
      path: "customer",
      model: CustomerModel,
    });

    if (!order) {
      console.log(
        `[EchoReach Webhook] Order not found for order_id=${ivrCall.order_id}, marking processed.`,
      );
      ivrCall.processed = true;
      await ivrCall.save();
      return Response.json({
        success: true,
        message: "Order not found, marked as processed",
      });
    }

    const currentStatus = order.order_status;
    console.log(
      `[EchoReach Webhook] Order found: order_id=${order._id}, current_status=${currentStatus}`,
    );

    // Resolve a system actor for automated notes (find any superadmin)
    const systemAdmin = await AdminModel.findOne({ role: "superadmin" })
      .select("_id")
      .lean()
      .exec();
    const systemActorId =
      systemAdmin &&
      typeof systemAdmin === "object" &&
      !Array.isArray(systemAdmin)
        ? systemAdmin._id
        : ivrCall._id; // fallback to IVR call id

    if (response_code === null || response_code === undefined) {
      console.log(
        `[EchoReach Webhook] response_code=null for trans_id=${transIdNum} — adding staff note, not marking processed.`,
      );
      await OrderNoteModel.create({
        order_id: order._id,
        note_type: "staff_note",
        content: `IVR Agent (EchoReach) → Call Not received. (call_received: ${call_received ?? "N/A"}, status: ${status ?? "N/A"})`,
        status: "active",
        created_by: systemActorId,
      });
      // Save the updated IVR call record with null response_code
      await ivrCall.save();
      return Response.json({
        success: true,
        message: "Note added, waiting for keypress.",
      });
    }

    // Normalize to string so both "1"/1 and "0"/0 match correctly
    const responseCodeStr = String(response_code);

    if (responseCodeStr === "1") {
      // Confirm order
      const allowedStatuses = await getEffectiveTransitions(currentStatus);
      console.log(
        `[EchoReach Webhook] response_code=1 (confirm). Allowed transitions from "${currentStatus}": [${allowedStatuses.join(", ")}]`,
      );
      if (allowedStatuses.includes("confirmed")) {
        console.log(`[EchoReach Webhook] Confirming order ${order._id}`);
        order.order_status = "confirmed";
        order.order_status_added_at = new Date();
        order.confirmed_at = order.order_status_added_at;
        await order.save();

        const customer = order.customer as any;
        if (customer?.phone) {
          try {
            await sendSMS({
              templateKey: "order_confirmed",
              phoneNumber: formatPhoneNumber(customer.phone),
              variables: {
                customer_name: customer.name || "",
                invoice_id: order.invoice_id || order._id.toString(),
                invoice_due: order.grand_total?.toFixed(2).toString() || "0.00",
              },
            });
          } catch (smsErr) {
            console.error("EchoReach webhook: SMS error on confirm:", smsErr);
          }
        }

        await OrderNoteModel.create({
          order_id: order._id,
          note_type: "staff_note",
          content: `IVR Agent (EchoReach) → Order confirmed via customer keypress 1.`,
          status: "active",
          created_by: systemActorId,
        });
        console.log(
          `[EchoReach Webhook] Order ${order._id} confirmed successfully.`,
        );
      } else {
        console.log(
          `[EchoReach Webhook] Cannot confirm order ${order._id} — "confirmed" not in allowed transitions from "${currentStatus}".`,
        );
      }
    } else {
      // Any response other than "1" → cancel order
      const allowedStatuses = await getEffectiveTransitions(currentStatus);
      console.log(
        `[EchoReach Webhook] response_code=${responseCodeStr} (not 1 → cancel). Allowed transitions from "${currentStatus}": [${allowedStatuses.join(", ")}]`,
      );
      if (allowedStatuses.includes("cancelled")) {
        try {
          console.log(
            `[EchoReach Webhook] ✅ Cancelling order ${order._id} from status "${currentStatus}" to "cancelled"`,
          );
          order.order_status = "cancelled";
          order.order_status_added_at = new Date();
          await order.save();
          console.log(
            `[EchoReach Webhook] ✅ Order ${order._id} saved successfully with status "cancelled"`,
          );

          const customer = order.customer as any;
          if (customer?.phone) {
            try {
              await sendSMS({
                templateKey: "order_cancelled",
                phoneNumber: formatPhoneNumber(customer.phone),
                variables: {
                  customer_name: customer.name || "",
                  invoice_id: order.invoice_id || order._id.toString(),
                  invoice_due:
                    order.grand_total?.toFixed(2).toString() || "0.00",
                },
              });
              console.log(
                `[EchoReach Webhook] ✅ Cancellation SMS sent to ${customer.phone}`,
              );
            } catch (smsErr) {
              console.error("EchoReach webhook: SMS error on cancel:", smsErr);
            }
          }

          await OrderNoteModel.create({
            order_id: order._id,
            note_type: "staff_note",
            content: `IVR Agent (EchoReach) → Order cancelled via IVR response (keypress: ${responseCodeStr}). Previous status: ${currentStatus}.`,
            status: "active",
            created_by: systemActorId,
          });
          console.log(
            `[EchoReach Webhook] ✅ Order ${order._id} cancellation complete - note created`,
          );
        } catch (saveError) {
          console.error(
            `[EchoReach Webhook] ❌ ERROR cancelling order ${order._id}:`,
            saveError,
          );
        }
      } else {
        console.error(
          `[EchoReach Webhook] ❌ CANNOT cancel order ${order._id} — "cancelled" not in allowed transitions from "${currentStatus}".`,
        );
      }
    }

    ivrCall.processed = true;
    await ivrCall.save();

    console.log(
      `[EchoReach Webhook] Done — trans_id=${transIdNum} marked processed.`,
    );
    return Response.json({ success: true, message: "Webhook processed." });
  } catch (error) {
    console.error("EchoReach IVR webhook error:", error);
    // Return 200 to prevent EchoReach from retrying on server errors
    return Response.json({
      success: false,
      message: "Internal error, logged.",
    });
  }
}
