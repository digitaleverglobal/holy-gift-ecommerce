import { NextResponse, NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";

const getBaseUrl = () => {
  return process.env.NEXT_PUBLIC_BASE_URL;
};

// Success redirection handler for SSLCommerz
export async function POST(request: NextRequest) {
  try {
    // Parse the POST body for SSLCommerz data
    const formData = await request.formData();
    const value_a = formData.get("value_a") as string; // order_id
    const tran_id = formData.get("tran_id") as string;
    console.log("SSL COMMERZ REQUEST URL:: =====>", request.url);
    console.log("SSL COMMERZ REQUEST URL 2:: =====>", getBaseUrl());
    console.log(`Transaction ID:: =====> ${tran_id}`);
    console.log(`BASE URL: ${process.env.BASE_URL}`);
    console.log(`NEXT PUBLIC BASE URL: ${process.env.NEXT_PUBLIC_BASE_URL}`);
    // If we have the order_id (value_a), redirect to order success page
    if (value_a) {
      return NextResponse.redirect(
        new URL(`/order/success?order_id=${value_a}`, getBaseUrl()),
        303
      );
    }

    // Fallback: try to find order by transaction_id if value_a is missing
    if (tran_id) {
      await connectToDatabase();
      const order = await OrderModel.findOne({
        transaction_id: tran_id,
      }).lean();
      console.log("SSL COMMERZ REQUEST URL:: =====>", request.url);
      console.log("SSL COMMERZ REQUEST URL 2:: =====>", getBaseUrl());
      if (order) {
        return NextResponse.redirect(
          new URL(`/order/success?order_id=${order._id}`, getBaseUrl()),
          303
        );
      }
    }

    // If no order found, redirect to a generic success page
    return NextResponse.redirect(
      new URL(`/payment/success`, getBaseUrl()),
      303
    );
  } catch (error) {
    console.error("Payment success redirect error:", error);
    return NextResponse.redirect(
      new URL(`/payment/success`, getBaseUrl()),
      303
    );
  }
}

// Handle GET requests (for some payment gateways that use GET redirects)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const order_id =
      searchParams.get("order_id") || searchParams.get("value_a");
    const tran_id = searchParams.get("tran_id");

    console.log(
      "Payment Success GET - Order ID:",
      order_id,
      "Transaction:",
      tran_id
    );

    // If we have the order_id, redirect to order success page
    if (order_id) {
      return NextResponse.redirect(
        new URL(`/order/success?order_id=${order_id}`, getBaseUrl()),
        303
      );
    }

    // Fallback: try to find order by transaction_id
    if (tran_id) {
      await connectToDatabase();
      const order = await OrderModel.findOne({
        transaction_id: tran_id,
      }).lean();
      if (order) {
        return NextResponse.redirect(
          new URL(`/order/success?order_id=${order._id}`, getBaseUrl()),
          303
        );
      }
    }

    // If no order found, redirect to a generic success page
    return NextResponse.redirect(
      new URL(`/payment/success`, getBaseUrl()),
      303
    );
  } catch (error) {
    console.error("Payment success GET redirect error:", error);
    return NextResponse.redirect(
      new URL(`/payment/success`, getBaseUrl()),
      303
    );
  }
}
