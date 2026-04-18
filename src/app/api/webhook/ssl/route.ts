// SSL WEBHOOK HANDLER FOR IPN (INSTANT PAYMENT NOTIFICATION)
import { env } from "@/config";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";

export async function POST(request: Request) {
  try {
    await connectToDatabase();

    const raw = await request.text();
    const body = Object.fromEntries(new URLSearchParams(raw));

    console.log("✅ SSLCommerz IPN:", body);

    const { val_id, tran_id, amount, value_a, currency, status } = body;

    if (!val_id) {
      return new Response("Missing val_id", { status: 400 });
    }

    // 🔍 Fetch SSLCommerz credentials from database
    const sslGateway = await PaymentGatewayModel.findOne({
      type: "sslcommerz",
      status: "active",
    });

    if (!sslGateway || !sslGateway.store_id || !sslGateway.store_password) {
      console.error("❌ SSLCommerz gateway not configured");
      return new Response("Gateway not configured", { status: 500 });
    }

    // 🔍 Validate transaction with SSLCommerz
    const validationUrl = new URL(
      env.SSLCOMMERZ_MODE === "live"
        ? "https://securepay.sslcommerz.com/validator/api/validationserverAPI.php"
        : "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php"
    );
    validationUrl.searchParams.set("val_id", val_id);
    validationUrl.searchParams.set("store_id", sslGateway.store_id);
    validationUrl.searchParams.set("store_passwd", sslGateway.store_password);
    validationUrl.searchParams.set("format", "json");

    const sslRes = await fetch(validationUrl.toString());
    const sslData = await sslRes.json();

    console.log("🔍 Validation Response:", sslData);

    // ✅ Find order by transaction ID
    const order = await OrderModel.findOne({ _id: value_a });
    if (!order) {
      console.warn("❌ Order not found for tran_id:", tran_id);
      return new Response("Order not found", { status: 404 });
    }
    // ✅ Always save raw IPN for audit/debug
    // order.ipn_response = body;

    // 🔐 Security checks
    if (
      (sslData.status === "VALID" || sslData.status === "VALIDATED") &&
      sslData.tran_id === tran_id &&
      sslData.currency === currency
    ) {
      const paidAmount = Number(sslData.amount || 0);
      const grandTotal = order.grand_total || 0;

      // Update payment status
      if (paidAmount >= grandTotal) {
        order.payment_status = "paid";
      } else if (paidAmount > 0 && paidAmount < grandTotal) {
        order.payment_status = "partial";
      } else {
        order.payment_status = "unpaid";
      }

      order.paid_amount = paidAmount; // 🔑 optional: store actual paid amount
      order.due_amount = Math.max(0, grandTotal - paidAmount);
      // order.order_status = "confirmed"; // business choice: confirm order after payment
      console.log(`✅ Order ${order._id} updated → ${order.payment_status}`);
    } else if (status === "FAILED" || status === "CANCELLED") {
      order.payment_status = "unpaid";
      // order.order_status = "cancelled";
    } else if (status === "REFUNDED") {
      order.payment_status = "refunded";
      // order.order_status = "cancelled";
    } else {
      console.warn("❌ Transaction validation failed:", sslData);
      order.payment_status = "unpaid";
    }

    await order.save();

    return new Response("IPN processed", { status: 200 });
  } catch (err) {
    console.error("❌ IPN error:", err);
    return new Response("Error", { status: 500 });
  }
}
