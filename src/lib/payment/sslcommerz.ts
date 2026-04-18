import { env } from "@/config";
import { createSuccessResponse, handleApiError } from "../errors/error-handler";
import crypto from "crypto";
// Minimal type required for SSLCommerz init
type SslInitParams = {
  order_id: string;
  name: string;
  email?: string;
  address: string;
  district?: string;
  phone: string;
  product_variant_id?: string[];
  advance_payment: number;
  grand_total?: number;
};

// utils/generateTranId.js

function generateTranId(prefix = "ORD") {
  // Date in YYYYMMDD format
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");

  // Random 6–8 character hex
  const random = crypto.randomBytes(4).toString("hex");

  return `${prefix}-${date}-${random}`;
}

export const sslCommerzInit = async (
  paymentOption: SslInitParams,
  store_id: string,
  store_password: string
) => {
  try {
    if (!store_id || !store_password) {
      return createSuccessResponse(
        null,
        500,
        "SSLCommerz credentials are not set"
      );
    }
    if (!env.BASE_URL) {
      return createSuccessResponse(null, 500, "Base URL is not set");
    }
    console.log(`BASE URL from payment: ${process.env.BASE_URL}`);
    const tran_id = generateTranId("TXN");
    const init_url =
      env.SSLCOMMERZ_MODE === "live"
        ? "https://securepay.sslcommerz.com/gwprocess/v4/api.php"
        : "https://sandbox.sslcommerz.com/gwprocess/v4/api.php";
    console.log("SSL URL::=====>", init_url);
    const formData = new FormData();

    formData.append("store_id", store_id);
    formData.append("store_passwd", store_password);
    formData.append("total_amount", paymentOption.advance_payment.toString());
    formData.append("currency", "BDT");
    formData.append("tran_id", tran_id);
    formData.append(
      "success_url",
      `${env.BASE_URL}/api/payment/success?session_id=${tran_id}`
    );
    formData.append("fail_url", `${env.BASE_URL}/api/payment/fail`);
    formData.append("cancel_url", `${env.BASE_URL}/api/payment/cancel`);
    formData.append("ipn_url", `${env.BASE_URL}/api/webhook/ssl`);
    formData.append("shipping_method", "Courier");
    // formData.append("product_name", "Test Product");
    // formData.append("product_category", "Electronics");
    // formData.append("product_profile", "general");
    formData.append("cus_name", `${paymentOption.name}`);
    // formData.append(
    //   "cus_email",
    //   `${paymentOption.email || "johndoe@example.com"}`
    // );
    formData.append("cus_add1", `${paymentOption.address || ""}`);
    formData.append("cus_add2", "Customer Address 2");
    formData.append("cus_city", `${paymentOption.district || ""}`);
    formData.append("cus_state", `${paymentOption.district || ""}`);
    formData.append("cus_postcode", "12345");
    formData.append("cus_country", "Bangladesh");
    formData.append("cus_phone", `${paymentOption.phone}`);
    formData.append("cus_fax", "Customer Fax");
    formData.append("ship_name", "Shipping Name");
    formData.append("ship_add1", "Shipping Address");
    formData.append("ship_add2", "Shipping Address 2");
    formData.append("ship_city", "Shipping City");
    formData.append("ship_state", "Shipping State");
    formData.append("ship_postcode", "54321");
    formData.append("ship_country", "Bangladesh");
    // formData.append("multi_card_name", "mastercard,visa");
    // formData.append("num_of_card", "1");
    formData.append(
      "product_id",
      paymentOption.product_variant_id?.join(",") || ""
    );
    formData.append("product_name", "Test Product");
    formData.append("product_category", "Electronics");
    formData.append("product_profile", "general");
    formData.append("value_a", `${paymentOption.order_id}`);

    const requestOptions = {
      method: "POST",
      body: formData,
    };

    const SSLRes = await fetch(init_url, requestOptions);
    const SSLResJson = await SSLRes.json();
    return { ...SSLResJson, tran_id } as any;
  } catch (error) {
    return handleApiError(error);
  }
};
