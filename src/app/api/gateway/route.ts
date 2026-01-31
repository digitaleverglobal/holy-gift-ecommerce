import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    // Get product_id or product_ids from query params
    const searchParams = request.nextUrl.searchParams;
    const productId = searchParams.get("product_id");
    const productIds = searchParams.get("product_ids"); // For multiple products (cart)

    // Only expose safe/public fields
    let query: any = { status: "active" };

    // Check if any product requires payment (full or partial)
    let shouldHideCod = false;

    if (productIds) {
      // Multiple products (cart checkout)
      try {
        const ids = productIds.split(",");
        const products = await ProductModel.find({ _id: { $in: ids } }).lean();

        // Hide COD if ANY product has full-payment or partial-payment
        shouldHideCod = products.some(
          (p: any) =>
            p.payment_option === "full-payment" ||
            p.payment_option === "partial-payment",
        );
      } catch (error) {
        console.error("Error fetching products payment configuration:", error);
      }
    } else if (productId) {
      // Single product
      try {
        const product = await ProductModel.findById(productId).lean();

        if (
          product &&
          (product.payment_option === "full-payment" ||
            product.payment_option === "partial-payment")
        ) {
          shouldHideCod = true;
        }
      } catch (error) {
        console.error("Error fetching product payment configuration:", error);
      }
    }

    if (shouldHideCod) {
      query.type = { $ne: "cod" };
    }

    const gateways = await PaymentGatewayModel.find(query)
      .sort({ type: 1 })
      .select(
        "title description type charge_option percentage_value fixed_amount",
      )
      .lean();

    return createSuccessResponse(gateways);
  } catch (error) {
    return handleApiError(error);
  }
}
